'use strict';
/* Linse „Bruchzonen“: der Plan als gespannte Platte aus schwarzem Glas.
   Waagerecht die Zeit, senkrecht die Lebensbereiche. Jeder offene Schritt ist eine Scherbe (Laguerre-Zelle), seine Spannung hat benennbare Gründe.
   Wo sich Spannung häuft, bricht die Platte entlang der Zellgrenzen. Zonen sind Gipfel des Spannungsfelds mit hoher Persistenz.
   Aufbau: spannungen() Gründe, lage() Plätze, analyse() Feld und Zonen, bruchnetz() Risse, dann baue und male. Rechnet in festen Einheiten (BR × HO), damit die Zahl der Zonen nicht von der Bildgröße abhängt. */
{
const M=Mathe,{h,pl,fN,fD,fDk,addD,diffD}=P,{clamp,mix,rng,hash,TAU}=M;
const BR=1000,HO=880,SX=46,SY=42; /* Platte in Einheiten, Bandbreite des Felds */
const AB=3,PERS=1.2,PROM=.3,TRAG=3;     /* ab dieser Spannung bricht die Platte, Mindesthöhe eines eigenen Gipfels: absolut und als Anteil; ab so vielen Folgeschritten gilt ein Gelenk als tragend */

/* ==================== Gründe ==================== */
/* hart: für sich allein ein Bruchgrund. Die übrigen verstärken nur. satz(n): Nebensatz für n Schritte */
const zahl=(n,e,m)=>n===1?`einer ${e}`:`${n} ${m}`;
const GRUND={
 ueber:{kurz:'überfällig',name:'Überfällig',satz:n=>zahl(n,'überfällig ist','überfällig sind')},
 verpasst:{kurz:'Tag vorbei',name:'Geplanter Tag vorbei',satz:n=>`bei ${n===1?'einem':n} der geplante Tag vorbei ist`},
 verschoben:{kurz:'verschoben',name:'Mehrfach verschoben',satz:n=>zahl(n,'mehrfach verschoben wurde','mehrfach verschoben wurden')},
 mehr:{kurz:'länger als geschätzt',name:'Länger als geschätzt',satz:n=>zahl(n,'länger dauert als geschätzt','länger dauern als geschätzt')},
 spaet:{kurz:'warten auf Verspätetes',name:'Wartet auf Verspätetes',satz:n=>zahl(n,'auf Verspätetes wartet','auf Verspätetes warten')},
 voll:{kurz:'überbucht',name:'Zeitraum überbucht',satz:()=>'die freien Stunden nicht reichen'},
 puffer:{kurz:'ohne Spielraum',name:'Kein Spielraum mehr',satz:n=>`bei ${n===1?'einem':n} die Zeit bis zur Frist nicht reicht`},
 bald:{kurz:'bald fällig',name:'Fällig in 7 Tagen',satz:n=>zahl(n,'bald fällig ist','bald fällig sind'),weich:1},
 wartet:{kurz:'warten auf Offenes',name:'Wartet auf Offenes',satz:n=>zahl(n,'auf Offenes wartet','auf Offenes warten'),weich:1},
 ohneh:{kurz:'ohne Schätzung',name:'Frist nah, keine Schätzung',satz:n=>`bei ${n===1?'einem':n} die Schätzung fehlt`,weich:1},
 last:{kurz:'tragend',name:'Trägt andere Schritte',satz:n=>`an ${n===1?'einem':n} viel anderes hängt`,weich:1}};
const zr=l=>l.a===l.b?fDk(l.a):fDk(l.a)+' bis '+fDk(l.b),ZT=new Map(),fz=x=>{const k=Math.round(x*10);let t=ZT.get(k);if(t===undefined){if(ZT.size>4e3)ZT.clear();ZT.set(k,t=fN(k/10,1))}return t},std=x=>fz(x)+' h',tage=n=>pl(n,'Tag','Tage');

/* Vorgängernetz aus allen offenen Schritten. Etappen und Ziele, auf die jemand wartet, sind eigene Knoten; alles ohne Vorgänger hängt am Startknoten 0.
   Gelenkpunkte dieses Netzes sind tragende Schritte: Ohne sie zerfällt es. */
function netz(K){
 const nr=new Map(),ids=[null],an=id=>{let k=nr.get(id);if(k===undefined){nr.set(id,k=ids.length);ids.push(id)}return k},nach=[[]],E=[],offen=new Set(K.offene.map(s=>s.id));
 const kante=(a,b)=>{(nach[a]=nach[a]||[]).push(b);E.push([a,b])},hat=new Set();
 for(const s of K.offene)an(s.id);
 const behaelter=new Set();
 for(const s of K.offene)for(const v of s.wartet){const a=an(v),b=an(s.id);if(a===b)continue;kante(a,b);hat.add(b);
  if(!offen.has(v)&&!behaelter.has(v)){behaelter.add(v);const x=P.it(v);if(x)for(const k of P.leaves(x))if(offen.has(k.id)&&k.id!==s.id){kante(an(k.id),a);hat.add(a)}}}
 const n=ids.length,mit=new Set(E.flat());for(const k of mit)if(!hat.has(k))E.push([0,k]);
 const G=new Set(M.gelenke(n,E).punkte),folge=new Map(),direkt=new Map();
 for(const s of K.offene){const a=nr.get(s.id);if(!nach[a])continue;const da=new Set([a]),Q=[a],r=[];for(let i=0;i<Q.length;i++)for(const b of nach[Q[i]]||[])if(!da.has(b)){da.add(b);Q.push(b);if(offen.has(ids[b]))r.push(ids[b])}folge.set(s.id,r);
  direkt.set(s.id,[...new Set(nach[a].flatMap(b=>offen.has(ids[b])?[ids[b]]:(nach[b]||[]).map(c=>ids[c]).filter(c=>offen.has(c)&&c!==s.id)))])}
 return{folge,direkt,gelenk:new Set([...G].filter(k=>k&&offen.has(ids[k])).map(k=>ids[k]))}}

/* Bedarf je Abschnitt: offene Stunden der Schritte, die dort liegen, gegen die freien Stunden */
function lasten(K){
 const L=K.abschnitte.map(a=>({...a,frei:Math.max(0,a.stunden-a.gebucht),bedarf:0,ohne:0,n:0,max:0}));
 for(const s of K.offene){const j=s.datum?K.in(s.datum):-1;if(j<0)continue;L[j].n++;if(!s.h)L[j].ohne++;L[j].bedarf+=s.rest;L[j].max=Math.max(L[j].max,s.rest)}
 for(const l of L){l.vorbei=l.b<K.heute;l.voll=!l.vorbei&&l.bedarf>l.frei+.05;l.grad=l.voll?Math.min(3,l.bedarf/Math.max(.5,l.frei)):0}
 return L}

function spannungen(K,N,L){
 const schaetzt=K.offene.some(s=>s.h>0),r=new Map();
 /* Was fast alle trifft, ist keine Stelle, sondern der ganze Plan. Darum zählen Spielraum und Überbuchung je Schritt weniger, je verbreiteter sie sind (ab 30 %, erst ab 10 Fällen, höchstens auf 35 %). */
 const selten=(n,von)=>n<10||!von?1:clamp(1-(n/von-.3)/.7*.65,.35,1),PU=new Map(K.offene.map(s=>[s.id,s.ueber?null:P.s.puffer(s.x)])),pn=[...PU.values()].filter(p=>p!==null),fp=selten(pn.filter(p=>p<0).length,pn.length);
 const da=K.offene.filter(s=>!s.ueber&&s.datum&&s.rest>0&&K.in(s.datum)>=0),fv=selten(da.filter(s=>L[K.in(s.datum)].voll).length,da.length);
 for(const s of K.offene){const G=[],dazu=(art,p,text)=>G.push({art,p:Math.round(p*10)/10,text,hart:!GRUND[art].weich});
  const bis=s.frist?diffD(K.heute,s.frist):null,j=s.datum?K.in(s.datum):-1,l=j>=0?L[j]:null;
  if(s.ueber)dazu('ueber',3+2*Math.min(1,-bis/28),`${tage(-bis)} überfällig`);
  else{
   if(s.verpasst)dazu('verpasst',1.5,`geplanter Tag ${fDk(s.plan)} vorbei`);
   if(s.bald)dazu('bald',2-bis/6,bis===0?'heute fällig':bis===1?'morgen fällig':`fällig in ${bis} Tagen`);
   if(l&&l.voll&&s.rest>0)dazu('voll',Math.min(3,1+2*(l.grad-1))*(.4+.6*s.rest/l.max)*fv,`${zr(l)} überbucht: ${std(l.bedarf)} nötig, ${std(l.frei)} frei`);
   const p=PU.get(s.id);if(p!==null&&p<0)dazu('puffer',(1.5+Math.min(1.5,-p/20))*fp,`${tage(-p)} zu wenig bis zur Frist`)}
  if(s.verschoben>=2)dazu('verschoben',Math.min(2.6,1+.4*(s.verschoben-2)),`${s.verschoben}-mal verschoben`);
  if(s.mehr){const q=s.min/60/s.h;dazu('mehr',clamp(1+(q-1.5)*.7,1,2),`${std(s.min/60)} gebraucht, ${std(s.h)} geschätzt`)}
  const V=s.wartet.map(id=>P.it(id)).filter(Boolean),spaet=V.filter(v=>P.late(v)||v.e&&s.frist&&v.e>s.frist);
  if(spaet.length)dazu('spaet',2,`wartet auf „${spaet[0].t}“${P.late(spaet[0])?', überfällig':', endet erst am '+fDk(spaet[0].e)}`);
  else if(V.length)dazu('wartet',.5,V.length===1?`wartet auf „${V[0].t}“`:`wartet auf ${V.length} offene Schritte`);
  if(schaetzt&&!s.h&&bis!==null&&bis>=0&&bis<=14)dazu('ohneh',1,'keine Schätzung kurz vor der Frist');
  const n=N.folge.get(s.id)?.length||0;if(G.some(g=>g.hart)&&n>=TRAG&&N.gelenk.has(s.id))dazu('last',Math.min(2,.4+.2*n),`${n} spätere Schritte hängen daran`);
  G.sort((a,b)=>b.p-a.p);r.set(s.id,{T:Math.round(G.reduce((a,g)=>a+g.p,0)*10)/10,G,hart:G.some(g=>g.hart)})}
 return{von:r,schaetzt,eng:pn.filter(p=>p<0).length,engVon:pn.length}}

/* ==================== Plätze auf der Platte ==================== */
/* Drei Teile: links „vor heute“ (Tage überfällig, logarithmisch), Mitte der Zeitraum, rechts „ohne Datum“. Zeilen sind Lebensbereiche, höher bei mehr Schritten. */
function lage(K,von){
 const jetzt=K.von===K.heute,S=[];let davor=0,danach=0;
 for(const s of K.offene){const t=von.get(s.id),o={s,id:s.id,i:s.i,T:t.T,G:t.G,hart:t.hart};
  if(!s.datum){if(!jetzt)continue;o.teil='ohne'}else if(jetzt&&s.datum<K.heute)o.teil='alt';else if(K.in(s.datum)>=0)o.teil='zeit';else{s.datum<K.von?davor++:danach++;continue}
  S.push(o)}
 const na=S.filter(o=>o.teil==='alt').length,no=S.filter(o=>o.teil==='ohne').length,L=30,TE={};
 const wa=na?clamp(90+24*Math.sqrt(na),130,270):0,wo=no?clamp(74+22*Math.sqrt(no),112,230):0;let x=0;
 if(wa){TE.alt={x0:0,x1:wa};x=wa+L}TE.zeit={x0:x,x1:BR-(wo?wo+L:0)};if(wo)TE.ohne={x0:BR-wo,x1:BR};
 const zahl=K.bereiche.map((_,i)=>S.filter(o=>o.i===i).length),g=zahl.map(n=>1.6+Math.sqrt(n)),sg=g.reduce((a,b)=>a+b,0);let y=0;const Z=g.map((v,i)=>{const z={i,y0:y,y1:y+=HO*v/sg,n:zahl[i]};return z});
 const alt=Math.max(14,...S.filter(o=>o.teil==='alt').map(o=>diffD(o.s.datum,K.heute))),zl=new Map();
 for(const o of S.slice().sort((a,b)=>(a.s.datum||'~').localeCompare(b.s.datum||'~')||hash(a.id)-hash(b.id))){
  const t=TE[o.teil],z=Z[o.i],r=26,k=o.teil+o.i,n=(zl.get(k)||0)+1;zl.set(k,n);const b=t.x1-t.x0-2*r,v=(n*M.PHI+o.i*.37)%1;
  o.x=t.x0+r+b*(o.teil==='zeit'?(diffD(K.von,o.s.datum)+.5)/K.span:o.teil==='alt'?1-Math.log(1+diffD(o.s.datum,K.heute))/Math.log(1+alt)*.97:(n*.7548777+.2)%1);
  const rz=Math.min(24,(z.y1-z.y0)*.24);o.y=mix(z.y0+rz,z.y1-rz,v);o.x0=o.x;o.ax=t.x0+r*.8;o.bx=t.x1-r*.8;o.ay=z.y0+rz*.7;o.by=z.y1-rz*.7}
 /* Überlappende Punkte weichen aus: vor allem senkrecht in ihrer Zeile, waagerecht nur wenig, damit das Datum stimmt */
 const n=S.length,belegt=new Set(S.flatMap(o=>[-1,0,1].map(k=>Math.floor(o.x0/40)+k))).size*40,D=clamp(.76*Math.sqrt(Math.min(BR,belegt)*HO/Math.max(1,n)),16,58);
 const O=S.slice().sort((a,b)=>a.x0-b.x0);/* nach Datum geordnet: wer weit weg liegt, muss nicht geprüft werden */
 for(let r=0;r<46;r++){for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=O[i],b=O[j];if(b.x0-a.x0>D+44)break;const dx=b.x-a.x,dy=b.y-a.y;if(dx>D||dx<-D||dy>D||dy<-D)continue;let d=Math.hypot(dx,dy);if(d>=D)continue;const w=d<.01?hash(a.id+b.id)%628/100:Math.atan2(dy,dx),f=(D-d)*.5;
   const ux=Math.cos(w)*f*.4,uy=(Math.sin(w)||.2)*f;a.x-=ux;b.x+=ux;a.y-=uy;b.y+=uy}
  for(const o of S){o.x=clamp(mix(o.x,o.x0,.12),Math.max(o.ax,o.x0-28),Math.min(o.bx,o.x0+28));o.y=clamp(o.y,o.ay,o.by)}}
 /* Was am Rand trotzdem aufeinander liegt, rückt um einen festen kleinen Betrag auseinander */
 for(let i=0;i<n;i++)for(let j=0;j<i;j++)if(Math.hypot(O[i].x-O[j].x,O[i].y-O[j].y)<9){O[i].x+=9*Math.cos(i*M.GOLD);O[i].y=clamp(O[i].y+9*Math.sin(i*M.GOLD),O[i].ay-6,O[i].by+6)}
 return{S,TE,Z,davor,danach,alt}}

