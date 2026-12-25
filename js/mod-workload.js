'use strict';
/* Further displays of the workload: heatmap to expand and move, tiles to go into, lanes with a time slider.
   Calculates nothing of its own but spreads the hours like the columns (P.mod.strategie).
   Device: S.auArt display, S.auB selected areas (empty = all), S.auO expanded items, S.auW selection {id,i,per}, S.auPf path in the tiles and lanes, S.auK period of the tiles {w,ab} */
{
const{h,fn,on,act,chg,inp,S,keep,it,kids,memo,later,toast,AREA,MON,fN,fD,fDk,addD,addM,sum,clamp,pl,$,$$}=P,M=P.mod.strategie,A=M.auslast;
const ARTEN={saeulen:'Columns',karte:'Heatmap',kacheln:'Tiles',bahnen:'Lanes'};
fn({id:'auslastungbilder',gr:'strategie',name:'Workload: more displays',text:'Switches on the Workload page: a heatmap to expand and move steps, tiles to go into, lanes with a time slider. Plus a selection of areas.',from:'Jira, GitHub, Grafana',std:true,needs:['auslastung']});
const art=()=>on('auslastungbilder')&&Object.hasOwn(ARTEN,S.auArt)?S.auArt:'saeulen';
const B=()=>Object.keys(AREA),r1=n=>Math.round(n*10)/10,std=A.std,mobil=()=>matchMedia('(max-width:760px)').matches;
/* Selected areas. Nothing selected means all. */
const wahl=()=>on('auslastungbilder')&&Array.isArray(S.auB)?S.auB.filter(b=>Object.hasOwn(AREA,b)):[],zeigt=b=>{const w=wahl();return!w.length||w.includes(b)};
const istB=k=>k.startsWith('=')&&Object.hasOwn(AREA,k.slice(1)),name=k=>k===''?'All areas':istB(k)?AREA[k.slice(1)]:it(k)?.t||'';
const bVon=k=>istB(k)?k.slice(1):it(k)?P.area(it(k)):P.auffang(),farbe=k=>P.chart.color(bVon(k));

/* ---------- Hours per node and period ---------- */
/* Every open step with its time window. Nodes are areas ('=geld'), goals, stages and steps. */
const stuecke=()=>memo('au-st',()=>{const l=[];for(const s of M.lage().l){const f=A.fenst(s);if(f)l.push({id:s.id,s,...f,weg:['='+P.area(s.x),...P.anc(s.x).map(a=>a.id).reverse(),s.id]})}return l});
/* Map node -> hours per period */
const werte=(z,key)=>memo('au-w'+key,()=>{const m=new Map();for(const t of stuecke())for(let i=0;i<z.length;i++){const v=A.teil(t,z[i]);if(v<=.001)continue;for(const k of t.weg){let w=m.get(k);if(!w)m.set(k,w=new Float64Array(z.length));w[i]+=v}}return m});
const kinder=k=>k===''?B().filter(zeigt).map(b=>'='+b):istB(k)?kids('').filter(g=>g.b===k.slice(1)||!g.b&&k==='=leben').map(g=>g.id):kids(k).map(x=>x.id);

/* ---------- Switches and areas ---------- */
act('au.art',b=>{S.auArt=b.dataset.w;keep();later()});
act('au.b',b=>{const k=b.dataset.w;if(!k)S.auB=[];else{const w=new Set(wahl());w.has(k)?w.delete(k):w.add(k);S.auB=w.size===B().length?[]:[...w]}if(S.auPf&&!zeigt(bVon(S.auPf)))S.auPf='';if(S.auW&&!zeigt(bVon(S.auW.id)))S.auW=null;keep();later()});
const schalter=()=>on('auslastungbilder')?P.seg('au.art',ARTEN,art(),'Display'):'';
const auswahl=da=>{if(!on('auslastungbilder'))return'';const w=wahl();return h`<div class="au-bs" role="group" aria-label="Areas"><button type="button" class="au-b" data-act="au.b" data-w="" aria-pressed="${!w.length}">All</button>${B().filter(b=>da.includes(b)||w.includes(b)).map(b=>h`<button type="button" class="au-b" data-act="au.b" data-w="${b}" aria-pressed="${w.includes(b)}" style="--k:${P.chart.color(b)}"><i></i>${AREA[b]}</button>`)}</div>`};

/* ---------- Moving steps ---------- */
/* Moves by n weeks or months, including start and planned day */
function schieb(id,n,per){
 const x=it(id);if(!x||!x.e||!n)return false;if(x.fix){toast('This date is locked. Unlock it in the entry, then you can move it.');return false}
 const um=v=>v?per==='m'?addM(v,n):addD(v,n*7):'',p={s:um(x.s),e:um(x.e),pd:um(x.pd)};if(p.e<P.today()){toast('That would be in the past.');return false}
 const ziel=P.anc(x).filter(a=>a.e&&p.e>a.e&&!(x.e>a.e)).pop(),dp=on('abhaengig')?P.open().filter(y=>String(y.dp||'').split(' ').includes(id)&&y.e&&y.e<p.e):[];
 return P.patch(id,p,`Moved to ${fD(p.e)}${ziel?`. That is after the date of “${ziel.t}”`:dp.length?`. “${dp[0].t}” waits for it and is due earlier`:''}`)}
act('au.um',b=>schieb(b.dataset.id,+b.dataset.w,A.per()));
P.drop('au-um',(id,w)=>{const s=S.auW;if(!s)return;const n=+w-s.i;if(n)schieb(id,n,A.per())});

/* ---------- Steps behind a selection ---------- */
function dahinter(k,z,i){
 const l=stuecke().filter(t=>k===''?zeigt(bVon(t.weg[0])):t.weg.includes(k)).map(t=>[t,A.teil(t,z)]).filter(([,v])=>v>.04).sort((a,b)=>b[1]-a[1]),ges=sum(l,q=>q[1]),kap=A.kap(z),einh=A.per()==='m'?'month':'week',mx=S.auMehr?999:8;
 return h`<section class="tafel au-dh" aria-live="polite"><div class="row zw"><h3>${name(k)}, ${z.t.replace('Week of','week of')}</h3><button type="button" class="zu" data-act="au.zu" aria-label="Close selection"></button></div>
 <p class="mut mb">${std(ges)}${kap>.01?h`, ${std(kap)} available`:h`, no free time in this period`}. ${l.length?mobil()?'Use the buttons to move a step.':'Drag a step to another column or use the buttons.':'Nothing is scheduled here.'}</p>
 ${l.slice(0,mx).map(([t,v])=>{const x=t.s.x,dis=!P.rw||x.fix;return P.row(x,{wo:true,due:false,attr:dis?'':h` data-zieh="au-um" data-id="${x.id}"`,nach:h`<span class="st-re"><b>${std(v)}</b><small class="${P.late(x)?'late':''}">${x.fix?'locked, ':''}${fD(x.e)}</small></span><span class="au-sh"><button type="button" class="b klein" data-act="au.um" data-id="${x.id}" data-w="-1"${dis?h` disabled`:''} data-tip="One ${einh} earlier" aria-label="${x.t}: one ${einh} earlier">−1</button><button type="button" class="b klein" data-act="au.um" data-id="${x.id}" data-w="1"${dis?h` disabled`:''} data-tip="One ${einh} later" aria-label="${x.t}: one ${einh} later">+1</button></span>`})})}
 ${l.length>8?h`<button type="button" class="b klein mt" data-act="au.mehr">${S.auMehr?'Show less':`Show all ${l.length}`}</button>`:''}
 ${on('glaetten')&&A.zuVoll(z)?h`<div class="row mt"><button type="button" class="b" data-act="st.glatt" data-p="${A.per()}" data-i="${i}"${P.dis()}>Lighten this ${A.per()==='m'?'month':'week'}</button></div>`:''}</section>`}
act('au.zu',()=>{S.auW=null;keep();later()});act('au.mehr',()=>{S.auMehr=!S.auMehr;keep();later()});

/* ==================== Heatmap ==================== */
act('au.auf',b=>{const o=S.auO=S.auO||{};o[b.dataset.id]?delete o[b.dataset.id]:o[b.dataset.id]=1;keep();later()});
act('au.z',b=>{const i=+b.dataset.i,id=b.dataset.id;S.auW=S.auW&&S.auW.i===i&&S.auW.id===id&&S.auW.per===A.per()?null:{id,i,per:A.per()};S.auMehr=false;keep();later()});
/* Move through the map with the arrow keys */
document.addEventListener('keydown',e=>{const b=e.target.closest?.('.au-z');if(!b||e.ctrlKey||e.altKey||e.metaKey)return;const d={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];if(!d)return;
 const w=b.closest('.au-k'),n=+w.dataset.n,l=$$('.au-z',w),j=l.indexOf(b)+d[0]*n+d[1];if(l[j]&&(d[0]||Math.floor(j/n)===Math.floor(l.indexOf(b)/n))){e.preventDefault();l[j].focus()}});
function karte({l,alle,key}){
 const W=werte(alle,key),n=l.length,ab=l[0].i,sicht=[],o=S.auO||{};
 const geh=(k,t)=>{const v=W.get(k);if(!v)return;const c=kinder(k).filter(j=>W.has(j));sicht.push({k,t,v,c:c.length});if(o[k])c.forEach(j=>geh(j,t+1))};kinder('').forEach(k=>geh(k,0));
 if(!sicht.length)return P.empty('Nothing is scheduled in these areas.');
 const ges=l.map(z=>sum(sicht.filter(s=>!s.t),s=>s.v[z.i])),mx=Math.max(1,...sicht.filter(s=>!s.t).flatMap(s=>l.map(z=>s.v[z.i]))),w=S.auW&&S.auW.per===A.per()?S.auW:null,einh=A.per()==='m'?'month':'week',teil=wahl().length>0;
 const zelle=(k,t,v,z,q)=>{const p=q?z.kap?v/z.kap:+(v>0):v/mx,voll=q&&!teil&&z.voll,an=w&&w.id===k&&w.i===z.i,s=v<.05?'':v<1?'·':fN(Math.round(v));return h`<button type="button" class="au-z${p>.5?' hell':''}${voll?' voll':''}${an?' an':''}" data-act="au.z" data-id="${k}" data-i="${z.i}" data-ablage="au-um" data-w="${z.i}" style="--v:${Math.round(clamp(p,0,1)*100)}%" tabindex="${z===l[0]?0:-1}" aria-pressed="${!!an}" data-tip="${name(k)}\n${z.t}\n${std(v)}${q?` of ${std(z.kap)}${voll?`\n${std(v-z.kap)} too much`:''}`:''}" aria-label="${name(k)}, ${z.t}: ${std(v)}${voll?', too full':''}">${s}</button>`};
 return h`<div class="scroll au-sc" data-scroll="au-k"><div class="au-k" data-n="${n}" style="--n:${n}" role="group" aria-label="Hours per ${einh} as a heatmap">
 <span class="au-e"></span>${l.map((z,i)=>h`<span class="au-m${w&&w.i===z.i?' an':''}">${A.per()==='m'?h`${MON[+z.v.slice(5,7)-1].slice(0,3)}${i===0||z.v.slice(5,7)==='01'?h`<b>${z.v.slice(0,4)}</b>`:''}`:h`${+z.v.slice(8)}${i===0||l[i-1].v.slice(5,7)!==z.v.slice(5,7)?h`<b>${MON[+z.v.slice(5,7)-1].slice(0,3)}</b>`:''}`}</span>`)}
 <span class="au-n au-ge">${teil?'Selection':'Total'}</span>${l.map((z,i)=>zelle('',0,ges[i],z,true))}
 ${sicht.map(s=>h`<span class="au-n" style="--t:${s.t};--k:${farbe(s.k)}">${s.c?h`<button type="button" class="tg" data-act="au.auf" data-id="${s.k}" data-k="au${s.k}" aria-expanded="${!!o[s.k]}" aria-label="Expand ${name(s.k)}"></button>`:h`<i class="au-l"></i>`}${s.t?h`<button type="button" class="ti" data-ed="${s.k}">${name(s.k)}</button>`:h`<button type="button" class="ti" data-act="au.auf" data-id="${s.k}"><span class="pt" style="background:${farbe(s.k)}"></span>${name(s.k)}</button>`}</span>${l.map(z=>zelle(s.k,s.t,s.v[z.i],z))}`)}</div></div>
 <div class="au-lg"><span>0 h</span><i></i><span>${std(mx)} per ${einh}</span>${teil?'':h`<span class="au-lv">too full</span>`}<span class="au-lh">Expand an area to see goals and steps. ${mobil()?'Tap':'Click'} a cell for the steps behind it.</span></div>
 ${w&&alle[w.i]&&(w.id===''||W.has(w.id))?dahinter(w.id,alle[w.i],w.i):''}`}

/* ==================== Tiles ==================== */
const SP={m:'Month',q:'Quarter',j:'Year',a:'All'};
/* Period of the tiles in days from today */
function spanneK(){
 const w=Object.hasOwn(SP,S.auK?.w)?S.auK.w:'q',T=P.today(),nr=M.kern.nr,t0=nr(T),bis=M.lastJetzt().bis;if(w==='a')return{w,ab:0,a:0,b:bis,t:'Everything up to the last date',mx:0};
 const n={m:1,q:3,j:12}[w],erst=w==='j'?T.slice(0,5)+'01-01':w==='q'?T.slice(0,5)+P.p2(Math.floor((+T.slice(5,7)-1)/3)*3+1)+'-01':T.slice(0,8)+'01';
 let mx=0;while(mx<130&&nr(addM(erst,(mx+1)*n))-t0<=bis)mx++;/* If hardly anything is left of the current period, the view starts with the next one */
 const rest=nr(addM(erst,n))-t0,ab=clamp(S.auK&&S.auK.ab!==null?+S.auK.ab||0:+(rest<21),0,mx),v=addM(erst,ab*n),e=addD(addM(v,n),-1);
 return{w,ab,mx,a:Math.max(0,nr(v)-t0),b:Math.min(nr(e)-t0,M.kern.LANG-1),t:w==='m'?P.fMon(v):w==='j'?v.slice(0,4):`Q${Math.floor((+v.slice(5,7)-1)/3)+1} ${v.slice(0,4)}`}}
act('au.k',b=>{S.auK={w:b.dataset.w,ab:null};keep();later()});act('au.kz',b=>{S.auK={w:spanneK().w,ab:Math.max(0,spanneK().ab+ +b.dataset.w)};keep();later()});
/* Going in skips levels that would hold only a single tile */
act('au.pf',b=>{let k=b.dataset.id||'';if(b.dataset.vor){const da=new Set(stuecke().flatMap(t=>t.weg));for(let c;(c=kinder(k).filter(j=>da.has(j))).length===1&&kinder(c[0]).length;)k=c[0]}S.auPf=k;keep();later()});
/* Rectangles as close to a square as possible (squarified treemap). l descending [[key,value]], result in percent */
function packe(l,B0,H0){
 const g=sum(l,z=>z[1]),r=[];if(!(g>0))return r;let x=0,y=0,b=B0,ho=H0,q=l.map(([k,v])=>[k,v/g*B0*H0]);
 const schlecht=(z,s)=>{const f=sum(z,a=>a[1]);let m=0;for(const[,a]of z){const d=f/s,w=a/d;m=Math.max(m,d/w,w/d)}return m};
 while(q.length){const s=Math.min(b,ho);let z=[q[0]],i=1;while(i<q.length&&schlecht([...z,q[i]],s)<=schlecht(z,s))z.push(q[i++]);
  const f=sum(z,a=>a[1]),d=f/s;let o=0;for(const[k,a]of z){const w=a/d;r.push(b>=ho?{k,x,y:y+o,b:d,h:w}:{k,x:x+o,y,b:w,h:d});o+=w}
  if(b>=ho){x+=d;b-=d}else{y+=d;ho-=d}q=q.slice(i)}
 return r.map(z=>({k:z.k,x:z.x/B0*100,y:z.y/H0*100,b:z.b/B0*100,h:z.h/H0*100,px:z.b,py:z.h}))}
const weg=(k,z)=>{const l=[''];if(k){l.push('='+bVon(k));if(!istB(k)){const x=it(k);l.push(...P.anc(x).map(a=>a.id).reverse(),k)}}return h`<div class="au-w" role="group" aria-label="Path">${l.map((j,i)=>i===l.length-1?h`<b>${name(j)}</b>`:h`<button type="button" class="lnk" data-act="au.pf" data-id="${j}">${name(j)}</button><span aria-hidden="true">/</span>`)}</div>`};
const pfad=()=>{const k=S.auPf||'';return k&&!(istB(k)||it(k)&&kids(k).length)?'':k};
function kacheln(){
 const z=spanneK(),W=werte([z],'k'+z.a+'-'+z.b),k=pfad(),l=kinder(k).map(j=>[j,W.get(j)?.[0]||0]).filter(([,v])=>v>.04).sort((a,b)=>b[1]-a[1]),ges=sum(l,q=>q[1]),alles=sum(B(),b=>W.get('='+b)?.[0]||0),kap=A.kap(z),frei=Math.max(0,kap-alles),B0=mobil()?Math.max(280,innerWidth-34):1180,H0=mobil()?460:430;
 const mitFrei=k===''&&!wahl().length&&frei>.5,p=packe(mitFrei?[...l,['~frei',frei]].sort((a,b)=>b[1]-a[1]):l,B0,H0);
 return h`<div class="row zw au-kz">${P.seg('au.k',SP,z.w,'Period')}<div class="row">${z.w==='a'?'':h`<button type="button" class="b klein" data-act="au.kz" data-w="-1"${z.ab?'':h` disabled`}>Earlier</button>`}<b class="au-kt">${z.t}</b>${z.w==='a'?'':h`<button type="button" class="b klein" data-act="au.kz" data-w="1"${z.ab<z.mx?'':h` disabled`}>Later</button>`}</div></div>
 <div class="row zw mb">${weg(k)}<span class="mut">${k===''?h`${std(alles)} planned, ${kap-alles>=0?h`${std(frei)} free`:h`<span class="late">${std(alles-kap)} too much</span>`}`:h`${std(ges)}, ${alles?P.fP(ges/alles*100):''} of the total`}</span></div>
 ${l.length?h`<div class="au-t" style="height:${H0}px" role="group" aria-label="Hours as tiles, ${z.t}">${p.map(q=>{const v=q.k==='~frei'?frei:W.get(q.k)[0],s=`left:${r1(q.x)}%;top:${r1(q.y)}%;width:${r1(q.b)}%;height:${r1(q.h)}%`,gr=q.px>(q.k==='~frei'?86:Math.max(52,Math.min(86,name(q.k).length*8+14)))&&q.py>40,mini=q.px>52&&q.py>24;if(q.k==='~frei')return h`<span class="au-q frei" style="${s}" data-tip="Still free\n${std(v)}">${gr?h`<b>Still free</b><small>${std(v)}</small>`:''}</span>`;
  const c=!!kinder(q.k).length,x=istB(q.k)?null:it(q.k),t=`${name(q.k)}\n${std(v)}, ${P.fP(v/Math.max(.01,ges)*100)} share${x?.e?'\ndue '+fD(x.e):''}\n${c?'Open':'View entry'}`;
  return h`<button type="button" class="au-q${q.px<87?' eng':''}${x&&P.late(x)?' spaet':''}" ${c?h`data-act="au.pf" data-vor="1" data-id="${q.k}"`:h`data-ed="${q.k}"`} data-k="auq${q.k}" style="${s};--k:${farbe(q.k)}" data-tip="${t}" aria-label="${t.replace(/\n/g,', ')}">${gr?h`<b style="-webkit-line-clamp:${Math.max(1,Math.floor((q.py-34)/18))}">${name(q.k)}</b><small>${std(v)}</small>`:mini?h`<small>${std(v)}</small>`:''}</button>`})}</div>
 <p class="mut mt">The larger the tile, the more hours. ${mobil()?'Tap':'Click'} a tile to go into it: from the area to the goal to the step.</p>
 ${A.mehr('au-kl','As a list',h`<div class="scroll"><table class="tb"><thead><tr><th>${k===''?'Area':istB(k)?'Goal':'Step'}</th><th>Hours</th><th>Share</th></tr></thead><tbody>${l.map(([j,v])=>h`<tr><th>${name(j)}</th><td>${fN(r1(v))}</td><td>${P.fP(v/ges*100)}</td></tr>`)}</tbody></table></div>`)}`:P.empty(k===''?'Nothing is scheduled in this period.':`“${name(k)}” has no hours in this period.`,k===''?'':h`<button type="button" class="b" data-act="au.pf" data-id="">All areas</button>`)}`}

/* ==================== Lanes ==================== */
let bn=null;
const bnWert=i=>{const w=$('.au-bn');if(!w||!bn)return;i=clamp(i,0,bn.z.length-1);w.style.setProperty('--x',(i+.5)/bn.z.length*100+'%');$$('[data-bw]',w).forEach((e,j)=>{const v=bn.l[j]?.v[i]||0;e.textContent=std(v);e.classList.toggle('late',!j&&bn.voll(i))});const t=$('.au-zt',w);if(t)t.textContent=bn.z[i].t};
inp('au.i',e=>{S.auI=+e.value;bnWert(+e.value)});chg('au.i',e=>{S.auI=+e.value;keep();later()});
document.addEventListener('pointermove',e=>{const f=e.target.closest?.('.au-f');if(!f||!bn||e.pointerType==='touch')return;const r=f.getBoundingClientRect();bnWert(Math.floor((e.clientX-r.left)/r.width*bn.z.length))},{passive:true});
document.addEventListener('pointerout',e=>{if(e.target.closest?.('.au-f')&&!e.relatedTarget?.closest?.('.au-f'))bnWert(+S.auI||0)},{passive:true});
act('au.fl',(b,e)=>{const r=b.getBoundingClientRect(),i=clamp(Math.floor((e.clientX-r.left)/r.width*bn.z.length),0,bn.z.length-1);S.auI=i;keep();later()});
function bahnen({alle,key}){
 const W=werte(alle,key),k=pfad(),n=alle.length,l=kinder(k).map(j=>({k:j,v:W.get(j)})).filter(z=>z.v),i=clamp(+S.auI||0,0,n-1),ges=alle.map(z=>k===''?sum(l,q=>q.v[z.i]):W.get(k)?.[z.i]||0),mx=Math.max(1,...l.flatMap(z=>[...z.v])),mg=Math.max(1,...ges,...alle.map(z=>k===''?z.kap:0)),einh=A.per()==='m'?'month':'week',teil=wahl().length>0;
 if(!l.length)return P.empty('Nothing is scheduled in these areas.');
 l.sort((a,b)=>k===''?0:sum(b.v)-sum(a.v));const zeig=S.auMehr?l:l.slice(0,14);
 bn={z:alle,l:[{v:ges},...zeig],voll:j=>k===''&&!teil&&alle[j].voll};
 const X=j=>r1((j+.5)/n*1000/10*10)/10,pf=(v,m)=>{const p=[...v].map((a,j)=>[Math.round((j+.5)/n*1e4)/100,Math.round((1-a/m)*9600+400)/100]);return'M'+p.map(q=>q.join(' ')).join('L')};
 const jahre=alle.map((z,j)=>[z,j]).filter(([z,j])=>j&&(A.per()==='m'?z.v.slice(5,7)==='01':z.v.slice(5,7)==='01'&&+z.v.slice(8)<=7));
 const bahn=(z,t,m,c,erst)=>{const d=pf(z,m);return h`<button type="button" class="au-f${erst?' erst':''}" data-act="au.fl" tabindex="-1" aria-hidden="true">${jahre.map(([,j])=>h`<i class="au-j" style="left:${j/n*100}%"></i>`)}<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${d}L${Math.round((n-.5)/n*1e4)/100} 100L${Math.round(.5/n*1e4)/100} 100Z" style="fill:${c};opacity:.28"/><path class="dl" fill="none" style="stroke:${c}" d="${d}"/>${erst&&k===''?h`<path class="dl au-kp" fill="none" d="${pf(alle.map(q=>q.kap),m)}"/>`:''}</svg>${erst&&k===''&&!teil?alle.filter(q=>q.voll).map(q=>h`<em style="left:${q.i/n*100}%;width:${100/n}%"></em>`):''}<u></u></button>`};
 return h`<div class="row zw mb">${weg(k)}<span class="mut">All lanes have the same height: ${std(mx)} per ${einh}</span></div>
 <div class="au-bn" style="--x:${(i+.5)/n*100}%"><div class="au-bk"><span></span><span class="au-ja" aria-hidden="true">${jahre.map(([z,j])=>h`<span style="left:${j/n*100}%">${mobil()?'’'+z.v.slice(2,4):z.v.slice(0,4)}</span>`)}</span><b class="au-zt">${alle[i].t}</b></div>
 <div class="au-bz erst"><span class="au-bt"><b>${k===''?teil?'Selection':'Total':name(k)}</b>${k===''?h`<small>Line: available</small>`:''}</span>${bahn(ges,'',mg,'var(--act)',true)}<span class="au-bw" data-bw="0">${std(ges[i])}</span></div>
 ${zeig.map((z,j)=>{const c=kinder(z.k).some(q=>W.has(q)),st=z.v.reduce((a,b,q)=>b>z.v[a]?q:a,0);return h`<div class="au-bz" style="--k:${farbe(z.k)}"><span class="au-bt"><button type="button" class="ti" ${c?h`data-act="au.pf" data-vor="1" data-id="${z.k}"`:h`data-ed="${z.k}"`}>${k===''?h`<span class="pt" style="background:${farbe(z.k)}"></span>`:''}${name(z.k)}</button><small>${std(sum([...z.v]))}, most in ${alle[st].t.replace('Week of','the week of')}</small></span>${bahn(z.v,'',mx,farbe(z.k))}<span class="au-bw" data-bw="${j+1}">${std(z.v[i])}</span></div>`})}
 <div class="au-bz au-rg"><label for="au-i">Point in time</label><input type="range" id="au-i" min="0" max="${n-1}" step="1" value="${i}" data-inp="au.i" data-chg="au.i" aria-valuetext="${alle[i].t}"><button type="button" class="b klein" data-act="st.pzr" data-i="${i}">Steps</button></div></div>
 ${l.length>14?h`<button type="button" class="b klein mt" data-act="au.mehr">${S.auMehr?'Show less':`Show all ${l.length}`}</button>`:''}
 <p class="mut mt">${mobil()?'Move the slider or tap a spot':'Move the mouse over the lanes or click a spot'}: the right side shows how many hours each area needs then. A name opens the lanes inside it.</p>`}

A.bild={art,schalter,auswahl,wahl,zeigt,zeichne:o=>art()==='karte'?karte(o):art()==='kacheln'?kacheln(o):art()==='bahnen'?bahnen(o):''};
P.mod.auslastung={packe,werte,stuecke,kinder,schieb,spanneK};
P.cmd({fn:'auslastungbilder',name:'Workload as a heatmap',run:()=>{S.auArt='karte';keep();P.go('auslastung')}});
P.cmd({fn:'auslastungbilder',name:'Workload as tiles',run:()=>{S.auArt='kacheln';keep();P.go('auslastung')}});
}
