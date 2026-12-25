'use strict';
/* Lens "Resources": a river of hours.
   At the top, each period has an inflow as wide as its free hours. The river runs from left (today) to right (end of the time range)
   and at every point is as wide as the hours left up to there. Each lake is a goal and drinks where its deadlines lie.
   Wasser.verteile does the allocation: earliest deadline first, then as late as possible. Second liquid: money. Third: time already tracked. */
const Wasser=(()=>{
const M=Mathe,{h,fN,fE,fD,fDk,pl,addD,diffD}=P,EPS=1e-6,{TAU,clamp,mix,weich}=M;
/* For this session only: which liquid is flowing */
let art='stunden';

/* ==================== Calculation ==================== */
/* Allocates the hours of the days kap[d] to tasks {h hours, t last day (below 0: date has passed), r first day, rang for equal deadlines}.
   1. Past: drinks first, from today on, until everything is covered.
   2. Forward, always the earliest deadline first (EDF). What does not fit in before the deadline is missing. No order leaves less missing.
   3. Backward: whatever is covered moves as close to its deadline as possible. So what stays at the front is really needed by nobody.
   4. Missing hours are made up after the deadline from what is still left.
   Result per task: puenktlich, fehlt, offen (never covered), fertig (day on which everything is covered, or null); fluss: [task, day, hours, 'v' past | 'p' on time | 's' too late]; frei: rest per day. */
function verteile(L,kap){
 const n=L.length,H=kap.length,frei=Float64Array.from(kap,x=>x>0&&isFinite(x)?x:0),fluss=[],p=new Float64Array(n),fehlt=new Float64Array(n),offen=new Float64Array(n),fertig=Array(n).fill(null);
 const o=L.map((_,i)=>i).sort((a,b)=>L[a].t-L[b].t||(L[b].rang||0)-(L[a].rang||0)||a-b),vorbei=o.filter(i=>L[i].t<0),dran=o.filter(i=>L[i].t>=0);
 let d=0;for(const i of vorbei){let r=L[i].h;while(r>EPS&&d<H){const q=Math.min(r,frei[d]);if(q>EPS){frei[d]-=q;r-=q;fluss.push([i,d,q,'v']);fertig[i]=d}if(r>EPS)d++}if(r>EPS){offen[i]=r;fertig[i]=null}}
 const c=Float64Array.from(frei),rest=L.map(a=>a.h);let A=dran.slice();
 for(let d=0;d<H&&A.length;d++){let weg=false;for(const i of A){if(c[d]<=EPS)break;const a=L[i];if((a.r||0)>d||a.t<d)continue;const q=Math.min(rest[i],c[d]);if(q>EPS){c[d]-=q;rest[i]-=q;p[i]+=q}if(rest[i]<=EPS)weg=true}
  if(weg||L[A[0]].t<=d)A=A.filter(i=>rest[i]>EPS&&L[i].t>d)}
 const bis=new Map();for(const i of dran){const t=Math.min(L[i].t,H-1);if(p[i]>EPS)bis.has(t)?bis.get(t).push(i):bis.set(t,[i])}
 const braucht=Float64Array.from(p);let B=[];
 for(let d=H-1;d>=0;d--){if(bis.has(d)){B.push(...bis.get(d));B.sort((a,b)=>(L[b].r||0)-(L[a].r||0)||L[b].t-L[a].t||(L[a].rang||0)-(L[b].rang||0)||b-a)}
  if(!B.length||frei[d]<=EPS)continue;let weg=false;for(const i of B){if(frei[d]<=EPS)break;if((L[i].r||0)>d)continue;const q=Math.min(braucht[i],frei[d]);frei[d]-=q;braucht[i]-=q;fluss.push([i,d,q,'p']);if(fertig[i]===null||d>fertig[i])fertig[i]=d;if(braucht[i]<=EPS)weg=true}
  if(weg)B=B.filter(i=>braucht[i]>EPS)}
 for(const i of dran){let r=L[i].h-p[i];if(r<=EPS*10){p[i]=L[i].h;continue}fehlt[i]=r;fertig[i]=null;for(let d=Math.max(L[i].t+1,0);d<H&&r>EPS;d++){const q=Math.min(r,frei[d]);if(q>EPS){frei[d]-=q;r-=q;fluss.push([i,d,q,'s']);fertig[i]=d}}if(r>EPS){offen[i]=r;fertig[i]=null}}
 return{puenktlich:p,fehlt,offen,fertig,fluss,frei}}

const termin=s=>s.frist||s.plan,std=(n,g)=>fN(n,Math.abs(n)<20&&!g?1:0),stdH=n=>std(n)+'\u00a0h',vz=(n,f=std)=>(n>EPS?'+':n<-EPS?'−':'')+f(Math.abs(n));
/* Free minus needed in the visible time range, without the allocation: cheap enough for the structure point */
const vorrat=K=>K.abschnitte.reduce((s,a)=>s+Math.max(0,a.stunden-a.gebucht),0)-K.offene.reduce((s,x)=>s+(x.rest>0&&K.in(termin(x))>=0?x.rest:0),0);
const beginn=s=>{const x=s.x;if(!x||x.st==='laeuft')return'';if(x.s)return x.s;for(const a of P.anc(x))if(a.s)return a.s;return''};

function rahmen(K,a){
 const vergangen=K.bis<K.heute,rueck=a==='erfasst',bis=rueck?(vergangen?K.bis:K.heute):K.bis,von=rueck?addD(bis,1-K.span):K.von,N=K.N,tage=K.tage;
 return{art:a,vergangen,von,bis,N,tage,span:K.span,ab:Array.from({length:N},(_,j)=>({j,a:addD(von,j*tage),b:addD(von,(j+1)*tage-1)})),S:new Float64Array(N),D:new Float64Array(N),rest:new Float64Array(N),fehltJ:new Float64Array(N),W:new Float64Array(K.span+1),
  seen:[],von_:new Map(),schritte:[],nebel:[],ohne:[],fluss:[],in(d){if(!d)return -1;const j=Math.floor(diffD(von,d)/tage);return j<0||j>=N?-1:j}}}
const see=(R,s)=>{const id=s.ziel||s.id;let z=R.von_.get(id);if(!z){const x=P.it(id);R.von_.set(id,z={id,i:s.i,titel:x?x.t:s.titel,l:[],nebel:[],bedarf:0,weg:0,fehlt:0,leer:0,vorbei:0,kosten:0,zapf:new Map()});R.seen.push(z)}return z};
const zapfe=(z,j,tag,n,fehlt=0)=>{let q=z.zapf.get(j);if(!q)z.zapf.set(j,q={j,h:0,fehlt:0,t:0});q.t=(q.t*(q.h+q.fehlt)+tag*(n+fehlt))/Math.max(EPS,q.h+q.fehlt+n+fehlt);q.h+=n;q.fehlt+=fehlt};

function rechneStunden(K){
 const R=rahmen(K,'stunden'),T=K.heute,dv=diffD(T,K.von),L=[];
 for(const s of K.offene){const t=termin(s),j=K.in(t);
  if(s.kosten&&j>=0)R.kosten=(R.kosten||0)+s.kosten;
  if(!t){R.ohne.push(s);continue}
  if(s.rest<=EPS){if(j>=0){R.nebel.push(s);see(R,s).nebel.push(s)}continue}
  const tt=diffD(T,t),b=beginn(s),r=b?Math.max(0,diffD(T,b)):0;L.push({s,h:s.rest,t:tt,r:r>tt?0:r,rang:(s.muss?1e3:0)+(P.s.wert(s.x)||0),j})}
 const H=clamp(Math.max(dv+K.span,...L.map(a=>a.t+1))+420,1,5200),kap=new Float64Array(H);for(let d=0,t=T;d<H;d++,t=addD(t,1))kap[d]=clamp(K.stundenAm(t)||0,0,24);
 /* What was logged today has already flowed. Anything above today's free hours comes off the rest of the first period, as on the map. */
 let weg=dv===0?K.abschnitte[0].gebucht:(P.s.minuten(null,T,T)||0)/60;for(let d=0;d<(dv===0?K.tage:1)&&weg>0;d++){const q=Math.min(weg,kap[d]);kap[d]-=q;weg-=q}
 const V=verteile(L,kap),sec=d=>{const k=d-dv;return k<0?-1:k>=K.span?K.N:Math.floor(k/K.tage)};
 for(let d=Math.max(0,dv);d<dv+K.span&&d<H;d++){const j=sec(d);if(j<0||j>=K.N)continue;R.S[j]+=kap[d];R.rest[j]+=V.frei[d]}
 /* Level: everything free up to the day minus everything due by then. Below zero means a shortfall. */
 const faellig=new Float64Array(H+1);let w=0;for(const a of L){if(a.t<0)w-=a.h;else if(a.t<H)faellig[a.t]+=a.h}
 for(let d=0;d<Math.max(0,dv);d++)w+=kap[d]-faellig[d];R.vorher=dv>0?w:0;R.W[0]=w;R.eng=null;
 for(let k=0;k<K.span;k++){const d=dv+k;if(d>=0&&d<H){w+=kap[d]-faellig[d];if(faellig[d]>EPS&&(!R.eng||w<R.eng.w-EPS))R.eng={w,d:addD(T,d),k}}R.W[k+1]=w}
 const F=new Map();for(const[i,d,q,a]of V.fluss){const j=sec(d),z=F.get(i)||F.set(i,new Map()).get(i),o=z.get(j)||{h:0,a,t:0};o.t=(o.t*o.h+(d-dv)*q)/(o.h+q);o.h+=q;o.a=a;z.set(j,o)}
 R.vorab=0;R.erst=null;R.fehlt=0;R.vorbei=0;R.vorbeiN=0;R.davor=0;
 L.forEach((a,i)=>{const s=a.s,f=F.get(i)||new Map(),z=a.j>=0?see(R,s):null,e={s,id:s.id,i:s.i,see:z,j:a.j,t:a.t,h:a.h,fehlt:V.fehlt[i],offen:V.offen[i],vorbei:a.t<0,r:a.r,fertig:V.fertig[i]===null?'':addD(T,V.fertig[i]),aus:[...f].filter(([j])=>j>=0&&j<K.N).map(([j,o])=>({j,h:o.h,a:o.a,t:o.t})).sort((p,q)=>p.j-q.j)};
  if(a.j<0){for(const q of e.aus){R.vorab+=q.h;R.fluss.push({e,...q,k:K.N})}if(e.fehlt>EPS&&a.t<dv)R.davor+=e.fehlt;return}
  R.schritte.push(e);z.l.push(e);z.bedarf+=a.h;z.weg+=s.min/60;R.D[a.j]+=a.h;R.fehltJ[a.j]+=e.fehlt;R.fehlt+=e.fehlt;z.fehlt+=e.fehlt;if(e.vorbei){R.vorbei+=a.h;R.vorbeiN++;z.vorbei+=a.h}
  if(e.fehlt>EPS&&(!R.erst||a.t<R.erst.t))R.erst=e;
  /* Past: water is drawn on the day when catching up is really due. What no longer gets a turn in the time range stays empty. */
  if(e.vorbei){for(const q of e.aus){zapfe(z,q.j,q.t+.5,q.h);R.fluss.push({e,...q,k:q.j})}e.leer=Math.max(0,a.h-e.aus.reduce((s,q)=>s+q.h,0));if(e.leer>EPS){z.leer+=e.leer;zapfe(z,0,0,0,e.leer)}else e.leer=0}
  else{zapfe(z,a.j,Math.max(0,a.t-dv)+.5,a.h-e.fehlt,e.fehlt);for(const q of e.aus)R.fluss.push({e,...q,k:a.j})}});
 /* Would it be enough without the overdue steps? */
 R.ohneVorbei=R.fehlt>EPS&&R.vorbei>EPS&&(()=>{const l=L.filter(a=>a.t>=0),v=verteile(l,kap);return!l.some((a,i)=>a.j>=0&&v.fehlt[i]>EPS)})();
 /* River still wide, but the step dies of thirst: it starts so late that the water has already passed. How much would be missing without the start days? */
 R.fenster=!!R.erst&&R.W[clamp(R.erst.t-dv+1,0,K.span)]>=-EPS;R.fehltFrei=R.fehlt>EPS&&L.some(a=>a.r>0)?(l=>{const v=verteile(l,kap);return l.reduce((s,a,i)=>s+(a.j>=0?v.fehlt[i]:0),0)})(L.map(a=>({...a,r:0}))):R.fehlt;
 R.frei=R.S.reduce((a,b)=>a+b,0);R.bedarf=R.D.reduce((a,b)=>a+b,0);R.saldo=R.frei-R.bedarf;R.ende=R.W[K.span];R.kosten=R.kosten||0;return R}

/* Money: looking ahead, the open costs by date; looking back, the costs of completed steps */
function rechneGeld(K){
 const R=rahmen(K,'geld'),je=new Float64Array(K.span+1);
 for(const s of R.vergangen?K.fertige:K.offene){if(!s.kosten)continue;const t=R.vergangen?s.erledigt:termin(s),j=R.vergangen?R.in(t):K.in(t);if(!t){R.ohne.push(s);continue}if(j<0)continue;const k=clamp(diffD(R.von,t),0,K.span-1),z=see(R,s),e={s,id:s.id,i:s.i,see:z,j,t:diffD(K.heute,t),h:s.kosten,fehlt:0,vorbei:!R.vergangen&&s.ueber,aus:[{j,h:s.kosten,a:'p'}]};
  R.schritte.push(e);z.l.push(e);z.bedarf+=s.kosten;R.S[j]+=s.kosten;R.D[j]+=s.kosten;je[k]+=s.kosten;zapfe(z,j,k,s.kosten);R.fluss.push({e,...e.aus[0],k:j})}
 let w=0;for(let k=0;k<K.span;k++)R.W[k+1]=w+=je[k];R.frei=R.bedarf=R.ende=R.saldo=w;R.fehlt=R.vorbei=R.vorab=0;return R}

/* Tracked: the logged time of a past time range, compared with the hours that were planned */
function rechneErfasst(K){
 const R=rahmen(K,'erfasst'),min=P.s.minuten;let w=0;for(let k=0,t=R.von;k<K.span;k++,t=addD(t,1)){const j=Math.floor(k/K.tage),q=(min(null,t,t)||0)/60;R.S[j]+=q;R.rest[j]+=K.stundenAm(t)||0;R.W[k+1]=w+=q}
 for(const s of K.alle){if(!s.min||!((min(s.id,R.von,R.bis)||0)>0))continue;const z=see(R,s),e={s,id:s.id,i:s.i,see:z,j:0,t:s.fertig&&s.erledigt?diffD(K.heute,s.erledigt):0,h:0,fehlt:0,aus:[]};let g=-1;
  for(const a of R.ab){const q=(min(s.id,a.a,a.b)||0)/60;if(q<=0)continue;e.h+=q;e.aus.push({j:a.j,h:q,a:'p'});if(q>g){g=q;e.j=a.j}R.D[a.j]+=q;zapfe(z,a.j,(a.j+.5)*K.tage,q);R.fluss.push({e,j:a.j,h:q,a:'p',k:a.j})}
  R.schritte.push(e);z.l.push(e);z.bedarf+=e.h}
 R.frei=R.bedarf=R.ende=R.saldo=w;R.soll=R.rest.reduce((a,b)=>a+b,0);R.fehlt=R.vorbei=R.vorab=0;return R}

function rechne(K){const vergangen=K.bis<K.heute,a=art==='geld'?'geld':art==='erfasst'||vergangen?'erfasst':'stunden',R=(a==='geld'?rechneGeld:a==='erfasst'?rechneErfasst:rechneStunden)(K);
 R.punkte=[];R.seen.sort((p,q)=>q.bedarf-p.bedarf||q.nebel.length-p.nebel.length||p.titel.localeCompare(q.titel));R.zeitraum=[R.von,R.bis];return R}
return{verteile,vorrat,rechne,termin,std,stdH,vz,EPS,get art(){return art},set art(v){art=v}}})();
/*@@bild@@*/
{
const M=Mathe,W=Wasser,{h,fN,fE,fD,fDk,pl}=P,{TAU,clamp,mix,weich}=M,EPS=W.EPS,{std,stdH,vz}=W;
const SCHRIFT='"JetBrains Mono",Zeichen,monospace';
const mengen=R=>R.art==='geld'?{f:n=>fE(n),k:n=>fN(n,0)}:{f:stdH,k:std};
const kurz=(t,n)=>{if(t.length<=n)return t;const s=t.slice(0,n-1),i=s.lastIndexOf(' ');return(i>n*.55?s.slice(0,i):s).replace(/[\s,:;(–-]+$/,'')+'…'};
/* Fill height of a circle such that the share of the area is right: 0 empty, 1 full. Result −1 (bottom) to 1 (top edge) */
const pegel=p=>{if(p<=0)return-1;if(p>=1)return 1;let a=-1,b=1;for(let i=0;i<22;i++){const m=(a+b)/2,q=1-(Math.acos(m)-m*Math.sqrt(1-m*m))/Math.PI;q<p?a=m:b=m}return(a+b)/2};
const flaeche=(B,f)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(B.w*B.D));c.height=Math.max(1,Math.round(B.h*B.D));const g=c.getContext('2d');g.scale(B.D,B.D);g.lineCap=g.lineJoin='round';f(g);return c};
const zug=(g,p)=>{g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])};

