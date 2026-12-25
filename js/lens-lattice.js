'use strict';
/* Lattice: what depends on what? Each goal is a world, each stage a ring, each step a bead.
   1. Network   calculation graph from membership and predecessors, longest chain, load-bearing steps, bridges, groups
   2. Geometry  rings as fibers of the Hopf map (Villarceau circles), worlds placed by the eigenvectors of the Laplacian matrix
   3. Image     4. Panel
   Nothing here changes the plan. */
{
const{TAU,GOLD,clamp,mix,weich}=Mathe,A=Mathe,{einaus,hash}=Mathe;
const AB=3,teile=s=>[...new Set(String(s||'').split(/\s+/).filter(Boolean))];

/* ==================== 1. Network ==================== */
/* Strongly connected components (Tarjan, without recursion): nodes with the same number lie in the same circle */
function komponenten(N,nach){
 const t=new Int32Array(N),l=new Int32Array(N),c=new Int32Array(N).fill(-1),st=[];let z=0,nr=0;
 for(let s=0;s<N;s++){if(t[s])continue;const S=[[s,0]];t[s]=l[s]=++z;st.push(s);
  while(S.length){const f=S[S.length-1],v=f[0];if(f[1]<nach[v].length){const w=nach[v][f[1]++];if(!t[w]){t[w]=l[w]=++z;st.push(w);S.push([w,0])}else if(c[w]<0)l[v]=Math.min(l[v],t[w])}
   else{S.pop();if(S.length){const p=S[S.length-1][0];l[p]=Math.min(l[p],l[v])}if(l[v]===t[v]){let w;do{w=st.pop();c[w]=nr}while(w!==v);nr++}}}}
 return c}
/* Closely linked groups: join parts so that there are more links inside than chance would suggest (modularity after Newman) */
function gruppen(n,kanten){
 const m=kanten.length;if(!m)return[];const a=new Float64Array(n),E=new Map(),g=Array.from({length:n},(_,i)=>[i]);
 for(let i=0;i<n;i++)E.set(i,new Map());for(const[i,j]of kanten){a[i]+=.5/m;a[j]+=.5/m;E.get(i).set(j,(E.get(i).get(j)||0)+.5/m);E.get(j).set(i,(E.get(j).get(i)||0)+.5/m)}
 for(let r=0;r<n;r++){let b=1e-9,x=-1,y=-1;for(const[i,z]of E)for(const[j,e]of z)if(j>i){const q=2*(e-a[i]*a[j]);if(q>b+1e-12){b=q;x=i;y=j}}
  if(x<0)break;const X=E.get(x);for(const[j,e]of E.get(y)){if(j===x)continue;X.set(j,(X.get(j)||0)+e);const J=E.get(j);J.set(x,(J.get(x)||0)+e);J.delete(y)}X.delete(y);E.delete(y);a[x]+=a[y];g[x].push(...g[y]);g[y]=[]}
 return g.filter(l=>l.length>1).map(l=>l.sort((p,q)=>p-q))}

const netz=K=>P.memo('gefuege-netz',()=>{
 const an=P.on('abhaengig'),da=P.items().filter(x=>!P.parked(x)),S=K.schritte,n=S.length,ix=new Map(S.map((s,i)=>[s.id,i])),offen=S.map(s=>!s.fertig);
 /* Nodes 0 to n−1 are steps. Each stage and each goal gets two nodes without weight: start and end. This way a predecessor also applies to whole groups. */
 const ein=new Map(ix),aus=new Map(ix),gr=da.filter(x=>!ix.has(x.id));let N=n;for(const x of gr){ein.set(x.id,N++);aus.set(x.id,N++)}
 const nach=Array.from({length:N},()=>[]),fest=Array.from({length:N},()=>[]);
 for(const x of da){if(!x.p||!ein.has(x.p)||ix.has(x.id)&&!offen[ix.get(x.id)])continue;fest[ein.get(x.p)].push(ein.get(x.id));fest[aus.get(x.id)].push(aus.get(x.p))}
 const kanten=[];if(an)for(const x of da)for(const v of teile(x.dp)){const y=ein.has(v)&&P.it(v);if(y)kanten.push({k:kanten.length,a:v,b:x.id,offen:!P.done(y)&&!P.done(x),kreis:v===x.id})}
 for(let v=0;v<N;v++)nach[v]=fest[v].slice();for(const e of kanten)if(e.offen&&!e.kreis)nach[aus.get(e.a)].push(ein.get(e.b));
 const c=komponenten(N,nach);for(const e of kanten)if(e.offen&&c[aus.get(e.a)]===c[ein.get(e.b)])e.kreis=true;
 for(let v=0;v<N;v++)nach[v]=fest[v].slice();const vor=Array.from({length:N},()=>[]);
 for(const e of kanten)if(e.offen&&!e.kreis)nach[aus.get(e.a)].push(ein.get(e.b));
 for(let v=0;v<N;v++)for(const w of nach[v])vor[w].push(v);
 /* Topological order (Kahn). Without the circle edges the graph is acyclic. */
 const grad=vor.map(l=>l.length),folge=[];for(let v=0;v<N;v++)if(!grad[v])folge.push(v);for(let i=0;i<folge.length;i++)for(const w of nach[folge[i]])if(!--grad[w])folge.push(w);
 /* Longest chain: first by hours left, on a tie by number of steps */
 const H=new Float64Array(N),Z=new Int32Array(N),von=new Int32Array(N).fill(-1);const mehr=(h1,z1,h2,z2)=>h1>h2+1e-9||Math.abs(h1-h2)<=1e-9&&z1>z2;
 for(const v of folge){let h=0,z=0;for(const u of vor[v])if(mehr(H[u],Z[u],h,z)){h=H[u];z=Z[u];von[v]=u}const e=v<n&&offen[v];H[v]=h+(e?S[v].rest:0);Z[v]=z+(e?1:0)}
 /* Chain that ends in a step of the area (−1: in any step). It may run through other areas. */
 const nB=K.bereiche.length,ketten=Array.from({length:nB+1},(_,q)=>{let end=-1;for(const v of folge)if(v<n&&offen[v]&&Z[v]>1&&(q===nB||S[v].i===q)&&(end<0||mehr(H[v],Z[v],H[end],Z[end])))end=v;const l=[];for(let v=end;v>=0;v=von[v])if(v<n)l.unshift(v);return{l,h:end<0?0:H[end],ohne:l.filter(i=>!S[i].h).length}});
 /* Who depends on whom, across all levels: bit sets, merged backward through the order */
 const w=Math.ceil(n/32)||1,R=new Uint32Array(N*w);for(let i=folge.length-1;i>=0;i--){const v=folge[i];for(const u of nach[v]){for(let q=0;q<w;q++)R[v*w+q]|=R[u*w+q];if(u<n&&offen[u])R[v*w+(u>>5)]|=1<<(u&31)}}
 const menge=v=>{const r=[];for(let q=0;q<w;q++){let b=R[v*w+q];while(b){const k=31-Math.clz32(b&-b);r.push(q*32+k);b&=b-1}}return r};
 /* Direct successors per step, passing through stages and goals */
 const direkt=S.map((s,i)=>{if(!offen[i])return[];const r=new Set(),ge=new Set(),q=[...nach[i]];while(q.length){const v=q.pop();if(ge.has(v))continue;ge.add(v);if(v<n){if(offen[v])r.add(v)}else q.push(...nach[v])}return[...r].sort((a,b)=>a-b)});
 const last=S.map((s,i)=>{const l=offen[i]?menge(i):[];return{i,l,n:l.length,h:l.reduce((a,j)=>a+S[j].rest,0),d:direkt[i].length}});
 /* Along every thread the number of dependents gets smaller. So the one that carries the most is always a step that no longer waits for anything itself. */
 const wartend=new Uint8Array(n);for(const l of direkt)for(const j of l)wartend[j]=1;const tragend=last.filter(z=>z.n>=AB&&!wartend[z.i]).sort((a,b)=>b.n-a.n||b.h-a.h||a.i-b.i);
 const vb=new Uint8Array(n);for(const e of kanten)for(const id of[e.a,e.b])for(const y of ix.has(id)?[P.it(id)]:P.leaves(P.it(id)))if(ix.has(y.id))vb[ix.get(y.id)]=1;
 const allein=S.map((s,i)=>i).filter(i=>offen[i]&&!vb[i]);
 /* Worlds: a goal with its stages. Order on the ring: predecessors first, then by date */
 const welten=[],wi=new Map(),neueWelt=(id,titel,i)=>{const g={id,titel,i,ringe:[],n:0,offen:0,h:0,nr:welten.length};welten.push(g);wi.set(id,g);return g};
 for(const x of P.kids(''))if(!ix.has(x.id)&&!P.parked(x))neueWelt(x.id,x.t,K.bereiche.indexOf(P.area(x)));
 const ringVon=new Map();S.forEach((s,i)=>{const g=wi.get(s.ziel)||wi.get('')||neueWelt('','No goal',s.i),e=s.etappe||'';let r=ringVon.get(g.id+'|'+e);if(!r){r={id:e,titel:e?P.it(e)?.t||'':'',l:[],w:g};ringVon.set(g.id+'|'+e,r);g.ringe.push(r)}r.l.push(i);g.n++;if(offen[i]){g.offen++;g.h+=s.rest}});
 for(const r of ringVon.values()){const da_=new Set(r.l),fertig=new Set(),aus_=[],ord=r.l.slice().sort((a,b)=>+offen[a]-+offen[b]||(S[a].datum||'9999').localeCompare(S[b].datum||'9999')||(+S[a].x.ord||0)-(+S[b].x.ord||0));
  const leg=(i,tief)=>{if(fertig.has(i)||tief>400)return;fertig.add(i);for(const v of S[i].vor){const j=ix.get(v);if(j!==undefined&&da_.has(j))leg(j,tief+1)}aus_.push(i)};
  for(const i of ord){leg(i,0);for(let j=i,k=0;k<400;k++){const f=direkt[j].find(q=>da_.has(q)&&!fertig.has(q)&&S[q].vor.every(v=>!da_.has(ix.get(v))||fertig.has(ix.get(v))));if(f===undefined)break;leg(f,0);j=f}}r.l=aus_}
 for(const g of welten)g.ringe.sort((a,b)=>!!a.id-!!b.id||b.l.length-a.l.length||a.id.localeCompare(b.id));
 /* Relations between goals: open predecessors and shared tags */
 const wo=id=>wi.get(P.root(P.it(id)).id)||wi.get(''),paare=new Map(),paar=(a,b)=>{const[x,y]=a.nr<b.nr?[a,b]:[b,a],k=x.nr+'|'+y.nr;if(!paare.has(k))paare.set(k,{a:x,b:y,dp:0,tags:[],g:0});return paare.get(k)};
 for(const e of kanten){e.wa=wo(e.a);e.wb=wo(e.b);e.quer=!!e.wa&&!!e.wb&&e.wa!==e.wb;e.bereich=e.quer&&e.wa.i!==e.wb.i;if(e.quer&&e.offen)paar(e.wa,e.wb).dp++}
 /* With very many bridges the image shows only those with the most waiting behind them */
 kanten.filter(e=>e.quer&&e.offen&&!e.kreis).map(e=>({e,n:menge(ein.get(e.b)).length})).sort((a,b)=>+b.e.bereich-+a.e.bereich||b.n-a.n||a.e.k-b.e.k).forEach(({e},k)=>{e.leise=k>=14});
 const tz=new Map();for(const x of da)for(const t of teile(x.tg)){const g=wo(x.id);if(g)(tz.get(t)||tz.set(t,new Set()).get(t)).add(g)}
 const tags=[];for(const[t,z]of tz){const l=[...z];if(l.length<2)continue;tags.push({t,l});for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const p=paar(l[i],l[j]);p.tags.push(t);p.g+=1/(l.length-1)}}
 const dk=[];direkt.forEach((l,i)=>l.forEach(j=>dk.push([i,j])));
 const eng=gruppen(n,dk).map(l=>{const s=new Set(l),inn=dk.filter(([i,j])=>s.has(i)&&s.has(j)).length,raus=dk.filter(([i,j])=>s.has(i)!==s.has(j)).length,g=l.slice().sort((a,b)=>grd(b)-grd(a)||a-b)[0];return{l,inn,raus,mitte:g,h:l.reduce((a,i)=>a+S[i].rest,0)}}).filter(g=>g.l.length>=4&&g.inn>=g.l.length).sort((a,b)=>b.l.length-a.l.length||b.inn-a.inn);
 function grd(i){let k=direkt[i].length;for(const[,j]of dk)if(j===i)k++;return k}
 return{an,S,n,ix,offen,ein,aus,nach,vor,kanten,aktiv:kanten.filter(e=>e.offen&&!e.kreis),kreise:kanten.filter(e=>e.offen&&e.kreis),ketten,kette:ketten[nB].l,last,wartend,tragend,allein,welten,wi,wo,paare:[...paare.values()],tags:tags.sort((a,b)=>b.l.length-a.l.length||a.t.localeCompare(b.t)).slice(0,9),eng,direkt}});

