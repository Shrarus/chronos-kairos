'use strict';
/* Storage: a copy on the device, synced with plan.json in a private GitHub repository.
   Version 2: items = goals, stages and steps. x = everything else (metrics, daily values, settings, journal).
   Version 1 (only items) is read and converted the next time the plan is saved. */
const Store=(()=>{
const API='https://api.github.com',FILE='plan.json',KD='kairos2-daten',KC='kairos2-zugang';
const J=JSON.stringify,NIX=Object.freeze({});
const leer=()=>({items:{},x:{},cap:10});

/* ---- Comparison ---- For entries 0 or empty counts as missing, for x an entered 0 counts. */
const da=(v,x)=>x?v!==undefined&&v!==null&&v!=='':!!v;
const canon=(o,x)=>o==null?'':J(Object.keys(o).filter(k=>k!=='u'&&da(o[k],x)).sort().map(k=>[k,o[k]]));
const eq=(a,b,x)=>canon(a,x)===canon(b,x);
const mapSame=(a,b,x)=>{const k=Object.keys(a);return k.length===Object.keys(b).length&&k.every(i=>b[i]&&eq(a[i],b[i],x))};
const same=(a,b)=>a.cap===b.cap&&mapSame(a.items,b.items)&&mapSame(a.x||NIX,b.x||NIX,true);

/* ---- Device ---- */
const get=(k,orte=['localStorage','sessionStorage'])=>{for(const n of orte){try{const v=self[n].getItem(k);if(v)return JSON.parse(v)}catch(_){}}return null};
let cred=get(KC),D=leer(),B=null,mode='lokal',msg='',subs=[],timer=0,busy=null,again=false,probe=false;
/* art: id of the last error. voll: the browser accepts nothing more, then memory is what counts. ruhe: until then the planner does not ask by itself. */
let art='',voll=false,ruhe=0,zeit=0;
const ort=()=>cred&&!cred.keep?'sessionStorage':'localStorage',box=()=>self[ort()];
/* Of the last common state only what has changed since is stored on the device (a, 0 means: did not exist). b:1 means: same as d.
   With a large plan two full copies would be too much for Safari. w: id of the file that is on its way, see schreib(). */
const kopie=d=>({items:{...d.items},x:{...d.x},cap:d.cap});
const anders=(a,b,x)=>{const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(!eq(a[k],b[k],x))o[k]=b[k]||0;return o};
const drauf=(m,a)=>{const o={...m};for(const k in a)if(a[k])o[k]=a[k];else delete o[k];return o};
let W='';
const load=()=>{if(probe||voll)return;const s=get(KD,[ort()]);if(s&&s.d){D={...leer(),...s.d};W=s.w||'';B=s.b===1?kopie(D):s.a?{items:drauf(D.items,s.a.items),x:drauf(D.x,s.a.x),cap:s.a.cap}:s.b?{...leer(),...s.b}:null}};
const store=()=>{if(probe)return;try{box().setItem(KD,J({d:D,...(!B?{b:null}:same(D,B)?{b:1}:{a:{cap:B.cap,items:anders(D.items,B.items),x:anders(D.x,B.x,true)}}),...(W&&{w:W})}));voll=false}catch(_){voll=true;set('fehler')}};
const dirty=()=>!probe&&!!cred&&(!B||!same(D,B));
const fire=data=>subs.forEach(f=>f(data));
const fehler=(text,art,x)=>Object.assign(Error(text),{art,...x}),aus=()=>fehler('GitHub cannot be reached right now. Check your internet connection.','netz',{off:true});

/* ---- File format ---- one entry per line, so that the history on GitHub stays readable */
const zeilen=m=>'{\n'+Object.keys(m).sort().map(k=>J(k)+':'+J(m[k])).join(',\n')+'\n}';
const pack=d=>'{"v":2,"cap":'+J(d.cap)+',"items":'+zeilen(d.items)+',"x":'+zeilen(d.x||NIX)+'}\n';
/* The ids of the entries also go into notes and calendar files, so only the characters the planner itself uses are let in. */
const karte=m=>!!m&&typeof m==='object'&&!Array.isArray(m)&&Object.entries(m).every(([k,i])=>k!=='__proto__'&&i&&typeof i==='object'&&!Array.isArray(i));
/* A record is flat. Anything nested does not come from the planner and could stall it while reading, so it is dropped here. */
const flach=m=>{for(const i of Object.values(m))for(const f of Object.keys(i))if(typeof i[f]==='object')delete i[f];return m};
const NEUER=()=>Programm.art?'Get the new version of the program.':'Reload this page.';
const unpack=t=>{
 let d;try{d=JSON.parse(t)}catch(_){throw fehler('The file is damaged and cannot be read.','kaputt')}
 if(d?.v>2)throw fehler('This file comes from a newer version of the planner. '+NEUER(),'neuer');
 if((d?.v!==1&&d?.v!==2)||!karte(d.items)||!Object.keys(d.items).every(k=>/^[A-Za-z0-9_-]{1,80}$/.test(k))||(d.x!==undefined&&!karte(d.x)))throw fehler('This file is not a ChronOS Kairos plan.','kaputt');
 return{v:d.v,items:flach(d.items),x:flach(d.v===2&&d.x||{}),cap:+d.cap||10}};

/* ---- Three-way sync per field ---- b = last common state, l = this device, r = GitHub.
   Time accounts (t/...) are added up so that two devices do not lose minutes on the same day.
   If both have written a journal on the same day, or a first note on the same entry, both texts are kept. */
const beide=(a,b)=>a.includes(b)?a:b.includes(a)?b:a+'\n\n'+b;
function mergeMap(b,l,r,x){
 const o={},w=v=>J(x?v??'':v||'');
 for(const k of new Set([...Object.keys(l),...Object.keys(r)])){
  const vor=b[k],hier=l[k],dort=r[k];
  if(eq(hier,vor,x)){if(dort)o[k]=dort}
  else if(eq(dort,vor,x)){if(hier)o[k]=hier}
  else if(!hier||!dort)o[k]=hier||dort;
  else{
   const m={...dort},summe=x&&k.startsWith('t/'),text=x?k.startsWith('j/')&&'t':'n';
   for(const f of new Set([...Object.keys(hier),...Object.keys(vor||NIX)])){
    if(vor&&w(hier[f])===w(vor[f]))continue;
    if(summe&&f!=='u')m[f]=Math.max(0,(+dort[f]||0)+(+hier[f]||0)-(+vor?.[f]||0));
    else if(hier[f]===undefined)delete m[f];
    else if(f===text&&hier[f]&&dort[f]&&!vor?.[f])m[f]=beide(String(dort[f]),String(hier[f]));
    else m[f]=hier[f]}
   o[k]=m}}
 return o}
/* First contact without a common state: what is only on one side stays. For equal entries the one changed last wins,
   for records the fields complement each other. The same minutes are often on both sides, so there the larger value counts. */
function erste(l,r){
 const items={...l.items},x={...(l.x||NIX)};
 for(const[k,v]of Object.entries(r.items))if(!items[k]||(+items[k].u||0)<=(+v.u||0))items[k]=v;
 for(const[k,v]of Object.entries(r.x||NIX)){
  const hier=x[k];x[k]={...hier,...v};
  if(hier&&k.startsWith('t/'))for(const f in hier)x[k][f]=Math.max(+hier[f]||0,+v[f]||0);
  if(hier?.t&&v.t&&k.startsWith('j/'))x[k].t=beide(String(v.t),String(hier.t))}
 return{items,x,cap:r.cap}}
/* Without b (no common state yet) the rules of the first contact apply */
function merge(b,l,r){
 const o=b?{items:mergeMap(b.items,l.items,r.items),x:mergeMap(b.x||NIX,l.x||NIX,r.x||NIX,true),cap:l.cap!==b.cap?l.cap:r.cap}:erste(l,r);
 /* If a sub-item is changed here while it is deleted there together with its goal, both are kept */
 for(let weiter=true;weiter;){weiter=false;for(const i of Object.values(o.items))if(i.p&&!o.items[i.p]){const p=l.items[i.p]||r.items[i.p]||b?.items[i.p];if(p){o.items[i.p]=p;weiter=true}}}
 return o}

/* ---- GitHub ---- */
const b64=s=>{const u=new TextEncoder().encode(s);let r='';for(let i=0;i<u.length;i+=8192)r+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(r)};
const un64=s=>{const t=atob(s.replace(/\s/g,'')),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return new TextDecoder().decode(u)};
const RECHT='This token is not allowed to write to the repository. It needs the “Contents” permission with “Read and write”. Create a new token.';
/* One request. The caller handles 304, 404, 409 and 422, everything else becomes an error with text and id (art) here. */
async function ruf(key,pfad,opt={}){
 let r;
 try{r=await fetch(API+pfad,{cache:'no-store',signal:AbortSignal.timeout?.(60000),...opt,headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',Authorization:'Bearer '+key,...opt.headers}})}catch(_){throw aus()}
 if(r.ok||[304,404,409,422].includes(r.status))return r;
 if(r.status>=500)throw aus();
 if(r.status===401)throw fehler('The token has expired or is not valid.','schluessel');
 const text=String((await r.json().catch(()=>null))?.message||'').slice(0,200),warte=+r.headers.get('retry-after')||0,neu=+r.headers.get('x-ratelimit-reset')||0;
 if(r.status===429||warte||r.headers.get('x-ratelimit-remaining')==='0'||/rate limit|login attempts/i.test(text))throw fehler('GitHub is not accepting any more requests right now. The planner will try again later.','grenze',{warte:warte?warte*1e3:Math.max(60000,neu*1e3-Date.now())});
 if(r.status===403)throw fehler(RECHT,'recht');
 throw fehler('GitHub reports error '+r.status+(text?': '+text:'')+'.','anfrage')}
const call=(c,pfad,opt)=>ruf(c.key,'/repos/'+c.owner+'/'+c.repo+pfad,opt);
const gleich=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
/* Does the repository exist, and is it private? Otherwise an answer that says what is wrong. */
async function check(c){
 const r=await call(c,'');
 if(!r.ok)throw await warumNicht(c);
 const d=await r.json();
 if(d.private!==true)throw fehler(`The repository “${c.repo}” is public. Everyone could read your plan, so the planner does not save there. Create a new one with the “Private” setting.`,'oeffentlich');
 if(d.archived)throw fehler(`The repository “${c.repo}” is archived and accepts no changes.`,'recht')}
async function warumNicht(c){
 const u=await ruf(c.key,'/user'),wer=u.ok?String((await u.json()).login||''):'';
 if(wer&&!gleich(wer,c.owner))return fehler(`The token belongs to the GitHub account “${wer}”, but you entered “${c.owner}”. Check the name or use the token of the other account.`,'name');
 let l=[];try{const r=await ruf(c.key,'/user/repos?per_page=100&affiliation=owner');if(r.ok)l=(await r.json()).filter(z=>z.private===true).map(z=>String(z.name))}catch(_){}
 return fehler(`The token is valid but cannot see a private repository named “${c.repo}”. `+(l.length?`It works for: ${l.slice(0,5).join(', ')}. Is the name correct?`:'Either the repository does not exist yet, or you did not select it for the token under “Only select repositories”.'),'repo')}
/* Write test without traces: a blob that no state uses. In a completely empty repository (409) it shows on the first save. */
async function darf(c){const r=await call(c,'/git/blobs',{method:'POST',body:J({content:'Write test',encoding:'utf-8'})});if(r.status===404)throw fehler(RECHT,'recht')}
/* Read plan.json. GitHub reports 304 if nothing has changed, then the last state is enough. Files over 1 MB only come by their id. */
let letzte=null;
async function lies(c,ref=''){
 const wo=c.owner+'/'+c.repo+c.key,kenn=!ref&&letzte?.wo===wo?letzte:null,g=await call(c,'/contents/'+FILE+ref,kenn?.tag?{headers:{'If-None-Match':kenn.tag}}:{});
 if(g.status===304)return kenn;
 if(!g.ok)return null;
 const f=await g.json();let t=f.content;
 if(!t&&f.size){const b=await call(c,'/git/blobs/'+f.sha);if(!b.ok)throw fehler('plan.json could not be loaded completely.','anfrage');t=(await b.json()).content}
 let R;try{R=unpack(un64(t||''))}catch(e){throw fehler(e.art==='neuer'?'Your plan on GitHub comes from a newer version of the planner. '+NEUER():'The file plan.json on GitHub is damaged. Nothing is lost on this device.',e.art||'kaputt',{sha:f.sha})}
 const z={sha:f.sha,R,tag:g.headers.get('etag'),wo};if(!ref)letzte=z;return z}
/* Shortly after saving, GitHub sometimes still returns the state before. It must not turn anything back here. */
let davor={sha:'',bis:0};
const warte=n=>new Promise(r=>setTimeout(r,250*(n+1)));
/* If the answer never arrives (no signal, app closed), the file may have been saved anyway. If that went unnoticed, the same minutes
   would count twice next time. So the device notes in W beforehand what Git will call this file. ankam() settles it at the next sync.
   After ok the caller sets B and clears W. */
async function schreib(c,d,sha){
 const t=pack(d),w=await kennung(t);if(cred!==c)return{ok:false};
 load();W=w;store();
 const p=await call(c,'/contents/'+FILE,{method:'PUT',body:J({message:'ChronOS Kairos: changes saved',content:b64(t),...(sha?{sha}:{})})});
 if(!p.ok&&cred===c){load();W='';store()}
 if(p.status===404)throw fehler(RECHT,'recht');
 if(p.ok&&sha)davor={sha,bis:Date.now()+10000};
 return{ok:p.ok,w}}
async function kennung(t){
 const E=new TextEncoder(),u=E.encode(t),k=E.encode('blob '+u.length+'\0'),b=new Uint8Array(k.length+u.length);b.set(k);b.set(u,k.length);
 /* Older repositories use SHA-1 names, new ones SHA-256. Before the first file there is no way to tell, so both, separated by a space. */
 try{const l=[];for(const art of['SHA-1','SHA-256'])l.push(Array.from(new Uint8Array(await crypto.subtle.digest(art,b)),z=>z.toString(16).padStart(2,'0')).join(''));return l.join(' ')}catch(_){return''}}
const heisst=(w,sha)=>!!sha&&w.split(' ').includes(sha);
/* If the file w is on GitHub, it is the last common state, even if another device has written since */
async function ankam(c,g,w){
 let R=heisst(w,g.sha)?g.R:null;const id=w.split(' ').find(z=>z.length===g.sha.length);if(!R&&id){const b=await call(c,'/git/blobs/'+id);if(b.ok)R=unpack(un64((await b.json()).content||''))}
 if(cred!==c)return;load();if(W!==w)return;if(R)B=kopie(R);W='';store()}
/* neu: when connecting. The file is then created for an empty plan too, and missing permissions show at once. */
async function round(c,neu){
 let mein='';
 for(let n=0;n<5;n++){
  const g=await lies(c),R=g?.R;
  if(!g||neu&&!n)await check(c);
  if(g&&g.sha===davor.sha&&Date.now()<davor.bis){if(cred===c)plan(4000);return}
  if(neu&&g&&!n)await darf(c);
  if(cred!==c)return;
  load();
  if(g&&W){await ankam(c,g,W);if(cred!==c)return}
  /* On a retry: the attempt before was reported as rejected but is there */
  if(heisst(mein,g?.sha)){B=kopie(R);store()}
  const O=R?merge(B,D,R):D,neues=!same(D,O);
  if(R&&same(O,R)){D=O;B=kopie(R);store();if(neues||!n)fire(D);return}
  if(!R&&!neu&&!Object.keys(O.items).length&&!Object.keys(O.x).length){fire(D);return}
  /* The state here builds on the one from GitHub even before sending. That keeps the comparison right if sending fails. */
  const raus=kopie(O);if(R){D=O;B=kopie(R);store();if(neues)fire(D)}
  if(n===0&&g&&!neu)await check(c);
  const p=await schreib(c,raus,g?.sha);if(!p.ok){mein=p.w;await warte(n);continue}
  if(cred!==c)return;
  /* What was changed here while sending is already in D */
  load();B=raus;W='';store();fire(D);if(!same(D,B))again=true;return}
 throw fehler('The sync did not work this time. The planner will try again shortly.','konflikt')}

/* ---- Sequence ---- */
const VOLL=()=>Programm.art?'The storage of the program is full or blocked. ':'The storage of this browser is full or blocked. ';
function set(m,e){
 art=e?.art||'';msg=e?.message||'';mode=m;
 if(m==='fehler'&&e&&art==='schluessel')msg='Your GitHub token has expired or is not valid. Enter a new one under “Storage”. Your changes are saved on this device.';
 if(voll&&(m!=='fehler'||!e)){mode='fehler';art='voll';msg=VOLL()+(cred&&m==='ok'?'Your plan is saved on GitHub, but not on this device.':'Changes are only kept until you close it. Download a backup.')}
 fire(null)}
function sync(neu){
 clearTimeout(timer);if(!cred||probe){set('lokal');return Promise.resolve()}if(busy){again=true;return busy}
 set('sendet');const c=cred,run=()=>round(c,neu===true);
 /* If a sleeping window holds the lock, it goes on without it after a while. The version on GitHub protects the data then too. */
 const job=navigator.locks?navigator.locks.request('kairos2-abgleich',{signal:AbortSignal.timeout?.(90000)},run).catch(e=>/^(Timeout|Abort)Error$/.test(e.name)?run():Promise.reject(e)):run();
 busy=job.then(()=>{busy=null;if(cred===c){zeit=Date.now();ruhe=0;set(dirty()?'sendet':'ok')}},e=>{busy=null;if(cred!==c)return;
  /* With an expired token or at the limit of GitHub, asking again and again does not help */
  ruhe=e.art==='schluessel'?Date.now()+18e5:e.art==='grenze'?Date.now()+Math.min(e.warte,36e5):0;
  set(e.off?'offline':'fehler',e);if(e.off)plan(30000)}).then(()=>{if(again){again=false;plan(300)}});return busy}
/* By itself: only when no pause is set. A tap on “Sync now” always works. */
const selbst=()=>{if(Date.now()>=ruhe)sync()};
function plan(ms){clearTimeout(timer);timer=setTimeout(selbst,ms)}
const touch=()=>{store();if(cred){if(mode==='ok')set('sendet');plan(2000)}};
load();
addEventListener('storage',e=>{
 /* Removed from the device in another window: the plan must not reappear here */
 if(e.key===KD){if(!probe&&!voll&&ort()==='localStorage'&&!get(KD))return location.reload();load();fire(D)}
 /* Connected there or a new token entered: carry on with it right away */
 if(e.key===KC){cred=get(KC);if(!cred)return location.reload();ruhe=0;plan(300)}});
addEventListener('online',selbst);document.addEventListener('visibilitychange',()=>{if(cred&&(document.visibilityState==='visible'||dirty()))selbst()});
setInterval(()=>{if(cred&&document.visibilityState==='visible'&&!busy)selbst()},60000);
addEventListener('beforeunload',e=>{if(cred?dirty()&&(voll||!cred.keep):voll)e.preventDefault()});
return{
 /* ops: [[key, record or null]]. Keys with a slash belong to x. */
 put(ops){load();for(const[k,o]of ops){const m=k.includes('/')?D.x:D.items;if(o)m[k]=o;else delete m[k]}touch()},
 cap(v){load();D.cap=v;touch()},
 sub(f){subs.push(f)},sync,dirty,
 /* Example plan: it is only in memory. While it is open, the storage writes nothing to the device, syncs nothing and connects nothing. probe(null) brings your own state back. */
 probe(d){if(d&&cred)return false;clearTimeout(timer);probe=!!d;D=d?{...leer(),...d}:leer();B=null;W='';load();fire(D);return true},get inProbe(){return probe},
 get data(){return D},get cred(){return cred&&{owner:cred.owner,repo:cred.repo,keep:cred.keep}},get mode(){return mode},get msg(){return msg},
 /* art: schluessel, recht, repo, name, oeffentlich, grenze, kaputt, neuer, konflikt, voll. zeit: last successful sync */
 get art(){return art},get zeit(){return zeit},
 /* Checks access and place, changes nothing. Result {owner,repo,key,fern: entries on GitHub or null, eigen: entries here that are missing or different there} */
 async pruefe({owner='',repo='',key='',keep=true}){
  key=String(key).replace(/\s/g,'');owner=String(owner).trim();repo=String(repo).trim();
  if(/^(sk-|AIza)/.test(key))throw fehler('This is the key of an AI provider. You need the token from GitHub here, it starts with “github_pat_”.','form');
  if(!/^[\x21-\x7e]{20,300}$/.test(key))throw fehler('Paste the whole GitHub token. It starts with “github_pat_”.','form');
  const name=/^(?!\.+$)[\w.-]{1,100}$/;
  if(!name.test(repo)||owner&&!name.test(owner))throw fehler('Check the account name and the repository. They cannot contain spaces or accented letters.','form');
  if(!owner){const u=await ruf(key,'/user');owner=u.ok?String((await u.json()).login||''):'';if(!name.test(owner))throw fehler('The token does not reveal the account. Enter your GitHub name.','name')}
  const c={owner,repo,key,keep:!!keep};await check(c);
  const g=await lies(c);if(g)await darf(c);
  const R=g?.R,l=Object.entries(D.items);
  return{...c,fern:R?Object.keys(R.items).length:null,eigen:R?l.filter(([k,v])=>!eq(v,R.items[k])).length:l.length}},
 /* c from pruefe(). nur: take the plan from GitHub, the one here is dropped. If it fails, everything stays as it was. */
 async connect(c,{nur=false}={}){
  if(probe)throw Error('The example is open right now. Leave it first, then connect your own plan.');
  await check(c);const g=nur&&await lies(c);if(busy)await busy;clearTimeout(timer);again=false;
  /* Only the other place is cleaned up. Access that is missing for a moment would reload other windows. */
  const alt={cred,D,B,W},leg=()=>{for(const s of[localStorage,sessionStorage]){if(!cred||s!==box())s.removeItem(KC);if(s!==box())s.removeItem(KD)}if(cred)try{box().setItem(KC,J(cred))}catch(_){voll=true}store()};
  if(g){D=leer();B=null}else if(cred&&!(gleich(cred.owner,c.owner)&&gleich(cred.repo,c.repo)))B=null;if(!B)W='';
  cred={owner:c.owner,repo:c.repo,key:c.key,keep:!!c.keep};ruhe=0;leg();await sync(true);
  if(mode==='fehler'&&art!=='voll'){const e=fehler(msg,art);({cred,D,B,W}=alt);leg();set(cred?'sendet':'lokal');fire(D);if(cred)plan(300);throw e}
  if(g)fire(D)},
 /* For connecting another device. Only js/devices.js uses this and encrypts it at once. */
 exportiere:()=>cred&&{owner:cred.owner,repo:cred.repo,key:cred.key},
 /* Replace a damaged plan.json with the plan of this device. The old file stays in the history on GitHub. */
 async ersetze(){
  const c=cred;if(!c||probe)return;await check(c);let sha='';
  try{sha=(await lies(c))?.sha}catch(e){if(e.art!=='kaputt')throw e;sha=e.sha}
  const d=kopie(D);if(!(await schreib(c,d,sha)).ok)throw fehler('That did not work. Please try again.','konflikt');
  load();B=d;W='';store();fire(D);await sync()},
 forget(){cred=null;probe=voll=false;clearTimeout(timer);for(const s of[localStorage,sessionStorage]){for(const k of[KC,KD,'kairos2-ui','kairos2-ki','kairos2-ki-nutzung','kairos2-ki-verlauf','kairos2-ki-nr'])s.removeItem(k)}try{indexedDB.deleteDatabase('kairos2-ordner')}catch(_){}D=leer();B=null;W=''},
 /* Earlier versions from the history of the private repository */
 /* bis: only versions up to this time (ISO). seite from 1, newest first. */
 async verlauf({bis='',seite=1,zahl=60}={}){if(!cred)return[];const r=await call(cred,'/commits?'+new URLSearchParams({path:FILE,per_page:zahl,page:seite,...(bis?{until:bis}:{})}));if(r.status===409||r.status===404)return[];if(!r.ok)throw Error('The history could not be loaded.');return(await r.json()).map(c=>({sha:String(c.sha),zeit:String(c.commit?.committer?.date||'')}))},
 async fassung(sha){if(!cred||!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(sha))throw Error('This version cannot be reached.');const g=await lies(cred,'?ref='+sha);if(!g)throw Error('This version cannot be reached.');return g.R},
 pack:()=>pack(D),unpack,merge}
})();