/* ==================== Layout ==================== */
function lage(R,B,K){
 const mob=B.mobil,eng=B.w<700,m=mengen(R),G={mob,eng,w:B.w,h:B.h,m};
 G.x0=mob?14:eng?54:66;G.x1=B.w-(mob?86:eng?112:158);G.sp=(G.x1-G.x0)/R.N;G.zeile=mob?{dat:14,rest:28,q:42}:{dat:R.art==='geld'?46:R.art==='erfasst'?33:20,frei:36,bedarf:51,rest:66,q:84};
 G.X=j=>G.x0+(j+.5)*G.sp;G.tag=k=>G.x0+clamp(k/R.span)*(G.x1-G.x0);
 const wm=Math.max(...R.W.map(Math.abs)),F=R.art==='stunden'?Math.max(R.frei,R.bedarf):R.frei,Smax=Math.max(EPS,...R.S);
 G.breit=(mob?54:eng?92:clamp(B.h*.17,90,150));G.px=Math.min(G.breit/Math.max(wm,F*.3,EPS),G.sp*(mob?1.6:1.15)/Smax);
 /* Center of the river: falls to the right and swings like a meander (sine curve of the direction). Half width from the level of the day, slightly smoothed. */
 const n=Math.ceil(B.w)+2,c=G.c=new Float32Array(n),b=G.b=new Float32Array(n),yA=G.zeile.q+B.h*(mob?.135:.125),yB=yA+B.h*(mob?.1:.13),amp=mob?7:eng?13:21,xs=G.xs=R.vorher>EPS?0:G.x0-2;
 const roh=x=>{const k=clamp((x-G.x0)/(G.x1-G.x0))*R.span,i=Math.min(R.span-1,Math.floor(k));return mix(R.W[i],R.W[i+1],k-i)},gl=mob?3:6;
 for(let x=0;x<n;x++){const u=clamp((x-G.x0)/(G.x1-G.x0));c[x]=mix(yA,yB,weich(u))+amp*Math.sin(TAU*1.35*u+.4)*Math.sin(Math.PI*clamp(u*1.05));let s=0,q=0;for(let d=-gl;d<=gl;d+=2){const w=1-Math.abs(d)/(gl+1);s+=w*roh(x+d);q+=w}const v=s/q;b[x]=x<xs?0:Math.sign(v)*Math.max(Math.abs(v)>EPS?.8:0,Math.abs(v)*G.px/2)}
 /* Mouth: reservoir at the end of the time range */
 const rr=mob?33:eng?44:60;G.res={x:B.w-rr-(mob?6:eng?10:18),y:c[Math.floor(G.x1)]+(mob?0:4),r:rr};G.xe=G.res.x;
 for(let x=Math.floor(G.x1);x<n;x++){const u=clamp((x-G.x1)/Math.max(1,G.res.x-G.x1));c[x]=mix(c[Math.floor(G.x1)-1],G.res.y,weich(u));b[x]=b[Math.floor(G.x1)-1]*(1-.25*u)}
 G.mitte=x=>c[clamp(Math.round(x),0,n-1)];G.halb=x=>b[clamp(Math.round(x),0,n-1)];G.ufer=x=>G.mitte(x)+Math.abs(G.halb(x));
 return G}

/* Lakes: area by hours needed, horizontally at the center of gravity of the deadlines, circles without overlap (relaxation) */
function seenLegen(R,G,B){
 const S=R.seen,mob=G.mob,oben=G.mitte((G.x0+G.x1)/2),platz=B.w*(B.h-oben-50),ges=S.reduce((a,s)=>a+s.bedarf,0)||1;let kap=mob?.29:.2;
 for(const s of S){let q=0,x=0;for(const z of s.zapf.values()){const g=z.h+z.fehlt;x+=G.tag(z.t)*g;q+=g}if(!q&&s.nebel.length){for(const n of s.nebel){x+=G.tag(clamp(P.diffD(R.von,W.termin(n)),0,R.span));q++}}s.zt=q?x/q:G.x0;s.n=s.l.length+s.nebel.length}
 /* Order from left to right = order of the mean deadline. The distance in between is half time, half even, so that everything fits. */
 S.slice().sort((a,b)=>a.zt-b.zt).forEach((s,i)=>{s.zx=mix(s.zt,mix(mob?30:62,B.w-(mob?34:84),S.length>1?i/(S.length-1):.4),mob?.6:.5)});
 for(let v=0;v<6;v++){
  for(const s of S){const mind=mob?7+2*Math.sqrt(s.n):10+4*Math.sqrt(s.n);s.r=Math.max(mind*(1-v*.07),Math.sqrt(platz*kap*s.bedarf/ges/Math.PI));s.r=Math.min(s.r,(B.h-oben)*.27)}
  const pad=mob?7:15,schild=mob?12:30,r=M.rng(31);
  S.slice().sort((a,b)=>a.zx-b.zx).forEach((s,i)=>{s.x=clamp(s.zx+(r()-.5)*30,s.r+6,B.w-s.r-6);s.y=mix(G.ufer(s.x)+s.r+40,B.h-s.r-20,[.12,.62,.35,.88][i%4])});
  let rest=0;for(let z=0;z<420;z++){rest=0;const k=1-z/420;
   for(const s of S){s.x+=(s.zx-s.x)*.035*k;s.y-=.35*k}
   for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const a=S[i],b=S[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,nah=a.r+b.r+pad+schild*Math.abs(dy)/d,u=nah-d;if(u<=0)continue;rest=Math.max(rest,a.r+b.r+4-d);const ma=b.r*b.r/(a.r*a.r+b.r*b.r);a.x-=dx/d*u*ma;a.y-=dy/d*u*ma;b.x+=dx/d*u*(1-ma);b.y+=dy/d*u*(1-ma)}
   for(const s of S){const dx=s.x-G.res.x,dy=s.y-G.res.y,d=Math.hypot(dx,dy)||1,u=s.r+G.res.r+30-d;if(u>0){s.x+=dx/d*u;s.y+=dy/d*u}
    s.x=clamp(s.x,s.r+(mob?7:24),B.w-s.r-(mob?7:14));const o=Math.max(G.ufer(s.x),G.ufer(clamp(s.x-s.r*.6,0,B.w)),G.ufer(clamp(s.x+s.r*.6,0,B.w)))+s.r+(mob?16:34);if(s.y<o)s.y=o;s.y=Math.min(s.y,B.h-s.r-(mob?14:28))}}
  if(rest<1)break;kap*=.84}
 for(const s of S){const q=s.nebel.length/Math.max(1,s.n),a=.05+.16*q,sa=M.hash(s.id)%997;s.form=[];for(let i=0;i<72;i++){const w=TAU*i/72,rr=s.r*(1+a*M.fbm(Math.cos(w)*1.5+sa,Math.sin(w)*1.5+sa*.7,q>.3?5:3,q>.3?.35:.8)*1.6);s.form.push([s.x+rr*Math.cos(w),s.y+rr*Math.sin(w)])}
  const g=s.weg+s.bedarf;s.voll=g>EPS?1-(s.fehlt+s.leer)/g:0;s.spur=g>EPS?s.weg/g:0;s.yv=s.y-s.r*pegel(s.voll);s.yw=s.y-s.r*pegel(s.spur)}}

/* Streamlines: each stands for the same number of hours. The field is the potential flow of outlets (sources) and lake (sink), plus a weak divergence-free swirl.
   Near other lakes it loses the part that leads into them: the water flows around them. */
