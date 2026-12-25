'use strict';
/* Today: day plan, week, time tracking, focus and repeats.
   Day plan       h/<YYYY-MM-DD>     {top:'id id' top steps, fr:'id' do first, st:1 start of day done, ab:1 day ended, tx:'line about the day', en:'1' energy today}
   Time account   t/<id>/<YYYY-MM>   {'05':whole minutes on the 5th}; the sync of two devices adds them up
   Hours          o/std              {w1..w7 hours Mon to Sun (if one is missing: rest spread evenly), ft hours on public holidays, 'f2027-07-05':'2027-07-18|0|Vacation'}
   Running time   o/lauf             {l:'<id> <start ms> <device>[ <pomodoro start ms> <work ms> <break ms> <rounds>]', id, ab}; l counts, id and ab are only a copy
   Logged runs    o/lz               {'<start>-<device>-<logged by>':'<id>|<end ms>|2027-03-10:25,2027-03-11:5|<x by hand or pomodoro as in l>'}, for 30 days, so that two devices never log a minute twice */
{
const{$,$$,h,fn,on,opt,rec,recs,save,patch,today,addD,diffD,wtag,montag,fN,fMin,fP,fD,fDk,fDw,okD,chg,inp,sub,sheet,later,it,kids,anc,root,area,parked,isLeaf,clamp,sum,memo,num,pl,S,keep,AREA,WT,WTL,MON,p2,iso,view}=P;
const G='heute',Z='zeit';
fn({id:'heute',gr:G,name:'Day plan',text:'Shows what counts today: planned, due and left-over steps, checked against your hours.',from:'Things, Todoist, TickTick',std:true,lean:true,view:'heute',opts:[{id:'vorschlaege',name:'Suggestions to fill up',type:'num',min:0,max:10,step:1,std:3,text:'The day plan suggests this many matching steps. 0 turns them off.'},{id:'marke',name:'Report “almost full” from',type:'num',min:50,max:100,step:5,std:80,unit:'%',text:'Share of your hours for the day.'}]});
fn({id:'woche',gr:G,name:'Week plan',text:'Spreads steps over the seven days and shows whether the hours are enough. Fills the week by itself if you like, with a preview.',from:'Sunsama, Tweek',std:true,needs:['heute'],view:'woche',opts:[{id:'annahme',name:'Assumption for steps without an estimate',type:'num',min:.25,max:8,step:.25,std:1,unit:'h',text:'Only used when filling automatically.'},{id:'luft',name:'Leave some room',type:'num',min:0,max:50,step:5,std:10,unit:'%',text:'This share of your hours stays free when filling.'}]});
fn({id:'kapazitaet',gr:G,name:'Hours per weekday',text:'Sets how many hours you have on which day, plus vacation, days off and public holidays.',from:'Sunsama, SkedPal',std:true,go:'hz.std',goName:'Set hours'});
fn({id:'top3',gr:G,name:'Top three',text:'Keeps up to three steps of the day at the very top.',from:'Productivity Planner',std:true,needs:['heute'],opts:[{id:'zahl',name:'How many',type:'num',min:1,max:5,step:1,std:3}]});
fn({id:'wiederholen',gr:G,name:'Repeat',text:'Creates the next date as soon as you complete a repeating step.',from:'Todoist, Things',std:true});
fn({id:'verschoben',gr:G,name:'Spot postponing',text:'Counts how often you postpone a step and asks at the third time whether you want to split it, park it or do it now.',from:'Sunsama, Amazing Marvin',std:true,opts:[{id:'ab',name:'Ask after',type:'num',min:2,max:10,step:1,std:3,unit:'times'},{id:'zaehlt',name:'What counts',type:'wahl',options:{erreicht:'If the old day had already come',jede:'Every postponement to a later day'},std:'erreicht',text:'If you have tracked time for the step since the old day, it does not count.'}]});
fn({id:'tagesstart',gr:G,name:'Start of day',text:'Plans the day in three short steps: sort out leftovers, choose, check against your hours.',from:'Sunsama, Akiflow',needs:['heute']});
fn({id:'feierabend',gr:G,name:'End of day',text:'Settles in the evening what happens to open steps and keeps one line about the day.',from:'Sunsama',needs:['heute'],opts:[{id:'ab',name:'Offer from',type:'num',min:12,max:23,step:1,std:18,unit:'full hour'}]});
fn({id:'frosch',gr:G,name:'Unpleasant first',text:'Marks one step of the day that you do before everything else.',from:'Eat the Frog, Amazing Marvin',needs:['heute']});
fn({id:'zufall',gr:G,name:'Random step',text:'Picks a matching step for you when deciding is hard. Valuable steps come up more often.',from:'Amazing Marvin',needs:['heute']});
fn({id:'nurdrei',gr:G,name:'Show only three',text:'Shows only the next three steps in “Today”. The rest waits behind a button.',from:'Things, user requests',needs:['heute']});
fn({id:'warten',gr:G,name:'Waiting for',text:'Collects steps where you are waiting for someone, with a day to follow up.',from:'Getting Things Done, OmniFocus',needs:['heute']});
fn({id:'timer',gr:Z,name:'Time tracking',text:'Measures the time per step with start and stop, on all devices, and compares it with your estimate.',from:'Toggl Track, Clockify, TickTick',std:true,opts:[{id:'vergessen',name:'Ask after',type:'num',min:1,max:12,step:1,std:4,unit:'h',text:'If the timer runs longer, the planner asks how much of it to log.'}]});
fn({id:'zeiten',gr:Z,name:'Time report',text:'Tracked time by day, week and area, with a list for corrections.',from:'Toggl Track, RescueTime',std:true,needs:['timer'],view:'zeiten'});
fn({id:'pomodoro',gr:Z,name:'Pomodoro',text:'Divides work into fixed sections with breaks. Only the work time is tracked.',from:'Forest, Focus To-Do, TickTick',needs:['timer'],opts:[{id:'arbeit',name:'Work',type:'num',min:5,max:120,step:5,std:25,unit:'min'},{id:'pause',name:'Break',type:'num',min:1,max:60,step:1,std:5,unit:'min'},{id:'runden',name:'Rounds',type:'num',min:1,max:12,step:1,std:4},{id:'lang',name:'Long break afterwards',type:'num',min:0,max:120,step:5,std:15,unit:'min'},{id:'ton',name:'Sound at each change',type:'wahl',options:{aus:'Off',leise:'Quiet',laut:'Loud'},std:'leise',text:'Only sounds on the device where you started.'},{id:'immer',name:'Start every time tracking like this',type:'bool',std:true,text:'Otherwise it has its own action “Start pomodoro”.'}]});
fn({id:'fokus',gr:Z,name:'Focus mode',text:'Shows only one step with its note and the running time, nothing else.',from:'Sunsama, Llama Life',std:true,opts:[{id:'start',name:'Start time on opening',type:'bool',std:false}]});
fn({id:'passtjetzt',gr:Z,name:'What fits now',text:'Finds steps that fit into your free minutes, the best ones first.',from:'Nirvana, Getting Things Done',std:true,needs:['heute']});
fn({id:'energie',gr:Z,name:'Energy',text:'Marks whether a step takes little or much energy, for filtering and choosing.',from:'Nirvana, Everdo'});
fn({id:'zeitbloecke',gr:Z,name:'Time blocks',text:'Puts steps on times of day, with a line for now and a hint when they overlap.',from:'Google Calendar, Akiflow, SkedPal',needs:['heute'],opts:[{id:'von',name:'Day starts at',type:'num',min:0,max:12,step:1,std:6,unit:'full hour'},{id:'bis',name:'Day ends at',type:'num',min:13,max:24,step:1,std:22,unit:'full hour'}]});

/* ==================== Fields ==================== */
/* rc with rn: 'woche' and 2 means every 2 weeks. ra: counted from the day of completion. rv: entry this one came from. rt: wanted day of the month if the month is shorter. */
const RC={tag:'Daily',werktag:'Monday to Friday',woche:'Weekly',monat:'Monthly',jahr:'Yearly'},EN={1:'Low',2:'Medium',3:'High'};
const nur=x=>!x.id||!!x.p&&!kids(x.id).length;
P.field({id:'pd',fn:'heute',type:'date',sec:'Day plan',name:'Planned for',nur,col:true,xl:'Planned'});
P.field({id:'ph',fn:'heute',type:'num',min:0,max:24,step:.25,unit:'h',sec:'Day plan',name:'Part on this day',help:'For large steps of which you only get part done on that day.',nur});
P.field({id:'pt',fn:'zeitbloecke',type:'time',sec:'Day plan',name:'Starts at',nur,col:true,xl:'Time'});
P.field({id:'en',fn:'energie',type:'wahl',options:EN,sec:'Day plan',name:'Energy needed',nur,col:true,xl:'Energy'});
P.field({id:'rc',fn:'wiederholen',type:'wahl',options:RC,sec:'Repeat',name:'Repeat',leer:'Do not repeat',help:'Completing it creates the next date.',nur,col:true,xl:'Repeat'});
P.field({id:'rn',fn:'wiederholen',type:'num',min:1,max:99,step:1,ph:'1',sec:'Repeat',name:'Interval',help:'2 with “Weekly” means every 2 weeks.',nur,xl:'Interval'});
P.field({id:'rb',fn:'wiederholen',type:'date',sec:'Repeat',name:'Repeat until',nur,xl:'Repeat until'});
P.field({id:'ra',fn:'wiederholen',type:'bool',sec:'Repeat',name:'Count from the day of completion',help:'Otherwise the interval counts from the date.',nur,xl:'From completion'});
P.field({id:'rv',fn:'wiederholen',type:'text',max:80,versteckt:true});
P.field({id:'rt',fn:'wiederholen',type:'num',min:1,max:31,versteckt:true});
P.field({id:'vs',fn:'verschoben',type:'num',min:0,max:999,versteckt:true});
P.field({id:'ww',fn:'warten',type:'text',max:120,sec:'Waiting for',name:'Waiting for',ph:'Name or office',nur,col:true,xl:'Waiting for'});
P.field({id:'wd',fn:'warten',type:'date',sec:'Waiting for',name:'Follow up on',nur,col:true,xl:'Follow up on'});

/* ==================== Helpers ==================== */
/* Actions that also come from the command search */
const AK={},act=(n,f)=>{AK[n]=f;P.act(n,f)},leerK=document.createElement('button'),act_=n=>AK[n](leerK);
/* The browser reports closing with a delay. If the next window is already open by then, it must not lose its state, so onClose receives the closed sheet. */
const blatt=o=>{const b=sheet({...o,onClose:()=>o.onClose(b)});return b};
/* Lookup by ids from the data, without inherited keys such as constructor */
const karte=o=>Object.assign(Object.create(null),o),enN=x=>Object.hasOwn(EN,x.en||'')?EN[x.en].toLowerCase():'';
const J=()=>Date.now(),leer=x=>!kids(x.id).length,offen=x=>!!x&&x.st!=='fertig'&&!parked(x),schritt=x=>!!x&&isLeaf(x);
/* Hours: exact for quarters, otherwise one decimal */
const std=v=>fN(v,Number.isInteger(Math.round(v*100)/25)?2:1)+'\u00a0h';
const tagName=D=>{const n=diffD(today(),D);return n===0?'today':n===1?'tomorrow':n===-1?'yesterday':fDw(D)};
const fDl=D=>`${WTL[wtag(D)]}, ${+D.slice(8)} ${MON[+D.slice(5,7)-1]}${D.slice(0,4)===today().slice(0,4)?'':' '+D.slice(0,4)}`;
/* With the year if it is a different one */
const fDj=D=>fDw(D)+(D.slice(0,4)===today().slice(0,4)?'':' '+D.slice(0,4));
const uhrV=ms=>{const d=new Date(ms);return p2(d.getHours())+':'+p2(d.getMinutes())};
const wannT=ms=>{const D=iso(new Date(ms)),n=diffD(D,today());return(n===0?'':n===1?'yesterday, ':fDw(D)+', ')+uhrV(ms)};
const mal=n=>+n===1?'once':+n===2?'twice':n+' times';
const kurz=(t,n=60)=>t.length>n?t.slice(0,n-1).trimEnd()+'…':t;
const minZ=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t||'')?+t.slice(0,2)*60+ +t.slice(3):null,zMin=m=>p2(Math.floor(m/60))+':'+p2(m%60);
/* “90”, “1:30”, “1.5 h”, “1 h 30” in minutes. A number without a unit means minutes, with a decimal point or comma hours. */
const dauer=t=>{t=String(t??'').slice(0,40).replace(/\s+/g,' ').trim().toLowerCase().replace(',','.').slice(0,20);let m=/^(\d{1,2}):([0-5]\d)$/.exec(t);if(m)return+m[1]*60+ +m[2];
 m=/^(\d{1,2}) ?(?:h|hrs?|hours?|std|stunden?) ?(\d{1,2})(?: ?(?:m|mins?|minutes?|minuten?))?$/.exec(t);if(m&&+m[2]<60)return+m[1]*60+ +m[2];
 m=/^(\d{1,4}(?:\.\d{1,2})?) ?(h|hrs?|hours?|std|stunden?|m|mins?|minutes?|minuten?)?$/.exec(t);if(!m)return NaN;return Math.round(+m[1]*(/^[hs]/.test(m[2]||'')||!m[2]&&m[1].includes('.')?60:1))};
const stdMin=m=>Math.floor(m/60)+':'+p2(m%60);
const wartet=x=>!!(x.ww||x.wd)&&on('warten'),blockiert=x=>(P.s.blockiert(x)||[]).length>0;
/* What is left to do, in hours: estimate minus tracked time. 0 means no estimate or already used up. */
const restH=x=>x.h?Math.max(0,x.h-P.s.minuten(x.id)/60):0;
/* Deadlines in words */
const frist=x=>{if(!x.e)return'';const n=diffD(today(),x.e);return n<0?`${pl(-n,'day','days')} overdue`:n===0?'due today':n===1?'due tomorrow':n<7?'due '+WTL[wtag(x.e)]:`by ${x.e.slice(0,4)===today().slice(0,4)?fDk(x.e):fD(x.e)}`};
/* All doable open steps, the best ones first: first the order from “Up next”, then the rest by value */
const machbar=x=>!wartet(x)&&!(x.s&&x.s>today())&&!blockiert(x);
const rang=()=>memo('hz-rang',()=>{const da=new Set(),a=[];for(const x of P.s.naechste()||[]){const y=x&&it(x.id);if(y&&schritt(y)&&offen(y)&&!da.has(y.id)){da.add(y.id);a.push(y)}}
 const r=P.open().filter(x=>!da.has(x.id)).map(x=>[x,P.s.wert(x)]).sort((p,q)=>q[1]-p[1]||(p[0].e||'9999').localeCompare(q[0].e||'9999')||p[0].ord-q[0].ord).map(z=>z[0]);return[...a,...r].filter(machbar)});

/* ==================== Several features, one message ==================== */
let saetze=[],satzT='';
const melde=t=>{saetze.push(t)};
P.hook('ops','',(ops,{label})=>{nachziehen();saetze=[];satzT=label});
P.hook('saved','',()=>{bild=foto();bildRev=P.rev;const l=saetze;saetze=[];if(l.length)P.toast([satzT,...l].filter(Boolean).map(t=>/[.?]$/.test(t)?t:t+'.').join(' '),true)});
/* Undo remembers whole old time accounts. If minutes arrive from another device in the meantime, the remembered states move along, otherwise the minutes would be lost. */
let bild=null,bildRev=-1;
const foto=()=>{const m=new Map();for(const r of recs('t/'))m.set(r.key,rec(r.key));for(const k of['o/lz','o/lauf'])m.set(k,rec(k)||{});return m};
/* If another device has started or stopped, or a logged run was corrected, “Undo” no longer touches the times before that. Otherwise an outdated run would come back or the new one would be lost. */
const zeitFest=()=>{for(const l of[P.undo,P.redo])for(let i=l.length-1;i>=0;i--){l[i].back=l[i].back.filter(([k])=>k!=='o/lauf'&&k!=='o/lz'&&!k.startsWith('t/'));if(!l[i].back.length)l.splice(i,1)}};
function nachziehen(eigen){
 if(P.rev===bildRev)return;const neu=foto(),alt=bild;bild=neu;bildRev=P.rev;if(!alt||!P.undo.length&&!P.redo.length)return;
 if(!eigen&&(alt.get('o/lauf').l||'')!==(neu.get('o/lauf').l||''))return zeitFest();
 for(const k of new Set([...alt.keys(),...neu.keys()])){if(k==='o/lauf')continue;const a=alt.get(k)||{},b=neu.get(k)||{},f=Object.keys({...a,...b}).filter(i=>a[i]!==b[i]);if(!f.length)continue;
  for(const l of[P.undo,P.redo])for(const u of l)for(const z of u.back)if(z[0]===k){const o={...(z[1]||{})};for(const i of f){if(k==='o/lz'){if(b[i]===undefined)delete o[i];else o[i]=b[i]}else{const n=(+o[i]||0)+(+b[i]||0)-(+a[i]||0);if(n>0)o[i]=n;else delete o[i]}}z[1]=Object.keys(o).length?o:null}}}

/* ==================== Hours per day ==================== */
/* Easter Sunday by the Gregorian Easter formula */
const ostern=j=>{const a=j%19,b=Math.floor(j/100),c=j%100,g=Math.floor((b-Math.floor((b+8)/25)+1)/3),k=(19*a+b-Math.floor(b/4)-g+15)%30,m=(32+2*(b%4)+2*Math.floor(c/4)-k-c%4)%7,n=k+m-7*Math.floor((a+11*k+22*m)/451)+114;return`${j}-${p2(Math.floor(n/31))}-${p2(n%31+1)}`};
const feiertag=D=>{const j=D.slice(0,4),o=memo('hz-ft'+j,()=>{const s=ostern(+j);return new Map([[j+'-01-01','New Year’s Day'],[addD(s,-2),'Good Friday'],[addD(s,1),'Easter Monday'],[j+'-05-01','Labor Day'],[addD(s,39),'Ascension Day'],[addD(s,50),'Whit Monday'],[j+'-10-03','German Unity Day'],[j+'-12-25','Christmas Day'],[j+'-12-26','Second Day of Christmas']])});return o.get(D)||''};
const stdD=()=>memo('hz-std',()=>{const r=rec('o/std')||{},w=[],frei=[];let fest=0,offen=0;for(let i=0;i<7;i++){const v=r['w'+(i+1)];if(v===undefined)offen++;else fest+=w[i]=clamp(+v||0,0,24)}
 const rest=offen?Math.max(0,P.cap-fest)/offen:0;for(let i=0;i<7;i++)w[i]??=rest;
 for(const[k,v]of Object.entries(r)){const von=/^f(\d{4}-\d\d-\d\d)$/.exec(k)?.[1];if(!okD(von))continue;const[bis,h,...n]=String(v).split('|');if(okD(bis)&&bis>=von)frei.push({von,bis,h:clamp(num(h),0,24),name:n.join('|').slice(0,60)})}
 frei.sort((a,b)=>diffD(a.von,a.bis)-diffD(b.von,b.bis)||a.von.localeCompare(b.von));return{w,frei,ft:r.ft===undefined?null:clamp(+r.ft||0,0,24),summe:sum(w),eigen:offen<7}});
/* Shortest matching period, then public holiday, then weekday */
const stdAm=D=>{const s=stdD(),a=s.frei.find(z=>D>=z.von&&D<=z.bis);return a?a.h:s.ft!==null&&feiertag(D)?s.ft:s.w[wtag(D)]};
const stdGrund=D=>{if(!on('kapazitaet'))return'';const s=stdD(),a=s.frei.find(z=>D>=z.von&&D<=z.bis);return a?a.name||'day off':s.ft!==null&&feiertag(D)||''};
P.provide('stundenAm','kapazitaet',D=>okD(D)?stdAm(D):undefined);

/* ==================== Time accounts ==================== */
/* Per entry including everything below it, and '' for everything: days ascending with a running sum */
const konten=()=>memo('hz-konten',()=>{const m=new Map(),dazu=(id,d,n)=>{let o=m.get(id);if(!o)m.set(id,o=new Map());o.set(d,(o.get(d)||0)+n)};
 for(const r of recs('t/')){const i=r.id.lastIndexOf('/'),id=r.id.slice(0,i),mo=r.id.slice(i+1);if(i<1)continue;const x=it(id),wer=['',id,...(x?anc(x).map(a=>a.id):[])];
  for(const k in r){const d=mo+'-'+k,n=/^\d\d$/.test(k)&&okD(d)?clamp(Math.round(+r[k]||0),0,1440):0;if(n)for(const w of wer)dazu(w,d,n)}}
 const f=new Map();for(const[id,o]of m){const t=[...o.keys()].sort(),s=[0];for(const d of t)s.push(s[s.length-1]+o.get(d));f.set(id,{t,s})}return f});
const vor=(t,d)=>{let a=0,b=t.length;while(a<b){const m=a+b>>1;t[m]<d?a=m+1:b=m}return a};
const minuten=(id,von,bis)=>{const k=konten().get(id||'');return k?Math.max(0,k.s[vor(k.t,(bis||'9')+'~')]-k.s[vor(k.t,von||'')]):0};
P.provide('minuten','timer',(id,von,bis)=>minuten(id,von,bis));
/* Entries of the time list: one step on one day */
const zeitListe=()=>memo('hz-zl',()=>recs('t/').flatMap(r=>{const i=r.id.lastIndexOf('/'),id=r.id.slice(0,i),mo=r.id.slice(i+1);return i<1?[]:Object.keys(r).filter(k=>/^\d\d$/.test(k)&&okD(mo+'-'+k)&&+r[k]>0).map(k=>({id,d:mo+'-'+k,m:clamp(Math.round(+r[k]),0,1440)}))}).sort((a,b)=>b.d.localeCompare(a.d)||b.m-a.m));

