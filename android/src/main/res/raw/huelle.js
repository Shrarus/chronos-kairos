/* Läuft in der Android-App vor den Skripten der Seite, in einer WebView. Der WebView fehlt, was ein Browser sonst mitbringt: Dateien speichern, teilen,
   kopieren, drucken, Mitteilungen. Hier steht es unter den gewohnten Namen, darum braucht die Seite selbst keine Sonderwege.
   Gesprochen wird nur über kairosHuelle, das MainActivity ausschließlich der eigenen Adresse gibt. Gegenstück: Huelle.java
   K={fassung:'2.1.0',erlaubnis:'granted'|'default',nachschrift:{nr,werte}} */
(function(K){
'use strict';
const leitung=window.kairosHuelle;if(!leitung)return;
const lege=(o,name,value)=>Object.defineProperty(o,name,{value,configurable:true,writable:true});

/* ---- Rufe an die App ---- */
const offen=new Map();let nr=0;
const ruf=(was,daten)=>new Promise((ja,nein)=>{offen.set(++nr,{ja,nein});leitung.postMessage(JSON.stringify({...daten,nr,was}))});
leitung.onmessage=e=>{
 const a=JSON.parse(e.data),o=offen.get(a.nr);if(a.erlaubnis)K.erlaubnis=a.erlaubnis;
 if(!o)return;offen.delete(a.nr);a.fehler?o.nein(new DOMException(a.fehler,a.art||'NotAllowedError')):o.ja(a)};
const alsText=b=>new Promise((ja,nein)=>{const l=new FileReader();l.onload=()=>ja(l.result.slice(l.result.indexOf(',')+1));l.onerror=()=>nein(l.error);l.readAsDataURL(b)});

/* js/programm.js liest hier, wo die Seite läuft */
Object.defineProperty(window,'kairosProgramm',{value:Object.freeze({art:'android',system:'android',fassung:K.fassung}),enumerable:true});

/* ---- Speicher absichern ---- Die WebView schreibt localStorage frühestens fünf Sekunden nach einer Änderung auf das Gerät, bei großen Plänen erst nach
   Minuten. Wischt jemand die App vorher weg, wäre das Ungeschriebene verloren. Darum bekommt die App jeden neuen Stand gleich dazu und legt ihn in eine Datei.
   NR zählt die Änderungen und wird immer erst nach ihnen geschrieben. Kennt die App beim Start die höhere Zahl, fehlt der WebView etwas, dann gilt die Datei. */
const NR='kairos-huelle-nr',lager=window.localStorage,{setItem,removeItem,clear}=Storage.prototype,alt=K.nachschrift;
let zahl=+lager.getItem(NR)||0,uhr=0;
const namen=()=>Array.from({length:lager.length},(_,i)=>lager.key(i)).filter(k=>k!==NR);
if(alt&&alt.nr>zahl)try{
 for(const k in alt.werte)setItem.call(lager,k,alt.werte[k]);
 for(const k of namen())if(!Object.hasOwn(alt.werte,k))removeItem.call(lager,k);
 setItem.call(lager,NR,zahl=alt.nr)}catch(_){}
const merke=()=>{clearTimeout(uhr);uhr=0;const stand=JSON.stringify({nr:zahl,werte:Object.fromEntries(namen().map(k=>[k,lager.getItem(k)]))});ruf('merken',{stand}).catch(()=>{})};
const bald=()=>{if(!uhr)uhr=setTimeout(merke,300)},gleich=()=>{if(uhr)merke()};
const danach=f=>function(...a){f.apply(this,a);if(this!==lager)return;zahl++;try{setItem.call(lager,NR,zahl)}catch(_){}bald()};
lege(Storage.prototype,'setItem',danach(setItem));lege(Storage.prototype,'removeItem',danach(removeItem));lege(Storage.prototype,'clear',danach(clear));
document.addEventListener('visibilitychange',()=>{if(document.hidden)gleich()});addEventListener('pagehide',gleich);
if(zahl&&alt?.nr!==zahl)bald();delete K.nachschrift;

/* ---- Datei speichern ---- Die Seite klickt auf einen Link mit download und einer blob:-Adresse. Laden kann die App so eine Adresse nicht,
   darum merkt sich diese Stelle, welcher Inhalt dahinter steht. */
const inhalt=new Map(),neu=URL.createObjectURL.bind(URL),weg=URL.revokeObjectURL.bind(URL);
lege(URL,'createObjectURL',o=>{const u=neu(o);if(o instanceof Blob)inhalt.set(u,o);return u});
lege(URL,'revokeObjectURL',u=>{inhalt.delete(u);weg(u)});
addEventListener('click',e=>{
 const a=e.target.closest?.('a[download]'),b=a&&inhalt.get(a.href);if(!b)return;
 e.preventDefault();const name=a.download;alsText(b).then(daten=>ruf('speichern',{name,daten})).catch(()=>{})},true);

/* ---- Teilen ---- */
const teilbar=d=>!!d&&!!(d.text||d.url||d.title||d.files?.length);
lege(navigator,'canShare',teilbar);
lege(navigator,'share',async d=>{
 if(!teilbar(d))throw new TypeError('Nichts zu teilen');
 const dateien=await Promise.all([...d.files||[]].map(async f=>({name:f.name,daten:await alsText(f)})));
 await ruf('teilen',{titel:d.title||'',text:[d.text,d.url].filter(Boolean).join('\n'),dateien})});

/* ---- Kopieren ---- */
const kopiere=t=>ruf('kopieren',{text:String(t)}).then(()=>{});
if(navigator.clipboard)lege(navigator.clipboard,'writeText',kopiere);else lege(navigator,'clipboard',{writeText:kopiere});

/* ---- Drucken und PDF ---- */
lege(window,'print',()=>{dispatchEvent(new Event('beforeprint'));const zu=()=>dispatchEvent(new Event('afterprint'));ruf('drucken',{titel:document.title}).then(zu,zu)});

/* ---- Bildschirm anlassen ---- */
lege(navigator,'wakeLock',{request:async()=>{
 await ruf('wach',{an:true});
 const s=new EventTarget();s.released=false;s.release=async()=>{if(s.released)return;s.released=true;await ruf('wach',{an:false})};return s}});

/* ---- Mitteilungen ---- „denied“ gibt es hier nicht: Hat Android sie abgelehnt, führt die nächste Anfrage in die Einstellungen der App. */
class Mitteilung extends EventTarget{
 constructor(titel,o={}){super();this.title=String(titel);ruf('mitteilen',{titel:this.title,text:String(o.body||''),marke:String(o.tag||'')}).catch(()=>{})}
 close(){}
 static get permission(){return K.erlaubnis}
 static async requestPermission(){await ruf('erlaubnis',{}).catch(()=>{});return K.erlaubnis}}
lege(window,'Notification',Mitteilung);
})
