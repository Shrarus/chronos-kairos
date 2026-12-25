'use strict';
/* Map: how the lenses reach the battlefield. zustand() time range and cells, ort(id) pixel of a step, pr(x,z,h) projection, nach(f) after every redraw,
   davor(f) into the drawing area g before the terrain, bild(f) in every frame above the map, tafeln: f({liste,offen}) for the selection.
   Karte.handy (js/map-phone.js) takes over on the phone: marks, scale, gestures and card. Karte.k is the camera and Karte.innen what it needs from here. */
const Karte={handy:null,nachher:[],vorher:[],bilder:[],tafeln:[],nach(f){this.nachher.push(f)},davor(f){this.vorher.push(f)},bild(f){this.bilder.push(f)}};
{
const linseOffen=()=>typeof Linsen!=='undefined'&&!!Linsen.offen;
const el=id=>document.getElementById(id),one=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const zone=el('theatre'),field=el('field'),canvas=el('topo'),box=el('land'),areas=all('.sector').map(x=>x.dataset.sector);
/* Rows of the terrain. One to twelve areas share the same depth: the middle of the first and of the last row always lie where they lie with six, wz turns a row into the world from -1 to 1. eng is the width of a row compared with six areas,
   few areas get at most half as much again and stand in the middle. rv gives a place that is fixed in the world, such as the front edge at 6.5, as a row. hoch: narrow rows carry lower mountains. */
let RR,eng,zm,hoch;const wz=v=>v*eng/3-zm,rv=k=>RR===6?k:RR/2+(k-3)/eng,reihen=()=>{RR=areas.length;eng=Math.min(1.5,5/(RR-1));zm=RR*eng/6;hoch=Math.min(1,Math.sqrt(eng))};reihen();
const hue=i=>getComputedStyle(all('.sector')[i]).color,nums=v=>P.fN(v,1),hours=v=>nums(v)+' h',two=n=>String(n).padStart(2,'0');
const text=(id,val)=>el(id).textContent=val,btn=(val,title)=>{const a=document.createElement('button');a.type='button';a.textContent=val;a.title=title;a.setAttribute('aria-label',title);return a};
const layers={front:'Front',danger:'Alarm',supply:'Reserve',elite:'Elite',enemy:'Nemesis'};
let mode='front',span=364,offset=0,row=-1,col=-1,pool=false,expanded=false,allRows=[],cells=[],periods=[],missing=[],suspended=[],start,end,N,bins,now,vals=[],ceiling=1,teams=[],highlight=null;
const sum=(list,f)=>list.reduce((v,i)=>v+f(i),0),unique=a=>Array.from(new Set(a)),date=d=>P.fDk(d)+' '+d.slice(2,4),monat=d=>P.MON[+d.slice(5,7)-1].slice(0,3)+'’'+d.slice(2,4),kopf=d=>span>364?monat(d):P.fDk(d);
const prev=()=>mode==='elite',high=x=>x.over||x.imminent||x.missed;
function statsOf(a){
 const sample=a.filter(r=>r.minutes>0&&r.estimate>0),m=sum(sample,r=>r.minutes),v=sum(sample,r=>r.estimate);
 return {n:sample.length,m,rate:m?v*60/m:0,volume:v};
}
const qualified=(s,baseline)=>baseline!==null&&s.n>=2&&s.m>=60&&s.rate>=Math.max(1.2,baseline*1.15);
const rootModes=Object.keys(layers);
let showPanel=false,briefing={},hcache=new Map(),trigger=null;
function load(){
 const current=mode,bound=offset;
 hcache.clear();
 for(const kind of rootModes.filter(k=>k!==current).concat(current)){
  mode=kind;offset=kind===current||kind!=='elite'&&current!=='elite'?bound:0;profile();
  const raw=kind==='elite'?vals.filter(c=>c.elite).length:kind==='supply'?sum(periods,p=>p.budget-p.load):sum(vals,c=>c.visible);
  briefing[kind]=kind==='supply'?(raw>=0?'+':'')+nums(raw):kind==='elite'&&periods.every(p=>p.baseline==null)?'––':two(raw)
 }
 sync();
}
/* On the phone the map begins with the smallest range that shows four fifths of the dated open steps, so that a small plan fills the landscape too. A range that was tapped stays,
   and a range once found only changes when it no longer fits (less than half in view, or twice as many steps). */
let gewaehlt=false,passt0=0;
function passend(){
 if(gewaehlt||offset||!P.loaded||!matchMedia('(max-width:760px),(max-height:500px) and (max-width:1199px)').matches)return;const T=P.today(),L=P.open().map(x=>x.pd||x.e).filter(Boolean),n=L.length;if(!n)return;
 const teil=s=>{const e=P.addD(T,s);return L.filter(d=>d<e).length/n};if(passt0&&n<passt0*2&&teil(span)>=.5)return;passt0=n;span=[28,84,364].find(s=>teil(s)>=.8)||364}
function profile(){
 passend();
 now=P.today();N=span===7||span===28?7:span===84?12:13;bins=span/N;
 start=P.addD(now,Math.round(span*(offset-(prev()?1:0))));end=P.addD(start,span-1);
 const until=P.addD(now,7);
 allRows=P.steps().map(x=>{
  const minutes=P.s.minuten(x.id)||0,estimate=Number(x.h)||0,left=Math.max(0,estimate-minutes/60),
        i=areas.indexOf(P.area(x)),delay=Number(x.vs)||0,over=P.late(x),missed=!!x.pd&&x.pd<now,
        imminent=!!x.e&&x.e>=now&&x.e<until,overrun=estimate>=.5&&minutes>=estimate*90,
        severity=(delay>=2?Math.min(delay,10):0)+(overrun?Math.min(10,Math.floor((minutes/(estimate*60)-1)*2)):0);
  return {x,i,minutes,estimate,left,delay,over,missed,imminent,overrun,severity,
          date:prev()?x.d:mode==='danger'?(x.e||x.pd):(x.pd||x.e)};
 });
 periods=Array.from({length:N},(_,j)=>{
   const a=P.addD(start,j*bins),b=P.addD(a,bins-1);let cap=0;
   for(let d=Math.max(0,P.diffD(a,now));d<bins;d++){
     const day=P.addD(a,d);if(!hcache.has(day))hcache.set(day,P.s.stundenAm(day)||0);cap+=hcache.get(day);
   }
   const spent=b<now?0:P.s.minuten(null,a<now?now:a,b)/60;
   const since=P.addD(a,-182);
   const base=statsOf(prev()?allRows.filter(r=>r.x.st==='fertig'&&r.x.d>=since&&r.x.d<a):[]);
   const baseline=base.n>=3&&base.m>=120?base.rate:null;
   return {a,b,cap,spent,baseline,budget:Math.max(0,cap-spent),load:0,over:false,j}
 });
 cells=areas.map((k,i)=>periods.map((p,j)=>({i,j,p,list:[],val:0,elite:false,alarm:0})));
 missing=[];suspended=[];
 for(const r of allRows){
  if(prev()!==(r.x.st==='fertig')||r.i<0)continue;
  if(!r.date){if(!prev())missing.push(r);continue}
  let j=Math.floor(P.diffD(start,r.date)/bins);
  if(!prev()&&offset===0&&(j<0||mode==='enemy'&&r.severity&&r.date<now))j=0;
  if(j<0||j>=N){if(!prev()&&r.severity)suspended.push(r);continue}
  const cell=cells[r.i][j];cell.list.push(r);if(!prev())cell.p.load+=r.left;
 }
 periods.forEach(p=>{p.over=p.b>=now&&p.load>p.budget+.001});
 vals=cells.flat();Karte.von=new Map();for(const c of vals)for(const r of c.list)Karte.von.set(r.x.id,c);
 for(const cell of vals){
   const l=cell.list,info=statsOf(l);cell.info=info;
   cell.elite=prev()&&qualified(info,cell.p.baseline);
   cell.hours=sum(l,r=>r.left);
   cell.risks=l.filter(r=>high(r)||cell.p.over);
   cell.enemy=l.filter(r=>r.severity>0);
   cell.alarm=prev()?0:l.some(r=>r.over)||cell.p.over&&l.length?2:l.some(high)?1:0;
   cell.val=prev()?info.rate:mode==='enemy'?sum(l,r=>r.severity):mode==='danger'?cell.risks.length:cell.hours;
   cell.visible=mode==='elite'?info.n:mode==='enemy'?cell.enemy.length:mode==='danger'?cell.risks.length:l.length;
 }
 ceiling=Math.max(.001,...vals.map(c=>c.val));teams=areas.map((_,i)=>hue(i));
}
function select(r,j,undated=false,open=true){
 row=r;col=j;pool=undated;
 if(linseOffen()){col=-1;pool=false;open=false}
 showPanel=open&&(row>=0||col>=0||pool);
 sync();if(showPanel)reveal();
}
function reveal(){
 const panel=el('intel');if(panel.hidden)return;
 if(!panel.contains(document.activeElement))trigger=document.activeElement;
 if(innerWidth<761){
  const b=panel.getBoundingClientRect();
  if(b.top<0||b.bottom>innerHeight-30)panel.scrollIntoView({block:'nearest'});
 }else if(panel.getBoundingClientRect().bottom>innerHeight+10)panel.scrollIntoView({block:'nearest'});
}
function closePanel(){
 const back=trigger,active=el('intel').contains(document.activeElement);
 select(-1,-1);if(active)(back?.isConnected&&back!==document.body?back:canvas).focus({preventScroll:true});

}
function sync(){
 const team=row<0?'Σ':two(row+1)+' '+P.AREA[areas[row]];
 const selected=vals.filter(c=>(row<0||row===c.i)&&(col<0||col===c.j));
 const when=col<0?periods:[periods[col]],a=when[0].a,b=when[when.length-1].b;
 const fromMap=selected.flatMap(c=>c.list),waiting=missing.filter(r=>row<0||r.i===row);
 const data=pool?waiting:fromMap;
 const budget=sum(when,p=>p.budget),used=sum(when,p=>p.load),cost=sum(data,r=>r.left),unk=data.filter(r=>!r.estimate).length;
 let lines=[],targets=data.slice(),note='',mark='';
 const flagged=selected.flatMap(c=>c.risks);
 if(pool){
   lines=[['No date',data.length],['Demand',hours(cost)]];
   note='No planned day and no deadline.';if(mode==='enemy'){targets=targets.filter(r=>r.severity);lines=[['Marked',targets.length],['No date',data.length]]}
 }else if(mode==='front'){
   lines=[['Steps',data.length],['Demand',hours(cost)],['Overdue',data.filter(r=>r.over).length],['No estimate',unk]];
   note='';mark=hours(cost);
 }else if(mode==='danger'){
   const red=data.filter(r=>r.over).length,block=when.filter(p=>p.over).length;
   lines=[['Overdue',red],['≤ 7 days',data.filter(r=>r.imminent).length],['Planned day past',data.filter(r=>r.missed).length],['Bottlenecks Σ',block]];
   note=red?'RED / Check the deadline and reschedule.':block?'RED / Spread the hours.':flagged.length?'YELLOW / Secure the next step.':'GREEN / No urgent alarm.';
   targets=flagged;mark=P.pl(flagged.length,'alarm','alarms');
 }else if(mode==='supply'){
   lines=[['Budget Σ',hours(budget)],['Demand Σ',hours(used)],['Reserve Σ',hours(budget-used)],['Sector',hours(cost)]];
   note=unk?unk+' without an hour estimate.':'Σ · All areas';mark=hours(budget-used);
 }else if(mode==='enemy'){
   targets=targets.filter(r=>r.severity).sort((a,b)=>b.severity-a.severity);
   lines=[['Marked',targets.length],['Postponed ≥ 2',targets.filter(r=>r.delay>=2).length],['Effort ≥ 150%',targets.filter(r=>r.overrun).length],['No date',waiting.filter(r=>r.severity).length]];
   note=targets.length?'Check · split · reschedule':!P.on('timer')&&!P.on('verschoben')?'Time tracking and the postponement counter are off.':'No signal in this window.';
   const z=suspended.filter(r=>row<0||row===r.i).length;if(z)note+=' '+z+' outside.';
   mark=targets.length+' marked';
 }else{
   const windows=selected.filter(c=>c.elite).sort((a,b)=>b.val-a.val),s=statsOf(data);
   const reference=windows[0]?.p||when.filter(p=>p.baseline!==null).at(-1)||when.at(-1),baseline=reference.baseline;
   lines=[['Elite windows',windows.length],['Measurable',s.n],['Base '+P.fDk(reference.a),baseline===null?'—':nums(baseline)+'×'],['Factor',s.n?nums(s.rate)+'×':'—']];
   targets=windows.length?windows.flatMap(c=>c.list.filter(r=>r.minutes&&r.estimate)):data.filter(r=>r.minutes&&r.estimate);
   note=!P.on('timer')?'Turn on time tracking in Features.':baseline===null?'Calibration · A comparison needs 3 completed steps with time and estimate, ≥ 120 min in total.':!windows.length?'No proven elite window.':'✧ '+date(windows[0].p.a)+' – '+date(windows[0].p.b)+' · '+nums(windows[0].val)+'×';
   mark=P.pl(windows.length,'elite window','elite windows');
 }
 if(mode!=='enemy'&&!prev())targets.sort((a,b)=>Number(b.over)-Number(a.over)||Number(high(b))-Number(high(a))||(a.date||'').localeCompare(b.date||''));
 text('epoch',date(start)+' – '+date(end));el('nextZ').disabled=prev()&&offset>=0;el('backZ').disabled=offset<=-5;el('nextZ').disabled||=offset>=5;
 text('icode',team);el('icode').style.color=row<0?'var(--act)':teams[row];
 text('focusZ',pool?'∅ / '+team:(col<0?layers[mode]:date(a)+(a===b?'':' – '+date(b)))+' / '+(mark||team));
 text('undatedZ','∅ '+waiting.length+' without a date');el('undatedZ').hidden=prev();el('undatedZ').setAttribute('aria-pressed',String(pool));
 el('clearZ').disabled=false;
 el('intel').hidden=!showPanel;
 el('intel').classList.toggle('flank',col>N/2-1);
 if(showPanel&&zone.classList.contains('oculus')){zone.classList.remove('oculus');el('orbit').setAttribute('aria-pressed','false')}
 el('openZ').setAttribute('aria-expanded',String(showPanel));
 text('detailZ',(pool?'∅':date(a)+' – '+date(b))+' / '+layers[mode]);
 text('markZ',(row<0?'Σ':two(row+1))+' × '+two(N)+' / '+nums(Math.max(...vals.map(c=>c.val)))+(prev()?'×':mode==='danger'?'!':mode==='enemy'?'P':'h'));
 text('focusZ',pool?'∅ / '+team:(col<0?layers[mode]:date(a)+(a===b?'':' – '+date(b)))+' / '+(mark||team));
 text('undatedZ','∅ '+two(waiting.length));el('undatedZ').title=waiting.length+' without a date';
 if(!targets.length&&!note)note=P.items().length?'No steps in the selected field.':'Mountains grow here as soon as your steps have a deadline.';
 if(!targets.length&&mode==='supply'&&!pool)note='Σ / '+hours(budget)+' free.';
 if(mode==='front'&&targets.length&&!pool&&col>=0){
  note=targets.some(r=>r.over)?'!!2 / Overdue · check the date':when.some(p=>p.over)?'!!2 / Bottleneck · spread '+hours(Math.max(0,used-budget)):flagged.length?'!!1 / Check planned day or deadline.':'';
 }
 if(mode==='enemy'&&targets.length)note='⟐ / '+sum(targets,r=>r.severity)+' P · Check, split or reschedule.';
 text('zeroZ',note&&(!targets.length||prev())?note:'');el('zeroZ').hidden=!(note&&(!targets.length||prev()))||showPanel;
 if(!showPanel&&!targets.length&&!note)el('zeroZ').hidden=false;
 el('zeroZ').style.color=prev()?Look.f.gold:'var(--act)';
 el('stats').replaceChildren(...lines.map(([k,v])=>{let s=document.createElement('span'),b=document.createElement('b');s.textContent=k;b.textContent=v;s.append(b);return s}));
 const bars=el('meterZ');bars.replaceChildren();let v=periods.map((p,j)=>prev()?statsOf(cells.filter((_,i)=>row===-1||row===i).flatMap(a=>a[j].list)).rate:sum(cells.filter((_,i)=>row===-1||row===i),a=>a[j].val)),mx=Math.max(.1,...v);
 periods.forEach((p,j)=>{let b=btn('',date(p.a)+' – '+date(p.b)+' · '+nums(v[j]));b.style.setProperty('--v',(v[j]*100/mx)+'%');b.className=j===col?'sel':p.over?'hot':'';b.onclick=()=>select(row,col===j?-1:j);bars.append(b)});
 text('readZ',note);el('readZ').hidden=!note;
 for(const f of Karte.tafeln)f({liste:prev()?[]:data,offen:showPanel});
 const list=el('targets');list.replaceChildren();
 let drawn=0;
 function page(){
  list.querySelector('.more')?.remove();
  for(const r of targets.slice(drawn,drawn+25)){
    const b=btn('',r.x.t+' · Open entry');b.style.setProperty('--unit',teams[r.i]);b.dataset.ed=r.x.id;
    let title=document.createElement('span'),n=document.createElement('span');title.textContent=r.x.t;
    n.textContent=mode==='enemy'?[(r.delay>=2?r.delay+'×':''),r.overrun?Math.round(r.minutes/r.estimate/0.6)+'%':''].filter(Boolean).join(' '):prev()?hours(r.minutes/60):r.date?P.fDk(r.date):hours(r.left);
    if(mode==='danger')n.textContent=(r.over?'!!2 ':r.missed?'^ ':r.imminent?'Δ ':'▤ ')+n.textContent;
    if(!prev()&&(r.over||mode==='enemy'))b.classList.add('hostile');
    b.append(title,n);
    const w=prev()?null:Karte.risiko?.(r.x);if(w?.n){const e=document.createElement('span');e.className='wehr';e.textContent=w.t;e.title=w.ueber?'Deadline missed':w.t+' chance of missing the deadline';b.append(e)}
    list.append(b)
  }
  drawn+=25;
  if(drawn<targets.length){const more=btn('+ '+(targets.length-drawn),'More steps');more.className='more';more.onclick=page;list.append(more)}
 }
 page();
 list.scrollTop=0;
 all('button[data-layer]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.layer===mode));b.querySelector('b').textContent=briefing[b.dataset.layer];b.setAttribute('aria-label',layers[b.dataset.layer]+' '+briefing[b.dataset.layer])});
 all('button[data-days]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.days===span)));
 all('.sector').forEach((e,i)=>{e.setAttribute('aria-pressed',String(i===row));e.title=P.AREA[areas[i]]+' · Select track'});
 all('#teams button').forEach((e,i)=>e.setAttribute('aria-pressed',String(i===row)));
 el('allZ').setAttribute('aria-pressed',String(row===-1&&col===-1&&!pool));zone.dataset.layer=mode;
 if(col>=0)canvas.setAttribute('aria-label',team+' '+date(a)+' to '+date(b)+' '+mark+'. Arrow keys to select, Esc to clear.');
 else canvas.setAttribute('aria-label','3D map · '+team+'. Arrow keys to select. Drag to turn.');
 vector();redraw();if(typeof Linsen!=='undefined')Linsen.neu();
}
/* Volumetric map. The point cloud follows the same cell values as the matrix.
   Upright phone (tief): time runs into the depth, in front is today, at the horizon the end of the time range, the areas lie side by side.
   B: factors of the projection. gang: shift through time in periods while a finger moves the map, afterwards it becomes part of offset. */
const HAND=matchMedia('(max-width:760px),(max-height:500px) and (max-width:1199px)'),B={};let gang=0,stand='',karg=0;/* karg 0..1: how few mountains there are, only on the phone */
let yaw=-.13,pitch=.69,zoom=1,panX=0,panY=0,points=[],drag=null,screen=false,dirty=0,pulse=0,live=false,schriftDa=false;
const cx=canvas.getContext('2d'),terrain=document.createElement('canvas'),g0=terrain.getContext('2d');let g=g0,direkt=false;
const PI=Math.PI,TAU2=PI*2,C=Math.cos,S=Math.sin,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let W,H,D,project,locations=[],routes=[],columns=[],flat=[],ghost=[];
function redraw(){if(!dirty)dirty=requestAnimationFrame(()=>{dirty=0;map()})}
const nord=()=>{yaw=B.y0;pitch=B.p0;zoom=1;panX=panY=gang=0};
function stelle(){const hand=HAND.matches,tief=hand&&W<H*1.1,s=[hand,tief].join();karg=hand?clamp(1-vals.filter(c=>c.val>0).length/12,0,1):0;
 Object.assign(B,tief?{tief,ux:1.35,vz:.58,pk:.18,mx:.527,my:.565,fl:.60,az:.203,zh:.20*(1+.5*karg),y0:-PI/2-.06,p0:.80}:{tief,ux:1,vz:1,pk:.088,mx:.5,my:W<760?.70:hand?.60:.657,fl:hand?.41:W>=760?.415:.478,az:W<760?.26:hand?.315:.30,zh:.255,y0:-.13,p0:.69},{hand});
 if(stand!==s){const war=stand;stand=s;if(war||hand)nord()}}
/* ==================== Arcane rain: terrain, horizon and anomaly made of dots ====================
   The height field is fixed in the world and is only computed for new data. Every camera move projects the dots again and checks them against a depth buffer,
   so near mountains hide distant ones. The mountains carry the dot pattern of the area, wrapped around the peak. Dot size and brightness follow height, value and light. */
const M=Mathe,rgb=Staub.rgb,lichtfeld=new Staub.Feld(true),fernfeld=new Staub.Feld(),fernbild=document.createElement('canvas'),Welt={key:''},Tiefe={w:0,h:0};
let Q=new Float32Array(9*60000),qn=0;
const satz=(x,z,h,r,c,a,n=-1)=>{if(qn+9>Q.length){const n=new Float32Array(Q.length*2);n.set(Q);Q=n}Q[qn]=x;Q[qn+1]=z;Q[qn+2]=h;Q[qn+3]=r;Q[qn+4]=c[0];Q[qn+5]=c[1];Q[qn+6]=c[2];Q[qn+7]=a;Q[qn+8]=n;qn+=9};
/* Pattern per area in the plane around the peak, distance q, radius R. f(x,y,size) */
const BERG=[
 /* 0 honeycomb: triangular grid without every third dot */
 (q,R,f)=>{q*=1.04;for(let j=-Math.ceil(R/q/.866);j<=R/q/.866;j++)for(let i=-Math.ceil(R/q)-Math.abs(j);i<=R/q+Math.abs(j);i++)if(((i-j)%3+3)%3)f((i+j*.5)*q,j*q*.866,1.08)},
 /* 1 phyllotaxis */
 (q,R,f)=>{const n=Math.floor(3.14*R*R/(q*q*.92));for(let i=0;i<n;i++){const r=R*Math.sqrt((i+.5)/n),w=i*M.GOLD;f(r*Math.cos(w),r*Math.sin(w),i%5?.86:1.25)}},
 /* 2 wave rings */
 (q,R,f)=>{let k=0;for(let r=q*1.2;r<R;r+=q*1.72,k++){const n=Math.max(6,Math.round(M.TAU*r/(q*.66)));for(let i=0;i<n;i++)f(r*Math.cos(M.TAU*i/n),r*Math.sin(M.TAU*i/n),k%2?.72:1.16)}},
 /* 3 halftone: square grid, the size varies */
 (q,R,f)=>{q*=.98;const n=Math.ceil(R/q);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++)f(i*q,j*q,.44+.94*(.5+.5*Math.cos(M.TAU*i/6)*Math.cos(M.TAU*j/6)))},
 /* 4 Sierpiński: Pascal's triangle modulo 2, in all four directions */
 (q,R,f)=>{q*=.74;const n=Math.ceil(R/q);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++)if(((Math.abs(i)&15)&(Math.abs(j)&15))===0)f(i*q,j*q,1.02)},
 /* 5 Halton: even without a grid */
 (q,R,f)=>{const n=Math.floor(4*R*R/(q*q*.95));for(let i=1;i<=n;i++)f((M.halton(i,2)*2-1)*R,(M.halton(i,3)*2-1)*R,.6+.75*M.halton(i,5))}];
/* The patterns for own areas have no center: their tile is laid over the mountain, so large that as many dots fall on it as in the others */
const berg=i=>BERG[Muster.form(i)]||((q,R,f)=>{const T=Muster.punkte(i),L=q*Math.sqrt(T.length)*.98,m=sum(T,p=>p.r)/T.length,n=Math.ceil(R/L);for(let j=-n;j<=n;j++)for(let k=-n;k<=n;k++)for(const p of T)f((k+p.x-.5)*L,(j+p.y-.5)*L,clamp(p.r/m,.5,1.5)*1.04)});
const huegel=d=>.72*Math.exp(-2.51*d*d)+.28*Math.exp(-3.1*d);
function baueWelt(focus,F,mobile){
 const t=B.tief,cp=t?.76*H/N:.83*W/N,rp=(t?.116*W:.156*H)*eng,zp=(t?.18*(1+.5*karg):.255)*H*hoch,key=[W,H,N,t,areas,mode,Look.id,F.a,P.rev,now,offset,span,focus.map(f=>[f.a.toFixed(4),f.u.toFixed(2),f.clr,f.c.visible].join()).join('|')].join(';');
 if(Welt.key===key)return Welt;
 const st=mobile?4:5.4,dx=st/cp,dz=st/rp,x0=t?-1.1:-2.4,z0=rv(t?-2.7:-.5),nb=t?N+4.6:N+4.8,zb=(t?11.4:7.45)/eng,nx=Math.ceil(nb/dx)+1,nz=Math.ceil(zb/dz)+1,B_=new Float32Array(nx*nz),R=new Float32Array(nx*nz),E=new Int16Array(nx*nz).fill(-1),T=new Float32Array(nx*nz);
 focus.forEach((m,n)=>{if(m.a<=0)return;const r=1.55,i0=Math.max(0,Math.ceil((m.u-r-x0)/dx)),i1=Math.min(nx-1,Math.floor((m.u+r-x0)/dx)),j0=Math.max(0,Math.ceil((m.v-r-z0)/dz)),j1=Math.min(nz-1,Math.floor((m.v+r-z0)/dz));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const u=x0+i*dx-m.u,v=z0+j*dz-m.v,d=Math.sqrt(u*u+v*v);if(d>r)continue;const w=m.a*huegel(d)*Math.min(1,(r-d)*4),k=j*nx+i;if(w>B_[k]){B_[k]=w;E[k]=n;T[k]=d}}});
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,x=x0+i*dx,z=z0+j*dz,w=B_[k];
  if(w>.004){const f=M.grat(x*1.9+7,z*1.9+3,4,.8),e=clamp(T[k]*2.6,0,1);R[k]=w*(1+e*(f-.55)*1.05)}
  if(w<.06)R[k]+=(.022+.05*karg)*(1-w/.06)*(M.rauschen(x*2.2+5,z*2.2)-.2)}
 /* The fewer mountains, the more the plain itself shows: more and brighter dots on gentle dunes, far below the lowest mountain */
 const probe=(A,x,z)=>{const u=clamp((x-x0)/dx,0,nx-1.001),v=clamp((z-z0)/dz,0,nz-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*nx+i;return(A[k]*(1-a)+A[k+1]*a)*(1-b)+(A[k+nx]*(1-a)+A[k+nx+1]*a)*b};
 const wer=(x,z)=>E[clamp(Math.round((z-z0)/dz),0,nz-1)*nx+clamp(Math.round((x-x0)/dx),0,nx-1)];
 /* Light from the back left, grazing. The rest lies in the dark. */
 const Li=new Float32Array(nx*nz);for(let j=1;j<nz-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;if(B_[k]<.01&&B_[k+1]<.01)continue;const gx=(R[k+1]-R[k-1])*zp/(2*st),gz=(R[k+nx]-R[k-nx])*zp/(2*st);Li[k]=clamp((gx*.66+.42+gz*.22)/Math.sqrt(gx*gx+gz*gz+1),0,1)}
 const licht=(x,z)=>probe(Li,x,z);
 qn=0;const q=mobile?3.4:4.6,KA=Staub.rgb(F.kante),HL=Staub.rgb(F.hell),RO=Staub.rgb(F.rot),A=Staub.rgb(F.a);
 focus.forEach((m,n)=>{if(m.a<=.02)return;const col=B.hand&&m.c.p.over&&!prev()?Staub.misch(Staub.rgb(m.clr),RO,.72):Staub.rgb(m.clr),tief=Staub.misch(col,[22,0,70],.62);
  /* Arc length from the peak downhill: the pattern is not stretched on the slope */
  const n1=48,rm=1.5,s=[0];let b=n1;for(let k=1;k<=n1;k++){const r0=(k-1)*rm/n1,r1=k*rm/n1,g=(huegel(r0)-huegel(r1))*m.a*zp*.62,l=rm/n1*(cp+rp)*.5;s.push(s[k-1]+Math.sqrt(l*l+g*g));if(m.a*huegel(r1)<.034){b=k;break}}
  const S=s[Math.min(b,s.length-1)];
  berg(m.c.i)(q,S,(X,Y,gr)=>{const l=Math.sqrt(X*X+Y*Y);if(l>=S)return;let k=1;while(s[k]<l)k++;const r=(k-1+(l-s[k-1])/(s[k]-s[k-1]))*rm/n1,f=l?r/l:0,x=m.u+X*f,z=m.v+Y*f;if(wer(x,z)!==n)return;
   const h=probe(R,x,z),li=licht(x,z),hoch=M.weich(h/(m.a*.8)),a=Math.min(1,1.25*(.40+.60*Math.pow(li,1.1))*(.20+.80*hoch)*(.62+.38*Math.sqrt(m.a))),c=Staub.misch(Staub.misch(tief,col,clamp(hoch*1.5+li*.3,0,1)),HL,clamp((li-.42)*1.15,0,1)*(.15+.65*hoch));
   satz(x,z,h,(t?.80:mobile?.62:.86)*gr*(.72+.38*li+.38*hoch),c,t?Math.min(1,a*1.3+.06):a,n)})});
 /* Contour lines at full hours (or full counts): marching squares on the data field without noise */
 const schritt=[1,2,5,10,20,50,100,200,500].find(s=>ceiling/s<=7)||1000,rahmen={x0,y0:z0,x1:x0+(nx-1)*dx,y1:z0+(nz-1)*dz};
 if(ceiling>.01)for(let v=mode==='elite'?.5:schritt;v<=ceiling;v+=mode==='elite'?.5:schritt){let rest=0;for(const[a,b,c,d]of M.isolinien(B_,nx,nz,rahmen,Math.sqrt(v/ceiling))){rest+=Math.hypot((c-a)*cp,(d-b)*rp);if(rest<(mobile?2.4:3.1))continue;rest=0;const x=(a+c)/2,z=(b+d)/2,n=wer(x,z);if(n<0)continue;const m=focus[n],li=licht(x,z);satz(x,z,probe(R,x,z)+.004,mobile?.62:.8,Staub.misch(Staub.rgb(m.clr),HL,.45+.3*li),.55+.45*li,n)}}
 Welt.schritt=schritt;
 /* Period borders as dotted lines, bottlenecks in red */
 for(let j=0;j<=N;j++){const p=periods[Math.min(j,N-1)],heiss=(p.over||t&&j&&periods[j-1].over)&&!prev();for(let z=rv(t?-2.5:-.12);z<rv(t?8.5:6.4);z+=(mobile?6:7.5)/rp)satz(j,z,Math.max(0,probe(R,j,z))+.003,heiss?t?1.05:.75:.6,heiss?RO:A,heiss?t?1:.8:.40)}
 /* On the phone a bottleneck is a red band across the whole width: that is what must be seen first */
 if(t&&!prev())for(const p of periods)if(p.over)for(let k=0,x=p.j+.08;x<p.j+.96;x+=5.6/cp,k++)for(let z=rv(-2.6)+(k&1)*3.4/rp;z<rv(8.6);z+=6.8/rp)if(probe(B_,x,z)<.05)satz(x,z,.002,1.15,RO,.8);
 /* Calm ground: few dots, weighted with fractional Brownian motion */
 const ng=Math.round(W*H/(mobile?150:190)*(1+1.4*karg)),GR=Staub.misch(KA,A,.6*karg);for(let i=1;i<ng;i++){const x=x0+M.halton(i,2)*(nb-.1),z=z0+M.halton(i,3)*(zb-.1);if(probe(B_,x,z)>.03)continue;const f=M.fbm(x*.8,z*.8,3,.6)*.5+.5,a=clamp((f-.36)*1.7,0,1);if(a>.05)satz(x,z,probe(R,x,z),.5+.3*a+.42*karg,GR,Math.min(1,(.75+.9*karg)*a+.22*karg))}
 Object.assign(Welt,{key,nx,nz,x0,z0,dx,dz,R,B:B_,E,n:qn,hoehe:(x,z)=>probe(R,x,z)});return Welt}
