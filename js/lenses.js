'use strict';
/* Lenses: five structure points on the battlefield. Each opens a different view of the same steps.
   This frame provides data (K), area (B), loop, hits, panel and transition. The lenses themselves are in lens-*.js and register with Linsen.dazu({…}).
   Nothing here changes the plan. */
const Linsen=(()=>{
const{h,set}=P,M=Mathe,el=id=>document.getElementById(id),AREAS=P.BEREICHE;
/* Short name of an area for narrow places */
const kurzB=a=>{const t=P.AREA[a],k=t===P.ERSTE[a]&&{sicht:'Visib.',projekt:'Projects'}[a];return k||(t.length>8?t.slice(0,7).trim()+'.':t)};
const REIHE=['bruch','wasser','visier','gefuege','chronik'],L=new Map();
const zone=el('theatre'),feld=el('field'),land=el('land'),flaeche=el('linse'),male=el('male'),tafel=el('linsenTafel'),tip=el('linsenTip'),g=flaeche.getContext('2d');
/* zx,zy,zz: pan and zoom by hand. sx,sy: shift that keeps the chosen point in the middle of what the sheet leaves free. e: result of a shake, neigt: until when a tilt has to be drawn. */
const O={offen:null,m:null,b:null,k:null,wahl:null,hover:null,start:0,von:null,zx:0,zy:0,zz:1,sx:0,sy:0,fest:null,raf:0,letzt:0,takt:40,dreck:true,sauber:false,k0:'',e:null,n:0,neigt:0,bl:0,q:1,grob:1,hand:0,get bogen(){return bogen}};
const bewegt=()=>document.documentElement.dataset.mv==='an',mobil=()=>innerWidth<=760;
/* On an upright phone the panel is a sheet (js/phone.js). GUCK is what always shows of it: handle, name, question and three lines. On a narrow phone the question has a row of its own and the sentence four lines. */
const hoch=()=>!!P.mod.handy?.hoch?.(),klein=()=>!!P.mod.handy?.klein?.();let GUCK=134;

/* ==================== Data for all lenses ==================== */
/* Raw data per step, independent of map layer and time range. Valid until the next change to the plan. */
const roh=()=>P.memo('linsen-roh',()=>{
 const heute=P.today(),in7=P.addD(heute,7),bereich=x=>AREAS.indexOf(P.area(x));
 const mach=x=>{const min=P.s.minuten(x.id)||0,h0=+x.h||0,anc=P.anc(x),f=x.st==='fertig';
  return{id:x.id,x,i:bereich(x),titel:x.t,ziel:anc.length?anc[anc.length-1].id:'',etappe:anc.length>1?anc[0].id:'',h:h0,min,rest:f?0:Math.max(0,h0-min/60),frist:x.e||'',plan:x.pd||'',datum:x.pd||x.e||'',fertig:f,erledigt:f?x.d||'':'',geparkt:P.parked(x),
   verschoben:+x.vs||0,ueber:P.late(x),verpasst:!f&&!!x.pd&&x.pd<heute,bald:!f&&!!x.e&&x.e>=heute&&x.e<in7,mehr:h0>=.5&&min>=h0*90,vor:String(x.dp||'').split(/\s+/).filter(id=>P.it(id)),wartet:f?[]:(P.s.blockiert(x)||[]).map(b=>b.id||b),kosten:+x.c||0,muss:!!x.mu}};
 const alle=P.items().filter(P.isLeaf).map(mach),schritte=alle.filter(s=>!s.geparkt),map=new Map(alle.map(s=>[s.id,s]));
 return{alle,schritte,offene:schritte.filter(s=>!s.fertig),fertige:schritte.filter(s=>s.fertig),geparkte:alle.filter(s=>s.geparkt),schritt:id=>map.get(id)||null}});
const std=new Map();let stdRev='';
/* Free hours between two days (inclusive), from today, without time already logged */
const stundenAm=d=>{const r=P.rev+P.today();if(r!==stdRev){std.clear();stdRev=r}if(!std.has(d))std.set(d,P.s.stundenAm(d)||0);return std.get(d)};
const stunden=(a,b)=>{let s=0;const h0=P.today();for(let d=a<h0?h0:a;d<=b;d=P.addD(d,1))s+=stundenAm(d);return s};
function kontext(){
 const z=Karte.zustand(),heute=P.today(),r=roh(),span=z.span,von=z.start,bis=P.addD(von,span-1);
 const abschnitte=Array.from({length:z.N},(_,j)=>{const a=P.addD(von,j*z.bins),b=P.addD(a,z.bins-1);return{j,a,b,stunden:stunden(a,b),gebucht:b<heute?0:(P.s.minuten(null,a<heute?heute:a,b)||0)/60}});
 return{...r,heute,span,N:z.N,tage:z.bins,von,bis,rvon:P.addD(heute,-span+span*Math.min(0,z.offset)),rbis:P.addD(heute,span*Math.min(0,z.offset)),abschnitte,reihe:z.reihe,bereiche:AREAS,namen:AREAS.map(a=>P.AREA[a]),kurz:AREAS.map(kurzB),stunden,stundenAm,f:Look.f,
  in(d){if(!d)return -1;const j=Math.floor(P.diffD(von,d)/z.bins);return d<heute&&z.offset===0?0:j<0||j>=z.N?-1:j}}}

/* ==================== Registration and structure points ==================== */
function dazu(l){L.set(l.id,l);malen();
 if(l.schuettle)P.mod.motion?.dazu({ort:'linse:'+l.id,name:l.stoss.name,text:l.stoss.text,schuettel:(kraft,{quelle})=>schuettle(kraft,quelle),neige:()=>{O.neigt=performance.now()+260;lauf()},hinweis:tipp,gilt:()=>/* A lens that was replaced stays registered: it must not judge the model of the new one */O.offen===l&&!!O.m&&!O.m.fehler&&l.stoss.gilt?.(O.m,O.k)!==false})}
const da=()=>REIHE.map(id=>L.get(id)).filter(Boolean);
const farbe=l=>typeof l.farbe==='function'?l.farbe(Look.f):Look.f[l.farbe||'a'];
function malen(){
 set(male,h`<button type="button" class="mal zurueck" data-linse=""><canvas width="1" height="1" aria-hidden="true"></canvas><span>Map</span></button>${da().map(l=>h`<button type="button" class="mal" data-linse="${l.id}" aria-pressed="false" data-tip="${l.name+'\n'+l.frage}"><canvas aria-hidden="true"></canvas><span>${l.name}</span><b></b></button>`)}`);
 for(const b of male.querySelectorAll('.mal'))b.onclick=()=>b.dataset.linse&&b.dataset.linse!==O.offen?.id?auf(b.dataset.linse,b):zu();
 const d=el('linsenRegeln');if(d)set(d,h`${da().map(l=>h`<h3>${l.name}</h3><p>${l.regeln||l.frage}</p>`)}`);
 werte();setzen()}
/* Short value at the structure point, for example the number of fault zones */
function werte(){if(feld.hidden||!L.size)return;const K=kontext();for(const l of da()){let w='';try{w=l.wert?.(K)??''}catch(e){console.error('Lens '+l.id+':',e)}const b=male.querySelector(`[data-linse="${l.id}"]`);if(!b)continue;b.lastElementChild.textContent=w;b.setAttribute('aria-label',l.name+(w!==''?', '+w:'')+'. '+l.frage)}}
/* Places of the structure points: four at the sides of the map, the Chronicle far away on the horizon. On the phone they stand in a row below the eye. */
const PLATZ={bruch:[-1.19,-.62],wasser:[-1.19,.5],visier:[1.19,.5],gefuege:[1.19,-.62]};
function ort(id){const m=Karte.mass;if(!m||!Karte.pr)return null;
 if(m.mobil){const n=REIHE.indexOf(id);return{x:m.W*(.1+.2*n),y:m.H*(id==='chronik'?.165:.19),s:id==='chronik'?.82:1,fern:id==='chronik'}}
 if(id==='chronik')return{x:m.W*(.755-m.yaw*.16),y:Math.max(46,m.H*(.165+(.69-m.pitch)*.1)),s:.72,fern:true};
 const p=Karte.pr(...PLATZ[id],0);return{x:M.clamp(p[0],50,m.W-50),y:M.clamp(p[1]-(m.H<340&&(id==='bruch'||id==='gefuege')?26:0),m.H*.2,m.H-64),s:1+.12*(p[2]||0),fern:false}}
function setzen(){if(O.offen)return;for(const b of male.querySelectorAll('.mal[data-linse]')){const p=b.dataset.linse&&ort(b.dataset.linse);if(!p)continue;const o=land.offsetTop;b.style.left=Math.round(p.x)+'px';b.style.top=Math.round(p.y+o)+'px';b.style.setProperty('--s',p.s);b.classList.toggle('fern',p.fern);const l=L.get(b.dataset.linse),w=l.hinweis?.();if(w){b.dataset.tip=l.name+'\n'+l.frage+'\n'+w;b.setAttribute('aria-description',w)}}}
/* Draws a structure point: platonic solid with the sign of the lens */
const PFAD=new Map(),pfad=d=>{if(!PFAD.has(d))PFAD.set(d,new Path2D(d));return PFAD.get(d)};
function zeichen(c,l,x,y,r,col){c.save();c.translate(x,y);c.scale(r/12,r/12);c.translate(-12,-12);c.strokeStyle=c.fillStyle=col;c.lineWidth=1.7;c.lineJoin=c.lineCap='round';if(l.zeichenFuellung)c.fill(pfad(l.zeichenFuellung));if(l.zeichen)c.stroke(pfad(l.zeichen));c.restore()}
function koerper(c,l,x,y,r,t,col,a=1){const w=REIHE.indexOf(l.id);for(const[x1,y1,x2,y2,z]of M.koerperLinien(l.koerper,x,y,r,t*.35+w,.45+.12*Math.sin(t*.3+w),t*.11)){c.globalAlpha=a*(.32+.55*(z+1)/2);c.strokeStyle=col;c.lineWidth=1+.55*(z+1)/2;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}c.globalAlpha=1}
let mt=0;
function malBilder(ms){for(const b of male.querySelectorAll('.mal[data-linse]')){const l=L.get(b.dataset.linse),c=b.firstElementChild;if(!l||!b.offsetWidth)continue;const D=Math.min(2,devicePixelRatio||1),n=c.clientWidth;if(c.width!==Math.round(n*D)){c.width=c.height=Math.round(n*D)}const q=c.getContext('2d');q.setTransform(D,0,0,D,0,0);q.clearRect(0,0,n,n);const f=farbe(l),t=bewegt()?ms*.001:3;
  if(l.malMal)l.malMal(q,n/2,n/2,n*.44,t,f);else koerper(q,l,n/2,n/2,n*.44,t,f);q.fillStyle=Look.f.dunkel;q.globalAlpha=.72;q.beginPath();q.arc(n/2,n/2,n*.23,0,M.TAU);q.fill();q.globalAlpha=1;zeichen(q,l,n/2,n/2,n*.2,Look.f.hell)}}
let mraf=0;function malSchleife(ms){mraf=0;if(feld.hidden||document.hidden)return;if(ms-mt>60){mt=ms;malBilder(ms)}if(bewegt())mraf=Look.spaeter(malSchleife,Look.handy()?160:80)}
const malLauf=()=>{if(!mraf)mraf=Look.spaeter(malSchleife,0)};

/* ==================== Opening and closing ==================== */
function auf(id,knopf){
 const l=L.get(id);if(!l||feld.hidden)return;const war=O.offen;if(war?.ende)try{war.ende(O.m)}catch(_){}
 const r=(knopf||male).getBoundingClientRect();
 O.offen=l;O.m=O.wahl=O.hover=O.e=O.fest=O.tipp=null;O.n=0;O.zx=O.zy=O.sx=O.sy=0;O.zz=1;O.k0='';O.takt=l.takt||40;
 zone.classList.add('linse');zone.dataset.linse=id;zone.classList.remove('oculus');document.body.classList.add('linsenblick');
 flaeche.hidden=tafel.hidden=false;for(const b of male.querySelectorAll('.mal')){b.style.left=b.style.top='';b.setAttribute('aria-pressed',String(b.dataset.linse===id))}
 if(!war){O.flug=true}else O.flug=false;
 tafel.scrollTop=0;rechne();blatt();const z=flaeche.getBoundingClientRect();O.von={x:r.left+r.width/2-z.left,y:r.top+r.height/2-z.top};O.start=performance.now();
 flaeche.setAttribute('aria-label',l.name+'. '+l.frage+' Arrow keys move between points, Enter opens one, Escape goes back.');
 if(!war&&!klein())zone.scrollIntoView({block:'start'});flaeche.focus({preventScroll:true});lauf()}
/* Back closes the answer to a shake first, then the lens */
function zu(still=false){
 const l=O.offen;if(!l)return;if(O.e&&!still){beruhige();return}if(l.ende)try{l.ende(O.m)}catch(_){}
 O.offen=O.m=O.wahl=O.hover=O.e=null;bogen?.zu();bogen=null;zone.classList.remove('linse');delete zone.dataset.linse;document.body.classList.remove('linsenblick');flaeche.hidden=tafel.hidden=tip.hidden=true;
 for(const b of male.querySelectorAll('.mal'))b.setAttribute('aria-pressed','false');
 /* The Chronicle shows the past. Back on the map, the map's own time range applies again. */
 {const q=Karte.zustand().abschnitte,e=el('epoch'),kz=d=>P.fDk(d)+' '+d.slice(2,4);if(e&&q?.length)e.textContent=kz(q[0].a)+' – '+kz(q[q.length-1].b)}
 Karte.fertig=false;Karte.weiter();if(!still)male.querySelector(`[data-linse="${l.id}"]`)?.focus({preventScroll:true})}
/* Area: B.x,B.y,B.w,B.h is the free space next to the panel, B.W,B.H the whole drawing area */
function masse(){const W=flaeche.clientWidth,H=flaeche.clientHeight,D=Math.min(2,devicePixelRatio||1);if(!W||!H)return null;
 GUCK=innerWidth<390?168:134;const rand=!hoch()&&!tafel.hidden?tafel.offsetWidth:0,unten=hoch()?GUCK:klein()?0:innerWidth<=1300||zone.clientWidth<=1120?102:56,w=W-rand,h0=H-unten;
 return{W,H,D,x:0,y:0,w,h:h0,cx:w/2,cy:h0/2,r:Math.min(w,h0)/2-(mobil()?10:18),mobil:mobil(),breit:w>=760}}
function rechne(){
 const l=O.offen;if(!l)return;const K=O.k=kontext(),B=masse();if(!B)return;O.e=null;O.n=0;
 try{O.m=l.rechne(K)||{};O.m.punkte=O.m.punkte||[];groesse(B);schreibe();guck()}catch(e){console.error('Lens '+l.id+':',e);O.m={punkte:[],fehler:true};set(tafel,h`${kopf(l)}<p class="lt-satz">This lens cannot be calculated right now. Your plan is not affected.</p>`)}
 const e=el('epoch'),z=O.m.zeitraum||(l.rueck?[K.rvon,K.rbis]:[K.von,K.bis]),kz=d=>P.fDk(d)+' '+d.slice(2,4);if(e)e.textContent=kz(z[0])+' – '+kz(z[1]);O.dreck=true;lauf()}
/* Size of the drawing area in device pixels. O.q is below 1 while something moves on a slow phone. */
function punkte(B){const w=Math.round(B.W*B.D*O.q),h=Math.round(B.H*B.D*O.q);if(flaeche.width!==w||flaeche.height!==h){flaeche.width=w;flaeche.height=h}}
function groesse(B){O.b=B;punkte(B);O.offen.baue?.(O.m,B,O.k);O.dreck=true}

/* ==================== Panel ==================== */
const kopf=(l,frage=l.frage,zurueck='Back to the map')=>h`<div class="lt-kopf"><h2>${l.name}</h2><p>${frage}</p>${P.mod.motion?.knopf?.()||''}<button type="button" class="lt-zu" data-act="linse.zu" aria-label="${zurueck}">×</button></div>`;
if(!P.FN.schuetteln)P.fn({id:'linsenprobe',gr:'ansicht',name:'Test the lenses',text:'A button in each lens puts the plan to the test, for example with an earthquake under the fault zones. On a phone, shaking does the same. It never changes the plan.',std:true,local:true});
/* On the computer the shake is one more button in the row, on the phone it stands in the head of the sheet */
const stoss=l=>l.schuettle&&!klein()&&(P.on('linsenprobe')||P.on('schuetteln'))&&l.stoss.gilt?.(O.m,O.k)!==false?h`<button type="button" class="b klein lt-stoss" data-act="linse.beben" data-k="lkb" data-tip="${l.stoss.text}">${l.stoss.name}</button>`:'';
/* The answer to a shake: sentence, slider, buttons */
const antwort=e=>{const b=(k,i)=>k.ed?h`<button type="button" class="b klein${i?'':' pri'}" data-ed="${k.ed}" data-k="lkq${i}">${k.text}</button>`:h`<button type="button" class="b klein${i?'':' pri'}" data-act="linse.antwort" data-w="${i}" data-k="lkq${i}"${k.tipp?h` data-tip="${k.tipp}"`:''}>${k.text}</button>`,r=e.regler;
 return h`<div class="lt-antwort"><p class="lt-satz" aria-live="polite">${e.satz}</p><div class="lt-kn${r?' mit':''}">${r?h`<label class="lt-regler"><span>${r.text}</span><input type="range" min="${r.min}" max="${r.max}" step="1" value="${r.wert}" data-inp="linse.regler" data-k="lkr" aria-valuetext="${r.sagt}"><b>${r.sagt}</b></label>`:''}${(e.knoepfe||[]).map(b)}${klein()?'':h`<button type="button" class="b klein" data-act="linse.zu" data-k="lkz">Close</button>`}</div>${e.notiz?h`<p class="lt-notiz">${e.notiz}</p>`:''}</div>`};
const reihe=(z,an)=>h`<li class="lt-z${an?' an':''}"${z.farbe?h` style="--k:${z.farbe}"`:''}><button type="button" class="lt-w" data-act="linse.wahl" data-w="${z.id}" data-k="lw${z.id}" aria-pressed="${an}"><span class="lt-t">${z.titel}</span>${z.wert!=null&&z.wert!==''?h`<span class="lt-v">${z.wert}</span>`:''}${z.info?h`<small>${z.info}</small>`:''}</button>${an&&(z.mehr||P.it(z.id))?h`<div class="lt-m">${z.mehr||''}${P.it(z.id)?h`<button type="button" class="b klein" data-ed="${z.id}">Open entry</button>`:''}</div>`:''}</li>`;
function schreibe(){
 const l=O.offen;if(!l||!O.m)return;const E=O.e?.fertig?O.e:null,t0=l.tafel(O.m,O.wahl,O.k)||{},t1=E&&(typeof E.tafel==='function'?E.tafel(O.wahl):E.tafel),t=E?{...t0,...t1,satz:'',knoepfe:null,vor:t1?.vor||'',nach:'',leer:'',rechnung:E.rechnung||t0.rechnung}:t0,oben=tafel.scrollTop,fok=document.activeElement?.closest?.('#linsenTafel [data-k]')?.dataset.k;
 set(tafel,h`${E?kopf(l,E.titel,'Close the answer'):kopf(l)}${E?antwort(E):''}${t.satz?h`<p class="lt-satz" aria-live="polite">${t.satz}</p>`:''}${O.tipp&&!E?h`<p class="lt-tipp"><span>${O.tipp}</span><button type="button" data-act="linse.tipp" aria-label="Close the hint">×</button></p>`:''}${t.werte?.length?h`<dl class="lt-werte">${t.werte.map(([n,w,tp])=>h`<div${tp?h` data-tip="${tp}"`:''}><dt>${n}</dt><dd>${w}</dd></div>`)}</dl>`:''}${t.vor||''}${!E&&(t.knoepfe?.length||stoss(l))?h`<div class="row lt-kn${t.knoepfe?.length?'':' allein'}">${(t.knoepfe||[]).map((k,i)=>h`<button type="button" class="b klein" data-act="linse.knopf" data-w="${i}" data-k="lk${i}"${k.an!=null?h` aria-pressed="${!!k.an}"`:''}>${k.text}</button>`)}${stoss(l)}</div>`:''}${P.slots('linse',l,t)}${(t.gruppen||[]).map((q,i)=>h`<section class="lt-g"${q.farbe?h` style="--k:${q.farbe}"`:''}><h3>${q.id?h`<button type="button" data-act="linse.wahl" data-w="${q.id}" data-k="lg${q.id}" aria-pressed="${O.wahl===q.id}">${q.titel}</button>`:q.titel}</h3>${q.text?h`<p>${q.text}</p>`:''}<ul>${q.zeilen.slice(0,O['mehr'+i]||q.max||8).map(z=>reihe(z,O.wahl===z.id))}</ul>${q.zeilen.length>(O['mehr'+i]||q.max||8)?h`<button type="button" class="lnk" data-act="linse.mehr" data-w="${i}">Show ${q.zeilen.length-(O['mehr'+i]||q.max||8)} more</button>`:''}</section>`)}${t.leer?h`<p class="lt-leer">${t.leer}</p>`:''}${t.nach||''}${t.rechnung?h`<details class="lt-r" data-auf="linse-${l.id}"${P.auf('linse-'+l.id)}><summary>How this is calculated</summary>${t.rechnung}</details>`:''}`);
 O.t=t;O.folge=(t.gruppen||[]).flatMap(q=>[...(q.id?[q.id]:[]),...q.zeilen.map(z=>z.id)]);tafel.scrollTop=oben;if(fok)tafel.querySelector(`[data-k="${CSS.escape(fok)}"]`)?.focus({preventScroll:true})}
/* ---- The sheet of the upright phone ---- Steps: a glance (or the chosen entry, or the answer to a shake), half, everything up to the row of areas */
let bogen=null;
const eintrag=()=>O.wahl&&(tafel.querySelector('.lt-z.an')||tafel.querySelector('.lt-g h3 [aria-pressed=true]')?.closest('h3')||tafel.querySelector('.gf-wahl'));
/* Distance from the top of the content. The handle puts itself in front only after a redraw, so it does not count. */
const tief=e=>{let y=0;for(;e&&e!==tafel;e=e.offsetParent)y+=e.offsetTop;return y-(tafel.querySelector('.hn-griff')?22:0)};
function stufen(){const frei=flaeche.clientHeight,k=22+(tafel.querySelector('.lt-kopf')?.offsetHeight||40),e=eintrag(),a=!e&&tafel.querySelector('.lt-antwort'),tp=!e&&!a&&tafel.querySelector('.lt-tipp');let u=GUCK;
 if(tp)u=22+tief(tp)+tp.offsetHeight+9;else if(e)u=k+e.offsetHeight+8;else if(a){const z=a.querySelector('.lt-kn');u=22+tief(z)+z.offsetHeight+10}u=M.clamp(u,GUCK,Math.max(GUCK,frei*.52));return[u,Math.max(u+40,frei*.58),frei]}
function blatt(){if(!O.offen||bogen||!klein()||!P.mod.handy?.blatt)return;
 bogen=P.mod.handy.blatt(tafel,{eigen:true,rollt:1,kopf:'.lt-kopf',stufe:0,stufen,onQuer:r=>{const l=da(),i=l.indexOf(O.offen);if(i>=0)auf(l[(i+r+l.length)%l.length].id)},
  onStufe:()=>hin(),onZug:px=>{const d=px-(O.bl||px);O.bl=px;if(O.fest)O.fest[1]-=d/2;zone.style.setProperty('--blatt-h',Math.round(px)+'px');O.dreck=true;lauf()}});hin()}
/* The one-time hint that shaking does something here (js/motion.js) stands in the sheet, so that it covers neither the lenses nor the time */
function tipp(satz){if(!O.offen||O.e)return;O.tipp=satz;schreibe();guck()}
P.act('linse.tipp',()=>{O.tipp=null;schreibe();guck()});
/* Measures the sheet again and shows the chosen entry right below the head */
function guck(){if(!bogen)return;bogen.neu(true);hin()}
function hin(){if(!bogen||!hoch())return;const e=eintrag();if(e)tafel.scrollTop=tief(e)-(tafel.querySelector('.lt-kopf')?.offsetHeight||40);else if(!bogen.stufe())tafel.scrollTop=0}
function waehle(id,zeigen=true){
 const l=O.offen;if(!l)return;O.wahl=O.wahl===id?null:id;O.fest=null;
 /* A point the answer to a shake does not speak of leads back to the normal panel */
 if(O.e?.fertig&&O.wahl&&!O.folge.includes(O.wahl)){l.beruhigt?.(O.m,O.e);O.e=null}l.gewaehlt?.(O.m,O.wahl,O.b,O.k);if(O.wahl)P.mod.motion?.spuere('tick');
 const i=(O.t?.gruppen||[]).findIndex(q=>q.zeilen.some((z,n)=>z.id===O.wahl&&n>=(O['mehr'+(O.t.gruppen.indexOf(q))]||q.max||8)));if(i>=0)O['mehr'+i]=999;
 schreibe();if(bogen&&hoch())guck();else if(zeigen&&O.wahl)tafel.querySelector('.lt-z.an')?.scrollIntoView({block:'nearest'});O.dreck=true;lauf()}
P.act('linse.zu',()=>zu());P.act('linse.wahl',b=>{waehle(b.dataset.w,false)});P.act('linse.mehr',b=>{O['mehr'+b.dataset.w]=(O['mehr'+b.dataset.w]||8)+30;schreibe()});P.act('linse.knopf',b=>{const k=O.t?.knoepfe?.[+b.dataset.w];if(k){k.los(O.m,O.k);if(O.offen&&k.neu)rechne();else schreibe();guck();O.dreck=true;lauf()}});

/* ==================== Shaking ====================
   A lens with schuettle(M,K,kraft,{n,...}) → {titel,satz,dauer,knoepfe:[{text,los(M,K),neu?}|{text,ed}],regler?,notiz?,tafel?:{werte,gruppen,vor}|wahl=>the same,takte?:[[second,vibration,strength]],…} answers a shake.
   id: the point to bring to the middle (or ort, if the lens knows a better place), hoch: how far up the picture may move for it at most, fuss: lower edge of what has to stay visible. It only calculates. For “dauer” seconds the picture moves (male gets f.e with p 0..1 and s seconds), then the answer is in the panel. n counts the shakes in a row. */
const spuere=(a,k)=>P.mod.motion?.spuere?.(a,k);
function schuettle(kraft=.6,quelle='knopf',o={}){
 const l=O.offen;if(!l?.schuettle||!O.m||O.m.fehler)return false;let e;
 try{e=l.schuettle(O.m,O.k,M.clamp(kraft),{n:O.n,...o})}catch(f){console.error('Shake '+l.id+':',f);return false}if(!e)return false;
 if(!o.still){O.n++;O.grob=Math.min(1,O.grob*1.12);O.tipp=null}if(O.wahl){O.wahl=null;l.gewaehlt?.(O.m,null,O.b,O.k)}O.fest=null;
 O.e=Object.assign(e,{kraft,start:performance.now(),dauer:bewegt()&&!o.still?e.dauer||1.4:0,takt:0,p:0,s:0,fertig:false});
 if(!o.still)spuere('beben',kraft);if(!O.e.dauer)fertig();O.dreck=true;lauf();return true}
function fertig(){const e=O.e;if(!e||e.fertig)return;e.fertig=true;e.p=1;e.s=e.dauer||9;const i=e.takte?.length;if(e.dauer&&i&&e.takt<i){const[,a,k]=e.takte[i-1];spuere(a,k)}
 for(const q in O)if(q.startsWith('mehr'))delete O[q];tafel.scrollTop=0;schreibe();guck()}
function beruhige(){if(!O.e)return;O.offen.beruhigt?.(O.m,O.e);O.e=null;schreibe();guck();O.dreck=true;lauf()}
P.act('linse.beben',()=>schuettle(.6));
P.act('linse.antwort',b=>{const k=O.e?.knoepfe?.[+b.dataset.w];if(k){k.los(O.m,O.k);if(k.neu&&O.offen)rechne();O.dreck=true;lauf()}});
P.inp('linse.regler',e=>{if(O.e?.regler)schuettle(O.e.kraft,'knopf',{still:true,regler:+e.value})});

/* ==================== Picture ==================== */
function lauf(){Look.halt(O.spaet);O.spaet=null;if(!O.raf&&O.offen)O.raf=requestAnimationFrame(schritt)}
/* Where something chosen lies: a point, what the lens itself knows, or the middle of a zone */
const ortVon=id=>{const p=O.m.punkte.find(p=>p.id===id);if(p)return p;const w=O.offen.wo?.(O.m,id);if(w)return w;const z=(O.m.zonen||[]).find(z=>z.id===id)?.poly;return z?.length?{x:z.reduce((a,q)=>a+q[0],0)/z.length,y:z.reduce((a,q)=>a+q[1],0)/z.length}:null};
/* Where the picture has to be shifted to: the chosen point into the middle of what the sheet leaves free. After a drag it stays where the hand put it. */
function schiebe(ms){
 const B=O.b;let x=0,y=0;if(B&&hoch()){const z=O.wahl||O.e?.fertig&&(O.e.ort||O.e.id),p=z&&ortVon(z);if(O.fest)[x,y]=O.fest;else if(p){const e=O.offen.eigenerZoom;const px=e?p.x:(p.x-B.cx)*O.zz+B.cx+O.zx,g=B.w*Math.max(.16,O.zz-1);
   /* Sideways the whole width is visible anyway: only a point near the edge moves in a little. Zoomed in, it goes to the middle. */
   x=M.clamp((O.zz>1.05?B.w/2:M.clamp(px,B.w*.3,B.w*.7))-px,-g,g);y=(B.H-(O.bl||GUCK))/2-(e?p.y:(p.y-B.cy)*O.zz+B.cy+O.zy);if(!O.wahl&&O.e.hoch!=null)y=Math.max(y,O.e.hoch);if(!O.wahl&&O.e.fuss)y=Math.min(y,B.H-(O.bl||GUCK)-O.e.fuss)}
  /* What an answer shows must stay above its own sheet, which can be higher than the glance */
  else if(O.e?.fertig&&O.e.fuss)y=Math.min(0,B.H-(O.bl||GUCK)-O.e.fuss)}
 const dx=x-O.sx,dy=y-O.sy;if(!bewegt()||Math.hypot(dx,dy)<.6){O.sx=x;O.sy=y;return Math.hypot(dx,dy)>=.6&&!bewegt()}const k=1-Math.exp(-Math.min(80,Math.max(8,ms-O.letzt))/95);O.sx+=dx*k;O.sy+=dy*k;return true}
function schritt(ms){O.raf=0;const l=O.offen;if(!l||feld.hidden||document.hidden)return;
 const auf=bewegt()?M.clamp((ms-O.start)/1150):1,laeuft=bewegt()||auf<1,e=O.e;
 /* While something answers the hand (shake, tilt, shift) the picture follows at full speed, as far as the device can */
 const stoss=e&&!e.fertig,flink=bewegt()&&(stoss||O.gleitet||performance.now()<O.neigt),pause=flink?M.clamp((O.dauer||0)*1.2-8,0,70):O.takt,hand=klein()&&(flink||ms<O.hand);
 if((hand?O.grob:1)!==O.q&&O.b){O.q=hand?O.grob:1;punkte(O.b);O.dreck=true;O.zug=0;O.zn=0}
 if(stoss){e.s=(performance.now()-e.start)/1000;e.p=M.clamp(e.s/e.dauer);while(e.takte&&e.takt<e.takte.length-1&&e.s>=e.takte[e.takt][0]){const[,a,k]=e.takte[e.takt++];spuere(a,k)}if(e.p>=1){fertig();O.dreck=true}}
 if(O.dreck&&!flink||(laeuft||O.dreck)&&ms-O.letzt>=pause){O.gleitet=O.m?schiebe(ms):false;if(hand)feinheit(ms-O.letzt);O.letzt=ms;O.dreck=false;const a=performance.now();bild(ms,auf);/* Without motion a lens places its points only while drawing: look once more whether the chosen one sits in the middle */if(!bewegt()&&O.m&&schiebe(ms))bild(ms,auf);const d=performance.now()-a;O.takt=M.clamp(d*2.2,l.takt||40,140);O.dauer=d}
 /* Smooth while opening and while something answers the hand, then on the shared clock */
 if(auf<1||O.dreck||flink||O.q<1||O.gleitet&&bewegt())O.raf=requestAnimationFrame(schritt);else if(laeuft)O.spaet=Look.spaeter(ms=>{O.spaet=null;if(!O.raf)schritt(ms)},O.takt)}
/* Slow phone: if the pictures follow the hand too late, they get coarser as long as something moves, and sharp again as soon as it rests */
function feinheit(abstand){if(abstand>400)return;O.zn=(O.zn||0)+1;if(O.zn<2)return;O.zug=O.zug?M.mix(O.zug,abstand,.35):abstand;if(O.zn>4&&O.zug>36&&O.grob>.5){O.grob=Math.max(.5,O.grob*(O.zug>60?.66:.8));O.zug=O.zn=0}}
const RUHE={x:0,y:0};
/* The part of the picture that can be seen, in its own coordinates: [left, top, right, bottom]. Labels stay inside it. */
const sicht=(l,B)=>{const u=hoch()?B.H-(O.bl||GUCK):B.h;if(l.eigenerZoom||O.zz===1&&!O.zx&&!O.zy)return[-O.sx,-O.sy,B.w-O.sx,u-O.sy];const x=v=>(v-O.sx-B.cx-O.zx)/O.zz+B.cx,y=v=>(v-O.sy-B.cy-O.zy)/O.zz+B.cy;return[x(0),y(0),x(B.w),y(u)]};
function bild(ms,auf){
 const l=O.offen,m=O.m,B=O.b;if(!m||!B||m.fehler){g.clearRect(0,0,flaeche.width,flaeche.height);return}
 const t=bewegt()?ms*.001:7.3,f={auf:M.weich(M.clamp((auf-.25)/.75)),roh:auf,hover:O.hover,wahl:O.wahl,ruhig:!bewegt(),reihe:O.k.reihe,f:Look.f,zoom:O.zz,e:O.e,neig:bewegt()&&P.mod.motion?.neigung||RUHE,sx:O.sx,sy:O.sy,sicht:sicht(l,B),fein:O.q,flink:O.q<1||!!O.e&&!O.e.fertig||performance.now()<O.neigt};
 g.setTransform(B.D*O.q,0,0,B.D*O.q,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.shadowBlur=0;g.setLineDash([]);g.clearRect(0,0,B.W,B.H);
 g.save();if(O.sx||O.sy)g.translate(O.sx,O.sy);if(!l.eigenerZoom){g.translate(B.cx+O.zx,B.cy+O.zy);g.scale(O.zz,O.zz);g.translate(-B.cx,-B.cy)}
 try{l.male(g,m,B,t,f)}catch(e){if(!m.gemeldet){m.gemeldet=true;console.error('Lens '+l.id+':',e)}}g.restore();
 if(auf<1)uebergang(auf,t)}
/* Transition: the body of the structure point opens, and each step flies from its place on the map to its place in the lens. */
function uebergang(a,t){const l=O.offen,B=O.b,F=Look.f,e=M.einaus(a),c=farbe(l);g.setTransform(B.D*O.q,0,0,B.D*O.q,0,0);
 const x=M.mix(O.von.x,B.cx,e),y=M.mix(O.von.y,B.cy,e),r=M.mix(26,Math.hypot(B.W,B.H),Math.pow(e,2.2));koerper(g,l,x,y,r,t+e*2.4,c,1-Math.pow(a,3));
 if(!O.flug)return;const dy=land.offsetTop-flaeche.offsetTop;
 for(const p of O.m.punkte){if(p.kein)continue;const s=Karte.ort(p.id),q=s?[s[0],s[1]+dy]:[B.w*(.1+.8*((M.hash(p.id)%997)/997)),B.h+30],v=M.clamp(a*1.35-.35*((M.hash(p.id)>>3)%100)/100),w=M.einaus(v),bog=Math.sin(Math.PI*w)*(30+(M.hash(p.id)%60));
  if(v>=1)continue;const px=M.mix(q[0],p.x,w)+bog*Math.cos(p.x),py=M.mix(q[1],p.y,w)-bog*.5;g.globalAlpha=.25+.7*(1-Math.abs(w-.5));g.fillStyle=p.farbe||Look.f.bereich[p.i]||F.a;g.beginPath();g.arc(px,py,1.6+1.2*(1-w),0,M.TAU);g.fill()}
 g.globalAlpha=1}

/* ==================== Pointing, tapping, dragging, keys ==================== */
const stelle=e=>{const r=flaeche.getBoundingClientRect(),rx=e.clientX-r.left,ry=e.clientY-r.top,B=O.b,x=rx-O.sx,y=ry-O.sy;return O.offen.eigenerZoom?[x,y,rx,ry]:[(x-B.cx-O.zx)/O.zz+B.cx,(y-B.cy-O.zy)/O.zz+B.cy,rx,ry]};
const fest=()=>{if(!O.fest&&(O.sx||O.sy))O.fest=[O.sx,O.sy]};
/* Hit: the lens's own test, otherwise the nearest point from M.punkte, otherwise the zone from M.zonen ({id,poly,titel}) */
function treffer(x,y,grob){const l=O.offen,m=O.m;if(!l||!m)return null;if(l.treffer){const z=l.treffer(m,x,y,grob);if(z!==undefined)return z}
 let b=null,d=1/0;for(const p of m.punkte){if(p.stumm)continue;const q=Math.hypot(p.x-x,p.y-y)-(p.r||4);if(q<d){d=q;b=p}}if(b&&d<(grob?20:9)/O.zz)return b;
 let z=null,A=1/0;for(const q of m.zonen||[])if(M.imVieleck(x,y,q.poly)){const a=Math.abs(M.flaeche(q.poly));if(a<A){A=a;z=q}}return z}
let zug=null;
flaeche.addEventListener('pointerdown',e=>{if(e.button||zug||!O.offen||!O.b)return;const[x,y]=stelle(e);zug={id:e.pointerId,x:e.clientX,y:e.clientY,zx:O.zx,zy:O.zy,px:x,py:y,weit:false,touch:e.pointerType==='touch'};flaeche.setPointerCapture(e.pointerId)});
flaeche.addEventListener('pointermove',e=>{if(!O.offen||!O.b)return;
 if(zug&&zug.id===e.pointerId){const dx=e.clientX-zug.x,dy=e.clientY-zug.y;if(Math.hypot(dx,dy)>6)zug.weit=true;if(zug.weit){O.hand=performance.now()+180;fest();tip.hidden=true;const[x,y]=stelle(e);if(O.offen.ziehe?.(O.m,O.b,{dx:x-zug.px,dy:y-zug.py,x,y,start:!zug.los})){zug.los=true;zug.px=x;zug.py=y}else if(!O.offen.ziehe){O.zx=zug.zx+dx;O.zy=zug.zy+dy}O.dreck=true;lauf()}return}
 const[x,y,rx,ry]=stelle(e),p=treffer(x,y,false),id=p?.id??null;flaeche.style.cursor=p?'pointer':'grab';if(id!==O.hover){O.hover=id;O.dreck=true;lauf()}
 const s=p&&(p.tip||p.titel);tip.hidden=!s||e.pointerType==='touch';if(!tip.hidden){tip.textContent=s;const w=tip.offsetWidth,hh=tip.offsetHeight;tip.style.left=M.clamp(rx+16,6,Math.max(6,O.b.w-w-6))+'px';tip.style.top=flaeche.offsetTop+(ry+20+hh>O.b.H?ry-hh-12:ry+20)+'px'}});
flaeche.addEventListener('pointerleave',()=>{tip.hidden=true;if(O.hover){O.hover=null;O.dreck=true;lauf()}});
flaeche.addEventListener('pointercancel',()=>{if(zug?.weit)O.offen?.losgelassen?.(O.m,O.b,true);zug=null});
flaeche.addEventListener('pointerup',e=>{if(!zug||zug.id!==e.pointerId)return;const z=zug;zug=null;if(z.weit){O.offen?.losgelassen?.(O.m,O.b);O.dreck=true;lauf();return}const[x,y]=stelle(e),p=treffer(x,y,z.touch);if(p)waehle(p.id);else if(O.wahl)waehle(O.wahl)});
flaeche.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey||!O.offen)return;e.preventDefault();zoome(Math.exp(-e.deltaY*.004))},{passive:false});
function zoome(f){if(O.offen?.zoome){O.offen.zoome(O.m,f,O.b)}else O.zz=M.clamp(O.zz*f,.6,5);O.dreck=true;lauf()}
/* Two fingers (start.js): zoom by f, move by dx, dy, the point x, y stays under the fingers */
const loslassen=()=>{if(zug?.weit)O.offen?.losgelassen?.(O.m,O.b,true);zug=null};
function finger(f,dx,dy,x,y){const l=O.offen,B=O.b;if(!l||!B||!O.m)return;O.hand=performance.now()+180;fest();x-=O.sx;y-=O.sy;if(l.zoome){zoome(f);return}const z=O.zz;O.zz=M.clamp(z*f,.6,5);const k=O.zz/z;O.zx=(O.zx-(x-B.cx))*k+(x-B.cx)+dx;O.zy=(O.zy-(y-B.cy))*k+(y-B.cy)+dy;O.dreck=true;lauf()}
flaeche.addEventListener('keydown',e=>{if(!O.offen)return;const F=O.folge||[];
 if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)&&F.length){e.preventDefault();e.stopPropagation();const n=F.indexOf(O.wahl),d=e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1;const z=F[n<0?(d>0?0:F.length-1):(n+d+F.length)%F.length];O.wahl=null;waehle(z)}
 else if(e.key==='Enter'&&O.wahl){e.preventDefault();tafel.querySelector('.lt-z.an [data-ed]')?.click()}});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!O.offen||feld.hidden||document.querySelector('dialog[open]'))return;e.preventDefault();e.stopImmediatePropagation();if(O.wahl){waehle(O.wahl);flaeche.focus({preventScroll:true})}else zu()},true);
