'use strict';
/* Backdrop: neon city in the rain, glyph rain and arcane rain (version 2).
   Look.f holds the colors for all drawing areas, Look.id the name of the look, Look.neu(f) calls f after every change. */
const Look=(()=>{const hoerer=[];return{id:'arkan',f:null,neu:f=>hoerer.push(f),melde(){for(const f of hoerer)f()}}})();
{
const PAL={
 /* a lead color, hell highlight, dunkel ground, kante quiet line, rot danger, gold award and hint, frei water and free hours */
 stadt:{a:'#63d4ff',hell:'#ccedff',dunkel:'#01050b',kante:'#31688a',rot:'#ff2751',gold:'#ffd45c',frei:'#59dfff',regen:'#56fba6',puls:'#d5ffea',dunst:'#08203199',augeA:'#63e6ff',augeB:'#c3eeff',augeRot:'#ff375c',augeGlut:['#0a3341','#04100d','#02060500'],augeKern:'#ffcee0',kreuz:'#e3ffe9'},
 nacht:{a:'#56ff9a',hell:'#d8ffdf',dunkel:'#000502',kante:'#267853',rot:'#ff2751',gold:'#ffd45c',frei:'#59dfff',regen:'#56fba6',puls:'#d5ffea',dunst:'#03261599',augeA:'#61ff9a',augeB:'#b4ffd4',augeRot:'#ff375c',augeGlut:['#0c3922','#04100d','#02060500'],augeKern:'#ffcee0',kreuz:'#e3ffe9'},
 arkan:{a:'#b57aff',hell:'#f3eaff',dunkel:'#000000',kante:'#4a22a0',rot:'#ff2e88',gold:'#ffbdf0',frei:'#7388ff',regen:'#8a3dff',puls:'#ffffff',dunst:'#12043199',augeA:'#a862ff',augeB:'#e2cdff',augeRot:'#ff2e88',augeGlut:['#1d0647','#080214','#00000000'],augeKern:'#ffe0f4',kreuz:'#f3eaff'}};
const LOOKS=['arkan','nacht','stadt'],NAME={arkan:'Arcane rain',nacht:'Code rain',stadt:'Neon city'},THEMA={arkan:'#000000',nacht:'#000000',stadt:'#05070e'};
const farben=()=>{const c=getComputedStyle(document.documentElement);Look.id=L.look;Look.f={...PAL[L.look],bereich:(typeof P==='undefined'?['beruf','studium','sicht','geld','projekt','leben']:P.BEREICHE).map(b=>c.getPropertyValue('--'+b).trim()||PAL[L.look].a),tinte:c.getPropertyValue('--ink').trim(),matt:c.getPropertyValue('--mut').trim(),linie:c.getPropertyValue('--line2').trim()}};
const R=document.documentElement,RM=matchMedia('(prefers-reduced-motion: reduce)'),K='kairos2-look';
let L={look:'arkan',mv:!RM.matches};try{Object.assign(L,JSON.parse(localStorage.getItem(K)||'{}'))}catch(_){}
if(!LOOKS.includes(L.look))L.look='arkan';
/* Shared clock: rain, map, eye and lenses draw at the same moments, in between the browser rests. On the phone the grid is coarser,
   and if nothing is touched for a while there are fewer frames. That saves battery. Look.spaeter(f,ms) calls f(time) after ms at the earliest, Look.halt(x) cancels it. */
const HANDY=matchMedia('(pointer:coarse),(max-width:760px),(max-height:500px) and (max-width:1199px)');let wach=performance.now();
for(const e of['pointerdown','pointermove','keydown','wheel','scroll'])addEventListener(e,()=>{wach=performance.now()},{passive:true,capture:true});
/* On a small screen the rain falls only over the battlefield. Everywhere else it would lie under text and cost battery, so it is not even computed. Look.sparen(true): power saving, the backdrop stands still. */
const ENG=matchMedia('(max-width:760px),(max-height:500px) and (max-width:1199px)'),frei=()=>!ENG.matches||document.body.classList.contains('atWar');let faul=false;
Look.spar=false;Look.handy=()=>HANDY.matches;Look.tempo=()=>{if(Look.spar)return 4;if(!HANDY.matches)return 1;const r=performance.now()-wach;return r>6e4||document.querySelector('dialog[open]:not(#anfang)')?4:r>2e4?2:1};
Look.spaeter=(f,ms)=>{const g=HANDY.matches?80:40,j=performance.now(),x={r:0};x.t=setTimeout(()=>{x.r=requestAnimationFrame(f)},Math.max(0,Math.round((j+Math.max(ms,ms&&g)*Look.tempo())/g)*g-j));return x};
Look.halt=x=>{if(x){clearTimeout(x.t);cancelAnimationFrame(x.r)}};
/* The areas or their colors are different ones: read them again and tell everybody who draws */
Look.frisch=()=>{farben();Look.melde()};
const on=()=>L.mv&&!document.hidden&&!Look.spar,$=s=>document.querySelector(s);
const rng=s=>()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
/* City */
const sky=$('#sky'),x=sky.getContext('2d');let W=0,H=0,bg=null,drops=[],cars=[],signs=[],tick=0;
function city(){
 const D=Math.min(devicePixelRatio||1,2);W=sky.clientWidth;H=sky.clientHeight;if(!W||!H)return;
 sky.width=W*D;sky.height=H*D;x.setTransform(D,0,0,D,0,0);bg=document.createElement('canvas');bg.width=W*D;bg.height=H*D;
 const b=bg.getContext('2d');b.setTransform(D,0,0,D,0,0);
 const g=b.createLinearGradient(0,0,0,H);g.addColorStop(0,'#02040a');g.addColorStop(.5,'#08111f');g.addColorStop(.78,'#1d1520');g.addColorStop(1,'#3a1d10');b.fillStyle=g;b.fillRect(0,0,W,H);
 const z=b.createRadialGradient(W*.64,H*1.05,0,W*.64,H*1.05,Math.max(W*.6,H));z.addColorStop(0,'rgba(255,140,50,.5)');z.addColorStop(.5,'rgba(255,95,40,.12)');z.addColorStop(1,'rgba(255,95,40,0)');b.fillStyle=z;b.fillRect(0,0,W,H);
 const r=rng(77);signs=[];
 [{c:'#18233a',h:[.5,.86],w:[40,110],win:.1,a:.6},{c:'#0e1728',h:[.3,.68],w:[50,140],win:.15,a:.9},{c:'#060a13',h:[.12,.42],w:[70,170],win:.22,a:1}].forEach((q,i)=>{let px=-20;
  while(px<W+20){const w=q.w[0]+r()*(q.w[1]-q.w[0]),h=H*(q.h[0]+r()*(q.h[1]-q.h[0])),t=H-h;b.globalAlpha=q.a;b.fillStyle=q.c;b.fillRect(px,t,w-4,h);if(r()<.35)b.fillRect(px+w*.45,t-14-r()*20,2,34);b.globalAlpha=1;
   for(let yy=t+8;yy<H-6;yy+=9)for(let xx=px+5;xx<px+w-9;xx+=7)if(r()<q.win){b.fillStyle=r()<.72?'rgba(255,186,110,.55)':r()<.5?'rgba(90,230,255,.5)':'rgba(255,80,140,.45)';b.fillRect(xx,yy,3,4)}
   if(i>0&&w>60&&r()<.42)signs.push({x:px+6+r()*(w-30),y:t+12+r()*Math.min(50,h*.3),w:7,h:30+r()*46,c:r()<.5?'#ff3d7f':'#3ee8ff',f:r()*50});px+=w}});
 for(const s of signs){b.shadowColor=s.c;b.shadowBlur=16*D;b.fillStyle=s.c;b.globalAlpha=.85;b.fillRect(s.x,s.y,s.w,s.h);b.shadowBlur=0;b.globalAlpha=1;b.fillStyle='rgba(0,0,0,.4)';for(let k=s.y+5;k<s.y+s.h-4;k+=9)b.fillRect(s.x+2,k,s.w-4,4)}
 const n=Math.round(Math.min(240,W*H/2600));drops=Array.from({length:n},()=>({x:r()*W*1.1,y:r()*H,l:8+r()*16,v:7+r()*9,a:r()<.5?0:r()<.6?1:2}));
 cars=Array.from({length:3},(_,i)=>({x:r()*W,y:H*(.06+.24*r()),v:(.5+r())*(i%2?1:-1)}))}
function frame(k=1){if(!bg)return;tick++;x.drawImage(bg,0,0,W,H);
 for(const s of signs)if(Math.sin(tick*.09+s.f)<-.985){x.fillStyle='rgba(4,7,13,.7)';x.fillRect(s.x-3,s.y-3,s.w+6,s.h+6)}
 for(const c of cars){c.x+=c.v*k;if(c.x>W+30)c.x=-30;if(c.x<-30)c.x=W+30;x.fillStyle=(tick>>4)%2?'#ff4060':'#fff2d0';x.fillRect(c.x,c.y,3,2);x.fillStyle='rgba(255,240,210,.35)';x.fillRect(c.x+(c.v>0?-7:3),c.y,7,1)}
 x.strokeStyle='#aad2ff';x.lineWidth=1;[.12,.2,.34].forEach((a,k)=>{x.globalAlpha=a;x.beginPath();for(const d of drops)if(d.a===k){x.moveTo(d.x,d.y);x.lineTo(d.x-d.l*.18,d.y+d.l);d.y+=d.v*1.6*k;d.x-=d.v*.28*k;if(d.y>H){d.y=-20;d.x=Math.random()*W*1.15}}x.stroke()});x.globalAlpha=1}
/* Glyph rain */
const rain=$('#rain'),y=rain.getContext('2d');let cols=[],z=17,rows=0,at=null,G='';
function glyphs(){faul=!frei();if(faul)return;if(L.look==='arkan'){arkan.bau();return}
 const D=Math.min(devicePixelRatio||1,HANDY.matches?1.5:2);z=Math.round(17*D);G=L.look!=='stadt'?'0123456789§¤€$£¥¢±×÷µ°#%&<>/{}=+*@~^':'01ABCDEF<>=+*:/7';
 rain.width=innerWidth*D;rain.height=innerHeight*D;rows=Math.ceil(rain.height/z)+1;at=document.createElement('canvas');at.width=z*G.length;at.height=z*2;const a=at.getContext('2d');a.textAlign='center';a.textBaseline='middle';a.font=Math.round(z*.78)+'px '+(L.look!=='stadt'?'"Martian Mono"':'"JetBrains Mono"')+',monospace';
 [L.look==='nacht'?'#b4ffca':'#d5ffe6',L.look==='nacht'?'#00ff5a':'#3dff8f'].forEach((c,t)=>{a.fillStyle=a.shadowColor=c;a.shadowBlur=z*.45;for(let i=0;i<G.length;i++)a.fillText(G[i],i*z+z/2,t*z+z/2)});
 cols=Array.from({length:Math.ceil(rain.width/z)},()=>({y:-Math.random()*rows*1.5,v:.55+Math.random()*.6}));y.fillStyle='#000';y.fillRect(0,0,rain.width,rain.height);for(let i=0;i<rows*1.6;i++)fall()}
function fall(k=1){y.globalAlpha=.13;y.fillStyle='#000';y.fillRect(0,0,rain.width,rain.height);y.globalAlpha=1;
 cols.forEach((c,i)=>{const o=Math.floor(c.y);c.y+=c.v*k;const n=Math.floor(c.y),p=(t,r)=>y.drawImage(at,(Math.random()*G.length|0)*z,t*z,z,z,i*z,r*z,z,z);for(let q=o+1;q<=n;q++){p(1,q-1);p(0,q)}if(n>rows+6&&Math.random()<.08)c.y=-Math.random()*12})}
/* Arcane rain: chains of alchemical signs from nine groups of sources (js/signs.js, origins in docs/signs.md) that turn into dots as they fall.
   Veils of density from fractional noise. Now and then drops gather into an emblem of alchemy. Rarely the rain bends around an invisible Julia set:
   its outside can be mapped conformally onto the outside of a circle (Böttcher), and the flow around a circle is known. */
const arkan=(()=>{
const TON=['#fbf6ff','#dcc2ff','#b57aff','#8f45ff','#6a26e0','#4a18ab','#32107a'],
 STREU=[0,0,.03,.09,.2,.4,.75],GR=[.066,.06,.058,.056,.052,.048,.044],LAGEN=[{b:21,h:21,s:17,v:26,n:.7,k:19,t:2.1,a:.7},{b:32,h:30,s:25,v:43,n:.66,k:15,t:.9,a:.9},{b:58,h:46,s:40,v:74,n:.5,k:10,t:0,a:1}],NZ=Zeichen.LISTE.length,SP=24;
let B=0,H=0,D=1,A=[],S=[],punkt=null,dauer=0,koef=null,an=null;const F=new Map();
const h2=(i,k)=>{let h=Math.imul(i|0,374761393)+Math.imul(k|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
/* Stock: one image per layer, 24 signs side by side, seven rows below each other are the age of the chain (bright and sharp to dark and scattered). All dots of a sign are one path, that keeps the start short. */
function vorrat(){A=LAGEN.map(l=>{const s=Math.round((l.s+8)*D),c=document.createElement('canvas');c.width=s*SP;c.height=s*TON.length*Math.ceil(NZ/SP);const g=c.getContext('2d'),fein=l.s<20?1.9:l.s<30?1.5:1.1;
  for(let k=0;k<NZ;k++){const P=Zeichen.punkte(Zeichen.LISTE[k].d,fein),cx=(k%SP+.5)*s,r=l.s*D/2;TON.forEach((f,t)=>{g.fillStyle=f;g.shadowColor='#9a4dff';g.shadowBlur=t<2?(3-t)*2*D:0;const cy=((k/SP|0)*TON.length+t+.5)*s;g.beginPath();P.forEach(([x,y,d],i)=>{const u=STREU[t],w=6.283*h2(i*7+k,t+11),e=u*h2(i,k*3+t);if(t>4&&h2(i+5,k)<(t-4)*.24)return;const X=cx+(x+Math.cos(w)*e)*r*.9,Y=cy+(y+Math.sin(w)*e)*r*.9,q=Math.max(.5*D,d*GR[t]*l.s*D*.52);g.moveTo(X+q,Y);g.arc(X,Y,q,0,6.2832)});g.fill()})}
  return{c,s}});
 punkt=TON.map((f,i)=>{const s=Math.ceil(14*D),c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d');g.fillStyle=g.shadowColor=f;g.shadowBlur=i<3?4*D:0;g.beginPath();g.arc(s/2,s/2,1.55*D,0,6.2832);g.fill();return c})}
/* Emblems that drops gather into: [x,y,tone] in −1..1. setze puts strokes of js/signs.js at (x,y), k is the size */
const setze=(p,d,x=0,y=0,k=1,ton=1,ab=.5)=>{for(const[a,b]of Zeichen.punkte(d,ab/k))p.push([x+a*k,y+b*k,ton])},zeichen=n=>Zeichen.LISTE.find(z=>z.n===n).d,kreis=(n,r,f)=>{for(let i=0;i<n;i++){const w=-Math.PI/2+Math.PI*2*i/n;f(r*Math.cos(w),r*Math.sin(w),i,w)}};
const FIG=[
 /* The serpent that eats its tail, after the sheet of Cleopatra the Alchemist */
 ()=>{const p=[];setze(p,'A0 0 9.4 -68 250',0,0,1,.6);setze(p,'A0 0 7.4 -60 246',0,0,1,2);for(let w=-60;w<246;w+=9){const a=w*Math.PI/180;for(const r of[.79,.84,.89])p.push([r*Math.cos(a+r*.6),r*Math.sin(a+r*.6),2.6])}setze(p,'L-4 -8 -1 -10 3.5 -9 4.5 -7.6 2 -6.6 -2 -6.4 -4 -8',0,0,1,0,.4);p.push([.02,-.83,0]);return p},
 /* Circle, square, triangle, circle: the stone of the philosophers, Michael Maier 1618, emblem 21 */
 ()=>{const p=[];setze(p,'O0 0 10',0,0,1,1);setze(p,'L0 -10 8.66 5 -8.66 5 0 -10',0,0,1,.4);setze(p,'L-3.5 -2.6 3.5 -2.6 3.5 4.4 -3.5 4.4 -3.5 -2.6',0,0,1,2);setze(p,'O0 .9 3.5',0,0,1,.8);return p},
 /* The twelve fire phases as hexagrams in a ring, in the middle water above fire */
 ()=>{const p=[],L=Zeichen.LISTE.filter(z=>z.n.startsWith('fire phase'));kreis(12,.82,(x,y,i)=>setze(p,L[i].d,x,y,.175,i<6?3:4.4,.3));setze(p,'O0 0 6',0,0,1,3);setze(p,'T010',0,-.22,.22,2,.3);setze(p,'T101',0,.22,.22,2,.3);return p},
 /* The square of three that Jabir built his balances on, numbers as dots */
 ()=>{const p=[];setze(p,'L-9 -9 9 -9 9 9 -9 9 -9 -9;L-3 -9 -3 9;L3 -9 3 9;L-9 -3 9 -3;L-9 3 9 3',0,0,1,2.6);[4,9,2,3,5,7,8,1,6].forEach((n,k)=>{const x=(k%3-1)*.6,y=((k/3|0)-1)*.6;for(let i=0;i<n;i++){const w=Math.PI*2*i/n-Math.PI/2,r=n===1?0:.17;for(const d of[0,.025])p.push([x+(r+d)*Math.cos(w),y+(r+d)*Math.sin(w),0])}});return p},
 /* Sulfur, mercury, salt: the three primes */
 ()=>{const p=[];setze(p,'O0 0 10',0,0,1,3);setze(p,'L0 -10 8.66 5 -8.66 5 0 -10;L0 10 8.66 -5 -8.66 -5 0 10',0,0,1,2.6);setze(p,zeichen('sulfur'),0,-.36,.3,0);setze(p,zeichen('quicksilver, Mercury'),-.33,.24,.28,.3);setze(p,zeichen('salt'),.33,.24,.24,.3);return p},
 /* The seven metals in the order of their planets, joined to the star with seven points */
 ()=>{const p=[],L=Zeichen.LISTE.filter(z=>z.k==='metalle'),O=[6,5,4,0,3,2,1],E=[];kreis(7,.8,(x,y,i)=>{E.push([x*7,y*7]);setze(p,L[O[i]].d,x,y,.17,.3,.42)});setze(p,'L'+[0,3,6,2,5,1,4,0].map(i=>E[i].map(v=>v.toFixed(2)).join(' ')).join(' '),0,0,1,2.4);return p}];
const figur=i=>{if(!F.has(i))F.set(i,FIG[i]());return F.get(i)};
function bau(){if(typeof Mathe==='undefined')return;const d=Math.min(devicePixelRatio||1,HANDY.matches?1.15:1.5),neu=d!==D||!A.length;D=d;B=innerWidth;H=innerHeight;rain.width=Math.round(B*D);rain.height=Math.round(H*D);if(neu)vorrat();
 S=LAGEN.map((l,i)=>Array.from({length:Math.ceil(B/l.b)},(_,k)=>k).filter(k=>h2(k+3,i*31+5)<l.n*(HANDY.matches?.85:1)).map(k=>({x:(k+.5)*l.b+(h2(k,i+90)-.5)*l.b*.3,v:l.v*(.7+.6*h2(k,i+17)),n:Math.round(l.k*(.6+.7*h2(k,i+41))),o:h2(k,i+77)*1e4,k})));
 male(on()?performance.now()*.001:STILL)}
const STILL=44.2,weich=t=>t<=0?0:t>=1?1:t*t*(3-2*t),TAKT=13,SELTEN=71,DAUER=19;
/* Coefficients of the inverse of Böttcher's map: ψ(w)=w·Σ aₖ w^(−2k) with ψ(w)²+c=ψ(w²) */
function koeffizienten(cr,ci,n=22){const a=[[1,0]];for(let k=1;k<n;k++){let x=0,y=0;if(!(k&1)){x=a[k/2][0];y=a[k/2][1]}if(k===1){x-=cr;y-=ci}for(let i=1;i<k;i++){const p=a[i],q=a[k-i];x-=p[0]*q[0]-p[1]*q[1];y-=p[0]*q[1]+p[1]*q[0]}a.push([x/2,y/2])}return a}
const aus=[0,0,0];
function biege(x,y){const u=(x-an.x)/an.R,v=(y-an.y)/an.R,p=u*u-v*v+4,q=2*u*v,m=Math.sqrt(p*p+q*q);let a=Math.sqrt((m+p)/2),b=Math.sqrt(Math.max(0,(m-p)/2));if(q<0)b=-b;if(u<0){a=-a;b=-b}
 let r=(u+a)/2,i=(v+b)/2;const n=r*r+i*i||1,fr=r*an.co-i*an.si,fi=r*an.si+i*an.co,n2=n*n,wr=(fr*fr-fi*fi)/n2,wi=-2*fr*fi/n2;let sr=0,si=0;for(let k=koef.length-1;k>=0;k--){const t=sr*wr-si*wi+koef[k][0];si=sr*wi+si*wr+koef[k][1];sr=t}
 const zr=fr*sr-fi*si,zi=fr*si+fi*sr;aus[0]=an.x+(zr*an.co+zi*an.si)*an.R;aus[1]=an.y+(zi*an.co-zr*an.si)*an.R;aus[2]=1/(n2*n2)}
function male(t){if(!A.length)return;const t0=performance.now(),M=Mathe,g=y;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,rain.width,rain.height);
 /* Anomaly: rare, grows and fades, c moves along the cardioid just inside the Mandelbrot set */
 const ap=(t+SELTEN*.5)%SELTEN,ai=Math.floor((t+SELTEN*.5)/SELTEN);an=null;
 if(ap<DAUER){const s=weich(ap/5)*weich((DAUER-ap)/5),R=Math.min(B,H)*.17*s;if(R>2){const w=h2(ai,3)*6.28+ap*.035,k=M.kardioide(w,.965),d=h2(ai,8)*6.28;koef=koeffizienten(k[0],k[1]);an={x:B*(.3+.5*h2(ai,5)),y:H*(.35+.35*h2(ai,6)),R,co:Math.cos(d),si:Math.sin(d)}}}
 S.forEach((L,li)=>{const l=LAGEN[li],a=A[li],s=a.s,z=s/2;for(const c of L){const P=H+c.n*l.h+160+c.o%240,kopf=(t*c.v+c.o)%P-40,lauf=Math.floor((t*c.v+c.o)/P);
  for(let i=0;i<c.n;i++){let py=kopf-i*l.h,px=c.x;if(py<-30||py>H+30)continue;let nah=0,d=M.fbm(px*.0024+li*9,py*.0016-t*.03,3,.55);if(an){biege(px,py);px=aus[0];py=aus[1];nah=aus[2]}
   d=(d+.3)*1.9+nah*.7;if(d<.05)continue;if(d>1)d=1;let ton=(i===0?0:l.t+i/c.n*(6.4-l.t))+(1-d)*2.7-nah*2.6;
   const k=Math.floor(h2(c.k*31+i,lauf+li*7+(i<3?Math.floor(t*1.4+c.o):0))*NZ);ton=ton<0?0:ton>6?6:ton|0;g.globalAlpha=Math.min(1,(.35+.65*d)*l.a*(1-.35*i/c.n)*Math.min(1,d*4)+nah*.4);g.drawImage(a.c,k%SP*s,((k/SP|0)*7+ton)*s,s,s,px*D-z,py*D-z,s,s)}}});
 /* Dust on the streamlines of the anomaly */
 if(an){const z=punkt[0].width/2;for(let k=-24;k<=24;k++){const u=(k+.5)*.115;for(let i=0;i<30;i++){const v=((i+h2(k+60,4)+t*.42*(.8+.4*h2(k+60,9)))%30)*.24-3.6;biege(an.x+u*an.R,an.y+v*an.R);const q=1-Math.max(Math.abs(v)/3.6,Math.abs(u)/2.9);if(q<=0)continue;const n=aus[2];g.globalAlpha=Math.min(1,q*(.22+n));g.drawImage(punkt[Math.max(0,5-n*5.4)|0],aus[0]*D-z,aus[1]*D-z)}}}
 /* Condensation: falling dots line up, turn slowly and keep falling */
 const fi=Math.floor(t/TAKT),f=(t%TAKT)/TAKT;if(f<.92){const P=figur(Math.floor(h2(fi,21)*FIG.length)),R=Math.min(B,H)*(.13+.06*h2(fi,22)),mx=B*(.2+.68*h2(fi,23)),my=H*(.22+.5*h2(fi,24)),dr=(h2(fi,25)-.5)*.9*f,co=Math.cos(dr),si=Math.sin(dr),z=punkt[0].width/2;
  for(let i=0;i<P.length;i++){const[x,yy,to]=P[i],r=h2(i,fi+3),e=weich((f-r*.16)/.24),w=weich((f-.6-r*.14)/.26),fx=mx+(x*co-yy*si)*R,fy=my+(x*si+yy*co)*R,sx=Math.round((mx+(h2(i,fi+40)-.5)*R*3)/19)*19,px=w>0?fx+(sx-fx)*w*.35:sx+(fx-sx)*e,py=w>0?fy+w*w*(170+r*280):fy-(1-e)*(150+r*330),al=e*(1-w);if(al<.03)continue;g.globalAlpha=al*.95;g.drawImage(punkt[Math.min(6,Math.max(0,to+(1-e)*2+w*3|0))],px*D-z,py*D-z)}}
 g.globalAlpha=1;dauer+=(performance.now()-t0-dauer)*.1;Look.regen=dauer}
const verdeckt=()=>typeof Linsen!=='undefined'&&!!Linsen.offen;
Look.probe=t=>male(t);return{bau,male,verdeckt}})();
let t1=0,t2=0,run=false;
/* Little of the rain shows behind lenses and lists, fewer frames are enough there */
const ruhig=()=>arkan.verdeckt()||HANDY.matches&&!document.body.classList.contains('atWar');
function loop(t){if(!on()||!frei()){run=false;return}
 if(L.look==='stadt'&&scrollY<H){frame(Math.min(3,Math.max(1,(t-t1)/40)));t1=t}
 if(L.look==='arkan')arkan.male(t*.001);else if(t-t2>(L.look==='stadt'?75:36)){fall(Math.min(3,Math.max(1,(t-t2)/(L.look==='stadt'?80:50))));t2=t}
 Look.spaeter(loop,ruhig()?160:L.look==='stadt'&&scrollY>=H?80:40)}
const go=()=>{if(!frei())return;if(faul)glyphs();if(!run&&on()){run=true;requestAnimationFrame(loop)}};
Look.sparen=an=>{if(Look.spar===!!an)return;Look.spar=!!an;R.classList.toggle('spar',Look.spar);go();Look.melde()};
new MutationObserver(go).observe(document.body,{attributes:true,attributeFilter:['class']});
function apply(){R.dataset.look=L.look;farben();R.dataset.mv=L.mv?'an':'aus';$('#lk').textContent='Look: '+NAME[L.look];$('meta[name=theme-color]').content=THEMA[L.look];$('#mv').textContent=L.mv?'Motion on':'Motion off';$('#mv').setAttribute('aria-pressed',L.mv);city();frame();glyphs();go();Look.melde()}
const keep=()=>{try{localStorage.setItem(K,JSON.stringify(L))}catch(_){}};
$('#lk').onclick=()=>{L.look=LOOKS[(LOOKS.indexOf(L.look)+1)%LOOKS.length];keep();apply()};$('#mv').onclick=()=>{L.mv=!L.mv;keep();apply()};
document.addEventListener('visibilitychange',go);let w0=0;new ResizeObserver(()=>{if(sky.clientWidth!==W||Math.abs(sky.clientHeight-H)>1){city();frame()}}).observe(sky);addEventListener('resize',()=>{if(innerWidth!==w0){w0=innerWidth;glyphs()}});
w0=innerWidth;apply();document.fonts?.ready.then(()=>{if(L.look!=='arkan')glyphs()});addEventListener('DOMContentLoaded',()=>{if(L.look==='arkan')glyphs()});
}
