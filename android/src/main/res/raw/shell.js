/* Runs in the Android app before the page's scripts, in a WebView. The WebView lacks what a browser usually has: saving files, sharing,
   copying, printing, notifications. Here all of it has its usual names, so the page itself needs no special paths.
   Everything goes through kairosHuelle, which MainActivity gives only to our own address. Counterpart: Shell.java
   K={fassung:'2.1.0',erlaubnis:'granted'|'default',nachschrift:{nr,werte}} */
(function(K){
'use strict';
const leitung=window.kairosHuelle;if(!leitung)return;
const lege=(o,name,value)=>Object.defineProperty(o,name,{value,configurable:true,writable:true});

/* ---- Calls to the app ---- */
const offen=new Map();let nr=0;
const ruf=(was,daten)=>new Promise((ja,nein)=>{offen.set(++nr,{ja,nein});leitung.postMessage(JSON.stringify({...daten,nr,was}))});
leitung.onmessage=e=>{
 const a=JSON.parse(e.data),o=offen.get(a.nr);if(a.erlaubnis)K.erlaubnis=a.erlaubnis;
 if(!o)return;offen.delete(a.nr);a.fehler?o.nein(new DOMException(a.fehler,a.art||'NotAllowedError')):o.ja(a)};
const alsText=b=>new Promise((ja,nein)=>{const l=new FileReader();l.onload=()=>ja(l.result.slice(l.result.indexOf(',')+1));l.onerror=()=>nein(l.error);l.readAsDataURL(b)});

/* js/shell.js reads here where the page is running */
Object.defineProperty(window,'kairosProgramm',{value:Object.freeze({art:'android',system:'android',fassung:K.fassung}),enumerable:true});

/* ---- Safeguard the storage ---- The WebView writes localStorage to the device no sooner than five seconds after a change, with large plans only after
   minutes. If someone swipes the app away before that, whatever is unwritten would be lost. So the app gets every new state right away and puts it into a file.
   NR counts the changes and is always written after them. If the app knows the higher number at the start, the WebView lacks something, then the file applies. */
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

/* ---- Save a file ---- The page clicks a link with download and a blob: address. The app cannot load such an address,
   so this place remembers which content is behind it. */
const inhalt=new Map(),neu=URL.createObjectURL.bind(URL),weg=URL.revokeObjectURL.bind(URL);
lege(URL,'createObjectURL',o=>{const u=neu(o);if(o instanceof Blob)inhalt.set(u,o);return u});
lege(URL,'revokeObjectURL',u=>{inhalt.delete(u);weg(u)});
addEventListener('click',e=>{
 const a=e.target.closest?.('a[download]'),b=a&&inhalt.get(a.href);if(!b)return;
 e.preventDefault();const name=a.download;alsText(b).then(daten=>ruf('speichern',{name,daten})).catch(()=>{})},true);

/* ---- Share ---- */
const teilbar=d=>!!d&&!!(d.text||d.url||d.title||d.files?.length);
lege(navigator,'canShare',teilbar);
lege(navigator,'share',async d=>{
 if(!teilbar(d))throw new TypeError('Nothing to share');
 const dateien=await Promise.all([...d.files||[]].map(async f=>({name:f.name,daten:await alsText(f)})));
 await ruf('teilen',{titel:d.title||'',text:[d.text,d.url].filter(Boolean).join('\n'),dateien})});

/* ---- Copy ---- */
const kopiere=t=>ruf('kopieren',{text:String(t)}).then(()=>{});
if(navigator.clipboard)lege(navigator.clipboard,'writeText',kopiere);else lege(navigator,'clipboard',{writeText:kopiere});

/* ---- Print and PDF ---- */
lege(window,'print',()=>{dispatchEvent(new Event('beforeprint'));const zu=()=>dispatchEvent(new Event('afterprint'));ruf('drucken',{titel:document.title}).then(zu,zu)});

/* ---- Keep the screen on ---- */
lege(navigator,'wakeLock',{request:async()=>{
 await ruf('wach',{an:true});
 const s=new EventTarget();s.released=false;s.release=async()=>{if(s.released)return;s.released=true;await ruf('wach',{an:false})};return s}});

/* ---- Notifications ---- There is no “denied” here: if Android has refused them, the next request leads to the app's settings. */
class Mitteilung extends EventTarget{
 constructor(titel,o={}){super();this.title=String(titel);ruf('mitteilen',{titel:this.title,text:String(o.body||''),marke:String(o.tag||'')}).catch(()=>{})}
 close(){}
 static get permission(){return K.erlaubnis}
 static async requestPermission(){await ruf('erlaubnis',{}).catch(()=>{});return K.erlaubnis}}
lege(window,'Notification',Mitteilung);
})
