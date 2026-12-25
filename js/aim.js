'use strict';
/* Targeting on the battlefield: a sighting apparatus from the structure point to the step that comes first. js/map.js calls it and knows nothing about the drawing.
   At rest (ruhe) a small version stands in the terrain, made of dots like the other figures. While somebody points at the structure point (zeige) the whole apparatus is built on a canvas of its own.
   Four parts, one line of thought: the astrolabe aims, the beam counts, the seal holds the next days and steps, the course runs through the steps in their order.
   Astrolabe  the back of the old instrument, from the rim: 360 degrees with a vernier for the bearing of the target, zodiac, calendar of the next 365 days (each day where the sun stands on it, a dot per open deadline),
              the 24 planetary hours of today. In the middle the square of Mars, order 5 after Agrippa, and on it the recommended order as a sigil: circle at the start, bar at the end.
   Beam       one ring per day until the deadline of the first step, red diamonds for days past it, fourteen at most.
   Seal       flat on the ground around the target: 28 days with free hours and deadlines, inside a star {n/k} with a corner for each of the next n steps, seven at most.
   Course     from step to step: a twisted pair of strands, as wide as the step is long, one rung per hour. Later steps fade.
   Signs      step k carries the planet that rules the k-th hour from now, in the Chaldean order. The same sign stands on the seal and on the course.
   Hours count in equal parts from 6:00, because the app does not know where the sun rises for you. */
