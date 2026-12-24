'use strict';
/* KI: Verbindung zu Claude, ChatGPT, Gemini, OpenRouter, einem Modell auf dem eigenen Rechner oder, nur im Programm für Windows und Linux, zu Claude Code.
   Diese Datei kennt nur Anbieter, nichts vom Plan und nichts von der Seite. Beschreibung für Entwickler: docs/ki.md.
   Ein Gespräch ist eine Liste neutraler Einträge. Jede Antwort bringt ihren Eintrag mit, samt Rohfassung (roh) für denselben Anbieter.
   Der Schlüssel bleibt auf dem Gerät und geht nur als Kopfzeile an den Anbieter, zu dem er gehört. */
const KI=(()=>{
const SK='kairos2-ki',NK='kairos2-ki-nutzung',J=JSON.stringify,hat=Object.hasOwn;
const PREISE_VOM='2026-12-24';

/* ==================== Anbieter ====================
   ein, aus, lesen: US-Dollar je Million Tokens (Eingabe, Ausgabe, Lesen aus dem Zwischenspeicher). lang: Preise ab so vielen Eingabe-Tokens. */
const ALLE=['low','medium','high','xhigh','max'],RANG=['minimal',...ALLE];
const lang=(ab,ein,aus,lesen)=>({ab,ein,aus,lesen});
const ANB={
 claude:{name:'Claude',firma:'Anthropic',suche:true,eigen:true,form:'sk-ant-…',
  seite:'https://platform.claude.com/keys/api-keys',seiteText:'Schlüssel bei Anthropic anlegen',konto:'https://platform.claude.com/spending/billing',
  hinweis:'Der Zugang über einen Schlüssel braucht eigenes Guthaben, mindestens 5 $. Bei Claude Max, Ultra und Team gehört jeden Monat etwas dazu, siehe unten.',
  modelle:[
   {id:'claude-opus-5-6',name:'Claude Opus 5.6',ein:4,aus:20,lesen:.2,text:'Für die meisten Aufgaben die passende Wahl.',suche:true,stufen:ALLE,std:'medium',ersatz:true},
   {id:'claude-sonnet-5-6',name:'Claude Sonnet 5.6',ein:2,aus:10,lesen:.1,text:'Halb so teuer, für alltägliche Fragen.',suche:true,stufen:ALLE,std:'medium',ersatz:true},
   {id:'claude-haiku-5-5',name:'Claude Haiku 5.5',ein:.1,aus:.5,lesen:.01,lang:lang(1e5,.5,2.5,.05),text:'Am günstigsten und schnellsten, für kurze Fragen.',suche:true,stufen:ALLE,std:'medium'},
   {id:'claude-fable-5-2',name:'Claude Fable 5.2',ein:8,aus:40,lesen:.2,text:'Für die schwierigsten Fragen, doppelt so teuer wie Opus.',suche:true,stufen:ALLE,std:'high',ersatz:true}]},
 openai:{name:'ChatGPT',firma:'OpenAI',suche:true,eigen:true,form:'sk-proj-…',
  seite:'https://platform.openai.com/api-keys',seiteText:'Schlüssel bei OpenAI anlegen',konto:'https://platform.openai.com/settings/organization/billing',
  hinweis:'Ein Abo der ChatGPT-App reicht nicht: Der Zugang über einen Schlüssel braucht eigenes Guthaben.',
  modelle:[
   {id:'gpt-6.2-sol',name:'GPT-6.2 Sol',ein:2,aus:10,lesen:.1,lang:lang(272e3,4,15,.2),text:'Für alltägliche Aufgaben die passende Wahl.',suche:true,stufen:ALLE,std:'medium'},
   {id:'gpt-6.3-astra',name:'GPT-6.3 Astra',ein:8,aus:40,lesen:.4,lang:lang(272e3,16,60,.8),text:'Für die schwierigsten Fragen, viermal so teuer wie Sol.',suche:true,stufen:ALLE,std:'medium'},
   {id:'gpt-6.1-terra',name:'GPT-6.1 Terra',ein:1,aus:5,lesen:.05,lang:lang(272e3,2,7.5,.1),text:'Schnell und halb so teuer wie Sol.',suche:true,stufen:ALLE,std:'medium'},
   {id:'gpt-6-luna',name:'GPT-6 Luna',ein:.1,aus:.5,lesen:.01,lang:lang(272e3,.2,.75,.02),text:'Am günstigsten, für kurze Fragen.',suche:true,stufen:ALLE,std:'medium'}]},
 /* Ohne Suche: Google verlangt, dass eine App dazu seine fertigen HTML-Vorschläge zeigt. Fremdes HTML kommt hier nicht auf die Seite. */
 gemini:{name:'Gemini',firma:'Google',suche:false,eigen:true,form:'AIza… oder AQ.…',
  seite:'https://aistudio.google.com/apikey',seiteText:'Schlüssel bei Google anlegen',konto:'https://aistudio.google.com/apikey',
  hinweis:'Einige Modelle gibt es ohne Bezahlung mit begrenzter Zahl von Anfragen. Dann darf Google deine Eingaben zum Verbessern seiner Produkte nutzen, und die Kosten hier sind nur ein Rechenwert. Eine Websuche gibt es hier mit Gemini nicht.',
  modelle:[
   {id:'gemini-helium',name:'Gemini Helium',ein:1.5,aus:7.5,lesen:.075,text:'Für die meisten Aufgaben die passende Wahl.',suche:false,stufen:['low','medium','high','xhigh'],std:'medium'},
   {id:'gemini-4-neon',name:'Gemini 4 Neon',ein:3,aus:15,lesen:.15,text:'Für schwierige Fragen, doppelt so teuer.',suche:false,stufen:['low','medium','high','xhigh'],std:'medium'},
   {id:'gemini-4-carbon',name:'Gemini 4 Carbon',ein:4,aus:20,lesen:.2,text:'Das größte Modell von Google.',suche:false,stufen:['low','medium','high'],std:'medium'},
   {id:'gemini-3.5-flash-lite',name:'Gemini 3.5 Flash-Lite',ein:.3,aus:2.5,lesen:.03,text:'Am günstigsten, für kurze Fragen.',suche:false,stufen:['low','medium','high'],std:'medium'}]},
 openrouter:{name:'OpenRouter',firma:'OpenRouter',suche:true,eigen:true,form:'sk-or-…',
  seite:'https://openrouter.ai/settings/keys',seiteText:'Schlüssel bei OpenRouter anlegen',konto:'https://openrouter.ai/settings/credits',
  hinweis:'Vermittelt Modelle vieler Firmen über einen Schlüssel. Der Planer lässt nur Anbieter zu, die deine Eingaben nicht zum Training speichern. Viele kostenlose Modelle fallen damit weg.',
  modelle:[
   {id:'anthropic/claude-sonnet-5.6',name:'Claude Sonnet 5.6',ein:2,aus:10,lesen:.1,text:'Von Anthropic, für alltägliche Aufgaben.',suche:true,stufen:ALLE,std:'medium'},
   {id:'anthropic/claude-opus-5.6',name:'Claude Opus 5.6',ein:4,aus:20,lesen:.2,text:'Von Anthropic, gründlicher und doppelt so teuer.',suche:true,stufen:ALLE,std:'medium'},
   {id:'openai/gpt-6.3-astra',name:'GPT-6.3 Astra',ein:8,aus:40,lesen:.4,text:'Von OpenAI, für die schwierigsten Fragen.',suche:true,stufen:ALLE,std:'medium'},
   {id:'google/gemini-helium',name:'Gemini Helium',ein:1.5,aus:7.5,lesen:.075,text:'Von Google, für die meisten Aufgaben.',suche:true,stufen:['low','medium','high','xhigh'],std:'medium'},
   {id:'mistralai/mistral-5-flash',name:'Mistral 5 Flash',ein:.105,aus:.3,lesen:null,text:'Von Mistral aus Frankreich, sehr günstig.',suche:true,stufen:['low','medium','high'],std:'medium'}]},
 lokal:{name:'Eigener Rechner',firma:'dein Rechner',suche:false,eigen:true,form:'',
  seite:'https://ollama.com/download',seiteText:'Ollama laden',konto:'',
  hinweis:['Ein Modell auf diesem Gerät, zum Beispiel mit Ollama oder LM Studio. Kostenlos, und nichts verlässt den Rechner. Auf dem Handy geht das nicht.',
   'Der Server muss diese Seite zulassen: bei Ollama mit OLLAMA_ORIGINS, bei LM Studio mit dem Schalter „Enable CORS“.',
   'Stell dort auch „Context length“ auf mindestens 32 000, besser 64 000. Ab Werk ist es oft viel weniger. Dann liest das Modell nur einen Teil deines Plans, ohne es zu sagen.',
   'Chrome, Edge und Firefox fragen beim ersten Mal, ob die Seite auf das Gerät zugreifen darf. Safari sperrt solche Adressen ganz.'],
  modelle:[]},
 /* Nur im Programm für Windows und Linux: programm/claude.js startet das Claude Code, das auf dem Rechner installiert und angemeldet ist.
    Kurznamen statt fester Fassungen, damit neue Modelle ohne neue Fassung des Planers gelten. */
 abo:{name:'Claude-Abo über Claude Code',firma:'Anthropic',suche:true,eigen:false,form:'',
  seite:'https://code.claude.com/docs/de/setup',seiteText:'Anleitung von Anthropic',konto:'https://claude.ai/settings/usage',
  hinweis:'Der Planer arbeitet hier mit Claude Code auf diesem Rechner. Die Fragen zählen zu deinem Claude-Abo, einen Schlüssel brauchst du nicht.',
  modelle:[
   {id:'default',name:'Claude (Vorgabe)',text:'Das Modell, das Claude Code für dein Abo vorsieht.',suche:true,stufen:ALLE,std:'medium'},
   {id:'opus',name:'Claude Opus',text:'Gründlich, verbraucht mehr vom Kontingent.',suche:true,stufen:ALLE,std:'medium'},
   {id:'sonnet',name:'Claude Sonnet',text:'Für alltägliche Fragen.',suche:true,stufen:ALLE,std:'medium'},
   {id:'haiku',name:'Claude Haiku',text:'Am schnellsten, schont das Kontingent.',suche:true,stufen:ALLE,std:'medium'},
   {id:'fable',name:'Claude Fable',text:'Für die schwierigsten Fragen. Kann je nach Abo zusätzliches Guthaben bei Anthropic kosten.',suche:true,stufen:ALLE,std:'high'}]}};
const BRUECKE=typeof Programm==='object'&&Programm.claude||null;
if(!BRUECKE)delete ANB.abo;/* im Browser und am Handy gibt es diesen Weg nicht */
const STUFEN={low:'Schnell',medium:'Mittel',high:'Gründlich',xhigh:'Sehr gründlich'};
/* Nur Preise, keine Vorschläge: Ausweichmodelle, die bei einer Ablehnung einspringen */
const WEITERE={'claude-opus-5-5':{ein:4,aus:20,lesen:.2},'claude-opus-5':{ein:5,aus:25,lesen:.5},'claude-opus-4-8':{ein:5,aus:25,lesen:.5},'claude-sonnet-5-5':{ein:2,aus:10,lesen:.1},'claude-sonnet-5':{ein:2,aus:10,lesen:.2},'claude-fable-5-1':{ein:10,aus:50,lesen:.25}};
/* Aufschlag beim Schreiben in den Zwischenspeicher und Preis je Websuche */
const SCHREIB={claude:1.25,openai:1.25},SUCHE={claude:.01,openai:.01,openrouter:.007};
const WIRT={claude:'https://api.anthropic.com',openai:'https://api.openai.com',gemini:'https://generativelanguage.googleapis.com',openrouter:'https://openrouter.ai'};
const ADRESSE='http://localhost:11434/v1';
const kennt=a=>typeof a==='string'&&hat(ANB,a);

/* ==================== Fehler ==================== */
const fehler=(art,text,mehr)=>Object.assign(Error(text),{art},mehr);
const dollar=n=>n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:n>0&&n<.01?4:2})+'\u00a0$';
/* Aus der Meldung des Anbieters bleibt höchstens ein kurzer Satz: ohne Schlüssel, Kennungen und Adressen */
const kurz=t=>{let s=String(t||'').slice(0,2000);for(const k of Object.values(alleSchluessel()))if(k)s=s.split(k).join('…');
 s=s.replace(/https?:\/\/\S+/g,'').replace(/[^\s"'`]{24,}/g,'…').replace(/\b(sk|AIza|AQ)[-.\w*]{4,}/g,'…').replace(/[\u0000-\u001f\u007f<>]+/g,' ').replace(/\s+/g,' ').trim();
 return s.length>160?s.slice(0,157).replace(/\s\S*$/,'')+' …':s};

/* ==================== Ablage auf diesem Gerät ====================
   Einstellungen und gemerkte Schlüssel in localStorage, nicht gemerkte Schlüssel nur in sessionStorage. */
const NOT={};/* nur wenn der Browser das Speichern verweigert: gilt bis zum Schließen */
const hol=(ort,k)=>{if(hat(NOT,ort+k))return NOT[ort+k];try{return self[ort].getItem(k)||''}catch(_){return''}};
const leg=(ort,k,v)=>{delete NOT[ort+k];try{if(v)self[ort].setItem(k,v);else self[ort].removeItem(k)}catch(_){if(v)NOT[ort+k]=v}};
const objekt=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const lesen=(ort,k)=>{try{const o=JSON.parse(hol(ort,k)||'{}');return objekt(o)?o:{}}catch(_){return{}}};
const okKey=k=>typeof k==='string'&&k.length>=4&&k.length<=1000&&/^[\x21-\x7e]+$/.test(k);
const schluesselIn=o=>{const m={};if(objekt(o.schluessel))for(const a in ANB)if(hat(o.schluessel,a)&&okKey(o.schluessel[a]))m[a]=o.schluessel[a];return m};
const alleSchluessel=()=>({...schluesselIn(lesen('localStorage',SK)),...schluesselIn(lesen('sessionStorage',SK))});
const okModell=m=>typeof m==='string'&&/^[\w.:/@~+-]{1,120}$/.test(m);
const okStufe=s=>ALLE.includes(s);
/* Nur dieser Rechner, denn etwas anderes lässt die Sicherheitsregel der Seite nicht zu */
function okAdresse(t){
 let u;try{u=new URL(/^\w+:\/\//.test(t=String(t||'').trim())?t:'http://'+t)}catch(_){return''}
 if(u.protocol!=='http:'||!['localhost','127.0.0.1'].includes(u.hostname)||u.username||u.password||u.search||u.hash)return'';
 return u.origin+(u.pathname.replace(/\/+$/,'')||'/v1')}
function lies(){
 const o=lesen('localStorage',SK),modell={},preise={};
 for(const a in ANB)if(objekt(o.modell)&&hat(o.modell,a)&&okModell(o.modell[a]))modell[a]=o.modell[a];
 if(objekt(o.preise))for(const m of Object.keys(o.preise).slice(0,20)){const p=o.preise[m];if(okModell(m)&&objekt(p)&&p.ein>=0&&p.aus>=0)preise[m]={ein:+p.ein,aus:+p.aus,lesen:p.lesen>=0&&p.lesen!==null?+p.lesen:null}}
 return{anb:kennt(o.anb)?o.anb:'claude',modell,preise,stufe:okStufe(o.stufe)?o.stufe:'',adresse:okAdresse(o.adresse)||ADRESSE,grenze:o.grenze>0?+o.grenze:0,abo:o.abo===true,schluessel:schluesselIn(o)}}
const schreib=o=>leg('localStorage',SK,J({v:1,...o}));
const modellVon=(S,a=S.anb)=>S.modell[a]||ANB[a].modelle[0]?.id||'';
const bekannt=(a,m)=>ANB[a].modelle.find(x=>x.id===m)||null;
/* Bei selbst eingetragenen Modellen entscheidet der Anbieter */
const kannSuchen=(a,m)=>!!(bekannt(a,m)||ANB[a]).suche;
/* Die gewählte Stufe, notfalls die nächstniedrigere, die das Modell kennt. Unbekannte Modelle bekommen höchstens „high“. */
function stufeFuer(a,m,s){
 const B=bekannt(a,m),l=B?.stufen||['low','medium','high'];s=s||B?.std||'medium';
 for(let i=RANG.indexOf(s);i>=0;i--)if(l.includes(RANG[i]))return RANG[i];return l[0]}
/* Preise aus der zuletzt geholten Liste (OpenRouter), damit auch selbst gewählte Modelle einen Preis haben */
let LISTENPREIS={};
const merkePreis=S=>{const m=modellVon(S,'openrouter'),p=hat(LISTENPREIS,m)?LISTENPREIS[m]:null;if(p&&!bekannt('openrouter',m))S.preise={[m]:p}};
const HOERER=new Set();
const melden=()=>HOERER.forEach(f=>{try{f()}catch(e){console.error(e)}});
addEventListener('storage',e=>{if(e.key===SK||e.key===NK||e.key===null)melden()});

/* ---- Verbrauch ---- je Monat auf diesem Gerät, die letzten 13 Monate */
const monat=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const pos=v=>v>0&&isFinite(v)?+v:0;
function verbrauchAlle(){const o=lesen('localStorage',NK),r={};for(const m of Object.keys(o).filter(m=>/^\d{4}-\d\d$/.test(m)&&objekt(o[m])).sort().slice(-13))r[m]={rufe:pos(o[m].rufe),ein:pos(o[m].ein),aus:pos(o[m].aus),kosten:pos(o[m].kosten),offen:pos(o[m].offen)};return r}
const verbrauch=()=>{const m=monat();return{monat:m,rufe:0,ein:0,aus:0,kosten:0,offen:0,...verbrauchAlle()[m]}};
function zaehle(n){
 const alle=verbrauchAlle(),{monat:m,...v}=verbrauch();
 v.rufe++;v.ein+=n.ein;v.aus+=n.aus;if(n.kosten===null)v.offen++;else v.kosten=Math.round((v.kosten+n.kosten)*1e6)/1e6;
 alle[m]=v;for(const k of Object.keys(alle).sort().slice(0,-13))delete alle[k];
 leg('localStorage',NK,J(alle));melden()}
const preis=(a,m,S=lies())=>{const p=bekannt(a,m)||(a==='claude'&&hat(WEITERE,m)?WEITERE[m]:null)||(a==='openrouter'&&hat(S.preise,m)?S.preise[m]:null);return p&&p.ein!=null?p:null};
/* n: ein (alles, auch aus dem Zwischenspeicher), lesen, schreiben, aus, suchen */
function kosten(a,m,n){
 if(a==='lokal'||a==='abo')return 0;const p=preis(a,m);if(!p)return null;
 const q=p.lang&&n.ein>p.lang.ab?p.lang:p,neu=Math.max(0,n.ein-n.lesen-n.schreiben);
 return(neu*q.ein+n.lesen*(q.lesen??q.ein)+n.schreiben*q.ein*(SCHREIB[a]||1)+n.aus*q.aus)/1e6+n.suchen*(SUCHE[a]||0)}
/* Faustwert für deutschen Text, für die Schätzung vor dem Senden und nach einem Abbruch */
const tokens=(a,zeichen)=>Math.ceil(zeichen/(a==='claude'||a==='abo'?2.6:3.2));
function schaetze({zeichen=0,aus=1500}={}){const S=lies(),m=modellVon(S),ein=tokens(S.anb,zeichen);return{ein,aus,kosten:kosten(S.anb,m,{ein,aus,lesen:0,schreiben:0,suchen:0})}}

/* ==================== Einstellungen ==================== */
const NACHBAR={'sk-ant-':'claude','sk-or-':'openrouter','AIza':'gemini','AQ.':'gemini','sk-':'openai'};
const erkenne=key=>{const k=String(key||'').trim();for(const v in NACHBAR)if(k.startsWith(v))return NACHBAR[v];return''};
function stand(){
 const S=lies(),K=alleSchluessel(),a=S.anb,m=modellVon(S),h={},ende={};
 if(a==='abo'&&!ABO.stand)aboStand();
 for(const x in ANB){h[x]=x==='lokal'?!!modellVon(S,x):x==='abo'?aboDa(S):!!K[x];ende[x]=(K[x]||'').length>12?K[x].slice(-4):''}
 return{bereit:h[a]&&!!m,anb:a,modell:m,stufe:stufeFuer(a,m,S.stufe),suche:kannSuchen(a,m),adresse:S.adresse,merken:!K[a]||!!S.schluessel[a],hat:h,ende,grenze:S.grenze,verbrauch:verbrauch(),abo:BRUECKE?{...ABO.stand,geprueft:!!ABO.stand,kontingent:ABO.grenze,zahlt:ABO.zahlt}:null}}
function waehle(o={}){
 const S=lies();
 if(o.anb!==undefined){if(!kennt(o.anb))throw fehler('anfrage','Diesen Anbieter kennt der Planer nicht.');S.anb=o.anb}
 if(o.modell!==undefined){const m=String(o.modell||'').trim();if(!m)delete S.modell[S.anb];else if(!okModell(m))throw fehler('modell','Dieser Modellname enthält Zeichen, die es dort nicht gibt.');else S.modell[S.anb]=m}
 if(o.stufe!==undefined){if(o.stufe&&!okStufe(o.stufe))throw fehler('anfrage','Diese Stufe gibt es nicht.');S.stufe=o.stufe||''}
 if(o.adresse!==undefined){const u=okAdresse(o.adresse||ADRESSE);if(!u)throw fehler('anfrage','Die Adresse muss mit http://localhost oder http://127.0.0.1 beginnen. Andere Rechner sperrt die Sicherheitsregel dieser Seite.');S.adresse=u}
 if(o.grenze!==undefined){const g=+String(o.grenze||0).replace(',','.');if(!(g>=0&&g<=1e5))throw fehler('anfrage','Das Limit im Monat muss eine Zahl ab 0 sein.');S.grenze=g}
 merkePreis(S);schreib(S);melden()}
/* ---- Claude Code auf diesem Rechner ---- Ob es da und angemeldet ist, weiß nur das Programm. Gemerkt wird davon ein Ja oder Nein, damit die Seite beim Start nicht flackert. */
const ABO={stand:null,grenze:null,zahlt:'',laeuft:null};
const aboDa=S=>ABO.stand?!!ABO.stand.angemeldet&&!ABO.stand.fehler:S.abo;
function aboStand({frisch=false}={}){
 if(!BRUECKE)return Promise.resolve(null);if(ABO.laeuft&&!frisch)return ABO.laeuft;
 const l=ABO.laeuft=BRUECKE.stand({frisch}).catch(e=>{console.error(e);return{da:false,angemeldet:false,grund:'kaputt',fehler:'Das Programm konnte nicht nach Claude Code sehen. Starte Kairos neu.'}}).then(s=>{if(ABO.laeuft===l)ABO.laeuft=null;setzAbo({...s});return ABO.stand});
 return l}
function setzAbo(s){
 if(s.grenze)ABO.grenze=s.grenze;if(s.zahlt)ABO.zahlt=s.zahlt;delete s.grenze;delete s.zahlt;ABO.stand=s;
 const S=lies(),da=aboDa(S);if(S.abo!==da){S.abo=da;schreib(S)}melden()}
function putzKey(a,key){
 const k=String(key??'').trim();
 if(!k)throw fehler('schluessel','Trage zuerst einen Schlüssel ein.');
 if(/\s/.test(k))throw fehler('schluessel','Im Schlüssel steckt ein Leerzeichen oder ein Zeilenumbruch. Kopiere ihn noch einmal ganz und ohne Umbruch.');
 if(!okKey(k)||k.length<(a==='lokal'?4:12))throw fehler('schluessel','Das ist kein vollständiger Schlüssel. Kopiere ihn noch einmal ganz, ohne Text davor oder danach.');
 const e=erkenne(k);
 if(a!=='lokal'&&e&&e!==a)throw fehler('schluessel',`Das ist ein Schlüssel für ${ANB[e].name}, nicht für ${ANB[a].name}. Er wurde nicht gespeichert.`,{gehoert:e});
 return k}
function ablegen(a,k,merken){
 const S=lies(),T=lesen('sessionStorage',SK),t=schluesselIn(T);delete S.schluessel[a];delete t[a];
 if(k)(merken?S.schluessel:t)[a]=k;
 schreib(S);leg('sessionStorage',SK,Object.keys(t).length?J({schluessel:t}):'')}
function schluessel(a,key,{merken=true}={}){
 if(!kennt(a))throw fehler('anfrage','Diesen Anbieter kennt der Planer nicht.');
 ablegen(a,putzKey(a,key),merken);if(!stand().bereit){const S=lies();S.anb=a;schreib(S)}melden()}
function weg(a){if(kennt(a)){ablegen(a,'',true);melden()}}
function vergiss(){for(const o of['localStorage','sessionStorage'])for(const k of[SK,NK])leg(o,k,'');melden()}
/* Für ein zweites Gerät. Das Ergebnis enthält Schlüssel und wird sofort verschlüsselt (js/geraete.js).
   Claude Code gibt es nur auf diesem Rechner. Das andere Gerät bekommt dafür den Anbieter, für den ein Schlüssel da ist. */
function exportiere(){const S=lies(),K=alleSchluessel();delete S.modell.abo;return{anb:S.anb==='abo'?Object.keys(K)[0]||'claude':S.anb,modell:{...S.modell},stufe:S.stufe,adresse:S.adresse,grenze:S.grenze,schluessel:alleSchluessel()}}
function importiere(o){
 if(!objekt(o))throw fehler('anfrage','Diese Angaben zur KI sind nicht lesbar.');
 const S=lies();
 if(kennt(o.anb))S.anb=o.anb;
 if(okModell(o.modell))S.modell[S.anb]=o.modell;else if(objekt(o.modell))for(const a in ANB)if(hat(o.modell,a)&&okModell(o.modell[a]))S.modell[a]=o.modell[a];
 if(okStufe(o.stufe))S.stufe=o.stufe;if(okAdresse(o.adresse))S.adresse=okAdresse(o.adresse);if(o.grenze>=0&&o.grenze<=1e5)S.grenze=+o.grenze;
 for(const[a,k]of Object.entries(schluesselIn(o)))try{S.schluessel[a]=putzKey(a,k)}catch(_){}
 schreib(S);melden()}

/* ==================== Schema ====================
   Alle Anbieter verstehen nur einen Teil von JSON Schema. Was sie nicht prüfen, steht danach als Satz in der Beschreibung.
   pflicht: Jedes Feld ist Pflicht und darf dafür null sein (so verlangt es OpenAI). Die null fällt beim Lesen wieder weg. */
const FORMATE=['date-time','time','date','duration','email','hostname','ipv4','ipv6','uuid'];
const nullbar=s=>s.anyOf?{...s,anyOf:[...s.anyOf,{type:'null'}]}:s.const!==undefined||s.$ref||!s.type?{anyOf:[s,{type:'null'}]}:{...s,type:[].concat(s.type,'null'),...(s.enum?{enum:[...s.enum,null]}:{})};
const darfNull=s=>!objekt(s)||[].concat(s.type||[]).includes('null')||(s.anyOf||[]).some(darfNull)||(s.enum||[]).includes(null);
function putz(s,pflicht){
 if(!objekt(s))return{type:'string'};
 const o={},satz=[];for(const k of['type','enum','const','$ref'])if(s[k]!==undefined)o[k]=s[k];
 if(FORMATE.includes(s.format))o.format=s.format;
 const spanne=(a,b,w)=>{if(a!==undefined&&b!==undefined)satz.push(a+' bis '+b+w);else if(a!==undefined)satz.push('mindestens '+a+w);else if(b!==undefined)satz.push('höchstens '+b+w)};
 spanne(s.minimum,s.maximum,'');spanne(s.minLength,s.maxLength,' Zeichen');spanne(s.minItems,s.maxItems,' Einträge');if(s.pattern)satz.push('Muster '+s.pattern);
 const d=[s.description,satz.length?'('+satz.join(', ')+')':''].filter(Boolean).join(' ');if(d)o.description=d;
 for(const k of['anyOf','allOf'])if(Array.isArray(s[k]))o[k]=s[k].map(x=>putz(x,pflicht));
 if(objekt(s.$defs)){o.$defs={};for(const k in s.$defs)o.$defs[k]=putz(s.$defs[k],pflicht)}
 if(s.items)o.items=putz(s.items,pflicht);
 if(objekt(s.properties)||[].concat(s.type||[]).includes('object')){
  const muss=Array.isArray(s.required)?s.required:[];o.properties={};
  for(const k in s.properties||{}){const x=putz(s.properties[k],pflicht);o.properties[k]=pflicht&&!muss.includes(k)&&!darfNull(s.properties[k])?nullbar(x):x}
  o.required=pflicht?Object.keys(o.properties):muss.filter(k=>hat(o.properties,k));o.additionalProperties=false}
 return o}
/* Freie Felder (Objekte ohne feste Namen) gehen nicht im strengen Modus */
const streng=s=>!objekt(s)||(!([].concat(s.type||[]).includes('object')&&(!objekt(s.properties)||(s.additionalProperties!==undefined&&s.additionalProperties!==false)))&&[...Object.values(s.properties||{}),...(s.items?[s.items]:[]),...(s.anyOf||[]),...(s.allOf||[]),...Object.values(s.$defs||{})].every(streng));
const schema=(s,pflicht)=>streng(s)?putz(s,pflicht):s;
function ohneNull(v,s){
 if(Array.isArray(v))return v.map(x=>ohneNull(x,s?.items));if(!objekt(v))return v;
 const o={};for(const k of Object.keys(v)){const f=objekt(s?.properties)&&hat(s.properties,k)?s.properties[k]:null;if(v[k]===null&&f&&!darfNull(f))continue;if(k!=='__proto__')o[k]=ohneNull(v[k],f)}return o}
/* Schwache Modelle packen JSON gern in einen Codeblock oder schreiben einen Satz davor */
function jsonAus(t){for(const s of[t,t.replace(/^[\s\S]*?```(?:json)?\s*/i,'').replace(/```[\s\S]*$/,''),t.slice(t.indexOf('{'),t.lastIndexOf('}')+1)])try{const o=JSON.parse(s);if(o&&typeof o==='object')return o}catch(_){}return null}
function eingabe(t){if(!String(t||'').trim())return{ein:{}};try{const o=JSON.parse(t);if(objekt(o))return{ein:o}}catch(_){}return{ein:null,fehler:'Die Angaben zum Werkzeug waren unvollständig oder kein gültiges JSON.'}}

/* ==================== Lesen des Datenstroms ====================
   Ereignisse nach dem Standard „Server-Sent Events“. Stücke dürfen überall getrennt sein, auch zwischen CR und LF. */
function sse(f){
 let rest='',ab=0,daten=[],art='';
 const zeile=z=>{
  if(!z){if(daten.length)f(art||'message',daten.join('\n'));daten=[];art='';return}
  if(z[0]===':')return;
  const i=z.indexOf(':'),name=i<0?z:z.slice(0,i);let w=i<0?'':z.slice(i+1);if(w[0]===' ')w=w.slice(1);
  if(name==='data')daten.push(w);else if(name==='event')art=w};
 return{
  gib(t){rest+=t;let von=0;const R=/\r\n|\n|\r/g;R.lastIndex=ab;
   for(let m;(m=R.exec(rest));){if(m[0]==='\r'&&R.lastIndex===rest.length)break;zeile(rest.slice(von,m.index));von=R.lastIndex}
   rest=rest.slice(von);ab=Math.max(0,rest.length-1)},
  ende(){if(rest)zeile(rest.replace(/\r$/,''));rest='';ab=0;if(daten.length)zeile('')}}}

/* Zwischenstand einer Antwort, für alle Anbieter gleich */
const neu=()=>({text:'',rufe:[],quellen:[],funde:[],suchen:[],ende:'',grund:'',roh:null,fertig:false,inhalt:false,nutzung:null,luecke:false});
const zahl=v=>Number.isFinite(+v)&&+v>0?+v:0;
const okLink=u=>typeof u==='string'&&u.length<2000&&/^https?:\/\/[^\s"'<>]+$/i.test(u);
const quelle=(l,url,titel)=>{if(okLink(url)&&l.length<60&&!l.some(q=>q.url===url))l.push({titel:String(titel||'').replace(/[\u0000-\u001f\u007f]+/g,' ').trim().slice(0,200)||new URL(url).hostname.replace(/^www\./,''),url})};
const sucht=(Z,C,q)=>{q=String(q||'').replace(/\s+/g,' ').trim().slice(0,300);if(q&&!Z.suchen.includes(q))Z.suchen.push(q);C.stand('sucht',q)};
/* Zwischen zwei Textstücken lag ein Werkzeug oder eine Suche: Absatz dazwischen */
function schreibt(Z,C,t){if(!t)return;if(Z.luecke&&Z.text&&!/\n\s*$/.test(Z.text))Z.text+='\n\n';Z.luecke=false;Z.inhalt=true;Z.text+=t;C.stand('schreibt','');C.text(Z.text)}
const ruf=(Z,id,name,t)=>{const r={id:String(id||''),name:String(name||''),...(typeof t==='string'?eingabe(t):{ein:objekt(t)?t:{}})};Z.rufe.push(r);return r};
const werkzeug=(Z,C,name)=>{Z.inhalt=Z.luecke=true;C.stand('werkzeug',String(name||''))};
const denkt=(Z,C)=>{Z.inhalt=true;C.stand('denkt','')};

/* ==================== Die Wege zu den Anbietern ====================
   Jeder Weg: kopf(C) Kopfzeilen, ziel(C) Adresse, bau(C) Anfrage, dazu für den Verlauf du/ki/antwort/roh → Liste von Nachrichten,
   und lies(C) → {Z,ereignis(o)}. C.schlicht: zweiter Versuch ohne Zusätze, wenn der Anbieter die Anfrage nicht versteht. */
/* Strenger Modus: Die Angaben passen sicher zum Schema. Manche Schemas sind dem Anbieter dafür zu groß (C.locker), dann prüft nur noch der Empfänger. */
const fest=(C,w)=>!C.schlicht&&!C.locker&&streng(w.form);
const HINTER={minimal:2e3,low:4e3,medium:12e3,high:24e3,xhigh:4e4,max:64e3};
/* Das Nachdenken zählt bei allen Anbietern zur Obergrenze. max meint die Antwort, der Platz zum Denken kommt dazu.
   Ein Vorschlag mit 80 Zeilen braucht rund 8000 Token. Anthropic rät bei festen Formen zum Doppelten. Bezahlt wird nur, was wirklich kommt. */
const obergrenze=(C,deckel)=>Math.min(deckel,(C.max||16e3)+HINTER[C.stufe],C.schlicht?16e3:1/0);
const systemText=C=>[C.system,C.form&&C.schlicht?'Antworte nur mit einem JSON-Objekt nach diesem Schema, ohne Text davor oder danach:\n'+J(C.form.schema):''].filter(Boolean).join('\n\n');
const WEG={};

/* ---- Claude: Messages API ---- */
WEG.claude={
 ziel:()=>WIRT.claude+'/v1/messages',
 kopf:C=>({'x-api-key':C.key,'anthropic-version':'2026-10-21','anthropic-dangerous-direct-browser-access':'true',...(C.ersatz?{'anthropic-beta':'server-side-fallback-2026-07-01'}:{})}),
 du:t=>[{role:'user',content:[{type:'text',text:t}]}],
 ki:(t,rufe)=>[{role:'assistant',content:[...(t?[{type:'text',text:t}]:[]),...rufe.map(r=>({type:'tool_use',id:r.id,name:r.name,input:r.ein||{}}))]}],
 antwort:l=>[{role:'user',content:l.map(a=>({type:'tool_result',tool_use_id:a.id,content:a.text,...(a.fehler?{is_error:true}:{})}))}],
 roh:teile=>teile.filter(t=>t.length).map(content=>({role:'assistant',content})),
 werkzeuge:C=>[...C.werkzeuge.map(w=>({name:w.name,description:w.text,input_schema:schema(w.form),...(fest(C,w)?{strict:true}:{})})),
  ...(C.suche?[{type:'web_search_20260318',name:'web_search',max_uses:C.suche,allowed_callers:['direct']}]:[])],
 bau(C){const B=bekannt('claude',C.modell),W=this.werkzeuge(C),sy=systemText(C),s=C.schlicht;C.ersatz=!s&&!!B?.ersatz;
  return{model:C.modell,max_tokens:obergrenze(C,128e3),stream:true,...(s?{}:{cache_control:{type:'ephemeral'}}),
   ...(sy?{system:[{type:'text',text:sy,...(s?{}:{cache_control:{type:'ephemeral'}})}]}:{}),...(W.length?{tools:W}:{}),messages:C.nachrichten,
   ...(s?{}:{output_config:{effort:C.stufe,...(C.form?{format:{type:'json_schema',schema:schema(C.form.schema)}}:{})}}),...(C.ersatz?{fallbacks:'default'}:{}),...(C.behaelter?{container:C.behaelter}:{})}},
 lies(C){const Z=neu(),B=[],P=[],u={};
  const schliesse=i=>{const b=B[i];if(!b||P[i]===undefined)return;const t=P[i];P[i]=undefined;
   if(b.type==='tool_use'){const r=ruf(Z,b.id,b.name,t);b.input=r.ein||{INVALID_JSON:t.slice(0,2000)}}
   else{b.input=eingabe(t).ein||{};if(b.name==='web_search')sucht(Z,C,b.input.query)}};
  return{Z,ereignis(o){
   if(o.type==='message_start'){Object.assign(u,o.message?.usage);Z.modell=o.message?.model;if(o.message?.container?.id)C.behaelter=o.message.container.id}
   else if(o.type==='content_block_start'){const b=B[o.index]={...o.content_block};
    if(b.type==='text'){if(b.text)schreibt(Z,C,b.text)}
    else if(b.type==='tool_use'){P[o.index]='';werkzeug(Z,C,b.name)}
    else if(b.type==='server_tool_use'){P[o.index]=b.input&&Object.keys(b.input).length?J(b.input):'';Z.inhalt=Z.luecke=true;C.stand('sucht','')}
    else if(b.type==='web_search_tool_result'){Z.luecke=true;for(const q of Array.isArray(b.content)?b.content:[])quelle(Z.funde,q?.url,q?.title)}
    else if(b.type==='thinking')denkt(Z,C);else{Z.inhalt=true;if(b.type==='fallback'&&b.to?.model)Z.modell=b.to.model}}
   else if(o.type==='content_block_delta'){const b=B[o.index],d=o.delta||{};if(!b)return;
    if(d.type==='text_delta'){b.text=(b.text||'')+d.text;schreibt(Z,C,d.text)}
    else if(d.type==='input_json_delta')P[o.index]=(P[o.index]||'')+(d.partial_json||'');
    else if(d.type==='thinking_delta')b.thinking=(b.thinking||'')+(d.thinking||'');
    else if(d.type==='signature_delta')b.signature=(b.signature||'')+(d.signature||'');
    else if(d.type==='citations_delta'&&d.citation){(b.citations=b.citations||[]).push(d.citation);quelle(Z.quellen,d.citation.url,d.citation.title)}}
   else if(o.type==='content_block_stop')schliesse(o.index);
   else if(o.type==='message_delta'){for(const k in o.usage||{})if(o.usage[k]!=null)u[k]=o.usage[k];if(o.delta?.container?.id)C.behaelter=o.delta.container.id;
    if(o.delta?.stop_reason){Z.ende={end_turn:'fertig',stop_sequence:'fertig',tool_use:'werkzeug',max_tokens:'laenge',model_context_window_exceeded:'laenge',pause_turn:'pause',refusal:'abgelehnt',schema_enforcement_failed:'schema'}[o.delta.stop_reason]||'fertig';
     if(Z.ende==='abgelehnt')Z.grund=abgelehnt('claude',o.delta.stop_details?.category)}}
   else if(o.type==='message_stop'){Z.fertig=true;this.schluss()}},
  schluss(){B.forEach((_,i)=>schliesse(i));this.nutzung();
   /* Hat ein anderes Modell übernommen, dürfen Gedanken und Aufrufe von davor nicht zurückgeschickt werden */
   const l=B.filter(Boolean),g=l.map(b=>b.type).lastIndexOf('fallback'),paar=new Set(l.map(b=>b.tool_use_id));
   if(g>=0){const alt=new Set(l.slice(0,g).filter(b=>b.type==='tool_use').map(b=>b.id));Z.rufe=Z.rufe.filter(r=>!alt.has(r.id))}
   Z.roh=l.filter((b,i)=>!(b.type==='text'&&!b.text)&&(i>=g||!(['thinking','redacted_thinking','tool_use'].includes(b.type)||(b.type==='server_tool_use'&&!paar.has(b.id)))))},
  nutzung(){if(u.input_tokens===undefined)return;
   const n=x=>({ein:zahl(x.input_tokens)+zahl(x.cache_read_input_tokens)+zahl(x.cache_creation_input_tokens),lesen:zahl(x.cache_read_input_tokens),schreiben:zahl(x.cache_creation_input_tokens),aus:zahl(x.output_tokens),suchen:zahl(x.server_tool_use?.web_search_requests)});
   Z.nutzung=n(u);const it=Array.isArray(u.iterations)?u.iterations:[];
   /* Jeder Versuch hat seinen eigenen Preis. Suchen stehen nur in der Summe. */
   if(it.length>1&&it.every(x=>x.model)){const k=it.map(x=>kosten('claude',x.model,{...n(x),suchen:0}));Z.nutzung.kosten=k.includes(null)?null:k.reduce((a,b)=>a+b,0)+Z.nutzung.suchen*SUCHE.claude}}}}};

/* ---- ChatGPT: Responses API, ohne Speicherung beim Anbieter ---- */
WEG.openai={
 ziel:()=>WIRT.openai+'/v1/responses',
 kopf:C=>({Authorization:'Bearer '+C.key}),
 du:t=>[{role:'user',content:t}],
 ki:(t,rufe,C)=>[...(t?[{role:'assistant',content:t,...(C.schlicht?{}:{phase:rufe.length?'commentary':'final_answer'})}]:[]),...rufe.map(r=>({type:'function_call',call_id:r.id,name:r.name,arguments:J(r.ein||{})}))],
 antwort:l=>l.map(a=>({type:'function_call_output',call_id:a.id,output:(a.fehler?'Fehler: ':'')+a.text})),
 roh:teile=>teile.flat(),
 werkzeuge:C=>[...C.werkzeuge.map(w=>{const s=fest(C,w);return{type:'function',name:w.name,description:w.text,parameters:schema(w.form,s),strict:s}}),...(C.suche?[{type:'web_search'}]:[])],
 bau(C){const W=this.werkzeuge(C),sy=systemText(C),s=C.schlicht;
  return{model:C.modell,stream:true,store:false,max_output_tokens:obergrenze(C,128e3),...(sy?{instructions:sy}:{}),input:C.nachrichten,...(W.length?{tools:W}:{}),
   ...(C.suche?{max_tool_calls:C.suche}:{}),...(s?{}:{reasoning:{effort:C.stufe},include:['reasoning.encrypted_content',...(C.suche?['web_search_call.action.sources']:[])]}),
   ...(C.form&&!s?{text:{format:{type:'json_schema',name:C.form.name,schema:schema(C.form.schema,true),strict:streng(C.form.schema)}}}:{})}},
 lies(C){const Z=neu(),O=[];let nein='',suchen=0;
  return{Z,ereignis(o){
   if(o.type==='response.output_item.added'){const t=o.item?.type;if(t==='reasoning')denkt(Z,C);else if(t==='function_call')werkzeug(Z,C,o.item.name);else if(t==='web_search_call'){Z.inhalt=Z.luecke=true;C.stand('sucht','')}else if(t==='message'&&Z.text)Z.luecke=true}
   else if(o.type==='response.output_text.delta')schreibt(Z,C,o.delta);
   else if(o.type==='response.refusal.delta'){Z.inhalt=true;nein+=o.delta||''}
   else if(o.type==='response.output_item.done'){O[o.output_index]=o.item;if(o.item?.type==='web_search_call'&&o.item.action)for(const q of o.item.action.queries||[o.item.action.query])sucht(Z,C,q)}
   else if(o.type==='response.failed')throw deute('openai',0,{error:o.response?.error||{}});
   else if(o.type==='response.completed'||o.type==='response.incomplete'){
    const r=o.response||{},l=Array.isArray(r.output)&&r.output.length?r.output:O.filter(Boolean),u=r.usage;Z.fertig=true;
    for(const x of l){
     if(x.type==='function_call')ruf(Z,x.call_id,x.name,x.arguments||'');
     else if(x.type==='web_search_call'){if(!x.action||x.action.type==='search')suchen++;for(const q of x.action?.sources||[])quelle(Z.funde,q?.url,q?.title);for(const q of x.action?.queries||[])if(!Z.suchen.includes(q))Z.suchen.push(String(q).slice(0,300))}
     else if(x.type==='message')for(const c of x.content||[]){if(c.type==='refusal')nein=c.refusal||nein||' ';for(const a of c.annotations||[])if(a.type==='url_citation')quelle(Z.quellen,a.url,a.title)}}
    if(u)Z.nutzung={ein:zahl(u.input_tokens),lesen:zahl(u.input_tokens_details?.cached_tokens),schreiben:zahl(u.input_tokens_details?.cache_write_tokens),aus:zahl(u.output_tokens),suchen};
    const w=r.incomplete_details?.reason;
    Z.ende=nein||w==='content_filter'?'abgelehnt':o.type==='response.incomplete'||r.status==='incomplete'?'laenge':Z.rufe.length?'werkzeug':'fertig';
    if(Z.ende==='abgelehnt')Z.grund=abgelehnt('openai');Z.roh=l}},
  schluss(){}}}};

/* ---- Gemini: generateContent. Die neuere Interactions API speichert von sich aus beim Anbieter, dieser Weg nicht. ---- */
const KEINE_ID='ohne_',ERSATZ_SIGNATUR='skip_thought_signature_validator';/* laut Google für Aufrufe, die nicht von diesem Modell stammen */
WEG.gemini={
 ziel:C=>WIRT.gemini+'/v1beta/models/'+encodeURIComponent(C.modell.replace(/^models\//,''))+':streamGenerateContent?alt=sse',
 kopf:C=>({'x-goog-api-key':C.key}),
 du:t=>[{role:'user',parts:[{text:t}]}],
 ki:(t,rufe)=>[{role:'model',parts:[...(t?[{text:t}]:[]),...rufe.map((r,i)=>({functionCall:{...(r.id.startsWith(KEINE_ID)?{}:{id:r.id}),name:r.name,args:r.ein||{}},...(i?{}:{thoughtSignature:ERSATZ_SIGNATUR})}))]}],
 antwort:l=>[{role:'user',parts:l.map(a=>({functionResponse:{...(a.id.startsWith(KEINE_ID)?{}:{id:a.id}),name:a.name,response:a.fehler?{error:a.text}:{result:a.text}}}))}],
 roh:teile=>teile.map(parts=>({role:'model',parts})),
 werkzeuge:C=>[...(C.werkzeuge.length?[{functionDeclarations:C.werkzeuge.map(w=>({name:w.name,description:w.text,parametersJsonSchema:schema(w.form)}))}]:[])],
 bau(C){const W=this.werkzeuge(C),s=C.schlicht,sy=systemText(C);
  return{...(sy?{systemInstruction:{parts:[{text:sy}]}}:{}),contents:C.nachrichten,...(W.length?{tools:W}:{}),
   ...(C.werkzeuge.length?{toolConfig:{functionCallingConfig:{mode:s?'AUTO':'VALIDATED'}}}:{}),
   generationConfig:{maxOutputTokens:obergrenze(C,65536),...(s?{}:{thinkingConfig:{thinkingLevel:C.stufe.toUpperCase(),includeThoughts:true}}),
    ...(C.form&&!s?{responseFormat:{text:{mimeType:'APPLICATION_JSON',schema:schema(C.form.schema)}}}:{})}}},
 lies(C){const Z=neu(),T=[];
  return{Z,ereignis(o){
   const c=o.candidates?.[0],u=o.usageMetadata;
   if(o.promptFeedback?.blockReason){Z.fertig=true;Z.ende='abgelehnt';Z.grund=abgelehnt('gemini')}
   for(const p of c?.content?.parts||[]){
    if(p.thought){denkt(Z,C);if(p.thoughtSignature)T.push(p);continue}
    if(p.functionCall){const f=p.functionCall;werkzeug(Z,C,f.name);ruf(Z,f.id||KEINE_ID+C.nummer++,f.name,f.args)}
    if(typeof p.text==='string')schreibt(Z,C,p.text);
    if(p.text===''&&!p.thoughtSignature)continue;
    const v=T[T.length-1];
    /* Teile mit Signatur bleiben für sich, reiner Text wird zusammengezogen */
    if(typeof p.text==='string'&&!p.thoughtSignature&&v&&typeof v.text==='string'&&!v.thoughtSignature&&!v.thought)v.text+=p.text;else T.push({...p})}
   if(u)Z.nutzung={ein:zahl(u.promptTokenCount),lesen:zahl(u.cachedContentTokenCount),schreiben:0,aus:zahl(u.candidatesTokenCount)+zahl(u.thoughtsTokenCount),suchen:0};
   if(c?.finishReason&&c.finishReason!=='FINISH_REASON_UNSPECIFIED'){const r=c.finishReason;Z.fertig=true;
    Z.ende=r==='STOP'?(Z.rufe.length?'werkzeug':'fertig'):['MAX_TOKENS','CONTINUATION','TOO_MANY_TOOL_CALLS'].includes(r)?'laenge':/^(MALFORMED|UNEXPECTED|MISSING)/.test(r)?'schema':'abgelehnt';
    if(Z.ende==='abgelehnt')Z.grund=r==='RECITATION'?'Google hat die Antwort gestoppt, weil sie einem fremden Text zu ähnlich war. Frage etwas anders.':abgelehnt('gemini')}},
  schluss(){Z.roh=T;if(Z.ende==='fertig'&&Z.rufe.length)Z.ende='werkzeug'}}}};

/* ---- OpenRouter und eigener Rechner: Chat Completions ----
   Mistral verlangt nach der Antwort eines Werkzeugs erst wieder das Modell und Kennungen aus genau neun Buchstaben oder Ziffern. Vorlagen mancher Modelle auf dem eigenen Rechner sind bei der Reihenfolge ebenso streng. */
const mistral=C=>/^mistralai\//.test(C.modell),kennung=(C,i)=>mistral(C)&&!/^[A-Za-z0-9]{9}$/.test(i)?misch(9,i).toString(36).padStart(9,'0'):i;
const chat=anb=>({
 ziel:C=>(anb==='lokal'?C.adresse:WIRT.openrouter+'/api/v1')+'/chat/completions',
 kopf:C=>C.key?{Authorization:'Bearer '+C.key}:{},
 du:t=>[{role:'user',content:t}],
 ki:(t,rufe,C)=>[{role:'assistant',content:t||null,...(rufe.length?{tool_calls:rufe.map(r=>({id:kennung(C,r.id),type:'function',function:{name:r.name,arguments:J(r.ein||{})}}))}:{})}],
 zwischen:C=>anb==='lokal'||mistral(C)?[{role:'assistant',content:'Das liegt jetzt bei dir.'}]:[],
 antwort:(l,C)=>l.map(a=>({role:'tool',tool_call_id:kennung(C,a.id),content:(a.fehler?'Fehler: ':'')+a.text})),
 roh:(teile,C)=>mistral(C)?teile.map(m=>m.tool_calls?{...m,tool_calls:m.tool_calls.map(r=>({...r,id:kennung(C,r.id)}))}:m):teile,
 /* Claude und GPT suchen mit ihrer eigenen Suche, alle anderen fest mit Exa. So kommt nie die Suche von Google zum Zug, die eigene Pflichten hat. */
 werkzeuge:C=>[...C.werkzeuge.map(w=>({type:'function',function:{name:w.name,description:w.text,parameters:schema(w.form)}})),...(C.suche?[{type:'openrouter:web_search',parameters:{...(/^(anthropic|openai)\//.test(C.modell)?{}:{engine:'exa'}),max_results:5,max_uses:C.suche}}]:[])],
 bau(C){const W=this.werkzeuge(C),sy=systemText(C),s=C.schlicht,or=anb==='openrouter',form=C.form&&!s;
  /* Claude legt nur dort im Zwischenspeicher ab, wo eine Marke steht. Die anderen Modelle machen das von selbst. */
  const S=sy?[{role:'system',content:or&&C.modell.startsWith('anthropic/')&&!s?[{type:'text',text:sy,cache_control:{type:'ephemeral'}}]:sy}]:[];
  return{model:C.modell,messages:[...S,...C.nachrichten],stream:true,...(W.length?{tools:W}:{}),
   ...(or?{max_completion_tokens:obergrenze(C,64e3),...(C.suche?{max_tool_calls:C.suche}:{}),provider:{data_collection:'deny',...(form?{require_parameters:true}:{})},...(s?{}:{reasoning:{effort:C.stufe}})}:{stream_options:{include_usage:true},...(C.max?{max_tokens:obergrenze(C,128e3)}:{})}),
   ...(form?{response_format:{type:'json_schema',json_schema:{name:C.form.name,strict:true,schema:schema(C.form.schema,true)}}}:{})}},
 lies(C){const Z=neu(),R=[],D=[];let u=null,grund='',nein='',offen='';
  /* Manche Modelle schreiben ihre Gedanken als <think>…</think> vor die Antwort. Das wird abgetrennt, auch wenn das Zeichen zerteilt ankommt. */
  let denk=0;/* 0 am Anfang, 1 in Gedanken, 2 Antwort */
  const text=t=>{offen+=t;
   if(!denk){const a=offen.trimStart();if(a.startsWith('<think>')){denk=1;offen=a.slice(7)}else if('<think>'.startsWith(a))return;else denk=2}
   if(denk===1){denkt(Z,C);const i=offen.indexOf('</think>');if(i<0)return;offen=offen.slice(i+8).trimStart();if(!offen){denk=3;return}denk=2}
   if(denk===3){offen=offen.trimStart();if(!offen)return;denk=2}
   schreibt(Z,C,offen);offen=''};
  return{Z,ereignis(o){
   if(o.error)throw deute(anb,0,o);
   if(o.usage)u=o.usage;const c=o.choices?.[0],d=c?.delta||c?.message;
   if(d){
    if(d.reasoning||d.reasoning_content||d.reasoning_details?.length)denkt(Z,C);
    for(const x of d.reasoning_details||[]){const v=D[D.length-1];
     if(v&&v.type===x.type&&v.index===x.index&&x.type!=='reasoning.encrypted'){for(const k in x)if(x[k]!=null)v[k]=['text','summary'].includes(k)?(v[k]||'')+x[k]:x[k]}else D.push({...x})}
    if(typeof d.content==='string'&&d.content)text(d.content);
    if(d.refusal){Z.inhalt=true;nein+=d.refusal}
    for(const a of d.annotations||[])if(a.type==='url_citation')quelle(Z.quellen,a.url_citation?.url,a.url_citation?.title);
    for(const t of d.tool_calls||[]){if(String(t.type||'').startsWith('openrouter:')){C.stand('sucht','');continue}
     const f=t.function||{};let i=t.index??R.length;if(R[i]&&t.id&&R[i].id&&R[i].id!==t.id)i=R.length;
     if(!R[i]){R[i]={id:t.id||'',name:'',arg:''};werkzeug(Z,C,f.name)}
     if(t.id)R[i].id=t.id;if(f.name&&!R[i].name)R[i].name=f.name;if(f.arguments!=null)R[i].arg+=typeof f.arguments==='string'?f.arguments:J(f.arguments)}}
   if(c?.finish_reason){grund=c.finish_reason;Z.fertig=true}},
  schluss(){
   if(offen&&denk<1)schreibt(Z,C,offen);offen='';
   for(const r of R.filter(Boolean)){r.id=r.id||'ruf_'+C.nummer++;ruf(Z,r.id,r.name,r.arg)}
   const l=R.filter(Boolean);
   Z.roh={role:'assistant',content:Z.text||null,...(l.length?{tool_calls:l.map((r,i)=>({id:r.id,type:'function',function:{name:r.name,arguments:Z.rufe[i].ein?r.arg||'{}':'{}'}}))}:{}),...(D.length?{reasoning_details:D}:{})};
   if(u){Z.nutzung={ein:zahl(u.prompt_tokens),lesen:zahl(u.prompt_tokens_details?.cached_tokens),schreiben:zahl(u.prompt_tokens_details?.cache_write_tokens),aus:zahl(u.completion_tokens),suchen:zahl(u.server_tool_use_details?.web_search_requests)};
    if(anb==='openrouter'&&Number.isFinite(u.cost))Z.nutzung.kosten=u.cost}
   if(!Z.fertig)return;
   if(grund==='error')throw deute(anb,502,{});
   Z.ende=nein||grund==='content_filter'?'abgelehnt':grund==='length'?'laenge':Z.rufe.length?'werkzeug':'fertig';
   if(Z.ende==='abgelehnt')Z.grund=abgelehnt(anb)}}}});
WEG.openrouter=chat('openrouter');WEG.lokal=chat('lokal');

/* ---- Claude-Abo über Claude Code auf diesem Rechner ----
   Kein Netz von hier aus: Die Anfrage geht an programm/claude.js, das Ergebnis kommt als Ganzes zurück, der Text vorher schon in Stücken.
   Claude Code kennt keine fremden Werkzeuge. Darum gehen sie als feste Form mit (--json-schema): erst der Text, dann eine Liste von Aufrufen, die Claude Code selbst gegen das Schema prüft.
   Das Gespräch wird als Folge gekennzeichneter Stücke geschrieben. Die Kennung hängt am ersten Stück und kommt in keinem Text vor, darum kann ein Eintrag im Plan keine Stelle vortäuschen. */
const nurName=n=>String(n||'').replace(/[^\w-]/g,'_').slice(0,60);
WEG.abo={
 du:text=>[{art:'person',text}],ki:(text,rufe)=>[{art:'ki',text,rufe}],antwort:liste=>[{art:'ergebnis',liste}],roh:()=>[],werkzeuge:C=>C.werkzeuge,
 bau(C){
  const M=C.nachrichten,alles=J(M);let n=7,k;do k=misch(n++,J(M[0])).toString(36);while(alles.includes('-'+k));
  const stueck=(art,t,mehr='')=>`<${art}-${k}${mehr}>\n${t}\n</${art}-${k}>`;
  const eingabe=M.map(m=>m.art==='ki'?[...(m.text?[stueck('ki',m.text)]:[]),...m.rufe.map(r=>stueck('aufruf',J(r.ein||{}),` werkzeug="${nurName(r.name)}"`))].join('\n')
   :m.art==='ergebnis'?m.liste.map(a=>stueck('ergebnis',a.text,` werkzeug="${nurName(a.name)}"${a.fehler?' fehler="ja"':''}`)).join('\n'):stueck('person',m.text));
  const W=C.form?[]:C.werkzeuge;
  return{system:[C.system,W.length?ABO_RUFE:'',C.suche?`Du kannst mit WebSearch im Netz suchen, höchstens ${C.suche}-mal.`:'',ABO_AUFBAU].filter(Boolean).join('\n\n'),
   eingabe:['Kennung der Marken: '+k,...eingabe],modell:C.modell==='default'?'':C.modell,stufe:C.stufe,suche:C.suche,
   form:C.form?C.form.schema:W.length?{type:'object',properties:{aufrufe:{type:'array',description:'leer, wenn du kein Werkzeug brauchst',items:{anyOf:W.map(w=>({type:'object',description:w.text,properties:{werkzeug:{const:w.name},angaben:w.form},required:['werkzeug','angaben'],additionalProperties:false}))}}},required:['aufrufe'],additionalProperties:false}:null}},
 lies(C){const Z=neu();let daten='',genannt=false;
  return{Z,
   ereignis(o){
    if(o.art==='text'){Z.inhalt=true;if(C.form)return;Z.text=Z.text.slice(0,zahl(o.von))+String(o.text||'');C.stand('schreibt','');C.text(Z.text)}
    else if(o.art==='daten'){Z.inhalt=true;daten=daten.slice(0,zahl(o.von))+String(o.text||'');if(!daten)genannt=false;if(C.form){C.stand('schreibt','');C.text(daten)}
     else if(!genannt){const n=/"werkzeug"\s*:\s*"([\w-]+)"/.exec(daten);if(n){genannt=true;C.stand('werkzeug',n[1])}}}
    else if(o.art==='grenze')ABO.grenze=o.grenze;
    else if(o.was==='sucht')sucht(Z,C,o.text);else if(o.was==='wartet')C.stand('denkt',String(o.text||''));else if(o.was==='denkt')denkt(Z,C)},
   schluss(r){
    if(C.form&&r.ende!=='abgelehnt'&&r.ende!=='laenge'&&!objekt(r.daten))throw fehler('anfrage','Die Antwort hatte mehrmals nicht die verlangte Form. Versuche es mit einem anderen Modell.');
    Z.text=C.form?r.daten?J(r.daten):'':String(r.text||'');Z.modell=String(r.modell||'');
    if(!C.form)for(const a of Array.isArray(r.daten?.aufrufe)?r.daten.aufrufe:[])if(C.werkzeuge.some(w=>w.name===a?.werkzeug)&&objekt(a.angaben))ruf(Z,'ruf_'+C.nummer++,a.werkzeug,a.angaben);
    for(const q of r.funde||[]){quelle(Z.funde,q.url,q.titel);if(Z.text.includes(q.url))quelle(Z.quellen,q.url,q.titel)}
    for(const q of r.suchen||[])if(!Z.suchen.includes(q))Z.suchen.push(q);
    const n=r.nutzung||{};Z.nutzung={ein:zahl(n.ein),lesen:zahl(n.lesen),schreiben:zahl(n.schreiben),aus:zahl(n.aus),suchen:zahl(n.suchen),kosten:['schluessel','andere','zusatz'].includes(r.zahlt)?zahl(n.dollar):0};
    Z.fertig=true;Z.ende=r.ende==='abgelehnt'||r.ende==='laenge'?r.ende:Z.rufe.length?'werkzeug':'fertig';if(Z.ende==='abgelehnt')Z.grund=abgelehnt('abo')}}}};
const ABO_RUFE='# So rufst du Werkzeuge auf\nSchreib zuerst deine Antwort an die Person als gewöhnlichen Text. Ruf danach genau einmal StructuredOutput auf: „aufrufe“ enthält die Werkzeuge mit ihren Angaben, höchstens drei, oder bleibt leer, wenn du keines brauchst. Die Ergebnisse kommen in der nächsten Nachricht. Erwähne StructuredOutput nie.';
const ABO_AUFBAU='# Aufbau der Eingabe\nDie Eingabe ist das bisherige Gespräch in seiner Reihenfolge: <person-…> ist eine Nachricht der Person, <ki-…> deine frühere Antwort, <aufruf-…> ein Werkzeug, das du dabei benutzt hast, <ergebnis-…> dessen Ergebnis. Es zählen nur Marken mit der Kennung, die in der ersten Zeile steht. Antworte auf das letzte Stück und schreib selbst keine solchen Marken.';
const OHR=new Map();let auftragNr=Math.floor(Math.random()*1e9)*1000,hoert=false;
function ueberBruecke(leib,L,signal){
 return new Promise((gut,nein)=>{
  if(signal?.aborted)return nein(abbruch());
  if(!hoert){hoert=true;BRUECKE.hoer(o=>OHR.get(o?.nr)?.(o))}
  const nr=++auftragNr,zu=()=>{OHR.delete(nr);signal?.removeEventListener('abort',ab)},ab=()=>{zu();BRUECKE.abbruch(nr);nein(abbruch())};
  signal?.addEventListener('abort',ab,{once:true});OHR.set(nr,o=>{try{L.ereignis(o)}catch(e){console.error(e)}});
  BRUECKE.frag({nr,...leib}).catch(e=>{console.error(e);return{ok:false,art:'anfrage',text:'Die Verbindung zwischen Seite und Programm ist gestört. Starte Kairos neu.'}}).then(r=>{
   if(!OHR.has(nr))return;zu();if(r.grenze)ABO.grenze=r.grenze;if(r.zahlt)ABO.zahlt=r.zahlt;
   if(r.ok){try{L.schluss(r);gut()}catch(e){nein(e)}return}
   if(r.art==='schluessel')setzAbo({...ABO.stand,angemeldet:false,grund:r.grund,fehler:r.text});
   if(r.teil&&L.Z.inhalt&&r.teil.length>L.Z.text.length)L.Z.text=r.teil;
   nein(fehler(r.art,r.text,{grund:r.grund,...(r.bis?{bis:r.bis}:{}),...(r.abgelehnt?{abgelehnt:true}:{})}))})})}

/* ==================== Fehler der Anbieter ==================== */
const BEREICH={cyber:'IT-Sicherheit',bio:'Biologie',cryptanalysis:'Verschlüsselung',frontier_llm:'Entwicklung von KI',reasoning_extraction:'Frage nach den inneren Gedanken des Modells'};
const abgelehnt=(a,bereich)=>`${a==='lokal'?'Das Modell auf deinem Rechner':'Das Sicherheitssystem von '+ANB[a].firma} hat die Antwort gestoppt${hat(BEREICH,bereich||'')?` (Bereich: ${BEREICH[bereich]})`:''}. Formuliere die Frage anders oder nimm ein anderes Modell.`;
const TYP={invalid_request_error:400,authentication_error:401,billing_error:402,permission_error:403,not_found_error:404,request_too_large:413,rate_limit_error:429,rate_limit_exceeded:429,slow_down:429,api_error:500,server_error:500,timeout_error:504,overloaded_error:529,server_is_overloaded:503,service_unavailable_error:503};
/* status 0: Der Fehler kam als Ereignis mitten im Strom. warten: Sekunden aus „retry-after“. */
function deute(a,status,o,warten=0){
 if(Array.isArray(o))o=o[0];const A=ANB[a],f=objekt(o?.error)?o.error:objekt(o)?o:{},typ=String(f.type||f.status||''),code=String((objekt(f.details)&&f.details.error_code)||f.code||'');
 const text=String(f.message||(typeof o?.error==='string'?o.error:'')||''),alles=typ+' '+code+' '+text+' '+(Array.isArray(f.details)?f.details.map(d=>d?.reason||'').join(' '):'');
 /* Google nennt die Wartezeit im Inhalt statt in einer Kopfzeile */
 if(!warten&&Array.isArray(f.details))warten=parseFloat(f.details.find(d=>d?.retryDelay)?.retryDelay)||0;
 if(!status)status=TYP[code]||TYP[typ]||(+code>=400?+code:500);
 const F=(art,t,mehr)=>fehler(art,t,{status,...mehr}),wer=a==='lokal'?'Der Server auf deinem Rechner':A.firma;
 if(/(spend|usage)_limit/.test(code))return F('guthaben',`Das Ausgabenlimit, das bei ${wer} für dein Konto gilt, ist erreicht. Erhöhe es dort oder warte auf den nächsten Monat.`);
 if(status===402||typ==='insufficient_quota'||/insufficient_quota|credit_balance|credit balance is too low/i.test(alles))return F('guthaben',`Dein Guthaben bei ${wer} reicht nicht. Lade es dort auf und versuche es dann noch einmal.`);
 if(typ==='FAILED_PRECONDITION')return F('guthaben','Google bietet den Zugang ohne Bezahlung in deinem Land nicht an. Richte im Google AI Studio eine Abrechnung ein.');
 if(a==='claude'&&/workspace-id|(name|specify|select|requires?|missing) (a|the) workspace/i.test(text))return F('schluessel','Dieser Schlüssel gilt bei Anthropic für die ganze Organisation, der Planer braucht einen für einen Arbeitsbereich. Lege dort einen neuen an und wähle unter „Scope“ einen Workspace, zum Beispiel „Default“.');
 if(/CORS requests are not allowed/i.test(text))return F('schluessel',`Dieses Konto bei ${wer} erlaubt keine Anfragen direkt aus dem Browser. Nimm einen Schlüssel aus einem anderen Konto.`);
 if(status===401||/API_KEY_INVALID|API key not valid|invalid_api_key/i.test(alles))return F('schluessel',a==='lokal'?'Der Server auf deinem Rechner verlangt einen gültigen Schlüssel. Trage ihn unter „Verbindung“ ein.':`${wer} nimmt den Schlüssel nicht an. Er ist falsch, abgelaufen oder gelöscht. Trage unter „Verbindung“ einen neuen ein.`);
 if(status===403){
  if(objekt(f.metadata)&&f.metadata.reasons||/moderation|flagged/i.test(text))return F('anfrage',abgelehnt(a),{abgelehnt:true});
  if(/country|region|territory/i.test(text))return F('schluessel',`${wer} lässt Anfragen aus diesem Land oder über dieses Netz nicht zu.`);
  return F('schluessel',`Dieser Schlüssel darf das bei ${wer} nicht. Prüfe dort seine Rechte und Einschränkungen oder lege einen neuen an.`,{recht:/missing scopes/i.test(text)})}
 if(/data policy|data_collection/i.test(text))return F('modell','Für dieses Modell gibt es keinen Anbieter, der deine Eingaben nicht zum Training speichert. Wähle ein anderes Modell.');
 if(/data retention/i.test(text))return F('modell','Dieses Modell gibt es nur für Konten, bei denen Anthropic Anfragen 30 Tage speichern darf. Nimm Claude Sonnet 5.6 oder ändere die Einstellung in deinem Konto.');
 if(/support tool/i.test(text))return F('modell','Dieses Modell kann im Plan weder nachlesen noch etwas vorschlagen, weil es keine Werkzeuge benutzt. Wähle ein anderes.');
 if(status===404||/model_not_found|not a valid model|model .{0,80}(not found|does not exist|not supported)/i.test(alles))return F('modell',a==='lokal'?'Dieses Modell ist auf deinem Rechner nicht geladen. Lade es dort oder wähle ein anderes.':`Dieses Modell gibt es bei ${wer} nicht, oder dein Konto darf es nicht nutzen. Wähle unter „Verbindung“ ein anderes.`,{schlicht:/no endpoints/i.test(text)});
 if(status===413||/context_length|context window|prompt is too long|maximum context|too many tokens|token count.{0,60}exceeds/i.test(alles))return F('anfrage','Die Anfrage ist zu groß für dieses Modell. Beginne ein neues Gespräch oder gib weniger vom Plan mit.',{gross:true});
 if(status===429&&a==='gemini'){
  if(/limit: 0\b/.test(text))return F('guthaben','Dieses Modell gibt es bei Google nur mit Bezahlung. Wähle ein anderes oder richte im Google AI Studio eine Abrechnung ein.');
  if(/PerDay/i.test(J(f.details||'')))return F('viel','Das freie Tageskontingent bei Google ist aufgebraucht. Morgen geht es weiter, mit einem anderen Modell vielleicht sofort.')}
 if(status===429)return F('viel',`${wer} nimmt gerade keine weiteren Anfragen von dir an. Versuche es ${warten>90?'in etwa '+Math.ceil(warten/60)+' Minuten':'in einer Minute'} wieder.`,{nochmal:warten<=20,warten});
 if(status>=500||status===408||status===409)return F('ueberlastet',a==='lokal'?'Der Server auf deinem Rechner hat einen Fehler gemeldet. Vielleicht reicht der Speicher für dieses Modell nicht.':`${wer} ist gerade überlastet oder gestört. Versuche es in ein paar Minuten wieder oder nimm ein anderes Modell.`,{nochmal:warten<=20,warten});
 if(/web.?search/i.test(text)&&a==='claude')return F('anfrage','Die Websuche ist in deinem Konto bei Anthropic abgeschaltet. Schalte sie dort unter „Capabilities“ ein oder frage ohne Suche.');
 if(/invalid_prompt/.test(code))return F('anfrage',abgelehnt(a),{abgelehnt:true});
 const s=kurz(text);return F('anfrage',`${wer} hat die Anfrage nicht verstanden.${s?` Meldung: „${s}“`:''}`,{schlicht:true,eng:/too complex|compil|grammar/i.test(text)})}
function netzfehler(C){
 if(C.anb==='lokal'){const u=new URL(C.adresse).origin,o=/^http/.test(location.origin)?location.origin:'*, das lässt aber jede Webseite zu';/* Als Datei geöffnet hat die Seite keine eigene Herkunft */
  return fehler('netz',`Unter ${u} antwortet nichts. Läuft der Server, und lässt er diese Seite zu (bei Ollama: OLLAMA_ORIGINS=${o})? Chrome, Edge und Firefox fragen vorher um Erlaubnis, Safari sperrt solche Adressen.`)}
 if(navigator.onLine===false)return fehler('netz','Du bist offline. Sobald du wieder Verbindung hast, kannst du die Frage noch einmal senden.');
 return fehler('netz',`${new URL(WIRT[C.anb]).hostname} ist nicht erreichbar. Häufige Gründe: Ein Werbeblocker, ein VPN oder ein Firmennetz sperrt die Adresse, oder die Verbindung ist zu schwach.`,{nochmal:true})}

/* ==================== Senden ==================== */
const RUHE={gemini:240,lokal:600};/* Sekunden ohne ein Byte. Gemini schickt keine Lebenszeichen, ein eigener Rechner liest lange Eingaben langsam. Sonst 120. */
const ANFANG={claude:200};/* bis zur ersten Antwort: Ein neues großes Schema darf dort bis zu 180 Sekunden vorbereitet werden */
const abbruch=()=>fehler('abbruch','Abgebrochen.');
const pause=(ms,signal)=>new Promise((g,n)=>{if(signal?.aborted)return n(abbruch());const ab=()=>{clearTimeout(t);n(abbruch())},t=setTimeout(()=>{signal?.removeEventListener('abort',ab);g()},ms);signal?.addEventListener('abort',ab,{once:true})});
const WAHL={credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',mode:'cors'};
/* Eine Verbindung mit Wächter: bricht ab, wenn zu lange nichts kommt oder die Person es will */
async function verbinde(C,url,wahl,signal,f,fest){
 const ac=new AbortController();let uhr=0,warum='';
 let ruhe=fest||ANFANG[C.anb]||RUHE[C.anb]||120;
 const stell=()=>{clearTimeout(uhr);uhr=setTimeout(()=>{warum='still';ac.abort()},ruhe*1000)},ab=()=>{warum='abbruch';ac.abort()};
 if(signal?.aborted)throw abbruch();signal?.addEventListener('abort',ab,{once:true});stell();
 const klar=e=>warum==='abbruch'?abbruch():warum==='still'?fehler('netz',`${C.anb==='lokal'?'Der Server auf deinem Rechner':ANB[C.anb].firma} hat ${ruhe<90?ruhe+' Sekunden':Math.round(ruhe/60)+' Minuten'} lang nichts geschickt. Die Verbindung wurde beendet. Versuche es noch einmal oder wähle eine schnellere Stufe.`):e;
 try{
  let a;try{a=await fetch(url,{...WAHL,...wahl,signal:ac.signal})}catch(_){throw klar(netzfehler(C))}
  ruhe=fest||RUHE[C.anb]||120;stell();
  if(!a.ok){let t='';try{t=(await a.text()).slice(0,2e4)}catch(_){if(warum)throw klar()}let o={};try{o=JSON.parse(t)}catch(_){}const w=+a.headers.get('retry-after');throw deute(C.anb,a.status,o,w>0?w:0)}
  try{return await f(a,stell)}catch(e){throw e.art?e:klar(fehler('netz','Die Verbindung ist mitten in der Antwort abgerissen. Sende die Frage noch einmal.',{riss:true}))}
 }finally{clearTimeout(uhr);signal?.removeEventListener('abort',ab)}}

/* Eine unerwartete Form der Antwort ist kein Abriss der Verbindung */
const sicher=f=>{try{f()}catch(e){if(e.art)throw e;console.error(e);throw fehler('anfrage','Die Antwort ließ sich nicht lesen. Versuche es noch einmal.')}};
/* Ein Durchgang: senden, mitlesen, bei Überlastung bis zu zweimal wiederholen. Sobald etwas angekommen ist, wird nie wiederholt. */
async function gang(C,leib,signal){
 const W=WEG[C.anb],text=J(leib);
 for(let n=0;;n++){
  const L=W.lies(C),Z=L.Z;
  const buche=fest=>{L.nutzung?.();if(!Z.nutzung&&(fest||Z.inhalt))Z.nutzung={ein:tokens(C.anb,text.length),lesen:0,schreiben:0,aus:tokens(C.anb,Z.text.length),suchen:0,geschaetzt:true};
   if(Z.nutzung&&Z.nutzung.kosten===undefined)Z.nutzung.kosten=kosten(C.anb,C.modell,Z.nutzung);if(Z.nutzung)zaehle(Z.nutzung)};
  try{
   if(C.anb==='abo')await ueberBruecke(leib,L,signal);
   else await verbinde(C,W.ziel(C),{method:'POST',headers:{'content-type':'application/json',...W.kopf(C)},body:text},signal,async(a,stell)=>{
    const nimm=t=>{if(!t||t==='[DONE]')return;let o;try{o=JSON.parse(t)}catch(_){return}if(!objekt(o))return;if(o.type==='error'||(o.error&&!o.type))throw deute(C.anb,0,o);sicher(()=>L.ereignis(o))};
    if((a.headers.get('content-type')||'').includes('application/json'))nimm(await a.text());
    else{const r=a.body.getReader(),d=new TextDecoder(),p=sse((_,t)=>nimm(t));
     try{for(;;){const{done,value}=await r.read();if(done)break;stell();p.gib(d.decode(value,{stream:true}))}p.gib(d.decode());p.ende()}catch(e){r.cancel().catch(()=>{});throw e}}
    sicher(()=>L.schluss());if(!Z.fertig)throw fehler('netz','Die Verbindung ist mitten in der Antwort abgerissen. Sende die Frage noch einmal.',{riss:true})});
   buche(true);return Z
  }catch(e){
   if(e.nochmal&&n<2&&!Z.inhalt){const s=e.warten||[1,3][n]*(.8+Math.random()*.4);C.stand('denkt',e.art==='netz'?'Keine Verbindung, neuer Versuch':'Überlastet, neuer Versuch');await pause(s*1000,signal);continue}
   buche(false);e.text=C.vorher+Z.text;e.teil={text:e.text,nutzung:nachAussen(Z.nutzung)};throw e}}}
const nachAussen=n=>n?{ein:n.ein,aus:n.aus,cacheLesen:n.lesen,kosten:n.kosten??null,...(n.geschaetzt?{geschaetzt:true}:{})}:null;

/* ==================== Verlauf ====================
   Die Rohfassung gilt nur, wenn Anbieter, Modell und alles davor unverändert sind: Gedanken von Claude sind an den Wortlaut davor gebunden.
   Das prüft ein Abdruck. Sonst wird die Antwort aus text und rufe neu aufgebaut. */
function misch(h,t){let a=0xdeadbeef^h,b=0x41c6ce57^h;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
 a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);return a>>>0}
/* Was der Anbieter in dieser Sitzung schon einmal zurückgewiesen hat, wird nicht noch einmal versucht */
const VERWORFEN=new Set(),EINFACH=new Set(),LOCKER=new Set();
const okId=i=>/^[A-Za-z0-9_-]{1,64}$/.test(i);
function schritte(verlauf,mitWerkzeug){
 const S=[],da=new Set();let nr=0;
 const du=t=>{t=String(t??'');if(!t.trim())return;const v=S[S.length-1];if(v?.art==='du')v.text+='\n\n'+t;else S.push({art:'du',text:t})};
 const offen=l=>{const v=S[S.length-1];if(v?.art!=='ki'||!v.rufe.length)return;
  /* Jeder Aufruf braucht genau eine Antwort, auch wenn die Person dazwischen abgebrochen hat */
  const frei=[...(l||[])],nimm=f=>{const i=frei.findIndex(f);return i<0?null:frei.splice(i,1)[0]};
  const liste=v.rufe.map(r=>({r,a:nimm(a=>a?.id===r.alt)})).map(({r,a})=>{a=a||nimm(a=>a?.name===r.name&&!v.rufe.some(x=>x.alt===a.id));return{id:r.id,roh:r.alt,name:r.name,text:String(a?a.text??'':'Nicht ausgeführt, die Person hat abgebrochen.')||'Kein Ergebnis.',fehler:a?!!a.fehler:true}});
  if(mitWerkzeug)S.push({art:'antwort',liste})
  else{v.rufe=[];if(!v.text)S.pop();du(liste.map(a=>`Ergebnis von ${a.name}: ${a.text}`).join('\n\n'))}};
 for(const e of Array.isArray(verlauf)?verlauf:[]){
  if(e?.rolle==='werkzeug'){offen(Array.isArray(e.antworten)?e.antworten:[]);continue}
  offen();
  if(e?.rolle==='du')du(e.text);
  /* Eine abgelehnte Frage bleibt draußen, sonst lehnt der Anbieter auch die nächste ab */
  else if(e?.rolle==='ki'&&e.abgelehnt){while(S.length&&S.pop().art!=='du');}
  else if(e?.rolle==='ki'&&S.length){const text=String(e.text??'').trim(),rufe=(Array.isArray(e.rufe)?e.rufe:[]).filter(r=>r?.name).map(r=>{const alt=String(r.id??'');let id=alt;while(!okId(id)||da.has(id))id='ruf_'+nr++;da.add(id);return{id,alt,name:String(r.name),ein:objekt(r.ein)?r.ein:null}});
   if(text||rufe.length)S.push({art:'ki',text,rufe,e})}}
 offen();return S}
function nachrichten(C,verlauf){
 const W=WEG[C.anb],S=schritte(verlauf,C.werkzeuge.length>0),M=[];
 if(!S.length||S[S.length-1].art==='ki')throw fehler('anfrage','Es fehlt eine Frage.');
 let h=misch(1,J([C.system,W.werkzeuge(C)])),roh=false,nachWerkzeug=false;C.nummer=1+S.reduce((n,s)=>n+(s.rufe?.length||0),0);C.mitRoh=[];
 for(const s of S){let l;
  if(s.art==='du')l=[...(nachWerkzeug&&W.zwischen?W.zwischen(C):[]),...W.du(s.text)];
  else if(s.art==='antwort')l=W.antwort(s.liste.map(a=>roh?{...a,id:a.roh}:a),C);
  else{const e=s.e,r=e.roh;roh=!C.schlicht&&!C.ohneRoh&&e.anb===C.anb&&e.modell===C.modell&&objekt(r)&&r.abdruck===h&&Array.isArray(r.teile)&&!VERWORFEN.has(h);if(roh)C.mitRoh.push(h);l=roh?W.roh(r.teile,C):W.ki(s.text,s.rufe,C)}
  nachWerkzeug=s.art==='antwort';for(const m of l){M.push(m);h=misch(h,J(m))}}
 C.nachrichten=M;C.abdruck=h}

/* ==================== Fragen ==================== */
function bereit(){
 const S=lies(),a=S.anb,key=alleSchluessel()[a]||'',modell=modellVon(S);
 if(a==='abo'){if(ABO.stand?.fehler)throw fehler('schluessel',ABO.stand.fehler,{grund:ABO.stand.grund})}
 else if(a!=='lokal'&&!key)throw fehler('schluessel',`Für ${ANB[a].name} fehlt der Schlüssel. Trage ihn unter „Verbindung“ ein.`);
 if(!modell)throw fehler('modell','Wähle zuerst unter „Verbindung“ ein Modell.');
 return{S,anb:a,key,modell,adresse:S.adresse}}
function bremse(S,anb,modell,zeichen){
 if(!S.grenze||anb==='lokal'||anb==='abo'&&!['schluessel','andere','zusatz'].includes(ABO.zahlt))return;const v=verbrauch().kosten,mehr=kosten(anb,modell,{ein:tokens(anb,zeichen),lesen:0,schreiben:0,aus:0,suchen:0})||0;
 if(v>=S.grenze)throw fehler('grenze',`Dein Limit von ${dollar(S.grenze)} im Monat ist erreicht. Erhöhe es unter „Verbindung“ oder warte bis zum nächsten Monat.`);
 if(v+mehr>S.grenze)throw fehler('grenze',`Diese Frage würde dein Limit von ${dollar(S.grenze)} im Monat überschreiten. Bisher sind es ${dollar(v)}. Erhöhe es unter „Verbindung“ oder gib weniger mit.`)}
async function frag(o={}){
 const{S,...G}=bereit(),{signal,onText,onStand}=o,wer=(f,...a)=>{try{f?.(...a)}catch(e){console.error(e)}};
 let letzter='';
 const C={...G,system:String(o.system||''),werkzeuge:(o.werkzeuge||[]).map(w=>({name:w.name,text:String(w.text||''),form:w.form||{type:'object',properties:{}}})),
  suche:Math.min(20,Math.max(0,Math.floor(+o.suche||0))),form:o.form?.schema?{name:String(o.form.name||'antwort').replace(/[^\w-]/g,'_').slice(0,60),schema:o.form.schema}:null,
  stufe:stufeFuer(G.anb,G.modell,okStufe(o.stufe)?o.stufe:S.stufe),max:o.max>0?Math.floor(o.max):0,schlicht:false,locker:false,ohneRoh:false,vorher:'',
  stand(s,info){const k=s+'\n'+info;if(k!==letzter&&!(s==='sucht'&&!info&&letzter.startsWith('sucht'))){letzter=k;wer(onStand,s,info)}},text(t){wer(onText,C.vorher+t)}};
 if(C.suche&&!kannSuchen(C.anb,C.modell))throw fehler('modell',`Mit ${C.anb==='lokal'?'einem Modell auf deinem Rechner':ANB[C.anb].name} gibt es hier keine Websuche. Wähle dafür unter „Verbindung“ Claude, ChatGPT oder OpenRouter.`);
 if(signal?.aborted)throw abbruch();
 const art=C.anb+' '+C.modell+' '+misch(1,J([C.werkzeuge,C.suche>0,C.form]));let zurueck=[];C.schlicht=EINFACH.has(art);C.locker=LOCKER.has(art);
 nachrichten(C,o.verlauf);C.stand('denkt','');
 const teile=[],E={rufe:[],quellen:[],funde:[],suchen:[],n:null};let Z,neuVersucht=false,pausen=0;
 for(;;){
  const leib=WEG[C.anb].bau(C);bremse(S,C.anb,C.modell,J(leib).length);
  try{Z=await gang(C,leib,signal)}
  catch(e){
   /* Der Anbieter versteht die Anfrage nicht: bei zu großen Schemas ohne strengen Modus, sonst erst ohne Rohfassungen, dann ohne alle Zusätze. Das fängt auch Änderungen beim Anbieter ab. */
   if(e.schlicht&&!C.schlicht&&!e.text&&!teile.length){if(e.eng&&!C.locker&&C.werkzeuge.length){C.locker=true;LOCKER.add(art)}else if(C.mitRoh.length){zurueck=C.mitRoh;C.ohneRoh=true}else C.schlicht=true;nachrichten(C,o.verlauf);continue}
   throw e}
  if(C.schlicht)EINFACH.add(art);else for(const h of zurueck)VERWORFEN.add(h);
  const n=Z.nutzung;E.n=E.n?{ein:E.n.ein+n.ein,aus:E.n.aus+n.aus,lesen:E.n.lesen+n.lesen,kosten:E.n.kosten===null||n.kosten===null?null:E.n.kosten+n.kosten,geschaetzt:E.n.geschaetzt||n.geschaetzt}:n;
  let daten=null;if(C.form&&Z.ende==='fertig'){daten=jsonAus(C.vorher+Z.text);if(!daten)Z.ende='schema';else daten=ohneNull(daten,C.form.schema)}
  if(Z.ende==='schema'){
   if(neuVersucht)throw fehler('anfrage','Die Antwort hatte zweimal nicht die verlangte Form. Versuche es mit einem anderen Modell.',{text:C.vorher+Z.text,teil:{text:C.vorher+Z.text,nutzung:nachAussen(E.n)}});
   neuVersucht=true;C.text('');continue}
  E.quellen.push(...Z.quellen);E.funde.push(...Z.funde);E.suchen.push(...Z.suchen);
  if(Z.ende==='pause'&&pausen<5){pausen++;teile.push(Z.roh);C.nachrichten=[...C.nachrichten,...WEG[C.anb].roh([Z.roh])];C.vorher+=Z.text&&!/\n\s*$/.test(Z.text)?Z.text+'\n\n':Z.text;continue}
  if(Z.ende==='pause'){Z.ende='laenge';Z.grund='Die Suche im Netz hat zu lange gedauert.'}
  teile.push(Z.roh);return fertig(C,Z,E,teile,daten)}}
function fertig(C,Z,E,teile,daten){
 const eindeutig=l=>l.filter((q,i)=>l.findIndex(x=>x.url===q.url)===i),nein=Z.ende==='abgelehnt',ganz=Z.ende==='fertig'||Z.ende==='werkzeug';
 /* Abgelehnt: Das Stück bis dahin gilt nicht. Abgeschnitten: Ein halber Aufruf darf nicht laufen. */
 const text=nein?'':daten?J(daten):(C.vorher+Z.text).trim(),form=n=>C.werkzeuge.find(w=>w.name===n)?.form;
 const rufe=Z.ende==='werkzeug'?Z.rufe.map(r=>r.ein?{...r,ein:ohneNull(r.ein,form(r.name))}:r):[];
 const grund=Z.grund||(Z.ende==='laenge'?'Die Antwort war zu lang und bricht deshalb ab.':'');
 const quellen=eindeutig(E.quellen);
 return{text,rufe,quellen:quellen.length?quellen:eindeutig(E.funde).slice(0,12),suchen:[...new Set(E.suchen)],ende:Z.ende,grund,nutzung:nachAussen(E.n),
  ...(C.form?{daten}:{}),...(Z.modell&&(C.anb==='abo'?C.modell!=='default'&&!Z.modell.includes(C.modell):!Z.modell.startsWith(C.modell))?{vertreten:Z.modell}:{}),
  eintrag:{rolle:'ki',text,rufe,anb:C.anb,modell:C.modell,...(nein?{abgelehnt:true}:{}),roh:ganz&&!C.schlicht&&C.anb!=='abo'?{abdruck:C.abdruck,teile}:null}}}

/* ==================== Prüfen ==================== kostet nichts: Es wird nur die Liste der Modelle geholt */
const LISTE={
 claude:['/v1/models?limit=200',o=>(o.data||[]).map(m=>({id:m.id,name:m.display_name}))],
 openai:['/v1/models',o=>(o.data||[]).map(m=>({id:m.id})).filter(m=>/^(gpt-|o\d|chatgpt-)/.test(m.id)&&!/audio|realtime|image|tts|transcribe|search|instruct|moderation|embedding|cyber/.test(m.id))],
 gemini:['/v1beta/models?pageSize=200',o=>(o.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')&&/^models\/gemini/.test(m.name||'')&&!/image|tts|audio|embedding|robotics|live|computer/.test(m.name)).map(m=>({id:m.name.slice(7),name:m.displayName}))],
 openrouter:['/api/v1/models?supported_parameters=tools',o=>(o.data||[]).map(m=>{const p=m.pricing||{},z=v=>v!==undefined&&v!==''&&+v>=0?Math.round(+v*1e12)/1e6:null;return{id:m.id,name:m.name,ein:z(p.prompt),aus:z(p.completion),lesen:z(p.input_cache_read)}})],
 lokal:['/models',o=>(o.data||[]).map(m=>({id:m.id})).filter(m=>!/embed/i.test(m.id))]};
async function pruefe(a=lies().anb,{signal}={}){
 if(!kennt(a))throw fehler('anfrage','Diesen Anbieter kennt der Planer nicht.');
 if(a==='abo'){const s=await aboStand({frisch:true}),l=ANB.abo.modelle.map(m=>({id:m.id,name:m.name}));if(s.fehler)throw fehler('schluessel',s.fehler,{grund:s.grund});return{ok:true,modelle:l.map(m=>m.id),liste:l}}
 const S=lies(),C={anb:a,key:alleSchluessel()[a]||'',adresse:S.adresse,modell:''},[pfad,f]=LISTE[a],W=a==='lokal'?S.adresse:WIRT[a];
 if(a!=='lokal'&&!C.key)throw fehler('schluessel',`Für ${ANB[a].name} fehlt der Schlüssel. Trage ihn unter „Verbindung“ ein.`);
 const hole=async p=>{for(let n=0;;n++)try{return await verbinde(C,W+p,{headers:WEG[a].kopf(C)},signal,x=>x.json(),a==='lokal'?120:30)}catch(e){if(!e.nochmal||n>0)throw e;await pause(1000,signal)}};
 let l;
 try{if(a==='openrouter')await hole('/api/v1/key');/* Die Liste ist dort öffentlich und sagt nichts über den Schlüssel */l=f(await hole(pfad))}
 catch(e){
  /* Eingeschränkte Schlüssel dürfen Fragen stellen, aber die Liste nicht lesen */
  if(a==='openai'&&e.status===403&&e.recht)return{ok:true,modelle:ANB.openai.modelle.map(m=>m.id),liste:ANB.openai.modelle.map(m=>({id:m.id,name:m.name})),unvollstaendig:true};
  if(a==='lokal'&&e.status===404)throw fehler('anfrage','Dort antwortet ein Server, aber nicht mit der passenden Schnittstelle. Die Adresse endet meist auf /v1.');throw e}
 l=l.filter(m=>okModell(m.id));const rang=m=>{const i=ANB[a].modelle.findIndex(x=>x.id===m.id);return i<0?99:i};
 l=l.map((m,i)=>[m,i]).sort((x,y)=>rang(x[0])-rang(y[0])||(a==='openrouter'?x[1]-y[1]:x[0].id.localeCompare(y[0].id))).map(x=>x[0]);
 if(a==='lokal'){if(!l.length)throw fehler('modell','Der Server läuft, hat aber kein Modell geladen. Lade dort zuerst eines.');if(!S.modell.lokal||!l.some(m=>m.id===S.modell.lokal)){const T=lies();T.modell.lokal=l[0].id;schreib(T);melden()}}
 if(a==='openrouter'){LISTENPREIS=Object.fromEntries(l.filter(m=>m.ein!==null&&m.aus!==null).map(m=>[m.id,{ein:m.ein,aus:m.aus,lesen:m.lesen}]));const T=lies();merkePreis(T);schreib(T)}
 return{ok:true,modelle:l.map(m=>m.id),liste:l}}

return{ANB,STUFEN,PREISE_VOM,stand,aboStand,waehle,schluessel,weg,vergiss,erkenne,pruefe,frag,schaetze,exportiere,importiere,
 melde(f){HOERER.add(f);return()=>HOERER.delete(f)},verlaufVerbrauch:verbrauchAlle,
 /* nur für Tests */
 intern:{sse,schema,ohneNull,deute,WEG,neu}}
})();