function feld(R,G,s,extra){
 const Q=[];let q=0;for(const z of s.zapf.values()){const x=G.tag(z.t),n=z.h+z.fehlt;Q.push({x,y:G.mitte(x)-6,q:n});q+=n}if(extra)Q.push(extra);Q.push({x:s.x,y:s.y,q:-(q+(extra?extra.q:0))*1.7||-1});
 const H=R.seen.filter(o=>o!==s).map(o=>[o.x,o.y,o.r+4,G.mob?12:24]);H.push([G.res.x,G.res.y,G.res.r+6,20]);const sa=M.hash(s.id)%89,e=.6,k=G.mob?1/34:1/52;
 return(x,y)=>{let[u,v]=M.stroemung(Q,x,y,90),l=Math.hypot(u,v)||1e-9;u/=l;v/=l;const n0=M.rauschen(x*k+sa,y*k);u+=.55*(M.rauschen(x*k+sa,y*k+e*k*9)-n0)/(e*k*9)*.55;v-=.55*(M.rauschen(x*k+sa+e*k*9,y*k)-n0)/(e*k*9)*.55;
  for(const[a,b,r,p]of H){const dx=x-a,dy=y-b,d=Math.hypot(dx,dy);if(d>r+p||d<1)continue;const w=weich((r+p-d)/p),nx=dx/d,ny=dy/d,i=u*nx+v*ny;if(i<0){u-=nx*i*w;v-=ny*i*w}u+=nx*w*.5;v+=ny*w*.5;if(Math.abs(u)+Math.abs(v)<.15){u+=-ny*.5;v+=nx*.5}}
  const f=G.ufer(x)+3;if(y<f&&v<.25)v=.25+(f-y)*.1;return[u,v]}}
function spur(G,s,f,x,y){const p=[x,y],st=G.mob?4:5;for(let i=0;i<260;i++){const d=Math.hypot(x-s.x,y-s.y);if(d<s.r*.97)return p;if(d<s.r*1.25){x+=(s.x-x)/d*st;y+=(s.y-y)/d*st}else{[x,y]=M.rk4(f,x,y,st);x=clamp(x,3,G.w-3);y=clamp(y,3,G.h-3)}p.push(x,y)}
 const n=18,a=x,b=y;for(let i=1;i<=n;i++)p.push(mix(a,s.x,i/n*.96),mix(b,s.y,i/n*.96));return p}
function netz(R,G){
 const ges=R.seen.reduce((a,s)=>a+s.bedarf,0),max=Math.min(G.mob?64:150,26+R.seen.length*(G.mob?5:11)),jeH=G.jeH=Math.max(ges/max,2.3/G.px*.8,EPS),L=[];
 for(const s of R.seen){if(!(s.bedarf>EPS))continue;const f=s.feld=feld(R,G,s);let ue=.5,ut=.35,n=0;const Z=[...s.zapf.values()].sort((a,b)=>a.t-b.t);
  Z.forEach((z,zi)=>{const x=G.tag(z.t);for(const[menge,tr]of[[z.h,false],[z.fehlt,true]]){let k;if(tr){ut+=menge/jeH;k=Math.floor(ut);ut-=k;if(!k&&menge>EPS&&!L.some(l=>l.s===s&&l.tr))k=1}else{ue+=menge/jeH;k=Math.floor(ue);ue-=k;if(!k&&zi===Z.length-1&&!n&&menge>EPS)k=1}
   for(let i=0;i<k;i++){const o=(i-(k-1)/2)*(G.mob?2:2.6)+(tr?4:0),xx=clamp(x+o,2,G.w-2);L.push({s,z,tr,p:spur(G,s,f,xx,G.ufer(xx)+1),v:.8+.4*((n*.618)%1),ph:(n*.381966)%1});n++}}})}
 return L}

/* ==================== Drawn in advance ==================== */
/* Terrain: contour lines of a fractal relief that falls toward the river and the lakes. Calm background, without meaning. */
function gelaende(R,G,B,f){return flaeche(B,g=>{const nx=Math.round(B.w/8)+1,ny=Math.round(B.h/8)+1,F=new Float32Array(nx*ny),rand={x0:0,y0:0,x1:B.w,y1:B.h},yo=G.zeile.q+6;
 for(let j=0;j<ny;j++){const y=j*B.h/(ny-1);for(let i=0;i<nx;i++){const x=i*B.w/(nx-1);let d=Math.max(0,Math.abs(y-G.mitte(x))-Math.abs(G.halb(x)));for(const s of R.seen)d=Math.min(d,Math.max(0,Math.hypot(x-s.x,y-s.y)-s.r));d=Math.min(d,Math.max(0,Math.hypot(x-G.res.x,y-G.res.y)-G.res.r));F[j*nx+i]=1-Math.exp(-d/60)+.55*M.fbm(x/150+3,y/150+9,4,.75)}}
 g.beginPath();g.rect(0,yo,B.w,B.h-yo);g.clip();g.lineCap='butt';for(let k=0;k<11;k++){g.strokeStyle=f.kante;g.globalAlpha=(k%4===0?.85:.6)*(G.mob?.8:1);g.lineWidth=k%4===0?.9:.8;g.setLineDash(k%4===0?[]:[1.2,2.6]);g.beginPath();for(const[a,b,c,d]of M.isolinien(F,nx,ny,rand,.12+k*.1)){g.moveTo(a,b);g.lineTo(c,d)}g.stroke()}})}
/* Connected stretches of the river with the same sign: [from, to, wet] */
function strecken(G){const r=[];let a=Math.floor(G.xs),v=0;for(let x=a;x<=G.xe;x++){const s=Math.sign(G.b[x]);if(s!==v||x===Math.floor(G.xe)){if(v&&x-a>1)r.push([a,x,v>0]);a=Math.max(0,x-1);v=s}}return r}
const bett=(g,G,a,b,k=1,plus=0)=>{g.beginPath();for(let x=a;x<=b;x+=2)g.lineTo(x,G.c[x]-Math.abs(G.b[x])*k-plus);for(let x=b;x>=a;x-=2)g.lineTo(x,G.c[x]+Math.abs(G.b[x])*k+plus);g.closePath()};
/* Dry cracks: edges of a Voronoi diagram, as broken lines */
function risse(g,x0,y0,x1,y1,ab,farbe,saat){const r=M.rng(saat),P0=[],nx=Math.max(1,Math.round((x1-x0)/ab)),ny=Math.max(1,Math.round((y1-y0)/ab));if(nx*ny>330)return risse(g,x0,y0,x1,y1,ab*1.3,farbe,saat);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)P0.push([x0+(i+.12+.76*r())*(x1-x0)/nx,y0+(j+.12+.76*r())*(y1-y0)/ny]);g.strokeStyle=farbe;g.lineWidth=.9;
 g.beginPath();for(const z of M.voronoi(P0,{x0,y0,x1,y1}))z.poly.forEach((p,k)=>{const j=z.nachbar[k];if(j<z.i)return;const q=z.poly[(k+1)%z.poly.length],L=M.bruchlinie(p,q,.5,2,z.i*31+j,.16);L.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]))});g.stroke()}
function flussbett(R,G,B,f,F){return flaeche(B,g=>{
 for(const[a,b,nass]of G.str){
  if(nass){for(const[p,al]of[[4,.42],[9,.24],[16,.13]]){g.strokeStyle=F.b;g.globalAlpha=al;g.lineWidth=.8;for(const v of[-1,1]){g.beginPath();for(let x=a;x<=b;x+=3)g.lineTo(x,G.c[x]+v*(Math.abs(G.b[x])+p*Math.min(1,Math.abs(G.b[x])/8+.35)));g.stroke()}}
   g.globalAlpha=1;g.fillStyle=f.dunkel;bett(g,G,a,b);g.fill();
   const n=Math.floor(G.breit/(G.mob?6:7));g.strokeStyle=F.b;g.lineWidth=.7;for(let i=1;i<n;i++){const psi=i/n*2-1;g.globalAlpha=.2;g.beginPath();let an=false;for(let x=a;x<=b;x+=3){if(Math.abs(G.b[x])*2/n<1.7){an=false;continue}const y=G.c[x]+psi*Math.abs(G.b[x]);an?g.lineTo(x,y):g.moveTo(x,y);an=true}g.stroke()}
   g.strokeStyle=F.a;g.lineWidth=1.2;g.globalAlpha=.95;for(const v of[-1,1]){g.beginPath();for(let x=a;x<=b;x+=2)g.lineTo(x,G.c[x]+v*Math.abs(G.b[x]));g.stroke()}}
  else{let u=0,o=1/0,un=-1/0;for(let x=a;x<=b;x++){u=Math.max(u,Math.abs(G.b[x]));o=Math.min(o,G.c[x]-Math.abs(G.b[x]));un=Math.max(un,G.c[x]+Math.abs(G.b[x]))}
   g.save();bett(g,G,a,b);g.globalAlpha=1;g.fillStyle=f.dunkel;g.fill();g.clip();g.globalAlpha=.85;risse(g,a-4,o-4,b+4,un+4,clamp(u*.55,7,17),f.rot,Math.round(a)+7);g.restore();
   g.strokeStyle=f.rot;g.lineWidth=1.1;g.globalAlpha=.9;g.setLineDash([2,3]);for(const v of[-1,1]){g.beginPath();for(let x=a;x<=b;x+=2)g.lineTo(x,G.c[x]+v*Math.abs(G.b[x]));g.stroke()}g.setLineDash([])}}})}
function netzBild(R,G,B,f,F,K){return flaeche(B,g=>{for(const l of G.linien){const da=K.reihe<0||l.s.i===K.reihe;g.globalAlpha=(l.tr?.6:.34)*(da?1:.25);g.strokeStyle=l.tr?f.rot:F.b;g.lineWidth=l.tr?1:.8;g.setLineDash(l.tr?[1.5,4]:[]);g.beginPath();zug(g,l.p);g.stroke()}})}
/* A lake on its own small canvas: pattern of the area up to the fill height, denser below it the time already tracked, dry cracks above, water lines along the shore */
function seeBild(s,G,B,f,F){const q=Math.ceil(s.r*1.3+8),D=B.D,c=document.createElement('canvas');c.width=c.height=Math.round(q*2*D);const g=c.getContext('2d');g.scale(D,D);g.translate(q-s.x,q-s.y);g.lineJoin='round';const pf=k=>{g.beginPath();s.form.forEach(([x,y],i)=>{const a=s.x+(x-s.x)*k,b=s.y+(y-s.y)*k;i?g.lineTo(a,b):g.moveTo(a,b)});g.closePath()},far=f.bereich[s.i]||f.a;
 for(const[k,al]of[[1+5/s.r,.4],[1+11/s.r,.18]]){pf(k);g.strokeStyle=far;g.globalAlpha=al;g.lineWidth=.8;g.stroke()}
 pf(1);g.globalAlpha=1;g.fillStyle=f.dunkel;g.fill();g.save();g.clip();
 if(s.bedarf>EPS){g.save();g.beginPath();g.rect(s.x-q,s.yv,q*2,q*2);g.clip();g.globalAlpha=.44;g.fillStyle=Muster.fuellung(g,s.i,far,G.mob?22:28,.95);g.fillRect(s.x-q,s.y-q,q*2,q*2);
  if(s.spur>.004){g.beginPath();g.rect(s.x-q,s.yw,q*2,q*2);g.clip();g.globalAlpha=.6;g.translate(5,7);g.fillStyle=Muster.fuellung(g,s.i,f.matt,G.mob?16:20,1);g.fillRect(s.x-q-9,s.y-q-9,q*2+9,q*2+9)}g.restore();
  for(const k of[.93,.84,.72]){pf(k);g.strokeStyle=far;g.globalAlpha=k*.38;g.lineWidth=.7;g.save();g.beginPath();g.rect(s.x-q,s.yv,q*2,q*2);g.clip();pf(k);g.stroke();g.restore()}
  if(s.spur>.004){g.strokeStyle=f.matt;g.globalAlpha=.8;g.setLineDash([2,3]);g.lineWidth=1;g.beginPath();g.moveTo(s.x-q,s.yw);g.lineTo(s.x+q,s.yw);g.stroke();g.setLineDash([])}
  if(s.fehlt+s.leer>EPS){g.save();g.beginPath();g.rect(s.x-q,s.y-q,q*2,s.yv-s.y+q);g.clip();g.globalAlpha=.8;risse(g,s.x-s.r*1.2,s.y-s.r*1.2,s.x+s.r*1.2,s.y+s.r*1.2,clamp(s.r*.3,6,13),f.rot,M.hash(s.id));g.restore();g.strokeStyle=f.rot;g.globalAlpha=.95;g.lineWidth=1.3;g.beginPath();for(let x=s.x-q;x<=s.x+q;x+=3)g.lineTo(x,s.yv+1.4*Math.sin(x*.32));g.stroke()}}
 g.restore();pf(1);g.strokeStyle=s.bedarf>EPS?far:f.matt;g.globalAlpha=.95;g.lineWidth=1.4;if(!(s.bedarf>EPS))g.setLineDash([1.5,4]);g.stroke();s.bild=c;s.q=q}

