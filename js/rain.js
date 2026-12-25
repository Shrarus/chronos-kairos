'use strict';
/* The arcane rain: single alchemical signs that fall behind the pages in the look of the same name. js/look.js starts it and calls male(t) for every frame.
   Signs        Each one falls alone (js/signs.js, origins in docs/signs.md): own size, depth and speed. Gravity against quadratic drag gives the terminal speed, the wind is the curl of a noise
                potential and so free of divergence. Veils of fractional noise decide where signs appear and how bright they are.
   Structures   The upper edges, headings and circles that the page really shows, on the battlefield also the ridge of the terrain (Karte.gipfel), in the ultra arcane rain the upper edge of its buildings (Ultra.rand). A sign of the front layers that meets one breaks into
                the pieces of its own strokes. Restitution e, friction mu and what the pieces look like depend on the kind of structure, the calculation is always the same.
   Highlight    What the person points at, has focused, selected or opened. Over it signs break into pixels, and enough pixels form a tarot card (js/tarot.js) in a free place beside it.
   Which card   lage() measures the state of the highlighted part of the plan, wahl() takes the nearest profile. The same state gives the same card.
   Transport    Every pixel is assigned to one point of the card so that the sum of the squared distances gets as small as possible (optimal transport, see transport()).
   Regen.bau()      new size or new look: stock of signs, first picture        Regen.male(t)   one frame, t in seconds        Regen.takt()   how many ms the next frame may wait
   Regen.lage(th), Regen.wahl(f)   state of a part of the plan and the card for it: {n number, um turned, s how well it fits}        Regen.zeig(n,um,e)   a card beside the element e at once, for tests */
const Regen=(()=>{
const M=Mathe,TAU=M.TAU,{clamp,mix,weich}=M,$=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>e.querySelectorAll(s);
const rain=$('#rain'),g=rain.getContext('2d'),NZ=Zeichen.LISTE.length,jetzt=()=>performance.now()*.001;
const an=()=>document.documentElement.dataset.mv==='an'&&!Look.spar;
let r=M.rng(1909),B=0,H=0,D=1,TON=[],zeit=0,letzt=null,bild=0,dauer=0;

/* ==================== Signs ====================
   Far, middle, near: size in px, terminal speed in px/s, tone, strength, how many per million px, how strongly the wind takes them, whether they meet structures */
const SCHICHT=[{von:12,bis:17,v:17,ton:4,a:.8,n:58,w:.5},{von:20,bis:29,v:31,ton:1,a:.85,n:32,w:.8,trifft:1},{von:35,bis:52,v:56,ton:1,a:1,n:14,w:1.15,trifft:1}],SP=24;
let A=[],S=[];
const hexZ=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),misch=(a,b,t)=>{const p=hexZ(a),q=hexZ(b);return'#'+p.map((v,i)=>Math.round(v+(q[i]-v)*t).toString(16).padStart(2,'0')).join('')};
function toene(){const F=Look.f;TON=[F.hell,misch(F.hell,F.a,.5),F.a,misch(F.a,F.regen,.75),misch(F.regen,F.kante,.5),F.kante,misch(F.kante,F.dunkel,.4)]}
/* Stock: every sign once per layer as fine lines with dots of light on them */
function vorrat(){toene();A=SCHICHT.map((l,li)=>{const s=Math.ceil((l.bis+12)*D),c=document.createElement('canvas');c.width=s*SP;c.height=s*Math.ceil(NZ/SP);const q=c.getContext('2d'),h=l.bis*D/20;q.lineCap=q.lineJoin='round';
  for(let k=0;k<NZ;k++){const cx=(k%SP+.5)*s,cy=((k/SP|0)+.5)*s,d=Zeichen.LISTE[k].d;q.shadowColor=Look.f.regen;q.shadowBlur=[0,2,5][li]*D;q.strokeStyle=TON[l.ton+(li?1:0)];q.globalAlpha=[.8,.8,.85][li];q.lineWidth=[.85,.95,1.15][li]*D;q.beginPath();
   for(const L of Zeichen.striche(d)){L.forEach(([x,y],i)=>i?q.lineTo(cx+x*h,cy+y*h):q.moveTo(cx+x*h,cy+y*h));if(L.length<2)q.lineTo(cx+L[0][0]*h+.01,cy+L[0][1]*h)}q.stroke();
   if(li){q.globalAlpha=1;q.shadowBlur=[0,1,3][li]*D;q.fillStyle=TON[l.ton-1];q.beginPath();for(const[x,y,g]of Zeichen.punkte(d,[0,2.1,1.5][li])){const X=cx+x*10*h,Y=cy+y*10*h,R=[0,.75,1][li]*D*(g>1?1.5:1);q.moveTo(X+R,Y);q.arc(X,Y,R,0,TAU)}q.fill()}}
  return{c,s}})}
/* Density at a place, 0 to 1: the veils drift slowly down */
const schleier=(x,y,l)=>clamp((M.fbm(x*.0021+l*9,y*.0014-zeit*.02,3,.55)+.34)*1.75);
/* A new sign: the densest of a few places that keeps its distance from the others of its layer. frei: anywhere on the page instead of above it */
function neu(z,frei){const l=z.l,L=SCHICHT[l];let best=-1;z.s=mix(L.von,L.bis,r()**1.4);z.k=r()*NZ|0;z.vt=L.v*(.78+.44*r())*(.7+.3*z.s/L.bis);z.id=r();z.a=0;z.hell=0;z.br=1;z.ph=r()*TAU;
 for(let i=0;i<7;i++){const x=r()*B,y=frei?r()*H*1.05-H*.05:-z.s-r()*H*.35;let d=9;for(const o of S)if(o!==z&&o.l===l)d=Math.min(d,Math.hypot(o.x-x,(o.y-y)*.6)/z.s);const w=schleier(x,Math.max(0,y),l)*(d<3?.05+d*.05:1)+r()*.12;if(w>best){best=w;z.x=x;z.y=y}}
 z.vx=0;z.vy=z.vt;z.w=(r()-.5)*.7;z.dw=0;return z}
const wieviele=l=>Math.round(clamp(B*H/1e6,.5,3)*l.n);

/* ==================== Wind ====================
   One scalar potential on a coarse grid, inside a cell bilinear. The velocity (∂ψ/∂y, −∂ψ/∂x) of it has no divergence, so the wind never piles signs up. */
const ZELLE=96;let PSI=null,pw=0;const W2=[0,0];
function potential(){pw=Math.ceil(B/ZELLE)+3;const h=Math.ceil(H/ZELLE)+3;if(!PSI||PSI.length!==pw*h)PSI=new Float32Array(pw*h);const t=zeit*.045;for(let j=0;j<h;j++)for(let i=0;i<pw;i++)PSI[j*pw+i]=(M.fbm(i*.42+t,j*.42,2,.6)+M.fbm(i*.42+31,j*.42-t*.8,2,.6))*1500}
function wind(x,y){const u=clamp(x/ZELLE+1,0,pw-1.001),v=clamp(y/ZELLE+1,0,PSI.length/pw-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*pw+i,p=PSI[k],q=PSI[k+1],s=PSI[k+pw],t=PSI[k+pw+1];W2[0]=((s-p)*(1-a)+(t-q)*a)/ZELLE;W2[1]=-((q-p)*(1-b)+(t-s)*b)/ZELLE;return W2}

/* ==================== Structures ====================
   ST {x0,x1,y} edges from left to right, {cx,cy,r} circles, {rand,x0,y0} the ridge. art decides how a sign breaks there, p how often one of them is in the depth of this structure. */
const ART={kante:{e:.42,mu:.2,teil:4.2,hoch:138,spin:9},rund:{e:.04,mu:.02,teil:3.4,hoch:34,spin:4},text:{e:.3,mu:.4,teil:0,hoch:88,spin:0},grat:{e:.22,mu:.32,teil:3.2,hoch:100,spin:7}};
let ST=[],mess=null,gemessen='',scroll0=0,wannM=-9;
const deck=c=>{const m=c.match(/[\d.]+/g);return!m||c==='transparent'?0:m.length>3&&!/^color/.test(c)?+m[3]:/\//.test(c)?+m[m.length-1]:1};
const NICHT=new Set(['CANVAS','svg','SCRIPT','STYLE','LINK','OPTION','I']);
/* Looks at what the page paints, a few elements per frame: whatever has a border at the top or a ground of its own carries an edge */
function*messen(){const N=[],oben=[...$$('dialog[open]')].pop(),da=[[oben||document.body,!!oben]];let n=0;
 while(da.length&&n<1100){const[e,fest0]=da.pop();if(++n%24===0)yield;if(NICHT.has(e.tagName)||e.hidden||e.id==='scan'||e.id==='tip'||e.id==='toast')continue;const b=e.getBoundingClientRect(),c=getComputedStyle(e);if(c.display==='none'||c.visibility==='hidden')continue;
  const fest=fest0||c.position==='fixed'||c.position==='sticky';if(b.width&&(b.bottom<0||b.top>H||b.right<0||b.left>B)&&c.position!=='static')continue;if(b.width&&b.top>H)continue;
  for(let k=e.lastElementChild;k;k=k.previousElementSibling)da.push([k,fest]);
  if(b.width<22||b.top<10||b.top>H-4||b.height<3)continue;const bg=deck(c.backgroundColor),rand=parseFloat(c.borderTopWidth)>0&&c.borderTopStyle!=='none'?deck(c.borderTopColor):0;
  if(parseFloat(c.borderTopLeftRadius)>=b.width*.45&&Math.abs(b.width-b.height)<5&&(bg>.3||rand>.2)){N.push({cx:b.x+b.width/2,cy:b.y+b.height/2,r:b.width/2,art:'rund',p:.7,fest});continue}
  if(/^H[1-4]$/.test(e.tagName)){const q=document.createRange();q.selectNodeContents(e);const t=q.getBoundingClientRect();if(t.width>8)N.push({x0:t.left,x1:t.right,y:t.top+t.height*.16,art:'text',p:.6,fest});continue}
  if((rand>.12||bg>.35)&&b.width>=30&&b.width<B*.98){const y=b.top;if(!N.some(s=>s.y!==undefined&&Math.abs(s.y-y)<4&&s.x0<=b.left+4&&s.x1>=b.right-4))N.push({x0:b.left,x1:b.right,y,art:'kante',p:b.width>150&&b.height>66?.75:b.height>30&&b.width<240?.55:.3,fest})}}
 if(document.body.classList.contains('atWar')&&!oben){const o=$('#orbit')?.getBoundingClientRect(),t=$('#topo')?.getBoundingClientRect();
  if(o?.width>130)N.push({cx:o.x+o.width/2,cy:o.y+o.height/2,r:Math.min(o.height*.482,o.width*.474),art:'rund',p:.9,fest:false});
  if(typeof Karte!=='undefined'&&t?.width&&!Linsen.offen){for(const m of $$('#male .mal')){const b=m.getBoundingClientRect();if(b.width>20)N.push({cx:b.x+b.width/2,cy:b.y+Math.min(b.width,b.height)/2,r:Math.min(b.width,b.height)*.4,art:'rund',p:.85,fest:false})}
   const q=Karte.gipfel?.();if(q?.rand)N.push({rand:q.rand,s:q.s||2,x0:t.left,x1:t.right,y0:t.top,h:t.height,art:'grat',p:.62,fest:false})}}
 /* The buildings of the ultra arcane rain: signs break on their upper edge */if(Look.ultra&&!oben&&typeof Ultra!=='undefined'&&Ultra.rand)N.push({rand:Ultra.rand,s:8,x0:0,x1:B,y0:0,h:H,art:'grat',p:.34,fest:true});
 ST=N}
/* A new look at the page only when something it depends on has changed, and then not more often than about twice a second */
function gelten(){const y=scrollY,dy=scroll0-y;if(dy){scroll0=y;for(const s of ST)if(!s.fest){if(s.y!==undefined)s.y+=dy;if(s.cy!==undefined)s.cy+=dy;if(s.y0!==undefined)s.y0+=dy}for(let i=0;i<T.n;i++)if(T.o[i]&&!T.o[i].fest)T.y[i]+=dy;for(const e of E)if(!e.fest)e.y+=dy}
 if(mess){const a=performance.now();do if(mess.next().done){mess=null;break}while(performance.now()-a<1);return}
 if(zeit-wannM<.6)return;wannM=zeit;const k=merkmal();if(k!==gemessen){gemessen=k;mess=messen()}}
/* Height and slope of the ridge at x, in px of the page */
const grat=(s,x)=>{const i=clamp((x-s.x0)/s.s|0,1,s.rand.length-2),y=s.rand[i];return y>=0&&y<s.h?s.y0+y:1e9};
const neigung=(s,x)=>clamp((grat(s,x+7)-grat(s,x-7))/14,-1.6,1.6);

/* ==================== Splinters ====================
   One table for everything that flies: pieces of strokes, drops and loose pixels */
const T={n:0,MAX:1100,o:[]};for(const k of['x','y','vx','vy','w','dw','l','a','d','t','b','q'])T[k]=new Float32Array(T.MAX);
let E=[];/* places of impact {x,y,a,n} */
const FELD=['x','y','vx','vy','w','dw','l','a','d','t','b','q'];
function weg(i){const j=--T.n;for(const k of FELD)T[k][i]=T[k][j];T.o[i]=T.o[j];T.o[j]=null}
function dazu(x,y,vx,vy,w,dw,l,d,t,q,o){if(T.n>=T.MAX)weg(r()*T.n|0);const i=T.n++;T.x[i]=x;T.y[i]=y;T.vx[i]=vx;T.vy[i]=vy;T.w[i]=w;T.dw[i]=dw;T.l[i]=l;T.a[i]=0;T.d[i]=d;T.t[i]=t;T.b[i]=0;T.q[i]=q;T.o[i]=o}
/* The strokes of a sign cut into pieces of about the given length: [middle x, y, half length, angle] in the field −10..10 */
const Stk=new Map();function stuecke(k,teil){const key=k+'/'+teil;let l=Stk.get(key);if(l)return l;l=[];if(!teil)for(const[x,y]of Zeichen.punkte(Zeichen.LISTE[k].d,2.6))l.push([x*10,y*10,0,0]);
 else for(const L of Zeichen.striche(Zeichen.LISTE[k].d)){if(L.length<2){l.push([L[0][0],L[0][1],0,0]);continue}for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,d]=L[i],q=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(q/teil));for(let j=0;j<n;j++){const u=(j+.5)/n;l.push([a+(c-a)*u,b+(d-b)*u,q/n/2,Math.atan2(d-b,c-a)])}}}
 if(l.length>34)l=l.filter((_,i)=>i%Math.ceil(l.length/34)===0||l.length<=34);Stk.set(key,l);return l}