/* ==================== Zellen ==================== */
/* Laguerre-Zellen (gewichtetes Voronoi) wie Mathe.voronoi, aber mit Gitter und Abbruch, sobald kein Nachbar mehr schneiden kann: rund zehnmal schneller. */
function zellen(Q,B,G){
 const n=Q.length,g=52,nx=Math.ceil((B.x1-B.x0)/g)+1,ny=Math.ceil((B.y1-B.y0)/g)+1,K=Array.from({length:nx*ny},()=>[]),gm=Math.max(0,...G);
 const cx=p=>clamp(Math.floor((p.x-B.x0)/g),0,nx-1),cy=p=>clamp(Math.floor((p.y-B.y0)/g),0,ny-1);Q.forEach((p,i)=>K[cy(p)*nx+cx(p)].push(i));
 return Q.map((p,i)=>{let V=[[B.x0,B.y0,-1],[B.x1,B.y0,-1],[B.x1,B.y1,-1],[B.x0,B.y1,-1]],R=1/0;const ix=cx(p),iy=cy(p);
  for(let r=0;r<nx+ny&&V.length;r++){const nah=(r-1)*g;if(r>1&&nah>0&&(nah*nah-gm)/(2*nah)>R)break;const L=[];
   for(let y=iy-r;y<=iy+r;y++)if(y>=0&&y<ny)for(let x=ix-r;x<=ix+r;x+=(y===iy-r||y===iy+r)?1:2*r||1)if(x>=0&&x<nx)for(const j of K[y*nx+x])if(j!==i)L.push(j);
   L.sort((a,b)=>(Q[a].x-p.x)**2+(Q[a].y-p.y)**2-(Q[b].x-p.x)**2-(Q[b].y-p.y)**2||a-b);
   for(const j of L){const q=Q[j],ax=q.x-p.x,ay=q.y-p.y,l=ax*ax+ay*ay;if(!l)continue;const c=(l+G[i]-G[j])/2+p.x*ax+p.y*ay,f=V.map(v=>v[0]*ax+v[1]*ay-c);if(f.every(w=>w<=0))continue;const N=[];
    for(let k=0;k<V.length;k++){const a=V[k],m=(k+1)%V.length,b=V[m],fa=f[k],fb=f[m],s=()=>{const t=fa/(fa-fb);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};if(fa<=0){N.push(a);if(fb>0)N.push([...s(),j])}else if(fb<=0)N.push([...s(),a[2]])}
    V=N}
   R=0;for(const v of V)R=Math.max(R,Math.hypot(v[0]-p.x,v[1]-p.y))}
  return V})}

/* ==================== Feld und Zonen ==================== */
const analyse=K=>P.memo(['bruch',K.von,K.span,K.reihe].join('|'),()=>{
 const N=netz(K),L=lasten(K),{von,schaetzt,eng,engVon}=spannungen(K,N,L),La=lage(K,von),{S,TE,Z}=La,r=rng(20270101);
 /* Grundpunkte füllen die leere Fläche mit ruhigen Zellen. „leer“ heißt: außerhalb der Platte oder in der Fuge zwischen zwei Teilen */
 const Q=S.map((o,i)=>{o.nr=i;return{x:o.x,y:o.y,o}}),g=clamp(1.02*Math.sqrt(BR*HO/(S.length*.55+190)),46,66),frei=(x,y,d)=>{for(const q of Q)if(Math.abs(q.x-x)<d&&Math.abs(q.y-y)<d&&Math.hypot(q.x-x,q.y-y)<d)return false;return true};
 for(let y=g*.32,k=0;y<HO;y+=g*.86,k++)for(let x=g*(k%2?.3:.8);x<BR;x+=g){const a=x+(r()-.5)*g*.62,b=y+(r()-.5)*g*.62;if(a<10||a>BR-10||b<8||b>HO-8)continue;if(Object.values(TE).some(t=>a>t.x0+9&&a<t.x1-9)&&frei(a,b,g*.74))Q.push({x:a,y:b})}
 const leer=(x,y)=>Q.push({x,y,leer:true});for(let x=-20;x<=BR+20;x+=g*.6){leer(x+(r()-.5)*14,-16-r()*12);leer(x+(r()-.5)*14,HO+16+r()*12)}for(let y=0;y<=HO;y+=g*.6){leer(-17-r()*12,y+(r()-.5)*14);leer(BR+17+r()*12,y+(r()-.5)*14)}
 for(const t of[TE.alt&&(TE.alt.x1+TE.zeit.x0)/2,TE.ohne&&(TE.ohne.x0+TE.zeit.x1)/2])if(t)for(let y=2;y<HO;y+=19)leer(t+(r()-.5)*5,y+(r()-.5)*6);
 /* Gewicht der Zelle: offene Stunden. Der Kreis darf den nächsten Nachbarn nie erreichen, sonst läge ein Punkt außerhalb seiner Zelle. */
 const G=Q.map((q,i)=>{if(!q.o)return 0;let d=1/0;for(let j=0;j<Q.length;j++)if(j!==i)d=Math.min(d,Math.hypot(Q[j].x-q.x,Q[j].y-q.y));return Math.min(.46*d,7+7*Math.sqrt(q.o.s.rest))**2});
 const V=zellen(Q,{x0:-60,y0:-60,x1:BR+60,y1:HO+60},G),n=Q.length;
 /* Kerndichte: Jeder Schritt drückt mit seiner Spannung auf die Umgebung. Ein einzelner Schritt hat an seinem Platz genau seine eigene Spannung. */
 const last=S.filter(o=>o.T>0),feld=(x,y)=>{let s=0;for(const o of last){const u=(o.x-x)/SX;if(u>4||u<-4)continue;const v=(o.y-y)/SY,q=u*u+v*v;if(q<16)s+=o.T*Math.exp(-.5*q)}return s},F=Q.map(q=>q.leer?0:feld(q.x,q.y));
 const E=[];V.forEach((v,i)=>v.forEach(e=>{if(e[2]>i&&!(Q[i].leer||Q[e[2]].leer))E.push([i,e[2]])}));
 /* Gipfel mit hoher Persistenz sind Zonen, der Rest ist Rauschen. Jeder Knoten gehört zum kleinsten bedeutsamen Gipfelgebiet, das ihn enthält. */
 const grund=M.quantil(F.filter((_,i)=>!Q[i].leer),.5); /* Grundspannung: Median über die ganze Platte. In einem ruhigen Plan nahe 0 */
 const gi=M.persistenz(F,E).filter(p=>p.geburt>=AB&&p.pers>=Math.max(PERS,PROM*(p.geburt-grund))).sort((a,b)=>b.glieder.length-a.glieder.length),wem=new Int32Array(n).fill(-1);gi.forEach((p,k)=>{for(const i of p.glieder)wem[i]=k});
 const NB=Array.from({length:n},()=>[]);for(const[a,b]of E){NB[a].push(b);NB[b].push(a)}
 let zonen=gi.map((p,k)=>{const st=Math.max(AB,p.tod,grund+.5*(p.geburt-grund)),d=new Set([p.i]),W=[p.i];for(let a=0;a<W.length;a++)for(const j of NB[W[a]])if(!d.has(j)&&wem[j]===k&&F[j]>=st){d.add(j);W.push(j)}
  const S2=W.map(i=>Q[i].o).filter(o=>o&&o.T>=1).sort((a,b)=>b.T-a.T||a.id.localeCompare(b.id));return{gipfel:p.i,x:Q[p.i].x,y:Q[p.i].y,hoehe:p.geburt,pers:p.pers,stufe:st,zellen:d,schritte:S2,summe:S2.reduce((a,o)=>a+o.T,0)}})
  .filter(z=>z.summe>=AB-.05&&z.schritte.some(o=>o.hart)).sort((a,b)=>b.summe-a.summe); /* die eigenen Schritte müssen die Zone tragen, nicht nur Druck von nebenan */
 zonen.forEach((z,k)=>{for(const o of z.schritte)o.zone=z;z.liste=K.reihe<0?z.schritte:z.schritte.filter(o=>o.i===K.reihe)});
 if(K.reihe>=0){const su=z=>z.liste.reduce((a,o)=>a+o.T,0);zonen=zonen.filter(z=>z.liste.length).sort((a,b)=>su(b)-su(a))}
 zonen.forEach((z,k)=>{z.nr=k+1;z.id='z'+z.nr;benenne(z,K,S)});
 return{S,TE,Z,L,Q,V,F,E,NB,N,zonen,schaetzt,eng,engVon,grund,davor:La.davor,danach:La.danach,feld}});

