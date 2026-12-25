'use strict';
/* Lens "Fault zones": the plan as a tensioned plate of black glass.
   Time runs horizontally, areas of life vertically. Each open step is a shard (Laguerre cell), and its tension has reasons that can be named.
   Where tension builds up, the plate breaks along the cell borders. Zones are peaks of the tension field with high persistence.
   Structure: spannungen() reasons, lage() positions, analyse() field and zones, bruchnetz() cracks, then baue and male. Works in fixed units (BR × HO) so that the number of zones does not depend on the image size. */
{
const M=Mathe,{h,pl,fN,fD,fDk,addD,diffD}=P,{clamp,mix,rng,hash,TAU}=M;
const BR=1000,HO=880,SX=46,SY=42; /* Plate in units, bandwidth of the field */
const AB=3,PERS=1.2,PROM=.3,TRAG=3;     /* from this tension on the plate breaks; minimum height of a separate peak, absolute and as a share; with at least this many later steps a joint counts as load-bearing */

/* ==================== Reasons ==================== */
/* hart: enough on its own for a break. The others only amplify. satz(n): subordinate clause for n steps */
const zahl=(n,e,m)=>n===1?`one ${e}`:`${n} ${m}`;
const GRUND={
 ueber:{kurz:'overdue',name:'Overdue',satz:n=>zahl(n,'is overdue','are overdue')},
 verpasst:{kurz:'past planned day',name:'Planned day has passed',satz:n=>`the planned day has passed for ${n===1?'one':n} of them`},
 verschoben:{kurz:'postponed',name:'Postponed repeatedly',satz:n=>zahl(n,'was postponed repeatedly','were postponed repeatedly')},
 mehr:{kurz:'longer than estimated',name:'Longer than estimated',satz:n=>zahl(n,'takes longer than estimated','take longer than estimated')},
 spaet:{kurz:'waiting for late work',name:'Waits for late work',satz:n=>zahl(n,'is waiting for late work','are waiting for late work')},
 voll:{kurz:'overbooked',name:'Period overbooked',satz:()=>'there are not enough free hours'},
 puffer:{kurz:'short of time',name:'No slack left',satz:n=>`the time before the deadline is too short for ${n===1?'one':n} of them`},
 bald:{kurz:'due soon',name:'Due within 7 days',satz:n=>zahl(n,'is due soon','are due soon'),weich:1},
 wartet:{kurz:'waiting for open work',name:'Waits for open work',satz:n=>zahl(n,'is waiting for open work','are waiting for open work'),weich:1},
 ohneh:{kurz:'without an estimate',name:'Deadline near, no estimate',satz:n=>`the estimate is missing for ${n===1?'one':n} of them`,weich:1},
 last:{kurz:'load-bearing',name:'Other steps depend on it',satz:n=>`a lot depends on ${n===1?'one':n} of them`,weich:1}};
const zr=l=>l.a===l.b?fDk(l.a):fDk(l.a)+' to '+fDk(l.b),ZT=new Map(),fz=x=>{const k=Math.round(x*10);let t=ZT.get(k);if(t===undefined){if(ZT.size>4e3)ZT.clear();ZT.set(k,t=fN(k/10,1))}return t},std=x=>fz(x)+' h',tage=n=>pl(n,'day','days');

/* Network of predecessors from all open steps. Stages and goals that somebody waits for are nodes of their own; everything without a predecessor hangs on the start node 0.
   Articulation points of this network are load-bearing steps: without them it falls apart. */
function netz(K){
 const nr=new Map(),ids=[null],an=id=>{let k=nr.get(id);if(k===undefined){nr.set(id,k=ids.length);ids.push(id)}return k},nach=[[]],E=[],offen=new Set(K.offene.map(s=>s.id));
 const kante=(a,b)=>{(nach[a]=nach[a]||[]).push(b);E.push([a,b])},hat=new Set();
 for(const s of K.offene)an(s.id);
 const behaelter=new Set();
 for(const s of K.offene)for(const v of s.wartet){const a=an(v),b=an(s.id);if(a===b)continue;kante(a,b);hat.add(b);
  if(!offen.has(v)&&!behaelter.has(v)){behaelter.add(v);const x=P.it(v);if(x)for(const k of P.leaves(x))if(offen.has(k.id)&&k.id!==s.id){kante(an(k.id),a);hat.add(a)}}}
 const n=ids.length,mit=new Set(E.flat());for(const k of mit)if(!hat.has(k))E.push([0,k]);
 const G=new Set(M.gelenke(n,E).punkte),folge=new Map(),direkt=new Map();
 for(const s of K.offene){const a=nr.get(s.id);if(!nach[a])continue;const da=new Set([a]),Q=[a],r=[];for(let i=0;i<Q.length;i++)for(const b of nach[Q[i]]||[])if(!da.has(b)){da.add(b);Q.push(b);if(offen.has(ids[b]))r.push(ids[b])}folge.set(s.id,r);
  direkt.set(s.id,[...new Set(nach[a].flatMap(b=>offen.has(ids[b])?[ids[b]]:(nach[b]||[]).map(c=>ids[c]).filter(c=>offen.has(c)&&c!==s.id)))])}
 return{folge,direkt,gelenk:new Set([...G].filter(k=>k&&offen.has(ids[k])).map(k=>ids[k]))}}

/* Demand per period: open hours of the steps that lie there against the free hours */
function lasten(K){
 const L=K.abschnitte.map(a=>({...a,frei:Math.max(0,a.stunden-a.gebucht),bedarf:0,ohne:0,n:0,max:0}));
 for(const s of K.offene){const j=s.datum?K.in(s.datum):-1;if(j<0)continue;L[j].n++;if(!s.h)L[j].ohne++;L[j].bedarf+=s.rest;L[j].max=Math.max(L[j].max,s.rest)}
 for(const l of L){l.vorbei=l.b<K.heute;l.voll=!l.vorbei&&l.bedarf>l.frei+.05;l.grad=l.voll?Math.min(3,l.bedarf/Math.max(.5,l.frei)):0}
 return L}

function spannungen(K,N,L){
 const schaetzt=K.offene.some(s=>s.h>0),r=new Map();
 /* What affects almost everything is not one spot but the whole plan. So slack and overbooking count less per step the more common they are (from 30%, only from 10 cases, down to 35% at most). */
 const selten=(n,von)=>n<10||!von?1:clamp(1-(n/von-.3)/.7*.65,.35,1),PU=new Map(K.offene.map(s=>[s.id,s.ueber?null:P.s.puffer(s.x)])),pn=[...PU.values()].filter(p=>p!==null),fp=selten(pn.filter(p=>p<0).length,pn.length);
 const da=K.offene.filter(s=>!s.ueber&&s.datum&&s.rest>0&&K.in(s.datum)>=0),fv=selten(da.filter(s=>L[K.in(s.datum)].voll).length,da.length);
 for(const s of K.offene){const G=[],dazu=(art,p,text)=>G.push({art,p:Math.round(p*10)/10,text,hart:!GRUND[art].weich});
  const bis=s.frist?diffD(K.heute,s.frist):null,j=s.datum?K.in(s.datum):-1,l=j>=0?L[j]:null;
  if(s.ueber)dazu('ueber',3+2*Math.min(1,-bis/28),`${tage(-bis)} overdue`);
  else{
   if(s.verpasst)dazu('verpasst',1.5,`planned day ${fDk(s.plan)} has passed`);
   if(s.bald)dazu('bald',2-bis/6,bis===0?'due today':bis===1?'due tomorrow':`due in ${bis} days`);
   if(l&&l.voll&&s.rest>0)dazu('voll',Math.min(3,1+2*(l.grad-1))*(.4+.6*s.rest/l.max)*fv,`${zr(l)} overbooked: ${std(l.bedarf)} needed, ${std(l.frei)} free`);
   const p=PU.get(s.id);if(p!==null&&p<0)dazu('puffer',(1.5+Math.min(1.5,-p/20))*fp,`${tage(-p)} too few before the deadline`)}
  if(s.verschoben>=2)dazu('verschoben',Math.min(2.6,1+.4*(s.verschoben-2)),`postponed ${s.verschoben===2?'twice':s.verschoben+' times'}`);
  if(s.mehr){const q=s.min/60/s.h;dazu('mehr',clamp(1+(q-1.5)*.7,1,2),`${std(s.min/60)} spent, ${std(s.h)} estimated`)}
  const V=s.wartet.map(id=>P.it(id)).filter(Boolean),spaet=V.filter(v=>P.late(v)||v.e&&s.frist&&v.e>s.frist);
  if(spaet.length)dazu('spaet',2,`waits for “${spaet[0].t}”${P.late(spaet[0])?', overdue':', which only ends on '+fDk(spaet[0].e)}`);
  else if(V.length)dazu('wartet',.5,V.length===1?`waits for “${V[0].t}”`:`waits for ${V.length} open steps`);
  if(schaetzt&&!s.h&&bis!==null&&bis>=0&&bis<=14)dazu('ohneh',1,'no estimate shortly before the deadline');
  const n=N.folge.get(s.id)?.length||0;if(G.some(g=>g.hart)&&n>=TRAG&&N.gelenk.has(s.id))dazu('last',Math.min(2,.4+.2*n),`${n} later steps depend on it`);
  G.sort((a,b)=>b.p-a.p);r.set(s.id,{T:Math.round(G.reduce((a,g)=>a+g.p,0)*10)/10,G,hart:G.some(g=>g.hart)})}
 return{von:r,schaetzt,eng:pn.filter(p=>p<0).length,engVon:pn.length}}

/* ==================== Positions on the plate ==================== */
/* Three parts: "before today" on the left (days overdue, logarithmic), the period in the middle, "no date" on the right. Rows are areas of life, taller with more steps. */
function lage(K,von){
 const jetzt=K.von===K.heute,S=[];let davor=0,danach=0;
 for(const s of K.offene){const t=von.get(s.id),o={s,id:s.id,i:s.i,T:t.T,G:t.G,hart:t.hart};
  if(!s.datum){if(!jetzt)continue;o.teil='ohne'}else if(jetzt&&s.datum<K.heute)o.teil='alt';else if(K.in(s.datum)>=0)o.teil='zeit';else{s.datum<K.von?davor++:danach++;continue}
  S.push(o)}
 const na=S.filter(o=>o.teil==='alt').length,no=S.filter(o=>o.teil==='ohne').length,L=30,TE={};
 const wa=na?clamp(90+24*Math.sqrt(na),130,270):0,wo=no?clamp(74+22*Math.sqrt(no),112,230):0;let x=0;
 if(wa){TE.alt={x0:0,x1:wa};x=wa+L}TE.zeit={x0:x,x1:BR-(wo?wo+L:0)};if(wo)TE.ohne={x0:BR-wo,x1:BR};
 const zahl=K.bereiche.map((_,i)=>S.filter(o=>o.i===i).length),g=zahl.map(n=>1.6+Math.sqrt(n)),sg=g.reduce((a,b)=>a+b,0);let y=0;const Z=g.map((v,i)=>{const z={i,y0:y,y1:y+=HO*v/sg,n:zahl[i]};return z});
 const alt=Math.max(14,...S.filter(o=>o.teil==='alt').map(o=>diffD(o.s.datum,K.heute))),zl=new Map();
 for(const o of S.slice().sort((a,b)=>(a.s.datum||'~').localeCompare(b.s.datum||'~')||hash(a.id)-hash(b.id))){
  const t=TE[o.teil],z=Z[o.i],r=26,k=o.teil+o.i,n=(zl.get(k)||0)+1;zl.set(k,n);const b=t.x1-t.x0-2*r,v=(n*M.PHI+o.i*.37)%1;
  o.x=t.x0+r+b*(o.teil==='zeit'?(diffD(K.von,o.s.datum)+.5)/K.span:o.teil==='alt'?1-Math.log(1+diffD(o.s.datum,K.heute))/Math.log(1+alt)*.97:(n*.7548777+.2)%1);
  const rz=Math.min(24,(z.y1-z.y0)*.24);o.y=mix(z.y0+rz,z.y1-rz,v);o.x0=o.x;o.ax=t.x0+r*.8;o.bx=t.x1-r*.8;o.ay=z.y0+rz*.7;o.by=z.y1-rz*.7}
 /* Overlapping points make way: mostly vertically within their row, only a little horizontally so that the date stays right */
 const n=S.length,belegt=new Set(S.flatMap(o=>[-1,0,1].map(k=>Math.floor(o.x0/40)+k))).size*40,D=clamp(.76*Math.sqrt(Math.min(BR,belegt)*HO/Math.max(1,n)),16,58);
 const O=S.slice().sort((a,b)=>a.x0-b.x0);/* sorted by date: whatever is far away need not be checked */
 for(let r=0;r<46;r++){for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=O[i],b=O[j];if(b.x0-a.x0>D+44)break;const dx=b.x-a.x,dy=b.y-a.y;if(dx>D||dx<-D||dy>D||dy<-D)continue;let d=Math.hypot(dx,dy);if(d>=D)continue;const w=d<.01?hash(a.id+b.id)%628/100:Math.atan2(dy,dx),f=(D-d)*.5;
   const ux=Math.cos(w)*f*.4,uy=(Math.sin(w)||.2)*f;a.x-=ux;b.x+=ux;a.y-=uy;b.y+=uy}
  for(const o of S){o.x=clamp(mix(o.x,o.x0,.12),Math.max(o.ax,o.x0-28),Math.min(o.bx,o.x0+28));o.y=clamp(o.y,o.ay,o.by)}}
 /* What still overlaps at the edge moves apart by a small fixed amount */
 for(let i=0;i<n;i++)for(let j=0;j<i;j++)if(Math.hypot(O[i].x-O[j].x,O[i].y-O[j].y)<9){O[i].x+=9*Math.cos(i*M.GOLD);O[i].y=clamp(O[i].y+9*Math.sin(i*M.GOLD),O[i].ay-6,O[i].by+6)}
 return{S,TE,Z,davor,danach,alt}}

