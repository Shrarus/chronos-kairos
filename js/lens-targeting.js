'use strict';
/* Lens "Targeting": a telescopic sight into the hyperbolic plane (Poincaré disk).
   Center = now. Distance = how far a step is from being the right thing to do now (half the priority = one unit of length farther away).
   Direction = area of life, within it roughly by goal. Size = open hours. Blocked steps stand behind whatever blocks them.
   All movement is by Möbius translations, so not a single length changes. Nothing here changes the plan. */
{
const{TAU,clamp,einaus,weich,moebius,hypRadius,hypAbst,huelle,siegel}=Mathe,h=P.h,NB='\u00a0',MONO='"JetBrains Mono",Zeichen,monospace';
/* Little room, upright or sideways: short labels */
const eng=B=>B.mobil||B.h<380,quer=B=>B.h<380&&B.w>B.h;
const ring=n=>{const l=Math.ceil(n/2),R=[...Array(n).keys()];return[...R.slice(l),...R.slice(0,l).reverse()]}; // areas clockwise from the top, left and right as on the map
const PKT={reihe:25,wert:20,frist:30,frei:12,heute:8,muss:5};     // maximum points, 100 in total
const STUFEN=[[1,'now',50],[2,'soon',25],[3,'later',12.5]];    // distance, word, priority at this ring
const DMIN=.42,DMAX=4.45,SCHRITT=.8,r1=v=>Math.round(v*10)/10,std=v=>P.fN(v,1)+NB+'h',kurz=(t,n)=>t.length>n?t.slice(0,n-1).replace(/[\s,.;:–-]+\S{0,3}$/,'')+'…':t;
const abstandVon=p=>clamp(Math.log2(100/Math.max(p,1)),DMIN,DMAX);

/* ==================== Priority: points with reasons ==================== */
function bewerte(K){
 const T=K.heute,ende=P.addD(T,6),offen=K.offene,ix=new Map(offen.map((s,n)=>[s.id,n]));
 /* Free hours from today on, added up per day. Time already tracked today no longer counts as free. */
 const cum=[],heuteWeg=(P.s.minuten(null,T,T)||0)/60;let weit=6;for(const s of offen)if(s.frist>T)weit=Math.max(weit,P.diffD(T,s.frist));
 for(let n=0,d=T,a=0;n<=Math.min(weit,760);n++,d=P.addD(d,1)){const f=K.stundenAm(d);a+=n?f:Math.max(0,f-heuteWeg);cum.push(a)}
 const bisHin=n=>n<cum.length?cum[n]:cum[cum.length-1]*(n+1)/cum.length,frei=cum[6];
 /* Who blocks whom? Stages and goals as predecessors stand for their open steps. */
 const Q=offen.map(s=>{const x=s.x,rueck=!!(P.on('warten')&&x.ww&&!(x.wd&&x.wd<=T)),sperrer=[],fremd=[];
  for(const id of s.wartet){if(ix.has(id)){sperrer.push(id);continue}const v=P.it(id),l=v?P.leaves(v).filter(k=>k.id!==s.id&&ix.has(k.id)):[];l.length?sperrer.push(...l.map(k=>k.id)):v&&fremd.push(id)}
  return{s,id:s.id,i:s.i,titel:s.titel,rueck,sperrer:[...new Set(sperrer)],fremd,gesperrt:s.wartet.length>0||rueck,folgt:[],wert:clamp(+P.s.wert(x)||0,0,100),platz:0,teile:[]}});
 const von=id=>Q[ix.get(id)];for(const q of Q)for(const id of q.sperrer)von(id).folgt.push(q);
 /* What is waiting behind a step: value of the later steps, divided by the number of their predecessors, half as much per link of the chain */
 const memo=new Map(),kette=(q,weg)=>{if(memo.has(q))return memo.get(q);if(weg.has(q))return 0;weg.add(q);let w=0;for(const n of q.folgt)w+=(n.wert+.5*kette(n,weg))/(n.sperrer.length+n.fremd.length);weg.delete(q);memo.set(q,w);return w};
 let k=0;for(const x of P.s.naechste()||[]){const q=ix.has(x.id)&&von(x.id);if(q&&!q.gesperrt)q.platz=++k}const dabei=k;
 for(const q of Q){const s=q.s,x=s.x,t=q.teile,dazu=(name,text,p)=>{p=r1(p);t.push({name,text,p})},n=s.frist?P.diffD(T,s.frist):null;q.tage=n;
  q.ohne=s.h<=0;q.auf=s.h>0&&s.rest<=0;q.rest=s.rest;
  if(q.platz)dazu('Recommendation',`rank ${q.platz} of ${dabei}`,PKT.reihe/(1+(q.platz-1)/8));else if(!q.gesperrt)dazu('Recommendation','not listed because it has no deadline',0);
  dazu('Value',`${P.fN(q.wert,0)} of 100`,PKT.wert*q.wert/100);
  if(n===null)dazu('Deadline','none entered',0);
  else if(n<0)dazu('Deadline',`${P.pl(-n,'day','days')} overdue`,PKT.frist);
  else{const nah=1/(1+n/14),da=bisHin(n),druck=s.rest>0?clamp(da>0?s.rest/da:1):0;q.da=da;q.druck=druck;
   dazu('Deadline',(n===0?'today':n===1?'tomorrow':`in ${n} days`)+(s.rest>0?`, ${std(s.rest)} left to do, ${std(da)} of free time until then`:''),PKT.frist*(1-(1-nah)*(1-druck)))}
  const W=kette(q,new Set()),frei1=q.folgt.filter(f=>f.sperrer.length+f.fremd.length===1).length;q.macht=frei1;q.hilft=q.folgt.length;
  if(q.folgt.length)dazu('Unblocks others',frei1?`unblocks ${P.pl(frei1,'step','steps')}`:`one of several predecessors for ${P.pl(q.folgt.length,'step','steps')}`,PKT.frei*clamp(W/100));
  const spaeter=s.plan>T?s.plan:x.s>T?x.s:'';
  if(s.plan&&s.plan<=T)dazu('Day plan',s.plan===T?'planned for today':`was planned for ${P.fDk(s.plan)}`,PKT.heute);
  if(s.muss)dazu('Must-do','marked by you',PKT.muss);
  if(spaeter)dazu('Start',s.plan>T?`not planned until ${P.fDk(spaeter)}`:`not before ${P.fDk(spaeter)}`,-10);
  q.spaeter=spaeter;q.p=Math.max(1,r1(t.reduce((a,z)=>a+z.p,0)));q.d=abstandVon(q.p);
  q.achtung=!q.gesperrt&&(s.ueber||s.bald||!!s.plan&&s.plan<=ende)}
 const ord=(a,b)=>b.p-a.p||(a.platz||1e6)-(b.platz||1e6)||a.s.x.ord-b.s.x.ord;
 /* Blocked steps move behind their farthest predecessor */
 const tief=(q,weg)=>{if(q.fest)return q.d;if(weg.has(q))return q.d;weg.add(q);if(q.gesperrt){let m=0,a=null;for(const id of q.sperrer){const v=von(id),d=tief(v,weg);if(d>m){m=d;a=v}}q.anker=a;q.d=clamp(Math.max(q.d,1.3,m+SCHRITT),0,DMAX)}weg.delete(q);q.fest=true;return q.d};for(const q of Q)tief(q,new Set());
 return{Q,von:id=>ix.has(id)?von(id):null,frei,ende,dabei,ord}}

/* ==================== What fits into the free hours of the next 7 days? ====================
   First everything that is due, overdue, planned or must-do in this time, by priority. The rest is filled by an exact knapsack method in half hours with the highest priority. */
function fuelle(L,frei,ende){
 const C=Math.max(0,Math.floor(frei*2+1e-6)),da=L.filter(q=>!q.gesperrt&&q.rest>0&&!(q.spaeter>ende)),w=q=>Math.max(1,Math.ceil(q.rest*2-1e-9)),drin=[],gross=[];let offen=C;
 const zuerst=q=>q.s.ueber||q.s.bald||q.s.plan&&q.s.plan<=ende||q.s.muss&&!q.s.frist;
 for(const q of da)if(zuerst(q)){if(w(q)<=offen){offen-=w(q);drin.push(q)}else gross.push(q)}
 const R=da.filter(q=>!zuerst(q)&&q.p>=STUFEN[2][2]&&w(q)<=offen);
 if(R.length&&offen>0){const n=R.length,V=new Float64Array(offen+1),N=new Uint8Array(n*(offen+1));for(let i=0;i<n;i++){const g=w(R[i]);for(let c=offen;c>=g;c--){const v=V[c-g]+R[i].p;if(v>V[c]+1e-9){V[c]=v;N[i*(offen+1)+c]=1}}}
  for(let i=n-1,c=offen;i>=0;i--)if(N[i*(offen+1)+c]){drin.push(R[i]);c-=w(R[i])}}
 for(const q of drin)q.passt=true;return{drin,gross,stunden:drin.reduce((a,q)=>a+q.rest,0),ohne:L.filter(q=>!q.gesperrt&&q.achtung&&!(q.rest>0)).length}}

function rechne(K){
 const E=bewerte(K),im=q=>K.reihe<0||q.i===K.reihe,L=E.Q.filter(im),bereit=L.filter(q=>!q.gesperrt).sort(E.ord),zu=L.filter(q=>q.gesperrt).sort((a,b)=>a.d-b.d||E.ord(a,b));
 bereit.forEach((q,n)=>{q.rang=n+1});for(const q of E.Q)q.fern=!im(q);
 return{K,...E,L,bereit,zu,fuell:fuelle(bereit,E.frei,E.ende),ziele:bereit.slice(0,5),erst:bereit[0]||null,ueber:L.filter(q=>q.s.ueber).length,c:[0,0],zm:1,feuer:true,flug:null}}

/* ==================== Position on the disk ==================== */
const vdc=n=>{let f=.5,r=0;n++;while(n>0){r+=f*(n%2);n=n>>1;f/=2}return r};
/* Hyperbolic circle around z with radius s: a circle again on the disk, result [center x, y, radius] */
const kreis=(z,s)=>{const q=hypRadius(s)**2,a=z[0]*z[0]+z[1]*z[1],n=1-q*a,f=(1-q)/n;return[z[0]*f,z[1]*f,Math.sqrt(q)*(1-a)/n]};
function lege(M,B){
 const klein=eng(B),R=M.R,nB=M.K.bereiche.length,N=Array(nB).fill(0);for(const q of M.Q)N[q.i]++;
 const g=N.map((n,i)=>n*(M.K.reihe<0||M.K.reihe===i?1:.3)),G=g.reduce((a,b)=>a+b,0),min=Math.min(klein?.6:.46,TAU/nB*.75),sek=[];let a=-Math.PI/2;
 for(const i of ring(nB)){const w=min+(TAU-nB*min)*(G?g[i]/G:1/nB);sek[i]={i,a,b:a+w,n:N[i],ziele:[]};a+=w}
 M.sek=sek;
 for(const s of sek){const Z=new Map();for(const q of M.Q)if(q.i===s.i){const k=q.s.ziel||'';Z.has(k)?Z.get(k).push(q):Z.set(k,[q])}
  const L=[...Z].map(([id,l])=>({id,l,ord:P.it(id)?.ord??1e9,titel:P.it(id)?.t||''})).sort((x,y)=>x.ord-y.ord),W=L.reduce((n,z)=>n+Math.sqrt(z.l.length),0),b0=s.b-s.a-.16;let o=s.a+.08;
  for(const z of L){const w=b0*Math.sqrt(z.l.length)/W;z.w=o+w/2;o+=w;s.ziele.push(z);z.l.sort((p,q)=>p.d-q.d||M.ord(p,q)).forEach((q,n)=>{q.zz=z;q.th=z.w+(vdc(n)-.5)*w*.86})}}
 const S=M.Q.slice().sort((p,q)=>p.d-q.d);const zahl=new Map();
 for(const q of S)if(q.gesperrt&&q.anker&&q.anker.i===q.i){const n=zahl.get(q.anker)||0;zahl.set(q.anker,n+1);q.th=q.anker.th+(n%2?1:-1)*Math.ceil(n/2)*.11+(n?0:.03)}
 /* The distance stays the same, only the direction makes way until nothing overlaps any more */
 const n=S.length,e=S.map(q=>R*hypRadius(q.d)),rr=S.map(q=>{q.gr=.052+.034*Math.sqrt(q.rest>0?Math.min(q.rest,20):1);const c=kreis([hypRadius(q.d),0],q.gr);return Math.max(klein?2:2.4,c[2]*R)+(q===M.erst?(klein?20:46):q.rang&&q.rang<6&&!q.fern?(klein?8:24):klein?1.6:2.4)}),t0=S.map(q=>q.th),lo=S.map((q,i)=>M.sek[q.i].a+Math.min(.09,rr[i]/e[i]*.7)),hi=S.map((q,i)=>M.sek[q.i].b-Math.min(.09,rr[i]/e[i]*.7));
 const cs=new Float64Array(n),sn=new Float64Array(n);for(let z=0;z<46;z++){for(let i=0;i<n;i++){cs[i]=Math.cos(S[i].th);sn[i]=Math.sin(S[i].th)}let ruhig=true;
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const m=rr[i]+rr[j];if(e[j]-e[i]>=m)break;const dx=e[i]*cs[i]-e[j]*cs[j],dy=e[i]*sn[i]-e[j]*sn[j],d=dx*dx+dy*dy;if(d>=m*m)continue;ruhig=false;
   const s=(m-Math.sqrt(d))*.5,v=cs[i]*sn[j]-sn[i]*cs[j]>=0?1:-1;S[i].th-=v*s*.5/e[i];S[j].th+=v*s*.5/e[j]}
  for(let i=0;i<n;i++)S[i].th=clamp(S[i].th+(t0[i]-S[i].th)*.03,lo[i],hi[i]);if(ruhig)break}
 for(const q of M.Q){const r=hypRadius(q.d);q.z=[r*Math.cos(q.th),r*Math.sin(q.th)]}
 /* Range: convex hull in the hyperbolic plane. In the Klein model shortest paths are straight, so the ordinary hull is enough there. */
 const kl=z=>{const f=2/(1+z[0]*z[0]+z[1]*z[1]);return[z[0]*f,z[1]*f]},pk=k=>{const f=1/(1+Math.sqrt(Math.max(0,1-k[0]*k[0]-k[1]*k[1])));return[k[0]*f,k[1]*f]};
 const H=M.fuell.drin.length>1?huelle([[0,0],...M.fuell.drin.map(q=>kl(q.z))]):[];M.huelleK=H.length>2?H:[];M.huelle=M.huelleK.map(pk)}

