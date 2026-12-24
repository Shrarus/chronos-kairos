'use strict';
/* Geräte: der Dialog „Speicher“, die Verbindung mit GitHub, ein weiteres Gerät per QR-Code, die Installation als App und neue Fassungen.
   P.mod.geraete.oeffne(teil) öffnet den Dialog, teil = 'github' | 'koppeln' (Paket annehmen) | 'verbinden' (QR-Code zeigen) | 'sicherung' | 'installieren' */
{
const{$,h,set,S,act,sub,chg,toast,sheet,today}=P,U=navigator;
const viele=n=>P.pl(n,'Eintrag','Einträge'),anzahl=()=>P.items().length,uhr=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})+' Uhr';
const kiDa=()=>typeof KI!=='undefined'&&!!KI.exportiere;

/* ==================== Welches Gerät ist das? ==================== */
const UA=U.userAgent,finger=U.maxTouchPoints>1;
const G={
 apfel:/iPhone|iPad|iPod/.test(UA)||/Macintosh/.test(UA)&&finger,/* iPads geben sich als Mac aus */
 ipad:/iPad/.test(UA)||/Macintosh/.test(UA)&&finger,
 android:/Android/.test(UA),fuchs:/Firefox\//.test(UA),windows:/Windows/.test(UA)};
G.mac=/Macintosh/.test(UA)&&!G.apfel;
G.safari=/Safari\//.test(UA)&&!/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\/|Android/.test(UA);
G.handy=G.apfel||G.android;
const alsApp=()=>U.standalone===true||['standalone','minimal-ui','window-controls-overlay'].some(m=>matchMedia(`(display-mode: ${m})`).matches);

/* ==================== Das Paket für ein weiteres Gerät ====================
   Aufbau: Fassung (1 Byte), Ablauf in Sekunden (4), Salz (16), Startwert (12), dann AES-GCM. Der Kopf ist mitgeschützt, der Ablauf lässt sich also nicht verlängern.
   Der Code hat 10 Zeichen zu 5 Bit, zusammen 50 Bit. Wer das Bild fotografiert, kann in Ruhe raten: Mit 1.000.000 Runden PBKDF2 schafft eine sehr schnelle
   Grafikkarte grob 10.000 Versuche je Sekunde, für die Hälfte aller Codes also fast 2.000 Jahre. Der Schlüssel im Paket gilt höchstens ein Jahr. */
const ABC='0123456789ABCDEFGHJKMNPQRSTVWXYZ',RUNDEN=1e6,FRIST=15*60;
const b64=u=>btoa(Array.from(u,b=>String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const un64=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const codeNeu=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>ABC[b&31]).join('');
/* Verwechslungen beim Abtippen: O ist 0, I und L sind 1 */
const codeRein=t=>String(t).toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'');
const codeZeig=c=>c.slice(0,5)+'-'+c.slice(5);
async function schluessel(code,salz){
 if(!crypto.subtle)throw Error('Verschlüsseln erlaubt der Browser nur bei Adressen, die mit https beginnen.');
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:salz,iterations:RUNDEN},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function packe(inhalt,code,bis){
 const kopf=new Uint8Array(33);kopf[0]=1;new DataView(kopf.buffer).setUint32(1,bis);crypto.getRandomValues(kopf.subarray(5));
 const c=await crypto.subtle.encrypt({name:'AES-GCM',iv:kopf.slice(21),additionalData:kopf},await schluessel(code,kopf.slice(5,21)),new TextEncoder().encode(JSON.stringify(inhalt)));
 const alles=new Uint8Array(33+c.byteLength);alles.set(kopf);alles.set(new Uint8Array(c),33);return b64(alles)}
/* Nimmt das bloße Paket oder den ganzen Link. Wirft Fehler mit deutschem Text. */
function lies(text){
 const t=String(text).replace(/\s/g,'').replace(/^.*#koppeln=/,'');let u=null;
 if(/^[\w-]{80,8000}$/.test(t))try{u=un64(t)}catch(_){}
 if(!u||u[0]!==1)throw Error('Das ist kein vollständiges Paket. Kopiere am anderen Gerät noch einmal den ganzen Text.');
 return{t,u,bis:new DataView(u.buffer).getUint32(1)}}
const abgelaufen=p=>{if(p.bis*1000<Date.now())throw Error('Dieses Paket ist abgelaufen, es gilt nur 15 Minuten. Erzeuge am anderen Gerät ein neues. Wenn das nicht hilft, prüfe auf beiden Geräten die Uhrzeit.')};
async function entpacke(text,code){
 const p=lies(text),c=codeRein(code);abgelaufen(p);
 if(c.length!==10)throw Error('Der Code hat zehn Zeichen.');
 let d;try{d=await crypto.subtle.decrypt({name:'AES-GCM',iv:p.u.slice(21,33),additionalData:p.u.slice(0,33)},await schluessel(c,p.u.slice(5,21)),p.u.slice(33))}catch(e){if(!crypto.subtle)throw e;throw Error('Der Code passt nicht zu diesem Paket. Prüfe jedes Zeichen.')}
 return JSON.parse(new TextDecoder().decode(d))}
/* Was mitkommt: Zugang zu GitHub, auf Wunsch die KI, Look und Einstellungen dieses Geräts */
const look=()=>{try{return JSON.parse(localStorage.getItem('kairos2-look'))||{}}catch(_){return{}}};
const inhalt=o=>({g:Store.exportiere(),...(o.ki&&kiDa()?{k:KI.exportiere()}:{}),...(o.look?{l:{look:document.documentElement.dataset.look,mv:look().mv!==false},f:Object.fromEntries(Object.entries(S.fn).filter(([k])=>P.FN[k.split('.')[0]]?.local))}:{})});
/* Im Programm hat die Seite keine Adresse, die ein anderes Gerät kennt. Dort führt der Link zur Fassung im Netz. */
const adresse=()=>Programm.art?Programm.seite:location.href.split(/[?#]/)[0].replace(/index\.html$/,'');
const nurHier=()=>/^(localhost|127\.|\[::1\])/.test(location.hostname);

/* ==================== Weiteres Gerät verbinden: QR-Code zeigen ==================== */
let Z=null;/* {ki,look,code,bis,paket,link,qr,fehler,blatt} */
const rest=()=>Math.max(0,Z.bis-Math.floor(Date.now()/1000));
const kiNamen=()=>{const hat=KI.stand().hat||{};return Object.keys(hat).filter(k=>hat[k]&&k!=='lokal'&&k!=='abo').map(k=>KI.ANB[k]?.name||k).join(', ')};
async function erzeuge(){
 const z=Z;Object.assign(z,{paket:'',qr:null,fehler:'',code:codeNeu(),bis:Math.floor(Date.now()/1000)+FRIST});const lauf=z.lauf={};z.blatt?.set(zeigHtml());
 try{
  const p=await packe(inhalt(z),z.code,z.bis);if(Z!==z||z.lauf!==lauf)return;
  z.paket=p;z.link=location.protocol==='file:'?'':adresse()+'#koppeln='+p;
  if(z.link)z.qr=QR.matrix(z.link,{stufe:z.link.length>QR.platz(18,'M')?'L':'M'})
 }catch(e){if(Z!==z)return;z.fehler=e.message;console.warn('Paket:',e.name)}
 z.blatt?.set(zeigHtml())}
const qrBild=m=>h`<svg class="gr-bild" viewBox="-4 -4 ${m.n+8} ${m.n+8}" role="img" aria-label="QR-Code zum Verbinden" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h${m.n+8}v${m.n+8}h-${m.n+8}z"/><path fill="#000" d="${QR.pfad(m)}"/></svg>`;
function zeigHtml(){
 const z=Z,aus=z.paket&&!rest(),text=z.link||z.paket;
 const code=h`<div class="gr-code"><span>Code</span><b>${codeZeig(z.code)}</b><small data-rest>${aus?'abgelaufen':restText()}</small></div>`;
 const ohne=h`<p>Schicke dir das Paket selbst, zum Beispiel als Nachricht. Am anderen Gerät öffnest du Kairos, dann „Speicher“ und „Von einem anderen Gerät übernehmen“. Den Code schickst du nicht mit, den tippst du dort ab.</p><textarea class="f gr-paket" readonly rows="3" aria-label="Paket als Text">${text}</textarea><div class="row mt"><button type="button" class="b" data-act="gr.kopie">Paket kopieren</button>${U.share?h`<button type="button" class="b" data-act="gr.teile">Teilen</button>`:''}</div>`;
 return h`<div class="gr-kop">
  <div class="gr-links">${z.fehler?h`<p class="bad" role="alert">Das Paket ließ sich nicht erzeugen: ${z.fehler}</p>`:!z.paket?h`<div class="gr-bild gr-wart" role="status">Wird verschlüsselt</div>`:aus?h`<div class="gr-bild gr-wart">Abgelaufen</div>`:z.qr?qrBild(z.qr):h`<div class="gr-bild gr-wart">Ohne Webadresse gibt es kein Bild. Nimm das Paket als Text.</div>`}</div>
  <div class="gr-rechts"><ol class="gr-weg"><li>Öffne am anderen Gerät die Kamera und halte sie auf das Bild.</li><li>Tippe auf den Link, der erscheint. Kairos öffnet sich.</li><li>Gib dort diesen Code ein.</li></ol>${code}
   <button type="button" class="b" data-act="gr.neu">Neues Paket erzeugen</button>
   <p class="mut">Im Bild steckt dein Zugang zu GitHub, verschlüsselt mit dem Code. Beides zusammen öffnet deinen Plan, zeige es nur deinem eigenen Gerät.</p></div></div>
  ${nurHier()?h`<p class="bad mt">Diese Seite läuft nur auf diesem Rechner. Ein anderes Gerät kann die Adresse nicht öffnen, es braucht die veröffentlichte Seite.</p>`:''}
  <div class="gr-mit">${kiDa()&&kiNamen()?h`<label class="chk"><input type="checkbox" data-chg="gr.mit" value="ki"${z.ki?h` checked`:''}><span>Zugang zur KI mitgeben (${kiNamen()})<small>Der Schlüssel liegt dann auch auf dem anderen Gerät. Anfragen von dort zahlst du über dasselbe Konto.</small></span></label>`:''}
  <label class="chk"><input type="checkbox" data-chg="gr.mit" value="look"${z.look?h` checked`:''}><span>Look und Einstellungen mitgeben</span></label></div>
  <details data-auf="gr-ohne"${G.handy||z.paket&&!z.link?h` open`:P.auf('gr-ohne')}><summary>Ohne Kamera, oder vom Handy zum Rechner</summary>${ohne}</details>
  <details data-auf="gr-iph"${P.auf('gr-iph')}><summary>Das andere Gerät ist ein iPhone oder iPad</summary><p>Die Kamera öffnet den Link in Safari. Eine App auf dem Home-Bildschirm hat dort einen eigenen Speicher und bekommt davon nichts mit. Willst du die App benutzen, füge Kairos zuerst zum Home-Bildschirm hinzu und verbinde dann die App. Den Weg zeigt dir die Seite am iPhone, wenn du das Bild gescannt hast.</p></details>
  <details data-auf="gr-and"${P.auf('gr-and')}><summary>Das andere Gerät ist ein Android-Handy mit der App</summary><p>Die Kamera öffnet den Link im Browser. Tippe dort auf „In der App öffnen“ und gib den Code in der App ein.</p></details>`}
const restText=()=>{const r=rest();return r>60?`gilt noch ${Math.ceil(r/60)} Minuten`:`gilt noch ${r} Sekunden`};
function verbinden(){
 if(!Store.cred)return github();
 Z?.blatt.close();const z=Z={ki:false,look:true};
 z.blatt=sheet({title:'Weiteres Gerät verbinden',wide:true,cls:'gr-blatt',html:'',onClose:()=>{clearInterval(z.t);if(Z===z)Z=null}});
 z.t=setInterval(()=>{const e=$('[data-rest]',z.blatt.el);if(!e||!z.paket)return;if(!rest()&&!z.vorbei){z.vorbei=true;z.blatt.set(zeigHtml())}else if(rest())e.textContent=restText()},1000);
 erzeuge()}
act('gr.neu',()=>{Z.vorbei=false;erzeuge()});
chg('gr.mit',e=>{Z[e.value]=e.checked;Z.vorbei=false;erzeuge()});
const kopiere=t=>(U.clipboard?U.clipboard.writeText(t):Promise.reject()).then(()=>toast('Kopiert'),()=>toast('Der Browser hat das Kopieren abgelehnt. Markiere den Text und kopiere ihn von Hand.'));
act('gr.kopie',()=>{const t=Z?Z.link||Z.paket:A?.text;if(t)kopiere(t)});
act('gr.teile',()=>{U.share(Z.link?{title:'Kairos verbinden',url:Z.link}:{text:Z.paket}).catch(()=>{})});

/* ==================== Paket annehmen ==================== */
let A=null;/* Formulare zeichnen sich nicht von selbst neu, sonst ginge die Eingabe verloren.
   {text: Paket, link: kam per Link, inhalt, eigen, fern, z: geprüfter Zugang, blatt} */
/* Der Teil der Adresse nach dem # geht nie an einen Server. Er verschwindet trotzdem sofort aus Adresszeile und Zurück-Liste.
   Die Verlaufsliste des Browsers kann ihn behalten, darum muss der Code allein genug schützen. */
function ausAdresse(){
 if(!location.hash.startsWith('#koppeln'))return'';
 const t=location.hash.replace(/^#koppeln=?/,'');history.replaceState(null,'',location.pathname+location.search);return t||' '}
function annehmen(text=''){
 if(Store.inProbe)P.mod.start?.ende();
 A?.blatt.close();const a=A={text:text.trim(),link:!!text.trim(),nur:false};
 try{if(a.link)abgelaufen(lies(a.text))}catch(e){a.text='';a.link=false;a.fehler=e.message}
 a.blatt=sheet({title:'Von einem anderen Gerät übernehmen',html:annahmeHtml(),onClose:()=>{if(A===a)A=null}})}
const fremd=()=>{const l=[];if(A.inhalt.k&&kiDa())l.push('Zugang zur KI: '+(Object.keys(A.inhalt.k.schluessel||{}).map(k=>KI.ANB[k]?.name).filter(Boolean).join(', ')||'Einstellungen ohne Schlüssel'));if(A.inhalt.l)l.push('Look und Einstellungen');return l};
const wahl=(n,fern)=>h`<fieldset class="gr-wahl"><legend>Hier liegen schon ${viele(n)}, auf GitHub ${viele(fern)}.</legend>
 <label class="chk"><input type="radio" name="gr-w" value="" data-chg="gr.wahl" checked><span>Beide Pläne zusammenführen</span></label>
 <label class="chk"><input type="radio" name="gr-w" value="nur" data-chg="gr.wahl"><span>Nur den Plan von GitHub nehmen<small>Was nur auf diesem Gerät steht, ist danach weg. Lade vorher eine Sicherung herunter, wenn du unsicher bist.</small></span></label></fieldset>`;
const wechselt=z=>{const c=Store.cred;return c&&(c.owner+'/'+c.repo).toLowerCase()!==(z.owner+'/'+z.repo).toLowerCase()?h`<p class="bad">Dieses Gerät ist gerade mit ${c.owner}/${c.repo} verbunden. Diese Verbindung wird ersetzt.</p>`:''};
const behalten=an=>h`<label class="chk"><input type="checkbox" id="c-keep"${an?h` checked`:''}><span>Auf diesem Gerät angemeldet bleiben<small>Auf fremden Geräten ausschalten, dann bleibt nach dem Schließen nichts zurück.</small></span></label>`;
function annahmeHtml(){
 const a=A;
 if(a.inhalt)return h`<form data-sub="gr.nimm" class="gr-form"><p>Dieses Gerät bekommt:</p><ul class="gr-liste"><li>Den Plan aus <b class="gr-n">${a.z.owner}/${a.z.repo}</b>${a.z.fern!==null?h`, ${viele(a.z.fern)}`:', noch leer'}</li>${fremd().map(t=>h`<li>${t}</li>`)}</ul>${wechselt(a.z)}
  ${a.z.eigen&&a.z.fern?wahl(anzahl(),a.z.fern):a.z.eigen?h`<p class="mut">Deine ${viele(anzahl())} von diesem Gerät kommen dazu.</p>`:''}${behalten(true)}
  <p class="bad" role="alert" data-fehler></p><div class="row"><button type="submit" class="b pri">Verbinden</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button></div></form>`;
 const safari=a.link&&G.apfel&&!alsApp();
 /* Die Kamera öffnet immer den Browser. Mit package geht das Paket nur an unsere App, ohne sie führt der Link zum Herunterladen. */
 const app=a.link&&G.android&&!Programm.art?'intent://koppeln/'+lies(a.text).t+'#Intent;scheme=kairos;package=io.github.shrarus.kairos;S.browser_fallback_url='+encodeURIComponent(Programm.laden)+';end':'';
 return h`${a.fehler?h`<p class="bad mb" role="alert">${a.fehler}</p>`:''}${safari?h`<div class="gr-hin mb"><p><b>Willst du Kairos als App auf dem Home-Bildschirm?</b> Die App hat einen eigenen Speicher und bekommt nicht mit, was du hier im Browser verbindest. Geh so vor, oder beginne bei Schritt 3, wenn du die App schon hast:</p>
   <ol class="gr-weg">${apfelWeg()}<li>Komm hierher zurück und kopiere das Paket. <button type="button" class="b klein" data-act="gr.kopie">Paket kopieren</button></li><li>Öffne die App, dort „Speicher“ und „Von einem anderen Gerät übernehmen“. Füge das Paket ein und tippe den Code ab.</li></ol></div><p class="mb"><b>Oder benutze Kairos hier im Browser:</b></p>`:app?h`<div class="gr-hin mb"><p><b>Hast du Kairos als Android-App installiert?</b> Die App hat einen eigenen Speicher und bekommt nicht mit, was du hier im Browser verbindest.</p><div class="row"><a class="b" href="${app}">In der App öffnen</a></div></div>`:''}
  <form data-sub="gr.auf" class="gr-form" autocomplete="off">${a.link?'':h`<p>Am anderen Gerät öffnest du „Speicher“ und „Weiteres Gerät verbinden“. Dort findest du unter „Ohne Kamera“ das Paket.</p><label class="fe"><span>Paket</span><textarea class="f gr-paket" name="paket" rows="3" autofocus spellcheck="false" autocapitalize="none" placeholder="Hier einfügen"></textarea></label>`}
  <label class="fe"><span>Code vom anderen Gerät</span><input class="f gr-codefeld" name="code" maxlength="14"${a.link&&!safari?h` autofocus`:''} autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABCDE-FGHJK"></label>
  <p class="bad" role="alert" data-fehler></p><div class="row"><button type="submit" class="b pri">Weiter</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button></div></form>`}
const meldung=(f,t)=>{const e=$('[data-fehler]',f);if(e)e.textContent=t};
async function arbeite(f,was,tu){
 const b=$('[type=submit]',f),alt=b.textContent;b.disabled=true;b.textContent=was;meldung(f,'');
 try{await tu()}catch(e){if(f.isConnected)meldung(f,e.message)}
 b.disabled=false;b.textContent=alt}
sub('gr.auf',f=>arbeite(f,'Wird geöffnet',async()=>{
 const a=A,text=a.link?a.text:f.elements.paket.value,d=await entpacke(text,f.elements.code.value);if(A!==a)return;
 if(!d?.g)throw Error('In diesem Paket fehlt der Zugang zu GitHub.');
 const z=await Store.pruefe({...d.g,keep:true});if(A!==a)return;
 Object.assign(a,{inhalt:d,z,text:'',fehler:''});a.blatt.set(annahmeHtml())}));
chg('gr.wahl',e=>{(A||V).nur=e.value==='nur'});
sub('gr.nimm',f=>arbeite(f,'Verbindet',async()=>{
 const a=A,keep=$('#c-keep',f).checked;await Store.connect({...a.z,keep},{nur:a.nur});
 const d=a.inhalt;if(d.k&&kiDa())try{KI.importiere(d.k);if(!keep)for(const[x,k]of Object.entries(d.k.schluessel||{}))KI.schluessel(x,k,{merken:false})}catch(e){console.warn('KI:',e.message)}
 if(d.l&&typeof d.l==='object')try{localStorage.setItem('kairos2-look',JSON.stringify({look:['arkan','nacht','stadt'].includes(d.l.look)?d.l.look:'arkan',mv:d.l.mv!==false}))}catch(_){}
 if(d.f&&typeof d.f==='object')P.setFn(Object.fromEntries(Object.entries(d.f).filter(([k,v])=>P.FN[k.split('.')[0]]?.local&&['number','boolean','string'].includes(typeof v)&&String(v).length<60)));
 try{sessionStorage.setItem('kairos2-meldung',`Verbunden mit ${a.z.owner}/${a.z.repo}`)}catch(_){}schuetze();location.reload()}));

/* ==================== Mit GitHub verbinden ==================== */
let V=null;/* {z: geprüfter Zugang, nur, fertig, blatt} */
/* GitHub nimmt jeden Schlüsselnamen nur einmal, darum steht der Tag dabei. contents=write und die Laufzeit in Tagen füllt GitHub aus der Adresse aus. */
const NEUES='https://github.com/new?name=kairos-daten&visibility=private&description=Mein+Plan+aus+ChronOS+Kairos';
const NEUER=()=>'https://github.com/settings/personal-access-tokens/new?'+new URLSearchParams({name:'ChronOS Kairos '+P.fD(today()),description:'Speichert den Plan im privaten Repository kairos-daten',expires_in:'366',contents:'write'});
const raus=(url,t,cls='b klein')=>h`<a class="${cls}" href="${url}" target="_blank" rel="noopener noreferrer">${t}</a>`;
function githubHtml(){
 const v=V,c=Store.cred;
 if(v.fertig)return h`<p class="gr-gut">Verbunden mit ${v.z.owner}/${v.z.repo}. ${anzahl()?`${viele(anzahl())} ${anzahl()===1?'ist':'sind'} auf GitHub gesichert.`:'Was du ab jetzt einträgst, landet auch auf GitHub.'}</p><p>Der Planer gleicht von selbst ab, sobald du etwas änderst oder ihn öffnest. Der Schlüssel gilt ein Jahr. Danach sagt dir der Planer Bescheid, und du legst einen neuen an.</p><div class="row mt"><button type="button" class="b pri" data-act="gr.zeig">Weiteres Gerät verbinden</button><button type="button" class="b" data-act="blatt.zu">Fertig</button></div>`;
 if(v.z)return h`<form data-sub="gr.los" class="gr-form"><p>Der Zugang zu <b class="gr-n">${v.z.owner}/${v.z.repo}</b> funktioniert.</p>${wechselt(v.z)}${wahl(anzahl(),v.z.fern)}<p class="bad" role="alert" data-fehler></p><div class="row"><button type="submit" class="b pri">Verbinden</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button></div></form>`;
 return h`${G.handy?h`<p class="mut mb">Am Rechner geht das leichter. Das Handy verbindest du danach mit einem QR-Code.</p>`:''}<form data-sub="gr.github" class="gr-form" autocomplete="off"><ol class="gr-schritte">
  <li><h3>Bei GitHub anmelden</h3><p>GitHub ist ein Dienst, der Dateien samt früheren Fassungen aufbewahrt. Ein kostenloses Konto reicht.</p>${raus('https://github.com/signup','Konto anlegen')}</li>
  <li><h3>Privates Repository anlegen</h3><p>So heißt dort ein Ordner. Name und „Private“ sind schon ausgefüllt, tippe nur noch auf „Create repository“.</p>${raus(NEUES,'Repository anlegen')}</li>
  <li><h3>Schlüssel anlegen</h3><p>Damit darf der Planer in dieses eine Repository schreiben. Name, Laufzeit und Recht sind schon ausgefüllt. Es bleibt:</p><ul class="gr-liste"><li>Bei „Repository access“ den Punkt <b>Only select repositories</b> wählen und darunter <b class="gr-n">kairos-daten</b>.</li><li>Ganz unten auf <b>Generate token</b> tippen und bestätigen.</li><li>Den Schlüssel kopieren. GitHub zeigt ihn nur dieses eine Mal.</li></ul>${raus(NEUER(),'Schlüssel anlegen')}</li>
  <li><h3>Schlüssel einfügen</h3><label class="fe"><span>Schlüssel von GitHub</span><input class="f" id="c-k" name="key" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="github_pat_…"></label>
   <details data-auf="gr-name"${c?h` open`:P.auf('gr-name')}><summary>Das Repository heißt anders</summary><div class="gitter"><label class="fe"><span>GitHub-Name</span><input class="f" id="c-o" name="owner" autocapitalize="none" spellcheck="false" value="${c?.owner||''}" placeholder="aus dem Schlüssel"></label><label class="fe"><span>Repository</span><input class="f" id="c-r" name="repo" autocapitalize="none" spellcheck="false" value="${c?.repo||'kairos-daten'}"></label></div></details>
   ${behalten(c?c.keep:true)}<p class="bad" role="alert" id="c-msg-k" data-fehler></p><div class="row"><button type="submit" class="b pri" id="c-go">Prüfen und verbinden</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button></div>
   <p class="mut mt">Der Schlüssel bleibt auf diesem Gerät. Er steht weder im Plan noch in einer Sicherung.</p></li></ol></form>`}
function github(){
 if(Store.inProbe)P.mod.start?.ende();
 V?.blatt.close();const v=V={nur:false};v.blatt=sheet({title:Store.cred?'Zugang zu GitHub ändern':'Mit GitHub verbinden',html:githubHtml(),cls:'gr-blatt',onClose:()=>{if(V===v)V=null;teile()}})}
const fertig=async v=>{await Store.connect(v.z,{nur:v.nur});if(V!==v)return;v.z={owner:v.z.owner,repo:v.z.repo};v.fertig=true;v.blatt.title('Verbunden');v.blatt.set(githubHtml());schuetze()};
sub('gr.github',f=>arbeite(f,'Wird geprüft',async()=>{
 const v=V,e=f.elements,z=await Store.pruefe({key:e.key.value,owner:e.owner.value,repo:e.repo.value,keep:$('#c-keep',f).checked});if(V!==v)return;
 v.z=z;const c=Store.cred,selbes=c&&c.owner.toLowerCase()===z.owner.toLowerCase()&&c.repo.toLowerCase()===z.repo.toLowerCase();
 if(!selbes&&z.eigen&&z.fern){v.blatt.set(githubHtml());return}
 try{await fertig(v)}catch(x){v.z=null;throw x}}));
sub('gr.los',f=>arbeite(f,'Verbindet',()=>fertig(V)));

/* ==================== Als App installieren ==================== */
let ruf=null;/* Chrome, Edge und Samsung bieten die Installation selbst an. Der Planer hebt das Angebot auf, bis du es willst. */
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ruf=e;teile()});addEventListener('appinstalled',()=>{ruf=null;teile()});
act('gr.inst',async()=>{const e=ruf;if(!e)return;ruf=null;e.prompt();await e.userChoice.catch(()=>{});teile()});
const apfelWeg=()=>h`<li>${G.safari?h`Tippe in Safari auf „Teilen“, das Quadrat mit dem Pfeil. ${G.ipad?'Es sitzt oben rechts.':'Siehst du es nicht, tippe zuerst auf die drei Punkte.'}`:'Tippe im Menü des Browsers auf „Teilen“.'}</li><li>Wähle „Zum Home-Bildschirm“. Lass „Als Web-App öffnen“ eingeschaltet, falls es dort steht, und tippe auf „Hinzufügen“.</li>`;
const eigenerSpeicher=()=>anzahl()&&!Store.cred?h`<p class="gr-hin">Die App hat einen eigenen Speicher, der zuerst leer ist. Dein Plan hier zieht nicht von selbst um. Verbinde ihn vorher mit GitHub, oder lade eine Sicherung herunter und in der App wieder hoch.</p>`:h`<p class="mut">Die App hat einen eigenen Speicher, der zuerst leer ist. ${Store.cred?'Verbinde sie danach über „Weiteres Gerät verbinden“, wie ein neues Gerät.':'Installiere sie zuerst, und richte dann dort alles ein.'}</p>`;
function appHtml(){
 if(Programm.art)return P.mod.programm?.html()||'';/* steht in js/programm.js */
 const offline=U.serviceWorker?.controller?h`<p class="mut">Das Programm liegt auf diesem Gerät und startet auch ohne Netz.</p>`:'';
 if(alsApp())return h`<p>Kairos läuft hier schon als App.</p>${offline}`;
 if(location.protocol==='file:')return h`<p>Diese Seite ist als Datei geöffnet. Installieren lässt sie sich nur von einer Webadresse aus.</p>`;
 if(ruf)return h`<p>Kairos bekommt ein eigenes Symbol und ein eigenes Fenster. Der Plan bleibt derselbe.</p><button type="button" class="b" data-act="gr.inst">App installieren</button>${offline}`;
 if(G.apfel)return h`<ol class="gr-weg">${apfelWeg()}</ol>${eigenerSpeicher()}`;
 if(G.mac&&G.safari)return h`<ol class="gr-weg"><li>Öffne in Safari das Menü „Ablage“ und wähle „Zum Dock hinzufügen“.</li><li>Bestätige mit „Hinzufügen“. Das geht ab macOS 14.</li></ol>${eigenerSpeicher()}`;
 if(G.fuchs)return G.android?h`<p>Öffne in Firefox das Menü und wähle „Installieren“ oder „Zum Startbildschirm hinzufügen“.</p>${offline}`:G.windows?h`<p>Klicke in Firefox rechts in der Adresszeile auf das Symbol für Web-Apps. Fehlt es, öffne Kairos in Edge oder Chrome.</p>${offline}`:h`<p>Firefox installiert Web-Apps nur unter Windows und Android. Öffne Kairos dafür in ${G.mac?'Safari oder Chrome':'Chrome'}, oder lege ein Lesezeichen an.</p>${offline}`;
 if(G.android)return h`<p>Öffne das Menü des Browsers und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.</p>${offline}`;
 return h`<p>In Chrome und Edge steht rechts in der Adresszeile ein Symbol zum Installieren. Fehlt es, ist Kairos schon installiert, oder du findest „Seite als App installieren“ im Menü des Browsers.</p>${offline}`}

/* ==================== Schutz vor dem Löschen ==================== */
let sicher=null;/* true zugesagt, false nicht, null unbekannt */
const lageSicher=async()=>{try{sicher=await U.storage.persisted()}catch(_){sicher=null}};
/* Chrome und Safari entscheiden still. Firefox fragt nach, darum dort nur auf Knopfdruck. */
async function schuetze(hand=false){
 await lageSicher();if(sicher!==false||G.fuchs&&!hand)return;
 try{sicher=await U.storage.persist()}catch(_){}
 if(hand)toast(sicher?'Der Browser behält die Daten jetzt dauerhaft':'Der Browser hat das abgelehnt. Als installierte App klappt es meistens.');teile()}
act('gr.schutz',()=>schuetze(true));
let gefragt=false;P.hook('saved','',()=>{if(!gefragt&&!Store.inProbe&&(!Store.cred||Store.cred.keep)){gefragt=true;schuetze()}});

/* ==================== Dialog „Speicher“ ==================== */
/* Fehler, die nur ein anderer Zugang behebt. Solange er nicht stimmt, ergibt ein weiteres Gerät keinen Sinn.
   Den neuen Schlüssel kann aber ein anderes Gerät schon haben, und eine App auf dem iPhone kommt nur über das Paket daran. */
const zuFehler=()=>Store.mode==='fehler'&&['schluessel','recht','repo','name','oeffentlich'].includes(Store.art);
const wege=c=>`https://github.com/${c.owner}/${c.repo}`;
function woHtml(){
 const c=Store.cred,n=anzahl(),m=Store.mode,a=Store.art;
 if(!c)return h`<p><b>${n?`${viele(n)}, nur ${Programm.art?'':'in diesem Browser '}auf diesem Gerät.`:'Der Plan ist noch leer.'}</b> ${n?Programm.art?'Andere Geräte sehen davon nichts. Lade ab und zu eine Sicherung herunter, oder verbinde den Plan mit GitHub.':'Andere Geräte sehen davon nichts. Löschst du die Browserdaten, ist der Plan weg.':Programm.art?'Was du einträgst, liegt zuerst nur auf diesem Gerät.':'Was du einträgst, liegt zuerst nur in diesem Browser auf diesem Gerät.'}${G.safari&&!alsApp()?' Safari löscht die Daten einer Seite auch von selbst, wenn du sie eine Woche lang nicht benutzt.':''}</p>
  ${m==='fehler'?h`<p class="bad">${Store.msg}</p>`:''}${Programm.art?'':sicher===true?h`<p class="mut">Der Browser hat zugesagt, die Daten nicht von selbst zu löschen.</p>`:sicher===false&&n?h`<button type="button" class="b klein" data-act="gr.schutz">Vor dem Löschen schützen</button>`:''}`;
 return h`<p><b>${viele(n)} auf diesem Gerät und in deinem privaten Repository <span class="gr-n">${c.owner}/${c.repo}</span>.</b> ${m==='offline'?'Gerade ohne Verbindung. Änderungen liegen auf diesem Gerät und gehen später von selbst zu GitHub.':m==='sendet'?'Wird gerade abgeglichen.':m==='ok'&&Store.zeit?`Zuletzt abgeglichen um ${uhr(Store.zeit)}.`:''}${c.keep?'':' Nach dem Schließen bleibt auf diesem Gerät nichts zurück.'}</p>
  ${m==='fehler'?h`<p class="bad" role="alert">${Store.msg}</p>`:''}<div class="row">${zuFehler()?h`<button type="button" class="b pri" data-act="gr.github">Neuen Schlüssel eintragen</button>`:''}${a==='kaputt'?h`<button type="button" class="b pri" data-act="gr.ersetze">Durch den Plan dieses Geräts ersetzen</button>${raus(wege(c)+'/commits/HEAD/plan.json','Frühere Fassungen auf GitHub','b')}`:''}${a==='neuer'?Programm.art?raus(Programm.laden,'Neue Fassung holen','b pri'):h`<button type="button" class="b pri" data-act="gr.laden">Seite neu laden</button>`:''}<button type="button" class="b" data-act="gr.jetzt"${m==='sendet'?h` disabled`:''}>Jetzt abgleichen</button></div>`}
const geraeteHtml=()=>Store.cred?h`<p>Jedes Gerät, das mit demselben Repository verbunden ist, zeigt denselben Plan.</p><div class="row">${zuFehler()?h`<button type="button" class="b" data-act="gr.nehmen">Von einem anderen Gerät übernehmen</button>`:h`<button type="button" class="b pri" data-act="gr.zeig">Weiteres Gerät verbinden</button><button type="button" class="b" data-act="gr.github">Zugang ändern</button>`}</div>`
 :h`<p>Damit du überall denselben Plan hast, kommt er in ein privates Repository in deinem eigenen GitHub-Konto. Das kostet nichts, und du richtest es einmal in vier Schritten ein.</p><div class="row"><button type="button" class="b pri" data-act="gr.github">Mit GitHub verbinden</button><button type="button" class="b" data-act="gr.nehmen">Von einem anderen Gerät übernehmen</button></div>`;
const wegHtml=()=>h`<p>${Store.cred?'Löscht Plan und Schlüssel hier. Auf GitHub und auf anderen Geräten bleibt alles erhalten.':'Löscht den Plan hier. Er liegt sonst nirgends. Lade vorher eine Sicherung herunter, wenn du ihn behalten willst.'}</p>`;
/* Nur die veränderlichen Teile neu zeichnen. Die Knöpfe der Sicherung stehen fest in index.html, andere Teile des Programms drücken sie. */
function teile(){
 if(!$('#cfg').open)return;if(Programm.art)$('#c-i-h').textContent='Programm';const z=P.fokus($('#cfg'));
 for(const[id,f]of[['#c-wo',woHtml],['#c-geraete',geraeteHtml],['#c-app',appHtml],['#c-wegt',wegHtml]])set($(id),f());
 const m=P.slots('speicher').filter(Boolean);set($('#c-mehr'),m.length?h`<h3>Mehr</h3>${m}`:'');$('#c-save').disabled=!anzahl();$('#c-weg').hidden=!Store.cred&&!anzahl();z()}
/* Meldungen stehen bei dem Teil, zu dem sie gehören */
const sag=(t,schlecht,wo='#c-sich')=>{const e=$('#c-msg');$(wo).append(e);e.textContent=t||'';e.className=schlecht?'bad':'gut'};
P.speicher=()=>{sag('');const o=$('#c-out');delete o.dataset.a;o.textContent='Von diesem Gerät entfernen';if(!$('#cfg').open)$('#cfg').showModal();$('#cfgf').scrollTop=0;teile();lageSicher().then(teile)};
$('#mem').onclick=P.speicher;$('#c-x').onclick=()=>$('#cfg').close();$('#cfg').addEventListener('click',e=>{if(e.target===$('#cfg'))$('#cfg').close()});
Store.sub(()=>teile());
act('gr.ban',()=>P.speicher());act('gr.github',github);act('gr.zeig',()=>{V?.blatt.close();verbinden()});act('gr.nehmen',()=>annehmen());act('gr.laden',()=>location.reload());
act('gr.jetzt',()=>Store.sync());
act('gr.ersetze',async()=>{if(!await P.ask({title:'Datei auf GitHub ersetzen',text:`Der Planer schreibt die ${viele(anzahl())} dieses Geräts nach GitHub. Die beschädigte Datei bleibt dort im Verlauf erhalten.`,ok:'Ersetzen'}))return;try{await Store.ersetze();toast('Datei auf GitHub ersetzt')}catch(e){toast(e.message)}teile()});
$('#c-save').onclick=()=>P.dl('chronos-kairos-sicherung-'+today()+'.json',Store.pack());
$('#c-load').onclick=()=>$('#c-file').click();
$('#c-file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  if(f.size>3e7)throw Error('Diese Datei ist zu groß für eine Sicherung.');
  const d=Store.unpack(await f.text()),n=Object.keys(d.items).length,neu=P.restore(d,`Sicherung mit ${viele(n)} geladen`);if(!$('#cfg').open)return;
  teile();sag(!neu?'Die Sicherung entspricht dem jetzigen Stand.':`Sicherung mit ${viele(n)} geladen.${d.v===1&&P.recs('l/').length?' Messwerte und Einstellungen blieben unverändert, weil diese Sicherung sie noch nicht enthält.':''}`)
 }catch(x){$('#cfg').open?sag(x.message,1):toast(x.message)}};
$('#c-out').onclick=e=>{
 const b=e.target,offen=!Store.cred||Store.dirty();
 if(!b.dataset.a){b.dataset.a=1;b.textContent='Wirklich entfernen';sag(!Store.cred?'Dein Plan liegt nur hier. Danach ist er weg.':offen?'Es gibt Änderungen, die noch nicht auf GitHub sind. Sie gehen verloren.':'Auf GitHub ist alles gesichert.',offen,'#c-weg');return}
 Store.forget();location.reload()};
const TEIL={github,koppeln:()=>annehmen(),verbinden,sicherung:'#c-sich',installieren:'#c-inst'};
function oeffne(teil){const t=TEIL[teil];if(typeof t==='function')return t();P.speicher();if(t)$(t).scrollIntoView({block:'start'})}

/* ==================== Neue Fassung ====================
   Der Service Worker lädt eine neue Fassung vollständig im Hintergrund. Gewechselt wird erst auf Knopfdruck oder beim nächsten Start, nie mitten in der Arbeit. */
let reg=null,wechsel=false,zuletzt=Date.now();
function hinweis(){
 if($('.gr-neu'))return;const d=document.createElement('div');d.className='gr-neu';d.setAttribute('role','status');
 set(d,h`<span>Neue Fassung bereit</span><button type="button" class="b klein pri" data-act="gr.wechsel">Neu laden</button><button type="button" class="zu" data-act="gr.spaeter" aria-label="Später"></button>`);document.body.append(d)}
act('gr.spaeter',b=>b.closest('.gr-neu').remove());
act('gr.wechsel',()=>{wechsel=true;if(!reg?.waiting)return location.reload();reg.waiting.postMessage('wechsel');setTimeout(()=>location.reload(),4000)});
if('serviceWorker'in U&&location.protocol!=='file:'&&!Programm.art){
 const alt=!!U.serviceWorker.controller;/* Beim allerersten Besuch gibt es nichts zu melden */
 U.serviceWorker.addEventListener('controllerchange',()=>{if(wechsel)location.reload();else if(alt)hinweis();teile()});
 addEventListener('load',async()=>{
  try{reg=await U.serviceWorker.register(P.tt?P.tt.createScriptURL('sw.js'):'sw.js',{updateViaCache:'none'})}catch(_){return}
  if(!reg)return;if(reg.waiting&&U.serviceWorker.controller)hinweis();
  const sieh=w=>w?.addEventListener('statechange',()=>{if(w.state==='installed'&&U.serviceWorker.controller)hinweis()});
  sieh(reg.installing);reg.addEventListener('updatefound',()=>sieh(reg.installing))});
 /* Eine App bleibt oft tagelang offen. Beim Zurückkommen nachsehen, höchstens einmal je halbe Stunde. */
 document.addEventListener('visibilitychange',()=>{if(reg&&document.visibilityState==='visible'&&Date.now()-zuletzt>18e5){zuletzt=Date.now();reg.update().catch(()=>{})}})}

/* ==================== Start ==================== */
const paket=ausAdresse();
addEventListener('hashchange',()=>{const t=ausAdresse();if(t)annehmen(t)});
addEventListener('DOMContentLoaded',()=>{
 try{const m=sessionStorage.getItem('kairos2-meldung');if(m){sessionStorage.removeItem('kairos2-meldung');toast(m)}}catch(_){}
 if(paket)annehmen(paket)});
P.cmd({name:'Weiteres Gerät verbinden',run:verbinden});P.cmd({name:'Kairos als App installieren',run:()=>oeffne('installieren')});
/* wartet: Ein Paket kam mit der Adresse, dann hat es Vorrang vor der Begrüßung */
P.mod.geraete={oeffne,packe,hinweis,wartet:!!paket};
}
