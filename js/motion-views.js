'use strict';
/* What a shake means in the views, and the phone lying face down. The map has its own (js/map-phone.js), the lenses too (js/lens-shake.js).
   Pattern: movement up to two seconds, then one sentence with numbers from the plan and, where it helps, one button. Nothing here changes the plan: that takes a tap on a button that says what it does,
   goes through P.save and can be undone. Without motion the result appears at once. While the card is open a view may show something different (levelled water, a sorted mind map), closing it brings everything back.
   Above every entry it says what the shake means. Views without an entry of their own get the fallback '*'. */
{
const{$,$$,h,on,it,clamp,fN,fP,pl,fD,fDk,fDw,today,addD,diffD,sum}=P,M=P.mod.motion;
if(M){
const V=()=>$('#view'),leicht=matchMedia('(prefers-reduced-motion:reduce)'),ruhig=()=>document.documentElement.dataset.mv!=='an'||leicht.matches;
const std=n=>fN(Math.round(n*10)/10)+'\u00a0h',rest=x=>x.h?Math.max(0,x.h-P.s.minuten(x.id)/60):0,kurz=(t,n=30)=>t.length>n?t.slice(0,n-1).trimEnd()+'…':t,zt=x=>`“${x.t}”`;
const tag=D=>D===today()?'today':fDw(D),frist=x=>!x.e?'no date':x.e<today()?pl(diffD(x.e,today()),'day','days')+' overdue':x.e===today()?'due today':'due '+fD(x.e);
/* Duration in words, rounded from three weeks on */
const dauer=n=>{n=Math.abs(Math.round(n));return n<21?pl(n,'day','days'):n<140?pl(Math.round(n/7),'week','weeks'):n<700?pl(Math.round(n/30.44),'month','months'):fN(n/365.25)+' years'};
const und=l=>l.length<2?l[0]||'':l.slice(0,-1).join(', ')+' and '+l[l.length-1];
const zeigen=x=>({text:'Open the step',los:()=>P.openEd(x.id)}),heuteK=x=>P.rw&&on('heute')&&x.pd!==today()?[{text:'Do it today',los:()=>P.mod.heute.plane([x.id],today())}]:[];
const nochmal=text=>({text,los:()=>M.schuettle()});
/* An action of another module, exactly as if its own button had been tapped */
const tippe=a=>{const b=document.createElement('button');b.dataset.act=a;b.hidden=true;V().append(b);b.click();b.remove()};

/* ---------- One shake at a time ---------- */
let zug=0;const HALT=[];
const dann=(ms,f)=>{const z=zug,v=P.S.v;setTimeout(()=>{if(z===zug&&P.S.v===v)f()},ms)},nach=(ms,f)=>!ms||ruhig()?f():dann(ms,f);
/* Movement whose end stays as long as the card is open. dunkel() lets it go back from where it is. */
const halt=(e,kf,ms,prop='translate',opt={})=>{const a=e.animate(ruhig()?[kf[kf.length-1],kf[kf.length-1]]:kf,{duration:ruhig()?1:ms,easing:'ease-out',fill:'both',...opt});HALT.push({a,e,prop});return a};
function dunkel(){for(const e of $$('.bw-licht'))e.classList.remove('bw-licht');for(const e of $$('.bw-weg'))e.remove();
 for(const{a,e,prop}of HALT.splice(0)){const j=getComputedStyle(e)[prop];a.cancel();if(!ruhig()&&e.isConnected)e.animate([{[prop]:j},{}],{duration:340,easing:'ease-in-out'})}}
/* Brings an element between the head and the line unten, so that the card does not cover what it talks about. At the end of a page it gets room to scroll. What scrolls sideways, like the calendar of the last year, is brought into view as well. */
function hole(e,unten=innerHeight*.45){if(!e)return;
 for(let p=e.parentElement;p&&p!==V();p=p.parentElement)if(p.scrollWidth>p.clientWidth+4&&/auto|scroll/.test(getComputedStyle(p).overflowX)){const a=p.getBoundingClientRect(),b=e.getBoundingClientRect();if(b.width<a.width&&(b.left<a.left+4||b.right>a.right-4))p.scrollBy({left:b.left-a.left-(a.width-b.width)/2,behavior:ruhig()?'auto':'smooth'})}
 const r=e.getBoundingClientRect(),ob=innerHeight<520?62:112;if(r.top>=ob-6&&(r.bottom<=unten||r.top<ob+40))return;
 const w=r.top-ob-Math.max(8,Math.min(40,(unten-ob-r.height)/2)),D=document.documentElement,fehlt=w-(D.scrollHeight-innerHeight-scrollY);if(fehlt>0){const p=document.createElement('div');p.className='bw-weg';p.style.cssText=`height:${Math.ceil(fehlt)}px;flex:none;order:99`;V().after(p)}
 scrollBy({top:w,behavior:ruhig()?'auto':'smooth'})}
const licht=l=>{for(const e of l)e.classList.add('bw-licht')};
/* Sideways the card takes one half of the screen, the other one belongs to what it talks about (links: the right half is needed) */
const quer=()=>innerHeight<520&&innerWidth>innerHeight;
const zeig=(o,l,holen=true)=>{l=(l||[]).filter(Boolean);const r=l[0]?.getBoundingClientRect(),m=M.ergebnis({...o,cls:quer()&&(o.links||r&&r.width<innerWidth*.5&&r.left+r.width/2>innerWidth*.54)?'links':'',zu:dunkel});licht(l);if(holen&&l.length)hole(l[0],m.el.getBoundingClientRect().top-12);M.spuere('gut');return m};
const ZEILE='.r,.hz-wc,.tl,.mm-rk,.bd-qk,.st-zl,.st-kn,.cd,.bd-kz,.ms-z,.tafel,article,tr,li',zeile=id=>{for(const e of $$(`#view [data-ed="${CSS.escape(id)}"],#view [data-id="${CSS.escape(id)}"]`))if(e.offsetParent){const z=e.closest(ZEILE);return z&&V().contains(z)?z:e}return null};
const ruettle=(q,k)=>P.chart.loese($$(q),k);
/* A shake in a view always starts with a clean table */
const sicht=(id,name,text,f,mehr={})=>M.dazu({ort:id==='*'?'*':'view:'+id,name,text,gilt:()=>P.items().length>0,...mehr,schuettel(k,o){zug++;dunkel();f(k,o)}});
/* Goes through a list, one shake after another */
const RUNDE=new Map(),reihum=(key,l,id=z=>z.id)=>{let s=RUNDE.get(key);if(!s)RUNDE.set(key,s=new Set());let z=l.find(q=>!s.has(id(q)));if(!z){s.clear();z=l[0]}if(z)s.add(id(z));return z};

/* ==================== A step for now ====================
   Today, and every view without a chart. The best step by the points of “Best next step” that fits into the hours left today: hours of the day minus tracked time.
   Every shake shows the next one. Steps that wait for another one never come up. */
function jetzt(k){
 const T=today(),da=P.s.stundenAm(T),frei=Math.max(0,da-P.s.minuten(null,T,T)/60),l=P.mod.minmax.beste();
 nach(ruettle('#view .r,#view .hz-wc,#view .tafel',k),()=>{if(!l.length)return zeig({titel:'A step for now',satz:P.open().length?'Every open step waits for another one.':'No step is open.'});
  const passt=l.filter(z=>rest(z.x)>.05&&rest(z.x)<=frei+.01),z=reihum('jetzt',passt.length?passt:l,q=>q.x.id),x=z.x,r=rest(x),g=z.g.filter(q=>q.p>0&&!q.t.startsWith('score')).map(q=>q.t).slice(0,3);
  const zeit=passt.length?`takes ${std(r)}, and ${std(frei)} of today are left.`:frei<=0?da?`is next. Today’s ${std(da)} are used up.`:'is next. Today has no hours for your plan.':x.h&&r<.05?'is next. Its estimated time is used up.':x.h?`is next, but it takes ${std(r)}, and only ${std(frei)} of today are left.`:'is next. It has no estimate yet.';
  zeig({titel:'A step for now',satz:h`<b>${zt(x)}</b> ${zeit}${g.length?` Why this one: ${und(g)}.`:''}`,knoepfe:[...heuteK(x),zeigen(x)]},[zeile(x.id)])})}
sicht('heute','Another step','Suggests a step that fits into the hours left today, with the reason. Every shake shows another one.',jetzt,{gilt:()=>P.open().length>0});

/* ==================== Everything else ====================
   With a chart: its bars, dots and lines come loose, settle exactly where they were, and the value that stands out most is lit, with its number (P.chart.auffallend). Without a chart: a step for now. */
const bild=()=>!!$('#view [data-ch],#view .heat'),FERN=new Set(['ki','ki-verbindung','google'])/* a chat and connections: nothing to shake there */;
function abstehend(k){const q=bild()&&P.chart.schuettle(V());if(!q)return jetzt(k);nach(P.chart.loese(q.teile,k),()=>zeig({titel:'What stands out',satz:q.satz},[q.el]))}
sicht('*',()=>bild()?'What stands out':'A step for now',()=>bild()?'Loosens the chart in the middle of the screen and lights the value that stands out most.':'Suggests a step that fits into the hours left today, with the reason.',abstehend,{gilt:()=>!FERN.has(P.S.v)&&(bild()||P.open().length>0)});

/* ==================== Water: Week and Workload ==================== */
/* The level sloshes and comes to rest at the new height, in percent of the bar */
const wasser=(e,von,bis,k)=>halt(e,[von,von+22+14*k,bis-16,bis+10,bis-5,bis+2,bis].map(v=>({width:clamp(v,1,100)+'%'})),1300+Math.random()*250,'width',{easing:'ease-in-out'});
/* Week. The levels of the days even out, as a proposal: steps of days that are too full go to days of the same week with room, never past their deadline, never before their start.
   Steps that wait, that are fixed or running stay, and nothing that others wait for moves back. Counted like the view itself (lastAm): planned and due hours against the hours of the day. */
function ebne(){
 const H=P.mod.heute,F=$$('#view .hz-wt[data-w]').map(e=>{const D=e.dataset.w,l=H.lastAm(D);return{e,D,v:l.summe,da:l.da}}),T=today(),mv=[],voll=f=>f.v-f.da,vorn=new Set(),da=new Set(),lauf=H.lauf()?.id;
 for(const x of P.open())for(const y of P.s.blockiert(x))vorn.add(y.id);
 const L=new Map(F.map(f=>{const s=H.satz(f.D);return[f,[...s.plan,...s.faellig].filter(x=>{const n=!da.has(x.id)&&!x.fix&&x.st!=='laeuft'&&x.id!==lauf&&!x.ph&&rest(x)>0&&!P.s.blockiert(x).length;if(n)da.add(x.id);return n}).sort((a,b)=>rest(b)-rest(a))]}));
 const such=()=>{for(const f of F.filter(f=>voll(f)>.25).sort((a,b)=>voll(b)-voll(a)))for(const x of L.get(f)){const r=rest(x),z=F.filter(g=>g!==f&&g.da-g.v>=r-.01&&(!x.s||g.D>=x.s)&&(!x.e||x.e<T||g.D<=x.e)&&(g.D<f.D||!vorn.has(x.id))).sort((a,b)=>voll(a)-voll(b))[0];if(z)return{f,x,z,r}}return null};
 for(let i=0,q;i<60&&(q=such());i++){q.f.v-=q.r;q.z.v+=q.r;L.set(q.f,L.get(q.f).filter(x=>x!==q.x));mv.push({x:q.x,von:q.f.D,nach:q.z.D,h:q.r})}
 return{F,mv}}
sicht('woche','Level the days','The hours of the days even out like water. You see which steps would have to move, nothing moves by itself.',k=>{
 const{F,mv}=ebne(),zuviel=F.filter(f=>f.v-f.da>.25),n=mv.length,w=D=>fDw(D).split(' ')[0];
 hole(F[0].e);for(const f of F){const i=$('.led i',f.e),von=parseFloat(i?.style.width)||0;if(i)wasser(i,von,f.da?clamp(f.v/f.da*100,0,100):f.v?100:0,k)}
 nach(1500,()=>{const reste=zuviel.length?`Still too full: ${und(zuviel.slice(0,3).map(f=>`${w(f.D)} by ${std(f.v-f.da)}`))}.`:'Then no day is too full.',frei=[...F].sort((a,b)=>(b.da-b.v)-(a.da-a.v))[0];
  if(n)return zeig({titel:'Levelled',satz:`${n===1?'One step':fN(n)+' steps'} could go to other days of this week, ${std(sum(mv,m=>m.h))} in all. ${reste}`,punkte:mv.slice(0,6).map(m=>({id:m.x.id,text:m.x.t,wert:`${std(m.h)}, ${w(m.von)} to ${w(m.nach)}`})),
   knoepfe:P.rw?[{text:n===1?'Move this step':`Move these ${n} steps`,los:()=>P.save(mv.map(m=>[m.x.id,{...m.x,pd:m.nach,ph:''}]),n===1?`Step moved to ${fDw(mv[0].nach)}`:`${n} steps moved to other days`)}]:[]},F.filter(f=>mv.some(m=>m.nach===f.D)).map(f=>f.e));
  if(zuviel.length)return zeig({titel:'Nothing to level',satz:`${und(zuviel.slice(0,3).map(f=>`${w(f.D)} has ${std(f.v-f.da)} too much`))}, but no step can move within this week: there is no room before its deadline, or it is fixed, running or waiting.`},zuviel.slice(0,1).map(f=>f.e));
  zeig({titel:'Level',satz:`No day of this week is too full. ${frei&&frei.da-frei.v>.05?`The most room is on ${tag(frei.D)}: ${std(frei.da-frei.v)}.`:'None has room left either.'}`},frei?[frei.e]:[])})},{gilt:()=>P.open().length>0&&!!$('#view .hz-wt[data-w]')});
/* Workload. The same with whole weeks: how many weeks stop being too full if steps with slack move by whole weeks (the calculation of “Level the workload”, with its limits). */
sicht('auslastung','Level the weeks','The hours of the weeks even out like water. You see how many full weeks could be relieved by moving steps with slack.',k=>{
 const G=P.mod.strategie,g=P.memo('bw-glatt',()=>G.glaette()),n=g.mv.length;let ms=0;hole($('#view .st-ar')||$('#view .au-bs')||$('#view [data-ch]'));
 for(const e of $$('#view .st-ar .st-ab>span')){const v=parseFloat(e.style.width)||0;wasser(e,v,v,k);ms=1500}
 nach(ms||ruettle('#view [data-ch] .sl,#view .au-bs i,#view .au-bs em',k),()=>{const voll=$$('#view .st-az.voll').slice(0,3),r=G.lastJetzt(),wk=z=>r.kum[z.b+1]-r.kum[z.a],grenze=P.opt('auslastung.grenze')/100,erste=G.zeitraeume('w',Math.ceil(r.bis/7)+2).find(z=>G.imZr(r.ges,z)>wk(z)*grenze+.5);
  if(n)return zeig({titel:'Levelled',satz:`${pl(g.vorher,'week is','weeks are')} too full${erste?`, ${g.vorher>1?'the first is ':''}the week of ${fD(erste.v)}`:''}. If ${n===1?'one step moves':fN(n)+' steps move'} by whole weeks, ${g.nachher?`${g.nachher} ${g.nachher===1?'is':'are'} left`:'none is left'}. Fixed dates and the ends of goals stay as they are.`,
   punkte:g.mv.slice(0,5).map(m=>({id:m.x.id,text:m.x.t,wert:pl(Math.abs(m.k),'week','weeks')+(m.k>0?' later':' earlier')})),knoepfe:P.rw?[{text:'Review these moves',los:()=>tippe('st.glatt')}]:[]},voll);
  if(g.vorher)return zeig({titel:'Nothing to level',satz:`${pl(g.vorher,'week is','weeks are')} too full, but no step can move without breaking a fixed date, a predecessor or the end of a goal.`,knoepfe:P.VIEW.szenarien&&on('szenarien')?[{text:'What else would help',los:()=>P.go('szenarien')}]:[]},voll);
  const W=G.zeitraeume('w',12).map((z,i)=>({z,i,h:G.imZr(r.ges,z),k:wk(z)})).filter(w=>w.k>.05),q=w=>w.h/w.k,hoch=W.reduce((a,b)=>!a||q(b)>q(a)?b:a,null);if(!hoch)return zeig({titel:'Level',satz:'No hours are set for the next twelve weeks.'});
  zeig({titel:'Level',satz:`No week is too full. The fullest of the next twelve is the week of ${fD(hoch.z.v)}, with ${std(hoch.h)} of ${std(hoch.k)}.`},[$('#view .st-az[data-k="az'+hoch.i+'"]')])})},{gilt:()=>P.open().length>0});

/* ==================== One possible future: Forecast, What if, Deadline check ====================
   The forecast calculates several hundred runs, each with a pace drawn from past weeks and with estimates that are off like before. A shake takes one of these runs out, a different one each time,
   and puts the end of every goal on its bar. What was thrown before stays, so that the throws grow into the distribution whose outline is the sum of all runs. */
const WURF=new WeakMap();
function zukunft(k,n=1){
 const G=P.mod.strategie,r=P.S.v==='szenarien'?G.rechne(G.saub(P.S.stSz)):G.rechne(),LANG=G.kern.LANG,Z=r.ziele,E=r.m.ende,dat=d=>G.kern.dat(G.lage().t0+d),spaet=(g,i)=>!(g.soll>=0&&E[g.i][i]<=Math.max(g.soll,6)),mit=Z.filter(g=>g.soll!==null);if(!Z.length)return jetzt(k);
 let w=WURF.get(r);if(!w)WURF.set(r,w=[]);if(w.length+n>r.R)w.length=0;const da=new Set(w);while(n--){let i;do i=Math.floor(Math.random()*r.R);while(da.has(i));da.add(i);w.push(i)}
 const i=w[w.length-1],ende=P.memo('bw-ende'+JSON.stringify(r.z),()=>Array.from({length:r.R},(_,q)=>Math.max(...Z.map(g=>E[g.i][q])))),so=[...ende].sort((a,b)=>a-b),sk=parseInt($('#view .st-ax span')?.textContent)||52;let ms=0;hole($('#view .st-zb')?.closest('.st-zl'));
 for(const g of mit){const b=$$(`#view .st-zl [data-id="${CSS.escape(g.id)}"],#view .st-zl [data-ed="${CSS.escape(g.id)}"]`)[0]?.closest('.st-zl')?.querySelector('.st-zb');if(!b)continue;
  for(const q of w.slice(-40)){const x=clamp(50+(E[g.i][q]-g.soll)/7/sk*50,1,99),e=document.createElement('i');e.className='bw-weg bw-wurf'+(q===i?' neu':'');e.style.left=x+'%';b.append(e);
   if(q===i&&!ruhig()){ms=1250;const d=b.clientWidth*(50-x)/100;e.animate([{translate:`${d}px -46px`,opacity:0},{translate:`${d*.7}px 0`,opacity:1,offset:.34,easing:'ease-out'},{translate:`${d*.35}px -13px`,offset:.52,easing:'ease-in'},{translate:`${d*.1}px 0`,offset:.72,easing:'ease-out'},{translate:`${d*.03}px -4px`,offset:.86},{translate:'0 0'}],{duration:900+Math.random()*300,easing:'ease-in'})}}}
 if(!ms)ms=ruettle('#view .st-zb i,#view .kz,#view .st-ur,#view .tafel',k);
 nach(ms,()=>{const gut=mit.filter(g=>!spaet(g,i)).length,fern=ende[i]>=LANG,a=Math.min(...w.map(q=>ende[q])),z=Math.max(...w.map(q=>ende[q])),wann=d=>d>=LANG?'more than ten years from now':fD(dat(d));
  /* Outline: all runs. Filled: the throws so far, on the scale of the outline as soon as there are enough */
  const lo=so[Math.floor(r.R*.01)],hi=Math.max(lo+14,so[Math.ceil(r.R*.99)-1]),B=16,fach=d=>clamp(Math.floor((d-lo)/(hi-lo)*B),0,B-1),A=new Array(B).fill(0),C=new Array(B).fill(0);for(const d of ende)A[fach(d)]++;for(const q of w)C[fach(ende[q])]++;const mx=Math.max(...A),sc=Math.max(5,w.length*mx/r.R,...C);
  const schlimm=mit.filter(g=>spaet(g,i)).sort((p,q)=>(E[q.i][i]-q.soll)-(E[p.i][i]-p.soll)).slice(0,3);
  zeig({links:true,titel:'One possible future',satz:`${fern?'In this one, not everything gets done within ten years.':`In this one, everything is done on ${fD(dat(ende[i]))}.`} ${mit.length?`${gut?fN(gut):'None'} of ${pl(mit.length,'goal','goals')} ${gut<2?'is':'are'} on time.`:'No goal has a deadline.'}`,
   html:h`<div class="bw-vt" aria-hidden="true">${A.map((v,q)=>h`<i class="${q===fach(ende[i])?'neu':''}"><s style="height:${Math.round(v/mx*100)}%"></s><u style="height:${Math.round(C[q]/sc*100)}%"></u></i>`)}</div><p class="bw-vx" aria-hidden="true"><span>${lo>=LANG?'':P.fMon(dat(lo))}</span><span>${hi>=LANG?'10 years or more':P.fMon(dat(hi))+(so[r.R-1]>hi?' or later':'')}</span></p><p class="mut">${w.length===1?`One of ${fN(r.R)} calculated futures. The outline shows all of them.`:`${fN(w.length)} thrown so far, done between ${wann(a)} and ${wann(z)}. The outline shows all ${fN(r.R)}.`}</p>`,
   punkte:schlimm.map(g=>({id:g.id,text:g.x.t,wert:E[g.i][i]>=LANG?'more than ten years':dauer(E[g.i][i]-g.soll)+' late',rot:true})),knoepfe:[nochmal('Throw another one'),{text:'Throw 20',los(){zug++;dunkel();zukunft(.6,20)}}]},[])})}
const ZK=['Throw a future','Takes one of the calculated futures at random and shows when each goal is done in it. Every shake throws another one, and the throws add up to a distribution.',k=>zukunft(k),{gilt:()=>P.open().length>0}];
for(const v of ['prognose','szenarien','termincheck'])sicht(v,...ZK);

/* ==================== Matrix ====================
   At rest the view already keeps the points apart, just enough to hit each one (js/mod-minmax.js). A shake lets them fall back to where they really are, then they spring farther apart and get their names,
   as far as there is room. The sentence says how many share a place, and counts the first field of the list below, in “Important and urgent” that is “Do now”. */
sicht('matrix','Spread the points','The points fall to their real place, spring apart and get their names. The sentence says what stands in the most important field.',k=>{
 const F=$('#view .pwf'),A=F?$$('.pp',F):[];if(!A.length)return jetzt(k);const R=F.getBoundingClientRect(),W=R.width,H=R.height,ab=$('#view .mm-ml section'),vorn=new Set($$('.mm-mk',ab||V()).map(e=>e.dataset.id));
 const p=A.map(e=>{const r=e.getBoundingClientRect(),[vx=0,vy=0]=getComputedStyle(e).translate.split(' ').map(v=>parseFloat(v)||0),x=r.left-R.left+r.width/2,y=r.top-R.top+r.height/2;return{e,x,y,vx,vy,x0:x-vx,y0:y-vy,b:parseFloat(getComputedStyle(e,'::before').width)||r.width,id:e.dataset.id}}),nah=p.filter((a,i)=>p.some((b,j)=>i!==j&&Math.hypot(a.x0-b.x0,a.y0-b.y0)<(a.b+b.b)*.45)).length;
 /* Whoever stands at the edge cannot give way there, so its neighbour gets pushed again in the next round */
 for(let t=0;t<260;t++)for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){const a=p[i],b=p[j],s=(a.b+b.b)/2+12;let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=s)continue;if(d<.5){dx=Math.cos(i*2.4+j);dy=Math.sin(i*2.4+j);d=1}const m=(s-d)/2*.6;a.x=clamp(a.x-dx/d*m,a.b/2,W-a.b/2);a.y=clamp(a.y-dy/d*m,a.b/2+16,H-a.b/2-16);b.x=clamp(b.x+dx/d*m,b.b/2,W-b.b/2);b.y=clamp(b.y+dy/d*m,b.b/2+16,H-b.b/2-16)}
 p.forEach((q,i)=>{const dx=q.x-q.x0,dy=q.y-q.y0,w=(10+16*k),a=i*2.4;halt(q.e,[{translate:`${q.vx}px ${q.vy}px`},{translate:`${(q.vx+Math.cos(a)*w).toFixed(1)}px ${(q.vy+Math.sin(a)*w).toFixed(1)}px`,offset:.2},{translate:'0 0',offset:.45},{translate:'0 0',offset:.58},{translate:`${(dx*1.18).toFixed(1)}px ${(dy*1.18).toFixed(1)}px`,offset:.82},{translate:`${dx.toFixed(1)}px ${dy.toFixed(1)}px`}],1300)});
 nach(1350,()=>{const belegt=p.map(q=>[q.x-q.b/2,q.y-q.b/2,q.x+q.b/2,q.y+q.b/2]);
  for(const q of [...p].sort((a,b)=>vorn.has(b.id)-vorn.has(a.id))){const x=it(q.id);if(!x)continue;const e=document.createElement('span');e.className='bw-weg bw-schild'+(vorn.has(q.id)?' vorn':'');e.textContent=kurz(x.t,18);e.setAttribute('aria-hidden','true');F.append(e);const w=e.offsetWidth,hh=e.offsetHeight,g=q.b/2+3;
   const frei=[[q.x+g,q.y-hh/2],[q.x-g-w,q.y-hh/2],[q.x-w/2,q.y-g-hh],[q.x-w/2,q.y+g],[q.x-w+q.b/2,q.y-g-hh],[q.x-w+q.b/2,q.y+g]].find(([a,b])=>a>=1&&b>=1&&a+w<=W-1&&b+hh<=H-1&&!belegt.some(r=>a<r[2]&&a+w>r[0]&&b<r[3]&&b+hh>r[1]));
   if(!frei){e.remove();continue}e.style.left=frei[0]+'px';e.style.top=frei[1]+'px';belegt.push([frei[0],frei[1],frei[0]+w,frei[1]+hh])}
  const name=ab?$('h3',ab).firstChild.textContent.trim():'',l=[...vorn].map(it).filter(Boolean);
  zeig({titel:'Spread out',satz:`${nah?`${fN(nah)} points share a place with another one. `:''}“${name}” holds ${l.length} of ${p.length}${l.length?`, first ${zt(l[0])}, ${frist(l[0])}`:''}.`,punkte:l.slice(0,4).map(x=>({id:x.id,text:x.t,wert:frist(x),rot:P.late(x)}))},p.filter(q=>vorn.has(q.id)).map(q=>q.e),false);const o=quer()?14:130;if(quer()||R.top<90||R.top>innerHeight*.3)scrollBy({top:R.top-o,behavior:ruhig()?'auto':'smooth'})})});