/* ==================== Setup ==================== */
function baue(R,B,K){
 const f=Look.f,G=R.G=lage(R,B,K),F=R.F=R.art==='geld'?{a:f.gold,b:f.gold,h:f.hell}:{a:f.frei,b:f.frei,h:f.hell};R.hl=null;
 seenLegen(R,G,B);G.str=strecken(G);G.linien=netz(R,G);
 R.grund=gelaende(R,G,B,f);R.bett=flussbett(R,G,B,f,F);R.netz=netzBild(R,G,B,f,F,K);
 /* Steps: in the lake, early deadlines inside, late ones outside. Without an estimate: on the shore in the fog. */
 const P_=[];R.zonen=[];
 for(const s of R.seen){seeBild(s,G,B,f,F);s.l.sort((a,b)=>a.t-b.t);const n=s.l.length;M.phyllotaxis(n,s.r*(n>1?.8:0),M.hash(s.id)%7).forEach((p,k)=>{const e=s.l[k],r=clamp((G.mob?1.5:2)+Math.sqrt(Math.max(0,e.h)/(R.art==='geld'?90:1))*(G.mob?.42:.62),G.mob?2:2.6,G.mob?4.6:6.6);P_.push({id:e.id,i:s.i,x:s.x+p.x,y:s.y+p.y,r,e,titel:e.s.titel,tip:tipp(R,e)})});
  s.nebel.forEach((n_,k)=>{const w=TAU*(k+.5)/s.nebel.length+M.hash(s.id)%6,r=s.r+(G.mob?4:7);P_.push({id:n_.id,i:s.i,x:clamp(s.x+r*Math.cos(w),6,B.w-6),y:clamp(s.y+r*Math.sin(w),6,B.h-6),r:G.mob?2.4:3,nebel:true,titel:n_.titel,tip:n_.titel+'\n'+(n_.h?'Estimate used up, rest unknown':'No estimate, hours unknown')})});
  R.zonen.push({id:s.id,poly:s.form,titel:s.titel,tip:s.titel+'\n'+seeText(R,s)})}
 const q=G.zeile.q+10;for(const a of R.ab){const x=G.X(a.j)-G.sp/2;R.zonen.push({id:'q'+a.j,poly:[[x,2],[x+G.sp,2],[x+G.sp,q],[x,q]],titel:zeit(a),tip:zeit(a)+'\n'+quelleText(R,a.j)})}
 if(R.art==='stunden'){const z=G.res;R.zonen.push({id:'reserve',poly:Array.from({length:12},(_,i)=>[z.x+z.r*Math.cos(TAU*i/12),z.y+z.r*Math.sin(TAU*i/12)]),titel:'Reserve',tip:'Left by '+fD(R.bis)+': '+vz(R.ende)+'\u00a0h'})}
 R.punkte=P_;
 /* Bead tracks in the river: fixed tracks of equal flow. If the bed gets narrow, every second track drops out, then every fourth: the distance between beads stays the same. */
 const n=G.bahnen=Math.max(3,Math.round(G.breit/(G.mob?3.7:4.6)/2)*2+1);G.zwei=Array.from({length:n},(_,i)=>{let k=i-(n-1)/2,z=0;if(!k)return 9;while(!(k&1)){k/=2;z++}return z});
 schilder(R,G,B,K,f)}
const zeit=a=>a.a===a.b?fD(a.a):fDk(a.a)+' to '+fD(a.b);
function quelleText(R,j){if(R.art==='geld')return fE(R.S[j])+(R.vergangen?' spent':' due');if(R.art==='erfasst')return stdH(R.S[j])+' tracked\n'+stdH(R.rest[j])+' were free';
 const d=R.S[j]-R.D[j];return`${stdH(R.S[j])} free\n${stdH(R.D[j])} due\n${vz(d)}\u00a0h${R.fehltJ[j]>EPS?`\n${stdH(R.fehltJ[j])} missing before the deadline`:d<-EPS?'\ncovered by earlier hours':''}`}
function seeText(R,s){if(R.art==='geld')return fE(s.bedarf)+(R.vergangen?' spent':' due');if(R.art==='erfasst')return stdH(s.bedarf)+' tracked';
 return[s.bedarf>EPS&&stdH(s.bedarf)+' needed',s.fehlt>EPS&&stdH(s.fehlt)+' missing before the deadline',s.leer>EPS&&stdH(s.leer)+' of overdue work stays open',s.weg>.05&&stdH(s.weg)+' already tracked',s.nebel.length&&s.nebel.length+' without an estimate'].filter(Boolean).join('\n')}
function tipp(R,e){const s=e.s;if(R.art==='geld')return s.titel+'\n'+fE(e.h);if(R.art==='erfasst')return s.titel+'\n'+stdH(e.h)+' tracked';return s.titel+'\n'+stdH(e.h)+(s.frist?' by '+fD(s.frist):' on '+fD(s.plan))+(e.vorbei?'\nDate has passed':e.fehlt>EPS?'\n'+stdH(e.fehlt)+' missing':'\ncovered')}

/* Labels without overlap: row of numbers at the top, a few strong marks along the river, names of the largest lakes */
function schilder(R,G,B,K,f){
 const T=R.txt=[],belegt=[],px=11,cw=px*.602,frei=(x,y,w,h_)=>!belegt.some(b=>x<b[0]+b[2]&&x+w>b[0]&&y<b[1]+b[3]&&y+h_>b[1]),Z=G.zeile,D5=R.span>400;
 const satz=(t,x,y,farbe,o={})=>{const g=o.g||px,w=String(t).length*g*.602;T.push({t:String(t),x,y,farbe,g,al:o.al||'center',fett:o.fett,s:o.s});return w};
 const reihe=(txt,y,farbe)=>{const l=R.ab.map(a=>txt(a.j)),w=Math.max(...l.map(t=>t.length))*cw+(G.mob?3:7),st=Math.max(1,Math.ceil(w/G.sp));l.forEach((t,j)=>{if(t&&j%st===0)satz(t,G.X(j),y,farbe(j),{fett:y===Z.rest})})};
 const jahr=d=>P.MON[+d.slice(5,7)-1].slice(0,3)+'’'+d.slice(2,4);reihe(j=>D5?jahr(R.ab[j].a):fDk(R.ab[j].a),Z.dat,()=>f.matt);
 const zahl=n=>G.m.k(n),ganz=n=>G.mob?fN(n,0):zahl(n),sp=R.ab.map(a=>R.S[a.j]-R.D[a.j]);
 if(R.art==='stunden'){if(!G.mob){reihe(j=>zahl(R.S[j]),Z.frei,()=>f.frei);reihe(j=>zahl(R.D[j]),Z.bedarf,j=>R.D[j]>EPS?f.tinte:f.matt);for(const[t,y]of[['free',Z.frei],['due',Z.bedarf],[G.eng?'left':'reserve',Z.rest]])satz(t,G.eng?6:10,y,f.matt,{al:'left'})}
  reihe(j=>vz(sp[j],ganz)||'0',Z.rest,j=>R.fehltJ[j]>EPS?f.rot:sp[j]<-EPS?f.gold:f.hell)}
 else if(R.art==='geld'){reihe(j=>R.S[j]?zahl(R.S[j]):'·',Z.rest,()=>f.gold);if(!G.mob)satz('costs',12,Z.rest,f.matt,{al:'left'})}
 else{if(!G.mob){reihe(j=>zahl(R.rest[j]),Z.bedarf,()=>f.matt);for(const[t,y]of[['free',Z.bedarf],['tracked',Z.rest]])satz(t,G.eng?4:12,y,f.matt,{al:'left'})}reihe(j=>R.S[j]>EPS?ganz(R.S[j]):'·',Z.rest,()=>f.frei)}
 belegt.push([0,0,B.w,Z.q+8]);
 /* Mouth */
 const z=G.res;belegt.push([z.x-z.r-4,z.y-z.r-6,z.r*2+8,z.r*2+30]);
 const gr=R.art==='geld'?fE(R.ende):vz(R.ende,n=>fN(n,Math.abs(n)<10?1:0))+(R.art==='stunden'?'\u00a0h':'\u00a0h'),wert=R.art==='stunden'?gr:gr.replace('+',''),gg=Math.min(G.mob?15:24,(z.r*1.62)/(wert.length*.602));
 satz(wert,z.x,z.y+gg*.34,R.ende<-EPS?f.rot:f.hell,{g:gg,fett:true});satz(R.art==='stunden'?R.ende<-EPS?'shortfall':'left':R.art==='geld'?'in total':'tracked',z.x,z.y+z.r+(G.mob?11:15),R.ende<-EPS?f.rot:f.tinte);if(!G.mob)satz('by '+fD(R.bis),z.x,z.y+z.r+29,f.matt);
 /* Tightest spot or first dry point */
 if(R.art==='stunden'){const e=R.erst,en=R.eng;let t='',k=0,fa=f.gold;if(e){t=`${R.fenster?G.mob?'tight':'window too tight':'dry'} on ${(R.span>400?fD:fDk)(W.termin(e.s))}, ${stdH(R.fehlt)} missing${K.reihe>=0?' in total':''}`;k=P.diffD(R.von,W.termin(e.s))+.5;fa=f.rot}else if(en&&en.w>=0){t=`tightest spot ${(R.span>400?fD:fDk)(en.d)}, ${stdH(en.w)}`;k=en.k+.8}else if(R.vorbei>EPS){t=`${stdH(R.vorbei)} overdue`;fa=f.rot}
  if(t){if(G.mob)t=t.replace('tightest spot ','tight ');const x=G.tag(k),y0=G.mitte(x)-Math.abs(G.halb(x)),w=t.length*cw+12,xl=clamp(x-w*.3,4,z.x-z.r-w-6),y=Math.max(Z.rest+16,y0-(G.mob?13:24));R.marke={x,y0,xl,y,w,fa};satz(t,xl+6,y+1,fa,{al:'left',fett:true,s:2});belegt.push([xl,y-12,w,18])}else R.marke=null}else R.marke=null;
 /* Names of the lakes */
 const max=G.mob?6:14;let n=0;for(const s of R.seen){if(K.reihe>=0&&s.i!==K.reihe||n>=max)continue;const lang=G.mob?15:clamp(Math.round((s.r*2+46)/cw),13,26),t=kurz(s.titel,lang),w=t.length*cw,x=clamp(s.x,w/2+4,B.w-w/2-4),hh=G.mob?12:27;
  /* below the lake, otherwise above it */
  const y=[s.y+s.r+(G.mob?11:15),s.y-s.r-(G.mob?6:20)].find(y=>y+hh-12<B.h&&frei(x-w/2-3,y-10,w+6,hh)&&y-10>G.ufer(x-w/2)&&y-10>G.ufer(x+w/2)&&!R.seen.some(o=>o!==s&&Math.hypot(clamp(o.x,x-w/2,x+w/2)-o.x,clamp(o.y,y-9,y+hh-12)-o.y)<o.r+1));if(y===undefined)continue;
  belegt.push([x-w/2-3,y-10,w+6,hh]);n++;satz(t,x,y,f.tinte,{s:s.id});const q=s.fehlt+s.leer;if(!G.mob)satz(s.bedarf>EPS?(q>EPS?(q>s.bedarf-.05?`${G.m.f(s.bedarf)} missing`:`${G.m.f(s.bedarf)}, ${G.m.f(q)} missing`):G.m.f(s.bedarf)):s.nebel.length+' without an estimate',x,y+13,q>EPS?f.rot:f.matt,{s:s.id})}}

/* ==================== The water finds its level ====================
   A shake answers the question: how would the hours lie if they were spread as evenly as the deadlines allow? Beben.pegel (lens-shake.js) calculates it.
   Columns: one period each, on its own time axis from today on. They begin as high as the hours due in it and swing until they are as high as the hours worked in it.
   All columns share one decay, so the total stays the same at every moment: water only moves, none is added. */
function wanne(R,B,e,K){
 if(e.geo?.lage===B.w+'x'+B.h+R.span)return e.geo;const q=e.q,mob=B.mobil,letzter=Math.max(6,...q.l.map(a=>a.e??0),...q.l.map(a=>Math.max(0,Math.min(a.t,q.kap.length-1)))),weit=Math.min(letzter+1,Math.max(28,P.diffD(K.heute,K.bis)+1)),je=weit<=35?1:weit<=400?7:28,x0=mob?16:52,x1=B.w-(mob?12:24),y1=B.h-(mob?92:46),y0=(mob?64:92),L=[];
 /* Weeks begin on Monday, so the first one can be short. That is also how the sentence counts. */
 const vorn=je===1?0:P.diffD(P.montag(K.heute),K.heute),fach=d=>Math.floor((d+vorn)/je),n=fach(weit-1)+1;
 for(let j=0;j<n;j++){const v=Math.max(0,j*je-vorn),l={j,a:P.addD(K.heute,v),vor:0,nach:0,frei:0};for(let d=v;d<Math.min((j+1)*je-vorn,q.plan.length);d++){l.nach+=q.plan[d];l.frei+=q.kap[d]}L.push(l)}
 for(const a of q.l){const j=fach(Math.max(0,a.t));if(j<n)L[j].vor+=a.h}
 const mv=L.reduce((a,b)=>b.vor>a.vor?b:a),mn=L.reduce((a,b)=>b.nach>a.nach?b:a),top=Math.max(EPS,mv.vor,mn.nach);
 return e.geo={lage:B.w+'x'+B.h+R.span,L,n,je,x0,x1,y0,y1,bw:(x1-x0)/n,k:(y1-y0)/top,mv,mn,top,name:je===1?'day':je===7?'week':'4 weeks'}}