/* ==================== Tiling {7,3} ==================== */
/* Isometry z → (a·z+b)/(b*·z+a*), s: reflect first. As [a, ia, b, ib, s] */
const iso={mal(m,n){const s=m[4],a=n[0],c=s?-n[1]:n[1],b=n[2],d=s?-n[3]:n[3];return[m[0]*a-m[1]*c+m[2]*b+m[3]*d,m[0]*c+m[1]*a+m[3]*b-m[2]*d,m[0]*b-m[1]*d+m[2]*a+m[3]*c,m[0]*d+m[1]*b+m[3]*a-m[2]*c,s^n[4]]},
 auf(m,x,y){if(m[4])y=-y;const nr=m[0]*x-m[1]*y+m[2],ni=m[0]*y+m[1]*x+m[3],dr=m[2]*x+m[3]*y+m[0],di=m[2]*y-m[3]*x-m[1],d=dr*dr+di*di||1e-12;return[(nr*dr+ni*di)/d,(ni*dr-nr*di)/d]},
 nach(c){const f=1/Math.sqrt(Math.max(1e-9,1-c[0]*c[0]-c[1]*c[1]));return[f,0,-c[0]*f,-c[1]*f,0]}};
/* Circle that carries the geodesic through a and b: perpendicular to the rim. null: straight line through the center */
const orth=(ax,ay,bx,by)=>{const D=2*(ax*by-ay*bx);if(Math.abs(D)<1e-4)return null;const A=(1+ax*ax+ay*ay),C=(1+bx*bx+by*by),x=(A*by-C*ay)/D,y=(C*ax-A*bx)/D,r=x*x+y*y-1;return r>0&&r<900?[x,y,Math.sqrt(r)]:null};
let PF=null;
/* Tiles, edges, heptagrams and grid points at rest. The tiling looks the same everywhere, so the stock around the center is enough for every view. */
function pflaster(){
 if(PF)return PF;const p=7,q=3,r=Math.sqrt(Math.cos(Math.PI/p+Math.PI/q)/Math.cos(Math.PI/p-Math.PI/q)),E=Array.from({length:p},(_,i)=>[r*Math.cos(TAU*i/p-Math.PI/2),r*Math.sin(TAU*i/p-Math.PI/2)]);
 const S=E.map((a,i)=>{const b=E[(i+1)%p],c=orth(a[0],a[1],b[0],b[1]);return{m:[-c[1]/c[2],c[0]/c[2],0,-1/c[2],1],c}}),key=z=>Math.round(z[0]*4e3)+','+Math.round(z[1]*4e3),da=new Set(['0,0']),K=[{m:[1,0,0,0,0],z:[0,0]}];
 const rand=hypRadius(5);for(let i=0;i<K.length;i++)for(const s of S){const m=iso.mal(K[i].m,s.m),z=iso.auf(m,0,0),k=key(z);if(Math.hypot(z[0],z[1])<rand&&!da.has(k)){da.add(k);K.push({m,z})}}
 const kanten=[],sterne=[],punkte=[],fein=[],dk=new Set(),e1=E.map(v=>[v[0]*.8,v[1]*.8]);
 for(const k of K){const V=E.map(v=>iso.auf(k.m,v[0],v[1])),d=Math.hypot(k.z[0],k.z[1]);
  for(let j=0;j<p;j++){const a=V[j],b=V[(j+1)%p],s=key([(a[0]+b[0])/2,(a[1]+b[1])/2]);if(dk.has(s))continue;dk.add(s);kanten.push([a[0],a[1],b[0],b[1]]);
   if(d<hypRadius(3.9)){const w=moebius(b,a),l=Math.hypot(w[0],w[1]),D=2*Math.atanh(l);for(let n=0;n<8;n++){const t=hypRadius(D*n/8)/l,z=moebius([w[0]*t,w[1]*t],[-a[0],-a[1]]);punkte.push(z[0],z[1])}}}
  if(d<hypRadius(3.3)){const W=e1.map(v=>iso.auf(k.m,v[0],v[1]));for(let j=0;j<p;j++){const a=W[j],b=W[(j+3)%p];sterne.push([a[0],a[1],b[0],b[1]]);const w=moebius(b,a),l=Math.hypot(w[0],w[1]),D=2*Math.atanh(l);for(let n=0;n<11;n++){const t=hypRadius(D*(n+.5)/11)/l,z=moebius([w[0]*t,w[1]*t],[-a[0],-a[1]]);fein.push(z[0],z[1])}}}}
 return PF={kanten,sterne,punkte:Float64Array.from(punkte),fein:Float64Array.from(fein),spiegel:S}}
/* Bring view c back to the central tile: this way the tiling reaches the rim in every direction */
function blickIso(c){const S=pflaster().spiegel;let z=[c[0],c[1]],g=[1,0,0,0,0];for(let n=0;n<40;n++){const s=S.find(s=>Math.hypot(z[0]-s.c[0],z[1]-s.c[1])<s.c[2]-1e-6);if(!s)break;z=iso.auf(s.m,z[0],z[1]);g=iso.mal(g,s.m)}return iso.mal(iso.nach(c),g)}

