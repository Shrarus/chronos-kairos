'use strict';
/* Enemies on the battlefield. Where the forecast (js/mod-forecast.js) says that a deadline will probably be missed, hostile structures stand around the peak and fire at it.
   The step most at risk decides for its peak. One to seven structures, the more the less likely the deadline holds. A peak without enemies carries a shield.
   Attack      an enemy fires at the peak. How often the shield holds is the chance of making it, otherwise the shot explodes on the slope.
   Counterfire the peak fires back where you have worked in the last seven days.
   Explosion   a step on a peak with enemies was completed.
   Without motion the picture is complete too: structures, shields, one line of fire per peak and the percentage. */
{
const V=()=>P.mod.vorhersage,I=Karte.innen,M=Mathe,TAU=M.TAU,C=Math.cos,S=Math.sin;
P.fn({id:'feinde',gr:'ansicht',name:'Enemies on the battlefield',text:'Shows hostile structures around peaks whose deadline will probably be missed. The more there are, the less likely it holds.',from:'Strategy games',std:true,needs:['erfahrung'],local:true,opts:[
 {id:'feuer',name:'Attack, defense, explosions',type:'wahl',std:'an',options:{an:'Shown',aus:'Structures only'}}]});
const an=()=>P.on('feinde')&&I.modus!=='elite';
const bewegt=()=>document.documentElement.dataset.mv==='an'&&!Look.spar;

/* ==================== What stands on a peak ==================== */
let zu=new WeakMap(),zuRev='';
/* {p, ueber, n enemies, s step that decides, aktiv worked on in the last seven days} */
function lageVon(c){const k=P.rev+P.today();if(k!==zuRev){zuRev=k;zu=new WeakMap()}let r=zu.get(c);if(r!==undefined)return r;r=null;
 for(const q of c.list){const s=V().schritt(q.x.id);if(s&&s.p!==null&&(!r||s.p>r.p||s.p===r.p&&s.ueber&&!r.ueber))r={p:s.p,ueber:s.ueber,s}}
 if(r){const ab=P.addD(P.today(),-7);r.n=V().feinde(r.p);r.aktiv=c.list.some(q=>q.x.st==='laeuft'&&P.s.minuten(q.x.id,ab,P.today())>0)}zu.set(c,r);return r}
const hoehe=d=>Look.id==='arkan'?.72*Math.exp(-2.51*d*d)+.28*Math.exp(-3.1*d):Math.exp(-2.51*d*d);
/* Direction in the terrain that points to the viewer, so that the structures always stand in front of their peak */
function vorn(){const k=Karte.k,b=k.B;return Math.atan2(C(k.yaw)*b.vz,1.35*S(k.yaw))}
function platz(m,w,r){const u=m.u+r*C(w),v=m.v+r*S(w),d=r;return Karte.pr(2*u/I.N-1,v/3-1,m.a*hoehe(d))}
/* Places in formation: [angle from the front, distance]. The strongest stands in the middle, the rest in two staggered rows. */
const FAECHER=[[[0,.5]],[[-.4,.5],[.4,.5]],[[-.72,.46],[0,.56],[.72,.46]],[[-.95,.44],[-.33,.58],[.33,.58],[.95,.44]],[[-1.1,.42],[-.56,.6],[0,.5],[.56,.6],[1.1,.42]],[[-1.2,.4],[-.74,.6],[-.26,.5],[.26,.62],[.74,.5],[1.2,.4]],[[-1.3,.4],[-.86,.6],[-.44,.46],[0,.62],[.44,.46],[.86,.6],[1.3,.4]]];
let bestand=[];
/* No structure covers a mark: it stands beside it. On the phone the names of the areas stay free as well. */
function ausweichen(p){const hand=Karte.k.B.hand,r=hand?21:11,tief=hand?Karte.handy?.boden:0;if(tief&&p[1]>tief)p[1]=tief-(p[1]-tief)*.12;for(const q of I.orte){const dx=p[0]-q.pin[0],dy=p[1]-4-q.pin[1];if(Math.abs(dx)<r&&Math.abs(dy)<r*.8)p[0]=q.pin[0]+(dx<0?-r:r)}return p}
/* Structures of all visible peaks, from far to near */
function stelleAuf(){bestand=[];if(!an()||!Karte.mass)return;const w0=vorn(),{W,mobil}=Karte.mass,hand=Karte.k.B.hand,g0=(hand?6:mobil?5.4:Math.min(10,Math.max(5.6,W/I.N*.068)))*Math.min(1.5,Karte.k.zoom);
 for(const o of I.orte){const l=lageVon(o.cell);if(!l)continue;const m=o.m,z={o,l,m,w:I.date(o.cell.p.a),key:o.i*61+o.j*17,g:o.selected&&I.spalte>=0?g0*(hand?1.5:1.9):g0,E:[]};
  if(l.n){const F=FAECHER[l.n-1],weit=z.g>g0?1.35:1;z.E=F.map(([a,r],k)=>{const p=ausweichen(platz(m,w0+a,r*weit));return{x:p[0],y:p[1],t:p[2],k,art:l.p>=.75&&k===F.length>>1?2:(k+o.j)%2,s:z.g*(1+.13*p[2])}}).sort((a,b)=>a.t-b.t)}
  else z.S=Array.from({length:7},(_,k)=>{const p=platz(m,w0+(k-3)*.36,.5);return[p[0],p[1]]});
  bestand.push(z)}
 bestand.sort((a,b)=>a.o.p[2]-b.o.p[2])}

/* ==================== Drawing ==================== */
const weg=(g,L,zuG=true)=>{g.beginPath();for(let i=0;i<L.length;i+=2)i?g.lineTo(L[i],L[i+1]):g.moveTo(L[0],L[1]);if(zuG)g.closePath()};
/* Outlines in units of the size, base at 0, up is negative. 0 walker, 1 gun tower, 2 citadel */
const RUMPF=[
 [-1.15,-.95,-.55,-1.55,0,-1.3,.55,-1.55,1.15,-.95,.42,-.62,0,-.42,-.42,-.62],
 [-.78,0,-.52,-1.2,-.86,-1.72,-.3,-1.5,0,-1.95,.3,-1.5,.86,-1.72,.52,-1.2,.78,0],
 [-1.1,0,-.92,-1.35,-1.42,-2.35,-.66,-1.95,-.5,-2.9,-.16,-2.2,0,-3.5,.16,-2.2,.5,-2.9,.66,-1.95,1.42,-2.35,.92,-1.35,1.1,0]];
const AUGE=[[-.36,-1.02,.36,-1.02],[-.26,-1.12,.26,-1.12],[-.4,-1.42,.4,-1.42]];
function bauwerk(g,e,F,ziel,hell=1,weiss=0){const q=e.s,L=RUMPF[e.art];g.save();g.translate(e.x,e.y);g.scale(q,q);g.lineJoin='miter';g.lineCap='butt';
 /* Footprint: a dark patch lifts the structure off the terrain, whatever color lies behind it */
 g.globalAlpha=.86;g.fillStyle=F.dunkel;g.beginPath();g.ellipse(0,-.05,1.5+.3*e.art,.52,0,0,TAU);g.fill();
 g.globalAlpha=hell;g.strokeStyle=F.rot;g.lineWidth=1.5/q;
 if(!e.art){g.beginPath();for(const s of[-1,1]){g.moveTo(s*.5,-.72);g.lineTo(s*1.32,-.5);g.lineTo(s*1.12,.1);g.moveTo(s*.28,-.56);g.lineTo(s*.62,-.2);g.lineTo(s*.5,.2)}g.stroke()}
 weg(g,L);g.fillStyle=F.dunkel;g.globalAlpha=1;g.fill();g.globalAlpha=(.3+.1*e.art)*hell;g.fillStyle=F.rot;g.fill();g.globalAlpha=hell;g.stroke();
 if(e.art===1&&ziel){const w=Math.atan2(ziel[1]-e.y+1.2*q,ziel[0]-e.x);g.lineWidth=2.6/q;g.beginPath();g.moveTo(0,-1.2);g.lineTo(1.15*C(w),-1.2+1.15*S(w));g.stroke()}
 if(e.art===2){g.lineWidth=1/q;g.beginPath();for(const y of[-.4,-.85]){g.moveTo(-1.02,y);g.lineTo(1.02,y)}g.stroke()}
 const a=AUGE[e.art];g.strokeStyle=weiss?F.hell:F.gold;g.lineWidth=2.1/q;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(a[2],a[3]);g.stroke();g.restore();g.globalAlpha=1}
/* Barrier in front of a well defended peak: crossed beams */
function sperre(g,z,F){const{E}=z;if(E.length<4)return;const L=E.slice().sort((a,b)=>a.x-b.x);g.strokeStyle=F.rot;g.lineWidth=1.3;g.globalAlpha=.9;g.beginPath();for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],x=(a.x+b.x)/2,y=(a.y+b.y)/2+3,r=z.g*.36;g.moveTo(x-r,y-r);g.lineTo(x+r,y+r*.7);g.moveTo(x+r,y-r);g.lineTo(x-r,y+r*.7);g.moveTo(x-r*1.3,y);g.lineTo(x+r*1.3,y)}g.stroke();g.globalAlpha=1}
/* Standing shield of a held peak: plates in a row, k moves a light along them */
function schild(g,z,F,k){const L=z.S;g.lineCap='round';for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,d]=L[i],h=z.g*.55,l=k===null?0:Math.max(0,1-Math.abs(i-.5-k*(L.length+2)+1)*.8);g.strokeStyle=l>.25?F.hell:F.frei;g.globalAlpha=.62+.38*l;g.lineWidth=1.4+1.2*l;g.beginPath();g.moveTo(a+(c-a)*.12,b+(d-b)*.12-h);g.lineTo(a+(c-a)*.88,b+(d-b)*.88-h);g.stroke();g.globalAlpha*=.5;g.lineWidth=1;g.beginPath();g.moveTo(a+(c-a)*.2,b+(d-b)*.2-h*.2);g.lineTo(a+(c-a)*.8,b+(d-b)*.8-h*.2);g.stroke()}g.globalAlpha=1;g.lineCap='butt'}
/* Shield that catches a shot: part of a honeycomb dome around the point of impact */
function abwehr(g,x,y,w,r,k,F){const a=1-k;g.strokeStyle=F.frei;g.lineWidth=2;g.globalAlpha=a;g.beginPath();g.ellipse(x,y,r*(1+.25*k),r*.8*(1+.25*k),0,w-.95,w+.95);g.stroke();g.strokeStyle=F.hell;g.lineWidth=1;
 for(let i=-2;i<=2;i++){const q=w+i*.36,R=r*(1+.3*k),X=x+R*C(q),Y=y+R*.8*S(q);g.globalAlpha=a*(1-Math.abs(i)*.25);g.beginPath();for(let j=0;j<=6;j++){const v=TAU*j/6+w;g.lineTo(X+4.2*C(v),Y+4.2*S(v))}g.stroke()}g.globalAlpha=1}