/* Everything before and everything after an entry. For a stage or goal, what counts is what leads in from outside and what leads out from inside. */
function strang(N,id){
 if(!N.ein.has(id))return null;const eigen=new Set(),x=P.it(id);for(const y of x?[x,...P.desc(x)]:[])if(N.ein.has(y.id)){eigen.add(N.ein.get(y.id));eigen.add(N.aus.get(y.id))}
 const lauf=G=>{const m=new Set(),q=[...eigen].flatMap(v=>G[v]);while(q.length){const v=q.pop();if(m.has(v)||eigen.has(v))continue;m.add(v);q.push(...G[v])}return m};
 const V=lauf(N.vor),D=lauf(N.nach),l=m=>[...m].filter(i=>i<N.n&&N.offen[i]).sort((x,y)=>x-y),v=l(V),d=l(D),h=q=>q.reduce((s,i)=>s+N.S[i].rest,0),a=e=>N.aus.get(e.a),b=e=>N.ein.get(e.b);
 return{id,eigen,vor:v,nach:d,hv:h(v),hn:h(d),kv:N.aktiv.filter(e=>V.has(a(e))&&(V.has(b(e))||eigen.has(b(e)))),kn:N.aktiv.filter(e=>D.has(b(e))&&(D.has(a(e))||eigen.has(a(e)))),ki:N.aktiv.filter(e=>eigen.has(a(e))&&eigen.has(b(e)))}}

/* Earliest end of the chain if all free hours go into it only. Start dates of the steps apply. */
const ketteVon=K=>netz(K).ketten[K.reihe>=0?K.reihe:K.bereiche.length];
const ende=K=>P.memo('gefuege-ende'+K.reihe,()=>{
 const N=netz(K),kette=ketteVon(K).l;let d=K.heute,frei=K.stundenAm(d),n=0;const tage=[];
 for(const i of kette){const s=N.S[i];let r=s.rest;if(s.x.s&&s.x.s>d){d=s.x.s;frei=K.stundenAm(d)}while(r>frei+1e-9){r-=frei;d=P.addD(d,1);frei=K.stundenAm(d);if(++n>4500)return{tage,ende:'',frist:'',spiel:null}}frei-=r;tage.push(d)}
 if(!tage.length)return{tage,ende:'',frist:'',spiel:null};
 const z=N.S[kette[kette.length-1]],frist=z.frist||P.anc(z.x).map(a=>a.e).find(Boolean)||'';
 return{tage,ende:d,frist,eigen:!!z.frist,spiel:frist?P.diffD(d,frist):null}});

/* ==================== 2. Geometry ==================== */
/* Fiber of the Hopf map above the point (th, be) of the sphere, placed in space stereographically: a Villarceau circle on a torus.
   Any two such circles are linked and never touch. Center m, axes u and v. */
const faser=(th,be,s)=>{const t=Math.tan(th/2),R=1/Math.cos(th/2),q=Math.sin(th/2),c=Math.cos(be),d=Math.sin(be);return{m:[t*c*s,t*d*s,0],u:[R*c*s,R*d*s,0],v:[-d*s,c*s,R*q*s]}};
const raum=(f,e)=>{const c=Math.cos(e),s=Math.sin(e);return[f.m[0]+f.u[0]*c+f.v[0]*s,f.m[1]+f.u[1]*c+f.v[1]*s,f.m[2]+f.u[2]*c+f.v[2]*s]};
const TH=.98,rand=th=>1/Math.cos(th/2)+Math.tan(th/2);
const malV=(a,b)=>{const r=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)r.push(a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]);return r};
const Rx=w=>[1,0,0,0,Math.cos(w),-Math.sin(w),0,Math.sin(w),Math.cos(w)],Ry=w=>[Math.cos(w),0,Math.sin(w),0,1,0,-Math.sin(w),0,Math.cos(w)],Rz=w=>[Math.cos(w),-Math.sin(w),0,Math.sin(w),Math.cos(w),0,0,0,1];
const GRUND=malV(Rz(-.5),Rx(.7)),sicht={V:GRUND,spin:0},zeig={faeden:false,tags:false};
const proj=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2],m[3]*p[0]+m[4]*p[1]+m[5]*p[2],m[6]*p[0]+m[7]*p[1]+m[8]*p[2]];

/* Rings and beads of a world in unit size */
function formen(g){
 const s=1/rand(TH),dir=g.ringe.filter(r=>!r.id),et=g.ringe.filter(r=>r.id),k=et.length,innen=k>8?Math.round(k*.34):0,m0=malV(GRUND,Rz(0)),alt=[];g.geist=[];
 if(!dir.length&&k===1)et[0].f=faser(0,0,s);else{for(const r of dir)r.f=faser(0,0,s);
  et.forEach((r,i)=>{r.f=i<innen?faser(.5,TAU*i/innen,s):faser(TH,TAU*(i-innen)/(k-innen)+.3,s)})}
 const auss=k>1||dir.length&&k?k-innen:0,teil=auss?Math.ceil(17/auss):17,ges=(auss||1)*teil;for(let i=0;i<ges;i++)if(!auss||i%teil)g.geist.push(faser(TH,TAU*i/ges+.3,s));
 /* Start angle per ring chosen so that the beads cover each other as little as possible in the basic view */
 for(const r of g.ringe){const m=r.l.length+1;let b=-1,be=0;for(let q=0;q<28;q++){const e0=q/28*TAU;let d=9;for(let j=0;j<m&&d>b;j++){const p=proj(m0,raum(r.f,e0+TAU*j/m));for(const o of alt)d=Math.min(d,Math.hypot(o[0]-p[0],o[1]-p[1]))}if(d>b+1e-9){b=d;be=e0}}
  r.e0=be;r.e=r.l.map((_,j)=>be+TAU*(j+1)/m);for(let j=0;j<m;j++)alt.push(proj(m0,raum(r.f,be+TAU*j/m)))}}

/* Positions of the worlds: start from the eigenvectors of the Laplacian matrix, then forces until nothing overlaps any more */
function plaetze(N,B){
 const W=N.welten,k=W.length;if(!k)return;const kette=new Set(N.kette.map(i=>N.S[i].ziel)),luft=B.mobil?5:11,x0=B.x+6,x1=B.x+B.w-6,y0=B.y+(B.mobil?6:12),y1=B.y+B.h-(B.mobil?12:18),bw=x1-x0,bh=y1-y0,cx=(x0+x1)/2,cy=(y0+y1)/2;
 const gew=W.map(g=>Math.sqrt(g.n+2.2)*(kette.has(g.id)?1.3:1)),K=[],K2=N.paare.map(p=>[p.a.nr,p.b.nr,p.dp*2+Math.min(1.5,p.g)]);
 for(let i=0;i<k;i++)for(let j=i+1;j<k;j++)if(W[i].i===W[j].i)K.push([i,j,.55]);const alle=[...K,...K2];
 const E=k>3?A.spektral(k,alle,2,160):[W.map((_,i)=>Math.cos(TAU*i/k)),W.map((_,i)=>Math.sin(TAU*i/k))],P0=W.map((g,i)=>[cx+E[0][i]*bw*.4+14*Math.cos(TAU*g.i/P.BEREICHE.length+i*GOLD),cy+E[1][i]*bh*.4+14*Math.sin(TAU*g.i/P.BEREICHE.length+i*GOLD)]);
 let f=.66,Q=null;const deck=(k===1?.44:k<4?.32:.29)*Math.min(bw,bh);
 for(let v=0;v<14;v++,f*=.92){const c=Math.sqrt(f*bw*bh/(Math.PI*gew.reduce((a,w)=>a+w*w,0))),R=gew.map(w=>Math.max(B.mobil?9:14,Math.min(deck,c*w)));Q=P0.map(p=>p.slice());let rest=0;
  for(let t=0;t<420;t++){const a=t<300?.09*(1-t/300):0;
   if(a){for(const[i,j,g]of alle){const dx=Q[j][0]-Q[i][0],dy=Q[j][1]-Q[i][1],d=Math.hypot(dx,dy)||1,z=(d-R[i]-R[j]-luft)*a*Math.min(.5,g*.3)/d;if(z>0){Q[i][0]+=dx*z;Q[i][1]+=dy*z;Q[j][0]-=dx*z;Q[j][1]-=dy*z}}
    for(let i=0;i<k;i++){const z=a*(kette.has(W[i].id)?.9:.22);Q[i][0]+=(cx-Q[i][0])*z*Math.min(1,bh/bw);Q[i][1]+=(cy-Q[i][1])*z*Math.min(1,bw/bh)}}
   rest=0;for(let i=0;i<k;i++)for(let j=i+1;j<k;j++){const dx=Q[j][0]-Q[i][0]||1e-3*(j-i),dy=Q[j][1]-Q[i][1]||1e-3,d=Math.hypot(dx,dy),u=R[i]+R[j]+luft-d;if(u>0){rest=Math.max(rest,u);const mi=R[j]/(R[i]+R[j]),z=u/d*.9;Q[i][0]-=dx*z*mi;Q[i][1]-=dy*z*mi;Q[j][0]+=dx*z*(1-mi);Q[j][1]+=dy*z*(1-mi)}}
   for(let i=0;i<k;i++){Q[i][0]=clamp(Q[i][0],x0+R[i],Math.max(x0+R[i],x1-R[i]));Q[i][1]=clamp(Q[i][1],y0+R[i],Math.max(y0+R[i],y1-R[i]))}}
  W.forEach((g,i)=>{g.x=Q[i][0];g.y=Q[i][1];g.r=R[i];g.x0=g.x;g.y0=g.y;g.r0=g.r;g.kette=kette.has(g.id)});if(rest<luft*.6)break}}