const Visier=(()=>{
const M=Mathe,{TAU,clamp,mix,weich}=M,PI=Math.PI,C=Math.cos,S=Math.sin,GRAD=PI/180,MAX=7,DAUER=1000,MONO='"JetBrains Mono",Zeichen,monospace';
const zeichen=n=>Zeichen.LISTE.find(z=>z.n.endsWith(', '+n))?.d||'',strich=new Map(),striche=n=>{let s=strich.get(n);if(!s)strich.set(n,s=Zeichen.striche(zeichen(n)));return s};
/* Chaldean order, from the slowest planet to the fastest. HERR: ruler of the first hour of each day from Sunday on. */
const PLANETEN=['Saturn','Jupiter','Mars','Sun','Venus','Mercury','Moon'],HERR=[3,6,2,5,1,4,0],TIERKREIS=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
/* Hour i of the planetary day (0 begins at 6:00) and its ruler. Before 6:00 the day before still counts. */
function stunde(d=new Date()){const m=(d.getHours()*60+d.getMinutes()+1080)%1440,t=new Date(d);if(d.getHours()<6)t.setDate(t.getDate()-1);const erst=HERR[t.getDay()];return{i:Math.floor(m/60),teil:m/1440,erst,herr:i=>PLANETEN[(erst+i)%7]}}
/* Longitude of the sun on a day in degrees, to about a hundredth: that is why the months on the ring are not equally long */
const sonne=d=>{const n=P.diffD('2000-01-01',d),g=(357.528+.9856003*n)*GRAD;return(((280.46+.9856474*n+1.915*S(g)+.02*S(2*g))%360)+360)%360};

/* ==================== What the drawing says, from the plan ==================== */
/* Recommended order without what still waits for something else, as in the lens */
const ordnung=K=>(P.s.naechste()||[]).filter(x=>x.st!=='fertig'&&!(P.s.blockiert(x)||[]).length&&(K.reihe<0||P.area(x)===K.bereiche[K.reihe]));
function stand(K){
 const T=P.today(),O=ordnung(K),n=Math.min(MAX,O.length),std=stunde(),rang=new Map();
 /* Number of a step for the sigil: its place when all open steps stand in line by deadline, counted round after 25. An order by date alone would therefore draw 1, 2, 3 … */
 P.open().slice().sort((a,b)=>(a.e||'9999')<(b.e||'9999')?-1:(a.e||'9999')>(b.e||'9999')?1:(a.ord||0)-(b.ord||0)).forEach((x,k)=>rang.set(x.id,k));
 const L=O.slice(0,n).map((x,k)=>{const h=+x.h||0,c=K.rueck?null:K.von?.get(x.id)||null;return{k,x,id:x.id,titel:x.t,i:K.bereiche.indexOf(P.area(x)),c,h,rest:Math.max(0,h-(P.s.minuten(x.id)||0)/60),tage:x.e?P.diffD(T,x.e):null,tag:x.pd||x.e||'',zahl:(rang.get(x.id)??0)%25+1,planet:std.herr(std.i+k)}});
 const spaeter=K.rueck?[]:O.slice(n,n+5).map(x=>K.von?.get(x.id)).filter(Boolean);
 return{T,L,n,stern:n<3?1:Math.floor((n-1)/2),std,spaeter,erst:L[0]||null,imBild:L.filter(s=>s.c)}}
/* The next 28 days: free hours and open steps due */
function tage28(){const T=P.today(),D=Array.from({length:28},(_,k)=>({frei:P.s.stundenAm(P.addD(T,k))||0,n:0}));for(const x of P.open())if(x.e){const k=P.diffD(T,x.e);if(k>=0&&k<28)D[k].n++}return D}
const frist=s=>s.tage===null?'no deadline':s.tage<0?P.pl(-s.tage,'day','days')+' late':s.tage===0?'due today':s.tage===1?'due tomorrow':`due in ${s.tage} days`,dauer=s=>!s.h?'no estimate':s.rest>0?P.fN(s.rest,1)+' h':'estimate spent';
/* Why the first step is not on the map */
const fern=(K,s)=>K.rueck?'the map looks back':!s.tag?'no date':s.tag>K.bis?`after ${P.fD(K.bis)}`:`before ${P.fD(K.start)}`;
/* One sentence for the tip */
function satz(){if(!K)return'';const Z=stand(K),s=Z.erst;if(!s)return'No open step is ready to start.';const t=s.titel.length>48?s.titel.slice(0,46).trimEnd()+'…':s.titel;return`First: “${t}”, ${[dauer(s),frist(s)].join(', ')}${s.c?'':`. It is not on the map (${fern(K,s)}), so the beam goes to the horizon`}.${Z.n>1?` Star and course: the next ${Z.n} steps in order.`:''}`}

/* ==================== Geometry ==================== */
/* Star {n/k}: chords from corner i to corner i+k. Woven: along each chord the crossings go over and under in turn, under means a gap. In units of the radius, [x1,y1,x2,y2]. */
const webart=new Map();
function weben(n,k,breit){const key=[n,k,breit].join();if(webart.has(key))return webart.get(key);const E=Array.from({length:n},(_,i)=>[C(TAU*i/n),S(TAU*i/n)]),R=[];
 const K=n===2?[[0,1]]:E.map((_,i)=>[i,(i+k)%n]);
 K.forEach(([a,b],i)=>{const A=E[a],B=E[b],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy),X=[];
  K.forEach(([c,d],j)=>{if(j===i||[a,b].some(e=>e===c||e===d))return;const G=E[c],F=E[d],ex=F[0]-G[0],ey=F[1]-G[1],N=dx*ey-dy*ex;if(Math.abs(N)<1e-9)return;const s=((G[0]-A[0])*ey-(G[1]-A[1])*ex)/N,r=((G[0]-A[0])*dy-(G[1]-A[1])*dx)/N;if(s>1e-6&&s<1-1e-6&&r>0&&r<1)X.push([s,breit*2.3*Math.hypot(ex,ey)/Math.abs(N)])});
  X.sort((p,q)=>p[0]-q[0]);let von=0;const teile=[];X.forEach(([s,w],j)=>{if(j%2===0)return;teile.push([von,Math.max(von,s-w)]);von=Math.min(1,s+w)});teile.push([von,1]);
  for(const v of[-1,1]){const ox=-dy/l*breit*v,oy=dx/l*breit*v;for(const[p,q]of teile)if(q>p)R.push([A[0]+dx*p+ox,A[1]+dy*p+oy,A[0]+dx*q+ox,A[1]+dy*q+oy])}});
 webart.set(key,R);return R}
/* Armillary sphere: great and small circles as points in space, z is the axis. Tropics and polar circles at the true angles. */
const SCHIEFE=23.44*GRAD;
const breitenkreis=(b,n=60)=>Array.from({length:n+1},(_,i)=>[C(b)*C(TAU*i/n),C(b)*S(TAU*i/n),S(b)]);
const meridian=(l,n=60)=>Array.from({length:n+1},(_,i)=>{const w=TAU*i/n;return[C(w)*C(l),C(w)*S(l),S(w)]});
const ekliptik=(d=0,n=72)=>Array.from({length:n+1},(_,i)=>{const w=TAU*i/n,x=C(w)*C(d),y=S(w)*C(d),z=S(d);return[x,y*C(SCHIEFE)-z*S(SCHIEFE),y*S(SCHIEFE)+z*C(SCHIEFE)]});
const KUGEL=[[breitenkreis(0),.95,'hell',1.3],[breitenkreis(SCHIEFE),.6,'a',.9],[breitenkreis(-SCHIEFE),.6,'a',.9],[breitenkreis(PI/2-SCHIEFE,40),.6,'a',.9],[breitenkreis(SCHIEFE-PI/2,40),.6,'a',.9],...[0,1,2,3].map(i=>[meridian(i*PI/4),i%2?.45:.8,'a',i%2?.8:1]),[ekliptik(.11),.9,'gold',1],[ekliptik(-.11),.9,'gold',1]];

/* ==================== At rest: small figure in the terrain ==================== */
let K=null,an=false,Z=null,puls=null;/* an: somebody points at it */
/* k comes from js/map.js after every redraw: W H N, pr welt hoehe sichtbar, orte von, reihe bereiche rv rueck, start bis, pitch, F, sperren(), o place of the structure point (null on the phone). Result: points [x,y,radius,color,strength,hidden]. */
function ruhe(k){
 K=k;Z=stand(K);puls=null;const L=[],{F,o}=K,sp=clamp(S(K.pitch),.3,.95),P0=(x,y,r,c,a)=>L.push([x,y,r,c,a]);
 const ring=(x,y,r,n,g,c,a,jede=0,gross=1.2)=>{for(let i=0;i<n;i++)P0(x+r*C(TAU*i/n),y+r*sp*S(TAU*i/n),jede&&i%jede===0?gross:g,c,jede&&i%jede===0?Math.min(1,a*1.7):a)};
 const stern=(x,y,r,n,k,c,a,ab,w0=-PI/2)=>{if(n<2)return;const E=Array.from({length:n},(_,i)=>[x+r*C(w0+TAU*i/n),y+r*sp*S(w0+TAU*i/n)]);for(let i=0;i<(n===2?1:n);i++){const A=E[i],B=E[(i+k)%n],m=Math.max(2,Math.round(Math.hypot(B[0]-A[0],B[1]-A[1])/ab));for(let j=0;j<m;j++)P0(A[0]+(B[0]-A[0])*j/m,A[1]+(B[1]-A[1])*j/m,j?.55:1.5,j?c:F.hell,j?a:1)}};
 if(o&&!K.schmal){/* Foot of the instrument: heptagram, scale of 28 parts, two rings, hour of the day */
  const y=o.y+12;ring(o.x,y,54,120,.5,F.a,.6);ring(o.x,y,60,28*3,.55,F.hell,.42,3,1.05);ring(o.x,y,66,132,.5,F.a,.6);ring(o.x,y,84,24,.8,F.hell,.55,6,1.6);ring(o.x,y,88,170,.45,F.a,.34);
  stern(o.x,y,54,7,3,F.hell,.5,4);stern(o.x,y,54,7,2,F.a,.5,4.4);
  const w=PI+TAU*Z.std.teil;for(let i=0;i<9;i++)P0(o.x+(66+i*2.4)*C(w),y+(66+i*2.4)*sp*S(w),.95,F.hell,.9);
  for(let k=0;k<24;k++)P0(o.x,o.y-36-k*4.4,.8*(1-k/30),F.hell,.5*Math.pow(1-k/24,1.6));}
 const s=Z.erst,z=s?.c&&ortVon(s.c);if(z){
  const klein=K.hand?.8:1,x=z.p[0],y=z.p[1];ring(x,y,25*klein,48,.6,F.hell,.75,4,1.2);ring(x,y,36*klein,84,.6,F.hell,.8,3,1.25);ring(x,y,42*klein,96,.5,F.a,.6);stern(x,y,36*klein,Z.n,Z.stern,F.hell,.6,3.6);
  if(o&&!K.schmal){/* Bearing: sparse dots with a mark per day, up to fourteen */const l=Math.hypot(x-o.x,y-o.y),ux=(x-o.x)/l,uy=(y-o.y)/l,n=Math.floor(l/11);for(let k=0;k<n;k++){const d=k*l/n;if(d<72||l-d<50)continue;P0(o.x+ux*d,o.y+uy*d,.6,F.a,.34)}puls={a:[o.x,o.y],b:[x,y],l}}}
 if(an)baue();return L}
/* Summit and head of the mast of a field */
function ortVon(c){const l=K.orte.find(l=>l.cell===c);if(l)return{p:l.p,pin:l.pin,m:l.m};const[u,v]=c.m0||[c.j+.5,c.i+.5],p=K.welt(u,v,K.hoehe(u,v));return{p,pin:[p[0],p[1]-30],m:{u,v}}}
/* Picture of the structure point: the body of the lens inside a ring of degrees and two tilting rings. The two pointers of the outer ring lie on the line to the target. Below 20 px radius with fewer marks. */
function knopf(g,x,y,r,t,farbe){const F=Look.f,fein=r>20,w=K?.o&&Z?.erst?.c?(q=>Math.atan2(q[1]-K.o.y,q[0]-K.o.x))(ortVon(Z.erst.c).p):-PI/2,n=fein?48:24;g.lineCap='round';
 g.strokeStyle=farbe;g.globalAlpha=.9;g.lineWidth=1;g.beginPath();g.arc(x,y,r*1.06,0,TAU);g.stroke();g.strokeStyle=F.a;g.globalAlpha=.95;g.beginPath();for(let i=0;i<n;i++){const v=TAU*i/n,l=i%(n/12)?.95:.88;g.moveTo(x+r*1.03*C(v),y+r*1.03*S(v));g.lineTo(x+r*l*C(v),y+r*l*S(v))}g.stroke();
 for(const[a,b]of[[t*.21+.5,.34],[-t*.17+2.1,.42]]){const c=Math.abs(C(t*.3+a))*.5+b*.6;g.globalAlpha=.8;g.lineWidth=fein?1:.8;g.strokeStyle=F.a;g.beginPath();g.ellipse(x,y,r*.86,r*.86*Math.min(.95,c),a,0,TAU);g.stroke()}
 for(const[x1,y1,x2,y2,z]of M.koerperLinien('oktaeder',x,y,r*.8,t*.35+2,.45+.12*S(t*.3+2),t*.11)){g.globalAlpha=.35+.6*(z+1)/2;g.strokeStyle=farbe;g.lineWidth=1+.5*(z+1)/2;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
 g.fillStyle=farbe;g.globalAlpha=1;for(const v of[w,w+PI]){const q=v===w?r*.2:r*.12;g.beginPath();g.moveTo(x+r*1.12*C(v),y+r*1.12*S(v));g.lineTo(x+r*.86*C(v)-q*.5*S(v),y+r*.86*S(v)+q*.5*C(v));g.lineTo(x+r*.86*C(v)+q*.5*S(v),y+r*.86*S(v)-q*.5*C(v));g.fill()}g.globalAlpha=1}
/* The quiet figure lives: one light on its way to the target, one mark running round the foot */
function licht(g,t){if(!K?.o||an||K.schmal)return;const F=K.F,o=K.o,sp=clamp(S(K.pitch),.3,.95);g.fillStyle=F.hell;for(let i=0;i<7;i++)for(let n=0;n<3;n++){const w=t*.12+TAU*i/7-n*.035,r=84;g.globalAlpha=.85-n*.27;const q=1.4-n*.3;g.fillRect(o.x+r*C(w)-q/2,o.y+12+r*sp*S(w)-q/2,q,q)}
 if(puls){const{a,b,l}=puls,k=(t*.16)%1.7;if(k<1)for(let n=0;n<7;n++){const q=k-n*7/l;if(q*l<72||(1-q)*l<46)continue;g.globalAlpha=.8-n*.11;const r=1.5-n*.16;g.fillRect(a[0]+(b[0]-a[0])*q-r,a[1]+(b[1]-a[1])*q-r,2*r,2*r)}}g.globalAlpha=1}
/* ==================== The large apparatus ====================
   Two layers: what stands still is drawn stroke by stroke onto a stored picture (fest), what turns is drawn anew each time (dreht, kugel). The mountain of the target stands in front of the star (front).
   A part of the still layer: {P: lines, c, a, w: width, t0, t1: when it is drawn, 0..1 of DAUER}, with voll: closed and filled, with punkte: P holds dots [x,y,r], with wort: writing. */
const NIE=1e9;let bild=null,g=null,fest=null,f=null,front=null,fv=null,vorn=false,halb=false,T=[],G=null,seit=-NIE,uhr=null,weg=null,D=1,fertig=0;
const bewegt=()=>document.documentElement.dataset.mv==='an'&&!Look.spar,phase=(p,a,b)=>weich(clamp((p-a)/(b-a)));
const dazu=q=>{q.t1=Math.min(q.t1,.99);if(vorn)q.vorn=true;if(halb)q.halb=true;T.push(q)},zug=(P,c,a,w,t0,t1)=>dazu({P:[P],c,a,w,t0,t1}),kamm=(P,c,a,w,t0,t1)=>dazu({P,c,a,w,t0,t1}),voll=(P,c,a,t0)=>dazu({P:[P],c,a,voll:true,t0,t1:t0+.08}),punkte=(P,c,a,t0,t1)=>dazu({P,c,a,punkte:true,t0,t1});
const wort=(s,x,y,c,a,t0,o={})=>T.push({wort:s,x,y,c,a,t0,t1:Math.min(t0+.06,.99),...o});
const bogen=(x,y,r,a=0,b=TAU,n=Math.max(8,Math.ceil(Math.abs(b-a)*r/4)))=>Array.from({length:n+1},(_,i)=>[x+r*C(a+(b-a)*i/n),y+r*S(a+(b-a)*i/n)]);
const strahl=(x,y,r0,r1,w)=>[[x+r0*C(w),y+r0*S(w)],[x+r1*C(w),y+r1*S(w)]];
const zeichenLinien=(n,x,y,r)=>striche(n).map(L=>(L.length>1?L:[L[0],[L[0][0]+.1,L[0][1]]]).map(p=>[x+p[0]*r/10,y+p[1]*r/10]));
const raute=(x,y,r)=>[[x,y-r],[x+r*.72,y],[x,y+r],[x-r*.72,y],[x,y-r]];
/* Draws the first k (0..1) of a part */
function setze(g,q,k){if(k<=0)return;if(q.halb){g.save();g.beginPath();g.rect(0,0,K.W,G.fuss[1]);g.clip();setze(g,{...q,halb:false},k);g.restore();return}g.globalAlpha=q.a;
 if(q.wort!=null){g.globalAlpha=q.a*k;g.font=`${q.fett||500} ${q.px||11}px ${q.schrift||MONO}`;g.textBaseline='middle';g.textAlign=q.seite||'center';g.fillStyle=q.c;if(q.dreh){g.save();g.translate(q.x,q.y);g.rotate(q.dreh);g.fillText(q.wort,0,.5);g.restore()}else g.fillText(q.wort,q.x,q.y+.5);return}
 if(q.punkte){g.fillStyle=q.c;g.beginPath();for(let i=0,n=Math.ceil(q.P.length*k);i<n;i++){const[x,y,r]=q.P[i];g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)}g.fill();return}
 if(q.voll){g.globalAlpha=q.a*k;g.fillStyle=q.c;g.beginPath();q.P[0].forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fill();return}
 g.strokeStyle=q.c;g.lineWidth=q.w;g.lineCap='round';g.lineJoin='round';g.beginPath();
 if(q.P.length>1)for(let i=0,n=Math.ceil(q.P.length*k);i<n;i++)q.P[i].forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));
 else{const L=q.P[0],m=(L.length-1)*k,n=Math.floor(m);g.moveTo(...L[0]);for(let i=1;i<=n;i++)g.lineTo(...L[i]);if(n<L.length-1&&m>n)g.lineTo(mix(L[n][0],L[n+1][0],m-n),mix(L[n][1],L[n+1][1],m-n))}
 g.stroke()}