/* ==================== Ranking and Duels ==================== */
/* Ranking. Two neighbours whose scores are almost the same: here the order says little, and a duel would decide. Every shake shows the next closest pair among the first 25. */
sicht('rangliste','Closest pair','Shows two neighbours whose scores are almost the same. There the order says little.',k=>{const l=P.mod.minmax.rang().slice(0,25);if(l.length<2)return jetzt(k);
 nach(ruettle('#view .mm-rk',k),()=>{const p=l.slice(1).map((b,i)=>({a:l[i],b,n:i+1,id:l[i].x.id+b.x.id,d:Math.abs(l[i].s-b.s)/Math.max(1e-9,Math.abs(l[i].s))})).sort((q,r)=>q.d-r.d),q=reihum('rang',p),z=v=>fN(Math.round(v*100)/100);
  zeig({titel:'Closest pair',satz:`Places ${q.n} and ${q.n+1} are ${q.d<1e-6?'level':`only ${fP(Math.max(1,q.d*100))} apart`}: ${zt(q.a.x)} with ${z(q.a.s)} and ${zt(q.b.x)} with ${z(q.b.s)}.`,punkte:[q.a,q.b].map(e=>({id:e.x.id,text:e.x.t,wert:[e.x.h?std(rest(e.x)):'no estimate',frist(e.x)].join(', '),rot:P.late(e.x)})),knoepfe:on('duell')?[{text:'Go to the duels',los:()=>P.go('duell')}]:[]},[zeile(q.a.x.id),zeile(q.b.x.id)])})},{gilt:()=>P.open().length>0});
