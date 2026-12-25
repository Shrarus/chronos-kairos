'use strict';
/* ==================== The phone around the app ====================
   What the Android app adds outside the page: widgets, reminders while it is closed, the running time as a notification, share, voice, app lock. In a browser this file does nothing.
   The page hands over small extracts, the app shows them without the page. Counterpart: android/src/main/java, names in js/shell.js.
     tafel   {am, l:[{id,t title,d day,z time,m minutes,f done}], last:{ab,plan,frei} 14 days from Monday, farben, zeile, pomo, aus}   for widgets, tile and notifications
     planen  {an, offen, l:[{k,art,z,b,titel,id,text,uhr,ohne,zeilen:[{l:[{id,t}],eins,viele,ohne}]}]}   reminders for seven days. ohne: without names, and nothing to tick off then
     lauf    {id,t,ab,p,zeige} or {}
   What is ticked outside comes back as the event “tun” and goes into the plan here, once each. */
if(Programm.art==='android'&&Programm.kann('tafel')){
const{$,$$,h,S,it,on,opt,fn,act,hook,today,addD,okD,keep,clamp}=P,kann=Programm.kann,H=P.mod.heute,R=document.documentElement,GR='handy';
const sende=(n,d={})=>Programm.tu(n,d),kurz=(t,n)=>t.length>n?t.slice(0,n-1).trimEnd()+'…':t;
const phone=()=>!!P.mod.handy?.klein?.(),bewegt=()=>P.mod.handy?.bewegt?.()??R.dataset.mv!=='aus';

/* ==================== Features ==================== */
fn({id:'widgets',gr:GR,name:'Widgets',text:'Today’s steps to tick off, a line for quick adding and your workload on the home screen, without opening the app.',std:true,local:true,go:'sy.widgets',goName:'Add to the home screen'});
fn({id:'melder',gr:GR,name:'Reminders while the app is closed',text:'The reminders for the next seven days also arrive when Kairos is closed or the phone was restarted, up to ten minutes late. If they show titles, Done, Tomorrow and Start timer are right on them.',std:true,local:true,needs:['erinnerung'],opts:[{id:'offen',name:'Show their contents on the lock screen',type:'bool',std:false}]});
fn({id:'laufzeile',gr:GR,name:'Running timer as a notification',text:'While time is tracked, it runs along in the status bar and on the lock screen, with Pause and Stop.',std:true,local:true,needs:['timer']});
fn({id:'hineinteilen',gr:GR,name:'Add from other apps',text:'Share a text or a link with Kairos, or select text and choose “Add to Kairos”. It opens the quick entry, nothing is saved before you tap.',std:true,local:true,opts:[{id:'menue',name:'In the share menu',type:'bool',std:true},{id:'auswahl',name:'In the menu for selected text',type:'bool',std:true}]});
if(kann('sprich'))fn({id:'diktat',gr:GR,name:'Voice entry',text:'Speak a new step. The speech recognition of your phone listens, Kairos only gets the text.',std:true,local:true,needs:['schnell']});
if(kann('vorlesen'))fn({id:'vorlesen',gr:GR,name:'Read the day aloud',text:'Reads what is planned and due today, from the menu of the Today view.',std:true,local:true,needs:['heute']});
if(kann('kalender'))fn({id:'handykalender',gr:GR,name:'Copy a step to the phone calendar',text:'Opens a new event with title, day and time. It is saved only if you do so there.',std:true,local:true});
fn({id:'kurzwege',gr:GR,name:'Shortcuts to your views',text:'A long press on the app icon also offers the views you open most.',std:true,local:true});
fn({id:'sperre',gr:GR,name:'App lock',text:'Opens Kairos only with fingerprint, face or the code of the phone and hides it in the list of recent apps. It does not encrypt backups and does not protect the plan on GitHub.',std:false,local:true,opts:[
 {id:'nach',name:'Lock again',type:'wahl',std:'5',options:{0:'At once',1:'After 1 minute',5:'After 5 minutes',15:'After 15 minutes',60:'After an hour'}},{id:'zeige',name:'Show titles in widgets and notifications anyway',type:'bool',std:false}]});

/* In a browser they need the open page, here they do not */
if(P.FN.erinnerung)P.FN.erinnerung.text='Notifications for due steps and open daily goals, also while Kairos is closed.';

/* ==================== Extracts for the app ==================== */
const hex=n=>{const v=getComputedStyle(R).getPropertyValue(n).trim();return/^#[0-9a-f]{3}$/i.test(v)?'#'+[...v.slice(1)].map(c=>c+c).join(''):/^#[0-9a-f]{6}$/i.test(v)?v:''};
const tage=(ab,n)=>Array.from({length:n},(_,i)=>addD(ab,i));
function tafel(){
 const T=today(),l=[],da=new Set(),m=x=>Math.round((x.pd&&x.ph?x.ph:P.rest(x))*60);
 const dazu=(x,d,f)=>{if(da.has(x.id)||l.length>300)return;da.add(x.id);l.push({id:x.id,t:kurz(x.t,120),d,...(x.pd===d&&x.pt?{z:x.pt}:{}),...(!f&&m(x)?{m:m(x)}:{}),...(f?{f:true}:{})})};
 for(const D of tage(T,7)){const s=H.satz(D);for(const x of s.plan)dazu(x,D);for(const x of s.faellig)dazu(x,D);for(const x of s.rest)dazu(x,x.pd);for(const x of s.spaet)dazu(x,x.e);if(D===T)for(const x of s.fertig)dazu(x,D,true)}
 const ab=P.montag(T),w=tage(ab,14).map(D=>H.lastAm(D)),r=z=>Math.round(Math.max(0,+z||0)*100)/100;
 return{am:T,l,last:{ab,plan:w.map(z=>r(z.offen+z.getan)),frei:w.map(z=>r(z.da))},farben:{grund:hex('--ground'),text:hex('--ink'),leise:hex('--mut'),zeichen:hex('--act'),warn:hex('--warn')},
  zeile:on('laufzeile'),...(on('widgets')?{}:{aus:true}),...(on('pomodoro')&&opt('pomodoro.immer')?{pomo:{pw:opt('pomodoro.arbeit')*6e4,pk:opt('pomodoro.pause')*6e4,pr:opt('pomodoro.runden')}}:{})}}

/* The same rules as erinnern() in mod-data.js, only calculated ahead. If nothing changes, all seven days are right. If something does, the page sends them anew. */
const uhr=m=>P.p2(Math.floor(m/60))+':'+P.p2(m%60),min=t=>+t.slice(0,2)*60+ +t.slice(3,5);
function plaene(){
 if(!on('erinnerung')||!on('melder')||!P.loaded)return{an:false,l:[]};
 const T=today(),l=[],o=k=>opt('erinnerung.'+k),wann=o('wann'),namen=!!o('titel'),alle=P.open(),tu=namen?{uhr:on('timer')}:{ohne:true},n=(x,id=x.id)=>({id,t:kurz(x.t,80)});
 /* What lies in the past by now has either been shown or is in front of the person anyway */
 const grenze=Date.now()-6e5,ms=(D,m)=>new Date(+D.slice(0,4),D.slice(5,7)-1,+D.slice(8),0,m).getTime();
 const dazu=(k,art,D,ab,bis,rest,E=D)=>{if(ms(D,ab)<grenze)return;l.push({k,art,z:D+'T'+uhr(ab),b:E+'T'+uhr(Math.min(1439,bis)),...rest})};
 for(const D of tage(T,7)){
  const heute=alle.filter(x=>x.e===D||x.pd===D),ziele=P.s.messListe('d',D).filter(z=>!z.auto&&!z.limit&&!(D===T&&z.ok)),spaet=alle.filter(x=>x.e&&x.e<D&&x.pd!==D);
  /* tag: into this line also belongs what is moved to that day outside, before the page learns of it */
  const z=(liste,eins,viele,ohne=!namen,tag='')=>liste.length?[{l:liste.slice(0,60),eins,viele,...(ohne?{ohne:true}:{}),...(tag?{tag}:{})}]:[],zz=z(ziele.map(x=>n(x,'')),'daily goal','daily goals');
  const f=min(o('frueh')),a=min(o('abend'));
  if(wann==='beide'||wann==='frueh'){const t=[...z(heute.map(x=>n(x)),'step for today','steps for today',!namen,D),...zz,...z(spaet.map(x=>n(x)),'step overdue','steps overdue',true)];if(t.length)dazu('frueh|'+D,'frueh',D,f,f+300,{titel:'Your day',zeilen:t})}
  if(wann==='beide'||wann==='abend'){const t=[...zz,...z(heute.map(x=>n(x)),'step','steps',!namen,D)];if(t.length)dazu('abend|'+D,'abend',D,a,1439,{titel:'Still open today',zeilen:t})}
  for(const x of alle){
   /* If the phone was off on that day, it still comes up to three days later, but not after the date itself */
   if(x.al&&x.e&&addD(x.e,-x.al)===D)dazu('termin|'+x.id+'|'+x.e,'termin',D,f,1439,{id:x.id,titel:namen?kurz(x.t,120):'Deadline coming up',text:x.e===D?'Due today':'Due on '+P.fDk(x.e),...tu},[x.e,addD(D,3)].sort()[0]);
   /* The alarm is not exact. With a little head start it is not late. */
   if(x.pd===D&&x.pt){const v=+o('vor')||0,p=min(x.pt);dazu('plan|'+x.id+'|'+D+'|'+x.pt,'plan',D,Math.max(0,p-v-(v>=10?5:0)),p+15,{id:x.id,titel:namen?kurz(x.t,120):'Planned step',text:'Planned for '+x.pt,...tu})}}}
 return{an:true,offen:!!opt('melder.offen'),l:l.sort((a,b)=>a.z.localeCompare(b.z)).slice(0,200)}}
function lauf(){const l=on('timer')&&P.loaded?H.lauf():null;return l&&l.dev===H.ich()?{id:l.id,t:kurz(it(l.id)?.t||'',120),ab:l.ab,...(l.p?{p:l.p}:{}),zeige:on('laufzeile')}:{}}

/* Only what has changed goes out. The day is part of it, so it is right after midnight too. */
const zuletzt={};
const wenn=(n,d)=>{const t=JSON.stringify(d);if(zuletzt[n]===t)return;zuletzt[n]=t;return sende(n,d).then(r=>{if(r===null&&zuletzt[n]===t){delete zuletzt[n];stempel=''}})};
/* The example is no plan of anybody. While it is open, everything outside stays as it is. */
const echt=()=>P.loaded&&!Store.inProbe;
let t0=0,stempel='';
/* Drawing happens far more often than the plan changes, so the stamp decides whether the extracts are worth calculating */
function alles(){clearTimeout(t0);t0=0;if(!echt())return;const s=[P.rev,today(),R.dataset.look,JSON.stringify(S.fn)].join();if(s===stempel)return;stempel=s;wenn('tafel',tafel());wenn('planen',plaene());wenn('lauf',lauf())}
const bald=(ms=500)=>{if(!t0)t0=setTimeout(alles,ms)};

/* ==================== What was done outside ==================== */
let offen=[];
/* The numbers of what has been applied stay for a while: if the app ends right before it learns of that, it sends the same list again */
const schon=()=>Array.isArray(S.syNr)?S.syNr:[];
function wende(){
 if(!offen.length||!echt()||!P.rw)return;
 const liste=offen,alt=new Set(schon()),neu=liste.filter(a=>a&&typeof a.nr==='string'&&!alt.has(a.nr)).sort((a,b)=>a.t-b.t);offen=[];
 let m=new Map(),orte=new Set(),namen=[];
 const lege=()=>{if(!m.size)return;const ops=[...m],was=new Set(namen).size===1?namen[0]:'Changed',n=ops.length;
  const wo=orte.size>1?'outside the app':orte.has('widget')?'on the home screen':'from a notification';P.save(ops,n===1?`${was} ${wo}`:`${n} steps ${was.toLowerCase()} ${wo}`);m=new Map();orte=new Set();namen=[]};
 const setz=(x,a,p,name)=>{m.set(x.id,{...x,...p});orte.add(a.wo);namen.push(name)};
 /* The time ran until the tap, not until Kairos was opened again. If the timer was forgotten long before, the usual question comes instead. */
 const halt=a=>{const l=on('timer')&&H.lauf();if(!l||l.id!==a.id)return;lege();if(a.t-l.ab<=opt('timer.vergessen')*36e5)H.stoppe(a.t);else if(a.art==='stopp')H.stoppe()};
 /* Remembered first and in the same breath as the plan: both are saved together or not at all */
 S.syNr=[...schon(),...neu.map(a=>a.nr)].slice(-400);keep();
 for(const a of neu){
  const x=m.get(a.id)||it(a.id),D=okD(a.d)||today();
  if(a.art==='start'){lege();if(on('timer')&&x)H.starte(a.id,{ab:a.t})}
  else if(a.art==='stopp')halt(a);
  else if(!x||P.kids(x.id).length)continue;
  else if(a.art==='fertig'){halt(a);if(x.st!=='fertig')setz(m.get(a.id)||it(a.id),a,{st:'fertig',d:D},'Ticked')}
  else if(a.art==='offen'){if(x.st==='fertig')setz(x,a,{st:'offen',d:''},'Opened again')}
  else if(a.art==='morgen'){if(x.st!=='fertig')setz(x,a,{pd:addD(D,1),ph:'',pt:''},'Moved to tomorrow')}}
 lege();
 /* First the new extract, then the confirmation: otherwise the widget would show the old state for a moment */
 alles();sende('getan',{nrn:liste.map(a=>a.nr)}).then(()=>{delete zuletzt.lauf;stempel='';bald(50)})}
Programm.vom('tun',({liste})=>{const da=new Set(offen.map(a=>a.nr));offen.push(...(Array.isArray(liste)?liste:[]).filter(a=>a&&!da.has(a.nr)));setTimeout(wende)});

/* ==================== Into Kairos ==================== */
let wartet=null;
/* A window somebody is typing in stays. What comes from outside waits until it is closed. */
const frei=()=>P.loaded&&!$('dialog[open]');
const dann=f=>{if(frei()){wartet=null;f()}else{wartet=f;if(P.loaded&&!document.hidden)P.toast('Close the open window, then it goes on here.')}};
hook('draw','',()=>{if(wartet&&frei()){const f=wartet;wartet=null;setTimeout(()=>dann(f))}});
document.addEventListener('close',()=>setTimeout(()=>{if(wartet&&frei()){const f=wartet;wartet=null;f()}}),true);
Programm.vom('hinein',({text})=>{
 const t=String(text||'').trim();if(!t||!on('hineinteilen'))return;
 /* The first line becomes the name, the rest the note. In one line everything stays in front of the person. */
 const z=t.split('\n').map(s=>s.trim()).filter(Boolean),q=kurz(z[0],200),n=z.length>1||q!==z[0]?t:'';
 dann(()=>{if(!P.rw)return P.toast('This plan can only be read at the moment.');if(on('schnell'))P.mod.bedienung.palAuf('neu',{q,...(n?{z:{vals:{n}}}:{})});else P.openEd(null,'',{t:q,n})})});
const ruf=a=>{const b=document.createElement('button');b.dataset.act=a;b.hidden=true;document.body.append(b);b.click();b.remove()};
Programm.vom('auf',({was,id})=>dann(()=>{
 /* A lens or the large map would lie in front */
 for(let i=0;i<2&&offenDa();i++)P.zurueck();
 if(was==='sprich'){if(kannSprechen())P.mod.bedienung.sprich();else if(P.rw)$('#new').click()}
 else if(was==='tagesstart'||was==='feierabend'){P.go('heute');if(on(was)&&P.rw)ruf(was==='tagesstart'?'hz.start':'hz.abend')}
 else if(it(id)){if(was==='fokus'&&on('fokus')&&it(id).st!=='fertig')H.fokus(id);else P.openEd(id)}
 else P.go('heute')}));

/* ==================== Voice ==================== */
const kannSprechen=()=>kann('sprich')&&on('diktat')&&P.rw,sprich=async()=>String((await sende('sprich'))?.text||'').trim();
let liest=false;
function tagText(){
 const T=today(),s=H.satz(T),l=H.lastAm(T),d=P.D(T),liste=(x,ein,mehr)=>x.length?[`${x.length} ${x.length===1?ein:mehr}. ${x.slice(0,12).map(y=>(y.pd===T&&y.pt?y.pt+', ':'')+y.t.replace(/[.!?]*$/,'.')).join(' ')}`]:[];
 const std=z=>{const m=Math.round(z*60),st=Math.floor(m/60),r=m%60;return[st&&P.pl(st,'hour','hours'),r&&P.pl(r,'minute','minutes')].filter(Boolean).join(' and ')||'no time'};
 return[`${P.WTL[P.wtag(T)]}, ${d.getDate()} ${P.MON[d.getMonth()]}.`,...liste(s.plan,'step is planned','steps are planned'),...liste(s.faellig,'step is due','steps are due'),...(s.plan.length||s.faellig.length?[]:['Nothing is planned for today.']),
  ...(s.rest.length?[`${P.pl(s.rest.length,'step is','steps are')} left over from earlier days.`]:[]),...(s.spaet.length?[`${P.pl(s.spaet.length,'step is','steps are')} overdue.`]:[]),...(l.offen?[`That is ${std(l.offen)} of work, and you have ${std(l.da)}.`]:[]),...(s.fertig.length?[`${P.pl(s.fertig.length,'step is','steps are')} done already.`]:[])].join('\n')}
async function vorlesen(){
 if(liest){liest=false;sende('stille');return}
 liest=true;const r=await sende('vorlesen',{text:tagText(),sprache:'en'});liest=false;
 if(!r)P.toast('Your phone has no voice for this. You can install one in its settings under “Text-to-speech”.')}
if(kann('vorlesen'))hook('hn-menue','vorlesen',()=>S.v==='heute'?[{name:liest?'Stop reading':'Read the day aloud',sub:liest?'':'With the voice of your phone',run:vorlesen}]:[]);

/* ==================== Calendar ==================== */
if(kann('kalender'))P.aktion({fn:'handykalender',id:'sy-kal',name:'Copy to the phone calendar',test:x=>!!(x.pd||x.e)&&x.st!=='fertig',run:async x=>{
 const D=x.pd||x.e,mit=x.pd&&x.pt,p2=P.p2;let von=D,bis=D;
 if(mit){const e=new Date(+D.slice(0,4),D.slice(5,7)-1,+D.slice(8),0,min(x.pt)+clamp(Math.round((x.ph||P.rest(x)||1)*60),15,720));von=D+'T'+x.pt;bis=P.iso(e)+'T'+p2(e.getHours())+':'+p2(e.getMinutes())}
 const r=await sende('kalender',{titel:x.t,von,bis,ganztags:!mit,notiz:[x.p?P.root(x).t:'',x.n].filter(Boolean).join('\n\n')});if(!r)P.toast('No calendar app could be opened.')}});

/* ==================== App lock ==================== The app decides whether it is on, because only it can ask for the fingerprint. The switch here follows. */
let sperrt=null;
const sperrWerte=()=>({nach:+opt('sperre.nach'),zeige:!!opt('sperre.zeige')});
async function sperre(){
 /* Before the app has said how things stand (see below), nothing is changed */
 if(sperrt||sperre.t===undefined||Store.inProbe)return;const soll=on('sperre'),w=sperrWerte(),t=JSON.stringify([soll,w]);if(sperre.t===t)return;
 sperrt=sende('sperre',{an:soll,...w});const r=await sperrt;sperrt=null;sperre.t=t;if(!r)return P.toast('The app lock did not answer. Try it again.');
 if(r.an!==soll){sperre.t=JSON.stringify([r.an,w]);P.setFn({sperre:r.an});P.toast(r.warum==='ohne'?'The phone itself has no screen lock. Set one up in its settings first.':soll?'The app lock stays off, it was not confirmed.':'The app lock stays on, it was not confirmed.')}
 else if(soll)P.toast('App lock is on');
 stempel='';alles();sperre()}

/* ==================== Widgets and tile ==================== */
const WI=[['heute','Today','Today’s steps to tick off'],['neu','Quick add','New step, voice entry and timer in one line'],['last','Workload','Planned and free hours, today and this week']];
act('sy.widgets',()=>P.sheet({title:'On the home screen',cls:'sy-wi',html:h`${kann('anheften')?h`<p>Your phone asks for each one whether it should be added. After that, hold it to move it or change its size.</p>`:h`<p>Hold an empty spot on the home screen, choose “Widgets” and look for Kairos.</p>`}
 <div class="sy-l">${WI.map(([w,n,t])=>h`<div><i class="sy-b ${w}" aria-hidden="true"></i><span><b>${n}</b><small>${t}</small></span>${kann('anheften')?h`<button type="button" class="b klein" data-act="sy.anheften" data-w="${w}" aria-label="Add ${n}">Add</button>`:''}</div>`)}
 <div><i class="sy-b kachel" aria-hidden="true"></i><span><b>Tile in the quick settings</b><small>New step, or stop while the timer runs</small></span>${kann('kachel')?h`<button type="button" class="b klein" data-act="sy.kachel" aria-label="Add the tile">Add</button>`:''}</div></div>
 ${kann('kachel')?'':h`<p class="mut">For the tile, pull down the quick settings, choose to edit them and drag “New step” up.</p>`}`}));
act('sy.anheften',async b=>{const r=await sende('anheften',{welches:b.dataset.w});if(!r?.an)P.toast('Your home screen does not offer this. Hold an empty spot on it and choose “Widgets”.')});
act('sy.kachel',async()=>{const r=await sende('kachel');P.toast(r?.an?'The tile is in the quick settings.':'The tile was not added.')});
hook('hn-menue','widgets',()=>S.v==='heute'?[{name:'Add to the home screen',sub:'Widgets and tile',run:()=>ruf('sy.widgets')}]:[]);
P.cmd({fn:'widgets',name:'Add widgets to the home screen',run:()=>ruf('sy.widgets')});

/* ==================== Edges, back, shortcuts ==================== */
const offenDa=()=>!!($('dialog[open]')||Linsen.offen||$('#theatre').classList.contains('expanded'));
function rahmen(){
 wenn('zurueck',{an:offenDa()});
 /* A sheet from below reaches to the lower edge, so the strip behind the gesture bar belongs to it */
 const g=hex('--ground')||'#000000',u=phone()&&$('dialog[open]')?hex('--bg')||g:g;wenn('rand',{oben:g,unten:u,grund:g,look:R.dataset.look||''})}
{const seh=(e,o)=>new MutationObserver(rahmen).observe(e,o);seh(document.body,{subtree:true,attributes:true,attributeFilter:['open']});seh(document.body,{childList:true});seh($('#theatre'),{attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>{rahmen();bald()}).observe(R,{attributes:true,attributeFilter:['data-look']})}
/* Back with a swipe: the top sheet gives way as far as the finger has pulled, so it is clear what will close */
Programm.vom('zurueckzug',({weg})=>{
 const d=$$('dialog[open]').pop();if(!d||!bewegt()||d.matches('#anfang'))return;
 if(weg<0){d.style.transition='transform .18s ease-out';d.style.transform='';return}
 if(!d.dataset.zug){d.dataset.zug='1';d.addEventListener('close',()=>{delete d.dataset.zug;d.style.transition=d.style.transform=''},{once:true})}
 d.style.transition='none';d.style.transform=phone()?`translateY(${Math.round(weg*56)}px)`:`scale(${1-weg*.06})`});
/* Which views are used most. Older visits fade, so new habits show up. */
let war='';
hook('draw','kurzwege',()=>{if(S.v===war||!P.VIEW[S.v]?.name)return;war=S.v;const v={...S.syV};for(const k in v){v[k]=Math.round(v[k]*98)/100;if(v[k]<.1||!P.VIEW[k])delete v[k]}v[S.v]=(v[S.v]||0)+1;S.syV=v;keep()});
const FEST=new Set(['schlachtfeld','missionen','heute','ki','funktionen']);
const wege=()=>on('kurzwege')?Object.entries(S.syV||{}).filter(([k,n])=>n>=2.5&&!FEST.has(k)&&P.VIEW[k]&&(!P.VIEW[k].fn||on(P.VIEW[k].fn))).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k])=>({id:k,name:P.VIEW[k].name})):[];
const schalter=()=>{wenn('teilziel',{teilen:on('hineinteilen')&&!!opt('hineinteilen.menue'),auswahl:on('hineinteilen')&&!!opt('hineinteilen.auswahl')});wenn('kurz',{liste:wege()})};