/* A sign breaks at the point (x,y) of a structure with the normal (nx,ny). Each piece keeps the velocity it had as part of the falling, turning sign; the normal part is thrown back with e,
   the tangential part loses mu, friction turns into spin, and the tension of the strokes throws the pieces apart. */
function zerschelle(z,s,x,y,nx,ny){const m=ART[s.art],co=Math.cos(z.w),si=Math.sin(z.w),h=z.s/20,ton=SCHICHT[z.l].ton,tx=-ny,ty=nx;
 for(const[a,b,l,w]of stuecke(z.k,m.teil)){const rx=(a*co-b*si)*h,ry=(a*si+b*co)*h,vx=z.vx-z.dw*ry,vy=z.vy+z.dw*rx,vn=vx*nx+vy*ny,vt=(vx*tx+vy*ty)*(1-m.mu),q=m.hoch*(.25+.75*r())*(z.l>1?1:.75),seit=(rx*tx+ry*ty)/(z.s*.5)*m.hoch*.55+(r()-.5)*m.hoch*.35,N=-m.e*Math.min(0,vn)+q;
  let X=z.x+rx,Y=z.y+ry;const tief=(X-x)*nx+(Y-y)*ny;if(tief<1){X+=nx*(1-tief);Y+=ny*(1-tief)}
  dazu(X,Y,nx*N+tx*(vt+seit),ny*N+ty*(vt+seit),w+z.w,(r()-.5)*m.spin+vt*.04,l*h,(s.art==='rund'?1.9:1.25)+r()*1.1,ton,s.art==='text'?1:0,s)}
 E.push({x,y,a:0,nx,ny,k:z.s/40,fest:s.fest});if(E.length>40)E.shift()}
/* Over a highlighted zone a sign falls apart into squares instead */
function verpixle(z){const co=Math.cos(z.w),si=Math.sin(z.w),h=z.s/2,P=Zeichen.punkte(Zeichen.LISTE[z.k].d,z.l>1?1.5:2.4);for(const[a,b]of P){const rx=(a*co-b*si)*h,ry=(a*si+b*co)*h;dazu(z.x+rx,z.y+ry,z.vx*.4+rx*.9+(r()-.5)*16,z.vy*.35+ry*.5-r()*14,0,0,0,1.2+r()*1.3,SCHICHT[z.l].ton,2,null)}}

/* ==================== One step ==================== */
let Zn=null;/* the highlighted zone {x0,y0,x1,y1} */
/* First the signs, then everything that flies */
function falle(dt){if(bild%6===0||!PSI)potential();
 for(let i=0;i<S.length;i++){const z=S[i],L=SCHICHT[z.l],w=wind(z.x,z.y),u=w[0]*L.w,v=w[1]*L.w*.5,vt=z.vt*z.br,G=vt/.35,rx=z.vx-u,ry=z.vy-v,k=G/(vt*vt),m=Math.hypot(rx,ry);
  z.vx-=k*m*rx*dt;z.vy+=(G-k*m*ry)*dt;z.x+=z.vx*dt;const y0=z.y;z.y+=z.vy*dt;z.dw+=(-z.w*1.5-z.dw*.9+z.vx*.045+Math.sin(zeit*.7+z.ph)*.22)*dt;z.w+=z.dw*dt;z.a=Math.min(1,z.a+dt*(z.ruf?4:.8));
  if((i+bild)%5===0&&!z.ruf){z.dicht=schleier(z.x,z.y,z.l);z.br=1;for(const o of S)if(o!==z&&o.l===z.l){const dy=o.y-z.y;if(dy>0&&dy<(o.s+z.s)*1.25&&Math.abs(o.x-z.x)<(o.s+z.s)*.55){z.br=.55;break}}}
  if(z.y>H+z.s||z.x<-90||z.x>B+90){neu(z,r()<.3);continue}
  if(!L.trifft||z.a<.5&&!z.ruf)continue;const un=z.s*.42,ya=y0+un,yb=z.y+un;
  if(z.ruf){if(yb>Ka.my+3){sammle(z);neu(z,r()<.5)}continue}
  if(Zn&&z.x>Zn.x0-4&&z.x<Zn.x1+4&&ya<=Zn.y0+3&&yb>Zn.y0+3&&z.y>0){verpixle(z);neu(z,r()<.5);continue}
  for(let j=0;j<ST.length;j++){const s=ST[j];if((z.id*997+j*.618034)%1>s.p)continue;let nx=0,ny=-1,py=s.y;
   if(s.y!==undefined){if(ya>s.y||yb<=s.y||z.x<s.x0||z.x>s.x1)continue}
   else if(s.r){const dx=z.x-s.cx,dy=z.y-s.cy,d=Math.hypot(dx,dy);if(d>s.r+un||dy>0||d<s.r-un)continue;nx=dx/d;ny=dy/d;py=s.cy+ny*s.r}
   else{if(z.x<s.x0+8||z.x>s.x1-8)continue;py=grat(s,z.x);if(ya>py||yb<=py)continue;const q=neigung(s,z.x),l=Math.hypot(1,q);nx=q/l;ny=-1/l}
   zerschelle(z,s,s.r?s.cx+nx*s.r:z.x,py,nx,ny);neu(z,r()<.45);break}}
}
function fliege(dt){
 for(let i=T.n-1;i>=0;i--){T.a[i]+=dt;if(T.a[i]>=T.d[i]){weg(i);continue}const s=T.o[i],px=T.q[i]===2,w=wind(T.x[i],T.y[i]),z=px?1.6:.7;T.vx[i]-=(T.vx[i]-w[0]*(px?1.6:.6))*z*dt;T.vy[i]+=(px?66:235)*dt-T.vy[i]*z*dt;const y0=T.y[i];let x=T.x[i]+T.vx[i]*dt,y=y0+T.vy[i]*dt;T.w[i]+=T.dw[i]*dt;
  if(s){const m=ART[s.art];if(s.y!==undefined){if(y0<=s.y&&y>s.y-1&&x>s.x0&&x<s.x1){y=s.y-1;const v=T.vy[i];T.vy[i]=v>26&&T.b[i]<2?-v*m.e:0;T.vx[i]*=1-m.mu;T.dw[i]=T.vy[i]?T.dw[i]*.6+T.vx[i]*.05:T.dw[i]*.5;if(!T.vy[i])T.w[i]-=Math.sin(2*T.w[i])*.25;T.b[i]++}}
   else if(s.r){const dx=x-s.cx,dy=y-s.cy,d=Math.hypot(dx,dy);if(d<s.r+1){const nx=dx/d,ny=dy/d,v=T.vx[i]*nx+T.vy[i]*ny;x=s.cx+nx*(s.r+1);y=s.cy+ny*(s.r+1);if(v<0){T.vx[i]-=v*(1+m.e)*nx;T.vy[i]-=v*(1+m.e)*ny}T.w[i]=Math.atan2(nx,-ny);T.dw[i]=0}}
   else{const h=grat(s,x);if(y>h-1&&y0<h+14){const q=neigung(s,x),l=Math.hypot(1,q),nx=q/l,ny=-1/l,v=T.vx[i]*nx+T.vy[i]*ny;y=h-1;if(v<0){const e=T.b[i]<2?m.e:0;T.vx[i]-=v*(1+e)*nx;T.vy[i]-=v*(1+e)*ny;T.vx[i]*=1-m.mu*.4}T.b[i]++}}}
  T.x[i]=x;T.y[i]=y}
 for(let i=E.length-1;i>=0;i--)if((E[i].a+=dt)>.6)E.splice(i,1)}
