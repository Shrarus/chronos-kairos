'use strict';
/* Devices: the “Storage” dialog, the connection to GitHub, another device by QR code, installing as an app and new versions.
   P.mod.geraete.oeffne(teil) opens the dialog, teil = 'github' | 'koppeln' (accept a package) | 'verbinden' (show the QR code) | 'sicherung' | 'installieren' */
{
const{$,h,set,S,act,sub,chg,toast,sheet,today}=P,U=navigator;
const viele=n=>P.pl(n,'entry','entries'),anzahl=()=>P.items().length,uhr=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const kiDa=()=>typeof KI!=='undefined'&&!!KI.exportiere;

/* ==================== Which device is this? ==================== */
const UA=U.userAgent,finger=U.maxTouchPoints>1;
const G={
 apfel:/iPhone|iPad|iPod/.test(UA)||/Macintosh/.test(UA)&&finger,/* iPads pretend to be a Mac */
 ipad:/iPad/.test(UA)||/Macintosh/.test(UA)&&finger,
 android:/Android/.test(UA),fuchs:/Firefox\//.test(UA),windows:/Windows/.test(UA)};
G.mac=/Macintosh/.test(UA)&&!G.apfel;
G.safari=/Safari\//.test(UA)&&!/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\/|Android/.test(UA);
G.handy=G.apfel||G.android;
const alsApp=()=>U.standalone===true||['standalone','minimal-ui','window-controls-overlay'].some(m=>matchMedia(`(display-mode: ${m})`).matches);

/* ==================== The package for another device ====================
   Layout: version (1 byte), expiry in seconds (4), salt (16), initial value (12), then AES-GCM. The header is protected too, so the expiry cannot be extended.
   The code has 10 characters of 5 bits each, 50 bits in total. Whoever photographs the picture can guess at leisure: with 1,000,000 rounds of PBKDF2 a very fast
   graphics card manages roughly 10,000 tries per second, so almost 2,000 years for half of all codes. The token in the package is valid for one year at most. */
const ABC='0123456789ABCDEFGHJKMNPQRSTVWXYZ',RUNDEN=1e6,FRIST=15*60;
const b64=u=>btoa(Array.from(u,b=>String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const un64=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const codeNeu=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>ABC[b&31]).join('');
/* Mix-ups when typing: O is 0, I and L are 1 */
const codeRein=t=>String(t).toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'');
const codeZeig=c=>c.slice(0,5)+'-'+c.slice(5);
async function schluessel(code,salz){
 if(!crypto.subtle)throw Error('The browser only allows encryption at addresses that start with https.');
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:salz,iterations:RUNDEN},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function packe(inhalt,code,bis){
 const kopf=new Uint8Array(33);kopf[0]=1;new DataView(kopf.buffer).setUint32(1,bis);crypto.getRandomValues(kopf.subarray(5));
 const c=await crypto.subtle.encrypt({name:'AES-GCM',iv:kopf.slice(21),additionalData:kopf},await schluessel(code,kopf.slice(5,21)),new TextEncoder().encode(JSON.stringify(inhalt)));
 const alles=new Uint8Array(33+c.byteLength);alles.set(kopf);alles.set(new Uint8Array(c),33);return b64(alles)}
/* Takes the bare package or the whole link. Throws errors with a text for the user. */
function lies(text){
 const t=String(text).replace(/\s/g,'').replace(/^.*#koppeln=/,'');let u=null;
 if(/^[\w-]{80,8000}$/.test(t))try{u=un64(t)}catch(_){}
 if(!u||u[0]!==1)throw Error('This is not a complete package. Copy the whole text on the other device once more.');
 return{t,u,bis:new DataView(u.buffer).getUint32(1)}}
const abgelaufen=p=>{if(p.bis*1000<Date.now())throw Error('This package has expired, it is only valid for 15 minutes. Create a new one on the other device. If that does not help, check the time on both devices.')};
async function entpacke(text,code){
 const p=lies(text),c=codeRein(code);abgelaufen(p);
 if(c.length!==10)throw Error('The code has ten characters.');
 let d;try{d=await crypto.subtle.decrypt({name:'AES-GCM',iv:p.u.slice(21,33),additionalData:p.u.slice(0,33)},await schluessel(c,p.u.slice(5,21)),p.u.slice(33))}catch(e){if(!crypto.subtle)throw e;throw Error('The code does not match this package. Check every character.')}
 return JSON.parse(new TextDecoder().decode(d))}
/* What comes along: access to GitHub, the AI if wanted, look and settings of this device */
const look=()=>{try{return JSON.parse(localStorage.getItem('kairos2-look'))||{}}catch(_){return{}}};
const inhalt=o=>({g:Store.exportiere(),...(o.ki&&kiDa()?{k:KI.exportiere()}:{}),...(o.look?{l:{look:document.documentElement.dataset.look,mv:look().mv!==false},f:Object.fromEntries(Object.entries(S.fn).filter(([k])=>P.FN[k.split('.')[0]]?.local))}:{})});
/* In the program the page has no address that another device knows. There the link leads to the version on the web. */
const adresse=()=>Programm.art?Programm.seite:location.href.split(/[?#]/)[0].replace(/index\.html$/,'');
const nurHier=()=>/^(localhost|127\.|\[::1\])/.test(location.hostname);

/* ==================== Connect another device: show the QR code ==================== */
let Z=null;/* {ki,look,code,bis,paket,link,qr,fehler,blatt} */
const rest=()=>Math.max(0,Z.bis-Math.floor(Date.now()/1000));
const kiNamen=()=>{const hat=KI.stand().hat||{};return Object.keys(hat).filter(k=>hat[k]&&k!=='lokal'&&k!=='abo').map(k=>KI.ANB[k]?.name||k).join(', ')};
async function erzeuge(){
 const z=Z;Object.assign(z,{paket:'',qr:null,fehler:'',code:codeNeu(),bis:Math.floor(Date.now()/1000)+FRIST});const lauf=z.lauf={};z.blatt?.set(zeigHtml());
 try{
  const p=await packe(inhalt(z),z.code,z.bis);if(Z!==z||z.lauf!==lauf)return;
  z.paket=p;z.link=location.protocol==='file:'?'':adresse()+'#koppeln='+p;
  if(z.link)z.qr=QR.matrix(z.link,{stufe:z.link.length>QR.platz(18,'M')?'L':'M'})
 }catch(e){if(Z!==z)return;z.fehler=e.message;console.warn('Package:',e.name)}
 z.blatt?.set(zeigHtml())}
const qrBild=m=>h`<svg class="gr-bild" viewBox="-4 -4 ${m.n+8} ${m.n+8}" role="img" aria-label="QR code for connecting" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h${m.n+8}v${m.n+8}h-${m.n+8}z"/><path fill="#000" d="${QR.pfad(m)}"/></svg>`;
function zeigHtml(){
 const z=Z,aus=z.paket&&!rest(),text=z.link||z.paket;
 const code=h`<div class="gr-code"><span>Code</span><b>${codeZeig(z.code)}</b><small data-rest>${aus?'expired':restText()}</small></div>`;
 const ohne=h`<p>Send yourself the package, for example as a message. On the other device, open Kairos, then “Storage” and “Copy from another device”. Do not put the code in the message, type it in there.</p><textarea class="f gr-paket" readonly rows="3" aria-label="Package as text">${text}</textarea><div class="row mt"><button type="button" class="b" data-act="gr.kopie">Copy package</button>${U.share?h`<button type="button" class="b" data-act="gr.teile">Share</button>`:''}</div>`;
 return h`<div class="gr-kop">
  <div class="gr-links">${z.fehler?h`<p class="bad" role="alert">The package could not be created: ${z.fehler}</p>`:!z.paket?h`<div class="gr-bild gr-wart" role="status">Encrypting</div>`:aus?h`<div class="gr-bild gr-wart">Expired</div>`:z.qr?qrBild(z.qr):h`<div class="gr-bild gr-wart">There is no picture without a web address. Use the package as text.</div>`}</div>
  <div class="gr-rechts"><ol class="gr-weg"><li>Open the camera on the other device and point it at the picture.</li><li>Tap the link that appears. Kairos opens.</li><li>Enter this code there.</li></ol>${code}
   <button type="button" class="b" data-act="gr.neu">Create new package</button>
   <p class="mut">The picture contains your access to GitHub, encrypted with the code. Both together open your plan, so show them only to your own device.</p></div></div>
  ${nurHier()?h`<p class="bad mt">This page only runs on this computer. Another device cannot open the address, it needs the published page.</p>`:''}
  <div class="gr-mit">${kiDa()&&kiNamen()?h`<label class="chk"><input type="checkbox" data-chg="gr.mit" value="ki"${z.ki?h` checked`:''}><span>Include access to the AI (${kiNamen()})<small>The key is then on the other device as well. You pay for requests from there through the same account.</small></span></label>`:''}
  <label class="chk"><input type="checkbox" data-chg="gr.mit" value="look"${z.look?h` checked`:''}><span>Include look and settings</span></label></div>
  <details data-auf="gr-ohne"${G.handy||z.paket&&!z.link?h` open`:P.auf('gr-ohne')}><summary>Without a camera, or from phone to computer</summary>${ohne}</details>
  <details data-auf="gr-iph"${P.auf('gr-iph')}><summary>The other device is an iPhone or iPad</summary><p>The camera opens the link in Safari. An app on the Home Screen has its own storage and gets nothing from that. If you want to use the app, first add Kairos to the Home Screen and then connect the app. The page on the iPhone shows you how once you have scanned the picture.</p></details>
  <details data-auf="gr-and"${P.auf('gr-and')}><summary>The other device is an Android phone with the app</summary><p>The camera opens the link in the browser. Tap “Open in the app” there and enter the code in the app.</p></details>`}
const restText=()=>{const r=rest();return r>60?`valid for ${Math.ceil(r/60)} more minutes`:`valid for ${r} more seconds`};
function verbinden(){
 if(!Store.cred)return github();
 Z?.blatt.close();const z=Z={ki:false,look:true};
 z.blatt=sheet({title:'Connect another device',wide:true,cls:'gr-blatt',html:'',onClose:()=>{clearInterval(z.t);if(Z===z)Z=null}});
 z.t=setInterval(()=>{const e=$('[data-rest]',z.blatt.el);if(!e||!z.paket)return;if(!rest()&&!z.vorbei){z.vorbei=true;z.blatt.set(zeigHtml())}else if(rest())e.textContent=restText()},1000);
 erzeuge()}
act('gr.neu',()=>{Z.vorbei=false;erzeuge()});
chg('gr.mit',e=>{Z[e.value]=e.checked;Z.vorbei=false;erzeuge()});
const kopiere=t=>(U.clipboard?U.clipboard.writeText(t):Promise.reject()).then(()=>toast('Copied'),()=>toast('The browser refused to copy. Select the text and copy it by hand.'));
act('gr.kopie',()=>{const t=Z?Z.link||Z.paket:A?.text;if(t)kopiere(t)});
act('gr.teile',()=>{U.share(Z.link?{title:'Connect Kairos',url:Z.link}:{text:Z.paket}).catch(()=>{})});

/* ==================== Accept a package ==================== */
let A=null;/* Forms do not redraw themselves, otherwise the input would be lost.
   {text: package, link: came by link, inhalt, eigen, fern, z: checked access, blatt} */
/* The part of the address after the # never goes to a server. It still disappears at once from the address bar and the back list.
   The browser’s history may keep it, so the code has to protect enough on its own. */
function ausAdresse(){
 if(!location.hash.startsWith('#koppeln'))return'';
 const t=location.hash.replace(/^#koppeln=?/,'');history.replaceState(null,'',location.pathname+location.search);return t||' '}
function annehmen(text=''){
 if(Store.inProbe)P.mod.start?.ende();
 A?.blatt.close();const a=A={text:text.trim(),link:!!text.trim(),nur:false};
 try{if(a.link)abgelaufen(lies(a.text))}catch(e){a.text='';a.link=false;a.fehler=e.message}
 a.blatt=sheet({title:'Copy from another device',html:annahmeHtml(),onClose:()=>{if(A===a)A=null}})}
const fremd=()=>{const l=[];if(A.inhalt.k&&kiDa())l.push('Access to the AI: '+(Object.keys(A.inhalt.k.schluessel||{}).map(k=>KI.ANB[k]?.name).filter(Boolean).join(', ')||'settings without a key'));if(A.inhalt.l)l.push('Look and settings');return l};
const wahl=(n,fern)=>h`<fieldset class="gr-wahl"><legend>There are already ${viele(n)} here and ${viele(fern)} on GitHub.</legend>
 <label class="chk"><input type="radio" name="gr-w" value="" data-chg="gr.wahl" checked><span>Merge both plans</span></label>
 <label class="chk"><input type="radio" name="gr-w" value="nur" data-chg="gr.wahl"><span>Take only the plan from GitHub<small>Whatever is only on this device is gone afterwards. Download a backup first if you are not sure.</small></span></label></fieldset>`;
const wechselt=z=>{const c=Store.cred;return c&&(c.owner+'/'+c.repo).toLowerCase()!==(z.owner+'/'+z.repo).toLowerCase()?h`<p class="bad">This device is currently connected to ${c.owner}/${c.repo}. That connection will be replaced.</p>`:''};
const behalten=an=>h`<label class="chk"><input type="checkbox" id="c-keep"${an?h` checked`:''}><span>Stay signed in on this device<small>Turn this off on devices that are not yours, then nothing is left behind after closing.</small></span></label>`;
function annahmeHtml(){
 const a=A;
 if(a.inhalt)return h`<form data-sub="gr.nimm" class="gr-form"><p>This device gets:</p><ul class="gr-liste"><li>The plan from <b class="gr-n">${a.z.owner}/${a.z.repo}</b>${a.z.fern!==null?h`, ${viele(a.z.fern)}`:', still empty'}</li>${fremd().map(t=>h`<li>${t}</li>`)}</ul>${wechselt(a.z)}
  ${a.z.eigen&&a.z.fern?wahl(anzahl(),a.z.fern):a.z.eigen?h`<p class="mut">Your ${viele(anzahl())} from this device will be added.</p>`:''}${behalten(true)}
  <p class="bad" role="alert" data-fehler></p><div class="row"><button type="submit" class="b pri">Connect</button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div></form>`;
 const safari=a.link&&G.apfel&&!alsApp();
 /* The camera always opens the browser. With package the package only goes to our app, without the app the link leads to the download. */
 const app=a.link&&G.android&&!Programm.art?'intent://koppeln/'+lies(a.text).t+'#Intent;scheme=kairos;package=io.github.shrarus.kairos;S.browser_fallback_url='+encodeURIComponent(Programm.laden)+';end':'';
 return h`${a.fehler?h`<p class="bad mb" role="alert">${a.fehler}</p>`:''}${safari?h`<div class="gr-hin mb"><p><b>Do you want Kairos as an app on the Home Screen?</b> The app has its own storage and does not notice what you connect here in the browser. Do it like this, or begin with step 3 if you already have the app:</p>
   <ol class="gr-weg">${apfelWeg()}<li>Come back here and copy the package. <button type="button" class="b klein" data-act="gr.kopie">Copy package</button></li><li>Open the app, then “Storage” and “Copy from another device”. Paste the package and type in the code.</li></ol></div><p class="mb"><b>Or use Kairos here in the browser:</b></p>`:app?h`<div class="gr-hin mb"><p><b>Have you installed Kairos as an Android app?</b> The app has its own storage and does not notice what you connect here in the browser.</p><div class="row"><a class="b" href="${app}">Open in the app</a></div></div>`:''}
  <form data-sub="gr.auf" class="gr-form" autocomplete="off">${a.link?'':h`<p>On the other device, open “Storage” and “Connect another device”. You find the package there under “Without a camera”.</p><label class="fe"><span>Package</span><textarea class="f gr-paket" name="paket" rows="3" autofocus spellcheck="false" autocapitalize="none" placeholder="Paste here"></textarea></label>`}
  <label class="fe"><span>Code from the other device</span><input class="f gr-codefeld" name="code" maxlength="14"${a.link&&!safari?h` autofocus`:''} autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABCDE-FGHJK"></label>
  <p class="bad" role="alert" data-fehler></p><div class="row"><button type="submit" class="b pri">Continue</button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div></form>`}
const meldung=(f,t)=>{const e=$('[data-fehler]',f);if(e)e.textContent=t};
async function arbeite(f,was,tu){
 const b=$('[type=submit]',f),alt=b.textContent;b.disabled=true;b.textContent=was;meldung(f,'');
 try{await tu()}catch(e){if(f.isConnected)meldung(f,e.message)}
 b.disabled=false;b.textContent=alt}
sub('gr.auf',f=>arbeite(f,'Opening',async()=>{
 const a=A,text=a.link?a.text:f.elements.paket.value,d=await entpacke(text,f.elements.code.value);if(A!==a)return;
 if(!d?.g)throw Error('This package contains no access to GitHub.');
 const z=await Store.pruefe({...d.g,keep:true});if(A!==a)return;
 Object.assign(a,{inhalt:d,z,text:'',fehler:''});a.blatt.set(annahmeHtml())}));
chg('gr.wahl',e=>{(A||V).nur=e.value==='nur'});
sub('gr.nimm',f=>arbeite(f,'Connecting',async()=>{
 const a=A,keep=$('#c-keep',f).checked;await Store.connect({...a.z,keep},{nur:a.nur});
 const d=a.inhalt;if(d.k&&kiDa())try{KI.importiere(d.k);if(!keep)for(const[x,k]of Object.entries(d.k.schluessel||{}))KI.schluessel(x,k,{merken:false})}catch(e){console.warn('KI:',e.message)}
 if(d.l&&typeof d.l==='object')try{localStorage.setItem('kairos2-look',JSON.stringify({look:['ultra','arkan','nacht','stadt'].includes(d.l.look)?d.l.look:'ultra',mv:d.l.mv!==false}))}catch(_){}
 if(d.f&&typeof d.f==='object')P.setFn(Object.fromEntries(Object.entries(d.f).filter(([k,v])=>P.FN[k.split('.')[0]]?.local&&['number','boolean','string'].includes(typeof v)&&String(v).length<60)));
 try{sessionStorage.setItem('kairos2-meldung',`Connected to ${a.z.owner}/${a.z.repo}`)}catch(_){}schuetze();location.reload()}));

/* ==================== Connect to GitHub ==================== */
let V=null;/* {z: checked access, nur, fertig, blatt} */
/* GitHub accepts each token name only once, so the day is part of it. GitHub fills in contents=write and the lifetime in days from the address. */
const NEUES='https://github.com/new?name=kairos-daten&visibility=private&description=My+plan+from+ChronOS+Kairos';
const NEUER=()=>'https://github.com/settings/personal-access-tokens/new?'+new URLSearchParams({name:'ChronOS Kairos '+P.fD(today()),description:'Saves the plan in the private repository kairos-daten',expires_in:'366',contents:'write'});
const raus=(url,t,cls='b klein')=>h`<a class="${cls}" href="${url}" target="_blank" rel="noopener noreferrer">${t}</a>`;
function githubHtml(){
 const v=V,c=Store.cred;
 if(v.fertig)return h`<p class="gr-gut">Connected to ${v.z.owner}/${v.z.repo}. ${anzahl()?`${viele(anzahl())} ${anzahl()===1?'is':'are'} saved on GitHub.`:'From now on, everything you enter is saved on GitHub as well.'}</p><p>The planner syncs by itself as soon as you change something or open it. The token is valid for one year. After that the planner tells you, and you create a new one.</p><div class="row mt"><button type="button" class="b pri" data-act="gr.zeig">Connect another device</button><button type="button" class="b" data-act="blatt.zu">Done</button></div>`;
 if(v.z)return h`<form data-sub="gr.los" class="gr-form"><p>Access to <b class="gr-n">${v.z.owner}/${v.z.repo}</b> works.</p>${wechselt(v.z)}${wahl(anzahl(),v.z.fern)}<p class="bad" role="alert" data-fehler></p><div class="row"><button type="submit" class="b pri">Connect</button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div></form>`;
 return h`${G.handy?h`<p class="mut mb">This is easier on a computer. You can connect the phone afterwards with a QR code.</p>`:''}<form data-sub="gr.github" class="gr-form" autocomplete="off"><ol class="gr-schritte">
  <li><h3>Sign in to GitHub</h3><p>GitHub is a service that keeps files together with their earlier versions. A free account is enough.</p>${raus('https://github.com/signup','Create account')}</li>
  <li><h3>Create a private repository</h3><p>That is what a folder is called there. The name and “Private” are already filled in, just press “Create repository”.</p>${raus(NEUES,'Create repository')}</li>
  <li><h3>Create a token</h3><p>It lets the planner write to this one repository. Name, lifetime and permission are already filled in. What is left:</p><ul class="gr-liste"><li>Under “Repository access”, select <b>Only select repositories</b> and below it <b class="gr-n">kairos-daten</b>.</li><li>At the very bottom, press <b>Generate token</b> and confirm.</li><li>Copy the token. GitHub shows it only this one time.</li></ul>${raus(NEUER(),'Create token')}</li>
  <li><h3>Paste the token</h3><label class="fe"><span>Token from GitHub</span><input class="f" id="c-k" name="key" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="github_pat_…"></label>
   <details data-auf="gr-name"${c?h` open`:P.auf('gr-name')}><summary>The repository has another name</summary><div class="gitter"><label class="fe"><span>GitHub name</span><input class="f" id="c-o" name="owner" autocapitalize="none" spellcheck="false" value="${c?.owner||''}" placeholder="from the token"></label><label class="fe"><span>Repository</span><input class="f" id="c-r" name="repo" autocapitalize="none" spellcheck="false" value="${c?.repo||'kairos-daten'}"></label></div></details>
   ${behalten(c?c.keep:true)}<p class="bad" role="alert" id="c-msg-k" data-fehler></p><div class="row"><button type="submit" class="b pri" id="c-go">Check and connect</button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div>
   <p class="mut mt">The token stays on this device. It is neither in the plan nor in a backup.</p></li></ol></form>`}
function github(){
 if(Store.inProbe)P.mod.start?.ende();
 V?.blatt.close();const v=V={nur:false};v.blatt=sheet({title:Store.cred?'Change access to GitHub':'Connect to GitHub',html:githubHtml(),cls:'gr-blatt',onClose:()=>{if(V===v)V=null;teile()}})}
const fertig=async v=>{await Store.connect(v.z,{nur:v.nur});if(V!==v)return;v.z={owner:v.z.owner,repo:v.z.repo};v.fertig=true;v.blatt.title('Connected');v.blatt.set(githubHtml());schuetze()};
sub('gr.github',f=>arbeite(f,'Checking',async()=>{
 const v=V,e=f.elements,z=await Store.pruefe({key:e.key.value,owner:e.owner.value,repo:e.repo.value,keep:$('#c-keep',f).checked});if(V!==v)return;
 v.z=z;const c=Store.cred,selbes=c&&c.owner.toLowerCase()===z.owner.toLowerCase()&&c.repo.toLowerCase()===z.repo.toLowerCase();
 if(!selbes&&z.eigen&&z.fern){v.blatt.set(githubHtml());return}
 try{await fertig(v)}catch(x){v.z=null;throw x}}));
sub('gr.los',f=>arbeite(f,'Connecting',()=>fertig(V)));

/* ==================== Install as an app ==================== */
let ruf=null;/* Chrome, Edge and Samsung offer the installation themselves. The planner keeps the offer until you want it. */
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ruf=e;teile()});addEventListener('appinstalled',()=>{ruf=null;teile()});
act('gr.inst',async()=>{const e=ruf;if(!e)return;ruf=null;e.prompt();await e.userChoice.catch(()=>{});teile()});
const apfelWeg=()=>h`<li>${G.safari?h`In Safari, tap “Share”, the square with the arrow. ${G.ipad?'It is at the top right.':'If you do not see it, tap the three dots first.'}`:'Tap “Share” in the browser’s menu.'}</li><li>Choose “Add to Home Screen”. Leave “Open as Web App” turned on if it is there, and tap “Add”.</li>`;
const eigenerSpeicher=()=>anzahl()&&!Store.cred?h`<p class="gr-hin">The app has its own storage, which is empty at first. Your plan here does not move by itself. Connect it to GitHub first, or download a backup and load it in the app.</p>`:h`<p class="mut">The app has its own storage, which is empty at first. ${Store.cred?'Connect it afterwards with “Connect another device”, like a new device.':'Install it first, then set everything up there.'}</p>`;
function appHtml(){
 if(Programm.art)return P.mod.programm?.html()||'';/* is in js/shell.js */
 const offline=U.serviceWorker?.controller?h`<p class="mut">The program is on this device and also starts without internet.</p>`:'';
 if(alsApp())return h`<p>Kairos is already running as an app here.</p>${offline}`;
 if(location.protocol==='file:')return h`<p>This page is open as a file. It can only be installed from a web address.</p>`;
 if(ruf)return h`<p>Kairos gets its own icon and its own window. The plan stays the same.</p><button type="button" class="b" data-act="gr.inst">Install app</button>${offline}`;
 if(G.apfel)return h`<ol class="gr-weg">${apfelWeg()}</ol>${eigenerSpeicher()}`;
 if(G.mac&&G.safari)return h`<ol class="gr-weg"><li>In Safari, open the “File” menu and choose “Add to Dock”.</li><li>Confirm with “Add”. This works from macOS 14.</li></ol>${eigenerSpeicher()}`;
 if(G.fuchs)return G.android?h`<p>Open the menu in Firefox and choose “Install” or “Add to Home screen”.</p>${offline}`:G.windows?h`<p>In Firefox, click the web app icon on the right of the address bar. If it is missing, open Kairos in Edge or Chrome.</p>${offline}`:h`<p>Firefox installs web apps only on Windows and Android. Open Kairos in ${G.mac?'Safari or Chrome':'Chrome'} for that, or add a bookmark.</p>${offline}`;
 if(G.android)return h`<p>Open the browser’s menu and choose “Install app” or “Add to Home screen”.</p>${offline}`;
 return h`<p>In Chrome and Edge there is an install icon on the right of the address bar. If it is missing, Kairos is already installed, or you find “Install page as app” in the browser’s menu.</p>${offline}`}

/* ==================== Protection from deletion ==================== */
let sicher=null;/* true granted, false not, null unknown */
const lageSicher=async()=>{try{sicher=await U.storage.persisted()}catch(_){sicher=null}};
/* Chrome and Safari decide silently. Firefox asks, so there only at the press of a button. */
async function schuetze(hand=false){
 await lageSicher();if(sicher!==false||G.fuchs&&!hand)return;
 try{sicher=await U.storage.persist()}catch(_){}
 if(hand)toast(sicher?'The browser now keeps the data permanently':'The browser refused. It usually works as an installed app.');teile()}
act('gr.schutz',()=>schuetze(true));
let gefragt=false;P.hook('saved','',()=>{if(!gefragt&&!Store.inProbe&&(!Store.cred||Store.cred.keep)){gefragt=true;schuetze()}});

/* ==================== “Storage” dialog ==================== */
/* Errors that only another access can fix. As long as it is wrong, another device makes no sense.
   But another device may already have the new token, and an app on the iPhone only gets it through the package. */
const zuFehler=()=>Store.mode==='fehler'&&['schluessel','recht','repo','name','oeffentlich'].includes(Store.art);
const wege=c=>`https://github.com/${c.owner}/${c.repo}`;
function woHtml(){
 const c=Store.cred,n=anzahl(),m=Store.mode,a=Store.art;
 if(!c)return h`<p><b>${n?`${viele(n)}, only ${Programm.art?'':'in this browser '}on this device.`:'The plan is still empty.'}</b> ${n?Programm.art?'Other devices see nothing of it. Download a backup now and then, or connect the plan to GitHub.':'Other devices see nothing of it. If you clear the browser data, the plan is gone.':Programm.art?'What you enter is only on this device at first.':'What you enter is only in this browser on this device at first.'}${G.safari&&!alsApp()?' Safari also deletes a page’s data by itself if you do not use it for a week.':''}</p>
  ${m==='fehler'?h`<p class="bad">${Store.msg}</p>`:''}${Programm.art?'':sicher===true?h`<p class="mut">The browser has promised not to delete the data by itself.</p>`:sicher===false&&n?h`<button type="button" class="b klein" data-act="gr.schutz">Protect from deletion</button>`:''}`;
 return h`<p><b>${viele(n)} on this device and in your private repository <span class="gr-n">${c.owner}/${c.repo}</span>.</b> ${m==='offline'?'No connection right now. Changes are on this device and go to GitHub by themselves later.':m==='sendet'?'Syncing right now.':m==='ok'&&Store.zeit?`Last synced at ${uhr(Store.zeit)}.`:''}${c.keep?'':' Nothing is left on this device after closing.'}</p>
  ${m==='fehler'?h`<p class="bad" role="alert">${Store.msg}</p>`:''}<div class="row">${zuFehler()?h`<button type="button" class="b pri" data-act="gr.github">Enter new token</button>`:''}${a==='kaputt'?h`<button type="button" class="b pri" data-act="gr.ersetze">Replace with the plan of this device</button>${raus(wege(c)+'/commits/HEAD/plan.json','Earlier versions on GitHub','b')}`:''}${a==='neuer'?Programm.art?raus(Programm.laden,'Get new version','b pri'):h`<button type="button" class="b pri" data-act="gr.laden">Reload page</button>`:''}<button type="button" class="b" data-act="gr.jetzt"${m==='sendet'?h` disabled`:''}>Sync now</button></div>`}
const geraeteHtml=()=>Store.cred?h`<p>Every device connected to the same repository shows the same plan.</p><div class="row">${zuFehler()?h`<button type="button" class="b" data-act="gr.nehmen">Copy from another device</button>`:h`<button type="button" class="b pri" data-act="gr.zeig">Connect another device</button><button type="button" class="b" data-act="gr.github">Change access</button>`}</div>`
 :h`<p>To have the same plan everywhere, it goes into a private repository in your own GitHub account. This is free, and you set it up once in four steps.</p><div class="row"><button type="button" class="b pri" data-act="gr.github">Connect to GitHub</button><button type="button" class="b" data-act="gr.nehmen">Copy from another device</button></div>`;
const wegHtml=()=>h`<p>${Store.cred?'Deletes the plan and the token here. Everything stays on GitHub and on other devices.':'Deletes the plan here. It is not stored anywhere else. Download a backup first if you want to keep it.'}</p>`;
/* Only redraw the parts that change. The backup buttons are fixed in index.html, other parts of the program press them. */
function teile(){
 if(!$('#cfg').open)return;if(Programm.art)$('#c-i-h').textContent='Program';const z=P.fokus($('#cfg'));
 for(const[id,f]of[['#c-wo',woHtml],['#c-geraete',geraeteHtml],['#c-app',appHtml],['#c-wegt',wegHtml]])set($(id),f());
 const m=P.slots('speicher').filter(Boolean);set($('#c-mehr'),m.length?h`<h3>More</h3>${m}`:'');$('#c-save').disabled=!anzahl();$('#c-weg').hidden=!Store.cred&&!anzahl();z()}
/* Messages appear at the part they belong to */
const sag=(t,schlecht,wo='#c-sich')=>{const e=$('#c-msg');$(wo).append(e);e.textContent=t||'';e.className=schlecht?'bad':'gut'};
P.speicher=()=>{sag('');const o=$('#c-out');delete o.dataset.a;o.textContent='Remove from this device';if(!$('#cfg').open)$('#cfg').showModal();$('#cfgf').scrollTop=0;teile();lageSicher().then(teile)};
$('#mem').onclick=P.speicher;$('#c-x').onclick=()=>$('#cfg').close();$('#cfg').addEventListener('click',e=>{if(e.target===$('#cfg'))$('#cfg').close()});
Store.sub(()=>teile());
act('gr.ban',()=>P.speicher());act('gr.github',github);act('gr.zeig',()=>{V?.blatt.close();verbinden()});act('gr.nehmen',()=>annehmen());act('gr.laden',()=>location.reload());
act('gr.jetzt',()=>Store.sync());
act('gr.ersetze',async()=>{if(!await P.ask({title:'Replace file on GitHub',text:`The planner writes the ${viele(anzahl())} of this device to GitHub. The damaged file stays in the history there.`,ok:'Replace'}))return;try{await Store.ersetze();toast('File on GitHub replaced')}catch(e){toast(e.message)}teile()});
$('#c-save').onclick=()=>P.dl('chronos-kairos-backup-'+today()+'.json',Store.pack());
$('#c-load').onclick=()=>$('#c-file').click();
$('#c-file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  if(f.size>3e7)throw Error('This file is too large for a backup.');
  const d=Store.unpack(await f.text()),n=Object.keys(d.items).length,neu=P.restore(d,`Backup with ${viele(n)} loaded`);if(!$('#cfg').open)return;
  teile();sag(!neu?'The backup matches the current plan.':`Backup with ${viele(n)} loaded.${d.v===1&&P.recs('l/').length?' Metric values and settings stayed as they are because this backup does not contain them yet.':''}`)
 }catch(x){$('#cfg').open?sag(x.message,1):toast(x.message)}};
$('#c-out').onclick=e=>{
 const b=e.target,offen=!Store.cred||Store.dirty();
 if(!b.dataset.a){b.dataset.a=1;b.textContent='Really remove';sag(!Store.cred?'Your plan is only here. After this it is gone.':offen?'There are changes that are not on GitHub yet. They will be lost.':'Everything is saved on GitHub.',offen,'#c-weg');return}
 Store.forget();location.reload()};
const TEIL={github,koppeln:()=>annehmen(),verbinden,sicherung:'#c-sich',installieren:'#c-inst'};
function oeffne(teil){const t=TEIL[teil];if(typeof t==='function')return t();P.speicher();if(t)$(t).scrollIntoView({block:'start'})}

/* ==================== New version ====================
   The service worker loads a new version completely in the background. It only switches at the press of a button or at the next start, never in the middle of work. */
let reg=null,wechsel=false,zuletzt=Date.now();
function hinweis(){
 if($('.gr-neu'))return;const d=document.createElement('div');d.className='gr-neu';d.setAttribute('role','status');
 set(d,h`<span>New version ready</span><button type="button" class="b klein pri" data-act="gr.wechsel">Reload</button><button type="button" class="zu" data-act="gr.spaeter" aria-label="Later"></button>`);document.body.append(d)}
act('gr.spaeter',b=>b.closest('.gr-neu').remove());
act('gr.wechsel',()=>{wechsel=true;if(!reg?.waiting)return location.reload();reg.waiting.postMessage('wechsel');setTimeout(()=>location.reload(),4000)});
if('serviceWorker'in U&&location.protocol!=='file:'&&!Programm.art){
 const alt=!!U.serviceWorker.controller;/* Nothing to report on the very first visit */
 U.serviceWorker.addEventListener('controllerchange',()=>{if(wechsel)location.reload();else if(alt)hinweis();teile()});
 addEventListener('load',async()=>{
  try{reg=await U.serviceWorker.register(P.tt?P.tt.createScriptURL('sw.js'):'sw.js',{updateViaCache:'none'})}catch(_){return}
  if(!reg)return;if(reg.waiting&&U.serviceWorker.controller)hinweis();
  const sieh=w=>w?.addEventListener('statechange',()=>{if(w.state==='installed'&&U.serviceWorker.controller)hinweis()});
  sieh(reg.installing);reg.addEventListener('updatefound',()=>sieh(reg.installing))});
 /* An app often stays open for days. Look when coming back, at most once every half hour. */
 document.addEventListener('visibilitychange',()=>{if(reg&&document.visibilityState==='visible'&&Date.now()-zuletzt>18e5){zuletzt=Date.now();reg.update().catch(()=>{})}})}

/* ==================== Start ==================== */
const paket=ausAdresse();
addEventListener('hashchange',()=>{const t=ausAdresse();if(t)annehmen(t)});
addEventListener('DOMContentLoaded',()=>{
 try{const m=sessionStorage.getItem('kairos2-meldung');if(m){sessionStorage.removeItem('kairos2-meldung');toast(m)}}catch(_){}
 if(paket)annehmen(paket)});
P.cmd({name:'Connect another device',run:verbinden});P.cmd({name:'Install Kairos as an app',run:()=>oeffne('installieren')});
/* wartet: a package came with the address, then it goes before the welcome */
P.mod.geraete={oeffne,packe,hinweis,wartet:!!paket};
}
