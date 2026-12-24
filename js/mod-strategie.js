'use strict';
/* Planung und Prognose: Vorgänger, Termincheck, Konflikte, Auslastung, automatisches Einplanen, Prognose und „Was wäre wenn“.
   Alle Funktionen rechnen mit demselben Kern (plane, simuliere).
   Felder      dp Vorgänger (IDs), fix fester Termin, h1 und h2 Stunden im besten und im schlechtesten Fall
   Szenario    s/<id>  {t, std Stunden je Woche, auf Aufwand in %, sp Wochen später, park und da: Ziel-IDs, ver JSON {Ziel:Wochen}, rei Ziel-IDs der Reihe nach, d Tag}
   Planstand   b/<id>  {t, d Tag, v JSON [[ID,Beginn,Ende],...]}
   Sonstiges   o/st    {cap und vor: Stunden je Woche nach und vor einem übernommenen Szenario, cz und cv: Kennung dieser und der vorigen Übernahme, k_<bereich> Tag der letzten Korrektur der Schätzungen} */
{
const{h,fn,on,opt,rec,recs,view,save,put,act,chg,inp,sub,sheet,form,ask,later,toast,S,keep,it,memo,today,addD,diffD,montag,okD,fD,fDk,fN,pl,sum,clamp,p2,num,MON,AREA,$,$$}=P,G='strategie';
/* Zahl und Einheit bleiben in einer Zeile */
const fP=n=>P.fP(n).replace(' ','\u00a0'),fE=n=>P.fE(n).replace(' ','\u00a0');

/* ==================== Rechenkern ====================
   Rechnet nur mit Zahlen, kennt weder Seite noch Speicher. Tage sind fortlaufende Nummern ab dem Starttag.
   Ein Schritt im Kern: {id, h Stunden, fr frühester Tag, fd Frist (Infinity ohne), dp [Vorgänger], fest, fs fester Beginn, fe festes Ende, w Wert, rg Rang} */
const EPS=1e-7,LANG=3653,OHNE=-1e9;
/* Tag als fortlaufende Nummer und zurück, ohne Umweg über Date und damit ohne Zeitzone */
const nr=v=>{const m=+v.slice(5,7),j=+v.slice(0,4)-(m<3?1:0),e=Math.floor(j/400),i=j-e*400;return e*146097+i*365+Math.floor(i/4)-Math.floor(i/100)+Math.floor((153*(m+(m>2?-3:9))+2)/5)+ +v.slice(8,10)-719469};
const dat=z=>{z+=719468;const e=Math.floor(z/146097),t=z-e*146097,i=Math.floor((t-Math.floor(t/1460)+Math.floor(t/36524)-Math.floor(t/146096))/365),r=t-(365*i+Math.floor(i/4)-Math.floor(i/100)),k=Math.floor((5*r+2)/153),m=k<10?k+3:k-9;return(i+e*400+(m<3?1:0))+'-'+p2(m)+'-'+p2(r-Math.floor((153*k+2)/5)+1)};
/* Verbindungen als Nummern und eine Reihenfolge, in der kein Schritt vor seinem Vorgänger steht.
   Kreise aus fremden Daten werden an genau einer Verbindung aufgetrennt und gemeldet. */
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
/* Vorbereitung: Frist, Wert und Rang wandern zu den Vorgängern. Wer etwas Dringendes aufhält, ist selbst dringend.
   Mit dieser Reihenfolge ist die größte Verspätung so klein wie möglich (früheste Frist zuerst). */
function ruest(l,kap,reihe='frist'){
 const n=l.length,N=kap.length,z=netz(l),fd=new Float64Array(n),w=new Float64Array(n),rg=new Float64Array(n),pos=new Int32Array(n),fr=new Int32Array(n),hh=new Float64Array(n);
 let su=0;const nt=Math.min(365,N);for(let d=0;d<nt;d++)su+=kap[d];z.o.forEach((i,k)=>pos[i]=k);
 for(let k=n;k--;){const i=z.o[k],x=l[i];fd[i]=x.fest?Math.min(x.fd??Infinity,x.fe):x.fd??Infinity;w[i]=x.w||0;rg[i]=x.rg||0;fr[i]=clamp(x.fr||0,0,N);hh[i]=x.h>0&&isFinite(x.h)?x.h:0;
  for(const j of z.nach[i]){const f=l[j].fest&&l[j].fs>OHNE?l[j].fs:fd[j];if(f<fd[i])fd[i]=f;if(w[j]>w[i])w[i]=w[j];if(rg[j]<rg[i])rg[i]=rg[j]}}
 const frist=(a,b)=>fd[a]<fd[b]?-1:fd[a]>fd[b]?1:w[b]-w[a]||pos[a]-pos[b],alle=l.map((_,i)=>i);
 const fest=alle.filter(i=>l[i].fest).sort((a,b)=>l[a].fe-l[b].fe||a-b),folge=alle.filter(i=>!l[i].fest).sort(reihe==='rang'?(a,b)=>rg[a]-rg[b]||frist(a,b):frist);
 const nx=new Int32Array(N+1);for(let d=0;d<N;d++)nx[d]=kap[d]>EPS?d:d+1;nx[N]=N;
 return{...z,l,n,N,kap,nx,fd,w,rg,pos,fr,hh,fest,folge,reihe,schnitt:su/nt||1}}
/* nx zeigt auf den nächsten Tag mit freien Stunden */
const finde=(nx,d)=>{while(nx[d]!==d)d=nx[d]=nx[nx[d]];return d};
/* Feste Termine zuerst: Ihre Stunden kommen von den Tagen davor, rückwärts ab dem Termin. Der Termin selbst bleibt immer stehen. */
function halte(v,hh,frei,nx,S,E,zuviel){
 for(const i of v.fest){const x=v.l[i],e=x.fe,a=Math.max(0,x.fs);let r=e<0?0:hh[i],erst=-1;
  for(let d=Math.min(e,v.N-1);d>=a&&r>EPS;d--){const z=Math.min(frei[d],r);if(z<=EPS)continue;frei[d]-=z;r-=z;erst=d;if(frei[d]<=EPS){frei[d]=0;nx[d]=d+1}}
  E[i]=e;S[i]=x.fs>OHNE?x.fs:erst>=0?erst:e;if(r>EPS&&zuviel)zuviel.push([i,r])}}
/* Alles Übrige der Reihe nach: jeder Schritt so früh wie möglich in die noch freien Stunden, nie vor seinen Vorgängern. */
function setze(o,hh,fr,vor,frei,nx,S,E){
 const N=frei.length;
 for(let q=0;q<o.length;q++){const i=o[q],v=vor[i];let t=fr[i],r=hh[i];
  for(let k=0;k<v.length;k++)if(E[v[k]]>t)t=E[v[k]];
  if(t>=N){S[i]=E[i]=N;continue}if(r<=EPS){S[i]=E[i]=t;continue}
  let d=finde(nx,t);S[i]=d;
  for(;d<N;d=finde(nx,d+1)){const f=frei[d];if(f>r+EPS){frei[d]=f-r;r=0;break}r-=f;frei[d]=0;nx[d]=d+1;if(r<=EPS){r=0;break}}
  E[i]=r>0?N:d}}
/* Wertvolles zuerst, aber nur, solange danach noch jede frühere Frist zu halten ist. Wird es eng, gehen die Fristen vor. */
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
/* Ein Durchlauf: feste Termine, dann alles Übrige */
function lauf(v,hh=v.hh){
 const frei=Float64Array.from(v.kap),nx=v.nx.slice(),S=new Int32Array(v.n),E=new Int32Array(v.n),zuviel=[];halte(v,hh,frei,nx,S,E,zuviel);
 const rest=frei.slice();v.reihe==='wert'?nachWert(v,hh,frei,nx,S,E):setze(v.folge,hh,v.fr,v.vor,frei,nx,S,E);return{S,E,frei,rest,zuviel}}
/* Rückwärts gerechnet: Wann muss jeder Schritt spätestens beginnen und fertig sein, damit er selbst und alles nach ihm rechtzeitig ist?
   Vor dem Starttag gelten Durchschnittsstunden, so zeigt ein Beginn in der Vergangenheit, wie viel Zeit fehlt. */
function rueck(v,rest,S,hh=v.hh){
 const{n,N,l,fd,vor,nach}=v,LS=new Float64Array(n).fill(NaN),LF=new Float64Array(n).fill(NaN),mit=v.folge.filter(i=>fd[i]<Infinity);if(!mit.length&&!v.fest.length)return{LS,LF};
 let M=1;for(let i=0;i<n;i++){const f=l[i].fest?l[i].fe:l[i].fd??Infinity;if(f<Infinity)M=Math.max(M,Math.min(N,Math.floor(f)+1))}
 const L=M+1500,frei=new Float64Array(L),nx=new Int32Array(L+1),fr=new Int32Array(n),Sm=new Int32Array(n),Em=new Int32Array(n);
 for(let m=0;m<L;m++){frei[m]=m<M?rest[M-1-m]:v.schnitt;nx[m]=frei[m]>EPS?m:m+1}nx[L]=L;
 for(let i=0;i<n;i++){const f=l[i].fd??Infinity;fr[i]=f<Infinity?M-1-Math.min(M-1,Math.floor(f)):0}for(const i of v.fest)Em[i]=M-1-S[i];
 const drin=new Uint8Array(n);for(const i of[...mit,...v.fest])drin[i]=1;
 setze([...mit].reverse(),hh,fr,nach.map(a=>a.filter(j=>drin[j])),frei,nx,Sm,Em);
 for(const i of mit)if(Em[i]<L){LS[i]=M-1-Em[i];LF[i]=M-1-Sm[i]}return{LS,LF}}
/* Der Kern mit Datumstexten, für andere Module und für die Prüfung.
   plane({schritte:[{id,h,ab,frist,dp:[ids],fest:{s,e},wert,rang}],ab,stunden,reihe,tage})
   stunden: Zahl je Woche oder (tag)=>Stunden. reihe: 'frist' früheste Frist zuerst, 'wert' Wertvolles zuerst, Fristen gehen vor, 'rang' vorgegebene Folge.
   Ergebnis: plan Map von id zu {s,e,h,spaet Tage nach der Frist,ls spätester Beginn,lf spätestes Ende}, nicht [ids], zuviel [{id,h}], kreis [{id,dp}], belegt und kap je Tag */
function plane({schritte,ab=today(),stunden=P.cap,reihe='frist',tage=LANG}){
 const t0=nr(ab),N=clamp(Math.trunc(tage)||LANG,1,20000),z=v=>okD(v||'')?nr(v)-t0:null,sch=[...new Map(schritte.map(x=>[x.id,x])).values()];
 const kap=Float64Array.from({length:N},(_,d)=>{const x=typeof stunden==='function'?+stunden(dat(t0+d)):stunden/7;return x>0&&isFinite(x)?Math.min(24,x):0});
 const l=sch.map(x=>{const e=x.fest?z(x.fest.e):null;return{id:x.id,h:+x.h||0,fr:z(x.ab)??0,fd:z(x.frist)??Infinity,dp:x.dp||[],w:+x.wert||0,rg:+x.rang||0,fest:e!==null,fs:x.fest?z(x.fest.s)??OHNE:OHNE,fe:e??0}});
 const v=ruest(l,kap,reihe),r=lauf(v),q=rueck(v,r.rest,r.S),plan=new Map(),nicht=[];
 l.forEach((x,i)=>{const da=r.E[i]<N;if(!da)nicht.push(x.id);const e=da?dat(t0+r.E[i]):'',tx=n=>isNaN(n)?'':dat(t0+n);plan.set(x.id,{s:r.S[i]<N?dat(t0+r.S[i]):'',e,h:v.hh[i],spaet:x.fd<Infinity&&!x.fest?Math.max(0,r.E[i]-x.fd):0,ls:tx(q.LS[i]),lf:tx(q.LF[i])})});
 return{plan,nicht,zuviel:r.zuviel.map(([i,n])=>({id:l[i].id,h:n})),kreis:v.kreis.map(([i,j])=>({id:l[i].id,dp:l[j].id})),belegt:kap.map((k,d)=>k-r.frei[d]),kap}}

/* Zufall mit festem Startwert je Schritt: Gleiche Daten ergeben immer dieselbe Prognose, und zwei Szenarien unterscheiden sich nur durch ihre Hebel. */
const wuerfel=s=>{let a=2166136261;for(let i=0;i<s.length;i++)a=Math.imul(a^s.charCodeAt(i),16777619);return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const dreieck=(u,a,m,b)=>b-a<1e-9?m:u<(m-a)/(b-a)?a+Math.sqrt(u*(b-a)*(m-a)):b-Math.sqrt((1-u)*(b-a)*(b-m));
const RUNDEN=1000,WUERFE=new Map();
const wurf=id=>{let u=WUERFE.get(id);if(!u){if(WUERFE.size>6000)WUERFE.clear();const z=wuerfel(id);u=Float32Array.from({length:RUNDEN},z);WUERFE.set(id,u)}return u};
/* Größte Lücke: was Schritte brauchen, die frühestens an Tag a beginnen und bis Tag b fertig sein sollen, gegen die Stunden dazwischen.
   Ist sie nirgends größer als null, gibt es eine Reihenfolge, in der jeder Termin hält. Ist sie es, gibt es keine. */
function luecke(v,kum){
 const rl=Int32Array.from(v.fr);for(const i of v.o)for(const j of v.vor[i])if(rl[j]>rl[i])rl[i]=rl[j];
 const l=v.o.filter(i=>v.fd[i]<Infinity&&v.hh[i]>0).sort((a,b)=>v.fd[a]-v.fd[b]),r={h:0,a:0,b:0,bed:0,hat:0};
 for(const a of new Set(l.map(i=>rl[i]))){let bed=0;for(const i of l){if(rl[i]<a)continue;bed+=v.hh[i];const b=Math.min(v.N-1,Math.floor(v.fd[i])),hat=b<a?0:kum[b+1]-kum[a];if(bed-hat>r.h){r.h=bed-hat;r.a=a;r.b=b;r.bed=bed;r.hat=hat}}}
 return r}
/* Dauert ein Schritt durch die Hebel länger, beginnt er gerade so viel früher, dass er allein gerechnet nicht vor dem Tag fertig wird, an dem er es ohne sie wäre, aber nie vor fh.
   So bleibt die Luft vor dem Termin gleich, auch wenn die Stunden ungleich auf die Tage fallen. */
function frueher({k0,k1,f},a,fh,h){
 let z=k0[a]+h*f-EPS,u=a,o=k0.length-2;while(u<o){const m=u+o>>1;if(k0[m+1]>=z)o=m;else u=m+1}
 z=k1[u]-h+EPS;u=fh;o=a;while(u<o){const m=u+o>>1;if(k1[m]>z)o=m;else u=m+1}return u}
/* Viele Runden mit zufälligen Stunden (Dreieck aus bestem, geschätztem und schlechtestem Fall) und zufälligem Tempo.
   v aus ruest, st[i]={a,m,c} Stunden, tempo je Runde, grp[i] Nummer des Ziels oder -1. Ergebnis: Ende je Ziel und Runde und der Schritt, der es bestimmt.
   basis {k0,k1,f}: aufsummierte Stunden ohne und mit Hebel und das Verhältnis der Aufwände. Schritte mit ex beginnen dann entsprechend früher. */
function simuliere(v,st,tempo,grp,ng,basis){
 const R=tempo.length,{n,N}=v,frei=new Float64Array(N),nx=new Int32Array(N+1),S=new Int32Array(n),E=new Int32Array(n),hh=new Float64Array(n),ende=Array.from({length:ng},()=>new Int32Array(R).fill(-1)),wer=Array.from({length:ng},()=>new Int32Array(R).fill(-1));
 const H=v.l.map((x,i)=>{const{a,m,c}=st[i],u=wurf(x.id),r=new Float32Array(R);if(m>0)for(let k=0;k<R;k++)r[k]=dreieck(u[k],a,m,c);return r});
 const fr=v.fr.slice(),frueh=basis?v.folge.filter(i=>v.l[i].ex&&v.fr[i]>v.l[i].fh):[];
 for(let k=0;k<R;k++){const q=1/tempo[k];for(let i=0;i<n;i++)hh[i]=H[i][k]*q;for(const i of frueh)fr[i]=frueher(basis,v.fr[i],v.l[i].fh,hh[i]);frei.set(v.kap);nx.set(v.nx);halte(v,hh,frei,nx,S,E);setze(v.folge,hh,fr,v.vor,frei,nx,S,E);
  for(let i=0;i<n;i++){const g=grp[i];if(g>=0&&E[i]>ende[g][k]){ende[g][k]=E[i];wer[g][k]=i}}}
 return{ende,wer,R}}

/* ==================== Funktionen und Felder ==================== */
fn({id:'termincheck',gr:G,name:'Termincheck',text:'Rechnet alle offenen Stunden gegen deine Zeit: ob alles passt, welcher Termin am engsten ist und was dann hilft.',from:'Motion, Microsoft Project',std:true,view:'termincheck',opts:[
 {id:'annahme',name:'Stunden je Schritt ohne Schätzung',type:'num',min:0,max:40,step:.5,std:2,text:'Damit rechnen alle Prognosen, bis du selbst etwas einträgst.'},
 {id:'aufholen',name:'Überfälliges nachholen innerhalb von',type:'num',min:1,max:26,step:1,std:4,unit:'Wochen'}]});
fn({id:'szenarien',gr:G,name:'Was wäre wenn',text:'Dreh an Stunden, Aufwand, Start und einzelnen Zielen und sieh sofort, was es mit dem ganzen Plan macht. Übernommen wird erst, wenn du willst.',from:'Jira Plans, Liquid Planner',std:true,view:'szenarien'});
fn({id:'prognose',gr:G,name:'Prognose',text:'Spielt deinen Plan bis zu tausendmal durch und zeigt je Ziel, wann es wahrscheinlich fertig ist und wie gut die Chance auf den Wunschtermin steht.',from:'ActionableAgile, FogBugz',std:true,view:'prognose',opts:[
 {id:'streu',name:'So weit können Schätzungen danebenliegen',type:'wahl',options:{klein:'Wenig: 0,9- bis 1,4-fach',mittel:'Üblich: 0,75- bis 2-fach',gross:'Stark: 0,6- bis 3-fach'},std:'mittel',text:'Gilt für Schritte ohne eigenen besten und schlechtesten Fall.'},
 {id:'tempo',name:'Tempo ohne Daten',type:'num',min:20,max:150,step:5,std:90,unit:'% deiner Stunden'},
 {id:'quelle',name:'Tempo kommt',type:'wahl',options:{auto:'aus deinen Daten ab vier Wochen',fest:'immer aus der Annahme'},std:'auto',text:'Wie viel deiner geplanten Stunden wirklich im Plan ankommt.'},
 {id:'vorlauf',name:'Mit einem Schritt frühestens anfangen',type:'num',min:1,max:104,step:1,std:8,unit:'Wochen vor seinem Termin',text:'Gilt für Schritte mit Termin, aber ohne Beginn.'}]});
fn({id:'auslastung',gr:G,name:'Auslastung',text:'Stunden je Woche oder Monat gegen deine Zeit, nach Bereichen gestapelt. Zu volle Zeiträume sind markiert.',from:'Asana, Microsoft Project',std:true,view:'auslastung',opts:[{id:'grenze',name:'Als zu voll gilt ab',type:'num',min:50,max:200,step:5,std:100,unit:'% deiner Stunden',text:'Bis zu einer halben Stunde darüber zählt noch nicht.'},
 {id:'verteilt',name:'Schritte ohne Beginn verteilen auf',type:'num',min:0,max:26,step:1,std:2,unit:'Wochen vor dem Termin'}]});
fn({id:'glaetten',gr:G,name:'Auslastung glätten',text:'Schiebt Schritte mit Spielraum aus zu vollen Wochen in freie. Du siehst vorher jede Änderung.',from:'Microsoft Project',std:true,needs:['auslastung'],opts:[
 {id:'weit',name:'Höchstens verschieben um',type:'num',min:1,max:52,step:1,std:8,unit:'Wochen'},{id:'vor',name:'Schritte auch vorziehen',type:'bool',std:true}]});
fn({id:'autoplan',gr:G,name:'Automatisch einplanen',text:'Verteilt offene Schritte ab heute auf deine Stunden: Vorgänger, feste Termine und Wert zählen, Fristen gehen vor.',from:'Motion, SkedPal, Reclaim',std:true,view:'autoplan',opts:[{id:'fuellen',name:'Höchstens verplanen',type:'num',min:30,max:100,step:5,std:80,unit:'% deiner Stunden',text:'Der Rest bleibt für Unvorhergesehenes.'}]});
fn({id:'burnup',gr:G,name:'Soll und Ist',text:'Geplante gegen erledigte Schritte oder Stunden, mit Trend und dem Stand je Ziel in Worten.',from:'Jira, Linear',std:true,view:'sollist',opts:[{id:'wochen',name:'Trend aus den letzten',type:'num',min:3,max:26,step:1,std:8,unit:'Wochen'}]});
fn({id:'konflikte',gr:G,name:'Konflikte',text:'Findet Termine, die sich widersprechen, und behebt sie mit einem Tipp.',from:'Asana, Microsoft Project',std:true,view:'konflikte'});
fn({id:'abhaengig',gr:G,name:'Vorgänger',text:'Lege fest, was erst fertig sein muss. Der Planer zeigt, was wartet, was frei wird und in welcher Folge es weitergeht.',from:'Microsoft Project, Notion, ClickUp',std:true,view:'ablauf',opts:[{id:'frei',name:'„Jetzt frei“ anzeigen für',type:'num',min:1,max:30,step:1,std:5,unit:'Tage'}]});
fn({id:'kosten',gr:G,name:'Kosten',text:'Ausgaben je Monat, Quartal und Jahr und wie viel du bis dahin im Monat zurücklegen musst.',from:'YNAB',std:true,view:'kosten',opts:[
 {id:'da',name:'Schon zurückgelegt',type:'num',min:0,max:1e6,step:10,std:0,unit:'€'},{id:'gross',name:'Große Ausgabe ab',type:'num',min:1,max:1e6,step:10,std:300,unit:'€'}]});
fn({id:'countdown',gr:G,name:'Meilensteine',text:'Ziele und Etappen nach Termin, mit Tagen, Arbeitsstunden bis dahin und ob sie reichen.',from:'TickTick, Notion',view:'countdown'});
fn({id:'kritisch',gr:G,name:'Kritischer Weg',text:'Zeigt, welche Schritte keinen Spielraum haben: im Termincheck, als Spalte und im Zeitplan.',from:'Microsoft Project',opts:[{id:'grenze',name:'Kritisch bis',type:'num',min:0,max:60,step:1,std:2,unit:'Tage Spielraum'}]});
fn({id:'rueckwaerts',gr:G,name:'Spätester Beginn',text:'Rechnet vom Termin zurück, wann du mit einem Schritt spätestens anfangen musst.',from:'Microsoft Project, Things',opts:[{id:'vorher',name:'Hinweis „Jetzt anfangen“',type:'num',min:0,max:60,step:1,std:7,unit:'Tage vorher'}]});
fn({id:'basis',gr:G,name:'Planstand einfrieren',text:'Hält alle Termine fest und zeigt später, was sich seither verschoben hat, auch im Zeitplan.',from:'Microsoft Project, Smartsheet',view:'planstand'});
fn({id:'kalibrierung',gr:G,name:'Schätzungen verbessern',text:'Vergleicht erfasste mit geschätzter Zeit und rechnet deine offenen Schätzungen danach um.',from:'FogBugz',needs:['timer'],view:'schaetzung',opts:[{id:'ab',name:'Rechnet ab',type:'num',min:3,max:50,step:1,std:6,unit:'erledigten Schritten mit Zeit'}]});

P.field({id:'dp',fn:'abhaengig',type:'ids',sec:'Vorgänger',name:'Muss vorher fertig sein',help:'Dran, sobald die gewählten fertig sind. Es kann auch eine ganze Etappe oder ein Ziel sein.',col:true,xl:'Vorgänger'});
P.field({id:'fix',type:'bool',wide:true,sec:'Planung',name:'Termin steht fest',help:'Kein automatisches Planen verschiebt ihn.',col:true,xl:'Fester Termin'});
const nurSchritt=x=>!x.id||!!x.p&&!P.kids(x.id).length;
P.field({id:'h1',type:'num',min:0,max:5000,step:.5,sec:'Planung',name:'Stunden, wenn es gut läuft',nur:nurSchritt,xl:'Stunden bester Fall'});
P.field({id:'h2',type:'num',min:0,max:5000,step:.5,sec:'Planung',name:'Stunden, wenn es schlecht läuft',nur:nurSchritt,xl:'Stunden schlechtester Fall'});
/* Diese drei Felder dienen mehreren Funktionen. Sie sind da, solange eine davon an ist. */
for(const[f,l]of[['fix',['autoplan','glaetten','szenarien','konflikte']],['h1',['prognose','szenarien']],['h2',['prognose','szenarien']]])Object.defineProperty(P.FELD[f],'fn',{get:()=>l.find(on)||l[0],enumerable:true,configurable:true});
P.hook('pruefen','',x=>x.h1&&x.h2&&+x.h1>+x.h2?'Die Stunden im guten Fall sind mehr als im schlechten. Bitte tauschen.':x.h&&x.h1&&+x.h1>+x.h?'Der gute Fall braucht mehr Stunden als deine Schätzung. Bitte eine der Zahlen ändern.':x.h&&x.h2&&+x.h2<+x.h?'Der schlechte Fall braucht weniger Stunden als deine Schätzung. Bitte eine der Zahlen ändern.':'');

/* ==================== Der Plan als Rechenaufgabe ==================== */
const{kids,anc,desc,root,done,parked,late}=P;
const dpl=x=>x.dp?String(x.dp).split(' ').filter(Boolean):[];
/* Freie Stunden je Tag ab heute und aufsummiert */
const kapaz=()=>memo('st-kap',()=>{const t0=nr(today());return Float64Array.from({length:LANG},(_,d)=>{const x=+P.s.stundenAm(dat(t0+d));return x>0&&isFinite(x)?Math.min(24,x):0})});
const summe=k=>{const r=new Float64Array(k.length+1);for(let d=0;d<k.length;d++)r[d+1]=r[d]+k[d];return r};
const kumul=()=>memo('st-kum',()=>summe(kapaz()));
/* Stunden je Woche im Schnitt des nächsten Jahres. So zählen auch eigene Wochentage und freie Tage. */
const woche=()=>memo('st-wo',()=>Math.round(kumul()[364]/52*10)/10);
/* Derselbe Schnitt ungerundet, damit ein Hebel auch bei wenigen Stunden genau trifft */
const wocheG=()=>{const g=kumul()[364]/52;return Math.abs(g-woche())<1e-6?woche():g};
/* Die nächsten 52 Wochen nach ihren Stunden geordnet. Die mittlere ist die übliche Woche, freie Tage fallen dort nicht ins Gewicht. */
const wochen=()=>memo('st-wn',()=>{const k=kumul();return Array.from({length:52},(_,i)=>k[i*7+7]-k[i*7]).sort((a,b)=>a-b)}),schwankt=()=>wochen()[51]-wochen()[0]>.05;
/* Gar keine Stunden vorgesehen: Dann lässt sich kein Ende ausrechnen, und jedes Datum wäre erfunden */
const keineStd=()=>kumul()[LANG]<.01;
/* Alle offenen Schritte mit Stunden, geerbten Terminen und Vorgängern. Gezählt wird von oben nach unten, so kann kein Kreis entstehen. */
function lage(){return memo('st-lage',()=>{
 const T=today(),t0=nr(T),mitDp=on('abhaengig'),erf=P.s.minuten(null,'2000-01-01',T)>0,an=opt('termincheck.annahme'),fk={},tag=v=>v?nr(v)-t0:null,L={T,t0,l:[],park:[],ziele:[],gr:new Map(),ohne:0,erf:false,fk:false};
 const geh=(x,z,es,ee,dp,ef)=>{for(const k of kids(x.id)){if(k.st==='geparkt')continue;const kd=mitDp&&k.dp?[...dp,...dpl(k)]:dp;
  if(kids(k.id).length){const s=tag(k.s);geh(k,z,s===null?es:es===null?s:Math.max(es,s),tag(k.e)??ee,kd,k.e?!!k.fix:ef);continue}
  z.n++;if(k.st==='fertig'){z.d++;continue}
  const f=fk[z.b]??=+P.s.faktor(z.b)||1,voll=k.h>0?k.h*f:an,m=erf?(+P.s.minuten(k.id,'2000-01-01',T)||0)/60:0;if(m)L.erf=true;if(f!==1&&k.h>0)L.fk=true;
  const y={x:k,id:k.id,z:z.i,h:Math.max(voll*.1,voll-m),voll,ohne:!(k.h>0),s:tag(k.s),e:tag(k.e),es,ee,ef,dp:kd};(z.park?L.park:L.l).push(y);z.off.push(y);if(y.ohne&&!z.park)L.ohne++}};
 for(const g of kids('')){const z={i:L.ziele.length,id:g.id,x:g,b:P.area(g),park:g.st==='geparkt',n:0,d:0,off:[],soll:tag(g.e),fest:!!(g.e&&g.fix)};L.ziele.push(z);geh(g,z,tag(g.s),tag(g.e),mitDp?dpl(g):[],z.fest);
  if(z.soll===null){let m=null;for(const y of z.off){const e=y.e??y.ee;if(e!==null&&(m===null||e>m))m=e}z.soll=m;z.aus=true}}
 /* Verweise auf ganze Etappen oder Ziele: fertig, wenn alle offenen Schritte darin fertig sind */
 if(mitDp)for(const y of[...L.l,...L.park])if(y.dp.length)y.dp=[...new Set(y.dp)].map(i=>{const v=it(i);if(!v||!kids(i).length)return i;if(!L.gr.has(i))L.gr.set(i,P.leaves(v).filter(k=>k.st!=='fertig').map(k=>k.id));return'§'+i});
 return L})}
/* Hebel eines Szenarios. LEER ist der Plan, wie er ist. */
const LEER=Object.freeze({std:0,auf:100,sp:0,park:[],da:[],ver:{},rei:[]});
const eigen=(o,k)=>Object.hasOwn(o,k)?o[k]:0;
/* Wirksame Frist: Die nächsten sieben Tage zählen als ganze Woche, Überfälliges soll in einigen Wochen nachgeholt sein. Der Nachkommateil hält die Reihenfolge. */
const wirkFrist=(e,auf)=>e===null?Infinity:e<0?auf+clamp(e+3000,0,2999)/1e4:e<=6?6+e/100:e;
/* sofort: nur eingetragene Beginne zählen. So rechnet der Termincheck, der wissen will, ob es überhaupt geht. Sonst beginnt ein Schritt erst einige Wochen vor seinem Termin.
   Dauert er durch die Hebel länger (ex), beginnt er entsprechend früher. Die Luft vor dem Termin bleibt gleich, sonst wäre ein Ziel mit weniger Stunden früher fertig. */
function aufgaben(z=LEER,sofort=false){
 const L=lage(),park=new Set(z.park),da=new Set(z.da),vorl=opt('prognose.vorlauf')*7,auf=opt('termincheck.aufholen')*7-1,jetzt=(woche()||1)/7,schn=z.std?z.std/7:jetzt,rang=new Map(z.rei.map((g,i)=>[g,i])),[sa,sc]={klein:[.9,1.4],mittel:[.75,2],gross:[.6,3]}[opt('prognose.streu')],l=[],y=[],st=[],grp=[];
 for(const s of da.size?[...L.l,...L.park]:L.l){const g=L.ziele[s.z];if(park.has(g.id)||g.park&&!da.has(g.id))continue;
  const halt=!!s.x.fix&&s.e!==null,fest=halt&&s.e>=0,v=halt?0:eigen(z.ver,g.id)*7,hh=s.h*z.auf/100,e=s.e===null?null:s.e+v,fr=e??(s.ee===null?null:s.ee+(s.ef?0:v));let a=0,fh=0,ex=0;
  if(s.x.st!=='laeuft'){if(s.s!==null&&!(s.e!==null&&s.s>s.e))a=fh=s.s+v;else{if(s.es!==null&&!(s.e!==null&&s.es>s.e))a=fh=s.es+v;if(e!==null&&!sofort){const t=s.h/jetzt;a=Math.max(a,e-Math.max(vorl,Math.ceil(t*1.5)));ex=+(hh/schn>t+1e-9)}}}
  l.push({id:s.id,h:hh,fr:Math.max(0,a),fh:Math.max(0,fh),ex,fd:wirkFrist(fr,auf),dp:s.dp,w:0,rg:rang.get(g.id)??z.rei.length,fest,fs:fest&&s.s!==null&&s.s<=s.e?s.s:OHNE,fe:e??0});
  y.push(s);grp.push(s.z);const x=s.x,m=x.h>0?x.h:0;
  st.push(s.ohne?{a:hh*.5,m:hh,c:hh*3}:{a:hh*(x.h1>0&&x.h1<=m?x.h1/m:sa),m:hh,c:hh*(x.h2>=m?x.h2/m:sc)})}
 for(const[i,d]of L.gr){l.push({id:'§'+i,h:0,fr:0,fd:Infinity,dp:d,w:0,rg:1e9,fest:false,fs:OHNE,fe:0});grp.push(-1);st.push({a:0,m:0,c:0})}
 return{l,y,st,grp}}
/* Stunden je Tag in einem Szenario */
function kapSz(z){const k=kapaz(),w=wocheG(),f=z.std?w?z.std/w:0:1,a=z.sp*7;if(f===1&&!a)return k;return Float64Array.from(k,(x,d)=>d<a?0:Math.min(24,f?x*f:z.std/7))}
/* Der Plan, wie er ist, einmal ohne Zufall gerechnet: vorwärts, so früh wie möglich, und rückwärts vom Termin */
const grund=()=>memo('st-grund',()=>{const A=aufgaben(LEER,true),v=ruest(A.l,kapaz()),r=lauf(v),ix=new Map();A.y.forEach((y,i)=>ix.set(y.id,i));return{...A,v,r,ix,q:rueck(v,r.rest,r.S)}});

/* ---------- Tempo: was von den geplanten Stunden wirklich ankommt ---------- */
const tempo=()=>memo('st-tempo',()=>{
 const an={q:'annahme',l:null,f:opt('prognose.tempo')/100};if(opt('prognose.quelle')==='fest')return an;
 const mo=nr(montag(today())),wo=Array.from({length:12},(_,i)=>mo-84+i*7),frei=wo.map(w=>{let s=0;for(let i=0;i<7;i++)s+=Math.max(0,+P.s.stundenAm(dat(w+i))||0);return s});
 const werte=v=>{const a=v.findIndex(x=>x>0);if(a<0)return null;const l=[];for(let i=a;i<12;i++)if(frei[i]>0)l.push(clamp(v[i]/frei[i],0,2.5));return l.length>=4?l:null};
 const aus=(q,l)=>({q,l,f:clamp(sum(l)/l.length,.1,2.5)});
 const zeit=P.s.minuten(null,dat(mo-84),dat(mo-1))>0&&werte(wo.map(w=>(+P.s.minuten(null,dat(w),dat(w+6))||0)/60));if(zeit)return aus('zeit',zeit);
 const fe=wo.map(()=>0);let n=0;for(const x of P.steps())if(x.st==='fertig'&&x.d&&x.h>0){const w=Math.floor((nr(x.d)-mo+84)/7);if(w>=0&&w<12){fe[w]+=x.h;n++}}
 const sch=n>=6&&werte(fe);return sch?aus('schritte',sch):an});
/* Ein Tempo je Runde: aus deinen Wochen gezogen, damit auch die Unsicherheit darin steckt */
const tempoR=R=>memo('st-tr'+R,()=>{const t=tempo(),z=wuerfel('tempo');return Array.from({length:R},()=>{if(!t.l)return Math.max(.1,dreieck(z(),t.f*.75,t.f,t.f*1.15));let s=0;for(let i=0;i<t.l.length;i++)s+=t.l[Math.floor(z()*t.l.length)];return clamp(s/t.l.length,.1,2.5)})});
const runden=n=>clamp(Math.round(150000/Math.max(1,n)),200,RUNDEN);

/* ---------- Stunden nach den eingetragenen Terminen auf Tage verteilt ---------- */
/* Mit Beginn: über den ganzen Zeitraum. Ohne Beginn: auf die letzten Wochen vor dem Termin, länger nur, wenn der Schritt mehr Stunden braucht. */
function fenster(s,e,h,kum){e=Math.min(e,LANG-1);if(s!==null)return[clamp(s,0,e),e];let a=e;const z=kum[e+1]-h;while(a>0&&kum[a]>z)a--;return[Math.max(0,Math.min(a,e+1-opt('auslastung.verteilt')*7)),e]}
function verteile(aus,kap,kum,h,s,e){if(!(h>0)||e<0)return null;const f=fenster(s,e,h,kum),[a,b]=f,g=kum[b+1]-kum[a];if(g>EPS)for(let d=a;d<=b;d++)aus[d]+=h*kap[d]/g;else aus[b]+=h;return f}
/* Zeitraum eines Schritts in Tagen: [Beginn oder null, Ende] */
const spanne=(s,v=0)=>{const w=s.x.fix?0:v;return[s.s!==null&&s.s<=s.e?s.s+w:null,s.e+w]};
function last(z=LEER,kap=kapaz()){
 const L=lage(),park=new Set(z.park),da=new Set(z.da),kum=kap===kapaz()?kumul():summe(kap),r={kap,kum,ar:{},ges:new Float64Array(LANG),bis:0,ueber:[],ohneT:[]};
 for(const s of da.size?[...L.l,...L.park]:L.l){const g=L.ziele[s.z];if(park.has(g.id)||g.park&&!da.has(g.id))continue;if(s.e===null){r.ohneT.push(s);continue}const[a,e]=spanne(s,eigen(z.ver,g.id)*7);if(e<0){r.ueber.push(s);continue}
  verteile(r.ar[g.b]=r.ar[g.b]||new Float64Array(LANG),kap,kum,s.h*z.auf/100,a,e);r.bis=Math.max(r.bis,Math.min(e,LANG-1))}
 for(const k in r.ar)for(let d=0;d<=r.bis;d++)r.ges[d]+=r.ar[k][d];return r}
const lastJetzt=()=>memo('st-last',()=>last());
/* Zeiträume ab heute: [{von,bis (Tage),t Name,k kurz}] */
const zeitraeume=(per,n)=>memo('st-zr'+per+n,()=>{const t0=lage().t0,r=[];let v=dat(t0);for(let i=0;i<n;i++){const z=P.zr(per,v),a=Math.max(0,nr(z.von)-t0),b=nr(z.bis)-t0;if(a>=LANG)break;
 r.push({a,b:Math.min(b,LANG-1),v:z.von,t:per==='m'?P.fMon(z.von):`Woche vom ${fD(z.von)}`,k:per==='m'?MON[+z.von.slice(5,7)-1].slice(0,3)+(z.von.slice(5,7)==='01'||!i?' '+z.von.slice(2,4):''):fDk(z.von)});v=addD(z.bis,1)}return r});
const imZr=(v,z)=>{let s=0;for(let d=z.a;d<=z.b;d++)s+=v[d];return s};
const grenze=()=>opt('auslastung.grenze')/100;
const SPIEL=.5,zuVoll=(h,k)=>h>k*grenze()+SPIEL;
/* Zu volle Monate: Stunden nach Termin gegen verfügbare Stunden */
const volleMonate=r=>zeitraeume('m',72).filter(z=>z.a<=r.bis&&zuVoll(imZr(r.ges,z),r.kum[z.b+1]-r.kum[z.a]));

/* ---------- Ein Szenario durchrechnen: Ende je Ziel, Chance, zu volle Monate ---------- */
const RC=()=>memo('st-rc',()=>new Map());
function rechne(z=LEER,R0=0){
 const c=RC(),key=JSON.stringify(z)+'|'+R0;if(c.has(key))return c.get(key);if(c.size>80)c.clear();
 const L=lage(),A=aufgaben(z),kap=kapSz(z),v=ruest(A.l,kap,z.rei.length?'rang':'frist'),R=R0||runden(A.l.length),la=last(z,kap),m=simuliere(v,A.st,tempoR(R),A.grp,L.ziele.length,A.l.some(x=>x.ex)?{k0:kumul(),k1:la.kum,f:100/z.auf}:null),r={z,R,m,A,ziele:[],la,voll:volleMonate(la)};
 const je=L.ziele.map(()=>({n:0,h:0,ohne:0}));A.y.forEach((y,i)=>{const j=je[y.z];j.n++;j.h+=A.l[i].h;j.ohne+=+y.ohne});
 for(const g of L.ziele){if(!je[g.i].n)continue;const e=m.ende[g.i].slice().sort(),ver=g.fest?0:eigen(z.ver,g.id)*7,soll=g.soll===null?null:g.soll+ver,gr=soll===null?0:Math.max(soll,6);let k=0;if(soll!==null&&soll>=0)while(k<R&&e[k]<=gr)k++;
  const p50=e[Math.floor(R/2)],p85=e[Math.ceil(R*.85)-1],spaet=soll!==null&&(p50>gr||soll<0);r.ziele.push({...je[g.i],i:g.i,id:g.id,x:g.x,b:g.b,aus:g.aus,ver,soll,p50,p85,e,ch:soll===null?null:k/R*100,spaet,dif:soll===null?null:spaet?p50-soll:Math.min(0,p50-soll)})}
 const mit=r.ziele.filter(g=>g.soll!==null),sp=mit.filter(g=>g.spaet);
 r.mit=mit.length;r.gut=mit.length-sp.length;r.max=sp.length?Math.max(...sp.map(g=>g.dif)):0;r.nie=sp.some(g=>g.p50>=LANG);r.tage=sum(sp,g=>g.dif);r.ch=mit.length?sum(mit,g=>g.ch)/mit.length:null;r.von=new Map(r.ziele.map(g=>[g.id,g]));
 c.set(key,r);return r}

/* ==================== Gemeinsame Bausteine ==================== */
const tg=n=>n===null||n>=LANG?'':dat(lage().t0+n);
const dt=n=>n>=LANG?'später als in zehn Jahren':fD(tg(n)),fertigT=n=>n>=LANG?'dauert wahrscheinlich länger als zehn Jahre':`fertig etwa ${dt(n)}`;
/* Dauer in Worten, ab drei Wochen gerundet */
const dau=n=>{n=Math.abs(Math.round(n));return n<21?pl(n,'Tag','Tage'):n<140?pl(Math.round(n/7),'Woche','Wochen'):n<700?pl(Math.round(n/30.44),'Monat','Monate'):fN(n/365.25)+' Jahre'};
/* Ab 20 Stunden ganze Zahlen: Mehr Genauigkeit gibt eine Schätzung nicht her */
const rdH=n=>Math.abs(n)>=20?Math.round(n):Math.round(n*10)/10,std=n=>fN(rdH(n))+'\u00a0h',stdT=n=>pl(rdH(n),'Stunde','Stunden');
const wort=n=>['keiner','einer','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf'][n]||fN(n);
const chT=c=>c>=99.5?'so gut wie sicher':c>=85?'sehr wahrscheinlich':c>=70?'wahrscheinlich':c>=50?'eher ja':c>=30?'eher nicht':c>=5?'unwahrscheinlich':'kaum möglich';
const ort=x=>anc(x).map(a=>a.t).reverse().join(', ');
const mobil=()=>matchMedia('(max-width:760px)').matches;
const rwAus=()=>P.rw?'':h` disabled`;
/* Ist die Stundenzahl die einfache Zahl je Woche, oder kommt sie aus Wochentagen und freien Tagen? */
const einfach=()=>Math.abs(woche()-P.cap)<.15&&!(on('kapazitaet')&&rec('o/std'));
/* Kommen die Stunden aus den Wochentagen, führt dieser Knopf dorthin, wo sie stehen */
const stdOrt=()=>{const f=P.FN.kapazitaet;return!einfach()&&f&&f.go&&on('kapazitaet')&&P.rw?f:null},stdKnopf=(kl='')=>{const f=stdOrt();return f?h`<button type="button" class="b${kl}" data-act="${f.go}">${f.goName||'Stunden einstellen'}</button>`:''};

/* Der eine Satz über jeder Rechnung: Womit wurde gerechnet? */
function satz({tempo:mitT,nach=''}={}){
 if(keineStd()){const f=stdOrt();return h`<p class="st-satz"><b class="late">Für deinen Plan sind keine Stunden vorgesehen.</b> Damit lässt sich nicht ausrechnen, wann etwas fertig wird.${P.rw?h` <button type="button" class="lnk" data-act="${f?f.go:'st.ann'}">${f&&f.goName||'Annahmen ändern'}</button>`:''}</p>`}
 const n=lage().ohne,t=mitT&&tempo(),teile=[h`${schwankt()?'im Schnitt ':''}${stdT(woche())} je Woche`];
 if(t)teile.push(t.q==='zeit'?h`deinem Tempo (${fP(t.f*100)} der Stunden, gemessen in ${wort(t.l.length)} Wochen)`:t.q==='schritte'?h`deinem Tempo (${fP(t.f*100)} der Stunden, nach erledigten Schritten aus ${wort(t.l.length)} Wochen)`:h`${fP(t.f*100)} davon als Tempo${opt('prognose.quelle')==='fest'?'':' (Annahme, bis vier Wochen Daten da sind)'}`);
 /* Der Punkt gehört an den Link, sonst rutscht er allein in die nächste Zeile */
 if(n)teile.push(h`${stdT(opt('termincheck.annahme'))} für ${n===1?'einen':'jeden der'} <span class="st-nw"><button type="button" class="lnk" data-act="st.ohne">${n===1?'Schritt':n+' Schritte'} ohne Schätzung</button>.</span>`);
 return h`<p class="mut st-satz">Gerechnet mit ${teile.map((x,i)=>h`${i?i===teile.length-1?' und ':', ':''}${x}`)}${n?'':'.'}${lage().erf?' Erfasste Zeit ist abgezogen.':''}${lage().fk?' Deine bisherige Abweichung bei Schätzungen ist eingerechnet.':''}${nach?h` ${nach}`:''}${P.rw?h` <button type="button" class="lnk" data-act="st.ann">Annahmen ändern</button>`:''}</p>`}
const ANN=['termincheck.annahme','termincheck.aufholen','prognose.vorlauf','prognose.quelle','prognose.tempo','prognose.streu','auslastung.grenze'];
async function annahmen(){
 const f=ANN.map(k=>{const[i,o]=k.split('.'),d=P.FN[i].opts.find(z=>z.id===o);return{...d,id:o,help:d.text,key:k,pflicht:d.type==='wahl'}}),vor=Object.fromEntries(f.map(z=>[z.id,opt(z.key)]));
 const w=await form({title:'Annahmen für alle Rechnungen',text:einfach()?'':`Deine Stunden je Woche ergeben sich aus deinen Wochentagen und freien Tagen.${stdOrt()?` Du änderst sie in den Funktionen bei „${stdOrt().name}“.`:''}`,fields:[...(einfach()?[{id:'cap',name:'Stunden je Woche für deinen Plan',type:'num',min:1,max:80,step:.5,pflicht:true}]:[]),...f],values:{cap:P.cap,...vor},ok:'Übernehmen'});
 if(!w)return;const neu={};for(const z of f){const v=w[z.id]===''?z.std:w[z.id];if(String(v)!==String(vor[z.id]))neu[z.key]=v}
 const c=w.cap&&w.cap!==P.cap;if(Object.keys(neu).length)P.setFn(neu,'Annahmen geändert');if(c){P.setCap(w.cap);if(!Object.keys(neu).length)toast('Stunden je Woche geändert')}}
act('st.ann',annahmen);

/* Verschwindet ein Knopf durch seine eigene Wirkung oder wird er gesperrt, geht der Fokus auf einen sinnvollen Nachbarn, statt verloren zu gehen */
let fokZiel=null;const fokWeg=()=>{const a=document.activeElement;return!a||a===document.body||a.matches('dialog')},fokNach=f=>{fokZiel=f},fokEsc=(a,id)=>`[data-act="${a}"][data-id="${CSS.escape(id)}"]:not(:disabled)`;
P.hook('draw','',()=>{const f=fokZiel;fokZiel=null;if(f&&fokWeg())f()?.focus({preventScroll:true})});

/* Namen als Verweise mitten im Satz. Das Komma gehört zum Verweis, sonst rutscht es bei langen Namen allein in die nächste Zeile. */
const namen=l=>l.map((x,i)=>h`<button type="button" class="lnk" data-ed="${x.id}">${x.t}${i<l.length-1?',':''}</button> `);

/* Schritte ohne Schätzung schnell durchgehen */
const HS=[.5,1,2,4,8];
const ohneBlatt=()=>sheet({title:'Schritte ohne Schätzung',html:()=>{const l=lage().l.filter(y=>y.ohne).sort((a,b)=>(a.e??a.ee??1e9)-(b.e??b.ee??1e9));
 return l.length?h`<p class="mut mb">Grob genügt. Ein Tipp auf eine Zahl trägt die Stunden ein.</p>${l.slice(0,200).map(y=>h`<div class="st-os" style="${P.col(y.x)}"><span class="st-ot"><button type="button" class="ti" data-ed="${y.id}">${P.brk(y.x.t)}</button><small>${ort(y.x)}</small></span><span class="st-oh" role="group" aria-label="Stunden für ${y.x.t}">${HS.map(n=>h`<button type="button" class="b klein" data-act="st.std" data-id="${y.id}" data-w="${n}"${rwAus()}>${n===.5?'½':n}</button>`)}<input class="f" type="number" min="0" step="0.5" inputmode="decimal" placeholder="h" aria-label="Eigene Stundenzahl für ${y.x.t}" data-f="h" data-id="${y.id}"${rwAus()}></span></div>`)}${l.length>200?h`<p class="mut mt">Die ersten 200 von ${l.length}.</p>`:''}`:h`<p>Jeder offene Schritt hat eine Schätzung.</p>`}});act('st.ohne',ohneBlatt);
act('st.std',b=>{const z=b.closest('.st-os'),n=(z?.nextElementSibling||z?.previousElementSibling)?.querySelector('[data-id]')?.dataset.id;if(n)fokNach(()=>$(`dialog[open] ${fokEsc('st.std',n)}[data-w="${+b.dataset.w}"]`));P.patch(b.dataset.id,{h:+b.dataset.w},'Stunden eingetragen')});

/* Vorschau: Zeilen mit Haken. Gespeichert wird erst beim Übernehmen, alles zusammen in einem Schritt zum Rückgängigmachen.
   zeilen [{aend:[[Schlüssel,{Feld:Wert}],...], an, gr Gruppe, t Titel, unter, alt, neu, warn, x Eintrag}] */
function vorschau({title,text='',zeilen,ok='Übernehmen',label=n=>pl(n,'Änderung','Änderungen')+' übernommen',kopf=['Bisher','Neu'],leer='Hier gibt es nichts zu ändern.',breit,danach,dazu=''}){
 const an=new Set(zeilen.map((z,i)=>z.an===false?-1:i).filter(i=>i>=0)),gr=[...new Set(zeilen.map(z=>z.gr||''))];
 const zahl=()=>an.size?`${ok} (${an.size})`:ok;
 const b=sheet({title,wide:true,html:h`${text?h`<p class="mb">${text}</p>`:''}${zeilen.length?gr.map((g,k)=>{const l=zeilen.map((z,i)=>[z,i]).filter(([z])=>(z.gr||'')===g);return h`<section class="st-vg${breit?' st-vb':''}">${g||l.length>3?h`<div class="row zw"><h3>${g||pl(l.length,'Änderung','Änderungen')}</h3>${l.length>2?h`<span class="row"><button type="button" class="lnk" data-act="st.vall" data-g="${k}" data-w="1">Alle wählen</button><button type="button" class="lnk" data-act="st.vall" data-g="${k}" data-w="0">Keine</button></span>`:''}</div>`:''}
  <div class="st-vk" aria-hidden="true"><span></span><span></span><span>${kopf[0]}</span><span>${kopf[1]}</span></div>${l.map(([z,i])=>h`<label class="st-vz"${z.x?h` style="${P.col(z.x)}"`:''}><span class="ck"><input type="checkbox" data-chg="st.vz" data-i="${i}" data-g="${k}"${an.has(i)?h` checked`:''}></span><span class="st-vt">${z.t}${z.unter?h`<small>${z.unter}</small>`:''}${z.warn?h`<small class="late">${z.warn}</small>`:''}</span><span class="st-va"><i>${kopf[0]}: </i>${z.alt}</span><span class="st-vn"><i>${kopf[1]}: </i>${z.neu}</span></label>`)}</section>`}):h`<p>${leer}</p>`}
  <div class="row mt st-vf">${zeilen.length?h`<button type="button" class="b pri" data-act="st.vok"${an.size?'':h` disabled`}>${zahl()}</button>`:''}${dazu}<button type="button" class="b" data-act="blatt.zu">${zeilen.length?'Abbrechen':'Schließen'}</button></div>`});
 const knopf=()=>{const k=$('[data-act="st.vok"]',b.el);k.textContent=zahl();k.disabled=!an.size};
 b.el.vor={setz(i,w){w?an.add(i):an.delete(i);knopf()},alle(g,w){for(const e of $$(`[data-chg="st.vz"][data-g="${+g}"]`,b.el)){e.checked=w;w?an.add(+e.dataset.i):an.delete(+e.dataset.i)}knopf()},ok(){
  const l=zeilen.filter((_,i)=>an.has(i)),m=new Map();for(const z of l)for(const[k,p]of z.aend||[])m.set(k,{...(m.get(k)||{}),...p});
  const ops=[...m].flatMap(([k,p])=>k.includes('/')?[[k,{...(rec(k)||{}),...p}]]:it(k)?[[k,{...it(k),...p}]]:[]);b.close();const n=l.length;if(ops.length)save(ops,label(n,l));danach?.(l,ops.length)}};
 return b}
chg('st.vz',e=>e.closest('dialog').vor.setz(+e.dataset.i,e.checked));
act('st.vall',b=>b.closest('dialog').vor.alle(b.dataset.g,b.dataset.w==='1'));
act('st.vok',b=>b.closest('dialog').vor.ok());
/* Zeile einer Vorschau für einen neuen Termin. Der Beginn wandert mit, wenn es einen gibt. o.mit(a): Etappe oder Ziel a wächst mit, eine Warnung wäre falsch. */
const terminZeile=(x,e,o={})=>{const p={e};if(o.s!==undefined)p.s=o.s;else if(x.s)p.s=x.e&&x.s<=x.e?addD(x.s,diffD(x.e,e)):x.s>e?e:x.s;
 const grz=anc(x).find(a=>a.e&&e>a.e&&!(x.e>a.e)&&!o.mit?.(a));
 return{x,t:x.t,unter:ort(x),alt:x.e?fD(x.e):'kein Termin',neu:p.s&&p.s!==x.s&&o.s!==undefined?`${fD(p.s)} bis ${fD(e)}`:fD(e),aend:[[x.id,p]],warn:grz?`Das liegt nach dem Ende von „${grz.t}“ am ${fD(grz.e)}${grz.fix?', und das steht fest':''}.`:''}};

/* Ein Schritt als Zeile mit Haken, rechts eine Zahl und darunter der Termin */
const zeile=(x,wert)=>P.row(x,{wo:true,due:false,nach:h`<span class="st-re"><b>${wert}</b>${x.e?h`<small class="${late(x)?'late':''}">${late(x)?'überfällig, ':''}${fD(x.e)}</small>`:''}</span>`});
/* Zustandswort mit Farbe. Das Wort trägt die Aussage, die Farbe hilft nur. */
const mark=(t,art,tip)=>h`<span class="mk${art==='gut'?' gutt':art==='schlecht'?' warnt':''}"${tip?h` data-tip="${tip}"`:''}>${t}</span>`;
const mehr=(key,titel,inhalt,offen)=>h`<details class="mt" data-auf="${key}"${P.auf(key,offen)}><summary>${titel}</summary>${inhalt}</details>`;
/* Verweis in eine andere Ansicht dieses Moduls, nur wenn sie an ist */
const hin=(f,v,t,kl='b klein')=>on(f)?h`<button type="button" class="${kl}" data-v="${v}">${t}</button>`:'';
const keinPlan=()=>P.empty(P.items().length?'Es gibt keinen offenen Schritt. Lege in einem Ziel einen Schritt an, dann rechnet der Planer damit.':'Dein Plan ist noch leer. Lege ein Ziel und darin ein paar Schritte an, dann rechnet der Planer damit.',h`<div class="row"><button type="button" class="b pri" data-act="st.neu"${rwAus()}>${P.items().length?'Neuer Eintrag':'Erstes Ziel anlegen'}</button>${P.items().length?h`<button type="button" class="b" data-v="ziele">Ziele ansehen</button>`:''}</div>`);
act('st.neu',()=>P.erstes());

/* ==================== Termincheck ==================== */
/* Alle Schritte mit Termin nach Termin sortiert, Stunden aufaddiert, dagegen die Stunden bis zu diesem Tag.
   Früheste Frist zuerst hält die größte Verspätung so klein wie möglich: Was hier fehlt, fehlt bei jeder Reihenfolge.
   Reicht es insgesamt, kann es trotzdem klemmen, weil Schritte erst ab einem eingetragenen Tag beginnen dürfen. Das findet luecke. */
const check=()=>memo('st-check',()=>{
 const{l,y,v,r}=grund(),kum=kumul(),mit=[],ohneT=[],p=[];y.forEach((s,i)=>v.fd[i]<Infinity?mit.push({s,i,f:Math.min(LANG-1,Math.floor(v.fd[i])),h:l[i].h}):ohneT.push(s));mit.sort((a,b)=>v.fd[a.i]-v.fd[b.i]||a.i-b.i);
 let bed=0;for(const z of mit){bed+=z.h;let q=p[p.length-1];if(!q||q.d!==z.f)p.push(q={d:z.f,l:[],hat:kum[z.f+1]});q.l.push(z);q.bed=bed;q.luft=q.hat-bed;q.q=q.hat>0?bed/q.hat:bed>0?9:0}
 const spaet=mit.map(z=>({...z,E:r.E[z.i],tage:Math.min(LANG,r.E[z.i])-Math.floor(l[z.i].fd)})).filter(z=>z.tage>0),fehlt=p.length?Math.max(0,-Math.min(...p.map(q=>q.luft))):0,mq=p.length?Math.max(...p.map(q=>q.q)):0;
 const eng=!p.length?null:fehlt>SPIEL?p.reduce((a,b)=>b.luft<a.luft?b:a):p.reduce((a,b)=>b.q>a.q?b:a),ueber=y.filter(s=>s.e!==null&&s.e<0),g=eng&&!(fehlt>SPIEL)?luecke(v,kum):null,lu=g&&g.h>SPIEL?g:null;
 return{p,mit,ohneT,spaet,fehlt:fehlt>SPIEL?fehlt:0,mq,eng,lu,ueber,art:!eng?'leer':fehlt>SPIEL?'fehlt':lu?'beginn':mq>=.9?'knapp':'passt',max:spaet.length?Math.max(...spaet.map(z=>z.tage)):0,nie:spaet.some(z=>r.E[z.i]>=LANG),voll:volleMonate(lastJetzt())}});
/* Reicht die Zeit bis zu diesem Tag, wenn alles davor Fällige auch fertig werden soll? */
const bisDahin=d=>{const p=check().p,k=kumul();let q=null;for(const z of p){if(z.d>d)break;q=z}const hat=k[clamp(Math.max(d,6),0,LANG-1)+1],bed=q?q.bed:0;return{hat,bed,luft:hat-bed,q:hat>0?bed/hat:bed>0?9:0}};
const reicht=z=>z.luft<-SPIEL?[`${std(-z.luft)} fehlen`,'schlecht']:z.q>=.9?['knapp','']:['reicht','gut'];
/* Zeitkonto: gebrauchte gegen vorhandene Stunden in einem Balken. Was über die Marke hinausgeht, fehlt. */
const konto=(bed,hat,text)=>{const m=Math.max(bed,hat,.01),a=Math.min(bed,hat)/m*100,f=Math.max(0,bed-hat)/m*100;return h`<div class="st-ko" role="img" aria-label="${text||`${stdT(bed)} gebraucht, ${stdT(hat)} verfügbar`}"><i style="width:${Math.round(a*10)/10}%"></i>${f>.2?h`<em style="width:${Math.round(f*10)/10}%"></em>`:''}<u style="left:${Math.round(hat/m*1000)/10}%"></u></div>`};
const URT={leer:'Noch kein Termin, gegen den sich rechnen lässt.',fehlt:'Es passt nicht alles.',beginn:'Die Stunden reichen, aber manches beginnt zu spät.',knapp:'Es passt, aber knapp.',passt:'Es passt alles.'};
function urteil(){
 const c=check(),e=c.eng,l=c.lu;if(!e)return h`${pl(c.ohneT.length,'offener Schritt hat','offene Schritte haben')} keinen Termin.`;const d=fD(tg(e.d));
 return c.art==='fehlt'&&keineStd()?h`Bis zum ${d} brauchst du ${stdT(e.bed)}, vorgesehen sind keine.`
 :c.art==='fehlt'?h`Bis zum ${d} brauchst du ${stdT(e.bed)} und hast ${stdT(e.hat)}. Es fehlen <b class="late">${stdT(c.fehlt)}</b>${c.max?h`, das sind ${c.nie?'mehr als':'bis zu'} ${dau(c.max)} Verspätung`:''}. Daran ändert auch eine andere Reihenfolge nichts.`
 :l?h`Vom ${fD(tg(l.a))} bis zum ${fD(tg(l.b))} brauchst du ${stdT(l.bed)} und hast ${stdT(l.hat)}. Davor wäre noch Zeit, aber der eingetragene Beginn lässt sie nicht zu.`
 :h`Am engsten ist es bis zum ${d}: ${fP(e.q*100)} deiner Stunden sind bis dahin verplant, ${stdT(Math.max(0,e.luft))} bleiben frei.`}
/* Das Zeitkonto zum Urteil */
const urKonto=c=>c.eng?konto((c.lu||c.eng).bed,(c.lu||c.eng).hat):'';
/* Etappen und Ziele, die für neue Termine zu früh aufhören, wachsen mit. Feste bleiben. ende(a): ihr Ende ohne diese Änderung. */
const elternZeilen=(neu,ende=a=>a.e)=>{const m=new Map();for(const[id,e]of neu){const x=it(id);if(x)for(const a of anc(x))if(a.e&&!a.fix&&e>ende(a)&&e>(m.get(a.id)||''))m.set(a.id,e)}return[...m].map(([id,e])=>{const a=it(id);return{x:a,t:a.t,unter:a.p?ort(a):'Ziel',alt:fD(a.e),neu:fD(e),aend:[[id,{e}]],gr:'Etappen und Ziele, die mitwachsen'}})};
/* Auf den Sonntag der Woche gerundet: Mit wenigen Stunden je Woche ist ein Plan nach Wochen ehrlicher als nach Tagen */
const wochenende=d=>{const n=lage().t0+d;return d+6-(n+3)%7};
/* Gerundet wird nie so weit, dass erst dadurch jemand warten muss (m) oder das Ende einer Etappe oder eines Ziels reißt. w: Tage, um die ein Szenario diese Enden verschiebt */
const runde=(E,x,m=Infinity,w=0)=>{for(const a of anc(x))if(a.e){const d=nr(a.e)-lage().t0+(a.fix?0:w);if(d>=E)m=Math.min(m,d)}return Math.min(LANG-1,wochenende(E),Math.max(E,m))};
/* Wer wartet auf Schritt i? Verweise über ganze Etappen sind aufgelöst. */
const nachfolger=(v,n)=>{const f=i=>v.nach[i].flatMap(j=>j<n?[j]:f(j));return f};
/* Neue Termine für alles, was mit diesen Aufgaben (aus aufgaben) und Stunden nicht zu halten ist. Beginnt ein anderer, bevor sein Vorgänger jetzt fertig wird, rückt sein Beginn mit.
   Schritte ohne eigenen Termin schieben ihre Etappe oder ihr Ziel. ver(Ziel-ID): Tage, um die ein Szenario das Ziel verschiebt.
   Ergebnis: Zeilen für die Vorschau, zum Schluss Etappen und Ziele, die mitwachsen. */
function nachziehen({l:l0,y},kap,reihe='frist',ver=()=>0){
 const n=y.length,l=l0.slice(),zi=lage().ziele,wo=y.map(s=>ver(zi[s.z].id));let q;
 for(let mal=0;mal<6;mal++){const v=ruest(l,kap,reihe),r=lauf(v),nf=nachfolger(v,n);
  q=y.map((s,i)=>{const fest=!!s.x.fix&&s.e!==null,w=fest?0:wo[i],b=s.s!==null&&!(s.e!==null&&s.s>s.e)?s.s+w:null;
   return{x:s.x,fest,eig:s.e!==null,e:s.e===null?null:s.e+w,b,nb:b,S:r.S[i],E:r.E[i],spaet:!fest&&r.E[i]<LANG&&r.E[i]>Math.floor(l[i].fd),lauf:s.x.st==='laeuft'}});
  for(let k=v.o.length;k--;){const i=v.o[k],a=q[i];if(a?.spaet)a.e=runde(a.E,a.x,Math.min(Infinity,...nf(i).map(j=>q[j].b!==null&&!q[j].lauf?q[j].b:q[j].e??Infinity)),wo[i])}
  for(const i of v.o){const a=q[i];if(a?.spaet)for(const j of nf(i)){const c=q[j];if(c.b!==null&&!c.fest&&!c.lauf&&c.nb<a.e)c.nb=c.e===null?a.e:Math.min(a.e,c.e)}}
  /* Der Beginn von Etappe oder Ziel zählt nicht, solange er nach dem Termin liegt. Passt er zum neuen Termin, gilt er wieder. Dann noch einmal rechnen. */
  let neu=false;q.forEach((a,i)=>{const b=y[i].es===null?-1:y[i].es+wo[i];if(a.spaet&&a.eig&&a.b===null&&!a.lauf&&a.e>=b&&l[i].fr<b){l[i]={...l[i],fr:b};neu=true}});if(!neu)break}
 const zl=q.filter(a=>a.spaet&&a.eig||a.nb!==a.b).map(a=>{const{x}=a,neu=a.spaet&&a.eig,e=neu?tg(a.e):'',b=tg(neu?Math.min(a.nb??a.S,a.e):a.nb);
  return neu?terminZeile(x,e,{...(x.s?{s:b}:{}),mit:c=>!c.fix}):{x,t:x.t,unter:ort(x),alt:`Beginn ${fD(x.s)}`,neu:`Beginn ${fD(b)}`,aend:[[x.id,{s:b}]]}});
 const erg=[...zl.sort((a,b)=>(a.x.e||a.x.s).localeCompare(b.x.e||b.x.s)),...elternZeilen(q.filter(a=>a.spaet).map(a=>[a.x.id,tg(a.e)]),a=>addD(a.e,ver(root(a).id)))];
 /* Was in zehn Jahren nicht fertig wird, bekommt keinen Vorschlag. nie zählt diese Schritte. */
 erg.nie=q.filter(a=>!a.fest&&a.E>=LANG).length;return erg}
const nieT=n=>n?` ${pl(n,'Schritt wird','Schritte werden')} so in zehn Jahren nicht fertig und ${n===1?'fehlt':'fehlen'} hier. Kürze ${n===1?'ihn':'sie'} oder stelle ${n===1?'ihn':'sie'} zurück, sonst ${n===1?'drängt er':'drängen sie'} sich danach vor.`:'';
act('st.spaeter',()=>{const zl=nachziehen(grund(),kapaz());vorschau({title:'Spätere Termine',text:`So spät werden diese Schritte mit deinen Stunden fertig, wenn immer der früheste Termin zuerst drankommt. Mit keiner anderen Reihenfolge wird die größte Verspätung kleiner. Gerundet ist auf das Ende der Woche.${nieT(zl.nie)}`,zeilen:zl,label:n=>pl(n,'Termin','Termine')+' verschoben',leer:zl.nie?'Für die übrigen muss sich nichts ändern.':'Kein Termin muss sich ändern, oder die betroffenen stehen fest.'})});
/* Wer erst nach seinem spätesten Beginn anfangen darf, reißt einen Termin. Vorschlag ist genau dieser späteste Beginn, auch für Etappe und Ziel. */
act('st.frueher',()=>{
 const g=grund(),zl=[],el=new Map(),zeil=(x,b,gr)=>({x,t:x.t,unter:x.p?ort(x):'Ziel',alt:`Beginn ${fD(x.s)}`,neu:`Beginn ${fD(b)}`,aend:[[x.id,{s:b}]],gr}),eig=s=>s.s!==null&&!(s.e!==null&&s.s>s.e);
 const ab=g.y.map((s,i)=>g.l[i].fest||s.x.st==='laeuft'||isNaN(g.q.LS[i])?null:Math.max(0,Math.floor(g.q.LS[i])));
 g.y.forEach((s,i)=>{if(ab[i]===null||g.l[i].fh<=ab[i])return;const b=tg(ab[i]);if(eig(s))zl.push(zeil(s.x,b));for(const a of anc(s.x))if(a.s>b&&!a.fix&&!(el.get(a.id)<=b))el.set(a.id,b)});
 /* Ein Beginn von Etappe oder Ziel zählt nicht, solange er nach dem Termin des Schritts liegt. Rückt er vor, kann er wieder gelten, auch der einer anderen Ebene. Darum so lange, bis sich nichts mehr ändert. */
 for(let mal=0,neu=true;neu&&mal<50;mal++){neu=false;g.y.forEach((s,i)=>{if(ab[i]===null||ab[i]>=LANG||eig(s))return;const l=anc(s.x).map(a=>[a,el.get(a.id)||a.s]).filter(([,b])=>b),b=tg(ab[i]),es=l.reduce((m,[,c])=>c>m?c:m,'');if(es<=b||s.e!==null&&es>tg(Math.max(0,s.e)))return;for(const[a,c]of l)if(c>b&&!a.fix){el.set(a.id,b);neu=true}})}
 vorschau({title:'Früher anfangen',text:'Der späteste Beginn, bei dem noch jeder Termin hält. Vorher anfangen geht immer.',zeilen:[...zl.sort((a,b)=>a.x.s.localeCompare(b.x.s)),...[...el].map(([i,b])=>zeil(it(i),b,'Etappen und Ziele, die mit früher beginnen'))],label:n=>`${n} Mal Beginn vorgezogen`,leer:'Kein Beginn lässt sich vorziehen: Die betroffenen Termine stehen fest.'})});
/* Größte Schritte bis zum engsten Termin, Stunden direkt änderbar. Die Reihenfolge bleibt, solange das Blatt offen ist, sonst springt die Zeile beim Eintragen weg. */
act('st.gross',()=>{const e0=check().eng,ids=e0?check().mit.filter(z=>z.f<=e0.d).sort((a,b)=>b.h-a.h).slice(0,15).map(z=>z.s.id):[];sheet({title:'Weniger Aufwand',wide:true,html:()=>{const c=check(),e=c.eng;if(!e)return h`<p>Kein Schritt mit Termin.</p>`;const von=new Map(c.mit.map(z=>[z.s.id,z])),l=ids.map((i,n)=>[von.get(i),n]).filter(([z])=>z);
 return h`<p class="mb">${c.fehlt?h`Bis zum ${fD(tg(e.d))} fehlen <b>${stdT(c.fehlt)}</b>.`:h`Bis zum ${fD(tg(e.d))} reicht die Zeit, ${stdT(Math.max(0,e.luft))} bleiben frei.`} Das sind die größten Schritte davor. Was kannst du kleiner machen, teilen oder weglassen?</p>${l.map(([{s},n])=>h`<div class="st-gz" style="${P.col(s.x)}"><span class="pt"></span><span class="st-ot"><button type="button" class="ti" data-ed="${s.id}">${P.brk(s.x.t)}</button><small>${[ort(s.x),s.h<s.voll-.05&&`noch ${std(s.h)}`].filter(Boolean).join(', ')}</small></span><span class="due">${s.x.e?fD(s.x.e):''}</span><label class="st-hi"><span class="vh">Stunden für ${s.x.t}</span><input class="f" id="st-g-${n}" type="number" min="0" step="0.5" inputmode="decimal" value="${s.x.h||''}" placeholder="${fN(s.h)}" data-f="h" data-id="${s.id}"${rwAus()}> h</label></div>`)}`}})});
/* Schritte bis zu einem Tag */
act('st.bis',b=>{const d=clamp(Math.round(+b.dataset.d)||0,0,LANG-1);sheet({title:'Bis zum '+fD(tg(d)),wide:true,html:()=>{const z=bisDahin(d),l=check().mit.filter(m=>m.f<=d);return h`<p class="mb">${stdT(z.bed)} gebraucht, ${stdT(z.hat)} verfügbar, ${z.luft<-SPIEL?h`<b class="late">${stdT(-z.luft)} fehlen</b>`:h`${stdT(Math.max(0,z.luft))} bleiben frei`}.</p>${konto(z.bed,z.hat)}<div class="mt">${l.slice(-150).reverse().map(m=>zeile(m.s.x,std(m.h)+(m.s.ohne?' angenommen':'')))}${l.length>150?h`<p class="mut mt">Die letzten 150 von ${l.length}.</p>`:''}</div>`}})});

/* Ginge mit diesen Hebeln jeder Termin auf? Dieselbe Rechnung wie oben, nur mit anderen Stunden oder ohne ein Ziel */
const gehtAuf=(z,spiel=SPIEL)=>{const k=kapSz(z),v=ruest(aufgaben(z,true).l,k);return luecke(v,summe(k)).h<=spiel};
const hilfe=()=>memo('st-hi',()=>{
 const c=check(),L=lage(),f=n=>gehtAuf({...LEER,std:n/2},1e-6);
 /* Kleinste Stundenzahl je Woche in halben Stunden, mit der alles genau aufgeht, höchstens 80. Die jetzige reicht nicht, sonst fragt niemand. 0 heißt: auch 80 nicht. */
 let a=Math.floor(woche()*2),b=160,W=0;if(a<b&&f(b)){while(b-a>1){const m=a+b>>1;if(f(m))b=m;else a=m}W=b/2}
 /* Das kleinste Ziel, ohne das alles aufgeht */
 const je=new Map();for(const z of c.mit)if(z.f<=c.eng.d)je.set(z.s.z,(je.get(z.s.z)||0)+z.h);const zl=[...je].map(([i,h])=>({g:L.ziele[i],h})).sort((p,q)=>q.h-p.h);
 return{W,zl,ohne:c.fehlt&&zl.length>1?zl.filter(z=>z.h>=c.fehlt-SPIEL).slice(-8).reverse().find(z=>gehtAuf({...LEER,park:[z.g.id]})):null}});
const helfer=c=>{
 const e=c.eng,{W,zl,ohne}=hilfe(),karten=[];
 if(c.lu)karten.push(h`<section class="tafel"><h3>Früher anfangen</h3><p>Vor dem ${fD(tg(c.lu.a))} ist noch Zeit frei. Rückt der Beginn weit genug vor, hält jeder Termin.</p><button type="button" class="b klein mt" data-act="st.frueher"${rwAus()}>Früheren Beginn ansehen</button></section>`);
 karten.push(h`<section class="tafel"><h3>Mehr Stunden</h3><p>${W?keineStd()?h`<b>${stdT(W)}</b> je Woche reichen für alle Termine.`:h`<b>${stdT(W)}</b> statt ${fN(woche())} je Woche reichen für alle Termine${W>woche()*1.6?', das ist sehr viel mehr':''}.`:'Mit mehr Stunden allein geht es nicht auf, auch mit 80 je Woche nicht.'}</p>${!W?'':on('szenarien')?h`<button type="button" class="b klein mt" data-act="st.sz" data-k="std" data-w="${W}">Durchspielen</button>`:einfach()?h`<button type="button" class="b klein mt" data-act="st.ann">Stunden ändern</button>`:stdOrt()?h`<div class="mt">${stdKnopf(' klein')}</div>`:''}</section>`);
 if(!keineStd()){if(c.spaet.length)karten.push(h`<section class="tafel"><h3>Spätere Termine</h3><p><b>${pl(c.spaet.length,'Schritt endet','Schritte enden')}</b> nach ${c.spaet.length===1?'seinem':'ihrem'} Termin, ${c.spaet.length===1?'':'im schlimmsten Fall '}${c.nie?'mehr als ':''}${dau(c.max)}${c.spaet.length===1?' später':''}.</p><button type="button" class="b klein mt" data-act="st.spaeter"${rwAus()}>Neue Termine ansehen</button></section>`);
 if(c.fehlt){karten.push(h`<section class="tafel"><h3>Weniger Aufwand</h3><p><b>${stdT(c.fehlt)}</b> weniger bis zum ${fD(tg(e.d))}, etwa durch kleinere oder weggelassene Schritte.</p><button type="button" class="b klein mt" data-act="st.gross">Größte Schritte ansehen</button></section>`);
  const z=ohne||zl[0];if(z&&zl.length>1&&on('szenarien'))karten.push(h`<section class="tafel"><h3>Ein Ziel zurückstellen</h3><p>„${z.g.x.t}“ braucht bis dahin <b>${stdT(z.h)}</b>${ohne?'. Ohne dieses Ziel geht es auf.':', mehr als jedes andere Ziel. Allein reicht das aber nicht.'}</p><button type="button" class="b klein mt" data-act="st.sz" data-k="park" data-w="${z.g.id}">Durchspielen</button></section>`)}}
 return h`<h3 class="st-h">Was hilft</h3><div class="karten st-ka">${karten}</div>`};
function kontoBild(c){
 const e=c.eng,letzt=c.p[c.p.length-1].d,bis=Math.min(letzt,Math.max(e.d+42,182)),n=Math.min(40,Math.max(8,Math.ceil(bis/7))),k=kumul(),x=[],hat=[],bed=[];
 for(let i=0;i<=n;i++){const d=Math.round(bis*i/n);x.push(d);hat.push(Math.round(k[Math.max(d,6)+1]*10)/10);let b=0;for(const q of c.p){if(q.d>d)break;b=q.bed}bed.push(Math.round(b*10)/10)}
 return h`<h3 class="st-h">Gebraucht und verfügbar</h3><p class="mut mb">Solange die Linie „gebraucht“ unter „verfügbar“ bleibt, reicht deine Zeit${c.lu?' im Ganzen. Ein eingetragener Beginn ist in diesem Bild nicht berücksichtigt':''}${bis<letzt?`. Gezeigt ist die Zeit bis ${P.fMon(tg(bis))}, danach wird es nicht enger`:''}.</p>${P.chart.line({id:'st-konto',x:x.map(d=>fDk(tg(d))+(bis>300?tg(d).slice(2,4):'')),series:[{name:'gebraucht',color:'var(--act)',v:bed},{name:'verfügbar',color:'var(--mut)',v:hat}],fmt:std,label:'Gebrauchte und verfügbare Stunden, aufaddiert ab heute',h:200,kopf:'Bis'})}`}
/* Je Monat der engste Termin */
const engTab=c=>{const m=new Map();for(const q of c.p){const k=tg(q.d).slice(0,7),a=m.get(k);if(!a||q.q>a.q)m.set(k,q)}const l=[...m].slice(0,S.stEng?60:12);
 return h`<h3 class="st-h">Der engste Termin je Monat</h3><div class="scroll"><table class="tb st-tb st-mt"><thead><tr><th>Monat</th><th>Bis zum</th><th>Gebraucht</th><th>Verfügbar</th><th>Frei</th><th><span class="vh">Als Balken</span></th></tr></thead><tbody>${l.map(([k,q])=>h`<tr${q===c.eng?h` class="st-hv"`:''}><th>${P.fMon(k+'-01')}</th><td data-l="Bis zum"><button type="button" class="lnk" data-act="st.bis" data-d="${q.d}">${fDk(tg(q.d))}</button></td><td data-l="Gebraucht">${std(q.bed)}</td><td data-l="Verfügbar">${std(q.hat)}</td><td data-l="Frei">${q.luft<-SPIEL?h`<span class="late">−${std(-q.luft)}</span>`:std(Math.max(0,q.luft))}</td><td>${konto(q.bed,q.hat)}</td></tr>`)}</tbody></table></div>${m.size>12?h`<button type="button" class="b klein mt" data-act="st.eng">${S.stEng?'Weniger zeigen':`Alle ${m.size} Monate zeigen`}</button>`:''}`};
act('st.eng',()=>{S.stEng=!S.stEng;keep();later()});
view({id:'termincheck',fn:'termincheck',gr:G,name:'Termincheck',html(){
 const L=lage(),kopf=h`<div class="kopf"><h2>Termincheck</h2>${L.l.length?h`<div class="row">${hin('szenarien','szenarien','Was wäre wenn','b')}</div>`:''}</div>`;if(!L.l.length)return h`${kopf}${keinPlan()}`;
 const c=check(),e=c.eng,uh=sum(c.ueber,s=>s.h),oh=sum(c.ohneT,s=>s.h);
 return h`${kopf}<section class="st-ur ${c.fehlt||c.lu?'schlecht':c.art==='passt'?'gut':''}"><p class="st-gr">${URT[c.art]}</p>${urKonto(c)}${e?h`<div class="st-kl"><span>${stdT((c.lu||e).bed)} gebraucht</span><span>${stdT((c.lu||e).hat)} verfügbar ${c.lu?h`vom ${fDk(tg(c.lu.a))} bis ${fD(tg(c.lu.b))}`:h`bis ${fD(tg(e.d))}`}</span></div>`:''}<p>${urteil()}</p></section>
 ${satz({nach:c.ueber.length?`Überfälliges holst du in ${pl(opt('termincheck.aufholen'),'Woche','Wochen')} nach.`:''})}
 ${c.fehlt||c.lu?helfer(c):''}
 ${c.voll.length||c.ueber.length||c.ohneT.length?h`<div class="karten mt">
 ${c.voll.length?h`<section class="tafel"><h3>${c.voll.length===1?'Ein Monat ist zu voll':`${wort(c.voll.length)[0].toUpperCase()+wort(c.voll.length).slice(1)} Monate sind zu voll`}</h3><p>${c.voll.slice(0,4).map(z=>z.t).join(', ')}${c.voll.length>4?` und ${c.voll.length-4} weitere`:''}. ${c.art==='fehlt'?'':'Das geht nur auf, wenn du dafür früher anfängst.'}</p><div class="row mt">${hin('auslastung','auslastung','Auslastung ansehen')}${on('glaetten')?h`<button type="button" class="b klein" data-act="st.glatt"${rwAus()}>Glätten</button>`:''}</div></section>`:''}
 ${c.ueber.length?h`<section class="tafel"><h3>Überfällig</h3><p>${pl(c.ueber.length,'Schritt ist','Schritte sind')} überfällig, ${c.ueber.length>1?'zusammen ':''}${stdT(uh)}.</p><div class="row mt">${on('autoplan')?h`<button type="button" class="b klein" data-act="st.apfehlt">Neu einplanen</button>`:''}</div></section>`:''}
 ${c.ohneT.length?h`<section class="tafel"><h3>Ohne Termin</h3><p>${pl(c.ohneT.length,'Schritt hat','Schritte haben')} keinen Termin, auch nicht über Etappe oder Ziel, ${c.ohneT.length>1?'zusammen ':''}${stdT(oh)}. In der Rechnung oben fehlen sie.</p><div class="row mt">${on('autoplan')?h`<button type="button" class="b klein" data-act="st.apfehlt">Einplanen</button>`:''}</div></section>`:''}</div>`:''}
 ${on('kritisch')?kritTeil():''}${on('rueckwaerts')?rueckTeil():''}
 ${e?h`${kontoBild(c)}${engTab(c)}`:''}
 ${mehr('st-ch','So wird gerechnet',h`<div class="st-tx"><p>Alle offenen Schritte werden nach ihrem Termin sortiert, über alle Ziele hinweg. Hat ein Schritt keinen eigenen Termin, gilt der seiner Etappe oder seines Ziels. Muss ein anderer auf ihn warten, gilt dessen Termin, falls er früher ist.</p><p>Dann werden die Stunden aufaddiert und an jedem Termin mit den Stunden verglichen, die du bis dahin hast. Die nächsten sieben Tage zählen als ganze Woche, weil du deine Stunden darin frei verteilen kannst.</p><p>Der früheste Termin zuerst ist die beste Reihenfolge, wenn die größte Verspätung klein bleiben soll. Darum heißt „Es passt nicht alles“ wirklich: Etwas muss sich ändern.</p><p>Ein eingetragener Beginn gilt, auch der von Etappe und Ziel: Vorher wird an diesen Schritten nicht gearbeitet, selbst wenn Zeit wäre.</p>${on('kritisch')?h`<p>Der Puffer eines Schritts ist die Zeit zwischen „frühestens fertig“, wenn du sofort und nach Termin arbeitest, und „spätestens fertig“, damit er und alles danach noch rechtzeitig ist.</p>`:''}</div>`)}`}});
/* Einen Hebel im Szenario voreinstellen und hinspringen */
act('st.sz',b=>{const z=szNeu(),{k,w}=b.dataset;if(k==='std')z.std=+w;else if(k==='auf')z.auf=+w;else if(k==='sp')z.sp=+w;else if(k==='park')z.park=[w];szSetz(z,'');b.closest('dialog')?.close();P.go('szenarien')});
P.slot('uebersicht','termincheck',()=>{const L=lage();if(!L.l.length)return'';const c=check(),e=c.eng;return h`<section class="tafel"><h3>Termincheck</h3><p><b>${URT[c.art]}</b></p>${urKonto(c)}<p class="mut mb">${urteil()}</p><button type="button" class="b klein" data-v="termincheck">Termincheck öffnen</button></section>`});

/* ==================== Was wäre wenn ==================== */
const szNeu=()=>({std:0,auf:100,sp:0,park:[],da:[],ver:{},rei:[]});
const stdMax=()=>Math.max(40,Math.ceil(woche()*1.6/5)*5);
/* Hebel aus dem Gerätespeicher oder einem Datensatz: nur Bekanntes, nur in Grenzen, immer in derselben Form */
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
const zt=id=>it(id)?`„${it(id).t}“`:'ein Ziel',liste=l=>l.length>3?`${l.length} Ziele`:l.map(zt).join(', ').replace(/, ([^,]*)$/,' und $1');
/* Hebel in Worten */
const worte=z=>[z.std&&`${fN(z.std)} statt ${fN(woche())} Stunden je Woche`,z.auf!==100&&`${z.auf>100?`${z.auf-100} % mehr`:`${100-z.auf} % weniger`} Aufwand`,z.sp&&`Start in ${pl(z.sp,'Woche','Wochen')}`,z.park.length&&`${liste(z.park)} zurückgestellt`,z.da.length&&`${liste(z.da)} dazugenommen`,Object.keys(z.ver).length&&`${liste(Object.keys(z.ver))} verschoben`,z.rei.length&&'eigene Reihenfolge der Ziele'].filter(Boolean);

const knapp=n=>dau(n).replace(/ (Tage?|Wochen?|Monate?|Jahre)$/,(_,x)=>' '+{T:'Tg',W:'Wo',M:'Mon',J:'J'}[x[0]]);
/* Kennzahlen: Wert, Unterschied zu jetzt und ob der besser oder schlechter ist */
function szWerte(r,b,neu){
 const u=(n,bessereRichtung,t,kurz)=>({t:!neu?'':!n?'wie jetzt':t(Math.abs(n),n>0),kurz:!neu||!n?'':(n>0?'+':'−')+kurz(Math.abs(n)),art:!n||!neu?'':n*bessereRichtung>0?'gut':'late'});
 const sp=r.mit-r.gut,spB=b.mit-b.gut,mehrW=(n,m)=>`${n} ${m?'mehr':'weniger'}`;
 return[{id:'gut',n:'Rechtzeitig',k:'Rechtzeitig',w:r.mit?h`${r.gut}<small> von ${r.mit}</small>`:'offen',tip:'So viele Ziele sind wahrscheinlich bis zu ihrem Wunschtermin fertig',...u(sp-spB,-1,(n,m)=>`${fN(n)} ${m?'mehr':'weniger'} zu spät`,n=>fN(n)+' zu spät')},
 {id:'max',n:'Größte Verspätung',k:'Verspätung',w:r.max?h`<s class="lg">${r.nie?'über ':''}${dau(r.max)}</s><s class="sm">${r.nie?'über ':''}${knapp(r.max)}</s>`:'keine',tip:'So weit nach seinem Wunschtermin endet das am stärksten verspätete Ziel',...u(Math.round(r.max)-Math.round(b.max),-1,(n,m)=>mehrW(dau(n),m),knapp)},
 {id:'ch',n:'Chance im Mittel',k:'Chance',w:r.ch===null?'offen':fP(r.ch),tip:'Durchschnitt der Chancen aller Ziele, ihren Wunschtermin zu halten',...u(r.ch===null||b.ch===null?0:Math.round(r.ch)-Math.round(b.ch),1,(n,m)=>mehrW(pl(n,'Punkt','Punkte'),m),n=>fN(n))},
 {id:'voll',n:'Zu volle Monate',k:'Volle Monate',w:String(r.voll.length),tip:'Monate, in denen nach deinen Terminen mehr Stunden anfallen, als du hast',...u(r.voll.length-b.voll.length,-1,(n,m)=>mehrW(fN(n),m),n=>fN(n))}]}
const szKpi=l=>l.map(k=>h`<div class="st-k" data-tip="${k.tip}"><span><s class="lg">${k.n}</s><s class="sm">${k.k}</s></span><b>${k.w}</b><em class="${k.art}"><s class="lg">${k.t}</s><s class="sm">${k.kurz||(k.t?'gleich':'')}</s></em></div>`);
/* Balken zum Wunschtermin: links früher, rechts zu spät, der Strich zeigt, wo das Ziel jetzt steht */
const szSkala=b=>clamp(Math.ceil(Math.max(12,...b.ziele.filter(g=>g.spaet).map(g=>g.dif/7*1.15))),12,52);
const szPos=(n,sk)=>Math.round((50+clamp(n/7/sk,-1,1)*50)*10)/10;
function balken(g,b,sk){
 if(!g||g.dif===null)return h`<i class="st-nm"></i>`;const p=szPos(g.dif,sk),q=b&&b.dif!==null&&Math.abs(b.dif-g.dif)>=1?szPos(b.dif,sk):null;
 return h`<i class="st-nm"></i><i class="st-ba ${g.spaet?'spaet':'frueh'}${Math.abs(g.dif)/7>sk?' lang':''}" style="left:${Math.min(50,p)}%;width:${Math.max(.8,Math.abs(p-50))}%"></i>${q!==null?h`<u style="left:${q}%"></u>`:''}`}
const zuTermin=g=>g.dif===null?'kein Wunschtermin':g.spaet?`${g.p50>=LANG?'über ':''}${dau(g.dif)} zu spät`:g.dif<-6?`${dau(g.dif)} Luft`:'gerade rechtzeitig';
const szText=(g,b)=>{if(!g)return h`<b class="mut">zurückgestellt</b>`;const n=b?g.p50-b.p50:0;return h`<b class="${g.dif===null?'':g.spaet?'late':'gut'}">${zuTermin(g)}</b><small>${fertigT(g.p50)}${g.ch===null?'':h`, Chance ${fP(g.ch)}`}${Math.abs(n)>=1?h`, <span class="${n<0?'gut':'late'}">${dau(n)} ${n<0?'früher':'später'} als jetzt</span>`:''}</small>`};
/* Feste Reihenfolge der Zeilen, damit beim Schieben nichts springt: das Dringendste nach jetzigem Stand oben */
function szZeilen(z){
 const b=rechne(),L=lage().ziele,von=b.von,da=L.filter(g=>g.off.length&&!g.park),s=g=>{const a=von.get(g.id);return!a||a.dif===null?-1e6+(a?a.p50/1e4:0):a.dif},l=[...da].sort((a,c)=>s(c)-s(a)||a.i-c.i);
 if(z.rei.length){const r=new Map(z.rei.map((i,k)=>[i,k]));l.sort((a,c)=>(r.get(a.id)??1e6)-(r.get(c.id)??1e6))}
 return[l,L.filter(g=>g.off.length&&g.park)]}

const HEB={std:{n:'Stunden je Woche',min:1,step:.5,aus:v=>fN(v),jetzt:()=>woche(),t:v=>v===woche()?'wie jetzt':`${fN(Math.abs(v-woche()))} ${v>woche()?'mehr':'weniger'} als jetzt`},
 auf:{n:'Aufwand',min:50,max:200,step:5,aus:v=>v+' %',jetzt:()=>100,t:v=>v===100?'wie geschätzt':v>100?`alles dauert ${v-100} % länger`:`du lässt ${100-v} % weg`},
 sp:{n:'Später anfangen',min:0,max:26,step:1,aus:v=>v?pl(v,'Woche','Wochen'):'nein',jetzt:()=>0,t:v=>v?'Start am '+fD(addD(today(),v*7)):'ab heute'}};
const hebMax=k=>k==='std'?stdMax():HEB[k].max,hebWert=(z,k)=>k==='std'?z.std||woche():z[k];
const hebel=(z,k)=>{const d=HEB[k],mx=hebMax(k),w=hebWert(z,k),j=d.jetzt();return h`<div class="st-hb"><div class="row zw"><label for="st-h-${k}">${d.n}</label><output for="st-h-${k}" data-sto="${k}">${d.aus(w)}</output></div><div class="st-rg"><button type="button" class="b klein" data-act="st.pm" data-k="${k}" data-w="-1" aria-label="${d.n}: weniger">−</button><span class="st-rs" style="--p:${Math.round((j-d.min)/(mx-d.min)*1000)/1000}"><input type="range" id="st-h-${k}" min="${d.min}" max="${mx}" step="${d.step}" value="${w}" data-inp="st.heb" data-chg="st.fertig" data-k="${k}"><i></i></span><button type="button" class="b klein" data-act="st.pm" data-k="${k}" data-w="1" aria-label="${d.n}: mehr">+</button></div><small data-stm="${k}">${d.t(w)}</small></div>`};
const probier=z=>{const g=rechne().ziele.slice().sort((a,b)=>b.h-a.h)[0],l=[['std',Math.min(stdMax(),woche()+2),'2 Stunden mehr je Woche'],['auf',125,'Alles dauert 25 % länger'],['sp',4,'4 Wochen Pause'],...(g&&lage().ziele.filter(y=>!y.park&&y.off.length).length>1?[['park',g.id,'Größtes Ziel zurückstellen']]:[])];return h`<div class="st-pr"><span class="mut">Zum Ausprobieren</span>${l.map(([k,w,t])=>h`<button type="button" class="b klein" data-act="st.probier" data-k="${k}" data-w="${w}">${t}</button>`)}${S.stSzAlt&&!istLeer(saub(S.stSzAlt))?h`<button type="button" class="b klein" data-act="st.zuletzt">Letzte Einstellung</button>`:''}</div>`};
act('st.probier',b=>{const z=szNeu(),{k,w}=b.dataset;if(k==='park')z.park=[w];else if(Object.hasOwn(HEB,k))z[k]=+w;szSetz(z,'');fokNach(()=>$(k==='park'?'[data-act="st.sznull"]':'#st-h-'+k));szNeuZ()});
act('st.zuletzt',()=>{const z=saub(S.stSzAlt);szSetz(z,'');fokNach(()=>$('[data-act="st.sznull"]'));szNeuZ()});

const zielZeile=(g,z,r,b,sk,i,n)=>{
 const a=r.von.get(g.id),c=b.von.get(g.id),auf=!!S.stAuf&&S.stAuf===g.id,pk=z.park.includes(g.id),ver=eigen(z.ver,g.id),eig=z.rei.length>0,veraendert=pk||ver;
 return h`<div class="st-zl${pk?' weg':''}" style="${P.col(g.x)}"${eig?h` data-zieh="st-rei" data-ablage="st-rei" data-id="${g.id}" data-w="${g.id}"`:''}><span class="st-zn"><span class="pt"></span><button type="button" class="ti" data-ed="${g.id}">${P.brk(g.x.t)}</button>${ver?h`<span class="mk">${ver>0?'+':'−'}${pl(Math.abs(ver),'Woche','Wochen')}</span>`:''}</span><span class="st-zb" data-stb="${g.id}" aria-hidden="true">${balken(a,c,sk)}</span><span class="st-zt" data-stt="${g.id}">${szText(a,c)}</span><button type="button" class="b klein${veraendert?' st-an':''}" data-act="st.auf" data-id="${g.id}" data-k="sa${g.id}" aria-expanded="${auf}">Anpassen</button></div>
 ${auf?h`<div class="st-zd"><label class="st-sv"><span>Termine verschieben <output data-stv="${g.id}">${verT(ver)}</output></span><span class="st-rs" style="--p:${Math.round(26/78*1000)/1000}"><input type="range" id="st-v-${g.i}" min="-26" max="52" step="1" value="${clamp(ver,-26,52)}" data-inp="st.ver" data-chg="st.fertig" data-id="${g.id}"><i></i></span></label>
 <div class="row"><button type="button" class="b klein" data-act="st.park" data-id="${g.id}" aria-pressed="${pk}">${pk?'Wieder dazunehmen':'Zurückstellen'}</button>${eig?h`<button type="button" class="b klein" data-act="st.hoch" data-id="${g.id}" data-w="-1"${i?'':h` disabled`}>Nach oben</button><button type="button" class="b klein" data-act="st.hoch" data-id="${g.id}" data-w="1"${i<n-1?'':h` disabled`}>Nach unten</button>`:''}</div>
 <p class="mut">${pl(g.off.length,'offener Schritt','offene Schritte')}, ${stdT(sum(g.off,y=>y.h))}${g.off.some(y=>y.ohne)?`, davon ${g.off.filter(y=>y.ohne).length} ohne Schätzung`:''}. ${g.soll===null?'Kein Wunschtermin.':`${g.aus?'Letzter Termin':'Wunschtermin'} ${fD(tg(g.soll))}.`}</p></div>`:''}`};
const verT=n=>!n?'nicht':`um ${pl(Math.abs(n),'Woche','Wochen')} ${n>0?'nach hinten':'nach vorn'}`;
const szMonate=(r,b,neu)=>{const n=Math.min(mobil()?12:18,72),l=zeitraeume('m',72).filter(z=>z.a<=Math.max(r.la.bis,b.la.bis)).slice(0,n);if(!l.length)return'';
 return h`${saeulen({hoehe:150,label:'Stunden je Monat im Szenario und jetzt',l:l.map(z=>{const g=imZr(r.la.ges,z),k=r.la.kum[z.b+1]-r.la.kum[z.a],a=imZr(b.la.ges,z);return{t:z.t,k:z.k,ges:g,kap:k,geist:neu?a:null,teile:[['var(--act)',g]],voll:zuVoll(g,k)}})})}`};

view({id:'szenarien',fn:'szenarien',gr:G,name:'Was wäre wenn',html(){
 const L=lage(),k0=h`<h2>Was wäre wenn</h2>`;if(!L.l.length&&!L.park.length)return h`<div class="kopf">${k0}</div>${keinPlan()}`;
 const z=sz(),neu=!istLeer(z),b=rechne(),r=neu?rechne(z):b,sk=szSkala(b),[l,park]=szZeilen(z),ak=szenarien().find(s=>s.id===S.stSzId),gesp=ak&&gleich(saub(ak),z),n=l.length;
 return h`<div class="kopf">${k0}<div class="row"><button type="button" class="b pri" data-act="st.szueber"${neu&&P.rw?'':h` disabled`}>In den Plan übernehmen</button><button type="button" class="b" data-act="st.szsp"${neu&&P.rw&&!gesp?'':h` disabled`}>${ak&&!gesp?'Änderungen speichern':'Speichern'}</button>${ak&&!gesp&&neu?h`<button type="button" class="b" data-act="st.szals"${rwAus()}>Als neues speichern</button>`:''}<button type="button" class="b" data-act="st.sznull"${neu?'':h` disabled`}>Zurücksetzen</button></div>
 <p class="mut">Dreh an den Hebeln und sieh sofort, was es mit dem ganzen Plan macht. Er selbst ändert sich erst, wenn du übernimmst.</p></div>
 <div class="st-sz">${satz({tempo:true})}<div class="st-ks" id="st-kpi">${szKpi(szWerte(r,b,neu))}</div><p class="vh" role="status" id="st-sr">${szSr}</p>
 <aside class="st-heb" aria-label="Hebel"><p class="st-wo" id="st-wo">${szWo(z,ak)}</p>${['std','auf','sp'].map(k=>hebel(z,k))}
 <div class="st-hb"><span class="st-lb" id="st-rl">Welches Ziel zuerst</span>${P.seg('st.rei',{termin:'Nach Termin',eigen:'Eigene Folge'},z.rei.length?'eigen':'termin','Reihenfolge der Ziele')}${z.rei.length?h`<small>Ordne die Ziele über „Anpassen“ oder durch Ziehen. Was oben steht, bekommt deine Stunden zuerst.</small>`:''}</div>${neu?'':probier(z)}</aside>
 <div class="st-wk"><section><div class="st-zk"><h3>Ziele</h3><span class="st-ax" aria-hidden="true"><span>${sk} Wochen früher</span><span>Wunschtermin</span><span>${sk} Wochen später</span></span></div>${l.map((g,i)=>zielZeile(g,z,r,b,sk,i,n))}
 ${park.length?h`<h3 class="st-h">Geparkt</h3>${park.map(g=>{const an=z.da.includes(g.id);return h`<div class="st-zl${an?'':' weg'}" style="${P.col(g.x)}"><span class="st-zn"><span class="pt"></span><button type="button" class="ti" data-ed="${g.id}">${P.brk(g.x.t)}</button></span><span class="st-zb" data-stb="${g.id}" aria-hidden="true">${balken(r.von.get(g.id),null,sk)}</span><span class="st-zt" data-stt="${g.id}">${an?szText(r.von.get(g.id),null):h`<b class="mut">geparkt</b><small>${pl(g.off.length,'offener Schritt','offene Schritte')}, ${stdT(sum(g.off,y=>y.h))}</small>`}</span><button type="button" class="b klein${an?' st-an':''}" data-act="st.da" data-id="${g.id}" aria-pressed="${an}">${an?'Weglassen':'Dazunehmen'}</button></div>`})}`:''}</section>
 <section><h3 class="st-h">Stunden je Monat</h3><p class="mut mb">Nach deinen Terminen. Der Strich ist deine Zeit im Monat${neu?', der Rahmen zeigt den jetzigen Plan':''}.</p><div id="st-mo">${szMonate(r,b,neu)}</div></section>
 <section><h3 class="st-h">Was am meisten bringt</h3><div id="st-vt">${vorteilHtml(z)}</div></section></div></div>
 ${gespeichert(z)}
 ${mehr('st-sw','So wird gerechnet',h`<div class="st-tx"><p>Jede Einstellung wird mit denselben Zufallszahlen einige hundert Mal durchgespielt wie der jetzige Plan. Unterschiede kommen darum nur von deinen Hebeln, nicht vom Zufall.</p><p>„Fertig etwa“ ist der Tag, an dem das Ziel in der Hälfte der Runden fertig war. „Rechtzeitig“ heißt: Dieser Tag liegt nicht nach dem Wunschtermin. Hat ein Ziel selbst keinen Termin, zählt der letzte seiner Schritte.</p><p>Verschiebst du ein Ziel, wandern alle seine Termine mit, auch der Wunschtermin. Feste Termine bleiben stehen. Mit einem Schritt ohne Beginn fängst du frühestens ${pl(opt('prognose.vorlauf'),'Woche','Wochen')} vor seinem Termin an, mit einem großen entsprechend früher.</p><p>Bei „Nach Termin“ arbeitest du immer an dem, was zuerst fällig ist. Bei „Eigene Folge“ bekommt das oberste Ziel deine Stunden zuerst, auch wenn ein anderes früher fällig ist.</p></div>`)}`},
 after(el){vorteile(sz())}});
const szWo=(z,ak)=>{const w=worte(z);return w.length?h`${ak?h`<b>${ak.t}:</b> `:''}${w.join(', ')}.`:h`Noch ist nichts umgestellt. Du siehst deinen Plan, wie er jetzt ist.`};

/* Nach jeder Änderung: was sie bewirkt hat, in einem Satz für Vorleseprogramme, dann alles neu zeichnen */
let szSr='';const szNeuZ=()=>{const z=sz();szSr=istLeer(z)?'':szWerte(rechne(z),rechne(),true).map(k=>k.t&&`${k.n}: ${k.t}`).filter(Boolean).join(', ');later()};
/* Während des Schiebens werden nur die Ergebnisse neu gezeichnet, nie der Regler selbst */
let szR=0,szMs=0;
function szZeig(grob){
 const w=$('.st-sz');if(!w)return;const t0=performance.now(),z=sz(),neu=!istLeer(z),R0=grob&&szMs>45?120:0,b=rechne(LEER,R0),r=neu?rechne(z,R0):b,sk=szSkala(b),k=szWerte(r,b,neu);
 P.set($('#st-kpi'),szKpi(k));P.set($('#st-mo'),szMonate(r,b,neu));P.set($('#st-wo'),szWo(z,szenarien().find(s=>s.id===S.stSzId)));
 const g=id=>r.von.get(id),pk=new Set(lage().ziele.filter(y=>y.park).map(y=>y.id));
 for(const e of $$('[data-stb]',w))P.set(e,balken(g(e.dataset.stb),pk.has(e.dataset.stb)?null:b.von.get(e.dataset.stb),sk));
 for(const e of $$('[data-stt]',w))if(!pk.has(e.dataset.stt)||g(e.dataset.stt))P.set(e,szText(g(e.dataset.stt),pk.has(e.dataset.stt)?null:b.von.get(e.dataset.stt)));
 szMs=performance.now()-t0;return k}
const szLive=()=>{if(!szR)szR=requestAnimationFrame(()=>{szR=0;szZeig(true)})};
/* Knöpfe im Kopf hängen davon ab, ob etwas umgestellt ist. Am Ende einer Bewegung wird einmal alles neu gezeichnet. */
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

/* Welche einzelne Änderung hilft am meisten? Probiert ein paar nacheinander durch, sobald gerade nichts bewegt wird. */
const VT=()=>memo('st-vt',()=>new Map());
function vorteilHtml(z){
 const l=VT().get(JSON.stringify(z));if(!l)return h`<p class="mut">Wird durchgespielt.</p>`;
 return l.length?h`<div class="st-vl">${l.map((v,i)=>h`<div class="st-vr"><span><b>${v.t}</b><small>${v.w}</small></span><button type="button" class="b klein" data-act="st.vnimm" data-i="${i}">Einstellen</button></div>`)}</div>`:h`<p class="mut">${rechne(z).mit?'Alle Ziele sind wahrscheinlich rechtzeitig fertig. Eine einzelne Änderung bringt hier nichts mehr.':'Kein offenes Ziel hat einen Wunschtermin. Trage bei einem Ziel ein Ende ein, dann lässt sich vergleichen.'}</p>`}
let vtT=0;
function vorteile(z){
 clearTimeout(vtT);const key=JSON.stringify(z),c=VT();if(c.has(key))return;
 vtT=setTimeout(()=>{const R=200,b=rechne(z,R),w=hebWert(z,'std'),L=lage(),gross=b.ziele.slice().sort((x,y)=>y.h-x.h).slice(0,6),v=[],mx=stdMax();
  for(const n of[1,2,4])if(w+n<=mx)v.push({t:`${pl(n,'Stunde','Stunden')} mehr je Woche`,z:{...z,std:Math.round((w+n)*2)/2}});
  if(z.auf>=60)v.push({t:'10 % weniger Aufwand',z:{...z,auf:z.auf-10}});if(z.sp)v.push({t:'Doch gleich anfangen',z:{...z,sp:0}});if(z.rei.length)v.push({t:'Nach Termin statt nach eigener Folge',z:{...z,rei:[]}});
  /* Ein zurückgestelltes Ziel zählt selbst nicht als Gewinn, nur was es den anderen bringt */
  if(b.ziele.length>1)for(const g of gross)v.push({t:`„${g.x.t}“ zurückstellen`,ohne:g.id,z:g.x.st==='geparkt'?{...z,da:z.da.filter(i=>i!==g.id)}:{...z,park:[...z.park,g.id]}});
  for(const g of b.ziele.filter(g=>g.spaet).sort((x,y)=>y.dif-x.dif).slice(0,3)){const n=Math.min(52,Math.ceil(g.dif/7)+1);v.push({t:`„${g.x.t}“ um ${pl(n,'Woche','Wochen')} nach hinten`,z:{...z,ver:{...z.ver,[g.id]:eigen(z.ver,g.id)+n}}})}
  const erg=[];let i=0;const weiter=()=>{const t=performance.now();while(i<v.length&&performance.now()-t<40){const a=v[i++],s=saub(a.z),r=rechne(s,R),l=x=>x.ziele.filter(g=>g.id!==a.ohne&&g.soll!==null),sp=x=>l(x).filter(g=>g.spaet),dg=sp(b).length-sp(r).length,dt1=sum(sp(b),g=>g.dif)-sum(sp(r),g=>g.dif),dv=b.voll.length-r.voll.length,dc=l(r).length?(sum(l(r),g=>g.ch)-sum(l(b),g=>g.ch))/l(r).length:0;
   if(dg>0||dt1>=7||dc>=2)erg.push({t:a.t,z:s,p:dg*300+Math.min(2000,dt1)+dc*8+dv*5-(a.ohne?60:0),w:[dg>0&&`${pl(dg,'Ziel','Ziele')} mehr rechtzeitig`,dg<=0&&dt1>=7&&`zusammen ${dau(dt1)} weniger Verspätung`,dc>=1&&`Chance der ${a.ohne?'anderen ':''}Ziele im Mittel ${pl(Math.round(dc),'Punkt','Punkte')} höher`,dv>0&&`${pl(dv,'zu voller Monat','zu volle Monate')} weniger`].filter(Boolean).join(', ')})}
   if(!$('#st-vt'))return;if(i<v.length){vtT=setTimeout(weiter,16);return}
   erg.sort((x,y)=>y.p-x.p);c.set(key,erg.slice(0,5));const e=$('#st-vt');if(e&&gleich(sz(),z))P.set(e,vorteilHtml(z))};weiter()},160)}
act('st.vnimm',b=>{const v=VT().get(JSON.stringify(sz()))?.[+b.dataset.i];if(v){szSetz(v.z);fokNach(()=>$('[data-act="st.szueber"]:not(:disabled)'));szNeuZ();const t=$('#st-kpi');if(t&&!mobil())t.scrollIntoView({block:'nearest'})}});

/* ---------- Speichern, laden, vergleichen ---------- */
const vgl=()=>(Array.isArray(S.stVgl)?S.stVgl:[]).filter(i=>rec('s/'+i)).slice(0,3);
const VZ=[['std','Stunden je Woche',(z)=>fN(hebWert(z,'std'))],['auf','Aufwand',z=>z.auf+' %'],['sp','Start',z=>z.sp?`in ${pl(z.sp,'Woche','Wochen')}`:'ab heute'],['park','Zurückgestellt',z=>z.park.length?z.park.map(i=>it(i)?.t).join(', '):'nichts'],['ver','Verschoben',z=>{const l=Object.entries(z.ver);return l.length?l.map(([i,n])=>`${it(i)?.t} ${n>0?'+':'−'}${Math.abs(n)} Wo`).join(', '):'nichts'}]];
function vergleich(){
 const ids=vgl();if(!ids.length)return'';const sp=[{t:'Jetzt',z:LEER},...ids.map(i=>({t:rec('s/'+i).t,z:saub(rec('s/'+i)),id:i}))].map(s=>({...s,r:rechne(s.z)})),b=sp[0].r;
 const best=(f,r)=>{const w=sp.map(s=>f(s.r));const m=r>0?Math.max(...w):Math.min(...w);return w.map(x=>x===m&&w.some(y=>y!==m))};
 const zl=(t,f,g)=>h`<tr><th>${t}</th>${sp.map((s,i)=>h`<td${g&&g[i]?h` class="gut"`:''}>${f(s)}</td>`)}</tr>`,z0=szZeilen(LEER);
 return h`<h3 class="st-h">Nebeneinander</h3><div class="scroll" data-scroll="st-vg"><table class="tb st-tb st-vgt" style="--n:${sp.length}"><thead><tr><th></th>${sp.map(s=>h`<th>${s.t}</th>`)}</tr></thead><tbody>
 ${VZ.map(([,t,f])=>zl(t,s=>f(s.z)))}
 ${zl('Rechtzeitig',s=>`${s.r.gut} von ${s.r.mit}`,best(r=>r.mit-r.gut,-1))}${zl('Größte Verspätung',s=>s.r.max?(s.r.nie?'über ':'')+dau(s.r.max):'keine',best(r=>Math.round(r.max),-1))}${zl('Chance im Mittel',s=>s.r.ch===null?'offen':fP(s.r.ch),best(r=>Math.round(r.ch||0),1))}${zl('Zu volle Monate',s=>fN(s.r.voll.length),best(r=>r.voll.length,-1))}
 <tr class="st-zw"><th colspan="${sp.length+1}">Fertig etwa</th></tr>${[...z0[0],...z0[1].filter(g=>sp.some(s=>s.r.von.has(g.id)))].map(g=>h`<tr><th>${g.x.t}</th>${sp.map(s=>{const a=s.r.von.get(g.id),c=b.von.get(g.id);return h`<td>${a?h`<span class="${a.spaet?'late':''}">${dt(a.p50)}</span>${c&&Math.abs(a.p50-c.p50)>=1?h`<small>${dau(a.p50-c.p50)} ${a.p50<c.p50?'früher':'später'}</small>`:a.spaet?h`<small>zu spät</small>`:''}`:h`<span class="mut">zurückgestellt</span>`}</td>`})}</tr>`)}</tbody></table></div>`}
function gespeichert(z){
 const l=szenarien(),v=vgl();if(!l.length)return'';
 return h`<h3 class="st-h">Gespeicherte Szenarien</h3>${l.map(s=>{const q=saub(s),an=v.includes(s.id),w=worte(q);return h`<div class="st-gs"><span class="st-ot"><button type="button" class="ti" data-act="st.szlad" data-id="${s.id}">${s.t}</button><small>${w.length?w.join(', '):'wie der jetzige Plan'}</small></span><span class="row"><button type="button" class="b klein" data-act="st.szlad" data-id="${s.id}"${gleich(q,z)&&S.stSzId===s.id?h` disabled`:''}>${gleich(q,z)&&S.stSzId===s.id?'Geöffnet':'Öffnen'}</button><button type="button" class="b klein" data-act="st.vgl" data-id="${s.id}" aria-pressed="${an}"${!an&&v.length>=3?h` disabled data-tip="Höchstens drei nebeneinander"`:''}>${an?'Im Vergleich':'Vergleichen'}</button><button type="button" class="b klein" data-act="st.szum" data-id="${s.id}"${rwAus()}>Umbenennen</button><button type="button" class="b klein bad" data-act="st.szweg" data-id="${s.id}"${rwAus()}>Löschen</button></span></div>`})}${vergleich()}`}
const szName=async(t,titel)=>{const w=await form({title:titel,fields:[{id:'t',name:'Name',type:'text',max:60,pflicht:true}],values:{t},ok:'Speichern'});return w&&w.t.trim()};
const szAls=async()=>{const z=sz(),t=await szName(worte(z).join(', ').slice(0,60),'Szenario speichern');if(!t)return;const id=P.uid('z');S.stSzId=id;S.stVgl=[...vgl(),id].slice(0,3);keep();put('s/'+id,{t,d:today(),...packe(z)},'Szenario gespeichert')};
act('st.szsp',()=>rec('s/'+S.stSzId)?void put('s/'+S.stSzId,packe(sz()),'Szenario gespeichert'):szAls());act('st.szals',szAls);
act('st.szlad',b=>{const r=rec('s/'+b.dataset.id);if(!r)return;szSetz(saub(r),b.dataset.id);fokNach(()=>$('[data-act="st.szueber"]:not(:disabled)'));szNeuZ();$('.st-sz')?.scrollIntoView({block:'start'})});
act('st.vgl',b=>{const i=b.dataset.id,v=vgl();S.stVgl=v.includes(i)?v.filter(x=>x!==i):[...v,i].slice(0,3);keep();later()});
act('st.szum',async b=>{const k='s/'+b.dataset.id,r=rec(k);if(!r)return;const t=await szName(r.t,'Szenario umbenennen');if(t)put(k,{t},'Szenario umbenannt')});
act('st.szweg',b=>{const k='s/'+b.dataset.id;if(rec(k)){if(S.stSzId===b.dataset.id){S.stSzId='';keep()}save([[k,null]],'Szenario gelöscht')}});

/* ---------- Übernehmen: erst zeigen, dann alles in einem Schritt ---------- */
/* Die Stunden je Woche stehen nicht im Verlauf. Darum merkt sich o/st bei jeder Übernahme den Wert davor und danach, und Rückgängig stellt ihn mit zurück.
   cz ist die Kennung dieser Übernahme, cv die der davor. Daran ist zu erkennen, ob es vor oder zurück ging. Hast du die Stunden inzwischen selbst geändert, bleiben sie. */
let stA=null;const stLes=()=>{const r=rec('o/st');return r?{...r}:null},kenn=(r,k)=>r&&r[k]?String(r[k]):'';
P.hook('draw','',()=>{stA=stLes()});
P.hook('saved','',ops=>{if(!ops.some(([k])=>k==='o/st'))return;const a=stA,n=stA=stLes();if(kenn(a,'cz')===kenn(n,'cz'))return;
 if(a&&kenn(a,'cv')===kenn(n,'cz')){if(P.cap===a.cap&&a.vor>0)P.setCap(a.vor)}else if(n&&kenn(n,'cv')===kenn(a,'cz')&&P.cap===n.vor&&n.cap>0)P.setCap(n.cap)});
act('st.szueber',()=>{
 const z=sz();if(istLeer(z))return;const L=lage(),zl=[],w=woche(),park=new Set(z.park);
 if(z.std&&einfach())zl.push({t:'Stunden je Woche',alt:fN(w),neu:fN(z.std),gr:'Stunden und Aufwand',aend:[['o/st',{cap:z.std,vor:P.cap,cz:P.uid('c'),cv:kenn(rec('o/st'),'cz')}]]});
 const dabei=[...L.l,...L.park].filter(y=>{const g=L.ziele[y.z];return!park.has(g.id)&&(!g.park||z.da.includes(g.id))}),f=z.auf/100,rund=n=>n>0?Math.max(.25,Math.round(n*f*4)/4):0;
 if(z.auf!==100){const l=dabei.filter(y=>y.x.h>0);if(l.length)zl.push({t:pl(l.length,'Schätzung','Schätzungen'),unter:`jede ${z.auf>100?'um '+(z.auf-100)+' % erhöht':'um '+(100-z.auf)+' % gesenkt'}, auf Viertelstunden gerundet`,alt:std(sum(l,y=>y.x.h)),neu:std(sum(l,y=>rund(y.x.h))),gr:'Stunden und Aufwand',aend:l.map(y=>[y.id,{h:rund(y.x.h),...(y.x.h1?{h1:rund(y.x.h1)}:{}),...(y.x.h2?{h2:rund(y.x.h2)}:{})}])})}
 for(const i of z.park)zl.push({x:it(i),t:it(i).t,alt:P.ST[P.eff(it(i))],neu:'Geparkt',gr:'Ziele',aend:[[i,{st:'geparkt'}]]});
 for(const i of z.da)zl.push({x:it(i),t:it(i).t,alt:'Geparkt',neu:'Offen',gr:'Ziele',aend:[[i,{st:'offen'}]]});
 for(const[i,n]of Object.entries(z.ver)){if(park.has(i))continue;const x=it(i),l=[x,...desc(x)].filter(y=>(y.s||y.e)&&!y.fix&&!(y!==x&&done(y)));if(l.length)zl.push({x,t:x.t,unter:`${pl(l.length,'Termin','Termine')} ${verT(n)}`,alt:x.e?fD(x.e):'ohne Ende',neu:x.e?fD(addD(x.e,n*7)):verT(n),gr:'Ziele',aend:l.map(y=>[y.id,{...(y.s?{s:addD(y.s,n*7)}:{}),...(y.e?{e:addD(y.e,n*7)}:{})}])})}
 /* Termine, die auch mit diesen Hebeln nicht zu halten sind, nach dem Ablauf ohne Zufall */
 const nz=nachziehen(aufgaben(z,true),kapSz(z),z.rei.length?'rang':'frist',i=>eigen(z.ver,i)*7),sp=nz.map(q=>({...q,gr:q.gr||'Termine, die so nicht zu halten sind',an:!!(z.sp||z.rei.length)}));
 zl.push(...sp);
 vorschau({title:'Szenario übernehmen',text:`${worte(z).join(', ')}.${z.std&&!einfach()?` Die Stunden stellst du selbst bei den Wochentagen ein${schwankt()?'. In einer üblichen Woche sind das':', zusammen'} ${fN(w?Math.round(wochen()[26]*z.std/wocheG()*2)/2:z.std)} statt ${fN(wochen()[26])}.`:''}${sp.length&&!(z.sp||z.rei.length)?' Einige Termine sind auch dann nicht zu halten. Hake sie an, wenn sie mitwandern sollen.':''}${nieT(nz.nie)}`,zeilen:zl,leer:'Am Plan selbst ändert sich dadurch nichts.',dazu:z.std?stdKnopf():'',label:()=>'Szenario übernommen',
  danach:()=>{szSetz(szNeu(),'');later()}})});

/* ==================== Prognose ==================== */
const quant=(e,q)=>e[clamp(Math.ceil(e.length*q)-1,0,e.length-1)];
/* Spanne, in der das Ziel in sieben von zehn Runden fertig war, um den Wunschtermin herum */
const spanneBild=(g,sk)=>{if(g.soll===null)return h`<i class="st-nm"></i>`;const a=szPos(quant(g.e,.15)-g.soll,sk),b=szPos(g.p85-g.soll,sk),m=szPos(g.p50-g.soll,sk),lang=(g.p85-g.soll)/7>sk?' lang':'';
 return h`<i class="st-nm"></i>${a<50?h`<i class="st-ba frueh" style="left:${a}%;width:${Math.max(.8,Math.min(b,50)-a)}%"></i>`:''}${b>50?h`<i class="st-ba spaet${lang}" style="left:${Math.max(a,50)}%;width:${Math.max(.8,b-Math.max(a,50))}%"></i>`:''}<u style="left:${m}%"></u>`};
const unsicher=g=>g.ohne/g.n>=.5&&g.n>1?`${g.ohne} von ${g.n} Schritten ohne Schätzung`:'';
const pgText=g=>h`<b class="${g.ch===null?'':g.ch>=70?'gut':g.ch<50?'late':''}">${g.ch===null?'kein Wunschtermin':`${fP(g.ch)}, ${chT(g.ch)}`}</b><small>${g.p50>=LANG?fertigT(g.p50):`50 % bis ${dt(g.p50)}, 85 % ${g.p85>=LANG?'erst nach mehr als zehn Jahren':'bis '+dt(g.p85)}`}</small>${unsicher(g)?h`<small>Unsicher: ${unsicher(g)}</small>`:''}`;
view({id:'prognose',fn:'prognose',gr:G,name:'Prognose',html(){
 const L=lage(),kopf=h`<h2>Prognose</h2>`;if(!L.l.length)return h`<div class="kopf">${kopf}</div>${keinPlan()}`;
 if(keineStd())return h`<div class="kopf">${kopf}</div>${satz()}`;
 const r=rechne(),l=r.ziele.slice().sort((a,b)=>(a.ch??999)-(b.ch??999)||b.dif-a.dif),sk=clamp(Math.ceil(Math.max(12,...l.filter(g=>g.soll!==null).map(g=>(g.p85-g.soll)/7*1.1))),12,52),leer=L.ziele.filter(g=>!g.n&&!g.park&&!done(g.x));
 return h`<div class="kopf">${kopf}${hin('szenarien','szenarien','Was wäre wenn','b')}<p class="mut">Wann deine Ziele wahrscheinlich fertig sind. Eine Schätzung, kein Versprechen: Sie rechnet nur mit deinen Stunden und Terminen, nicht damit, ob andere zusagen.</p></div>
 <div class="kzn st-kzn">${P.stat({name:'Wahrscheinlich rechtzeitig',wert:r.mit?`${r.gut} von ${r.mit}`:'offen',zusatz:'Ziele mit Termin'})}${P.stat({name:'Chance im Mittel',wert:r.ch===null?'offen':fP(r.ch),zusatz:r.ch===null?'':chT(r.ch)})}${P.stat({name:'Noch zu tun',wert:stdT(sum(L.l,y=>y.h)),zusatz:pl(L.l.length,'Schritt','Schritte')})}${P.stat({name:'Tempo',wert:fP(tempo().f*100),zusatz:tempo().q==='annahme'?'Annahme':'aus deinen letzten Wochen',tip:'Anteil deiner geplanten Stunden, der wirklich im Plan ankommt'})}</div>
 ${satz({tempo:true,nach:`Schätzungen können ${{klein:'wenig',mittel:'bis zum Doppelten',gross:'bis zum Dreifachen'}[opt('prognose.streu')]} danebenliegen.`})}
 <div class="st-pg"><div class="st-zk"><h3>Ziele</h3><span class="st-ax" aria-hidden="true"><span>${sk} Wochen früher</span><span>Wunschtermin</span><span>${sk} Wochen später</span></span></div>
 ${l.map(g=>h`<div class="st-zl" style="${P.col(g.x)}"><span class="st-zn"><span class="pt"></span><button type="button" class="ti" data-act="st.pz" data-id="${g.id}">${P.brk(g.x.t)}</button></span><span class="st-zb" aria-hidden="true">${spanneBild(g,sk)}</span><span class="st-zt">${pgText(g)}</span><button type="button" class="b klein" data-act="st.pz" data-id="${g.id}" aria-label="${g.x.t}: Einzelheiten">Ansehen</button></div>`)}</div>
 <p class="mut mt">Der Balken reicht von einem guten bis zu einem schlechten Verlauf (sieben von zehn Runden), der Strich ist die Mitte.</p>
 ${leer.length?h`<p class="mut mt st-lw">Ohne Schritte und darum ohne Prognose: ${namen(leer.slice(0,8).map(g=>g.x))}${leer.length>8?`und ${leer.length-8} weitere`:''}</p>`:''}
 ${mehr('st-pw','So wird gerechnet',h`<div class="st-tx"><p>Der Planer spielt deinen Plan ${fN(r.R)}-mal durch. In jeder Runde würfelt er für jeden Schritt eine Stundenzahl zwischen gutem und schlechtem Fall, am häufigsten nahe deiner Schätzung, und ein Tempo. Dann arbeitet er alle Schritte nach Termin ab, nie vor ihren Vorgängern und nie mehr Stunden, als du an einem Tag hast.</p><p>50 % heißt: In der Hälfte der Runden war das Ziel bis zu diesem Tag fertig. 85 % ist der Tag, auf den du dich eher verlassen kannst. Die Chance ist der Anteil der Runden, in denen der Wunschtermin gehalten hat.</p><p>Hast du bei einem Schritt „Stunden, wenn es gut läuft“ und „wenn es schlecht läuft“ eingetragen, gelten diese. Sonst gilt die übliche Spanne aus den Annahmen, bei Schritten ohne Schätzung eine besonders weite.</p><p>Was der Planer nicht weiß, steckt nicht darin: Krankheit, neue Ideen, Wartezeiten bei anderen. Gleiche Angaben ergeben immer dieselbe Prognose.</p></div>`)}`}});
/* Wahrscheinlichkeit, bis zu einem Tag fertig zu sein, mit Marke am Wunschtermin */
function kurve(g){
 const a=g.e[0],b=Math.min(LANG-1,quant(g.e,.99)),von=Math.max(0,Math.min(a,g.soll??a)-7),bis=Math.min(LANG-1,Math.max(b,g.soll??b)+7),n=Math.min(48,Math.max(6,bis-von)),x=[],v=[];let k=0;
 for(let i=0;i<=n;i++){const d=Math.round(von+(bis-von)*i/n);while(k<g.e.length&&g.e[k]<=d)k++;x.push(d);v.push(k/g.e.length*100)}
 const X=i=>Math.round(i/n*1000)/10,ho=180,sp=g.soll===null||g.soll<von?null:Math.round((g.soll-von)/(bis-von)*1000)/10,lab=bis-von>330;
 return h`<div class="dia st-kv2" role="img" aria-label="Chance, bis zu einem Tag fertig zu sein"><div class="dy" style="height:${ho}px">${[0,25,50,75,100].map(t=>h`<span style="bottom:${t}%">${t} %</span>`)}</div><div class="dp" style="height:${ho}px">${[0,25,50,75,100].map(t=>h`<i class="dg" style="bottom:${t}%"></i>`)}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${x.map((_,i)=>X(i)+' '+Math.round((100-v[i])*10)/10).join('L')}L100 100L0 100Z" style="fill:var(--act);opacity:.12"/><path class="dl" fill="none" style="stroke:var(--act)" d="M${x.map((_,i)=>X(i)+' '+Math.round((100-v[i])*10)/10).join('L')}"/></svg>${sp!==null?h`<span class="st-wm${sp>60?' li':''}" style="left:${sp}%"><b>Wunschtermin ${fDk(tg(g.soll))}</b></span>`:''}${x.map((d,i)=>h`<i class="hc" style="left:${X(i)-50/(n+1)}%;width:${Math.round(1000/(n+1))/10}%" data-tip="${fD(tg(d))}\n${fP(v[i])} fertig"><u style="bottom:${v[i]}%;--k:var(--act)"></u></i>`)}</div><div class="dx">${(mobil()?[0,.5,1]:[0,.25,.5,.75,1]).map(q=>h`<span style="left:${q*100}%">${fDk(tg(Math.round(von+(bis-von)*q)))}${lab?tg(Math.round(von+(bis-von)*q)).slice(2,4):''}</span>`)}</div></div>`}
function zielBlatt(id){
 const r=rechne(),g=r.von.get(id),x=it(id);if(!x)return'';if(!g)return h`<p>Dieses Ziel hat keinen offenen Schritt mehr.</p>`;
 const wer=new Map();for(const i of r.m.wer[g.i])if(i>=0)wer.set(i,(wer.get(i)||0)+1);const top=[...wer].sort((a,b)=>b[1]-a[1]).slice(0,4).filter(([,n])=>n/r.R>=.05);
 return h`<div class="kzn st-kzn">${g.ch===null?'':P.stat({name:'Chance auf den Wunschtermin',wert:fP(g.ch),zusatz:chT(g.ch)})}${P.stat({name:g.aus?'Letzter Termin':'Wunschtermin',wert:g.soll===null?'keiner':fD(tg(g.soll))})}${P.stat({name:'Eher ja als nein',wert:dt(g.p50),zusatz:'50 % der Runden'})}${P.stat({name:'Ziemlich sicher',wert:dt(g.p85),zusatz:'85 % der Runden'})}</div>
 ${g.e[0]>=LANG?h`<p>In keiner Runde war das Ziel in den nächsten zehn Jahren fertig. Mehr Stunden je Woche oder weniger Aufwand helfen.</p>`:g.e[0]===g.e[g.e.length-1]?h`<p>Das Ende steht fest, weil der letzte Schritt einen festen Termin hat.</p>`:h`<h3 class="mb">Chance, bis zu einem Tag fertig zu sein</h3>${kurve(g)}`}
 ${g.e[0]>=LANG?'':h`<h3 class="st-h">Was das Ende bestimmt</h3><p class="mut">Diese Schritte waren in den Runden am häufigsten der letzte.</p>${top.map(([i,n])=>zeile(r.A.y[i].x,`in ${fP(n/r.R*100)} der Runden`))}`}
 <p class="mut mt">${pl(g.n,'offener Schritt','offene Schritte')} mit zusammen ${stdT(g.h)}${g.ohne?h`, davon <button type="button" class="lnk" data-act="st.ohne">${g.ohne} ohne Schätzung</button>`:''}.</p>
 ${on('szenarien')?h`<div class="row mt"><button type="button" class="b" data-act="st.szziel" data-id="${id}">In „Was wäre wenn“ ansehen</button></div>`:''}`}
act('st.pz',b=>{const x=it(b.dataset.id);if(x)sheet({title:x.t,cls:'st-lw',wide:true,html:()=>zielBlatt(x.id)})});
act('st.szziel',b=>{S.stAuf=b.dataset.id;keep();b.closest('dialog')?.close();P.go('szenarien')});
P.slot('ziel','prognose',x=>{const g=rechne().von.get(x.id);if(!g)return'';return h`<p class="st-zi"><button type="button" class="lnk" data-act="st.pz" data-id="${x.id}">Prognose</button>: ${fertigT(g.p50)}${g.ch===null?'':h`, Chance auf den Wunschtermin ${fP(g.ch)} (${chT(g.ch)})`}</p>`});

/* ==================== Auslastung ==================== */
/* Säulen mit eigener Grenze je Säule: gestapelte Teile, Strich bei den verfügbaren Stunden, Schraffur für das Zuviel.
   l [{t Name, k kurz, teile [[Farbe,Stunden]], ges, kap, geist Vergleichswert oder null, voll, i}] */
function saeulen({l,hoehe=210,label,akt=''}){
 const T=P.chart.ticks(0,Math.max(1,...l.map(z=>Math.max(z.ges,z.kap,z.geist||0)))),mx=T[T.length-1],Y=v=>Math.round(clamp(v/mx,0,1)*1000)/10,n=l.length,st=Math.max(1,Math.ceil(n/(mobil()?6:12)));
 const s=z=>h`${z.geist!=null?h`<i class="st-ge" style="height:${Y(z.geist)}%"></i>`:''}<span class="st-st" style="height:${Y(z.ges)}%">${z.teile.filter(([,v])=>v>.01).map(([c,v])=>h`<em style="flex:${Math.round(v*1000)/1000};background:${c}"></em>`)}</span>${z.voll?h`<i class="st-uv" style="bottom:${Y(z.kap)}%;height:${Math.max(0,Y(z.ges)-Y(z.kap))}%"></i><b class="st-zv" style="bottom:${Y(z.ges)}%">+${fN(z.ges-z.kap,z.ges-z.kap<1?1:0)}</b>`:''}<u style="bottom:${Y(z.kap)}%"></u>`;
 const tip=z=>`${z.t}\n${std(z.ges)} geplant, ${std(z.kap)} verfügbar${z.voll?`\n${std(z.ges-z.kap)} zu viel`:''}${z.geist!=null&&Math.abs(z.geist-z.ges)>.05?`\njetzt ${std(z.geist)}`:''}`;
 return h`<div class="dia st-dia"${akt?h` role="group"`:h` role="img"`} aria-label="${label}"><div class="dy" style="height:${hoehe}px">${T.map(v=>h`<span style="bottom:${Y(v)}%">${fN(v)} h</span>`)}</div><div class="dp" style="height:${hoehe}px">${T.map(v=>h`<i class="dg" style="bottom:${Y(v)}%"></i>`)}<div class="st-sa">${l.map((z,i)=>akt?h`<button type="button" class="st-s" data-act="${akt}" data-i="${z.i}" data-tip="${tip(z)}" aria-label="${tip(z).replace(/\n/g,', ')}">${s(z)}</button>`:h`<span class="st-s" data-tip="${tip(z)}">${s(z)}</span>`)}</div></div><div class="dx">${l.map((z,i)=>i%st?'':h`<span style="left:${Math.round((i+.5)/n*1000)/10}%">${z.k}</span>`)}</div></div>`}
const auPer=()=>S.stAu?.per==='m'?'m':'w',auZahl=()=>auPer()==='m'?(mobil()?12:18):(mobil()?14:26);
const auAlle=()=>{const r=lastJetzt(),p=auPer();return zeitraeume(p,p==='m'?122:524).filter((z,i)=>i<8||z.a<=r.bis)};
const bereiche=()=>Object.keys(AREA);
/* Für die weiteren Darstellungen in mod/auslastung.js. teil: Stunden eines Schritts in einem Zeitraum, gleich verteilt wie in last(). */
const AL={std:n=>std(n),mehr:(...a)=>mehr(...a),per:()=>auPer(),kap:z=>kumul()[z.b+1]-kumul()[z.a],zuVoll:z=>zuVoll(imZr(lastJetzt().ges,z),kumul()[z.b+1]-kumul()[z.a]),
 fenst:s=>{if(s.e===null||s.e<0||!(s.h>0))return null;const[a,e]=spanne(s),k=kumul(),f=fenster(a,e,s.h,k);return{a:f[0],b:f[1],h:s.h,g:k[f[1]+1]-k[f[0]]}},
 teil:(t,z)=>{const u=Math.max(t.a,z.a),o=Math.min(t.b,z.b),k=kumul();return u>o?0:t.g>EPS?t.h*(k[o+1]-k[u])/t.g:t.b<=z.b?t.h:0}};
/* Ein Zeitraum mit Stunden je Bereich */
const auWerte=(z,r=lastJetzt())=>{const ges=imZr(r.ges,z),kap=r.kum[z.b+1]-r.kum[z.a];return{...z,ges,kap,voll:zuVoll(ges,kap),ar:bereiche().map(b=>[b,r.ar[b]?imZr(r.ar[b],z):0])}};
const auText=z=>h`${std(z.ges)} <span class="mut">von ${std(z.kap)}</span>${z.voll?h` <b class="late">${std(z.ges-z.kap)} zu viel</b>`:''}`;
act('st.per',b=>{S.stAu={per:b.dataset.w,ab:0};keep();later()});
act('st.auz',b=>{const n=auZahl(),mx=Math.max(0,auAlle().length-n);S.stAu={per:auPer(),ab:clamp((+S.stAu?.ab||0)+ +b.dataset.w*Math.ceil(n/2),0,mx)};keep();later()});
view({id:'auslastung',fn:'auslastung',gr:G,name:'Auslastung',html(){
 const L=lage(),kopf=h`<h2>Auslastung</h2>`;if(!L.l.length)return h`<div class="kopf">${kopf}</div>${keinPlan()}`;
 const r=lastJetzt(),p=auPer(),alle=auAlle(),n=auZahl(),ab=clamp(+S.stAu?.ab||0,0,Math.max(0,alle.length-n)),wl=memo('st-auw'+p,()=>alle.map((z,i)=>({...auWerte(z,r),i}))),l=wl.slice(ab,ab+n),voll=wl.filter(z=>z.voll),da=bereiche().filter(b=>r.ar[b]),stark=wl.reduce((a,b)=>b.ges>a.ges?b:a,wl[0]),nah=wl.slice(0,p==='m'?3:12),q=sum(nah,z=>z.kap)?sum(nah,z=>z.ges)/sum(nah,z=>z.kap)*100:0,mx=Math.max(1,...l.map(z=>Math.max(z.ges,z.kap))),einh=p==='m'?['Monat','Monate']:['Woche','Wochen'];
 const X=AL.bild,art=X?.art()||'saeulen',zg=b=>!X||X.zeigt(b),da2=da.filter(zg),rest=da.some(b=>!zg(b));
 return h`<div class="kopf">${kopf}<div class="row">${art==='kacheln'?'':P.seg('st.per',{w:'Woche',m:'Monat'},p,'Zeitraum')}${on('glaetten')?h`<button type="button" class="b" data-act="st.glatt"${rwAus()}>Glätten</button>`:''}</div></div>
 <div class="kzn st-kzn">${P.stat({name:`Zu volle ${einh[1]}`,wert:fN(voll.length),zusatz:voll.length?'zuerst '+voll[0].t.replace('Woche vom','ab'):'von jetzt bis zum letzten Termin'})}${P.stat({name:`Vollste${p==='m'?'r':''} ${einh[0]}`,wert:std(stark.ges),zusatz:stark.t})}${P.stat({name:p==='m'?'Nächste drei Monate':'Nächste zwölf Wochen',wert:sum(nah,z=>z.kap)?fP(q):std(sum(nah,z=>z.ges)),zusatz:sum(nah,z=>z.kap)?'deiner Stunden verplant':'geplant, ohne Zeit dafür'})}</div>
 ${satz({nach:`Schritte ohne Beginn ${opt('auslastung.verteilt')?`verteilen sich auf die ${pl(opt('auslastung.verteilt'),'Woche','Wochen')} vor ihrem Termin`:'zählen auf die Tage direkt vor ihrem Termin'}.`})}
 ${X&&on('auslastungbilder')?h`<div class="au-kopf">${X.schalter()}${X.auswahl(da)}</div>`:''}
 ${art==='saeulen'?h`<ul class="leg">${da2.map(b=>h`<li style="--k:${P.chart.color(b)}">${AREA[b]}</li>`)}${rest?h`<li style="--k:var(--st-rest)">Übrige</li>`:''}<li class="st-lk">verfügbar</li></ul>
 ${mobil()?h`<div class="st-ar">${l.map(z=>h`<button type="button" class="st-az${z.voll?' voll':''}" data-act="st.pzr" data-i="${z.i}" data-k="az${z.i}"><span class="st-at"><b>${z.t}</b><span>${auText(z)}</span></span><span class="st-ab"><span style="width:${Math.round(z.ges/mx*1000)/10}%">${teile(z,zg).filter(([,v])=>v>.01).map(([c,v])=>h`<em style="flex:${Math.round(v*1000)/1000};background:${c}"></em>`)}</span><u style="left:${Math.round(z.kap/mx*1000)/10}%"></u></span></button>`)}</div>`
 :saeulen({akt:'st.pzr',label:`Stunden je ${einh[0]} nach Bereichen gegen verfügbare Stunden`,l:l.map(z=>({...z,teile:teile(z,zg)}))})}`:X.zeichne({l,alle:wl,key:p})}
 ${alle.length>n&&(art==='saeulen'||art==='karte')?h`<div class="row zw mt"><button type="button" class="b klein" data-act="st.auz" data-w="-1"${ab?'':h` disabled`}>Früher</button><span class="mut">${p==='m'?`${l[0].t} bis ${l[l.length-1].t}`:`${fDk(l[0].v)} bis ${fD(tg(l[l.length-1].b))}`}</span><button type="button" class="b klein" data-act="st.auz" data-w="1"${ab+n<alle.length?'':h` disabled`}>Später</button></div>`:''}
 ${art==='saeulen'?h`<p class="mut mt">${mobil()?'Tippe auf eine Zeile':'Klicke auf eine Säule'}, um die Schritte dahinter zu sehen.</p>`:''}
 ${voll.length&&art!=='kacheln'?mobil()?mehr('st-auv',`Alle ${voll.length===1?'zu vollen '+einh[1]:voll.length+' zu vollen '+einh[1]}`,vollListe(voll)):h`<h3 class="st-h">Zu volle ${einh[1]}</h3>${vollListe(voll)}`:''}
 ${r.ueber.length||r.ohneT.length?h`<p class="mut mt">Nicht im Bild: ${[r.ueber.length&&`${pl(r.ueber.length,'überfälliger Schritt','überfällige Schritte')} (${std(sum(r.ueber,s=>s.h))})`,r.ohneT.length&&`${pl(r.ohneT.length,'Schritt','Schritte')} ohne eigenen Termin (${std(sum(r.ohneT,s=>s.h))})`].filter(Boolean).join(' und ')}.${on('autoplan')?h` <button type="button" class="lnk" data-act="st.apfehlt">Einplanen</button>`:''}</p>`:''}
 ${art==='kacheln'?'':mehr('st-aut','Als Tabelle',h`<div class="scroll"><table class="tb"><thead><tr><th>${einh[0]}</th>${da2.map(b=>h`<th>${AREA[b]}</th>`)}<th>Zusammen</th><th>Verfügbar</th></tr></thead><tbody>${(art==='bahnen'?wl:l).map(z=>h`<tr><th>${z.t}</th>${z.ar.filter(([b])=>r.ar[b]&&zg(b)).map(([,v])=>h`<td>${v>.04?fN(v):''}</td>`)}<td${z.voll?h` class="late"`:''}>${fN(z.ges)}</td><td>${fN(z.kap)}</td></tr>`)}</tbody></table></div>`)}`}});
/* Gewählte Bereiche in ihrer Farbe, der Rest gemeinsam in Grau. So bleibt sichtbar, ob es insgesamt zu viel ist. */
const teile=(z,zg)=>{const r=z.ar.filter(([b])=>zg(b)).map(([b,v])=>[P.chart.color(b),v]),u=sum(z.ar.filter(([b])=>!zg(b)),q=>q[1]);if(u>.01)r.push(['var(--st-rest)',u]);return r};
const vollListe=l=>h`<div class="st-vo">${l.slice(0,S.stVoll?200:8).map(z=>h`<div class="st-vr"><span><b>${z.t}</b><small>${std(z.ges)} geplant, ${std(z.kap)} verfügbar, <span class="late">${std(z.ges-z.kap)} zu viel</span></small></span><button type="button" class="b klein" data-act="st.pzr" data-i="${z.i}">Schritte ansehen</button></div>`)}</div>${l.length>8?h`<button type="button" class="b klein mt" data-act="st.voll">${S.stVoll?'Weniger zeigen':`Alle ${l.length} zeigen`}</button>`:''}`;
act('st.voll',()=>{S.stVoll=!S.stVoll;keep();later()});
/* Schritte hinter einem Zeitraum mit den Stunden, die davon hineinfallen */
const anteil=(s,z)=>{const[a,e]=spanne(s);if(e<0)return 0;const f=fenster(a,e,s.h,kumul()),k=kumul(),g=k[f[1]+1]-k[f[0]],u=Math.max(f[0],z.a),o=Math.min(f[1],z.b);return u>o?0:g>EPS?s.h*(k[o+1]-k[u])/g:s.h};
act('st.pzr',b=>{const p=auPer(),i=+b.dataset.i,z0=auAlle()[i];if(!z0)return;sheet({title:z0.t,wide:true,html:()=>{const z=auWerte(z0),l=lage().l.filter(s=>s.e!==null&&s.e>=0).map(s=>[s,anteil(s,z0)]).filter(([,v])=>v>.04).sort((a,b)=>b[1]-a[1]);
 return h`<p class="mb">${auText(z)}</p>${konto(z.ges,z.kap)}<p class="mut mt mb">${l.length?'Die Zahl ist der Anteil, der in diesen Zeitraum fällt.':'In diesem Zeitraum steht nichts an.'}</p>${l.map(([s,v])=>zeile(s.x,`${std(v)}${v<s.h-.05?` von ${std(s.h)}`:''}${s.ohne?' angenommen':''}`))}
 ${z.voll&&on('glaetten')?h`<div class="row mt"><button type="button" class="b" data-act="st.glatt" data-p="${p}" data-i="${i}"${rwAus()}>Diese${p==='m'?'n Monat':' Woche'} entlasten</button></div>`:''}`}})});
P.slot('monate-kopf','auslastung',ms=>{const l=volleMonate(lastJetzt()).filter(z=>ms.includes(z.v.slice(0,7)));return l.length?h`<p class="mut mb">Zu voll${opt('auslastung.verteilt')?', wenn du erst in den Wochen vor dem Termin anfängst':''}: ${l.map(z=>ms.length>12?P.fMon(z.v):MON[+z.v.slice(5,7)-1]).join(', ')}. <button type="button" class="lnk" data-v="auslastung">Auslastung ansehen</button></p>`:''});

/* ==================== Auslastung glätten ==================== */
/* Geht die zu vollen Wochen der Reihe nach durch und verschiebt Schritte um ganze Wochen in freie.
   Zuerst die, auf die nichts wartet, dann die mit dem meisten Spielraum, dem spätesten Beginn und dem kleinsten Wert.
   Grenzen: feste und laufende Schritte bleiben, nichts über das Ende von Etappe oder Ziel, vor den Vorgänger oder nach den Nachfolger. */
function glaette(nur){
 const L=lage(),kum=kumul(),r=lastJetzt(),W=zeitraeume('w',Math.ceil(r.bis/7)+opt('glaetten.weit')+3),lw=W.map(z=>imZr(r.ges,z)),kw=W.map(z=>(kum[z.b+1]-kum[z.a])*grenze()),wn=new Int32Array(LANG);W.forEach((z,i)=>{for(let d=z.a;d<=z.b;d++)wn[d]=i});
 const mxW=opt('glaetten.weit'),vorz=opt('glaetten.vor'),t0=L.t0,l=[],von=new Map();
 const teile=(s,a,e)=>{const m=new Map(),f=fenster(a,e,s.h,kum),k=kum[f[1]+1]-kum[f[0]];for(let i=wn[f[0]];i<=wn[f[1]];i++){const z=W[i],u=Math.max(f[0],z.a),o=Math.min(f[1],z.b),v=k>EPS?s.h*(kum[o+1]-kum[u])/k:i===wn[f[1]]?s.h:0;if(v>0)m.set(i,v)}return m};
 const beg=c=>c.a!==null?c.a:fenster(null,c.e,c.s.h,kum)[1]-Math.ceil(c.s.h/Math.max(.1,woche()/7))+1;
 for(const s of L.l){if(s.e===null||s.e<0)continue;const[a,e]=spanne(s),c={s,a,e,t:teile(s,a,e),fest:!!s.x.fix||s.x.st==='laeuft',w:null,k:0};l.push(c);von.set(s.id,c)}
 /* Nachbarn über Verweise auf ganze Etappen hinweg */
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
 vorschau({title:'Auslastung glätten',text:g.mv.length?`Verschiebt ${pl(g.mv.length,'Schritt','Schritte')} um ganze Wochen. Danach sind ${g.nachher} statt ${g.vorher} Wochen zu voll. Feste Termine, Vorgänger und das Ende von Etappen und Zielen bleiben gewahrt.${g.nachher?' Der Rest lässt sich so nicht lösen: Dort hilft nur weniger Aufwand, mehr Zeit oder ein anderes Zielende.':''}`:'',
  zeilen:g.mv.map(m=>({...terminZeile(m.x,m.e),unter:`${ort(m.x)}, ${std(m.x.h||opt('termincheck.annahme'))}`})),label:n=>pl(n,'Schritt','Schritte')+' verschoben',leer:g.vorher?`${pl(g.vorher,'Woche ist','Wochen sind')} zu voll, aber kein Schritt lässt sich verschieben, ohne einen festen Termin, einen Vorgänger oder ein Zielende zu verletzen. Unter „Was wäre wenn“ siehst du, was sonst hilft.`:'Keine Woche ist zu voll. Es gibt nichts zu glätten.'})}
act('st.glatt',b=>{const{i,p}=b.dataset;b.closest('dialog')?.close();glattZeig(i===undefined?null:zeitraeume(p==='m'?'m':'w',p==='m'?122:524)[+i])});
P.hint({fn:'glaetten',id:'glaetten',run:()=>{const g=glattJetzt(),n=g.vorher-g.nachher;return n>0?[{id:'st-glaetten',art:'Auslastung',titel:`${pl(n,'zu volle Woche','zu volle Wochen')} entlasten`,text:`${pl(g.mv.length,'Schritt','Schritte')} mit Spielraum ${g.mv.length===1?'rückt':'rücken'} in freie Wochen. Du siehst vorher jede Änderung.`,gewinn:clamp(20+n*6,20,75),label:'Schritte verschoben',go:()=>glattZeig()}]:[]}});

/* ==================== Automatisch einplanen ==================== */
const apS=()=>{const s=S.stAp&&typeof S.stAp==='object'?S.stAp:{},gz=new Set(lage().ziele.map(g=>g.id));return{u:s.u==='alles'?'alles':'fehlt',r:['wert','frist','ziele'].includes(s.r)?s.r:'wert',aus:(Array.isArray(s.aus)?s.aus:[]).filter(i=>gz.has(i)),beg:s.beg!==false,so:s.so!==false,sp:clamp(Math.round(+s.sp||0),0,52)}};
const apSetz=w=>{S.stAp={...apS(),...w};keep();later()};
/* Schritte in Reichweite bekommen neue Tage. Alles andere bleibt stehen und behält seine Stunden. */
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
 /* Vom Ende her: Auf das Wochenende rückt ein Termin nur, solange niemand, der darauf wartet, vorher dran ist */
 const dran=j=>{const a=z[j];return y[j].neu?!a?Infinity:a.b!==null&&a.b>=a.S?a.b:a.E:l[j].fs>OHNE?l[j].fs:l[j].fe};
 for(let k=v.o.length;k--;){const i=v.o[k],a=z[i];if(!a)continue;const q=y[i],eng=Math.min(q.grz??Infinity,...nf(i).map(dran));if(o.so)a.E=runde(a.E,q.s.x,eng);a.b=apBeg(a,o);
  if(q.grz!==null&&a.E>Math.max(q.grz,6))a.spaet=a.E-q.grz;
  for(const j of nf(i))if(!y[j].neu&&a.E>dran(j)&&!(a.vor&&a.vor.d<=dran(j)))a.vor={x:y[j].s.x,d:dran(j),beg:l[j].fs>OHNE};if(a.vor)a.spaet=Math.max(a.spaet,a.E-a.vor.d)}
 y.forEach((q,i)=>{const g=L.ziele[q.s.z],j=je.get(g.id)||je.set(g.id,{g,l:[],ende:-1,h:0}).get(g.id),a=z[i];if(!q.neu){j.ende=Math.max(j.ende,q.s.e);return}
  if(!a){nicht.push(q.s);j.fehlt=true;return}j.l.push(a);j.ende=Math.max(j.ende,a.E);j.h+=q.s.h;zl.push(a)});
 return{zl,nicht,je:[...je.values()].filter(j=>j.l.length||j.fehlt),h:sum(zl,z=>z.s.h),spaet:zl.filter(z=>z.spaet)}})}