/* ==================== Movement: isometries only ==================== */
const heim=M=>flieg(M,[0,0]);
function flieg(M,ziel){M.flug={von:M.c.slice(),nach:ziel.slice(),fv:(M.fk||[0,0]).slice(),t0:null}}
/* Point on the shortest path from a to b */
const unterwegs=(a,b,t)=>{const m=moebius(b,a),r=Math.hypot(m[0],m[1]);if(r<1e-9)return b.slice();const s=hypRadius(2*Math.atanh(Math.min(r,.9999999))*t)/r;return moebius([m[0]*s,m[1]*s],[-a[0],-a[1]])};
/* View center c for which the point w of the plane lies exactly under the image point q: (w−c)/(1−c*w)=q */
const greife=(w,q)=>{const A=Mathe.mal(q,w),B=[w[0]-q[0],w[1]-q[1]],C=Mathe.mal(A,[B[0],-B[1]]),n=1-A[0]*A[0]-A[1]*A[1];return[(B[0]+C[0])/n,(B[1]+C[1])/n]};
const imKreis=(z,m)=>{const r=Math.hypot(z[0],z[1]);return r>m?[z[0]*m/r,z[1]*m/r]:z};
const fokus=(M,wahl)=>wahl&&M.von(wahl)||M.erst;
function blicke(M,t,f){
 if(M.w!==f.wahl){const q=f.wahl&&M.von(f.wahl);if(M.w===undefined){if(q)M.c=q.z.slice()}else if(q)flieg(M,q.z);else if(!f.wahl)heim(M);M.w=f.wahl}
 const F=fokus(M,f.wahl),fz=F?F.z:[0,0];
 if(M.flug){const u=M.flug;u.t0??=t;const a=f.ruhig?1:clamp((t-u.t0)/.95),e=einaus(a);M.c=unterwegs(u.von,u.nach,e);M.fk=unterwegs(u.fv,fz,e);if(a>=1){M.c=u.nach;M.fk=fz.slice();M.flug=null}}else M.fk=fz.slice();
 const k=M.c[0]+'|'+M.c[1]+'|'+M.zm+'|'+M.R;if(k!==M.k0){M.k0=k;projiziere(M)}}
function projiziere(M){
 const R=M.Rz=M.R*M.zm,min=(eng(M.B)?1.5:1.7)*Math.min(1.4,M.zm);
 for(const p of M.punkte){const q=p.q,w=moebius(q.z,M.c),k=kreis(w,q.gr);q.w=w;p.x=M.X+k[0]*R;p.y=M.Y+k[1]*R;p.r=Math.max(min,k[2]*R)}
 M.stand=(M.stand||0)+1}

/* ==================== Image ==================== */
const bogen=(g,a,b,X,Y,R)=>{const c=orth(a[0],a[1],b[0],b[1]);g.moveTo(X+a[0]*R,Y+a[1]*R);if(!c){g.lineTo(X+b[0]*R,Y+b[1]*R);return}const u=Math.atan2(a[1]-c[1],a[0]-c[0]),v=Math.atan2(b[1]-c[1],b[0]-c[0]);let d=v-u;d-=TAU*Math.round(d/TAU);g.arc(X+c[0]*R,Y+c[1]*R,c[2]*R,u,v,d<0)};
/* Text on an arc, rotated in the lower half so that it stays readable */
function ringText(g,text,X,Y,R,mitte,breite){const w=g.measureText('0').width,n=text.length;if(n*w>breite*R)return false;const unten=Math.sin(mitte)>0,s=w/R*(unten?-1:1);g.textAlign='center';g.textBaseline='middle';
 for(let i=0;i<n;i++){const a=mitte+(i-(n-1)/2)*s;g.save();g.translate(X+R*Math.cos(a),Y+R*Math.sin(a));g.rotate(a+(unten?-Math.PI/2:Math.PI/2));g.fillText(text[i],0,0);g.restore()}return true}
/* Text with a dark edge: readable above the net without covering it with boxes */
const schrift=(g,t,x,y,col,saum=5)=>{g.globalAlpha=.92;g.strokeStyle=Look.f.dunkel;g.lineWidth=saum;g.lineJoin='round';g.strokeText(t,x,y);g.globalAlpha=1;g.fillStyle=col;g.fillText(t,x,y)};
const stoesst=(a,L)=>{let s=0;for(const b of L){const x=Math.min(a[2],b[2])-Math.max(a[0],b[0]),y=Math.min(a[3],b[3])-Math.max(a[1],b[1]);if(x>0&&y>0)s+=x*y}return s};
const vorn=(M,B,D)=>{const c=M.blatt||(M.blatt=document.createElement('canvas')),w=Math.round(B.W*D),hh=Math.round(B.H*D);if(c.width!==w||c.height!==hh){c.width=w;c.height=hh}const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,w,hh);g.setTransform(D,0,0,D,0,0);g.setLineDash([]);return g};

function grund(g,M,f,flug){
 const F=f.f,{X,Y}=M,R=M.Rz,T=pflaster(),I=blickIso(M.c),lim=flug?.93:.996;
 g.lineWidth=.7;
 for(const[L,a,col,rand]of[[T.sterne,.62,F.kante,flug?.62:.9],[T.kanten,.95,F.kante,lim]]){g.strokeStyle=col;g.globalAlpha=a;g.beginPath();for(const e of L){const a=iso.auf(I,e[0],e[1]);if(a[0]*a[0]+a[1]*a[1]>rand)continue;const b=iso.auf(I,e[2],e[3]);bogen(g,a,b,X,Y,R)}g.stroke()}
 /* Grid points on the edges. Inside the range they glow in the color of the free hours, along with the points on the heptagrams. */
 const H=M.feuer&&M.huelleK.length?M.huelleK:null,innen=new Path2D(),aussen=new Path2D(),c=M.c;
 const drin=w=>{const z=moebius(w,[-c[0],-c[1]]),k=2/(1+z[0]*z[0]+z[1]*z[1]),x=z[0]*k,y=z[1]*k;for(let j=0;j<H.length;j++){const a=H[j],b=H[(j+1)%H.length];if((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])<0)return false}return true};
 for(const[P0,fein]of[[T.punkte,false],[H?T.fein:[],true]])for(let i=0;i<P0.length;i+=2){const w=iso.auf(I,P0[i],P0[i+1]),r=w[0]*w[0]+w[1]*w[1];if(r>(fein?.82:.93))continue;const an=H?drin(w):false;if(fein&&!an)continue;const s=(fein?.6:.85)+(an?1.1:.95)*(1-r);
  (an?innen:aussen).rect(X+w[0]*R-s/2,Y+w[1]*R-s/2,s,s)}
 g.fillStyle=F.a;g.globalAlpha=.6;g.fill(aussen);g.fillStyle=F.frei;g.globalAlpha=1;g.fill(innen)}

function ringe(g,M,B,f){
 const F=f.f,{X,Y}=M,R=M.Rz;
 for(const[d,wort]of STUFEN){const r=hypRadius(d),a=M.c[0]**2+M.c[1]**2,n=1-r*r*a,x=X-M.c[0]*(1-r*r)/n*R,y=Y-M.c[1]*(1-r*r)/n*R,q=r*(1-a)/n*R;if(q<5)continue;
  g.strokeStyle=F.a;g.globalAlpha=d===1?.85:d===2?.6:.45;g.lineWidth=d===1?1.2:1;g.beginPath();g.arc(x,y,q,0,TAU);g.stroke();
  /* Tick marks: 60 equal angles around the center, measured from the same point */
  if(q>40){g.globalAlpha*=.8;g.beginPath();for(let k=0;k<60;k++){const w=TAU*k/60,l=k%5?.03:.07,u=moebius([r*Math.cos(w),r*Math.sin(w)],M.c),v=moebius([hypRadius(d+l)*Math.cos(w),hypRadius(d+l)*Math.sin(w)],M.c);g.moveTo(X+u[0]*R,Y+u[1]*R);g.lineTo(X+v[0]*R,Y+v[1]*R)}g.stroke()}
  M.ringe.push({d,wort,x,y,q})}}

function rand(g,M,B,f){
 const F=f.f,{X,Y}=M,R=M.Rz,klein=eng(B),b=klein?11:14,r=R+3+b/2,wo=a=>{const w=moebius([Math.cos(a),Math.sin(a)],M.c);return Math.atan2(w[1],w[0])};
 g.globalAlpha=.9;g.strokeStyle=F.a;g.lineWidth=1.1;g.beginPath();g.arc(X,Y,R+1,0,TAU);g.stroke();
 g.globalAlpha=.5;g.lineWidth=.8;g.beginPath();g.arc(X,Y,R+5+b,0,TAU);g.stroke();
 /* Borders of the areas: shortest paths from the center to the rim */
 const o=moebius([0,0],M.c);g.strokeStyle=F.a;g.globalAlpha=.7;g.setLineDash([1.5,5]);g.lineWidth=1.3;g.beginPath();for(const s of M.sek){const e=wo(s.a);bogen(g,o,[Math.cos(e)*.99999,Math.sin(e)*.99999],X,Y,R)}g.stroke();g.setLineDash([]);
 g.font=`600 ${klein?11:12}px ${MONO}`;const zw=g.measureText('0').width;
 for(const s of M.sek){let a=wo(s.a),e=wo(s.b);while(e<a)e+=TAU;const dim=M.K.reihe>=0&&M.K.reihe!==s.i,m=(a+e)/2,name=klein?M.K.kurz[s.i]:M.K.namen[s.i];let txt=name+' '+s.n,halb=(txt.length+2)*zw/2/r,passt=halb*2<e-a-.06;
  /* More than six share the rim: where a name does not fit, the number of the area stands there */if(!passt&&M.K.namen.length>6){txt=String(s.i+1).padStart(2,'0');halb=(txt.length+2)*zw/2/r;passt=halb*2<e-a-.06}
  g.globalAlpha=dim?.28:.95;g.strokeStyle=Muster.fuellung(g,s.i,F.bereich[s.i],klein?18:22,1.25);g.lineWidth=b-2;g.beginPath();
  if(passt){g.arc(X,Y,r,a+.02,m-halb);g.moveTo(X+r*Math.cos(m+halb),Y+r*Math.sin(m+halb));g.arc(X,Y,r,m+halb,e-.02)}else if(e-a>.05)g.arc(X,Y,r,a+.02,e-.02);g.stroke();
  g.globalAlpha=dim?.4:1;g.fillStyle=dim?F.matt:F.tinte;if(passt){ringText(g,txt,X,Y,r,m,TAU);for(let k=-1;k<=1;k++){const v=m+k*halb*.8,x=X+r*Math.cos(v),y=Y+r*Math.sin(v);M.namen.push([x-16,y-9,x+16,y+9])}}
  g.strokeStyle=F.a;g.lineWidth=1.4;g.globalAlpha=.9;g.beginPath();g.moveTo(X+(R+1)*Math.cos(a),Y+(R+1)*Math.sin(a));g.lineTo(X+(R+5+b)*Math.cos(a),Y+(R+5+b)*Math.sin(a));g.stroke();
  /* Goals lie at infinity, so on the rim */
  g.fillStyle=F.bereich[s.i];g.globalAlpha=dim?.3:.8;for(const z of s.ziele){const w=wo(z.w),k=klein?1.6:2.4;z.x=X+(R-3)*Math.cos(w);z.y=Y+(R-3)*Math.sin(w);z.r=w;raute(g,z.x,z.y,k);g.fill()}}}
