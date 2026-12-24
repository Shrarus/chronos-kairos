'use strict';
/* First start: a small choice lies in front of the map with the made-up example plan. Plus the “Example” bar, the first goal of your own and up to three hints on the map.
   The example only runs through Store.probe: it is never in the device storage and never goes to GitHub. While it is open, storage, backup and connection are locked too.
   P.mod.start: los() shows the choice when it is needed; ende() ends the example at once, without reloading; ziel() asks for the first goal of your own. */
{
const{$,$$,h,set,S,hook,act}=P;
const MARKE='kairos2-beispiel';/* only for this tab: after a reload the example goes on */
const imTab=v=>{try{return v===undefined?sessionStorage.getItem(MARKE):v?sessionStorage.setItem(MARKE,v):sessionStorage.removeItem(MARKE)}catch(_){return null}};
/* A pairing link and the shortcut “New entry” (#neu) lead past the choice */
const mitLink=!!P.mod.geraete?.wartet||location.hash==='#neu';
/* ruhig: do not ask right now. rueck: if the next window is closed without a result, the choice comes back. */
let wahl=null,vorher=null,ruhig=mitLink,rueck=false;

/* What this device knows about the start: weg continue without a goal, neu the choice was shown here, hin hints were shown. Kept during the example as well. */
const st=()=>S.start&&typeof S.start==='object'?S.start:{};
function merke(o){S.start={...st(),...o};if(!Store.inProbe){P.keep();return}
 if(vorher)vorher.start=S.start;try{const u=JSON.parse(localStorage.getItem('kairos2-ui')||'{}');u.start=S.start;localStorage.setItem('kairos2-ui',JSON.stringify(u))}catch(_){}}
/* Empty means: no goal and nothing else of your own. Settings (o/…) do not count. */
const ohneZiel=()=>P.loaded&&!P.items().length,leer=()=>ohneZiel()&&!P.recs('').some(r=>!r.key.startsWith('o/'));
const aufKarte=()=>S.v==='schlachtfeld',fenster=()=>!!$('dialog[open]');
const soll=()=>P.rw&&!Store.cred&&!Store.laedt&&!Store.inProbe&&!st().weg&&aufKarte()&&leer();

/* ==================== Example on and off ==================== */
function an(){if(Store.inProbe)return true;vorher=JSON.parse(JSON.stringify(S));return Store.probe(Beispiel.plan())!==false}
function ende(){
 if(!Store.inProbe)return;wahlZu();ruhig=true;if($('#ed')?.open)$('#ed').close();if(Linsen.offen)Linsen.zu(true);hinWeg();
 const v=S.v,s=st();for(const k in S)delete S[k];Object.assign(S,vorher||{},{v,start:s});vorher=null;imTab('');
 P.undo.length=0;P.redo.length=0;Store.probe(null);P.keep()}
/* From the bar: back to the beginning, the choice appears again */
function beende(){ende();ruhig=false;merke({weg:0});zurKarte();P.later()}
const zurKarte=()=>{if(aufKarte())return;P.go?P.go('schlachtfeld'):location.hash='schlachtfeld'};
function ansehen(){if(!an())return;imTab('1');merke({neu:1});wahlZu();P.later()}

/* ==================== Choice ==================== */
const zeile=(w,t,u,c='')=>h`<button type="button" class="anf-w ${c}" data-act="anf.${w}"><b>${t}</b><span>${u}</span></button>`;
const SEITE={
 wahl:()=>h`<h1 id="anf-h" tabindex="-1">Plan goals over several years and see where it gets tight.</h1>
 <div class="anf-l">${zeile('ansehen','View the example','A made-up plan to try out','eins')}${zeile('ziel','Start empty','With your first goal')}${P.mod.ki?.oeffne?zeile('ki','Build it with AI','Describe a goal, check the proposal'):''}${zeile('holen','Get an existing plan','From a device, GitHub or a file')}</div>
 <p class="anf-f">Everything stays on this device until you connect something.</p>`,
 holen:()=>h`<h1 id="anf-h" tabindex="-1">Where does your plan come from?</h1>
 <div class="anf-l">${QUELLEN.map(([w,t,u])=>h`<button type="button" class="anf-w" data-act="anf.von" data-w="${w}"><b>${t}</b><span>${u}</span></button>`)}</div>
 <p class="anf-f"><button type="button" class="anf-z" data-act="anf.wahl">Back</button></p>`};
const QUELLEN=[['koppeln','From another device','Pair there, enter the code here'],['github','From GitHub','Connect to your private repository'],['sicherung','From a backup','Load a saved file']];
function seite(n){set($('.anf-i',wahl),SEITE[n]());wahl.dataset.seite=n;$('#anf-h',wahl).focus({preventScroll:true})}
function zeigeWahl(){
 if(wahl||!an())return;const d=wahl=document.createElement('dialog');d.id='anfang';d.setAttribute('aria-labelledby','anf-h');set(d,h`<div class="anf-i"></div>`);
 /* Escape and a click outside: just look around first */
 d.addEventListener('cancel',e=>{e.preventDefault();d.dataset.seite==='holen'?seite('wahl'):ansehen()});d.addEventListener('click',e=>{if(e.target===d)ansehen()});
 d.addEventListener('close',()=>{if(wahl===d)ansehen()});/* Back button on the phone */
 document.body.append(d);d.showModal();seite('wahl');merke({neu:1})}
function wahlZu(){const d=wahl;if(!d)return;wahl=null;d.close();const t=$('#toast',d);if(t)document.body.append(t);/* A message lies in the topmost window and must not disappear with it */d.remove()}
act('anf.ansehen',ansehen);act('anf.wahl',()=>seite('wahl'));act('anf.holen',()=>seite('holen'));
act('anf.ki',()=>{ende();P.mod.ki.oeffne({von:'start'})});
act('anf.von',b=>{const w=b.dataset.w;ende();rueck=true;if(P.mod.geraete?.oeffne)P.mod.geraete.oeffne(w);else $('#mem').click()});
act('anf.ziel',()=>{ende();rueck=true;ziel()});act('anf.ende',beende);
function los(){if(ruhig||fenster()||!soll())return;zeigeWahl()}

/* ==================== The first goal ==================== */
const FRIST=[[3,'3 months'],[6,'6 months'],[12,'1 year'],[24,'2 years']];
function ziel(){
 const eins=ohneZiel();
 const b=P.sheet({title:eins?'Your first goal':'New goal',cls:'anf-ziel',html:h`<form data-sub="anf.neu" class="gitter" novalidate>
 <label class="fe wide"><span>What do you want to achieve?</span><input class="f" name="t" maxlength="200" placeholder="For example: Learn Italian" autocomplete="off" enterkeyhint="next"></label>
 <fieldset class="wide anf-b"><legend>Area</legend>${Object.entries(P.AREA).map(([k,n])=>h`<label style="${P.col(k)}"><input type="radio" name="b" value="${k}"><span>${n}</span></label>`)}</fieldset>
 <div class="wide anf-e"><label class="fe"><span>By when?</span><input class="f" type="date" name="e" min="2000-01-01" max="2099-12-31"></label><div class="anf-q" role="group" aria-label="Deadline in">${FRIST.map(([m,n])=>h`<button type="button" class="b klein" data-act="anf.frist" data-w="${m}">${n}</button>`)}</div></div>
 <label class="fe wide"><span>What will you start with?</span><input class="f" name="s" maxlength="200" placeholder="For example: Choose a course" autocomplete="off" enterkeyhint="done"><small>A small first step. It gets a deadline in one week. You can change everything later.</small></label>
 <p class="wide bad" role="alert" data-fehler></p>
 <div class="wide row"><button class="b pri" type="submit">Create goal</button><button class="b" type="button" data-act="blatt.zu">Cancel</button>${eins&&!Store.cred&&!st().weg?h`<button class="anf-z" type="button" data-act="anf.weg">Continue without a goal</button>`:''}</div></form>`});
 const f=$('form',b.el);$('[name=t]',f).focus();
 f.fertig=()=>{const w=Object.fromEntries(new FormData(f)),t=w.t.trim(),s=w.s.trim(),fehler=!t?['t','Give your goal a name.']:!w.b?['b','Choose an area.']:0;
  if(fehler){$('[data-fehler]',f).textContent=fehler[1];f.elements[fehler[0]][0]?.focus?.()??f.elements[fehler[0]].focus?.();return}
  const e=P.okD(w.e),z=P.neu({t,b:w.b,e}),woche=P.addD(P.today(),7),ops=[z];if(s)ops.push(P.neu({t:s,p:z[0],e:e&&e<woche?e:woche},1));
  S.open[z[0]]=1;rueck=ruhig=false;b.close();merke({neu:1});P.save(ops,s?'Goal created with its first step':'Goal created');if(eins)zurKarte()};
 b.el.weg=()=>{rueck=ruhig=false;b.close();merke({weg:1});zurKarte();P.later()}}
P.sub('anf.neu',f=>f.fertig());act('anf.weg',b=>b.closest('dialog').weg());
act('anf.frist',b=>{const f=b.closest('form');f.elements.e.value=P.addM(P.today(),+b.dataset.w)});

/* ==================== Bar above the view ==================== */
const leiste=document.createElement('div');leiste.id='anf-leiste';leiste.hidden=true;$('main').prepend(leiste);
let lst='';
function zeigeLeiste(){
 const n=wahl?'':Store.inProbe?'probe':ohneZiel()&&aufKarte()&&P.rw&&!Store.laedt&&!fenster()?'leer':'';if(n===lst)return;lst=n;
 leiste.hidden=!n;leiste.className=n;document.body.classList.toggle('anf-an',!!n);
 set(leiste,n==='probe'?h`<b>Example</b><span>A made-up plan<span class="lg">. You can try everything, and nothing of it is saved</span>.</span><button type="button" class="b klein" data-act="anf.ende">End example</button>`
  :n==='leer'?h`<span>No goal<span class="lg"> on the map</span> yet.</span><button type="button" class="b klein pri" data-act="anf.ziel">Create<span class="lg"> your first</span> goal</button>${Store.cred?'':h`<button type="button" class="b klein" data-act="anf.ansehen">View<span class="lg"> the</span> example</button>`}`:'')}
/* Storage, backup and connection belong to your own plan */
async function riegel(danach){if(await P.ask({title:'The example is open right now',text:'Saving, loading and connecting only work with your own plan. End the example first. Nothing of it is kept.',ok:'End example'})){ende();danach()}}
document.addEventListener('click',e=>{if(!Store.inProbe||!e.target.closest?.('#mem'))return;e.preventDefault();e.stopPropagation();riegel(()=>$('#mem').click())},true);
hook('start','',()=>{
 const G=P.mod.geraete,sperre=(o,k)=>{const f=o?.[k];if(typeof f==='function')o[k]=(...a)=>Store.inProbe?(riegel(()=>f(...a)),false):f(...a)};
 sperre(G,'oeffne');sperre(P,'speicher');
 const r=P.restore;if(r)P.restore=(...a)=>{if(!Store.inProbe)return r(...a);P.toast('The example is open right now. End it first.');return false};
 /* Reloaded while the example was open */
 if(imTab()){if(!Store.cred&&leer()&&!mitLink)an();else imTab('')}
 else if(!ruhig&&soll()){an();document.body.classList.add('anf-gleich')}});

/* ==================== Hints on the map ==================== */
/* Three at most, at the real buttons, one single time. Anyone who arrives with an existing plan does not see them. */
const HIN=[['punkt','The higher the mountain, the more work. Select it to see the steps.'],['zeit','Move through time here. 7D to 5Y change how much of it you see.'],['linse','Five lenses show the same plan from another angle.']];
let hin=null,ziel0=null;
const landE=$('#land'),zone=$('#theatre');
function hinAn(){
 if(hin||!st().neu||st().hin||!aufKarte()||wahl||fenster()||Linsen.offen||!Karte.ort||!P.open().some(x=>x.e))return;
 const box=document.createElement('div');box.id='anf-hin';set(box,HIN.map(([k,t])=>h`<div class="anf-h" data-h="${k}" role="note"><p>${t}</p><button type="button" class="zu" data-act="anf.hin" aria-label="Hide hint"></button></div>`));
 zone.append(box);hin=box;merke({hin:1});hinOrt()}
function hinWeg(k){if(!hin)return;if(k)$(`[data-h="${k}"]`,hin)?.remove();if(!k||!hin.childElementCount){hin.remove();hin=null}}
act('anf.hin',b=>hinWeg(b.closest('.anf-h').dataset.h));
/* First the lens and the period, then the mountain: its hint looks for a peak that still has room beside it. */
function hinOrt(){
 if(!hin)return;const m=Karte.mass,z=zone.getBoundingClientRect(),W=zone.clientWidth,H=k=>$(`[data-h="${k}"]`,hin),voll=[],oben=landE.offsetTop;if(!m)return;
 const lage=(e,x,y)=>{const w=e.offsetWidth;return[P.clamp(x-w/2,8,Math.max(8,W-w-8)),y,w,e.offsetHeight]};
 const setz=(e,x,[l,y,w],ueber)=>{e.classList.remove('neben');e.classList.toggle('ueber',!!ueber);e.style.left=Math.round(l)+'px';e.style.top=Math.round(y)+'px';e.style.setProperty('--pf',Math.round(P.clamp(x-l,12,w-12))+'px')};
 const L=H('linse'),Z=H('zeit'),B=H('punkt');
 if(L){const r=$('.mal[data-linse="gefuege"]')?.getBoundingClientRect();L.hidden=!r?.width;if(!L.hidden){const x=r.left-z.left+r.width/2,q=lage(L,x,r.bottom-z.top+10);setz(L,x,q);voll.push(q)}}
 if(Z){const r=$('#signalZ').getBoundingClientRect();Z.hidden=!r.width;if(m.mobil){const x=r.left-z.left+90,q=lage(Z,x,r.top-z.top-12-Z.offsetHeight);setz(Z,x,q,true);voll.push(q)}
  else{const h=Z.offsetHeight,x=r.right-z.left+14,y=r.top-z.top+(r.height-h)/2;Z.classList.add('neben');Z.style.left=Math.round(x)+'px';Z.style.top=Math.round(y)+'px';voll.push([x,y,Z.offsetWidth,h])}}
 if(!B)return;let g=null,d=1/0;const frei=([x,y,w,h])=>y>oben+30&&y+h<oben+landE.clientHeight-24&&!voll.some(([a,b,c,e])=>x<a+c+10&&a<x+w+10&&y<b+e+12&&b<y+h+12);
 for(const x of P.open()){const o=Karte.ort(x.id);if(!o)continue;for(const ueber of[false,true]){const q=lage(B,o[0],ueber?o[1]+oben-26-B.offsetHeight:o[1]+oben+20);if(!frei(q))continue;const n=Math.hypot((o[0]-m.W*.56)/m.W,(o[1]-m.H*.6)/m.H)+(x.id===ziel0?-.2:0)+(ueber?.1:0);if(n<d){d=n;g=[x.id,o[0],q,ueber]}}}
 B.hidden=!g;if(g){ziel0=g[0];setz(B,g[1],g[2],g[3])}}
Karte.nach(()=>hinOrt());addEventListener('resize',()=>{ziel0=null;hinOrt()});
/* Anyone who uses the button no longer needs the hint */
zone.addEventListener('click',e=>{if(!hin)return;if(e.target.closest('#signalZ,.spans'))hinWeg('zeit');else if(e.target.closest('.mal')){hinWeg('linse')}else if(!$('#intel').hidden)hinWeg('punkt')});

/* ==================== Wiring ==================== */
hook('draw','',()=>{
 /* Once the plan has filled, the choice is done */
 if(ruhig&&!mitLink&&!ohneZiel())ruhig=false;
 if(document.body.classList.contains('anf-gleich')){document.body.classList.remove('anf-gleich');if(Store.inProbe&&!fenster()&&aufKarte())zeigeWahl()}
 else if(!wahl)setTimeout(los,0);
 zeigeLeiste();setTimeout(hinAn,500)});
/* A window was cancelled and the plan is still empty: the choice comes back */
document.addEventListener('close',e=>{if(!rueck||e.target.id==='anfang')return;setTimeout(()=>{if(!rueck||fenster())return;rueck=ruhig=false;P.later()},60)},true);
P.mod.start={los,ende,ziel,beende,get offen(){return!!wahl}};
}

