'use strict';
/* Linse „Ressourcen“: ein Fluss aus Stunden.
   Oben entspringt je Abschnitt ein Zufluss, so breit wie seine freien Stunden. Der Fluss läuft von links (heute) nach rechts (Ende des Zeitraums)
   und ist an jeder Stelle so breit wie die Stunden, die bis dahin übrig sind. Jeder See ist ein Ziel und trinkt dort, wo seine Fristen liegen.
   Die Verteilung rechnet Wasser.verteile: früheste Frist zuerst, danach so spät wie möglich. Zweite Flüssigkeit: Geld. Dritte: schon erfasste Zeit. */
const Wasser=(()=>{
const M=Mathe,{h,fN,fE,fD,fDk,pl,addD,diffD}=P,EPS=1e-6,{TAU,clamp,mix,weich}=M;
/* Nur für die Dauer der Sitzung: welche Flüssigkeit gerade fließt */
let art='stunden';

/* ==================== Rechnung ==================== */
/* Verteilt die Stunden der Tage kap[d] auf Aufgaben {h Stunden, t letzter Tag (unter 0: Termin vorbei), r erster Tag, rang bei gleicher Frist}.
   1. Vorbei: trinkt zuerst, ab heute, bis alles gedeckt ist.
   2. Vorwärts, immer die früheste Frist zuerst (EDF). Was bis zur Frist nicht hineinpasst, fehlt. Mit keiner Reihenfolge fehlt weniger.
   3. Rückwärts: Das Gedeckte rückt so spät wie möglich an seine Frist. So bleibt vorn stehen, was wirklich niemand braucht.
   4. Fehlendes wird nach der Frist aus dem nachgeholt, was noch übrig ist.
   Ergebnis je Aufgabe: puenktlich, fehlt, offen (nie gedeckt), fertig (Tag, an dem alles gedeckt ist, oder null); fluss: [Aufgabe, Tag, Stunden, 'v' vorbei | 'p' pünktlich | 's' zu spät]; frei: Rest je Tag. */
function verteile(L,kap){
 const n=L.length,H=kap.length,frei=Float64Array.from(kap,x=>x>0&&isFinite(x)?x:0),fluss=[],p=new Float64Array(n),fehlt=new Float64Array(n),offen=new Float64Array(n),fertig=Array(n).fill(null);
 const o=L.map((_,i)=>i).sort((a,b)=>L[a].t-L[b].t||(L[b].rang||0)-(L[a].rang||0)||a-b),vorbei=o.filter(i=>L[i].t<0),dran=o.filter(i=>L[i].t>=0);
 let d=0;for(const i of vorbei){let r=L[i].h;while(r>EPS&&d<H){const q=Math.min(r,frei[d]);if(q>EPS){frei[d]-=q;r-=q;fluss.push([i,d,q,'v']);fertig[i]=d}if(r>EPS)d++}if(r>EPS){offen[i]=r;fertig[i]=null}}
 const c=Float64Array.from(frei),rest=L.map(a=>a.h);let A=dran.slice();
 for(let d=0;d<H&&A.length;d++){let weg=false;for(const i of A){if(c[d]<=EPS)break;const a=L[i];if((a.r||0)>d||a.t<d)continue;const q=Math.min(rest[i],c[d]);if(q>EPS){c[d]-=q;rest[i]-=q;p[i]+=q}if(rest[i]<=EPS)weg=true}
  if(weg||L[A[0]].t<=d)A=A.filter(i=>rest[i]>EPS&&L[i].t>d)}
 const bis=new Map();for(const i of dran){const t=Math.min(L[i].t,H-1);if(p[i]>EPS)bis.has(t)?bis.get(t).push(i):bis.set(t,[i])}
 const braucht=Float64Array.from(p);let B=[];
 for(let d=H-1;d>=0;d--){if(bis.has(d)){B.push(...bis.get(d));B.sort((a,b)=>(L[b].r||0)-(L[a].r||0)||L[b].t-L[a].t||(L[a].rang||0)-(L[b].rang||0)||b-a)}
  if(!B.length||frei[d]<=EPS)continue;let weg=false;for(const i of B){if(frei[d]<=EPS)break;if((L[i].r||0)>d)continue;const q=Math.min(braucht[i],frei[d]);frei[d]-=q;braucht[i]-=q;fluss.push([i,d,q,'p']);if(fertig[i]===null||d>fertig[i])fertig[i]=d;if(braucht[i]<=EPS)weg=true}
  if(weg)B=B.filter(i=>braucht[i]>EPS)}
 for(const i of dran){let r=L[i].h-p[i];if(r<=EPS*10){p[i]=L[i].h;continue}fehlt[i]=r;fertig[i]=null;for(let d=Math.max(L[i].t+1,0);d<H&&r>EPS;d++){const q=Math.min(r,frei[d]);if(q>EPS){frei[d]-=q;r-=q;fluss.push([i,d,q,'s']);fertig[i]=d}}if(r>EPS){offen[i]=r;fertig[i]=null}}
 return{puenktlich:p,fehlt,offen,fertig,fluss,frei}}

const termin=s=>s.frist||s.plan,std=(n,g)=>fN(n,Math.abs(n)<20&&!g?1:0),stdH=n=>std(n)+'\u00a0h',vz=(n,f=std)=>(n>EPS?'+':n<-EPS?'−':'')+f(Math.abs(n));
/* Frei minus Bedarf im sichtbaren Zeitraum, ohne die Verteilung: billig genug für den Strukturpunkt */
const vorrat=K=>K.abschnitte.reduce((s,a)=>s+Math.max(0,a.stunden-a.gebucht),0)-K.offene.reduce((s,x)=>s+(x.rest>0&&K.in(termin(x))>=0?x.rest:0),0);
const beginn=s=>{const x=s.x;if(!x||x.st==='laeuft')return'';if(x.s)return x.s;for(const a of P.anc(x))if(a.s)return a.s;return''};

function rahmen(K,a){
 const vergangen=K.bis<K.heute,rueck=a==='erfasst',bis=rueck?(vergangen?K.bis:K.heute):K.bis,von=rueck?addD(bis,1-K.span):K.von,N=K.N,tage=K.tage;
 return{art:a,vergangen,von,bis,N,tage,span:K.span,ab:Array.from({length:N},(_,j)=>({j,a:addD(von,j*tage),b:addD(von,(j+1)*tage-1)})),S:new Float64Array(N),D:new Float64Array(N),rest:new Float64Array(N),fehltJ:new Float64Array(N),W:new Float64Array(K.span+1),
  seen:[],von_:new Map(),schritte:[],nebel:[],ohne:[],fluss:[],in(d){if(!d)return -1;const j=Math.floor(diffD(von,d)/tage);return j<0||j>=N?-1:j}}}
const see=(R,s)=>{const id=s.ziel||s.id;let z=R.von_.get(id);if(!z){const x=P.it(id);R.von_.set(id,z={id,i:s.i,titel:x?x.t:s.titel,l:[],nebel:[],bedarf:0,weg:0,fehlt:0,leer:0,vorbei:0,kosten:0,zapf:new Map()});R.seen.push(z)}return z};
const zapfe=(z,j,tag,n,fehlt=0)=>{let q=z.zapf.get(j);if(!q)z.zapf.set(j,q={j,h:0,fehlt:0,t:0});q.t=(q.t*(q.h+q.fehlt)+tag*(n+fehlt))/Math.max(EPS,q.h+q.fehlt+n+fehlt);q.h+=n;q.fehlt+=fehlt};

function rechneStunden(K){
 const R=rahmen(K,'stunden'),T=K.heute,dv=diffD(T,K.von),L=[];
 for(const s of K.offene){const t=termin(s),j=K.in(t);
  if(s.kosten&&j>=0)R.kosten=(R.kosten||0)+s.kosten;
  if(!t){R.ohne.push(s);continue}
  if(s.rest<=EPS){if(j>=0){R.nebel.push(s);see(R,s).nebel.push(s)}continue}
  const tt=diffD(T,t),b=beginn(s),r=b?Math.max(0,diffD(T,b)):0;L.push({s,h:s.rest,t:tt,r:r>tt?0:r,rang:(s.muss?1e3:0)+(P.s.wert(s.x)||0),j})}
 const H=clamp(Math.max(dv+K.span,...L.map(a=>a.t+1))+420,1,5200),kap=new Float64Array(H);for(let d=0,t=T;d<H;d++,t=addD(t,1))kap[d]=clamp(K.stundenAm(t)||0,0,24);
 /* Heute schon Gebuchtes ist geflossen. Mehr als heute frei war, geht vom Rest des ersten Abschnitts ab, wie auf der Karte. */
 let weg=dv===0?K.abschnitte[0].gebucht:(P.s.minuten(null,T,T)||0)/60;for(let d=0;d<(dv===0?K.tage:1)&&weg>0;d++){const q=Math.min(weg,kap[d]);kap[d]-=q;weg-=q}
 const V=verteile(L,kap),sec=d=>{const k=d-dv;return k<0?-1:k>=K.span?K.N:Math.floor(k/K.tage)};
 for(let d=Math.max(0,dv);d<dv+K.span&&d<H;d++){const j=sec(d);if(j<0||j>=K.N)continue;R.S[j]+=kap[d];R.rest[j]+=V.frei[d]}
 /* Pegel: alles Freie bis zum Tag minus alles, was bis dahin fällig ist. Unter null heißt Rückstand. */
 const faellig=new Float64Array(H+1);let w=0;for(const a of L){if(a.t<0)w-=a.h;else if(a.t<H)faellig[a.t]+=a.h}
 for(let d=0;d<Math.max(0,dv);d++)w+=kap[d]-faellig[d];R.vorher=dv>0?w:0;R.W[0]=w;R.eng=null;
 for(let k=0;k<K.span;k++){const d=dv+k;if(d>=0&&d<H){w+=kap[d]-faellig[d];if(faellig[d]>EPS&&(!R.eng||w<R.eng.w-EPS))R.eng={w,d:addD(T,d),k}}R.W[k+1]=w}
 const F=new Map();for(const[i,d,q,a]of V.fluss){const j=sec(d),z=F.get(i)||F.set(i,new Map()).get(i),o=z.get(j)||{h:0,a,t:0};o.t=(o.t*o.h+(d-dv)*q)/(o.h+q);o.h+=q;o.a=a;z.set(j,o)}
 R.vorab=0;R.erst=null;R.fehlt=0;R.vorbei=0;R.vorbeiN=0;R.davor=0;
 L.forEach((a,i)=>{const s=a.s,f=F.get(i)||new Map(),z=a.j>=0?see(R,s):null,e={s,id:s.id,i:s.i,see:z,j:a.j,t:a.t,h:a.h,fehlt:V.fehlt[i],offen:V.offen[i],vorbei:a.t<0,r:a.r,fertig:V.fertig[i]===null?'':addD(T,V.fertig[i]),aus:[...f].filter(([j])=>j>=0&&j<K.N).map(([j,o])=>({j,h:o.h,a:o.a,t:o.t})).sort((p,q)=>p.j-q.j)};
  if(a.j<0){for(const q of e.aus){R.vorab+=q.h;R.fluss.push({e,...q,k:K.N})}if(e.fehlt>EPS&&a.t<dv)R.davor+=e.fehlt;return}
  R.schritte.push(e);z.l.push(e);z.bedarf+=a.h;z.weg+=s.min/60;R.D[a.j]+=a.h;R.fehltJ[a.j]+=e.fehlt;R.fehlt+=e.fehlt;z.fehlt+=e.fehlt;if(e.vorbei){R.vorbei+=a.h;R.vorbeiN++;z.vorbei+=a.h}
  if(e.fehlt>EPS&&(!R.erst||a.t<R.erst.t))R.erst=e;
  /* Vorbei: gezapft wird am Tag, an dem das Nachholen wirklich dran ist. Was im Zeitraum nicht mehr drankommt, bleibt leer. */
  if(e.vorbei){for(const q of e.aus){zapfe(z,q.j,q.t+.5,q.h);R.fluss.push({e,...q,k:q.j})}e.leer=Math.max(0,a.h-e.aus.reduce((s,q)=>s+q.h,0));if(e.leer>EPS){z.leer+=e.leer;zapfe(z,0,0,0,e.leer)}else e.leer=0}
  else{zapfe(z,a.j,Math.max(0,a.t-dv)+.5,a.h-e.fehlt,e.fehlt);for(const q of e.aus)R.fluss.push({e,...q,k:a.j})}});
 /* Würde es ohne das Überfällige reichen? */
 R.ohneVorbei=R.fehlt>EPS&&R.vorbei>EPS&&(()=>{const l=L.filter(a=>a.t>=0),v=verteile(l,kap);return!l.some((a,i)=>a.j>=0&&v.fehlt[i]>EPS)})();
 /* Fluss noch breit, aber der Schritt verdurstet: Sein Beginn liegt so spät, dass das Wasser schon vorbei ist. Wie viel fehlte ohne die Beginntage? */
 R.fenster=!!R.erst&&R.W[clamp(R.erst.t-dv+1,0,K.span)]>=-EPS;R.fehltFrei=R.fehlt>EPS&&L.some(a=>a.r>0)?(l=>{const v=verteile(l,kap);return l.reduce((s,a,i)=>s+(a.j>=0?v.fehlt[i]:0),0)})(L.map(a=>({...a,r:0}))):R.fehlt;
 R.frei=R.S.reduce((a,b)=>a+b,0);R.bedarf=R.D.reduce((a,b)=>a+b,0);R.saldo=R.frei-R.bedarf;R.ende=R.W[K.span];R.kosten=R.kosten||0;return R}

/* Geld: im Blick nach vorn die offenen Kosten nach Termin, im Blick zurück die Kosten erledigter Schritte */
function rechneGeld(K){
 const R=rahmen(K,'geld'),je=new Float64Array(K.span+1);
 for(const s of R.vergangen?K.fertige:K.offene){if(!s.kosten)continue;const t=R.vergangen?s.erledigt:termin(s),j=R.vergangen?R.in(t):K.in(t);if(!t){R.ohne.push(s);continue}if(j<0)continue;const k=clamp(diffD(R.von,t),0,K.span-1),z=see(R,s),e={s,id:s.id,i:s.i,see:z,j,t:diffD(K.heute,t),h:s.kosten,fehlt:0,vorbei:!R.vergangen&&s.ueber,aus:[{j,h:s.kosten,a:'p'}]};
  R.schritte.push(e);z.l.push(e);z.bedarf+=s.kosten;R.S[j]+=s.kosten;R.D[j]+=s.kosten;je[k]+=s.kosten;zapfe(z,j,k,s.kosten);R.fluss.push({e,...e.aus[0],k:j})}
 let w=0;for(let k=0;k<K.span;k++)R.W[k+1]=w+=je[k];R.frei=R.bedarf=R.ende=R.saldo=w;R.fehlt=R.vorbei=R.vorab=0;return R}

/* Erfasst: die gebuchte Zeit eines vergangenen Zeitraums, gegenübergestellt mit den Stunden, die vorgesehen waren */
function rechneErfasst(K){
 const R=rahmen(K,'erfasst'),min=P.s.minuten;let w=0;for(let k=0,t=R.von;k<K.span;k++,t=addD(t,1)){const j=Math.floor(k/K.tage),q=(min(null,t,t)||0)/60;R.S[j]+=q;R.rest[j]+=K.stundenAm(t)||0;R.W[k+1]=w+=q}
 for(const s of K.alle){if(!s.min||!((min(s.id,R.von,R.bis)||0)>0))continue;const z=see(R,s),e={s,id:s.id,i:s.i,see:z,j:0,t:s.fertig&&s.erledigt?diffD(K.heute,s.erledigt):0,h:0,fehlt:0,aus:[]};let g=-1;
  for(const a of R.ab){const q=(min(s.id,a.a,a.b)||0)/60;if(q<=0)continue;e.h+=q;e.aus.push({j:a.j,h:q,a:'p'});if(q>g){g=q;e.j=a.j}R.D[a.j]+=q;zapfe(z,a.j,(a.j+.5)*K.tage,q);R.fluss.push({e,j:a.j,h:q,a:'p',k:a.j})}
  R.schritte.push(e);z.l.push(e);z.bedarf+=e.h}
 R.frei=R.bedarf=R.ende=R.saldo=w;R.soll=R.rest.reduce((a,b)=>a+b,0);R.fehlt=R.vorbei=R.vorab=0;return R}

function rechne(K){const vergangen=K.bis<K.heute,a=art==='geld'?'geld':art==='erfasst'||vergangen?'erfasst':'stunden',R=(a==='geld'?rechneGeld:a==='erfasst'?rechneErfasst:rechneStunden)(K);
 R.punkte=[];R.seen.sort((p,q)=>q.bedarf-p.bedarf||q.nebel.length-p.nebel.length||p.titel.localeCompare(q.titel));R.zeitraum=[R.von,R.bis];return R}
return{verteile,vorrat,rechne,termin,std,stdH,vz,EPS,get art(){return art},set art(v){art=v}}})();
/*@@bild@@*/
{
const M=Mathe,W=Wasser,{h,fN,fE,fD,fDk,pl}=P,{TAU,clamp,mix,weich}=M,EPS=W.EPS,{std,stdH,vz}=W;
const SCHRIFT='"JetBrains Mono",Zeichen,monospace';
const mengen=R=>R.art==='geld'?{f:n=>fE(n),k:n=>fN(n,0),e:'€'}:{f:stdH,k:std,e:'h'};
const kurz=(t,n)=>{if(t.length<=n)return t;const s=t.slice(0,n-1),i=s.lastIndexOf(' ');return(i>n*.55?s.slice(0,i):s).replace(/[\s,:;(–-]+$/,'')+'…'};
/* Füllhöhe eines Kreises, sodass der Flächenanteil stimmt: 0 leer, 1 voll. Ergebnis −1 (Boden) bis 1 (Rand oben) */
const pegel=p=>{if(p<=0)return-1;if(p>=1)return 1;let a=-1,b=1;for(let i=0;i<22;i++){const m=(a+b)/2,q=1-(Math.acos(m)-m*Math.sqrt(1-m*m))/Math.PI;q<p?a=m:b=m}return(a+b)/2};
const flaeche=(B,f)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(B.w*B.D));c.height=Math.max(1,Math.round(B.h*B.D));const g=c.getContext('2d');g.scale(B.D,B.D);g.lineCap=g.lineJoin='round';f(g);return c};
const zug=(g,p)=>{g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])};

