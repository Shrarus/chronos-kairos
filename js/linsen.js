'use strict';
/* Linsen: fünf Strukturpunkte auf dem Schlachtfeld. Jeder öffnet eine andere Sicht auf dieselben Schritte.
   Dieser Rahmen liefert Daten (K), Fläche (B), Schleife, Treffer, Tafel und Übergang. Die Linsen selbst stehen in linse-*.js und melden sich mit Linsen.dazu({…}) an.
   Nichts hier ändert den Plan. */
const Linsen=(()=>{
const{h,set}=P,M=Mathe,el=id=>document.getElementById(id),AREAS=['beruf','studium','sicht','geld','projekt','leben'];
const REIHE=['bruch','wasser','visier','gefuege','chronik'],L=new Map();
const zone=el('theatre'),feld=el('field'),land=el('land'),flaeche=el('linse'),male=el('male'),tafel=el('linsenTafel'),tip=el('linsenTip'),g=flaeche.getContext('2d');
const O={offen:null,m:null,b:null,k:null,wahl:null,hover:null,start:0,von:null,zx:0,zy:0,zz:1,raf:0,letzt:0,takt:40,dreck:true,sauber:false,k0:''};
const bewegt=()=>document.documentElement.dataset.mv==='an',mobil=()=>innerWidth<=760;

/* ==================== Daten für alle Linsen ==================== */
/* Rohdaten je Schritt, unabhängig von Kartenebene und Zeitraum. Gilt bis zur nächsten Änderung am Plan. */
const roh=()=>P.memo('linsen-roh',()=>{
 const heute=P.today(),in7=P.addD(heute,7),bereich=x=>AREAS.indexOf(P.area(x));
 const mach=x=>{const min=P.s.minuten(x.id)||0,h0=+x.h||0,anc=P.anc(x),f=x.st==='fertig';
  return{id:x.id,x,i:bereich(x),titel:x.t,ziel:anc.length?anc[anc.length-1].id:'',etappe:anc.length>1?anc[0].id:'',h:h0,min,rest:f?0:Math.max(0,h0-min/60),frist:x.e||'',plan:x.pd||'',datum:x.pd||x.e||'',fertig:f,erledigt:f?x.d||'':'',geparkt:P.parked(x),
   verschoben:+x.vs||0,ueber:P.late(x),verpasst:!f&&!!x.pd&&x.pd<heute,bald:!f&&!!x.e&&x.e>=heute&&x.e<in7,mehr:h0>=.5&&min>=h0*90,vor:String(x.dp||'').split(/\s+/).filter(id=>P.it(id)),wartet:f?[]:(P.s.blockiert(x)||[]).map(b=>b.id||b),kosten:+x.c||0,muss:!!x.mu}};
 const alle=P.items().filter(P.isLeaf).map(mach),schritte=alle.filter(s=>!s.geparkt),map=new Map(alle.map(s=>[s.id,s]));
 return{alle,schritte,offene:schritte.filter(s=>!s.fertig),fertige:schritte.filter(s=>s.fertig),geparkte:alle.filter(s=>s.geparkt),schritt:id=>map.get(id)||null}});
const std=new Map();let stdRev='';
/* Freie Stunden zwischen zwei Tagen (einschließlich), ab heute, ohne bereits gebuchte Zeit */
const stundenAm=d=>{const r=P.rev+P.today();if(r!==stdRev){std.clear();stdRev=r}if(!std.has(d))std.set(d,P.s.stundenAm(d)||0);return std.get(d)};
const stunden=(a,b)=>{let s=0;const h0=P.today();for(let d=a<h0?h0:a;d<=b;d=P.addD(d,1))s+=stundenAm(d);return s};
function kontext(){
 const z=Karte.zustand(),heute=P.today(),r=roh(),span=z.span,von=z.start,bis=P.addD(von,span-1);
 const abschnitte=Array.from({length:z.N},(_,j)=>{const a=P.addD(von,j*z.bins),b=P.addD(a,z.bins-1);return{j,a,b,stunden:stunden(a,b),gebucht:b<heute?0:(P.s.minuten(null,a<heute?heute:a,b)||0)/60}});
 return{...r,heute,span,N:z.N,tage:z.bins,von,bis,rvon:P.addD(heute,-span+span*Math.min(0,z.offset)),rbis:P.addD(heute,span*Math.min(0,z.offset)),abschnitte,reihe:z.reihe,bereiche:AREAS,namen:AREAS.map(a=>P.AREA[a]),stunden,stundenAm,f:Look.f,
  in(d){if(!d)return -1;const j=Math.floor(P.diffD(von,d)/z.bins);return d<heute&&z.offset===0?0:j<0||j>=z.N?-1:j}}}

/* ==================== Anmelden und Strukturpunkte ==================== */
function dazu(l){L.set(l.id,l);malen()}
const da=()=>REIHE.map(id=>L.get(id)).filter(Boolean);
const farbe=l=>typeof l.farbe==='function'?l.farbe(Look.f):Look.f[l.farbe||'a'];
function malen(){
 set(male,h`<button type="button" class="mal zurueck" data-linse=""><canvas width="1" height="1" aria-hidden="true"></canvas><span>Karte</span></button>${da().map(l=>h`<button type="button" class="mal" data-linse="${l.id}" aria-pressed="false" data-tip="${l.name+'\n'+l.frage}"><canvas aria-hidden="true"></canvas><span>${l.name}</span><b></b></button>`)}`);
 for(const b of male.querySelectorAll('.mal'))b.onclick=()=>b.dataset.linse&&b.dataset.linse!==O.offen?.id?auf(b.dataset.linse,b):zu();
 const d=el('linsenRegeln');if(d)set(d,h`${da().map(l=>h`<h3>${l.name}</h3><p>${l.regeln||l.frage}</p>`)}`);
 werte();setzen()}
/* Kurzwert am Strukturpunkt, zum Beispiel die Zahl der Bruchzonen */
function werte(){if(feld.hidden||!L.size)return;const K=kontext();for(const l of da()){let w='';try{w=l.wert?.(K)??''}catch(e){console.error('Linse '+l.id+':',e)}const b=male.querySelector(`[data-linse="${l.id}"]`);if(!b)continue;b.lastElementChild.textContent=w;b.setAttribute('aria-label',l.name+(w!==''?', '+w:'')+'. '+l.frage)}}
/* Plätze der Strukturpunkte: vier an den Flanken der Karte, die Chronik fern am Horizont. Am Handy stehen sie in einer Reihe unter dem Auge. */
const PLATZ={bruch:[-1.19,-.62],wasser:[-1.19,.5],visier:[1.19,.5],gefuege:[1.19,-.62]};
function ort(id){const m=Karte.mass;if(!m||!Karte.pr)return null;
 if(m.mobil){const n=REIHE.indexOf(id);return{x:m.W*(.1+.2*n),y:m.H*(id==='chronik'?.165:.19),s:id==='chronik'?.82:1,fern:id==='chronik'}}
 if(id==='chronik')return{x:m.W*(.755-m.yaw*.16),y:Math.max(46,m.H*(.165+(.69-m.pitch)*.1)),s:.72,fern:true};
 const p=Karte.pr(...PLATZ[id],0);return{x:M.clamp(p[0],50,m.W-50),y:M.clamp(p[1]-(m.H<340&&(id==='bruch'||id==='gefuege')?26:0),m.H*.2,m.H-64),s:1+.12*(p[2]||0),fern:false}}
function setzen(){if(O.offen)return;for(const b of male.querySelectorAll('.mal[data-linse]')){const p=b.dataset.linse&&ort(b.dataset.linse);if(!p)continue;const o=land.offsetTop;b.style.left=Math.round(p.x)+'px';b.style.top=Math.round(p.y+o)+'px';b.style.setProperty('--s',p.s);b.classList.toggle('fern',p.fern)}}
/* Zeichnet einen Strukturpunkt: platonischer Körper mit dem Zeichen der Linse */
const PFAD=new Map(),pfad=d=>{if(!PFAD.has(d))PFAD.set(d,new Path2D(d));return PFAD.get(d)};
function zeichen(c,l,x,y,r,col){c.save();c.translate(x,y);c.scale(r/12,r/12);c.translate(-12,-12);c.strokeStyle=c.fillStyle=col;c.lineWidth=1.7;c.lineJoin=c.lineCap='round';if(l.zeichenFuellung)c.fill(pfad(l.zeichenFuellung));if(l.zeichen)c.stroke(pfad(l.zeichen));c.restore()}
function koerper(c,l,x,y,r,t,col,a=1){const w=REIHE.indexOf(l.id);for(const[x1,y1,x2,y2,z]of M.koerperLinien(l.koerper,x,y,r,t*.35+w,.45+.12*Math.sin(t*.3+w),t*.11)){c.globalAlpha=a*(.32+.55*(z+1)/2);c.strokeStyle=col;c.lineWidth=1+.55*(z+1)/2;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}c.globalAlpha=1}
let mt=0;
function malBilder(ms){for(const b of male.querySelectorAll('.mal[data-linse]')){const l=L.get(b.dataset.linse),c=b.firstElementChild;if(!l||!b.offsetWidth)continue;const D=Math.min(2,devicePixelRatio||1),n=c.clientWidth;if(c.width!==Math.round(n*D)){c.width=c.height=Math.round(n*D)}const q=c.getContext('2d');q.setTransform(D,0,0,D,0,0);q.clearRect(0,0,n,n);const f=farbe(l),t=bewegt()?ms*.001:3;
  if(l.malMal)l.malMal(q,n/2,n/2,n*.44,t,f);else koerper(q,l,n/2,n/2,n*.44,t,f);q.fillStyle=Look.f.dunkel;q.globalAlpha=.72;q.beginPath();q.arc(n/2,n/2,n*.23,0,M.TAU);q.fill();q.globalAlpha=1;zeichen(q,l,n/2,n/2,n*.2,Look.f.hell)}}
let mraf=0;function malSchleife(ms){mraf=0;if(feld.hidden||document.hidden)return;if(ms-mt>60){mt=ms;malBilder(ms)}if(bewegt())mraf=Look.spaeter(malSchleife,Look.handy()?160:80)}
const malLauf=()=>{if(!mraf)mraf=Look.spaeter(malSchleife,0)};

/* ==================== Öffnen und Schließen ==================== */
function auf(id,knopf){
 const l=L.get(id);if(!l||feld.hidden)return;const war=O.offen;if(war?.ende)try{war.ende(O.m)}catch(_){}
 const r=(knopf||male).getBoundingClientRect();
 O.offen=l;O.wahl=O.hover=null;O.zx=O.zy=0;O.zz=1;O.k0='';O.takt=l.takt||40;
 zone.classList.add('linse');zone.dataset.linse=id;zone.classList.remove('oculus');document.body.classList.add('linsenblick');
 flaeche.hidden=tafel.hidden=false;for(const b of male.querySelectorAll('.mal')){b.style.left=b.style.top='';b.setAttribute('aria-pressed',String(b.dataset.linse===id))}
 if(!war){O.flug=true}else O.flug=false;
 rechne();const z=flaeche.getBoundingClientRect();O.von={x:r.left+r.width/2-z.left,y:r.top+r.height/2-z.top};O.start=performance.now();
 flaeche.setAttribute('aria-label',l.name+'. '+l.frage+' Pfeiltasten wechseln den Punkt, Eingabetaste öffnet ihn, Escape führt zurück.');
 if(!war)zone.scrollIntoView({block:'start'});flaeche.focus({preventScroll:true});lauf()}
function zu(still=false){
 const l=O.offen;if(!l)return;if(l.ende)try{l.ende(O.m)}catch(_){}
 O.offen=O.m=O.wahl=O.hover=null;zone.classList.remove('linse');delete zone.dataset.linse;document.body.classList.remove('linsenblick');flaeche.hidden=tafel.hidden=tip.hidden=true;
 for(const b of male.querySelectorAll('.mal'))b.setAttribute('aria-pressed','false');
 /* Die Chronik zeigt den Rückblick. Zurück auf der Karte gilt wieder deren Zeitraum. */
 {const q=Karte.zustand().abschnitte,e=el('epoch'),kz=d=>d.slice(8,10)+'.'+d.slice(5,7)+'.'+d.slice(2,4);if(e&&q?.length)e.textContent=kz(q[0].a)+' – '+kz(q[q.length-1].b)}
 Karte.fertig=false;Karte.weiter();if(!still)male.querySelector(`[data-linse="${l.id}"]`)?.focus({preventScroll:true})}
/* Fläche: B.x,B.y,B.w,B.h ist der freie Bereich neben der Tafel, B.W,B.H die ganze Zeichenfläche */
function masse(){const W=flaeche.clientWidth,H=flaeche.clientHeight,D=Math.min(2,devicePixelRatio||1);if(!W||!H)return null;
 const rand=!mobil()&&!tafel.hidden?tafel.offsetWidth:0,flach=innerHeight<=500&&innerWidth>innerHeight&&innerWidth<1200,unten=flach?52:mobil()||innerWidth<=1300||zone.clientWidth<=1120?102:56,w=W-rand,h0=H-unten;
 return{W,H,D,x:0,y:0,w,h:h0,cx:w/2,cy:h0/2,r:Math.min(w,h0)/2-(mobil()?10:18),mobil:mobil(),breit:w>=760}}
function rechne(){
 const l=O.offen;if(!l)return;const K=O.k=kontext(),B=masse();if(!B)return;
 try{O.m=l.rechne(K)||{};O.m.punkte=O.m.punkte||[];groesse(B);schreibe()}catch(e){console.error('Linse '+l.id+':',e);O.m={punkte:[],fehler:true};set(tafel,h`${kopf(l)}<p class="lt-satz">Diese Linse lässt sich gerade nicht berechnen. Dein Plan ist davon nicht betroffen.</p>`)}
 const e=el('epoch'),z=O.m.zeitraum||(l.rueck?[K.rvon,K.rbis]:[K.von,K.bis]),kz=d=>d.slice(8,10)+'.'+d.slice(5,7)+'.'+d.slice(2,4);if(e)e.textContent=kz(z[0])+' – '+kz(z[1]);O.dreck=true;lauf()}
function groesse(B){O.b=B;if(flaeche.width!==Math.round(B.W*B.D)||flaeche.height!==Math.round(B.H*B.D)){flaeche.width=Math.round(B.W*B.D);flaeche.height=Math.round(B.H*B.D)}O.offen.baue?.(O.m,B,O.k);O.dreck=true}

/* ==================== Tafel ==================== */
const kopf=l=>h`<div class="lt-kopf"><h2>${l.name}</h2><p>${l.frage}</p><button type="button" class="lt-zu" data-act="linse.zu" aria-label="Zurück zur Karte">×</button></div>`;
const reihe=(z,an)=>h`<li class="lt-z${an?' an':''}"${z.farbe?h` style="--k:${z.farbe}"`:''}><button type="button" class="lt-w" data-act="linse.wahl" data-w="${z.id}" data-k="lw${z.id}" aria-pressed="${an}"><span class="lt-t">${z.titel}</span>${z.wert!=null&&z.wert!==''?h`<span class="lt-v">${z.wert}</span>`:''}${z.info?h`<small>${z.info}</small>`:''}</button>${an&&(z.mehr||P.it(z.id))?h`<div class="lt-m">${z.mehr||''}${P.it(z.id)?h`<button type="button" class="b klein" data-ed="${z.id}">Eintrag öffnen</button>`:''}</div>`:''}</li>`;
function schreibe(){
 const l=O.offen;if(!l||!O.m)return;const t=l.tafel(O.m,O.wahl,O.k)||{},oben=tafel.scrollTop,fok=document.activeElement?.closest?.('#linsenTafel [data-k]')?.dataset.k;
 set(tafel,h`${kopf(l)}${t.satz?h`<p class="lt-satz" aria-live="polite">${t.satz}</p>`:''}${t.werte?.length?h`<dl class="lt-werte">${t.werte.map(([n,w,tp])=>h`<div${tp?h` data-tip="${tp}"`:''}><dt>${n}</dt><dd>${w}</dd></div>`)}</dl>`:''}${t.vor||''}${t.knoepfe?.length?h`<div class="row lt-kn">${t.knoepfe.map((k,i)=>h`<button type="button" class="b klein" data-act="linse.knopf" data-w="${i}" data-k="lk${i}"${k.an!=null?h` aria-pressed="${!!k.an}"`:''}>${k.text}</button>`)}</div>`:''}${P.slots('linse',l,t)}${(t.gruppen||[]).map((q,i)=>h`<section class="lt-g"${q.farbe?h` style="--k:${q.farbe}"`:''}><h3>${q.id?h`<button type="button" data-act="linse.wahl" data-w="${q.id}" data-k="lg${q.id}" aria-pressed="${O.wahl===q.id}">${q.titel}</button>`:q.titel}</h3>${q.text?h`<p>${q.text}</p>`:''}<ul>${q.zeilen.slice(0,O['mehr'+i]||q.max||8).map(z=>reihe(z,O.wahl===z.id))}</ul>${q.zeilen.length>(O['mehr'+i]||q.max||8)?h`<button type="button" class="lnk" data-act="linse.mehr" data-w="${i}">Weitere ${q.zeilen.length-(O['mehr'+i]||q.max||8)} zeigen</button>`:''}</section>`)}${t.leer?h`<p class="lt-leer">${t.leer}</p>`:''}${t.nach||''}${t.rechnung?h`<details class="lt-r" data-auf="linse-${l.id}"${P.auf('linse-'+l.id)}><summary>So wird gerechnet</summary>${t.rechnung}</details>`:''}`);
 O.t=t;O.folge=(t.gruppen||[]).flatMap(q=>[...(q.id?[q.id]:[]),...q.zeilen.map(z=>z.id)]);tafel.scrollTop=oben;if(fok)tafel.querySelector(`[data-k="${CSS.escape(fok)}"]`)?.focus({preventScroll:true})}
function waehle(id,zeigen=true){
 const l=O.offen;if(!l)return;O.wahl=O.wahl===id?null:id;l.gewaehlt?.(O.m,O.wahl,O.b,O.k);
 const i=(O.t?.gruppen||[]).findIndex(q=>q.zeilen.some((z,n)=>z.id===O.wahl&&n>=(O['mehr'+(O.t.gruppen.indexOf(q))]||q.max||8)));if(i>=0)O['mehr'+i]=999;
 schreibe();if(zeigen&&O.wahl&&!mobil())tafel.querySelector('.lt-z.an')?.scrollIntoView({block:'nearest'});O.dreck=true;lauf()}
P.act('linse.zu',()=>zu());P.act('linse.wahl',b=>{waehle(b.dataset.w,false)});P.act('linse.mehr',b=>{O['mehr'+b.dataset.w]=(O['mehr'+b.dataset.w]||8)+30;schreibe()});P.act('linse.knopf',b=>{const k=O.t?.knoepfe?.[+b.dataset.w];if(k){k.los(O.m,O.k);if(O.offen&&k.neu)rechne();else schreibe();O.dreck=true;lauf()}});

/* ==================== Bild ==================== */
function lauf(){Look.halt(O.spaet);O.spaet=null;if(!O.raf&&O.offen)O.raf=requestAnimationFrame(schritt)}
function schritt(ms){O.raf=0;const l=O.offen;if(!l||feld.hidden||document.hidden)return;
 const auf=bewegt()?M.clamp((ms-O.start)/1150):1,laeuft=bewegt()||auf<1;
 if(O.dreck||laeuft&&ms-O.letzt>=O.takt){O.letzt=ms;O.dreck=false;const a=performance.now();bild(ms,auf);const d=performance.now()-a;O.takt=M.clamp(d*2.2,l.takt||40,140);O.dauer=d}
 /* Beim Öffnen flüssig, danach im gemeinsamen Takt */
 if(auf<1||O.dreck)O.raf=requestAnimationFrame(schritt);else if(laeuft)O.spaet=Look.spaeter(ms=>{O.spaet=null;if(!O.raf)schritt(ms)},O.takt)}
function bild(ms,auf){
 const l=O.offen,m=O.m,B=O.b;if(!m||!B||m.fehler){g.clearRect(0,0,flaeche.width,flaeche.height);return}
 const t=bewegt()?ms*.001:7.3,f={auf:M.weich(M.clamp((auf-.25)/.75)),roh:auf,hover:O.hover,wahl:O.wahl,ruhig:!bewegt(),reihe:O.k.reihe,f:Look.f,zoom:O.zz};
 g.setTransform(B.D,0,0,B.D,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.shadowBlur=0;g.setLineDash([]);g.clearRect(0,0,B.W,B.H);
 g.save();if(!l.eigenerZoom){g.translate(B.cx+O.zx,B.cy+O.zy);g.scale(O.zz,O.zz);g.translate(-B.cx,-B.cy)}
 try{l.male(g,m,B,t,f)}catch(e){if(!m.gemeldet){m.gemeldet=true;console.error('Linse '+l.id+':',e)}}g.restore();
 if(auf<1)uebergang(auf,t)}
/* Übergang: Der Körper des Strukturpunkts öffnet sich, und jeder Schritt fliegt von seinem Platz auf der Karte an seinen Platz in der Linse. */
function uebergang(a,t){const l=O.offen,B=O.b,F=Look.f,e=M.einaus(a),c=farbe(l);g.setTransform(B.D,0,0,B.D,0,0);
 const x=M.mix(O.von.x,B.cx,e),y=M.mix(O.von.y,B.cy,e),r=M.mix(26,Math.hypot(B.W,B.H),Math.pow(e,2.2));koerper(g,l,x,y,r,t+e*2.4,c,1-Math.pow(a,3));
 if(!O.flug)return;const dy=land.offsetTop-flaeche.offsetTop;
 for(const p of O.m.punkte){if(p.kein)continue;const s=Karte.ort(p.id),q=s?[s[0],s[1]+dy]:[B.w*(.1+.8*((M.hash(p.id)%997)/997)),B.h+30],v=M.clamp(a*1.35-.35*((M.hash(p.id)>>3)%100)/100),w=M.einaus(v),bog=Math.sin(Math.PI*w)*(30+(M.hash(p.id)%60));
  if(v>=1)continue;const px=M.mix(q[0],p.x,w)+bog*Math.cos(p.x),py=M.mix(q[1],p.y,w)-bog*.5;g.globalAlpha=.25+.7*(1-Math.abs(w-.5));g.fillStyle=p.farbe||Look.f.bereich[p.i]||F.a;g.beginPath();g.arc(px,py,1.6+1.2*(1-w),0,M.TAU);g.fill()}
 g.globalAlpha=1}

/* ==================== Zeigen, Tippen, Ziehen, Tasten ==================== */
const stelle=e=>{const r=flaeche.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,B=O.b;return O.offen.eigenerZoom?[x,y,x,y]:[(x-B.cx-O.zx)/O.zz+B.cx,(y-B.cy-O.zy)/O.zz+B.cy,x,y]};
/* Treffer: eigene Prüfung der Linse, sonst der nächste Punkt aus M.punkte, sonst die Zone aus M.zonen ({id,poly,titel}) */
function treffer(x,y,grob){const l=O.offen,m=O.m;if(!l||!m)return null;if(l.treffer){const z=l.treffer(m,x,y,grob);if(z!==undefined)return z}
 let b=null,d=1/0;for(const p of m.punkte){if(p.stumm)continue;const q=Math.hypot(p.x-x,p.y-y)-(p.r||4);if(q<d){d=q;b=p}}if(b&&d<(grob?20:9)/O.zz)return b;
 let z=null,A=1/0;for(const q of m.zonen||[])if(M.imVieleck(x,y,q.poly)){const a=Math.abs(M.flaeche(q.poly));if(a<A){A=a;z=q}}return z}
let zug=null;
flaeche.addEventListener('pointerdown',e=>{if(e.button||zug||!O.offen||!O.b)return;const[x,y]=stelle(e);zug={id:e.pointerId,x:e.clientX,y:e.clientY,zx:O.zx,zy:O.zy,px:x,py:y,weit:false,touch:e.pointerType==='touch'};flaeche.setPointerCapture(e.pointerId)});
flaeche.addEventListener('pointermove',e=>{if(!O.offen||!O.b)return;
 if(zug&&zug.id===e.pointerId){const dx=e.clientX-zug.x,dy=e.clientY-zug.y;if(Math.hypot(dx,dy)>6)zug.weit=true;if(zug.weit){tip.hidden=true;const[x,y]=stelle(e);if(O.offen.ziehe?.(O.m,O.b,{dx:x-zug.px,dy:y-zug.py,x,y,start:!zug.los})){zug.los=true;zug.px=x;zug.py=y}else if(!O.offen.ziehe){O.zx=zug.zx+dx;O.zy=zug.zy+dy}O.dreck=true;lauf()}return}
 const[x,y,rx,ry]=stelle(e),p=treffer(x,y,false),id=p?.id??null;flaeche.style.cursor=p?'pointer':'grab';if(id!==O.hover){O.hover=id;O.dreck=true;lauf()}
 const s=p&&(p.tip||p.titel);tip.hidden=!s||e.pointerType==='touch';if(!tip.hidden){tip.textContent=s;const w=tip.offsetWidth,hh=tip.offsetHeight;tip.style.left=M.clamp(rx+16,6,Math.max(6,O.b.w-w-6))+'px';tip.style.top=flaeche.offsetTop+(ry+20+hh>O.b.H?ry-hh-12:ry+20)+'px'}});
flaeche.addEventListener('pointerleave',()=>{tip.hidden=true;if(O.hover){O.hover=null;O.dreck=true;lauf()}});
flaeche.addEventListener('pointercancel',()=>{if(zug?.weit)O.offen?.losgelassen?.(O.m,O.b,true);zug=null});
flaeche.addEventListener('pointerup',e=>{if(!zug||zug.id!==e.pointerId)return;const z=zug;zug=null;if(z.weit){O.offen?.losgelassen?.(O.m,O.b);O.dreck=true;lauf();return}const[x,y]=stelle(e),p=treffer(x,y,z.touch);if(p)waehle(p.id);else if(O.wahl)waehle(O.wahl)});
flaeche.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey||!O.offen)return;e.preventDefault();zoome(Math.exp(-e.deltaY*.004))},{passive:false});
function zoome(f){if(O.offen?.zoome){O.offen.zoome(O.m,f,O.b)}else O.zz=M.clamp(O.zz*f,.6,5);O.dreck=true;lauf()}
/* Zwei Finger (start.js): vergrößern um f, verschieben um dx, dy, der Punkt x, y bleibt dabei unter den Fingern */
const loslassen=()=>{if(zug?.weit)O.offen?.losgelassen?.(O.m,O.b,true);zug=null};
function finger(f,dx,dy,x,y){const l=O.offen,B=O.b;if(!l||!B||!O.m)return;if(l.zoome){zoome(f);return}const z=O.zz;O.zz=M.clamp(z*f,.6,5);const k=O.zz/z;O.zx=(O.zx-(x-B.cx))*k+(x-B.cx)+dx;O.zy=(O.zy-(y-B.cy))*k+(y-B.cy)+dy;O.dreck=true;lauf()}
flaeche.addEventListener('keydown',e=>{if(!O.offen)return;const F=O.folge||[];
 if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)&&F.length){e.preventDefault();e.stopPropagation();const n=F.indexOf(O.wahl),d=e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1;const z=F[n<0?(d>0?0:F.length-1):(n+d+F.length)%F.length];O.wahl=null;waehle(z)}
 else if(e.key==='Enter'&&O.wahl){e.preventDefault();tafel.querySelector('.lt-z.an [data-ed]')?.click()}});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!O.offen||feld.hidden||document.querySelector('dialog[open]'))return;e.preventDefault();e.stopImmediatePropagation();if(O.wahl){waehle(O.wahl);flaeche.focus({preventScroll:true})}else zu()},true);
