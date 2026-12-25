'use strict';
/* Enemies on the battlefield. Where the forecast (js/mod-forecast.js) says that a deadline will probably be missed, chess pieces stand around the peak and fire at it (js/pieces.js).
   The step most at risk decides for its peak. One to seven pieces, the more the less likely the deadline holds. The strongest one is the threat level: pawn, knight, bishop, rook, queen, king.
   A peak without enemies carries a shield.
   Attack      an enemy fires at the peak. How often the shield holds is the chance of making it, otherwise the shot explodes on the slope.
   Counterfire the peak fires back where you have worked in the last seven days.
   Explosion   a step on a peak with enemies was completed.
   Without motion the picture is complete too: pieces, shields, one line of fire per peak and the percentage. */
{
const V=()=>P.mod.vorhersage,I=Karte.innen,M=Mathe,TAU=M.TAU,C=Math.cos,S=Math.sin;
P.fn({id:'feinde',gr:'ansicht',name:'Enemies on the battlefield',text:'Shows chess pieces around peaks whose deadline will probably be missed. The strongest piece is the threat level, from pawn to king.',from:'Chess',std:true,needs:['erfahrung'],local:true,opts:[
 {id:'feuer',name:'Attack, defense, explosions',type:'wahl',std:'an',options:{an:'Shown',aus:'Pieces only'}}]});
const an=()=>P.on('feinde')&&I.modus!=='elite';
const bewegt=()=>document.documentElement.dataset.mv==='an'&&!Look.spar;

/* ==================== What stands on a peak ==================== */
let zu=new WeakMap(),zuRev='';
/* {p, ueber, n enemies, s step that decides, aktiv worked on in the last seven days} */
function lageVon(c){const k=P.rev+P.today();if(k!==zuRev){zuRev=k;zu=new WeakMap()}let r=zu.get(c);if(r!==undefined)return r;r=null;
 for(const q of c.list){const s=V().schritt(q.x.id);if(s&&s.p!==null&&(!r||s.p>r.p||s.p===r.p&&s.ueber&&!r.ueber))r={p:s.p,ueber:s.ueber,s}}
 if(r){const ab=P.addD(P.today(),-7);r.n=V().feinde(r.p);r.aktiv=c.list.some(q=>q.x.st==='laeuft'&&P.s.minuten(q.x.id,ab,P.today())>0)}zu.set(c,r);return r}
const hoehe=d=>Look.id==='arkan'?.72*Math.exp(-2.51*d*d)+.28*Math.exp(-3.1*d):Math.exp(-2.51*d*d);
/* Direction in the terrain that points to the viewer, so that the pieces always stand in front of their peak */
function vorn(){const k=Karte.k,b=k.B;return Math.atan2(C(k.yaw)*b.vz,1.35*S(k.yaw))}
function platz(m,w,r){const u=m.u+r*C(w),v=m.v+r*S(w),d=r;return I.project(u,v,m.a*hoehe(d))}
/* Places in formation: [angle from the front, distance], in the order of Figuren.HEER. The strong ones stand close to the peak, the pawns in front of them. */
const FAECHER=[[[0,.5]],[[-.3,.44],[.45,.58]],[[0,.42],[-.62,.6],[.62,.6]],[[-.35,.42],[.5,.46],[-.8,.64],[.1,.7]],[[0,.4],[-.8,.46],[.8,.46],[-.38,.7],[.38,.7]],[[0,.4],[-.8,.44],[.8,.44],[-.62,.72],[0,.76],[.62,.72]],[[-.32,.42],[.38,.42],[-1.05,.46],[1.05,.46],[-.62,.7],[.05,.76],[.66,.7]]];
let bestand=[];
/* No piece covers a mark: it stands beside it. On the phone the names of the areas stay free as well. */
function ausweichen(p){const hand=Karte.k.B.hand,r=hand?21:11,tief=hand?Karte.handy?.boden:0;if(tief&&p[1]>tief)p[1]=tief-(p[1]-tief)*.12;for(const q of I.orte){const dx=p[0]-q.pin[0],dy=p[1]-4-q.pin[1];if(Math.abs(dx)<r&&Math.abs(dy)<r*.8)p[0]=q.pin[0]+(dx<0?-r:r)}
 /* With more than six rows the peaks stand so close that a piece would cover the label of the next one: it steps below it */
 for(const q of texte)if(Math.abs(p[0]-q.p[0])<q.rect[0]/2+4&&p[1]>q.p[1]-q.rect[1]/2-1&&p[1]-13<q.p[1]+q.rect[1]/2)p[1]=q.p[1]+q.rect[1]/2+13;return p}
let texte=[];
/* Pieces of all visible peaks, from far to near */
function stelleAuf(){bestand=[];if(!an()||!Karte.mass)return;texte=I.zeilen>6&&!Karte.k.B.hand?I.schilder.sort((a,b)=>a.p[1]-b.p[1]):[];const w0=vorn(),{W,mobil}=Karte.mass,hand=Karte.k.B.hand,/* Small and quiet: the map stays the picture, the pieces are a sign on it. Only the tapped peak shows them larger. */g0=(hand?3.2:mobil?3.2:Math.min(5.4,Math.max(3.4,W/I.N*.037)))*Math.min(1.5,Karte.k.zoom);
 for(const o of I.orte){const l=lageVon(o.cell);if(!l)continue;const m=o.m,z={o,l,m,w:I.date(o.cell.p.a),key:o.i*61+o.j*17,g:o.selected&&I.spalte>=0?g0*(hand?1.6:1.75):g0,E:[]};
  if(l.n){/* Only the tapped peak shows its whole army, the others the strongest: four, or two where besieged peaks stand close together. Otherwise they cover each other. */const wahl=z.g>g0,eng=I.orte.some(q=>q!==o&&lageVon(q.cell)?.n&&Math.hypot(q.p[0]-o.p[0],q.p[1]-o.p[1])<g0*14),F=FAECHER[(wahl?l.n:Math.min(l.n,eng?2:4))-1],weit=wahl?1.35:1;z.E=F.map(([a,r],k)=>{const p=ausweichen(platz(m,w0+a,r*weit));return{x:p[0],y:p[1],t:p[2],k,art:Figuren.HEER[l.n][k],leise:!wahl,s:z.g*(1+.13*p[2])*(k?wahl?.92:.8:eng?1.05:1.2)}}).sort((a,b)=>a.t-b.t)}
  else z.S=Array.from({length:7},(_,k)=>{const p=platz(m,w0+(k-3)*.36,.5);return[p[0],p[1]]});
  bestand.push(z)}
 bestand.sort((a,b)=>a.o.p[2]-b.o.p[2])}

/* ==================== Drawing ==================== */
const weg=(g,L,zuG=true)=>{g.beginPath();for(let i=0;i<L.length;i+=2)i?g.lineTo(L[i],L[i+1]):g.moveTo(L[0],L[1]);if(zuG)g.closePath()};
/* A dark square of the board lifts the piece off the terrain, whatever color lies behind it */
function figur(g,e,F){const q=e.s,b=q*(.45+Figuren.ART[e.art].b);g.globalAlpha=e.leise?.6:.85;g.fillStyle=F.dunkel;weg(g,[e.x-b,e.y-q*.1,e.x,e.y-q*.1-b*.36,e.x+b,e.y-q*.1,e.x,e.y-q*.1+b*.36]);g.fill();if(!e.leise){g.globalAlpha=.55;g.strokeStyle=F.rot;g.lineWidth=.8;g.stroke()}g.globalAlpha=1;Figuren.male(g,e.art,e.x,e.y,q,F,e.leise?.72:1)}
/* Standing shield of a held peak: plates in a row, k moves a light along them */
function schild(g,z,F,k){const L=z.S;g.lineCap='round';for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,d]=L[i],h=z.g*.55,l=k===null?0:Math.max(0,1-Math.abs(i-.5-k*(L.length+2)+1)*.8);g.strokeStyle=l>.25?F.hell:F.frei;g.globalAlpha=.42+.5*l;g.lineWidth=1.1+l;g.beginPath();g.moveTo(a+(c-a)*.12,b+(d-b)*.12-h);g.lineTo(a+(c-a)*.88,b+(d-b)*.88-h);g.stroke();g.globalAlpha*=.5;g.lineWidth=1;g.beginPath();g.moveTo(a+(c-a)*.2,b+(d-b)*.2-h*.2);g.lineTo(a+(c-a)*.8,b+(d-b)*.8-h*.2);g.stroke()}g.globalAlpha=1;g.lineCap='butt'}
/* Shield that catches a shot: part of a honeycomb dome around the point of impact */
function abwehr(g,x,y,w,r,k,F){const a=1-k;g.strokeStyle=F.frei;g.lineWidth=2;g.globalAlpha=a;g.beginPath();g.ellipse(x,y,r*(1+.25*k),r*.8*(1+.25*k),0,w-.95,w+.95);g.stroke();g.strokeStyle=F.hell;g.lineWidth=1;
 for(let i=-2;i<=2;i++){const q=w+i*.36,R=r*(1+.3*k),X=x+R*C(q),Y=y+R*.8*S(q);g.globalAlpha=a*(1-Math.abs(i)*.25);g.beginPath();for(let j=0;j<=6;j++){const v=TAU*j/6+w;g.lineTo(X+4.2*C(v),Y+4.2*S(v))}g.stroke()}g.globalAlpha=1}