/* What else lies over the map: structure points, eye, panels of the areas, messages. [center x, center y, width, height] */
function belegt(){const l=bild.parentElement.getBoundingClientRect(),R=[...K.sperren()],e=document.getElementById('orbit')?.getBoundingClientRect();if(e?.width&&e.bottom>l.top)R.push([e.left+e.width/2-l.left,(e.top+e.bottom)/2-l.top,Math.min(e.width,e.height)*.98,e.height*.98]);
 for(const q of document.querySelectorAll('#theatre:not(.expanded) .sect,#zeroZ,#keyZ,#cameraZ,#signalZ')){const b=q.getBoundingClientRect();if(b.width&&b.bottom>l.top)R.push([(b.left+b.right)/2-l.left,(b.top+b.bottom)/2-l.top,b.width,b.height])}return R}
/* Place and size of the astrolabe: as large as possible without covering structure points, eye, target or the first stations; among free places the one nearest to the line between structure point and target */
function platz(ziel){const{W,H,o}=K,oben=6,R=[...G.zu,[Math.min(W-175,o.x),o.y+138,350,116]];/* the last one: here the tip appears */
 const S1=G.beine.flatMap(b=>b.L.filter((_,i)=>i%9===0)),nah=(x,y,r)=>{let k=0;for(const[a,b,w,h]of R){const dx=Math.max(0,Math.abs(a-x)-w/2),dy=Math.max(0,Math.abs(b-y)-h/2),d=Math.hypot(dx,dy),e=Math.hypot(dx,Math.max(0,Math.abs(b-(y-r*1.16))-h/2));if(d<r+6)k+=(r+6-d)*3;if(e<r*.2)k+=(r*.2-e)*3}
  if(ziel){const d=Math.hypot((G.mitte[0]-x)/(G.rx+r+16),(G.mitte[1]-y)/(G.ry+r+10));if(d<1)k+=(1-d)*900}for(const[a,b]of S1){const d=Math.hypot(a-x,b-y);if(d<r+6)k+=(r+6-d)*.5}return k};
 const l=ziel?Math.hypot(ziel[0]-o.x,ziel[1]-o.y):1,wert=(x,y,r)=>nah(x,y,r)*9+(ziel?Math.abs((x-o.x)*(ziel[1]-o.y)-(y-o.y)*(ziel[0]-o.x))/l:Math.abs(y-H*.55))*.3+Math.abs(Math.hypot(x-o.x,y-o.y)-r-130)*.25+(ziel?Math.max(0,r+G.rs+190-Math.hypot(x-ziel[0],y-ziel[1]))*1.4:0)-r*1.2;
 /* Coarse grid first, then finer around the best place */
 let best=null;const pruefe=(x,y,r)=>{if(x<r+14||x>W-r-14||y<r*1.17+oben||y>H-r-8||r<74)return;const k=wert(x,y,r);if(!best||k<best.k)best={x,y,r,k}},r1=Math.min(200,H*.32,W*.2),st=Math.max(26,W/44);
 for(let r=r1;r>=74;r-=(r1-73)/5)for(let x=r+14;x<=W-r-14;x+=st)for(let y=r*1.17+oben;y<=H-r-8;y+=st*.8)pruefe(x,y,r);
 for(let e=st*.5,q=(r1-73)/10;e>2;e*=.55,q*=.55){if(!best)break;const{x,y,r}=best;for(let a=-2;a<3;a++)for(let b=-2;b<3;b++)for(let c=-1;c<2;c++)pruefe(x+a*e,y+b*e,Math.min(r1,r+c*q))}
 return best&&nah(best.x,best.y,best.r)<best.r*.9?best:null}

/* Course: legs between steps that follow each other. A leg rises like a throw; where steps stand close behind each other it swings to the open side, each one further out, so that none hides another. */
function beine(){const S0=Z.L.map(s=>s.k===0&&!s.c?{s,p:G.ziel,m:G.ziel}:s.c?{s,...(o=>({p:o.p,m:o.pin}))(ortVon(s.c))}:{s}),L=[],mitte=K.W/2;let eng=0;
 for(let k=1;k<S0.length;k++){const a=S0[k-1],b=S0[k];if(!a.p||!b.p)continue;const A=a.p,B=b.p,dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy),n=Math.max(26,Math.round(l/6)),P=[],flach=Math.abs(dx)>Math.max(90,Math.abs(dy)*.8),seite=(A[0]+B[0])/2<mitte?1:-1;
  if(flach){const h=Math.min(K.H*.3,28+l*.24);for(let i=0;i<=n;i++){const t=i/n;P.push([A[0]+dx*t,A[1]+dy*t-4*h*t*(1-t)])}}
  else{/* Loops around the seal, the crossing points in one row beside it */const e=eng++,mx=(A[0]+B[0])/2,w=Math.abs(mx-G.fuss[0])<G.rx?Math.abs(G.fuss[0]+seite*(G.rx*1.13+34+36*e)-mx):34+16*e,v=(dy<0?1:-1)*(12+7*e);for(let i=0;i<=n+10;i++){const t=i/(n+10);P.push([A[0]+dx*t+seite*w*Math.pow(S(PI*t),.7),A[1]+dy*t+v*S(TAU*t)])}}
  L.push({k,s:b.s,von:a,zu:b,L:P,flach,seite})}
 return{S0,L}}

