'use strict';
/* Patterns: light made of dots. Twelve tileable area patterns, plus dot patterns per role as CSS images in the Arcane rain look.
   i is always the place of the area in P.BEREICHE. Which of the constructions in FORM belongs to it is known to form(i): js/areas.js says so with Muster.setze([...]),
   so an area keeps its pattern when it moves up or down. Without that the first six have the first six.
   Muster.fuellung(g,i,color,size,strength) fill for the canvas, Muster.kachel(i,color) the tile itself, Muster.punkte(i) its dots.
   Muster.css() sets on :root  --mu0 and so on area (48 px), --mk0 and so on the same small (24 px) and in Arcane rain
     --mu-akt selection in the bar (from the left), --mu-unt selection in the tab (from below), --mu-hl and --mu-hr ends of the main button, --mu-fort growing dots (mask),
     --mu-perl divider after the ruler sequence, --mu-ecke and --mu-eckb Sierpiński corners, --mu-haken check mark, --mu-ring ring of beads (mask), --mu-rot danger, --mu-gut on track,
     --mz0 and so on area sign with as many dots as its number, --mu-stern hint, --mu-tri three dots before headings, --mu-blume round button, --mu-kopf quasicrystal for headers, --mu-siegel large seal, --mu-neutral without an area. */
const Muster=(()=>{
const N=48,{TAU,PHI,GOLD,halton,quasi,siegel,clamp,mix}=Mathe;
/* Each function returns points {x,y,r} on a tile with edge length 1, repeatable without a seam */
let sporen=null;
const FORM=[
 /* 0 Career: honeycomb. Grid with two dots per cell, the center of each comb stays empty */
 ()=>{const p=[];for(let i=0;i<3;i++)for(let j=0;j<2;j++)for(const[x,y]of[[0,1/6],[.5,1/3],[.5,2/3],[0,5/6]])p.push({x:(i+x+.25)/3,y:(j+y)/2,r:.041});return p},
 /* 1 Degrees: Fibonacci grid. 21 dots, step 13, so the golden ratio on the torus; the size grows along the diagonals */
 ()=>Array.from({length:21},(_,i)=>({x:(i+.5)/21,y:(i*13%21+.5)/21,r:[.018,.034,.056][i%3]})),
 /* 2 Visibility: wave rings around two offset sources */
 ()=>{const p=[];for(const[a,b]of[[.5,.5],[0,0]]){p.push({x:a,y:b,r:.07});for(let i=0;i<10;i++)p.push({x:(a+.235*Math.cos(TAU*i/10)+1)%1,y:(b+.235*Math.sin(TAU*i/10)+1)%1,r:.027})}return p},
 /* 3 Money: halftone. Square grid, the dot size follows a standing wave */
 ()=>{const p=[];for(let i=0;i<4;i++)for(let j=0;j<4;j++)p.push({x:(i+.5)/4,y:(j+.5)/4,r:.024+.082*Math.pow(.5+.25*(Math.cos(TAU*(i-1)/4)+Math.cos(TAU*(j-1)/4)),1.5)});return p},
 /* 4 My projects: Sierpiński triangle, Pascal's triangle modulo 2 */
 ()=>{const p=[];for(let j=0;j<8;j++)for(let i=0;i<8;i++)if((i&j)===0)p.push({x:(i+.5)/8,y:(j+.5)/8,r:.046});return p},
 /* 5 Life: spores. Halton sequence, then pushed apart on the torus: evenly spread and yet without a grid, large and tiny dots */
 ()=>sporen||(sporen=(()=>{const p=Array.from({length:17},(_,i)=>({x:halton(i+1,2),y:halton(i+1,3),r:i%4===1?.088:.018+.026*halton(i+1,5)})),n=d=>d-Math.round(d);
  for(let s=0;s<60;s++)for(const a of p)for(const b of p){if(a===b)continue;const dx=n(a.x-b.x),dy=n(a.y-b.y),l=Math.hypot(dx,dy)||1e-6,z=.075+(a.r+b.r)*1.35;if(l<z){const k=(z-l)/l*.24;a.x+=dx*k;a.y+=dy*k;b.x-=dx*k;b.y-=dy*k}}
  for(const a of p){a.x-=Math.floor(a.x);a.y-=Math.floor(a.y)}return p})()),
 /* From here on for own areas. 6: tiling of octagons and squares (4.8.8), the small squares stand on their corners; a dot in the middle of each octagon */
 ()=>{const p=[],a=1/3,d=a/(2+Math.SQRT2);for(let i=0;i<3;i++)for(let j=0;j<3;j++){const x=(i+.5)*a,y=(j+.5)*a;for(const[u,v]of[[d,0],[-d,0],[0,d],[0,-d]])p.push({x:x+u,y:y+v,r:.03});p.push({x:i*a,y:j*a,r:.052})}return p},
 /* 7: Truchet arcs. Every small square carries two quarter circles, which way round is decided by the Thue-Morse sequence; they always join to endless winding lines */
 ()=>{const p=[],n=4,a=1/n,k=a/2*(1-Math.SQRT1_2),morse=z=>{let s=0;while(z){s^=z&1;z>>=1}return s};for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=i*a,y=j*a,q=a/2-k;p.push({x:x+a/2,y,r:.034},{x,y:y+a/2,r:.034});for(const[u,v]of morse(i^j*3)?[[q,q],[a-q,a-q]]:[[a-q,q],[q,a-q]])p.push({x:x+u,y:y+v,r:.034})}return p},
 /* 8: one-dimensional quasicrystal in both directions: long and short gaps in the order of the Fibonacci word, 8 in all, 5 long and 3 short. The dots are large where two long gaps meet. */
 ()=>{const w=[1,0,1,1,0,1,0,1],ges=5*PHI+3,x=[];let s=0;for(const l of w){x.push([(s+(l?PHI:1)/2)/ges,l]);s+=l?PHI:1}return x.flatMap(([a,l])=>x.map(([b,m])=>({x:a,y:b,r:l&&m?.052:l||m?.026:.014})))},
 /* 9: snub square tiling (3.3.4.3.4): squares turned to and fro with triangles between them */
 ()=>{const p=[],a=.5,t=a*(Math.sqrt(3)-1)/4;for(let i=0;i<2;i++)for(let j=0;j<2;j++){const x=i*a,y=j*a;for(const[u,v]of[[t,a/4+t/2],[a/4+t/2,a-t],[a-t,a-a/4-t/2],[a-a/4-t/2,t]])p.push({x:x+u,y:y+v,r:.05});p.push({x:x+a/2,y:y+a/2,r:.02},{x,y,r:.02})}return p},
 /* 10: Moore curve, the closed sister of the Hilbert curve: one line that visits all 16 fields, a labyrinth */
 ()=>{const p=[],w=[[1,3],[0,3],[0,2],[1,2],[1,1],[0,1],[0,0],[1,0],[2,0],[3,0],[3,1],[2,1],[2,2],[3,2],[3,3],[2,3]],o=k=>(k+.5)/4;w.forEach(([x,y],i)=>{const[u,v]=w[(i+1)%16];p.push({x:o(x),y:o(y),r:.05},{x:(o(x)+o(u))/2,y:(o(y)+o(v))/2,r:.036})});return p},
 /* 11: beat. Rows of a running wave, the dots swell where two waves of three and four periods meet */
 ()=>{const p=[],n=12;for(let j=0;j<4;j++)for(let i=0;i<n;i++){const x=(i+.5)/n,s=.5+.25*(Math.cos(TAU*(3*x+j/4))+Math.cos(TAU*(4*x+j/4)));p.push({x,y:((j+.5)/4+.062*Math.sin(TAU*(x+j/2))+1)%1,r:.012+.034*s})}return p}];
/* Place of an area to its construction */
let formen=[];const form=i=>formen[i]??i%FORM.length,punkte=i=>FORM[form(i)]();
const C=new Map();
function kachel(i,farbe,groesse=N,staerke=1){const k=[form(i),farbe,groesse,staerke].join();if(C.has(k))return C.get(k);const c=document.createElement('canvas');c.width=c.height=groesse;const g=c.getContext('2d');g.fillStyle=farbe;
 for(const p of punkte(i))for(const dx of[-1,0,1])for(const dy of[-1,0,1]){const x=(p.x+dx)*groesse,y=(p.y+dy)*groesse,r=Math.max(.5,p.r*groesse*staerke);if(x<-r||y<-r||x>groesse+r||y>groesse+r)continue;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
 if(C.size>200)C.clear();C.set(k,c);return c}
const fuellung=(g,i,farbe,groesse=N,staerke=1)=>g.createPattern(kachel(i,farbe,groesse,staerke),'repeat');

/* ---------- Images for the interface ---------- */
const scharf=()=>devicePixelRatio>1.2?2:1;
const alsBild=(c,D)=>D>1?`image-set(url(${c.toDataURL()}) ${D}x)`:`url(${c.toDataURL()})`;
function bild(w,h,male){const D=scharf(),c=document.createElement('canvas');c.width=Math.round(w*D);c.height=Math.round(h*D);const g=c.getContext('2d');g.setTransform(c.width/w,0,0,c.height/h,0,0);male(g,(x,y,r,f,a=1)=>{if(r<=0||a<=0)return;g.globalAlpha=a;if(f)g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()});return alsBild(c,D)}
/* Leaf arrangement on a cylinder: each dot one golden turn further. Seamless vertically; tu(x,y,t,n) with t=0..1 across the width */
function zylinder(b,h,abstand,tu){const dx=abstand*abstand/h,n=Math.ceil(b/dx);for(let i=0;i<=n;i++){const y=(i/PHI%1)*h,x=i*dx;for(const o of[-h,0,h])if(y+o>-abstand&&y+o<h+abstand)tu(x,y+o,x/b,i)}}
const hexfarbe=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const misch=(a,b,t)=>{const p=hexfarbe(a),q=hexfarbe(b);return`rgb(${p.map((v,i)=>Math.round(mix(v,q[i],clamp(t)))).join(',')})`};
const UV=['#f6efff','#d9bcff','#b57aff','#8a3dff','#5a1fd1','#3a1285','#2a0a5e'];
/* Color on the scale from almost white (0) to deep ultraviolet (1) */
const uv=t=>{t=clamp(t)*(UV.length-1);const i=Math.min(UV.length-2,Math.floor(t));return misch(UV[i],UV[i+1],t-i)};
/* Number of twos in k: division of a ruler */
const zweien=k=>{let n=0;while(k&&!(k&1)){k>>=1;n++}return n};

function rollen(S){const f=Look.f,a=f.a;
 /* Selection in the bar: dense and bright at the edge, fading to the right */
 S('akt',bild(178,54,(g,p)=>zylinder(178,54,4.6,(x,y,t)=>p(x,y,2.3*Math.exp(-x/30)+.5,uv(.3+.62*(1-Math.exp(-x/22))),1-.75*t))));
 S('unt',bild(55,40,(g,p)=>{g.save();g.translate(0,40);g.rotate(-Math.PI/2);zylinder(40,55,4.4,(x,y,t)=>p(x,y,2.3*Math.pow(1-t,1.3)+.1,uv(.32+t*1.6),1-.5*t));g.restore()}));
 /* Main button: solid in the middle, falling apart into dots at both ends */
 const kappe=dreh=>bild(26,44,(g,p)=>{if(dreh){g.translate(26,0);g.scale(-1,1)}zylinder(27,44,4,(x,y,t)=>p(x,y,.35+2.75*Math.pow(t,.8),misch('#7a2cf0',a,t*1.15)))});
 S('hl',kappe(false));S('hr',kappe(true));
 /* Growing dots: the tip is on the right, the trail gets finer to the left. Mask only, the color comes from the bar */
 S('fort',bild(960,10,(g,p)=>{let x=955.4,k=0;g.fillStyle='#000';while(x>0){const t=Math.exp(-k/19),r=1.55+3*t,s=2*r+.7;p(x,5,r);if(r<2.9){p(x-s/2,1.6,r*.5*(1-t));p(x-s/2,8.4,r*.5*(1-t))}x-=s;k++}}));
 S('spur',bild(8,8,(g,p)=>p(4,4,.95,uv(.86))));
 /* String of beads: size of bead k = how often k can be divided by 2, like the marks on a ruler */
 S('perl',bild(128,9,(g,p)=>{for(let k=0;k<32;k++){const n=Math.min(4,k?zweien(k):4);p(k*4,4.5,.55+n*.52,uv(.78-.12*n));if(!k)p(128,4.5,.55+n*.52,uv(.78-.12*n))}}));
 const ecke=(sx,sy)=>bild(36,36,(g,p)=>{g.translate(sx<0?36:0,sy<0?36:0);g.scale(sx,sy);for(let i=0;i<12;i++)for(let j=0;j<12;j++)if(!(i&j)&&i+j<12){const t=(i+j)/12;p(2.4+i*2.9,2.4+j*2.9,1.25-.5*t,uv(.34+t*.55),1-.45*t)}});
 S('ecke',ecke(1,1));S('eckb',ecke(-1,-1));
 S('haken',bild(16,16,(g,p)=>{g.fillStyle=f.dunkel;const L=[[3.1,8.4],[5.1,10.4],[7.1,12.2],[9,9.7],[10.7,7.2],[12.3,4.7]];L.forEach(([x,y],i)=>p(x,y,1.5,'#12002e'))}));
 S('ring',bild(200,200,(g,p)=>{g.fillStyle='#000';for(let i=0;i<48;i++){const w=TAU*(i+.5)/48-TAU/4;p(100+84*Math.cos(w),100+84*Math.sin(w),4.7)}}));
 /* Danger: triangles of three dots, pointing up and down in turn */
 S('rot',bild(24,24,(g,p)=>{for(const[x,y,s]of[[6,6,1],[18,18,1],[18,5,-1],[6,17,-1]]){for(let k=0;k<3;k++){const w=TAU*k/3-s*TAU/4;p(x+3.3*Math.cos(w),y+3.3*Math.sin(w),1.55,f.rot)}}}));
 S('gut',bild(24,24,(g,p)=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++)p(3+i*6+(j%2)*3,3+j*6,(i+j)%2?1.9:1.1,f.frei);for(let j=1;j<4;j+=2)p(0,3+j*6,(3+j)%2?1.9:1.1,f.frei)}));
 S('neutral',bild(24,24,(g,p)=>zylinder(24,24,4.8,(x,y,t,i)=>{for(const o of[-24,0,24])p(x+o,y,.8+.9*((i%5)/4),a)})));
 S('stern',bild(24,24,(g,p)=>{for(const[x,y]of[[12,12],[0,0],[24,0],[0,24],[24,24]]){p(x,y,2,f.gold);for(let k=0;k<5;k++)p(x+5*Math.cos(TAU*k/5-1.57),y+5*Math.sin(TAU*k/5-1.57),1.1,f.gold)}}));
 /* Quasicrystal with fivefold order: dots where five waves reinforce each other */
 S('kopf',bild(420,44,(g,p)=>{for(let y=1;y<44;y+=3.1)for(let x=1;x<420;x+=3.1){const w=quasi(x*.5,y*.5,5);if(w>.02)p(x,y,Math.min(1.7,w*2.4),uv(.84),Math.pow(x/420,1.6)*.9)}}));
 /* Seal: sunflower with a fivefold quasicrystal, inside it the heptagram {7/3} and the trace of the name on the magic square */
 S('siegel',bild(300,300,(g,p)=>{const m=150,kette=(a,b,s,r,f)=>{const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/s));for(let i=0;i<=n;i++)p(m+mix(a[0],b[0],i/n),m+mix(a[1],b[1],i/n),i%n?r:r*2,f)};
  for(let i=0;i<620;i++){const r=5.6*Math.sqrt(i+.5),w=i*GOLD;if(r>128)break;const x=r*Math.cos(w),y=r*Math.sin(w),q=Math.max(0,quasi(x*.34,y*.34,5));p(m+x,m+y,.5+1.7*q,uv(.94-.2*q),.35+.6*q)}
  for(let k=0;k<128;k++){const n=k?Math.min(4,zweien(k)):4,w=TAU*k/128;p(m+144*Math.cos(w),m+144*Math.sin(w),.6+n*.5,uv(.82-.09*n))}
  const E=k=>[132*Math.cos(TAU*k/7-TAU/4),132*Math.sin(TAU*k/7-TAU/4)];for(let k=0;k<7;k++)kette(E(k),E(k+3),6,.95,uv(.76));
  const Z=siegel('kairos',5,7).map(([x,y])=>[x*34,y*34]);for(let k=1;k<Z.length;k++)kette(Z[k-1],Z[k],5,1.35,uv(.5))}));
 S('tri',bild(12,11,(g,p)=>{p(6,2.2,1.9,uv(.16));p(2,8.8,1.9,uv(.42));p(10,8.8,1.9,uv(.42))}));
 S('blume',bild(56,56,(g,p)=>{for(let i=0;i<190;i++){const r=2.05*Math.sqrt(i+.5),w=i*GOLD;if(r>27)break;p(28+r*Math.cos(w),28+r*Math.sin(w),r<17?2.7:2.7-(r-17)*.21,misch(a,'#6a26e0',(r-14)/13))}}));
 /* Area signs like dice: as many dots as the number of the area on the battlefield */
 f.bereich.forEach((c,i)=>S('z'+i,bild(14,14,(g,p)=>{if(!i)return p(7,7,3.6,c);
  /* From seven on two rings, the inner one with what is more than the outer one holds */
  if(i>5){const n=i+1,a=n<10?6:n-3-(n>10),r=n-a;for(let j=0;j<a;j++){const w=TAU*j/a-TAU/4;p(7+5.6*Math.cos(w),7+5.6*Math.sin(w),a>7?1.25:1.35,c)}if(r===1)p(7,7,1.6,c);else for(let j=0;j<r;j++){const w=TAU*j/r-TAU/4;p(7+2.2*Math.cos(w),7+2.2*Math.sin(w),1.25,c)}return}
  const n=i+1,k=n===5?4:n,r=[0,3.6,4.1,4.4,5,5][i];if(n===5)p(7,7,2,c);for(let j=0;j<k;j++){const w=TAU*j/k-TAU/4+(k===4?TAU/8:n===2?TAU/8:0);p(7+r*Math.cos(w),7+r*Math.sin(w),[0,2.7,2.5,2.3,1.9,1.9][i],c)}})));
 vorrat()}
