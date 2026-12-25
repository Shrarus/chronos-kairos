'use strict';
/* Backdrop: neon city in the rain, glyph rain, arcane rain and ultra arcane rain (version 2).
   Look.f holds the colors for all drawing areas, Look.id the name of the look, Look.neu(f) calls f after every change.
   Ultra arcane rain is the arcane rain with buildings behind it (js/ultra.js). For everything that draws or is styled it is the look 'arkan', in addition Look.ultra is true and :root has the attribute data-ultra. */
const Look=(()=>{const hoerer=[];return{id:'nacht',f:null,neu:f=>hoerer.push(f),melde(){for(const f of hoerer)f()}}})();
{
const PAL={
 /* a lead color, hell highlight, dunkel ground, kante quiet line, rot danger, gold award and hint, frei water and free hours */
 stadt:{a:'#63d4ff',hell:'#ccedff',dunkel:'#01050b',kante:'#31688a',rot:'#ff2751',gold:'#ffd45c',frei:'#59dfff',regen:'#56fba6',puls:'#d5ffea',dunst:'#08203199',augeA:'#63e6ff',augeB:'#c3eeff',augeRot:'#ff375c',augeGlut:['#0a3341','#04100d','#02060500'],augeKern:'#ffcee0',kreuz:'#e3ffe9'},
 nacht:{a:'#56ff9a',hell:'#d8ffdf',dunkel:'#000502',kante:'#267853',rot:'#ff2751',gold:'#ffd45c',frei:'#59dfff',regen:'#56fba6',puls:'#d5ffea',dunst:'#03261599',augeA:'#61ff9a',augeB:'#b4ffd4',augeRot:'#ff375c',augeGlut:['#0c3922','#04100d','#02060500'],augeKern:'#ffcee0',kreuz:'#e3ffe9'},
 arkan:{a:'#b57aff',hell:'#f3eaff',dunkel:'#000000',kante:'#4a22a0',rot:'#ff2e88',gold:'#ffbdf0',frei:'#7388ff',regen:'#8a3dff',puls:'#ffffff',dunst:'#12043199',augeA:'#a862ff',augeB:'#e2cdff',augeRot:'#ff2e88',augeGlut:['#1d0647','#080214','#00000000'],augeKern:'#ffe0f4',kreuz:'#f3eaff'}};
/* The first one is the look the app starts with */
const LOOKS=['nacht','ultra','arkan','stadt'],NAME={nacht:'Code rain',ultra:'Ultra arcane rain',arkan:'Arcane rain',stadt:'Neon city'},THEMA={arkan:'#000000',nacht:'#000000',stadt:'#05070e'},art=()=>L.look==='ultra'?'arkan':L.look;
const farben=()=>{const c=getComputedStyle(document.documentElement);Look.id=art();Look.ultra=L.look==='ultra';Look.f={...PAL[Look.id],bereich:(typeof P==='undefined'?['beruf','studium','sicht','geld','projekt','leben']:P.BEREICHE).map(b=>c.getPropertyValue('--'+b).trim()||PAL[Look.id].a),tinte:c.getPropertyValue('--ink').trim(),matt:c.getPropertyValue('--mut').trim(),linie:c.getPropertyValue('--line2').trim()}};
const R=document.documentElement,RM=matchMedia('(prefers-reduced-motion: reduce)'),K='kairos2-look';
let L={look:LOOKS[0],mv:!RM.matches};try{Object.assign(L,JSON.parse(localStorage.getItem(K)||'{}'))}catch(_){}
if(!LOOKS.includes(L.look))L.look=LOOKS[0];
/* Shared clock: rain, map, eye and lenses draw at the same moments, in between the browser rests. On the phone the grid is coarser,
   and if nothing is touched for a while there are fewer frames. That saves battery. Look.spaeter(f,ms) calls f(time) after ms at the earliest, Look.halt(x) cancels it. */
const HANDY=matchMedia('(pointer:coarse),(max-width:760px),(max-height:500px) and (max-width:1199px)');let wach=performance.now();
for(const e of['pointerdown','pointermove','keydown','wheel','scroll'])addEventListener(e,()=>{wach=performance.now()},{passive:true,capture:true});
/* On a small screen the rain falls only over the battlefield, the buildings and the characters of the code rain are also behind the Mission Board. Everywhere else they would lie under text and cost battery, so they are not even computed. Look.sparen(true): power saving, the backdrop stands still. */
const ENG=matchMedia('(max-width:760px),(max-height:500px) and (max-width:1199px)'),feld=()=>!ENG.matches||document.body.classList.contains('atWar'),frei=()=>feld()||['ultra','nacht'].includes(L.look)&&document.body.classList.contains('atBoard');let faul=false;
Look.spar=false;Look.handy=()=>HANDY.matches;Look.tempo=()=>{if(Look.spar)return 4;if(!HANDY.matches)return 1;const r=performance.now()-wach;return r>6e4||document.querySelector('dialog[open]:not(#anfang)')?4:r>2e4?2:1};
/* Look.last: how many milliseconds the device needs after a picture until it can draw the next one, on average. About 16 if it keeps up.
   If it does not, everything that only moves by itself pauses longer, so that fingers and keys always get their turn. */
let mess=0;Look.last=16;const miss=()=>{if(mess)return;const j=performance.now();mess=requestAnimationFrame(()=>{mess=0;const d=performance.now()-j;if(d<1500)Look.last+=(Math.min(d,400)-Look.last)*.2})};
Look.spaeter=(f,ms)=>{const g=HANDY.matches?80:40,j=performance.now(),x={r:0},zaeh=Look.last>45?Math.min(4,Look.last/30):1;x.t=setTimeout(()=>{x.r=requestAnimationFrame(t=>{f(t);miss()})},Math.max(0,Math.round((j+Math.max(ms,ms&&g)*Look.tempo()*zaeh)/g)*g-j,Look.last>90?Look.last*.35:0));return x};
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
function glyphs(){faul=!frei();if(faul)return;if(art()==='arkan'){arkan()?.bau();ultra()?.bau();return}
 const D=Math.min(devicePixelRatio||1,HANDY.matches?1.5:2);z=Math.round(17*D);G=L.look!=='stadt'?'0123456789§¤€$£¥¢±×÷µ°#%&<>/{}=+*@~^':'01ABCDEF<>=+*:/7';
 rain.width=innerWidth*D;rain.height=innerHeight*D;rows=Math.ceil(rain.height/z)+1;at=document.createElement('canvas');at.width=z*G.length;at.height=z*2;const a=at.getContext('2d');a.textAlign='center';a.textBaseline='middle';a.font=Math.round(z*.78)+'px '+(L.look!=='stadt'?'"Martian Mono"':'"JetBrains Mono"')+',monospace';
 [L.look==='nacht'?'#b4ffca':'#d5ffe6',L.look==='nacht'?'#00ff5a':'#3dff8f'].forEach((c,t)=>{a.fillStyle=a.shadowColor=c;a.shadowBlur=z*.45;for(let i=0;i<G.length;i++)a.fillText(G[i],i*z+z/2,t*z+z/2)});
 cols=Array.from({length:Math.ceil(rain.width/z)},()=>({y:-Math.random()*rows*1.5,v:.55+Math.random()*.6}));y.fillStyle='#000';y.fillRect(0,0,rain.width,rain.height);for(let i=0;i<rows*1.6;i++)fall()}
function fall(k=1){y.globalAlpha=.13;y.fillStyle='#000';y.fillRect(0,0,rain.width,rain.height);y.globalAlpha=1;
 cols.forEach((c,i)=>{const o=Math.floor(c.y);c.y+=c.v*k;const n=Math.floor(c.y),p=(t,r)=>y.drawImage(at,(Math.random()*G.length|0)*z,t*z,z,z,i*z,r*z,z,z);for(let q=o+1;q<=n;q++){p(1,q-1);p(0,q)}if(n>rows+6&&Math.random()<.08)c.y=-Math.random()*12})}
/* The arcane rain is in js/rain.js (Regen). It is loaded later than this file, until then the backdrop stays black. */
const arkan=()=>typeof Regen==='undefined'?null:Regen,ultra=()=>typeof Ultra==='undefined'?null:Ultra;Look.regen=0;Look.probe=t=>{arkan()?.male(t);if(Look.ultra)ultra()?.male(t)};
let t1=0,t2=0,run=false;
function loop(t){if(!on()||!frei()){run=false;return}
 if(L.look==='stadt'&&scrollY<H){frame(Math.min(3,Math.max(1,(t-t1)/40)));t1=t}
 if(art()==='arkan'){if(Look.ultra)ultra()?.male(t*.001);if(feld())arkan()?.male(t*.001)}else if(t-t2>(L.look==='stadt'?75:36)){fall(Math.min(3,Math.max(1,(t-t2)/(L.look==='stadt'?80:50))));t2=t}
 Look.spaeter(loop,art()==='arkan'&&arkan()?arkan().takt():L.look==='stadt'&&scrollY>=H?80:40)}
const go=()=>{if(!frei())return;if(faul)glyphs();if(!run&&on()){run=true;requestAnimationFrame(loop)}};
Look.sparen=an=>{if(Look.spar===!!an)return;Look.spar=!!an;R.classList.toggle('spar',Look.spar);go();Look.melde()};
new MutationObserver(go).observe(document.body,{attributes:true,attributeFilter:['class']});
function apply(){R.dataset.look=art();R.toggleAttribute('data-ultra',L.look==='ultra');farben();R.dataset.mv=L.mv?'an':'aus';$('#lk').textContent='Look: '+NAME[L.look];$('meta[name=theme-color]').content=THEMA[art()];$('#mv').textContent=L.mv?'Motion on':'Motion off';$('#mv').setAttribute('aria-pressed',L.mv);city();frame();glyphs();go();Look.melde()}
const keep=()=>{try{localStorage.setItem(K,JSON.stringify(L))}catch(_){}};
$('#lk').onclick=()=>{L.look=LOOKS[(LOOKS.indexOf(L.look)+1)%LOOKS.length];keep();apply()};$('#mv').onclick=()=>{L.mv=!L.mv;keep();apply()};
document.addEventListener('visibilitychange',go);let w0=0;new ResizeObserver(()=>{if(sky.clientWidth!==W||Math.abs(sky.clientHeight-H)>1){city();frame()}}).observe(sky);addEventListener('resize',()=>{if(innerWidth!==w0){w0=innerWidth;glyphs()}});
w0=innerWidth;apply();document.fonts?.ready.then(()=>{if(art()!=='arkan')glyphs()});addEventListener('DOMContentLoaded',()=>{if(art()==='arkan')glyphs()});
}
