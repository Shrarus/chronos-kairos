'use strict';
/* Battlefield on the phone. map.js draws the terrain, this file everything a finger needs: marks, scale, gestures, the sentence at the top, the card from below.
   Upright, time runs into the depth: today lies in front, the end of the time range at the horizon. Side by side stand the areas. A red band is a period in which the steps
   need more hours than are free. Height is hours, the number in a mark is steps. */
{
const{$,h,set,act,hook,clamp,it}=P,I=Karte.innen,k=Karte.k,B=k.B,R=document.documentElement,zone=$('#theatre'),stage=$('#stage'),land=$('#land'),topo=$('#topo'),TAU=Math.PI*2,jetzt=()=>performance.now();
const bewegt=()=>R.dataset.mv==='an'&&!matchMedia('(prefers-reduced-motion:reduce)').matches,spuere=(a,s)=>P.mod.motion?.spuere?.(a,s),FH=new Map(),fH=v=>{const n=Math.round(v*10);let t=FH.get(n);if(!t){if(FH.size>900)FH.clear();FH.set(n,t=P.fN(v,1)+'\u00a0h')}return t},eins=(d)=>P.fDk(d);
const Hd=Karte.handy={oben:112,unten:0,fluss:false,puls:[],licht,male,finger,naeher,heim};
const MO='"JetBrains Mono",Zeichen,monospace',FT=()=>getComputedStyle(R).getPropertyValue('--ft')||'sans-serif';let ft='';

/* While a finger moves the map, rain, eye and lens bodies wait: everything goes into the movement */
{const t=Look.tempo;Look.tempo=()=>Hd.fluss?5:t()}

/* ==================== Marks ====================
   One mark per mountain. Marks that would touch become one with the sum of their steps, its ring shows how the areas share it. A tap on it goes closer until they come apart. */
let marken=[],texte=[],wahl=null;
const dringend=c=>c.alarm===2?2:c.alarm===1?1:0;
function sammle(){
 const W=Karte.mass.W,H=Karte.mass.H,L=I.orte.map(l=>({l,x:l.pin[0],y:l.pin[1],d:dringend(l.cell)})).filter(m=>m.x>4&&m.x<W-4&&m.y<H-Hd.unten+4&&m.y>Hd.oben-30);
 for(const m of L)m.y=Math.max(m.y,Hd.oben+18);
 L.sort((a,b)=>(b.l.cell===wahl)-(a.l.cell===wahl)||b.d-a.d||b.l.amt-a.l.amt);
 marken=[];for(const m of L){const g=marken.find(g=>Math.abs(g.x-m.x)<46&&Math.abs(g.y-m.y)<40&&!(g.l.cell===wahl));if(g){g.z.push(m.l);g.n+=m.l.cell.visible;g.h+=m.l.cell.hours;g.d=Math.max(g.d,m.d)}else marken.push({...m,z:[m.l],n:m.l.cell.visible,h:m.l.cell.hours})}
 Hd.puls=marken.filter(m=>m.d===2||m.l.cell===wahl).slice(0,8).map(m=>m.l)}
/* Red is only what is overdue or lies in a bottleneck, gold what is due within a week. Everything else has the color of its area. */
const ton=m=>m.d===2?Look.f.rot:m.d===1?Look.f.gold:I.modus==='front'?I.farben[m.l.i]:I.tinte(m.l.cell);
/* The anomaly is the sign of the Chronicle. On the phone all five lenses stand in the row below, so the sky stays free for the mountains. */
Hd.anomalie=()=>({x:-900,y:-900,s:.7});
const radius=m=>(m.z.length>1?15.5:13)+(m.n>99?3:0);
/* In the arcane rain the rings are made of dots, in the other looks of lines */
function licht(f,g){
 sammle();const F=Look.f,rgb=Staub.rgb,HL=rgb(F.hell),p=Hd.fluss?'s':'p';
 for(const m of marken){const r=radius(m),clr=ton(m),[px,py]=m.l.p,c=rgb(clr),da=m.l.cell===wahl;
  if(f){for(let y=m.y+r+2;y<py;y+=2.7)f[p](m.x,y,.8,c[0],c[1],c[2],.85);
   const R1=5+7*m.l.amt;for(let i=0;i<22;i++){const w=TAU*i/22;f[p](px+R1*1.5*Math.cos(w),py+R1*.62*Math.sin(w),.75,c[0],c[1],c[2],.75)}}
  else{g.globalAlpha=.8;g.strokeStyle=clr;g.lineWidth=1.2;g.beginPath();g.moveTo(m.x,m.y+r);g.lineTo(px,py);g.stroke();g.beginPath();g.ellipse(px,py,(5+7*m.l.amt)*1.5,(5+7*m.l.amt)*.62,0,0,TAU);g.stroke()}
  if(da&&f)for(let i=0;i<30;i++){const w=TAU*i/30;f[p](m.x+(r+5)*Math.cos(w),m.y+(r+5)*Math.sin(w),1,HL[0],HL[1],HL[2],1)}}
 if(g)g.globalAlpha=1}
const schrift=(g,s,w=500,m=false)=>{g.font=`${w} ${s}px ${m?MO:ft}`};
const frei=(x,y,w,h)=>!texte.some(q=>Math.abs(q[0]-x)<(q[2]+w)/2&&Math.abs(q[1]-y)<(q[3]+h)/2);
const zettel=(g,x,y,w,h,a=.78)=>{g.globalAlpha=a;g.fillStyle=Look.f.dunkel;g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,3);g.fill();g.globalAlpha=1};
function male(g){
 ft=ft||FT();const F=Look.f,{W,H}=Karte.mass;texte=[];ruhe=[];g.save();g.textBaseline='middle';g.setLineDash([]);
 for(const m of marken){const r=radius(m);texte.push([m.x,m.y,r*2+4,r*2+4])}
 (B.tief?skala:skalaQuer)(g,F,W,H);
 const be=Hd.be;for(const m of marken.slice().sort((a,b)=>a.y-b.y)){if(!be){marke(g,m,F);continue}
  /* During and after the quake: firm marks step back, weak ones show how many of their steps would fall */
  const n=m.z.reduce((s,l)=>s+(be.z[l.cell.i*I.N+l.cell.j]||0),0),q=Math.sin(m.x*.05+m.y*.021-be.w)*be.A*1.5;g.globalAlpha=1;g.save();g.translate(q*.4,q+(n?be.s*9:0));if(n&&be.s>.05){if(be.A>.3){g.translate(m.x,m.y);g.rotate(Math.sin(be.w*1.4+m.x)*.05*be.A);g.translate(-m.x,-m.y)}marke(g,{...m,n,d:2,z:[m.l]},F)}else{if(be.s>.05){marke(g,m,F);g.globalAlpha=.62*be.s;g.fillStyle=F.dunkel;g.beginPath();g.arc(m.x,m.y,radius(m)+3,0,TAU);g.fill();g.globalAlpha=1}else marke(g,m,F)}g.restore()}
 /* The largest mountains say how many hours they are */
 schrift(g,12,600,true);g.textAlign='left';let n=0;for(const m of marken.slice().sort((a,b)=>(b.l.cell===wahl)-(a.l.cell===wahl)||b.h-a.h)){if(n>=(k.zoom>1.4?12:5)||!m.h||Hd.be)break;const t=wertVon(m);if(!t)continue;const w=g.measureText(t).width+8,r=radius(m);
  for(const s of[1,-1]){const x=m.x+s*(r+w/2+2),y=m.y;if(x-w/2<54*(B.tief?1:0)||x+w/2>W-4||!frei(x,y,w,16))continue;zettel(g,x,y,w,17,.7);g.fillStyle=m.d===2?F.rot:F.hell;g.fillText(t,x-w/2+4,y+.5);texte.push([x,y,w,17]);n++;break}}
 g.restore()}
