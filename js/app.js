'use strict';
/* Oberfläche: Navigation, Grundansichten, Eintrag bearbeiten, Austausch mit Excel und Kalender, Speicher-Dialog */
{
const{$,$$,h,set,S,keep,AREA,ST,YRS,FELD,MON,p2,today,okD,D,iso,addM,fD,fDk,num,fN,it,kids,par,anc,dep,root,area,desc,prog,parked,done,eff,late,save,patch,neu,on,fn,view,act,chg,inp,sub,later,toast,sheet,input,rein,col,dis,box,tit,badges,due}=P;

/* ==================== Filter ==================== */
const ySpan=y=>y?[y==='2027'?'2026-12-01':y+'-01-01',y+'-12-31']:['2026-12-01','2031-12-31'];
let vis=new Set();
const hit=(x,q)=>!q||!!P.s.treffer(x,q);
const inY=(x,y=S.y)=>{if(!y)return true;const[a,b]=ySpan(y);return!!(x.s||x.e)&&(x.s||x.e)<=b&&(x.e||x.s)>=a};
const extra=()=>{const f=P.aktiv(P.FILTER).map(z=>z.test);return x=>f.every(t=>t(x)!==false)};
function filter(parkAll,y=S.y){
 vis=new Set();const q=S.q.trim().toLowerCase(),ex=extra();
 const go=(x,up)=>{const t=up||hit(x,q);let c=false;for(const k of kids(x.id))c=go(k,t)||c;const ok=c||(t&&inY(x,y)&&(parkAll||S.p||!parked(x))&&ex(x));if(ok)vis.add(x.id);return ok};
 for(const g of kids(''))if(!S.a||g.b===S.a)go(g,false)}
/* Für Module: gilt der Filter für diesen Eintrag? */
P.passt=(x,o={})=>{const q=S.q.trim().toLowerCase();return(!S.a||area(x)===S.a)&&inY(x)&&(o.park||S.p||!parked(x))&&(!q||[x,...anc(x)].some(y=>hit(y,q)))&&extra()(x)};
const goals=()=>kids('').filter(g=>vis.has(g.id)),vk=x=>kids(x.id).filter(k=>vis.has(k.id));
const nothing=()=>P.empty(!P.loaded?'Dein Plan wird geladen.':P.items().length?'Kein Eintrag passt zu Suche und Filter.':'Noch kein Ziel. Lege mit „Neuer Eintrag“ das erste an.');
const tog=(x,has)=>h`<button class="tg${has?'':' no'}" data-tg="${x.id}" data-k="tg${x.id}" aria-expanded="${!!S.open[x.id]}" aria-label="${x.t} aufklappen"></button>`;
const jeBereich=(g,f)=>Object.keys(AREA).map(k=>{const l=g.filter(x=>area(x)===k);return l.length?h`<div class="area cond" style="--c:var(--${k})">${AREA[k]}</div>${l.map(f)}`:''});

/* ==================== Funktionen der Grundansichten ==================== */
P.nav('schlachtfeld','Schlachtfeld');P.nav('heute','Heute');P.nav('plan','Plan');P.nav('minmax','Min-Max');P.nav('strategie','Prognose');P.nav('messen','Messen');P.nav('rueck','Rückblick');
view({id:'schlachtfeld',gr:'schlachtfeld',name:'Schlachtfeld',html:()=>''});
P.group('messen','Messen','Tages-, Wochen- und Monatsziele festlegen, abhaken und verfolgen.');
P.group('heute','Tag und Woche','Tage und Wochen planen, mit deinen Stunden abgleichen, nichts liegen lassen.');
P.group('zeit','Zeit und Fokus','Zeit erfassen, konzentriert arbeiten, freie Minuten nutzen.');
P.group('minmax','Min-Max','Teilziele gewichten, bewerten und das Beste aus deinen Stunden holen.');
P.group('strategie','Planung und Prognose','Abhängigkeiten, Puffer, Auslastung und Was-wäre-wenn.');
P.group('rueck','Rückblick','Woche, Monat und Jahr auswerten, Tagebuch führen, Muster erkennen.');
P.group('antrieb','Antrieb','Punkte, Abzeichen und Belohnungen.');
P.group('ansicht','Ansichten','Verschiedene Blicke auf denselben Plan.');
P.group('bedien','Bedienung','Schneller eingeben, finden und ordnen.');
P.group('daten','Daten und Erinnerungen','Kalender, Obsidian, frühere Fassungen und Ausdruck.');
fn({id:'v-zeitplan',gr:'ansicht',name:'Zeitplan',text:'Alle Ziele als Balken über fünf Jahre.',from:'Microsoft Project, TickTick',std:true,lean:true});
fn({id:'v-tabelle',gr:'ansicht',name:'Tabelle',text:'Alle Einträge wie in Excel ändern, kopieren und einfügen.',from:'Notion, Excel',std:true,lean:true});
fn({id:'v-monate',gr:'ansicht',name:'Monate',text:'Was in welchem Monat fällig ist, gegen deine Stunden gerechnet.',std:true,lean:true});
fn({id:'v-board',gr:'ansicht',name:'Board',text:'Karten zwischen Offen, Läuft, Fertig und Geparkt verschieben.',from:'Trello, Notion',std:true});

/* ==================== Grundansichten ==================== */
view({id:'zeitplan',fn:'v-zeitplan',gr:'plan',name:'Zeitplan',filter:true,html(){
 filter();const[a,b]=ySpan(S.y),T=v=>D(v).getTime(),A=T(a),W=T(b)-A,pos=v=>Math.max(0,Math.min(100,(T(v)-A)/W*100));
 const marks=[];if(S.y){const n=S.y==='2027'?13:12;for(let i=0;i<n;i++){const v=addM(a,i);marks.push([pos(v),MON[+v.slice(5,7)-1].slice(0,innerWidth<760?1:3)])}}else YRS.forEach(y=>marks.push([pos(y+'-01-01'),y]));
 const t=today(),gl=h`${marks.map(m=>h`<span class="gl" style="left:${m[0]}%"></span>`)}${t>=a&&t<=b?h`<span class="now" style="left:${pos(t)}%"></span>`:''}`,inR=v=>v&&v>=a&&v<=b;
 const row=(x,d)=>{
  const k=vk(x),s=x.s||(d<2&&kids(x.id).map(c=>c.s||c.e).filter(Boolean).sort()[0])||'',has=k.length>0,p=prog(x),pc=p.n?p.pc:done(x)?100:0;
  const balken=s&&x.e&&s<=b&&x.e>=a&&s<x.e?h`<button class="bar" tabindex="-1" data-ed="${x.id}" aria-label="${x.t}" data-tip="${x.t}\n${fD(s)} bis ${fD(x.e)}" style="left:${pos(s)}%;width:${pos(x.e)-pos(s)}%"><i style="width:${pc}%"></i></button>`:'';
  const pts=(has?kids(x.id).filter(c=>vis.has(c.id)):[x]).filter(c=>inR(c.e)).map(c=>h`<button class="dot${done(c)?' ok':''}${late(c)?' lt':''}" tabindex="-1" data-ed="${c.id}" aria-label="${c.t}" data-tip="${c.t}\n${fD(c.e)}" style="left:${pos(c.e)}%"></button>`);
  return h`<div class="tl d${d}${parked(x)?' park':''}${done(x)?' done':''}" style="${col(x)}"><div class="nm">${tog(x,has)}${tit(x,'zeitplan')}${!has&&d>0?box(x):p.n?h`<span class="cnt">${p.d}/${p.n}</span>`:''}</div><div class="trk">${gl}${balken}${pts}${P.slots('zeitplan',x,{pos,von:a,bis:b})}</div></div>${has&&S.open[x.id]?k.map(c=>row(c,Math.min(2,d+1))):''}`};
 const g=goals();if(!g.length)return nothing();
 return h`<div class="axis"><div></div><div class="trk">${marks.map(m=>h`<span style="left:${m[0]}%">${m[1]}</span>`)}</div></div>${jeBereich(g,x=>row(x,0))}<p class="mut mt">Balken: Zeitraum, gefüllt nach Fortschritt. Punkte: Termine darunter. Rote Linie: heute. Ein Klick öffnet den Eintrag.</p>`}});

view({id:'ziele',gr:'plan',name:'Ziele',filter:true,html(){
 filter();const g=goals();if(!g.length)return nothing();
 const node=(x,d)=>{
  const k=vk(x),all=kids(x.id).length,p=prog(x),op=S.open[x.id];
  return h`<div class="r r${d}${done(x)?' done':''}${parked(x)?' park':''}">${d<2?tog(x,true):''}${all?h`<span class="cnt"${Math.round(p.pc)!==Math.round(p.d/p.n*100)?h` data-tip="${P.fP(p.pc)} nach Gewicht"`:''}>${p.d}/${p.n}</span>`:box(x)}${tit(x,'ziele')}${parked(x)&&!d?h`<span class="vor">Geparkt</span>`:''}${due(x)}</div>${(op||d===2)&&x.n?h`<p class="note n${d}">${x.n}</p>`:''}${op&&d===0?P.slots('ziel',x):''}${op?h`${k.map(c=>node(c,d+1))}${P.rw&&d<2?h`<form class="add a${d}" data-add="${x.id}"><input class="f" id="add-${x.id}" data-k="ad${x.id}" placeholder="${d?'Neuer Schritt':'Neue Etappe oder Schritt'}" aria-label="Neuer Unterpunkt" maxlength="200" required><button class="b">Hinzufügen</button></form>`:''}`:''}`};
 return h`<div class="seg"><button class="b" data-all="1">Alles aufklappen</button><button class="b" data-all="0">Alles zuklappen</button>${P.slots('ziele-kopf')}</div>${jeBereich(g,x=>h`<section class="goal" style="${col(x)}"><div class="d0">${node(x,0)}</div></section>`)}`}});

/* Tabelle: feste Spalten, dazu wählbare aus eingeschalteten Funktionen */
const extraCols=()=>[...Object.values(FELD).filter(f=>f.col&&(!f.fn||on(f.fn))).map(f=>({id:f.id,name:f.name,feld:f,sort:x=>x[f.id]??''})),...P.aktiv(P.COL)];
const fcell=(x,f,ex='')=>{const v=x[f.id]??'',a=h`data-f="${f.id}" data-id="${x.id}" data-k="${f.id}|${x.id}" aria-label="${f.name}"${ex}${dis()}`,o=typeof f.options==='function'?f.options():f.options;
 return f.type==='wahl'?h`<select class="f" ${a}><option value=""></option>${Object.entries(o).map(([k,t])=>h`<option value="${k}"${String(v)===k?h` selected`:''}>${t}</option>`)}</select>`
 :f.type==='bool'?h`<input type="checkbox" class="kl" ${a}${v?h` checked`:''}>`:f.type==='ids'?h`<span class="mut">${String(v).split(' ').map(it).filter(Boolean).map(y=>y.t).join(', ')}</span>`
 :h`<input class="f" type="${{num:'number',range:'number',date:'date',time:'time'}[f.type]||'text'}" value="${v}" ${a}${f.type==='num'||f.type==='range'?h` min="${f.min??0}"${f.max!=null?h` max="${f.max}"`:''} step="any"`:''}>`};
/* Sehr lange Tabellen kommen in Stücken, damit jede Änderung sofort da ist. Kopieren und CSV nehmen immer alles. */
let tz=250;act('tab.mehr',()=>{tz+=250;later()});
view({id:'tabelle',fn:'v-tabelle',gr:'plan',name:'Tabelle',filter:true,html(){
 filter();const l=[],go=x=>{if(vis.has(x.id)){l.push(x);kids(x.id).forEach(go)}};kids('').forEach(go);
 const so=S.so,flat=so!=='plan',ec=extraCols(),sp=ec.filter(c=>S.sp.includes(c.id)),es=sp.find(c=>'x:'+c.id===so);
 if(so==='e')l.sort((a,b)=>(a.e||'9999').localeCompare(b.e||'9999'));if(so==='t')l.sort((a,b)=>a.t.localeCompare(b.t,'de'));if(so==='st')l.sort((a,b)=>Object.keys(ST).indexOf(eff(a))-Object.keys(ST).indexOf(eff(b)));if(so==='h')l.sort((a,b)=>b.h-a.h);if(so==='c')l.sort((a,b)=>b.c-a.c);
 if(es)l.sort((a,b)=>{const p=es.sort(a),q=es.sort(b);return typeof p==='number'||typeof q==='number'?(+q||0)-(+p||0):String(p||'\uffff').localeCompare(String(q||'\uffff'),'de')});
 const cell=(x,f,ty,v,ex='')=>h`<input class="f ${f==='t'?'tt':''}" data-f="${f}" data-id="${x.id}" data-k="${f}${x.id}" type="${ty}" value="${v}" ${ex}${dis()}>`;
 const th=(k,t)=>h`<th aria-sort="${so===k?(['h','c'].includes(k)?'descending':'ascending'):'none'}">${k?h`<button data-so="${k}">${t}${so===k?' ▾':''}</button>`:h`<button disabled>${t}</button>`}</th>`;
 const act=l.filter(x=>!parked(x)),H=P.sum(act,x=>x.h),C=P.sum(act,x=>x.c);
 return h`<div id="ex"><button class="b" data-x="tsv">Für Excel kopieren</button><button class="b" data-x="imp"${dis()}>Aus Excel einfügen</button><button class="b" data-x="csv">CSV-Datei laden</button><button class="b" data-x="ics">Termine für Kalender laden</button>${ec.length?h`<button class="b" data-act="tab.spalten">Spalten${sp.length?` (${sp.length} mehr)`:''}</button>`:''}${P.slots('tabelle-kopf',l)}</div>
 <div id="imp" hidden><label for="impt"><b>Tabelle hier einfügen</b> <span class="mut">In Excel die ganze Tabelle samt Kopfzeile kopieren. Zeilen mit bekannter ID werden geändert, Zeilen ohne ID neu angelegt. Gelöscht wird nichts.</span></label><textarea class="f" id="impt"></textarea><div class="seg" style="margin:0"><button class="b" data-x="chk">Prüfen</button><button class="b pri" data-x="go" hidden>Übernehmen</button><button class="b" data-x="noimp">Schließen</button><span id="impm" role="status"></span></div></div>
 ${l.length?h`<p class="mut mb">${l.length} Einträge, ${fN(H)} geschätzte Stunden, ${P.fE(C)} Kosten (ohne Geparktes)</p><div class="scroll" data-scroll="tab"><table id="tab" style="min-width:${1080+sp.length*110}px"><thead><tr><th></th>${th('plan','Was')}${th('','Beginn')}${th('e','Bis')}${th('st','Status')}${th('h','Stunden')}${th('c','Kosten €')}${sp.map(c=>th('x:'+c.id,c.name))}${th('','Notiz')}<th></th></tr></thead><tbody>${l.slice(0,tz).map(x=>h`<tr class="t${flat?1:dep(x)}" style="${col(x)}"><td class="sw"></td><td style="width:34%">${cell(x,'t','text',x.t,h`aria-label="Was" maxlength="200"`)}</td><td>${cell(x,'s','date',x.s,h`aria-label="Beginn"`)}</td><td>${cell(x,'e','date',x.e,h`aria-label="Bis"`)}</td><td><select class="f" data-f="st" data-id="${x.id}" data-k="st${x.id}" aria-label="Status"${dis()}>${Object.entries(ST).map(([k,t])=>h`<option value="${k}"${x.st===k?h` selected`:''}>${t}</option>`)}</select></td><td style="width:76px">${cell(x,'h','number',x.h||'',h`min="0" step="0.5" aria-label="Stunden"`)}</td><td style="width:90px">${cell(x,'c','number',x.c||'',h`min="0" aria-label="Kosten"`)}</td>${sp.map(c=>h`<td>${c.feld?fcell(x,c.feld):c.html(x)}</td>`)}<td style="width:22%">${cell(x,'n','text',x.n,h`aria-label="Notiz" maxlength="2000"`)}</td><td><button class="b" data-ed="${x.id}" aria-label="${x.t} öffnen">Öffnen</button></td></tr>`)}</tbody></table></div>${l.length>tz?h`<p class="mt row"><button type="button" class="b" data-act="tab.mehr">Weitere ${Math.min(250,l.length-tz)} zeigen</button><span class="mut">${tz} von ${l.length} Einträgen</span></p>`:''}`:nothing()}`}});
act('tab.spalten',()=>{sheet({title:'Spalten der Tabelle',html:h`<p class="mut mb">Zusätzliche Spalten aus deinen eingeschalteten Funktionen.</p>${extraCols().map(c=>h`<label class="chk"><input type="checkbox" value="${c.id}" data-chg="tab.sp"${S.sp.includes(c.id)?h` checked`:''}>${c.name}</label>`)}`})});
chg('tab.sp',e=>{S.sp=e.checked?[...S.sp,e.value]:S.sp.filter(i=>i!==e.value);keep();later()});

view({id:'monate',fn:'v-monate',gr:'plan',name:'Monate',filter:true,html(){
 const Y=S.y||YRS.find(y=>y===today().slice(0,4))||'2027';filter(false,Y);
 const ms=[];if(Y==='2027')ms.push('2026-12');for(let m=1;m<=12;m++)ms.push(Y+'-'+p2(m));const cap=P.cap,lim=cap*52/12;
 const all=[...vis].map(it).filter(x=>x&&x.p&&x.e&&!kids(x.id).length&&(S.p||!parked(x)));
 return h`<div class="cap"><h2>${Y}</h2><label class="row">Zeit neben dem Job <input class="f" id="cap" data-k="cap" type="number" min="1" max="80" step="0.5" value="${cap}"${dis()}> Stunden pro Woche</label><span class="mut">13 Stunden sind deine Grenze von 45 minus 32 Stunden Job. Gezählt werden nur Schritte mit Schätzung.</span></div>${P.slots('monate-kopf',Y)}<div id="mon">${ms.map(m=>{
  const l=all.filter(x=>x.e.startsWith(m)).sort((a,b)=>a.e.localeCompare(b.e)),H=P.sum(l.filter(x=>!parked(x)),x=>x.h),ov=H>lim;
  return h`<section class="m"><div class="hd"><h3>${MON[+m.slice(5)-1]}${m==='2026-12'?' 2026':''}</h3><span class="due${ov?' late':''}">${H?fN(H)+' von '+Math.round(lim)+' h':''}</span></div>${H?h`<div class="ld${ov?' ov':''}"><i style="width:${Math.min(100,H/lim*100)}%"></i></div>`:''}${l.length?l.map(x=>h`<div class="r${done(x)?' done':''}" style="${col(x)}">${box(x)}<span class="pt" data-tip="${AREA[area(x)]}"></span>${tit(x,'knapp')}<span class="due${late(x)?' late':''}">${fDk(x.e)}</span></div>`):h`<p class="mut">Kein Termin</p>`}</section>`})}</div>`}});

view({id:'board',fn:'v-board',gr:'plan',name:'Board',filter:true,html(){
 filter(true);const l=[...vis].map(it).filter(x=>S.lv==='s'?x.p&&!kids(x.id).length:dep(x)===+S.lv).sort((a,b)=>(a.e||'9999').localeCompare(b.e||'9999'));
 return h`<div class="seg" role="group" aria-label="Ebene">${[['0','Ziele'],['1','Etappen'],['s','Schritte']].map(([k,t])=>h`<button class="b" data-lv="${k}" aria-pressed="${S.lv===k}">${t}</button>`)}</div><div id="brett" data-scroll="board">${Object.entries(ST).map(([k,t])=>{const c=l.filter(x=>eff(x)===k);return h`<section class="col" data-ablage="board" data-w="${k}"><h2><span>${t}</span><span>${c.length}</span></h2>${c.map(x=>h`<article class="cd" data-zieh="board" data-id="${x.id}" style="${col(x)}">${x.p?h`<div class="of">${P.brk(root(x).t)}</div>`:''}${tit(x,'board')}<div>${due(x)}</div><select class="f" data-f="st" data-id="${x.id}" data-k="bs${x.id}" aria-label="Status von ${x.t}"${dis()}>${Object.entries(ST).map(([a,b])=>h`<option value="${a}"${eff(x)===a?h` selected`:''}>${b}</option>`)}</select></article>`)}</section>`})}</div>`}});

/* ==================== Zeichnen ==================== */
const NAVS=()=>Object.values(P.NAV).map(n=>({...n,l:P.views(n.id)})).filter(n=>n.l.length);
const groupOf=v=>P.VIEW[v]?.gr;
/* Gibt es die Ansicht noch? Sonst die nächste, die eingeschaltet ist */
const gueltig=v=>{const V=P.VIEW[v];return V&&(!V.fn||on(V.fn))};
const start0=()=>{const n=NAVS();return n[0]?.l[0]||'ziele'};
/* Fokus und ungespeicherte Eingaben bleiben beim Neuzeichnen erhalten */
let zuletzt='';
function fokus(){
 return P.fokus(document.activeElement?.closest('#tabs,#sub,#fx,#leiste,#view,#next,#schwebend'))}
function draw(){
 if(!gueltig(S.v))S.v=start0();
 const ae=document.activeElement,box=$('#view'),inV=box.contains(ae),V=P.VIEW[S.v];
 if(inV&&zuletzt===S.v&&(ae.matches('.add input,#impt,textarea')&&ae.value&&ae.value!==ae.defaultValue||ae.matches('input.f')&&ae.value!==ae.defaultValue)){ae.addEventListener('blur',later,{once:true});head();return}
 if($('#imp')&&!$('#imp').hidden&&S.v==='tabelle'){head();return}
 const zurueck=fokus(),sc=$$('[data-scroll]').map(e=>[e.dataset.scroll,e.scrollLeft,e.scrollTop]);
 let html;try{html=Store.laedt?P.empty(Store.mode==='fehler'||Store.mode==='offline'?'Dein Plan ist gerade nicht erreichbar. Er ist nicht verloren, der Planer versucht es weiter.':'Dein Plan wird geladen.',Store.mode==='fehler'||Store.mode==='offline'?h`<button type="button" class="b pri" data-act="sp.los">Noch einmal versuchen</button>`:''):V.html()}catch(e){console.error('Ansicht '+S.v+':',e);html=P.empty('Diese Ansicht konnte nicht gezeichnet werden. Deine Daten sind davon nicht betroffen.')}
 set(box,html);box.dataset.v=S.v;head();
 if(zuletzt===S.v)for(const[n,x,y]of sc){const e=$(`[data-scroll="${CSS.escape(n)}"]`);if(e){e.scrollLeft=x;e.scrollTop=y}}
 try{V.after?.(box,zuletzt!==S.v)}catch(e){console.error('Ansicht '+S.v+':',e)}
 zurueck();
 if(zuletzt!==S.v){zuletzt=S.v;const t=$('#sub [aria-pressed=true]');if(t){const u=$('#sub');u.scrollLeft=t.offsetLeft-u.offsetLeft-40}
  /* Der gewählte Bereich bleibt am Handy ganz zu sehen */
  const b=$('#tabs [aria-pressed=true]');if(b){const u=$('#tabs'),l=b.offsetLeft-u.offsetLeft-40,r=l+b.offsetWidth+80-u.clientWidth;u.scrollLeft=Math.min(l,Math.max(r,u.scrollLeft))}}
 P.emit('draw')}
P.onDraw(draw);act('sp.los',()=>Store.sync());
/* Zahl am Reiter: P.hook('zahl:minmax','funktion',()=>3) */
const zahlen=i=>{const n=P.sum(P.hooks('zahl:'+i),f=>f());return n?h` <span class="nz">${n>99?'99+':n}</span>`:''};
function head(){
 const n=NAVS(),g=groupOf(S.v);
 set($('#tabs'),n.map(z=>h`<button data-nav="${z.id}" aria-pressed="${z.id===g}">${z.name}${zahlen(z.id)}</button>`));
 const l=g?P.views(g):[];$('#sub').hidden=l.length<2;
 set($('#sub'),l.length<2?'':l.map(i=>h`<button data-v="${i}" aria-pressed="${i===S.v}">${P.VIEW[i].name}</button>`));
 if(S.v==='funktionen'&&!S.opt){S.opt=1;keep()}$('#opt').classList.toggle('neu',!S.opt&&!P.rec('o/fn'));$('#opt').setAttribute('aria-pressed',S.v==='funktionen');$('#filter').hidden=!P.VIEW[S.v]?.filter;
 const fx=P.aktiv(P.FILTER).filter(f=>f.html);set($('#fx'),fx.map(f=>f.html()));
 const L=P.steps(),d=L.filter(x=>x.st==='fertig').length,lt=L.filter(late).length;
 if(P.loaded){set($('#sum'),L.length?h`${d} von ${L.length} Schritten erledigt${lt?`, ${lt} überfällig`:''}.<span class="lg"> Große Ziele, Etappen und kleine Schritte an einem Ort.</span>`:'Hier entsteht dein Plan aus Zielen, Etappen und kleinen Schritten.');
  /* Am Handy steht dasselbe schon in „Heute“ */
  $('.nx').classList.toggle('ph',on('heute'));
  $('#nxh').textContent=P.s.naechsteName();
  const nx=P.s.naechste().slice(0,3);set($('#next'),nx.length?nx.map(x=>h`<li>${box(x)}<button data-ed="${x.id}">${x.t}</button><span class="due${late(x)?' late':''}">${x.e===today()?'heute':fD(x.e)}</span></li>`):h`<li>Kein offener Termin.</li>`)}
 const le=P.slots('leiste').filter(Boolean);set($('#leiste'),le);$('#leiste').hidden=!le.length;
 const fu=P.slots('schwebend');set($('#schwebend'),fu);
 status()}
const SY={lokal:'nur hier',sendet:'speichert',ok:'gesichert',offline:'offline',fehler:'Fehler'},SYL={lokal:'Nur auf diesem Gerät',sendet:'Speichert',ok:'Gespeichert',offline:'Offline, wird später abgeglichen',fehler:'Nicht abgeglichen'};
function status(){const s=$('#sync');s.textContent=SY[Store.mode];s.dataset.m=Store.mode;$('#mem').dataset.tip=SYL[Store.mode];$('#undo').disabled=!P.undo.length;const f=Store.mode==='fehler';$('#bant').textContent=f?Store.msg:'';$('#ban').hidden=!f||!Store.msg;if(Store.laedt!==laedt){laedt=Store.laedt;later()}else if(laedt&&Store.mode!==laedtM)later();laedtM=Store.mode}
let laedt=false,laedtM='';

/* ==================== Eintrag bearbeiten ==================== */
const F=['t','p','b','s','e','st','h','c','n'];let edId=null,xf=[];
const sektionen=x=>{const m=new Map();for(const f of Object.values(FELD))if((!f.fn||on(f.fn))&&!f.versteckt&&(!f.nur||f.nur(x)))m.set(f.sec,[...(m.get(f.sec)||[]),f]);return m};
/* Bis zu sechs Aktionen stehen offen da, mehr klappen zusammen */
const aktBox=x=>{const l=P.aktionen(x),b=h`<div class="row">${l.map(a=>h`<button type="button" class="b klein" data-act="aktion" data-id="${x.id}" data-w="${a.id}">${a.name}</button>`)}</div>`;return l.length>6?h`<details class="sek" data-auf="ed-akt"${P.auf('ed-akt')}><summary>Aktionen <span class="mut">${l.length}</span></summary>${b}</details>`:l.length?b:''};
function openEd(id,pid='',vals){
 const x=id&&it(id);if(id&&!x)return;edId=id||null;const bad=new Set(x?[x.id,...desc(x).map(d=>d.id)]:[]);
 set($('#e-p'),h`<option value="">Eigenes Ziel</option>${kids('').flatMap(g=>[g,...kids(g.id)]).filter(o=>!bad.has(o.id)).map(o=>h`<option value="${o.id}">${o.p?'\u2003':''}${o.t}</option>`)}`);
 const v=vals?{t:'',p:pid,b:S.a||'leben',s:'',e:'',st:'offen',h:'',c:'',n:'',...vals}:x?{...x,h:x.h||'',c:x.c||''}:{t:'',p:pid,b:S.a||'leben',s:'',e:'',st:'offen',h:'',c:'',n:''};
 for(const f of F)$('#e-'+f).value=v[f]??'';if(!$('#e-b').value)$('#e-b').value='leben';
 const y=x||{id:'',p:pid,...v};xf=[];
 set($('#e-mehr'),[...sektionen(y)].map(([sec,l])=>{xf.push(...l);const n=l.filter(f=>y[f.id]).length;return h`<details class="sek" data-auf="ed-${sec}"${P.auf('ed-'+sec)}><summary>${sec}${n?h` <span class="mut">${n} ausgefüllt</span>`:''}</summary><div class="gitter">${l.map(f=>input(f,y[f.id],{id:'x-'+f.id,dis:!P.rw}))}</div></details>`}));
 for(const w of $$('#e-mehr .ids'))w.dataset.ohne=x?[x.id,...anc(x).map(a=>a.id),...desc(x).map(a=>a.id)].join(' '):'';
 set($('#e-info2'),x?h`${P.rw?aktBox(x):''}${P.slots('dialog',x)}`:'');
 $('#edh').textContent=x?(P.rw?'Bearbeiten':'Ansehen'):pid?'Neuer Unterpunkt':'Neuer Eintrag';
 $('#e-sh').value=1;$('#e-info').textContent=x?[AREA[area(x)],x.d&&'erledigt am '+fD(x.d),x.e0&&'ursprünglich bis '+fD(x.e0),x.q==='vorschlag'&&'Vorschlag von Claude, steht so nicht in deinen Unterlagen'].filter(Boolean).join('. '):'';
 $('#shift').hidden=$('#e-del').hidden=!x||!P.rw;$('#e-sub').hidden=!x||!P.rw||dep(x)>1;$('#e-del').textContent='Löschen';$('#e-del').dataset.a='';$('#lb').hidden=!!$('#e-p').value;
 for(const e of $('#edf').elements)if(e.id!=='e-x')e.disabled=!P.rw;
 /* Am Handy klappt sonst beim bloßen Ansehen schon die Tastatur auf */
 const nurAn=!!x&&innerWidth<700;$('#edh').toggleAttribute('autofocus',nurAn);$('#e-t').toggleAttribute('autofocus',!nurAn);
 if(!$('#ed').open)$('#ed').showModal();$('#edf').scrollTop=0}
P.openEd=openEd;
/* Aktionen: im Eintrag, per Rechtsklick oder langem Druck auf einen Titel */
act('aktion',b=>{const x=it(b.dataset.id),a=x&&P.aktionen(x).find(a=>a.id===b.dataset.w);b.closest('dialog')?.close();a?.run(x)});
document.addEventListener('contextmenu',e=>{const b=e.target.closest?.('[data-ed]'),x=b&&it(b.dataset.ed);if(!x||!P.rw||b.matches('.b'))return;const l=P.aktionen(x);if(!l.length)return;e.preventDefault();
 sheet({title:x.t,cls:'menue',html:h`${[...l,{id:'',name:'Bearbeiten'}].map(a=>a.id?h`<button type="button" class="mz" data-act="aktion" data-id="${x.id}" data-w="${a.id}">${a.name}</button>`:h`<button type="button" class="mz" data-act="aktion.ed" data-id="${x.id}">${a.name}</button>`)}`})});
act('aktion.ed',b=>{const id=b.dataset.id;b.closest('dialog').close();openEd(id)});
$('#e-p').onchange=e=>$('#lb').hidden=!!e.target.value;
$('#e-x').onclick=()=>$('#ed').close();
/* Steckt ein ungültiges Feld in einem zugeklappten Abschnitt, geht er auf, sonst bliebe „Speichern“ stumm */
document.addEventListener('invalid',e=>{for(let d=e.target.closest?.('details');d;d=d.parentElement?.closest('details'))d.open=true},true);
$('#edf').onsubmit=ev=>{
 ev.preventDefault();const g=f=>$('#e-'+f).value,s=okD(g('s')),e=okD(g('e')),info=t=>{$('#e-info').textContent=t;$('#e-info').scrollIntoView({block:'center'})};
 if(s&&e&&s>e)return info('Der Beginn liegt nach dem Ende. Bitte ein Datum ändern.');
 const p={t:g('t').trim(),p:g('p'),b:g('p')?'':g('b'),s,e,st:g('st'),h:num(g('h')),c:num(g('c')),n:g('n').trim()};if(!p.t)return;
 for(const f of xf){const i=$('#x-'+f.id);if(i)p[f.id]=f.type==='bool'?+i.checked:rein(f,i.value)}
 const fehler=P.hooks('pruefen').map(f=>f({id:edId||'',...p})).find(Boolean);if(fehler)return info(fehler);
 if(edId)patch(edId,p,'Gespeichert');else{if(p.p)S.open[p.p]=1;const o=it(p.p);if(o?.p)S.open[o.p]=1;save([neu(p)],'Angelegt')}
 $('#ed').close()};
$('#e-sub').onclick=()=>{const id=edId;$('#ed').close();openEd(null,id)};
$('#e-del').onclick=e=>{const x=it(edId),d=desc(x);if(!e.target.dataset.a){e.target.dataset.a=1;e.target.textContent=d.length?`Mit ${d.length} Unterpunkten löschen?`:'Wirklich löschen?';return}$('#ed').close();save([x,...d].map(y=>[y.id,null]),'Gelöscht')};
$('#e-sh').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#e-shb').click()}};
$('#e-shb').onclick=()=>{const n=Math.max(-120,Math.min(120,Math.trunc(+$('#e-sh').value||0))),x=it(edId);if(!n||!x)return;$('#ed').close();save([x,...desc(x)].filter(y=>!done(y)&&(y.s||y.e)).map(y=>[y.id,{...y,s:addM(y.s,n),e:addM(y.e,n)}]),`Um ${n} Monat${Math.abs(n)===1?'':'e'} verschoben`)};

/* ==================== Austausch mit Excel und Kalender ==================== */
const HD=['ID','Gehört zu','Ebene','Bereich','Was','Beginn','Bis','Status','Stunden','Kosten','Notiz'];
const xlF=()=>Object.values(FELD).filter(f=>f.xl&&(!f.fn||on(f.fn)));
const optOf=f=>typeof f.options==='function'?f.options():f.options||{};
function rows(){
 const l=[],go=x=>{l.push(x);kids(x.id).forEach(go)};kids('').forEach(go);const T=v=>v?v.slice(8)+'.'+v.slice(5,7)+'.'+v.slice(0,4):'',N=n=>n?String(n).replace('.',','):'',fs=xlF();
 const zelle=(f,v)=>v==null||v===''?'':f.type==='num'||f.type==='range'?N(v):f.type==='date'?T(v):f.type==='wahl'?optOf(f)[v]||'':f.type==='bool'?(v?'ja':''):String(v);
 return[[...HD,...fs.map(f=>f.xl)],...l.map(x=>[x.id,x.p,['Ziel','Etappe','Schritt'][dep(x)],AREA[area(x)],x.t,T(x.s),T(x.e),ST[x.st],N(x.h),N(x.c),x.n,...fs.map(f=>zelle(f,x[f.id]))])]}
/* Zellen, die Excel als Formel lesen würde, bekommen ein Hochkomma */
const safe=s=>/^[=+@\t\r-]/.test(s)?"'"+s:s,quote=(s,sep)=>{s=safe(String(s));return s.includes(sep)||/["\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function parse(t){t=t.replace(/^\uFEFF/,'');const f=t.split('\n')[0],sep=f.includes('\t')?'\t':';',R=[[]];let c='',Q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(Q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else Q=false}else c+=ch}else if(ch==='"'&&c==='')Q=true;else if(ch===sep){R[R.length-1].push(c);c=''}else if(ch==='\n'){R[R.length-1].push(c);c='';R.push([])}else if(ch!=='\r')c+=ch}R[R.length-1].push(c);return R.filter(r=>r.some(v=>v.trim()))}
P.csv={quote,parse};
function readImp(){
 const R=parse($('#impt').value),kopf=(R.shift()||[]).map(v=>v.trim().toLowerCase()),fs=Object.values(FELD).filter(f=>f.xl),ix=Object.fromEntries([...HD,...fs.map(f=>f.xl)].map(k=>[k,kopf.indexOf(k.toLowerCase())])),err=[];if(ix.Was<0)return{err:['Die Kopfzeile mit der Spalte „Was“ fehlt.'],ops:[]};
 const dt=(v,n)=>{v=v.trim();if(!v)return'';const m=v.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);const o=m?`${m[3]}-${p2(m[2])}-${p2(m[1])}`:v.slice(0,10);if(!okD(o)){err.push(`Zeile ${n}: Datum „${v}“ nicht lesbar`);return null}return o};
 const wahl=(o,v)=>Object.keys(o).find(k=>o[k].toLowerCase()===v.trim().toLowerCase()||k===v.trim().toLowerCase());
 const ops=[];let nw=0,ch=0,ord=P.nextOrd();const ids=new Set([...P.items().map(x=>x.id),...R.map(r=>(r[ix.ID]||'').trim()).filter(Boolean)]);
 const raw=n=>num(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(n.trim())?n.replace(/\./g,''):n);
 R.forEach((r,i)=>{const n=i+2,g=k=>ix[k]<0?null:(r[ix[k]]??'').replace(/^'(?=[=+@-])/,'');let id=(g('ID')||'').trim();if(id&&!/^[A-Za-z0-9_-]{1,80}$/.test(id)){err.push(`Zeile ${n}: ID „${id}“ ungültig`);return}
  const o=it(id),p={};if(!(g('Was')||'').trim())return;p.t=g('Was').trim();if(g('Gehört zu')!=null){p.p=g('Gehört zu').trim();if(p.p&&(!ids.has(p.p)||p.p===id)){err.push(`Zeile ${n}: „Gehört zu“ nennt keine bekannte ID`);return}}
  if(g('Beginn')!=null){p.s=dt(g('Beginn'),n);if(p.s===null)return}if(g('Bis')!=null){p.e=dt(g('Bis'),n);if(p.e===null)return}
  if(g('Status')){p.st=wahl(ST,g('Status'));if(!p.st){err.push(`Zeile ${n}: Status „${g('Status')}“ unbekannt`);return}}if(g('Stunden')!=null)p.h=raw(g('Stunden'));if(g('Kosten')!=null)p.c=raw(g('Kosten'));if(g('Notiz')!=null)p.n=g('Notiz').trim();
  for(const f of fs){const w=g(f.xl);if(w==null)continue;const v=w.trim();if(!v){p[f.id]='';continue}const z=f.type==='num'||f.type==='range'?raw(v):f.type==='date'?dt(v,n):f.type==='wahl'?wahl(optOf(f),v):f.type==='bool'?+/^(ja|x|1|wahr)$/i.test(v):v;if(z===null)return;if(z===undefined){err.push(`Zeile ${n}: „${v}“ passt nicht zu ${f.xl}`);return}p[f.id]=rein(f,z)}
  const b=wahl(AREA,g('Bereich')||'');if(!(p.p??o?.p)){p.b=b||o?.b||'leben'}
  if(o){const z=P.norm(id,{...o,...p});if(JSON.stringify(z)!==JSON.stringify(o)){ch++;ops.push([id,z])}}else{id=id||P.uid()+i;nw++;ops.push([id,P.norm(id,{...p,q:'eigen',ord:ord+=10})])}});
 const up=Object.fromEntries(ops),PA=i=>(up[i]||it(i))?.p;for(const[id]of ops){let y=PA(id),c=0;while(y&&c++<9){if(y===id)c=99;y=PA(y)}if(c>2){err.push(`„${up[id].t}“: ${c>9?'gehört zu sich selbst':'mehr als drei Ebenen'}`)}}
 return{ops,err,nw,ch}}
const E=s=>s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1');
const fold=s=>{const o=[];let c='',n=0;for(const ch of s){const b=new TextEncoder().encode(ch).length;if(n+b>73){o.push(c);c=' ';n=1}c+=ch;n+=b}o.push(c);return o.join('\r\n')};
function ics(){const l=P.open().filter(x=>x.e>=today()),st=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
 return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ChronOS Kairos//DE',...l.flatMap(x=>['BEGIN:VEVENT','UID:'+x.id+'@planer','DTSTAMP:'+st,'DTSTART;VALUE=DATE:'+x.e.replace(/-/g,''),'DTEND;VALUE=DATE:'+P.addD(x.e,1).replace(/-/g,''),'SUMMARY:'+E(x.t),'DESCRIPTION:'+E(root(x).t+(x.n?'\n'+x.n:'')),...P.hooks('ics').flatMap(f=>f(x)||[]),'END:VEVENT']),...P.hooks('ics-ende').flatMap(f=>f(st)||[]),'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n'}
P.ics={E,fold,datei:ics};
let imp=null;const X={
 tsv(){navigator.clipboard.writeText(rows().map(r=>r.map(c=>quote(c,'\t')).join('\t')).join('\n')).then(()=>toast('Kopiert. In Excel in Zelle A1 einfügen.'),()=>toast('Kopieren wurde vom Browser abgelehnt.'))},
 csv(){P.dl('chronos-kairos.csv','\uFEFF'+rows().map(r=>r.map(c=>quote(c,';')).join(';')).join('\r\n'))},
 ics(){P.dl('chronos-kairos.ics',ics())},
 imp(){$('#imp').hidden=false;$('#impt').focus()},
 noimp(){$('#imp').hidden=true;$('#impt').value='';imp=null;draw()},
 chk(){imp=readImp();$('[data-x=go]').hidden=!!imp.err.length||!imp.ops.length;$('#impm').textContent=imp.err.length?imp.err.slice(0,3).join('. ')+(imp.err.length>3?` und ${imp.err.length-3} weitere`:''):imp.ops.length?`${imp.ch} geändert, ${imp.nw} neu`:'Keine Änderung gefunden.'},
 go(){if(!imp)return;$('#imp').hidden=true;$('#impt').value='';const o=imp.ops;imp=null;save(o,`${o.length} Einträge übernommen`)}};
P.export=X;

/* ==================== Ereignisse ==================== */
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.nav){const l=P.views(d.nav);location.hash=l.includes(S.gr[d.nav])?S.gr[d.nav]:l[0]}
 else if(d.v)location.hash=d.v;else if(d.ed)openEd(d.ed);
 else if(d.tg){S.open[d.tg]?delete S.open[d.tg]:S.open[d.tg]=1;keep();draw()}
 else if(d.all){S.open={};if(d.all==='1')for(const id of vis)S.open[id]=1;keep();draw()}
 else if(d.so){S.so=d.so;keep();draw()}else if(d.lv){S.lv=d.lv;keep();draw()}else if(d.x)X[d.x]?.()});
document.addEventListener('input',e=>{if(e.target.id==='impt'){imp=null;$('[data-x=go]').hidden=true;$('#impm').textContent=''}});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;
 if(d.ck)patch(d.ck,{st:t.checked?'fertig':'offen'},t.checked?'Erledigt':'Wieder offen');
 else if(d.f&&d.id){const f=FELD[d.f];let v=f?(f.type==='bool'?+t.checked:rein(f,t.value)):t.value;if(d.f==='h'||d.f==='c')v=num(v);if(d.f==='t'&&!v.trim()){t.value=it(d.id).t;return}t.defaultValue=t.value;d.f==='st'?setSt(d.id,v):patch(d.id,{[d.f]:v},'Gespeichert')}
 else if(t.id==='cap'){t.defaultValue=t.value;P.setCap(t.value)}});
