'use strict';
/* Google Kalender: gleicht Schritte und Termine in beide Richtungen ab.
   Die Verbindung läuft über den Google-Kalender-Anschluss von Claude und gibt es darum nur auf der Seite bei claude.ai. Sonst bleiben ein Link je Schritt und die Kalenderdatei.
   Berührt werden nur Termine, in deren Beschreibung eine Zeile „Planer-ID: …“ steht.
   Datensätze  g/<id>  {g Termin-Kennung, c Kalender, t Titel, d Tag, z Uhrzeit, m Minuten, f erledigt: der zuletzt gemeinsame Stand. aus: in Google gelöscht, nicht neu anlegen}
               o/gk    {c Kalender, n Name, ok erster Abgleich bestätigt} */
{
const{h,fn,on,opt,act,sub,S,keep,it,kids,later,toast,sheet,rec,recs,save,fD,fDw,addD,diffD,today,clamp,pl,p2,okD,D:DT}=P;
const NAME='Google Calendar',MARKE=/Planer-ID:\s*([A-Za-z0-9_-]{1,64})/,HAKEN=/^\s*(?:[✓✔✅☑]️?|\[x\]|(?:erledigt|fertig)\s*:)\s*/i,TZ=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Berlin';
fn({id:'google',gr:'daten',name:'Google Kalender',text:'Bringt deine Schritte als Termine in Google Kalender und holt zurück, was du dort verschiebst, umbenennst oder abhakst. Die direkte Verbindung gibt es auf der Planer-Seite bei claude.ai.',from:'Google Kalender, Todoist',std:true,view:'google',opts:[
 {id:'wochen',name:'So weit voraus',type:'num',std:8,min:1,max:52,unit:'Wochen',text:'Weiter entfernte Schritte kommen später von selbst dazu.'},
 {id:'was',name:'Welche Schritte',type:'wahl',std:'alle',options:{alle:'Alle mit Termin',geplant:'Nur für einen Tag geplante'}},
 {id:'ziel',name:'Ziel und Frist in die Beschreibung schreiben',type:'bool',std:true},
 {id:'erinnern',name:'Erinnerung bei Terminen ohne Uhrzeit',type:'wahl',std:'keine',options:{keine:'Keine',vortag:'Am Vortag um 18 Uhr'}},
 {id:'auto',name:'Von selbst abgleichen',type:'bool',std:true,text:'Beim Öffnen und kurz nach jeder Änderung. Größere Mengen zeigt der Planer dir vorher.'}]});

/* ==================== Vergleichen: rechnet nur, kennt weder Google noch die Seite ==================== */
/* Ein Schritt als Termin */
const alsTermin=x=>{const z=x.pd&&/^\d\d:\d\d$/.test(x.pt||'')?x.pt:'';return{t:x.t,d:x.pd||x.e||'',z,m:z?clamp(Math.round((x.h||1)*60),15,480):0,f:+(x.st==='fertig')}};
const lage=o=>(o.d||'')+'|'+(o.z||'');
/* schritte: Einträge ohne Unterpunkte. termine: aus Google gelesen. stand: Map id -> letzter gemeinsamer Stand. passt: soll dieser Schritt neu nach Google?
   Ergebnis: neu, aend (nach Google), weg (in Google löschen), hier (im Planer ändern), los (in Google gelöscht), merk (nur Stand anpassen) */
function vergleich({schritte,termine,stand,von,passt}){
 const r={neu:[],aend:[],weg:[],hier:[],los:[],merk:[]},P0=new Map(),da=new Map(schritte.map(x=>[x.id,x]));
 for(const e of termine)if(e.pid){const s=stand.get(e.pid),v=P0.get(e.pid);if(!v||s&&s.g===e.id)P0.set(e.pid,e)}
 for(const x of schritte){
  const s=stand.get(x.id),e=P0.get(x.id),l=alsTermin(x),raus=x.st==='geparkt'||!l.d;
  if(!e){if(!s){if(!raus&&!l.f&&passt(x,l))r.neu.push({x,l})}else if(s.aus){if(raus)r.merk.push([x.id,null])}else if(raus||l.f)r.merk.push([x.id,null]);else if(s.d>=von)r.los.push({x,s});continue}
  if(raus){r.weg.push({id:x.id,e,t:x.t});continue}
  const b=s&&!s.aus?s:null,nach={},hier={};
  if(l.t!==e.t){if(b&&e.t!==b.t&&l.t===b.t)hier.t=e.t;else nach.t=l.t}
  if(lage(l)!==lage(e)){if(b&&lage(e)!==lage(b)&&lage(l)===lage(b)){hier.d=e.d;hier.z=e.z}else nach.d=l.d}
  else if(l.z&&l.m!==e.m&&(!b||l.m!==b.m))nach.d=l.d;
  if(l.f!==e.f){if(b?e.f!==b.f:e.f)hier.f=e.f;else nach.f=l.f}
  if(Object.keys(hier).length)r.hier.push({x,e,p:hier});
  const n={...l,...(hier.t!==undefined?{t:hier.t}:{}),...(hier.d?{d:hier.d,z:hier.z}:{}),...(hier.f!==undefined?{f:hier.f}:{})};
  if(Object.keys(nach).length)r.aend.push({x,e,l:n,was:nach});
  else if(!b||b.t!==n.t||lage(b)!==lage(n)||b.f!==n.f||b.m!==n.m||b.g!==e.id)r.merk.push([x.id,{g:e.id,...n}])}
 for(const[id,s]of stand)if(!da.has(id)){const e=P0.get(id);if(e&&!s.aus)r.weg.push({id,e,t:e.t});else r.merk.push([id,null])}
 return r}
/* Was eine Änderung aus Google im Planer bedeutet: Ein geplanter Tag wandert, sonst die Frist */
function uebernimm(x,p){
 const n={...x};if(p.t)n.t=p.t.slice(0,200);if(p.f!==undefined)n.st=p.f?'fertig':'offen';
 if(p.d){if(x.pd||p.z){n.pd=p.d;n.pt=p.z||'';if(x.e&&p.d>x.e)n.e=p.d}else{n.e=p.d;if(x.s&&x.s>p.d)n.s=p.d}}
 return[x.id,n]}

/* ==================== Verbindung über Claude ==================== */
const G={mcp:undefined,l:null,zeit:0,lauf:null,fehler:'',wart:null,kal:null};
const holMcp=()=>G.warte||(G.warte=(async()=>{try{G.mcp=await window.claude?.use?.('mcp')||null}catch(_){G.mcp=null}later();return G.mcp})());
const TEXT={needs_reauth:'Die Anmeldung bei Google ist abgelaufen. Verbinde Google Kalender in den Einstellungen von Claude neu.',server_not_connected:'Google Kalender ist mit deinem Claude-Konto noch nicht verbunden. Öffne in Claude die Einstellungen, dann Connectors, und verbinde Google Kalender.',not_granted:'Du hast dieser Seite den Zugriff auf Google Kalender nicht erlaubt. Klicke noch einmal und bestätige die Frage.',user_denied:'Du hast den Zugriff abgelehnt. Es wurde nichts geändert.',approval_required:'Claude möchte diese Änderung bestätigt haben. Klicke auf „Jetzt abgleichen“ und bestätige.',rate_limited:'Google nimmt gerade keine weiteren Anfragen an. Versuche es in ein paar Minuten noch einmal.',tool_not_found:'Der Anschluss für Google Kalender bietet diese Aktion gerade nicht an.'};
const sag=e=>TEXT[e?.code]||(e?.eigen?e.message:'Google Kalender hat nicht geantwortet'+(e?.message?': '+String(e.message).slice(0,160):'.'));
const eigen=t=>Object.assign(Error(t),{eigen:true});
async function ruf(tool,input){
 const m=G.mcp||await holMcp();if(!m)throw eigen('Die direkte Verbindung gibt es nur auf der Planer-Seite bei claude.ai.');
 const r=await m.callTool(NAME,tool,input);let p=r?.payload;if(typeof p==='string')try{p=JSON.parse(p)}catch(_){}
 if(!p||typeof p!=='object')for(const c of r?.content||[])if(c?.type==='text')try{p=JSON.parse(c.text);break}catch(_){}
 return p&&typeof p==='object'?p:{}}
/* Termin aus Google in unsere Form. Uhrzeiten mit Zeitzone werden in die Zeit dieses Geräts umgerechnet. */
function lies(e){
 if(!e||!e.id||e.status==='cancelled')return null;const text=String(e.description||''),pid=MARKE.exec(text)?.[1]||'',tt=String(e.summary||''),a=e.start||{},b=e.end||{};let d='',z='',m=0;
 if(a.date)d=String(a.date).slice(0,10);
 else if(a.dateTime){const v=String(a.dateTime);if(/(?:Z|[+-]\d\d:?\d\d)$/.test(v)){const w=new Date(v);d=`${w.getFullYear()}-${p2(w.getMonth()+1)}-${p2(w.getDate())}`;z=p2(w.getHours())+':'+p2(w.getMinutes())}else{d=v.slice(0,10);z=v.slice(11,16)}m=Math.round((new Date(b.dateTime||v)-new Date(v))/6e4)||0}
 if(!okD(d))return null;return{id:String(e.id),pid:e.recurringEventId?'':pid,t:tt.replace(HAKEN,'').trim(),f:+HAKEN.test(tt),d,z,m,link:/^https:\/\/(www|calendar)\.google\.com\//.test(e.htmlLink||'')?e.htmlLink:''}}
const cal=()=>rec('o/gk')||{};
async function liste(von,bis){
 const l=[];let seite='';for(let i=0;i<12;i++){const p=await ruf('list_events',{calendarId:cal().c,startTime:von+'T00:00:00',endTime:bis+'T00:00:00',timeZone:TZ(),pageSize:250,orderBy:'startTime',...(seite?{pageToken:seite}:{})});for(const e of Array.isArray(p.events)?p.events:[]){const z=lies(e);if(z)l.push(z)}seite=p.nextPageToken||'';if(!seite)return l}
 throw eigen('In diesem Kalender stehen zu viele Termine auf einmal. Wähle für den Planer einen eigenen Kalender.')}
const wo=x=>P.anc(x).map(a=>a.t).reverse().join(' / ');
const beschreib=x=>[...(opt('google.ziel')?[wo(x),x.e&&x.pd&&x.pd!==x.e?'Fällig bis '+fD(x.e):''].filter(Boolean):[]),'Fertig? Setze ein ✓ vor den Titel.','','Planer-ID: '+x.id].join('\n');
function felder(x,l){
 const ende=l.z?+l.z.slice(0,2)*60+ +l.z.slice(3)+l.m:0,um=m=>`${addD(l.d,Math.floor(m/1440))}T${p2(Math.floor(m%1440/60))}:${p2(m%60)}:00`,er=opt('google.erinnern');
 return{calendarId:cal().c,summary:(l.f?'✓ ':'')+l.t,description:beschreib(x),notificationLevel:'NONE',...(l.z?{allDay:false,startTime:`${l.d}T${l.z}:00`,endTime:um(ende),timeZone:TZ(),availability:'AVAILABILITY_BUSY'}
  :{allDay:true,startTime:l.d+'T00:00:00',endTime:addD(l.d,1)+'T00:00:00',availability:'AVAILABILITY_FREE',...(er==='keine'?{useDefaultReminders:false}:{overrideReminders:[{method:'popup',minutes:360}]})})}}
const pruef=(e,l)=>{const r=lies(e?.event||e);if(r&&r.d!==l.d)throw eigen(`Google hat „${l.t}“ auf den ${fD(r.d)} statt auf den ${fD(l.d)} gelegt. Der Abgleich wurde angehalten.`);return r};

/* ==================== Abgleichen ==================== */
const schritte=()=>P.items().filter(x=>x.p&&!kids(x.id).length).map(x=>P.parked(x)?{...x,st:'geparkt'}:x);
const standMap=()=>new Map(recs('g/').map(r=>[r.id,r]));
const passt=(x,l)=>l.d>=today()&&l.d<=addD(today(),opt('google.wochen')*7)&&(opt('google.was')==='alle'||!!x.pd);
async function plane(){
 const T=today(),von=addD(T,-60),l=await liste(von,addD(T,400)),da=new Set(l.map(e=>e.id));
 /* Verbundene Termine außerhalb des Fensters einzeln nachsehen. Nur was Google wirklich nicht mehr kennt, gilt als gelöscht. */
 for(const s of recs('g/').filter(s=>s.g&&!da.has(s.g)&&(s.d>=von||it(s.id)?.st!=='fertig')).slice(0,40)){try{const p=await ruf('get_event',{calendarId:cal().c,eventId:s.g}),e=lies(p.event||p);if(e)l.push(e)}catch(e){if(e?.code!=='tool_error')throw e}}
 G.l=l;G.zeit=Date.now();G.fehler='';
 return vergleich({schritte:schritte(),termine:l,stand:standMap(),von,passt})}
const zahl=v=>v.neu.length+v.aend.length+v.weg.length;
const halt=l=>({g:l.g,c:cal().c,t:l.t,d:l.d,z:l.z,m:l.m,f:l.f});
async function fuehrAus(v,sagt=()=>{}){
 const ops=[],merk=()=>{if(ops.length)save(ops.splice(0),'',{undo:true,quiet:true})},n=zahl(v);let i=0;
 /* Zuerst, was aus Google kommt. Das lässt sich im Planer rückgängig machen. */
 if(v.hier.length){save(v.hier.map(z=>uebernimm(it(z.x.id)||z.x,z.p)),`${pl(v.hier.length,'Änderung','Änderungen')} aus Google übernommen`)}
 for(const[id,s]of v.merk)ops.push(['g/'+id,s&&{...(rec('g/'+id)||{}),...halt(s),aus:''}]);
 for(const z of v.los)ops.push(['g/'+z.x.id,{aus:1,t:z.x.t,d:z.s.d}]);merk();
 try{
  for(const z of v.neu){sagt(++i,n);const x=it(z.x.id);if(!x)continue;const f=felder(x,z.l),r=await ruf('create_event',f),e=r.event||r;if(!e.id)throw eigen('Google hat den neuen Termin nicht bestätigt. Der Abgleich wurde angehalten.');ops.push(['g/'+x.id,halt({g:String(e.id),...z.l})]);pruef(r,z.l);const g=lies(e);if(g)G.l.push(g);if(ops.length>=5)merk()}
  for(const z of v.aend){sagt(++i,n);const x=it(z.x.id);if(!x)continue;const f=felder(x,z.l);if(z.was.d===undefined)for(const k of['allDay','startTime','endTime','timeZone','availability','useDefaultReminders','overrideReminders'])delete f[k];const r=await ruf('update_event',{...f,eventId:z.e.id});ops.push(['g/'+x.id,halt({g:z.e.id,...z.l})]);if(z.was.d!==undefined)pruef(r,z.l);Object.assign(z.e,{t:z.l.t,d:z.l.d,z:z.l.z,m:z.l.m,f:z.l.f});if(ops.length>=5)merk()}
  for(const z of v.weg){sagt(++i,n);await ruf('delete_event',{calendarId:cal().c,eventId:z.e.id,notificationLevel:'NONE'});ops.push(['g/'+z.id,null]);G.l=G.l.filter(e=>e!==z.e)}
 }finally{merk()}
 return n}
/* von: 'hand' zeigt vorher alles, 'selbst' läuft nur bei kleinen Mengen durch */
async function gleich(art='hand'){
 if(G.lauf||!cal().c||!P.rw)return;const melden=art==='hand';G.lauf={i:0,n:0};G.fehler='';later();
 try{
  const v=await plane(),n=zahl(v);G.wart=null;
  if(melden&&(!cal().ok||n>10||v.weg.length)||!melden&&(n>15||v.weg.length>3||!cal().ok)){G.wart=v;G.lauf=null;later();if(melden)vorschau(v);return}
  await fuehrAus(v,(i,n)=>{G.lauf={i,n};later()});G.fehlt=0;
  if(melden)toast(n||v.hier.length?`${pl(n,'Termin','Termine')} in Google aktualisiert${v.hier.length?`, ${v.hier.length} im Planer`:''}`:'Alles ist auf demselben Stand')
 }catch(e){G.fehler=sag(e);G.fehlt=(G.fehlt||0)+1;console.warn('Google Kalender:',e?.code||e?.message||e);if(melden)toast(G.fehler)}
 G.lauf=null;later()}
const zeileV=(t,s)=>h`<li><span>${t}</span><small>${s}</small></li>`,zeitT=l=>`${fDw(l.d)}${l.z?', '+l.z:''}`;
function vorschau(v){
 const teil=(t,l,f)=>l.length?h`<details class="mt"${l.length<=6?h` open`:''}><summary>${t}: ${l.length}</summary><ul class="gk-l">${l.map(f)}</ul></details>`:'',n=zahl(v)+v.hier.length+v.los.length;
 const b=sheet({title:'Abgleich mit Google Kalender',wide:true,html:n?h`<p class="mb">Das passiert in „${cal().n||'deinem Kalender'}“, wenn du bestätigst. Andere Termine bleiben unberührt.</p>
  ${teil('Neue Termine in Google',v.neu,z=>zeileV(z.l.t,zeitT(z.l)))}${teil('Geänderte Termine in Google',v.aend,z=>zeileV(z.l.t,zeitT(z.l)))}${teil('Gelöschte Termine in Google',v.weg,z=>zeileV(z.t,'gelöscht, geparkt oder ohne Termin im Planer'))}
  ${teil('Änderungen im Planer',v.hier,z=>zeileV(z.x.t,[z.p.t&&`heißt jetzt „${z.p.t}“`,z.p.d&&`jetzt ${zeitT({d:z.p.d,z:z.p.z})}`,z.p.f!==undefined&&(z.p.f?'erledigt':'wieder offen')].filter(Boolean).join(', ')))}
  ${teil('In Google gelöscht, bleibt im Planer',v.los,z=>zeileV(z.x.t,'kommt nicht wieder nach Google'))}
  <div class="row mt"><button type="button" class="b pri" data-act="gk.ja">Abgleichen</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button></div>`:h`<p>Alles ist auf demselben Stand.</p><div class="row mt"><button type="button" class="b pri" data-act="gk.ja">In Ordnung</button></div>`});
 b.el.ja=async()=>{b.close();const c=cal();if(!c.ok)save([['o/gk',{...c,ok:1}]],'',{undo:true,quiet:true});G.wart=null;G.lauf={i:0,n:zahl(v)};later();try{const k=await fuehrAus(v,(i,n)=>{G.lauf={i,n};later()});toast(k?`${pl(k,'Termin','Termine')} in Google aktualisiert`:'Abgeglichen')}catch(e){G.fehler=sag(e);toast(G.fehler)}G.lauf=null;later()}}
act('gk.ja',b=>b.closest('dialog').ja());act('gk.ab',()=>gleich());act('gk.wart',()=>G.wart?vorschau(G.wart):gleich());
/* Von selbst: beim Öffnen, nach Änderungen, beim Zurückkommen */
let uhr=0;const bald=ms=>{clearTimeout(uhr);uhr=setTimeout(()=>{if(on('google')&&opt('google.auto')&&cal().ok&&P.rw&&(G.fehlt||0)<3&&document.visibilityState==='visible')gleich('selbst')},ms)};
P.hook('saved','google',ops=>{if(G.mcp&&cal().ok&&ops.some(([k])=>!k.includes('/')))bald(8000)});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&G.mcp&&Date.now()-G.zeit>120000)bald(1500)});
if(window.claude)holMcp().then(m=>{if(m)bald(4000)});