const inOps=(ops,k)=>{for(let i=ops.length-1;i>=0;i--)if(ops[i][0]===k)return ops[i][1];return rec(k)};
const setz=(ops,k,o)=>{const i=ops.findIndex(z=>z[0]===k),n=o&&Object.keys(o).length?o:null;if(i>=0)ops[i]=[k,n];else ops.push([k,n]);return ops};
/* Log or subtract minutes: tage={'2027-03-10':25} */
function buche(ops,id,tage){const je={};for(const d in tage)if(okD(d)&&tage[d])(je[d.slice(0,7)]??={})[d.slice(8)]=tage[d];
 for(const mo in je){const k=`t/${id}/${mo}`,o={...inOps(ops,k)};for(const t in je[mo]){const n=clamp(Math.round((+o[t]||0)+je[mo][t]),0,1440);if(n)o[t]=n;else delete o[t]}setz(ops,k,o)}return ops}
/* Spread pieces of time [[from,to]] in ms over days. The running total is rounded: Together the days always give the rounded total time. */
function verteile(stuecke){const r={};let s=0,alt=0;for(const[von,bis]of stuecke)for(let a=von,i=0;a<bis&&i<400;i++){const t=new Date(a),e=Math.min(bis,new Date(t.getFullYear(),t.getMonth(),t.getDate()+1).getTime());s+=e-a;const n=Math.round(s/6e4),d=iso(t);if(n>alt)r[d]=(r[d]||0)+n-alt;alt=n;a=e}return r}

/* ==================== Running time ==================== */
const ich=()=>{if(!/^[a-z0-9]{5}$/.test(S.hzG||'')){S.hzG=Math.random().toString(36).slice(2,7).padEnd(5,'0');keep()}return S.hzG};
const pomoL=a=>{const[pa,pw,pk,pr]=a.map(Number);return pa>1e12&&pa<1e14&&pw>=6e4&&pr>=1&&pr<=50?{pa,pw,pk:pk>0?pk:0,pr:Math.round(pr)}:null};
const lies=l=>{const t=String(l||'').split(' '),ab=+t[1];if(!/^[A-Za-z0-9_-]{1,80}$/.test(t[0])||!(ab>1e12&&ab<1e14))return null;
 const dev=/^[a-z0-9]{1,8}$/.test(t[2]||'')?t[2]:'x';return{id:t[0],ab,dev,k:ab.toString(36)+'-'+dev,l:String(l),p:pomoL(t.slice(3))}};
const lauf=()=>{const r=rec('o/lauf');return r?lies(r.l||`${r.id} ${r.ab}`):null};
const laeuft=()=>on('timer')&&P.loaded?lauf():null;
const schreib=(id,ab,dev,p)=>({id,ab,l:[id,ab,dev,...(p?[p.pa,p.pw,p.pk,p.pr]:[])].join(' ')});
/* Runs already logged by all devices */
const spaeter=(a,b)=>a.ab-b.ab||(a.k<b.k?-1:a.k>b.k?1:0);
const lzL=()=>memo('hz-lz',()=>Object.entries(rec('o/lz')||{}).map(([key,v])=>{const[a,dev,von]=key.split('-'),[id,ende,tage,art='']=String(v).split('|'),ab=parseInt(a,36),gut=+ende>=ab&&+ende<ab+31*864e5,tg={};for(const z of(tage||'').split(',')){const[d,n]=z.split(':');if(okD(d)&&+n>0)tg[d]=+n}
 return{key,k:a+'-'+dev,ab,von,id,ende:gut?+ende:ab,tg,m:sum(Object.values(tg)),fest:art==='x'||!gut,p:art.includes(' ')?pomoL(art.split(' ')):null}}).filter(z=>z.ab>1e12).sort(spaeter));
const eintrag=(l,ende,tg)=>[l.id,Math.round(ende),Object.entries(tg).map(([d,n])=>d+':'+n).join(','),l.fest?'x':l.p?[l.p.pa,l.p.pw,l.p.pk,l.p.pr].join(' '):''].join('|');
/* Worked pieces up to the time t, without the breaks for a pomodoro */
const roh=(l,t)=>{if(!l.p)return t>l.ab?[[l.ab,t]]:[];const{pa,pw,pk,pr}=l.p,r=[];for(let i=0;i<pr;i++){const a=Math.max(l.ab,pa+i*(pw+pk)),b=Math.min(t,pa+i*(pw+pk)+pw);if(b>a)r.push([a,b])}return r};
/* People do one thing after another. If timers ran side by side on two devices without sync, the shared piece counts only once, for the one started later, even if it is still running. */
const spaetere=l=>{const r=[],a=lzL(),j=lauf();if(l.fest)return r;for(let i=a.length-1;i>=0&&spaeter(a[i],l)>0;i--)if(a[i].ende>a[i].ab)r.push(a[i]);if(j&&spaeter(j,l)>0)r.push({...j,von:j.dev,ende:1e14});return r};
const stuecke=(l,t)=>spaetere(l).reduce((r,z)=>r.flatMap(([a,b])=>z.ende<=a||z.ab>=b?[[a,b]]:[[a,z.ab],[z.ende,b]].filter(([p,q])=>q>p)),roh(l,t));
const arbeit=(l,t)=>sum(stuecke(l,t),([a,b])=>b-a);
/* Where is the pomodoro? Always calculated from the clock, never counted, so it is still right after the device wakes up. */
const phase=(l,t)=>{const{pa,pw,pk,pr}=l.p,z=pw+pk,ende=pa+(pr-1)*z+pw;if(t>=ende)return{art:'ende',n:pr,von:pr,rest:0,ende};const i=Math.max(0,Math.floor((t-pa)/z)),q=t-pa-i*z;return q<pw?{art:'arbeit',n:i+1,von:pr,rest:pw-q,ende}:{art:'pause',n:i+1,von:pr,rest:z-q,ende}};
const lang=(l,t)=>arbeit(l,t)>opt('timer.vergessen')*36e5,zuLang=l=>lang(l,J())&&!(S.hzOk&&S.hzOk.k===l.k&&S.hzOk.bis>J());
const name=id=>kurz(it(id)?.t||'Deleted step');
/* End and log a run. danach: what runs instead */
function schliesse(ops,l,bis,danach=null){
 const tg=verteile(stuecke(l,bis)),lz={...inOps(ops,'o/lz')},grenze=J()-30*864e5;for(const k in lz)if(!(parseInt(k,36)>grenze))delete lz[k];
 buche(ops,l.id,tg);lz[l.k+'-'+ich()]=eintrag(l,bis,tg);setz(ops,'o/lz',lz);setz(ops,'o/lauf',danach);return sum(Object.values(tg))}
const pomo=t=>({pa:t,pw:opt('pomodoro.arbeit')*6e4,pk:opt('pomodoro.pause')*6e4,pr:opt('pomodoro.runden')});
/* o.pomo: true with, false without pomodoro. If not given, the setting decides, and a running pomodoro continues when switching. */
function starte(id,o={}){
 const x=it(id),l=laeuft(),t=Math.min(J(),+o.ab||J());if(!x||!P.rw||!on('timer')||!/^[\w-]{1,80}$/.test(id)||!leer(x)||!offen(x)||l?.id===id&&o.pomo===undefined)return false;
 if(l&&zuLang(l)){frage(l,()=>starte(id,o));return false}
 const ops=[],p=!on('pomodoro')||o.pomo===false?null:l?.p&&phase(l,t).art!=='ende'&&!o.pomo?l.p:o.pomo||opt('pomodoro.immer')?pomo(t):null,neu=schreib(id,t,ich(),p),m=l?schliesse(ops,l,t,neu):0;
 if(!l)ops.push(['o/lauf',neu]);if(x.st==='offen')ops.push([id,{...x,st:'laeuft'}]);if(p)tonAn();if(S.hzPz){S.hzPz=null;keep()}
 return save(ops,`${p?'Pomodoro running':'Timer running'} for “${kurz(x.t,40)}”${m?`. Logged ${fMin(m)} for “${kurz(name(l.id),40)}”`:''}`)}
function stoppe(bis){const l=laeuft(),t=Math.max(l?.ab||0,Math.min(J(),+bis||J()));if(!l||!P.rw)return;if(!bis&&zuLang(l)){frage(l);return}const ops=[],m=schliesse(ops,l,t);save(ops,m?`Logged ${fMin(m)} for “${name(l.id)}”`:'Stopped. Less than half a minute, nothing logged.')}
act('hz.zeit',b=>{const l=laeuft();l&&l.id===b.dataset.id?stoppe():starte(b.dataset.id)});
act('hz.stopp',()=>stoppe());
act('hz.fertig',b=>{const x=it(b.dataset.id);if(x&&offen(x))patch(x.id,{st:'fertig'},'Done')});
act('hz.auf',b=>P.openEd(b.dataset.id));
/* Completing, parking or deleting the running step stops it too. A forgotten timer is not logged without asking. */
P.hook('ops','timer',ops=>{const l=laeuft(),z=l&&ops.find(([k])=>k===l.id);if(!z||ops.some(([k])=>k==='o/lauf'))return;const n=z[1],v=it(l.id);
 if(n&&(!v||n.st===v.st||n.st!=='fertig'&&n.st!=='geparkt'))return;if(zuLang(l)){melde('Its timer ran for a very long time. Check it in the bar below');return}
 const m=schliesse(ops,l,J());if(m)melde(fMin(m)+' logged')});
/* Remember the own run, to notice when another device replaces it */
P.hook('saved','timer',ops=>{if(!ops.some(([k])=>k==='o/lauf'))return;const l=lauf(),n=l&&l.dev===ich()?l.l:'';if((S.hzL||'')!==n){S.hzL=n;keep()}});

/* ---- Sync of two devices ---- */
const gefragt=new Set(),still={quiet:true,undo:true};
/* Logging without a step of its own in “Undo”: The remembered states move along, as with another device */
const stumm=ops=>{const vorher=foto();save(ops,'',still);bild=vorher;bildRev=-1;nachziehen(true)};
/* Correct a logged run */
const berichtige=(z,tg,weg=false)=>{const ops=[],lz={...rec('o/lz')},diff={};for(const d of new Set([...Object.keys(tg),...Object.keys(z.tg)]))diff[d]=(tg[d]||0)-(z.tg[d]||0);buche(ops,z.id,diff);if(weg)delete lz[z.key];else lz[z.key]=eintrag(z,z.ende,tg);setz(ops,'o/lz',lz);
 zeitFest();save(ops,'',{...still,raw:true})};
/* Only the device that logged it corrects it, otherwise both would subtract. If it stays silent for two days, the other one steps in, after four days any device does. */
const darf=(z,sonst)=>z.von===ich()||J()-z.ende>(sonst===ich()?2:4)*864e5;
/* Logged runs that now overlap with a run started later, or no longer do */
const schief=()=>memo('hz-schief',()=>lzL().filter(z=>!z.fest).map(z=>({z,tg:verteile(stuecke(z,z.ende))})).filter(o=>sum(Object.values(o.tg))!==o.z.m));
function pruefeLaeufe(){
 if(!P.rw||!on('timer'))return;const ihr=lzL(),je=new Map();for(const z of ihr)je.set(z.k,[...(je.get(z.k)||[]),z]);
 /* Stopped twice: The earlier stop counts. The other device takes its minutes back. */
 for(const l of je.values()){if(l.length<2)continue;l.sort((a,b)=>+(b.m>0)-+(a.m>0)||a.ende-b.ende||(a.von<b.von?-1:1));
  for(const z of l.slice(1))if(darf(z,l[0].von)){berichtige(z,{},true);return}}
 /* Ran side by side */
 for(const{z,tg}of schief()){if(!darf(z,spaetere(z).find(y=>y.ab<z.ende)?.von))continue;const n=z.m-sum(Object.values(tg));
  berichtige(z,tg);if(n>0)P.toast(`Timers ran side by side on two devices. ${fMin(n)} for “${name(z.id)}” is not counted twice.`);return}
 /* My run is gone but not logged anywhere: Both devices started without sync. */
 const mein=S.hzL&&lies(S.hzL),r=lauf();if(!mein||r?.k===mein.k)return;const weg=()=>{S.hzL='';keep()};
 if(je.has(mein.k)||J()-mein.ab>29*864e5||!it(mein.id))return weg();
 /* It ends where the next one began, just as it would have been with a connection */
 const ops=[],bis=[...ihr,...(r?[r]:[])].filter(z=>spaeter(z,mein)>0).map(z=>z.ab).sort((a,b)=>a-b)[0];
 if(bis&&lang(mein,bis)){if(!gefragt.has(mein.k)&&!$('dialog[open]')){gefragt.add(mein.k);frage(mein,null,bis)}return}
 if(bis){const m=schliesse(ops,mein,bis,rec('o/lauf'));weg();stumm(ops);P.toast(r?`“${name(r.id)}” is now running on another device. Logged ${fMin(m)} for “${name(mein.id)}”.`:`Logged ${fMin(m)} for “${name(mein.id)}” afterwards.`);return}
 /* There is no later one: Mine keeps running, the other one ends where mine began. If the other one had been forgotten, its own device asks. */
 const auf=schreib(mein.id,mein.ab,mein.dev,mein.p);if(!r||lang(r,mein.ab)){stumm([['o/lauf',auf]]);return}
 const m=schliesse(ops,r,mein.ab,auf);stumm(ops);P.toast(`“${name(mein.id)}” keeps running. Logged ${fMin(m)} for “${name(r.id)}” from the other device.`)}
P.hook('draw','',()=>{nachziehen();pruefeLaeufe();tick()});

/* ---- Ran too long: ask how much of it to log ---- bis: start of the run on another device that replaced this one */
function frage(l,danach,bis=0){
 const x=it(l.id),ganz=Math.round(arbeit(l,bis||J())/6e4),est=x&&x.h?Math.round(x.h*60-P.s.minuten(x.id)):0,wahl=[];if(est>0&&est<ganz)wahl.push([est,'As much as estimated',est]);wahl.push([ganz,'Log everything','alles']);
 const b=sheet({title:'How much of it should be logged?',cls:'hz-frage',html:h`<p>${bis?h`The timer for “${name(l.id)}” kept running on this device although a new one had already started on another device. From its start (${wannT(l.ab)}) until then it ran for ${fMin(ganz)}.`:h`The timer for “${name(l.id)}” has been running since ${wannT(l.ab)}, that is ${fMin(ganz)}.`}</p>
 <div class="hz-wahl mt">${wahl.map(([m,t,w])=>h`<button type="button" class="b" data-act="hz.fbuch" data-w="${w}"><span>${t}</span><b>${fMin(m)}</b></button>`)}</div>
 <form data-sub="hz.feigen" class="hz-eigen"><label class="fe"><span>Other duration</span><input class="f" name="d" maxlength="12" placeholder="1:30" autocomplete="off" aria-describedby="hz-fh"></label><button class="b">Log</button><small class="mut" id="hz-fh">For example 90, 1:30 or 1.5\u00a0h. It counts from the start.</small><p class="bad" role="alert" data-fehler></p></form>
 <div class="row mt"><button type="button" class="b" data-act="hz.fbuch" data-w="0">Log nothing</button>${bis?'':h`<button type="button" class="b" data-act="hz.fweiter">Correct, keep running</button>`}</div>`});
 b.el.hz={l,danach,ganz,bis}}
function fragBuch(d,m){const{l,danach,bis}=d.hz;d.close();if(bis?lzL().some(z=>z.k===l.k):lauf()?.k!==l.k){P.toast('The timer has been stopped on another device in the meantime.');return}
 const ops=[],auf=bis?rec('o/lauf'):null,n=m==='alles'?schliesse(ops,l,bis||J(),auf):schliesse(ops,{...l,p:null,fest:true},l.ab+m*6e4,auf);if(bis){S.hzL='';keep()}save(ops,n?`Logged ${fMin(n)} for “${name(l.id)}”`:'Nothing logged');danach?.()}
act('hz.fbuch',b=>fragBuch(b.closest('dialog'),b.dataset.w==='alles'?'alles':+b.dataset.w));
sub('hz.feigen',f=>{const d=f.closest('dialog'),m=dauer(f.elements.d.value),e=$('[data-fehler]',f);if(!(m>0)){e.textContent='Please enter a duration such as 90, 1:30 or 1.5 h.';return}if(m>d.hz.ganz){e.textContent=`The timer did not run that long. At most ${fMin(d.hz.ganz)}.`;return}fragBuch(d,m)});
const passt=l=>{S.hzOk={k:l.k,bis:J()+opt('timer.vergessen')*36e5};keep();later()};
act('hz.fweiter',b=>{const d=b.closest('dialog');passt(d.hz.l);d.close()});
act('hz.fok',()=>{const l=laeuft();if(l)passt(l)});act('hz.fpruef',()=>{const l=laeuft();if(l)frage(l)});

/* ---- Clock ---- One tick per second only updates the display. All calculations use the clock time. */
const uhrT=ms=>{const s=Math.max(0,Math.floor(ms/1000)),m=Math.floor(s/60),u=Math.floor(m/60);return u?`${u}:${p2(m%60)}:${p2(s%60)}`:`${m}:${p2(s%60)}`};
const TITEL=document.title;let stand='',titelAn=false;
const uhrWert=(art,l,t)=>art==='pz'?uhrT(Math.max(0,(S.hzPz?.bis||0)-t)):!l?'':art==='rest'&&l.p?uhrT(Math.ceil(phase(l,t).rest/1000)*1000):uhrT(arbeit(l,t));
const pzAn=()=>on('pomodoro')&&S.hzPz&&S.hzPz.bis>J()?S.hzPz:null;
function tick(){
 const l=laeuft(),t=J(),ph=l?.p&&phase(l,t);
 if(ph&&ph.art==='ende'&&P.rw&&(l.dev===ich()||t>ph.ende+9e4)){const ops=[],m=schliesse(ops,l,ph.ende),lang=opt('pomodoro.lang');if(l.dev===ich()&&lang&&t<ph.ende+lang*6e4){S.hzPz={bis:ph.ende+lang*6e4,id:l.id};keep()}tonL=[];tonP=null;stumm(ops);P.toast(`${ph.von===1?'The round is':`${ph.von} rounds are`} over. ${m?fMin(m)+' logged for “'+name(l.id)+'”.':''}`);return}
 for(const e of $$('[data-hz-uhr]')){const v=uhrWert(e.dataset.hzUhr,l,t);if(e.textContent!==v)e.textContent=v}
 for(const e of $$('[data-hz-jetzt]')){const y=Math.round((jetztM()/60- +e.dataset.hzJetzt)*pxh())+'px';if(e.style.top!==y)e.style.top=y}
 if(l){document.title=uhrWert(ph?'rest':'',l,t)+' '+TITEL;titelAn=true}else if(titelAn){document.title=TITEL;titelAn=false}
 const n=l?l.k+(ph?ph.art+ph.n:'')+(zuLang(l)?'?':''):pzAn()?'pz':'';if(n!==stand){const w=stand&&l&&ph&&stand.startsWith(l.k);stand=n;if(w)wechsel(ph);later()}
 if(l?.p)tonPlan(l,t)}