function setSt(id,v){
 const x=it(id);if(!x||eff(x)===v&&x.st===v)return;const k=desc(x);
 if(v==='fertig'&&k.length){save([x,...k].filter(y=>y.st!=='geparkt'||y===x).map(y=>[y.id,{...y,st:'fertig'}]),`Erledigt, mit ${k.length} Unterpunkten`);return}
 if(v!=='geparkt'&&parked(x)&&x.st!=='geparkt'){toast('Das übergeordnete Ziel ist geparkt. Ändere zuerst dessen Status.');later();return}
 if(v!=='fertig'&&v!=='geparkt'&&done(x)&&k.length){toast('Alle Unterpunkte sind erledigt. Öffne einen davon wieder.');later();return}
 patch(id,{st:v},'Status: '+ST[v]);later()}
P.setSt=setSt;
document.addEventListener('submit',e=>{const p=e.target.dataset.add;if(!p)return;e.preventDefault();const i=$('input',e.target),t=i.value.trim();if(!t)return;i.value='';save([neu({p,t})],'Angelegt. Klicke darauf, um ein Datum zu setzen.')});
P.drop('board',(id,st)=>setSt(id,st));
const tippt=e=>e.target.matches?.('input:not([type=checkbox]):not([type=range]):not([type=radio]),textarea,select')||!!$('dialog[open]');
document.addEventListener('keydown',e=>{
 const strg=e.ctrlKey||e.metaKey;
 if(strg&&!tippt(e)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?P.doRedo():P.doUndo();return}
 if(strg&&!tippt(e)&&e.key.toLowerCase()==='y'){e.preventDefault();P.doRedo();return}
 for(const z of P.aktiv(P.KEY)){const[m,k]=z.k.includes('+')&&z.k.length>1?z.k.split('+'):['',z.k];
  if(m==='Strg'?strg&&!e.altKey&&e.key.toLowerCase()===k.toLowerCase():!m&&!strg&&!e.altKey&&!tippt(e)&&e.key===k){e.preventDefault();z.run(e);return}}});