/* ==================== Phone: bar at the bottom, back button, two fingers, keyboard ====================
   The bar is the same as on a computer (#tabs), css/phone.css puts it at the bottom edge. What does not fit there is in the “More” sheet. */
{
const{$,$$,h}=P,R=document.documentElement;
const klein=matchMedia('(max-width:760px),(max-height:500px) and (max-width:1199px)');
const UNTEN=new Set(['schlachtfeld','heute','plan','ki']);
const bereiche=()=>Object.values(P.NAV).filter(n=>P.views(n.id).length),zahl=i=>P.sum(P.hooks('zahl:'+i),f=>f());
const rest=()=>{const l=bereiche(),mitKi=l.some(n=>n.id==='ki');return l.filter(n=>!UNTEN.has(n.id)&&!(n.id==='strategie'&&!mitKi))};
const hier=()=>P.VIEW[P.S.v]?.gr;
P.slot('tabs','',()=>{const l=rest(),n=P.sum(l,z=>zahl(z.id)),an=!hier()||l.some(z=>z.id===hier());return h`<button type="button" id="hn-mehr" data-act="hn.mehr" aria-haspopup="dialog" aria-pressed="${an}">More${n?h` <span class="nz">${n>99?'99+':n}</span>`:''}</button>`});
const sig=e=>e?getComputedStyle(e).getPropertyValue('--sig').trim():'';
let blatt=null;
P.act('hn.mehr',()=>{
 const wert=s=>$(s)?.textContent.trim()||'',knopf=(ziel,t,u='',aus=false)=>h`<button type="button" data-act="hn.tu" data-w="${ziel}" style="--sig:${sig($(ziel))}"${aus?h` disabled`:''}><span>${t}${u?h`<small>${u}</small>`:''}</span></button>`;
 blatt=P.sheet({title:'More',cls:'hn-blatt',onClose:()=>{blatt=null},html:()=>h`<div class="hn-g">${rest().map(z=>{const n=zahl(z.id);return h`<button type="button" data-act="hn.zu" data-w="${z.id}" style="--sig:${sig($(`#tabs [data-nav="${z.id}"]`))}"${z.id===hier()?h` aria-current="page"`:''}>${z.name}${n?h` <span class="nz">${n>99?'99+':n}</span>`:''}</button>`})}</div>
 <div class="hn-g">${knopf('#opt','Features','Turn on and off')}${knopf('#mem','Storage',$('#mem').dataset.tip||wert('#sync'))}${knopf('#lk','Look',wert('#lk').replace(/^Look: /,''))}${knopf('#mv','Motion',/ on$/.test(wert('#mv'))?'Is on':'Is off')}${knopf('#undo','Undo',P.undo.at(-1)?.label||'Nothing to undo',!P.undo.length)}</div>`})});
P.act('hn.zu',b=>{const t=$(`#tabs [data-nav="${b.dataset.w}"]`);blatt?.close();t?.click()});
P.act('hn.tu',b=>{const z=b.dataset.w;/* Look and motion can be cycled through here, everything else leads on */if(z!=='#lk'&&z!=='#mv')blatt?.close();$(z)?.click();blatt?.neu()});

/* ---- Back button ---- Chrome on Android closes windows by itself. For the lenses a CloseWatcher registers.
   Where there is none, an entry lies in the history: Back then closes the topmost thing. If it is left over, the next Back skips it. */
const oberstes=()=>$$('dialog[open]').pop()||(Linsen.offen?'linse':$('#theatre').classList.contains('expanded')?'gross':null);
function schliesse(){const o=oberstes();if(!o)return false;if(o==='linse')Linsen.zu();else if(o==='gross')$('#expandZ').click();else if(o.dispatchEvent(new Event('cancel',{cancelable:true})))o.close();return true}
/* The Android app has no back button for the page. It calls P.zurueck() and learns whether there was something to close. */
P.zurueck=schliesse;
if(Programm.art!=='android'&&(klein.matches||matchMedia('(pointer:coarse)').matches)){
 let wache=null,war=false;
 const pruefe=()=>{const o=oberstes();
  if(window.CloseWatcher){const n=o==='linse'||o==='gross';if(n&&!wache){wache=new CloseWatcher();wache.onclose=()=>{wache=null;const o=oberstes();if(o==='linse'||o==='gross')schliesse();pruefe()}}else if(!n&&wache&&!$('dialog[open]')){const w=wache;wache=null;w.onclose=null;w.destroy()}}
  else if(!!o!==war){war=!!o;if(o&&!history.state?.ebene)history.pushState({ebene:1},'')}};
 const seh=(e,o)=>new MutationObserver(pruefe).observe(e,o);seh(document.body,{subtree:true,attributes:true,attributeFilter:['open']});seh(document.body,{childList:true});seh($('#theatre'),{attributes:true,attributeFilter:['class']});
 if(!window.CloseWatcher)addEventListener('popstate',()=>{if(history.state?.ebene){if(!oberstes())history.back();return}if(schliesse()){war=false;pruefe()}});
}

/* ---- Two fingers on the map and a lens: zoom and pan ---- */
for(const[id,los,tu]of[['topo',()=>Karte.loslassen?.(),(...a)=>Karte.finger?.(...a)],['linse',()=>Linsen.loslassen?.(),(...a)=>Linsen.finger?.(...a)]]){
 const c=$('#'+id),F=new Map();let alt=null;const mitte=()=>{const[a,b]=[...F.values()],r=c.getBoundingClientRect();return{x:(a.x+b.x)/2-r.left,y:(a.y+b.y)/2-r.top,d:Math.max(20,Math.hypot(a.x-b.x,a.y-b.y))}};
 c.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;F.set(e.pointerId,{x:e.clientX,y:e.clientY});if(F.size===2){los();alt=mitte();e.stopImmediatePropagation()}},true);
 c.addEventListener('pointermove',e=>{const f=F.get(e.pointerId);if(!f)return;f.x=e.clientX;f.y=e.clientY;if(F.size<2||!alt)return;e.stopImmediatePropagation();const n=mitte();tu(n.d/alt.d,n.x-alt.x,n.y-alt.y,n.x,n.y);alt=n},true);
 const weg=e=>{if(!F.delete(e.pointerId))return;if(alt){e.stopImmediatePropagation();if(!F.size)alt=null}};c.addEventListener('pointerup',weg,true);c.addEventListener('pointercancel',weg,true);
 /* With two fingers the page does not scroll along */
 for(const t of['touchstart','touchmove'])c.addEventListener(t,e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false})}