const wertVon=m=>{const z=I.modus;if(z==='enemy')return'';if(z==='elite')return m.z.length>1?'':P.fN(m.l.cell.val,1)+'×';return m.h?fH(m.h):''};
function marke(g,m,F){
 const r=radius(m),{x,y}=m,gruppe=m.z.length>1,clr=ton(m),da=m.l.cell===wahl;
 g.globalAlpha=1;g.fillStyle=F.dunkel;g.beginPath();g.arc(x,y,r+1.5,0,TAU);g.fill();
 if(m.d===2){/* Overdue or in a bottleneck: the only filled marks */g.fillStyle=F.rot;g.beginPath();if(gruppe)g.arc(x,y,r-3,0,TAU);else for(let i=0;i<4;i++)g.lineTo(x+(r+1)*Math.cos(i*TAU/4),y+(r+1)*Math.sin(i*TAU/4));g.closePath();g.fill()}
 g.lineWidth=2;if(gruppe){/* Ring: share of the areas in the steps */const A=new Map();for(const l of m.z)A.set(l.i,(A.get(l.i)||0)+l.cell.visible);let w=-TAU/4;const T=[...A].sort((a,b)=>a[0]-b[0]);for(const[i,n]of T){const d=TAU*n/m.n;g.strokeStyle=I.farben[i];g.beginPath();g.arc(x,y,r,w+(T.length>1?.07:0),w+d-(T.length>1?.07:0));g.stroke();w+=d}}
 else if(m.d!==2){g.strokeStyle=clr;g.beginPath();if(m.d===1){for(let i=0;i<4;i++)g.lineTo(x+(r+1)*Math.cos(i*TAU/4),y+(r+1)*Math.sin(i*TAU/4));g.closePath()}else g.arc(x,y,r-1,0,TAU);g.stroke()}
 if(da){g.strokeStyle=F.hell;g.lineWidth=1.6;g.beginPath();g.arc(x,y,r+4.5,0,TAU);g.stroke()}
 g.fillStyle=m.d===2?F.dunkel:F.hell;g.textAlign='center';schrift(g,m.n>99?11.5:13,700,true);g.fillText(String(m.n),x,y+.8)}

const kurzName=i=>I.NAMEN(i).replace(/^My (.)/,(_,b)=>b.toUpperCase());
/* ==================== Scale ====================
   Upright: dates and load of the periods at the left, what is missing at the right, areas along the front edge. */
let ruhe=[];
const last=p=>p.budget>0?p.load/p.budget:p.load>0?2:0;
function skala(g,F,W,H){
 const N=I.N,pr=I.project,Z=I.zeilen,mi=Z/2,ab=I.abschnitte,vorn=H-Hd.unten-2,rueck=I.modus==='elite',v=g.createLinearGradient(0,0,66,0);v.addColorStop(0,F.dunkel);v.addColorStop(.62,F.dunkel+'cc');v.addColorStop(1,F.dunkel+'00');g.fillStyle=v;const yo=Math.max(Hd.oben,pr(N+k.gang*0+.5,I.zeilen/2,0)[1]-10);g.fillRect(0,yo,66,vorn-yo+30);
 /* Areas */
 g.textAlign='center';const Y=[...Array(Z)].map((_,i)=>pr(k.gang-.35,i+.5,0)).map(q=>[q[0],Math.min(q[1]+6,vorn-15)]);
 /* The names stand on a dark strip, otherwise they drown in the dots of the first period */
 {const y0=Math.min(...Y.map(q=>q[1]))-34;Hd.boden=y0+12;const s=g.createLinearGradient(0,y0,0,y0+17);s.addColorStop(0,F.dunkel+'00');s.addColorStop(1,F.dunkel+'e8');g.fillStyle=s;g.fillRect(0,y0,W,H-y0)}
 /* More than six stand closer than their names are wide: then each has its number, and the chosen one its name on top of its neighbors */
 const weit=Z>1?Math.abs(Y[1][0]-Y[0][0]):W;schrift(g,11.5,600);const eng=Z>6&&Y.some((_,i)=>g.measureText(kurzName(i)).width>weit-4),br=eng?Math.min(56,weit):56,rand=eng?6:12;
 for(const i of[...Y.keys()].sort((a,b)=>(a===I.reihe)-(b===I.reihe))){const[x,y]=Y[i];if(x<rand||x>W-rand)continue;const an=I.reihe===i,t=eng&&!an?String(i+1).padStart(2,'0'):kurzName(i);texte.push([x,y,br+2,34]);
  ruhe.push({art:'bereich',i,x,y:y+4,w:br,h:44});g.globalAlpha=I.reihe<0||an?1:.45;P.bmale(g,I.bereiche[i],x,y-9,7,I.farben[i],F.hell,1.1);schrift(g,11.5,an?600:500);const w=g.measureText(t).width,tx=clamp(x,w/2+3,W-w/2-3);if(eng&&an)zettel(g,tx,y+8,w+8,15,1);g.fillStyle=an?F.hell:I.farben[i];g.fillText(t,tx,y+8);g.globalAlpha=1}
 let zuletzt=1e4;g.textAlign='left';
 ab.forEach((p,j)=>{const y=(pr(j+.5,mi,0)[1]);if(y>vorn+2||y<Hd.oben+4)return;const heiss=p.over&&!rueck,y2=pr(j+1.5,mi,0)[1],raum=zuletzt-y;
  if(raum<15&&!heiss||raum<13)return;zuletzt=y;const an=I.spalte===j;schrift(g,an||heiss?12:11.5,an||heiss?600:500);g.fillStyle=heiss?F.rot:an?F.hell:F.matt;g.globalAlpha=1;const t=I.kopf(p.a);g.fillText(t,8,y);const w=g.measureText(t).width;texte.push([8+w/2,y,w+6,15]);ruhe.push({art:'zeit',j,x:28,y,w:64,h:Math.max(24,y-y2)});
  /* Hours needed against hours free. The mark in the middle of the bar is “full”. */
  if(y-y2>25&&!rueck){const q=clamp(last(p),0,1.5),b=44;g.globalAlpha=.32;g.fillStyle=F.matt;g.fillRect(8,y+10,b,2);g.globalAlpha=1;g.fillStyle=heiss?F.rot:F.frei;g.fillRect(8,y+9.5,Math.max(1.5,b*q/1.5),3);g.fillStyle=F.hell;g.fillRect(8+b/1.5-.5,y+7,1,8)}
  if(heiss||I.modus==='supply'){const f=p.budget-p.load,s=heiss?(raum>30&&zuletzt>vorn-240?fH(-f)+' too much':'+'+fH(-f)):fH(f)+' free';schrift(g,11.5,600);const w=g.measureText(s).width+10,x=W-w/2-4,yy=[0,-17,-30,-44].map(d=>y+d).find(q=>frei(x,q,w,16));if(p.b>=P.today()&&yy){zettel(g,x,yy,w,17,.8);g.fillStyle=heiss?F.rot:F.frei;g.fillText(s,x-w/2+5,yy+.5);texte.push([x,yy,w,17])}}});}