/* Explosion: flash, ring, splinters that fall. k 0 to 1, r radius, fixed splinters per seed */
function knall(g,x,y,r,k,saat,F,clr=F.rot){const a=1-k,e=1-(1-k)*(1-k);g.globalAlpha=a;g.fillStyle=k<.35?F.hell:F.gold;g.beginPath();g.arc(x,y,r*.42*(1-k*.7),0,TAU);g.fill();
 g.strokeStyle=clr;g.lineWidth=2.4*a+.4;g.globalAlpha=a;g.beginPath();g.ellipse(x,y,r*e,r*e*.62,0,0,TAU);g.stroke();
 for(let i=0;i<11;i++){const w=TAU*M.halton(i+1+saat%23,2),v=.55+.75*M.halton(i+1+saat%23,3),X=x+r*v*e*C(w),Y=y+r*v*e*S(w)*.8+r*.75*k*k,l=r*.2*a;g.strokeStyle=i%3?clr:F.gold;g.lineWidth=i%3?1.4:2;g.globalAlpha=a;g.beginPath();g.moveTo(X,Y);g.lineTo(X-l*C(w),Y-l*S(w));g.stroke()}g.globalAlpha=1}
/* A shot on its way: head and tail */
function schuss(g,a,b,k,clr,kopf){const f=q=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q-Math.sin(Math.PI*q)*Math.min(26,Math.abs(b[0]-a[0])*.2)];g.strokeStyle=clr;g.lineCap='round';for(let i=0;i<5;i++){const q=k-i*.05;if(q<.05)break;const p=f(q),v=f(q-.05);g.globalAlpha=1-i*.19;g.lineWidth=2.6-i*.4;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(v[0],v[1]);g.stroke()}const p=f(k);g.globalAlpha=1;g.fillStyle=kopf;g.beginPath();g.arc(p[0],p[1],1.9,0,TAU);g.fill();g.lineCap='butt'}