/* Duels. A new pair, like “Skip”: no answer is given. When all pairs were skipped, they come back. */
sicht('duell','Another pair','Puts two other entries against each other. No answer is given.',k=>{const b=$('#view [data-act="mm.d.aus"]')||$('#view [data-act="mm.d.wieder"]');if(!b)return jetzt(k);const ms=ruettle('#view .mm-dk',k);
 nach(ms,()=>{b.click();dann(80,()=>{const e=$$('#view .mm-dk'),n=e.map(q=>$('b',q).textContent),s=$('#view .mm-du .mut')?.textContent;if(e.length<2)return zeig({titel:'No pair left',satz:'You have skipped all remaining pairs. Shake again to bring them back.'});
  zeig({titel:'Another pair',satz:`“${n[0]}” against “${n[1]}”. Tap the one that matters more to you.${s?' '+s:''}`},e)})})});

/* ==================== Areas of life ====================
   Tips toward the neglected area: the one that stands lowest when satisfaction and hours (last 30 days and next 30 days) are ranked and both places are added. Without values only the hours count. */
sicht('balance','Neglected area','Tips toward the area that gets the least, by satisfaction and hours together, and names a step for it.',k=>{
 const d=P.mod.rueckblick.blDaten(),std30=z=>z.war+z.wird,pz=(l,f,z)=>l.filter(q=>f(q)<f(z)).length,mit=d.filter(z=>z.v!==null),l=(mit.length?mit:d).map(z=>({z,p:pz(d,std30,z)+(mit.length?pz(mit,q=>q.v,z):0)})).sort((a,b)=>a.p-b.p||std30(a.z)-std30(b.z)),q=reihum('balance',l,q=>q.z.b).z,erst=l[0].z===q;
 for(const e of $$('#view .rb-bt>[role=row]:not(:first-child)'))if(!ruhig())e.animate([{rotate:'0deg'},{rotate:-2.2*k+'deg',offset:.2},{rotate:2.6*k+'deg',offset:.45},{rotate:-1.3*k+'deg',offset:.7},{rotate:'0deg'}],{duration:1300,easing:'ease-in-out'});
 const schr=P.mod.minmax.beste().map(z=>z.x).filter(x=>P.area(x)===q.b),x=schr[0];
 nach(1300,()=>zeig({titel:P.AREA[q.b],satz:h`${erst?'Gets the least of all areas: ':'Comes after that: '}${q.v===null?'':`satisfaction ${q.v} of 10, `}${std(q.war)} in the last 30 days, ${std(q.wird)} planned for the next 30. ${x?h`Next step there: <b>${zt(x)}</b>, ${x.h?std(rest(x))+', ':''}${frist(x)}.`:'No step in this area can start right now.'}`,knoepfe:x?[...heuteK(x),zeigen(x)]:[]},[$$('#view .rb-bt>[role=row]').find(e=>$('.rb-bn1',e)?.textContent===P.AREA[q.b])]))});