/* Name aus Bereich und Zeit, gewichtet mit der Spannung */
function benenne(z,K,S){
 const b=new Map(),l=z.schritte;for(const o of l)b.set(o.i,(b.get(o.i)||0)+o.T);const ord=[...b].sort((a,c)=>c[1]-a[1]);
 z.i=ord[0][0];z.wo=K.namen[ord[0][0]]+(ord[1]&&ord[1][1]>=.36*z.summe?' und '+K.namen[ord[1][0]]:'');
 const d=l.filter(o=>o.s.datum).sort((a,c)=>a.s.datum.localeCompare(c.s.datum)),s=d.reduce((a,o)=>a+o.T,0),bei=q=>{let a=0;for(const o of d){a+=o.T;if(a>=q*s)return o.s.datum}return d[d.length-1]?.s.datum};
 const mon=(x,j)=>P.MON[+x.slice(5,7)-1]+(j?' '+x.slice(0,4):''),J=K.heute.slice(0,4);
 if(s<.5*z.summe)z.wann='ohne Datum';else if(K.span<=84&&Math.abs(diffD(K.heute,bei(.5)))<=84)z.wann='um den '+fDk(bei(.5));
 else{const a=bei(.2),c=bei(.8);z.wann=a.slice(0,7)===c.slice(0,7)?'im '+mon(a,a.slice(0,4)!==J):mon(a,a.slice(0,4)!==c.slice(0,4))+' bis '+mon(c,c.slice(0,4)!==J||a.slice(0,4)!==c.slice(0,4))}
 z.name=z.wo+(/^(im|um|ohne)/.test(z.wann)?' ':', ')+z.wann;
 z.gruende=ursachen(z.liste,S);z.ueber=z.liste.filter(o=>o.s.ueber).length}
/* Woran es liegt: je Grund Zahl der Schritte und Summe der Punkte */
function ursachen(l,alle){const m=new Map();for(const o of l)for(const g of o.G){const e=m.get(g.art)||{art:g.art,n:0,p:0,l:[]};e.n++;e.p+=g.p;e.l.push(o);m.set(g.art,e)} /* In einer Zone zählt, was sie vom Rest unterscheidet: Häufigkeit hier gegen Häufigkeit auf der ganzen Platte */
 const wert=e=>{if(!alle)return e.p;const n=alle.filter(o=>o.G.some(g=>g.art===e.art)).length;return e.p*Math.min(2,e.n/l.length/(n/alle.length))**2};for(const e of m.values())e.w=wert(e);
 return[...m.values()].sort((a,b)=>!!GRUND[a.art].weich-!!GRUND[b.art].weich||b.w-a.w)}

/* ==================== Bruchnetz ==================== */
/* Zellgrenzen als Graph. Je Zone wächst vom Epizentrum aus ein Riss entlang des minimalen Spannbaums ihrer Schritte: Dijkstra sucht den Weg des geringsten Widerstands
   (kurz, gespannt, schon gebrochen). Jeder Schritt gibt seine Spannung an alle Kanten bis zum Epizentrum ab, darum wird der Riss dorthin breiter wie ein Fluss. */
const bruchnetz=(A,K)=>P.memo(['bruch-netz',K.von,K.span,K.reihe].join('|'),()=>{
 const{Q,V,F}=A,ecke=new Map(),EP=[],key=v=>Math.round(v[0]*50)*1e5+Math.round(v[1]*50),ek=v=>{const k=key(v);let i=ecke.get(k);if(i===undefined){ecke.set(k,i=EP.length);EP.push({x:v[0],y:v[1],k:[]})}return i};
 const KA=[],von=new Map(),Z=V.map((v,i)=>{if(Q[i].leer)return null;const ids=v.map(ek);return v.map((e,m)=>{const a=ids[m],b=ids[(m+1)%v.length],j=e[2];if(a===b)return null;const s=a<b?a*1e5+b:b*1e5+a;let k=von.get(s);
   if(k===undefined){von.set(s,k=KA.length);const rand=j<0||Q[j].leer,f=rand?F[i]*.8:(F[i]+F[j])/2;KA.push({a:Math.min(a,b),b:Math.max(a,b),i,j,rand,f,q:1-Math.exp(-f/4.5),l:Math.hypot(EP[a].x-EP[b].x,EP[a].y-EP[b].y),w:0,z:null});EP[a].k.push(k);EP[b].k.push(k)}
   return{k,vor:a<b,j}}).filter(Boolean)});
 for(const z of A.zonen){
  const P0=[z.gipfel,...z.schritte.filter(o=>o.T>=.8).map(o=>o.nr).filter(i=>i!==z.gipfel)],baum=M.spannbaum(P0.length,(a,b)=>Math.hypot(Q[P0[a]].x-Q[P0[b]].x,Q[P0[a]].y-Q[P0[b]].y)),NB=P0.map(()=>[]);for(const e of baum){NB[e.a].push(e.b);NB[e.b].push(e.a)}
  const drin=new Map(),spur=new Map();z.pfade=[];for(const e of Z[z.gipfel]){const k=KA[e.k];k.w=Math.max(k.w,z.hoehe*.8);k.z=z;k.kern=true;drin.set(k.a,-1);drin.set(k.b,-1)}
  const ord=[0],da=new Set(ord);for(let i=0;i<ord.length;i++)for(const j of NB[ord[i]].sort((a,b)=>a-b))if(!da.has(j)){da.add(j);ord.push(j)}
  for(const c of ord.slice(1)){const q=Q[P0[c]];let ziel=-1,best=-1;for(const e of Z[P0[c]])for(const v of[KA[e.k].a,KA[e.k].b]){if(KA[e.k].rand)continue;const d=Math.hypot(EP[v].x-z.x,EP[v].y-z.y)-.6*Math.hypot(EP[v].x-q.x,EP[v].y-q.y);if(d>best){best=d;ziel=v}}
   if(ziel<0)continue;if(!drin.has(ziel)){/* Dijkstra vom schon gebrochenen Netz aus */
    const D=new Map(),U=new Map(),H=[],rein=(d,v)=>{let i=H.push([d,v])-1;while(i){const p=i-1>>1;if(H[p][0]<=d)break;[H[p],H[i]]=[H[i],H[p]];i=p}},raus=()=>{const o=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let m=2*i+1;if(m>=H.length)break;if(m+1<H.length&&H[m+1][0]<H[m][0])m++;if(H[m][0]>=l[0])break;[H[m],H[i]]=[H[i],H[m]];i=m}}return o};
    for(const v of drin.keys()){D.set(v,0);rein(0,v)}let fertig=-1;while(H.length){const[d,v]=raus();if(d>D.get(v))continue;if(v===ziel){fertig=v;break}for(const k of EP[v].k){const e=KA[k];if(e.rand)continue;const w=e.a===v?e.b:e.a,nd=d+e.l/(.12+e.q);if(nd<(D.get(w)??1/0)){D.set(w,nd);U.set(w,k);rein(nd,w)}}}
    if(fertig<0)continue;for(let v=ziel;!drin.has(v);){const k=U.get(v),e=KA[k];spur.set(v,k);drin.set(v,1);v=e.a===v?e.b:e.a}}
   const t=(Q[P0[c]].o?.T||0),weg=[];for(let v=ziel;spur.has(v);){const k=spur.get(v),e=KA[k];e.w+=t;e.z=z;weg.push([k,e.a===v]);v=e.a===v?e.b:e.a}if(weg.length)z.pfade.push(weg)}}
 /* Stege: Das leichteste Netz zwischen den Epizentren (Spannbaum über denselben Graphen) zeigt, wo zwei Zonen zusammenwachsen würden */
 const z0=A.zonen;if(z0.length>1){const naechste=(quelle)=>{const D=new Map(),U=new Map(),H=[];let c=0;const rein=(d,v)=>{let i=H.push([d,v])-1;while(i){const p=i-1>>1;if(H[p][0]<=d)break;[H[p],H[i]]=[H[i],H[p]];i=p}},raus=()=>{const o=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let m=2*i+1;if(m>=H.length)break;if(m+1<H.length&&H[m+1][0]<H[m][0])m++;if(H[m][0]>=l[0])break;[H[m],H[i]]=[H[i],H[m]];i=m}}return o};
   for(const v of quelle){D.set(v,0);rein(0,v)}while(H.length&&c++<9e3){const[d,v]=raus();if(d>D.get(v))continue;for(const k of EP[v].k){const e=KA[k];if(e.rand)continue;const w=e.a===v?e.b:e.a,nd=d+(e.w?.02*e.l:e.l/(.25+e.q));if(nd<(D.get(w)??1/0)){D.set(w,nd);U.set(w,k);rein(nd,w)}}}return{D,U}};
  const tor=z0.map(z=>[...new Set(Z[z.gipfel].flatMap(e=>[KA[e.k].a,KA[e.k].b]))]),W=tor.map(naechste),dist=(i,j)=>Math.min(1e6,...tor[j].map(v=>W[i].D.get(v)??1e6));
  for(const e of M.spannbaum(z0.length,dist)){if(e.d>=1e6)continue;const{D,U}=W[e.a];let v=tor[e.b].reduce((p,q)=>(D.get(q)??1e9)<(D.get(p)??1e9)?q:p);while(U.has(v)){const k=U.get(v),q=KA[k];q.steg=true;v=q.a===v?q.b:q.a}}}
 /* Umriss je Zone: alle Kanten, hinter denen eine fremde Zelle liegt, zu Ringen verkettet */
 for(const z of A.zonen){const ab=new Map();for(const i of z.zellen)for(const e of Z[i]||[])if(!z.zellen.has(e.j)){const k=KA[e.k],s=e.vor?k.a:k.b;(ab.get(s)||ab.set(s,[]).get(s)).push(e)}
  z.ringe=[];for(const[s,l]of ab)while(l.length){const r=[];let v=s,e;while((e=ab.get(v)?.pop())){r.push(e);v=e.vor?KA[e.k].b:KA[e.k].a;if(v===s)break}if(r.length>2)z.ringe.push(r)}}
 return{EP,KA,Z}});