setInterval(tick,1000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')tick()});
const wechsel=ph=>P.toast(ph.art==='pause'?`Break, ${pl(Math.max(1,Math.round(ph.rest/6e4)),'minute','minutes')}.`:`Round ${ph.n} of ${ph.von} begins.`);

/* ---- Sound ---- Generated, not loaded. The tones are placed on the audio clock in advance so that they come on time in the background too. */
let ac=null,tonL=[],tonP=null;
const tonStark=()=>on('pomodoro')?{leise:.05,laut:.22}[opt('pomodoro.ton')]||0:0;
function tonAn(){if(!tonStark())return;try{ac=ac||new AudioContext();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch(_){ac=null}}
const tonWeg=()=>{for(const o of tonL)try{o.stop();o.disconnect()}catch(_){}tonL=[];tonP=null};
function klang(wann,tief){for(const[i,f]of(tief?[660,440]:[523,784]).entries()){const o=ac.createOscillator(),g=ac.createGain(),a=wann+i*.28;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(tonStark(),a+.03);g.gain.exponentialRampToValueAtTime(.0005,a+.55);o.connect(g).connect(ac.destination);o.start(a);o.stop(a+.6);tonL.push(o)}}
/* The audio clock stops while the device sleeps. If it is off afterwards, the tones are placed again. */
function tonPlan(l,t){
 if(!ac||l.dev!==ich()||!tonStark()||ac.state!=='running')return;const b=ac.currentTime-t/1000;if(tonP&&tonP.l===l.l&&Math.abs(tonP.b-b)<2)return;
 tonWeg();tonP={l:l.l,b};const{pa,pw,pk,pr}=l.p;for(let i=0;i<pr;i++)for(const[z,tief]of[[pa+i*(pw+pk)+pw,true],...(i<pr-1&&pk?[[pa+(i+1)*(pw+pk),false]]:[])])if(z>t+300)klang(z/1000+b,tief)}
P.hook('saved','timer',ops=>{if(tonL.length&&ops.some(([k])=>k==='o/lauf')&&!lauf()?.p)tonWeg()});
act('hz.pzu',()=>{S.hzPz=null;keep();later()});
/* Skip a break: log the work so far, the next round begins now */
act('hz.pweiter',()=>{const l=laeuft(),t=J(),ph=l?.p&&phase(l,t);if(!ph||ph.art!=='pause')return;const ops=[],p={...l.p,pa:t-ph.n*(l.p.pw+l.p.pk)};schliesse(ops,l,t,schreib(l.id,t,ich(),p));tonAn();tonWeg();save(ops,'Break skipped')});

/* ---- Floating bar ---- */
P.slot('schwebend','timer',()=>{
 const l=laeuft(),t=J(),z=pzAn();
 if(!l){if(!z)return'';const x=it(z.id);return h`<section class="hz-lauf" aria-label="Long break"><div class="hz-lt"><b>Long break</b><small><span data-hz-uhr="pz">${uhrWert('pz',null,t)}</span> left</small></div>${x&&offen(x)?h`<button type="button" class="b klein" data-act="hz.zeit" data-id="${x.id}">Continue</button>`:''}<button type="button" class="b klein" data-act="hz.pzu">Close</button></section>`}
 const x=it(l.id),lang=zuLang(l),ph=l.p&&phase(l,t),kn=(a,n,c='')=>h`<button type="button" class="b klein ${c}" data-act="${a}" data-id="${l.id}" data-k="${a}l">${n}</button>`;
 return h`<section class="hz-lauf${lang?' frage':''}${ph&&ph.art==='pause'?' pause':''}"${x?h` style="${P.col(x)}"`:''} aria-label="Running time">
 ${lang?h`<div class="hz-lt"><b>${name(l.id)}</b><small>running since ${wannT(l.ab)}. Is that right?</small></div><span class="hz-lk">${kn('hz.fpruef','Check','pri')}${kn('hz.fok','Yes')}</span>`
 :h`<button type="button" class="hz-lt" data-act="${x&&on('fokus')?'hz.fokus':'hz.auf'}" data-id="${l.id}" data-k="hzlt" aria-label="${x&&on('fokus')?'Open focus: ':''}${name(l.id)}"${x?'':h` disabled`}><b>${name(l.id)}</b><small>${!ph?'Timer running':ph.art==='pause'?`Break after round ${ph.n} of ${ph.von}`:`Round ${ph.n} of ${ph.von}`}</small></button><span class="hz-uhr" role="timer" data-hz-uhr="${ph?'rest':'lauf'}">${uhrWert(ph?'rest':'lauf',l,t)}</span><span class="hz-lk">${ph&&ph.art==='pause'?kn('hz.pweiter','Continue'):''}${kn('hz.stopp','Stop')}${x&&offen(x)?kn('hz.fertig','Done','pri'):''}</span>`}</section>`});

/* ==================== Adding and correcting time ==================== */
const zeitTest=x=>on('timer')&&!!x&&leer(x);
async function nachtrag(id,d){
 if(!id){const r=await P.pick({title:'What did you work on?',filter:x=>leer(x)&&!!x.p});if(!r?.length)return;id=r[0]}
 const x=it(id);if(!zeitTest(x))return;
 const w=await P.form({title:'Add time',text:x.t,ok:'Log',values:{d:d||today()},fields:[{id:'m',name:'Duration',type:'text',max:12,ph:'1:30',pflicht:true,help:'For example 90, 1:30 or 1.5\u00a0h.'},{id:'d',name:'Day',type:'date',pflicht:true}],
  check:w=>{const m=dauer(w.m);return!(m>0)?'Please enter a duration such as 90, 1:30 or 1.5 h.':w.d>today()?'That day is in the future.':minuten(id,w.d,w.d)+m>1440?'A day has at most 24 hours.':''}});
 if(w){const m=dauer(w.m);save(buche([],id,{[w.d]:m}),`Logged ${fMin(m)} for ${tagName(w.d)}`)}}
act('hz.nach',b=>nachtrag(b.dataset.id||'',b.dataset.d));
/* The value of one day: change it, move it to another day or step, delete it */
let kB=null;
/* The sync of two devices no longer touches what you correct by hand */
const festhalten=(ops,id,d)=>{const l=lzL().filter(z=>z.id===id&&z.tg[d]&&!z.fest);if(l.length)setz(ops,'o/lz',{...inOps(ops,'o/lz'),...Object.fromEntries(l.map(z=>[z.key,eintrag({...z,fest:true},z.ende,z.tg)]))});return ops};
const korHtml=z=>{const x=it(z.neu);return h`<form data-sub="hz.kor" class="gitter"><p class="wide">${x?x.t:'Deleted step'}</p>
 <label class="fe"><span>Duration</span><input class="f" name="m" maxlength="12" value="${z.mt}" data-inp="hz.kfeld" autocomplete="off"><small>For example 90, 1:30 or 1.5\u00a0h.</small></label><label class="fe"><span>Day</span><input class="f" type="date" name="d" value="${z.nd}" max="${today()}" data-inp="hz.kfeld"></label>
 <p class="wide bad" role="alert" data-fehler></p><div class="wide row"><button class="b pri">Save</button><button type="button" class="b" data-act="hz.kwer">Other step</button><button type="button" class="b bad" data-act="hz.kweg">Delete</button></div></form>`};
act('hz.korr',b=>{const id=b.dataset.id,d=b.dataset.d,m=minutenAm(id,d);if(!m)return;const z={id,d,m,neu:id,mt:stdMin(m),nd:d};kB=blatt({title:'Correct time',html:korHtml(z),onClose:b=>{if(kB===b)kB=null}});kB.z=z});
const minutenAm=(id,d)=>clamp(Math.round(+rec(`t/${id}/${d.slice(0,7)}`)?.[d.slice(8)]||0),0,1440);
inp('hz.kfeld',e=>{if(kB)kB.z[e.name==='m'?'mt':'nd']=e.value});
act('hz.kwer',async()=>{const b=kB,z=b?.z;if(!z)return;const r=await P.pick({title:'Which step does this time belong to?',filter:x=>leer(x)&&!!x.p,sel:[z.neu]});if(r?.length&&kB===b){z.neu=r[0];b.set(korHtml(z))}});
sub('hz.kor',f=>{const z=kB?.z;if(!z)return;const m=dauer(z.mt),e=$('[data-fehler]',f),um=z.neu!==z.id||z.nd!==z.d;e.textContent=!(m>=0)?'Please enter a duration such as 90, 1:30 or 1.5 h.':!okD(z.nd)||z.nd>today()?'Please choose a day up to today.':(um?minutenAm(z.neu,z.nd):0)+m>1440?'A day has at most 24 hours.':'';if(e.textContent)return;
 const ops=buche([],z.id,{[z.d]:-minutenAm(z.id,z.d)});buche(ops,z.neu,{[z.nd]:m});festhalten(ops,z.id,z.d);kB.close();save(ops,'Time corrected')});
act('hz.kweg',()=>{const z=kB?.z;if(!z)return;kB.close();save(festhalten(buche([],z.id,{[z.d]:-minutenAm(z.id,z.d)}),z.id,z.d),`${fMin(z.m)} deleted`)});

/* ==================== Repeat ==================== */
const abstand=x=>clamp(Math.round(+x.rn||1),1,99);
const rcText=x=>{if(!Object.hasOwn(RC,x.rc||''))return'';const n=abstand(x);return(x.rc==='werktag'?'Monday to Friday':n===1?{tag:'daily',woche:'weekly',monat:'monthly',jahr:'yearly'}[x.rc]:`every ${n} ${{tag:'days',woche:'weeks',monat:'months',jahr:'years'}[x.rc]}`)+(x.ra&&x.rc!=='werktag'?' after completion':'')};
const dimV=v=>P.dim(+v.slice(0,4),+v.slice(5,7));
const plusM=(v,n,tag)=>{const m=+v.slice(0,4)*12+ +v.slice(5,7)-1+n,k=`${Math.floor(m/12)}-${p2(m%12+1)}-`;return k+p2(Math.min(tag,dimV(k+'01')))};
/* Next date, counted from b, always after the day t. rt remembers the wanted day of the month: 31 Jan, 28 Feb, 31 Mar. */
function folge(x,b,t){
 const n=abstand(x);if(x.rc==='werktag'){let d=addD(b>t?b:t,1);while(wtag(d)>4)d=addD(d,1);return{e:d,rt:0}}
 if(x.rc==='tag'||x.rc==='woche'){const s=n*(x.rc==='woche'?7:1);return{e:addD(b,Math.max(1,Math.floor(diffD(b,t)/s)+1)*s),rt:0}}
 if(x.rc!=='monat'&&x.rc!=='jahr')return null;
 const s=n*(x.rc==='jahr'?12:1),tb=+b.slice(8),tag=tb===dimV(b)&&+x.rt>tb?+x.rt:tb;let k=Math.max(1,Math.floor(((+t.slice(0,4)-+b.slice(0,4))*12+ +t.slice(5,7)-+b.slice(5,7))/s)),d=plusM(b,k*s,tag);
 while(d<=t)d=plusM(b,++k*s,tag);return{e:d,rt:tag>+d.slice(8)?tag:0}}
/* The entry for the next date. Its id depends only on series and date, so that two devices create the same one and not two. */
function naechster(x,t){
 const f=folge(x,x.ra?t:x.e||x.pd||t,t);if(!f||x.rb&&f.e>x.rb)return null;const anker=x.e||x.pd||'',um=anker?diffD(anker,f.e):0;
 const c={...x,st:'offen',d:'',e0:'',vs:'',ww:'',wd:'',u:0,q:'eigen',rv:x.id,rt:f.rt||'',e:x.e||!x.pd?f.e:'',s:x.s&&anker?addD(x.s,um):'',pd:'',cl:clNeu(x.cl)};
 if(x.pd&&(!x.e||x.pt)){const p=addD(x.pd,um);if(p>t)c.pd=p}if(!c.pd)c.ph=c.pt='';
 c.id=x.id.replace(/-r\d{8}$/,'').slice(0,70)+'-r'+f.e.replace(/-/g,'');return c}
/* Checklist, one item per line: “[x] text” or “[ ] text”. The field belongs to the module mod-controls.js. */
const clLies=v=>String(v||'').split('\n').slice(0,200).map(z=>{const m=/^ *(?:[-*+] )?\[([ xX])\] ?(.*)$/.exec(z);return m?{an:m[1]!==' ',t:m[2].trim()}:{an:false,t:z.trim()}}).filter(z=>z.t);
const clText=l=>l.map(z=>(z.an?'[x] ':'[ ] ')+z.t).join('\n');
const clNeu=v=>v?clText(clLies(v).map(z=>({...z,an:false}))):'';
const folgeVon=()=>memo('hz-rv',()=>{const m=new Map();for(const x of P.items())if(x.rv)m.set(x.rv,x);return m});
/* Is something above it already done, being completed right now or deleted? Then the series ends. */
const obenZu=(x,ops)=>{let p=x.p;for(let i=0;p&&i<9;i++){const o=ops.find(z=>z[0]===p),y=o?o[1]:it(p);if(!y||y.st==='fertig')return true;p=y.p}return false};
P.hook('ops','wiederholen',ops=>{
 const dazu=[];for(const[k,n]of[...ops]){if(k.includes('/')||!n)continue;const v=it(k);if(!v)continue;
  if(n.st==='fertig'&&v.st!=='fertig'){
   if(!Object.hasOwn(RC,n.rc||'')||!n.p||kids(k).length||folgeVon().has(k)||obenZu(n,ops))continue;const c=naechster({...n,id:k},n.d||today());
   if(!c){melde('That was the last date of the series');continue}if(it(c.id)||ops.some(z=>z[0]===c.id))continue;const{id,...d}=c;dazu.push(P.neu({...d,id}));melde('Next date: '+fDj(c.e||c.pd))}
  else if(v.st==='fertig'&&n.st!=='fertig'){const s=folgeVon().get(k);if(s&&s.st==='offen'&&!s.vs&&!kids(s.id).length&&s.t===v.t&&s.n===v.n&&s.h===v.h&&s.id.endsWith('-r'+(s.e||s.pd||'').replace(/-/g,''))&&!P.s.minuten(s.id)&&!ops.some(z=>z[0]===s.id)){dazu.push([s.id,null]);melde('The next date has been removed again')}}}
 return dazu});
P.hook('pruefen','wiederholen',x=>x.rc&&x.rb&&(x.e||x.pd)&&x.rb<(x.e||x.pd)?'“Repeat until” is before the date. Please change one of them.':'');
P.badge('wiederholen',(x,wo)=>x.rc&&x.st!=='fertig'&&wo!=='knapp'&&leer(x)?h`<span class="mk" data-tip="Completing it creates the next date.">${rcText(x)}</span>`:'');

/* ==================== Postponing ==================== */
/* Which old day was moved back? Planning an overdue step for today does not count. */
const verlegt=(v,n,T,jede)=>{const a=v.pd||'',b=n.pd||'';if(a!==b){if(a?b>a&&(jede||a<=T):v.e&&b>v.e&&b>T&&(jede||v.e<=T))return a||v.e}return v.e&&n.e>v.e&&(jede||v.e<=T)?v.e:''};
let gezaehlt=[];
P.hook('ops','verschoben',ops=>{const T=today(),jede=opt('verschoben.zaehlt')==='jede';gezaehlt=[];
 for(const[k,n]of ops){if(k.includes('/')||!n)continue;const v=it(k);if(!v||v.st==='fertig'||n.st==='fertig'||!n.p||kids(k).length||(+n.vs||0)!==(+v.vs||0))continue;
  if(n.st==='geparkt'){if(v.st!=='geparkt')n.vs='';continue}const alt=verlegt(v,n,T,jede);if(!alt||P.s.minuten(k,alt,T)>0||laeuft()?.id===k)continue;n.vs=(+v.vs||0)+1;gezaehlt.push(k)}});
P.hook('saved','verschoben',()=>{const l=gezaehlt;gezaehlt=[];if(l.length!==1||!satzT||S.v==='tabelle')return;const x=it(l[0]);if(x&&+x.vs%opt('verschoben.ab')===0)setTimeout(()=>{if(!$('dialog[open]')&&it(x.id))aufschub(x.id)},0)});
const oft=x=>on('verschoben')&&(+x.vs||0)>=opt('verschoben.ab')&&offen(x)&&schritt(x);
P.badge('verschoben',(x,wo)=>oft(x)&&wo!=='knapp'?h`<button type="button" class="mk warnt hz-vs" data-act="hz.vs" data-id="${x.id}" data-k="vs${wo}${x.id}">postponed ${mal(x.vs)}</button>`:'');
P.column({fn:'verschoben',id:'hz-vs',name:'Postponed',html:x=>x.vs?mal(x.vs):'',sort:x=>+x.vs||0});
function aufschub(id){const x=it(id);if(!x)return;const z=(a,t,s)=>h`<button type="button" class="mz hz-mz" data-act="${a}" data-id="${id}"><b>${t}</b><small>${s}</small></button>`;
 sheet({title:x.vs?`Postponed ${mal(x.vs)}`:'Postponed',cls:'menue',html:h`<p>${x.t}</p><p class="mut mt mb">What would help?</p>${on('heute')?z('hz.vjetzt','Do it today','Goes to the very top of your day'):''}${z('hz.teilen','Split into smaller steps','If it is too large or unclear')}${z('hz.vtermin','Set a new date','If its turn really comes later')}${z('hz.vpark','Park','If it does not matter right now. You find it under “Show parked”')}${z('hz.vnull','Reset the count','If everything should stay as it is')}`})}
act('hz.vs',b=>aufschub(b.dataset.id));
act('hz.vjetzt',b=>{b.closest('dialog').close();const x=it(b.dataset.id),D=today();if(!x)return;const ops=[[x.id,{...x,pd:D}]];if(on('top3'))setz(ops,'h/'+D,obenAuf(D,x.id));save(ops,'Planned for today')});
act('hz.vtermin',async b=>{const id=b.dataset.id;b.closest('dialog').close();const x=it(id);if(!x)return;const w=await P.form({title:'New date',text:x.t,values:{e:addD(today(),7)},fields:[{id:'e',name:'Due',type:'date',pflicht:true}],check:w=>w.e<today()?'That day is in the past.':''});if(w&&it(id))patch(id,{e:w.e,pd:'',ph:'',pt:'',vs:''},'New date set')});
act('hz.vpark',b=>{b.closest('dialog').close();patch(b.dataset.id,{st:'geparkt',vs:''},'Parked')});
act('hz.vnull',b=>{b.closest('dialog').close();patch(b.dataset.id,{vs:''},'Count reset')});
/* Splitting: Steps directly below a goal become a stage with sub-items. One level deeper they get siblings. */
act('hz.teilen',b=>{b.closest('dialog')?.close();teilen(b.dataset.id)});
async function teilen(id){
 const x=it(id);if(!schritt(x))return;const tief=P.dep(x)>1,w=await P.form({title:'Split into smaller steps',ok:'Split',wide:true,text:x.t,
  fields:[{id:'l',name:'One part per line',type:'area',max:2000,pflicht:true,help:tief?'The parts then take the place of the current step.':'The current step then groups the parts.'},...(x.h?[{id:'hv',name:`Spread ${std(x.h)} evenly`,type:'bool'}]:[])],values:{hv:1},
  check:w=>{const l=zeilen(w.l);return l.length<2?'Please enter at least two lines.':l.length>20?'At most 20 parts at a time.':''}});
 const y=it(id);if(!w||!y)return;const l=zeilen(w.l),je=w.hv&&y.h?Math.max(.25,Math.round(y.h/l.length*4)/4):0,ops=[],{rc,rn,rb,ra,rv,rt,ph,pt,pd,vs,d,e0,id:_,...o}=y;
 if(tief)l.forEach((t,i)=>{const n={...o,t:(kurz(y.t,120)+': '+t).slice(0,200),h:je,vs:''};i?ops.push(P.neu({...n,st:'offen',c:0,ord:y.ord+i*.01,n:'',q:'eigen'})):ops.push([id,{...y,...n,h:w.hv?je:y.h}])});
 else{ops.push([id,{...y,h:w.hv?0:y.h,pd:'',ph:'',pt:'',vs:'',st:y.st==='laeuft'?'offen':y.st}]);l.forEach((t,i)=>ops.push(P.neu({p:id,t:t.slice(0,200),e:y.e,s:y.s,h:je,pd:i?'':pd||''},i)))}
 S.open[id]=1;if(y.p)S.open[y.p]=1;keep();save(ops,`Split into ${l.length} steps`)}
const zeilen=t=>String(t||'').split('\n').map(z=>z.trim()).filter(Boolean);
/* “Plan check” brings the same action for every step */
P.aktion({fn:'verschoben',id:'hz-teilen',name:'Split into smaller steps',test:x=>oft(x)&&!on('plancheck'),run:x=>teilen(x.id)});
P.hint({fn:'verschoben',id:'hz-vs',run:()=>P.open().filter(oft).sort((a,b)=>b.vs-a.vs).slice(0,8).map(x=>({id:'hz-vs-'+x.id+'-'+x.vs,art:'Postponing',titel:x.t,text:`Postponed ${mal(x.vs)}. Split it, park it or do it today?`,gewinn:clamp(20+10*x.vs,0,80),label:'',go:()=>aufschub(x.id)}))});

/* ==================== The day ==================== */
const tagR=D=>rec('h/'+D)||{};
/* Open steps by planned day and date, completed ones by the day of completion */
const nachTag=()=>memo('hz-nt',()=>{const o={pd:new Map(),e:new Map(),d:new Map(),w:[]},dazu=(m,k,x)=>{const l=m.get(k);l?l.push(x):m.set(k,[x])};
 for(const x of P.steps()){if(x.st==='fertig'){if(x.d)dazu(o.d,x.d,x);continue}if(wartet(x)){o.w.push(x);continue}if(x.pd)dazu(o.pd,x.pd,x);if(x.e)dazu(o.e,x.e,x)}o.w.sort((a,b)=>(a.wd||'9999').localeCompare(b.wd||'9999')||a.ord-b.ord);return o});
const nachE=(a,b)=>(a.e||'9999').localeCompare(b.e||'9999')||a.ord-b.ord;
function reihe(l,D){const w=new Map(l.map(x=>[x.id,P.s.wert(x)])),pt=on('zeitbloecke'),fr=on('frosch')?tagR(D).fr:'',z=x=>pt&&x.pd===D&&x.pt||'99',f=x=>+(!!x.e&&x.e<=D);return l.sort((a,b)=>+(b.id===fr)-+(a.id===fr)||z(a).localeCompare(z(b))||f(b)-f(a)||w.get(b.id)-w.get(a.id)||a.ord-b.ord)}
/* plan planned, faellig due on this day, rest planned on earlier days and still open, spaet overdue without a planned day */
const satz=D=>memo('hz-s'+D,()=>{const T=today(),i=nachTag(),rest=[],spaet=[];
 if(D===T){for(const[k,l]of i.pd)if(k<T)rest.push(...l.filter(x=>x.e!==T));for(const[k,l]of i.e)if(k<T)spaet.push(...l.filter(x=>!x.pd))}
 return{plan:reihe([...(i.pd.get(D)||[])],D),faellig:reihe((i.e.get(D)||[]).filter(x=>x.pd!==D&&!(x.pd>=T)),D),rest:rest.sort((a,b)=>a.pd.localeCompare(b.pd)||nachE(a,b)),spaet:spaet.sort(nachE),fertig:[...(i.d.get(D)||[])]}});
const imTag=(x,D)=>x.pd===D||x.e===D&&!(x.pd>=today());
/* Hours an open step needs on this day */
const bedarf=(x,D)=>x.pd===D&&x.ph?Math.max(0,x.ph-P.s.minuten(x.id,D,D)/60):restH(x);
const lastAm=D=>memo('hz-l'+D,()=>{const s=satz(D),l=[...s.plan,...s.faellig],r={offen:0,getan:P.s.minuten(null,D,D)/60,da:P.s.stundenAm(D),ohne:[],ueber:0,n:l.length};
 for(const x of l){const b=bedarf(x,D);r.offen+=b;if(!b)x.h||x.pd===D&&x.ph?r.ueber++:r.ohne.push(x)}
 for(const x of s.fertig)if(!P.s.minuten(x.id,D,D))r.getan+=restH(x);r.summe=r.offen+r.getan;return r});
/* The top steps: only as long as they belong to this day */
const topIds=D=>String(tagR(D).top||'').split(' ').filter(Boolean);
const topL=D=>on('top3')?topIds(D).map(it).filter(x=>x&&schritt(x)&&(x.st==='fertig'?x.d===D:offen(x)&&!wartet(x)&&imTag(x,D))).slice(0,opt('top3.zahl')):[];
/* The one step that comes before everything else today */
const zuerst=()=>{const D=today(),x=on('frosch')?it(String(tagR(D).fr||'')):null;return x&&schritt(x)&&offen(x)&&!wartet(x)&&imTag(x,D)?x:null};
const obenAuf=(D,id)=>({...tagR(D),top:[id,...topL(D).map(x=>x.id).filter(i=>i!==id)].slice(0,opt('top3.zahl')).join(' ')});
const vorschlaege=(D,n)=>{const da=new Set([...satz(D).plan,...satz(D).faellig].map(x=>x.id)),T=today(),en=on('energie')&&+tagR(D).en||0,r=[];for(const x of rang()){if(r.length>=n)break;if(!da.has(x.id)&&!(x.pd>=T)&&!(en&&x.en&&+x.en>en))r.push(x)}return r};

/* ---- Planning ---- */
const planOp=(x,D,o={})=>[x.id,{...x,pd:D,ph:D&&D===x.pd?x.ph:'',pt:o.pt??(D?x.pt:''),...(o.e?{e:D,s:x.s&&x.s>D?D:x.s}:{})}];
function plane(ids,D,o={}){const l=ids.map(it).filter(x=>schritt(x)&&offen(x)&&((x.pd||'')!==D||o.e&&x.e!==D||o.pt!=null&&(x.pt||'')!==o.pt));if(!l.length)return false;
 const t=D?(D===today()?'Planned for today':`Planned for ${tagName(D)}`):'Moved back to the backlog';return save(l.map(x=>planOp(x,D,o)),l.length>1?`${l.length} steps ${D?'planned for '+tagName(D):'moved back to the backlog'}`:t)}
act('hz.ein',b=>plane([b.dataset.id],b.dataset.w||today()));act('hz.vorrat',b=>plane([b.dataset.id],''));
act('hz.alleein',b=>plane(b.dataset.id.split(' '),b.dataset.w||today()));act('hz.allevorrat',b=>plane(b.dataset.id.split(' '),''));

/* Choose a day: the next two weeks with free hours, plus any date */
let twB=null;
const freiAm=D=>Math.max(0,lastAm(D).da-lastAm(D).summe);
const twHtml=()=>{const{ids,mit}=twB.z,x=ids.length===1?it(ids[0]):null,T=today(),l=Array.from({length:14},(_,i)=>addD(T,i));
 return h`${x?h`<p class="mb">${x.t}</p>`:''}<div class="hz-tw">${l.map(D=>{const f=freiAm(D),an=x&&x.pd===D;return h`<button type="button" class="b" data-act="hz.tw" data-w="${D}" aria-pressed="${!!an}"><b>${diffD(T,D)<2?tagName(D)[0].toUpperCase()+tagName(D).slice(1):fDw(D)}</b><small>${stdGrund(D)&&!P.s.stundenAm(D)?stdGrund(D):f>=.05?std(f)+' free':'full'}</small></button>`})}</div>
 <form data-sub="hz.twd" class="hz-eigen"><label class="fe"><span>Other day</span><input class="f" type="date" name="d" min="${T}" required></label><button class="b">Plan</button></form>
 ${ids.some(i=>it(i)?.e)?h`<label class="chk"><input type="checkbox" data-chg="hz.twe"${mit?h` checked`:''}><span>Move the date to the same day${x?.e?h` <span class="mut">(currently ${fD(x.e)})</span>`:''}</span></label>`:''}
 ${x?.pd?h`<div class="row"><button type="button" class="b klein" data-act="hz.tw" data-w="">Back to backlog</button></div>`:''}`};
function tagWahl(ids,titel='To which day?'){twB=blatt({title:titel,html:'',onClose:b=>{if(twB===b)twB=null}});twB.z={ids,mit:false};twB.set(twHtml)}
const twNimm=D=>{const{ids,mit}=twB.z;twB.close();plane(ids,D,{e:mit&&!!D})};
act('hz.tw',b=>twNimm(b.dataset.w));sub('hz.twd',f=>{const D=okD(f.elements.d.value);if(D)twNimm(D)});chg('hz.twe',e=>{twB.z.mit=e.checked});
act('hz.wann',b=>tagWahl(b.dataset.id.split(' ')));

/* ---- Adding a step ---- */
let dzB=null;
const dzPasst=(x,q)=>!q||!!P.s.treffer(x,q)||anc(x).some(a=>a.t.toLowerCase().includes(q));
const dzListe=z=>{const q=z.q.trim().toLowerCase(),da=new Set([...satz(z.D).plan,...satz(z.D).faellig].map(x=>x.id)),r=rang(),im=new Set(r.map(x=>x.id)),alle=q?[...r,...P.open().filter(x=>!im.has(x.id))]:r,l=[];
 for(const x of alle){if(l.length>40)break;if(!da.has(x.id)&&dzPasst(x,q))l.push(x)}
 return h`${l.slice(0,40).map(x=>h`<label class="pz" style="${P.col(x)}"><input type="checkbox" value="${x.id}" data-chg="hz.dzw"${z.w.has(x.id)?h` checked`:''}><span class="pt"></span><span>${x.t}<small>${[root(x).t,x.h?std(restH(x)||x.h):'no estimate',frist(x),x.pd>=today()&&'already planned for '+tagName(x.pd),wartet(x)&&'waiting'].filter(Boolean).join(', ')}</small></span></label>`)}${l.length>40?h`<p class="mut mt">There are more. Search by title, goal or note.</p>`:!l.length?h`<p class="mut mt">${q?'Nothing found.':'No open step left.'}</p>`:''}`};
const dzFuss=z=>{const l=[...z.w].map(it).filter(Boolean),H=sum(l,restH),f=freiAm(z.D);return h`<p class="mut" role="status">${l.length?`${pl(l.length,'step','steps')}, ${std(H)}. `:''}${f>=.05?`Free: ${std(f)}.`:'The day is already full.'}</p><div class="row"><button type="button" class="b pri" data-act="hz.dzok"${l.length?'':h` disabled`}>${l.length>1?'Plan '+l.length+' steps':'Plan'}</button><button type="button" class="b" data-act="hz.neu">Create new step</button></div>`};
act('hz.dazu',b=>{const z={D:okD(b.dataset.w)||today(),q:'',w:new Set()};dzB=blatt({title:z.D===today()?'What else for today?':`What else for ${fDw(z.D)}?`,cls:'hz-dz',onClose:b=>{if(dzB===b)dzB=null},html:h`<input class="f" type="search" placeholder="Search" aria-label="Search steps" data-inp="hz.dzq"><div class="pl">${dzListe(z)}</div><div class="hz-df">${dzFuss(z)}</div>`});dzB.z=z});
inp('hz.dzq',e=>{dzB.z.q=e.value;P.set($('.pl',dzB.el),dzListe(dzB.z))});
chg('hz.dzw',e=>{const w=dzB.z.w;e.checked?w.add(e.value):w.delete(e.value);P.set($('.hz-df',dzB.el),dzFuss(dzB.z))});
act('hz.dzok',()=>{const{w,D}=dzB.z;dzB.close();plane([...w],D)});
act('hz.neu',async()=>{const q=dzB?.z.q.trim()||'',D=dzB?.z.D||today();
 const eltern=kids('').filter(g=>!parked(g)&&g.st!=='fertig').flatMap(g=>[[g.id,g.t],...kids(g.id).filter(k=>kids(k.id).length&&!parked(k)).map(k=>[k.id,g.t+': '+k.t])]);dzB?.close();
 if(!eltern.length){P.toast('First create a goal with “New entry”.');return}
 const w=await P.form({title:'New step',ok:'Create and plan',values:{t:q,p:it(S.hzP||'')?S.hzP:''},fields:[{id:'t',name:'What',type:'text',max:200,pflicht:true,wide:true},{id:'p',name:'Belongs to',type:'wahl',options:()=>Object.fromEntries(eltern),leer:'Please choose',wide:true},{id:'h',name:'Hours (estimated)',type:'num',min:0,max:999,step:.25},{id:'e',name:'Due',type:'date'}],check:w=>!w.t.trim()?'Please fill in “What”.':!w.p?'Please choose a goal or a stage.':''});
 if(w&&it(w.p)){S.hzP=w.p;keep();save([P.neu({t:w.t.trim(),p:w.p,h:w.h,e:w.e,pd:D})],D===today()?'Created and planned for today':`Created and planned for ${tagName(D)}`)}});

/* ---- Estimating ---- */
let szB=null;
const szL=D=>[...satz(D).plan,...satz(D).faellig].filter(x=>!x.h);
act('hz.schaetz',b=>schaetze(szL(okD(b.dataset.w)||today())));act('hz.mschaetz',b=>{b.closest('dialog').close();const x=it(b.dataset.id);if(x)schaetze([x])});
function schaetze(l){if(!l.length)return;
 szB=blatt({title:'How long will it take?',onClose:b=>{if(szB===b)szB=null},html:h`<form data-sub="hz.sz"><p class="mut mb">A rough guess is enough. With an estimate the planner knows whether the day is long enough.</p>${l.map(x=>h`<label class="hz-sz"><span>${x.t}<small>${root(x).t}</small></span><input class="f" type="number" name="s-${x.id}" min="0" max="999" step="0.25" inputmode="decimal" value="${x.h||''}" aria-label="Hours for ${x.t}"><i>h</i></label>`)}
 ${l.length===1&&l[0].pd?h`<label class="hz-sz"><span>Part for ${tagName(l[0].pd)}<small>Only needed if you spread the step over several days</small></span><input class="f" type="number" name="hz-ph" min="0" max="24" step="0.25" inputmode="decimal" value="${l[0].ph||''}"><i>h</i></label>`:''}<div class="row mt"><button class="b pri">Save</button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div></form>`});szB.l=l.map(x=>x.id)}
sub('hz.sz',f=>{const ops=[];for(const id of szB.l){const x=it(id),v=clamp(num(f.elements['s-'+id]?.value),0,999),ph=f.elements['hz-ph']?clamp(num(f.elements['hz-ph'].value),0,24):x?.ph||0;if(x&&(v!==x.h||ph!==(x.ph||0)))ops.push([id,{...x,h:v,ph}])}szB.close();if(ops.length)save(ops,ops.length>1?`${ops.length} estimates saved`:'Estimate saved')});

/* ---- Sorting out overdue steps ---- */
const OW={'':'Leave',heute:'Plan for today',w:'New date in a week',m:'New date in a month',tag:'Other date',park:'Park',fertig:'Already done'};
let oB=null;
const oHtml=()=>{const z=oB.z,l=satz(today()).spaet,n=l.filter(x=>z.w[x.id]).length,sel=(v,attr)=>h`<select class="f" ${attr}>${Object.entries(OW).map(([k,t])=>h`<option value="${k}"${v===k?h` selected`:''}>${t}</option>`)}</select>`;
 if(!l.length)return h`<p>Nothing overdue is left without a planned day.</p>`;
 return h`<p class="mut mb">Decide for each step. Nothing changes until you press the button below, then everything at once. You can undo it.</p>
 <label class="hz-oz alle"><span><b>All without a choice</b></span>${sel('',h`data-chg="hz.oalle" aria-label="For all without a choice"`)}</label>
 ${l.map(x=>h`<div class="hz-oz" style="${P.col(x)}"><span class="hz-ot"><span class="pt"></span><span>${x.t}<small>${root(x).t}, ${frist(x)}${x.h?', '+std(x.h):''}</small></span></span>${sel(z.w[x.id]||'',h`data-chg="hz.ow" data-id="${x.id}" data-k="ow${x.id}" aria-label="${x.t}"`)}${z.w[x.id]==='tag'?h`<input class="f" type="date" data-chg="hz.od" data-id="${x.id}" value="${z.d[x.id]||''}" aria-label="New date for ${x.t}">`:''}</div>`)}
 <div class="hz-ofuss"><p class="bad" role="alert" data-fehler></p><button type="button" class="b pri" data-act="hz.ook"${n?'':h` disabled`}>${n?'Apply '+pl(n,'change','changes'):'Apply'}</button>${on('woche')?h`<button type="button" class="b" data-act="hz.fuell">Fill the week instead</button>`:''}</div>`};
act('hz.ordnen',()=>{oB=blatt({title:'Sort out overdue steps',wide:true,html:'',onClose:b=>{if(oB===b)oB=null}});oB.z={w:karte(),d:karte()};oB.set(oHtml)});
chg('hz.ow',e=>{oB.z.w[e.dataset.id]=e.value;oB.set(oHtml)});chg('hz.od',e=>{oB.z.d[e.dataset.id]=okD(e.value)});
chg('hz.oalle',e=>{for(const x of satz(today()).spaet)if(!oB.z.w[x.id])oB.z.w[x.id]=e.value;oB.set(oHtml)});
act('hz.ook',()=>{const{w,d}=oB.z,T=today(),ops=[];for(const x of satz(T).spaet){const a=w[x.id];if(!a)continue;const e=a==='w'?addD(T,7):a==='m'?P.addM(T,1):a==='tag'?d[x.id]:'';if(a==='tag'&&!e){$('[data-fehler]',oB.el).textContent=`“${kurz(x.t,40)}” still needs its own date.`;$(`[data-chg="hz.od"][data-id="${CSS.escape(x.id)}"]`,oB.el)?.focus();return}
 ops.push([x.id,a==='heute'?{...x,pd:T}:a==='park'?{...x,st:'geparkt'}:a==='fertig'?{...x,st:'fertig'}:{...x,e}])}oB.close();save(ops,`${pl(ops.length,'step','steps')} sorted out`)});

/* ==================== Actions on a step ==================== */
const dran=x=>schritt(x)&&offen(x);
P.aktion({fn:'timer',id:'hz-zeit',name:x=>laeuft()?.id===x.id?'Stop time':'Start time',test:x=>!!on('timer')&&leer(x)&&offen(x),run:x=>laeuft()?.id===x.id?stoppe():starte(x.id)});
P.aktion({fn:'pomodoro',id:'hz-pomo',name:'Start pomodoro',test:x=>!opt('pomodoro.immer')&&leer(x)&&offen(x)&&!(laeuft()?.id===x.id&&laeuft().p),run:x=>starte(x.id,{pomo:true})});
P.aktion({fn:'fokus',id:'hz-fokus',name:'Open focus',test:dran,run:x=>fokus(x.id)});
P.aktion({fn:'heute',id:'hz-heute',name:'Plan for today',test:x=>dran(x)&&x.pd!==today(),run:x=>plane([x.id],today())});
P.aktion({fn:'heute',id:'hz-morgen',name:'Move to tomorrow',test:x=>dran(x)&&x.pd!==addD(today(),1),run:x=>plane([x.id],addD(today(),1))});
P.aktion({fn:'heute',id:'hz-tag',name:'Move to another day',test:dran,run:x=>tagWahl([x.id])});
P.aktion({fn:'heute',id:'hz-vorrat',name:'Back to backlog',test:x=>dran(x)&&!!x.pd,run:x=>plane([x.id],'')});
P.aktion({fn:'top3',id:'hz-top',name:x=>topL(today()).includes(x)?'Remove from top steps':'Add to today’s top steps',test:dran,run:x=>topUm(today(),x)});
P.aktion({fn:'frosch',id:'hz-frosch',name:x=>tagR(today()).fr===x.id?'No longer do first':'Do first today',test:dran,run:x=>froschUm(x)});
function froschUm(x){const D=today(),r=tagR(D),weg=r.fr===x.id;save([['h/'+D,{...r,fr:weg?'':x.id}],...(weg||imTag(x,D)?[]:[planOp(x,D)])],weg?'No longer first':'Comes first today')}
act('hz.frosch',async()=>{const s=satz(today()),da=new Set([...s.plan,...s.faellig].map(x=>x.id)),r=await P.pick({title:'What do you want to get out of the way first?',filter:x=>da.has(x.id)}),x=r?.length&&it(r[0]);if(x&&tagR(today()).fr!==x.id)froschUm(x)});
P.aktion({fn:'zeitbloecke',id:'hz-block',name:'Set a time',test:dran,run:x=>blockForm(x.id,x.pd>=today()?x.pd:today())});
P.aktion({fn:'warten',id:'hz-warten',name:x=>wartet(x)?'Stop waiting':'Wait for someone',test:dran,run:x=>wartet(x)?patch(x.id,{ww:'',wd:''},'No longer waiting'):wartForm(x.id)});
function topUm(D,x){const l=topL(D).map(z=>z.id),n=opt('top3.zahl'),r=tagR(D);if(l.includes(x.id)){save([['h/'+D,{...r,top:l.filter(i=>i!==x.id).join(' ')}]],'Removed from the top steps');return}
 if(l.length>=n){P.toast(n===1?'There already is a top step. Remove it first.':`You already have ${n} top steps. Remove one first.`);return}
 save([['h/'+D,{...r,top:[...l,x.id].join(' ')}],...(imTag(x,D)?[]:[planOp(x,D)])],'Added to the top steps')}
act('hz.top',b=>{const x=it(b.dataset.id);if(x)topUm(okD(b.dataset.w)||today(),x)});
async function wartForm(id){const x=it(id);if(!x)return;const w=await P.form({title:'Wait for someone',text:x.t,ok:'Wait',values:{ww:x.ww||'',wd:x.wd||addD(today(),7)},fields:[{id:'ww',name:'For whom or what?',type:'text',max:120,ph:'Name or office',pflicht:true},{id:'wd',name:'Follow up on',type:'date'}]});if(w&&it(id))patch(id,{ww:w.ww.trim(),wd:w.wd},`Waiting for ${kurz(w.ww.trim(),40)}`)}
act('hz.wart',b=>wartForm(b.dataset.id));act('hz.wartweg',b=>patch(b.dataset.id,{ww:'',wd:'',pd:today()},'Reply received, planned for today'));

/* ==================== Today view ==================== */
let tagA='',alles=false;const tagZ=()=>okD(tagA)||today(),phone=()=>matchMedia('(max-width:760px)').matches;
act('hz.schieb',b=>{const d=addD(tagZ(),+b.dataset.n);tagA=d===today()?'':d;alles=false;later()});act('hz.jetzt',()=>{tagA='';later()});act('hz.alles',()=>{alles=!alles;later()});
P.hook('tag','',()=>{tagA='';alles=false;woA=''});
const pf=(a,n,t)=>h`<button type="button" class="hz-pf${n<0?' z':''}" data-act="${a}" data-n="${n}" data-k="${a+n}" aria-label="${t}"></button>`;
const tagKopf=D=>{const n=diffD(today(),D),nah=Math.abs(n)<2;return h`<div class="hz-tk">${pf('hz.schieb',-1,'Back one day')}<h2>${n===0?phone()?WTL[wtag(D)]:'Today':n===1?'Tomorrow':nah?'Yesterday':WTL[wtag(D)]} <span>${nah&&!phone()?fDl(D):fDl(D).split(', ')[1]}</span></h2>${pf('hz.schieb',1,'Forward one day')}${n?h`<button type="button" class="b klein" data-act="hz.jetzt">Go to today</button>`:''}</div>`};
const ab=(titel,inhalt,dazu='',cls='')=>h`<section class="hz-ab ${cls}"><div class="hz-ah"><h3>${titel}</h3>${dazu}</div>${inhalt}</section>`;
const klapp=(key,titel,inhalt,auf=false)=>h`<details class="hz-ab hz-kl" data-auf="${key}"${P.auf(key,auf)}><summary>${titel}</summary>${inhalt}</details>`;

function kapHtml(D){
 const T=today(),l=lastAm(D);if(D<T){const n=satz(D).fertig.length,m=P.s.minuten(null,D,D),tx=tagR(D).tx;return h`<p class="hz-kap">${pl(n,'step','steps')} done${m?`, ${fMin(m)} tracked`:''}.${tx?h` <span class="mut">Note on the day: ${tx}</span>`:''}</p>`}
 const pc=l.da?l.summe/l.da*100:l.summe>.01?999:0,zu=l.summe-l.da,voll=pc>=100&&zu>.05,fast=pc>=opt('heute.marke'),gr=stdGrund(D),tip=`Open, planned or due: ${std(l.offen)}\nDone or tracked: ${std(l.getan)}\nYour hours on this day: ${std(l.da)}${gr?` (${gr})`:''}\nPer week: ${std(on('kapazitaet')?stdD().summe:P.cap)}${l.ueber?`\n${l.ueber===1?'One step has':l.ueber+' steps have'} already used up the estimate and ${l.ueber===1?'no longer counts':'no longer count'}.`:''}`;
 return h`<div class="hz-kap"><div class="hz-kz" data-tip="${tip}" tabindex="0"><b>${l.da?h`${fN(l.summe)} of ${std(l.da)}`:h`${std(l.summe)}, no hours set aside`}</b><span class="${voll?'late':'mut'}">${voll&&l.da?`${std(zu)} too much${pc>=150&&!phone()?`, enough for about ${Math.ceil(l.summe/l.da)} days`:''}`:!l.da&&gr?gr:fast?'almost full':l.summe?`${std(-zu)} free`:'nothing planned yet'}</span>${on('kapazitaet')&&!(phone()&&l.da)?h`<button type="button" class="hz-tx" data-act="hz.std">Adjust hours</button>`:''}</div>
 ${P.chart.meter(pc,{color:voll?'var(--warn)':'var(--act)',name:'Filled:'})}
 ${l.ohne.length?h`<button type="button" class="hz-tx" data-act="hz.schaetz" data-w="${D}">${l.ohne.length} without an estimate, estimate now</button>`:''}</div>`}

/* One row: tick off, start, everything else behind the button with the three dots */
/* Number and unit stay together in narrow rows */
const fest=m=>fMin(m);
const meta=(x,D,ziel=true)=>{const T=today(),m=P.s.minuten(x.id),r=[];if(on('zeitbloecke')&&x.pt&&x.pd===D)r.push(h`<b>${x.pt}</b>`);if(ziel)r.push(h`<span class="hz-zn">${root(x).t}</span>`);
 if(x.st==='fertig'){const t=P.s.minuten(x.id,D,D);if(t)r.push(fest(t))}else{r.push(m&&x.h?P.fMin2(m,x.h*60).replace(/ /g,'\u00a0'):m?`${fest(m)} tracked`:x.h?std(x.h):'no estimate');if(x.pd===D&&x.ph&&Math.abs(x.ph-restH(x))>.01)r.push(`${std(x.ph)} of it ${D===T?'today':'on that day'}`)
  if(x.e)r.push(x.e<=T?h`<span class="hz-ue">${frist(x)}</span>`:frist(x));if(on('energie')&&enN(x))r.push(enN(x)+' energy')}return h`<small class="hz-m">${r.map(z=>typeof z==='string'?h`<span>${z}</span>`:z)}</small>`};
const mehrK=x=>h`<button type="button" class="hz-k mehr" data-act="hz.mehr" data-id="${x.id}" data-k="hm${x.id}" aria-label="More on ${x.t}"></button>`;
const zeitK=x=>{const an=laeuft()?.id===x.id;return on('timer')&&offen(x)&&P.rw?h`<button type="button" class="hz-k ${an?'halt':'los'}" data-act="hz.zeit" data-id="${x.id}" data-k="hz${x.id}" aria-label="${an?'Stop time':'Start time'}: ${x.t}" data-tip="${an?'Stop time':'Start time'}"></button>`:''};
const zieht=()=>on('zeitbloecke')&&innerWidth>=1000;
const zeile=(x,D,o={})=>h`<div class="r hz-r${x.st==='fertig'?' done':''}${laeuft()?.id===x.id?' an':''}" style="${P.col(x)}"${zieht()&&offen(x)?h` data-zieh="hzzeit" data-id="${x.id}"`:''}>${P.box(x)}<span class="pt" data-tip="${AREA[area(x)]}"></span><span class="rt">${P.tit(x,'heute')}${o.vor||''}${meta(x,D)}</span>${P.hooks('zeile').map(f=>f(x,'heute'))}${o.nach||''}${zeitK(x)}${mehrK(x)}</div>`;
const plusZ=(x,D,o={})=>h`<div class="r hz-r" style="${P.col(x)}"${zieht()?h` data-zieh="hzzeit" data-id="${x.id}"`:''}><button type="button" class="hz-k plus" data-act="hz.ein" data-id="${x.id}" data-w="${D}" data-k="he${x.id}"${P.dis()} aria-label="Plan ${D===today()?'for today':'for '+tagName(D)}: ${x.t}" data-tip="Plan ${D===today()?'for today':'for '+tagName(D)}"></button><span class="pt" data-tip="${AREA[area(x)]}"></span><span class="rt">${P.tit(x,'heute')}${meta(x,D)}</span>${o.nach||''}${mehrK(x)}</div>`;
act('hz.mehr',b=>{const x=it(b.dataset.id);if(!x)return;const l=P.aktionen(x),mein=l.filter(a=>a.id.startsWith('hz-')),mehr=l.filter(a=>!a.id.startsWith('hz-')),z=a=>h`<button type="button" class="mz" data-act="aktion" data-id="${x.id}" data-w="${a.id}">${a.name}</button>`;
 sheet({title:x.t,cls:'menue hz-me',html:h`${mein.map(z)}${dran(x)?h`<button type="button" class="mz" data-act="hz.mschaetz" data-id="${x.id}">Estimate hours</button>`:''}${zeitTest(x)?h`<button type="button" class="mz" data-act="hz.mnach" data-id="${x.id}">Add time</button>`:''}<button type="button" class="mz" data-act="aktion.ed" data-id="${x.id}">Edit</button>${mehr.length?h`<details class="hz-md" data-auf="hz-mehr"${P.auf('hz-mehr')}><summary>More actions</summary>${mehr.map(z)}</details>`:''}`})});
act('hz.mnach',b=>{b.closest('dialog').close();nachtrag(b.dataset.id)});

/* ---- Parts of the view ---- */
/* Leftovers from earlier days share one line with their names, below it each one can be decided separately */
const restHtml=s=>{const l=s.rest;if(!l.length)return'';const eins=l.length===1,ids=l.map(x=>x.id).join(' '),z=x=>h`<div class="hz-rz" style="${P.col(x)}"><span class="pt"></span><span class="rt">${P.tit(x,'heute')}<small class="hz-m"><span>was planned for ${tagName(x.pd)}</span>${x.h?h`<span>${std(x.h)}</span>`:''}</small></span><span class="row"><button type="button" class="b klein" data-act="hz.ein" data-id="${x.id}" data-w="${today()}" data-k="hr${x.id}">Today</button><button type="button" class="b klein" data-act="hz.vorrat" data-id="${x.id}" data-k="hv${x.id}">Backlog</button></span></div>`;
 return h`<section class="hz-tf hz-rest"><p><b>${eins?`Still open from ${l[0].pd===addD(today(),-1)?'yesterday':fDw(l[0].pd)}:`:l.length+' steps from earlier days are still open:'}</b> ${l.slice(0,2).map(x=>kurz(x.t,70)).join(', ')}${l.length>2?` and ${pl(l.length-2,'more','more')}`:''}</p><span class="row"><button type="button" class="b klein" data-act="hz.alleein" data-id="${ids}"${P.dis()}>${eins?'Today':'All today'}</button><button type="button" class="b klein" data-act="hz.allevorrat" data-id="${ids}"${P.dis()} data-tip="They then have no fixed day. Dates stay as they are.">To backlog</button></span>${eins?'':h`<details data-auf="hz-rest"${P.auf('hz-rest')}><summary>One by one</summary>${l.slice(0,60).map(z)}</details>`}</section>`};
const wartHtml=()=>{if(!on('warten'))return'';const l=nachTag().w,T=today(),jetzt=l.filter(x=>x.wd&&x.wd<=T).length;return l.length?klapp('hz-warten',h`<span>Waiting for ${pl(l.length,'reply','replies')}${jetzt?h` <span class="mk warnt">${jetzt} to follow up today</span>`:''}</span>`,l.map(x=>h`<div class="r hz-r hz-wa" style="${P.col(x)}">${P.box(x)}<span class="pt"></span><span class="rt">${P.tit(x,'heute')}<small class="hz-m"><span>${x.ww||'someone'}</span>${x.wd?h`<span class="${x.wd<=T?'late':''}">${x.wd<T?`follow-up due since ${fDk(x.wd)}`:x.wd===T?'follow up today':'follow up on '+fDw(x.wd)}</span>`:''}${x.e?h`<span>${frist(x)}</span>`:''}</small></span><button type="button" class="b klein" data-act="hz.wartweg" data-id="${x.id}">Got a reply</button>${mehrK(x)}</div>`),jetzt>0):''};
const vorHtml=(D,l,voll)=>{const n=opt('heute.vorschlaege');if(!n)return'';const v=vorschlaege(D,n),en=on('energie')?h`<label class="hz-en">Energy <select class="f" data-chg="hz.en" data-w="${D}" aria-label="How much energy do you have?"><option value="">any</option>${Object.entries(EN).map(([k,t])=>h`<option value="${k}"${tagR(D).en===k||+tagR(D).en===+k?h` selected`:''}>${t.toLowerCase()}</option>`)}</select></label>`:'';if(!v.length&&!en)return'';
 const inh=h`${en&&voll?en:''}${v.length?v.map(x=>plusZ(x,D)):h`<p class="mut">No matching step left.</p>`}`,alle=v.length>1&&!voll?h`<button type="button" class="hz-tx" data-act="hz.alleein" data-id="${v.map(x=>x.id).join(' ')}" data-w="${D}">Plan all ${v.length}</button>`:'';
 return voll?klapp('hz-vorv','Add something anyway?',inh):ab(l.n?'Also fits':'Suggestions',inh,h`${en}${alle}`)};
chg('hz.en',e=>save([['h/'+e.dataset.w,{...tagR(e.dataset.w),en:e.value}]],''));
const spaetHtml=(s,D)=>{const l=s.spaet;if(!l.length)return'';return klapp('hz-spaet',h`${l.length} overdue and not planned`,h`<p class="mut mb">Oldest date: ${fD(l[0].e)}. Plan only what matters today, or give the rest new dates.</p><button type="button" class="b klein mb" data-act="hz.ordnen">Sort out overdue steps</button>${l.slice(0,alles?200:12).map(x=>plusZ(x,D))}${l.length>12&&!alles?h`<button type="button" class="b klein mt" data-act="hz.alles">Show all ${l.length}</button>`:''}`)};
const fertigHtml=(s,D,ohne=new Set())=>{const l=s.fertig.filter(x=>!ohne.has(x.id));return l.length?klapp('hz-fertig',`${l.length} done`,l.map(x=>zeile(x,D)),D<today()):''};

view({id:'heute',fn:'heute',gr:'heute',name:'Today',html(){
 const T=today(),D=tagZ(),s=satz(D),l=lastAm(D),jetzt=D===T,vorbei=D<T;
 if(!P.steps().length)return h`<div class="kopf">${tagKopf(D)}</div>${P.empty(P.items().length?'Your goals have no steps yet. Create one, then you can plan it here.':'Your plan is still empty. First create a goal, then steps below it. After that you see here every day what counts.',h`<button type="button" class="b pri" data-act="${P.items().length?'hz.neu':'hz.erstes'}">${P.items().length?'Create a step':'Create your first goal'}</button>`)}${jetzt?h`<div class="karten">${P.slots('heute-kopf')}${P.slots('heute')}</div>`:''}`;
 const fr=jetzt?zuerst():null,top=topL(D).filter(x=>x!==fr),tid=new Set([...top,...(fr?[fr]:[])].map(x=>x.id)),offen_=[...s.plan,...s.faellig].filter(x=>!tid.has(x.id)),voll=l.da?l.summe>=l.da:l.summe>0;
 const lz=laeuft(),lx=lz&&it(lz.id),laufz=jetzt&&lx&&offen(lx)&&!imTag(lx,D)?ab('Running now',zeile(lx,D)):'';
 const drei=jetzt&&on('nurdrei')&&!alles,alleO=[...(fr?[fr]:[]),...top.filter(offen),...offen_],rest_=drei?Math.max(0,alleO.length-3):0,zeig=new Set((drei?alleO.slice(0,3):alleO).map(x=>x.id));
 const topZ=top.filter(x=>x.st==='fertig'||zeig.has(x.id)),offZ=offen_.filter(x=>zeig.has(x.id)),tn=opt('top3.zahl');
 const dazu=h`<button type="button" class="b klein hz-dazu" data-act="hz.dazu" data-w="${D}"${P.dis()}>Add a step</button>`;
 const frAb=fr?ab('First',zeile(fr,D)):'',topAb=!vorbei&&on('top3')&&topZ.length?ab(tn===1?'Top step':'Top steps',topZ.map(x=>zeile(x,D)),top.length>1?h`<span class="mut">${top.filter(x=>x.st==='fertig').length} of ${top.length}</span>`:'','top'):'';
 const leerT=vorbei?'':!alleO.length?h`<p class="mut hz-leer">${s.fertig.length?`Everything planned for ${jetzt?'today':'this day'} is done.`:jetzt?'Nothing is planned for today yet. Take a suggestion or pick something yourself.':'Nothing is planned for this day yet.'}</p>`:'';
 const haupt=h`${kapHtml(D)}${jetzt?h`${tagFrage(D,s)}${drei||alleO.length?'':restHtml(s)}${laufz}`:''}${frAb}${topAb}
 ${vorbei?(offen_.length?ab('Left open',offen_.map(x=>zeile(x,D))):s.fertig.length?'':h`<p class="mut hz-leer">Nothing is recorded for this day.</p>`):ab(topAb||frAb?'Also':jetzt?'For today':'Planned and due',h`${offZ.map(x=>zeile(x,D))}${leerT}${(topAb||frAb)&&!offZ.length&&alleO.length?h`<p class="mut hz-leer">Nothing else.</p>`:''}`,dazu)}
 ${!vorbei&&on('top3')&&!top.length&&alleO.length>tn||jetzt&&on('frosch')&&!fr&&alleO.length>1?h`<p class="hz-wink">${on('top3')&&!top.length&&alleO.length>tn?h`<button type="button" class="hz-tx" data-act="hz.topwahl" data-w="${D}">Choose the ${tn===1?'top step':`top ${tn} steps`}</button>`:''}${jetzt&&on('frosch')&&!fr&&alleO.length>1?h`<button type="button" class="hz-tx" data-act="hz.frosch">Choose the unpleasant step to do first</button>`:''}</p>`:''}
 ${rest_?h`<button type="button" class="b klein mt" data-act="hz.alles">Show ${pl(rest_,'more step','more steps')}</button>`:''}
 ${jetzt&&!drei&&alleO.length?restHtml(s):''}
 ${vorbei||drei&&alleO.length?'':h`${vorHtml(D,l,voll)}${jetzt?h`${spaetHtml(s,D)}${wartHtml()}`:''}`}${fertigHtml(s,D,tid)}${jetzt&&on('nurdrei')&&alles?h`<button type="button" class="b klein mt" data-act="hz.alles">Show only three again</button>`:''}`;
 const wz=jetzt?h`<div class="row hz-wz1">${werkzeug(D,alleO)}</div>`:'',blk=on('zeitbloecke')?blockHtml(D):'',kt=(jetzt?[...P.slots('heute-kopf'),...P.slots('heute')]:[]).filter(z=>z&&String(z).trim()),
  /* On wide screens at most four cards stand next to the list, the time grid counts as two. The rest fills the space below. */
  pz=innerWidth>1000?blk?2:4:99,neben=[blk,...kt.slice(0,pz)].filter(Boolean),drunter=kt.slice(pz);
 return h`<div class="kopf hz-kopf">${tagKopf(D)}${phone()?'':wz}</div><div class="hz-zwei${neben.length?'':' eins'}"><div class="hz-haupt">${haupt}${phone()?wz:''}${drunter.length?h`<div class="karten hz-drunter">${drunter}</div>`:''}</div>${neben.length?h`<aside class="hz-neben" aria-label="Cards for the day">${neben}</aside>`:''}</div>`}});
act('hz.erstes',()=>P.erstes());
const werkzeug=(D,l)=>h`${on('passtjetzt')?h`<button type="button" class="b klein" data-act="hz.passt">What fits now?</button>`:''}${on('fokus')&&l.length?h`<button type="button" class="b klein" data-act="hz.fokus" data-id="${(laeuft()&&it(laeuft().id)&&offen(it(laeuft().id))?it(laeuft().id):l[0]).id}">Open focus</button>`:''}${on('zufall')?h`<button type="button" class="b klein" data-act="hz.zufall">Random step</button>`:''}${on('tagesstart')?h`<button type="button" class="b klein" data-act="hz.start">Plan the day</button>`:''}${on('feierabend')?h`<button type="button" class="b klein" data-act="hz.abend">End the day</button>`:''}`;
/* Choose the top steps from the list of the day */
act('hz.topwahl',async b=>{const D=okD(b.dataset.w)||today(),n=opt('top3.zahl'),l=[...satz(D).plan,...satz(D).faellig];const da=new Set(l.map(x=>x.id));
 const r=await P.pick({title:n===1?'What matters most today?':`Which ${n} matter most?`,multi:true,sel:topL(D).map(x=>x.id),filter:x=>da.has(x.id)});if(r)save([['h/'+D,{...tagR(D),top:r.slice(0,n).join(' ')}]],r.length>n?n===1?'The first one is now at the top':`The first ${n} are now at the top`:'Top steps saved')});
/* Mark in other views: which day is the step planned for? */
P.badge('heute',(x,wo)=>x.pd&&offen(x)&&!['heute','woche','knapp','zeitplan','messen','bester','google'].includes(wo)&&leer(x)?h`<span class="mk${x.pd<today()?' warnt':''}" data-tip="Planned for ${fDw(x.pd)}">${x.pd===today()?'today':x.pd<today()?'was '+fDw(x.pd):fDw(x.pd)}</span>`:'');

/* ==================== Setting the hours ==================== */
let sB=null;
const stdSumme=z=>{const f=z.w.map(v=>v===''?null:clamp(num(v),0,24)),n=f.filter(v=>v===null).length,fest=sum(f,v=>v||0),r=n?Math.max(0,P.cap-fest)/n:0;return{s:fest+r*n,r,n}};
const stdSatz=z=>{const{s:v,n,r}=stdSumme(z);return`${std(v)} per week in total.`+(n&&n<7?` ${n===1?'The empty day gets':`The ${n} empty days get`} ${std(r)}${n===1?'':' each'}.`:'')};
const stdHtml=()=>{const z=sB.z,{s:v,r}=stdSumme(z),T=today();return h`<form data-sub="hz.stdok"><p class="mut mb">Time you have for your plan on each day. Empty days share what is left of ${std(P.cap)} per week.</p>
 <div class="hz-st">${WTL.map((t,i)=>h`<label><span>${WT[i]}</span><input class="f" type="number" min="0" max="24" step="0.25" inputmode="decimal" value="${z.w[i]}" placeholder="${fN(r)}" data-inp="hz.stw" data-i="${i}" aria-label="Hours on ${t}"></label>`)}</div><p class="mt" role="status" data-hz-sum>${stdSatz(z)}</p>
 ${Math.abs(v-P.cap)>.01?h`<label class="chk"><input type="checkbox" data-chg="hz.stcap"${z.cap?h` checked`:''}>Use ${std(v)} instead of ${std(P.cap)} per week everywhere</label>`:''}
 <h3 class="mt">Public holidays</h3><label class="chk"><input type="checkbox" data-chg="hz.stft"${z.ft!==''?h` checked`:''}>Use separate hours on German national holidays</label>${z.ft!==''?h`<label class="fe hz-fth"><span>Hours on public holidays</span><input class="f" type="number" min="0" max="24" step="0.25" inputmode="decimal" value="${z.ft}" data-inp="hz.stfh"></label>`:''}
 <h3 class="mt">Vacation and days off</h3>${z.frei.length?h`<ul class="hz-fr">${z.frei.map((f,i)=>h`<li${f.bis<T?h` class="mut"`:''}><span>${f.von===f.bis?fD(f.von):`${fD(f.von)} to ${fD(f.bis)}`}<small>${[f.name,`${std(f.h)} per day`].filter(Boolean).join(', ')}</small></span><button type="button" class="b klein" data-act="hz.stweg" data-i="${i}" aria-label="Remove ${fD(f.von)}">Remove</button></li>`)}</ul>`:h`<p class="mut">Nothing entered yet.</p>`}
 <div class="hz-fn"><label class="fe"><span>From</span><input class="f" type="date" value="${z.n.von}" data-inp="hz.stn" name="von"></label><label class="fe"><span>To</span><input class="f" type="date" value="${z.n.bis}" data-inp="hz.stn" name="bis"></label><label class="fe"><span>Hours per day</span><input class="f" type="number" min="0" max="24" step="0.25" inputmode="decimal" value="${z.n.h}" data-inp="hz.stn" name="h"></label><label class="fe"><span>Name</span><input class="f" maxlength="60" value="${z.n.name}" placeholder="Vacation" data-inp="hz.stn" name="name"></label><button type="button" class="b" data-act="hz.stplus">Add</button></div>
 <p class="bad" role="alert" data-fehler>${z.f}</p><div class="row mt"><button class="b pri">Save</button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div></form>`};
act('hz.std',()=>{const r=rec('o/std')||{};sB=blatt({title:'Your hours',html:'',onClose:b=>{if(sB===b)sB=null}});sB.z={w:WT.map((_,i)=>r['w'+(i+1)]??''),ft:r.ft??'',frei:[...stdD().frei].sort((a,b)=>a.von.localeCompare(b.von)),n:{von:'',bis:'',h:'0',name:''},cap:false,f:''};sB.set(stdHtml)});
inp('hz.stw',e=>{sB.z.w[+e.dataset.i]=e.value;$('[data-hz-sum]',sB.el).textContent=stdSatz(sB.z)});inp('hz.stfh',e=>{sB.z.ft=e.value===''?'0':e.value});inp('hz.stn',e=>{sB.z.n[e.name]=e.value});
chg('hz.stcap',e=>{sB.z.cap=e.checked});chg('hz.stft',e=>{sB.z.ft=e.checked?'0':'';sB.set(stdHtml)});act('hz.stweg',b=>{sB.z.frei.splice(+b.dataset.i,1);sB.set(stdHtml)});
const stdPlus=z=>{const n=z.n,von=okD(n.von),bis=okD(n.bis)||von;z.f='';if(!von){z.f='Please enter the first day off.';return false}if(bis<von){z.f='“To” is before “From”.';return false}z.frei=z.frei.filter(f=>f.von!==von);z.frei.push({von,bis,h:clamp(num(n.h),0,24),name:n.name.replace(/\|/g,' ').trim().slice(0,60)});z.frei.sort((a,b)=>a.von.localeCompare(b.von));z.n={von:'',bis:'',h:'0',name:''};return true};
act('hz.stplus',()=>{stdPlus(sB.z);sB.set(stdHtml)});
sub('hz.stdok',()=>{const z=sB.z;if(z.n.von&&!stdPlus(z)){sB.set(stdHtml);return}const o={};z.w.forEach((v,i)=>{if(v!=='')o['w'+(i+1)]=clamp(num(v),0,24)});if(z.ft!=='')o.ft=clamp(num(z.ft),0,24);for(const f of z.frei)o['f'+f.von]=[f.bis,f.h,f.name].join('|');
 const{s:v}=stdSumme(z);sB.close();if(z.cap&&v>0)P.setCap(Math.round(v*100)/100);save([['o/std',Object.keys(o).length?o:null]],'Hours saved')});

/* ==================== Focus ==================== */
let fB=null;
const tagFolge=()=>{const D=today(),s=satz(D),f=zuerst();return[...new Set([...(f?[f]:[]),...topL(D).filter(offen),...s.plan,...s.faellig])]};
function fokus(id){const x=it(id);if(!x)return;if(!fB){fB=blatt({title:'Focus',cls:'hz-fokus',html:'',onClose:b=>{if(fB===b)fB=null}})}fB.id=id;fB.set(fHtml);fB.el.querySelector('.bi').scrollTop=0;if(opt('fokus.start'))starte(id)}
const fNach=id=>{const l=tagFolge().filter(x=>x.id!==id),alle=tagFolge(),i=alle.findIndex(x=>x.id===id);return(i>=0?alle.slice(i+1).find(x=>x.id!==id):null)||l[0]||rang().find(x=>x.id!==id)||null};
const clL=x=>{const l=Object.hasOwn(P.FELD,'cl')&&on(P.FELD.cl.fn)?clLies(x.cl):[];return l.length?h`<div class="hz-cl" role="group" aria-label="Checklist">${l.map((z,i)=>h`<label class="pz${z.an?' done':''}"><input type="checkbox" data-chg="hz.cl" data-id="${x.id}" data-i="${i}"${z.an?h` checked`:''}${P.dis()}><span>${z.t}</span></label>`)}</div>`:''};
chg('hz.cl',e=>{const x=it(e.dataset.id),l=x?clLies(x.cl):[],z=l[+e.dataset.i];if(!z)return;z.an=e.checked;patch(x.id,{cl:clText(l)},z.an?'Item ticked off':'Item open again',{quiet:true})});
/* What other modules put at the end of a row, such as the link of the step, belongs in the focus too */
const fZeile=x=>{const l=P.hooks('zeile').map(f=>f(x,'fokus')).filter(Boolean);return l.length?h`<p class="hz-fl">${l}</p>`:''};
function fHtml(){
 const x=it(fB.id),n=x?fNach(x.id):tagFolge()[0]||null,naechK=n?h`<button type="button" class="b hz-nx" data-act="hz.fnext" data-id="${n.id}" data-k="fn">Next: ${kurz(n.t,60)}</button>`:'',zu=h`<button type="button" class="b" data-act="blatt.zu">Leave</button>`;
 if(!x)return h`<div class="hz-fo"><p>This step no longer exists.</p><div class="row">${naechK}${zu}</div></div>`;
 if(!offen(x))return h`<div class="hz-fo" style="${P.col(x)}"><p class="mut">${root(x).t}</p><h3 class="hz-ft">${x.t}</h3><p class="gut">${x.st==='fertig'?'Done':'Parked'}${P.s.minuten(x.id)?`. ${fMin(P.s.minuten(x.id))} tracked${x.h?`, estimated were ${std(x.h)}`:''}`:''}.</p><div class="row hz-fk">${naechK}<button type="button" class="b" data-act="hz.fauf" data-id="${x.id}">Still open after all</button>${zu}</div></div>`;
 const l=laeuft(),an=l?.id===x.id,ph=an&&l.p?phase(l,J()):null,m=P.s.minuten(x.id);
 return h`<div class="hz-fo" style="${P.col(x)}"><p class="mut">${anc(x).map(a=>a.t).reverse().join(', ')}</p><h3 class="hz-ft">${x.t}</h3><p class="hz-m">${[x.h?`estimated ${std(x.h)}`:'no estimate',m?`${fMin(m)} so far`:'',frist(x)].filter(Boolean).map(t=>h`<span>${t}</span>`)}</p>
 ${on('timer')?h`<div class="hz-fu">${an?h`<span class="hz-uhr" role="timer" data-hz-uhr="${ph?'rest':'lauf'}">${uhrWert(ph?'rest':'lauf',l,J())}</span>${ph?h`<span class="mut">${ph.art==='pause'?`Break after round ${ph.n} of ${ph.von}`:`Round ${ph.n} of ${ph.von}`}</span>`:''}<button type="button" class="b" data-act="hz.zeit" data-id="${x.id}" data-k="fz">Stop time</button>`:h`<button type="button" class="b" data-act="hz.zeit" data-id="${x.id}" data-k="fz">${on('pomodoro')&&opt('pomodoro.immer')?'Start pomodoro':'Start time'}</button>${l?h`<span class="mut">“${name(l.id)}” is running right now.</span>`:''}`}</div>`:''}
 ${x.n?h`<p class="hz-fn2">${x.n}</p>`:''}${fZeile(x)}${clL(x)}${P.slots('fokus',x)}
 <div class="row hz-fk"><button type="button" class="b pri" data-act="hz.fertig" data-id="${x.id}" data-k="ff">Done</button><button type="button" class="b" data-act="hz.fmorgen" data-id="${x.id}" data-k="fm">Move to tomorrow</button>${naechK}</div></div>`}
act('hz.fokus',b=>fokus(b.dataset.id));
/* When moving on, the time continues for the next step if it was running */
act('hz.fnext',b=>{const id=b.dataset.id,an=laeuft()?.id===fB?.id&&!!laeuft();fokus(id);if(an&&!opt('fokus.start'))starte(id)});
act('hz.fauf',b=>patch(b.dataset.id,{st:'offen'},'Open again'));
act('hz.fmorgen',b=>{const x=it(b.dataset.id);if(!x)return;const n=fNach(x.id),l=laeuft(),ops=[planOp(x,addD(today(),1))];if(l?.id===x.id)schliesse(ops,l,J());save(ops,'Planned for tomorrow');if(n)fokus(n.id);else fB?.close()});

/* ==================== What fits now, random step ==================== */
let pB=null;const MINS=[15,30,45,60,90,120];
const minW=()=>clamp(Math.round(+S.hzMin||30),5,600),enW=()=>on('energie')&&Object.hasOwn(EN,S.hzEn||'')?+S.hzEn:0;
const passen=(m,en)=>{const l=rang().filter(x=>!(en&&x.en&&+x.en>en)),r={ganz:[],teil:[],ohne:[]};for(const x of l){const b=restH(x)*60;if(!b){if(r.ohne.length<4)r.ohne.push(x)}else if(b<=m+.5){if(r.ganz.length<6)r.ganz.push(x)}else if(r.teil.length<4)r.teil.push(x);if(r.ohne.length>3&&r.ganz.length>5&&r.teil.length>3)break}return r};
const pZeile=x=>h`<div class="hz-pz" style="${P.col(x)}"><span class="pt"></span><span class="rt">${P.tit(x,'heute')}${meta(x,today())}</span><span class="row">${on('timer')?h`<button type="button" class="b klein" data-act="hz.pstart" data-id="${x.id}">Start</button>`:''}${x.pd===today()?'':h`<button type="button" class="b klein" data-act="hz.pein" data-id="${x.id}">Today</button>`}</span></div>`;
const pHtml=()=>{const m=minW(),en=enW(),r=passen(m,en);return h`<div class="seg" role="group" aria-label="Free minutes">${MINS.map(n=>h`<button type="button" class="b klein" data-act="hz.pmin" data-w="${n}" data-k="pm${n}" aria-pressed="${m===n}">${n<60?n+' min':fN(n/60)+' h'}</button>`)}<label class="hz-pm">or <input class="f" type="number" min="5" max="600" step="5" value="${MINS.includes(m)?'':m}" data-chg="hz.pminf" aria-label="Other number of minutes"> min</label></div>
 ${on('energie')?h`<div class="seg" role="group" aria-label="Energy">${[['','Any energy'],...Object.entries(EN).map(([k,t])=>[k,k==='3'?'High':k==='2'?'Medium':'Low'])].map(([k,t])=>h`<button type="button" class="b klein" data-act="hz.pen" data-w="${k}" data-k="pe${k}" aria-pressed="${String(en||'')===k}">${t}</button>`)}</div>`:''}
 ${r.ganz.length?h`<h3>Fits completely</h3>${r.ganz.map(pZeile)}`:h`<p class="mut">No step fits completely into ${pl(m,'minute','minutes')}${en?' at this energy':''}.</p>`}
 ${r.teil.length?h`<h3 class="mt">A part of it</h3>${r.teil.map(pZeile)}`:''}${r.ohne.length?h`<h3 class="mt">No estimate</h3>${r.ohne.map(pZeile)}`:''}
 <p class="mut mt">Based on your estimate minus the time already tracked, sorted like “${P.s.naechsteName()}”. Steps that are waiting, blocked or start later are left out.</p>`};
act('hz.passt',()=>{pB=blatt({title:'What fits now?',html:'',onClose:b=>{if(pB===b)pB=null}});pB.set(pHtml)});
act('hz.pmin',b=>{S.hzMin=+b.dataset.w;keep();pB.set(pHtml)});chg('hz.pminf',e=>{const v=Math.round(+e.value);if(v>=5&&v<=600){S.hzMin=v;keep();e.defaultValue=e.value;pB.set(pHtml)}});act('hz.pen',b=>{S.hzEn=b.dataset.w;keep();pB.set(pHtml)});
act('hz.pstart',b=>{const id=b.dataset.id;b.closest('dialog').close();starte(id)});act('hz.pein',b=>{const id=b.dataset.id;b.closest('dialog').close();plane([id],today())});

let zB=null;
function ziehe(ohne=''){const en=enW(),l=rang().filter(x=>x.id!==ohne&&!(en&&x.en&&+x.en>en)),g=l.map(x=>5+Math.max(0,P.s.wert(x)));let r=Math.random()*sum(g);const i=g.findIndex(w=>(r-=w)<0);return{x:l[i<0?l.length-1:i]||null,n:l.length}}
const zHtml=()=>{const x=it(zB.z.id);if(!x||!offen(x))return h`<p>${zB.z.n?'This step is no longer open.':'There is no doable step right now.'}</p>${zB.z.n>1?h`<div class="row mt"><button type="button" class="b pri" data-act="hz.zneu">Draw another</button></div>`:''}`;
 return h`<div style="${P.col(x)}"><p class="mut">${anc(x).map(a=>a.t).reverse().join(', ')}</p><p class="hz-zt">${x.t}</p>${meta(x,today(),false)}<div class="row mt">${on('timer')?h`<button type="button" class="b pri" data-act="hz.pstart" data-id="${x.id}">Start time</button>`:''}${x.pd===today()?'':h`<button type="button" class="b ${on('timer')?'':'pri'}" data-act="hz.pein" data-id="${x.id}">Plan for today</button>`}${zB.z.n>1?h`<button type="button" class="b" data-act="hz.zneu">Draw another</button>`:''}</div>
 <p class="mut mt">Drawn from ${pl(zB.z.n,'doable step','doable steps')}. The higher the value, the more likely.</p></div>`};
act('hz.zufall',()=>{const r=ziehe();zB=blatt({title:'How about this one?',html:'',onClose:b=>{if(zB===b)zB=null}});zB.z={id:r.x?.id||'',n:r.n};zB.set(zHtml)});
act('hz.zneu',()=>{const r=ziehe(zB.z.id);zB.z={id:r.x?.id||'',n:zB.z.n};zB.set(zHtml)});

/* ==================== Planning and ending the day ==================== */
/* Questions in the day plan: plan in the morning, wrap up in the evening. “Not today” applies to this device and this day. */
const nein=(a,D)=>S.hzNein?.[a]===D;
act('hz.nein',b=>{S.hzNein={...S.hzNein,[b.dataset.w]:today()};keep();later()});
const tagFrage=(D,s)=>{const u=new Date().getHours(),r=tagR(D),z=(a,w,t,tx,k)=>h`<section class="hz-tf"><p><b>${t}</b> ${tx}</p><span class="row"><button type="button" class="b klein pri" data-act="${a}">${k}</button><button type="button" class="b klein" data-act="hz.nein" data-w="${w}">Not today</button></span></section>`;
 if(on('feierabend')&&!r.ab&&u>=opt('feierabend.ab')&&!nein('ab',D)&&(s.plan.length+s.faellig.length+s.fertig.length))return z('hz.abend','ab','End the day?',`${s.plan.length+s.faellig.length?pl(s.plan.length+s.faellig.length,'step is','steps are')+' still open.':'Everything planned is done.'}`,'End the day');
 return on('tagesstart')&&!r.st&&u<opt('feierabend.ab')&&!nein('st',D)?z('hz.start','st','Plan the day?','Sort out leftovers, choose, check against your hours.','Plan'):''};
let stunde=new Date().getHours();setInterval(()=>{const u=new Date().getHours();if(u!==stunde){stunde=u;if(S.v==='heute')later()}},30000);

let tsB=null;
const tsPlan=z=>{const s=satz(today()),l=new Map();for(const x of [...s.plan,...s.faellig])if(!z.raus.has(x.id))l.set(x.id,x);for(const[id,w]of Object.entries(z.rest))if(w==='heute'&&it(id))l.set(id,it(id));for(const id of z.w)if(it(id))l.set(id,it(id));return[...l.values()].filter(offen)};
const tsH=(z,x)=>{const D=today(),p=z.ph[x.id];return p===undefined&&z.h[x.id]?clamp(num(z.h[x.id]),0,999):bedarf({...x,pd:D,ph:p!==undefined?clamp(num(p),0,24):x.pd===D?x.ph:0},D)};
const tsSumme=z=>{const l=lastAm(today());return{h:l.getan+sum(tsPlan(z),x=>tsH(z,x)),da:l.da,ohne:tsPlan(z).filter(x=>!x.h&&!tsH(z,x)).length}};
const tsLeiste=z=>{const{h:H,da,ohne}=tsSumme(z),zu=H-da;return h`<div class="hz-kap" role="status"><div class="hz-kz"><b>${fN(H)} of ${std(da)}</b><span class="${zu>.05?'late':'mut'}">${zu>.05?std(zu)+' too much':std(-zu)+' free'}${ohne?`, ${ohne} without an estimate`:''}</span></div>${P.chart.meter(da?H/da*100:H?999:0,{color:zu>.05?'var(--warn)':'var(--act)',name:'Filled:'})}</div>`};
const TS=['What is left over?','What is on today?','Is there enough time?'];
const tsListe=z=>{const s=satz(today()),fest=[...s.plan,...s.faellig],fid=new Set([...fest,...s.rest].map(x=>x.id)),q=z.q.trim().toLowerCase(),v=rang().filter(x=>!fid.has(x.id)&&!z.w.has(x.id)&&!(x.pd>=today())&&dzPasst(x,q)).slice(0,q?20:8),ze=(x,an,sperr)=>h`<label class="pz" style="${P.col(x)}"><input type="checkbox" value="${x.id}" data-chg="hz.tsw" data-k="tw${x.id}"${an?h` checked`:''}${sperr?h` disabled`:''}><span class="pt"></span><span>${x.t}<small>${[root(x).t,x.h?std(restH(x)||x.h):'no estimate',frist(x)].filter(Boolean).join(', ')}</small></span></label>`;
 return h`${fest.map(x=>ze(x,!z.raus.has(x.id),x.pd!==today()))}${s.rest.filter(x=>z.rest[x.id]==='heute').map(x=>ze(x,true,true))}${[...z.w].map(it).filter(Boolean).map(x=>ze(x,true))}${v.map(x=>ze(x,false))}${q&&!v.length?h`<p class="mut mt">Nothing found.</p>`:''}`};
const tsHtml=()=>{
 const z=tsB.z,s=satz(today()),kn=(t,extra='')=>h`<div class="row hz-tsf">${z.n>z.ab?h`<button type="button" class="b" data-act="hz.tsn" data-n="-1">Back</button>`:''}<button type="button" class="b pri" data-act="${z.n<3?'hz.tsn':'hz.tsok'}" data-n="1">${t}</button>${extra}</div>`;
 const kopf=h`<ol class="hz-tsk">${TS.map((t,i)=>h`<li${i+1===z.n?h` aria-current="step"`:''}${i+1<z.n?h` class="da"`:''}><span>${i+1}</span>${t}</li>`)}</ol>`;
 if(z.n===1)return h`${kopf}<p class="mut mb">These steps were planned for earlier days and are still open.</p>${s.rest.map(x=>h`<div class="hz-oz" style="${P.col(x)}"><span class="hz-ot"><span class="pt"></span><span>${x.t}<small>${root(x).t}, was planned for ${tagName(x.pd)}</small></span></span><div class="seg" role="group" aria-label="${x.t}">${[['heute','Today'],['morgen','Tomorrow'],['vorrat','Backlog']].map(([k,t])=>h`<button type="button" class="b klein" data-act="hz.tsr" data-id="${x.id}" data-w="${k}" data-k="tr${x.id}${k}" aria-pressed="${z.rest[x.id]===k}">${t}</button>`)}</div></div>`)}${kn('Next')}`;
 if(z.n===2)return h`${kopf}${tsLeiste(z)}<input class="f" type="search" placeholder="Search steps" aria-label="Search steps" value="${z.q}" data-inp="hz.tsq" data-k="tsq"><div class="hz-tsl">${tsListe(z)}</div>${kn('Next')}`;
 const l=tsPlan(z),{h:H,da}=tsSumme(z);return h`${kopf}${tsLeiste(z)}<p class="mut mb">${!l.length?'You have not chosen anything yet.':H>da+.05?'Take something out or enter how much of it you will get done today.':'That fits. Add missing estimates if you like.'}</p>
 ${l.map(x=>h`<div class="hz-oz ts" style="${P.col(x)}"><span class="hz-ot"><span class="pt"></span><span>${x.t}<small>${root(x).t}${x.h?', estimated '+std(x.h):''}</small></span></span><label class="hz-th">${x.h?'today':'takes'} <input class="f" type="number" min="0" max="24" step="0.25" inputmode="decimal" value="${x.h?z.ph[x.id]??(x.pd===today()&&x.ph||''):z.h[x.id]??''}" placeholder="${x.h?fN(restH(x),2):''}" data-inp="${x.h?'hz.tsph':'hz.tsh'}" data-id="${x.id}" data-k="tp${x.id}" aria-label="${x.h?'Hours today':'Estimated hours'}: ${x.t}"> h</label>${on('top3')?h`<button type="button" class="b klein" data-act="hz.tst" data-id="${x.id}" data-k="tt${x.id}" aria-pressed="${z.top.includes(x.id)}">Top</button>`:''}${x.e===today()&&x.pd!==today()?h`<span class="hz-lz"></span>`:h`<button type="button" class="zu" data-act="hz.tsweg" data-id="${x.id}" aria-label="Take out ${x.t}"></button>`}</div>`)}${kn('Apply plan')}`};
act('hz.start',()=>{const s=satz(today()),ab=s.rest.length?1:2;tsB=blatt({title:'Plan the day',wide:true,cls:'hz-ts',html:'',onClose:b=>{if(tsB===b)tsB=null}});tsB.z={n:ab,ab,q:'',rest:karte(Object.fromEntries(s.rest.map(x=>[x.id,'heute']))),w:new Set(),raus:new Set(),ph:karte(),h:karte(),top:topL(today()).map(x=>x.id)};tsB.set(tsHtml)});
act('hz.tsn',b=>{tsB.z.n=clamp(tsB.z.n+ +b.dataset.n,tsB.z.ab,3);tsB.z.q='';tsB.set(tsHtml);$('.bi',tsB.el).scrollTop=0});act('hz.tsr',b=>{tsB.z.rest[b.dataset.id]=b.dataset.w;tsB.set(tsHtml)});
inp('hz.tsq',e=>{tsB.z.q=e.value;P.set($('.hz-tsl',tsB.el),tsListe(tsB.z))});
chg('hz.tsw',e=>{const z=tsB.z,x=it(e.value);if(x?.pd===today())e.checked?z.raus.delete(x.id):z.raus.add(x.id);else e.checked?z.w.add(e.value):z.w.delete(e.value);tsB.set(tsHtml)});
const tsLeisteNeu=()=>{const t=document.createElement('div');P.set(t,tsLeiste(tsB.z));$('.hz-kap',tsB.el)?.replaceWith(t.firstElementChild)};
inp('hz.tsph',e=>{tsB.z.ph[e.dataset.id]=e.value;tsLeisteNeu()});inp('hz.tsh',e=>{tsB.z.h[e.dataset.id]=e.value;tsLeisteNeu()});
act('hz.tst',b=>{const z=tsB.z,i=b.dataset.id,n=opt('top3.zahl');z.top=z.top.includes(i)?z.top.filter(k=>k!==i):[...z.top,i].slice(-n);tsB.set(tsHtml)});
act('hz.tsweg',b=>{const z=tsB.z,i=b.dataset.id;z.w.delete(i);if(z.rest[i])z.rest[i]='vorrat';if(it(i)?.pd===today())z.raus.add(i);z.top=z.top.filter(k=>k!==i);tsB.set(tsHtml)});
act('hz.tsok',()=>{const z=tsB.z,D=today(),l=tsPlan(z),im=new Set(l.map(x=>x.id)),ops=[];
 for(const x of l){const h1=z.h[x.id]?clamp(num(z.h[x.id]),0,999):x.h,ph=z.ph[x.id]!==undefined?clamp(num(z.ph[x.id]),0,24):x.pd===D?x.ph||0:0,pd=x.e===D&&!x.pd&&!ph?'':D;if((x.pd||'')!==pd||h1!==x.h||(x.ph||0)!==ph)ops.push([x.id,{...x,pd,h:h1,ph}])}
 for(const[id,w]of Object.entries(z.rest)){const x=it(id);if(x&&!im.has(id))ops.push(planOp(x,w==='morgen'?addD(D,1):''))}for(const id of z.raus){const x=it(id);if(x&&!im.has(id)&&x.pd===D)ops.push(planOp(x,''))}
 ops.push(['h/'+D,{...tagR(D),st:1,top:z.top.filter(i=>im.has(i)).join(' ')}]);tsB.close();save(ops,'Day planned')});

let abB=null;
const abL=()=>{const s=satz(today());return[...s.plan,...s.faellig,...s.rest]};
const abHtml=()=>{const z=abB.z,D=today(),mo=addD(D,1),l=abL(),n=satz(D).fertig.length,m=P.s.minuten(null,D,D),k=l.filter(x=>(z.w[x.id]||'morgen')==='morgen'),H=lastAm(mo).summe+sum(k,restH),da=P.s.stundenAm(mo),zu=H-da,gr=stdGrund(mo);
 return h`<p class="mb">${pl(n,'step','steps')} done${m?`, ${fMin(m)} tracked`:''}.</p>${l.length?h`<h3>What happens to the rest?</h3>${l.map(x=>{const w=z.w[x.id]||'morgen';return h`<div class="hz-oz" style="${P.col(x)}"><span class="hz-ot"><span class="pt"></span><span>${x.t}<small>${[root(x).t,x.h?std(restH(x)||x.h):'',frist(x)].filter(Boolean).join(', ')}</small></span></span><div class="seg" role="group" aria-label="${x.t}">${[['morgen','Tomorrow'],['tag','Later'],['vorrat','Backlog'],['fertig','Done']].map(([a,t])=>h`<button type="button" class="b klein" data-act="hz.abw" data-id="${x.id}" data-w="${a}" data-k="aw${x.id}${a}" aria-pressed="${w===a}">${t}</button>`)}</div>${w==='tag'?h`<input class="f" type="date" min="${mo}" value="${z.d[x.id]||''}" data-chg="hz.abd" data-id="${x.id}" aria-label="Day for ${x.t}">`:''}</div>`})}${k.length?h`<p class="${zu>.05?'late':'mut'} mt">${da?`Tomorrow: ${fN(H)} of ${std(da)} filled${zu>.05?`, ${std(zu)} too much`:''}.`:`You have no hours set aside for tomorrow${gr?` (${gr})`:''}.`}</p>`:''}`:h`<p class="mut">Everything planned for today is done.</p>`}
 <label class="fe mt"><span>One line about the day</span><input class="f" maxlength="200" value="${z.tx}" data-inp="hz.abt" data-k="abt" placeholder="What went well, what did I learn?"></label><p class="bad" role="alert" data-fehler></p><div class="row mt"><button type="button" class="b pri" data-act="hz.abok">End the day</button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div>`};
act('hz.abend',()=>{abB=blatt({title:'End the day',wide:true,html:'',onClose:b=>{if(abB===b)abB=null}});abB.z={w:karte(),d:karte(),tx:tagR(today()).tx||''};abB.set(abHtml)});
act('hz.abw',b=>{abB.z.w[b.dataset.id]=b.dataset.w;abB.set(abHtml)});chg('hz.abd',e=>{abB.z.d[e.dataset.id]=okD(e.value)});inp('hz.abt',e=>{abB.z.tx=e.value});
act('hz.abok',()=>{const z=abB.z,D=today(),ops=[];for(const x of abL()){const w=z.w[x.id]||'morgen';if(w==='tag'&&!(z.d[x.id]>D)){$('[data-fehler]',abB.el).textContent=`“${kurz(x.t,40)}” still needs a day.`;return}ops.push(w==='fertig'?[x.id,{...x,st:'fertig'}]:w==='vorrat'?planOp(x,''):planOp(x,w==='tag'?z.d[x.id]:addD(D,1)))}
 ops.push(['h/'+D,{...tagR(D),ab:1,tx:z.tx.trim().slice(0,200)}]);abB.close();save(ops,'Day ended')});

/* ==================== Time blocks ==================== */
/* Height of one hour: on the phone tall enough to hit half an hour comfortably */
const pxh=()=>phone()?84:56,blockLen=x=>clamp(Math.round((x.pd&&x.ph||restH(x)||x.h||1)*60),15,480);
/* Overlapping blocks stand side by side: sp column, von number of columns. Short blocks take half an hour in the picture (v), only the real time counts as an overlap. */
const blockL=D=>memo('hz-b'+D,()=>{const l=P.steps().filter(x=>x.pd===D&&minZ(x.pt)!==null&&!wartet(x)).map(x=>{const a=minZ(x.pt);const b=Math.min(1440,a+blockLen(x));return{x,a,b,v:Math.max(b,a+30),sp:0,von:1,mit:false}}).sort((p,q)=>p.a-q.a||q.b-p.b);
 for(let i=0;i<l.length;){let j=i+1,ende=l[i].v;while(j<l.length&&l[j].a<ende)ende=Math.max(ende,l[j++].v);const g=l.slice(i,j),sp=[];for(const z of g){let k=sp.findIndex(e=>e<=z.a);if(k<0)k=sp.length;sp[k]=z.v;z.sp=k}for(const z of g){z.von=sp.length;z.mit=g.some(y=>y!==z&&y.a<z.b&&z.a<y.b)}i=j}return l});
const jetztM=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
function blockHtml(D){
 const PXH=pxh(),l=blockL(D),m=jetztM(),ab=opt('zeitbloecke.von'),ende=opt('zeitbloecke.bis'),von=Math.min(D===today()?clamp(Math.floor(m/60)-1,Math.min(ab,ende-4),Math.max(0,ende-4)):ab,...l.map(z=>Math.floor(z.a/60))),bis=Math.min(24,Math.max(ende,von+1,D===today()?Math.ceil((m+1)/60):0,...l.map(z=>Math.ceil(z.b/60)))),y=m=>Math.round((m-von*60)/60*PXH),frei=[...satz(D).plan,...satz(D).faellig].filter(x=>!(x.pd===D&&x.pt)).length;
 return h`<section class="tafel hz-zb"><h3>Time blocks</h3><p class="mut mb">${frei?`${pl(frei,'step','steps')} without a time. `:''}${zieht()?'Drag a step to a time or click a free spot.':'Tap a free spot to plan something there.'}</p>
 <div class="hz-gr" data-scroll="hzgr"><div class="hz-gi" style="height:${(bis-von)*PXH+8}px">${Array.from({length:bis-von},(_,i)=>von+i).map(u=>h`<div class="hz-gs" style="top:${y(u*60)}px;height:${PXH}px"><span>${u}:00</span><button type="button" data-act="hz.bneu" data-w="${p2(u)}:00" data-d="${D}" aria-label="Plan something at ${u}:00"${P.dis()}></button><i data-ablage="hzzeit" data-w="${p2(u)}:00"></i><i data-ablage="hzzeit" data-w="${p2(u)}:30"></i></div>`)}
 ${D===today()&&m>=von*60&&m<=bis*60?h`<div class="hz-jz" data-hz-jetzt="${von}" style="top:${y(m)}px"><span>now</span></div>`:''}
 <div class="hz-bs">${l.map(z=>h`<div class="hz-bl${z.x.st==='fertig'?' done':''}${z.b-z.a<45?' kurz':''}" style="${P.col(z.x)};top:${y(z.a)}px;height:${y(z.v)-y(z.a)-2}px;left:${Math.round(z.sp/z.von*1e4)/100}%;width:${Math.round(1e4/z.von)/100}%" data-zieh="hzzeit" data-id="${z.x.id}"><button type="button" class="hz-bt" data-act="hz.bform" data-id="${z.x.id}" data-k="hb${z.x.id}"><b>${z.x.pt}</b> ${z.x.t}</button>${z.mit?h`<span class="late">overlaps</span>`:''}</div>`)}</div></div></div></section>`}
/* On the phone the browser also reports the context menu on a long press. It would be in the way while dragging. */
document.addEventListener('contextmenu',e=>{if(document.body.classList.contains('zieht')){e.preventDefault();e.stopPropagation()}},true);
/* While dragging, the grid scrolls along when the pointer is near its edge. The simulated move keeps the target in the core up to date. */
let roll=0;
document.addEventListener('pointermove',e=>{
 if(!e.isTrusted)return;clearInterval(roll);const zieh=()=>document.body.classList.contains('zieht'),g=zieh()&&$('.hz-gr');if(!g||g.scrollHeight<=g.clientHeight)return;
 const r=g.getBoundingClientRect(),x=e.clientX,y=e.clientY,v=x<r.left||x>r.right?0:Math.abs(y-r.top-12)<28?-7:Math.abs(y-r.bottom+12)<28?7:0;
 if(v)roll=setInterval(()=>{const a=g.scrollTop;if(zieh())g.scrollTop+=v;if(g.scrollTop===a){clearInterval(roll);return}document.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y,pointerId:e.pointerId,pointerType:e.pointerType}))},16)});
