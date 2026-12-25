'use strict';
/* Motion: the phone as an instrument. Shaking, tilting and the vibration that answers.
   P.mod.motion={
    dazu({ort,name,text,schuettel(kraft,{quelle}),neige?(x,y),gilt?()}) registers what a shake does at one place, returns a function that removes it.
      ort 'karte' | 'linse:<id>' | 'view:<id>' | 'dialog:<id of the dialog or its data-ort>' | '*' fallback for views. name (two or three words) and text (one sentence) may be functions.
      hinweis?(sentence) shows the one-time hint itself instead of the card.
      kraft 0..1, quelle 'sensor' | 'knopf'. neige is called with the tilt, neige:true only switches the sensor on for “neigung”. gilt() false: the fallback applies.
    schuettle(kraft=.6)  what a shake would do here, for the button and the tests      hier()  the entry of the open place or null
    neigung {x,y}        −1..1, like a ball on the glass: right edge down x>0, lower edge down y>0. Relative to how the phone was held      bewegt()  did the tilt just change?
    spuere(art,kraft)    'tick' | 'klick' | 'schwer' | 'gut' | 'nein' | 'beben'      sensor()  has the device really delivered values?
    ergebnis({titel?,satz,punkte?:[{id,text,wert,rot}],knoepfe?:[{text,los,bleibt}],wo?:element})  card at the lower edge, in wo if given. Returns {el,zu()}      zu()  closes it
    knopf(cls)           the button as a template, for places with a tool row of their own      klein()  is this the phone layout?
    melder(stufe)        the detector alone: nimm(ms,x,y,z) → strength of the shake or 0      roh(f,wann)  f({x,y,z,t}) with gravity while wann() is true
   }
   Nothing here changes the plan. There is a listener only while somebody needs the values: page visible, place with a taker, no window above it. */
{
const{$,$$,h,set,fn,on,opt,act,hook,clamp}=P,R=document.documentElement,jetzt=()=>performance.now();
const KLEIN=matchMedia('(max-width:760px),(max-height:500px) and (max-width:1199px)'),FINGER=matchMedia('(pointer:coarse)').matches,HAT='DeviceMotionEvent'in window;
const kannSpueren=()=>!!Programm.kann?.('spueren')||typeof navigator.vibrate==='function';
const GR='handy';
if(FINGER){
 fn({id:'schuetteln',gr:GR,name:'Shake',text:'A shake does something in almost every view, for example it tests the ground on the battlefield. The small button with the phone does the same. A shake never changes the plan.',std:true,local:true,
  opts:HAT?[{id:'stufe',name:'How firmly',type:'wahl',std:'normal',options:{leicht:'A light shake is enough',normal:'Normal',fest:'Only a firm shake',aus:'Only with the button'}}]:[]});
 if(HAT)fn({id:'neigen',gr:GR,name:'Tilt',text:'Map and lenses follow slightly when you tilt the phone. Only while they are open.',std:true,local:true});
 if(kannSpueren())fn({id:'spueren',gr:GR,name:'Vibration',text:'A short pulse when something snaps into place, and a longer one after a shake.',std:true,local:true});
}

/* ==================== Detector ====================
   Thresholds in m/s² without gravity. Typing and driving stay below 5, walking with the phone in the hand below 8, a deliberate shake reaches 12 to 40.
   What counts is not the strength alone but the change of direction: three strong turns within 900 ms, each 55 to 420 ms after the last one.
   Putting the phone down is one hit that rings much faster, a pothole is one or two turns, and running goes on for longer than a shake: after each shake there has to be a moment of calm. */
const SCHWELLE={leicht:8.5,normal:12,fest:18};
function melder(stufe='normal'){
 const S=SCHWELLE[stufe]||SCHWELLE.normal;let t0=null,m=[0,0,0],s=null,n=[],sperre=-1e9,laut=-1e9,gesperrt=false;
 return{nimm(t,x,y,z){
  const dt=t0===null?16:clamp(t-t0,1,250);t0=t;
  /* High pass: what stays the same for a second is drift or gravity, not a shake */
  const k=1-Math.exp(-dt/900);m[0]+=(x-m[0])*k;m[1]+=(y-m[1])*k;m[2]+=(z-m[2])*k;x-=m[0];y-=m[1];z-=m[2];
  const b=Math.hypot(x,y,z);if(b<S){if(s&&t-s.t>420){s=null;n=[]}if(gesperrt&&t-laut>300)gesperrt=false;return 0}
  laut=t;if(gesperrt)return 0;
  if(!s){s={t,x,y,z,b};n=[];return 0}
  if((x*s.x+y*s.y+z*s.z)/(b*s.b)>-.4){if(b>s.b)Object.assign(s,{x,y,z,b});return 0}
  /* Turned around. Too fast: something hard was hit and rings. Too slow: these are single movements. */
  const d=t-s.t;if(d<55)n=[];else if(d>420)n=[];else n.push({t,b:s.b});
  s={t,x,y,z,b};while(n.length&&t-n[0].t>900)n.shift();
  if(n.length<3||t<sperre)return 0;
  const g=n.reduce((a,e)=>a+e.b,0)/n.length;n=[];s=null;sperre=t+1200;gesperrt=true;return clamp((g-6)/24,.12,1)}}}

/* ==================== Places ==================== */
const E=new Map(),wert=v=>typeof v==='function'?v():v;
function dazu(e){if(!e?.ort||typeof e.schuettel!=='function')throw TypeError('motion.dazu needs ort and schuettel');E.set(e.ort,e);pruefe();return()=>{if(E.get(e.ort)===e){E.delete(e.ort);pruefe()}}}
const ort=()=>{const d=$$('dialog[open]').pop();if(d)return'dialog:'+(d.dataset.ort||d.id);if(typeof Linsen!=='undefined'&&Linsen.offen)return'linse:'+Linsen.offen.id;return P.S.v==='schlachtfeld'?'karte':'view:'+P.S.v};
const gut=e=>e&&(!e.gilt||e.gilt())?e:null;
function hier(){if(!P.loaded||!on('schuetteln'))return null;const o=ort(),e=gut(E.get(o));return e||(o.startsWith('view:')&&P.VIEW[P.S.v]?.gr?gut(E.get('*')):null)}
function schuettle(kraft=.6,quelle='knopf'){const e=hier();if(!e)return false;zu();
 try{e.schuettel(clamp(kraft,0,1),{quelle})}catch(f){console.error('Shake '+e.ort+':',f)}
 return true}

/* ==================== Sensor ==================== */
/* iOS reports the direction of the pull, everybody else that of the support */
const VZ=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1?-1:1;
const neigung={x:0,y:0},ROH=[];let echt=false,hoert=false,det=null,stufe='',G=null,A0=null,tm=0,bezug=null,ziel={x:0,y:0},wann=-1e9,rief={x:0,y:0},ruf=0;
const bewegtSich=()=>R.dataset.mv==='an'&&!Look.spar,willNeigen=()=>on('neigen')&&bewegtSich()&&!!E.get(ort())?.neige;
const willSchuetteln=()=>HAT&&opt('schuetteln.stufe')!=='aus'&&!!hier();
function messung(e){
 const g=e.accelerationIncludingGravity,a=e.acceleration,hg=g&&g.x!=null&&g.y!=null&&g.z!=null,ha=a&&a.x!=null&&a.y!=null&&a.z!=null;if(!hg&&!ha)return;
 const t=jetzt(),dt=clamp(t-tm,1,250);tm=t;
 if(!echt){echt=true;pruefe()}
 if(hg){const x=VZ*g.x,y=VZ*g.y,z=VZ*g.z;if(!G)G=[x,y,z];const k=1-Math.exp(-dt/150),v=ha?[x-VZ*a.x,y-VZ*a.y,z-VZ*a.z]:[x,y,z];for(let i=0;i<3;i++)G[i]+=(v[i]-G[i])*k}
 for(const r of ROH)if(r.an)r.f({x:G?.[0]??0,y:G?.[1]??0,z:G?.[2]??0,t});
 if(det&&willSchuettelnJetzt){let x,y,z;if(ha)({x,y,z}=a);else{/* no gyroscope: gravity is what stays the same */if(!A0)A0=[g.x,g.y,g.z];const k=1-Math.exp(-dt/320);x=g.x-A0[0];y=g.y-A0[1];z=g.z-A0[2];A0[0]+=x*k;A0[1]+=y*k;A0[2]+=z*k}
  const kraft=det.nimm(t,x,y,z);if(kraft){spuere('klick');schuettle(kraft,'sensor')}}
 if(G&&neigtJetzt)neige(dt,t)}
/* Tilt as two angles against the way the phone was held when the place opened. The reference follows slowly, so a new posture becomes the new middle. */
function neige(dt,t){
 const l=Math.hypot(...G)||1,w=screen.orientation?.angle??window.orientation??0,[gx,gy]=w===90?[-G[1],G[0]]:w===270||w===-90?[G[1],-G[0]]:w===180?[-G[0],-G[1]]:[G[0],G[1]],gz=G[2],q=Math.hypot(gy,gz)/l;
 const roll=-Math.asin(clamp(gx/l,-1,1)),nick=Math.atan2(gy,gz);if(!bezug)bezug={roll,nick};
 const um=v=>Math.atan2(Math.sin(v),Math.cos(v)),dr=roll-bezug.roll,dn=um(nick-bezug.nick)*q,f=1-Math.exp(-dt/9000);bezug.roll+=dr*f;bezug.nick+=dn*f;
 const W=.42/* 24 degrees */,tot=v=>Math.abs(v)<.03?0:v-Math.sign(v)*.03;ziel.x=clamp(tot(dr/W),-1,1);ziel.y=clamp(tot(dn/W),-1,1);
 const k=1-Math.exp(-dt/110),x=neigung.x+(ziel.x-neigung.x)*k,y=neigung.y+(ziel.y-neigung.y)*k;neigung.x=x;neigung.y=y;
 if(Math.hypot(x-rief.x,y-rief.y)<.008)return;wann=t;melden()}
function melden(){if(ruf)return;ruf=requestAnimationFrame(()=>{ruf=0;rief={...neigung};const e=E.get(ort());if(typeof e?.neige==='function')try{e.neige(neigung.x,neigung.y)}catch(f){console.error('Tilt '+e.ort+':',f)}})}
const bewegt=()=>jetzt()-wann<260;
/* What is wanted right now? Everything that could change the answer calls pruefe(). */
let willSchuettelnJetzt=false,neigtJetzt=false,letzter='',wartet=false;
function pruefe(){if(wartet)return;wartet=true;queueMicrotask(()=>{wartet=false;stelle()})}
function stelle(){
 const da=!document.hidden&&P.loaded,o=da?ort():'',e=da?hier():null;
 if(o!==letzter){letzter=o;bezug=null;zu()}
 willSchuettelnJetzt=da&&willSchuetteln();const n=da&&HAT&&willNeigen();
 if(neigtJetzt&&!n){neigung.x=neigung.y=0;melden()}else if(n&&!neigtJetzt)bezug=null;neigtJetzt=n;
 for(const r of ROH)r.an=da&&HAT&&!!r.wann();
 const s=opt('schuetteln.stufe')||'normal';if(willSchuettelnJetzt&&(!det||s!==stufe)){stufe=s;det=melder(s)}
 const soll=willSchuettelnJetzt||n||ROH.some(r=>r.an);
 if(soll!==hoert){hoert=soll;if(soll){G=A0=null;tm=jetzt();addEventListener('devicemotion',messung)}else removeEventListener('devicemotion',messung)}
 setze(e);if(e)hinweis(o,e)}
document.addEventListener('visibilitychange',pruefe);KLEIN.addEventListener('change',pruefe);
hook('draw','',pruefe);hook('fn','',pruefe);
{const s=(e,o)=>e&&new MutationObserver(pruefe).observe(e,o);s(document.body,{subtree:true,attributes:true,attributeFilter:['open']});s(document.body,{childList:true});s($('#theatre'),{attributes:true,attributeFilter:['data-linse']});s(R,{attributes:true,attributeFilter:['data-mv']});Look.neu(pruefe)}
/* iOS asks for permission, and only after a tap: the first use of the button is that tap */
let gefragt=false;const frage=()=>{const D=window.DeviceMotionEvent;if(gefragt||echt||typeof D?.requestPermission!=='function')return;gefragt=true;Promise.resolve(D.requestPermission()).then(()=>{if(hoert){removeEventListener('devicemotion',messung);hoert=false}pruefe()}).catch(()=>{gefragt=false})};

/* ==================== Button and hint ==================== */
const zeichen=h`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 4h7a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 18.5v-13A1.5 1.5 0 0 1 8.5 4ZM11 17h2M3.8 9v6M1.2 10.6v2.8M20.2 9v6M22.8 10.6v2.8"/></svg>`;
const knopf=(cls='')=>{const e=hier();return e&&KLEIN.matches?h`<button type="button" class="bw-knopf ${cls}" data-act="bw.los" data-k="bwlos" aria-label="${wert(e.name)}. ${wert(e.text)}">${zeichen}<span>${wert(e.name)}</span></button>`:''};
act('bw.los',()=>{frage();spuere('klick');schuettle(.6,'knopf')});
/* In views the button stands in the head of the view, or where [data-bw] says so. The map and the lenses have their own place for it. */
function setze(e){
 const alt=$$('.bw-knopf[data-frei]'),o=ort(),wo=e&&KLEIN.matches&&o.startsWith('view:')?$('[data-bw]')||$('#view .kopf')||$('#view'):null;
 if(!wo){for(const b of alt)b.remove();return}
 const name=wert(e.name);if(alt.length===1&&alt[0].parentElement===wo&&alt[0].lastElementChild.textContent===name)return;for(const b of alt)b.remove();
 const t=document.createElement('div');set(t,knopf());const b=t.firstElementChild;if(!b)return;b.dataset.frei='';if(wo.id==='view'){b.classList.add('allein');wo.prepend(b)}else wo.append(b)}
/* Once per place and at most once per visit, and only when the sensor really works */
let gezeigt=false;
function hinweis(o,e){if(gezeigt||!echt||!willSchuettelnJetzt||$('.bw-karte')||$('dialog[open]')||Store.inProbe&&!P.items().length)return;const s=P.S.bw||{};if(s[o])return;gezeigt=true;
 setTimeout(()=>{if(ort()!==o||hier()!==e||$('.bw-karte'))return;P.S.bw={...P.S.bw,[o]:1};P.keep();const satz=`Shake the phone: ${wert(e.text)}`;e.hinweis?e.hinweis(satz):ergebnis({satz,cls:'hinweis'})},900)}

/* ==================== Result ==================== */
let K=null;const sag=document.createElement('div');sag.className='vh';sag.setAttribute('role','status');document.body.append(sag);
function zu(){if(!K)return false;const k=K;K=null;k.el.remove();k.o.zu?.();return true}
function ergebnis(o){
 zu();const el=document.createElement('div');el.className='bw-karte'+(o.cls?' '+o.cls:'')+(o.wo?' drin':'');el.setAttribute('role','group');el.setAttribute('aria-label',o.titel||'Result');
 set(el,h`${o.titel?h`<h3>${o.titel}</h3>`:''}<p>${o.satz}</p>${o.html||''}${o.punkte?.length?h`<ul>${o.punkte.map(p=>h`<li${String(p.wert??'').length>20?h` class="lang"`:''}>${p.id&&P.it(p.id)?h`<button type="button" data-ed="${p.id}">${p.text}</button>`:h`<span>${p.text}</span>`}${p.wert!=null&&p.wert!==''?h`<b${p.rot?h` class="rot"`:''}>${p.wert}</b>`:''}</li>`)}</ul>`:''}${o.knoepfe?.length?h`<div class="row">${o.knoepfe.map((k,i)=>h`<button type="button" class="b klein${i?'':' pri'}" data-n="${i}">${k.text}</button>`)}</div>`:''}<button type="button" class="bw-zu" aria-label="Close"></button>`);
 const m={el,o,zeit:jetzt(),zu:()=>{if(K===m)zu()}};
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.classList.contains('bw-zu'))return m.zu();if(b.dataset.n){const k=o.knoepfe[+b.dataset.n];if(!k.bleibt)m.zu();try{k.los?.()}catch(f){console.error('Shake:',f)}}});
 (o.wo||$$('dialog[open]').pop()||document.body).append(el);K=m;/* the lower edge at once, so that whoever asks for the place of the card gets the final one */P.mod.handy?.ecke?.();const text=[o.titel,el.querySelector('p').textContent].filter(Boolean).join('. ');sag.textContent='';setTimeout(()=>{sag.textContent=text},60);
 return m}