/* ==================== Verästelung ==================== */
/* Lichtenberg-Figur: diffusionsbegrenztes Wachstum. Teilchen irren zufällig umher und bleiben haften, wo sie den Riss oder einen Ast berühren.
   So entstehen Bäume mit der fraktalen Dimension 1,71, wie bei einer Entladung in Glas. K: Startpunkte [x,y] in Teilchengrößen, n Teilchen. V[i] ist das Teilchen, an dem i haftet, W[i] zählt, was an ihm hängt. */
const COS=new Float32Array(1024),SIN=new Float32Array(1024);for(let i=0;i<1024;i++){COS[i]=Math.cos(TAU*i/1024);SIN[i]=Math.sin(TAU*i/1024)}
function wuchs(K,n,saat){
 const r=rng(saat),G=640,m=G/2,GA=G>>2,GB=G>>4,Z=new Int32Array(G*G).fill(-1),A=new Uint8Array(GA*GA),B=new Uint8Array(GB*GB),N=n+K.length,XX=new Float32Array(N),YY=new Float32Array(N),V=new Int32Array(N).fill(-1);let R=1,k=0;
 const ein=(x,y,v)=>{const gx=x+m|0,gy=y+m|0;if(gx<20||gy<20||gx>G-20||gy>G-20)return;XX[k]=x;YY[k]=y;V[k]=v;Z[gy*G+gx]=k++;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){A[((gy>>2)+q)*GA+(gx>>2)+p]=1;B[((gy>>4)+q)*GB+(gx>>4)+p]=1}R=Math.max(R,Math.hypot(x,y))};
 for(const[x,y]of K)ein(x,y,-1);const k0=k;let z=0;
 while(k<k0+n&&R<m-24&&z<2.4e6){let i=r()*1024|0,x=(R+3)*COS[i],y=(R+3)*SIN[i];for(;;){z++;const d2=x*x+y*y;i=r()*1024|0;if(d2>(R+5)*(R+5)){const d=Math.sqrt(d2);if(d>R*2.4+40)break;const s=d-R-2;x+=s*COS[i];y+=s*SIN[i];continue}
   const gx=x+m|0,gy=y+m|0;if(gx<2||gy<2||gx>G-3||gy>G-3)break;if(!B[(gy>>4)*GB+(gx>>4)]){x+=15*COS[i];y+=15*SIN[i];continue}if(!A[(gy>>2)*GA+(gx>>2)]){x+=3.6*COS[i];y+=3.6*SIN[i];continue}
   let b=-1,bd=1.1;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){const j=Z[(gy+q)*G+gx+p];if(j>=0){const u=XX[j]-x,v=YY[j]-y,e=Math.sqrt(u*u+v*v);if(e<bd){bd=e;b=j}}}
   if(b>=0){const e=bd||1;ein(XX[b]+(x-XX[b])/e,YY[b]+(y-YY[b])/e,b);break}
   x+=1.2*COS[i];y+=1.2*SIN[i]}}
 const W=new Int32Array(k).fill(1);for(let i=k-1;i>=k0;i--)if(V[i]>=0)W[V[i]]+=W[i];
 return{X:XX,Y:YY,V,W,k0,n:k}}

/* ==================== Bild: feste Schichten ==================== */
const SCHRIFT=(g,n,fett=500)=>{g.font=`${fett} ${n}px "JetBrains Mono",Zeichen,monospace`};
/* Sammelt Lichtpunkte nach Farbe und Stärke und malt sie in einem Zug */
function punkte(){const T=new Map();return{leer(){T.clear()},setz(x,y,farbe,a,r=1){const q=Math.max(1,Math.min(12,Math.round(a*12))),k=farbe+'|'+q+'|'+r;let l=T.get(k);if(!l)T.set(k,l=[]);l.push(x,y)},
 male(g,fe=1){for(const[k,l]of T){const[f,a,r]=k.split('|');g.fillStyle=f;g.globalAlpha=a/12;const n=r*fe;g.beginPath();for(let i=0;i<l.length;i+=2)g.rect(l[i]-n/2,l[i+1]-n/2,n,n);g.fill()}g.globalAlpha=1}}}
