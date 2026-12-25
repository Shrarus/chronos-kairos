'use strict';
/* Is the page running in one of the programs? Windows and Linux (desktop/) and Android (android/) create window.kairosProgramm before loading.
   In a browser it is missing: then Programm.art is empty, and this file does nothing else.
   Programm.art '' | 'desktop' | 'android'   .system 'windows' | 'linux' | 'android' | ''   .fassung '2.1.0'
   .claude   connection to Claude Code on this computer or null, see desktop/claude.js
   .seite    address of the version on the web, for pairing links: another device cannot do anything with app://kairos/
   .laden    page with the latest version of the programs
   .ordner   where the plan is on the computer (desktop only)
   .komma    does the computer write 2,5 (true) or 2.5 (false), null in the browser and on Android (desktop only)

   What only a phone can do. In a browser and on the computer kann() is always false, tu() answers null and vom() never reports anything, so nobody needs a special path.
   .kann(name)      does the app offer this?
   .tu(name,daten)  do it. The promise is never rejected: null means that it is not offered here or did not work
   .vom(name,f)     f(daten) whenever the app reports this. Returns a function that ends it. What arrived before the first listener is not lost
   tu   spueren {art,kraft}   vibration: tick, klick, schwer, gut, nein or beben, kraft 0 to 1 only for beben
        vollbild {an}         hide the status bar and the gesture bar
        vorlesen {text,sprache} read aloud, answers {ganz} when it is over: true if it was read to the end.   stille {} stops it
        sprich {}             voice entry of the phone, answers {text}, empty if nothing was said
        kalender {titel,von,bis,ganztags,notiz}   opens a new event in the phone's calendar. von and bis: YYYY-MM-DD or YYYY-MM-DDTHH:MM
        sperre {an,nach}      app lock, nach: minutes in the background. Answers {an,warum}, warum: ohne = the phone itself has no screen lock, nein = not confirmed
        planen, tafel, lauf, getan, anheften, kachel, teilziel, kurz, rand, zurueck   belong to js/phone-system.js, see there
   vom  sparsam {an}          battery saver, also reported once right at the start
        hinein {text}         text shared from another app
        tun {liste}           ticks from widgets and notifications that wait to be applied
        auf {was,id}          something in Kairos should open: from a notification, a widget or the tile
        zurueckzug {weg,links}  how far the finger has pulled for Back, 0 to 1, -1 = let go */
const Programm=(()=>{
const K=self.kairosProgramm&&typeof self.kairosProgramm==='object'?self.kairosProgramm:{};
const eins=(v,l)=>l.includes(v)?v:'',art=eins(K.art,['desktop','android']),kann=n=>art==='android'&&Array.isArray(K.kann)&&K.kann.includes(n)&&typeof K.tu==='function';
return Object.freeze({art,system:art&&eins(K.system,['windows','linux','android']),fassung:art&&/^\d+\.\d+\.\d+$/.test(K.fassung)?K.fassung:'',
 claude:art==='desktop'&&K.claude||null,seite:'https://shrarus.github.io/chronos-kairos/',laden:'https://github.com/Shrarus/chronos-kairos/releases/latest',ordner:art==='desktop'?String(K.ordner||''):'',
 komma:typeof K.komma==='boolean'?K.komma:null,
 ordnerZeigen:()=>K.ordnerZeigen?.(),zeigen:()=>K.zeigen?.(),zahl:(n,b)=>K.zahl?.(n,b),
 kann,tu:(n,d={})=>kann(n)?Promise.resolve(K.tu(n,d)).catch(()=>null):Promise.resolve(null),vom:(n,f)=>art==='android'&&K.vom?.(n,f)||(()=>{})})})();

/* What points here is the finger. The WebView asks the input devices for that, and a screen that also takes a pen counts there as a pen and nothing else:
   (pointer:coarse) is then false on a phone, and shaking, vibration and the large buttons would be missing (seen on Android 17). The number of fingers comes from another source and is right.
   So the answer is corrected where it is asked for: in the style files, which are all loaded by now, and in matchMedia for the scripts that follow. */
if(Programm.art==='android'&&navigator.maxTouchPoints>0&&!matchMedia('(pointer:coarse)').matches){
 const um=q=>String(q).replace(/\((any-)?pointer:\s*coarse\)|\(hover:\s*none\)/g,'(min-width:0px)').replace(/\(pointer:\s*fine\)|\((any-)?hover:\s*hover\)/g,'(max-width:0px)');
 const geh=l=>{for(const r of l){if(r.media){const t=r.media.mediaText,n=um(t);if(n!==t)r.media.mediaText=n}if(r.cssRules)geh(r.cssRules)}};
 for(const s of document.styleSheets)try{geh(s.cssRules)}catch(_){}
 const alt=self.matchMedia;self.matchMedia=q=>alt.call(self,um(q))}

if(Programm.art==='desktop'){
 /* Open items on the icon in the taskbar. The reminders use navigator.setAppBadge for this, which does not exist here otherwise.
    Windows wants a picture, Linux the number. */
 let davor=-1;
 const zahl=async n=>{
  n=Math.max(0,Math.min(9999,Math.round(+n)||0));if(n===davor)return;davor=n;let b='';
  if(n&&Programm.system==='windows'){
   const c=document.createElement('canvas'),g=c.getContext('2d'),t=n>99?'99':String(n);c.width=c.height=32;
   g.fillStyle='#8b5cf6';g.beginPath();g.arc(16,16,16,0,7);g.fill();g.fillStyle='#fff';g.font=`700 ${t.length>1?19:23}px "Segoe UI",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,16,17);b=c.toDataURL('image/png')}
  await Programm.zahl(n,b)};
 Object.defineProperties(navigator,{setAppBadge:{value:(n=1)=>zahl(n),configurable:true},clearAppBadge:{value:()=>zahl(0),configurable:true}})}

/* ==================== “Program” section in storage and the note about a new version ====================
   At most once a day the page asks GitHub for the latest release, this can be turned off. Nothing is ever downloaded by itself.
   Kept in kairos2-programm: {aus, zuletzt, neu, weg}. weg is the version whose note was closed. */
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
  set(d,h`<span>Version ${m.neu} is available</span>${link('View')}<button type="button" class="zu" data-act="pr.weg" aria-label="Close note"></button>`);document.body.append(d)}
 act('pr.weg',b=>{merke({weg:m.neu});b.closest('.gr-neu').remove()});
 chg('pr.aus',e=>{merke({aus:!e.checked,zuletzt:e.checked?0:m.zuletzt});if(e.checked)sieh()});
 act('pr.ordner',()=>Programm.ordnerZeigen());
 P.mod.programm={sieh,html:()=>h`<p>ChronOS Kairos ${Programm.fassung}${neuer(m.neu)?h`. <b>Version ${m.neu} is available.</b>`:''}</p>${neuer(m.neu)?link('Get new version'):''}
  ${Programm.ordner?h`<p>The plan is in this folder. It is no substitute for a backup. For that, use the file below.</p><p class="mut gr-n">${Programm.ordner}</p><button type="button" class="b klein" data-act="pr.ordner">Open folder</button>`:''}
  <label class="chk"><input type="checkbox" data-chg="pr.aus"${m.aus?'':h` checked`}><span>Look for a new version once a day<small>Only asks GitHub for the number. Nothing is downloaded by itself.</small></span></label>
  <div class="row">${raus(QUELLE+'#readme','Guide')}${raus(QUELLE+'/issues','Report a problem')}</div>`};
 zeige();setTimeout(sieh,15000);setInterval(()=>{if(document.visibilityState==='visible')sieh()},36e5)});