const raute=(g,x,y,k)=>{g.beginPath();g.moveTo(x,y-k);g.lineTo(x+k,y);g.lineTo(x,y+k);g.lineTo(x-k,y);g.closePath()};

function feuer(g,M,f){if(!M.feuer||!M.huelle.length)return;const{X,Y}=M,R=M.Rz,V=M.huelle.map(z=>moebius(z,M.c));g.strokeStyle=f.f.frei;g.globalAlpha=.95;g.lineWidth=1.3;g.beginPath();V.forEach((a,i)=>bogen(g,a,V[(i+1)%V.length],X,Y,R));g.stroke()}

/* Crosshairs: two geodesics that cross at right angles in the target, with tick marks at equal distances */
function fadenkreuz(g,M,f,luft){
 const F=f.f,{X,Y}=M,R=M.Rz,z=M.fk,l=Math.hypot(z[0],z[1]);if(l<1e-6)return;const e=[z[0]/l,z[1]/l],n=[-e[1],e[0]],an=(d,s)=>{const t=hypRadius(Math.abs(s))*Math.sign(s);return moebius(moebius([d[0]*t,d[1]*t],[-z[0],-z[1]]),M.c)},w=moebius(z,M.c),mass=R*(1-w[0]*w[0]-w[1]*w[1])/2,s0=Math.min(2.4,luft/Math.max(1,mass));
 g.strokeStyle=F.hell;g.lineWidth=.9;g.globalAlpha=.55;g.beginPath();for(const d of[e,n])for(const v of[1,-1])bogen(g,an(d,v*s0),an(d,v*9),X,Y,R);g.stroke();
 if(hypAbst([0,0],z)>s0+.12){g.globalAlpha=.95;g.lineWidth=1.5;g.beginPath();bogen(g,moebius([e[0]*.05,e[1]*.05],M.c),an(e,-s0),X,Y,R);g.stroke();g.lineWidth=.9}
 g.globalAlpha=.8;g.beginPath();for(const d of[e,n]){const q=d===e?n:e;for(let k=-18;k<=18;k++){const s=k*.25;if(Math.abs(s)<=s0+.05)continue;const p=an(d,s),p2=an(d,s+.01),dx=p2[0]-p[0],dy=p2[1]-p[1],L=Math.hypot(dx,dy)||1,m=(k%4?2.2:5)*(.25+.75*(1-p[0]*p[0]-p[1]*p[1]));g.moveTo(X+p[0]*R-dy/L*m,Y+p[1]*R+dx/L*m);g.lineTo(X+p[0]*R+dy/L*m,Y+p[1]*R-dx/L*m)}}g.stroke()}

function schritte(g,M,B,f,nur){
 const F=f.f,K=M.K,L=nur?[nur]:M.punkte.slice().sort((a,b)=>a.r-b.r),imZeit=s=>!s.datum||s.ueber||s.datum<=K.bis&&s.datum>=K.von;
 for(const p of L){const q=p.q,s=q.s,r=p.r,col=F.bereich[q.i],a=(q.fern?.22:1)*(imZeit(s)?1:.5);if(p.x<-r||p.y<-r||p.x>B.W+r||p.y>B.H+r)continue;
  if(r<4.2){g.globalAlpha=a*(q.gesperrt?.8:1);g.beginPath();g.arc(p.x,p.y,q.gesperrt?Math.max(1.2,r-.6):r,0,TAU);if(q.gesperrt){g.fillStyle=F.dunkel;g.fill();g.strokeStyle=col;g.lineWidth=.9;g.stroke()}else{g.fillStyle=s.ueber?F.rot:q.rang<6&&!q.fern?F.hell:col;g.fill()}
   if(q.passt&&M.feuer&&!q.fern&&r>2.6){g.strokeStyle=F.frei;g.lineWidth=.9;g.beginPath();g.arc(p.x,p.y,r+2,0,TAU);g.stroke()}continue}
  g.globalAlpha=Math.max(a,.5);g.fillStyle=F.dunkel;g.beginPath();g.arc(p.x,p.y,r,0,TAU);g.fill();g.globalAlpha=a;
  if(!q.gesperrt){g.fillStyle=Muster.fuellung(g,q.i,col,r>16?26:18,1.3);g.globalAlpha=a*(q.rang<6?.95:.8);g.fill();g.globalAlpha=a}
  g.strokeStyle=s.ueber?F.rot:q.rang===1&&!q.fern?F.hell:col;g.lineWidth=q.rang<6&&!q.fern?1.8:1.2;if(q.ohne)g.setLineDash([3,3]);g.stroke();g.setLineDash([]);
  if(q.gesperrt){g.lineWidth=1.3;g.strokeStyle=col;g.beginPath();g.moveTo(p.x-r*.5,p.y);g.lineTo(p.x+r*.5,p.y);g.stroke()}
  if(q.passt&&M.feuer&&!q.fern){g.strokeStyle=F.frei;g.lineWidth=1.1;g.beginPath();g.arc(p.x,p.y,r+3,0,TAU);g.stroke()}
  if(r>15&&!q.gesperrt&&!q.fern)zeichenVon(g,q,p,F)}
 g.globalAlpha=1}
/* Seal of the title: the same words always produce the same sign */
function zeichenVon(g,q,p,F){const S=q.sg||(q.sg=siegel(q.titel,5,7)),k=p.r*.52;g.globalAlpha=1;g.fillStyle=F.dunkel;g.beginPath();g.arc(p.x,p.y,p.r*.72,0,TAU);g.globalAlpha=.7;g.fill();g.globalAlpha=1;g.strokeStyle=F.hell;g.lineWidth=1.3;g.lineJoin='round';g.beginPath();S.forEach(([x,y],i)=>i?g.lineTo(p.x+x*k,p.y+y*k):g.moveTo(p.x+x*k,p.y+y*k));g.stroke();g.beginPath();g.arc(p.x+S[0][0]*k,p.y+S[0][1]*k,1.9,0,TAU);g.fillStyle=F.hell;g.fill()}

/* Links: to the steps that become free, to the predecessors and to the goal on the rim */
function wege(g,M,B,f,wer,stark){
 const F=f.f,{X,Y}=M,R=M.Rz;M.bahnen=[];
 for(const q of wer){const voll=stark.has(q),v=q.w;g.lineWidth=voll?1.5:1;g.strokeStyle=F.a;g.globalAlpha=voll?.95:.5;g.beginPath();for(const n of q.folgt.slice(0,14)){bogen(g,v,n.w,X,Y,R);if(voll||q.rang<6)M.bahnen.push([q.z,n.z])}g.stroke();
  if(!voll)continue;g.strokeStyle=F.gold;g.globalAlpha=.9;g.beginPath();for(const id of q.sperrer.slice(0,8)){const n=M.von(id);bogen(g,n.w,v,X,Y,R);M.bahnen.push([n.z,q.z])}g.stroke();
  if(q.zz?.id){const e=q.zz.r;g.setLineDash([2,3]);g.strokeStyle=F.hell;g.globalAlpha=.7;g.lineWidth=1;g.beginPath();bogen(g,v,[Math.cos(e)*.99999,Math.sin(e)*.99999],X,Y,R);g.stroke();g.setLineDash([]);g.globalAlpha=1;g.fillStyle=F.hell;raute(g,q.zz.x,q.zz.y,4.5);g.fill()}}}

/* Range finder around the target: days until the deadline, open hours, value */
const tageText=q=>q.tage===null?'no deadline':q.tage<0?P.pl(-q.tage,'day','days')+' late':q.tage===0?'today':q.tage===1?'tomorrow':P.pl(q.tage,'day','days')+' left',stdText=q=>q.ohne?'no estimate':q.auf?'estimate spent':std(q.rest);
function messer(g,M,B,f,q,p,r){
 const F=f.f,x=p.x,y=p.y,teil=(m,w,n,an,col)=>{for(let k=0;k<n;k++){const a=m+w*((k+.5)/n-.5),l=k%5===0?8:5,ok=k<an;g.globalAlpha=ok?1:.38;g.strokeStyle=ok?col:F.a;g.lineWidth=ok?2:1;g.beginPath();g.moveTo(x+r*Math.cos(a),y+r*Math.sin(a));g.lineTo(x+(r+l)*Math.cos(a),y+(r+l)*Math.sin(a));g.stroke()}};
 g.globalAlpha=.9;g.strokeStyle=F.hell;g.lineWidth=1;g.beginPath();for(const m of[Math.PI,0,Math.PI/2]){g.moveTo(x+(r-3)*Math.cos(m-.72),y+(r-3)*Math.sin(m-.72));g.arc(x,y,r-3,m-.72,m+.72)}g.stroke();
 const spat=q.tage!==null&&q.tage<0;teil(Math.PI,-1.4,14,q.tage===null?0:spat?14:Math.min(14,Math.max(q.tage,.5)),spat?F.rot:F.hell);teil(0,-1.4,12,q.rest>0?Math.min(12,q.rest):0,F.hell);teil(Math.PI/2,-1.4,10,q.wert/10,F.hell)}

/* At most two lines, wrapped at spaces */
const umbruch=(t,n)=>{if(t.length<=n)return[t];let i=t.lastIndexOf(' ',n);if(i<n*.4)i=n;return[t.slice(0,i).trimEnd(),kurz(t.slice(i).trimStart(),n)]};
function schild(g,zeilen,F){/* zeilen: [[text, size, weight, color]] */
 let w=0,hh=0;for(const z of zeilen){g.font=`${z[2]} ${z[1]}px ${MONO}`;z.w=g.measureText(z[0]).width;w=Math.max(w,z.w);hh+=z[1]*1.32}
 return{w:w+10,h:hh+5,mal(x,y,links=true){g.textBaseline='alphabetic';g.textAlign='left';for(const saum of[true,false]){let v=y+2;for(const z of zeilen){v+=z[1]*1.32;g.font=`${z[2]} ${z[1]}px ${MONO}`;const a=links?x+5:x+w+5-z.w,b=v-z[1]*.32;if(saum){g.globalAlpha=.92;g.strokeStyle=F.dunkel;g.lineWidth=5.5;g.lineJoin='round';g.strokeText(z[0],a,b)}else{g.globalAlpha=1;g.fillStyle=z[3];g.fillText(z[0],a,b)}}}}}}