/* ==================== The first timer asks once ==================== Android shows nothing without permission, and before the first timer nobody knows what it would be for. */
hook('saved','laufzeile',async ops=>{
 if(S.syFrag||!ops.some(([k])=>k==='o/lauf')||!lauf().id||Notification.permission==='granted'||document.hidden)return;
 S.syFrag=1;keep();await new Promise(f=>setTimeout(f,900));if($('dialog[open]')||!lauf().id)return;
 if(await P.ask({title:'Show the running timer in the status bar?',text:'It can then be stopped from there and from the lock screen, even while Kairos is closed. For that, Android asks you to allow notifications.',ok:'Allow'})){await Notification.requestPermission();delete zuletzt.lauf;stempel='';alles()}});

/* ==================== When ==================== */
const beiFn=()=>{rahmen();schalter();sperre();bald()};
hook('saved','',()=>bald());hook('draw','',()=>{if(offen.length)setTimeout(wende);rahmen();bald()});hook('fn','',beiFn);hook('tag','',()=>bald(50));
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(liest){liest=false;sende('stille')}if(echt()){alles();schalter()}}else if(t0===0)bald(50)});
/* The app may know better whether the lock is on, for example if the screen lock of the phone has been removed or the storage of the page was cleared */
hook('start','',async()=>{const l=await sende('lage');sperre.t=JSON.stringify([l?l.sperre:on('sperre'),sperrWerte()]);if(l&&l.sperre!==on('sperre'))P.setFn({sperre:l.sperre});rahmen();schalter();bald();wende()});
P.mod.system={kannSprechen,sprich,kannVorlesen:()=>kann('vorlesen')&&on('vorlesen'),vorlesen,liest:()=>liest,tagText,tafel,plaene,lauf,alles};
}