/* Explosion: flash, ring, splinters that fall. k 0 to 1, r radius, fixed splinters per seed */
function knall(g,x,y,r,k,saat,F,clr=F.rot){const a=1-k,e=1-(1-k)*(1-k);g.globalAlpha=a;g.fillStyle=k<.35?F.hell:F.gold;g.beginPath();g.arc(x,y,r*.42*(1-k*.7),0,TAU);g.fill();
 g.strokeStyle=clr;g.lineWidth=2.4*a+.4;g.globalAlpha=a;g.beginPath();g.ellipse(x,y,r*e,r*e*.62,0,0,TAU);g.stroke();
 for(let i=0;i<11;i++){const w=TAU*M.halton(i+1+saat%23,2),v=.55+.75*M.halton(i+1+saat%23,3),X=x+r*v*e*C(w),Y=y+r*v*e*S(w)*.8+r*.75*k*k,l=r*.2*a;g.strokeStyle=i%3?clr:F.gold;g.lineWidth=i%3?1.4:2;g.globalAlpha=a;g.beginPath();g.moveTo(X,Y);g.lineTo(X-l*C(w),Y-l*S(w));g.stroke()}g.globalAlpha=1}
/* A shot on its way: head and tail. art  the piece that fires: bishop, rook and queen straight along their line, the knight jumps, a stronger piece fires thicker */
const BOGEN=[.2,.55,0,0,0,.2];
function schuss(g,a,b,k,clr,kopf,art=0,fein=1){const hoch=Math.min(art===1?44:26,Math.abs(b[0]-a[0])*BOGEN[art]),dick=(2.2+.3*art)*fein;const f=q=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q-Math.sin(Math.PI*q)*hoch];g.strokeStyle=clr;g.lineCap='round';for(let i=0;i<5;i++){const q=k-i*.05;if(q<.05)break;const p=f(q),v=f(q-.05);g.globalAlpha=1-i*.19;g.lineWidth=dick*(1-i*.15);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(v[0],v[1]);g.stroke()}const p=f(k);g.globalAlpha=1;g.fillStyle=kopf;g.beginPath();g.arc(p[0],p[1],(1.6+.2*art)*fein,0,TAU);g.fill();g.lineCap='butt'}