/* Looks for a free place for a label around a point */
function platziere(g,M,B,S,p,ab,voll,pflicht=false){
 const P0=[];for(const k of[1,1.6,2.4])for(const[u,v]of[[1,0],[-1,0],[0,-1],[0,1],[.75,-.75],[-.75,-.75],[.75,.75],[-.75,.75]])P0.push([u*(ab*k)+(u>0?0:u<0?-S.w:-S.w/2),v*(ab*k)+(v>0?0:v<0?-S.h:-S.h/2),u,v,k]);
 let best=null,bw=1/0;for(const[dx,dy,u,v,k]of P0){const x=p.x+dx,y=p.y+dy,r=[x,y,x+S.w,y+S.h];if(x<4||y<4||r[2]>B.w-4||r[3]>B.h-2)continue;const w=stoesst(r,voll)*10+(k-1)*120+(u?0:14);if(w<bw){bw=w;best=[x,y,r,u,k]}}
 if(!best||!pflicht&&bw>1500)return false;voll.push(best[2]);
 if(best[4]>1){const r=best[2],zx=clamp(p.x,r[0],r[2]),zy=clamp(p.y,r[1],r[3]),d=Math.hypot(zx-p.x,zy-p.y);if(d>p.r+4){g.globalAlpha=.85;g.lineWidth=1;g.strokeStyle=M.K.f.hell;g.beginPath();g.moveTo(p.x+(zx-p.x)*(p.r+3)/d,p.y+(zy-p.y)*(p.r+3)/d);g.lineTo(zx,zy);g.stroke()}}S.mal(best[0],best[1],best[3]>=0);return true}
const grundKurz=q=>q.gesperrt?(q.rueck?'waiting for a reply':'blocked'):q.s.ueber?P.pl(-q.tage,'day','days')+' overdue':q.tage===0?'due today':q.tage===1?'due tomorrow':q.tage!==null&&q.tage<=14?`due in ${P.pl(q.tage,'day','days')}`:q.macht?`unblocks ${P.pl(q.macht,'step','steps')}`:q.s.plan===P.today()?'planned for today':q.tage!==null?`due ${P.fD(q.s.frist)}`:`value ${P.fN(q.wert,0)}`;

/* On the phone the name of the target stands in the upper corner. It is drawn on its own, so it stays there while the picture makes room for the sheet. */
const oben=(g,B,F,q)=>quer(B)?schild(g,[[(q.rang?q.rang+' ':'')+kurz(q.titel,22),13,700,F.hell],[tageText(q),11,500,q.s.ueber?F.rot:F.tinte],[stdText(q),11,500,F.tinte],['Value '+P.fN(q.wert,0),11,500,F.tinte]],F)
 :schild(g,[[(q.rang?q.rang+' ':'')+kurz(q.titel,Math.floor((B.w-20)/7.9)),13,700,F.hell],[kurz([tageText(q),stdText(q),'Value '+P.fN(q.wert,0)].join(' · '),Math.floor((B.w-20)/6.7)),11,500,q.s.ueber?F.rot:F.tinte]],F);
function schilder(g,M,B,f,F0,Fp){
 const F=f.f,klein=eng(B),voll=[],punkt=q=>M.punkte[q.n],o=moebius([0,0],M.c),dx=M.X+o[0]*M.Rz,dy=M.Y+o[1]*M.Rz;
 for(const p of M.punkte)if(p.r>=(klein?4:6)||p.q.rang<6&&!p.q.fern)voll.push([p.x-p.r-3,p.y-p.r-3,p.x+p.r+3,p.y+p.r+3]);
 voll.push(...M.namen,[dx-13,dy-8,dx+13,dy+20]);
 const text=(t,x,y,m,col)=>{const w=g.measureText(t).width,l=m<0?x-w:m>0?x:x-w/2;g.textAlign='left';g.textBaseline='middle';schrift(g,t,l,y+.5,col);voll.push([l-3,y-9,l+w+3,y+9])};
 if(F0){const p=Fp,r=M.mr;voll.push([p.x-r-9,p.y-r-9,p.x+r+9,p.y+r+9]);
  if(!klein){g.font=`600 12px ${MONO}`;for(const[t,m,col]of[[tageText(F0),-1,F0.s.ueber?F.rot:F.hell],[stdText(F0),1,F.hell]]){const w=g.measureText(t).width;let best=null,bw=1/0;for(const[u,v]of[[14,0],[7,-20],[7,20],[-2,-32],[-2,34]]){const x=p.x+m*(r+u),y=p.y+v,l=m<0?x-w:x,k=stoesst([l,y-9,l+w,y+9],voll)+Math.abs(v)*2+(l<4||l+w>B.w-4?1e4:0);if(k<bw){bw=k;best=[x,y]}}text(t,best[0],best[1],m,col)}text('Value '+P.fN(F0.wert,0),p.x,p.y+r+20,0,F.hell);
   const rg=F0.rang?F0.rang+' ':'',S=schild(g,umbruch(F0.titel,26).map((t,i)=>[(i?' '.repeat(rg.length):rg)+t,15,700,F.hell]),F);
   /* Title above or below the target, wherever it covers the least. If it stands apart, a line leads there. */
   let best=null,bw=1/0;for(const v of[-1,1])for(const k of[0,1])for(const u of[0,.15,-.15,.3,-.3,.45,-.45,.62,-.62]){const x=clamp(p.x-S.w/2+u*S.w*.8,6,B.w-S.w-6),y=v<0?p.y-r-11-S.h-k*26:p.y+r+31+k*26;if(y<3||y+S.h>B.h-3)continue;const w=(v>0?90:0)+k*240+Math.abs(u)*150+stoesst([x,y,x+S.w,y+S.h],voll)*2;if(w<bw){bw=w;best=[x,y,k,v]}}
   if(best){if(best[2]){g.globalAlpha=.85;g.strokeStyle=F.hell;g.lineWidth=1;g.beginPath();const y=best[3]<0?best[1]+S.h:best[1],lx=clamp(p.x,best[0]+8,best[0]+S.w-8),w=Math.atan2(y-p.y,lx-p.x);g.moveTo(lx,y);g.lineTo(p.x+(r+8)*Math.cos(w),p.y+(r+8)*Math.sin(w));g.stroke()}S.mal(best[0],best[1]);voll.push([best[0],best[1],best[0]+S.w,best[1]+S.h])}}
  else{const S=oben(g,B,F,F0);voll.push([0,0,5+S.w,4+S.h])}}
 /* Rings: word at the top, or at the next free place on the ring */
 g.font=`600 11px ${MONO}`;for(const r of M.ringe){if(r.q<26)continue;const w=g.measureText(r.wort).width/2+4;let best=null,bw=2500;
  for(const n of[0,1,-1,2,-2,3,-3,5,-5,8,-8,12]){const a=-Math.PI/2+n*TAU/24,u=moebius([hypRadius(r.d)*Math.cos(a),hypRadius(r.d)*Math.sin(a)],M.c),x=M.X+u[0]*M.Rz,y=M.Y+u[1]*M.Rz;if(x<w+2||y<9||x>B.w-w-2||y>B.h-9)continue;const k=stoesst([x-w,y-7,x+w,y+7],voll)*6+Math.abs(n)*8;if(k<bw){bw=k;best=[x,y]}}
  if(!best)continue;const[x,y]=best;voll.push([x-w,y-8,x+w,y+8]);g.textAlign='center';g.textBaseline='middle';schrift(g,r.wort,x,y+.5,F.a,6)}
 /* Who else gets a name? Without a selection the next ranks, with a selection the neighborhood */
 let L=[];if(f.e?.id&&f.wahl===f.e.id);else if(!f.wahl)L=M.ziele.filter(q=>q!==F0).slice(0,klein?4:B.w<620?3:4);
 else if(F0){const nah=M.Q.filter(q=>q!==F0&&!q.fern).map(q=>[hypAbst(q.z,F0.z),q]).sort((a,b)=>a[0]-b[0]).map(e=>e[1]),n=klein?3:7;L=[...new Set([...F0.sperrer.slice(0,3).map(M.von),...F0.folgt.slice(0,3),...nah.slice(0,12)])].filter(q=>punkt(q).r>=(klein?4:5)).slice(0,n)}
 for(const q of L){const p=punkt(q);if(p.x<0||p.x>B.w||p.y<0||p.y>B.h)continue;const rg=q.rang&&q.rang<6?q.rang+' ':'',T=f.wahl?[[rg+kurz(q.titel,klein?15:24),klein?11:12,q.rang<6?700:500,q.gesperrt?F.matt:F.tinte]]:klein?[[String(q.rang),13,700,F.hell]]:[[rg+kurz(q.titel,24),12.5,700,F.tinte],[grundKurz(q),11,500,q.s.ueber?F.rot:F.matt]];platziere(g,M,B,schild(g,T,F),p,p.r+(klein?3:7),voll,!f.wahl)}
 /* You: the center from which everything is measured */
 g.globalAlpha=1;g.strokeStyle=g.fillStyle=F.hell;g.lineWidth=1.4;g.beginPath();g.arc(dx,dy,5,0,TAU);g.stroke();g.beginPath();g.arc(dx,dy,1.7,0,TAU);g.fill();if(Math.hypot(o[0],o[1])<.9&&!f.e?.id){g.font=`600 11px ${MONO}`;g.textAlign='center';g.textBaseline='middle';schrift(g,'you',dx,dy+13,F.hell,4)}
 if(!klein)legende(g,M,B,F)}
function legende(g,M,B,F){
 const Z=[];if(M.erst)Z.push(['punkt','Size: open hours']);if(M.zu.length)Z.push(['zu','Blocked, waiting for a predecessor']);if(M.feuer&&M.huelle.length)Z.push(['feuer','In range this week']);
 g.font=`500 11px ${MONO}`;g.textAlign='left';g.textBaseline='middle';Z.reverse().forEach(([a,t],n)=>{const y=B.h-12-n*18,w=g.measureText(t).width+26,dy=Math.abs(y-M.Y),R=M.Rz+20,frei=M.X-(dy<R?Math.sqrt(R*R-dy*dy):0);if(w+10>frei)return;g.globalAlpha=1;g.fillStyle=F.matt;g.fillText(t,28,y+.5);
  if(a==='feuer'){g.strokeStyle=F.frei;g.lineWidth=1.4;g.beginPath();g.moveTo(9,y+4);g.quadraticCurveTo(16,y+3,23,y-5);g.stroke()}else{g.strokeStyle=F.a;g.lineWidth=1.2;g.beginPath();g.arc(16,y,5,0,TAU);if(a==='punkt'){g.fillStyle=F.a;g.moveTo(9,y);g.arc(7.5,y,1.6,0,TAU)}else{g.moveTo(13.5,y);g.lineTo(18.5,y)}g.stroke()}})}

