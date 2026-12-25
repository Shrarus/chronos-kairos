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
 <fieldset class="wide anf-b"><legend>Area</legend>${Object.entries(P.AREA).map(([k,n])=>h`<label style="${P.col(k)}"><input type="radio" name="b" value="${k}"><span>${P.bzeichen(k,22,true)}${n}</span></label>`)}</fieldset>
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
function hinWeg(k){if(!hin)return;if(k)$(`[data-h="${k}"]`,hin)?.remove();if(!k||!hin.childElementCount){hin.remove();hin=null}else hinOrt()}
act('anf.hin',b=>hinWeg(b.closest('.anf-h').dataset.h));
/* First the lens and the period, then the mountain: its hint looks for a peak that still has room beside it. */
function hinOrt(){
 if(!hin)return;const m=Karte.mass,z=zone.getBoundingClientRect(),W=zone.clientWidth,H=k=>$(`[data-h="${k}"]`,hin),voll=[],oben=landE.offsetTop;if(!m)return;
 const lage=(e,x,y)=>{const w=e.offsetWidth;return[P.clamp(x-w/2,8,Math.max(8,W-w-8)),y,w,e.offsetHeight]};
 const setz=(e,x,[l,y,w],ueber)=>{e.classList.remove('neben');e.classList.toggle('ueber',!!ueber);e.style.left=Math.round(l)+'px';e.style.top=Math.round(y)+'px';e.style.setProperty('--pf',Math.round(P.clamp(x-l,12,w-12))+'px')};
 const L=H('linse'),Z=H('zeit'),B=H('punkt');
 /* On a phone the rows lie close together: one hint after the other, above its target */
 if(m.mobil){const an=hin.firstElementChild;for(const e of hin.children)e.hidden=e!==an;if(an!==B){const r=$(an===L?'.mal[data-linse="gefuege"]':'.spans')?.getBoundingClientRect();an.hidden=!r?.width;if(!an.hidden){const x=r.left-z.left+r.width/2;setz(an,x,lage(an,x,r.top-z.top-12-an.offsetHeight),true)}return}}
 else{
 if(L){const r=$('.mal[data-linse="gefuege"]')?.getBoundingClientRect();L.hidden=!r?.width;if(!L.hidden){const x=r.left-z.left+r.width/2,q=lage(L,x,r.bottom-z.top+10);setz(L,x,q);voll.push(q)}}
 if(Z){const r=$('#signalZ').getBoundingClientRect();Z.hidden=!r.width;{const h=Z.offsetHeight,x=r.right-z.left+14,y=r.top-z.top+(r.height-h)/2;Z.classList.add('neben');Z.style.left=Math.round(x)+'px';Z.style.top=Math.round(y)+'px';voll.push([x,y,Z.offsetWidth,h])}}}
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