function zeichne(){g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,rain.width,rain.height);
 for(const z of S){const L=SCHICHT[z.l],a=A[z.l],n=z.s/L.bis*a.s/2,co=Math.cos(z.w),si=Math.sin(z.w);const al=L.a*weich(z.a)*clamp((z.l?.34:.2)+.95*(z.dicht??.6));if(al<.03)continue;g.globalAlpha=al;g.setTransform(co,si,-si,co,z.x*D,z.y*D);g.drawImage(a.c,z.k%SP*a.s,(z.k/SP|0)*a.s,a.s,a.s,-n,-n,2*n,2*n)}
 g.setTransform(D,0,0,D,0,0);g.lineCap='round';
 /* Splinters in five steps from bright to gone, each step one path */
 if(T.n)for(let k=0;k<5;k++){let q=0;g.globalAlpha=[1,.82,.6,.4,.2][k];g.strokeStyle=g.fillStyle=TON[k];g.lineWidth=1.6-k*.14;g.beginPath();
  for(let i=0;i<T.n;i++){const u=T.a[i]/T.d[i],s=Math.min(4,(u*4.2+T.t[i]*.28)|0);if(s!==k||T.q[i]===2)continue;q++;const l=Math.max(.05,T.l[i]*(1-.35*u)),c=Math.cos(T.w[i])*l,e=Math.sin(T.w[i])*l;g.moveTo(T.x[i]-c,T.y[i]-e);g.lineTo(T.x[i]+c,T.y[i]+e)}if(q)g.stroke();
  for(let i=0;i<T.n;i++){if(T.q[i]!==2)continue;const u=T.a[i]/T.d[i];if(Math.min(4,(u*4.2+T.t[i]*.28)|0)!==k)continue;const p=u<.18?4:2;g.fillRect(Math.round(T.x[i]/2)*2,Math.round(T.y[i]/2)*2,p-.4,p-.4)}}
 /* Where a sign has hit: a flat ring along the surface and a spark */
 for(const e of E){const u=e.a/.6,w=Math.atan2(e.nx,-e.ny);g.strokeStyle=TON[1];g.lineWidth=1.1;g.globalAlpha=.75*(1-u)*(1-u);g.beginPath();g.ellipse(e.x,e.y,(5+30*u)*e.k,(1.6+6*u)*e.k,w,Math.PI,TAU);g.stroke();if(u<.3){g.fillStyle=TON[0];g.globalAlpha=1-u/.3;g.beginPath();g.arc(e.x,e.y,1.7,0,TAU);g.fill()}}
 g.globalAlpha=1}

/* ==================== The state of what is highlighted ====================
   th: {art:'schritt'|'ziel', id}, {art:'bereich', id}, {art:'feld', id: area, von, bis}, {art:'zeit', von, bis} or {art:'plan'}. The result holds numbers from 0 to 1 that are all calculated from the plan,
   NaN where the plan says nothing. Names: fe share done, p chance of missing, alt and uq overdue, vs postponed, bl blocked, la and fr load and free hours, li days without work, mo and fl work of the last weeks,
   sg and ge estimates against tracked time, oh without date or estimate, na and we nearest and last deadline, gr largest step, nu benefit, sk habits, ba spread over the areas, pd fully scheduled, ri two that want the same hours,
   fw others wait for it, pa parked, mu fixed, be begun, vo done before the deadline. */
const satt=(x,k)=>1-Math.exp(-Math.max(0,x)/k),NA=NaN;
const spur=()=>P.memo('rg-spur',()=>{const m=new Map();for(const x of P.recs('t/')){const i=x.id.lastIndexOf('/'),id=x.id.slice(0,i),mo=x.id.slice(i+1);for(const k in x)if(/^\d\d$/.test(k)&&+x[k]>0){const d=mo+'-'+k;if(!(m.get(id)>=d))m.set(id,d)}}return m});
const folgt=()=>P.memo('rg-folgt',()=>{const m=new Map();for(const x of P.items())if(x.dp&&!P.done(x))for(const i of String(x.dp).split(/\s+/))if(i)(m.get(i)||m.set(i,[]).get(i)).push(x);return m});
function lage(th){if((th.art==='schritt'||th.art==='ziel')&&!P.it(th.id))return null;return P.memo('rg-'+JSON.stringify([th.art,th.id,th.von,th.bis]),()=>{
 const{today,diffD,addD,sum}=P,H0=today(),V=P.mod.vorhersage,St=P.mod.strategie,x=th.art==='schritt'||th.art==='ziel'?P.it(th.id):null,min=(i,a,b)=>+P.s.minuten(i,a,b)||0,tag=y=>y.st==='fertig'?y.d||y.e:y.pd||y.e,
  drin=y=>{const d=tag(y);return!!d&&(d>=th.von&&d<=th.bis||d<H0&&y.st!=='fertig'&&th.von<=H0&&th.bis>=H0)};
 const l=x?th.art==='schritt'?[x]:P.leaves(x).filter(y=>y.id!==x.id):P.steps().filter(y=>(th.art==='plan'||th.art==='zeit'||P.area(y)===th.id)&&(!th.von||drin(y))),O=l.filter(y=>y.st!=='fertig'),F=l.filter(y=>y.st==='fertig'),ids=new Set([...l.map(y=>y.id),...(x?[x.id]:[])]),eins=th.art==='schritt',W=Math.max(1,St?.woche?.()||P.cap),AN=P.opt('termincheck.annahme')||2;let hat=0;
 if(!l.length&&th.art!=='ziel')return null;const rest=y=>Math.max(0,(y.h||AN)-min(y.id)/60),tief=O.filter(y=>y.e),spaet=tief.filter(y=>y.e<H0),vorn=tief.filter(y=>y.e>=H0).sort((a,b)=>a.e<b.e?-1:1),f={};
 /* Progress and forecast */
 f.fe=eins?(F.length?1:x.h?Math.min(.95,min(x.id)/60/x.h):0):l.length?F.length/l.length:0;
 {const pv=y=>V?.schritt(y.id)?.p??null,mittel=(L,q,g)=>{let s=0,w=0;for(const y of L){const a=q(y);if(a===null||a===undefined)continue;const b=g(y);s+=a*b;w+=b}return w?s/w:NA},zp=y=>V?.ziel(y.id)?.p;f.p=eins?pv(x)??NA:x&&!x.p?zp(x)??NA:x||th.von?NA:mittel(P.kids('').filter(y=>!P.done(y)&&!P.parked(y)&&(th.art==='plan'||P.area(y)===th.id)),zp,y=>1+P.rest(y));
  if(f.p!==f.p&&!eins)f.p=mittel(tief,pv,y=>Math.exp(-Math.max(0,diffD(H0,y.e))/45))}
 f.uq=O.length?spaet.length/O.length:0;f.alt=satt(Math.max(0,...spaet.map(y=>diffD(y.e,H0))),14)*(eins?1:.5+.5*clamp(f.uq*3));
 f.vs=satt(sum(O,y=>(+y.vs||0)+(+P.rec('fc/'+y.id)?.n||0))/Math.sqrt(O.length||1),2);
 {const w=y=>{const b=P.s.blockiert(y)||[];if(!b.length)return 0;const sp=b.some(q=>P.late(q)||P.parked(q)),fern=b.some(q=>!ids.has(q.id));return eins?sp?1:.5+.5*(V?.schritt(y.id)?.pV||0):sp&&fern?1:sp?.7:fern?.6:.15};f.bl=O.length?sum(O,w)/O.length:0}
 /* Hours against time: own hours for a part of the plan, all hours for a time range and for the whole */
 {const L=St?.lastJetzt?.(),k=L?.kum,n=y=>clamp(diffD(H0,y),0,3000);let a=0,b=27,r=NA;hat=0;if(eins&&x.e){b=n(x.e)+1;a=Math.max(0,b-7)}else if(th.von){a=n(th.von);b=n(th.bis);if(th.bis<H0)b=-1}
  if(k&&b>=a&&k.length>b+1){hat=k[b+1]-k[a];let soll=0;if(eins||th.art==='plan'||th.art==='zeit'){for(let d=a;d<=b;d++)soll+=L.ges[d];soll+=th.art==='plan'||a===0&&th.art==='zeit'?sum(spaet,rest):0}else soll=sum(O.filter(y=>{const d=tag(y);return d&&n(d)<=b}),rest);r=hat>.1?soll/hat:soll>.1?3:0}
  f.la=r===r?clamp((r-.7)/.8):NA;f.fr=r===r?clamp(1-r):NA}
 /* Work of the last weeks */
 {const wer=x?[x.id]:th.art==='plan'?['']:O.concat(F).map(y=>y.id),in_=(a,b)=>sum(wer,i=>min(i||null,a,b)),a=in_(addD(H0,-13),H0),b=in_(addD(H0,-27),addD(H0,-14));f.mo=a+b>=60?.5+.5*(a-b)/(a+b):NA;f.fl=satt(a/60/(th.art==='plan'?2*W:.7*W),.5);
  let z=1/0;for(const y of l)for(const d of[spur().get(y.id),y.st==='fertig'?y.d:''])if(d&&d<=H0)z=Math.min(z,diffD(d,H0));if(z===1/0)for(const y of x?[x,...l]:l){const d=y.s&&y.s<H0?y.s:y.u?P.addD('1970-01-01',Math.floor(y.u/864e5)):'';if(d&&d<=H0)z=Math.min(z,diffD(d,H0))}f.li=z===1/0?NA:satt(z,30)}
 {let m=0,h=0,n=0;for(const y of l){const q=min(y.id)/60;if(y.h>0&&q>0&&(y.st==='fertig'||q>y.h*.9)){m+=q;h+=y.h;n++}}const e=h>=.5?Math.log2(m/h):NA;f.sg=e===e?clamp(Math.abs(e)):0;f.ge=e===e?clamp(1-Math.abs(e)*3)*satt(n,1.4):0}
 f.oh=!l.length?+(th.art==='ziel'):O.length?sum(O,y=>(y.e?0:.6)+(y.h>0?0:.4))/O.length:0;
 f.na=vorn.length?Math.exp(-diffD(H0,vorn[0].e)/10):0;{const e=[x?.e,...vorn.slice(-1).map(y=>y.e)].filter(Boolean).sort().pop();f.we=e&&e>H0?satt(diffD(H0,e),150):0}
 f.gr=eins?clamp((+x.h||0)/(W*1.5)):clamp(sum(O,rest)/Math.max(3,(e=>e>H0?diffD(H0,e)/7:0)([x?.e,...vorn.slice(-1).map(y=>y.e)].filter(Boolean).sort().pop()||''))/(W*.55));{const q=O.filter(y=>+y.nu);f.nu=q.length?sum(q,y=>+y.nu)/q.length/10:NA}
 {const m=P.recs('m/').filter(q=>q.t&&q.per!=='g'&&(x?!eins&&q.g===x.id:th.art==='bereich'?q.b===th.id:th.art==='plan')),s=m.map(q=>P.mod.messen?.staerke({...q,so:+q.so||1})).filter(v=>v!=null);f.sk=eins&&x.rc?.8:s.length?sum(s)/s.length/100:NA}
 {const A=P.BEREICHE,q=y=>P.steps().filter(z=>P.area(z)===y);f.ba=th.art==='plan'||th.art==='zeit'?M.entropie(A.map(b=>th.art==='zeit'?sum(l.filter(y=>P.area(y)===b),y=>+y.h||AN):sum(q(b),y=>min(y.id,addD(H0,-55),H0)/60+(y.st!=='fertig'&&y.e&&y.e<=addD(H0,27)?rest(y):0))).filter((v,i)=>v>0||q(A[i]).length)):NA}
 f.pd=O.length?sum(O,y=>!y.e||!(y.h>0)||y.e<H0?0:y.pd?1:diffD(H0,y.e)>21?eins?.55:1:0)/O.length:0;
 /* The closest rival for the same hours */
 {const bis=addD(H0,27),g=(L,k)=>{const m=new Map();for(const y of L)m.set(k(y),(m.get(k(y))||0)+rest(y));return m},paar=(a,b,c)=>a>0&&b>0?(1-Math.abs(a-b)/(a+b))*clamp((a+b)/c):0;let q=0;
  if(eins&&x.e&&x.st!=='fertig'){const w=P.root(x).id;for(const y of P.open())if(y.e&&y.id!==x.id&&P.root(y).id!==w&&Math.abs(diffD(x.e,y.e))<=2)q=Math.max(q,paar(rest(x),rest(y),W*.8))}
  else if(!eins){const L=P.open().filter(y=>th.von?drin(y):y.e&&y.e<=bis),m=g(L,y=>th.art==='bereich'||th.art==='feld'?P.area(y):P.root(y).id),c=Math.max(W,hat*(th.von?.75:.5)),w=[...m].sort((a,b)=>b[1]-a[1]),e=th.art==='ziel'?P.root(x).id:th.id;
   q=th.art==='plan'||th.art==='zeit'?w.length>1?paar(w[0][1],w[1][1],c):0:Math.max(0,...w.filter(z=>z[0]!==e).map(z=>paar(m.get(e)||0,z[1],c)))}f.ri=q}
 f.fw=satt(new Set([...ids].flatMap(i=>folgt().get(i)||[]).filter(y=>!ids.has(y.id)).map(y=>y.id)).size,1.5);
 f.pa=x?+P.parked(x):0;f.mu=+!!(eins?x.mu||x.fix:vorn[0]&&(vorn[0].mu||vorn[0].fix));
 f.be=+[...new Set(l.length?l.map(y=>P.root(y).id):[x.id])].some(i=>P.leaves(P.it(i)).some(y=>y.st==='fertig'||y.st==='laeuft'||min(y.id)>0));
 {const q=F.filter(y=>y.e&&y.d&&y.d>=addD(H0,-150));f.vo=q.length?sum(q,y=>clamp(.5+diffD(y.d,y.e)/14))/q.length:NA}
 return f})}