/* ==================== Lage ==================== */
function lage(R,B,K){
 const mob=B.mobil,eng=B.w<700,m=mengen(R),G={mob,eng,w:B.w,h:B.h,m};
 G.x0=mob?14:eng?54:66;G.x1=B.w-(mob?86:eng?112:158);G.sp=(G.x1-G.x0)/R.N;G.zeile=mob?{dat:14,rest:28,q:42}:{dat:R.art==='geld'?46:R.art==='erfasst'?33:20,frei:36,bedarf:51,rest:66,q:84};
 G.X=j=>G.x0+(j+.5)*G.sp;G.tag=k=>G.x0+clamp(k/R.span)*(G.x1-G.x0);
 const wm=Math.max(...R.W.map(Math.abs)),F=R.art==='stunden'?Math.max(R.frei,R.bedarf):R.frei,Smax=Math.max(EPS,...R.S);
 G.breit=(mob?54:eng?92:clamp(B.h*.17,90,150));G.px=Math.min(G.breit/Math.max(wm,F*.3,EPS),G.sp*(mob?1.6:1.15)/Smax);
 /* Flussmitte: fällt nach rechts ab und schwingt wie ein Mäander (Sinuskurve der Richtung). Halbe Breite aus dem Pegel des Tages, leicht geglättet. */
 const n=Math.ceil(B.w)+2,c=G.c=new Float32Array(n),b=G.b=new Float32Array(n),yA=G.zeile.q+B.h*(mob?.135:.125),yB=yA+B.h*(mob?.1:.13),amp=mob?7:eng?13:21,xs=G.xs=R.vorher>EPS?0:G.x0-2;
 const roh=x=>{const k=clamp((x-G.x0)/(G.x1-G.x0))*R.span,i=Math.min(R.span-1,Math.floor(k));return mix(R.W[i],R.W[i+1],k-i)},gl=mob?3:6;
 for(let x=0;x<n;x++){const u=clamp((x-G.x0)/(G.x1-G.x0));c[x]=mix(yA,yB,weich(u))+amp*Math.sin(TAU*1.35*u+.4)*Math.sin(Math.PI*clamp(u*1.05));let s=0,q=0;for(let d=-gl;d<=gl;d+=2){const w=1-Math.abs(d)/(gl+1);s+=w*roh(x+d);q+=w}const v=s/q;b[x]=x<xs?0:Math.sign(v)*Math.max(Math.abs(v)>EPS?.8:0,Math.abs(v)*G.px/2)}
 /* Mündung: Speicher am Ende des Zeitraums */
 const rr=mob?33:eng?44:60;G.res={x:B.w-rr-(mob?6:eng?10:18),y:c[Math.floor(G.x1)]+(mob?0:4),r:rr};G.xe=G.res.x;
 for(let x=Math.floor(G.x1);x<n;x++){const u=clamp((x-G.x1)/Math.max(1,G.res.x-G.x1));c[x]=mix(c[Math.floor(G.x1)-1],G.res.y,weich(u));b[x]=b[Math.floor(G.x1)-1]*(1-.25*u)}
 G.mitte=x=>c[clamp(Math.round(x),0,n-1)];G.halb=x=>b[clamp(Math.round(x),0,n-1)];G.ufer=x=>G.mitte(x)+Math.abs(G.halb(x));
 return G}