/* ==================== Cells ==================== */
/* Laguerre cells (weighted Voronoi) like Mathe.voronoi, but with a grid and an early stop once no neighbor can cut any more: about ten times faster. */
function zellen(Q,B,G){
 const n=Q.length,g=52,nx=Math.ceil((B.x1-B.x0)/g)+1,ny=Math.ceil((B.y1-B.y0)/g)+1,K=Array.from({length:nx*ny},()=>[]),gm=Math.max(0,...G);
 const cx=p=>clamp(Math.floor((p.x-B.x0)/g),0,nx-1),cy=p=>clamp(Math.floor((p.y-B.y0)/g),0,ny-1);Q.forEach((p,i)=>K[cy(p)*nx+cx(p)].push(i));
 return Q.map((p,i)=>{let V=[[B.x0,B.y0,-1],[B.x1,B.y0,-1],[B.x1,B.y1,-1],[B.x0,B.y1,-1]],R=1/0;const ix=cx(p),iy=cy(p);
  for(let r=0;r<nx+ny&&V.length;r++){const nah=(r-1)*g;if(r>1&&nah>0&&(nah*nah-gm)/(2*nah)>R)break;const L=[];
   for(let y=iy-r;y<=iy+r;y++)if(y>=0&&y<ny)for(let x=ix-r;x<=ix+r;x+=(y===iy-r||y===iy+r)?1:2*r||1)if(x>=0&&x<nx)for(const j of K[y*nx+x])if(j!==i)L.push(j);
   L.sort((a,b)=>(Q[a].x-p.x)**2+(Q[a].y-p.y)**2-(Q[b].x-p.x)**2-(Q[b].y-p.y)**2||a-b);
   for(const j of L){const q=Q[j],ax=q.x-p.x,ay=q.y-p.y,l=ax*ax+ay*ay;if(!l)continue;const c=(l+G[i]-G[j])/2+p.x*ax+p.y*ay,f=V.map(v=>v[0]*ax+v[1]*ay-c);if(f.every(w=>w<=0))continue;const N=[];
    for(let k=0;k<V.length;k++){const a=V[k],m=(k+1)%V.length,b=V[m],fa=f[k],fb=f[m],s=()=>{const t=fa/(fa-fb);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};if(fa<=0){N.push(a);if(fb>0)N.push([...s(),j])}else if(fb<=0)N.push([...s(),a[2]])}
    V=N}
   R=0;for(const v of V)R=Math.max(R,Math.hypot(v[0]-p.x,v[1]-p.y))}
  return V})}

/* ==================== Field and zones ==================== */
const analyse=K=>P.memo(['bruch',K.von,K.span,K.reihe].join('|'),()=>{
 const N=netz(K),L=lasten(K),{von,schaetzt,eng,engVon}=spannungen(K,N,L),La=lage(K,von),{S,TE,Z}=La,r=rng(20270101);
 /* Base points fill the empty area with calm cells. "leer" means: outside the plate or in the gap between two parts */
 const Q=S.map((o,i)=>{o.nr=i;return{x:o.x,y:o.y,o}}),g=clamp(1.02*Math.sqrt(BR*HO/(S.length*.55+190)),46,66),frei=(x,y,d)=>{for(const q of Q)if(Math.abs(q.x-x)<d&&Math.abs(q.y-y)<d&&Math.hypot(q.x-x,q.y-y)<d)return false;return true};
 for(let y=g*.32,k=0;y<HO;y+=g*.86,k++)for(let x=g*(k%2?.3:.8);x<BR;x+=g){const a=x+(r()-.5)*g*.62,b=y+(r()-.5)*g*.62;if(a<10||a>BR-10||b<8||b>HO-8)continue;if(Object.values(TE).some(t=>a>t.x0+9&&a<t.x1-9)&&frei(a,b,g*.74))Q.push({x:a,y:b})}
 const leer=(x,y)=>Q.push({x,y,leer:true});for(let x=-20;x<=BR+20;x+=g*.6){leer(x+(r()-.5)*14,-16-r()*12);leer(x+(r()-.5)*14,HO+16+r()*12)}for(let y=0;y<=HO;y+=g*.6){leer(-17-r()*12,y+(r()-.5)*14);leer(BR+17+r()*12,y+(r()-.5)*14)}
 for(const t of[TE.alt&&(TE.alt.x1+TE.zeit.x0)/2,TE.ohne&&(TE.ohne.x0+TE.zeit.x1)/2])if(t)for(let y=2;y<HO;y+=19)leer(t+(r()-.5)*5,y+(r()-.5)*6);
 /* Weight of the cell: open hours. The circle must never reach the nearest neighbor, otherwise a point would lie outside its own cell. */
 const G=Q.map((q,i)=>{if(!q.o)return 0;let d=1/0;for(let j=0;j<Q.length;j++)if(j!==i)d=Math.min(d,Math.hypot(Q[j].x-q.x,Q[j].y-q.y));return Math.min(.46*d,7+7*Math.sqrt(q.o.s.rest))**2});
 const V=zellen(Q,{x0:-60,y0:-60,x1:BR+60,y1:HO+60},G),n=Q.length;
 /* Kernel density: each step presses on its surroundings with its tension. A single step has exactly its own tension at its position. */
 const last=S.filter(o=>o.T>0),feld=(x,y)=>{let s=0;for(const o of last){const u=(o.x-x)/SX;if(u>4||u<-4)continue;const v=(o.y-y)/SY,q=u*u+v*v;if(q<16)s+=o.T*Math.exp(-.5*q)}return s},F=Q.map(q=>q.leer?0:feld(q.x,q.y));
 const E=[];V.forEach((v,i)=>v.forEach(e=>{if(e[2]>i&&!(Q[i].leer||Q[e[2]].leer))E.push([i,e[2]])}));
 /* Peaks with high persistence are zones, the rest is noise. Each node belongs to the smallest significant peak area that contains it. */
 const grund=M.quantil(F.filter((_,i)=>!Q[i].leer),.5); /* Base tension: median over the whole plate. Close to 0 in a calm plan */
 const gi=M.persistenz(F,E).filter(p=>p.geburt>=AB&&p.pers>=Math.max(PERS,PROM*(p.geburt-grund))).sort((a,b)=>b.glieder.length-a.glieder.length),wem=new Int32Array(n).fill(-1);gi.forEach((p,k)=>{for(const i of p.glieder)wem[i]=k});
 const NB=Array.from({length:n},()=>[]);for(const[a,b]of E){NB[a].push(b);NB[b].push(a)}
 let zonen=gi.map((p,k)=>{const st=Math.max(AB,p.tod,grund+.5*(p.geburt-grund)),d=new Set([p.i]),W=[p.i];for(let a=0;a<W.length;a++)for(const j of NB[W[a]])if(!d.has(j)&&wem[j]===k&&F[j]>=st){d.add(j);W.push(j)}
  const S2=W.map(i=>Q[i].o).filter(o=>o&&o.T>=1).sort((a,b)=>b.T-a.T||a.id.localeCompare(b.id));return{gipfel:p.i,x:Q[p.i].x,y:Q[p.i].y,hoehe:p.geburt,pers:p.pers,stufe:st,zellen:d,schritte:S2,summe:S2.reduce((a,o)=>a+o.T,0)}})
  .filter(z=>z.summe>=AB-.05&&z.schritte.some(o=>o.hart)).sort((a,b)=>b.summe-a.summe); /* the zone must be carried by its own steps, not just by pressure from next door */
 zonen.forEach((z,k)=>{for(const o of z.schritte)o.zone=z;z.liste=K.reihe<0?z.schritte:z.schritte.filter(o=>o.i===K.reihe)});
 if(K.reihe>=0){const su=z=>z.liste.reduce((a,o)=>a+o.T,0);zonen=zonen.filter(z=>z.liste.length).sort((a,b)=>su(b)-su(a))}
 zonen.forEach((z,k)=>{z.nr=k+1;z.id='z'+z.nr;benenne(z,K,S)});
 return{S,TE,Z,L,Q,V,F,E,NB,N,zonen,schaetzt,eng,engVon,grund,davor:La.davor,danach:La.danach,feld}});

/* Name from area and time, weighted by tension */
function benenne(z,K,S){
 const b=new Map(),l=z.schritte;for(const o of l)b.set(o.i,(b.get(o.i)||0)+o.T);const ord=[...b].sort((a,c)=>c[1]-a[1]);
 z.i=ord[0][0];z.wo=K.namen[ord[0][0]]+(ord[1]&&ord[1][1]>=.36*z.summe?' and '+K.namen[ord[1][0]]:'');
 const d=l.filter(o=>o.s.datum).sort((a,c)=>a.s.datum.localeCompare(c.s.datum)),s=d.reduce((a,o)=>a+o.T,0),bei=q=>{let a=0;for(const o of d){a+=o.T;if(a>=q*s)return o.s.datum}return d[d.length-1]?.s.datum};
 const mon=(x,j)=>P.MON[+x.slice(5,7)-1]+(j?' '+x.slice(0,4):''),J=K.heute.slice(0,4);
 if(s<.5*z.summe)z.wann='without a date';else if(K.span<=84&&Math.abs(diffD(K.heute,bei(.5)))<=84)z.wann='around '+fDk(bei(.5));
 else{const a=bei(.2),c=bei(.8);z.wann=a.slice(0,7)===c.slice(0,7)?'in '+mon(a,a.slice(0,4)!==J):mon(a,a.slice(0,4)!==c.slice(0,4))+' to '+mon(c,c.slice(0,4)!==J||a.slice(0,4)!==c.slice(0,4))}
 z.name=z.wo+(/^(in|around|without)/.test(z.wann)?' ':', ')+z.wann;
 z.gruende=ursachen(z.liste,S);z.ueber=z.liste.filter(o=>o.s.ueber).length}
/* The causes: number of steps and sum of points for each reason */
function ursachen(l,alle){const m=new Map();for(const o of l)for(const g of o.G){const e=m.get(g.art)||{art:g.art,n:0,p:0,l:[]};e.n++;e.p+=g.p;e.l.push(o);m.set(g.art,e)} /* In a zone, what counts is how it differs from the rest: frequency here against frequency on the whole plate */
 const wert=e=>{if(!alle)return e.p;const n=alle.filter(o=>o.G.some(g=>g.art===e.art)).length;return e.p*Math.min(2,e.n/l.length/(n/alle.length))**2};for(const e of m.values())e.w=wert(e);
 return[...m.values()].sort((a,b)=>!!GRUND[a.art].weich-!!GRUND[b.art].weich||b.w-a.w)}

/* ==================== Crack network ==================== */
/* Cell borders as a graph. In each zone a crack grows from the epicenter along the minimum spanning tree of its steps: Dijkstra finds the path of least resistance
   (short, tense, already broken). Each step passes its tension on to all edges up to the epicenter, so the crack widens in that direction like a river. */