/* ==================== The fight ====================
   Each peak has its own beat. Only one salvo runs per beat, so the field stays readable. A tapped peak is attacked at once. */
const FLUG=.62,TREFF=.75;let salve=null,ende=[];
const los=e=>[e.x,e.y-e.s*(e.art===2?2.2:1.2)];
function feuer(g,z,t,F){const{l,E,o,key}=z,n=E.length,T=z.o.selected?4.2:6+key%4,b=(t+key*.83)/T,runde=Math.floor(b),sek=(b-runde)*T,jetzt=salve&&salve.k===o.i+'.'+o.j&&t-salve.t<3.2?t-salve.t:null,s=jetzt??sek,alle=jetzt!==null,schuesse=alle?n:Math.min(n,1+(n>3)),r=z.g*2.3;
 const ziel=[o.p[0],o.p[1]+(o.p[1]-o.pin[1])*.1-2];
 for(let i=0;i<schuesse;i++){const e=E[(alle?i:runde*3+i*2)%n],s0=s-.1-i*(alle?.17:.5);if(s0<0||s0>FLUG+TREFF)continue;const h=M.hash(key+'x'+(alle?salve.n:runde)+'y'+i),haelt=(h%1000)/1000>l.p,a=los(e),w=Math.atan2(a[1]-ziel[1],a[0]-ziel[0]),tr=[ziel[0]+(haelt?r*C(w):0),ziel[1]+(haelt?r*.8*S(w):0)];
  if(s0<.12){g.globalAlpha=1;g.fillStyle=F.gold;g.beginPath();g.arc(a[0],a[1],3.6*(1-s0/.12)+1,0,TAU);g.fill()}
  if(s0<FLUG)schuss(g,a,tr,s0/FLUG,F.rot,F.gold);else haelt?abwehr(g,ziel[0],ziel[1],w,r,(s0-FLUG)/TREFF,F):knall(g,ziel[0]+(h%9-4)*z.g*.22,ziel[1]+(h%5-2)*z.g*.22,z.g*(2+1.6*l.p),(s0-FLUG)/TREFF,h,F)}
 /* Counterfire from the mast, in the color of the area */
 if(l.aktiv){const s1=s-(alle?1.5:2.6),e=E[(runde+(alle?salve.n:0))%n];if(s1>=0&&s1<=FLUG+TREFF){const b=los(e);if(s1<FLUG)schuss(g,o.pin,b,s1/FLUG,F.frei,F.hell);else knall(g,b[0],b[1],z.g*2.4,(s1-FLUG)/TREFF,key,F,F.frei)}}}