function baue(){if(!K||!bild)return;const{W,H,F,o,N}=K,b=Math.round(W*(D=Math.min(2,devicePixelRatio||1))),h=Math.round(H*D);if(bild.width!==b||bild.height!==h){bild.width=fest.width=front.width=b;bild.height=fest.height=front.height=h}
 for(const c of[f,fv]){c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H)}T=[];fertig=0;const L=Z.L,s=Z.erst,hell=F.hell,a=F.a,rot=F.rot,spaet=s&&s.tage!==null&&s.tage<0;
 /* Target: peak and mast of its field. Not on the map: a point on the horizon, to the right for later and undated steps, to the left for earlier ones. */
 G={mitte:null,beine:[],fern:!!s&&!s.c,rx:0,ry:0,zu:belegt()};const rs=clamp(Math.min(H*.095,W*.095),30,58);
 if(s?.c){const q=ortVon(s.c),u0=q.m.u,v0=q.m.v,fuss=K.welt(u0,v0,0),R=clamp(Math.min(H*.35,W*(K.hand?.3:.16),Math.max(H*.2,Math.min(fuss[0],W-fuss[0])-4)),70,230),mass=(u,v)=>{const a=K.welt(u0-u,v0-v,0),b=K.welt(u0+u,v0+v,0);return Math.hypot(b[0]-a[0],b[1]-a[1])};
  /* On the ground a circle looks flat, 5 to 3. On the upright phone time runs into the depth and the areas lie side by side. */
  const tu=mass(.5,0),tv=mass(0,.5),hoch=Math.abs(K.welt(u0+.5,v0,0)[1]-K.welt(u0-.5,v0,0)[1])>tu*.7,cp=tu/(hoch?.6:1),rp=tv/(hoch?1:.6);
  Object.assign(G,{p:q.p,ziel:[q.pin[0],Math.max(rs+8,q.pin[1]-4)],fuss,R,boden:(r,w)=>K.welt(u0+r*R*C(w)/cp,v0+r*R*S(w)/rp,0).slice(0,2),relief:(r,w)=>{const u=u0+r*R*C(w)/cp,v=v0+r*R*S(w)/rp;return K.welt(u,v,u<0||u>N||v<0||v>K.bereiche.length?0:K.hoehe(u,v)+.01).slice(0,2)}});
  const E=[0,1,2,3].map(i=>G.boden(1,i*PI/2));G.rx=Math.abs(E[0][0]-E[2][0])/2;G.ry=Math.abs(E[1][1]-E[3][1])/2;
  /* In the front row the seal would leave the picture below: there it hovers as far above the ground as needed */const hub=clamp(Math.max(...E.map(e=>e[1]))+G.ry*.16+4-H+(K.hand?40:0),0,150),b0=G.boden;if(hub){G.boden=(r,w)=>{const p=b0(r,w);p[1]-=hub;return p};G.mitte=[fuss[0],fuss[1]-hub];G.ziel[1]=Math.min(G.ziel[1],Math.max(rs+8,G.mitte[1]-G.ry*.4))}}
 else if(s){const links=s.tag&&!K.rueck&&s.tag<K.start,y=clamp(K.welt(N/2,K.rv(-1.25),0)[1],H*.2,H*.5),R=clamp(H*.17,52,120),x=links?R+46:W-R-46;Object.assign(G,{p:[x,y],ziel:[x,y-rs*.55],fuss:[x,y],R,rx:R,ry:R,boden:(r,w)=>[x+r*R*C(w),y+r*R*S(w)],relief:null})}
 G.rs=rs;G.mitte||=G.fuss;const bb=s?beine():{S0:[],L:[]};G.beine=bb.L;G.S0=bb.S0;G.d=platz(G.ziel);
 const d=G.d,quelle=d||{x:o.x,y:o.y,r:K.schmal?0:46},phi=G.ziel?Math.atan2(G.ziel[1]-quelle.y,G.ziel[0]-quelle.x):-PI/2;G.phi=phi;
 if(!K.schmal)fussTeil();if(d)scheibe(d,phi);if(s){kurs();strahlTeil(quelle,phi);siegel();schrift()}else if(!d)wort('No open step is ready to start',o.x-70,o.y-70,hell,1,.5,{seite:'right',px:12});
 male(performance.now())

 /* Foot of the instrument at the structure point and the light it sends into the astrolabe */
 function fussTeil(){const sp=clamp(S(K.pitch),.3,.95),y=o.y+12,el=(r,n=72)=>bogen(0,0,1,0,TAU,n).map(([u,v])=>[o.x+u*r,y+v*r*sp]),E=w=>[C(w),S(w)*sp];
  for(const[r,al,w]of[[54,.9,1.1],[66,.9,1.1],[84,.55,.8],[88,.8,1]])zug(el(r),r===88?a:hell,al,w,0,.16);
  kamm(Array.from({length:28},(_,i)=>{const e=E(TAU*i/28);return[[o.x+e[0]*57,y+e[1]*57],[o.x+e[0]*(i%7?61:65),y+e[1]*(i%7?61:65)]]}),hell,.8,1,.04,.18);
  for(const k of[2,3])kamm(weben(7,k,.02).map(([p,q,u,v])=>[[o.x+54*(p*C(-PI/2)-q*S(-PI/2)),y+54*sp*(p*S(-PI/2)+q*C(-PI/2))],[o.x+54*(u*C(-PI/2)-v*S(-PI/2)),y+54*sp*(u*S(-PI/2)+v*C(-PI/2))]]),k===3?hell:a,.75,.8,.05,.2);
  if(!d)return;const dx=d.x-o.x,dy=d.y-o.y,l=Math.hypot(dx,dy),w=Math.atan2(dy,dx),n=[-S(w),C(w)],von=44,bis=l-d.r-3;if(bis-von<24)return;
  const breit=t=>mix(13,Math.min(46,d.r*.32),t),P=(t,q)=>{const m=mix(von,bis,t);return[o.x+C(w)*m+n[0]*q,o.y+S(w)*m+n[1]*q]};
  for(const q of[-1,-.5,.5,1])zug([P(0,q*breit(0)),P(1,q*breit(1))],q%1?a:hell,q%1?.5:.85,q%1?.7:1,.08,.22);
  for(let i=0;i<4;i++){const t=(i+.5)/4,m=P(t,0),r=breit(t);zug(bogen(0,0,1,0,TAU,40).map(([u,v])=>[m[0]+C(w)*u*r*.26+n[0]*v*r,m[1]+S(w)*u*r*.26+n[1]*v*r]),i%2?a:hell,.8,.9,.1+i*.03,.22+i*.03)}}

 /* The back of an astrolabe */
 function scheibe({x,y,r},phi){const z=[['grad',11],['std',21],['kal',19],['tier',17]];let innen=r;const da={};for(const[n,b]of z)if(n==='grad'||innen-b>=62){da[n]=b;innen-=b}
  voll(bogen(x,y,r+1),F.dunkel,.86,.08);let q=r;const ring=(r,al=.9,w=1,c=hell,t=.12)=>zug(bogen(x,y,r,phi,phi+TAU),c,al,w,t,t+.24);
  /* Throne and suspension ring, by which the instrument hangs */
  {const t=r*.2,k=[];for(let i=0;i<=24;i++){const v=-1+i/12,c=Math.abs(v);k.push([x+v*t,y-Math.sqrt(r*r-v*v*t*t)-t*.62*(1-c*c)*(1+.28*C(v*PI*3))])}zug(k,hell,.95,1.2,.1,.24);kamm(k.filter((_,i)=>i%2===0&&i>1&&i<23).map(p=>[p,[mix(p[0],x,.45),mix(p[1],y-r-2,.62)]]),a,.8,.8,.14,.26);const m=y-r-t*.62*1.28;zug(bogen(x,m-r*.045,r*.045),hell,.95,1.3,.16,.26);zug(bogen(x,m-r*.045-r*.075,r*.062),hell,.8,1,.18,.28)}
  /* Degrees */
  ring(r,1,1.5);ring(r-3,.6,.7);{const A=[],B=[];for(let i=0;i<360;i++){const w=i*GRAD-PI/2;(i%5?A:B).push(strahl(x,y,r-3,r-(i%10===0?10.5:i%5===0?8:5),w))}kamm(A,a,.7,.7,.16,.46);kamm(B,hell,.95,.9,.2,.44)}q-=da.grad;ring(q,.9,1);
  if(da.tier){/* Zodiac: Aries begins on the left, counter-clockwise */const m=q-da.tier/2;kamm(Array.from({length:12},(_,i)=>strahl(x,y,q,q-da.tier,PI-i*PI/6)),hell,.7,.8,.24,.4);TIERKREIS.forEach((n,i)=>{const w=PI-(i+.5)*PI/6,h=Math.floor(sonne(Z.T)/30)===i;kamm(zeichenLinien(n,x+m*C(w),y+m*S(w),6),h?hell:a,h?1:.85,h?1.3:1,.3+i*.012,.42+i*.012)});q-=da.tier;ring(q,.8,.8,a)}
  if(da.kal){/* Calendar: today and the next 364 days, each where the sun stands on it */const W0=t=>PI-sonne(t)*GRAD,A=[],B=[];for(let k=0;k<365;k++){const t=P.addD(Z.T,k),erst=t.endsWith('-01');(erst?B:A).push(strahl(x,y,q,q-(erst?da.kal:P.diffD('2024-01-01',t)%7===0?5.5:3),W0(t)));if(t.endsWith('-15')){const w=W0(t),n=(q-da.kal/2-1.5),o=S(w)>.2;wort(P.fDk(t).split(' ')[1],x+n*C(w),y+n*S(w),hell,.85,.4+k*.0004,{px:11,dreh:w+(o?-PI/2:PI/2)})}}
   kamm(A,a,.75,.7,.28,.56);kamm(B,hell,.75,.9,.3,.5);const inn=q-da.kal,M0=new Map();for(const x of P.open())if(x.e){const n=P.diffD(Z.T,x.e);if(n>=0&&n<365)M0.set(x.e,(M0.get(x.e)||0)+1)}
   punkte([...M0].map(([t,n])=>{const w=W0(t);return[x+inn*C(w),y+inn*S(w),1.1+Math.min(3,n)*.45]}),hell,1,.45,.6);
   const w0=W0(Z.T);voll([[x+(q+3)*C(w0-.035),y+(q+3)*S(w0-.035)],[x+(q+3)*C(w0+.035),y+(q+3)*S(w0+.035)],[x+(q-7)*C(w0),y+(q-7)*S(w0)]],hell,1,.5);
   if(s&&s.tage!==null&&Math.abs(s.tage)<365&&s.tage){const v=-Math.abs(((sonne(s.x.e)-sonne(Z.T))*Math.sign(s.tage)+360)%360)*Math.sign(s.tage)*GRAD,e=[x+(inn+2.5)*C(w0+v),y+(inn+2.5)*S(w0+v)];zug(bogen(x,y,inn+2.5,w0,w0+v,Math.max(4,Math.ceil(Math.abs(v)*40))),spaet?rot:hell,1,2.4,.52,.66);voll(raute(...e,4.6),spaet?rot:hell,1,.64)}
   q=inn;ring(q,.9,1)}
  if(da.std){/* The 24 planetary hours of today: 6:00 left, noon top. The hours of the next steps are bright. */const m=q-da.std/2;kamm(Array.from({length:24},(_,i)=>strahl(x,y,q,q-(i%6?4:da.std),PI+TAU*i/24)),hell,.7,.8,.34,.5);
   for(let i=0;i<24;i++){const w=PI+TAU*(i+.5)/24,k=(i-Z.std.i+24)%24,an=k<Math.max(1,Z.n);kamm(zeichenLinien(Z.std.herr(i),x+m*C(w),y+m*S(w),an?6.2:5.4),an?hell:a,an?1:i<Z.std.i?.45:.72,an?1.35:.95,.36+i*.006,.46+i*.006);if(!k)voll([...bogen(x,y,q-1,w-PI/24,w+PI/24,8),...bogen(x,y,q-da.std+1,w+PI/24,w-PI/24,8)],hell,.24,.5)}
   const w=PI+TAU*Z.std.teil;{const e=q-da.std;voll([[x+(e+8)*C(w),y+(e+8)*S(w)],[x+(e-1)*C(w-.05),y+(e-1)*S(w-.05)],[x+(e-1)*C(w+.05),y+(e-1)*S(w+.05)]],hell,1,.54)}q-=da.std;ring(q,.9,1)}
  /* Square of Mars with the sigil of the recommended order */
  const e=q*.692,c=2*e/5,ort=n=>{const i=M.QUADRAT[5].indexOf(n);return[x-e+(i%5+.5)*c,y-e+((i/5|0)+.5)*c]},ecke=[[x-e,y-e],[x+e,y-e],[x+e,y+e],[x-e,y+e],[x-e,y-e]],an=new Set(L.map(s=>s.zahl));
  zug(ecke,hell,.95,1.2,.36,.5);{const v=e+3;zug([[x-v,y-v],[x+v,y-v],[x+v,y+v],[x-v,y+v],[x-v,y-v]],a,.7,.7,.38,.52)}kamm([1,2,3,4].flatMap(i=>[[[x-e+i*c,y-e],[x-e+i*c,y+e]],[[x-e,y-e+i*c],[x+e,y-e+i*c]]]),a,.42,.7,.4,.54);
  kamm([0,1,2,3].flatMap(k=>Array.from({length:13},(_,i)=>{const t=-e+i*e/6,l=e+(i%3?5.5:8),w=k*PI/2;return[[x+t*C(w)-(e+3)*S(w),y+t*S(w)+(e+3)*C(w)],[x+t*C(w)-l*S(w),y+t*S(w)+l*C(w)]]})),hell,.6,.8,.42,.56);
  if(c>=17)M.QUADRAT[5].forEach((n,i)=>{const p=ort(n);wort(String(n),p[0],p[1],a,.8,.42+i*.006,{px:11})});
  const lücke=(e+q)/2+2;if(q-e>17){const st=Z.std;[[Z.std.herr(0),-PI/2],[st.herr(st.i),0],[TIERKREIS[Math.floor(sonne(Z.T)/30)],PI/2],['Mars',PI]].forEach(([n,w],i)=>kamm(zeichenLinien(n,x+lücke*C(w),y+lücke*S(w),6),hell,.85,1.1,.5+i*.02,.58+i*.02))}
  G.sigill=null;if(L.length){const P1=[];let vor=null;for(const s of L){const p=ort(s.zahl);if(vor===s.zahl)P1.push(...bogen(p[0]+c*.2,p[1]-c*.2,c*.28,PI*.75,PI*.75+TAU,14));else P1.push(p);vor=s.zahl}
   G.sigill=L.map(s=>ort(s.zahl));const A=P1[0],B=P1[P1.length-1],V=P1[P1.length-2]||[A[0]-1,A[1]],w=Math.atan2(B[1]-V[1],B[0]-V[0]);if(P1.length>1){zug(P1,F.dunkel,.8,5,.56,.8);zug(P1,hell,1,2.1,.56,.8)}zug(bogen(A[0],A[1],c*.5),hell,1,1.7,.54,.6);{const u=c*.62,v=c*.42,e=[B[0]+C(w)*v,B[1]+S(w)*v];zug([[e[0]-S(w)*u,e[1]+C(w)*u],[e[0]+S(w)*u,e[1]-C(w)*u]],hell,1,2.4,.8,.84)}
   /* The numbers of the steps stand on the line, so that both can be read */if(c>=17)for(const n of an){const p=ort(n);voll(bogen(p[0],p[1],c*.36),F.dunkel,.94,.8);zug(bogen(p[0],p[1],c*.36),hell,.9,1,.8,.86);wort(String(n),p[0],p[1],hell,1,.82,{px:11,fett:700})}}
  /* Alidade: only outside the square, the figure in the middle stays free. At its tip a vernier: eleven marks on the length of ten, the mark that meets a degree is the tenth. */
  for(const v of[0,PI]){const w=phi+v,nx=-S(w),ny=C(w),X=(m,q)=>[x+C(w)*m+nx*q,y+S(w)*m+ny*q];{const L=[X(r-da.grad,-2.8),X(r+3,-2.8),X(r+16,0),X(r+3,2.8),X(r-da.grad,2.8),X(r-da.grad,-2.8)];voll(L,F.dunkel,1,.5);zug(L,hell,1,1.3,.5,.62)}punkte(Array.from({length:Math.max(0,Math.floor((r-da.grad-q)/4))},(_,i)=>[...X(q+2+i*4,0),.55]),hell,.6,.5,.6);zug([X(r+4,-11),X(r+4,-3.4)],hell,1,2,.6,.66);zug([X(r+4,3.4),X(r+4,11)],hell,1,2,.6,.66);
   if(!v&&G.ziel){const g0=((phi/GRAD+90)%360+360)%360,j0=Math.round((1-(g0%1))*10)%10;kamm(Array.from({length:11},(_,j)=>strahl(x,y,r+2,r+(j===j0?10:5.5),w+(4+j*.9)*GRAD)),hell,.95,1,.6,.7);zug(bogen(x,y,r+2,w+3.4*GRAD,w+13.6*GRAD),hell,.9,1,.58,.68)}}}

 /* Sight of the target: a ring for each day until the deadline, red diamonds for the days past it */
 function strahlTeil(q,phi){const z=G.ziel,ux=C(phi),uy=S(phi),l=Math.hypot(z[0]-q.x,z[1]-q.y),von=q.r+18,bis=l-rs-9;if(bis-von<30)return;const breit=t=>mix(4,rs*.92,t),X=(t,k)=>{const m=mix(von,bis,t);return[q.x+ux*m-uy*k,q.y+uy*m+ux*k]};
  voll([X(0,-4),X(1,-breit(1)),X(1,breit(1)),X(0,4)],hell,.07,.5);for(const v of[-1,1])zug([X(0,v*4),X(1,v*breit(1))],hell,.95,1.1,.42,.6);const n=Math.floor((bis-von)/6);punkte(Array.from({length:n},(_,i)=>[...X(i/n,0),i%5?.6:1.3]),hell,.8,.44,.62);
  const t=s.tage,m=t===null?0:Math.min(14,Math.abs(t));G.ringe=m;if(t>0)for(let i=0;i<m;i++){const w=(i+.7)/(m+.4),p=X(w,0),r=breit(w);for(const e of i%7===6?[1,.8]:[1])zug(bogen(0,0,1,0,TAU,40).map(([u,v])=>[p[0]+ux*u*r*.3*e-uy*v*r*e,p[1]+uy*u*r*.3*e+ux*v*r*e]),i===m-1?hell:a,i===m-1?1:.9,i===m-1?1.5:1,.48+.12*i/m,.58+.12*i/m)}
  else if(t<0)for(let i=0;i<m;i++){const p=X(1-(i+1)*Math.min(.09,.8/m),0);voll(raute(...p,6),rot,1,.6+.01*i)}}

 /* Seal on the ground */
 function siegel(){const E=G.boden,w0=G.fern?-PI/2:(()=>{const d=G.d||o,m=1/Math.hypot(d.x-G.mitte[0],d.y-G.mitte[1]);let best=0,bw=0;for(let i=0;i<72;i++){const p=E(1,i*PI/36),x=p[0]-G.mitte[0],y=p[1]-G.mitte[1],k=(x*(d.x-G.mitte[0])+y*(d.y-G.mitte[1]))*m/Math.hypot(x,y);if(k>best){best=k;bw=i*PI/36}}return bw})(),kreis=(r,w=1,al=.9,c=hell,t=.5)=>zug(Array.from({length:97},(_,i)=>E(r,w0+TAU*i/96)),c,al,w,t,t+.2),v=TAU/28,D28=tage28(),max=Math.max(1,...D28.map(d=>d.frei));G.w0=w0;halb=G.fern;
  voll(Array.from({length:73},(_,i)=>E(1,TAU*i/72)),F.dunkel,.84,.46);kreis(1,1.4,1);kreis(.88,1,.9,hell,.52);kreis(.86,.7,.6,a,.53);kreis(.79,.7,.7,a,.54);kreis(.30,1.1,.9,hell,.6);kreis(.26,.7,.7,a,.61);
  kamm(D28.map((_,i)=>[E(.88,w0+v*(i-.5)),E(i%7?1:1.08,w0+v*(i-.5))]),hell,.8,.9,.54,.7);
  D28.forEach((d,i)=>{if(!d.frei)return;const r=.88+.12*d.frei/max,A=w0+v*(i-.38),B=w0+v*(i+.38);voll([E(.88,A),E(.88,w0+v*i),E(.88,B),E(r,B),E(r,w0+v*i),E(r,A)],a,.62,.58+i*.004)});
  punkte(D28.flatMap((d,i)=>Array.from({length:Math.min(3,d.n)},(_,k)=>[...E(1.05+k*.05,w0+v*i),1.7])),hell,1,.66,.76);
  if(s.tage!==null&&s.tage>=0&&s.tage<28){const A=w0+v*(s.tage-.5),B=w0+v*(s.tage+.5);voll([E(.3,A),E(1,A),E(1,w0+v*s.tage),E(1,B),E(.3,B)],hell,.2,.68);kamm([[E(.3,A),E(1,A)],[E(.3,B),E(1,B)]],hell,1,1.3,.66,.74)}
  kamm([0,1,2,3].map(i=>[E(.05,w0+i*PI/2),E(.26,w0+i*PI/2)]),hell,.8,.9,.62,.7);
  punkte(Array.from({length:140},(_,i)=>[...E(1.13,w0+TAU*i/140),i%5?.6:1.4]),hell,.8,.56,.76);
  if(G.relief){/* The mountain of the target, by the real relief: contours, each filled, so that it hides what lies behind it */vorn=true;const q=[.5,.42,.34,.27,.2,.13,.07],K0=q.flatMap(r=>Array.from({length:24},(_,i)=>G.relief(r,TAU*i/24))).concat([G.p,G.ziel]),x0=Math.max(0,Math.floor(Math.min(...K0.map(p=>p[0])))-4),y0=Math.max(0,Math.floor(Math.min(...K0.map(p=>p[1])))-4);G.berg=[x0,y0,Math.min(W-x0,Math.ceil(Math.max(...K0.map(p=>p[0])))+5-x0),Math.min(H-y0,Math.ceil(Math.max(...K0.map(p=>p[1])))+5-y0)];q.forEach((r,j)=>{const P0=Array.from({length:49},(_,i)=>G.relief(r,TAU*i/48));if(r<.3)voll(P0,F.dunkel,.72,.56+j*.02);punkte(Array.from({length:Math.round(20+r*150)},(_,i,L)=>[...G.relief(r,TAU*i/Math.round(20+r*150)),j===6?1:.62+.05*j]),j%2?hell:a,.9,.58+j*.02,.68+j*.02)});kamm(Array.from({length:12},(_,i)=>[.5,.42,.34,.27,.2,.13,.07,0].map(r=>G.relief(r,TAU*i/12))),a,.42,.7,.62,.76);zug([G.p,G.ziel],hell,.9,1.1,.66,.72);vorn=false}
  halb=false;if(G.fern){/* On the horizon the seal rises half: ground line with marks */const[x,y]=G.fuss;zug([[x-R0()*1.35,y],[x+R0()*1.35,y]],hell,1,1.4,.46,.6);kamm(Array.from({length:19},(_,i)=>[[x+(i-9)*R0()*.15,y],[x+(i-9)*R0()*.15,y+(i%3?4:8)]]),hell,.8,1,.5,.64)}}
 function R0(){return G.R}

 /* Course through the steps: two strands around each other, as far apart as the step is long, one rung per hour */
 function kurs(){const bereich=s=>K.farben[s.i]||a;G.marken=[];for(const b of G.beine){const k=b.k,al=1-.5*(k-1)/Math.max(1,MAX-1),t0=.58+.14*(k-1)/MAX,n=b.L.length-1,w=b.s.h?clamp(2.2+b.s.h*.55,2.4,10):1.6,wl=Math.max(1,Math.round(n*6/58)),Q=v=>b.L.map((p,i)=>{const c=b.L[Math.max(0,i-1)],d=b.L[Math.min(n,i+1)],l=Math.hypot(d[0]-c[0],d[1]-c[1])||1,q=v*w*S(PI*wl*i/n);return[p[0]-(d[1]-c[1])/l*q,p[1]+(d[0]-c[0])/l*q]}),A=Q(1),B=Q(-1),farbe=bereich(b.s);
   zug(b.L,F.dunkel,.55,2*w+4,t0,t0+.14);zug(A,hell,al,1.4,t0,t0+.16);zug(B,farbe,al,1.4,t0,t0+.16);const h=Math.min(40,Math.ceil(b.s.h||0));if(h)kamm(Array.from({length:h},(_,i)=>{const j=(i+.5)/h*n,u=Math.floor(j);return[A[u],B[u]]}),hell,al*.75,.9,t0+.06,t0+.18);
   if(b.flach)kamm(b.L.filter((_,i)=>i%5===0&&i&&i<n).map((p,i,L)=>{const t=(i+1)/(L.length+1),y=mix(b.L[0][1],b.L[n][1],t);return[p,[p[0],Math.min(y,p[1]+90)]]}),a,.32*al,.7,t0+.08,t0+.2);
   /* Seal of the station on the ground */const[x,y]=b.zu.p;zug(bogen(0,0,1,0,TAU,36).map(([u,v])=>[x+u*15,y+v*9]),hell,al,1.2,t0+.14,t0+.2);kamm(Array.from({length:12},(_,i)=>[[x+17*C(i*PI/6),y+10.2*S(i*PI/6)],[x+20*C(i*PI/6),y+12*S(i*PI/6)]]),hell,al*.8,1,t0+.15,t0+.2)}
  /* Only when all strands lie there, so that none of them covers a number */
  for(const b of G.beine)marke(b.s,b.L[Math.round((b.L.length-1)/2)],1-.5*(b.k-1)/Math.max(1,MAX-1),.88+.03*(b.k-1)/MAX);
  /* Way marks: number in the order and sign of the hour, moved apart where they would touch */
  function marke(s,p,al,t){let[x,y]=p;for(let v=0;v<40&&(G.marken.some(m=>Math.hypot(m.x-x,(m.y-y)*.7)<27)||y<14);v++){const w=v*2.4,q=4+v*2.2;x=p[0]+q*C(w);y=p[1]+q*S(w)}x=clamp(x,16,W-16);y=clamp(y,16,H-16);G.marken.push({x,y,k:s.k,s});
   if(Math.hypot(x-p[0],y-p[1])>12)zug([p,[x,y]],bereich(s),al*.8,.8,t,t+.05);voll(bogen(x,y,12.5),F.dunkel,.92,t);zug(bogen(x,y,12.5),bereich(s),Math.max(.75,al),1.6,t,t+.06);kamm(zeichenLinien(s.planet,x,y,6.6),hell,Math.max(.85,al),1.3,t+.02,t+.08);const z=y+(y>H-34?-20:20);voll([[x-6,z-7],[x+6,z-7],[x+6,z+7],[x-6,z+7]],F.dunkel,.9,t);wort(String(s.k+1),x,z,hell,Math.max(.85,al),t+.04,{px:12,fett:700})}}

 /* Name, hours and days of the first step */
 function schrift(){const[x,y]=G.ziel,t=s.titel.length>30?s.titel.slice(0,28).trimEnd()+'…':s.titel,z=[dauer(s),frist(s)].join(' · '),n=G.fern?'not on the map: '+fern(K,s):'',mass=(t,p)=>(f.font=p+'px '+MONO,f.measureText(t).width);
  const b=Math.max(mass(t,'600 13'),mass(z,'500 12')+(spaet?14:0),mass(n,'500 12'))+14,hh=n?52:36,frei=(l,o)=>{let k=Math.max(0,4-l,l+b-W+4,4-o)*99;const nah=(x,y,g)=>x>l-g&&x<l+b+g&&y>o-g&&y<o+hh+g;for(const[p,q,w,h]of G.zu)k+=60*(Math.abs(p-l-b/2)<(w+b)/2&&Math.abs(q-o-hh/2)<(h+hh)/2);for(const b of G.beine)for(let i=0;i<b.L.length;i+=2)k+=3*nah(...b.L[i],6);if(d)k+=60*(Math.hypot(Math.max(0,Math.abs(l+b/2-d.x)-b/2),Math.max(0,Math.abs(o+hh/2-d.y)-hh/2))<d.r+8);for(let i=0;i<20;i++)k+=2*nah(mix(x,quelle.x,i/20),mix(y,quelle.y,i/20),rs*.8*(1-i/20));if(!G.fern)for(const[u,v]of[[0,0],[.5,0],[1,0],[0,1],[.5,1],[1,1]])k+=7*(Math.hypot((l+b*u-G.mitte[0])/G.rx,(o+hh*v-G.mitte[1])/G.ry)<1.14);return k};
  /* Ten places beside the target, the first that hides least */
  let X=0,Y=0,rechts=true,gut=1e9;for(const[r,q]of G.fern?[[x<W/2,-.1]]:[[true,-1.2],[false,-1.2],[true,-1.6],[false,-1.6],[true,-2.1],[false,-2.1],[true,-.2],[false,-.2],[true,.9],[false,.9]]){const X0=x+(r?1:-1)*((G.fern?G.R*1.2:rs)+16),Y0=G.fern?G.fuss[1]+10:y+rs*q,l0=r?X0-6:X0-b+6,l1=clamp(l0,4,W-b-4),k=frei(l1,Y0-28)+Math.abs(l1-l0)*.6;if(k<gut){gut=k;X=X0+l1-l0;Y=Y0;rechts=r}}const l=rechts?X-6:X-b+6;G.schild=[l,Y-28,b,hh];
  voll([[l,Y-28],[l+b,Y-28],[l+b,Y-28+hh],[l,Y-28+hh]],F.dunkel,.88,.78);zug([[x+(rechts?1:-1)*rs*.8,y+rs*clamp((Y-y)/rs,-.7,.7)],[rechts?l:l+b,Y-28+hh],[rechts?l+b:l,Y-28+hh]],hell,1,1.1,.76,.86);
  wort(t,X,Y-17,hell,1,.8,{seite:rechts?'left':'right',px:13,fett:600});wort(z,X+(spaet?rechts?13:0:0),Y-1,spaet?rot:hell,1,.84,{seite:rechts?'left':'right',px:12});if(spaet)voll(raute(rechts?X+4:X-mass(z,'500 12')-9,Y-1,5),rot,1,.84);if(n)wort(n,X,Y+15,a,1,.86,{seite:rechts?'left':'right',px:12})}}