const bruchnetz=(A,K)=>P.memo(['bruch-netz',K.von,K.span,K.reihe].join('|'),()=>{
 const{Q,V,F}=A,ecke=new Map(),EP=[],key=v=>Math.round(v[0]*50)*1e5+Math.round(v[1]*50),ek=v=>{const k=key(v);let i=ecke.get(k);if(i===undefined){ecke.set(k,i=EP.length);EP.push({x:v[0],y:v[1],k:[]})}return i};
 const KA=[],von=new Map(),Z=V.map((v,i)=>{if(Q[i].leer)return null;const ids=v.map(ek);return v.map((e,m)=>{const a=ids[m],b=ids[(m+1)%v.length],j=e[2];if(a===b)return null;const s=a<b?a*1e5+b:b*1e5+a;let k=von.get(s);
   if(k===undefined){von.set(s,k=KA.length);const rand=j<0||Q[j].leer,f=rand?F[i]*.8:(F[i]+F[j])/2;KA.push({a:Math.min(a,b),b:Math.max(a,b),i,j,rand,f,q:1-Math.exp(-f/4.5),l:Math.hypot(EP[a].x-EP[b].x,EP[a].y-EP[b].y),w:0,z:null});EP[a].k.push(k);EP[b].k.push(k)}
   return{k,vor:a<b,j}}).filter(Boolean)});
 for(const z of A.zonen){
  const P0=[z.gipfel,...z.schritte.filter(o=>o.T>=.8).map(o=>o.nr).filter(i=>i!==z.gipfel)],baum=M.spannbaum(P0.length,(a,b)=>Math.hypot(Q[P0[a]].x-Q[P0[b]].x,Q[P0[a]].y-Q[P0[b]].y)),NB=P0.map(()=>[]);for(const e of baum){NB[e.a].push(e.b);NB[e.b].push(e.a)}
  const drin=new Map(),spur=new Map();z.pfade=[];for(const e of Z[z.gipfel]){const k=KA[e.k];k.w=Math.max(k.w,z.hoehe*.8);k.z=z;k.kern=true;drin.set(k.a,-1);drin.set(k.b,-1)}
  const ord=[0],da=new Set(ord);for(let i=0;i<ord.length;i++)for(const j of NB[ord[i]].sort((a,b)=>a-b))if(!da.has(j)){da.add(j);ord.push(j)}
  for(const c of ord.slice(1)){const q=Q[P0[c]];let ziel=-1,best=-1;for(const e of Z[P0[c]])for(const v of[KA[e.k].a,KA[e.k].b]){if(KA[e.k].rand)continue;const d=Math.hypot(EP[v].x-z.x,EP[v].y-z.y)-.6*Math.hypot(EP[v].x-q.x,EP[v].y-q.y);if(d>best){best=d;ziel=v}}
   if(ziel<0)continue;if(!drin.has(ziel)){/* Dijkstra starting from the network that is already broken */
    const D=new Map(),U=new Map(),H=[],rein=(d,v)=>{let i=H.push([d,v])-1;while(i){const p=i-1>>1;if(H[p][0]<=d)break;[H[p],H[i]]=[H[i],H[p]];i=p}},raus=()=>{const o=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let m=2*i+1;if(m>=H.length)break;if(m+1<H.length&&H[m+1][0]<H[m][0])m++;if(H[m][0]>=l[0])break;[H[m],H[i]]=[H[i],H[m]];i=m}}return o};
    for(const v of drin.keys()){D.set(v,0);rein(0,v)}let fertig=-1;while(H.length){const[d,v]=raus();if(d>D.get(v))continue;if(v===ziel){fertig=v;break}for(const k of EP[v].k){const e=KA[k];if(e.rand)continue;const w=e.a===v?e.b:e.a,nd=d+e.l/(.12+e.q);if(nd<(D.get(w)??1/0)){D.set(w,nd);U.set(w,k);rein(nd,w)}}}
    if(fertig<0)continue;for(let v=ziel;!drin.has(v);){const k=U.get(v),e=KA[k];spur.set(v,k);drin.set(v,1);v=e.a===v?e.b:e.a}}
   const t=(Q[P0[c]].o?.T||0),weg=[];for(let v=ziel;spur.has(v);){const k=spur.get(v),e=KA[k];e.w+=t;e.z=z;weg.push([k,e.a===v]);v=e.a===v?e.b:e.a}if(weg.length)z.pfade.push(weg)}}
 /* Bridges: the lightest network between the epicenters (spanning tree over the same graph) shows where two zones would grow together */
 const z0=A.zonen;if(z0.length>1){const naechste=(quelle)=>{const D=new Map(),U=new Map(),H=[];let c=0;const rein=(d,v)=>{let i=H.push([d,v])-1;while(i){const p=i-1>>1;if(H[p][0]<=d)break;[H[p],H[i]]=[H[i],H[p]];i=p}},raus=()=>{const o=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let m=2*i+1;if(m>=H.length)break;if(m+1<H.length&&H[m+1][0]<H[m][0])m++;if(H[m][0]>=l[0])break;[H[m],H[i]]=[H[i],H[m]];i=m}}return o};
   for(const v of quelle){D.set(v,0);rein(0,v)}while(H.length&&c++<9e3){const[d,v]=raus();if(d>D.get(v))continue;for(const k of EP[v].k){const e=KA[k];if(e.rand)continue;const w=e.a===v?e.b:e.a,nd=d+(e.w?.02*e.l:e.l/(.25+e.q));if(nd<(D.get(w)??1/0)){D.set(w,nd);U.set(w,k);rein(nd,w)}}}return{D,U}};
  const tor=z0.map(z=>[...new Set(Z[z.gipfel].flatMap(e=>[KA[e.k].a,KA[e.k].b]))]),W=tor.map(naechste),dist=(i,j)=>Math.min(1e6,...tor[j].map(v=>W[i].D.get(v)??1e6));
  for(const e of M.spannbaum(z0.length,dist)){if(e.d>=1e6)continue;const{D,U}=W[e.a];let v=tor[e.b].reduce((p,q)=>(D.get(q)??1e9)<(D.get(p)??1e9)?q:p);while(U.has(v)){const k=U.get(v),q=KA[k];q.steg=true;v=q.a===v?q.b:q.a}}}
 /* Outline of each zone: all edges with a foreign cell behind them, chained into rings */
 for(const z of A.zonen){const ab=new Map();for(const i of z.zellen)for(const e of Z[i]||[])if(!z.zellen.has(e.j)){const k=KA[e.k],s=e.vor?k.a:k.b;(ab.get(s)||ab.set(s,[]).get(s)).push(e)}
  z.ringe=[];for(const[s,l]of ab)while(l.length){const r=[];let v=s,e;while((e=ab.get(v)?.pop())){r.push(e);v=e.vor?KA[e.k].b:KA[e.k].a;if(v===s)break}if(r.length>2)z.ringe.push(r)}}
 return{EP,KA,Z}});

/* ==================== Branching ==================== */
/* Lichtenberg figure: diffusion-limited growth. Particles wander at random and stick where they touch the crack or a branch.
   This creates trees with the fractal dimension 1.71, as in an electric discharge in glass. K: starting points [x,y] in particle sizes, n particles. V[i] is the particle that i sticks to, W[i] counts what hangs on it. */
const COS=new Float32Array(1024),SIN=new Float32Array(1024);for(let i=0;i<1024;i++){COS[i]=Math.cos(TAU*i/1024);SIN[i]=Math.sin(TAU*i/1024)}
function wuchs(K,n,saat){
 const r=rng(saat),G=640,m=G/2,GA=G>>2,GB=G>>4,Z=new Int32Array(G*G).fill(-1),A=new Uint8Array(GA*GA),B=new Uint8Array(GB*GB),N=n+K.length,XX=new Float32Array(N),YY=new Float32Array(N),V=new Int32Array(N).fill(-1);let R=1,k=0;
 const ein=(x,y,v)=>{const gx=x+m|0,gy=y+m|0;if(gx<20||gy<20||gx>G-20||gy>G-20)return;XX[k]=x;YY[k]=y;V[k]=v;Z[gy*G+gx]=k++;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){A[((gy>>2)+q)*GA+(gx>>2)+p]=1;B[((gy>>4)+q)*GB+(gx>>4)+p]=1}R=Math.max(R,Math.hypot(x,y))};
 for(const[x,y]of K)ein(x,y,-1);const k0=k;let z=0;
 while(k<k0+n&&R<m-24&&z<2.4e6){let i=r()*1024|0,x=(R+3)*COS[i],y=(R+3)*SIN[i];for(;;){z++;const d2=x*x+y*y;i=r()*1024|0;if(d2>(R+5)*(R+5)){const d=Math.sqrt(d2);if(d>R*2.4+40)break;const s=d-R-2;x+=s*COS[i];y+=s*SIN[i];continue}
   const gx=x+m|0,gy=y+m|0;if(gx<2||gy<2||gx>G-3||gy>G-3)break;if(!B[(gy>>4)*GB+(gx>>4)]){x+=15*COS[i];y+=15*SIN[i];continue}if(!A[(gy>>2)*GA+(gx>>2)]){x+=3.6*COS[i];y+=3.6*SIN[i];continue}
   let b=-1,bd=1.1;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const j=Z[(gy+q)*G+gx+p];if(j>=0){const u=XX[j]-x,v=YY[j]-y,e=Math.sqrt(u*u+v*v);if(e<bd){bd=e;b=j}}}
   if(b>=0){const e=bd||1;ein(XX[b]+(x-XX[b])/e,YY[b]+(y-YY[b])/e,b);break}
   x+=1.2*COS[i];y+=1.2*SIN[i]}}
 const W=new Int32Array(k).fill(1);for(let i=k-1;i>=k0;i--)if(V[i]>=0)W[V[i]]+=W[i];
 return{X:XX,Y:YY,V,W,k0,n:k}}

/* ==================== Image: fixed layers ==================== */
const SCHRIFT=(g,n,fett=500)=>{g.font=`${fett} ${n}px "JetBrains Mono",Zeichen,monospace`};
/* Collects points of light by color and strength and paints them in one go */
function punkte(){const T=new Map();return{leer(){T.clear()},setz(x,y,farbe,a,r=1){const q=Math.max(1,Math.min(12,Math.round(a*12))),k=farbe+'|'+q+'|'+r;let l=T.get(k);if(!l)T.set(k,l=[]);l.push(x,y)},
 male(g,fe=1){for(const[k,l]of T){const[f,a,r]=k.split('|');g.fillStyle=f;g.globalAlpha=a/12;const n=r*fe;g.beginPath();for(let i=0;i<l.length;i+=2)g.rect(l[i]-n/2,l[i+1]-n/2,n,n);g.fill()}g.globalAlpha=1}}}
const zug=(g,L,vor=true)=>{if(vor)for(let i=1;i<L.length;i++)g.lineTo(L[i][0],L[i][1]);else for(let i=L.length-2;i>=0;i--)g.lineTo(L[i][0],L[i][1])};
/* Walks along a polyline in fixed steps: f(x,y,nx,ny,weg) */
const ablauf=(L,schritt,f,start=0)=>{let rest=start,weg=0;for(let i=1;i<L.length;i++){const[ax,ay]=L[i-1],[bx,by]=L[i],l=Math.hypot(bx-ax,by-ay);if(!l)continue;const ux=(bx-ax)/l,uy=(by-ay)/l;while(rest<=l){f(ax+ux*rest,ay+uy*rest,-uy,ux,weg+rest);rest+=schritt}rest-=l;weg+=l}return weg};
/* Polyline shifted sideways */
const versetzt=(L,d)=>L.map((p,i)=>{const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[p[0]-(b[1]-a[1])/l*d,p[1]+(b[0]-a[0])/l*d]});

