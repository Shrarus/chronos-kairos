'use strict';
/* Shaking the lenses, the calculations. Nothing is drawn here and nothing is changed, the lenses do the drawing (schuettle and male in lens-*.js).
   beben(K,w)  the next w weeks fall away: which steps miss their deadline that would otherwise hold, and which of them only because they wait for another one
   pegel(K)    the open hours find their level: the most even use of the free hours that still keeps every deadline
   Both work through one step after the other with the free hours of the days, always the one that is due first and can begin (EDF with predecessors). */
const Beben=(()=>{
const{addD,diffD,montag}=P,EPS=1e-6,{clamp}=Mathe;
const beginn=s=>{const x=s.x;if(x.st==='laeuft')return'';if(x.s)return x.s;for(const a of P.anc(x))if(a.s)return a.s;return''};
/* All open steps as tasks: h hours left, t last day counted from today (Infinity: no deadline), r first day, vor and nach by index.
   td is the last day that also leaves room for what follows, rd the first day after what comes before. Whoever waits in a circle does not wait here. */
const auftraege=K=>P.memo('beben-l',()=>{
 const L=K.offene.map((s,n)=>{const d=s.frist||s.plan,b=beginn(s),t=d?diffD(K.heute,d):Infinity,r=b?Math.max(0,diffD(K.heute,b)):0;return{n,s,id:s.id,h:s.rest,t,r:r>t?0:r,vor:[],nach:[]}}),ix=new Map(L.map(a=>[a.id,a]));
 for(const a of L){const v=new Set();for(const id of a.s.wartet){if(ix.has(id))v.add(ix.get(id));else{const x=P.it(id);if(x)for(const k of P.leaves(x))if(ix.has(k.id))v.add(ix.get(k.id))}}v.delete(a);a.vor=[...v]}
 const offen=L.map(a=>a.vor.length),folgt=L.map(()=>[]);for(const a of L)for(const v of a.vor)folgt[v.n].push(a);
 const o=L.filter(a=>!offen[a.n]);for(let i=0;i<o.length;i++)for(const b of folgt[o[i].n])if(!--offen[b.n])o.push(b);
 const drin=new Set(o);for(const a of L)if(!drin.has(a)){a.vor=a.vor.filter(v=>drin.has(v));o.push(a)}
 for(const a of L)for(const v of a.vor)v.nach.push(a);
 for(const a of o)a.rd=Math.max(a.r,...a.vor.map(v=>v.rd));for(const a of o.slice().reverse())a.td=Math.min(a.t,...a.nach.map(b=>b.td));
 return L.sort((a,b)=>a.td-b.td||a.t-b.t||(b.s.muss-a.s.muss)||a.n-b.n)});
/* Free hours per day from today on. What was logged today has already been used. */
const tage=K=>P.memo('beben-k',()=>{const L=auftraege(K),H=clamp(Math.max(0,...L.map(a=>a.t<1/0?a.t+1:0))+800,1,5200),k=new Float64Array(H);for(let d=0,t=K.heute;d<H;d++,t=addD(t,1))k[d]=clamp(K.stundenAm(t)||0,0,24);k[0]=Math.max(0,k[0]-(P.s.minuten(null,K.heute,K.heute)||0)/60);return k});
/* Works through the tasks. Returns for each first and last day (null: does not get done within the days given) */
function arbeite(L,kap){
 const auf=new Map(L.map(a=>[a,{h:a.h,vor:a.vor.length,a:null,e:null}]));let A=L.slice(),leer=L.filter(a=>a.h<=EPS).length;
 for(let d=0;d<kap.length&&A.length;d++){let c=kap[d],i=0;if(c<=EPS)continue;
  while(i<A.length){if(c<=EPS&&!leer)break;const a=A[i],z=auf.get(a);if(z.vor>0||a.r>d||c<=EPS&&z.h>EPS){i++;continue}
   if(a.h<=EPS)leer--;const q=Math.min(z.h,c);z.h-=q;c-=q;z.a??=d;if(z.h>EPS){i++;continue}
   z.e=d;A.splice(i,1);let frei=false;for(const b of a.nach)if(!--auf.get(b).vor)frei=true;if(frei)i=0}}
 return auf}

/* ==================== Earthquake ==================== */
const beben=(K,w)=>P.memo('beben-'+w,()=>{
 const L=auftraege(K),k0=tage(K),k1=Float64Array.from(k0,(h,d)=>d<w*7?0:h),vorher=P.memo('beben-vorher',()=>arbeite(L,k0)),nachher=arbeite(L,k1),spaet=(z,a)=>a.t<1/0&&(z.e===null||z.e>a.t);
 const bruch=[],ohnehin=[];let halt=null;
 for(const a of L){if(a.t===1/0)continue;const v=vorher.get(a),n=nachher.get(a);if(spaet(v,a)){ohnehin.push(a);continue}
  if(!spaet(n,a)){const luft=a.t-n.e;if(!halt||luft<halt.luft)halt={a,s:a.s,id:a.id,luft};continue}
  bruch.push({a,s:a.s,id:a.id,h:a.h,t:a.t,um:n.e===null?null:n.e-a.t,fertig:n.e===null?'':addD(K.heute,n.e)})}
 /* Why does it break? No day is left before the deadline, or what it waits for is not done in time, or the hours afterwards are too tight */
 const da=new Map(bruch.map(b=>[b.id,b]));for(const b of bruch){const v=b.a.vor.filter(v=>{const z=nachher.get(v);return z.e===null||z.e>=b.t&&z.e>vorher.get(v).e}).sort((p,q)=>(da.has(q.id)-da.has(p.id))||q.t-p.t)[0];b.von=v?v.id:null;b.art=b.t<w*7?'zeit':v?'folge':'stunden'}
 bruch.sort((a,b)=>a.t-b.t||b.h-a.h);
 const monate=[];for(const b of bruch){const m=addD(K.heute,b.t).slice(0,7);let q=monate.find(q=>q.m===m);if(!q)monate.push(q={m,n:0,h:0,l:[]});q.n++;q.h+=b.h;q.l.push(b)}
 /* Which cracks run on? The chains along the predecessors, first link first */
 return{w,bruch,ohnehin,halt,monate,h:bruch.reduce((s,b)=>s+b.h,0),wartend:bruch.filter(b=>b.von&&da.has(b.von)).length,mitFrist:L.filter(a=>a.t<1/0).length}});
/* From how many weeks on does something break? 0: not even at “bis” */
const abWoche=(K,bis=12)=>P.memo('beben-ab',()=>{for(let w=1;w<=bis;w++)if(beben(K,w).bruch.length)return w;return 0});

/* ==================== Level ====================
   Critical intervals: the stretch in which the hours are densest sets its level first, its days are then full, and the rest spreads over the days that remain. No other distribution keeps the fullest day lower.
   A level of 1 means all free hours. Above that even the most even distribution does not fit. Overdue steps get “auf” days to be caught up. */
function stufe(L,kap){
 const H=kap.length,C=new Float64Array(H+1),zu=new Uint8Array(H),fuell=new Float64Array(H),stufen=[];let A=L.slice();
 const summe=()=>{for(let d=0;d<H;d++)C[d+1]=C[d]+(zu[d]?0:kap[d])};
 while(A.length){summe();let b=null;for(const r of new Set(A.map(a=>a.rx))){let h=0;for(const a of A){if(a.rx<r)continue;h+=a.h;const c=C[a.tx+1]-C[r],q=c>EPS?h/c:1/0;if(!b||q>b.q+1e-9||Math.abs(q-b.q)<=1e-9&&a.tx>b.t)b={q,r,t:a.tx,h}}}
  const drin=A.filter(a=>a.rx>=b.r&&a.tx<=b.t);if(b.q===1/0){for(const a of drin)a.kein=true}else{let von=null,bis=null;for(let d=b.r;d<=b.t;d++)if(!zu[d]&&kap[d]>EPS){zu[d]=1;fuell[d]=b.q;von??=d;bis=d}stufen.push({q:b.q,von,bis,h:b.h,n:drin.length})}
  A=A.filter(a=>!drin.includes(a))}
 return{fuell,stufen}}
const pegel=(K,auf=28)=>P.memo('pegel-'+auf,()=>{
 const alle=auftraege(K),kap=tage(K).slice(),L=alle.filter(a=>a.h>EPS&&a.td<1/0).map(a=>({...a,urbild:a,kein:false,tx:a.td<0?auf-1:a.td})),ix=new Map(L.map(a=>[a.urbild,a]));
 /* What does not take part (no hours, no deadline) holds nobody up here */
 for(const a of L){a.vor=a.vor.map(v=>ix.get(v)).filter(Boolean);a.nach=a.nach.map(v=>ix.get(v)).filter(Boolean)}
 for(const a of L){a.tx=Math.min(a.tx,kap.length-1);a.rx=Math.min(a.rd,a.tx)}
 for(let i=0,neu=true;neu&&i<L.length;i++){neu=false;for(const a of L)for(const b of a.nach)if(b.tx<a.tx){a.tx=b.tx;a.rx=Math.min(a.rx,a.tx);neu=true}}
 L.sort((a,b)=>a.tx-b.tx||a.t-b.t||a.n-b.n);
 const S=stufe(L,kap),dabei=L.filter(a=>!a.kein),plan=Float64Array.from(kap,(h,d)=>h*S.fuell[d]);for(const a of dabei){a.r=a.rx;a.vor=a.vor.filter(v=>!v.kein);a.nach=a.nach.filter(v=>!v.kein)}
 const Z=arbeite(dabei,plan.map(h=>h+1e-7)),l=dabei.map(a=>({s:a.s,id:a.id,h:a.h,t:a.t,a:Z.get(a).a,e:Z.get(a).e})).sort((p,q)=>(p.a??1e9)-(q.a??1e9)||p.t-q.t);
 /* Per calendar week: due before, worked after, free */
 const wo=new Map(),woche=d=>{const m=montag(addD(K.heute,d));let w=wo.get(m);if(!w)wo.set(m,w={m,vor:0,nach:0,frei:0});return w},ende=Math.max(0,...dabei.map(a=>a.tx));
 for(let d=0;d<=ende;d++){const w=woche(d);w.nach+=plan[d];w.frei+=kap[d]}for(const a of dabei)woche(Math.max(0,a.t)).vor+=a.h;
 const wochen=[...wo.values()].sort((a,b)=>a.m<b.m?-1:1),max=k=>wochen.reduce((b,w)=>!b||w[k]>b[k]+EPS?w:b,null),oben=Math.max(0,...S.stufen.map(s=>s.q));
 return{l,plan,kap,stufen:S.stufen.sort((a,b)=>a.von-b.von),wochen,vor:max('vor'),nach:max('nach'),oben,h:l.reduce((s,a)=>s+a.h,0),kein:L.filter(a=>a.kein).map(a=>a.s),
  ueber:dabei.filter(a=>a.t<0).length,ohneFrist:alle.filter(a=>a.h>EPS&&a.td===1/0).length,ohneStunden:alle.filter(a=>!(a.h>EPS)).length,auf,zuviel:plan.reduce((s,h,d)=>s+Math.max(0,h-kap[d]),0)}});
/* Steps that begin within the next “weit” days and have no day of their own yet: [step, day] */
const tageFuer=(K,W,weit=28)=>W.l.filter(a=>a.a!==null&&a.a<weit&&!(a.s.plan&&a.s.plan>=K.heute)).map(a=>[a.s,addD(K.heute,a.a)]);
return{auftraege,tage,arbeite,beben,abWoche,pegel,tageFuer}})();