/* Depth buffer at half resolution: greatest nearness v per pixel */
function tiefe(w,pr,grob){const s=grob?4:2,zw=Math.ceil(W/s),zh=Math.ceil(H/s);if(Tiefe.w!==zw||Tiefe.h!==zh||Tiefe.s!==s)Object.assign(Tiefe,{w:zw,h:zh,s,v:new Float32Array(zw*zh),k:new Int32Array(zw*zh),rand:new Float32Array(zw)});
 const{v:Z,k:K,rand}=Tiefe;Z.fill(-9);const st=grob?4:2,mx=Math.floor((w.nx-1)/st)+1,mz=Math.floor((w.nz-1)/st)+1,X=new Float32Array(mx*mz),Y=new Float32Array(mx*mz),V=new Float32Array(mx*mz);
 for(let j=0;j<mz;j++)for(let i=0;i<mx;i++){const k=j*mx+i,p=pr(2*(w.x0+i*st*w.dx)/N-1,wz(w.z0+j*st*w.dz),w.R[j*st*w.nx+i*st]);X[k]=p[0]/s;Y[k]=p[1]/s;V[k]=p[2]}
 const drei=(a,b,c,id)=>{const x1=X[a],y1=Y[a],x2=X[b],y2=Y[b],x3=X[c],y3=Y[c],d=(y2-y3)*(x1-x3)+(x3-x2)*(y1-y3);if(Math.abs(d)<1e-6)return;
  const xa=Math.max(0,Math.floor(Math.min(x1,x2,x3))),xb=Math.min(zw-1,Math.ceil(Math.max(x1,x2,x3))),ya=Math.max(0,Math.floor(Math.min(y1,y2,y3))),yb=Math.min(zh-1,Math.ceil(Math.max(y1,y2,y3)));
  for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++){const p=((y2-y3)*(x+.5-x3)+(x3-x2)*(y+.5-y3))/d,q=((y3-y1)*(x+.5-x3)+(x1-x3)*(y+.5-y3))/d;if(p<-.02||q<-.02||p+q>1.02)continue;const z=p*V[a]+q*V[b]+(1-p-q)*V[c],k=y*zw+x;if(z>Z[k]){Z[k]=z;K[k]=id}}};
 for(let j=0;j<mz-1;j++)for(let i=0;i<mx-1;i++){const a=j*mx+i,id=j*st*w.nx+i*st;drei(a,a+1,a+mx,id);drei(a+1,a+mx+1,a+mx,id)}
 for(let x=0;x<zw;x++){let y=0;while(y<zh&&Z[y*zw+x]<-8)y++;rand[x]=y*s}
 return Tiefe}
