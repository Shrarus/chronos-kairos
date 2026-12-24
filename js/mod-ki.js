'use strict';
/* KI: Gespräch über den Plan, Vorschläge mit Vorher und Nachher, Verbindung zum Anbieter.
   KI (ki.js) kennt die Anbieter, KiPlan (ki-plan.js) kennt den Plan, hier steht nur die Seite.
   Am Plan ändert sich nichts ohne einen Tipp auf „übernehmen“ an einem sichtbaren Vorschlag.
   Was die KI schreibt, ist fremder Text: Er kommt nur über P.h in die Seite, Links nur über P.link.
   Gerät  kairos2-ki-verlauf  die letzten Gespräche, nie im Plan und nie im Abgleich */
{
const{$,$$,h,set,fn,on,opt,act,chg,inp,sub,S,keep,it,later,toast,sheet,clamp,fN,fD,fDk,pl,p2,today,addD,diffD,montag,MON,AREA}=P;
const BER=Object.keys(AREA),bewegt=()=>document.documentElement.dataset.mv==='an'&&!matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ==================== Funktionen ==================== */
P.group('ki','KI','Mit einer KI am Plan arbeiten. Sie schlägt vor, du entscheidest.');
fn({id:'ki',gr:'ki',name:'Mit der KI am Plan arbeiten',text:'Fragen stellen, Ziele verbessern oder neu anlegen lassen. Jede Änderung siehst du vorher und übernimmst sie einzeln. Ist das aus, verschwindet die KI ganz aus dem Planer.',from:'Claude, ChatGPT',std:true,lean:true,view:'ki',opts:[
 {id:'preis',name:'Kosten nach jeder Antwort zeigen',type:'bool',std:true},
 {id:'enter',name:'Enter sendet am Computer',type:'bool',std:true,text:'Aus: Enter macht eine neue Zeile, gesendet wird mit Strg+Enter.'}]});
fn({id:'ki-hand',gr:'ki',name:'Ohne Schlüssel arbeiten',text:'Kopiert Auftrag und Plan als Text für dein Claude- oder ChatGPT-Abo und liest die Antwort wieder ein.',std:true,lean:true,needs:['ki']});
fn({id:'ki-fragen',gr:'ki',name:'KI an Einträgen und Linsen',text:'„KI fragen“ steht bei den Aktionen jedes Eintrags und in der Tafel jeder Linse. Das Gespräch beschränkt sich dann auf diese Einträge.',std:true,needs:['ki']});
fn({id:'ki-neben',gr:'ki',name:'Gespräch neben der Ansicht',text:'Auf breiten Bildschirmen öffnet sich das Gespräch als Spalte neben der Karte oder Liste, an der du gerade bist.',std:true,needs:['ki']});
fn({id:'ki-web',gr:'ki',name:'Im Web nachsehen lassen',text:'Die KI darf nach aktuellen Fristen, Preisen und Regeln suchen, wenn du es im Gespräch einschaltest. Gesucht wird mit neutralen Fragen ohne deine Angaben.',std:true,needs:['ki'],opts:[
 {id:'zeigen',name:'Suchfrage vorher zeigen',type:'bool',std:true,text:'Du kannst sie ändern oder ablehnen.'}]});
fn({id:'ki-merken',gr:'ki',name:'Gespräche auf diesem Gerät merken',text:'Die letzten Gespräche bleiben nach dem Schließen da. Sie liegen nur in diesem Browser, nicht im Plan und nicht im Abgleich.',std:true,needs:['ki'],local:true});

/* ==================== Kleine Helfer ==================== */
const kurz=(t,n)=>{t=String(t??'').replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-1).trimEnd()+'…':t};
const summe=t=>{let a=5381;for(let i=0;i<t.length;i++)a=(a*33^t.charCodeAt(i))>>>0;return a.toString(36)+t.length};
const geld=x=>x==null?'':x<=0?'kostenlos':x<.01?'unter 1\u00a0US-Cent':x<1?fN(x*100,x<.1?1:0)+'\u00a0US-Cent':fN(x,2)+'\u00a0$';
const grob=x=>x>=.01&&x<1?`etwa ${fN(Math.max(1,Math.round(x*100)),0)}\u00a0US-Cent`:x>=1?'etwa '+geld(x):geld(x);
/* Verbrauchter Teil eines Kontingents in ganzen Prozent, null wenn unbekannt oder inzwischen neu begonnen */
const anteil=f=>f&&f.bis>Date.now()?Math.round(f.anteil*100):null;
const token=n=>n<1000?fN(n,0):fN(n/1000,n<9950?1:0)+'\u00a0Tsd.';
const uhr=ms=>{const d=new Date(ms);return p2(d.getHours())+':'+p2(d.getMinutes())};
const wann=ms=>{const t=P.iso(new Date(ms));return t===today()?uhr(ms):fDk(t)};
const maus=()=>matchMedia('(hover:hover) and (pointer:fine)').matches;
const breit=()=>innerWidth>=1200;
const anbieter=a=>Object.hasOwn(KI.ANB,a)?KI.ANB[a]:null;
const modell=(s=KI.stand())=>anbieter(s.anb)?.modelle.find(m=>m.id===s.modell)||{id:s.modell,name:s.modell||'kein Modell gewählt',ein:null,aus:null};
const stufen=m=>Object.keys(KI.STUFEN).filter(k=>!m.stufen||!m.stufen.length||m.stufen.includes(k));
/* Mit Schlüssel geht es direkt, sonst über Kopieren und Einfügen. Wer mag, nimmt auch mit Schlüssel das Kopieren. */
const direkt=()=>KI.stand().bereit&&!(S.kiHand&&on('ki-hand'));
const perHand=()=>!direkt()&&on('ki-hand');
/* Ob eine Websuche geht, hängt am Anbieter und am Modell */
const webGeht=()=>on('ki-web')&&direkt()&&KI.stand().suche!==false;
async function kopiere(t){
 try{await navigator.clipboard.writeText(t);return true}catch(_){}
 const e=document.createElement('textarea');e.value=t;e.className='ki-weg';e.readOnly=true;($$('dialog[open]').pop()||document.body).append(e);e.select();
 let r=false;try{r=document.execCommand('copy')}catch(_){}e.remove();return r}

/* ==================== Text der KI ==================== */
/* Eine kleine, sichere Auswahl von Markdown. Alles andere bleibt wörtlich stehen. */
const INLINE=/`([^`\n]{1,300})`|\*\*([^*\n]{1,400})\*\*|\u0001([PMN]\d{1,6})\u0001|\[((?:[PMN]\d{1,6})(?:, ?[PMN]\d{1,6}){0,20})\]|\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]{1,600})\)|(https?:\/\/[^\s<>()"']{4,600})|\*([^*\s][^*\n]{0,300})\*/g;
/* Die KI nennt Einträge als „Titel [P12]“. Die Nummer kennt niemand, also wird aus Titel und Nummer ein Knopf mit dem Titel. */
const gemeint=n=>{const id=KiPlan.id(n);return!id?null:n[0]==='M'?P.rec('m/'+id):it(id)};
const PAAR=[['**„','“**'],['„**','**“'],['**','**'],['„','“'],['"','"'],['„','”'],['','']];
function binde(t){
 let r='',a=0;
 for(const m of t.matchAll(/\[([PMN]\d{1,6})\]/g)){
  const x=gemeint(m[1]),vor=t.slice(a,m.index),v=vor.trimEnd();if(!x?.t)continue;
  for(const[l,e]of PAAR){const w=l+x.t+e;if(!v.toLowerCase().endsWith(w.toLowerCase()))continue;r+=v.slice(0,v.length-w.length)+'\u0001'+m[1]+'\u0001';a=m.index+m[0].length;break}}
 return r+t.slice(a)}
const verweis=n=>{const x=gemeint(n);return!x?.t?'':n[0]==='M'?h`<b>${kurz(x.t,90)}</b>`:h`<button type="button" class="ki-ref" data-ed="${x.id}">${kurz(x.t,90)}</button>`};
/* Hinter dem Namen eines Links steht, wohin er führt. Sonst könnte ein fremder Text sein Ziel verstecken. */
const wirt=(u,t)=>{let o='';try{o=new URL(u).hostname.replace(/^www\./,'')}catch(_){}return!o||t.toLowerCase().startsWith(o)?'':h` <small class="mut">(${kurz(o,60)})</small>`};
const zeile=t=>stuecke(binde(t.replace(/\u0001/g,'')));
function stuecke(t){
 const r=[];let a=0;
 for(const m of t.matchAll(INLINE)){
  const vor=t.slice(a,m.index);a=m.index+m[0].length;
  if(m[4]!=null){const l=m[4].split(/, ?/).map(verweis).filter(Boolean);if(l.length)r.push(vor,'(',P.join(l,', '),')');else r.push(vor.trimEnd());continue}
  r.push(vor);
  if(m[1]!=null)r.push(h`<code>${m[1]}</code>`);
  else if(m[2]!=null)r.push(h`<b>${stuecke(m[2])}</b>`);
  else if(m[3]!=null)r.push(verweis(m[3]));
  else if(m[6]!=null)r.push(P.link(m[6],m[5]),wirt(m[6],m[5]))
  else if(m[7]!=null){const u=m[7].replace(/[.,;:!?]+$/,'');r.push(P.link(u,kurz(u.replace(/^https?:\/\/(www\.)?/,''),60)),m[7].slice(u.length))}
  else r.push(h`<em>${m[8]}</em>`)}
 r.push(t.slice(a));return r}
const zellen=z=>z.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
/* Zerlegt Text in Absätze, Listen, Tabellen und Code. Beim Mitschreiben wird nur neu gezeichnet, was sich geändert hat. */
function bloecke(text){
 const Z=String(text||'').slice(0,60000).replace(/\r/g,'').split('\n'),B=[];let i=0;
 const LI=/^(\s{0,8})(?:[-*•]|(\d{1,3})[.)])\s+(.*)$/,neu=(z,html)=>B.push({roh:z.join('\n'),html});
 while(i<Z.length){
  const z=Z[i];
  if(!z.trim()){i++;continue}
  if(/^\s*```/.test(z)){const l=[];let j=i+1;while(j<Z.length&&!/^\s*```/.test(Z[j]))l.push(Z[j++]);neu(Z.slice(i,j+1),()=>h`<pre tabindex="0"><code>${l.join('\n')}</code></pre>`);i=j+1;continue}
  if(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(z)){neu([z],()=>h`<hr>`);i++;continue}
  const k=z.match(/^\s{0,3}(#{1,6})\s+(.*)$/);
  if(k){neu([z],()=>h`<h4>${zeile(k[2])}</h4>`);i++;continue}
  if(z.includes('|')&&/^\s*\|?\s*:?-{2,}/.test(Z[i+1]||'')&&Z[i+1].includes('|')){
   const kopf=zellen(z),rechts=zellen(Z[i+1]).map(c=>c.endsWith(':')),l=[];let j=i+2;while(j<Z.length&&Z[j].includes('|')&&l.length<60)l.push(zellen(Z[j++]));
   const r=n=>rechts[n]?h` class="ki-re"`:'';
   neu(Z.slice(i,j),()=>h`<div class="scroll" tabindex="0"><table><thead><tr>${kopf.slice(0,8).map((c,n)=>h`<th${r(n)}>${zeile(c)}</th>`)}</tr></thead><tbody>${l.map(q=>h`<tr>${kopf.slice(0,8).map((_,n)=>h`<td${r(n)}>${zeile(q[n]||'')}</td>`)}</tr>`)}</tbody></table></div>`);i=j;continue}
  if(LI.test(z)){
   const l=[];let j=i;
   for(;j<Z.length;j++){const m=Z[j].match(LI);if(m)l.push({t:m[3],tief:m[1].length>1,nr:m[2]});else if(Z[j].trim()&&/^\s{2,}/.test(Z[j]))l[l.length-1].t+=' '+Z[j].trim();else if(!Z[j].trim()&&LI.test(Z[j+1]||''))continue;else break}
   const nr=l[0].nr,p=q=>h`<li${q.tief?h` class="ki-ein2"`:''}>${zeile(q.t)}</li>`;
   neu(Z.slice(i,j),()=>nr?h`<ol start="${nr}">${l.map(p)}</ol>`:h`<ul>${l.map(p)}</ul>`);i=j;continue}
  const l=[];let j=i;while(j<Z.length&&Z[j].trim()&&(j===i||!LI.test(Z[j])&&!/^\s*(```|#{1,6}\s)/.test(Z[j])))l.push(Z[j++].replace(/^>\s?/,''));
  neu(l,()=>h`<p>${l.map((q,n)=>[n?h`<br>`:'',zeile(q)])}</p>`);i=j}
 return B}
const textHtml=t=>bloecke(t).map(b=>h`<div class="ki-bl">${b.html()}</div>`);
function textIn(el,t){
 const B=bloecke(t);
 B.forEach((b,i)=>{let k=el.children[i];if(!k){k=document.createElement('div');k.className='ki-bl';el.append(k)}if(k.roh!==b.roh){k.roh=b.roh;set(k,b.html())}});
 while(el.children.length>B.length)el.lastChild.remove()}

/* ==================== Gespräche auf diesem Gerät ==================== */
/* g {id,t Titel,z zuletzt,v Verlauf für KI.frag,i Anzeige,ids Umfang,web,ph zuletzt gesendeter Plan}
   Anzeige: {a:'du'|'ki'|'tat'|'v'|'re'|'an'|'fe'|'nu'|'hand',…} */
const ORT='kairos2-ki-verlauf',MAX_G=12,MAX_Z=1.4e6,RUNDEN=8;
const neuesG=()=>({probe:!!Store.inProbe,id:P.uid('k'),t:'',z:Date.now(),v:[],i:[],ids:[],web:false,ph:''});
const lager=()=>Store.cred&&!Store.cred.keep?sessionStorage:localStorage,merkt=()=>on('ki-merken')&&!Store.inProbe;
const lade=()=>{try{const l=JSON.parse(lager().getItem(ORT)||'[]');return Array.isArray(l)?l.filter(g=>g&&typeof g.id==='string'&&Array.isArray(g.i)&&Array.isArray(g.v)&&Array.isArray(g.ids)):[]}catch(_){return[]}};
let G=null,liste=null;
const gespraeche=()=>liste||(liste=merkt()?lade().sort((a,b)=>b.z-a.z):[]);
/* Wird es zu viel, verlieren zuerst die ältesten Gespräche ihren Verlauf für die KI, danach fallen sie ganz weg */
function schreibe(l){
 l=l.sort((a,b)=>b.z-a.z).slice(0,MAX_G);liste=l;if(!merkt())return;
 const J=l.map(g=>JSON.stringify(g));let n=J.reduce((a,t)=>a+t.length,0);
 for(let i=l.length-1;i>0&&n>MAX_Z;i--){const k=JSON.stringify({...l[i],v:[],ph:''});n-=J[i].length-k.length;J[i]=k}
 while(J.length>1&&n>MAX_Z)n-=J.pop().length;
 for(;J.length;J.pop())try{lager().setItem(ORT,'['+J.join()+']');return}catch(_){}
 try{lager().removeItem(ORT)}catch(_){}}