/* One line per card, number n first: a constant, the features with their bound and tolerance, and after the bar what turns the card upside down. That is all there is: the choice is the best match, never chance. */
const BILDER=`0 0 be<.1 .2,fe<.05 .1,bl<.2 .3,alt<.1 .2|li>.55
1 .02 nu>.7 .12,bl<.05 .1,oh<.1 .15,p<.5 .1,na>.02 .1,alt<.1 .15|p>.4
2 .04 oh>.5 .16|na>.3
3 0 mo>.72 .1,fl>.5 .15,alt<.35 .2|p>.5
4 0 pd>.8 .12,p<.42 .08,alt<.05 .1,oh<.05 .1,vs<.2 .15|la>.5
5 0 sk>.7 .08|mo<.45
6 -.04 ri>.6 .13|p>.5
7 0 fe>.5 .12,fl>.4 .15,alt<.1 .2|p>.45
8 0 gr>.55 .13,alt<.3 .2|li>.4
9 .06 li>.6 .12,fe<.9 .1|fw>.4
10 0 p~.5 .05|mo<.5
11 0 ge>.55 .15|vo<.5
12 0 bl>.6 .12|p>.5
13 .05 alt>.82 .08|fw>.4
14 0 ba>.8 .08,la<.4 .2|p>.5
15 .05 vs>.6 .12|alt>.1
16 0 la>.7 .12,p>.4 .2|na>.3
17 0 we>.7 .12,p<.45 .06,bl<.6 .2|mo<.5
18 .05 sg>.55 .15|alt>.1
19 .05 p<.25 .06,fe>.4 .15,alt<.6 .2|li>.4
20 0 na>.7 .1,p<.9 .1|p>.5
21 0 fe>.97 .04|vo<.5`.split('\n').map(z=>{const[a,u]=z.split('|'),[n,b,...m]=a.split(' '),t=s=>{const[,k,o,v]=s.match(/^(\w+)([<>~])([\d.]+)/);return{k,o,v:+v}};return{n:+n,b:+b,m:m.join(' ').split(',').map(s=>({...t(s),s:+s.split(' ')[1]})),u:t(u)}});
/* Nearest profile: squared distance in tolerances (a Mahalanobis distance with a diagonal matrix, zero inside the bound), a little credit for how deep inside. Unknown features never fit. */
const passt=(f,{k,o,v,s})=>{const w=f[k];if(w!==w||w===undefined)return-9;const d=o==='>'?v-w:o==='<'?w-v:Math.abs(w-v),z=d>0?d/s:0;return.3*clamp(o==='>'?(w-v)/(1-v):o==='<'?(v-w)/v:1-d/s)-z*z};
function wahl(f){let b=null;for(const c of BILDER){const s=c.b+c.m.reduce((a,m)=>a+passt(f,m),0)/c.m.length;if(!b||s>b.s+1e-9)b={n:c.n,s,c}}const w=f[b.c.u.k];return{n:b.n,um:b.c.u.o==='>'?w>b.c.u.v:w<b.c.u.v,s:b.s}}
/* ==================== What is highlighted ====================
   In this order: what the mouse has rested on for 0.4 s, the keyboard focus, an open sheet, what is selected in the view. thema(e) says which part of the plan an element stands for, null if none. */
