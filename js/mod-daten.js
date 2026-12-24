'use strict';
/* Daten: frühere Fassungen, Austausch mit Obsidian, Kalender, Erinnerungen, Bericht, Messwerte als Tabelle, Statusbild, Datencheck und Regeln.
   Eintrag     al  Erinnerung: '0','1','3','7','14' oder '30' Tage vorher
   Regel       re/<id>  {t, au Auslöser, n Tage, st Status, b Bereich, g Ziel, tg Schlagwort, w Wort im Titel, ak Aktion, an Zahl, at Text, as Status, am Messziel, fr vorher fragen, aus, ord}
   Protokoll   o/rl     {'<Regel>~<Eintrag>':'JJJJ-MM-TT|<Termin nach der Aktion>'} */
{
const{h,fn,on,opt,S,keep,rec,recs,it,items,kids,par,anc,root,area,save,today,okD,addD,diffD,zr,wtag,montag,fD,fDk,fDw,fN,fMin,fP,num,sum,clamp,act,chg,inp,sub,sheet,later,toast,memo,AREA,ST,FELD,$,$$,p2,MON}=P;
const G='daten',ZT={'0':'Am Tag selbst','1':'Einen Tag vorher','3':'Drei Tage vorher','7':'Eine Woche vorher','14':'Zwei Wochen vorher','30':'Einen Monat vorher'};
fn({id:'fassungen',gr:G,name:'Frühere Fassungen',text:'Vergleicht deinen Plan mit einem früheren Stand und holt einzelne Einträge oder alles zurück.',from:'Notion, Google Docs',std:true,lean:true,go:'dt.fassungen',goName:'Ansehen'});
fn({id:'obsidian',gr:G,name:'Obsidian',text:'Schreibt deinen Plan als Notizen mit Aufgaben und holt zurück, was du dort abhakst oder ergänzt.',from:'Obsidian Tasks',std:true,view:'daten',opts:[
 {id:'form',name:'Schreibweise der Termine',type:'wahl',options:{tasks:'Zeichen des Plugins Tasks',dataview:'Felder für Dataview',text:'Nur Text'},std:'tasks'},
 {id:'teil',name:'Aufteilung',type:'wahl',options:{ziel:'Eine Notiz je Ziel',eine:'Eine einzige Notiz'},std:'ziel'},
 {id:'fertig',name:'Erledigtes mitnehmen',type:'bool',std:true},{id:'park',name:'Geparktes mitnehmen',type:'bool',std:false}]});
fn({id:'kalenderdatei',gr:G,name:'Kalenderdatei',text:'Fällige Schritte, eingeplante Zeiten und Erinnerungen als Datei für Google, Apple oder Outlook.',from:'Todoist, TickTick',std:true,go:'dt.ics',goName:'Datei laden',opts:[
 {id:'vorher',name:'Erinnerung im Kalender',type:'wahl',options:{...ZT,keine:'Keine'},std:'keine',text:'Gilt für alle Schritte, bei denen du nichts anderes einstellst.'},{id:'uhr',name:'Uhrzeit der Erinnerung',type:'time',std:'09:00'},
 {id:'ziele',name:'Tagesziele als wiederkehrende Termine',type:'bool',std:false},{id:'zeit',name:'Uhrzeit dafür',type:'time',std:'19:00'}]});
fn({id:'erinnerung',gr:G,name:'Erinnerungen',text:'Mitteilungen für Fälliges und offene Tagesziele, solange der Planer in einem Tab oder als App geöffnet ist.',from:'Todoist, Streaks',local:true,go:'dt.erlaub',goName:'Mitteilungen erlauben',opts:[
 {id:'wann',name:'Überblick',type:'wahl',options:{beide:'Morgens und abends',frueh:'Nur morgens',abend:'Nur abends',nie:'Kein Überblick'},std:'beide'},{id:'frueh',name:'Morgens um',type:'time',std:'08:00'},{id:'abend',name:'Abends um',type:'time',std:'20:00'},
 {id:'vor',name:'Vor eingeplanter Uhrzeit',type:'num',min:0,max:120,step:5,std:10,unit:'Min'},{id:'titel',name:'Titel in der Mitteilung zeigen',type:'bool',std:false,text:'Sonst steht dort nur die Anzahl, auch auf dem Sperrbildschirm.'},{id:'zahl',name:'Anzahl am App-Symbol',type:'bool',std:true}]});
fn({id:'bericht',gr:G,name:'Bericht zum Drucken',text:'Stand, Erledigtes und nächste Schritte für Woche, Monat oder Jahr, auf Papier oder als PDF.',from:'Microsoft Project, Exist',std:true,go:'dt.bericht',goName:'Ansehen'});
fn({id:'messdaten',gr:G,name:'Messwerte als Tabelle',text:'Alle Tageswerte und erfassten Zeiten als CSV-Datei für Excel.',from:'Loop Habit Tracker, Beeminder',go:'dt.messcsv',goName:'Datei laden'});
fn({id:'statusbild',gr:G,name:'Fortschrittsbild',text:'Dein Stand als Bild, zum Teilen oder als Hintergrund für das Handy.',from:'Strava, Duolingo',go:'dt.bild',goName:'Ansehen'});
fn({id:'datencheck',gr:G,name:'Datencheck',text:'Findet verwaiste Einträge, unmögliche Termine, Doppeltes und Reste und bietet eine Lösung an.',from:'Microsoft Project',std:true,go:'dt.check',goName:'Prüfen'});
fn({id:'regeln',gr:'bedien',name:'Regeln',text:'Wenn etwas passiert, erledigt der Planer den nächsten Handgriff, zum Beispiel den folgenden Schritt starten.',from:'ClickUp, Trello, Notion',view:'regeln'});
P.field({id:'al',type:'wahl',sec:'Erinnerung',name:'Erinnern',options:ZT,leer:'Wie eingestellt',nur:()=>on('kalenderdatei')||on('erinnerung'),help:'Gilt für die Kalenderdatei und für Mitteilungen.'});

const mehrzahl=(n,e,m)=>P.pl(n,e,m),zeitText=d=>d.toLocaleString('de-DE',{day:'numeric',month:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'});
const baum=f=>{const l=[],go=x=>{if(f(x)!==false)l.push(x);kids(x.id).forEach(go)};kids('').forEach(go);return l};
const pfad=x=>anc(x).map(a=>a.t).reverse().join(', ');

/* ==================== Frühere Fassungen ==================== */
const STILL=new Set(['id','u','ord','q','e0','d']),BN={t:'Titel',p:'Gehört zu',b:'Bereich',s:'Beginn',e:'Bis',st:'Status',h:'Stunden',c:'Kosten',n:'Notiz'};
const ART=[['o/fn','Funktionen und Einstellungen'],['m/','Messziele'],['l/','Messwerte'],['t/','Erfasste Zeiten'],['h/','Tagespläne'],['j/','Tagebuch und Briefe'],['r/','Rückblicke'],['z/','Zuversicht'],['w/','Belohnungen'],['s/','Szenarien'],['b/','Festgehaltene Pläne'],['v/','Vorlagen'],['f/','Eigene Felder'],['a/','Gespeicherte Ansichten'],['re/','Regeln'],['du/','Vergleiche'],['e/','Entscheidungen'],['p/','Papierkorb'],['','Weitere Einstellungen']];
const artVon=k=>ART.findIndex(([a])=>k.startsWith(a));
const feldName=k=>BN[k]||(Object.hasOwn(FELD,k)?FELD[k].name:k);
function feldWert(k,v,titel){
 if(!v)return'leer';if(k==='p')return titel(v);if(k==='b')return AREA[v]||v;if(k==='st')return ST[v]||v;if(k==='s'||k==='e')return fD(v);if(k==='h')return fN(v)+' h';if(k==='c')return P.fE(v);
 const f=Object.hasOwn(FELD,k)?FELD[k]:null;if(f?.type==='date')return fD(v);if(f?.type==='bool')return'ja';if(f?.type==='ids')return String(v).split(' ').map(titel).join(', ');if(f?.type==='wahl'){const o=typeof f.options==='function'?f.options():f.options;return Object.hasOwn(o,v)?o[v]:String(v)}
 const t=String(v);return t.length>90?t.slice(0,88)+' …':t}
const gleichR=(a,b)=>{const k=o=>JSON.stringify(Object.keys(o).sort().map(i=>[i,o[i]]));return k(a)===k(b)};
/* Unterschied zwischen einem früheren Stand d und jetzt */
function vergleich(d){
 const alt={},r={alt,weg:[],anders:[],neu:[],x:[]};for(const id in d.items)alt[id]=P.norm(id,d.items[id]);
 for(const id in alt){const a=alt[id],n=it(id);if(!n){r.weg.push(a);continue}const f=[...new Set([...Object.keys(a),...Object.keys(n)])].filter(k=>!STILL.has(k)&&String(a[k]||'')!==String(n[k]||''));if(f.length)r.anders.push({a,n,f})}
 r.neu=items().filter(x=>!Object.hasOwn(alt,x.id));
 if(d.v!==1){const z=ART.map(()=>({alt:[],neu:0}));for(const k in d.x){const n=rec(k);if(!n||!gleichR(d.x[k],n))z[artVon(k)].alt.push(k)}for(const n of recs(''))if(!Object.hasOwn(d.x,n.key))z[artVon(n.key)].neu++;r.x=z.map((g,i)=>({...g,i,name:ART[i][1]})).filter(g=>g.alt.length||g.neu)}
 return r}
let fs=null;
const fsNeu=()=>fs?.b.neu();
async function fsLade(f){fs.fehler='';fs.lade=true;fsNeu();try{await f()}catch(e){if(fs)fs.fehler=e.message||'Das hat nicht geklappt.'}if(fs){fs.lade=false;fsNeu()}}
act('dt.fassungen',()=>{
 fs={liste:[],seite:1,mehr:false,tag:'',d:null,sel:new Set(),lade:false,fehler:''};const f=fs;f.b=sheet({title:'Frühere Fassungen',wide:true,html:fsHtml,onClose:()=>{if(fs===f)fs=null}});
 if(Store.cred)fsLade(async()=>{const l=await Store.verlauf();fs.liste=l;fs.mehr=l.length===60})});
act('dt.fmehr',()=>fsLade(async()=>{const l=await Store.verlauf({seite:++fs.seite});fs.liste.push(...l);fs.mehr=l.length===60}));
const fsZeig=k=>fsLade(async()=>{const d=await Store.fassung(k.sha);Object.assign(fs,{d,k,r:vergleich(d),sel:new Set()})});
act('dt.fzeig',b=>{const k=fs.liste.find(z=>z.sha===b.dataset.sha);if(k)fsZeig(k)});
const fsTag=v=>fsLade(async()=>{if(!okD(v))throw Error('Wähle ein Datum.');fs.tag=v;const l=await Store.verlauf({bis:new Date(v+'T23:59:59').toISOString(),zahl:1});if(!l.length)throw Error(`Vor dem ${fD(v)} gibt es noch keine Fassung.`);const d=await Store.fassung(l[0].sha);Object.assign(fs,{d,k:l[0],r:vergleich(d),sel:new Set()})});
act('dt.ftag',b=>fsTag(b.dataset.d||$('#dt-ftag').value));
act('dt.fzur',()=>{fs.d=null;fsNeu()});
chg('dt.fsel',e=>{e.checked?fs.sel.add(e.value):fs.sel.delete(e.value);fsNeu()});
act('dt.falle',b=>{const l=b.dataset.w==='weg'?fs.r.weg.map(a=>a.id):fs.r.anders.map(z=>z.a.id),an=l.some(i=>!fs.sel.has(i));for(const i of l)an?fs.sel.add(i):fs.sel.delete(i);fsNeu()});
/* Auswahl zurückholen: Einträge samt fehlenden Eltern im alten Stand. Bei Messwerten und Einstellungen gelten die alten Werte, Neues bleibt stehen. */
act('dt.fhol',()=>{
 const{r,d,sel}=fs,ops=new Map();
 for(const s of sel){if(s.startsWith('x:')){const g=r.x.find(z=>'x:'+z.i===s);for(const k of g?.alt||[])ops.set(k,{...(rec(k)||{}),...d.x[k]})}
  else for(let a=r.alt[s],i=0;a&&i<4;a=r.alt[a.p],i++)if(a.id===s||!it(a.id))ops.set(a.id,a)}
 const n=[...ops.keys()].filter(k=>!k.includes('/')).length;if(ops.size&&save([...ops],n?`${mehrzahl(n,'Eintrag','Einträge')} zurückgeholt`:'Zurückgeholt',{raw:true})){fs.r=vergleich(d);fs.sel=new Set();fsNeu()}});
act('dt.fganz',async()=>{
 const{r,d,k}=fs,w=zeitText(new Date(k.zeit));if(!await P.ask({title:'Ganzen Stand wiederherstellen?',text:`Danach gilt wieder der Stand vom ${w}. ${mehrzahl(r.weg.length+r.anders.length,'Eintrag kommt','Einträge kommen')} zurück oder ändern sich, ${mehrzahl(r.neu.length,'seitdem angelegter wird','seitdem angelegte werden')} entfernt. Du kannst es rückgängig machen.`,ok:'Wiederherstellen'}))return;
 fs?.b.close();P.restore(d,`Stand vom ${w} wiederhergestellt`)});
function fsHtml(){
 if(!Store.cred)return P.empty('Frühere Fassungen entstehen, sobald der Planer mit deinem privaten GitHub-Repository verbunden ist. Bis dahin helfen dir „Rückgängig“ und die Sicherung unter „Speicher“.',h`<button type="button" class="b pri" data-act="dt.speicher">Speicher öffnen</button>`);
 const kopf=h`${fs.fehler?h`<p class="late mb" role="alert">${fs.fehler}</p>`:''}${fs.lade?h`<p class="mut mb" role="status">Lädt</p>`:''}`;
 if(fs.d){const{r,k,sel}=fs,titel=i=>r.alt[i]?.t||it(i)?.t||'gelöschter Eintrag',ber=a=>{for(let i=0;i<4&&r.alt[a.p];i++)a=r.alt[a.p];return a.b||'leben'},n=sel.size,nix=!r.weg.length&&!r.anders.length&&!r.neu.length&&!r.x.length;
  const block=(w,name,l,f)=>l.length?h`<section class="dt-bl"><div class="row zw"><h3>${name} (${l.length})</h3><button type="button" class="b klein" data-act="dt.falle" data-w="${w}">Alle auswählen</button></div>${l.slice(0,200).map(f)}${l.length>200?h`<p class="mut">Und ${l.length-200} weitere. „Ganzen Stand wiederherstellen“ holt alle.</p>`:''}</section>`:'';
  const haken=(v,t,z,c)=>h`<label class="dt-z"${c?h` style="${c}"`:''}><span class="ck"><input type="checkbox" value="${v}" data-k="fs${v}" data-chg="dt.fsel"${sel.has(v)?h` checked`:''}></span><span>${t}${z}</span></label>`;
  return h`${kopf}<div class="row zw mb"><p>Stand vom <b>${zeitText(new Date(k.zeit))}</b></p><button type="button" class="b klein" data-act="dt.fzur">Andere Fassung</button></div>
  ${nix?h`<p>Dieser Stand entspricht deinem jetzigen Plan.</p>`:h`<p class="mut mb">Wähle, was du zurückholen willst. Alles andere bleibt, wie es ist.</p>
  ${block('weg','Seitdem gelöscht',r.weg,a=>haken(a.id,a.t,h`<small>${a.p?titel(a.p):AREA[a.b]||''}${a.e?', bis '+fD(a.e):''}</small>`,P.col(ber(a))))}
  ${block('anders','Seitdem geändert',r.anders,({a,n,f})=>haken(a.id,n.t,f.slice(0,4).map(y=>h`<small>${feldName(y)}: damals ${y==='t'?'„'+a.t+'“':feldWert(y,a[y],titel)}, jetzt ${y==='t'?'„'+n.t+'“':feldWert(y,n[y],titel)}</small>`),P.col(n)))}
  ${r.x.some(g=>g.alt.length)?h`<section class="dt-bl"><h3>Messwerte und Weiteres</h3><p class="mut">Zurückgeholt werden die damaligen Werte. Was seitdem dazukam, bleibt stehen.</p>${r.x.filter(g=>g.alt.length).map(g=>haken('x:'+g.i,g.name,h`<small>${mehrzahl(g.alt.length,'Datensatz','Datensätze')} anders als damals</small>`))}</section>`:''}
  ${r.neu.length?h`<details class="dt-bl" data-auf="dt-neu"${P.auf('dt-neu')}><summary>Seitdem angelegt (${r.neu.length})</summary><ul class="dt-li">${r.neu.slice(0,200).map(x=>h`<li>${x.t}</li>`)}</ul></details>`:''}
  <div class="row mt"><button type="button" class="b pri" data-act="dt.fhol"${n&&P.rw?'':h` disabled`}>Auswahl zurückholen${n?` (${n})`:''}</button><button type="button" class="b" data-act="dt.fganz"${P.dis()}>Ganzen Stand wiederherstellen</button></div>`}`}
 const tage=[];for(const z of fs.liste){const d=new Date(z.zeit),t=isNaN(d)?'':P.iso(d);if(!t)continue;const g=tage.find(y=>y.t===t);g?g.l.push(z):tage.push({t,l:[z]})}
 const uhr=(z,l)=>{const m=z.zeit.slice(0,16),s=l.filter(y=>y.zeit.slice(0,16)===m).length>1;return new Date(z.zeit).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',...(s?{second:'2-digit'}:{})})},T=today();
 return h`${kopf}<p class="mut mb">Jede Speicherung auf GitHub bleibt dort erhalten. Wähle einen Stand, um ihn mit deinem jetzigen Plan zu vergleichen. Beim Ansehen ändert sich nichts.</p>
 <div class="row mb">${[[addD(T,-1),'Gestern Abend'],[addD(T,-7),'Vor einer Woche'],[P.addM(T,-1),'Vor einem Monat']].map(([d,t])=>h`<button type="button" class="b klein" data-act="dt.ftag" data-d="${d}">${t}</button>`)}<label class="row dt-lab">Stand vom <input class="f" type="date" id="dt-ftag" max="${T}" value="${fs.tag}"></label><button type="button" class="b klein" data-act="dt.ftag">Ansehen</button></div>
 ${tage.map((g,i)=>h`<details class="dt-bl" data-auf="dt-t${g.t}"${P.auf('dt-t'+g.t,i===0)}><summary>${g.t===T?'Heute':g.t===addD(T,-1)?'Gestern':fDw(g.t)+g.t.slice(0,4)}, ${mehrzahl(g.l.length,'Fassung','Fassungen')}</summary><div class="chips mb">${g.l.map(z=>h`<button type="button" class="b klein" data-act="dt.fzeig" data-sha="${z.sha}" aria-label="Fassung von ${uhr(z,g.l)} Uhr ansehen">${uhr(z,g.l)}</button>`)}</div></details>`)}
 ${fs.mehr?h`<button type="button" class="b klein mt" data-act="dt.fmehr">Ältere laden</button>`:''}${!fs.liste.length&&!fs.lade&&!fs.fehler?h`<p class="mut">Noch keine frühere Fassung.</p>`:''}`}
act('dt.speicher',b=>{b.closest('dialog')?.close();$('#mem').click()});

/* ==================== Obsidian ====================
   Jede Notiz hat Eigenschaften (planer, planer-id) und einen Abschnitt zwischen %% planer anfang %% und %% planer ende %%.
   Nur dieser Abschnitt wird beim Schreiben ersetzt. Eigener Text darin wandert darunter. */
const Z={bis:'\u{1F4C5}',ab:'\u{1F6EB}',plan:'\u23F3',ok:'\u2705'},AN='%% planer anfang %%',EN='%% planer ende %%';
const INFO='> [!info] Diesen Abschnitt schreibt der Planer. Eigene Notizen gehören darunter.',LEER='Dieses Ziel steht zurzeit nicht im Planer oder ist geparkt oder erledigt.';
const md=t=>String(t).replace(/\s+/g,' ').trim().replace(/[\\`*_[\]<>#^|~$%]/g,'\\$&'),unmd=t=>t.replace(/\\([!-/:-@[-`{-~])/g,'$1');
const block=id=>/^[A-Za-z0-9-]+$/.test(id)?' ^'+id:' ^'+id.replace(/_/g,'-');
const nid=n=>md(n.replace(/\r?\n/g,'\u0001')).replace(/\u0001/g,'<br>');
const daten=x=>{const f=opt('obsidian.form'),l=[['ab',x.s,'start'],['plan',x.pd||'','scheduled'],['bis',x.e,'due'],['ok',x.st==='fertig'?x.d:'','completion']].filter(z=>z[1]);
 return f==='text'?(x.e?` (bis ${fD(x.e)})`:''):l.map(([a,v,b])=>f==='tasks'?` ${Z[a]} ${v}`:` [${b}:: ${v}]`).join('')};
const mit=x=>(opt('obsidian.park')||x.st!=='geparkt')&&(opt('obsidian.fertig')||!P.done(x));
function zeilen(g){
 const r=[],geh=(x,t)=>{const k=kids(x.id).filter(mit),tab='\t'.repeat(t);
  r.push(kids(x.id).length?`${tab}- **${md(x.t)}**${x.e?` (bis ${fD(x.e)})`:''}${block(x.id)}`:`${tab}- [${{fertig:'x',laeuft:'/',geparkt:'-'}[x.st]||' '}] ${md(x.t)}${daten(x)}${block(x.id)}`);
  if(x.n)r.push(`${tab}\t- Notiz: ${nid(x.n)}`);k.forEach(y=>geh(y,t+1))};
 if(g.n)r.push('Notiz: '+nid(g.n),'');kids(g.id).filter(mit).forEach(x=>geh(x,0));return r}
const zielZeile=g=>{const p=P.prog(g);return[g.s||g.e?`${g.s?fD(g.s)+' ':''}bis ${fD(g.e)||'offen'}`:'',p.n?`${p.d} von ${mehrzahl(p.n,'Schritt','Schritten')} erledigt`:'Noch keine Schritte',P.parked(g)?'geparkt':''].filter(Boolean).join(', ')};
/* Dateinamen, die Windows, macOS, Android und Obsidian verstehen */
const datei=t=>{let n=t.normalize('NFC').replace(/[\\/:*?"<>|#^[\]\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().replace(/^\.+|[. ]+$/g,'').slice(0,80).trim();return!n||/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(n)?'Ziel '+n:n};
const ziele=()=>baum(x=>!x.p||!it(x.p)).filter(g=>!g.p||!it(g.p)).filter(mit);
/* Alle Notizen: [{name,id,kopf,teil}] */
function notizen(eine=opt('obsidian.teil')==='eine'){
 const l=ziele(),n=new Set(['planer']),T=today();
 const uebersicht=(mitLink)=>Object.keys(AREA).flatMap(a=>{const z=l.filter(g=>area(g)===a);return z.length?[`## ${AREA[a]}`,'',...z.flatMap(g=>mitLink?[`- [[${g.dn}|${md(g.t)}]]: ${zielZeile(g)}`]:[`### ${md(g.t)}`,'',`%% planer-id: ${g.id} %%`,zielZeile(g),'',...zeilen(g),'']),'']:[]});
 for(const g of l){let d=datei(g.t),i=2;while(n.has(d.toLowerCase()))d=datei(g.t)+' '+i++;n.add(d.toLowerCase());g.dn=d}
 const frage=opt('obsidian.form')==='text'?[]:['## Nächste 14 Tage','','```tasks','not done','path includes Planer','due before in 14 days','sort by due','```',''];
 const kopf=(o)=>['---',...Object.entries(o).filter(z=>z[1]).map(([k,v])=>`${k}: ${typeof v==='number'||okD(v)?v:JSON.stringify(v)}`),'---'];
 const start={name:'Planer.md',id:'',kopf:kopf({planer:'uebersicht'}),teil:[`# ChronOS Kairos`,'',`Stand vom ${fD(T)}`,'',...uebersicht(!eine),...(eine?[]:frage)]};
 return eine?[start]:[start,...l.map(g=>({name:g.dn+'.md',id:g.id,kopf:kopf({planer:'ziel','planer-id':g.id,aliases:g.dn===g.t?'':[g.t]}),teil:[zielZeile(g),'',...zeilen(g)]}))]}
const ganz=n=>[...n.kopf,AN,INFO,'',...n.teil,EN,''].join('\n');

/* Was in Obsidian geändert wurde: {id,art:'haken|e|t|n',v} und {art:'neu',p,t,e,st} */
const kern=t=>{const o={e:'',d:''},f=(re,k)=>{t=t.replace(re,(_,v)=>{if(k&&okD(v))o[k]=v;return' '})};
 f(/\u{1F4C5}\uFE0F?\s*(\d{4}-\d\d-\d\d)/gu,'e');f(/[\u{1F6EB}\u23F3\u2795\u274C]\uFE0F?\s*(\d{4}-\d\d-\d\d)/gu,'');f(/\u2705\uFE0F?\s*(\d{4}-\d\d-\d\d)/gu,'d');f(/\[due:: ?(\d{4}-\d\d-\d\d)\]/g,'e');f(/\[completion:: ?(\d{4}-\d\d-\d\d)\]/g,'d');f(/\[(?:start|scheduled|created):: ?([\d-]{10})\]/g,'');
 t=t.replace(/ \(bis (\d{1,2})\.(\d{1,2})\.(\d{4})\)/,(_,a,b,c)=>{const v=`${c}-${p2(b)}-${p2(a)}`;if(okD(v))o.e=v;return' '});
 o.t=unmd(t.replace(/\*\*/g,'')).replace(/\s+/g,' ').trim().slice(0,200);return o};
function lies(text){
 const r=[],fremd=[],ids=memo('dt-ids',()=>{const m=new Map();for(const x of items())m.set(x.id.replace(/_/g,'-'),x.id);for(const x of items())m.set(x.id,x.id);return m});
 let ziel=(text.match(/^planer-id: "?([A-Za-z0-9_-]{1,80})"?\s*$/m)||[])[1]||'',in1=!text.includes(AN),st=[],letzt=null,zuletzt='';
 for(const l of text.split(/\r?\n/).slice(0,30000)){
  if(l.trim()===AN){in1=true;continue}if(l.trim()===EN){in1=false;continue}if(!in1||!l.trim())continue;
  const z=l.match(/^%% planer-id: ([A-Za-z0-9_-]{1,80}) %%$/);if(z){ziel=z[1];st=[];letzt=null;continue}
  const m=l.match(/^([ \t]*)[-*+] (?:\[(.)\] )?(.*)$/u),tiefe=m?[...m[1]].reduce((a,c)=>a+(c==='\t'?4:1),0):0;
  if(!m){const g=ziel&&it(ziel);if(g&&l.startsWith('Notiz: ')){const n=unmd(l.slice(7).replace(/<br>/g,'\u0001')).replace(/\u0001/g,'\n').trim();if(n!==g.n.replace(/\s*\n\s*/g,'\n').replace(/[ \t]+/g,' ').trim())r.push({id:ziel,art:'n',v:n})}
   else if(!(l===INFO||l===LEER||/^(---|#{1,3} |planer(-id)?: |```|not done$|path includes |due before |sort by )/.test(l)||/^Stand vom \d/.test(l)||g&&l===zielZeile(g)||/(Schritt(en)? erledigt|Noch keine Schritte)(, geparkt)?$/.test(l)))fremd.push(l);continue}
  while(st.length&&st[st.length-1].t>=tiefe)st.pop();
  const b=m[3].match(/\s\^([A-Za-z0-9-]{1,80})\s*$/),id=b&&ids.get(b[1]),x=id&&it(id),k=kern(b?m[3].slice(0,b.index):m[3]);
  if(x){st.push({t:tiefe,id});letzt=x;const blatt=!kids(x.id).length;
   if(blatt&&m[2]&&/x/i.test(m[2])&&x.st!=='fertig')r.push({id,art:'haken',v:k.d&&k.d<=today()?k.d:today()});
   if(k.t&&k.t!==x.t.replace(/\s+/g,' ').trim())r.push({id,art:'t',v:k.t});if((k.e||opt('obsidian.form')!=='text'&&blatt)&&k.e!==x.e&&(blatt||k.e))r.push({id,art:'e',v:k.e});continue}
  if(b)continue;
  if(!m[2]&&m[3].startsWith('Notiz: ')&&letzt){const n=unmd(m[3].slice(7).replace(/<br>/g,'\u0001')).replace(/\u0001/g,'\n').trim();if(n!==letzt.n.replace(/\s*\n\s*/g,'\n').replace(/[ \t]+/g,' ').trim())r.push({id:letzt.id,art:'n',v:n});continue}
  if(!m[2]){if(!/^\[\[[^\]]+\]\]: /.test(m[3]))fremd.push(l);continue}
  if(!k.t)continue;let p=st.length?it(st[st.length-1].id):it(ziel);while(p&&anc(p).length>1)p=par(p);if(!p){fremd.push(l);continue}
  if(!kids(p.id).some(y=>y.t.toLowerCase()===k.t.toLowerCase())&&!r.some(y=>y.art==='neu'&&y.p===p.id&&y.t===k.t))r.push({art:'neu',p:p.id,t:k.t,e:k.e,st:/x/i.test(m[2])?'fertig':m[2]==='/'?'laeuft':'offen',d:k.d})}
 return{r,fremd}}

/* Der zuletzt geschriebene Stand bleibt auf diesem Gerät. Damit ist klar, was seitdem in Obsidian geändert wurde und was hier.
   Auf fremden Geräten wird er nicht gemerkt. */
const idb=f=>new Promise((g,n)=>{const r=indexedDB.open('kairos2-ordner',1);r.onupgradeneeded=()=>r.result.createObjectStore('o');r.onerror=()=>n(r.error);r.onsuccess=()=>{const t=r.result.transaction('o','readwrite'),q=f(t.objectStore('o'));t.oncomplete=()=>{r.result.close();g(q.result)};t.onerror=()=>{r.result.close();n(t.error)}}});
const idVon=t=>(t.match(/^planer-id: "?([A-Za-z0-9_-]{1,80})"?\s*$/m)||[])[1]||'';
const merkStand=async l=>{if(!Store.cred||Store.cred.keep)try{await idb(s=>s.put(Object.fromEntries(l.map(n=>[n.id||n.name,ganz(n)])),'stand'))}catch(_){}};
const holStand=async()=>{try{return await idb(s=>s.get('stand'))||{}}catch(_){return{}}};
/* Unterschiede, die schon im zuletzt geschriebenen Stand stecken, kommen aus dem Planer und zählen nicht */
function unterschied(text,name,stand){const k=y=>[y.art,y.id||y.p,y.v??y.t].join('|'),i=idVon(text)||name,alt=Object.hasOwn(stand,i)?new Set(lies(stand[i]).r.map(k)):null,z=lies(text);return{fremd:z.fremd,r:z.r.filter(y=>!alt?.has(k(y))).map(y=>({...y,klar:!!alt}))}}
/* Vorschau: Was sicher in Obsidian geändert wurde, ist angekreuzt */
let ob=null;
const OT={haken:['Abgehakt',true],neu:['Neue Schritte',true],e:['Anderer Termin',false],t:['Anderer Titel',false],n:['Andere Notiz',false]};
function obVorschau(l,danach=null,fremd=0){
 const uniq=new Map();for(const z of l)uniq.set(z.art==='neu'?'neu'+z.p+z.t:z.art+z.id,z);ob={l:[...uniq.values()],danach,fremd};ob.sel=new Set(ob.l.map((z,i)=>OT[z.art][1]||z.klar?i:-1).filter(i=>i>=0));
 const o=ob;o.b=sheet({title:'Aus Obsidian übernehmen',wide:true,html:obHtml,onClose:()=>{if(ob===o)ob=null}})}
const obHtml=()=>h`<p class="mut mb">${ob.danach?'Prüfe, was du in Obsidian geändert hast. Danach schreibt der Planer die Notizen neu.':'Prüfe, was du in Obsidian geändert hast.'}</p>${Object.entries(OT).map(([a,[name]])=>{const l=ob.l.map((z,i)=>({z,i})).filter(y=>y.z.art===a);return l.length?h`<section class="dt-bl"><h3>${name} (${l.length})</h3>${!OT[a][1]&&l.some(y=>!y.z.klar)?h`<p class="mut">Hier weichen Planer und Obsidian ab. Kreuze an, wo Obsidian gelten soll.</p>`:''}${l.map(({z,i})=>{const x=it(z.id||z.p);return x?h`<label class="dt-z" style="${P.col(x)}"><span class="ck"><input type="checkbox" value="${i}" data-k="ob${i}" data-chg="dt.obsel"${ob.sel.has(i)?h` checked`:''}></span><span>${z.art==='neu'?z.t:x.t}<small>${z.art==='haken'?'erledigt am '+fD(z.v):z.art==='neu'?`unter „${x.t}“${z.e?', bis '+fD(z.e):''}${z.st==='fertig'?', schon erledigt':''}`:z.art==='e'?`Planer ${fD(x.e)||'kein Termin'}, Obsidian ${fD(z.v)||'kein Termin'}`:`Obsidian: ${z.v||'leer'}`}</small></span></label>`:''})}</section>`:''})}
 ${ob.fremd?h`<p class="mut mt">In den Abschnitten des Planers steht eigener Text (${mehrzahl(ob.fremd,'Zeile','Zeilen')}). Er wird unter den Abschnitt verschoben.</p>`:''}
 <div class="row mt"><button type="button" class="b pri" data-act="dt.obok">${ob.danach?'Übernehmen und schreiben':'Übernehmen'}${ob.l.length?` (${ob.sel.size})`:''}</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button></div>`;
chg('dt.obsel',e=>{e.checked?ob.sel.add(+e.value):ob.sel.delete(+e.value);ob.b.neu()});
act('dt.obok',async()=>{
 const o=ob,ops=new Map(),neu=[];let i=0;
 for(const j of o.sel){const z=o.l[j],x=it(z.id||z.p);if(!x)continue;if(z.art==='neu'){neu.push(P.neu({p:z.p,t:z.t,e:z.e,st:z.st,d:z.st==='fertig'?z.d||today():''},i++));continue}
  const v=ops.get(x.id)||{...x};if(z.art==='haken'){v.st='fertig';v.d=z.v}else v[z.art]=z.v;ops.set(x.id,v)}
 const n=ops.size+neu.length;if(n)save([...ops,...neu],`${mehrzahl(n,'Änderung','Änderungen')} aus Obsidian übernommen`);o.b.close();if(o.danach)await o.danach();else if(!n)toast('Nichts übernommen.')});
act('dt.oblies',()=>{const i=document.createElement('input');i.type='file';i.multiple=true;i.accept='.md,text/markdown,text/plain';i.onchange=async()=>{
 const l=[],stand=await holStand();let zu=0;for(const f of[...i.files].slice(0,300)){if(f.size>3e6){zu++;continue}l.push(...unterschied(await f.text(),f.name,stand).r)}
 if(zu)toast('Dateien über 3 MB wurden ausgelassen.');if(l.length)obVorschau(l);else if(!zu)toast('Nichts Neues in diesen Notizen.')};i.click()});

/* Zip ohne Verdichtung, für mehrere Dateien auf einmal */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return b=>{let c=0xFFFFFFFF;for(const x of b)c=t[(c^x)&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}})();
function zip(l){
 const E=new TextEncoder(),teile=[],ende=[],j=new Date(),dt=((j.getFullYear()-1980)<<9)|((j.getMonth()+1)<<5)|j.getDate(),tm=(j.getHours()<<11)|(j.getMinutes()<<5)|(j.getSeconds()>>1);let pos=0;
 const kopf=(sig,v)=>{const b=new Uint8Array(v.reduce((a,z)=>a+z[1],0)+4),d=new DataView(b.buffer);d.setUint32(0,sig,true);let p=4;for(const[w,n]of v){n===2?d.setUint16(p,w,true):d.setUint32(p,w,true);p+=n}return b};
 for(const[name,text]of l){const n=E.encode(name),d=E.encode(text),c=CRC(d),g=[[20,2],[0x0800,2],[0,2],[tm,2],[dt,2],[c,4],[d.length,4],[d.length,4],[n.length,2],[0,2]];
  const a=kopf(0x04034b50,g);teile.push(a,n,d);ende.push(kopf(0x02014b50,[[20,2],...g,[0,2],[0,2],[0,2],[0,4],[pos,4]]),n);pos+=a.length+n.length+d.length}
 const gr=ende.reduce((a,b)=>a+b.length,0);return new Blob([...teile,...ende,kopf(0x06054b50,[[0,2],[0,2],[l.length,2],[l.length,2],[gr,4],[pos,4],[0,2]])],{type:'application/zip'})}
act('dt.obdl',()=>{const l=notizen();merkStand(l);l.length===1?P.dl('Planer.md',ganz(l[0])):P.dl('chronos-kairos-obsidian.zip',zip(l.map(n=>['Planer/'+n.name,ganz(n)])));toast(l.length===1?'Notiz geladen':`${l.length} Notizen geladen`)});
act('dt.obtext',()=>navigator.clipboard.writeText(ganz(notizen(true)[0])).then(()=>toast('Kopiert. In Obsidian in eine leere Notiz einfügen.'),()=>toast('Kopieren wurde vom Browser abgelehnt.')));

/* Ordner im Vault: nur Chrome und Edge am Rechner. Der Zugriff liegt auf diesem Gerät und braucht je Sitzung dein Ja. */
const ORD='showDirectoryPicker'in window;
let ordner=null;const ordnerDa=async()=>{if(!ORD||ordner)return;try{ordner=await idb(o=>o.get('vault'))||null;if(ordner)later()}catch(_){}};
P.hook('start','obsidian',ordnerDa);P.hook('fn','obsidian',ordnerDa);
act('dt.obordner',async()=>{let o;try{o=await window.showDirectoryPicker({id:'planer-vault',mode:'readwrite'})}catch(e){if(e.name!=='AbortError')toast('Der Browser hat den Zugriff abgelehnt.');return}ordner=o;try{await idb(s=>s.put(o,'vault'))}catch(_){}later();toast(`Ordner „${o.name}“ verbunden`)});
act('dt.obweg',async()=>{ordner=null;try{await idb(s=>s.delete('vault'))}catch(_){}later();toast('Ordner getrennt. Die Notizen bleiben dort.')});
async function vault(){
 if(await ordner.queryPermission?.({mode:'readwrite'})!=='granted'&&ordner.requestPermission&&await ordner.requestPermission({mode:'readwrite'})!=='granted')throw Error('Ohne Freigabe kann der Planer den Ordner nicht lesen.');
 const o=ordner.name==='Planer'?ordner:await ordner.getDirectoryHandle('Planer',{create:true}),l=[];for await(const[n,f]of o.entries())if(f.kind==='file'&&/\.md$/i.test(n)&&l.length<500){const d=await f.getFile();if(d.size<3e6)l.push({n,f,text:await d.text()})}
 return{o,l}}
const teilen=t=>{const a=t.indexOf(AN),e=t.indexOf(EN,a);return a<0||e<0?null:{vor:t.slice(0,a),in:t.slice(a+AN.length,e),nach:t.slice(e+EN.length)}};
async function schreib(){
 const{o,l}=await vault(),not=notizen(),benutzt=new Set();let n=0,raus=0;
 const setz=async(f,t)=>{const w=await f.createWritable();await w.write(t);await w.close();n++};
 for(const z of not){
  /* Dieselbe Notiz auch nach Umbenennen in Obsidian: über planer-id, sonst über den Namen, wenn sie vom Planer stammt */
  const d=l.find(y=>!benutzt.has(y)&&z.id&&idVon(y.text)===z.id)||l.find(y=>!benutzt.has(y)&&y.n.toLowerCase()===z.name.toLowerCase());
  if(!d){await setz(await o.getFileHandle(z.name,{create:true}),ganz(z));continue}
  benutzt.add(d);const a=teilen(d.text),fremd=a?lies(d.text).fremd:[],neuT=a?a.vor+[AN,INFO,'',...z.teil,EN].join('\n')+(fremd.length?'\n\n## Aus dem Planer-Abschnitt\n\n'+fremd.join('\n')+'\n':'')+a.nach:d.text.replace(/\s*$/,'')+'\n\n'+[AN,INFO,'',...z.teil,EN,''].join('\n');
  if(neuT!==d.text)await setz(d.f,neuT)}
 /* Notizen zu Zielen, die es nicht mehr gibt oder die nicht mitkommen: Aufgaben herausnehmen, Datei und eigener Text bleiben */
 for(const d of l)if(!benutzt.has(d)&&/^planer: "?ziel"?\s*$/m.test(d.text)){const a=teilen(d.text);if(!a)continue;const t=a.vor+[AN,INFO,'',LEER,EN].join('\n')+a.nach;if(t!==d.text){await setz(d.f,t);raus++}}
 await merkStand(not);S.dtOb=new Date().toISOString();keep();later();toast(n?`${mehrzahl(n,'Notiz','Notizen')} geschrieben${raus?`, ${raus} davon geleert`:''}`:'Alle Notizen sind aktuell')}
const obFehler=e=>{console.warn('Obsidian:',e);toast(e.name==='NotFoundError'?'Der Ordner wurde nicht gefunden. Verbinde ihn neu.':e.message||'Das Schreiben hat nicht geklappt.')};
act('dt.obsync',async b=>{b.disabled=true;try{const{l}=await vault(),stand=await holStand(),r=[];let fremd=0;for(const d of l){if(!teilen(d.text))continue;const z=unterschied(d.text,d.n,stand);r.push(...z.r);fremd+=z.fremd.length}if(r.length||fremd)obVorschau(r,()=>schreib().catch(obFehler),fremd);else await schreib()}catch(e){obFehler(e)}b.disabled=false});

/* ==================== Kalender ==================== */
const uhrMin=t=>+t.slice(0,2)*60+ +t.slice(3,5),lokal=(d,m)=>{const t=addD(d,Math.floor(m/1440)),u=((m%1440)+1440)%1440;return t.replace(/-/g,'')+'T'+p2(Math.floor(u/60))+p2(u%60)+'00'};
const alarm=(text,trig)=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+P.ics.E(text),'TRIGGER:'+trig,'END:VALARM'];
P.hook('ics','kalenderdatei',x=>{const v=x.al||opt('kalenderdatei.vorher');if(v==='keine')return[];const m=uhrMin(opt('kalenderdatei.uhr'))-(+v)*1440;return alarm(x.t,(m<0?'-':'')+'PT'+Math.abs(m)+'M')});
P.hook('ics-ende','kalenderdatei',st=>{
 const r=[],T=today(),E=P.ics.E;
 for(const x of P.open())if(x.pd&&x.pd>=T&&x.pt){const m=uhrMin(x.pt),d=clamp(Math.round((x.h||1)*60),15,480);r.push('BEGIN:VEVENT','UID:'+x.id+'-plan@planer','DTSTAMP:'+st,'DTSTART:'+lokal(x.pd,m),'DTEND:'+lokal(x.pd,m+d),'SUMMARY:'+E('Geplant: '+x.t),'DESCRIPTION:'+E(root(x).t),'END:VEVENT')}
 if(opt('kalenderdatei.ziele')&&on('messziele')){const m=uhrMin(opt('kalenderdatei.zeit'));for(const z of P.mod.messen.liste()){if(z.per!=='d'||z.st==='aus'||z.e&&z.e<T||z.ri==='max')continue;const tage=z.wd?[...String(z.wd)].map(i=>+i-1):[0,1,2,3,4,5,6];let s=z.s&&z.s>T?z.s:T;
  if(z.iv>1){while(z.s&&diffD(z.s,s)%z.iv)s=addD(s,1)}else{let i=0;while(!tage.includes(wtag(s))&&i++<7)s=addD(s,1)}
  r.push('BEGIN:VEVENT','UID:'+z.id+'-ziel@planer','DTSTAMP:'+st,'DTSTART:'+lokal(s,m),'DTEND:'+lokal(s,m+(z.ty==='min'?clamp(z.so,5,240):15)),'RRULE:'+(z.iv>1?'FREQ=DAILY;INTERVAL='+Math.round(z.iv):'FREQ=WEEKLY;BYDAY='+tage.map(i=>['MO','TU','WE','TH','FR','SA','SU'][i]).join(','))+(okD(z.e)?';UNTIL='+z.e.replace(/-/g,'')+'T235959':''),'SUMMARY:'+E(z.t),...alarm(z.t,'PT0M'),'END:VEVENT')}}
 return r});
act('dt.ics',()=>{P.export.ics();toast('Kalenderdatei geladen')});

/* ==================== Erinnerungen ==================== */
const darf=()=>'Notification'in window&&Notification.permission==='granted';
act('dt.erlaub',async()=>{
 if(!('Notification'in window))return toast('Dieser Browser kann keine Mitteilungen zeigen. Auf dem iPhone geht es, wenn du den Planer zum Home-Bildschirm hinzufügst.');
 const a=Notification.permission==='default'?await Notification.requestPermission():Notification.permission;later();if(a==='granted')melde('Mitteilungen sind an','So sehen deine Erinnerungen aus.','probe');else toast(Programm.art==='android'?'Mitteilungen sind noch aus. Du kannst sie in den Einstellungen der App erlauben.':'Mitteilungen sind im Browser gesperrt. Du kannst sie in den Einstellungen dieser Seite erlauben.')});
async function melde(titel,text,tag){
 if(!darf())return false;const o={body:text,tag:'planer-'+tag,icon:'icons/192.png',badge:'icons/mono-512.png',lang:'de'};
 try{const r=await navigator.serviceWorker?.getRegistration();if(r){await r.showNotification(titel,o);return true}}catch(_){}
 try{const n=new Notification(titel,o);n.onclick=()=>{window.focus();Programm.zeigen();n.close()};return true}catch(_){return false}}
const offenHeute=()=>{const T=today();return P.open().filter(x=>x.e===T||x.pd===T)};
const zieleOffen=()=>P.s.messListe('d',today()).filter(z=>!z.auto&&!z.limit&&!z.ok);
const nenn=(l,f)=>opt('erinnerung.titel')&&l.length?': '+l.slice(0,3).map(f).join(', ')+(l.length>3?` und ${l.length-3} mehr`:''):'';
/* Eine eigene Erinnerung ist heute dran, oder war es, seit der Planer zuletzt offen war (höchstens drei Tage) */
const faelligeEr=()=>{const T=today();return P.open().filter(x=>{if(!x.al||!x.e||x.e<T)return false;const d=addD(x.e,-x.al);return d<=T&&d>=addD(T,-3)&&S.dtEr?.al?.[x.id]!==x.e})};
function erinnern(){
 if(!on('erinnerung')||!P.loaded)return;const T=today(),j=new Date(),m=j.getHours()*60+j.getMinutes(),w=opt('erinnerung.wann'),f=uhrMin(opt('erinnerung.frueh')),a=uhrMin(opt('erinnerung.abend'));
 if(opt('erinnerung.zahl')&&navigator.setAppBadge){const n=offenHeute().length+zieleOffen().length;n?navigator.setAppBadge(n).catch(()=>{}):navigator.clearAppBadge?.().catch(()=>{})}
 if(!darf())return;let s={f:'',a:'',al:{},pt:{}};try{s={...s,...JSON.parse((sessionStorage.getItem('kairos2-ui')||localStorage.getItem('kairos2-ui')||'{}')).dtEr}}catch(_){}S.dtEr=s;let neu=false;
 if((w==='beide'||w==='frueh')&&s.f!==T&&m>=f&&m<f+300){s.f=T;neu=true;const l=offenHeute(),u=P.open().filter(P.late),z=zieleOffen();if(l.length||u.length||z.length)melde('Dein Tag',[l.length?`${mehrzahl(l.length,'Schritt','Schritte')} für heute${nenn(l,x=>x.t)}`:'',z.length?`${mehrzahl(z.length,'Tagesziel','Tagesziele')}${nenn(z,x=>x.t)}`:'',u.length?`${u.length} überfällig`:''].filter(Boolean).join('\n'),'frueh')}
 if((w==='beide'||w==='abend')&&s.a!==T&&m>=a){s.a=T;neu=true;const l=offenHeute(),z=zieleOffen();if(l.length||z.length)melde('Heute noch offen',[z.length?`${mehrzahl(z.length,'Tagesziel','Tagesziele')}${nenn(z,x=>x.t)}`:'',l.length?`${mehrzahl(l.length,'Schritt','Schritte')}${nenn(l,x=>x.t)}`:''].filter(Boolean).join('\n'),'abend')}
 if(m>=f){const l=faelligeEr();if(l.length){for(const x of l)s.al[x.id]=x.e;neu=true;melde('Termin rückt näher',opt('erinnerung.titel')?l.slice(0,4).map(x=>`${x.t}, ${x.e===T?'heute':'am '+fDk(x.e)}`).join('\n')+(l.length>4?`\nund ${l.length-4} mehr`:''):`${mehrzahl(l.length,'Schritt','Schritte')} mit Erinnerung`,'termin')}}
 const v=opt('erinnerung.vor');for(const x of P.open())if(x.pd===T&&x.pt){const t=uhrMin(x.pt)-v;if(m>=t&&m<=uhrMin(x.pt)+5&&s.pt[x.id]!==T+x.pt){s.pt[x.id]=T+x.pt;neu=true;melde(opt('erinnerung.titel')?x.t:'Eingeplanter Schritt','Eingeplant um '+x.pt+' Uhr','plan-'+x.id)}}
 for(const k in s.al)if(s.al[k]<T)delete s.al[k];for(const k in s.pt)if(!s.pt[k].startsWith(T))delete s.pt[k];if(neu)keep()}
setInterval(()=>P.loaded&&erinnern(),30000);P.hook('draw','erinnerung',()=>setTimeout(erinnern,0));P.hook('fn','',()=>{if(!on('erinnerung'))navigator.clearAppBadge?.().catch(()=>{})});

/* ==================== Bericht ==================== */
const br={per:'m',d:'',teile:null},BT={zahlen:'Überblick',ziele:'Fortschritt der Ziele',erledigt:'Erledigt',naechste:'Als Nächstes',messen:'Messziele',notizen:'Notizen der Ziele'};
const brTitel=z=>br.per==='w'?`Woche ${+P.kw(z.von).slice(6)}, ${fDk(z.von)} bis ${fD(z.bis)}`:br.per==='m'?P.fMon(z.von):br.per==='j'?z.von.slice(0,4):`${z.von.slice(0,4)} bis ${z.bis.slice(0,4)}`;
const brZr=()=>br.per==='g'?(([von,bis])=>({von,bis,tage:P.diffD(von,bis)+1}))(P.spanne()):zr(br.per,br.d);
function bericht(){
 const z=brZr(),T=today(),drin=v=>v&&v>=z.von&&v<=z.bis,ste=P.steps(),fert=ste.filter(x=>x.st==='fertig'&&drin(x.d)).sort((a,b)=>a.d.localeCompare(b.d)),offen=ste.filter(x=>x.st!=='fertig'&&drin(x.e)).sort((a,b)=>a.e.localeCompare(b.e)),nx=br.per==='g'||z.bis<T?P.open().filter(x=>x.e).sort((a,b)=>a.e.localeCompare(b.e)).slice(0,25):offen,min=P.s.minuten(null,z.von,z.bis),an=k=>br.teile[k],H=sum(fert,x=>x.h),C=sum(fert,x=>x.c);
 const mz=on('messziele')?P.mod.messen.liste().filter(m=>m.st!=='aus').map(m=>{const l=m.per==='g'?null:P.mod.messen.reihe(m).filter(p=>p.ok!==null&&p.von>=z.von&&p.von<=z.bis);return m.per==='g'?{m,g:P.mod.messen.stand(m,z.bis<T?z.bis:T)}:{m,n:l.length,ok:sum(l,p=>p.ok)}}).filter(y=>y.g?!y.g.frei:y.n):[];
 return h`<h1>ChronOS Kairos</h1><p class="dt-un">${brTitel(z)}, Stand vom ${fD(T)}</p>
 ${an('zahlen')?h`<div class="kzn">${P.stat({name:'Erledigt',wert:fN(fert.length),zusatz:fert.length===1?'Schritt':'Schritte'})}${P.stat({name:'Noch offen im Zeitraum',wert:fN(offen.length),zusatz:`${offen.filter(P.late).length} überfällig`})}${H?P.stat({name:'Geschätzte Stunden',wert:fN(H),zusatz:'der erledigten Schritte'}):''}${min?P.stat({name:'Erfasste Zeit',wert:fMin(min)}):''}${C?P.stat({name:'Kosten',wert:P.fE(C),zusatz:'der erledigten Schritte'}):''}${P.stat({name:'Ganzer Plan',wert:fP(ste.length?ste.filter(x=>x.st==='fertig').length/ste.length*100:0),zusatz:`${ste.filter(x=>x.st==='fertig').length} von ${ste.length} Schritten`})}</div>`:''}
 ${an('ziele')?h`<h2>Fortschritt der Ziele</h2>${Object.keys(AREA).map(a=>{const l=kids('').filter(g=>area(g)===a&&!P.parked(g));return l.length?h`<h3>${AREA[a]}</h3><table class="dt-tb dt-tz"><tbody>${l.map(g=>{const p=P.prog(g);return h`<tr><td>${g.t}${an('notizen')&&g.n?h`<small>${g.n}</small>`:''}</td><td class="dt-bk"><span class="dt-ba" style="${P.col(g)}"><i style="width:${Math.round(p.pc)}%"></i></span></td><td class="dt-za">${p.n?`${p.d}/${p.n}`:'offen'}</td><td class="dt-za">${fD(g.e)}</td></tr>`})}</tbody></table>`:''})}`:''}
 ${an('messen')&&mz.length?h`<h2>Messziele</h2><table class="dt-tb"><tbody>${mz.map(y=>h`<tr><td>${y.m.t}</td><td>${y.g?`${fN(y.g.ist)} von ${fN(y.g.so)}${y.m.un?' '+y.m.un:''}`:`${y.ok} von ${mehrzahl(y.n,{d:'Tag',w:'Woche',m:'Monat'}[y.m.per],{d:'Tagen',w:'Wochen',m:'Monaten'}[y.m.per])} geschafft`}</td><td class="dt-za">${fP(y.g?y.g.pc:y.ok/y.n*100)}</td></tr>`)}</tbody></table>`:''}
 ${an('erledigt')?h`<h2>Erledigt</h2>${fert.length?h`<table class="dt-tb"><tbody>${fert.map(x=>h`<tr><td class="dt-za">${fD(x.d)}</td><td>${x.t}<small>${pfad(x)}</small></td></tr>`)}</tbody></table>`:h`<p>In diesem Zeitraum ist nichts als erledigt eingetragen.</p>`}`:''}
 ${an('naechste')?h`<h2>${br.per==='g'||z.bis<T?'Als Nächstes':'Offen in diesem Zeitraum'}</h2>${nx.length?h`<table class="dt-tb"><tbody>${nx.map(x=>h`<tr><td class="dt-kr"></td><td class="dt-za">${fD(x.e)}</td><td>${x.t}<small>${pfad(x)}</small></td><td class="dt-za">${x.h?fN(x.h)+' h':''}</td></tr>`)}</tbody></table>`:h`<p>Nichts offen.</p>`}`:''}`}
const brBlatt=()=>h`<div class="row mb">${P.seg('dt.brper',{w:'Woche',m:'Monat',j:'Jahr',g:'Alles'},br.per,'Zeitraum')}${br.per==='g'?'':h`<div class="row dt-nav"><button type="button" class="b klein" data-act="dt.brum" data-w="-1">Zurück</button><b>${brTitel(brZr())}</b><button type="button" class="b klein" data-act="dt.brum" data-w="1">Vor</button></div>`}</div>
 <div class="dt-wa mb">${Object.entries(BT).map(([k,t])=>h`<label class="chk"><input type="checkbox" value="${k}" data-k="br${k}" data-chg="dt.brteil"${br.teile[k]?h` checked`:''}>${t}</label>`)}</div>
 <div class="row mb"><button type="button" class="b pri" data-act="dt.brdruck">Drucken oder als PDF sichern</button></div><div class="dt-seite">${bericht()}</div>`;
let brB=null;act('dt.bericht',()=>{br.d=today();br.teile=S.dtBr||{zahlen:1,ziele:1,erledigt:1,naechste:1,messen:1,notizen:0};const b=brB=sheet({title:'Bericht',wide:true,html:brBlatt,onClose:()=>{if(brB===b)brB=null}})});
act('dt.brper',b=>{br.per=b.dataset.w;brB.neu()});act('dt.brum',b=>{const n=+b.dataset.w;br.d=br.per==='w'?addD(br.d,7*n):P.addM(br.d.slice(0,8)+'01',br.per==='j'?12*n:n);brB.neu()});
chg('dt.brteil',e=>{br.teile={...br.teile,[e.value]:+e.checked};S.dtBr=br.teile;keep();brB.neu()});
act('dt.brdruck',()=>{let d=$('#dt-druck');if(!d){d=document.createElement('div');d.id='dt-druck';document.body.append(d)}P.set(d,bericht());brB?.close();document.documentElement.classList.add('dt-druckt');const alt=document.title;document.title='ChronOS Kairos, '+brTitel(brZr());
 addEventListener('afterprint',()=>{document.documentElement.classList.remove('dt-druckt');document.title=alt;d.remove()},{once:true});setTimeout(()=>print(),60)});

/* ==================== Messwerte und Zeiten als Tabelle ==================== */
function messTab(){
 const r=[['Art','Datum','Name','Gehört zu','Bereich','Wert','Einheit','Notiz']],z=v=>typeof v==='number'?String(v).replace('.',','):v;
 const M=Object.fromEntries(recs('m/').map(m=>[m.id,m]));
 const l=recs('l/').flatMap(e=>{const[i,mo]=e.id.split('/'),m=Object.hasOwn(M,i)?M[i]:null;return Object.keys(e).filter(k=>/^\d\d$/.test(k)).map(k=>['Messwert',mo+'-'+k,m?.t||'Gelöschtes Messziel',m?.g&&it(m.g)?it(m.g).t:'',AREA[m?.g&&it(m.g)?area(it(m.g)):m?.b]||'',e[k]==='s'?'ausgelassen':z(e[k]),m?.ty==='ja'?'erledigt':m?.ty==='min'?'Minuten':m?.un||'',e['n'+k]||''])});
 const t=recs('t/').flatMap(e=>{const[i,mo]=e.id.split('/'),x=it(i);return Object.keys(e).filter(k=>/^\d\d$/.test(k)&&+e[k]).map(k=>['Zeit',mo+'-'+k,x?.t||'Gelöschter Eintrag',x&&x.p?root(x).t:'',x?AREA[area(x)]:'',z(Math.round(+e[k])),'Minuten',''])});
 return[...r,...[...l,...t].sort((a,b)=>a[1].localeCompare(b[1])||a[0].localeCompare(b[0])).map(y=>[y[0],fD(y[1]),...y.slice(2)])]}
act('dt.messcsv',()=>{const r=messTab();if(r.length<2)return toast('Noch keine Messwerte oder Zeiten eingetragen.');P.dl('chronos-kairos-messwerte.csv','\uFEFF'+r.map(z=>z.map(c=>P.csv.quote(c,';')).join(';')).join('\r\n'));toast(`${r.length-1} Zeilen geladen`)});

/* ==================== Fortschrittsbild ==================== */
const bi={gr:'hoch',titel:false},GRS={hoch:['Hochformat',1080,1350],handy:['Handy-Hintergrund',1080,1920],quer:['Querformat',1600,900]};
async function male(c){
 const[,W,H]=GRS[bi.gr],g=c.getContext('2d'),cs=getComputedStyle(document.documentElement),v=n=>cs.getPropertyValue('--'+n).trim(),nacht=document.documentElement.dataset.look==='nacht';c.width=W;c.height=H;
 const fd=nacht?'"Big Shoulders Display"':'"Chakra Petch"',ft=nacht?'"Martian Mono"':'"IBM Plex Sans"',fg=nacht?900:700;try{await Promise.all([document.fonts.load(`${fg} 60px ${fd}`),document.fonts.load(`400 30px ${ft}`)])}catch(_){}
 const quer=bi.gr==='quer',R=quer?70:80,ste=P.steps(),d=ste.filter(x=>x.st==='fertig').length,pc=ste.length?d/ste.length*100:0;
 g.fillStyle=v('ground');g.fillRect(0,0,W,H);
 /* Kulisse aus den Daten des Tages: gleichbleibend, ohne Zufall bei jedem Öffnen */
 let z=[...today()].reduce((a,x)=>(a*31+x.charCodeAt(0))>>>0,7);const zu=()=>(z=(z*1664525+1013904223)>>>0)/4294967296;
 if(nacht){g.font=`400 22px ${ft}`;for(let x=0;x<W;x+=30){const o=zu()*H,n=6+zu()*16;for(let i=0;i<n;i++){g.globalAlpha=.05+.13*i/n;g.fillStyle=v('act');g.fillText(String.fromCharCode(0x30A0+Math.floor(zu()*90)),x,(o+i*28)%H)}}}
 else{for(let x=0;x<W;){const b=50+zu()*90,hh=H*(.08+zu()*.2);g.globalAlpha=1;g.fillStyle='#0a1222';g.fillRect(x,H-hh,b,hh);for(let a=x+10;a<x+b-10;a+=16)for(let y=H-hh+14;y<H-10;y+=22)if(zu()<.2){g.globalAlpha=.55;g.fillStyle=zu()<.75?v('leben'):v('sicht');g.fillRect(a,y,5,8)}x+=b+4}g.globalAlpha=.25;g.strokeStyle=v('act');g.lineWidth=1;for(let i=0;i<90;i++){const x=zu()*W,y=zu()*H,l=20+zu()*40;g.beginPath();g.moveTo(x,y);g.lineTo(x-l*.2,y+l);g.stroke()}}
 g.globalAlpha=1;const text=(t,x,y,s,f,farbe,a='left',w=400)=>{g.font=`${w} ${s}px ${f}`;g.fillStyle=farbe;g.textAlign=a;g.fillText(t,x,y)};
 const oben=bi.gr==='handy'?430:quer?130:150;g.shadowColor=v('act');g.shadowBlur=26;text('ChronOS Kairos',R,oben,quer?72:88,fd,v('ink'),'left',fg);g.shadowBlur=0;text(`Stand vom ${fD(today())}`,R,oben+50,28,ft,v('mut'));
 /* Ring */
 const rx=quer?R+190:W/2,ry=quer?oben+330:oben+270,ra=quer?170:165;g.lineWidth=26;g.strokeStyle=v('soft2');g.beginPath();g.arc(rx,ry,ra,0,7);g.stroke();g.strokeStyle=v('act');g.shadowColor=v('act');g.shadowBlur=24;if(pc>0){g.beginPath();g.arc(rx,ry,ra,-Math.PI/2,-Math.PI/2+Math.PI*2*pc/100);g.stroke()}g.shadowBlur=0;
 text(Math.round(pc)+' %',rx,ry+22,84,fd,v('ink'),'center',fg);text(`${d} von ${ste.length} Schritten`,rx,ry+62,24,ft,v('mut'),'center');
 /* Bereiche oder Ziele als LED-Balken */
 const l=bi.titel?kids('').filter(x=>!P.parked(x)&&P.prog(x).n).sort((a,b)=>P.prog(b).pc-P.prog(a).pc).slice(0,quer?8:bi.gr==='handy'?9:7).map(x=>({t:x.t,a:area(x),n:P.prog(x).n,d:P.prog(x).d,pc:P.prog(x).pc})):Object.keys(AREA).map(a=>{const y=ste.filter(x=>area(x)===a),k=y.filter(x=>x.st==='fertig').length;return{t:AREA[a],a,n:y.length,d:k,pc:y.length?k/y.length*100:0}}).filter(y=>y.n);
 const x0=quer?R+470:R,x1=W-R,y0=quer?oben+150:ry+ra+90,dy=Math.min(quer?92:100,(H-y0-(quer?60:bi.gr==='handy'?330:90))/Math.max(1,l.length));
 l.forEach((e,i)=>{const y=y0+i*dy;let t=e.t;g.font=`400 28px ${ft}`;while(t.length>4&&g.measureText(t).width>x1-x0-120)t=t.slice(0,-2).trimEnd()+'…'.replace(/^/,'');text(t,x0,y,28,ft,v('ink'));text(`${e.d}/${e.n}`,x1,y,26,ft,v('mut'),'right');
  const n=quer?48:44,b=(x1-x0+4)/n;for(let k=0;k<n;k++){const an=k<Math.round(e.pc/100*n);g.globalAlpha=an?1:.16;g.fillStyle=v(an?e.a:'mut');g.fillRect(x0+k*b,y+14,b-4,14)}g.globalAlpha=1});
 return c}
const biHtml=()=>h`<div class="row mb">${P.seg('dt.bigr',Object.fromEntries(Object.entries(GRS).map(([k,z])=>[k,z[0]])),bi.gr,'Format')}</div><label class="chk mb"><input type="checkbox" data-chg="dt.biti"${bi.titel?h` checked`:''}>Namen deiner Ziele zeigen (sonst nur die Bereiche)</label><canvas id="dt-bild" class="dt-bild" role="img" aria-label="Fortschritt als Bild"></canvas><div class="row mt"><button type="button" class="b pri" data-act="dt.bidl">Bild laden</button><button type="button" class="b" data-act="dt.biteil">Teilen</button></div>`;
let biB=null;const biNeu=()=>{biB.set(biHtml());male($('#dt-bild',biB.el))};act('dt.bild',()=>{biB=sheet({title:'Fortschrittsbild',html:biHtml()});male($('#dt-bild',biB.el))});
act('dt.bigr',b=>{bi.gr=b.dataset.w;biNeu()});chg('dt.biti',e=>{bi.titel=e.checked;biNeu()});
const biBlob=()=>new Promise(g=>$('#dt-bild').toBlob(g,'image/png'));
act('dt.bidl',async()=>{P.dl('chronos-kairos-fortschritt.png',await biBlob());toast('Bild geladen')});
act('dt.biteil',async()=>{const f=new File([await biBlob()],'chronos-kairos-fortschritt.png',{type:'image/png'});try{if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});else{await navigator.clipboard.write([new ClipboardItem({'image/png':f})]);toast('Bild kopiert')}}catch(e){if(e.name!=='AbortError')toast('Teilen geht hier nicht. Lade das Bild stattdessen.')}});

/* ==================== Datencheck ==================== */
function pruefe(){return memo('dt-ck',()=>{
 const r=[],l=items(),neu=(id,schwer,titel,text,x,fix,name)=>r.push({id,schwer,titel,text,x,fix,name}),ops=(a,f)=>a.map(x=>[x.id,{...x,...f(x)}]);
 const waise=l.filter(x=>x.p&&!it(x.p));if(waise.length)neu('waise',2,mehrzahl(waise.length,'Eintrag hängt','Einträge hängen')+' an einem gelöschten Ziel','Sie erscheinen als eigene Ziele.',waise,()=>ops(waise,x=>({p:'',b:x.b||'leben'})),'Als eigene Ziele behalten');
 /* Kreise trennt schon der Kern beim Laden auf. Hier wird das nur festgeschrieben. */
 const kreis=l.filter(x=>!x.p&&Store.data.items[x.id]?.p);if(kreis.length)neu('kreis',2,mehrzahl(kreis.length,'Eintrag gehörte','Einträge gehörten')+' im Kreis zu sich selbst','Der Planer zeigt sie als eigene Ziele, damit nichts verschwindet.',kreis,()=>ops(kreis,x=>({p:'',b:x.b||'leben'})),'Als eigene Ziele behalten');
 const tief=l.filter(x=>anc(x).length>2);if(tief.length)neu('tief',1,mehrzahl(tief.length,'Eintrag liegt','Einträge liegen')+' tiefer als drei Ebenen','Der Planer zeigt Ziel, Etappe und Schritt.',tief,()=>ops(tief,x=>({p:anc(x).at(-2).id})),'Eine Ebene hochholen');
 const dreh=l.filter(x=>x.s&&x.e&&x.s>x.e);if(dreh.length)neu('dreh',2,'Beginn nach dem Ende',mehrzahl(dreh.length,'Eintrag','Einträge')+' mit vertauschten Terminen.',dreh,()=>ops(dreh,x=>({s:x.e,e:x.s,e0:x.e0})),'Beginn und Ende tauschen');
 const spaet=l.filter(x=>kids(x.id).length&&x.e&&!P.parked(x)&&!P.done(x)).map(x=>({x,e:kids(x.id).filter(k=>!P.parked(k)).map(k=>k.e).filter(Boolean).sort().pop()||''})).filter(z=>z.e>z.x.e);if(spaet.length)neu('spaet',1,'Schritte enden nach ihrem Ziel',mehrzahl(spaet.length,'Ziel oder Etappe endet','Ziele und Etappen enden')+' vor den eigenen Schritten.',spaet.map(z=>z.x),()=>spaet.map(z=>[z.x.id,{...z.x,e:z.e}]),'Ende anpassen');
 const halb=l.filter(x=>x.st==='fertig'&&kids(x.id).length&&P.prog(x).n>P.prog(x).d);if(halb.length)neu('halb',1,'Als fertig markiert, aber noch Schritte offen',mehrzahl(halb.length,'Eintrag','Einträge')+'.',halb,()=>ops(halb,()=>({st:'laeuft',d:''})),'Wieder auf „Läuft“ setzen');
 const map=new Map();for(const x of l){const k=x.p+'|'+x.t.trim().toLowerCase();map.set(k,[...(map.get(k)||[]),x])}const dop=[...map.values()].filter(z=>z.length>1).flat();if(dop.length)neu('doppelt',1,'Gleicher Titel im selben Ziel',mehrzahl(dop.length,'Eintrag','Einträge')+'. Prüfe, ob einer davon weg kann.',dop);
 const rest=recs('').filter(z=>{const[a,b]=z.key.split('/');return a==='t'||a==='z'?!it(b):a==='l'?!rec('m/'+b):a==='m'?false:a==='re'?z.g&&!it(z.g):false});if(rest.length)neu('rest',0,'Reste gelöschter Einträge',mehrzahl(rest.length,'Datensatz gehört','Datensätze gehören')+' zu etwas, das es nicht mehr gibt.',null,()=>rest.map(z=>[z.key,null]),'Entfernen');
 return r.sort((a,b)=>b.schwer-a.schwer)})}
const groesse=()=>{const n=new TextEncoder().encode(Store.pack()).length;return{n,pc:n*2/5e6*100}};
let ckB=null;act('dt.check',()=>{const b=ckB=sheet({title:'Datencheck',wide:true,html:ckHtml,onClose:()=>{if(ckB===b)ckB=null}})});
const ckHtml=()=>{const r=pruefe(),g=groesse(),jahre=recs('l/').length+recs('t/').length;return h`${r.length?r.map(z=>h`<section class="dt-bl"><div class="row zw"><div><h3>${z.titel}</h3><p class="mut">${z.text}</p></div>${z.fix?h`<button type="button" class="b klein" data-act="dt.fix" data-w="${z.id}"${P.dis()}>${z.name}</button>`:''}</div>${z.x?h`<div class="dt-li2">${z.x.slice(0,12).map(x=>P.row(x,{wo:true}))}${z.x.length>12?h`<p class="mut">Und ${z.x.length-12} weitere.</p>`:''}</div>`:''}</section>`):h`<p class="gut">Alles in Ordnung. ${mehrzahl(items().length,'Eintrag','Einträge')} geprüft.</p>`}
 <section class="dt-bl"><h3>Speicherplatz</h3><p>Dein Plan belegt ${g.n<1e6?fN(g.n/1e3,0)+' KB':fN(g.n/1e6)+' MB'}${jahre?`, davon ${mehrzahl(jahre,'Datensatz','Datensätze')} mit Messwerten und Zeiten`:''}. ${g.pc<70?`Auf diesem Gerät sind damit etwa ${fP(Math.max(1,g.pc))} des Platzes belegt, den ${Programm.art?'das Programm':'der Browser'} gibt.`:h`<span class="late">Der Platz ${Programm.art?'':'im Browser '}wird knapp. Entferne alte Messwerte oder Reste.</span>`}</p></section>`};
act('dt.fix',b=>{const z=pruefe().find(y=>y.id===b.dataset.w);if(z?.fix)save(z.fix(),z.name,{raw:true})});

/* ==================== Regeln ==================== */
const AU={fertig:'ein Schritt erledigt wird',ganz:'eine Etappe oder ein Ziel komplett erledigt ist',neu:'ein Schritt angelegt wird',status:'der Status wechselt',spaet:'ein Schritt überfällig ist',vorher:'ein Termin näher rückt'},ZEIT=new Set(['spaet','vorher']);
const AK={naechster:'den nächsten offenen Schritt auf „Läuft“ setzen',status:'den Status ändern',schieb:'den Termin verschieben',termin:'einen Termin setzen, wenn keiner da ist',heute:'für heute einplanen',tag:'ein Schlagwort setzen',folge:'einen neuen Schritt anlegen',mess:'bei einem Messziel mitzählen'};
const kann=k=>k==='heute'?Object.hasOwn(FELD,'pd')&&on('heute'):k==='tag'?Object.hasOwn(FELD,'tg')&&on(FELD.tg.fn||'regeln'):k==='mess'?on('messziele')&&P.mod.messen.liste().some(m=>!m.au):true;
const passtAk=(au,ak)=>!(au==='fertig'&&['schieb','termin','heute'].includes(ak)||au==='ganz'&&!['folge','mess','naechster'].includes(ak)||ZEIT.has(au)&&['naechster','mess'].includes(ak));
const regeln=()=>memo('dt-re',()=>recs('re/').filter(r=>r.t&&Object.hasOwn(AU,r.au)&&Object.hasOwn(AK,r.ak)).sort((a,b)=>(a.ord||0)-(b.ord||0)));
const inZiel=(x,g)=>x.id===g||anc(x).some(a=>a.id===g);
const trifft=(r,x)=>(!r.b||area(x)===r.b)&&(!r.g||inZiel(x,r.g))&&(!r.tg||(' '+(x.tg||'')+' ').includes(' '+r.tg+' '))&&(!r.w||x.t.toLowerCase().includes(String(r.w).toLowerCase()));
/* Aktion als Änderungen. sicht(id) liefert den Eintrag, wie er nach den schon laufenden Änderungen aussieht. */
function tu(r,x,sicht){
 const T=today(),n=Math.round(+r.an||0),setz=p=>[[x.id,{...x,...p}]];
 if(r.ak==='naechster'){let z=null;for(const p of anc(x)){z=kids(p.id).map(k=>sicht(k.id)).filter(k=>k&&k.id!==x.id&&!kids(k.id).length&&k.st==='offen'&&(k.e||'9999')>=(kids(p.id).some(y=>y.id===x.id)?x.e||'':''))[0]||kids(p.id).flatMap(P.desc).map(k=>sicht(k.id)).filter(k=>k&&k.id!==x.id&&P.isLeaf(k)&&k.st==='offen')[0];if(z)break}return z?[[z.id,{...z,st:'laeuft'}]]:[]}
 if(r.ak==='status')return x.st===r.as?[]:setz({st:r.as,d:r.as==='fertig'?T:''});
 if(r.ak==='schieb')return x.e&&n?setz({e:addD(x.e,n),s:x.s?addD(x.s,n):'',e0:x.e0||x.e}):[];
 if(r.ak==='termin')return x.e?[]:setz({e:addD(T,n)});if(r.ak==='heute')return x.pd===T?[]:setz({pd:T});
 if(r.ak==='tag'){const t=P.rein(FELD.tg,(x.tg||'')+' '+(r.at||''));return t===(x.tg||'')?[]:setz({tg:t})}
 if(r.ak==='folge'){const p=kids(x.id).length||!x.p?x:it(x.p),t=String(r.at||'Nach „{titel}“ sehen').replaceAll('{titel}',x.t).slice(0,200);let z=p;while(z&&anc(z).length>1)z=par(z);return z&&!kids(z.id).some(k=>k.t===t&&k.st!=='fertig')?[P.neu({p:z.id,t,e:n?addD(T,n):''})]:[]}
 if(r.ak==='mess'){const m=P.mod.messen.liste().find(y=>y.id===r.am);if(!m||m.au)return[];const k='l/'+m.id+'/'+T.slice(0,7),v=sicht(k)||{},a=+v[T.slice(8)]||0;return[[k,{...v,[T.slice(8)]:m.ty==='ja'?1:a+(n||1)}]]}
 return[]}
const merk=(l,T,e)=>T+'|'+(e||'');
P.hook('ops','regeln',(ops)=>{
 const R=regeln().filter(r=>!r.aus&&!ZEIT.has(r.au));if(!R.length)return;const neu=new Map(ops),sicht=k=>neu.has(k)?neu.get(k)&&(k.includes('/')?neu.get(k):P.norm(k,neu.get(k))):k.includes('/')?rec(k):it(k),aus=[],log={},T=today();let namen=[];
 const lauf=(r,x)=>{if(!trifft(r,x))return;const o=tu(r,x,sicht);if(!o.length)return;for(const[k,v]of o)neu.set(k,v);aus.push(...o);log[r.id+'~'+x.id]=T+'|';namen.push(r.t)};
 const fertigNeu=ops.filter(([k,n])=>n&&!k.includes('/')&&n.st==='fertig'&&it(k)&&it(k).st!=='fertig').map(([k])=>k);
 for(const r of R)for(const[k,n]of ops.slice()){if(!n||k.includes('/'))continue;const alt=it(k),x=P.norm(k,n);
  if(r.au==='fertig'&&alt&&!kids(k).length&&x.p&&x.st==='fertig'&&alt.st!=='fertig'||r.au==='neu'&&!alt&&x.p||r.au==='status'&&alt&&alt.st!==x.st&&(!r.st||x.st===r.st))lauf(r,x)}
 if(fertigNeu.length)for(const r of R.filter(y=>y.au==='ganz')){const oben=new Map();for(const k of fertigNeu){for(const p of anc(it(k)))oben.set(p.id,p);if(kids(k).length)oben.set(k,it(k))}
  for(const p of oben.values()){const b=P.leaves(p).filter(y=>y.id!==p.id&&y.st!=='geparkt');if(b.length&&!P.done(p)&&b.every(y=>sicht(y.id)?.st==='fertig'))lauf(r,sicht(p.id))}}
 if(!aus.length)return;aus.push(['o/rl',logNeu(log)]);setTimeout(()=>{const t=$('#toast');if(!t.hidden)t.firstElementChild.textContent+=`. Regel: ${[...new Set(namen)].slice(0,2).join(', ')}`},0);return aus});
/* Protokoll: höchstens die letzten 90 Tage */
const logNeu=l=>{const g=addD(today(),-90),o={};for(const[k,v]of Object.entries({...(rec('o/rl')||{}),...l}))if(String(v).slice(0,10)>=g)o[k]=v;return o};
/* Regeln mit Terminen: je Eintrag und Termin nur einmal, höchstens einmal am Tag */
const wartet=r=>{const T=today(),L=rec('o/rl')||{},n=Math.max(0,+r.n||0);return P.open().filter(x=>{if(!x.e||!trifft(r,x))return false;const a=diffD(x.e,T);if(r.au==='spaet'?a<Math.max(1,n):a>0||-a>n)return false;const v=String(L[r.id+'~'+x.id]||''),[t,e]=v.split('|');return!v||t!==T&&e!==x.e})};
const warteliste=()=>on('regeln')?memo('dt-wa',()=>regeln().filter(r=>!r.aus&&ZEIT.has(r.au)&&kann(r.ak)).map(r=>({r,l:wartet(r)})).filter(z=>z.l.length)):[];
function fuehre(r,l,tun=true){const T=today(),neu=new Map(),sicht=k=>neu.has(k)?neu.get(k):k.includes('/')?rec(k):it(k),log={};let n=0;for(const x of l){const o=tun?tu(r,x,sicht):[];for(const[k,v]of o)neu.set(k,v);if(o.length)n++;log[r.id+'~'+x.id]=T+'|'+((neu.get(x.id)||x).e||'')}/* Das Protokoll gehört nicht zum Rückgängig, sonst liefe die Regel danach sofort wieder */
 save([['o/rl',logNeu(log)]],'',{undo:true,raw:true});if(n)save([...neu],`Regel „${r.t}“ bei ${mehrzahl(n,'Schritt','Schritten')} ausgeführt`)}
let laeuft=false;P.hook('draw','regeln',()=>{if(laeuft||!P.rw||!P.loaded||!['ok','lokal','offline'].includes(Store.mode)||$('dialog[open]'))return;const z=warteliste().find(y=>!y.r.fr);if(!z)return;laeuft=true;setTimeout(()=>{try{fuehre(z.r,z.l)}finally{laeuft=false}},400)});
P.slot('heute-kopf','regeln',()=>{const l=warteliste().filter(z=>z.r.fr);return l.length?h`<section class="tafel"><h3>Regeln warten auf dein Ja</h3>${l.map(({r,l})=>h`<div class="row zw dt-wr"><span>${r.t}<small class="mut">${mehrzahl(l.length,'Schritt','Schritte')}</small></span><button type="button" class="b klein" data-act="dt.rewart" data-id="${r.id}">Ansehen</button></div>`)}</section>`:''});
let rw1=null;const rwHtml=()=>{const z=warteliste().find(y=>y.r.id===rw1.id);if(!z)return h`<p>Hier ist nichts mehr offen.</p>`;return h`<p class="mb">${satz(z.r)}</p>${z.l.slice(0,60).map(x=>P.row(x,{wo:true}))}${z.l.length>60?h`<p class="mut">Und ${z.l.length-60} weitere.</p>`:''}<div class="row mt"><button type="button" class="b pri" data-act="dt.reja">Bei allen ausführen</button><button type="button" class="b" data-act="dt.renein">Diesmal nicht</button></div>`};
act('dt.rewart',b=>{const r=regeln().find(y=>y.id===b.dataset.id);if(r){rw1={id:r.id};rw1.b=sheet({title:r.t,wide:true,html:rwHtml})}});
for(const[a,t]of[['dt.reja',true],['dt.renein',false]])act(a,()=>{const z=warteliste().find(y=>y.r.id===rw1.id);rw1.b.close();if(z)fuehre(z.r,z.l,t)});

function satz(r){
 const wo=[r.b&&`im Bereich „${AREA[r.b]}“`,r.g&&`in „${it(r.g)?.t||'gelöschtes Ziel'}“`,r.tg&&`mit #${r.tg}`,r.w&&`mit „${r.w}“ im Titel`].filter(Boolean).join(' und '),n=Math.round(+r.an||0),tg=(v,a='Tag',b='Tage')=>P.pl(v,a,b);
 const w=r.au==='status'?`der Status${r.st?` auf „${ST[r.st]}“`:''} wechselt`:r.au==='spaet'?`ein Schritt seit ${tg(Math.max(1,+r.n||1),'Tag','Tagen')} überfällig ist`:r.au==='vorher'?`ein Schritt in ${+r.n?`${tg(+r.n,'Tag','Tagen')} oder früher`:'weniger als einem Tag'} fällig ist`:AU[r.au];
 const d=r.ak==='status'?`den Status auf „${ST[r.as]||'Läuft'}“ setzen`:r.ak==='schieb'?`den Termin um ${tg(Math.abs(n))} ${n<0?'vorziehen':'verschieben'}`:r.ak==='termin'?`ohne Termin einen in ${tg(n,'Tag','Tagen')} setzen`:r.ak==='tag'?`das Schlagwort #${r.at||''} setzen`:r.ak==='folge'?`den Schritt „${r.at||'Nach „{titel}“ sehen'}“ anlegen${n?`, fällig in ${tg(n,'Tag','Tagen')}`:''}`:r.ak==='mess'?`bei „${P.mod.messen?.liste().find(m=>m.id===r.am)?.t||'gelöschtes Messziel'}“ ${n>1?fN(n)+' ':''}mitzählen`:AK[r.ak];
 return`Wenn ${w}${wo?` (${wo})`:''}: ${d}.`}
const VORL=[{t:'Nächsten Schritt starten',au:'fertig',ak:'naechster'},{t:'Nach einer Etappe zurückblicken',au:'ganz',ak:'folge',at:'Was habe ich aus „{titel}“ gelernt?',an:3},{t:'Neues bekommt einen Termin',au:'neu',ak:'termin',an:30},{t:'Lange Überfälliges parken',au:'spaet',n:60,ak:'status',as:'geparkt',fr:1},{t:'Eine Woche vorher einplanen',au:'vorher',n:7,ak:'heute',fr:1}];
P.view({id:'regeln',fn:'regeln',name:'Regeln',html(){
 const l=regeln(),L=Object.entries(rec('o/rl')||{}).map(([k,v])=>{const i=k.indexOf('~');return{r:l.find(r=>r.id===k.slice(0,i)),x:it(k.slice(i+1)),d:String(v).slice(0,10)}}).filter(z=>z.r&&z.x).sort((a,b)=>b.d.localeCompare(a.d)).slice(0,15),v=VORL.filter(z=>kann(z.ak)&&!l.some(r=>r.t===z.t)),w=warteliste();
 return h`<div class="kopf"><h2>Regeln</h2><button type="button" class="b pri" data-act="dt.reneu"${P.dis()}>Neue Regel</button><p class="mut">Eine Regel läuft in demselben Schritt mit, der sie auslöst. „Rückgängig“ nimmt beides zurück. Regeln lösen keine weiteren Regeln aus.</p></div>
 ${l.length?l.map(r=>h`<div class="dt-re${r.aus?' aus':''}"><label class="ck"><input type="checkbox" data-chg="dt.rean" value="${r.id}" data-k="re${r.id}"${r.aus?'':h` checked`} aria-label="${r.t} aktiv"></label><div><button type="button" class="ti" data-act="dt.reed" data-id="${r.id}">${r.t}</button><p class="mut">${satz(r)}${kann(r.ak)?'':' Ruht, weil die Funktion dafür aus ist.'}${ZEIT.has(r.au)?r.fr?' Fragt vorher.':' Läuft von selbst.':''}</p></div>${w.some(z=>z.r.id===r.id&&r.fr)?h`<button type="button" class="b klein" data-act="dt.rewart" data-id="${r.id}">${mehrzahl(w.find(z=>z.r.id===r.id).l.length,'Schritt','Schritte')} ansehen</button>`:''}</div>`):P.empty('Noch keine Regel. Übernimm unten ein Beispiel oder lege eine eigene an.')}
 ${v.length?h`<h3 class="mt">Beispiele zum Übernehmen</h3>${v.map(z=>h`<div class="dt-re"><div><b>${z.t}</b><p class="mut">${satz(z)}</p></div><button type="button" class="b klein" data-act="dt.revor" data-w="${VORL.indexOf(z)}"${P.dis()}>Übernehmen</button></div>`)}`:''}
 ${L.length?h`<h3 class="mt">Zuletzt gelaufen</h3><ul class="dt-li">${L.map(z=>h`<li><span class="due">${fDk(z.d)}</span> ${z.r.t}: ${z.x.t}</li>`)}</ul>`:''}`}});
chg('dt.rean',e=>P.put('re/'+e.value,{aus:e.checked?null:1},e.checked?'Regel eingeschaltet':'Regel ausgeschaltet'));
act('dt.revor',b=>{const z=VORL[+b.dataset.w];if(z)save([['re/'+P.uid('re'),{...z,ord:Date.now()%1e9}]],`Regel „${z.t}“ übernommen`)});
/* Formular: Felder richten sich nach Auslöser und Aktion */
let rf=null;const RZ=()=>Object.fromEntries(P.mod.messen?P.mod.messen.liste().filter(m=>!m.au).map(m=>[m.id,m.t]):[]);
const rfFelder=()=>{const w=rf.w,aks=Object.fromEntries(Object.entries(AK).filter(([k])=>passtAk(w.au,k)&&(kann(k)||k===w.ak)));if(!Object.hasOwn(aks,w.ak))w.ak=Object.keys(aks)[0];
 return[{id:'t',name:'Name der Regel',type:'text',max:80,pflicht:true,wide:true,ph:'zum Beispiel: Nächsten Schritt starten'},{id:'au',name:'Wenn',type:'wahl',options:AU,pflicht:true,wide:true},
 ...(w.au==='status'?[{id:'st',name:'Neuer Status',type:'wahl',options:ST,leer:'Jeder Status'}]:[]),...(ZEIT.has(w.au)?[{id:'n',name:w.au==='spaet'?'Seit wie vielen Tagen':'Wie viele Tage vorher',type:'num',min:w.au==='spaet'?1:0,max:365,step:1}]:[]),
 {id:'b',name:'Nur im Bereich',type:'wahl',options:AREA,leer:'Alle Bereiche'},{id:'g',name:'Nur in diesem Ziel',type:'wahl',options:Object.fromEntries(kids('').flatMap(g=>[g,...kids(g.id).filter(k=>kids(k.id).length)]).map(x=>[x.id,(x.p?'\u2003':'')+x.t])),leer:'Alle Ziele'},...(Object.hasOwn(FELD,'tg')?[{id:'tg',name:'Nur mit Schlagwort',type:'text',max:30}]:[]),{id:'w',name:'Nur mit diesem Wort im Titel',type:'text',max:60},
 {id:'ak',name:'Dann',type:'wahl',options:aks,pflicht:true,wide:true},...(w.ak==='status'?[{id:'as',name:'Status',type:'wahl',options:ST,pflicht:true}]:[]),...(w.ak==='tag'?[{id:'at',name:'Schlagwort',type:'text',max:30,pflicht:true}]:[]),...(w.ak==='folge'?[{id:'at',name:'Titel des neuen Schritts',type:'text',max:160,wide:true,pflicht:true,help:'{titel} steht für den Eintrag, der die Regel auslöst.'}]:[]),...(w.ak==='mess'?[{id:'am',name:'Messziel',type:'wahl',options:RZ(),pflicht:true}]:[]),
 ...(['schieb','termin','folge','mess'].includes(w.ak)?[{id:'an',name:{schieb:'Um wie viele Tage (minus zieht vor)',termin:'In wie vielen Tagen',folge:'Fällig in Tagen',mess:'Um wie viel erhöhen'}[w.ak],type:'num',neg:w.ak==='schieb',min:w.ak==='schieb'?-365:0,max:365,step:1}]:[]),...(ZEIT.has(w.au)?[{id:'fr',name:'Vorher fragen',type:'bool',help:'Sonst läuft die Regel von selbst, sobald ein Schritt passt.'}]:[])]};
const rfHtml=()=>{const f=rfFelder();rf.f=f;return h`<form data-sub="dt.reok" class="gitter">${f.map(z=>P.input(z,rf.w[z.id],{attr:['au','ak'].includes(z.id)?h` data-chg="dt.reum"`:''}))}<p class="wide mut" aria-live="polite">${rf.w.t||rf.id?satz(rf.w):''}</p><p class="wide bad" role="alert" data-fehler></p><div class="wide row"><button type="submit" class="b pri">Speichern</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button>${rf.id?h`<button type="button" class="b bad" data-act="dt.reweg">Löschen</button>`:''}</div></form>`};
const rfLies=()=>Object.assign(rf.w,P.read($('form',rf.b.el),rf.f));
const rfAuf=(id,w)=>{const r=rf={id,w:{au:'fertig',ak:'naechster',as:'laeuft',fr:1,...w}};r.b=sheet({title:id?'Regel ändern':'Neue Regel',html:rfHtml(),onClose:()=>{if(rf===r)rf=null}})};
act('dt.reneu',()=>rfAuf('',{}));act('dt.reed',b=>{const r=regeln().find(z=>z.id===b.dataset.id);if(r)rfAuf(r.id,{...r})});
chg('dt.reum',()=>{rfLies();rf.b.set(rfHtml())});
act('dt.reweg',()=>{const i=rf.id;rf.b.close();save([['re/'+i,null]],'Regel gelöscht')});
sub('dt.reok',()=>{rfLies();const w=rf.w,leer=rf.f.find(f=>f.pflicht&&!w[f.id]);const m=leer?`Bitte „${leer.name}“ ausfüllen.`:w.ak==='schieb'&&!w.an?'Bitte die Anzahl der Tage ausfüllen.':'';if(m){$('[data-fehler]',rf.b.el).textContent=m;return}
 const o={ord:w.ord||Date.now()%1e9,...(w.aus?{aus:1}:{})};for(const f of rf.f)if(w[f.id])o[f.id]=w[f.id];const id=rf.id||P.uid('re'),alt=!!rf.id;rf.b.close();save([['re/'+id,o]],alt?'Regel geändert':'Regel gespeichert')});

/* ==================== Ansicht: alles an einem Ort ==================== */
P.view({id:'daten',name:'Daten und Austausch',html(){
 const t=(id,name,text,inhalt)=>on(id)?h`<section class="tafel dt-ka"><h3>${name}</h3><p class="mut">${text}</p>${inhalt}</section>`:'',kn=(a,n,pri)=>h`<button type="button" class="b klein${pri?' pri':''}" data-act="${a}">${n}</button>`,ck=on('datencheck')?pruefe():[],wi=ck.filter(z=>z.schwer).length;
 const l=[t('fassungen','Frühere Fassungen','Vergleichen und zurückholen, was seitdem verloren ging oder sich geändert hat.',h`<div class="row">${kn('dt.fassungen','Fassungen ansehen')}</div>`),
 t('obsidian','Obsidian',ordner?`Verbunden mit dem Ordner „${ordner.name}“${S.dtOb?`, zuletzt abgeglichen am ${zeitText(new Date(S.dtOb))}`:''}. Der Planer schreibt nur in seinen Abschnitt der Notizen im Unterordner „Planer“.`:ORD?'Verbinde den Ordner deines Vaults. Dann genügt ein Klick, um Haken zurückzuholen und die Notizen neu zu schreiben.':'Lade deine Notizen und lege sie in deinen Vault. Direkt in den Ordner schreiben können nur Chrome und Edge am Rechner.',
  h`<div class="row">${ORD?ordner?h`${kn('dt.obsync','Abgleichen',true)}${kn('dt.obweg','Ordner trennen')}`:kn('dt.obordner','Ordner verbinden'):''}${kn('dt.obdl','Notizen laden')}${kn('dt.oblies','Aus Notizen übernehmen')}${kn('dt.obtext','Als Text kopieren')}</div>`),
 t('kalenderdatei','Kalender','Eine Momentaufnahme deiner Termine. Lade sie nach größeren Änderungen neu, am besten in einen eigenen Kalender, den du vorher leerst.',h`<div class="row">${kn('dt.ics','Kalenderdatei laden')}</div>`),
 t('erinnerung','Erinnerungen',darf()?'Mitteilungen sind auf diesem Gerät erlaubt. Sie kommen, solange der Planer geöffnet ist.':'Damit Erinnerungen ankommen, musst du Mitteilungen erlauben.',h`<div class="row">${kn('dt.erlaub',darf()?'Probe zeigen':'Mitteilungen erlauben')}</div>`),
 t('bericht','Bericht','Stand, Erledigtes und nächste Schritte, zum Drucken oder als PDF.',h`<div class="row">${kn('dt.bericht','Bericht ansehen')}</div>`),
 t('messdaten','Messwerte','Tageswerte und erfasste Zeiten für Excel.',h`<div class="row">${kn('dt.messcsv','CSV-Datei laden')}</div>`),
 t('statusbild','Fortschrittsbild','Dein Stand als Bild, auf Wunsch ohne die Namen deiner Ziele.',h`<div class="row">${kn('dt.bild','Bild ansehen')}</div>`),
 t('datencheck','Datencheck',ck.length?`${mehrzahl(ck.length,'Hinweis','Hinweise')} zu deinen Daten${wi?'':', nichts Wichtiges'}.`:'Alles in Ordnung.',h`<div class="row">${kn('dt.check','Prüfung ansehen')}</div>`),
 t('regeln','Regeln',regeln().length?`${mehrzahl(regeln().filter(r=>!r.aus).length,'Regel ist','Regeln sind')} aktiv.`:'Noch keine Regel angelegt.',h`<div class="row"><button type="button" class="b klein" data-v="regeln">Regeln öffnen</button></div>`)].filter(z=>String(z));
 return h`<div class="kopf"><h2>Daten und Austausch</h2><div class="row">${kn('dt.speicher','Speicher und Sicherung')}</div></div>${l.length?h`<div class="karten">${l}</div>`:P.empty('Alle Funktionen dieser Gruppe sind ausgeschaltet.',h`<button type="button" class="b" data-v="funktionen">Funktionen öffnen</button>`)}`}});
P.slot('speicher','',()=>['fassungen','obsidian','kalenderdatei','erinnerung','bericht','messdaten','statusbild','datencheck'].some(on)?h`<p>Frühere Fassungen, Obsidian, Kalender, Bericht und Datencheck.</p><button type="button" class="b" data-act="dt.auf">Daten und Austausch öffnen</button>`:'');
act('dt.auf',b=>{b.closest('dialog')?.close();P.go('daten')});
const klick=a=>()=>{const b=document.createElement('button');b.dataset.act=a;document.body.append(b);b.click();b.remove()};
for(const[f,name,a]of[['fassungen','Frühere Fassungen ansehen','dt.fassungen'],['obsidian','Notizen für Obsidian laden','dt.obdl'],['kalenderdatei','Kalenderdatei laden','dt.ics'],['bericht','Bericht drucken','dt.bericht'],['messdaten','Messwerte als CSV laden','dt.messcsv'],['statusbild','Fortschrittsbild ansehen','dt.bild'],['datencheck','Daten prüfen','dt.check']])P.cmd({fn:f,name,run:klick(a)});
P.mod.daten={vergleich,notizen,ganz,lies,zip,pruefe,messTab,satz,regeln,warteliste,erinnern,bericht:()=>String(bericht())};
}