/* Sideways time runs to the right as on the computer: dates along the front edge, areas at the left */
function skalaQuer(g,F,W,H){
 const N=I.N,pr=I.project,vorn=H-12,rueck=I.modus==='elite';let xz=-99;g.textAlign='center';
 I.abschnitte.forEach((p,j)=>{const q=pr(j+.5,I.rv(6.35),0),x=q[0],y=Math.min(q[1]+6,vorn),heiss=p.over&&!rueck,t=I.kopf(p.a);if(x<20||x>W-20)return;schrift(g,11.5,heiss?600:500);const w=g.measureText(t).width+8;if(x-xz<w+4&&!heiss)return;xz=x;zettel(g,x,y,w,16);g.fillStyle=heiss?F.rot:I.spalte===j?F.hell:F.matt;g.fillText(t,x,y+.5);texte.push([x,y,w,16]);ruhe.push({art:'zeit',j,x,y,w:Math.max(w,40),h:28});
  if(heiss||I.modus==='supply'){const f=p.budget-p.load,s=(heiss?'+':'')+fH(Math.abs(f))+(heiss?'':' free');if(p.b<P.today())return;const w2=g.measureText(s).width+8,yy=y-18;if(frei(x,yy,w2,15)){zettel(g,x,yy,w2,16);g.fillStyle=heiss?F.rot:F.frei;g.fillText(s,x,yy+.5);texte.push([x,yy,w2,16])}}});
 /* From eight on the rows are lower than a line of writing: number and sign, in two columns */
 g.textAlign='left';const eng=I.zeilen>7;for(let i=0;i<I.zeilen;i++){const q=pr(-.55,i+.5,0),an=I.reihe===i,name=eng&&!an?String(i+1).padStart(2,'0'):kurzName(i);schrift(g,11.5,an?600:500);const w=g.measureText(name).width+22,x=Math.max(6,q[0]-w-(eng&&i%2&&!an?w+4:0)),y=Math.min(q[1],vorn-18);if(y<Hd.oben||q[1]>vorn+30)continue;ruhe.push({art:'bereich',i,x:x+w/2,y,w:w+10,h:26});g.globalAlpha=I.reihe<0||an?1:.45;zettel(g,x+w/2,y,w+4,17,.6);P.bmale(g,I.bereiche[i],x+7,y,5.5,I.farben[i],F.hell,1);g.fillStyle=an?F.hell:I.farben[i];g.fillText(name,x+17,y+.5);texte.push([x+w/2,y,w,16]);g.globalAlpha=1}}

/* ==================== Camera ==================== */
let raf=0,ziel=null;const NAH=4.2,FERN=.8;
const halt=()=>{cancelAnimationFrame(raf);raf=0;ziel=null};
function grenzen(){const z=k.zoom,r=Math.max(0,z-1);k.zoom=clamp(z,FERN,NAH);k.x=clamp(k.x,-.52*r-.05,.52*r+.05);k.y=clamp(k.y,-.42*r-(blattH||Hd.be?.45:.04),.55*r+.05);k.yaw=clamp(k.yaw,B.y0-.62,B.y0+.62);k.pitch=clamp(k.pitch,.42,1.2)}
/* Glide to {x,y,zoom,yaw,pitch,gang} */
function fahre(z,ms=340,danach){halt();const von={};for(const n in z)von[n]=k[n];const setz=v=>{for(const n in z)k[n]=von[n]+(z[n]-von[n])*v};if(!bewegt()){setz(1);I.redraw();danach?.();return}
 const t0=jetzt();ziel=z;Hd.fluss=true;const geh=()=>{const t=Math.min(1,(jetzt()-t0)/ms),v=1-Math.pow(1-t,3);setz(v);if(t<1){raf=requestAnimationFrame(geh);Karte.zeichne()}else{raf=0;ziel=null;Hd.fluss=false;I.redraw();danach?.()}};raf=requestAnimationFrame(geh)}
/* Zoom so that the point under the finger stays where it is */
const umPunkt=(f,x,y,zoom=k.zoom,kx=k.x,ky=k.y)=>{const{W,H}=Karte.mass,z=clamp(zoom*f,FERN,NAH),q=z/zoom,x0=W*(B.mx+kx),y0=H*(B.my+ky);return{zoom:z,x:(x-(x-x0)*q)/W-B.mx,y:(y-(y-y0)*q)/H-B.my}};
function eng(z){const r=Math.max(0,z.zoom-1);z.x=clamp(z.x,-.52*r-.05,.52*r+.05);z.y=clamp(z.y,-.42*r-.04,.55*r+.05);return z}
function naeher(f,x=Karte.mass.W/2,y=Karte.mass.H*.55){const z=eng(umPunkt(f,x,y));if(z.zoom===k.zoom)return;spuere('tick');fahre(z)}
function heim(){wahl=null;zuKarte();if(I.offset){I.schiebe(-Math.round(I.offset*I.N));I.load()}fahre({yaw:B.y0,pitch:B.p0,zoom:1,x:0,y:0,gang:0})}

/* ==================== Fingers ====================
   One finger: along the time it walks through the periods, across it turns the map; close up it moves the map. Two fingers: closer, farther, turn, move. Twice: closer.
   Everything has a button as well: arrows, plus and minus, reset. */