const frei=(x,y,v,e=.05)=>{const i=x/Tiefe.s|0,j=y/Tiefe.s|0;return i<0||j<0||i>=Tiefe.w||j>=Tiefe.h||Tiefe.v[j*Tiefe.w+i]<=v+e};
/* Sky: stars and mountain ranges behind the last area. The middle range is the review: on the left the oldest days, on the right today, high where a lot was done.
   Each light is a completed step, bright on time, red after the deadline. Around the anomaly the lens equation θ=(β+√(β²+4θ²))/2 bends all light paths. */
function himmel(f,pr,F,ort,mobile){
 const KA=Staub.rgb(F.kante),A=Staub.rgb(F.a),HL=Staub.rgb(F.hell),RO=Staub.rgb(F.rot),hinten=s=>B.tief?pr(1.1+2*gang/N,s*1.5,0):pr(s*1.3,-1.16,0),yb=hinten(0)[1],oben=B.tief?yb-.125*H:mobile?Math.min(yb-14,H*.325):Math.min(yb-30,H*.19),sx=(yaw-B.y0)*(B.tief?-.55:-.16)*W,rand=Tiefe.rand,E=ort&&!mobile&&!B.hand?Math.min(66,H*.115):0,E2=4*E*E;
 /* The horizon tilts with the back edge of the terrain */
 const e1=hinten(-1),e2=hinten(1),kipp=x=>clamp(e1[1]+(e2[1]-e1[1])*(x-e1[0])/((e2[0]-e1[0])||1)-yb,-.07*H,.07*H);
 const sicht=(x,y)=>x>=0&&x<W&&y>=0&&y<Math.min(rand[x/2|0]-1,yb+kipp(x)+3);
 const biege=(x,y)=>{if(!E)return[x,y,1];const dx=x-ort.x,dy=(y-ort.y)*1.35,b=Math.hypot(dx,dy)||1;if(b>E*5)return[x,y,1];const w=clamp((E*5-b)/(E*2),0,1),t=b+((b+Math.sqrt(b*b+E2))/2-b)*w;return[ort.x+dx*t/b,ort.y+dy*t/b/1.35,t/b]};
 const ns=B.tief?230:mobile?90:420;for(let i=1;i<ns;i++){const x=((M.halton(i,2)*1.3-.15)*W+sx*.6+W*2)%(W*1.15)-W*.07,y=M.halton(i,3)*yb,h=M.halton(i,5),[u,v,k]=biege(x,y);if(!sicht(u,v)||mobile&&!B.hand&&v<H*.31)continue;
  if(k>1.25){/* close to the ring, stars turn into arcs */const w0=Math.atan2((v-ort.y)*1.35,u-ort.x),r=Math.hypot(u-ort.x,(v-ort.y)*1.35),n=Math.min(9,Math.round(k*2.4));for(let j=-n;j<=n;j++){const w=w0+j*.032,X=ort.x+r*Math.cos(w),Y=ort.y+r*Math.sin(w)/1.35;if(sicht(X,Y))f.p(X,Y,.62,HL[0],HL[1],HL[2],(.2+.5*h)*(1-Math.abs(j)/(n+1)))}}
  else f.p(u,v,.35+.55*h*h,HL[0],HL[1],HL[2],.12+.42*h*h)}
 /* Review: completed steps per forty-eighth of the time range of the same length before */
 const bis=P.addD(now,Math.round(span*Math.min(0,offset))),von=P.addD(bis,-span),nB=48,Z=new Float32Array(nB),lampen=[];for(const r of allRows)if(r.x.st==='fertig'&&r.x.d>=von&&r.x.d<=bis){const v=clamp(P.diffD(von,r.x.d)/span,0,.999);Z[v*nB|0]++;lampen.push([v,!!r.x.e&&r.x.d>r.x.e])}
 const G=Array.from(Z,(_,i)=>{let s=0;for(let j=-3;j<=3;j++)s+=(Z[i+j]||0)*[1,.8,.45,.15][Math.abs(j)];return s}),gm=Math.max(...G);
 const last=v=>{const u=clamp(v*nB-.5,0,nB-1.001),i=u|0;return gm?(G[i]*(1-u+i)+G[i+1]*(u-i))/gm:0},x1=W*.03,x2=W*.97,raum=yb-oben;
 const oberkante=new Float32Array(Math.ceil(W/2)+2).fill(1e4),kette=[];
 for(let k=0;k<4;k++){const par=sx*(.95-.16*k),fr=[.0125,.0098,.0075,.0052][k]*1260/Math.max(700,W),tief=[.02,.16,.36,.54][k]*raum,amp=[.26,.52,.40,.46][k]*raum,hell=[.62,.95,.62,.46][k];
  const hoehe=x=>{const X=x-par,g=M.grat(X*fr+k*13.7+4,k*5.1,5,.78),v=(X-x1)/(x2-x1),l=k===1?.22+.78*last(v):1;return yb+4+kipp(x)*(1-.2*k)-tief-amp*l*Math.pow(clamp(g*1.12-.12,0,1),1.35)};kette.push(hoehe);
  const neu=new Float32Array(oberkante.length).fill(1e4);
  for(let x=0;x<W;x+=mobile?2.2:2.4){const y=hoehe(x),lum=.55+.45*M.rauschen(x*.03+k*9,k);for(let n=0,d=0;d<raum*.42;n++,d+=1.9+n*.85){const xx=x+(n&1)*1.2,[u,v,kr]=biege(xx,y+d);const c=u/2|0;if(v>=(oberkante[c]??0)||!sicht(u,v))continue;const a=hell*lum*(n?Math.exp(-d/(raum*.20)):1.15)*(kr>1.3?1.35:1),q=n?Staub.misch(KA,A,.35*Math.exp(-d/9)):Staub.misch(A,HL,k===1?.35:.05);f.p(u,v,n?.52:.72,q[0],q[1],q[2],Math.min(1,a))}
   const[u,v]=biege(x,y),c=u/2|0;for(const e of[c,c+1])if(e>=0&&e<neu.length)neu[e]=Math.min(neu[e],v)}
  for(let i=0;i<neu.length;i++)oberkante[i]=Math.min(oberkante[i],neu[i])}
 const par=sx*.79;lampenOrt=[];for(const[v,spaet]of lampen.slice(-160)){const x=x1+v*(x2-x1)+par,y=kette[1](x),[u,w]=biege(x,y-1.5);if(!sicht(u,w))continue;const c=spaet?RO:HL;f.p(u,w,1.35,c[0],c[1],c[2],.95);f.p(u,w,3.2,c[0],c[1],c[2],.13);lampenOrt.push([u,w,spaet?F.rot:F.hell])}
 return yb}
/* Copy of the sky for the frames in between: moved sideways with the turn, half the size, dots only where nothing stands in front of them */
const Sky={u:null,w:0,h:0,x:0,y:0};
const himmelOrt=pr=>[-(yaw-B.y0)*(B.tief?-.55:-.16)*-W,pr(B.tief?1.1+2*gang/N:0,B.tief?0:-1.16,0)[1]];
function merkeHimmel(pr){const f=lichtfeld,q=f.D,w=Math.round(W),h=Math.round(H*.5);if(Sky.w!==w||Sky.h!==h||!Sky.u){Sky.w=w;Sky.h=h;Sky.u=new Uint32Array(w*h)}const u=Sky.u,d=f.d;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=((y*q|0)*f.w+(x*q|0))*4,j=q>1?i+4:i,l=q>1?i+f.w*4:i,m=j+l-i,c=n=>Math.max(d[i+n],d[j+n],d[l+n],d[m+n])*(q>1?.8:1)|0;u[y*w+x]=0xff000000|c(2)<<16|c(1)<<8|c(0)}
 [Sky.x,Sky.y]=himmelOrt(pr)}
function himmelAusKopie(pr){const f=lichtfeld,[X,Y]=himmelOrt(pr),dx=Math.round(X-Sky.x),dy=Math.round(Y-Sky.y),u=Sky.u,z=f.u,{w,h}=Sky,R=Tiefe.rand,zs=Tiefe.s,b=Math.min(f.w,W|0),y1=Math.min(h+dy,f.h);
 for(let y=Math.max(0,dy);y<y1;y++){const o=(y-dy)*w-dx,i=y*f.w;for(let c=0,x=0;x<b;c++,x+=zs)if(y<R[c])for(let k=x;k<x+zs&&k<b;k++){const s=k-dx;if(s>=0&&s<w)z[i+k]=u[o+k]}}}
/* The anomaly itself, new in every frame: Julia set, inner orbits and ring of light */
const julia=new Float32Array(16384);
function anomalie(g,ort,t,F,staerke=1,alt=false){if(!ort||ort.x<-200)return;const s=W<760?.42:B.hand?.5:Math.min(1,H/555),b=236*s,h=176*s,f=alt?null:fernfeld.mass(b,h,D),A=Staub.rgb(F.a),HL=Staub.rgb(F.hell),RO=Staub.rgb(F.rot),KA=Staub.rgb(F.kante),[cr,ci]=Anomalie.c(t),k=59*s,co=Math.cos(-.34),si=Math.sin(-.34),ox=ort.x-b/2,oy=ort.y-h/2;if(alt&&fernbild.width>1){g.globalAlpha=1;g.drawImage(fernbild,ox,oy,b,h);return}const arkan=Look.id==='arkan',rand=arkan?Tiefe.rand:null;
 const pt=(u,v,r,c,a)=>{const x=b/2+(u*co-v*si)*k,y=h/2+(u*si+v*co)*k*.86;if(rand){const X=x+ox;if(X<0||X>=W||y+oy>=rand[X/Tiefe.s|0])return}f.p(x,y,r,c[0],c[1],c[2],a*staerke*(W<760||B.hand?1:clamp((y+oy-34)/34,.12,1)))};
 const ni=Anomalie.innen(cr,ci,16,arkan?120:60,julia);for(let i=0;i<ni;i++){const u=julia[2*i],v=julia[2*i+1],w=(i%(arkan?120:60))/(arkan?120:60);pt(u,v,.5,A,.75*(1-.6*w))}
 const n=Anomalie.rand(cr,ci,arkan?12:11,julia);for(let i=0;i<n;i++){const e=.5+.5*Math.sin(t*.4+(i/n)*M.TAU*3);pt(julia[2*i],julia[2*i+1],.45+.25*e,e>.72?HL:A,.42+.4*e)}
 /* Ring of light, brighter on the approaching side */
 const E=1.16*Math.min(66,H*.115);if(W>=760&&!B.hand)for(let i=0;i<150;i++){const w=M.TAU*i/150+t*.03,l=.5+.5*Math.cos(w+2.5),x=b/2+E*Math.cos(w),y=h/2+E*Math.sin(w)/1.35;if(rand){const X=x+ox;if(X<0||X>=W||y+oy>=rand[X/2|0])continue}const c=i%25?A:HL;f.p(x,y,i%25?.55:1.1,c[0],c[1],c[2],(.12+.6*l*l)*staerke)}
 fernbild.width=f.w;fernbild.height=f.h;f.in(fernbild.getContext('2d'));g.globalAlpha=1;g.drawImage(fernbild,ox,oy,b,h)}
/* The arcane rain falls above the battlefield too: strong in the sky behind the terrain, only as a veil in front of it. The mask follows the silhouette, for the characters of the code rain it is a fixed line. The buildings of the ultra arcane rain (js/ultra.js) stand in the same sky. */
const regenbild=document.createElement('canvas'),regenmaske=document.createElement('canvas'),regenquelle=el('rain'),bauquelle=el('ultra');
function maske(){const b=regenmaske.width=Math.max(1,W>>1),h=regenmaske.height=Math.max(1,H>>1),c=regenmaske.getContext('2d'),I=c.createImageData(b,h),d=I.data,R=Look.id==='arkan'&&Tiefe.rand||[],m=W<760;
 for(let x=0;x<b;x++){const r=Math.min(H*.62,R[x]??H*.4);for(let y=0;y<h;y++){const Y=y*2,o=Math.min(1,Math.max(0,(Y-(m?H*(Look.ultra?.17:.27):0))/26)),v=Y<r?1:Math.max(0,.36*(1-(Y-r)/(H*.62)));d[(y*b+x)*4+3]=255*o*(Y<r?v:v*Math.min(1,.55+r/H))}}
 c.putImageData(I,0,0)}