/* Beginn eintragen, wenn der Schritt länger als eine Woche läuft oder schon einen hatte. Was schon läuft, behält seinen. */
const apBeg=(z,o)=>z.s.x.st==='laeuft'&&z.s.s!==null&&z.s.s<=z.S?z.s.s:z.E-z.S>7&&o.beg||z.s.x.s?z.S:null;
const apSpaet=z=>z.vor?`„${z.vor.x.t}“ wartet darauf und ${z.vor.beg?'beginnt':'endet'} schon am ${fD(tg(z.vor.d))}`:`${dau(z.spaet)} später als gewünscht`;
const apZeilen=(o,p)=>{const zl=p.je.flatMap(j=>j.l.map(z=>{const e=tg(z.E),b=z.b===null?'':tg(z.b),q=terminZeile(z.s.x,e,{s:b,mit:a=>a.p&&!a.fix});return{...q,neu:b&&b!==e?`${fD(b)} bis ${fD(e)}`:fD(e),gr:j.g.x.t,unter:[z.s.x.p!==j.g.id&&ort(z.s.x).split(', ').slice(1).join(', '),std(z.s.h)+(z.s.ohne?' angenommen':'')].filter(Boolean).join(', '),warn:z.vor?apSpaet(z)+'.':q.warn}})).filter(z=>z.aend[0][1].e!==z.x.e||(z.aend[0][1].s||'')!==(z.x.s||''));
 /* Etappen wachsen mit, das Ende eines Ziels bleibt dein Wunsch */
 const et=elternZeilen(p.zl.map(z=>[z.s.id,tg(z.E)])).filter(z=>z.x.p).map(z=>({...z,gr:'Etappen, die mitwachsen'}));return[...zl,...et]};