/* ==================== What has no place falls down: Timeline, Months, Calendar, Quarters, Table, Board ====================
   Gravity takes every open step that is overdue and every one without any date. The next day with room is the first from today on whose free hours (hours of the day minus what is planned and due, lastAm) hold the first of them,
   or a day that is still empty. With a filter only what passes it. */
function faellt(k){
 const T=today(),L=P.open().filter(x=>P.passt(x)),teil=L.length<P.open().length?' in this selection':'',sp=L.filter(x=>P.late(x)&&!(x.pd>=T)).sort((a,b)=>a.e.localeCompare(b.e)),ohne=L.filter(x=>!x.e&&!x.pd),alle=[...sp,...ohne],H=P.mod.heute.lastAm;
 const erst=P.mod.minmax.beste().map(z=>z.x).find(x=>alle.includes(x)),h0=erst?rest(erst)||1:1;let D='',frei=0;for(let i=0;i<90&&!D;i++){const d=addD(T,i),l=H(d),f=l.da-l.summe;if(f>=h0-.01||l.summe<.01&&l.da>.05){D=d;frei=f}}
 let ms=0;
 if(!ruhig()&&alle.length){const O=document.createElement('div');O.className='bw-weg bw-fall';O.setAttribute('aria-hidden','true');document.body.append(O);const W=O.clientWidth,Hh=O.clientHeight,n=Math.max(2,Math.floor(W/126)),b=(W-8*(n-1))/n;ms=1350;
  alle.slice(0,n*5).forEach((x,i)=>{const e=document.createElement('span'),q=zeile(x.id),r=(q&&$$(`[data-ed="${CSS.escape(x.id)}"]`,V())[0]||q)?.getBoundingClientRect(),da=r&&r.top>60&&r.top<Hh-60;e.style.cssText=String(P.col(x));e.textContent=kurz(x.t,22);e.style.width=b+'px';
   const s=i%n,zl=Math.floor(i/n),zx=s*(b+8),zy=Hh-30*(zl+1),vx=da?clamp(r.left-10,0,W-b)-zx:(Math.random()-.5)*50,vy=(da?r.top:-40-Math.random()*80)-zy,dr=(Math.random()-.5)*26;e.style.left=zx+'px';e.style.top=zy+'px';O.append(e);
   e.animate([{translate:`${vx}px ${vy}px`,rotate:'0deg',opacity:da?.2:1},{translate:`${vx*.5}px ${vy*.86}px`,rotate:dr+'deg',opacity:1,offset:.2,easing:'cubic-bezier(.5,0,1,.6)'},{translate:'0 0',rotate:dr*.3+'deg',offset:.66,easing:'ease-out'},{translate:`0 ${-16-10*k}px`,rotate:-dr*.12+'deg',offset:.8,easing:'ease-in'},{translate:'0 0',rotate:'0deg'}],{duration:850+Math.random()*250,delay:Math.min(400,i*28),fill:'both'})})}
 nach(ms,()=>{const tagE=D&&$(`#view :is(.bd-hz,td)[data-w="${D}"]`),platz=D?`The next day with room is ${tag(D)}, with ${std(frei)} free.`:'No day of the next 90 has room.',std0=sum(alle,rest),oh=alle.filter(x=>!x.h).length;
  const fall=$('.bw-fall');if(fall&&!ruhig()){fall.classList.remove('bw-weg');fall.animate([{opacity:1},{opacity:0}],{duration:260,fill:'forwards'}).onfinish=()=>fall.remove()}
  if(!alle.length)return zeig({titel:'Nothing fell',satz:`Nothing is overdue${teil}, and every open step has a date. ${platz}`},[tagE]);
  const te=[sp.length&&`${pl(sp.length,'step is','steps are')} overdue`,ohne.length&&`${pl(ohne.length,'step has','steps have')} no date`].filter(Boolean);
  zeig({titel:'This has no place',satz:`${und(te)}${teil}: ${std(std0)} in all${oh?`, ${oh} of them without an estimate`:''}. ${platz}`,punkte:alle.slice(0,5).map(x=>({id:x.id,text:x.t,wert:frist(x),rot:P.late(x)})),
   knoepfe:erst&&D&&P.rw&&on('heute')?[{text:`Plan “${kurz(erst.t,22)}” for ${tag(D)}`,los:()=>P.mod.heute.plane([erst.id],D)}]:[]},[tagE])})}
