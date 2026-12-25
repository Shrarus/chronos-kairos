'use strict';
/* Dust: thousands of soft dots, computed straight into an image field. Eye, terrain and horizon of the arcane rain are made of it.
   Staub.rgb(color) → [r,g,b]; new Staub.Feld(deckend) with mass(w,h,D), p(x,y,r,R,G,B,strength) in CSS pixels and in(g,x,y). s(…) like p, but coarse and quick (only deckend, D 1).
   deckend: black ground, light adds up. Otherwise transparent, the opacity adds up. */
const Staub=(()=>{
const C=new Map(),q=document.createElement('canvas');q.width=q.height=1;const pg=q.getContext('2d',{willReadFrequently:true});
const rgb=f=>{let r=C.get(f);if(!r){if(C.size>400)C.clear();pg.fillStyle='#000';pg.fillRect(0,0,1,1);pg.fillStyle=f;pg.fillRect(0,0,1,1);const d=pg.getImageData(0,0,1,1).data;r=[d[0],d[1],d[2]];C.set(f,r)}return r};
const misch=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
class Feld{
 constructor(deckend=false){this.deckend=deckend;this.w=this.h=0;this.D=1}
 mass(b,h,D){const W=Math.max(1,Math.round(b*D)),H=Math.max(1,Math.round(h*D));this.D=D;
  if(W!==this.w||H!==this.h){this.w=W;this.h=H;this.bild=new ImageData(W,H);this.d=this.bild.data;this.u=new Uint32Array(this.d.buffer)}
  this.u.fill(this.deckend?0xff000000:0);return this}
 p(x,y,r,R,G,B,a){
  const D=this.D,w=this.w,d=this.d;x*=D;y*=D;r*=D;if(r<.5){a*=4*r*r;r=.5}if(a<.012)return;
  const q=r+.5,qq=q*q,x0=Math.max(0,Math.ceil(x-q-.5)),x1=Math.min(w-1,Math.floor(x+q-.5)),y0=Math.max(0,Math.ceil(y-q-.5)),y1=Math.min(this.h-1,Math.floor(y+q-.5));
  for(let j=y0;j<=y1;j++){const dy=j+.5-y,d2=dy*dy;let i=(j*w+x0)*4;
   for(let k=x0;k<=x1;k++,i+=4){const dx=k+.5-x,e=dx*dx+d2;if(e>=qq)continue;const n=q-Math.sqrt(e),v=n>=1?a:a*n;
    if(this.deckend){d[i]+=R*v;d[i+1]+=G*v;d[i+2]+=B*v}
    else{const o=d[i+3],m=v*255,s=o+m,u=o?m/s:1;d[i]+=(R-d[i])*u;d[i+1]+=(G-d[i+1])*u;d[i+2]+=(B-d[i+2])*u;d[i+3]=s}}}}
 /* Quick version for moving pictures at one pixel per point: the dot is spread over four pixels */
 s(x,y,r,R,G,B,a){const w=this.w;x-=.5;y-=.5;const i=x|0,j=y|0;if(i<0||j<0||i>=w-1||j>=this.h-1)return;const d=this.d,u=x-i,v=y-j,k=(j*w+i)*4,l=k+w*4;a*=r*r*3.4;if(a>1.6)a=1.6;
  let q=a*(1-u)*(1-v);d[k]+=R*q;d[k+1]+=G*q;d[k+2]+=B*q;q=a*u*(1-v);d[k+4]+=R*q;d[k+5]+=G*q;d[k+6]+=B*q;q=a*(1-u)*v;d[l]+=R*q;d[l+1]+=G*q;d[l+2]+=B*q;q=a*u*v;d[l+4]+=R*q;d[l+5]+=G*q;d[l+6]+=B*q}
 in(g,x=0,y=0){g.putImageData(this.bild,x,y)}
}
/* Area seal: name traced on the magic square of order 5, mirrored at the axis, with a staff. Same name, same sign, in the eye and on the peaks. */
const S=new Map(),siegel=n=>{let s=S.get(n);if(!s){const L=Mathe.siegel(n,5,6).map(([x,y])=>[(x+1)/2,y]),x1=Math.max(...L.map(e=>e[0]))||1,ys=L.map(e=>e[1]),y0=Math.min(...ys),y1=Math.max(...ys);s=L.map(([x,y])=>[x/x1*.86,y1>y0?((y-y0)/(y1-y0)*2-1)*.92:0]);S.set(n,s)}return s};
function zeichne(g,n,x,y,r,farbe,hell,lw=1.2){const L=siegel(n);g.lineWidth=lw;g.lineJoin=g.lineCap='round';g.setLineDash([]);g.strokeStyle=farbe;for(const s of[-1,1]){g.beginPath();L.forEach(([a,b],k)=>k?g.lineTo(x+s*a*r,y+b*r):g.moveTo(x+s*a*r,y+b*r));g.stroke()}
 g.beginPath();g.moveTo(x,y-r*1.18);g.lineTo(x,y+r*1.18);g.stroke();g.fillStyle=hell;g.beginPath();g.arc(x,y-r*1.18,Math.max(1.1,r*.17),0,Math.PI*2);g.fill()}
return{rgb,misch,Feld,siegel,zeichne}})();
/* Anomaly: the Julia set on the horizon and in the pupil. Its parameter c comes from the plan:
   share of steps with a deadline that were done on time, among all that were done late or are overdue, smoothed after Laplace (k+1)/(n+2).
   Above one half, c lies inside the cardioid: the set is connected. Below, it falls apart into dust. Without a past, c lies exactly on the edge. */
