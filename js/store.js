'use strict';
/* Speicher: Kopie auf dem Gerät, abgeglichen mit plan.json in einem privaten GitHub-Repository.
   Fassung 2: items = Ziele, Etappen und Schritte. x = alles Weitere (Messziele, Tageswerte, Einstellungen, Tagebuch).
   Fassung 1 (nur items) wird gelesen und beim nächsten Speichern umgestellt. */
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
let cred=get(KC),D=leer(),B=null,mode='lokal',msg='',subs=[],timer=0,busy=null,again=false,probe=false;
/* art: Kennung des letzten Fehlers. voll: Der Browser nimmt nichts mehr an, dann zählt der Arbeitsspeicher. ruhe: bis dahin fragt der Planer nicht von selbst an. */
let art='',voll=false,ruhe=0,zeit=0;
const box=()=>cred&&!cred.keep?sessionStorage:localStorage;
/* b:1 heißt: gleich wie d. Das spart im Alltag die Hälfte des Platzes. */
const kopie=d=>({items:{...d.items},x:{...d.x},cap:d.cap});
const load=()=>{if(probe||voll)return;const s=get(KD);if(s&&s.d){D={...leer(),...s.d};B=s.b===1?kopie(D):s.b?{...leer(),...s.b}:null}};
const store=()=>{if(probe)return;try{box().setItem(KD,J({d:D,b:B&&same(D,B)?1:B}));voll=false}catch(_){voll=true;set('fehler')}};
const dirty=()=>!probe&&!!cred&&(!B||!same(D,B));
const fire=data=>subs.forEach(f=>f(data));
const fehler=(text,art,x)=>Object.assign(Error(text),{art,...x}),aus=()=>fehler('GitHub ist gerade nicht erreichbar. Prüfe die Internetverbindung.','netz',{off:true});