/* ==================== The fight ====================
   Each peak has its own beat. Only one salvo runs per beat, so the field stays readable. A tapped peak is attacked at once. */
const FLUG=.62,TREFF=.75;let salve=null,ende=[];
const los=e=>[e.x,e.y-e.s*Figuren.ART[e.art].h*.72];
function feuer(g,z,t,F){const{l,E,o,key}=z,n=E.length,T=z.o.selected?4.2:6+key%4,b=(t+key*.83)/T,runde=Math.floor(b),sek=(b-runde)*T,jetzt=salve&&salve.k===o.i+'.'+o.j&&t-salve.t<3.2?t-salve.t:null,s=jetzt??sek,alle=jetzt!==null,schuesse=alle?n:Math.min(n,1+(n>3)),r=z.g*2.3;
 const ziel=[o.p[0],o.p[1]+(o.p[1]-o.pin[1])*.1-2];
 for(let i=0;i<schuesse;i++){const e=E[(alle?i:runde*3+i*2)%n],s0=s-.1-i*(alle?.17:.5);if(s0<0||s0>FLUG+TREFF)continue;const h=M.hash(key+'x'+(alle?salve.n:runde)+'y'+i),haelt=(h%1000)/1000>l.p,a=los(e),w=Math.atan2(a[1]-ziel[1],a[0]-ziel[0]),tr=[ziel[0]+(haelt?r*C(w):0),ziel[1]+(haelt?r*.8*S(w):0)];
  if(s0<.12){g.globalAlpha=1;g.fillStyle=F.gold;g.beginPath();g.arc(a[0],a[1],z.g*.5*(1-s0/.12)+.8,0,TAU);g.fill()}
  if(s0<FLUG)schuss(g,a,tr,s0/FLUG,F.rot,F.gold,e.art,e.leise?.6:1);else haelt?abwehr(g,ziel[0],ziel[1],w,r,(s0-FLUG)/TREFF,F):knall(g,ziel[0]+(h%9-4)*z.g*.22,ziel[1]+(h%5-2)*z.g*.22,z.g*(2+.3*e.art),(s0-FLUG)/TREFF,h,F)}
 /* Counterfire from the mast, in the color of the area */
 if(l.aktiv){const s1=s-(alle?1.5:2.6),e=E[(runde+(alle?salve.n:0))%n];if(s1>=0&&s1<=FLUG+TREFF){const b=los(e);if(s1<FLUG)schuss(g,o.pin,b,s1/FLUG,F.frei,F.hell,0,e.leise?.6:1);else knall(g,b[0],b[1],z.g*2.4,(s1-FLUG)/TREFF,key,F,F.frei)}}}