function baue(m,B,K){
 const A=m.A,R=m.R,f=Look.f,mob=B.mobil,eng=B.w<620,p0={x:mob?22:eng?92:100,y:mob?22:30},p1={x:B.w-(mob?7:16),y:B.h-(mob?48:60)},sx=(p1.x-p0.x)/BR,sy=(p1.y-p0.y)/HO,X=x=>p0.x+x*sx,Y=y=>p0.y+y*sy,s=Math.sqrt(sx*sy);
 Object.assign(m,{X,Y,s,p0,p1,mob,eng,lage:B.w+'x'+B.h,nah:null});
 const farbe=i=>f.bereich[i]||f.a,D=B.D;
 m.punkte=A.S.map(o=>({id:o.id,i:o.i,x:X(o.x),y:Y(o.y),r:o.T>=AB?4.5:o.T>0?3.4:2.6,titel:o.s.titel,o,get tip(){return o.s.titel+'\n'+K.namen[o.i]+(o.s.datum?', '+fD(o.s.datum):', no date')+(o.T?`\nTension ${fz(o.T)}: `+o.G.slice(0,3).map(g=>g.text).join(', '):'\nNo tension')}}));
 m.nach=new Map(m.punkte.map(p=>[p.id,p]));
 /* Fractal edges: roughness and amplitude follow the tension (Hurst exponent 0.92 calm to 0.42 jagged) */
 for(const e of R.KA){const a=R.EP[e.a],b=R.EP[e.b],l=e.l*s,q=e.w?Math.max(.62,e.q):e.q;e.L=M.bruchlinie([X(a.x),Y(a.y)],[X(b.x),Y(b.y)],.92-.5*q,clamp(Math.ceil(Math.log2(Math.max(2,l/3.2))),1,5),hash(e.i+'/'+e.j),.05+.13*q)}
 const scherbe=A.V.map((v,i)=>{const z=R.Z[i];if(!z||z.length<3)return null;const p=new Path2D();z.forEach((e,k)=>{const L=R.KA[e.k].L;if(!k){const q=e.vor?L[0]:L[L.length-1];p.moveTo(q[0],q[1])}zug(p,L,e.vor)});p.closePath();return p});
 m.silhouette=new Path2D();for(const p of scherbe)if(p)m.silhouette.addPath(p);
 const zeile=y=>A.Z.findIndex(z=>y<z.y1),blass=o=>K.reihe>=0&&o!==K.reihe;

 /* All fixed layers for one view {z magnification, x, y}. When zooming in they are redrawn sharply for the visible part. */
 m.schichten=v=>{const aus={},fe=1/Math.sqrt(v.z),zi=Math.min(5,Math.ceil(D*v.z)),neu=()=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(B.w*D));c.height=Math.max(1,Math.round((v.z===1?B.h:B.H)*D));const g=c.getContext('2d');g.setTransform(D*v.z,0,0,D*v.z,D*v.x,D*v.y);g.lineCap=g.lineJoin='round';return[c,g]};
 /* Layer 1: calm plate. Each shard carries the dot pattern of its area, calm borders are fine dots. */
 {const[c,g]=neu(),P1=punkte();aus.platte=c;
  A.V.forEach((v,i)=>{const p=scherbe[i];if(!p)return;const q=A.Q[i],b=q.o?q.o.i:Math.max(0,zeile(q.y));g.globalAlpha=.78;g.fillStyle=f.dunkel;g.fill(p);
   const w=(q.o?.36+.4*(1-Math.exp(-q.o.T/4)):.2)*(A.zonen.length?1:1.7);g.globalAlpha=blass(b)?w*.4:w;/* Each shard lies a little differently: the pattern is rotated and shifted per cell, which brings out the facets */
   const h0=hash(q.o?q.o.id:'g'+Math.round(q.x)+'/'+Math.round(q.y)),mu=Muster.fuellung(g,b,farbe(b),(mob?22:28)*zi,.72*fe),w0=((h0%1000)/1000-.5)*1.15,cw=Math.cos(w0)/zi,sw=Math.sin(w0)/zi;mu.setTransform(new DOMMatrix([cw,sw,-sw,cw,X(q.x),Y(q.y)]));g.globalAlpha*=.62+.76*((h0>>10)%100)/100;
   g.fillStyle=mu;g.fill(p);if(q.o){g.globalAlpha=.8;g.fillStyle=f.dunkel;g.beginPath();g.arc(X(q.x),Y(q.y),(mob?4:6)*fe,0,TAU);g.fill()}});
  g.globalAlpha=1;
  for(const e of R.KA){const st=e.q;if(e.rand){g.strokeStyle=f.a;g.lineWidth=fe*(1);g.globalAlpha=.34;g.beginPath();g.moveTo(e.L[0][0],e.L[0][1]);zug(g,e.L);g.stroke();
    /* Edge of the plate: its thickness, shifted downward */
    const u=Math.abs(e.L[0][0]-e.L[e.L.length-1][0])>2;if(u){g.globalAlpha=.16;g.beginPath();g.moveTo(e.L[0][0],e.L[0][1]+5);for(const q of e.L.slice(1))g.lineTo(q[0],q[1]+5);g.stroke()}}
   else if(st<.3)ablauf(e.L,mob?4.4:5.2,(x,y)=>P1.setz(x,y,f.kante,.6+.4*st),2.6)}
  P1.male(g,fe)}

 /* Layer 2: the light. Hairline cracks, fracture veins, stray light on the glass, contour lines of the tension. */
 {const[c,g]=neu(),P1=punkte(),r=rng(99);aus.licht=c;
  /* Contour lines of the field, as rows of dots */
  const nx=112,ny=98,F=M.dichte(A.S.filter(o=>o.T>0).map(o=>({x:o.x,y:o.y,g:o.T})),{x0:0,y0:0,x1:BR,y1:HO},nx,ny,SX,SY);
  for(const[st,a]of[[AB,.3],[AB*2,.42],[AB*3.4,.55]])for(const[x1,y1,x2,y2]of M.isolinien(F,nx,ny,{x0:0,y0:0,x1:BR,y1:HO},st)){const a1=[X(x1),Y(y1)],b1=[X(x2),Y(y2)];ablauf([a1,b1],3.6,(x,y)=>P1.setz(x,y,f.a,a),r()*3)}
  P1.male(g,fe);
  P1.leer();const wm=Math.max(15,...R.KA.map(e=>e.w)),rad=e=>Math.max(1.1,(mob?5:8.5)*Math.sqrt(e.w/wm));
  /* Branching: trees grow from the cracks of each zone into the glass, about one particle per hundredth of tension */
  g.save();g.clip(m.silhouette);
  const vorrat=A.zonen.reduce((a,z,k)=>a+Math.min(k?1300:2200,100*z.summe),0),teil=Math.min(1,(mob?3200:6200)/vorrat);
  A.zonen.forEach((z,k)=>{const st=mob?1.35:1.9,K0=[],E2=new Set([...R.Z[z.gipfel].map(e=>e.k),...z.pfade.flatMap(w=>w.map(e=>e[0]))]);for(const i of E2)ablauf(R.KA[i].L,st,(x,y)=>K0.push([(x-X(z.x))/st,(y-Y(z.y))/st]));
   const D2=z.wuchs=z.wuchs?.lage===m.lage?z.wuchs:Object.assign(wuchs(K0,Math.round(Math.min(k?1300:2200,100*z.summe)*teil*(mob?.75:1)),hash(z.schritte[0].id)),{lage:m.lage}),x0=X(z.x),y0=Y(z.y),st2=[[0,2,.34,.55],[2,8,.5,.7],[8,40,.72,.9],[40,1e9,.95,1.25]];
   for(const[u,o,a,b]of st2){g.beginPath();for(let i=D2.k0;i<D2.n;i++){const w=D2.W[i],v=D2.V[i];if(w<=u||w>o)continue;g.moveTo(x0+D2.X[v]*st,y0+D2.Y[v]*st);g.lineTo(x0+D2.X[i]*st,y0+D2.Y[i]*st)}g.strokeStyle=o>40?f.hell:f.a;g.globalAlpha=a;g.lineWidth=fe*(b);g.stroke()}
   for(let i=D2.k0;i<D2.n;i++)if(D2.W[i]===1)P1.setz(x0+D2.X[i]*st,y0+D2.Y[i]*st,(i&3)?f.a:f.rot,.7,1.2)});
  P1.male(g,fe);P1.leer();g.restore();
  /* Hairline cracks: every tense border opens a little */
  g.lineCap='round';
  for(const e of R.KA){if(e.rand||e.w||e.q<.3)continue;const q=(e.q-.3)/.7;g.strokeStyle=f.dunkel;g.globalAlpha=.9;g.lineWidth=fe*(1.4+2*q);g.beginPath();g.moveTo(e.L[0][0],e.L[0][1]);zug(g,e.L);g.stroke();g.strokeStyle=f.a;g.lineWidth=fe*(.6+.5*q);g.globalAlpha=.24+.5*q;g.stroke()}
  /* Fracture veins: black gap, bright edges, fine threads inside */
  for(const e of R.KA){if(!e.steg||e.w)continue;const q=clamp(e.q*1.4);g.strokeStyle=f.dunkel;g.globalAlpha=.9;g.lineWidth=fe*(3);g.beginPath();g.moveTo(e.L[0][0],e.L[0][1]);zug(g,e.L);g.stroke();g.strokeStyle=f.hell;g.lineWidth=fe*(.8+.4*q);g.globalAlpha=.34+.4*q;g.stroke();ablauf(e.L,2.2,(x,y,a,b)=>{const d=(r()+r()-1)*9;P1.setz(x+a*d,y+b*d,f.a,.25+.45*q)})}
  const adern=R.KA.filter(e=>e.w&&!e.rand).sort((a,b)=>a.w-b.w);
  for(const e of adern){const w=rad(e);g.globalAlpha=1;g.strokeStyle=f.dunkel;g.lineWidth=fe*(w+3);g.beginPath();g.moveTo(e.L[0][0],e.L[0][1]);zug(g,e.L);g.stroke()}
  P1.male(g,fe);const P2=punkte();
  for(const e of adern){const w=rad(e),n=Math.max(1,Math.round(w/1.5)),a=[X(R.EP[e.a].x),Y(R.EP[e.a].y)],b=[X(R.EP[e.b].x),Y(R.EP[e.b].y)];
   for(const v of[-1,1]){const L=versetzt(e.L,v*(w/2+.9));g.strokeStyle=f.a;g.lineWidth=fe*(.8);g.globalAlpha=.5;g.beginPath();g.moveTo(L[0][0],L[0][1]);zug(g,L);g.stroke()}
   for(let k=0;k<n;k++){const L=k?M.bruchlinie(a,b,.45,Math.max(2,Math.round(Math.log2(e.L.length-1))),hash(e.i+'/'+e.j+'/'+k),.07+.008*w).map((p,i,l)=>{const q=e.L[Math.round(i/(l.length-1)*(e.L.length-1))],t=.35;return[mix(q[0],p[0],t),mix(q[1],p[1],t)]}):e.L;
    g.strokeStyle=k?(k%3?f.rot:f.a):f.hell;g.lineWidth=fe*(k?.7:.9+w*.07);g.globalAlpha=k?.75:.95;g.beginPath();g.moveTo(L[0][0],L[0][1]);zug(g,L);g.stroke()}
   /* Stray light: dots fall from the crack onto the glass, distance distributed exponentially */
   const sig=(3+w*2.6)*(mob?.7:1);ablauf(e.L,(mob?1.6:1)/(1+w*.32),(x,y,nx_,ny_)=>{const d=-Math.log(1-r()*.985)*sig,v=r()<.5?-1:1,t=d/sig;P2.setz(x+nx_*d*v+(r()-.5)*2,y+ny_*d*v+(r()-.5)*2,t<.5?f.hell:t<1.35?f.rot:f.a,Math.max(.12,.85*Math.exp(-.62*t)),t<.4&&r()<.3?1.5:1)})}
  /* Glow at the epicenter: golden spiral, the higher the peak, the wider */
  for(const z of A.zonen){const R1=(9+8.5*Math.sqrt(z.hoehe))*(mob?.62:1);for(const p of M.phyllotaxis(Math.round(R1*R1*.085),R1,z.nr)){const d=p.r/R1;P2.setz(X(z.x)+p.x,Y(z.y)+p.y,d<.3?f.hell:f.rot,.95*Math.pow(1-d,1.1)+.06,d<.5?1.7:1.2)}}
  P2.male(g,fe)}
 {const[c,g]=neu();aus.rand=c;achse(m,B,K,g,v.z===1)}
 return aus};
 /* Outlines of the zones and areas to click */
 m.zonen=[];for(const z of A.zonen){const V=z.ringe.map(r=>{const V=[];for(const e of r){const L=R.KA[e.k].L,l=e.vor?L:L.slice().reverse();V.push(...l.slice(1))}return V}).sort((a,b)=>Math.abs(M.flaeche(b))-Math.abs(M.flaeche(a)));z.pfad=new Path2D();for(const v of V){v.forEach((q,i)=>i?z.pfad.lineTo(q[0],q[1]):z.pfad.moveTo(q[0],q[1]));z.pfad.closePath()}
  z.px=X(z.x);z.py=Y(z.y);z.rand=V;if(V[0])m.zonen.push({id:z.id,poly:V[0],titel:z.name,tip:`Zone ${z.nr}: ${z.name}\n${kurzGrund(z)}`})}
 /* Paths of the points of light: from the crack tips to the epicenter */
 for(const z of A.zonen)z.wege=z.pfade.map(w=>{const L=[];for(const[k,ab]of w){const l=R.KA[k].L,q=ab?l.slice().reverse():l;L.push(...(L.length?q.slice(1):q))}const S=[0];for(let i=1;i<L.length;i++)S.push(S[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));return{L,S,l:S[S.length-1]}}).filter(w=>w.l>14).sort((a,b)=>b.l-a.l).slice(0,mob?5:9);
 Object.assign(m,m.schichten({z:1,x:0,y:0}));schilder(m,B,K)}