/* Ein Gespräch über den eigenen Plan und eines über den Beispielplan kommen nie in dieselbe Liste */
function sichere(g){if(!g.i.length||!!g.probe!==!!Store.inProbe)return;g.z=Date.now();const l=merkt()?lade():gespraeche();schreibe([g,...l.filter(x=>x.id!==g.id)])}
/* Wurde die Seite mitten in einer Antwort geschlossen, steht im gemerkten Gespräch nur die Frage. Dann gibt es einen Knopf für den zweiten Versuch. */
const ergaenzt=g=>{const x=g.i.at(-1);if(x?.a==='du'||g.v.at(-1)?.rolle==='werkzeug'&&['tat','re'].includes(x?.a)&&x.t!=='Angehalten.')g.i.push({a:'fe',art:'',t:'Hier fehlt die Antwort. Vielleicht wurde die Seite geschlossen, bevor sie da war.'});return g};
/* Gespräche über den Beispielplan enden mit ihm */
const jetzt=()=>{if(G&&!L&&!!G.probe!==!!Store.inProbe){G=null;liste=null}if(!G){const l=gespraeche()[0];G=l&&S.kiG===l.id?ergaenzt(l):neuesG()}return G};
/* Dasselbe Gespräch kann in zwei Fenstern offen sein. Was im anderen dazukam, gilt auch hier, sonst überschriebe die nächste Frage es. */
addEventListener('storage',e=>{if(e.key!==ORT||L||!merkt())return;liste=null;const g=G&&gespraeche().find(x=>x.id===G.id);if(g&&g.z>G.z){G=g;if(sichtbar())alles()}if(S.v==='ki')later()});
function wechsle(g){G=ergaenzt(g);S.kiG=g.id;keep();E.value='';wachse();alles();umfangNeu();later()}
const neu=()=>{if(L){toast('Die Antwort läuft noch. Halte sie zuerst an.');return false}if(jetzt().i.length)wechsle(neuesG());return true};

/* ==================== Bühne ==================== */
/* Das Gespräch ist ein festes Stück Seite, das zwischen der eigenen Ansicht und der Spalte daneben wandert.
   So übersteht es jedes Neuzeichnen, auch mitten in einer Antwort. */
const W=document.createElement('section');W.className='ki-g';W.setAttribute('aria-label','Gespräch mit der KI');
set(W,h`<div class="ki-log"></div><div class="ki-lauf" hidden><p class="ki-st"><i aria-hidden="true"></i><span></span></p><div class="ki-tx"></div></div><div class="ki-luft"></div><p class="ki-laut" role="status"></p>
<form class="ki-ein" data-sub="ki.los"><div class="ki-mit"></div><div class="ki-feld"><textarea class="f" id="ki-t" rows="1" maxlength="20000" data-inp="ki.t" enterkeyhint="enter"></textarea><button class="b pri" type="submit">Senden</button><button class="b" type="button" data-act="ki.halt" hidden>Anhalten</button></div><p class="ki-hin"></p></form>`);
const LOG=$('.ki-log',W),LAUF=$('.ki-lauf',W),LUFT=$('.ki-luft',W),EIN=$('.ki-ein',W),E=$('#ki-t',W),MIT=$('.ki-mit',W);
const sage=t=>{$('.ki-laut',W).textContent=t};
const daneben=()=>W.parentElement?.id==='ki-neben-in';
const rolle=()=>daneben()?W.parentElement:document.scrollingElement;
let L=null,ungesehen=false;
const sichtbar=()=>W.isConnected;

/* ---------- Anzeige ---------- */
const kopfzeile=m=>h`<span class="ki-p" aria-hidden="true"></span>${m}`;
const zitat=x=>h`<a class="lnk" href="${x.url}" target="_blank" rel="noopener noreferrer">${kurz(x.titel||x.url,90)}</a>${wirt(x.url,x.titel||'')}`;
const quellen=l=>(l||[]).filter(q=>P.okUrl(q?.url)&&/^https?:/i.test(q.url)).slice(0,12);
const FEHL={
 schluessel:[['ki.verb','Schlüssel prüfen']],guthaben:[['ki.verb','Zur Verbindung'],['ki.noch','Noch einmal']],grenze:[['ki.verb','Grenze ändern']],modell:[['ki.verb','Modell wählen']],
 anfrage:[['ki.noch','Noch einmal'],['ki.neu','Neues Gespräch']],runden:[['ki.weiter','Weitermachen']],laenge:[['ki.weiter','Weiterschreiben']]};
const TEIL={
 du:x=>h`<h3 class="ki-frage${x.t.length>160?' lang':''}">${kopfzeile(x.t)}</h3>${x.dabei?h`<p class="ki-klein">${x.dabei}</p>`:''}`,
 ki:x=>h`<div class="ki-tx">${textHtml(x.t)}</div>${x.ab?h`<p class="ki-klein">Angehalten. Was bis dahin da war, bleibt stehen.</p>`:''}${quellen(x.q).length?h`<details class="ki-q"><summary>${pl(quellen(x.q).length,'Quelle','Quellen')}</summary><ul>${quellen(x.q).map(q=>h`<li>${zitat(q)}</li>`)}</ul></details>`:''}`,
 tat:x=>h`<p class="ki-tat">${x.t}</p>`,
 re:x=>h`<div class="ki-tat"><p>${x.nein?'Nicht gesucht':'Im Web gesucht'}: ${kurz(x.frage,240)}</p>${quellen(x.q).length?h`<details class="ki-q" open><summary>${pl(quellen(x.q).length,'gelesene Seite','gelesene Seiten')}</summary><ul>${quellen(x.q).map(q=>h`<li>${zitat(q)}</li>`)}</ul></details>`:''}</div>`,
 an:(x,n)=>h`<p class="ki-tat"><button type="button" class="b klein" data-act="ki.geh" data-n="${n}">${x.o.text||x.o.name||'Ansehen'}</button></p>`,
 fe:(x,n)=>h`<div class="ki-fe" role="alert"><p>${x.t}</p>${G.i.slice(n+1).every(y=>y.a==='nu')?h`<div class="row">${(x.art==='schluessel'&&KI.stand().anb==='abo'?[['ki.verb','Zur Verbindung'],['ki.noch','Noch einmal']]:FEHL[x.art]||[['ki.noch','Noch einmal']]).map(([a,t],i)=>h`<button type="button" class="b klein${i?'':' pri'}" data-act="${a}">${t}</button>`)}${x.art==='schluessel'&&on('ki-hand')?h`<button type="button" class="lnk" data-act="ki.hand" data-w="1">Ohne Schlüssel weiter</button>`:''}</div>`:''}</div>`,
 nu:x=>opt('ki.preis')?h`<p class="ki-klein ki-nu">${[x.m,x.ein&&token(x.ein)+' Token gelesen',x.aus&&token(x.aus)+' geschrieben',x.abo!==undefined&&!x.k?x.abo==null?'im Abo enthalten':`${x.abo}\u00a0% vom Fünf-Stunden-Kontingent verbraucht`:geld(x.k)].filter(Boolean).join(', ')}</p>`:h``,
 hand:(x,n)=>handHtml(x,n),
 v:(x,n)=>vorHtml(x,n)};
let ab=0;/* Ältere Teile langer Gespräche kommen erst auf Wunsch in die Seite */
const teil=(x,n)=>{const e=document.createElement('div');e.className='ki-i ki-'+x.a;e.dataset.n=n;set(e,Object.hasOwn(TEIL,x.a)?TEIL[x.a](x,n):h``);return e};
function alles(){
 const g=jetzt();ab=Math.max(0,g.i.length-40);while(ab&&g.i[ab].a!=='du')ab--;
 LOG.replaceChildren(...g.i.slice(ab).map((x,k)=>teil(x,ab+k)));
 if(!g.i.length)LOG.replaceChildren(leer());
 else if(ab){const k=document.createElement('p');set(k,h`<button type="button" class="b klein" data-act="ki.frueher">Frühere Fragen zeigen</button>`);LOG.prepend(k)}
 luftAn=false;LUFT.style.height='';nachher(LOG)}
act('ki.frueher',b=>{b.parentElement.remove();LOG.prepend(...G.i.slice(0,ab).map(teil));ab=0;nachher(LOG)});
function dazu(g,x){
 g.i.push(x);if(g!==G)return;
 const n=g.i.length-1,vor=LOG.querySelector('.ki-leer');if(vor)LOG.replaceChildren();
 /* Knöpfe am vorigen Fehler gelten nur, solange er das Letzte ist */
 if(x.a!=='nu')for(let k=n-1;k>=0&&k>n-3;k--)if(g.i[k].a==='fe')neuTeil(k);
 const e=teil(x,n);LOG.append(e);nachher(e);luft()}
function neuTeil(n){const e=wo(n);if(!e)return;const x=hol(n),f=P.fokus(e);set(e,TEIL[x.a||'v'](x,n));nachher(e);f();luft()}
function nachher(el){for(const c of $$('canvas[data-band]',el))bandNeu(c);for(const q of $$('input[data-teils]',el))q.indeterminate=q.dataset.teils==='1'}

/* Nach dem Senden steht die neue Frage oben, die Antwort wächst darunter. Es scrollt nichts von selbst weg, während du liest.
   Dafür sorgt Luft unter der Antwort, die in dem Maß schrumpft, in dem der Text wächst. */
let luftAn=false;
const platz=()=>{const neb=daneben(),oben=neb?0:getComputedStyle($('#oben')).position==='sticky'?$('#oben').offsetHeight:0;return{neb,oben,h:(neb?rolle().clientHeight:innerHeight)-oben-EIN.offsetHeight-40}};
function luft(){
 if(!luftAn||!sichtbar())return;const f=[...LOG.children].reverse().find(e=>e.classList.contains('ki-du'));
 LUFT.style.height=f?Math.max(0,Math.round(platz().h-(LUFT.offsetTop-f.offsetTop)))+'px':''}
function stelleHoch(){
 const f=LOG.lastElementChild;if(!f||!sichtbar())return;luftAn=true;luft();const{neb,oben}=platz(),R=rolle();
 const y=neb?f.offsetTop-6:f.getBoundingClientRect().top+scrollY-oben-10;
 (neb?R:window).scrollTo({top:y,behavior:bewegt()?'smooth':'auto'})}

/* ---------- Laufende Antwort ---------- */
const STAND={denkt:'Denkt nach',sucht:'Sucht im Web',schreibt:'Schreibt',werkzeug:'Liest im Plan nach'};
let bildNr=0,letzt=0;
const takt=()=>{if(!bildNr&&sichtbar())bildNr=requestAnimationFrame(malLauf)};
function malLauf(ms){
 bildNr=0;if(!L)return;if(ms-letzt<70){takt();return}letzt=ms;
 const s=Math.floor((Date.now()-L.seit)/1000);
 $('.ki-st span',LAUF).textContent=(L.info||STAND[L.stand]||STAND.denkt)+(s>4?', '+s+' s':'');
 if(L.text!==L.da){L.da=L.text;textIn($('.ki-tx',LAUF),halb(L.text));luft()}}