const zug=(g,L,vor=true)=>{if(vor)for(let i=1;i<L.length;i++)g.lineTo(L[i][0],L[i][1]);else for(let i=L.length-2;i>=0;i--)g.lineTo(L[i][0],L[i][1])};
/* Läuft einen Linienzug in festem Schritt ab: f(x,y,nx,ny,weg) */
const ablauf=(L,schritt,f,start=0)=>{let rest=start,weg=0;for(let i=1;i<L.length;i++){const[ax,ay]=L[i-1],[bx,by]=L[i],l=Math.hypot(bx-ax,by-ay);if(!l)continue;const ux=(bx-ax)/l,uy=(by-ay)/l;while(rest<=l){f(ax+ux*rest,ay+uy*rest,-uy,ux,weg+rest);rest+=schritt}rest-=l;weg+=l}return weg};
/* Linienzug seitlich versetzt */
const versetzt=(L,d)=>L.map((p,i)=>{const a=L[Math.max(0,i-1)],b=L[Math.min(L.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[p[0]-(b[1]-a[1])/l*d,p[1]+(b[0]-a[0])/l*d]});

function baue(m,B,K){
 const A=m.A,R=m.R,f=Look.f,mob=B.mobil,eng=B.w<620,p0={x:mob?20:eng?92:100,y:mob?20:30},p1={x:B.w-(mob?7:16),y:B.h-(mob?34:60)},sx=(p1.x-p0.x)/BR,sy=(p1.y-p0.y)/HO,X=x=>p0.x+x*sx,Y=y=>p0.y+y*sy,s=Math.sqrt(sx*sy);
 Object.assign(m,{X,Y,s,p0,p1,mob,eng,lage:B.w+'x'+B.h,nah:null});
 const farbe=i=>f.bereich[i]||f.a,D=B.D;
 m.punkte=A.S.map(o=>({id:o.id,i:o.i,x:X(o.x),y:Y(o.y),r:o.T>=AB?4.5:o.T>0?3.4:2.6,titel:o.s.titel,o,get tip(){return o.s.titel+'\n'+K.namen[o.i]+(o.s.datum?', '+fD(o.s.datum):', ohne Datum')+(o.T?`\nSpannung ${fz(o.T)}: `+o.G.slice(0,3).map(g=>g.text).join(', '):'\nKeine Spannung')}}));
 m.nach=new Map(m.punkte.map(p=>[p.id,p]));
 /* Fraktale Kanten: Rauheit und Ausschlag folgen der Spannung (Hurst-Exponent 0,92 ruhig bis 0,42 zerklüftet) */
 for(const e of R.KA){const a=R.EP[e.a],b=R.EP[e.b],l=e.l*s,q=e.w?Math.max(.62,e.q):e.q;e.L=M.bruchlinie([X(a.x),Y(a.y)],[X(b.x),Y(b.y)],.92-.5*q,clamp(Math.ceil(Math.log2(Math.max(2,l/3.2))),1,5),hash(e.i+'/'+e.j),.05+.13*q)}
 const scherbe=A.V.map((v,i)=>{const z=R.Z[i];if(!z||z.length<3)return null;const p=new Path2D();z.forEach((e,k)=>{const L=R.KA[e.k].L;if(!k){const q=e.vor?L[0]:L[L.length-1];p.moveTo(q[0],q[1])}zug(p,L,e.vor)});p.closePath();return p});
 m.silhouette=new Path2D();for(const p of scherbe)if(p)m.silhouette.addPath(p);
 const zeile=y=>A.Z.findIndex(z=>y<z.y1),blass=o=>K.reihe>=0&&o!==K.reihe;

 /* Alle festen Schichten für eine Sicht {z Vergrößerung, x, y}. Beim Heranzoomen werden sie für den Ausschnitt neu und scharf gezeichnet. */
 m.schichten=v=>{const aus={},fe=1/Math.sqrt(v.z),zi=Math.min(5,Math.ceil(D*v.z)),neu=()=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(B.w*D));c.height=Math.max(1,Math.round((v.z===1?B.h:B.H)*D));const g=c.getContext('2d');g.setTransform(D*v.z,0,0,D*v.z,D*v.x,D*v.y);g.lineCap=g.lineJoin='round';return[c,g]};
 /* Schicht 1: ruhige Platte. Jede Scherbe trägt das Punktmuster ihres Bereichs, ruhige Grenzen sind feine Punkte. */
 {const[c,g]=neu(),P1=punkte();aus.platte=c;
  A.V.forEach((v,i)=>{const p=scherbe[i];if(!p)return;const q=A.Q[i],b=q.o?q.o.i:Math.max(0,zeile(q.y));g.globalAlpha=.78;g.fillStyle=f.dunkel;g.fill(p);
   const w=(q.o?.36+.4*(1-Math.exp(-q.o.T/4)):.2)*(A.zonen.length?1:1.7);g.globalAlpha=blass(b)?w*.4:w;/* Jede Scherbe liegt ein wenig anders: Das Muster ist je Zelle gedreht und verschoben, dadurch treten die Facetten hervor */
   const h0=hash(q.o?q.o.id:'g'+Math.round(q.x)+'/'+Math.round(q.y)),mu=Muster.fuellung(g,b,farbe(b),(mob?22:28)*zi,.72*fe),w0=((h0%1000)/1000-.5)*1.15,cw=Math.cos(w0)/zi,sw=Math.sin(w0)/zi;mu.setTransform(new DOMMatrix([cw,sw,-sw,cw,X(q.x),Y(q.y)]));g.globalAlpha*=.62+.76*((h0>>10)%100)/100;
   g.fillStyle=mu;g.fill(p);if(q.o){g.globalAlpha=.8;g.fillStyle=f.dunkel;g.beginPath();g.arc(X(q.x),Y(q.y),(mob?4:6)*fe,0,TAU);g.fill()}});
  g.globalAlpha=1;
  for(const e of R.KA){const st=e.q;if(e.rand){g.strokeStyle=f.a;g.lineWidth=fe*(1);g.globalAlpha=.34;g.beginPath();g.moveTo(e.L[0][0],e.L[0][1]);zug(g,e.L);g.stroke();
    /* Kante der Platte: ihre Dicke, nach unten versetzt */
    const u=Math.abs(e.L[0][0]-e.L[e.L.length-1][0])>2;if(u){g.globalAlpha=.16;g.beginPath();g.moveTo(e.L[0][0],e.L[0][1]+5);for(const q of e.L.slice(1))g.lineTo(q[0],q[1]+5);g.stroke()}}
   else if(st<.3)ablauf(e.L,mob?4.4:5.2,(x,y)=>P1.setz(x,y,f.kante,.6+.4*st),2.6)}
  P1.male(g,fe)}

 /* Schicht 2: das Licht. Haarrisse, Bruchadern, Streulicht auf dem Glas, Höhenlinien der Spannung. */
 {const[c,g]=neu(),P1=punkte(),r=rng(99);aus.licht=c;
  /* Höhenlinien des Felds, als Punktreihen */
  const nx=112,ny=98,F=M.dichte(A.S.filter(o=>o.T>0).map(o=>({x:o.x,y:o.y,g:o.T})),{x0:0,y0:0,x1:BR,y1:HO},nx,ny,SX,SY);
  for(const[st,a]of[[AB,.3],[AB*2,.42],[AB*3.4,.55]])for(const[x1,y1,x2,y2]of M.isolinien(F,nx,ny,{x0:0,y0:0,x1:BR,y1:HO},st)){const a1=[X(x1),Y(y1)],b1=[X(x2),Y(y2)];ablauf([a1,b1],3.6,(x,y)=>P1.setz(x,y,f.a,a),r()*3)}
  P1.male(g,fe);
  P1.leer();const wm=Math.max(15,...R.KA.map(e=>e.w)),rad=e=>Math.max(1.1,(mob?5:8.5)*Math.sqrt(e.w/wm));
  /* Verästelung: Aus den Rissen jeder Zone wachsen Bäume ins Glas, etwa ein Teilchen je Hundertstel Spannung */
  g.save();g.clip(m.silhouette);
  const vorrat=A.zonen.reduce((a,z,k)=>a+Math.min(k?1300:2200,100*z.summe),0),teil=Math.min(1,(mob?3200:6200)/vorrat);
  A.zonen.forEach((z,k)=>{const st=mob?1.35:1.9,K0=[],E2=new Set([...R.Z[z.gipfel].map(e=>e.k),...z.pfade.flatMap(w=>w.map(e=>e[0]))]);for(const i of E2)ablauf(R.KA[i].L,st,(x,y)=>K0.push([(x-X(z.x))/st,(y-Y(z.y))/st]));
   const D2=z.wuchs=z.wuchs?.lage===m.lage?z.wuchs:Object.assign(wuchs(K0,Math.round(Math.min(k?1300:2200,100*z.summe)*teil*(mob?.75:1)),hash(z.schritte[0].id)),{lage:m.lage}),x0=X(z.x),y0=Y(z.y),st2=[[0,2,.34,.55],[2,8,.5,.7],[8,40,.72,.9],[40,1e9,.95,1.25]];
   for(const[u,o,a,b]of st2){g.beginPath();for(let i=D2.k0;i<D2.n;i++){const w=D2.W[i],v=D2.V[i];if(w<=u||w>o)continue;g.moveTo(x0+D2.X[v]*st,y0+D2.Y[v]*st);g.lineTo(x0+D2.X[i]*st,y0+D2.Y[i]*st)}g.strokeStyle=o>40?f.hell:f.a;g.globalAlpha=a;g.lineWidth=fe*(b);g.stroke()}
   for(let i=D2.k0;i<D2.n;i++)if(D2.W[i]===1)P1.setz(x0+D2.X[i]*st,y0+D2.Y[i]*st,(i&3)?f.a:f.rot,.7,1.2)});
  P1.male(g,fe);P1.leer();g.restore();
  /* Haarrisse: jede gespannte Grenze öffnet sich ein wenig */
  g.lineCap='round';
  for(const e of R.KA){if(e.rand||e.w||e.q<.3)continue;const q=(e.q-.3)/.7;g.strokeStyle=f.dunkel;g.globalAlpha=.9;g.lineWidth=fe*(1.4+2*q);g.beginPath();g.moveTo(e.L[0][0],e.L[0][1]);zug(g,e.L);g.stroke();g.strokeStyle=f.a;g.lineWidth=fe*(.6+.5*q);g.globalAlpha=.24+.5*q;g.stroke()}
  /* Bruchadern: schwarze Fuge, helle Ränder, darin feine Fäden */
  for(const e of R.KA){if(!e.steg||e.w)continue;const q=clamp(e.q*1.4);g.strokeStyle=f.dunkel;g.globalAlpha=.9;g.lineWidth=fe*(3);g.beginPath();g.moveTo(e.L[0][0],e.L[0][1]);zug(g,e.L);g.stroke();g.strokeStyle=f.hell;g.lineWidth=fe*(.8+.4*q);g.globalAlpha=.34+.4*q;g.stroke();ablauf(e.L,2.2,(x,y,a,b)=>{const d=(r()+r()-1)*9;P1.setz(x+a*d,y+b*d,f.a,.25+.45*q)})}
  const adern=R.KA.filter(e=>e.w&&!e.rand).sort((a,b)=>a.w-b.w);
  for(const e of adern){const w=rad(e);g.globalAlpha=1;g.strokeStyle=f.dunkel;g.lineWidth=fe*(w+3);g.beginPath();g.moveTo(e.L[0][0],e.L[0][1]);zug(g,e.L);g.stroke()}
  P1.male(g,fe);const P2=punkte();
  for(const e of adern){const w=rad(e),n=Math.max(1,Math.round(w/1.5)),a=[X(R.EP[e.a].x),Y(R.EP[e.a].y)],b=[X(R.EP[e.b].x),Y(R.EP[e.b].y)];
   for(const v of[-1,1]){const L=versetzt(e.L,v*(w/2+.9));g.strokeStyle=f.a;g.lineWidth=fe*(.8);g.globalAlpha=.5;g.beginPath();g.moveTo(L[0][0],L[0][1]);zug(g,L);g.stroke()}
   for(let k=0;k<n;k++){const L=k?M.bruchlinie(a,b,.45,Math.max(2,Math.round(Math.log2(e.L.length-1))),hash(e.i+'/'+e.j+'/'+k),.07+.008*w).map((p,i,l)=>{const q=e.L[Math.round(i/(l.length-1)*(e.L.length-1))],t=.35;return[mix(q[0],p[0],t),mix(q[1],p[1],t)]}):e.L;
    g.strokeStyle=k?(k%3?f.rot:f.a):f.hell;g.lineWidth=fe*(k?.7:.9+w*.07);g.globalAlpha=k?.75:.95;g.beginPath();g.moveTo(L[0][0],L[0][1]);zug(g,L);g.stroke()}
   /* Streulicht: Punkte fallen vom Riss aufs Glas, Abstand exponentialverteilt */
   const sig=(3+w*2.6)*(mob?.7:1);ablauf(e.L,(mob?1.6:1)/(1+w*.32),(x,y,nx_,ny_)=>{const d=-Math.log(1-r()*.985)*sig,v=r()<.5?-1:1,t=d/sig;P2.setz(x+nx_*d*v+(r()-.5)*2,y+ny_*d*v+(r()-.5)*2,t<.5?f.hell:t<1.35?f.rot:f.a,Math.max(.12,.85*Math.exp(-.62*t)),t<.4&&r()<.3?1.5:1)})}
  /* Glut am Epizentrum: goldene Spirale, je höher der Gipfel, desto weiter */
  for(const z of A.zonen){const R1=(9+8.5*Math.sqrt(z.hoehe))*(mob?.62:1);for(const p of M.phyllotaxis(Math.round(R1*R1*.085),R1,z.nr)){const d=p.r/R1;P2.setz(X(z.x)+p.x,Y(z.y)+p.y,d<.3?f.hell:f.rot,.95*Math.pow(1-d,1.1)+.06,d<.5?1.7:1.2)}}
  P2.male(g,fe)}
 {const[c,g]=neu();aus.rand=c;achse(m,B,K,g,v.z===1)}
 return aus};
 /* Umrisse der Zonen und Flächen zum Anklicken */
 m.zonen=[];for(const z of A.zonen){const V=z.ringe.map(r=>{const V=[];for(const e of r){const L=R.KA[e.k].L,l=e.vor?L:L.slice().reverse();V.push(...l.slice(1))}return V}).sort((a,b)=>Math.abs(M.flaeche(b))-Math.abs(M.flaeche(a)));z.pfad=new Path2D();for(const v of V){v.forEach((q,i)=>i?z.pfad.lineTo(q[0],q[1]):z.pfad.moveTo(q[0],q[1]));z.pfad.closePath()}
  z.px=X(z.x);z.py=Y(z.y);z.rand=V;if(V[0])m.zonen.push({id:z.id,poly:V[0],titel:z.name,tip:`Zone ${z.nr}: ${z.name}\n${kurzGrund(z)}`})}
 /* Wege der Lichtpunkte: von den Rissspitzen zum Epizentrum */
 for(const z of A.zonen)z.wege=z.pfade.map(w=>{const L=[];for(const[k,ab]of w){const l=R.KA[k].L,q=ab?l.slice().reverse():l;L.push(...(L.length?q.slice(1):q))}const S=[0];for(let i=1;i<L.length;i++)S.push(S[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));return{L,S,l:S[S.length-1]}}).filter(w=>w.l>14).sort((a,b)=>b.l-a.l).slice(0,mob?5:9);
 Object.assign(m,m.schichten({z:1,x:0,y:0}));schilder(m,B,K)}
const kurzGrund=z=>{const n=z.liste.length,g=z.gruende[0];return`${pl(n,'Schritt','Schritte')}${g?', '+(n>1?g.n+' ':'')+(g.n===1?GRUND[g.art].kurz.replace(/^warten/,'wartet'):GRUND[g.art].kurz):''}`};