const kurzGrund=z=>{const n=z.liste.length,g=z.gruende[0];return`${pl(n,'step','steps')}${g?', '+(n>1?g.n+' ':'')+GRUND[g.art].kurz:''}`};

/* Time axis, row names and load bars as a fixed layer */
function achse(m,B,K,g,erst){
 const A=m.A,f=Look.f,{X,Y,mob,eng,p0,p1}=m,gr=11,T=A.TE.zeit,zx=t=>X(mix(T.x0+26,T.x1-26,t));
 SCHRIFT(g,gr);g.textBaseline='middle';
 A.Z.forEach((z,i)=>{const y=(Y(z.y0)+Y(z.y1))/2,an=K.reihe<0||K.reihe===i,q=mob?11:13;g.globalAlpha=an?1:.35;
  if(mob){g.save();g.translate(10,y);g.rotate(-Math.PI/2);g.textAlign='center';g.fillStyle=f.matt;const n=K.namen.length>6?K.kurz[i].replace('.',''):K.namen[i].split(' ').pop().replace(/^./,c=>c.toUpperCase());g.fillText(g.measureText(n).width<Y(z.y1)-Y(z.y0)-4?n:n.slice(0,Math.max(1,Math.floor((Y(z.y1)-Y(z.y0)-10)/6.1)))+'.',0,0);g.restore()}
  else{g.textAlign='right';g.fillStyle=an&&K.reihe===i?f.hell:f.matt;/* Many rows: one line per name */const vi=K.namen.length>6,ho=Y(z.y1)-Y(z.y0),wo=K.namen[i].split(' ').map(t=>t.length>11?t.slice(0,10)+'.':t),w=vi&&wo.length*14+18>ho?[K.kurz[i]]:wo,x=p0.x-12;if(vi&&ho<34){g.fillText(w[0],x,y);return}w.forEach((t,k)=>g.fillText(t,x,y+(k-(w.length-1)/2)*14-8));g.fillStyle=Muster.fuellung(g,i,f.bereich[i],20,1.1);g.save();g.translate(x-34,y+(w.length-1)*7+3);g.fillRect(0,0,34,10);g.restore()}});
 g.globalAlpha=1;g.textAlign='center';g.fillStyle=f.matt;
 const kopf=(t,tx)=>{if(!t)return;const w=X(t.x1)-X(t.x0),x=(X(t.x0)+X(t.x1))/2;if(g.measureText(tx).width<w+16)g.fillText(tx,clamp(x,0,B.w-g.measureText(tx).width/2-2),p0.y-(mob?10:16))};
 kopf(A.TE.alt,'before today');kopf(A.TE.ohne,'no date');
 const jetzt=K.von===K.heute;if(jetzt){g.fillStyle=f.hell;g.textAlign='left';g.fillText('today',X(T.x0)+2,p0.y-(mob?10:16));g.fillStyle=f.matt}
 if(A.danach&&!mob){g.textAlign='right';const t=`${A.danach} later`;g.fillText(t,X(T.x1)-4,p0.y-16)}
 /* Periods: date and demand against free hours */
 const n=A.L.length,bw=(zx(1)-zx(0))/n,mx=Math.max(1,...A.L.map(l=>Math.max(l.frei,l.bedarf))),hoch=mob?14:24,y0=p1.y+(mob?9:12)+hoch;
 g.textAlign='center';const je=Math.ceil((g.measureText('28 Dec').width+10)/bw);
 A.L.forEach((l,j)=>{const x=zx(j/n),y=v=>y0-hoch*v/mx,b=bw-Math.min(4,bw*.18);
  g.globalAlpha=.8;g.strokeStyle=f.kante;g.lineWidth=1;if(l.frei>0){g.beginPath();g.moveTo(x,y0);g.lineTo(x,y(l.frei));g.lineTo(x+b,y(l.frei));g.lineTo(x+b,y0);g.stroke()}
  g.globalAlpha=1;for(let yy=y0-1.5;yy>y(l.bedarf);yy-=3)for(let xx=x+2.5;xx<x+b-1;xx+=3){g.fillStyle=yy<y(l.frei)&&l.voll?f.rot:f.a;g.fillRect(xx-.8,yy-.8,1.6,1.6)}
  if(erst)m.zonen.push({id:'ab'+j,poly:[[x,y0-hoch-3],[x+b,y0-hoch-3],[x+b,y0+16],[x,y0+16]],titel:'',tip:`${zr(l)}\n${l.vorbei?'Past':`${std(l.bedarf)} needed, ${std(l.frei)} free`}${l.ohne?`\n${pl(l.ohne,'step','steps')} without an estimate`:''}`});
  if(j%je===0){const t=fDk(l.a),w=g.measureText(t).width;g.fillStyle=l.voll?f.rot:f.matt;g.fillText(t,clamp(x+(bw>w?b/2:0),w/2+2,B.w-w/2-2),y0+(mob?8:11))}});
 if(!mob){g.textAlign='right';g.fillStyle=f.matt;g.fillText('Hours',p0.x-12,y0-hoch/2)}}

/* Labels of the zones: free space close to the epicenter, no overlap */
function schilder(m,B,K){
 const c=document.createElement('canvas').getContext('2d'),belegt=[],heiss=m.punkte.filter(p=>p.o.T>=AB),max=3,riss=[];for(const e of m.R.KA)if(e.w)ablauf(e.L,11,(x,y)=>riss.push([x,y]),4);m.schild=[];
 m.A.zonen.forEach((z,k)=>{z.gross=k<max;const L=z.gross?[z.wo,z.wann,k||m.mob?'':kurzGrund(z)].filter(Boolean):[];SCHRIFT(c,11);
  if(z.gross&&c.measureText(L[0]).width>190&&/ and /.test(L[0])){const[a,b]=L[0].split(' and ');L.splice(0,1,a+' and',b)}
  const w=z.gross?Math.max(...L.map(t=>c.measureText(t).width))+(m.mob?26:34):18,hh=z.gross?L.length*(m.mob?14:15)+8:18;let best=null,bw=1/0;
  for(const r of z.gross?[34,52,74,100,130,165,205,250]:[14,20,28])for(let a=0;a<16;a++){const wi=a/16*TAU+.2,x=clamp(z.px+Math.cos(wi)*(r+w/2)-w/2,m.p0.x-4,B.w-w-6),y=clamp(z.py+Math.sin(wi)*(r+hh/2)-hh/2,m.p0.y,m.p1.y-hh);let ko=r*(m.mob?1.05:.62);const kx=clamp(z.px,x,x+w),ky=clamp(z.py,y,y+hh),ll=(kx-z.px)**2+(ky-z.py)**2||1;for(const o of m.A.zonen)if(o!==z){const t=clamp(((o.px-z.px)*(kx-z.px)+(o.py-z.py)*(ky-z.py))/ll);if(Math.hypot(z.px+t*(kx-z.px)-o.px,z.py+t*(ky-z.py)-o.py)<15)ko+=170}
   if(z.px>x-10&&z.px<x+w+10&&z.py>y-10&&z.py<y+hh+10)ko+=900;for(const b of belegt)if(x<b.x+b.w+6&&x+w+6>b.x&&y<b.y+b.h+6&&y+hh+6>b.y)ko+=2500;for(const p of heiss)if(p.x>x-5&&p.x<x+w+5&&p.y>y-5&&p.y<y+hh+5)ko+=60;for(const p of m.punkte)if(p.x>x&&p.x<x+w&&p.y>y&&p.y<y+hh)ko+=5;for(const q of riss)if(q[0]>x-3&&q[0]<x+w+3&&q[1]>y-3&&q[1]<y+hh+3)ko+=z.gross?52:20;if(z.gross)for(let i=0;i<5;i++)for(let j=0;j<3;j++)ko+=9*m.A.feld((x+w*i/4-m.p0.x)/(m.X(1)-m.X(0)),(y+hh*j/2-m.p0.y)/(m.Y(1)-m.Y(0)));for(const o of m.A.zonen)if(o!==z&&o.px>x-12&&o.px<x+w+12&&o.py>y-12&&o.py<y+hh+12)ko+=700;
   if(ko<bw){bw=ko;best={x,y,w,h:hh}}}
  if(!z.gross&&bw>2000)return;belegt.push(best);m.schild.push({z,L,...best})})}

/* ==================== Selection ==================== */
/* Which steps a selection highlights: zone, period, reason or a step with everything that depends on it */
function betont(m,wahl){
 if(!wahl)return null;const A=m.A;if(m.merk?.wahl===wahl)return m.merk;let r=null;
 const z=A.zonen.find(z=>z.id===wahl),ab=/^ab(\d+)$/.exec(wahl),gr=/^grund-(\w+)$/.exec(wahl);
 if(z)r={art:'zone',z,ids:new Set(z.schritte.map(o=>o.id))};
 else if(ab)r={art:'abschnitt',j:+ab[1],ids:new Set(A.S.filter(o=>o.s.datum&&m.K.in(o.s.datum)===+ab[1]).map(o=>o.id))};
 else if(gr)r={art:'grund',g:gr[1],ids:new Set(A.S.filter(o=>o.G.some(g=>g.art===gr[1])).map(o=>o.id))};
 else{const F=A.N.folge.get(wahl)||[],ids=new Set([wahl,...F]),kanten=[];for(const id of ids)for(const b of A.N.direkt.get(id)||[])if(ids.has(b))kanten.push([id,b]);const s=m.K.alle.find(s=>s.id===wahl);r={art:'schritt',id:wahl,ids,kanten,vor:s?s.wartet.filter(v=>m.nach.has(v)):[],fern:F.filter(id=>!m.nach.has(id)).length}}
 r.wahl=wahl;m.merk=r;return r}
/* Arc between two points, slightly curved upward */
const bogen=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,k=Math.min(46,l*.22);return[(a.x+b.x)/2+dy/l*k*(dx<0?-1:1),(a.y+b.y)/2-Math.abs(dx)/l*k,l]};

/* ==================== Image: one frame ==================== */
/* View: from 1.2 times magnification the layers are redrawn sharply for the visible part as soon as the image stands still */
function sicht(g,m,B,t,f){const T=g.getTransform(),q=B.D*f.fein,v={z:T.a/q,x:T.e/q,y:T.f/q},alt={z:v.z,platte:m.platte,licht:m.licht,rand:m.rand};if(v.z<1.2||f.auf<1){m.nah=null;return alt}
 const k=[v.z,v.x,v.y].map(n=>n.toFixed(2)).join();if(m.nah?.k!==k){if(k===m.sk&&(f.ruhig||Math.abs(t-m.st)>.16)||f.ruhig&&v.z!==m.sz)m.nah={k,z:v.z,scharf:true,...m.schichten(v)};if(k!==m.sk){m.sk=k;m.st=t}m.sz=v.z}
 return m.nah?.k===k?m.nah:alt}