/* Gone with the next touch elsewhere. The first moment does not count: the hand that shook still holds the glass. */
document.addEventListener('pointerdown',e=>{if(K&&jetzt()-K.zeit>450&&!e.target.closest?.('.bw-karte,.bw-knopf,#toast'))zu()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&K&&!$('dialog[open]')){e.stopPropagation();zu()}},true);

/* ==================== Vibration ==================== */
const MUSTER={tick:[7],klick:[14],schwer:[45],gut:[12,70,24],nein:[28,55,28]};let zuletzt=0;
function spuere(art='tick',kraft=.6){
 if(!on('spueren'))return;const t=jetzt();if(art==='tick'&&t-zuletzt<45)return;zuletzt=t;
 if(Programm.kann?.('spueren')){Promise.resolve(Programm.tu('spueren',{art,kraft})).catch(()=>{});return}
 /* Before the first touch browsers refuse and write a warning */
 if(typeof navigator.vibrate!=='function'||navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;
 const s=clamp(kraft,.1,1),m=art==='beben'?[30+40*s,40,20+30*s,60,20+70*s,50,15+40*s,80,12+20*s].map(Math.round):MUSTER[art];if(m)try{navigator.vibrate(m)}catch(_){}}

P.mod.motion={dazu,schuettle,hier,neigung,bewegt,spuere,sensor:()=>echt,ergebnis,zu,knopf,klein:()=>KLEIN.matches,melder,ort,
 roh(f,wann){const r={f,wann,an:false};ROH.push(r);pruefe();return()=>{ROH.splice(ROH.indexOf(r),1);pruefe()}},pruefe};
}
