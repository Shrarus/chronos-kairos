'use strict';
/* ==================== Phone: gestures ====================
   Swipe a row, swipe between views, pull to sync, hold to select, and the short movement when a view changes.
   Each of them only repeats what a button does as well: check mark and menu of the row, tabs, storage, “Edit several”. */
{
const{$,$$,h,it,on}=P,S=P.S,H=P.mod.handy,klein=H.klein,tick=a=>H.spuere(a),R=document.documentElement,TOUCH=P.grob||navigator.maxTouchPoints>0;
if(TOUCH){
 P.fn({id:'wischen',gr:'handy',name:'Swipe steps',text:'Swipe a step to the right and it is done, to the left and it is planned for tomorrow. The message below takes it back.',std:true,local:true});
 P.fn({id:'blaettern',gr:'handy',name:'Swipe between views',text:'Swipe sideways next to the content to go to the next view of the section.',std:true,local:true});
 P.fn({id:'ziehsync',gr:'handy',name:'Pull to sync',text:'Pull a view down from the top to sync right away. Only if the plan is connected.',std:true,local:true});
}
/* Whatever moves sideways by itself keeps its gesture */
const EIGEN='input[type=range],textarea,select,canvas,[data-scroll],.scroll,[data-zieh],.mbrett,.hn-bogen,#sub,#tabs,#theatre,[data-wisch=nein]',breit=(e,bis)=>{for(;e&&e!==bis;e=e.parentElement)if(e.scrollWidth>e.clientWidth+4&&/auto|scroll/.test(getComputedStyle(e).overflowX))return true;return false};
const morgen=()=>P.addD(P.today(),1);

/* ---- Rows ---- Only steps: whatever has something below it is not done with one movement. */
const zeileVon=t=>{const r=t.closest?.('.r');if(!r||t.closest('input[type=range],textarea,select'))return null;const c=$('[data-ck]',r);if(!c||c.closest('.r')!==r||c.disabled)return null;const x=it(c.dataset.ck);return x&&!P.kids(x.id).length&&P.rw?{r,was:x}:null};
/* What a movement to this side would do here. null: nothing */
const tatVon=(x,seite)=>{
 if(seite>0)return x.st==='fertig'?{t:'Open again',art:'auf',los:()=>P.patch(x.id,{st:'offen'},'Open again')}:{t:'Done',art:'gut',los:()=>P.patch(x.id,{st:'fertig'},'Done')};
 if(x.st==='fertig'||P.parked(x))return null;const heute=on('heute')&&P.mod.heute;
 if(heute&&x.p)return x.pd===morgen()?{t:'Choose a day',art:'tag',bleibt:true,los:()=>P.mod.heute.tagWahl([x.id])}:{t:'Tomorrow',art:'tag',los:()=>P.mod.heute.plane([x.id],morgen())};
 return x.e===morgen()?null:{t:'Due tomorrow',art:'tag',los:()=>P.mod.bedienung.verlege(x.id,'f',morgen())}};
let w=null;const WEG=78;
/* The strip behind the row: only as wide as the row has moved */
function streifen(){const b=w.r.getBoundingClientRect(),d=Math.abs(w.x1),e=w.el||(w.el=(()=>{const e=document.createElement('div');e.className='hn-wisch';(w.r.closest('dialog')||document.body).append(e);return e})()),s=w.x1>0?1:-1;
 if(s!==w.s){w.s=s;w.tat=tatVon(w.was,s);P.set(e,w.tat?h`<i></i><span>${w.tat.t}</span>`:'');e.className=`hn-wisch ${w.tat?.art||''} ${s>0?'rechts':'links'}`}
 Object.assign(e.style,{top:b.top+'px',height:b.height+'px',width:d+'px',left:(s>0?w.links:w.links+w.breit-d)+'px'});const da=!!w.tat&&d>=WEG;if(da!==w.da){w.da=da;e.classList.toggle('da',da);if(da)tick('tick')}}
function ende(ab){const z=w;w=null;if(!z?.an)return;const los=!ab&&z.da&&z.tat,r=z.r,fertig=()=>{z.el?.remove();r.classList.remove('hn-zieht');r.style.transform=r.style.transition=''};
 if(!H.bewegt()){fertig();if(los)z.tat.los();return}
 const ziel=los&&!z.tat.bleibt?z.s*(z.breit+20):0;r.style.transition='transform .18s cubic-bezier(.3,0,.2,1)';r.style.transform=`translateX(${ziel}px)`;if(z.el){z.el.style.transition='width .18s cubic-bezier(.3,0,.2,1),left .18s cubic-bezier(.3,0,.2,1)';z.el.style.width=Math.abs(ziel)+'px';z.el.style.left=(z.s>0?z.links:z.links+z.breit-Math.abs(ziel))+'px'}
 setTimeout(()=>{fertig();if(los){tick('gut');z.tat.los()}},180)}

/* ---- Between views ---- The view follows the finger, then the next one comes in from that side. */
let v=null;const nachbar=n=>{const g=P.VIEW[S.v]?.gr,l=g?P.views(g):[],i=l.indexOf(S.v);return i<0?null:l[i+n]||null};
function blaettere(ab){const z=v;v=null;if(!z?.an)return;const V=$('#view'),d=z.x1,t=performance.now()-z.t>90?0:z.v,n=d<0?1:-1,ziel=!ab&&(Math.abs(d)>innerWidth*.28||Math.abs(t)>.5&&Math.sign(t)===Math.sign(d)&&Math.abs(d)>30)?nachbar(n):null;
 V.style.transform=V.style.opacity='';if(ziel){richtung=n;tick('tick');P.go(ziel)}else if(H.bewegt())V.animate([{transform:`translateX(${d*.8}px)`,opacity:1-Math.abs(d)/900},{transform:'none',opacity:1}],{duration:180,easing:'cubic-bezier(.2,.8,.2,1)'})}

/* ---- Pull to sync ---- */
let z0=null,zug=null;const ZWEG=74;
const ringel=()=>zug||(zug=(()=>{const e=document.createElement('div');e.id='hn-zug';e.setAttribute('aria-hidden','true');P.set(e,h`<i></i>`);document.body.append(e);return e})());
async function abgleich(){const e=ringel();e.className='laeuft';e.style.transform='';tick('klick');await Store.sync();e.className='weg';setTimeout(()=>{e.remove();zug=null},220);
 P.toast(Store.mode==='ok'?'Up to date':Store.mode==='offline'?'No connection. Kairos syncs as soon as there is one.':Store.mode==='fehler'?'Not synced. The sign at the top says why.':'Saving')}

/* ---- One listener for all of them ---- */
document.addEventListener('touchstart',e=>{ende(true);blaettere(true);z0=null;if(!klein()||e.touches.length>1||document.body.classList.contains('zieht'))return;
 const t=e.touches[0],T=e.target,d=T.closest?.('dialog[open]'),p={x:t.clientX,y:t.clientY};if(!T.closest||R.classList.contains('tastatur')&&!d)return;
 const z=on('wischen')&&!document.body.classList.contains('bd-wahl')?zeileVon(T):null;if(z&&!breit(T,z.r))w={...z,...p,x1:0,s:0};
 if(d||document.body.classList.contains('atWar')||!T.closest('main'))return;
 if(!w&&on('blaettern')&&!T.closest(EIGEN)&&!breit(T,document.body))v={...p,x1:0,v:0,lx:p.x,t:performance.now()};
 if(scrollY<=0&&on('ziehsync')&&Store.cred&&!zug&&!T.closest('.scroll,[data-scroll],.mbrett'))z0={...p,w:0}},{passive:true});
document.addEventListener('touchmove',e=>{if(!w&&!v&&!z0)return;const t=e.touches[0];
 for(const g of[w,v,z0])if(g&&!g.an){const dx=t.clientX-g.x,dy=t.clientY-g.y;if(Math.hypot(dx,dy)<10)return;const seitlich=Math.abs(dx)>Math.abs(dy)*1.3;
  if(g===z0){if(seitlich||dy<0||scrollY>0||document.body.classList.contains('zieht')){z0=null;continue}}else if(!seitlich||document.body.classList.contains('zieht')){g===w?w=null:v=null;continue}
  g.an=true;g.x=t.clientX;g.y=t.clientY;if(g===w){const b=w.r.getBoundingClientRect();w.links=b.left;w.breit=b.width;w.r.classList.add('hn-zieht');v=z0=null}else if(g===v)z0=null;else{w=v=null}break}
 const g=w?.an?w:v?.an?v:z0?.an?z0:null;if(!g)return;if(e.cancelable)e.preventDefault();
 if(g===w){let d=t.clientX-w.x;if(!tatVon(w.was,d>0?1:-1))d*=.2;else if(Math.abs(d)>WEG*1.6)d=Math.sign(d)*(WEG*1.6+(Math.abs(d)-WEG*1.6)*.35);w.x1=d||.5;w.r.style.transform=`translateX(${d}px)`;streifen()}
 else if(g===v){const n=performance.now(),dt=n-v.t;if(dt>0){v.v=.6*v.v+.4*(t.clientX-v.lx)/dt;v.t=n;v.lx=t.clientX}let d=t.clientX-v.x;if(!nachbar(d<0?1:-1))d*=.2;v.x1=d;if(H.bewegt()){const V=$('#view');V.style.transform=`translateX(${d*.8}px)`;V.style.opacity=1-Math.abs(d)/900}}
 else{const d=Math.max(0,t.clientY-z0.y)*.55,da=d>=ZWEG,r=ringel();if(da!==z0.da){z0.da=da;if(da)tick('tick')}z0.w=d;r.className=da?'da':'';r.style.setProperty('--w',Math.min(1,d/ZWEG));r.style.transform=`translate(-50%,${Math.min(d,ZWEG+18)}px)`}},{passive:false});
const los=ab=>{if(w){const an=w.an;an?ende(ab):w=null}if(v){v.an?blaettere(ab):v=null}if(z0){const z=z0;z0=null;if(z.an)if(!ab&&z.da)abgleich();else if(zug){zug.className='weg';zug.style.transform='';const e=zug;zug=null;setTimeout(()=>e.remove(),200)}}};
document.addEventListener('touchend',()=>los(false));document.addEventListener('touchcancel',()=>los(true));

/* ---- Hold a row ---- In lists where several can be chosen, the first one is chosen. Everywhere else the menu of the entry opens (app.js). */
document.addEventListener('contextmenu',e=>{if(!klein()||!P.rw||!on('mehrfach')||!['ziele','tabelle','liste'].includes(S.v)||P.mod.bedienung.wahlDa())return;const b=e.target.closest?.('#view [data-ed],#view .r'),id=b?.dataset.ed||b&&$('[data-ed]',b)?.dataset.ed;if(!id||!it(id))return;
 e.preventDefault();e.stopImmediatePropagation();tick('klick');P.mod.bedienung.wahlAn(true,[id])},true);

/* ---- A new view comes in ---- from the side it lies on: within a section by its tabs, between sections by the bar below. */
const ORT=['schlachtfeld','missionen','heute','plan','ki'],platz=i=>{const g=P.VIEW[i]?.gr,o=ORT.indexOf(g);return(o<0?8:o)*100+(g?P.views(g).indexOf(i):0)};
let vor=S.v,richtung=0;
/* A device that draws fewer than about 18 pictures a second gets no movement: it would only see a half-finished one. Measured after every change, so it comes back by itself. */
let traege=false,misst=false;const messen=()=>{if(misst||document.hidden)return;misst=true;const z=[];let a=0;const f=t=>{if(a)z.push(t-a);a=t;if(z.length<9)requestAnimationFrame(f);else{misst=false;traege=z.sort((x,y)=>x-y)[4]>55}};requestAnimationFrame(f)};
setTimeout(messen,1500);
let kommt=null;
P.hook('draw','',()=>{if(vor===S.v)return;const n=richtung||Math.sign(platz(S.v)-platz(vor));richtung=0;vor=S.v;kommt?.cancel();kommt=null;if(!klein())return;messen();if(traege||!H.bewegt()||S.v==='schlachtfeld')return;
 const a=kommt=$('#view').animate([{transform:`translateX(${n*26}px)`,opacity:0},{transform:'none',opacity:1}],{duration:190,easing:'cubic-bezier(.2,.7,.2,1)'});a.onfinish=()=>{if(kommt===a)kommt=null}});
}