function male(g,m,B,t,f){
 const A=m.A,F=f.f,auf=f.auf,w=betont(m,f.wahl),reihe=f.reihe,sch=sicht(g,m,B,t,f),fe=1/Math.sqrt(sch.z),ganz=(c,a)=>{if(a<=0)return;g.globalAlpha=a;if(sch.scharf){g.save();g.setTransform(B.D*f.fein,0,0,B.D*f.fein,0,0);g.drawImage(c,0,0,B.w,B.H);g.restore()}else if(bb&&c!==sch.rand){const D=c.width/B.w;for(const b of bb.l)g.drawImage(c,0,b.y0*D,c.width,(b.y1-b.y0)*D,b.dx,b.y0+b.dy,B.w,b.y1-b.y0)}else g.drawImage(c,0,0,B.w,B.h)},e=f.e,bb=e&&baender(m,B,e),nx=f.neig.x,ny=f.neig.y,schief=nx||ny;
 const still=e?mix(1,.42,clamp(e.p*1.6)):1;
 ganz(sch.platte,Math.min(1,auf*1.6)*(w?.6:1)*still);ganz(sch.rand,auf);
 /* Tilt: below the glass lies the same crack once more, deeper. The hand sees how far down it goes. */
 if(schief&&auf>=1&&!w)for(const k of[1,.5]){g.save();g.translate(nx*(m.mob?13:18)*k,ny*(m.mob?13:18)*k);ganz(sch.licht,.32*still);g.restore()}
 /* On opening, the break runs through the plate starting from the epicenters */
 const rad=Math.hypot(B.w,B.h)*.75;if(auf<1&&A.zonen.length){g.save();g.beginPath();for(const z of A.zonen){const r=rad*Math.pow(auf,1.7);g.moveTo(z.px+r,z.py);g.arc(z.px,z.py,r,0,TAU)}g.clip();ganz(sch.licht,1);g.restore()}
 else if(w){ganz(sch.licht,w.art==='zone'?.22:.3);if(w.art==='zone'){g.save();g.clip(w.z.pfad,'evenodd');ganz(sch.licht,1);g.restore()}}
 else ganz(sch.licht,(A.zonen.length?1:auf)*(e?mix(1,.5,clamp(e.p*1.6)):1));
 /* Intact plate: a strip of light moves slowly across the glass */
 if(!A.zonen.length&&A.S.length+1){const q=f.ruhig?.42:(t/19)%1,x=mix(-.3,1.1,q)*B.w,b=B.w*.16;g.save();g.beginPath();g.moveTo(x,0);g.lineTo(x+b,0);g.lineTo(x+b-B.h*.35,B.h);g.lineTo(x-B.h*.35,B.h);g.closePath();g.clip();g.globalCompositeOperation='lighter';ganz(sch.platte,auf*.9*Math.sin(Math.PI*clamp(q)));g.restore()}
 g.globalAlpha=1;
 const nur=z=>!w||w.art==='zone'&&w.z===z?1:.25;
 /* Outline of the zones, stronger when hovering and selecting */
 for(const z of A.zonen){const an=f.hover===z.id||w?.z===z;if(!an)continue;g.globalAlpha=auf*(w?.z===z?.95:.6);g.strokeStyle=F.hell;g.lineWidth=1.2;g.setLineDash([2,3]);g.stroke(z.pfad);g.setLineDash([])}
 /* Tremor: rings of dots run slowly outward from the epicenter, as far as the zone is strong */
 g.fillStyle=F.a;A.zonen.slice(0,m.mob?2:5).forEach((z,k)=>{const R=(26+15*Math.sqrt(z.hoehe))*(m.mob?.6:1),ph=(t/13+k*.31)%1,r=8+R*ph,n=Math.round(TAU*r/6);g.globalAlpha=auf*.6*(1-ph)*nur(z);g.beginPath();for(let i=0;i<n;i++){const a=TAU*i/n+k;g.rect(z.px+r*Math.cos(a)-.7,z.py+r*Math.sin(a)-.7,1.4,1.4)}g.fill()});
 /* Points of light travel through the cracks to the epicenter */
 for(const z of A.zonen){const n0=nur(z)*auf;for(let k=0;k<z.wege.length;k++){const e=z.wege[k],n=clamp(Math.round(e.l/150),1,3);for(let i=0;i<n;i++){let d=(t*(m.mob?14:20)+(i+((k*.618)%1))*e.l/n)%e.l,j=1;while(j<e.S.length-1&&e.S[j]<d)j++;const q=(d-e.S[j-1])/Math.max(.01,e.S[j]-e.S[j-1]),x=mix(e.L[j-1][0],e.L[j][0],q),y=mix(e.L[j-1][1],e.L[j][1],q),v=Math.min(1,d/14,(e.l-d)/8+.3);g.globalAlpha=n0*v;g.fillStyle=F.hell;g.beginPath();g.arc(x,y,(m.mob?1.1:1.5)*fe,0,TAU);g.fill()}}}
 /* Steps: calm ones are small dots, the ring of tense steps shows their tension (full at 10) */
 for(const p0 of m.punkte){const p=bb?bb.von(p0):p0,o=p0.o,aus=w&&!w.ids.has(p0.id)||reihe>=0&&p0.i!==reihe,a=auf*(aus?.28:1),stark=o.T>=AB;
  if(!o.T){g.globalAlpha=a*.85;g.fillStyle=F.bereich[p.i];g.beginPath();g.arc(p.x,p.y,(m.mob?1.7:2.4)*fe,0,TAU);g.fill();continue}
  const r=(stark?4.8:3.4)*(m.mob?.8:1)*fe;g.globalAlpha=a*.9;g.fillStyle=F.dunkel;g.beginPath();g.arc(p.x,p.y,r+1.4*fe,0,TAU);g.fill();
  g.globalAlpha=a;g.fillStyle=stark?F.hell:F.bereich[p.i];g.beginPath();g.arc(p.x,p.y,(stark?2:1.6)*fe,0,TAU);g.fill();
  g.strokeStyle=o.hart?F.rot:F.a;g.lineWidth=(stark?1.6:1.1)*fe;g.beginPath();g.arc(p.x,p.y,r,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,o.T/10));g.stroke()}
 if(w)auswahl(g,m,B,t,f,w);
 if(e)einsturz(g,m,B,t,f,bb);
 if(f.hover&&m.nach.has(f.hover)){const p=m.nach.get(f.hover);g.globalAlpha=1;g.strokeStyle=F.hell;g.lineWidth=1.2;g.beginPath();g.arc(p.x,p.y,9,0,TAU);g.stroke()}
 if(!e||w)schrift(g,m,B,f,w)}
function auswahl(g,m,B,t,f,w){
 const F=f.f,a=f.auf;
 if(w.art==='schritt'){const p=m.nach.get(w.id);
  for(const[x,y]of w.kanten){const s=m.nach.get(x),z=m.nach.get(y);if(!s||!z)continue;const[cx,cy,l]=bogen(s,z),n=Math.max(4,Math.round(l/6));g.fillStyle=F.gold;for(let i=0;i<=n;i++){const q=i/n,u=1-q,x1=u*u*s.x+2*u*q*cx+q*q*z.x,y1=u*u*s.y+2*u*q*cy+q*q*z.y,h=.4+.6*Math.pow(.5+.5*Math.cos(TAU*(q*l/90-t*.35)),4);g.globalAlpha=a*h;g.fillRect(x1-.9,y1-.9,1.8,1.8)}}
  for(const v of w.vor){const s=m.nach.get(v);if(!s||!p)continue;const[cx,cy]=bogen(s,p);g.globalAlpha=a*.7;g.strokeStyle=F.matt;g.lineWidth=1;g.setLineDash([1,4]);g.beginPath();g.moveTo(s.x,s.y);g.quadraticCurveTo(cx,cy,p.x,p.y);g.stroke();g.setLineDash([])}
  g.strokeStyle=F.gold;g.lineWidth=1.3;for(const id of w.ids){const q=m.nach.get(id);if(!q||q===p)continue;g.globalAlpha=a;g.beginPath();g.arc(q.x,q.y,7,0,TAU);g.stroke()}
  if(p){g.globalAlpha=a;g.strokeStyle=F.hell;g.lineWidth=1.6;for(let k=0;k<3;k++){const w0=TAU*k/3-Math.PI/2;g.beginPath();g.arc(p.x,p.y,12,w0+.25,w0+TAU/3-.25);g.stroke()}}}
 else if(w.art!=='zone'){g.strokeStyle=F.hell;g.lineWidth=1.2;for(const id of w.ids){const q=m.nach.get(id);if(!q||f.reihe>=0&&q.i!==f.reihe)continue;g.globalAlpha=a;g.beginPath();g.arc(q.x,q.y,8,0,TAU);g.stroke()}}}
function kasten(g,F,x,y,w,h,a){g.globalAlpha=a;g.fillStyle=F.dunkel;g.fillRect(x,y,w,h)}
function schrift(g,m,B,f,w){
 const z0=g.getTransform().a/B.D/f.fein,zq=z0>1.05?Math.pow(z0,-.75):1,um=(x,y)=>{g.save();g.translate(x,y);g.scale(zq,zq);g.translate(-x,-y)},F=f.f,a=f.auf,gr=11,zl=m.mob?14:15;g.textBaseline='middle';
 for(const s of m.schild){const z=s.z,an=!w||w.z===z,al=a*(an?1:.3);
  if(w&&w.art!=='zone')continue;
  if(!s.L.length){um(z.px,z.py);kasten(g,F,s.x,s.y,s.w,s.h,al*.85);g.globalAlpha=al;g.fillStyle=F.hell;g.textAlign='center';SCHRIFT(g,gr+1,700);g.fillText(z.nr,s.x+s.w/2,s.y+s.h/2+.5);g.restore();continue}
  const kx=clamp(z.px,s.x,s.x+s.w),ky=clamp(z.py,s.y,s.y+s.h),d=Math.hypot(kx-z.px,ky-z.py)||1;g.globalAlpha=al*.9;g.strokeStyle=F.hell;g.lineWidth=zq;g.beginPath();g.moveTo(z.px+(kx-z.px)/d*9,z.py+(ky-z.py)/d*9);g.lineTo(kx,ky);g.stroke();um(kx,ky);
  kasten(g,F,s.x,s.y,s.w,s.h,al*.86);g.globalAlpha=al;g.fillStyle=F.rot;g.fillRect(s.x,s.y,2,s.h);
  g.textAlign='left';g.fillStyle=F.hell;SCHRIFT(g,m.mob?15:20,700);g.fillText(z.nr,s.x+8,s.y+(m.mob?12:15));
  const x=s.x+(m.mob?22:28);s.L.forEach((t,i)=>{const leise=t===z.wann||i===s.L.length-1&&t!==z.wo;SCHRIFT(g,gr,leise?400:600);g.fillStyle=leise?F.matt:F.hell;g.fillText(t,x,s.y+4+zl*(i+.5))});g.restore()}
 const p=w?.art==='schritt'&&m.nach.get(w.id);
 if(p){um(p.x,p.y);const n=w.ids.size-1;SCHRIFT(g,gr,600);const L=[kuerze(g,p.titel,m.mob?170:250)];if(n)L.push(`${pl(n,'step depends','steps depend')} on it${w.fern?`, ${w.fern} outside`:''}`);else if(p.o.T)L.push('Tension '+fN(p.o.T,1));
  const b=Math.max(...L.map(t=>g.measureText(t).width))+14,hh=L.length*zl+8,[x,y]=freierPlatz(m,B,p,b,hh,[...w.ids,...w.vor].map(id=>m.nach.get(id)).filter(q=>q&&q!==p));kasten(g,F,x,y,b,hh,a*.9);g.globalAlpha=a;g.fillStyle=F.gold;g.fillRect(x,y,2,hh);g.textAlign='left';L.forEach((t,i)=>{g.fillStyle=i?F.gold:F.hell;SCHRIFT(g,gr,i?500:600);g.fillText(t,x+8,y+4+zl*(i+.5))});g.restore()}
 if(!m.A.S.length){g.globalAlpha=a;g.fillStyle=F.matt;g.textAlign='center';SCHRIFT(g,m.mob?11:13);g.fillText('There are no open steps here.',(m.p0.x+m.p1.x)/2,(m.p0.y+m.p1.y)/2)}
 g.globalAlpha=1}
/* Place for the label of a step that does not cover highlighted points */
function freierPlatz(m,B,p,b,h1,meide){let best=null,bk=1/0;for(const r of[14,26,44,70])for(let a=0;a<12;a++){const w=a/12*TAU-.5,x=clamp(p.x+Math.cos(w)*(r+b/2)-b/2,2,B.w-b-4),y=clamp(p.y+Math.sin(w)*(r+h1/2)-h1/2,2,B.h-h1-4);let k=r;if(p.x>x-13&&p.x<x+b+13&&p.y>y-13&&p.y<y+h1+13)k+=300;for(const q of meide)if(q.x>x-10&&q.x<x+b+10&&q.y>y-10&&q.y<y+h1+10)k+=80;if(k<bk){bk=k;best=[x,y]}}return best}
const kuerze=(g,t,b)=>{if(g.measureText(t).width<=b)return t;while(t.length>3&&g.measureText(t+' …').width>b)t=t.slice(0,-1).trimEnd();return t+' …'};