document.addEventListener('gesturestart',e=>{if(e.target.closest?.('#theatre'))e.preventDefault()});

/* ---- On-screen keyboard ---- The bar at the bottom makes room, windows adapt to the visible rest, the field stays in view. */
{const v=window.visualViewport;let hoch=0,breit=0;
 const feld=()=>{const a=document.activeElement;return a?.matches?.('textarea,select,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]),[contenteditable=true]')?a:null};
 const lage=()=>{if(!v)return;if(innerWidth!==breit){breit=innerWidth;hoch=0}hoch=Math.max(hoch,v.height);const an=klein.matches&&!!feld()&&v.height*v.scale<hoch-120;
  R.classList.toggle('tastatur',an);if(an){R.style.setProperty('--vh',Math.round(v.height)+'px');R.style.setProperty('--vt',Math.round(v.offsetTop)+'px')}else{R.style.removeProperty('--vh');R.style.removeProperty('--vt')}
  return an};
 let t=0;const sicht=()=>{if(!lage())return;clearTimeout(t);t=setTimeout(()=>{const f=feld();if(!f)return;const r=f.getBoundingClientRect(),d=f.closest('dialog'),u=d?.querySelector('.fuss,.bd-ef,.mm-fu')?.offsetHeight||0;if(r.top<v.offsetTop+50||r.bottom>v.offsetTop+v.height-u-8)f.scrollIntoView({block:'center'})},60)};
 v?.addEventListener('resize',sicht);v?.addEventListener('scroll',lage);document.addEventListener('focusin',()=>setTimeout(sicht,250));document.addEventListener('focusout',()=>setTimeout(lage,80))}
}