let nr=0;
function pruefeWahl(t){const k=I.spalte>=0&&I.reihe>=0?I.reihe+'.'+I.spalte:'';if(k!==pruefe.k){pruefe.k=k;if(k){salve={k,t,n:++nr};schnell(3400)}}}const pruefe={k:''};
/* While something answers a tap, frames come a little faster than the calm beat of the map */
let bisZeit=0,uhr=null;function schnell(ms){if(!bewegt()||P.opt('feinde.feuer')!=='an')return;bisZeit=performance.now()+ms;if(uhr)return;const f=()=>{uhr=null;if(P.S.v!=='schlachtfeld'||performance.now()>bisZeit)return;Karte.male();uhr=Look.spaeter(f,40)};uhr=Look.spaeter(f,0)}

/* The percentage next to the foot. Not more than fit without covering each other. */
let schilder=[];
function tafeln(g,F){const hand=Karte.k.B.hand,{W,H}=Karte.mass,da=[];schilder=[];const px=hand?10.5:11;g.font='600 '+px+'px "JetBrains Mono",Zeichen,monospace';g.textAlign='left';g.textBaseline='middle';
 for(const z of bestand.filter(z=>z.l.n).sort((a,b)=>Number(b.o.selected)-Number(a.o.selected)||b.l.p-a.l.p||a.key-b.key)){if(da.length>=(hand?3:W<860?4:6))break;
  const t=z.l.ueber?'missed':P.mod.vorhersage.fP(z.l.p),b=g.measureText(t).width+17,y=Math.max(...z.E.map(e=>e.y))+13,x=M.clamp(z.o.p[0],b/2+2,W-b/2-2);if(y>(hand?(Karte.handy?.boden||H)+4:H-22)||da.some(q=>Math.abs(q[0]-x)<(q[2]+b)/2+3&&Math.abs(q[1]-y)<17)||I.orte.some(o=>o!==z.o&&Math.abs(o.pin[0]-x)<b/2+8&&Math.abs(o.pin[1]-y)<15)||texte.some(q=>Math.abs(q.p[0]-x)<(q.rect[0]+b)/2+2&&Math.abs(q.p[1]-y)<q.rect[1]/2+9))continue;
  da.push([x,y,b]);const l=x-b/2;g.globalAlpha=.9;g.fillStyle=F.dunkel;g.fillRect(l,y-8,b,16);g.globalAlpha=z.o.selected?1:.4;g.strokeStyle=F.rot;g.lineWidth=1;g.strokeRect(l+.5,y-7.5,b-1,15);g.globalAlpha=1;g.fillStyle=F.rot;weg(g,[l+4,y-3.5,l+12,y-3.5,l+8,y+4]);g.fill();g.fillStyle=F.hell;g.fillText(t,l+15,y+.5);schilder.push({x,y,b,i:z.o.i,j:z.o.j,t})}g.globalAlpha=1}

Karte.bild((g,mass,t)=>{if(!an())return;const F=Look.f,ruhig=!bewegt(),flink=Karte.k.B.hand&&!!Karte.handy?.fluss,feuerAn=!ruhig&&!flink&&P.opt('feinde.feuer')==='an';stelleAuf();if(!ruhig)pruefeWahl(t);
 g.save();
 for(const z of bestand){if(!z.l.n){const k=((t+z.key*.7)/(9+z.key%4))%1;schild(g,z,F,feuerAn&&k<.22?k/.22:null);continue}
  if(!feuerAn&&!flink){/* The line of fire says without motion who attacks whom */const a=los(z.E.find(e=>!e.k)),b=z.o.p;g.setLineDash([2,4]);g.strokeStyle=F.rot;g.globalAlpha=.8;g.lineWidth=1.2;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.setLineDash([]);g.globalAlpha=1}
  for(const e of z.E)figur(g,e,F)}
 if(feuerAn)for(const z of bestand)if(z.l.n)feuer(g,z,t,F);
 ende=ende.filter(e=>t-e.t<1.5&&t>=e.t);if(feuerAn)for(const e of ende)e.P.forEach(([u,v,h],i)=>{const k=(t-e.t-i*.09)/1;if(k<0||k>1)return;const p=I.project(u*I.N/e.N,v,h);knall(g,p[0],p[1]-8,(i?20:46)*(Karte.k.B.hand?.75:1),k,e.s+i,F,i?F.rot:F.gold)});
 if(!flink)tafeln(g,F);g.restore()});