const Zg={x:-9,y:-9,t:0,maus:0,druck:0,tipp:-99,laut:0};let Hl={key:'',seit:0,th:null,r:null},Ka=null,zuletzt={key:'',t:-1e9},start0=jetzt(),schau0=0;
const TEXTFELD='textarea,select,[contenteditable=true],input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button])',grenzen=()=>document.body.classList.contains('atWar');
const kasten=e=>{const b=e.getBoundingClientRect();return b.width&&b.height?{x0:b.left,y0:b.top,x1:b.right,y1:b.bottom}:null};
const schluessel=e=>e.dataset?.k||e.id||e.tagName+Math.round(e.offsetTop)+'.'+Math.round(e.offsetLeft);
const ding=id=>{const x=P.it(id);if(x)return{art:!x.p||P.kids(id).length?'ziel':'schritt',id};const m=id?.startsWith('m/')&&P.rec(id);return m?.g&&P.it(m.g)?{art:'ziel',id:m.g}:m?.b?{art:'bereich',id:m.b}:null};
const woche=d=>{const v=P.addD(d,-((new Date(d+'T12:00').getDay()+6)%7));return{art:'zeit',von:v,bis:P.addD(v,6)}};
const feldZone=(o,c)=>{const t=$('#topo').getBoundingClientRect(),p=c.p,B_=Karte.zustand().areas;return{th:{art:'feld',id:B_[c.i],von:p.a,bis:p.b},r:{x0:t.left+o.pin[0]-46,x1:t.left+o.pin[0]+46,y0:t.top+o.pin[1]-4,y1:t.top+o.pin[1]+70},key:'f'+c.i+'.'+p.a}};
function feldBei(x,y){if(typeof Karte==='undefined'||typeof Linsen!=='undefined'&&Linsen.offen)return null;const t=$('#topo').getBoundingClientRect();let b=null,d=44;for(const o of Karte.innen.orte){const q=Math.hypot(t.left+o.pin[0]-x,(t.top+o.pin[1]+12-y)*.8);if(q<d){d=q;b=o}}return b&&feldZone(b,b.cell)}
function thema(e,x,y){if(!e?.closest||e.closest('#anfang'))return null;let q;
 if(x!==undefined&&(e.id==='topo'||e.closest('#stage'))){q=feldBei(x,y);if(q)return q}
 if(e.id==='linse'&&x!==undefined){const id=Linsen.O.hover,th=typeof id==='string'?ding(id):null;if(th)return{th,r:{x0:x-44,x1:x+44,y0:y-14,y1:y+30},key:id}}
 if(q=e.closest('[data-axis]')){const Z=Karte.zustand(),a=q.dataset.axis,[i,j]=(a.match(/\d+/g)||[]).map(Number),p=n=>Z.abschnitte[n];const th=a[0]==='p'&&p(j)?{art:'feld',id:Z.areas[i],von:p(j).a,bis:p(j).b}:a[0]==='r'&&Z.areas[i]?{art:'bereich',id:Z.areas[i]}:/^[ab]\d/.test(a)&&p(i)?{art:'zeit',von:p(i).a,bis:p(i).b}:{art:'plan'};return{th,e:q,r:kasten(q),key:a}}
 if(q=e.closest('.sector[data-sector]'))return{th:{art:'bereich',id:q.dataset.sector},e:q,r:kasten(q),key:q.dataset.sector};
 if(e.closest('#orbit'))return{th:{art:'plan'},r:(b=>b&&{...b,x0:(b.x0+b.x1)/2-90,x1:(b.x0+b.x1)/2+90,y0:(b.y0+b.y1)/2-70})(kasten($('#orbit'))),key:'plan'};
 if(x!==undefined&&(e.id==='mbHolo'||e.closest('.mb-platz')))for(const m of $$('.mb-t[data-id]')){const b=kasten(m);if(b&&x>b.x0-4&&x<b.x1+4&&y>b.y0-4&&y<b.y1+4)return{th:ding(m.dataset.id),r:b,key:m.dataset.id}}
 for(q=e;q&&q!==document.body;q=q.parentElement){const d=q.dataset||{},th=ding(d.ed)||ding(d.id)||(/^\d{4}-\d\d-\d\d$/.test(d.d||'')?woche(d.d):null)||(q.matches('.lt-w')?ding(d.w):null);if(th){const z=q.closest('.rt,.row,li,tr,article')||q,b=z.getBoundingClientRect(),k=b.height<240?z:q;return{th,e:k,r:kasten(k),key:th.id||th.von}}
  const innen=!q.matches('dialog,main,section,#view')&&q.querySelector?.('[data-ed],[data-id]');if(innen&&q.getBoundingClientRect().height<170&&q.querySelectorAll('[data-ed]').length<2){const w=ding(innen.dataset.ed)||ding(innen.dataset.id);if(w)return{th:w,e:q,r:kasten(q),key:w.id}}}
 q=e.closest('button,a,select,input,summary,label,[role=button],[tabindex]');return q&&!q.matches('main,body')?{th:null,e:q,r:kasten(q),key:'#'+schluessel(q)}:null}
/* What the view itself has selected, when neither mouse nor keyboard point at anything */
function gewaehlt(){const d=[...$$('dialog[open]')].pop();if(d){if(d.id==='anfang')return null;for(const e of $$('[data-id],[data-ed]',d)){const th=ding(e.dataset.ed)||ding(e.dataset.id);if(th)return{th,e:d,r:kasten(d),key:th.id}}return{th:null,e:d,r:kasten(d),key:'#'+d.id}}
 if(typeof Linsen!=='undefined'&&Linsen.offen){const e=$('.lt-z.an'),th=e&&ding(Linsen.O.wahl);return th?{th,e,r:kasten(e),key:th.id}:null}
 if(grenzen()&&typeof Karte!=='undefined'){const o=Karte.innen.orte.filter(q=>q.selected);if(o.length===1&&Karte.innen.spalte>=0)return feldZone(o[0],o[0].cell);const s=$('.sector[aria-pressed=true]');if(s)return thema(s)}
 const e=$('.mb-t[aria-pressed=true],[data-id][aria-expanded=true]');if(e)return thema(e);const f=$('#fa');if(f?.value&&f.offsetWidth)return{th:{art:'bereich',id:f.value},e:f,r:kasten(f),key:f.value};return null}
/* Fields and buttons of an open sheet stand for the entry the sheet is about, the drawing of an open lens for what is selected in it */
const blatt=q=>{if(q.th||!$('dialog[open]')&&!verdeckt())return null;const g=gewaehlt();return g?.th?g:null};
function was(){const j=jetzt();if(Zg.maus&&Zg.x>=0){if(j-Zg.t<.4)return Hl.maus?null:Hl.r?Hl:null;const q=thema(document.elementFromPoint(Zg.x,Zg.y),Zg.x,Zg.y);if(q?.r)return blatt(q)||{...q,maus:1}}
 const a=document.activeElement;if(a&&a!==document.body&&a.matches(':focus-visible')&&!a.matches('dialog,main')){const q=thema(a);if(q?.r)return blatt(q)||q}
 const g=gewaehlt();return g?.r?g:null}
/* About five times a second: which zone is it, and is it time for a card. One at a time; after a card PAUSE seconds of rest, less when something new stays highlighted, the same thing not again before NOCHMAL. */
const PAUSE=30,NOCHMAL=90;
function schau(){const j=jetzt(),w=was();if(!w){if(Hl.key)Hl={key:'',seit:j,th:null,r:null}}else{const key=(w.th?.art||'')+w.key;Hl={...w,key:w.key,k2:key,seit:key===Hl.k2?Hl.seit:j}}
 /* A card belongs to what was highlighted when it began. Whoever has moved on to something else must not take it for the card of that */
 if(Ka&&Ka.key!=='zeig'&&Hl.th&&Hl.k2!==Ka.key&&j-Hl.seit>.6)loese(true);
 const r=Hl.r;Zn=r&&r.y1>8&&r.y0<H-8?{x0:Math.max(0,r.x0),x1:Math.min(B,r.x1),y0:Math.max(6,r.y0),y1:Math.min(H,r.y1)}:null;
 if(!Ka&&Zn&&Hl.th&&darf(j)){const f=lage(Hl.th);if(f){const w=wahl(f);beginne(w.n,w.um)}else zuletzt={key:Hl.k2,t:j-PAUSE}}}
function darf(j){if(Zg.druck||j-Zg.tipp<15||j-start0<6||document.body.classList.contains('zieht')||$('#anfang[open]'))return false;const d=j-Hl.seit,s=j-zuletzt.t;return Hl.k2===zuletzt.key?s>NOCHMAL&&d>2.5:s>PAUSE?d>1.6:s>12&&d>4.5}

/* ==================== A free place ====================
   The page as a grid of 6 px: text and controls are taken, pictures count by how much light is in them. A summed area table gives the cover of every possible place at once. */
const ZL=6;let Rs=null;
function*raster(){const gw=Math.ceil(B/ZL),gh=Math.ceil(H/ZL),h=new Uint8Array(gw*gh),s=new Float32Array(gw*gh),dlg=[...$$('dialog[open]')].pop(),W=dlg||document.body;let n=0;
 const voll=(b,p=3)=>{if(b.right<0||b.bottom<0||b.left>B||b.top>H||b.width<1)return;const x0=Math.max(0,(b.left-p)/ZL|0),x1=Math.min(gw-1,(b.right+p)/ZL|0),y1=Math.min(gh-1,(b.bottom+p-1)/ZL|0);for(let y=Math.max(0,(b.top-p+2)/ZL|0);y<=y1;y++)h.fill(1,y*gw+x0,y*gw+x1+1)};
 const sieht=e=>e.checkVisibility?e.checkVisibility({visibilityProperty:true,opacityProperty:true}):!!e.offsetParent,q=document.createRange(),L=document.createTreeWalker(W,4);
 for(let t=L.nextNode();t;t=L.nextNode()){if(++n%30===0)yield;if(!/\S/.test(t.data))continue;const e=t.parentElement;if(!e||/^(SCRIPT|STYLE|OPTION)$/.test(e.tagName)||!sieht(e))continue;q.selectNodeContents(t);for(const b of q.getClientRects())voll(b)}
 for(const e of $$('button,input,select,textarea,img,svg,i,[role=button],nav,#oben,#leiste,.bd-fab',W)){if(++n%30===0)yield;const b=e.getBoundingClientRect();if(b.width*b.height>0&&(b.width*b.height<B*H*.06||e.matches('nav,#oben,#leiste'))&&sieht(e))voll(b,1)}
 for(const c of $$('canvas',W)){if(c===rain||c===Ar||!c.width||!sieht(c))continue;const b=c.getBoundingClientRect();if(b.width<40||b.bottom<0||b.top>H)continue;yield;const k=document.createElement('canvas'),w=k.width=Math.min(gw,Math.ceil(b.width/ZL)),v=k.height=Math.min(gh,Math.ceil(b.height/ZL)),x=k.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';
  try{x.drawImage(c,0,0,b.width/ZL,b.height/ZL);const d=x.getImageData(0,0,w,v).data,ox=Math.round(b.left/ZL),oy=Math.round(b.top/ZL);for(let j=0;j<v;j++)for(let i=0;i<w;i++){const X=i+ox,Y=j+oy;if(X<0||Y<0||X>=gw||Y>=gh)continue;const a=(j*w+i)*4,l=Math.max(d[a],d[a+1],d[a+2])*d[a+3]/65025;if(l>.42)h[Y*gw+X]=1;else s[Y*gw+X]=Math.max(s[Y*gw+X],l)}}catch(_){}}
 /* What costs something without being taken: the open sheet itself, on the battlefield the mountains and the circle of the eye. Labels of the peaks are drawn there, not elements, and taken. */
 const teuer=(x0,y0,x1,y1,w)=>{for(let y=Math.max(0,y0/ZL|0);y<Math.min(gh,y1/ZL);y++)for(let x=Math.max(0,x0/ZL|0);x<Math.min(gw,x1/ZL);x++)s[y*gw+x]=Math.max(s[y*gw+x],w)};
 if(dlg){const b=dlg.getBoundingClientRect();teuer(b.left,b.top,b.right,b.bottom,1)}
 else if(!verdeckt()&&grenzen()&&typeof Karte!=='undefined'){const t=$('#topo').getBoundingClientRect();
  for(const{pin:[x,y]}of Karte.innen.orte){voll({left:t.left+x-34,right:t.left+x+34,top:t.top+y-18,bottom:t.top+y+4,width:68});teuer(t.left+x-46,t.top+y,t.left+x+46,t.top+y+70,.6)}for(const c of ST)if(c.r>90)teuer(c.cx-c.r*.85,c.cy-c.r*.85,c.cx+c.r*.85,c.cy+c.r*.85,1.2)}
 return Rs={h,s,gw,gh}}