function spiegel(g,R,B,t,f){
 const e=f.e,W_=wanne(R,B,e,e.K),{L,x0,x1,y0,y1,bw,k}=W_,F=f.f,mob=B.mobil,ein=weich(clamp(e.p*4-.4)),s=Math.max(0,e.s-.3),d=e.p>=1?0:Math.exp(-1.9*s)*Math.cos(s*8.5)*(1-weich(clamp(e.p*5-4))),lehn=f.neig.x*(mob?16:24),da=ein*f.auf;if(da<=0)return;
 const hoehe=l=>Math.max(0,l.nach+(l.vor-l.nach)*(e.p<.12?1:d)),y=(l,x)=>{const h=hoehe(l)*k;return y1-Math.max(0,h-(h>1?lehn*((x-x0)/(x1-x0)-.5):0))};
 g.save();g.lineJoin='round';
 /* Free hours as a quiet stairway: the water should stay below */
 g.globalAlpha=da*.55;g.strokeStyle=F.matt;g.lineWidth=1;g.setLineDash([2,3]);g.beginPath();L.forEach((l,j)=>{const yy=Math.max(y0-14,y1-l.frei*k),x=x0+j*bw;j?g.lineTo(x,yy):g.moveTo(x,yy);g.lineTo(x+bw,yy)});g.stroke();g.setLineDash([]);
 /* Before: where the hours lie now, at the deadlines */
 g.globalAlpha=da*.9;g.strokeStyle=F.gold;g.lineWidth=1.1;g.beginPath();const lk=Math.min(2,bw*.14);L.forEach((l,j)=>{if(l.vor<=EPS)return;const x=x0+j*bw+lk,yy=y1-l.vor*k;g.moveTo(x,y1);g.lineTo(x,yy);g.lineTo(x+bw-2*lk,yy);g.lineTo(x+bw-2*lk,y1)});g.stroke();
 /* The water */
 const rand=[];L.forEach((l,j)=>{const n=Math.max(1,Math.round(bw/6));for(let i=0;i<=n;i++){const x=x0+(j+i/n)*bw;rand.push([x,y(l,x)])}});
 g.beginPath();g.moveTo(x0,y1);for(const[x,yy]of rand)g.lineTo(x,yy);g.lineTo(x1,y1);g.closePath();g.globalAlpha=da*.9;g.fillStyle=F.dunkel;g.fill();g.globalAlpha=da*.22;g.fillStyle=R.F.a;g.fill();
 /* Only the points under the surface are drawn. A clip along the water would do the same, but costs a hundred times as much. */
 g.globalAlpha=da*.85;const st=mob?6:7;for(let i=-1;i<=(x1-x0)/st+1;i++)for(let j=0;j<=(y1-y0)/st;j++){const x=x0+(i+(j&1?.5:0))*st+((t*5+f.neig.x*30)%st),l=L[Math.floor((x-x0)/bw)],yy=y1-(j+.5)*st;if(!l)continue;if(yy<y(l,x)+1)continue;const q=Math.sin(x*.05+t*.9)+Math.sin(yy*.09-t*.7+x*.02),gr=q>1.1?2:q>-.6?1.4:.9;g.fillRect(x-gr/2,yy-gr/2,gr,gr)}
 g.globalAlpha=da;g.strokeStyle=F.hell;g.lineWidth=1.6;g.beginPath();rand.forEach(([x,yy],i)=>i?g.lineTo(x,yy):g.moveTo(x,yy));g.stroke();
 /* Hours above what is free: this part does not fit */
 for(const l of L)if(e.p>=1&&l.nach>l.frei+.05){const x=x0+l.j*bw,a=y1-l.nach*k,b=y1-l.frei*k;g.globalAlpha=da*.8;g.fillStyle=F.rot;for(let yy=a+2;yy<b;yy+=4)g.fillRect(x+1,yy,bw-1,1.3)}
 g.globalAlpha=da*.8;g.strokeStyle=F.kante;g.lineWidth=1;g.beginPath();g.moveTo(x0,y1+.5);g.lineTo(x1,y1+.5);g.stroke();
 /* Text: highest column before, highest after, months below */
 g.font='500 11px '+SCHRIFT;g.textBaseline='middle';const schreib=(txt,x,yy,farbe,al,fett)=>{g.font=(fett?600:500)+' 11px '+SCHRIFT;g.textAlign=al;g.lineWidth=4;g.strokeStyle=F.dunkel;g.strokeText(txt,x,yy);g.fillStyle=farbe;g.fillText(txt,x,yy)};
 let frei=-1;L.forEach((l,j)=>{const m=l.a.slice(0,7),neu=!j||m!==L[j-1].a.slice(0,7)||W_.je===1&&j%7===0,tx=W_.je===1?fDk(l.a):P.MON[+m.slice(5)-1].slice(0,3)+(W_.je===28?' '+m.slice(2,4):''),x=x0+j*bw;if(!neu||x<frei||x+tx.length*6.7>B.w)return;g.globalAlpha=da;schreib(tx,x,y1+13,F.matt,'left');g.globalAlpha=da*.6;g.strokeStyle=F.kante;g.lineWidth=1;g.beginPath();g.moveTo(x+.5,y1);g.lineTo(x+.5,y1+5);g.stroke();frei=x+tx.length*6.7+8});
 g.globalAlpha=da;schreib('Hours per '+W_.name,x0,y0-32,F.matt,'left');
 /* The dotted line gets its name at the right, over the last whole column */
 {const v=L[Math.max(0,L.length-2)],yy=y1-v.frei*k;if(yy>y0-10)schreib('free '+stdH(v.frei),Math.min(x1,B.w-4),yy-9,F.matt,'right')}
 {const v=W_.mv,x=x0+(v.j+.5)*bw,tx=`due now ${stdH(v.vor)}`,b=tx.length*6.7/2;schreib(tx,clamp(x,b+4,B.w-b-4),y1-v.vor*k-11,F.gold,'center',true)}
 /* The new level is written into the water where the water is deep enough, so that no column runs through the number */
 if(e.p>=1){const v=W_.mn,tx=`level ${stdH(v.nach)}`,b=tx.length*6.7,x=clamp(x0+v.j*bw+5,x0+5,x1-b-4),von=Math.max(0,Math.floor((x-x0)/bw)),bis=Math.min(L.length-1,Math.floor((x+b-x0)/bw)),top=Math.max(...L.slice(von,bis+1).map(l=>y1-l.nach*k));if(y1-top>26)schreib(tx,x,top+13,F.hell,'left',true);else schreib(tx,x,y1-v.nach*k-11+(Math.abs(v.nach-W_.mv.vor)*k<16&&Math.abs(v.j-W_.mv.j)*bw<100?26:0),F.hell,'left',true)}
 g.restore();g.globalAlpha=1}
const nichtsDa='No open step has both hours and a deadline, so there is nothing to spread.';
function schuettle(R,K,kraft){
 const q=Beben.pegel(K),pc=x=>Math.round(x*100)+'\u00a0%',f=Look.f;if(!q.l.length)return{q,K,titel:'The water finds no level',satz:nichtsDa,dauer:1};
 const v=q.vor,n=q.nach,s1=q.stufen[0],erste=q.stufen.reduce((a,b)=>b.q>a.q+1e-9?b:a,s1),tag=d=>P.addD(K.heute,d),wo=w=>w.m<=K.heute?'this week':'in the week of '+fDk(w.m),voll=q.oben>1+1e-6;let satz;
 if(voll)satz=`Even spread evenly the hours do not fit: until ${fD(tag(erste.bis))} you would need ${pc(q.oben)} of your free hours. ${stdH(q.zuviel)} are too many.`;
 else if(v.vor-n.nach<.5)satz=`The hours are already level: no week needs more than ${stdH(n.nach)}, at most ${pc(q.oben)} of your free hours.`;
 else satz=`${stdH(v.vor)} are due ${wo(v)}. Spread evenly, no week needs more than ${stdH(n.nach)}, at most ${pc(q.oben)} of your free hours, and every deadline ${q.ueber?'ahead ':''}holds.`;
 const l=voll||!P.on('heute')||!P.rw?[]:Beben.tageFuer(K,q),kn=[],fertig=q.l.filter(a=>a.e!==null);
 if(l.length)kn.push({text:'Take over as dates',tipp:`Enters “Planned for” in ${pl(l.length,'step','steps')}. Deadlines stay.`,los(){P.save(l.map(([s,d])=>[s.id,{...P.it(s.id),pd:d}]),`${pl(l.length,'step','steps')} planned for a day`)}});
 else if(voll&&P.on('szenarien'))kn.push({text:'Try what helps',tipp:'Opens “What if”: more hours, less work or later deadlines.',los:()=>P.go('szenarien')});
 const notiz=[l.length&&`“Take over as dates” enters the day on which it begins in ${pl(l.length,'step','steps')} of the next 4 weeks (field “Planned for”). Deadlines stay, days you have set yourself stay, and you can undo it.`,q.ueber&&`${pl(q.ueber,'overdue step is','overdue steps are')} caught up within 4 weeks here.`,q.ohneFrist&&`${pl(q.ohneFrist,'step','steps')} without a deadline not included.`,q.ohneStunden&&`${pl(q.ohneStunden,'step','steps')} without hours not included.`].filter(Boolean).join(' ');
 return{q,K,titel:'Level: hours spread evenly',satz,dauer:2.1,fuss:Linsen.O.b?.mobil?Linsen.O.b.h-70:0,knoepfe:kn,notiz,takte:[[.7,'tick'],[1.2,'tick'],[2.1,voll?'nein':'gut',.6]],
  tafel:{werte:[['Fullest week, due',stdH(v.vor),'Hours of the steps whose deadline lies in this week'],['Fullest week, level',stdH(n.nach),'Hours worked in the fullest week if everything is spread evenly'],['Of the free hours',pc(q.oben),'Share of your free hours in the fullest stretch'],['Steps',q.l.length]],
   gruppen:[{titel:'The levels',farbe:f.frei,text:'The densest stretch sets the first level. What is due later spreads over the days after that.',max:6,zeilen:q.stufen.map((s,i)=>({id:'pegel'+i,titel:`${fDk(tag(s.von))} to ${fD(tag(s.bis))}`,wert:pc(s.q),farbe:s.q>1+1e-6?f.rot:f.frei,info:`${stdH(s.h)} in ${pl(s.n,'step','steps')}`}))},
    {titel:'In this order',farbe:f.frei,text:'The day on which each step begins, one after the other.',max:8,zeilen:fertig.map(a=>({id:a.id,titel:a.s.titel,farbe:f.bereich[a.s.i]||f.a,wert:fDk(tag(a.a)),info:`${stdH(a.h)}, done ${fDk(tag(a.e))}, ${a.t<0?'was due':'due'} ${fDk(tag(a.t))}`}))}]},
  rechnung:h`<p><b>Level.</b> Every open step with hours and a deadline can be worked on from today until its deadline. For every stretch of time the calculation compares the hours that have to fit into it with your free hours. The densest stretch gets its level first, then the rest is calculated again without it (critical intervals). No other distribution keeps the fullest day lower. Start days and predecessors are respected.</p><p>The golden columns show the hours due in a period, the water the hours worked in it. The dotted line shows your free hours.</p>`}}

/* ==================== Highlighting ==================== */
/* Resample a polyline evenly and round off its corners (moving average, ends stay fixed) */
function glatt(p,st,w=5){const q=[p[0],p[1]];let x=p[0],y=p[1],o=0;for(let i=2;i<p.length;i+=2){let dx=p[i]-x,dy=p[i+1]-y,d=Math.hypot(dx,dy);while(o+d>=st&&d>0){const u=(st-o)/d;x+=dx*u;y+=dy*u;q.push(x,y);dx=p[i]-x;dy=p[i+1]-y;d=Math.hypot(dx,dy);o=0}o+=d;x=p[i];y=p[i+1]}q.push(p[p.length-2],p[p.length-1]);
 const n=q.length/2,r=q.slice();for(let i=1;i<n-1;i++){const k=Math.min(w,i,n-1-i);let a=0,b=0;for(let j=-k;j<=k;j++){a+=q[(i+j)*2];b+=q[(i+j)*2+1]}r[i*2]=a/(2*k+1);r[i*2+1]=b/(2*k+1)}return r}