/* Zeitachse, Zeilennamen und Lastbalken als feste Schicht */
function achse(m,B,K,g,erst){
 const A=m.A,f=Look.f,{X,Y,mob,eng,p0,p1}=m,gr=mob?10:11,T=A.TE.zeit,zx=t=>X(mix(T.x0+26,T.x1-26,t));
 SCHRIFT(g,gr);g.textBaseline='middle';
 A.Z.forEach((z,i)=>{const y=(Y(z.y0)+Y(z.y1))/2,an=K.reihe<0||K.reihe===i,q=mob?11:13;g.globalAlpha=an?1:.35;
  if(mob){g.save();g.translate(10,y);g.rotate(-Math.PI/2);g.textAlign='center';g.fillStyle=f.matt;const n=K.namen[i].split(' ').pop();g.fillText(g.measureText(n).width<Y(z.y1)-Y(z.y0)-4?n:n.slice(0,Math.max(1,Math.floor((Y(z.y1)-Y(z.y0)-10)/6.1)))+'.',0,0);g.restore()}
  else{g.textAlign='right';g.fillStyle=an&&K.reihe===i?f.hell:f.matt;const w=K.namen[i].split(' '),x=p0.x-12;w.forEach((t,k)=>g.fillText(t,x,y+(k-(w.length-1)/2)*14-8));g.fillStyle=Muster.fuellung(g,i,f.bereich[i],20,1.1);g.save();g.translate(x-34,y+(w.length-1)*7+3);g.fillRect(0,0,34,10);g.restore()}});
 g.globalAlpha=1;g.textAlign='center';g.fillStyle=f.matt;
 const kopf=(t,tx)=>{if(!t)return;const w=X(t.x1)-X(t.x0),x=(X(t.x0)+X(t.x1))/2;if(g.measureText(tx).width<w+16)g.fillText(tx,clamp(x,0,B.w-g.measureText(tx).width/2-2),p0.y-(mob?10:16))};
 kopf(A.TE.alt,'vor heute');kopf(A.TE.ohne,B.w<480?'ohne Dat.':'ohne Datum');
 const jetzt=K.von===K.heute;if(jetzt){g.fillStyle=f.hell;g.textAlign='left';g.fillText('heute',X(T.x0)+2,p0.y-(mob?10:16));g.fillStyle=f.matt}
 if(A.danach&&!mob){g.textAlign='right';const t=`${A.danach} später`;g.fillText(t,X(T.x1)-4,p0.y-16)}
 /* Abschnitte: Datum und Bedarf gegen freie Stunden */
 const n=A.L.length,bw=(zx(1)-zx(0))/n,mx=Math.max(1,...A.L.map(l=>Math.max(l.frei,l.bedarf))),hoch=mob?12:24,y0=p1.y+(mob?8:12)+hoch;
 g.textAlign='center';const je=Math.ceil((g.measureText('28.12.').width+10)/bw);
 A.L.forEach((l,j)=>{const x=zx(j/n),y=v=>y0-hoch*v/mx,b=bw-Math.min(4,bw*.18);
  g.globalAlpha=.8;g.strokeStyle=f.kante;g.lineWidth=1;if(l.frei>0){g.beginPath();g.moveTo(x,y0);g.lineTo(x,y(l.frei));g.lineTo(x+b,y(l.frei));g.lineTo(x+b,y0);g.stroke()}
  g.globalAlpha=1;for(let yy=y0-1.5;yy>y(l.bedarf);yy-=3)for(let xx=x+2.5;xx<x+b-1;xx+=3){g.fillStyle=yy<y(l.frei)&&l.voll?f.rot:f.a;g.fillRect(xx-.8,yy-.8,1.6,1.6)}
  if(erst)m.zonen.push({id:'ab'+j,poly:[[x,y0-hoch-3],[x+b,y0-hoch-3],[x+b,y0+16],[x,y0+16]],titel:'',tip:`${zr(l)}\n${l.vorbei?'Vorbei':`${std(l.bedarf)} nötig, ${std(l.frei)} frei`}${l.ohne?`\n${pl(l.ohne,'Schritt','Schritte')} ohne Schätzung`:''}`});
  if(j%je===0){const t=fDk(l.a),w=g.measureText(t).width;g.fillStyle=l.voll?f.rot:f.matt;g.fillText(t,clamp(x+(bw>w?b/2:0),w/2+2,B.w-w/2-2),y0+(mob?8:11))}});
 if(!mob){g.textAlign='right';g.fillStyle=f.matt;g.fillText('Stunden',p0.x-12,y0-hoch/2)}}

/* Beschriftung der Zonen: freier Platz nahe am Epizentrum, ohne Überdeckung */
function schilder(m,B,K){
 const c=document.createElement('canvas').getContext('2d'),belegt=[],heiss=m.punkte.filter(p=>p.o.T>=AB),max=3,riss=[];for(const e of m.R.KA)if(e.w)ablauf(e.L,11,(x,y)=>riss.push([x,y]),4);m.schild=[];
 m.A.zonen.forEach((z,k)=>{z.gross=k<max;const L=z.gross?[z.wo,z.wann,k||m.mob?'':kurzGrund(z)].filter(Boolean):[];SCHRIFT(c,m.mob?10:11);
  if(z.gross&&c.measureText(L[0]).width>190&&/ und /.test(L[0])){const[a,b]=L[0].split(' und ');L.splice(0,1,a+' und',b)}
  const w=z.gross?Math.max(...L.map(t=>c.measureText(t).width))+(m.mob?26:34):18,hh=z.gross?L.length*(m.mob?13:15)+8:18;let best=null,bw=1/0;
  for(const r of z.gross?[34,52,74,100,130,165,205,250]:[14,20,28])for(let a=0;a<16;a++){const wi=a/16*TAU+.2,x=clamp(z.px+Math.cos(wi)*(r+w/2)-w/2,m.p0.x-4,B.w-w-6),y=clamp(z.py+Math.sin(wi)*(r+hh/2)-hh/2,m.p0.y,m.p1.y-hh);let ko=r*(m.mob?1.05:.62);const kx=clamp(z.px,x,x+w),ky=clamp(z.py,y,y+hh),ll=(kx-z.px)**2+(ky-z.py)**2||1;for(const o of m.A.zonen)if(o!==z){const t=clamp(((o.px-z.px)*(kx-z.px)+(o.py-z.py)*(ky-z.py))/ll);if(Math.hypot(z.px+t*(kx-z.px)-o.px,z.py+t*(ky-z.py)-o.py)<15)ko+=170}
   if(z.px>x-10&&z.px<x+w+10&&z.py>y-10&&z.py<y+hh+10)ko+=900;for(const b of belegt)if(x<b.x+b.w+6&&x+w+6>b.x&&y<b.y+b.h+6&&y+hh+6>b.y)ko+=2500;for(const p of heiss)if(p.x>x-5&&p.x<x+w+5&&p.y>y-5&&p.y<y+hh+5)ko+=60;for(const p of m.punkte)if(p.x>x&&p.x<x+w&&p.y>y&&p.y<y+hh)ko+=5;for(const q of riss)if(q[0]>x-3&&q[0]<x+w+3&&q[1]>y-3&&q[1]<y+hh+3)ko+=z.gross?52:20;if(z.gross)for(let i=0;i<5;i++)for(let j=0;j<3;j++)ko+=9*m.A.feld((x+w*i/4-m.p0.x)/(m.X(1)-m.X(0)),(y+hh*j/2-m.p0.y)/(m.Y(1)-m.Y(0)));for(const o of m.A.zonen)if(o!==z&&o.px>x-12&&o.px<x+w+12&&o.py>y-12&&o.py<y+hh+12)ko+=700;
   if(ko<bw){bw=ko;best={x,y,w,h:hh}}}
  if(!z.gross&&bw>2000)return;belegt.push(best);m.schild.push({z,L,...best})})}

/* ==================== Auswahl ==================== */
/* Welche Schritte eine Auswahl betont: Zone, Abschnitt, Grund oder Schritt mit allem, was daran hängt */
function betont(m,wahl){
 if(!wahl)return null;const A=m.A;if(m.merk?.wahl===wahl)return m.merk;let r=null;
 const z=A.zonen.find(z=>z.id===wahl),ab=/^ab(\d+)$/.exec(wahl),gr=/^grund-(\w+)$/.exec(wahl);
 if(z)r={art:'zone',z,ids:new Set(z.schritte.map(o=>o.id))};
 else if(ab)r={art:'abschnitt',j:+ab[1],ids:new Set(A.S.filter(o=>o.s.datum&&m.K.in(o.s.datum)===+ab[1]).map(o=>o.id))};
 else if(gr)r={art:'grund',g:gr[1],ids:new Set(A.S.filter(o=>o.G.some(g=>g.art===gr[1])).map(o=>o.id))};
 else{const F=A.N.folge.get(wahl)||[],ids=new Set([wahl,...F]),kanten=[];for(const id of ids)for(const b of A.N.direkt.get(id)||[])if(ids.has(b))kanten.push([id,b]);const s=m.K.alle.find(s=>s.id===wahl);r={art:'schritt',id:wahl,ids,kanten,vor:s?s.wartet.filter(v=>m.nach.has(v)):[],fern:F.filter(id=>!m.nach.has(id)).length}}
 r.wahl=wahl;m.merk=r;return r}
/* Bogen zwischen zwei Punkten, leicht nach oben gewölbt */
const bogen=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,k=Math.min(46,l*.22);return[(a.x+b.x)/2+dy/l*k*(dx<0?-1:1),(a.y+b.y)/2-Math.abs(dx)/l*k,l]};

/* ==================== Bild: ein Frame ==================== */
/* Sicht: Ab 1,2-facher Vergrößerung werden die Schichten für den Ausschnitt scharf nachgezeichnet, sobald das Bild steht */
function sicht(g,m,B,t,f){const T=g.getTransform(),v={z:T.a/B.D,x:T.e/B.D,y:T.f/B.D},alt={z:v.z,platte:m.platte,licht:m.licht,rand:m.rand};if(v.z<1.2||f.auf<1){m.nah=null;return alt}
 const k=[v.z,v.x,v.y].map(n=>n.toFixed(2)).join();if(m.nah?.k!==k){if(k===m.sk&&(f.ruhig||Math.abs(t-m.st)>.16)||f.ruhig&&v.z!==m.sz)m.nah={k,z:v.z,scharf:true,...m.schichten(v)};if(k!==m.sk){m.sk=k;m.st=t}m.sz=v.z}
 return m.nah?.k===k?m.nah:alt}
