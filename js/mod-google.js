'use strict';
/* Google Kalender: ein Link je Schritt, der dort den fertigen Termin öffnet, dazu die Kalenderdatei für alles auf einmal.
   Es gibt keine Verbindung und keinen Abgleich. Was in Google steht, trägst du dort selbst ein. */
{
const{h,fn,on,opt,sheet,fD,addD,today,clamp,p2,fDw}=P,TZ=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Berlin';
fn({id:'google',gr:'daten',name:'Google Kalender',text:'Öffnet Google Kalender mit dem fertigen Termin für einen Schritt. Du musst ihn dort nur noch speichern.',from:'Google Kalender, Todoist',std:true,view:'google',opts:[
 {id:'wochen',name:'So weit voraus',type:'num',std:8,min:1,max:52,unit:'Wochen'},
 {id:'was',name:'Welche Schritte',type:'wahl',std:'alle',options:{alle:'Alle mit Termin',geplant:'Nur für einen Tag geplante'}},
 {id:'ziel',name:'Ziel und Frist in die Beschreibung schreiben',type:'bool',std:true}]});

/* Der eingeplante Tag geht vor der Frist. Ohne Uhrzeit wird es ein ganztägiger Termin, mit Uhrzeit dauert er so lange wie geschätzt. */
const tag=x=>x.pd||x.e||'';
function linkZu(x){
 const d=tag(x),n=d.replace(/-/g,''),z=x.pd&&/^\d\d:\d\d$/.test(x.pt||'')?+x.pt.slice(0,2)*60+ +x.pt.slice(3):null,dauer=clamp(Math.round((x.h||1)*60),15,480);
 const um=m=>addD(d,Math.floor(m/1440)).replace(/-/g,'')+'T'+p2(Math.floor(m%1440/60))+p2(m%60)+'00';
 const text=opt('google.ziel')?[P.anc(x).map(a=>a.t).reverse().join(' / '),x.e&&x.e!==d?'Fällig bis '+fD(x.e):''].filter(Boolean).join('\n'):'';
 return'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:x.t,dates:z===null?n+'/'+addD(d,1).replace(/-/g,''):um(z)+'/'+um(z+dauer),...(text?{details:text}:{}),...(z===null?{}:{ctz:TZ()})})}
const knopf=(x,t='In Google öffnen',k='b klein')=>h`<a class="${k}" target="_blank" rel="noopener noreferrer" href="${linkZu(x)}" aria-label="${x.t}: in Google Kalender eintragen">${t}</a>`;
P.aktion({fn:'google',id:'gk-link',name:'In Google Kalender eintragen',test:x=>P.isLeaf(x)&&!!tag(x)&&x.st!=='fertig',run:x=>sheet({title:'In Google Kalender eintragen',html:h`<p class="mb">Google öffnet sich mit dem fertigen Termin für „${x.t}“ am ${fD(tag(x))}. Gespeichert ist er erst, wenn du dort auf „Speichern“ tippst.</p>${knopf(x,'Google Kalender öffnen','b pri')}`})});

P.view({id:'google',fn:'google',gr:'heute',name:'Google Kalender',html(){
 const T=today(),bis=addD(T,opt('google.wochen')*7),l=P.open().filter(x=>tag(x)>=T&&tag(x)<=bis&&(opt('google.was')==='alle'||x.pd)).sort((a,b)=>tag(a).localeCompare(tag(b))),n=60;
 return h`<div class="kopf"><h2>Google Kalender</h2></div><div class="gk-weg"><section class="tafel"><h3>Einzeln eintragen</h3><p>Der Knopf neben einem Schritt öffnet Google mit dem fertigen Termin. Du speicherst ihn dort. An Google gehen Titel und Zeit${opt('google.ziel')?', dazu Ziel und Frist':''}, sonst nichts.</p></section>
 ${on('kalenderdatei')?h`<section class="tafel"><h3>Alles auf einmal</h3><p>Die Kalenderdatei enthält alle Termine. In Google Kalender lädst du sie am Rechner unter „Einstellungen“ und „Importieren“, am besten in einen eigenen Kalender. Apple Kalender und Outlook öffnen sie direkt. Spätere Änderungen kommen damit nicht nach.</p><button type="button" class="b klein mt" data-act="dt.ics">Kalenderdatei laden</button></section>`:''}</div>
 <h3 class="gk-h">Die nächsten ${opt('google.wochen')} Wochen</h3>${l.length?h`${l.slice(0,n).map(x=>P.row(x,{wo:true,due:false,nach:h`<span class="gk-z">${fDw(tag(x))}${x.pd&&x.pt?', '+x.pt:''}</span>${knopf(x)}`}))}${l.length>n?h`<p class="mut mt">Dazu ${l.length-n} weitere. Stelle in den Funktionen weniger Wochen ein, um sie einzugrenzen.</p>`:''}`:h`<p class="mut">In dieser Zeit hat kein Schritt einen Termin.</p>`}`}});
P.cmd({fn:'google',name:'Termine in Google Kalender eintragen',run:()=>P.go('google')});
P.mod.google={linkZu};
}