/* Paths of the selected hours: source j, fall into the river, along it to the outlet, streamline to the lake */
function wege(R,id){
 const G=R.G,H={id,l:[],q:new Map(),s:new Map(),dabei:new Set(),punkt:new Set()},per=/^q\d+$/.test(id)?+id.slice(1):-1,je=new Map();
 if(id==='reserve'){R.rest.forEach((n,j)=>{if(n>EPS){H.q.set(j,n);je.set(j+'|r',{j,k:R.N,s:null,h:n,a:'p'})}})}
 else for(const q of R.fluss){if(per>=0?q.j!==per:q.e.id!==id&&q.e.see?.id!==id)continue;const s=q.e.see,key=q.j+'|'+q.k+'|'+(s?s.id:'x'),o=je.get(key)||{j:q.j,k:q.k,s,h:0,a:q.a,t:0};o.t=(o.t*o.h+(s?s.zapf.get(q.k)?.t??0:0)*q.h)/(o.h+q.h);o.h+=q.h;je.set(key,o);H.q.set(q.j,(H.q.get(q.j)||0)+q.h);if(s){H.s.set(s.id,(H.s.get(s.id)||0)+q.h);H.dabei.add(s.id)}H.punkt.add(q.e.id)}
 if(per>=0&&!H.q.has(per))H.q.set(per,0);const p=R.punkte.find(p=>p.id===id);if(p){H.punkt.add(id);if(p.e?.see)H.dabei.add(p.e.see.id);else{const s=R.seen.find(s=>s.nebel.some(n=>n.id===id));if(s)H.dabei.add(s.id)}}if(R.von_.has(id)){H.dabei.add(id);for(const e of R.von_.get(id).l)H.punkt.add(e.id)}
 const ges=[...je.values()].reduce((a,o)=>a+o.h,0),max=G.mob?26:54,eins=Math.max(ges/max,Math.min(1.9/G.px,ges/(p?.e?7:G.mob?14:26))),f=new Map();let nr=0;
 for(const o of je.values()){const n=Math.max(1,Math.round(o.h/eins));for(let i=0;i<n;i++){const v=(i+.5)/n*2-1,x0=G.X(o.j),spr=Math.min(G.sp*.8,R.S[o.j]*G.px)/2,l=[],spaet=o.a==='s',ziel=o.s?clamp(G.tag(o.s.zapf.get(o.k)?.t??0)+v*Math.min(9,n*1.3),2,G.w-2):G.res.x-G.res.r*.6;
   const xl=spaet||o.k===o.j?(spaet&&o.k<=o.j?x0+v*spr:clamp(x0+v*spr,G.x0,Math.max(G.x0,ziel))):x0+v*spr,psi=((nr*.618)%1*1.6-.8)*(o.s?1:.9),yz=G.mitte(xl)+psi*Math.max(0,G.halb(xl)),y0=G.zeile.q;
   for(let t=0;t<=1.001;t+=.1)l.push(mix(x0+v*spr*.25,xl,weich(t)),mix(y0,yz,t));const ende=spaet&&o.k<=o.j?xl:ziel;for(let x=xl+6;x<ende;x+=6)l.push(x,G.mitte(x)+psi*Math.max(0,G.halb(x)));
   if(o.s){let fe=f.get(o.s.id);if(!fe)f.set(o.s.id,fe=o.s.feld||feld(R,G,o.s));l.push(...spur(G,o.s,fe,ende,G.ufer(ende)+1))}else l.push(G.res.x-G.res.r*.5,G.res.y+psi*G.res.r*.4);
   H.l.push({p:glatt(l,G.mob?4:6),ph:(nr*.381966)%1,a:o.a});nr++}}
 return H}

/* ==================== Image ==================== */
const tropfen=(g,p,ph,t,v,ab,gr)=>{const n=p.length/2-1;let i=((ph*ab+t*v)%ab+ab)%ab;for(;i<n;i+=ab){const k=i|0,u=i-k,x=p[k*2]+(p[k*2+2]-p[k*2])*u,y=p[k*2+1]+(p[k*2+3]-p[k*2+1])*u;g.fillRect(x-gr/2,y-gr/2,gr,gr)}};
function male(g,R,B,t,f){
 const G=R.G,F=R.F,Fa=f.f,wahl=f.wahl;if(!G)return;if(wahl&&R.hl?.id!==wahl)R.hl=wege(R,wahl);const hl=wahl&&(R.hl.l.length||R.hl.dabei.size||/^q\d/.test(wahl))?R.hl:null,auf=f.auf,e=f.e,geld=R.art==='geld',bild=(c,a)=>{if(a<=0)return;g.globalAlpha=a;g.drawImage(c,0,0,B.w,B.h)};
 /* The water answers the hand: tilting leans it, a shake lets it slosh. neig: slope of the surface, h(x): height of the wave at x. In a shake the picture then steps back behind the level and lies still there (vorn): only the level moves. */
 const nx=f.neig.x,sch=e&&e.p<1?(.35+.65*e.kraft)*Math.exp(-1.9*e.s):0,blass=e?mix(1,.14,weich(clamp(e.p*3.2-.25))):1,ab=(hl?.34:1)*blass,vorn=clamp((blass-.2)/.5),neig=(-nx*.3+(sch?sch*.55*Math.sin(e.s*11):0))*vorn,welle=vorn>0&&(sch>.01||Math.abs(nx)>.01),hub=x=>{const u=x/B.w-.5;return neig*u*(G.mob?46:70)+(sch?sch*vorn*(G.mob?10:16)*Math.sin(u*13+1)*Math.sin(e.s*15):0)};
 bild(R.grund,.9*auf*(e?mix(1,.5,1-blass):1));
 /* River, revealed from the left */
 const front=mix(G.xs,G.xe+4,clamp(auf*1.25));g.save();g.beginPath();g.rect(0,0,front,B.h);g.clip();if(welle){const D=R.bett.width/B.w,st=G.mob?6:10;g.globalAlpha=ab;for(let x=0;x<B.w;x+=st){const w=Math.min(st,B.w-x);g.drawImage(R.bett,x*D,0,w*D,R.bett.height,x,hub(x),w+.4,B.h)}}else bild(R.bett,(hl?.6:1)*blass);
 /* Water: beads on tracks, faster in the middle than at the bank. Their size follows the superposition of five waves (light net on the river bed). */
 const n=G.bahnen,c=G.c,b=G.b,dx=geld?(G.mob?6.4:8.4):G.mob?4.4:5.4,E1=[],E2=[],tw=t*(geld?.35:.8);g.fillStyle=F.a;g.globalAlpha=.62*ab;
 for(let i=0;i<n;i+=geld?2:1){const psi=(i+.5)/n*2-1,pr=1-.5*psi*psi,weg=(t*(geld?4:11)+nx*34)*pr+i*.618*dx,von=G.xs+((weg%dx)+dx)%dx,lauf=weg-von+G.xs,eng=2/n*(1<<Math.min(6,G.zwei[i]));
  for(let x=von;x<G.xe;x+=dx){const hb=b[x|0];if(hb<=0||hb*eng<(G.mob?2.5:3.1)&&G.zwei[i]<9)continue;const nn=psi*hb,q=Math.sin(x*.062+nn*.021-tw)+Math.sin(x*.031+nn*.085-tw*.7+2)+Math.sin(x*.012-nn*.11+tw*.5)+Math.sin(x*.047-nn*.052-tw*.9+4)+Math.sin(x*.071+nn*.06-tw*.6+1),y=c[x|0]+psi*hb*.965+(welle?hub(x):0);
   const w=1-Math.abs(q)*.8;if(w>.12){(w>.68?E2:E1).push(x,y);continue}const gr=geld?(G.mob?1.6:2.2):q>0?1.5:1;g.fillRect(x-gr/2,y-gr/2,gr,gr)}}
 g.globalAlpha=ab;g.fillStyle=F.a;let gr=geld?(G.mob?2.6:3.6):2.1;for(let i=0;i<E1.length;i+=2)g.fillRect(E1[i]-gr/2,E1[i+1]-gr/2,gr,gr);g.fillStyle=F.h;gr=geld?(G.mob?2.8:3.8):2.3;for(let i=0;i<E2.length;i+=2)g.fillRect(E2[i]-gr/2,E2[i+1]-gr/2,gr,gr);
 g.restore();
 /* Inflows: falling drops, the same number of hours per track */
 const y0=G.zeile.q,Sm=Math.max(EPS,...R.S);for(let j=0;j<R.N;j++){const s=R.S[j],x=G.X(j),an=clamp(auf*2.4-j/R.N*1.2),stark=(hl?(hl.q.has(j)?1:.3):1)*blass;if(an<=0)continue;
  if(s>EPS){const br=Math.min(G.sp*.8,s*G.px),nl=clamp(Math.round(br/(G.mob?2.6:3)),1,20);g.fillStyle=F.a;for(let i=0;i<nl;i++){const vv=nl>1?i/(nl-1)*2-1:0,xz=x+vv*br/2,xq=x+vv*Math.min(4,br*.2),hz=G.mitte(xz)-Math.abs(G.halb(xz)),tief=hz-y0;g.globalAlpha=.16*stark*an;g.fillRect(xz,hz-tief*.4,.8,tief*.4);
    const m=G.mob?4:6;for(let q=0;q<m;q++){let u=((q+((i*.618+j*.37)%1))/m+t*.16)%1;const e=u*u*.75+u*.25;if(e>an)continue;g.globalAlpha=(.35+.6*u)*stark;const gr=geld?2:1.5;g.fillRect(mix(xq,xz,weich(e))-gr/2,y0+tief*e,gr,gr+(geld?0:u*3.4))}}}
  /* Source: ring, filled arc = share that is already needed */
  const r=G.mob?3.4:5.2;g.globalAlpha=an*(hl?stark:1);g.fillStyle=Fa.dunkel;g.globalAlpha*=blass;g.beginPath();g.arc(x,y0,r+1.5,0,TAU);g.fill();g.strokeStyle=s>EPS?F.a:Fa.matt;g.lineWidth=1;g.globalAlpha*=.55;g.beginPath();g.arc(x,y0,r,0,TAU);g.stroke();
  if(R.art==='stunden'&&s>EPS){const an_=clamp(1-R.rest[j]/s);g.globalAlpha=an*(hl?stark:blass);g.strokeStyle=Fa.hell;g.lineWidth=G.mob?1.8:2.4;if(an_>.004){g.beginPath();g.arc(x,y0,r,-Math.PI/2,-Math.PI/2+TAU*an_);g.stroke()}}else if(s>EPS){g.globalAlpha=an;g.fillStyle=F.a;g.beginPath();g.arc(x,y0,r*.5,0,TAU);g.fill()}}
 /* Streamlines to the lakes */
 const an=clamp(auf*2-.7);bild(R.netz,an*(hl?.3:1)*blass);g.fillStyle=F.a;if(!hl||hl.l.length===0)for(const l of G.linien){if(l.tr)continue;g.globalAlpha=an*.85*(f.reihe<0||l.s.i===f.reihe?1:.2)*(hl?.3:1)*blass;tropfen(g,l.p,l.ph,t,l.v*(geld?1.3:2.6),G.mob?8:9,geld?2.2:1.6)}
 /* Lakes */
 for(const s of R.seen){const da=(f.reihe<0||s.i===f.reihe)&&(!hl||hl.dabei.has(s.id)),k=M.aus(clamp(auf*1.9-.55-.35*(s.x/B.w))),a=(da?1:.3)*k*blass;if(k<=0)continue;const q=s.q*(.6+.4*k);g.globalAlpha=a;
  if(welle&&s.bedarf>EPS){const w=neig*1.15+(sch?sch*.25*Math.sin(e.s*17+s.x):0),h0=clamp(s.yv-s.y,-s.r*.62,s.r*.8),l=Math.sqrt(Math.max(0,s.r*s.r-h0*h0))*.93;g.save();g.translate(s.x,s.y);g.rotate(w);g.drawImage(s.bild,-q,-q,q*2,q*2);g.strokeStyle=Fa.hell;for(const[d,al]of[[0,.75],[4,.4]]){g.globalAlpha=a*al*Math.min(1,Math.abs(w)*9);g.lineWidth=1.1;g.beginPath();for(let i=0;i<=10;i++){const u=i/5-1,y=h0+d+(sch?sch*3*Math.sin(u*5+e.s*20):0)*(1-u*u);i?g.lineTo(u*l,y):g.moveTo(-l,h0+d)}g.stroke()}g.restore()}
  else g.drawImage(s.bild,s.x-q,s.y-q,q*2,q*2);
  if(s.nebel.length){g.fillStyle=Fa.matt;const m=Math.min(150,18+s.nebel.length*16)*(G.mob?.6:1);for(let i=0;i<m;i++){const w=i*2.39996+t*.012*(i%2?1:-1),rr=s.r+3+((i*.754877)%1)**1.6*(G.mob?14:24)*(.8+.2*Math.sin(t*.3+i));g.globalAlpha=a*(.7-.55*((i*.754877)%1));g.fillRect(s.x+rr*Math.cos(w),s.y+rr*Math.sin(w)*.92,1.3,1.3)}}
  if(f.hover===s.id||wahl===s.id){g.globalAlpha=1;g.strokeStyle=Fa.hell;g.lineWidth=wahl===s.id?2:1.3;g.beginPath();s.form.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.stroke()}}
 /* Steps */
 const pa=clamp(auf*1.6-.6);if(pa>0)for(const p of R.punkte){const da=(f.reihe<0||p.i===f.reihe)&&(!hl||hl.punkt.has(p.id)),e=p.e,rot=e&&(e.vorbei||e.fehlt>EPS);g.globalAlpha=pa*(da?1:.26)*blass;if(p.nebel){g.strokeStyle=Fa.matt;g.lineWidth=1.2;g.setLineDash([1.5,1.8]);g.beginPath();g.arc(p.x,p.y,p.r,0,TAU);g.stroke();g.setLineDash([])}else{g.fillStyle=Fa.dunkel;g.beginPath();g.arc(p.x,p.y,p.r+1.6,0,TAU);g.fill();g.fillStyle=rot?Fa.rot:Fa.bereich[p.i];g.beginPath();g.arc(p.x,p.y,p.r,0,TAU);g.fill();if(rot&&e.fehlt>EPS){g.fillStyle=Fa.dunkel;g.beginPath();g.arc(p.x,p.y,p.r*.5,0,TAU);g.fill()}else{g.fillStyle=Fa.hell;g.beginPath();g.arc(p.x,p.y,Math.max(.8,p.r*.36),0,TAU);g.fill()}}
  if(p.id===wahl||p.id===f.hover){g.globalAlpha=1;g.strokeStyle=Fa.hell;g.lineWidth=p.id===wahl?2:1.3;g.beginPath();g.arc(p.x,p.y,p.r+5,0,TAU);g.stroke()}}
 /* Reservoir at the end: icosahedron, the symbol for water */
 const z=G.res,ra=clamp(auf*2-1);if(ra>0){g.globalAlpha=ra*blass;g.fillStyle=Fa.dunkel;g.beginPath();g.arc(z.x,z.y,z.r*1.02,0,TAU);g.fill();const lin=M.koerperLinien('ikosaeder',z.x,z.y,z.r*.98,t*.12,.42,t*.04);g.strokeStyle=R.ende<-EPS?Fa.rot:F.a;if(R.ende<-EPS)g.setLineDash([2,3]);for(const[a,b_,c_,d,tf]of lin){g.globalAlpha=ra*blass*(hl&&hl.id!=='reserve'?.4:1)*(.22+.6*(tf+1)/2);g.lineWidth=.8+.7*(tf+1)/2;g.beginPath();g.moveTo(a,b_);g.lineTo(c_,d);g.stroke()}g.setLineDash([]);if(wahl==='reserve'||f.hover==='reserve'){g.globalAlpha=1;g.strokeStyle=Fa.hell;g.lineWidth=1.5;g.beginPath();g.arc(z.x,z.y,z.r+4,0,TAU);g.stroke()}}
 /* Selected paths */
 if(hl){g.strokeStyle=Fa.hell;for(const l of hl.l){g.globalAlpha=.3;g.lineWidth=1;g.setLineDash(l.a==='s'?[2,4]:[]);g.beginPath();zug(g,l.p);g.stroke()}g.setLineDash([]);g.fillStyle=Fa.hell;g.globalAlpha=.95;for(const l of hl.l)tropfen(g,l.p,l.ph,t,3.4,5,2)}
 if(e&&e.q.l.length)spiegel(g,R,B,t,f);
 /* Text */
 const la=clamp(auf*2.2-1.1)*(e?clamp(blass*1.6-.6):1);if(la<=0)return;g.textBaseline='alphabetic';const schreib=(s,x,y,farbe,gr,al,fett,a)=>{g.font=(fett?600:400)+' '+gr+'px '+SCHRIFT;g.textAlign=al;g.globalAlpha=la*a;g.lineWidth=gr>14?6:4;g.lineJoin='round';g.strokeStyle=Fa.dunkel;g.strokeText(s,x,y);g.fillStyle=farbe;g.fillText(s,x,y)};
 if(R.marke){const m=R.marke;g.globalAlpha=la*(hl?.4:1);g.strokeStyle=m.fa;g.lineWidth=1.2;g.beginPath();g.moveTo(m.x,m.y+6);g.lineTo(m.x,m.y0+2);g.stroke();const hb=Math.abs(G.halb(m.x)),my=G.mitte(m.x);g.beginPath();if(hb<12)g.arc(m.x,my,hb+5,0,TAU);else for(const v of[-1,1]){g.moveTo(m.x-6,my+v*(hb+4));g.lineTo(m.x+6,my+v*(hb+4))}g.stroke();if(hb>=12){g.setLineDash([2,4]);g.beginPath();g.moveTo(m.x,my-hb);g.lineTo(m.x,my+hb);g.stroke();g.setLineDash([])}g.fillStyle=Fa.dunkel;g.globalAlpha=la*.86;g.fillRect(m.xl,m.y-11,m.w,17)}
 /* What belongs to the choice comes first. On the phone a label that would lie below it makes way. */
 const L=[],klein=B.mobil||B.h<380;if(hl){for(const[j,n]of hl.q)if(n>EPS)L.push({t:G.sp>40?G.m.f(n):G.m.k(n),x:G.X(j),y:y0+(G.mob?17:22),c:Fa.hell,g:G.mob?11:12,fett:true,w:(G.m.k(n).length+(G.sp>40?2:0))*(G.mob?6.7:7.3)+6,feld:true});if(/^q\d/.test(hl.id))for(const[id,n]of hl.s){const s=R.von_.get(id);if(s)L.push({t:G.m.f(n),x:s.x,y:s.y+4,c:Fa.hell,g:G.mob?11:12,fett:true})}
  const s=R.von_.get(wahl);if(s&&!R.txt.some(q=>q.s===s.id)){const px=11,q=kurz(s.titel,26),w=q.length*px*.602/2+4;L.push({t:q,x:clamp(s.x,w,B.w-w),y:Math.min(B.h-4,s.y+s.r+14),c:Fa.tinte,g:px})}
  const p=R.punkte.find(p=>p.id===wahl);if(p){const px=G.mob?11:12,q=kurz(p.titel,G.mob?26:38),w=q.length*px*.602/2+4;L.push({t:q,x:clamp(p.x,w,B.w-w),y:p.y-p.r-12,c:Fa.hell,g:px,fett:true})}}
 const feld=(t,x,y,gr,al)=>{const w=t.length*gr*.602,l=al==='right'?x-w:al==='center'?x-w/2:x;return[l-2,y-gr*.85,l+w+2,y+gr*.25]},belegt=L.map(q=>feld(q.t,q.x,q.y,q.g,'center'));
 /* On the phone a choice moves the picture. A label at its edge comes in a little, one that would be cut stays away. */
 const V=f.sicht,passt=(a,weit=22)=>{if(a[1]<V[1]-1||a[3]>V[3]+5)return null;const d=a[0]<V[0]+1?V[0]+1-a[0]:a[2]>V[2]-1?V[2]-1-a[2]:0;return Math.abs(d)>weit?null:d};
 for(const s of R.txt){const eig=hl&&typeof s.s==='string'?(hl.dabei.has(s.s)?1:.25):hl&&s.s===2?.4:1;let dx=0;if(klein){const a=feld(s.t,s.x,s.y,s.g,s.al);if(belegt.some(b=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1])||(dx=passt(a))===null)continue}schreib(s.t,s.x+dx,s.y,s.farbe,s.g,s.al,s.fett,eig)}
 for(const q of L){const dx=klein?passt(feld(q.t,q.x,q.y,q.g,'center'),99):0;if(dx===null)continue;q.x+=dx;if(q.feld){g.globalAlpha=la*.8;g.fillStyle=Fa.dunkel;g.fillRect(q.x-q.w/2,y0+(G.mob?8:11),q.w,G.mob?14:15)}schreib(q.t,q.x,q.y,q.c,q.g,'center',q.fett,1)}}