function regen(c){const q=regenquelle,r=canvas.getBoundingClientRect();if(!q.width||r.bottom<0||r.top>innerHeight)return;const k=q.width/innerWidth,b=regenbild.width=W,h=regenbild.height=H,g=regenbild.getContext('2d');
 if(Look.ultra&&bauquelle.width>1){const f=bauquelle.width/innerWidth;g.globalAlpha=.78;g.drawImage(bauquelle,r.left*f,r.top*f,r.width*f,r.height*f,0,0,b,h);g.globalAlpha=1;g.globalCompositeOperation='lighter'}
 g.drawImage(q,r.left*k,r.top*k,r.width*k,r.height*k,0,0,b,h);g.globalCompositeOperation='destination-in';g.drawImage(regenmaske,0,0,b,h);
 c.globalCompositeOperation='lighter';c.globalAlpha=Look.id==='nacht'?.55:1;c.drawImage(regenbild,0,0,W,H);c.globalCompositeOperation='source-over';c.globalAlpha=1}
/* Points of the world onto the screen. Distance lies in haze, silhouettes glow. */
function gelaende(w,cy,sy,ax,az,zamp,fast){
 const f=lichtfeld,flink=f.D===1&&B.hand&&!!Karte.handy?.fluss,{ux,vz,pk}=B,xm=W*(B.mx+panX),ym=H*(B.my+panY),Z=Tiefe.v,zw=Tiefe.w,zh=Tiefe.h,zs=Tiefe.s,zt=zs>2?.10:.055,schritt=flink&&Karte.grob?18:fast&&!B.hand&&Karte.dauer>45?18:9,be=B.hand&&Karte.handy?.be||null,RO=rgb(Look.f.rot),ist=c=>(row<0||row===c.i)&&(col<0||col===c.j)&&!pool,an=vals.map(ist);
 if(be){/* Quake: a wave runs from the front edge through the ground, and the dots of the steps that would not hold slide down their mountain. be: {A strength in px, w phase, n share of weak steps per field, s progress 0–1} */
  const lauter=schritt>9?1.5:1;for(let i=0;i<w.n;i+=flink?schritt:9){const o=Q[i+8],q=(i/9*.61803)%1,m=o>=0&&q<be.n[o]?clamp(be.s*1.5-q/be.n[o]*.5,0,1):0,c=m?vals[o].m0:null,X=c?Q[i]+(Q[i]-c[0])*.55*m:Q[i],Z0=c?Q[i+1]+(Q[i+1]-c[1])*.55*m:Q[i+1],hh=Q[i+2]*(1-.86*m),a=2*(X-gang)/N-1,b=wz(Z0),u=a*cy*ux-b*.58*sy,v=a*1.35*sy+b*cy*vz,k=1+pk*v;
   const r=Math.hypot(u,(1.4-v)*.8),W0=be.A*Math.sin(r*6.5-be.w)*(1+1.8*hh),x=xm+u*ax*k+W0*.35,y=ym+v*az*k-hh*zamp*k+W0;if(x<1||x>=W-1||y<1||y>=H-1)continue;if(!m&&Z[(y/zs|0)*zw+(x/zs|0)]>v+.16)continue;
   const d=(.60+.40*clamp((v+1.1)/2.1,0,1))*(o>=0&&!an[o]?.17:1)*(1-.25*m),t=m*.85;f[flink?'s':'p'](x,y,Q[i+3]*(1+.35*m),Q[i+4]+(RO[0]-Q[i+4])*t,Q[i+5]+(RO[1]-Q[i+5])*t,Q[i+6]+(RO[2]-Q[i+6])*t,Q[i+7]*d*lauter)}
  if(be.A>.3)return}
 else for(let i=0;i<w.n;i+=schritt){const a=2*(Q[i]-gang)/N-1,b=wz(Q[i+1]),u=a*cy*ux-b*.58*sy,v=a*1.35*sy+b*cy*vz,k=1+pk*v,x=xm+u*ax*k;if(x<1||x>=W-1)continue;const y=ym+v*az*k-Q[i+2]*zamp*k;if(y<1||y>=H-1)continue;
  if(Z[(y/zs|0)*zw+(x/zs|0)]>v+zt)continue;const d=.60+.40*clamp((v+1.1)/2.1,0,1);f[flink?'s':'p'](x,y,Q[i+3]*(.86+.2*(v+1)/2),Q[i+4],Q[i+5],Q[i+6],Q[i+8]>=0&&!an[Q[i+8]]?(schritt>9?1.5:1)*Q[i+7]*d*(B.hand?.38:.17):(schritt>9?1.5:1)*Q[i+7]*d)}
 /* Silhouettes: jumps in the depth buffer */
 const K=Tiefe.k,HL=rgb(Look.f.hell),C1=new Map();
 for(let y=2;y<zh;y++)for(let x=0;x<zw;x++){const k=y*zw+x,z=Z[k];if(z<-8||z-Z[k-zw]<(zs>2?.2:.13))continue;const q=K[k],h=w.B[q];if(h<.05)continue;const n=w.E[q];if(n<0)continue;const c=vals[n];let co=C1.get(n);if(!co){co=[...Staub.misch(rgb(tinte(c)),HL,.35),an[n]?1:.2];C1.set(n,co)}
  f[flink?'s':'p'](x*zs+zs/2,y*zs,.62,co[0],co[1],co[2],co[3]*(.34+.6*clamp(h*2,0,1)))}}
/* Arc between two periods with steps in the same area */
function bogen(path,clr){const c=rgb(clr);let rest=0;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s=rest;s<l;s+=5.6){const t=(i-1+s/l)/(path.length-1);lichtfeld.p(a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l,.6+.25*S(PI*t),c[0],c[1],c[2],.34+.22*S(PI*t))}rest=(rest-l)%5.6;while(rest<0)rest+=5.6}}
/* Foot of a mast: a ring, one needle of light per visible step (phyllotaxis, ten at most), above it the beam */
function sockel(m,mobile){const{pin,p,i,j,clr,amt,cell,selected}=m,f=lichtfeld,c=rgb(clr),HL=rgb(Look.f.hell),x=p[0],y=p[1],r=(mobile?6:9)+(mobile?9:17)*amt,n=Math.round(14+r*1.1);
 for(let k=0;k<n;k++){const w=TAU2*k/n;f.p(x+r*C(w),y+r*.39*S(w),k%4?.75:1.15,c[0],c[1],c[2],k%4?.7:1)}
 if(selected)for(let k=0;k<n;k++){const w=TAU2*k/n;f.p(x+r*1.4*C(w),y+r*.55*S(w),.9,HL[0],HL[1],HL[2],.9)}
 const zahl=Math.min(cell.visible,10);for(let l=0;l<zahl;l++){const R=r*.86*Math.sqrt((l+.6)/zahl),w=l*M.GOLD+i,xx=x+C(w)*R,yy=y+S(w)*R*.39,hoch=Math.min((y-pin[1])*.7,5+amt*13+5*M.halton(l+2,2));for(let d=0;d<hoch;d+=2.3)f.p(xx,yy-d,.62,c[0],c[1],c[2],.75);f.p(xx,yy-hoch,mobile?1:1.35,HL[0],HL[1],HL[2],1)}
 for(let d=0;d<y-pin[1];d+=2.6)f.p(x,y-d,selected?1.25:.95,c[0],c[1],c[2],.95);}
const NAMEN=i=>P.AREA[areas[i]]||String(i);
/* Head of a mast: the seal of the area. Triangle, diamond with flanks and star stay danger, Nemesis and award. */
function gipfel(m,mobile,F){const{pin,clr,amt,cell,selected,bad,warn,nemesis,i}=m,[x,y]=pin,sz=(mobile?5:6.6)+amt*(mobile?1.5:2.4)+(selected?2:0);
 const weg=(L,fuell)=>{g.beginPath();L.forEach(q=>g.lineTo(...q));g.closePath();g.fillStyle=fuell;g.globalAlpha=1;g.fill();g.strokeStyle=clr;g.lineWidth=1.4;g.stroke()};
 const eck=(n,innen=1,r=sz)=>Array.from({length:n},(_,k)=>{const a=TAU2*k/n-PI/2,q=r*(k%2?innen:1);return[x+C(a)*q,y+S(a)*q]});
 g.setLineDash([]);
 if(cell.elite)weg(eck(10,.44,sz*1.25),clr);else if(nemesis)weg(eck(4,1,sz*1.05),bad?clr:F.dunkel);else if(bad||warn){weg(eck(3,1,sz*1.2),bad?clr:F.dunkel);g.fillStyle=bad?F.dunkel:clr;g.fillRect(x-.8,y-sz*.42,1.6,sz*.5);g.fillRect(x-.8,y+sz*.25,1.6,1.6)}
 else{g.globalAlpha=.9;g.fillStyle=F.dunkel;g.beginPath();g.arc(x,y,sz*1.25,0,TAU2);g.fill();g.globalAlpha=1;P.bmale(g,areas[i],x,y,sz,clr,F.hell,mobile?1:1.25)}
 if(nemesis||cell.elite||selected){g.strokeStyle=clr;g.lineWidth=1.35;g.globalAlpha=.99;for(const s of[-1,1]){g.beginPath();g.moveTo(x+s*(sz+4),y-sz-1);g.lineTo(x+s*(sz+8),y);g.lineTo(x+s*(sz+4),y+sz+1);g.stroke()}}
 g.globalAlpha=1}
/* Label on the mast: code in the tone of the area, value bright */
function schild(pin,x,y,w,h,name,wert,gross,clr,F){g.globalAlpha=1;g.fillStyle=F.dunkel;g.globalAlpha=.86;g.fillRect(x-w/2,y-h/2,w,h);g.globalAlpha=.9;g.fillStyle=clr;const d=x-pin[0];if(Math.abs(d)>8)for(let k=1;k<6;k++)g.fillRect(pin[0]+(d-Math.sign(d)*w/2)*k/6-.6,pin[1]-9+(y+h/2-pin[1]+9)*k/6-.6,1.2,1.2);
 g.textBaseline='middle';g.textAlign='left';g.globalAlpha=1;
 if(gross){g.font='500 11px "JetBrains Mono",Zeichen,monospace';g.fillStyle=clr;const b=g.measureText(name+' ').width,c=g.measureText(wert).width,x0=x-(b+c)/2;g.fillText(name,x0,y+.5);g.font='600 11px "JetBrains Mono",Zeichen,monospace';g.fillStyle=F.hell;g.fillText(wert,x0+b,y+.5)}
 else{g.font='600 10px "JetBrains Mono",Zeichen,monospace';g.textAlign='center';g.fillStyle=F.hell;g.fillText(wert,x,y+.5)}
 for(let k=0;k<w-2;k+=4){g.globalAlpha=.75;g.fillStyle=clr;g.fillRect(x-w/2+1+k,y+h/2,1.3,1.3)}g.globalAlpha=1}
/* Code field on the slope: count, minutes, alarm level, below in binary. A large dot equals one. */
function tafelchen(p,side,x,y,w,h,c,m,clr,F){const xx=x-w/2,yy=y-h/2;g.globalAlpha=.85;g.fillStyle=F.dunkel;g.fillRect(xx,yy,w,h);
 const l=Math.hypot(side-p[0],y-p[1]),n=Math.round(l/5);g.fillStyle=m.clr;g.globalAlpha=.8;for(let k=1;k<=n;k++)g.fillRect(p[0]+(side-p[0])*k/n-.6,p[1]+(y-p[1])*k/n-.6,1.2,1.2);
 const min=prev()?c.info.m:Math.round(c.hours*60);g.textBaseline='middle';g.textAlign='left';g.font='500 11px "JetBrains Mono",Zeichen,monospace';g.globalAlpha=1;g.fillStyle=m.clr;g.fillText(two(c.i+1)+'.'+two(c.j+1)+' / '+two(c.visible),xx+5,yy+8);
 g.fillStyle=clr;g.globalAlpha=.92;g.fillText(prev()?two(c.info.m)+'m '+nums(c.info.rate)+'x':two(min)+'m '+(c.alarm?'!!'+c.alarm:'//00'),xx+5,yy+21);
 const bits=Math.round(c.visible).toString(2).padStart(6,'0')+min.toString(2).padStart(10,'0');for(let i=0;i<bits.length;i++){const e=bits[i]==='1',r=e?1.55:.6;g.globalAlpha=e?1:.7;g.beginPath();g.arc(xx+7+i*(w-13)/(bits.length-1),yy+34,r,0,TAU2);g.fill()}
 g.globalAlpha=1}
/* Front edge: number and start of each period, red at a bottleneck */
function vorn(j,mobile,compact,F){const vo=rv(6.5),p=project(j+.5,vo,0);p[1]=Math.min(p[1],H-9);if(p[0]<14||p[0]>W-14||mode==='supply')return;const e=periods[j],heiss=e.over&&!prev(),dat=kopf(e.a),br=Math.abs(project(1,vo,0)[0]-project(0,vo,0)[0]);
 if(br<34&&j%2)return;if(sperren().some(q=>Math.abs(q[0]-p[0])<q[2]/2+20&&Math.abs(q[1]-p[1])<q[3]/2+6))return;
 g.textAlign='center';g.textBaseline='middle';g.font='500 '+(compact?10:11)+'px "JetBrains Mono",Zeichen,monospace';const s=br>74?two(j+1)+' '+dat:br>42?dat:two(j+1),w=g.measureText(s).width+8,x=clamp(p[0],w/2,W-w/2);g.globalAlpha=.8;g.fillStyle=F.dunkel;g.fillRect(x-w/2,p[1]-7,w,14);g.globalAlpha=heiss?1:.85;g.fillStyle=heiss?F.rot:F.a;g.fillText(s,x,p[1]+.5);g.globalAlpha=1}
/* Empty time range: disc of the hyperbolic plane as a resting seal */
let scheibe=null;
function leer(F,c){const px=W/2,py=H*(W<760?.60:.51),s=clamp(Math.min(W*.25,H*.205),58,150);scheibe=scheibe||M.pflasterung(7,3,420).map(([a,b])=>M.geodaete(a,b,Math.max(3,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])*34))));
 g.globalAlpha=.9;g.fillStyle=F.dunkel;g.beginPath();g.arc(px,py,s*1.06,0,TAU2);g.fill();g.fillStyle=c;
 for(const L of scheibe)for(let k=0;k<L.length;k++){const[x,y]=L[k],r=Math.hypot(x,y);if(Math.abs(y)<.16&&Math.abs(x)<.46)continue;const q=k?.6:1.15;g.globalAlpha=(k?.55:.95)*(1-.55*r);g.fillRect(px+x*s*.94-q,py+y*s*.94-q,2*q,2*q)}
 for(let k=0;k<120;k++){const w=TAU2*k/120,q=k%10?.7:1.5;g.globalAlpha=k%10?.7:1;g.fillRect(px+C(w)*s*1.03-q,py+S(w)*s*1.03-q,2*q,2*q)}
 const cap=mode==='elite'?'EL':mode==='enemy'?'NM':mode==='danger'?'AL':mode==='supply'?'RS':'FR';g.globalAlpha=1;g.fillStyle=F.hell;g.font='600 15px "JetBrains Mono",Zeichen,monospace';g.textAlign='center';g.textBaseline='middle';if(B.hand)g.font='600 14px "IBM Plex Sans",sans-serif';g.fillText(B.hand?'No steps here':cap+' / '+(briefing[mode]||'00'),px,py)}
const tinte=c=>{const F=Look.f;return c.elite?F.gold:mode==='enemy'&&c.visible?F.rot:mode==='danger'&&c.alarm?(c.alarm===2?F.rot:F.gold):mode==='supply'?(c.p.over?F.rot:F.frei):teams[c.i]};
/* ==================== Anchoring of the five structure points, in all looks ====================
   Second layer in the terrain, each figure shows what the lens resolves later. Pointing at a structure point fades the terrain and brings out the figure, even where a mountain hides it.
   Points: [x,y,radius,color,strength,hidden].
   bruch: cracks (broken lines) run along the shortest tree to the red fields. wasser: streamlines (potential flow) flow into periods with free hours.
   visier: sighting apparatus towards the first step of the recommended order, drawn by js/aim.js. gefuege: braided strands between fields whose steps wait for each other. chronik: the anomaly on the horizon. */