/* Seen: Fläche nach Bedarf, waagerecht am Schwerpunkt der Fristen, Kreise ohne Überschneidung (Entspannung) */
function seenLegen(R,G,B){
 const S=R.seen,mob=G.mob,oben=G.mitte((G.x0+G.x1)/2),platz=B.w*(B.h-oben-50),ges=S.reduce((a,s)=>a+s.bedarf,0)||1;let kap=mob?.29:.2;
 for(const s of S){let q=0,x=0;for(const z of s.zapf.values()){const g=z.h+z.fehlt;x+=G.tag(z.t)*g;q+=g}if(!q&&s.nebel.length){for(const n of s.nebel){x+=G.tag(clamp(P.diffD(R.von,W.termin(n)),0,R.span));q++}}s.zt=q?x/q:G.x0;s.n=s.l.length+s.nebel.length}
 /* Reihenfolge von links nach rechts = Reihenfolge der mittleren Frist. Der Abstand dazwischen ist halb Zeit, halb gleichmäßig, damit alles Platz hat. */
 S.slice().sort((a,b)=>a.zt-b.zt).forEach((s,i)=>{s.zx=mix(s.zt,mix(mob?30:62,B.w-(mob?34:84),S.length>1?i/(S.length-1):.4),mob?.6:.5)});
 for(let v=0;v<6;v++){
  for(const s of S){const mind=mob?7+2*Math.sqrt(s.n):10+4*Math.sqrt(s.n);s.r=Math.max(mind*(1-v*.07),Math.sqrt(platz*kap*s.bedarf/ges/Math.PI));s.r=Math.min(s.r,(B.h-oben)*.27)}
  const pad=mob?7:15,schild=mob?12:30,r=M.rng(31);
  S.slice().sort((a,b)=>a.zx-b.zx).forEach((s,i)=>{s.x=clamp(s.zx+(r()-.5)*30,s.r+6,B.w-s.r-6);s.y=mix(G.ufer(s.x)+s.r+40,B.h-s.r-20,[.12,.62,.35,.88][i%4])});
  let rest=0;for(let z=0;z<420;z++){rest=0;const k=1-z/420;
   for(const s of S){s.x+=(s.zx-s.x)*.035*k;s.y-=.35*k}
   for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const a=S[i],b=S[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,nah=a.r+b.r+pad+schild*Math.abs(dy)/d,u=nah-d;if(u<=0)continue;rest=Math.max(rest,a.r+b.r+4-d);const ma=b.r*b.r/(a.r*a.r+b.r*b.r);a.x-=dx/d*u*ma;a.y-=dy/d*u*ma;b.x+=dx/d*u*(1-ma);b.y+=dy/d*u*(1-ma)}
   for(const s of S){const dx=s.x-G.res.x,dy=s.y-G.res.y,d=Math.hypot(dx,dy)||1,u=s.r+G.res.r+30-d;if(u>0){s.x+=dx/d*u;s.y+=dy/d*u}
    s.x=clamp(s.x,s.r+(mob?7:24),B.w-s.r-(mob?7:14));const o=Math.max(G.ufer(s.x),G.ufer(clamp(s.x-s.r*.6,0,B.w)),G.ufer(clamp(s.x+s.r*.6,0,B.w)))+s.r+(mob?16:34);if(s.y<o)s.y=o;s.y=Math.min(s.y,B.h-s.r-(mob?14:28))}}
  if(rest<1)break;kap*=.84}
 for(const s of S){const q=s.nebel.length/Math.max(1,s.n),a=.05+.16*q,sa=M.hash(s.id)%997;s.form=[];for(let i=0;i<72;i++){const w=TAU*i/72,rr=s.r*(1+a*M.fbm(Math.cos(w)*1.5+sa,Math.sin(w)*1.5+sa*.7,q>.3?5:3,q>.3?.35:.8)*1.6);s.form.push([s.x+rr*Math.cos(w),s.y+rr*Math.sin(w)])}
  const g=s.weg+s.bedarf;s.voll=g>EPS?1-(s.fehlt+s.leer)/g:0;s.spur=g>EPS?s.weg/g:0;s.yv=s.y-s.r*pegel(s.voll);s.yw=s.y-s.r*pegel(s.spur)}}

/* Stromlinien: jede steht für gleich viele Stunden. Das Feld ist die Potentialströmung aus Zapfstellen (Quellen) und See (Senke), dazu ein schwacher divergenzfreier Wirbelanteil.
   Vor anderen Seen verliert es den Anteil, der hineinführt: Das Wasser fließt darum herum. */
function feld(R,G,s,extra){
 const Q=[];let q=0;for(const z of s.zapf.values()){const x=G.tag(z.t),n=z.h+z.fehlt;Q.push({x,y:G.mitte(x)-6,q:n});q+=n}if(extra)Q.push(extra);Q.push({x:s.x,y:s.y,q:-(q+(extra?extra.q:0))*1.7||-1});
 const H=R.seen.filter(o=>o!==s).map(o=>[o.x,o.y,o.r+4,G.mob?12:24]);H.push([G.res.x,G.res.y,G.res.r+6,20]);const sa=M.hash(s.id)%89,e=.6,k=G.mob?1/34:1/52;
 return(x,y)=>{let[u,v]=M.stroemung(Q,x,y,90),l=Math.hypot(u,v)||1e-9;u/=l;v/=l;const n0=M.rauschen(x*k+sa,y*k);u+=.55*(M.rauschen(x*k+sa,y*k+e*k*9)-n0)/(e*k*9)*.55;v-=.55*(M.rauschen(x*k+sa+e*k*9,y*k)-n0)/(e*k*9)*.55;
  for(const[a,b,r,p]of H){const dx=x-a,dy=y-b,d=Math.hypot(dx,dy);if(d>r+p||d<1)continue;const w=weich((r+p-d)/p),nx=dx/d,ny=dy/d,i=u*nx+v*ny;if(i<0){u-=nx*i*w;v-=ny*i*w}u+=nx*w*.5;v+=ny*w*.5;if(Math.abs(u)+Math.abs(v)<.15){u+=-ny*.5;v+=nx*.5}}
  const f=G.ufer(x)+3;if(y<f&&v<.25)v=.25+(f-y)*.1;return[u,v]}}
function spur(G,s,f,x,y){const p=[x,y],st=G.mob?4:5;for(let i=0;i<260;i++){const d=Math.hypot(x-s.x,y-s.y);if(d<s.r*.97)return p;if(d<s.r*1.25){x+=(s.x-x)/d*st;y+=(s.y-y)/d*st}else{[x,y]=M.rk4(f,x,y,st);x=clamp(x,3,G.w-3);y=clamp(y,3,G.h-3)}p.push(x,y)}
 const n=18,a=x,b=y;for(let i=1;i<=n;i++)p.push(mix(a,s.x,i/n*.96),mix(b,s.y,i/n*.96));return p}
function netz(R,G){
 const ges=R.seen.reduce((a,s)=>a+s.bedarf,0),max=Math.min(G.mob?64:150,26+R.seen.length*(G.mob?5:11)),jeH=G.jeH=Math.max(ges/max,2.3/G.px*.8,EPS),L=[];
 for(const s of R.seen){if(!(s.bedarf>EPS))continue;const f=s.feld=feld(R,G,s);let ue=.5,ut=.35,n=0;const Z=[...s.zapf.values()].sort((a,b)=>a.t-b.t);
  Z.forEach((z,zi)=>{const x=G.tag(z.t);for(const[menge,tr]of[[z.h,false],[z.fehlt,true]]){let k;if(tr){ut+=menge/jeH;k=Math.floor(ut);ut-=k;if(!k&&menge>EPS&&!L.some(l=>l.s===s&&l.tr))k=1}else{ue+=menge/jeH;k=Math.floor(ue);ue-=k;if(!k&&zi===Z.length-1&&!n&&menge>EPS)k=1}
   for(let i=0;i<k;i++){const o=(i-(k-1)/2)*(G.mob?2:2.6)+(tr?4:0),xx=clamp(x+o,2,G.w-2);L.push({s,z,tr,p:spur(G,s,f,xx,G.ufer(xx)+1),v:.8+.4*((n*.618)%1),ph:(n*.381966)%1});n++}}})}
 return L}

/* ==================== Vorgezeichnetes ==================== */
/* Gelände: Höhenlinien eines fraktalen Reliefs, das zum Fluss und zu den Seen hin abfällt. Ruhiger Grund, ohne Aussage. */
function gelaende(R,G,B,f){return flaeche(B,g=>{const nx=Math.round(B.w/8)+1,ny=Math.round(B.h/8)+1,F=new Float32Array(nx*ny),rand={x0:0,y0:0,x1:B.w,y1:B.h},yo=G.zeile.q+6;
 for(let j=0;j<ny;j++){const y=j*B.h/(ny-1);for(let i=0;i<nx;i++){const x=i*B.w/(nx-1);let d=Math.max(0,Math.abs(y-G.mitte(x))-Math.abs(G.halb(x)));for(const s of R.seen)d=Math.min(d,Math.max(0,Math.hypot(x-s.x,y-s.y)-s.r));d=Math.min(d,Math.max(0,Math.hypot(x-G.res.x,y-G.res.y)-G.res.r));F[j*nx+i]=1-Math.exp(-d/60)+.55*M.fbm(x/150+3,y/150+9,4,.75)}}
 g.beginPath();g.rect(0,yo,B.w,B.h-yo);g.clip();g.lineCap='butt';for(let k=0;k<11;k++){g.strokeStyle=f.kante;g.globalAlpha=(k%4===0?.85:.6)*(G.mob?.8:1);g.lineWidth=k%4===0?.9:.8;g.setLineDash(k%4===0?[]:[1.2,2.6]);g.beginPath();for(const[a,b,c,d]of M.isolinien(F,nx,ny,rand,.12+k*.1)){g.moveTo(a,b);g.lineTo(c,d)}g.stroke()}})}
/* Zusammenhängende Strecken des Flusses mit gleichem Vorzeichen: [von, bis, nass] */
function strecken(G){const r=[];let a=Math.floor(G.xs),v=0;for(let x=a;x<=G.xe;x++){const s=Math.sign(G.b[x]);if(s!==v||x===Math.floor(G.xe)){if(v&&x-a>1)r.push([a,x,v>0]);a=Math.max(0,x-1);v=s}}return r}
const bett=(g,G,a,b,k=1,plus=0)=>{g.beginPath();for(let x=a;x<=b;x+=2)g.lineTo(x,G.c[x]-Math.abs(G.b[x])*k-plus);for(let x=b;x>=a;x-=2)g.lineTo(x,G.c[x]+Math.abs(G.b[x])*k+plus);g.closePath()};
/* Trockenriss: Kanten einer Voronoi-Zerlegung, als gebrochene Linien */
function risse(g,x0,y0,x1,y1,ab,farbe,saat){const r=M.rng(saat),P0=[],nx=Math.max(1,Math.round((x1-x0)/ab)),ny=Math.max(1,Math.round((y1-y0)/ab));if(nx*ny>330)return risse(g,x0,y0,x1,y1,ab*1.3,farbe,saat);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)P0.push([x0+(i+.12+.76*r())*(x1-x0)/nx,y0+(j+.12+.76*r())*(y1-y0)/ny]);g.strokeStyle=farbe;g.lineWidth=.9;
 g.beginPath();for(const z of M.voronoi(P0,{x0,y0,x1,y1}))z.poly.forEach((p,k)=>{const j=z.nachbar[k];if(j<z.i)return;const q=z.poly[(k+1)%z.poly.length],L=M.bruchlinie(p,q,.5,2,z.i*31+j,.16);L.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]))});g.stroke()}