P.drop('hzzeit',(id,w)=>{if(minZ(w)!==null)plane([id],tagZ(),{pt:w})});
/* Next free half hour */
const luecke=D=>{const l=blockL(D),ende=opt('zeitbloecke.bis')*60;let a=Math.max(opt('zeitbloecke.von')*60,D===today()?Math.ceil(jetztM()/30)*30:9*60);for(let i=0;i<48&&a<ende;i++,a+=30)if(!l.some(z=>z.a<a+30&&z.b>a))return zMin(a);return'09:00'};
async function blockForm(id,D,pt=''){const x=it(id);if(!x)return;const r=restH(x),w=await P.form({title:'Time block',text:x.t,values:{d:D,pt:pt||x.pd===D&&x.pt||luecke(D),h:x.pd===D&&x.ph||r||x.h||''},fields:[{id:'d',name:'Day',type:'date',pflicht:true},{id:'pt',name:'Starts at',type:'time',help:'Leave empty to remove the time.'},{id:'h',name:'Duration',type:'num',unit:'h',min:0,max:16,step:.25,help:x.h?'If it differs from the estimate, it only applies to this day.':'Is saved as the estimate.'}]}),y=it(id);
 if(w&&y)patch(id,{pd:w.d,pt:w.pt,h:y.h||w.h,ph:y.h&&w.h&&Math.abs(w.h-restH(y))>.01?w.h:''},w.pt?`Planned for ${tagName(w.d)} at ${w.pt}`:'Time removed')}