$('#undo').onclick=P.doUndo;$('#toast button').onclick=()=>{$('#toast').hidden=true;P.doUndo()};$('#new').onclick=()=>{const f=P.hooks('neu')[0];f?f():openEd(null)};
$('#opt').onclick=()=>{location.hash=S.v==='funktionen'?(gueltig(S.vor)?S.vor:start0()):'funktionen'};
$('#q').oninput=e=>{S.q=e.target.value;later()};$('#fa').onchange=e=>{S.a=e.target.value;keep();draw()};$('#fy').onchange=e=>{S.y=e.target.value;keep();draw()};$('#fp').onchange=e=>{S.p=e.target.checked;keep();draw()};
/* P.go('ziele') wechselt die Ansicht */
P.go=v=>{if(location.hash.slice(1)!==v)location.hash=v;else if(S.v===v)draw();else route()};
const route=()=>{const v=location.hash.slice(1)||'schlachtfeld';if(!P.VIEW[v]||v===S.v&&zuletzt===v)return;if(!gueltig(v)){const f=P.VIEW[v].fn;history.replaceState(null,'','#'+S.v);P.ask({title:P.VIEW[v].name,text:`„${P.FN[f].name}“ ist ausgeschaltet. Willst du die Funktion einschalten?`,ok:'Einschalten'}).then(ja=>{if(ja){P.schalte([f],true);P.go(v)}});return}
 if(S.v!=='funktionen')S.vor=S.v;S.v=v;const g=groupOf(v);if(g)S.gr[g]=v;keep();draw();const o=$('#oben');if(scrollY>o.offsetTop)scrollTo(0,o.offsetTop)};