function flussbett(R,G,B,f,F){return flaeche(B,g=>{
 for(const[a,b,nass]of G.str){
  if(nass){for(const[p,al]of[[4,.42],[9,.24],[16,.13]]){g.strokeStyle=F.b;g.globalAlpha=al;g.lineWidth=.8;for(const v of[-1,1]){g.beginPath();for(let x=a;x<=b;x+=3)g.lineTo(x,G.c[x]+v*(Math.abs(G.b[x])+p*Math.min(1,Math.abs(G.b[x])/8+.35)));g.stroke()}}
   g.globalAlpha=1;g.fillStyle=f.dunkel;bett(g,G,a,b);g.fill();
   const n=Math.floor(G.breit/(G.mob?6:7));g.strokeStyle=F.b;g.lineWidth=.7;for(let i=1;i<n;i++){const psi=i/n*2-1;g.globalAlpha=.2;g.beginPath();let an=false;for(let x=a;x<=b;x+=3){if(Math.abs(G.b[x])*2/n<1.7){an=false;continue}const y=G.c[x]+psi*Math.abs(G.b[x]);an?g.lineTo(x,y):g.moveTo(x,y);an=true}g.stroke()}
   g.strokeStyle=F.a;g.lineWidth=1.2;g.globalAlpha=.95;for(const v of[-1,1]){g.beginPath();for(let x=a;x<=b;x+=2)g.lineTo(x,G.c[x]+v*Math.abs(G.b[x]));g.stroke()}}
  else{let u=0,o=1/0,un=-1/0;for(let x=a;x<=b;x++){u=Math.max(u,Math.abs(G.b[x]));o=Math.min(o,G.c[x]-Math.abs(G.b[x]));un=Math.max(un,G.c[x]+Math.abs(G.b[x]))}
   g.save();bett(g,G,a,b);g.globalAlpha=1;g.fillStyle=f.dunkel;g.fill();g.clip();g.globalAlpha=.85;risse(g,a-4,o-4,b+4,un+4,clamp(u*.55,7,17),f.rot,Math.round(a)+7);g.restore();
   g.strokeStyle=f.rot;g.lineWidth=1.1;g.globalAlpha=.9;g.setLineDash([2,3]);for(const v of[-1,1]){g.beginPath();for(let x=a;x<=b;x+=2)g.lineTo(x,G.c[x]+v*Math.abs(G.b[x]));g.stroke()}g.setLineDash([])}}})}
function netzBild(R,G,B,f,F,K){return flaeche(B,g=>{for(const l of G.linien){const da=K.reihe<0||l.s.i===K.reihe;g.globalAlpha=(l.tr?.6:.34)*(da?1:.25);g.strokeStyle=l.tr?f.rot:F.b;g.lineWidth=l.tr?1:.8;g.setLineDash(l.tr?[1.5,4]:[]);g.beginPath();zug(g,l.p);g.stroke()}})}
/* Ein See auf eigener kleiner Fläche: Muster des Bereichs bis zur Füllhöhe, darunter dichter die schon erfasste Zeit, darüber Trockenrisse, Wasserlinien am Ufer */
function seeBild(s,G,B,f,F){const q=Math.ceil(s.r*1.3+8),D=B.D,c=document.createElement('canvas');c.width=c.height=Math.round(q*2*D);const g=c.getContext('2d');g.scale(D,D);g.translate(q-s.x,q-s.y);g.lineJoin='round';const pf=k=>{g.beginPath();s.form.forEach(([x,y],i)=>{const a=s.x+(x-s.x)*k,b=s.y+(y-s.y)*k;i?g.lineTo(a,b):g.moveTo(a,b)});g.closePath()},far=f.bereich[s.i]||f.a;
 for(const[k,al]of[[1+5/s.r,.4],[1+11/s.r,.18]]){pf(k);g.strokeStyle=far;g.globalAlpha=al;g.lineWidth=.8;g.stroke()}
 pf(1);g.globalAlpha=1;g.fillStyle=f.dunkel;g.fill();g.save();g.clip();
 if(s.bedarf>EPS){g.save();g.beginPath();g.rect(s.x-q,s.yv,q*2,q*2);g.clip();g.globalAlpha=.44;g.fillStyle=Muster.fuellung(g,s.i,far,G.mob?22:28,.95);g.fillRect(s.x-q,s.y-q,q*2,q*2);
  if(s.spur>.004){g.beginPath();g.rect(s.x-q,s.yw,q*2,q*2);g.clip();g.globalAlpha=.6;g.translate(5,7);g.fillStyle=Muster.fuellung(g,s.i,f.matt,G.mob?16:20,1);g.fillRect(s.x-q-9,s.y-q-9,q*2+9,q*2+9)}g.restore();
  for(const k of[.93,.84,.72]){pf(k);g.strokeStyle=far;g.globalAlpha=k*.38;g.lineWidth=.7;g.save();g.beginPath();g.rect(s.x-q,s.yv,q*2,q*2);g.clip();pf(k);g.stroke();g.restore()}
  if(s.spur>.004){g.strokeStyle=f.matt;g.globalAlpha=.8;g.setLineDash([2,3]);g.lineWidth=1;g.beginPath();g.moveTo(s.x-q,s.yw);g.lineTo(s.x+q,s.yw);g.stroke();g.setLineDash([])}
  if(s.fehlt+s.leer>EPS){g.save();g.beginPath();g.rect(s.x-q,s.y-q,q*2,s.yv-s.y+q);g.clip();g.globalAlpha=.8;risse(g,s.x-s.r*1.2,s.y-s.r*1.2,s.x+s.r*1.2,s.y+s.r*1.2,clamp(s.r*.3,6,13),f.rot,M.hash(s.id));g.restore();g.strokeStyle=f.rot;g.globalAlpha=.95;g.lineWidth=1.3;g.beginPath();for(let x=s.x-q;x<=s.x+q;x+=3)g.lineTo(x,s.yv+1.4*Math.sin(x*.32));g.stroke()}}
 g.restore();pf(1);g.strokeStyle=s.bedarf>EPS?far:f.matt;g.globalAlpha=.95;g.lineWidth=1.4;if(!(s.bedarf>EPS))g.setLineDash([1.5,4]);g.stroke();s.bild=c;s.q=q}

/* ==================== Aufbau ==================== */
function baue(R,B,K){
 const f=Look.f,G=R.G=lage(R,B,K),F=R.F=R.art==='geld'?{a:f.gold,b:f.gold,h:f.hell}:{a:f.frei,b:f.frei,h:f.hell};R.hl=null;
 seenLegen(R,G,B);G.str=strecken(G);G.linien=netz(R,G);
 R.grund=gelaende(R,G,B,f);R.bett=flussbett(R,G,B,f,F);R.netz=netzBild(R,G,B,f,F,K);
 /* Schritte: im See, innen die frühe Frist, außen die späte. Ohne Schätzung: am Ufer im Nebel. */
 const P_=[];R.zonen=[];
 for(const s of R.seen){seeBild(s,G,B,f,F);s.l.sort((a,b)=>a.t-b.t);const n=s.l.length;M.phyllotaxis(n,s.r*(n>1?.8:0),M.hash(s.id)%7).forEach((p,k)=>{const e=s.l[k],r=clamp((G.mob?1.5:2)+Math.sqrt(Math.max(0,e.h)/(R.art==='geld'?90:1))*(G.mob?.42:.62),G.mob?2:2.6,G.mob?4.6:6.6);P_.push({id:e.id,i:s.i,x:s.x+p.x,y:s.y+p.y,r,e,titel:e.s.titel,tip:tipp(R,e)})});
  s.nebel.forEach((n_,k)=>{const w=TAU*(k+.5)/s.nebel.length+M.hash(s.id)%6,r=s.r+(G.mob?4:7);P_.push({id:n_.id,i:s.i,x:clamp(s.x+r*Math.cos(w),6,B.w-6),y:clamp(s.y+r*Math.sin(w),6,B.h-6),r:G.mob?2.4:3,nebel:true,titel:n_.titel,tip:n_.titel+'\n'+(n_.h?'Schätzung aufgebraucht, Rest unbekannt':'ohne Schätzung, Bedarf unbekannt')})});
  R.zonen.push({id:s.id,poly:s.form,titel:s.titel,tip:s.titel+'\n'+seeText(R,s)})}
 const q=G.zeile.q+10;for(const a of R.ab){const x=G.X(a.j)-G.sp/2;R.zonen.push({id:'q'+a.j,poly:[[x,2],[x+G.sp,2],[x+G.sp,q],[x,q]],titel:zeit(a),tip:zeit(a)+'\n'+quelleText(R,a.j)})}
 if(R.art==='stunden'){const z=G.res;R.zonen.push({id:'reserve',poly:Array.from({length:12},(_,i)=>[z.x+z.r*Math.cos(TAU*i/12),z.y+z.r*Math.sin(TAU*i/12)]),titel:'Reserve',tip:'Übrig bis '+fD(R.bis)+': '+vz(R.ende)+'\u00a0h'})}
 R.punkte=P_;
 /* Perlenbahnen im Fluss: feste Bahnen gleicher Strommenge. Wird das Bett schmal, fällt jede zweite Bahn aus, dann jede vierte: Der Abstand der Perlen bleibt gleich. */
 const n=G.bahnen=Math.max(3,Math.round(G.breit/(G.mob?3.7:4.6)/2)*2+1);G.zwei=Array.from({length:n},(_,i)=>{let k=i-(n-1)/2,z=0;if(!k)return 9;while(!(k&1)){k/=2;z++}return z});
 schilder(R,G,B,K,f)}
const zeit=a=>a.a===a.b?fD(a.a):fDk(a.a)+' bis '+fD(a.b);
function quelleText(R,j){if(R.art==='geld')return fE(R.S[j])+(R.vergangen?' ausgegeben':' fällig');if(R.art==='erfasst')return stdH(R.S[j])+' erfasst\n'+stdH(R.rest[j])+' waren frei';
 const d=R.S[j]-R.D[j];return`${stdH(R.S[j])} frei\n${stdH(R.D[j])} fällig\n${vz(d)}\u00a0h${R.fehltJ[j]>EPS?`\n${stdH(R.fehltJ[j])} fehlen vor der Frist`:d<-EPS?'\ngedeckt aus früheren Stunden':''}`}
function seeText(R,s){if(R.art==='geld')return fE(s.bedarf)+(R.vergangen?' ausgegeben':' fällig');if(R.art==='erfasst')return stdH(s.bedarf)+' erfasst';
 return[s.bedarf>EPS&&stdH(s.bedarf)+' gebraucht',s.fehlt>EPS&&stdH(s.fehlt)+' fehlen vor der Frist',s.leer>EPS&&stdH(s.leer)+' Überfälliges bleibt im Zeitraum offen',s.weg>.05&&stdH(s.weg)+' schon erfasst',s.nebel.length&&s.nebel.length+' ohne Schätzung'].filter(Boolean).join('\n')}
function tipp(R,e){const s=e.s;if(R.art==='geld')return s.titel+'\n'+fE(e.h);if(R.art==='erfasst')return s.titel+'\n'+stdH(e.h)+' erfasst';return s.titel+'\n'+stdH(e.h)+(s.frist?' bis '+fD(s.frist):' am '+fD(s.plan))+(e.vorbei?'\nTermin vorbei':e.fehlt>EPS?'\nes fehlen '+stdH(e.fehlt):'\ngedeckt')}