/* ==================== Kalender wählen ==================== */
act('gk.verb',async b=>{b.disabled=true;try{const p=await ruf('list_calendars',{}),l=(Array.isArray(p.calendars)?p.calendars:[]).filter(c=>c?.id);if(!l.length)throw eigen('Google hat keinen Kalender geliefert.');G.kal=l.map(c=>({c:String(c.id),n:String(c.summary||c.id)}));G.fehler='';if(G.kal.length===1)waehle(G.kal[0]);else later()}catch(e){G.fehler=sag(e);later()}b.disabled=false});
const waehle=k=>{G.kal=null;G.l=null;const alt=cal();save([['o/gk',{c:k.c,n:k.n}],...(alt.c&&alt.c!==k.c?recs('g/').map(r=>[r.key,null]):[])],'',{undo:true,quiet:true});gleich()};
act('gk.wahl',b=>{const k=G.kal?.[+b.dataset.i];if(k)waehle(k)});
act('gk.trenn',async()=>{if(await P.ask({title:'Google Kalender trennen',text:'Der Planer gleicht dann nicht mehr ab. Die Termine, die schon in Google stehen, bleiben dort.',ok:'Trennen'})){save([['o/gk',null],...recs('g/').map(r=>[r.key,null])],'Verbindung getrennt',{undo:true});G.l=null;G.wart=null;later()}});
/* Einen fremden Termin als Schritt in den Eingang holen und in Google mit dem Planer verbinden */
act('gk.hol',async b=>{const e=G.l?.find(z=>z.id===b.dataset.id);if(!e||e.pid)return;b.disabled=true;const E=P.items().find(x=>x.id==='eingang'),ops=E?[]:[P.neu({id:'eingang',t:'Eingang',b:'leben',n:'Hier sammelt sich, was du schnell notierst. Verschiebe es in ein Ziel, wenn du Zeit hast.'})];
 const n=P.neu({t:e.t.slice(0,200)||'Termin',p:'eingang',e:e.d,pd:e.d,pt:e.z,h:e.m?Math.round(e.m/6)/10:0});ops.push(n);save(ops,`„${e.t}“ in den Eingang geholt`);
 try{await ruf('update_event',{calendarId:cal().c,eventId:e.id,description:beschreib(it(n[0])),notificationLevel:'NONE'});e.pid=n[0];save([['g/'+n[0],halt({g:e.id,...alsTermin(it(n[0]))})]],'',{undo:true,quiet:true})}catch(x){G.fehler=sag(x)}later()});