function*platz(z,ziel){const{h,s,gw,gh}=yield*raster(),w1=gw+1,A=new Float32Array(w1*(gh+1)),N=new Float32Array(w1*(gh+1));for(let y=0;y<gh;y++){let a=0,n=0;for(let x=0;x<gw;x++){const i=y*gw+x;n+=h[i];a+=s[i];const k=(y+1)*w1+x+1;N[k]=N[k-w1]+n;A[k]=A[k-w1]+a}}yield;
 const hand=Look.handy()||B<760,gross=hand?Math.min(118,B*.3):clamp(Math.min(B*.165,H*.27),150,244),zu=(F,x,y,b,c)=>F[(y+c)*w1+x+b]-F[y*w1+x+b]-F[(y+c)*w1+x]+F[y*w1+x];let best=null;
 for(const f of hand?[1,.85]:[1,.88,.76,.66]){const w=gross*f,b=Math.ceil(w/ZL),c=Math.ceil(w*1.72/ZL);for(let y=1;y+c<gh;y+=2){if(y%24===1)yield;for(let x=1;x+b<gw;x+=2){const n=zu(N,x,y,b,c)/(b*c);if(n>.16)continue;const X=x*ZL,Y=y*ZL,x1=X+w,y1=Y+w*1.72;if(Zg.maus&&Zg.x>X-14&&Zg.x<x1+14&&Zg.y>Y-14&&Zg.y<y1+14)continue;
   const dx=Math.max(0,X-z.x1,z.x0-x1),dy=Math.max(0,Y-z.y1,z.y0-y1),mx=(X+x1)/2-ziel[0],my=(Y+y1)/2-ziel[1],k=n*8+zu(A,x,y,b,c)/(b*c)*3+Math.hypot(dx,dy)/B*1.5+Math.hypot(mx,my)/B+(1-f)*1.5;if(!best||k<best.k)best={k,x:X,y:Y,w,h:w*1.72,n}}}}
 return best}

/* ==================== Transport ====================
   n pixels at a and n points of the card at b, wanted is the assignment with the smallest sum of squared distances. For squared distances it does not change when one of the clouds is moved as a whole,
   so the calculation may run while the cloud drifts. Start: both clouds sorted along the same line, the best of eight directions (sliced transport, exact in one dimension).
   Then all pairs are compared: two pixels exchange their points whenever ⟨aᵢ−aⱼ, bᵢ−bⱼ⟩ < 0, because then the exchange shortens the sum. When no such pair is left the plan is monotone, as Brenier's
   theorem demands of the optimal one (there for every cycle, here for pairs). Compared with an exact solver the sum was less than 0.1 % above the smallest possible one.
   The generator pauses after a few rows so that a frame never has to wait. */
function*transport(ax,ay,bx,by,n){const p=new Uint16Array(n),q=[...Array(n).keys()],s=[...q],u=new Float32Array(n),v=new Float32Array(n);let best=-1/0;
 for(let k=0;k<8;k++){const c=Math.cos(k*Math.PI/8),d=Math.sin(k*Math.PI/8);for(let i=0;i<n;i++){u[i]=ax[i]*c+ay[i]*d;v[i]=bx[i]*c+by[i]*d}q.sort((i,j)=>u[i]-u[j]);yield;s.sort((i,j)=>v[i]-v[j]);let w=0;for(let i=0;i<n;i++)w+=ax[q[i]]*bx[s[i]]+ay[q[i]]*by[s[i]];if(w>best){best=w;for(let i=0;i<n;i++)p[q[i]]=s[i]}yield}
 for(let i=0;i<n;i++){u[i]=bx[p[i]];v[i]=by[p[i]]}
 /* neu1 marks pixels whose point has changed since they were last compared. As soon as they are the smaller half only they are compared again */
 let alt=new Uint8Array(n).fill(1),neu1=new Uint8Array(n),viele=n;for(let z=0;viele;){const voll=viele>n/2;for(let i=0;i<n;i++){if(!voll&&!alt[i])continue;const x=ax[i],y=ay[i];let e=u[i],f=v[i];
   for(let j=voll?i+1:0;j<n;j++)if((x-ax[j])*(e-u[j])+(y-ay[j])*(f-v[j])<-1e-3){const a=u[j],b=v[j],o=p[i];u[j]=e;v[j]=f;e=u[i]=a;f=v[i]=b;p[i]=p[j];p[j]=o;neu1[i]=neu1[j]=1}if(++z%40===0)yield}
  alt=neu1;neu1=new Uint8Array(n);viele=0;for(let i=0;i<n;i++)viele+=alt[i]}
 return p}
/* Place of a point on Hilbert's curve of order 5: neighbours on the curve are neighbours on the card, so the lines fill in piece by piece */
const hilbert=(x,y)=>{let a=Math.min(31,x*32|0),b=Math.min(31,y*32|0),d=0;for(let s=16;s;s>>=1){const u=a&s?1:0,v=b&s?1:0;d+=s*s*(3*u^v);if(!v){if(u){a=31-a;b=31-b}const t=a;a=b;b=t}}return d/1024};

/* ==================== The card ====================
   ph  platz   look for a free place            ruf    a few signs are called, fall on the zone and break into the pixels the card needs
       plan    transport is calculated          flug   the pixels travel: straight along the transport, bent by an eddy without divergence that is zero at both ends
       steht   the finished picture             faellt the pixels fall on
   All pixels sit on a grid of RP px while they move. Where text or controls stand nothing is drawn, so the card always lies behind them. */