for(const v of ['zeitplan','monate','kalender','quartale','tabelle','board'])sicht(v,'Let it fall','Everything that is overdue or has no date falls to the bottom edge, and the next day with room lights up.',faellt,{gilt:()=>P.open().length>0});

/* ==================== Mind map ====================
   The branches rearrange: by the next open deadline, by open hours, by progress. Every shake takes the next order. Only the picture changes, the order in the plan stays. */
const ORDNUNG=[['by the next deadline',x=>P.leaves(x).filter(y=>y.st!=='fertig'&&!P.parked(y)&&y.e).map(y=>y.e).sort()[0]||'9999',(a,b)=>a.localeCompare(b),(x,w)=>w==='9999'?'no open step with a date':w<today()?`next deadline ${fD(w)}, ${pl(diffD(w,today()),'day','days')} overdue`:`next deadline ${fD(w)}`],
 ['by open hours',x=>P.rest(x)||0,(a,b)=>b-a,(x,w)=>w?`${std(w)} open`:'no open hours'],['by progress',x=>P.prog(x).pc||0,(a,b)=>b-a,(x,w)=>`${fP(w)} done`]];let ordNr=-1;
sicht('gedankenkarte','Rearrange','The branches sort themselves: by the next deadline, then by open hours, then by progress. The order in the plan stays.',k=>{
 const U=$('#view .bd-gk');if(!U)return jetzt(k);const[name,wert,vgl,text]=ORDNUNG[ordNr=(ordNr+1)%3],id=li=>li.querySelector('.bd-gt')?.dataset.id,alle=[];
 /* Value of a branch: its own entry, or the best one below it for the areas */
 const w=li=>{const x=it(id(li));if(x)return wert(x);return[...li.querySelectorAll(':scope>ul>li')].map(w).sort(vgl)[0]??wert({})};
 const ordne=ul=>{const l=[...ul.children].filter(e=>e.matches('li'));if(l.length<2){for(const e of l){const u=e.querySelector(':scope>ul');if(u)ordne(u)}return}
  const r=l.map(e=>e.getBoundingClientRect()),luft=Math.max(0,r[1].top-r[0].bottom),v=l.map((e,i)=>({e,i,w:it(id(e))||e.querySelector(':scope>ul')?w(e):null})),s=[...v].sort((a,b)=>vgl(a.w,b.w)||a.i-b.i);let y=r[0].top;
  s.forEach((z,n)=>{const d=y-r[z.i].top;y+=r[z.i].height+luft;halt(z.e,[{translate:'0 0'},{translate:`${(n%2?1:-1)*(8+10*k)}px ${d*.2}px`,offset:.25},{translate:`0 ${d*1.04}px`,offset:.8},{translate:`0 ${d}px`}],1100,'translate',{easing:'ease-in-out'});const x=it(id(z.e));if(x&&!x.p)alle.push({x,w:z.w,e:z.e})});
  for(const e of l){const u=e.querySelector(':scope>ul');if(u)ordne(u)}};
 ordne(U);alle.sort((a,b)=>vgl(a.w,b.w));
 nach(1150,()=>{const a=alle[0];zeig({titel:'Sorted '+name,satz:a?`${zt(a.x)} comes first: ${text(a.x,a.w)}. Closing this card brings back the order of the plan.`:'There is only one branch to sort.',punkte:alle.slice(0,4).map(z=>({id:z.x.id,text:z.x.t,wert:text(z.x,z.w).replace('next deadline ',''),rot:ordNr===0&&z.w<today()}))},a?[$('.bd-gt',a.e).parentElement]:[])})});