/* ---- Dateiformat ---- ein Eintrag je Zeile, damit der Verlauf auf GitHub lesbar bleibt */
const zeilen=m=>'{\n'+Object.keys(m).sort().map(k=>J(k)+':'+J(m[k])).join(',\n')+'\n}';
const pack=d=>'{"v":2,"cap":'+J(d.cap)+',"items":'+zeilen(d.items)+',"x":'+zeilen(d.x||NIX)+'}\n';
const karte=m=>!!m&&typeof m==='object'&&!Array.isArray(m)&&Object.entries(m).every(([k,i])=>k!=='__proto__'&&i&&typeof i==='object'&&!Array.isArray(i));
const unpack=t=>{
 let d;try{d=JSON.parse(t)}catch(_){throw fehler('Die Datei ist beschädigt und lässt sich nicht lesen.','kaputt')}
 if(d?.v>2)throw fehler('Diese Datei stammt aus einer neueren Fassung des Planers. Lade diese Seite neu.','neuer');
 if((d?.v!==1&&d?.v!==2)||!karte(d.items)||(d.x!==undefined&&!karte(d.x)))throw fehler('Diese Datei ist kein Plan aus ChronOS Kairos.','kaputt');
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
/* Erste Begegnung ohne gemeinsamen Stand: Was nur auf einer Seite steht, bleibt. Bei gleichen Einträgen gilt der zuletzt geänderte,
   bei Datensätzen ergänzen sich die Felder. Dieselben Minuten stehen oft auf beiden Seiten, darum zählt dort der größere Wert. */
function erste(l,r){
 const items={...l.items},x={...(l.x||NIX)};
 for(const[k,v]of Object.entries(r.items))if(!items[k]||(+items[k].u||0)<=(+v.u||0))items[k]=v;
 for(const[k,v]of Object.entries(r.x||NIX)){
  const hier=x[k];x[k]={...hier,...v};
  if(hier&&k.startsWith('t/'))for(const f in hier)x[k][f]=Math.max(+hier[f]||0,+v[f]||0)}
 return{items,x,cap:r.cap}}
/* Ohne b (noch kein gemeinsamer Stand) gelten die Regeln der ersten Begegnung */
function merge(b,l,r){
 const o=b?{items:mergeMap(b.items,l.items,r.items),x:mergeMap(b.x||NIX,l.x||NIX,r.x||NIX,true),cap:l.cap!==b.cap?l.cap:r.cap}:erste(l,r);
 /* Wer hier einen Unterpunkt ändert, während er dort samt Ziel gelöscht wird, behält beides */
 for(let weiter=true;weiter;){weiter=false;for(const i of Object.values(o.items))if(i.p&&!o.items[i.p]){const p=l.items[i.p]||r.items[i.p]||b?.items[i.p];if(p){o.items[i.p]=p;weiter=true}}}
 return o}

/* ---- GitHub ---- */
const b64=s=>{const u=new TextEncoder().encode(s);let r='';for(let i=0;i<u.length;i+=8192)r+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(r)};
const un64=s=>{const t=atob(s.replace(/\s/g,'')),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return new TextDecoder().decode(u)};
const RECHT='Der Schlüssel darf in diesem Repository nicht schreiben. Er braucht das Recht „Contents“ mit „Read and write“. Lege einen neuen Schlüssel an.';
/* Eine Anfrage. 304, 404, 409 und 422 wertet der Aufrufer aus, alles andere wird hier zu einem Fehler mit Text und Kennung (art). */
async function ruf(key,pfad,opt={}){
 let r;
 try{r=await fetch(API+pfad,{cache:'no-store',signal:AbortSignal.timeout?.(60000),...opt,headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',Authorization:'Bearer '+key,...opt.headers}})}catch(_){throw aus()}
 if(r.ok||[304,404,409,422].includes(r.status))return r;
 if(r.status>=500)throw aus();
 if(r.status===401)throw fehler('Der Schlüssel ist abgelaufen oder ungültig.','schluessel');
 const text=String((await r.json().catch(()=>null))?.message||'').slice(0,200),warte=+r.headers.get('retry-after')||0,neu=+r.headers.get('x-ratelimit-reset')||0;
 if(r.status===429||warte||r.headers.get('x-ratelimit-remaining')==='0'||/rate limit|login attempts/i.test(text))throw fehler('GitHub nimmt gerade keine weiteren Anfragen an. Der Planer versucht es später wieder.','grenze',{warte:warte?warte*1e3:Math.max(60000,neu*1e3-Date.now())});
 if(r.status===403)throw fehler(RECHT,'recht');
 throw fehler('GitHub meldet Fehler '+r.status+(text?': '+text:'')+'.','anfrage')}
const call=(c,pfad,opt)=>ruf(c.key,'/repos/'+c.owner+'/'+c.repo+pfad,opt);
const gleich=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
/* Gibt es das Repository, und ist es privat? Sonst eine Antwort, die sagt, woran es liegt. */
async function check(c){
 const r=await call(c,'');
 if(!r.ok)throw await warumNicht(c);
 const d=await r.json();
 if(d.private!==true)throw fehler(`Das Repository „${c.repo}“ ist öffentlich. Dein Plan wäre für alle lesbar, darum speichert der Planer dort nicht. Lege ein neues mit der Einstellung „Private“ an.`,'oeffentlich');
 if(d.archived)throw fehler(`Das Repository „${c.repo}“ ist archiviert und nimmt nichts mehr an.`,'recht')}
async function warumNicht(c){
 const u=await ruf(c.key,'/user'),wer=u.ok?String((await u.json()).login||''):'';
 if(wer&&!gleich(wer,c.owner))return fehler(`Der Schlüssel gehört zum GitHub-Konto „${wer}“, eingetragen ist „${c.owner}“. Prüfe den Namen, oder nimm den Schlüssel des anderen Kontos.`,'name');
 let l=[];try{const r=await ruf(c.key,'/user/repos?per_page=100&affiliation=owner');if(r.ok)l=(await r.json()).filter(z=>z.private===true).map(z=>String(z.name))}catch(_){}
 return fehler(`Der Schlüssel ist gültig, sieht aber kein privates Repository „${c.repo}“. `+(l.length?`Er gilt für: ${l.slice(0,5).join(', ')}. Stimmt der Name?`:'Entweder es ist noch nicht angelegt, oder du hast es beim Schlüssel unter „Only select repositories“ nicht ausgewählt.'),'repo')}
/* Schreibprobe ohne Spuren: ein Baustein, den kein Stand benutzt. In einem ganz leeren Repository (409) zeigt es sich beim ersten Speichern. */
async function darf(c){const r=await call(c,'/git/blobs',{method:'POST',body:J({content:'Schreibprobe',encoding:'utf-8'})});if(r.status===404)throw fehler(RECHT,'recht')}
/* plan.json lesen. Unverändertes meldet GitHub mit 304, dann reicht der letzte Stand. Dateien über 1 MB kommen nur über ihre Kennung. */
let letzte=null;
async function lies(c,ref=''){
 const wo=c.owner+'/'+c.repo+c.key,kenn=!ref&&letzte?.wo===wo?letzte:null,g=await call(c,'/contents/'+FILE+ref,kenn?.tag?{headers:{'If-None-Match':kenn.tag}}:{});
 if(g.status===304)return kenn;
 if(!g.ok)return null;
 const f=await g.json();let t=f.content;
 if(!t&&f.size){const b=await call(c,'/git/blobs/'+f.sha);if(!b.ok)throw fehler('plan.json ließ sich nicht vollständig laden.','anfrage');t=(await b.json()).content}
 let R;try{R=unpack(un64(t||''))}catch(e){throw fehler(e.art==='neuer'?'Dein Plan auf GitHub stammt aus einer neueren Fassung des Planers. Lade diese Seite neu.':'Die Datei plan.json auf GitHub ist beschädigt. Auf diesem Gerät ist nichts verloren.',e.art||'kaputt',{sha:f.sha})}
 const z={sha:f.sha,R,tag:g.headers.get('etag'),wo};if(!ref)letzte=z;return z}
/* Kurz nach dem Speichern liefert GitHub manchmal noch den Stand davor. Der darf hier nichts zurückdrehen. */
let davor={sha:'',bis:0};
const warte=n=>new Promise(r=>setTimeout(r,250*(n+1)));
async function schreib(c,d,sha){
 const p=await call(c,'/contents/'+FILE,{method:'PUT',body:J({message:'ChronOS Kairos: Änderungen gespeichert',content:b64(pack(d)),...(sha?{sha}:{})})});
 if(p.status===404)throw fehler(RECHT,'recht');
 if(p.ok&&sha)davor={sha,bis:Date.now()+10000};
 return p.ok}
/* neu: beim Verbinden. Dann entsteht die Datei auch für einen leeren Plan, und fehlende Rechte fallen sofort auf. */
async function round(c,neu){
 for(let n=0;n<5;n++){
  const g=await lies(c),R=g?.R;
  if(!g||neu&&!n)await check(c);
  if(g&&g.sha===davor.sha&&Date.now()<davor.bis){if(cred===c)plan(4000);return}
  if(neu&&g&&!n)await darf(c);
  if(cred!==c)return;
  load();
  const O=R?merge(B,D,R):D;
  if(R&&same(O,R)){const anders=!same(D,O);D=O;B=kopie(R);store();if(anders||!n)fire(D);return}
  if(!R&&!neu&&!Object.keys(O.items).length&&!Object.keys(O.x).length){fire(D);return}
  const from=structuredClone(D);
  if(n===0&&g&&!neu)await check(c);
  if(!await schreib(c,O,g?.sha)){await warte(n);continue}
  if(cred!==c)return;
  /* Was während des Sendens hier geändert wurde, bleibt erhalten */
  load();D=merge(from,D,O);B=O;store();fire(D);if(!same(D,B))again=true;return}
 throw fehler('Der Abgleich ist gerade nicht gelungen. Der Planer versucht es gleich wieder.','konflikt')}

/* ---- Ablauf ---- */
const VOLL='Der Speicher dieses Browsers ist voll oder gesperrt. ';
function set(m,e){
 art=e?.art||'';msg=e?.message||'';mode=m;
 if(m==='fehler'&&e&&art==='schluessel')msg='Dein Schlüssel für GitHub ist abgelaufen oder ungültig. Trage unter „Speicher“ einen neuen ein. Deine Änderungen sind auf diesem Gerät gesichert.';
 if(voll&&(m!=='fehler'||!e)){mode='fehler';art='voll';msg=VOLL+(cred&&m==='ok'?'Dein Plan ist auf GitHub gesichert, auf diesem Gerät aber nicht.':'Änderungen bleiben nur bis zum Schließen erhalten. Lade eine Sicherung herunter.')}
 fire(null)}
function sync(neu){
 clearTimeout(timer);if(!cred||probe){set('lokal');return Promise.resolve()}if(busy){again=true;return busy}
 set('sendet');const c=cred,run=()=>round(c,neu===true),job=navigator.locks?navigator.locks.request('kairos2-abgleich',run):run();
 busy=job.then(()=>{busy=null;if(cred===c){zeit=Date.now();ruhe=0;set(dirty()?'sendet':'ok')}},e=>{busy=null;if(cred!==c)return;
  /* Mit einem abgelaufenen Schlüssel oder an der Grenze von GitHub bringt ständiges Nachfragen nichts */
  ruhe=e.art==='schluessel'?Date.now()+18e5:e.art==='grenze'?Date.now()+Math.min(e.warte,36e5):0;
  set(e.off?'offline':'fehler',e);if(e.off)plan(30000)}).then(()=>{if(again){again=false;plan(300)}});return busy}
/* Von selbst: nur, wenn gerade keine Ruhe verordnet ist. Ein Tipp auf „Jetzt abgleichen“ geht immer. */
const selbst=()=>{if(Date.now()>=ruhe)sync()};
function plan(ms){clearTimeout(timer);timer=setTimeout(selbst,ms)}
const touch=()=>{store();if(cred){if(mode==='ok')set('sendet');plan(2000)}};
load();
addEventListener('storage',e=>{if(e.key===KD){load();fire(D)}if(e.key===KC){cred=get(KC);if(!cred)location.reload()}});
addEventListener('online',selbst);document.addEventListener('visibilitychange',()=>{if(cred&&(document.visibilityState==='visible'||dirty()))selbst()});
setInterval(()=>{if(cred&&document.visibilityState==='visible'&&!busy)selbst()},60000);
addEventListener('beforeunload',e=>{if(cred&&dirty()&&!cred.keep)e.preventDefault()});
return{
 /* ops: [[Schlüssel, Datensatz oder null]]. Schlüssel mit Schrägstrich gehören zu x. */
 put(ops){load();for(const[k,o]of ops){const m=k.includes('/')?D.x:D.items;if(o)m[k]=o;else delete m[k]}touch()},
 cap(v){load();D.cap=v;touch()},
 sub(f){subs.push(f)},sync,dirty,
 /* Beispielplan: Er liegt nur im Arbeitsspeicher. Solange er offen ist, schreibt der Speicher nichts auf das Gerät, gleicht nichts ab und verbindet nichts. probe(null) holt den eigenen Stand zurück. */
 probe(d){if(d&&cred)return false;clearTimeout(timer);probe=!!d;D=d?{...leer(),...d}:leer();B=null;load();fire(D);return true},get inProbe(){return probe},
 get data(){return D},get cred(){return cred&&{owner:cred.owner,repo:cred.repo,keep:cred.keep}},get mode(){return mode},get msg(){return msg},
 /* art: schluessel, recht, repo, name, oeffentlich, grenze, kaputt, neuer, konflikt, voll. zeit: letzter gelungener Abgleich */
 get art(){return art},get zeit(){return zeit},
 /* Prüft Zugang und Ort, ändert nichts. Ergebnis {owner,repo,key,fern: Einträge auf GitHub oder null, eigen: Einträge hier, die dort fehlen oder anders sind} */
 async pruefe({owner='',repo='',key='',keep=true}){
  key=String(key).replace(/\s/g,'');owner=String(owner).trim();repo=String(repo).trim();
  if(/^(sk-|AIza)/.test(key))throw fehler('Das ist der Schlüssel einer KI. Hier gehört der Schlüssel von GitHub hin, er beginnt mit „github_pat_“.','form');
  if(!/^[\x21-\x7e]{20,300}$/.test(key))throw fehler('Füge den ganzen Schlüssel von GitHub ein. Er beginnt mit „github_pat_“.','form');
  const name=/^(?!\.+$)[\w.-]{1,100}$/;
  if(!name.test(repo)||owner&&!name.test(owner))throw fehler('Prüfe Kontoname und Repository. Leerzeichen und Umlaute kommen darin nicht vor.','form');
  if(!owner){const u=await ruf(key,'/user');owner=u.ok?String((await u.json()).login||''):'';if(!name.test(owner))throw fehler('Der Schlüssel verrät das Konto nicht. Trage deinen GitHub-Namen ein.','name')}
  const c={owner,repo,key,keep:!!keep};await check(c);
  const g=await lies(c);if(g)await darf(c);
  const R=g?.R,l=Object.entries(D.items);
  return{...c,fern:R?Object.keys(R.items).length:null,eigen:R?l.filter(([k,v])=>!eq(v,R.items[k])).length:l.length}},
 /* c von pruefe(). nur: den Plan von GitHub nehmen, der hiesige entfällt. Misslingt es, bleibt alles, wie es war. */
 async connect(c,{nur=false}={}){
  if(probe)throw Error('Gerade ist das Beispiel offen. Beende es zuerst, dann verbinde deinen eigenen Plan.');
  await check(c);const g=nur&&await lies(c);if(busy)await busy;clearTimeout(timer);again=false;
  const alt={cred,D,B},leg=()=>{for(const s of[localStorage,sessionStorage]){s.removeItem(KC);s.removeItem(KD)}if(cred)try{box().setItem(KC,J(cred))}catch(_){voll=true}store()};
  if(g){D=leer();B=null}else if(cred&&!(gleich(cred.owner,c.owner)&&gleich(cred.repo,c.repo)))B=null;
  cred={owner:c.owner,repo:c.repo,key:c.key,keep:!!c.keep};ruhe=0;leg();await sync(true);
  if(mode==='fehler'&&art!=='voll'){const e=fehler(msg,art);cred=alt.cred;B=alt.B;if(g)D=alt.D;leg();set(cred?'sendet':'lokal');fire(D);if(cred)plan(300);throw e}
  if(g)fire(D)},
 /* Für das Verbinden eines weiteren Geräts. Nur js/geraete.js benutzt das und verschlüsselt es sofort. */
 exportiere:()=>cred&&{owner:cred.owner,repo:cred.repo,key:cred.key},
 /* Beschädigte plan.json durch den Plan dieses Geräts ersetzen. Die alte Datei bleibt im Verlauf auf GitHub. */
 async ersetze(){
  const c=cred;if(!c||probe)return;await check(c);let sha='';
  try{sha=(await lies(c))?.sha}catch(e){if(e.art!=='kaputt')throw e;sha=e.sha}
  const d=kopie(D);if(!await schreib(c,d,sha))throw fehler('Das hat nicht geklappt. Versuche es noch einmal.','konflikt');
  B=d;store();fire(D);await sync()},
 forget(){cred=null;probe=false;clearTimeout(timer);for(const s of[localStorage,sessionStorage]){for(const k of[KC,KD,'kairos2-ui','kairos2-ki','kairos2-ki-nutzung','kairos2-ki-verlauf','kairos2-ki-nr'])s.removeItem(k)}try{indexedDB.deleteDatabase('kairos2-ordner')}catch(_){}D=leer();B=null},
 /* Frühere Fassungen aus dem Verlauf des privaten Repositorys */
 /* bis: nur Fassungen bis zu diesem Zeitpunkt (ISO). seite ab 1, neueste zuerst. */
 async verlauf({bis='',seite=1,zahl=60}={}){if(!cred)return[];const r=await call(cred,'/commits?'+new URLSearchParams({path:FILE,per_page:zahl,page:seite,...(bis?{until:bis}:{})}));if(r.status===409||r.status===404)return[];if(!r.ok)throw Error('Der Verlauf ließ sich nicht laden.');return(await r.json()).map(c=>({sha:String(c.sha),zeit:String(c.commit?.committer?.date||'')}))},
 async fassung(sha){if(!cred||!/^[0-9a-f]{40}$/.test(sha))throw Error('Diese Fassung ist nicht erreichbar.');const g=await lies(cred,'?ref='+sha);if(!g)throw Error('Diese Fassung ist nicht erreichbar.');return g.R},
 pack:()=>pack(D),unpack,merge}
})();