let nr=0;
function pruefeWahl(t){const k=I.spalte>=0&&I.reihe>=0?I.reihe+'.'+I.spalte:'';if(k!==pruefe.k){pruefe.k=k;if(k){salve={k,t,n:++nr};schnell(3400)}}}const pruefe={k:''};
/* While something answers a tap, frames come a little faster than the calm beat of the map */
let bisZeit=0,uhr=null;function schnell(ms){if(!bewegt()||P.opt('feinde.feuer')!=='an')return;bisZeit=performance.now()+ms;if(uhr)return;const f=()=>{uhr=null;if(P.S.v!=='schlachtfeld'||performance.now()>bisZeit)return;Karte.male();uhr=Look.spaeter(f,40)};uhr=Look.spaeter(f,0)}

/* The percentage next to the foot. Not more than fit without covering each other. */
let schilder=[];
function tafeln(g,F){const hand=Karte.k.B.hand,{W,H}=Karte.mass,da=[];schilder=[];const px=hand?10.5:11;g.font='600 '+px+'px "JetBrains Mono",Zeichen,monospace';g.textAlign='left';g.textBaseline='middle';
 for(const z of bestand.filter(z=>z.l.n).sort((a,b)=>Number(b.o.selected)-Number(a.o.selected)||b.l.p-a.l.p||a.key-b.key)){if(da.length>=(hand?5:W<860?6:12))break;
  const t=z.l.ueber?'missed':P.mod.vorhersage.fP(z.l.p),b=g.measureText(t).width+17,y=Math.max(...z.E.map(e=>e.y))+13,x=M.clamp(z.o.p[0],b/2+2,W-b/2-2);if(y>(hand?(Karte.handy?.boden||H)+4:H-22)||da.some(q=>Math.abs(q[0]-x)<(q[2]+b)/2+3&&Math.abs(q[1]-y)<17)||I.orte.some(o=>o!==z.o&&Math.abs(o.pin[0]-x)<b/2+8&&Math.abs(o.pin[1]-y)<15))continue;
  da.push([x,y,b]);const l=x-b/2;g.globalAlpha=.9;g.fillStyle=F.dunkel;g.fillRect(l,y-8,b,16);g.globalAlpha=1;g.strokeStyle=F.rot;g.lineWidth=1;g.strokeRect(l+.5,y-7.5,b-1,15);g.fillStyle=F.rot;weg(g,[l+4,y-3.5,l+12,y-3.5,l+8,y+4]);g.fill();g.fillStyle=F.hell;g.fillText(t,l+15,y+.5);schilder.push({x,y,b,i:z.o.i,j:z.o.j,t})}g.globalAlpha=1}