/* Kameraknöpfe der Karte bedienen auch die Linse */
for(const[id,f]of[['lessZ',()=>zoome(1/1.25)],['moreZ',()=>zoome(1.25)],['northZ',()=>{O.zx=O.zy=0;O.zz=1;O.offen.mitte?.(O.m,O.b,O.k);O.dreck=true;lauf()}]])el(id).addEventListener('click',e=>{if(!O.offen)return;e.stopImmediatePropagation();f()},true);

/* ==================== Anbindung ==================== */
Karte.nach(()=>{setzen();malLauf()});
/* neu(): nach Änderungen am Plan, Zeitraum oder Bereich. Rechnet nur, wenn sich wirklich etwas geändert hat. */
/* Beim Start steht erst die Karte, die Kurzwerte der Linsen folgen gleich danach */
let warm=false;
function neu(){if(feld.hidden)return;if(warm)werte();else{warm=true;setTimeout(werte,300)}if(!O.offen)return;const z=Karte.zustand(),k=[P.rev,P.today(),z.span,z.offset,z.reihe].join();if(k===O.k0)return;O.k0=k;for(const q in O)if(q.startsWith('mehr'))delete O[q];rechne()}
Look.neu(()=>{Muster.css();if(!L.size)return;malBilder(performance.now());malLauf();if(O.offen&&O.k){O.k.f=Look.f;O.b&&O.offen.baue?.(O.m,O.b,O.k);schreibe();O.dreck=true;lauf()}});
new ResizeObserver(()=>{if(!O.offen||!O.m)return;const B=masse();if(B&&(!O.b||B.W!==O.b.W||B.H!==O.b.H||B.w!==O.b.w)){groesse(B);lauf()}}).observe(flaeche);
document.addEventListener('visibilitychange',()=>{lauf();malLauf()});
new MutationObserver(()=>{O.dreck=true;lauf();malLauf()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-mv']});
P.hook('draw','',()=>{malLauf();if(feld.hidden&&O.offen)zu(true)});
Muster.css();
return{dazu,auf,zu,neu,finger,loslassen,get offen(){return O.offen},O,koerper,zeichen,kontext,roh,farbe,REIHE,AREAS}})();