act('hz.bform',b=>{const x=it(b.dataset.id);if(x)blockForm(x.id,x.pd)});
let bnB=null;
act('hz.bneu',b=>{const D=okD(b.dataset.d)||today(),w=b.dataset.w,l=[...satz(D).plan,...satz(D).faellig].filter(x=>!(x.pd===D&&x.pt));bnB=blatt({title:`Plan something at ${+w.slice(0,2)}:00`,cls:'menue',onClose:b=>{if(bnB===b)bnB=null},html:h`${l.length?l.map(x=>h`<button type="button" class="mz hz-mz" data-act="hz.bnimm" data-id="${x.id}" style="${P.col(x)}"><b>${x.t}</b><small>${root(x).t}${x.h?', '+std(restH(x)||x.h):''}</small></button>`):h`<p class="mut mb">All steps of this day already have a time.</p>`}<button type="button" class="b mt" data-act="hz.bmehr">Choose another step</button>`});bnB.z={D,w}});
act('hz.bnimm',b=>{const{D,w}=bnB.z,id=b.dataset.id;bnB.close();plane([id],D,{pt:w})});
act('hz.bmehr',async()=>{const{D,w}=bnB.z;bnB.close();const r=await P.pick({title:`Plan something at ${+w.slice(0,2)}:00`,filter:x=>dran(x)});if(r?.length)plane([r[0]],D,{pt:w})});