/* ==================== Shaking: the next target is chambered ==================== */
const FLUG=.3,SITZT=1.3;
/* What counts most for this step, as [points, text], the strongest first */
const stark=(q,n)=>q.teile.filter(z=>z.p>0).sort((a,b)=>b.p-a.p).slice(0,n).map(z=>[z.p,z.name==='Recommendation'?'Recommended, '+z.text.replace(/ of \d+$/,''):z.name==='Unblocks others'?z.text[0].toUpperCase()+z.text.slice(1):z.name+' '+z.text.split(',')[0]]);
/* A drum with up to five chambers turns around the target. The chamber at the top holds the number of the target. Below it stands what the target owes its place to. */
function trommel(g,M,B,f,e){
 const F=f.f,q=M.von(e.id),p=q&&M.punkte[q.n];if(!p)return;const klein=eng(B),n=e.von,da=f.ruhig||e.fertig?1:weich(clamp((e.s-.12)/.35)),dreh=f.ruhig||e.fertig?1:einaus(clamp((e.s-.1)/(SITZT-.1))),sitzt=f.ruhig||e.fertig?1:clamp((e.s-SITZT)/.22),X=e.s<FLUG+.9&&!e.fertig&&!f.ruhig?M.X:p.x,Y=e.s<FLUG+.9&&!e.fertig&&!f.ruhig?M.Y:p.y,r=M.mr+(klein?33:44),b=klein?11:13;
 g.save();g.textAlign='center';g.textBaseline='middle';
 /* The net steps back so that the target and its reasons can be read */
 g.globalAlpha=.68*sitzt;g.fillStyle=F.dunkel;g.beginPath();g.arc(M.X,M.Y,M.Rz+1,0,TAU);g.fill();if(sitzt>0){g.globalAlpha=.8*sitzt;g.beginPath();g.arc(p.x,p.y,r+b+3,0,TAU);g.fill();const v=.68*sitzt;schritte(g,M,B,f,p);g.globalAlpha=v;messer(g,M,B,f,q,p,M.mr)}
 g.globalAlpha=.82*da*(1-sitzt);g.strokeStyle=F.dunkel;g.lineWidth=2*b+4;g.beginPath();g.arc(X,Y,r,0,TAU);g.stroke();
 g.globalAlpha=.8*da;g.strokeStyle=F.a;g.lineWidth=1;for(const v of[-b-3,b+3]){g.beginPath();g.arc(X,Y,r+v,0,TAU);g.stroke()}
 g.beginPath();for(let k=0;k<60;k++){const w=TAU*k/60+dreh*TAU/n;g.moveTo(X+(r+b+3)*Math.cos(w),Y+(r+b+3)*Math.sin(w));g.lineTo(X+(r+b+(k%5?5:8))*Math.cos(w),Y+(r+b+(k%5?5:8))*Math.sin(w))}g.stroke();
 const weg=(e.nr-1+dreh+(n>1?1-dreh:0)*-n)*TAU/n;                              // one full turn more, so that it reads as a drum
 for(let k=0;k<n;k++){const w=-Math.PI/2+(k+1)*TAU/n-weg-TAU/n,x=X+r*Math.cos(w),y=Y+r*Math.sin(w),an=k===e.nr&&sitzt>0;g.globalAlpha=da;g.fillStyle=F.dunkel;g.beginPath();g.arc(x,y,b-1,0,TAU);g.fill();if(an){g.globalAlpha=da*sitzt;g.fillStyle=F.hell;g.fill()}g.globalAlpha=da*(an?1:.75);g.strokeStyle=an?F.hell:F.a;g.lineWidth=an?1.6:1.1;g.stroke();g.fillStyle=an?F.dunkel:F.tinte;g.font=`700 ${klein?12:13}px ${MONO}`;g.fillText(k+1,x,y+.5)}
 /* Four angles close around the target when it sits */
 if(sitzt>0){const a=r+b+10+(1-einaus(sitzt))*46,l=10;g.globalAlpha=sitzt;g.strokeStyle=F.hell;g.lineWidth=1.8;g.beginPath();for(const[u,v]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const x=p.x+u*a*.78,y=p.y+v*a*.78;g.moveTo(x-u*l,y);g.lineTo(x,y);g.lineTo(x,y-v*l)}g.stroke();
  const flach=quer(B),Z=flach?e.stark.slice(0,2):e.stark,zh=klein?18:21,gr=flach?11:klein?12:13.5;g.textAlign='left';let bp=0,bt=0;const T=Z.map(([z,tx])=>{const pz='+'+P.fN(z,1);g.font=`700 ${gr}px ${MONO}`;bp=Math.max(bp,g.measureText(pz).width);g.font=`500 ${gr}px ${MONO}`;const k=kurz(tx,Math.floor((B.w-40)/(gr*.6))-7);bt=Math.max(bt,g.measureText(k).width);return[pz,k]});
  /* On the phone below the target, on the computer beside it */
  const br=bp+10+bt,x0=klein?clamp(p.x-br/2,8,B.w-br-8):p.x+a*.78+26,y0=klein?p.y+a*.78+20:p.y-(T.length-1)*zh/2,g0=a*.78;
  if(!klein){g.globalAlpha=.7*sitzt;g.lineWidth=1;g.beginPath();g.moveTo(p.x+g0+4,p.y);g.lineTo(x0-10,p.y);g.moveTo(x0-10,y0-zh/2);g.lineTo(x0-10,y0+(T.length-.5)*zh);g.stroke()}
  T.forEach(([z,tx],i)=>{const v=clamp(sitzt*2-i*.4),y=y0+i*zh;g.globalAlpha=v;g.lineJoin='round';g.strokeStyle=F.dunkel;g.lineWidth=5;g.font=`700 ${gr}px ${MONO}`;g.textAlign='right';g.strokeText(z,x0+bp,y);g.fillStyle=F.gold;g.fillText(z,x0+bp,y);g.font=`500 ${gr}px ${MONO}`;g.textAlign='left';g.strokeText(tx,x0+bp+10,y);g.fillStyle=F.hell;g.fillText(tx,x0+bp+10,y)})}
 g.restore();g.globalAlpha=1}
function schuettle(M,K,kraft,{n}){
 const Z=M.ziele,q=Z[n%Z.length],nr=n%Z.length;if(!q)return null;const nach=Z[nr+1],S=stark(q,3),G=gruende(q).slice(0,3).join(', '),vsp=nach?r1(q.p-nach.p):0,heute=P.today(),kn=[];
 if(P.rw&&P.on('heute')&&q.s.plan!==heute)kn.push({text:'Plan for today',tipp:'Enters today as the planned day of this step. You can undo it.',los:()=>P.patch(q.id,{pd:heute},`“${kurz(q.titel,40)}” is planned for today`)});
 kn.push({text:'Open entry',ed:q.id});if(Z.length>1&&!eng(M.B))kn.push({text:nr+1<Z.length?'Next target':'Back to the first',los:()=>Linsen.schuettle(.6)});
 return{id:q.id,nr,von:Z.length,stark:S,dauer:1.7,hoch:Math.min(0,46-(M.Y-M.Rz-20)),fuss:eng(M.B)?M.Y+(M.mr+54)*.78+20+(Math.min(S.length,quer(M.B)?2:3)-1)*18+32:0,titel:Z.length>1?`Target ${nr+1} of ${Z.length}`:'The only target',
  satz:`“${q.titel}”: ${G}. ${P.fN(q.p,0)} of 100 points${nach?vsp>0?`, ${P.fN(vsp,1)} ahead of “${kurz(nach.titel,30)}”`:`, as many as “${kurz(nach.titel,30)}”`:''}.`,
  knoepfe:kn,takte:[[.35,'klick',.5],[.6,'klick',.6],[.9,'klick',.7],[SITZT,'schwer',.6],[1.7,'gut',1]],
  tafel:wahl=>({vor:h`<section class="lt-g" style="--k:${M.K.f.bereich[q.i]}"><h3>Why it is in this place</h3>${teilListe(q,M)}</section>`,gruppen:[{titel:'The best five',farbe:M.K.f.hell,max:5,text:'Another shake goes to the next one.',zeilen:Z.map(z=>zeile(z,M,wahl))}]})}}

/* ==================== Tilting ==================== */
/* The sight glides over the disk with the tilt. What lies below it says its name, and passing a point can be felt. Lying flat it rests on the target and is not to be seen. */
function schweif(g,M,B,t,f,F0,Fp){
 const nx=f.neig.x,ny=f.neig.y,l=Math.hypot(nx,ny),fest=M.lenkt||M.zieht,da=fest?1:clamp((l-.07)/.12);if(da<=0||f.auf<1||!Fp&&!fest){M.unter=null;return}
 const F=f.f,R=M.Rz,a=Math.min(1,l*1.15)*R*.9/Math.max(l,1e-6),X=fest?M.X:clamp(M.X+nx*a,14,B.w-14),Y=fest?M.Y:clamp(M.Y+ny*a,48-f.sy,B.H-150-f.sy);let b=null,d=1/0;
 for(const p of M.punkte){if(p.stumm)continue;const q=Math.hypot(p.x-X,p.y-Y)-p.r;if(q<d){d=q;b=p}}if(d>13)b=null;
 if((b?.id||null)!==(M.unter||null)){if(b)Linsen.spuere('tick',.5);M.unter=b?.id||null}
 g.save();g.globalAlpha=da*.9;g.strokeStyle=F.hell;g.lineWidth=1.2;const r=b?Math.max(12,b.r+6):13,x=b?b.x:X,y=b?b.y:Y;g.beginPath();g.arc(x,y,r,0,TAU);for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(x+u*(r-4),y+v*(r-4));g.lineTo(x+u*(r+9),y+v*(r+9))}g.stroke();
 if(!fest&&Fp){g.globalAlpha=da*.35;g.setLineDash([2,4]);g.lineWidth=1;g.beginPath();g.moveTo(Fp.x,Fp.y);g.lineTo(x,y);g.stroke();g.setLineDash([])}
 if(b&&b.q!==F0){g.globalAlpha=1;const S=schild(g,[[(b.q.rang&&b.q.rang<6?b.q.rang+' ':'')+kurz(b.titel,30),13,700,F.hell],[grundKurz(b.q),11,500,b.q.s.ueber?F.rot:F.tinte]],F),sx=clamp(x-S.w/2,4,B.w-S.w-4),o=y-r-14-S.h,sy=o<44-f.sy?y+r+12:o;g.globalAlpha=.8;g.fillStyle=F.dunkel;g.fillRect(sx-2,sy,S.w+4,S.h+4);S.mal(sx,sy)}
 g.restore();g.globalAlpha=1}