/* ==================== Earthquake ====================
   A shake asks: what breaks if nothing gets done for the next w weeks? Beben.beben (lens-shake.js) knows the answer.
   The front runs from today to the right. Each step that then misses its deadline gets a crack: from the step it waits for, otherwise out of the time that is lost. */
const wochen=w=>pl(w,'week','weeks'),std0=n=>std(n);
/* The rows of the plate slip against each other while it shakes: shift per row, and the point p at its shaken place */
function baender(m,B,e){if(e.fertig||e.p>=1)return null;const a=(m.mob?9:13)*(.45+.75*e.kraft)*Math.min(1,e.s*9)*Math.exp(-2.6*e.s)*(1-e.p);if(a<.15)return null;
 const Z=m.A.Z,l=Z.map((z,i)=>({y0:i?m.Y(z.y0):0,y1:i<Z.length-1?m.Y(z.y1):B.h,dx:a*Math.sin(e.s*47+i*2.1)+a*.5*Math.sin(e.s*29+i*4.3),dy:a*.45*Math.sin(e.s*53+i*1.3)}));
 return{l,von:p=>{const b=l.find(b=>p.y<b.y1)||l[l.length-1];return{x:p.x+b.dx,y:p.y+b.dy,i:p.i,id:p.id}}}}
function sprung(m,B,e){if(e.geo?.lage===m.lage)return e.geo;
 const T=m.A.TE.zeit,K=m.K,zx=t=>m.X(mix(T.x0+26,T.x1-26,clamp(t))),jetzt=K.von===K.heute,x0=m.X(T.x0)+2,x1=jetzt?zx(e.q.w*7/K.span):x0,G={lage:m.lage,x0,x1,L:[],je:new Map(),jetzt},da=new Map(),r=rng(7);
 const l=e.q.bruch.map(b=>({b,p:m.nach.get(b.id)})).filter(o=>o.p);G.fern=e.q.bruch.length-l.length;
 l.slice(0,90).forEach(({b,p},n)=>{const v=b.von&&m.nach.get(b.von),aus=v&&Math.hypot(v.x-p.x,v.y-p.y)>12?[v.x,v.y]:[p.x>x1+14?x1:x0-4,clamp(p.y+(r()-.5)*90,m.p0.y+4,m.p1.y-4)];
  const d=Math.hypot(aus[0]-p.x,aus[1]-p.y),L=M.bruchlinie(aus,[p.x,p.y],.62,clamp(Math.ceil(Math.log2(d/5)),2,6),hash(b.id),.13),t0=Math.max(.18+.62*n/Math.max(6,l.length),v&&da.has(b.von)?da.get(b.von)+.12:0);da.set(b.id,t0);
  /* Side cracks: short, away from the main one */
  const A=[];for(let i=0;i<2;i++){const k=1+Math.floor(r()*(L.length-2)),q=L[k],w=Math.atan2(p.y-aus[1],p.x-aus[0])+(r()<.5?-1:1)*(.5+r()*.7),s=8+r()*Math.min(26,d*.3);A.push({k:k/(L.length-1),L:M.bruchlinie(q,[q[0]+Math.cos(w)*s,q[1]+Math.sin(w)*s],.6,3,hash(b.id)+i,.2)})}
  G.L.push({b,p,L,A,t0,folge:!!v&&b.art==='folge',w:Array.from({length:5},(_,i)=>TAU*(i+r()*.7)/5)})});
 for(const b of e.q.bruch){const j=K.in(addD(K.heute,b.t));if(j>=0&&b.t>=0)G.je.set(j,(G.je.get(j)||0)+1)}
 /* Names: the first ones to break, each where it covers no other break */
 const c=document.createElement('canvas').getContext('2d');SCHRIFT(c,11,600);const belegt=[],meide=G.L.map(o=>o.p);
 if(G.fern){/* Breaks outside the time range shown are at least counted */const t=`${l.length?G.fern+' more break':pl(G.fern,'step breaks','steps break')} outside this range`,w=c.measureText(t).width+14;G.rest={t,w,h:20,x:Math.max(m.p0.x+2,Math.min(m.X(T.x1)-6,B.w-6)-w),y:m.p0.y+8};belegt.push(G.rest)}
 G.schild=G.L.slice().sort((a,b)=>b.b.h-a.b.h||a.b.t-b.b.t).slice(0,m.mob?4:6).map(o=>{const t=kuerze(c,o.p.titel,m.mob?140:210),u=o.b.um===null?'no end in sight':`${pl(o.b.um,'day','days')} late`,w=Math.max(c.measureText(t).width,c.measureText(u).width)+14,h=36;let best=null,bk=1/0;
  for(const r of[16,28,44,64,90,120])for(let a=0;a<14;a++){const wi=a/14*TAU,x=clamp(o.p.x+Math.cos(wi)*(r+w/2)-w/2,m.p0.x,B.w-w-4),y=clamp(o.p.y+Math.sin(wi)*(r+h/2)-h/2,m.p0.y,m.p1.y-h);let k=r;for(const q of meide)if(q.x>x-9&&q.x<x+w+9&&q.y>y-9&&q.y<y+h+9)k+=q===o.p?400:70;for(const b of belegt)if(x<b.x+b.w+5&&x+w+5>b.x&&y<b.y+b.h+5&&y+h+5>b.y)k+=2000;if(k<bk){bk=k;best={x,y,w,h}}}
  if(!best||bk>=700)return null;belegt.push(best);return{o,t,u,...best}}).filter(Boolean);
 return e.geo=G}