function male(g,m,B,t,f){
 const A=m.A,F=f.f,auf=f.auf,w=betont(m,f.wahl),reihe=f.reihe,sch=sicht(g,m,B,t,f),fe=1/Math.sqrt(sch.z),ganz=(c,a)=>{if(a<=0)return;g.globalAlpha=a;if(sch.scharf){g.save();g.setTransform(B.D,0,0,B.D,0,0);g.drawImage(c,0,0,B.w,B.H);g.restore()}else g.drawImage(c,0,0,B.w,B.h)};
 ganz(sch.platte,Math.min(1,auf*1.6)*(w?.6:1));ganz(sch.rand,auf);
 /* Beim Öffnen läuft der Bruch von den Epizentren aus durch die Platte */
 const rad=Math.hypot(B.w,B.h)*.75;if(auf<1&&A.zonen.length){g.save();g.beginPath();for(const z of A.zonen){const r=rad*Math.pow(auf,1.7);g.moveTo(z.px+r,z.py);g.arc(z.px,z.py,r,0,TAU)}g.clip();ganz(sch.licht,1);g.restore()}
 else if(w){ganz(sch.licht,w.art==='zone'?.22:.3);if(w.art==='zone'){g.save();g.clip(w.z.pfad,'evenodd');ganz(sch.licht,1);g.restore()}}
 else ganz(sch.licht,A.zonen.length?1:auf);
 /* Heile Platte: ein Lichtstreifen zieht langsam über das Glas */
 if(!A.zonen.length&&A.S.length+1){const q=f.ruhig?.42:(t/19)%1,x=mix(-.3,1.1,q)*B.w,b=B.w*.16;g.save();g.beginPath();g.moveTo(x,0);g.lineTo(x+b,0);g.lineTo(x+b-B.h*.35,B.h);g.lineTo(x-B.h*.35,B.h);g.closePath();g.clip();g.globalCompositeOperation='lighter';ganz(sch.platte,auf*.9*Math.sin(Math.PI*clamp(q)));g.restore()}
 g.globalAlpha=1;
 const nur=z=>!w||w.art==='zone'&&w.z===z?1:.25;
 /* Umriss der Zonen, stärker beim Zeigen und Wählen */
 for(const z of A.zonen){const an=f.hover===z.id||w?.z===z;if(!an)continue;g.globalAlpha=auf*(w?.z===z?.95:.6);g.strokeStyle=F.hell;g.lineWidth=1.2;g.setLineDash([2,3]);g.stroke(z.pfad);g.setLineDash([])}
 /* Beben: Punktringe laufen langsam vom Epizentrum nach außen, so weit wie die Zone stark ist */
 g.fillStyle=F.a;A.zonen.slice(0,m.mob?2:5).forEach((z,k)=>{const R=(26+15*Math.sqrt(z.hoehe))*(m.mob?.6:1),ph=(t/13+k*.31)%1,r=8+R*ph,n=Math.round(TAU*r/6);g.globalAlpha=auf*.6*(1-ph)*nur(z);g.beginPath();for(let i=0;i<n;i++){const a=TAU*i/n+k;g.rect(z.px+r*Math.cos(a)-.7,z.py+r*Math.sin(a)-.7,1.4,1.4)}g.fill()});
 /* Lichtpunkte wandern durch die Risse zum Epizentrum */
 for(const z of A.zonen){const n0=nur(z)*auf;for(let k=0;k<z.wege.length;k++){const e=z.wege[k],n=clamp(Math.round(e.l/150),1,3);for(let i=0;i<n;i++){let d=(t*(m.mob?14:20)+(i+((k*.618)%1))*e.l/n)%e.l,j=1;while(j<e.S.length-1&&e.S[j]<d)j++;const q=(d-e.S[j-1])/Math.max(.01,e.S[j]-e.S[j-1]),x=mix(e.L[j-1][0],e.L[j][0],q),y=mix(e.L[j-1][1],e.L[j][1],q),v=Math.min(1,d/14,(e.l-d)/8+.3);g.globalAlpha=n0*v;g.fillStyle=F.hell;g.beginPath();g.arc(x,y,(m.mob?1.1:1.5)*fe,0,TAU);g.fill()}}}
 /* Schritte: ruhige sind kleine Punkte, der Ring gespannter Schritte zeigt ihre Spannung (voll bei 10) */
 for(const p of m.punkte){const o=p.o,aus=w&&!w.ids.has(p.id)||reihe>=0&&p.i!==reihe,a=auf*(aus?.28:1),stark=o.T>=AB;
  if(!o.T){g.globalAlpha=a*.85;g.fillStyle=F.bereich[p.i];g.beginPath();g.arc(p.x,p.y,(m.mob?1.7:2.4)*fe,0,TAU);g.fill();continue}
  const r=(stark?4.8:3.4)*(m.mob?.8:1)*fe;g.globalAlpha=a*.9;g.fillStyle=F.dunkel;g.beginPath();g.arc(p.x,p.y,r+1.4*fe,0,TAU);g.fill();
  g.globalAlpha=a;g.fillStyle=stark?F.hell:F.bereich[p.i];g.beginPath();g.arc(p.x,p.y,(stark?2:1.6)*fe,0,TAU);g.fill();
  g.strokeStyle=o.hart?F.rot:F.a;g.lineWidth=(stark?1.6:1.1)*fe;g.beginPath();g.arc(p.x,p.y,r,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,o.T/10));g.stroke()}
 if(w)auswahl(g,m,B,t,f,w);
 if(f.hover&&m.nach.has(f.hover)){const p=m.nach.get(f.hover);g.globalAlpha=1;g.strokeStyle=F.hell;g.lineWidth=1.2;g.beginPath();g.arc(p.x,p.y,9,0,TAU);g.stroke()}
 schrift(g,m,B,f,w)}
function auswahl(g,m,B,t,f,w){
 const F=f.f,a=f.auf;
 if(w.art==='schritt'){const p=m.nach.get(w.id);
  for(const[x,y]of w.kanten){const s=m.nach.get(x),z=m.nach.get(y);if(!s||!z)continue;const[cx,cy,l]=bogen(s,z),n=Math.max(4,Math.round(l/6));g.fillStyle=F.gold;for(let i=0;i<=n;i++){const q=i/n,u=1-q,x1=u*u*s.x+2*u*q*cx+q*q*z.x,y1=u*u*s.y+2*u*q*cy+q*q*z.y,h=.4+.6*Math.pow(.5+.5*Math.cos(TAU*(q*l/90-t*.35)),4);g.globalAlpha=a*h;g.fillRect(x1-.9,y1-.9,1.8,1.8)}}
  for(const v of w.vor){const s=m.nach.get(v);if(!s||!p)continue;const[cx,cy]=bogen(s,p);g.globalAlpha=a*.7;g.strokeStyle=F.matt;g.lineWidth=1;g.setLineDash([1,4]);g.beginPath();g.moveTo(s.x,s.y);g.quadraticCurveTo(cx,cy,p.x,p.y);g.stroke();g.setLineDash([])}
  g.strokeStyle=F.gold;g.lineWidth=1.3;for(const id of w.ids){const q=m.nach.get(id);if(!q||q===p)continue;g.globalAlpha=a;g.beginPath();g.arc(q.x,q.y,7,0,TAU);g.stroke()}
  if(p){g.globalAlpha=a;g.strokeStyle=F.hell;g.lineWidth=1.6;for(let k=0;k<3;k++){const w0=TAU*k/3-Math.PI/2;g.beginPath();g.arc(p.x,p.y,12,w0+.25,w0+TAU/3-.25);g.stroke()}}}
 else if(w.art!=='zone'){g.strokeStyle=F.hell;g.lineWidth=1.2;for(const id of w.ids){const q=m.nach.get(id);if(!q||f.reihe>=0&&q.i!==f.reihe)continue;g.globalAlpha=a;g.beginPath();g.arc(q.x,q.y,8,0,TAU);g.stroke()}}}
function kasten(g,F,x,y,w,h,a){g.globalAlpha=a;g.fillStyle=F.dunkel;g.fillRect(x,y,w,h)}
function schrift(g,m,B,f,w){
 const z0=g.getTransform().a/B.D,zq=z0>1.05?Math.pow(z0,-.75):1,um=(x,y)=>{g.save();g.translate(x,y);g.scale(zq,zq);g.translate(-x,-y)},F=f.f,a=f.auf,gr=m.mob?10:11,zl=m.mob?13:15;g.textBaseline='middle';
 for(const s of m.schild){const z=s.z,an=!w||w.z===z,al=a*(an?1:.3);
  if(w&&w.art!=='zone')continue;
  if(!s.L.length){um(z.px,z.py);kasten(g,F,s.x,s.y,s.w,s.h,al*.85);g.globalAlpha=al;g.fillStyle=F.hell;g.textAlign='center';SCHRIFT(g,gr+1,700);g.fillText(z.nr,s.x+s.w/2,s.y+s.h/2+.5);g.restore();continue}
  const kx=clamp(z.px,s.x,s.x+s.w),ky=clamp(z.py,s.y,s.y+s.h),d=Math.hypot(kx-z.px,ky-z.py)||1;g.globalAlpha=al*.9;g.strokeStyle=F.hell;g.lineWidth=zq;g.beginPath();g.moveTo(z.px+(kx-z.px)/d*9,z.py+(ky-z.py)/d*9);g.lineTo(kx,ky);g.stroke();um(kx,ky);
  kasten(g,F,s.x,s.y,s.w,s.h,al*.86);g.globalAlpha=al;g.fillStyle=F.rot;g.fillRect(s.x,s.y,2,s.h);
  g.textAlign='left';g.fillStyle=F.hell;SCHRIFT(g,m.mob?15:20,700);g.fillText(z.nr,s.x+8,s.y+(m.mob?12:15));
  const x=s.x+(m.mob?22:28);s.L.forEach((t,i)=>{const leise=t===z.wann||i===s.L.length-1&&t!==z.wo;SCHRIFT(g,gr,leise?400:600);g.fillStyle=leise?F.matt:F.hell;g.fillText(t,x,s.y+4+zl*(i+.5))});g.restore()}
 const p=w?.art==='schritt'&&m.nach.get(w.id);
 if(p){um(p.x,p.y);const n=w.ids.size-1;SCHRIFT(g,gr,600);const L=[kuerze(g,p.titel,m.mob?170:250)];if(n)L.push(`${pl(n,'Schritt hängt','Schritte hängen')} daran${w.fern?`, ${w.fern} außerhalb`:''}`);else if(p.o.T)L.push('Spannung '+fN(p.o.T,1));
  const b=Math.max(...L.map(t=>g.measureText(t).width))+14,hh=L.length*zl+8,[x,y]=freierPlatz(m,B,p,b,hh,[...w.ids,...w.vor].map(id=>m.nach.get(id)).filter(q=>q&&q!==p));kasten(g,F,x,y,b,hh,a*.9);g.globalAlpha=a;g.fillStyle=F.gold;g.fillRect(x,y,2,hh);g.textAlign='left';L.forEach((t,i)=>{g.fillStyle=i?F.gold:F.hell;SCHRIFT(g,gr,i?500:600);g.fillText(t,x+8,y+4+zl*(i+.5))});g.restore()}
 if(!m.A.S.length){g.globalAlpha=a;g.fillStyle=F.matt;g.textAlign='center';SCHRIFT(g,m.mob?11:13);g.fillText('Hier liegt kein offener Schritt.',(m.p0.x+m.p1.x)/2,(m.p0.y+m.p1.y)/2)}
 g.globalAlpha=1}
/* Platz für das Schild eines Schritts, der betonte Punkte nicht verdeckt */
function freierPlatz(m,B,p,b,h1,meide){let best=null,bk=1/0;for(const r of[14,26,44,70])for(let a=0;a<12;a++){const w=a/12*TAU-.5,x=clamp(p.x+Math.cos(w)*(r+b/2)-b/2,2,B.w-b-4),y=clamp(p.y+Math.sin(w)*(r+h1/2)-h1/2,2,B.h-h1-4);let k=r;if(p.x>x-13&&p.x<x+b+13&&p.y>y-13&&p.y<y+h1+13)k+=300;for(const q of meide)if(q.x>x-10&&q.x<x+b+10&&q.y>y-10&&q.y<y+h1+10)k+=80;if(k<bk){bk=k;best=[x,y]}}return best}
const kuerze=(g,t,b)=>{if(g.measureText(t).width<=b)return t;while(t.length>3&&g.measureText(t+' …').width>b)t=t.slice(0,-1).trimEnd();return t+' …'};