/* Beschriftung ohne Überschneidung: Zahlenleiste oben, wenige starke Marken am Fluss, Namen der größten Seen */
function schilder(R,G,B,K,f){
 const T=R.txt=[],belegt=[],px=G.mob?10:11,cw=px*.602,frei=(x,y,w,h_)=>!belegt.some(b=>x<b[0]+b[2]&&x+w>b[0]&&y<b[1]+b[3]&&y+h_>b[1]),Z=G.zeile,D5=R.span>400;
 const satz=(t,x,y,farbe,o={})=>{const g=o.g||px,w=String(t).length*g*.602;T.push({t:String(t),x,y,farbe,g,al:o.al||'center',fett:o.fett,s:o.s});return w};
 const reihe=(txt,y,farbe)=>{const l=R.ab.map(a=>txt(a.j)),w=Math.max(...l.map(t=>t.length))*cw+(G.mob?3:7),st=Math.max(1,Math.ceil(w/G.sp));l.forEach((t,j)=>{if(t&&j%st===0)satz(t,G.X(j),y,farbe(j),{fett:y===Z.rest})})};
 const jahr=d=>d.slice(5,7)+'/'+d.slice(2,4);reihe(j=>D5?jahr(R.ab[j].a):fDk(R.ab[j].a),Z.dat,()=>f.matt);
 const zahl=n=>G.m.k(n),ganz=n=>G.mob?fN(n,0):zahl(n),sp=R.ab.map(a=>R.S[a.j]-R.D[a.j]);
 if(R.art==='stunden'){if(!G.mob){reihe(j=>zahl(R.S[j]),Z.frei,()=>f.frei);reihe(j=>zahl(R.D[j]),Z.bedarf,j=>R.D[j]>EPS?f.tinte:f.matt);for(const[t,y]of[['frei',Z.frei],['fällig',Z.bedarf],[G.eng?'Rest':'Reserve',Z.rest]])satz(t,G.eng?6:10,y,f.matt,{al:'left'})}
  reihe(j=>vz(sp[j],ganz)||'0',Z.rest,j=>R.fehltJ[j]>EPS?f.rot:sp[j]<-EPS?f.gold:f.hell)}
 else if(R.art==='geld'){reihe(j=>R.S[j]?zahl(R.S[j]):'·',Z.rest,()=>f.gold);if(!G.mob)satz('Kosten',12,Z.rest,f.matt,{al:'left'})}
 else{if(!G.mob){reihe(j=>zahl(R.rest[j]),Z.bedarf,()=>f.matt);for(const[t,y]of[['frei',Z.bedarf],['erfasst',Z.rest]])satz(t,G.eng?4:12,y,f.matt,{al:'left'})}reihe(j=>R.S[j]>EPS?ganz(R.S[j]):'·',Z.rest,()=>f.frei)}
 belegt.push([0,0,B.w,Z.q+8]);
 /* Mündung */
 const z=G.res;belegt.push([z.x-z.r-4,z.y-z.r-6,z.r*2+8,z.r*2+30]);
 const gr=R.art==='geld'?fE(R.ende):vz(R.ende,n=>fN(n,Math.abs(n)<10?1:0))+(R.art==='stunden'?'\u00a0h':'\u00a0h'),wert=R.art==='stunden'?gr:gr.replace('+',''),gg=Math.min(G.mob?15:24,(z.r*1.62)/(wert.length*.602));
 satz(wert,z.x,z.y+gg*.34,R.ende<-EPS?f.rot:f.hell,{g:gg,fett:true});satz(R.art==='stunden'?R.ende<-EPS?'Rückstand':'übrig':R.art==='geld'?'zusammen':'erfasst',z.x,z.y+z.r+(G.mob?11:15),R.ende<-EPS?f.rot:f.tinte);if(!G.mob)satz('bis '+fD(R.bis),z.x,z.y+z.r+29,f.matt);
 /* Engste Stelle oder erster Trockenpunkt */
 if(R.art==='stunden'){const e=R.erst,en=R.eng;let t='',k=0,fa=f.gold;if(e){t=`${(R.span>400?fD:fDk)(W.termin(e.s))} ${R.fenster?G.mob?'eng':'Fenster zu eng':'trocken'}, ${K.reihe>=0?'insgesamt ':''}${stdH(R.fehlt)} fehlen`;k=P.diffD(R.von,W.termin(e.s))+.5;fa=f.rot}else if(en&&en.w>=0){t=`engste Stelle ${(R.span>400?fD:fDk)(en.d)}, ${stdH(en.w)}`;k=en.k+.8}else if(R.vorbei>EPS){t=`Rückstand ${stdH(R.vorbei)}`;fa=f.rot}
  if(t){if(G.mob)t=t.replace('engste Stelle ','eng ');const x=G.tag(k),y0=G.mitte(x)-Math.abs(G.halb(x)),w=t.length*cw+12,xl=clamp(x-w*.3,4,z.x-z.r-w-6),y=y0-(G.mob?13:24);R.marke={x,y0,xl,y,w,fa};satz(t,xl+6,y+1,fa,{al:'left',fett:true,s:2});belegt.push([xl,y-12,w,18])}else R.marke=null}else R.marke=null;
 /* Namen der Seen */
 const max=G.mob?6:14;let n=0;for(const s of R.seen){if(K.reihe>=0&&s.i!==K.reihe||n>=max)continue;const lang=G.mob?15:clamp(Math.round((s.r*2+46)/cw),13,26),t=kurz(s.titel,lang),w=t.length*cw,x=clamp(s.x,w/2+4,B.w-w/2-4),hh=G.mob?12:27;
  /* unter dem See, sonst darüber */
  const y=[s.y+s.r+(G.mob?11:15),s.y-s.r-(G.mob?6:20)].find(y=>y+hh-12<B.h&&frei(x-w/2-3,y-10,w+6,hh)&&y-10>G.ufer(x-w/2)&&y-10>G.ufer(x+w/2)&&!R.seen.some(o=>o!==s&&Math.hypot(clamp(o.x,x-w/2,x+w/2)-o.x,clamp(o.y,y-9,y+hh-12)-o.y)<o.r+1));if(y===undefined)continue;
  belegt.push([x-w/2-3,y-10,w+6,hh]);n++;satz(t,x,y,f.tinte,{s:s.id});const q=s.fehlt+s.leer;if(!G.mob)satz(s.bedarf>EPS?(q>EPS?(q>s.bedarf-.05?`${G.m.f(s.bedarf)} fehlen`:`${G.m.f(s.bedarf)}, ${G.m.f(q)} fehlen`):G.m.f(s.bedarf)):s.nebel.length+' ohne Schätzung',x,y+13,q>EPS?f.rot:f.matt,{s:s.id})}}

/* ==================== Hervorhebung ==================== */
/* Linienzug gleichmäßig neu abtasten und Knicke ausrunden (gleitendes Mittel, Enden bleiben fest) */
function glatt(p,st,w=5){const q=[p[0],p[1]];let x=p[0],y=p[1],o=0;for(let i=2;i<p.length;i+=2){let dx=p[i]-x,dy=p[i+1]-y,d=Math.hypot(dx,dy);while(o+d>=st&&d>0){const u=(st-o)/d;x+=dx*u;y+=dy*u;q.push(x,y);dx=p[i]-x;dy=p[i+1]-y;d=Math.hypot(dx,dy);o=0}o+=d;x=p[i];y=p[i+1]}q.push(p[p.length-2],p[p.length-1]);
 const n=q.length/2,r=q.slice();for(let i=1;i<n-1;i++){const k=Math.min(w,i,n-1-i);let a=0,b=0;for(let j=-k;j<=k;j++){a+=q[(i+j)*2];b+=q[(i+j)*2+1]}r[i*2]=a/(2*k+1);r[i*2+1]=b/(2*k+1)}return r}
/* Wege der gewählten Stunden: Quelle j, Fall in den Fluss, darin bis zur Zapfstelle, Stromlinie zum See */
function wege(R,id){
 const G=R.G,H={id,l:[],q:new Map(),s:new Map(),dabei:new Set(),punkt:new Set()},per=/^q\d+$/.test(id)?+id.slice(1):-1,je=new Map();
 if(id==='reserve'){R.rest.forEach((n,j)=>{if(n>EPS){H.q.set(j,n);je.set(j+'|r',{j,k:R.N,s:null,h:n,a:'p'})}})}
 else for(const q of R.fluss){if(per>=0?q.j!==per:q.e.id!==id&&q.e.see?.id!==id)continue;const s=q.e.see,key=q.j+'|'+q.k+'|'+(s?s.id:'x'),o=je.get(key)||{j:q.j,k:q.k,s,h:0,a:q.a,t:0};o.t=(o.t*o.h+(s?s.zapf.get(q.k)?.t??0:0)*q.h)/(o.h+q.h);o.h+=q.h;je.set(key,o);H.q.set(q.j,(H.q.get(q.j)||0)+q.h);if(s){H.s.set(s.id,(H.s.get(s.id)||0)+q.h);H.dabei.add(s.id)}H.punkt.add(q.e.id)}
 if(per>=0&&!H.q.has(per))H.q.set(per,0);const p=R.punkte.find(p=>p.id===id);if(p){H.punkt.add(id);if(p.e?.see)H.dabei.add(p.e.see.id);else{const s=R.seen.find(s=>s.nebel.some(n=>n.id===id));if(s)H.dabei.add(s.id)}}if(R.von_.has(id)){H.dabei.add(id);for(const e of R.von_.get(id).l)H.punkt.add(e.id)}
 const ges=[...je.values()].reduce((a,o)=>a+o.h,0),max=G.mob?26:54,eins=Math.max(ges/max,Math.min(1.9/G.px,ges/(p?.e?7:G.mob?14:26))),f=new Map();let nr=0;
 for(const o of je.values()){const n=Math.max(1,Math.round(o.h/eins));for(let i=0;i<n;i++){const v=(i+.5)/n*2-1,x0=G.X(o.j),spr=Math.min(G.sp*.8,R.S[o.j]*G.px)/2,l=[],spaet=o.a==='s',ziel=o.s?clamp(G.tag(o.s.zapf.get(o.k)?.t??0)+v*Math.min(9,n*1.3),2,G.w-2):G.res.x-G.res.r*.6;
   const xl=spaet||o.k===o.j?(spaet&&o.k<=o.j?x0+v*spr:clamp(x0+v*spr,G.x0,Math.max(G.x0,ziel))):x0+v*spr,psi=((nr*.618)%1*1.6-.8)*(o.s?1:.9),yz=G.mitte(xl)+psi*Math.max(0,G.halb(xl)),y0=G.zeile.q;
   for(let t=0;t<=1.001;t+=.1)l.push(mix(x0+v*spr*.25,xl,weich(t)),mix(y0,yz,t));const ende=spaet&&o.k<=o.j?xl:ziel;for(let x=xl+6;x<ende;x+=6)l.push(x,G.mitte(x)+psi*Math.max(0,G.halb(x)));
   if(o.s){let fe=f.get(o.s.id);if(!fe)f.set(o.s.id,fe=o.s.feld||feld(R,G,o.s));l.push(...spur(G,o.s,fe,ende,G.ufer(ende)+1))}else l.push(G.res.x-G.res.r*.5,G.res.y+psi*G.res.r*.4);
   H.l.push({p:glatt(l,G.mob?4:6),ph:(nr*.381966)%1,a:o.a});nr++}}
 return H}