addEventListener('hashchange',route);
let rz,bw=innerWidth;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(innerWidth!==bw){bw=innerWidth;draw()}},200)});

/* Höhen der festen Leisten: --ob oben am Rechner, --unten am Handy */
const mass=()=>{const m=matchMedia('(max-width:760px)').matches,l=$('#leiste'),R=document.documentElement.style;R.setProperty('--ob',m?'0px':$('#oben').offsetHeight+'px');R.setProperty('--unten',m&&!l.hidden?l.offsetHeight+'px':'0px')};
const ro=new ResizeObserver(mass);ro.observe($('#oben'));ro.observe($('#leiste'));

/* ==================== Speicher-Dialog ==================== */
const cm=(t,bad)=>{$('#c-msg').textContent=t||'';$('#c-msg').className='wide'+(bad?' bad':'')};
function openCfg(){
 const c=Store.cred,host=location.hostname,n=P.items().length;
 $('#c-info').textContent=c?.ort?`${c.ort.text} ${n} Einträge. ${SYL[Store.mode]}.`:c?`Verbunden mit ${c.owner}/${c.repo}. ${n} Einträge. ${SYL[Store.mode]}.`:n?`${n} Einträge, nur auf diesem Gerät. Verbinde den Planer mit GitHub, damit du sie überall hast.`:'Verbinde den Planer mit deinem privaten Repository, oder lade zuerst deine Sicherung.';
 $('#c-o').value=c?.owner||(host.endsWith('.github.io')?host.slice(0,-10):'');$('#c-r').value=c?.repo||'kairos-daten';$('#c-k').value='';$('#c-k').placeholder=c?'Nur für einen neuen Schlüssel ausfüllen':'';$('#c-keep').checked=c?c.keep:true;$('#c-go').textContent=c?'Neu verbinden':'Verbinden';
 const o=$('#c-out');delete o.dataset.a;o.textContent='Von diesem Gerät entfernen';o.hidden=!!c?.ort||!c&&!n;$('#c-save').hidden=!n;set($('#c-mehr'),P.slots('speicher'));cm('');if(!$('#cfg').open)$('#cfg').showModal()}