/* Eine angefangene Tabelle oder Nummer erscheint erst, wenn sie eine ist */
const halb=t=>{t=t.replace(/ ?\[[PMN]?\d{0,6}$/,'');const Z=t.split('\n');let n=0;while(n<Z.length&&/^\s*\|/.test(Z[Z.length-1-n]))n++;return n&&(n<3||!Z.at(-1).trim().endsWith('|'))?Z.slice(0,n<3?-n:-1).join('\n'):t};
setInterval(()=>{if(L)takt()},1000);
function laufZeigen(){
 const an=!!L&&L.g===G;LAUF.hidden=!an;$('.ki-tx',LAUF).replaceChildren();if(L)L.da='';
 const los=$('[type=submit]',EIN),halt=$('[data-act="ki.halt"]',EIN),a=document.activeElement;los.hidden=!!L;halt.hidden=!L;EIN.classList.toggle('laeuft',!!L);
 /* Der Fokus springt auf den Knopf, der den gedrückten ersetzt */
 if(L&&a===los)halt.focus({preventScroll:true});else if(!L&&a===halt)(maus()?E:los).focus({preventScroll:true});
 if(an)takt()}

/* ==================== Senden ==================== */
const entscheidungen=g=>{
 const l=[];for(const x of g.i)if(x.a==='v'&&!x.gem){const t=x.ue?x.ue.text||`Übernommen: ${x.ue.n} Änderungen.`:x.weg?KiPlan.ablehnung(x.V):x.zur?'Übernommen und danach wieder rückgängig gemacht.':'';if(t){l.push(`Vorschlag „${x.V.titel}“: ${t}`);x.gem=1}}
 return l};
/* Ohne den alten Verlauf (zu groß geworden) beginnt die KI mit den sichtbaren Texten neu */
const ausAnzeige=g=>g.i.filter(x=>x.a==='du'||x.a==='ki').slice(-12).map(x=>x.a==='du'?{rolle:'du',text:x.t}:{rolle:'ki',text:x.t,rufe:[]});
const werkzeuge=g=>g.web&&webGeht()?KiPlan.WERKZEUGE:KiPlan.WERKZEUGE.filter(w=>w.name!=='recherche');
/* Wie ausführlich der Plan mitgeht. Im Lauf eines Gesprächs wird es nur mehr, damit er nicht ständig neu gesendet wird. */
const UMF=['kurz','normal','alles'],stand=g=>{const ids=g.ids.filter(it);return KiPlan.bestand({ids,umfang:ids.length?drin(ids).size>30?'normal':'kurz':UMF[g.um??1]})};
function nachricht(g,text){
 const b=stand(g),ph=summe(b),t=[];
 if(ph!==g.ph||!g.v.length){t.push(`<plan>\n${g.probe?'Das ist der erfundene Beispielplan der App, nicht der Plan der Person.\n':''}${b}\n</plan>`);g.ph=ph}
 const e=entscheidungen(g);if(e.length)t.push(`<entscheidungen>\n${e.join('\n')}\n</entscheidungen>`);
 t.push(`<frage>\n${text}\n</frage>`);return{text:t.join('\n\n'),e}}
async function sende(text,o={}){
 text=String(text||'').trim();const g=jetzt();if(!text||L)return;
 if(!direkt()){if(on('ki-hand'))handLos(text,o.auftrag);else P.go('ki-verbindung');return}
 if(!g.t)g.t=kurz(o.name||text,70);if(!g.v.length&&g.i.length)g.v=ausAnzeige(g);
 if(!P.loaded)return;{const u=UMF.indexOf(o.auftrag?.umfang);g.um=g.v.length?Math.max(g.um??1,u):u<0?1:u}
 const m=nachricht(g,text);g.v.push({rolle:'du',text:m.text});
 dazu(g,{a:'du',t:text,dabei:[g.ids.length?'Umfang: '+umfangText(g):'',m.e.length?'Deine Entscheidung zum Vorschlag geht mit.':''].filter(Boolean).join('. ')});
 S.kiG=g.id;keep();E.value='';wachse();stelleHoch();sichere(g);await lauf(g)}
async function lauf(g){
 if(L)return;const ac=new AbortController(),K={ein:0,aus:0,k:0,m:modell().name},v0=KI.stand().verbrauch;let weiss=true;
 L={g,ab:ac,text:'',da:'',stand:'denkt',info:'',seit:Date.now()};laufZeigen();kopfNeu();sage('Die KI antwortet.');
 const onStand=(s,i)=>{i=typeof i==='string'?kurz(i,120):'';L.stand=s;L.info=s==='denkt'?i:s==='sucht'&&i?`Sucht im Web: ${i}`:'';takt()};
 try{
  for(let n=0;;n++){
   if(n>=RUNDEN){dazu(g,{a:'fe',art:'runden',t:`Nach ${RUNDEN} Runden angehalten, damit es nicht endlos weitergeht.`});break}
   L.text=L.info='';L.stand='denkt';
   const r=await KI.frag({system:KiPlan.system('gespraech'),verlauf:g.v,werkzeuge:werkzeuge(g),suche:0,signal:ac.signal,onText:t=>{L.text=t;takt()},onStand});
   g.v.push(r.eintrag);K.ein+=r.nutzung?.ein||0;K.aus+=r.nutzung?.aus||0;if(r.nutzung?.kosten==null)weiss=false;else K.k+=r.nutzung.kosten;
   L.text='';$('.ki-tx',LAUF).replaceChildren();L.da='';
   if(r.text?.trim())dazu(g,{a:'ki',t:r.text,q:quellen(r.quellen)});
   if(r.ende==='abgelehnt'){dazu(g,{a:'fe',art:'anfrage',t:r.grund||'Die KI hat diese Anfrage abgelehnt. Formuliere sie anders.'});break}
   if(!r.rufe?.length){if(r.ende==='laenge')dazu(g,{a:'fe',art:'laenge',t:'Die Antwort war zu lang und bricht hier ab.'});else if(!r.text?.trim())dazu(g,{a:'fe',art:'anfrage',t:'Es kam eine leere Antwort. Versuche es noch einmal oder wähle ein anderes Modell.'});break}
   if(!await werkzeug(g,r.rufe,ac.signal,onStand))break;
   sichere(g)}
 }catch(e){fehler(g,e,ac.signal.aborted)}
 /* Die Websuche läuft als eigene Anfrage. Darum zählt, was seit Beginn auf dem Konto dazugekommen ist. */
 const v1=KI.stand().verbrauch;if(K.ein||K.aus)dazu(g,{a:'nu',m:K.m,ein:K.ein,aus:K.aus,k:weiss&&v1.offen===v0.offen?Math.max(K.k,v1.kosten-v0.kosten):null,...(KI.stand().anb==='abo'?{abo:anteil(KI.stand().abo?.kontingent?.fuenf)}:{})});
 L=null;laufZeigen();kopfNeu();sichere(g);melde(g);later()}
/* Führt die Aufrufe aus. Antwort: Muss die KI damit weiterarbeiten? Liegt ein Vorschlag da, bist du dran. */
async function werkzeug(g,rufe,signal,onStand){
 const A=[],e0={rolle:'werkzeug',antworten:A};let weiter=false;g.v.push(e0);
 for(const ruf of rufe){
  const e=await KiPlan.fuehre(ruf,{signal,onStand,frage});
  A.push({id:ruf.id,name:ruf.name,text:String(e.text||''),fehler:!!e.fehler});
  if(e.vorschlag){dazu(g,{a:'v',V:e.vorschlag,w:KiPlan.wahl(e.vorschlag)});if(e.fehler)weiter=true}
  else if(e.recherche){dazu(g,{a:'re',frage:e.recherche.frage,q:quellen(e.recherche.quellen),nein:!e.recherche.text});weiter=true}
  else if(e.ansicht)dazu(g,{a:'an',o:e.ansicht});
  else{if(!e.fehler)dazu(g,{a:'tat',t:e.zeile||'Im Plan nachgelesen'});else if(ruf.name==='plan_aendern')dazu(g,{a:'tat',t:'Vorschlag geprüft, die KI bessert nach'});else if(ruf.name==='recherche')dazu(g,{a:'tat',t:`Nicht gesucht. ${kurz(e.text,200)}`});weiter=true}}
 return weiter}
async function frage(t){
 if(!opt('ki-web.zeigen'))return true;
 const w=await P.form({title:'Das sucht die KI im Web',text:'Nur diese Frage geht an die Websuche, sonst nichts. Du kannst sie ändern.',fields:[{id:'f',name:'Suchfrage',type:'area',max:400,pflicht:true}],values:{f:t},ok:'Suchen'});
 return w?w.f:false}
/* Jeder Aufruf braucht im Verlauf eine Antwort, auch wenn mittendrin Schluss war */
function fehler(g,e,gestoppt){
 const l=g.v[g.v.length-1],halb=L.text.trim();
 if(l?.rolle==='werkzeug'){const r=g.v[g.v.length-2]?.rufe||[];for(const q of r)if(!l.antworten.some(a=>a.id===q.id))l.antworten.push({id:q.id,name:q.name,text:'Abgebrochen.',fehler:true})}
 if(halb){dazu(g,{a:'ki',t:halb,ab:gestoppt});g.v.push({rolle:'ki',text:halb+'\n(hier abgebrochen)',rufe:[]})}
 if(gestoppt||e?.art==='abbruch'){if(!halb)dazu(g,{a:'tat',t:'Angehalten.'});return}
 if(!e?.art)console.error('KI:',e);
 dazu(g,{a:'fe',art:e?.art||'',t:e?.art&&e.message?e.message:'Die Antwort ließ sich nicht verarbeiten. Dein Plan ist davon nicht betroffen.'})}
function melde(g){
 const x=[...g.i].reverse().find(x=>['v','ki','fe'].includes(x.a));
 sage(!x?'':x.a==='v'?`Vorschlag „${x.V.titel}“ mit ${pl(x.V.zeilen.length,'Änderung','Änderungen')}. Du entscheidest.`:x.a==='fe'?'':'Antwort fertig. '+kurz(x.t.replace(/[*#`|]/g,''),300));
 if(!sichtbar()){ungesehen=true;toast(x?.a==='fe'?'Die KI konnte nicht antworten':x?.a==='v'?'Die KI hat einen Vorschlag für dich':'Die KI hat geantwortet')}}
P.hook('zahl:ki','ki',()=>ungesehen?1:0);
const letzteFrage=()=>[...jetzt().i].reverse().find(x=>x.a==='du');
act('ki.halt',()=>L?.ab.abort());
act('ki.noch',()=>{
 const g=jetzt();if(L)return;if(g.i.at(-1)?.a==='nu')g.i.pop();if(g.i.at(-1)?.a==='fe')g.i.pop();
 /* Eine halbe oder abgelehnte Antwort macht dem neuen Versuch Platz, sonst stünde sie im Verlauf vor der Frage */
 const v=g.v.at(-1);if(v?.rolle==='ki'&&!v.rufe?.length){g.v.pop();if(g.i.at(-1)?.a==='ki')g.i.pop()}
 if(!direkt()&&letzteFrage()){const t=letzteFrage().t;alles();handLos(t);return}
 alles();lauf(g)});
act('ki.weiter',()=>sende('Mach bitte weiter.'));
act('ki.verb',()=>P.go('ki-verbindung'));act('ki.neu',()=>{if(neu())E.focus()});
act('ki.geh',b=>{const o=jetzt().i[+b.dataset.n]?.o;if(o)KiPlan.geh(o)});

/* ==================== Eingabe ==================== */
const wachse=()=>{E.style.height='auto';E.style.height=Math.min(E.scrollHeight+2,Math.round(innerHeight*.38))+'px'};
sub('ki.los',()=>sende(E.value));
inp('ki.t',()=>{wachse();if(!E.value||E.value.length===1)knopfNeu()});
E.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.isComposing)return;const strg=e.ctrlKey||e.metaKey;
 if(!strg&&(e.shiftKey||e.altKey||!maus()||!opt('ki.enter')))return;
 e.preventDefault();if(!L)sende(E.value)});
/* Am Handy klappt der Umfang beim Schreiben auf. Er klappt erst zu, wenn der Finger wieder oben ist,
   sonst rutscht der Knopf „übernehmen“ mitten im Tippen weg. */
let druck=false;addEventListener('pointerdown',()=>{druck=true},true);for(const t of['pointerup','pointercancel'])addEventListener(t,()=>{druck=false},true);
EIN.addEventListener('focusin',()=>EIN.classList.add('offen'));
EIN.addEventListener('focusout',()=>{const zu=()=>{if(EIN.contains(document.activeElement))return;if(druck)setTimeout(zu,120);else EIN.classList.remove('offen')};setTimeout(zu,350)});
function knopfNeu(){
 const d=direkt(),k=$('[type=submit]',EIN);k.textContent=d?'Senden':on('ki-hand')?(W.clientWidth<460?'Kopieren':'Text kopieren'):'Verbinden';
 const eng=W.clientWidth<460;E.placeholder=jetzt().i.length?(d?eng?'Weiterfragen':'Weiterfragen oder eine Änderung wünschen':'Nächste Frage'):eng?'Deine Frage':'Frag etwas oder beschreibe, was sich ändern soll';E.setAttribute('aria-label','Deine Frage oder dein Auftrag');
 $('.ki-hin',EIN).textContent=!maus()?'':opt('ki.enter')?`Enter ${d?'sendet':'kopiert'}, Umschalt+Enter macht eine neue Zeile.`:`Strg+Enter ${d?'sendet':'kopiert'}, Enter macht eine neue Zeile.`}

/* ---------- Umfang: Was die KI zu sehen bekommt ---------- */
const drin=ids=>ids.length?new Set(ids.map(it).filter(Boolean).flatMap(x=>[x.id,...P.desc(x).map(y=>y.id)])):null;
const umfangText=g=>{const l=g.ids.map(it).filter(Boolean);return l.length?l.slice(0,3).map(x=>`„${kurz(x.t,40)}“`).join(', ')+(l.length>3?` und ${l.length-3} weitere`:''):'ganzer Plan'};
let mass={k:'',n:0};
/* Zeichen der nächsten Anfrage. Der Plan zählt nur, wenn er sich seit der letzten geändert hat. */
function groesse(){
 const g=jetzt(),k=[P.rev,today(),g.id,g.v.length,g.um,g.ids.join(),S.awN,S.awT].join('|');
 if(mass.k!==k){
  const b=stand(g),kopf=KiPlan.system('gespraech').length+JSON.stringify(KiPlan.WERKZEUGE).length,alt=P.sum(g.v,x=>x.text?.length||JSON.stringify(x.antworten||x.rufe||'').length);
  mass={k,n:kopf+alt+(alt&&summe(b)===g.ph?0:b.length)}}
 return mass.n}
/* Auch das Nachdenken wird bezahlt. Geschätzt für eine Antwort mit Vorschlag, je Gründlichkeit.
   m: anderes Modell als das gewählte, für die Preise in der Auswahl */
const AUS={low:1500,medium:3e3,high:6e3,xhigh:1e4,max:16e3};
function schaetzung(m){
 const s=KI.schaetze({zeichen:groesse(),aus:AUS[KI.stand().stufe]||AUS.medium});
 return{n:s.ein,k:!m||m.id===KI.stand().modell?s.kosten:s.ein/1e6*m.ein+s.aus/1e6*m.aus}}
let mitNr=0;
function umfangNeu(){
 clearTimeout(mitNr);knopfNeu();const g=jetzt(),l=g.ids.map(it).filter(Boolean),web=webGeht();
 set(MIT,h`<div class="ki-um" role="group" aria-label="Darum geht es">${l.length?h`${l.slice(0,3).map(x=>h`<span class="chip" style="${P.col(x)}">${kurz(x.t,34)}<button type="button" data-act="ki.umweg" data-id="${x.id}" aria-label="${x.t} aus dem Umfang nehmen"></button></span>`)}${l.length>3?h`<span class="mut">und ${l.length-3} weitere</span>`:''}<button type="button" class="b klein" data-act="ki.um">Ändern</button>`:h`<button type="button" class="b klein" data-act="ki.um">${g.probe?'Beispielplan':'Ganzer Plan'}</button>`}
 ${web?h`<button type="button" class="b klein" data-act="ki.web" aria-pressed="${!!g.web}" data-tip="Die KI darf mit neutralen Fragen im Web suchen.\nDein Plan geht dabei nicht mit.">Websuche ${g.web?'an':'aus'}</button>`:''}</div><button type="button" class="ki-gr" data-act="ki.sehen"></button>`);
 mitNr=setTimeout(()=>{const e=$('.ki-gr',MIT);if(!e||!P.loaded)return;const s=schaetzung();const eng=W.clientWidth<460,n=`${token(s.n)} Token`,k=s.k?grob(s.k):'';e.textContent=!direkt()?'Ansehen, was mitgeht':eng?k||n:[n,k].filter(Boolean).join(', ')},60)}
act('ki.umweg',b=>{const g=jetzt();g.ids=g.ids.filter(i=>i!==b.dataset.id);umfangNeu();rand()});
act('ki.web',()=>{const g=jetzt();g.web=!g.web;umfangNeu()});
act('ki.um',async()=>{const g=jetzt(),r=await P.pick({title:'Worum soll es gehen?',multi:true,sel:g.ids});if(!r)return;
 /* Was in einem gewählten Ziel steckt, muss nicht noch einmal dabei sein */
 g.ids=r.filter(i=>it(i)&&!P.anc(it(i)).some(a=>r.includes(a.id))).slice(0,60);umfangNeu();rand();if(!g.i.length)alles()});
act('ki.sehen',()=>{const g=jetzt(),b=stand(g);sheet({title:'Das geht mit',wide:true,html:h`<p class="mb">Dazu kommen deine Frage, der bisherige Verlauf dieses Gesprächs und eine feste Anleitung, wie der Planer funktioniert. Gesendet wird erst, wenn du auf „${direkt()?'Senden':'Text kopieren'}“ tippst.</p><div class="row mb"><label class="chk"><input type="checkbox" data-chg="ki.not"${S.awN!==false?h` checked`:''}>Notizen mitschicken</label><label class="chk"><input type="checkbox" data-chg="ki.tag"${S.awT?h` checked`:''}>Tagebuch und Rückblicke mitschicken</label></div><pre class="ki-pre" tabindex="0">${b}</pre>`})});
const wieder=e=>{keep();const p=$('.ki-pre',e.closest('dialog'));if(p)p.textContent=stand(jetzt());umfangNeu()};
chg('ki.not',e=>{S.awN=e.checked;wieder(e)});chg('ki.tag',e=>{S.awT=e.checked;wieder(e)});

/* ==================== Leerer Anfang ==================== */
/* Ein neues Ziel steht weit oben. Ohne Plan ist es das Erste, was geht. */
const auftraege=()=>{const l=KiPlan.auftraege.filter(a=>(!a.wann||a.wann())&&!(a.suche&&direkt()&&!webGeht())),i=l.findIndex(a=>a.id==='neu');if(i>1)l.splice(1,0,...l.splice(i,1));return l};
const knopfA=a=>h`<button type="button" data-act="ki.auf" data-w="${a.id}"><b>${a.name}</b><span>${a.text}</span></button>`;
function leer(){
 const e=document.createElement('div');e.className='ki-leer';const l=auftraege(),erst=l[0],d=direkt(),s=KI.stand();
 set(e,h`${d?'':h`<div class="ki-wege"><h3>${s.bereit?'Du arbeitest gerade mit Kopieren':KI.ANB.abo?'Noch ist keine KI verbunden. Es gibt drei Wege':'Noch ist keine KI verbunden. Es gibt zwei Wege'}</h3>
 ${KI.ANB.abo&&!s.bereit?h`<div class="ki-weg1"><h4>Mit deinem Claude-Abo über Claude Code</h4><p>Der Planer benutzt Claude Code auf diesem Rechner. Die Fragen zählen zu deinem Abo, und die KI kann im Plan nachlesen.</p><button type="button" class="b klein pri" data-act="ki.verb">Claude Code verbinden</button></div>`:''}
 ${on('ki-hand')?h`<div class="ki-weg1"><h4>${KI.ANB.abo?'Von Hand, mit jedem Abo':'Mit deinem Claude- oder ChatGPT-Abo'}</h4><p>Wähle unten einen Auftrag, füge den kopierten Text dort ein und hole die Antwort zurück. Das kostet nichts extra.</p></div>`:''}
 <div class="ki-weg1"><h4>${s.bereit?'Direkt senden':'Direkt hier, mit eigenem Schlüssel'}</h4><p>${s.bereit?s.anb==='abo'?'Claude Code ist verbunden.':'Dein Schlüssel ist hinterlegt.':'Schneller, und die KI kann im Plan nachlesen. Der Anbieter rechnet nach Verbrauch ab, meist einige Cent je Frage.'}</p>${s.bereit?h`<button type="button" class="b klein" data-act="ki.hand" data-w="0">Wieder direkt senden</button>`:h`<button type="button" class="b klein" data-act="ki.verb">KI verbinden</button>`}</div></div>`}
 ${erst?h`<button type="button" class="ki-erst" data-act="ki.auf" data-w="${erst.id}"><canvas data-siegel aria-hidden="true"></canvas><span><b>${erst.name}</b><span>${erst.text}</span></span></button>`:''}
 ${l.length>1?h`<div class="ki-auf">${l.slice(1,7).map(knopfA)}</div>`:''}${l.length>7?h`<details class="ki-me"><summary>${pl(l.length-7,'weiterer Auftrag','weitere Aufträge')}</summary><div class="ki-auf">${l.slice(7).map(knopfA)}</div></details>`:''}`);
 return e}
act('ki.hand',b=>{S.kiHand=b.dataset.w==='1';keep();if(!jetzt().i.length)alles();umfangNeu();kopfNeu();if(S.kiHand&&letzteFrage()&&jetzt().i.at(-1)?.a==='fe')$('[data-act="ki.noch"]')?.click()});
act('ki.auf',b=>starte(b.dataset.w));
async function starte(id){
 const a=KiPlan.auftraege.find(a=>a.id===id);if(!a||L)return;let v=a;
 if(a.suche&&direkt()&&!webGeht()){toast(on('ki-web')?'Das gewählte Modell kann nicht im Web suchen. Wähle unter „Verbindung“ ein anderes.':'Die Websuche ist in den Optionen ausgeschaltet.');return}
 if(a.varianten?.length){const w=await waehleVariante(a);if(!w)return;v={...a,...w,name:a.name+': '+w.name}}
 if(a.offen){E.value=a.offen;wachse();E.focus();E.setSelectionRange(E.value.length,E.value.length);return}
 if(a.ids?.length&&!jetzt().ids.length)jetzt().ids=a.ids.filter(it);if(a.suche&&webGeht())jetzt().web=true;umfangNeu();
 sende(v.prompt,{name:v.name,auftrag:v})}
const waehleVariante=a=>new Promise(gut=>{let r=null;const b=sheet({title:a.name,onClose:()=>gut(r),html:h`<div class="ki-auf ein">${a.varianten.map(v=>h`<button type="button" data-act="ki.var" data-w="${v.id}"><b>${v.name}</b><span>${v.text}</span></button>`)}</div>`});b.el.nimm=i=>{r=a.varianten.find(v=>v.id===i);b.close()}});
act('ki.var',b=>b.closest('dialog').nimm(b.dataset.w));

/* ==================== Ohne Schlüssel: kopieren und einfügen ==================== */
const ZIEL=[['Claude','https://claude.ai/new'],['ChatGPT','https://chatgpt.com/'],['Gemini','https://gemini.google.com/app']];
function handText(x){const g=jetzt(),e=x.e?.length?`\n\nWas ich von deinem letzten Vorschlag übernommen habe:\n${x.e.join('\n')}`:'';return KiPlan.handText(x.auftrag?{...x.auftrag,ids:g.ids}:{prompt:x.t+e,ids:g.ids})}
async function handLos(text,auftrag){
 const g=jetzt();if(!g.t)g.t=kurz(auftrag?.name||text,70);const e=entscheidungen(g);
 dazu(g,{a:'du',t:text,dabei:[g.ids.length?'Umfang: '+umfangText(g):'',e.length?'Deine Entscheidung zum Vorschlag geht mit.':''].filter(Boolean).join('. ')});
 const x={a:'hand',t:text,e,auftrag:auftrag&&!e.length?{id:auftrag.id,name:auftrag.name,prompt:auftrag.prompt,umfang:auftrag.umfang}:null,kop:false,fertig:false};
 const ok=await kopiere(handText(x));x.kop=ok;dazu(g,x);S.kiG=g.id;keep();E.value='';wachse();
 luftAn=false;LUFT.style.height='';LOG.lastElementChild?.previousElementSibling?.scrollIntoView({block:'start',behavior:bewegt()?'smooth':'auto'});sichere(g);later();sage(ok?'Text kopiert. Füge ihn jetzt bei deiner KI ein.':'')}
function handHtml(x,n){
 if(x.fertig)return h`<p class="ki-tat">Antwort eingelesen</p>`;
 return h`<ol class="ki-hd"><li class="${x.kop?'da':''}"><b>${x.kop?'Text ist kopiert':'Text kopieren'}</b><p>Auftrag, Plan und Anleitung in einem Stück.</p><button type="button" class="b klein${x.kop?'':' pri'}" data-act="ki.kop" data-n="${n}">${x.kop?'Noch einmal kopieren':'Text kopieren'}</button></li>
 <li><b>Bei deiner KI einfügen</b><p>Öffne ein neues Gespräch, füge den Text ein und sende ihn ab. Schalte dort gründliches Nachdenken ein, wenn es das gibt.</p><div class="row">${ZIEL.map(([t,u])=>h`<a class="b klein" href="${u}" target="_blank" rel="noopener noreferrer">${t} öffnen</a>`)}</div></li>
 <li><label for="ki-h${n}"><b>Ganze Antwort hier einfügen</b></label><textarea class="f" id="ki-h${n}" rows="3" data-inp="ki.ein" data-n="${n}" placeholder="Antwort einfügen"></textarea><p class="bad" role="alert" data-fehler></p><button type="button" class="b klein pri" data-act="ki.lies" data-n="${n}">Einlesen</button></li></ol>`}
act('ki.kop',async b=>{const n=+b.dataset.n,x=jetzt().i[n],t=handText(x);
 if(await kopiere(t)){x.kop=true;toast('Text kopiert');const f=$(`#ki-h${n}`,LOG),w=f?.value;neuTeil(n);const f2=$(`#ki-h${n}`,LOG);if(f2&&w)f2.value=w}
 else sheet({title:'Text kopieren',wide:true,html:h`<p class="mb">Der Browser erlaubt das Kopieren hier nicht. Markiere den Text und kopiere ihn selbst.</p><textarea class="f ki-pre" readonly>${t}</textarea>`})});
function lies(n,still){
 const g=jetzt(),x=g.i[n],f=$(`#ki-h${n}`,LOG),z=f&&$('[data-fehler]',f.parentElement);if(!x||!f||x.fertig)return;let r;
 try{r=KiPlan.ausText(f.value)}catch(e){if(!still)z.textContent=e.message;return}
 x.fertig=true;neuTeil(n);if(r.text?.trim())dazu(g,{a:'ki',t:r.text});
 for(const V of r.vorschlaege||[])dazu(g,{a:'v',V,w:KiPlan.wahl(V)});
 if(!r.vorschlaege?.length)dazu(g,{a:'tat',t:'In dieser Antwort stand kein Vorschlag, der sich übernehmen lässt.'});
 sichere(g);melde(g);later()}
act('ki.lies',b=>lies(+b.dataset.n));
/* Wer die ganze Antwort einfügt, muss nicht noch einmal tippen */
document.addEventListener('paste',e=>{const f=e.target;if(f.dataset?.inp==='ki.ein'&&!f.value)setTimeout(()=>f.value.length>200&&lies(+f.dataset.n,true),0)});
inp('ki.ein',e=>{$('[data-fehler]',e.parentElement).textContent=''});

/* ==================== Vorschlag ==================== */
const offenV=x=>!x.ue&&!x.weg;
/* Eine Karte steht im Gespräch (n ist ihre Stelle dort) oder in einer anderen Ansicht (n ist f1, f2 …).
   Fremde Karten gehören der Ansicht, die sie zeigt. Sie hebt x auf und erfährt über nach(x,was) von jeder Änderung. */
const FREMD=new Map(),NR=new WeakMap();let fNr=0;
const fremd=n=>FREMD.get(String(n)),hol=n=>fremd(n)?.x||jetzt().i[+n];
const wo=n=>fremd(n)?$(`.kv-wirt[data-n="${n}"]`):LOG.querySelector(`.ki-i[data-n="${+n}"]`);
const merke=(n,was)=>{const f=fremd(n);f?f.nach?.(f.x,was):sichere(jetzt())};
function karte(x,{nach}={}){
 if(!x?.V?.zeilen)return'';let n=NR.get(x);if(!n)NR.set(x,n='f'+(++fNr));if(!Array.isArray(x.w))x.w=KiPlan.wahl(x.V);
 FREMD.delete(n);FREMD.set(n,{x,nach});if(FREMD.size>60)FREMD.delete(FREMD.keys().next().value);
 return h`<div class="kv-wirt" data-n="${n}">${vorHtml(x,n)}</div>`}
/* Zeilen je Ziel, in der Reihenfolge der KI. Neue Ziele stehen für sich. */
function gruppen(V){
 const m=new Map(),z0=z=>{const id=z.ziel;if(id===''||id==null)return'';return String(id)};
 for(const z of V.zeilen){const k=z0(z)||(z.art==='neu'&&z.ebene===0?String(z.i):'');if(!m.has(k))m.set(k,[]);m.get(k).push(z)}
 return[...m].map(([k,l])=>{const x=it(k),n=!x&&V.zeilen.find(z=>String(z.i)===k&&z.art==='neu');return{k,l,x,t:x?x.t:n?n.titel:'Ohne Ziel',neu:!!n,b:x?P.area(x):n?.bereich||''}})}
const wertHtml=z=>(z.felder?.length?z.felder:[{feld:z.feld,vorher:z.vorher,nachher:z.nachher}]).map(f=>h`<span class="kv-w"><span class="kv-f">${f.feld}</span>${f.vorher?h`<del><span class="ki-laut">bisher </span>${f.vorher}</del>${f.nachher||z.gueltig?h`<i aria-hidden="true"></i>`:''}`:''}${f.nachher||z.gueltig?h`<ins>${f.vorher?h`<span class="ki-laut">neu </span>`:''}${f.nachher||'leer'}</ins>`:''}</span>`);
function zeileHtml(x,z,n,vor){
 const an=x.w.includes(z.i),aus=x.ue?.aus?.find(a=>a.i===z.i),gleich=vor&&z.art!=='neu'&&vor.art!=='neu'&&z.ids[0]&&vor.ids[0]===z.ids[0],ab=z.haengt?.length&&x.V.zeilen.filter(q=>z.haengt.includes(q.i));
 const id=`kv-${n}-${z.i}`,offen=offenV(x);
 return h`<li class="kv-z${z.gueltig?'':' nein'}${an?' an':''}${gleich?' gleich':''}" style="${z.bereich?P.col(z.bereich):''}">${offen?h`<input type="checkbox" class="kl" id="${id}" data-chg="kv.w" data-n="${n}" data-i="${z.i}"${an?h` checked`:''}${z.gueltig&&P.rw?'':h` disabled`}>`:h`<span class="kv-st">${x.ue&&an&&!aus?h`<span class="kv-ja" role="img" aria-label="übernommen"></span>`:''}</span>`}
 <label class="kv-t"${offen?h` for="${id}"`:''}><b>${z.titel}</b>${z.art==='neu'?h`<small>${['Neues Ziel','Neue Etappe','Neuer Schritt'][z.ebene]||'Neu'}${z.ort?', in '+z.ort:''}</small>`:z.ort?h`<small>${z.ort}</small>`:''}</label><div class="kv-a">${wertHtml(z)}</div>
 ${z.warum||!z.gueltig||z.warnung||ab||aus?h`<div class="kv-y">${z.warum?h`<p>${z.warum}</p>`:''}${ab?h`<p class="mut">Braucht auch: ${ab.map(q=>`„${kurz(q.titel,50)}“`).join(', ')}.</p>`:''}${z.gueltig||aus?'':h`<p class="kv-no"><b>Geht nicht:</b> ${z.fehler||'Diese Änderung passt nicht zum Plan.'}</p>`}${z.gueltig&&z.warnung?h`<p class="kv-no"><b>Achtung:</b> ${z.warnung}</p>`:''}${aus?h`<p class="kv-no"><b>Ausgelassen:</b> ${aus.grund}</p>`:''}</div>`:''}</li>`}
const knopfT=n=>n===1?'1 Änderung übernehmen':`${n} Änderungen übernehmen`;
/* Rückgängig geht nur, solange dieser Schritt noch im Stapel liegt */
const stapel=new WeakMap(),kannZurueck=x=>stapel.has(x)&&P.undo.at(-1)===stapel.get(x);
/* Ein offener Vorschlag kann veralten, während die Person anderswo weiterarbeitet. Was nicht mehr geht, verliert seinen Haken und nennt den Grund.
   Wird die Änderung am Plan zurückgenommen, kommt beides wieder. alt: 1 veraltet, 2 war dabei gewählt */
const GEPRUEFT=new WeakMap();
function frisch(x){
 if(!offenV(x)||GEPRUEFT.get(x)===P.rev+today())return;GEPRUEFT.set(x,P.rev+today());
 try{for(const z of x.V.zeilen)if(z.alt){z.gueltig=true;z.fehler='';if(z.alt===2&&!x.w.includes(z.i))x.w.push(z.i);delete z.alt}
  const m=KiPlan.hinfaellig(x.V);for(const z of x.V.zeilen)if(m.has(z.i)){z.gueltig=false;z.fehler=m.get(z.i);z.alt=x.w.includes(z.i)?2:1}
  x.w=x.w.filter(i=>!m.has(i)).sort((a,b)=>a-b)}catch(e){console.error('Vorschlag prüfen:',e)}}
function vorHtml(x,n){
 frisch(x);const V=x.V,offen=offenV(x),g=gruppen(V),viele=V.zeilen.length>12,gut=V.zeilen.filter(z=>z.gueltig).length;
 const kopf=h`<div class="kv-ko"><h4>${V.titel}</h4>${V.grund&&!x.ue?h`<p>${V.grund}</p>`:''}</div>`;
 const listeH=h`${g.map((q,i)=>{const w=q.l.filter(z=>x.w.includes(z.i)).length,k=q.l.filter(z=>z.gueltig).length,eins=g.length===1&&!viele;
  const zl=h`<ul>${q.l.map((z,j)=>zeileHtml(x,z,n,q.l[j-1]))}</ul>`,name=h`<span class="pt" aria-hidden="true"></span><b>${q.t}</b>${q.neu?h`<span class="mk">neues Ziel</span>`:''}`;
  return h`<section class="kv-g" style="${q.b?P.col(q.b):''}">${eins?h`<div class="kv-gk">${name}</div>${zl}`:h`<div class="kv-gk">${offen?h`<input type="checkbox" class="kl" data-chg="kv.g" data-n="${n}" data-g="${i}" data-teils="${w>0&&w<k?1:0}" aria-label="Alle Änderungen an ${q.t}"${w&&w===k?h` checked`:''}${k&&P.rw?'':h` disabled`}>`:''}<details${x.auf?.includes(i)||!viele||(!x.auf&&i===0)?h` open`:''} data-kv="${n}|${i}"><summary>${name}<small data-gz="${i}">${w} von ${q.l.length}</small></summary>${zl}</details></div>`}</section>`})}`;
 if(x.ue)return h`<article class="kv fertig">${kopf}<p class="kv-ok">${x.ue.n===1?'1 Änderung':x.ue.n+' Änderungen'} übernommen${x.ue.aus?.length?`, ${x.ue.aus.length} ausgelassen`:''}, ${wann(x.ue.z)}</p>
  <div class="row">${kannZurueck(x)?h`<button type="button" class="b klein" data-act="kv.zur" data-n="${n}">Rückgängig</button>`:''}${x.ue.ids.slice(0,5).map(it).filter(Boolean).map(y=>h`<button type="button" class="lnk kv-l" data-ed="${y.id}">${kurz(y.t,44)}</button>`)}${x.ue.ids.length>5?h`<span class="mut">und ${x.ue.ids.length-5} weitere</span>`:''}</div>
  <details class="kv-d"><summary>Was sich geändert hat</summary>${listeH}</details></article>`;
 if(x.weg)return h`<article class="kv weg">${kopf}<p class="kv-ok">Verworfen. Am Plan hat sich nichts geändert.</p><div class="row"><button type="button" class="b klein" data-act="kv.wieder" data-n="${n}">Doch noch ansehen</button></div></article>`;
 return h`<article class="kv">${kopf}${V.hinweise?.length?h`<ul class="kv-h">${V.hinweise.map(t=>h`<li>${t}</li>`)}</ul>`:''}${x.zur?h`<p class="kv-ok">Rückgängig gemacht. Der Plan ist wieder wie vorher.</p>`:''}
 <figure class="kv-bd"><canvas data-band="${n}" role="img"></canvas><figcaption></figcaption></figure>
 ${gut>3?h`<div class="kv-alle"><button type="button" class="lnk" data-act="kv.alle" data-n="${n}" data-w="1">Alle wählen</button><button type="button" class="lnk" data-act="kv.alle" data-n="${n}" data-w="">Keine</button></div>`:''}
 ${listeH}
 ${V.fragen?.length?h`<div class="kv-fr"><h5>Dazu fragt die KI</h5><ul>${V.fragen.map(t=>h`<li>${t}</li>`)}</ul></div>`:''}
 <div class="kv-bi">${bilanzHtml(x)}</div>
 <div class="kv-fu"><button type="button" class="b pri" data-act="kv.nimm" data-n="${n}"${x.w.length&&P.rw?'':h` disabled`}>${knopfT(x.w.length)}</button><button type="button" class="b" data-act="kv.weg" data-n="${n}">Verwerfen</button></div></article>`}
const BIL=new WeakMap();
const bilanz=x=>{const k=P.rev+'|'+today()+'|'+x.w.join(),a=BIL.get(x);if(a?.k===k)return a.b;let b;try{b=KiPlan.bilanz(x.V,x.w)}catch(e){console.error('Bilanz:',e);b={zahlen:[],wochen:[],warnungen:[]}}BIL.set(x,{k,b});return b};
const bilanzHtml=x=>{const b=bilanz(x);return h`<dl>${b.zahlen.map(z=>{const gl=z.vorT===z.nachT;return h`<div${z.tip?h` data-tip="${z.tip}"`:''}><dt>${z.name}</dt><dd>${gl?h`<b>${z.nachT}</b><small>bleibt</small>`:h`<del><span class="ki-laut">bisher </span>${z.vorT}</del><i aria-hidden="true"></i><b><span class="ki-laut">danach </span>${z.nachT}</b>${z.besser==null?'':h`<small class="${z.besser?'gut':'late'}">${z.besser?'besser':'schlechter'}</small>`}`}</dd></div>`})}</dl>${b.warnungen?.length?h`<ul class="kv-h">${b.warnungen.map(t=>h`<li>${t}</li>`)}</ul>`:''}`};
/* Nach einem Haken ändern sich nur Haken, Zähler, Bilanz und Bild. Die Zeilen bleiben stehen. */
function wahlNeu(n){
 const x=hol(n),e=wo(n);if(!e)return;const w=new Set(x.w),g=gruppen(x.V);
 for(const k of $$('input[data-chg="kv.w"]',e)){k.checked=w.has(+k.dataset.i);k.closest('li').classList.toggle('an',k.checked)}
 g.forEach((q,i)=>{const a=q.l.filter(z=>w.has(z.i)).length,k=q.l.filter(z=>z.gueltig).length,b=$(`input[data-g="${i}"]`,e),c=$(`[data-gz="${i}"]`,e);if(b){b.checked=!!a&&a===k;b.indeterminate=a>0&&a<k}if(c)c.textContent=`${a} von ${q.l.length}`});
 set($('.kv-bi',e),bilanzHtml(x));const b=$('[data-act="kv.nimm"]',e);b.textContent=knopfT(x.w.length);b.disabled=!x.w.length||!P.rw;bandNeu($('canvas[data-band]',e));clearTimeout(wahlNeu.t);wahlNeu.t=setTimeout(()=>merke(n,'wahl'),400)}
chg('kv.w',e=>{const n=e.dataset.n,x=hol(n);x.w=KiPlan.wahl(x.V,x.w,+e.dataset.i,e.checked);wahlNeu(n)});
chg('kv.g',e=>{const n=e.dataset.n,x=hol(n);for(const z of gruppen(x.V)[+e.dataset.g].l)if(z.gueltig)x.w=KiPlan.wahl(x.V,x.w,z.i,e.checked);wahlNeu(n)});
act('kv.alle',b=>{const n=b.dataset.n,x=hol(n);x.w=b.dataset.w?x.V.zeilen.filter(z=>z.gueltig).map(z=>z.i):[];wahlNeu(n)});
document.addEventListener('toggle',e=>{const k=e.target.dataset?.kv;if(!k)return;const n=k.split('|')[0],i=+k.split('|')[1],x=hol(n);if(!x?.V)return;const s=new Set(x.auf||(x.V.zeilen.length>12?[0]:gruppen(x.V).map((_,j)=>j)));e.target.open?s.add(i):s.delete(i);x.auf=[...s]},true);
act('kv.nimm',b=>{
 const n=b.dataset.n,x=hol(n);if(!x||!offenV(x)||!x.w.length)return;const vor=P.undo.at(-1);let r;
 try{r=KiPlan.uebernimm(x.V,[...x.w,...x.V.zeilen.filter(z=>z.alt===2).map(z=>z.i)])}catch(e){console.error('Übernehmen:',e);toast('Das ließ sich nicht übernehmen. Am Plan hat sich nichts geändert.');return}
 if(!r.gut){toast(r.ausgelassen?.[0]?.grund||'Daran lässt sich nichts mehr ändern.');neuTeil(n);return}
 x.ue={n:r.gut,ids:(r.ids||[]).filter(i=>!i.includes('/')),aus:r.ausgelassen||[],z:Date.now(),text:r.text||''};delete x.zur;delete x.gem;if(P.undo.at(-1)!==vor)stapel.set(x,P.undo.at(-1));
 neuTeil(n);merke(n,'gut');sage(`${pl(r.gut,'Änderung','Änderungen')} übernommen.`);zeigeTeil(n)});
act('kv.weg',b=>{const n=b.dataset.n,x=hol(n);x.weg=true;delete x.gem;neuTeil(n);merke(n,'weg');zeigeTeil(n)});
act('kv.wieder',b=>{const n=b.dataset.n,x=hol(n);delete x.weg;delete x.gem;neuTeil(n);merke(n,'zur')});
/* Die Karte ist jetzt viel kürzer: ins Bild holen und den Fokus auf ihren ersten Knopf setzen */
const zeigeTeil=n=>{const e=wo(n);if(!e)return;$('button',e)?.focus({preventScroll:true});const{oben,neb}=platz(),t=e.getBoundingClientRect().top;if(t<(neb&&!fremd(n)?rolle().getBoundingClientRect().top:oben)+8)e.scrollIntoView({block:'start'})};
const zurueck=x=>{delete x.ue;delete x.gem;x.zur=1};
act('kv.zur',b=>{const n=b.dataset.n,x=hol(n);if(!kannZurueck(x))return;P.doUndo();stapel.delete(x);zurueck(x);neuTeil(n);merke(n,'zur')});
/* Auch „Rückgängig“ an anderer Stelle öffnet den Vorschlag wieder */
const anderswoZurueck=x=>{const s=stapel.get(x);if(!x.ue||!s||P.undo.includes(s)||P.redo.at(-1)?.label!==s.label)return false;stapel.delete(x);zurueck(x);return true};
let rev=-1;
P.hook('draw','ki',()=>{
 for(const e of $$('#view .kv-wirt')){const n=e.dataset.n,f=fremd(n);if(!f)continue;if(anderswoZurueck(f.x)){neuTeil(n);merke(n,'zur')}else nachher(e)}
 if(!G||!sichtbar()||rev===P.rev)return;rev=P.rev;
 G.i.forEach((x,n)=>{if(x.a!=='v')return;if(anderswoZurueck(x))sichere(G);neuTeil(n)});
 if(!G.i.length)alles();umfangNeu()});

/* ==================== Bild: Stunden je Woche, vorher und nachher ==================== */
/* Waagerecht die Zeit. Jeder Punkt steht für gleich viele Stunden: voll bleibt, hell kommt dazu, als Ring fällt weg.
   Die Punktlinie ist dein Zeitbudget, darüber werden Punkte zu Rauten. Bögen zeigen, wohin Termine wandern. */
const BAND=new WeakMap(),F=()=>Look.f;
function flaeche(c){
 const w=c.clientWidth,k=c.clientHeight,D=Math.min(2,devicePixelRatio||1);if(!w||!k)return null;
 if(c.width!==Math.round(w*D)||c.height!==Math.round(k*D)){c.width=Math.round(w*D);c.height=Math.round(k*D)}
 const g=c.getContext('2d');g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,w,k);return{g,w,k}}
const punkt=(g,x,y,r)=>{if(r<=.05)return;g.beginPath();g.arc(x,y,r,0,6.2832);g.fill()};
function daten(x){
 const b=bilanz(x),W=b.wochen||[],zuege=[];
 for(const[id,o]of KiPlan.ops(x.V,x.w)){if(id.includes('/')||!o)continue;const v=it(id),a=v&&(v.e||v.pd||''),n=o.e||o.pd||'',i=Math.max(0,BER.indexOf(v?P.area(v):o.b||(it(o.p)?P.area(it(o.p)):'')));
  if(!v){if(n)zuege.push({id,art:'neu',bis:n,i})}
  else if(o.st==='geparkt'&&v.st!=='geparkt'){if(a)zuege.push({id,art:'weg',von:a,i})}
  else if(n&&a!==n)zuege.push({id,art:a?'zug':'neu',von:a,bis:n,i})}
 const anders=W.some(w=>Math.abs(w.vor-w.nach)>.04);if(!W.length||!anders&&!zuege.length)return null;
 const start=W[0].v,wo=d=>d<start?0:Math.floor(diffD(start,d)/7);
 let ende=8;W.forEach((w,i)=>{if(Math.abs(w.vor-w.nach)>.04)ende=Math.max(ende,i+2)});for(const z of zuege)ende=Math.max(ende,wo(z.von||start)+2,wo(z.bis||start)+2);
 ende=Math.min(ende,W.length,160);const je=ende>104?8:ende>52?4:ende>30?2:1,B=[];
 for(let i=0;i<ende;i+=je){const l=W.slice(i,i+je);B.push({v:l[0].v,vor:P.sum(l,q=>q.vor),nach:P.sum(l,q=>q.nach),frei:P.sum(l,q=>q.frei)*je/l.length})}
 return{B,W:W.slice(0,ende),je,start,zuege}}
function bandNeu(c){
 const x=hol(c.dataset.band);if(!x)return;const d=daten(x),fig=c.parentElement,alt=BAND.get(x);fig.hidden=!d;if(!d)return;
 const eng=f=>d.W.reduce((a,b)=>b[f]-b.frei>a[f]-a.frei?b:a),V=eng('vor'),M=eng('nach'),t=(V===M?Math.abs(V.vor-M.nach)<.05?`Engste Woche bleibt die ab ${fDk(V.v)} mit ${fN(V.vor)}\u00a0h.`:`Engste Woche ist die ab ${fDk(V.v)}, bisher ${fN(V.vor)}\u00a0h, danach ${fN(M.nach)}\u00a0h.`:`Engste Woche bisher ab ${fDk(V.v)} mit ${fN(V.vor)}\u00a0h, danach ab ${fDk(M.v)} mit ${fN(M.nach)}\u00a0h.`)+` Dein Zeitbudget: ${fN(M.frei)}\u00a0h je Woche.`;
 set($('figcaption',fig),h`<p>${t}</p><ul class="kv-lg"><li class="l0">bleibt</li><li class="l1">kommt dazu</li><li class="l2">fällt weg</li>${d.B.some(b=>Math.max(b.vor,b.nach)>b.frei)?h`<li class="l3">über dem Zeitbudget</li>`:''}</ul>`);c.setAttribute('aria-label',`Stunden je ${d.je===1?'Woche':d.je+' Wochen'}, vorher und nachher. ${t}`);
 const von=alt&&alt.B.length===d.B.length&&alt.je===d.je?alt.B.map(b=>b.nach):d.B.map(b=>b.vor);BAND.set(x,d);cancelAnimationFrame(c.nr);
 if(!bewegt())return malBand(c,d,d.B.map(b=>b.nach),1);
 const a=performance.now(),dauer=alt?260:620,geh=ms=>{const s=clamp((ms-a)/dauer,0,1),e=1-Math.pow(1-s,3);malBand(c,d,d.B.map((b,i)=>von[i]+(b.nach-von[i])*e),alt?1:e);if(s<1&&c.isConnected)c.nr=requestAnimationFrame(geh)};geh(a)}
const STUFE=[.25,.5,1,2,3,4,5,10,20,40,50,100,200,500,1000];
function malBand(c,d,nach,auf){
 const Z=flaeche(c);if(!Z)return;const{g,w,k}=Z,f=F(),n=d.B.length,oben=d.zuege.length?42:14,unten=20,rest=k-oben-unten,bw=w/n,R=6,
  sp=Math.max(1,Math.floor(Math.min(bw*.72,72)/R)),zl=Math.floor(rest/R),mx=Math.max(1,...d.B.map(b=>Math.max(b.vor,b.nach,b.frei*1.05))),u=STUFE.find(s=>mx/s/sp<=zl)||mx/sp/zl,yy=r=>k-unten-3-r*R;
 g.font='11px "JetBrains Mono",Zeichen,monospace';g.textBaseline='alphabetic';
 /* Boden und Monate */
 g.fillStyle=f.kante;for(let x=2;x<w;x+=6)punkt(g,x,k-unten+3,.7);
 let lx=-99,lm='';g.fillStyle=f.matt;d.B.forEach((b,i)=>{const m=b.v.slice(0,7),x=i*bw;if(m===lm)return;lm=m;const t=MON[+b.v.slice(5,7)-1].slice(0,3)+(b.v.slice(5,7)==='01'||lx<0?' '+b.v.slice(2,4):'');if(x<lx+10||x+g.measureText(t).width+2>w)return;lx=x+g.measureText(t).width;g.fillText(t,x+2,k-4)});
 d.B.forEach((b,i)=>{
  const x0=i*bw+(bw-(sp-1)*R)/2,V=b.vor/u,N=nach[i]/u,O=b.frei/u,m=Math.ceil(Math.max(V,N)-.001);
  for(let q=0;q<m;q++){
   const x=x0+(q%sp)*R,y=yy(Math.floor(q/sp)),da=clamp(N-q,0,1),war=q<V-.001,neu=!war||V-q<1&&N>V&&da>V-q,rot=q>=O-.001;
   if(da<=0||da<.12&&war){g.strokeStyle=f.matt;g.globalAlpha=.75;g.lineWidth=1;g.beginPath();g.arc(x,y,1.7,0,6.2832);g.stroke();g.globalAlpha=1;continue}
   if(rot){const s=2.9*Math.max(.5,da);g.fillStyle=f.rot;g.globalAlpha=neu?1:.85;g.beginPath();g.moveTo(x,y-s);g.lineTo(x+s,y);g.lineTo(x,y+s);g.lineTo(x-s,y);g.fill()}
   else if(neu){g.fillStyle=f.hell;g.globalAlpha=1;punkt(g,x,y,2.5*Math.max(.45,da))}
   else{g.fillStyle=f.a;g.globalAlpha=.6;punkt(g,x,y,1.9*Math.max(.5,da))}
   g.globalAlpha=1}
  /* Zeitbudget */
  g.fillStyle=f.frei;const y=yy(O/sp)+R/2;for(let x=i*bw+1.5;x<(i+1)*bw;x+=4)punkt(g,x,y,.95)});
 /* Bögen: Ring am alten, Punkt am neuen Termin */
 const xd=t=>clamp((t<d.start?0:diffD(d.start,t))/7/d.je*bw+bw*.5/(d.je*2),4,w-5),yb=oben-7,viele=d.zuege.length>14,r=viele?2.2:3.6;
 for(const z of d.zuege){
  const col=f.bereich[z.i]||f.a,a=z.von?xd(z.von):0,b=z.bis?xd(z.bis):0;g.fillStyle=g.strokeStyle=col;g.lineWidth=1.3;g.globalAlpha=viele?.7:1;
  if(z.art==='zug'){const l=Math.abs(b-a),H=clamp(l*.42,7,oben-14),s=Math.max(4,Math.round(l/5));for(let i=1;i<s;i++){const t=i/s;if(t>auf)break;punkt(g,a+(b-a)*t,yb-H*4*t*(1-t),.7+.9*t)}}
  if(z.art==='neu')for(let y=4;y<yb-5;y+=5)punkt(g,b,y,.6+y/yb);
  if(z.von){g.fillStyle=f.dunkel;punkt(g,a,yb,r-.6);g.beginPath();g.arc(a,yb,r-.7,0,6.2832);g.stroke();if(z.art==='weg'){g.beginPath();g.moveTo(a-r-1.4,yb+r+1.4);g.lineTo(a+r+1.4,yb-r-1.4);g.stroke()}}
  if(z.bis&&auf>.9){g.fillStyle=f.dunkel;punkt(g,b,yb,r+1.4);g.fillStyle=col;punkt(g,b,yb,r)}}
 g.globalAlpha=1;c.dataset.je=fN(u,2)}

/* ==================== Bild: Was die KI sieht ==================== */
/* Jeder offene Schritt ist ein Punkt: waagerecht die Frist, senkrecht der Bereich. Hell geht mit, matt bleibt hier. */
function malFeld(c,ids){
 const Z=flaeche(c);if(!Z)return;const{g,w,k}=Z,f=F(),D=drin(ids),t0=today(),L0=P.open().filter(x=>x.e),li=w<420?0:92,ge=[...new Set(L0.map(x=>x.e))].sort(),ende=ge.length?ge.at(-1):addD(t0,365),
  span=Math.max(56,diffD(t0,ende)),zh=(k-18)/6,x0=li+12,xb=w-x0-8,voll=new Map();g.font='11px "JetBrains Mono",Zeichen,monospace';
 BER.forEach((b,i)=>{const y=zh*(i+.5);if(li){g.fillStyle=f.matt;g.fillText(kurz(AREA[b],13),0,y+4)}g.fillStyle=f.kante;for(let x=li;x<w;x+=7)punkt(g,x,y+zh*.5-1,.55)});
 for(const x of L0){const i=Math.max(0,BER.indexOf(P.area(x))),d=Math.max(0,diffD(t0,x.e)),px=x0+Math.sqrt(d/span)*xb,key=i+'|'+Math.round(px/6),n=voll.get(key)||0;voll.set(key,n+1);if(n>4)continue;const mit=!D||D.has(x.id),y=zh*(i+.5)+(n%2?-1:1)*Math.ceil(n/2)*6;
  g.fillStyle=f.bereich[i];g.globalAlpha=mit?1:.28;punkt(g,px,y,mit?clamp(1.6+Math.sqrt(x.h||1)*.5,1.8,3.6):1.2)}
 g.globalAlpha=1;g.fillStyle=f.matt;g.textAlign='left';g.fillText('heute',x0-4,k-2);g.textAlign='right';g.fillText(fDk(ende)+ende.slice(2,4),w-2,k-2);g.textAlign='left'}
/* Zeichen vor dem ersten Auftrag: dieselben Punkte, als Blüte um deinen Plan gelegt */
function malSiegel(c){
 const Z=flaeche(c);if(!Z)return;const{g,w}=Z,f=F(),l=P.open(),n=clamp(l.length,40,190),m=w/2;
 for(let i=0;i<n;i++){const r=(m-4)*Math.sqrt((i+.5)/n),a=i*2.399963,x=l[i],b=x?Math.max(0,BER.indexOf(P.area(x))):-1;g.fillStyle=b<0?f.kante:f.bereich[b];g.globalAlpha=b<0?.7:1;punkt(g,m+r*Math.cos(a),m+r*Math.sin(a),x&&P.late(x)?2.6:1.7)}g.globalAlpha=1}
const malAlle=()=>{for(const c of $$('canvas[data-feld]'))malFeld(c,jetzt().ids);for(const c of $$('canvas[data-siegel]',W))malSiegel(c);for(const c of $$('canvas[data-band]')){const x=hol(c.dataset.band),d=x&&BAND.get(x);if(d)malBand(c,d,d.B.map(b=>b.nach),1)}};
Look.neu(()=>malAlle());addEventListener('resize',()=>{if(!sichtbar()&&$('.kv-wirt'))malAlle()});
new ResizeObserver(()=>{if(sichtbar())malAlle()}).observe(W);
new ResizeObserver(()=>W.style.setProperty('--ki-ein',EIN.offsetHeight+'px')).observe(EIN);

/* ==================== Kopf und Rand ==================== */
const TITEL={ki:'Gespräch',auswertung:'Auswertung','ki-verbindung':'Verbindung'};
const verbunden=()=>{const s=KI.stand(),a=anbieter(s.anb);return s.bereit&&a?`${modell(s).name}${KI.STUFEN[s.stufe]?', '+KI.STUFEN[s.stufe].toLowerCase():''}`:''};
/* Kopfzeile für die drei Teile. Umgeschaltet wird mit den Reitern darüber. */
function leiste(aktiv){
 const v=verbunden(),g=aktiv==='ki'?jetzt():null,da=g?.i.length;
 return h`<div class="kopf ki-kopf"><h2>${TITEL[aktiv]||'KI'}</h2><div class="row">${g?h`${da?h`<button type="button" class="b klein" data-act="ki.neu"${L?h` disabled`:''}>Neues Gespräch</button>`:''}${gespraeche().some(x=>x.id!==g.id)?h`<button type="button" class="b klein ki-vb" data-act="ki.verlauf">Frühere</button>`:''}`:''}
 ${aktiv==='ki-verbindung'?'':h`<button type="button" class="ki-stat" data-v="ki-verbindung">${v?h`<i class="an" aria-hidden="true"></i>${v}`:h`<i aria-hidden="true"></i>Keine KI verbunden`}</button>`}</div></div>`}
const kopfNeu=()=>{const e=$('#view .ki-kopf');if(e&&S.v==='ki'){const t=document.createElement('div');set(t,leiste('ki'));e.replaceWith(t.firstElementChild)}};
const eintrag=(g,da)=>h`<li${da?h` class="an"`:''}><button type="button" class="ki-ge" data-act="ki.oeffne" data-id="${g.id}"${da?h` aria-current="true"`:''}><span>${g.t||'Ohne Titel'}</span><small>${wann(g.z)}</small></button><button type="button" class="zu" data-act="ki.loesche" data-id="${g.id}" aria-label="Gespräch „${g.t}“ löschen"></button></li>`;
const verlaufHtml=n=>{const l=gespraeche();return h`<ul class="ki-vl">${l.slice(0,n).map(g=>eintrag(g,g.id===jetzt().id))}</ul>`};
const randHtml=()=>{const g=jetzt(),D=drin(g.ids),l=P.open(),n=D?l.filter(x=>D.has(x.id)).length:l.length;
 return h`<div><section><h3>Das sieht die KI</h3><canvas data-feld role="img" aria-label="Offene Schritte nach Bereich und Frist, hell ist, was mitgeht"></canvas><p class="mut">${D?`${n} von ${pl(l.length,'offenem Schritt','offenen Schritten')} ${n===1?'geht':'gehen'} ausführlich mit, dazu das Dringendste aus dem übrigen Plan.`:l.length?`Alle ${pl(l.length,'offener Schritt','offenen Schritte')} gehen mit, dazu Ziele, Messwerte und Auslastung.`:'Dein Plan ist noch leer. Beschreibe ein Ziel, die KI macht daraus Etappen und Schritte.'}</p></section>
 ${gespraeche().length?h`<section><h3>Letzte Gespräche</h3>${verlaufHtml(7)}<p class="mut">Nur auf diesem Gerät. <button type="button" class="lnk" data-act="ki.alleweg">Alle löschen</button></p></section>`:''}</div>`};
const rand=()=>{const e=$('#view .ki-rand');if(e){set(e,randHtml());const c=$('canvas',e);if(c)malFeld(c,jetzt().ids)}};
let vb=null;
act('ki.verlauf',()=>{vb=sheet({title:'Letzte Gespräche',onClose:()=>{vb=null},html:()=>h`${verlaufHtml(MAX_G)}<p class="mut mt">Nur auf diesem Gerät, nicht im Plan und nicht im Abgleich.</p><button type="button" class="b klein bad mt" data-act="ki.alleweg">Alle löschen</button>`})});
act('ki.oeffne',b=>{if(L){toast('Die Antwort läuft noch. Halte sie zuerst an.');return}const g=gespraeche().find(g=>g.id===b.dataset.id);vb?.close();if(!g)return;wechsle(g);if(!daneben())P.go('ki');requestAnimationFrame(()=>LOG.lastElementChild?.scrollIntoView({block:'nearest'}))});
const loesche=f=>{const l=(merkt()?lade():gespraeche()).filter(g=>!f(g));schreibe(l);if(!l.length)try{lager().removeItem(ORT)}catch(_){}if(G&&f(G))wechsle(neuesG());else later()};
act('ki.loesche',b=>{const id=b.dataset.id;if(L?.g.id===id)return toast('Die Antwort läuft noch. Halte sie zuerst an.');loesche(g=>g.id===id);toast('Gespräch gelöscht')});
act('ki.alleweg',async()=>{if(L)return toast('Die Antwort läuft noch. Halte sie zuerst an.');if(await P.ask({title:'Alle Gespräche löschen',text:'Was du daraus übernommen hast, bleibt im Plan.',ok:'Alle löschen',bad:true})){vb?.close();loesche(()=>true);toast('Gespräche gelöscht')}});

/* ==================== Ansicht: Gespräch ==================== */
P.nav('ki','KI');let yy=0;
P.view({id:'ki',fn:'ki',gr:'ki',name:'Gespräch',html(){yy=scrollY;return h`${leiste('ki')}<div class="ki-seite"><div class="ki-wirt"></div><aside class="ki-rand" aria-label="Umfang und frühere Gespräche">${randHtml()}</aside></div>`},
 after(el,isNew){
  nebenZu(true);jetzt();$('.ki-wirt',el).append(W);ungesehen=false;if(isNew||!LOG.childElementCount)alles();laufZeigen();umfangNeu();malAlle();wachse();
  if(!isNew&&Math.abs(scrollY-yy)>2)scrollTo(0,yy);else if(isNew&&G.i.length)requestAnimationFrame(()=>{const l=[...LOG.children].reverse().find(e=>e.classList.contains('ki-du'));l?.scrollIntoView({block:'start'})})}});

/* ==================== Spalte neben der Ansicht ==================== */
const N=document.createElement('aside');N.id='ki-neben';N.hidden=true;N.setAttribute('aria-label','KI');
set(N,h`<div class="ki-nk"><h2>KI</h2><button type="button" class="b klein" data-act="ki.neu">Neues Gespräch</button><button type="button" class="b klein" data-act="ki.gross">Ganze Seite</button><button type="button" class="zu" data-act="ki.nebenzu" aria-label="Spalte schließen"></button></div><div id="ki-neben-in"></div>`);
document.body.append(N);
function nebenAuf(){N.hidden=false;document.body.classList.add('ki-neben');jetzt();$('#ki-neben-in').append(W);ungesehen=false;alles();laufZeigen();umfangNeu();dispatchEvent(new Event('resize'));requestAnimationFrame(()=>{const R=$('#ki-neben-in');R.scrollTop=G.i.length?R.scrollHeight:0})}
function nebenZu(still){if(N.hidden)return;N.hidden=true;document.body.classList.remove('ki-neben');if(!still){W.remove();dispatchEvent(new Event('resize'))}}
act('ki.nebenzu',()=>{nebenZu();$('#kiZ')?.focus({preventScroll:true})});act('ki.gross',()=>{nebenZu(true);P.go('ki')});
addEventListener('resize',()=>{if(!N.hidden&&!breit()){nebenZu(true);P.go('ki')}});
N.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog[open]')){e.stopPropagation();nebenZu();$('#kiZ')?.focus({preventScroll:true})}});

/* ==================== Einstiege ==================== */
/* oeffne({text, ids, von, los}): text kommt in das Eingabefeld, los sendet ihn gleich, ids begrenzen den Umfang */
function oeffne({text='',ids=[],von='',los=false}={}){
 if(!on('ki'))return;ids=ids.filter(it);
 if(L){if(!sichtbar())zeige(von);toast('Die Antwort läuft noch. Halte sie zuerst an.');return}
 if((ids.length||los)&&jetzt().i.length)G=neuesG();
 if(ids.length)jetzt().ids=ids.slice(0,60);zeige(von);
 if(text){E.value=text;wachse()}umfangNeu();rand();
 if(los&&text)sende(text);else if(maus()||text){E.focus({preventScroll:true});E.setSelectionRange(E.value.length,E.value.length)}}
function zeige(){if(breit()&&on('ki-neben')&&P.VIEW[S.v]?.gr!=='ki')nebenAuf();else{P.go('ki');if(S.v==='ki'&&sichtbar())alles()}}
P.aktion({fn:'ki-fragen',id:'ki',name:'KI fragen',test:x=>!P.done(x),run:x=>oeffne({ids:[x.id],von:'eintrag'})});
/* Tafel einer Linse, siehe schreibe() in linsen.js */
P.slot('linse','ki-fragen',()=>h`<div class="row lt-kn"><button type="button" class="b klein" data-act="ki.linse">KI dazu fragen</button></div>`);
act('ki.linse',()=>{const O=Linsen.O,t=O.t||{},w=O.wahl&&it(O.wahl)?[O.wahl]:[],ids=w.length?w:(O.folge||[]).filter(it).slice(0,25);oeffne({von:'linse',ids,text:`Die Linse „${O.offen?.name||''}“ sagt: ${kurz(t.satz,500)}\n\nWas würdest du daran ändern?`})});
P.cmd({fn:'ki',name:'KI fragen',run:()=>oeffne({von:'suche'})});
P.cmd({fn:'ki',name:'KI: neues Gespräch',run:()=>{if(neu())oeffne({von:'suche'})}});
P.cmd({fn:'ki',name:'KI verbinden oder Modell wechseln',run:()=>P.go('ki-verbindung')});
P.hook('start','ki',()=>{for(const a of KiPlan.auftraege)P.cmd({fn:'ki',name:'KI: '+a.name,run:()=>{if(!neu())return;zeige();starte(a.id)}})});
P.key('i','ki','KI fragen',()=>oeffne({von:'taste'}));
/* Ausgeschaltet bleibt auch auf der Karte nichts übrig. Wer den Beispielplan öffnet oder beendet, hält eine laufende Antwort damit an: Sie gehört zum anderen Plan. */
P.hook('draw','',()=>{if(L&&!!L.g.probe!==!!Store.inProbe)L.ab.abort();const b=$('#kiZ');if(b)b.hidden=!on('ki');if(!on('ki')||P.VIEW[S.v]?.gr==='ki'&&S.v!=='ki')nebenZu()});
P.hook('start','',()=>{const o=['ki','auswertung','ki-verbindung'];P.NAV.ki.v.sort((a,b)=>o.indexOf(a)-o.indexOf(b))});
KI.melde(()=>{if(S.v==='ki-verbindung')later();else if(sichtbar()&&!L){umfangNeu();kopfNeu();if(!G?.i.length)alles()}});

/* ==================== Ansicht: Verbindung ==================== */
/* Angesehen wird VB.a. Benutzt wird der Anbieter erst, wenn sein Schlüssel da ist, bis dahin bleibt der alte in Kraft.
   Ein Schlüssel in Arbeit steht nur im Eingabefeld und in VB.k, nie in der Seite selbst. */
const WEG={
 claude:[['Konto','Öffne die Seite und melde dich an. Hast du dort noch kein Konto, lege eines an.'],['Guthaben','Lade unter „Billing“ ein Guthaben auf. 5 $ reichen für den Anfang lange.'],['Schlüssel','Tippe auf „Create key“, bei einer Zwischenfrage auf „Somewhere else“. Nenne ihn zum Beispiel Planer und wähle unter „Scope“ einen Workspace, nicht „Organization“. Kopiere ihn gleich, er wird nur einmal gezeigt.']],
 openai:[['Konto','Öffne die Seite und melde dich an. Dein ChatGPT-Konto gilt auch hier.'],['Guthaben','Lade unter „Billing“ ein Guthaben auf. 5 $ reichen für den Anfang lange.'],['Schlüssel','Tippe auf „Create new secret key“, nenne ihn zum Beispiel Planer und kopiere ihn gleich. Er wird nur einmal gezeigt.']],
 gemini:[['Konto','Öffne die Seite und melde dich mit deinem Google-Konto an.'],['Schlüssel','Tippe auf „API-Schlüssel erstellen“ und kopiere ihn.']],
 openrouter:[['Konto','Öffne die Seite und melde dich an.'],['Guthaben','Lade unter „Credits“ ein Guthaben auf.'],['Schlüssel','Tippe auf „Create key“, nenne ihn zum Beispiel Planer, setze dort gleich ein Limit und kopiere ihn.']]};
const VB={a:'',k:'',merken:true,neu:false,laeuft:false,erg:null,liste:{},alle:false};
/* Im Programm ist Claude Code der erste Vorschlag, solange nichts verbunden ist */
const vbA=()=>{if(VB.a)return VB.a;const s=KI.stand();return!s.bereit&&KI.ANB.abo?'abo':s.anb};
const preisT=m=>m.ein==null||m.aus==null?'Preis nicht bekannt':!m.ein&&!m.aus?'kostenlos':`${fN(m.ein,2)}\u00a0$ hinein, ${fN(m.aus,2)}\u00a0$ heraus`;
const jeFrage=m=>m.ein==null||m.aus==null||!P.loaded||typeof KiPlan==='undefined'?null:schaetzung(m).k;
const hinweise=a=>[].concat(a.hinweis||[]);
/* ---- Claude Code auf diesem Rechner ---- */
const PLAN={pro:'Claude Pro',max:'Claude Max',ultra:'Claude Ultra',team:'Claude Team',enterprise:'Claude Enterprise'};
const befehl=t=>h`<div class="kb-bef"><code>${t}</code><button type="button" class="b klein" data-act="kb.kopie" data-t="${t}">Kopieren</button></div>`;
const knopfV=(a,t,mehr)=>h`<button type="button" class="b klein${mehr||''}" data-act="${a}"${VB.laeuft?h` disabled`:''}>${t}</button>`;
function aboHtml(a,A,s){
 const o=s.abo||{},g=o.grund,win=Programm.system==='windows',fertig=o.geprueft&&!o.fehler&&o.angemeldet;
 const erg=VB.erg?.a===a&&(VB.erg.art!=='bad'||!o.fehler)?h`<p class="kb-erg ${VB.erg.art}" role="${VB.erg.art==='bad'?'alert':'status'}">${VB.erg.t}</p>${VB.erg.art==='gut'&&s.bereit?h`<button type="button" class="b pri" data-v="ki">Erste Frage stellen</button>`:''}`:h`<p class="kb-erg" role="status">${VB.laeuft?'Sieht nach Claude Code':''}</p>`;
 const auf=t=>h`<section class="kb-s"><h3>Claude Code auf diesem Rechner</h3>${t}${erg}</section>`;
 if(!o.geprueft)return auf(h`<p>Der Planer sieht nach, ob Claude Code installiert und angemeldet ist.</p>`);
 if(fertig)return auf(h`<p>Fassung ${o.fassung}, ${o.art==='abo'?`angemeldet${PLAN[o.abo]?` mit ${PLAN[o.abo]}`:' mit deinem Claude-Abo'}. Die Fragen zählen zum selben Kontingent wie Claude und Claude Code.`:'angemeldet.'}</p>
  ${o.art==='schluessel'?h`<p class="bad">Claude Code benutzt hier einen API-Schlüssel, kein Abo. Jede Frage kostet dort Geld. Öffne Claude Code und gib /login ein, um zu deinem Abo zu wechseln.</p>`:o.art==='andere'?h`<p class="bad">Claude Code benutzt hier einen anderen Zugang als ein Claude-Abo. Die Fragen werden dort abgerechnet.</p>`:o.zahlt==='zusatz'?h`<p class="bad">Dein Kontingent war bei der letzten Frage aufgebraucht. Gezahlt hat zusätzliches Guthaben deines Claude-Kontos.</p>`:''}
  <div class="row">${s.anb===a&&s.bereit?knopfV('kb.pruefe','Erneut prüfen'):knopfV('kb.pruefe','Verbinden',' pri')}${knopfV('kb.term','Claude Code öffnen')}</div>`);
 const anmelden=h`<li><b>Anmelden</b><p>Öffne Claude Code und melde dich dort mit deinem Claude-Konto an. Du brauchst Claude Pro, Max, Ultra, Team oder Enterprise. Der Planer erfährt nur, ob es geklappt hat.</p>${knopfV('kb.term','Claude Code öffnen',g==='fehlt'?'':' pri')}</li>`;
 const zurueck=h`<li><b>Erneut prüfen</b><p>Komm hierher zurück, wenn du angemeldet bist.</p>${knopfV('kb.pruefe','Erneut prüfen')}</li>`;
 if(g==='abgemeldet'||g==='abgelaufen')return auf(h`<p>${g==='abgelaufen'?'Claude Code ist da, aber die Anmeldung gilt nicht mehr.':'Claude Code ist da, aber noch nicht angemeldet.'}</p><ol class="kb-w">${anmelden}${zurueck}</ol>`);
 if(g==='alt')return auf(h`<p>Claude Code ist da, aber zu alt${o.fassung?` (Fassung ${o.fassung})`:''}. Bring es mit diesem Befehl auf den neuesten Stand.</p>${befehl('claude update')}<div class="row">${knopfV('kb.shell','Terminal öffnen',' pri')}${knopfV('kb.pruefe','Erneut prüfen')}</div>`);
 if(g!=='fehlt'&&g!=='kaputt')return auf(h`<p>${o.fehler}</p><div class="row">${knopfV('kb.pruefe','Erneut prüfen',' pri')}${knopfV('kb.term','Claude Code öffnen')}</div>`);
 return auf(h`${hinweise(A).map(t=>h`<p>${t}</p>`)}<p>${g==='kaputt'?'Claude Code ist da, lässt sich aber nicht starten. Installiere es noch einmal.':'Claude Code ist noch nicht installiert. Mit diesen drei Schritten dauert es ein paar Minuten.'}</p>
  <ol class="kb-w"><li><b>Installieren</b><p>Öffne ${win?'PowerShell':'ein Terminal'}, füge diesen Befehl ein und drücke Enter. Er kommt von Anthropic und installiert Claude Code für dein Benutzerkonto.</p>${befehl(win?'irm https://claude.ai/install.ps1 | iex':'curl -fsSL https://claude.ai/install.sh | bash')}<div class="row">${knopfV('kb.shell',win?'PowerShell öffnen':'Terminal öffnen',' pri')}<a class="b klein" href="${A.seite}" target="_blank" rel="noopener noreferrer">${A.seiteText}</a></div></li>${anmelden}${zurueck}</ol>`)}
function kontingentHtml(A,s){
 const k=s.abo?.kontingent,v=s.verbrauch,mo=MON[+v.monat.slice(5)-1]||'',f=(n,x)=>{const p=anteil(x);if(p===null)return'';const t=P.iso(new Date(x.bis));
  return h`<div class="kb-ko"><p>${n}: <b>${p}\u00a0%</b> verbraucht, beginnt ${t===today()?`um ${uhr(x.bis)}`:`am ${fDk(t)} um ${uhr(x.bis)}`} neu</p><div class="kb-ba" role="img" aria-label="${p} Prozent verbraucht"><i${p>=80?h` class="voll"`:''} style="width:${p}%"></i></div></div>`};
 const z=k?[f('Fünf Stunden',k.fuenf),f('Woche',k.woche)].filter(Boolean):[];
 return h`<section class="kb-s"><h3>Kontingent deines Abos</h3>${z.length?h`${z}<p class="mut">Stand von ${wann(k.zeit)}, so meldet es Claude Code. Darin steckt auch, was du mit Claude an anderer Stelle machst.</p>`:h`<p>Nach der nächsten Frage steht hier, wie viel vom Kontingent verbraucht ist.</p>`}
  <p class="mut">${v.rufe?`Im ${mo} bisher ${pl(v.rufe,'Anfrage','Anfragen')} auf diesem Gerät. `:''}${P.link(A.konto,'Nutzung bei Anthropic ansehen')}</p></section>`}
function schluesselHtml(a,A,s){
 if(a==='abo')return aboHtml(a,A,s);
 const erg=VB.erg?.a===a?h`<p class="kb-erg ${VB.erg.art}" role="${VB.erg.art==='bad'?'alert':'status'}">${VB.erg.t}</p>${VB.erg.art==='gut'&&s.bereit?h`<button type="button" class="b pri" data-v="ki">Erste Frage stellen</button>`:''}`:h`<p class="kb-erg" role="status">${VB.laeuft?`Fragt bei ${A.firma} nach`:''}</p>`;
 if(a==='lokal')return h`<section class="kb-s"><h3>Server auf deinem Rechner</h3>${hinweise(A).map(t=>h`<p>${t}</p>`)}<p>${P.link(A.seite,A.seiteText)}</p>
  <form data-sub="kb.lokal" class="kb-f"><label for="kb-ad">Adresse</label><input class="f" id="kb-ad" data-k="kb-ad" type="url" inputmode="url" value="${s.adresse}" autocapitalize="off" spellcheck="false" maxlength="200"><div class="row"><button class="b pri" type="submit"${VB.laeuft?h` disabled`:''}>Verbinden</button></div>${erg}</form></section>`;
 if(s.hat[a]&&!VB.neu)return h`<section class="kb-s"><h3>Schlüssel</h3><p>Für ${A.name} hinterlegt${s.ende?.[a]?h`, endet auf <code>${s.ende[a]}</code>`:''}. ${a===s.anb?s.merken?'Er bleibt auf diesem Gerät.':'Er gilt, bis du diesen Tab schließt.':''}</p>
  <div class="row"><button type="button" class="b klein" data-act="kb.pruefe"${VB.laeuft?h` disabled`:''}>Prüfen</button><button type="button" class="b klein" data-act="kb.anders">Anderen eintragen</button><button type="button" class="b klein bad" data-act="kb.weg">Entfernen</button></div>${erg}</section>`;
 return h`<section class="kb-s"><h3>Schlüssel für ${A.name}</h3>${hinweise(A).map(t=>h`<p>${t}</p>`)}<ol class="kb-w">${WEG[a].map(([n,t])=>h`<li><b>${n}</b><p>${t}</p></li>`)}</ol>
  <p><a class="b" href="${A.seite}" target="_blank" rel="noopener noreferrer">${A.seiteText}</a></p>
  <form data-sub="kb.los" class="kb-f" autocomplete="off"><label for="kb-k">Schlüssel einfügen</label><input class="f" id="kb-k" type="password" data-inp="kb.k" placeholder="${A.form}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="1000" aria-describedby="kb-kt"><p class="mut" id="kb-kt"></p>
  <label class="chk"><input type="checkbox" data-chg="kb.merken"${VB.merken?h` checked`:''}><span>Auf diesem Gerät merken</span></label><p class="mut kb-mt">${VB.merken?'Der Schlüssel liegt im Speicher dieses Browsers. Wer dein entsperrtes Gerät benutzt, kann damit fragen.':'Der Schlüssel gilt, bis du diesen Tab schließt. Danach trägst du ihn neu ein.'}</p>
  <div class="row"><button class="b pri" type="submit"${VB.laeuft?h` disabled`:''}>Speichern und prüfen</button>${VB.neu?h`<button type="button" class="b" data-act="kb.doch">Abbrechen</button>`:''}</div>${erg}</form></section>`}
function modellHtml(a,A,s){
 const l=VB.liste[a]||[],b=A.modelle,eigen=!b.some(m=>m.id===s.modell),alle=eigen?[...b,{id:s.modell,name:s.modell||'Noch keines',ein:l.find(m=>m.id===s.modell)?.ein,aus:l.find(m=>m.id===s.modell)?.aus,text:'Selbst gewählt.'}]:b;
 return h`<section class="kb-s"><h3>Modell</h3><div role="radiogroup" aria-label="Modell" class="kb-l">${alle.filter(m=>m.id).map(m=>{const k=jeFrage(m);return h`<label class="kb-r"><input type="radio" name="kb-m" data-chg="kb.modell" value="${m.id}"${m.id===s.modell?h` checked`:''}><span><b>${m.name}</b><small>${m.text||''}</small></span><span class="kb-p">${a==='lokal'||a==='abo'?'':h`${k!=null?h`<b>${grob(k)}</b><small>je Frage</small>`:''}<small>${preisT(m)}</small>`}</span></label>`})}</div>
 ${a==='lokal'||a==='abo'?'':h`<p class="mut">Die Preise in $ gelten für je eine Million Token, das ist die Zähleinheit der Anbieter. Stand ${fD(KI.PREISE_VOM||today())}, verbindlich ist die Seite des Anbieters.</p>`}
 ${A.eigen?h`<form data-sub="kb.eigen" class="kb-f kb-q"><label for="kb-m">Anderes Modell</label><div class="row"><input class="f" id="kb-m" data-k="kb-m" list="kb-ml" placeholder="Name genau wie beim Anbieter" autocapitalize="off" spellcheck="false" maxlength="120"><button class="b" type="submit">Wählen</button></div>${l.length?h`<datalist id="kb-ml">${l.slice(0,400).map(m=>h`<option value="${m.id}">${m.name||m.id}</option>`)}</datalist>`:''}</form>`:''}
 <h3 class="kb-h2">Gründlichkeit</h3><div class="seg" role="group" aria-label="Gründlichkeit">${stufen(modell(s)).filter(k=>KI.STUFEN[k]||k===s.stufe).map(k=>h`<button type="button" class="b klein" data-act="kb.stufe" data-w="${k}" aria-pressed="${k===s.stufe}">${KI.STUFEN[k]||'Höchste'}</button>`)}</div><p class="mut">Gründlicher heißt: Die KI denkt länger nach, braucht mehr Zeit und ${a==='abo'?'verbraucht mehr vom Kontingent':'kostet mehr'}. Für „Ziele optimieren“ lohnt sich das.</p></section>`}
function limitHtml(a,A,s){
 const v=s.verbrauch,g=s.grenze,p=g?clamp(v.kosten/g*100,0,100):0,k=jeFrage(modell(s)),mo=MON[+v.monat.slice(5)-1]||'';
 return h`<section class="kb-s"><h3>Verbrauch und Grenze</h3><p>${v.rufe?h`Im ${mo} bisher <b>${geld(v.kosten)||'0 $'}</b> für ${pl(v.rufe,'Anfrage','Anfragen')} auf diesem Gerät.${v.offen?` Bei ${v.offen} davon ist der Preis nicht bekannt.`:''}`:`Im ${mo} noch keine Anfrage auf diesem Gerät.`}</p>
 ${g?h`<div class="kb-ba" role="img" aria-label="${Math.round(p)} Prozent der Grenze verbraucht"><i${p>=80?h` class="voll"`:''} style="width:${p.toFixed(1)}%"></i></div>`:''}
 <form data-sub="kb.grenze" class="kb-f kb-q"><label for="kb-g">Grenze je Monat in US-Dollar</label><div class="row"><input class="f" id="kb-g" data-k="kb-g" inputmode="decimal" value="${g?fN(g,2).replace(/\./g,''):''}" placeholder="keine Grenze" maxlength="8"><button class="b" type="submit">Speichern</button></div><p class="bad" role="alert" data-fehler></p></form>
 <p class="mut">${g?`Ist sie erreicht, sendet der Planer nichts mehr. ${k?`Sie reicht für etwa ${fN(Math.floor(Math.max(0,g-v.kosten)/k),0)} weitere Fragen mit deinem ganzen Plan.`:''}`:'Ist eine Grenze gesetzt und erreicht, sendet der Planer nichts mehr. Leer heißt ohne Grenze.'} Der Planer zählt nur auf diesem Gerät. Setze deshalb auch beim Anbieter eine Grenze${A.konto?h`: ${P.link(A.konto,`Abrechnung bei ${A.firma}`)}`:''}.</p></section>`}
P.view({id:'ki-verbindung',fn:'ki',gr:'ki',name:'Verbindung',html(){
 const s=KI.stand(),a=vbA(),A=anbieter(a),da=s.hat[a]&&s.anb===a;
 return h`${leiste('ki-verbindung')}<div class="kb"><div class="kb-main">
 <fieldset class="kb-s"><legend><h3>Mit wem willst du arbeiten?</h3></legend><div class="kb-l">${Object.entries(KI.ANB).sort((x,y)=>(y[0]==='abo')-(x[0]==='abo')).map(([i,x])=>h`<label class="kb-r"><input type="radio" name="kb-a" data-chg="kb.anb" value="${i}"${i===a?h` checked`:''}><span><b>${x.name}</b><small>${i==='abo'?'benutzt Claude Code auf diesem Rechner, ohne Schlüssel':i==='lokal'?'Ollama oder LM Studio, kostenlos':i==='openrouter'?'Modelle vieler Firmen mit einem Schlüssel':`von ${x.firma}${KI.ANB.abo&&i==='claude'?', mit eigenem Schlüssel':''}`}</small></span><span class="kb-p">${s.hat[i]?h`<small class="${i===s.anb?'gut':''}">${i===s.anb?'wird benutzt':i==='abo'?'angemeldet':'Schlüssel da'}</small>`:''}</span></label>`)}</div></fieldset>
 ${schluesselHtml(a,A,s)}${da?h`${modellHtml(a,A,s)}${a==='abo'?kontingentHtml(A,s):''}${a!=='abo'||['schluessel','andere','zusatz'].includes(s.abo?.zahlt)?limitHtml(a,A,s):''}`:''}</div>
 <aside class="kb-neben"><section><h3>Mit einem Abo arbeiten</h3>${KI.ANB.abo?'':h`<p>Das Programm für Windows und Linux kann dein Claude-Abo direkt benutzen, über Claude Code auf demselben Rechner. Im Browser und am Handy geht das nicht.</p><p>${P.link(Programm.laden,'Programm laden')}</p>`}
 <p>In Claude Max, Ultra und Team steckt jeden Monat Guthaben für einen gewöhnlichen Schlüssel, der überall gilt, auch am Handy: 100 $ bei Max, 200 $ bei Ultra, bei Team je nach Platz. Bei Pro gibt es das nicht. Du holst es auf claude.ai unter Einstellungen und Abrechnung.</p><p>${P.link('https://support.claude.com/en/articles/17154008-monthly-api-credits-for-max-ultra-and-team-plans','So steht es bei Anthropic')}</p>
 <p>Mit jedem anderen Abo, etwa von ChatGPT, geht es von Hand: Du kopierst den Text dorthin und holst die Antwort zurück.</p>${on('ki-hand')?h`<button type="button" class="b klein" data-act="kb.hand">Ohne Schlüssel arbeiten</button>`:''}</section>
 <section><h3>Was wohin geht</h3><dl class="kb-dl"><div><dt>Dein Plan</dt><dd>Nur an den Anbieter, den du hier wählst, und nur wenn du etwas fragst.${a==='abo'?' Claude Code schickt ihn an Anthropic. Dabei hat es keinen Zugriff auf deine Dateien.':''}</dd></div>${a==='abo'?h`<div><dt>Deine Anmeldung</dt><dd>Bleibt in Claude Code. Der Planer liest sie nicht.</dd></div>`:h`<div><dt>Dein Schlüssel</dt><dd>Bleibt auf diesem Gerät. Er steht weder im Plan noch im Abgleich noch in einer Sicherung.</dd></div>`}<div><dt>Websuche</dt><dd>Nur neutrale Fragen ohne deinen Plan, und nur wenn du sie im Gespräch einschaltest.</dd></div><div><dt>Gespräche</dt><dd>${on('ki-merken')?'Die letzten liegen auf diesem Gerät. Du kannst sie jederzeit löschen.':'Werden nicht gespeichert.'}</dd></div></dl></section></aside></div>`},
 after(el,isNew){nebenZu(true);if(isNew){VB.a='';VB.neu=false;VB.erg=null;VB.k='';if(KI.ANB.abo)KI.aboStand();for(const r of $$('input[name="kb-a"]',el))r.checked=r.value===vbA()}
  const f=$('#kb-k',el);if(f&&VB.k){f.value=VB.k;laenge()}}});
const laenge=()=>{const e=$('#kb-kt');if(e)e.textContent=VB.k?`Eingefügt: ${VB.k.length} Zeichen${VB.k.length>20?', endet auf '+VB.k.slice(-4):''}.`:''};
chg('kb.anb',e=>{const a=e.value;if(!anbieter(a))return;VB.a=a;VB.neu=false;VB.k='';VB.erg=null;if(KI.stand().hat[a])KI.waehle({anb:a});else if(a==='abo')KI.aboStand({frisch:true});later()});
inp('kb.k',e=>{
 VB.k=e.value.trim();laenge();const a=KI.erkenne?.(VB.k);if(VB.erg){VB.erg=null;const z=$('.kb-erg');if(z)z.textContent=''}
 /* Gehört der Schlüssel zu einem anderen Anbieter, springt die Auswahl dorthin */
 if(a&&a!==vbA()&&VB.k.length>12){VB.a=a;VB.neu=true;e.blur();VB.erg={a,art:'',t:`Das ist ein Schlüssel für ${KI.ANB[a].name}. Die Auswahl ist umgestellt.`};later()}});
chg('kb.merken',e=>{VB.merken=e.checked;later()});
const erfolg=a=>{const m=modell();return{a,art:'gut',t:`Verbunden mit ${KI.ANB[a].name}. ${VB.liste[a].length&&a!=='lokal'&&!VB.liste[a].some(x=>x.id===m.id)?`Das Modell ${m.name} steht nicht in deiner Liste. Wähle unten ein anderes.`:`Eingestellt ist ${m.name}.`}`}};
async function pruefe(a,neu,vorher){
 VB.laeuft=true;VB.erg=null;later();
 try{
  const r=await KI.pruefe(a);VB.liste[a]=(r.liste||(r.modelle||[]).map(id=>({id}))).filter(m=>typeof m?.id==='string');
  if(a==='lokal'||a==='abo')KI.waehle({anb:a});VB.a='';VB.neu=false;VB.k='';VB.erg=erfolg(a)
 }catch(e){
  /* Ein abgelehnter Schlüssel wird nicht behalten. Bei einem Netzfehler ist er vielleicht gut und bleibt. */
  if(!e.art)console.error('Verbindung:',e);
  if(neu&&e.art==='schluessel'){KI.weg(a);if(vorher&&vorher!==a)KI.waehle({anb:vorher});VB.a=a}else if(neu){VB.k='';VB.neu=false}
  VB.erg={a,art:'bad',t:(e.art?e.message:'Das Prüfen hat nicht geklappt. Versuche es noch einmal.')+(neu&&e.art!=='schluessel'?' Der Schlüssel ist gespeichert, aber noch nicht geprüft.':'')}}
 VB.laeuft=false;later()}
sub('kb.los',async f=>{
 const e=$('#kb-k',f),a=vbA(),vorher=KI.stand().anb;VB.k=e.value.trim();
 try{KI.schluessel(a,VB.k,{merken:VB.merken});KI.waehle({anb:a})}catch(x){VB.erg={a,art:'bad',t:x.art?x.message:'Das ist kein gültiger Schlüssel.'};e.blur();later();return}
 VB.a=a;e.blur();e.value='';await pruefe(a,true,vorher)});
sub('kb.lokal',async f=>{const e=$('#kb-ad',f);e.blur();try{KI.waehle({adresse:e.value.trim()})}catch(x){VB.erg={a:'lokal',art:'bad',t:x.message};later();return}VB.a='lokal';await pruefe('lokal')});
act('kb.pruefe',()=>pruefe(vbA()));
act('kb.kopie',async b=>toast(await kopiere(b.dataset.t)?'Befehl kopiert':'Der Browser erlaubt das Kopieren hier nicht'));
const terminal=async was=>{const r=await Programm.claude.terminal(was).catch(()=>null);if(!r?.ok)toast(r?.text||'Es ließ sich kein Terminal öffnen.')};
act('kb.term',()=>terminal('start'));act('kb.shell',()=>terminal('leer'));
/* Wer aus dem Terminal zurückkommt, sieht das Ergebnis ohne einen weiteren Klick */
if(KI.ANB.abo)addEventListener('focus',()=>{if(S.v==='ki-verbindung'&&vbA()==='abo'&&KI.stand().abo?.fehler&&!VB.laeuft)KI.aboStand({frisch:true})});
act('kb.anders',()=>{VB.a=vbA();VB.neu=true;VB.erg=null;later();requestAnimationFrame(()=>requestAnimationFrame(()=>$('#kb-k')?.focus()))});
act('kb.doch',()=>{VB.neu=false;VB.k='';VB.erg=null;later()});
act('kb.weg',async()=>{const a=vbA();if(!await P.ask({title:'Schlüssel entfernen',text:`Der Schlüssel für ${KI.ANB[a].name} verschwindet von diesem Gerät. Beim Anbieter gibt es ihn weiter. Brauchst du ihn nicht mehr, lösche ihn auch dort.`,ok:'Entfernen',bad:true}))return;
 KI.weg(a);const s=KI.stand(),b=Object.keys(s.hat).find(i=>s.hat[i]);if(!s.bereit&&b)KI.waehle({anb:b});VB.a=a;VB.erg=null;later();toast('Schlüssel entfernt')});
const waehle=(o,t)=>{try{KI.waehle(o);if(VB.erg?.art==='gut'&&VB.liste[VB.erg.a])VB.erg=erfolg(VB.erg.a);if(t)toast(t)}catch(e){toast(e.message)}later()};
chg('kb.modell',e=>waehle({modell:e.value}));act('kb.stufe',b=>waehle({stufe:b.dataset.w}));
sub('kb.eigen',f=>{const e=$('#kb-m',f),m=e.value.trim();if(!m)return;const l=VB.liste[vbA()];e.blur();e.value='';waehle({modell:m},l?.length&&!l.some(x=>x.id===m)?'Gewählt. In deiner Liste steht dieses Modell nicht.':'Modell gewählt')});
sub('kb.grenze',f=>{const e=$('#kb-g',f),z=$('[data-fehler]',f),t=e.value.trim(),g=t?P.num(t):0;if(!(g>=0&&g<=1e5)){z.textContent='Trage eine Zahl ein, zum Beispiel 5.';return}z.textContent='';e.blur();e.defaultValue=e.value;waehle({grenze:g},g?'Grenze gespeichert':'Grenze aufgehoben')});
act('kb.hand',()=>{S.kiHand=KI.stand().bereit;keep();P.go('ki')});

P.mod.ki={oeffne,leiste,karte};
}