/* ==================== Week ==================== */
let woA='',woQ='',woAlle=false;const woM=()=>montag(okD(woA)||today());
act('hz.wschieb',b=>{const m=addD(woM(),7*+b.dataset.n);woA=m===montag(today())?'':m;later()});act('hz.wjetzt',()=>{woA='';later()});act('hz.walle',()=>{woAlle=!woAlle;later()});
/* What does not fit into a day runs on into the following days */
const fluss=bis=>memo('hz-fl'+bis,()=>{const m=new Map();let r=0;for(let D=today(),i=0;D<=bis&&i<150;i++,D=addD(D,1)){const l=lastAm(D),w=l.offen+r-Math.max(0,l.da-l.getan),raus=w>.05?w:0;m.set(D,{rein:r,raus});r=raus}return m});
const woKlein=(x,D)=>{const r=[];if(x.h)r.push(std(x.pd===D&&x.ph?x.ph:restH(x)||x.h));else r.push('no estimate');if(x.pt&&on('zeitbloecke')&&x.pd===D)r.unshift(x.pt);if(x.e)r.push(x.e<today()?h`<span class="hz-ue">${frist(x)}</span>`:x.e===D?'due that day':frist(x));return h`<small class="hz-m">${r.map(z=>typeof z==='string'?h`<span>${z}</span>`:z)}</small>`};
const woKarte=(x,D='')=>h`<div class="hz-wc${x.st==='fertig'?' done':''}" style="${P.col(x)}"${offen(x)?h` data-zieh="hztag" data-id="${x.id}"`:''}>${P.box(x)}<span class="rt">${P.tit(x,'woche')}${woKlein(x,D)}</span>${offen(x)?h`<button type="button" class="hz-k kal" data-act="hz.wann" data-id="${x.id}" data-k="hw${x.id}"${P.dis()} aria-label="Choose a day: ${x.t}" data-tip="Choose a day"></button>`:''}</div>`;
/* mit: what still fits in here from overfull days before. Only the day that is too full itself turns red. */
const woTag=(D,bis)=>{const T=today(),s=satz(D),l=lastAm(D),war=D<T,mit=war?0:Math.max(0,Math.min(fluss(bis).get(D)?.rein||0,l.da-l.summe)),H=l.summe+mit,zu=l.summe-l.da,gr=stdGrund(D),li=[...s.plan,...s.faellig],offenW=!war&&zu>.05;
 return h`<section class="hz-wt${D===T?' heute':''}${war?' war':''}"${war?'':h` data-ablage="hztag" data-w="${D}"`} aria-label="${fDl(D)}"><div class="hz-wk"><h3>${WT[wtag(D)]} <span>${fDk(D)}${D===T?', today':''}</span></h3>${war||!phone()?'':h`<button type="button" class="hz-wpk" data-act="hz.dazu" data-w="${D}"${P.dis()} aria-label="Add a step for ${fDl(D)}"></button>`}<span class="hz-wz${offenW&&l.da?' late':''}" data-tip="${std(l.offen)} open${l.getan?`, ${std(l.getan)} done or tracked`:''}${mit?`, ${std(mit)} from the days before`:''}\n${std(l.da)} available${gr?` (${gr})`:''}">${war?(l.getan?std(l.getan):''):l.da?`${fN(H)} of ${std(l.da)}`:gr||'no hours'}</span></div>
 ${war?'':P.chart.meter(l.da?H/l.da*100:H>.01?999:0,{color:offenW?'var(--warn)':'var(--act)',name:'Filled:'})}${mit>=.05?h`<p class="mut hz-wv">${std(mit)} of it from the days before</p>`:''}
 ${war?(li.length?h`<p class="mut">${pl(li.length,'step','steps')} left open</p>`:''):li.map(x=>woKarte(x,D))}${s.fertig.length?h`<details class="hz-kl" data-auf="hz-wf${war?1:0}"${P.auf('hz-wf'+(war?1:0),false)}><summary>${s.fertig.length} done</summary>${s.fertig.map(x=>woKarte(x,D))}</details>`:''}${war?(li.length||s.fertig.length?'':h`<p class="mut">Nothing recorded</p>`):phone()?'':h`<button type="button" class="hz-wp" data-act="hz.dazu" data-w="${D}"${P.dis()} aria-label="Add a step for ${fDl(D)}">Add a step</button>`}</section>`};