/* Draws the share v of a broken line */
const teil=(g,L,v)=>{const n=(L.length-1)*clamp(v),k=Math.floor(n);g.moveTo(L[0][0],L[0][1]);for(let i=1;i<=k;i++)g.lineTo(L[i][0],L[i][1]);if(k<L.length-1){const q=n-k,a=L[k],b=L[k+1];g.lineTo(mix(a[0],b[0],q),mix(a[1],b[1],q))}};
function einsturz(g,m,B,t,f,bb){
 const e=f.e,G=sprung(m,B,e),F=f.f,p=e.p,a=f.auf,rr=m.mob?1:1.25;g.save();g.lineCap=g.lineJoin='round';
 /* The time that falls away: from today on as far as the lost weeks reach */
 if(G.jetzt){const v=M.aus(clamp(p*3)),x=mix(G.x0,G.x1,v),y0=m.p0.y,y1=m.p1.y;g.globalAlpha=a*.5;g.fillStyle=F.dunkel;g.fillRect(G.x0,y0,x-G.x0,y1-y0);g.save();g.beginPath();g.rect(G.x0,y0,x-G.x0,y1-y0);g.clip();g.globalAlpha=a*.5;g.strokeStyle=F.rot;g.lineWidth=1;g.beginPath();for(let q=-(y1-y0);q<x-G.x0;q+=7){g.moveTo(G.x0+q,y1);g.lineTo(G.x0+q+(y1-y0),y0)}g.stroke();g.restore();
  g.globalAlpha=a;g.strokeStyle=F.rot;g.lineWidth=1.4;g.beginPath();g.moveTo(x,y0-4);g.lineTo(x,y1+4);g.stroke();
  /* Front of the quake */
  if(p<1){const vf=clamp(p*1.5),xf=mix(G.x0,B.w+40,vf);g.globalAlpha=.55*(1-vf);g.strokeStyle=F.hell;g.lineWidth=1.2;for(let k=0;k<3;k++){g.beginPath();for(let y=y0;y<=y1;y+=9){const x=xf-k*13+4*Math.sin(y*.05+e.s*30+k);y===y0?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()}}}
 for(const o of G.L){const v=clamp((p-o.t0)/.2);if(v<=0)continue;const s=bb?bb.von(o.p):o.p,dx=s.x-o.p.x,dy=s.y-o.p.y,vv=M.aus(v),still=f.reihe>=0&&o.p.i!==f.reihe?.3:1;g.save();if(dx||dy)g.translate(dx,dy);
  g.beginPath();teil(g,o.L,vv);for(const q of o.A)if(vv>q.k)teil(g,q.L,(vv-q.k)*3);
  g.globalAlpha=a*still;g.strokeStyle=F.dunkel;g.lineWidth=4.6*rr;g.stroke();g.strokeStyle=F.rot;g.lineWidth=(o.folge?2.2:1.5)*rr;g.stroke();g.strokeStyle=F.hell;g.lineWidth=.7*rr;g.globalAlpha=a*still*.9;g.stroke();
  /* The step itself: its ring falls into pieces */
  if(v>=1){const z=clamp((p-o.t0-.2)/.12),R=m.mob?6.5:8;g.globalAlpha=a*still;g.fillStyle=F.dunkel;g.beginPath();g.arc(o.p.x,o.p.y,R+3,0,TAU);g.fill();g.fillStyle=F.hell;g.beginPath();g.arc(o.p.x,o.p.y,2.2*rr,0,TAU);g.fill();
   g.strokeStyle=F.rot;g.lineWidth=1.9*rr;for(let i=0;i<5;i++){const w0=o.w[i],w1=(o.w[(i+1)%5]+(i===4?TAU:0)),mi=(w0+w1)/2,d=2.6*z;g.beginPath();g.arc(o.p.x+Math.cos(mi)*d,o.p.y+Math.sin(mi)*d,R,w0+.16,w1-.16);g.stroke()}}
  g.restore()}
 /* Below: how many break in which period */
 const T=m.A.TE.zeit,n=m.A.L.length,zx=q=>m.X(mix(T.x0+26,T.x1-26,q)),v=clamp((p-.7)/.3);
 if(v>0){SCHRIFT(g,11,700);g.textAlign='center';g.textBaseline='middle';for(const[j,k]of G.je){const x=zx((j+.5)/n),y=m.p1.y+(m.mob?9:12)+(m.mob?7:12),bw=g.measureText(k).width+6;g.globalAlpha=v;g.fillStyle=F.dunkel;g.fillRect(x-bw/2,y-8,bw,16);g.fillStyle=F.rot;g.fillText(k,x,y+.5)}
  if(G.rest){const s=G.rest;kasten(g,F,s.x,s.y,s.w,s.h,v*.92);g.globalAlpha=v;g.textAlign='left';SCHRIFT(g,11,600);g.fillStyle=F.rot;g.fillText(s.t,s.x+7,s.y+10.5);g.textAlign='center'}
  for(const s of G.schild){const kx=clamp(s.o.p.x,s.x,s.x+s.w),ky=clamp(s.o.p.y,s.y,s.y+s.h),d=Math.hypot(kx-s.o.p.x,ky-s.o.p.y)||1;g.globalAlpha=v*.9;g.strokeStyle=F.rot;g.lineWidth=1;g.beginPath();g.moveTo(s.o.p.x+(kx-s.o.p.x)/d*10,s.o.p.y+(ky-s.o.p.y)/d*10);g.lineTo(kx,ky);g.stroke();kasten(g,F,s.x,s.y,s.w,s.h,v*.92);g.globalAlpha=v;g.fillStyle=F.rot;g.fillRect(s.x,s.y,2,s.h);g.textAlign='left';SCHRIFT(g,11,600);g.fillStyle=F.hell;g.fillText(s.t,s.x+8,s.y+11);SCHRIFT(g,11,500);g.fillStyle=F.rot;g.fillText(s.u,s.x+8,s.y+26);g.textAlign='center'}}
 g.restore();g.globalAlpha=1}
const monat=m=>P.MON[+m.slice(5)-1]+' '+m.slice(0,4);
function schuettle(m,K,kraft,o){
 const w=o.regler||(kraft<.4?1:kraft<.78?2:4),q=Beben.beben(K,w),n=q.bruch.length,folge=q.bruch.filter(b=>b.art==='folge').length,dicht=q.monate.reduce((a,b)=>!a||b.n>a.n?b:a,null),Mo=P.MON;let satz;
 if(!q.mitFrist)satz='No open step has a deadline, so a delay breaks nothing.';
 else if(!n){const ab=q.w<12&&Beben.abWoche(K);satz=`Your plan withstands ${w===1?'a lost week':w+' lost weeks'}.${q.halt?` It gets tightest for “${q.halt.s.titel}”: ${q.halt.luft?`done ${pl(q.halt.luft,'day','days')} before its deadline`:'done on the very day of its deadline'}.`:''}${ab>w?` The first step breaks at ${wochen(ab)}.`:''}`}
 else satz=`If nothing gets done for ${w===1?'a week':w+' weeks'}, ${n===1?`one more step misses its deadline: “${q.bruch[0].s.titel}” in ${Mo[+q.monate[0].m.slice(5)-1]}`:`${n} more steps miss their deadline, ${std(q.h)} in total`}.${n>1?q.monate.length>1?` Most break in ${Mo[+dicht.m.slice(5)-1]}: ${pl(dicht.n,'step','steps')}${dicht.h<q.h-.05?`, ${std(dicht.h)}`:''}.`:` All of them in ${Mo[+dicht.m.slice(5)-1]}.`:''}`;
 const fd=K.span>400?fD:fDk,grund=b=>b.art==='zeit'?'no day left before the deadline':b.art==='folge'?`waits for “${P.it(b.von)?.t||''}”`:'the hours afterwards are too tight';
 const x=[];if(P.on('autoplan'))x.push({text:'Plan around it',tipp:'Opens the schedule, which then starts after the lost weeks. You see every change first.',los(){P.S.stAp={...(P.S.stAp||{}),u:'alles',sp:w};P.keep();P.go('autoplan')}});
 return{q,titel:`Earthquake: ${wochen(w)} without work`,satz,dauer:n?1.9:1.3,regler:{text:'Lost weeks',min:1,max:8,wert:w,sagt:wochen(w)},knoepfe:x,
  notiz:[q.ohnehin.length&&`${pl(q.ohnehin.length,'step is','steps are')} late even without a quake and not counted here.`,'Only an experiment: nothing in your plan has changed.'].filter(Boolean).join(' '),
  takte:n?[...q.bruch.slice(0,3).map((_,i)=>[.55+i*.22,'schwer',.7]),[1.9,'nein',.6]]:[[1.3,'gut',.6]],
  tafel:{werte:[['Miss their deadline',n],['Hours in them',std(q.h)],['Wait for another',folge,'They break only because a step before them is not done in time'],['Late anyway',q.ohnehin.length]],
   gruppen:q.monate.map(z=>({titel:monat(z.m),farbe:Look.f.rot,max:6,text:`${pl(z.n,'step','steps')}, ${std(z.h)}`,zeilen:z.l.map(b=>({id:b.id,titel:b.s.titel,farbe:Look.f.rot,wert:b.um===null?'open':'+'+pl(b.um,'day','days'),info:`Due ${fd(addD(K.heute,b.t))}, ${b.fertig?'done '+fd(b.fertig)+', ':''}${grund(b)}`}))}))},
  rechnung:h`<p><b>Earthquake.</b> The calculation works through your open steps with your free hours, always the one that is due first and does not wait for another one. Once as things are, and once with no free hours in the next ${wochen(w)}. Counted are the steps that make their deadline the first time and miss it the second time. A light shake stands for one lost week, a medium one for two, a strong one for four.</p><p>Steps without an estimate count with no hours, so the real quake can be stronger.</p>`}}

/* ==================== Panel ==================== */
function tafel(m,wahl,K){
 const A=m.A,f=Look.f,drin=o=>K.reihe<0||o.i===K.reihe,S=A.S.filter(drin),Z=A.zonen,name=id=>P.it(id)?.t||'';
 const weit=o=>o.s.datum?(o.teil==='alt'||o.s.datum<K.heute?'since ':'')+fDk(o.s.datum):'no date';
 const zeile=o=>{const F=A.N.folge.get(o.id)||[];return{id:o.id,titel:o.s.titel,wert:o.T?fz(o.T):'0',farbe:o.hart?f.rot:f.a,info:o.G.length?o.G.slice(0,2).map(g=>g.text).join(', '):'no tension',
  mehr:h`<ul class="br-g">${o.G.map(g=>h`<li><b>${fz(g.p)}</b> ${g.text}</li>`)}</ul>${F.length?h`<p>${haengt(F)}</p>`:''}`}};
 const haengt=F=>`If it slips, it also delays ${F.slice(0,4).map(id=>`“${name(id)}”`).join(', ')}${F.length>4?` and ${pl(F.length-4,'more step','more steps')}`:''}.`;
 const gespannt=S.filter(o=>o.T>=AB),frei=gespannt.filter(o=>o.hart&&!Z.some(z=>z.schritte.includes(o))).sort((a,b)=>b.T-a.T),ur=ursachen(S),voll=A.L.filter(l=>l.voll);
 /* Load-bearing steps: articulation points with at least two later steps, plus whether they are under tension themselves */
 const trag=S.filter(o=>A.N.gelenk.has(o.id)&&(A.N.folge.get(o.id)||[]).length>=TRAG).sort((a,b)=>A.N.folge.get(b.id).length-A.N.folge.get(a.id).length||b.T-a.T);
 let satz;const wo=K.reihe<0?'':` in “${K.namen[K.reihe]}”`;
 if(!K.offene.length)satz='Your plan has no open steps. There is nothing that could break.';
 else if(!S.length)satz=`There are no open steps${wo} in this time range.`;
 else if(!Z.length)satz=S.length===1?'The plate holds. The only open step here has not reached the breaking point.':`The plate holds. ${gespannt.length?'No spot is under enough tension to break.':`None of the ${S.length} open steps${wo} has reached the breaking point.`}`;
 else{const z=Z[0],n=z.liste.length,g=z.gruende.slice(0,2).filter((e,i)=>!i||!GRUND[e.art].weich||e.n>=.4*n);satz=`${Z.length===1?'One fault zone':Z.length+' fault zones'}${wo}. ${Z.length===1?'It is called':'The largest is called'} “${z.name}”. `+(n===1?`One step there is under tension: ${z.liste[0].G[0].text}.`:`${n} steps there are under tension, mainly because ${g.map(e=>GRUND[e.art].satz(e.n)).join(' and ')}.`)}
 if(S.length>=20&&gespannt.length>=.5*S.length)satz=`Much of the plate is under tension: ${gespannt.length} of ${S.length} steps. `+satz;
 const mitH=S.filter(o=>!o.s.h).length;
 const gruppen=[...Z.map(z=>({id:z.id,titel:`${z.nr}  ${z.name}`,farbe:f.rot,max:Z.length>4?3:5,text:`Tension ${fN(z.liste.reduce((a,o)=>a+o.T,0),1)} from ${pl(z.liste.length,'step','steps')}. ${z.gruende.slice(0,3).map((e,i)=>`${i?GRUND[e.art].name.replace(/^./,c=>c.toLowerCase()):GRUND[e.art].name}: ${e.n}`).join(', ')}.`,zeilen:z.liste.map(zeile)})),
  frei.length&&{titel:'Under tension, but outside the zones',farbe:f.a,max:4,text:'',zeilen:frei.map(zeile)},
  trag.length&&{titel:'Load-bearing steps',farbe:f.gold,max:5,text:'If one of them slips, everything that depends on it slips too.',zeilen:trag.map(o=>{const F=A.N.folge.get(o.id);return{...zeile(o),wert:F.length,farbe:f.gold,info:`${pl(F.length,'step depends','steps depend')} on it, ${o.T?'tension '+fz(o.T):'not under tension itself'}`}})},
  ur.length&&{titel:'What causes it',farbe:f.a,max:12,text:'Tap a reason to highlight all its steps.',zeilen:ur.map(e=>({id:'grund-'+e.art,titel:GRUND[e.art].name,wert:e.n,info:`${GRUND[e.art].weich?'only amplifies, ':''}${fN(e.p,1)} ${Math.abs(e.p-1)<.05?'point':'points'} in total`}))},
  voll.length&&{titel:'Overbooked periods',farbe:f.rot,max:4,zeilen:voll.map(l=>({id:'ab'+l.j,titel:zr(l),wert:'+'+std(l.bedarf-l.frei),info:`${std(l.bedarf)} needed, ${std(l.frei)} free${l.ohne?`, ${l.ohne} without an estimate`:''}`}))}].filter(Boolean);
 return{satz,werte:[['Fault zones',Z.length,'Separate peaks of tension that clearly stand out from their surroundings'],['At breaking point',`${gespannt.length} of ${S.length}`,'Steps with a tension of at least '+fN(AB,1)],['Overdue',S.filter(o=>o.s.ueber).length],['Load-bearing steps',trag.length,`At least ${TRAG} others depend on each of them`]],gruppen,
  nach:h`${A.eng>=10&&A.eng>.3*A.engVon?h`<p class="lt-leer">${`For ${A.eng} of ${A.engVon} open steps, the time left before the deadline is not enough by this calculation. That is not one weak spot but the whole plan, so it counts less per step here.`}</p>`:''}${A.davor+A.danach?h`<p class="lt-leer">${`${pl(A.davor+A.danach,'open step is','open steps are')} outside this time range and not shown.`}</p>`:''}${!A.schaetzt&&S.length?h`<p class="lt-leer">No step has an estimate, so it is unclear whether the hours are enough.</p>`:mitH?h`<p class="lt-leer">${`${pl(mitH,'step has','steps have')} no estimate and ${mitH===1?'is':'are'} not counted in the hours needed.`}</p>`:''}`,
  rechnung:h`<p><b>Tension.</b> Every open step collects points. Overdue 3 to 5, planned day has passed 1.5, postponed at least twice 1 to 2.6, longer than estimated 1 to 2, waits for late work 2, overbooked period up to 3, too little time before the deadline 1.5 to 3. The last two count less if they affect almost all steps. Some reasons only amplify: due within 7 days 1 to 2, waits for open work 0.5, no estimate shortly before the deadline 1, other steps depend on it 1 to 2.</p>
  <p><b>Plate.</b> Around every step lies a cell (weighted Voronoi, Laguerre). Many open hours make it larger. Empty space is filled with calm cells.</p>
  <p><b>Field.</b> Every step presses on its surroundings, strongly nearby and weakly far away (kernel density). Where tense steps lie close together, the pressure adds up.</p>
  <p><b>Zones.</b> Imagine this landscape of tension under water, and the water level slowly falling. Each peak appears as an island and at some point merges with a higher one. Only islands that stay separate for a long time count (persistent homology). A peak must be at least ${fN(AB,1)} points high. Down to the saddle where it merges, it must drop by at least ${fN(PERS,1)} points and by ${Math.round(PROM*100)}% of its height above the base tension (median of the plate). The border of the zone lies at half height. Together, the steps in the zone need at least ${fN(AB,1)} points and one reason that does more than amplify, otherwise the zone does not count.</p>
  <p><b>Cracks.</b> They follow the shortest network between the tense steps (minimum spanning tree), along the cell borders that give way most easily (Dijkstra). The more tension flows to the epicenter, the wider the crack. The jagged edges are fractal: the more tension, the rougher (Hurst exponent 0.92 to 0.42).</p>
  <p><b>Load-bearing steps</b> are the joints in the network of predecessors: take one out and the network falls apart.</p>`}}

Linsen.dazu({id:'bruch',name:'Fault zones',frage:'Where does your plan break?',koerper:'tetraeder',farbe:'rot',takt:40,
 /* Radiation symbol: three blades and core */
 zeichenFuellung:(()=>{const p=(r,w)=>{const a=w*Math.PI/180;return(12+r*Math.cos(a)).toFixed(2)+' '+(12.4+r*Math.sin(a)).toFixed(2)};return[90,210,330].map(w=>`M${p(4,w-30)}L${p(11,w-30)}A11 11 0 0 1 ${p(11,w+30)}L${p(4,w+30)}A4 4 0 0 0 ${p(4,w-30)}Z`).join('')+'M14.5 12.4A2.5 2.5 0 1 1 9.5 12.4A2.5 2.5 0 1 1 14.5 12.4Z'})(),
 wert:K=>K.offene.length?String(analyse(K).zonen.length):'',
 rechne(K){const A=analyse(K);return{A,K,R:bruchnetz(A,K),punkte:[]}},
 baue,male,tafel,schuettle,stoss:{name:'Earthquake',text:'Shows what breaks if nothing gets done for a few weeks.',gilt:(m,K)=>K.offene.length>0},
 regeln:'Further right means later, and each row is an area of life. On the far left is what was due before today, on the far right what has no date. The ring around a step shows its tension. Where tension builds up, the plate breaks: the cracks run toward the epicenter of a zone and get wider on the way. The columns at the bottom compare the hours needed with the free hours.'});
}