/* ==================== Panel ==================== */
const wo=e=>{const s=e.s||e,z=P.it(s.ziel);return z?z.t:''},frist=s=>s.frist?'due '+fD(s.frist):s.plan?'planned for '+fD(s.plan):'no date';
function tafel(R,wahl,K){
 const f=Look.f,nur=x=>K.reihe<0||x.i===K.reihe,bereich=K.reihe>=0?K.namen[K.reihe]:'',S=R.seen.filter(nur),E=R.schritte.filter(nur),N=R.nebel.filter(nur),zuviel=E.filter(e=>e.fehlt>EPS).sort((a,b)=>a.t-b.t),vorbei=E.filter(e=>e.vorbei).sort((a,b)=>a.t-b.t),gr=[],werte=[],m=mengen(R),bis=fD(R.bis),erster=S.find(s=>s.bedarf>EPS),bed=S.reduce((a,s)=>a+s.bedarf,0);
 const knoepfe=[['stunden','Hours'],['geld','Money'],['erfasst','Tracked']].filter(([a])=>!R.vergangen||a!=='stunden').map(([a,t])=>({text:t,an:R.art===a,neu:true,los:()=>{W.art=a}}));
 const zeitweise=l=>l.length?h`<div>${l.map(([j,n,a])=>h`<div>${zeit(R.ab[j])}: <b>${m.f(n)}</b>${a==='s'?', after the deadline':''}</div>`)}</div>`:'';
 const jeAb=pr=>{const o=new Map();for(const q of R.fluss)if(pr(q)){const k=q.j+(q.a==='s'?'s':''),z=o.get(k)||[q.j,0,q.a];z[1]+=q.h;o.set(k,z)}return[...o.values()].sort((a,b)=>a[0]-b[0])};
 const schrittZeile=e=>({id:e.id,titel:e.s.titel,info:[wo(e),R.art==='erfasst'?'':frist(e.s)].filter(Boolean).join(' · '),wert:e.fehlt>EPS?'−'+stdH(e.fehlt):m.f(e.h),farbe:e.fehlt>EPS||e.vorbei?f.rot:f.bereich[e.i],mehr:R.art!=='stunden'?zeitweise(jeAb(q=>q.e.id===e.id)):h`<div>Still needs ${stdH(e.h)}${e.vorbei?'. Its date has passed, so this step drinks first':e.fehlt>EPS?h`, but gets only ${stdH(e.h-e.fehlt)} before the deadline`:', covered in time'}. ${e.fertig?(e.vorbei?'Earliest day to catch up: ':e.fehlt>EPS?'It would only be fully covered on ':'Latest day for the last hour: ')+fD(e.fertig)+'.':'The free hours will not be enough for this in the foreseeable future.'}${e.r>0&&e.fehlt>EPS?` The step only starts on ${fD(P.addD(K.heute,e.r))}, which makes the window tight.`:''}${e.s.wartet.length?` It waits for ${pl(e.s.wartet.length,'other step','other steps')}.`:''}</div>${zeitweise(jeAb(q=>q.e.id===e.id))}`});
 const seeZeile=s=>({id:s.id,titel:s.titel,info:[bereich?'':K.namen[s.i],pl(s.l.length+s.nebel.length,'step','steps'),s.fehlt+s.leer>EPS&&stdH(s.fehlt+s.leer)+' missing',s.weg>.05&&R.art==='stunden'&&stdH(s.weg)+' already tracked'].filter(Boolean).join(' · '),wert:m.f(s.bedarf),farbe:s.fehlt+s.leer>EPS?f.rot:f.bereich[s.i],mehr:h`${R.art==='stunden'?h`<div>${s.fehlt+s.leer>EPS?`${P.fP((1-(s.fehlt+s.leer)/Math.max(EPS,s.bedarf))*100)} of the hours needed are covered.`:s.vorbei>EPS?'The hours needed are covered, but the overdue part only after its date.':'The hours needed are covered in time.'}${jeAb(q=>q.e.see===s).length?' Fed by:':''}</div>`:''}${zeitweise(jeAb(q=>q.e.see===s))}`});
 const nebelZeile=s=>({id:s.id,titel:s.titel,info:[wo(s),frist(s)].filter(Boolean).join(' · '),wert:s.h?'used up':'?',farbe:f.matt,mehr:s.h?h`<div>Estimated: ${stdH(s.h)}. Tracked: ${stdH(s.min/60)}. The plan does not know how much is still missing.</div>`:h`<div>Without an estimate it is unclear how much this step drinks.</div>`});
 const abZeile=a=>{const j=a.j,d=R.S[j]-R.D[j],aus=new Map();for(const q of R.fluss)if(q.j===j){const k=q.e.see?q.e.see.titel:R.art==='stunden'?'earlier or later deadlines':'';aus.set(k,(aus.get(k)||0)+q.h)}
  return{id:'q'+j,titel:zeit(a),info:R.art==='stunden'?`${stdH(R.S[j])} free, ${stdH(R.D[j])} due`:R.art==='erfasst'?`${stdH(R.rest[j])} were free`:'',wert:R.art==='stunden'?vz(d)+'\u00a0h':m.f(R.S[j]),farbe:R.fehltJ[j]>EPS?f.rot:d<-EPS?f.gold:R.F?.a||f.frei,mehr:h`${R.art==='stunden'?h`<div>${R.fehltJ[j]>EPS?`Before the deadlines in this period, ${stdH(R.fehltJ[j])} will be missing.`:d<-EPS?`${stdH(-d)} must already flow in earlier periods.`:`${stdH(R.rest[j])} will be left over if everything runs as late as possible.`}</div>`:''}${aus.size?h`<div>Flows to:${[...aus].sort((p,q)=>q[1]-p[1]).slice(0,8).map(([t,n])=>h`<div>${t}: <b>${m.f(n)}</b></div>`)}</div>`:''}`}};
 const zeigt=()=>gr.some(q=>q.zeilen.some(z=>z.id===wahl)),dazu=()=>{if(!wahl||zeigt())return;const e=R.schritte.find(e=>e.id===wahl),n=R.nebel.find(s=>s.id===wahl),s=R.von_.get(wahl),z=e?schrittZeile(e):n?nebelZeile(n):s?seeZeile(s):null;if(z)gr.unshift({titel:'Selected',zeilen:[z]})};
 let satz='',leer='',rechnung;
 if(R.art==='stunden'){
  const trinkt=erster?`“${erster.titel}” needs the most${bereich?' there':''}: ${stdH(erster.bedarf)}.`:'';
  if(!(R.bedarf>EPS))satz=R.frei>EPS?`You have ${stdH(R.frei)} free, and no estimated step has a date up to ${bis}.`:`Up to ${bis}, no free hours are entered and no estimated step has a date.`;
  else if(bereich)satz=bed>EPS?`You have ${stdH(R.frei)} free, and the area “${bereich}” needs ${stdH(bed)}. ${zuviel.length?`Of that, ${stdH(zuviel.reduce((a,e)=>a+e.fehlt,0))} will be missing before the deadline, first on ${fD(W.termin(zuviel[0].s))}.`:'All of it is covered in time.'} ${trinkt}`:`The area “${bereich}” needs no estimated hours in this time range.`;
  else if(!(R.frei>EPS))satz=`There are no free hours in this time range, but the steps need ${stdH(R.bedarf)}. ${trinkt}`;
  else if(R.erst)satz=`${R.saldo<0?'There are not enough hours':'Overall there are enough hours, but not everywhere in time'}. ${R.fenster?`Time gets tight for the first time on ${fD(W.termin(R.erst.s))}`:`The river runs dry for the first time on ${fD(W.termin(R.erst.s))}`}: ${pl(R.schritte.filter(e=>e.fehlt>EPS).length,'step lacks','steps lack')} ${stdH(R.fehlt)} in total ${R.fenster?'between start and deadline':'before the deadline'}.${R.fehltFrei<=EPS?' With an earlier start, the hours would be enough.':R.fehltFrei<R.fehlt*.8?` With an earlier start, only ${stdH(R.fehltFrei)} would be missing.`:R.ohneVorbei?' Without the overdue steps, the hours would be enough.':''} ${trinkt}`;
  else satz=`The hours are enough: you have ${stdH(R.frei)} free and need ${stdH(R.bedarf)}.${R.vorbei>Math.max(4,R.bedarf*.05)?` Overdue steps drink first and take ${stdH(R.vorbei)}.`:R.vorab>Math.max(4,R.saldo*.15)?` Deadlines outside this time range still need ${stdH(R.vorab)} of the reserve.`:R.eng&&R.eng.w>=0?` The tightest spot is ${fD(R.eng.d)}, with ${stdH(R.eng.w)} left.`:''} ${trinkt}`;
  werte.push(['Free',stdH(R.frei),'Free hours in this time range from today on, without the time already tracked today'],[bereich?'Needed here':'Needed',stdH(bereich?bed:R.bedarf),'Estimated hours left for all steps with a date in this time range. Overdue steps count too.'],[bereich?'Total reserve':'Reserve',vz(R.saldo)+'\u00a0h','Free minus needed, across all areas. All areas share the hours.'],R.fehlt>EPS?['Missing hours',stdH(bereich?zuviel.reduce((a,e)=>a+e.fehlt,0):R.fehlt),'At least this many hours are missing before the deadline, whatever order you choose']:['Tightest spot',R.eng?vz(R.eng.w)+'\u00a0h':'none','Smallest amount left right after a deadline'],['Costs',fE(bereich?E.reduce((a,e)=>a+e.s.kosten,0)+N.reduce((a,s)=>a+s.kosten,0):R.kosten),'Costs entered on open steps with a date in this time range'],['No estimate',fN(N.length),'Steps with a date in this time range whose remaining hours are unknown']);
  if(Math.abs(R.vorher)>EPS)werte.push(['Carried over',vz(R.vorher)+'\u00a0h','Hours left over or missing when this time range begins']);if(R.vorab>EPS)werte.push(['For other deadlines',stdH(R.vorab),'Hours from this time range that deadlines before or after it need. They still come off the reserve.']);const o=R.ohne.filter(nur);if(o.length)werte.push(['No date',fN(o.length)+(o.some(s=>s.rest)?' / '+stdH(o.reduce((a,s)=>a+s.rest,0)):''),'Steps without a deadline or planned day. They are not in the picture because no day calls for them.']);
  if(zuviel.length)gr.push({titel:'Getting tight',farbe:f.rot,text:'This many hours are missing before the deadline.',max:6,zeilen:zuviel.map(schrittZeile)});
  if(vorbei.length)gr.push({titel:'Date has passed',farbe:f.rot,text:'These drink first, ahead of all upcoming deadlines.',max:5,zeilen:vorbei.map(schrittZeile)});
  if(S.some(s=>s.bedarf>EPS))gr.push({titel:'Biggest consumers',max:6,zeilen:S.filter(s=>s.bedarf>EPS).map(seeZeile)});
  if(R.frei>EPS||R.bedarf>EPS)gr.push({id:'reserve',titel:'Reserve per period',farbe:f.frei,text:'Free minus due. Below zero, the work must start earlier.',max:5,zeilen:R.ab.map(abZeile)});
  if(N.length)gr.push({titel:'Fog',farbe:f.matt,text:`${pl(N.length,'step','steps')} with unknown hours. The river looks wider than it is, because these hours are not counted.`,max:5,zeilen:N.map(nebelZeile)});
  if(!E.length&&!N.length)leer='No open step has a date in this time range. Use the arrows below the map to change it.';
  rechnung=h`<p><b>Supply.</b> Every day brings the hours you have entered for it. Time already tracked today no longer counts.</p><p><b>Allocation.</b> The next free hour always goes to the step with the earliest deadline (a method called “earliest deadline first”). Without a deadline, the planned day counts. It is proven that if hours are missing this way, at least as many are missing in any other order. If deadlines are the same, must-do steps come first, then the higher value.</p><p><b>Pushing back.</b> After that, every allocated hour moves as close to its deadline as possible. What stays at the front is real reserve. Missing hours are made up after the deadline from what is left.</p><p><b>Picture.</b> The river is as wide as all free hours minus everything due up to that day. A red, cracked bed shows a shortfall. The area of a lake shows its open hours. Every line to a lake stands for the same number of hours and follows a potential flow with sources and sinks. The more ragged a shore, the more steps there have no estimate.</p><p><b>Limits.</b> Start days are respected: if the river is wide and a lake is still cracked, the start is so late that the hours before it have already passed. Waiting for other steps is not included. Steps without an estimate count as zero hours and stand in the fog.</p>`}
 else if(R.art==='geld'){
  satz=R.bedarf>EPS?`${R.vergangen?`In this time range, completed steps cost ${fE(bereich?bed:R.bedarf)}`:`By ${bis}, ${bereich?'the area “'+bereich+'” needs':'open steps need'} ${fE(bereich?bed:R.bedarf)}${bereich?'':' in total'}`}${erster?`, the largest part for “${erster.titel}” (${fE(erster.bedarf)})`:''}. The plan does not know your income, so no reserve is shown here.`:'No costs are entered in this time range.';
  const g=R.S.reduce((b,n,j)=>n>R.S[b]?j:b,0);if(R.bedarf>EPS)werte.push(['Costs',fE(bereich?bed:R.bedarf)],['Steps with costs',fN(E.length)],['Most expensive period',fE(R.S[g]),zeit(R.ab[g])],['No date',fE(R.ohne.filter(nur).reduce((a,s)=>a+s.kosten,0)),'Costs of steps without a deadline or planned day']);
  if(S.length)gr.push({titel:'Where the money goes',farbe:f.gold,max:6,zeilen:S.map(seeZeile)});if(E.length)gr.push({titel:'Single items',farbe:f.gold,max:6,zeilen:E.slice().sort((a,b)=>b.h-a.h).map(schrittZeile)});if(R.bedarf>EPS)gr.push({titel:'By period',farbe:f.gold,max:5,zeilen:R.ab.filter(a=>R.S[a.j]>EPS).map(abZeile)});
  if(!R.bedarf)leer='Enter costs in the entry of a step. Then what it costs flows here.';
  rechnung=h`<p>This counts the costs of ${R.vergangen?'completed steps, on the day they were completed':'open steps, on the day of the deadline or on the planned day. Overdue costs count in the first period'}.</p><p>The river grows with every expense: its width is the total up to that day. The area of a lake is the amount that goes into this goal.</p>`}
 else{
  satz=R.bedarf>EPS?`From ${fD(R.von)} to ${bis}, you tracked ${stdH(bereich?bed:R.bedarf)}${bereich?' for “'+bereich+'”':R.soll>EPS?` and had ${stdH(R.soll)} free`:''}.${erster?` The largest part went into “${erster.titel}”: ${stdH(erster.bedarf)}.`:''}`:`From ${fD(R.von)} to ${bis}, no time was tracked.`;
  if(R.bedarf>EPS){werte.push(['Tracked',stdH(bereich?bed:R.bedarf)],['Were free',stdH(R.soll),'Hours entered for these days'],['Steps',fN(E.length)],['Goals',fN(S.length)]);gr.push({titel:'Where the time went',farbe:f.frei,max:7,zeilen:S.map(seeZeile)},{titel:'By period',farbe:f.frei,max:5,zeilen:R.ab.map(abZeile)})}
  else leer=P.on('timer')?'As soon as you log time on a step, it flows into its goal here.':'Time tracking is turned off. You can turn it on under “Features”.';
  rechnung=h`<p>This counts every minute logged on a step in this time range. Each inflow is a period, and the river grows with the total.</p><p>The area of a lake is the time that went into this goal. “Were free” shows the hours you entered for the same days. The comparison uses your current settings.</p>`}
 dazu();return{satz:satz.trim(),werte,knoepfe,gruppen:gr,leer,rechnung}}

Linsen.dazu({id:'wasser',name:'Resources',frage:'What feeds your plan?',koerper:'ikosaeder',farbe:'frei',zeichen:'M12 2.4Q18.6 10.6 18.6 15a6.6 6.6 0 0 1-13.2 0Q5.4 10.6 12 2.4ZM9 15.4a3 3 0 0 0 2.6 2.7',
 wert(K){if(K.bis<K.heute)return'';const v=W.vorrat(K),leer=!K.abschnitte.some(a=>a.stunden>0)&&!K.offene.length;return leer?'':(v>EPS?'+':v<-EPS?'−':'')+fN(Math.abs(v),Math.abs(v)<10?1:0)+'\u00a0h'},
 rechne:K=>W.rechne(K),baue,male,tafel,schuettle,stoss:{name:'Level out',text:'Lets the open hours find their level: spread evenly, before and after.',gilt:(R,K)=>K.offene.length>0},
 regeln:'At the top, each period has an inflow from your free hours. The river runs from left to right through the time range and is as wide as the hours left up to that day. Each lake is a goal: lakes with early deadlines lie on the left, those with later ones on the right. A lake is as large as the hours it still needs. Red cracks show where hours are missing before the deadline.'})}