/* The camera buttons of the map also control the lens */
for(const[id,f]of[['lessZ',()=>zoome(1/1.25)],['moreZ',()=>zoome(1.25)],['northZ',()=>{O.zx=O.zy=0;O.zz=1;O.fest=null;O.offen.mitte?.(O.m,O.b,O.k);O.dreck=true;lauf()}]])el(id).addEventListener('click',e=>{if(!O.offen)return;e.stopImmediatePropagation();f()},true);

/* ==================== Connection ==================== */
Karte.nach(()=>{setzen();malLauf()});
/* neu(): after changes to the plan, time range or area. Only calculates if something has really changed. */
/* At the start the map comes first, the short values of the lenses follow right after */
let warm=false;
function neu(){if(feld.hidden)return;if(warm)werte();else{warm=true;setTimeout(werte,300)}if(!O.offen)return;const z=Karte.zustand(),k=[P.rev,P.today(),z.span,z.offset,z.reihe].join();if(k===O.k0)return;O.k0=k;for(const q in O)if(q.startsWith('mehr'))delete O[q];rechne()}
Look.neu(()=>{Muster.css();if(!L.size)return;malBilder(performance.now());malLauf();if(O.offen&&O.k){O.k.f=Look.f;O.b&&O.offen.baue?.(O.m,O.b,O.k);schreibe();guck();O.dreck=true;lauf()}});
new ResizeObserver(()=>{if(!O.offen||!O.m)return;blatt();const B=masse();if(B&&(!O.b||B.W!==O.b.W||B.H!==O.b.H||B.w!==O.b.w||B.h!==O.b.h)){O.fest=null;groesse(B);bogen?.neu();lauf()}}).observe(flaeche);
document.addEventListener('visibilitychange',()=>{lauf();malLauf()});
new MutationObserver(()=>{O.dreck=true;lauf();malLauf()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-mv']});
P.hook('draw','',()=>{malLauf();if(feld.hidden&&O.offen)zu(true)});
Muster.css();
return{dazu,auf,zu,neu,finger,loslassen,waehle,schuettle,beruhige,spuere,tipp,get offen(){return O.offen},O,koerper,zeichen,kontext,roh,farbe,REIHE,AREAS}})();
