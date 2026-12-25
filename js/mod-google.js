'use strict';
/* Google Calendar: one link per step that opens the finished event there, plus the calendar file for everything at once.
   There is no connection and no sync. What goes into Google, you add there yourself. */
{
const{h,fn,on,opt,sheet,fD,addD,today,clamp,p2,fDw}=P,TZ=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Berlin';
fn({id:'google',gr:'daten',name:'Google Calendar',text:'Opens Google Calendar with the finished event for a step. You only have to save it there.',from:'Google Calendar, Todoist',std:true,view:'google',opts:[
 {id:'wochen',name:'How far ahead',type:'num',std:8,min:1,max:52,unit:'weeks'},
 {id:'was',name:'Which steps',type:'wahl',std:'alle',options:{alle:'All with a date',geplant:'Only those planned for a day'}},
 {id:'ziel',name:'Write goal and deadline into the description',type:'bool',std:true}]});

/* The planned day comes before the deadline. Without a time it becomes an all-day event, with a time it lasts as long as estimated. */
const tag=x=>x.pd||x.e||'';
function linkZu(x){
 const d=tag(x),n=d.replace(/-/g,''),z=x.pd&&/^\d\d:\d\d$/.test(x.pt||'')?+x.pt.slice(0,2)*60+ +x.pt.slice(3):null,dauer=clamp(Math.round((x.h||1)*60),15,480);
 const um=m=>addD(d,Math.floor(m/1440)).replace(/-/g,'')+'T'+p2(Math.floor(m%1440/60))+p2(m%60)+'00';
 const text=opt('google.ziel')?[P.anc(x).map(a=>a.t).reverse().join(' / '),x.e&&x.e!==d?'Due by '+fD(x.e):''].filter(Boolean).join('\n'):'';
 return'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:x.t,dates:z===null?n+'/'+addD(d,1).replace(/-/g,''):um(z)+'/'+um(z+dauer),...(text?{details:text}:{}),...(z===null?{}:{ctz:TZ()})})}
const knopf=(x,t='Open in Google',k='b klein')=>h`<a class="${k}" target="_blank" rel="noopener noreferrer" href="${linkZu(x)}" aria-label="${x.t}: add to Google Calendar">${t}</a>`;
P.aktion({fn:'google',id:'gk-link',name:'Add to Google Calendar',test:x=>P.isLeaf(x)&&!!tag(x)&&x.st!=='fertig',run:x=>sheet({title:'Add to Google Calendar',html:h`<p class="mb">Google opens with the finished event for “${x.t}” on ${fD(tag(x))}. It is only saved once you tap “Save” there.</p>${knopf(x,'Open Google Calendar','b pri')}`})});

/* On the phone the list comes first, by day, and what it is about folds up below it */
const eng=(l,n)=>{let d='';return h`${l.length?h`<div class="gk-e">${l.slice(0,n).map(x=>{const t=tag(x),neu=t!==d;d=t;return h`${neu?h`<h4 class="hn-tag">${fDw(t)}</h4>`:''}${P.row(x,{wo:true,due:false,where:'google',nach:h`${x.pd&&x.pt?h`<span class="gk-z">${x.pt}</span>`:''}${knopf(x,'','gk-auf')}`})}`})}${l.length>n?h`<p class="mut mt">Plus ${l.length-n} more. Set fewer weeks under Features to narrow them down.</p>`:''}</div>`:h`<p class="mut mt">No step has a date in the next ${opt('google.wochen')} weeks.</p>`}
 <details class="mt" data-auf="gk-wie"${P.auf('gk-wie')}><summary>How this works</summary><p class="mut">The sign next to a step opens Google with the finished event. You save it there. Google receives title and time${opt('google.ziel')?', plus goal and deadline':''}, nothing else.</p></details>
 ${on('kalenderdatei')?h`<details data-auf="gk-datei"${P.auf('gk-datei')}><summary>All dates as one file</summary><p class="mut">Google Calendar loads the file on a computer under “Settings” and “Import &amp; export”, ideally into a calendar of its own. Later changes are not carried over.</p><button type="button" class="b mt" data-act="dt.ics">Download calendar file</button></details>`:''}`};
P.view({id:'google',fn:'google',gr:'heute',name:'Google Calendar',html(){
 const T=today(),bis=addD(T,opt('google.wochen')*7),l=P.open().filter(x=>tag(x)>=T&&tag(x)<=bis&&(opt('google.was')==='alle'||x.pd)).sort((a,b)=>tag(a).localeCompare(tag(b))),n=60;if(P.schmal())return eng(l,n);
 return h`<div class="kopf"><h2>Google Calendar</h2></div><div class="gk-weg"><section class="tafel"><h3>Add one by one</h3><p>The button next to a step opens Google with the finished event. You save it there. Google receives title and time${opt('google.ziel')?', plus goal and deadline':''}, nothing else.</p></section>
 ${on('kalenderdatei')?h`<section class="tafel"><h3>Everything at once</h3><p>The calendar file contains all dates. In Google Calendar, load it on a computer under “Settings” and “Import &amp; export”, ideally into a calendar of its own. Apple Calendar and Outlook open it directly. Later changes are not carried over.</p><button type="button" class="b klein mt" data-act="dt.ics">Download calendar file</button></section>`:''}</div>
 <h3 class="gk-h">${opt('google.wochen')===1?'The next week':`The next ${opt('google.wochen')} weeks`}</h3>${l.length?h`${l.slice(0,n).map(x=>P.row(x,{wo:true,due:false,nach:h`<span class="gk-z">${fDw(tag(x))}${x.pd&&x.pt?', '+x.pt:''}</span>${knopf(x)}`}))}${l.length>n?h`<p class="mut mt">Plus ${l.length-n} more. Set fewer weeks under Features to narrow them down.</p>`:''}`:h`<p class="mut">No step has a date in this period.</p>`}`}});
P.cmd({fn:'google',name:'Add events to Google Calendar',run:()=>P.go('google')});
P.mod.google={linkZu};
}