$('#mem').onclick=openCfg;$('#c-x').onclick=()=>$('#cfg').close();
$('#cfgf').onsubmit=async e=>{e.preventDefault();const v=i=>$(i).value.trim(),c={owner:v('#c-o'),repo:v('#c-r'),key:v('#c-k'),keep:$('#c-keep').checked};
 if(!/^[\w.-]+$/.test(c.owner)||!/^[\w.-]+$/.test(c.repo)||/^\.+$/.test(c.owner)||/^\.+$/.test(c.repo)||!/^[\x21-\x7e]+$/.test(c.key))return cm('Prüfe Name, Repository und Schlüssel. Leerzeichen und Umlaute kommen darin nicht vor.',1);
 $('#c-go').disabled=true;cm('Verbindet');try{await Store.connect(c);if(Store.mode==='ok'){$('#cfg').close();toast(P.items().length?'Verbunden und abgeglichen':'Verbunden. Lade deine Sicherung oder lege einen Eintrag an.')}else{openCfg();cm(Store.msg||'Verbunden, aber GitHub ist gerade nicht erreichbar.',1)}}catch(x){cm(x.off?'GitHub ist nicht erreichbar. Prüfe die Internetverbindung.':x.message,1)}$('#c-go').disabled=false};
$('#c-save').onclick=()=>P.dl('chronos-kairos-sicherung-'+today()+'.json',Store.pack());
$('#c-load').onclick=()=>$('#c-file').click();
/* Ganzen Stand übernehmen (Sicherung oder frühere Fassung), rückgängig zu machen. Fassung 1 kennt nur Einträge, dann bleibt der Rest stehen. */
P.restore=(d,was)=>{
 const ops=[];for(const id in d.items){const x=P.norm(id,d.items[id]),o=it(id);if(!o||JSON.stringify({...x,u:0})!==JSON.stringify({...o,u:0}))ops.push([id,x])}for(const x of P.items())if(!d.items[x.id])ops.push([x.id,null]);
 if(d.v!==1){for(const k in d.x)if(k.includes('/')&&JSON.stringify(d.x[k])!==JSON.stringify(P.rec(k)))ops.push([k,d.x[k]]);for(const r of P.recs(''))if(!d.x[r.key])ops.push([r.key,null])}
 if(d.cap!==P.cap)P.setCap(d.cap);if(!ops.length)return 0;save(ops,was,{raw:true});return ops.length};