/* ==================== Bild ==================== */
const tropfen=(g,p,ph,t,v,ab,gr)=>{const n=p.length/2-1;let i=((ph*ab+t*v)%ab+ab)%ab;for(;i<n;i+=ab){const k=i|0,u=i-k,x=p[k*2]+(p[k*2+2]-p[k*2])*u,y=p[k*2+1]+(p[k*2+3]-p[k*2+1])*u;g.fillRect(x-gr/2,y-gr/2,gr,gr)}};
function male(g,R,B,t,f){
 const G=R.G,F=R.F,Fa=f.f,wahl=f.wahl;if(!G)return;if(wahl&&R.hl?.id!==wahl)R.hl=wege(R,wahl);const hl=wahl&&(R.hl.l.length||R.hl.dabei.size||/^q\d/.test(wahl))?R.hl:null,auf=f.auf,ab=hl?.34:1,geld=R.art==='geld',bild=(c,a)=>{if(a<=0)return;g.globalAlpha=a;g.drawImage(c,0,0,B.w,B.h)};
 bild(R.grund,.9*auf);
 /* Fluss, von links her aufgedeckt */
 const front=mix(G.xs,G.xe+4,clamp(auf*1.25));g.save();g.beginPath();g.rect(0,0,front,B.h);g.clip();bild(R.bett,hl?.6:1);
 /* Wasser: Perlen auf Bahnen, in der Mitte schneller als am Ufer. Ihre Größe folgt der Überlagerung von fünf Wellen (Lichtnetz am Grund). */
 const n=G.bahnen,c=G.c,b=G.b,dx=geld?(G.mob?6.4:8.4):G.mob?4.4:5.4,E1=[],E2=[],tw=t*(geld?.35:.8);g.fillStyle=F.a;g.globalAlpha=.62*ab;
 for(let i=0;i<n;i+=geld?2:1){const psi=(i+.5)/n*2-1,pr=1-.5*psi*psi,weg=t*(geld?4:11)*pr+i*.618*dx,von=G.xs+((weg%dx)+dx)%dx,lauf=weg-von+G.xs,eng=2/n*(1<<Math.min(6,G.zwei[i]));
  for(let x=von;x<G.xe;x+=dx){const hb=b[x|0];if(hb<=0||hb*eng<(G.mob?2.5:3.1)&&G.zwei[i]<9)continue;const nn=psi*hb,q=Math.sin(x*.062+nn*.021-tw)+Math.sin(x*.031+nn*.085-tw*.7+2)+Math.sin(x*.012-nn*.11+tw*.5)+Math.sin(x*.047-nn*.052-tw*.9+4)+Math.sin(x*.071+nn*.06-tw*.6+1),y=c[x|0]+psi*hb*.965;
   const w=1-Math.abs(q)*.8;if(w>.12){(w>.68?E2:E1).push(x,y);continue}const gr=geld?(G.mob?1.6:2.2):q>0?1.5:1;g.fillRect(x-gr/2,y-gr/2,gr,gr)}}
 g.globalAlpha=ab;g.fillStyle=F.a;let gr=geld?(G.mob?2.6:3.6):2.1;for(let i=0;i<E1.length;i+=2)g.fillRect(E1[i]-gr/2,E1[i+1]-gr/2,gr,gr);g.fillStyle=F.h;gr=geld?(G.mob?2.8:3.8):2.3;for(let i=0;i<E2.length;i+=2)g.fillRect(E2[i]-gr/2,E2[i+1]-gr/2,gr,gr);
 g.restore();
 /* Zuflüsse: fallende Tropfen, je Bahn gleich viele Stunden */
 const y0=G.zeile.q,Sm=Math.max(EPS,...R.S);for(let j=0;j<R.N;j++){const s=R.S[j],x=G.X(j),an=clamp(auf*2.4-j/R.N*1.2),stark=hl?(hl.q.has(j)?1:.3):1;if(an<=0)continue;
  if(s>EPS){const br=Math.min(G.sp*.8,s*G.px),nl=clamp(Math.round(br/(G.mob?2.6:3)),1,20);g.fillStyle=F.a;for(let i=0;i<nl;i++){const vv=nl>1?i/(nl-1)*2-1:0,xz=x+vv*br/2,xq=x+vv*Math.min(4,br*.2),hz=G.mitte(xz)-Math.abs(G.halb(xz)),tief=hz-y0;g.globalAlpha=.16*stark*an;g.fillRect(xz,hz-tief*.4,.8,tief*.4);
    const m=G.mob?4:6;for(let q=0;q<m;q++){let u=((q+((i*.618+j*.37)%1))/m+t*.16)%1;const e=u*u*.75+u*.25;if(e>an)continue;g.globalAlpha=(.35+.6*u)*stark;const gr=geld?2:1.5;g.fillRect(mix(xq,xz,weich(e))-gr/2,y0+tief*e,gr,gr+(geld?0:u*3.4))}}}
  /* Quelle: Ring, gefüllter Bogen = Anteil, der schon gebraucht wird */
  const r=G.mob?3.4:5.2;g.globalAlpha=an*(hl?stark:1);g.fillStyle=Fa.dunkel;g.beginPath();g.arc(x,y0,r+1.5,0,TAU);g.fill();g.strokeStyle=s>EPS?F.a:Fa.matt;g.lineWidth=1;g.globalAlpha*=.55;g.beginPath();g.arc(x,y0,r,0,TAU);g.stroke();
  if(R.art==='stunden'&&s>EPS){const an_=clamp(1-R.rest[j]/s);g.globalAlpha=an*(hl?stark:1);g.strokeStyle=Fa.hell;g.lineWidth=G.mob?1.8:2.4;if(an_>.004){g.beginPath();g.arc(x,y0,r,-Math.PI/2,-Math.PI/2+TAU*an_);g.stroke()}}else if(s>EPS){g.globalAlpha=an;g.fillStyle=F.a;g.beginPath();g.arc(x,y0,r*.5,0,TAU);g.fill()}}
 /* Stromlinien zu den Seen */
 const an=clamp(auf*2-.7);bild(R.netz,an*(hl?.3:1));g.fillStyle=F.a;if(!hl||hl.l.length===0)for(const l of G.linien){if(l.tr)continue;g.globalAlpha=an*.85*(f.reihe<0||l.s.i===f.reihe?1:.2)*(hl?.3:1);tropfen(g,l.p,l.ph,t,l.v*(geld?1.3:2.6),G.mob?8:9,geld?2.2:1.6)}
 /* Seen */
 for(const s of R.seen){const da=(f.reihe<0||s.i===f.reihe)&&(!hl||hl.dabei.has(s.id)),k=M.aus(clamp(auf*1.9-.55-.35*(s.x/B.w))),a=(da?1:.3)*k;if(k<=0)continue;const q=s.q*(.6+.4*k);g.globalAlpha=a;g.drawImage(s.bild,s.x-q,s.y-q,q*2,q*2);
  if(s.nebel.length){g.fillStyle=Fa.matt;const m=Math.min(150,18+s.nebel.length*16)*(G.mob?.6:1);for(let i=0;i<m;i++){const w=i*2.39996+t*.012*(i%2?1:-1),rr=s.r+3+((i*.754877)%1)**1.6*(G.mob?14:24)*(.8+.2*Math.sin(t*.3+i));g.globalAlpha=a*(.7-.55*((i*.754877)%1));g.fillRect(s.x+rr*Math.cos(w),s.y+rr*Math.sin(w)*.92,1.3,1.3)}}
  if(f.hover===s.id||wahl===s.id){g.globalAlpha=1;g.strokeStyle=Fa.hell;g.lineWidth=wahl===s.id?2:1.3;g.beginPath();s.form.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.stroke()}}
 /* Schritte */
 const pa=clamp(auf*1.6-.6);if(pa>0)for(const p of R.punkte){const da=(f.reihe<0||p.i===f.reihe)&&(!hl||hl.punkt.has(p.id)),e=p.e,rot=e&&(e.vorbei||e.fehlt>EPS);g.globalAlpha=pa*(da?1:.26);if(p.nebel){g.strokeStyle=Fa.matt;g.lineWidth=1.2;g.setLineDash([1.5,1.8]);g.beginPath();g.arc(p.x,p.y,p.r,0,TAU);g.stroke();g.setLineDash([])}else{g.fillStyle=Fa.dunkel;g.beginPath();g.arc(p.x,p.y,p.r+1.6,0,TAU);g.fill();g.fillStyle=rot?Fa.rot:Fa.bereich[p.i];g.beginPath();g.arc(p.x,p.y,p.r,0,TAU);g.fill();if(rot&&e.fehlt>EPS){g.fillStyle=Fa.dunkel;g.beginPath();g.arc(p.x,p.y,p.r*.5,0,TAU);g.fill()}else{g.fillStyle=Fa.hell;g.beginPath();g.arc(p.x,p.y,Math.max(.8,p.r*.36),0,TAU);g.fill()}}
  if(p.id===wahl||p.id===f.hover){g.globalAlpha=1;g.strokeStyle=Fa.hell;g.lineWidth=p.id===wahl?2:1.3;g.beginPath();g.arc(p.x,p.y,p.r+5,0,TAU);g.stroke()}}
 /* Speicher am Ende: Ikosaeder, das Zeichen für Wasser */
 const z=G.res,ra=clamp(auf*2-1);if(ra>0){g.globalAlpha=ra;g.fillStyle=Fa.dunkel;g.beginPath();g.arc(z.x,z.y,z.r*1.02,0,TAU);g.fill();const lin=M.koerperLinien('ikosaeder',z.x,z.y,z.r*.98,t*.12,.42,t*.04);g.strokeStyle=R.ende<-EPS?Fa.rot:F.a;if(R.ende<-EPS)g.setLineDash([2,3]);for(const[a,b_,c_,d,tf]of lin){g.globalAlpha=ra*(hl&&hl.id!=='reserve'?.4:1)*(.22+.6*(tf+1)/2);g.lineWidth=.8+.7*(tf+1)/2;g.beginPath();g.moveTo(a,b_);g.lineTo(c_,d);g.stroke()}g.setLineDash([]);if(wahl==='reserve'||f.hover==='reserve'){g.globalAlpha=1;g.strokeStyle=Fa.hell;g.lineWidth=1.5;g.beginPath();g.arc(z.x,z.y,z.r+4,0,TAU);g.stroke()}}
 /* Gewählte Wege */
 if(hl){g.strokeStyle=Fa.hell;for(const l of hl.l){g.globalAlpha=.3;g.lineWidth=1;g.setLineDash(l.a==='s'?[2,4]:[]);g.beginPath();zug(g,l.p);g.stroke()}g.setLineDash([]);g.fillStyle=Fa.hell;g.globalAlpha=.95;for(const l of hl.l)tropfen(g,l.p,l.ph,t,3.4,5,2)}
 /* Schrift */
 const la=clamp(auf*2.2-1.1);if(la<=0)return;g.textBaseline='alphabetic';const schreib=(s,x,y,farbe,gr,al,fett,a)=>{g.font=(fett?600:400)+' '+gr+'px '+SCHRIFT;g.textAlign=al;g.globalAlpha=la*a;g.lineWidth=gr>14?6:4;g.lineJoin='round';g.strokeStyle=Fa.dunkel;g.strokeText(s,x,y);g.fillStyle=farbe;g.fillText(s,x,y)};
 if(R.marke){const m=R.marke;g.globalAlpha=la*(hl?.4:1);g.strokeStyle=m.fa;g.lineWidth=1.2;g.beginPath();g.moveTo(m.x,m.y+6);g.lineTo(m.x,m.y0+2);g.stroke();const hb=Math.abs(G.halb(m.x)),my=G.mitte(m.x);g.beginPath();if(hb<12)g.arc(m.x,my,hb+5,0,TAU);else for(const v of[-1,1]){g.moveTo(m.x-6,my+v*(hb+4));g.lineTo(m.x+6,my+v*(hb+4))}g.stroke();if(hb>=12){g.setLineDash([2,4]);g.beginPath();g.moveTo(m.x,my-hb);g.lineTo(m.x,my+hb);g.stroke();g.setLineDash([])}g.fillStyle=Fa.dunkel;g.globalAlpha=la*.86;g.fillRect(m.xl,m.y-11,m.w,17)}
 for(const s of R.txt){const eig=hl&&typeof s.s==='string'?(hl.dabei.has(s.s)?1:.25):hl&&s.s===2?.4:1;schreib(s.t,s.x,s.y,s.farbe,s.g,s.al,s.fett,eig)}
 if(hl){for(const[j,n]of hl.q)if(n>EPS){const w=(G.m.k(n).length+(G.sp>40?2:0))*(G.mob?6.1:7.3)+6;g.globalAlpha=la*.8;g.fillStyle=Fa.dunkel;g.fillRect(G.X(j)-w/2,y0+(G.mob?8:11),w,G.mob?12:15);schreib(G.m.k(n)+(G.sp>40?'\u00a0'+G.m.e:''),G.X(j),y0+(G.mob?17:22),Fa.hell,G.mob?10:12,'center',true,1)}if(/^q\d/.test(hl.id))for(const[id,n]of hl.s){const s=R.von_.get(id);if(s)schreib(G.m.f(n),s.x,s.y+4,Fa.hell,G.mob?10:12,'center',true,1)}
  const s=R.von_.get(wahl);if(s&&!R.txt.some(q=>q.s===s.id)){const px=G.mob?10:11,q=kurz(s.titel,26),w=q.length*px*.602/2+4;schreib(q,clamp(s.x,w,B.w-w),Math.min(B.h-4,s.y+s.r+14),Fa.tinte,px,'center',false,1)}
  const p=R.punkte.find(p=>p.id===wahl);if(p){const px=G.mob?10:12,q=kurz(p.titel,G.mob?26:38),w=q.length*px*.602/2+4;schreib(q,clamp(p.x,w,B.w-w),p.y-p.r-12,Fa.hell,px,'center',true,1)}}}

