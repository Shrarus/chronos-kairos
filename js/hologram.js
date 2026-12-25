'use strict';
/* Hologram: light drawn in space on an ordinary canvas. Knows nothing about the plan, only camera, pens and shapes.
   x points right, y down, z into the depth. The front plane is z=0, there one unit is one pixel at zoom 1.
   Holo.kamera()      {gier, nick, zoom, x, y, z current values, soll the ones it moves to, ox, oy middle on the screen}
     .p(x,y,z)        [screen x, screen y, scale, distance]      .zurueck(sx,sy,z) the point on the plane z under a place on the screen
     .geh(ms)         one step towards soll, true while it still moves
   Holo.stift(g,K)    pens that add their light: strich, ring, bogen, stern, zeichen, siegel, koerper, blitz, punkt
   Holo.STERN         one star polygon per area, so that an area can be told without its color */
const Holo=(()=>{
const{TAU,clamp,mix}=Mathe,RAD=Math.PI/180,WEIT=1500;
function kamera(){const K={gier:0,nick:0,zoom:1,x:0,y:0,z:0,ox:0,oy:0,soll:{gier:0,nick:0,zoom:1,x:0,y:0,z:0},cg:1,sg:0,cn:1,sn:0,
 stell(){K.cg=Math.cos(K.gier);K.sg=Math.sin(K.gier);K.cn=Math.cos(K.nick);K.sn=Math.sin(K.nick)},
 p(x,y,z){const a=x-K.x,b=y-K.y,c=z-K.z,X=a*K.cg+c*K.sg,Z=c*K.cg-a*K.sg,Y=b*K.cn-Z*K.sn,T=b*K.sn+Z*K.cn,s=WEIT/Math.max(90,WEIT+T)*K.zoom;return[K.ox+X*s,K.oy+Y*s,s,T]},
 /* Two linear equations for the two unknown coordinates on the plane */
 zurueck(sx,sy,z=0){const u=(sx-K.ox)/K.zoom/WEIT,v=(sy-K.oy)/K.zoom/WEIT,c=z-K.z,Z0=c*K.cg,T0=Z0*K.cn;
  const a1=K.cg+u*K.sg*K.cn,b1=-u*K.sn,r1=u*(WEIT+T0)-c*K.sg,a2=K.sg*K.sn+v*K.sg*K.cn,b2=K.cn-v*K.sn,r2=v*(WEIT+T0)+Z0*K.sn,d=a1*b2-a2*b1;return Math.abs(d)<.02?null:[K.x+(r1*b2-r2*b1)/d,K.y+(a1*r2-a2*r1)/d]},
 geh(ms,sofort){let an=false;const f=sofort?1:1-Math.exp(-ms/150);for(const k of['gier','nick','zoom','x','y','z']){const d=K.soll[k]-K[k],e=k==='gier'||k==='nick'?.0006:k==='zoom'?.0008:.12;if(Math.abs(d)<e)K[k]=K.soll[k];else{K[k]+=d*f;an=true}}K.stell();return an&&!sofort}};K.stell();return K}

/* ==================== Shapes ==================== */
const EINS=Array.from({length:97},(_,i)=>[Math.cos(TAU*i/96),Math.sin(TAU*i/96)]);
/* Star polygons {corners, step}. If both have a common divisor, several figures lie on top of each other. */
const STERN=[[6,2],[3,1],[8,3],[4,1],[5,2],[7,3],[9,2],[10,3],[7,2],[12,5],[9,4],[11,4]],sterne=new Map();
const ggt=(a,b)=>b?ggt(b,a%b):a;
function stern(n,k){const s=n+'/'+k;if(!sterne.has(s)){const g=ggt(n,k),L=[];for(let j=0;j<g;j++){const l=[];for(let i=0;i<=n/g;i++){const w=-Math.PI/2+TAU*((j+i*k)%n)/n;l.push([Math.cos(w),Math.sin(w)])}L.push(l)}sterne.set(s,L)}return sterne.get(s)}
const bilder=new Map(),bild=d=>{if(!bilder.has(d))bilder.set(d,Zeichen.striche(d).map(l=>l.map(([x,y])=>[x/10,y/10])));return bilder.get(d)};
/* Icosahedron: twelve corners, thirty edges */
const IKO=(()=>{const f=(1+Math.sqrt(5))/2,l=Math.hypot(1,f),e=[];for(const a of[-1,1])for(const b of[-f,f])e.push([0,a/l,b/l],[a/l,b/l,0],[b/l,0,a/l]);const k=[];for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)if(Math.hypot(e[i][0]-e[j][0],e[i][1]-e[j][1],e[i][2]-e[j][2])<1.06)k.push([i,j]);return{e,k}})();

/* ==================== Pens ====================
   Every stroke is drawn up to three times, wide and weak below, thin and strong on top. In the mode "lighter" that looks like light and needs no blur.
   schein: color of the glow below strokes in the color kern, so that white lines burn in the color of the look.
   sparsam: 0 to 3, for slow devices: without the wide glow, then only thick strokes glow, then none. */
function stift(g,K){
 const zieh=(farbe,a,w,glut)=>{if(glut&&S.sparsam<3){g.strokeStyle=farbe===S.kern?S.schein:farbe;if(glut>=1&&!S.sparsam){g.globalAlpha=Math.min(1,a*.1*glut);g.lineWidth=w*3+8;g.stroke()}if(S.sparsam<2||w>1.25){g.globalAlpha=Math.min(1,a*(S.sparsam?.34:.26)*glut);g.lineWidth=w*1.9+2.2;g.stroke()}}g.strokeStyle=farbe;g.globalAlpha=Math.min(1,a);g.lineWidth=w;g.stroke()};
 const weg=(L,zu)=>{for(let i=0;i<L.length;i++){const q=K.p(L[i][0],L[i][1],L[i][2]);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}if(zu)g.closePath()};
 const S={g,K,kern:'',schein:'',sparsam:0,
  /* Polyline through space */
  strich(L,farbe,a=1,w=1.2,glut=1,strichel){if(a<.012)return;g.beginPath();weg(L);if(strichel)g.setLineDash(strichel);zieh(farbe,a,w,glut);if(strichel)g.setLineDash([])},
  /* Many polylines in one stroke */
  viele(LL,farbe,a=1,w=1.2,glut=1){if(a<.012||!LL.length)return;g.beginPath();for(const L of LL)weg(L);zieh(farbe,a,w,glut)},
  /* Part of a circle parallel to the front plane, from 0 to 1 clockwise from the top */
  bogen(x,y,z,r,von,bis,farbe,a=1,w=1.2,glut=1,strichel){if(a<.012||r<=0||bis<=von)return;const n=Math.max(3,Math.ceil((bis-von)*(r>120?96:r>30?56:28)));g.beginPath();for(let i=0;i<=n;i++){const t=TAU*(von+(bis-von)*i/n)-Math.PI/2,q=K.p(x+r*Math.cos(t),y+r*Math.sin(t),z);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}if(strichel)g.setLineDash(strichel);zieh(farbe,a,w,glut);if(strichel)g.setLineDash([])},
  ring(x,y,z,r,farbe,a=1,w=1.2,glut=1,strichel){S.bogen(x,y,z,r,0,1,farbe,a,w,glut,strichel)},
  /* Circle lying flat, parallel to the floor */
  teller(x,y,z,r,farbe,a=1,w=1.2,glut=1){if(a<.012)return;g.beginPath();for(let i=0;i<=96;i+=2){const q=K.p(x+r*EINS[i][0],y,z+r*EINS[i][1]);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}zieh(farbe,a,w,glut)},
  stern(x,y,z,r,[n,k],dreh,farbe,a=1,w=1.2,glut=1){if(a<.012)return;const c=Math.cos(dreh)*r,s=Math.sin(dreh)*r;g.beginPath();for(const l of stern(n,k))l.forEach(([u,v],i)=>{const q=K.p(x+u*c-v*s,y+u*s+v*c,z);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});zieh(farbe,a,w,glut)},
  /* An alchemical sign. flach: lies in a plane of the board and turns with it (dreh in radians), otherwise it always faces you. */
  zeichen(d,x,y,z,r,farbe,a=1,w=1.4,glut=1,flach=false,dreh=0){if(a<.012)return;const c=Math.cos(dreh)*r,s=Math.sin(dreh)*r,m=flach?null:K.p(x,y,z),k=m?m[2]:1;g.beginPath();g.lineCap='round';
   for(const l of bild(d)){l.forEach(([u,v],i)=>{const X=u*c-v*s,Y=u*s+v*c,q=m?[m[0]+X*k,m[1]+Y*k]:K.p(x+X,y+Y,z);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});if(l.length===1){const[u,v]=l[0],q=m?[m[0]+(u*c-v*s)*k,m[1]+(u*s+v*c)*k]:K.p(x+u*c-v*s,y+u*s+v*c,z);g.moveTo(q[0],q[1]);g.lineTo(q[0]+.01,q[1])}}
   zieh(farbe,a,w,glut);g.lineCap='butt'},
  /* The seal of a name: a path over a magic square, circle at the start, bar at the end. t up to where it is drawn. */
  siegel(L,x,y,z,r,farbe,a=1,w=1.6,glut=1,t=1){if(a<.012)return;const n=L.length,f=t*(n-1);g.beginPath();g.lineJoin='round';for(let i=0;i<n;i++){let[u,v]=L[i];if(i>f){const[p,q]=L[i-1],k=f-i+1;if(k<=0)break;u=mix(p,u,k);v=mix(q,v,k)}const q=K.p(x+u*r,y+v*r,z);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}
   zieh(farbe,a,w,glut);S.ring(x+L[0][0]*r,y+L[0][1]*r,z,r*.13,farbe,a,w,0);if(t>=1){const[u,v]=L[n-1],[p,q]=L[n-2],l=Math.hypot(u-p,v-q)||1,nx=-(v-q)/l*.16,ny=(u-p)/l*.16;S.strich([[x+(u+nx)*r,y+(v+ny)*r,z],[x+(u-nx)*r,y+(v-ny)*r,z]],farbe,a,w,0)}g.lineJoin='miter'},
  /* Wireframe body that turns. teil: share of its edges that hold, the others flicker away */
  koerper(x,y,z,r,t,teil,farbe,kaputt,a=1,w=1.3){const c=Math.cos(t),s=Math.sin(t),c2=Math.cos(t*.61+.4),s2=Math.sin(t*.61+.4),E=IKO.e.map(([u,v,q])=>{const X=u*c+q*s,Z=q*c-u*s,Y=v*c2-Z*s2;return[x+X*r,y+Y*r,z+(v*s2+Z*c2)*r]}),n=Math.round(IKO.k.length*teil),ganz=[],aus=[];
   IKO.k.forEach(([i,j],k)=>{if((k*13)%30<n)ganz.push([E[i],E[j]]);else{const m=q=>E[i].map((v,d)=>mix(v,E[j][d],q));aus.push([E[i],m(.3)],[m(.72),E[j]])}});S.viele(ganz,farbe,a,w,1.2);S.viele(aus,kaputt,a*.8,w,.8);for(const e of E)S.punkt(e[0],e[1],e[2],1.7,farbe,a)},
  /* Electric arc between two points in space: halved again and again and bent every time */
  blitz(a,b,saat,farbe,al=1,w=1.3,wild=.16){const r=Mathe.rng(saat);let L=[a,b];const l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);let v=l*wild;for(let k=0;k<5;k++){const n=[L[0]];for(let i=1;i<L.length;i++){const p=L[i-1],q=L[i];n.push([(p[0]+q[0])/2+(r()-.5)*v,(p[1]+q[1])/2+(r()-.5)*v,(p[2]+q[2])/2+(r()-.5)*v],q)}L=n;v*=.52}S.strich(L,farbe,al,w,1.5);return L[L.length>>1]},
  punkt(x,y,z,r,farbe,a=1){if(a<.012)return;const q=K.p(x,y,z),s=Math.max(.6,r*q[2]);g.fillStyle=farbe===S.kern?S.schein:farbe;g.globalAlpha=Math.min(1,a*.24);g.beginPath();g.arc(q[0],q[1],s*2.6,0,TAU);g.fill();g.fillStyle=farbe;g.globalAlpha=Math.min(1,a);g.beginPath();g.arc(q[0],q[1],s,0,TAU);g.fill()},
  /* Small shape that always faces you, with n corners. voll: filled */
  marke(x,y,z,r,n,dreh,farbe,a=1,w=1.2,voll=0){if(a<.012)return;const q=K.p(x,y,z),s=Math.max(1.2,r*q[2]);g.beginPath();for(let i=0;i<=n;i++){const t=dreh+TAU*i/n;i?g.lineTo(q[0]+s*Math.cos(t),q[1]+s*Math.sin(t)):g.moveTo(q[0]+s*Math.cos(t),q[1]+s*Math.sin(t))}if(voll){g.fillStyle=farbe;g.globalAlpha=a*voll;g.fill()}zieh(farbe,a,w,.7)},
  /* Filled area through points in space, very faint */
  flaeche(L,farbe,a){if(a<.004)return;g.beginPath();weg(L,true);g.fillStyle=farbe;g.globalAlpha=a;g.fill()}};
 return S}
/* Number as rods, the way the Maya wrote it: a dot is one, a bar is five, from the bottom up. Returns [[x,y] dots, [x1,x2,y] bars] around 0, one unit is the distance of two dots. */
function maya(n){const p=[],b=[],r=n%5,f=Math.floor(n/5)%4;for(let i=0;i<f;i++)b.push([-1.6,1.6,-i*.95]);for(let i=0;i<r;i++)p.push([(i-(r-1)/2)*1,-f*.95]);return{p,b,h:(f+(r?1:0)-1)*.95}}
return{kamera,stift,STERN,maya,RAD,WEIT}})();