/* ==================== Correlations ====================
   Another finding for the chosen measure, exactly as calculated in the view: sentence, strength and the comparison in numbers. */
sicht('muster','Another finding','Picks out one correlation after another, with the numbers behind it.',k=>{const l=$$('#view .rb-mu').map((e,i)=>({e,id:i+$('p',e).textContent}));if(!l.length)return jetzt(k);
 nach(ruettle('#view .rb-r i',k),()=>{const q=reihum('muster',l),t=[...q.e.querySelectorAll('p')].map(e=>e.textContent),r=$('.rb-mr>span:last-child',q.e)?.textContent;zeig({titel:'Another finding',satz:`${t[0]}${t[1]?' '+t[1].replace(/\.?$/,'.'):''}`,html:r?h`<p class="mut">${r[0].toUpperCase()+r.slice(1)}. This is no proof of a cause.</p>`:''},[q.e])})},{gilt:()=>!!$('#view .rb-mu')||P.open().length>0});

/* ==================== Decision aid ====================
   Draws one of the options. The chance of each one is its share of all points, so your scores decide how likely it is, and the result says so. */
sicht('entscheidung','Draw one','Draws one of the options, each with the chance its points give it.',k=>{
 const m=P.mod.minmax,l=P.recs('e/').map(m.eLies).filter(z=>z.op.length>1&&z.kr.length).sort((a,b)=>a.ord-b.ord),z=l.find(z=>z.id===P.S.mmEn)||l[l.length-1];if(!z)return jetzt(k);
 const s=m.ePkt(z),W=sum(s,v=>v),q=s.map(v=>W?v/W:1/s.length),o=s.map((_,i)=>i).sort((a,b)=>s[b]-s[a]||a-b);let u=Math.random(),i=0;while(i<q.length-1&&(u-=q[i])>0)i++;
 const Z=$$('#mm-erg .rk .rz'),ziel=o.indexOf(i),n=Z.length?Z.length*2+ziel:0;
 if(!ruhig()&&n){Z[0].scrollIntoView({block:'center'});for(let t=0;t<=n;t++)dann(1500*(t/n)**1.9,()=>{for(const e of Z)e.classList.remove('bw-licht');Z[t%Z.length].classList.add('bw-licht');M.spuere('tick')})}
 nach(n?1650:0,()=>zeig({titel:z.op[i],satz:`The draw fell on “${z.op[i]}”. It had a chance of ${fP(q[i]*100)}. ${i===o[0]?'It also leads by your points.':`By your points “${z.op[o[0]]}” leads, with a chance of ${fP(q[o[0]]*100)}.`} If the result disappoints you, that is an answer too.`},[Z[ziel]]))},{gilt:()=>P.recs('e/').length>0||P.open().length>0});