act('st.apu',b=>apSetz({u:b.dataset.w}));act('st.apr',b=>apSetz({r:b.dataset.w}));
chg('st.apb',e=>apSetz({[e.dataset.k]:e.checked}));chg('st.apsp',e=>{e.defaultValue=e.value;apSetz({sp:+e.value})});
chg('st.apfu',e=>{const n=num(e.value);if(!(n>0))return later();e.defaultValue=e.value;P.setFn({'autoplan.fuellen':clamp(Math.round(n),30,100)},'Höchstwert gespeichert')});
chg('st.apz',e=>{const o=apS();apSetz({aus:e.checked?o.aus.filter(i=>i!==e.value):[...o.aus,e.value]})});
act('st.apalle',b=>apSetz({aus:b.dataset.w==='1'?[]:lage().ziele.map(g=>g.id)}));
act('st.apfehlt',b=>{S.stAp={...apS(),u:'fehlt',aus:[]};keep();b.closest('dialog')?.close();P.go('autoplan')});
act('st.apok',()=>{const o=apS(),p=einplanen(o),zl=apZeilen(o,p);vorschau({title:'Einplanen',text:`${pl(p.zl.length,'Schritt','Schritte')} mit zusammen ${stdT(p.h)}, höchstens ${opt('autoplan.fuellen')} % deiner Stunden verplant.${p.spaet.length?` ${pl(p.spaet.length,'Schritt wird','Schritte werden')} trotzdem später fertig als gewünscht.`:''}`,zeilen:zl,label:n=>pl(n,'Termin','Termine')+' eingeplant'})});
view({id:'autoplan',fn:'autoplan',gr:G,name:'Einplanen',html(){
 const L=lage(),kopf=h`<h2>Automatisch einplanen</h2>`;if(!L.l.length)return h`<div class="kopf">${kopf}</div>${keinPlan()}`;
 const o=apS(),p=einplanen(o),zl=apZeilen(o,p),wz=L.ziele.filter(g=>!g.park&&g.off.length),an=wz.filter(g=>!o.aus.includes(g.id)),ende=p.zl.length?Math.max(...p.zl.map(z=>z.E)):-1,fest=L.l.filter(s=>s.x.fix&&s.e!==null&&s.e>=0).length,um=L.l.filter(s=>s.x.fix&&s.e!==null&&s.e<0&&!o.aus.includes(L.ziele[s.z].id));
 return h`<div class="kopf">${kopf}<div class="row"><button type="button" class="b pri" data-act="st.apok"${zl.length&&P.rw?'':h` disabled`}>${zl.length?`Vorschau mit ${pl(zl.length,'Änderung','Änderungen')}`:'Nichts zu ändern'}</button></div>
 <p class="mut">Verteilt Schritte ab heute auf deine freien Stunden. Vorgänger kommen vor Nachfolgern, feste Termine bleiben stehen, und passt vor einer Frist nur eines von beiden, gewinnt die Frist.</p></div>
 <div class="st-ei"><div class="st-hb"><span class="st-lb">Was einplanen</span>${P.seg('st.apu',{fehlt:'Nur was fehlt',alles:'Alles neu'},o.u,'Was einplanen')}<small>${o.u==='fehlt'?'Schritte ohne Termin und überfällige. Alle anderen Termine bleiben.':'Jeder Schritt, der keinen festen Termin hat. Bisherige Termine gelten als späteste.'}</small></div>
 <div class="st-hb"><span class="st-lb">Was zuerst</span>${P.seg('st.apr',{wert:'Wertvolles',frist:'Frühe Fristen',ziele:'Ziele der Reihe nach'},o.r,'Was zuerst')}<small>${{wert:'Nach Wert, solange danach noch jede Frist zu halten ist.',frist:'Was zuerst fällig ist, kommt zuerst. So bleibt die größte Verspätung am kleinsten.',ziele:'Das oberste Ziel im Plan bekommt deine Stunden zuerst.'}[o.r]}</small></div>
 <div class="st-hb"><label class="st-lb" for="st-apsp">Frühestens in</label><span class="row"><input class="f st-kz" id="st-apsp" type="number" min="0" max="52" step="1" value="${o.sp}" data-chg="st.apsp"> Wochen anfangen</span><label class="st-lb" for="st-apfu">Höchstens verplanen</label><span class="row"><input class="f st-kz" id="st-apfu" type="number" min="30" max="100" step="5" value="${opt('autoplan.fuellen')}" data-chg="st.apfu"${rwAus()}> % der Stunden</span></div>
 <div class="st-hb"><label class="chk"><input type="checkbox" data-chg="st.apb" data-k="beg"${o.beg?h` checked`:''}>Bei langen Schritten auch den Beginn eintragen</label><label class="chk"><input type="checkbox" data-chg="st.apb" data-k="so"${o.so?h` checked`:''}>Termine auf das Wochenende legen</label></div></div>
 ${mehr('st-apz',`Ziele auswählen (${an.length} von ${wz.length})`,h`<div class="row mb"><button type="button" class="b klein" data-act="st.apalle" data-w="1">Alle</button><button type="button" class="b klein" data-act="st.apalle" data-w="0">Keine</button></div><div class="st-zw2">${wz.map(g=>h`<label class="chk" style="${P.col(g.x)}"><input type="checkbox" value="${g.id}" data-chg="st.apz"${o.aus.includes(g.id)?'':h` checked`}><span class="pt"></span>${g.x.t}</label>`)}</div>`)}
 ${satz({nach:fest?`${pl(fest,'Termin steht','Termine stehen')} fest.`:''})}
 ${p.zl.length||p.nicht.length?h`<div class="kzn st-kzn mt">${P.stat({name:'Eingeplant',wert:pl(p.zl.length,'Schritt','Schritte'),zusatz:stdT(p.h)})}${P.stat({name:'Letzter neuer Termin',wert:ende<0?'keiner':fD(tg(ende)),zusatz:ende<0?'':`in ${pl(Math.max(1,Math.round(ende/7)),'Woche','Wochen')}`})}${P.stat({name:'Später als gewünscht',wert:fN(p.spaet.length),zusatz:p.spaet.length?`höchstens ${dau(Math.max(...p.spaet.map(z=>z.spaet)))}`:p.nicht.length?`${pl(p.nicht.length,'Schritt','Schritte')} ohne Platz`:'alles rechtzeitig'})}</div>
 ${p.nicht.length?h`<section class="tafel mb"><h3>Passt nicht</h3><p>${pl(p.nicht.length,'Schritt findet','Schritte finden')} in den nächsten zehn Jahren keinen Platz: ${p.nicht.slice(0,6).map(s=>s.x.t).join(', ')}${p.nicht.length>6?' und weitere':''}. Mehr Stunden je Woche oder weniger Aufwand helfen.</p></section>`:''}
 ${p.spaet.length?h`<section class="tafel mb"><h3>${o.u==='fehlt'?'Vorher ist kein Platz':'Nicht alles wird rechtzeitig fertig'}</h3><p>${pl(p.spaet.length,'Schritt wird','Schritte werden')} später fertig als gewünscht${o.u==='fehlt'?', weil die Wochen davor schon voll sind. Bei „Alles neu“ rücken auch die anderen Schritte.':'. Mehr Stunden, weniger Aufwand oder ein zurückgestelltes Ziel helfen.'}</p><div class="row mt">${o.u==='fehlt'?h`<button type="button" class="b klein" data-act="st.apu" data-w="alles">Alles neu einplanen</button>`:hin('szenarien','szenarien','Was wäre wenn')}</div></section>`:''}
 ${um.length?h`<p class="mut mb st-lw">${um.length===1?'Ein fester Termin ist':`${um.length} feste Termine sind`} schon vorbei und ${um.length===1?'bleibt':'bleiben'}, wie ${um.length===1?'er ist':'sie sind'}: ${namen(um.slice(0,5).map(s=>s.x))}${um.length>5?`und ${um.length-5} weitere`:''}</p>`:''}
 ${p.je.map(j=>{const sp=j.g.soll!==null&&!j.g.aus&&j.ende>Math.max(6,j.g.soll),zs=j.l.filter(z=>z.spaet).length;return h`<details class="st-ag" style="${P.col(j.g.x)}" data-auf="ap-${j.g.id}"${P.auf('ap-'+j.g.id)}><summary><span class="st-an2">${j.g.x.t}</span><span class="st-am">${pl(j.l.length,'Schritt','Schritte')}, fertig ${j.ende<0?'offen':fD(tg(j.ende))}</span>${j.g.soll===null||j.g.aus?mark('kein Zielende',''):sp?mark(`${dau(j.ende-j.g.soll)} nach dem Zielende`,'schlecht'):mark('vor dem Zielende','gut')}${zs&&!sp?mark(`${zs} später als gewünscht`,'schlecht'):''}</summary>
  ${j.l.slice().sort((a,b)=>a.E-b.E||a.S-b.S).map(z=>{const b=z.b===null?'':tg(z.b),e=tg(z.E);return h`<div class="st-ap"><span class="st-ot"><button type="button" class="ti" data-ed="${z.s.id}">${P.brk(z.s.x.t)}</button><small>${[z.s.x.e?`bisher ${fD(z.s.x.e)}`:'bisher ohne Termin',std(z.s.h)+(z.s.ohne?' angenommen':'')].join(', ')}${z.spaet?h`, <span class="late">${apSpaet(z)}</span>`:''}</small></span><span class="due">${b&&b!==e?h`${fD(b)} bis `:''}${fD(e)}</span><button type="button" class="b klein" data-act="st.fix" data-id="${z.s.id}" data-d="${e}"${rwAus()}>Festhalten</button></div>`})}</details>`})}`
 :P.empty(!an.length?'Kein Ziel ist ausgewählt.':o.u==='fehlt'?'Jeder offene Schritt hat einen Termin, und nichts ist überfällig.':'Hier gibt es nichts einzuplanen. Alle Termine stehen fest.',h`<div class="row">${!an.length?h`<button type="button" class="b" data-act="st.apalle" data-w="1">Alle Ziele auswählen</button>`:o.u==='fehlt'?h`<button type="button" class="b" data-act="st.apu" data-w="alles">Alles neu einplanen</button>`:''}</div>`)}
 ${mehr('st-apw','So wird gerechnet',h`<div class="st-tx"><p>Zuerst bekommen feste Termine und alle Schritte, die nicht neu geplant werden, ihre Stunden in den Tagen davor. Dann kommen die übrigen der Reihe nach dran, jeder so früh wie möglich, aber frühestens ${pl(opt('prognose.vorlauf'),'Woche','Wochen')} vor seinem bisherigen Termin. Große Schritte laufen über mehrere Wochen.</p><p>Muss jemand auf einen Schritt warten, erbt dieser die frühere Frist und den höheren Wert. Das Ende eines Ziels wird nie verändert, Etappen wachsen mit, wenn ihre Schritte später enden.</p><p>Soll ein Termin bei künftigen Läufen stehen bleiben, tippe auf „Festhalten“.</p></div>`)}`}});