const Anomalie=(()=>{
const M=Mathe,W0=M.TAU/M.PHI;
const stand=()=>P.memo('anomalie',()=>{let gut=0,n=0;for(const x of P.steps()){if(x.st==='fertig'){if(!x.e||!x.d)continue;n++;if(x.d<=x.e)gut++}else if(P.late(x))n++}
 const p=(gut+1)/(n+2);return{gut,n,p,faktor:p>=.5?1-.075*(2*p-1):1+.15*(1-2*p)}});
const c=t=>{const s=stand();return M.kardioide(W0+.010*Math.sin(t*.17),s.faktor+.007*Math.sin(t*.11+1))};
/* Inverse iteration: every point of the set has two preimages ±√(z−c). After s stages 2^s points, each keeps its address and moves continuously with c. */
function rand(cr,ci,s,A){let a=1-4*cr,b=-4*ci,m=Math.hypot(a,b),x=(1+Math.sqrt((m+a)/2))/2,y=(b<0?-1:1)*Math.sqrt(Math.max(0,(m-a)/2))/2,n=1;A[0]=x;A[1]=y;
 for(let l=0;l<s;l++){for(let k=n-1;k>=0;k--){const u=A[2*k]-cr,v=A[2*k+1]-ci,r=Math.sqrt(u*u+v*v),p=Math.sqrt((r+u)/2),q=(v<0?-1:1)*Math.sqrt(Math.max(0,(r-u)/2));A[4*k]=p;A[4*k+1]=q;A[4*k+2]=-p;A[4*k+3]=-q}n*=2}return n}
/* Forward orbits inside: rings around the fixed point. Outside the cardioid they run away, then the rings stay empty. */
function innen(cr,ci,bahnen,schritte,A){const a=1-4*cr,b=-4*ci,m=Math.hypot(a,b),fx=(1-Math.sqrt((m+a)/2))/2,fy=-(b<0?-1:1)*Math.sqrt(Math.max(0,(m-a)/2))/2;let n=0;
 for(let j=0;j<bahnen;j++){const s=(j+.7)/(bahnen+.4);let x=fx*(1-s),y=fy*(1-s);for(let k=0;k<schritte;k++){const u=x*x-y*y+cr;y=2*x*y+ci;x=u;if(x*x+y*y>3)break;A[2*n]=x;A[2*n+1]=y;n++}}return n}
return{stand,c,rand,innen}})();
/* On the phone finger and tilt lead the gaze: Auge.schau(x,y), −1 to 1 */
const Auge={schau(){}};
/* Projection only. The instrument reads progress and dates from the current plan. */
{
const $=s=>document.querySelector(s),field=$('#field'),iris=$('#iris'),orbit=$('#orbit'),ctx=iris.getContext('2d'),
      groups=[],pad=(n,k=2)=>String(n).padStart(k,'0');
let counts=[],hues=[],progress=0,active=-1,t=0,w=0,h=0,unit=1,visible=false,raf=0,last=0;
/* The sectors, one per area: the first half on the left, the rest on the right. js/areas.js adds and removes them. */
const gehoert=new WeakSet(),sammle=()=>{groups.splice(0,groups.length,...document.querySelectorAll('.sector'));active=-1;counts=[];
 for(const el of groups)if(!gehoert.has(el)){gehoert.add(el);el.addEventListener('pointerenter',()=>{active=groups.indexOf(el);render()});el.addEventListener('pointerleave',()=>{active=-1;render()})}};
/* Place of an area on the ring: d direction, m areas on this side, z its row counted from the middle, a angle, b half the width of its arc, f how much closer the rows are than with three */
const LI=()=>Math.ceil(groups.length/2);
function platz(i){const L=LI(),li=i<L,m=li?L:groups.length-L,j=li?i:i-L,d=li?-1:1,z=j-(m-1)/2;return{d,z,a:(li?Math.PI:0)+d*z*2.52/m,b:.93/Math.max(1,L),f:3/m,letzt:m>1&&j===m-1}}
/* Twenty quarters, the first is the current one. Overdue steps count there too. */
const qNr=d=>+d.slice(0,4)*4+Math.floor((+d.slice(5,7)-1)/3),qName=(i,s)=>{const n=q0+i;return'Q'+(n%4+1)+s+Math.floor(n/4)};let q0=0;
function update(){
 const L=P.steps(),O=L.filter(x=>x.st!=='fertig'),T=P.today(),end=P.addD(T,7),G=P.kids('').filter(x=>!P.parked(x));
 const hours=a=>P.fN(P.sum(a,x=>+x.h||0),1)+' h';
 const out=(sel,z)=>$(sel).textContent=z;
 progress=L.length?(L.length-O.length)/L.length:0;
 out('#totSteps',pad(L.length,3));out('#totGoals',pad(G.length));out('#totOpen',pad(O.length,3));out('#totDone',pad(L.length-O.length,3));out('#totHours',hours(O));
 out('#delta',pad(O.filter(x=>x.e>=T&&x.e<end).length));out('#ratio',Math.round(progress*100)+'%');
 const late=O.filter(P.late).length;out('#totLate',pad(late));$('#totLate').classList.toggle('alert',late>0);
 let high=1;q0=qNr(T);
 counts=groups.map(el=>{
   const k=el.dataset.sector,l=L.filter(x=>P.area(x)===k),o=l.filter(x=>x.st!=='fertig'),q=Array(20).fill(0);
   for(const x of o)if(x.e){const n=Math.max(0,qNr(x.e)-q0);if(n<20)q[n]++}
   high=Math.max(high,...q);el.querySelector('strong').textContent=P.AREA[k];
   const num=el.querySelector('.snum'),sub=document.createElement('span');sub.textContent=' / '+pad(l.length);num.replaceChildren(pad(o.length),sub);
   const goals=G.filter(x=>P.area(x)===k).length;el.querySelector('.sdata').textContent=pad(goals)+' / '+hours(o);
   el.querySelector('.cipher').textContent=pad(o.length.toString(2),8)+' : '+pad(l.length.toString(2),8);el.setAttribute('aria-label',P.AREA[k]+': '+o.length+' of '+l.length+' steps open, '+hours(o)+' remaining effort');
   return {n:o.length, q};
 });
 groups.forEach((el,j)=>{
   const plot=el.querySelector('.splot');plot.replaceChildren(...counts[j].q.map((v,i)=>{
    const bit=document.createElement('span');bit.style.setProperty('--size',(v/high*100)+'%');bit.title=qName(i,' / ')+' · '+v+' open';if(v)bit.className='filled';return bit
   }));
 });
 phase=-1;field.hidden=P.S.v!=='schlachtfeld';document.body.classList.toggle('atWar',!field.hidden);size();run();
}
function clock(){
 const d=new Date();$('#clock').textContent=d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit'});$('#stamp').textContent=P.fD(P.today())+' / W'+P.kw(P.today()).slice(-2);
}
const TAU=Math.PI*2;
function size(){
 const W=orbit.clientWidth,H=orbit.clientHeight;if(!W||!H)return;
 const D=Math.min(devicePixelRatio||1,2);
 if(w!==W||h!==H||D!==unit){w=W;h=H;unit=D;iris.width=Math.round(w*D);iris.height=Math.round(h*D)}
 hues=groups.map(e=>getComputedStyle(e).color);
 render();
}
let phase=-1;
function elFocus(i){return groups[i].getAttribute('aria-pressed')==='true'}
function render(){
 if(!w||!h||field.hidden||typeof Linsen!=='undefined'&&Linsen.offen)return;
 const index=Math.floor(t/3)%20;
 if(phase!==index&&counts.length){
   phase=index;groups.forEach((g,i)=>{
    const bits=g.querySelectorAll('.splot span');g.querySelector('.cursor')?.classList.remove('cursor');bits[phase]?.classList.add('cursor');
    const q=counts[i].q[phase];g.querySelector('.sphase').textContent=qName(phase,'/').replace('/20','/')+' > '+pad(q);
   })
 }
 if(w<130){klein();return}
 if(Look.id==='arkan'){arkan();return}
 const c=ctx,r=Math.min(h*.482,w*.474),scale=r/173,
   F=Look.f,a=F.augeA,b=F.augeB,red=F.augeRot;
 c.setTransform(unit,0,0,unit,0,0);c.clearRect(0,0,w,h);c.translate(w/2,h/2);c.scale(scale,scale);
 const dx=w/(2*scale),dy=h/(2*scale);
 function line(ps,color=a,alpha=.4,width=1){c.beginPath();for(const [x,y] of ps)c.lineTo(x,y);c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=alpha;c.stroke()}
 function arc(rad,color,alpha,width=1,start=0,end=TAU){c.beginPath();c.arc(0,0,rad,start,end);c.strokeStyle=color;c.lineWidth=width;c.globalAlpha=alpha;c.stroke()}
 function pol(rad,p){return [rad*Math.cos(p),rad*Math.sin(p)]}
 function label(text,x,y,col,opacity,sz=10){c.font=sz+'px "JetBrains Mono",Zeichen,monospace';c.textAlign='center';c.textBaseline='middle';c.globalAlpha=opacity;c.fillStyle=col;c.fillText(text,x,y)}
 const glow=c.createRadialGradient(0,0,10,0,0,176);glow.addColorStop(0,F.augeGlut[0]);glow.addColorStop(.64,F.augeGlut[1]);glow.addColorStop(1,F.augeGlut[2]);c.globalAlpha=.83;c.fillStyle=glow;c.fillRect(-180,-180,360,360);
 for(let i=0;i<groups.length;i++){
   const o=platz(i),dir=o.d,ang=o.a,b2=o.b,clr=hues[i],p=pol(153,ang),q=pol(171,ang),z=o.z*o.f*dy*(h<360?.46:.60),m=dir*dx,lit=i===active||elFocus(i);
   line([p,q,[m*.85,z],[m,z]],clr,lit?.98:.45,lit?2:1);
   arc(158,clr,.16,6,ang-b2,ang+b2);arc(158,clr,lit?1:.78,6,ang-b2,ang-b2+2*b2*(counts[i]?.n||0)/Math.max(1,...counts.map(e=>e.n)));
   const f=(t*.23+i*.16)%1;label('+',q[0]+(m*.85-q[0])*f,q[1]+(z-q[1])*f,clr,.93,13);
   if(scale>.74)label(pad(i+1),q[0]-dir*6,q[1]+(o.z<0?10:-10),clr,1,11);
   /* The line transmits the number of open steps as a binary number. */
   const bits=(counts[i]?.n||0).toString(2).padStart(8,'0'),width=Math.abs(m-q[0]);
   if(width>74&&scale>.72){
     for(let k=0;k<bits.length;k++){const sc=(k+.5)/bits.length;
       label(bits[k],q[0]+(m-q[0])*sc,z+(o.letzt?-12:12),clr,lit?.85:.22+.5*Math.pow(Math.max(0,Math.cos((sc-f)*TAU)),6),10)}
   }
 }
   /* Eyepiece. Stretched bands turning against each other, with readable sector values. */
 for(let i=0;i<2;i++){
  const path=[];
  for(let k=0;k<=250;k++){
   const v=k/250*TAU;
   path.push(pol(144+Math.sin(v*36+i*Math.PI+t*.44)*10,v))
  }
  line(path,b,.32,.6)
 }
 for(let k=0;k<16;k++){
   const p=TAU*k/16-t*.07,q=pol(82,p);
   line([pol(78,p-.044),q,pol(78,p+.044),pol(96,p),pol(78,p-.044)],k%4?a:red,.68,.9)
 }
 for(let side of [-1,1]){
  const n=side===1?LI():0,m=side===1?groups.length-LI():LI();
  for(let j=0;j<m;j++){
   const z=(j-(m-1)/2)*3/m*dy*.63,space=dx*.98-Math.sqrt(Math.max(0,164**2-z**2))-8;
   if(space<33)continue;
   for(let k=0;k<Math.floor(space/6);k++){
    const x=side*(dx*.98-k*6),v=counts[n+j]?.q[k%20]||0;
    label(v===0?'.':String(v),x,z-10,hues[n+j],.65,8);
    line([[x,z+4],[x,z+5+Math.min(18,v*2)]],hues[n+j],.56,2)
   }
  }
 }

 /* Two guilloche rings turning against each other and one sector seal per area */
 for(let i=0;i<180;i++){
  const p=TAU*i/180+t*.018,major=i%15===0;
  line([pol(146,p),pol(major?157:i%3===0?153:149,p)],major?b:a,major?.94:.52,major?1.5:.65)
 }
 for(let j=0;j<2;j++){
  const path=[];
  for(let i=0;i<=480;i++){const u=TAU*i/480;path.push(pol(113+7*Math.cos(24*u+(j?1:-1)*t*.63),u))}
  line(path,a,.53,.58)
 }
 for(let k=0;k<12;k++){
  const p=k*TAU/12-t*.029;
  arc(102,a,.62,.7,p+.027,p+TAU/12-.027);
  line([pol(106,p-.05),pol(97,p),pol(106,p+.05)],b,.67,.8);
  const mid=pol(101,p);c.save();c.translate(...mid);c.rotate(p);label(k%2?'×':'+',0,0,k%2?a:red,1,7);c.restore();
 }
 const nS=groups.length;for(let j=0;j<nS;j++){
  let p=j*TAU/nS+t*.048;const pts=[];
  for(let k=0;k<nS;k++){let u=p+TAU*k/nS;pts.push(pol(131,u))}
  if(!j&&nS>2)line([...pts,pts[0]],a,.39,.7);
  const mid=pol(132,p);c.save();c.translate(...mid);
  /* A chosen symbol stands upright in a disk of its own */
  if(P.bereich(groups[j].dataset.sector)?.zeichen){c.globalAlpha=1;c.fillStyle=F.dunkel;c.beginPath();c.arc(0,0,13,0,TAU);c.fill();c.strokeStyle=hues[j];c.lineWidth=.9;c.stroke();P.bmale(c,groups[j].dataset.sector,0,0,7.4,hues[j],b,1.25);c.restore();continue}
  c.rotate(p);c.fillStyle=Look.id==='arkan'?'#000':'#020906';c.globalAlpha=1;c.fillRect(-6,-6,12,12);
  line([[0,-7],[6,0],[0,7],[-6,0],[0,-7]],hues[j],.96,.9);label('•',0,0,hues[j],1,10);c.restore()
 }
 for(let side of [-1,1]){
  const y=side*72;line([[-28,y],[0,side*103],[28,y],[0,side*57],[-28,y]],a,.62,.7);
  for(let k=-15;k<=15;k++){const a0=k*.065;line([pol(67+Math.abs(k)*.25,side*Math.PI/2+a0),pol(87+10*Math.cos(k*1.6+t*.85),side*Math.PI/2+a0)],a,k%3?.26:.59,.62)}
 }

 for(let i=0;i<144;i++){const p=TAU*i/144;line([pol(141,p),pol(i%12?i%3?144:148:154,p)],i%12?a:b,i%12?.48:.93,i%12?1:1.6)}
 arc(139,a,.4);arc(132,a,.25);arc(111,a,.55);arc(106,a,.23);arc(145,a,.1);
 arc(136,b,.95,2,-Math.PI/2,-Math.PI/2+TAU*progress);
 for(let j=0;j<2;j++){
  const rot=t*(j?-.036:.04)+Math.PI/2;
  for(let i=0;i<3;i++){let p=rot+TAU*i/3;line([pol(130,p),pol(130,p+TAU/3)],a,.53,1.2)}
  for(let i=0;i<6;i++){let p=rot+i*TAU/6;line([pol(111,p),pol(111,p+TAU/6)],a,.22)}
 }
 const codes=counts.map((e,i)=>e.n.toString(2).padStart(8,'0')+' / '+pad(i+1)+' ').join('')||'0';
 for(let i=0;i<84;i++){
  const p=TAU*i/84-t*.045;c.save();c.rotate(p);label(codes[i%codes.length],0,-122,i%7?b:red,i%7?.62:.98,10);c.restore();
 }
 for(let i=0;i<4;i++){c.save();c.rotate(i*TAU/4);line([[-5,-168],[0,-151],[5,-168],[0,-164],[-5,-168]],red,.92,1.4);line([[0,-148],[0,-83]],a,.5);c.restore()}
  /* ASCII grid with a curved lid and a mechanical iris turning the other way */
 const blink=1-.93*Math.pow(Math.max(0,Math.cos(t*.56+2.6)),105),shift=5*Math.sin(t*.43)*Math.sin(t*.9)*(1-Math.abs(blick.zx)/16)+(blick.x+=(blick.zx-blick.x)*.14),pupil=10+1.4*Math.sin(t*1.32);
 const step=scale<.72?4.2:3.38,sy=step*1.5;
 c.textAlign='center';c.textBaseline='middle';c.font='600 '+(step*1.66)+'px "JetBrains Mono",Zeichen, monospace';
 for(let j=-Math.ceil(59/sy);j<=59/sy;j++){
  for(let i=-Math.floor(113/step);i<=113/step;i++){
   const X=i*step,Y=j*sy,frac=Math.abs(X)/113,H=blink*51*(1-Math.pow(frac,1.63)),edge=H-Math.abs(Y),R=Math.hypot(X-shift,Y),th=Math.atan2(Y,X-shift);
   if(edge < -2)continue;
   let ink=a,ch,alpha=1;
   if(edge<sy*.73){ch='@';ink=b}
   else if(R<12){ch=' '}
   else if(R<18){ink=red;ch='X'}
   else if(R<44){
    const val=.5+.22*Math.sin(th*32-t*1.9+R*.24)+.16*Math.sin(th*17+t*1.6)+.11*Math.cos(R*.69-t*2);
    ch=R>41?'@':'-:;+*x#%@@'[Math.floor(val*10)];ink=val>.6?b:a;alpha=.43+.57*val
   }else{
    const n=.4+.2*Math.cos(X*.13+Y*.29+t*.7)+.13*Math.sin(R*.37-t*.91)+.17*Math.cos(th*18-t*.71);
    ch=' .:;+x%=#@'[Math.floor(n*10)];alpha=Math.min(.91,.34+n*.61)
   }
   if(ch&&ch!==' '){c.globalAlpha=alpha;c.fillStyle=ink;c.fillText(ch,X,Y)}
  }
 }
 for(const s of [-1,1]){
  const contour=[];for(let i=-48;i<=48;i++){const x=i/48;contour.push([x*115,s*(1+blink*53*(1-Math.pow(Math.abs(x),1.63)))])}
  line(contour,b,.94,1.1);line(contour.map(([x,y])=>[x,y*1.115]),a,.4,.7);
 }
 c.save();c.scale(1,blink);c.translate(shift,0);
 arc(45,a,.95,.9);arc(40,b,.63,.6);arc(21,red,.88,1.35);
 for(let i=0;i<36;i++){const p=TAU*i/36+t*.15;line([pol(23,p),pol(i%3?34:39,p+.15)],b,.38,.55)}
 c.fillStyle=Look.id==='arkan'?'#000':'#010404';c.globalAlpha=1;c.beginPath();c.arc(0,0,16,0,TAU);c.fill();
 for(let i=0;i<9;i++){
   const q=TAU*i/9-t*.32;line([pol(16,q),pol(pupil,q+.5),pol(pupil,q+1.1)],red,.95,1.35)
 }
 c.shadowBlur=8;c.shadowColor=red;arc(5,red,1,3);label('+',0,-.3,F.augeKern,1,8);c.restore();
 c.globalAlpha=1;
}
/* ---------- Small eye ----------
   Instrument at the edge of the map on the phone. The same values, only what can be read at this size: ring of progress, one arc per area for its open steps,
   and the gaze, which follows the finger and the tilt. In the arcane rain the lines are dotted. */
function klein(){
 const c=ctx,F=Look.f,r=Math.min(w,h)/2-1.5,ark=Look.id==='arkan',{sin,cos,PI,abs}=Math;c.setTransform(unit,0,0,unit,0,0);c.clearRect(0,0,w,h);c.translate(w/2,h/2);c.lineCap='round';
 const v=c.createRadialGradient(0,0,r*.5,0,0,r+1);v.addColorStop(0,F.dunkel);v.addColorStop(.86,F.dunkel+'e8');v.addColorStop(1,F.dunkel+'00');c.fillStyle=v;c.beginPath();c.arc(0,0,r+1,0,TAU);c.fill();
 const bogen=(R,a,b,f,al,lw,d)=>{c.beginPath();c.arc(0,0,R,a,b);c.strokeStyle=f;c.globalAlpha=al;c.lineWidth=lw;c.setLineDash(d||[]);c.stroke();c.setLineDash([])},P0=ark?[.1,3]:null;
 const max=Math.max(1,...counts.map(e=>e.n));const nA=Math.max(1,groups.length);for(let i=0;i<nA;i++){const m=-PI/2+(i+.5)*TAU/nA,b=2.4/nA,lit=i===active||elFocus(i);bogen(r,m-b,m+b,hues[i]||F.a,.30,ark?1.6:2,P0);bogen(r,m-b,m-b+2*b*Math.max(.06,(counts[i]?.n||0)/max),hues[i]||F.a,lit?1:.95,lit?3:ark?2.4:2.4,ark?[.1,2.6]:null)}
 bogen(r-4.5,0,TAU,F.kante,.8,1.1,ark?[.1,2.6]:null);if(progress>0)bogen(r-4.5,-PI/2,-PI/2+TAU*progress,F.hell,.95,1.7,ark?[.1,2.5]:null);
 blick.x+=(blick.zx-blick.x)*.24;blick.y+=(blick.zy-blick.y)*.24;
 const k=(r-8)/115,lid=1-.95*Math.pow(Math.max(0,cos(t*.56+2.6)),105),gx=(5*sin(t*.43)*sin(t*.9)*(1-Math.min(1,abs(blick.zx)/16))+blick.x*2.6)*k,gy=(1.6*sin(t*.31)+blick.y*2.2)*k,hh=62*k*lid,bb=115*k;
 const lidlinie=q=>{c.beginPath();for(let i=-24;i<=24;i++){const x=i/24;c.lineTo(x*bb,q*hh*(1-Math.pow(abs(x),1.7)))}};
 c.save();c.beginPath();for(let i=-24;i<=24;i++){const x=i/24;c.lineTo(x*bb,-hh*(1-Math.pow(abs(x),1.7)))}for(let i=24;i>=-24;i--){const x=i/24;c.lineTo(x*bb,hh*(1-Math.pow(abs(x),1.7)))}c.closePath();c.globalAlpha=1;c.fillStyle=F.dunkel;c.fill();c.clip();
 /* Iris: golden angle, as in the large eye */
 const Ri=52*k,pup=(17+3*sin(t*.37))*k,n=130,HL=F.hell,A=F.augeA;for(let i=0;i<n;i++){const u=(i+.5)/n,R=Math.sqrt(pup*pup+(Ri*Ri-pup*pup)*u),p=i*M.GOLD+t*.05,wz=.5+.5*sin(R*2.2-t*1.25);c.globalAlpha=.35+.65*wz;c.fillStyle=wz>.72?HL:A;c.beginPath();c.arc(gx+R*cos(p),gy+R*sin(p),.55+.5*wz,0,TAU);c.fill()}
 c.globalAlpha=1;c.strokeStyle=F.augeRot;c.lineWidth=1.5;c.beginPath();c.arc(gx,gy,pup,0,TAU);c.stroke();c.fillStyle=F.augeKern;c.beginPath();c.arc(gx-pup*.2,gy-pup*.25,Math.max(.9,pup*.26),0,TAU);c.fill();c.restore();
 c.globalAlpha=1;for(const q of[-1,1]){lidlinie(q);c.strokeStyle=F.augeB;c.lineWidth=1.5;c.stroke()}
 c.globalAlpha=1;c.lineCap='butt'}
/* ---------- Arcane eye ----------
   Same data as the eye of the other looks: progress as a ring, what is overdue per area as an arc, open steps in binary, deadlines per quarter outside.
   Everything is made of dots. Behind it lies the {7,3} tiling of the hyperbolic plane, it shifts with the gaze (Möbius map). The iris is a phyllotaxis whose angle
   varies by a thousandth around the golden one, the white of the eye a quasicrystal of seven waves, the pupil the Julia set from the horizon. */
const M=Mathe,staub=new Staub.Feld(),rgb=Staub.rgb,misch=Staub.misch,blick={x:0,y:0,zx:0,zy:0},jul=new Float32Array(4096);
let pflaster=null;
function gitter(){if(pflaster)return pflaster;const l=[];for(const[a,b]of M.pflasterung(7,3,900)){const d=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.max(2,Math.round(d*64)),L=M.geodaete(a,b,n);for(let k=0;k<n;k++)l.push(L[k][0],L[k][1],k?0:1)}return pflaster=new Float32Array(l)}
function arkan(){
 const c=ctx,F=Look.f,r0=Math.min(h*.482,w*.474),s=r0/173,mx=w/2,my=h/2,dx=mx/s,dy=my/s,ps=Math.pow(s,.62),voll=s>.8,q=staub.mass(w,h,unit),
  A=rgb(F.a),HL=rgb(F.hell),RO=rgb(F.rot),KA=rgb(F.kante),HU=hues.map(rgb),ruhig=document.documentElement.dataset.mv!=='an',{sin,cos,PI,sqrt,abs,floor,hypot,atan2}=Math;
 const pt=(x,y,r,f,a)=>q.p(mx+x*s,my+y*s,r*ps,f[0],f[1],f[2],a),po=(r,w,g,f,a)=>pt(r*cos(w),r*sin(w),g,f,a);
 /* Gaze: wanders slowly, follows the pointer */
 blick.x+=(blick.zx-blick.x)*.14;blick.y+=(blick.zy-blick.y)*.14;
 const gx=5*sin(t*.43)*sin(t*.9)*(1-abs(blick.zx)/16)+blick.x,gy=1.6*sin(t*.31)+blick.y;
 const lid=1-.95*Math.pow(Math.max(0,cos(t*.56+2.6)),105),weit=.5+.5*sin(t*.37),pup=14.5+3.4*weit;
 const hoehe=x=>lid*54*(1-Math.pow(Math.min(1,abs(x)/115),1.7));
 const max=Math.max(1,...counts.map(e=>e.n)),nG=groups.length,OR=groups.map((_,i)=>platz(i)),winkel=i=>OR[i].a,an=i=>i===active||elFocus(i),irgend=active>=0||groups.some((_,i)=>elFocus(i));
 const med=Array.from({length:nG},(_,i)=>{const p=i*TAU/nG+t*.03+(nG%2?.5:1)*PI/nG;/* at rest none lies on a corner of the eye */return[112*cos(p),112*sin(p)]});
 /* 1 Hyperbolic tiling */
 {const G=gitter(),ax=.10*sin(t*.071)+gx*.006,ay=.10*cos(t*.053)+gy*.008,dr=t*.012,co=cos(dr),si=sin(dr),st=s>.5&&!voll?6:3;
  for(let k=0;k<G.length;k+=st){const u0=G[k]*co-G[k+1]*si,v0=G[k]*si+G[k+1]*co,nx=u0-ax,ny=v0-ay,ex=1-(ax*u0+ay*v0),ey=-(ax*v0-ay*u0),m=ex*ex+ey*ey,u=(nx*ex+ny*ey)/m*126,v=(ny*ex-nx*ey)/m*126,R=hypot(u,v);
   if(R>122||abs(v)<hoehe(u)+6||abs(v)<7&&abs(u)>108)continue;let frei=true;for(const e of med)if((u-e[0])**2+(v-e[1])**2<290){frei=false;break}if(!frei)continue;
   const kn=G[k+2]&&R<104,a=(.40+.26*(R/122))*(R>112?(122-R)/10:1);pt(u,v,kn?1.05:.55,kn?HL:A,kn?.8:a)}}
 for(let i=0;i<(voll?176:88);i++)po(124.5,TAU*i/(voll?176:88)-t*.02,.5,A,.55);
 /* 2 Rings: scale, progress, areas */
 const nT=voll?180:90;for(let i=0;i<nT;i++){const p=TAU*i/nT+t*.018,g=i%(nT/12)===0,m=i%(nT/60)===0;po(147,p,g?1.5:m?.95:.6,g?HL:A,g?.95:m?.6:.38);if(g)for(const r of[150,153])po(r,p,.8,A,.7)}
 const nP=voll?208:104;for(let i=0;i<nP;i++){const v=(i+.5)/nP,p=-PI/2+TAU*v,f=v<=progress;po(141,p,f?1.35:.6,f?HL:KA,f?.95:.8);if(f)po(138.6,p,.6,A,.6)}
 po(141,-PI/2+TAU*progress,2.4,RO,1);
 for(let i=0;i<nG;i++){const m=winkel(i),bb=OR[i].b,lit=an(i),bis=(counts[i]?.n||0)/max,n=Math.max(12,Math.round((voll?46:26)*bb/.31)),f=HU[i]||A,hf=misch(f,HL,lit?.75:.3);
  for(let k=0;k<n;k++){const v=(k+.5)/n,p=m-bb+2*bb*v,ja=v<=bis;for(let l=0;l<3;l++){const pp=p+(l%2?bb/n:0);po(155.5+l*2.9,pp,ja?(lit?1.35:1.15):.5,ja?hf:f,ja?(lit?1:.9):(irgend&&!lit?.22:.42))}}
  po(159,m-bb-.025,1.6,f,.9);po(159,m+bb+.025,1.6,f,.9)}
 /* 3 Binary ring: one section of eight bits per area, a large dot equals one */
 for(let i=0;i<nG;i++){const b=(counts[i]?.n||0).toString(2).padStart(8,'0').slice(-8),p0=winkel(i)-t*0,en=Math.min(1,OR[i].b/.31),lit=an(i);for(let k=0;k<8;k++){const p=p0+(k-3.5)*.072*en;po(131.8,p,b[k]==='1'?2.2*(.4+.6*en):.85,b[k]==='1'?misch(HU[i]||A,HL,lit?.8:.4):HU[i]||A,b[k]==='1'?1:.75)}for(const e of[-1,1])for(let l=-1;l<2;l++)po(131.8+l*2.6,p0+e*.33*en,.6,HU[i]||A,.8)}
 /* 4 White of the eye: quasicrystal. The phase runs, the pattern never repeats. */
 {const g=voll?3.7:5.4,ph=t*.45;for(let j=-Math.ceil(56/g);j<=56/g;j++){const y=j*g*.92;for(let i=-Math.ceil(116/g);i<=116/g;i++){const x=(i+(j&1)*.5)*g,H=hoehe(x),e=H-abs(y);if(e<3||hypot(x-gx,y-gy)<52)continue;
  const k=M.quasi((x-gx*.6)*.42,(y-gy*.6)*.42,7,ph),v=clamp01(.34+k*1.05),rand=Math.min(1,e/9);if(v<.12)continue;pt(x,y,.42+1.25*v,misch(A,HL,v*.75),(.22+.72*v)*(.5+.5*rand))}}}
 /* 5 Iris */
 {const n=voll?Math.min(1500,Math.round(860*Math.pow(s,.7))):420,Ri=49,dw=M.GOLD+.0011*sin(t*.083),d0=t*.05;
  for(let i=0;i<n;i++){const u=(i+.5)/n,R=sqrt(pup*pup+(Ri*Ri-pup*pup)*u),p=i*dw+d0,x=gx+R*cos(p),y=gy+R*sin(p);if(abs(y)>hoehe(x)-2)continue;
   const e=(R-pup)/(Ri-pup),wz=.5+.5*sin(R*.34-t*1.25),fa=.5+.5*cos(p*13+R*.12-t*.35),v=clamp01(.30+.42*fa*(1-e*.35)+.36*wz*e);
   const f=e<.16?misch(RO,HL,e/.16):misch(misch(HL,A,Math.min(1,e*1.5)),KA,clamp01((e-.62)*1.3)*(1-v));pt(x,y,.62+1.35*v*(.55+.6*sqrt(e)),f,.28+.72*v)}
  const nl=voll?150:80;for(let i=0;i<nl;i++){const p=TAU*i/nl-t*.04,x=gx+51.5*cos(p),y=gy+51.5*sin(p);if(abs(y)<hoehe(x)-1)pt(x,y,i%5?.75:1.5,i%5?A:HL,.9)}
  const ni=voll?64:40;for(let i=0;i<ni;i++){const p=TAU*i/ni+t*.09,x=gx+(pup-1.6)*cos(p),y=gy+(pup-1.6)*sin(p);if(abs(y)<hoehe(x)-1)pt(x,y,i%8?.85:1.6,RO,.95)}}
 /* 6 Pupil: the same Julia set as on the horizon */
 {const[cr,ci]=Anomalie.c(t),k=pup*.66,co=cos(t*.06),si=sin(t*.06),setz=(n,r,f,a)=>{for(let i=0;i<n;i++){const u=jul[2*i],v=jul[2*i+1],x=gx+(u*co-v*si)*k,y=gy+(u*si+v*co)*k;if(abs(y)<hoehe(x)-1)pt(x,y,r,f,a)}};
  setz(Anomalie.innen(cr,ci,s>1.5?16:11,s>1.5?64:28,jul),s>1.5?.36:.48,misch(A,RO,.35),.75);setz(Anomalie.rand(cr,ci,s>1.5?11:9,jul),s>1.5?.34:.40,HL,s>1.5?.45:.42)
  }
 /* 7 Lids and lashes. The lashes are rays of a superformula, 34 above and 34 below. */
 for(const v of[-1,1]){const n=voll?122:64;for(let i=0;i<=n;i++){const x=(i/n*2-1)*115,H=hoehe(x);pt(x,v*(H+.8),1.25,HL,.95);pt(x,v*(H*1.07+4),.65,A,.75)}
  for(let i=0;i<34;i++){const u=(i+.5)/34*2-1,x=u*96,H=hoehe(x)*1.07+7,L=(5+19*Math.pow(1-u*u,1.2))*(.72+.28*M.superformel(u*PI*1.5+t*.05,7,1.4,1.7,1.7)),nn=Math.max(2,Math.round(L/3.1));
   for(let k=0;k<nn;k++){const e=k/nn,X=x+u*18*e*(1+e*.6),Y=v*(H+L*e);if(hypot(X,Y)<106)pt(X,Y,1.05-.65*e,k===0?HL:A,.9-.62*e)}}}
 /* 8 Four hands and lines to the areas */
 for(let i=0;i<4;i++){const p=i*TAU/4;for(let k=0;k<7;k++)po(151+k*2.7,p,k===0?1.9:.75+(k>4?.35:0),RO,.95);for(const z of[-1,1])for(let k=1;k<4;k++)po(168-k*.2,p+z*k*.014,.8,RO,.75-.15*k)}
 const texte=[];
 for(let i=0;i<nG;i++){const o=OR[i],dir=o.d,ang=o.a,lit=an(i),m=dir*dx,f=HU[i]||A,z=o.z*o.f*dy*(h<360?.46:.60),x0=171*cos(ang),y0=171*sin(ang),xk=m*.85,d1=hypot(xk-x0,z-y0),d2=abs(m-xk),D=d1+d2,n=floor(D/(voll?3.4:5)),lauf=(t*.10+i*.16)%1;
  for(let k=0;k<n;k++){const v=k/n*D,x=v<d1?x0+(xk-x0)*v/d1:xk+dir*(v-d1),y=v<d1?y0+(z-y0)*v/d1:z,e=1-Math.min(1,abs(k/n-lauf)*9);pt(x,y,.55+1.5*e+(lit?.35:0),e>.2?misch(f,HL,e):f,(lit?.9:.42)+.5*e)}
  /* Deadlines per quarter: one column of dots per quarter, one dot per step, six at most */
  const zq=o.z*o.f*dy*.63,raum=dx*.985-sqrt(Math.max(0,166**2-zq**2))-10;if(raum>40&&counts.length)for(let k=0;k<Math.min(20,floor(raum/5.4));k++){const v=counts[i].q[k]||0,x=dir*(dx*.985-k*5.4),y=zq+(o.letzt?16:-9);pt(x,y+9,.5,f,.5);for(let l=0;l<Math.min(6,v);l++)pt(x,y+5.6-l*3.1,1.05,k===phase?HL:f,lit?1:.75)}
  if(voll&&D>70){texte.push([(counts[i]?.n||0).toString(2).padStart(8,'0'),x0,xk,z+(o.letzt?-11:12),HU[i]?hues[i]:F.a,lit])}}
 q.in(c);
 c.setTransform(unit,0,0,unit,0,0);c.translate(mx,my);c.scale(s,s);c.lineJoin=c.lineCap='round';
 {/* Calm black ground behind the eye */c.globalCompositeOperation='destination-over';const v=c.createRadialGradient(0,0,120,0,0,172);v.addColorStop(0,'#000000e8');v.addColorStop(.75,'#000000b8');v.addColorStop(1,'#00000000');c.globalAlpha=1;c.fillStyle=v;c.beginPath();c.arc(0,0,172,0,TAU);c.fill();c.globalCompositeOperation='source-over'}
 /* 9 Seals of the areas on a slow orbit */
 med.forEach((e,i)=>{const lit=an(i),col=hues[i]||F.a;c.globalAlpha=1;c.fillStyle='#000';c.beginPath();c.arc(e[0],e[1],14.5,0,TAU);c.fill();
  c.strokeStyle=col;c.globalAlpha=lit?1:.7;c.setLineDash([.1,2.9]);c.lineCap='round';c.lineWidth=1.3;c.beginPath();c.arc(e[0],e[1],14.5,0,TAU);c.stroke();c.globalAlpha=1;P.bmale(c,groups[i].dataset.sector,e[0],e[1],lit?8.6:7.6,lit?F.hell:col,F.hell,voll?1.15:1.6)});
 if(voll){c.font='500 11px "JetBrains Mono",Zeichen,monospace';c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<nG;i++){const{a,d,z:v}=OR[i];c.globalAlpha=1;c.fillStyle=an(i)?F.hell:hues[i]||F.a;c.fillText(pad(i+1),d*Math.min(dx-9,Math.abs(171*cos(a))+(v===0?13:9)),171*sin(a)+(v>0?12:-11))}
  for(const[b,x0,x1,y,f,lit]of texte){const br=abs(x1-x0);if(br<64)continue;c.fillStyle=f;for(let k=0;k<8;k++){c.globalAlpha=lit?1:b[k]==='1'?.85:.38;c.fillText(b[k],x0+(x1-x0)*(.33+.66*k/7),y)}}}
 c.globalAlpha=1}