/* What turns: dreht draws star and vernier of the seal, which run against each other, kugel the sphere around the target and a light through the order. p: progress of the construction */
const laeuft=(t,p)=>Z.n>1&&p>=1&&bewegt()?(t*.32)%(Z.n-1+.8):-1;
function dreht(g,t,p){const F=K.F,hell=F.hell,a=F.a,E=G.boden,n=Z.n,w=G.w0+t*.045,lin=(P,k)=>{g.beginPath();for(let i=0,m=Math.ceil(P.length*k);i<m;i++){g.moveTo(P[i][0][0],P[i][0][1]);g.lineTo(P[i][1][0],P[i][1][1])}g.stroke()};
 const lauf=laeuft(t,p),hier=lauf<0?0:Math.min(n-1,Math.floor(lauf+.12));g.lineCap='round';g.save();if(G.fern){g.beginPath();g.rect(0,0,K.W,G.fuss[1]);g.clip()}
 {const k=phase(p,.58,.86),ort=([p,q,u,v])=>[E(.76*Math.hypot(p,q),w+Math.atan2(q,p)),E(.76*Math.hypot(u,v),w+Math.atan2(v,u))];
  if(k){if(n>1){g.strokeStyle=hell;g.globalAlpha=1;g.lineWidth=1.25;lin(weben(n,Z.stern,.022).map(ort),k)}
   /* 27 marks against 28 days: where two meet, one lights up, and that place runs round 28 times as fast as the ring */const u=G.w0-t*.02,e=[];let gut=9,wo=0;for(let i=0;i<27;i++){const v=u+TAU*i/27,r=Math.abs((((v-G.w0)/(TAU/28)+.5)%1+1)%1-.5);if(r<gut){gut=r;wo=v}e.push([E(.80,v),E(.85,v)])}g.strokeStyle=hell;g.globalAlpha=.75;g.lineWidth=1;lin(e,k);g.globalAlpha=1;g.lineWidth=2.4;lin([[E(.79,wo),E(.88,wo)]],k)}
  const m=phase(p,.76,.94);if(m)for(let i=0;i<n;i++){const q=E(n>1?.76:.0001,w+TAU*i/n),st=Z.L[i],r=(i===hier?13:10.5)*m;g.globalAlpha=.94;g.fillStyle=F.dunkel;g.beginPath();g.arc(q[0],q[1],r,0,TAU);g.fill();g.globalAlpha=1;g.strokeStyle=i===hier?hell:K.farben[st.i]||a;g.lineWidth=i===hier?1.9:1.4;g.stroke();g.strokeStyle=hell;g.lineWidth=1.2;g.beginPath();for(const L of zeichenLinien(st.planet,q[0],q[1],r*.56))L.forEach((c,j)=>j?g.lineTo(...c):g.moveTo(...c));g.stroke()}}
 g.restore()}
