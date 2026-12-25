'use strict';
/* Planning and forecast: predecessors, deadline check, conflicts, workload, auto-schedule, forecast and "What if".
   All features calculate with the same core (plane, simuliere).
   Fields      dp predecessors (ids), fix fixed date, h1 and h2 hours in the best and the worst case
   Scenario    s/<id>  {t, std hours per week, auf effort in %, sp weeks later, park and da: goal ids, ver JSON {goal:weeks}, rei goal ids in order, d day}
   Snapshot    b/<id>  {t, d day, v JSON [[id,start,end],...]}
   Other       o/st    {cap and vor: hours per week after and before an applied scenario, cz and cv: id of this and the previous application, k_<area> day of the last correction of the estimates} */
{
const{h,fn,on,opt,rec,recs,view,save,put,act,chg,inp,sub,sheet,form,ask,later,toast,S,keep,it,memo,today,addD,diffD,montag,okD,fD,fDk,fN,pl,sum,clamp,p2,num,MON,AREA,$,$$}=P,G='strategie';
/* Number and unit stay on one line */
const fP=n=>P.fP(n).replace(' ','\u00a0'),fE=n=>P.fE(n).replace(' ','\u00a0');

/* ==================== Calculation core ====================
   Works with numbers only, knows neither page nor storage. Days are consecutive numbers from the start day.
   A step in the core: {id, h hours, fr earliest day, fd deadline (Infinity without one), dp [predecessors], fest, fs fixed start, fe fixed end, w value, rg rank} */
const EPS=1e-7,LANG=3653,OHNE=-1e9;
/* Day as a consecutive number and back, without Date and therefore without a time zone */
const nr=v=>{const m=+v.slice(5,7),j=+v.slice(0,4)-(m<3?1:0),e=Math.floor(j/400),i=j-e*400;return e*146097+i*365+Math.floor(i/4)-Math.floor(i/100)+Math.floor((153*(m+(m>2?-3:9))+2)/5)+ +v.slice(8,10)-719469};
const dat=z=>{z+=719468;const e=Math.floor(z/146097),t=z-e*146097,i=Math.floor((t-Math.floor(t/1460)+Math.floor(t/36524)-Math.floor(t/146096))/365),r=t-(365*i+Math.floor(i/4)-Math.floor(i/100)),k=Math.floor((5*r+2)/153),m=k<10?k+3:k-9;return(i+e*400+(m<3?1:0))+'-'+p2(m)+'-'+p2(r-Math.floor((153*k+2)/5)+1)};
/* Links as numbers, and an order in which no step comes before its predecessor.
   Cycles from foreign data are cut at exactly one link and reported. */
function netz(l){
 const n=l.length,ix=new Map();l.forEach((x,i)=>{if(!ix.has(x.id))ix.set(x.id,i)});
 const vor=l.map((x,i)=>[...new Set((x.dp||[]).map(k=>ix.get(k)))].filter(j=>j!==undefined&&j!==i)),nach=l.map(()=>[]),kreis=[],o=[];
 const grad=vor.map(v=>v.length),da=new Uint8Array(n);vor.forEach((v,i)=>v.forEach(j=>nach[j].push(i)));
 for(let i=0;i<n;i++)if(!grad[i]){da[i]=1;o.push(i)}
 for(let q=0,erst=0;o.length<n||q<o.length;){
  if(q<o.length){for(const j of nach[o[q++]])if(!--grad[j]&&!da[j]){da[j]=1;o.push(j)}continue}
  while(da[erst])erst++;const weg=new Set();let i=erst;while(!weg.has(i)){weg.add(i);i=vor[i].find(k=>!da[k])}
  const j=vor[i].find(k=>!da[k]);kreis.push([i,j]);vor[i]=vor[i].filter(k=>k!==j);nach[j]=nach[j].filter(k=>k!==i);if(!--grad[i]){da[i]=1;o.push(i)}}
 return{vor,nach,o,kreis}}
/* reihe: 'frist' by deadline, 'rang' by rank, 'misch' by deadline, with every rank counting as so many days (tage) later.
   Preparation: deadline, value and rank move on to the predecessors. Whatever holds up something urgent is urgent itself.
   With this order the longest delay is as short as possible (earliest deadline first). */
function ruest(l,kap,reihe='frist',tage=0){
 const n=l.length,N=kap.length,z=netz(l),fd=new Float64Array(n),w=new Float64Array(n),rg=new Float64Array(n),pos=new Int32Array(n),fr=new Int32Array(n),hh=new Float64Array(n);
 let su=0;const nt=Math.min(365,N);for(let d=0;d<nt;d++)su+=kap[d];z.o.forEach((i,k)=>pos[i]=k);
 for(let k=n;k--;){const i=z.o[k],x=l[i];fd[i]=x.fest?Math.min(x.fd??Infinity,x.fe):x.fd??Infinity;w[i]=x.w||0;rg[i]=x.rg||0;fr[i]=clamp(x.fr||0,0,N);hh[i]=x.h>0&&isFinite(x.h)?x.h:0;
  for(const j of z.nach[i]){const f=l[j].fest&&l[j].fs>OHNE?l[j].fs:fd[j];if(f<fd[i])fd[i]=f;if(w[j]>w[i])w[i]=w[j];if(rg[j]<rg[i])rg[i]=rg[j]}}
 const frist=(a,b)=>fd[a]<fd[b]?-1:fd[a]>fd[b]?1:w[b]-w[a]||pos[a]-pos[b],alle=l.map((_,i)=>i);
 const fest=alle.filter(i=>l[i].fest).sort((a,b)=>l[a].fe-l[b].fe||a-b),folge=alle.filter(i=>!l[i].fest).sort(reihe==='rang'?(a,b)=>rg[a]-rg[b]||frist(a,b):reihe==='misch'?(a,b)=>{const p=fd[a]+rg[a]*tage,q=fd[b]+rg[b]*tage;return p<q?-1:p>q?1:rg[a]-rg[b]||w[b]-w[a]||pos[a]-pos[b]}:frist);
 const nx=new Int32Array(N+1);for(let d=0;d<N;d++)nx[d]=kap[d]>EPS?d:d+1;nx[N]=N;
 return{...z,l,n,N,kap,nx,fd,w,rg,pos,fr,hh,fest,folge,reihe,schnitt:su/nt||1}}
/* nx points to the next day with free hours */
const finde=(nx,d)=>{while(nx[d]!==d)d=nx[d]=nx[nx[d]];return d};
/* Fixed dates first: Their hours come from the days before, backwards from the date. The date itself always stays. */
function halte(v,hh,frei,nx,S,E,zuviel){
 for(const i of v.fest){const x=v.l[i],e=x.fe,a=Math.max(0,x.fs);let r=e<0?0:hh[i],erst=-1;
  for(let d=Math.min(e,v.N-1);d>=a&&r>EPS;d--){const z=Math.min(frei[d],r);if(z<=EPS)continue;frei[d]-=z;r-=z;erst=d;if(frei[d]<=EPS){frei[d]=0;nx[d]=d+1}}
  E[i]=e;S[i]=x.fs>OHNE?x.fs:erst>=0?erst:e;if(r>EPS&&zuviel)zuviel.push([i,r])}}
/* Everything else in order: each step as early as possible into the hours still free, never before its predecessors. */
function setze(o,hh,fr,vor,frei,nx,S,E){
 const N=frei.length;
 for(let q=0;q<o.length;q++){const i=o[q],v=vor[i];let t=fr[i],r=hh[i];
  for(let k=0;k<v.length;k++)if(E[v[k]]>t)t=E[v[k]];
  if(t>=N){S[i]=E[i]=N;continue}if(r<=EPS){S[i]=E[i]=t;continue}
  let d=finde(nx,t);S[i]=d;
  for(;d<N;d=finde(nx,d+1)){const f=frei[d];if(f>r+EPS){frei[d]=f-r;r=0;break}r-=f;frei[d]=0;nx[d]=d+1;if(r<=EPS){r=0;break}}
  E[i]=r>0?N:d}}
/* Valuable things first, but only while every earlier deadline can still be met afterwards. When it gets tight, deadlines win. */
function nachWert(v,hh,frei,nx,S,E){
 const{N,n,fd,fr,vor,nach,folge:o,w,pos,l}=v,rest=Float64Array.from(hh),zu=new Uint8Array(n),wart=new Int32Array(n),rl=Float64Array.from(fr),luft=new Float64Array(n),kum=new Float64Array(N+1);
 const nw=[...o].sort((a,b)=>w[b]-w[a]||(fd[a]<fd[b]?-1:fd[a]>fd[b]?1:pos[a]-pos[b]));for(let d=0;d<N;d++)kum[d+1]=kum[d]+frei[d];
 let offen=o.length,t=finde(nx,0),weg=0;const los=[];
 for(const i of o){S[i]=-1;for(const j of vor[i])l[j].fest?rl[i]=Math.max(rl[i],E[j]):wart[i]++}
 const fertig=(i,d)=>{los.push([i,d]);while(los.length){const[a,b]=los.pop();E[a]=b;if(S[a]<0)S[a]=b;zu[a]=1;offen--;for(const j of nach[a])if(!l[j].fest){rl[j]=Math.max(rl[j],b);if(!--wart[j]&&hh[j]<=EPS)los.push([j,rl[j]])}}};
 for(const i of o)if(!wart[i]&&!zu[i]&&hh[i]<=EPS)fertig(i,Math.min(N,rl[i]));
 while(offen){
  let bereit=-1,naechst=N;for(const i of o)if(!zu[i]&&!wart[i]){if(rl[i]<=t){if(bereit<0)bereit=i}else if(rl[i]<naechst)naechst=rl[i]}
  if(t>=N||bereit<0&&naechst>=N){for(const i of o)if(!zu[i]){E[i]=N;if(S[i]<0)S[i]=N}return}
  if(bereit<0){t=finde(nx,naechst);weg=0;continue}
  let bed=0,eng=Infinity,f0=-Infinity,wahl=-1;
  for(const i of o){if(zu[i])continue;if(fd[i]!==f0){if(f0>-Infinity)eng=Math.min(eng,(f0<t?0:kum[Math.min(N,Math.floor(f0)+1)]-kum[t]-weg)-bed);f0=fd[i]}luft[i]=eng;bed+=rest[i]}
  for(const i of nw)if(!zu[i]&&!wart[i]&&rl[i]<=t&&luft[i]>=rest[i]-EPS){wahl=i;break}
  if(wahl<0)wahl=bereit;if(S[wahl]<0)S[wahl]=t;
  for(;;){const f=frei[t];if(rest[wahl]<=f+EPS){frei[t]=Math.max(0,f-rest[wahl]);weg+=rest[wahl];rest[wahl]=0;fertig(wahl,t);if(frei[t]<=EPS){frei[t]=0;nx[t]=t+1;t=finde(nx,t+1);weg=0}break}
   rest[wahl]-=f;frei[t]=0;nx[t]=t+1;t=finde(nx,t+1);weg=0;if(t>=naechst||t>=N)break}}}
/* One pass: fixed dates, then everything else */
function lauf(v,hh=v.hh){
 const frei=Float64Array.from(v.kap),nx=v.nx.slice(),S=new Int32Array(v.n),E=new Int32Array(v.n),zuviel=[];halte(v,hh,frei,nx,S,E,zuviel);
 const rest=frei.slice();v.reihe==='wert'?nachWert(v,hh,frei,nx,S,E):setze(v.folge,hh,v.fr,v.vor,frei,nx,S,E);return{S,E,frei,rest,zuviel}}
/* Calculated backwards: When does each step have to start and be done at the latest so that it and everything after it is on time?
   Before the start day average hours apply, so a start in the past shows how much time is missing. */
function rueck(v,rest,S,hh=v.hh){
 const{n,N,l,fd,vor,nach}=v,LS=new Float64Array(n).fill(NaN),LF=new Float64Array(n).fill(NaN),mit=v.folge.filter(i=>fd[i]<Infinity);if(!mit.length&&!v.fest.length)return{LS,LF};
 let M=1;for(let i=0;i<n;i++){const f=l[i].fest?l[i].fe:l[i].fd??Infinity;if(f<Infinity)M=Math.max(M,Math.min(N,Math.floor(f)+1))}
 const L=M+1500,frei=new Float64Array(L),nx=new Int32Array(L+1),fr=new Int32Array(n),Sm=new Int32Array(n),Em=new Int32Array(n);
 for(let m=0;m<L;m++){frei[m]=m<M?rest[M-1-m]:v.schnitt;nx[m]=frei[m]>EPS?m:m+1}nx[L]=L;
 for(let i=0;i<n;i++){const f=l[i].fd??Infinity;fr[i]=f<Infinity?M-1-Math.min(M-1,Math.floor(f)):0}for(const i of v.fest)Em[i]=M-1-S[i];
 const drin=new Uint8Array(n);for(const i of[...mit,...v.fest])drin[i]=1;
 setze([...mit].reverse(),hh,fr,nach.map(a=>a.filter(j=>drin[j])),frei,nx,Sm,Em);
 for(const i of mit)if(Em[i]<L){LS[i]=M-1-Em[i];LF[i]=M-1-Sm[i]}return{LS,LF}}
/* The core with dates as text, for other modules and for the check.
   plane({schritte:[{id,h,ab,frist,dp:[ids],fest:{s,e},wert,rang}],ab,stunden,reihe,tage})
   stunden: number per week or (day)=>hours. reihe: 'frist' earliest deadline first, 'wert' valuable things first with deadlines taking priority, 'rang' given order.
   Result: plan Map from id to {s,e,h,spaet days after the deadline,ls latest start,lf latest end}, nicht [ids], zuviel [{id,h}], kreis [{id,dp}], belegt and kap per day */
function plane({schritte,ab=today(),stunden=P.cap,reihe='frist',tage=LANG}){
 const t0=nr(ab),N=clamp(Math.trunc(tage)||LANG,1,20000),z=v=>okD(v||'')?nr(v)-t0:null,sch=[...new Map(schritte.map(x=>[x.id,x])).values()];
 const kap=Float64Array.from({length:N},(_,d)=>{const x=typeof stunden==='function'?+stunden(dat(t0+d)):stunden/7;return x>0&&isFinite(x)?Math.min(24,x):0});
 const l=sch.map(x=>{const e=x.fest?z(x.fest.e):null;return{id:x.id,h:+x.h||0,fr:z(x.ab)??0,fd:z(x.frist)??Infinity,dp:x.dp||[],w:+x.wert||0,rg:+x.rang||0,fest:e!==null,fs:x.fest?z(x.fest.s)??OHNE:OHNE,fe:e??0}});
 const v=ruest(l,kap,reihe),r=lauf(v),q=rueck(v,r.rest,r.S),plan=new Map(),nicht=[];
 l.forEach((x,i)=>{const da=r.E[i]<N;if(!da)nicht.push(x.id);const e=da?dat(t0+r.E[i]):'',tx=n=>isNaN(n)?'':dat(t0+n);plan.set(x.id,{s:r.S[i]<N?dat(t0+r.S[i]):'',e,h:v.hh[i],spaet:x.fd<Infinity&&!x.fest?Math.max(0,r.E[i]-x.fd):0,ls:tx(q.LS[i]),lf:tx(q.LF[i])})});
 return{plan,nicht,zuviel:r.zuviel.map(([i,n])=>({id:l[i].id,h:n})),kreis:v.kreis.map(([i,j])=>({id:l[i].id,dp:l[j].id})),belegt:kap.map((k,d)=>k-r.frei[d]),kap}}

/* Chance with a fixed seed per step: The same data always gives the same forecast, and two scenarios differ only by their levers. */
const wuerfel=s=>{let a=2166136261;for(let i=0;i<s.length;i++)a=Math.imul(a^s.charCodeAt(i),16777619);return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const dreieck=(u,a,m,b)=>b-a<1e-9?m:u<(m-a)/(b-a)?a+Math.sqrt(u*(b-a)*(m-a)):b-Math.sqrt((1-u)*(b-a)*(b-m));
const RUNDEN=1000,WUERFE=new Map();
const wurf=id=>{let u=WUERFE.get(id);if(!u){if(WUERFE.size>6000)WUERFE.clear();const z=wuerfel(id);u=Float32Array.from({length:RUNDEN},z);WUERFE.set(id,u)}return u};
/* Largest gap: what steps need that can start on day a at the earliest and must be done by day b, against the hours in between.
   If it is nowhere above zero, there is an order in which every deadline holds. If it is, there is none. */
function luecke(v,kum){
 const rl=Int32Array.from(v.fr);for(const i of v.o)for(const j of v.vor[i])if(rl[j]>rl[i])rl[i]=rl[j];
 const l=v.o.filter(i=>v.fd[i]<Infinity&&v.hh[i]>0).sort((a,b)=>v.fd[a]-v.fd[b]),r={h:0,a:0,b:0,bed:0,hat:0};
 for(const a of new Set(l.map(i=>rl[i]))){let bed=0;for(const i of l){if(rl[i]<a)continue;bed+=v.hh[i];const b=Math.min(v.N-1,Math.floor(v.fd[i])),hat=b<a?0:kum[b+1]-kum[a];if(bed-hat>r.h){r.h=bed-hat;r.a=a;r.b=b;r.bed=bed;r.hat=hat}}}
 return r}
/* If the levers make a step take longer, it starts just early enough that, taken alone, it is not done before the day it would have been without them, but never before fh.
   So the slack before the deadline stays the same even when hours are spread unevenly over the days. */
function frueher({k0,k1,f},a,fh,h){
 let z=k0[a]+h*f-EPS,u=a,o=k0.length-2;while(u<o){const m=u+o>>1;if(k0[m+1]>=z)o=m;else u=m+1}
 z=k1[u]-h+EPS;u=fh;o=a;while(u<o){const m=u+o>>1;if(k1[m]>z)o=m;else u=m+1}return u}
/* Many runs with random hours (triangle of best, estimated and worst case) and random pace.
   v from ruest, st[i]={a,m,c} hours, tempo per run, grp[i] number of the goal or -1. Result: end per goal and run and the step that decides it.
   basis {k0,k1,f}: cumulated hours without and with levers and the ratio of the efforts. Steps with ex then start accordingly earlier. */
function simuliere(v,st,tempo,grp,ng,basis){
 const R=tempo.length,{n,N}=v,frei=new Float64Array(N),nx=new Int32Array(N+1),S=new Int32Array(n),E=new Int32Array(n),hh=new Float64Array(n),ende=Array.from({length:ng},()=>new Int32Array(R).fill(-1)),wer=Array.from({length:ng},()=>new Int32Array(R).fill(-1));
 const H=v.l.map((x,i)=>{const{a,m,c}=st[i],u=wurf(x.id),r=new Float32Array(R);if(m>0)for(let k=0;k<R;k++)r[k]=dreieck(u[k],a,m,c);return r});
 const fr=v.fr.slice(),frueh=basis?v.folge.filter(i=>v.l[i].ex&&v.fr[i]>v.l[i].fh):[];
 for(let k=0;k<R;k++){const q=1/tempo[k];for(let i=0;i<n;i++)hh[i]=H[i][k]*q;for(const i of frueh)fr[i]=frueher(basis,v.fr[i],v.l[i].fh,hh[i]);frei.set(v.kap);nx.set(v.nx);halte(v,hh,frei,nx,S,E);setze(v.folge,hh,fr,v.vor,frei,nx,S,E);
  for(let i=0;i<n;i++){const g=grp[i];if(g>=0&&E[i]>ende[g][k]){ende[g][k]=E[i];wer[g][k]=i}}}
 return{ende,wer,R}}

/* ==================== Features and fields ==================== */
fn({id:'termincheck',gr:G,name:'Deadline check',text:'Compares all open hours with your time: whether everything fits, which deadline is the tightest and what helps then.',from:'Motion, Microsoft Project',std:true,view:'termincheck',opts:[
 {id:'annahme',name:'Hours per step without an estimate',type:'num',min:0,max:40,step:.5,std:2,text:'All forecasts use this until you enter something yourself.'},
 {id:'aufholen',name:'Catch up on overdue steps within',type:'num',min:1,max:26,step:1,std:4,unit:'weeks'}]});
fn({id:'szenarien',gr:G,name:'What if',text:'Change hours, effort, start and single goals and see at once what it does to the whole plan. Nothing is applied until you say so.',from:'Jira Plans, Liquid Planner',std:true,view:'szenarien'});
fn({id:'prognose',gr:G,name:'Forecast',text:'Plays your plan through up to a thousand times and shows for each goal when it will probably be done and how good the chance of its target date is.',from:'ActionableAgile, FogBugz',std:true,view:'prognose',opts:[
 {id:'streu',name:'How far off estimates can be',type:'wahl',options:{klein:'A little: 0.9 to 1.4 times',mittel:'Usual: 0.75 to 2 times',gross:'A lot: 0.6 to 3 times'},std:'mittel',text:'Applies to steps without their own best and worst case.'},
 {id:'tempo',name:'Pace without data',type:'num',min:20,max:150,step:5,std:90,unit:'% of your hours'},
 {id:'quelle',name:'Pace comes from',type:'wahl',options:{auto:'your data, after four weeks',fest:'always the assumption'},std:'auto',text:'How much of your planned hours really goes into the plan.'},
 {id:'vorlauf',name:'Start a step no earlier than',type:'num',min:1,max:104,step:1,std:8,unit:'weeks before its deadline',text:'Applies to steps with a deadline but no start.'}]});
fn({id:'auslastung',gr:G,name:'Workload',text:'Hours per week or month against your time, stacked by area. Overfull periods are marked.',from:'Asana, Microsoft Project',std:true,view:'auslastung',opts:[{id:'grenze',name:'Counts as too full from',type:'num',min:50,max:200,step:5,std:100,unit:'% of your hours',text:'Up to half an hour above that does not count yet.'},
 {id:'verteilt',name:'Spread steps without a start over',type:'num',min:0,max:26,step:1,std:2,unit:'weeks before the deadline'}]});
fn({id:'glaetten',gr:G,name:'Level the workload',text:'Moves steps with slack from overfull weeks into free ones. You see every change first.',from:'Microsoft Project',std:true,needs:['auslastung'],opts:[
 {id:'weit',name:'Move by at most',type:'num',min:1,max:52,step:1,std:8,unit:'weeks'},{id:'vor',name:'Also bring steps forward',type:'bool',std:true}]});
fn({id:'autoplan',gr:G,name:'Auto-schedule',text:'Spreads open steps over your hours from today on. Predecessors, fixed dates and value count, and deadlines take priority.',from:'Motion, SkedPal, Reclaim',std:true,view:'autoplan',opts:[{id:'fuellen',name:'Fill at most',type:'num',min:30,max:100,step:5,std:80,unit:'% of your hours',text:'The rest is kept for the unexpected.'}]});
fn({id:'burnup',gr:G,name:'Planned and actual',text:'Planned against completed steps or hours, with a trend and the status of each goal in words.',from:'Jira, Linear',std:true,view:'sollist',opts:[{id:'wochen',name:'Trend from the last',type:'num',min:3,max:26,step:1,std:8,unit:'weeks'}]});
fn({id:'konflikte',gr:G,name:'Conflicts',text:'Finds dates that contradict each other and fixes them with one tap.',from:'Asana, Microsoft Project',std:true,view:'konflikte'});
fn({id:'abhaengig',gr:G,name:'Predecessors',text:'Set what has to be done first. The planner shows what is waiting, what becomes free and in which order things continue.',from:'Microsoft Project, Notion, ClickUp',std:true,view:'ablauf',opts:[{id:'frei',name:'Show “Now free” for',type:'num',min:1,max:30,step:1,std:5,unit:'days'}]});
fn({id:'kosten',gr:G,name:'Costs',text:'Expenses per month, quarter and year, and how much you have to save each month until then.',from:'YNAB',std:true,view:'kosten',opts:[
 {id:'da',name:'Already saved',type:'num',min:0,max:1e6,step:10,std:0,unit:'€'},{id:'gross',name:'Large expense from',type:'num',min:1,max:1e6,step:10,std:300,unit:'€'}]});
fn({id:'countdown',gr:G,name:'Milestones',text:'Goals and stages by deadline, with the days and working hours until then and whether they are enough.',from:'TickTick, Notion',view:'countdown'});
fn({id:'kritisch',gr:G,name:'Critical path',text:'Shows which steps have no slack: in the deadline check, as a column and in the timeline.',from:'Microsoft Project',opts:[{id:'grenze',name:'Critical up to',type:'num',min:0,max:60,step:1,std:2,unit:'days of slack'}]});
fn({id:'rueckwaerts',gr:G,name:'Latest start',text:'Counts back from the deadline to show when you have to start a step at the latest.',from:'Microsoft Project, Things',opts:[{id:'vorher',name:'“Start now” reminder',type:'num',min:0,max:60,step:1,std:7,unit:'days before'}]});
fn({id:'basis',gr:G,name:'Freeze a snapshot',text:'Records all dates and later shows what has moved since then, also in the timeline.',from:'Microsoft Project, Smartsheet',view:'planstand'});
fn({id:'kalibrierung',gr:G,name:'Better estimates',text:'Compares tracked with estimated time and adjusts your open estimates to match.',from:'FogBugz',needs:['timer'],view:'schaetzung',opts:[{id:'ab',name:'Starts from',type:'num',min:3,max:50,step:1,std:6,unit:'completed steps with time'}]});

P.field({id:'dp',fn:'abhaengig',type:'ids',sec:'Predecessors',name:'Must be done first',help:'Ready to start once the selected ones are done. A whole stage or a goal works too.',col:true,xl:'Predecessors'});
P.field({id:'fix',type:'bool',wide:true,sec:'Planning',name:'Date is fixed',help:'Automatic scheduling never moves it.',col:true,xl:'Fixed date'});
const nurSchritt=x=>!x.id||!!x.p&&!P.kids(x.id).length;
P.field({id:'h1',type:'num',min:0,max:5000,step:.5,sec:'Planning',name:'Hours if it goes well',nur:nurSchritt,xl:'Hours best case'});
P.field({id:'h2',type:'num',min:0,max:5000,step:.5,sec:'Planning',name:'Hours if it goes badly',nur:nurSchritt,xl:'Hours worst case'});
/* These three fields serve several features. They are there as long as one of them is on. */
for(const[f,l]of[['fix',['autoplan','glaetten','szenarien','konflikte']],['h1',['prognose','szenarien']],['h2',['prognose','szenarien']]])Object.defineProperty(P.FELD[f],'fn',{get:()=>l.find(on)||l[0],enumerable:true,configurable:true});
P.hook('pruefen','',x=>x.h1&&x.h2&&+x.h1>+x.h2?'The hours for the good case are more than for the bad one. Please swap them.':x.h&&x.h1&&+x.h1>+x.h?'The good case takes more hours than your estimate. Please change one of the numbers.':x.h&&x.h2&&+x.h2<+x.h?'The bad case takes fewer hours than your estimate. Please change one of the numbers.':'');

/* ==================== The plan as a calculation ==================== */
const{kids,anc,desc,root,done,parked,late}=P;
const dpl=x=>x.dp?String(x.dp).split(' ').filter(Boolean):[];
/* Free hours per day from today on, and cumulated */
const kapaz=()=>memo('st-kap',()=>{const t0=nr(today());return Float64Array.from({length:LANG},(_,d)=>{const x=+P.s.stundenAm(dat(t0+d));return x>0&&isFinite(x)?Math.min(24,x):0})});
const summe=k=>{const r=new Float64Array(k.length+1);for(let d=0;d<k.length;d++)r[d+1]=r[d]+k[d];return r};
const kumul=()=>memo('st-kum',()=>summe(kapaz()));
/* Hours per week on average over the next year. This way your own weekdays and days off count too. */
const woche=()=>memo('st-wo',()=>Math.round(kumul()[364]/52*10)/10);
/* The same average without rounding, so a lever is exact even with few hours */
const wocheG=()=>{const g=kumul()[364]/52;return Math.abs(g-woche())<1e-6?woche():g};
/* The next 52 weeks sorted by their hours. The middle one is the typical week, days off carry no weight there. */
const wochen=()=>memo('st-wn',()=>{const k=kumul();return Array.from({length:52},(_,i)=>k[i*7+7]-k[i*7]).sort((a,b)=>a-b)}),schwankt=()=>wochen()[51]-wochen()[0]>.05;
/* No hours set at all: Then no end can be calculated, and every date would be made up */
const keineStd=()=>kumul()[LANG]<.01;
/* All open steps with hours, inherited dates and predecessors. Counting goes from top to bottom, so no cycle can arise. */
function lage(){return memo('st-lage',()=>{
 const T=today(),t0=nr(T),mitDp=on('abhaengig'),erf=P.s.minuten(null,'2000-01-01',T)>0,an=opt('termincheck.annahme'),fk={},tag=v=>v?nr(v)-t0:null,L={T,t0,l:[],park:[],ziele:[],gr:new Map(),ohne:0,erf:false,fk:false};
 const geh=(x,z,es,ee,dp,ef)=>{for(const k of kids(x.id)){if(k.st==='geparkt')continue;const kd=mitDp&&k.dp?[...dp,...dpl(k)]:dp;
  if(kids(k.id).length){const s=tag(k.s);geh(k,z,s===null?es:es===null?s:Math.max(es,s),tag(k.e)??ee,kd,k.e?!!k.fix:ef);continue}
  z.n++;if(k.st==='fertig'){z.d++;continue}
  const f=fk[z.b]??=+P.s.faktor(z.b)||1,voll=k.h>0?k.h*f:an,m=erf?(+P.s.minuten(k.id,'2000-01-01',T)||0)/60:0;if(m)L.erf=true;if(f!==1&&k.h>0)L.fk=true;
  const y={x:k,id:k.id,z:z.i,h:Math.max(voll*.1,voll-m),voll,ohne:!(k.h>0),s:tag(k.s),e:tag(k.e),es,ee,ef,dp:kd};(z.park?L.park:L.l).push(y);z.off.push(y);if(y.ohne&&!z.park)L.ohne++}};
 for(const g of kids('')){const z={i:L.ziele.length,id:g.id,x:g,b:P.area(g),park:g.st==='geparkt',n:0,d:0,off:[],soll:tag(g.e),fest:!!(g.e&&g.fix)};L.ziele.push(z);geh(g,z,tag(g.s),tag(g.e),mitDp?dpl(g):[],z.fest);
  if(z.soll===null){let m=null;for(const y of z.off){const e=y.e??y.ee;if(e!==null&&(m===null||e>m))m=e}z.soll=m;z.aus=true}}
 /* References to whole stages or goals: done when all open steps in them are done */
 if(mitDp)for(const y of[...L.l,...L.park])if(y.dp.length)y.dp=[...new Set(y.dp)].map(i=>{const v=it(i);if(!v||!kids(i).length)return i;if(!L.gr.has(i))L.gr.set(i,P.leaves(v).filter(k=>k.st!=='fertig').map(k=>k.id));return'§'+i});
 return L})}
/* Levers of a scenario. LEER is the plan as it is.
   Only the Mission Board uses more: gew days per place in rei (0 or missing: strictly in order), um {step or stage: goal it moves to}, warte [[goal, goal it waits for]], teil {goal: % of its effort that is left}. */
const LEER=Object.freeze({std:0,auf:100,sp:0,park:[],da:[],ver:{},rei:[]});
/* In which order the hours are given out: that of the scenario, otherwise the priorities of the Mission Board, otherwise by deadline */
const folgeVon=z=>{const b=z.rei.length?{ids:z.rei,tage:z.gew||0}:P.s.reihe()||{ids:[],tage:0};return{...b,art:!b.ids.length?'frist':b.tage?'misch':'rang'}};
const eigen=(o,k)=>Object.hasOwn(o,k)?o[k]:0;
/* Effective deadline: The next seven days count as a whole week, overdue steps should be caught up within a few weeks. The decimal part keeps the order. */
const wirkFrist=(e,auf)=>e===null?Infinity:e<0?auf+clamp(e+3000,0,2999)/1e4:e<=6?6+e/100:e;
const nrT=(v,L)=>v?nr(v)-L.t0:null;
/* A step as if it, or the stage it is in, belonged to another goal: only what it inherits changes */
function versetzt(s,um,zi,L){const w=[s.x,...anc(s.x)],i=w.findIndex(x=>Object.hasOwn(um,x.id)),g=i<0?null:zi.get(um[w[i].id]);if(!g||g.i===s.z)return s;
 let es=nrT(g.x.s,L),ee=nrT(g.x.e,L),ef=g.fest;const ueber=w.slice(1,i+1).reverse(),dp=on('abhaengig')?[g.x,...ueber,s.x].flatMap(dpl):[];
 for(const k of ueber){const a=nrT(k.s,L);es=a===null?es:es===null?a:Math.max(es,a);if(k.e){ee=nrT(k.e,L);ef=!!k.fix}}return{...s,z:g.i,es,ee,ef,dp:[...new Set(dp)].map(i=>L.gr.has(i)?'§'+i:i)}}
/* sofort: only entered starts count. The deadline check calculates this way because it wants to know whether it works at all. Otherwise a step only starts a few weeks before its deadline.
   If the levers make it take longer (ex), it starts accordingly earlier. The slack before the deadline stays the same, otherwise a goal with fewer hours would be done earlier. */
function aufgaben(z=LEER,sofort=false){
 const L=lage(),park=new Set(z.park),da=new Set(z.da),vorl=opt('prognose.vorlauf')*7,auf=opt('termincheck.aufholen')*7-1,jetzt=(woche()||1)/7,schn=z.std?z.std/7:jetzt,folge=folgeVon(z).ids,rang=new Map(folge.map((g,i)=>[g,i])),um=z.um||{},zi=z.um?new Map(L.ziele.map(g=>[g.id,g])):null,wart=new Map(),[sa,sc]={klein:[.9,1.4],mittel:[.75,2],gross:[.6,3]}[opt('prognose.streu')],l=[],y=[],st=[],grp=[],gz=[];
 for(const[b,a]of z.warte||[])wart.set(b,[...(wart.get(b)||[]),a]);
 for(const s0 of da.size||z.um?[...L.l,...L.park]:L.l){const s=zi?versetzt(s0,um,zi,L):s0,g=L.ziele[s.z];if(park.has(g.id)||g.park&&!da.has(g.id))continue;
  const halt=!!s.x.fix&&s.e!==null,fest=halt&&s.e>=0,v=halt?0:eigen(z.ver,g.id)*7,hh=s.h*z.auf/100*(z.teil?eigen(z.teil,g.id)||100:100)/100,e=s.e===null?null:s.e+v,fr=e??(s.ee===null?null:s.ee+(s.ef?0:v));let a=0,fh=0,ex=0;
  if(s.x.st!=='laeuft'){if(s.s!==null&&!(s.e!==null&&s.s>s.e))a=fh=s.s+v;else{if(s.es!==null&&!(s.e!==null&&s.es>s.e))a=fh=s.es+v;if(e!==null&&!sofort){const t=s.h/jetzt;a=Math.max(a,e-Math.max(vorl,Math.ceil(t*1.5)));ex=+(hh/schn>t+1e-9)}}}
  l.push({id:s.id,h:hh,fr:Math.max(0,a),fh:Math.max(0,fh),ex,fd:wirkFrist(fr,auf),dp:wart.has(g.id)?[...s.dp,...wart.get(g.id).map(a=>'§§'+a)]:s.dp,w:0,rg:rang.get(g.id)??folge.length,fest,fs:fest&&s.s!==null&&s.s<=s.e?s.s:OHNE,fe:e??0});
  y.push(s);grp.push(s.z);const x=s.x,m=x.h>0?x.h:0;
  st.push(s.ohne?{a:hh*.5,m:hh,c:hh*3}:{a:hh*(x.h1>0&&x.h1<=m?x.h1/m:sa),m:hh,c:hh*(x.h2>=m?x.h2/m:sc)})}
 if(wart.size)for(const a of new Set([...wart.values()].flat())){l.push({id:'§§'+a,h:0,fr:0,fd:Infinity,dp:y.filter((_,i)=>L.ziele[grp[i]].id===a).map(s=>s.id),w:0,rg:1e9,fest:false,fs:OHNE,fe:0});gz.push([-1,{a:0,m:0,c:0}])}
 for(const[g,s]of gz){grp.push(g);st.push(s)}
 for(const[i,d]of L.gr){l.push({id:'§'+i,h:0,fr:0,fd:Infinity,dp:!zi?d:it(i)?.p?d.filter(k=>!Object.hasOwn(um,k)):y.filter((_,k)=>L.ziele[grp[k]]?.id===i).map(s=>s.id),w:0,rg:1e9,fest:false,fs:OHNE,fe:0});grp.push(-1);st.push({a:0,m:0,c:0})}
 /* A goal without a date of its own ends with its last step */
 let soll=null;if(zi){soll=new Map();y.forEach((s,i)=>{const g=L.ziele[grp[i]],e=s.e??s.ee;if(g.aus&&e!==null&&e>(soll.get(g.i)??-Infinity))soll.set(g.i,e)})}
 return{l,y,st,grp,soll}}
/* Hours per day in a scenario */
function kapSz(z){const k=kapaz(),w=wocheG(),f=z.std?w?z.std/w:0:1,a=z.sp*7;if(f===1&&!a)return k;return Float64Array.from(k,(x,d)=>d<a?0:Math.min(24,f?x*f:z.std/7))}
/* The plan as it is, calculated once without chance: forwards, as early as possible, and backwards from the deadline */
const grund=()=>memo('st-grund',()=>{const A=aufgaben(LEER,true),v=ruest(A.l,kapaz()),r=lauf(v),ix=new Map();A.y.forEach((y,i)=>ix.set(y.id,i));return{...A,v,r,ix,q:rueck(v,r.rest,r.S)}});

/* ---------- Pace: how much of the planned hours really arrives ---------- */
const tempo=()=>memo('st-tempo',()=>{
 const an={q:'annahme',l:null,f:opt('prognose.tempo')/100};if(opt('prognose.quelle')==='fest')return an;
 const mo=nr(montag(today())),wo=Array.from({length:12},(_,i)=>mo-84+i*7),frei=wo.map(w=>{let s=0;for(let i=0;i<7;i++)s+=Math.max(0,+P.s.stundenAm(dat(w+i))||0);return s});
 const werte=v=>{const a=v.findIndex(x=>x>0);if(a<0)return null;const l=[];for(let i=a;i<12;i++)if(frei[i]>0)l.push(clamp(v[i]/frei[i],0,2.5));return l.length>=4?l:null};
 const aus=(q,l)=>({q,l,f:clamp(sum(l)/l.length,.1,2.5)});
 const zeit=P.s.minuten(null,dat(mo-84),dat(mo-1))>0&&werte(wo.map(w=>(+P.s.minuten(null,dat(w),dat(w+6))||0)/60));if(zeit)return aus('zeit',zeit);
 const fe=wo.map(()=>0);let n=0;for(const x of P.steps())if(x.st==='fertig'&&x.d&&x.h>0){const w=Math.floor((nr(x.d)-mo+84)/7);if(w>=0&&w<12){fe[w]+=x.h;n++}}
 const sch=n>=6&&werte(fe);return sch?aus('schritte',sch):an});
/* One pace per run: drawn from your weeks so that their uncertainty is included */
const tempoR=R=>memo('st-tr'+R,()=>{const t=tempo(),z=wuerfel('tempo');return Array.from({length:R},()=>{if(!t.l)return Math.max(.1,dreieck(z(),t.f*.75,t.f,t.f*1.15));let s=0;for(let i=0;i<t.l.length;i++)s+=t.l[Math.floor(z()*t.l.length)];return clamp(s/t.l.length,.1,2.5)})});
const runden=n=>clamp(Math.round(150000/Math.max(1,n)),200,RUNDEN);

/* ---------- Hours spread over days by the entered dates ---------- */
/* With a start: over the whole period. Without a start: over the last weeks before the deadline, longer only if the step needs more hours. */
function fenster(s,e,h,kum){e=Math.min(e,LANG-1);if(s!==null)return[clamp(s,0,e),e];let a=e;const z=kum[e+1]-h;while(a>0&&kum[a]>z)a--;return[Math.max(0,Math.min(a,e+1-opt('auslastung.verteilt')*7)),e]}
function verteile(aus,kap,kum,h,s,e){if(!(h>0)||e<0)return null;const f=fenster(s,e,h,kum),[a,b]=f,g=kum[b+1]-kum[a];if(g>EPS)for(let d=a;d<=b;d++)aus[d]+=h*kap[d]/g;else aus[b]+=h;return f}
/* Period of a step in days: [start or null, end] */
const spanne=(s,v=0)=>{const w=s.x.fix?0:v;return[s.s!==null&&s.s<=s.e?s.s+w:null,s.e+w]};
function last(z=LEER,kap=kapaz()){
 const L=lage(),park=new Set(z.park),da=new Set(z.da),kum=kap===kapaz()?kumul():summe(kap),r={kap,kum,ar:{},ges:new Float64Array(LANG),bis:0,ueber:[],ohneT:[]};
 for(const s of da.size?[...L.l,...L.park]:L.l){const g=L.ziele[s.z];if(park.has(g.id)||g.park&&!da.has(g.id))continue;if(s.e===null){r.ohneT.push(s);continue}const[a,e]=spanne(s,eigen(z.ver,g.id)*7);if(e<0){r.ueber.push(s);continue}
  verteile(r.ar[g.b]=r.ar[g.b]||new Float64Array(LANG),kap,kum,s.h*z.auf/100,a,e);r.bis=Math.max(r.bis,Math.min(e,LANG-1))}
 for(const k in r.ar)for(let d=0;d<=r.bis;d++)r.ges[d]+=r.ar[k][d];return r}
const lastJetzt=()=>memo('st-last',()=>last());
/* Periods from today on: [{von,bis (days),t name,k short}] */
const zeitraeume=(per,n)=>memo('st-zr'+per+n,()=>{const t0=lage().t0,r=[];let v=dat(t0);for(let i=0;i<n;i++){const z=P.zr(per,v),a=Math.max(0,nr(z.von)-t0),b=nr(z.bis)-t0;if(a>=LANG)break;
 r.push({a,b:Math.min(b,LANG-1),v:z.von,t:per==='m'?P.fMon(z.von):`Week of ${fD(z.von)}`,k:per==='m'?MON[+z.von.slice(5,7)-1].slice(0,3)+(z.von.slice(5,7)==='01'||!i?' '+z.von.slice(2,4):''):fDk(z.von)});v=addD(z.bis,1)}return r});
const imZr=(v,z)=>{let s=0;for(let d=z.a;d<=z.b;d++)s+=v[d];return s};
const grenze=()=>opt('auslastung.grenze')/100;
const SPIEL=.5,zuVoll=(h,k)=>h>k*grenze()+SPIEL;
/* Overfull months: hours by deadline against available hours */
const volleMonate=r=>zeitraeume('m',72).filter(z=>z.a<=r.bis&&zuVoll(imZr(r.ges,z),r.kum[z.b+1]-r.kum[z.a]));

/* ---------- Calculate a scenario: end per goal, chance, overfull months ---------- */
const RC=()=>memo('st-rc',()=>new Map());
function rechne(z=LEER,R0=0){
 const c=RC(),key=JSON.stringify(z)+'|'+R0;if(c.has(key))return c.get(key);if(c.size>80)c.clear();
 const L=lage(),A=aufgaben(z),kap=kapSz(z),fo=folgeVon(z),v=ruest(A.l,kap,fo.art,fo.tage),R=R0||runden(A.l.length),la=last(z,kap),m=simuliere(v,A.st,tempoR(R),A.grp,L.ziele.length,A.l.some(x=>x.ex)?{k0:kumul(),k1:la.kum,f:100/z.auf}:null),r={z,R,m,A,ziele:[],la,voll:volleMonate(la)};
 const je=L.ziele.map(()=>({n:0,h:0,ohne:0}));A.y.forEach((y,i)=>{const j=je[A.grp[i]];j.n++;j.h+=A.l[i].h;j.ohne+=+y.ohne});
 for(const g of L.ziele){if(!je[g.i].n)continue;const e=m.ende[g.i].slice().sort(),ver=g.fest?0:eigen(z.ver,g.id)*7,s0=A.soll&&g.aus?A.soll.get(g.i)??null:g.soll,soll=s0===null?null:s0+ver,gr=soll===null?0:Math.max(soll,6);let k=0;if(soll!==null&&soll>=0)while(k<R&&e[k]<=gr)k++;
  const p50=e[Math.floor(R/2)],p85=e[Math.ceil(R*.85)-1],spaet=soll!==null&&(p50>gr||soll<0);r.ziele.push({...je[g.i],i:g.i,id:g.id,x:g.x,b:g.b,aus:g.aus,ver,soll,p50,p85,e,ch:soll===null?null:k/R*100,spaet,dif:soll===null?null:spaet?p50-soll:Math.min(0,p50-soll)})}
 const mit=r.ziele.filter(g=>g.soll!==null),sp=mit.filter(g=>g.spaet);
 r.mit=mit.length;r.gut=mit.length-sp.length;r.max=sp.length?Math.max(...sp.map(g=>g.dif)):0;r.nie=sp.some(g=>g.p50>=LANG);r.tage=sum(sp,g=>g.dif);r.ch=mit.length?sum(mit,g=>g.ch)/mit.length:null;r.von=new Map(r.ziele.map(g=>[g.id,g]));
 c.set(key,r);return r}

/* The same runs seen from the single step: for each one the end in every run, sorted. Predecessors, hours per day, pace and how far estimates can be off are all in it.
   ab(tage) tells in which share of the runs the step is done only after its deadline plus so many days. As everywhere here, the next seven days count as one week. */
const jeSchritt=(z=LEER)=>{const c=memo('st-js',()=>new Map()),key=JSON.stringify(z);if(!c.has(key)){if(c.size>24)c.clear();c.set(key,jeSchritt0(z))}return c.get(key)};
const jeSchritt0=z=>{const A=aufgaben(z),n=A.y.length,M=new Map();if(!n||keineStd()&&!z.std)return M;const fo=folgeVon(z),R=clamp(Math.round(6e4/n),80,300),v=ruest(A.l,kapSz(z),fo.art,fo.tage),m=simuliere(v,A.st,tempoR(R),A.l.map((_,i)=>i<n?i:-1),n,null);
 A.y.forEach((y,i)=>{const e=m.ende[i].sort(),f0=y.e??y.ee,f=f0===null?null:f0+(y.x.fix?0:eigen(z.ver,lage().ziele[A.grp[i]].id)*7);M.set(y.id,{frist:f,R,p50:e[R>>1],ab(tage=0){if(f===null||f+tage<0)return f===null?null:1;const g=Math.max(f+tage,6);let k=0;while(k<R&&e[k]<=g)k++;return 1-k/R}})});return M};

/* ==================== Shared parts ==================== */
const tg=n=>n===null||n>=LANG?'':dat(lage().t0+n);
const dt=n=>n>=LANG?'in more than ten years':fD(tg(n)),fertigT=n=>n>=LANG?'will probably take more than ten years':`done around ${dt(n)}`;
/* Duration in words, rounded from three weeks on */
const dau=n=>{n=Math.abs(Math.round(n));return n<21?pl(n,'day','days'):n<140?pl(Math.round(n/7),'week','weeks'):n<700?pl(Math.round(n/30.44),'month','months'):fN(n/365.25)+' years'};
/* Whole numbers from 20 hours on: An estimate does not justify more precision */
const rdH=n=>Math.abs(n)>=20?Math.round(n):Math.round(n*10)/10,std=n=>fN(rdH(n))+'\u00a0h',stdT=n=>pl(rdH(n),'hour','hours');
const wort=n=>['none','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'][n]||fN(n);
const chT=c=>c>=99.5?'almost certain':c>=85?'very likely':c>=70?'likely':c>=50?'probably':c>=30?'probably not':c>=5?'unlikely':'hardly possible';
const ort=x=>anc(x).map(a=>a.t).reverse().join(', ');
const mobil=()=>matchMedia('(max-width:760px)').matches;
const rwAus=()=>P.rw?'':h` disabled`;
/* Is the number of hours the simple number per week, or does it come from weekdays and days off? */
const einfach=()=>Math.abs(woche()-P.cap)<.15&&!(on('kapazitaet')&&rec('o/std'));
/* If the hours come from the weekdays, this button leads to where they are set */
const stdOrt=()=>{const f=P.FN.kapazitaet;return!einfach()&&f&&f.go&&on('kapazitaet')&&P.rw?f:null},stdKnopf=(kl='')=>{const f=stdOrt();return f?h`<button type="button" class="b${kl}" data-act="${f.go}">${f.goName||'Set hours'}</button>`:''};

/* The one sentence above every calculation: What was it based on? */
function satz({tempo:mitT,nach=''}={}){
 if(keineStd()){const f=stdOrt();return h`<p class="st-satz"><b class="late">No hours are set for your plan.</b> Without them, there is no way to tell when anything will be done.${P.rw?h` <button type="button" class="lnk" data-act="${f?f.go:'st.ann'}">${f&&f.goName||'Change assumptions'}</button>`:''}</p>`}
 const n=lage().ohne,t=mitT&&tempo(),teile=[h`${stdT(woche())} a week${schwankt()?' on average':''}`];
 if(t)teile.push(t.q==='zeit'?h`your pace (${fP(t.f*100)} of those hours, measured over ${wort(t.l.length)} weeks)`:t.q==='schritte'?h`your pace (${fP(t.f*100)} of those hours, from steps completed in ${wort(t.l.length)} weeks)`:h`a pace of ${fP(t.f*100)}${opt('prognose.quelle')==='fest'?'':' (assumed until there are four weeks of data)'}`);
 /* The period belongs to the link, otherwise it slips onto the next line alone */
 if(n)teile.push(h`${stdT(opt('termincheck.annahme'))} for ${n===1?'the one':'each of the'} <span class="st-nw"><button type="button" class="lnk" data-act="st.ohne">${n===1?'step':n+' steps'} without an estimate</button>.</span>`);
 const p=h`<p class="mut st-satz">Based on ${teile.map((x,i)=>h`${i?i===teile.length-1?' and ':', ':''}${x}`)}${n?'':'.'}${lage().erf?' Tracked time is already subtracted.':''}${lage().fk?' How far your estimates have been off so far is included.':''}${nach?h` ${nach}`:''}${P.rw?h` <button type="button" class="lnk" data-act="st.ann">Change assumptions</button>`:''}</p>`;
 /* On the phone one line is enough, the rest unfolds */
 return P.schmal()?h`<details class="st-gr" data-auf="st-gr"${P.auf('st-gr')}><summary>Based on ${teile[0]}</summary>${p}</details>`:p}
const ANN=['termincheck.annahme','termincheck.aufholen','prognose.vorlauf','prognose.quelle','prognose.tempo','prognose.streu','auslastung.grenze'];
async function annahmen(){
 const f=ANN.map(k=>{const[i,o]=k.split('.'),d=P.FN[i].opts.find(z=>z.id===o);return{...d,id:o,help:d.text,key:k,pflicht:d.type==='wahl'}}),vor=Object.fromEntries(f.map(z=>[z.id,opt(z.key)]));
 const w=await form({title:'Assumptions for all calculations',text:einfach()?'':`Your hours per week come from your weekdays and days off.${stdOrt()?` You change them in Features under “${stdOrt().name}”.`:''}`,fields:[...(einfach()?[{id:'cap',name:'Hours per week for your plan',type:'num',min:1,max:80,step:.5,pflicht:true}]:[]),...f],values:{cap:P.cap,...vor},ok:'Apply'});
 if(!w)return;const neu={};for(const z of f){const v=w[z.id]===''?z.std:w[z.id];if(String(v)!==String(vor[z.id]))neu[z.key]=v}
 const c=w.cap&&w.cap!==P.cap;if(Object.keys(neu).length)P.setFn(neu,'Assumptions changed');if(c){P.setCap(w.cap);if(!Object.keys(neu).length)toast('Hours per week changed')}}
act('st.ann',annahmen);

/* If a button disappears through its own effect or gets disabled, focus moves to a sensible neighbor instead of getting lost */
let fokZiel=null;const fokWeg=()=>{const a=document.activeElement;return!a||a===document.body||a.matches('dialog')},fokNach=f=>{fokZiel=f},fokEsc=(a,id)=>`[data-act="${a}"][data-id="${CSS.escape(id)}"]:not(:disabled)`;
P.hook('draw','',()=>{const f=fokZiel;fokZiel=null;if(f&&fokWeg())f()?.focus({preventScroll:true})});

/* Names as links in the middle of a sentence. The comma belongs to the link, otherwise it slips onto the next line alone after long names. */
const namen=l=>l.map((x,i)=>h`<button type="button" class="lnk" data-ed="${x.id}">${x.t}${i<l.length-1?',':''}</button> `);

/* Go through steps without an estimate quickly */
const HS=[.5,1,2,4,8];
const ohneBlatt=()=>sheet({title:'Steps without an estimate',html:()=>{const l=lage().l.filter(y=>y.ohne).sort((a,b)=>(a.e??a.ee??1e9)-(b.e??b.ee??1e9));
 return l.length?h`<p class="mut mb">A rough guess is enough. Tap a number to enter the hours.</p>${l.slice(0,200).map(y=>h`<div class="st-os" style="${P.col(y.x)}"><span class="st-ot"><button type="button" class="ti" data-ed="${y.id}">${P.brk(y.x.t)}</button><small>${ort(y.x)}</small></span><span class="st-oh" role="group" aria-label="Hours for ${y.x.t}">${HS.map(n=>h`<button type="button" class="b klein" data-act="st.std" data-id="${y.id}" data-w="${n}"${rwAus()}>${n===.5?'½':n}</button>`)}<input class="f" type="number" min="0" step="0.5" inputmode="decimal" placeholder="h" aria-label="Other number of hours for ${y.x.t}" data-f="h" data-id="${y.id}"${rwAus()}></span></div>`)}${l.length>200?h`<p class="mut mt">The first 200 of ${l.length}.</p>`:''}`:h`<p>Every open step has an estimate.</p>`}});act('st.ohne',ohneBlatt);
act('st.std',b=>{const z=b.closest('.st-os'),n=(z?.nextElementSibling||z?.previousElementSibling)?.querySelector('[data-id]')?.dataset.id;if(n)fokNach(()=>$(`dialog[open] ${fokEsc('st.std',n)}[data-w="${+b.dataset.w}"]`));P.patch(b.dataset.id,{h:+b.dataset.w},'Hours entered')});

/* Preview: rows with a check mark. Nothing is saved until you apply, and then everything counts as one step for undo.
   zeilen [{aend:[[key,{field:value}],...], an, gr group, t title, unter, alt, neu, warn, x entry}] */
function vorschau({title,text='',zeilen,ok='Apply',label=n=>pl(n,'change','changes')+' applied',kopf=['Before','New'],leer='There is nothing to change here.',breit,danach,dazu=''}){
 const an=new Set(zeilen.map((z,i)=>z.an===false?-1:i).filter(i=>i>=0)),gr=[...new Set(zeilen.map(z=>z.gr||''))];
 const zahl=()=>an.size?`${ok} (${an.size})`:ok;
 const b=sheet({title,wide:true,html:h`${text?h`<p class="mb">${text}</p>`:''}${zeilen.length?gr.map((g,k)=>{const l=zeilen.map((z,i)=>[z,i]).filter(([z])=>(z.gr||'')===g);return h`<section class="st-vg${breit?' st-vb':''}">${g||l.length>3?h`<div class="row zw"><h3>${g||pl(l.length,'change','changes')}</h3>${l.length>2?h`<span class="row"><button type="button" class="lnk" data-act="st.vall" data-g="${k}" data-w="1">Select all</button><button type="button" class="lnk" data-act="st.vall" data-g="${k}" data-w="0">None</button></span>`:''}</div>`:''}
  <div class="st-vk" aria-hidden="true"><span></span><span></span><span>${kopf[0]}</span><span>${kopf[1]}</span></div>${l.map(([z,i])=>h`<label class="st-vz"${z.x?h` style="${P.col(z.x)}"`:''}><span class="ck"><input type="checkbox" data-chg="st.vz" data-i="${i}" data-g="${k}"${an.has(i)?h` checked`:''}></span><span class="st-vt">${z.t}${z.unter?h`<small>${z.unter}</small>`:''}${z.warn?h`<small class="late">${z.warn}</small>`:''}</span><span class="st-va"><i>${kopf[0]}: </i>${z.alt}</span><span class="st-vn"><i>${kopf[1]}: </i>${z.neu}</span></label>`)}</section>`}):h`<p>${leer}</p>`}
  <div class="row mt st-vf">${zeilen.length?h`<button type="button" class="b pri" data-act="st.vok"${an.size?'':h` disabled`}>${zahl()}</button>`:''}${dazu}<button type="button" class="b" data-act="blatt.zu">${zeilen.length?'Cancel':'Close'}</button></div>`});
 const knopf=()=>{const k=$('[data-act="st.vok"]',b.el);k.textContent=zahl();k.disabled=!an.size};
 b.el.vor={setz(i,w){w?an.add(i):an.delete(i);knopf()},alle(g,w){for(const e of $$(`[data-chg="st.vz"][data-g="${+g}"]`,b.el)){e.checked=w;w?an.add(+e.dataset.i):an.delete(+e.dataset.i)}knopf()},ok(){
  const l=zeilen.filter((_,i)=>an.has(i)),m=new Map();for(const z of l)for(const[k,p]of z.aend||[])m.set(k,{...(m.get(k)||{}),...p});
  const ops=[...m].flatMap(([k,p])=>k.includes('/')?[[k,{...(rec(k)||{}),...p}]]:it(k)?[[k,{...it(k),...p}]]:[]);b.close();const n=l.length;if(ops.length)save(ops,label(n,l));danach?.(l,ops.length)}};
 return b}
chg('st.vz',e=>e.closest('dialog').vor.setz(+e.dataset.i,e.checked));
act('st.vall',b=>b.closest('dialog').vor.alle(b.dataset.g,b.dataset.w==='1'));
act('st.vok',b=>b.closest('dialog').vor.ok());
/* Row of a preview for a new deadline. The start moves along if there is one. o.mit(a): stage or goal a extends too, a warning would be wrong. */
const terminZeile=(x,e,o={})=>{const p={e};if(o.s!==undefined)p.s=o.s;else if(x.s)p.s=x.e&&x.s<=x.e?addD(x.s,diffD(x.e,e)):x.s>e?e:x.s;
 const grz=anc(x).find(a=>a.e&&e>a.e&&!(x.e>a.e)&&!o.mit?.(a));
 return{x,t:x.t,unter:ort(x),alt:x.e?fD(x.e):'no deadline',neu:p.s&&p.s!==x.s&&o.s!==undefined?`${fD(p.s)} to ${fD(e)}`:fD(e),aend:[[x.id,p]],warn:grz?`This is after the end of “${grz.t}” on ${fD(grz.e)}${grz.fix?', and that date is fixed':''}.`:''}};

/* A step as a row with a check mark, a number on the right and the deadline below it */
const zeile=(x,wert)=>P.row(x,{wo:true,due:false,nach:h`<span class="st-re"><b>${wert}</b>${x.e?h`<small class="${late(x)?'late':''}">${late(x)?'overdue, ':''}${fD(x.e)}</small>`:''}</span>`});
/* Status word with color. The word carries the meaning, the color only helps. */
const mark=(t,art,tip)=>h`<span class="mk${art==='gut'?' gutt':art==='schlecht'?' warnt':''}"${tip?h` data-tip="${tip}"`:''}>${t}</span>`;
const mehr=(key,titel,inhalt,offen)=>h`<details class="mt" data-auf="${key}"${P.auf(key,offen)}><summary>${titel}</summary>${inhalt}</details>`;
/* Link to another view of this module, only if it is on */
const hin=(f,v,t,kl='b klein')=>on(f)?h`<button type="button" class="${kl}" data-v="${v}">${t}</button>`:'';
const keinPlan=()=>P.empty(P.items().length?'There is no open step. Add a step to a goal, then the planner can work with it.':'Your plan is still empty. Create a goal with a few steps, then the planner can work with them.',h`<div class="row"><button type="button" class="b pri" data-act="st.neu"${rwAus()}>${P.items().length?'New entry':'Create your first goal'}</button>${P.items().length?h`<button type="button" class="b" data-v="ziele">View goals</button>`:''}</div>`);
act('st.neu',()=>P.erstes());

/* ==================== Deadline check ==================== */
/* All steps with a deadline, sorted by it, hours cumulated, against the hours until that day.
   Earliest deadline first keeps the longest delay as short as possible: What is missing here is missing in any order.
   Even if it is enough overall it can still jam, because steps may only start from an entered day on. luecke finds that. */
const check=()=>memo('st-check',()=>{
 const{l,y,v,r}=grund(),kum=kumul(),mit=[],ohneT=[],p=[];y.forEach((s,i)=>v.fd[i]<Infinity?mit.push({s,i,f:Math.min(LANG-1,Math.floor(v.fd[i])),h:l[i].h}):ohneT.push(s));mit.sort((a,b)=>v.fd[a.i]-v.fd[b.i]||a.i-b.i);
 let bed=0;for(const z of mit){bed+=z.h;let q=p[p.length-1];if(!q||q.d!==z.f)p.push(q={d:z.f,l:[],hat:kum[z.f+1]});q.l.push(z);q.bed=bed;q.luft=q.hat-bed;q.q=q.hat>0?bed/q.hat:bed>0?9:0}
 const spaet=mit.map(z=>({...z,E:r.E[z.i],tage:Math.min(LANG,r.E[z.i])-Math.floor(l[z.i].fd)})).filter(z=>z.tage>0),fehlt=p.length?Math.max(0,-Math.min(...p.map(q=>q.luft))):0,mq=p.length?Math.max(...p.map(q=>q.q)):0;
 const eng=!p.length?null:fehlt>SPIEL?p.reduce((a,b)=>b.luft<a.luft?b:a):p.reduce((a,b)=>b.q>a.q?b:a),ueber=y.filter(s=>s.e!==null&&s.e<0),g=eng&&!(fehlt>SPIEL)?luecke(v,kum):null,lu=g&&g.h>SPIEL?g:null;
 return{p,mit,ohneT,spaet,fehlt:fehlt>SPIEL?fehlt:0,mq,eng,lu,ueber,art:!eng?'leer':fehlt>SPIEL?'fehlt':lu?'beginn':mq>=.9?'knapp':'passt',max:spaet.length?Math.max(...spaet.map(z=>z.tage)):0,nie:spaet.some(z=>r.E[z.i]>=LANG),voll:volleMonate(lastJetzt())}});
/* Is there enough time until this day if everything due before it should also get done? */
const bisDahin=d=>{const p=check().p,k=kumul();let q=null;for(const z of p){if(z.d>d)break;q=z}const hat=k[clamp(Math.max(d,6),0,LANG-1)+1],bed=q?q.bed:0;return{hat,bed,luft:hat-bed,q:hat>0?bed/hat:bed>0?9:0}};
const reicht=z=>z.luft<-SPIEL?[`${std(-z.luft)} short`,'schlecht']:z.q>=.9?['tight','']:['enough','gut'];
/* Time account: needed against available hours in one bar. Whatever goes past the mark is missing. */
const konto=(bed,hat,text)=>{const m=Math.max(bed,hat,.01),a=Math.min(bed,hat)/m*100,f=Math.max(0,bed-hat)/m*100;return h`<div class="st-ko" role="img" aria-label="${text||`${stdT(bed)} needed, ${stdT(hat)} available`}"><i style="width:${Math.round(a*10)/10}%"></i>${f>.2?h`<em style="width:${Math.round(f*10)/10}%"></em>`:''}<u style="left:${Math.round(hat/m*1000)/10}%"></u></div>`};
const URT={leer:'There is no deadline to check against yet.',fehlt:'Not everything fits.',beginn:'There are enough hours, but some things start too late.',knapp:'It fits, but only just.',passt:'Everything fits.'};
function urteil(){
 const c=check(),e=c.eng,l=c.lu;if(!e)return h`${pl(c.ohneT.length,'open step has','open steps have')} no deadline.`;const d=fD(tg(e.d));
 return c.art==='fehlt'&&keineStd()?h`You need ${stdT(e.bed)} by ${d}, but none are planned.`
 :c.art==='fehlt'?h`You need ${stdT(e.bed)} by ${d} and have ${stdT(e.hat)}. You are <b class="late">${stdT(c.fehlt)}</b> short${c.max?h`, which means ${c.nie?'more than':'up to'} ${dau(c.max)} of delay`:''}. A different order does not change that.`
 :l?h`From ${fD(tg(l.a))} to ${fD(tg(l.b))} you need ${stdT(l.bed)} and have ${stdT(l.hat)}. There would be time before that, but the start dates you entered do not allow it.`
 :h`The tightest point is ${d}: ${fP(e.q*100)} of your hours until then are taken, which leaves ${stdT(Math.max(0,e.luft))} free.`}
/* The time account for the verdict */
const urKonto=c=>c.eng?konto((c.lu||c.eng).bed,(c.lu||c.eng).hat):'';
/* Stages and goals that end too early for new deadlines extend to match. Fixed ones stay. ende(a): their end without this change. */
const elternZeilen=(neu,ende=a=>a.e)=>{const m=new Map();for(const[id,e]of neu){const x=it(id);if(x)for(const a of anc(x))if(a.e&&!a.fix&&e>ende(a)&&e>(m.get(a.id)||''))m.set(a.id,e)}return[...m].map(([id,e])=>{const a=it(id);return{x:a,t:a.t,unter:a.p?ort(a):'Goal',alt:fD(a.e),neu:fD(e),aend:[[id,{e}]],gr:'Stages and goals that extend to match'}})};
/* Rounded to the Sunday of the week: With few hours per week, a plan by weeks is more honest than one by days */
const wochenende=d=>{const n=lage().t0+d;return d+6-(n+3)%7};
/* Rounding never goes so far that it alone makes someone wait (m) or breaks the end of a stage or goal. w: days by which a scenario moves these ends */
const runde=(E,x,m=Infinity,w=0)=>{for(const a of anc(x))if(a.e){const d=nr(a.e)-lage().t0+(a.fix?0:w);if(d>=E)m=Math.min(m,d)}return Math.min(LANG-1,wochenende(E),Math.max(E,m))};
/* Who is waiting for step i? References through whole stages are resolved. */
const nachfolger=(v,n)=>{const f=i=>v.nach[i].flatMap(j=>j<n?[j]:f(j));return f};
/* New deadlines for everything that cannot be met with these tasks (from aufgaben) and hours. If another step starts before its predecessor will now be done, its start moves along.
   Steps without their own deadline push their stage or goal. ver(goal id): days by which a scenario moves the goal.
   Result: rows for the preview, at the end stages and goals that extend to match. */
function nachziehen({l:l0,y},kap,reihe='frist',ver=()=>0){
 const n=y.length,l=l0.slice(),zi=lage().ziele,wo=y.map(s=>ver(zi[s.z].id));let q;
 for(let mal=0;mal<6;mal++){const v=ruest(l,kap,reihe),r=lauf(v),nf=nachfolger(v,n);
  q=y.map((s,i)=>{const fest=!!s.x.fix&&s.e!==null,w=fest?0:wo[i],b=s.s!==null&&!(s.e!==null&&s.s>s.e)?s.s+w:null;
   return{x:s.x,fest,eig:s.e!==null,e:s.e===null?null:s.e+w,b,nb:b,S:r.S[i],E:r.E[i],spaet:!fest&&r.E[i]<LANG&&r.E[i]>Math.floor(l[i].fd),lauf:s.x.st==='laeuft'}});
  for(let k=v.o.length;k--;){const i=v.o[k],a=q[i];if(a?.spaet)a.e=runde(a.E,a.x,Math.min(Infinity,...nf(i).map(j=>q[j].b!==null&&!q[j].lauf?q[j].b:q[j].e??Infinity)),wo[i])}
  for(const i of v.o){const a=q[i];if(a?.spaet)for(const j of nf(i)){const c=q[j];if(c.b!==null&&!c.fest&&!c.lauf&&c.nb<a.e)c.nb=c.e===null?a.e:Math.min(a.e,c.e)}}
  /* The start of a stage or goal does not count while it is after the deadline. If it fits the new deadline, it counts again. Then calculate once more. */
  let neu=false;q.forEach((a,i)=>{const b=y[i].es===null?-1:y[i].es+wo[i];if(a.spaet&&a.eig&&a.b===null&&!a.lauf&&a.e>=b&&l[i].fr<b){l[i]={...l[i],fr:b};neu=true}});if(!neu)break}
 const zl=q.filter(a=>a.spaet&&a.eig||a.nb!==a.b).map(a=>{const{x}=a,neu=a.spaet&&a.eig,e=neu?tg(a.e):'',b=tg(neu?Math.min(a.nb??a.S,a.e):a.nb);
  return neu?terminZeile(x,e,{...(x.s?{s:b}:{}),mit:c=>!c.fix}):{x,t:x.t,unter:ort(x),alt:`Start ${fD(x.s)}`,neu:`Start ${fD(b)}`,aend:[[x.id,{s:b}]]}});
 const erg=[...zl.sort((a,b)=>(a.x.e||a.x.s).localeCompare(b.x.e||b.x.s)),...elternZeilen(q.filter(a=>a.spaet).map(a=>[a.x.id,tg(a.e)]),a=>addD(a.e,ver(root(a).id)))];
 /* What will not be done within ten years gets no suggestion. nie counts these steps. */
 erg.nie=q.filter(a=>!a.fest&&a.E>=LANG).length;return erg}
const nieT=n=>n?` ${pl(n,'step will','steps will')} not be done within ten years this way and ${n===1?'is':'are'} missing here. Shorten ${n===1?'it':'them'} or set ${n===1?'it':'them'} aside. Otherwise ${n===1?'it moves':'they move'} ahead of the others afterwards.`:'';
act('st.spaeter',()=>{const zl=nachziehen(grund(),kapaz());vorschau({title:'Later deadlines',text:`This is how late these steps get done with your hours if the earliest deadline always comes first. No other order makes the longest delay any shorter. Dates are rounded to the end of the week.${nieT(zl.nie)}`,zeilen:zl,label:n=>pl(n,'deadline','deadlines')+' moved',leer:zl.nie?'Nothing has to change for the others.':'No deadline has to change, or the ones affected are fixed.'})});
/* Whoever may only start after their latest start misses a deadline. The suggestion is exactly this latest start, also for stage and goal. */
act('st.frueher',()=>{
 const g=grund(),zl=[],el=new Map(),zeil=(x,b,gr)=>({x,t:x.t,unter:x.p?ort(x):'Goal',alt:`Start ${fD(x.s)}`,neu:`Start ${fD(b)}`,aend:[[x.id,{s:b}]],gr}),eig=s=>s.s!==null&&!(s.e!==null&&s.s>s.e);
 const ab=g.y.map((s,i)=>g.l[i].fest||s.x.st==='laeuft'||isNaN(g.q.LS[i])?null:Math.max(0,Math.floor(g.q.LS[i])));
 g.y.forEach((s,i)=>{if(ab[i]===null||g.l[i].fh<=ab[i])return;const b=tg(ab[i]);if(eig(s))zl.push(zeil(s.x,b));for(const a of anc(s.x))if(a.s>b&&!a.fix&&!(el.get(a.id)<=b))el.set(a.id,b)});
 /* A start of a stage or goal does not count while it is after the deadline of the step. If it moves forward it can count again, also the one of another level. So repeat until nothing changes. */
 for(let mal=0,neu=true;neu&&mal<50;mal++){neu=false;g.y.forEach((s,i)=>{if(ab[i]===null||ab[i]>=LANG||eig(s))return;const l=anc(s.x).map(a=>[a,el.get(a.id)||a.s]).filter(([,b])=>b),b=tg(ab[i]),es=l.reduce((m,[,c])=>c>m?c:m,'');if(es<=b||s.e!==null&&es>tg(Math.max(0,s.e)))return;for(const[a,c]of l)if(c>b&&!a.fix){el.set(a.id,b);neu=true}})}
 vorschau({title:'Start earlier',text:'The latest start at which every deadline still holds. You can always start before that.',zeilen:[...zl.sort((a,b)=>a.x.s.localeCompare(b.x.s)),...[...el].map(([i,b])=>zeil(it(i),b,'Stages and goals that start earlier too'))],label:n=>`${pl(n,'start','starts')} moved earlier`,leer:'No start can move earlier because the dates involved are fixed.'})});
/* Largest steps until the tightest deadline, hours can be edited directly. The order stays while the sheet is open, otherwise the row would jump away while typing. */
act('st.gross',()=>{const e0=check().eng,ids=e0?check().mit.filter(z=>z.f<=e0.d).sort((a,b)=>b.h-a.h).slice(0,15).map(z=>z.s.id):[];sheet({title:'Less effort',wide:true,html:()=>{const c=check(),e=c.eng;if(!e)return h`<p>No step has a deadline.</p>`;const von=new Map(c.mit.map(z=>[z.s.id,z])),l=ids.map((i,n)=>[von.get(i),n]).filter(([z])=>z);
 return h`<p class="mb">${c.fehlt?h`You are <b>${stdT(c.fehlt)}</b> short by ${fD(tg(e.d))}.`:h`There is enough time until ${fD(tg(e.d))}, with ${stdT(Math.max(0,e.luft))} to spare.`} These are the largest steps before then. What can you make smaller, split or leave out?</p>${l.map(([{s},n])=>h`<div class="st-gz" style="${P.col(s.x)}"><span class="pt"></span><span class="st-ot"><button type="button" class="ti" data-ed="${s.id}">${P.brk(s.x.t)}</button><small>${[ort(s.x),s.h<s.voll-.05&&`${std(s.h)} left`].filter(Boolean).join(', ')}</small></span><span class="due">${s.x.e?fD(s.x.e):''}</span><label class="st-hi"><span class="vh">Hours for ${s.x.t}</span><input class="f" id="st-g-${n}" type="number" min="0" step="0.5" inputmode="decimal" value="${s.x.h||''}" placeholder="${fN(s.h)}" data-f="h" data-id="${s.id}"${rwAus()}> h</label></div>`)}`}})});
/* Steps until a day */
act('st.bis',b=>{const d=clamp(Math.round(+b.dataset.d)||0,0,LANG-1);sheet({title:'Until '+fD(tg(d)),wide:true,html:()=>{const z=bisDahin(d),l=check().mit.filter(m=>m.f<=d);return h`<p class="mb">${stdT(z.bed)} needed, ${stdT(z.hat)} available, ${z.luft<-SPIEL?h`<b class="late">${stdT(-z.luft)} short</b>`:h`${stdT(Math.max(0,z.luft))} free`}.</p>${konto(z.bed,z.hat)}<div class="mt">${l.slice(-150).reverse().map(m=>zeile(m.s.x,std(m.h)+(m.s.ohne?' assumed':'')))}${l.length>150?h`<p class="mut mt">The last 150 of ${l.length}.</p>`:''}</div>`}})});

/* Would every deadline hold with these levers? The same calculation as above, only with other hours or without a goal */
const gehtAuf=(z,spiel=SPIEL)=>{const k=kapSz(z),v=ruest(aufgaben(z,true).l,k);return luecke(v,summe(k)).h<=spiel};
const hilfe=()=>memo('st-hi',()=>{
 const c=check(),L=lage(),f=n=>gehtAuf({...LEER,std:n/2},1e-6);
 /* Smallest number of hours per week, in half hours, with which everything just fits, at most 80. The current one is not enough, otherwise nobody asks. 0 means: not even 80. */
 let a=Math.floor(woche()*2),b=160,W=0;if(a<b&&f(b)){while(b-a>1){const m=a+b>>1;if(f(m))b=m;else a=m}W=b/2}
 /* The smallest goal without which everything fits */
 const je=new Map();for(const z of c.mit)if(z.f<=c.eng.d)je.set(z.s.z,(je.get(z.s.z)||0)+z.h);const zl=[...je].map(([i,h])=>({g:L.ziele[i],h})).sort((p,q)=>q.h-p.h);
 return{W,zl,ohne:c.fehlt&&zl.length>1?zl.filter(z=>z.h>=c.fehlt-SPIEL).slice(-8).reverse().find(z=>gehtAuf({...LEER,park:[z.g.id]})):null}});
const helfer=c=>{
 const e=c.eng,{W,zl,ohne}=hilfe(),karten=[];
 if(c.lu)karten.push(h`<section class="tafel"><h3>Start earlier</h3><p>There is still free time before ${fD(tg(c.lu.a))}. If the start moves far enough forward, every deadline holds.</p><button type="button" class="b klein mt" data-act="st.frueher"${rwAus()}>View earlier start</button></section>`);
 karten.push(h`<section class="tafel"><h3>More hours</h3><p>${W?keineStd()?h`<b>${stdT(W)}</b> a week is enough for every deadline.`:h`<b>${stdT(W)}</b> a week instead of ${fN(woche())} is enough for every deadline${W>woche()*1.6?', but that is a lot more':''}.`:'More hours alone do not solve it, not even 80 a week.'}</p>${!W?'':on('szenarien')?h`<button type="button" class="b klein mt" data-act="st.sz" data-k="std" data-w="${W}">Try it</button>`:einfach()?h`<button type="button" class="b klein mt" data-act="st.ann">Change hours</button>`:stdOrt()?h`<div class="mt">${stdKnopf(' klein')}</div>`:''}</section>`);
 if(!keineStd()){if(c.spaet.length)karten.push(h`<section class="tafel"><h3>Later deadlines</h3><p><b>${pl(c.spaet.length,'step ends','steps end')}</b> after ${c.spaet.length===1?'its deadline':'their deadlines'}, ${c.spaet.length===1?'':'in the worst case '}${c.nie?'more than ':''}${dau(c.max)} late.</p><button type="button" class="b klein mt" data-act="st.spaeter"${rwAus()}>View new deadlines</button></section>`);
 if(c.fehlt){karten.push(h`<section class="tafel"><h3>Less effort</h3><p><b>${stdT(c.fehlt)}</b> less by ${fD(tg(e.d))}, for example by making steps smaller or leaving some out.</p><button type="button" class="b klein mt" data-act="st.gross">View the largest steps</button></section>`);
  const z=ohne||zl[0];if(z&&zl.length>1&&on('szenarien'))karten.push(h`<section class="tafel"><h3>Set a goal aside</h3><p>“${z.g.x.t}” needs <b>${stdT(z.h)}</b> by then${ohne?'. Without this goal, everything fits.':', more than any other goal. That alone is not enough, though.'}</p><button type="button" class="b klein mt" data-act="st.sz" data-k="park" data-w="${z.g.id}">Try it</button></section>`)}}
 return h`<h3 class="st-h">What helps</h3><div class="karten st-ka">${karten}</div>`};
function kontoBild(c){
 const e=c.eng,letzt=c.p[c.p.length-1].d,bis=Math.min(letzt,Math.max(e.d+42,182)),n=Math.min(40,Math.max(8,Math.ceil(bis/7))),k=kumul(),x=[],hat=[],bed=[];
 for(let i=0;i<=n;i++){const d=Math.round(bis*i/n);x.push(d);hat.push(Math.round(k[Math.max(d,6)+1]*10)/10);let b=0;for(const q of c.p){if(q.d>d)break;b=q.bed}bed.push(Math.round(b*10)/10)}
 return h`<h3 class="st-h">Needed and available</h3><p class="mut mb">As long as the “needed” line stays below “available”, you have enough time${c.lu?' overall. This chart does not take start dates into account':''}${bis<letzt?`. It shows the time until ${P.fMon(tg(bis))}. After that it does not get tighter`:''}.</p>${P.chart.line({id:'st-konto',x:x.map(d=>fDk(tg(d))+(bis>300?' '+tg(d).slice(2,4):'')),series:[{name:'needed',color:'var(--act)',v:bed},{name:'available',color:'var(--mut)',v:hat}],fmt:std,label:'Needed and available hours, added up from today on',h:200,kopf:'Until'})}`}
/* The tightest deadline per month */
const engTab=c=>{const m=new Map();for(const q of c.p){const k=tg(q.d).slice(0,7),a=m.get(k);if(!a||q.q>a.q)m.set(k,q)}const l=[...m].slice(0,S.stEng?60:12);
 return h`<h3 class="st-h">The tightest deadline of each month</h3><div class="scroll"><table class="tb st-tb st-mt"><thead><tr><th>Month</th><th>Until</th><th>Needed</th><th>Available</th><th>Free</th><th><span class="vh">As a bar</span></th></tr></thead><tbody>${l.map(([k,q])=>h`<tr${q===c.eng?h` class="st-hv"`:''}><th>${P.fMon(k+'-01')}</th><td data-l="Until"><button type="button" class="lnk" data-act="st.bis" data-d="${q.d}">${fDk(tg(q.d))}</button></td><td data-l="Needed">${std(q.bed)}</td><td data-l="Available">${std(q.hat)}</td><td data-l="Free">${q.luft<-SPIEL?h`<span class="late">−${std(-q.luft)}</span>`:std(Math.max(0,q.luft))}</td><td>${konto(q.bed,q.hat)}</td></tr>`)}</tbody></table></div>${m.size>12?h`<button type="button" class="b klein mt" data-act="st.eng">${S.stEng?'Show less':`Show all ${m.size} months`}</button>`:''}`};
act('st.eng',()=>{S.stEng=!S.stEng;keep();later()});
view({id:'termincheck',fn:'termincheck',gr:G,name:'Deadline check',html(){
 const L=lage(),kopf=h`<div class="kopf"><h2>Deadline check</h2>${L.l.length?h`<div class="row">${hin('szenarien','szenarien','What if','b')}</div>`:''}</div>`;if(!L.l.length)return h`${kopf}${keinPlan()}`;
 const c=check(),e=c.eng,uh=sum(c.ueber,s=>s.h),oh=sum(c.ohneT,s=>s.h);
 return h`${kopf}<section class="st-ur ${c.fehlt||c.lu?'schlecht':c.art==='passt'?'gut':''}"><p class="st-gr">${URT[c.art]}</p>${urKonto(c)}${e?h`<div class="st-kl"><span>${stdT((c.lu||e).bed)} needed</span><span>${stdT((c.lu||e).hat)} available ${c.lu?h`from ${fDk(tg(c.lu.a))} to ${fD(tg(c.lu.b))}`:h`until ${fD(tg(e.d))}`}</span></div>`:''}<p>${urteil()}</p></section>
 ${satz({nach:c.ueber.length?`You catch up on overdue steps within ${pl(opt('termincheck.aufholen'),'week','weeks')}.`:''})}
 ${c.fehlt||c.lu?helfer(c):''}
 ${c.voll.length||c.ueber.length||c.ohneT.length?h`<div class="karten mt">
 ${c.voll.length?h`<section class="tafel"><h3>${c.voll.length===1?'One month is too full':`${wort(c.voll.length)[0].toUpperCase()+wort(c.voll.length).slice(1)} months are too full`}</h3><p>${c.voll.slice(0,4).map(z=>z.t).join(', ')}${c.voll.length>4?` and ${c.voll.length-4} more`:''}. ${c.art==='fehlt'?'':'This only works out if you start earlier.'}</p><div class="row mt">${hin('auslastung','auslastung','View workload')}${on('glaetten')?h`<button type="button" class="b klein" data-act="st.glatt"${rwAus()}>Level out</button>`:''}</div></section>`:''}
 ${c.ueber.length?h`<section class="tafel"><h3>Overdue</h3><p>${pl(c.ueber.length,'step is','steps are')} overdue, ${stdT(uh)}${c.ueber.length>1?' in total':''}.</p><div class="row mt">${on('autoplan')?h`<button type="button" class="b klein" data-act="st.apfehlt">Reschedule</button>`:''}</div></section>`:''}
 ${c.ohneT.length?h`<section class="tafel"><h3>No deadline</h3><p>${pl(c.ohneT.length,'step has','steps have')} no deadline, not even through a stage or goal. The calculation above leaves out ${stdT(oh)}${c.ohneT.length>1?' in total':''}.</p><div class="row mt">${on('autoplan')?h`<button type="button" class="b klein" data-act="st.apfehlt">Schedule</button>`:''}</div></section>`:''}</div>`:''}
 ${on('kritisch')?kritTeil():''}${on('rueckwaerts')?rueckTeil():''}
 ${e?h`${kontoBild(c)}${engTab(c)}`:''}
 ${mehr('st-ch','How this is calculated',h`<div class="st-tx"><p>All open steps are sorted by deadline, across all goals. If a step has no deadline of its own, the one of its stage or goal applies. If another step has to wait for it, that step’s deadline applies if it is earlier.</p><p>Then the hours are added up and compared at each deadline with the hours you have until then. The next seven days count as a whole week because you can spread your hours freely within them.</p><p>Earliest deadline first is the best order if the longest delay should stay short. So “Not everything fits” really means that something has to change.</p><p>An entered start counts, also that of a stage or goal: Before that day, no work on these steps is planned, even if there is time.</p>${on('kritisch')?h`<p>The slack of a step is the time between “earliest done” and “latest done”. The first applies if you start right away and work by deadline. The second is the last day on which it and everything after it is still on time.</p>`:''}</div>`)}`}});
/* Preset a lever in the scenario and jump there */
act('st.sz',b=>{const z=szNeu(),{k,w}=b.dataset;if(k==='std')z.std=+w;else if(k==='auf')z.auf=+w;else if(k==='sp')z.sp=+w;else if(k==='park')z.park=[w];szSetz(z,'');b.closest('dialog')?.close();P.go('szenarien')});
P.slot('uebersicht','termincheck',()=>{const L=lage();if(!L.l.length)return'';const c=check(),e=c.eng;return h`<section class="tafel"><h3>Deadline check</h3><p><b>${URT[c.art]}</b></p>${urKonto(c)}<p class="mut mb">${urteil()}</p><button type="button" class="b klein" data-v="termincheck">Open deadline check</button></section>`});

/* ==================== What if ==================== */
const szNeu=()=>({std:0,auf:100,sp:0,park:[],da:[],ver:{},rei:[]});
const stdMax=()=>Math.max(40,Math.ceil(woche()*1.6/5)*5);
/* Levers from the device storage or a record: only known ones, only within limits, always in the same form */
function saub(r){
 const o=szNeu();if(!r||typeof r!=='object')return o;const L=lage().ziele,da=new Map(L.map(g=>[g.id,g])),w=woche(),lis=v=>[...new Set((Array.isArray(v)?v:String(v||'').slice(0,20000).split(' ')).filter(i=>da.has(i)))];
 o.std=clamp(Math.round((+r.std||0)*2)/2,0,80);if(Math.abs(o.std-w)<.05)o.std=0;o.auf=clamp(Math.round(+r.auf||100),25,300);o.sp=clamp(Math.round(+r.sp||0),0,52);
 o.park=lis(r.park).filter(i=>!da.get(i).park);o.da=lis(r.da).filter(i=>da.get(i).park);o.rei=lis(r.rei);
 let v=r.ver;if(typeof v==='string'){try{v=v.length<20000?JSON.parse(v):{}}catch(_){v={}}}
 if(v&&typeof v==='object')for(const g of L)if(Object.hasOwn(v,g.id)){const n=clamp(Math.round(+v[g.id]||0),-52,104);if(n)o.ver[g.id]=n}
 return o}
const gleich=(a,b)=>JSON.stringify(a)===JSON.stringify(b),istLeer=z=>gleich(z,LEER);
const sz=()=>saub(S.stSz);
function szSetz(z,id){if(!istLeer(sz())&&istLeer(z))S.stSzAlt=S.stSz;S.stSz=z;if(id!==undefined)S.stSzId=id;keep()}
const szenarien=()=>recs('s/').filter(r=>typeof r.t==='string'&&r.t).sort((a,b)=>String(a.d||'').localeCompare(String(b.d||''))||a.id.localeCompare(b.id));
const packe=z=>({std:z.std,auf:z.auf,sp:z.sp,park:z.park.join(' '),da:z.da.join(' '),ver:Object.keys(z.ver).length?JSON.stringify(z.ver):'',rei:z.rei.join(' ')});
const zt=id=>it(id)?`“${it(id).t}”`:'a goal',liste=l=>l.length>3?`${l.length} goals`:l.map(zt).join(', ').replace(/, ([^,]*)$/,' and $1');
/* Levers in words */
const worte=z=>[z.std&&`${fN(z.std)} instead of ${fN(woche())} hours per week`,z.auf!==100&&`${z.auf>100?`${z.auf-100}% more`:`${100-z.auf}% less`} effort`,z.sp&&`start in ${pl(z.sp,'week','weeks')}`,z.park.length&&`${liste(z.park)} set aside`,z.da.length&&`${liste(z.da)} included`,Object.keys(z.ver).length&&`${liste(Object.keys(z.ver))} moved`,z.rei.length&&'own order of goals'].filter(Boolean).map((t,i)=>i?t:t[0].toUpperCase()+t.slice(1));

const knapp=n=>dau(n).replace(/ (days?|weeks?|months?|years)$/,(_,x)=>' '+{d:'d',w:'wk',m:'mo',y:'y'}[x[0]]);
/* Key figures: value, difference from now and whether it is better or worse */
function szWerte(r,b,neu){
 const u=(n,bessereRichtung,t,kurz)=>({t:!neu?'':!n?'same as now':t(Math.abs(n),n>0),kurz:!neu||!n?'':(n>0?'+':'−')+kurz(Math.abs(n)),art:!n||!neu?'':n*bessereRichtung>0?'gut':'late'});
 const sp=r.mit-r.gut,spB=b.mit-b.gut,mehrW=(n,m,a,b)=>`${n} ${m?a:b}`;
 return[{id:'gut',n:'On time',k:'On time',w:r.mit?h`${r.gut}<small> of ${r.mit}</small>`:'none',tip:'How many goals will probably be done by their target date',...u(sp-spB,-1,(n,m)=>`${fN(n)} ${m?'more':'fewer'} late`,n=>fN(n)+' late')},
 {id:'max',n:'Longest delay',k:'Delay',w:r.max?h`<s class="lg">${r.nie?'over ':''}${dau(r.max)}</s><s class="sm">${r.nie?'over ':''}${knapp(r.max)}</s>`:'none',tip:'How far past its target date the most delayed goal ends',...u(Math.round(r.max)-Math.round(b.max),-1,(n,m)=>mehrW(dau(n),m,'longer','shorter'),knapp)},
 {id:'ch',n:'Average chance',k:'Chance',w:r.ch===null?'none':fP(r.ch),tip:'Average of the chances of all goals to meet their target date',...u(r.ch===null||b.ch===null?0:Math.round(r.ch)-Math.round(b.ch),1,(n,m)=>mehrW(pl(n,'point','points'),m,'higher','lower'),n=>fN(n))},
 {id:'voll',n:'Overfull months',k:'Overfull',w:String(r.voll.length),tip:'Months with more hours due by your deadlines than you have',...u(r.voll.length-b.voll.length,-1,(n,m)=>mehrW(fN(n),m,'more','fewer'),n=>fN(n))}]}
const szKpi=l=>l.map(k=>h`<div class="st-k" data-tip="${k.tip}"><span><s class="lg">${k.n}</s><s class="sm">${k.k}</s></span><b>${k.w}</b><em class="${k.art}"><s class="lg">${k.t}</s><s class="sm">${k.kurz||(k.t?'same':'')}</s></em></div>`);
/* Bars around the target date: left earlier, right too late, the line shows where the goal stands now */
const szSkala=b=>clamp(Math.ceil(Math.max(12,...b.ziele.filter(g=>g.spaet).map(g=>g.dif/7*1.15))),12,52);
const szPos=(n,sk)=>Math.round((50+clamp(n/7/sk,-1,1)*50)*10)/10;
function balken(g,b,sk){
 if(!g||g.dif===null)return h`<i class="st-nm"></i>`;const p=szPos(g.dif,sk),q=b&&b.dif!==null&&Math.abs(b.dif-g.dif)>=1?szPos(b.dif,sk):null;
 return h`<i class="st-nm"></i><i class="st-ba ${g.spaet?'spaet':'frueh'}${Math.abs(g.dif)/7>sk?' lang':''}" style="left:${Math.min(50,p)}%;width:${Math.max(.8,Math.abs(p-50))}%"></i>${q!==null?h`<u style="left:${q}%"></u>`:''}`}
const zuTermin=g=>g.dif===null?'no target date':g.spaet?`${g.p50>=LANG?'over ':''}${dau(g.dif)} late`:g.dif<-6?`${dau(g.dif)} to spare`:'just in time';
const szText=(g,b)=>{if(!g)return h`<b class="mut">set aside</b>`;const n=b?g.p50-b.p50:0;return h`<b class="${g.dif===null?'':g.spaet?'late':'gut'}">${zuTermin(g)}</b><small>${fertigT(g.p50)}${g.ch===null?'':h`, ${fP(g.ch)} chance`}${Math.abs(n)>=1?h`, <span class="${n<0?'gut':'late'}">${dau(n)} ${n<0?'earlier':'later'} than now</span>`:''}</small>`};
/* Fixed order of the rows so that nothing jumps while sliding: the most urgent by the current state on top */
function szZeilen(z){
 const b=rechne(),L=lage().ziele,von=b.von,da=L.filter(g=>g.off.length&&!g.park),s=g=>{const a=von.get(g.id);return!a||a.dif===null?-1e6+(a?a.p50/1e4:0):a.dif},l=[...da].sort((a,c)=>s(c)-s(a)||a.i-c.i);
 if(z.rei.length){const r=new Map(z.rei.map((i,k)=>[i,k]));l.sort((a,c)=>(r.get(a.id)??1e6)-(r.get(c.id)??1e6))}
 return[l,L.filter(g=>g.off.length&&g.park)]}

const HEB={std:{n:'Hours per week',min:1,step:.5,aus:v=>fN(v),jetzt:()=>woche(),t:v=>v===woche()?'same as now':`${fN(Math.abs(v-woche()))} ${v>woche()?'more':'less'} than now`},
 auf:{n:'Effort',min:50,max:200,step:5,aus:v=>v+'%',jetzt:()=>100,t:v=>v===100?'as estimated':v>100?`everything takes ${v-100}% longer`:`you leave out ${100-v}%`},
 sp:{n:'Start later',min:0,max:26,step:1,aus:v=>v?pl(v,'week','weeks'):'no',jetzt:()=>0,t:v=>v?'Start on '+fD(addD(today(),v*7)):'from today'}};
const hebMax=k=>k==='std'?stdMax():HEB[k].max,hebWert=(z,k)=>k==='std'?z.std||woche():z[k];
const hebel=(z,k)=>{const d=HEB[k],mx=hebMax(k),w=hebWert(z,k),j=d.jetzt();return h`<div class="st-hb"><div class="row zw"><label for="st-h-${k}">${d.n}</label><output for="st-h-${k}" data-sto="${k}">${d.aus(w)}</output></div><div class="st-rg"><button type="button" class="b klein" data-act="st.pm" data-k="${k}" data-w="-1" aria-label="${d.n}: less">−</button><span class="st-rs" style="--p:${Math.round((j-d.min)/(mx-d.min)*1000)/1000}"><input type="range" id="st-h-${k}" min="${d.min}" max="${mx}" step="${d.step}" value="${w}" data-inp="st.heb" data-chg="st.fertig" data-k="${k}"><i></i></span><button type="button" class="b klein" data-act="st.pm" data-k="${k}" data-w="1" aria-label="${d.n}: more">+</button></div><small data-stm="${k}">${d.t(w)}</small></div>`};
const probier=z=>{const g=rechne().ziele.slice().sort((a,b)=>b.h-a.h)[0],l=[['std',Math.min(stdMax(),woche()+2),'2 more hours a week'],['auf',125,'Everything takes 25% longer'],['sp',4,'4 weeks off'],...(g&&lage().ziele.filter(y=>!y.park&&y.off.length).length>1?[['park',g.id,'Set the largest goal aside']]:[])];return h`<div class="st-pr"><span class="mut">Try one of these</span>${l.map(([k,w,t])=>h`<button type="button" class="b klein" data-act="st.probier" data-k="${k}" data-w="${w}">${t}</button>`)}${S.stSzAlt&&!istLeer(saub(S.stSzAlt))?h`<button type="button" class="b klein" data-act="st.zuletzt">Last setup</button>`:''}</div>`};
act('st.probier',b=>{const z=szNeu(),{k,w}=b.dataset;if(k==='park')z.park=[w];else if(Object.hasOwn(HEB,k))z[k]=+w;szSetz(z,'');fokNach(()=>$(k==='park'?'[data-act="st.sznull"]':'#st-h-'+k));szNeuZ()});
act('st.zuletzt',()=>{const z=saub(S.stSzAlt);szSetz(z,'');fokNach(()=>$('[data-act="st.sznull"]'));szNeuZ()});

const zielZeile=(g,z,r,b,sk,i,n)=>{
 const a=r.von.get(g.id),c=b.von.get(g.id),auf=!!S.stAuf&&S.stAuf===g.id,pk=z.park.includes(g.id),ver=eigen(z.ver,g.id),eig=z.rei.length>0,veraendert=pk||ver;
 return h`<div class="st-zl${pk?' weg':''}" style="${P.col(g.x)}"${eig?h` data-zieh="st-rei" data-ablage="st-rei" data-id="${g.id}" data-w="${g.id}"`:''}><span class="st-zn"><span class="pt"></span><button type="button" class="ti" data-ed="${g.id}">${P.brk(g.x.t)}</button>${ver?h`<span class="mk">${ver>0?'+':'−'}${pl(Math.abs(ver),'week','weeks')}</span>`:''}</span><span class="st-zb" data-stb="${g.id}" aria-hidden="true">${balken(a,c,sk)}</span><span class="st-zt" data-stt="${g.id}">${szText(a,c)}</span><button type="button" class="b klein${veraendert?' st-an':''}" data-act="st.auf" data-id="${g.id}" data-k="sa${g.id}" aria-expanded="${auf}">Adjust</button></div>
 ${auf?h`<div class="st-zd"><label class="st-sv"><span>Move dates: <output data-stv="${g.id}">${verT(ver)}</output></span><span class="st-rs" style="--p:${Math.round(26/78*1000)/1000}"><input type="range" id="st-v-${g.i}" min="-26" max="52" step="1" value="${clamp(ver,-26,52)}" data-inp="st.ver" data-chg="st.fertig" data-id="${g.id}"><i></i></span></label>
 <div class="row"><button type="button" class="b klein" data-act="st.park" data-id="${g.id}" aria-pressed="${pk}">${pk?'Include again':'Set aside'}</button>${eig?h`<button type="button" class="b klein" data-act="st.hoch" data-id="${g.id}" data-w="-1"${i?'':h` disabled`}>Move up</button><button type="button" class="b klein" data-act="st.hoch" data-id="${g.id}" data-w="1"${i<n-1?'':h` disabled`}>Move down</button>`:''}</div>
 <p class="mut">${pl(g.off.length,'open step','open steps')}, ${stdT(sum(g.off,y=>y.h))}${g.off.some(y=>y.ohne)?`, ${g.off.filter(y=>y.ohne).length} without an estimate`:''}. ${g.soll===null?'No target date.':`${g.aus?'Last deadline':'Target date'}: ${fD(tg(g.soll))}.`}</p></div>`:''}`};
const verT=n=>!n?'not moved':`${pl(Math.abs(n),'week','weeks')} ${n>0?'later':'earlier'}`;
const szMonate=(r,b,neu)=>{const n=Math.min(mobil()?12:18,72),l=zeitraeume('m',72).filter(z=>z.a<=Math.max(r.la.bis,b.la.bis)).slice(0,n);if(!l.length)return'';
 return h`${saeulen({hoehe:150,label:'Hours per month in the scenario and now',l:l.map(z=>{const g=imZr(r.la.ges,z),k=r.la.kum[z.b+1]-r.la.kum[z.a],a=imZr(b.la.ges,z);return{t:z.t,k:z.k,ges:g,kap:k,geist:neu?a:null,teile:[['var(--act)',g]],voll:zuVoll(g,k)}})})}`};

view({id:'szenarien',fn:'szenarien',gr:G,name:'What if',html(){
 const L=lage(),k0=h`<h2>What if</h2>`;if(!L.l.length&&!L.park.length)return h`<div class="kopf">${k0}</div>${keinPlan()}`;
 const z=sz(),neu=!istLeer(z),b=rechne(),r=neu?rechne(z):b,sk=szSkala(b),[l,park]=szZeilen(z),ak=szenarien().find(s=>s.id===S.stSzId),gesp=ak&&gleich(saub(ak),z),n=l.length;
 return h`<div class="kopf">${k0}<div class="row"><button type="button" class="b pri" data-act="st.szueber"${neu&&P.rw?'':h` disabled`}>Apply to the plan</button><button type="button" class="b" data-act="st.szsp"${neu&&P.rw&&!gesp?'':h` disabled`}>${ak&&!gesp?'Save changes':'Save'}</button>${ak&&!gesp&&neu?h`<button type="button" class="b" data-act="st.szals"${rwAus()}>Save as new</button>`:''}<button type="button" class="b" data-act="st.sznull"${neu?'':h` disabled`}>Reset</button></div>
 <p class="mut">Move the sliders and see at once what they do to the whole plan. The plan itself only changes when you apply it.</p></div>
 <div class="st-sz">${satz({tempo:true})}<div class="st-ks" id="st-kpi">${szKpi(szWerte(r,b,neu))}</div><p class="vh" role="status" id="st-sr">${szSr}</p>
 <aside class="st-heb" aria-label="Settings"><p class="st-wo" id="st-wo">${szWo(z,ak)}</p>${['std','auf','sp'].map(k=>hebel(z,k))}
 <div class="st-hb"><span class="st-lb" id="st-rl">Which goal first</span>${P.seg('st.rei',{termin:'By deadline',eigen:'Own order'},z.rei.length?'eigen':'termin','Order of goals')}${z.rei.length?h`<small>Sort the goals with “Adjust” or by dragging. The ones at the top get your hours first.</small>`:''}</div>${neu?'':probier(z)}</aside>
 <div class="st-wk"><section><div class="st-zk"><h3>Goals</h3><span class="st-ax" aria-hidden="true"><span>${sk} weeks early</span><span>Target date</span><span>${sk} weeks late</span></span></div>${l.map((g,i)=>zielZeile(g,z,r,b,sk,i,n))}
 ${park.length?h`<h3 class="st-h">Parked</h3>${park.map(g=>{const an=z.da.includes(g.id);return h`<div class="st-zl${an?'':' weg'}" style="${P.col(g.x)}"><span class="st-zn"><span class="pt"></span><button type="button" class="ti" data-ed="${g.id}">${P.brk(g.x.t)}</button></span><span class="st-zb" data-stb="${g.id}" aria-hidden="true">${balken(r.von.get(g.id),null,sk)}</span><span class="st-zt" data-stt="${g.id}">${an?szText(r.von.get(g.id),null):h`<b class="mut">parked</b><small>${pl(g.off.length,'open step','open steps')}, ${stdT(sum(g.off,y=>y.h))}</small>`}</span><button type="button" class="b klein${an?' st-an':''}" data-act="st.da" data-id="${g.id}" aria-pressed="${an}">${an?'Leave out':'Include'}</button></div>`})}`:''}</section>
 <section><h3 class="st-h">Hours per month</h3><p class="mut mb">By your deadlines. The line is your time in the month${neu?', the outline shows the current plan':''}.</p><div id="st-mo">${szMonate(r,b,neu)}</div></section>
 <section><h3 class="st-h">What helps most</h3><div id="st-vt">${vorteilHtml(z)}</div></section></div></div>
 ${gespeichert(z)}
 ${mehr('st-sw','How this is calculated',h`<div class="st-tx"><p>Every setting is played through several hundred times with the same random numbers as the current plan. So differences come only from your settings, not from chance.</p><p>“Done around” is the day by which the goal was done in half of the runs. “On time” means that this day is not after the target date. If a goal has no deadline of its own, the last one of its steps counts.</p><p>If you move a goal, all its dates move along, including the target date. Fixed dates stay put. You begin a step without a start no earlier than ${pl(opt('prognose.vorlauf'),'week','weeks')} before its deadline, and a large one accordingly earlier.</p><p>With “By deadline”, you always work on what is due first. With “Own order”, the goal at the top gets your hours first, even if another one is due earlier.</p></div>`)}`},
 after(el){vorteile(sz())}});
const szWo=(z,ak)=>{const w=worte(z);return w.length?h`${ak?h`<b>${ak.t}:</b> `:''}${w.join(', ')}.`:h`Nothing has been changed yet. You see your plan as it is now.`};

/* After every change: what it did, in one sentence for screen readers, then redraw everything */
let szSr='';const szNeuZ=()=>{const z=sz();szSr=istLeer(z)?'':szWerte(rechne(z),rechne(),true).map(k=>k.t&&`${k.n}: ${k.t}`).filter(Boolean).join(', ');later()};
/* While sliding, only the results are redrawn, never the slider itself */
let szR=0,szMs=0;
function szZeig(grob){
 const w=$('.st-sz');if(!w)return;const t0=performance.now(),z=sz(),neu=!istLeer(z),R0=grob&&szMs>45?120:0,b=rechne(LEER,R0),r=neu?rechne(z,R0):b,sk=szSkala(b),k=szWerte(r,b,neu);
 P.set($('#st-kpi'),szKpi(k));P.set($('#st-mo'),szMonate(r,b,neu));P.set($('#st-wo'),szWo(z,szenarien().find(s=>s.id===S.stSzId)));
 const g=id=>r.von.get(id),pk=new Set(lage().ziele.filter(y=>y.park).map(y=>y.id));
 for(const e of $$('[data-stb]',w))P.set(e,balken(g(e.dataset.stb),pk.has(e.dataset.stb)?null:b.von.get(e.dataset.stb),sk));
 for(const e of $$('[data-stt]',w))if(!pk.has(e.dataset.stt)||g(e.dataset.stt))P.set(e,szText(g(e.dataset.stt),pk.has(e.dataset.stt)?null:b.von.get(e.dataset.stt)));
 szMs=performance.now()-t0;return k}
const szLive=()=>{if(!szR)szR=requestAnimationFrame(()=>{szR=0;szZeig(true)})};
/* Buttons in the header depend on whether anything has been changed. At the end of a movement everything is redrawn once. */
const szFertig=()=>{szZeig();szNeuZ()};
const hebZeig=(k,z)=>{const w=hebWert(z,k),o=$(`[data-sto="${k}"]`),m=$(`[data-stm="${k}"]`),i=$('#st-h-'+k);if(o)o.textContent=HEB[k].aus(w);if(m)m.textContent=HEB[k].t(w);if(i&&+i.value!==w)i.value=w};
const hebSetz=(k,v)=>{const z=sz();if(!Object.hasOwn(HEB,k))return;v=clamp(v,HEB[k].min,hebMax(k));z[k]=k==='std'&&Math.abs(v-woche())<.05?0:v;szSetz(z);hebZeig(k,z)};
inp('st.heb',e=>{hebSetz(e.dataset.k,+e.value);szLive()});
chg('st.fertig',()=>szFertig());
act('st.pm',b=>{const k=b.dataset.k,z=sz(),d=HEB[k];hebSetz(k,Math.round((hebWert(z,k)+ +b.dataset.w*d.step)*2)/2);szFertig()});
inp('st.ver',e=>{const z=sz(),n=clamp(Math.round(+e.value),-26,52),id=e.dataset.id;if(!it(id))return;if(n)z.ver[id]=n;else delete z.ver[id];szSetz(saub(z));const o=e.closest('label').querySelector('output');if(o)o.textContent=verT(n);szLive()});
act('st.auf',b=>{S.stAuf=S.stAuf===b.dataset.id?'':b.dataset.id;keep();later()});
const um=(l,id)=>l.includes(id)?l.filter(i=>i!==id):[...l,id];
act('st.park',b=>{const z=sz();z.park=um(z.park,b.dataset.id);szSetz(z);szNeuZ()});
act('st.da',b=>{const z=sz();z.da=um(z.da,b.dataset.id);szSetz(z);szNeuZ()});
act('st.rei',b=>{const z=sz();z.rei=b.dataset.w==='eigen'?z.rei.length?z.rei:szZeilen(z)[0].map(g=>g.id):[];szSetz(z);szNeuZ()});
const reiSetz=(id,k)=>{const z=sz(),l=szZeilen(z)[0].map(g=>g.id),i=l.indexOf(id);if(i<0)return;l.splice(i,1);l.splice(clamp(k(i,l),0,l.length),0,id);z.rei=l;szSetz(z);szNeuZ()};
act('st.hoch',b=>{const{id}=b.dataset;fokNach(()=>$(fokEsc('st.hoch',id)));reiSetz(id,i=>i+ +b.dataset.w)});
P.drop('st-rei',(id,w)=>{if(id!==w){const l=szZeilen(sz())[0].map(g=>g.id),vor=l.indexOf(id)<l.indexOf(w);reiSetz(id,(i,r)=>r.indexOf(w)+ +vor)}});
act('st.sznull',()=>{szSetz(szNeu(),'');fokNach(()=>$('[data-act="st.probier"]'));szNeuZ()});

/* Which single change helps most? Tries a few in turn as soon as nothing is being moved. */
const VT=()=>memo('st-vt',()=>new Map());
function vorteilHtml(z){
 const l=VT().get(JSON.stringify(z));if(!l)return h`<p class="mut">Working it out.</p>`;
 return l.length?h`<div class="st-vl">${l.map((v,i)=>h`<div class="st-vr"><span><b>${v.t}</b><small>${v.w}</small></span><button type="button" class="b klein" data-act="st.vnimm" data-i="${i}">Set this</button></div>`)}</div>`:h`<p class="mut">${rechne(z).mit?'All goals will probably be done on time. No single change makes a difference here.':'No open goal has a target date. Give a goal an end date, then there is something to compare.'}</p>`}
let vtT=0;
function vorteile(z){
 clearTimeout(vtT);const key=JSON.stringify(z),c=VT();if(c.has(key))return;
 vtT=setTimeout(()=>{const R=200,b=rechne(z,R),w=hebWert(z,'std'),L=lage(),gross=b.ziele.slice().sort((x,y)=>y.h-x.h).slice(0,6),v=[],mx=stdMax();
  for(const n of[1,2,4])if(w+n<=mx)v.push({t:`${pl(n,'more hour','more hours')} a week`,z:{...z,std:Math.round((w+n)*2)/2}});
  if(z.auf>=60)v.push({t:'10% less effort',z:{...z,auf:z.auf-10}});if(z.sp)v.push({t:'Start right away after all',z:{...z,sp:0}});if(z.rei.length)v.push({t:'By deadline instead of your own order',z:{...z,rei:[]}});
  /* A goal set aside does not count as a gain itself, only what it does for the others */
  if(b.ziele.length>1)for(const g of gross)v.push({t:`Set “${g.x.t}” aside`,ohne:g.id,z:g.x.st==='geparkt'?{...z,da:z.da.filter(i=>i!==g.id)}:{...z,park:[...z.park,g.id]}});
  for(const g of b.ziele.filter(g=>g.spaet).sort((x,y)=>y.dif-x.dif).slice(0,3)){const n=Math.min(52,Math.ceil(g.dif/7)+1);v.push({t:`Move “${g.x.t}” ${pl(n,'week','weeks')} later`,z:{...z,ver:{...z.ver,[g.id]:eigen(z.ver,g.id)+n}}})}
  const erg=[];let i=0;const weiter=()=>{const t=performance.now();while(i<v.length&&performance.now()-t<40){const a=v[i++],s=saub(a.z),r=rechne(s,R),l=x=>x.ziele.filter(g=>g.id!==a.ohne&&g.soll!==null),sp=x=>l(x).filter(g=>g.spaet),dg=sp(b).length-sp(r).length,dt1=sum(sp(b),g=>g.dif)-sum(sp(r),g=>g.dif),dv=b.voll.length-r.voll.length,dc=l(r).length?(sum(l(r),g=>g.ch)-sum(l(b),g=>g.ch))/l(r).length:0;
   if(dg>0||dt1>=7||dc>=2)erg.push({t:a.t,z:s,p:dg*300+Math.min(2000,dt1)+dc*8+dv*5-(a.ohne?60:0),w:[dg>0&&`${pl(dg,'more goal','more goals')} on time`,dg<=0&&dt1>=7&&`${dau(dt1)} less delay in total`,dc>=1&&`average chance of the ${a.ohne?'other ':''}goals up by ${pl(Math.round(dc),'point','points')}`,dv>0&&`${pl(dv,'fewer overfull month','fewer overfull months')}`].filter(Boolean).join(', ')})}
   if(!$('#st-vt'))return;if(i<v.length){vtT=setTimeout(weiter,16);return}
   erg.sort((x,y)=>y.p-x.p);c.set(key,erg.slice(0,5));const e=$('#st-vt');if(e&&gleich(sz(),z))P.set(e,vorteilHtml(z))};weiter()},160)}
act('st.vnimm',b=>{const v=VT().get(JSON.stringify(sz()))?.[+b.dataset.i];if(v){szSetz(v.z);fokNach(()=>$('[data-act="st.szueber"]:not(:disabled)'));szNeuZ();const t=$('#st-kpi');if(t&&!mobil())t.scrollIntoView({block:'nearest'})}});

/* ---------- Save, load, compare ---------- */
const vgl=()=>(Array.isArray(S.stVgl)?S.stVgl:[]).filter(i=>rec('s/'+i)).slice(0,3);
const VZ=[['std','Hours per week',(z)=>fN(hebWert(z,'std'))],['auf','Effort',z=>z.auf+'%'],['sp','Start',z=>z.sp?`in ${pl(z.sp,'week','weeks')}`:'from today'],['park','Set aside',z=>z.park.length?z.park.map(i=>it(i)?.t).join(', '):'nothing'],['ver','Moved',z=>{const l=Object.entries(z.ver);return l.length?l.map(([i,n])=>`${it(i)?.t} ${n>0?'+':'−'}${Math.abs(n)} wk`).join(', '):'nothing'}]];
function vergleich(){
 const ids=vgl();if(!ids.length)return'';const sp=[{t:'Now',z:LEER},...ids.map(i=>({t:rec('s/'+i).t,z:saub(rec('s/'+i)),id:i}))].map(s=>({...s,r:rechne(s.z)})),b=sp[0].r;
 const best=(f,r)=>{const w=sp.map(s=>f(s.r));const m=r>0?Math.max(...w):Math.min(...w);return w.map(x=>x===m&&w.some(y=>y!==m))};
 const zl=(t,f,g)=>h`<tr><th>${t}</th>${sp.map((s,i)=>h`<td${g&&g[i]?h` class="gut"`:''}>${f(s)}</td>`)}</tr>`,z0=szZeilen(LEER);
 return h`<h3 class="st-h">Side by side</h3><div class="scroll" data-scroll="st-vg"><table class="tb st-tb st-vgt" style="--n:${sp.length}"><thead><tr><th></th>${sp.map(s=>h`<th>${s.t}</th>`)}</tr></thead><tbody>
 ${VZ.map(([,t,f])=>zl(t,s=>f(s.z)))}
 ${zl('On time',s=>`${s.r.gut} of ${s.r.mit}`,best(r=>r.mit-r.gut,-1))}${zl('Longest delay',s=>s.r.max?(s.r.nie?'over ':'')+dau(s.r.max):'none',best(r=>Math.round(r.max),-1))}${zl('Average chance',s=>s.r.ch===null?'none':fP(s.r.ch),best(r=>Math.round(r.ch||0),1))}${zl('Overfull months',s=>fN(s.r.voll.length),best(r=>r.voll.length,-1))}
 <tr class="st-zw"><th colspan="${sp.length+1}">Done around</th></tr>${[...z0[0],...z0[1].filter(g=>sp.some(s=>s.r.von.has(g.id)))].map(g=>h`<tr><th>${g.x.t}</th>${sp.map(s=>{const a=s.r.von.get(g.id),c=b.von.get(g.id);return h`<td>${a?h`<span class="${a.spaet?'late':''}">${dt(a.p50)}</span>${c&&Math.abs(a.p50-c.p50)>=1?h`<small>${dau(a.p50-c.p50)} ${a.p50<c.p50?'earlier':'later'}</small>`:a.spaet?h`<small>late</small>`:''}`:h`<span class="mut">set aside</span>`}</td>`})}</tr>`)}</tbody></table></div>`}
function gespeichert(z){
 const l=szenarien(),v=vgl();if(!l.length)return'';
 return h`<h3 class="st-h">Saved scenarios</h3>${l.map(s=>{const q=saub(s),an=v.includes(s.id),w=worte(q);return h`<div class="st-gs"><span class="st-ot"><button type="button" class="ti" data-act="st.szlad" data-id="${s.id}">${s.t}</button><small>${w.length?w.join(', '):'same as the current plan'}</small></span><span class="row"><button type="button" class="b klein" data-act="st.szlad" data-id="${s.id}"${gleich(q,z)&&S.stSzId===s.id?h` disabled`:''}>${gleich(q,z)&&S.stSzId===s.id?'Opened':'Open'}</button><button type="button" class="b klein" data-act="st.vgl" data-id="${s.id}" aria-pressed="${an}"${!an&&v.length>=3?h` disabled data-tip="At most three side by side"`:''}>${an?'In comparison':'Compare'}</button><button type="button" class="b klein" data-act="st.szum" data-id="${s.id}"${rwAus()}>Rename</button><button type="button" class="b klein bad" data-act="st.szweg" data-id="${s.id}"${rwAus()}>Delete</button></span></div>`})}${vergleich()}`}
const szName=async(t,titel)=>{const w=await form({title:titel,fields:[{id:'t',name:'Name',type:'text',max:60,pflicht:true}],values:{t},ok:'Save'});return w&&w.t.trim()};
const szAls=async()=>{const z=sz(),t=await szName(worte(z).join(', ').slice(0,60),'Save scenario');if(!t)return;const id=P.uid('z');S.stSzId=id;S.stVgl=[...vgl(),id].slice(0,3);keep();put('s/'+id,{t,d:today(),...packe(z)},'Scenario saved')};
act('st.szsp',()=>rec('s/'+S.stSzId)?void put('s/'+S.stSzId,packe(sz()),'Scenario saved'):szAls());act('st.szals',szAls);
act('st.szlad',b=>{const r=rec('s/'+b.dataset.id);if(!r)return;szSetz(saub(r),b.dataset.id);fokNach(()=>$('[data-act="st.szueber"]:not(:disabled)'));szNeuZ();$('.st-sz')?.scrollIntoView({block:'start'})});
act('st.vgl',b=>{const i=b.dataset.id,v=vgl();S.stVgl=v.includes(i)?v.filter(x=>x!==i):[...v,i].slice(0,3);keep();later()});
act('st.szum',async b=>{const k='s/'+b.dataset.id,r=rec(k);if(!r)return;const t=await szName(r.t,'Rename scenario');if(t)put(k,{t},'Scenario renamed')});
act('st.szweg',b=>{const k='s/'+b.dataset.id;if(rec(k)){if(S.stSzId===b.dataset.id){S.stSzId='';keep()}save([[k,null]],'Scenario deleted')}});

/* ---------- Apply: show first, then everything in one step ---------- */
/* The hours per week are not part of the history. So with every application o/st remembers the value before and after, and undo restores it as well.
   cz is the id of this application, cv that of the previous one. They show whether it went forward or back. If you changed the hours yourself in the meantime, they stay. */
let stA=null;const stLes=()=>{const r=rec('o/st');return r?{...r}:null},kenn=(r,k)=>r&&r[k]?String(r[k]):'';
P.hook('draw','',()=>{stA=stLes()});
P.hook('saved','',ops=>{if(!ops.some(([k])=>k==='o/st'))return;const a=stA,n=stA=stLes();if(kenn(a,'cz')===kenn(n,'cz'))return;
 if(a&&kenn(a,'cv')===kenn(n,'cz')){if(P.cap===a.cap&&a.vor>0)P.setCap(a.vor)}else if(n&&kenn(n,'cv')===kenn(a,'cz')&&P.cap===n.vor&&n.cap>0)P.setCap(n.cap)});
/* What a scenario changes in the plan, as changes for save. The Mission Board uses the same ones, so both do exactly the same. */
const stdOps=n=>einfach()?[['o/st',{cap:n,vor:P.cap,cz:P.uid('c'),cv:kenn(rec('o/st'),'cz')}]]:null;
/* Hours entered for single weekdays: all seven grow or shrink alike, to the quarter hour. null if a day has none of its own. */
const stdSkal=n=>{const r=rec('o/std'),w=woche(),t=[1,2,3,4,5,6,7].map(i=>r?.['w'+i]);if(!on('kapazitaet')||!(w>0)||t.some(v=>v===undefined||v===''))return null;const o={...r};delete o.key;delete o.id;t.forEach((v,i)=>{o['w'+(i+1)]=Math.min(24,Math.round(+v*n/w*4)/4)});return[['o/std',o]]};
const verOps=(l,n)=>l.map(y=>[y.id,{...(y.s?{s:addD(y.s,n*7)}:{}),...(y.e?{e:addD(y.e,n*7)}:{})}]),verschiebbar=(x,l)=>[x,...l].filter(y=>(y.s||y.e)&&!y.fix&&!(y!==x&&done(y)));
act('st.szueber',()=>{
 const z=sz();if(istLeer(z))return;const L=lage(),zl=[],w=woche(),park=new Set(z.park);
 if(z.std&&einfach())zl.push({t:'Hours per week',alt:fN(w),neu:fN(z.std),gr:'Hours and effort',aend:stdOps(z.std)});
 const dabei=[...L.l,...L.park].filter(y=>{const g=L.ziele[y.z];return!park.has(g.id)&&(!g.park||z.da.includes(g.id))}),f=z.auf/100,rund=n=>n>0?Math.max(.25,Math.round(n*f*4)/4):0;
 if(z.auf!==100){const l=dabei.filter(y=>y.x.h>0);if(l.length)zl.push({t:pl(l.length,'estimate','estimates'),unter:`each ${z.auf>100?'raised by '+(z.auf-100)+'%':'lowered by '+(100-z.auf)+'%'}, rounded to quarter hours`,alt:std(sum(l,y=>y.x.h)),neu:std(sum(l,y=>rund(y.x.h))),gr:'Hours and effort',aend:l.map(y=>[y.id,{h:rund(y.x.h),...(y.x.h1?{h1:rund(y.x.h1)}:{}),...(y.x.h2?{h2:rund(y.x.h2)}:{})}])})}
 for(const i of z.park)zl.push({x:it(i),t:it(i).t,alt:P.ST[P.eff(it(i))],neu:'Parked',gr:'Goals',aend:[[i,{st:'geparkt'}]]});
 for(const i of z.da)zl.push({x:it(i),t:it(i).t,alt:'Parked',neu:'Open',gr:'Goals',aend:[[i,{st:'offen'}]]});
 for(const[i,n]of Object.entries(z.ver)){if(park.has(i))continue;const x=it(i),l=verschiebbar(x,desc(x));if(l.length)zl.push({x,t:x.t,unter:`${pl(l.length,'date','dates')}, ${verT(n)}`,alt:x.e?fD(x.e):'no end date',neu:x.e?fD(addD(x.e,n*7)):verT(n),gr:'Goals',aend:verOps(l,n)})}
 /* Deadlines that cannot be met even with these levers, after the sequence without chance */
 const nz=nachziehen(aufgaben(z,true),kapSz(z),z.rei.length?'rang':'frist',i=>eigen(z.ver,i)*7),sp=nz.map(q=>({...q,gr:q.gr||'Deadlines that cannot be met this way',an:!!(z.sp||z.rei.length)}));
 zl.push(...sp);
 vorschau({title:'Apply scenario',text:`${worte(z).join(', ')}.${z.std&&!einfach()?` You set the hours yourself under the weekdays${schwankt()?'. In a typical week that is':', in total'} ${fN(w?Math.round(wochen()[26]*z.std/wocheG()*2)/2:z.std)} instead of ${fN(wochen()[26])}.`:''}${sp.length&&!(z.sp||z.rei.length)?' Some deadlines cannot be met even then. Check them if they should move along.':''}${nieT(nz.nie)}`,zeilen:zl,leer:'This does not change anything in the plan itself.',dazu:z.std?stdKnopf():'',label:()=>'Scenario applied',
  danach:()=>{szSetz(szNeu(),'');later()}})});

/* ==================== Forecast ==================== */
const quant=(e,q)=>e[clamp(Math.ceil(e.length*q)-1,0,e.length-1)];
/* Range in which the goal was done in seven of ten runs, around the target date */
const spanneBild=(g,sk)=>{if(g.soll===null)return h`<i class="st-nm"></i>`;const a=szPos(quant(g.e,.15)-g.soll,sk),b=szPos(g.p85-g.soll,sk),m=szPos(g.p50-g.soll,sk),lang=(g.p85-g.soll)/7>sk?' lang':'';
 return h`<i class="st-nm"></i>${a<50?h`<i class="st-ba frueh" style="left:${a}%;width:${Math.max(.8,Math.min(b,50)-a)}%"></i>`:''}${b>50?h`<i class="st-ba spaet${lang}" style="left:${Math.max(a,50)}%;width:${Math.max(.8,b-Math.max(a,50))}%"></i>`:''}<u style="left:${m}%"></u>`};
const unsicher=g=>g.ohne/g.n>=.5&&g.n>1?`${g.ohne} of ${g.n} steps without an estimate`:'';
const pgText=g=>h`<b class="${g.ch===null?'':g.ch>=70?'gut':g.ch<50?'late':''}">${g.ch===null?'no target date':`${fP(g.ch)}, ${chT(g.ch)}`}</b><small>${g.p50>=LANG?fertigT(g.p50):`50% by ${dt(g.p50)}, 85% ${g.p85>=LANG?'only after more than ten years':'by '+dt(g.p85)}`}</small>${unsicher(g)?h`<small>Uncertain: ${unsicher(g)}</small>`:''}`;
view({id:'prognose',fn:'prognose',gr:G,name:'Forecast',html(){
 const L=lage(),kopf=h`<h2>Forecast</h2>`;if(!L.l.length)return h`<div class="kopf">${kopf}</div>${keinPlan()}`;
 if(keineStd())return h`<div class="kopf">${kopf}</div>${satz()}`;
 const r=rechne(),l=r.ziele.slice().sort((a,b)=>(a.ch??999)-(b.ch??999)||b.dif-a.dif),sk=clamp(Math.ceil(Math.max(12,...l.filter(g=>g.soll!==null).map(g=>(g.p85-g.soll)/7*1.1))),12,52),leer=L.ziele.filter(g=>!g.n&&!g.park&&!done(g.x));
 return h`<div class="kopf">${kopf}${hin('szenarien','szenarien','What if','b')}<p class="mut">When your goals will probably be done. This is an estimate, not a promise: It only considers your hours and deadlines, not whether other people say yes.</p></div>
 <div class="kzn st-kzn">${P.stat({name:'Probably on time',wert:r.mit?`${r.gut} of ${r.mit}`:'none',zusatz:'goals with a deadline'})}${P.stat({name:'Average chance',wert:r.ch===null?'none':fP(r.ch),zusatz:r.ch===null?'':chT(r.ch)})}${P.stat({name:'Left to do',wert:stdT(sum(L.l,y=>y.h)),zusatz:pl(L.l.length,'step','steps')})}${P.stat({name:'Pace',wert:fP(tempo().f*100),zusatz:tempo().q==='annahme'?'assumption':'from your recent weeks',tip:'Share of your planned hours that really goes into the plan'})}</div>
 ${satz({tempo:true,nach:`Estimates can be off by ${{klein:'a little',mittel:'up to double',gross:'up to triple'}[opt('prognose.streu')]}.`})}
 <div class="st-pg"><div class="st-zk"><h3>Goals</h3><span class="st-ax" aria-hidden="true"><span>${sk} weeks early</span><span>Target date</span><span>${sk} weeks late</span></span></div>
 ${l.map(g=>h`<div class="st-zl" style="${P.col(g.x)}"><span class="st-zn"><span class="pt"></span><button type="button" class="ti" data-act="st.pz" data-id="${g.id}">${P.brk(g.x.t)}</button></span><span class="st-zb" aria-hidden="true">${spanneBild(g,sk)}</span><span class="st-zt">${pgText(g)}</span><button type="button" class="b klein" data-act="st.pz" data-id="${g.id}" aria-label="${g.x.t}: details">View</button></div>`)}</div>
 <p class="mut mt">The bar runs from a good to a bad outcome (seven of ten runs), the line is the middle.</p>
 ${leer.length?h`<p class="mut mt st-lw">No steps and therefore no forecast: ${namen(leer.slice(0,8).map(g=>g.x))}${leer.length>8?`and ${leer.length-8} more`:''}</p>`:''}
 ${mehr('st-pw','How this is calculated',h`<div class="st-tx"><p>The planner plays your plan through ${fN(r.R)} times. In each run it rolls the dice for every step: a number of hours between the good and the bad case, most often close to your estimate, and a pace. Then it works through all steps by deadline, never before their predecessors and never with more hours than you have on a day.</p><p>50% means that the goal was done by this day in half of the runs. 85% is the day you can rely on more. The chance is the share of runs in which the target date was met.</p><p>If you entered “Hours if it goes well” and “Hours if it goes badly” for a step, these apply. Otherwise the usual range from the assumptions applies, and an especially wide one for steps without an estimate.</p><p>What the planner does not know is not included: illness, new ideas, waiting for others. The same data always gives the same forecast.</p></div>`)}`}});
/* Probability of being done by a given day, with a mark at the target date */
function kurve(g){
 const a=g.e[0],b=Math.min(LANG-1,quant(g.e,.99)),von=Math.max(0,Math.min(a,g.soll??a)-7),bis=Math.min(LANG-1,Math.max(b,g.soll??b)+7),n=Math.min(48,Math.max(6,bis-von)),x=[],v=[];let k=0;
 for(let i=0;i<=n;i++){const d=Math.round(von+(bis-von)*i/n);while(k<g.e.length&&g.e[k]<=d)k++;x.push(d);v.push(k/g.e.length*100)}
 const X=i=>Math.round(i/n*1000)/10,ho=180,sp=g.soll===null||g.soll<von?null:Math.round((g.soll-von)/(bis-von)*1000)/10,lab=bis-von>330;
 return h`<div class="dia st-kv2" role="img" aria-label="Chance of being done by a given day"><div class="dy" style="height:${ho}px">${[0,25,50,75,100].map(t=>h`<span style="bottom:${t}%">${t}%</span>`)}</div><div class="dp" style="height:${ho}px">${[0,25,50,75,100].map(t=>h`<i class="dg" style="bottom:${t}%"></i>`)}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${x.map((_,i)=>X(i)+' '+Math.round((100-v[i])*10)/10).join('L')}L100 100L0 100Z" style="fill:var(--act);opacity:.12"/><path class="dl" fill="none" style="stroke:var(--act)" d="M${x.map((_,i)=>X(i)+' '+Math.round((100-v[i])*10)/10).join('L')}"/></svg>${sp!==null?h`<span class="st-wm${sp>60?' li':''}" style="left:${sp}%"><b>Target date ${fDk(tg(g.soll))}</b></span>`:''}${x.map((d,i)=>h`<i class="hc" style="left:${X(i)-50/(n+1)}%;width:${Math.round(1000/(n+1))/10}%" data-tip="${fD(tg(d))}\n${fP(v[i])} chance"><u style="bottom:${v[i]}%;--k:var(--act)"></u></i>`)}</div><div class="dx">${(mobil()?[0,.5,1]:[0,.25,.5,.75,1]).map(q=>h`<span style="left:${q*100}%">${fDk(tg(Math.round(von+(bis-von)*q)))}${lab?' '+tg(Math.round(von+(bis-von)*q)).slice(2,4):''}</span>`)}</div></div>`}
function zielBlatt(id){
 const r=rechne(),g=r.von.get(id),x=it(id);if(!x)return'';if(!g)return h`<p>This goal has no open steps left.</p>`;
 const wer=new Map();for(const i of r.m.wer[g.i])if(i>=0)wer.set(i,(wer.get(i)||0)+1);const top=[...wer].sort((a,b)=>b[1]-a[1]).slice(0,4).filter(([,n])=>n/r.R>=.05);
 return h`<div class="kzn st-kzn">${g.ch===null?'':P.stat({name:'Chance of the target date',wert:fP(g.ch),zusatz:chT(g.ch)})}${P.stat({name:g.aus?'Last deadline':'Target date',wert:g.soll===null?'none':fD(tg(g.soll))})}${P.stat({name:'More likely than not',wert:dt(g.p50),zusatz:'50% of the runs'})}${P.stat({name:'Fairly certain',wert:dt(g.p85),zusatz:'85% of the runs'})}</div>
 ${g.e[0]>=LANG?h`<p>In no run was the goal done within the next ten years. More hours per week or less effort would help.</p>`:g.e[0]===g.e[g.e.length-1]?h`<p>The end is fixed because the last step has a fixed date.</p>`:h`<h3 class="mb">Chance of being done by a given day</h3>${kurve(g)}`}
 ${g.e[0]>=LANG?'':h`<h3 class="st-h">What decides the end</h3><p class="mut">These steps were most often the last one in the runs.</p>${top.map(([i,n])=>zeile(r.A.y[i].x,`in ${fP(n/r.R*100)} of the runs`))}`}
 <p class="mut mt">${pl(g.n,'open step','open steps')}, ${stdT(g.h)} in total${g.ohne?h`, <button type="button" class="lnk" data-act="st.ohne">${g.ohne} without an estimate</button>`:''}.</p>
 ${on('szenarien')?h`<div class="row mt"><button type="button" class="b" data-act="st.szziel" data-id="${id}">View in “What if”</button></div>`:''}`}
act('st.pz',b=>{const x=it(b.dataset.id);if(x)sheet({title:x.t,cls:'st-lw',wide:true,html:()=>zielBlatt(x.id)})});
act('st.szziel',b=>{S.stAuf=b.dataset.id;keep();b.closest('dialog')?.close();P.go('szenarien')});
P.slot('ziel','prognose',x=>{const g=rechne().von.get(x.id);if(!g)return'';return h`<p class="st-zi"><button type="button" class="lnk" data-act="st.pz" data-id="${x.id}">Forecast</button>: ${fertigT(g.p50)}${g.ch===null?'':h`, chance of the target date ${fP(g.ch)} (${chT(g.ch)})`}</p>`});

/* ==================== Workload ==================== */
/* Columns, each with its own limit: stacked parts, a line at the available hours, hatching for the excess.
   l [{t name, k short, teile [[color,hours]], ges, kap, geist comparison value or null, voll, i}] */
function saeulen({l,hoehe=210,label,akt=''}){
 const T=P.chart.ticks(0,Math.max(1,...l.map(z=>Math.max(z.ges,z.kap,z.geist||0)))),mx=T[T.length-1],Y=v=>Math.round(clamp(v/mx,0,1)*1000)/10,n=l.length,st=Math.max(1,Math.ceil(n/(mobil()?6:12)));
 const s=z=>h`${z.geist!=null?h`<i class="st-ge" style="height:${Y(z.geist)}%"></i>`:''}<span class="st-st" style="height:${Y(z.ges)}%">${z.teile.filter(([,v])=>v>.01).map(([c,v])=>h`<em style="flex:${Math.round(v*1000)/1000};background:${c}"></em>`)}</span>${z.voll?h`<i class="st-uv" style="bottom:${Y(z.kap)}%;height:${Math.max(0,Y(z.ges)-Y(z.kap))}%"></i><b class="st-zv" style="bottom:${Y(z.ges)}%">+${fN(z.ges-z.kap,z.ges-z.kap<1?1:0)}</b>`:''}<u style="bottom:${Y(z.kap)}%"></u>`;
 const tip=z=>`${z.t}\n${std(z.ges)} planned, ${std(z.kap)} available${z.voll?`\n${std(z.ges-z.kap)} too much`:''}${z.geist!=null&&Math.abs(z.geist-z.ges)>.05?`\nnow ${std(z.geist)}`:''}`;
 return h`<div class="dia st-dia"${akt?h` role="group"`:h` role="img"`} aria-label="${label}"><div class="dy" style="height:${hoehe}px">${T.map(v=>h`<span style="bottom:${Y(v)}%">${fN(v)} h</span>`)}</div><div class="dp" style="height:${hoehe}px">${T.map(v=>h`<i class="dg" style="bottom:${Y(v)}%"></i>`)}<div class="st-sa">${l.map((z,i)=>akt?h`<button type="button" class="st-s" data-act="${akt}" data-i="${z.i}" data-tip="${tip(z)}" aria-label="${tip(z).replace(/\n/g,', ')}">${s(z)}</button>`:h`<span class="st-s" data-tip="${tip(z)}">${s(z)}</span>`)}</div></div><div class="dx">${l.map((z,i)=>i%st?'':h`<span style="left:${Math.round((i+.5)/n*1000)/10}%">${z.k}</span>`)}</div></div>`}
const auPer=()=>S.stAu?.per==='m'?'m':'w',auZahl=()=>auPer()==='m'?(mobil()?12:18):(mobil()?14:26);
const auAlle=()=>{const r=lastJetzt(),p=auPer();return zeitraeume(p,p==='m'?122:524).filter((z,i)=>i<8||z.a<=r.bis)};
const bereiche=()=>Object.keys(AREA);
/* For the other displays in mod-workload.js. teil: hours of a step within a period, spread evenly as in last(). */
const AL={std:n=>std(n),mehr:(...a)=>mehr(...a),per:()=>auPer(),kap:z=>kumul()[z.b+1]-kumul()[z.a],zuVoll:z=>zuVoll(imZr(lastJetzt().ges,z),kumul()[z.b+1]-kumul()[z.a]),
 fenst:s=>{if(s.e===null||s.e<0||!(s.h>0))return null;const[a,e]=spanne(s),k=kumul(),f=fenster(a,e,s.h,k);return{a:f[0],b:f[1],h:s.h,g:k[f[1]+1]-k[f[0]]}},
 teil:(t,z)=>{const u=Math.max(t.a,z.a),o=Math.min(t.b,z.b),k=kumul();return u>o?0:t.g>EPS?t.h*(k[o+1]-k[u])/t.g:t.b<=z.b?t.h:0}};
/* One period with hours per area */
const auWerte=(z,r=lastJetzt())=>{const ges=imZr(r.ges,z),kap=r.kum[z.b+1]-r.kum[z.a];return{...z,ges,kap,voll:zuVoll(ges,kap),ar:bereiche().map(b=>[b,r.ar[b]?imZr(r.ar[b],z):0])}};
const auText=z=>h`${std(z.ges)} <span class="mut">of ${std(z.kap)}</span>${z.voll?h` <b class="late">${std(z.ges-z.kap)} too much</b>`:''}`;
act('st.per',b=>{S.stAu={per:b.dataset.w,ab:0};keep();later()});
act('st.auz',b=>{const n=auZahl(),mx=Math.max(0,auAlle().length-n);S.stAu={per:auPer(),ab:clamp((+S.stAu?.ab||0)+ +b.dataset.w*Math.ceil(n/2),0,mx)};keep();later()});
view({id:'auslastung',fn:'auslastung',gr:G,name:'Workload',html(){
 const L=lage(),kopf=h`<h2>Workload</h2>`;if(!L.l.length)return h`<div class="kopf">${kopf}</div>${keinPlan()}`;
 const r=lastJetzt(),p=auPer(),alle=auAlle(),n=auZahl(),ab=clamp(+S.stAu?.ab||0,0,Math.max(0,alle.length-n)),wl=memo('st-auw'+p,()=>alle.map((z,i)=>({...auWerte(z,r),i}))),l=wl.slice(ab,ab+n),voll=wl.filter(z=>z.voll),da=bereiche().filter(b=>r.ar[b]),stark=wl.reduce((a,b)=>b.ges>a.ges?b:a,wl[0]),nah=wl.slice(0,p==='m'?3:12),q=sum(nah,z=>z.kap)?sum(nah,z=>z.ges)/sum(nah,z=>z.kap)*100:0,mx=Math.max(1,...l.map(z=>Math.max(z.ges,z.kap))),einh=p==='m'?['month','months']:['week','weeks'];
 const X=AL.bild,art=X?.art()||'saeulen',zg=b=>!X||X.zeigt(b),da2=da.filter(zg),rest=da.some(b=>!zg(b));
 return h`<div class="kopf">${kopf}<div class="row">${art==='kacheln'?'':P.seg('st.per',{w:'Week',m:'Month'},p,'Period')}${on('glaetten')?h`<button type="button" class="b" data-act="st.glatt"${rwAus()}>Level out</button>`:''}</div></div>
 <div class="kzn st-kzn">${P.stat({name:`Overfull ${einh[1]}`,wert:fN(voll.length),zusatz:voll.length?'first: '+voll[0].t.replace('Week of ',''):'from now until the last deadline'})}${P.stat({name:`Fullest ${einh[0]}`,wert:std(stark.ges),zusatz:stark.t})}${P.stat({name:p==='m'?'Next three months':'Next twelve weeks',wert:sum(nah,z=>z.kap)?fP(q):std(sum(nah,z=>z.ges)),zusatz:sum(nah,z=>z.kap)?'of your hours taken':'planned, but no time for it'})}</div>
 ${satz({nach:`Steps without a start ${opt('auslastung.verteilt')?`are spread over the ${pl(opt('auslastung.verteilt'),'week','weeks')} before their deadline`:'count toward the days right before their deadline'}.`})}
 ${X&&on('auslastungbilder')?h`<div class="au-kopf">${X.schalter()}${X.auswahl(da)}</div>`:''}
 ${art==='saeulen'?h`<ul class="leg">${da2.map(b=>h`<li style="--k:${P.chart.color(b)}">${AREA[b]}</li>`)}${rest?h`<li style="--k:var(--st-rest)">Other</li>`:''}<li class="st-lk">available</li></ul>
 ${mobil()?h`<div class="st-ar">${l.map(z=>h`<button type="button" class="st-az${z.voll?' voll':''}" data-act="st.pzr" data-i="${z.i}" data-k="az${z.i}"><span class="st-at"><b>${z.t}</b><span>${auText(z)}</span></span><span class="st-ab"><span style="width:${Math.round(z.ges/mx*1000)/10}%">${teile(z,zg).filter(([,v])=>v>.01).map(([c,v])=>h`<em style="flex:${Math.round(v*1000)/1000};background:${c}"></em>`)}</span><u style="left:${Math.round(z.kap/mx*1000)/10}%"></u></span></button>`)}</div>`
 :saeulen({akt:'st.pzr',label:`Hours per ${einh[0]} by area against available hours`,l:l.map(z=>({...z,teile:teile(z,zg)}))})}`:X.zeichne({l,alle:wl,key:p})}
 ${alle.length>n&&(art==='saeulen'||art==='karte')?h`<div class="row zw mt"><button type="button" class="b klein" data-act="st.auz" data-w="-1"${ab?'':h` disabled`}>Earlier</button><span class="mut">${p==='m'?`${l[0].t} to ${l[l.length-1].t}`:`${fDk(l[0].v)} to ${fD(tg(l[l.length-1].b))}`}</span><button type="button" class="b klein" data-act="st.auz" data-w="1"${ab+n<alle.length?'':h` disabled`}>Later</button></div>`:''}
 ${art==='saeulen'?h`<p class="mut mt">${mobil()?'Tap a row':'Click a column'} to see the steps behind it.</p>`:''}
 ${voll.length&&art!=='kacheln'?mobil()?mehr('st-auv',voll.length===1?`One overfull ${einh[0]}`:`All ${voll.length} overfull ${einh[1]}`,vollListe(voll)):h`<h3 class="st-h">Overfull ${einh[1]}</h3>${vollListe(voll)}`:''}
 ${r.ueber.length||r.ohneT.length?h`<p class="mut mt">Not shown: ${[r.ueber.length&&`${pl(r.ueber.length,'overdue step','overdue steps')} (${std(sum(r.ueber,s=>s.h))})`,r.ohneT.length&&`${pl(r.ohneT.length,'step without its own deadline','steps without their own deadline')} (${std(sum(r.ohneT,s=>s.h))})`].filter(Boolean).join(' and ')}.${on('autoplan')?h` <button type="button" class="lnk" data-act="st.apfehlt">Schedule</button>`:''}</p>`:''}
 ${art==='kacheln'?'':mehr('st-aut','As a table',h`<div class="scroll"><table class="tb"><thead><tr><th>${p==='m'?'Month':'Week'}</th>${da2.map(b=>h`<th>${AREA[b]}</th>`)}<th>Total</th><th>Available</th></tr></thead><tbody>${(art==='bahnen'?wl:l).map(z=>h`<tr><th>${z.t.replace('Week of ','').replace(/ /g,'\u00a0')}</th>${z.ar.filter(([b])=>r.ar[b]&&zg(b)).map(([,v])=>h`<td>${v>.04?fN(v):''}</td>`)}<td${z.voll?h` class="late"`:''}>${fN(z.ges)}</td><td>${fN(z.kap)}</td></tr>`)}</tbody></table></div>`)}`}});
/* Selected areas in their color, the rest together in gray. This way it stays visible whether it is too much overall. */
const teile=(z,zg)=>{const r=z.ar.filter(([b])=>zg(b)).map(([b,v])=>[P.chart.color(b),v]),u=sum(z.ar.filter(([b])=>!zg(b)),q=>q[1]);if(u>.01)r.push(['var(--st-rest)',u]);return r};
const vollListe=l=>h`<div class="st-vo">${l.slice(0,S.stVoll?200:8).map(z=>h`<div class="st-vr"><span><b>${z.t}</b><small>${std(z.ges)} planned, ${std(z.kap)} available, <span class="late">${std(z.ges-z.kap)} too much</span></small></span><button type="button" class="b klein" data-act="st.pzr" data-i="${z.i}">View steps</button></div>`)}</div>${l.length>8?h`<button type="button" class="b klein mt" data-act="st.voll">${S.stVoll?'Show less':`Show all ${l.length}`}</button>`:''}`;
act('st.voll',()=>{S.stVoll=!S.stVoll;keep();later()});
/* Steps behind a period with the hours that fall into it */
const anteil=(s,z)=>{const[a,e]=spanne(s);if(e<0)return 0;const f=fenster(a,e,s.h,kumul()),k=kumul(),g=k[f[1]+1]-k[f[0]],u=Math.max(f[0],z.a),o=Math.min(f[1],z.b);return u>o?0:g>EPS?s.h*(k[o+1]-k[u])/g:s.h};
act('st.pzr',b=>{const p=auPer(),i=+b.dataset.i,z0=auAlle()[i];if(!z0)return;sheet({title:z0.t,wide:true,html:()=>{const z=auWerte(z0),l=lage().l.filter(s=>s.e!==null&&s.e>=0).map(s=>[s,anteil(s,z0)]).filter(([,v])=>v>.04).sort((a,b)=>b[1]-a[1]);
 return h`<p class="mb">${auText(z)}</p>${konto(z.ges,z.kap)}<p class="mut mt mb">${l.length?'The number is the share that falls into this period.':'Nothing is due in this period.'}</p>${l.map(([s,v])=>zeile(s.x,`${std(v)}${v<s.h-.05?` of ${std(s.h)}`:''}${s.ohne?' assumed':''}`))}
 ${z.voll&&on('glaetten')?h`<div class="row mt"><button type="button" class="b" data-act="st.glatt" data-p="${p}" data-i="${i}"${rwAus()}>Relieve this${p==='m'?' month':' week'}</button></div>`:''}`}})});
P.slot('monate-kopf','auslastung',ms=>{const l=volleMonate(lastJetzt()).filter(z=>ms.includes(z.v.slice(0,7)));return l.length?h`<p class="mut mb">Too full${opt('auslastung.verteilt')?' if you only start in the weeks before the deadline':''}: ${l.map(z=>ms.length>12?P.fMon(z.v):MON[+z.v.slice(5,7)-1]).join(', ')}. <button type="button" class="lnk" data-v="auslastung">View workload</button></p>`:''});

/* ==================== Level the workload ==================== */
/* Goes through the overfull weeks in order and moves steps into free ones by whole weeks.
   First those that nothing waits for, then those with the most slack, the latest start and the lowest value.
   Limits: fixed and running steps stay, nothing goes past the end of a stage or goal, before the predecessor or after the successors. */
function glaette(nur){
 const L=lage(),kum=kumul(),r=lastJetzt(),W=zeitraeume('w',Math.ceil(r.bis/7)+opt('glaetten.weit')+3),lw=W.map(z=>imZr(r.ges,z)),kw=W.map(z=>(kum[z.b+1]-kum[z.a])*grenze()),wn=new Int32Array(LANG);W.forEach((z,i)=>{for(let d=z.a;d<=z.b;d++)wn[d]=i});
 const mxW=opt('glaetten.weit'),vorz=opt('glaetten.vor'),t0=L.t0,l=[],von=new Map();
 const teile=(s,a,e)=>{const m=new Map(),f=fenster(a,e,s.h,kum),k=kum[f[1]+1]-kum[f[0]];for(let i=wn[f[0]];i<=wn[f[1]];i++){const z=W[i],u=Math.max(f[0],z.a),o=Math.min(f[1],z.b),v=k>EPS?s.h*(kum[o+1]-kum[u])/k:i===wn[f[1]]?s.h:0;if(v>0)m.set(i,v)}return m};
 const beg=c=>c.a!==null?c.a:fenster(null,c.e,c.s.h,kum)[1]-Math.ceil(c.s.h/Math.max(.1,woche()/7))+1;
 for(const s of L.l){if(s.e===null||s.e<0)continue;const[a,e]=spanne(s),c={s,a,e,t:teile(s,a,e),fest:!!s.x.fix||s.x.st==='laeuft',w:null,k:0};l.push(c);von.set(s.id,c)}
 /* Neighbors through references to whole stages */
 const nach=new Map(),vor=new Map(),kante=(i,j)=>{if(!von.has(i)||!von.has(j)||i===j)return;(nach.get(i)||nach.set(i,[]).get(i)).push(von.get(j));(vor.get(j)||vor.set(j,[]).get(j)).push(von.get(i))};
 for(const s of L.l)for(const d of s.dp)if(d[0]==='§')for(const k of L.gr.get(d.slice(1))||[])kante(k,s.id);else kante(d,s.id);
 const oben=c=>{let m=c.e+mxW*7;for(const a of anc(c.s.x))if(a.e)m=Math.min(m,Math.max(c.e,nr(a.e)-t0));for(const n of nach.get(c.s.id)||[])m=Math.min(m,Math.max(c.e,beg(n)));return m};
 const unten=c=>{let m=Math.max(0,beg(c)-mxW*7);for(const a of anc(c.s.x))if(a.s)m=Math.max(m,Math.min(beg(c),nr(a.s)-t0));for(const n of vor.get(c.s.id)||[])m=Math.max(m,Math.min(beg(c),n.e));return m};
 const vollN=()=>lw.reduce((n,x,i)=>n+ +(x>kw[i]+SPIEL),0),vorher=vollN(),mv=[];
 for(let w=0;w<W.length;w++){if(nur&&(W[w].b<nur.a||W[w].a>nur.b))continue;let zahl=0;
  while(lw[w]>kw[w]+SPIEL&&zahl++<60){
   const kand=l.filter(c=>!c.fest&&!c.k&&(c.t.get(w)||0)>.05).map(c=>({c,frei:+!(nach.get(c.s.id)||[]).length,luft:oben(c)-c.e,b:beg(c),w:c.w??=+P.s.wert(c.s.x)||0})).sort((x,y)=>y.frei-x.frei||y.luft-x.luft||y.b-x.b||x.w-y.w);let ok=false;
   for(const{c,luft}of kand){const tief=beg(c)-unten(c),ks=[];for(let k=1;k<=mxW&&k*7<=luft;k++)ks.push(k);if(vorz)for(let k=1;k<=mxW&&k*7<=tief;k++)ks.push(-k);
    for(const k of ks){const a=c.a===null?null:c.a+k*7,e=c.e+k*7;if(e>=LANG||e<0)continue;const t=teile(c.s,a,e);let gut=(t.get(w)||0)<c.t.get(w)-.05;
     if(gut)for(const[i,v]of t){const alt=lw[i]-(c.t.get(i)||0);if(alt+v>kw[i]+.05&&alt+v>lw[i]+1e-6){gut=false;break}}
     if(!gut)continue;for(const[i,v]of c.t)lw[i]-=v;for(const[i,v]of t)lw[i]+=v;Object.assign(c,{a,e,t,k});mv.push(c);ok=true;break}
    if(ok)break}
   if(!ok)break}}
 return{mv:mv.map(c=>({x:c.s.x,k:c.k,e:dat(t0+c.e),e0:c.s.e})).sort((a,b)=>a.e0-b.e0),vorher,nachher:vollN()}}
const glattJetzt=()=>memo('st-gl',()=>glaette());
function glattZeig(z=null){const g=z?glaette(z):glattJetzt();
 vorschau({title:'Level the workload',text:g.mv.length?`Moves ${pl(g.mv.length,'step','steps')} by whole weeks. This brings the number of overfull weeks from ${g.vorher} down to ${g.nachher}. Fixed dates, predecessors and the ends of stages and goals are respected.${g.nachher?' The rest cannot be solved this way. Only less effort, more time or a different deadline for the goal helps there.':''}`:'',
  zeilen:g.mv.map(m=>({...terminZeile(m.x,m.e),unter:`${ort(m.x)}, ${std(m.x.h||opt('termincheck.annahme'))}`})),label:n=>pl(n,'step','steps')+' moved',leer:g.vorher?`${pl(g.vorher,'week is','weeks are')} too full, but no step can move without breaking a fixed date, a predecessor or the end of a goal. “What if” shows you what else helps.`:'No week is too full. There is nothing to level.'})}
act('st.glatt',b=>{const{i,p}=b.dataset;b.closest('dialog')?.close();glattZeig(i===undefined?null:zeitraeume(p==='m'?'m':'w',p==='m'?122:524)[+i])});
P.hint({fn:'glaetten',id:'glaetten',run:()=>{const g=glattJetzt(),n=g.vorher-g.nachher;return n>0?[{id:'st-glaetten',art:'Workload',titel:`Relieve ${pl(n,'overfull week','overfull weeks')}`,text:`${pl(g.mv.length,'step','steps')} with slack ${g.mv.length===1?'moves':'move'} into free weeks. You see every change first.`,gewinn:clamp(20+n*6,20,75),label:'Steps moved',go:()=>glattZeig()}]:[]}});

/* ==================== Auto-schedule ==================== */
const apS=()=>{const s=S.stAp&&typeof S.stAp==='object'?S.stAp:{},gz=new Set(lage().ziele.map(g=>g.id));return{u:s.u==='alles'?'alles':'fehlt',r:['wert','frist','ziele'].includes(s.r)?s.r:'wert',aus:(Array.isArray(s.aus)?s.aus:[]).filter(i=>gz.has(i)),beg:s.beg!==false,so:s.so!==false,sp:clamp(Math.round(+s.sp||0),0,52)}};
const apSetz=w=>{S.stAp={...apS(),...w};keep();later()};
/* Steps within reach get new days. Everything else stays put and keeps its hours. */
function einplanen(o){return memo('st-ap'+JSON.stringify(o),()=>{
 const L=lage(),aus=new Set(o.aus),fu=opt('autoplan.fuellen')/100,kap=Float64Array.from(kapaz(),(x,d)=>d<o.sp*7?0:x*fu),vorl=opt('prognose.vorlauf')*7,auf=opt('termincheck.aufholen')*7-1,schn=Math.max(.05,woche()*fu/7),l=[],y=[],rang=new Map(L.ziele.map((g,i)=>[g.id,i]));
 for(const s of L.l){const g=L.ziele[s.z],drin=!aus.has(g.id),fest=!!s.x.fix&&s.e!==null,neu=drin&&!fest&&(o.u==='alles'||s.e===null||s.e<0);
  if(!neu&&(s.e===null||s.e<0))continue;
  if(!neu){l.push({id:s.id,h:s.h,fr:0,fd:s.e,dp:s.dp,w:0,rg:-1,fest:true,fs:s.s!==null&&s.s<=s.e?s.s:OHNE,fe:s.e});y.push({s,neu:false});continue}
  const eig=s.e!==null&&s.e>=0?s.e:null,grz=eig??(s.ee!==null&&s.ee>=0?s.ee:null),fd=s.e!==null&&s.e<0?Math.min(s.ee!==null&&s.ee>=0?s.ee:Infinity,auf):grz??Infinity;
  let a=s.es!==null&&(grz===null||s.es<=grz)?s.es:0;if(eig!==null)a=Math.max(a,eig-Math.max(vorl,Math.ceil(s.h/schn*1.5)));if(s.x.st==='laeuft')a=0;
  l.push({id:s.id,h:s.h,fr:Math.max(0,a),fd:wirkFrist(Number.isFinite(fd)?fd:null,auf),dp:s.dp,w:o.r==='wert'?+P.s.wert(s.x)||0:0,rg:rang.get(g.id),fest:false,fs:OHNE,fe:0});y.push({s,neu:true,grz})}
 for(const[i,d]of L.gr)l.push({id:'§'+i,h:0,fr:0,fd:Infinity,dp:d,w:0,rg:1e9,fest:false,fs:OHNE,fe:0});
 const v=ruest(l,kap,o.r==='ziele'?'rang':o.r),r=lauf(v),nf=nachfolger(v,y.length),zl=[],nicht=[],je=new Map(),z=y.map((q,i)=>q.neu&&r.E[i]<LANG?{s:q.s,S:r.S[i],E:r.E[i],b:null,spaet:0,vor:null}:null);
 /* From the end backwards: A deadline only moves to the weekend as long as nobody waiting for it is due before that */
 const dran=j=>{const a=z[j];return y[j].neu?!a?Infinity:a.b!==null&&a.b>=a.S?a.b:a.E:l[j].fs>OHNE?l[j].fs:l[j].fe};
 for(let k=v.o.length;k--;){const i=v.o[k],a=z[i];if(!a)continue;const q=y[i],eng=Math.min(q.grz??Infinity,...nf(i).map(dran));if(o.so)a.E=runde(a.E,q.s.x,eng);a.b=apBeg(a,o);
  if(q.grz!==null&&a.E>Math.max(q.grz,6))a.spaet=a.E-q.grz;
  for(const j of nf(i))if(!y[j].neu&&a.E>dran(j)&&!(a.vor&&a.vor.d<=dran(j)))a.vor={x:y[j].s.x,d:dran(j),beg:l[j].fs>OHNE};if(a.vor)a.spaet=Math.max(a.spaet,a.E-a.vor.d)}
 y.forEach((q,i)=>{const g=L.ziele[q.s.z],j=je.get(g.id)||je.set(g.id,{g,l:[],ende:-1,h:0}).get(g.id),a=z[i];if(!q.neu){j.ende=Math.max(j.ende,q.s.e);return}
  if(!a){nicht.push(q.s);j.fehlt=true;return}j.l.push(a);j.ende=Math.max(j.ende,a.E);j.h+=q.s.h;zl.push(a)});
 return{zl,nicht,je:[...je.values()].filter(j=>j.l.length||j.fehlt),h:sum(zl,z=>z.s.h),spaet:zl.filter(z=>z.spaet)}})}
/* Enter a start if the step runs longer than a week or already had one. What is already running keeps its start. */
const apBeg=(z,o)=>z.s.x.st==='laeuft'&&z.s.s!==null&&z.s.s<=z.S?z.s.s:z.E-z.S>7&&o.beg||z.s.x.s?z.S:null;
const apSpaet=z=>z.vor?`“${z.vor.x.t}” waits for it and already ${z.vor.beg?'starts':'ends'} on ${fD(tg(z.vor.d))}`:`${dau(z.spaet)} later than wanted`;
const apZeilen=(o,p)=>{const zl=p.je.flatMap(j=>j.l.map(z=>{const e=tg(z.E),b=z.b===null?'':tg(z.b),q=terminZeile(z.s.x,e,{s:b,mit:a=>a.p&&!a.fix});return{...q,neu:b&&b!==e?`${fD(b)} to ${fD(e)}`:fD(e),gr:j.g.x.t,unter:[z.s.x.p!==j.g.id&&ort(z.s.x).split(', ').slice(1).join(', '),std(z.s.h)+(z.s.ohne?' assumed':'')].filter(Boolean).join(', '),warn:z.vor?apSpaet(z)+'.':q.warn}})).filter(z=>z.aend[0][1].e!==z.x.e||(z.aend[0][1].s||'')!==(z.x.s||''));
 /* Stages extend to match, the end of a goal remains your wish */
 const et=elternZeilen(p.zl.map(z=>[z.s.id,tg(z.E)])).filter(z=>z.x.p).map(z=>({...z,gr:'Stages that extend to match'}));return[...zl,...et]};
act('st.apu',b=>apSetz({u:b.dataset.w}));act('st.apr',b=>apSetz({r:b.dataset.w}));
chg('st.apb',e=>apSetz({[e.dataset.k]:e.checked}));chg('st.apsp',e=>{e.defaultValue=e.value;apSetz({sp:+e.value})});
chg('st.apfu',e=>{const n=num(e.value);if(!(n>0))return later();e.defaultValue=e.value;P.setFn({'autoplan.fuellen':clamp(Math.round(n),30,100)},'Maximum saved')});
chg('st.apz',e=>{const o=apS();apSetz({aus:e.checked?o.aus.filter(i=>i!==e.value):[...o.aus,e.value]})});
act('st.apalle',b=>apSetz({aus:b.dataset.w==='1'?[]:lage().ziele.map(g=>g.id)}));
act('st.apfehlt',b=>{S.stAp={...apS(),u:'fehlt',aus:[]};keep();b.closest('dialog')?.close();P.go('autoplan')});
act('st.apok',()=>{const o=apS(),p=einplanen(o),zl=apZeilen(o,p);vorschau({title:'Schedule',text:`${pl(p.zl.length,'step','steps')} with ${stdT(p.h)} in total, at most ${opt('autoplan.fuellen')}% of your hours filled.${p.spaet.length?` ${pl(p.spaet.length,'step will','steps will')} still be done later than wanted.`:''}`,zeilen:zl,label:n=>pl(n,'deadline','deadlines')+' set'})});
view({id:'autoplan',fn:'autoplan',gr:G,name:'Schedule',html(){
 const L=lage(),kopf=h`<h2>Auto-schedule</h2>`;if(!L.l.length)return h`<div class="kopf">${kopf}</div>${keinPlan()}`;
 const o=apS(),p=einplanen(o),zl=apZeilen(o,p),wz=L.ziele.filter(g=>!g.park&&g.off.length),an=wz.filter(g=>!o.aus.includes(g.id)),ende=p.zl.length?Math.max(...p.zl.map(z=>z.E)):-1,fest=L.l.filter(s=>s.x.fix&&s.e!==null&&s.e>=0).length,um=L.l.filter(s=>s.x.fix&&s.e!==null&&s.e<0&&!o.aus.includes(L.ziele[s.z].id));
 return h`<div class="kopf">${kopf}<div class="row"><button type="button" class="b pri" data-act="st.apok"${zl.length&&P.rw?'':h` disabled`}>${zl.length?`Preview ${pl(zl.length,'change','changes')}`:'Nothing to change'}</button></div>
 <p class="mut">Spreads steps over your free hours from today on. Predecessors come before successors, and fixed dates stay put. If there is only room for one of two steps before a deadline, the deadline wins.</p></div>
 <div class="st-ei"><div class="st-hb"><span class="st-lb">What to schedule</span>${P.seg('st.apu',{fehlt:'Only what is missing',alles:'Everything'},o.u,'What to schedule')}<small>${o.u==='fehlt'?'Steps without a deadline and overdue ones. All other deadlines stay.':'Every step without a fixed date. Current deadlines count as the latest.'}</small></div>
 <div class="st-hb"><span class="st-lb">What comes first</span>${P.seg('st.apr',{wert:'Most valuable',frist:'Early deadlines',ziele:'Goals in order'},o.r,'What comes first')}<small>${{wert:'By value, as long as every deadline can still be met afterwards.',frist:'What is due first comes first. This keeps the longest delay as short as possible.',ziele:'The top goal in the plan gets your hours first.'}[o.r]}</small></div>
 <div class="st-hb"><label class="st-lb" for="st-apsp">Start no earlier than in</label><span class="row"><input class="f st-kz" id="st-apsp" type="number" min="0" max="52" step="1" value="${o.sp}" data-chg="st.apsp"> weeks</span><label class="st-lb" for="st-apfu">Fill at most</label><span class="row"><input class="f st-kz" id="st-apfu" type="number" min="30" max="100" step="5" value="${opt('autoplan.fuellen')}" data-chg="st.apfu"${rwAus()}> % of the hours</span></div>
 <div class="st-hb"><label class="chk"><input type="checkbox" data-chg="st.apb" data-k="beg"${o.beg?h` checked`:''}>Also enter a start for long steps</label><label class="chk"><input type="checkbox" data-chg="st.apb" data-k="so"${o.so?h` checked`:''}>Put deadlines on the weekend</label></div></div>
 ${mehr('st-apz',`Choose goals (${an.length} of ${wz.length})`,h`<div class="row mb"><button type="button" class="b klein" data-act="st.apalle" data-w="1">All</button><button type="button" class="b klein" data-act="st.apalle" data-w="0">None</button></div><div class="st-zw2">${wz.map(g=>h`<label class="chk" style="${P.col(g.x)}"><input type="checkbox" value="${g.id}" data-chg="st.apz"${o.aus.includes(g.id)?'':h` checked`}><span class="pt"></span>${g.x.t}</label>`)}</div>`)}
 ${satz({nach:fest?`${pl(fest,'date is','dates are')} fixed.`:''})}
 ${p.zl.length||p.nicht.length?h`<div class="kzn st-kzn mt">${P.stat({name:'Scheduled',wert:pl(p.zl.length,'step','steps'),zusatz:stdT(p.h)})}${P.stat({name:'Last new deadline',wert:ende<0?'none':fD(tg(ende)),zusatz:ende<0?'':`in ${pl(Math.max(1,Math.round(ende/7)),'week','weeks')}`})}${P.stat({name:'Later than wanted',wert:fN(p.spaet.length),zusatz:p.spaet.length?`at most ${dau(Math.max(...p.spaet.map(z=>z.spaet)))}`:p.nicht.length?`${pl(p.nicht.length,'step','steps')} without room`:'all on time'})}</div>
 ${p.nicht.length?h`<section class="tafel mb"><h3>Does not fit</h3><p>${pl(p.nicht.length,'step finds','steps find')} no room in the next ten years: ${p.nicht.slice(0,6).map(s=>s.x.t).join(', ')}${p.nicht.length>6?' and others':''}. More hours per week or less effort would help.</p></section>`:''}
 ${p.spaet.length?h`<section class="tafel mb"><h3>${o.u==='fehlt'?'No room before then':'Not everything gets done on time'}</h3><p>${pl(p.spaet.length,'step will be','steps will be')} done later than wanted${o.u==='fehlt'?' because the weeks before are already full. With “Everything”, the other steps move too.':'. More hours, less effort or setting a goal aside would help.'}</p><div class="row mt">${o.u==='fehlt'?h`<button type="button" class="b klein" data-act="st.apu" data-w="alles">Reschedule everything</button>`:hin('szenarien','szenarien','What if')}</div></section>`:''}
 ${um.length?h`<p class="mut mb st-lw">${um.length===1?'One fixed date is':`${um.length} fixed dates are`} already in the past and ${um.length===1?'stays':'stay'} as ${um.length===1?'it is':'they are'}: ${namen(um.slice(0,5).map(s=>s.x))}${um.length>5?`and ${um.length-5} more`:''}</p>`:''}
 ${p.je.map(j=>{const sp=j.g.soll!==null&&!j.g.aus&&j.ende>Math.max(6,j.g.soll),zs=j.l.filter(z=>z.spaet).length;return h`<details class="st-ag" style="${P.col(j.g.x)}" data-auf="ap-${j.g.id}"${P.auf('ap-'+j.g.id)}><summary><span class="st-an2">${j.g.x.t}</span><span class="st-am">${pl(j.l.length,'step','steps')}, end: ${j.ende<0?'open':fD(tg(j.ende))}</span>${j.g.soll===null||j.g.aus?mark('goal has no deadline',''):sp?mark(`${dau(j.ende-j.g.soll)} after the goal’s deadline`,'schlecht'):mark('before the goal’s deadline','gut')}${zs&&!sp?mark(`${zs} later than wanted`,'schlecht'):''}</summary>
 ${j.l.slice().sort((a,b)=>a.E-b.E||a.S-b.S).map(z=>{const b=z.b===null?'':tg(z.b),e=tg(z.E);return h`<div class="st-ap"><span class="st-ot"><button type="button" class="ti" data-ed="${z.s.id}">${P.brk(z.s.x.t)}</button><small>${[z.s.x.e?`was ${fD(z.s.x.e)}`:'no deadline so far',std(z.s.h)+(z.s.ohne?' assumed':'')].join(', ')}${z.spaet?h`, <span class="late">${apSpaet(z)}</span>`:''}</small></span><span class="due">${b&&b!==e?h`${fD(b)} to `:''}${fD(e)}</span><button type="button" class="b klein" data-act="st.fix" data-id="${z.s.id}" data-d="${e}"${rwAus()}>Lock</button></div>`})}</details>`})}`
 :P.empty(!an.length?'No goal is selected.':o.u==='fehlt'?'Every open step has a deadline, and nothing is overdue.':'There is nothing to schedule here. All dates are fixed.',h`<div class="row">${!an.length?h`<button type="button" class="b" data-act="st.apalle" data-w="1">Select all goals</button>`:o.u==='fehlt'?h`<button type="button" class="b" data-act="st.apu" data-w="alles">Reschedule everything</button>`:''}</div>`)}
 ${mehr('st-apw','How this is calculated',h`<div class="st-tx"><p>First, fixed dates and all steps that are not being rescheduled get their hours in the days before them. Then the others follow in order, each as early as possible, but no earlier than ${pl(opt('prognose.vorlauf'),'week','weeks')} before its current deadline. Large steps run over several weeks.</p><p>If something has to wait for a step, the step inherits the earlier deadline and the higher value. The end of a goal is never changed. Stages extend to match if their steps end later.</p><p>If a deadline should stay put in future runs, tap “Lock”.</p></div>`)}`}});
act('st.fix',b=>{const x=it(b.dataset.id),d=okD(b.dataset.d||'');if(x)P.patch(x.id,{fix:1,...(d?{e:d,...(x.s>d?{s:''}:{})}:{})},'Date locked')});
P.aktion({fn:'',id:'st-fix',name:x=>x.fix?'Unlock date':'Lock date',test:x=>!!x.e&&!done(x)&&['autoplan','glaetten','szenarien','konflikte'].some(on),run:x=>P.patch(x.id,{fix:x.fix?0:1},x.fix?'Date unlocked':'Date locked')});
P.aktion({fn:'autoplan',id:'st-ap',name:'Auto-schedule',test:x=>!parked(x)&&P.leaves(x).some(k=>k.p&&k.st!=='fertig'),run:x=>{const z=root(x).id;S.stAp={...apS(),aus:lage().ziele.map(g=>g.id).filter(i=>i!==z)};S.auf['ap-'+z]=true;keep();P.go('autoplan')}});
P.hint({fn:'autoplan',id:'autoplan',run:()=>{const o={u:'fehlt',r:'wert',aus:[],beg:true,so:true,sp:0},n=lage().l.filter(s=>(s.e===null||s.e<0)&&!s.x.fix).length;return n?[{id:'st-autoplan',art:'Schedule',titel:`${pl(n,'step needs','steps need')} a deadline`,text:'No deadline yet, or overdue. The planner suggests free weeks, and you see every change first.',gewinn:clamp(15+n*2,15,60),label:'Scheduled',go:()=>{S.stAp=o;keep();P.go('autoplan')}}]:[]}});

/* ==================== Planned and actual ==================== */
const siS=()=>{const s=S.stSi&&typeof S.stSi==='object'?S.stSi:{};return{z:it(s.z)?s.z:'',e:s.e==='h'?'h':'s',a:!!s.a,r:s.r==='alles'?'alles':'jahr'}};
const siSetz=w=>{S.stSi={...siS(),...w};keep();later()};
/* Deadline of a step, otherwise that of its stage or goal. "Original" takes the first one, before it was postponed. */
const planTag=(x,alt)=>{if(x.e)return alt&&x.e0?x.e0:x.e;for(const a of anc(x))if(a.e)return alt&&a.e0?a.e0:a.e;return''};
/* Status of one goal or all: weight 1 or hours per step */
function stand(z,e,alt){return memo('st-si'+z+'|'+e+(alt?1:0),()=>{
 const T=today(),an=opt('termincheck.annahme'),g=e==='h'?x=>x.h||an:()=>1,l=(z?P.leaves(it(z)).filter(x=>x.p):P.steps()).filter(x=>!parked(x)),soll=[],ist=[];let ges=0,ohneT=0,n=0,d=0;
 for(const x of l){const w=g(x),p=planTag(x,alt);n++;ges+=w;if(p)soll.push([p,w]);else ohneT++;if(x.st==='fertig'){d++;ist.push([x.d||(p&&p<T?p:T),w])}}
 const ord=(a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0;soll.sort(ord);ist.sort(ord);const bis=(l,t)=>{let s=0;for(const[d,w]of l){if(d>t)break;s+=w}return s},sH=bis(soll,T),iH=bis(ist,T),q=sH>0?iH/sH*100:null;
 /* Pace from the last weeks, at the earliest since the first completed step */
 const W=opt('burnup.wochen'),a0=addD(T,-7*W+1),a=ist.length&&ist[0][0]>a0?ist[0][0]:a0,fen=ist.filter(([d])=>d>=a),wo=(diffD(a,T)+1)/7,rate=fen.length>=3&&wo>=2?sum(fen,f=>f[1])/wo:0,rest=ges-iH;
 return{l,n,d,ges,soll,ist,sH,iH,q,ohneT,bis,rate,fen:fen.length,wo,ende:rate>0&&rest>0?addD(T,Math.min(9000,Math.ceil(rest/rate*7))):'',fertig:rest<=1e-9&&ges>0,erst:[soll[0]?.[0],ist[0]?.[0]].filter(Boolean).sort()[0]||'',letzt:soll.length?soll[soll.length-1][0]:''}})}
const siWort=s=>s.fertig?['done','gut']:s.q===null?['nothing due','']:s.q>=95?['on track','gut']:s.q>=85?['slightly behind','']:['at risk','schlecht'];
act('st.sie',b=>siSetz({e:b.dataset.w}));act('st.sir',b=>siSetz({r:b.dataset.w}));act('st.siz',b=>siSetz({z:b.dataset.id||''}));chg('st.sizw',e=>siSetz({z:e.value}));chg('st.sia',e=>siSetz({a:e.checked}));
view({id:'sollist',fn:'burnup',gr:G,name:'Planned and actual',html(){
 const o=siS(),kopf=h`<h2>Planned and actual</h2>`,s=stand(o.z,o.e,o.a);if(!stand('','s',false).n)return h`<div class="kopf">${kopf}</div>${keinPlan()}`;
 const T=today(),f=n=>o.e==='h'?std(n):fN(n),W=opt('burnup.wochen'),J=+T.slice(0,4),jv=[J+'-01-01',P.spanne()[0]].sort()[1],neu=jv.slice(5)>='11',jb=J+neu+'-12-31',jahr=neu?`${J}/${String(J+1).slice(2)}`:String(J),lang=s.letzt&&s.erst&&diffD(s.erst,s.letzt)>550,von=o.r==='jahr'&&lang?jv:[s.erst,T].filter(Boolean).sort()[0]||T,bis=o.r==='jahr'&&lang?jb:[s.letzt,T,s.ende&&s.ende<addD(s.letzt||T,400)?s.ende:''].filter(Boolean).sort().pop();
 const tage=Math.max(7,diffD(von,bis)),n=Math.min(52,Math.max(6,Math.round(tage/7))),x=[...new Set([...Array.from({length:n+1},(_,i)=>addD(von,Math.round(tage*i/n))),...(T>=von&&T<=bis?[T]:[])])].sort(),t1=x.map(d=>s.bis(s.soll,d)),t2=x.map(d=>d<=T?s.bis(s.ist,d):null),t3=x.map(d=>s.rate&&!s.fertig&&d>=T?Math.min(s.ges,s.iH+s.rate*diffD(T,d)/7):null);
 const[w,art]=siWort(s),lab=d=>fDk(d)+(tage>400?' '+d.slice(2,4):''),gz=lage().ziele.filter(g=>!g.park&&g.n).map(g=>({g,s:stand(g.id,o.e,o.a)})),r=z=>z.s.fertig?1e6:z.s.q===null?1e5:z.s.q;
 return h`<div class="kopf">${kopf}<div class="row"><label class="row st-wl"><span class="mut">Goal</span><select class="f st-sel" data-chg="st.sizw" data-k="sizw"><option value="">All goals</option>${gz.map(({g})=>h`<option value="${g.id}"${o.z===g.id?h` selected`:''}>${g.x.t}</option>`)}</select></label>${P.seg('st.sie',{s:'Steps',h:'Hours'},o.e,'Counted by')}</div></div>
 <div class="kzn st-kzn">${P.stat({name:'Done',wert:`${f(s.iH)} of ${f(s.ges)}`,zusatz:fP(s.ges?s.iH/s.ges*100:0)})}${P.stat({name:'Planned by today',wert:f(s.sH),zusatz:s.sH>s.iH+1e-9?`${f(s.sH-s.iH)} missing`:s.sH?'caught up':'nothing due yet'})}${P.stat({name:'Status',wert:w[0].toUpperCase()+w.slice(1),zusatz:s.q===null?'':`${fP(s.q)} of the plan`,tip:'Done divided by planned by today: from 95% on track, 85 to 94% slightly behind, below that at risk'})}${P.stat({name:'Heading for',wert:s.fertig?'done':s.ende?fD(s.ende):'unknown',zusatz:s.fertig?'':s.ende?s.letzt?s.ende>s.letzt?`${dau(diffD(s.letzt,s.ende))} after the last deadline`:'before the last deadline':'':`not enough data`,tip:`If things continue as in the last ${W} weeks`})}</div>
 ${lang?h`<div class="row mb">${P.seg('st.sir',{jahr,alles:'Whole plan'},o.r,'Period')}</div>`:''}
 ${P.chart.line({id:'st-si',x:x.map(lab),series:[{name:'Planned',color:'var(--mut)',v:t1},{name:'Done',color:'var(--act)',v:t2},...(t3.some(v=>v!==null)&&s.rate?[{name:'Trend',color:'color-mix(in srgb,var(--act) 50%,var(--bg))',v:t3}]:[])],fmt:f,label:'Planned and completed work over time',h:230,kopf:'Until',max:o.r==='alles'||!lang?s.ges:undefined})}
 <p class="mut mt">${s.d?s.rate?`Trend: Over the last ${fN(s.wo,0)} weeks you completed ${f(Math.round(s.rate*10)/10)}${o.e==='h'?'':s.rate===1?' step':' steps'} per week. The line simply continues at that rate.`:`A trend needs at least three completed steps in the last ${W} weeks. So far there ${s.fen===1?'is '+wort(s.fen):'are '+wort(s.fen)}.`:'Nothing is done yet. As soon as you check off steps, the second line appears here.'}${s.ohneT?` ${pl(s.ohneT,'step','steps')} without a deadline ${s.ohneT===1?'is':'are'} not counted as planned.`:''}${o.e==='h'&&s.l.some(x=>!x.h)?` Steps without an estimate count as ${stdT(opt('termincheck.annahme'))}.`:''}</p>
 <label class="chk mt"><input type="checkbox" data-chg="st.sia" data-k="sia"${o.a?h` checked`:''}>Compare with the original deadlines, before they were postponed</label>
 <h3 class="st-h">Status per goal</h3><div class="st-sg">${gz.sort((a,b)=>r(a)-r(b)||a.g.i-b.g.i).map(({g,s})=>{const[w,a]=siWort(s);return h`<div class="st-sr${o.z===g.id?' st-hv':''}" style="${P.col(g.x)}"><span class="st-zn"><span class="pt"></span><button type="button" class="ti" data-act="st.siz" data-id="${o.z===g.id?'':g.id}">${P.brk(g.x.t)}</button></span>${P.chart.meter(s.ges?s.iH/s.ges*100:0,{pace:s.ges?s.sH/s.ges*100:0,color:P.chart.color(g.b),name:g.x.t})}<span class="st-sw">${f(s.iH)} of ${f(s.ges)}<small>planned ${f(s.sH)}</small></span>${mark(w,a)}</div>`})}</div>
 <p class="mut mt">The bar shows what is done, the line what was planned until today.</p>`}});
P.slot('uebersicht','burnup',()=>{const s=stand('','s',false);if(!s.n)return'';const[w]=siWort(s),z=lage().ziele.filter(g=>!g.park&&g.n).map(g=>[g,stand(g.id,'s',false)]).filter(([,s])=>s.q!==null&&s.q<85&&!s.fertig).sort((a,b)=>a[1].q-b[1].q);return h`<section class="tafel"><h3>Planned and actual</h3><p><b>${w[0].toUpperCase()+w.slice(1)}</b>${s.q===null?'':`: ${s.iH} done, ${s.sH} planned by today`}.</p>${z.length?h`<p class="mut st-lw">Furthest behind: ${namen(z.slice(0,3).map(([g])=>g.x))}</p>`:''}<button type="button" class="b klein mt" data-v="sollist">Open planned and actual</button></section>`});

/* ==================== Conflicts ==================== */
const KA={vorg:['Order','A predecessor only ends when its successor is already running or should be done.'],zeit:['Outside the period','An entry lies before the start or after the end of its stage or goal.'],dreh:['End before start','Start and end are swapped.'],kurz:['Period too short','Between start and end you have fewer hours than the step needs.'],fest:['Fixed date in a full week','The date is fixed, but the week is already overfull.'],park:['Predecessor parked','An entry waits for something that is parked and would never get its turn.'],kreis:['In a circle','Entries are waiting for each other.']};
const offenE=x=>!done(x)&&!parked(x),ebene=x=>x.p?'stage':'goal';
/* Last deadline of an entry: its own, otherwise the latest of its open steps */
const endeVon=x=>x.e||P.leaves(x).filter(k=>k.st!=='fertig'&&k.e).map(k=>k.e).sort().pop()||'';
const brauchtTage=x=>Math.max(1,Math.ceil((x.h||opt('termincheck.annahme'))/Math.max(.1,woche()/7)));
/* All parents that end too early for a new end extend to match. If one of them is fixed, this suggestion is not possible (null). */
const dehne=(x,e)=>{const l=anc(x).filter(a=>a.e&&a.e<e);return l.some(a=>a.fix)?null:l.map(a=>[a.id,{e}])};
const konflikte=()=>memo('st-kf',()=>{
 const r=[],L=lage(),T=today(),k=kumul(),mitDp=on('abhaengig'),paar=new Set(),N=d=>nr(d)-L.t0,add=(art,x,sch,text,fix)=>r.push({id:art+'-'+x.id+(sch?'-'+sch:''),art,x,text,fix:fix.filter(Boolean)});
 /* Goals and stages first: What is already reported there is not repeated for their steps */
 for(const x of P.items().filter(offenE).sort((a,b)=>anc(a).length-anc(b).length)){
  if(x.s&&x.e&&x.s>x.e){add('dreh',x,'',`Start ${fD(x.s)}, end ${fD(x.e)}.`,[!x.fix&&{t:'Swap start and end',aend:[[x.id,{s:x.e,e:x.s}]],m:'Start and end swapped'},{t:'Remove start',aend:[[x.id,{s:''}]],m:'Start removed'}]);continue}
  const ae=anc(x).find(a=>a.e),as=anc(x).find(a=>a.s);
  if(ae&&x.e&&x.e>ae.e)add('zeit',x,'e',`Ends on ${fD(x.e)}, but “${ae.t}” already ends on ${fD(ae.e)}.`,[!x.fix&&ae.e>=T&&{t:`Bring forward to ${fD(ae.e)}`,aend:[[x.id,{e:ae.e,...(x.s?{s:addD(x.s,-diffD(ae.e,x.e))}:{})}]],m:'Brought forward'},dehne(x,x.e)&&{t:`Extend the ${ebene(ae)} until ${fD(x.e)}`,aend:dehne(x,x.e),m:'Extended'}]);
  else if(as&&(x.s||x.e)&&(x.s||x.e)<as.s){const s=x.s||x.e;add('zeit',x,'s',`${x.s?'Starts':'Ends'} on ${fD(s)}, but “${as.t}” only starts on ${fD(as.s)}.`,[!x.fix&&!(ae&&addD(x.e||s,diffD(s,as.s))>ae.e)&&{t:`Move to ${fD(as.s)}`,aend:[[x.id,{...(x.s?{s:as.s}:{}),...(x.e?{e:addD(x.e,diffD(s,as.s))}:{})}]],m:'Moved'},!anc(x).some(a=>a.fix&&a.s>s)&&{t:`Start the ${ebene(as)} earlier, on ${fD(s)}`,aend:anc(x).filter(a=>a.s&&a.s>s).map(a=>[a.id,{s}]),m:'Start brought forward'}])}
  if(x.s&&x.e&&x.h>0&&!kids(x.id).length&&x.p&&x.e>=T){const a=Math.max(0,N(x.s)),b=Math.min(LANG-1,N(x.e)),hat=k[b+1]-k[a];if(x.h>hat+.5){let e=b;while(e<LANG-1&&k[e+1]-k[a]<x.h)e++;let s=a;while(s>0&&k[b+1]-k[s]<x.h)s--;const ed=dat(L.t0+runde(e,x)),eng=dehne(x,ed),frueh=k[b+1]-k[s]>=x.h;
   add('kurz',x,'',`From ${fD(x.s)} to ${fD(x.e)} you have ${stdT(hat)}, but the step needs ${stdT(x.h)}.`,[frueh&&{t:`Start earlier, on ${fD(dat(L.t0+s))}`,aend:[[x.id,{s:dat(L.t0+s)}]],m:'Start brought forward'},!x.fix&&eng&&{t:`Extend until ${fD(ed)}`,aend:[[x.id,{e:ed}],...eng],m:'Extended'}])}}
  if(!mitDp)continue;
  for(const o of[x,...anc(x)])for(const i of dpl(o)){const p=it(i);if(!p||done(p))continue;const ohne={t:'Remove link',aend:[[o.id,{dp:dpl(o).filter(z=>z!==i).join(' ')}]],m:'Link removed'};
   if(parked(p)){if(o===x)add('park',x,p.id,`Waits for “${p.t}”, which is parked.`,[p.st==='geparkt'&&{t:'Resume predecessor',aend:[[p.id,{st:'offen'}]],m:'Resumed'},ohne]);continue}
   const pe=endeVon(p),b=x.s||x.e;if(!pe||!b||(x.s?pe<=x.s:pe<=x.e)||anc(x).some(a=>paar.has(a.id+'|'+i)))continue;paar.add(x.id+'|'+i);
   const n=x.s?diffD(x.s,pe):0,ne=x.s?(x.e?addD(x.e,n):''):addD(pe,brauchtTage(x)),pneu=x.s||addD(x.e,-brauchtTage(x)),pp=!kids(p.id).length&&!p.fix&&pneu>=T&&p.e;
   const eng=ne?dehne(x,ne):[];
   add('vorg',x,p.id,`Waits for “${p.t}” until ${fD(pe)}, ${x.s?`but already starts on ${fD(x.s)}`:`but should be done by ${fD(x.e)}`}.`,[!x.fix&&eng&&{t:(ne?`Move to ${x.s&&pe<ne?fDk(pe)+' – ':''}${fD(ne)}`:`Move start to ${fD(pe)}`)+(eng.length?`, extend the ${eng.map(z=>ebene(it(z[0]))).join(' and ')} to match`:''),aend:[[x.id,{...(x.s?{s:pe}:{}),...(ne?{e:ne}:{})}],...eng],m:'Moved'},pp&&{t:`Bring predecessor forward to ${fD(pneu)}`,aend:[[p.id,{e:pneu,...(p.s?{s:addD(p.s,-diffD(pneu,p.e))}:{})}]],m:'Predecessor brought forward'},ohne])}}
 if(mitDp){const g=grund(),name=i=>it(i[0]==='§'?i.slice(1):i);for(const[i,j]of g.v.kreis){const a=name(g.l[i].id),b=name(g.l[j].id);if(!a||!b)continue;
  /* The link can sit on the stage or on the goal, and it can point to a stage that contains the other step */
  const kreise=[[a,b],[b,a]].map(([x,y])=>{const zu=new Set([y.id,...anc(y).map(z=>z.id),...desc(y).map(z=>z.id)]),w=[x,...anc(x),...desc(x)].find(z=>dpl(z).some(d=>zu.has(d)));return w&&{t:`Stop “${w.t}” from waiting`,aend:[[w.id,{dp:dpl(w).filter(d=>!zu.has(d)).join(' ')}]],m:'Link removed'}});
  add('kreis',a,b.id,`“${a.t}” and “${b.t}” are waiting for each other. One of the links has to go.`,kreise)}}
 if(on('auslastung')){const W=zeitraeume('w',524),l=lastJetzt();for(const s of L.l){if(!s.x.fix||s.e===null||s.e<0)continue;const z=W.find(z=>s.e<=z.b);if(!z)continue;const g=imZr(l.ges,z),h1=l.kum[z.b+1]-l.kum[z.a];if(zuVoll(g,h1))add('fest',s.x,'',`${z.t}: ${std(g)} planned, ${std(h1)} available.`,[on('glaetten')&&{t:'Move other steps',go:()=>glattZeig(z)},{t:'Unlock date',aend:[[s.id,{fix:0}]],m:'Date unlocked'}])}}
 const o=Object.keys(KA);return r.sort((a,b)=>o.indexOf(a.art)-o.indexOf(b.art)||(a.x.e||'9').localeCompare(b.x.e||'9'))});
const opsVon=aend=>{const m=new Map();for(const[k,p]of aend)m.set(k,{...(m.get(k)||{}),...p});return[...m].filter(([k])=>it(k)).map(([k,p])=>[k,{...it(k),...p}])};
act('st.kfix',b=>{const c=konflikte().find(c=>c.id===b.dataset.id),f=c?.fix[+b.dataset.n];if(!f)return;if(f.go)f.go();else save(opsVon(f.aend),f.m)});
act('st.kalle',()=>vorschau({title:'Fix conflicts',text:'The first suggestion for each conflict. After that the planner checks again, since some are solved together.',kopf:['Problem','Solution'],breit:true,zeilen:konflikte().filter(c=>c.art!=='fest'&&c.fix.some(f=>f.aend)).map(c=>{const f=c.fix.find(f=>f.aend);return{x:c.x,t:c.x.t,unter:ort(c.x),alt:c.text,neu:f.t,aend:f.aend,gr:KA[c.art][0]}}),label:n=>pl(n,'conflict','conflicts')+' fixed'}));
view({id:'konflikte',fn:'konflikte',gr:G,name:'Conflicts',html(){
 const l=konflikte(),kopf=h`<h2>Conflicts</h2>`,arten=[...new Set(l.map(c=>c.art))];
 if(!l.length)return h`<div class="kopf">${kopf}</div>${P.items().length?P.empty('No date contradicts another.',hin('termincheck','termincheck','View deadline check','b')):keinPlan()}<p class="mut mt">What is checked: ${Object.values(KA).map(k=>k[0]).join(', ')}.</p>`;
 return h`<div class="kopf">${kopf}${l.length>1?h`<button type="button" class="b" data-act="st.kalle"${rwAus()}>View all suggestions</button>`:''}<p class="mut">${pl(l.length,'place where','places where')} your plan contradicts itself. Every solution can be undone.</p></div>
 ${arten.map(a=>h`<section class="st-kg"><h3>${KA[a][0]}</h3><p class="mut">${KA[a][1]}</p>${l.filter(c=>c.art===a).slice(0,100).map(c=>h`<div class="st-kf" style="${P.col(c.x)}"><span class="pt"></span><span class="st-ot"><button type="button" class="ti" data-ed="${c.x.id}">${P.brk(c.x.t)}</button><small>${ort(c.x)}</small><span class="st-kt">${c.text}</span></span><span class="row">${c.fix.map((f,n)=>h`<button type="button" class="b klein" data-act="st.kfix" data-id="${c.id}" data-n="${n}"${rwAus()}>${f.t}</button>`)}${c.fix.length?'':h`<button type="button" class="b klein" data-ed="${c.x.id}">Open</button>`}</span></div>`)}</section>`)}`}});
P.hook('zahl:strategie','konflikte',()=>konflikte().length);
P.hint({fn:'konflikte',id:'konflikte',run:()=>konflikte().filter(c=>c.art!=='fest'&&c.fix.some(f=>f.aend)).slice(0,10).map(c=>{const f=c.fix.find(f=>f.aend);return{id:'st-kf-'+c.id,art:'Conflict',titel:c.x.t,text:`${c.text} Suggestion: ${f.t}.`,gewinn:c.art==='kreis'||c.art==='park'?70:c.art==='vorg'?60:45,label:f.m,ops:()=>opsVon(f.aend)}})});

/* ==================== Predecessors ==================== */
const nachM=()=>memo('st-nf',()=>{const m=new Map();for(const x of P.items())for(const i of dpl(x))if(it(i))(m.get(i)||m.set(i,[]).get(i)).push(x);return m});
/* Open predecessors, including those inherited from stage and goal */
const wartet=()=>memo('st-wt',()=>{const m=new Map();if(on('abhaengig'))for(const x of P.items()){const l=[x,...anc(x)].flatMap(dpl);if(!l.length||done(x))continue;const r=[...new Set(l)].map(it).filter(p=>p&&p!==x&&!done(p));if(r.length)m.set(x.id,r)}return m});
P.provide('blockiert','abhaengig',x=>wartet().get(x.id)||[]);
const freiSeit=()=>memo('st-fs',()=>{const m=new Map(),T=today(),n=opt('abhaengig.frei');if(!on('abhaengig'))return m;for(const x of P.items()){if(!dpl(x).length||!offenE(x)||wartet().has(x.id))continue;let d='';for(const i of dpl(x)){const p=it(i);if(!p)continue;const e=[p,...desc(p)].map(z=>z.d||'').sort().pop();if(e>d)d=e}if(d&&diffD(d,T)<=n)m.set(x.id,d)}return m});
const kurzT=t=>t.length>30?t.slice(0,28).replace(/\s+\S*$/,'')+' …':t;
P.badge('abhaengig',(x,wo)=>{const w=wartet().get(x.id);if(w){if(wo==='zeitplan')return'';return h`<span class="mk st-ww" data-tip="${w.map(p=>p.t).join('\n')}">waits for ${w.length===1?`“${kurzT(w[0].t)}”`:`${w.length} predecessors`}</span>`}const d=freiSeit().get(x.id);return d&&wo!=='zeitplan'?h`<span class="mk gutt st-ww" data-tip="The last predecessor has been done since ${fD(d)}">now free</span>`:''});
/* Does a chain lead from this predecessor back to the entry? Then it would end up waiting for itself. */
function kreisUeber(id,p0,ziel){
 const x=id&&it(id),tabu=new Set([id,...(x?desc(x).map(a=>a.id):[])]),pa=p0&&it(p0);if(pa)for(const a of[pa,...anc(pa)])tabu.add(a.id);if(tabu.has(ziel))return true;
 const ge=new Set(),q=[ziel];while(q.length){const i=q.pop();if(tabu.has(i))return true;if(ge.has(i))continue;ge.add(i);const y=it(i);if(y)for(const z of[y,...anc(y),...desc(y)])if(z.id!==id&&!(pa&&anc(pa).concat(pa).includes(z)))q.push(...dpl(z))}return false}
const dpFehler=x=>{if(!x.id&&!x.dp)return'';for(const i of dpl(x)){const v=it(i);if(v&&kreisUeber(x.id,x.p,i))return`“${v.t}” cannot be a predecessor: It belongs to this entry or is itself waiting for it. That would create a circle.`}return''};
P.hook('pruefen','abhaengig',dpFehler);
const verwandt=x=>[x.id,...anc(x).map(a=>a.id),...desc(x).map(a=>a.id)];
async function waehleVor(x){const alt=dpl(x),r=await P.pick({title:`What is “${x.t}” waiting for?`,multi:true,sel:alt,not:verwandt(x),filter:y=>!done(y)&&!parked(y)||alt.includes(y.id)});if(!r)return;const f=dpFehler({...x,dp:r.join(' ')});if(f){toast(f);return}P.patch(x.id,{dp:r.join(' ')},r.length?'Predecessors saved':'Predecessors removed')}
P.aktion({fn:'abhaengig',id:'st-dp',name:'Choose predecessors',test:x=>!done(x),run:waehleVor});
act('st.dp',b=>{const x=it(b.dataset.id);b.closest('dialog')?.close();if(x)waehleVor(x)});
const vorNeu=async()=>{const r=await P.pick({title:'Which entry should wait?',filter:x=>!done(x)&&!parked(x)});const x=r&&it(r[0]);if(x)waehleVor(x)};act('st.dpneu',vorNeu);
act('st.dpweg',b=>{const x=it(b.dataset.id);if(x)P.patch(x.id,{dp:dpl(x).filter(i=>i!==b.dataset.w).join(' ')},'Link removed')});

/* Chain steps one after another: Set the order, then each waits for the one before it */
function verketten(x){
 const et=kids(x.id).some(k=>kids(k.id).length&&offenE(k)),nachE=l=>l.slice().sort((a,b)=>(planTag(a)||'9999').localeCompare(planTag(b)||'9999')||a.ord-b.ord),
 quelle=w=>w==='e'?nachE(kids(x.id).filter(offenE)):nachE(P.leaves(x).filter(k=>k.p&&offenE(k)&&k.st!=='fertig'));let was='s',l=quelle('s'),an=new Set(l.map(k=>k.id));
 const html=()=>h`<p class="mb">Each one waits for the one before it. Put them in the right order and take out whatever is independent.</p>${et?P.seg('st.vkw',{s:'All steps',e:'Stages'},was,'What to chain'):''}
 <div class="st-vl2">${l.map((k,i)=>h`<div class="st-vkz${an.has(k.id)?'':' weg'}" style="${P.col(k)}"><label class="ck"><input type="checkbox" value="${k.id}" data-chg="st.vkc" data-k="vk${k.id}"${an.has(k.id)?h` checked`:''} aria-label="Chain ${k.t}"></label><span class="st-ot">${k.t}<small>${[k.p!==x.id&&it(k.p)?.t,planTag(k)&&fD(planTag(k))].filter(Boolean).join(', ')}</small></span><button type="button" class="b klein" data-act="st.vkm" data-id="${k.id}" data-w="-1"${i?'':h` disabled`} aria-label="Move ${k.t} up">Up</button><button type="button" class="b klein" data-act="st.vkm" data-id="${k.id}" data-w="1"${i<l.length-1?'':h` disabled`} aria-label="Move ${k.t} down">Down</button></div>`)}</div>
 <div class="row mt"><button type="button" class="b pri" data-act="st.vkok"${an.size>1?'':h` disabled`}>${an.size>1?`Chain ${an.size}`:'Chain'}</button><button type="button" class="b" data-act="blatt.zu">Cancel</button></div>`;
 const b=sheet({title:`Chain “${x.t}”`,cls:'st-lw',html:html()}),neu=()=>b.set(html());
 b.el.vk={was(w){was=w;l=quelle(w);an=new Set(l.map(k=>k.id));neu()},c(i,w){w?an.add(i):an.delete(i);neu()},m(id,n){const i=l.findIndex(k=>k.id===id);if(i<0||i+n<0||i+n>=l.length)return;const[z]=l.splice(i,1);l.splice(i+n,0,z);neu();if(fokWeg())$(fokEsc('st.vkm',id),b.el)?.focus()},ok(){
  const k=l.filter(z=>an.has(z.id)&&it(z.id)),drin=new Set(k.map(z=>z.id)),ops=k.map((z,i)=>{const y=it(z.id);return[y.id,{...y,dp:[...dpl(y).filter(d=>!drin.has(d)),...(i?[k[i-1].id]:[])].join(' ')}]}).filter(([i,y])=>y.dp!==(it(i).dp||''));
  /* Old links to the outside must not form a circle with the new chain */
  const probe=new Map(ops.map(([i,y])=>[i,y])),dp=i=>dpl(probe.get(i)||it(i)||{});for(const[i]of ops){const ge=new Set(),q=dp(i).slice();while(q.length){const j=q.pop();if(j===i){toast('That would create a circle with a link that already exists. Remove it first under Sequence.');return}if(ge.has(j))continue;ge.add(j);const y=it(j);if(y)for(const z of[y,...anc(y),...desc(y)])if(z.id!==i||j===i)q.push(...dp(z.id))}}
  b.close();if(ops.length)save(ops,`${k.length} ${was==='e'?'stages':'steps'} chained`);else toast('This chain already exists')}}}
act('st.vkw',b=>b.closest('dialog').vk.was(b.dataset.w));chg('st.vkc',e=>e.closest('dialog').vk.c(e.value,e.checked));act('st.vkm',b=>b.closest('dialog').vk.m(b.dataset.id,+b.dataset.w));act('st.vkok',b=>b.closest('dialog').vk.ok());
P.aktion({fn:'abhaengig',id:'st-vk',name:'Chain steps one after another',test:x=>offenE(x)&&P.leaves(x).filter(k=>k.p&&k.st!=='fertig').length>1,run:verketten});
const kettNeu=async()=>{const r=await P.pick({title:'Steps of which goal or stage?',filter:x=>offenE(x)&&P.leaves(x).filter(k=>k.p&&k.st!=='fertig').length>1});const x=r&&it(r[0]);if(x)verketten(x)};act('st.vkneu',kettNeu);
P.slot('dialog','abhaengig',x=>{const n=nachM().get(x.id)||[],w=wartet().get(x.id)||[];return n.length||w.length?h`<div class="st-di">${w.length?h`<p><b>Still open before this</b> ${w.map((p,i)=>h`${i?', ':''}${p.t}${p.e?` (${fD(p.e)})`:''}`)}</p>`:''}${n.length?h`<p><b>Comes after this</b> ${n.map((p,i)=>h`${i?', ':''}${p.t}`)}</p>`:''}</div>`:''});

/* ---------- View: steps in levels ---------- */
/* Nodes are entries with a link, grouped by connected chains. Each one stands to the right of everything it waits for.
   A stage is done when its steps are, so it stands behind them. What it waits for, its steps wait for too. */
const graph=z=>memo('st-gr'+z,()=>{
 const kn=new Map(),kt=[],tl=[],wege=[],in2=x=>!z||root(x).id===z,nimm=x=>{if(!kn.has(x.id))kn.set(x.id,{x,vor:[],nach:[],teil:[],oben:[]});return kn.get(x.id)};
 for(const x of P.items()){if(!dpl(x).length||!offenE(x))continue;for(const i of dpl(x)){const p=it(i);if(!p||p===x||parked(p)||done(p)||!in2(x)&&!in2(p))continue;const a=nimm(p),b=nimm(x);a.nach.push(b);b.vor.push(a);kt.push([a,b])}}
 const l=[...kn.values()],gr=new Map(l.map(k=>[k,k])),kopf=k=>{while(gr.get(k)!==k){gr.set(k,gr.get(gr.get(k)));k=gr.get(k)}return k},eins=(a,b)=>gr.set(kopf(a),kopf(b));
 for(const[a,b]of kt)eins(a,b);for(const k of l)for(const a of anc(k.x)){const o=kn.get(a.id);if(o){k.oben.push(o);o.teil.push(k);eins(k,o)}}
 for(const o of l)for(const k of o.teil)if(!k.nach.some(n=>o.teil.includes(n)))tl.push([k,o]);
 const zuge=[...tl.map(([a,b])=>[a,b,true]),...kt.map(([a,b])=>[a,b,false])],nz=netz(l.map(k=>({id:k.x.id,dp:[...k.vor,...k.teil,...k.oben.flatMap(o=>o.vor)].map(v=>v.x.id)})));for(const i of nz.o)l[i].st=nz.vor[i].length?Math.max(...nz.vor[i].map(j=>l[j].st))+1:0;
 const je=new Map(),tag=k=>k.x.e||'9';for(const k of l){k.auf=[];k.ab=[];k.spur={};const t=kopf(k);(je.get(t)||je.set(t,[]).get(t)).push(k)}
 const teile=[...je.values()].map(l=>{const st=[],zahl=new Map();l.sort((a,b)=>tag(a).localeCompare(tag(b)));for(const k of l){(st[k.st]=st[k.st]||[]).push(k);const r=root(k.x);zahl.set(r,(zahl.get(r)||0)+1)}
  /* Long connections get their own track in every level in between, so that they do not disappear behind other cards */
  for(const[a,b,t]of zuge)if(kopf(a)===kopf(l[0])){const w=[a];let v=a;for(let s=a.st+1;s<b.st;s++){const sp=(t?'t':'v')+s;let d=a.spur[sp];if(!d){d=a.spur[sp]={du:a.x.id+'~'+sp,auf:[v],ab:[]};v.ab.push(d);st[s].push(d)}w.push(d);v=d}if(b.st>a.st){v.ab.push(b);b.auf.push(v)}w.push(b);wege.push([w,t])}
  /* Within a level by the average position of the neighbors, so that fewer lines cross */
  const reih=s=>s.forEach((k,n)=>k.pos=n),ord=(s,nb)=>{const m=new Map(s.map(k=>{const v=nb(k);return[k,v.length?sum(v,q=>q.pos)/v.length:k.pos]}));s.sort((a,b)=>m.get(a)-m.get(b));reih(s)};st.forEach(reih);
  for(let r=0;r<2;r++){for(let i=1;i<st.length;i++)ord(st[i],k=>k.auf);if(!r)for(let i=st.length-2;i>=0;i--)ord(st[i],k=>k.ab)}
  return{st,ziele:[...zahl].sort((a,b)=>b[1]-a[1]).map(([r])=>r),ab:tag(l[0])}}).sort((a,b)=>a.ab.localeCompare(b.ab));
 return{teile,wege,tl:tl.length,n:l.length,tiefe:Math.max(0,...teile.map(t=>t.st.length)),von:kn}});
const knoten=(k,ziel)=>{const x=k.x,auf=kids(x.id).length,w=wartet().has(x.id),frei=!w&&!auf,eng=on('kritisch')?P.s.puffer(x):null,knapp=eng!==null&&eng<=opt('kritisch.grenze'),o=auf?P.leaves(x).filter(y=>y.st!=='fertig').length:0;
 return h`<button type="button" class="st-kn${frei?' frei':''}" style="${P.col(x)}" data-act="st.kn" data-id="${x.id}" data-kn="${x.id}"${P.rw?h` data-zieh="st-kn" data-ablage="st-kn" data-w="${x.id}"`:''}><b>${x.t}</b><small>${[root(x)!==ziel&&root(x).t,auf&&`${root(x)!==ziel?ebene(x):x.p?'Stage':'Goal'} with ${!o?'no open steps':o===1?'one open step':wort(o)+' open steps'}`,x.e&&fD(x.e)].filter(Boolean).join(', ')}</small>${frei||knapp?h`<small>${frei?h`<span class="gut">possible now</span>`:''}${frei&&knapp?', ':''}${knapp?h`<span class="late">${eng<0?'too late':'no slack'}</span>`:''}</small>`:''}</button>`};
const abZ=()=>{const i=S.stAbZ;return i&&it(i)&&!it(i).p?i:''};
chg('st.abz',e=>{S.stAbZ=e.value;keep();later()});
view({id:'ablauf',fn:'abhaengig',gr:G,name:'Sequence',html(){
 const z=abZ(),alle=graph(''),g=graph(z),kopf=h`<h2>Sequence</h2>`,knoepfe=h`<button type="button" class="b" data-act="st.vkneu"${rwAus()}>Chain steps</button><button type="button" class="b" data-act="st.dpneu"${rwAus()}>Choose predecessors</button>`;
 if(!alle.n)return h`<div class="kopf">${kopf}</div>${lage().l.length?P.empty(P.items().some(x=>dpl(x).length)?'Nothing is waiting right now: All predecessors you entered are done or parked.':'Nothing is waiting for anything yet. Set what has to be done first, and you will see here the order and what is possible right now. All forecasts then take it into account.',h`<div class="row">${knoepfe}</div>`):keinPlan()}`;
 const zl=[...new Set([...alle.von.values()].map(k=>root(k.x)))].sort((a,b)=>a.ord-b.ord),name=t=>t.ziele.length>3?`${t.ziele[0].t} and ${t.ziele.length-1} more goals`:t.ziele.map(r=>r.t).join(' and ');
 return h`<div class="kopf">${kopf}<div class="row"><label class="row st-wl"><span class="mut">Goal</span><select class="f st-sel" data-chg="st.abz" data-k="abz"><option value="">All goals</option>${zl.map(x=>h`<option value="${x.id}"${z===x.id?h` selected`:''}>${x.t}</option>`)}</select></label>${knoepfe}</div><p class="mut">${mobil()?'From top to bottom in the order in which things continue.':'What is on the left comes first.'} Tap an entry to link it.${P.rw?h`<span class="lg"> Or drag one onto another: Then that one waits for the one you dragged.</span>`:''}${g.tl&&!mobil()?' A dashed line leads from the last step of a stage to the stage itself.':''}</p></div>
 ${!g.n?h`<p class="mut">Nothing is linked in this goal.</p>`:mobil()?g.teile.map(t=>h`<section class="st-at2"><h3>${name(t)}</h3>${t.st.flat().filter(k=>k.x).map(k=>h`${k.vor.length?h`<p class="st-kv">after ${k.vor.map((v,n)=>h`${n?', ':''}“${v.x.t}”`)}</p>`:''}${knoten(k,t.ziele[0])}`)}</section>`)
 :h`<div class="scroll" data-scroll="st-nz"><div class="st-nz" style="--n:${g.tiefe}"><svg aria-hidden="true"></svg>${g.teile.map(t=>h`<section><h3>${name(t)}</h3><div class="st-ns">${t.st.map(s=>h`<div class="st-sp">${s.map(k=>k.x?knoten(k,t.ziele[0]):h`<i class="st-du" data-kn="${k.du}"></i>`)}</div>`)}</div></section>`)}</div></div>`}
 ${P.items().some(x=>offenE(x)&&dpl(x).some(i=>it(i)&&parked(it(i))))?h`<p class="mut mt">Links to parked entries are missing here.${on('konflikte')?h` <button type="button" class="lnk" data-v="konflikte">View conflicts</button>`:''}</p>`:''}`},
 after(el,neu){linien(el);if(neu)document.fonts?.ready.then(()=>linien(el))}});
/* Connecting lines between the cards, by their measured position. A path leads from the predecessor through its tracks to the successor. */
function linien(el){const w=$('.st-nz',el),s=w&&$('svg',w);if(!s)return;const r=w.getBoundingClientRect(),m=new Map($$('[data-kn]',w).map(k=>[k.dataset.kn,k.getBoundingClientRect()])),B=w.scrollWidth,H=w.scrollHeight,k=z=>m.get(z.x?z.x.id:z.du),da=new Set();s.setAttribute('viewBox',`0 0 ${Math.round(B)} ${Math.round(H)}`);s.style.width=Math.round(B)+'px';s.style.height=Math.round(H)+'px';
 const y=z=>Math.round(z.top+z.height/2-r.top),X=n=>Math.round(n-r.left);
 P.set(s,h`${graph(abZ()).wege.map(([w,teil])=>w.slice(1).map((q,i)=>{const p=w[i],a=k(p),b=k(q),key=(p.x?p.x.id:p.du)+'|'+(q.x?q.x.id:q.du)+teil;if(!a||!b||da.has(key))return'';da.add(key);
  const x1=X(a.right),y1=y(a),x2=X(b.left),y2=y(b),d=Math.max(16,Math.abs(x2-x1)/2),pfeil=q.x&&!teil;return h`<path class="${teil?'tl':'vb'}" d="M${x1} ${y1}C${x1+d} ${y1} ${x2-d} ${y2} ${x2-(pfeil?5:0)} ${y2}${q.x?'':`L${X(b.right)} ${y2}`}"/>${pfeil?h`<path class="sp" d="M${x2-8} ${y2-4}L${x2-1} ${y2}L${x2-8} ${y2+4}Z"/>`:''}`}))}`)}
P.drop('st-kn',(id,w)=>{const x=it(w),v=it(id);if(!x||!v||x===v||dpl(x).includes(id))return;const f=dpFehler({...x,dp:[...dpl(x),id].join(' ')});if(f){toast(f);return}P.patch(w,{dp:[...dpl(x),id].join(' ')},`“${x.t}” waits for “${v.t}”`)});
act('st.kn',b=>{const x=it(b.dataset.id);if(!x)return;sheet({title:x.t,cls:'st-lw',html:()=>{const y=it(x.id);if(!y)return'';const v=dpl(y).map(it).filter(Boolean),n=nachM().get(y.id)||[],ge=anc(y).flatMap(a=>dpl(a).map(i=>[a,it(i)])).filter(([,p])=>p);
 return h`<p class="mut">${[ort(y),y.e&&'due '+fD(y.e),y.h&&std(y.h)].filter(Boolean).join(', ')}</p><h3 class="st-h">Has to be done first</h3>${v.length?v.map(p=>h`<div class="r" style="${P.col(p)}"><span class="pt"></span><span class="rt"><button type="button" class="ti" data-ed="${p.id}">${P.brk(p.t)}</button></span>${done(p)?mark('fertig','gut'):p.e?h`<span class="due">${fD(p.e)}</span>`:''}<button type="button" class="b klein" data-act="st.dpweg" data-id="${y.id}" data-w="${p.id}"${rwAus()}>Remove link</button></div>`):h`<p class="mut">Nothing, it can start at any time.</p>`}
 ${ge.map(([a,p])=>h`<p class="mut st-lw">Through “${a.t}” it also waits for “${p.t}”.</p>`)}<h3 class="st-h">Comes after this</h3>${n.length?n.map(p=>h`<div class="r" style="${P.col(p)}"><span class="pt"></span><span class="rt"><button type="button" class="ti" data-ed="${p.id}">${P.brk(p.t)}</button></span>${p.e?h`<span class="due">${fD(p.e)}</span>`:''}<button type="button" class="b klein" data-act="st.dpweg" data-id="${p.id}" data-w="${y.id}"${rwAus()}>Remove link</button></div>`):h`<p class="mut">Nothing is waiting for it.</p>`}
 <div class="row mt"><button type="button" class="b" data-act="st.dp" data-id="${y.id}"${rwAus()}>Choose predecessors</button><button type="button" class="b" data-ed="${y.id}">Edit</button></div>`}})});

/* ==================== Costs ==================== */
/* Every entry with its own amount counts once. Day: paid on the day of completion, open on the deadline, if need be that of the stage or goal. */
const posten=()=>memo('st-po',()=>{const T=today();return P.items().filter(x=>x.c>0&&!parked(x)).map(x=>{const f=done(x),e=planTag(x),d=f?x.d||e:e&&e<T?T:e;return{x,c:x.c,f,e,d,ueber:!f&&!!e&&e<T,b:P.area(x)}}).sort((a,b)=>(a.d||'9999').localeCompare(b.d||'9999')||b.c-a.c)});
/* What is needed per month from now on so that there is enough for every expense */
function sparen(){const T=today(),da=opt('kosten.da'),l=[];let s=0;for(const p of posten())if(!p.f&&p.d){s+=p.c;const m=Math.max(1,Math.ceil((diffD(T,p.d)+1)/30.44));l.push({p,s,m,rate:Math.max(0,s-da)/m})}
 const i=l.findIndex(z=>z.p.c>=opt('kosten.gross')),bis=i>=0?l.slice(0,i+1):[];return{l,da,gross:i>=0?l[i]:null,bis:bis.length?Math.max(...bis.map(z=>z.rate)):0,alle:l.length?Math.max(...l.map(z=>z.rate)):0}}
const koS=()=>{const s=S.stKo&&typeof S.stKo==='object'?S.stKo:{};return{p:['m','q','j'].includes(s.p)?s.p:'q',a:['alle','offen','weg'].includes(s.a)?s.a:'alle',j:/^\d{4}$/.test(s.j)?s.j:''}};
/* Width of the axis: room for the longest number on it */
const achse=(l,key)=>{const m=new Map();for(const p of l)m.set(key(p.d),(m.get(key(p.d))||0)+p.c);return Math.ceil(fE(P.chart.ticks(0,Math.max(1,...m.values())).pop()).length*7.4)};
const koSetz=w=>{S.stKo={...koS(),...w};keep();later()};
act('st.kop',b=>koSetz({p:b.dataset.w}));act('st.koa',b=>koSetz({a:b.dataset.w}));act('st.koj',b=>koSetz({j:b.dataset.w}));
chg('st.koda',e=>{e.defaultValue=e.value;P.setFn({'kosten.da':num(e.value)},'Savings updated')});
view({id:'kosten',fn:'kosten',gr:G,name:'Costs',html(){
 const l=posten(),kopf=h`<h2>Costs</h2>`;
 if(!l.length)return h`<div class="kopf">${kopf}</div>${P.empty('No entry has a cost yet. Enter it under “Cost” for a goal, a stage or a step, and you will see here what is due when and how much you have to save per month.',h`<button type="button" class="b" data-v="${on('v-tabelle')?'tabelle':'ziele'}">${on('v-tabelle')?'Enter in the table':'View goals'}</button>`)}`;
 const o=koS(),weg=sum(l.filter(p=>p.f),p=>p.c),offen=sum(l.filter(p=>!p.f),p=>p.c),sp=sparen(),mit=l.filter(p=>p.d&&(o.a==='alle'||(o.a==='weg')===p.f)),ohneT=l.filter(p=>!p.d),jahre=[...new Set(l.filter(p=>p.d).map(p=>p.d.slice(0,4)))].filter(j=>P.YRS.includes(j)).sort(),J=jahre.includes(o.j)?o.j:jahre.find(j=>j>=today().slice(0,4)&&l.some(p=>!p.f&&p.d.startsWith(j)))||jahre[jahre.length-1]||'';
 const q=d=>d.slice(0,4)+'-'+Math.ceil(+d.slice(5,7)/3),von=jahre[0],bisJ=jahre[jahre.length-1],faecher=o.p==='m'?Array.from({length:12},(_,i)=>[J+'-'+p2(i+1),MON[i].slice(0,3)]):o.p==='q'?jahre.length?Array.from({length:(bisJ-von+1)*4},(_,i)=>{const j=+von+Math.floor(i/4);return[j+'-'+(i%4+1),`Q${i%4+1} ${j}`]}):[]:jahre.length?Array.from({length:bisJ-von+1},(_,i)=>[String(+von+i),String(+von+i)]):[],key=o.p==='m'?d=>d.slice(0,7):o.p==='q'?q:d=>d.slice(0,4),fx=new Map(faecher.map(([k],i)=>[k,i])),reihe={};
 for(const p of mit){const i=fx.get(key(p.d));if(i!==undefined)(reihe[p.b]=reihe[p.b]||faecher.map(()=>0))[i]+=p.c}
 const ber=Object.keys(AREA).filter(b=>reihe[b]),jeB=Object.keys(AREA).map(b=>({b,g:sum(l.filter(p=>p.b===b),p=>p.c),w:sum(l.filter(p=>p.b===b&&p.f),p=>p.c)})).filter(z=>z.g).sort((a,b)=>b.g-a.g),naechst=sp.l.slice(0,S.stKoM?200:10);
 return h`<div class="kopf">${kopf}<div class="row">${P.seg('st.kop',{m:'Month',q:'Quarter',j:'Year'},o.p,'Period')}</div></div>
 <div class="kzn st-kzn">${P.stat({name:'Open',wert:fE(offen),zusatz:pl(l.filter(p=>!p.f).length,'item','items')})}${P.stat({name:'Spent',wert:fE(weg),zusatz:'completed entries'})}${P.stat({name:'Total',wert:fE(weg+offen)})}${P.stat({name:'Save per month',wert:fE(Math.ceil(sp.gross?sp.bis:sp.alle)),zusatz:sp.gross?`until ${fD(sp.gross.p.d)}`:sp.l.length?'for all open expenses':'nothing open',tip:'Set aside this much every month from now on, and there will be enough for every expense by then'})}</div>
 ${sp.l.length?h`<section class="tafel mb"><h3>${sp.gross?'Until the next big expense':'What you have to save'}</h3><p class="st-lw">${sp.gross?h`<button type="button" class="lnk" data-ed="${sp.gross.p.x.id}">${sp.gross.p.x.t}</button> costs ${fE(sp.gross.p.c)} and is due on ${fD(sp.gross.p.d)}${sp.gross.s>sp.gross.p.c?h`, with ${fE(sp.gross.s-sp.gross.p.c)} of other expenses before that`:''}. With <b>${fE(Math.ceil(sp.bis))} per month</b>, every expense up to then is covered.`:`No open expense reaches ${fE(opt('kosten.gross'))}.`} ${sp.gross&&sp.alle<=sp.bis+.5?'This is enough for all later ones too.':h`All open expenses until ${fD(sp.l[sp.l.length-1].p.d)} take <b>${fE(Math.ceil(sp.alle))} per month</b>.`}</p>
 <label class="row mt"><span>Already saved</span> <span class="st-nw">€ <input class="f st-eu" id="st-koda" type="number" min="0" step="10" inputmode="decimal" value="${sp.da||''}" placeholder="0" data-chg="st.koda" data-k="koda"${rwAus()}></span></label></section>`:''}
 <div class="row zw"><h3>Per ${{m:'month',q:'quarter',j:'year'}[o.p]}</h3>${P.seg('st.koa',{alle:'All',offen:'Open',weg:'Spent'},o.a,'Which costs')}</div>${o.p==='m'&&jahre.length>1?P.seg('st.koj',Object.fromEntries(jahre.map(j=>[j,j])),J,'Year'):''}
 ${ber.length?h`<div style="--dy:${achse(mit,key)}px">${P.chart.cols({id:'st-ko',x:faecher.map(f=>o.p==='q'?f[1].replace(/ \d\d(\d\d)$/,' $1'):f[1]),series:ber.map(b=>({name:AREA[b],color:P.chart.color(b),v:reihe[b]})),fmt:fE,label:'Costs by area',h:200,kopf:{m:'Month',q:'Quarter',j:'Year'}[o.p]})}</div>`:h`<p class="mut">${o.p==='m'?`Nothing comes up here in ${J}.`:'Nothing comes up here.'}</p>`}
 <h3 class="st-h">By area</h3>${P.chart.rank(jeB.map(z=>({name:AREA[z.b],v:z.g,color:P.chart.color(z.b),text:fE(z.g),tip:`${fE(z.w)} spent, ${fE(z.g-z.w)} open`})))}
 ${naechst.length?h`<h3 class="st-h">Next expenses</h3><div class="scroll"><table class="tb st-tb st-mt"><thead><tr><th>What</th><th>Due</th><th>Amount</th><th>Total</th><th>Needed per month</th></tr></thead><tbody>${naechst.map(z=>h`<tr${z===sp.gross?h` class="st-hv"`:''}><th><button type="button" class="ti" data-ed="${z.p.x.id}">${P.brk(z.p.x.t)}</button></th><td data-l="Due"><span class="st-nw">${z.p.ueber?h`<span class="late">overdue</span>`:fD(z.p.d)}</span></td><td data-l="Amount">${fE(z.p.c)}</td><td data-l="Total">${fE(z.s)}</td><td data-l="Per month">${fE(Math.ceil(z.rate))}</td></tr>`)}</tbody></table></div>${sp.l.length>10?h`<button type="button" class="b klein mt" data-act="st.kom">${S.stKoM?'Show less':`Show all ${sp.l.length}`}</button>`:''}`:''}
 ${ohneT.length?h`<h3 class="st-h">Without a deadline</h3><p class="mut">These amounts are missing from the chart and the monthly rate until they have a deadline.</p>${ohneT.slice(0,30).map(p=>zeile(p.x,fE(p.c)))}`:''}
 ${mehr('st-kow','How this is calculated',h`<div class="st-tx"><p>Every amount entered for a goal, a stage or a step counts, once each. So do not enter the same amount for the goal as well. Parked entries do not count.</p><p>Open amounts count on the deadline of the entry or, if it has none, on that of the stage or goal. Overdue amounts are treated as due at once. Completed entries count on the day you checked them off.</p><p>The monthly rate is the largest value of “total by then minus already saved” divided by the months until then.</p></div>`)}`}});
act('st.kom',()=>{S.stKoM=!S.stKoM;keep();later()});

/* ==================== Critical path ==================== */
/* Earliest finish: start right away, earliest deadline first. Latest finish: backwards from the deadline. The slack lies in between. */
const fenst=()=>memo('st-fe',()=>{
 const g=grund(),m=new Map();if(keineStd())return m;g.y.forEach((s,i)=>{const LF=g.q.LF[i],o=g.l[i].fest,z=s.e!==null&&s.e<0?s.e:LF,E=g.r.E[i];m.set(s.id,{s,fest:o,fr:E,LF:z,luft:o||isNaN(z)?null:Math.round(z-E),nie:E>=LANG})});return m});
/* Smallest slack per entry, for goals and stages that of their steps */
const luft=()=>memo('st-lu',()=>{const m=new Map();for(const[id,f]of fenst()){if(f.luft===null)continue;m.set(id,f.luft);for(const a of anc(f.s.x))if(!(m.get(a.id)<=f.luft))m.set(a.id,f.luft)}return m});
/* What is not done within ten years is at least that late. That is why it says “over” there. */
const nieF=()=>memo('st-ni',()=>{const m=new Set();for(const[id,f]of fenst())if(f.nie){m.add(id);for(const a of anc(f.s.x))m.add(a.id)}return m});
P.provide('puffer','kritisch',x=>luft().get(x.id)??null);
const krit=()=>memo('st-kr',()=>{const g=opt('kritisch.grenze');return[...fenst().values()].filter(f=>f.luft!==null&&f.luft<=g).sort((a,b)=>a.luft-b.luft||a.LF-b.LF)});
const luftT=(n,nie)=>n<0?`${nie?'over ':''}${dau(n)} late`:n?`${dau(n)} to spare`:'no slack';
P.column({fn:'kritisch',id:'st-puffer',name:'Slack',html:x=>{const n=luft().get(x.id);return n===undefined?h`<span class="st-nw mut">${x.fix&&!done(x)?'fixed':''}</span>`:h`<span class="st-nw${n<0?' late':''}">${n<0?luftT(n,nieF().has(x.id)):pl(n,'day','days')}</span>`},sort:x=>-(luft().get(x.id)??1e6)});
function kritTeil(){
 const l=krit(),alle=[...fenst().values()].filter(f=>f.luft!==null).sort((a,b)=>a.luft-b.luft),n=S.stKr?200:6,g=opt('kritisch.grenze'),e=alle[0];if(!e)return'';
 return h`<h3 class="st-h">Critical path</h3><p class="mut mb st-lw">${l.length?`${pl(l.length,'step has','steps have')} ${g?`at most ${pl(g,'day','days')} of`:'no'} slack. If one of them takes longer, at least one deadline will not hold.`:h`No step is critical. <button type="button" class="lnk" data-ed="${e.s.id}">${e.s.x.t}</button> has the least slack, with ${luftT(e.luft,e.nie)}.`}</p>
 ${l.slice(0,n).map(f=>h`<div class="st-ap" style="${P.col(f.s.x)}"><span class="pt"></span><span class="st-ot"><button type="button" class="ti" data-ed="${f.s.id}">${P.brk(f.s.x.t)}</button><small>${[ort(f.s.x),f.s.x.e&&'due '+fD(f.s.x.e)].filter(Boolean).join(', ')}</small></span>${mark(luftT(f.luft,f.nie),f.luft<0?'schlecht':'')}</div>`)}${l.length>6?h`<button type="button" class="b klein mt" data-act="st.kr">${S.stKr?'Show less':`Show all ${Math.min(200,l.length)}`}</button>`:''}`}
act('st.kr',()=>{S.stKr=!S.stKr;keep();later()});

/* Stripe under the bar in the timeline: from a to b, cut to the visible section */
const streif=(kl,a,b,{pos,von,bis},tip)=>{if(!a||!b)return'';if(a>b)[a,b]=[b,a];if(b<von||a>bis)return'';const l=pos(a<von?von:a),r=pos(b>bis?bis:b);return h`<i class="st-tz ${kl}" style="left:${Math.round(l*100)/100}%;width:${Math.round(Math.max(.2,r-l)*100)/100}%" data-tip="${tip}"></i>`};
const kritZ=()=>memo('st-kz',()=>{const m=new Map();for(const f of krit())for(const a of anc(f.s.x))(m.get(a.id)||m.set(a.id,[]).get(a.id)).push(f);return m});
P.slot('zeitplan','kritisch',(x,o)=>{
 if(kids(x.id).length)return(kritZ().get(x.id)||[]).slice(0,60).map(f=>f.s.e===null?'':streif('kr',f.s.x.e,f.s.x.e,o,`Critical: ${f.s.x.t}\n${luftT(f.luft,f.nie)}`));
 const f=fenst().get(x.id);if(!f||f.luft===null)return'';const a=tg(Math.max(0,f.fr)),b=tg(Math.max(0,f.LF)),k=f.luft<=opt('kritisch.grenze');
 return streif(k?'kr':'pu',a||b,b,o,`${k?'Critical':'Slack'}: ${luftT(f.luft,f.nie)}\nearliest finish ${dt(f.fr)}, latest ${dt(f.LF)}`)});

/* ==================== Latest start ==================== */
/* Calculated backwards from the deadline with your hours. For goals and stages their most urgent step counts. */
const spaetAb=()=>memo('st-sb',()=>{const g=grund(),m=new Map();if(keineStd())return m;g.y.forEach((s,i)=>{let v=g.l[i].fest?g.r.S[i]:g.q.LS[i];if(isNaN(v)||v<-1e8)return;if(s.e!==null&&s.e<0)v=Math.min(v,0);const z={s,v:Math.floor(v)};m.set(s.id,z);if(s.x.st!=='laeuft')for(const a of anc(s.x)){const o=m.get(a.id);if(!o||z.v<o.v)m.set(a.id,z)}});return m});
const abT=z=>z.s.x.st==='laeuft'?'in progress':z.v<0?`since ${fD(tg(z.v))}`:z.v===0?'today':fD(tg(z.v));
P.column({fn:'rueckwaerts',id:'st-spaet',name:'Latest start',html:x=>{const z=!done(x)&&spaetAb().get(x.id);return z?h`<span class="st-nw${z.v<=0&&z.s.x.st!=='laeuft'?' late':''}">${abT(z)}</span>`:''},sort:x=>{const z=!done(x)&&spaetAb().get(x.id);return z?dat(lage().t0+z.v):''}});
const jetztAn=()=>memo('st-ja',()=>{const n=opt('rueckwaerts.vorher');return lage().l.map(s=>spaetAb().get(s.id)).filter(z=>z&&z.s.x.st!=='laeuft'&&z.v<=n&&!z.s.dp.some(i=>i[0]==='§'?lage().gr.get(i.slice(1))?.length:lage().l.some(y=>y.id===i))).sort((a,b)=>a.v-b.v)});
/* Plan for today if there is a day view, otherwise set to “In progress” */
const losP=()=>on('heute')&&Object.hasOwn(P.FELD,'pd')?['Plan for today','Planned for today',{pd:today()}]:['Start','Status: In progress',{st:'laeuft'}];
act('st.los',b=>{const[,m,p]=losP();P.patch(b.dataset.id,p,m)});
const binnen=n=>n>1?`within the next ${n} days`:n?'by tomorrow':'today';
function rueckTeil(){
 const l=jetztAn(),n=opt('rueckwaerts.vorher'),[wort]=losP(),noch=lage().l.map(s=>spaetAb().get(s.id)).filter(z=>z&&z.v>n&&z.s.x.st!=='laeuft').sort((a,b)=>a.v-b.v)[0];if(!l.length&&!noch)return'';
 return h`<h3 class="st-h">Start now</h3><p class="mut mb st-lw">${l.length?`${pl(l.length,'step has to','steps have to')} start ${binnen(n)} so that everything is done on time.`:`Nothing new has to start ${binnen(n)}.`}${noch?h` ${l.length?'After that':'Next up'}: <button type="button" class="lnk" data-ed="${noch.s.id}">${noch.s.x.t}</button> by ${fD(tg(noch.v))}.`:''}</p>
 ${l.slice(0,12).map(z=>h`<div class="st-ap" style="${P.col(z.s.x)}"><span class="pt"></span><span class="st-ot"><button type="button" class="ti" data-ed="${z.s.id}">${P.brk(z.s.x.t)}</button><small>${[ort(z.s.x),std(z.s.h)+(z.s.ohne?' assumed':'')].filter(Boolean).join(', ')}</small></span><span class="due${z.v<0?' late':''}">${z.v<0?`needed since ${fD(tg(z.v))}`:z.v===0?'today':`by ${fD(tg(z.v))}`}</span>${z.s.x.pd===today()?mark('planned for today','gut'):h`<button type="button" class="b klein" data-act="st.los" data-id="${z.s.id}"${rwAus()}>${wort}</button>`}</div>`)}${l.length>12?h`<p class="mut mt">The 12 most urgent of ${l.length}.</p>`:''}`}
P.hint({fn:'rueckwaerts',id:'rueckwaerts',run:()=>jetztAn().filter(z=>!(z.s.x.pd&&z.s.x.pd<=tg(Math.max(0,z.v)))).slice(0,6).map(z=>{const[,m,p]=losP();return{id:'st-los-'+z.s.id,art:'Start now',titel:z.s.x.t,text:`${z.v<0?`Should have started on ${fD(tg(z.v))}`:z.v===0?'Has to start today':`Has to start by ${fD(tg(z.v))}`} to ${z.s.e===null?'reach the goal in time':'meet the deadline'}.`,gewinn:z.v<0?72:58,label:m,ops:()=>{const x=it(z.s.id);return x?[[x.id,{...x,...p}]]:[]}}})});
P.slot('ziel','rueckwaerts',x=>{const z=!done(x)&&!parked(x)&&spaetAb().get(x.id);return z?h`<p class="st-zi">Latest start: ${z.v<0?h`<b class="late">needed since ${fD(tg(z.v))}</b>`:z.v===0?h`<b class="late">today</b>`:fD(tg(z.v))}, with <button type="button" class="lnk" data-ed="${z.s.id}">${z.s.x.t}</button></p>`:''});

/* ==================== Milestones ==================== */
/* Open steps and hours per goal and stage */
const offenH=()=>memo('st-oh',()=>{const m=new Map();for(const y of lage().l)for(const a of anc(y.x)){const o=m.get(a.id)||m.set(a.id,{n:0,h:0,ohne:0}).get(a.id);o.n++;o.h+=y.h;o.ohne+=+y.ohne}return m});
const meilen=()=>memo('st-me',()=>P.items().filter(x=>x.e&&(!x.p||kids(x.id).length)&&offenE(x)).sort((a,b)=>a.e.localeCompare(b.e)||anc(b).length-anc(a).length||a.ord-b.ord));
const inT=n=>n===0?'today':n===1?'tomorrow':n<0?`${pl(-n,'day','days')} ago`:`in ${pl(n,'day','days')}`;
const mZeile=x=>{const n=diffD(today(),x.e),o=offenH().get(x.id),z=n<0?null:bisDahin(n),r=z&&reicht(z);return h`<div class="st-cd${n<0?' weg':''}" style="${P.col(x)}"><span class="st-ct"><b>${fN(Math.abs(n))}</b><small>${Math.abs(n)===1?'day':'days'}${n<0?' over':''}</small></span><span class="st-ot"><button type="button" class="ti" data-ed="${x.id}">${P.brk(x.t)}</button><small>${[x.p?ort(x):'Goal',fD(x.e)].join(', ')}</small></span><span class="st-cn">${o?h`${std(o.h)} open<small>${pl(o.n,'step','steps')}${o.ohne?`, ${o.ohne} without an estimate`:''}</small>`:h`<small>no open step</small>`}</span><span class="st-cw">${z?h`<button type="button" class="lnk" data-act="st.bis" data-d="${n}">Until then ${std(z.bed)} of ${std(z.hat)}</button>${mark(...r)}`:mark('overdue','schlecht')}</span></div>`};
view({id:'countdown',fn:'countdown',gr:G,name:'Milestones',filter:true,html(){
 const alle=meilen(),l=alle.filter(x=>P.passt(x)),T=today(),kopf=h`<div class="kopf"><h2>Milestones</h2><p class="mut">Goals and stages by deadline. “Until then” compares the hours for everything due by that day with the hours you have.</p></div>`;
 if(!alle.length)return h`${kopf}${P.items().length?P.empty('No open goal and no open stage has a deadline. Enter one, and you will see here how much time is left until then.',h`<button type="button" class="b" data-v="ziele">View goals</button>`):keinPlan()}`;
 if(!l.length)return h`${kopf}${P.empty('No milestone matches the search and filters.')}`;
 const gr=new Map(),dazu=(k,x)=>(gr.get(k)||gr.set(k,[]).get(k)).push(x);for(const x of l){const n=diffD(T,x.e);dazu(n<0?'Overdue':n<=30?'Next 30 days':n<=90?'Until '+fD(addD(T,90)):x.e.slice(0,4)===T.slice(0,4)?'Later in '+T.slice(0,4):x.e.slice(0,4),x)}
 return h`${kopf}${satz()}${[...gr].map(([k,z])=>h`<h3 class="st-h">${k}</h3>${z.map(mZeile)}`)}`}});
P.slot('uebersicht','countdown',()=>{const l=meilen().filter(x=>x.e>=today()).slice(0,4);return l.length?h`<section class="tafel"><h3>Milestones</h3>${l.map(x=>{const n=diffD(today(),x.e),r=reicht(bisDahin(n));return h`<div class="r" style="${P.col(x)}"><span class="pt"></span><span class="rt"><button type="button" class="ti" data-ed="${x.id}">${P.brk(x.t)}</button><small>${inT(n)}, ${fD(x.e)}</small></span>${mark(...r)}</div>`})}<button type="button" class="b klein mt" data-v="countdown">View all</button></section>`:''});

/* ==================== Freeze a snapshot ==================== */
/* Recorded for each entry are ID, start and end, plus the day up to which it really counted then (done or already overdue), and whether it was done.
   So every new snapshot begins without a difference. It is read strictly, because the text can also come from a backup. */
const staende=()=>memo('st-ba',()=>recs('b/').map(r=>{let v=[];try{const j=typeof r.v==='string'&&r.v.length<3e6?JSON.parse(r.v):[];if(Array.isArray(j))v=j.slice(0,20000).filter(z=>Array.isArray(z)&&typeof z[0]==='string'&&z[0]).map(z=>[z[0].slice(0,80),okD(String(z[1]||'')),okD(String(z[2]||'')),okD(String(z[3]||'')),z[4]===1])}catch(_){}
 return{id:r.id,t:String(r.t||'Plan snapshot').slice(0,80),d:okD(String(r.d||'')),m:new Map(v.map(z=>[z[0],z]))}}).filter(b=>b.d&&b.m.size).sort((a,b)=>b.d.localeCompare(a.d)||b.id.localeCompare(a.id)));
const standA=()=>{const l=staende();return l.find(b=>b.id===S.stBa)||l[0]||null};
const standJetzt=()=>JSON.stringify(P.items().map(x=>{if(!x.s&&!x.e)return[x.id];const w=istE(x),f=x.st==='fertig'?1:0;return f||w!==x.e?[x.id,x.s,x.e,w===x.e?'':w,f]:[x.id,x.s,x.e]}));
async function friere(){
 if(!P.items().length){toast('There is nothing to freeze yet');return}
 const w=await form({title:'Freeze a snapshot',text:'Records the start and deadline of all entries as they are now. Later you will see what has moved. Nothing changes in the plan.',fields:[{id:'t',name:'Name',type:'text',max:60,pflicht:true}],values:{t:'Snapshot of '+fD(today())},ok:'Freeze'});
 if(!w)return;const id=P.uid('b');S.stBa=id;keep();put('b/'+id,{t:w.t.trim(),d:today(),v:standJetzt()},'Snapshot frozen')}
act('st.frier',friere);chg('st.ba',e=>{S.stBa=e.value;keep();later()});
act('st.baum',async b=>{const k='b/'+b.dataset.id,r=rec(k);if(!r)return;const w=await form({title:'Rename snapshot',fields:[{id:'t',name:'Name',type:'text',max:60,pflicht:true}],values:{t:r.t}});if(w)put(k,{t:w.t.trim()},'Snapshot renamed')});
act('st.baweg',b=>{const k='b/'+b.dataset.id;if(rec(k))save([[k,null]],'Snapshot deleted')});
/* What it is compared with: completed entries with the day of completion, overdue ones with today, everything else with the current deadline */
const istE=x=>{const T=today();return x.st==='fertig'&&x.d?x.d:!done(x)&&!parked(x)&&x.e&&x.e<T?T:x.e};
const drift=b=>memo('st-dr'+b.id,()=>{
 const l=[],neu=[],ohne=[],alt=z=>z?.[3]||z?.[2]||'',je=new Map(),J=g=>je.get(g)||je.set(g,{n:0,s:0,sp:0,fr:0,neu:0,er:0}).get(g);let er=0;
 for(const x of P.items()){if(parked(x))continue;const z=b.m.get(x.id),blatt=P.isLeaf(x),j=J(root(x).id),e=istE(x);
  if(!z){neu.push(x);if(blatt)j.neu++;continue}
  if(blatt&&x.st==='fertig'&&x.d&&x.d>=b.d&&!z[4]){er++;j.er++}
  if(z[2]&&!e){ohne.push({x,a:z[2]});continue}if(!z[2]||!e)continue;
  const a=alt(z),n=diffD(a,e);if(blatt){j.n++;j.s+=n;if(n>0)j.sp++;if(n<0)j.fr++}
  if(n&&(blatt||x.e!==z[2]))l.push({x,a,da:z[4]?'done':z[3]?'already overdue':'',e,n,blatt})}
 const weg=[...b.m.keys()].filter(i=>!it(i)).length,bl=l.filter(z=>z.blatt),ges=sum([...je.values()],j=>j.n);
 /* End per goal: its own deadline, otherwise the last one of its steps */
 const ziele=kids('').filter(g=>g.st!=='geparkt').map(g=>{const z=b.m.get(g.id),t=P.leaves(g).filter(k=>k.p),a=alt(z)||t.map(k=>alt(b.m.get(k.id))).sort().pop()||'',jetzt=(z?.[2]?istE(g):'')||(z?.[2]?g.e:t.map(istE).sort().pop())||'';return{g,jung:!z,alt:a,jetzt,dif:a&&jetzt?diffD(a,jetzt):null,...J(g.id)}});
 return{l:l.sort((p,q)=>Math.abs(q.n)-Math.abs(p.n)||(p.x.e||'').localeCompare(q.x.e||'')),neu,ohne,weg,er,ziele,spaeter:bl.filter(z=>z.n>0).length,frueher:bl.filter(z=>z.n<0).length,ges,mittel:ges?sum(bl,z=>z.n)/ges:0}});
const driftT=n=>n===0?'unchanged':`${dau(n)} ${n>0?'later':'earlier'}`;
view({id:'planstand',fn:'basis',gr:G,name:'Plan snapshot',html(){
 const l=staende(),b=standA(),neu=h`<button type="button" class="b${b?'':' pri'}" data-act="st.frier"${rwAus()}>Freeze a snapshot</button>`,kopf=h`<h2>Plan snapshot</h2>`;
 if(!P.items().length)return h`<div class="kopf">${kopf}</div>${keinPlan()}`;
 if(!b)return h`<div class="kopf">${kopf}</div>${P.empty('Freeze what your plan looks like today. Later you will see here and in the timeline which deadlines have moved since then and by how much.',neu)}`;
 const d=drift(b),sk=clamp(Math.ceil(Math.max(4,...d.ziele.filter(z=>z.dif!==null).map(z=>Math.abs(z.dif)/7*1.1))),4,52),zl=d.ziele.filter(z=>!z.jung).sort((p,q)=>Math.abs(q.dif||0)-Math.abs(p.dif||0)||Math.abs(q.n?q.s/q.n:0)-Math.abs(p.n?p.s/p.n:0)),N=S.stBaM?500:15;
 return h`<div class="kopf">${kopf}<div class="row"><label class="row st-wl"><span class="mut">Compare with</span><select class="f st-sel" data-chg="st.ba" data-k="ba">${l.map(z=>h`<option value="${z.id}"${z===b?h` selected`:''}>${z.t}${z.t.includes(fD(z.d))?'':` (${fD(z.d)})`}</option>`)}</select></label>${neu}</div></div>
 <div class="kzn st-kzn">${P.stat({name:'Now later',wert:fN(d.spaeter),zusatz:'of '+pl(d.ges,'step','steps')})}${P.stat({name:'Now earlier',wert:fN(d.frueher)})}${P.stat({name:'On average',wert:driftT(Math.round(d.mittel)),tip:'Average of all steps that had a deadline then and have one now. Overdue steps count up to today, completed ones up to the day of completion.'})}${P.stat({name:'Done since then',wert:fN(d.er)})}${P.stat({name:'Added since then',wert:fN(d.neu.length),zusatz:d.weg?`${fN(d.weg)} deleted`:''})}</div>
 <p class="mut">Frozen on ${fD(b.d)}${b.d<today()?`, ${pl(diffD(b.d,today()),'day','days')} ago`:''}. Completed entries count with the day they were done, overdue ones up to today.</p>
 <div class="st-pg st-bp mt"><div class="st-zk"><h3>End per goal</h3><span class="st-ax" aria-hidden="true"><span>${sk} weeks earlier</span><span>same as then</span><span>${sk} weeks later</span></span></div>${zl.map(z=>h`<div class="st-zl${z.dif?'':' st-gl'}" style="${P.col(z.g)}"><span class="st-zn"><span class="pt"></span><button type="button" class="ti" data-ed="${z.g.id}">${P.brk(z.g.t)}</button></span><span class="st-zb" aria-hidden="true">${balken(z.dif?{dif:z.dif,spaet:z.dif>0}:null,null,sk)}</span><span class="st-zt"><b class="${z.dif>0?'late':z.dif<0?'gut':''}">${z.dif===null?'no deadline':driftT(z.dif)}</b><small>${[z.alt&&z.jetzt&&z.dif?`then ${fD(z.alt)}, now ${fD(z.jetzt)}`:z.jetzt&&fD(z.jetzt),z.sp&&pl(z.sp,'step later','steps later'),z.fr&&pl(z.fr,'step earlier','steps earlier'),z.neu>0&&`${z.neu} new`,z.er&&`${z.er} done`].filter(Boolean).join(', ')}</small></span></div>`)}</div>
 ${d.l.length?h`<h3 class="st-h">Moved entries</h3><div class="scroll"><table class="tb st-tb st-mt"><thead><tr><th>What</th><th>Then</th><th>Now</th><th>Difference</th></tr></thead><tbody>${d.l.slice(0,N).map(z=>h`<tr><th><button type="button" class="ti" data-ed="${z.x.id}">${P.brk(z.x.t)}</button><small>${ort(z.x)}</small></th><td data-l="Then">${fD(z.a)}${z.da?h`<small>${z.da}</small>`:''}</td><td data-l="Now">${fD(z.e)}${z.x.st==='fertig'?h`<small>done</small>`:late(z.x)?h`<small>overdue</small>`:''}</td><td data-l="Difference"><span class="${z.n>0?'late':'gut'}">${driftT(z.n)}</span></td></tr>`)}</tbody></table></div>${d.l.length>15?h`<button type="button" class="b klein mt" data-act="st.bam">${S.stBaM?'Show less':`Show all ${Math.min(500,d.l.length)}`}</button>`:''}`:h`<p class="mt">No deadline has moved since then.</p>`}
 ${d.ohne.length?h`<p class="mut mt st-lw">Lost their deadline since then: ${d.ohne.slice(0,6).map(z=>z.x.t).join(', ')}${d.ohne.length>6?` and ${d.ohne.length-6} more`:''}.</p>`:''}${d.neu.length?h`<p class="mut mt st-lw">New since then: ${d.neu.slice(0,6).map(x=>x.t).join(', ')}${d.neu.length>6?` and ${d.neu.length-6} more`:''}.</p>`:''}
 <div class="row mt"><button type="button" class="b klein" data-act="st.baum" data-id="${b.id}"${rwAus()}>Rename</button><button type="button" class="b klein bad" data-act="st.baweg" data-id="${b.id}"${rwAus()}>Delete this snapshot</button></div>`}});
act('st.bam',()=>{S.stBaM=!S.stBaM;keep();later()});
P.slot('zeitplan','basis',(x,o)=>{const b=standA(),z=b?.m.get(x.id);if(!z||!z[2]||!x.e||z[2]===x.e&&(!z[1]||z[1]===x.s))return'';const n=diffD(z[2],x.e);return streif('al',z[1]&&z[1]<=z[2]?z[1]:z[2],z[2],o,`${b.t}: ${z[1]?fD(z[1])+' to ':''}${fD(z[2])}\nnow ${x.s?fD(x.s)+' to ':''}${fD(x.e)}${n?`, ${driftT(n)}`:''}`)});

/* What the strokes in the timeline mean is explained below it, not only in the tip on hover */
P.hook('draw','',()=>{if(S.v!=='zeitplan'||!$('#view .tl')||$('#view .st-tl'))return;const b=on('basis')&&standA(),k=on('kritisch');if(!b&&!k)return;const e=document.createElement('ul');e.className='leg st-tl';
 P.set(e,h`${k?h`<li class="kr">critical: ${opt('kritisch.grenze')?`at most ${pl(opt('kritisch.grenze'),'day','days')} of slack`:'no slack'}</li><li class="pu">Slack: how long it may drag on</li>`:''}${b?h`<li class="al">${b.t}</li>`:''}`);$('#view').append(e)});

/* ==================== Better estimates ==================== */
/* Completed steps of the last six months with an estimate and tracked time. The factor is the middle value (median), so single outliers hardly count.
   After a correction only steps completed after it count for the area. Does not calculate with lage(), because that needs the factor itself. */
const mitte=l=>{const s=l.slice().sort((a,b)=>a-b),n=s.length;return n?n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2:0};
const GROE=[['Small, up to 2 hours',n=>n<=2],['Medium, up to 8 hours',n=>n>2&&n<=8],['Large, over 8 hours',n=>n>8]];
const kalib=()=>memo('st-kal',()=>{
 const T=today(),ab=P.addM(T,-6),o=rec('o/st')||{},l=[];let ohneZeit=0;
 for(const x of P.steps()){if(x.st!=='fertig'||!(x.h>0)||!x.d||x.d<ab)continue;const m=(+P.s.minuten(x.id,'2000-01-01',T)||0)/60;if(!(m>0)){ohneZeit++;continue}const b=P.area(x),k=okD(String(o['k_'+b]||''));l.push({x,b,h:x.h,m,q:clamp(m/x.h,.1,10),neu:!k||x.d>k})}
 const min=opt('kalibrierung.ab'),alle=l.filter(z=>z.neu),ges=alle.length>=min?mitte(alle.map(z=>z.q)):0,je={};
 for(const b of Object.keys(AREA)){const e=alle.filter(z=>z.b===b),kor=okD(String(o['k_'+b]||'')),f=e.length>=min?mitte(e.map(z=>z.q)):!kor&&ges?ges:1;je[b]={n:e.length,q:e.length?mitte(e.map(z=>z.q)):0,kor,f:Math.abs(f-1)<.05?1:clamp(Math.round(f*100)/100,.25,4),eigen:e.length>=min}}
 return{l:l.sort((a,b)=>b.x.d.localeCompare(a.x.d)),alle,ges,je,min,ohneZeit}});
P.provide('faktor','kalibrierung',b=>Object.hasOwn(AREA,b)?kalib().je[b].f:1);
const fakT=q=>q===0?'':Math.abs(q-1)<.05?'as estimated':q>=2||q<=.5?`${fN(q,1)} times as long`:`${Math.round(Math.abs(q-1)*100)}% ${q>1?'longer':'shorter'}`;
/* The same as an addition to “You take” */
const fakN=q=>Math.abs(q-1)<.05?'median':q>=2||q<=.5?'as estimated, median':'than estimated, median';
const neuH=n=>n>=2?Math.round(n*2)/2:Math.max(.25,Math.round(n*4)/4);
const kalOffen=()=>P.open().filter(x=>x.h>0&&kalib().je[P.area(x)].f!==1).map(x=>({x,f:kalib().je[P.area(x)].f})).filter(z=>neuH(z.x.h*z.f)!==z.x.h);
act('st.kal',()=>{const T=today(),l=kalOffen();vorschau({title:'Adjust estimates',text:'Every open estimate is multiplied by the value of its area. After that the forecasts do not apply it a second time but wait for new experience.',zeilen:l.map(({x,f})=>({x,t:x.t,unter:ort(x),gr:`${AREA[P.area(x)]}, ${fakT(f)}`,alt:std(x.h),neu:std(neuH(x.h*f)),aend:[[x.id,{h:neuH(x.h*f),...(x.h1?{h1:neuH(x.h1*f)}:{}),...(x.h2?{h2:neuH(x.h2*f)}:{})}],['o/st',{['k_'+P.area(x)]:T}]]})),label:n=>pl(n,'estimate','estimates')+' adjusted',leer:'No open estimate has to change.'})});
view({id:'schaetzung',fn:'kalibrierung',gr:G,name:'Estimates',html(){
 const k=kalib(),kopf=h`<h2>Better estimates</h2>`,n=k.alle.length,offen=kalOffen(),da=Object.keys(AREA).filter(b=>k.je[b].n||k.je[b].kor);
 if(!k.l.length)return h`<div class="kopf">${kopf}</div>${P.empty(`Here the planner compares how long completed steps really took. For this a step needs an estimate and tracked time. Once there are ${k.min} such steps, it takes them into account.${k.ohneZeit?` ${pl(k.ohneZeit,'completed step has','completed steps have')} an estimate but no tracked time.`:''}`,h`<div class="row">${P.VIEW.zeiten&&(!P.VIEW.zeiten.fn||on(P.VIEW.zeiten.fn))?h`<button type="button" class="b pri" data-v="zeiten">Track time</button>`:''}<button type="button" class="b" data-act="st.ohne">Enter estimates</button></div>`)}`;
 return h`<div class="kopf">${kopf}${offen.length?h`<button type="button" class="b pri" data-act="st.kal"${rwAus()}>Adjust ${pl(offen.length,'estimate','estimates')}</button>`:''}</div>
 <div class="kzn st-kzn">${P.stat({name:'You take',wert:n?fakT(mitte(k.alle.map(z=>z.q))):'unknown',zusatz:n?fakN(mitte(k.alle.map(z=>z.q))):'no data yet'})}${P.stat({name:'Based on',wert:pl(n,'step','steps'),zusatz:'from the last six months'})}${k.ohneZeit?P.stat({name:'Without tracked time',wert:fN(k.ohneZeit),zusatz:'not counted here'}):''}</div>
 <p class="mut mb">${n<k.min?`Still missing: ${pl(k.min-n,'step','steps')} with an estimate and tracked time. After that all forecasts take them into account.`:offen.length?'All forecasts already use these values. You can also adjust your open estimates permanently.':'Your open estimates match your values so far.'}</p>
 ${da.length?h`<div class="scroll"><table class="tb st-tb st-mt"><thead><tr><th>Area</th><th>Steps</th><th>Needed</th><th>Calculated with</th></tr></thead><tbody>${da.map(b=>{const j=k.je[b];return h`<tr><th>${AREA[b]}</th><td data-l="Steps">${j.n}</td><td data-l="Needed">${j.n?fakT(j.q):'unknown'}</td><td data-l="Calculated with">${j.f===1?j.kor&&!j.eigen?`adjusted on ${fD(j.kor)}`:'your estimate':h`${fakT(j.f)}${j.eigen?'':h`<small>from all areas</small>`}`}</td></tr>`})}</tbody></table></div>`:''}
 <h3 class="st-h">By size</h3>${P.chart.rank(GROE.map(([name,f])=>{const l=k.alle.filter(z=>f(z.h));return{name,v:l.length?mitte(l.map(z=>z.q)):0,text:l.length?fakT(mitte(l.map(z=>z.q))):'no data',tip:pl(l.length,'step','steps')}}))}
 <h3 class="st-h">Recently completed</h3><div class="scroll"><table class="tb st-tb st-mt"><thead><tr><th>Step</th><th>Estimated</th><th>Needed</th><th>Difference</th></tr></thead><tbody>${k.l.slice(0,30).map(z=>h`<tr><th><button type="button" class="ti" data-ed="${z.x.id}">${P.brk(z.x.t)}</button></th><td data-l="Estimated">${std(z.h)}</td><td data-l="Needed">${std(z.m)}</td><td data-l="Difference">${fakT(z.q)}${z.neu?'':h`<small>before the adjustment</small>`}</td></tr>`)}</tbody></table></div>
 ${mehr('st-kaw','How this is calculated',h`<div class="st-tx"><p>For every completed step the tracked time is divided by the estimated time. The median of all steps of an area is the factor by which your open estimates are multiplied. Single outliers hardly change it.</p><p>As long as an area has fewer than ${k.min} steps, the value from all areas together applies. Differences under 5% do not count. After an adjustment the measurement for this area starts again.</p></div>`)}`}});
P.hint({fn:'kalibrierung',id:'kalibrierung',run:()=>{const l=kalOffen();return l.length?[{id:'st-kalib',art:'Estimate',titel:`Adjust ${pl(l.length,'open estimate','open estimates')}`,text:`Completed steps took longer or shorter than estimated: ${[...new Set(l.map(z=>P.area(z.x)))].slice(0,3).map(b=>`${AREA[b]} ${fakT(kalib().je[b].f)}`).join(', ')}.`,gewinn:clamp(30+l.length,30,60),stufe:l.length,go:()=>P.go('schaetzung')}]:[]}});

/* ==================== Commands ==================== */
P.cmd({fn:'termincheck',name:'Go through steps without an estimate',run:ohneBlatt});
P.cmd({fn:'termincheck',name:'Change assumptions for forecasts',run:annahmen});
P.cmd({fn:'glaetten',name:'Level the workload',run:()=>glattZeig()});
P.cmd({fn:'abhaengig',name:'Chain steps one after another',run:kettNeu});
P.cmd({fn:'abhaengig',name:'Choose predecessors',run:vorNeu});
P.cmd({fn:'basis',name:'Freeze a snapshot',run:friere});

P.mod.strategie={auslast:AL,jeSchritt,folgeVon,kapSz,stdMax,einfach,stdOps,stdSkal,verOps,verschiebbar,opsVon,dpFehler,dpl,dau,LEER,plane,kern:{nr,dat,netz,ruest,lauf,rueck,luecke,simuliere,LANG,OHNE},lage,aufgaben,grund,check,gehtAuf,hilfe,bisDahin,rechne,saub,szNeu,tempo,last,lastJetzt,zeitraeume,imZr,woche,glaette,einplanen,stand,posten,sparen,konflikte,kreisUeber,graph,fenst,luft,spaetAb,staende,drift,kalib,meilen};
}