$('#c-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const d=Store.unpack(await f.text()),n=Object.keys(d.items).length;
 if(!P.restore(d,`Sicherung mit ${n} Einträgen geladen`))return cm('Die Sicherung entspricht dem jetzigen Stand.');openCfg();cm(`Sicherung mit ${n} Einträgen geladen.${d.v===1&&P.recs('l/').length?' Messwerte und Einstellungen blieben unverändert, weil diese Sicherung sie noch nicht enthält.':''}`)}catch(x){cm(x.message,1)}};
$('#c-out').onclick=e=>{const b=e.target;if(!b.dataset.a){b.dataset.a=1;b.textContent='Wirklich entfernen?';cm(!Store.cred?'Dein Plan ist nicht auf GitHub. Lade vorher eine Sicherung herunter, sonst ist er weg.':Store.dirty()?'Es gibt Änderungen, die noch nicht auf GitHub sind. Sie gehen verloren.':'Schlüssel und Plan werden hier gelöscht. Auf GitHub bleibt alles erhalten.',!Store.cred||Store.dirty());return}Store.forget();location.reload()};
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register(P.tt?P.tt.createScriptURL('sw.js'):'sw.js').catch(()=>{});

/* ==================== Start ==================== */
P.start=()=>{
 const hv=location.hash.slice(1);
 set($('#fa'),h`<option value="">Alle Bereiche</option>${Object.entries(AREA).map(([k,t])=>h`<option value="${k}">${t}</option>`)}`);set($('#e-b'),Object.entries(AREA).map(([k,t])=>h`<option value="${k}">${t}</option>`));
 set($('#fy'),h`<option value="">Alle fünf Jahre</option>${YRS.map(y=>h`<option>${y}</option>`)}`);set($('#e-st'),Object.entries(ST).map(([k,t])=>h`<option value="${k}">${t}</option>`));
 $('#q').value=S.q;$('#fa').value=S.a;$('#fy').value=S.y;$('#fp').checked=S.p;
 P.rw=true;$('#new').disabled=false;P.take(Store.data);
 if(gueltig(hv))S.v=hv;else if(!gueltig(S.v)||!on('startseite'))S.v='schlachtfeld';
 Store.sub(d=>{if(d){P.take(d);later()}status()});P.emit('start');draw();
 if(Store.cred)Store.sync();else if(!P.items().length)openCfg()};
addEventListener('DOMContentLoaded',P.start);
}