const clamp01=v=>v<0?0:v>1?1:v;
field.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const b=orbit.getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/innerWidth,y=(e.clientY-b.top-b.height/2)/innerHeight;blick.zx=Math.max(-15,Math.min(15,x*42));blick.zy=Math.max(-7,Math.min(9,y*22))});
field.addEventListener('pointerleave',()=>{blick.zx=blick.zy=0});
Auge.schau=(x,y)=>{blick.zx=x*15;blick.zy=y*8};
function running(){return visible&&!field.hidden&&!document.hidden&&document.documentElement.dataset.mv==='an'&&!Look.spar}
function loop(ts){raf=0;if(!running())return;if(ts-last>60){t+=Math.min(.15,(ts-last)*.001);last=ts;render()}raf=Look.spaeter(loop,80)}
function run(){if(!running()){Look.halt(raf);raf=0}else if(!raf)raf=Look.spaeter(loop,0)}
/* Pointing at the ring: the area whose arc lies there lights up and its name appears as a tip. In the full view the panels beside the eye are missing, there this is the way to the names.
   platz(i) knows the middle of the arc, .42*f is half the angle that belongs to it */
const titel=orbit.title;
function ringBei(x,y){const R=Math.min(h*.482,w*.474),r=Math.hypot(x,y)/R,p=Math.atan2(y,x);if(w<130||r<.8||r>1.08)return-1;return groups.findIndex((_,i)=>{const{a,f}=platz(i);return Math.abs(Math.atan2(Math.sin(p-a),Math.cos(p-a)))<=.42*f})}
const ringAn=i=>{if(i===active)return;active=i;const n=counts[i]?.n;if(i<0){delete orbit.dataset.tip;orbit.title=titel}else{orbit.dataset.tip=P.AREA[groups[i].dataset.sector]+(n==null?'':'\n'+P.pl(n,'open step','open steps'));orbit.title=''}render()};
orbit.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const b=orbit.getBoundingClientRect();ringAn(ringBei(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2))});
orbit.addEventListener('pointerleave',()=>ringAn(-1));
sammle();P.hook('bereiche-neu','',()=>{sammle();size()});
new ResizeObserver(size).observe(orbit);
new IntersectionObserver(es=>{visible=es[es.length-1].isIntersecting;run()}).observe(orbit);
new MutationObserver(()=>{size();run()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-look','data-mv']});
field.addEventListener('toggle',()=>{size();run()});document.addEventListener('visibilitychange',run);Look.neu(run);
P.hook('draw','',update);clock();setInterval(()=>{if(!document.hidden)clock()},1000);document.fonts.ready.then(size);
}