/* Optional: tilting steers. Beyond a dead zone the whole plane glides away under the sight, the faster the steeper. Held flat, it stops. */
const TOT=.16;
if(P.FN.neigen)P.fn({id:'zielneigen',gr:'handy',name:'Steer the sight by tilting',text:'In the Targeting lens the picture moves with the tilt of the phone, and the sight names whatever lies under it. The button “Steer by tilting” in the lens does the same.',std:false,local:true,needs:['neigen']});
function steuere(M,B,t,f){
 const n=f.neig,l=Math.hypot(n.x,n.y),dt=clamp(t-(M.st??t),0,.1);M.st=t;if(!P.on('zielneigen')||f.ruhig||f.e||f.wahl||f.auf<1||!P.on('neigen')){M.lenkt=false;return}
 if(M.flug||l<TOT){if(M.lenkt&&Math.hypot(M.c[0],M.c[1])<.02)M.lenkt=false;return}
 const v=hypRadius((l-TOT)*2.6*dt);M.lenkt=true;M.zieht=true;M.c=imKreis(moebius([n.x/l*v,n.y/l*v],[-M.c[0],-M.c[1]]),hypRadius(4.4));Linsen.O.neigt=performance.now()+260}

function male(g,M,B,t,f){
 /* A shake first makes the disk rock, then the view flies to the target it has chambered */
 const e=f.e;if(e?.id&&!f.wahl)f={...f,wahl:e.fertig||f.ruhig||e.s>FLUG?e.id:M.w||null};
 steuere(M,B,t,f);blicke(M,t,f);if(M.zieht){if(M.zs!==M.stand){M.zs=M.stand;M.zt=t}else if(t-M.zt>.4||t<M.zt)M.zieht=false}
 const F0=fokus(M,f.wahl),Fp=F0&&M.punkte[F0.n],hov=f.hover&&M.von(f.hover),D=B.D;M.mr=F0?Math.max(Fp.r+9,eng(B)?17:27):0;
 const szene=v=>{M.ringe=[];M.namen=[];grund(v,M,f,!!M.flug);ringe(v,M,B,f);rand(v,M,B,f);feuer(v,M,f);const stark=new Set([F0,hov].filter(Boolean));wege(v,M,B,f,[...new Set([...(f.wahl?[]:M.ziele),...stark])],stark);if(F0)fadenkreuz(v,M,f,M.mr+4);schritte(v,M,B,f);if(F0)messer(v,M,B,f,F0,Fp,M.mr);
  if(hov&&hov!==F0){const p=M.punkte[hov.n];v.globalAlpha=1;v.strokeStyle=f.f.hell;v.lineWidth=1.2;v.beginPath();v.arc(p.x,p.y,p.r+5,0,TAU);v.stroke()}
  schilder(v,M,B,f,F0,Fp)};
 const wiegen=e&&!e.fertig&&!f.ruhig?.17*(.4+e.kraft)*Math.exp(-3.1*e.s)*Math.sin(e.s*14):0;g.save();if(wiegen){g.translate(M.X,M.Y);g.rotate(wiegen);g.translate(-M.X,-M.Y)}
 /* Draw directly while moving, from the finished sheet at rest. An aperture widens on opening. */
 if((M.flug||M.zieht)&&f.auf>=1){M.kb='';g.save();szene(g);g.restore()}
 else{const k=[M.stand,f.hover,f.wahl,M.feuer,M.stil,M.flug?'f':'',!!f.e,f.f.a].join();if(k!==M.kb){M.kb=k;szene(vorn(M,B,D))}
  g.save();if(f.auf<1){g.globalAlpha=f.auf;g.beginPath();g.arc(M.X,M.Y,M.Rz*.12+(Math.hypot(B.w,B.h)/2+40)*f.auf,0,TAU);g.clip()}g.drawImage(M.blatt,0,0,B.W,B.H);g.restore()}
 g.restore();const F=f.f,R=M.Rz;if(eng(B)&&F0){/* If the picture has moved up below the name, a strip keeps the name free */
  const o=clamp((44-(M.Y-M.Rz-20+f.sy))/24);if(o>0){const v=g.createLinearGradient(0,-f.sy,0,58-f.sy);v.addColorStop(0,F.dunkel);v.addColorStop(.72,F.dunkel);v.addColorStop(1,'transparent');g.globalAlpha=o*.94;g.fillStyle=v;g.fillRect(-f.sx,-f.sy,B.w,58)}}
 if(e?.id&&!M.zieht&&(!f.wahl||f.wahl===e.id))trommel(g,M,B,f,e);else if(!M.flug&&(!M.zieht||M.lenkt||eng(B)))schweif(g,M,B,t,f,F0,Fp);
 if(eng(B)&&F0){g.globalAlpha=f.auf;oben(g,B,F,F0).mal(5-f.sx,4-f.sy)}
 if(f.ruhig||M.flug||e)return;
 /* Measuring wave: runs outward from you at constant hyperbolic speed and so gets slower and slower toward the rim */
 const d=(t*.42)%6.2;if(d<4.6){const r=hypRadius(d),a=M.c[0]**2+M.c[1]**2,n=1-r*r*a;g.globalAlpha=f.auf*.34*Math.sin(Math.PI*clamp(d/4.6));g.strokeStyle=F.a;g.lineWidth=1;g.setLineDash([1,5]);g.beginPath();g.arc(M.X-M.c[0]*(1-r*r)/n*R,M.Y-M.c[1]*(1-r*r)/n*R,r*(1-a)/n*R,0,TAU);g.stroke();g.setLineDash([])}
 /* Points of light run from the predecessor to the step that becomes free */
 g.fillStyle=F.hell;for(let i=0;i<Math.min(24,M.bahnen.length);i++){const[a,b]=M.bahnen[i],s=(t*.16+i*.37)%1,z=moebius(unterwegs(a,b,weich(s)),M.c);g.globalAlpha=f.auf*Math.sin(Math.PI*s);g.beginPath();g.arc(M.X+z[0]*R,M.Y+z[1]*R,1.9,0,TAU);g.fill()}g.globalAlpha=1}

function baue(M,B){
 M.B=B;const rand=eng(B)?16:20;M.R=Math.max(60,B.r-rand+(eng(B)?6:10));M.X=B.cx;M.Y=eng(B)?Math.min(B.cy+16,B.h-M.R-18):B.cy;if(!eng(B))M.R=Math.min(M.R,B.h/2-21);else if(!quer(B)&&2*M.R>B.h-84){/* the name on top keeps its own strip */M.R=B.h/2-42;M.Y=B.h-M.R-18}
 lege(M,B);M.punkte=M.Q.map((q,n)=>{q.n=n;return{id:q.id,q,i:q.i,titel:q.titel,stumm:q.fern,x:0,y:0,r:3,tip:q.titel+'\n'+(q.gesperrt?wartetAuf(q):`Rank ${q.rang||'–'}, priority ${P.fN(q.p,0)}: ${grundKurz(q)}`)}});
 M.k0='';M.stil=(M.stil||0)+1;if(M.w){const q=M.von(M.w);if(q&&!M.flug)M.c=q.z.slice()}projiziere(M);M.fk=(fokus(M,M.w)||{z:[0,0]}).z.slice()}

/* ==================== Panel ==================== */
const nenne=(id,n=60)=>`“${kurz(P.it(id)?.t||'',n)}”`;
const wartetAuf=q=>{const l=[...new Set(q.s.wartet)];return l.length?`first ${nenne(l[0])}${l.length>1?` and ${l.length-1} more`:''}`:q.s.x.wd?`reply expected by ${P.fD(q.s.x.wd)}`:'waiting for a reply'};
const gruende=q=>{const s=q.s,r=[];if(q.tage!==null)r.push(q.tage<0?`${P.pl(-q.tage,'day','days')} overdue`:q.tage===0?'due today':q.tage===1?'due tomorrow':q.tage<=21?`due in ${P.pl(q.tage,'day','days')}`:`due ${P.fD(s.frist)}`);
 r.push(q.ohne?'no estimate':q.auf?'estimate used up':`${std(q.rest)} left to do`);if(q.macht)r.push(`unblocks ${P.pl(q.macht,'step','steps')}`);if(s.plan&&s.plan<=P.today())r.push(s.plan===P.today()?'planned for today':'was planned earlier');if(s.muss)r.push('must-do');return r};