/* The same patterns as a fill for SVG areas (goal wheel): fill:url(#mu-p0) and so on by place, plus #mu-pa in the accent color (badges) */
function vorrat(){const NS='http://www.w3.org/2000/svg',neu=(n,a)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);return e},k=P.BEREICHE.map((b,i)=>b+form(i)).join(),alt=document.getElementById('mu-vorrat');if(alt?.dataset.k===k)return;alt?.remove();
 const s=neu('svg',{id:'mu-vorrat','data-k':k,width:0,height:0,'aria-hidden':'true',style:'position:absolute'}),d=neu('defs',{});P.BEREICHE.forEach((b,i)=>{const q=neu('pattern',{id:'mu-p'+i,width:26,height:26,patternUnits:'userSpaceOnUse'});q.append(neu('rect',{width:26,height:26,style:`fill:color-mix(in srgb,var(--${b}) 20%,#000)`}));
  for(const p of punkte(i))for(const dx of[-1,0,1])for(const dy of[-1,0,1]){const x=p.x+dx,y=p.y+dy;if(x<-p.r||y<-p.r||x>1+p.r||y>1+p.r)continue;q.append(neu('circle',{cx:(x*26).toFixed(2),cy:(y*26).toFixed(2),r:(p.r*26).toFixed(2),style:`fill:var(--${b})`}))}d.append(q)});
 const q=neu('pattern',{id:'mu-pa',width:6,height:10.39,patternUnits:'userSpaceOnUse'});q.append(neu('rect',{width:6,height:10.39,style:'fill:color-mix(in srgb,var(--act) 20%,#000)'}));for(const[x,y]of[[0,0],[6,0],[3,5.196],[0,10.39],[6,10.39]])q.append(neu('circle',{cx:x,cy:y,r:1.35,style:'fill:var(--act)'}));d.append(q);
 s.append(d);document.body.append(s)}
/* Patterns as CSS variables in the colors of the current look */
let fertig='';
function css(){const f=Look.f,k=[Look.id,scharf(),...f.bereich.map((c,i)=>c+form(i)),...P.BEREICHE].join();if(k===fertig)return;fertig=k;const R=document.documentElement.style,D=scharf();
 for(let i=0;i<f.bereich.length;i++){R.setProperty('--mu'+i,alsBild(kachel(i,f.bereich[i],N*D),D));R.setProperty('--mk'+i,alsBild(kachel(i,f.bereich[i],24*D,1.08),D))}
 if(Look.id==='arkan')rollen((n,b)=>R.setProperty((/^z\d/.test(n)?'--m':'--mu-')+n,b))}
return{kachel,fuellung,punkte,form,setze(l){formen=l},css,FORM,uv,zweien}})();
