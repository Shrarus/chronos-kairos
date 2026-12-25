'use strict';
/* Reviews and motivation: overview, reviews, goal checks, journal, mood, correlations, done list and what keeps things going.
   Day          j/<YYYY-MM-DD>           {t text, s mood 1 to 5, e energy 1 to 5}
   Letter       j/brief-<id>             {am written on, auf opens on, ti occasion, t text, ge opened on}
   Review       r/<w|m|j>/<period>       {a written on, g s l answers, f1 to f3 focus afterwards, i1 to i3 entry for it, k1 to k3 checked off, aus skipped}
   Confidence   z/<goal>                 {'YYYY-MM-DD': 0 to 10}
   Areas        z/bereiche/<YYYY-MM-DD>  {beruf: 0 to 10, ...}
   Reward       w/<id>                   {t, p points, g goal, mehr several times, am days it was redeemed, au points spent, ord}
   Motivation   o/an                     {pm kept points, pg weights for them, 'ab-<badge>' earned on, ws points of deleted rewards, 'ei-<metric>' stake} */
{
const{h,fn,on,opt,rec,recs,save,put,patch,today,addD,addM,diffD,zr,wtag,montag,kw,okD,num,fN,fP,fMin,fD,fDk,fDw,fMon,pl,sum,clamp,act,chg,inp,sub,later,it,area,root,anc,kids,memo,S,keep,$,$$,AREA,WTL,MON}=P;
/* rb-v around every view, card and window: long words and addresses wrap instead of running out */
const R='rueck',A='antrieb',VI={},ansicht=v=>{const f=v.html;v.html=()=>h`<div class="rb-v">${f()}</div>`;VI[v.id]=v},sheet=o=>P.sheet({cls:'rb-v',...o});
/* Windows with their own state: the event “close” only comes with the next frame. By then the next one may already be open, and its state has to stay.
   setz(z) remembers the state, hol() returns it. A second window of the same kind closes the first. */
const einFenster=(hol,setz,z,o)=>{hol()?.b?.close();setz(z);z.b=sheet({...o,onClose:()=>{if(hol()===z)setz(null);o.onClose?.()}});return z};
fn({id:'uebersicht',gr:R,name:'Overview',text:'Your status at a glance: progress per area, completed steps, hours and what is at risk next.',from:'Strides, Exist',std:true,view:'uebersicht'});
fn({id:'rueckblicke',gr:R,name:'Reviews',text:'Look back on the week, month and year in a few lines, with your numbers next to you, and set up to three points for the time ahead.',from:'Sunsama, Getting Things Done',std:true,view:'rueckblicke',opts:[{id:'tag',name:'Weekly review from',type:'wahl',options:{fr:'Friday',sa:'Saturday',so:'Sunday',mo:'The Monday after'},std:'so'},{id:'woche',name:'Remind me about the week',type:'bool',std:true},{id:'monat',name:'Remind me about the month',type:'bool',std:true},{id:'jahr',name:'Remind me about the year',type:'bool',std:true}]});
fn({id:'prueftermin',gr:R,name:'Regular goal check',text:'Takes you through every goal at fixed intervals: Is it still right, do the dates fit, is there a next step?',from:'OmniFocus',view:'pruefen',opts:[{id:'wochen',name:'Interval if a goal does not have its own',type:'num',min:1,max:52,step:1,std:4,unit:'weeks'}]});
fn({id:'tagebuch',gr:R,name:'Journal',text:'One entry per day, next to what you got done. With search, calendar and a look at the same day last year.',from:'Day One',std:true,view:'tagebuch',opts:[{id:'heute',name:'Show the input field under “Today” too',type:'bool',std:false}]});
fn({id:'erledigt',gr:R,name:'Done list',text:'Everything you got done by day, week or month, with search and a filter by goal.',from:'Things, Todoist',std:true,view:'erledigt'});
fn({id:'stimmung',gr:R,name:'Mood and energy',text:'One tap each per day, from 1 to 5. You see the history and how your weekdays differ.',from:'Daylio',view:'stimmung'});
fn({id:'muster',gr:R,name:'Correlations',text:'Compares mood, energy, metrics, hours and completed steps on the same day and on the day after.',from:'Exist',view:'muster',opts:[{id:'tage',name:'Period',type:'wahl',options:{t90:'Last 90 days',t180:'Last 180 days',t365:'Last 365 days'},std:'t180'}]});
fn({id:'plantreue',gr:R,name:'Plan and reality',text:'Compares the date you first planned with the real one: by area, on average and over time.',view:'plantreue'});
fn({id:'zuversicht',gr:R,name:'Confidence',text:'Once a week, rate each goal from 0 to 10 for how sure you are that it will work out. If the value falls, you see it early.',from:'OKR check-ins',view:'zuversicht',opts:[{id:'tage',name:'Remind me after',type:'num',min:3,max:60,step:1,std:7,unit:'days'}]});
fn({id:'balance',gr:R,name:'Areas of life',text:'How satisfied are you with each area, and how much time does it get?',from:'the wheel of life in coaching',view:'balance'});
fn({id:'brief',gr:R,name:'Letter to yourself',text:'Write to yourself and choose the day on which the letter opens.',from:'FutureMe',view:'briefe'});
fn({id:'warum',gr:A,name:'Why',text:'One or two sentences per goal on why it matters to you. They appear in the expanded goal and in focus mode.',std:true,view:'ziele'});
fn({id:'wenndann',gr:A,name:'If-then plan',text:'Connects a step with a fixed trigger, for example: “If I get home, then I read ten pages.”',from:'the research of Peter Gollwitzer'});
fn({id:'einsatz',gr:A,name:'Stake',text:'Write down what is at stake for you. The sentence appears when a goal starts to slip.',from:'stickK, Beeminder',go:'rb.einsatz',goName:'Set',opts:[{id:'tage',name:'Show the goal when a step has been overdue for',type:'num',min:1,max:60,step:1,std:3,unit:'days'}]});
fn({id:'punkte',gr:A,name:'Points and levels',text:'Points for steps, hours, metrics and streaks, calculated from your data. Nothing is ever deducted.',from:'Habitica, Todoist',view:'antrieb',opts:[
 {id:'schritt',name:'Per completed step',type:'num',min:0,max:500,std:10},{id:'stunde',name:'Per hour',type:'num',min:0,max:500,std:5},{id:'etappe',name:'Per completed stage',type:'num',min:0,max:5000,std:50},{id:'ziel',name:'Per completed goal',type:'num',min:0,max:5000,std:200},
 {id:'d',name:'Per daily goal done',type:'num',min:0,max:500,std:2},{id:'w',name:'Per weekly goal done',type:'num',min:0,max:500,std:10},{id:'m',name:'Per monthly goal done',type:'num',min:0,max:500,std:30},{id:'serie',name:'Bonus when a metric is done several times in a row',type:'num',min:0,max:300,std:50,unit:'%'},{id:'rueck',name:'Per review',type:'num',min:0,max:500,std:20}]});
fn({id:'abzeichen',gr:A,name:'Badges',text:'25 badges from your real data, each with its progress.',from:'Duolingo, Apple Fitness',view:'antrieb'});
fn({id:'belohnung',gr:A,name:'Rewards',text:'Decide how you reward yourself: for points or for a completed goal.',from:'Habitica',view:'antrieb'});
fn({id:'tagesaufgabe',gr:A,name:'Daily challenge',text:'One small task a day, made from your plan.',from:'Duolingo',opts:[{id:'min',name:'Length of a work session',type:'num',min:5,max:90,step:5,std:25,unit:'minutes'}]});
fn({id:'feiern',gr:A,name:'Small effect on completion',text:'A short light when you check off a step, a bigger one for stages and goals. No motion if your device or the look is set that way.',from:'Things, Asana',std:true,local:true,opts:[{id:'wann',name:'When',type:'wahl',options:{alle:'For every step',gross:'Only for stages and goals'},std:'alle'}]});

/* Custom fields on entries */
const istZiel=x=>!x.p,ZEHN=Object.fromEntries([...Array(11)].map((_,i)=>[i,String(i)]));
P.field({id:'wy',fn:'warum',type:'area',sec:'Motivation',name:'Why does this matter to you?',max:600,nur:istZiel,xl:'Why'});
P.field({id:'zv',fn:'zuversicht',type:'wahl',sec:'Motivation',name:'Confidence from 0 to 10',options:ZEHN,leer:'Not rated yet',nur:istZiel,xl:'Confidence'});
P.field({id:'ei',fn:'einsatz',type:'text',sec:'Motivation',name:'What is at stake?',max:300,wide:true,nur:istZiel,xl:'Stake'});
P.field({id:'wn',fn:'wenndann',type:'text',sec:'Motivation',name:'If-then plan',max:300,wide:true,ph:'If …, then …',nur:x=>!!x.p,xl:'If-then'});
P.field({id:'pi',fn:'prueftermin',type:'num',sec:'Check',name:'Check every',unit:'weeks',min:1,max:52,step:1,nur:istZiel,xl:'Check every (weeks)'});
P.field({id:'pl',fn:'prueftermin',type:'date',sec:'Check',name:'Last checked on',nur:istZiel,xl:'Last checked'});

/* ==================== Periods ==================== */
const PN={w:'Week',m:'Month',j:'Year',a:'Total'},vgl=(a,b)=>a<b?-1:a>b?1:0;
const sl=(per,d)=>per==='w'?kw(d):d.slice(0,per==='m'?7:4);
const vonSl=(per,k)=>per==='w'?addD(montag(k.slice(0,4)+'-01-04'),7*(+k.slice(6)-1)):k+(per==='m'?'-01':'-01-01');
const okSl=(per,k)=>(per==='w'?/^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/:per==='m'?/^\d{4}-(0[1-9]|1[0-2])$/:/^\d{4}$/).test(k);
const schieb=(per,d,n)=>per==='w'?addD(montag(d),7*n):per==='m'?addM(d.slice(0,8)+'01',n):(+d.slice(0,4)+n)+'-01-01';
const mon=d=>MON[+d.slice(5,7)-1],nr=d=>'W'+(+kw(d).slice(6));
const spanne=(a,b)=>`${+a.slice(8)}${a.slice(0,7)===b.slice(0,7)?'':` ${mon(a)}${a.slice(0,4)===b.slice(0,4)?'':' '+a.slice(0,4)}`} to ${+b.slice(8)} ${mon(b)} ${b.slice(0,4)}`;
const lang=(per,d)=>{const z=zr(per,d);return per==='w'?`${nr(d)}, ${spanne(z.von,z.bis)}`:per==='m'?fMon(d):d.slice(0,4)};
const kurz=(per,d)=>per==='w'?nr(d):per==='m'?mon(d):d.slice(0,4);
const im=(per,d)=>({w:()=>'in '+nr(d),m:()=>'in '+fMon(d),j:()=>'in '+d.slice(0,4),a:()=>'in the whole plan'})[per]();
const raum=(per,d)=>({per,d,...(per==='a'?{von:'0000',bis:'9999'}:zr(per,d))});
const laeuft=Z=>Z.von<=today()&&today()<=Z.bis;
const vz=n=>n>0?'+'+fN(n):n<0?'−'+fN(-n):'0';

/* ==================== Calculations ==================== */
/* Completed steps, oldest first. ohne: done, but without a date (for example from an import) */
const fertige=()=>memo('rb-f',()=>{const mit=[],ohne=[];for(const x of P.items())if(x.st==='fertig'&&P.isLeaf(x))(x.d?mit:ohne).push(x);return{mit:mit.sort((a,b)=>vgl(a.d,b.d)||a.ord-b.ord),ohne}});
const fertigIn=(von,bis)=>fertige().mit.filter(x=>x.d>=von&&x.d<=bis);
const amTag=()=>memo('rb-fa',()=>{const r=new Map();for(const x of fertige().mit)r.has(x.d)?r.get(x.d).push(x):r.set(x.d,[x]);return r});
/* Completed stages and goals with the day of the last step */
const meilen=()=>memo('rb-me',()=>{const r=[];for(const x of P.items()){const k=kids(x.id).length;if(x.p&&!k||!P.done(x))continue;let d=x.d;if(k)for(const y of P.leaves(x))if(y.d>d)d=y.d;r.push({x,d})}return r.sort((a,b)=>vgl(a.d,b.d))});
/* Tracked minutes: per day and area, per entry. null while no time is tracked or time tracking is off. */
const zeit=()=>memo('rb-t',()=>{
 const tag=new Map(),je=new Map();let erst='';
 for(const r of recs('t/')){const i=r.id.lastIndexOf('/'),id=r.id.slice(0,i),mo=r.id.slice(i+1);if(i<1||!/^\d{4}-\d\d$/.test(mo))continue;const x=it(id),b=x?area(x):'';
  for(const k in r){const m=clamp(Math.round(+r[k]||0),0,1440),d=mo+'-'+k;if(!m||!/^\d\d$/.test(k)||!okD(d))continue;const o=tag.get(d)||{alle:0};o.alle+=m;o[b]=(o[b]||0)+m;tag.set(d,o);je.set(id,(je.get(id)||0)+m);if(!erst||d<erst)erst=d}}
 return tag.size&&P.s.minuten(null,erst,today())>0?{tag,je,erst}:null});
/* Hours in a period: tracked, otherwise the estimated hours of completed steps */
const stunden=(von,bis,b='alle')=>{const z=zeit();if(z){let m=0;for(const[d,o]of z.tag)if(d>=von&&d<=bis)m+=o[b]||0;return m/60}return sum(fertigIn(von,bis),x=>b==='alle'||area(x)===b?x.h:0)};
const frei=(von,bis)=>{let s=0;for(let t=von,i=0;t<=bis&&i<400;i++,t=addD(t,1))s+=P.s.stundenAm(t);return s};
const ohneH=l=>l.filter(x=>!x.h).length;
/* What is left to do on an open step: the estimate, adjusted to your times so far, minus tracked time */
const fak=b=>+P.s.faktor(b)||1,restH=x=>Math.max(0,x.h*fak(area(x))-(zeit()?.je.get(x.id)||0)/60);
/* Weeks in a row with at least one completed step. ab[n]: Monday of the week in which n was first reached */
const wochen=()=>memo('rb-ws',()=>{let best=0,n=0,v='';const ab=[];for(const m of new Set(fertige().mit.map(x=>montag(x.d)))){n=v&&addD(v,7)===m?n+1:1;best=Math.max(best,n);ab[n]=ab[n]||m;v=m}const j=montag(today());return{best,jetzt:v===j||v&&addD(v,7)===j?n:0,ab}});
/* Steps with a date in the period, by date. “Total” takes all: completed ones without a date come first, open ones without a date last */
const reihe=x=>x.e||(x.st==='fertig'?x.d||'0':'9');
const stand=Z=>memo('rb-s'+Z.per+Z.von,()=>{const H=today(),l=(Z.per==='a'?P.steps():P.steps().filter(x=>x.e>=Z.von&&x.e<=Z.bis)).sort((a,b)=>vgl(reihe(a),reihe(b))||a.ord-b.ord),f=l.filter(x=>x.st==='fertig'),spaet=l.filter(x=>x.st!=='fertig'&&x.e&&x.e<H);return{l,f,spaet,offen:l.length-f.length}});
const verschoben=(von,bis)=>P.items().filter(x=>x.e0&&x.e0>=von&&x.e0<=bis&&x.e>bis&&P.isLeaf(x));
/* Metrics in a period: per metric, how many days, weeks or months are done. What is still running today only counts once it is done. */
const messIn=(von,bis)=>memo('rb-mi'+von+bis,()=>{const H=today(),r=new Map(),ende=bis<H?bis:H;if(von>ende)return[];
 const zaehl=(per,t)=>{const z=zr(per,t),noch=z.bis>=H;for(const m of P.s.messListe(per,noch?H:z.bis)||[]){if(m.auto||noch&&(!m.ok||m.limit))continue;const a=r.get(m.id)||{id:m.id,t:m.t,per,color:m.color,n:0,ok:0};a.n++;a.ok+=+!!m.ok;r.set(m.id,a)}};
 for(let t=von;t<=ende;t=addD(t,1))zaehl('d',t);
 for(let t=montag(von);t<=ende;t=addD(t,7)){const s=addD(t,6);if(s>=von&&s<=bis)zaehl('w',t)}
 for(let t=von.slice(0,8)+'01';t<=ende;t=addM(t,1)){const e=zr('m',t).bis;if(e>=von&&e<=bis)zaehl('m',t)}
 return[...r.values()]});
/* What slips next, per goal: overdue steps, steps that, taken in order, no longer fit into the free hours before their date,
   and steps due within two weeks that still wait for another one. Steps without hours count as 0 and are mentioned.
   ab: tracked time is subtracted, um: estimates are adjusted */
const WEIT=60;
const gefahr=()=>memo('rb-g',()=>{const H=today(),ende=addD(H,WEIT),z=new Map();let t=H,da=0,braucht=0,ohne=0,ab=false;
 const nimm=(x,art,fehlt=0)=>{const g=root(x),o=z.get(g.id)||{g,l:[],spaet:0,seit:'',knapp:'',fehlt:0,wartet:0};o.l.push({x,art});if(art==='spaet'){o.spaet++;o.seit=o.seit||x.e}else if(art==='wartet')o.wartet++;else if(!o.knapp){o.knapp=x.e;o.fehlt=fehlt}z.set(g.id,o)};
 for(const x of P.open().filter(x=>x.e&&x.e<=ende).sort((a,b)=>vgl(a.e,b.e)||a.ord-b.ord)){const r=restH(x);braucht+=r;ohne+=+!x.h;ab=ab||x.h>0&&!!zeit()?.je.get(x.id);
  if(x.e<H){nimm(x,'spaet');continue}
  for(;t<=x.e;t=addD(t,1))da+=P.s.stundenAm(t);
  if(r&&braucht>da+.01)nimm(x,'knapp',braucht-da);else if(x.e<=addD(H,14)&&P.s.blockiert(x)?.length)nimm(x,'wartet')}
 return{l:[...z.values()],ohne,ende,ab,um:Object.keys(AREA).some(b=>Math.abs(fak(b)-1)>.01)}});
const warumNot=o=>[o.spaet&&`${o.spaet} overdue for ${pl(diffD(o.seit,today()),'day','days')}`,o.knapp&&`${fN(o.fehlt)}\u00a0h missing by ${fDk(o.knapp)}`,o.wartet&&`${o.wartet} waiting for another step`].filter(Boolean).join(', ');

/* ==================== Overview ==================== */
const UB={d:'',selbst:false},BE=P.BEREICHE;
/* First and last day on which something in the plan is due or was done */
const grenzen=()=>memo('rb-ra',()=>{const l=[...P.steps().map(x=>x.e),...fertige().mit.map(x=>x.d)].filter(Boolean).sort(vgl);return[l[0]||today(),l[l.length-1]||today()]});
/* If nothing is due and nothing done right now, the overview shows the next period with dates (statt) until someone moves on their own */
const uZ=()=>{const per=Object.hasOwn(PN,S.rbPer||'')?S.rbPer:'m',Z=raum(per,UB.d||today());if(per==='a'||UB.d||UB.selbst||stand(Z).l.length||fertigIn(Z.von,Z.bis).length)return Z;const x=P.steps().filter(x=>x.e>Z.bis).reduce((a,x)=>!a||x.e<a?x.e:a,'');return x?{...raum(per,x),statt:Z}:Z};
act('rb.per',b=>{S.rbPer=b.dataset.w;UB.d='';UB.selbst=false;keep();later()});
act('rb.schieb',b=>{const Z=uZ(),d=schieb(Z.per,Z.von,+b.dataset.n);UB.selbst=true;UB.d=sl(Z.per,d)===sl(Z.per,today())?'':d;later()});
/* Periods for the history cards: weeks, twelve months from January (in the first year from the first date) or all quarters of the plan */
function abschnitte(Z){
 const r=[],dazu=(von,bis,n,k)=>r.push({von,bis,n,k,akt:Z.per!=='a'&&von<=Z.von&&bis>=Z.von});
 if(Z.per==='w')for(let i=-7;i<5;i++){const a=schieb('w',Z.von,i);dazu(a,addD(a,6),lang('w',a),nr(a).slice(1))}
 else{const l=grenzen();
  if(Z.per==='a'){const m0=l[0].slice(0,5)+P.p2(Math.floor((+l[0].slice(5,7)-1)/3)*3+1)+'-01';let q=Math.ceil((diffD(m0,l[1])+1)/91.4);const j=q>28;if(j)q=Math.min(20,+l[1].slice(0,4)-+m0.slice(0,4)+1);
   for(let i=0;i<q;i++){const a=j?schieb('j',m0,i):addM(m0,3*i),b=addD(addM(a,j?12:3),-1),v=Math.ceil(+a.slice(5,7)/3);dazu(a,b,j?a.slice(0,4):`Q${v} ${a.slice(0,4)}`,j||v===1?a.slice(0,4):'')}}
  else{const a=[Z.von.slice(0,5)+'01-01',[l[0],Z.von].sort(vgl)[0].slice(0,8)+'01'].sort(vgl)[1];for(let i=0;i<12;i++){const m=addM(a,i);dazu(m,zr('m',m).bis,fMon(m),mon(m).slice(0,3))}}}
 return r}
const inAb=(E,d)=>{for(let i=0;i<E.length;i++)if(d>=E[i].von&&d<=E[i].bis)return i;return-1};
/* Columns per period with a target line, from the same parts as P.chart.cols */
function saeulen({id,E,series,soll,ist,sollName,fmt=v=>fN(v),label,hoehe=170}){
 const n=E.length,su=E.map((_,i)=>sum(series,s=>s.v[i])),t=P.chart.ticks(0,Math.max(4,...su,...soll)),M=t[t.length-1],Y=v=>Math.round(v/M*1e4)/100,q=v=>Math.round(v*100)/100;
 const platz=((innerWidth<1000?innerWidth:Math.min(innerWidth,1280)/2)-110)/n,st=Math.max(1,Math.ceil((Math.max(...E.map(e=>e.k.length))*8.4+4)/platz)),leer=E.some(e=>!e.k);
 return h`<figure class="fig"><ul class="leg">${series.map(s=>h`<li style="--k:${s.color}">${s.name}</li>`)}<li class="rb-ls">${sollName}</li></ul>
 <div class="dia" role="img" aria-label="${label}"><div class="dy" style="height:${hoehe}px">${t.map(v=>h`<span style="bottom:${Y(v)}%">${fmt(v)}</span>`)}</div>
 <div class="dp" style="height:${hoehe}px">${t.map(v=>h`<i class="dg" style="bottom:${Y(v)}%"></i>`)}${E.map((e,i)=>h`<i class="hc${e.akt?' rb-ak':''}" style="left:${q(i/n*100)}%;width:${q(100/n)}%" data-tip="${[e.n,`${fmt(su[i])} ${ist}, ${fmt(soll[i])} ${sollName}`,...(series.length>1?series.filter(s=>s.v[i]).map(s=>`${fmt(s.v[i])} ${s.name}`):[])].join('\n')}"><span class="sl" style="height:${Y(su[i])}%">${series.filter(s=>s.v[i]>0).map(s=>h`<em style="flex:${q(s.v[i])};background:${s.color}"></em>`)}</span>${soll[i]?h`<b class="rb-so" style="bottom:${Y(soll[i])}%"></b>`:''}</i>`)}</div>
 <div class="dx">${E.map((e,i)=>e.k&&(leer||i%st===0||e.akt&&st<3)?h`<span${e.akt?h` class="rb-ak"`:''} style="left:${q((i+.5)/n*100)}%">${e.k}</span>`:'')}</div></div>
 <details class="dt" data-auf="dt-${id}"${P.auf('dt-'+id)}><summary>As a table</summary><div class="scroll"><table class="tb"><thead><tr><th></th>${series.length>1?series.map(s=>h`<th>${s.name}</th>`):''}<th>${ist}</th><th>${sollName}</th></tr></thead><tbody>${E.map((e,i)=>h`<tr><th>${e.n}</th>${series.length>1?series.map(s=>h`<td>${s.v[i]?fmt(s.v[i]):''}</td>`):''}<td>${fmt(su[i])}</td><td>${fmt(soll[i])}</td></tr>`)}</tbody></table></div></details></figure>`}

/* Status: the one number, next to it every step as a window. Bright means done. With few steps, the name is shown too. */
const fenster=(x,H,name)=>{const f=x.st==='fertig',s=!f&&x.e&&x.e<H,kl=f?' an':s?' sp':'',wie=f?'done'+(x.d?' on '+fD(x.d):''):x.e?(s?'overdue since ':'due ')+fD(x.e):'no date';return name?h`<button type="button" class="rb-fn" data-ed="${x.id}" data-k="fn${x.id}" data-tip="${x.t}\n${wie}" aria-label="${x.t}, ${wie}"><span class="rb-fe${kl}"></span><span>${x.t}</span></button>`:h`<button type="button" tabindex="-1" class="rb-fe${kl}" data-ed="${x.id}" data-tip="${x.t}\n${wie}" aria-label="${x.t}, ${wie}"></button>`};
function satz(Z,s){
 const n=s.l.length,sp=s.spaet.length,rest=s.offen-sp,bis=fDk(Z.bis);
 if(Z.per==='a')return s.offen?sp?`${sp} ${sp===1?'is':'are'} overdue, ${rest} ${rest===1?'is':'are'} still ahead.`:'Nothing is overdue.':'Everything is done.';
 if(Z.von>today()){const h0=sum(s.l,x=>x.h),zu=h0-frei(Z.von,Z.bis),o=ohneH(s.l);return h0?`${zu>.05?`You need ${fN(zu)}\u00a0h more free time.`:'The planned hours fit into your free time.'}${o?` ${pl(o,'step is','steps are')} not estimated yet.`:''}`:'None of them has an estimate yet.'}
 if(!laeuft(Z))return s.offen?`${s.offen} ${s.offen===1?'is':'are'} still open.`:'Nothing was left open.';
 return sp?`${sp} ${sp===1?'is':'are'} overdue${rest?`, ${rest} ${rest===1?'is':'are'} still due by ${bis}`:''}.`:rest?`${rest} ${rest===1?'is':'are'} still due by ${bis}.`:`Nothing more is due by ${bis}.`}
/* For the whole plan: how many goals and stages are done. Parked ones do not count and are mentioned. */
const ganzZ=()=>{const z=kids(''),zo=z.filter(x=>!P.parked(x)),e=P.items().filter(x=>x.p&&!P.isLeaf(x)&&!P.parked(x)),f=l=>`${fN(l.filter(P.done).length)} of ${fN(l.length)}`,gp=z.length-zo.length;return h`${P.stat({name:'Goals done',wert:f(zo),zusatz:gp?`${gp} parked`:''})}${e.length?P.stat({name:'Stages done',wert:f(e)}):''}`};
function standK(Z){
 const s=stand(Z),H=today(),jetzt=Z.per==='a'||laeuft(Z),erl=Z.per==='a'?[...fertige().ohne,...fertige().mit]:fertigIn(Z.von,Z.bis),spaet=P.open().filter(P.late),n=s.l.length;
 const v0=Z.per!=='a'&&zr(Z.per,schieb(Z.per,Z.von,-1)),vb=v0&&(laeuft(Z)?[addD(v0.von,Z.um-1),v0.bis].sort(vgl)[0]:v0.bis),vor=v0&&fertigIn(v0.von,vb).length,hat=fertige().mit[0]?.d<=vb;
 const std=Z.per==='a'?stunden('0000','9999'):stunden(Z.von,Z.bis),oh=ohneH(erl),ver=Z.per==='a'?[]:verschoben(Z.von,Z.bis),me=Z.per==='w'||Z.per==='m'?messIn(Z.von,Z.bis):[],mn=sum(me,m=>m.n),mo=sum(me,m=>m.ok);
 const je=BE.map(b=>[b,s.l.filter(x=>area(x)===b)]),hand=innerWidth<=760,namen=n<=(hand?5:14),viel=Math.max(...je.map(([,l])=>l.length)),leer=je.filter(([,l])=>!l.length).map(([b])=>AREA[b]),frei0=Z.per==='a'?0:frei([Z.von,grenzen()[0]].sort(vgl)[1],laeuft(Z)?H:Z.bis);
 return h`<div class="rb-st"><div class="rb-he">${n?h`<p class="rb-gz1"><b>${fN(s.f.length)}</b> of ${fN(n)}</p><p>${n===1?'step':'steps'} ${Z.per==='a'?'in the whole plan':'due '+im(Z.per,Z.von)} ${n===1?'is':'are'} done. ${satz(Z,s)}</p>`:Z.von>H?h`<p>${im(Z.per,Z.von).replace(/^i/,'I')}, no step has a date yet.</p>`:h`<p class="rb-gz1"><b>${erl.length}</b></p><p>${erl.length===1?'step':'steps'} done ${im(Z.per,Z.von)}. No step has a date in this period.</p>`}</div>
 ${n?h`<div class="rb-bo g${namen?0:viel<=20?1:2}${namen&&n<7?' rb-eins':''}${!namen&&hand&&viel<=7?' rb-eng':''}${viel>99?' rb-vl':''}">${je.filter(([,l])=>l.length).map(([b,l])=>{const f=l.filter(x=>x.st==='fertig').length;return h`<div class="rb-bz" style="${P.col(b)};--k:${P.chart.color(b)}"><button type="button" class="rb-bn" data-act="rb.bereich" data-b="${b}">${AREA[b]}</button><span class="rb-bw"><b>${fN(f)}</b> of ${fN(l.length)}</span>${viel>150?P.chart.meter(f/l.length*100,{pace:l.filter(x=>x.e&&x.e<H).length/l.length*100,color:P.chart.color(b),name:AREA[b]}):h`<span class="rb-fs" data-act="rb.bereich" data-b="${b}">${l.map(x=>fenster(x,H,namen))}</span>`}</div>`})}
 <p class="rb-lg">${viel>150?'The line shows how much was due by today.':h`<span class="rb-fe an"></span>done<span class="rb-fe sp"></span>overdue<span class="rb-fe"></span>open`}${leer.length?h`<i>No dates${Z.per==='a'?'':' '+im(Z.per,Z.von)}: ${leer.join(', ')}.</i>`:''}</p></div>`:''}</div>
 <div class="kzn rb-kz">${Z.von>H?h`${P.stat({name:'Planned hours',wert:fN(sum(s.l,x=>x.h)),zusatz:ohneH(s.l)?`${ohneH(s.l)} not estimated`:'',tip:'Estimated hours of the steps due in this period'})}${P.stat({name:'Free hours',wert:fN(frei0),zusatz:'for your plan'})}</div>`:h`${Z.per==='a'?ganzZ():P.stat({name:'Done '+im(Z.per,Z.von),wert:erl.length,zusatz:v0&&hat?`${kurz(Z.per,v0.von)}${laeuft(Z)&&vb<v0.bis?' up to '+fDk(vb):''}:\u00a0${vor}`:'',tip:'All steps you checked off in this period, even if their date is in another one'})}
 ${P.stat({name:zeit()?'Tracked hours':'Estimated hours',wert:fN(std),zusatz:[Z.per==='a'||Z.von>H?'':`of ${fN(frei0)} free${laeuft(Z)?' up to today':''}`,!zeit()&&oh?`${oh} not estimated`:''].filter(Boolean).join(', '),tip:zeit()?'From time tracking. Free hours are the hours you have for your plan.':'Without time tracking, the estimated hours of completed steps count. Free hours are the hours you have for your plan.'})}
 ${jetzt?P.stat({name:'Overdue',wert:spaet.length,zusatz:spaet.length?`the oldest for ${pl(diffD(spaet.reduce((a,x)=>x.e<a?x.e:a,H),H),'day','days')}`:''}):''}
 ${ver.length?P.stat({name:'Postponed',wert:ver.length,zusatz:'to a later date',tip:'Was first due in this period and now has a later date'}):''}
 ${mn?P.stat({name:'Metrics',wert:`${mo} of ${mn}`,zusatz:'days and weeks done'}):''}</div>`}`}
act('rb.bereich',(b,e)=>{if(e.target.closest('[data-ed]'))return;const Z=uZ(),k=b.dataset.b;if(!Object.hasOwn(AREA,k))return;sheet({title:`${AREA[k]}, ${Z.per==='a'?'whole plan':lang(Z.per,Z.von)}`,html:()=>{const l=stand(Z).l.filter(x=>area(x)===k),t=(n,l)=>l.length?h`<h3 class="mt mb">${n} (${l.length})</h3>${l.map(x=>P.row(x,{wo:true,where:'uebersicht'}))}`:'',H=today();return h`${t('Overdue',l.filter(P.late))}${t('Open',l.filter(x=>x.st!=='fertig'&&!P.late(x)))}<div class="rb-er">${t('Done',l.filter(x=>x.st==='fertig'))}</div>`}})});

function gefahrK(){
 const g=gefahr(),l=S.rbG?g.l:g.l.slice(0,5),ohne=g.ohne?` ${pl(g.ohne,'due step','due steps')} without an estimate ${g.ohne===1?'is':'are'} not included.`:'';
 if(!g.l.length)return h`<p class="rb-gut"><b>Nothing at risk.</b> <span>Nothing is overdue, and everything due by ${fD(g.ende)} fits into your free hours.${ohne}</span></p>`;
 return h`<h3>At risk</h3>${l.map(o=>h`<details class="rb-gz" data-auf="rb-g-${o.g.id}"${P.auf('rb-g-'+o.g.id)} style="${P.col(o.g)}"><summary><span class="pt"></span><span><b>${o.g.t}</b><small>${warumNot(o)}</small></span></summary><div>${o.l.slice(0,8).map(({x})=>P.row(x,{where:'uebersicht'}))}${o.l.length>8?h`<p class="mut">and ${o.l.length-8} more</p>`:''}<button type="button" class="b klein mt" data-ed="${o.g.id}">Open goal</button></div></details>`)}${g.l.length>5?h`<button type="button" class="lnk rb-me" data-act="rb.alleg">${S.rbG?'Show less':`Show all ${g.l.length} goals`}</button>`:''}<p class="mut rb-fu">Calculated in order, overdue steps first: what is due by ${fD(g.ende)}, against your free hours until then.${g.ab?' Tracked time is subtracted.':''}${g.um?' Estimates are adjusted to the time your steps have taken so far.':''}${ohne}</p>`}
act('rb.alleg',()=>{S.rbG=!S.rbG;keep();later()});
function schritteK(Z){
 const E=abschnitte(Z),{series,soll}=memo('rb-v1'+Z.per+Z.von,()=>{const v=Object.fromEntries(BE.map(b=>[b,E.map(()=>0)])),soll=E.map(()=>0);for(const x of fertige().mit){const i=inAb(E,x.d);if(i>=0)v[area(x)][i]++}for(const x of P.steps()){const i=x.e?inAb(E,x.e):-1;if(i>=0)soll[i]++}return{series:BE.filter(b=>v[b].some(Boolean)).map(b=>({name:AREA[b],color:P.chart.color(b),v:v[b]})),soll}});
 const n=fertige().ohne.length;
 return h`<h3>Completed steps ${{w:'per week',m:'per month',j:'per month',a:E[0]?.n.length>4?'per quarter':'per year'}[Z.per]}</h3>${series.length||soll.some(Boolean)?saeulen({id:'rb-v1',E,series,soll,ist:'done',sollName:'due',label:'Completed steps and steps due per period'}):h`<p class="mut">Nothing is due and nothing is done in this period.</p>`}${n?h`<p class="mut rb-fu">${pl(n,'completed step has','completed steps have')} no date and ${n===1?'is':'are'} missing here. ${on('erledigt')?h`<button type="button" class="lnk rb-me" data-act="rb.ohne">Add dates</button>`:''}</p>`:''}`}
function stundenK(Z){
 const E=abschnitte(Z),{v,soll,ohne}=memo('rb-v2'+Z.per+Z.von,()=>{const soll=E.map(()=>0);let ohne=0;for(const x of P.steps()){const i=x.e?inAb(E,x.e):-1;if(i>=0){soll[i]+=x.h;ohne+=+!x.h}}return{v:E.map(e=>Math.round(stunden(e.von,e.bis)*10)/10),soll,ohne}});
 return h`<h3>${zeit()?'Hours: tracked and planned':'Hours: done and planned'}</h3>${v.some(Boolean)||soll.some(Boolean)?saeulen({id:'rb-v2',E,series:v.some(Boolean)?[{name:zeit()?'tracked':'done',color:'var(--act)',v}]:[],soll,ist:zeit()?'tracked':'done',sollName:'planned',fmt:n=>fN(n)+' h',label:'Hours spent and planned per period'}):h`<p class="mut">There are no estimates and no tracked time for this period.</p>`}<p class="mut rb-fu">Planned hours are the estimates of the steps due.${ohne?` ${pl(ohne,'step has','steps have')} no estimate and ${ohne===1?'is':'are'} missing here.`:''}${zeit()?'':' Without time tracking, the estimate counts for completed steps.'}</p>`}
const kalBreit=Z=>Z.per==='j'||Z.per==='a';
function kalenderK(Z){
 const H=today(),bis=Z.per==='j'&&Z.bis<H?Z.bis:H,von=kalBreit(Z)?addD(bis,-364):addD(montag(H),-7*(heatWochen(2)-1)),l=amTag();let n=0;for(const d of l.keys())if(d>=von&&d<=bis)n++;const w=wochen();
 return h`<h3>Days with completed steps</h3>${n?h`${P.chart.heat({von,bis,act:'rb.tag',val:d=>{const t=l.get(d);return t?{v:Math.min(1,.25+t.length*.25),tip:`${fDw(d)} ${d.slice(0,4)}: ${pl(t.length,'step','steps')}\n${t.slice(0,4).map(x=>x.t).join('\n')}${t.length>4?`\nand ${t.length-4} more`:''}`}:{v:0,tip:`${fDw(d)} ${d.slice(0,4)}: nothing done`}}})}<p class="mut rb-fu">You got something done on ${pl(n,'day','days')}.${w.best>1?` Longest streak: ${w.best} weeks with at least one step.`:''} Brighter means more. Tap a day to open it.</p>`:h`<p class="mut">As soon as you check off a step, its day lights up here.</p>`}`}
/* One day in a window: what was done, what the journal says */
const tagInhalt=d=>{const l=amTag().get(d)||[],me=meilen().filter(m=>m.d===d),z=zeit()?.tag.get(d),mz=(P.s.messListe('d',d)||[]).filter(m=>!m.auto);
 return h`${l.length?h`<div class="rb-er">${l.map(x=>P.row(x,{wo:true,due:false,where:'erledigt'}))}</div>`:h`<p class="mut">No step is marked as done on this day.</p>`}${me.map(meilZeile)}${z||mz.length?h`<p class="mut rb-fu">${[z&&`${fMin(z.alle)} tracked`,mz.length&&`${mz.filter(m=>m.ok).length} of ${mz.length} daily goals done`].filter(Boolean).join(', ')}</p>`:''}`};
const meilZeile=({x})=>h`<div class="r rb-ml" style="${P.col(x)}"><span class="rb-ra"></span><span class="pt"></span><span class="rt"><button type="button" class="ti" data-ed="${x.id}">${P.brk(x.t)}</button><small>${x.p?'Stage':'Goal'} completed</small></span></div>`;
act('rb.tag',b=>{const d=okD(b.dataset.d);if(!d)return;const bl=sheet({title:`${WTL[wtag(d)]}, ${fD(d)}`,html:()=>h`${tagInhalt(d)}${on('tagebuch')?h`${rec('j/'+d)?.t?h`<h3 class="mt mb">Journal</h3><p class="rb-tx">${rec('j/'+d).t}</p>`:''}<button type="button" class="b klein mt" data-act="rb.tbzu" data-d="${d}">Open in journal</button>`:''}`})});

/* Cards: order and selection apply per device */
const KARTEN=[{id:'stand',name:'Status and areas',breit:true,offen:true,html:standK},{id:'gefahr',name:'At risk',breit:()=>!gefahr().l.length,offen:()=>!gefahr().l.length,html:gefahrK},{id:'schritte',name:'Completed steps',html:schritteK},{id:'stunden',name:'Hours',html:stundenK},{id:'kalender',name:'Days with completed steps',breit:kalBreit,html:kalenderK}];
const klar=s=>s.replace(/&(amp|lt|gt|quot|#39);/g,(_,k)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"})[k]);
const fremde=()=>P.slots('uebersicht').map(z=>h`${z}`).filter(z=>z.s.trim()).map((z,i)=>{const t=klar(/<h[23][^>]*>([^<]{1,80})/.exec(z.s)?.[1]||'').trim()||`Other card ${i+1}`;return{id:'x-'+t.toLowerCase().replace(/[^a-zäöüß]+/g,'-'),name:t,fremd:true,html:()=>z}});
/* Cards of other modules get their id from their heading. These are the ids of the German version, saved on this device. */
const ALTK={'x-zeit-diese-woche':'x-time-this-week','x-messziele':'x-metrics','x-was-den-plan-besser-macht':'x-what-makes-the-plan-better','x-termincheck':'x-deadline-check','x-soll-und-ist':'x-planned-and-actual','x-meilensteine':'x-milestones'};
for(const k of['rbKo','rbKw'])if(Array.isArray(S[k]))S[k]=S[k].map(i=>Object.hasOwn(ALTK,i)?ALTK[i]:i);
/* Saved order, new cards go behind their predecessor from the default */
const ordne=(l,fest)=>{const ids=l.map(k=>k.id),r=(Array.isArray(fest)?fest:[]).filter((i,n,a)=>ids.includes(i)&&a.indexOf(i)===n);ids.forEach((id,i)=>{if(r.includes(id))return;let k=i-1;while(k>=0&&!r.includes(ids[k]))k--;r.splice(k<0?0:r.indexOf(ids[k])+1,0,id)});return r.map(i=>l.find(k=>k.id===i))};
const karten=()=>ordne([...KARTEN.filter(k=>!k.fn||on(k.fn)),...fremde()],S.rbKo),weg=id=>Array.isArray(S.rbKw)&&S.rbKw.includes(id);
/* Half cards sit in two stacks so that short cards leave no holes. The heights come from the last drawing. */
const HOCH=new Map(),EINE=920;
const stapel=l=>{const r=[[],[]],h2=[0,0];for(const[k,ho]of l){const i=h2[1]<h2[0]?1:0;r[i].push(k);h2[i]+=ho+16}return r};
function stapeln(el){for(const p of $$('.rb-paar',el)){const alle=$$('.rb-ka',p).sort((a,b)=>a.dataset.n-b.dataset.n),ziel=stapel(alle.map(k=>{HOCH.set(k.dataset.id,k.offsetHeight);return[k,k.offsetHeight]}));
 if([...p.children].every((s,i)=>s.children.length===ziel[i].length&&ziel[i].every((k,j)=>s.children[j]===k)))continue;const sc=$$('.heat',p).map(e=>[e,e.scrollLeft]);[...p.children].forEach((s,i)=>s.replaceChildren(...ziel[i]));for(const[e,x]of sc)e.scrollLeft=x}}
ansicht({id:'uebersicht',fn:'uebersicht',gr:R,name:'Overview',html(){
 if(!P.steps().length)return leerPlan();
 const Z=uZ(),ja=(v,k)=>typeof v==='function'?!!v(Z):!!v,l=karten().filter(k=>!weg(k.id)).map(k=>({...k,breit:ja(k.breit),offen:ja(k.offen),s:k.html(Z)})).filter(k=>k.s),eine=innerWidth<=EINE;
 const ka=(k,n)=>h`<div class="rb-ka" data-id="${k.id}" data-n="${n}">${k.fremd||k.offen?k.s:h`<section class="tafel">${k.s}</section>`}</div>`,aus=[];let halb=[];
 const leeren=()=>{if(eine||halb.length<2)aus.push(halb.map(([k,n])=>ka(k,n)));else aus.push(h`<div class="rb-paar">${stapel(halb.map(z=>[z,HOCH.get(z[0].id)||260])).map(s=>h`<div>${s.map(([k,n])=>ka(k,n))}</div>`)}</div>`);halb=[]};
 l.forEach((k,n)=>{if(k.breit){leeren();aus.push(ka(k,n))}else halb.push([k,n])});leeren();
 return h`<div class="kopf rb-ko"><h2>Overview</h2>${P.seg('rb.per',PN,Z.per,'Period')}${Z.per==='a'?'':h`<div class="row rb-nv"><button type="button" class="b klein" data-act="rb.schieb" data-n="-1" data-k="rb-zu" aria-label="Back one period">Back</button><b>${kurz(Z.per,Z.von)}${Z.per==='j'?'':' '+sl(Z.per,Z.von).slice(0,4)}</b><button type="button" class="b klein" data-act="rb.schieb" data-n="1" data-k="rb-vo" aria-label="Next period">Next</button></div>`}<button type="button" class="b klein rb-nk" data-act="rb.anordnen">Arrange cards</button>${Z.statt?h`<p class="mut">${im(Z.per,Z.statt.von).replace(/^i/,'I')}, no step has a date. This is the next period in which something is due.</p>`:''}</div>
 ${l.length?h`<div class="rb-gr">${aus}</div><button type="button" class="b klein mt rb-nh" data-act="rb.anordnen">Arrange cards</button>`:P.empty('All cards are hidden.',h`<button type="button" class="b pri" data-act="rb.anordnen">Choose cards</button>`)}`},
 after(el,neu){if(neu)P.chart.ende(el);stapeln(el)}});
const leerPlan=()=>P.empty(P.items().length?'Your goals have no steps yet. Create the first one and you will see where you stand here.':'No goal yet. Create the first one and you will see where you stand here.',h`<button type="button" class="b pri" data-act="rb.neu">${P.items().length?'Go to goals':'Create your first goal'}</button>`);
const keinZiel=t=>P.items().length?P.empty(t,h`<button type="button" class="b pri" data-act="rb.zuziel">Go to goals</button>`):leerPlan();
act('rb.neu',()=>P.items().length?P.go('ziele'):P.erstes());
let kb=null;
const kartenHtml=()=>{const l=karten();return h`<p class="mut mb">Applies only to this device. Drag a card into place or use the buttons.</p>${l.map((k,i)=>h`<div class="rb-kr" data-zieh="rb-karte" data-ablage="rb-karte" data-id="${k.id}" data-w="${k.id}"><label class="chk"><input type="checkbox" value="${k.id}" data-chg="rb.karte"${weg(k.id)?'':h` checked`}>${k.name}</label><span class="row"><button type="button" class="b klein rb-ho" data-act="rb.kv" data-id="${k.id}" data-n="-1" aria-label="Move up: ${k.name}"${i?'':h` disabled`}><span>Move up</span></button><button type="button" class="b klein rb-ho ab" data-act="rb.kv" data-id="${k.id}" data-n="1" aria-label="Move down: ${k.name}"${i<l.length-1?'':h` disabled`}><span>Move down</span></button></span></div>`)}<div class="row mt"><button type="button" class="b" data-act="rb.kstd">Reset to default</button></div>`};
const kNeu=()=>{keep();kb?.b.set(kartenHtml);later()};
act('rb.anordnen',()=>einFenster(()=>kb,z=>kb=z,{},{title:'Arrange cards',html:kartenHtml}));
chg('rb.karte',e=>{const l=new Set(Array.isArray(S.rbKw)?S.rbKw:[]);e.checked?l.delete(e.value):l.add(e.value);S.rbKw=[...l];kNeu()});
const kSetz=(id,ziel)=>{const l=karten().map(k=>k.id),a=l.indexOf(id);if(a<0||ziel<0||ziel>=l.length||a===ziel)return;l.splice(a,1);l.splice(ziel,0,id);S.rbKo=l;kNeu()};
act('rb.kv',b=>kSetz(b.dataset.id,karten().findIndex(k=>k.id===b.dataset.id)+ +b.dataset.n));
P.drop('rb-karte',(id,w)=>kSetz(id,karten().findIndex(k=>k.id===w)));
act('rb.kstd',()=>{delete S.rbKo;delete S.rbKw;kNeu()});

/* ==================== Done list ==================== */
const ER={q:'',z:'',n:80};
const tagName=d=>`${d===today()?'Today, ':d===addD(today(),-1)?'Yesterday, ':''}${fDw(d)} ${d.slice(0,4)}`;
const erGr=()=>Object.hasOwn({d:1,w:1,m:1},S.rbEr||'')?S.rbEr:'w';
/* The precise search checks what is above an entry itself. The simple one only sees the entry, so its stage and goal are checked here too. */
const passtQ=(x,q)=>!q||(on('suche')?!!P.s.treffer(x,q):[x,...anc(x)].some(y=>P.s.treffer(y,q)));
function erListe(){
 const per=erGr(),q=ER.q.trim().toLowerCase(),f=fertige(),ja=x=>(!ER.z||root(x).id===ER.z)&&passtQ(x,q),l=f.mit.filter(ja).reverse(),ohne=f.ohne.filter(ja);
 if(!l.length&&!ohne.length)return f.mit.length+f.ohne.length?h`<p class="mut mt">No completed step matches.</p>`:P.empty('No step is done yet. Check one off and it will appear here with its date.',h`<button type="button" class="b pri" data-act="rb.zuziel">View steps</button>`);
 const gr=new Map(),me=meilen().filter(m=>m.d&&!q&&(!ER.z||root(m.x).id===ER.z));for(const x of l){const k=per==='d'?x.d:sl(per,x.d);gr.has(k)?gr.get(k).push(x):gr.set(k,[x])}
 let n=0;const teile=[];for(const[k,g]of gr){if(n>=ER.n)break;n+=g.length;const oh=ohneH(g);
  teile.push(h`<section><h3 class="rb-h"><span>${per==='d'?tagName(k):lang(per,g[0].d)}</span><small>${pl(g.length,'step','steps')}, ${oh===g.length?'not estimated':`${fN(sum(g,x=>x.h))} h${oh?` (${oh} not estimated)`:''}`}</small></h3>${me.filter(m=>(per==='d'?m.d:sl(per,m.d))===k).map(meilZeile)}${g.map(x=>P.row(x,{wo:true,due:false,where:'erledigt',nach:h`<span class="due">${x.h?h`<span class="rb-nb">${fN(x.h)} h${per==='d'?'':','}</span> `:''}${per==='d'?'':h`<span class="rb-nb">${fDw(x.d)}</span>`}</span>`}))}</section>`)}
 return h`${teile}${n<l.length?h`<button type="button" class="b mt" data-act="rb.ermehr">Show more (${l.length-n})</button>`:''}${ohne.length&&n>=l.length?h`<section id="rb-ohne"><h3 class="rb-h"><span>No date</span><small>${pl(ohne.length,'step','steps')}</small></h3><p class="mut">Done, but without a day. Once they have a date, they also count in the history and the calendar.</p>${ohne.slice(0,60).map(x=>P.row(x,{wo:true,due:false,where:'erledigt',nach:P.rw?h`<button type="button" class="b klein" data-act="rb.dat" data-id="${x.id}">Add date</button>`:''}))}${ohne.length>60?h`<p class="mut">and ${ohne.length-60} more. They move up as soon as the ones above have a date.</p>`:''}</section>`:''}`}
ansicht({id:'erledigt',fn:'erledigt',gr:R,name:'Done',html(){
 const f=fertige(),ziele=kids('').filter(g=>f.mit.some(x=>root(x)===g)||f.ohne.some(x=>root(x)===g)),n=f.mit.length+f.ohne.length;
 return h`<div class="kopf rb-ko"><h2>Done</h2>${P.seg('rb.er',{d:'By day',w:'By week',m:'By month'},erGr(),'Group by')}<p class="mut">${n?`${pl(n,'step','steps')} done. Remove the check mark if something is still open after all.`:'Everything you check off is collected here.'}</p></div>
 ${n?h`<div class="rb-fi"><input class="f" type="search" id="rb-erq" placeholder="Search completed steps" aria-label="Search completed steps" value="${ER.q}" data-inp="rb.erq"><select class="f" id="rb-erz" aria-label="Goal" data-chg="rb.erz"><option value="">All goals</option>${ziele.map(g=>h`<option value="${g.id}"${ER.z===g.id?h` selected`:''}>${g.t}</option>`)}</select></div>`:''}<div class="rb-er" id="rb-erl">${erListe()}</div>`}});
act('rb.er',b=>{S.rbEr=b.dataset.w;ER.n=80;keep();later()});act('rb.ermehr',()=>{ER.n+=120;later()});act('rb.zuziel',()=>P.go('ziele'));
inp('rb.erq',e=>{ER.q=e.value;ER.n=80;P.set($('#rb-erl'),erListe())});chg('rb.erz',e=>{ER.z=e.value;ER.n=80;later()});
act('rb.ohne',()=>{ER.q='';ER.z='';ER.n=1e6;P.go('erledigt');setTimeout(()=>$('#rb-ohne')?.scrollIntoView({block:'start'}),60)});
async function erlDatum(x){const w=await P.form({title:'When was this done?',text:`“${x.t}”`,fields:[{id:'d',name:'Done on',type:'date',pflicht:true}],values:{d:x.d||(x.e&&x.e<=today()?x.e:today())},check:w=>w.d>today()?'This day is in the future.':''});if(w)patch(x.id,{d:w.d},'Date saved')}
act('rb.dat',b=>{const x=it(b.dataset.id);if(x)erlDatum(x)});
P.aktion({fn:'erledigt',id:'rb-dat',name:'Change completion date',test:x=>x.st==='fertig'&&P.isLeaf(x),run:erlDatum});

/* ==================== Plan and reality ==================== */
/* Delay in days: day done, compared with the date first planned. Minus means earlier. */
const mitte=l=>{const a=[...l].sort((x,y)=>x-y),n=a.length;return n?n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2:null},schnitt=l=>l.length?sum(l)/l.length:null;
const treue=()=>memo('rb-pt',()=>{const H=today(),l=fertige().mit.filter(x=>x.e0||x.e).map(x=>{const soll=x.e0||x.e;return{x,soll,v:diffD(soll,x.d)}}),v=l.map(z=>z.v),k=Math.min(10,Math.floor(l.length/2));
 const offen=P.open().map(x=>({x,soll:x.e0||x.e,v:x.e?diffD(x.e0||x.e,x.e<H?H:x.e):0,noch:true})).filter(z=>z.v>0);
 return{l,offen,punkt:l.filter(z=>z.v<=0).length,schnitt:schnitt(v),mitte:mitte(v),drei:l.length?Math.max(0,[...v].sort((a,b)=>a-b)[Math.ceil(l.length*.75)-1]):0,neu:k>=5?schnitt(v.slice(-k)):null,alt:k>=5?schnitt(v.slice(-2*k,-k)):null,k,je:BE.map(b=>{const a=l.filter(z=>area(z.x)===b).map(z=>z.v);return{b,n:a.length,v:schnitt(a),off:offen.filter(z=>area(z.x)===b).length}}).filter(z=>z.n||z.off)}});
const vText=(v,s=1)=>{const n=Math.abs(+v.toFixed(s));return n===0?'on time':`${pl(n,'day','days')} ${v>0?'late':'early'}`};
const MINT=5;
ansicht({id:'plantreue',fn:'plantreue',gr:R,name:'Plan and reality',html(){
 const t=treue(),n=t.l.length,kopf=h`<div class="kopf rb-ko"><h2>Plan and reality</h2><p class="mut">This compares the date you entered first with the day you finished the step. Postponing does not change the first date.</p></div>`;
 const top=[...t.l.filter(z=>z.v>0),...t.offen].sort((a,b)=>b.v-a.v).slice(0,10);
 const liste=top.length?h`<h3 class="mt mb">Furthest from the first date</h3><div class="rb-er rb-pw">${top.map(z=>P.row(z.x,{wo:true,due:false,where:'plantreue',nach:h`<span class="due rb-dz"><b>${z.noch?'already ':''}${vText(z.v)}</b><small>originally ${fD(z.soll)}</small></span>`}))}</div>`:'';
 if(n<MINT)return h`${kopf}<p class="mb">After ${pl(MINT-n,'more completed step','more completed steps')} with a date, you will see here how well your dates hold up. An average of fewer values would be misleading.</p>${liste||h`<button type="button" class="b" data-act="rb.zuziel">Go to goals</button>`}`;
 /* The last twelve months, from the first one with a completed step */
 const alle12=[...Array(12)].map((_,i)=>{const a=addM(today().slice(0,8)+'01',i-11),b=zr('m',a).bis;return{k:mon(a).slice(0,3),v:t.l.filter(z=>z.x.d>=a&&z.x.d<=b).map(z=>z.v)}}),mo=alle12.slice(Math.max(0,alle12.findIndex(z=>z.v.length))),m2=t.drei;
 return h`${kopf}<div class="kzn">${P.stat({name:'On time or early',wert:`${t.punkt} of ${n}`,zusatz:fP(t.punkt/n*100)})}${P.stat({name:'On average',wert:vText(t.schnitt),zusatz:`median: ${vText(t.mitte)}`,tip:'The median is the middle value of all steps. A few outliers hardly change it.'})}${t.neu!==null?P.stat({name:`Last ${t.k} steps`,wert:vText(t.neu),zusatz:`the ${t.k} before: ${vText(t.alt)}`}):''}</div>
 <p>${m2>0?`With ${pl(m2,'day','days')} added, three out of four steps would have met their first date.`:'Three out of four steps or more were done by their first date. You do not need to add any time.'}${t.neu!==null&&Math.abs(t.neu-t.alt)>=2?` Lately you finished your steps ${t.neu<t.alt?'earlier':'later'} than before.`:''}</p>
 <div class="rb-zw rb-vr"><section><h3 class="mt mb">By area</h3>${P.chart.rank(t.je.filter(z=>z.n>=3).sort((a,b)=>b.v-a.v).map(z=>({name:AREA[z.b],v:Math.max(0,z.v),text:vText(z.v),color:P.chart.color(z.b),tip:`${AREA[z.b]}\n${z.n} completed steps\non average ${vText(z.v)}`})))}${t.je.some(z=>z.n<3)?h`<p class="mut rb-fu">Too few values: ${t.je.filter(z=>z.n<3).map(z=>`${AREA[z.b]} (${z.n})`).join(', ')}.</p>`:''}</section>
 ${mo.filter(z=>z.v.length).length>1?h`<section><h3 class="mt mb">Days later than planned, per month</h3>${P.chart.line({id:'rb-pt',x:mo.map(z=>z.k),series:[{name:'Difference',color:'var(--act)',v:mo.map(z=>z.v.length?Math.round(schnitt(z.v)*10)/10:null)}],flaeche:false,fmt:vText,y:v=>vz(v),label:'Average difference in days per month, below 0 means earlier',h:170})}<p class="mut rb-fu">Below 0 means earlier than planned.</p></section>`:''}</div>${liste}`}});
KARTEN.push({id:'plantreue',fn:'plantreue',name:'Plan and reality',html(){const t=treue(),n=t.l.length;return h`<h3>Plan and reality</h3>${n<MINT?h`<p class="mut">After ${pl(MINT-n,'more completed step','more completed steps')} with a date, you will see here how well your dates hold up.</p>`:h`<div class="kzn">${P.stat({name:'On time or early',wert:`${t.punkt} of ${n}`})}${P.stat({name:'On average',wert:vText(t.schnitt),zusatz:`median: ${vText(t.mitte)}`,tip:'The median is the middle value of all steps. A few outliers hardly change it.'})}</div>`}<button type="button" class="b klein${n<MINT?' mt':''}" data-v="plantreue">Details</button>`}});

/* ==================== Reviews ==================== */
const RN={w:'Weekly review',m:'Monthly review',j:'Yearly review'};
const FRAGE={w:['What went well, and why?','What was left undone, and why?','What will you do differently next week?'],
 m:['What do you enjoy looking back on?','What held you back?','What can you drop or make smaller?'],
 j:['What mattered most to you this year?','What should you have let go of sooner?','What should next year be remembered for?']};
const rk=(per,d)=>'r/'+per+'/'+sl(per,d),teile=key=>{const[,per,k]=String(key).split('/');return Object.hasOwn(RN,per)&&okSl(per,k||'')?{key,per,k,d:vonSl(per,k)}:null};
const war=r=>!!(r&&(r.a||r.aus));
const tagebuchIn=(von,bis)=>recs('j/').some(r=>okD(r.id)&&r.id>=von&&r.id<=bis);
const belebt=(von,bis)=>fertigIn(von,bis).length>0||stunden(von,bis)>0||tagebuchIn(von,bis)||messIn(von,bis).some(m=>m.ok);
/* Open reviews. The week from the chosen day until the Wednesday after, the month until the 7th, the year from 28 Dec to 15 Jan. Only if something was entered in the period. */
const rueckOffen=()=>memo('rb-ro',()=>{const H=today(),w=wtag(H),r=[],dazu=(per,d)=>{const z=zr(per,d),key=rk(per,d);if(!war(rec(key))&&belebt(z.von,z.bis))r.push({per,d:z.von,key,...z})};
 if(opt('rueckblicke.woche')){if(w>={fr:4,sa:5,so:6,mo:7}[opt('rueckblicke.tag')])dazu('w',H);else if(w<3)dazu('w',addD(H,-7))}
 if(opt('rueckblicke.monat')){if(H===zr('m',H).bis)dazu('m',H);else if(+H.slice(8)<8)dazu('m',addM(H.slice(0,8)+'01',-1))}
 if(opt('rueckblicke.jahr')){const t=H.slice(5);if(t>='12-28')dazu('j',H);else if(t<='01-15')dazu('j',schieb('j',H,-1))}
 return r});
/* The focus for a period is stored in the review of the period before */
const fokusFuer=(per,d)=>{const key=rk(per,schieb(per,d,-1)),r=rec(key);return{key,per,d,l:[1,2,3].filter(n=>r?.['f'+n]).map(n=>{const x=it(r['i'+n]||'');return{n,t:String(r['f'+n]),x,ok:x?P.done(x):!!r['k'+n]}})}};
const fokusZeile=(o,z,where='')=>z.x?P.row(z.x,{wo:true,where}):h`<div class="r${z.ok?' done':''}"><label class="ck"><input type="checkbox" data-chg="rb.fok" data-k="fk${o.per+z.n}" data-w="${o.key}" value="${z.n}"${z.ok?h` checked`:''}${P.dis()} aria-label="Done: ${z.t}"></label><span class="rt">${z.t}</span></div>`;
chg('rb.fok',e=>{const k=e.dataset.w;if(teile(k)&&rec(k)&&/^[123]$/.test(e.value))put(k,{['k'+e.value]:e.checked?1:null},e.checked?'Focus point done':'Focus point open again')});
/* Numbers of a period. offen: what was due by its end and is still open */
const zahlen=(per,d)=>{const z=zr(per,d),v=zr(per,schieb(per,d,-1)),l=stand({per,d,...z}),f=fertigIn(z.von,z.bis);return{...z,f,ohneF:zeit()?0:ohneH(f),vor:fertigIn(v.von,v.bis).length,std:stunden(z.von,z.bis),plan:sum(l.l,x=>x.h),ohne:ohneH(l.l),soll:l.l.length,geschafft:l.f.length,offen:P.open().filter(x=>x.e&&x.e<=z.bis).sort((a,b)=>vgl(a.e,b.e)||a.ord-b.ord),ver:verschoben(z.von,z.bis),me:messIn(z.von,z.bis)}};
const kurzZahl=(per,d)=>{const z=zahlen(per,d);return[`${pl(z.f.length,'step','steps')} done`,z.std>0&&`${fN(z.std)}\u00a0h ${zeit()?'tracked':'estimated'}`,z.offen.length&&`${z.offen.length} left open`].filter(Boolean).join(', ')};
const messZeilen=l=>h`<div class="rb-mz">${l.map(m=>h`<span>${m.t}</span>${P.chart.meter(m.ok/m.n*100,{color:m.color,name:m.t})}<b>${m.ok} of ${m.n}</b>`)}</div>`;
function zahlTafel(per,d){
 const z=zahlen(per,d),fo=fokusFuer(per,d),je=BE.map(b=>[b,z.f.filter(x=>area(x)===b).length]).filter(([,n])=>n);
 return h`<h3 class="mb">${lang(per,d)}</h3><div class="kzn">${P.stat({name:'Done',wert:z.f.length,zusatz:`${kurz(per,schieb(per,d,-1))}: ${z.vor}`})}${P.stat({name:'Done of those due',wert:`${z.geschafft} of ${z.soll}`})}${P.stat({name:zeit()?'Tracked hours':'Estimated hours',wert:fN(z.std),zusatz:`planned ${fN(z.plan)}${z.ohneF||z.ohne?`, not estimated: ${[z.ohneF&&`${z.ohneF} done`,z.ohne&&`${z.ohne} due`].filter(Boolean).join(', ')}`:''}`})}${z.ver.length?P.stat({name:'Postponed',wert:z.ver.length,zusatz:'to a later date'}):''}</div>
 ${fo.l.length?h`<h3 class="mb">Your focus was</h3><div class="mb">${fo.l.map(q=>fokusZeile(fo,q))}</div>`:''}${z.me.length?h`<h3 class="mb">Metrics</h3>${messZeilen(z.me)}`:''}
 ${z.f.length?h`<details data-auf="rb-rf"${P.auf('rb-rf',z.f.length<9)}><summary>Completed steps (${z.f.length})</summary>${je.length>1?h`<p class="mut">${je.map(([b,n])=>`${AREA[b]} ${n}`).join(', ')}</p>`:''}${z.f.slice(0,60).map(x=>h`<p class="rb-ez" style="${P.col(x)}"><span class="pt"></span><span>${x.t}</span><small>${fDk(x.d)}</small></p>`)}${z.f.length>60?h`<p class="mut">and ${z.f.length-60} more</p>`:''}</details>`:h`<p class="mut">Nothing is marked as done in this period.</p>`}`}

/* Writing: drafts stay on the device until they are saved */
let rv=null;const FE=['g','s','l','f1','f2','f3'],RL={n:12,weg:null};
const entwurf=k=>{const e=S.rbEnt&&typeof S.rbEnt==='object'&&Object.hasOwn(S.rbEnt,k)?S.rbEnt[k]:null;return e&&typeof e==='object'?e:null};
/* Reviews that were started but whose time for a reminder has passed */
const angefangen=()=>Object.keys(S.rbEnt&&typeof S.rbEnt==='object'?S.rbEnt:{}).filter(k=>{const e=teile(k)&&entwurf(k);return e&&(FE.some(f=>e[f])||Object.keys(e.re||{}).length)&&!rueckOffen().some(o=>o.key===k)}).sort();
const entwWeg=k=>{if(entwurf(k)){delete S.rbEnt[k];keep()}};
act('rb.rentw',b=>{const k=b.dataset.w,e=entwurf(k);if(!e)return;RL.weg={k,e};entwWeg(k);later()});act('rb.rentz',()=>{const w=RL.weg;if(!w)return;RL.weg=null;S.rbEnt={...(typeof S.rbEnt==='object'?S.rbEnt:{}),[w.k]:w.e};keep();later()});
const merkE=()=>{S.rbEnt={...(typeof S.rbEnt==='object'?S.rbEnt:{}),[rv.key]:rv.e};keep()};
/* New date for what was left undone: the same place in the next period, never in the past */
const spaeter=(per,x,bis)=>{let e=x.e;for(let i=0;i<200&&e<=bis;i++)e=per==='w'?addD(e,7):addM(e,per==='m'?1:12);return e<today()?zr(per,today()).bis:e};
const WEG=z=>({n:x=>({...x,e:spaeter(rv.per,x,z.bis)}),p:x=>({...x,st:'geparkt'}),f:x=>({...x,st:'fertig',d:[x.e>=z.von?x.e:z.bis,today()].sort(vgl)[0]})});
function rvHtml(){
 const{per,d,e}=rv,z=zahlen(per,d),nx=schieb(per,d,1),q=(n,i)=>h`<label class="fe"><span>${FRAGE[per][i]}</span><textarea class="f" name="${n}" maxlength="3000">${e[n]||''}</textarea></label>`;
 const hat=new Set([e.i1,e.i2,e.i3]),frei0=[1,2,3].some(n=>!e['f'+n]),vor=frei0?(P.s.naechste()||[]).filter(x=>x.st!=='fertig'&&!hat.has(x.id)&&P.isLeaf(x)).slice(0,4):[],rest=z.offen.slice(0,12);
 return h`<form data-sub="rb.rsave" data-inp="rb.rent" class="rb-rv"><div class="rb-rz">${zahlTafel(per,d)}</div><div class="rb-rf">${q('g',0)}${q('s',1)}
 ${rest.length?h`<fieldset class="rb-re"><legend>Still open: What should happen with these?</legend>${rest.map(x=>h`<div class="rb-rr" style="${P.col(x)}"><span class="pt"></span><span class="rt">${x.t}<small>${root(x)===x?'':root(x).t+', '}${x.e<today()?'was due':'due'} on ${fDk(x.e)}</small></span><select class="f" data-chg="rb.rest" data-id="${x.id}" aria-label="What happens with ${x.t}">${[['','Leave as is'],['n','Postpone to '+fDk(spaeter(per,x,z.bis))],['p','Park'],['f','Was done']].map(([w,t])=>h`<option value="${w}"${(e.re&&Object.hasOwn(e.re,x.id)?e.re[x.id]:'')===w?h` selected`:''}>${t}</option>`)}</select></div>`)}${z.offen.length>12?h`<p class="mut">and ${z.offen.length-12} more. In the overview you find them under “At risk”.</p>`:''}</fieldset>`:''}
 ${q('l',2)}<fieldset class="rb-re"><legend>Up to three points for ${per==='w'?'next week':per==='m'?mon(nx):nx.slice(0,4)}</legend><p class="mut mb">They will appear under “Today”.</p>${[1,2,3].map(n=>h`<div class="rb-ff"><input class="f" name="f${n}" value="${e['f'+n]||''}" maxlength="200" aria-label="Focus point ${n}"><button type="button" class="b klein" data-act="rb.fpick" data-n="${n}">From the plan</button></div>`)}${vor.length?h`<p class="mut mt">Up next in the plan. Tap one to use it:</p><div class="row">${vor.map(x=>h`<button type="button" class="b klein rb-vs" style="${P.col(x)}" data-act="rb.fvor" data-id="${x.id}"><span class="pt"></span>${x.t}</button>`)}</div>`:''}</fieldset>
 <div class="row mt"><button class="b pri" type="submit"${P.dis()}>Save review</button><button class="b" type="button" data-act="blatt.zu">Continue later</button></div></div></form>`}
function rueckAuf(key){const t=teile(key);if(!t)return;RL.weg=null;const r=rec(key)||{},e=entwurf(key);
 einFenster(()=>rv,z=>rv=z,{...t,e:e||Object.fromEntries([...FE,'i1','i2','i3'].map(k=>[k,r[k]||'']))},{title:RN[t.per],wide:true,html:rvHtml,onClose:later})}
const lies=f=>{const e={...rv.e};for(const k of FE){const v=f.elements[k].value;if(k[0]==='f'&&e['i'+k[1]]&&v!==e[k])e['i'+k[1]]='';e[k]=v}rv.e=e};
inp('rb.rent',f=>{if(rv){lies(f);merkE()}});
chg('rb.rest',e=>{if(!rv)return;const re={...(rv.e.re||{})};if(e.value)re[e.dataset.id]=e.value;else delete re[e.dataset.id];rv.e={...rv.e,re};merkE()});
const fokusSetz=(n,x)=>{rv.e={...rv.e,['f'+n]:x.t.slice(0,200),['i'+n]:x.id};merkE();rv.b.set(rvHtml)};
act('rb.fpick',async b=>{const n=b.dataset.n,l=await P.pick({title:'Point from the plan',filter:x=>!P.done(x)&&!P.parked(x)}),x=l&&it(l[0]);if(rv&&x&&/^[123]$/.test(n))fokusSetz(n,x)});
act('rb.fvor',b=>{const x=it(b.dataset.id),n=rv&&[1,2,3].find(n=>!rv.e['f'+n]);if(x&&n)fokusSetz(n,x)});
sub('rb.rsave',f=>{if(!rv)return;lies(f);const{key,per,d,e,b}=rv,z=zr(per,d),alt=rec(key)||{},r={...alt,a:alt.a||today(),aus:null};
 for(const k of FE)r[k]=e[k].trim();for(const n of [1,2,3]){r['i'+n]=r['f'+n]&&e['i'+n]&&it(e['i'+n])?e['i'+n]:null;if(r['f'+n]!==alt['f'+n])r['k'+n]=null}
 const tun=WEG(z),ops=Object.entries(e.re||{}).filter(([,w])=>Object.hasOwn(tun,w)).map(([id,w])=>{const x=it(id);return x&&x.st!=='fertig'?[id,tun[w](x)]:null}).filter(Boolean);
 entwWeg(key);save([[key,r],...ops],`Review saved${ops.length?`, ${pl(ops.length,'step','steps')} changed`:''}`);b.close()});
act('rb.rauf',b=>{b.closest('dialog')?.close();rueckAuf(b.dataset.w)});
act('rb.raus',b=>{if(teile(b.dataset.w))put(b.dataset.w,{aus:1},'Review skipped')});
act('rb.rnicht',b=>{S.rbRn={k:b.dataset.w,d:today()};keep();later()});
act('rb.rweg',async b=>{const t=teile(b.dataset.w);if(!t||!rec(t.key))return;b.closest('dialog')?.close();save([[t.key,null]],'Review deleted')});
/* Reading */
act('rb.rles',b=>{const t=teile(b.dataset.w);if(!t||!rec(t.key))return;sheet({title:RN[t.per],wide:true,html:()=>{const r=rec(t.key);if(!r)return h`<p>This review has been deleted.</p>`;const fo=fokusFuer(t.per,schieb(t.per,t.d,1));
 return h`<div class="rb-rv"><div class="rb-rz">${zahlTafel(t.per,t.d)}</div><div>${['g','s','l'].map((k,i)=>r[k]?h`<h3>${FRAGE[t.per][i]}</h3><p class="rb-tx mb">${r[k]}</p>`:'')}${!r.g&&!r.s&&!r.l?h`<p class="mut mb">Saved without text.</p>`:''}${fo.l.length?h`<h3>Focus for the time after</h3>${fo.l.map(q=>fokusZeile(fo,q))}`:''}<p class="mut mt">Written on ${fD(r.a)}. The numbers next to it are as of today.</p><div class="row mt"><button type="button" class="b" data-act="rb.rauf" data-w="${t.key}">Edit</button><button type="button" class="b bad" data-act="rb.rweg" data-w="${t.key}">Delete</button></div></div></div>`}})});
/* Set a focus without a review */
act('rb.fset',async b=>{const t=teile(b.dataset.w);if(!t)return;const r=rec(t.key)||{},w=await P.form({title:`Focus for ${lang(t.per,schieb(t.per,t.d,1))}`,text:'Up to three points. They stay under “Today” until the period is over.',fields:[1,2,3].map(n=>({id:'f'+n,name:`Point ${n}`,type:'text',max:200,wide:true})),values:r});
 const neu=w?[1,2,3].flatMap(n=>w['f'+n].trim()===(r['f'+n]||'')?[]:[['f'+n,w['f'+n].trim()],['i'+n,null],['k'+n,null]]):[];if(neu.length)put(t.key,Object.fromEntries(neu),'Focus saved')});
act('rb.rwahl',async()=>{const w=await P.form({title:'Review a period',fields:[{id:'per',name:'What',type:'wahl',options:{w:'Week',m:'Month',j:'Year'},std:'w'},{id:'d',name:'A day in it',type:'date',pflicht:true}],values:{per:'w',d:today()},ok:'Open review',check:w=>w.d>today()?'This period has not started yet.':''});if(w)rueckAuf(rk(w.per,w.d))});
const fokusBlock=(per,titel,d=today())=>{const o=fokusFuer(per,d);return h`<section><h3>${titel}</h3>${o.l.length?o.l.map(z=>fokusZeile(o,z)):h`<p class="mut">No focus yet.</p>`}<button type="button" class="lnk rb-me" data-act="rb.fset" data-w="${o.key}"${P.dis()}>${o.l.length?'Change focus':'Set focus'}</button></section>`};
const alleRueck=()=>memo('rb-ra2',()=>recs('r/').map(r=>({r,t:teile(r.key)})).filter(z=>z.t&&z.r.a).sort((a,b)=>vgl(zr(b.t.per,b.t.d).bis,zr(a.t.per,a.t.d).bis)||vgl(a.t.per,b.t.per)));
ansicht({id:'rueckblicke',fn:'rueckblicke',gr:R,name:'Reviews',html(){
 const H=today(),of=rueckOffen(),nur=Object.hasOwn(RN,S.rbRf||'')?S.rbRf:'',l=alleRueck().filter(z=>!nur||z.t.per===nur),wt={fr:4,sa:5,so:6,mo:7}[opt('rueckblicke.tag')],na=addD(montag(H),wt),dran=wtag(H)>=wt||war(rec(rk('w',H)))?addD(na,7):na,
 /* In December it is about the new year if nothing was set for the old one */
 jf=H.slice(5)>='12-01'&&!fokusFuer('j',H).l.length?schieb('j',H,1):H;
 return h`<div class="kopf rb-ko"><h2>Reviews</h2><button type="button" class="b" data-act="rb.rwahl"${P.dis()}>Review another period</button></div>
 ${of.length?of.map(o=>h`<section class="tafel rb-v rb-of"><div><h3>${RN[o.per]} for ${o.per==='w'?nr(o.d):o.per==='m'?fMon(o.d):o.d.slice(0,4)}</h3><p>${kurzZahl(o.per,o.d)}.${entwurf(o.key)?' Your draft is still here.':''}</p></div><div class="row"><button type="button" class="b pri" data-act="rb.rauf" data-w="${o.key}"${P.dis()}>${entwurf(o.key)?'Continue writing':'Write review'}</button><button type="button" class="b" data-act="rb.raus" data-w="${o.key}"${P.dis()}>Skip</button></div></section>`)
 :h`<div class="rb-of"><p>No review is open right now. ${opt('rueckblicke.woche')?`The next weekly review is due on ${WTL[wtag(dran)]}, ${fDk(dran)}.`:''}</p><button type="button" class="b" data-act="rb.rauf" data-w="${rk('w',H)}"${P.dis()}>Review ${nr(H)} now</button></div>`}
 ${angefangen().map(k=>{const t=teile(k);return h`<div class="rb-of"><p><b>${RN[t.per]} for ${lang(t.per,t.d)}</b><br><span class="mut">started, not saved yet</span></p><div class="row"><button type="button" class="b" data-act="rb.rauf" data-w="${k}"${P.dis()}>Continue writing</button><button type="button" class="b" data-act="rb.rentw" data-w="${k}">Discard draft</button></div></div>`})}
 ${RL.weg&&!entwurf(RL.weg.k)?h`<p class="mut mb">Draft for ${lang(teile(RL.weg.k).per,teile(RL.weg.k).d)} discarded. <button type="button" class="lnk rb-me" data-act="rb.rentz">Restore</button></p>`:''}
 <div class="rb-f3">${fokusBlock('w','Focus this week')}${fokusBlock('m','Focus in '+mon(H))}${fokusBlock('j','Focus in '+jf.slice(0,4),jf)}</div>
 <div class="kopf rb-ko rb-kh"><h3>Past reviews</h3>${alleRueck().length?P.seg('rb.rf',{'':'All',...PN2},nur,'Type'):''}</div>
 ${l.length?h`${l.slice(0,RL.n).map(({r,t})=>{const tx=String(r.g||r.s||r.l||'');return h`<button type="button" class="rb-li" data-act="rb.rles" data-w="${t.key}"><b>${lang(t.per,t.d)}</b><small>${kurzZahl(t.per,t.d)}</small>${tx?h`<span>${tx.length>160?tx.slice(0,160)+' …':tx}</span>`:''}</button>`})}${l.length>RL.n?h`<button type="button" class="b mt" data-act="rb.rmehr">Show more (${l.length-RL.n})</button>`:''}`:h`<p class="mut">${alleRueck().length?'There are none of these yet.':'None yet. The first one takes about ten minutes, and the numbers are already there.'}</p>`}`}});
const PN2={w:'Week',m:'Month',j:'Year'};
act('rb.rf',b=>{S.rbRf=b.dataset.w;RL.n=12;keep();later()});act('rb.rmehr',()=>{RL.n+=24;later()});
P.hook('zahl:'+R,'rueckblicke',()=>rueckOffen().length);
const rueckKarte=()=>{const l=rueckOffen().filter(o=>!(S.rbRn?.k===o.key&&S.rbRn.d===today()));if(!l.length)return'';const o=l[0];
 return h`<section class="tafel rb-v"><h3>${RN[o.per]} for ${o.per==='w'?nr(o.d):o.per==='m'?fMon(o.d):o.d.slice(0,4)}</h3><p>${kurzZahl(o.per,o.d)}. ${entwurf(o.key)?'Your draft is still here.':'Three questions with your numbers next to them.'}</p><div class="row mt"><button type="button" class="b pri klein" data-act="rb.rauf" data-w="${o.key}"${P.dis()}>${entwurf(o.key)?'Continue writing':'Write review'}</button><button type="button" class="b klein" data-act="rb.rnicht" data-w="${o.key}">Hide for today</button><button type="button" class="b klein" data-act="rb.raus" data-w="${o.key}"${P.dis()}>Skip</button></div></section>`};
const fokusKarte=()=>{const H=today(),w=fokusFuer('w',H),m=fokusFuer('m',H);if(!w.l.length&&!m.l.length)return'';const t=(o,n)=>o.l.length?h`<section><h3>${n}</h3>${o.l.map(z=>fokusZeile(o,z,'heute'))}</section>`:'';return h`<section class="tafel rb-v rb-fk">${t(w,'Focus this week')}${t(m,'Focus in '+mon(H))}</section>`};

/* ==================== Checking goals ==================== */
/* Due: never checked or the interval is over. What is at risk comes first, then what has gone unchecked the longest. */
const pruefL=()=>memo('rb-pr',()=>{const H=today(),std=opt('prueftermin.wochen'),not=new Map(gefahr().l.map(o=>[o.g.id,o]));
 return kids('').filter(x=>!P.done(x)&&!P.parked(x)).map(x=>{const w=x.pi||std,am=x.pl?addD(x.pl,Math.round(7*w)):'';return{x,w,am,dran:!am||am<=H,not:not.get(x.id)}}).sort((a,b)=>b.dran-a.dran||!!b.not-!!a.not||vgl(a.am,b.am)||a.x.ord-b.x.ord)});
let pf=null;
function pfHtml(){
 const x=it(pf.l[pf.i]);if(!x)return h`<p>${pf.n?`${pl(pf.n,'goal','goals')} checked.`:'No goal checked.'} ${pruefL().some(z=>z.dran)?`${pl(pruefL().filter(z=>z.dran).length,'goal is','goals are')} still due.`:'No goal is due anymore.'}</p><div class="row mt"><button type="button" class="b pri" data-act="blatt.zu">Close</button></div>`;
 const o=pruefL().find(z=>z.x.id===x.id),l=P.leaves(x).filter(y=>y.p&&y.st!=='fertig').sort((a,b)=>vgl(a.e||'9999',b.e||'9999')||a.ord-b.ord),p=P.prog(x),ohne=l.filter(y=>!y.e).length,w=x.pi||opt('prueftermin.wochen'),nz=opt('prueftermin.wochen');
 return h`<div style="${P.col(x)}"><p class="mut">Goal ${pf.i+1} of ${pf.l.length}, ${AREA[area(x)]}</p><h3 class="rb-pt">${x.t}</h3>
 <p>${[p.n?`${p.d} of ${p.n} steps done`:'No steps yet',x.e&&`due by ${fD(x.e)}`,x.pl?`last checked on ${fD(x.pl)}`:'never checked'].filter(Boolean).join(', ')}.</p>
 ${o?.not?h`<p class="late mt">${warumNot(o.not)}</p>`:''}${on('warum')&&x.wy?h`<p class="rb-wy mt">${x.wy}</p>`:''}
 <ul class="rb-pq"><li>Do you still want this goal, and is the period right?</li><li>Do the dates of the open steps fit?</li><li>Is it clear what comes next?</li></ul>
 ${on('zuversicht')?h`<h3 class="mt mb">How sure are you that this will work out?</h3>${zvStreifen(x)}`:''}
 <h3 class="mt">Open steps (${l.length})</h3>${l.length?h`${ohne?h`<p class="mut">${pl(ohne,'step has','steps have')} no date yet.</p>`:''}${l.slice(0,40).map(y=>h`<div class="r rb-pz">${P.box(y)}<span class="rt">${P.tit(y,'pruefen')}</span><input class="f" type="date" value="${y.e}" data-f="e" data-id="${y.id}" data-k="pe${y.id}" aria-label="Due on, ${y.t}"${P.dis()}></div>`)}${l.length>40?h`<p class="mut">and ${l.length-40} more</p>`:''}`:h`<p class="late">There is no open step. Create the next one, or the goal will stand still.</p>`}
 ${P.rw?h`<form class="add rb-ad" data-add="${x.id}"><input class="f" placeholder="Next step" aria-label="Next step" maxlength="200" required><button class="b klein">Add</button></form>`:''}
 <label class="fe rb-iv"><span>Check again</span><select class="f" data-chg="rb.pi" data-w="${x.id}"${P.dis()}>${[...new Set([1,2,4,8,13,26,52,nz,w])].sort((a,b)=>a-b).map(n=>h`<option value="${n===nz?'':n}"${(x.pi||nz)===n?h` selected`:''}>${n===1?'every week':`every ${fN(n)} weeks`}${n===nz?' (default)':''}</option>`)}</select></label>
 <div class="row mt"><button type="button" class="b klein" data-ed="${x.id}">Edit goal</button><button type="button" class="b klein" data-act="rb.ppark" data-id="${x.id}"${P.dis()}>Park goal</button></div>
 <div class="row mt rb-pf"><button type="button" class="b pri" data-act="rb.pok" data-id="${x.id}"${P.dis()}>Checked</button><button type="button" class="b" data-act="rb.pnext">Skip</button></div></div>`}
function pruefAuf(ids){einFenster(()=>pf,z=>pf=z,{l:ids,i:0,n:0},{title:'Check goals',html:pfHtml,onClose:later})}
const pfWeiter=()=>{if(!pf)return;pf.i++;pf.b.set(pfHtml);const e=$('.bi',pf.b.el);if(e)e.scrollTop=0};
act('rb.pruef',b=>{const id=b.dataset.id,l=pruefL().filter(z=>z.dran).map(z=>z.x.id);pruefAuf(id?[id,...l.filter(i=>i!==id)]:l)});
act('rb.pok',b=>{if(!pf)return;pf.n++;patch(b.dataset.id,{pl:today()},'Checked');pfWeiter()});act('rb.pnext',pfWeiter);
act('rb.ppark',b=>{patch(b.dataset.id,{st:'geparkt',pl:today()},'Goal parked');pfWeiter()});
chg('rb.pi',e=>patch(e.dataset.w,{pi:+e.value||0},'Interval saved'));
const pruefZeile=z=>h`<div class="r rb-pl" style="${P.col(z.x)}"><span class="pt"></span><span class="rt">${P.tit(z.x,'pruefen')}<small>${z.x.pl?`last checked on ${fD(z.x.pl)}`:'never checked'}${z.dran?'':`, again on ${fD(z.am)}`}${z.not?h`, <span class="late">${warumNot(z.not)}</span>`:''}</small></span><button type="button" class="b klein" data-act="rb.pruef" data-id="${z.x.id}">Check</button></div>`;
ansicht({id:'pruefen',fn:'prueftermin',gr:R,name:'Check goals',html(){
 const l=pruefL(),d=l.filter(z=>z.dran),s=l.filter(z=>!z.dran).sort((a,b)=>vgl(a.am,b.am)),naechstes=s[0],gp=kids('').filter(x=>P.parked(x));if(!l.length&&!gp.length)return keinZiel('All goals are done. There is nothing to check right now.');
 return h`<div class="kopf rb-ko"><h2>Check goals</h2>${d.length?h`<button type="button" class="b pri" data-act="rb.pruef">${d.length===1?'Check the goal that is due':`Check ${d.length} goals one by one`}</button>`:''}<p class="mut">Each goal comes up every ${pl(opt('prueftermin.wochen'),'week','weeks').replace(/^1 /,'')} unless you choose another interval while checking. You can stop at any time, the rest stays due.</p></div>
 ${d.length?h`<h3>Due</h3>${d.map(pruefZeile)}`:h`<p class="mb">No goal is due right now.${s.length?` The next one is “${naechstes.x.t}” on ${fD(naechstes.am)}.`:''}</p>`}${s.length?h`<h3 class="mt">Later</h3>${s.map(pruefZeile)}`:''}
 ${gp.length?h`<details class="mt" data-auf="rb-gp"${P.auf('rb-gp')}><summary>Parked goals (${gp.length})</summary>${gp.map(x=>h`<div class="r" style="${P.col(x)}"><span class="pt"></span><span class="rt">${P.tit(x,'pruefen')}</span><button type="button" class="b klein" data-act="rb.wach" data-id="${x.id}"${P.dis()}>Resume</button></div>`)}</details>`:''}`}});
act('rb.wach',b=>patch(b.dataset.id,{st:'offen'},'Goal resumed'));
P.aktion({fn:'prueftermin',id:'rb-pruef',name:'Check goal',test:x=>!x.p&&!P.done(x)&&!P.parked(x),run:x=>pruefAuf([x.id])});
const pruefKarte=()=>{const d=pruefL().filter(z=>z.dran);if(!d.length)return'';return h`<section class="tafel rb-v"><h3>${d.length===1?'Check one goal':`Check ${d.length} goals`}</h3><p>${d.slice(0,3).map(z=>`“${z.x.t}”`).join(', ')}${d.length>3?` and ${d.length-3} more`:''}. One after another, and you can stop at any time.</p><button type="button" class="b klein mt" data-act="rb.pruef">Start with the first one</button></section>`};

/* ==================== Journal ==================== */
const TB={d:'',q:'',n:15,weg:null};
const tagT=d=>String(rec('j/'+d)?.t??'');
const tage=()=>memo('rb-tb',()=>recs('j/').filter(r=>okD(r.id)).map(r=>({...r,t:String(r.t??'')})).sort((a,b)=>vgl(b.id,a.id)));
/* Drafts are kept per day on the device. Nothing is lost if the browser closes in the middle of writing. */
const entwA=()=>S.rbTb&&typeof S.rbTb==='object'?S.rbTb:{},entw2=d=>Object.hasOwn(entwA(),d)&&typeof entwA()[d]==='string'?entwA()[d]:null;
/* rbTv: the saved text a draft is based on */
const entwV=()=>S.rbTv&&typeof S.rbTv==='object'?S.rbTv:{};
const entwSetz=(d,t)=>{const n={...entwA()},v={...entwV()};if(t===null)delete n[d];else{if(!Object.hasOwn(n,d))v[d]=tagT(d);n[d]=t}S.rbTb=Object.fromEntries(Object.entries(n).filter(([k])=>okD(k)).sort().slice(-20));S.rbTv=Object.fromEntries(Object.entries(v).filter(([k])=>Object.hasOwn(S.rbTb,k)));keep()};
const entwAndere=d=>Object.keys(entwA()).filter(k=>okD(k)&&k!==d&&(entw2(k)||'').trim()&&entw2(k).trim()!==tagT(k)).sort().reverse();
/* Saves when you leave the field. Until then the text is kept on the device as a draft. */
const tbFeld=(d,o={})=>{const t=tagT(d),e=entw2(d),an=entwAndere(d);return h`<form data-sub="rb.tbs"><textarea class="f rb-ta${o.klein?' rb-kl':''}" name="t" data-chg="rb.tb" data-inp="rb.tbe" data-d="${d}" data-k="rb-ta" maxlength="20000" aria-label="Journal for ${fD(d)}" placeholder="${o.ph||'What mattered today?'}"${P.dis()}>${e??t}</textarea><div class="row"><button class="b klein" type="submit"${P.dis()}>Save entry</button>${e!==null&&e!==t?h`<span class="mut">Draft, not saved yet</span>${t||d!==today()?h`<button type="button" class="b klein" data-act="rb.tbv" data-d="${d}">Discard draft</button>`:''}`:''}</div>${TB.weg?.d===d&&e===null?h`<p class="mut mt">Draft discarded. <button type="button" class="lnk rb-me" data-act="rb.tbh">Restore</button></p>`:''}${an.slice(0,3).map(k=>h`<p class="mut mt">There is still an unsaved draft from ${fD(k)}. <button type="button" class="lnk rb-me" data-act="rb.tbzu" data-d="${k}">Open draft</button></p>`)}${an.length>3?h`<p class="mut">Plus ${pl(an.length-3,'older draft','older drafts')}. The next one appears as soon as one above is saved or discarded.</p>`:''}</form>`};
const tbSpeicher=e=>{
 const d=okD(e.dataset.d);if(!d)return;let t=e.value.trim();const vor=entwV()[d],da=tagT(d);
 /* Another device wrote about the same day while a draft was open here. Then both texts stay. */
 const zwei=vor!==undefined&&da&&da!==vor&&!t.includes(da);if(zwei)t=da.includes(t)?da:da+'\n\n'+t;
 TB.weg=null;if(entw2(d)!==null)entwSetz(d,null);e.defaultValue=e.value;if(t!==da)put('j/'+d,{t},zwei?'Entry saved. The text from the other device is above it.':t?'Entry saved':'Entry deleted');else later()};
inp('rb.tbe',e=>{const d=okD(e.dataset.d);if(d)entwSetz(d,e.value)});act('rb.tbv',b=>{const d=okD(b.dataset.d);if(!d||entw2(d)===null)return;TB.weg={d,t:entw2(d)};entwSetz(d,null);later()});act('rb.tbh',()=>{const w=TB.weg;if(!w)return;TB.weg=null;entwSetz(w.d,w.t);later()});chg('rb.tb',tbSpeicher);sub('rb.tbs',f=>tbSpeicher(f.elements.t));
const hebe=(t,q)=>{if(!q)return t;const r=[],k=t.toLowerCase();let a=0;for(let i=k.indexOf(q);i>=0&&r.length<200;i=k.indexOf(q,a)){r.push(t.slice(a,i),h`<mark class="rb-hm">${t.slice(i,i+q.length)}</mark>`);a=i+q.length}r.push(t.slice(a));return r};
/* Excerpt around the first match, otherwise the beginning */
const ausschnitt=(t,q,n=220)=>{const i=q?t.toLowerCase().indexOf(q):0,a=i>n*.6?i-Math.round(n*.4):0;return(a?'… ':'')+t.slice(a,a+n)+(a+n<t.length?' …':'')};
const SW={s:['Mood',['very bad','bad','okay','good','very good']],e:['Energy',['empty','low','medium','high','full']]};
const stWert=(r,k)=>{const v=Math.round(+r?.[k]);return v>=1&&v<=5?v:0};
const stText=r=>['s','e'].map(k=>stWert(r,k)&&`${SW[k][0]} ${stWert(r,k)} of 5`).filter(Boolean).join(', ');
const frueher=d=>{const l=[1,2,3,4,5].map(n=>[(n===1?'One year':n+' years')+' ago',addM(d,-12*n)]).filter(([,t])=>tagT(t)||amTag().has(t));if(l.length)return l.slice(0,2);const t=addM(d,-1);return tagT(t)?[['One month ago',t]]:[]};
ansicht({id:'tagebuch',fn:'tagebuch',gr:R,name:'Journal',html(){
 const H=today(),d=TB.d||H,alle=tage().filter(r=>r.t),q=TB.q.trim().toLowerCase(),l=amTag().get(d)||[],z=zeit()?.tag.get(d),me=(P.s.messListe('d',d)||[]).filter(m=>!m.auto),fr=frueher(d);
 const erst=alle.length?alle[alle.length-1].id:H,mit=new Map(tage().map(r=>[r.id,r]));
 return h`<div class="kopf rb-ko"><h2>Journal</h2><div class="row rb-nv"><button type="button" class="b klein" data-act="rb.tbg" data-n="-1" data-k="tb-zu">Back</button><b>${fDw(d)} ${d.slice(0,4)}</b><button type="button" class="b klein" data-act="rb.tbg" data-n="1" data-k="tb-vor"${d>=H?h` disabled`:''}>Next</button>${d===H?'':h`<button type="button" class="b klein" data-act="rb.tbd" data-d="${H}">Today</button>`}</div></div>
 <div class="rb-tb"><div>${tbFeld(d,{ph:d===H?'What mattered today?':'What mattered on this day?'})}${on('stimmung')?h`<div class="mt">${stKnoepfe(d)}</div>`:''}</div>
 <div><h3>Done on this day</h3><div class="rb-er">${l.length?l.map(x=>P.row(x,{wo:true,due:false,where:'erledigt'})):h`<p class="mut">No steps.</p>`}</div>${z||me.length?h`<p class="mut">${[z&&`${fMin(z.alle)} tracked`,me.length&&`${me.filter(m=>m.ok).length} of ${me.length} daily goals done`].filter(Boolean).join(', ')}</p>`:''}
 ${fr.map(([n,t])=>{const r=rec('j/'+t),e=amTag().get(t)||[];return h`<section class="rb-fj"><h3>${n}</h3><p class="mut">${fDw(t)} ${t.slice(0,4)}${stText(r)?', '+stText(r):''}</p>${tagT(t)?h`<p class="rb-tx">${ausschnitt(tagT(t),'',400)}</p>`:''}${e.length?h`<p class="mut">Done: ${e.slice(0,5).map(x=>x.t).join(', ')}${e.length>5?` and ${e.length-5} more`:''}</p>`:''}<button type="button" class="lnk rb-me" data-act="rb.tbd" data-d="${t}">Open day</button></section>`})}</div></div>
 ${alle.length?h`<h3 class="mt mb">Calendar</h3><div class="rb-ka">${P.chart.heat({von:kalAb(erst),bis:H,act:'rb.tbd',val:t=>{const r=mit.get(t);return r?.t?{v:.45+Math.min(.55,r.t.length/900),tip:`${fDw(t)} ${t.slice(0,4)}\n${ausschnitt(r.t,'',90)}`,cls:t===d?'rb-hi':''}:{v:0,tip:`${fDw(t)} ${t.slice(0,4)}: no entry`,cls:t===d?'rb-hi':''}}})}</div>
 <div class="kopf rb-ko rb-kh"><h3>${pl(alle.length,'entry','entries')}</h3><input class="f" type="search" id="rb-tbq" placeholder="Search the journal" aria-label="Search the journal" value="${TB.q}" data-inp="rb.tbq"></div><div id="rb-tbl">${tbListe()}</div>`:h`<p class="mut mt">No entry yet. One sentence is enough. Once there is an entry, you can search and browse here.</p>`}`},
 after(el,neu){if(neu)P.chart.ende(el)}});
function tbListe(){const q=TB.q.trim().toLowerCase(),l=tage().filter(r=>r.t&&(!q||r.t.toLowerCase().includes(q)));
 return l.length?h`${l.slice(0,TB.n).map(r=>h`<button type="button" class="rb-li" data-act="rb.tbd" data-d="${r.id}"><b>${fDw(r.id)} ${r.id.slice(0,4)}</b>${stText(r)&&on('stimmung')?h`<small>${stText(r)}</small>`:''}<span>${hebe(ausschnitt(r.t,q),q)}</span></button>`)}${l.length>TB.n?h`<button type="button" class="b mt" data-act="rb.tbmehr">Show more (${l.length-TB.n})</button>`:''}`:h`<p class="mut">No entry matches.</p>`}
inp('rb.tbq',e=>{TB.q=e.value;TB.n=15;P.set($('#rb-tbl'),tbListe())});act('rb.tbmehr',()=>{TB.n+=30;later()});
const tbTag=d=>{TB.d=d>=today()?'':d;later()};
act('rb.tbg',b=>tbTag(addD(TB.d||today(),+b.dataset.n)));
act('rb.tbd',b=>{const d=okD(b.dataset.d);if(!d)return;tbTag(d);const o=$('#view');if(o&&o.getBoundingClientRect().top<0)o.scrollIntoView({block:'start'})});
act('rb.tbzu',b=>{const d=okD(b.dataset.d);b.closest('dialog')?.close();if(d){tbTag(d);P.go('tagebuch')}});
/* How many weeks the calendar shows at this width without sideways scrolling */
function heatWochen(teil){const br=Math.min(1280,innerWidth-(innerWidth>760?32:0))-2*Math.max(16,innerWidth*.03),platz=(innerWidth>920?(br-16*(teil-1))/teil:br)-(teil>1?36:2);return clamp(Math.floor((platz+3)/(innerWidth>760?17:25)),10,53)}

/* From the first entry, at least twelve weeks, at most one year */
const kalAb=erst=>{const H=today(),a=addD(montag(H),-7*11),b=addD(H,-364),m=montag(erst);return m>a?a:m<b?b:m};

/* ==================== Mood and energy ==================== */
const stKnoepfe=d=>{const r=rec('j/'+d);return h`${['s','e'].map(k=>h`<div class="rb-sk" role="group" aria-label="${SW[k][0]}, ${fD(d)}"><span>${SW[k][0]}</span>${SW[k][1].map((t,i)=>h`<button type="button" class="rb-5" data-act="rb.st" data-d="${d}" data-was="${k}" data-w="${i+1}" aria-pressed="${stWert(r,k)===i+1}"${P.dis()}><b>${i+1}</b><small>${t}</small></button>`)}</div>`)}`};
act('rb.st',b=>{const d=okD(b.dataset.d),k=b.dataset.was,v=+b.dataset.w;if(!d||d>today()||!Object.hasOwn(SW,k)||!(v>=1&&v<=5))return;const weg=stWert(rec('j/'+d),k)===v;put('j/'+d,{[k]:weg?null:v},weg?`${SW[k][0]} deleted`:`${SW[k][0]} ${v} of 5 saved`)});
const ST0={g:false};
act('rb.stt',b=>{ST0.g=b.dataset.w==='g';later()});
const stTage=()=>memo('rb-st',()=>tage().filter(r=>stWert(r,'s')||stWert(r,'e')).reverse());
ansicht({id:'stimmung',fn:'stimmung',gr:R,name:'Mood',html(){
 const H=today(),d=ST0.g?addD(H,-1):H,l=stTage(),n=l.length,mit=new Map(l.map(r=>[r.id,r]));
 const kopf=h`<div class="kopf rb-ko"><h2>Mood and energy</h2>${P.seg('rb.stt',{h:'Today',g:'Yesterday'},ST0.g?'g':'h','Day')}<p class="mut">One tap each is enough. Tap the same value again to delete it.</p></div><div class="rb-sb">${stKnoepfe(d)}</div>`;
 if(n<7)return h`${kopf}<p class="mt">${n?`${pl(n,'day','days')} entered. `:''}After seven days you will see the history here. After three of the same weekday you will also see how your weekdays differ.</p>`;
 const von=l[0].id>addD(H,-90)?l[0].id:addD(H,-90),tg=[];for(let t=von;t<=H;t=addD(t,1))tg.push(t);
 const gl=k=>tg.map((t,i)=>{const w=tg.slice(Math.max(0,i-6),i+1).map(z=>stWert(mit.get(z),k)).filter(Boolean);return w.length>=3?Math.round(schnitt(w)*10)/10:null});
 const wt=k=>WTL.map((t,i)=>{const w=l.filter(r=>wtag(r.id)===i).map(r=>stWert(r,k)).filter(Boolean);return{t,n:w.length,v:w.length>=3?schnitt(w):null}}),ws=wt('s'),we=wt('e'),gut=ws.filter(z=>z.v&&z.n>=4).sort((a,b)=>b.v-a.v);
 const linie=(k,f)=>{const v=gl(k);return v.some(z=>z!==null)?h`<section><h3 class="mb">${SW[k][0]}</h3>${P.chart.line({id:'rb-st'+k,x:tg.map(fDk),series:[{name:SW[k][0]+', 7-day average',color:f,v}],min:1,max:5,h:170,label:`${SW[k][0]}, moving average of seven days, from 1 to 5`})}</section>`:''};
 return h`${kopf}<div class="rb-zw mt">${linie('s','var(--act)')}${linie('e','var(--act)')}</div><p class="mut">Each point is an average of seven days, so that a single day does not mislead you. Days without a value do not count.</p>
 <h3 class="mt mb">By weekday</h3>${gut.length>1&&gut[0].v-gut[gut.length-1].v>=.5?h`<p class="mb">Your mood is highest on ${gut[0].t}s (${fN(gut[0].v)}) and lowest on ${gut[gut.length-1].t}s (${fN(gut[gut.length-1].v)}).</p>`:''}
 <div class="rb-wt"><span></span><b>Mood</b><b>Energy</b>${WTL.map((t,i)=>h`<span>${t}</span>${[ws[i],we[i]].map(z=>z.v?h`<span class="rb-wm" data-tip="${t}: ${fN(z.v)} on average from ${pl(z.n,'day','days')}">${P.chart.meter((z.v-1)/4*100,{name:t})}<i>${fN(z.v)}</i></span>`:h`<span class="mut">too few days</span>`)}`)}</div>
 <h3 class="mt mb">All days</h3><div class="rb-ka">${P.chart.heat({von:kalAb(l[0].id),bis:H,act:'rb.std',val:t=>{const r=mit.get(t),v=stWert(r,'s')||stWert(r,'e');return v?{v:v/5,tip:`${fDw(t)} ${t.slice(0,4)}\n${stText(r)}`}:{v:0,tip:`${fDw(t)} ${t.slice(0,4)}: no value`}}})}</div><p class="mut rb-fu">Brighter means a better mood. Tap a day to add or change it.</p>`},
 after(el,neu){if(neu)P.chart.ende(el)}});
act('rb.std',b=>{const d=okD(b.dataset.d);if(d)sheet({title:`${WTL[wtag(d)]}, ${fD(d)}`,html:()=>h`${stKnoepfe(d)}${tagT(d)?h`<p class="rb-tx mt">${tagT(d)}</p>`:''}`})});
const stKarte=()=>{const d=today();return h`<section class="tafel rb-v rb-sm"><h3 class="mb">How are you?</h3>${stKnoepfe(d)}</section>`};
KARTEN.push({id:'stimmung',fn:'stimmung',name:'Mood and energy',html(){
 const H=today(),l=stTage(),z=k=>{const a=l.filter(r=>r.id>addD(H,-30)).map(r=>stWert(r,k)).filter(Boolean),b=l.filter(r=>r.id<=addD(H,-30)&&r.id>addD(H,-60)).map(r=>stWert(r,k)).filter(Boolean);return{n:a.length,v:schnitt(a),b:b.length>=5?schnitt(b):null}},s=z('s'),e=z('e');
 return h`<h3>Mood and energy</h3>${s.n>=5||e.n>=5?h`<div class="kzn">${[['s',s],['e',e]].map(([k,a])=>a.n>=5?P.stat({name:SW[k][0],wert:fN(a.v),zusatz:a.b?`30 days before: ${fN(a.b)}`:`from ${a.n} days`,tip:`Average of the last 30 days from ${a.n} values, from 1 to 5`}):'')}</div>`:h`<p class="mut">After five days your average appears here. ${s.n||e.n?`So far ${pl(Math.max(s.n,e.n),'day','days')} in the last 30.`:''}</p>`}<button type="button" class="b klein${s.n>=5||e.n>=5?'':' mt'}" data-v="stimmung">${l.length?'Open history':'Add entry'}</button>`}});

/* ==================== Correlations ==================== */
/* Rank correlation after Spearman, equal values get the mean rank */
const raenge=l=>{const i=l.map((v,k)=>k).sort((a,b)=>l[a]-l[b]),r=Array(l.length);for(let a=0;a<i.length;){let b=a;while(b+1<i.length&&l[i[b+1]]===l[i[a]])b++;for(let k=a;k<=b;k++)r[i[k]]=(a+b)/2+1;a=b+1}return r};
const korr=(x,y)=>{const n=x.length;if(n<3)return null;const a=raenge(x),b=raenge(y),m=(n+1)/2;let xy=0,xx=0,yy=0;for(let i=0;i<n;i++){const p=a[i]-m,q=b[i]-m;xy+=p*q;xx+=p*p;yy+=q*q}return xx&&yy?xy/Math.sqrt(xx*yy):null};
/* How often would a value this large come up by chance? Approximated with Fisher’s z, for ranks after Fieller. */
const zufall=(r,n)=>{if(n<5)return 1;const z=Math.abs(Math.atanh(clamp(r,-.999999,.999999)))*Math.sqrt((n-3)/1.06),t=1/(1+.2316419*z),f=.3989422804*Math.exp(-z*z/2)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return Math.min(1,2*f)};
const MIN_T=21;
/* Daily values per measure: map from day to number. Days on which a measure was not tracked yet are missing. */
const groessen=()=>memo('rb-gr',()=>{const H=today(),bis=addD(H,-1),von=addD(H,-(+opt('muster.tage').slice(1))),r=[],dazu=(id,t,art,m,ja,un)=>{if(m.size)r.push({id,t,art,m,ja,un})};
 for(const k of ['s','e'])dazu(k,SW[k][0],'skala',new Map(stTage().filter(x=>x.id>=von&&x.id<=bis&&stWert(x,k)).map(x=>[x.id,stWert(x,k)])));
 const ab=fertige().mit[0]?.d;if(ab){const m=new Map(),l=amTag();for(let t=ab>von?ab:von;t<=bis;t=addD(t,1))m.set(t,l.get(t)?.length||0);dazu('n','Completed steps','anzahl',m)}
 const z=zeit();if(z){const m=new Map();for(let t=z.erst>von?z.erst:von;t<=bis;t=addD(t,1))m.set(t,(z.tag.get(t)?.alle||0)/60);dazu('z','Tracked hours','anzahl',m)}
 for(const per of ['d','w','m'])for(const m of P.s.messListe(per,H)||[])if(!m.auto){const w=new Map();let an=false;for(const v of P.s.messTage(m.id,von,bis)||[]){if(v.v>0)an=true;if(an&&v.v!=null)w.set(v.d,v.v)}const q=rec('m/'+m.id)||{};dazu('m-'+m.id,m.t,'mess',w,q.ty==='ja'||[...w.values()].every(v=>v===0||v===1),q.ty==='min'?'min':String(q.un||'').slice(0,20))}
 return r});
/* a acts on b: on the same day (0) or on the day after (1) */
const paar=(a,b,lag)=>{const x=[],y=[];for(const[d,v]of a.m){const w=b.m.get(lag?addD(d,lag):d);if(w!==undefined){x.push(v);y.push(w)}}const r=korr(x,y);let g=null;
 if(r!==null){const ja=x.some(v=>v===0)&&x.filter(v=>v===0).length>=5&&x.filter(v=>v>0).length>=5,s=[...x].sort((p,q)=>p-q),lo=s[Math.floor((s.length-1)/3)],hi=s[Math.ceil((s.length-1)*2/3)],o=y.filter((_,i)=>ja?x[i]>0:x[i]>=hi),u=y.filter((_,i)=>ja?x[i]===0:x[i]<=lo);if(o.length>=5&&u.length>=5&&(ja||hi>lo))g={ja,o:schnitt(o),u:schnitt(u),no:o.length,nu:u.length}}
 return{a,b,lag,n:x.length,r,g}};
const staerkeW=r=>{const a=Math.abs(r);return a<.3?'no clear':a<.5?'weak':a<.7?'moderate':'strong'};
/* All comparisons for one measure. With many comparisons there is always a chance hit, hence the limit after Benjamini and Hochberg at 10%. */
const vergleiche=ziel=>memo('rb-vg'+ziel.id,()=>{const l=[];for(const a of groessen())if(a.id!==ziel.id)for(const lag of [0,1])l.push(paar(a,ziel,lag));const g=l.filter(z=>z.n>=MIN_T&&z.r!==null).map(z=>({...z,p:zufall(z.r,z.n)})).sort((x,y)=>x.p-y.p);let k=-1;g.forEach((z,i)=>{if(z.p<=.1*(i+1)/g.length)k=i});g.forEach((z,i)=>z.sicher=i<=k);
 return{klar:g.filter(z=>Math.abs(z.r)>=.3).sort((x,y)=>Math.abs(y.r)-Math.abs(x.r)),kein:g.filter(z=>Math.abs(z.r)<.3),starr:l.filter(z=>z.n>=MIN_T&&z.r===null),wenig:l.filter(z=>z.n<MIN_T&&!z.lag)}});
const rT=r=>fN(r,2).replace('-','−');
const wertT=(g,v)=>g.art==='skala'?fN(v)+' of 5':g.id==='z'?fN(v)+' h':g.un==='min'?fMin(Math.round(v)):fN(v,2)+(g.un?' '+g.un:'');
/* The difference in numbers: with and without, or top and bottom third */
const gruppeT=(b,q)=>{const[o,u]=q.g.ja?[`with “${q.a.t}” (${pl(q.g.no,'day','days')})`,`without (${pl(q.g.nu,'day','days')})`]:[`in the top third of “${q.a.t}”`,'in the bottom third'];return b.ja?`Done on ${fP(q.g.o*100)} of days ${o}, on ${fP(q.g.u*100)} ${u}`:`${b.t} on average: ${wertT(b,q.g.o)} ${o}, ${wertT(b,q.g.u)} ${u}`};
const satzM=z=>{const mehr=z.r>0,wo=(z.lag?'After days':'On days')+' with '+(z.a.id==='n'?'more completed steps':z.a.id==='z'?'more tracked hours':z.a.id==='s'?'a better mood':z.a.id==='e'?'more energy':z.a.ja?`“${z.a.t}”`:`more “${z.a.t}”`);
 if(z.b.ja)return`${wo}, “${z.b.t}” works out ${mehr?'more often':'less often'}.`;
 const was=z.b.id==='s'?'your mood':z.b.id==='e'?'your energy':z.b.id==='n'?'the number of completed steps':z.b.id==='z'?'the tracked time':`“${z.b.t}”`;
 return`${wo}, ${was} tends to be ${z.b.id==='s'?(mehr?'better':'worse'):(mehr?'higher':'lower')}.`};
ansicht({id:'muster',fn:'muster',gr:R,name:'Correlations',html(){
 const l=groessen(),z=l.find(g=>g.id===S.rbMz)||l[0],kopf=h`<div class="kopf rb-ko"><h2>Correlations</h2>${l.length>1?h`<label class="row"><span>What do you want to understand?</span><select class="f rb-se" data-chg="rb.mz">${l.map(g=>h`<option value="${g.id}"${g===z?h` selected`:''}>${g.t}</option>`)}</select></label>`:''}<p class="mut">This compares ${{t90:'the last 90',t180:'the last 180',t365:'the last 365'}[opt('muster.tage')]} days, without today. A shared pattern does not prove a cause: something else may be behind it, or it may be the other way around.</p></div>`;
 if(l.length<2)return h`${kopf}<p class="mb">To compare, you need at least two measures over ${MIN_T} days, for example mood and a metric.</p><div class="row">${on('stimmung')?h`<button type="button" class="b pri" data-v="stimmung">Add your mood</button>`:h`<button type="button" class="b pri" data-act="rb.stan"${P.dis()}>Turn on “Mood and energy”</button>`}${P.VIEW.messziele?h`<button type="button" class="b" data-v="messziele">Open metrics</button>`:''}</div>`;
 const v=vergleiche(z),zeile=q=>h`<div class="rb-mu"><p><b>${satzM(q)}</b></p><div class="rb-mr"><span class="rb-r" role="img" aria-label="r equals ${rT(q.r)}"><i style="left:${Math.round(q.r<0?50+q.r*50:50)}%;width:${Math.round(Math.abs(q.r)*50)}%"></i></span><span>${staerkeW(q.r)} correlation, r = ${rT(q.r)} from ${q.n} days${q.sicher?'':', could be chance'}</span></div>${q.g?h`<p class="mut">${gruppeT(z,q)}</p>`:''}</div>`;
 const spalte=lag=>{const k=v.klar.filter(q=>q.lag===lag);return h`<section><h3>${lag?'On the day after':'On the same day'}</h3>${k.length?k.map(zeile):h`<p class="mut mt">No clear correlation.</p>`}</section>`};
 return h`${kopf}${v.klar.length||v.kein.length?h`<div class="rb-zw">${spalte(0)}${spalte(1)}</div>`:''}
 ${v.kein.length?h`<details class="mt" data-auf="rb-mk"${P.auf('rb-mk')}><summary>Without a clear correlation (${v.kein.length})</summary><div class="scroll"><table class="tb"><thead><tr><th>Compared with “${z.t}”</th><th>When</th><th>r</th><th>Days</th></tr></thead><tbody>${v.kein.map(q=>h`<tr><th>${q.a.t}</th><td>${q.lag?'day after':'same day'}</td><td>${rT(q.r)}</td><td>${q.n}</td></tr>`)}</tbody></table></div></details>`:''}
 ${v.wenig.length?h`<h3 class="mt">Not enough days yet</h3><p class="mut">The comparison starts at ${MIN_T} shared days.</p>${v.wenig.map(q=>h`<p class="rb-wz">${q.a.t}: ${pl(MIN_T-q.n,'more day','more days')}</p>`)}`:''}
 ${v.starr.length?h`<p class="mut mt">These do not vary, so they cannot be compared: ${[...new Set(v.starr.map(q=>q.a.t))].join(', ')}.</p>`:''}
 <details class="mt" data-auf="rb-mw"${P.auf('rb-mw')}><summary>How this is calculated</summary><p class="mut rb-er2">r is Spearman’s rank correlation. It compares the order of the days and lies between −1 and 1. Here a value below 0.3 counts as no clear correlation, from 0.3 as weak, from 0.5 as moderate and from 0.7 as strong. “Could be chance” appears where, with this many comparisons, the value easily comes up without a real correlation. About one in ten of the other hits can be chance too, and rather more for measures with long ups and downs. For metrics, hours and completed steps, a day without an entry counts as 0. For mood and energy it is left out.</p></details>`}});
chg('rb.mz',e=>{S.rbMz=e.value;keep();later()});act('rb.stan',()=>{P.schalte?.(['stimmung'],true);P.go('stimmung')});

/* ==================== Confidence ==================== */
const zvV=x=>x.zv===undefined||x.zv===''?null:+x.zv;
const zvReihe=id=>{const r=rec('z/'+id)||{};return Object.keys(r).filter(okD).sort().map(d=>({d,v:clamp(Math.round(+r[d]),0,10)})).filter(z=>isFinite(z.v))};
/* Traffic light: up to 3 at risk, 4 to 6 unsure, from 7 on track. Falling: two points below the value before or down three times in a row. */
const AMP=[['at risk','r'],['unsure','m'],['on track','g']],ampelI=v=>v<=3?0:v<=6?1:2;
const zvStand=x=>memo('rb-zv'+x.id,()=>{const l=zvReihe(x.id),v=zvV(x)??l[l.length-1]?.v??null,vor=l.length>1?l[l.length-2]:null,k=l.slice(-4),dreimal=k.length===4&&k[1].v<k[0].v&&k[2].v<k[1].v&&k[3].v<k[2].v;return{v,l,vor,letzt:l[l.length-1]?.d||'',faellt:!!vor&&(v-vor.v<=-2||dreimal),von:dreimal?k[0]:vor}});
const zvZiele=()=>memo('rb-zz',()=>kids('').filter(x=>!P.done(x)&&!P.parked(x)));
const zvDran=()=>memo('rb-zd',()=>{const ab=addD(today(),-opt('zuversicht.tage'));return zvZiele().filter(x=>{const s=zvStand(x);return s.v===null||s.letzt<=ab}).sort((a,b)=>vgl(zvStand(a).letzt,zvStand(b).letzt)||a.ord-b.ord)});
const lampe=v=>v===null?'':h`<span class="rb-am a${ampelI(v)}"><i></i><i></i><i></i><span>${AMP[ampelI(v)][0]}</span></span>`;
const zvStreifen=(x,ohne)=>{const v=zvStand(x).v;return h`<div class="rb-11" role="group" aria-label="Confidence for ${x.t}, 0 not at all to 10 completely sure">${[...Array(11)].map((_,i)=>h`<button type="button" data-act="rb.zv" data-id="${x.id}" data-w="${i}" aria-pressed="${v===i}"${P.dis()}>${i}</button>`)}</div>${ohne?'':h`<p class="rb-sk0"><span>0 not at all</span><span>10 completely sure</span></p>`}`};
act('rb.zv',b=>{const x=it(b.dataset.id),v=+b.dataset.w;if(!x||!(v>=0&&v<=10))return;save([[x.id,{...x,zv:String(v)}],['z/'+x.id,{...(rec('z/'+x.id)||{}),[today()]:v}]],`Confidence ${v} of 10 saved`)});
/* If the value is changed in the table, in the entry or from Excel, it goes into the history too */
P.hook('ops','zuversicht',ops=>{const da=new Set(ops.map(([k])=>k));return ops.filter(([k,n])=>n&&!k.includes('/')&&n.zv!==undefined&&n.zv!==''&&String(n.zv)!==String(it(k)?.zv??'')&&!da.has('z/'+k)).map(([k,n])=>['z/'+k,{...(rec('z/'+k)||{}),[today()]:clamp(+n.zv||0,0,10)}])});
const wann=d=>{const n=diffD(d,today());return n===0?'today':n===1?'yesterday':n<14?`${n} days ago`:n<70?`${Math.round(n/7)} weeks ago`:`on ${fD(d)}`};
const fallText=s=>`from ${s.von.v} to ${s.v} since ${fD(s.von.d)}`;
/* History with a fixed scale from 0 to 10, so that one point less does not look like a crash */
const zvLinie=l=>{const n=l.length,q=v=>Math.round(v*10)/10;return n<2?'':h`<svg class="spark rb-zs" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="History: ${l.map(z=>z.v).join(', ')}" data-tip="${l.map(z=>fD(z.d)+': '+z.v).join('\n')}"><path d="M0 100H100M0 0H100" class="dl g0"/><path d="M${l.map((z,i)=>q(i/(n-1)*100)+' '+q(100-z.v*10)).join('L')}" class="dl g1"/></svg>`};
const zvOffen=new Set();act('rb.zvo',b=>{const i=b.dataset.id;zvOffen.has(i)?zvOffen.delete(i):zvOffen.add(i);later()});
const zvZeile=x=>{const s=zvStand(x),dr=zvDran().includes(x),of=zvOffen.has(x.id);return h`<div class="rb-zi${dr?' rb-zd':''}" style="${P.col(x)}"><div class="rb-zk"><span class="pt"></span><span class="rt">${P.tit(x,'zuversicht')}<small>${s.v===null?'not rated yet':`${dr?`last ${s.v}, `:''}${s.letzt?wann(s.letzt):'no date'}${s.vor&&!dr?`, before that ${s.vor.v}`:''}`}${s.faellt?h`, <span class="late">down ${fallText(s)}</span>`:''}</small></span>${dr?'':h`${zvLinie(s.l.slice(-12))}<b class="rb-zw1">${s.v}</b>${lampe(s.v)}<button type="button" class="b klein" data-act="rb.zvo" data-id="${x.id}" aria-expanded="${of}" aria-label="Rate again: ${x.t}">Rate</button>`}</div>${dr||of?zvStreifen(x,true):''}</div>`};
ansicht({id:'zuversicht',fn:'zuversicht',gr:R,name:'Confidence',html(){
 const l=zvZiele(),d=zvDran();if(!l.length)return keinZiel('There is no open goal to rate right now.');
 const s=l.filter(x=>!d.includes(x)).sort((a,b)=>zvStand(b).faellt-zvStand(a).faellt||zvStand(a).v-zvStand(b).v||a.ord-b.ord),z=l.filter(x=>zvStand(x).v!==null),n=i=>z.filter(x=>ampelI(zvStand(x).v)===i).length;
 return h`<div class="kopf rb-ko"><h2>Confidence</h2><p class="mut">How sure are you that the goal will work out in its period? One tap per goal once a week: 0 means not at all, 10 completely sure. Up to 3 a goal counts as at risk, up to 6 as unsure, from 7 it is on track.</p></div>
 ${z.length?h`<div class="kzn">${AMP.map(([t],i)=>P.stat({name:t[0].toUpperCase()+t.slice(1),wert:n(i)}))}${P.stat({name:'Falling',wert:z.filter(x=>zvStand(x).faellt).length,tip:'At least two points below the value before or down three times in a row'})}</div>`:''}
 ${d.length?h`<h3>Rate now (${d.length})</h3>${d.map(zvZeile)}`:''}${s.length?h`<h3 class="mt">${d.length?'Already rated':'All goals'}</h3>${s.map(zvZeile)}`:''}`}});
const zvKarte=()=>{const d=zvDran();if(!d.length)return'';const x=d[0],s=zvStand(x);return h`<section class="tafel rb-v rb-sm" style="${P.col(x)}"><h3>How sure are you that this will work out?</h3><p class="mb">${P.tit(x,'knapp')}${s.v===null?'':h` <span class="mut">last ${s.v}, ${s.letzt?wann(s.letzt):'no date'}</span>`}</p>${zvStreifen(x)}${d.length>1?h`<p class="mut">After this, ${pl(d.length-1,'goal','goals')} to go. <button type="button" class="lnk rb-me" data-v="zuversicht">All at once</button></p>`:''}</section>`};
KARTEN.push({id:'zuversicht',fn:'zuversicht',name:'Confidence',html(){const l=zvZiele().filter(x=>zvStand(x).v!==null).sort((a,b)=>zvStand(b).faellt-zvStand(a).faellt||zvStand(a).v-zvStand(b).v);
 return h`<h3>Confidence</h3>${l.length?h`${l.slice(0,5).map(x=>{const s=zvStand(x);return h`<div class="r" style="${P.col(x)}"><span class="pt"></span><span class="rt">${P.tit(x,'knapp')}${s.faellt?h`<small class="late">down ${fallText(s)}</small>`:''}</span><b class="rb-zw1">${s.v}</b>${lampe(s.v)}</div>`})}`:h`<p class="mut">No goal rated yet.</p>`}<button type="button" class="b klein mt" data-v="zuversicht">${zvDran().length?`Rate ${pl(zvDran().length,'goal','goals')}`:'All goals'}</button>`}});
P.column({fn:'zuversicht',id:'rb-zv',name:'Confidence',sort:x=>x.p?-1:zvV(x)??-.5,html:x=>x.p?'':h`<select class="f" data-f="zv" data-id="${x.id}" data-k="zv|${x.id}" aria-label="Confidence"${P.dis()}><option value=""></option>${Object.keys(ZEHN).map(k=>h`<option value="${k}"${x.zv===k?h` selected`:''}>${k}</option>`)}</select>`});
P.hint({fn:'zuversicht',id:'rb-zv',run:()=>zvZiele().filter(x=>zvStand(x).faellt).map(x=>{const s=zvStand(x);return{id:x.id+'-'+s.letzt,art:'Confidence',titel:`Confidence in “${x.t}” is falling`,text:`The value went down ${fallText(s)}. Check whether the period still fits or a step is missing.`,gewinn:clamp(30+(s.von.v-s.v)*8,0,80),label:'Goal opened',go:()=>P.openEd(x.id)}})});

/* ==================== Areas of life ==================== */
const blL=()=>memo('rb-bl',()=>recs('z/bereiche/').filter(r=>okD(r.id)).sort((a,b)=>vgl(a.id,b.id)));
const blWert=(r,b)=>{const v=r?.[b];return typeof v==='number'&&v>=0&&v<=10?v:null};
/* Last value and the one before per area, because not every area is rated each time */
const blStand=b=>{const l=blL().map(r=>({d:r.id,v:blWert(r,b)})).filter(z=>z.v!==null);return{l,v:l[l.length-1]?.v??null,d:l[l.length-1]?.d||'',vor:l.length>1?l[l.length-2]:null}};
act('rb.bl',b=>{const k=b.dataset.b,v=+b.dataset.w;if(Object.hasOwn(AREA,k)&&v>=0&&v<=10)put('z/bereiche/'+today(),{[k]:v},`${AREA[k]}: ${v} of 10 saved`)});
const blDaten=()=>memo('rb-bd',()=>{const H=today(),a=addD(H,-29),e=addD(H,29),st=P.open().filter(x=>x.e&&x.e<=e);return BE.map(b=>{const l=st.filter(x=>area(x)===b);return{b,...blStand(b),war:stunden(a,H,b),wird:sum(l,restH),n:l.length,ohne:ohneH(l)}})});
ansicht({id:'balance',fn:'balance',gr:R,name:'Areas of life',html(){
 const d=blDaten(),H=today(),da=d.some(z=>z.v!==null),mw=Math.max(1,...d.map(z=>z.war),...d.map(z=>z.wird)),ges=sum(d,z=>z.war),heute=d.every(z=>z.d===H);
 const wenig=d.filter(z=>z.v!==null&&z.v<=5&&z.war+z.wird<=.5*sum(d,q=>q.war+q.wird)/BE.length),auf=d.filter(z=>z.vor&&z.v-z.vor.v>=2),ab=d.filter(z=>z.vor&&z.v-z.vor.v<=-2),vord=d.filter(z=>z.vor).map(z=>z.vor.d);
 return h`<div class="kopf rb-ko"><h2>Areas of life</h2><p class="mut">How satisfied are you right now, from 0 to 10? Once a month is enough. Next to it you see how much time the area got and how much it will get.</p></div>
 ${da?h`<div class="rb-bt" role="table" aria-label="Satisfaction and hours per area"><div role="row"><span role="columnheader">Area</span><span role="columnheader">Satisfaction</span><span role="columnheader">Last 30 days, ${zeit()?'tracked':'estimated'}</span><span role="columnheader">Next 30 days, planned</span></div>
 ${d.map(z=>h`<div role="row" style="${P.col(z.b)};--k:${P.chart.color(z.b)}"><span role="rowheader" class="rb-bn1">${AREA[z.b]}</span><span role="cell" data-l="Satisfaction">${z.v===null?h`<i class="mut">no value yet</i>`:h`${P.chart.meter(z.v*10,{color:P.chart.color(z.b),pace:z.vor?z.vor.v*10:null,name:AREA[z.b]})}<em><b>${z.v}</b>${z.vor?h`${z.v===z.vor.v?'':' '+vz(z.v-z.vor.v)}<span class="rb-nd"> ${z.v===z.vor.v?'as on':'since'} ${fDk(z.vor.d)}</span>`:''}</em>`}</span>
 <span role="cell" data-l="Last 30 days"><s><i style="width:${Math.round(z.war/mw*100)}%"></i></s><em><b>${fN(z.war)} h</b></em></span><span role="cell" data-l="Next 30 days"><s><i style="width:${Math.round(z.wird/mw*100)}%"></i></s><em><b>${fN(z.wird)} h</b>${z.ohne?h` <small>${z.ohne} not estimated</small>`:''}</em></span></div>`)}</div>
 <p class="mut rb-fu">${vord.length?`The line in the satisfaction bar shows the value before${new Set(vord).size===1?` from ${fD(vord[0])}`:''}. `:''}Planned hours are those of the steps due in the next 30 days or already overdue${zeit()?', minus the time already tracked':''}.</p>
 ${wenig.map(z=>h`<p class="mt"><b>${AREA[z.b]}</b>: satisfaction ${z.v} of 10, ${ges?`${fN(z.war)} of ${pl(ges,'hour','hours')} in the last 30 days`:'no hours in the last 30 days'}, ${z.wird?`${pl(z.wird,'hour','hours')} planned`:'nothing planned'}. <button type="button" class="lnk rb-me" data-act="rb.blz" data-b="${z.b}">Goals in this area</button></p>`)}
 ${auf.length||ab.length?h`<p class="mt">${[...auf.map(z=>`${AREA[z.b]} rose from ${z.vor.v} to ${z.v}`),...ab.map(z=>`${AREA[z.b]} fell from ${z.vor.v} to ${z.v}`)].join(', ')}.</p>`:''}`:h`<p class="mb">Enter a number for each area and you will see it next to your hours. Next time you will also see what has changed.</p>`}
 <details class="mt" data-auf="rb-ble"${P.auf('rb-ble',!da||heute)}><summary>${da?`Enter new values, as of ${fD(H)}`:`Enter values, as of ${fD(H)}`}</summary>${d.map(z=>h`<div class="rb-bw1" style="${P.col(z.b)}"><h3>${AREA[z.b]}</h3><div class="rb-11" role="group" aria-label="Satisfaction ${AREA[z.b]}">${[...Array(11)].map((_,i)=>h`<button type="button" data-act="rb.bl" data-b="${z.b}" data-w="${i}" aria-pressed="${z.d===H&&z.v===i}"${P.dis()}>${i}</button>`)}</div></div>`)}<p class="rb-sk0"><span>0 not satisfied at all</span><span>10 very satisfied</span></p></details>
 ${blL().length>2?h`<details class="mt" data-auf="rb-blv"${P.auf('rb-blv')}><summary>All values</summary><div class="scroll"><table class="tb"><thead><tr><th>Day</th>${BE.map(b=>h`<th>${AREA[b]}</th>`)}</tr></thead><tbody>${[...blL()].reverse().slice(0,60).map(r=>h`<tr><th>${fD(r.id)}</th>${BE.map(b=>h`<td>${blWert(r,b)??''}</td>`)}</tr>`)}</tbody></table></div></details>`:''}`}});
act('rb.blz',b=>{const k=b.dataset.b;if(Object.hasOwn(AREA,k))sheet({title:AREA[k],html:()=>{const l=kids('').filter(x=>area(x)===k);return l.length?h`${l.map(x=>P.row(x,{where:'balance'}))}`:h`<p>There is no goal in this area yet.</p>`}})});
KARTEN.push({id:'balance',fn:'balance',name:'Areas of life',html(){const d=blDaten(),da=d.filter(z=>z.v!==null),alt=da.length?da.reduce((a,z)=>z.d>a?z.d:a,''):'';
 return h`<h3>Areas of life</h3>${da.length?h`<div class="rb-mz">${da.map(z=>h`<span>${AREA[z.b]}</span>${P.chart.meter(z.v*10,{color:P.chart.color(z.b),pace:z.vor?z.vor.v*10:null,name:AREA[z.b]})}<b>${z.v}${z.vor&&z.v!==z.vor.v?` (${vz(z.v-z.vor.v)})`:''}</b>`)}</div><p class="mut rb-fu">Satisfaction from 0 to 10, last entered ${wann(alt)}.</p>`:h`<p class="mut">Nothing entered yet.</p>`}<button type="button" class="b klein mt" data-v="balance">${!da.length||diffD(alt,today())>=30?'Enter values':'Compare with hours'}</button>`}});

/* ==================== Letter to yourself ==================== */
const briefe=()=>memo('rb-br',()=>recs('j/brief-').filter(r=>r.t&&okD(r.auf)).sort((a,b)=>vgl(a.auf,b.auf)||vgl(a.am||'',b.am||'')));
const bfDa=()=>briefe().filter(r=>!r.ge&&r.auf<=today());
const bfE=()=>S.rbBr&&typeof S.rbBr==='object'?S.rbBr:{};
const inZeit=()=>{const H=today();return[['In 3 months',addM(H,3)],['In 6 months',addM(H,6)],['In one year',addM(H,12)],(d=>['End of '+d.slice(0,4),d])(P.spanne()[1])].filter(([,d])=>d>H)};
let bf=null;
const bfHtml=()=>{const e=bfE();return h`<form data-sub="rb.bfs" data-inp="rb.bfe" class="gitter"><label class="fe wide"><span>Occasion <i>optional</i></span><input class="f" name="ti" maxlength="120" value="${e.ti||''}" placeholder="For example: after the exam"></label><label class="fe wide"><span>Your letter</span><textarea class="f rb-ta" name="t" maxlength="20000" placeholder="What should your future self know? What do you want to ask?">${e.t||''}</textarea></label>
 <label class="fe"><span>Opens on</span><input class="f" type="date" name="auf" value="${okD(e.auf)||addM(today(),12)}" min="${addD(today(),1)}"></label><div class="wide row">${inZeit().map(([t,d])=>h`<button type="button" class="b klein" data-act="rb.bfd" data-d="${d}">${t}</button>`)}</div>
 <p class="wide mut">Until then the planner does not show the text. It is not encrypted: in your backup and on GitHub it can be read like everything else.</p><p class="wide bad" role="alert" data-fehler></p><div class="wide row"><button class="b pri" type="submit"${P.dis()}>Seal letter</button><button class="b" type="button" data-act="blatt.zu">Continue later</button></div></form>`};
const briefNeu=()=>einFenster(()=>bf,z=>bf=z,{},{title:'Letter to yourself',html:bfHtml(),onClose:later});act('rb.bfneu',briefNeu);
inp('rb.bfe',f=>{S.rbBr={ti:f.elements.ti.value,t:f.elements.t.value,auf:f.elements.auf.value};keep()});
act('rb.bfd',b=>{const f=b.closest('form'),d=okD(b.dataset.d);if(f&&d){f.elements.auf.value=d;S.rbBr={ti:f.elements.ti.value,t:f.elements.t.value,auf:d};keep()}});
sub('rb.bfs',f=>{const t=f.elements.t.value.trim(),auf=okD(f.elements.auf.value),sag=m=>{$('[data-fehler]',f).textContent=m};if(!t)return sag('The letter is still empty.');if(!auf||auf<=today())return sag('Choose a day in the future.');
 delete S.rbBr;keep();put('j/'+P.uid('brief'),{am:today(),auf,ti:f.elements.ti.value.trim(),t},`Letter sealed until ${fD(auf)}`);bf?.b.close()});
const bfRec=b=>{const k=b.dataset.w;return/^j\/brief-/.test(k||'')?rec(k):null};
const bfZeig=k=>{const r=rec(k);if(r)sheet({title:r.ti||'Letter to yourself',html:h`<p class="mut mb">Written on ${fD(r.am)}, opened on ${fD(r.ge||today())}</p><p class="rb-tx rb-bf">${r.t}</p>`,onClose:later})};
act('rb.bfauf',async b=>{const r=bfRec(b),k=b.dataset.w;if(!r)return;if(!r.ge&&r.auf>today()&&!await P.ask({title:'Open it early?',text:`You wanted to read this letter on ${fD(r.auf)}.`,ok:'Open anyway'}))return;if(!r.ge)put(k,{ge:today()},'Letter opened',{quiet:true});bfZeig(k)});
act('rb.bfweg',async b=>{const r=bfRec(b);if(r&&await P.ask({title:'Delete this letter?',text:r.ge||r.auf<=today()?'The letter will be gone. “Undo” brings it back.':`It was meant for ${fD(r.auf)}. “Undo” brings it back.`,ok:'Delete',bad:true}))save([[b.dataset.w,null]],'Letter deleted')});
ansicht({id:'briefe',fn:'brief',gr:R,name:'Letters',html(){
 const l=briefe(),da=bfDa(),zu=l.filter(r=>!r.ge&&r.auf>today()),auf=l.filter(r=>r.ge).reverse(),e=bfE();
 const z=(r,kn,tx)=>h`<div class="r rb-bz1"><span class="rb-um${r.ge?' auf':''}"></span><span class="rt"><b>${r.ti||'Letter to yourself'}</b><small>${tx}</small></span>${kn}<button type="button" class="b klein" data-act="rb.bfweg" data-w="${r.key}" aria-label="Delete letter: ${r.ti||fD(r.auf)}"${P.dis()}>Delete</button></div>`;
 return h`<div class="kopf rb-ko"><h2>Letters to yourself</h2><button type="button" class="b pri" data-act="rb.bfneu"${P.dis()}>${e.t?'Continue draft':'Write letter'}</button><p class="mut">You write to yourself and decide when the letter opens. When the day comes, “Today” reminds you.</p></div>
 ${da.length?h`<h3>Arrived</h3>${da.map(r=>z(r,h`<button type="button" class="b klein pri" data-act="rb.bfauf" data-w="${r.key}">Open</button>`,`written on ${fD(r.am)}`))}`:''}
 ${zu.length?h`<h3 class="mt">Sealed</h3>${zu.map(r=>z(r,h`<button type="button" class="b klein" data-act="rb.bfauf" data-w="${r.key}">Open early</button>`,`opens on ${fD(r.auf)}, in ${pl(diffD(today(),r.auf),'day','days')}`))}`:''}
 ${auf.length?h`<h3 class="mt">Read</h3>${auf.map(r=>z(r,h`<button type="button" class="b klein" data-act="rb.bfauf" data-w="${r.key}">Read again</button>`,`from ${fD(r.am)}, opened on ${fD(r.ge)}`))}`:''}${l.length?'':h`<p>No letter yet. A good start: What do you expect from the next twelve months?</p>`}`}});
const bfKarte=()=>{const l=bfDa();return l.length?h`<section class="tafel rb-v"><h3>${l.length===1?'A letter from you has arrived':`${l.length} letters from you have arrived`}</h3>${l.map(r=>h`<div class="r"><span class="rb-um"></span><span class="rt">${r.ti||'Letter to yourself'}<small>written on ${fD(r.am)}</small></span><button type="button" class="b klein pri" data-act="rb.bfauf" data-w="${r.key}">Open</button></div>`)}</section>`:''};

/* ==================== Why, if-then, stake ==================== */
async function warumForm(x){const w=await P.form({title:'Why does this matter to you?',text:`“${x.t}”`,fields:[{id:'wy',name:'One or two sentences, just for you',type:'area',max:600,ph:'What will be different once you have done it?'}],values:{wy:x.wy}});if(w)patch(x.id,{wy:w.wy.trim()},w.wy.trim()?'Reason saved':'Reason deleted')}
act('rb.wy',b=>{const x=it(b.dataset.id);if(x)warumForm(root(x))});
const warumZeile=(x,leer)=>{const g=root(x);return g.wy?h`<p class="rb-wy">${g.wy} <button type="button" class="lnk rb-me" data-act="rb.wy" data-id="${g.id}"${P.dis()}>Edit</button></p>`:leer&&P.rw?h`<p class="rb-wy leer"><button type="button" class="lnk rb-me" data-act="rb.wy" data-id="${g.id}">Why does this matter to you?</button></p>`:''};
P.slot('ziel','warum',x=>warumZeile(x,true));P.slot('fokus','warum',x=>x?warumZeile(x,false):'');

const AUSL=['I get home','I have my first coffee','I open my laptop','it is Saturday at 10:00','I have finished dinner','I am on the train'];
const ohneP=s=>s.trim().replace(/[.,;\s]+$/,'');
/* The sentence is stored as a whole. For editing it is split again. */
const wnTeil=s=>{const t=String(s||'').trim(),m=/^(?:if|when|wenn) (.+?), (?:then|dann) (.*)$/is.exec(t);return m?[m[1],ohneP(m[2])]:['',ohneP(t)]};
/* A sentence from a German plan keeps its German frame as long as one half of it is unchanged */
const wnDe=(a,b,alt='')=>{const[c,d]=wnTeil(alt);return/^wenn /i.test(alt)&&(ohneP(a)===c||ohneP(b)===d)};
const wnSatz=(a,b,alt)=>wnDe(a,b,alt)?`Wenn ${ohneP(a)||'…'}, dann ${ohneP(b)||'…'}.`:`If ${ohneP(a)||'…'}, then ${ohneP(b)||'…'}.`;
const wnVor=(a,b,alt)=>ohneP(a)||ohneP(b)?wnSatz(a,b,alt):'Your sentence will appear here.';
let wn=null;
function wnForm(x){const[a,b]=wnTeil(x.wn);einFenster(()=>wn,z=>wn=z,{},{title:'If-then plan',html:h`<form data-sub="rb.wns" data-inp="rb.wne" data-id="${x.id}" class="gitter"><p class="wide mut">For “${x.t}”. A fixed trigger saves you the decision of when to start. Pick something that happens anyway.</p>
 <label class="fe wide"><span>If</span><input class="f" name="a" maxlength="140" value="${a}" placeholder="${AUSL[0]}"></label><div class="wide row">${AUSL.map(t=>h`<button type="button" class="b klein" data-act="rb.wna" data-w="${t}">${t}</button>`)}</div>
 <label class="fe wide"><span>then</span><input class="f" name="b" maxlength="140" value="${b}" placeholder="I sit down and start"></label><p class="wide rb-ws" id="rb-ws" aria-live="polite">${wnVor(a,b,x.wn)}</p><p class="wide bad" role="alert" data-fehler></p>
 <div class="wide row"><button class="b pri" type="submit"${P.dis()}>Save plan</button>${x.wn?h`<button class="b bad" type="button" data-act="rb.wnw" data-id="${x.id}">Delete plan</button>`:''}<button class="b" type="button" data-act="blatt.zu">Cancel</button></div></form>`})}
inp('rb.wne',f=>{$('#rb-ws',f).textContent=wnVor(f.elements.a.value,f.elements.b.value,it(f.dataset.id)?.wn)});
act('rb.wna',b=>{const f=b.closest('form');f.elements.a.value=b.dataset.w;$('#rb-ws',f).textContent=wnVor(b.dataset.w,f.elements.b.value,it(f.dataset.id)?.wn);f.elements.b.focus()});
sub('rb.wns',f=>{const a=ohneP(f.elements.a.value),b=ohneP(f.elements.b.value);if(!a||!b){$('[data-fehler]',f).textContent='Fill in both fields. Otherwise the trigger or the action is missing.';return}patch(f.dataset.id,{wn:wnSatz(a,b,it(f.dataset.id)?.wn)},'Plan saved');wn?.b.close()});
act('rb.wnw',b=>{patch(b.dataset.id,{wn:''},'Plan deleted');wn?.b.close()});
P.badge('wenndann',(x,wo)=>x.wn&&x.st!=='fertig'&&(wo==='heute'||wo==='fokus')?h`<span class="rb-wn">${x.wn}</span>`:'');
P.slot('fokus','wenndann',x=>x?.wn?h`<p class="rb-wn">${x.wn}</p>`:'');
P.aktion({fn:'wenndann',id:'rb-wenn',name:x=>x.wn?'Change if-then plan':'Create if-then plan',test:x=>!!x.p&&!P.done(x),run:wnForm});

const eiMess=()=>Object.entries(rec('o/an')||{}).filter(([k,v])=>k.startsWith('ei-')&&typeof v==='string').map(([k,v])=>({id:k.slice(3),v}));
const messAlle=()=>memo('rb-ma',()=>['d','w','m','g'].flatMap(per=>P.s.messListe(per,today())||[]).filter(m=>!m.auto));
/* Is a metric slipping? Behind its target, for daily goals: missed on the last two full days. */
const messRutscht=m=>{if(m.per!=='d')return m.hinten&&!m.ok;const H=today();return!m.ok&&[1,2].every(n=>{const z=(P.s.messListe('d',addD(H,-n))||[]).find(q=>q.id===m.id);return z&&!z.ok})};
const eiListe=()=>memo('rb-ei',()=>{const H=today(),t=opt('einsatz.tage'),r=[];
 for(const g of kids(''))if(g.ei&&!P.done(g)&&!P.parked(g)){const l=P.leaves(g).filter(P.late).filter(x=>diffD(x.e,H)>=t).sort((a,b)=>vgl(a.e,b.e));if(l.length)r.push({t:g.t,ei:g.ei,g,x:l[0],n:l.length})}
 for(const{id,v}of eiMess()){const m=messAlle().find(q=>q.id===id);if(m&&messRutscht(m))r.push({t:m.t,ei:v,m})}return r});
const eiKarte=()=>{const l=eiListe();return l.length?h`<section class="tafel rb-v"><h3>What is at stake</h3>${l.slice(0,3).map(z=>h`<div class="rb-ei"><p><b>${z.t}</b></p><p class="rb-wy">${z.ei}</p><p class="mut">${z.g?`“${z.x.t}” has been overdue for ${pl(diffD(z.x.e,today()),'day','days')}${z.n>1?`, plus ${z.n-1} more`:''}.`:`Now at ${z.m.text}${z.m.per==='d'?', also missed on the last two days':', behind target'}.`}</p>${z.g?h`<button type="button" class="b klein" data-ed="${z.x.id}">Open step</button>`:P.VIEW.messziele?h`<button type="button" class="b klein" data-v="messziele">Open metrics</button>`:''}</div>`)}${l.length>3?h`<p class="mut">and ${l.length-3} more</p>`:''}</section>`:''};
const eiText=(t,v)=>P.form({title:'What is at stake?',text:`“${t}”`,fields:[{id:'ei',name:'One sentence',type:'text',max:300,wide:true,ph:'What is lost or delayed if this fails?'}],values:{ei:v}});
async function eiZiel(x){const w=await eiText(x.t,x.ei);if(w)patch(x.id,{ei:w.ei.trim()},w.ei.trim()?'Stake saved':'Stake deleted')}
act('rb.eiz',b=>{const x=it(b.dataset.id);if(x)eiZiel(x)});
act('rb.eim',async b=>{const m=messAlle().find(q=>q.id===b.dataset.id);if(!m)return;const k='ei-'+m.id,alt=rec('o/an')?.[k]||'',w=await eiText(m.t,alt);if(w&&w.ei.trim()!==alt)put('o/an',{[k]:w.ei.trim()},w.ei.trim()?'Stake saved':'Stake deleted')});
act('rb.einsatz',()=>sheet({title:'What is at stake',html:()=>{const zl=kids('').filter(x=>!P.done(x)&&!P.parked(x)),e=new Map(eiMess().map(z=>[z.id,z.v])),zeile=(t,v,a,id,st)=>h`<div class="r" style="${st}"><span class="pt"></span><span class="rt">${t}${v?h`<small>${v}</small>`:''}</span><button type="button" class="b klein" data-act="${a}" data-id="${id}"${P.dis()}>${v?'Edit':'Set'}</button></div>`;
 return h`<p class="mut mb">The sentence appears under “Today” when a step is at least ${pl(opt('einsatz.tage'),'day','days')} overdue or a metric is behind. It is a reminder, not a punishment.</p>${zl.length?h`<h3>Goals</h3>${zl.map(x=>zeile(x.t,x.ei,'rb.eiz',x.id,P.col(x)))}`:''}${messAlle().length?h`<h3 class="mt">Metrics</h3>${messAlle().map(m=>zeile(m.t,e.get(m.id),'rb.eim',m.id,P.col(m.area||'leben')))}`:''}${!zl.length&&!messAlle().length?h`<p>Create a goal first.</p>`:''}`}}));


/* ==================== Points ==================== */
const GEW=['schritt','stunde','etappe','ziel','d','w','m','serie','rueck'];
/* Past periods of the metrics, as long as the module messen is present and on */
const reihen=()=>memo('rb-rh',()=>{const M=P.mod.messen;return on('messziele')&&M?.liste&&M?.reihe?M.liste().filter(m=>['d','w','m'].includes(m.per)).map(m=>({m,l:M.reihe(m).filter(p=>p.ok!==null)})):[]});
/* Each source: n count, p points. tag: points per day, so that today and the week can be shown */
const punkteR=()=>memo('rb-pu',()=>{
 const g=Object.fromEntries(GEW.map(k=>[k,opt('punkte.'+k)])),sig=GEW.map(k=>g[k]).join('|'),H=today(),f=fertige(),z=zeit(),q={},tag=new Map();
 const dazu=(k,d,n,p)=>{const o=q[k]=q[k]||{n:0,p:0};o.n+=n;o.p+=p;tag.set(d||'',(tag.get(d||'')||0)+p)};
 for(const x of[...f.ohne,...f.mit]){dazu('schritt',x.d,1,g.schritt);const r=Math.max(0,x.h-(z?.je.get(x.id)||0)/60);if(r)dazu('stunde',x.d,r,r*g.stunde)}
 if(z)for(const[d,o]of z.tag)dazu('stunde',d,o.alle/60,o.alle/60*g.stunde);
 for(const{x,d}of meilen())dazu(x.p?'etappe':'ziel',d,1,x.p?g.etappe:g.ziel);
 for(const{m,l}of reihen()){let vor=0;for(const p of l){if(p.ok){const e=m.per==='d'?p.von:zr(m.per,p.von).bis,d=e<H?e:H;dazu(m.per,d,1,g[m.per]);if(vor)dazu('serie',d,1,g[m.per]*g.serie/100)}vor=p.ok}}
 for(const r of recs('r/'))if(okD(r.a))dazu('rueck',r.a,1,g.rueck);
 let alle=0;for(const k in q){q[k].p=Math.round(q[k].p);alle+=q[k].p}
 const heute=Math.round(tag.get(H)||0),bis=alle-heute,o=rec('o/an')||{},sicher=o.pg===sig?+o.pm||0:0;
 return{q,g,sig,heute,bis,mehr:Math.max(0,sicher-bis),alle:Math.max(bis,sicher)+heute,woche:Math.round([...tag].reduce((a,[d,p])=>a+(d>=montag(H)?p:0),0))}});
const grenze=n=>50*n*(n+1),stufe=p=>Math.max(0,Math.floor((Math.sqrt(1+p/12.5)-1)/2+1e-9));
/* Points and badges stay even if an entry is deleted or reopened: before such a change, the current state is saved in the same step. */
P.hook('ops','',ops=>{
 if(!on('punkte')&&!on('abzeichen')&&!on('belohnung'))return;
 const weniger=ops.some(([k,n])=>{const i=!k.includes('/'),a=i?it(k):rec(k);if(a&&!n)return true;if(!i||!n||n.st==='fertig')return false;if(a?.st==='fertig')return true;let y=n.p&&it(n.p);for(let c=0;y&&c<9;c++,y=P.par(y))if(P.done(y))return true;return false});
 if(!weniger)return;const p=punkteR(),o=rec('o/an')||{},neu={};if(p.bis>(o.pg===p.sig?+o.pm||0:0)){neu.pm=p.bis;neu.pg=p.sig}
 for(const a of abzeichen())if(a.da&&!o['ab-'+a.id])neu['ab-'+a.id]=a.am||today();
 if(!Object.keys(neu).length)return;const da=ops.find(([k,n])=>k==='o/an'&&n);if(da){Object.assign(da[1],neu);return}return[['o/an',{...o,...neu}]]});
const QN={schritt:['Completed steps','per step'],stunde:['Hours','per hour'],etappe:['Completed stages','per stage'],ziel:['Completed goals','per goal'],d:['Daily goals done','per day'],w:['Weekly goals done','per week'],m:['Monthly goals done','per month'],serie:['Bonus for metrics done in a row','of the points'],rueck:['Reviews','per review']};
const stufenB=p=>{const n=stufe(p.alle),a=grenze(n),b=grenze(n+1);return h`<div class="rb-sf"><p class="rb-gz1 rb-kl">Level <b>${n}</b></p><div><p>${pl(p.alle,'point','points')}, ${fN(b-p.alle)} more to level ${n+1}</p>${P.chart.meter((p.alle-a)/(b-a)*100,{name:`Level ${n+1}`})}<p class="mut">${p.heute?`today ${fN(p.heute)}, `:''}this week ${fN(p.woche)}</p></div></div>`};
const punkteTeil=()=>{const p=punkteR(),l=GEW.filter(k=>p.q[k]?.n);return h`<section class="mb"><h2 class="mb">Points</h2>${stufenB(p)}
 <details class="mt" data-auf="rb-pd"${P.auf('rb-pd')}><summary>How this is calculated</summary><div class="scroll"><table class="tb"><thead><tr><th>What for</th><th>Count</th><th>Points for it</th><th>Total</th></tr></thead><tbody>${l.map(k=>h`<tr><th>${QN[k][0]}</th><td>${fN(p.q[k].n)}</td><td>${fN(p.g[k])}${k==='serie'?'%':''} ${QN[k][1]}</td><td>${fN(p.q[k].p)}</td></tr>`)}${p.mehr?h`<tr><th>Kept from entries that no longer exist</th><td></td><td></td><td>${fN(p.mehr)}</td></tr>`:''}<tr><th><b>Total</b></th><td></td><td></td><td><b>${fN(p.alle)}</b></td></tr></tbody></table></div>
 <p class="mut mt rb-er2">Hours: for completed steps the estimate, or the tracked time if it was longer. For open steps only tracked time counts. Nothing is ever deducted, even if you delete or reopen something later. Only a check mark you take back on the same day does not count. You set how much each thing counts under Features, in “Points and levels”. The planner then recalculates everything.</p></details></section>`};
KARTEN.push({id:'punkte',fn:'punkte',name:'Points and levels',html:()=>h`<h3>Points and levels</h3>${stufenB(punkteR())}<button type="button" class="b klein mt" data-v="antrieb">Details</button>`});

/* ==================== Badges ==================== */
const FORM={sechs:'M50 6L88 28V72L50 94L12 72V28Z',raute:'M50 5L95 50L50 95L5 50Z',stern:'M50 4L62.3 33.1L93.7 35.8L69.9 56.5L77 87.2L50 70.9L23 87.2L30.1 56.5L6.3 35.8L37.7 33.1Z',kreis:'M50 6A44 44 0 0 1 50 94A44 44 0 0 1 50 6Z',schild:'M50 5L89 18V48C89 72 72 87 50 95C28 87 11 72 11 48V18Z',acht:'M33 7H67L93 33V67L67 93H33L7 67V33Z',eck:'M10 10H74L90 26V90H10Z'};
const nte=(l,n)=>l.length>=n?l[n-1]:'';
/* Longest run of days done per daily goal and the day on which n was first reached */
const folge=()=>memo('rb-fo',()=>{let best=0;const ab=[];for(const{m,l}of reihen())if(m.per==='d'){let n=0;for(const p of l){n=p.ok?n+1:0;best=Math.max(best,n);if(n&&(!ab[n]||p.von<ab[n]))ab[n]=p.von}}return{best,ab}});
const abzeichen=()=>memo('rb-ab',()=>{
 const f=fertige(),sd=[...f.ohne.map(()=>''),...f.mit.map(x=>x.d)],me=meilen(),ed=me.filter(m=>m.x.p).map(m=>m.d),zd=me.filter(m=>!m.x.p).map(m=>m.d),p=punkteR(),w=wochen(),tr=treue().l,pu=tr.filter(z=>z.v<=0).map(z=>z.x.d),sp=tr.filter(z=>z.v>=30).map(z=>z.x.d),fo=folge(),rd=recs('r/').map(r=>okD(r.a)).filter(Boolean).sort(),td=tage().filter(r=>r.t).map(r=>r.id).reverse(),be=new Map(),o=rec('o/an')||{};
 for(const x of[...f.ohne,...f.mit])if(!be.has(area(x)))be.set(area(x),x.d);
 /* Hours added up by day to find the day of the threshold */
 const hd=new Map();for(const x of[...f.ohne,...f.mit]){const r=Math.max(0,x.h-(zeit()?.je.get(x.id)||0)/60);hd.set(x.d,(hd.get(x.d)||0)+r)}if(zeit())for(const[d,z]of zeit().tag)hd.set(d,(hd.get(d)||0)+z.alle/60);
 const hs=[...hd].sort((a,b)=>vgl(a[0],b[0])),std=p.q.stunde?.n||0,hAb=n=>{let s=0;for(const[d,v]of hs){s+=v;if(s>=n-1e-9)return d}return''};
 const A=(id,form,zahl,name,text,ist,soll,am)=>{const da=ist>=soll-1e-9||!!o['ab-'+id];return{id,form,zahl,name,text,ist:Math.min(ist,soll),soll,da,am:da?(ist>=soll-1e-9?am:okD(o['ab-'+id])):''}};
 return[
 ...[[1,'First step'],[10,'Ten steps'],[50,'50 steps'],[100,'100 steps'],[200,'200 steps']].map(([n,t])=>A('s'+n,'sechs',n,t,'',sd.length,n,nte(sd,n))),
 ...[[1,'First stage'],[5,'Five stages'],[15,'15 stages']].map(([n,t])=>A('e'+n,'raute',n,t,n===1?'All steps in it done':'',ed.length,n,nte(ed,n))),
 ...[[1,'First goal'],[5,'Five goals']].map(([n,t])=>A('z'+n,'stern',n,t,n===1?'All stages and steps done':'',zd.length,n,nte(zd,n))),
 ...[10,100,500].map(n=>A('h'+n,'kreis',n,`${n} hours`,n===10?'Estimated or tracked':'',std,n,hAb(n))),
 ...[4,12,26].map(n=>A('w'+n,'schild',n,`${n} weeks in a row`,'At least one step every week',w.best,n,w.ab[n]?addD(w.ab[n],6)<today()?addD(w.ab[n],6):today():'')),
 ...[10,50].map(n=>A('p'+n,'acht',n,`On time ${n} times`,'Done on the date first planned or earlier',pu.length,n,nte(pu,n))),
 A('n1','acht','30','Better late than never','Finished a step at least 30 days after its first date instead of giving up on it',sp.length,1,nte(sp,1)),
 A('b6','acht','6','All areas','At least one step done in each of the six areas',be.size,6,be.size>5?[...be.values()].sort().pop():''),
 ...[7,30].map(n=>A('t'+n,'schild',n,`${n} days in a row`,'A daily goal done without a gap',fo.best,n,fo.ab[n]||'')),
 ...[[1,'First review'],[10,'Ten reviews']].map(([n,t])=>A('r'+n,'eck',n,t,'',rd.length,n,nte(rd,n))),
 A('j10','eck','10','Ten journal entries','',td.length,10,nte(td,10))]});
const abzBild=a=>{const p=Math.round(clamp(a.ist/a.soll*100,0,100));return h`<span class="rb-az${a.da?' da':''}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${FORM[a.form]}" class="g0"/><path d="${FORM[a.form]}" class="g1" pathLength="100" stroke-dasharray="${a.da?100:p} 100"/></svg><b>${a.zahl}</b></span>`};
const abzZ=a=>a.da?a.am?'since '+fD(a.am):'earned':`${fN(a.ist)} of ${fN(a.soll)}`;
const naechstesA=()=>abzeichen().filter(a=>!a.da).sort((a,b)=>b.ist/b.soll-a.ist/a.soll||a.soll-b.soll)[0];
const abzTeil=()=>{const l=abzeichen(),n=l.filter(a=>a.da).length,nx=naechstesA();return h`<section><div class="kopf rb-ko"><h2>Badges</h2><p class="mut">${n} of ${l.length} earned.${nx?` Closest: “${nx.name}” with ${fN(nx.ist)} of ${fN(nx.soll)}.`:''}</p></div><div class="rb-ag">${l.map(a=>h`<div class="rb-a1${a.da?' da':''}">${abzBild(a)}<div><h3>${a.name}</h3>${a.text?h`<p>${a.text}</p>`:''}<small>${abzZ(a)}</small></div></div>`)}</div></section>`};
KARTEN.push({id:'abzeichen',fn:'abzeichen',name:'Badges',html(){const l=abzeichen(),da=l.filter(a=>a.da).sort((a,b)=>vgl(b.am,a.am)),nx=naechstesA();return h`<h3>Badges</h3><div class="rb-a3">${da.slice(0,nx?3:4).map(a=>h`<div>${abzBild(a)}<span>${a.name}</span></div>`)}${nx?h`<div>${abzBild(nx)}<span class="mut">${nx.name}, ${fN(nx.ist)} of ${fN(nx.soll)}</span></div>`:''}</div><button type="button" class="b klein mt" data-v="antrieb">View all ${l.length}</button>`}});

/* ==================== Rewards ==================== */
const belL=()=>memo('rb-be',()=>recs('w/').filter(r=>r.t&&(+r.p>0||r.g)).map(r=>{const am=String(r.am||'').split(/\s+/).filter(okD);return{...r,p:Math.max(0,Math.round(+r.p||0)),tage:am,weg:+r.au>0?+r.au:(+r.p||0)*am.length}}).sort((a,b)=>(a.ord||0)-(b.ord||0)));
const guthaben=()=>Math.max(0,punkteR().alle-sum(belL(),r=>r.weg)-(+rec('o/an')?.ws||0));
const belStand=r=>{const g=r.g&&it(r.g);if(r.g)return g?{ok:P.done(g),text:P.done(g)?`“${g.t}” is done`:`when “${g.t}” is done, ${P.prog(g).d} of ${P.prog(g).n} steps`,pc:P.prog(g).n?P.prog(g).d/P.prog(g).n*100:0}:{ok:false,text:'The goal for this no longer exists',pc:0};const h0=guthaben();return{ok:h0>=r.p,text:h0>=r.p?pl(r.p,'point','points'):`${pl(r.p,'point','points')}, ${fN(r.p-h0)} to go`,pc:h0/r.p*100}};
async function belForm(r={}){const ziele=Object.fromEntries(kids('').filter(x=>!P.done(x)||x.id===r.g).map(x=>[x.id,x.t]));
 const w=await P.form({title:r.key?'Edit reward':'New reward',text:'For points or for a completed goal. Pick something you really look forward to.',fields:[{id:'t',name:'What will you treat yourself to?',type:'text',max:120,pflicht:true,wide:true},{id:'p',name:'For points',type:'num',min:0,max:1e6,step:10},{id:'g',name:'Or for a completed goal',type:'wahl',options:ziele,leer:'No goal'},{id:'mehr',name:'Can be redeemed more than once, only with points',type:'bool',wide:true}],values:r,check:w=>!w.p&&!w.g?'Enter points or choose a goal.':w.p&&w.g?'Choose either points or a goal, not both.':''});
 if(w)put(r.key||'w/'+P.uid('w'),{t:w.t.trim(),p:w.g?null:Math.round(w.p),g:w.g||null,mehr:w.mehr&&!w.g?1:null,...(r.key?{}:{ord:Math.max(0,...belL().map(z=>z.ord||0))+1})},r.key?'Reward changed':'Reward created')}
const belR=b=>belL().find(r=>r.key===b.dataset.w);
act('rb.beneu',()=>belForm());act('rb.beed',b=>{const r=belR(b);if(r)belForm(r)});
act('rb.beein',b=>{const r=belR(b);if(!r||!belStand(r).ok||r.tage.length&&!r.mehr)return;put(r.key,{am:[...r.tage,today()].join(' '),au:r.weg+r.p||null},`Redeemed: ${r.t}`)});
act('rb.beweg',b=>{const r=belR(b);if(r)save([[r.key,null],...(r.weg?[['o/an',{...(rec('o/an')||{}),ws:(+rec('o/an')?.ws||0)+r.weg}]]:[])],'Reward deleted')});
const belTeil=()=>{const l=belL(),of=l.filter(r=>r.mehr||!r.tage.length),ein=l.filter(r=>r.tage.length);
 return h`<section class="mb"><div class="kopf rb-ko"><h2>Rewards</h2><button type="button" class="b" data-act="rb.beneu"${P.dis()}>Create reward</button><p class="mut">${pl(guthaben(),'point','points')} to redeem.${sum(l,r=>r.weg)?` You have already redeemed ${fN(sum(l,r=>r.weg))}.`:''} Redeeming does not change your level.</p></div>
 ${of.length?of.map(r=>{const s=belStand(r);return h`<div class="rb-be"><div><b>${r.t}</b><small>${s.text}</small></div>${P.chart.meter(s.pc,{name:r.t})}<div class="row"><button type="button" class="b klein${s.ok?' pri':''}" data-act="rb.beein" data-w="${r.key}"${s.ok&&P.rw?'':h` disabled`}>Redeem</button><button type="button" class="b klein" data-act="rb.beed" data-w="${r.key}" aria-label="Edit ${r.t}"${P.dis()}>Edit</button><button type="button" class="b klein" data-act="rb.beweg" data-w="${r.key}" aria-label="Delete ${r.t}"${P.dis()}>Delete</button></div></div>`}):h`<p>No open reward yet. Choose something you would not normally treat yourself to.</p>`}
 ${ein.length?h`<h3 class="mt">Redeemed</h3>${ein.map(r=>h`<p class="rb-wz">${r.t}: ${r.tage.slice(-6).map(fD).join(', ')}</p>`)}`:''}</section>`};
ansicht({id:'antrieb',get fn(){return['punkte','abzeichen','belohnung'].find(on)||'punkte'},gr:R,name:'Motivation',html:()=>h`${on('punkte')?punkteTeil():''}${on('belohnung')?belTeil():''}${on('abzeichen')?abzTeil():''}`});

/* ==================== Daily challenge ==================== */
/* One small task per day, alternating between doing something and tidying up the plan. Which one depends only on the date and the plan, so that phone and computer choose the same one. The choice is kept on the device and stays the same all day. */
const wuerfel=(s,n)=>{let z=2166136261;for(const c of s)z=Math.imul(z^c.charCodeAt(0),16777619)>>>0;z=Math.imul(z^z>>>15,2246822507)>>>0;return((z^z>>>13)>>>0)%n};
/* Per kind: who qualifies (best first), what it says, how the planner knows that it is done, which button helps */
const ARTEN={
 spaet:{l:()=>P.open().filter(P.late).sort((a,b)=>vgl(a.e,b.e)).slice(0,5),t:x=>`Sort out “${x.t}”, overdue for ${pl(diffD(x.e,today()),'day','days')}: finish it, give it a new date or park it.`,ok:x=>!P.late(x),k:'Open step'},
 runde:{l:()=>(P.s.naechste()||[]).filter(x=>x.st!=='fertig'&&P.isLeaf(x)&&!P.s.blockiert(x)?.length).slice(0,3),t:x=>`Work on “${x.t}” for ${fN(opt('tagesaufgabe.min'))} minutes.`,ok:(x,a)=>x.st==='fertig'||P.s.minuten(x.id,a.d,a.d)>=opt('tagesaufgabe.min'),k:'Open step',hand:1},
 still:{l:()=>{const H=today(),f=new Map();for(const x of fertige().mit)f.set(root(x).id,x.d);return kids('').filter(g=>!P.done(g)&&!P.parked(g)&&(!g.s||g.s<=addD(H,-21))&&(f.get(g.id)||g.s||'')<=addD(H,-21)&&P.s.minuten(g.id,addD(H,-21),H)<=0).map(g=>P.leaves(g).filter(x=>x.p&&x.st!=='fertig').sort((a,b)=>(a.h||99)-(b.h||99)||vgl(a.e||'9',b.e||'9'))[0]).filter(Boolean).slice(0,5)},t:x=>`Nothing has happened on “${root(x).t}” for three weeks. Do the smallest open step: “${x.t}”.`,ok:x=>x.st==='fertig',k:'Open step',hand:1},
 datum:{l:()=>P.open().filter(x=>!x.e).slice(0,8),t:x=>`Give “${x.t}” a date so that it shows up in the plan.`,ok:x=>!!x.e||P.done(x),k:'Set date'},
 stunden:{l:()=>{const b=addD(today(),60);return P.open().filter(x=>x.e&&x.e<=b&&!x.h).sort((a,b)=>vgl(a.e,b.e)).slice(0,5)},t:x=>`Estimate how many hours “${x.t}” will take.`,ok:x=>x.h>0||P.done(x),k:'Enter hours'},
 teilen:{l:()=>P.open().filter(x=>x.h>=8&&P.dep(x)<2).sort((a,b)=>vgl(a.e||'9',b.e||'9')).slice(0,5),t:x=>`“${x.t}” is big: ${fN(x.h)} hours. Split it into smaller steps.`,ok:x=>kids(x.id).length>1||P.done(x),k:'Open entry'},
 weiter:{l:()=>kids('').filter(g=>!P.done(g)&&!P.parked(g)&&!P.leaves(g).some(x=>x.p&&x.st!=='fertig')).slice(0,5),t:x=>`Create the next step for “${x.t}”.`,ok:x=>P.leaves(x).some(y=>y.p&&y.st!=='fertig')||P.done(x),k:'Open goal'},
 warum:{fn:'warum',l:()=>kids('').filter(g=>!g.wy&&!P.done(g)&&!P.parked(g)),t:x=>`Write down in one sentence why “${x.t}” matters to you.`,ok:x=>!!x.wy,k:'Write it down',tun:x=>warumForm(x)}};
/* n: how often “Another task” was chosen */
const TUN=['spaet','runde','still'];
const taWahl=(d,n)=>{const z=new Map();for(const[k,a]of Object.entries(ARTEN))if(!a.fn||on(a.fn)){const l=a.l();if(l.length)z.set(k,l)}if(!z.size)return null;
 const tag=diffD('2026-01-01',d),dreh=l=>l.map((_,i)=>l[(i+(tag>>1))%l.length]),a=dreh([...z.keys()].filter(k=>TUN.includes(k))),b=dreh([...z.keys()].filter(k=>!TUN.includes(k))),[p,q]=tag%2?[b,a]:[a,b],r=[];for(let i=0;i<Math.max(p.length,q.length);i++)for(const l of[p,q])if(i<l.length)r.push(l[i]);
 const k=r[n%r.length],l=z.get(k);return{d,k,id:l[(wuerfel(d+k,l.length)+Math.floor(n/r.length))%l.length].id,n}};
const taJetzt=()=>{const a=S.rbTa;return a&&a.d===today()&&Object.hasOwn(ARTEN,a.k)?a:null};
/* Choice and completion happen here, never while drawing */
const taPflege=()=>{if(!on('tagesaufgabe')||!P.loaded)return;const a=taJetzt(),x=a&&it(a.id);
 if(!a||!a.ok&&!x){const n=taWahl(today(),a?(a.n||0)+1:0);if(n){S.rbTa=n;keep();later()}return}
 if(!a.ok&&ARTEN[a.k].ok(x,a)){S.rbTa={...a,ok:1,t:ARTEN[a.k].t(x)};keep();later()}};
for(const n of['start','draw','tag'])P.hook(n,'tagesaufgabe',taPflege);
act('rb.taneu',()=>{const a=taJetzt(),n=taWahl(today(),(a?.n||0)+1);if(n){S.rbTa=n;keep();later()}});
act('rb.taok',()=>{const a=taJetzt(),x=a&&it(a.id);if(a){S.rbTa={...a,ok:1,t:x?ARTEN[a.k].t(x):''};keep();later();P.toast('Daily challenge done')}});
act('rb.tatun',()=>{const a=taJetzt(),x=a&&it(a.id);if(x)(ARTEN[a.k].tun||(y=>P.openEd(y.id)))(x)});
const taKarte=()=>{const a=taJetzt();if(!a)return'';const x=it(a.id),A=ARTEN[a.k];if(!a.ok&&!x)return'';
 return h`<section class="tafel rb-v${a.ok?' rb-ta1':''}"><h3>Daily challenge</h3>${a.ok?h`<p><b class="gut">Done.</b> ${a.t||''} There will be a new one tomorrow.</p>`:h`<p>${A.t(x)}</p><div class="row mt"><button type="button" class="b klein pri" data-act="rb.tatun">${A.k}</button>${A.hand?h`<button type="button" class="b klein" data-act="rb.taok">Done</button>`:''}<button type="button" class="b klein" data-act="rb.taneu">Another task</button></div>`}</section>`};

/* ==================== Small effect on completion ==================== */
/* Before saving, note what is about to be completed, then show it. Undo and backups trigger nothing. */
let fe=null;
const offenVor=x=>[x,...anc(x)].filter(y=>!P.done(y)).map(y=>y.id);
P.hook('ops','feiern',ops=>{const l=ops.filter(([k,n])=>n&&!k.includes('/')&&n.st==='fertig'&&it(k)&&it(k).st!=='fertig').map(([k])=>it(k));
 if(!l.length){fe=null;return}const ae=document.activeElement?.closest?.('.r,li,.cd,tr'),z=ae?.getBoundingClientRect();fe={l:[...new Set(l.flatMap(offenVor))],r:z&&z.width?z:null,p:on('punkte')?stufe(punkteR().alle):0,a:on('abzeichen')?new Set(abzeichen().filter(a=>a.da).map(a=>a.id)):null}});
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.dataset.mv==='aus';
const licht=(el,ms)=>{const w=[...document.querySelectorAll('dialog[open]')].pop()||document.body;w.append(el);setTimeout(()=>el.remove(),ms)};
const neuEl=(cls,t)=>{const e=document.createElement('div');e.className=cls;if(t)e.textContent=t;return e};
P.hook('saved','feiern',()=>{const f=fe;fe=null;if(!f)return;
 const g=f.l.map(it).filter(x=>x&&P.done(x)),z=g.find(x=>!x.p),e=g.find(x=>x.p&&kids(x.id).length),pu=f.a||f.p?punkteR():null,st=pu&&on('punkte')?stufe(pu.alle):0,ab=f.a?abzeichen().filter(a=>a.da&&!f.a.has(a.id)):[];
 if(!g.length)return;const gross=z?`Goal reached: ${z.t}`:e?`Stage completed: ${e.t}`:'',dazu=[f.p<st&&on('punkte')?`Level ${st} reached`:'',...ab.slice(0,2).map(a=>`Badge: ${a.name}`)].filter(Boolean),nacht=document.documentElement.dataset.look==='nacht';
 if(gross||dazu.length){for(const o of document.querySelectorAll('.rb-gf'))o.remove();const b=neuEl('rb-gf'+(still()?'':' an'));b.setAttribute('role','status');for(const t of[gross,...dazu].filter(Boolean)){const p=neuEl('');p.textContent=t;b.append(p)}licht(b,still()?4000:4200);if(!still()&&gross)licht(neuEl('rb-gl'),1400)}
 if(still()||!f.r||opt('feiern.wann')==='gross')return;
 const s=neuEl('rb-fl'+(nacht?' na':''));Object.assign(s.style,{left:f.r.left+'px',top:f.r.top+'px',width:f.r.width+'px',height:Math.min(f.r.height,90)+'px'});if(nacht)for(let i=0;i<14;i++){const q=document.createElement('i');q.textContent='01<>/=+*'[i%8];q.style.left=Math.round((i+.5)/14*100)+'%';q.style.animationDelay=(i*37%200)+'ms';s.append(q)}licht(s,900)});

/* ==================== Connections ==================== */
P.slot('heute-kopf','brief',bfKarte);P.slot('heute-kopf','rueckblicke',rueckKarte);P.slot('heute-kopf','rueckblicke',fokusKarte);
P.slot('heute','tagesaufgabe',taKarte);P.slot('heute','stimmung',stKarte);P.slot('heute','zuversicht',zvKarte);P.slot('heute','einsatz',eiKarte);P.slot('heute','prueftermin',pruefKarte);
P.slot('heute','tagebuch',()=>opt('tagebuch.heute')?h`<section class="tafel rb-v"><h3>Journal</h3>${tbFeld(today(),{klein:true})}</section>`:'');
P.cmd({fn:'rueckblicke',name:'Write weekly review',run:()=>rueckAuf(rueckOffen().find(o=>o.per==='w')?.key||rk('w',today()))});
P.cmd({fn:'tagebuch',name:'Write today’s journal entry',run:()=>{TB.d='';P.go('tagebuch');setTimeout(()=>$('.rb-ta')?.focus(),120)}});
P.cmd({fn:'stimmung',name:'Add your mood',run:()=>sheet({title:'How are you today?',html:()=>stKnoepfe(today())})});
P.cmd({fn:'prueftermin',name:'Check goals that are due',run:()=>pruefAuf(pruefL().filter(z=>z.dran).map(z=>z.x.id))});
P.cmd({fn:'brief',name:'Write a letter to yourself',run:briefNeu});
for(const v of['uebersicht','rueckblicke','erledigt','tagebuch','stimmung','muster','plantreue','zuversicht','pruefen','balance','briefe','antrieb'])P.view(VI[v]);
P.mod.rueckblick={satzM,gruppeT,stand,gefahr,zeit,stunden,treue,rueckOffen,zahlen,fokusFuer,pruefL,korr,zufall,paar,groessen,vergleiche,zvStand,zvDran,blDaten,briefe,bfDa,wnTeil,wnSatz,eiListe,punkteR,stufe,grenze,abzeichen,belL,guthaben,taWahl,taJetzt,wochen,abschnitte,raum,ordne,meilen,messIn};
}