Karte.bild((g,mass,t)=>{if(!an())return;const F=Look.f,ruhig=!bewegt(),flink=Karte.k.B.hand&&!!Karte.handy?.fluss,feuerAn=!ruhig&&!flink&&P.opt('feinde.feuer')==='an';stelleAuf();if(!ruhig)pruefeWahl(t);
 g.save();
 for(const z of bestand){if(!z.l.n){const k=((t+z.key*.7)/(9+z.key%4))%1;schild(g,z,F,feuerAn&&k<.22?k/.22:null);continue}
  if(!feuerAn&&!flink){/* The line of fire says without motion who attacks whom */const a=los(z.E[z.E.length>>1]),b=z.o.p;g.setLineDash([2,4]);g.strokeStyle=F.rot;g.globalAlpha=.8;g.lineWidth=1.2;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.setLineDash([]);g.globalAlpha=1}
  for(const e of z.E)bauwerk(g,e,F,z.o.p);sperre(g,z,F)}
 if(feuerAn)for(const z of bestand)if(z.l.n)feuer(g,z,t,F);
 ende=ende.filter(e=>t-e.t<1.5&&t>=e.t);if(feuerAn)for(const e of ende)e.P.forEach(([u,v,h],i)=>{const k=(t-e.t-i*.09)/1;if(k<0||k>1)return;const p=Karte.pr(2*u/e.N-1,v/3-1,h);knall(g,p[0],p[1]-8,(i?20:46)*(Karte.k.B.hand?.75:1),k,e.s+i,F,i?F.rot:F.gold)});
 if(!flink)tafeln(g,F);g.restore()});

/* A completed step blows up the enemies on its peak */
P.hook('saved','feinde',ops=>{if(P.S.v!=='schlachtfeld'||!bewegt())return;for(const[k,x]of ops){if(k.includes('/')||x?.st!=='fertig')continue;const z=bestand.find(z=>z.l.n&&z.o.cell.list.some(r=>r.x.id===k&&r.x.st!=='fertig'));if(!z)continue;const w=vorn();
  ende.push({t:performance.now()*.001,s:z.key,N:I.N,P:[[z.m.u,z.m.v,z.m.a*.9],...z.E.map((_,i)=>{const[a0,r]=FAECHER[z.E.length-1][i],a=w+a0;return[z.m.u+r*C(a),z.m.v+r*S(a),z.m.a*hoehe(r)]})]});schnell(1700);break}});

/* ==================== In words: panel on the computer, card on the phone ==================== */
const{h}=P,el=document.getElementById('threatZ');
Karte.tafeln.push(({liste,offen})=>{if(!el)return;const l=!an()||!offen?[]:liste.map(r=>V().schritt(r.x.id)).filter(s=>s&&s.p!==null).sort((a,b)=>b.p-a.p),s=l[0];el.hidden=!s;if(!s)return;
 const n=V().feinde(s.p),q=V().stufe(s.p,s.ueber),g=V().gruende(s),bed=l.filter(z=>V().feinde(z.p)).length;el.className=q.id;
 P.set(el,h`<p class="tz-k">${V().marken(s.p,s.ueber)}<b>${q.name}</b>${s.ueber?'':h`<span>${V().fP(s.p)}</span>`}</p><p class="tz-s">${n?h`“${s.x.t}” ${s.ueber?'has passed its deadline':'will probably '+(s.p>=.5?'miss':'hold, but could miss')+' its deadline'}. ${g[s.ueber?1:0]?g.slice(s.ueber?1:0,s.ueber?3:2).map(z=>z.t).join('. ')+'.':''}${bed>1?` ${P.pl(bed-1,'more step','more steps')} here under attack.`:''}`:'No enemies here. All deadlines will probably hold.'}</p><button type="button" class="tz-b" data-act="fc.zeig" data-id="${s.x.id}">Why, and what helps</button>`)});
/* For the list in the panel and the card on the phone */
Karte.risiko=x=>{if(!an())return null;const s=V().schritt(x.id);return s&&s.p!==null?{p:s.p,n:V().feinde(s.p),t:s.ueber?'missed':V().fP(s.p),ueber:s.ueber,grund:V().gruende(s)[s.ueber?1:0]?.t||''}:null};
Karte.feinde={get bestand(){return bestand},get schilder(){return schilder},lageVon,salve:(i,j)=>{salve={k:i+'.'+j,t:performance.now()*.001,n:++nr};schnell(3400)}};
}