const PLATZ={bruch:[-1.19,-.62],wasser:[-1.19,.5],visier:[1.19,.5],gefuege:[1.19,-.62]},FIGUR={bruch:3,wasser:5,visier:4,gefuege:4},FARBE={bruch:'rot',wasser:'frei',visier:'hell',gefuege:'a'};
let ankerPunkte={},gezeigt='',zeigt='',hebung=0,lampenOrt=[];
/* Pixel position of a structure point, same calculation as ort() in lenses.js */
function platz(id){const m=Karte.mass;if(B.hand)return Karte.handy?.anomalie?.()||{x:W*.77,y:H*.2,s:.7};if(typeof Linsen!=='undefined'&&Linsen.ort)return{...Linsen.ort(id)};const n=['bruch','wasser','visier','gefuege','chronik'].indexOf(id);
 if(m.mobil)return{x:W*(.1+.2*n),y:H*(id==='chronik'?.165:.19),s:id==='chronik'?.82:1};
 if(id==='chronik')return{x:W*(.755-yaw*.16),y:Math.max(46,H*(.165+(.69-pitch)*.1)),s:.72};
 const p=Karte.pr(...PLATZ[id],0);return{x:clamp(p[0],50,W-50),y:clamp(p[1],H*.2,H-64),s:1+.12*(p[2]||0)}}
/* Rectangles that labels keep clear of: [center x, center y, width, height] */
/* The eye over the map: middle, lower edge and half the width in the picture. In the large view it hangs in the middle at the top, and the terrain leaves its place free. */
function augeOrt(){const a=el('orbit').getBoundingClientRect(),b=box.getBoundingClientRect();return{x:a.left+a.width/2-b.left,y:a.bottom-b.top,r:a.width/2}}
function sperren(){if(B.hand)return[[W/2,(Karte.handy?.oben||60)/2,W,Karte.handy?.oben||60]];if(Karte.mass.mobil)return[[W/2,66,W,136]];return['bruch','wasser','visier','gefuege','chronik'].map(id=>{const o=platz(id);return[o.x,o.y+15*o.s,(id==='visier'?104:92)*o.s,100*o.s]}).concat(expanded?(a=>[[a.x,a.y/2,2*a.r,a.y]])(augeOrt()):[])}
function anker(F,hoehe,sichtbar){
 const pr=Karte.pr,cp=.83*W/N,rp=.156*H*eng,schmal=Karte.mass.mobil||B.hand,aus={},welt=(u,v,h=0)=>pr(2*u/N-1,wz(v),h),neu=id=>aus[id]=[];
 aus.visier=Visier.ruhe({W,H,N,pr,welt,hoehe,sichtbar,orte:locations,von:Karte.von,reihe:row,bereiche:areas,rv,farben:teams,rueck:prev(),start:periods[0].a,bis:end,pitch,F,hand:B.hand,schmal,sperren,o:B.hand?{x:W/2,y:H+6,s:.7}:platz('visier')});
 if(schmal)return aus;
 const start={};for(const id in PLATZ){if(id==='visier')continue;const o=platz(id),p=pr(...PLATZ[id],0),L=neu(id),clr=F[FARBE[id]];start[id]={u:(PLATZ[id][0]+1)*N/2,v:rv((PLATZ[id][1]+1)*3),ox:o.x-p[0],oy:o.y-p[1],o,clr};
  /* Footprint: outline of the body on the ground, two rings, a beam upwards */
  const n=FIGUR[id],R=52,ky=.36;for(let k=0;k<n;k++){const a=M.TAU*k/n-PI/2,b=M.TAU*(k+1)/n-PI/2,m=Math.round(R*2*Math.sin(PI/n)/4.6);for(let i=0;i<m;i++){const t=i/m;L.push([o.x+R*(C(a)*(1-t)+C(b)*t),o.y+12+R*ky*(S(a)*(1-t)+S(b)*t),i?.65:1.3,clr,i?.55:.9])}}
  for(let i=0;i<72;i++)L.push([o.x+(R+11)*C(M.TAU*i/72),o.y+12+(R+11)*ky*S(M.TAU*i/72),i%6?.5:.9,clr,i%6?.35:.6]);
  for(let k=0;k<26;k++)L.push([o.x,o.y-34-k*4.4,.8*(1-k/30),clr,.6*Math.pow(1-k/26,1.6)])}
 /* Path across the terrain. seitlich: offset at right angles to the path, the start is pulled to the moved button */
 const weg=(id,P0,r,a,s0=null)=>{const L=aus[id],n=P0.length;P0.forEach(([u,v,q=1],k)=>{const h=hoehe(u,v)+.012,p=welt(u,v,h),f=s0?Math.pow(1-Math.min(1,k/14),2):0,x=p[0]+(s0?s0.ox*f:0),y=p[1]+(s0?s0.oy*f:0);if(x<4||x>W-4||y<0||y>H-4)return;const o=start[id].o;if(Math.hypot(x-o.x,(y-o.y-12)*2.4)<50)return;L.push([x,y,r*q,start[id].clr,a*q,!sichtbar(u,v,h,x,y,p[2])])})};
 const verdichte=(L,d)=>{const r=[];for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,e]=L[i],n=Math.max(1,Math.round(Math.hypot((c-a)*cp,(e-b)*rp)/d));for(let k=0;k<n;k++)r.push([a+(c-a)*k/n,b+(e-b)*k/n])}return r};
 /* Cracks */
 {const s=start.bruch,rot=c=>prev()?0:3*c.list.filter(r=>r.over).length+(c.alarm===2?2:0)+(mode==='danger'?0:c.enemy.length),Z=vals.filter(c=>c.visible&&rot(c)).sort((a,b)=>rot(b)-rot(a)).slice(0,14).map(c=>[c.j+.5,c.i+.5]),K=[[s.u,s.v],...Z],px=K.map(([u,v])=>[u*cp,v*rp]);
  for(const e of M.spannbaum(K.length,(a,b)=>Math.hypot(px[a][0]-px[b][0],px[a][1]-px[b][1]))){const L=M.bruchlinie(px[e.a],px[e.b],.55,5,e.a*31+e.b,.13);weg('bruch',verdichte(L.map(([x,y])=>[x/cp,y/rp]),3.6),.85,.62,e.a===0?s:null);
   for(let k=5;k<L.length-3;k+=6){const w=M.hash(k*7+e.b)%2?1:-1,dx=L[k+2][0]-L[k][0],dy=L[k+2][1]-L[k][1],l=Math.hypot(dx,dy)||1,E=[L[k][0]+(dx*.5-dy*w)/l*26,L[k][1]+(dy*.5+dx*w)/l*26];weg('bruch',verdichte(M.bruchlinie(L[k],E,.5,3,k,.2).map(([x,y])=>[x/cp,y/rp]),3.8),.6,.42)}}
  for(let k=0;k<7;k++){const w=M.TAU*k/7+.4,A0=[px[0][0]+C(w)*48,px[0][1]+S(w)*44],B0=[px[0][0]+C(w)*(76+9*(k%3)),px[0][1]+S(w)*(70+9*(k%3))];verdichte(M.bruchlinie(A0,B0,.5,3,k+3,.22).map(([x,y])=>[x/cp,y/rp]),3.6).forEach(([u,v])=>{const p=welt(u,v,0);aus.bruch.push([p[0]+s.ox,p[1]+s.oy+12,.7,s.clr,.5])})}}
 /* Water */
 {const s=start.wasser,q0=[s.u*cp,s.v*rp],frei=periods.map(p=>Math.max(0,p.budget-p.load)),g0=frei.reduce((a,b)=>a+b,0),Q0=[{x:q0[0],y:q0[1],q:1}];if(g0>0&&!prev())frei.forEach((f,j)=>f>0&&Q0.push({x:(j+.5)*cp,y:rv(6.35)*rp,q:-1.15*f/g0}));
  for(let r=1;r<4;r++){const n=44+r*16,R=62+r*17;for(let i=0;i<n;i++){const w=M.TAU*i/n,p=[s.o.x+R*C(w),s.o.y+12+R*.36*S(w)];if(p[0]>4&&p[1]<H-6)aus.wasser.push([...p,.62,s.clr,.44-.09*r])}}
  if(Q0.length>1)for(let k=0;k<17;k++){const w=-2+3.5*k/16;let x=q0[0]+C(w)*46,y=q0[1]+S(w)*46;const L=[];for(let i=0;i<520;i++){L.push([x/cp,y/rp,i%4?.8:1.15]);const[a,b]=M.rk4((u,v)=>M.stroemung(Q0,u,v,90),x,y,5);x=a;y=b;if(Q0.slice(1).some(z=>Math.hypot(z.x-x,z.y-y)<8)||x<-1.9*cp||x>(N+.6)*cp||y>rv(6.7)*rp||y<rv(0)*rp)break}weg('wasser',L,.62,.46)}}
 /* Braid */
 {const s=start.gefuege,E=new Map(),grad=new Map();if(!prev())for(const r of allRows){const zu=Karte.von.get(r.x.id);if(!zu)continue;for(const id of String(r.x.dp||'').split(/\s+/)){const ab=Karte.von.get(id);if(!ab||ab===zu)continue;const k=ab.i*N+ab.j+'>'+(zu.i*N+zu.j),e=E.get(k)||{ab,zu,n:0};e.n++;E.set(k,e)}}
  const mitte=c=>{const f=c.m0||[c.j+.5,c.i+.5];return f},L=[...E.values()].sort((a,b)=>b.n-a.n).slice(0,16);for(const e of L)for(const c of[e.ab,e.zu])grad.set(c,(grad.get(c)||0)+e.n);
  const flecht=(A0,B0,a,s0)=>{const x0=A0[0]*cp,y0=A0[1]*rp,dx=B0[0]*cp-x0,dy=B0[1]*rp-y0,l=Math.hypot(dx,dy)||1,n=Math.round(l/4.4),wl=Math.max(2,Math.round(l/46));for(const v of[1,-1])weg('gefuege',Array.from({length:n},(_,k)=>{const t=k/n,q=v*6.5*S(t*PI*wl);return[(x0+dx*t-dy/l*q)/cp,(y0+dy*t+dx/l*q)/rp,1]}),.68,a,s0)};
  for(const e of L)flecht(mitte(e.ab),mitte(e.zu),.52,null);[...grad].sort((a,b)=>b[1]-a[1]).slice(0,4).forEach(([c])=>flecht([s.u,s.v],mitte(c),.40,s))}
 if(lampenOrt.length){/* Light paths from the completed steps on the horizon to the anomaly, only while pointing */const o=platz('chronik'),L=neu('chronik'),st=Math.ceil(lampenOrt.length/90);lampenOrt.forEach(([x,y,c],i)=>{if(i%st)return;const dx=o.x-x,dy=o.y-y,l=Math.hypot(dx,dy)||1,n=Math.floor(l/8);for(let k=0;k<n;k++){const t=k/n;if((1-t)*l<74)break;const b=Math.sin(PI*t)*Math.min(46,l*.12);L.push([x+dx*t,y+dy*t-b,k?.55:1.7,c,k?.30+.4*t:1,true])}})}
 return aus}