function kugel(g,t,p){const s=Z.erst,F=K.F,hell=F.hell,n=Z.n,{rs}=G,[x,y]=G.ziel,lauf=laeuft(t,p);g.lineCap='round';
 /* Armillary sphere: equator, tropics, polar circles, meridians, belt of the zodiac. On the equator a bead per hour of the step. */
 const k=phase(p,.5,.8);if(!k)return;const d=t*.22,c1=C(.46),s1=S(.46),c2=C(.4),s2=S(.4),r=rs*k,pr=([u,v,z])=>{const X=u*C(d)-v*S(d),Y=u*S(d)+v*C(d),Y1=Y*c1-z*s1,Z1=Y*s1+z*c1;return[x+r*(X*c2+Z1*s2),y-r*(-X*s2+Z1*c2),Y1]};
 g.globalAlpha=.42;g.fillStyle=F.dunkel;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
 for(const vorn of[false,true])for(const[P0,al,c,lw]of KUGEL){g.strokeStyle=F[c];g.globalAlpha=vorn?al:al*.3;g.lineWidth=vorn?lw:.7;g.beginPath();let an=false;for(const q of P0){const z=pr(q);if((z[2]<=0)===vorn){an?g.lineTo(z[0],z[1]):g.moveTo(z[0],z[1]);an=true}else an=false}g.stroke()}
 g.globalAlpha=1;g.strokeStyle=hell;g.lineWidth=1.2;g.beginPath();g.arc(x,y,r+2.5,0,TAU);g.stroke();const h=Math.min(24,Math.ceil(s.rest||s.h));g.fillStyle=hell;for(let i=0;i<h;i++){const z=pr([C(TAU*i/h),S(TAU*i/h),0]);g.globalAlpha=z[2]<=0?1:.4;g.beginPath();g.arc(z[0],z[1],z[2]<=0?2.6:1.7,0,TAU);g.fill()}
 /* Axis and cross hairs, in line with the sight */{const N1=pr([0,0,1.22]),S1=pr([0,0,-1.22]);g.globalAlpha=1;g.lineWidth=1.3;g.beginPath();g.moveTo(N1[0],N1[1]);g.lineTo(S1[0],S1[1]);const m=r+6;for(let i=0;i<4;i++){const w=G.phi+i*PI/2;if(i===2)continue;g.moveTo(x+m*C(w),y+m*S(w));g.lineTo(x+(m+25)*C(w),y+(m+25)*S(w));for(let j=0;j<5;j++){const l=j%2?2.4:4.2,q=m+4+j*5;g.moveTo(x+q*C(w)-l*S(w),y+q*S(w)+l*C(w));g.lineTo(x+q*C(w)+l*S(w),y+q*S(w)-l*C(w))}}g.stroke()}
 /* One light through the order: on the course and on the sigil at the same time */
 if(lauf>=0){const i=Math.floor(lauf),q=weich(clamp(lauf-i));if(i<n-1){const punkt=(L,q,r)=>{const m=q*(L.length-1),j=Math.min(L.length-2,Math.floor(m));g.globalAlpha=1;g.fillStyle=hell;g.beginPath();g.arc(mix(L[j][0],L[j+1][0],m-j),mix(L[j][1],L[j+1][1],m-j),r,0,TAU);g.fill()},b=G.beine.find(b=>b.k===i+1);if(b)for(let v=5;v>=0;v--)punkt(b.L,Math.max(0,q-v*.035),3.6-v*.5);if(G.sigill)for(let v=3;v>=0;v--)punkt([G.sigill[i],G.sigill[i+1]],Math.max(0,q-v*.06),3-v*.5)}}}