const woVorrat=mo=>{const T=today(),bis=addD(mo,6),s=satz(T),q=woQ.trim().toLowerCase(),dr=[...s.rest,...s.spaet].filter(x=>dzPasst(x,q)),im=new Set(dr.map(x=>x.id)),we=rang().filter(x=>!im.has(x.id)&&!(x.pd>=T)&&!(x.pd&&x.pd<T)&&!(x.e&&x.e>=(mo<T?T:mo)&&x.e<=bis)&&dzPasst(x,q)),n1=woAlle||q?60:6,n2=woAlle||q?60:10;
 return h`${dr.length?h`<h4>Left over or overdue <span>${dr.length}</span></h4>${dr.slice(0,n1).map(x=>woKarte(x))}`:''}${we.length?h`<h4>Possible next <span>${we.length}</span></h4>${we.slice(0,n2).map(x=>woKarte(x))}`:''}${!dr.length&&!we.length?h`<p class="mut">${q?'Nothing found.':'Every open step has a day or its turn has not come yet.'}</p>`:''}${!q&&(dr.length>n1||we.length>n2||woAlle)?h`<button type="button" class="b klein mt" data-act="hz.walle">${woAlle?'Show less':'Show more'}</button>`:''}`};
inp('hz.wq',e=>{woQ=e.value;P.set($('#hz-vr'),woVorrat(woM()))});
view({id:'woche',fn:'woche',gr:'heute',name:'Week',html(){
 const mo=woM(),bis=addD(mo,6),T=today(),tage=Array.from({length:7},(_,i)=>addD(mo,i)),n=diffD(montag(T),mo)/7,L=tage.map(lastAm),H=sum(L,l=>l.summe),da=sum(L,l=>l.da),ohne=sum(L,l=>l.ohne.length),raus=bis>=T?fluss(bis).get(bis)?.raus||0:0,zu=H-da;
 if(!P.steps().length)return P.empty('Here you spread steps over the days. First create a goal with steps.',h`<button type="button" class="b pri" data-act="${P.items().length?'hz.neu':'hz.erstes'}">${P.items().length?'Create a step':'Create your first goal'}</button>`);
 return h`<div class="kopf hz-kopf"><div class="hz-tk">${pf('hz.wschieb',-1,'Back one week')}<h2>${n===0?phone()?'Week '+(+P.kw(mo).slice(6)):'This week':n===1?'Next week':n===-1?'Last week':'Week '+(+P.kw(mo).slice(6))} <span>${+mo.slice(8)}${mo.slice(5,7)===bis.slice(5,7)?'':' '+MON[+mo.slice(5,7)-1]} to ${+bis.slice(8)} ${MON[+bis.slice(5,7)-1]}${bis.slice(0,4)===T.slice(0,4)?'':' '+bis.slice(0,4)}</span></h2>${pf('hz.wschieb',1,'Forward one week')}${n?h`<button type="button" class="b klein" data-act="hz.wjetzt">This week</button>`:''}</div></div>
 <div class="hz-wo"><div class="hz-wg"><section class="hz-wt ganz"><div class="hz-wk"><h3>Whole week</h3><span class="hz-wz${zu>.05?' late':''}">${fN(H)} of ${std(da)}</span></div>${P.chart.meter(da?H/da*100:H?999:0,{color:zu>.05?'var(--warn)':'var(--act)',name:'Filled:'})}
 <p class="mut">${zu>.05?`${std(zu)} more than you have time for.`:raus>.05?`${std(raus)} will not fit in by Sunday.`:bis<T?`${std(H)} done or tracked.`:`${std(-zu)} still free.`}${ohne?` ${pl(ohne,'step','steps')} without an estimate.`:''}</p>${bis<T?'':h`<button type="button" class="b klein pri" data-act="hz.fuell"${P.dis()}>Fill the week automatically</button>`}${on('kapazitaet')&&!(phone()&&da)?h`<button type="button" class="hz-tx" data-act="hz.std">Adjust hours</button>`:''}</section>${phone()&&n===0&&tage[0]<T?h`<details class="hz-kl hz-wvt" data-auf="hz-wvt"${P.auf('hz-wvt')}><summary>${pl(wtag(T),'past day','past days')}</summary>${tage.filter(D=>D<T).map(D=>woTag(D,bis))}</details>${tage.filter(D=>D>=T).map(D=>woTag(D,bis))}`:tage.map(D=>woTag(D,bis))}</div>
 <aside class="hz-vr" data-ablage="hztag" data-w="" aria-label="Backlog"><h3>Backlog</h3><p class="mut">Steps without a fixed day. ${phone()?'Tap the calendar to choose a day.':'Drag them to a day or choose one with the calendar.'}</p><input class="f" type="search" id="hz-wq" placeholder="Search the backlog" aria-label="Search the backlog" value="${woQ}" data-inp="hz.wq"><div id="hz-vr">${woVorrat(mo)}</div></aside></div>`}});
P.drop('hztag',(id,w)=>plane([id],okD(w)));

/* ---- Filling the week ---- First due and left-over steps by value, then the order from “Up next”. Each step goes to the first day it fits into; large ones run over several days.
   It calculates like the week view: Due steps without a planned day take up their day (vor) until they get a better one, excess runs on. So the week still fits after applying.
   At the very front is what finds no room on its day: It needs the time before. In the evening only what is left until the end of the day (time blocks, otherwise 22:00) counts for today. */