let netz={v:null,k:'',L:[],voll:false,n:0};
/* The dot field covers everything anyway */
const arkanEilig=e=>e&&Look.id==='arkan';
function map(){
 if(!vals.length||field.hidden||!box.clientWidth||linseOffen()&&Karte.fertig)return;
 const uhr=performance.now();W=box.clientWidth;H=box.clientHeight;stelle();
 /* While the phone map moves it is drawn coarser: a quarter of the pixels, no rain, no writing in the terrain, sky from the last full picture. The full picture follows as soon as it rests. */
 const eilig=B.hand&&!!Karte.handy?.fluss;D=Math.min(eilig?1:2,devicePixelRatio||1);direkt=eilig;g=eilig?cx:g0;/* in motion straight onto the visible canvas, that saves one copy per frame */
 {const b=Math.round(W*D),h=Math.round(H*D);if(canvas.width!==b||canvas.height!==h){canvas.width=terrain.width=b;canvas.height=terrain.height=h}else if(!arkanEilig(eilig))g.clearRect(0,0,W*2+9,H*2+9)}
 cx.setTransform(D,0,0,D,0,0);g.setTransform(D,0,0,D,0,0);g.globalAlpha=1;
 /* Time between two pictures in motion. Too slow: fewer dots and rows until it runs smoothly again. */
 if(eilig){const d=uhr-(Karte.zuletzt||0);if(d<400){Karte.traege=(Karte.traege||16)*.8+d*.2;if(Karte.traege>27)Karte.grob=true;else if(Karte.traege<17.4)Karte.grob=false}Karte.zuletzt=uhr}
 const arkan=Look.id==='arkan',schmal=W<760,{hand,tief}=B,F=Look.f,mint=F.a,glacier=F.hell,dark=F.dunkel,edge=F.kante,red=F.rot,gold=F.gold;
 const mobile=W<580,compact=W<860,fast=drag?.move||Karte.handy?.fluss;
 const cy=C(yaw),sy=S(yaw),sp=S(pitch),cp=C(pitch);
 const gain=tief?1:Math.abs(cy)+Math.abs(sy)*.58;
 const ax=B.fl*W*zoom/gain,az=B.az*H*zoom*(sp/.64)/(tief?1:Math.abs(cy)+Math.abs(sy)*.95),{ux,vz,pk,mx,my}=B;
 let zamp=B.zh*H*hoch*Math.pow(zoom,tief?.8:.65)*cp/.77;
 function pr(x,z,h=0){
  x-=2*gang/N;const u=x*cy*ux-z*.58*sy,v=x*1.35*sy+z*cy*vz,k=1+pk*v;
  return [W*(mx+panX)+u*ax*k,H*(my+panY)+v*az*k-h*zamp*k,v]
 }
 project=(j,i,h)=>pr(2*j/N-1,wz(i),h);
 const line=(arr,col,alpha=1,lw=1,fill=null)=>{
   if(!arr.length)return;
   g.beginPath();for(let i=0;i<arr.length;i++)g.lineTo(arr[i][0],arr[i][1]);
   g.globalAlpha=alpha;if(fill){g.fillStyle=fill;g.closePath();g.fill()}
   if(lw){g.strokeStyle=col;g.lineWidth=lw;g.stroke()}
 };
 function txt(str,x,y,clr,sz=10,align='center',a=1){g.fillStyle=clr;g.font='500 '+sz+'px "JetBrains Mono",Zeichen,monospace';g.textAlign=align;g.textBaseline='middle';g.globalAlpha=a;g.fillText(str,x,y)}
 function dot(x,y,c,alpha=1,d=1){g.globalAlpha=alpha;g.fillStyle=c;g.fillRect(x,y,d,d)}
 function ring(x,y,r,clr,alpha=1,lw=1,ry=r,a=0,b=TAU2){
  g.beginPath();g.ellipse(x,y,r,ry,0,a,b);g.strokeStyle=clr;g.lineWidth=lw;g.globalAlpha=alpha;g.stroke()
 }
 function haze(x,y,r,col,a){
  const glow=g.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,col);glow.addColorStop(1,'transparent');
  g.globalAlpha=a;g.fillStyle=glow;g.fillRect(x-r,y-r,2*r,2*r)
 }
 function rnd(x,z=0){const v=S(x*127.1+z*311.7)*43758.5453;return v-Math.floor(v)}
 function noise(x,z){
  const i=Math.floor(x),k=Math.floor(z),u=x-i,v=z-k,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return (1-b)*(rnd(i,k)*(1-a)+rnd(i+1,k)*a)+b*(rnd(i,k+1)*(1-a)+rnd(i+1,k+1)*a)
 }
 if(!arkan){const shade=g.createLinearGradient(0,0,0,H);
 shade.addColorStop(0,'transparent');shade.addColorStop(.21,F.dunst);shade.addColorStop(.55,dark);shade.addColorStop(1,dark);
 g.fillStyle=shade;g.fillRect(0,0,W,H)}
 Karte.pr=pr;Karte.mass={W,H,D,yaw,pitch,zoom,y0:B.y0,p0:B.p0,mobil:W<760};for(const f of Karte.vorher)f(g,Karte.mass);
 const active=c=>c&&(row<0||row===c.i)&&(col<0||col===c.j)&&!pool;
 const ink=c=>c.elite?gold:mode==='enemy'&&c.visible?red:mode==='danger'&&c.alarm?(c.alarm===2?red:gold):mode==='supply'?(c.p.over?red:F.frei):teams[c.i];
 const glyphs=' .:;=+*!^#%$@';
 const data=vals.map(c=>[c.i+1,two(c.j+1),two(c.visible),Math.round(60*c.hours),c.alarm].join(''));
 let focus=vals.map(c=>{
  const seed=c.i*43+c.j;
  const u=c.j+.5+.37*(rnd(seed+2)-.5),v=c.i+.5+.40*(rnd(seed+3)-.5);
  const a=Math.sqrt(c.val/ceiling);
  return {u,v,a,c,clr:ink(c),data:data[c.i*N+c.j]}
 });
 const present=focus.filter(f=>f.c.visible>0),mast=a=>hand?14+8*a:schmal?12+15*a:clamp((.038+.062*a)*H,13,70);
 for(const f of focus)f.c.m0=[f.u,f.v];
 if(zoom<=1&&!panY&&!gang){const auge=!hand&&expanded&&augeOrt();
    // Leave room for the open eye and for the tallest beacons, on any horizon.
    for(const {u,v,a} of present){
      if(a<.03)continue;
      const base=project(u,v,0),e0=auge?Math.abs(base[0]-auge.x)<auge.r+34?auge.y+10:30:hand?(Karte.handy?.oben||60)+16:schmal?.19*H+64:.225*H+18;
      const maxAmp=(base[1]-e0-mast(a))/(a*(1+.088*base[2]));
      zamp=Math.min(zamp,Math.max((schmal?.07:.112)*H*hoch,maxAmp))
    }
 }
 const skyCodes=focus.map(f=>f.data).join(':');
 let boden=null,nahe=null;
 if(!arkan&&eilig&&Sky.bild?.look===Look.id+W){const[X,Y]=himmelOrt(pr);g.fillStyle=dark;g.fillRect(0,0,W,H);g.drawImage(Sky.bild,Math.round(X-Sky.x),Math.round(Y-Sky.y),W,H)}
 else if(!arkan){
 // Radar and distant ridges
 const mid=W*.5;
 if(!tief)for(let r=1;r<9;r++){
  const radius=(r*.108+.1)*W;
  g.setLineDash(r%2?[2,6]:[14,6,2,6]);
  ring(mid,H*.465,radius,mint,r%2?.17:.12,1,radius*H/W*.43);g.setLineDash([])
 }
 for(let k=0;k<4;k++){
   let edgePoints=[];
   for(let x=-4;x<W+6;x+=4){
    const y=H*(.28+k*.035-.096*noise(x/80,k*3.1)-.045*noise(x/18,k*2.7)-.034*rnd(x,k));
    edgePoints.push([x,y]);if(!fast)txt(skyCodes[(Math.floor(x/4)+k+skyCodes.length)%skyCodes.length],x,y-6,mint,7,'center',.18)
   }
   line([...edgePoints,[W,H],[0,H]],edge,.19+k*.035,.8,dark)
 }
 if(hand){const b=Sky.bild=Sky.bild||document.createElement('canvas');b.width=W;b.height=H;b.look=Look.id+W;b.getContext('2d').drawImage(terrain,0,0,W,H);[Sky.x,Sky.y]=himmelOrt(pr)}
 }
 if(!arkan){
 for(let j=0;j<=N;j++){
   let p=periods[Math.min(j,N-1)],hot=p.over&&!prev();
   const k=project(j,rv(tief?-2.6:-.08),0),m=project(j,rv(tief?8.6:6.32),0);
   if(tief&&hot&&j<N){const a=project(j+1,rv(-2.6),0),b=project(j+1,rv(8.6),0);line([k,m,b,a],red,.20,0,red)}
   g.setLineDash([3,5]);line([k,m],hot?red:mint,hot?.63:.26,.8);g.setLineDash([]);
   if(!hand&&j<N&&(!mobile||j%2===0)){
    const x=project(j+.5,rv(.03),0);
    const code=kopf(p.a);
    txt(code,x[0],x[1]-7,hot?red:mint,compact?8:10,'center',.8)
   }
 }
 // Heights interpolated on the plane, amplitude zero on empty sectors.
 const detail=fast?6:mobile?10:14,ud=fast?7:mobile?10:Math.min(24,Math.ceil(W/(N*4.5)));
 const be=hand&&Karte.handy?.be||null,contour=[],reihe=(a,b,d)=>Array.from({length:Math.floor((b-a)/d+1e-6)+1},(_,k)=>a+k*d);
 /* From far to near: usually the areas, with time running into the depth the periods */
 const fein=tief?clamp(Math.round(H*.70*zoom/N/(eilig&&Karte.grob?17:fast?10:5.5)),eilig&&Karte.grob?2:3,fast?12:40):detail,aussen=tief?reihe(N+3,-1,-1/fein):reihe(rv(-.48),rv(6.9),1/fein/eng),innen=tief?reihe(rv(-2.3),rv(8.3),1/(eilig&&Karte.grob?3:fast?4:8)/eng):reihe(-2.3,N+2.349,1/ud);
 /* Heights stay the same while only the camera moves */
 const nk=[RR,aussen.length,innen.length,N,ceiling,mode,tief].join();if(netz.v!==vals||netz.k!==nk)netz={v:vals,k:nk,L:[],voll:false};netz.n=0;
 for(const a0 of aussen){
   const pointsZ=[];
   for(const b0 of innen){
    const x=tief?a0:b0,z=tief?b0:a0,n0=netz.n++;let h=0,owner=null,relief,f;
    if(netz.voll){const t=netz.L,q=n0*4;h=t[q];relief=t[q+1];f=t[q+2];owner=focus[t[q+3]]||null}else{let distance=1e5,wer=-1;
    const i0=Math.floor(z),j0=Math.floor(x);
    for(let i=Math.max(0,i0-1);i<=Math.min(RR-1,i0+1);i++)for(let j=Math.max(0,j0-1);j<=Math.min(N-1,j0+1);j++){
      const m=focus[i*N+j];if(!m.a)continue;
      const dx=x-m.u,dz=z-m.v,ds=dx*dx+dz*dz;
      const w=m.a*Math.exp(-2.51*ds);
      if(w>h){h=w;owner=m;distance=ds;wer=i*N+j}
    }
    const a=clamp(Math.sqrt(distance)*3.2,0,1);
    f=.55*noise(4*x,3.8*z)+.27*noise(x*11,z*12)+.18*noise(x*27,z*26);
    const texture=(f-.45)*.13+.075*noise(x*1.3,z*1.8);
    relief=h*(1+a*(f-.62)*1.12)+a*texture;
    netz.L.push(h,relief,f,wer)}
    const weich=be&&owner?be.n[owner.c.i*N+owner.c.j]*be.s:0,p=project(x,z,relief*(1-.75*weich*(.55+.9*f))),strength=Math.min(1,h*2.1);
    if(be){const u=(p[0]-W*mx)/W*1.6,w0=be.A*S(Math.hypot(u,(1.4-p[2])*.8)*6.5-be.w)*(1+1.8*relief);p[0]+=w0*.35;p[1]+=w0}
    const far=!owner||h<.028,hot=!far&&active(owner.c),glow=far?mint:hand&&owner.c.p.over&&!prev()||weich>.02&&f>Math.min(.8,1.02-weich)?red:owner.clr;
    pointsZ.push({p,h,strength,glow,hot,far,owner,relief,x,z})
   }
   contour.push(pointsZ)
 }
 netz.voll=true;
 for(let k=0;k<contour.length;k++){
  const pts=contour[k],q=pts.map(e=>e.p),last=q[q.length-1];
  /* The curtain hides what lies behind. On the phone it ends at the foot of the row, that is a tenth of the area. */
  if(hand){const fuss=[];for(let n=pts.length-1;n>=0;n-=n>3?3:Math.max(1,n))fuss.push(project(pts[n].x,pts[n].z,-.03));line([...q,...fuss],null,1,0,dark)}
  else line([...q,[last[0],H+500],[q[0][0],H+500]],null,1,0,dark);
  if(!eilig)line(q,edge,.24+.19*(k%5===0),.7);
  if(eilig){/* In motion: one stroke per row and color */const E=new Map();let v=null;for(let n=0;n<pts.length;n++){const e=pts[n],c=e.glow+(e.far?0:e.hot?2:1);if(v&&(e.p[0]>-20||v.p[0]>-20)&&(e.p[0]<W+20||v.p[0]<W+20)){let w=E.get(c);if(!w)E.set(c,w={g:e.glow,a:e.far?.21:e.hot?.82:.2,l:[]});w.l.push(v.p,e.p);if(k&&!e.far&&n%2===0)w.l.push(contour[k-1][n].p,e.p)}v=e}
   g.lineWidth=.9;for(const w of E.values()){g.beginPath();for(let i=0;i<w.l.length;i+=2){g.moveTo(w.l[i][0],w.l[i][1]);g.lineTo(w.l[i+1][0],w.l[i+1][1])}g.strokeStyle=w.g;g.globalAlpha=w.a;g.stroke()}continue}
  let group=[],before='',intensity=0;
  function flush(){if(group.length>1)line(group,before,intensity,k%4===0?1.15:.8)}
  for(let n=0;n<pts.length;n++){
   const {p,h,strength,glow,hot,far,owner,relief,x,z}=pts[n];
   if(before!==glow||n%7===0){
    flush();group=[p];before=glow;intensity=far?.21:hot?.49+.50*strength:.12;
   }
   group.push(p);
   if(p[0]<-20||p[0]>W+20||p[1]<0||p[1]>H+10)continue;
   const r=rnd(n,k),alpha=(far?.26:hot?.74+.26*strength:.12);
   if(k%2===0||r<.53)dot(p[0],p[1],glow,alpha*(.36+.63*r),hot&&r>.84?2:1.15);
   if(k&&n%3===0&&(!far||n%9===0))line([contour[k-1][n].p,p],glow,alpha*.6,.65);
   if(hot&&strength>.18&&!fast&&r>.82)dot(p[0],p[1]-4,glow,.48,1.9);
   if(!fast&&n>0&&n%2===0&&k%2===0&&r<(far?.51:.94)){
    const str=r<.4&&owner&&!far?owner.data[(k+n)%owner.data.length]:far&&r<.28?skyCodes[(k*n+21)%skyCodes.length]:glyphs[Math.floor(clamp((.17+r*.33+relief*.6)*glyphs.length,0,glyphs.length-1))];
    txt(str,p[0],p[1]-4,r>.79&&hot?glacier:glow,mobile?7:8+(r>.8?1:0),'center',alpha*(.7+.3*r))
   }
  }
  flush()
 }
 }else{
  lichtfeld.mass(W,H,D);boden=baueWelt(focus,F,mobile);nahe=eilig&&Karte.handy.be&&Tiefe.s===4&&Tiefe.key===boden.key+yaw+zoom?Tiefe:tiefe(boden,pr,eilig);Tiefe.key=boden.key+yaw+zoom;
  if(!eilig||!Sky.u){himmel(lichtfeld,pr,F,platz('chronik'),schmal);if(hand)merkeHimmel(pr)}else himmelAusKopie(pr);gelaende(boden,cy,sy,ax,az,zamp,fast)
 }
 // Footprints and chronological routes within one sector.
 points=[];locations=[];routes=[];columns=[];flat=[];ghost=[];
 for(const m of focus){
   const {u,v,a,c}=m,{i,j}=c,p=project(u,v,a*(hand&&zamp<0?0:1));
   points.push({p,i,j,cell:c});flat.push(p);
   if(!c.visible||!active(c))continue;
   const bad=!prev()&&(c.enemy.length&&mode!=='danger'||c.alarm===2),warn=c.alarm===1,nemesis=!!c.enemy.length&&!prev()&&mode!=='danger';
   const clr=bad?red:c.elite||warn?gold:m.clr;
   const selected=col===j&&(row<0||row===i)||row===i&&col<0;
   const tall=mast(a);
   const pin=[p[0],p[1]-tall];
   locations.push({pin,p,i,j,clr,amt:a,cell:c,selected,bad,warn,nemesis,m});points.push({p:pin,i,j,cell:c,pin:true});
 }
 function pathOf(x,y,t,k){return [x[0]*(1-t)+y[0]*t,x[1]*(1-t)+y[1]*t-4*t*(1-t)*k]}
 for(let i=0;i<RR;i++){if(hand&&i!==row)continue;
   const chain=locations.filter(m=>m.i===i);
   for(let k=1;k<chain.length;k++){
    const a=chain[k-1],b=chain[k],r=a.p,u=b.p;
    const up=Math.min(.21*H,Math.abs(u[0]-r[0])*.29+5);
    const path=Array.from({length:51},(_,j)=>pathOf(r,u,j/50,up));
    if(arkan)bogen(path,teams[i]);else{line(path,teams[i],.18,3);
    g.setLineDash([3,4]);line(path,teams[i],.82,1);g.setLineDash([])}
    routes.push({path,clr:teams[i]});
   }
 }
 const sorted=locations.slice().sort((a,b)=>a.p[2]-b.p[2]),verboten=sperren();
 {/* Second layer: anchoring of the structure points */
  const hoehe=arkan?boden.hoehe:(x,z)=>{let h=0;for(let i=Math.max(0,Math.floor(z)-1);i<=Math.min(RR-1,Math.floor(z)+1);i++)for(let j=Math.max(0,Math.floor(x)-1);j<=Math.min(N-1,Math.floor(x)+1);j++){const m=focus[i*N+j];if(m.a){const dx=x-m.u,dz=z-m.v;h=Math.max(h,m.a*Math.exp(-2.51*(dx*dx+dz*dz)))}}return h};
  /* Without a depth buffer: beam to the camera, hidden is what has nearer terrain higher in the picture */
  const ru=.58*sy*N/2/3*eng,strahl=(x,z,h,X,Y)=>{for(let s=.35;s<2.6;s+=.28){const q=project(x+ru*s*3/cy/3*1,z+s,hoehe(x+ru*s/cy,z+s));if(z+s<rv(6.6)&&q[1]<Y-3&&hoehe(x+ru*s/cy,z+s)>.03)return false}return true};
  ankerPunkte=anker(F,hoehe,arkan?(x,z,h,X,Y,v)=>frei(X,Y,v,.06):strahl);
  for(const id in ankerPunkte)for(const[x,y,r,c,a,zu]of ankerPunkte[id]){if(zu)continue;if(arkan){const q=rgb(c);lichtfeld.p(x,y,r,q[0],q[1],q[2],a)}else{g.globalAlpha=a*.72;g.fillStyle=c;g.fillRect(x-r,y-r,r*2,r*2)}}
  g.globalAlpha=1}
 if(hand&&Karte.handy){Karte.handy.licht(arkan?lichtfeld:null,g);if(arkan)lichtfeld.in(g);g.setTransform(D,0,0,D,0,0);Karte.handy.male(g)}
 else if(arkan){for(const m of sorted)sockel(m,mobile,pr);lichtfeld.in(g);g.setTransform(D,0,0,D,0,0);for(const m of sorted)gipfel(m,mobile,F)}
 else for(const m of sorted){
   const {pin,p,i,j,clr,amt,cell,selected,bad,warn,nemesis}=m;
   const x=p[0],y=p[1],r=(mobile?6:9)+(mobile?9:17)*amt,sz=(mobile?3.5:4.7)+amt*2+(selected?2:0);
   haze(x,y,r*2.4,clr,.21);
   for(const f of [.64,1,1.34]){
    if(f===1.34)g.setLineDash([2,4]);
    ring(x,y,r*f,clr,f===1?.96:.63,f===1?1.2:.69,r*f*.39);
    g.setLineDash([]);
   }
   for(let l=0;l<Math.min(cell.visible,10);l++){
    const deg=l*2.4+i*1.8,xx=x+C(deg)*r*.9,yy=y+S(deg)*r*.36;
    const zed=Math.min((y-pin[1])*.76,5+amt*16+6*rnd(i,j+l));
    line([[xx-1.6,yy],[xx-1.6,yy-zed*.7],[xx,yy-zed],[xx+1.6,yy-zed*.7],[xx+1.6,yy]],clr,.89,.86,dark);
    dot(xx-.5,yy-zed,glacier,.95,1.7)
   }
   // Pulsing masts. One signal per field with steps.
   line([p,pin],clr,.19,5);line([p,pin],clr,.97,1.15);
   for(let j=1;j<5;j++)line([[x-2,pin[1]+(y-pin[1])*j*.20],[x+2,pin[1]+(y-pin[1])*j*.20]],clr,.86,.75);
   const shape=cell.elite?10:nemesis?4:bad||warn?3:4;
   const vs=Array.from({length:shape},(_,k)=>{
    const a=TAU2*k/shape-PI/2,r=sz*(cell.elite&&k%2?.44:1);
    return [pin[0]+C(a)*r,pin[1]+S(a)*r]
   });
   g.shadowColor=clr;g.shadowBlur=8;line(vs,clr,1,1.3,bad||cell.elite?clr:dark);g.shadowBlur=0;
   if(!bad&&!warn&&!nemesis&&!cell.elite&&P.bereich(areas[i])?.zeichen){g.globalAlpha=1;g.fillStyle=dark;g.beginPath();g.arc(...pin,sz+5,0,TAU2);g.fill();P.bmale(g,areas[i],...pin,sz+1.5,clr,glacier,1.2)}
   else dot(x-1,pin[1]-1,bad?dark:glacier,1,2);
   if(nemesis||cell.elite||selected)for(const side of [-1,1])line([[x+side*(sz+1),pin[1]-sz-2],[x+side*(sz+4),pin[1]],[x+side*(sz+1),pin[1]+sz+2]],clr,.99,1.35)
 }
 if(!hand){const labels=[],belegt=(x,y,w,h)=>verboten.some(q=>Math.abs(q[0]-x)<(q[2]+w)/2+3&&Math.abs(q[1]-y)<(q[3]+h)/2);
 for(const v of locations.slice().sort((a,b)=>Number(b.selected)-Number(a.selected)||b.amt-a.amt)){
   const {pin,cell,clr,m,selected}=v,x=pin[0],y=pin[1]-18;
   const large=!compact||selected;
   const s=mode==='enemy'?cell.val+'P':mode==='danger'?two(cell.visible)+'!':prev()?nums(cell.val)+'×':cell.val?nums(cell.val)+'h':'?';
   const name=two(cell.i+1)+'.'+two(cell.j+1),tag=large?name+' / '+s:s;
   const width=large?tag.length*(arkan?6.75:6.4)+12:Math.max(28,s.length*6+5),height=large?16:13;
   if(labels.length>=(mobile?7:compact?13:24)||y<9||schmal&&y<.19*H+58||x<4||x>W-4)continue;
   const ox=clamp(x,width/2+3,W-width/2-3);
   let pos=null;
   for(const dx of [0,width*.62,-width*.62]){
    const xx=ox+dx;
    if(xx<width/2||xx>W-width/2||belegt(xx,y,width,height)||labels.some(a=>Math.abs(a[0]-xx)<(width+a[2])/2+3&&Math.abs(a[1]-y)<height+3)||locations.some(q=>q!==v&&Math.abs(q.pin[0]-xx)<width*.5+3&&Math.abs(q.pin[1]-y)<height*.5+4))continue;
    pos=xx;break
   }
   if(!pos)continue;
   if(arkan){schild(pin,pos,y,width,height,name,s,large,clr,F);labels.push([pos,y,width]);points.push({p:[pos,y],i:cell.i,j:cell.j,cell,pin:true,rect:[width,height]});continue}
   line([pin,[pos,y]],clr,.84,.8);
   g.fillStyle=dark;g.globalAlpha=.91;g.fillRect(pos-width/2,y-height/2,width,height);
   for(const a of [-1,1])line([[pos+a*(width/2-3),y-6],[pos+a*width/2,y-6],[pos+a*width/2,y+5]],clr,.95,1.15);
   txt(tag,pos,y,clr,large?10:9);labels.push([pos,y,width]);points.push({p:[pos,y],i:cell.i,j:cell.j,cell,pin:true,rect:[width,height]})
 }
  // Free corridors hold coded position reports of the neighboring peaks.
 if(!fast){
  const blocks=[],cards=locations.slice().sort((a,b)=>Number(b.selected)-Number(a.selected)||b.amt-a.amt);
  for(const entry of cards){
   if(blocks.length>=(arkan?mobile?0:compact?3:7:mobile?3:compact?5:10))break;
   const {cell:c,p,pin,clr,m}=entry;
   const w=mobile?49:83,h=mobile?26:44;
   const dir=p[0]>.62*W?-1:1;
   let place;
   for(let dx of [dir,-dir,dir*1.7,-dir*1.7]){
    for(let dy of [22,60,-25,-72,94]){
     const x=p[0]+dx*w*.92,y=p[1]+dy;
     if(y<(schmal?.19*H+62:.27*H)||y>H-h*.6-5-(mode==='supply'?50:0)||x<w*.6||x>W-w*.6||belegt(x,y,w,h))continue;
     if(blocks.some(q=>Math.abs(q.x-x)<w+12&&Math.abs(q.y-y)<h+13)||labels.some(a=>Math.abs(a[0]-x)<(w+a[2])/2+7&&Math.abs(a[1]-y)<h*.5+14))continue;
     if(locations.some(a=>Math.abs(a.p[0]-x)<w*.5+13&&a.pin[1]<y+h*.5+7&&a.p[1]>y-h*.5-11))continue;
     place={x,y};break
    }
    if(place)break
   }
   if(!place)continue;blocks.push(place);
   const {x,y}=place,xx=x-w/2,yy=y-h/2,side=x>p[0]?xx:xx+w;
   if(arkan){tafelchen(p,side,x,y,w,h,c,m,clr,F);points.push({p:[x,y],i:c.i,j:c.j,cell:c,pin:true,rect:[w,h]});continue}
   line([p,[(side+p[0])*.5,y],[side,y]],m.clr,.67,.85);
   dot(side-2,y-2,m.clr,.98,4);
   g.globalAlpha=.83;g.fillStyle=dark;g.fillRect(xx,yy,w,h);
   const low=two(c.i+1)+'.'+two(c.j+1),amt=two(c.visible),minutes=Math.round(c.hours*60);
   if(mobile){
    txt(low,x,yy+7,m.clr,9);txt(c.data||m.data,x,yy+18,m.clr,8,'center',.94)
   }else{
    txt(low+' / '+amt,xx+5,yy+8,m.clr,11,'left');
    txt(prev()?two(c.info.m)+'m '+nums(c.info.rate)+'x':two(minutes)+'m '+(c.alarm?'!!'+c.alarm:'//00'),xx+5,yy+20,clr,10,'left',.96);
    const bits=Math.round(c.visible).toString(2).padStart(8,'0')+(prev()?c.info.m:minutes).toString(2).padStart(10,'0');
    for(let i=0;i<bits.length;i++){
     const x0=xx+5+i*72/bits.length;
     line([[x0,yy+30],[x0,yy+38]],m.clr,bits[i]==='0'?.36:.92,bits[i]==='0'?1:54/bits.length)
    }
   }
   line([[xx,yy+7],[xx,yy],[xx+12,yy]],m.clr,.8,.9);
   line([[xx+w-12,yy+h],[xx+w,yy+h],[xx+w,yy+h-7]],m.clr,.8,.9);
   points.push({p:[x,y],i:c.i,j:c.j,cell:c,pin:true,rect:[w,h]})
  }
 }

 }
  // Capacity of all areas. Each base stands for one of the periods.
 if(mode==='supply'&&!hand){
   /* Between the structure points on the sides */
   const rand=schmal?0:104,bw=(W-2*rand)/N;
   g.fillStyle=dark;g.globalAlpha=.9;g.fillRect(rand,H-53,W-2*rand,53);
   for(const q of periods){
    const x=rand+(q.j+.5)*bw,need=q.load,net=q.budget-need,clr=q.over?red:F.frei;
    const ratio=clamp(need/Math.max(.001,q.budget),0,1);
    txt((net<0?'':'+')+nums(net),x,H-35,clr,mobile?8:11);
    for(let b=0;b<10;b++)dot(x+(b-5)*bw*.081,H-22,clr,b<ratio*10?.95:.23,Math.max(1.7,bw*.061));
    line([[x-.4*bw,H-8],[x+.4*bw,H-8]],clr,.8,1);
    points.push({p:[x,H-24],i:-1,j:q.j,cell:{i:-1,j:q.j,p:q,hours:q.load,visible:sum(cells,r=>r[q.j].visible)},rect:[bw,50]})
   }
 }
 if(arkan&&!present.length&&!fast)leer(F,mode==='elite'?gold:mode==='enemy'?red:mint,boden);
 else if(!present.length&&!fast){
  const px=W/2,py=H*.492,s=clamp(Math.min(W*.25,H*.207),55,156);
  const c=mode==='elite'?gold:mode==='enemy'?red:mint;
  const cut=(x,y)=>[px+x*s,py+y*s];
  g.globalAlpha=.91;g.fillStyle=dark;g.beginPath();g.arc(px,py,s*1.03,0,TAU2);g.fill();
  for(let k=0;k<96;k++){
   let a=TAU2*k/96;
   line([cut(C(a)*.95,S(a)*.95),cut(C(a)*(k%6?1:1.13),S(a)*(k%6?1:1.13))],c,k%6?.61:1,1);
   if(k%2===0)ring(px,py,s*.84,c,.78,1,s*.84,a,a+.075)
  }
  ring(px,py,s*.91,c,.67,1);
  const shape=mode==='elite'?5:mode==='enemy'?4:mode==='danger'?3:6;
  for(let i=0;i<shape;i++){
    let u=i*TAU2/shape-PI/2,b=u+PI/shape;
    line([cut(0,0),cut(C(u)*.72,S(u)*.72),cut(C(b)*.36,S(b)*.36),cut(C(u+TAU2/shape)*.72,S(u+TAU2/shape)*.72),cut(0,0)],c,.86,.97);
    const m=cut(.8*C(u),.8*S(u));txt('0',m[0],m[1],c,10)
  }
  haze(px,py,s,c,.18);
  for(const sign of [-1,1])for(let x=0;x<Math.min(30,Math.floor((W/2-s*1.1)/7));x++){
   for(let j=0;j<16;j++){
    const v=j/16,t=x/27;
    if(v>.55+.32*S(t*4.5))continue;
    ghost.push([px+sign*(s*1.07+x*7)-3,py+s*(-.25+v-t*.67),10,c,v+t])
   }
  }
  const cap=mode==='elite'?'EL':mode==='enemy'?'NM':mode==='danger'?'AL':mode==='supply'?'RS':'FR';
  g.globalAlpha=.95;g.fillStyle=dark;g.fillRect(px-47,py-11,94,22);
  txt(B.hand?'No steps here':cap+' / '+(briefing[mode]||'00'),px,py,c,B.hand?12:14)
 }

 const pick=points.find(p=>p.i===row&&p.j===col);
 if(pick&&!hand){
  const [x,y]=pick.p;
  for(let k=0;k<4;k++){const a=k*PI/2+.24;ring(x,y,17,glacier,.97,1.6,17,a,a+.95)}
 }
 for(let j=0;j<=N;j++){
  const p=project(j,rv(6.02),0);
  if(hand)break;if(arkan){if(j<N)vorn(j,mobile,compact,F);continue}
  if(p[1]<H-15&&p[0]>10&&p[0]<W-10&&j<N&&!mobile)txt('['+two(j+1)+']',p[0],p[1],periods[j].over?red:mint,10,'center',.78)
 }
 // Edge codes from the real cell values.
 if(!arkan&&!hand)for(const side of [0,1]){
  const off=side?W-6:6;
  for(let k=0;k<H/6;k++){
   const y=k*6,hot=k%10===0;
   line([[off,y],[off+(side?-1:1)*(hot?11:3),y]],mint,hot?.92:.5,1);
   if(hot&&k&&y<H-37&&!compact)txt(skyCodes.slice(k,k+4),off+(side?-15:15),y,mint,9,side?'right':'left',.56)
  }
 }
 for(let n=0;n<W/11;n++){
  const x=n*11+4,k=Math.floor(rnd(n,90)*skyCodes.length),y=H*(.16+rnd(n,2)*.49);
  if(n%3===0)columns.push({x,y,v:rnd(n,9),code:skyCodes.slice(k,k+9)});
 }
 if(!hand)text('az',Math.round(yaw*180/PI)+'° / '+Math.round(pitch*180/PI)+'°');
 if((arkan||Look.id==='nacht')&&!eilig)maske();Karte.dauer=performance.now()-uhr;schriftDa=document.fonts.check('500 11px "JetBrains Mono"');screen=true;Karte.fertig=true;if(!eilig)for(const f of Karte.nachher)f(Karte.mass);paint(performance.now())
}
function paint(ms){
 if(!screen)return;
 cx.setTransform(D,0,0,D,0,0);cx.globalAlpha=1;if(!direkt){cx.clearRect(0,0,W,H);cx.drawImage(terrain,0,0,W,H)}
 const fixed=document.documentElement.dataset.mv!=='an'||Look.spar;if(fixed)ms=2300;
 const t=ms*.001,arkan=Look.id==='arkan';
 const eilig=B.hand&&!!Karte.handy?.fluss;if((arkan||Look.id==='nacht')&&!eilig)regen(cx);
 {const o=platz('chronik');if(W<760&&!B.hand)o.y+=14;const ng=B.hand&&Karte.handy?.neig;if(ng){o.x-=ng.x*9;o.y-=ng.y*5}anomalie(cx,o,t,Look.f,arkan?1:.62,eilig)}cx.globalAlpha=1;
 for(const r of routes){
  const k=Math.floor(((t*.24+r.path[0][0]*.013)%1+1)%1*50);
  for(let n=0;n<4;n++){
    const [x,y]=r.path[(k+51-n)%51]||r.path[0];
    cx.fillStyle=n===0?Look.f.puls:r.clr;cx.globalAlpha=.9-n*.21;if(arkan){cx.beginPath();cx.arc(x,y,1.5-n*.2,0,TAU2);cx.fill()}else cx.fillRect(x-1,y-1,2.4,2.4)
  }
 }
 if(!eilig)cx.font='9px "JetBrains Mono",Zeichen, monospace';
 if(!eilig)for(const c of columns){
  const y=c.y-(t*(6+c.v*10)+120*c.v)%100;
  if(arkan){/* Arcane rain: each digit is a dot size */if(W<760)continue;for(let k=0;k<c.code.length;k++){const r=.5+.13*(+c.code[k]||0);cx.globalAlpha=.34*(1-k/9);cx.fillStyle=Look.f.regen;cx.fillRect(c.x-r,y+k*7-r,2*r,2*r)}continue}
  for(let k=0;k<c.code.length;k++){
   cx.globalAlpha=.28*(1-k/9);cx.fillStyle=Look.f.regen;cx.fillText(c.code[k],c.x,y+k*10)
  }
 }
 for(const m of eilig?[]:B.hand&&Karte.handy?Karte.handy.puls:locations){
   const [x,y]=m.p;cx.strokeStyle=m.clr;cx.lineWidth=1;
   const p=(ms/2800+m.i*.09+m.j*.16)%1;
   if(m.selected||m.cell.alarm||m.cell.elite||m.cell.enemy.length){
     cx.beginPath();cx.ellipse(x,y,7+34*p,4+12*p,0,0,TAU2);cx.globalAlpha=.85*(1-p);if(arkan){cx.lineCap='round';cx.lineWidth=1.5;cx.setLineDash([.1,4])}cx.stroke();cx.setLineDash([]);cx.lineCap='butt'
   }
 }
 if(ghost.length){
   const f=fixed?.4:(ms/5600)%1;
   for(const [x,y,s,clr,i] of ghost){
    const l=1-Math.min(1,Math.abs((i+f)%1-.5)*8);
    cx.fillStyle=clr;cx.font=s+'px "JetBrains Mono",Zeichen,monospace';cx.globalAlpha=.35+l*.65;
    cx.fillText(l>.62?'#':l>.25?'x':'+',x,y)
   }
 }
{/* Pointing at a structure point: terrain back, figure to the front */const an=gezeigt&&gezeigt!=='visier'&&ankerPunkte[gezeigt]?.length;if(an)zeigt=gezeigt;hebung=clamp(hebung+(fixed?1:.28)*(an?1:-1),0,1);const L=ankerPunkte[zeigt];
  if(hebung&&L){cx.globalAlpha=.66*hebung;cx.fillStyle=Look.f.dunkel;cx.fillRect(0,0,W,H);for(const[x,y,r,c,a,zu]of L){cx.globalAlpha=Math.min(1,(.35+a)*(zu?.42:1))*hebung;cx.fillStyle=c;cx.beginPath();cx.arc(x,y,r+.35,0,TAU2);cx.fill()}if(zeigt==='chronik')anomalie(cx,platz('chronik'),t,Look.f,hebung)}}
 if(!fixed)Visier.licht(cx,t);
 if(highlight&&!B.hand){
  const [x,y]=flat[highlight.i*N+highlight.j]||[-30,-30];
  cx.beginPath();cx.arc(x,y,15,0,TAU2);cx.strokeStyle=Look.f.kreuz;cx.globalAlpha=.93;cx.stroke();
  cx.beginPath();cx.moveTo(x,0);cx.lineTo(x,H);cx.moveTo(0,y);cx.lineTo(W,y);
  cx.globalAlpha=.33;cx.stroke()
 }
 for(const f of Karte.bilder){cx.globalAlpha=1;f(cx,Karte.mass,t)}
 cx.globalAlpha=1
}
let at=0;
function flow(ms){pulse=null;if(!live||linseOffen()||field.hidden||document.hidden||Look.spar||document.documentElement.dataset.mv!=='an')return;
 const r=canvas.getBoundingClientRect(),da=r.bottom>0&&r.top<innerHeight;if(da&&Math.abs(ms-at)>=60){at=ms;paint(ms)}pulse=Look.spaeter(flow,da?80:240)}