act('st.fix',b=>{const x=it(b.dataset.id),d=okD(b.dataset.d||'');if(x)P.patch(x.id,{fix:1,...(d?{e:d,...(x.s>d?{s:''}:{})}:{})},'Termin festgehalten')});
P.aktion({fn:'',id:'st-fix',name:x=>x.fix?'Termin freigeben':'Termin festhalten',test:x=>!!x.e&&!done(x)&&['autoplan','glaetten','szenarien','konflikte'].some(on),run:x=>P.patch(x.id,{fix:x.fix?0:1},x.fix?'Termin freigegeben':'Termin festgehalten')});
P.aktion({fn:'autoplan',id:'st-ap',name:'Automatisch einplanen',test:x=>!parked(x)&&P.leaves(x).some(k=>k.p&&k.st!=='fertig'),run:x=>{const z=root(x).id;S.stAp={...apS(),aus:lage().ziele.map(g=>g.id).filter(i=>i!==z)};S.auf['ap-'+z]=true;keep();P.go('autoplan')}});
P.hint({fn:'autoplan',id:'autoplan',run:()=>{const o={u:'fehlt',r:'wert',aus:[],beg:true,so:true,sp:0},n=lage().l.filter(s=>(s.e===null||s.e<0)&&!s.x.fix).length;return n?[{id:'st-autoplan',art:'Einplanen',titel:`${pl(n,'Schritt braucht','Schritte brauchen')} einen Termin`,text:'Ohne Termin oder überfällig. Der Planer schlägt freie Wochen vor, du siehst vorher jede Änderung.',gewinn:clamp(15+n*2,15,60),label:'Eingeplant',go:()=>{S.stAp=o;keep();P.go('autoplan')}}]:[]}});