function fuelle(mo){
 const T=today(),von=mo<T?T:mo,bis=addD(mo,6),luft=1-opt('woche.luft')/100,ann=opt('woche.annahme'),r={tage:[],block:[],warte:[],gross:[],eng:[],frei:0,abend:0,spaet:false},ende=opt('zeitbloecke.bis'),bleibt=Math.max(0,ende-jetztM()/60);if(bis<T)return r;
 const braucht=x=>x.h?Math.max(.25,restH(x)):ann,al=[],vor=new Map(),ab0=addD(von,-120);
 for(let D=ab0>T?ab0:T,i=0;D<=bis&&i<130;i++,D=addD(D,1)){const l=lastAm(D),s=satz(D),t={D,da:l.da,last:l.getan+sum(s.plan,x=>bedarf(x,D)||(x.h?0:ann))+sum(s.faellig,braucht),frei:0,neu:[],rest:D===T?bleibt:24};al.push(t);for(const x of s.faellig)vor.set(x.id,t)}
 const tage=r.tage=al.filter(t=>t.D>=von),rechne=()=>{let ue=0;for(const t of al){const soll=t.last+ue;ue=Math.max(0,soll-t.da);t.voll=soll>t.da*luft+.01;t.frei=Math.max(0,Math.min(t.da*luft-soll,t.rest))}r.frei=sum(tage,t=>t.frei)};rechne();if(von===T){r.spaet=bleibt<.25;if(!r.spaet&&tage[0].frei>=bleibt)r.abend=ende}
 const pos=new Map(rang().map((x,i)=>[x.id,i])),kand=[];for(const x of P.open()){if(x.pd>=T||x.s>bis)continue;const muss=!!x.e&&x.e<=bis||!!x.pd;if(wartet(x)){if(muss)r.warte.push(x);continue}if(blockiert(x)){if(muss)r.block.push(x);continue}const fest=x.e>=von&&x.e<=bis;kand.push({x,muss,fest,vorn:fest&&!!vor.get(x.id)?.voll,w:P.s.wert(x),n:braucht(x),ohne:!x.h})}
 kand.sort((a,b)=>+b.vorn-+a.vorn||+b.muss-+a.muss||(a.vorn?a.x.e.localeCompare(b.x.e)||b.w-a.w:a.muss?b.w-a.w||nachE(a.x,b.x):(pos.get(a.x.id)??1e6)-(pos.get(b.x.id)??1e6)));
 /* Steps that are too large are named: all that are due, otherwise the best three */
 let gr=0;for(const z of kand.slice(0,200)){const x=z.x,v=vor.get(x.id);if(!v&&r.frei<.25)continue;if(v){v.last-=z.n;rechne()}
  const ab=x.s>von?x.s:von,end=z.fest?x.e:bis,ok=tage.filter(t=>t.D>=ab&&t.D<=end),geht=f=>f>=Math.max(.25,z.n-.25)-1e-6,j=ok.findIndex(t=>t.frei>=.25-1e-6);
  let i=ok.findIndex(t=>geht(t.frei));if(i<0&&geht(sum(ok,t=>t.frei)))i=j;
  if(i<0){if(v)v.last+=z.n;if(j>=0&&(z.muss?r.gross.length<8:++gr<4))r.gross.push({...z,D:ok[j].D});else if(z.fest)r.eng.push(x)}
  else{ok[i].neu.push(z);let m=z.n;for(let k=i;k<ok.length&&m>0;k++){const n=Math.min(m,ok[k].frei);ok[k].last+=n;ok[k].rest-=n;m-=n}}
  rechne()}
 return r}
const fuGrund=(z,mo)=>{const x=z.x,T=today();return[x.e&&x.e<T?frist(x):x.e&&x.e<=addD(mo,6)?'due '+fDw(x.e):x.pd&&x.pd<T?`was planned for ${tagName(x.pd)}`:`high up in “${P.s.naechsteName()}”`+(x.e?', '+frist(x):''),z.ohne?`no estimate, assuming ${std(z.n)}`:std(z.n)].filter(Boolean).join(', ')};
let fuB=null;
const fuHtml=()=>{const{mo,f,aus,dazu}=fuB.z,n=f.tage.reduce((a,t)=>a+t.neu.filter(z=>!aus.has(z.x.id)).length,0)+dazu.size,H=sum(f.tage,t=>sum(t.neu.filter(z=>!aus.has(z.x.id)),z=>z.n))+sum(f.gross.filter(z=>dazu.has(z.x.id)),z=>z.n),ze=(z,an,a)=>h`<label class="pz" style="${P.col(z.x)}"><input type="checkbox" value="${z.x.id}" data-chg="${a}"${an?h` checked`:''}><span class="pt"></span><span>${z.x.t}<small>${root(z.x).t}, ${fuGrund(z,mo)}</small></span></label>`,na=(t,l)=>l.length?h`<p class="mut mt">${t}: ${l.slice(0,6).map(x=>x.t).join(', ')}${l.length>6?` and ${l.length-6} more`:''}.</p>`:'';
 const gibt=f.tage.some(t=>t.neu.length);return h`<p class="mut mb">${gibt?`Suggestion for ${std(H)}. What is due comes first, then the order from “${P.s.naechsteName()}”. ${opt('woche.luft')?fP(opt('woche.luft'))+' of your time stays free. ':''}${f.spaet?'It is too late for today. ':f.abend?`Today only the time until ${f.abend}:00 counts. `:''}Steps that are already planned stay where they are.`:f.spaet&&f.tage.length===1?'There is no time left in this week.':f.frei<.25?'The week is already full. Postpone something or adjust your hours.':'Right now there is no step that fits into the free hours.'}</p>
 ${f.tage.filter(t=>t.neu.length).map(t=>h`<h3 class="hz-fd">${fDl(t.D)}${stdGrund(t.D)?h` <span>${stdGrund(t.D)}</span>`:''}</h3>${t.neu.map(z=>ze(z,!aus.has(z.x.id),'hz.fuw'))}`)}
 ${f.gross.length?h`<h3 class="hz-fd">Does not fit completely</h3><p class="mut">If ticked, they start on the day shown and run on into the days after it.</p>${f.gross.map(z=>h`<div class="hz-fg">${ze(z,dazu.has(z.x.id),'hz.fug')}<span class="mut">${fDw(z.D)}</span></div>`)}`:''}
 ${na('No free time before the date',f.eng)}${na('Left out because something else has to be done first',f.block)}${na('Left out because you are waiting for someone',f.warte)}
 <div class="hz-ofuss">${gibt||f.gross.length?h`<button type="button" class="b pri" data-act="hz.fuok"${n?'':h` disabled`}>${n?'Plan '+pl(n,'step','steps'):'Plan'}</button><button type="button" class="b" data-act="blatt.zu">Cancel</button>`:h`<button type="button" class="b pri" data-act="hz.funa">Fill next week</button>${on('kapazitaet')?h`<button type="button" class="b" data-act="hz.fustd">Adjust hours</button>`:''}<button type="button" class="b" data-act="blatt.zu">Close</button>`}</div>`};
act('hz.fustd',b=>{b.closest('dialog').close();act_('hz.std')});act('hz.funa',b=>{const mo=addD(fuB.z.mo,7);b.closest('dialog').close();fuelleS(mo)});
function fuelleS(mo){fuB=blatt({title:mo===montag(today())?'Fill this week':`Fill the week from ${fDk(mo)}`,wide:true,html:'',onClose:b=>{if(fuB===b)fuB=null}});fuB.z={mo,f:fuelle(mo),aus:new Set(),dazu:new Set()};P.set($('.bi',fuB.el),fuHtml())}
act('hz.fuell',b=>{b.closest('dialog')?.close();fuelleS(S.v==='woche'?woM():montag(today()))});
const fuNeu=()=>{const i=$('.bi',fuB.el),y=i.scrollTop,z=P.fokus(i);P.set(i,fuHtml());i.scrollTop=y;z()};
chg('hz.fuw',e=>{const a=fuB.z.aus;e.checked?a.delete(e.value):a.add(e.value);fuNeu()});chg('hz.fug',e=>{const a=fuB.z.dazu;e.checked?a.add(e.value):a.delete(e.value);fuNeu()});
act('hz.fuok',()=>{const{f,aus,dazu}=fuB.z,ops=[];for(const t of f.tage)for(const z of t.neu){const x=it(z.x.id);if(x&&offen(x)&&!aus.has(x.id))ops.push(planOp(x,t.D))}for(const z of f.gross){const x=it(z.x.id);if(x&&offen(x)&&dazu.has(x.id))ops.push(planOp(x,z.D))}fuB.close();if(ops.length)save(ops,`${pl(ops.length,'step','steps')} planned`)});

/* ==================== Time report ==================== */
let zA='',zMehr=false;const zPer=()=>['w','m','j'].includes(S.hzZP)?S.hzZP:'w';
act('hz.zper',b=>{S.hzZP=b.dataset.w;zA='';zMehr=false;keep();later()});act('hz.zmehr',()=>{zMehr=!zMehr;later()});act('hz.zjetzt',()=>{zA='';later()});
act('hz.zschieb',b=>{const per=zPer(),a=P.zr(per,okD(zA)||today()).von,n=+b.dataset.n;zA=per==='w'?addD(a,7*n):P.addM(a,per==='m'?n:12*n);zMehr=false;later()});
const FARBE=id=>{const x=it(id);return x?P.chart.color(area(x)):'var(--mut)'};
const zTitel=(per,z)=>per==='w'?`${fDk(z.von)} to ${fD(z.bis)}`:per==='m'?P.fMon(z.von):z.von.slice(0,4);
/* Estimate and reality: completed steps of the period that have both */
const zVergl=z=>{let h1=0,m=0,n=0;for(const x of P.steps())if(x.st==='fertig'&&x.d>=z.von&&x.d<=z.bis&&x.h){const t=minuten(x.id);if(t){n++;h1+=x.h;m+=t}}return n?{n,h:h1,m}:null};
/* The last six weeks for comparison, as soon as an earlier one has tracked time */
act('hz.zwoche',b=>{const D=okD(b.dataset.w);zA=D===montag(today())?'':D;zMehr=false;later()});
const zWochen=mo=>{const tage=D=>Array.from({length:7},(_,i)=>addD(D,i)),l=Array.from({length:6},(_,i)=>addD(mo,-7*i)).map(D=>({D,bis:addD(D,6),m:minuten(null,D,addD(D,6)),da:sum(tage(D),t=>P.s.stundenAm(t))}));while(l.length&&!l[l.length-1].m)l.pop();
 return l.length<2?'':h`<h3 class="mt">Last weeks</h3>${l.map(z=>h`<button type="button" class="hz-wr" data-act="hz.zwoche" data-w="${z.D}" data-k="zw${z.D}"${z.D===mo?h` aria-current="true"`:''}><span>${fDk(z.D)} to ${fDk(z.bis)}</span>${P.chart.meter(z.da?z.m/60/z.da*100:z.m?100:0,{name:'Tracked:'})}<b>${fMin(z.m)}${z.da>.05?` of ${std(z.da)}`:''}</b></button>`)}`};
view({id:'zeiten',fn:'zeiten',gr:'heute',name:'Time report',html(){
 const T=today(),l=zeitListe(),nach=h`<button type="button" class="b klein" data-act="hz.nach"${P.dis()}>Add time</button>`;
 if(!l.length)return h`${P.empty('No time has been tracked yet. Start it in “Today” with the button next to a step or add it by hand.',h`<div class="row"><button type="button" class="b pri" data-v="heute"${on('heute')?'':h` hidden`}>Go to Today</button>${nach}</div>`)}`;
 const per=zPer(),z=P.zr(per,okD(zA)||T),im=l.filter(e=>e.d>=z.von&&e.d<=z.bis),ges=sum(im,e=>e.m),tage=new Set(im.map(e=>e.d)).size,bis=z.bis<T?z.bis:T,ist=T>=z.von&&T<=z.bis;
 let da=0;for(let D=z.von,i=0;D<=bis&&i<400;i++,D=addD(D,1))da+=P.s.stundenAm(D);
 const xs=per==='j'?MON.map((_,i)=>z.von.slice(0,5)+p2(i+1)):Array.from({length:z.tage},(_,i)=>addD(z.von,i)),idx=new Map(xs.map((k,i)=>[k,i])),je=new Map(),ziel=new Map();
 for(const e of im){const x=it(e.id),b=x?area(x):'',i=idx.get(per==='j'?e.d.slice(0,7):e.d);if(!je.has(b))je.set(b,xs.map(()=>0));je.get(b)[i]+=e.m/60;const g=x?root(x).id:'';ziel.set(g,(ziel.get(g)||0)+e.m)}
 const series=[...Object.keys(AREA),''].filter(b=>je.has(b)).map(b=>({name:b?AREA[b]:'Deleted steps',color:b?P.chart.color(b):'var(--mut)',v:je.get(b)})),vg=zVergl(z),zeigL=zMehr?im.slice(0,600):im.slice(0,14);let tag='';
 return h`<div class="kopf hz-kopf"><div class="hz-tk">${pf('hz.zschieb',-1,'Previous period')}<h2>${phone()?'':'Time report '}<span>${zTitel(per,z)}</span></h2>${pf('hz.zschieb',1,'Next period')}${ist?'':h`<button type="button" class="b klein" data-act="hz.zjetzt">Go to today</button>`}</div><div class="row">${P.seg('hz.zper',{w:'Week',m:'Month',j:'Year'},per,'Period')}${nach}</div></div>
 <div class="kzn">${P.stat({name:'Tracked',wert:stdMin(ges)+' h',zusatz:tage?`on ${pl(tage,'day','days')}`:'in this period'})}${tage?P.stat({name:'Average',wert:fMin(ges/tage),zusatz:'per day with tracked time'}):''}${da>.05?P.stat({name:'Of your hours',wert:fP(ges/60/da*100),zusatz:`${std(da)}${ist?' up to today':''}`,tip:'Tracked time divided by the hours you have set aside for the plan.'}):''}${vg?P.stat({name:'Tracked vs. estimated',wert:`${stdMin(vg.m)} vs. ${std(vg.h)}`,zusatz:pl(vg.n,'completed step','completed steps'),tip:'Only completed steps with an estimate and tracked time.'}):''}</div>
 ${im.length?h`<div class="hz-zg"><section>${P.chart.cols({id:'hz-z'+per,x:xs.map(k=>per==='j'?MON[+k.slice(5)-1].slice(0,3):per==='w'?fDw(k):String(+k.slice(8))),series,fmt:v=>fMin(v*60),y:v=>fN(v)+' h',label:'Tracked hours by area',kopf:per==='j'?'Month':'Day'})}${per==='w'?zWochen(z.von):''}</section>
 <section><h3 class="mb">By area</h3>${P.chart.rank(series.map(q=>({name:q.name,v:sum(q.v),color:q.color,text:`${fMin(sum(q.v)*60)}, ${fP(sum(q.v)*60/ges*100)}`})).sort((a,b)=>b.v-a.v))}<h3 class="mt mb">By goal</h3>${P.chart.rank([...ziel].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([id,m])=>({name:id?it(id).t:'Deleted steps',ed:id||undefined,v:m,color:FARBE(id),text:fMin(m)})))}</section></div>
 <section class="hz-ab"><div class="hz-ah"><h3>Entries</h3><span class="mut">Tap to change</span></div>${zeigL.map(e=>{const x=it(e.id),neu=e.d!==tag;tag=e.d;return h`${neu?h`<h4 class="hz-zd">${fDl(e.d)} <span>${fMin(minuten(null,e.d,e.d))}</span></h4>`:''}<button type="button" class="hz-ze" data-act="hz.korr" data-id="${e.id}" data-d="${e.d}" data-k="ze${e.id}${e.d}"${x?h` style="${P.col(x)}"`:''}${P.dis()}><span class="pt"></span><span class="rt">${x?x.t:'Deleted step'}${x&&x.p?h`<small>${anc(x).map(a=>a.t).reverse().join(', ')}</small>`:''}</span><b>${fMin(e.m)}</b></button>`})}${im.length>14?h`<button type="button" class="b klein mt" data-act="hz.zmehr">${zMehr?'Show less':`Show all ${im.length} entries`}</button>`:''}</section>`:h`<p class="mut">No time has been tracked in this period.</p>`}
 ${laeuft()?h`<p class="mut mt">The running time is added as soon as you stop it.</p>`:''}`}});

/* ==================== In other views ==================== */
/* The entry folds up long lists of actions, then the time button is shown here as well */
const dlHtml=x=>{const m=minuten(x.id),bl=leer(x),l=bl?zeitListe().filter(e=>e.id===x.id):[],pc=x.h?m/x.h/.6:0,an=laeuft()?.id===x.id,ak=P.rw?P.aktionen(x):[],zk=ak.length>6&&ak.find(a=>a.id==='hz-zeit');
 return h`<h3>Time</h3><p>${m?`${fMin(m)} tracked`:'No time tracked yet'}${bl&&x.h?`, estimated ${std(x.h)}`:bl&&m?', no estimate':''}.${an?' The timer is running.':''}${m&&bl&&x.h?` ${m>x.h*60?`${fMin(m-x.h*60)} more than estimated.`:`${fMin(x.h*60-m)} left.`}`:''}</p>${m&&bl&&x.h?P.chart.meter(pc,{color:pc>100?'var(--warn)':P.chart.color(area(x)),name:'Share of the estimate:'}):''}
 ${bl?h`<div class="row">${zk?h`<button type="button" class="b klein" data-act="aktion" data-id="${x.id}" data-w="hz-zeit">${zk.name}</button>`:''}${l.slice(0,3).map(e=>h`<button type="button" class="b klein" data-act="hz.korr" data-id="${x.id}" data-d="${e.d}"${P.dis()}>${tagName(e.d)}: ${fMin(e.m)}</button>`)}<button type="button" class="b klein" data-act="hz.nach" data-id="${x.id}"${P.dis()}>Add time</button></div>`:''}`};
P.slot('dialog','timer',x=>leer(x)&&x.p||minuten(x.id)?h`<section class="hz-dl" data-hz-dl="${x.id}">${dlHtml(x)}</section>`:'');
/* The entry stays open while the time is changed in a second window */
P.hook('draw','timer',()=>{const e=$('#ed[open] [data-hz-dl]'),x=e&&it(e.dataset.hzDl);if(x)P.set(e,dlHtml(x))});
P.slot('ziel','timer',x=>{const m=minuten(x.id);if(!m)return'';const w=minuten(x.id,addD(today(),-6),today());return h`<p class="note hz-zi">Tracked time: ${fMin(m)}${w?`, ${fMin(w)} of it in the last 7 days`:''}.</p>`});
P.slot('uebersicht','zeiten',()=>{const T=today(),mo=montag(T),v=Array.from({length:7},(_,i)=>minuten(null,addD(mo,i),addD(mo,i))),m=sum(v);if(!zeitListe().length)return'';return h`<section class="tafel"><h3>Time this week</h3><p><b>${fMin(m)}</b> <span class="mut">of ${std(sum(v.map((_,i)=>P.s.stundenAm(addD(mo,i)))))}</span></p><div class="hz-7" role="img" aria-label="${v.map((n,i)=>WT[i]+' '+fMin(n)).join(', ')}">${v.map((n,i)=>h`<span data-tip="${fDw(addD(mo,i))}: ${fMin(n)}"><i style="height:${Math.round(n/Math.max(60,...v)*100)}%"></i><small>${WT[i]}</small></span>`)}</div><button type="button" class="b klein mt" data-v="zeiten">Open time report</button></section>`});

/* Energy in the filter row */
P.filter({fn:'energie',id:'hz-en',chip:()=>{const f=String(S.hzEnF??'');return f!==''&&[{1:'Low energy',2:'Medium energy',3:'High energy',0:'Energy not set'}[f],()=>{S.hzEnF='';keep();later()}]},html:()=>h`<select class="f" data-chg="hz.enf" data-k="enf" aria-label="Energy">${Object.entries({'':'Any energy',1:'Low energy',2:'Medium energy',3:'High energy',0:'Not set'}).sort((a,b)=>a[0]===''?-1:b[0]===''?1:0).map(([k,t])=>h`<option value="${k}"${String(S.hzEnF??'')===k?h` selected`:''}>${t}</option>`)}</select>`,test:x=>{const f=String(S.hzEnF??'');return f===''||leer(x)&&!!x.p&&(f==='0'?!x.en:String(x.en||'')===f)}});
chg('hz.enf',e=>{S.hzEnF=e.value;keep();later()});
P.badge('energie',(x,wo)=>enN(x)&&offen(x)&&!['heute','knapp','woche'].includes(wo)?h`<span class="mk">${enN(x)} energy</span>`:'');

/* Commands */
P.cmd({fn:'heute',name:'Sort out overdue steps',run:()=>act_('hz.ordnen')});
P.cmd({fn:'heute',name:'Pick a step for today',run:()=>act_('hz.dazu')});
P.cmd({fn:'woche',name:'Fill the week automatically',run:()=>fuelleS(S.v==='woche'?woM():montag(today()))});
P.cmd({fn:'kapazitaet',name:'Set hours per weekday',run:()=>act_('hz.std')});
P.hook('hn-menue','kapazitaet',()=>['heute','woche'].includes(S.v)&&P.rw?[{name:'Your hours',sub:'Per weekday, vacation, days off',run:()=>act_('hz.std')}]:[]);
P.cmd({fn:'timer',name:'Stop time',run:()=>laeuft()?stoppe():P.toast('No timer is running.')});
P.cmd({fn:'timer',name:'Add time',run:()=>nachtrag('')});
P.cmd({fn:'fokus',name:'Open focus',run:()=>{const l=laeuft(),x=l&&it(l.id)||tagFolge()[0]||rang()[0];x?fokus(x.id):P.toast('There is no open step.')}});
P.cmd({fn:'passtjetzt',name:'What fits now?',run:()=>act_('hz.passt')});P.cmd({fn:'zufall',name:'Draw a random step',run:()=>act_('hz.zufall')});
P.cmd({fn:'tagesstart',name:'Plan the day',run:()=>act_('hz.start')});P.cmd({fn:'feierabend',name:'End the day',run:()=>act_('hz.abend')});
/* Suggestions for the optimizer */
P.hint({fn:'woche',id:'hz-woche',run:()=>{const mo=montag(today()),f=fuelle(mo),n=f.tage.reduce((a,t)=>a+t.neu.length,0);return n?[{id:'hz-woche-'+mo,art:'Week plan',titel:'There is still room in this week',text:`${pl(n,'step fits','steps fit')} into your free hours. You see which ones beforehand.`,gewinn:45,label:'',go:()=>{P.go('woche');fuelleS(mo)}}]:[]}});
P.hint({fn:'heute',id:'hz-schaetz',run:()=>{const l=[...satz(today()).plan,...satz(today()).faellig].filter(x=>!x.h);return l.length?[{id:'hz-schaetz-'+today(),art:'Estimate',titel:`${pl(l.length,'step','steps')} for today without an estimate`,text:'A rough estimate shows you whether the day is long enough.',gewinn:35,label:'',go:()=>schaetze(l)}]:[]}});

P.mod.heute={starte,stoppe,zeit:l=>arbeit(l,J()),zuLang,lauf,phase,stuecke,verteile,dauer,folge,naechster,rcText,plane,tagWahl,satz,lastAm,fuelle,fokus,blockL,stdAm,feiertag,ostern,minuten,buche,passen,ziehe,topL,vorschlaege,rang,nachtrag,teilen,toene:()=>tonL.length,ich,RC};
}