function startMotion(){Look.halt(pulse);pulse=Look.spaeter(flow,0)}
function findPoint(e){
 const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 let best=null,dd=Infinity;
 for(const v of points){let d=Math.hypot(x-v.p[0],y-v.p[1]);if(v.rect&&Math.abs(x-v.p[0])<v.rect[0]/2&&Math.abs(y-v.p[1])<v.rect[1]/2)return v;if(v.pin)d*=.78;else if(!v.cell.visible)d+=13;if(d<dd){best=v;dd=d}}
 return dd<Math.max(21,Math.min(W/N*.75,55))?best:null
}
/* On the phone js/map-phone.js handles the fingers */
const fremd=()=>B.hand&&!!Karte.handy;
canvas.addEventListener('pointerdown',e=>{if(fremd()||e.button!==0||drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,pan:e.shiftKey,px:panX,py:panY,move:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(fremd())return;
 if(drag&&drag.id===e.pointerId){
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>6)drag.move=true;
  if(drag.move&&drag.pan){panX=clamp(drag.px+dx/W,-.45,.45);panY=clamp(drag.py+dy/H,-.45,.45);redraw()}else if(drag.move){yaw=clamp(drag.yaw+dx*.004,-1.15,1.15);pitch=clamp(drag.pitch+dy*.004,.29,1.23);redraw()}
  el('beacon').hidden=true;return
 }
 const p=findPoint(e),b=el('beacon');highlight=p&&p.i>=0?p.cell:null;if(screen&&document.documentElement.dataset.mv!=='an')paint(performance.now());b.hidden=!p||e.pointerType==='touch';
 if(!b.hidden){b.textContent=(p.i<0?'Σ':P.AREA[areas[p.i]])+' / '+date(p.cell.p.a)+' · '+p.cell.visible+' / '+(prev()?nums(p.cell.val)+'×':mode==='enemy'?p.cell.val+' P':mode==='danger'?p.cell.risks.length+' !':hours(p.cell.hours));
 b.style.left=clamp(e.offsetX+12,3,Math.max(3,W-248))+'px';b.style.top=clamp(e.offsetY-41,2,H-46)+'px'}
});
canvas.addEventListener('pointerleave',()=>{el('beacon').hidden=true;highlight=null;if(screen)paint(performance.now())});
canvas.addEventListener('pointercancel',()=>{drag=null;redraw()});
canvas.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const p=findPoint(e);if(!drag.move)select(p?p.i:-1,p?p.j:-1);drag=null;highlight=null;redraw();el('beacon').hidden=true});
canvas.addEventListener('keydown',e=>{
 if(!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Escape'].includes(e.key))return;e.preventDefault();e.stopPropagation();
 if(e.key==='Escape'){if(showPanel||col>=0||row>=0)closePanel();else if(expanded)el('expandZ').click();return}
 select(clamp(row<0?0:row+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0),0,RR-1),clamp(col<0?0:col+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0),0,N-1))
});