function male(ms){if(!K||!G||!g)return;const{W,H,F}=K,p=bewegt()?clamp((ms-seit)/DAUER):1,t=bewegt()?(ms-seit)/1000:0;
 /* Once everything stands, the veil over the map goes under the stored picture: then a frame is one copy, the mountain and what turns */
 const steht=p>=1&&fertig===T.length;if(steht&&!G.steht){G.steht=true;f.globalCompositeOperation='destination-over';f.globalAlpha=.78;f.fillStyle=F.dunkel;f.fillRect(0,0,W,H);f.globalCompositeOperation='source-over'}
 g.setTransform(D,0,0,D,0,0);g.globalAlpha=1;if(steht){g.globalCompositeOperation='copy';g.drawImage(fest,0,0,W,H);g.globalCompositeOperation='source-over'}else{g.clearRect(0,0,W,H);g.globalAlpha=.78*phase(p,0,.25);g.fillStyle=F.dunkel;g.fillRect(0,0,W,H)}
 /* Finished parts go onto the stored picture once, in the order of their list; the ones being drawn lie above it */
 for(const q of T)if(!q.da&&p>=q.t1){q.da=true;setze(q.vorn?fv:f,q,1);fertig++}
 const lage=(b,v)=>{g.globalAlpha=1;if(v&&G.berg){const[x,y,w,h]=G.berg;g.drawImage(b,x*D,y*D,w*D,h*D,x,y,w,h)}else if(!v&&!steht)g.drawImage(b,0,0,W,H);if(fertig<T.length)for(const q of T)if(!q.da&&!!q.vorn===v&&p>q.t0)setze(g,q,weich(clamp((p-q.t0)/(q.t1-q.t0))))};lage(fest,false);if(Z.erst){dreht(g,t,p);lage(front,true);kugel(g,t,p)}g.globalAlpha=1}