/* ==================== Tafel ==================== */
function tafel(m,wahl,K){
 const A=m.A,f=Look.f,drin=o=>K.reihe<0||o.i===K.reihe,S=A.S.filter(drin),Z=A.zonen,name=id=>P.it(id)?.t||'';
 const weit=o=>o.s.datum?(o.teil==='alt'||o.s.datum<K.heute?'seit ':'')+fDk(o.s.datum):'ohne Datum';
 const zeile=o=>{const F=A.N.folge.get(o.id)||[];return{id:o.id,titel:o.s.titel,wert:o.T?fz(o.T):'0',farbe:o.hart?f.rot:f.a,info:o.G.length?o.G.slice(0,2).map(g=>g.text).join(', '):'keine Spannung',
  mehr:h`<ul class="br-g">${o.G.map(g=>h`<li><b>${fz(g.p)}</b> ${g.text}</li>`)}</ul>${F.length?h`<p>${haengt(F)}</p>`:''}`}};
 const haengt=F=>`Fällt er aus, verschiebt sich auch: ${F.slice(0,4).map(id=>`„${name(id)}“`).join(', ')}${F.length>4?` und ${pl(F.length-4,'weiterer Schritt','weitere Schritte')}`:''}.`;
 const gespannt=S.filter(o=>o.T>=AB),frei=gespannt.filter(o=>o.hart&&!Z.some(z=>z.schritte.includes(o))).sort((a,b)=>b.T-a.T),ur=ursachen(S),voll=A.L.filter(l=>l.voll);
 /* Tragende Schritte: Gelenkpunkte mit mindestens zwei Folgeschritten, dazu ob sie selbst unter Spannung stehen */
 const trag=S.filter(o=>A.N.gelenk.has(o.id)&&(A.N.folge.get(o.id)||[]).length>=TRAG).sort((a,b)=>A.N.folge.get(b.id).length-A.N.folge.get(a.id).length||b.T-a.T);
 let satz;const wo=K.reihe<0?'':` in „${K.namen[K.reihe]}“`;
 if(!K.offene.length)satz='Dein Plan hat keinen offenen Schritt. Es gibt nichts, was brechen kann.';
 else if(!S.length)satz=`In diesem Zeitraum liegt${wo} kein offener Schritt.`;
 else if(!Z.length)satz=S.length===1?'Die Platte hält. Der einzige offene Schritt hier steht nicht unter Bruchspannung.':`Die Platte hält. ${gespannt.length?'Keine Stelle ist so gespannt, dass sie bricht.':`Keiner der ${S.length} offenen Schritte${wo} steht unter Bruchspannung.`}`;
 else{const z=Z[0],n=z.liste.length,g=z.gruende.slice(0,2).filter((e,i)=>!i||!GRUND[e.art].weich||e.n>=.4*n);satz=`${n===1&&Z.length===1?'Eine Bruchzone':Z.length===1?'Eine Bruchzone':Z.length+' Bruchzonen'}${wo}. ${Z.length===1?'Sie heißt':'Die größte heißt'} „${z.name}“: `+(n===1?`Dort steht ein Schritt unter Spannung, ${z.liste[0].G[0].text}.`:`${n} Schritte unter Spannung, vor allem weil ${g.map(e=>GRUND[e.art].satz(e.n)).join(' und ')}.`)}
 if(S.length>=20&&gespannt.length>=.5*S.length)satz=`Fast die ganze Platte steht unter Spannung: ${gespannt.length} von ${S.length} Schritten. `+satz;
 const mitH=S.filter(o=>!o.s.h).length;
 const gruppen=[...Z.map(z=>({id:z.id,titel:`${z.nr}  ${z.name}`,farbe:f.rot,max:Z.length>4?3:5,text:`Spannung ${fN(z.liste.reduce((a,o)=>a+o.T,0),1)} aus ${pl(z.liste.length,'Schritt','Schritten')}. ${z.gruende.slice(0,3).map(e=>`${GRUND[e.art].name}: ${e.n}`).join(', ')}.`,zeilen:z.liste.map(zeile)})),
  frei.length&&{titel:'Gespannt, aber außerhalb der Zonen',farbe:f.a,max:4,text:'',zeilen:frei.map(zeile)},
  trag.length&&{titel:'Tragende Schritte',farbe:f.gold,max:5,text:'Fällt einer davon aus, rutscht alles nach, was an ihm hängt.',zeilen:trag.map(o=>{const F=A.N.folge.get(o.id);return{...zeile(o),wert:F.length,farbe:f.gold,info:`${pl(F.length,'Schritt hängt','Schritte hängen')} daran, ${o.T?'Spannung '+fz(o.T):'steht selbst ruhig'}`}})},
  ur.length&&{titel:'Woran es liegt',farbe:f.a,max:12,text:'Antippen betont alle Schritte mit diesem Grund.',zeilen:ur.map(e=>({id:'grund-'+e.art,titel:GRUND[e.art].name,wert:e.n,info:`${GRUND[e.art].weich?'verstärkt nur, ':''}zusammen ${fN(e.p,1)} ${Math.abs(e.p-1)<.05?'Punkt':'Punkte'}`}))},
  voll.length&&{titel:'Überbuchte Zeiträume',farbe:f.rot,max:4,zeilen:voll.map(l=>({id:'ab'+l.j,titel:zr(l),wert:'+'+std(l.bedarf-l.frei),info:`${std(l.bedarf)} nötig, ${std(l.frei)} frei${l.ohne?`, ${l.ohne} ohne Schätzung`:''}`}))}].filter(Boolean);
 return{satz,werte:[['Bruchzonen',Z.length,'Eigene Gipfel der Spannung, die sich deutlich von der Umgebung abheben'],['Unter Bruchspannung',`${gespannt.length} von ${S.length}`,'Schritte ab Spannung '+fN(AB,1)],['Überfällig',S.filter(o=>o.s.ueber).length],['Tragende Schritte',trag.length,`An jedem hängen mindestens ${TRAG} andere`]],gruppen,
  nach:h`${A.eng>=10&&A.eng>.3*A.engVon?h`<p class="lt-leer">${`Bei ${A.eng} von ${A.engVon} offenen Schritten reicht die Zeit bis zur Frist rechnerisch nicht. Das ist keine einzelne Stelle, sondern der ganze Plan, darum zählt es hier je Schritt weniger.`}</p>`:''}${A.davor+A.danach?h`<p class="lt-leer">${`${pl(A.davor+A.danach,'offener Schritt liegt','offene Schritte liegen')} außerhalb des Zeitraums und nicht im Bild.`}</p>`:''}${!A.schaetzt&&S.length?h`<p class="lt-leer">Kein Schritt hat eine Schätzung. Ob die Stunden reichen, bleibt darum offen.</p>`:mitH?h`<p class="lt-leer">${`${pl(mitH,'Schritt hat','Schritte haben')} keine Schätzung und ${mitH===1?'fehlt':'fehlen'} im Stundenbedarf.`}</p>`:''}`,
  rechnung:h`<p><b>Spannung.</b> Jeder offene Schritt sammelt Punkte. Überfällig 3 bis 5, geplanter Tag vorbei 1,5, ab zwei Verschiebungen 1 bis 2,6, länger als geschätzt 1 bis 2, wartet auf Verspätetes 2, überbuchter Zeitraum bis 3, zu wenig Zeit bis zur Frist 1,5 bis 3. Die letzten beiden zählen weniger, wenn sie fast alle Schritte treffen. Nur verstärkend wirken: fällig in 7 Tagen 1 bis 2, wartet auf Offenes 0,5, keine Schätzung kurz vor der Frist 1, trägt andere Schritte 1 bis 2.</p>
  <p><b>Platte.</b> Um jeden Schritt liegt eine Zelle (gewichtetes Voronoi, Laguerre). Viele offene Stunden machen sie größer. Leere Fläche ist mit ruhigen Zellen gefüllt.</p>
  <p><b>Feld.</b> Jeder Schritt drückt auf seine Umgebung, nah stark, fern schwach (Kerndichte). Liegen gespannte Schritte dicht beieinander, addiert sich der Druck.</p>
  <p><b>Zonen.</b> Man senkt einen Wasserspiegel über diesem Gebirge ab. Jeder Gipfel taucht als Insel auf und verschmilzt irgendwann mit einer höheren. Nur Inseln, die lange allein bleiben, zählen (persistente Homologie): ab ${fN(AB,1)} Punkten Höhe, mindestens ${fN(PERS,1)} Punkte und ${Math.round(PROM*100)} % der Höhe über der Grundspannung (Median der Platte) bis zum Sattel. Die Grenze der Zone liegt auf halber Höhe. Die Schritte in der Zone brauchen zusammen mindestens ${fN(AB,1)} Punkte und einen harten Grund, sonst zählt sie nicht.</p>
  <p><b>Risse.</b> Sie folgen dem kürzesten Netz zwischen den gespannten Schritten (minimaler Spannbaum) auf den Zellgrenzen, die am leichtesten nachgeben (Dijkstra). Je mehr Spannung zum Epizentrum fließt, desto breiter. Die Zacken sind fraktal: je gespannter, desto rauer (Hurst-Exponent 0,92 bis 0,42).</p>
  <p><b>Tragende Schritte</b> sind Gelenkpunkte im Netz der Vorgänger: Nimmt man einen heraus, zerfällt es.</p>`}}

Linsen.dazu({id:'bruch',name:'Bruchzonen',frage:'Wo bricht dein Plan?',koerper:'tetraeder',farbe:'rot',takt:40,
 /* Strahlenzeichen: drei Flügel und Kern */
 zeichenFuellung:(()=>{const p=(r,w)=>{const a=w*Math.PI/180;return(12+r*Math.cos(a)).toFixed(2)+' '+(12.4+r*Math.sin(a)).toFixed(2)};return[90,210,330].map(w=>`M${p(4,w-30)}L${p(11,w-30)}A11 11 0 0 1 ${p(11,w+30)}L${p(4,w+30)}A4 4 0 0 0 ${p(4,w-30)}Z`).join('')+'M14.5 12.4A2.5 2.5 0 1 1 9.5 12.4A2.5 2.5 0 1 1 14.5 12.4Z'})(),
 wert:K=>K.offene.length?String(analyse(K).zonen.length):'',
 rechne(K){const A=analyse(K);return{A,K,R:bruchnetz(A,K),punkte:[]}},
 baue,male,tafel,
 regeln:'Rechts liegt später, jede Zeile ist ein Lebensbereich. Links steht, was vor heute fällig war, rechts, was kein Datum hat. Der Ring um einen Schritt zeigt seine Spannung. Wo sich Spannung häuft, bricht die Platte: Die Risse laufen zum Epizentrum einer Zone und werden dorthin breiter. Die Säulen unten vergleichen nötige mit freien Stunden.'});
}