function vector(){
 const root=el('vector'),active=document.activeElement?.dataset.axis;
 root.replaceChildren();root.style.setProperty('--cols',N);
 const fmt=(n,d=1)=>Number.isInteger(n)?two(n):P.fN(n,d);
 function push(name,desc,fn,cls,code,tone,pressed=false){
   const b=btn(name,desc);b.className=cls;b.dataset.axis=code;b.onclick=fn;
   if(tone)b.style.setProperty('--tone',tone);
   b.setAttribute('aria-pressed',String(pressed));root.append(b);return b
 }
 function axis(j){select(row,col===j?-1:j)}
 push('Σ / Δ','Overall view',()=>select(-1,-1),'headZ','home');
 for(const p of periods){
  const label=kopf(p.a);
  push(label,date(p.a)+' – '+date(p.b),()=>axis(p.j),'headZ'+(p.over?' redZ':''),'a'+p.j,'',col===p.j);
 }
 /* The six the planner starts with have a letter of the sign font. An own area and a chosen symbol are drawn. */
 for(let i=0;i<RR;i++){
  const name=P.AREA[areas[i]],gl=P.bereich(areas[i])?.zeichen?'':{beruf:'△',studium:'▽',sicht:'◇',geld:'⊕',projekt:'◈',leben:'Ψ'}[areas[i]]||'',
   kopf=push((gl?gl+' ':'')+two(i+1),name,()=>select(row===i?-1:i,-1),'indexZ','r'+i,teams[i],row===i);
  if(!gl){const s=document.createElement('span');s.className='bz-tz';P.set(s,P.bzeichen(areas[i],18));kopf.prepend(s)}
  for(const c of cells[i]){
   const j=c.j,scaled=Math.sqrt(c.val/ceiling);
   const v=prev()?nums(c.info.rate)+'×':mode==='danger'?two(c.visible):mode==='enemy'?two(c.val):c.hours?fmt(c.hours,2):'?';
   const sym=c.elite?'✧':(c.enemy.length&&!prev()&&mode!=='danger')?'⟐':c.alarm===2?'!':c.alarm===1?'^':'+';
   const title=name+' · '+date(c.p.a)+' – '+date(c.p.b)+' · '+P.pl(c.visible,'step','steps')+(c.visible?' / '+v+(['front','supply'].includes(mode)?' h':''):'');
   const b=push(c.visible?v:'· ',title,()=>select(i,j),'valZ'+(c.visible?'':' voidZ')+(row===i||col===j?' litZ':''),'p'+i+'-'+j,teams[i],row===i&&col===j);
   b.style.setProperty('--power',Math.round(scaled*35+4)+'%');
   if(c.visible){
    const tag=document.createElement('span');tag.textContent=sym;
    tag.style.color=c.elite||c.alarm===1?Look.f.gold:c.alarm===2||c.enemy.length&&!prev()?Look.f.rot:teams[i];
    b.prepend(tag);if(v.length>5)b.classList.add('longZ')
   }
   b.onpointerenter=()=>{highlight=c};b.onpointerleave=()=>{highlight=null};
  }
 }
 if(!prev()){
  push('▤ / h','Reserve in hours',()=>{mode='supply';reboot()},'indexZ','res',Look.f.frei);
  for(const p of periods){
   const budget=p.budget-p.load;
   push(p.b<now?'—':(budget>=0?'+':'')+nums(budget),date(p.a)+' / '+hours(budget)+' reserve',()=>{if(mode!=='supply'){mode='supply';load()}select(-1,p.j)},'budgetZ','b'+p.j,budget<0?Look.f.rot:Look.f.frei,col===p.j)
  }
 }
 if(active)root.querySelector('[data-axis="'+active+'"]')?.focus({preventScroll:true});
 highlight=null
}

const bind=(id,fn)=>el(id).addEventListener('click',fn);
function reboot(){
 if(zone.classList.contains('oculus')){zone.classList.remove('oculus');el('orbit').setAttribute('aria-pressed','false')}
 offset=0;col=-1;pool=false;showPanel=false;load()}
function jump(){zone.scrollIntoView({block:'start'});canvas.focus({preventScroll:true})}
function keyboard(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();e.currentTarget.click()}}
/* The areas can change at any time: listeners hang on each sector once and look up its row when they are needed */
const verbunden=new WeakSet();
function felder(){el('teams').replaceChildren();all('.sector').forEach((a,i)=>{
 if(!verbunden.has(a)){verbunden.add(a);a.addEventListener('keydown',keyboard);a.addEventListener('click',()=>{const n=areas.indexOf(a.dataset.sector);if(n>=0)select(row===n?-1:n,-1)})}
 const b=btn(two(i+1),P.AREA[areas[i]]);b.style.setProperty('--tone','var(--'+areas[i]+')');b.onclick=()=>select(row===i?-1:i,-1);el('teams').append(b)
})}
felder();
/* Other areas or another order: the chosen row stays with its area, an area that is gone leaves the selection empty */
P.hook('bereiche-neu','',()=>{const w=areas[row];areas.splice(0,areas.length,...P.BEREICHE);reihen();row=w===undefined?-1:areas.indexOf(w);Welt.key='';highlight=null;felder();if(vals.length)load()});
bind('orbit',()=>{const v=zone.classList.toggle('oculus');el('orbit').setAttribute('aria-pressed',String(v));if(v)closePanel()});
bind('openZ',()=>{showPanel=!showPanel;sync();if(showPanel)reveal()});
el('focusZ').onclick=()=>el('openZ').click();
document.addEventListener('keydown',e=>{if(field.hidden||e.key!=='Escape'||one('dialog[open]')||linseOffen())return;if(showPanel||col>=0||row>=0)closePanel();else if(zone.classList.contains('oculus'))el('orbit').click();else if(expanded)el('expandZ').click()});
el('orbit').addEventListener('keydown',keyboard);
all('button[data-layer]').forEach(b=>b.onclick=()=>{const kam=linseOffen();if(kam)Linsen.zu(true);if(mode===b.dataset.layer&&!kam){if(fremd())Karte.handy.schicht();else el('openZ').click()}else{mode=b.dataset.layer;reboot()}});
all('button[data-days]').forEach(b=>b.onclick=()=>{span=+b.dataset.days;gewaehlt=true;reboot()});
bind('backZ',()=>{offset--;col=-1;pool=false;showPanel=false;load()});bind('nextZ',()=>{offset++;col=-1;pool=false;showPanel=false;load()});bind('epoch',reboot);
bind('lessZ',()=>{if(fremd())return Karte.handy.naeher(1/1.35);zoom=clamp(zoom-.15,.72,1.65);redraw()});bind('moreZ',()=>{if(fremd())return Karte.handy.naeher(1.35);zoom=clamp(zoom+.15,.72,1.65);redraw()});
bind('northZ',()=>{if(fremd())return Karte.handy.heim();nord();redraw()});
bind('allZ',()=>select(-1,-1));bind('clearZ',closePanel);bind('undatedZ',()=>select(row,-1,!pool));
bind('expandZ',()=>{expanded=!expanded;zone.classList.toggle('expanded',expanded);el('expandZ').setAttribute('aria-pressed',String(expanded));Karte.handy?.gross?.(expanded);jump();redraw()});
bind('keyZ',()=>el('keyDialog').showModal());
bind('kiZ',()=>P.mod.ki?.oeffne?.({von:'karte'}));
new ResizeObserver(redraw).observe(box);
new IntersectionObserver(es=>{live=es[es.length-1].isIntersecting;startMotion()}).observe(box);
new MutationObserver(()=>{teams=areas.map((_,i)=>hue(i));redraw();startMotion()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-look','data-mv']});let gespart=false;Look.neu(()=>{if(gespart!==Look.spar){gespart=Look.spar;startMotion()}});
Karte.zustand=()=>({span,offset,start:P.addD(P.today(),Math.round(span*offset)),N,bins,reihe:row,modus:mode,zellen:vals,abschnitte:periods,areas});
Karte.ort=id=>{const c=Karte.von?.get(id);return c?flat[c.i*N+c.j]||null:null};
Karte.gipfel=()=>({orte:locations,rand:Tiefe.rand,s:Tiefe.s});/* upper edge of the terrain per column of s px, for js/rain.js */
/* Two fingers (start.js): zoom by f, move by dx, dy */
Karte.loslassen=()=>{drag=null};Karte.finger=(f,dx,dy,x,y)=>{if(fremd())return Karte.handy.finger(f,dx,dy,x,y);zoom=clamp(zoom*f,.72,1.65);panX=clamp(panX+dx/W,-.45,.45);panY=clamp(panY+dy/H,-.45,.45);redraw()};
/* For js/map-phone.js */
Karte.k={get yaw(){return yaw},set yaw(v){yaw=v},get pitch(){return pitch},set pitch(v){pitch=v},get zoom(){return zoom},set zoom(v){zoom=v},get x(){return panX},set x(v){panX=v},get y(){return panY},set y(v){panY=v},get gang(){return gang},set gang(v){gang=v},B,nord};
Karte.innen={select,load,sync,redraw,tinte,NAMEN,kopf,date,hours,nums,layers,project:(...a)=>project(...a),frei,
 get orte(){return locations},get zellen(){return cells},get abschnitte(){return periods},get reihen(){return allRows},get ohneTermin(){return missing},get N(){return N},get span(){return span},get offset(){return offset},get zeilen(){return RR},/* labels on the field: middle and size */get schilder(){return points.filter(p=>p.rect)},bereiche:areas,rv,get modus(){return mode},get reihe(){return row},get spalte(){return col},get kurz(){return briefing},get farben(){return teams},
 /* Shift by whole periods. A shift within the same time range has the offset k/N. */
 schiebe(n){const o=clamp((Math.round(offset*N)+n)/N,-5,prev()?0:5),d=Math.round((o-offset)*N);if(d){offset=o;col=-1;pool=false;showPanel=false}return d},profil(){hcache.clear();profile()},
 modusSetzen(m){if(mode!==m){mode=m;offset=0;col=-1;pool=false;showPanel=false;load()}}};
Karte.male=()=>{if(screen&&!linseOffen())paint(performance.now())};
Karte.zeichne=()=>{if(dirty){cancelAnimationFrame(dirty);dirty=0}map()};Karte.weiter=()=>{redraw();startMotion()};Karte.waehle=i=>select(i,-1);

document.addEventListener('visibilitychange',startMotion);
/* Pointing at a structure point brings out its figure in the terrain */
/* A tap with the finger opens the lens at once, a finger that stays shows the apparatus of Targeting first. Opening a lens ends the pointing. */
{let zielt=0;const m=el('male'),z=(id,finger)=>{if(id===gezeigt)return;gezeigt=id;clearTimeout(zielt);const v=()=>Visier.zeige(id==='visier'&&gezeigt===id&&screen&&!linseOffen());if(finger&&id)zielt=setTimeout(v,220);else v();if(screen&&!linseOffen()&&document.documentElement.dataset.mv!=='an')paint(performance.now())};
 m?.addEventListener('pointerover',e=>z(e.target.closest?.('.mal')?.dataset.linse||'',e.pointerType==='touch'));m?.addEventListener('click',()=>z(''));m?.addEventListener('pointerleave',()=>z(''));m?.addEventListener('keyup',e=>e.key==='Tab'&&z(e.target.closest('.mal')?.dataset.linse||''));m?.addEventListener('focusout',()=>z(''))}
P.hook('draw','',()=>{if(P.S.v==='schlachtfeld'){load();startMotion()}});
document.fonts.ready.then(()=>{if(!schriftDa)redraw()});
}