/* ==================== Ohne Verbindung: Link je Schritt ==================== */
const linkZu=x=>{const l=alsTermin(x),n=l.d.replace(/-/g,''),um=m=>addD(l.d,Math.floor(m/1440)).replace(/-/g,'')+'T'+p2(Math.floor(m%1440/60))+p2(m%60)+'00',a=l.z?+l.z.slice(0,2)*60+ +l.z.slice(3):0;return'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:l.t,dates:l.z?um(a)+'/'+um(a+l.m):n+'/'+addD(l.d,1).replace(/-/g,''),details:beschreib(x),...(l.z?{ctz:TZ()}:{})})};
const linkK=(x,t='In Google öffnen',k='b klein')=>h`<a class="${k}" target="_blank" rel="noopener noreferrer" href="${linkZu(x)}" aria-label="${x.t}: in Google Kalender eintragen">${t}</a>`;
P.aktion({fn:'google',id:'gk-link',name:'In Google Kalender eintragen',test:x=>!cal().ok&&P.isLeaf(x)&&!!(x.pd||x.e)&&x.st!=='fertig',run:x=>sheet({title:'In Google Kalender eintragen',html:h`<p class="mb">Google öffnet sich mit dem fertigen Termin für „${x.t}“ am ${fD(x.pd||x.e)}. Gespeichert wird er erst, wenn du dort auf „Speichern“ tippst.</p>${linkK(x,'Google Kalender öffnen','b pri')}`})});

/* ==================== Seite ==================== */
const wohin=()=>h`<details class="mt" data-auf="gk-wo"${P.auf('gk-wo')}><summary>Was wohin geht</summary><div class="gk-wo"><p>An Google gehen von jedem Schritt der Titel, der Tag, die Uhrzeit und die Dauer${opt('google.ziel')?', dazu der Name des Ziels und die Frist':''}. Notizen, Kosten, Messwerte und Tagebuch bleiben hier.</p><p>Von Google liest der Planer alle Termine des gewählten Kalenders und zeigt sie dir. Er ändert und löscht nur Termine, die er selbst angelegt hat. Du erkennst sie an der Zeile „Planer-ID“ in der Beschreibung.</p><p>Die Anfragen laufen über dein Claude-Konto zu deinem Google-Konto.</p></div></details>`;
function agenda(){
 const T=today(),bis=addD(T,13),tage=[];for(let d=T;d<=bis;d=addD(d,1))tage.push(d);const S0=schritte().filter(x=>x.st!=='geparkt'),fremd=(G.l||[]).filter(e=>!e.pid);
 const l=tage.map(d=>({d,e:[...fremd.filter(e=>e.d===d).map(e=>({z:e.z,e})),...S0.filter(x=>(x.pd||x.e)===d&&(x.st!=='fertig'||x.d===T)).map(x=>({z:alsTermin(x).z,x}))].sort((a,b)=>(a.z||'')<(b.z||'')?-1:1)})).filter(t=>t.e.length);
 return l.length?h`<h3 class="gk-h">Die nächsten zwei Wochen</h3><div class="gk-a">${l.map(t=>h`<section><h4>${t.d===T?'Heute':t.d===addD(T,1)?'Morgen':fDw(t.d)}</h4><div>${t.e.map(z=>z.x?P.row(z.x,{wo:true,due:false,nach:h`<span class="gk-z">${z.z||'ganztägig'}</span>`}):h`<div class="r gk-f"><span class="gk-i" aria-hidden="true"></span><span class="rt"><span>${z.e.t||'Ohne Titel'}</span><small>nur in Google</small></span><span class="gk-z">${z.z||'ganztägig'}</span><button type="button" class="b klein" data-act="gk.hol" data-id="${z.e.id}"${P.dis()} aria-label="${z.e.t}: in den Planer holen">Holen</button></div>`)}</div></section>`)}</div>`:h`<p class="mut mt">In den nächsten zwei Wochen steht nichts an.</p>`}
P.view({id:'google',fn:'google',gr:'heute',name:'Google Kalender',html(){
 const c=cal(),kopf=t=>h`<div class="kopf"><h2>Google Kalender</h2>${t||''}</div>`,feh=G.fehler?h`<p class="bad mb" role="alert">${G.fehler}</p>`:'';
 if(window.claude&&G.mcp===undefined)return h`${kopf()}<p class="mut">Die Verbindung wird geprüft.</p>`;
 if(!G.mcp){const l=P.open().filter(x=>(x.pd||x.e)&&passt(x,alsTermin(x))).sort((a,b)=>(a.pd||a.e).localeCompare(b.pd||b.e));
  return h`${kopf()}<div class="gk-weg"><section class="tafel"><h3>Direkt verbinden</h3><p>Der Abgleich in beide Richtungen läuft über dein Claude-Konto. Darum geht er nur auf der Planer-Seite bei claude.ai, nicht in dieser Fassung. Lade hier unter „Speicher“ eine Sicherung herunter und dort wieder ein, dann hast du denselben Stand.</p></section>
  <section class="tafel"><h3>Einzeln eintragen</h3><p>Unten hat jeder Schritt einen Knopf. Google öffnet sich mit dem fertigen Termin, und du speicherst ihn dort.</p></section>
  ${on('kalenderdatei')?h`<section class="tafel"><h3>Alles auf einmal</h3><p>Die Kalenderdatei enthält alle Termine. In Google Kalender lädst du sie am Rechner unter „Einstellungen“ und „Importieren“. Spätere Änderungen kommen damit nicht nach.</p><button type="button" class="b klein mt" data-act="dt.ics">Kalenderdatei laden</button></section>`:''}</div>
  <h3 class="gk-h">Die nächsten ${opt('google.wochen')} Wochen</h3>${l.length?l.slice(0,60).map(x=>P.row(x,{wo:true,nach:linkK(x)})):h`<p class="mut">In dieser Zeit hat kein Schritt einen Termin.</p>`}`}
 if(!c.c)return h`${kopf()}${feh}<section class="tafel gk-an"><h3>Verbinden</h3><p>Der Planer legt deine Schritte der nächsten ${opt('google.wochen')} Wochen als Termine an. Verschiebst du dort einen Termin, benennst ihn um oder setzt ein ✓ davor, ändert sich der Schritt hier mit.</p>
  ${G.kal?h`<p class="mt mb">In welchen Kalender?</p><div class="row">${G.kal.map((k,i)=>h`<button type="button" class="b" data-act="gk.wahl" data-i="${i}">${k.n}</button>`)}</div><p class="mut mt">Am übersichtlichsten ist ein eigener Kalender namens „Planer“. Du legst ihn in Google Kalender links bei „Weitere Kalender“ mit dem Plus an.</p>`:h`<div class="row mt"><button type="button" class="b pri" data-act="gk.verb"${P.dis()}>Mit Google Kalender verbinden</button></div><p class="mut mt">Claude fragt dich beim ersten Mal, ob diese Seite deinen Kalender benutzen darf. Bevor etwas eingetragen wird, siehst du die ganze Liste.</p>`}</section>${wohin()}`;
 const lf=G.lauf,an=recs('g/').filter(r=>r.g).length,aus=recs('g/').filter(r=>r.aus);
 return h`${kopf(h`<div class="row"><button type="button" class="b pri" data-act="gk.ab"${lf||!P.rw?h` disabled`:''}>${lf?lf.n?`${lf.i} von ${lf.n}`:'Liest Kalender':'Jetzt abgleichen'}</button></div>`)}${feh}
 <div class="kzn">${P.stat({name:'Kalender',wert:h`<span class="gk-n">${c.n}</span>`,zusatz:h`<button type="button" class="lnk" data-act="gk.trenn">Trennen</button>`})}${P.stat({name:'Verbundene Schritte',wert:an})}${P.stat({name:'Zuletzt abgeglichen',wert:G.zeit?p2(new Date(G.zeit).getHours())+':'+p2(new Date(G.zeit).getMinutes()):'noch nicht',zusatz:opt('google.auto')&&c.ok?'läuft von selbst':'nur auf Knopfdruck'})}</div>
 ${G.wart?h`<p class="tafel mb">${zahl(G.wart)+G.wart.hier.length+G.wart.los.length} Änderungen warten auf dein Ja. <button type="button" class="lnk" data-act="gk.wart">Ansehen</button></p>`:''}
 ${agenda()}${aus.length?h`<details class="mt" data-auf="gk-aus"${P.auf('gk-aus')}><summary>In Google gelöscht: ${aus.length}</summary>${aus.map(r=>{const x=it(r.id);return x?P.row(x,{wo:true,nach:h`<button type="button" class="b klein" data-act="gk.wieder" data-id="${x.id}">Wieder eintragen</button>`}):''})}</details>`:''}${wohin()}`}});
act('gk.wieder',b=>{save([['g/'+b.dataset.id,null]],'',{undo:true,quiet:true});gleich()});
P.slot('heute','google',()=>{const l=(G.l||[]).filter(e=>!e.pid&&e.d===today());return l.length?h`<section class="tafel gk-heute"><h3>Heute in Google Kalender</h3>${l.map(e=>h`<div class="r gk-f"><span class="gk-i" aria-hidden="true"></span><span class="rt">${e.t||'Ohne Titel'}</span><span class="gk-z">${e.z||'ganztägig'}</span></div>`)}</section>`:''});
P.cmd({fn:'google',name:'Mit Google Kalender abgleichen',run:()=>{P.go('google');if(G.mcp&&cal().c)gleich()}});
P.mod.google={vergleich,uebernimm,alsTermin,lies,felder,linkZu,gleich,plane,G};
}