/* Position of all points for the current rotation. M.kipp: the lattice leans with the phone and rattles during a shake. */
function stelle(M){
 const k=M.kipp,V=M.V=k?malV(malV(Rx(k[1]),Ry(k[0])),sicht.V):sicht.V,b=Math.tan(TH/2),a=1/Math.cos(TH/2);M.ey=(a*Math.sqrt(1-V[5]**2)+b)/(a+b);M.ex=(a*Math.sqrt(1-V[2]**2)+b)/(a+b);ruecke(M);
 for(const g of M.N.welten){g.m=malV(V,Rz(sicht.spin*(g.nr%2?-1:1)));
  for(const r of g.ringe){for(let j=0;j<r.l.length;j++){const q=raum(r.f,r.e[j]),p=proj(g.m,q),o=M.p[r.l[j]];o.x=g.x+p[0]*g.r*M.auf;o.y=g.y+p[1]*g.r*M.auf;o.z=p[2]}
   const q=proj(g.m,raum(r.f,r.e0));r.x=g.x+q[0]*g.r*M.auf;r.y=g.y+q[1]*g.r*M.auf;r.z=q[2];if(r.o){r.o.x=r.x;r.o.y=r.y}}}
 falle(M)}

/* Path of a thread: along the ring on the same ring, around its axis in the same world, on a geodesic of the Poincaré disk between worlds */
function weg(M,a,b){
 const p=M.ort.get(a),q=M.ort.get(b);if(!p||!q)return[];const g=p.g,L=[];
 if(p.ring&&p.ring===q.ring){let d=q.e-p.e;if(d<0)d+=TAU;const n=Math.max(4,Math.ceil(d*5));for(let i=0;i<=n;i++){const z=proj(g.m,raum(p.ring.f,p.e+d*i/n));L.push([g.x+z[0]*g.r*M.auf,g.y+z[1]*g.r*M.auf])}return L}
 if(g===q.g){const u=p.ring?raum(p.ring.f,p.e):[0,0,0],v=q.ring?raum(q.ring.f,q.e):[0,0,0],ru=Math.hypot(u[0],u[1]),rv=Math.hypot(v[0],v[1]),wu=p.ring?Math.atan2(u[1],u[0]):Math.atan2(v[1],v[0]);let d=(q.ring?Math.atan2(v[1],v[0]):wu)-wu;d=Math.atan2(Math.sin(d),Math.cos(d));
  for(let i=0;i<=14;i++){const t=i/14,w=wu+d*t,r=mix(ru,rv,t),z=proj(g.m,[r*Math.cos(w),r*Math.sin(w),mix(u[2],v[2],t)]);L.push([g.x+z[0]*g.r*M.auf,g.y+z[1]*g.r*M.auf])}return L}
 const B=M.B,ax=B.w*.53,ay=B.h*.53,x=o=>[clamp((o.x-B.cx)/ax,-.94,.94),clamp((o.y-B.cy)/ay,-.94,.94)],nm=z=>{const l=Math.hypot(z[0],z[1]);return l>.95?[z[0]*.95/l,z[1]*.95/l]:z},Z=nm(x(p)),Y=nm(x(q)),G=A.geodaete(Z,Y,26),dx0=p.x-(B.cx+Z[0]*ax),dy0=p.y-(B.cy+Z[1]*ay),dx1=q.x-(B.cx+Y[0]*ax),dy1=q.y-(B.cy+Y[1]*ay);
 return G.map((z,i)=>{const t=i/26;return[B.cx+z[0]*ax+mix(dx0,dx1,t),B.cy+z[1]*ay+mix(dy0,dy1,t)]})}

/* ==================== Shaking: what hangs on nothing falls out ==================== */
/* Places at the bottom: one heap per area of life, the largest beads below */
function haufen(M,B,lose){
 const je=M.K.bereiche.map(()=>[]);for(const i of lose)je[M.p[i].i]?.push(i);const da=je.map((l,i)=>({i,l})).filter(q=>q.l.length),bo=B.h-(B.mobil?64:44),br=(B.w-16)/Math.max(1,da.length),platz=new Map();let hoch=0;
 for(const[k,q]of da.entries()){q.x=8+br*(k+.5);const rm=Math.max(...q.l.map(i=>M.p[i].r)),d=2*rm+(B.mobil?2:3),n=q.l.length,frei=Math.max(1,Math.floor((Math.min(br,230)-10)/d)),spitz=Math.ceil((Math.sqrt(8*n+1)-1)/2),b=Math.min(spitz,frei);let j=0,z=0;
  q.l.sort((a,b)=>M.p[b].r-M.p[a].r||a-b);while(z<n){const m=Math.min(n-z,b<spitz?Math.max(1,b-(j&1)):Math.max(1,b-j)),r=q.l.slice(z,z+m).sort((a,b)=>M.p[a].x-M.p[b].x);r.forEach((i,u)=>platz.set(i,[q.x+(u-(m-1)/2)*d,bo-rm-j*d*.87]));z+=m;j++}
  q.h=j*d*.87+rm;hoch=Math.max(hoch,q.h)}
 /* The worlds of the chain move into the free space above and grow, so that the chain can be read */
 const W=[...new Set(M.kette.map(i=>M.ort.get(M.p[i].id).g))],x0=Math.min(...W.map(w=>w.x0-w.r0)),x1=Math.max(...W.map(w=>w.x0+w.r0)),y0=Math.min(...W.map(w=>w.y0-w.r0)),y1=Math.max(...W.map(w=>w.y0+w.r0)),oben=B.mobil?58:34,unten=(da.length?bo-hoch:B.h)-(B.mobil?34:44),s=Math.min(2.3,(B.w-(B.mobil?30:200))/(x1-x0),(unten-oben)/(y1-y0));
 const ziel=W.length?new Map(W.map(w=>[w,[B.w/2+(w.x0-(x0+x1)/2)*s,(oben+unten)/2+(w.y0-(y0+y1)/2)*s,w.r0*s]])):new Map();
 return{da,bo,br,platz,hoch,ziel}}
/* How far the chain has moved into the middle: 0 to 1 */
const mittig=M=>M.e?.haufen?M.ruhig||M.e.fertig?1:einaus(clamp((M.e.p-.3)/.55)):M.heim?1-einaus((performance.now()-M.heim.t)/520):0;
function ruecke(M){const u=mittig(M),H=M.e?.haufen||M.heim;for(const w of M.N.welten){const z=u&&H?.ziel.get(w);w.x=z?mix(w.x0,z[0],u):w.x0;w.y=z?mix(w.y0,z[1],u):w.y0;w.r=z?mix(w.r0,z[2],u):w.r0}}
/* A bead rattles, comes loose, falls and jumps once more. After the answer is closed all of them return to their rings. */
function falle(M){
 const e=M.e,H=e?.haufen;if(H){for(const[i,[X,Y]]of H.platz){const o=M.p[i],q=hash(o.id),ab=.18+(q%97)/97*.55,weit=Math.max(20,Y-o.y),T=.34+.5*Math.sqrt(weit/520),u=e.fertig?9:(e.s-ab)/T;o.lx=o.x;o.ly=o.y;
   if(u<=0){const w=e.s*46+q%7,k=clamp(e.s*7);o.x+=Math.cos(w)*2.2*k;o.y+=Math.sin(w*1.3)*2.2*k;continue}const v=(u-1)/.38;o.x=mix(o.x,X,Math.min(1,u));o.y=u<1?mix(o.y,Y,u*u):Y-(v<1?4*v*(1-v)*Math.min(26,weit*.07):0)}return}
 if(M.heim){const u=clamp((performance.now()-M.heim.t)/520);if(u>=1){M.heim=null;return}for(const[i,[X,Y]]of M.heim.platz){const o=M.p[i];o.x=mix(X,o.x,einaus(u));o.y=mix(Y,o.y,einaus(u))}}}
function schuettle(M,K,kraft){
 const N=M.N,S=N.S,rh=K.reihe,drin=i=>rh<0||S[i].i===rh,off=S.map((s,i)=>i).filter(i=>!S[i].fertig&&drin(i));if(!off.length)return null;
 const lose=N.allein.filter(drin),h=lose.reduce((a,i)=>a+S[i].rest,0),ke=ketteVon(K),kn=ke.l.length,E=ende(K),n=lose.length,T=id=>P.it(id)?.t||'',heute=P.today(),erst=kn?S[ke.l[0]]:null,ohne=lose.filter(i=>!S[i].frist&&!S[i].plan).length;
 const wieviel=n===off.length?n===1?'The only open step hangs':`All ${n} open steps hang`:`${n} of ${off.length} open steps ${n===1?'hangs':'hang'}`;
 const satz=(!N.an?'The feature “Predecessors” is turned off, so nothing is linked. ':'')+(n?`${wieviel} on nothing${h>=.05?` (${std(h)})`:''} and ${n===1?'falls':'fall'} out. `:off.length===1?'Nothing falls out, the only open step is linked. ':`Nothing falls out: all ${off.length} open steps are linked. `)
  +(kn?`The longest chain stays: ${schr(kn)}${ke.h?`, ${std(ke.h)}${E.ende?`, done on ${P.fD(E.ende)} at the earliest`:''}`:''}.`:n?'No chain is left.':'');
 const kno=[],gross=lose.slice().sort((a,b)=>S[b].rest-S[a].rest||a-b)[0];
 if(erst){if(P.rw&&P.on('heute')&&erst.plan!==heute&&!erst.wartet.length)kno.push({text:'Start the chain today',tipp:`Plans “${kuerze(erst.titel,60)}”, the first link of the chain, for today. You can undo it.`,los:()=>P.patch(erst.id,{pd:heute},`“${kuerze(erst.titel,40)}” is planned for today`)});kno.push({text:'Open first link',ed:erst.id})}
 else if(gross!==undefined)kno.push({text:'Open the largest one',ed:S[gross].id});
 const ziel=i=>N.wi.get(S[i].ziel)?.titel||'',ord=lose.slice().sort((a,b)=>(S[a].datum||'9999').localeCompare(S[b].datum||'9999')||S[b].rest-S[a].rest||a-b),mehr=(i,wahl)=>{const w=wahl===S[i].id&&wahlVon(M,wahl);return w?.art==='punkt'?detail(M,w):null};
 const H=haufen(M,M.B,lose);return{lose,dauer:n?1.9:1.3,haufen:H,fuss:H.bo+(H.da.length?48:0),titel:n?`${schr(n)} came loose`:'Nothing came loose',satz,knoepfe:kno,
  notiz:!ohne?'':n===1?'It has neither a deadline nor a planned day, so nothing reminds you of it.':ohne===n?'None of them has a deadline or a planned day, so nothing reminds you of them.':`${schr(ohne)} of them ${ohne===1?'has':'have'} neither a deadline nor a planned day, so nothing reminds you of ${ohne===1?'it':'them'}.`,
  takte:[...(n?[[.4,'tick',.5],[.6,'tick',.6],[.85,'klick',.7],[1.15,'schwer',Math.min(1,.4+n/40)]]:[[.6,'klick',.6]]),[n?1.9:1.3,kn?'gut':'klick',.8]],
  tafel:wahl=>({werte:[['Fell out',n],['Hours in them',h>=.05?std(h):'none'],['Chain',kn?ke.h?std(ke.h):schr(kn):'none'],['Earliest end',E.ende&&ke.h?P.fD(E.ende):'unknown','If all free hours go only into the chain']],
   gruppen:[...(kn?[{titel:'The chain that stays',farbe:K.f.hell,max:6,text:E.spiel==null||!ke.h?'In this order.':E.spiel<0?`In this order. It ends ${P.pl(-E.spiel,'day','days')} after ${E.eigen?'its':'the'} deadline.`:`In this order. It ends ${E.spiel?P.pl(E.spiel,'day','days')+' before':'exactly on'} ${E.eigen?'its':'the'} deadline.`,zeilen:ke.l.map((i,k)=>({id:S[i].id,titel:`${k+1}. ${S[i].titel}`,info:ziel(i)+(S[i].frist?' · due '+P.fD(S[i].frist):''),wert:S[i].h?std(S[i].rest):'?',farbe:S[i].ueber?K.f.rot:K.f.hell,mehr:mehr(i,wahl)}))}]:[]),
    ...(n?[{titel:'What fell out',farbe:K.f.matt,max:8,text:'No predecessor, no successor. You can fit these steps in at any time. If a link is missing, add it in the entry under “Must be done first”.',zeilen:ord.map(i=>({id:S[i].id,titel:S[i].titel,info:ziel(i)+(S[i].frist?' · due '+P.fD(S[i].frist):S[i].plan?' · planned '+P.fD(S[i].plan):''),wert:S[i].h?std(S[i].rest):'',farbe:K.f.bereich[S[i].i],mehr:mehr(i,wahl)}))}]:[])]}),
  rechnung:P.h`<p><b>Shaking.</b> A step falls out when no link “must be done first” leads to it or away from it, neither its own nor one of its stage or goal. Completed steps do not count. The bright chain is the one with the most hours left.</p>${erklaerung()}`}}
