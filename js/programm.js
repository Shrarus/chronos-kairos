'use strict';
/* Läuft die Seite in einem der Programme? Windows und Linux (programm/) und Android (android/) legen vor dem Laden window.kairosProgramm an.
   Im Browser fehlt es: Dann ist Programm.art leer, und diese Datei tut sonst nichts.
   Programm.art '' | 'desktop' | 'android'   .system 'windows' | 'linux' | 'android' | ''   .fassung '2.1.0'
   .claude   Verbindung zu Claude Code auf diesem Rechner oder null, siehe programm/claude.js
   .seite    Adresse der Fassung im Netz, für Kopplungslinks: Ein anderes Gerät kann mit app://kairos/ nichts anfangen
   .laden    Seite mit der neuesten Fassung der Programme
   .ordner   wo der Plan auf dem Rechner liegt (nur desktop) */
const Programm=(()=>{
const K=self.kairosProgramm&&typeof self.kairosProgramm==='object'?self.kairosProgramm:{};
const eins=(v,l)=>l.includes(v)?v:'',art=eins(K.art,['desktop','android']);
return Object.freeze({art,system:art&&eins(K.system,['windows','linux','android']),fassung:art&&/^\d+\.\d+\.\d+$/.test(K.fassung)?K.fassung:'',
 claude:art==='desktop'&&K.claude||null,seite:'https://shrarus.github.io/chronos-kairos/',laden:'https://github.com/Shrarus/chronos-kairos/releases/latest',ordner:art==='desktop'?String(K.ordner||''):'',
 ordnerZeigen:()=>K.ordnerZeigen?.(),zeigen:()=>K.zeigen?.(),zahl:(n,b)=>K.zahl?.(n,b)})})();

if(Programm.art==='desktop'){
 /* Offene Punkte am Symbol in der Taskleiste. Die Erinnerungen benutzen dafür navigator.setAppBadge, das es hier sonst nicht gibt.
    Windows will ein Bild, Linux die Zahl. */
 let davor=-1;
 const zahl=async n=>{
  n=Math.max(0,Math.min(9999,Math.round(+n)||0));if(n===davor)return;davor=n;let b='';
  if(n&&Programm.system==='windows'){
   const c=document.createElement('canvas'),g=c.getContext('2d'),t=n>99?'99':String(n);c.width=c.height=32;
   g.fillStyle='#8b5cf6';g.beginPath();g.arc(16,16,16,0,7);g.fill();g.fillStyle='#fff';g.font=`700 ${t.length>1?19:23}px "Segoe UI",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,16,17);b=c.toDataURL('image/png')}
  await Programm.zahl(n,b)};
 Object.defineProperties(navigator,{setAppBadge:{value:(n=1)=>zahl(n),configurable:true},clearAppBadge:{value:()=>zahl(0),configurable:true}})}

/* ==================== Abschnitt „Programm“ im Speicher und der Hinweis auf eine neue Fassung ====================
   Höchstens einmal am Tag fragt die Seite bei GitHub nach der letzten Veröffentlichung, abschaltbar. Geladen wird nie etwas von selbst.
   Gemerkt in kairos2-programm: {aus, zuletzt, neu, weg}. weg ist die Fassung, deren Hinweis geschlossen wurde. */
if(Programm.art)document.addEventListener('DOMContentLoaded',()=>{
 const{$,h,set,act,chg}=P,KEY='kairos2-programm',TAG=864e5;
 let m={};try{m=JSON.parse(localStorage.getItem(KEY))||{}}catch(_){}
 const merke=o=>{Object.assign(m,o);try{localStorage.setItem(KEY,JSON.stringify(m))}catch(_){}};
 const zahlen=v=>/^\d+\.\d+\.\d+$/.test(v)?v.split('.').map(Number):null;
 const neuer=v=>{const a=zahlen(v),b=zahlen(Programm.fassung);if(!a||!b)return false;const i=a.findIndex((z,i)=>z!==b[i]);return i>=0&&a[i]>b[i]};
 const raus=(url,t,cls='b klein')=>h`<a class="${cls}" href="${url}" target="_blank" rel="noopener noreferrer">${t}</a>`,link=t=>raus(Programm.laden,t),QUELLE='https://github.com/Shrarus/chronos-kairos';
 async function sieh(){
  if(m.aus||Date.now()-(+m.zuletzt||0)<TAG||navigator.onLine===false)return;merke({zuletzt:Date.now()});
  try{const r=await fetch('https://api.github.com/repos/Shrarus/chronos-kairos/releases/latest',{cache:'no-store',headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout?.(20000)});
   if(r.ok)merke({neu:String((await r.json())?.tag_name||'').replace(/^v/,'').slice(0,20)})}catch(_){}
  zeige()}
 function zeige(){
  if(!neuer(m.neu)||m.weg===m.neu||m.aus||$('.gr-neu'))return;const d=document.createElement('div');d.className='gr-neu';d.setAttribute('role','status');
  set(d,h`<span>Fassung ${m.neu} ist da</span>${link('Ansehen')}<button type="button" class="zu" data-act="pr.weg" aria-label="Hinweis schließen"></button>`);document.body.append(d)}
 act('pr.weg',b=>{merke({weg:m.neu});b.closest('.gr-neu').remove()});
 chg('pr.aus',e=>{merke({aus:!e.checked,zuletzt:e.checked?0:m.zuletzt});if(e.checked)sieh()});
 act('pr.ordner',()=>Programm.ordnerZeigen());
 P.mod.programm={sieh,html:()=>h`<p>ChronOS Kairos ${Programm.fassung}${neuer(m.neu)?h`. <b>Fassung ${m.neu} ist da.</b>`:''}</p>${neuer(m.neu)?link('Neue Fassung holen'):''}
  ${Programm.ordner?h`<p>Der Plan liegt in diesem Ordner. Als Sicherung taugt er nicht, nimm dafür die Datei von unten.</p><p class="mut gr-n">${Programm.ordner}</p><button type="button" class="b klein" data-act="pr.ordner">Ordner öffnen</button>`:''}
  <label class="chk"><input type="checkbox" data-chg="pr.aus"${m.aus?'':h` checked`}><span>Einmal am Tag nach einer neuen Fassung sehen<small>Fragt bei GitHub nur nach der Nummer. Geladen wird nichts von selbst.</small></span></label>
  <div class="row">${raus(QUELLE+'#readme','Anleitung')}${raus(QUELLE+'/issues','Fehler melden')}</div>`};
 zeige();setTimeout(sieh,15000);setInterval(()=>{if(document.visibilityState==='visible')sieh()},36e5)});