/* ==================== Goal wheel ====================
   The wheel turns and stops at a goal with something to do. The chance of a goal is its share of the wheel (weight, hours or number, as chosen above) among the goals that have a step that can start now. */
sicht('zielrad','Spin the wheel','The wheel turns and stops at a goal. The larger its piece, the more likely it is. You get the next step of that goal.',k=>{
 const S=$('#view .bd-rs');if(!S)return jetzt(k);const B=P.mod.bedienung.radBaum(['w','h','n'].includes(P.S.bdRg)?P.S.bdRg:'w'),f0=B.nach.get(P.S.bdRz||''),F=f0&&f0.k.length?f0:B.wz,b=P.mod.minmax.beste().map(z=>z.x),st=n=>b.find(x=>x.id===n.id||P.anc(x).some(a=>a.id===n.id));
 const eb=Math.max(2,F.e+1),l=[],geh=n=>{if(n.x&&n.e>=eb||!n.k.length){if(n.z>n.a&&n.id&&st(n))l.push(n)}else n.k.forEach(geh)};geh(F);if(!l.length)return jetzt(k);
 const W=sum(l,n=>n.z-n.a);let u=Math.random()*W,n=l[0];for(const q of l){n=q;if((u-=q.z-q.a)<=0)break}
 const t=n.a+(n.z-n.a)*(.2+.6*Math.random()),w=-((t-F.a)/(F.z-F.a))*360,zg=document.createElement('i');zg.className='bw-weg bw-zeiger';zg.setAttribute('aria-hidden','true');S.parentElement.append(zg);
 const r=S.getBoundingClientRect();if(r.top<60||r.top>innerHeight*.3)scrollBy({top:r.top-110,behavior:ruhig()?'auto':'smooth'});
 halt(S,[{rotate:'0deg'},{rotate:w+360*(3+Math.round(2*k))+'deg'}],1900,'rotate',{easing:'cubic-bezier(.12,.7,.18,1)'});if(!ruhig())for(let i=0;i<12;i++)dann(1700*(i/12)**1.8,()=>M.spuere('tick'));
 nach(1980,()=>{const x=st(n);zeig({titel:n.t,satz:h`The wheel stopped at “${n.t}”, with a chance of ${fP((n.z-n.a)/W*100)}. ${x.id===n.id?h`It takes ${std(rest(x))}, ${frist(x)}.`:h`Next step there: <b>${zt(x)}</b>, ${x.h?std(rest(x))+', ':''}${frist(x)}.`}`,knoepfe:[...heuteK(x),zeigen(x)]})})},{gilt:()=>P.open().length>0});

/* ==================== Sequence ====================
   Which open step holds up the most: all steps that wait for it, directly or through others. They light up one after another like dominoes. */
sicht('ablauf','What holds up the most','Lights the step that the most others wait for, and then everything that waits for it.',k=>{
 const N=new Map();for(const x of P.open())for(const y of P.s.blockiert(x))(N.get(y.id)||N.set(y.id,[]).get(y.id)).push(x);
 const kette=id=>{const s=new Set(),l=[id];while(l.length)for(const y of N.get(l.shift())||[])if(!s.has(y.id)&&y.id!==id){s.add(y.id);l.push(y.id)}return[...s].map(it)},A=[...N.keys()].map(it).filter(x=>x&&x.st!=='fertig').map(x=>({x,id:x.id,f:kette(x.id)})).sort((a,b)=>b.f.length-a.f.length||(a.x.e||'9').localeCompare(b.x.e||'9'));if(!A.length)return jetzt(k);
 nach(ruettle('#view .st-kn',k),()=>{const q=reihum('ablauf',A),e=$$('#view .st-kn'),da=id=>e.find(n=>n.dataset.id===id),l=q.f.map(x=>da(x.id)).filter(Boolean);
  zeig({titel:'Holds up the most',satz:`${pl(q.f.length,'step waits','steps wait')} for ${zt(q.x)}, directly or through others: ${std(sum(q.f,rest))} in all. It is ${q.x.st==='laeuft'?'in progress':'open'}, ${frist(q.x)}.`,punkte:q.f.slice(0,4).map(x=>({id:x.id,text:x.t,wert:frist(x),rot:P.late(x)})),knoepfe:P.isLeaf(q.x)&&!P.s.blockiert(q.x).length?[...heuteK(q.x),zeigen(q.x)]:[zeigen(q.x)]},[da(q.id)||l[0]]);
  l.slice(0,12).forEach((n,i)=>nach(260+i*140,()=>n.classList.add('bw-licht')))})},{gilt:()=>P.open().length>0});

/* ==================== Goals ====================
   The open goal that has stood still the longest: days since its last completed step, or, if none was ever completed, since its start. */