/* Heaps: dark ground, beads, name and number of the area */
function haufenbild(g,M,B,F,al,f){
 const H=M.e.haufen,mob=B.mobil,wahl=f.wahl;if(!H.da.length||al<=0)return;
 g.save();g.textAlign='center';g.textBaseline='middle';for(const q of H.da){const c=F.bereich[q.i];g.globalAlpha=al*.8;g.strokeStyle=c;g.lineWidth=1.2;g.setLineDash(mob?FOLGE[q.i].map(v=>v*.8):FOLGE[q.i]);g.lineCap='round';const w=Math.min(H.br-8,Math.max(34,q.h*1.6));g.beginPath();g.moveTo(q.x-w/2,H.bo+3);g.lineTo(q.x+w/2,H.bo+3);g.stroke();g.setLineDash([]);
  const gr=mob?11:12;g.globalAlpha=al;g.fillStyle=c;g.font=`600 ${gr}px "JetBrains Mono",Zeichen,monospace`;g.fillText(q.l.length,q.x,H.bo+13);g.fillStyle=F.matt;g.font=`500 ${gr}px "JetBrains Mono",Zeichen,monospace`;const na=M.K.namen[q.i],nm=mob||M.K.namen.length>6&&na.length*gr*.6>=H.br-2?M.K.kurz[q.i]:na;if(nm.length*gr*.6<H.br-2)g.fillText(nm,q.x,H.bo+27)}
 for(const q of H.da)for(const i of q.l){const o=M.p[i],an=wahl===o.id,c=o.s.ueber?F.rot:F.bereich[o.i];g.globalAlpha=wahl&&!an?.4:1;g.fillStyle=F.dunkel;g.beginPath();g.arc(o.x,o.y,o.r+1.5,0,TAU);g.fill();g.fillStyle=c;g.beginPath();g.arc(o.x,o.y,o.r,0,TAU);g.fill();if(an){g.strokeStyle=F.hell;g.lineWidth=1.8;g.beginPath();g.arc(o.x,o.y,o.r+4,0,TAU);g.stroke()}}
 g.restore();g.globalAlpha=1}

/* ==================== 3. Image ==================== */
const roh=id=>id==null?null:String(id).replace(/^(tr|oh|kr|le):/,'');
/* What is selected or hovered: an entry with its strand, a bridge or a group */
function wahlVon(M,id){
 if(id==null)return null;id=String(id);const N=M.N;if(M.wahl?.roh===id)return M.wahl;let w=null;
 if(id.startsWith('br:')){const e=N.kanten[+id.slice(3)];w=e&&{art:'kante',e,ids:new Set([e.a,e.b])}}
 else if(id.startsWith('gr:')){const g=N.eng[+id.slice(3)];w=g&&{art:'gruppe',g,ids:new Set(g.l.map(i=>N.S[i].id))}}
 else{const r=roh(id),s=strang(N,r);if(s){const x=P.it(r),eig=N.ix.has(r)?[r]:P.leaves(x).map(y=>y.id);w={art:'punkt',id:r,...s,V:new Set(s.vor.map(i=>N.S[i].id)),D:new Set(s.nach.map(i=>N.S[i].id)),eig:new Set(eig)};w.ids=new Set([...w.V,...w.D,...eig])}}
 if(w)w.roh=id;return M.wahl=w}