const RP=2.5,FLUG=3,STEHT=6.8,K={};let Ar=null,ag=null,Dk=1;
const roemer=n=>{let s='';for(const[a,b]of[[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=a){s+=b;n-=a}return s||'0'};
/* Without js/tarot.js: frame and number */
function notkarte(n){const p=[],l=(a,b,c,d,g)=>{const m=Math.max(1,Math.round(Math.hypot(c-a,d-b)/.012));for(let i=0;i<m;i++)p.push(a+(c-a)*i/m,b+(d-b)*i/m,g)};for(const[r,g]of[[.03,1],[.065,.5]]){const u=1.72-r;l(r,r,1-r,r,g);l(1-r,r,1-r,u,g);l(1-r,u,r,u,g);l(r,u,r,r,g)}
 const s=roemer(n),b=.13;let x=.5-s.length*b*.5;for(const c of s){const m=x+b/2;if(c==='I')l(m,.72,m,1,1);else if(c==='V'){l(m-.05,.72,m,1,1);l(m,1,m+.05,.72,1)}else if(c==='X'){l(m-.05,.72,m+.05,1,1);l(m-.05,1,m+.05,.72,1)}else for(let i=0;i<40;i++)p.push(m+.07*Math.cos(i*TAU/40),.86+.14*Math.sin(i*TAU/40),1);x+=b}return{punkte:Float32Array.from(p)}}
const punkte=n=>(typeof Tarot!=='undefined'&&Tarot.karte(n)||notkarte(n)).punkte;
function flaeche(){if(!Ar){Ar=document.createElement('canvas');Ar.id='arkana';Ar.setAttribute('aria-hidden','true');ag=Ar.getContext('2d');document.body.append(Ar)}return Ar}
/* The canvas covers only cloud and card. Above an open sheet it has to go into the top layer of the browser, that is what popover is for. */
function lege(x0,y0,x1,y1){const k=Ka,d=$$('dialog[open]').length,e=flaeche();x0=Math.max(0,x0|0);y0=Math.max(0,y0|0);x1=Math.min(B,Math.ceil(x1));y1=Math.min(H,Math.ceil(y1));Dk=Math.min(devicePixelRatio||1,2);Object.assign(k,{ox:x0,oy:y0,ob:x1-x0,oh:y1-y0,dlg:d});e.width=Math.max(1,k.ob*Dk);e.height=Math.max(1,k.oh*Dk);
 e.style.left=x0+'px';e.style.top=y0+'px';e.style.width=k.ob+'px';e.style.height=k.oh+'px';e.style.zIndex=$('#theatre.expanded')?13:5;if(d&&e.showPopover){e.popover='manual';e.showPopover()}else if(e.popover)e.popover=null;e.classList.add('an')}
function weg0(){if(!Ka)return;zuletzt={key:Ka.key,t:jetzt()};Ka=null;Rs=null;for(const z of S)z.ruf=0;if(Ar){if(Ar.popover)Ar.popover=null;Ar.classList.remove('an');Ar.width=Ar.height=1}}
const belegt=(x,y)=>Rs&&Rs.h[(y/ZL|0)*Rs.gw+(x/ZL|0)]===1;
function beginne(n,um){const P0=punkte(n),N=Math.min(P0.length/3|0,Look.handy()?1200:2600);const r=Zn,m=Hl.maus?clamp(Zg.x,r.x0,r.x1):(r.x0+r.x1)/2,mx=clamp(m,r.x0+Math.min(60,(r.x1-r.x0)/2),r.x1-Math.min(60,(r.x1-r.x0)/2));
 Ka={ph:'platz',t:0,n,um,N,P0,v:P.S.v,rev:P.rev,key:Hl.k2,zone:{...r},mx,my:r.y0,da:0,ge:0,g:platz(r,[mx,r.y0])};for(const k of['x','y','u','v','zx','zy','ax','ay','ex','ey','s','g','d'])if(!K[k]||K[k].length<N)K[k]=new Float32Array(Math.max(N,1200));return Ka}
/* Text of the page stays clear: cells of the grid under the card that are taken are cut out of its picture */
function bildnis(){const k=Ka,m=16,c=document.createElement('canvas');c.width=(k.w+2*m)*Dk;c.height=(k.h+2*m)*Dk;const q=c.getContext('2d'),s=clamp(k.w/200,.62,1.15);q.setTransform(Dk,0,0,Dk,m*Dk,m*Dk);
 q.shadowColor='#000';q.shadowBlur=14*Dk;q.fillStyle=Look.f.dunkel;q.globalAlpha=.9;q.fillRect(1,1,k.w-2,k.h-2);q.shadowBlur=0;q.globalAlpha=1;const L=[[.25,3,1.15,0],[.5,1,1.45,3],[1,0,1.8,7]];
 for(const[g,ton,d,blur]of L){const r=d*s;q.beginPath();for(let i=0;i<k.N;i++)if(K.g[i]===g){const x=K.zx[i]-k.x,y=K.zy[i]-k.y;q.rect(x-r/2,y-r/2,r,r)}q.fillStyle=TON[ton];q.shadowColor=Look.f.regen;q.shadowBlur=blur*Dk;if(blur)q.fill();q.shadowBlur=blur*.35*Dk;q.fill();q.shadowBlur=0}
 q.setTransform(Dk,0,0,Dk,0,0);if(Rs){const x0=k.x-m,y0=k.y-m;for(let j=y0/ZL|0;j*ZL<k.y+k.h+m;j++)for(let i=x0/ZL|0;i*ZL<k.x+k.w+m;i++)if(j>=0&&i>=0&&j<Rs.gh&&i<Rs.gw&&Rs.h[j*Rs.gw+i])q.clearRect(i*ZL-x0,j*ZL-y0,ZL,ZL)}k.bild=c;k.rand=m}
/* Points of the card at its place, the first N in the order of js/tarot.js */
function ziele(){const k=Ka,p=k.P0;for(let i=0;i<k.N;i++){const x=p[i*3],y=p[i*3+1];K.zx[i]=k.x+(k.um?1-x:x)*k.w;K.zy[i]=k.y+(k.um?1.72-y:y)*k.w;K.g[i]=p[i*3+2]}}
/* Calls signs of the front layers above the zone. They fall fast and hit its upper edge one after the other. */
function rufe(){const k=Ka,l=S.filter(z=>z.l&&!z.ruf).sort((a,b)=>Math.abs(b.x-k.mx)+Math.abs(b.y-k.my)-Math.abs(a.x-k.mx)-Math.abs(a.y-k.my)),n=Look.handy()?4:6;k.ruft=n;const br=Math.min(130,Math.max(24,(k.zone.x1-k.zone.x0)*.5-8));
 for(let i=0;i<n&&i<l.length;i++){const z=l[i];z.ruf=1;z.x=k.mx+((i+.5)/n*2-1)*br+(r()-.5)*14;z.y=k.my-90-i*46-r()*30;z.vx=0;z.vy=150;z.a=0;z.br=z.dicht=1;z.vt=430;z.dw=(r()-.5)*1.5;z.s=clamp(z.s,26,48)}}
/* A called sign breaks: its share of the pixels starts on its strokes and is thrown up from the edge */
function sammle(z){const k=Ka,n=Math.min(k.N-k.da,Math.ceil(k.N/k.ruft)),Q=Zeichen.punkte(Zeichen.LISTE[z.k].d,.9),co=Math.cos(z.w),si=Math.sin(z.w),h=z.s/2;for(let i=0;i<n;i++){const j=k.da++,[a,b]=Q[(i*7+(i/Q.length|0))%Q.length],X=(a*co-b*si)*h,Y=(a*si+b*co)*h,w=r()*TAU,q=r()**.6;
  K.x[j]=z.x+X+(r()-.5)*5;K.y[j]=k.my-Math.abs(Y)*.8-r()*4;K.u[j]=X*5+Math.cos(w)*150*q;K.v[j]=-90-190*r()*q-Math.abs(Y)*2;K.s[j]=r()<.3?2:1;K.d[j]=0}
 E.push({x:z.x,y:k.my,a:0,nx:0,ny:-1,k:z.s/26,fest:false});k.ge++;z.ruf=0}
function karte(dt){const k=Ka;if(!k)return;k.t+=dt;const a=performance.now(),rechne=g=>{let q;do q=g.next();while(!q.done&&performance.now()-a<3);return q.done?q:null};
 if(k.ph!=='faellt'&&(k.dlg!==undefined&&$$('dialog[open]').length!==k.dlg||jetzt()-Zg.tipp<1||k.v!==P.S.v||k.rev!==P.rev))return loese(true);
 if(k.ph==='platz'){const q=rechne(k.g);if(!q)return;const o=q.value;if(!o||o.n>.16){weg0();return}Object.assign(k,{x:Math.round(o.x),y:Math.round(o.y),w:Math.round(o.w),h:Math.round(o.h)});ziele();
  lege(Math.min(k.mx-230,k.x-60),Math.min(k.my-210,k.y-50),Math.max(k.mx+230,k.x+k.w+60),Math.max(k.my+60,k.y+k.h+150));if(!an()){for(let i=0;i<k.N;i++){K.x[i]=K.zx[i];K.y[i]=K.zy[i]}bildnis();k.ph='steht'}else{k.ph='ruf';rufe()}k.t=0;return}
 if(k.ph==='ruf'||k.ph==='plan'){/* Cloud: strong damping, wind, and a slow pull towards the card so that the way gets shorter */
  const zx=k.x+k.w/2-k.mx,zy=k.y+k.h/2-k.my,l=Math.hypot(zx,zy)||1;for(let i=0;i<k.da;i++){const w=wind(K.x[i],K.y[i]),z=2.6*dt;K.d[i]+=dt;K.u[i]+=(w[0]*1.7+zx/l*26-K.u[i])*z;K.v[i]+=(w[1]*1.7+zy/l*26-K.v[i])*z;K.x[i]+=K.u[i]*dt;K.y[i]+=K.v[i]*dt}
  if(k.ph==='ruf'){if(k.t>3.4)for(const z of S)if(z.ruf)sammle(z);if(k.ge>=k.ruft||k.t>3.6){while(k.da<k.N){const j=k.da++,i=r()*Math.max(1,j)|0;for(const f of['x','y','u','v','s'])K[f][j]=K[f][i];K.x[j]+=(r()-.5)*9;K.y[j]+=(r()-.5)*9}k.ph='plan';k.t=0;K.ax.set(K.x);K.ay.set(K.y);k.g=transport(K.ax,K.ay,K.zx,K.zy,k.N)}}
  else{const q=rechne(k.g);if(q){const p=q.value,X=K.zx.slice(0,k.N),Y=K.zy.slice(0,k.N),G=K.g.slice(0,k.N);for(let i=0;i<k.N;i++){const j=p[i];K.zx[i]=X[j];K.zy[i]=Y[j];K.g[i]=G[j];K.ax[i]=K.x[i];K.ay[i]=K.y[i];K.d[i]=(K.g[i]===1?0:K.g[i]===.5?.5:.95)+.7*hilbert((X[j]-k.x)/k.w,(Y[j]-k.y)/k.h)+.06*r()}k.ph='flug';k.t=0;k.ff=0;bildnis()}}
  return}
 if(k.ph==='flug'){if(k.ff<k.N){/* the eddies, a part of them per frame: curl of one noise potential at the middle of each way */
   const n=Math.min(k.N,k.ff+700),q=.0085,e=.6;for(let i=k.ff;i<n;i++){const x=(K.ax[i]+K.zx[i])*.5*q+k.n,y=(K.ay[i]+K.zy[i])*.5*q,m=Math.hypot(K.zx[i]-K.ax[i],K.zy[i]-K.ay[i]),f=v=>M.fbm(v[0],v[1],2,.6),A_=Math.min(95,20+m*.24)/e;K.ex[i]=(f([x,y+e])-f([x,y-e]))*A_;K.ey[i]=-(f([x+e,y])-f([x-e,y]))*A_}k.ff=n}
  if(k.t>FLUG+.35){k.ph='steht';k.t=0}return}
 if(k.ph==='steht'){if(k.t>STEHT)loese();return}
 if(k.ph==='faellt'){for(let i=0;i<k.N;i++){if((K.d[i]-=dt)>0)continue;const w=wind(K.x[i],K.y[i]);K.v[i]+=(190-K.v[i]*1.3)*dt;K.u[i]+=(w[0]*2.2-K.u[i])*1.4*dt;K.x[i]+=K.u[i]*dt;K.y[i]+=K.v[i]*dt}if(k.t>k.ende)weg0()}}
/* The picture falls apart again: from below, each pixel a little later than its neighbour. eilig when the person does something else. */
function loese(eilig){const k=Ka;if(!k||k.ph==='faellt')return;for(const z of S)z.ruf=0;if(!an()||k.ph==='platz'||k.ph==='ruf'&&!k.da){weg0();return}const f=eilig?.35:1,s=k.ph==='steht'||k.ph==='flug'&&k.t>FLUG;k.vor=k.ph;if(!s)for(let i=k.da;i<k.N;i++)K.x[i]=-99;
 for(let i=0;i<k.N;i++){if(s){K.x[i]=K.zx[i];K.y[i]=K.zy[i]}K.u[i]=K.v[i]=0;K.d[i]=s?(.15+.9*(1-(K.zy[i]-k.y)/k.h)+.5*r())*f:r()*.2}k.ph='faellt';k.t=0;k.ende=(s?2.7:1.5)*(eilig?.72:1);k.f=f;k.s=s}
function zeichneKarte(){const k=Ka;if(!k||!ag||k.ph==='platz')return;const q=ag,s0=clamp(k.w/200,.62,1.15);q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.clearRect(0,0,Ar.width,Ar.height);q.setTransform(Dk,0,0,Dk,-k.ox*Dk,-k.oy*Dk);
 const legt=(a)=>{q.globalAlpha=a;q.drawImage(k.bild,k.x-k.rand,k.y-k.rand,k.w+2*k.rand,k.h+2*k.rand);q.globalAlpha=1},px=(x,y,s)=>{if(belegt(x,y))return;q.fillRect(Math.round(x/RP)*RP-s/2,Math.round(y/RP)*RP-s/2,s,s)};
 if(k.ph==='steht'){const t=k.t;legt(an()?.93+.07*Math.sin(t*1.7):1);if(an()){/* a few points of the line flare up */q.fillStyle=TON[0];const n=26;for(let i=0;i<n;i++){const u=t*1.3+i/n,j=(M.halton((Math.floor(u)*n+i)%4096+1,2)*Math.min(k.N,1500))|0,a=Math.sin((u%1)*Math.PI);if(belegt(K.zx[j],K.zy[j]))continue;q.globalAlpha=a*.9;q.fillRect(K.zx[j]-1.4,K.zy[j]-1.4,2.8,2.8)}}q.globalAlpha=1;return}
 if(k.ph==='flug'){const t=k.t;if(t>FLUG){const u=clamp((t-FLUG)/.35);legt(u);if(u>=1)return;q.globalAlpha=1-u}else if(k.bild){q.fillStyle=Look.f.dunkel;q.globalAlpha=.8*weich(t/1.4);if(!Rs)q.fillRect(k.x,k.y,k.w,k.h);else for(let j=k.y/ZL|0;j*ZL<k.y+k.h;j++){let a=-1;for(let i=k.x/ZL|0;i*ZL<=k.x+k.w;i++){const f=i*ZL<k.x+k.w&&!Rs.h[j*Rs.gw+i];if(f&&a<0)a=i;if(!f&&a>=0){q.fillRect(a*ZL,j*ZL,(i-a)*ZL,ZL);a=-1}}}q.globalAlpha=1}
  /* twice over the pixels: those on the way are violet, where one lands it turns white for a moment and then has the tone of its line */
  const DA=1.25;for(let g=0;g<6;g++){const w=[1,.5,.25][g%3],r_=[1.8,1.45,1.15][g%3]*s0;q.fillStyle=TON[g<3?[1,2,3][g]:[0,1,3][g-3]];for(let i=0;i<k.ff;i++){if(K.g[i]!==w)continue;const u=(t-K.d[i])/DA;if(u>=1!==g>2)continue;if(u>=1){const x=K.zx[i],y=K.zy[i];if(!belegt(x,y)){const s=u<1.12?r_+1.2:r_;q.fillRect(x-s/2,y-s/2,s,s)}continue}const e=M.einaus(u),b=u>0?Math.sin(Math.PI*e):0;px(K.ax[i]+(K.zx[i]-K.ax[i])*e+K.ex[i]*b,K.ay[i]+(K.zy[i]-K.ay[i])*e+K.ey[i]*b,2)}}
  q.fillStyle=TON[1];for(let i=k.ff;i<k.N;i++)px(K.ax[i],K.ay[i],2);q.globalAlpha=1;return}
 if(k.ph==='faellt'){if(k.s){const a=1-k.t/(.7*k.f);if(a>0)legt(a)}for(let g=0;g<4;g++){q.fillStyle=TON[g+(g>1?1:0)];q.globalAlpha=[1,.8,.55,.3][g];for(let i=0;i<k.N;i++){if(K.x[i]<0)continue;const a=-K.d[i],b=a<0?K.g[i]===1?0:1:Math.min(4,(K.g[i]===1?0:1)+a*2.9|0);if(b===g)px(K.x[i],K.y[i],a>.05||!k.s?2:1.7*s0)}}q.globalAlpha=1;return}
 /* cloud: blocks at first, single pixels soon */
 for(let g=0;g<3;g++){q.fillStyle=TON[g];for(let i=g;i<k.da;i+=3){const s=K.s[i]===2&&K.d[i]<.45?5:2;px(K.x[i],K.y[i],s)}}}

/* ==================== Frames ==================== */
const verdeckt=()=>typeof Linsen!=='undefined'&&!!Linsen.offen;
function bau(){const d=Math.min(devicePixelRatio||1,Look.handy()?1.15:1.5),neu_=d!==D||!A.length||bau.f!==Look.f;D=d;B=innerWidth;H=innerHeight;rain.width=Math.round(B*D);rain.height=Math.round(H*D);if(neu_)vorrat();bau.f=Look.f;weg0();
 S=[];T.n=0;E=[];ST=[];mess=null;gemessen='';wannM=-9;scroll0=scrollY;letzt=null;potential();SCHICHT.forEach((L,l)=>{for(let i=wieviele(L);i--;){const z={l};S.push(z);neu(z,true);z.a=1;z.dicht=schleier(z.x,z.y,l)}});if(an())male(jetzt());else ruhe()}
/* Without motion: one picture. Signs stand in the air, and at some edges below them others have just broken; every heap is caught at another moment. */
function ruhe(){if(!A.length||Look.id!=='arkan')return;zeit=44.2;r=M.rng(1909);potential();T.n=0;E=[];S.forEach(z=>{neu(z,true);z.a=1;z.w*=.8;z.dicht=schleier(z.x,z.y,z.l)});for(const _ of messen());gemessen=merkmal();scroll0=scrollY;let n=0;
 const L=S.filter(z=>z.l).sort((a,b)=>a.id-b.id);for(const z of L){if(n>=(Look.handy()?6:13))break;let s=null,d=240;for(const q of ST){if(q.r||q.rand){const y=q.r?Math.abs(z.x-q.cx)<q.r*.8?q.cy-Math.sqrt(q.r*q.r-(z.x-q.cx)**2):1e9:z.x>q.x0&&z.x<q.x1?grat(q,z.x):1e9;if(y>z.y&&y-z.y<d){d=y-z.y;s=q}}else if(z.x>q.x0&&z.x<q.x1&&q.y>z.y&&q.y-z.y<d&&!E.some(e=>Math.hypot(e.x-z.x,e.y-q.y)<90)){d=q.y-z.y;s=q}}
  if(!s)continue;const y=z.y+d;let nx=0,ny=-1;if(s.r){nx=(z.x-s.cx)/s.r;ny=(y-s.cy)/s.r}else if(s.rand){const m=neigung(s,z.x),l=Math.hypot(1,m);nx=m/l;ny=-1/l}z.y=y-z.s*.3;z.vy=z.vt;zerschelle(z,s,z.x,y,nx,ny);neu(z,true);z.a=1;z.dicht=schleier(z.x,z.y,z.l);n++;const k=1+(n*5)%7;for(let i=0;i<k;i++)fliege(.045)}
 E=E.slice(-3).map(e=>({...e,a:.2}));zeichne();letzt=null}
const merkmal=()=>{const m=$('main');return[P.S.v,B,H,Math.round(scrollY/40),m?.offsetHeight,m?.offsetWidth,$$('dialog[open]').length,P.rev,typeof Karte!=='undefined'&&Karte.mass?Karte.mass.yaw+Karte.mass.zoom+Karte.mass.pitch:0].join()};
/* One frame at the time t in seconds */
function male(t){if(!A.length)return;const a=performance.now();if(!an()){zeichne();zeichneKarte()}else{const dt=letzt===null?.04:clamp(t-letzt,0,.08);letzt=t;zeit+=dt;bild++;gelten();falle(dt);fliege(dt);if(jetzt()-schau0>.2){schau0=jetzt();schau()}karte(dt);zeichne();zeichneKarte()}dauer+=(performance.now()-a-dauer)*.08;Look.regen=dauer}
/* How long the next frame may wait: behind a lens little of the rain is visible */
const takt=()=>Ka?40:verdeckt()||Look.handy()&&!grenzen()?160:40;
/* Without motion nobody calls male(), so the picture follows events: a short chain of looks after each of them, then silence again */
let kette=null;function blick(){kette=null;if(an()||Look.id!=='arkan'||document.hidden)return;const j=jetzt();if(!Ka&&merkmal()!==gemessen)ruhe();if(Look.spar){if(Ka){weg0()}return}schau();for(let i=0;i<400&&Ka?.ph==='platz';i++)karte(0);if(Ka?.ph==='steht'){if(!Ka.seit)Ka.seit=j;if(j-Ka.seit>STEHT||jetzt()-Zg.tipp<1)weg0();else zeichneKarte()}if(Ka||Hl.key&&j-Zg.laut<45)kette=Look.spaeter(blick,Ka?500:900)}
const rege=()=>{if(Look.id!=='arkan')return;Zg.laut=jetzt();if(!an()&&!kette)kette=Look.spaeter(blick,460)};
{const auf={passive:true,capture:true},on=(e,f)=>addEventListener(e,f,auf);
 on('pointermove',e=>{if(Math.hypot(e.clientX-Zg.x,e.clientY-Zg.y)>4){Zg.x=e.clientX;Zg.y=e.clientY;Zg.t=jetzt();const k=Ka;if(k&&(k.ph==='steht'||k.ph==='flug')&&Zg.x>k.x&&Zg.x<k.x+k.w&&Zg.y>k.y&&Zg.y<k.y+k.h)loese(true)}Zg.maus=e.pointerType!=='touch';rege()});
 on('pointerdown',e=>{Zg.druck=1;Zg.maus=e.pointerType!=='touch';Zg.x=e.clientX;Zg.y=e.clientY;Zg.t=jetzt();loese(true);rege()});for(const n of['pointerup','pointercancel','dragend'])on(n,()=>{Zg.druck=0;Zg.t=jetzt()});
 on('keydown',e=>{if(e.target.matches?.(TEXTFELD)){Zg.tipp=jetzt();loese(true)}Zg.maus=0;rege()});on('scroll',e=>{if(Ka&&(e.target===document||e.target.contains?.(document.elementFromPoint(Ka.mx,Math.min(H-2,Ka.my+4)))))loese(true);rege()});for(const n of['focusin','click','change'])on(n,rege);
 document.documentElement.addEventListener('pointerleave',()=>{Zg.maus=0});addEventListener('resize',()=>{if(Look.id==='arkan'&&A.length&&(innerHeight!==H||innerWidth!==B)&&(!Look.handy()||innerWidth!==B))bau()});P.hook('draw','',()=>{if(Ka&&(Ka.v!==P.S.v||Ka.rev!==P.rev)&&(!an()||Look.handy()))weg0();rege()});Look.neu(()=>{if(Look.id!=='arkan'||Look.spar)weg0()})}
/* For tests and pictures: the card n beside the element e, without waiting */
function zeig(n,um=false,e=null){weg0();const r=e?kasten(e):Zn;if(!r)return false;Zn={x0:Math.max(0,r.x0),x1:Math.min(B,r.x1),y0:Math.max(6,r.y0),y1:Math.min(H,r.y1)};Hl={...Hl,maus:0,k2:'zeig',r};beginne(n,um);if(!an()){for(let i=0;i<900&&Ka?.ph==='platz';i++)karte(0);if(Ka)Ka.seit=jetzt();zeichneKarte()}return!!Ka}
return{bau,male,takt,ruhe,lage,wahl,zeig,transport,was,wind,BILDER,SCHICHT,T,K,get S(){return S},get ST(){return ST},get zone(){return Zn},get karte(){return Ka},get marke(){return Hl}}})();