const teilListe=(q,M)=>h`<dl class="vi-p">${q.teile.map(z=>h`<dt>${z.name}<small>${z.text}</small></dt><dd>${z.p<0?'−':'+'}${P.fN(Math.abs(z.p),1)}</dd>`)}<dt class="vi-s">Priority</dt><dd class="vi-s">${P.fN(q.p,1)}</dd></dl>${(()=>{const p=P.s.puffer(q.s.x);return p===null||p===undefined?'':h`<p>${p>=0?`Buffer: ${P.pl(p,'day','days')} if you work through everything in order.`:`As things stand, it will be finished ${P.pl(-p,'day','days')} late.`}</p>`})()}${q.folgt.length?h`<p>Unblocked next: ${q.folgt.slice(0,3).map(n=>`“${kurz(n.titel,50)}”`).join(', ')}${q.folgt.length>3?` and ${q.folgt.length-3} more`:''}</p>`:''}`;
const zeile=(q,M,wahl)=>({id:q.id,titel:q.titel,info:gruende(q).slice(0,3).join(', '),wert:P.fN(q.p,0),farbe:M.K.f.bereich[q.i],mehr:wahl===q.id?teilListe(q,M):null});
function tafel(M,wahl,K){
 const e=M.erst,f=M.fuell,F=M.frei,wo=K.reihe>=0?` in “${K.namen[K.reihe]}”`:'',N=f.drin.length;let satz;
 if(!M.L.length)satz=K.alle.length?`There are no open steps${wo}.`:'There are no steps in the plan yet.';
 else if(!e)satz=`No step${wo} can be done right now. ${P.pl(M.zu.length,'step is','steps are')} waiting for something else.`;
 else{const g=gruende(e).join(', ');satz=(e.p>=25?`Start with “${e.titel}” now: ${g}.`:`Nothing is urgent right now. The best choice is “${e.titel}”: ${g}.`)+(F<.5?' You have not entered any free hours for the next 7 days.':N?` ${N===1?'1 step fits':`${N} steps fit`} into the ${std(F)} you have free in the next 7 days.`:f.gross.length?` No due step fits completely into the ${std(F)} you have free in the next 7 days.`:'')}
 if(!M.L.length)return{satz,werte:[['Free in 7 days',std(F),'Your hours per day, without the time already tracked today'],['Open','0']],leer:K.alle.length?'':'As soon as you create goals with steps, this sight sorts them by priority.',rechnung};
 const oben=new Set(M.ziele),woche=f.drin.filter(q=>!oben.has(q)).sort((a,b)=>a.rang-b.rang),wset=new Set(woche),rest=M.bereit.filter(q=>!oben.has(q)&&!wset.has(q)),davon=f.drin.length-woche.length;
 const gr=[];if(e)gr.push({titel:'Now',farbe:K.f.hell,text:'Number on the right: priority from 0 to 100. Tap a step to see the calculation.',max:5,zeilen:M.ziele.map(q=>zeile(q,M,wahl))});
 const wt=[F<.5?'No free hours are entered for the next 7 days.':N?`${std(f.stunden)} of ${std(F)} filled.`:''].filter(Boolean);if(davon)wt.push(`From the list above, ${davon===1?'number ':'numbers '}${reihenText(f.drin.filter(q=>oben.has(q)).map(q=>q.rang).sort())} ${davon===1?'fits':'fit'}${woche.length?', plus the steps here':''}.`);if(f.gross.length)wt.push(`Not enough room for ${f.gross.slice(0,2).map(q=>`“${kurz(q.titel,40)}” (${std(q.rest)})`).join(', ')}${f.gross.length>2?` and ${f.gross.length-2} more`:''}.`);if(f.ohne)wt.push(`${P.pl(f.ohne,'urgent step has','urgent steps have')} no usable estimate and ${f.ohne===1?'is':'are'} missing here.`);
 if(e)gr.push({titel:'Fits this week',farbe:K.f.frei,text:wt.join(' '),max:6,zeilen:woche.map(q=>({...zeile(q,M,wahl),wert:std(q.rest)}))});
 if(M.zu.length)gr.push({titel:'Blocked for now',farbe:K.f.gold,text:'These steps are waiting. Each one names what has to come first.',max:5,zeilen:M.zu.map(q=>({id:q.id,titel:q.titel,info:wartetAuf(q),wert:q.tage!==null&&q.tage<=99?q.tage<0?'overdue':q.tage===0?'today':q.tage+NB+'d':'',farbe:K.f.bereich[q.i],mehr:wahl===q.id?h`<p>${q.sperrer.length?`${P.pl(q.sperrer.length,'open step comes','open steps come')} first. Bright lines on the map lead there.`:'The predecessor is not an open step. It may be parked, for example.'}</p>${q.tage!==null?h`<p>${q.tage<0?`${P.pl(-q.tage,'day','days')} overdue.`:`Due ${P.fD(q.s.frist)}.`}</p>`:''}`:null}))});
 if(rest.length)gr.push({titel:'After that',text:'What else you could do now, in order.',max:5,zeilen:rest.map(q=>zeile(q,M,wahl))});
 return{satz,werte:[['Free in 7 days',std(F),'Your hours per day, without the time already tracked today'],['Room for',!N&&f.ohne?'unclear':P.pl(N,'step','steps'),`${std(f.stunden)} of ${std(F)}`],['Blocked',String(M.zu.length),'Waiting for a predecessor or a reply'],['Overdue',String(M.ueber),'Deadline passed and still open']],
  knoepfe:[{text:'Back to center',los:M=>{M.zm=1;M.lenkt=false;if(Linsen.O.wahl)Linsen.O.wahl=null;heim(M)}},{text:'Range',an:M.feuer,los:M=>{M.feuer=!M.feuer}},...(P.FN.zielneigen&&P.on('neigen')?[{text:'Steer by tilting',an:P.on('zielneigen'),los:M=>{const an=P.on('zielneigen');P.setFn({zielneigen:!an});if(an){M.lenkt=false;heim(M)}}}]:[])],gruppen:gr,rechnung}}
const reihenText=l=>l.length<2?String(l[0]):l.slice(0,-1).join(', ')+' and '+l[l.length-1];
const rechnung=h`<p><b>Priority.</b> Every step you can do now gets up to 100 points: ${PKT.reihe} for its rank in the app’s recommendation (rank 9 still gets half), ${PKT.wert} for its value, ${PKT.frist} for the deadline, ${PKT.frei} for what it unblocks, ${PKT.heute} for the day plan, ${PKT.muss} for being a must-do. If it only starts later, 10 points come off.</p>
<p><b>Deadline.</b> Two things count: how close it is (half the points at 14 days) and what share of your free hours until then this step needs on its own. Overdue steps get full points.</p>
<p><b>Unblocking.</b> This counts the value of the steps that wait for this one. If they have several predecessors, the value is split. Further down the chain, each link counts half as much.</p>
<p><b>Distance.</b> The picture is a hyperbolic plane, drawn as a Poincaré disk. Half the priority means one unit of length farther from the center. In this plane, space grows so fast toward the outside that the whole plan fits in. All heptagons in the background are really the same size and serve as a scale.</p>
<p><b>Moving.</b> When you tap a step, a Möbius translation moves it to the center. Every distance between two steps stays the same, only your view changes.</p>
<p><b>In range this week.</b> First comes everything that is due within 7 days, overdue, planned or a must-do, by priority. A knapsack method fills the remaining hours: working in half hours, it finds exactly the selection with the most priority. Only steps inside the “later” ring are considered for this. The line is the tightest outline around these steps and you.</p>`;

/* Escape first leads back to the center and closes the lens the next time */
addEventListener('keydown',e=>{if(e.key!=='Escape'||Linsen.offen?.id!=='visier'||document.querySelector('dialog[open]'))return;const M=Linsen.O.m;if(!M?.c||Linsen.O.wahl||Math.hypot(M.c[0],M.c[1])<.02&&M.zm===1||M.flug&&!M.flug.nach[0]&&!M.flug.nach[1])return;e.preventDefault();e.stopImmediatePropagation();M.zm=1;heim(M);Linsen.O.dreck=true;document.getElementById('linse').focus({preventScroll:true});weiter()},true);
/* With motion turned off the frame draws only on request: a zoom by factor 1 is that request */
const weiter=()=>document.getElementById('linse').dispatchEvent(new WheelEvent('wheel',{ctrlKey:true,deltaY:0,cancelable:true}));

Linsen.dazu({id:'visier',name:'Targeting',frage:'Where do you start now?',koerper:'oktaeder',farbe:'hell',
 zeichenFuellung:'M0.4 11L0.6 16.4 2.1 16.5 6.8 14.4 7.6 14.4 6.6 17.9 8.7 17.9 9.7 14.4 10.8 14.4 11.2 16.5 13.3 16.5 13 14.4 16.7 14 16.7 12.8 21.8 12.8 21.8 13.4 23.6 13.4 23.6 10.6 21.8 10.6 21.8 11.2 16.7 11.2 16 10.7 7.5 10.7 5.9 11.2zM5.8 6.5L7.8 6.5 8.5 7.2 11.8 7.2 12.8 6.1 15.4 6.1 15.4 9.6 12.8 9.6 11.8 8.8 8.5 8.8 7.8 9.5 5.8 9.5zM9.4 8.7L11.1 8.7 11.1 10.8 9.4 10.8z',
 wert:K=>{if(!K.offene.length)return'';const ende=P.addD(K.heute,6);return K.offene.filter(s=>!s.wartet.length&&(s.ueber||s.bald||s.plan&&s.plan<=ende)).length+' / 7D'},
 /* The figure on the map comes from js/aim.js: picture of the structure point and the sentence in its tip */
 malMal:(...a)=>Visier.knopf(...a),hinweis:()=>Visier.satz(),
 get takt(){return Linsen.O.m?.flug?16:45},eigenerZoom:true,
 regeln:'You are at the center. The closer a step, the sooner it is its turn. The direction shows the area of life, the size shows the open hours. Empty circles with a line are blocked and stand behind whatever has to be done first. Tap a step to bring it to the center and see what is connected with it. Escape takes you back. The closed line surrounds what fits into your free hours in the next 7 days. Paler steps lie outside the selected time range.',
 rechne,baue,male,tafel,schuettle,stoss:{name:'Next target',text:'Chambers the next of your five best targets and shows why it is in this place.',gilt:M=>M.ziele.length>0},
 /* On the phone the panel is below the image. After a tap the image stays in place because the step moves to the center there. */
 gewaehlt(M,id,B){if(!eng(B))return;const y=scrollY;queueMicrotask(()=>scrollTo({top:y,behavior:'instant'}))},
 ziehe(M,B,d){const an=(x,y)=>[(x-M.X)/M.Rz,(y-M.Y)/M.Rz];M.zieht=true;if(d.start){M.flug=null;M.vorher=M.c.slice();M.griff=moebius(imKreis(an(d.x-d.dx,d.y-d.dy),.96),[-M.c[0],-M.c[1]])}M.c=imKreis(greife(M.griff,imKreis(an(d.x,d.y),.96)),.9992);return true},
 /* If the swipe turns into scrolling the page, the view returns to its place */
 losgelassen(M,B,abbruch){const z=M.zieht;M.zieht=false;if(abbruch&&z&&M.vorher){flieg(M,M.vorher);weiter()}},
 zoome(M,f){M.zm=clamp(M.zm*f,.8,3.5);M.k0=''},
 mitte(M){M.zm=1;heim(M)}});
Linsen.Visier={bewerte,fuelle,rechne,greife,unterwegs,moebius,hypAbst,iso,blickIso,pflaster,kreis,abstandVon,PKT};
}