/* ==================== Tafel ==================== */
const wo=e=>{const s=e.s||e,z=P.it(s.ziel);return z?z.t:''},frist=s=>s.frist?'Frist '+fD(s.frist):s.plan?'Plantag '+fD(s.plan):'ohne Termin';
function tafel(R,wahl,K){
 const f=Look.f,nur=x=>K.reihe<0||x.i===K.reihe,bereich=K.reihe>=0?K.namen[K.reihe]:'',S=R.seen.filter(nur),E=R.schritte.filter(nur),N=R.nebel.filter(nur),zuviel=E.filter(e=>e.fehlt>EPS).sort((a,b)=>a.t-b.t),vorbei=E.filter(e=>e.vorbei).sort((a,b)=>a.t-b.t),gr=[],werte=[],m=mengen(R),bis=fD(R.bis),erster=S.find(s=>s.bedarf>EPS),bed=S.reduce((a,s)=>a+s.bedarf,0);
 const knoepfe=[['stunden','Stunden'],['geld','Geld'],['erfasst','Erfasst']].filter(([a])=>!R.vergangen||a!=='stunden').map(([a,t])=>({text:t,an:R.art===a,neu:true,los:()=>{W.art=a}}));
 const zeitweise=l=>l.length?h`<div>${l.map(([j,n,a])=>h`<div>${zeit(R.ab[j])}: <b>${m.f(n)}</b>${a==='s'?', nach der Frist':''}</div>`)}</div>`:'';
 const jeAb=pr=>{const o=new Map();for(const q of R.fluss)if(pr(q)){const k=q.j+(q.a==='s'?'s':''),z=o.get(k)||[q.j,0,q.a];z[1]+=q.h;o.set(k,z)}return[...o.values()].sort((a,b)=>a[0]-b[0])};
 const schrittZeile=e=>({id:e.id,titel:e.s.titel,info:[wo(e),R.art==='erfasst'?'':frist(e.s)].filter(Boolean).join(' · '),wert:e.fehlt>EPS?'−'+stdH(e.fehlt):m.f(e.h),farbe:e.fehlt>EPS||e.vorbei?f.rot:f.bereich[e.i],mehr:R.art!=='stunden'?zeitweise(jeAb(q=>q.e.id===e.id)):h`<div>Braucht noch ${stdH(e.h)}${e.vorbei?'. Der Termin ist vorbei, deshalb trinkt der Schritt zuerst':e.fehlt>EPS?h`, bis zur Frist fließen ${stdH(e.h-e.fehlt)}`:', das ist rechtzeitig gedeckt'}. ${e.fertig?(e.vorbei?'Nachgeholt wäre er frühestens am ':e.fehlt>EPS?'Ganz gedeckt wäre er erst am ':'Spätester Zeitpunkt für die letzte Stunde: ')+fD(e.fertig)+'.':'Dafür reichen die freien Stunden auf absehbare Zeit nicht.'}${e.r>0&&e.fehlt>EPS?` Der Schritt beginnt erst am ${fD(P.addD(K.heute,e.r))}, das macht das Fenster eng.`:''}${e.s.wartet.length?` Er wartet auf ${pl(e.s.wartet.length,'anderen Schritt','andere Schritte')}.`:''}</div>${zeitweise(jeAb(q=>q.e.id===e.id))}`});
 const seeZeile=s=>({id:s.id,titel:s.titel,info:[bereich?'':K.namen[s.i],pl(s.l.length+s.nebel.length,'Schritt','Schritte'),s.fehlt+s.leer>EPS&&stdH(s.fehlt+s.leer)+' fehlen',s.weg>.05&&R.art==='stunden'&&stdH(s.weg)+' schon erfasst'].filter(Boolean).join(' · '),wert:m.f(s.bedarf),farbe:s.fehlt+s.leer>EPS?f.rot:f.bereich[s.i],mehr:h`${R.art==='stunden'?h`<div>${s.fehlt+s.leer>EPS?`Gedeckt sind ${P.fP((1-(s.fehlt+s.leer)/Math.max(EPS,s.bedarf))*100)} des offenen Bedarfs.`:s.vorbei>EPS?'Der offene Bedarf ist gedeckt, das Überfällige aber erst nach seinem Termin.':'Der offene Bedarf ist rechtzeitig gedeckt.'}${jeAb(q=>q.e.see===s).length?' Gespeist aus:':''}</div>`:''}${zeitweise(jeAb(q=>q.e.see===s))}`});
 const nebelZeile=s=>({id:s.id,titel:s.titel,info:[wo(s),frist(s)].filter(Boolean).join(' · '),wert:s.h?'aufgebraucht':'?',farbe:f.matt,mehr:s.h?h`<div>Geschätzt waren ${stdH(s.h)}, erfasst sind ${stdH(s.min/60)}. Wie viel noch fehlt, weiß der Plan nicht.</div>`:h`<div>Ohne Schätzung bleibt offen, wie viel dieser Schritt trinkt.</div>`});
 const abZeile=a=>{const j=a.j,d=R.S[j]-R.D[j],aus=new Map();for(const q of R.fluss)if(q.j===j){const k=q.e.see?q.e.see.titel:R.art==='stunden'?'spätere oder frühere Fristen':'';aus.set(k,(aus.get(k)||0)+q.h)}
  return{id:'q'+j,titel:zeit(a),info:R.art==='stunden'?`${stdH(R.S[j])} frei, ${stdH(R.D[j])} fällig`:R.art==='erfasst'?`${stdH(R.rest[j])} waren frei`:'',wert:R.art==='stunden'?vz(d)+'\u00a0h':m.f(R.S[j]),farbe:R.fehltJ[j]>EPS?f.rot:d<-EPS?f.gold:R.F?.a||f.frei,mehr:h`${R.art==='stunden'?h`<div>${R.fehltJ[j]>EPS?`Vor den Fristen in diesem Abschnitt fehlen ${stdH(R.fehltJ[j])}.`:d<-EPS?`${stdH(-d)} müssen schon in früheren Abschnitten fließen.`:`${stdH(R.rest[j])} braucht niemand, wenn alles so spät wie möglich läuft.`}</div>`:''}${aus.size?h`<div>Fließt an:${[...aus].sort((p,q)=>q[1]-p[1]).slice(0,8).map(([t,n])=>h`<div>${t}: <b>${m.f(n)}</b></div>`)}</div>`:''}`}};
 const zeigt=()=>gr.some(q=>q.zeilen.some(z=>z.id===wahl)),dazu=()=>{if(!wahl||zeigt())return;const e=R.schritte.find(e=>e.id===wahl),n=R.nebel.find(s=>s.id===wahl),s=R.von_.get(wahl),z=e?schrittZeile(e):n?nebelZeile(n):s?seeZeile(s):null;if(z)gr.unshift({titel:'Ausgewählt',zeilen:[z]})};
 let satz='',leer='',rechnung;
 if(R.art==='stunden'){
  const trinkt=erster?`Am meisten trinkt ${bereich?'dort ':''}„${erster.titel}“ mit ${stdH(erster.bedarf)}.`:'';
  if(!(R.bedarf>EPS))satz=R.frei>EPS?`${stdH(R.frei)} sind frei, und kein geschätzter Schritt hat bis ${bis} einen Termin.`:`Bis ${bis} sind keine freien Stunden eingetragen, und kein geschätzter Schritt hat einen Termin.`;
  else if(bereich)satz=bed>EPS?`Der Bereich ${bereich} braucht ${stdH(bed)} von ${stdH(R.frei)}. ${zuviel.length?`Davon fehlen vor der Frist ${stdH(zuviel.reduce((a,e)=>a+e.fehlt,0))}, zuerst am ${fD(W.termin(zuviel[0].s))}.`:'Alles davon ist rechtzeitig gedeckt.'} ${trinkt}`:`Der Bereich ${bereich} braucht in diesem Zeitraum keine geschätzten Stunden.`;
  else if(!(R.frei>EPS))satz=`In diesem Zeitraum sind keine Stunden frei. Gebraucht werden ${stdH(R.bedarf)}. ${trinkt}`;
  else if(R.erst)satz=`${R.saldo<0?'Die Stunden reichen nicht':'Insgesamt reichen die Stunden, aber nicht überall rechtzeitig'}. ${R.fenster?`Zum ersten Mal knapp wird es am ${fD(W.termin(R.erst.s))}`:`Am ${fD(W.termin(R.erst.s))} wird der Fluss zum ersten Mal trocken`}: ${pl(R.schritte.filter(e=>e.fehlt>EPS).length,'Schritt bekommt','Schritte bekommen')} ${R.fenster?'zwischen Beginn und Frist':'bis zur Frist'} zusammen ${stdH(R.fehlt)} zu wenig.${R.fehltFrei<=EPS?' Mit früherem Beginn würden die Stunden reichen.':R.fehltFrei<R.fehlt*.8?` Mit früherem Beginn wären es noch ${stdH(R.fehltFrei)}.`:R.ohneVorbei?' Ohne das Überfällige würde es reichen.':''} ${trinkt}`;
  else satz=`Die Stunden reichen: ${stdH(R.frei)} sind frei, ${stdH(R.bedarf)} werden gebraucht.${R.vorbei>Math.max(4,R.bedarf*.05)?` Überfällig sind ${stdH(R.vorbei)}, sie trinken zuerst.`:R.vorab>Math.max(4,R.saldo*.15)?` Von der Reserve brauchen Fristen außerhalb des Zeitraums noch ${stdH(R.vorab)}.`:R.eng&&R.eng.w>=0?` Am engsten wird es am ${fD(R.eng.d)}, dann sind ${stdH(R.eng.w)} übrig.`:''} ${trinkt}`;
  werte.push(['Frei',stdH(R.frei),'Freie Stunden im Zeitraum, ab heute, ohne die heute schon gebuchte Zeit'],[bereich?'Gebraucht hier':'Gebraucht',stdH(bereich?bed:R.bedarf),'Geschätzter Rest aller Schritte mit Termin im Zeitraum. Überfällige zählen mit.'],[bereich?'Reserve gesamt':'Reserve',vz(R.saldo)+'\u00a0h','Frei minus gebraucht, über alle Bereiche. Die Stunden teilen sich alle.'],R.fehlt>EPS?['Fehlt vor Frist',stdH(bereich?zuviel.reduce((a,e)=>a+e.fehlt,0):R.fehlt),'So viele Stunden fehlen bei jeder Reihenfolge mindestens']:['Engste Stelle',R.eng?vz(R.eng.w)+'\u00a0h':'keine','Kleinster Vorrat direkt nach einer Frist'],['Kosten',fE(bereich?E.reduce((a,e)=>a+e.s.kosten,0)+N.reduce((a,s)=>a+s.kosten,0):R.kosten),'Eingetragene Kosten der offenen Schritte mit Termin im Zeitraum'],['Ohne Schätzung',fN(N.length),'Schritte mit Termin im Zeitraum, deren Bedarf unbekannt ist']);
  if(Math.abs(R.vorher)>EPS)werte.push(['Von vorher',vz(R.vorher)+'\u00a0h','Vorrat oder Rückstand, mit dem dieser Zeitraum beginnt']);if(R.vorab>EPS)werte.push(['Für andere Fristen',stdH(R.vorab),'Stunden aus diesem Zeitraum, die Fristen davor oder danach brauchen. Sie gehen von der Reserve noch ab.']);const o=R.ohne.filter(nur);if(o.length)werte.push(['Ohne Termin',fN(o.length)+(o.some(s=>s.rest)?' / '+stdH(o.reduce((a,s)=>a+s.rest,0)):''),'Schritte ohne Frist und Plantag. Sie stehen nicht im Bild, weil kein Tag sie verlangt.']);
  if(zuviel.length)gr.push({titel:'Wird knapp',farbe:f.rot,text:'So viele Stunden fehlen bis zur Frist.',max:6,zeilen:zuviel.map(schrittZeile)});
  if(vorbei.length)gr.push({titel:'Termin vorbei',farbe:f.rot,text:'Trinkt zuerst, noch vor allen kommenden Fristen.',max:5,zeilen:vorbei.map(schrittZeile)});
  if(S.some(s=>s.bedarf>EPS))gr.push({titel:'Größte Verbraucher',max:6,zeilen:S.filter(s=>s.bedarf>EPS).map(seeZeile)});
  if(R.frei>EPS||R.bedarf>EPS)gr.push({id:'reserve',titel:'Reserve je Abschnitt',farbe:f.frei,text:'Frei minus fällig. Unter null muss die Arbeit früher beginnen.',max:5,zeilen:R.ab.map(abZeile)});
  if(N.length)gr.push({titel:'Nebel',farbe:f.matt,text:`${pl(N.length,'Schritt','Schritte')} mit unbekanntem Bedarf. Der Fluss ist um diese Stunden zu breit gezeichnet.`,max:5,zeilen:N.map(nebelZeile)});
  if(!E.length&&!N.length)leer='In diesem Zeitraum hat kein offener Schritt einen Termin. Mit den Pfeilen unter der Karte wechselst du den Zeitraum.';
  rechnung=h`<p><b>Vorrat.</b> Jeder Tag bringt die Stunden mit, die du für ihn eingetragen hast. Was heute schon gebucht ist, zählt nicht mehr.</p><p><b>Verteilen.</b> Immer bekommt der Schritt mit der frühesten Frist die nächste freie Stunde (Verfahren „früheste Frist zuerst“). Ohne Frist gilt der Plantag. Es ist bewiesen: Fehlt so etwas, dann fehlt bei jeder anderen Reihenfolge mindestens gleich viel. Bei gleicher Frist kommt Pflicht zuerst, dann der höhere Wert.</p><p><b>Zurückschieben.</b> Danach rückt jede verteilte Stunde so spät wie möglich an ihre Frist. Was vorn stehen bleibt, ist echte Reserve. Fehlende Stunden werden nach der Frist aus dem Rest nachgeholt.</p><p><b>Bild.</b> Der Fluss ist so breit wie alles Freie minus alles bis dahin Fällige. Ein rotes, rissiges Bett zeigt einen Rückstand. Seen haben die Fläche ihres offenen Bedarfs, jede Linie zu ihnen steht für gleich viele Stunden und folgt einer Potentialströmung aus Quellen und Senken. Je zerklüfteter ein Ufer, desto mehr Schritte dort haben keine Schätzung.</p><p><b>Grenzen.</b> Beginntage werden beachtet: Ist der Fluss breit und ein See trotzdem rissig, liegt der Beginn so spät, dass die Stunden davor schon verstrichen sind. Wartezeiten auf andere Schritte sind nicht eingerechnet. Schritte ohne Schätzung zählen mit null Stunden und stehen im Nebel.</p>`}
 else if(R.art==='geld'){
  satz=R.bedarf>EPS?`${R.vergangen?`In diesem Zeitraum haben erledigte Schritte ${fE(bereich?bed:R.bedarf)} gekostet`:`Bis ${bis} ${bereich?'braucht der Bereich '+bereich:'fließen'} ${fE(bereich?bed:R.bedarf)}${bereich?'':' ab'}`}${erster?`, am meisten für „${erster.titel}“ mit ${fE(erster.bedarf)}`:''}. Einnahmen kennt der Plan nicht, deshalb steht hier keine Reserve.`:'In diesem Zeitraum sind keine Kosten eingetragen.';
  const g=R.S.reduce((b,n,j)=>n>R.S[b]?j:b,0);if(R.bedarf>EPS)werte.push(['Kosten',fE(bereich?bed:R.bedarf)],['Schritte mit Kosten',fN(E.length)],['Teuerster Abschnitt',fE(R.S[g]),zeit(R.ab[g])],['Ohne Termin',fE(R.ohne.filter(nur).reduce((a,s)=>a+s.kosten,0)),'Kosten von Schritten ohne Frist und Plantag']);
  if(S.length)gr.push({titel:'Wohin das Geld fließt',farbe:f.gold,max:6,zeilen:S.map(seeZeile)});if(E.length)gr.push({titel:'Einzelne Posten',farbe:f.gold,max:6,zeilen:E.slice().sort((a,b)=>b.h-a.h).map(schrittZeile)});if(R.bedarf>EPS)gr.push({titel:'Nach Abschnitt',farbe:f.gold,max:5,zeilen:R.ab.filter(a=>R.S[a.j]>EPS).map(abZeile)});
  if(!R.bedarf)leer='Kosten trägst du im Eintrag eines Schritts ein. Dann fließt hier, was er kostet.';
  rechnung=h`<p>Gezählt werden die Kosten, die an ${R.vergangen?'erledigten Schritten stehen, am Tag des Abschlusses':'offenen Schritten stehen, am Tag der Frist oder am Plantag. Überfälliges zählt in den ersten Abschnitt'}.</p><p>Der Fluss wächst mit jeder Ausgabe: Seine Breite ist die Summe bis zu diesem Tag. Die Fläche eines Sees ist der Betrag, der in dieses Ziel fließt.</p>`}
 else{
  satz=R.bedarf>EPS?`Vom ${fD(R.von)} bis ${bis} sind ${stdH(bereich?bed:R.bedarf)} erfasst${bereich?' für '+bereich:R.soll>EPS?`, frei waren ${stdH(R.soll)}`:''}.${erster?` Am meisten floss in „${erster.titel}“ mit ${stdH(erster.bedarf)}.`:''}`:`Vom ${fD(R.von)} bis ${bis} ist keine Zeit erfasst.`;
  if(R.bedarf>EPS){werte.push(['Erfasst',stdH(bereich?bed:R.bedarf)],['Waren frei',stdH(R.soll),'Stunden, die für diese Tage eingetragen sind'],['Schritte',fN(E.length)],['Ziele',fN(S.length)]);gr.push({titel:'Wohin die Zeit floss',farbe:f.frei,max:7,zeilen:S.map(seeZeile)},{titel:'Nach Abschnitt',farbe:f.frei,max:5,zeilen:R.ab.map(abZeile)})}
  else leer=P.on('timer')?'Sobald du Zeit an einem Schritt buchst, fließt sie hier in sein Ziel.':'Die Zeiterfassung ist ausgeschaltet. Unter „Funktionen“ kannst du sie einschalten.';
  rechnung=h`<p>Gezählt wird jede Minute, die in diesem Zeitraum an einem Schritt gebucht ist. Jeder Zufluss ist ein Abschnitt, der Fluss wächst mit der Summe.</p><p>Die Fläche eines Sees ist die Zeit, die in dieses Ziel geflossen ist. „Waren frei“ sind die Stunden, die du für dieselben Tage eingetragen hast. Der Vergleich gilt mit deinen heutigen Einstellungen.</p>`}
 dazu();return{satz:satz.trim(),werte,knoepfe,gruppen:gr,leer,rechnung}}

Linsen.dazu({id:'wasser',name:'Ressourcen',frage:'Was speist deinen Plan?',koerper:'ikosaeder',farbe:'frei',zeichen:'M12 2.4Q18.6 10.6 18.6 15a6.6 6.6 0 0 1-13.2 0Q5.4 10.6 12 2.4ZM9 15.4a3 3 0 0 0 2.6 2.7',
 wert(K){if(K.bis<K.heute)return'';const v=W.vorrat(K),leer=!K.abschnitte.some(a=>a.stunden>0)&&!K.offene.length;return leer?'':(v>EPS?'+':v<-EPS?'−':'')+fN(Math.abs(v),Math.abs(v)<10?1:0)+'\u00a0h'},
 rechne:K=>W.rechne(K),baue,male,tafel,
 regeln:'Oben entspringt je Abschnitt ein Zufluss aus deinen freien Stunden. Der Fluss läuft von links nach rechts durch den Zeitraum und ist so breit wie die Stunden, die bis dahin übrig sind. Jeder See ist ein Ziel: Seen mit früher Frist liegen links, solche mit später rechts. Ein See ist so groß wie sein offener Bedarf. Rote Risse zeigen, wo bis zur Frist Stunden fehlen.'})}