function lauf(ms){uhr=null;if(!an||document.hidden)return;const t0=performance.now();male(ms);Visier.dauer=performance.now()-t0;if(bewegt())uhr=Look.spaeter(lauf,ms-seit<DAUER?0:40)}
function los(){Look.halt(uhr);uhr=an?Look.spaeter(lauf,0):null}
/* Pointing at the structure point: v true or false. On the phone a finger that stays on the button counts as pointing (js/map.js). */
function zeige(v){v=!!v&&!!K?.o;if(v===an)return;an=v;
 if(!bild){const land=document.getElementById('land');if(!land)return;bild=document.createElement('canvas');bild.id='visierbild';bild.hidden=true;bild.setAttribute('aria-hidden','true');document.getElementById('topo').after(bild);g=bild.getContext('2d');fest=document.createElement('canvas');f=fest.getContext('2d');front=document.createElement('canvas');fv=front.getContext('2d')}
 clearTimeout(weg);if(v){seit=performance.now();bild.hidden=false;baue();bild.classList.add('an');los()}else{bild.classList.remove('an');weg=setTimeout(()=>{bild.hidden=true;bild.width=fest.width=front.width=0/* gives the memory back */},bewegt()?240:0)}}
addEventListener('visibilitychange',()=>{if(an)los()});Look.neu(()=>{if(an)los()});
/* For tests: what stands where */
const lage=()=>G&&Z&&{an,scheibe:G.d&&[G.d.x,G.d.y,G.d.r],ziel:G.ziel,fern:G.fern,stationen:Z.L.map(s=>({id:s.id,zahl:s.zahl,planet:s.planet,im:!!s.c})),beine:G.beine.map(b=>[b.k-1,b.k]),marken:(G.marken||[]).map(m=>[m.x,m.y,m.k]),stern:[Z.n,Z.stern],ringe:G.ringe||0,schild:G.schild,fertig:fertig===T.length};
return{ruhe,licht,knopf,zeige,male,neu:baue,lage,satz,stand,stunde,sonne,weben,ordnung:()=>K?ordnung(K):[],dauer:0}})();