/* A completed step blows up the enemies on its peak */
P.hook('saved','feinde',ops=>{if(P.S.v!=='schlachtfeld'||!bewegt())return;for(const[k,x]of ops){if(k.includes('/')||x?.st!=='fertig')continue;const z=bestand.find(z=>z.l.n&&z.o.cell.list.some(r=>r.x.id===k&&r.x.st!=='fertig'));if(!z)continue;const w=vorn();
  ende.push({t:performance.now()*.001,s:z.key,N:I.N,P:[[z.m.u,z.m.v,z.m.a*.9],...z.E.map((_,i)=>{const[a0,r]=FAECHER[z.E.length-1][i],a=w+a0;return[z.m.u+r*C(a),z.m.v+r*S(a),z.m.a*hoehe(r)]})]});schnell(1700);break}});

/* ==================== In words: panel on the computer, card on the phone ==================== */
const{h}=P,el=document.getElementById('threatZ');
Karte.tafeln.push(({liste,offen})=>{if(!el)return;const l=!an()||!offen?[]:liste.map(r=>V().schritt(r.x.id)).filter(s=>s&&s.p!==null).sort((a,b)=>b.p-a.p),s=l[0];el.hidden=!s;if(!s)return;
 const n=V().feinde(s.p),q=V().stufe(s.p,s.ueber),g=V().gruende(s),bed=l.filter(z=>V().feinde(z.p)).length;const f=Figuren.ART[Figuren.stufe(n)-1];el.className=q.id;
 P.set(el,h`<p class="tz-k">${V().marken(s.p,s.ueber)}<b>${q.name}</b>${s.ueber?'':h`<span>${V().fP(s.p)}</span>`}</p>${f?h`<p class="tz-l">Threat level ${Figuren.stufe(n)} of 6: ${f.name.toLowerCase()}</p>`:''}<p class="tz-s">${n?h`“${s.x.t}” ${s.ueber?'has passed its deadline':'will probably '+(s.p>=.5?'miss':'hold, but could miss')+' its deadline'}. ${g[s.ueber?1:0]?g.slice(s.ueber?1:0,s.ueber?3:2).map(z=>z.t).join('. ')+'.':''}${bed>1?` ${P.pl(bed-1,'more step','more steps')} here under attack.`:''}`:'No enemies here. All deadlines will probably hold.'}</p><button type="button" class="tz-b" data-act="fc.zeig" data-id="${s.x.id}">Why, and what helps</button>`)});
/* Symbol key: the six pieces with their threat level. The limits move with the setting “Enemies appear from”. */
const KENN=['a cube on a split plinth','the muzzle hangs far out, held by a strut','two blades, the slanted cut between them glows','stacked blocks with three towers','narrow waist, five blades as a crown','double tower with a cross of beams'];let regel=-1;
Karte.tafeln.push(()=>{const d=document.getElementById('figurenZ'),ab=V().ab();if(!d||regel===ab)return;regel=ab;P.set(d,h`${Figuren.ART.map((f,i)=>h`<li>${Figuren.svg(i,true)}<span><b>${i+1} ${f.name}</b> from ${Math.ceil((ab+(1-ab)*i/6.999)*100)}%. ${KENN[i][0].toUpperCase()+KENN[i].slice(1)}.</span></li>`)}`)});
/* For the list in the panel and the card on the phone */
Karte.risiko=x=>{if(!an())return null;const s=V().schritt(x.id);return s&&s.p!==null?{p:s.p,n:V().feinde(s.p),t:s.ueber?'missed':V().fP(s.p),ueber:s.ueber,grund:V().gruende(s)[s.ueber?1:0]?.t||''}:null};
Karte.feinde={get bestand(){return bestand},get schilder(){return schilder},lageVon,salve:(i,j)=>{salve={k:i+'.'+j,t:performance.now()*.001,n:++nr};schnell(3400)}};
}
