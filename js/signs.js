'use strict';
/* The signs that fall in the look Arcane rain: signs of alchemy from several cultures, drawn from the sources listed in docs/signs.md. No sign here is invented.
   Where a culture kept no table of signs, its diagrams, vessels or written names of the substances stand here, and docs/signs.md says so.
   One line per sign: name|strokes. The field runs from −10 to 10, y points down.
     L x y x y …   line            O x y r            circle              A x y r from to   arc in degrees, 0 right, 90 down
     E x y rx ry   ellipse         P x y              dot                 T 1010            trigram or hexagram from the bottom line up, 1 whole, 0 broken */
const Zeichen=(()=>{
const TAFEL={
europa:`air|L-9 8 0 -8 9 8 -9 8;L-5 1 5 1
fire|L-9 8 0 -8 9 8 -9 8
earth|L-9 -8 0 8 9 -8 -9 -8;L-5 -1 5 -1
water|L-9 -8 0 8 9 -8 -9 -8
aqua fortis|L-10 -8 -3 7 4 -8;L-10 -8 10 -8;L1 -2 8 -2
aqua vitae|O-6 -7 2.6;O6 -7 2.6;O0 7 2.6;L-5 -4.5 -1 4.5;L5 -4.5 1 4.5
vinegar|L-8 0 8 0;L0 -8 0 8;L-3 -8 3 -8;L-3 8 3 8;L-8 -3 -8 3;L8 -3 8 3
distilled vinegar|L-9 0 9 0;L0 -9 0 9;L-3 -9 3 -9;L-3 9 3 9;L-9 -3 -9 3;L9 -3 9 3;P-5 -5;P5 -5;P-5 5;P5 5
sulfur|L-6 1 0 -9 6 1 -6 1;L0 1 0 9;L-4 5 4 5
philosophers’ sulfur|L-6 1 0 -9 6 1 -6 1;L0 1 0 9;L-1 1 -6 9;L1 1 6 9
black sulfur|O-4.2 5.5 4;O4.2 5.5 4;L0 5 0 -10;L-4 -7 4 -7;L-6 -2.5 6 -2.5
mercury sublimate|O-4 -2 3.4;A-4 -8.8 3.4 0 180;L-4 1.4 -4 9;L-7 5.5 -1 5.5;L1 9 10 9;L1 6 3 6;A5.5 6 2.5 180 360;L8 6 10 6
cinnabar|A-4.5 -4 3.4 200 450;A-4.5 3.4 4 270 520;A4.5 -4 3.4 200 450;A4.5 3.4 4 270 520;L-10 -4 10 -4;L-10 3 10 3
salt|O0 0 8;L-8 0 8 0
nitre|O0 0 8;L0 -8 0 8
vitriol|O0 0 8;L0 -8 0 8;L0 0 8 0
rock salt|L-10 0 -4 -6 2 0 -4 6 -10 0;L2 0 10 0
iron ore|O-4 3 5;L-.5 -.5 4 -5;L.5 -5 4 -5 4 -1.5;O7.5 -7.5 2.3
regulus of iron|A0 -4 6.5 0 180;L-6.5 -4 6.5 -4;A-4.3 -4 2.15 180 360;A0 -4 2.15 180 360;A4.3 -4 2.15 180 360;L0 2.5 0 9;L-4 5 4 5;A-3 9 2 180 360;A3 9 2 180 360
copper ore|O-2 -4 5;L-2 1 -2 10;L-6 5.5 4 5.5;O6.5 5.5 2.4
sublimate of copper|O0 -5.5 4.4;L0 -1 0 10;L-5 5 5 5;L-3.6 1.4 3.6 8.6;L3.6 1.4 -3.6 8.6
crocus of copper|O0 -7 2.9;O0 7 2.9;L0 -4 0 4;L-4 0 4 0
antimoniate of copper|O0 0 4.4;L0 -4.4 0 -10;L-4 -7.2 4 -7.2;L0 4.4 0 10;L-4 7.2 4 7.2
salt of the antimoniate of copper|O0 0 4.4;L-4.4 0 4.4 0;L0 -4.4 0 -10;L-4 -7.2 4 -7.2;L0 4.4 0 10;L-4 7.2 4 7.2
verdigris|O0 0 8;L-8 0 8 0;L0 -8 0 8
tin ore|A-5 -5 3.5 180 390;L-2 -3.2 -8.5 4 4 4;L1 -9 1 9;O7 4 2.6
lead ore|L-7 -6 3 -6;L-3 -10 -3 4;A1 0 4 180 360;L5 0 4 4 2 7 4 9;O6.5 -6 2.6
antimony|O0 4 5;L0 -1 0 -9;L-4 -5 4 -5
antimony ore|O-2 4 5;L-2 -1 -2 -9;L-6 -5 3 -5;O6.5 -5 2.6
sublimate of antimony|O0 5 4.4;L0 .6 0 -10;L-5 -5 5 -5;L-3.6 -8.6 3.6 -1.4;L3.6 -8.6 -3.6 -1.4
salt of antimony|O0 4 5;L-5 4 5 4;L0 -1 0 -9;L-4 -5 4 -5
regulus of antimony|O0 4 5;P0 4;L0 -1 0 -9;L-4 -5 4 -5
regulus|L-9 8 -9 -7 -4.5 -1 0 -7 4.5 -1 9 -7 9 8 -9 8;L-9 3.5 9 3.5
regulus, second form|A0 6 10 180 360;O0 2.5 2.6
alkali|O0 -6 3.2;L-2 -3.5 -7 9;L2 -3.5 7 9;L-9.5 9 -4.5 9;L4.5 9 9.5 9
alkali, second form|L-3 4 -8 4 -8 -8 8 -8 8 4 3 4 3 9 -3 9 -3 4
marcasite|O-4 4.5 4.4;L-7 1 3.5 -9 2.5 -3 9.5 -4.5 -1 7.5
sal ammoniac|L-7 -9 7 9;L7 -9 -7 9;L-8 0 8 0;L0 -9 0 9
arsenic|O-7 0 2.9;O7 0 2.9;L-4 0 4 0
realgar|O0 4 5;A-3.5 -4.5 3.5 190 360;A3.5 -4.5 3.5 180 350;L0 -4.5 0 -1
realgar, second form|O-6 6 3.2;O6 6 3.2;L-4 3.5 -1 -2 3 -6 8.5 -8;L4 3.5 1 -2 -3 -6 -8.5 -8
orpiment|O-6.5 0 3.4;O6.5 0 3.4;L-6.5 -3.4 6.5 -3.4;L-6.5 3.4 6.5 3.4
tartar|L-5 -9 5 -9 5 1 -5 1 -5 -9;L0 1 0 9;L-4 5 4 5
quicklime|A0 -9 6.5 0 180;L0 -2.5 0 9;L-4.5 3 4.5 3
borax|L-9 8 -9 1 -2 1 6 -7 3 1 9 1 9 8 -9 8
alum|L-5 -1 5 -1 5 9 -5 9 -5 -1;L-1.6 -1 -1.6 -9;L1.6 -1 1.6 -9
oil|O0 -5 3.4;O-6 5 3.4;O6 5 3.4
wax|O0 0 3.6;L-9 0 -3.6 0;L9 0 3.6 0;L0 -9 0 -3.6;L0 9 0 3.6
powder|O0 5 4.4;L0 .6 0 -10;L-3.6 -8 3.6 -8;L-3.6 -5 3.6 -5;L-3.6 -2 3.6 -2
tutty|O0 0 4.4;L-6 -9 6 9;L6 -9 -6 9
caput mortuum|O0 0 8;P-3 -2.5;P3 -2.5;P0 4
caduceus|L-10 0 10 0;L3 -4.5 8 4.5;L8 -4.5 3 4.5
trident|L-10 0 1 0;A9 0 8 100 260
starred trident|L-10 0 3 0;A9 0 6 90 270;L-5 -4.5 -5 4.5;L-8 -3.2 -2 3.2;L-8 3.2 -2 -3.2
lodestone|O-5 5.5 3.4;O5 5.5 3.4;L-3.6 2.5 -1 -9 1 -9 3.6 2.5
soap|L0 -8 8 0 0 8 -8 0 0 -8
urine|L-8 -8 8 -8 8 8 -8 8 -8 -8;P0 0
horse dung|O-7 -6 2.8;O7 -6 2.8;L-4.5 -5 4.5 -5 0 1 -4.5 -5;L0 1 0 9;L-3 9 3 9
ashes|L7 -8 -2 -8 -2 8 7 8;L-9 0 5 0
potash|L-5 -9 -5 2 5 2 5 -9;L0 2 0 9
brick|L-10 -6 10 -6 10 6 -10 6 -10 -6;L-7 6 -3 -6;L-2 6 2 -6;L3 6 7 -6
layer upon layer|A-7 -3 3 -20 -270;A-7 3 3 -90 160;A0 -3 3 -20 -270;A0 3 3 -90 160;A7 -3 3 -20 -270;A7 3 3 -90 160
precipitate|L-9 -4 9 -4;L-9 0 -3.2 0;A0 1 3.4 -17 197;L3.2 0 9 0
dissolve|O-7 -7 2;O0 -8 2;O7 -7 2;L-6 -5 0 9;L0 -6 0 9;L6 -5 0 9
putrefaction|A0 -5 7 0 180;L0 -9 0 9;L-4 6 4 6;L4 -3 7 -8 10 -4
crucible|L-9 -8 9 -8 5 8 -5 8 -9 -8;L0 8 0 -1;L-8 -7 0 -1 8 -7
retort|A-1 3.5 5.6 -10 215;L-5.6 .3 -3 -4 1 -8 4 -9.4 8 -8;L4.5 2.5 2.5 -1.5 4 -5 8 -5.5;L8 -8 8 -5.5
night|O4 -5 4.4;L1 -2 -7 9
day and night|O-5 -2 4;L-2.5 -5 3 -10;O5 2 4;L2.5 5 -3 10
month|L-8 -8 8 -8 8 8 -8 8 -8 -8;L-8 -8 8 8;L8 -8 -8 8
hour|A-2.8 -5.8 3.1 150 332;A2.8 -5.8 3.1 208 390;L-5.5 -4.2 -4.4 -2.8 0 0 4.4 2.8 5.5 4.2;L5.5 -4.2 4.4 -2.8 0 0 -4.4 2.8 -5.5 4.2;A-2.8 5.8 3.1 28 210;A2.8 5.8 3.1 -30 152;L0 7.2 0 4.4;L-9 0 9 0;L-9.4 2 -8.6 -2;L8.6 2 9.4 -2`,
metalle:`gold, Sun|O0 0 8;P0 0
silver, Moon|A0 0 8 60 300;A5 0 7 98 262
quicksilver, Mercury|O0 -1 4.4;A0 -9.4 4 0 180;L0 3.4 0 10;L-4 7 4 7
copper, Venus|O0 -4.5 5;L0 .5 0 10;L-4.5 5.5 4.5 5.5
iron, Mars|O-2.5 3 6;L2 -1.5 8.5 -8;L3 -8 8.5 -8 8.5 -2.5
tin, Jupiter|A-3 -5 4 180 390;L.4 -3 -8 4 8 4;L4 -9 4 10
lead, Saturn|L-7 -6 3 -6;L-3 -10 -3 4;A1 1 4 180 360;L5 1 4 5 2 8 4 10`,
werk:`calcination, Aries|L0 9 0 -4;A-4 -4 4 170 360;A4 -4 4 180 370
congelation, Taurus|O0 4 5;A0 -7 6 10 170
fixation, Gemini|L-4 -7 -4 7;L4 -7 4 7;A0 -19 13 65 115;A0 19 13 245 295
solution, Cancer|O-5 -3 2.8;O5 3 2.8;A0 -1 8 195 330;A0 1 8 15 150
digestion, Leo|O-5 3 3;A0 -4 5 145 385;L4.6 -2 2 5;A5 6 3 190 40
distillation, Virgo|L-9 -6 -9 6;A-6.5 -4 2.5 180 360;L-4 -4 -4 6;A-1.5 -4 2.5 180 360;L1 -4 1 5 4 9;A4 -2 3 180 385;L6.7 -.8 4 5 -1 9
sublimation, Libra|L-9 7 9 7;L-9 2 -3.4 2;A0 -2 5.3 130 410;L3.4 2 9 2
separation, Scorpio|L-9 -6 -9 6;A-6.5 -4 2.5 180 360;L-4 -4 -4 6;A-1.5 -4 2.5 180 360;L1 -4 1 6 4 8 9 8;L6.5 5 9.5 8 6.5 10
ceration, Sagittarius|L-8 9 8 -8;L1 -8 8 -8 8 -1;L-6 0 1 7
fermentation, Capricorn|L-9 -7 -6 -4 -6 5;A-3 -3 3 180 360;L0 -3 0 5 -3 9;O3.6 5 3.6
multiplication, Aquarius|L-9 -1 -6 -5 -3 -1 0 -5 3 -1 6 -5 9 -1;L-9 5 -6 1 -3 5 0 1 3 5 6 1 9 5
projection, Pisces|A-13 0 9 -50 50;A13 0 9 130 230;L-8 0 8 0`,
griechen:`gold, the Sun with a ray|O-2 2 6.5;P-2 2;L2.6 -2.6 9 -10 5 -2
ouroboros|A0 0 8 -62 240;L-4 -7 0 -10 4 -7 1 -5 -4 -7;P0 -7.5`,
aegypten:`gold, nebu|L-9 8 -9 -6 9 -6 9 8;A0 -8 8.5 25 155;P-4.5 2.2;P-1.6 3.4;P1.6 3.4;P4.5 2.2
silver, hedj|L-9 9 -9 -2 9 -2 9 9;A0 -5 8 20 160;L0 3 0 9;E0 -6.5 2.4 3.2
electrum, djam|L-9 9 -9 -1 9 -1 9 9;A0 -4 8 20 160;L0 -1 0 -7 2 -9;L-2.5 -5 0 -7;L0 4 0 7 -2 10;L0 7 2 10
crucible, sign of copper|L-1 -8 9 -8;A0 -8 9 0 90;A-11 -8 10 0 58;L-5.6 .5 -9 2.5 -6 4 0 1`,
islam:`suns shining on the globe|O0 5.5 4;O-6 -6 2.8;O6 -6 2.8;L-4.6 -3.4 -2 1.8;L4.6 -3.4 2 1.8
full and quarter moon|O5.5 0 4.4;A-5 0 5 60 300;A-1.9 0 4.4 98 262
square of nine fields|L-9 -9 9 -9 9 9 -9 9 -9 -9;L-3 -9 -3 9;L3 -9 3 9;L-9 -3 9 -3;L-9 3 9 3`,
indien:`earth, prithvi|L-8 -8 8 -8 8 8 -8 8 -8 -8
water, apas|A0 -3 8 0 180;A0 -8 9.4 32 148
ether, akasha|E0 0 5.5 8.5
damaru-yantra, two pots|A0 -5.2 5 112 428;A0 5.2 5 -68 248;L-4 0 4 0
dola-yantra, hanging bundle|A0 1.5 7.5 -48 228;L-9 -4 9 -4;L0 -4 0 1;O0 3.4 2.4
valuka-yantra, bottle in sand|L-9 -2 -6 9 6 9 9 -2;L-8.4 0 -1.6 0;L1.6 0 8.4 0;O0 4.5 3;L-1.4 1.8 -1.4 -9 1.4 -9 1.4 1.8;P-5 4;P5 4
palika-yantra, ladle|A-3 3 6 0 180;L-9 3 3 3 5 -7 9 -9`,
china:`qian, true yang, lead|T111
kun, true yin, mercury|T000
kan, water|T010
li, fire|T101
zhen, thunder|T100
xun, wind|T011
gen, mountain|T001
dui, lake|T110
fire phase 1, fu|T100000
fire phase 2, lin|T110000
fire phase 3, tai|T111000
fire phase 4, dazhuang|T111100
fire phase 5, guai|T111110
fire phase 6, qian|T111111
fire phase 7, gou|T011111
fire phase 8, dun|T001111
fire phase 9, pi|T000111
fire phase 10, guan|T000011
fire phase 11, bo|T000001
fire phase 12, kun|T000000
cinnabar and elixir, dan|L-5 -8 -5 3 -8 9;L-5 -8 5 -8 5 8 3 9;L-10 0 10 0;L-1 -5 1 -3
mercury, gong|L-5 -9 5 -9;L0 -9 0 -4;L-8 -4 8 -4;L0 -3 0 9 -2 8;L-7 0 -3 0 -7 6;L6 -1 2 2;L1 1 8 7
wood|L-8 -4 8 -4;L0 -9 0 9;L0 -4 -8 5;L0 -4 8 5
fire, character|L0 -9 -1 0 -8 9;L-1 0 8 9;L-6 -4 -5 0;L6 -5 3 0
soil|L-6 -2 6 -2;L0 -9 0 8;L-9 8 9 8
metal|L0 -9 -9 -2;L0 -9 9 -2;L-4 -2 4 -2;L-7 2 7 2;L0 -2 0 8;L-9 8 9 8;L-5 4 -4 7;L5 4 4 7
water, character|L0 -9 0 9 -2 7;L-8 -3 -3 -3 -8 6;L7 -6 2 -2;L1 -3 9 7`,
buddha:`five elements as a tower|L-6 10 -6 5 6 5 6 10 -6 10;O0 1.6 3.4;L-5 -1.8 0 -5.6 5 -1.8 -5 -1.8;A0 -8.4 2.8 0 180;P0 -9.6
flaming jewel, ether|A0 3 6 -25 205;L-5.4 .5 -4 -4 0 -10 4 -4 5.4 .5;O0 3 2.4`};
const KULTUR={europa:'Europe, early modern',metalle:'Metals and planets, late antiquity to Europe',werk:'Twelve operations of the work, France 1758',griechen:'Greek and Byzantine',aegypten:'Egypt',islam:'Islamic world',indien:'India',china:'China',buddha:'Buddhist Asia'};
const LISTE=Object.entries(TAFEL).flatMap(([k,t])=>t.split('\n').map(z=>{const[n,d]=z.split('|');return{k,n,d}}));
/* Strokes as polylines, dots as a single point */
const RAD=Math.PI/180;
function striche(d){const r=[];for(const z of d.split(';')){const a=z[0],v=z.slice(1).trim();
  if(a==='T'){const n=v.length,h=n===3?6:3.4;for(let i=0;i<n;i++){const y=(n-1)*h/2-i*h;v[i]==='1'?r.push([[-8,y],[8,y]]):r.push([[-8,y],[-2,y]],[[2,y],[8,y]])}continue}
  const q=v.split(' ').map(Number);
  if(a==='L'){const p=[];for(let i=0;i<q.length;i+=2)p.push([q[i],q[i+1]]);r.push(p)}
  else if(a==='P')r.push([[q[0],q[1]]]);
  else{const[x,y]=q,rx=q[2],ry=a==='E'?q[3]:rx,von=a==='A'?q[3]:0,bis=a==='A'?q[4]:360,n=Math.max(4,Math.ceil(Math.abs(bis-von)/22.5),Math.ceil(Math.abs(bis-von)*RAD*Math.max(rx,ry)/.7));r.push(Array.from({length:n+1},(_,i)=>{const w=(von+(bis-von)*i/n)*RAD;return[x+rx*Math.cos(w),y+ry*Math.sin(w)]}))}}return r}
/* The same as evenly spaced dots [x,y,size] in −1..1. ab  distance in units of the field */
function punkte(d,ab=1.25){const r=[];for(const L of striche(d)){if(L.length===1){r.push([L[0][0]/10,L[0][1]/10,2]);continue}
  let s=0;const l=[0];for(let i=1;i<L.length;i++)l.push(s+=Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));
  const zu=Math.hypot(L[0][0]-L.at(-1)[0],L[0][1]-L.at(-1)[1])<.01,n=Math.max(1,Math.round(s/ab));let k=1;
  for(let j=0;j<=n-(zu?1:0);j++){const w=s*j/n;while(k<l.length-1&&l[k]<w)k++;const f=(w-l[k-1])/(l[k]-l[k-1]||1);r.push([(L[k-1][0]+(L[k][0]-L[k-1][0])*f)/10,(L[k-1][1]+(L[k][1]-L[k-1][1])*f)/10,1])}}return r}
/* Symbol key: all signs by origin. Built only when somebody opens it. */
document.addEventListener('toggle',e=>{const d=e.target;if(d.id!=='zeichenZ'||!d.open||d.dataset.da)return;d.dataset.da=1;const{h}=P,bild=d=>striche(d).map(L=>L.length>1?'M'+L.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L'):`M${L[0].join(' ')}h.01`).join('');
 P.set(d.querySelector('div'),h`${Object.entries(KULTUR).map(([k,n])=>h`<h4>${n}</h4><ul class="zz">${LISTE.filter(z=>z.k===k).map(z=>h`<li><svg viewBox="-11.5 -11.5 23 23" aria-hidden="true"><path d="${bild(z.d)}"/></svg><span>${z.n}</span></li>`)}</ul>`)}`)},true);
return{LISTE,KULTUR,striche,punkte}})();