function grundbild(M,B,f){
 const c=M.grund=document.createElement('canvas'),k=B.D;c.width=Math.max(1,Math.round(B.w*k));c.height=Math.max(1,Math.round((B.h+(B.H-B.h))*k));const g=c.getContext('2d');g.setTransform(k,0,0,k,0,0);const W=M.N.welten;if(!W.length)return;
 const Z=A.voronoi(W,{x0:-4,y0:-4,x1:B.w+4,y1:B.H+4},W.map(w=>w.r*w.r));
 /* Ground: the crystal grains, one per goal. The dot pattern names the area of life. */
 Z.forEach((z,i)=>{const w=W[i];if(z.poly.length<3)return;g.save();g.beginPath();z.poly.forEach((p,j)=>j?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.clip();g.globalAlpha=(M.K.reihe>=0&&M.K.reihe!==w.i?.05:.38);g.fillStyle=Muster.fuellung(g,w.i,f.bereich[w.i],B.mobil?26:36,.62);g.fillRect(0,0,B.w,B.H);g.restore()});
 /* It gets dark around each world */
 g.globalCompositeOperation='destination-out';for(const w of W){const r=w.r*1.16+(B.mobil?2:4);g.save();g.translate(w.x,w.y);g.scale(M.ex,M.ey);const q=g.createRadialGradient(0,0,w.r*.72,0,0,r);q.addColorStop(0,'rgba(0,0,0,1)');q.addColorStop(.72,'rgba(0,0,0,.9)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.restore()}
 g.globalCompositeOperation='source-over';
 /* Grain boundaries: clearer between different areas */
 for(const z of Z)z.nachbar.forEach((j,e)=>{if(j<0||j<z.i)return;const p=z.poly[e],q=z.poly[(e+1)%z.poly.length],an=W[j].i!==W[z.i].i;g.strokeStyle=an?f.a:f.kante;g.globalAlpha=an?.5:.4;g.lineWidth=1.3;g.lineCap='round';g.setLineDash(an?[.1,4]:[.1,9]);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()});
 g.setLineDash([]);g.globalAlpha=1}

/* Dot sequence of the rings per area of life: pairs, golden ratio, dot and dash, beads, dashes, groups of three */
const FOLGE=[[.1,3,.1,7],[.1,3.2,.1,5.2,.1,8.4],[.1,4,4,4],[.1,5.4],[5,4.2],[.1,3,.1,3,.1,8],[8,3.4],[2.4,3.6,.1,3.6],[.1,3,.1,3,.1,3,.1,8],[7,3.6,.1,3.6],[3,3.2,3,7],[.1,8]];
const TAG=[[.1,6],[.1,4,.1,9],[5,6]];
const zug=(g,L,bis=1)=>{const n=Math.max(1,Math.ceil((L.length-1)*bis));g.moveTo(L[0][0],L[0][1]);for(let i=1;i<=n&&i<L.length;i++)g.lineTo(L[i][0],L[i][1])};
const laenge=L=>{const s=[0];for(let i=1;i<L.length;i++)s.push(s[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));return s};
const bei=(L,s,d)=>{let a=0,b=s.length-1;while(b-a>1){const m=a+b>>1;s[m]<=d?a=m:b=m}const t=(d-s[a])/((s[b]-s[a])||1);return[mix(L[a][0],L[b][0],t),mix(L[a][1],L[b][1],t),Math.atan2(L[b][1]-L[a][1],L[b][0]-L[a][0])]};
/* Open arrowhead on a thread, at share t */
const spitze=(g,L,t,h)=>{const s=laenge(L),[x,y,w]=bei(L,s,s[s.length-1]*t);g.lineWidth=1.5;g.beginPath();g.moveTo(x-h*Math.cos(w-.6),y-h*Math.sin(w-.6));g.lineTo(x+1.5*Math.cos(w),y+1.5*Math.sin(w));g.lineTo(x-h*Math.cos(w+.6),y-h*Math.sin(w+.6));g.stroke()};
const kuerze=(t,n)=>t.length>n?t.slice(0,n-1).replace(/[\s,;:]+\S{0,2}$/,'')+'…':t;

/* Dot circles of the worlds: thousands of dots, and as dashed arcs the most expensive part of this lens. So they are drawn as a point cloud in an image of their own behind the cores, with the front half brighter.
   Because they turn very slowly, a new image is enough once the rotation amounts to almost one pixel or the visible part, selection or look changes. */
const GF=new Staub.Feld(),GB=document.createElement('canvas');let gk='',gs=0;
function geister(g,M,B,T,F,vorn,an,da,wahl,rh,flink){
 const W=M.N.welten,b=g.canvas.width,h=g.canvas.height,k=[b,h,T.a,T.e,T.f,M.auf,F.a,an,rh,wahl?1:0,flink?1:0,...M.V,...W.flatMap(w=>[w.x,w.y,w.r])].join();
 if(k===gk&&Math.abs(sicht.spin-gs)*Math.max(...W.map(w=>w.r))*T.a/B.D<1.6)return;gk=k;gs=sicht.spin;
 const r=(B.mobil?.45:.55)*T.a,dichte=flink?1.55:1,ab=(B.mobil?3.6:4.4)*T.a*dichte,k2=Math.min(1,1.5/B.D),f=GF.mass(b,h,k2);
 for(const w of W){const c=Staub.rgb(F.bereich[w.i]),al=an*da(w)*(wahl?.5:1),R=w.r*M.auf*T.a,X=T.a*w.x+T.e,Y=T.d*w.y+T.f;if(X+1.3*R<0||X-1.3*R>b||Y+1.3*R<0||Y-1.3*R>h)continue;
  for(const q of w.geist){const u=proj(w.m,q.u),v=proj(w.m,q.v),m=proj(w.m,q.m),von=vorn(w,q)-Math.PI/2;for(let a=0;a<TAU;){const C=Math.cos(von+a),S=Math.sin(von+a);f.p(X+(m[0]+u[0]*C+v[0]*S)*R,Y+(m[1]+u[1]*C+v[1]*S)*R,r,c[0],c[1],c[2],al*(a<Math.PI?.42:.2)*Math.sqrt(dichte));a+=ab/Math.max(R*.12,R*Math.hypot(v[0]*C-u[0]*S,v[1]*C-u[1]*S))}}}
 if(GB.width!==f.w||GB.height!==f.h){GB.width=f.w;GB.height=f.h}f.in(GB.getContext('2d'))}
function male(g,M,B,t,f){
 const N=M.N,F=f.f,S=N.S,mob=B.mobil,wahl=wahlVon(M,f.wahl),T=g.getTransform();M.B=B;
 /* Slow rotation. It rests while something is hovered or selected. */
 const e=M.e=f.e?.haufen?f.e:null,ein=e?f.ruhig||e.fertig?1:weich(clamp(e.p*2.2-.3)):0,dt=clamp(t-(M.t??t),0,.12);M.t=t;M.fahrt=mix(M.fahrt??1,f.hover||f.wahl||M.zieht||e?0:1,.12);
 {const r=e&&!e.fertig&&!f.ruhig?(.1+.16*e.kraft)*Math.exp(-3*e.s):0,z=r?e.s:0,a=f.neig.x*.55+r*Math.sin(z*31),b=-f.neig.y*.55+r*Math.sin(z*27);M.kipp=Math.abs(a)+Math.abs(b)>.002?[a,b]:null;M.ruhig=f.ruhig}if(!f.ruhig)sicht.spin+=dt*.05*M.fahrt;
 M.auf=f.ruhig?1:.25+.75*f.auf;stelle(M);
 if(!N.welten.length){leer(g,B,t,F);return}
 const an=f.auf,dim=wahl?.3:1-.68*ein,rh=f.reihe,da=i=>rh<0||rh===i?1:.16,bleibt=w=>!e||e.haufen.ziel.has(w)?1:1-.82*ein;
 g.globalAlpha=an*(wahl?.55:1-.6*ein);if(M.grund)g.drawImage(M.grund,0,0,M.grund.width/B.D,M.grund.height/B.D);
 g.lineCap='round';g.lineJoin='round';
 /* Arc of a fiber as a circle in the distorted coordinate system: fast and exact */
 const bogen=(w,q,a,b)=>{const u=proj(w.m,q.u),v=proj(w.m,q.v),c=proj(w.m,q.m),r=w.r*M.auf;if(Math.abs(u[0]*v[1]-u[1]*v[0])<1e-5)return;g.setTransform(T.a*u[0]*r,T.d*u[1]*r,T.a*v[0]*r,T.d*v[1]*r,T.a*(w.x+c[0]*r)+T.e,T.d*(w.y+c[1]*r)+T.f);g.moveTo(Math.cos(a),Math.sin(a));g.arc(0,0,1,a,b)};
 const vorn=(w,q)=>{const u=proj(w.m,q.u),v=proj(w.m,q.v);return Math.atan2(v[2],u[2])},fertig=()=>g.setTransform(T);
 if(zeig.tags&&!wahl)M.tags.forEach((q,k)=>{g.strokeStyle=k%2?F.gold:F.frei;g.lineWidth=2.2;g.setLineDash(TAG[k%3]);g.beginPath();for(const e of q.L){g.globalAlpha=an*.8*(rh<0||q.l[e.a].i===rh||q.l[e.b].i===rh?1:.2);zug(g,weg(M,q.l[e.a].id,q.l[e.b].id))}g.stroke()});
 /* Worlds: back half of the rings, core, front half */
 geister(g,M,B,T,F,vorn,an,w=>da(w.i)*bleibt(w),wahl,rh+'|'+Math.round(ein*9),mob&&f.flink);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.drawImage(GB,0,0,g.canvas.width,g.canvas.height);fertig();
 for(const halb of[0,1]){const nB=M.nach.length;for(let j=0;j<(e?2*nB:nB);j++){const i=j%nB,W=e?M.nach[i].filter(w=>e.haufen.ziel.has(w)===j>=nB):M.nach[i];if(!W.length)continue;g.strokeStyle=F.bereich[i];const al=an*da(i)*bleibt(W[0]);
   g.globalAlpha=al*(halb?.8:.34)*(e&&!wahl?1:dim);g.lineWidth=(mob?1.2:1.7)*(i===3?1.3:1);g.setLineDash(mob?FOLGE[i].map(q=>q*.8):FOLGE[i]);g.beginPath();for(const w of W)for(const r of w.ringe){const e=vorn(w,r.f);bogen(w,r.f,halb?e-Math.PI/2:e+Math.PI/2,halb?e+Math.PI/2:e+Math.PI*1.5)}fertig();g.stroke()}
  g.setLineDash([]);if(!halb)for(const w of N.welten)kern(g,M,w,F,an*da(w.i)*(wahl&&!(wahl.id===w.id||[...wahl.ids].some(id=>M.ort.get(id)?.g===w))?.4:1)*bleibt(w),f)}
 /* Threads: solid on the ring, in between only on request. Bridges between goals are always there. */
 const ketteAn=new Set();for(let i=1;i<M.kette.length;i++)ketteAn.add(S[M.kette[i-1]].id+'|'+S[M.kette[i]].id);
 g.beginPath();for(const e of N.aktiv){if(ketteAn.has(e.a+'|'+e.b))continue;const p=M.ort.get(e.a),q=M.ort.get(e.b);if(!p||!q||p.ring!==q.ring||!p.ring||da(p.g.i)<1)continue;zug(g,weg(M,e.a,e.b))}g.globalAlpha=an*.75*(e?1-.82*ein:dim);g.strokeStyle=F.a;g.lineWidth=mob?1.1:1.5;g.stroke();
 if(zeig.faeden){g.beginPath();for(const e of N.aktiv){const p=M.ort.get(e.a),q=M.ort.get(e.b);if(p&&q&&!e.quer&&p.ring!==q.ring&&da(p.g.i)===1)zug(g,weg(M,e.a,e.b))}g.globalAlpha=an*.4*dim;g.lineWidth=1;g.stroke()}
 for(const e of N.aktiv)if(e.quer&&(!e.leise||zeig.faeden)&&!ketteAn.has(e.a+'|'+e.b)){const L=weg(M,e.a,e.b);if(!L.length)continue;g.globalAlpha=an*(e.bereich?.85:.55)*dim*Math.max(da(e.wa.i),da(e.wb.i));g.strokeStyle=F.dunkel;g.lineWidth=4;g.beginPath();zug(g,L);g.stroke();g.strokeStyle=e.bereich?F.hell:F.a;g.lineWidth=e.bereich?1.7:1.2;g.setLineDash(e.bereich?[.1,4.2]:[]);g.beginPath();zug(g,L);g.stroke();g.setLineDash([]);spitze(g,L,.5,mob?4:5.5)}
 perlen(g,M,B,F,f,an,wahl,da,ein);
 if(e&&ein>0&&e.haufen.da.length){const H=e.haufen,y0=H.bo-H.hoch-54,v=g.createLinearGradient(0,y0,0,y0+50);v.addColorStop(0,'transparent');v.addColorStop(1,F.dunkel);g.globalAlpha=ein*.93;g.fillStyle=v;g.fillRect(-60,y0,B.W+120,B.H-y0+200)}
 const kl=M.kette.length>1&&kettenfaden(g,M,B,F,f,t,an*(wahl?wahl.art==='punkt'&&M.kette.some(i=>S[i].id===wahl.id)?.55:.28:rh<0||M.kette.some(i=>S[i].i===rh)?1:.35));
 if(e)haufenbild(g,M,B,F,ein,f);
 if(wahl)strangfaden(g,M,B,F,f,t,wahl);
 if(an>.6)schrift(g,M,B,F,f,wahl,weich((an-.6)/.4),da)}

/* Core of a world: the seal of the goal, on the outside the completed share */
function kern(g,M,w,F,al,f){
 const r=w.r*.25*M.auf,ho=f.hover===w.id||roh(f.wahl)===w.id;w.kr=r;g.globalAlpha=al;g.fillStyle=F.dunkel;g.beginPath();g.arc(w.x,w.y,r,0,TAU);g.fill();
 g.globalAlpha=al*.55;g.save();g.beginPath();g.arc(w.x,w.y,r,0,TAU);g.clip();g.translate(w.x,w.y);g.fillStyle=Muster.fuellung(g,w.i,F.bereich[w.i],w.r<60?14:20,.7);g.fillRect(-r,-r,2*r,2*r);g.restore();
 g.globalAlpha=al*(ho?1:.5);g.strokeStyle=ho?F.hell:F.bereich[w.i];g.lineWidth=ho?2:1;g.beginPath();g.arc(w.x,w.y,r,0,TAU);g.stroke();
 if(w.n&&w.offen<w.n){g.globalAlpha=al*(w.offen?.9:.45);g.strokeStyle=F.bereich[w.i];g.lineWidth=2;g.beginPath();g.arc(w.x,w.y,r+3.5,-Math.PI/2,-Math.PI/2+TAU*(1-w.offen/w.n));g.stroke()}
 if(r<5)return;const L=w.siegel,s=r*.58;g.lineWidth=r>20?1.5:1.1;for(const[c,b,a]of[[F.dunkel,3.4,.9],[F.hell,0,w.offen?.95:.45]]){g.globalAlpha=al*a;g.strokeStyle=c;g.lineWidth=(r>20?1.5:1.1)+b;g.beginPath();L.forEach((p,i)=>i?g.lineTo(w.x+p[0]*s,w.y+p[1]*s):g.moveTo(w.x+p[0]*s,w.y+p[1]*s));g.stroke()}
 g.beginPath();g.arc(w.x+L[0][0]*s,w.y+L[0][1]*s,r>20?2.6:1.6,0,TAU);g.stroke()}

/* Beads: filled = can start, hollow = waiting, small and dark = done. Size by hours left. A wreath of dots counts what depends on it. */
function perlen(g,M,B,F,f,an,wahl,da,ein=0){
 const N=M.N;for(const o of M.vornZuletzt=M.p.slice().sort((a,b)=>a.z-b.z)){const s=o.s,drin=!wahl||wahl.ids.has(o.id),lose=ein&&M.e.haufen.platz.has(M.N.ix.get(o.id)),tief=.62+.38*(o.z+1)/2,al=an*da(o.i)*(drin?1:.28)*tief*(1-.8*ein),r=o.r*(.85+.15*(o.z+1)/2);
  /* A loose bead leaves an empty setting behind. The bead itself comes later, above everything else. */
  if(lose){g.globalAlpha=an*da(o.i)*.45;g.strokeStyle=F.matt;g.lineWidth=1;g.setLineDash([1.5,2.5]);g.beginPath();g.arc(o.lx,o.ly,r,0,TAU);g.stroke();g.setLineDash([]);continue}
  if(s.fertig){g.globalAlpha=al*.9;g.fillStyle=F.dunkel;g.strokeStyle=F.kante;g.lineWidth=1.2;g.beginPath();g.arc(o.x,o.y,r,0,TAU);g.fill();g.stroke();continue}
  const c=s.ueber?F.rot:F.bereich[o.i],q=o.jetzt?1:.6;g.globalAlpha=al;g.fillStyle=F.dunkel;g.beginPath();g.arc(o.x,o.y,r+2,0,TAU);g.fill();g.globalAlpha=al*q;g.beginPath();g.arc(o.x,o.y,r,0,TAU);
  if(o.wartet){g.strokeStyle=c;g.lineWidth=B.mobil?1.4:1.8;g.stroke()}else{g.fillStyle=c;g.fill()}
  if(o.kranz&&da(o.i)===1){const n=Math.min(32,o.kranz),R=r+(B.mobil?3.2:5);g.fillStyle=F.hell;g.globalAlpha=al*.9;g.beginPath();for(let k=0;k<n;k++){const w=TAU*k/n-Math.PI/2,x=o.x+R*Math.cos(w),y=o.y+R*Math.sin(w);g.moveTo(x+1,y);g.arc(x,y,B.mobil?.7:1,0,TAU)}g.fill()}}
 for(const w of N.welten)for(const r of w.ringe)if(r.id){g.globalAlpha=an*da(w.i)*(wahl&&wahl.id!==r.id&&wahl.id!==w.id?.35:.9);g.fillStyle=f.hover===r.id||wahl?.id===r.id||wahl?.id===w.id?F.hell:F.matt;const s=B.mobil?2:3;g.beginPath();g.moveTo(r.x,r.y-s);g.lineTo(r.x+s,r.y);g.lineTo(r.x,r.y+s);g.lineTo(r.x-s,r.y);g.fill()}}

/* The longest chain: bright thread with a direction */
function kettenfaden(g,M,B,F,f,t,al){
 const N=M.N,L=[];for(let i=1;i<M.kette.length;i++){const w=weg(M,N.S[M.kette[i-1]].id,N.S[M.kette[i]].id);L.push(...(L.length?w.slice(1):w))}M.kw=L;if(L.length<2)return false;
 const s=laenge(L),ges=s[s.length-1],bis=f.ruhig?1:clamp(f.auf*1.6-.6),strich=(c,b,a)=>{g.globalAlpha=al*a;g.strokeStyle=c;g.lineWidth=b;g.beginPath();zug(g,L,bis);g.stroke()},d=B.mobil?.75:1;
 const gl=M.e?f.ruhig||M.e.fertig?1:weich(clamp(M.e.p*2-.6)):0;if(gl){const p=f.ruhig?1:.8+.2*Math.sin(t*2.6);strich(F.hell,26*d,.07*gl*p);strich(F.hell,17*d,.1*gl*p)}strich(F.a,11*d,.16+.2*gl);strich(F.dunkel,5.5*d,.9);strich(F.a,3.6*d,.9);strich(F.hell,1.8*d,1);
 if(bis<1)return true;
 /* Arrowheads show the direction in a still image too, points of light run along */
 g.globalAlpha=al;g.strokeStyle=F.hell;g.lineWidth=1.6;g.beginPath();for(let q=34;q<ges-14;q+=B.mobil?52:74){const[x,y,w]=bei(L,s,q),h=B.mobil?4:5.5;g.moveTo(x-h*Math.cos(w-.6),y-h*Math.sin(w-.6));g.lineTo(x+1.5*Math.cos(w),y+1.5*Math.sin(w));g.lineTo(x-h*Math.cos(w+.6),y-h*Math.sin(w+.6))}g.stroke();
 if(!f.ruhig){const n=Math.max(2,Math.round(ges/150));g.fillStyle=F.hell;for(let k=0;k<n;k++){const[x,y]=bei(L,s,(t*26+k*ges/n)%ges);g.globalAlpha=al*.35;g.beginPath();g.arc(x,y,5*d,0,TAU);g.fill();g.globalAlpha=al;g.beginPath();g.arc(x,y,2.2*d,0,TAU);g.fill()}}
 for(const i of M.kette){const o=M.p[i],s_=o.s;g.globalAlpha=al;g.fillStyle=F.dunkel;g.beginPath();g.arc(o.x,o.y,o.r+3,0,TAU);g.fill();g.strokeStyle=F.hell;g.lineWidth=1.4;g.beginPath();g.arc(o.x,o.y,o.r+2.5,0,TAU);g.stroke();g.beginPath();g.arc(o.x,o.y,o.r*.72,0,TAU);if(o.wartet){g.strokeStyle=s_.ueber?F.rot:F.hell;g.stroke()}else{g.fillStyle=s_.ueber?F.rot:F.hell;g.fill()}}
 return true}

/* The selected strand: row of dots = must be done first, double line = depends on it */
function strangfaden(g,M,B,F,f,t,w){
 const d=B.mobil?.8:1,punkte=L=>{g.strokeStyle=F.dunkel;g.lineWidth=7*d;g.beginPath();zug(g,L);g.stroke();g.strokeStyle=F.frei;g.lineWidth=3.6*d;g.setLineDash([.1,7*d]);g.lineDashOffset=f.ruhig?0:-t*9;g.beginPath();zug(g,L);g.stroke();g.setLineDash([]);g.lineDashOffset=0},schiene=L=>{g.strokeStyle=F.dunkel;g.lineWidth=8*d;g.beginPath();zug(g,L);g.stroke();g.strokeStyle=F.gold;g.lineWidth=5*d;g.beginPath();zug(g,L);g.stroke();g.strokeStyle=F.dunkel;g.lineWidth=2.4*d;g.beginPath();zug(g,L);g.stroke()};
 g.globalAlpha=f.auf;if(w.art==='kante'){const L=weg(M,w.e.a,w.e.b);if(L.length)schiene(L)}
 else if(w.art==='gruppe'){for(const i of w.g.l)for(const j of M.N.direkt[i])if(w.ids.has(M.p[j].id)){const L=weg(M,M.p[i].id,M.p[j].id);if(L.length)schiene(L)}}
 else{if(w.ki.length){g.strokeStyle=F.hell;g.lineWidth=1.2;g.globalAlpha=f.auf*.7;g.beginPath();for(const e of w.ki){const L=weg(M,e.a,e.b);if(L.length)zug(g,L)}g.stroke();g.globalAlpha=f.auf}
  for(const[K_,f_,c]of[[w.kn,schiene,F.gold],[w.kv,punkte,F.frei]])for(const e of K_){const L=weg(M,e.a,e.b);if(!L.length)continue;f_(L);g.strokeStyle=c;if(f_===schiene&&laenge(L).pop()>60)spitze(g,L,.5,8*d);for(const id of[e.a,e.b]){const o=M.ort.get(id);if(o.o)continue;const s=6*d;g.fillStyle=F.dunkel;g.lineWidth=1.8;g.beginPath();g.moveTo(o.x,o.y-s);g.lineTo(o.x+s,o.y);g.lineTo(o.x,o.y+s);g.lineTo(o.x-s,o.y);g.closePath();g.fill();g.stroke()}}}
 for(const o of M.p){if(!w.ids.has(o.id))continue;const selbst=w.art!=='punkt'||w.eig.has(o.id),c=w.art==='punkt'&&!selbst?w.V.has(o.id)?F.frei:F.gold:F.hell;g.globalAlpha=f.auf;g.fillStyle=F.dunkel;g.beginPath();g.arc(o.x,o.y,o.r+3,0,TAU);g.fill();
  g.strokeStyle=g.fillStyle=o.s.fertig?F.kante:c;g.lineWidth=1.8;g.beginPath();g.arc(o.x,o.y,o.r,0,TAU);o.wartet||o.s.fertig?g.stroke():g.fill();if(w.id===o.id){g.lineWidth=2;g.beginPath();g.arc(o.x,o.y,o.r+5,0,TAU);g.stroke();for(let k=0;k<4;k++){const a=TAU*k/4+Math.PI/4;g.beginPath();g.moveTo(o.x+(o.r+7)*Math.cos(a),o.y+(o.r+7)*Math.sin(a));g.lineTo(o.x+(o.r+12)*Math.cos(a),o.y+(o.r+12)*Math.sin(a));g.stroke()}}}}

/* Labels: a few names that never overlap. Important ones first. */
function schrift(g,M,B,F,f,wahl,al,da){
 const N=M.N,S=N.S,mob=B.mobil,gr=11,cw=gr*.6,L=[],belegt=M.e?[[-99,M.e.haufen.bo-M.e.haufen.hoch-6,B.W+99,B.H+99]]:[];g.font=`500 ${gr}px "JetBrains Mono",Zeichen,monospace`;g.textBaseline='middle';g.textAlign='left';
 /* After a shake only the chain counts: its links stay free of text, the pale rest may lie under it */
 const glied=new Set(M.e?M.kette.map(i=>M.p[i]):[]),rand=M.e?4:0;
 const R=f.sicht,frei=(x,y,w,h)=>x>=R[0]+3&&y>=R[1]+3&&x+w<=R[2]-3&&y+h<=R[3]-1&&!belegt.some(b=>x<b[2]&&x+w>b[0]&&y<b[3]&&y+h>b[1]);
 const setze=(z,x0,y0,r,c,a,orte,hoch=99,treu=0)=>{const w=Math.max(...z.map(s=>s.length))*cw+8,h=z.length*(gr+3)+3;let best=null;for(const o of orte){const x=o[0]==='u'||o[0]==='o'?clamp(x0-w/2+(o[1]==='r'?w*.42:o[1]==='l'?-w*.42:0),R[0]+3,R[2]-3-w):o==='r'?x0+r+4:x0-r-4-w,y=o[0]==='u'?y0+r+3:o[0]==='o'?y0-r-3-h:y0-h/2;if(!frei(x,y,w,h))continue;let k=0;for(const q of M.p)if(q.x>x-q.r-rand&&q.x<x+w+q.r+rand&&q.y>y-q.r-rand&&q.y<y+h+q.r+rand)k+=M.e&&!wahl?glied.has(q)?6:.05:wahl&&!wahl.ids.has(q.id)?.3:q.s.fertig?.4:1;if(!wahl)for(const q of M.kw)if(q[0]>x-3&&q[0]<x+w+3&&q[1]>y-3&&q[1]<y+h+3)k+=.9;for(const q of N.welten)if(Math.abs(q.x-x-w/2)<w/2+q.r*.2&&Math.abs(q.y-y-h/2)<h/2+q.r*.2)k+=1.5;if(treu)k+=o==='o'?4:o==='u'?0:1;if(k<=hoch&&(!best||k<best.k-.01))best={x,y,o,k}}
  if(best){const{x,y,o}=best;belegt.push([x-2,y-1,x+w+2,y+h+1]);
   g.globalAlpha=al*.8;g.fillStyle=F.dunkel;g.fillRect(x,y,w,h);z.forEach((s,i)=>{g.globalAlpha=al*a;g.fillStyle=i?F.matt:c;g.fillText(s,x+4+(o[0]==='u'||o[0]==='o'?(w-8-s.length*cw)/2:0),y+(gr+3)*(i+.5)+2)});return true}return false};
 const name=(o,c,hoch)=>setze([kuerze(o.s?o.s.titel:o.titel,mob?22:34)],o.x,o.y,o.r+5,c,1,['r','l','o','u'],hoch),E=ende(M.K);
 if(wahl){if(wahl.art==='punkt'&&N.ix.has(wahl.id))name(M.p[N.ix.get(wahl.id)],F.hell);
  const nah=wahl.art==='kante'?[wahl.e.a,wahl.e.b]:wahl.art==='gruppe'?[S[wahl.g.mitte].id,...wahl.ids]:[...new Set([...wahl.kn.filter(e=>wahl.eigen.has(N.aus.get(e.a))).map(e=>e.b),...wahl.kv.filter(e=>wahl.eigen.has(N.ein.get(e.b))).map(e=>e.a),...wahl.nach.map(i=>S[i].id),...wahl.vor.map(i=>S[i].id)])];
  let n=0;for(const id of nah){if(n>=(mob?3:6))break;const o=M.ort.get(id);if(!o||id===wahl.id)continue;if(name(o.o||{x:o.x,y:o.y,r:8,titel:P.it(id)?.t||''},wahl.art!=='punkt'?F.hell:wahl.V.has(id)?F.frei:wahl.D.has(id)?F.gold:F.hell,1.3))n++}}
 else if(f.hover){const o=M.ort.get(f.hover);if(o?.o)name(o.o,F.hell)}
 const zeigW=wahl?.art==='punkt'&&!N.ix.has(wahl.id)?M.ort.get(wahl.id)?.g:f.hover&&!M.ort.get(f.hover)?.o?M.ort.get(f.hover)?.g:null;
 if(zeigW)for(const r of zeigW.ringe)if(r.id&&(wahl?.id===r.id||f.hover===r.id||zeigW.r>60))setze([kuerze(r.titel,26)],r.x,r.y,4,F.tinte,1,['r','l','o','u']);
 if(!wahl&&M.e){if(mittig(M)<1)return;M.kette.forEach((i,k)=>{const o=M.p[i];setze([k+1+' '+kuerze(o.titel,mob?20:34)],o.x,o.y,o.r+5,F.hell,1,['r','l','o','u','or','ol','ur','ul'])})}
 if(!wahl&&!M.e&&M.kette.length>1&&da(S[M.kette[0]].i)===1){const a=M.p[M.kette[0]],z=M.p[M.kette[M.kette.length-1]];setze(mob?['End']:['End of chain',...(E.ende?['earliest '+P.fD(E.ende)]:[])],z.x,z.y,z.r+6,E.spiel!=null&&E.spiel<0?F.rot:F.hell,1,['r','l','o','u']);setze([mob?'Start':'Start of chain'],a.x,a.y,a.r+6,F.hell,1,['l','r','o','u'])}
 if(zeig.tags&&!wahl)M.tags.forEach((q,k)=>{if(mob&&k>2)return;for(const e of q.L.slice().reverse()){const L=weg(M,q.l[e.a].id,q.l[e.b].id),z=L[L.length>>1];if(z&&setze([kuerze('#'+q.t,18)],z[0],z[1],0,k%2?F.gold:F.frei,1,['u','o'],1.5))break}});
 const W=M.reihenfolge;for(const w of W){if(da(w.i)<1||M.e&&!M.e.haufen.ziel.has(w))continue;const gross=w.kette||f.hover===w.id||wahl?.id===w.id;if(mob&&!gross&&w.r<44)continue;const mx=Math.max(mob?12:16,Math.floor((w.r*2+(mob?16:44))/cw));
  setze([kuerze(w.titel,Math.min(mob?20:34,mx)),...(gross&&!mob?[w.offen?w.offen+' open'+(w.h?', '+std(w.h):''):'nothing open']:[])],w.x,w.y,w.r*M.ey-(mob?2:0),gross?F.hell:F.tinte,wahl&&!gross?.35:gross?1:.8,['u','ul','ur','o'],99,1)}
 g.globalAlpha=1}

/* Empty plan: a silent lattice of linked rings */
function leer(g,B,t,F){const m=malV(sicht.V,Rz(sicht.spin)),r=B.r*.62;g.strokeStyle=F.kante;g.lineWidth=1.2;g.setLineDash([.1,5]);g.lineCap='round';for(let i=0;i<12;i++){const q=faser(TH,TAU*i/12,1/rand(TH));g.globalAlpha=.7;g.beginPath();for(let k=0;k<=60;k++){const p=proj(m,raum(q,TAU*k/60));k?g.lineTo(B.cx+p[0]*r,B.cy+p[1]*r):g.moveTo(B.cx+p[0]*r,B.cy+p[1]*r)}g.stroke()}g.setLineDash([]);g.globalAlpha=1;g.fillStyle=F.matt;g.textAlign='center';g.font='500 12px "JetBrains Mono",Zeichen,monospace';g.fillText('No steps yet',B.cx,B.cy);g.textAlign='left'}

/* ==================== 4. Panel ==================== */
const std=h=>P.fN(h,h<10?1:0)+' h',schr=n=>P.pl(n,'step','steps');
const mitH=(n,h)=>schr(n)+(h>=.05?', '+std(h):'');
function detail(M,w){
 const N=M.N,S=N.S,knopf=id=>P.h`<button type="button" class="lnk" data-act="linse.wahl" data-w="${id}">${kuerze(P.it(id)?.t||'',60)}</button>`;
 const dv=[...new Set(w.kv.filter(e=>w.eigen.has(N.ein.get(e.b))).map(e=>e.a))],dn=[...new Set(w.kn.filter(e=>w.eigen.has(N.aus.get(e.a))).map(e=>e.b))],s=N.ix.has(w.id)?S[N.ix.get(w.id)]:null;
 const pk=s?s.wartet.filter(i=>P.it(i)&&P.parked(P.it(i))):[],oben=P.anc(P.it(w.id)).map(a=>a.t).reverse().join(' · ');
 return P.h`${oben?P.h`<p>${oben}</p>`:''}${s?P.h`<p>${s.fertig?'Done'+(s.erledigt?' on '+P.fD(s.erledigt):'')+'.':(s.h?std(s.rest)+' left':'No estimate')+(s.frist?', due '+P.fD(s.frist):', no deadline')+'.'}</p>`:P.h`<p>${w.eig.size?`${schr(w.eig.size)}, ${[...w.eig].filter(i=>N.offen[N.ix.get(i)]).length} open.`:'No steps yet.'}</p>`}
 <p><b>Must be done first:</b> ${w.vor.length?mitH(w.vor.length,w.hv):'nothing open'}</p>${dv.slice(0,6).map(knopf)}
 <p><b>Depends on it:</b> ${w.nach.length?mitH(w.nach.length,w.hn):'nothing open'}</p>${dn.slice(0,6).map(knopf)}${pk.length?P.h`<p>Waits for parked entries: ${pk.map(i=>'“'+P.it(i).t+'”').join(', ')}. As long as they are parked, nothing moves on here.</p>`:''}`}

function tafel(M,id,K){
 const N=M.N,S=N.S,E=ende(K),ke=ketteVon(K),w=wahlVon(M,id),rh=K.reihe,drin=i=>rh<0||S[i].i===rh,off=S.filter((s,i)=>!s.fertig&&drin(i)),ziel=i=>N.wi.get(S[i].ziel)?.titel||'';
 if(!S.length)return{satz:'There is nothing here yet that could be connected.',leer:'Create a goal with steps. Then you will see here what depends on what.',rechnung:erklaerung()};
 const de=w?.art==='punkt'?detail(M,w):null,m=(i,p='')=>w?.art==='punkt'&&w.roh===p+S[i].id?P.h`${de}${p?P.h`<button type="button" class="b klein" data-ed="${S[i].id}">Open entry</button>`:''}`:null;
 const akt=N.aktiv.filter(e=>rh<0||e.wa?.i===rh||e.wb?.i===rh),kette=ke.l,kn=kette.length,tr=N.tragend.filter(z=>drin(z.i)),oh=N.allein.filter(drin).sort((a,b)=>(S[a].datum||'9999').localeCompare(S[b].datum||'9999')||b-a),br=N.aktiv.filter(e=>e.bereich&&(rh<0||e.wa.i===rh||e.wb.i===rh)),bz=N.aktiv.filter(e=>e.quer&&!e.bereich&&(rh<0||e.wa.i===rh)),lz=N.welten.filter(g=>!g.offen&&(rh<0||g.i===rh));
 const T=id=>P.it(id)?.t||'',gruppen=[];
 const satz=!N.an?'The feature “Predecessors” is turned off. You can see what belongs together, but not what waits for what.':!kn?N.kanten.length?rh<0?'Right now, no open step is waiting for another one. You can start anywhere.':`In “${K.namen[rh]}”, no open step is waiting for another one.`:'No step has a predecessor yet. You can see what belongs together, but not what waits for what.':
  `The longest chain${rh<0?'':' in “'+K.namen[rh]+'”'} has ${schr(kn)}${ke.h?` with ${std(ke.h)} of work`:''}. ${!ke.h?'Without estimates, nobody can say when it ends.':!E.ende?'With your free hours, there is no end in sight.':`Even if you work on nothing else, it ends on ${P.fD(E.ende)} at the earliest${E.spiel==null?'.':E.spiel<0?`, ${P.pl(-E.spiel,'day','days')} after ${E.eigen?'its':'the'} deadline.`:E.spiel?`, ${P.pl(E.spiel,'day','days')} before ${E.eigen?'its':'the'} deadline.`:', exactly on the deadline.'}`}`;
 if(N.kreise.length)gruppen.push({titel:'In a circle',farbe:K.f.rot,text:'These entries wait for each other. One link has to go. Until then it does not count here.',zeilen:N.kreise.filter(e=>rh<0||e.wa?.i===rh||e.wb?.i===rh).map(e=>({id:'br:'+e.k,titel:T(e.b),info:`waits for “${T(e.a)}”`,mehr:P.h`<button type="button" class="b klein" data-ed="${e.b}">Open entry</button>`}))});
 /* Place in the chain: the goal when it changes, otherwise only the stage */
 const wo=(i,k)=>{const e=T(S[i].etappe),z=ziel(i),neu=!k||S[kette[k-1]].ziel!==S[i].ziel;return e&&!neu?e:e?z+' · '+e:z};
 if(kn)gruppen.push({titel:'Longest chain',farbe:K.f.hell,max:12,text:`${rh<0||kette.every(drin)?'In this order.':'In this order, also through other areas.'}${ke.ohne?` ${P.pl(ke.ohne,'step has','steps have')} no estimate, so the chain is probably longer.`:''}`,zeilen:kette.map((i,k)=>{const s=S[i],sp=E.tage[k]&&s.frist&&ke.h?P.diffD(E.tage[k],s.frist):null;return{id:s.id,titel:`${k+1}. ${s.titel}`,info:`${wo(i,k)}${s.frist?' · due '+P.fD(s.frist):''}${sp!=null&&sp<0?' · earliest '+P.fD(E.tage[k]):''}`,wert:s.h?std(s.rest):'?',farbe:sp!=null&&sp<0||s.ueber?K.f.rot:K.f.hell,mehr:m(i)}})});
 if(tr.length)gruppen.push({titel:'Load-bearing steps',farbe:K.f.gold,max:6,text:`They no longer wait for anything, but at least ${AB} others wait for them, directly or indirectly. Finishing these unblocks the most.`,zeilen:tr.map(z=>{const s=S[z.i];return{id:'tr:'+s.id,titel:s.titel,info:`${ziel(z.i)}${s.frist?' · due '+P.fD(s.frist):''}`,wert:P.fN(z.n)+' after it',farbe:s.ueber?K.f.rot:K.f.gold,mehr:m(z.i,'tr:')}})});
 const bz_=e=>({id:'br:'+e.k,titel:`First “${kuerze(T(e.a),48)}”, then “${kuerze(T(e.b),48)}”`,info:e.bereich?`From “${K.namen[e.wa.i]}” to “${K.namen[e.wb.i]}”`:`From “${kuerze(e.wa.titel,40)}” to “${kuerze(e.wb.titel,40)}”`,mehr:P.h`<button type="button" class="b klein" data-ed="${e.b}">Open entry</button>`});
 if(br.length)gruppen.push({titel:'Bridges between areas',farbe:K.f.a,max:6,text:'Here one area of life waits for another.',zeilen:br.map(bz_)});
 if(bz.length)gruppen.push({titel:'Bridges between goals',farbe:K.f.a,max:4,zeilen:bz.map(bz_)});
 const eg=N.eng.map((g,k)=>({g,k})).filter(({g})=>g.l.some(drin));
 if(eg.length)gruppen.push({titel:'Closely linked groups',farbe:K.f.a,max:4,text:'These steps are tightly linked with each other. It pays to work on them in one go.',zeilen:eg.map(({g,k})=>({id:'gr:'+k,titel:`Around “${S[g.mitte].titel}”`,info:`${ziel(g.mitte)} · ${g.raus?'linked to other groups':'stands alone'}`,wert:schr(g.l.length),mehr:P.h`<p>${g.h?std(g.h)+' left in total. ':''}${g.l.slice(0,12).map(i=>S[i].titel).join(', ')}${g.l.length>12?` and ${g.l.length-12} more`:''}</p>`}))});
 if(oh.length&&N.kanten.length)gruppen.push({titel:'Not connected',farbe:K.f.matt,max:5,text:'No predecessor, no successor. You can fit these steps in at any time. If a link is missing, add it in the entry.',zeilen:oh.map(i=>({id:'oh:'+S[i].id,titel:S[i].titel,info:ziel(i)+(S[i].frist?' · due '+P.fD(S[i].frist):''),wert:S[i].h?std(S[i].rest):'',mehr:m(i,'oh:')}))});
 if(lz.length)gruppen.push({titel:'Goals without open steps',farbe:K.f.matt,max:5,zeilen:lz.map(g=>({id:'le:'+g.id,titel:g.titel,info:g.n?g.n===1?'the only step is done':`all ${schr(g.n)} done`:'no steps created yet',mehr:g.id?P.h`<button type="button" class="b klein" data-ed="${g.id}">Open entry</button>`:null}))});
 /* Something selected only on the map is shown at the top. If it is already in a list, it opens there. */
 const inListe=gruppen.some(q=>q.zeilen.some(z=>z.id===id)),vor=w?.art==='punkt'&&!inListe?P.h`<ul class="gf-wahl"><li class="lt-z an"><p class="gf-t">${T(w.id)||'No goal'}</p><div class="lt-m">${de}${P.it(w.id)?P.h`<button type="button" class="b klein" data-ed="${w.id}">Open entry</button>`:''}</div></li></ul>`:'';
 return{satz,vor,werte:[['Open steps',P.fN(off.length)],['Links',P.fN(akt.length),'Open predecessor links between steps, stages and goals'],['Longest chain',kn?ke.h?std(ke.h):schr(kn):'none'],['Earliest end',E.ende&&ke.h?P.fD(E.ende):'unknown','If all free hours go only into the chain'],['Load-bearing steps',P.fN(tr.length),`They wait for nothing, and at least ${AB} open steps depend on each of them`],['Not connected',P.fN(oh.length),'Open steps without predecessors and without successors']],
  knoepfe:[...(N.aktiv.length?[{text:'All threads',an:zeig.faeden,los(){zeig.faeden=!zeig.faeden}}]:[]),...(N.tags.length?[{text:'Shared tags',an:zeig.tags,los(){zeig.tags=!zeig.tags}}]:[])],gruppen,
  leer:!off.length?'No step is open in this selection.':!N.kanten.length&&N.an?'Enter predecessors in an entry under “Must be done first”. Then the chain, load-bearing steps and bridges appear here.':'',nach:zeichenerklaerung(),rechnung:erklaerung()}}
const zeichenerklaerung=()=>P.h`<dl class="gf-l"><div><dt><i class="gf-voll"></i></dt><dd>can start</dd></div><div><dt><i class="gf-hohl"></i></dt><dd>waiting</dd></div><div><dt><i class="gf-aus"></i></dt><dd>done</dd></div><div><dt><i class="gf-blass"></i></dt><dd>date outside the time range</dd></div><div><dt><i class="gf-pkt"></i></dt><dd>must be done first</dd></div><div><dt><i class="gf-sch"></i></dt><dd>depends on it</dd></div></dl>`;
const erklaerung=()=>P.h`<p><b>Network.</b> Every link “must be done first” is a thread with a direction. If it points to a stage or a goal, it applies to all open steps in it. Completed steps no longer hold anything up and are not counted.</p>
<p><b>Longest chain.</b> The planner sorts the network so that every step comes after its predecessors, and adds up the hours left. The chain with the largest total decides how early you can be finished. For its end, your free hours go only into this chain, day by day. This is the most favorable calculation. In reality it takes longer.</p>
<p><b>Load-bearing steps.</b> This counts all open steps that depend on a step directly or through others. Along a thread, this number keeps getting smaller, so the start always carries the most. The wreath around the bead has that many dots, 32 at most.</p>
<p><b>Position of the worlds.</b> Goals that touch through predecessors, tags or the area should lie next to each other. The starting positions come from the eigenvectors of the network’s Laplacian matrix. Then forces push the worlds apart until none covers another. Worlds of the longest chain are larger and closer to the center. Bridges between goals are always visible. If there are very many, you see only the 14 most important ones, and the rest with “All threads”.</p>
<p><b>Rings.</b> The rings of a world are fibers of the Hopf map: circles on a torus that interlock in pairs without touching. The stages of a goal interlock in the same way. Along the ring, step follows step, first by predecessors, then by date. The diamond is the start.</p>
<p><b>Groups.</b> Closely linked means that there are more links inside the group than you would expect by chance. The measure for this is called modularity. If you turn on shared tags, a row of dots connects all goals with the same tag along the shortest path, the spanning tree.</p>`;

Linsen.dazu({id:'gefuege',name:'Lattice',frage:'What depends on what?',koerper:'hexaeder',farbe:'a',
 zeichen:'M18.9 11.8C20.8 10.4 21.8 8.5 21.8 6.8C21.8 5.1 20.7 3.7 18.9 3.2C17.2 2.6 14.9 3.1 12.8 4.4C10.7 5.7 8.9 8 8 10.4M7.3 15.6C7.6 17.9 8.7 19.8 10.2 20.6C11.7 21.4 13.4 21.1 14.7 19.9C16.1 18.7 16.9 16.4 16.7 14C16.6 11.5 15.6 8.8 13.9 6.8M9.8 3.6C7.7 2.7 5.5 2.7 4 3.6C2.6 4.5 1.9 6.2 2.3 7.9C2.8 9.7 4.3 11.5 6.5 12.6C8.7 13.7 11.5 14.2 14.1 13.7',
 regeln:'Each goal is a world, each stage a ring, each step a bead. The bright thread is the longest chain of steps that wait for each other. Tap a bead: a row of dots shows what must be done first, a double line shows what depends on it. Drag to turn the worlds.',
 wert(K){const k=ketteVon(K);return k.l.length?k.h?P.fN(k.h,k.h<10?1:0)+' h':P.fN(k.l.length):''},
 rechne(K){
  const N=netz(K);
  const p=N.S.map((s,i)=>({id:s.id,i:s.i,s,titel:s.titel,x:0,y:0,z:0,r:4,wartet:!s.fertig&&N.an&&s.wartet.length>0,jetzt:s.ueber||!!s.datum&&s.datum<=K.bis&&s.datum>=(K.von<K.heute?'':K.von),kranz:N.last[i].n>=AB&&!N.wartend[i]?N.last[i].n:0,
   tip:`${s.titel}\n${N.wi.get(s.ziel)?.titel||''}\n${s.fertig?'done':(s.h?std(s.rest)+' left':'no estimate')+(s.frist?', due '+P.fD(s.frist):'')}${N.last[i].n?'\n'+schr(N.last[i].n)+' after it':''}`}));
  return{K,N,p,auf:1,punkte:p,kette:ketteVon(K).l,kw:[]}},
 baue(M,B,K){
  const N=M.N,W=N.welten;M.B=B;M.K=K;for(const g of W){formen(g);g.siegel??=A.siegel(g.titel||'x',g.titel.length>14?5:3,8)}plaetze(N,B);
  /* Each tag becomes a constellation: shortest spanning tree through all goals that carry it */
  M.tags=N.tags.map(q=>({...q,L:A.spannbaum(q.l.length,(i,j)=>Math.hypot(q.l[i].x-q.l[j].x,q.l[i].y-q.l[j].y))}));
  M.nach=K.bereiche.map((_,i)=>W.filter(g=>g.i===i));M.reihenfolge=W.slice().sort((a,b)=>b.kette-a.kette||b.r-a.r);M.ort=new Map();
  const eng=Math.sqrt(W.reduce((a,g)=>a+g.r*g.r*Math.PI,0)/Math.max(1,N.n)),gr=clamp(eng*.17,B.mobil?2.6:3.2,7.5);
  for(const g of W){M.ort.set(g.id,{g,get x(){return g.x},get y(){return g.y}});for(const r of g.ringe){r.l.forEach((i,j)=>{const o=M.p[i];o.r=o.s.fertig?Math.max(2,gr*.5):clamp(gr*(.55+.15*Math.sqrt(o.s.rest)),B.mobil?2:2.8,gr*1.35);M.ort.set(o.id,{g,ring:r,e:r.e[j],o,get x(){return o.x},get y(){return o.y}})});if(r.id&&!M.ort.has(r.id))M.ort.set(r.id,{g,ring:r,e:r.e0,get x(){return r.x},get y(){return r.y}})}}
  /* Deeper nested stages without a ring of their own lie in the core of their goal */
  for(const e of N.kanten)for(const id of[e.a,e.b])if(!M.ort.has(id)){const g=N.wo(id);if(g)M.ort.set(id,M.ort.get(g.id))}
  M.punkte=M.p.slice();for(const g of W)for(const r of g.ringe){r.o=null;if(r.id&&!B.mobil){r.o={id:r.id,i:g.i,x:0,y:0,r:3,titel:r.titel,tip:r.titel+'\nStage in '+g.titel,kein:true};M.punkte.push(r.o)}}
  {const e=Linsen.O.e;if(e?.lose)e.haufen=haufen(M,B,e.lose)}
  stelle(M);M.zonen=W.filter(g=>g.id).map(g=>({id:g.id,titel:g.titel,tip:g.titel+'\n'+(g.offen?g.offen+' open'+(g.h?', '+std(g.h):''):'nothing open'),poly:Array.from({length:20},(_,k)=>[g.x+(g.r+4)*Math.cos(TAU*k/20),g.y+(g.r+4)*Math.sin(TAU*k/20)])}));
  grundbild(M,B,K.f)},
 wo:(M,id)=>M.ort.get(roh(id))||(String(id).startsWith('br:')?M.ort.get(M.N.kanten[+id.slice(3)]?.a):String(id).startsWith('gr:')?M.p[M.N.eng[+id.slice(3)]?.mitte]:null),
 male,tafel,schuettle,stoss:{name:'Loose steps',text:'What hangs on nothing falls out. The longest chain stays.',gilt:(M,K)=>K.offene.some(s=>K.reihe<0||s.i===K.reihe)},
 beruhigt(M,e){if(e.haufen&&document.documentElement.dataset.mv==='an'){M.heim={t:performance.now(),...e.haufen};Linsen.O.neigt=performance.now()+560}},
 ziehe(M,B,{x,y,dx,dy,start}){const O=Linsen.O;if(start){M.griff=null;if(O.zz>1.05&&!M.zonen.some(z=>A.imVieleck(x,y,z.poly)))M.griff=[x-dx,y-dy]}M.zieht=true;
  if(M.griff){O.zx+=(x-M.griff[0])*O.zz;O.zy+=(y-M.griff[1])*O.zz}else sicht.V=malV(malV(Rx(-dy*.008),Ry(dx*.008)),sicht.V);return true},
 losgelassen(M,B){M.zieht=false;grundbild(M,B,M.K.f)},mitte(M,B){sicht.V=GRUND;sicht.spin=0;stelle(M);grundbild(M,B,M.K.f)},ende(M){if(M)M.zieht=false}});
}