const F=new Map();let eine=null,zwei=null,tipp=null;
/* Which period lies under this height of the screen? Inverse of the projection on the ground */
const periodeBei=y=>{const{H}=Karte.mass,sp=Math.sin(k.pitch),az=B.az*H*k.zoom*sp/.64,c=(y-H*(B.my+k.y))/az,q=Math.max(.02,1+4*B.pk*c),v=(Math.sqrt(q)-1)/(2*B.pk);return(v/(1.35*Math.sin(k.yaw))+1)*I.N/2+k.gang};
const stelle=(e)=>{const r=land.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
let rast=0;
function rasten(){const n=Math.round(k.gang);if(n!==rast){rast=n;spuere('tick')}}
/* What the finger has shifted becomes the new time range. Heavy work only after the movement. */
let offen=false;
function uebernimm(schwer=true){const n=Math.round(k.gang);if(n){const d=I.schiebe(n);k.gang-=d;if(d!==n)k.gang=0;rast=Math.round(k.gang);offen=true}if(schwer){if(offen){offen=false;I.load()}else I.redraw()}else if(n)I.profil()}
const grenzeZeit=g=>{const n=I.N,o=Math.round(I.offset*n),max=I.modus==='elite'?0:5*n;return clamp(g,-5*n-o,max-o)};
topo.addEventListener('pointerdown',e=>{if(!B.hand||e.button>0)return;halt();F.set(e.pointerId,stelle(e));try{topo.setPointerCapture(e.pointerId)}catch(_){}
 if(F.size===1){const p=F.get(e.pointerId);eine={...p,x0:p.x,y0:p.y,yaw:k.yaw,kx:k.x,ky:k.y,j:B.tief?periodeBei(p.y):0,g:k.gang,t:jetzt(),vx:0,vy:0,zug:false,lx:p.x,ly:p.y}}else{eine=null;tipp=null}
 Auge.schau?.(...augeZu(F.get(e.pointerId)))},true);
topo.addEventListener('pointermove',e=>{const f=F.get(e.pointerId);if(!B.hand||!f)return;const p=stelle(e);f.x=p.x;f.y=p.y;Auge.schau?.(...augeZu(p));if(F.size!==1||!eine)return;const z=eine,dx=p.x-z.x0,dy=p.y-z.y0;
 if(!z.zug){if(Math.hypot(dx,dy)<8)return;z.zug=true;z.x0=p.x;z.y0=p.y;z.j=B.tief?periodeBei(p.y):0;Hd.fluss=true;return}
 const t=jetzt(),d=Math.max(1,t-z.t);z.vx=.7*z.vx+.3*(p.x-z.lx)/d;const g0=k.gang;ziehe(z,p,dx,dy);z.vy=.7*z.vy+.3*(k.gang-g0)/d;z.t=t;z.lx=p.x;z.ly=p.y;I.redraw()},true);
function ziehe(z,p,dx,dy){const{W,H}=Karte.mass;
 if(k.zoom>1.15){k.x=z.kx+dx/W;const y=z.ky+dy/H;k.y=y;grenzen();if(B.tief){const rest=(y-k.y)*H;if(Math.abs(rest)>1){k.gang=grenzeZeit(z.g+rest/(H*.044*k.zoom)*(I.N/13));rasten()}}return}
 k.yaw=z.yaw+dx*(B.tief?-.0032:.004);
 if(B.tief){k.gang=grenzeZeit(k.gang+z.j-periodeBei(p.y));if(Math.abs(k.gang)>2.6){const n=k.gang;uebernimm(false);z.j-=Math.round(n)}rasten()}
 else{k.gang=grenzeZeit(z.g-dy*0);k.pitch=clamp(B.p0+dy*.003,.42,1.1)}grenzen()}
const los=e=>{if(!F.delete(e.pointerId)||!B.hand)return;if(F.size){if(F.size===1)eine=null;return}const z=eine;eine=null;zwei=null;Auge.schau?.(0,0);
 if(e.type==='pointercancel'){Hd.fluss=false;schwinge(0,0);return}if(!z){Hd.fluss=false;schwinge(0,0);return}
 if(!z.zug){tippe(z.x0,z.y0);return}const alt=jetzt()-z.t>80;schwinge(alt?0:z.vx,alt?0:z.vy)};
topo.addEventListener('pointerup',los,true);topo.addEventListener('pointercancel',los,true);
/* Swing after letting go: the turn runs out, the time comes to rest on a whole period */
function schwinge(vx,vy){halt();if(!bewegt()){k.gang=Math.round(k.gang);Hd.fluss=false;uebernimm();return}
 const soll=grenzeZeit(Math.round(k.gang+clamp(vy*260,-2.4,2.4))),g0=k.gang,y0=k.yaw,yd=k.zoom>1.15?0:clamp(vx*(B.tief?-.0032:.004)*170,-.3,.3),x0=k.x,xd=k.zoom>1.15?vx*150/Karte.mass.W:0;
 if(soll===g0&&!yd&&!xd){Hd.fluss=false;uebernimm();return}const t0=jetzt(),ms=soll===g0?300:240+Math.min(420,Math.abs(soll-g0)*220);Hd.fluss=true;
 const geh=()=>{const t=Math.min(1,(jetzt()-t0)/ms),v=1-Math.pow(1-t,3);k.gang=g0+(soll-g0)*v;k.yaw=y0+yd*v;k.x=x0+xd*v;grenzen();rasten();if(t<1){raf=requestAnimationFrame(geh);Karte.zeichne()}else{raf=0;k.gang=soll;Hd.fluss=false;uebernimm()}};raf=requestAnimationFrame(geh)}
/* Two fingers: js/phone.js reports zoom and shift, the angle comes from the fingers known here */
function finger(f,dx,dy,x,y){halt();Hd.fluss=true;const z=umPunkt(f,x,y);k.zoom=z.zoom;k.x=z.x+dx/Karte.mass.W;k.y=z.y+dy/Karte.mass.H;
 if(F.size>1){const[a,b]=[...F.values()],w=Math.atan2(b.y-a.y,b.x-a.x);if(zwei!=null)k.yaw-=Math.atan2(Math.sin(w-zwei),Math.cos(w-zwei))*(B.tief?1:-1);zwei=w}
 grenzen();I.redraw()}
const augeZu=p=>[clamp((p.x/Karte.mass.W-.08)*1.1,-1,1),clamp(p.y/Karte.mass.H*1.2,-1,1)];

/* The row with the dates can be drawn as well: to the left comes what lies ahead */
{const zeile=$('#signalZ');let w=null,weg=0;zeile.addEventListener('pointerdown',e=>{if(!B.hand||e.button>0)return;w={id:e.pointerId,x:e.clientX,g:k.gang,zug:false,t:jetzt(),lx:e.clientX,v:0}});
 addEventListener('pointermove',e=>{if(!w||e.pointerId!==w.id)return;const dx=e.clientX-w.x;if(!w.zug){if(Math.abs(dx)<9)return;w.zug=true;halt();w.x=e.clientX;w.g=k.gang;Hd.fluss=true;try{zeile.setPointerCapture(w.id)}catch(_){}return}
  const t=jetzt(),g=k.gang;k.gang=grenzeZeit(w.g-dx/30);w.v=.7*w.v+.3*(k.gang-g)/Math.max(1,t-w.t);w.t=t;if(Math.abs(k.gang)>2.6){const n=Math.round(k.gang);uebernimm(false);w.g-=n}rasten();I.redraw()});
 const auf=e=>{if(!w||e.pointerId!==w.id)return;const z=w;w=null;if(!z.zug)return;weg=jetzt();schwinge(0,e.type==='pointercancel'||jetzt()-z.t>80?0:z.v)};addEventListener('pointerup',auf);addEventListener('pointercancel',auf);
 zeile.addEventListener('click',e=>{if(jetzt()-weg<350){e.stopPropagation();e.preventDefault()}},true)}

/* A tap: mark, area, date or the nearest mountain. Twice on the same place: closer. */
let letzter=null;
function tippe(x,y){
 const l=letzter,t=jetzt();letzter={x,y,t};if(l&&t-l.t<320&&Math.hypot(l.x-x,l.y-y)<34){letzter=null;zuKarte();if(k.zoom>NAH*.8)heim();else naeher(1.8,x,y);return}
 let m=null,d=27;for(const q of marken){const e=Math.hypot(q.x-x,q.y-y);if(e<d){d=e;m=q}}
 if(m){spuere('tick');if(m.z.length>1&&k.zoom<NAH*.72){letzter=null;hinein(m);return}oeffne(m.l.cell);return}
 const s=ruhe.find(q=>Math.abs(q.x-x)<q.w/2&&Math.abs(q.y-y)<q.h/2);
 if(s){spuere('tick');wahl=null;zuKarte();if(s.art==='bereich')I.select(I.reihe===s.i?-1:s.i,-1,false,false);else oeffneZeit(s.j);return}
 let n=null;d=38;for(const o of I.orte){const e=Math.hypot(o.p[0]-x,o.p[1]+14-y);if(e<d){d=e;n=o}}if(n){spuere('tick');oeffne(n.cell);return}
 if(blattH||I.reihe>=0||I.spalte>=0){wahl=null;zuKarte();I.select(-1,-1,false,false)}}
/* Into a group: as close as needed for its marks to come apart, with them in the middle */
function hinein(m){const xs=m.z.map(l=>l.pin[0]),ys=m.z.map(l=>l.pin[1]),{W,H}=Karte.mass,br=Math.max(...xs)-Math.min(...xs),ho=Math.max(...ys)-Math.min(...ys),mx=(Math.max(...xs)+Math.min(...xs))/2,my=(Math.max(...ys)+Math.min(...ys))/2;
 const f=clamp(Math.min(W*.52/Math.max(br,30),H*.34/Math.max(ho,24)),1.45,3),z=umPunkt(f,mx,my);z.x+=(W*.54-mx)/W;z.y+=((Hd.oben+H-Hd.unten)/2-my)/H;fahre(eng(z),420)}

/* ==================== Card from below ====================
   Title, goal, date, hours and what to do. The map moves up so that the mountain stays in view. Pulled up it shows every step of the mountain. */
const karte=document.createElement('section');karte.id='karteZ';karte.hidden=true;karte.setAttribute('aria-label','Mountain');zone.append(karte);
let bogen=null,blattH=0,K=null;
const sortiert=c=>{const l=I.modus==='danger'?c.risks:I.modus==='enemy'?c.enemy:c.list;return(l.length?l:c.list).slice().sort((a,b)=>b.over-a.over||b.missed-a.missed||(a.date||'9').localeCompare(b.date||'9')||b.left-a.left)};
const ausschnitt=p=>p.a===p.b?P.fDw(p.a):eins(p.a)+' – '+eins(p.b);
function wannText(r){const x=r.x,T=P.today();return[x.e?(r.over?P.pl(P.diffD(x.e,T),'day','days')+' overdue':x.e===T?'due today':'due '+P.fDw(x.e)):'no deadline',x.pd&&x.pd!==x.e?(x.pd<T?'was planned for ':'planned for ')+(x.pd===T?'today':P.fDw(x.pd)):'']}
function inhalt(){const r=K.l[K.n],x=r.x,g=x.p&&it(x.p),c=K.c,mehr=K.l.length>1,offen=x.st!=='fertig',blk=P.s.blockiert(x)||[],wehr=offen&&Karte.risiko?.(x),zeilen=wannText(r).filter(Boolean),std=r.estimate?(r.minutes?`${fH(r.left)} left of ${fH(r.estimate)}`:fH(r.estimate)):'no estimate';
 return h`<header class="kz-k" style="${P.col(x)}"><span class="kz-b"><i></i>${I.NAMEN(r.i)}<small>${K.boden?ausschnitt(r.c.p):K.kopf}</small></span>${mehr?h`<button type="button" data-act="kz.blatt" data-n="-1" aria-label="Previous step">‹</button><span class="kz-n">${K.n+1} of ${K.l.length}</span><button type="button" data-act="kz.blatt" data-n="1" aria-label="Next step">›</button>`:''}<button type="button" class="kz-zu" data-act="kz.zu" aria-label="Close"></button></header>
 <h2>${x.t}</h2>${g?h`<p class="kz-g">${g.t}</p>`:''}
 <p class="kz-w"><b class="${r.over?'rot':''}">${zeilen[0]}</b>${zeilen[1]?h`<span>${zeilen[1]}</span>`:''}${K.boden&&!r.estimate?'':h`<span>${std}</span>`}${K.boden?r.grund?h`<span class="warn">${r.grund}</span>`:'':r.delay>=2?h`<span class="warn">postponed ${r.delay}×</span>`:''}${blk.length&&!K.boden?h`<span class="warn">waiting for ${P.pl(blk.length,'other step','other steps')}</span>`:''}</p>
 ${wehr?.n&&!K.boden?h`<button type="button" class="kz-f" data-act="fc.zeig" data-id="${x.id}">${P.mod.vorhersage.marken(wehr.p,wehr.ueber)}<span><b>${wehr.ueber?'Deadline missed':wehr.t+' chance of missing it'}</b>${wehr.grund?h`<small>${wehr.grund}</small>`:''}</span></button>`:''}
 <div class="kz-t">${offen&&P.rw?h`<button type="button" class="b pri" data-act="kz.fertig" data-id="${x.id}">Done</button><button type="button" class="b" data-act="kz.morgen" data-id="${x.id}">Tomorrow</button>`:''}<button type="button" class="b" data-ed="${x.id}">Open</button></div>
 ${mehr?h`<h3>${K.boden?P.pl(K.l.length,'step','steps')+' on weak ground':P.pl(K.l.length,'step','steps')+' here'+(c&&c.hours?', '+fH(c.hours):'')}</h3><ul class="kz-l">${K.l.slice(0,60).map((q,i)=>h`<li><button type="button" data-act="kz.zeig" data-n="${i}"${i===K.n?h` aria-current="true"`:''}><span>${q.x.t}</span><b class="${q.over?'rot':''}">${q.date?eins(q.date):''}</b></button></li>`)}</ul>`:''}`}
function zeigK(){set(karte,inhalt());karte.hidden=false;if(!bogen)bogen=P.mod.handy?.blatt?.(karte,{stufen:()=>[Math.min(hoeheVon(),(innerHeight)*.6),.82],stufe:0,kopf:'.kz-k,h2,.kz-g,.kz-w',onZug:px=>{blattH=px},onStufe:()=>{},onZu:()=>{zuKarte();I.select(-1,-1,false,false)},onQuer:n=>weiter(n)});else bogen.neu();blattH=bogen?bogen.hoehe():karte.offsetHeight;zone.classList.add('kz-auf');rueckMap()}
/* First step of the sheet: up to the buttons */
const hoeheVon=()=>{const t=karte.querySelector('.kz-t,.lz-r');if(!t)return 220;const a=karte.getBoundingClientRect().top,s=karte.scrollTop;return Math.round(t.getBoundingClientRect().bottom-a+s+14)};
/* The mountain stays between the sentence at the top and the card */
function rueckMap(){const o=I.orte.find(l=>l.cell===wahl);if(!o||!Karte.mass)return;const r=land.getBoundingClientRect(),unten=(bogen?zone.getBoundingClientRect().bottom-blattH:r.bottom)-r.top,oben=Hd.oben+34,y=o.pin[1],soll=clamp(y,oben,Math.max(oben,unten-64));if(Math.abs(soll-y)<4&&o.pin[0]>70&&o.pin[0]<Karte.mass.W-20)return;
 fahre({y:k.y+(soll-y)/Karte.mass.H,x:k.x+(clamp(o.pin[0],72,Karte.mass.W-30)-o.pin[0])/Karte.mass.W},280)}
function oeffne(c,id){K={c,l:sortiert(c),n:0,kopf:ausschnitt(c.p)};if(!K.l.length)return;if(id)K.n=Math.max(0,K.l.findIndex(r=>r.x.id===id));wahl=c;I.select(c.i,c.j,false,false);requestAnimationFrame(()=>zeigK())}
function oeffneZeit(j){const p=I.abschnitte[j];uebersicht(p)}
function zuKarte(){if(karte.hidden&&!bogen)return false;const b=bogen;bogen=null;blattH=0;K=null;wahl=null;b?.zu();karte.hidden=true;zurueckTafel();karte.classList.remove('lage');set(karte,'');zone.classList.remove('kz-auf');lageB.setAttribute('aria-expanded','false');if(k.zoom<=1.02&&k.y)fahre({x:0,y:0},260);return true}
function weiter(n){if(!K?.l)return;K.n=(K.n+n+K.l.length)%K.l.length;spuere('tick');if(K.boden){zeigeStelle();return}set(karte,inhalt());bogen?.neu()}
act('kz.zu',()=>{zuKarte();I.select(-1,-1,false,false)});act('kz.blatt',b=>weiter(+b.dataset.n));act('kz.zeig',b=>{K.n=+b.dataset.n;if(K.boden){bogen?.stufe(0);zeigeStelle();return}set(karte,inhalt());bogen?.stufe(0);bogen?.neu()});
act('kz.fertig',b=>{spuere('gut');P.patch(b.dataset.id,{st:'fertig'},'Done')});
act('kz.morgen',b=>{const m=P.addD(P.today(),1),id=b.dataset.id;spuere('klick');if(P.on('heute')&&P.mod.heute?.plane)P.mod.heute.plane([id],m);else P.patch(id,{pd:m},'Planned for tomorrow')});
/* The plan has changed: the card stays with its mountain as long as there is something on it */
function nachDaten(){if(!B.hand)return;kopf();if(Hd.be){Hd.be=null;P.mod.motion.zu()}if(K?.boden){/* what has been settled leaves the list */K.l=K.l.map(r=>({...r,x:it(r.x.id),c:Karte.von.get(r.x.id)})).filter(r=>r.x&&r.x.st!=='fertig'&&r.c&&grund(r.x).length);if(!K.l.length){zuKarte();return}K.n=Math.min(K.n,K.l.length-1);for(const r of K.l)r.grund=worte(grund(r.x));zeigeStelle();return}if(!K?.c)return;const alt=K.l[K.n]?.x.id,c=I.zellen[K.c.i]?.[K.c.j];if(!c?.list.length||!B.hand){zuKarte();return}const l=sortiert(c),n=l.findIndex(r=>r.x.id===alt);K={...K,c,l,n:n>=0?n:Math.min(K.n,l.length-1)};wahl=c;set(karte,inhalt());bogen?.neu()}

/* ==================== The sentence at the top ====================
   Where it gets tight, in words and with the numbers behind it. A tap shows all periods, the table and the key. */
const lageB=document.createElement('button');lageB.type='button';lageB.id='lageZ';lageB.dataset.act='kz.lage';lageB.setAttribute('aria-expanded','false');stage.append(lageB);
const werk=document.createElement('div');werk.id='werkZ';stage.append(werk);
const eng1=()=>I.abschnitte.filter(p=>p.over);
function satz(){const m=I.modus,N=I.N,L=I.zellen.flat(),n=L.reduce((s,c)=>s+c.visible,0),ab=I.abschnitte,frei=ab.reduce((s,p)=>s+p.budget-p.load,0),wo=ausschnitt({a:ab[0].a,b:ab[N-1].b});
 if(!P.items().length)return['No steps yet','Steps with a date become mountains'];
 if(m==='elite')return I.kurz.elite==='––'?['No comparison yet','Needs completed steps with time and estimate']:[P.pl(+I.kurz.elite,'strong phase','strong phases'),'Periods in which more got done than usual'];
 if(m==='enemy'){const r=L.flatMap(c=>c.enemy).sort((a,b)=>b.severity-a.severity)[0];return r?[P.pl(n,'step keeps','steps keep')+' slipping','Most: '+r.x.t]:['Nothing keeps slipping','No step was postponed twice or took much longer']}
 if(m==='danger'){const A=L.flatMap(c=>c.risks),o=A.filter(r=>r.over).length,b=A.filter(r=>r.imminent).length;return A.length?[P.pl(n,'step needs','steps need')+' attention',[o?o+' overdue':'',b?b+' due within a week':'',!o&&!b?'their period is too full':''].filter(Boolean).join(', ')]:['No alarm','Nothing overdue, nothing due within a week']}
 const T=eng1(),p=T.sort((a,b)=>(b.load-b.budget)-(a.load-a.budget))[0];
 if(p)return[(T.length>1?P.pl(T.length,'tight period','tight periods')+', most in ':'Tight: ')+ausschnitt(p),`${fH(p.load)} of work, ${fH(p.budget)} free`];
 if(!n)return['Nothing planned here',I.ohneTermin.length?P.pl(I.ohneTermin.length,'step has','steps have')+' no date':wo];
 const o=L.flatMap(c=>c.list).filter(r=>r.over).length;return[o?P.pl(o,'step is','steps are')+' overdue':'No bottleneck in view',`${fH(Math.max(0,frei))} free after ${P.pl(n,'step','steps')}`]}
/* Numbers as one would say them: 7 instead of 07, with a unit */
const zahl=s=>s==='––'?'–':/^[+-]?\d+[.,]\d+$|^[+-]/.test(s)?(s[0]==='-'?'−':s[0]==='+'?'+':'')+Math.round(Math.abs(parseFloat(s.replace(',','.'))))+' h':String(+s||0);
function kopf(){for(const b of document.querySelectorAll('button[data-layer]')){const t=I.kurz[b.dataset.layer];if(t!=null){const w=b.querySelector('b'),n=zahl(String(t));if(w.textContent!==n)w.textContent=n}}
 const[a,b]=satz();set(lageB,h`<b>${a}</b><span>${b}</span>`);lageB.classList.toggle('rot',I.modus!=='elite'&&(!!eng1().length||I.modus==='danger'&&+I.kurz.danger>0));
 set(werk,h`${P.mod.motion?.knopf?.('')||''}`)}
/* Table and key wander into the sheet and back */
const tafel=$('#atlasZ'),tafelPlatz=tafel.nextSibling;
const zurueckTafel=()=>{if(tafel.parentElement!==zone)zone.insertBefore(tafel,tafelPlatz)};
function uebersicht(p){
 wahl=null;zurueckTafel();const j=p?I.abschnitte.indexOf(p):-1;K=null;if(p)I.select(I.reihe,I.spalte===j?-1:j,false,false);
 const T=eng1(),st=p?I.zellen.flatMap(z=>z[j].list).filter(r=>I.reihe<0||r.i===I.reihe):[],[a,b]=satz(),D=I.ohneTermin;
 set(karte,p?h`<header class="kz-k"><span class="kz-b">${ausschnitt(p)}</span><button type="button" class="kz-zu" data-act="kz.zu" aria-label="Close"></button></header>
  <h2>${p.over?`${fH(p.load-p.budget)} too much`:`${fH(Math.max(0,p.budget-p.load))} stay free`}</h2><p class="kz-w lz-r"><span>${fH(p.load)} of work</span><span>${fH(p.budget)} free</span><span>${P.pl(st.length,'step','steps')}</span></p>${liste(st)}`
 :h`<header class="kz-k"><span class="kz-b">${ausschnitt({a:I.abschnitte[0].a,b:I.abschnitte[I.N-1].b})}</span><button type="button" class="kz-zu" data-act="kz.zu" aria-label="Close"></button></header>
  <h2>${a}</h2><p class="kz-w"><span>${b}</span></p>
  ${treffer(T)}
  <div class="kz-t lz-r"><button type="button" class="b" data-act="kz.key">What the signs mean</button>${P.mod.ki?.oeffne?h`<button type="button" class="b" data-act="kz.ki">Ask the AI</button>`:''}</div>
  ${D.length?h`<h3>${P.pl(D.length,'step','steps')} without a date</h3>${liste(D)}`:''}<h3>All periods, hours per area</h3><div class="lz-t"></div>`);
 if(!p)karte.querySelector('.lz-t').append(tafel);karte.classList.add('lage');karte.hidden=false;lageB.setAttribute('aria-expanded',String(!p));
 if(bogen){bogen.stufe(0);bogen.neu()}else bogen=P.mod.handy?.blatt?.(karte,{stufen:()=>[Math.min(hoeheVon(),innerHeight*.6),.86],stufe:0,kopf:'.kz-k,h2,.kz-w',onZug:px=>{blattH=px},onZu:()=>{zuKarte();I.select(-1,-1,false,false)}});
 zone.classList.add('kz-auf')}
/* What stands behind the sentence: several tight periods, the largest steps of a single one, or the steps the layer is about */
function treffer(T){const m=I.modus,L=I.zellen.flat(),zeit=(q,t,rot)=>h`<li><button type="button" data-act="kz.zeit" data-j="${q.j}"><span>${ausschnitt(q)}</span><b class="${rot?'rot':''}">${t}</b></button></li>`;
 if(m==='danger')return liste(L.flatMap(c=>c.risks),6);
 if(m==='enemy')return h`<ul class="kz-l">${L.flatMap(c=>c.enemy).sort((a,b)=>b.severity-a.severity).slice(0,6).map(r=>h`<li><button type="button" data-ed="${r.x.id}"><span>${r.x.t}</span><b>${[r.delay>=2?r.delay+'× later':'',r.overrun?Math.round(r.minutes/r.estimate/.6)+'% of the time':''].filter(Boolean).join(', ')}</b></button></li>`)}</ul>`;
 if(m==='elite'){const E=L.filter(c=>c.elite).sort((a,b)=>b.val-a.val).slice(0,6);return E.length?h`<ul class="kz-l">${E.map(c=>zeit(c.p,kurzName(c.i)+', '+P.fN(c.val,1)+'× as fast'))}</ul>`:''}
 if(m==='supply')return h`<ul class="kz-l">${I.abschnitte.filter(p=>p.b>=P.today()).sort((a,b)=>(a.budget-a.load)-(b.budget-b.load)).slice(0,5).map(q=>zeit(q,q.over?fH(q.load-q.budget)+' too much':fH(q.budget-q.load)+' free',q.over))}</ul>`;
 if(T.length===1)return liste(I.zellen.flatMap(z=>z[T[0].j].list).sort((a,b)=>b.left-a.left).slice(0,4),4,true);
 return T.length?h`<ul class="kz-l">${T.slice(0,5).map(q=>zeit(q,fH(q.load-q.budget)+' too much',true))}</ul>`:''}
const liste=(l,max=40,std)=>h`<ul class="kz-l">${l.slice().sort((a,b)=>std?b.left-a.left:b.over-a.over||b.left-a.left).slice(0,max).map(r=>h`<li><button type="button" data-ed="${r.x.id}"><span>${r.x.t}</span><b class="${!std&&r.over?'rot':''}">${r.date&&!std?eins(r.date):r.estimate?fH(r.left):''}</b></button></li>`)}</ul>${l.length>max&&!std?h`<p class="mut">and ${l.length-max} more</p>`:''}`;
act('kz.lage',()=>{if(!karte.hidden&&karte.classList.contains('lage')){zuKarte();I.select(-1,-1,false,false)}else{karte.classList.remove('lage');uebersicht()}});
act('kz.zeit',b=>uebersicht(I.abschnitte[+b.dataset.j]));act('kz.key',()=>$('#keyDialog').showModal());act('kz.ki',()=>P.mod.ki?.oeffne?.({von:'karte'}));

/* Words instead of two letters */
{const w={front:'Open',danger:'Urgent',supply:'Hours free',elite:'Strong',enemy:'Slipping'};for(const b of document.querySelectorAll('button[data-layer]'))b.querySelector('span').dataset.wort=w[b.dataset.layer]}
/* A number at a lens only where it has room */
{const m=$('#male'),sieh=()=>{for(const b of m.querySelectorAll('.mal>b'))b.classList.toggle('kurz',/^\d{1,3}$/.test(b.textContent))};if(m)new MutationObserver(sieh).observe(m,{childList:true,subtree:true,characterData:true})}
Hd.schicht=()=>P.S.v==='schlachtfeld'&&$('#lageZ').click();

/* ==================== Quake ====================
   What a shake on the map means: a test of the ground. Every step on the map is asked what it stands on. Weak is
     3  overdue; or until its deadline there is more work due than hours free; or it waits for a step that is overdue or due later than itself; or it was postponed five times and more
     2  due within two weeks and still waiting for another open step; postponed three or four times
     1  waits for a step without a date; postponed twice; no estimate, so nobody knows whether it fits
     A step that waits for one that comes in good time holds: that is an ordinary order, not a weak spot.
   The strength of the shake is the threshold: a light one only topples 3, a medium one from 2, a strong one everything from 1. The wave is only a picture, the list is computed from the plan. */
const weit=()=>P.memo('kz-weit',()=>{/* work due up to each deadline against the free hours until then */const T=P.today(),L=P.open().filter(x=>x.e&&x.e>=T).sort((a,b)=>a.e.localeCompare(b.e)),m=new Map();let d=T,c=Math.max(0,(P.s.stundenAm(T)||0)-(P.s.minuten(null,T,T)||0)/60),l=0;
 for(const x of P.open())if(x.e&&x.e<T)l+=rest(x);for(const x of L){while(d<x.e){d=P.addD(d,1);c+=P.s.stundenAm(d)||0}l+=rest(x);m.set(x.e,[l,c])}return m});
const rest=x=>Math.max(0,(+x.h||0)-(P.s.minuten(x.id)||0)/60);
function grund(x){const T=P.today(),G=[],vs=+x.vs||0,b=(P.s.blockiert(x)||[]).map(z=>typeof z==='string'?it(z):z).filter(Boolean);
 if(P.late(x))G.push([3,'spaet',P.pl(P.diffD(x.e,T),'day','days')+' overdue']);else if(x.e){const q=weit().get(x.e);if(q&&q[0]>q[1]+.05&&x.h)G.push([3,'stunden',`${fH(q[0])} due until then, ${fH(q[1])} free`])}
 if(b.length){const spaet=b.find(y=>P.late(y)),nach=x.e&&b.find(y=>y.e&&y.e>x.e),ohne=b.find(y=>!y.e),nah=x.e&&P.diffD(T,x.e)<=14&&b[0],z=spaet||nach||nah||ohne;
  if(z)G.push([spaet||nach?3:nah?2:1,'wartet',`waits for “${z.t}”, which is `+(spaet?'overdue':nach?'due later':nah?'still open':'without a date')])}
 if(vs>=2)G.push([vs>=5?3:vs>=3?2:1,'verschoben',`postponed ${vs} times`]);if(!x.h)G.push([1,'schaetzung','no estimate']);return G.sort((a,b)=>b[0]-a[0])}
const WORT={spaet:['overdue','overdue'],stunden:['has too few hours before the deadline','have too few hours before the deadline'],wartet:['waits for another step','wait for other steps'],verschoben:['keeps being postponed','keep being postponed'],schaetzung:['has no estimate','have no estimate']};
function pruefeBoden(kraft){const ab=kraft<.34?3:kraft<.67?2:1,Z=I.zellen.flat().filter(c=>I.reihe<0||c.i===I.reihe),alle=Z.flatMap(c=>c.list.map(r=>({r,c}))),L=alle.map(z=>({...z,g:grund(z.r.x)})).filter(z=>z.g.length&&z.g[0][0]>=ab).sort((a,b)=>b.g[0][0]-a.g[0][0]||b.g.length-a.g.length||(a.r.date||'').localeCompare(b.r.date||''));
 const n={};for(const z of L)n[z.g[0][1]]=(n[z.g[0][1]]||0)+1;return{ab,L,alle:alle.length,n}}
let bebt=0;
function beben(kraft){if(I.modus==='elite')I.modusSetzen('front');wahl=null;zuKarte();if(I.spalte>=0)I.select(I.reihe,-1,false,false);
 const q=pruefeBoden(kraft),N=I.N,z=new Float32Array(N*6),n=new Float32Array(N*6);for(const e of q.L)z[e.c.i*N+e.c.j]++;I.zellen.flat().forEach((c,i)=>{n[i]=c.list.length?z[i]/c.list.length:0});
 cancelAnimationFrame(bebt);halt();const be=Hd.be={A:0,w:0,s:0,n,z},A=4+9*kraft,ms=900+900*kraft,t0=jetzt();spuere('beben',kraft);
 const ende=()=>{be.A=0;be.s=1;Hd.fluss=false;I.redraw();sag(q,kraft)};if(!bewegt()){ende();return}
 Hd.fluss=true;const geh=()=>{const t=(jetzt()-t0)/ms;if(Hd.be!==be)return;if(t>=1){ende();return}be.w=t*ms/1000*17;be.A=A*Math.min(1,t*7)*Math.pow(1-t,1.3);be.s=clamp((t-.22)/.7,0,1);be.s=be.s*be.s*(3-2*be.s);bebt=requestAnimationFrame(geh);Karte.zeichne()};bebt=requestAnimationFrame(geh)}
/* The ground closes again */
function heile(be=Hd.be){if(!be||Hd.be!==be)return;cancelAnimationFrame(bebt);if(k.zoom<1||k.zoom<=1.02&&k.y)fahre({x:0,y:0,zoom:1},380);if(!bewegt()||P.S.v!=='schlachtfeld'){Hd.be=null;Hd.fluss=false;I.redraw();return}const t0=jetzt(),s0=be.s;Hd.fluss=true;const geh=()=>{if(Hd.be!==be)return;const t=(jetzt()-t0)/420;if(t>=1){Hd.be=null;Hd.fluss=false;I.redraw();return}be.A=0;be.s=s0*(1-t)*(1-t);bebt=requestAnimationFrame(geh);Karte.zeichne()};bebt=requestAnimationFrame(geh)}
function sag(q,kraft){const n=q.L.length,m=q.alle,art=['','Strong','Medium','Light'][q.ab]+' quake',be=Hd.be,T=Object.entries(q.n).sort((a,b)=>b[1]-a[1]).map(([w,c])=>c+' '+WORT[w][c===1?0:1]);let weg=false;
 const m0=P.mod.motion.ergebnis({titel:art,satz:!m?'There is nothing on the map that could fall.':n?`${n} of ${P.pl(m,'step','steps')} would not hold: ${T.join(', ')}.`:`All ${P.pl(m,'step holds','steps hold')}.`+(q.ab>1?' A stronger shake tests more.':''),
  punkte:q.L.slice(0,3).map(e=>({id:e.r.x.id,text:e.r.x.t,wert:e.g[0][2],rot:e.g[0][0]===3})),
  knoepfe:[...(n?[{text:'Show one by one',los:()=>{weg=true;einzeln(q)}}]:[]),...(q.ab>1&&m?[{text:'Shake harder',los:()=>{weg=true;beben(Math.min(1,q.ab===3?.6:.9))}}]:[])],/* only its own quake: a second shake closes this card and has already started the next one */zu:()=>setTimeout(()=>{if(!weg)heile(be)},0)});if(n)hebe(m0.el)}
/* The card leaves visible what it talks about: the map moves up, and if that is not enough goes a little farther away, until the weak marks stand above the card. The heaviest ones count first. */
function hebe(el){const be=Hd.be,r=land.getBoundingClientRect(),unten=el.getBoundingClientRect().top-r.top-30,oben=Hd.oben+26,{W,H}=Karte.mass,L=I.orte.filter(l=>be?.z[l.cell.i*I.N+l.cell.j]).sort((a,b)=>be.z[b.cell.i*I.N+b.cell.j]-be.z[a.cell.i*I.N+a.cell.j]).flatMap(l=>[l.pin[1],Math.min(I.project(l.cell.j+.5,l.cell.i+.5,0)[1]+6,l.pin[1]+190)]);if(!L.length||unten-oben<60)return;
 let a=L[0],b=L[0];for(const y of L){const p=Math.min(a,y),q=Math.max(b,y);if((q-p)*FERN<=unten-oben){a=p;b=q}}if(b<=unten&&a>=oben)return;const f=clamp((unten-oben)/Math.max(1,b-a),FERN/k.zoom,1),z=umPunkt(f,W/2,b);fahre({zoom:z.zoom,x:z.x,y:z.y+(Math.min(unten,Math.max(b,oben+(b-a)*f))-b)/H},420)}
/* In the card the overdue days already stand in the line above */
const worte=G=>G.filter(g=>g[1]!=='spaet').map(g=>g[2]).join(', ');
/* The weak steps in the card, the map follows from one to the next */
function einzeln(q){Hd.be=null;K={c:null,l:q.L.map(e=>({...e.r,c:e.c,grund:worte(e.g)})),n:0,kopf:'',boden:true};zeigeStelle()}
function zeigeStelle(){const r=K.l[K.n];wahl=r.c;I.select(r.c.i,r.c.j,false,false);requestAnimationFrame(()=>{if(K)zeigK()})}

/* Tilt: the finished picture is sheared around the middle of the terrain, near rows go one way and far ones the other. That looks like a small turn of the camera and costs no drawing.
   Names and numbers lean with it by a few pixels at most. The anomaly in the sky moves against it, the eye looks where the phone leans. */
Hd.neig=null;let nr=0;function neige(x,y){Auge.schau(x,y);Hd.neig=Math.abs(x)+Math.abs(y)<.01?null:{x,y};if(nr||document.hidden)return;nr=requestAnimationFrame(()=>{nr=0;const n=Hd.neig;topo.style.transform=n&&B.hand&&bewegt()?`matrix(${1+Math.abs(n.x)*.045},0,${(n.x*.045).toFixed(4)},${1+Math.abs(n.y)*.02},0,${(n.y*4).toFixed(2)})`:''})}
P.mod.motion?.dazu({ort:'karte',name:'Test the ground',text:'Shows which steps would not hold: overdue, waiting, postponed again and again, or without enough hours before the deadline.',gilt:()=>P.S.v==='schlachtfeld'&&B.hand&&P.open().length>0,schuettel:beben,neige});

/* ==================== Frame ==================== */
/* How much of the map the sentence covers at the top and the tools at the bottom */
function mess(){if(!B.hand&&!innen())return;const r=land.getBoundingClientRect(),o=$('.layers')?.getBoundingClientRect(),u=$('#cameraZ')?.getBoundingClientRect();Hd.oben=o&&o.height?Math.max(40,Math.round(Math.min(o.bottom,r.top+r.height*.4)-r.top)):60;Hd.unten=r.width>r.height*1.1?0:u&&u.height?Math.max(0,Math.round(r.bottom-u.top)):44}
const innen=()=>matchMedia('(max-width:760px),(max-height:500px) and (max-width:1199px)').matches;
new ResizeObserver(()=>{mess();I.redraw()}).observe(stage);
/* A notice above everything (#ban, or the line for an empty plan in js/start.js) pushes the map down */
{const L=new Set(),sieh=()=>{let n=0;for(const e of L)n+=e.offsetHeight;R.style.setProperty('--ban',n+'px');document.body.classList.toggle('mit-ban',n>0)},o=new ResizeObserver(sieh),such=()=>{for(const q of['#ban','#anf-leiste']){const e=$(q);if(e&&!L.has(e)){L.add(e);o.observe(e)}}};such();hook('draw','',such);addEventListener('DOMContentLoaded',such)}
hook('draw','',()=>{if(P.S.v!=='schlachtfeld'){if(zone.classList.contains('expanded'))$('#expandZ').click();if(!karte.hidden)zuKarte();return}mess();nachDaten()});
Karte.nach(()=>{if(B.hand&&!Hd.fluss)kopf()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!karte.hidden&&!$('dialog[open]')){e.stopImmediatePropagation();zuKarte();I.select(-1,-1,false,false)}},true);
/* What is open above the map, for the Back button: card, large eye, large view */
Object.defineProperty(Hd,'auf',{get:()=>!B.hand||P.S.v!=='schlachtfeld'?'':!karte.hidden?'karte':zone.classList.contains('oculus')?'auge':zone.classList.contains('expanded')?'gross':''});
Hd.zurueck=()=>{const a=Hd.auf;if(!a)return false;if(a==='karte')Hd.zu();else $(a==='auge'?'#orbit':'#expandZ').click();return true};
/* Large view: in the app the status bar and the gesture bar go as well. Back or the same button leads out. */
Hd.beben=beben;Hd.gross=an=>{if(!B.hand)return;zuKarte();document.body.classList.toggle('karte-gross',an);Programm.tu('vollbild',{an});requestAnimationFrame(()=>{mess();I.redraw()})};
Hd.zu=()=>zuKarte()&&(I.select(-1,-1,false,false),true);Hd.oeffne=(id)=>{const c=Karte.von.get(id);if(c)oeffne(c,id)};
}
