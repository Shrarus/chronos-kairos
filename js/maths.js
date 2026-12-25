'use strict';
/* Mathe: the calculations behind the lenses and the arcane rain. Pure functions without access to page or plan.
   Points are {x,y} or [x,y], edges [i,j] or {a,b}. The same input always gives the same result (randomness only through rng(seed)). */
const Mathe=(()=>{
const TAU=Math.PI*2,PHI=(1+Math.sqrt(5))/2,GOLD=TAU*(1-1/PHI);
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,weich=t=>{t=clamp(t);return t*t*(3-2*t)};
const aus=t=>1-Math.pow(1-clamp(t),3),einaus=t=>{t=clamp(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};

/* ---------- Seeded randomness ---------- */
const hash=s=>{let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const rng=s=>{s=typeof s==='number'?s>>>0:hash(s);return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
const gitterwert=(i,k)=>{let h=Math.imul(i|0,374761393)+Math.imul(k|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const rauschen=(x,y)=>{const i=Math.floor(x),k=Math.floor(y),u=x-i,v=y-k,a=u*u*(3-2*u),b=v*v*(3-2*v);
 return(1-b)*(gitterwert(i,k)*(1-a)+gitterwert(i+1,k)*a)+b*(gitterwert(i,k+1)*(1-a)+gitterwert(i+1,k+1)*a)};
/* Fractional Brownian motion. H is the Hurst exponent (0 rough, 1 smooth); the fractal dimension of the relief is 3−H. */
const fbm=(x,y,okt=5,H=.7)=>{let s=0,a=1,n=0;for(let o=0;o<okt;o++){s+=a*(rauschen(x,y)*2-1);n+=a;a*=Math.pow(2,-H);x=x*2+17.3;y=y*2+9.1}return s/n};
const grat=(x,y,okt=5,H=.7)=>{let s=0,a=1,n=0;for(let o=0;o<okt;o++){const r=1-Math.abs(rauschen(x,y)*2-1);s+=a*r*r;n+=a;a*=Math.pow(2,-H);x=x*2.03+11.7;y=y*2.03+5.3}return s/n};

/* ---------- Dot patterns ---------- */
/* Vogel's sunflower spiral: golden angle, equal area per dot */
const phyllotaxis=(n,R=1,drehung=0)=>Array.from({length:n},(_,i)=>{const r=R*Math.sqrt((i+.5)/n),a=i*GOLD+drehung;return{x:r*Math.cos(a),y:r*Math.sin(a),r,a,i}});
/* Quasicrystal: n plane waves at equal angles, for n=5,7,8,12 ordered but never periodic. Result −1..1 */
const quasi=(x,y,n=7,phase=0)=>{let s=0;for(let k=0;k<n;k++){const a=Math.PI*k/n;s+=Math.cos(x*Math.cos(a)+y*Math.sin(a)+phase)}return s/n};
/* Gielis superformula: radius for an angle */
const superformel=(w,m,n1,n2,n3,a=1,b=1)=>{const r=Math.pow(Math.pow(Math.abs(Math.cos(m*w/4)/a),n2)+Math.pow(Math.abs(Math.sin(m*w/4)/b),n3),-1/n1);return isFinite(r)?r:0};
/* Seal from a text: letters become numbers and are connected on a magic square (order 3, 5 or 7), like old planetary seals.
   Result: polyline of [x,y] in −1..1, first point a circle, last point a crossbar. The square of order 5 is the one of Mars in Agrippa. */
const QUADRAT={3:[4,9,2,3,5,7,8,1,6],5:[11,24,7,20,3,4,12,25,8,16,17,5,13,21,9,10,18,1,14,22,23,6,19,2,15],
 7:[22,47,16,41,10,35,4,5,23,48,17,42,11,29,30,6,24,49,18,36,12,13,31,7,25,43,19,37,38,14,32,1,26,44,20,21,39,8,33,2,27,45,46,15,40,9,34,3,28]};
const siegel=(text,ord=5,max=9)=>{const q=QUADRAT[ord],n=ord*ord,z=[];let h=0;
 for(const c of String(text).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')){h=(h*31+c.charCodeAt(0))>>>0;const v=(c>='a'?c.charCodeAt(0)-96:+c)+(z.length%2?h%ord:0),k=(v-1+n*4)%n+1;if(z[z.length-1]!==k&&!(z.length>1&&z[z.length-2]===k))z.push(k)}
 while(z.length<3)z.push((hash(text+z.length)%n)+1);
 const s=z.length>max?Array.from({length:max},(_,i)=>z[Math.round(i*(z.length-1)/(max-1))]):z;
 return s.map(v=>{const i=q.indexOf(v);return[(i%ord)/(ord-1)*2-1,Math.floor(i/ord)/(ord-1)*2-1]})};

/* ---------- Plane geometry ---------- */
const X=p=>p.x??p[0],Y=p=>p.y??p[1],abst=(p,q)=>Math.hypot(X(p)-X(q),Y(p)-Y(q));
/* Delaunay after Bowyer and Watson. Result: triangles [i,j,k] */
const delaunay=P=>{const n=P.length;if(n<3)return[];let x0=1/0,x1=-1/0,y0=1/0,y1=-1/0;for(const p of P){x0=Math.min(x0,X(p));x1=Math.max(x1,X(p));y0=Math.min(y0,Y(p));y1=Math.max(y1,Y(p))}
 const d=Math.max(x1-x0,y1-y0)||1,mx=(x0+x1)/2,my=(y0+y1)/2,V=P.map((p,i)=>[X(p)+d*1e-7*(gitterwert(i,3)-.5),Y(p)+d*1e-7*(gitterwert(i,7)-.5)]);V.push([mx-30*d,my-10*d],[mx,my+30*d],[mx+30*d,my-10*d]);
 const kreis=(a,b,c)=>{const[ax,ay]=V[a],[bx,by]=V[b],[cx,cy]=V[c],D=2*(ax*(by-cy)+bx*(cy-ay)+cx*(ay-by))||1e-12,A=ax*ax+ay*ay,B=bx*bx+by*by,C=cx*cx+cy*cy,ux=(A*(by-cy)+B*(cy-ay)+C*(ay-by))/D,uy=(A*(cx-bx)+B*(ax-cx)+C*(bx-ax))/D;return{a,b,c,ux,uy,r:(ax-ux)**2+(ay-uy)**2}};
 let T=[kreis(n,n+1,n+2)];
 for(let i=0;i<n;i++){const[x,y]=V[i],K=new Map(),bleibt=[];for(const t of T){if((x-t.ux)**2+(y-t.uy)**2<t.r)for(const[u,v]of[[t.a,t.b],[t.b,t.c],[t.c,t.a]]){const k=u<v?u*1e5+v:v*1e5+u;K.has(k)?K.set(k,null):K.set(k,[u,v])}else bleibt.push(t)}
  for(const e of K.values())if(e)bleibt.push(kreis(e[0],e[1],i));T=bleibt}
 return T.filter(t=>t.a<n&&t.b<n&&t.c<n).map(t=>[t.a,t.b,t.c])};
const kantenAus=T=>{const s=new Set(),r=[];for(const t of T)for(const[a,b]of[[0,1],[1,2],[2,0]]){const u=Math.min(t[a],t[b]),v=Math.max(t[a],t[b]),k=u*1e5+v;if(!s.has(k)){s.add(k);r.push([u,v])}}return r};
/* Voronoi cells as polygons, clipped to the frame {x0,y0,x1,y1}. gew: power weights (Laguerre), larger = larger cell.
   nachbar[k] names the point next to edge k→k+1, or −1 at the border. */
const voronoi=(P,B,gew=null)=>P.map((p,i)=>{const px=X(p),py=Y(p);let V=[[B.x0,B.y0,-1],[B.x1,B.y0,-1],[B.x1,B.y1,-1],[B.x0,B.y1,-1]];
 for(let j=0;j<P.length&&V.length;j++){if(j===i)continue;const qx=X(P[j]),qy=Y(P[j]),nx=qx-px,ny=qy-py,L=nx*nx+ny*ny;if(!L)continue;
  const c=(qx*qx+qy*qy-px*px-py*py+(gew?gew[i]-gew[j]:0))/2,f=V.map(v=>v[0]*nx+v[1]*ny-c);if(f.every(w=>w<=0))continue;const N=[];
  for(let k=0;k<V.length;k++){const a=V[k],b=V[(k+1)%V.length],fa=f[k],fb=f[(k+1)%V.length],in1=fa<=0,in2=fb<=0,s=()=>{const t=fa/(fa-fb);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
   if(in1)N.push(a);if(in1&&!in2)N.push([...s(),j]);else if(!in1&&in2)N.push([...s(),a[2]])}
  V=N}
 return{i,poly:V.map(v=>[v[0],v[1]]),nachbar:V.map(v=>v[2])}});
const flaeche=V=>{let s=0;for(let i=0;i<V.length;i++){const a=V[i],b=V[(i+1)%V.length];s+=X(a)*Y(b)-X(b)*Y(a)}return s/2};
const imVieleck=(x,y,V)=>{let r=false;for(let i=0,j=V.length-1;i<V.length;j=i++){const a=V[i],b=V[j];if(Y(a)>y!==Y(b)>y&&x<(X(b)-X(a))*(y-Y(a))/(Y(b)-Y(a))+X(a))r=!r}return r};
const huelle=P=>{const s=P.map(p=>[X(p),Y(p)]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(s.length<3)return s;const k=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=l=>{const r=[];for(const p of l){while(r.length>1&&k(r[r.length-2],r[r.length-1],p)<=0)r.pop();r.push(p)}r.pop();return r};return h(s).concat(h(s.reverse()))};
/* Rounded hull at distance d around a group of points, as a smooth closed line */
const aura=(P,d=14,n=10)=>{const K=[];for(const p of P)for(let i=0;i<n;i++){const a=TAU*i/n;K.push([X(p)+d*Math.cos(a),Y(p)+d*Math.sin(a)])}return huelle(K)};

/* ---------- Graphs and topology ---------- */
const vereinigung=n=>{const p=Array.from({length:n},(_,i)=>i),f=i=>{while(p[i]!==i)i=p[i]=p[p[i]];return i};return{find:f,eins:(a,b)=>{a=f(a);b=f(b);if(a===b)return false;p[b]=a;return true}}};
/* Minimum spanning tree (Prim). d(i,j) distance. Result: [{a,b,d}] ordered by length */
const spannbaum=(n,d)=>{if(n<2)return[];const in_=new Uint8Array(n),D=new Float64Array(n).fill(1/0),V=new Int32Array(n).fill(0),r=[];let k=0;in_[0]=1;
 for(let s=1;s<n;s++){let b=-1;for(let i=0;i<n;i++)if(!in_[i]){const w=d(k,i);if(w<D[i]){D[i]=w;V[i]=k}if(b<0||D[i]<D[b])b=i}in_[b]=1;r.push({a:V[b],b,d:D[b]});k=b}return r.sort((p,q)=>p.d-q.d)};
/* Persistent homology, dimension 0: peaks of a field on a graph. Flooded from the top, each peak appears at its height
   and dies where it merges into a higher one. Persistence = birth − death: small is noise, large is a cluster of its own.
   Result: [{i, geburt, tod, pers, glieder:[…]}] by persistence. The members are the nodes that flowed to the peak before it died. */
const persistenz=(wert,kanten)=>{const n=wert.length,N=Array.from({length:n},()=>[]);for(const[a,b]of kanten){N[a].push(b);N[b].push(a)}
 const o=Array.from({length:n},(_,i)=>i).sort((a,b)=>wert[b]-wert[a]||a-b),u=Array(n).fill(-1),find=i=>{while(u[i]!==i)i=u[i]=u[u[i]];return i},G=new Map(),r=[];
 for(const i of o){let ziel=-1;const W=new Set();for(const j of N[i])if(u[j]>=0)W.add(find(j));const L=[...W].sort((a,b)=>wert[b]-wert[a]||a-b);
  if(!L.length){u[i]=i;G.set(i,[i]);continue}ziel=L[0];u[i]=ziel;G.get(ziel).push(i);
  for(const k of L.slice(1)){const g=G.get(k);r.push({i:k,geburt:wert[k],tod:wert[i],pers:wert[k]-wert[i],glieder:g.slice()});for(const q of g)G.get(ziel).push(q);G.delete(k);u[k]=ziel}}
 for(const[k,g]of G)r.push({i:k,geburt:wert[k],tod:0,pers:wert[k],glieder:g.slice()});return r.sort((a,b)=>b.pers-a.pers)};
/* Clusters from the spanning tree: edges above the threshold are cut (single linkage). schwelle missing: median + 1.5 × interquartile range of the edges. Result: groups with at least min members */
const haeufungen=(n,d,min=3,schwelle=null)=>{const B=spannbaum(n,d),L=B.map(e=>e.d),q=p=>L[Math.min(L.length-1,Math.floor(p*L.length))]||0,s=schwelle??q(.5)+1.5*(q(.75)-q(.25)),U=vereinigung(n);for(const e of B)if(e.d<=s)U.eins(e.a,e.b);
 const G=new Map();for(let i=0;i<n;i++){const k=U.find(i);G.has(k)?G.get(k).push(i):G.set(k,[i])}return{baum:B,schwelle:s,gruppen:[...G.values()].filter(g=>g.length>=min).sort((a,b)=>b.length-a.length)}};
/* Articulation points and bridges (Tarjan): if one goes, the network falls apart */
const gelenke=(n,kanten)=>{const N=Array.from({length:n},()=>[]);kanten.forEach(([a,b],k)=>{N[a].push([b,k]);N[b].push([a,k])});const t=new Int32Array(n),l=new Int32Array(n),G=new Set(),Br=[];let z=0;
 for(let s=0;s<n;s++){if(t[s])continue;t[s]=l[s]=++z;let wk=0;const S=[[s,-1,0]];while(S.length){const f=S[S.length-1],[v,pk]=f;if(f[2]<N[v].length){const[w,k]=N[v][f[2]++];if(k===pk)continue;if(t[w])l[v]=Math.min(l[v],t[w]);else{t[w]=l[w]=++z;if(v===s)wk++;S.push([w,k,0])}}
  else{S.pop();if(S.length){const p=S[S.length-1][0];l[p]=Math.min(l[p],l[v]);if(l[v]>t[p])Br.push(pk);if(p!==s&&l[v]>=t[p])G.add(p)}}}if(wk>1)G.add(s)}return{punkte:[...G],bruecken:Br}};
/* Spectral layout: the smallest eigenvectors of the normalized Laplacian of a graph (power method with deflation).
   Connected nodes end up close together. Result: k vectors of length n, values about −1..1 */
const spektral=(n,kanten,k=2,runden=300)=>{const N=Array.from({length:n},()=>[]);for(const[a,b,g=1]of kanten){N[a].push([b,g]);N[b].push([a,g])}
 const d=N.map(l=>Math.sqrt(l.reduce((s,e)=>s+e[1],0)+1e-3)),B=[],nm=v=>{let s=0;for(const x of v)s+=x*x;s=Math.sqrt(s)||1;return v.map(x=>x/s)};B.push(nm(Array.from(d)));const r=rng(4711),E=[];
 for(let e=0;e<k;e++){let v=nm(Array.from({length:n},()=>r()-.5));for(let z=0;z<runden;z++){const w=new Array(n);for(let i=0;i<n;i++){let s=0;for(const[j,g]of N[i])s+=g*v[j]/(d[i]*d[j]);w[i]=s+v[i]}for(const b of B){let s=0;for(let i=0;i<n;i++)s+=w[i]*b[i];for(let i=0;i<n;i++)w[i]-=s*b[i]}v=nm(w)}B.push(v);
  const u=v.map((x,i)=>x/d[i]),m=Math.max(1e-9,...u.map(Math.abs));E.push(u.map(x=>x/m))}return E};

/* ---------- Fields ---------- */
/* Kernel density on a grid: points {x,y,g}, frame {x0,y0,x1,y1}, bandwidths sx, sy */
const dichte=(P,B,nx,ny,sx,sy=sx)=>{const F=new Float32Array(nx*ny),dx=(B.x1-B.x0)/(nx-1),dy=(B.y1-B.y0)/(ny-1);
 for(const p of P){const g=p.g??1,i0=Math.max(0,Math.floor((p.x-3*sx-B.x0)/dx)),i1=Math.min(nx-1,Math.ceil((p.x+3*sx-B.x0)/dx)),j0=Math.max(0,Math.floor((p.y-3*sy-B.y0)/dy)),j1=Math.min(ny-1,Math.ceil((p.y+3*sy-B.y0)/dy));
  for(let j=j0;j<=j1;j++){const v=(B.y0+j*dy-p.y)/sy;for(let i=i0;i<=i1;i++){const u=(B.x0+i*dx-p.x)/sx;F[j*nx+i]+=g*Math.exp(-.5*(u*u+v*v))}}}return F};
/* Contour lines (marching squares) as segments [x1,y1,x2,y2] in frame coordinates */
const isolinien=(F,nx,ny,B,stufe)=>{const r=[],dx=(B.x1-B.x0)/(nx-1),dy=(B.y1-B.y0)/(ny-1);for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=F[j*nx+i],b=F[j*nx+i+1],c=F[(j+1)*nx+i+1],d=F[(j+1)*nx+i],k=(a>stufe?8:0)|(b>stufe?4:0)|(c>stufe?2:0)|(d>stufe?1:0);if(!k||k===15)continue;
  const x=B.x0+i*dx,y=B.y0+j*dy,o=()=>[x+dx*(stufe-a)/(b-a),y],re=()=>[x+dx,y+dy*(stufe-b)/(c-b)],u=()=>[x+dx*(stufe-d)/(c-d),y+dy],l=()=>[x,y+dy*(stufe-a)/(d-a)],s=(p,q)=>r.push([...p,...q]);
  if(k===1||k===14)s(l(),u());else if(k===2||k===13)s(u(),re());else if(k===3||k===12)s(l(),re());else if(k===4||k===11)s(o(),re());else if(k===6||k===9)s(o(),u());else if(k===7||k===8)s(l(),o());else if(k===5){s(l(),o());s(u(),re())}else{s(l(),u());s(o(),re())}}return r};
/* Potential flow: sources and sinks {x,y,q} (q>0 source). Solution of the Laplace equation in the plane; result velocity [u,v] */
const stroemung=(Q,x,y,kern=60)=>{let u=0,v=0;for(const s of Q){const dx=x-s.x,dy=y-s.y,r=dx*dx+dy*dy+kern;u+=s.q*dx/r;v+=s.q*dy/r}return[u,v]};
const rk4=(f,x,y,h)=>{const n=(a,b)=>{const[u,v]=f(a,b),l=Math.hypot(u,v)||1;return[u/l,v/l]},a=n(x,y),b=n(x+a[0]*h/2,y+a[1]*h/2),c=n(x+b[0]*h/2,y+b[1]*h/2),d=n(x+c[0]*h,y+c[1]*h);return[x+h*(a[0]+2*b[0]+2*c[0]+d[0])/6,y+h*(a[1]+2*b[1]+2*c[1]+d[1])/6]};

/* ---------- Hyperbolic plane (Poincaré disc), points [x,y] with |z|<1 ---------- */
const mal=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],durch=(a,b)=>{const d=b[0]*b[0]+b[1]*b[1]||1e-12;return[(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d]};
/* Shift of the disc that carries the point a to the center (isometry). Inverse: moebius(z,[-a0,-a1]) */
const moebius=(z,a)=>durch([z[0]-a[0],z[1]-a[1]],[1-(a[0]*z[0]+a[1]*z[1]),-(a[0]*z[1]-a[1]*z[0])]);
const hypAbst=(z,w)=>{const m=moebius(z,w);return 2*Math.atanh(Math.min(.999999,Math.hypot(m[0],m[1])))};
const hypRadius=d=>Math.tanh(d/2);
/* Shortest path between two points of the disc as a polyline */
const geodaete=(z,w,n=24)=>{const m=moebius(w,z),r=Math.hypot(m[0],m[1]),d=2*Math.atanh(Math.min(.999999,r)),e=r?[m[0]/r,m[1]/r]:[0,0];return Array.from({length:n+1},(_,i)=>{const t=hypRadius(d*i/n);return moebius([e[0]*t,e[1]*t],[-z[0],-z[1]])})};
/* {p,q} tiling of the hyperbolic plane, (p−2)(q−2)>4: list of geodesic edges [z,w], inner ones first */
const pflasterung=(p=7,q=3,max=500)=>{const s=Math.sin(Math.PI/p),c=Math.cos(Math.PI/q),r=Math.sqrt((c*c-s*s)/(1-s*s))*0+Math.sqrt(Math.cos(Math.PI/p+Math.PI/q)/Math.cos(Math.PI/p-Math.PI/q));
 const ecken=Array.from({length:p},(_,i)=>[r*Math.cos(TAU*i/p+Math.PI/p),r*Math.sin(TAU*i/p+Math.PI/p)]),K=[],sk=new Set(),sz=new Set(),key=z=>Math.round(z[0]*2e3)+','+Math.round(z[1]*2e3);
 /* Reflection in the geodesic through a and b: shift to a, rotation, complex conjugation, back */
 const spiegel=(z,a,b)=>{const m=moebius(b,a),w=2*Math.atan2(m[1],m[0]),t=moebius(z,a),k=mal([t[0],-t[1]],[Math.cos(w),Math.sin(w)]);return moebius(k,[-a[0],-a[1]])};
 const F=[{e:ecken,m:[0,0]}];sz.add(key([0,0]));for(let i=0;i<F.length&&K.length<max;i++){const f=F[i];for(let j=0;j<p;j++){const a=f.e[j],b=f.e[(j+1)%p],k=[key(a),key(b)].sort().join('|');if(!sk.has(k)){sk.add(k);K.push([a,b])}
   const m=spiegel(f.m,a,b);if(m[0]*m[0]+m[1]*m[1]<.985&&!sz.has(key(m))){sz.add(key(m));F.push({e:f.e.map(z=>spiegel(z,a,b)),m})}}}return K};

/* ---------- Fractals ---------- */
/* Smooth escape value of the Julia set for c: 0 = inside, otherwise 0..1 (escaped early = small). Field w×h, half width R */
const julia=(cr,ci,w,h,R=1.6,iter=90,mx=0,my=0)=>{const F=new Float32Array(w*h),s=2*R/Math.min(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){let x=(i-w/2)*s+mx,y=(j-h/2)*s+my,k=0,a=x*x,b=y*y;while(k<iter&&a+b<64){y=2*x*y+ci;x=a-b+cr;a=x*x;b=y*y;k++}F[j*w+i]=k>=iter?0:clamp((k+1-Math.log2(Math.max(1e-9,Math.log2(a+b)/2)))/iter,1e-4,1)}return F};
const mandelbrot=(cx,cy,R,w,h,iter=120)=>{const F=new Float32Array(w*h),s=2*R/Math.min(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const cr=(i-w/2)*s+cx,ci=(j-h/2)*s+cy;let x=0,y=0,k=0,a=0,b=0;while(k<iter&&a+b<64){y=2*x*y+ci;x=a-b+cr;a=x*x;b=y*y;k++}F[j*w+i]=k>=iter?0:clamp((k+1-Math.log2(Math.max(1e-9,Math.log2(a+b)/2)))/iter,1e-4,1)}return F};
/* Edge of the main cardioid: c(w). faktor<1 inside (Julia connected), >1 mostly outside (Julia falls apart into dust) */
const kardioide=(w,faktor=1)=>{const a=[Math.cos(w)/2*faktor,Math.sin(w)/2*faktor],b=mal(a,a);return[a[0]-b[0],a[1]-b[1]]};
/* Fracture line: midpoint displacement between a and b. H near 0 jagged, near 1 smooth; fractal dimension 2−H */
const bruchlinie=(a,b,H=.6,tiefe=5,saat=1,staerke=.22)=>{const r=rng(saat);let L=[[X(a),Y(a)],[X(b),Y(b)]],s=Math.hypot(X(b)-X(a),Y(b)-Y(a))*staerke;for(let t=0;t<tiefe;t++){const N=[L[0]];for(let i=1;i<L.length;i++){const p=L[i-1],q=L[i],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,v=(r()*2-1)*s;N.push([(p[0]+q[0])/2-dy/l*v,(p[1]+q[1])/2+dx/l*v],q)}L=N;s*=Math.pow(2,-H)}return L};
/* Apollonian circle packing in the unit circle (Descartes' theorem, complex): [{x,y,r}] down to radius min */
const apollonius=(min=.02,max=600)=>{const r0=1/(1+2/Math.sqrt(3)),K=[{k:-1,x:0,y:0}],w=1-r0;for(let i=0;i<3;i++)K.push({k:1/r0,x:w*Math.cos(TAU*i/3-Math.PI/2),y:w*Math.sin(TAU*i/3-Math.PI/2)});const A=K.map(c=>({x:c.x,y:c.y,r:Math.abs(1/c.k)})),S=[[0,1,2,3],[0,1,3,2],[0,2,3,1],[1,2,3,0]].map(q=>q.map(i=>K[i]));
 while(S.length&&A.length<max){const[a,b,c,d]=S.shift(),k=2*(a.k+b.k+c.k)-d.k;if(1/k<min||k<=0)continue;const f=p=>(2*(a.k*a[p]+b.k*b[p]+c.k*c[p])-d.k*d[p])/k,n={k,x:f('x'),y:f('y')};A.push({x:n.x,y:n.y,r:1/k});S.push([a,b,n,c],[a,c,n,b],[b,c,n,a])}return A};
/* Lorenz attractor as an orbit [x,y,z] */
const lorenz=(n=2000,dt=.008,s=10,r=28,b=8/3)=>{let x=.1,y=0,z=0;return Array.from({length:n},()=>{const dx=s*(y-x),dy=x*(r-z)-y,dz=x*y-b*z;x+=dx*dt;y+=dy*dt;z+=dz*dt;return[x,y,z]})};
/* Hopf fibration: circle above the point (theta, phi) of the sphere, placed in space stereographically */
const hopf=(theta,phi,n=48)=>Array.from({length:n+1},(_,i)=>{const e=TAU*i/n,a=Math.cos(theta/2)*Math.cos((e+phi)/2),b=Math.cos(theta/2)*Math.sin((e+phi)/2),c=Math.sin(theta/2)*Math.cos((e-phi)/2),d=Math.sin(theta/2)*Math.sin((e-phi)/2),q=1/(1.0001-d);return[a*q,b*q,c*q]});

/* ---------- Platonic solids ---------- */
const koerper=(()=>{const q=PHI,k=1/PHI,alleVor=(...v)=>{let r=[[]];for(const x of v)r=r.flatMap(p=>x?[[...p,x],[...p,-x]]:[[...p,0]]);return r},dreh=l=>l.flatMap(([a,b,c])=>[[a,b,c],[c,a,b],[b,c,a]]);
 const E={tetraeder:[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]],hexaeder:alleVor(1,1,1),oktaeder:dreh(alleVor(1,0,0)),ikosaeder:dreh(alleVor(0,1,q)),dodekaeder:[...alleVor(1,1,1),...dreh(alleVor(0,k,q))]},r={};
 for(const n in E){const V=E[n].map(v=>{const l=Math.hypot(...v);return v.map(x=>x/l)}),d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);let m=9;for(let i=1;i<V.length;i++)m=Math.min(m,d(V[0],V[i]));const K=[];for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++)if(d(V[i],V[j])<m*1.01)K.push([i,j]);r[n]={ecken:V,kanten:K}}return r})();
const drehe=([x,y,z],a,b,c=0)=>{let t=x*Math.cos(a)+z*Math.sin(a);z=-x*Math.sin(a)+z*Math.cos(a);x=t;t=y*Math.cos(b)-z*Math.sin(b);z=y*Math.sin(b)+z*Math.cos(b);y=t;return[x*Math.cos(c)-y*Math.sin(c),x*Math.sin(c)+y*Math.cos(c),z]};
/* Solid as segments on the picture plane: [x1,y1,x2,y2,depth −1..1] */
const koerperLinien=(name,cx,cy,r,a,b,c=0)=>{const K=koerper[name],V=K.ecken.map(v=>{const p=drehe(v,a,b,c),f=1+.22*p[2];return[cx+p[0]*r*f,cy+p[1]*r*f,p[2]]});return K.kanten.map(([i,j])=>[V[i][0],V[i][1],V[j][0],V[j][1],(V[i][2]+V[j][2])/2])};

/* ---------- Statistics ---------- */
/* Wilson interval for a share k of n: an honest range even for small numbers. z=1.28 corresponds to 80% */
const wilson=(k,n,z=1.28)=>{if(!n)return{p:0,u:0,o:1};const p=k/n,q=z*z/n,m=(p+q/2)/(1+q),s=z*Math.sqrt(p*(1-p)/n+q/(4*n))/(1+q);return{p,u:Math.max(0,m-s),o:Math.min(1,m+s)}};
const quantil=(L,p)=>{const s=L.slice().sort((a,b)=>a-b);if(!s.length)return 0;const i=(s.length-1)*p,k=Math.floor(i);return s[k]+(s[Math.min(s.length-1,k+1)]-s[k])*(i-k)};
/* Entropy of a distribution, 0 = everything in one place, 1 = evenly spread */
const entropie=L=>{const s=L.reduce((a,b)=>a+b,0);if(!s||L.length<2)return 0;return-L.reduce((a,v)=>v?a+v/s*Math.log(v/s):a,0)/Math.log(L.length)};
/* Normal distribution (Abramowitz and Stegun 7.1.26) and its inverse (Acklam) */
const normal=x=>{const a=Math.abs(x)/Math.SQRT2,t=1/(1+.3275911*a),e=1-((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-a*a);return x<0?(1-e)/2:(1+e)/2};
const normalInv=p=>{if(p<=0)return-1/0;if(p>=1)return 1/0;const a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239],b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572],c=[-.007784894002430293,-.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783],d=[.007784695709041462,.3224671290700398,2.445134137142996,3.754408661907416];
 const r=q=>(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);if(p<.02425)return r(Math.sqrt(-2*Math.log(p)));if(p>.97575)return-r(Math.sqrt(-2*Math.log(1-p)));
 const q=p-.5,s=q*q;return(((((a[0]*s+a[1])*s+a[2])*s+a[3])*s+a[4])*s+a[5])*q/(((((b[0]*s+b[1])*s+b[2])*s+b[3])*s+b[4])*s+1)};
/* One-factor copula (Vasicek): several things can go wrong, each with its own probability, and they tend to go wrong together (correlation rho).
   Result: the probability that at least one does. rho=0 is the ordinary product of independent chances, rho towards 1 the largest single one. */
const gemeinsam=(L,rho=.5)=>{const l=[];for(const p of L){if(p>=.9999)return 1;if(p>1e-6)l.push(normalInv(p))}if(!l.length)return 0;const a=Math.sqrt(rho),b=Math.sqrt(1-rho);let s=0,g=0;
 for(let z=-5;z<=5.001;z+=.2){const w=Math.exp(-z*z/2);let q=1;for(const x of l){q*=1-normal((x+a*z)/b);if(q<1e-9)break}s+=w*q;g+=w}return clamp(1-s/g)};
/* Cholesky factor of a symmetric positive definite matrix as rows, and the solution of A·x=b with it */
const cholesky=A=>{const n=A.length,L=A.map(()=>new Float64Array(n));for(let i=0;i<n;i++)for(let j=0;j<=i;j++){let s=A[i][j];for(let k=0;k<j;k++)s-=L[i][k]*L[j][k];L[i][j]=i===j?Math.sqrt(Math.max(s,1e-12)):s/L[j][j]}return L};
const loese=(L,b)=>{const n=L.length,x=Float64Array.from(b);for(let i=0;i<n;i++){for(let k=0;k<i;k++)x[i]-=L[i][k]*x[k];x[i]/=L[i][i]}for(let i=n-1;i>=0;i--){for(let k=i+1;k<n;k++)x[i]-=L[k][i]*x[k];x[i]/=L[i][i]}return x};
const sigmoid=x=>1/(1+Math.exp(-x));
/* Bayesian logistic regression: X rows of features, y 0 or 1, w weight per row, m0 and s0 mean and spread of what is assumed before there is data.
   Newton's method finds the most probable weights b, the curvature there (Laplace) tells how sure they are. L is the Cholesky factor of that curvature. */
const logistisch=(X,y,w,m0,s0)=>{const n=m0.length,b=Float64Array.from(m0);let L;
 for(let r=0;r<30;r++){const H=Array.from({length:n},(_,i)=>{const z=new Float64Array(n);z[i]=1/(s0[i]*s0[i]);return z}),g=Float64Array.from(b,(v,i)=>(m0[i]-v)/(s0[i]*s0[i]));
  X.forEach((x,k)=>{let e=0;for(let i=0;i<n;i++)e+=x[i]*b[i];const p=sigmoid(e),q=w[k]*p*(1-p),d=w[k]*(y[k]-p);for(let i=0;i<n;i++){if(!x[i])continue;g[i]+=d*x[i];for(let j=0;j<=i;j++)H[i][j]+=q*x[i]*x[j]}});
  L=cholesky(H);const d=loese(L,g);let m=0;for(let i=0;i<n;i++){const z=clamp(d[i],-2,2);b[i]+=z;m=Math.max(m,Math.abs(z))}if(m<1e-7)break}
 return{b,L}};
/* Probability for the features x with its 80% range. Uncertain weights pull it towards the middle (MacKay). */
const logitWert=({b,L},x)=>{let m=0;for(let i=0;i<b.length;i++)m+=b[i]*x[i];const v=loese(L,x);let s=0;for(let i=0;i<b.length;i++)s+=v[i]*x[i];const d=1.2816*Math.sqrt(s);return{p:sigmoid(m/Math.sqrt(1+Math.PI*s/8)),u:sigmoid(m-d),o:sigmoid(m+d),m}};
return{TAU,PHI,GOLD,QUADRAT,clamp,mix,weich,aus,einaus,hash,rng,halton,streu:gitterwert,rauschen,fbm,grat,phyllotaxis,quasi,superformel,siegel,abst,delaunay,kantenAus,voronoi,flaeche,imVieleck,huelle,aura,
 vereinigung,spannbaum,persistenz,haeufungen,gelenke,spektral,dichte,isolinien,stroemung,rk4,mal,durch,moebius,hypAbst,hypRadius,geodaete,pflasterung,julia,mandelbrot,kardioide,bruchlinie,apollonius,lorenz,hopf,koerper,drehe,koerperLinien,wilson,quantil,entropie,normal,normalInv,gemeinsam,cholesky,loese,sigmoid,logistisch,logitWert};
})();
