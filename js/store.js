'use strict';
/* Speicher: Kopie auf dem Gerät, abgeglichen mit plan.json in einem privaten GitHub-Repository.
   Fassung 2: items = Ziele, Etappen und Schritte. x = alles Weitere (Messziele, Tageswerte, Einstellungen, Tagebuch).
   Fassung 1 (nur items) wird gelesen und beim nächsten Speichern umgestellt.
   Statt GitHub geht auch ein anderer Ort: Store.ort({text, alt, lies, schreib, verlauf, fassung}). Die Seite bei claude.ai nutzt das. */
const Store=(()=>{
const API='https://api.github.com',FILE='plan.json',KD='kairos2-daten',KC='kairos2-zugang';
const J=JSON.stringify,NIX=Object.freeze({});
const leer=()=>({items:{},x:{},cap:13});

/* ---- Vergleich ---- Bei Einträgen zählt 0 oder leer wie nicht vorhanden, bei x zählt eine eingetragene 0. */
const da=(v,x)=>x?v!==undefined&&v!==null&&v!=='':!!v;
const canon=(o,x)=>o==null?'':J(Object.keys(o).filter(k=>k!=='u'&&da(o[k],x)).sort().map(k=>[k,o[k]]));
const eq=(a,b,x)=>canon(a,x)===canon(b,x);
const mapSame=(a,b,x)=>{const k=Object.keys(a);return k.length===Object.keys(b).length&&k.every(i=>b[i]&&eq(a[i],b[i],x))};
const same=(a,b)=>a.cap===b.cap&&mapSame(a.items,b.items)&&mapSame(a.x||NIX,b.x||NIX,true);

/* ---- Gerät ---- */
const get=k=>{for(const n of['localStorage','sessionStorage']){try{const v=self[n].getItem(k);if(v)return JSON.parse(v)}catch(_){}}return null};
let cred=get(KC),D=leer(),B=null,mode='lokal',msg='',subs=[],timer=0,busy=null,again=false,erst=false;
const box=()=>cred&&!cred.keep?sessionStorage:localStorage;
const load=()=>{const s=get(KD);if(s&&s.d){D={...leer(),...s.d};B=s.b?{...leer(),...s.b}:null}};
const store=()=>{try{box().setItem(KD,J({d:D,b:B}))}catch(e){if(cred?.ort)return;/* Dort zählt der Speicher im Netz, die Kopie hier ist nur Zugabe */mode='fehler';msg='Der Speicher dieses Browsers ist voll oder gesperrt. Änderungen bleiben nur bis zum Schließen erhalten.'}};
const dirty=()=>!!cred&&(!B||!same(D,B));
const fire=data=>subs.forEach(f=>f(data));

/* ---- Dateiformat ---- ein Eintrag je Zeile, damit der Verlauf auf GitHub lesbar bleibt */
const zeilen=m=>'{\n'+Object.keys(m).sort().map(k=>J(k)+':'+J(m[k])).join(',\n')+'\n}';
const pack=d=>'{"v":2,"cap":'+J(d.cap)+',"items":'+zeilen(d.items)+',"x":'+zeilen(d.x||NIX)+'}\n';
const karte=m=>!!m&&typeof m==='object'&&!Array.isArray(m)&&Object.entries(m).every(([k,i])=>k!=='__proto__'&&i&&typeof i==='object'&&!Array.isArray(i));
const unpack=t=>{
 let d;try{d=JSON.parse(t)}catch(_){throw Error('Die Datei plan.json ist beschädigt. Stelle auf GitHub eine frühere Fassung wieder her.')}
 if(d?.v>2)throw Error('Diese Datei stammt aus einer neueren Fassung des Planers. Lade diese Seite neu.');
 if((d?.v!==1&&d?.v!==2)||!karte(d.items)||(d.x!==undefined&&!karte(d.x)))throw Error('Diese Datei ist kein Planer dieser Fassung.');
 return{v:d.v,items:d.items,x:d.v===2&&d.x||{},cap:+d.cap||13}};

/* ---- Drei-Wege-Abgleich je Feld ---- b = letzter gemeinsamer Stand, l = dieses Gerät, r = GitHub.
   Zeitkonten (t/...) werden addiert, damit zwei Geräte am selben Tag keine Minuten verlieren. */
function mergeMap(b,l,r,x){
 const o={},w=v=>J(x?v??'':v||'');
 for(const k of new Set([...Object.keys(l),...Object.keys(r)])){
  const vor=b[k],hier=l[k],dort=r[k];
  if(eq(hier,vor,x)){if(dort)o[k]=dort}
  else if(eq(dort,vor,x)){if(hier)o[k]=hier}
  else if(!hier||!dort)o[k]=hier||dort;
  else{
   const m={...dort},summe=x&&k.startsWith('t/');
   for(const f of new Set([...Object.keys(hier),...Object.keys(vor||NIX)])){
    if(vor&&w(hier[f])===w(vor[f]))continue;
    if(summe&&f!=='u')m[f]=Math.max(0,(+dort[f]||0)+(+hier[f]||0)-(+vor?.[f]||0));
    else if(hier[f]===undefined)delete m[f];
    else m[f]=hier[f]}
   o[k]=m}}
 return o}
function merge(b,l,r){
 const o={items:mergeMap(b.items,l.items,r.items),x:mergeMap(b.x||NIX,l.x||NIX,r.x||NIX,true),cap:l.cap!==b.cap?l.cap:r.cap};
 /* Wer hier einen Unterpunkt ändert, während er dort samt Ziel gelöscht wird, behält beides */
 for(let weiter=true;weiter;){weiter=false;for(const i of Object.values(o.items))if(i.p&&!o.items[i.p]){const p=l.items[i.p]||r.items[i.p]||b.items[i.p];if(p){o.items[i.p]=p;weiter=true}}}
 return o}

/* ---- GitHub ---- */
const b64=s=>{const u=new TextEncoder().encode(s);let r='';for(let i=0;i<u.length;i+=8192)r+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(r)};
const un64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function call(c,path,opt={}){
 let r;try{r=await fetch(API+'/repos/'+c.owner+'/'+c.repo+path,{cache:'no-store',...opt,headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',Authorization:'Bearer '+c.key}})}catch(_){const e=Error('Keine Verbindung');e.off=true;throw e}
 if(r.ok||r.status===404||r.status===409||r.status===422)return r;
 if(r.status===401)throw Error(c!==cred?'Dieser Schlüssel ist ungültig oder abgelaufen.':'Dein Zugangsschlüssel ist abgelaufen oder ungültig. Trage unter „Speicher“ einen neuen ein. Deine Änderungen sind auf diesem Gerät gesichert.');
 if(r.headers.get('x-ratelimit-remaining')==='0'||r.status===429)throw Error('GitHub nimmt gerade keine weiteren Anfragen an. Der Planer versucht es später wieder.');
 if(r.status===403)throw Error('Der Schlüssel darf hier nicht schreiben. Er braucht für das Repository das Recht „Contents: Read and write“.');
 if(r.status>=500){const e=Error('GitHub antwortet nicht');e.off=true;throw e}
 throw Error('GitHub meldet Fehler '+r.status+'.')}
async function check(c){
 const r=await call(c,'');if(!r.ok)throw Error('Das Repository „'+c.owner+'/'+c.repo+'“ wurde nicht gefunden, oder der Schlüssel gilt nicht dafür.');
 if((await r.json()).private!==true)throw Error('Dieses Repository ist öffentlich. Der Planer speichert nur in private Repositorys.')}
/* Dateien über 1 MB liefert GitHub nicht direkt mit, sondern nur über ihre Kennung */
async function lies(c,ref=''){
 const g=await call(c,'/contents/'+FILE+ref);if(!g.ok)return null;
 const f=await g.json();let t=f.content;
 if(!t&&f.size){const b=await call(c,'/git/blobs/'+f.sha);if(!b.ok)throw Error('plan.json ließ sich nicht vollständig laden.');t=(await b.json()).content}
 return{sha:f.sha,R:unpack(un64(t||''))}}
const GH=c=>({lies:()=>lies(c)});
async function round(c){
 for(let n=0;n<5;n++){
  const g=await(c.ort||GH(c)).lies(),R=g&&g.R;if(!g&&!c.ort)await check(c);
  if(cred!==c)return;
  load();let O;
  if(!R)O=D;else{const nur=(a,m)=>Object.fromEntries(Object.entries(a).filter(([k])=>m[k]));O=merge(B||{cap:D.cap,items:nur(D.items,R.items),x:nur(D.x,R.x)},D,R)}
  if(R&&same(O,R)){const ch=!same(D,O);D=O;B={items:R.items,x:R.x,cap:R.cap};store();if(ch||!n)fire(D);return}
  if(!R&&!Object.keys(O.items).length&&!Object.keys(O.x).length){fire(D);return}
  const from=structuredClone(D);
  if(c.ort){if(!await c.ort.schreib(pack(O),g?g.sha:'')){await new Promise(r=>setTimeout(r,250*(n+1)));continue}}else{if(n===0)await check(c);
  const p=await call(c,'/contents/'+FILE,{method:'PUT',body:J({message:'ChronOS Kairos: Änderungen gespeichert',content:b64(pack(O)),...(g?{sha:g.sha}:{})})});
  if(p.status===404)throw Error('Der Schlüssel darf hier nicht schreiben. Er braucht für das Repository das Recht „Contents: Read and write“.');
  if(!p.ok){await new Promise(r=>setTimeout(r,250*(n+1)));continue}}
  if(cred!==c)return;
  /* Was während des Sendens hier geändert wurde, bleibt erhalten */
  load();D=merge(from,D,O);B=O;store();fire(D);if(!same(D,B))again=true;return}
 throw Error('Der Abgleich ist gerade nicht gelungen. Der Planer versucht es gleich wieder.')}

/* ---- Ablauf ---- */
function set(m,t=''){mode=m;msg=t;fire(null)}
function sync(){
 clearTimeout(timer);if(!cred){set('lokal');return Promise.resolve()}if(busy){again=true;return busy}
 set('sendet');const c=cred,run=()=>round(c),job=!c.ort&&navigator.locks?navigator.locks.request('planer-abgleich',run):run();
 busy=job.then(()=>{busy=null;if(cred===c){erst=true;set('ok')}},e=>{busy=null;if(cred!==c)return;set(e.off?'offline':'fehler',e.off?'':e.message);if(e.off)plan(30000)}).then(()=>{if(again){again=false;plan(300)}});return busy}
function plan(ms){clearTimeout(timer);timer=setTimeout(sync,ms)}
const touch=()=>{store();if(cred){if(mode==='ok')set('sendet');plan(2000)}};
load();
addEventListener('storage',e=>{if(e.key===KD){load();fire(D)}if(e.key===KC){cred=get(KC);if(!cred)location.reload()}});
addEventListener('online',()=>sync());document.addEventListener('visibilitychange',()=>{if(cred&&(document.visibilityState==='visible'||dirty()))sync()});
setInterval(()=>{if(cred&&document.visibilityState==='visible'&&!busy)sync()},60000);
addEventListener('beforeunload',e=>{if(cred&&dirty()&&!cred.keep)e.preventDefault()});
return{
 /* ops: [[Schlüssel, Datensatz oder null]]. Schlüssel mit Schrägstrich gehören zu x. */
 put(ops){load();for(const[k,o]of ops){const m=k.includes('/')?D.x:D.items;if(o)m[k]=o;else delete m[k]}touch()},
 cap(v){load();D.cap=v;touch()},
 sub(f){subs.push(f)},sync,dirty,
 get data(){return D},get cred(){return cred&&{owner:cred.owner,repo:cred.repo,keep:cred.keep,...(cred.ort?{ort:{text:cred.ort.text,alt:cred.ort.alt}}:{})}},get mode(){return mode},get msg(){return msg},
 /* Vor dem ersten Abgleich mit dem anderen Ort ist noch nicht bekannt, was im Plan steht */
 get laedt(){return!!cred?.ort&&!B&&!erst},
 ort(o){cred={owner:'',repo:'',keep:true,ort:o}},
 async connect(c){await check(c);if(busy)await busy;clearTimeout(timer);again=false;const old=cred,moved=old&&(old.owner!==c.owner||old.repo!==c.repo);cred=c;for(const s of[localStorage,sessionStorage]){s.removeItem(KC);s.removeItem(KD)}if(moved)B=null;box().setItem(KC,J(c));store();await sync()},
 forget(){cred=null;clearTimeout(timer);for(const s of[localStorage,sessionStorage]){s.removeItem(KC);s.removeItem(KD);s.removeItem('kairos2-ui')}try{indexedDB.deleteDatabase('kairos2-ordner')}catch(_){}D=leer();B=null},
 /* Frühere Fassungen aus dem Verlauf des privaten Repositorys */
 /* bis: nur Fassungen bis zu diesem Zeitpunkt (ISO). seite ab 1, neueste zuerst. */
 async verlauf({bis='',seite=1,zahl=60}={}){if(!cred)return[];if(cred.ort)return cred.ort.verlauf({bis,seite,zahl});const r=await call(cred,'/commits?'+new URLSearchParams({path:FILE,per_page:zahl,page:seite,...(bis?{until:bis}:{})}));if(!r.ok)throw Error('Der Verlauf ließ sich nicht laden.');return(await r.json()).map(c=>({sha:String(c.sha),zeit:String(c.commit?.committer?.date||'')}))},
 async fassung(sha){if(cred?.ort)return cred.ort.fassung(sha);if(!cred||!/^[0-9a-f]{40}$/.test(sha))throw Error('Diese Fassung ist nicht erreichbar.');const g=await lies(cred,'?ref='+sha);if(!g)throw Error('Diese Fassung ist nicht erreichbar.');return g.R},
 pack:()=>pack(D),unpack,merge}
})();