sicht('ziele','Standing still','Shows the goal in which nothing was completed for the longest time, and its next step.',k=>{
 const T=today(),l=P.kids('').filter(x=>!P.done(x)&&!P.parked(x)).map(x=>{const d=P.leaves(x).map(y=>y.st==='fertig'?y.d:'').sort().pop()||'';return{x,id:x.id,d,ab:d||(x.s&&x.s<T?x.s:'')}}).filter(z=>z.ab).sort((a,b)=>a.ab.localeCompare(b.ab));if(!l.length)return jetzt(k);
 nach(ruettle('#view .r,#view .tl,#view .z0,#view article,#view .gz',k),()=>{const q=reihum('ziele',l),b=P.mod.minmax.beste().map(z=>z.x).find(x=>P.anc(x).some(a=>a.id===q.id)||x.id===q.id),n=diffD(q.ab,T);
  zeig({titel:q.x.t,satz:h`${q.d?`The last step was completed on ${fD(q.d)}, ${n?pl(n,'day','days')+' ago':'today'}.`:`Started on ${fD(q.ab)}, ${pl(n,'day','days')} ago, and no step is completed yet.`} ${b?h`Next: <b>${zt(b)}</b>, ${b.h?std(rest(b))+', ':''}${frist(b)}.`:'No step can start right now, every one waits for another.'}`,knoepfe:b?[...heuteK(b),zeigen(b)]:[]},[zeile(q.id)])})});

/* ==================== Done list ====================
   Draws one completed step at random and says when it was and what else was completed in the same week. */
sicht('erledigt','Look back','Draws one of the completed steps and shows what else was completed in the same week.',k=>{
 const l=P.steps().filter(x=>x.st==='fertig'&&x.d);if(!l.length)return jetzt(k);
 nach(ruettle('#view .r,#view .kz',k),()=>{const x=l[Math.floor(Math.random()*l.length)],mo=P.montag(x.d),w=l.filter(y=>P.montag(y.d)===mo&&y!==x),n=diffD(x.d,today()),z=P.root(x);
  zeig({titel:n?pl(n,'day','days')+' ago':'Today',satz:`On ${fD(x.d)} you completed ${zt(x)}${z!==x?` for ${zt(z)}`:''}. ${w.length?`${w.length===1?'One other step was':fN(w.length)+' other steps were'} completed in that week.`:'It was the only one in that week.'} ${fN(l.length)} are completed in all.`,punkte:w.slice(0,4).map(y=>({id:y.id,text:y.t,wert:fD(y.d)}))},[zeile(x.id)])})},{gilt:()=>P.steps().some(x=>x.st==='fertig')});

/* ==================== Metrics ====================
   The metric that is furthest behind its target for today, in percent. When none is behind: the one closest to its target. */
sicht('messziele','Furthest behind','Shows the metric that is furthest behind its target for today. Every shake shows the next one.',k=>{
 const l=['d','w','m','g'].flatMap(p=>P.s.messListe(p,today())||[]).filter(z=>z.soll>0&&!z.ok&&!z.limit),h0=l.filter(z=>z.hinten).sort((a,b)=>a.pc-b.pc),r=h0.length?h0:[...l].sort((a,b)=>b.pc-a.pc);
 nach(ruettle('#view .ms-z',k),()=>{const q=reihum('messen',r);if(!q)return zeig({titel:'Metrics',satz:'Every target for today is reached.'});const p={d:'today',w:'this week',m:'this month',g:'in all'}[q.per];
  zeig({titel:q.t,satz:`${h0.length?h0[0]===q?'Furthest behind: ':'Also behind: ':h0.length===0&&r[0]===q?'Nothing is behind. Closest to its target: ':'Open: '}${q.text}, ${p}. That is ${fP(q.pc)} of the target.`},[zeile(q.id)])})},{gilt:()=>P.s.messListe('d',today()).length+P.s.messListe('w',today()).length+P.s.messListe('m',today()).length>0});

/* ==================== Face down ====================
   Off by default. Lying on its face for two seconds, the phone starts the timer of the current step with a strong pulse. Turned back, the timer stops, the time is logged, and the app asks what got done.
   The current step: the one whose timer ran last today, otherwise the best one of today, otherwise the best one of all. If the screen goes off in the meantime, the timer goes on (it runs by the clock), and the question comes when the app is seen again. */
if('DeviceMotionEvent'in window&&matchMedia('(pointer:coarse)').matches){
 P.fn({id:'umdrehen',gr:'handy',name:'Face down starts the timer',text:'Lay the phone on its face, and after two seconds the timer of the current step starts, with a strong pulse. Turn it back and the timer stops and you are asked what got done. Works while Kairos is on the screen.',std:false,local:true,needs:['timer']});
 const H=P.mod.heute,LG=()=>{const l=P.S.bwLiegt;return l&&typeof l==='object'?l:null},merke=l=>{if(l)P.S.bwLiegt=l;else delete P.S.bwLiegt;P.keep()};let seit=0,auf=0;
 const dran=()=>{const T=today(),b=P.mod.minmax.beste().map(z=>z.x),l=it(String(P.S.bwLetzt||''));if(l&&P.isLeaf(l)&&l.st==='laeuft'&&!P.parked(l))return l;return b.find(x=>x.pd===T||x.e===T)||b[0]||null};
 function runter(){let l=H.lauf();if(!l){const x=dran();if(!x||!H.starte(x.id))return;l=H.lauf();if(!l)return}M.spuere('schwer',1);P.S.bwLetzt=l.id;merke({id:l.id,ab:l.ab})}
 function hoch(){const g=LG(),l=H.lauf();merke(null);if(!g||!l||l.id!==g.id||l.ab!==g.ab)return;if(H.zuLang(l)){H.stoppe();return}
  const ms=H.zeit(l),x=it(l.id);H.stoppe();M.spuere('klick');if(!x)return;const m=Math.round(ms/6e4);
  M.ergebnis({titel:'Face up again',satz:m?h`${P.fMin(m)} logged for <b>${zt(x)}</b>. What got done?`:h`Less than a minute for <b>${zt(x)}</b>, nothing is logged. Continue?`,knoepfe:[...(m?[{text:'The step is done',los:()=>P.patch(x.id,{st:'fertig'},'Done')}]:[]),{text:'Continue',los:()=>H.starte(x.id)},{text:'Not finished yet',los(){}}]})}
 M.roh(({x,y,z,t})=>{const l=Math.hypot(x,y,z)||1,unten=z/l<-.93&&l>7&&l<13;if(unten){auf=0;if(!seit)seit=t;if(!LG()&&t-seit>=2000){seit=1e15;runter()}}else{seit=0;if(LG()&&z/l>-.2){if(!auf)auf=t;if(t-auf>500){auf=0;hoch()}}else auf=0}},()=>P.loaded&&on('umdrehen')&&P.rw)}
P.mod.motionViews={ebne,zukunft,faellt,jetzt};
}}