/* ==================== Soll und Ist ==================== */
const siS=()=>{const s=S.stSi&&typeof S.stSi==='object'?S.stSi:{};return{z:it(s.z)?s.z:'',e:s.e==='h'?'h':'s',a:!!s.a,r:s.r==='alles'?'alles':'jahr'}};
const siSetz=w=>{S.stSi={...siS(),...w};keep();later()};
/* Termin eines Schritts, sonst der von Etappe oder Ziel. „Ursprünglich“ nimmt den ersten, bevor er verschoben wurde. */
const planTag=(x,alt)=>{if(x.e)return alt&&x.e0?x.e0:x.e;for(const a of anc(x))if(a.e)return alt&&a.e0?a.e0:a.e;return''};
/* Stand eines Ziels oder aller: Gewicht 1 oder Stunden je Schritt */
function stand(z,e,alt){return memo('st-si'+z+'|'+e+(alt?1:0),()=>{
 const T=today(),an=opt('termincheck.annahme'),g=e==='h'?x=>x.h||an:()=>1,l=(z?P.leaves(it(z)).filter(x=>x.p):P.steps()).filter(x=>!parked(x)),soll=[],ist=[];let ges=0,ohneT=0,n=0,d=0;
 for(const x of l){const w=g(x),p=planTag(x,alt);n++;ges+=w;if(p)soll.push([p,w]);else ohneT++;if(x.st==='fertig'){d++;ist.push([x.d||(p&&p<T?p:T),w])}}
 const ord=(a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0;soll.sort(ord);ist.sort(ord);const bis=(l,t)=>{let s=0;for(const[d,w]of l){if(d>t)break;s+=w}return s},sH=bis(soll,T),iH=bis(ist,T),q=sH>0?iH/sH*100:null;
 /* Tempo aus den letzten Wochen, frühestens seit dem ersten erledigten Schritt */
 const W=opt('burnup.wochen'),a0=addD(T,-7*W+1),a=ist.length&&ist[0][0]>a0?ist[0][0]:a0,fen=ist.filter(([d])=>d>=a),wo=(diffD(a,T)+1)/7,rate=fen.length>=3&&wo>=2?sum(fen,f=>f[1])/wo:0,rest=ges-iH;
 return{l,n,d,ges,soll,ist,sH,iH,q,ohneT,bis,rate,fen:fen.length,wo,ende:rate>0&&rest>0?addD(T,Math.min(9000,Math.ceil(rest/rate*7))):'',fertig:rest<=1e-9&&ges>0,erst:[soll[0]?.[0],ist[0]?.[0]].filter(Boolean).sort()[0]||'',letzt:soll.length?soll[soll.length-1][0]:''}})}
const siWort=s=>s.fertig?['erledigt','gut']:s.q===null?['nichts fällig','']:s.q>=95?['im Plan','gut']:s.q>=85?['etwas zurück','']:['gefährdet','schlecht'];
act('st.sie',b=>siSetz({e:b.dataset.w}));act('st.sir',b=>siSetz({r:b.dataset.w}));act('st.siz',b=>siSetz({z:b.dataset.id||''}));chg('st.sizw',e=>siSetz({z:e.value}));chg('st.sia',e=>siSetz({a:e.checked}));
view({id:'sollist',fn:'burnup',gr:G,name:'Soll und Ist',html(){
 const o=siS(),kopf=h`<h2>Soll und Ist</h2>`,s=stand(o.z,o.e,o.a);if(!stand('','s',false).n)return h`<div class="kopf">${kopf}</div>${keinPlan()}`;
 const T=today(),f=n=>o.e==='h'?std(n):fN(n),W=opt('burnup.wochen'),J=+T.slice(0,4),jv=[J+'-01-01',P.spanne()[0]].sort()[1],neu=jv.slice(5)>='11',jb=J+neu+'-12-31',jahr=neu?`${J}/${String(J+1).slice(2)}`:String(J),lang=s.letzt&&s.erst&&diffD(s.erst,s.letzt)>550,von=o.r==='jahr'&&lang?jv:[s.erst,T].filter(Boolean).sort()[0]||T,bis=o.r==='jahr'&&lang?jb:[s.letzt,T,s.ende&&s.ende<addD(s.letzt||T,400)?s.ende:''].filter(Boolean).sort().pop();
 const tage=Math.max(7,diffD(von,bis)),n=Math.min(52,Math.max(6,Math.round(tage/7))),x=[...new Set([...Array.from({length:n+1},(_,i)=>addD(von,Math.round(tage*i/n))),...(T>=von&&T<=bis?[T]:[])])].sort(),t1=x.map(d=>s.bis(s.soll,d)),t2=x.map(d=>d<=T?s.bis(s.ist,d):null),t3=x.map(d=>s.rate&&!s.fertig&&d>=T?Math.min(s.ges,s.iH+s.rate*diffD(T,d)/7):null);
 const[w,art]=siWort(s),lab=d=>fDk(d)+(tage>400?d.slice(2,4):''),gz=lage().ziele.filter(g=>!g.park&&g.n).map(g=>({g,s:stand(g.id,o.e,o.a)})),r=z=>z.s.fertig?1e6:z.s.q===null?1e5:z.s.q;
 return h`<div class="kopf">${kopf}<div class="row"><label class="row st-wl"><span class="mut">Ziel</span><select class="f st-sel" data-chg="st.sizw" data-k="sizw"><option value="">Alle Ziele</option>${gz.map(({g})=>h`<option value="${g.id}"${o.z===g.id?h` selected`:''}>${g.x.t}</option>`)}</select></label>${P.seg('st.sie',{s:'Schritte',h:'Stunden'},o.e,'Gezählt wird')}</div></div>
 <div class="kzn st-kzn">${P.stat({name:'Erledigt',wert:`${f(s.iH)} von ${f(s.ges)}`,zusatz:fP(s.ges?s.iH/s.ges*100:0)})}${P.stat({name:'Bis heute geplant',wert:f(s.sH),zusatz:s.sH>s.iH+1e-9?`${f(s.sH-s.iH)} ${rdH(s.sH-s.iH)===1?'fehlt':'fehlen'}`:s.sH?'eingeholt':'noch nichts fällig'})}${P.stat({name:'Stand',wert:w[0].toUpperCase()+w.slice(1),zusatz:s.q===null?'':`${fP(s.q)} des Solls`,tip:'Erledigt geteilt durch bis heute geplant: ab 95 % im Plan, 85 bis 94 % etwas zurück, darunter gefährdet'})}${P.stat({name:'Führt dahin',wert:s.fertig?'erledigt':s.ende?fD(s.ende):'offen',zusatz:s.fertig?'':s.ende?s.letzt?s.ende>s.letzt?`${dau(diffD(s.letzt,s.ende))} nach dem letzten Termin`:'vor dem letzten Termin':'':`zu wenig Daten`,tip:`Wenn es weitergeht wie in den letzten ${W} Wochen`})}</div>
 ${lang?h`<div class="row mb">${P.seg('st.sir',{jahr,alles:'Ganzer Plan'},o.r,'Zeitraum')}</div>`:''}
 ${P.chart.line({id:'st-si',x:x.map(lab),series:[{name:'Soll',color:'var(--mut)',v:t1},{name:'Erledigt',color:'var(--act)',v:t2},...(t3.some(v=>v!==null)&&s.rate?[{name:'Trend',color:'color-mix(in srgb,var(--act) 50%,var(--bg))',v:t3}]:[])],fmt:f,label:'Geplante und erledigte Arbeit über die Zeit',h:230,kopf:'Bis',max:o.r==='alles'||!lang?s.ges:undefined})}
 <p class="mut mt">${s.d?s.rate?`Trend: In den letzten ${fN(s.wo,0)} Wochen waren es ${f(Math.round(s.rate*10)/10)}${o.e==='h'?'':s.rate===1?' Schritt':' Schritte'} je Woche. Die Linie rechnet damit einfach weiter.`:`Für einen Trend braucht es mindestens drei erledigte Schritte in den letzten ${W} Wochen, bisher ${s.fen<2?'ist es '+wort(s.fen):'sind es '+wort(s.fen)}.`:'Noch ist nichts erledigt. Sobald du Schritte abhakst, erscheint hier die zweite Linie.'}${s.ohneT?` ${pl(s.ohneT,'Schritt','Schritte')} ohne Termin ${s.ohneT===1?'steckt':'stecken'} nicht im Soll.`:''}${o.e==='h'&&s.l.some(x=>!x.h)?` Schritte ohne Schätzung zählen ${stdT(opt('termincheck.annahme'))}.`:''}</p>
 <label class="chk mt"><input type="checkbox" data-chg="st.sia" data-k="sia"${o.a?h` checked`:''}>Gegen die ursprünglichen Termine rechnen, bevor sie verschoben wurden</label>
 <h3 class="st-h">Stand je Ziel</h3><div class="st-sg">${gz.sort((a,b)=>r(a)-r(b)||a.g.i-b.g.i).map(({g,s})=>{const[w,a]=siWort(s);return h`<div class="st-sr${o.z===g.id?' st-hv':''}" style="${P.col(g.x)}"><span class="st-zn"><span class="pt"></span><button type="button" class="ti" data-act="st.siz" data-id="${o.z===g.id?'':g.id}">${P.brk(g.x.t)}</button></span>${P.chart.meter(s.ges?s.iH/s.ges*100:0,{pace:s.ges?s.sH/s.ges*100:0,color:P.chart.color(g.b),name:g.x.t})}<span class="st-sw">${f(s.iH)} von ${f(s.ges)}<small>geplant ${f(s.sH)}</small></span>${mark(w,a)}</div>`})}</div>
 <p class="mut mt">Der Balken zeigt, was erledigt ist, der Strich, was bis heute geplant war.</p>`}});
P.slot('uebersicht','burnup',()=>{const s=stand('','s',false);if(!s.n)return'';const[w]=siWort(s),z=lage().ziele.filter(g=>!g.park&&g.n).map(g=>[g,stand(g.id,'s',false)]).filter(([,s])=>s.q!==null&&s.q<85&&!s.fertig).sort((a,b)=>a[1].q-b[1].q);return h`<section class="tafel"><h3>Soll und Ist</h3><p><b>${w[0].toUpperCase()+w.slice(1)}</b>${s.q===null?'':`: ${s.iH} erledigt, bis heute geplant ${s.sH}`}.</p>${z.length?h`<p class="mut st-lw">Am weitesten zurück: ${namen(z.slice(0,3).map(([g])=>g.x))}</p>`:''}<button type="button" class="b klein mt" data-v="sollist">Soll und Ist öffnen</button></section>`});

/* ==================== Konflikte ==================== */
const KA={vorg:['Reihenfolge','Ein Vorgänger endet erst, wenn sein Nachfolger schon läuft oder fertig sein soll.'],zeit:['Außerhalb des Zeitraums','Ein Eintrag liegt vor dem Beginn oder nach dem Ende von Etappe oder Ziel.'],dreh:['Ende vor Beginn','Beginn und Ende sind vertauscht.'],kurz:['Zeitraum zu kurz','Zwischen Beginn und Ende hast du weniger Stunden, als der Schritt braucht.'],fest:['Fester Termin in voller Woche','Der Termin steht fest, die Woche ist aber schon zu voll.'],park:['Vorgänger geparkt','Ein Eintrag wartet auf etwas, das geparkt ist, und käme so nie dran.'],kreis:['Im Kreis','Einträge warten gegenseitig aufeinander.']};
const offenE=x=>!done(x)&&!parked(x),ebene=x=>x.p?'Etappe':'Ziel';
/* Letzter Termin eines Eintrags: der eigene, sonst der späteste seiner offenen Schritte */
const endeVon=x=>x.e||P.leaves(x).filter(k=>k.st!=='fertig'&&k.e).map(k=>k.e).sort().pop()||'';
const brauchtTage=x=>Math.max(1,Math.ceil((x.h||opt('termincheck.annahme'))/Math.max(.1,woche()/7)));
/* Alle Eltern, die für ein neues Ende zu früh aufhören, wachsen mit. Steht einer davon fest, geht dieser Vorschlag nicht (null). */
const dehne=(x,e)=>{const l=anc(x).filter(a=>a.e&&a.e<e);return l.some(a=>a.fix)?null:l.map(a=>[a.id,{e}])};
const konflikte=()=>memo('st-kf',()=>{
 const r=[],L=lage(),T=today(),k=kumul(),mitDp=on('abhaengig'),paar=new Set(),N=d=>nr(d)-L.t0,add=(art,x,sch,text,fix)=>r.push({id:art+'-'+x.id+(sch?'-'+sch:''),art,x,text,fix:fix.filter(Boolean)});
 /* Ziele und Etappen zuerst: Was dort schon gemeldet ist, wird bei ihren Schritten nicht wiederholt */
 for(const x of P.items().filter(offenE).sort((a,b)=>anc(a).length-anc(b).length)){
  if(x.s&&x.e&&x.s>x.e){add('dreh',x,'',`Beginn ${fD(x.s)}, Ende ${fD(x.e)}.`,[!x.fix&&{t:'Beginn und Ende tauschen',aend:[[x.id,{s:x.e,e:x.s}]],m:'Beginn und Ende getauscht'},{t:'Beginn entfernen',aend:[[x.id,{s:''}]],m:'Beginn entfernt'}]);continue}
  const ae=anc(x).find(a=>a.e),as=anc(x).find(a=>a.s);
  if(ae&&x.e&&x.e>ae.e)add('zeit',x,'e',`Endet am ${fD(x.e)}, „${ae.t}“ schon am ${fD(ae.e)}.`,[!x.fix&&ae.e>=T&&{t:`Auf ${fD(ae.e)} vorziehen`,aend:[[x.id,{e:ae.e,...(x.s?{s:addD(x.s,-diffD(ae.e,x.e))}:{})}]],m:'Vorgezogen'},dehne(x,x.e)&&{t:`${ebene(ae)} bis ${fD(x.e)} verlängern`,aend:dehne(x,x.e),m:'Verlängert'}]);
  else if(as&&(x.s||x.e)&&(x.s||x.e)<as.s){const s=x.s||x.e;add('zeit',x,'s',`${x.s?'Beginnt':'Endet'} am ${fD(s)}, „${as.t}“ beginnt erst am ${fD(as.s)}.`,[!x.fix&&!(ae&&addD(x.e||s,diffD(s,as.s))>ae.e)&&{t:`Auf ${fD(as.s)} verschieben`,aend:[[x.id,{...(x.s?{s:as.s}:{}),...(x.e?{e:addD(x.e,diffD(s,as.s))}:{})}]],m:'Verschoben'},!anc(x).some(a=>a.fix&&a.s>s)&&{t:`${ebene(as)} schon am ${fD(s)} beginnen`,aend:anc(x).filter(a=>a.s&&a.s>s).map(a=>[a.id,{s}]),m:'Beginn vorgezogen'}])}
  if(x.s&&x.e&&x.h>0&&!kids(x.id).length&&x.p&&x.e>=T){const a=Math.max(0,N(x.s)),b=Math.min(LANG-1,N(x.e)),hat=k[b+1]-k[a];if(x.h>hat+.5){let e=b;while(e<LANG-1&&k[e+1]-k[a]<x.h)e++;let s=a;while(s>0&&k[b+1]-k[s]<x.h)s--;const ed=dat(L.t0+runde(e,x)),eng=dehne(x,ed),frueh=k[b+1]-k[s]>=x.h;
   add('kurz',x,'',`Vom ${fD(x.s)} bis ${fD(x.e)} hast du ${stdT(hat)}, der Schritt braucht ${stdT(x.h)}.`,[frueh&&{t:`Schon am ${fD(dat(L.t0+s))} beginnen`,aend:[[x.id,{s:dat(L.t0+s)}]],m:'Beginn vorgezogen'},!x.fix&&eng&&{t:`Bis ${fD(ed)} verlängern`,aend:[[x.id,{e:ed}],...eng],m:'Verlängert'}])}}
  if(!mitDp)continue;
  for(const o of[x,...anc(x)])for(const i of dpl(o)){const p=it(i);if(!p||done(p))continue;const ohne={t:'Verknüpfung lösen',aend:[[o.id,{dp:dpl(o).filter(z=>z!==i).join(' ')}]],m:'Verknüpfung gelöst'};
   if(parked(p)){if(o===x)add('park',x,p.id,`Wartet auf „${p.t}“, das ist geparkt.`,[p.st==='geparkt'&&{t:'Vorgänger wieder aufnehmen',aend:[[p.id,{st:'offen'}]],m:'Wieder aufgenommen'},ohne]);continue}
   const pe=endeVon(p),b=x.s||x.e;if(!pe||!b||(x.s?pe<=x.s:pe<=x.e)||anc(x).some(a=>paar.has(a.id+'|'+i)))continue;paar.add(x.id+'|'+i);
   const n=x.s?diffD(x.s,pe):0,ne=x.s?(x.e?addD(x.e,n):''):addD(pe,brauchtTage(x)),pneu=x.s||addD(x.e,-brauchtTage(x)),pp=!kids(p.id).length&&!p.fix&&pneu>=T&&p.e;
   const eng=ne?dehne(x,ne):[];
   add('vorg',x,p.id,`Wartet auf „${p.t}“ bis ${fD(pe)}, ${x.s?`beginnt aber schon am ${fD(x.s)}`:`soll aber am ${fD(x.e)} fertig sein`}.`,[!x.fix&&eng&&{t:(ne?`Auf ${x.s&&pe<ne?fDk(pe)+' bis ':''}${fD(ne)} verschieben`:`Beginn auf ${fD(pe)}`)+(eng.length?`, ${eng.map(z=>ebene(it(z[0]))).join(' und ')} mit verlängern`:''),aend:[[x.id,{...(x.s?{s:pe}:{}),...(ne?{e:ne}:{})}],...eng],m:'Verschoben'},pp&&{t:`Vorgänger auf ${fD(pneu)} vorziehen`,aend:[[p.id,{e:pneu,...(p.s?{s:addD(p.s,-diffD(pneu,p.e))}:{})}]],m:'Vorgänger vorgezogen'},ohne])}}
 if(mitDp){const g=grund(),name=i=>it(i[0]==='§'?i.slice(1):i);for(const[i,j]of g.v.kreis){const a=name(g.l[i].id),b=name(g.l[j].id);if(!a||!b)continue;
  /* Die Verknüpfung kann an der Etappe oder am Ziel hängen, und sie kann auf eine Etappe zeigen, in der der andere Schritt liegt */
  const kreise=[[a,b],[b,a]].map(([x,y])=>{const zu=new Set([y.id,...anc(y).map(z=>z.id),...desc(y).map(z=>z.id)]),w=[x,...anc(x),...desc(x)].find(z=>dpl(z).some(d=>zu.has(d)));return w&&{t:`„${w.t}“ nicht mehr warten lassen`,aend:[[w.id,{dp:dpl(w).filter(d=>!zu.has(d)).join(' ')}]],m:'Verknüpfung gelöst'}});
  add('kreis',a,b.id,`„${a.t}“ und „${b.t}“ warten aufeinander. Eine der Verknüpfungen muss weg.`,kreise)}}
 if(on('auslastung')){const W=zeitraeume('w',524),l=lastJetzt();for(const s of L.l){if(!s.x.fix||s.e===null||s.e<0)continue;const z=W.find(z=>s.e<=z.b);if(!z)continue;const g=imZr(l.ges,z),h1=l.kum[z.b+1]-l.kum[z.a];if(zuVoll(g,h1))add('fest',s.x,'',`${z.t}: ${std(g)} geplant, ${std(h1)} verfügbar.`,[on('glaetten')&&{t:'Andere Schritte verschieben',go:()=>glattZeig(z)},{t:'Termin freigeben',aend:[[s.id,{fix:0}]],m:'Termin freigegeben'}])}}
 const o=Object.keys(KA);return r.sort((a,b)=>o.indexOf(a.art)-o.indexOf(b.art)||(a.x.e||'9').localeCompare(b.x.e||'9'))});
const opsVon=aend=>{const m=new Map();for(const[k,p]of aend)m.set(k,{...(m.get(k)||{}),...p});return[...m].filter(([k])=>it(k)).map(([k,p])=>[k,{...it(k),...p}])};
act('st.kfix',b=>{const c=konflikte().find(c=>c.id===b.dataset.id),f=c?.fix[+b.dataset.n];if(!f)return;if(f.go)f.go();else save(opsVon(f.aend),f.m)});
act('st.kalle',()=>vorschau({title:'Konflikte beheben',text:'Für jeden Konflikt der erste Vorschlag. Danach prüft der Planer noch einmal, manches löst sich gemeinsam.',kopf:['Problem','Lösung'],breit:true,zeilen:konflikte().filter(c=>c.art!=='fest'&&c.fix.some(f=>f.aend)).map(c=>{const f=c.fix.find(f=>f.aend);return{x:c.x,t:c.x.t,unter:ort(c.x),alt:c.text,neu:f.t,aend:f.aend,gr:KA[c.art][0]}}),label:n=>pl(n,'Konflikt','Konflikte')+' behoben'}));
view({id:'konflikte',fn:'konflikte',gr:G,name:'Konflikte',html(){
 const l=konflikte(),kopf=h`<h2>Konflikte</h2>`,arten=[...new Set(l.map(c=>c.art))];
 if(!l.length)return h`<div class="kopf">${kopf}</div>${P.items().length?P.empty('Kein Termin widerspricht einem anderen.',hin('termincheck','termincheck','Termincheck ansehen','b')):keinPlan()}<p class="mut mt">Geprüft werden: ${Object.values(KA).map(k=>k[0]).join(', ')}.</p>`;
 return h`<div class="kopf">${kopf}${l.length>1?h`<button type="button" class="b" data-act="st.kalle"${rwAus()}>Alle Vorschläge ansehen</button>`:''}<p class="mut">${pl(l.length,'Stelle, an der','Stellen, an denen')} sich dein Plan widerspricht. Jede Lösung lässt sich rückgängig machen.</p></div>
 ${arten.map(a=>h`<section class="st-kg"><h3>${KA[a][0]}</h3><p class="mut">${KA[a][1]}</p>${l.filter(c=>c.art===a).slice(0,100).map(c=>h`<div class="st-kf" style="${P.col(c.x)}"><span class="pt"></span><span class="st-ot"><button type="button" class="ti" data-ed="${c.x.id}">${P.brk(c.x.t)}</button><small>${ort(c.x)}</small><span class="st-kt">${c.text}</span></span><span class="row">${c.fix.map((f,n)=>h`<button type="button" class="b klein" data-act="st.kfix" data-id="${c.id}" data-n="${n}"${rwAus()}>${f.t}</button>`)}${c.fix.length?'':h`<button type="button" class="b klein" data-ed="${c.x.id}">Öffnen</button>`}</span></div>`)}</section>`)}`}});
P.hook('zahl:strategie','konflikte',()=>konflikte().length);
P.hint({fn:'konflikte',id:'konflikte',run:()=>konflikte().filter(c=>c.art!=='fest'&&c.fix.some(f=>f.aend)).slice(0,10).map(c=>{const f=c.fix.find(f=>f.aend);return{id:'st-kf-'+c.id,art:'Konflikt',titel:c.x.t,text:`${c.text} Vorschlag: ${f.t}.`,gewinn:c.art==='kreis'||c.art==='park'?70:c.art==='vorg'?60:45,label:f.m,ops:()=>opsVon(f.aend)}})});

/* ==================== Vorgänger ==================== */
const nachM=()=>memo('st-nf',()=>{const m=new Map();for(const x of P.items())for(const i of dpl(x))if(it(i))(m.get(i)||m.set(i,[]).get(i)).push(x);return m});
/* Offene Vorgänger, auch die von Etappe und Ziel geerbten */
const wartet=()=>memo('st-wt',()=>{const m=new Map();if(on('abhaengig'))for(const x of P.items()){const l=[x,...anc(x)].flatMap(dpl);if(!l.length||done(x))continue;const r=[...new Set(l)].map(it).filter(p=>p&&p!==x&&!done(p));if(r.length)m.set(x.id,r)}return m});
P.provide('blockiert','abhaengig',x=>wartet().get(x.id)||[]);
const freiSeit=()=>memo('st-fs',()=>{const m=new Map(),T=today(),n=opt('abhaengig.frei');if(!on('abhaengig'))return m;for(const x of P.items()){if(!dpl(x).length||!offenE(x)||wartet().has(x.id))continue;let d='';for(const i of dpl(x)){const p=it(i);if(!p)continue;const e=[p,...desc(p)].map(z=>z.d||'').sort().pop();if(e>d)d=e}if(d&&diffD(d,T)<=n)m.set(x.id,d)}return m});
const kurzT=t=>t.length>30?t.slice(0,28).replace(/\s+\S*$/,'')+' …':t;
P.badge('abhaengig',(x,wo)=>{const w=wartet().get(x.id);if(w){if(wo==='zeitplan')return'';return h`<span class="mk st-ww" data-tip="${w.map(p=>p.t).join('\n')}">wartet auf ${w.length===1?`„${kurzT(w[0].t)}“`:`${w.length} Vorgänger`}</span>`}const d=freiSeit().get(x.id);return d&&wo!=='zeitplan'?h`<span class="mk gutt st-ww" data-tip="Der letzte Vorgänger ist seit ${fD(d)} fertig">jetzt frei</span>`:''});
/* Führt eine Kette von diesem Vorgänger zurück zum Eintrag? Dann würde er am Ende auf sich selbst warten. */
function kreisUeber(id,p0,ziel){
 const x=id&&it(id),tabu=new Set([id,...(x?desc(x).map(a=>a.id):[])]),pa=p0&&it(p0);if(pa)for(const a of[pa,...anc(pa)])tabu.add(a.id);if(tabu.has(ziel))return true;
 const ge=new Set(),q=[ziel];while(q.length){const i=q.pop();if(tabu.has(i))return true;if(ge.has(i))continue;ge.add(i);const y=it(i);if(y)for(const z of[y,...anc(y),...desc(y)])if(z.id!==id&&!(pa&&anc(pa).concat(pa).includes(z)))q.push(...dpl(z))}return false}
const dpFehler=x=>{if(!x.id&&!x.dp)return'';for(const i of dpl(x)){const v=it(i);if(v&&kreisUeber(x.id,x.p,i))return`„${v.t}“ geht nicht als Vorgänger: Er gehört zu diesem Eintrag oder wartet selbst auf ihn. Das ergäbe einen Kreis.`}return''};
P.hook('pruefen','abhaengig',dpFehler);
const verwandt=x=>[x.id,...anc(x).map(a=>a.id),...desc(x).map(a=>a.id)];
async function waehleVor(x){const alt=dpl(x),r=await P.pick({title:`Worauf wartet „${x.t}“?`,multi:true,sel:alt,not:verwandt(x),filter:y=>!done(y)&&!parked(y)||alt.includes(y.id)});if(!r)return;const f=dpFehler({...x,dp:r.join(' ')});if(f){toast(f);return}P.patch(x.id,{dp:r.join(' ')},r.length?'Vorgänger gespeichert':'Vorgänger entfernt')}
P.aktion({fn:'abhaengig',id:'st-dp',name:'Vorgänger wählen',test:x=>!done(x),run:waehleVor});
act('st.dp',b=>{const x=it(b.dataset.id);b.closest('dialog')?.close();if(x)waehleVor(x)});
const vorNeu=async()=>{const r=await P.pick({title:'Welcher Eintrag soll warten?',filter:x=>!done(x)&&!parked(x)});const x=r&&it(r[0]);if(x)waehleVor(x)};act('st.dpneu',vorNeu);
act('st.dpweg',b=>{const x=it(b.dataset.id);if(x)P.patch(x.id,{dp:dpl(x).filter(i=>i!==b.dataset.w).join(' ')},'Verknüpfung gelöst')});

/* Schritte nacheinander verketten: Reihenfolge festlegen, dann wartet jeder auf den davor */
function verketten(x){
 const et=kids(x.id).some(k=>kids(k.id).length&&offenE(k)),nachE=l=>l.slice().sort((a,b)=>(planTag(a)||'9999').localeCompare(planTag(b)||'9999')||a.ord-b.ord),
 quelle=w=>w==='e'?nachE(kids(x.id).filter(offenE)):nachE(P.leaves(x).filter(k=>k.p&&offenE(k)&&k.st!=='fertig'));let was='s',l=quelle('s'),an=new Set(l.map(k=>k.id));
 const html=()=>h`<p class="mb">Jeder wartet auf den vorigen. Bring sie in die richtige Folge und nimm heraus, was unabhängig ist.</p>${et?P.seg('st.vkw',{s:'Alle Schritte',e:'Etappen'},was,'Was verketten'):''}
 <div class="st-vl2">${l.map((k,i)=>h`<div class="st-vkz${an.has(k.id)?'':' weg'}" style="${P.col(k)}"><label class="ck"><input type="checkbox" value="${k.id}" data-chg="st.vkc" data-k="vk${k.id}"${an.has(k.id)?h` checked`:''} aria-label="${k.t} verketten"></label><span class="st-ot">${k.t}<small>${[k.p!==x.id&&it(k.p)?.t,planTag(k)&&fD(planTag(k))].filter(Boolean).join(', ')}</small></span><button type="button" class="b klein" data-act="st.vkm" data-id="${k.id}" data-w="-1"${i?'':h` disabled`} aria-label="${k.t} nach oben">Hoch</button><button type="button" class="b klein" data-act="st.vkm" data-id="${k.id}" data-w="1"${i<l.length-1?'':h` disabled`} aria-label="${k.t} nach unten">Runter</button></div>`)}</div>
 <div class="row mt"><button type="button" class="b pri" data-act="st.vkok"${an.size>1?'':h` disabled`}>${an.size>1?`${an.size} verketten`:'Verketten'}</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button></div>`;
 const b=sheet({title:`„${x.t}“ verketten`,cls:'st-lw',html:html()}),neu=()=>b.set(html());
 b.el.vk={was(w){was=w;l=quelle(w);an=new Set(l.map(k=>k.id));neu()},c(i,w){w?an.add(i):an.delete(i);neu()},m(id,n){const i=l.findIndex(k=>k.id===id);if(i<0||i+n<0||i+n>=l.length)return;const[z]=l.splice(i,1);l.splice(i+n,0,z);neu();if(fokWeg())$(fokEsc('st.vkm',id),b.el)?.focus()},ok(){
  const k=l.filter(z=>an.has(z.id)&&it(z.id)),drin=new Set(k.map(z=>z.id)),ops=k.map((z,i)=>{const y=it(z.id);return[y.id,{...y,dp:[...dpl(y).filter(d=>!drin.has(d)),...(i?[k[i-1].id]:[])].join(' ')}]}).filter(([i,y])=>y.dp!==(it(i).dp||''));
  /* Alte Verknüpfungen nach außen dürfen mit der neuen Kette keinen Kreis ergeben */
  const probe=new Map(ops.map(([i,y])=>[i,y])),dp=i=>dpl(probe.get(i)||it(i)||{});for(const[i]of ops){const ge=new Set(),q=dp(i).slice();while(q.length){const j=q.pop();if(j===i){toast('Das ergäbe einen Kreis mit einer Verknüpfung, die es schon gibt. Löse sie zuerst im Ablauf.');return}if(ge.has(j))continue;ge.add(j);const y=it(j);if(y)for(const z of[y,...anc(y),...desc(y)])if(z.id!==i||j===i)q.push(...dp(z.id))}}
  b.close();if(ops.length)save(ops,`${k.length} ${was==='e'?'Etappen':'Schritte'} verkettet`);else toast('Diese Kette besteht schon')}}}
act('st.vkw',b=>b.closest('dialog').vk.was(b.dataset.w));chg('st.vkc',e=>e.closest('dialog').vk.c(e.value,e.checked));act('st.vkm',b=>b.closest('dialog').vk.m(b.dataset.id,+b.dataset.w));act('st.vkok',b=>b.closest('dialog').vk.ok());
P.aktion({fn:'abhaengig',id:'st-vk',name:'Schritte nacheinander verketten',test:x=>offenE(x)&&P.leaves(x).filter(k=>k.p&&k.st!=='fertig').length>1,run:verketten});
const kettNeu=async()=>{const r=await P.pick({title:'Schritte welches Ziels oder welcher Etappe?',filter:x=>offenE(x)&&P.leaves(x).filter(k=>k.p&&k.st!=='fertig').length>1});const x=r&&it(r[0]);if(x)verketten(x)};act('st.vkneu',kettNeu);
P.slot('dialog','abhaengig',x=>{const n=nachM().get(x.id)||[],w=wartet().get(x.id)||[];return n.length||w.length?h`<div class="st-di">${w.length?h`<p><b>Vorher noch offen</b> ${w.map((p,i)=>h`${i?', ':''}${p.t}${p.e?` (${fD(p.e)})`:''}`)}</p>`:''}${n.length?h`<p><b>Danach dran</b> ${n.map((p,i)=>h`${i?', ':''}${p.t}`)}</p>`:''}</div>`:''});

/* ---------- Ansicht: Schritte in Stufen ---------- */
/* Knoten sind Einträge mit Verknüpfung, gruppiert nach zusammenhängenden Ketten. Jeder steht rechts von allem, worauf er wartet.
   Eine Etappe ist fertig, wenn ihre Schritte es sind, darum steht sie hinter ihnen. Worauf sie wartet, darauf warten auch ihre Schritte. */
const graph=z=>memo('st-gr'+z,()=>{
 const kn=new Map(),kt=[],tl=[],wege=[],in2=x=>!z||root(x).id===z,nimm=x=>{if(!kn.has(x.id))kn.set(x.id,{x,vor:[],nach:[],teil:[],oben:[]});return kn.get(x.id)};
 for(const x of P.items()){if(!dpl(x).length||!offenE(x))continue;for(const i of dpl(x)){const p=it(i);if(!p||p===x||parked(p)||done(p)||!in2(x)&&!in2(p))continue;const a=nimm(p),b=nimm(x);a.nach.push(b);b.vor.push(a);kt.push([a,b])}}
 const l=[...kn.values()],gr=new Map(l.map(k=>[k,k])),kopf=k=>{while(gr.get(k)!==k){gr.set(k,gr.get(gr.get(k)));k=gr.get(k)}return k},eins=(a,b)=>gr.set(kopf(a),kopf(b));
 for(const[a,b]of kt)eins(a,b);for(const k of l)for(const a of anc(k.x)){const o=kn.get(a.id);if(o){k.oben.push(o);o.teil.push(k);eins(k,o)}}
 for(const o of l)for(const k of o.teil)if(!k.nach.some(n=>o.teil.includes(n)))tl.push([k,o]);
 const zuge=[...tl.map(([a,b])=>[a,b,true]),...kt.map(([a,b])=>[a,b,false])],nz=netz(l.map(k=>({id:k.x.id,dp:[...k.vor,...k.teil,...k.oben.flatMap(o=>o.vor)].map(v=>v.x.id)})));for(const i of nz.o)l[i].st=nz.vor[i].length?Math.max(...nz.vor[i].map(j=>l[j].st))+1:0;
 const je=new Map(),tag=k=>k.x.e||'9';for(const k of l){k.auf=[];k.ab=[];k.spur={};const t=kopf(k);(je.get(t)||je.set(t,[]).get(t)).push(k)}
 const teile=[...je.values()].map(l=>{const st=[],zahl=new Map();l.sort((a,b)=>tag(a).localeCompare(tag(b)));for(const k of l){(st[k.st]=st[k.st]||[]).push(k);const r=root(k.x);zahl.set(r,(zahl.get(r)||0)+1)}
  /* Lange Verbindungen bekommen in jeder Stufe dazwischen eine eigene Spur, damit sie nicht hinter fremden Karten verschwinden */
  for(const[a,b,t]of zuge)if(kopf(a)===kopf(l[0])){const w=[a];let v=a;for(let s=a.st+1;s<b.st;s++){const sp=(t?'t':'v')+s;let d=a.spur[sp];if(!d){d=a.spur[sp]={du:a.x.id+'~'+sp,auf:[v],ab:[]};v.ab.push(d);st[s].push(d)}w.push(d);v=d}if(b.st>a.st){v.ab.push(b);b.auf.push(v)}w.push(b);wege.push([w,t])}
  /* Innerhalb einer Stufe nach der mittleren Lage der Nachbarn, so kreuzen sich weniger Linien */
  const reih=s=>s.forEach((k,n)=>k.pos=n),ord=(s,nb)=>{const m=new Map(s.map(k=>{const v=nb(k);return[k,v.length?sum(v,q=>q.pos)/v.length:k.pos]}));s.sort((a,b)=>m.get(a)-m.get(b));reih(s)};st.forEach(reih);
  for(let r=0;r<2;r++){for(let i=1;i<st.length;i++)ord(st[i],k=>k.auf);if(!r)for(let i=st.length-2;i>=0;i--)ord(st[i],k=>k.ab)}
  return{st,ziele:[...zahl].sort((a,b)=>b[1]-a[1]).map(([r])=>r),ab:tag(l[0])}}).sort((a,b)=>a.ab.localeCompare(b.ab));
 return{teile,wege,tl:tl.length,n:l.length,tiefe:Math.max(0,...teile.map(t=>t.st.length)),von:kn}});
const knoten=(k,ziel)=>{const x=k.x,auf=kids(x.id).length,w=wartet().has(x.id),frei=!w&&!auf,eng=on('kritisch')?P.s.puffer(x):null,knapp=eng!==null&&eng<=opt('kritisch.grenze'),o=auf?P.leaves(x).filter(y=>y.st!=='fertig').length:0;
 return h`<button type="button" class="st-kn${frei?' frei':''}" style="${P.col(x)}" data-act="st.kn" data-id="${x.id}" data-kn="${x.id}"${P.rw?h` data-zieh="st-kn" data-ablage="st-kn" data-w="${x.id}"`:''}><b>${x.t}</b><small>${[root(x)!==ziel&&root(x).t,auf&&`${ebene(x)} mit ${o===1?'einem offenen Schritt':wort(o)+' offenen Schritten'}`,x.e&&fD(x.e)].filter(Boolean).join(', ')}</small>${frei||knapp?h`<small>${frei?h`<span class="gut">jetzt möglich</span>`:''}${frei&&knapp?', ':''}${knapp?h`<span class="late">${eng<0?'zu spät':'kein Spielraum'}</span>`:''}</small>`:''}</button>`};
const abZ=()=>{const i=S.stAbZ;return i&&it(i)&&!it(i).p?i:''};
chg('st.abz',e=>{S.stAbZ=e.value;keep();later()});
view({id:'ablauf',fn:'abhaengig',gr:G,name:'Ablauf',html(){
 const z=abZ(),alle=graph(''),g=graph(z),kopf=h`<h2>Ablauf</h2>`,knoepfe=h`<button type="button" class="b" data-act="st.vkneu"${rwAus()}>Schritte verketten</button><button type="button" class="b" data-act="st.dpneu"${rwAus()}>Vorgänger wählen</button>`;
 if(!alle.n)return h`<div class="kopf">${kopf}</div>${lage().l.length?P.empty(P.items().some(x=>dpl(x).length)?'Gerade wartet nichts aufeinander: Alle eingetragenen Vorgänger sind erledigt oder geparkt.':'Noch wartet nichts aufeinander. Lege fest, was erst fertig sein muss, dann siehst du hier die Reihenfolge und was gerade möglich ist. Alle Prognosen rechnen dann damit.',h`<div class="row">${knoepfe}</div>`):keinPlan()}`;
 const zl=[...new Set([...alle.von.values()].map(k=>root(k.x)))].sort((a,b)=>a.ord-b.ord),name=t=>t.ziele.length>3?`${t.ziele[0].t} und ${t.ziele.length-1} weitere Ziele`:t.ziele.map(r=>r.t).join(' und ');
 return h`<div class="kopf">${kopf}<div class="row"><label class="row st-wl"><span class="mut">Ziel</span><select class="f st-sel" data-chg="st.abz" data-k="abz"><option value="">Alle Ziele</option>${zl.map(x=>h`<option value="${x.id}"${z===x.id?h` selected`:''}>${x.t}</option>`)}</select></label>${knoepfe}</div><p class="mut">${mobil()?'Von oben nach unten in der Reihenfolge, in der es weitergeht.':'Was links steht, kommt zuerst.'} Tippe auf einen Eintrag, um ihn zu verknüpfen.${P.rw?h`<span class="lg"> Oder zieh einen auf einen anderen: Dann wartet dieser auf den gezogenen.</span>`:''}${g.tl&&!mobil()?' Eine gestrichelte Linie führt vom letzten Schritt einer Etappe zur Etappe selbst.':''}</p></div>
 ${!g.n?h`<p class="mut">In diesem Ziel ist nichts verknüpft.</p>`:mobil()?g.teile.map(t=>h`<section class="st-at2"><h3>${name(t)}</h3>${t.st.flat().filter(k=>k.x).map(k=>h`${k.vor.length?h`<p class="st-kv">nach ${k.vor.map((v,n)=>h`${n?', ':''}„${v.x.t}“`)}</p>`:''}${knoten(k,t.ziele[0])}`)}</section>`)
 :h`<div class="scroll" data-scroll="st-nz"><div class="st-nz" style="--n:${g.tiefe}"><svg aria-hidden="true"></svg>${g.teile.map(t=>h`<section><h3>${name(t)}</h3><div class="st-ns">${t.st.map(s=>h`<div class="st-sp">${s.map(k=>k.x?knoten(k,t.ziele[0]):h`<i class="st-du" data-kn="${k.du}"></i>`)}</div>`)}</div></section>`)}</div></div>`}
 ${P.items().some(x=>offenE(x)&&dpl(x).some(i=>it(i)&&parked(it(i))))?h`<p class="mut mt">Verknüpfungen zu Geparktem fehlen hier.${on('konflikte')?h` <button type="button" class="lnk" data-v="konflikte">Konflikte ansehen</button>`:''}</p>`:''}`},
 after(el,neu){linien(el);if(neu)document.fonts?.ready.then(()=>linien(el))}});
/* Verbindungslinien zwischen den Karten, nach deren gemessener Lage. Ein Weg führt vom Vorgänger über seine Spuren zum Nachfolger. */
function linien(el){const w=$('.st-nz',el),s=w&&$('svg',w);if(!s)return;const r=w.getBoundingClientRect(),m=new Map($$('[data-kn]',w).map(k=>[k.dataset.kn,k.getBoundingClientRect()])),B=w.scrollWidth,H=w.scrollHeight,k=z=>m.get(z.x?z.x.id:z.du),da=new Set();s.setAttribute('viewBox',`0 0 ${Math.round(B)} ${Math.round(H)}`);s.style.width=Math.round(B)+'px';s.style.height=Math.round(H)+'px';
 const y=z=>Math.round(z.top+z.height/2-r.top),X=n=>Math.round(n-r.left);
 P.set(s,h`${graph(abZ()).wege.map(([w,teil])=>w.slice(1).map((q,i)=>{const p=w[i],a=k(p),b=k(q),key=(p.x?p.x.id:p.du)+'|'+(q.x?q.x.id:q.du)+teil;if(!a||!b||da.has(key))return'';da.add(key);
  const x1=X(a.right),y1=y(a),x2=X(b.left),y2=y(b),d=Math.max(16,Math.abs(x2-x1)/2),pfeil=q.x&&!teil;return h`<path class="${teil?'tl':'vb'}" d="M${x1} ${y1}C${x1+d} ${y1} ${x2-d} ${y2} ${x2-(pfeil?5:0)} ${y2}${q.x?'':`L${X(b.right)} ${y2}`}"/>${pfeil?h`<path class="sp" d="M${x2-8} ${y2-4}L${x2-1} ${y2}L${x2-8} ${y2+4}Z"/>`:''}`}))}`)}
P.drop('st-kn',(id,w)=>{const x=it(w),v=it(id);if(!x||!v||x===v||dpl(x).includes(id))return;const f=dpFehler({...x,dp:[...dpl(x),id].join(' ')});if(f){toast(f);return}P.patch(w,{dp:[...dpl(x),id].join(' ')},`„${x.t}“ wartet auf „${v.t}“`)});
act('st.kn',b=>{const x=it(b.dataset.id);if(!x)return;sheet({title:x.t,cls:'st-lw',html:()=>{const y=it(x.id);if(!y)return'';const v=dpl(y).map(it).filter(Boolean),n=nachM().get(y.id)||[],ge=anc(y).flatMap(a=>dpl(a).map(i=>[a,it(i)])).filter(([,p])=>p);
 return h`<p class="mut">${[ort(y),y.e&&'bis '+fD(y.e),y.h&&std(y.h)].filter(Boolean).join(', ')}</p><h3 class="st-h">Muss vorher fertig sein</h3>${v.length?v.map(p=>h`<div class="r" style="${P.col(p)}"><span class="pt"></span><span class="rt"><button type="button" class="ti" data-ed="${p.id}">${P.brk(p.t)}</button></span>${done(p)?mark('fertig','gut'):p.e?h`<span class="due">${fD(p.e)}</span>`:''}<button type="button" class="b klein" data-act="st.dpweg" data-id="${y.id}" data-w="${p.id}"${rwAus()}>Lösen</button></div>`):h`<p class="mut">Nichts, er kann jederzeit beginnen.</p>`}
 ${ge.map(([a,p])=>h`<p class="mut st-lw">Über „${a.t}“ auch auf „${p.t}“.</p>`)}<h3 class="st-h">Danach dran</h3>${n.length?n.map(p=>h`<div class="r" style="${P.col(p)}"><span class="pt"></span><span class="rt"><button type="button" class="ti" data-ed="${p.id}">${P.brk(p.t)}</button></span>${p.e?h`<span class="due">${fD(p.e)}</span>`:''}<button type="button" class="b klein" data-act="st.dpweg" data-id="${p.id}" data-w="${y.id}"${rwAus()}>Lösen</button></div>`):h`<p class="mut">Nichts wartet darauf.</p>`}
 <div class="row mt"><button type="button" class="b" data-act="st.dp" data-id="${y.id}"${rwAus()}>Vorgänger wählen</button><button type="button" class="b" data-ed="${y.id}">Bearbeiten</button></div>`}})});

/* ==================== Kosten ==================== */
/* Jeder Eintrag mit eigenem Betrag zählt einmal. Tag: bezahlt am Erledigungstag, offen am Termin, notfalls dem von Etappe oder Ziel. */
const posten=()=>memo('st-po',()=>{const T=today();return P.items().filter(x=>x.c>0&&!parked(x)).map(x=>{const f=done(x),e=planTag(x),d=f?x.d||e:e&&e<T?T:e;return{x,c:x.c,f,e,d,ueber:!f&&!!e&&e<T,b:P.area(x)}}).sort((a,b)=>(a.d||'9999').localeCompare(b.d||'9999')||b.c-a.c)});
/* Was ab jetzt je Monat nötig ist, damit bei jeder Ausgabe genug da ist */
function sparen(){const T=today(),da=opt('kosten.da'),l=[];let s=0;for(const p of posten())if(!p.f&&p.d){s+=p.c;const m=Math.max(1,Math.ceil((diffD(T,p.d)+1)/30.44));l.push({p,s,m,rate:Math.max(0,s-da)/m})}
 const i=l.findIndex(z=>z.p.c>=opt('kosten.gross')),bis=i>=0?l.slice(0,i+1):[];return{l,da,gross:i>=0?l[i]:null,bis:bis.length?Math.max(...bis.map(z=>z.rate)):0,alle:l.length?Math.max(...l.map(z=>z.rate)):0}}
const koS=()=>{const s=S.stKo&&typeof S.stKo==='object'?S.stKo:{};return{p:['m','q','j'].includes(s.p)?s.p:'q',a:['alle','offen','weg'].includes(s.a)?s.a:'alle',j:/^\d{4}$/.test(s.j)?s.j:''}};
/* Breite der Achse: Platz für die längste Zahl daran */
const achse=(l,key)=>{const m=new Map();for(const p of l)m.set(key(p.d),(m.get(key(p.d))||0)+p.c);return Math.ceil(fE(P.chart.ticks(0,Math.max(1,...m.values())).pop()).length*7.4)};
const koSetz=w=>{S.stKo={...koS(),...w};keep();later()};
act('st.kop',b=>koSetz({p:b.dataset.w}));act('st.koa',b=>koSetz({a:b.dataset.w}));act('st.koj',b=>koSetz({j:b.dataset.w}));
chg('st.koda',e=>{e.defaultValue=e.value;P.setFn({'kosten.da':num(e.value)},'Zurückgelegtes gespeichert')});
view({id:'kosten',fn:'kosten',gr:G,name:'Kosten',html(){
 const l=posten(),kopf=h`<h2>Kosten</h2>`;
 if(!l.length)return h`<div class="kopf">${kopf}</div>${P.empty('Noch hat kein Eintrag Kosten. Trag sie bei einem Ziel, einer Etappe oder einem Schritt unter „Kosten“ ein, dann siehst du hier, was wann ansteht und was du im Monat zurücklegen musst.',h`<button type="button" class="b" data-v="${on('v-tabelle')?'tabelle':'ziele'}">${on('v-tabelle')?'In der Tabelle eintragen':'Ziele ansehen'}</button>`)}`;
 const o=koS(),weg=sum(l.filter(p=>p.f),p=>p.c),offen=sum(l.filter(p=>!p.f),p=>p.c),sp=sparen(),mit=l.filter(p=>p.d&&(o.a==='alle'||(o.a==='weg')===p.f)),ohneT=l.filter(p=>!p.d),jahre=[...new Set(l.filter(p=>p.d).map(p=>p.d.slice(0,4)))].filter(j=>P.YRS.includes(j)).sort(),J=jahre.includes(o.j)?o.j:jahre.find(j=>j>=today().slice(0,4)&&l.some(p=>!p.f&&p.d.startsWith(j)))||jahre[jahre.length-1]||'';
 const q=d=>d.slice(0,4)+'-'+Math.ceil(+d.slice(5,7)/3),von=jahre[0],bisJ=jahre[jahre.length-1],faecher=o.p==='m'?Array.from({length:12},(_,i)=>[J+'-'+p2(i+1),MON[i].slice(0,3)]):o.p==='q'?jahre.length?Array.from({length:(bisJ-von+1)*4},(_,i)=>{const j=+von+Math.floor(i/4);return[j+'-'+(i%4+1),`${i%4+1}. Quartal ${j}`]}):[]:jahre.length?Array.from({length:bisJ-von+1},(_,i)=>[String(+von+i),String(+von+i)]):[],key=o.p==='m'?d=>d.slice(0,7):o.p==='q'?q:d=>d.slice(0,4),fx=new Map(faecher.map(([k],i)=>[k,i])),reihe={};
 for(const p of mit){const i=fx.get(key(p.d));if(i!==undefined)(reihe[p.b]=reihe[p.b]||faecher.map(()=>0))[i]+=p.c}
 const ber=Object.keys(AREA).filter(b=>reihe[b]),jeB=Object.keys(AREA).map(b=>({b,g:sum(l.filter(p=>p.b===b),p=>p.c),w:sum(l.filter(p=>p.b===b&&p.f),p=>p.c)})).filter(z=>z.g).sort((a,b)=>b.g-a.g),naechst=sp.l.slice(0,S.stKoM?200:10);
 return h`<div class="kopf">${kopf}<div class="row">${P.seg('st.kop',{m:'Monat',q:'Quartal',j:'Jahr'},o.p,'Zeitraum')}</div></div>
 <div class="kzn st-kzn">${P.stat({name:'Offen',wert:fE(offen),zusatz:pl(l.filter(p=>!p.f).length,'Posten','Posten')})}${P.stat({name:'Ausgegeben',wert:fE(weg),zusatz:'erledigte Einträge'})}${P.stat({name:'Zusammen',wert:fE(weg+offen)})}${P.stat({name:'Zurücklegen je Monat',wert:fE(Math.ceil(sp.gross?sp.bis:sp.alle)),zusatz:sp.gross?`bis ${fD(sp.gross.p.d)}`:sp.l.length?'für alle offenen Ausgaben':'nichts offen',tip:'So viel ab jetzt jeden Monat, dann ist bei jeder Ausgabe bis dahin genug da'})}</div>
 ${sp.l.length?h`<section class="tafel mb"><h3>${sp.gross?'Bis zur nächsten großen Ausgabe':'Was du zurücklegen musst'}</h3><p class="st-lw">${sp.gross?h`<button type="button" class="lnk" data-ed="${sp.gross.p.x.id}">${sp.gross.p.x.t}</button> kostet ${fE(sp.gross.p.c)} und ist am ${fD(sp.gross.p.d)} fällig, davor kommen noch ${fE(sp.gross.s-sp.gross.p.c)}. Mit <b>${fE(Math.ceil(sp.bis))} im Monat</b> ist jede Ausgabe bis dahin gedeckt.`:`Keine offene Ausgabe erreicht ${fE(opt('kosten.gross'))}.`} ${sp.gross&&sp.alle<=sp.bis+.5?'Damit sind auch alle späteren gedeckt.':h`Für alle offenen Ausgaben bis ${fD(sp.l[sp.l.length-1].p.d)} sind es <b>${fE(Math.ceil(sp.alle))} im Monat</b>.`}</p>
 <label class="row mt"><span>Schon zurückgelegt</span> <span class="st-nw"><input class="f st-eu" id="st-koda" type="number" min="0" step="10" inputmode="decimal" value="${sp.da||''}" placeholder="0" data-chg="st.koda" data-k="koda"${rwAus()}> €</span></label></section>`:''}
 <div class="row zw"><h3>Je ${{m:'Monat',q:'Quartal',j:'Jahr'}[o.p]}</h3>${P.seg('st.koa',{alle:'Alles',offen:'Offen',weg:'Ausgegeben'},o.a,'Welche Kosten')}</div>${o.p==='m'&&jahre.length>1?P.seg('st.koj',Object.fromEntries(jahre.map(j=>[j,j])),J,'Jahr'):''}
 ${ber.length?h`<div style="--dy:${achse(mit,key)}px">${P.chart.cols({id:'st-ko',x:faecher.map(f=>o.p==='q'?f[1].replace(/\. Quartal \d\d(\d\d)/,'/$1'):f[1]),series:ber.map(b=>({name:AREA[b],color:P.chart.color(b),v:reihe[b]})),fmt:fE,label:'Kosten nach Bereichen',h:200,kopf:{m:'Monat',q:'Quartal',j:'Jahr'}[o.p]})}</div>`:h`<p class="mut">${o.p==='m'?`In ${J} fällt hier nichts an.`:'Hier fällt nichts an.'}</p>`}
 <h3 class="st-h">Nach Bereich</h3>${P.chart.rank(jeB.map(z=>({name:AREA[z.b],v:z.g,color:P.chart.color(z.b),text:fE(z.g),tip:`${fE(z.w)} ausgegeben, ${fE(z.g-z.w)} offen`})))}
 ${naechst.length?h`<h3 class="st-h">Nächste Ausgaben</h3><div class="scroll"><table class="tb st-tb st-mt"><thead><tr><th>Was</th><th>Fällig</th><th>Betrag</th><th>Zusammen</th><th>Je Monat nötig</th></tr></thead><tbody>${naechst.map(z=>h`<tr${z===sp.gross?h` class="st-hv"`:''}><th><button type="button" class="ti" data-ed="${z.p.x.id}">${P.brk(z.p.x.t)}</button></th><td data-l="Fällig">${z.p.ueber?h`<span class="late">überfällig</span>`:fD(z.p.d)}</td><td data-l="Betrag">${fE(z.p.c)}</td><td data-l="Zusammen">${fE(z.s)}</td><td data-l="Je Monat">${fE(Math.ceil(z.rate))}</td></tr>`)}</tbody></table></div>${sp.l.length>10?h`<button type="button" class="b klein mt" data-act="st.kom">${S.stKoM?'Weniger zeigen':`Alle ${sp.l.length} zeigen`}</button>`:''}`:''}
 ${ohneT.length?h`<h3 class="st-h">Ohne Termin</h3><p class="mut">Diese Beträge fehlen in Diagramm und Monatsrate, bis sie einen Termin haben.</p>${ohneT.slice(0,30).map(p=>zeile(p.x,fE(p.c)))}`:''}
 ${mehr('st-kow','So wird gerechnet',h`<div class="st-tx"><p>Gezählt wird jeder Betrag, der bei einem Ziel, einer Etappe oder einem Schritt steht, jeweils einmal. Trag denselben Betrag also nicht zusätzlich beim Ziel ein. Geparktes zählt nicht.</p><p>Offene Beträge zählen zum Termin des Eintrags, ohne eigenen Termin zu dem der Etappe oder des Ziels. Überfälliges gilt als sofort fällig. Erledigtes zählt zum Tag, an dem du es abgehakt hast.</p><p>Die Monatsrate ist der größte Wert aus „bis dahin zusammen minus schon zurückgelegt“ geteilt durch die Monate bis dahin.</p></div>`)}`}});
act('st.kom',()=>{S.stKoM=!S.stKoM;keep();later()});

/* ==================== Kritischer Weg ==================== */
/* Frühestens fertig: sofort anfangen, früheste Frist zuerst. Spätestens fertig: rückwärts vom Termin. Dazwischen liegt der Puffer. */
const fenst=()=>memo('st-fe',()=>{
 const g=grund(),m=new Map();if(keineStd())return m;g.y.forEach((s,i)=>{const LF=g.q.LF[i],o=g.l[i].fest,z=s.e!==null&&s.e<0?s.e:LF,E=g.r.E[i];m.set(s.id,{s,fest:o,fr:E,LF:z,luft:o||isNaN(z)?null:Math.round(z-E),nie:E>=LANG})});return m});
/* Kleinster Puffer je Eintrag, bei Zielen und Etappen der ihrer Schritte */
const luft=()=>memo('st-lu',()=>{const m=new Map();for(const[id,f]of fenst()){if(f.luft===null)continue;m.set(id,f.luft);for(const a of anc(f.s.x))if(!(m.get(a.id)<=f.luft))m.set(a.id,f.luft)}return m});
/* Was in zehn Jahren nicht fertig wird, ist mindestens so spät. Darum steht dort „über“. */
const nieF=()=>memo('st-ni',()=>{const m=new Set();for(const[id,f]of fenst())if(f.nie){m.add(id);for(const a of anc(f.s.x))m.add(a.id)}return m});
P.provide('puffer','kritisch',x=>luft().get(x.id)??null);
const krit=()=>memo('st-kr',()=>{const g=opt('kritisch.grenze');return[...fenst().values()].filter(f=>f.luft!==null&&f.luft<=g).sort((a,b)=>a.luft-b.luft||a.LF-b.LF)});
const luftT=(n,nie)=>n<0?`${nie?'über ':''}${dau(n)} zu spät`:n?`${dau(n)} Puffer`:'kein Puffer';
P.column({fn:'kritisch',id:'st-puffer',name:'Puffer',html:x=>{const n=luft().get(x.id);return n===undefined?h`<span class="st-nw mut">${x.fix&&!done(x)?'steht fest':''}</span>`:h`<span class="st-nw${n<0?' late':''}">${n<0?luftT(n,nieF().has(x.id)):pl(n,'Tag','Tage')}</span>`},sort:x=>-(luft().get(x.id)??1e6)});
function kritTeil(){
 const l=krit(),alle=[...fenst().values()].filter(f=>f.luft!==null).sort((a,b)=>a.luft-b.luft),n=S.stKr?200:6,g=opt('kritisch.grenze'),e=alle[0];if(!e)return'';
 return h`<h3 class="st-h">Kritischer Weg</h3><p class="mut mb st-lw">${l.length?`${pl(l.length,'Schritt hat','Schritte haben')} ${g?`höchstens ${pl(g,'Tag','Tage')}`:'keinen'} Spielraum. Dauert einer davon länger, hält mindestens ein Termin nicht.`:h`Kein Schritt ist kritisch. Am wenigsten Spielraum hat <button type="button" class="lnk" data-ed="${e.s.id}">${e.s.x.t}</button> mit ${luftT(e.luft,e.nie)}.`}</p>
 ${l.slice(0,n).map(f=>h`<div class="st-ap" style="${P.col(f.s.x)}"><span class="pt"></span><span class="st-ot"><button type="button" class="ti" data-ed="${f.s.id}">${P.brk(f.s.x.t)}</button><small>${[ort(f.s.x),f.s.x.e&&'bis '+fD(f.s.x.e)].filter(Boolean).join(', ')}</small></span>${mark(luftT(f.luft,f.nie),f.luft<0?'schlecht':'')}</div>`)}${l.length>6?h`<button type="button" class="b klein mt" data-act="st.kr">${S.stKr?'Weniger zeigen':`Alle ${Math.min(200,l.length)} zeigen`}</button>`:''}`}
act('st.kr',()=>{S.stKr=!S.stKr;keep();later()});

/* Streifen unter dem Balken im Zeitplan: von a bis b, auf den sichtbaren Ausschnitt gekürzt */
const streif=(kl,a,b,{pos,von,bis},tip)=>{if(!a||!b)return'';if(a>b)[a,b]=[b,a];if(b<von||a>bis)return'';const l=pos(a<von?von:a),r=pos(b>bis?bis:b);return h`<i class="st-tz ${kl}" style="left:${Math.round(l*100)/100}%;width:${Math.round(Math.max(.2,r-l)*100)/100}%" data-tip="${tip}"></i>`};
const kritZ=()=>memo('st-kz',()=>{const m=new Map();for(const f of krit())for(const a of anc(f.s.x))(m.get(a.id)||m.set(a.id,[]).get(a.id)).push(f);return m});
P.slot('zeitplan','kritisch',(x,o)=>{
 if(kids(x.id).length)return(kritZ().get(x.id)||[]).slice(0,60).map(f=>f.s.e===null?'':streif('kr',f.s.x.e,f.s.x.e,o,`Kritisch: ${f.s.x.t}\n${luftT(f.luft,f.nie)}`));
 const f=fenst().get(x.id);if(!f||f.luft===null)return'';const a=tg(Math.max(0,f.fr)),b=tg(Math.max(0,f.LF)),k=f.luft<=opt('kritisch.grenze');
 return streif(k?'kr':'pu',a||b,b,o,`${k?'Kritisch':'Puffer'}: ${luftT(f.luft,f.nie)}\nfrühestens fertig ${dt(f.fr)}, spätestens ${dt(f.LF)}`)});

/* ==================== Spätester Beginn ==================== */
/* Rückwärts vom Termin mit deinen Stunden gerechnet. Bei Zielen und Etappen zählt ihr dringendster Schritt. */
const spaetAb=()=>memo('st-sb',()=>{const g=grund(),m=new Map();if(keineStd())return m;g.y.forEach((s,i)=>{let v=g.l[i].fest?g.r.S[i]:g.q.LS[i];if(isNaN(v)||v<-1e8)return;if(s.e!==null&&s.e<0)v=Math.min(v,0);const z={s,v:Math.floor(v)};m.set(s.id,z);if(s.x.st!=='laeuft')for(const a of anc(s.x)){const o=m.get(a.id);if(!o||z.v<o.v)m.set(a.id,z)}});return m});
const abT=z=>z.s.x.st==='laeuft'?'läuft':z.v<0?`seit ${fD(tg(z.v))}`:z.v===0?'heute':fD(tg(z.v));
P.column({fn:'rueckwaerts',id:'st-spaet',name:'Spätester Beginn',html:x=>{const z=!done(x)&&spaetAb().get(x.id);return z?h`<span class="st-nw${z.v<=0&&z.s.x.st!=='laeuft'?' late':''}">${abT(z)}</span>`:''},sort:x=>{const z=!done(x)&&spaetAb().get(x.id);return z?dat(lage().t0+z.v):''}});
const jetztAn=()=>memo('st-ja',()=>{const n=opt('rueckwaerts.vorher');return lage().l.map(s=>spaetAb().get(s.id)).filter(z=>z&&z.s.x.st!=='laeuft'&&z.v<=n&&!z.s.dp.some(i=>i[0]==='§'?lage().gr.get(i.slice(1))?.length:lage().l.some(y=>y.id===i))).sort((a,b)=>a.v-b.v)});
/* Für heute einplanen, wenn es die Tagesansicht gibt, sonst auf „Läuft“ setzen */
const losP=()=>on('heute')&&Object.hasOwn(P.FELD,'pd')?['Für heute einplanen','Für heute eingeplant',{pd:today()}]:['Anfangen','Status: Läuft',{st:'laeuft'}];
act('st.los',b=>{const[,m,p]=losP();P.patch(b.dataset.id,p,m)});
function rueckTeil(){
 const l=jetztAn(),n=opt('rueckwaerts.vorher'),[wort]=losP(),noch=lage().l.map(s=>spaetAb().get(s.id)).filter(z=>z&&z.v>n&&z.s.x.st!=='laeuft').sort((a,b)=>a.v-b.v)[0];if(!l.length&&!noch)return'';
 return h`<h3 class="st-h">Jetzt anfangen</h3><p class="mut mb st-lw">${l.length?`${pl(l.length,'Schritt muss','Schritte müssen')} spätestens in den nächsten ${pl(n,'Tag','Tagen')} beginnen, damit alles rechtzeitig fertig wird.`:`In den nächsten ${pl(n,'Tag','Tagen')} muss nichts Neues beginnen.`}${noch?h` ${l.length?'Danach':'Als Nächstes'} folgt am ${fD(tg(noch.v))} <button type="button" class="lnk" data-ed="${noch.s.id}">${noch.s.x.t}</button>`:''}</p>
 ${l.slice(0,12).map(z=>h`<div class="st-ap" style="${P.col(z.s.x)}"><span class="pt"></span><span class="st-ot"><button type="button" class="ti" data-ed="${z.s.id}">${P.brk(z.s.x.t)}</button><small>${[ort(z.s.x),std(z.s.h)+(z.s.ohne?' angenommen':'')].filter(Boolean).join(', ')}</small></span><span class="due${z.v<0?' late':''}">${z.v<0?`nötig seit ${fD(tg(z.v))}`:z.v===0?'heute':`bis ${fD(tg(z.v))}`}</span>${z.s.x.pd===today()?mark('heute dran','gut'):h`<button type="button" class="b klein" data-act="st.los" data-id="${z.s.id}"${rwAus()}>${wort}</button>`}</div>`)}${l.length>12?h`<p class="mut mt">Die dringendsten 12 von ${l.length}.</p>`:''}`}
P.hint({fn:'rueckwaerts',id:'rueckwaerts',run:()=>jetztAn().filter(z=>!(z.s.x.pd&&z.s.x.pd<=tg(Math.max(0,z.v)))).slice(0,6).map(z=>{const[,m,p]=losP();return{id:'st-los-'+z.s.id,art:'Jetzt anfangen',titel:z.s.x.t,text:`${z.v<0?`Hätte am ${fD(tg(z.v))} beginnen müssen`:z.v===0?'Muss heute beginnen':`Muss spätestens am ${fD(tg(z.v))} beginnen`}, damit ${z.s.e===null?'das Ziel':'der Termin'} hält.`,gewinn:z.v<0?72:58,label:m,ops:()=>{const x=it(z.s.id);return x?[[x.id,{...x,...p}]]:[]}}})});
P.slot('ziel','rueckwaerts',x=>{const z=!done(x)&&!parked(x)&&spaetAb().get(x.id);return z?h`<p class="st-zi">Spätester Beginn: ${z.v<0?h`<b class="late">seit ${fD(tg(z.v))} nötig</b>`:z.v===0?h`<b class="late">heute</b>`:fD(tg(z.v))}, mit <button type="button" class="lnk" data-ed="${z.s.id}">${z.s.x.t}</button></p>`:''});

/* ==================== Meilensteine ==================== */
/* Offene Schritte und Stunden je Ziel und Etappe */
const offenH=()=>memo('st-oh',()=>{const m=new Map();for(const y of lage().l)for(const a of anc(y.x)){const o=m.get(a.id)||m.set(a.id,{n:0,h:0,ohne:0}).get(a.id);o.n++;o.h+=y.h;o.ohne+=+y.ohne}return m});
const meilen=()=>memo('st-me',()=>P.items().filter(x=>x.e&&(!x.p||kids(x.id).length)&&offenE(x)).sort((a,b)=>a.e.localeCompare(b.e)||anc(b).length-anc(a).length||a.ord-b.ord));
const inT=n=>n===0?'heute':n===1?'morgen':n<0?`seit ${pl(-n,'Tag','Tagen')}`:`in ${pl(n,'Tag','Tagen')}`;
const mZeile=x=>{const n=diffD(today(),x.e),o=offenH().get(x.id),z=n<0?null:bisDahin(n),r=z&&reicht(z);return h`<div class="st-cd${n<0?' weg':''}" style="${P.col(x)}"><span class="st-ct"><b>${fN(Math.abs(n))}</b><small>${n<0?'Tage drüber':Math.abs(n)===1?'Tag':'Tage'}</small></span><span class="st-ot"><button type="button" class="ti" data-ed="${x.id}">${P.brk(x.t)}</button><small>${[x.p?ort(x):'Ziel',fD(x.e)].join(', ')}</small></span><span class="st-cn">${o?h`${std(o.h)} offen<small>${pl(o.n,'Schritt','Schritte')}${o.ohne?`, ${o.ohne} ohne Schätzung`:''}</small>`:h`<small>kein offener Schritt</small>`}</span><span class="st-cw">${z?h`<button type="button" class="lnk" data-act="st.bis" data-d="${n}">Bis dahin ${std(z.bed)} von ${std(z.hat)}</button>${mark(...r)}`:mark('überfällig','schlecht')}</span></div>`};
view({id:'countdown',fn:'countdown',gr:G,name:'Meilensteine',filter:true,html(){
 const alle=meilen(),l=alle.filter(x=>P.passt(x)),T=today(),kopf=h`<div class="kopf"><h2>Meilensteine</h2><p class="mut">Ziele und Etappen nach Termin. „Bis dahin“ stellt die Stunden für alles, was bis zu diesem Tag fällig ist, den Stunden gegenüber, die du hast.</p></div>`;
 if(!alle.length)return h`${kopf}${P.items().length?P.empty('Kein offenes Ziel und keine offene Etappe hat ein Ende. Trag eines ein, dann siehst du hier, wie viel Zeit bis dahin bleibt.',h`<button type="button" class="b" data-v="ziele">Ziele ansehen</button>`):keinPlan()}`;
 if(!l.length)return h`${kopf}${P.empty('Kein Meilenstein passt zu Suche und Filter.')}`;
 const gr=new Map(),dazu=(k,x)=>(gr.get(k)||gr.set(k,[]).get(k)).push(x);for(const x of l){const n=diffD(T,x.e);dazu(n<0?'Überfällig':n<=30?'Nächste 30 Tage':n<=90?'Bis '+fD(addD(T,90)):x.e.slice(0,4)===T.slice(0,4)?'Später in '+T.slice(0,4):x.e.slice(0,4),x)}
 return h`${kopf}${satz()}${[...gr].map(([k,z])=>h`<h3 class="st-h">${k}</h3>${z.map(mZeile)}`)}`}});
P.slot('uebersicht','countdown',()=>{const l=meilen().filter(x=>x.e>=today()).slice(0,4);return l.length?h`<section class="tafel"><h3>Meilensteine</h3>${l.map(x=>{const n=diffD(today(),x.e),r=reicht(bisDahin(n));return h`<div class="r" style="${P.col(x)}"><span class="pt"></span><span class="rt"><button type="button" class="ti" data-ed="${x.id}">${P.brk(x.t)}</button><small>${inT(n)}, ${fD(x.e)}</small></span>${mark(...r)}</div>`})}<button type="button" class="b klein mt" data-v="countdown">Alle ansehen</button></section>`:''});

/* ==================== Planstand einfrieren ==================== */
/* Festgehalten sind je Eintrag ID, Beginn und Ende, dazu der Tag, bis zu dem er damals wirklich zählte (erledigt oder schon überfällig), und ob er erledigt war.
   So beginnt jeder neue Stand ohne Abweichung. Gelesen wird streng, weil der Text auch aus einer Sicherung stammen kann. */
const staende=()=>memo('st-ba',()=>recs('b/').map(r=>{let v=[];try{const j=typeof r.v==='string'&&r.v.length<3e6?JSON.parse(r.v):[];if(Array.isArray(j))v=j.slice(0,20000).filter(z=>Array.isArray(z)&&typeof z[0]==='string'&&z[0]).map(z=>[z[0].slice(0,80),okD(String(z[1]||'')),okD(String(z[2]||'')),okD(String(z[3]||'')),z[4]===1])}catch(_){}
 return{id:r.id,t:String(r.t||'Planstand').slice(0,80),d:okD(String(r.d||'')),m:new Map(v.map(z=>[z[0],z]))}}).filter(b=>b.d&&b.m.size).sort((a,b)=>b.d.localeCompare(a.d)||b.id.localeCompare(a.id)));
const standA=()=>{const l=staende();return l.find(b=>b.id===S.stBa)||l[0]||null};
const standJetzt=()=>JSON.stringify(P.items().map(x=>{if(!x.s&&!x.e)return[x.id];const w=istE(x),f=x.st==='fertig'?1:0;return f||w!==x.e?[x.id,x.s,x.e,w===x.e?'':w,f]:[x.id,x.s,x.e]}));
async function friere(){
 if(!P.items().length){toast('Es gibt noch nichts einzufrieren');return}
 const w=await form({title:'Planstand einfrieren',text:'Hält Beginn und Ende aller Einträge fest, wie sie jetzt sind. Später siehst du, was sich verschoben hat. Am Plan ändert sich nichts.',fields:[{id:'t',name:'Name',type:'text',max:60,pflicht:true}],values:{t:'Stand vom '+fD(today())},ok:'Einfrieren'});
 if(!w)return;const id=P.uid('b');S.stBa=id;keep();put('b/'+id,{t:w.t.trim(),d:today(),v:standJetzt()},'Planstand eingefroren')}
act('st.frier',friere);chg('st.ba',e=>{S.stBa=e.value;keep();later()});
act('st.baum',async b=>{const k='b/'+b.dataset.id,r=rec(k);if(!r)return;const w=await form({title:'Planstand umbenennen',fields:[{id:'t',name:'Name',type:'text',max:60,pflicht:true}],values:{t:r.t}});if(w)put(k,{t:w.t.trim()},'Planstand umbenannt')});
act('st.baweg',b=>{const k='b/'+b.dataset.id;if(rec(k))save([[k,null]],'Planstand gelöscht')});
/* Womit verglichen wird: Erledigtes mit dem Tag der Erledigung, Überfälliges mit heute, alles andere mit dem jetzigen Termin */
const istE=x=>{const T=today();return x.st==='fertig'&&x.d?x.d:!done(x)&&!parked(x)&&x.e&&x.e<T?T:x.e};
const drift=b=>memo('st-dr'+b.id,()=>{
 const l=[],neu=[],ohne=[],alt=z=>z?.[3]||z?.[2]||'',je=new Map(),J=g=>je.get(g)||je.set(g,{n:0,s:0,sp:0,fr:0,neu:0,er:0}).get(g);let er=0;
 for(const x of P.items()){if(parked(x))continue;const z=b.m.get(x.id),blatt=P.isLeaf(x),j=J(root(x).id),e=istE(x);
  if(!z){neu.push(x);if(blatt)j.neu++;continue}
  if(blatt&&x.st==='fertig'&&x.d&&x.d>=b.d&&!z[4]){er++;j.er++}
  if(z[2]&&!e){ohne.push({x,a:z[2]});continue}if(!z[2]||!e)continue;
  const a=alt(z),n=diffD(a,e);if(blatt){j.n++;j.s+=n;if(n>0)j.sp++;if(n<0)j.fr++}
  if(n&&(blatt||x.e!==z[2]))l.push({x,a,da:z[4]?'erledigt':z[3]?'schon überfällig':'',e,n,blatt})}
 const weg=[...b.m.keys()].filter(i=>!it(i)).length,bl=l.filter(z=>z.blatt),ges=sum([...je.values()],j=>j.n);
 /* Ende je Ziel: der eigene Termin, sonst der letzte seiner Schritte */
 const ziele=kids('').filter(g=>g.st!=='geparkt').map(g=>{const z=b.m.get(g.id),t=P.leaves(g).filter(k=>k.p),a=alt(z)||t.map(k=>alt(b.m.get(k.id))).sort().pop()||'',jetzt=(z?.[2]?istE(g):'')||(z?.[2]?g.e:t.map(istE).sort().pop())||'';return{g,jung:!z,alt:a,jetzt,dif:a&&jetzt?diffD(a,jetzt):null,...J(g.id)}});
 return{l:l.sort((p,q)=>Math.abs(q.n)-Math.abs(p.n)||(p.x.e||'').localeCompare(q.x.e||'')),neu,ohne,weg,er,ziele,spaeter:bl.filter(z=>z.n>0).length,frueher:bl.filter(z=>z.n<0).length,ges,mittel:ges?sum(bl,z=>z.n)/ges:0}});
const driftT=n=>n===0?'unverändert':`${dau(n)} ${n>0?'später':'früher'}`;
view({id:'planstand',fn:'basis',gr:G,name:'Planstand',html(){
 const l=staende(),b=standA(),neu=h`<button type="button" class="b${b?'':' pri'}" data-act="st.frier"${rwAus()}>Planstand einfrieren</button>`,kopf=h`<h2>Planstand</h2>`;
 if(!P.items().length)return h`<div class="kopf">${kopf}</div>${keinPlan()}`;
 if(!b)return h`<div class="kopf">${kopf}</div>${P.empty('Friere ein, wie dein Plan heute aussieht. Später siehst du hier und im Zeitplan, welche Termine sich seither verschoben haben und um wie viel.',neu)}`;
 const d=drift(b),sk=clamp(Math.ceil(Math.max(4,...d.ziele.filter(z=>z.dif!==null).map(z=>Math.abs(z.dif)/7*1.1))),4,52),zl=d.ziele.filter(z=>!z.jung).sort((p,q)=>Math.abs(q.dif||0)-Math.abs(p.dif||0)||Math.abs(q.n?q.s/q.n:0)-Math.abs(p.n?p.s/p.n:0)),N=S.stBaM?500:15;
 return h`<div class="kopf">${kopf}<div class="row"><label class="row st-wl"><span class="mut">Vergleichen mit</span><select class="f st-sel" data-chg="st.ba" data-k="ba">${l.map(z=>h`<option value="${z.id}"${z===b?h` selected`:''}>${z.t}${z.t.includes(fD(z.d))?'':` (${fD(z.d)})`}</option>`)}</select></label>${neu}</div></div>
 <div class="kzn st-kzn">${P.stat({name:'Später als damals',wert:fN(d.spaeter),zusatz:'von '+pl(d.ges,'Schritt','Schritten')})}${P.stat({name:'Früher als damals',wert:fN(d.frueher)})}${P.stat({name:'Im Mittel',wert:driftT(Math.round(d.mittel)),tip:'Durchschnitt aller Schritte, die damals und heute einen Termin haben. Überfälliges zählt bis heute, Erledigtes bis zum Tag der Erledigung.'})}${P.stat({name:'Seither erledigt',wert:fN(d.er)})}${P.stat({name:'Neu dazugekommen',wert:fN(d.neu.length),zusatz:d.weg?`${fN(d.weg)} gelöscht`:''})}</div>
 <p class="mut">Eingefroren am ${fD(b.d)}, vor ${pl(diffD(b.d,today()),'Tag','Tagen')}. Erledigtes zählt mit dem Tag, an dem es fertig war, Überfälliges bis heute.</p>
 <div class="st-pg st-bp mt"><div class="st-zk"><h3>Ende je Ziel</h3><span class="st-ax" aria-hidden="true"><span>${sk} Wochen früher</span><span>wie damals</span><span>${sk} Wochen später</span></span></div>${zl.map(z=>h`<div class="st-zl${z.dif?'':' st-gl'}" style="${P.col(z.g)}"><span class="st-zn"><span class="pt"></span><button type="button" class="ti" data-ed="${z.g.id}">${P.brk(z.g.t)}</button></span><span class="st-zb" aria-hidden="true">${balken(z.dif?{dif:z.dif,spaet:z.dif>0}:null,null,sk)}</span><span class="st-zt"><b class="${z.dif>0?'late':z.dif<0?'gut':''}">${z.dif===null?'ohne Termin':driftT(z.dif)}</b><small>${[z.alt&&z.jetzt&&z.dif?`damals ${fD(z.alt)}, jetzt ${fD(z.jetzt)}`:z.jetzt&&fD(z.jetzt),z.sp&&pl(z.sp,'Schritt später','Schritte später'),z.fr&&pl(z.fr,'Schritt früher','Schritte früher'),z.neu>0&&`${z.neu} neu`,z.er&&`${z.er} erledigt`].filter(Boolean).join(', ')}</small></span></div>`)}</div>
 ${d.l.length?h`<h3 class="st-h">Verschobene Einträge</h3><div class="scroll"><table class="tb st-tb st-mt"><thead><tr><th>Was</th><th>Damals</th><th>Jetzt</th><th>Unterschied</th></tr></thead><tbody>${d.l.slice(0,N).map(z=>h`<tr><th><button type="button" class="ti" data-ed="${z.x.id}">${P.brk(z.x.t)}</button><small>${ort(z.x)}</small></th><td data-l="Damals">${fD(z.a)}${z.da?h`<small>${z.da}</small>`:''}</td><td data-l="Jetzt">${fD(z.e)}${z.x.st==='fertig'?h`<small>erledigt</small>`:late(z.x)?h`<small>überfällig</small>`:''}</td><td data-l="Unterschied"><span class="${z.n>0?'late':'gut'}">${driftT(z.n)}</span></td></tr>`)}</tbody></table></div>${d.l.length>15?h`<button type="button" class="b klein mt" data-act="st.bam">${S.stBaM?'Weniger zeigen':`Alle ${Math.min(500,d.l.length)} zeigen`}</button>`:''}`:h`<p class="mt">Seit damals hat sich kein Termin verschoben.</p>`}
 ${d.ohne.length?h`<p class="mut mt st-lw">Ohne Termin seither: ${d.ohne.slice(0,6).map(z=>z.x.t).join(', ')}${d.ohne.length>6?` und ${d.ohne.length-6} weitere`:''}.</p>`:''}${d.neu.length?h`<p class="mut mt st-lw">Neu seither: ${d.neu.slice(0,6).map(x=>x.t).join(', ')}${d.neu.length>6?` und ${d.neu.length-6} weitere`:''}.</p>`:''}
 <div class="row mt"><button type="button" class="b klein" data-act="st.baum" data-id="${b.id}"${rwAus()}>Umbenennen</button><button type="button" class="b klein bad" data-act="st.baweg" data-id="${b.id}"${rwAus()}>Diesen Stand löschen</button></div>`}});
act('st.bam',()=>{S.stBaM=!S.stBaM;keep();later()});
P.slot('zeitplan','basis',(x,o)=>{const b=standA(),z=b?.m.get(x.id);if(!z||!z[2]||!x.e||z[2]===x.e&&(!z[1]||z[1]===x.s))return'';const n=diffD(z[2],x.e);return streif('al',z[1]&&z[1]<=z[2]?z[1]:z[2],z[2],o,`${b.t}: ${z[1]?fD(z[1])+' bis ':''}${fD(z[2])}\njetzt ${x.s?fD(x.s)+' bis ':''}${fD(x.e)}${n?`, ${driftT(n)}`:''}`)});

/* Was die Striche im Zeitplan bedeuten, steht darunter, nicht nur im Hinweis beim Zeigen */
P.hook('draw','',()=>{if(S.v!=='zeitplan'||!$('#view .tl')||$('#view .st-tl'))return;const b=on('basis')&&standA(),k=on('kritisch');if(!b&&!k)return;const e=document.createElement('ul');e.className='leg st-tl';
 P.set(e,h`${k?h`<li class="kr">kritisch: ${opt('kritisch.grenze')?`höchstens ${pl(opt('kritisch.grenze'),'Tag','Tage')} Spielraum`:'kein Spielraum'}</li><li class="pu">Puffer: so lange darf es sich hinziehen</li>`:''}${b?h`<li class="al">${b.t}</li>`:''}`);$('#view').append(e)});

/* ==================== Schätzungen verbessern ==================== */
/* Erledigte Schritte der letzten sechs Monate mit Schätzung und erfasster Zeit. Der Faktor ist der mittlere Wert (Median), einzelne Ausreißer zählen darum kaum.
   Nach einer Korrektur zählen für den Bereich nur noch Schritte, die danach fertig wurden. Rechnet nicht mit lage(), denn die braucht den Faktor selbst. */
const mitte=l=>{const s=l.slice().sort((a,b)=>a-b),n=s.length;return n?n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2:0};
const GROE=[['Klein, bis 2 Stunden',n=>n<=2],['Mittel, bis 8 Stunden',n=>n>2&&n<=8],['Groß, über 8 Stunden',n=>n>8]];
const kalib=()=>memo('st-kal',()=>{
 const T=today(),ab=P.addM(T,-6),o=rec('o/st')||{},l=[];let ohneZeit=0;
 for(const x of P.steps()){if(x.st!=='fertig'||!(x.h>0)||!x.d||x.d<ab)continue;const m=(+P.s.minuten(x.id,'2000-01-01',T)||0)/60;if(!(m>0)){ohneZeit++;continue}const b=P.area(x),k=okD(String(o['k_'+b]||''));l.push({x,b,h:x.h,m,q:clamp(m/x.h,.1,10),neu:!k||x.d>k})}
 const min=opt('kalibrierung.ab'),alle=l.filter(z=>z.neu),ges=alle.length>=min?mitte(alle.map(z=>z.q)):0,je={};
 for(const b of Object.keys(AREA)){const e=alle.filter(z=>z.b===b),kor=okD(String(o['k_'+b]||'')),f=e.length>=min?mitte(e.map(z=>z.q)):!kor&&ges?ges:1;je[b]={n:e.length,q:e.length?mitte(e.map(z=>z.q)):0,kor,f:Math.abs(f-1)<.05?1:clamp(Math.round(f*100)/100,.25,4),eigen:e.length>=min}}
 return{l:l.sort((a,b)=>b.x.d.localeCompare(a.x.d)),alle,ges,je,min,ohneZeit}});
P.provide('faktor','kalibrierung',b=>Object.hasOwn(AREA,b)?kalib().je[b].f:1);
const fakT=q=>q===0?'':Math.abs(q-1)<.05?'wie geschätzt':q>=2||q<=.5?`${fN(q,1)}-mal so lange`:`${Math.round(Math.abs(q-1)*100)} % ${q>1?'länger':'kürzer'}`;
/* Dasselbe als Ergänzung zu „Du brauchst“ */
const fakN=q=>Math.abs(q-1)<.05?'mittlerer Wert':q>=2||q<=.5?'wie geschätzt, mittlerer Wert':'als geschätzt, mittlerer Wert';
const neuH=n=>n>=2?Math.round(n*2)/2:Math.max(.25,Math.round(n*4)/4);
const kalOffen=()=>P.open().filter(x=>x.h>0&&kalib().je[P.area(x)].f!==1).map(x=>({x,f:kalib().je[P.area(x)].f})).filter(z=>neuH(z.x.h*z.f)!==z.x.h);
act('st.kal',()=>{const T=today(),l=kalOffen();vorschau({title:'Schätzungen anpassen',text:'Jede offene Schätzung wird mit dem Wert ihres Bereichs malgenommen. Danach rechnen die Prognosen nicht noch einmal damit, sondern warten auf neue Erfahrungswerte.',zeilen:l.map(({x,f})=>({x,t:x.t,unter:ort(x),gr:`${AREA[P.area(x)]}, ${fakT(f)}`,alt:std(x.h),neu:std(neuH(x.h*f)),aend:[[x.id,{h:neuH(x.h*f),...(x.h1?{h1:neuH(x.h1*f)}:{}),...(x.h2?{h2:neuH(x.h2*f)}:{})}],['o/st',{['k_'+P.area(x)]:T}]]})),label:n=>pl(n,'Schätzung','Schätzungen')+' angepasst',leer:'Keine offene Schätzung muss sich ändern.'})});
view({id:'schaetzung',fn:'kalibrierung',gr:G,name:'Schätzungen',html(){
 const k=kalib(),kopf=h`<h2>Schätzungen verbessern</h2>`,n=k.alle.length,offen=kalOffen(),da=Object.keys(AREA).filter(b=>k.je[b].n||k.je[b].kor);
 if(!k.l.length)return h`<div class="kopf">${kopf}</div>${P.empty(`Hier vergleicht der Planer, wie lange erledigte Schritte wirklich gedauert haben. Dafür braucht ein Schritt eine Schätzung und erfasste Zeit. Ab ${k.min} solchen Schritten rechnet er mit.${k.ohneZeit?` ${pl(k.ohneZeit,'erledigter Schritt hat','erledigte Schritte haben')} eine Schätzung, aber keine erfasste Zeit.`:''}`,h`<div class="row">${P.VIEW.zeiten&&(!P.VIEW.zeiten.fn||on(P.VIEW.zeiten.fn))?h`<button type="button" class="b pri" data-v="zeiten">Zeit erfassen</button>`:''}<button type="button" class="b" data-act="st.ohne">Schätzungen eintragen</button></div>`)}`;
 return h`<div class="kopf">${kopf}${offen.length?h`<button type="button" class="b pri" data-act="st.kal"${rwAus()}>${pl(offen.length,'Schätzung','Schätzungen')} anpassen</button>`:''}</div>
 <div class="kzn st-kzn">${P.stat({name:'Du brauchst',wert:n?fakT(mitte(k.alle.map(z=>z.q))):'offen',zusatz:n?fakN(mitte(k.alle.map(z=>z.q))):'noch keine Daten'})}${P.stat({name:'Grundlage',wert:pl(n,'Schritt','Schritte'),zusatz:'aus den letzten sechs Monaten'})}${k.ohneZeit?P.stat({name:'Ohne erfasste Zeit',wert:fN(k.ohneZeit),zusatz:'zählen hier nicht'}):''}</div>
 <p class="mut mb">${n<k.min?`Noch ${pl(k.min-n,'Schritt','Schritte')} mit Schätzung und erfasster Zeit, dann rechnen alle Prognosen damit.`:offen.length?'Alle Prognosen rechnen schon mit diesen Werten. Du kannst deine offenen Schätzungen auch dauerhaft anpassen.':'Deine offenen Schätzungen passen zu deinen bisherigen Werten.'}</p>
 ${da.length?h`<div class="scroll"><table class="tb st-tb st-mt"><thead><tr><th>Bereich</th><th>Schritte</th><th>Gebraucht</th><th>Gerechnet wird mit</th></tr></thead><tbody>${da.map(b=>{const j=k.je[b];return h`<tr><th>${AREA[b]}</th><td data-l="Schritte">${j.n}</td><td data-l="Gebraucht">${j.n?fakT(j.q):'offen'}</td><td data-l="Gerechnet wird mit">${j.f===1?j.kor&&!j.eigen?`angepasst am ${fD(j.kor)}`:'deiner Schätzung':h`${fakT(j.f)}${j.eigen?'':h`<small>aus allen Bereichen</small>`}`}</td></tr>`})}</tbody></table></div>`:''}
 <h3 class="st-h">Nach Größe</h3>${P.chart.rank(GROE.map(([name,f])=>{const l=k.alle.filter(z=>f(z.h));return{name,v:l.length?mitte(l.map(z=>z.q)):0,text:l.length?fakT(mitte(l.map(z=>z.q))):'keine Daten',tip:pl(l.length,'Schritt','Schritte')}}))}
 <h3 class="st-h">Zuletzt erledigt</h3><div class="scroll"><table class="tb st-tb st-mt"><thead><tr><th>Schritt</th><th>Geschätzt</th><th>Gebraucht</th><th>Unterschied</th></tr></thead><tbody>${k.l.slice(0,30).map(z=>h`<tr><th><button type="button" class="ti" data-ed="${z.x.id}">${P.brk(z.x.t)}</button></th><td data-l="Geschätzt">${std(z.h)}</td><td data-l="Gebraucht">${std(z.m)}</td><td data-l="Unterschied">${fakT(z.q)}${z.neu?'':h`<small>vor der Anpassung</small>`}</td></tr>`)}</tbody></table></div>
 ${mehr('st-kaw','So wird gerechnet',h`<div class="st-tx"><p>Für jeden erledigten Schritt wird die erfasste Zeit durch die geschätzte geteilt. Der mittlere Wert aller Schritte eines Bereichs ist der Faktor, mit dem deine offenen Schätzungen malgenommen werden. Einzelne Ausreißer ändern ihn kaum.</p><p>Hat ein Bereich noch keine ${k.min} Schritte, gilt der Wert aus allen Bereichen zusammen. Unterschiede unter 5 % zählen nicht. Nach einer Anpassung beginnt die Messung für diesen Bereich neu.</p></div>`)}`}});
P.hint({fn:'kalibrierung',id:'kalibrierung',run:()=>{const l=kalOffen();return l.length?[{id:'st-kalib',art:'Schätzung',titel:`${pl(l.length,'offene Schätzung','offene Schätzungen')} anpassen`,text:`Erledigte Schritte brauchten anders lange als geschätzt: ${[...new Set(l.map(z=>P.area(z.x)))].slice(0,3).map(b=>`${AREA[b]} ${fakT(kalib().je[b].f)}`).join(', ')}.`,gewinn:clamp(30+l.length,30,60),stufe:l.length,go:()=>P.go('schaetzung')}]:[]}});

/* ==================== Befehle ==================== */
P.cmd({fn:'termincheck',name:'Schritte ohne Schätzung durchgehen',run:ohneBlatt});
P.cmd({fn:'termincheck',name:'Annahmen für Prognosen ändern',run:annahmen});
P.cmd({fn:'glaetten',name:'Auslastung glätten',run:()=>glattZeig()});
P.cmd({fn:'abhaengig',name:'Schritte nacheinander verketten',run:kettNeu});
P.cmd({fn:'abhaengig',name:'Vorgänger wählen',run:vorNeu});
P.cmd({fn:'basis',name:'Planstand einfrieren',run:friere});

P.mod.strategie={auslast:AL,plane,kern:{nr,dat,netz,ruest,lauf,rueck,luecke,simuliere,LANG,OHNE},lage,aufgaben,grund,check,gehtAuf,hilfe,bisDahin,rechne,saub,szNeu,tempo,last,lastJetzt,zeitraeume,imZr,woche,glaette,einplanen,stand,posten,sparen,konflikte,kreisUeber,graph,fenst,luft,spaetAb,staende,drift,kalib,meilen};
}
