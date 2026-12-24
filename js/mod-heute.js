'use strict';
/* Heute: Tagesplan, Woche, Zeiterfassung, Fokus und Wiederholungen.
   Tagesplan      h/<JJJJ-MM-TT>     {top:'id id' Wichtigste, fr:'id' zuerst erledigen, st:1 Tagesstart gemacht, ab:1 Tag abgeschlossen, tx:'Zeile zum Tag', en:'1' Energie heute}
   Zeitkonto      t/<id>/<JJJJ-MM>   {'05':ganze Minuten am 5.}; der Abgleich zweier Geräte addiert
   Stunden        o/std              {w1..w7 Stunden Mo bis So (fehlt einer: Rest gleichmäßig), ft Stunden an Feiertagen, 'f2027-07-05':'2027-07-18|0|Urlaub'}
   Laufende Zeit  o/lauf             {l:'<id> <Beginn ms> <Gerät>[ <Pomodoro-Beginn ms> <Arbeit ms> <Pause ms> <Runden>]', id, ab}; l gilt, id und ab sind nur Abschrift
   Gebuchte Läufe o/lz               {'<Beginn>-<Gerät>-<gebucht von>':'<id>|<Ende ms>|2027-03-10:25,2027-03-11:5|<x von Hand oder Pomodoro wie in l>'}, 30 Tage lang, damit zwei Geräte keine Minute doppelt buchen */
{
const{$,$$,h,fn,on,opt,rec,recs,save,patch,today,addD,diffD,wtag,montag,fN,fMin,fP,fD,fDk,fDw,okD,chg,inp,sub,sheet,later,it,kids,anc,root,area,parked,isLeaf,clamp,sum,memo,num,pl,S,keep,AREA,WT,WTL,MON,p2,iso,view}=P;
const G='heute',Z='zeit';
fn({id:'heute',gr:G,name:'Tagesplan',text:'Zeigt, was heute zählt: eingeplante, fällige und liegen gebliebene Schritte, abgeglichen mit deinen Stunden.',from:'Things, Todoist, TickTick',std:true,lean:true,view:'heute',opts:[{id:'vorschlaege',name:'Vorschläge zum Auffüllen',type:'num',min:0,max:10,step:1,std:3,text:'So viele passende Schritte schlägt der Tagesplan vor. Mit 0 sind sie aus.'},{id:'marke',name:'„Fast voll“ melden ab',type:'num',min:50,max:100,step:5,std:80,unit:'%',text:'Anteil deiner Stunden für den Tag.'}]});
fn({id:'woche',gr:G,name:'Wochenplan',text:'Verteilt Schritte auf die sieben Tage und zeigt, ob die Stunden reichen. Füllt die Woche auf Wunsch selbst, mit Vorschau.',from:'Sunsama, Tweek',std:true,needs:['heute'],view:'woche',opts:[{id:'annahme',name:'Annahme für Schritte ohne Schätzung',type:'num',min:.25,max:8,step:.25,std:1,unit:'h',text:'Gilt nur beim automatischen Füllen.'},{id:'luft',name:'Luft lassen',type:'num',min:0,max:50,step:5,std:10,unit:'%',text:'Dieser Anteil deiner Stunden bleibt beim Füllen frei.'}]});
fn({id:'kapazitaet',gr:G,name:'Stunden je Wochentag',text:'Legt fest, wie viele Stunden du an welchem Tag hast, dazu Urlaub, freie Tage und Feiertage.',from:'Sunsama, SkedPal',std:true,go:'hz.std',goName:'Stunden einstellen'});
fn({id:'top3',gr:G,name:'Drei Wichtigste',text:'Hält bis zu drei Schritte des Tages ganz oben.',from:'Productivity Planner',std:true,needs:['heute'],opts:[{id:'zahl',name:'Wie viele',type:'num',min:1,max:5,step:1,std:3}]});
fn({id:'wiederholen',gr:G,name:'Wiederholen',text:'Legt den nächsten Termin an, sobald du einen wiederkehrenden Schritt erledigst.',from:'Todoist, Things',std:true});
fn({id:'verschoben',gr:G,name:'Aufschieber erkennen',text:'Zählt, wie oft du einen Schritt verschiebst, und fragt beim dritten Mal, ob du ihn teilen, parken oder gleich angehen willst.',from:'Sunsama, Amazing Marvin',std:true,opts:[{id:'ab',name:'Nachfragen ab',type:'num',min:2,max:10,step:1,std:3,unit:'Mal'},{id:'zaehlt',name:'Was zählt',type:'wahl',options:{erreicht:'Wenn der alte Tag schon da war',jede:'Jede Verschiebung auf später'},std:'erreicht',text:'Hast du seit dem alten Tag schon Zeit für den Schritt erfasst, zählt es nicht.'}]});
fn({id:'tagesstart',gr:G,name:'Tagesstart',text:'Plant den Tag in drei kurzen Schritten: Reste klären, auswählen, mit deinen Stunden abgleichen.',from:'Sunsama, Akiflow',needs:['heute']});
fn({id:'feierabend',gr:G,name:'Tagesabschluss',text:'Klärt am Abend, was mit offenen Schritten geschieht, und hält eine Zeile zum Tag fest.',from:'Sunsama',needs:['heute'],opts:[{id:'ab',name:'Anbieten ab',type:'num',min:12,max:23,step:1,std:18,unit:'Uhr'}]});
fn({id:'frosch',gr:G,name:'Unangenehmes zuerst',text:'Markiert einen Schritt des Tages, den du vor allem anderen erledigst.',from:'Eat the Frog, Amazing Marvin',needs:['heute']});
fn({id:'zufall',gr:G,name:'Zufallsschritt',text:'Sucht dir einen passenden Schritt aus, wenn das Entscheiden schwerfällt. Wertvolle Schritte kommen öfter dran.',from:'Amazing Marvin',needs:['heute']});
fn({id:'nurdrei',gr:G,name:'Nur drei zeigen',text:'Zeigt in „Heute“ nur die nächsten drei Schritte. Der Rest wartet hinter einem Knopf.',from:'Things, Nutzerwünsche',needs:['heute']});
fn({id:'warten',gr:G,name:'Warten auf',text:'Sammelt Schritte, bei denen du auf jemanden wartest, mit einem Tag zum Nachfassen.',from:'Getting Things Done, OmniFocus',needs:['heute']});
fn({id:'timer',gr:Z,name:'Zeiterfassung',text:'Misst die Zeit je Schritt mit Start und Stopp, auf allen Geräten, und stellt sie deiner Schätzung gegenüber.',from:'Toggl Track, Clockify, TickTick',std:true,opts:[{id:'vergessen',name:'Nachfragen nach',type:'num',min:1,max:12,step:1,std:4,unit:'h',text:'Läuft die Zeit länger, fragt der Planer, wie viel davon er buchen soll.'}]});
fn({id:'zeiten',gr:Z,name:'Zeitbericht',text:'Erfasste Zeit nach Tag, Woche und Bereich, mit einer Liste zum Korrigieren.',from:'Toggl Track, RescueTime',std:true,needs:['timer'],view:'zeiten'});
fn({id:'pomodoro',gr:Z,name:'Pomodoro',text:'Teilt die Arbeit in feste Abschnitte mit Pausen. Nur die Arbeitszeit wird erfasst.',from:'Forest, Focus To-Do, TickTick',needs:['timer'],opts:[{id:'arbeit',name:'Arbeit',type:'num',min:5,max:120,step:5,std:25,unit:'Min'},{id:'pause',name:'Pause',type:'num',min:1,max:60,step:1,std:5,unit:'Min'},{id:'runden',name:'Runden',type:'num',min:1,max:12,step:1,std:4},{id:'lang',name:'Lange Pause danach',type:'num',min:0,max:120,step:5,std:15,unit:'Min'},{id:'ton',name:'Ton beim Wechsel',type:'wahl',options:{aus:'Aus',leise:'Leise',laut:'Laut'},std:'leise',text:'Klingt nur auf dem Gerät, auf dem du gestartet hast.'},{id:'immer',name:'Jede Zeiterfassung so starten',type:'bool',std:true,text:'Sonst gibt es dafür die eigene Aktion „Pomodoro starten“.'}]});
fn({id:'fokus',gr:Z,name:'Fokusmodus',text:'Zeigt nur einen Schritt mit Notiz und laufender Zeit, sonst nichts.',from:'Sunsama, Llama Life',std:true,opts:[{id:'start',name:'Zeit beim Öffnen starten',type:'bool',std:false}]});
fn({id:'passtjetzt',gr:Z,name:'Was passt gerade',text:'Findet Schritte, die in deine freien Minuten passen, die besten zuerst.',from:'Nirvana, Getting Things Done',std:true,needs:['heute']});
fn({id:'energie',gr:Z,name:'Energie',text:'Kennzeichnet, ob ein Schritt wenig oder viel Energie braucht, zum Filtern und Auswählen.',from:'Nirvana, Everdo'});
fn({id:'zeitbloecke',gr:Z,name:'Zeitblöcke',text:'Legt Schritte auf Uhrzeiten, mit einer Linie für jetzt und einem Hinweis bei Überschneidungen.',from:'Google Kalender, Akiflow, SkedPal',needs:['heute'],opts:[{id:'von',name:'Tag beginnt um',type:'num',min:0,max:12,step:1,std:6,unit:'Uhr'},{id:'bis',name:'Tag endet um',type:'num',min:13,max:24,step:1,std:22,unit:'Uhr'}]});

/* ==================== Felder ==================== */
/* rc mit rn: 'woche' und 2 heißt alle 2 Wochen. ra: ab dem Tag der Erledigung gezählt. rv: Eintrag, aus dem dieser entstand. rt: gewünschter Monatstag, wenn der Monat kürzer ist. */
const RC={tag:'Täglich',werktag:'Montag bis Freitag',woche:'Wöchentlich',monat:'Monatlich',jahr:'Jährlich'},EN={1:'Niedrig',2:'Mittel',3:'Hoch'};
const nur=x=>!x.id||!!x.p&&!kids(x.id).length;
P.field({id:'pd',fn:'heute',type:'date',sec:'Tagesplan',name:'Eingeplant am',nur,col:true,xl:'Eingeplant'});
P.field({id:'ph',fn:'heute',type:'num',min:0,max:24,step:.25,unit:'h',sec:'Tagesplan',name:'Davon an diesem Tag',help:'Für große Schritte, von denen du an dem Tag nur einen Teil schaffst.',nur});
P.field({id:'pt',fn:'zeitbloecke',type:'time',sec:'Tagesplan',name:'Beginn um',nur,col:true,xl:'Uhrzeit'});
P.field({id:'en',fn:'energie',type:'wahl',options:EN,sec:'Tagesplan',name:'Nötige Energie',nur,col:true,xl:'Energie'});
P.field({id:'rc',fn:'wiederholen',type:'wahl',options:RC,sec:'Wiederholen',name:'Wiederholen',leer:'Nicht wiederholen',help:'Beim Erledigen entsteht der nächste Termin.',nur,col:true,xl:'Wiederholen'});
P.field({id:'rn',fn:'wiederholen',type:'num',min:1,max:99,step:1,ph:'1',sec:'Wiederholen',name:'Abstand',help:'2 bei „Wöchentlich“ heißt alle 2 Wochen.',nur,xl:'Abstand'});
P.field({id:'rb',fn:'wiederholen',type:'date',sec:'Wiederholen',name:'Wiederholen bis',nur,xl:'Wiederholen bis'});
P.field({id:'ra',fn:'wiederholen',type:'bool',sec:'Wiederholen',name:'Ab dem Tag der Erledigung zählen',help:'Sonst zählt der Abstand ab dem Termin.',nur,xl:'Ab Erledigung'});
P.field({id:'rv',fn:'wiederholen',type:'text',max:80,versteckt:true});
P.field({id:'rt',fn:'wiederholen',type:'num',min:1,max:31,versteckt:true});
P.field({id:'vs',fn:'verschoben',type:'num',min:0,max:999,versteckt:true});
P.field({id:'ww',fn:'warten',type:'text',max:120,sec:'Warten auf',name:'Wartet auf',ph:'Name oder Stelle',nur,col:true,xl:'Wartet auf'});
P.field({id:'wd',fn:'warten',type:'date',sec:'Warten auf',name:'Nachfassen am',nur,col:true,xl:'Nachfassen am'});

/* ==================== Hilfen ==================== */
/* Aktionen, die auch aus der Befehlssuche kommen */
const AK={},act=(n,f)=>{AK[n]=f;P.act(n,f)},leerK=document.createElement('button'),act_=n=>AK[n](leerK);
/* Der Browser meldet das Schließen verspätet. Ist dann schon das nächste Fenster offen, darf es seinen Zustand nicht verlieren, deshalb bekommt onClose das geschlossene Blatt mit. */
const blatt=o=>{const b=sheet({...o,onClose:()=>o.onClose(b)});return b};
/* Nachschlagen nach Kennungen aus den Daten, ohne geerbte Schlüssel wie constructor */
const karte=o=>Object.assign(Object.create(null),o),enN=x=>Object.hasOwn(EN,x.en||'')?EN[x.en].toLowerCase():'';
const J=()=>Date.now(),leer=x=>!kids(x.id).length,offen=x=>!!x&&x.st!=='fertig'&&!parked(x),schritt=x=>!!x&&isLeaf(x);
/* Stunden: Viertel genau, sonst eine Stelle */
const std=v=>fN(v,Number.isInteger(Math.round(v*100)/25)?2:1)+'\u00a0h';
const tagName=D=>{const n=diffD(today(),D);return n===0?'heute':n===1?'morgen':n===-1?'gestern':fDw(D)};
const fDl=D=>`${WTL[wtag(D)]}, ${+D.slice(8)}. ${MON[+D.slice(5,7)-1]}${D.slice(0,4)===today().slice(0,4)?'':' '+D.slice(0,4)}`;
/* Mit Jahr, wenn es ein anderes ist */
const fDj=D=>fDw(D)+(D.slice(0,4)===today().slice(0,4)?'':D.slice(0,4));
const uhrV=ms=>{const d=new Date(ms);return p2(d.getHours())+':'+p2(d.getMinutes())};
const wannT=ms=>{const D=iso(new Date(ms)),n=diffD(D,today());return(n===0?'':n===1?'gestern, ':fDw(D)+', ')+uhrV(ms)+' Uhr'};
const kurz=(t,n=60)=>t.length>n?t.slice(0,n-1).trimEnd()+' …':t;
const minZ=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t||'')?+t.slice(0,2)*60+ +t.slice(3):null,zMin=m=>p2(Math.floor(m/60))+':'+p2(m%60);
/* „90“, „1:30“, „1,5 h“, „1 h 30“ in Minuten. Eine Zahl ohne Einheit sind Minuten, mit Komma Stunden. */
const dauer=t=>{t=String(t??'').slice(0,40).replace(/\s+/g,' ').trim().toLowerCase().replace(',','.').slice(0,20);let m=/^(\d{1,2}):([0-5]\d)$/.exec(t);if(m)return+m[1]*60+ +m[2];
 m=/^(\d{1,2}) ?h(?:std)? ?(\d{1,2})(?: ?m(?:in)?)?$/.exec(t);if(m&&+m[2]<60)return+m[1]*60+ +m[2];
 m=/^(\d{1,4}(?:\.\d{1,2})?) ?(h|std|stunden?|min|minuten?|m)?$/.exec(t);if(!m)return NaN;return Math.round(+m[1]*(/^[hs]/.test(m[2]||'')||!m[2]&&m[1].includes('.')?60:1))};
const stdMin=m=>Math.floor(m/60)+':'+p2(m%60);
const wartet=x=>!!(x.ww||x.wd)&&on('warten'),blockiert=x=>(P.s.blockiert(x)||[]).length>0;
/* Was noch zu tun ist, in Stunden: Schätzung minus erfasste Zeit. 0 heißt ohne Schätzung oder schon aufgebraucht. */
const restH=x=>x.h?Math.max(0,x.h-P.s.minuten(x.id)/60):0;
/* Fristen in Worten */
const frist=x=>{if(!x.e)return'';const n=diffD(today(),x.e);return n<0?`${pl(-n,'Tag','Tage')} überfällig`:n===0?'heute fällig':n===1?'morgen fällig':n<7?'fällig am '+WTL[wtag(x.e)]:`bis ${x.e.slice(0,4)===today().slice(0,4)?fDk(x.e):fD(x.e)}`};
/* Alle machbaren offenen Schritte, die besten zuerst: erst die Reihenfolge aus „Als Nächstes“, dann der Rest nach Wert */
const machbar=x=>!wartet(x)&&!(x.s&&x.s>today())&&!blockiert(x);
const rang=()=>memo('hz-rang',()=>{const da=new Set(),a=[];for(const x of P.s.naechste()||[]){const y=x&&it(x.id);if(y&&schritt(y)&&offen(y)&&!da.has(y.id)){da.add(y.id);a.push(y)}}
 const r=P.open().filter(x=>!da.has(x.id)).map(x=>[x,P.s.wert(x)]).sort((p,q)=>q[1]-p[1]||(p[0].e||'9999').localeCompare(q[0].e||'9999')||p[0].ord-q[0].ord).map(z=>z[0]);return[...a,...r].filter(machbar)});

/* ==================== Mehrere Funktionen, eine Meldung ==================== */
let saetze=[],satzT='';
const melde=t=>{saetze.push(t)};
P.hook('ops','',(ops,{label})=>{nachziehen();saetze=[];satzT=label});
P.hook('saved','',()=>{bild=foto();bildRev=P.rev;const l=saetze;saetze=[];if(l.length)P.toast([satzT,...l].filter(Boolean).map(t=>/[.?]$/.test(t)?t:t+'.').join(' '),true)});
/* Rückgängig merkt sich ganze alte Zeitkonten. Kommen inzwischen Minuten von einem anderen Gerät dazu, rücken die gemerkten Stände mit, sonst gingen sie verloren. */
let bild=null,bildRev=-1;
const foto=()=>{const m=new Map();for(const r of recs('t/'))m.set(r.key,rec(r.key));for(const k of['o/lz','o/lauf'])m.set(k,rec(k)||{});return m};
/* Hat ein anderes Gerät gestartet oder gestoppt oder wurde Gebuchtes berichtigt, fasst „Rückgängig“ die Zeiten davor nicht mehr an. Sonst käme ein überholter Lauf wieder oder der neue ginge verloren. */
const zeitFest=()=>{for(const l of[P.undo,P.redo])for(let i=l.length-1;i>=0;i--){l[i].back=l[i].back.filter(([k])=>k!=='o/lauf'&&k!=='o/lz'&&!k.startsWith('t/'));if(!l[i].back.length)l.splice(i,1)}};
function nachziehen(eigen){
 if(P.rev===bildRev)return;const neu=foto(),alt=bild;bild=neu;bildRev=P.rev;if(!alt||!P.undo.length&&!P.redo.length)return;
 if(!eigen&&(alt.get('o/lauf').l||'')!==(neu.get('o/lauf').l||''))return zeitFest();
 for(const k of new Set([...alt.keys(),...neu.keys()])){if(k==='o/lauf')continue;const a=alt.get(k)||{},b=neu.get(k)||{},f=Object.keys({...a,...b}).filter(i=>a[i]!==b[i]);if(!f.length)continue;
  for(const l of[P.undo,P.redo])for(const u of l)for(const z of u.back)if(z[0]===k){const o={...(z[1]||{})};for(const i of f){if(k==='o/lz'){if(b[i]===undefined)delete o[i];else o[i]=b[i]}else{const n=(+o[i]||0)+(+b[i]||0)-(+a[i]||0);if(n>0)o[i]=n;else delete o[i]}}z[1]=Object.keys(o).length?o:null}}}

/* ==================== Stunden je Tag ==================== */
/* Ostersonntag nach der gregorianischen Osterformel */
const ostern=j=>{const a=j%19,b=Math.floor(j/100),c=j%100,g=Math.floor((b-Math.floor((b+8)/25)+1)/3),k=(19*a+b-Math.floor(b/4)-g+15)%30,m=(32+2*(b%4)+2*Math.floor(c/4)-k-c%4)%7,n=k+m-7*Math.floor((a+11*k+22*m)/451)+114;return`${j}-${p2(Math.floor(n/31))}-${p2(n%31+1)}`};
const feiertag=D=>{const j=D.slice(0,4),o=memo('hz-ft'+j,()=>{const s=ostern(+j);return new Map([[j+'-01-01','Neujahr'],[addD(s,-2),'Karfreitag'],[addD(s,1),'Ostermontag'],[j+'-05-01','Tag der Arbeit'],[addD(s,39),'Christi Himmelfahrt'],[addD(s,50),'Pfingstmontag'],[j+'-10-03','Tag der Deutschen Einheit'],[j+'-12-25','Erster Weihnachtstag'],[j+'-12-26','Zweiter Weihnachtstag']])});return o.get(D)||''};
const stdD=()=>memo('hz-std',()=>{const r=rec('o/std')||{},w=[],frei=[];let fest=0,offen=0;for(let i=0;i<7;i++){const v=r['w'+(i+1)];if(v===undefined)offen++;else fest+=w[i]=clamp(+v||0,0,24)}
 const rest=offen?Math.max(0,P.cap-fest)/offen:0;for(let i=0;i<7;i++)w[i]??=rest;
 for(const[k,v]of Object.entries(r)){const von=/^f(\d{4}-\d\d-\d\d)$/.exec(k)?.[1];if(!okD(von))continue;const[bis,h,...n]=String(v).split('|');if(okD(bis)&&bis>=von)frei.push({von,bis,h:clamp(num(h),0,24),name:n.join('|').slice(0,60)})}
 frei.sort((a,b)=>diffD(a.von,a.bis)-diffD(b.von,b.bis)||a.von.localeCompare(b.von));return{w,frei,ft:r.ft===undefined?null:clamp(+r.ft||0,0,24),summe:sum(w),eigen:offen<7}});
/* Kürzester passender Zeitraum, dann Feiertag, dann Wochentag */
const stdAm=D=>{const s=stdD(),a=s.frei.find(z=>D>=z.von&&D<=z.bis);return a?a.h:s.ft!==null&&feiertag(D)?s.ft:s.w[wtag(D)]};
const stdGrund=D=>{if(!on('kapazitaet'))return'';const s=stdD(),a=s.frei.find(z=>D>=z.von&&D<=z.bis);return a?a.name||'freier Tag':s.ft!==null&&feiertag(D)||''};
P.provide('stundenAm','kapazitaet',D=>okD(D)?stdAm(D):undefined);

/* ==================== Zeitkonten ==================== */
/* Je Eintrag samt allem darunter, und '' für alles: Tage aufsteigend mit laufender Summe */
const konten=()=>memo('hz-konten',()=>{const m=new Map(),dazu=(id,d,n)=>{let o=m.get(id);if(!o)m.set(id,o=new Map());o.set(d,(o.get(d)||0)+n)};
 for(const r of recs('t/')){const i=r.id.lastIndexOf('/'),id=r.id.slice(0,i),mo=r.id.slice(i+1);if(i<1)continue;const x=it(id),wer=['',id,...(x?anc(x).map(a=>a.id):[])];
  for(const k in r){const d=mo+'-'+k,n=/^\d\d$/.test(k)&&okD(d)?clamp(Math.round(+r[k]||0),0,1440):0;if(n)for(const w of wer)dazu(w,d,n)}}
 const f=new Map();for(const[id,o]of m){const t=[...o.keys()].sort(),s=[0];for(const d of t)s.push(s[s.length-1]+o.get(d));f.set(id,{t,s})}return f});
const vor=(t,d)=>{let a=0,b=t.length;while(a<b){const m=a+b>>1;t[m]<d?a=m+1:b=m}return a};
const minuten=(id,von,bis)=>{const k=konten().get(id||'');return k?Math.max(0,k.s[vor(k.t,(bis||'9')+'~')]-k.s[vor(k.t,von||'')]):0};
P.provide('minuten','timer',(id,von,bis)=>minuten(id,von,bis));
/* Einträge der Zeitliste: ein Schritt an einem Tag */
const zeitListe=()=>memo('hz-zl',()=>recs('t/').flatMap(r=>{const i=r.id.lastIndexOf('/'),id=r.id.slice(0,i),mo=r.id.slice(i+1);return i<1?[]:Object.keys(r).filter(k=>/^\d\d$/.test(k)&&okD(mo+'-'+k)&&+r[k]>0).map(k=>({id,d:mo+'-'+k,m:clamp(Math.round(+r[k]),0,1440)}))}).sort((a,b)=>b.d.localeCompare(a.d)||b.m-a.m));

const inOps=(ops,k)=>{for(let i=ops.length-1;i>=0;i--)if(ops[i][0]===k)return ops[i][1];return rec(k)};
const setz=(ops,k,o)=>{const i=ops.findIndex(z=>z[0]===k),n=o&&Object.keys(o).length?o:null;if(i>=0)ops[i]=[k,n];else ops.push([k,n]);return ops};
/* Minuten buchen oder abziehen: tage={'2027-03-10':25} */
function buche(ops,id,tage){const je={};for(const d in tage)if(okD(d)&&tage[d])(je[d.slice(0,7)]??={})[d.slice(8)]=tage[d];
 for(const mo in je){const k=`t/${id}/${mo}`,o={...inOps(ops,k)};for(const t in je[mo]){const n=clamp(Math.round((+o[t]||0)+je[mo][t]),0,1440);if(n)o[t]=n;else delete o[t]}setz(ops,k,o)}return ops}
/* Zeitstücke [[von,bis]] in ms auf Tage verteilen. Gerundet wird der laufende Stand: Die Tage ergeben zusammen immer die gerundete Gesamtzeit. */
function verteile(stuecke){const r={};let s=0,alt=0;for(const[von,bis]of stuecke)for(let a=von,i=0;a<bis&&i<400;i++){const t=new Date(a),e=Math.min(bis,new Date(t.getFullYear(),t.getMonth(),t.getDate()+1).getTime());s+=e-a;const n=Math.round(s/6e4),d=iso(t);if(n>alt)r[d]=(r[d]||0)+n-alt;alt=n;a=e}return r}

/* ==================== Laufende Zeit ==================== */
const ich=()=>{if(!/^[a-z0-9]{5}$/.test(S.hzG||'')){S.hzG=Math.random().toString(36).slice(2,7).padEnd(5,'0');keep()}return S.hzG};
const pomoL=a=>{const[pa,pw,pk,pr]=a.map(Number);return pa>1e12&&pa<1e14&&pw>=6e4&&pr>=1&&pr<=50?{pa,pw,pk:pk>0?pk:0,pr:Math.round(pr)}:null};
const lies=l=>{const t=String(l||'').split(' '),ab=+t[1];if(!/^[A-Za-z0-9_-]{1,80}$/.test(t[0])||!(ab>1e12&&ab<1e14))return null;
 const dev=/^[a-z0-9]{1,8}$/.test(t[2]||'')?t[2]:'x';return{id:t[0],ab,dev,k:ab.toString(36)+'-'+dev,l:String(l),p:pomoL(t.slice(3))}};
const lauf=()=>{const r=rec('o/lauf');return r?lies(r.l||`${r.id} ${r.ab}`):null};
const laeuft=()=>on('timer')&&P.loaded?lauf():null;
const schreib=(id,ab,dev,p)=>({id,ab,l:[id,ab,dev,...(p?[p.pa,p.pw,p.pk,p.pr]:[])].join(' ')});
/* Schon gebuchte Läufe aller Geräte */
const spaeter=(a,b)=>a.ab-b.ab||(a.k<b.k?-1:a.k>b.k?1:0);
const lzL=()=>memo('hz-lz',()=>Object.entries(rec('o/lz')||{}).map(([key,v])=>{const[a,dev,von]=key.split('-'),[id,ende,tage,art='']=String(v).split('|'),ab=parseInt(a,36),gut=+ende>=ab&&+ende<ab+31*864e5,tg={};for(const z of(tage||'').split(',')){const[d,n]=z.split(':');if(okD(d)&&+n>0)tg[d]=+n}
 return{key,k:a+'-'+dev,ab,von,id,ende:gut?+ende:ab,tg,m:sum(Object.values(tg)),fest:art==='x'||!gut,p:art.includes(' ')?pomoL(art.split(' ')):null}}).filter(z=>z.ab>1e12).sort(spaeter));
const eintrag=(l,ende,tg)=>[l.id,Math.round(ende),Object.entries(tg).map(([d,n])=>d+':'+n).join(','),l.fest?'x':l.p?[l.p.pa,l.p.pw,l.p.pk,l.p.pr].join(' '):''].join('|');
/* Gearbeitete Stücke bis zum Zeitpunkt t, beim Pomodoro ohne die Pausen */
const roh=(l,t)=>{if(!l.p)return t>l.ab?[[l.ab,t]]:[];const{pa,pw,pk,pr}=l.p,r=[];for(let i=0;i<pr;i++){const a=Math.max(l.ab,pa+i*(pw+pk)),b=Math.min(t,pa+i*(pw+pk)+pw);if(b>a)r.push([a,b])}return r};
/* Man tut eins nach dem anderen. Liefen ohne Abgleich auf zwei Geräten Zeiten nebeneinander, zählt das gemeinsame Stück nur einmal, und zwar für die später gestartete, auch wenn sie noch läuft. */
const spaetere=l=>{const r=[],a=lzL(),j=lauf();if(l.fest)return r;for(let i=a.length-1;i>=0&&spaeter(a[i],l)>0;i--)if(a[i].ende>a[i].ab)r.push(a[i]);if(j&&spaeter(j,l)>0)r.push({...j,von:j.dev,ende:1e14});return r};
const stuecke=(l,t)=>spaetere(l).reduce((r,z)=>r.flatMap(([a,b])=>z.ende<=a||z.ab>=b?[[a,b]]:[[a,z.ab],[z.ende,b]].filter(([p,q])=>q>p)),roh(l,t));
const arbeit=(l,t)=>sum(stuecke(l,t),([a,b])=>b-a);
/* Wo steht der Pomodoro? Immer aus der Uhrzeit gerechnet, nie gezählt, deshalb stimmt es auch nach dem Ruhezustand. */
const phase=(l,t)=>{const{pa,pw,pk,pr}=l.p,z=pw+pk,ende=pa+(pr-1)*z+pw;if(t>=ende)return{art:'ende',n:pr,von:pr,rest:0,ende};const i=Math.max(0,Math.floor((t-pa)/z)),q=t-pa-i*z;return q<pw?{art:'arbeit',n:i+1,von:pr,rest:pw-q,ende}:{art:'pause',n:i+1,von:pr,rest:z-q,ende}};
const lang=(l,t)=>arbeit(l,t)>opt('timer.vergessen')*36e5,zuLang=l=>lang(l,J())&&!(S.hzOk&&S.hzOk.k===l.k&&S.hzOk.bis>J());
const name=id=>kurz(it(id)?.t||'Gelöschter Schritt');
/* Lauf beenden und buchen. danach: was stattdessen läuft */
function schliesse(ops,l,bis,danach=null){
 const tg=verteile(stuecke(l,bis)),lz={...inOps(ops,'o/lz')},grenze=J()-30*864e5;for(const k in lz)if(!(parseInt(k,36)>grenze))delete lz[k];
 buche(ops,l.id,tg);lz[l.k+'-'+ich()]=eintrag(l,bis,tg);setz(ops,'o/lz',lz);setz(ops,'o/lauf',danach);return sum(Object.values(tg))}
const pomo=t=>({pa:t,pw:opt('pomodoro.arbeit')*6e4,pk:opt('pomodoro.pause')*6e4,pr:opt('pomodoro.runden')});
/* o.pomo: true mit, false ohne Pomodoro. Ohne Angabe entscheidet die Einstellung, ein laufender Pomodoro geht beim Wechsel weiter. */
function starte(id,o={}){
 const x=it(id),l=laeuft(),t=J();if(!x||!P.rw||!on('timer')||!/^[\w-]{1,80}$/.test(id)||!leer(x)||!offen(x)||l?.id===id&&o.pomo===undefined)return false;
 if(l&&zuLang(l)){frage(l,()=>starte(id,o));return false}
 const ops=[],p=!on('pomodoro')||o.pomo===false?null:l?.p&&phase(l,t).art!=='ende'&&!o.pomo?l.p:o.pomo||opt('pomodoro.immer')?pomo(t):null,neu=schreib(id,t,ich(),p),m=l?schliesse(ops,l,t,neu):0;
 if(!l)ops.push(['o/lauf',neu]);if(x.st==='offen')ops.push([id,{...x,st:'laeuft'}]);if(p)tonAn();if(S.hzPz){S.hzPz=null;keep()}
 return save(ops,`${p?'Pomodoro läuft':'Zeit läuft'} für „${kurz(x.t,40)}“${m?`. ${fMin(m)} für „${kurz(name(l.id),40)}“ gebucht`:''}`)}
function stoppe(){const l=laeuft();if(!l||!P.rw)return;if(zuLang(l)){frage(l);return}const ops=[],m=schliesse(ops,l,J());save(ops,m?`${fMin(m)} für „${name(l.id)}“ gebucht`:'Gestoppt. Unter einer halben Minute, nichts gebucht.')}
act('hz.zeit',b=>{const l=laeuft();l&&l.id===b.dataset.id?stoppe():starte(b.dataset.id)});
act('hz.stopp',()=>stoppe());
act('hz.fertig',b=>{const x=it(b.dataset.id);if(x&&offen(x))patch(x.id,{st:'fertig'},'Erledigt')});
act('hz.auf',b=>P.openEd(b.dataset.id));
/* Wer den laufenden Schritt erledigt, parkt oder löscht, stoppt ihn mit. Eine vergessene Zeit wird nicht ungefragt gebucht. */
P.hook('ops','timer',ops=>{const l=laeuft(),z=l&&ops.find(([k])=>k===l.id);if(!z||ops.some(([k])=>k==='o/lauf'))return;const n=z[1],v=it(l.id);
 if(n&&(!v||n.st===v.st||n.st!=='fertig'&&n.st!=='geparkt'))return;if(zuLang(l)){melde('Die Zeit dafür lief sehr lange. Prüfe sie unten in der Leiste');return}
 const m=schliesse(ops,l,J());if(m)melde(fMin(m)+' gebucht')});
/* Eigenen Lauf merken, um zu erkennen, wenn ihn ein anderes Gerät verdrängt */
P.hook('saved','timer',ops=>{if(!ops.some(([k])=>k==='o/lauf'))return;const l=lauf(),n=l&&l.dev===ich()?l.l:'';if((S.hzL||'')!==n){S.hzL=n;keep()}});

/* ---- Abgleich zweier Geräte ---- */
const gefragt=new Set(),still={quiet:true,undo:true};
/* Buchen ohne eigenen Schritt in „Rückgängig“: Die gemerkten Stände rücken mit, wie bei einem fremden Gerät */
const stumm=ops=>{const vorher=foto();save(ops,'',still);bild=vorher;bildRev=-1;nachziehen(true)};
/* Gebuchtes berichtigen */
const berichtige=(z,tg,weg=false)=>{const ops=[],lz={...rec('o/lz')},diff={};for(const d of new Set([...Object.keys(tg),...Object.keys(z.tg)]))diff[d]=(tg[d]||0)-(z.tg[d]||0);buche(ops,z.id,diff);if(weg)delete lz[z.key];else lz[z.key]=eintrag(z,z.ende,tg);setz(ops,'o/lz',lz);
 zeitFest();save(ops,'',{...still,raw:true})};
/* Nur das Gerät, das gebucht hat, berichtigt, sonst zögen beide ab. Meldet es sich zwei Tage nicht, springt das andere ein, nach vier Tagen jedes. */
const darf=(z,sonst)=>z.von===ich()||J()-z.ende>(sonst===ich()?2:4)*864e5;
/* Buchungen, die sich inzwischen mit einem später gestarteten Lauf überschneiden, oder nicht mehr */
const schief=()=>memo('hz-schief',()=>lzL().filter(z=>!z.fest).map(z=>({z,tg:verteile(stuecke(z,z.ende))})).filter(o=>sum(Object.values(o.tg))!==o.z.m));
function pruefeLaeufe(){
 if(!P.rw||!on('timer'))return;const ihr=lzL(),je=new Map();for(const z of ihr)je.set(z.k,[...(je.get(z.k)||[]),z]);
 /* Zweimal gestoppt: Es gilt der frühere Stopp. Das andere Gerät nimmt seine Minuten zurück. */
 for(const l of je.values()){if(l.length<2)continue;l.sort((a,b)=>+(b.m>0)-+(a.m>0)||a.ende-b.ende||(a.von<b.von?-1:1));
  for(const z of l.slice(1))if(darf(z,l[0].von)){berichtige(z,{},true);return}}
 /* Nebeneinander gelaufen */
 for(const{z,tg}of schief()){if(!darf(z,spaetere(z).find(y=>y.ab<z.ende)?.von))continue;const n=z.m-sum(Object.values(tg));
  berichtige(z,tg);if(n>0)P.toast(`Auf zwei Geräten lief Zeit nebeneinander. ${fMin(n)} für „${name(z.id)}“ zählen nicht doppelt.`);return}
 /* Mein Lauf ist weg, aber nirgends gebucht: Beide Geräte haben ohne Abgleich gestartet. */
 const mein=S.hzL&&lies(S.hzL),r=lauf();if(!mein||r?.k===mein.k)return;const weg=()=>{S.hzL='';keep()};
 if(je.has(mein.k)||J()-mein.ab>29*864e5||!it(mein.id))return weg();
 /* Er endet, wo der nächste begann, so wie es mit Netz gewesen wäre */
 const ops=[],bis=[...ihr,...(r?[r]:[])].filter(z=>spaeter(z,mein)>0).map(z=>z.ab).sort((a,b)=>a-b)[0];
 if(bis&&lang(mein,bis)){if(!gefragt.has(mein.k)&&!$('dialog[open]')){gefragt.add(mein.k);frage(mein,null,bis)}return}
 if(bis){const m=schliesse(ops,mein,bis,rec('o/lauf'));weg();stumm(ops);P.toast(r?`Auf einem anderen Gerät läuft inzwischen „${name(r.id)}“. ${fMin(m)} für „${name(mein.id)}“ sind gebucht.`:`${fMin(m)} für „${name(mein.id)}“ nachträglich gebucht.`);return}
 /* Es gibt keinen späteren: Meiner läuft weiter, der andere endet bei seinem Beginn. War der andere vergessen worden, fragt sein eigenes Gerät. */
 const auf=schreib(mein.id,mein.ab,mein.dev,mein.p);if(!r||lang(r,mein.ab)){stumm([['o/lauf',auf]]);return}
 const m=schliesse(ops,r,mein.ab,auf);stumm(ops);P.toast(`„${name(mein.id)}“ läuft weiter. ${fMin(m)} für „${name(r.id)}“ vom anderen Gerät sind gebucht.`)}
P.hook('draw','',()=>{nachziehen();pruefeLaeufe();tick()});

/* ---- Zu lange gelaufen: fragen, was davon zu buchen ist ---- bis: Beginn des Laufs auf einem anderen Gerät, der diesen hier abgelöst hat */
function frage(l,danach,bis=0){
 const x=it(l.id),ganz=Math.round(arbeit(l,bis||J())/6e4),est=x&&x.h?Math.round(x.h*60-P.s.minuten(x.id)):0,wahl=[];if(est>0&&est<ganz)wahl.push([est,'So viel wie geschätzt',est]);wahl.push([ganz,'Alles buchen','alles']);
 const b=sheet({title:'Wie viel davon buchen?',cls:'hz-frage',html:h`<p>${bis?h`Die Zeit für „${name(l.id)}“ lief auf diesem Gerät weiter, obwohl auf einem anderen schon eine neue begonnen hatte. Vom Start ${wannT(l.ab)} bis dahin sind es ${fMin(ganz)}.`:h`Die Zeit für „${name(l.id)}“ läuft seit ${wannT(l.ab)}, das sind ${fMin(ganz)}.`}</p>
 <div class="hz-wahl mt">${wahl.map(([m,t,w])=>h`<button type="button" class="b" data-act="hz.fbuch" data-w="${w}"><span>${t}</span><b>${fMin(m)}</b></button>`)}</div>
 <form data-sub="hz.feigen" class="hz-eigen"><label class="fe"><span>Eigene Dauer</span><input class="f" name="d" maxlength="12" placeholder="1:30" autocomplete="off" aria-describedby="hz-fh"></label><button class="b">Buchen</button><small class="mut" id="hz-fh">Zum Beispiel 90, 1:30 oder 1,5\u00a0h. Gezählt wird ab dem Start.</small><p class="bad" role="alert" data-fehler></p></form>
 <div class="row mt"><button type="button" class="b" data-act="hz.fbuch" data-w="0">Nichts buchen</button>${bis?'':h`<button type="button" class="b" data-act="hz.fweiter">Stimmt, läuft weiter</button>`}</div>`});
 b.el.hz={l,danach,ganz,bis}}
function fragBuch(d,m){const{l,danach,bis}=d.hz;d.close();if(bis?lzL().some(z=>z.k===l.k):lauf()?.k!==l.k){P.toast('Die Zeit wurde inzwischen auf einem anderen Gerät gestoppt.');return}
 const ops=[],auf=bis?rec('o/lauf'):null,n=m==='alles'?schliesse(ops,l,bis||J(),auf):schliesse(ops,{...l,p:null,fest:true},l.ab+m*6e4,auf);if(bis){S.hzL='';keep()}save(ops,n?`${fMin(n)} für „${name(l.id)}“ gebucht`:'Nichts gebucht');danach?.()}
act('hz.fbuch',b=>fragBuch(b.closest('dialog'),b.dataset.w==='alles'?'alles':+b.dataset.w));
sub('hz.feigen',f=>{const d=f.closest('dialog'),m=dauer(f.elements.d.value),e=$('[data-fehler]',f);if(!(m>0)){e.textContent='Bitte eine Dauer wie 90, 1:30 oder 1,5 h eingeben.';return}if(m>d.hz.ganz){e.textContent=`So lange lief die Zeit nicht. Höchstens ${fMin(d.hz.ganz)}.`;return}fragBuch(d,m)});
const passt=l=>{S.hzOk={k:l.k,bis:J()+opt('timer.vergessen')*36e5};keep();later()};
act('hz.fweiter',b=>{const d=b.closest('dialog');passt(d.hz.l);d.close()});
act('hz.fok',()=>{const l=laeuft();if(l)passt(l)});act('hz.fpruef',()=>{const l=laeuft();if(l)frage(l)});

/* ---- Uhr ---- Ein Takt je Sekunde zeigt nur an. Gerechnet wird immer mit der Uhrzeit. */
const uhrT=ms=>{const s=Math.max(0,Math.floor(ms/1000)),m=Math.floor(s/60),u=Math.floor(m/60);return u?`${u}:${p2(m%60)}:${p2(s%60)}`:`${m}:${p2(s%60)}`};
const TITEL=document.title;let stand='',titelAn=false;
const uhrWert=(art,l,t)=>art==='pz'?uhrT(Math.max(0,(S.hzPz?.bis||0)-t)):!l?'':art==='rest'&&l.p?uhrT(Math.ceil(phase(l,t).rest/1000)*1000):uhrT(arbeit(l,t));
const pzAn=()=>on('pomodoro')&&S.hzPz&&S.hzPz.bis>J()?S.hzPz:null;
function tick(){
 const l=laeuft(),t=J(),ph=l?.p&&phase(l,t);
 if(ph&&ph.art==='ende'&&P.rw&&(l.dev===ich()||t>ph.ende+9e4)){const ops=[],m=schliesse(ops,l,ph.ende),lang=opt('pomodoro.lang');if(l.dev===ich()&&lang&&t<ph.ende+lang*6e4){S.hzPz={bis:ph.ende+lang*6e4,id:l.id};keep()}tonL=[];tonP=null;stumm(ops);P.toast(`${ph.von===1?'Die Runde ist':`${ph.von} Runden sind`} um. ${m?fMin(m)+' für „'+name(l.id)+'“ gebucht.':''}`);return}
 for(const e of $$('[data-hz-uhr]')){const v=uhrWert(e.dataset.hzUhr,l,t);if(e.textContent!==v)e.textContent=v}
 for(const e of $$('[data-hz-jetzt]')){const y=Math.round((jetztM()/60- +e.dataset.hzJetzt)*pxh())+'px';if(e.style.top!==y)e.style.top=y}
 if(l){document.title=uhrWert(ph?'rest':'',l,t)+' '+TITEL;titelAn=true}else if(titelAn){document.title=TITEL;titelAn=false}
 const n=l?l.k+(ph?ph.art+ph.n:'')+(zuLang(l)?'?':''):pzAn()?'pz':'';if(n!==stand){const w=stand&&l&&ph&&stand.startsWith(l.k);stand=n;if(w)wechsel(ph);later()}
 if(l?.p)tonPlan(l,t)}
setInterval(tick,1000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')tick()});
const wechsel=ph=>P.toast(ph.art==='pause'?`Pause, ${pl(Math.max(1,Math.round(ph.rest/6e4)),'Minute','Minuten')}.`:`Runde ${ph.n} von ${ph.von} beginnt.`);

/* ---- Ton ---- Erzeugt, nicht geladen. Die Töne liegen vorab in der Audiouhr, damit sie auch im Hintergrund pünktlich kommen. */
let ac=null,tonL=[],tonP=null;
const tonStark=()=>on('pomodoro')?{leise:.05,laut:.22}[opt('pomodoro.ton')]||0:0;
function tonAn(){if(!tonStark())return;try{ac=ac||new AudioContext();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch(_){ac=null}}
const tonWeg=()=>{for(const o of tonL)try{o.stop();o.disconnect()}catch(_){}tonL=[];tonP=null};
function klang(wann,tief){for(const[i,f]of(tief?[660,440]:[523,784]).entries()){const o=ac.createOscillator(),g=ac.createGain(),a=wann+i*.28;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(tonStark(),a+.03);g.gain.exponentialRampToValueAtTime(.0005,a+.55);o.connect(g).connect(ac.destination);o.start(a);o.stop(a+.6);tonL.push(o)}}
/* Im Ruhezustand bleibt die Audiouhr stehen. Weicht sie danach ab, werden die Töne neu gelegt. */
function tonPlan(l,t){
 if(!ac||l.dev!==ich()||!tonStark()||ac.state!=='running')return;const b=ac.currentTime-t/1000;if(tonP&&tonP.l===l.l&&Math.abs(tonP.b-b)<2)return;
 tonWeg();tonP={l:l.l,b};const{pa,pw,pk,pr}=l.p;for(let i=0;i<pr;i++)for(const[z,tief]of[[pa+i*(pw+pk)+pw,true],...(i<pr-1&&pk?[[pa+(i+1)*(pw+pk),false]]:[])])if(z>t+300)klang(z/1000+b,tief)}
P.hook('saved','timer',ops=>{if(tonL.length&&ops.some(([k])=>k==='o/lauf')&&!lauf()?.p)tonWeg()});
act('hz.pzu',()=>{S.hzPz=null;keep();later()});
/* Pause überspringen: bisherige Arbeit buchen, die nächste Runde beginnt jetzt */
act('hz.pweiter',()=>{const l=laeuft(),t=J(),ph=l?.p&&phase(l,t);if(!ph||ph.art!=='pause')return;const ops=[],p={...l.p,pa:t-ph.n*(l.p.pw+l.p.pk)};schliesse(ops,l,t,schreib(l.id,t,ich(),p));tonAn();tonWeg();save(ops,'Pause übersprungen')});

/* ---- Schwebende Leiste ---- */
P.slot('schwebend','timer',()=>{
 const l=laeuft(),t=J(),z=pzAn();
 if(!l){if(!z)return'';const x=it(z.id);return h`<section class="hz-lauf" aria-label="Lange Pause"><div class="hz-lt"><b>Lange Pause</b><small>noch <span data-hz-uhr="pz">${uhrWert('pz',null,t)}</span></small></div>${x&&offen(x)?h`<button type="button" class="b klein" data-act="hz.zeit" data-id="${x.id}">Weiter</button>`:''}<button type="button" class="b klein" data-act="hz.pzu">Schließen</button></section>`}
 const x=it(l.id),lang=zuLang(l),ph=l.p&&phase(l,t),kn=(a,n,c='')=>h`<button type="button" class="b klein ${c}" data-act="${a}" data-id="${l.id}" data-k="${a}l">${n}</button>`;
 return h`<section class="hz-lauf${lang?' frage':''}${ph&&ph.art==='pause'?' pause':''}"${x?h` style="${P.col(x)}"`:''} aria-label="Laufende Zeit">
 ${lang?h`<div class="hz-lt"><b>${name(l.id)}</b><small>läuft seit ${wannT(l.ab)}. Stimmt das?</small></div><span class="hz-lk">${kn('hz.fpruef','Prüfen','pri')}${kn('hz.fok','Stimmt')}</span>`
 :h`<button type="button" class="hz-lt" data-act="${x&&on('fokus')?'hz.fokus':'hz.auf'}" data-id="${l.id}" data-k="hzlt" aria-label="${x&&on('fokus')?'Fokus öffnen: ':''}${name(l.id)}"${x?'':h` disabled`}><b>${name(l.id)}</b><small>${!ph?'Zeit läuft':ph.art==='pause'?`Pause nach Runde ${ph.n} von ${ph.von}`:`Runde ${ph.n} von ${ph.von}`}</small></button><span class="hz-uhr" role="timer" data-hz-uhr="${ph?'rest':'lauf'}">${uhrWert(ph?'rest':'lauf',l,t)}</span><span class="hz-lk">${ph&&ph.art==='pause'?kn('hz.pweiter','Weiter'):''}${kn('hz.stopp','Stopp')}${x&&offen(x)?kn('hz.fertig','Erledigt','pri'):''}</span>`}</section>`});

/* ==================== Nachtragen und korrigieren ==================== */
const zeitTest=x=>on('timer')&&!!x&&leer(x);
async function nachtrag(id,d){
 if(!id){const r=await P.pick({title:'Woran hast du gearbeitet?',filter:x=>leer(x)&&!!x.p});if(!r?.length)return;id=r[0]}
 const x=it(id);if(!zeitTest(x))return;
 const w=await P.form({title:'Zeit nachtragen',text:x.t,ok:'Buchen',values:{d:d||today()},fields:[{id:'m',name:'Dauer',type:'text',max:12,ph:'1:30',pflicht:true,help:'Zum Beispiel 90, 1:30 oder 1,5\u00a0h.'},{id:'d',name:'Tag',type:'date',pflicht:true}],
  check:w=>{const m=dauer(w.m);return!(m>0)?'Bitte eine Dauer wie 90, 1:30 oder 1,5 h eingeben.':w.d>today()?'Der Tag liegt in der Zukunft.':minuten(id,w.d,w.d)+m>1440?'An einem Tag gehen höchstens 24 Stunden.':''}});
 if(w){const m=dauer(w.m);save(buche([],id,{[w.d]:m}),`${fMin(m)} für ${tagName(w.d)} gebucht`)}}
act('hz.nach',b=>nachtrag(b.dataset.id||'',b.dataset.d));
/* Ein Tageswert: ändern, auf einen anderen Tag oder Schritt legen, löschen */
let kB=null;
/* Was du von Hand berichtigst, fasst der Abgleich zweier Geräte nicht mehr an */
const festhalten=(ops,id,d)=>{const l=lzL().filter(z=>z.id===id&&z.tg[d]&&!z.fest);if(l.length)setz(ops,'o/lz',{...inOps(ops,'o/lz'),...Object.fromEntries(l.map(z=>[z.key,eintrag({...z,fest:true},z.ende,z.tg)]))});return ops};
const korHtml=z=>{const x=it(z.neu);return h`<form data-sub="hz.kor" class="gitter"><p class="wide">${x?x.t:'Gelöschter Schritt'}</p>
 <label class="fe"><span>Dauer</span><input class="f" name="m" maxlength="12" value="${z.mt}" data-inp="hz.kfeld" autocomplete="off"><small>Zum Beispiel 90, 1:30 oder 1,5\u00a0h.</small></label><label class="fe"><span>Tag</span><input class="f" type="date" name="d" value="${z.nd}" max="${today()}" data-inp="hz.kfeld"></label>
 <p class="wide bad" role="alert" data-fehler></p><div class="wide row"><button class="b pri">Speichern</button><button type="button" class="b" data-act="hz.kwer">Anderer Schritt</button><button type="button" class="b bad" data-act="hz.kweg">Löschen</button></div></form>`};
act('hz.korr',b=>{const id=b.dataset.id,d=b.dataset.d,m=minutenAm(id,d);if(!m)return;const z={id,d,m,neu:id,mt:stdMin(m),nd:d};kB=blatt({title:'Zeit korrigieren',html:korHtml(z),onClose:b=>{if(kB===b)kB=null}});kB.z=z});
const minutenAm=(id,d)=>clamp(Math.round(+rec(`t/${id}/${d.slice(0,7)}`)?.[d.slice(8)]||0),0,1440);
inp('hz.kfeld',e=>{if(kB)kB.z[e.name==='m'?'mt':'nd']=e.value});
act('hz.kwer',async()=>{const b=kB,z=b?.z;if(!z)return;const r=await P.pick({title:'Zu welchem Schritt gehört die Zeit?',filter:x=>leer(x)&&!!x.p,sel:[z.neu]});if(r?.length&&kB===b){z.neu=r[0];b.set(korHtml(z))}});
sub('hz.kor',f=>{const z=kB?.z;if(!z)return;const m=dauer(z.mt),e=$('[data-fehler]',f),um=z.neu!==z.id||z.nd!==z.d;e.textContent=!(m>=0)?'Bitte eine Dauer wie 90, 1:30 oder 1,5 h eingeben.':!okD(z.nd)||z.nd>today()?'Bitte einen Tag bis heute wählen.':(um?minutenAm(z.neu,z.nd):0)+m>1440?'An einem Tag gehen höchstens 24 Stunden.':'';if(e.textContent)return;
 const ops=buche([],z.id,{[z.d]:-minutenAm(z.id,z.d)});buche(ops,z.neu,{[z.nd]:m});festhalten(ops,z.id,z.d);kB.close();save(ops,'Zeit korrigiert')});
act('hz.kweg',()=>{const z=kB?.z;if(!z)return;kB.close();save(festhalten(buche([],z.id,{[z.d]:-minutenAm(z.id,z.d)}),z.id,z.d),`${fMin(z.m)} gelöscht`)});

/* ==================== Wiederholen ==================== */
const abstand=x=>clamp(Math.round(+x.rn||1),1,99);
const rcText=x=>{if(!Object.hasOwn(RC,x.rc||''))return'';const n=abstand(x);return(x.rc==='werktag'?'Montag bis Freitag':n===1?{tag:'täglich',woche:'wöchentlich',monat:'monatlich',jahr:'jährlich'}[x.rc]:`alle ${n} ${{tag:'Tage',woche:'Wochen',monat:'Monate',jahr:'Jahre'}[x.rc]}`)+(x.ra&&x.rc!=='werktag'?' ab Erledigung':'')};
const dimV=v=>P.dim(+v.slice(0,4),+v.slice(5,7));
const plusM=(v,n,tag)=>{const m=+v.slice(0,4)*12+ +v.slice(5,7)-1+n,k=`${Math.floor(m/12)}-${p2(m%12+1)}-`;return k+p2(Math.min(tag,dimV(k+'01')))};
/* Nächster Termin, gezählt ab b, immer nach dem Tag t. rt merkt den gewünschten Monatstag: 31.1., 28.2., 31.3. */
function folge(x,b,t){
 const n=abstand(x);if(x.rc==='werktag'){let d=addD(b>t?b:t,1);while(wtag(d)>4)d=addD(d,1);return{e:d,rt:0}}
 if(x.rc==='tag'||x.rc==='woche'){const s=n*(x.rc==='woche'?7:1);return{e:addD(b,Math.max(1,Math.floor(diffD(b,t)/s)+1)*s),rt:0}}
 if(x.rc!=='monat'&&x.rc!=='jahr')return null;
 const s=n*(x.rc==='jahr'?12:1),tb=+b.slice(8),tag=tb===dimV(b)&&+x.rt>tb?+x.rt:tb;let k=Math.max(1,Math.floor(((+t.slice(0,4)-+b.slice(0,4))*12+ +t.slice(5,7)-+b.slice(5,7))/s)),d=plusM(b,k*s,tag);
 while(d<=t)d=plusM(b,++k*s,tag);return{e:d,rt:tag>+d.slice(8)?tag:0}}
/* Der Eintrag für den nächsten Termin. Seine Kennung hängt nur an Reihe und Datum, damit zwei Geräte denselben anlegen und nicht zwei. */
function naechster(x,t){
 const f=folge(x,x.ra?t:x.e||x.pd||t,t);if(!f||x.rb&&f.e>x.rb)return null;const anker=x.e||x.pd||'',um=anker?diffD(anker,f.e):0;
 const c={...x,st:'offen',d:'',e0:'',vs:'',ww:'',wd:'',u:0,q:'eigen',rv:x.id,rt:f.rt||'',e:x.e||!x.pd?f.e:'',s:x.s&&anker?addD(x.s,um):'',pd:'',cl:clNeu(x.cl)};
 if(x.pd&&(!x.e||x.pt)){const p=addD(x.pd,um);if(p>t)c.pd=p}if(!c.pd)c.ph=c.pt='';
 c.id=x.id.replace(/-r\d{8}$/,'').slice(0,70)+'-r'+f.e.replace(/-/g,'');return c}
/* Checkliste, ein Punkt je Zeile: „[x] Text“ oder „[ ] Text“. Das Feld gehört zum Modul Bedienung. */
const clLies=v=>String(v||'').split('\n').slice(0,200).map(z=>{const m=/^ *(?:[-*+] )?\[([ xX])\] ?(.*)$/.exec(z);return m?{an:m[1]!==' ',t:m[2].trim()}:{an:false,t:z.trim()}}).filter(z=>z.t);
const clText=l=>l.map(z=>(z.an?'[x] ':'[ ] ')+z.t).join('\n');
const clNeu=v=>v?clText(clLies(v).map(z=>({...z,an:false}))):'';
const folgeVon=()=>memo('hz-rv',()=>{const m=new Map();for(const x of P.items())if(x.rv)m.set(x.rv,x);return m});
/* Ist etwas darüber schon fertig, wird es gerade fertig oder gelöscht? Dann endet die Reihe. */
const obenZu=(x,ops)=>{let p=x.p;for(let i=0;p&&i<9;i++){const o=ops.find(z=>z[0]===p),y=o?o[1]:it(p);if(!y||y.st==='fertig')return true;p=y.p}return false};
P.hook('ops','wiederholen',ops=>{
 const dazu=[];for(const[k,n]of[...ops]){if(k.includes('/')||!n)continue;const v=it(k);if(!v)continue;
  if(n.st==='fertig'&&v.st!=='fertig'){
   if(!Object.hasOwn(RC,n.rc||'')||!n.p||kids(k).length||folgeVon().has(k)||obenZu(n,ops))continue;const c=naechster({...n,id:k},n.d||today());
   if(!c){melde('Das war der letzte Termin der Reihe');continue}if(it(c.id)||ops.some(z=>z[0]===c.id))continue;const{id,...d}=c;dazu.push(P.neu({...d,id}));melde('Nächster Termin: '+fDj(c.e||c.pd))}
  else if(v.st==='fertig'&&n.st!=='fertig'){const s=folgeVon().get(k);if(s&&s.st==='offen'&&!s.vs&&!kids(s.id).length&&s.t===v.t&&s.n===v.n&&s.h===v.h&&s.id.endsWith('-r'+(s.e||s.pd||'').replace(/-/g,''))&&!P.s.minuten(s.id)&&!ops.some(z=>z[0]===s.id)){dazu.push([s.id,null]);melde('Der nächste Termin ist wieder entfernt')}}}
 return dazu});
P.hook('pruefen','wiederholen',x=>x.rc&&x.rb&&(x.e||x.pd)&&x.rb<(x.e||x.pd)?'„Wiederholen bis“ liegt vor dem Termin. Bitte ein Datum ändern.':'');
P.badge('wiederholen',(x,wo)=>x.rc&&x.st!=='fertig'&&wo!=='knapp'&&leer(x)?h`<span class="mk" data-tip="Beim Erledigen entsteht der nächste Termin.">${rcText(x)}</span>`:'');

/* ==================== Aufschieber ==================== */
/* Welcher alte Tag wurde nach hinten verschoben? Einen überfälligen Schritt für heute einzuplanen zählt nicht. */
const verlegt=(v,n,T,jede)=>{const a=v.pd||'',b=n.pd||'';if(a!==b){if(a?b>a&&(jede||a<=T):v.e&&b>v.e&&b>T&&(jede||v.e<=T))return a||v.e}return v.e&&n.e>v.e&&(jede||v.e<=T)?v.e:''};
let gezaehlt=[];
P.hook('ops','verschoben',ops=>{const T=today(),jede=opt('verschoben.zaehlt')==='jede';gezaehlt=[];
 for(const[k,n]of ops){if(k.includes('/')||!n)continue;const v=it(k);if(!v||v.st==='fertig'||n.st==='fertig'||!n.p||kids(k).length||(+n.vs||0)!==(+v.vs||0))continue;
  if(n.st==='geparkt'){if(v.st!=='geparkt')n.vs='';continue}const alt=verlegt(v,n,T,jede);if(!alt||P.s.minuten(k,alt,T)>0||laeuft()?.id===k)continue;n.vs=(+v.vs||0)+1;gezaehlt.push(k)}});
P.hook('saved','verschoben',()=>{const l=gezaehlt;gezaehlt=[];if(l.length!==1||!satzT||S.v==='tabelle')return;const x=it(l[0]);if(x&&+x.vs%opt('verschoben.ab')===0)setTimeout(()=>{if(!$('dialog[open]')&&it(x.id))aufschub(x.id)},0)});
const oft=x=>on('verschoben')&&(+x.vs||0)>=opt('verschoben.ab')&&offen(x)&&schritt(x);
P.badge('verschoben',(x,wo)=>oft(x)&&wo!=='knapp'?h`<button type="button" class="mk warnt hz-vs" data-act="hz.vs" data-id="${x.id}" data-k="vs${wo}${x.id}">${x.vs}-mal verschoben</button>`:'');
P.column({fn:'verschoben',id:'hz-vs',name:'Verschoben',html:x=>x.vs?`${x.vs}-mal`:'',sort:x=>+x.vs||0});
function aufschub(id){const x=it(id);if(!x)return;const z=(a,t,s)=>h`<button type="button" class="mz hz-mz" data-act="${a}" data-id="${id}"><b>${t}</b><small>${s}</small></button>`;
 sheet({title:x.vs?`${x.vs}-mal verschoben`:'Verschoben',cls:'menue',html:h`<p>${x.t}</p><p class="mut mt mb">Was würde helfen?</p>${on('heute')?z('hz.vjetzt','Heute angehen','Kommt ganz nach oben in deinen Tag'):''}${z('hz.teilen','In kleinere Schritte teilen','Wenn er zu groß oder unklar ist')}${z('hz.vtermin','Neuen Termin setzen','Wenn er wirklich erst später dran ist')}${z('hz.vpark','Parken','Wenn er gerade nicht zählt. Du findest ihn unter „Geparktes zeigen“')}${z('hz.vnull','Zählung zurücksetzen','Wenn alles so bleiben soll')}`})}
act('hz.vs',b=>aufschub(b.dataset.id));
act('hz.vjetzt',b=>{b.closest('dialog').close();const x=it(b.dataset.id),D=today();if(!x)return;const ops=[[x.id,{...x,pd:D}]];if(on('top3'))setz(ops,'h/'+D,obenAuf(D,x.id));save(ops,'Für heute eingeplant')});
act('hz.vtermin',async b=>{const id=b.dataset.id;b.closest('dialog').close();const x=it(id);if(!x)return;const w=await P.form({title:'Neuer Termin',text:x.t,values:{e:addD(today(),7)},fields:[{id:'e',name:'Bis',type:'date',pflicht:true}],check:w=>w.e<today()?'Der Tag liegt in der Vergangenheit.':''});if(w&&it(id))patch(id,{e:w.e,pd:'',ph:'',pt:'',vs:''},'Neuer Termin gesetzt')});
act('hz.vpark',b=>{b.closest('dialog').close();patch(b.dataset.id,{st:'geparkt',vs:''},'Geparkt')});
act('hz.vnull',b=>{b.closest('dialog').close();patch(b.dataset.id,{vs:''},'Zählung zurückgesetzt')});
/* Teilen: Schritte direkt unter einem Ziel werden zur Etappe mit Unterpunkten. Eine Ebene tiefer entstehen Geschwister. */
act('hz.teilen',b=>{b.closest('dialog')?.close();teilen(b.dataset.id)});
async function teilen(id){
 const x=it(id);if(!schritt(x))return;const tief=P.dep(x)>1,w=await P.form({title:'In kleinere Schritte teilen',ok:'Teilen',wide:true,text:x.t,
  fields:[{id:'l',name:'Ein Teilschritt je Zeile',type:'area',max:2000,pflicht:true,help:tief?'Die Teile stehen danach an der Stelle des bisherigen Schritts.':'Der bisherige Schritt fasst die Teile danach zusammen.'},...(x.h?[{id:'hv',name:`${std(x.h)} gleichmäßig aufteilen`,type:'bool'}]:[])],values:{hv:1},
  check:w=>{const l=zeilen(w.l);return l.length<2?'Bitte mindestens zwei Zeilen.':l.length>20?'Höchstens 20 Teile auf einmal.':''}});
 const y=it(id);if(!w||!y)return;const l=zeilen(w.l),je=w.hv&&y.h?Math.max(.25,Math.round(y.h/l.length*4)/4):0,ops=[],{rc,rn,rb,ra,rv,rt,ph,pt,pd,vs,d,e0,id:_,...o}=y;
 if(tief)l.forEach((t,i)=>{const n={...o,t:(kurz(y.t,120)+': '+t).slice(0,200),h:je,vs:''};i?ops.push(P.neu({...n,st:'offen',c:0,ord:y.ord+i*.01,n:'',q:'eigen'})):ops.push([id,{...y,...n,h:w.hv?je:y.h}])});
 else{ops.push([id,{...y,h:w.hv?0:y.h,pd:'',ph:'',pt:'',vs:'',st:y.st==='laeuft'?'offen':y.st}]);l.forEach((t,i)=>ops.push(P.neu({p:id,t:t.slice(0,200),e:y.e,s:y.s,h:je,pd:i?'':pd||''},i)))}
 S.open[id]=1;if(y.p)S.open[y.p]=1;keep();save(ops,`In ${l.length} Schritte geteilt`)}
const zeilen=t=>String(t||'').split('\n').map(z=>z.trim()).filter(Boolean);
/* „Plan prüfen“ bringt dieselbe Aktion für jeden Schritt mit */
P.aktion({fn:'verschoben',id:'hz-teilen',name:'In kleinere Schritte teilen',test:x=>oft(x)&&!on('plancheck'),run:x=>teilen(x.id)});
P.hint({fn:'verschoben',id:'hz-vs',run:()=>P.open().filter(oft).sort((a,b)=>b.vs-a.vs).slice(0,8).map(x=>({id:'hz-vs-'+x.id+'-'+x.vs,art:'Aufschieber',titel:x.t,text:`${x.vs}-mal verschoben. Teilen, parken oder heute angehen?`,gewinn:clamp(20+10*x.vs,0,80),label:'',go:()=>aufschub(x.id)}))});

/* ==================== Der Tag ==================== */
const tagR=D=>rec('h/'+D)||{};
/* Offene Schritte nach Plantag und Termin, erledigte nach dem Tag der Erledigung */
const nachTag=()=>memo('hz-nt',()=>{const o={pd:new Map(),e:new Map(),d:new Map(),w:[]},dazu=(m,k,x)=>{const l=m.get(k);l?l.push(x):m.set(k,[x])};
 for(const x of P.steps()){if(x.st==='fertig'){if(x.d)dazu(o.d,x.d,x);continue}if(wartet(x)){o.w.push(x);continue}if(x.pd)dazu(o.pd,x.pd,x);if(x.e)dazu(o.e,x.e,x)}o.w.sort((a,b)=>(a.wd||'9999').localeCompare(b.wd||'9999')||a.ord-b.ord);return o});
const nachE=(a,b)=>(a.e||'9999').localeCompare(b.e||'9999')||a.ord-b.ord;
function reihe(l,D){const w=new Map(l.map(x=>[x.id,P.s.wert(x)])),pt=on('zeitbloecke'),fr=on('frosch')?tagR(D).fr:'',z=x=>pt&&x.pd===D&&x.pt||'99',f=x=>+(!!x.e&&x.e<=D);return l.sort((a,b)=>+(b.id===fr)-+(a.id===fr)||z(a).localeCompare(z(b))||f(b)-f(a)||w.get(b.id)-w.get(a.id)||a.ord-b.ord)}
/* plan eingeplant, faellig an diesem Tag fällig, rest an früheren Tagen eingeplant und offen, spaet überfällig ohne Plantag */
const satz=D=>memo('hz-s'+D,()=>{const T=today(),i=nachTag(),rest=[],spaet=[];
 if(D===T){for(const[k,l]of i.pd)if(k<T)rest.push(...l.filter(x=>x.e!==T));for(const[k,l]of i.e)if(k<T)spaet.push(...l.filter(x=>!x.pd))}
 return{plan:reihe([...(i.pd.get(D)||[])],D),faellig:reihe((i.e.get(D)||[]).filter(x=>x.pd!==D&&!(x.pd>=T)),D),rest:rest.sort((a,b)=>a.pd.localeCompare(b.pd)||nachE(a,b)),spaet:spaet.sort(nachE),fertig:[...(i.d.get(D)||[])]}});
const imTag=(x,D)=>x.pd===D||x.e===D&&!(x.pd>=today());
/* Stunden, die ein offener Schritt an diesem Tag braucht */
const bedarf=(x,D)=>x.pd===D&&x.ph?Math.max(0,x.ph-P.s.minuten(x.id,D,D)/60):restH(x);
const lastAm=D=>memo('hz-l'+D,()=>{const s=satz(D),l=[...s.plan,...s.faellig],r={offen:0,getan:P.s.minuten(null,D,D)/60,da:P.s.stundenAm(D),ohne:[],ueber:0,n:l.length};
 for(const x of l){const b=bedarf(x,D);r.offen+=b;if(!b)x.h||x.pd===D&&x.ph?r.ueber++:r.ohne.push(x)}
 for(const x of s.fertig)if(!P.s.minuten(x.id,D,D))r.getan+=restH(x);r.summe=r.offen+r.getan;return r});
/* Die Wichtigsten: nur solange sie zu diesem Tag gehören */
const topIds=D=>String(tagR(D).top||'').split(' ').filter(Boolean);
const topL=D=>on('top3')?topIds(D).map(it).filter(x=>x&&schritt(x)&&(x.st==='fertig'?x.d===D:offen(x)&&!wartet(x)&&imTag(x,D))).slice(0,opt('top3.zahl')):[];
/* Der eine Schritt, der heute vor allem anderen kommt */
const zuerst=()=>{const D=today(),x=on('frosch')?it(String(tagR(D).fr||'')):null;return x&&schritt(x)&&offen(x)&&!wartet(x)&&imTag(x,D)?x:null};
const obenAuf=(D,id)=>({...tagR(D),top:[id,...topL(D).map(x=>x.id).filter(i=>i!==id)].slice(0,opt('top3.zahl')).join(' ')});
const vorschlaege=(D,n)=>{const da=new Set([...satz(D).plan,...satz(D).faellig].map(x=>x.id)),T=today(),en=on('energie')&&+tagR(D).en||0,r=[];for(const x of rang()){if(r.length>=n)break;if(!da.has(x.id)&&!(x.pd>=T)&&!(en&&x.en&&+x.en>en))r.push(x)}return r};

/* ---- Einplanen ---- */
const planOp=(x,D,o={})=>[x.id,{...x,pd:D,ph:D&&D===x.pd?x.ph:'',pt:o.pt??(D?x.pt:''),...(o.e?{e:D,s:x.s&&x.s>D?D:x.s}:{})}];
function plane(ids,D,o={}){const l=ids.map(it).filter(x=>schritt(x)&&offen(x)&&((x.pd||'')!==D||o.e&&x.e!==D||o.pt!=null&&(x.pt||'')!==o.pt));if(!l.length)return false;
 const t=D?(D===today()?'Für heute eingeplant':`Eingeplant für ${tagName(D)}`):'Zurück in den Vorrat gelegt';return save(l.map(x=>planOp(x,D,o)),l.length>1?`${l.length} Schritte ${D?'eingeplant für '+tagName(D):'zurück in den Vorrat gelegt'}`:t)}
act('hz.ein',b=>plane([b.dataset.id],b.dataset.w||today()));act('hz.vorrat',b=>plane([b.dataset.id],''));
act('hz.alleein',b=>plane(b.dataset.id.split(' '),b.dataset.w||today()));act('hz.allevorrat',b=>plane(b.dataset.id.split(' '),''));

/* Tag wählen: die nächsten zwei Wochen mit freien Stunden, dazu jedes Datum */
let twB=null;
const freiAm=D=>Math.max(0,lastAm(D).da-lastAm(D).summe);
const twHtml=()=>{const{ids,mit}=twB.z,x=ids.length===1?it(ids[0]):null,T=today(),l=Array.from({length:14},(_,i)=>addD(T,i));
 return h`${x?h`<p class="mb">${x.t}</p>`:''}<div class="hz-tw">${l.map(D=>{const f=freiAm(D),an=x&&x.pd===D;return h`<button type="button" class="b" data-act="hz.tw" data-w="${D}" aria-pressed="${!!an}"><b>${diffD(T,D)<2?tagName(D)[0].toUpperCase()+tagName(D).slice(1):fDw(D)}</b><small>${stdGrund(D)&&!P.s.stundenAm(D)?stdGrund(D):f>=.05?std(f)+' frei':'voll'}</small></button>`})}</div>
 <form data-sub="hz.twd" class="hz-eigen"><label class="fe"><span>Anderer Tag</span><input class="f" type="date" name="d" min="${T}" required></label><button class="b">Einplanen</button></form>
 ${ids.some(i=>it(i)?.e)?h`<label class="chk"><input type="checkbox" data-chg="hz.twe"${mit?h` checked`:''}><span>Termin auf denselben Tag legen${x?.e?h` <span class="mut">(bisher ${fD(x.e)})</span>`:''}</span></label>`:''}
 ${x?.pd?h`<div class="row"><button type="button" class="b klein" data-act="hz.tw" data-w="">Zurück in den Vorrat</button></div>`:''}`};
function tagWahl(ids,titel='Auf welchen Tag?'){twB=blatt({title:titel,html:'',onClose:b=>{if(twB===b)twB=null}});twB.z={ids,mit:false};twB.set(twHtml)}
const twNimm=D=>{const{ids,mit}=twB.z;twB.close();plane(ids,D,{e:mit&&!!D})};
act('hz.tw',b=>twNimm(b.dataset.w));sub('hz.twd',f=>{const D=okD(f.elements.d.value);if(D)twNimm(D)});chg('hz.twe',e=>{twB.z.mit=e.checked});
act('hz.wann',b=>tagWahl(b.dataset.id.split(' ')));

/* ---- Schritt hinzufügen ---- */
let dzB=null;
const dzPasst=(x,q)=>!q||!!P.s.treffer(x,q)||anc(x).some(a=>a.t.toLowerCase().includes(q));
const dzListe=z=>{const q=z.q.trim().toLowerCase(),da=new Set([...satz(z.D).plan,...satz(z.D).faellig].map(x=>x.id)),r=rang(),im=new Set(r.map(x=>x.id)),alle=q?[...r,...P.open().filter(x=>!im.has(x.id))]:r,l=[];
 for(const x of alle){if(l.length>40)break;if(!da.has(x.id)&&dzPasst(x,q))l.push(x)}
 return h`${l.slice(0,40).map(x=>h`<label class="pz" style="${P.col(x)}"><input type="checkbox" value="${x.id}" data-chg="hz.dzw"${z.w.has(x.id)?h` checked`:''}><span class="pt"></span><span>${x.t}<small>${[root(x).t,x.h?std(restH(x)||x.h):'ohne Schätzung',frist(x),x.pd>=today()&&'schon eingeplant für '+tagName(x.pd),wartet(x)&&'wartet'].filter(Boolean).join(', ')}</small></span></label>`)}${l.length>40?h`<p class="mut mt">Es gibt noch mehr. Suche nach Titel, Ziel oder Notiz.</p>`:!l.length?h`<p class="mut mt">${q?'Nichts gefunden.':'Kein offener Schritt mehr übrig.'}</p>`:''}`};
const dzFuss=z=>{const l=[...z.w].map(it).filter(Boolean),H=sum(l,restH),f=freiAm(z.D);return h`<p class="mut" role="status">${l.length?`${pl(l.length,'Schritt','Schritte')}, ${std(H)}. `:''}${f>=.05?`Frei: ${std(f)}.`:'Der Tag ist schon voll.'}</p><div class="row"><button type="button" class="b pri" data-act="hz.dzok"${l.length?'':h` disabled`}>${l.length>1?l.length+' Schritte einplanen':'Einplanen'}</button><button type="button" class="b" data-act="hz.neu">Neuen Schritt anlegen</button></div>`};
act('hz.dazu',b=>{const z={D:okD(b.dataset.w)||today(),q:'',w:new Set()};dzB=blatt({title:z.D===today()?'Was kommt heute dazu?':`Was kommt am ${fDw(z.D)} dazu?`,cls:'hz-dz',onClose:b=>{if(dzB===b)dzB=null},html:h`<input class="f" type="search" placeholder="Suchen" aria-label="Schritt suchen" data-inp="hz.dzq"><div class="pl">${dzListe(z)}</div><div class="hz-df">${dzFuss(z)}</div>`});dzB.z=z});
inp('hz.dzq',e=>{dzB.z.q=e.value;P.set($('.pl',dzB.el),dzListe(dzB.z))});
chg('hz.dzw',e=>{const w=dzB.z.w;e.checked?w.add(e.value):w.delete(e.value);P.set($('.hz-df',dzB.el),dzFuss(dzB.z))});
act('hz.dzok',()=>{const{w,D}=dzB.z;dzB.close();plane([...w],D)});
act('hz.neu',async()=>{const q=dzB?.z.q.trim()||'',D=dzB?.z.D||today();
 const eltern=kids('').filter(g=>!parked(g)&&g.st!=='fertig').flatMap(g=>[[g.id,g.t],...kids(g.id).filter(k=>kids(k.id).length&&!parked(k)).map(k=>[k.id,g.t+': '+k.t])]);dzB?.close();
 if(!eltern.length){P.toast('Lege zuerst mit „Neuer Eintrag“ ein Ziel an.');return}
 const w=await P.form({title:'Neuer Schritt',ok:'Anlegen und einplanen',values:{t:q,p:it(S.hzP||'')?S.hzP:''},fields:[{id:'t',name:'Was',type:'text',max:200,pflicht:true,wide:true},{id:'p',name:'Gehört zu',type:'wahl',options:()=>Object.fromEntries(eltern),leer:'Bitte wählen',wide:true},{id:'h',name:'Stunden (geschätzt)',type:'num',min:0,max:999,step:.25},{id:'e',name:'Bis',type:'date'}],check:w=>!w.t.trim()?'Bitte „Was“ ausfüllen.':!w.p?'Bitte ein Ziel oder eine Etappe wählen.':''});
 if(w&&it(w.p)){S.hzP=w.p;keep();save([P.neu({t:w.t.trim(),p:w.p,h:w.h,e:w.e,pd:D})],D===today()?'Angelegt und für heute eingeplant':`Angelegt und eingeplant für ${tagName(D)}`)}});

/* ---- Schätzen ---- */
let szB=null;
const szL=D=>[...satz(D).plan,...satz(D).faellig].filter(x=>!x.h);
act('hz.schaetz',b=>schaetze(szL(okD(b.dataset.w)||today())));act('hz.mschaetz',b=>{b.closest('dialog').close();const x=it(b.dataset.id);if(x)schaetze([x])});
function schaetze(l){if(!l.length)return;
 szB=blatt({title:'Wie lange dauert es?',onClose:b=>{if(szB===b)szB=null},html:h`<form data-sub="hz.sz"><p class="mut mb">Grob genügt. Mit Schätzung weiß der Planer, ob der Tag reicht.</p>${l.map(x=>h`<label class="hz-sz"><span>${x.t}<small>${root(x).t}</small></span><input class="f" type="number" name="s-${x.id}" min="0" max="999" step="0.25" inputmode="decimal" value="${x.h||''}" aria-label="Stunden für ${x.t}"><i>h</i></label>`)}
 ${l.length===1&&l[0].pd?h`<label class="hz-sz"><span>Davon ${tagName(l[0].pd)}<small>Nur nötig, wenn du den Schritt auf mehrere Tage verteilst</small></span><input class="f" type="number" name="hz-ph" min="0" max="24" step="0.25" inputmode="decimal" value="${l[0].ph||''}"><i>h</i></label>`:''}<div class="row mt"><button class="b pri">Speichern</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button></div></form>`});szB.l=l.map(x=>x.id)}
sub('hz.sz',f=>{const ops=[];for(const id of szB.l){const x=it(id),v=clamp(num(f.elements['s-'+id]?.value),0,999),ph=f.elements['hz-ph']?clamp(num(f.elements['hz-ph'].value),0,24):x?.ph||0;if(x&&(v!==x.h||ph!==(x.ph||0)))ops.push([id,{...x,h:v,ph}])}szB.close();if(ops.length)save(ops,ops.length>1?`${ops.length} Schätzungen gespeichert`:'Schätzung gespeichert')});

/* ---- Überfälliges ordnen ---- */
const OW={'':'Lassen',heute:'Für heute einplanen',w:'Termin in einer Woche',m:'Termin in einem Monat',tag:'Eigener Termin',park:'Parken',fertig:'Schon erledigt'};
let oB=null;
const oHtml=()=>{const z=oB.z,l=satz(today()).spaet,n=l.filter(x=>z.w[x.id]).length,sel=(v,attr)=>h`<select class="f" ${attr}>${Object.entries(OW).map(([k,t])=>h`<option value="${k}"${v===k?h` selected`:''}>${t}</option>`)}</select>`;
 if(!l.length)return h`<p>Nichts Überfälliges mehr, das nicht eingeplant ist.</p>`;
 return h`<p class="mut mb">Entscheide je Schritt. Erst mit dem Knopf unten wird etwas geändert, in einem Zug und rückgängig zu machen.</p>
 <label class="hz-oz alle"><span><b>Alle ohne Auswahl</b></span>${sel('',h`data-chg="hz.oalle" aria-label="Für alle ohne Auswahl"`)}</label>
 ${l.map(x=>h`<div class="hz-oz" style="${P.col(x)}"><span class="hz-ot"><span class="pt"></span><span>${x.t}<small>${root(x).t}, ${frist(x)}${x.h?', '+std(x.h):''}</small></span></span>${sel(z.w[x.id]||'',h`data-chg="hz.ow" data-id="${x.id}" data-k="ow${x.id}" aria-label="${x.t}"`)}${z.w[x.id]==='tag'?h`<input class="f" type="date" data-chg="hz.od" data-id="${x.id}" value="${z.d[x.id]||''}" aria-label="Neuer Termin für ${x.t}">`:''}</div>`)}
 <div class="hz-ofuss"><p class="bad" role="alert" data-fehler></p><button type="button" class="b pri" data-act="hz.ook"${n?'':h` disabled`}>${n?pl(n,'Änderung','Änderungen')+' übernehmen':'Übernehmen'}</button>${on('woche')?h`<button type="button" class="b" data-act="hz.fuell">Stattdessen Woche füllen</button>`:''}</div>`};
act('hz.ordnen',()=>{oB=blatt({title:'Überfälliges ordnen',wide:true,html:'',onClose:b=>{if(oB===b)oB=null}});oB.z={w:karte(),d:karte()};oB.set(oHtml)});
chg('hz.ow',e=>{oB.z.w[e.dataset.id]=e.value;oB.set(oHtml)});chg('hz.od',e=>{oB.z.d[e.dataset.id]=okD(e.value)});
chg('hz.oalle',e=>{for(const x of satz(today()).spaet)if(!oB.z.w[x.id])oB.z.w[x.id]=e.value;oB.set(oHtml)});
act('hz.ook',()=>{const{w,d}=oB.z,T=today(),ops=[];for(const x of satz(T).spaet){const a=w[x.id];if(!a)continue;const e=a==='w'?addD(T,7):a==='m'?P.addM(T,1):a==='tag'?d[x.id]:'';if(a==='tag'&&!e){$('[data-fehler]',oB.el).textContent=`Für „${kurz(x.t,40)}“ fehlt noch der eigene Termin.`;$(`[data-chg="hz.od"][data-id="${CSS.escape(x.id)}"]`,oB.el)?.focus();return}
 ops.push([x.id,a==='heute'?{...x,pd:T}:a==='park'?{...x,st:'geparkt'}:a==='fertig'?{...x,st:'fertig'}:{...x,e}])}oB.close();save(ops,`${pl(ops.length,'Schritt','Schritte')} geordnet`)});

/* ==================== Aktionen an einem Schritt ==================== */
const dran=x=>schritt(x)&&offen(x);
P.aktion({fn:'timer',id:'hz-zeit',name:x=>laeuft()?.id===x.id?'Zeit stoppen':'Zeit starten',test:x=>!!on('timer')&&leer(x)&&offen(x),run:x=>laeuft()?.id===x.id?stoppe():starte(x.id)});
P.aktion({fn:'pomodoro',id:'hz-pomo',name:'Pomodoro starten',test:x=>!opt('pomodoro.immer')&&leer(x)&&offen(x)&&!(laeuft()?.id===x.id&&laeuft().p),run:x=>starte(x.id,{pomo:true})});
P.aktion({fn:'fokus',id:'hz-fokus',name:'Fokus öffnen',test:dran,run:x=>fokus(x.id)});
P.aktion({fn:'heute',id:'hz-heute',name:'Für heute einplanen',test:x=>dran(x)&&x.pd!==today(),run:x=>plane([x.id],today())});
P.aktion({fn:'heute',id:'hz-morgen',name:'Auf morgen',test:x=>dran(x)&&x.pd!==addD(today(),1),run:x=>plane([x.id],addD(today(),1))});
P.aktion({fn:'heute',id:'hz-tag',name:'Auf einen anderen Tag',test:dran,run:x=>tagWahl([x.id])});
P.aktion({fn:'heute',id:'hz-vorrat',name:'Zurück in den Vorrat',test:x=>dran(x)&&!!x.pd,run:x=>plane([x.id],'')});
P.aktion({fn:'top3',id:'hz-top',name:x=>topL(today()).includes(x)?'Nicht mehr zu den Wichtigsten':'Zu den Wichtigsten heute',test:dran,run:x=>topUm(today(),x)});
P.aktion({fn:'frosch',id:'hz-frosch',name:x=>tagR(today()).fr===x.id?'Nicht mehr zuerst erledigen':'Heute zuerst erledigen',test:dran,run:x=>froschUm(x)});
function froschUm(x){const D=today(),r=tagR(D),weg=r.fr===x.id;save([['h/'+D,{...r,fr:weg?'':x.id}],...(weg||imTag(x,D)?[]:[planOp(x,D)])],weg?'Nicht mehr zuerst':'Kommt heute zuerst')}
act('hz.frosch',async()=>{const s=satz(today()),da=new Set([...s.plan,...s.faellig].map(x=>x.id)),r=await P.pick({title:'Was willst du zuerst hinter dir haben?',filter:x=>da.has(x.id)}),x=r?.length&&it(r[0]);if(x&&tagR(today()).fr!==x.id)froschUm(x)});
P.aktion({fn:'zeitbloecke',id:'hz-block',name:'Uhrzeit festlegen',test:dran,run:x=>blockForm(x.id,x.pd>=today()?x.pd:today())});
P.aktion({fn:'warten',id:'hz-warten',name:x=>wartet(x)?'Nicht mehr warten':'Auf jemanden warten',test:dran,run:x=>wartet(x)?patch(x.id,{ww:'',wd:''},'Wartet nicht mehr'):wartForm(x.id)});
function topUm(D,x){const l=topL(D).map(z=>z.id),n=opt('top3.zahl'),r=tagR(D);if(l.includes(x.id)){save([['h/'+D,{...r,top:l.filter(i=>i!==x.id).join(' ')}]],'Nicht mehr bei den Wichtigsten');return}
 if(l.length>=n){P.toast(n===1?'Es gibt schon einen wichtigsten Schritt. Nimm ihn zuerst heraus.':`Du hast schon ${n} Wichtigste. Nimm zuerst einen heraus.`);return}
 save([['h/'+D,{...r,top:[...l,x.id].join(' ')}],...(imTag(x,D)?[]:[planOp(x,D)])],'Zu den Wichtigsten gelegt')}
act('hz.top',b=>{const x=it(b.dataset.id);if(x)topUm(okD(b.dataset.w)||today(),x)});
async function wartForm(id){const x=it(id);if(!x)return;const w=await P.form({title:'Auf jemanden warten',text:x.t,ok:'Warten',values:{ww:x.ww||'',wd:x.wd||addD(today(),7)},fields:[{id:'ww',name:'Auf wen oder was?',type:'text',max:120,ph:'Name oder Stelle',pflicht:true},{id:'wd',name:'Nachfassen am',type:'date'}]});if(w&&it(id))patch(id,{ww:w.ww.trim(),wd:w.wd},`Wartet auf ${kurz(w.ww.trim(),40)}`)}
act('hz.wart',b=>wartForm(b.dataset.id));act('hz.wartweg',b=>patch(b.dataset.id,{ww:'',wd:'',pd:today()},'Antwort ist da, für heute eingeplant'));

/* ==================== Ansicht Heute ==================== */
let tagA='',alles=false;const tagZ=()=>okD(tagA)||today(),phone=()=>matchMedia('(max-width:760px)').matches;
act('hz.schieb',b=>{const d=addD(tagZ(),+b.dataset.n);tagA=d===today()?'':d;alles=false;later()});act('hz.jetzt',()=>{tagA='';later()});act('hz.alles',()=>{alles=!alles;later()});
P.hook('tag','',()=>{tagA='';alles=false;woA=''});
const pf=(a,n,t)=>h`<button type="button" class="hz-pf${n<0?' z':''}" data-act="${a}" data-n="${n}" data-k="${a+n}" aria-label="${t}"></button>`;
const tagKopf=D=>{const n=diffD(today(),D),nah=Math.abs(n)<2;return h`<div class="hz-tk">${pf('hz.schieb',-1,'Einen Tag zurück')}<h2>${n===0?'Heute':n===1?'Morgen':nah?'Gestern':WTL[wtag(D)]} <span>${nah?fDl(D):fDl(D).split(', ')[1]}</span></h2>${pf('hz.schieb',1,'Einen Tag vor')}${n?h`<button type="button" class="b klein" data-act="hz.jetzt">Zu heute</button>`:''}</div>`};
const ab=(titel,inhalt,dazu='',cls='')=>h`<section class="hz-ab ${cls}"><div class="hz-ah"><h3>${titel}</h3>${dazu}</div>${inhalt}</section>`;
const klapp=(key,titel,inhalt,auf=false)=>h`<details class="hz-ab hz-kl" data-auf="${key}"${P.auf(key,auf)}><summary>${titel}</summary>${inhalt}</details>`;

function kapHtml(D){
 const T=today(),l=lastAm(D);if(D<T){const n=satz(D).fertig.length,m=P.s.minuten(null,D,D),tx=tagR(D).tx;return h`<p class="hz-kap">${pl(n,'Schritt','Schritte')} erledigt${m?`, ${fMin(m)} erfasst`:''}.${tx?h` <span class="mut">Notiz zum Tag: ${tx}</span>`:''}</p>`}
 const pc=l.da?l.summe/l.da*100:l.summe>.01?999:0,zu=l.summe-l.da,voll=pc>=100&&zu>.05,fast=pc>=opt('heute.marke'),gr=stdGrund(D),tip=`Offen, eingeplant oder fällig: ${std(l.offen)}\nErledigt oder erfasst: ${std(l.getan)}\nDeine Stunden an diesem Tag: ${std(l.da)}${gr?` (${gr})`:''}\nPro Woche: ${std(on('kapazitaet')?stdD().summe:P.cap)}${l.ueber?`\n${l.ueber===1?'Ein Schritt hat':l.ueber+' Schritte haben'} die Schätzung schon aufgebraucht und ${l.ueber===1?'zählt':'zählen'} nicht mehr mit.`:''}`;
 return h`<div class="hz-kap"><div class="hz-kz" data-tip="${tip}" tabindex="0"><b>${l.da?h`${fN(l.summe)} von ${std(l.da)}`:h`${std(l.summe)}, keine Stunden vorgesehen`}</b><span class="${voll?'late':'mut'}">${voll&&l.da?`${std(zu)} zu viel${pc>=150?`, genug für etwa ${Math.ceil(l.summe/l.da)} Tage`:''}`:!l.da&&gr?gr:fast?'fast voll':l.summe?`${std(-zu)} frei`:'noch nichts eingeplant'}</span>${on('kapazitaet')?h`<button type="button" class="hz-tx" data-act="hz.std">Stunden anpassen</button>`:''}</div>
 ${P.chart.meter(pc,{color:voll?'var(--warn)':'var(--act)',name:'Belegt:'})}
 ${l.ohne.length?h`<button type="button" class="hz-tx" data-act="hz.schaetz" data-w="${D}">${l.ohne.length} ohne Schätzung, jetzt schätzen</button>`:''}</div>`}

/* Eine Zeile: abhaken, starten, alles Weitere hinter dem Knopf mit den drei Punkten */
/* Zahl und Einheit bleiben in schmalen Zeilen beisammen */
const fest=m=>fMin(m);
const meta=(x,D,ziel=true)=>{const T=today(),m=P.s.minuten(x.id),r=[];if(on('zeitbloecke')&&x.pt&&x.pd===D)r.push(h`<b>${x.pt} Uhr</b>`);if(ziel)r.push(h`<span class="hz-zn">${root(x).t}</span>`);
 if(x.st==='fertig'){const t=P.s.minuten(x.id,D,D);if(t)r.push(fest(t))}else{r.push(m&&x.h?P.fMin2(m,x.h*60).replace(/ /g,'\u00a0'):m?`${fest(m)} erfasst`:x.h?std(x.h):'ohne Schätzung');if(x.pd===D&&x.ph&&Math.abs(x.ph-restH(x))>.01)r.push(`davon ${D===T?'heute':'an dem Tag'} ${std(x.ph)}`)
  if(x.e)r.push(x.e<=T?h`<span class="hz-ue">${frist(x)}</span>`:frist(x));if(on('energie')&&enN(x))r.push('Energie '+enN(x))}return h`<small class="hz-m">${r.map(z=>typeof z==='string'?h`<span>${z}</span>`:z)}</small>`};
const mehrK=x=>h`<button type="button" class="hz-k mehr" data-act="hz.mehr" data-id="${x.id}" data-k="hm${x.id}" aria-label="Mehr zu ${x.t}"></button>`;
const zeitK=x=>{const an=laeuft()?.id===x.id;return on('timer')&&offen(x)&&P.rw?h`<button type="button" class="hz-k ${an?'halt':'los'}" data-act="hz.zeit" data-id="${x.id}" data-k="hz${x.id}" aria-label="${an?'Zeit stoppen':'Zeit starten'}: ${x.t}" data-tip="${an?'Zeit stoppen':'Zeit starten'}"></button>`:''};
const zieht=()=>on('zeitbloecke')&&innerWidth>=1000;
const zeile=(x,D,o={})=>h`<div class="r hz-r${x.st==='fertig'?' done':''}${laeuft()?.id===x.id?' an':''}" style="${P.col(x)}"${zieht()&&offen(x)?h` data-zieh="hzzeit" data-id="${x.id}"`:''}>${P.box(x)}<span class="pt" data-tip="${AREA[area(x)]}"></span><span class="rt">${P.tit(x,'heute')}${o.vor||''}${meta(x,D)}</span>${P.hooks('zeile').map(f=>f(x,'heute'))}${o.nach||''}${zeitK(x)}${mehrK(x)}</div>`;
const plusZ=(x,D,o={})=>h`<div class="r hz-r" style="${P.col(x)}"${zieht()?h` data-zieh="hzzeit" data-id="${x.id}"`:''}><button type="button" class="hz-k plus" data-act="hz.ein" data-id="${x.id}" data-w="${D}" data-k="he${x.id}"${P.dis()} aria-label="${D===today()?'Für heute':'Für '+tagName(D)} einplanen: ${x.t}" data-tip="${D===today()?'Für heute':'Für '+tagName(D)} einplanen"></button><span class="pt" data-tip="${AREA[area(x)]}"></span><span class="rt">${P.tit(x,'heute')}${meta(x,D)}</span>${o.nach||''}${mehrK(x)}</div>`;
act('hz.mehr',b=>{const x=it(b.dataset.id);if(!x)return;const l=P.aktionen(x),mein=l.filter(a=>a.id.startsWith('hz-')),mehr=l.filter(a=>!a.id.startsWith('hz-')),z=a=>h`<button type="button" class="mz" data-act="aktion" data-id="${x.id}" data-w="${a.id}">${a.name}</button>`;
 sheet({title:x.t,cls:'menue hz-me',html:h`${mein.map(z)}${dran(x)?h`<button type="button" class="mz" data-act="hz.mschaetz" data-id="${x.id}">Stunden schätzen</button>`:''}${zeitTest(x)?h`<button type="button" class="mz" data-act="hz.mnach" data-id="${x.id}">Zeit nachtragen</button>`:''}<button type="button" class="mz" data-act="aktion.ed" data-id="${x.id}">Bearbeiten</button>${mehr.length?h`<details class="hz-md" data-auf="hz-mehr"${P.auf('hz-mehr')}><summary>Weitere Aktionen</summary>${mehr.map(z)}</details>`:''}`})});
act('hz.mnach',b=>{b.closest('dialog').close();nachtrag(b.dataset.id)});

/* ---- Teile der Ansicht ---- */
/* Reste früherer Tage stehen in einer Zeile mit ihren Namen, einzeln entscheiden lässt sich darunter */
const restHtml=s=>{const l=s.rest;if(!l.length)return'';const eins=l.length===1,ids=l.map(x=>x.id).join(' '),z=x=>h`<div class="hz-rz" style="${P.col(x)}"><span class="pt"></span><span class="rt">${P.tit(x,'heute')}<small class="hz-m"><span>eingeplant war ${tagName(x.pd)}</span>${x.h?h`<span>${std(x.h)}</span>`:''}</small></span><span class="row"><button type="button" class="b klein" data-act="hz.ein" data-id="${x.id}" data-w="${today()}" data-k="hr${x.id}">Heute</button><button type="button" class="b klein" data-act="hz.vorrat" data-id="${x.id}" data-k="hv${x.id}">Vorrat</button></span></div>`;
 return h`<section class="hz-tf hz-rest"><p><b>${eins?`Von ${l[0].pd===addD(today(),-1)?'gestern':fDw(l[0].pd)} offen:`:l.length+' Schritte von früher sind offen:'}</b> ${l.slice(0,2).map(x=>kurz(x.t,70)).join(', ')}${l.length>2?` und ${pl(l.length-2,'weiterer','weitere')}`:''}</p><span class="row"><button type="button" class="b klein" data-act="hz.alleein" data-id="${ids}"${P.dis()}>${eins?'Heute':'Alle heute'}</button><button type="button" class="b klein" data-act="hz.allevorrat" data-id="${ids}"${P.dis()} data-tip="Dann haben sie keinen festen Tag. Termine bleiben, wie sie sind.">In den Vorrat</button></span>${eins?'':h`<details data-auf="hz-rest"${P.auf('hz-rest')}><summary>Einzeln</summary>${l.slice(0,60).map(z)}</details>`}</section>`};
const wartHtml=()=>{if(!on('warten'))return'';const l=nachTag().w,T=today(),jetzt=l.filter(x=>x.wd&&x.wd<=T).length;return l.length?klapp('hz-warten',h`<span>Du wartest auf ${pl(l.length,'Antwort','Antworten')}${jetzt?h` <span class="mk warnt">${jetzt} heute nachfassen</span>`:''}</span>`,l.map(x=>h`<div class="r hz-r hz-wa" style="${P.col(x)}">${P.box(x)}<span class="pt"></span><span class="rt">${P.tit(x,'heute')}<small class="hz-m"><span>${x.ww||'jemanden'}</span>${x.wd?h`<span class="${x.wd<=T?'late':''}">${x.wd<T?`nachfassen seit ${fDk(x.wd)}`:x.wd===T?'heute nachfassen':'nachfassen am '+fDw(x.wd)}</span>`:''}${x.e?h`<span>${frist(x)}</span>`:''}</small></span><button type="button" class="b klein" data-act="hz.wartweg" data-id="${x.id}">Antwort da</button>${mehrK(x)}</div>`),jetzt>0):''};
const vorHtml=(D,l,voll)=>{const n=opt('heute.vorschlaege');if(!n)return'';const v=vorschlaege(D,n),en=on('energie')?h`<label class="hz-en">Energie <select class="f" data-chg="hz.en" data-w="${D}" aria-label="Wie viel Energie hast du?"><option value="">egal</option>${Object.entries(EN).map(([k,t])=>h`<option value="${k}"${tagR(D).en===k||+tagR(D).en===+k?h` selected`:''}>${t.toLowerCase()}</option>`)}</select></label>`:'';if(!v.length&&!en)return'';
 const inh=h`${en&&voll?en:''}${v.length?v.map(x=>plusZ(x,D)):h`<p class="mut">Kein passender Schritt übrig.</p>`}`,alle=v.length>1&&!voll?h`<button type="button" class="hz-tx" data-act="hz.alleein" data-id="${v.map(x=>x.id).join(' ')}" data-w="${D}">Alle ${v.length} einplanen</button>`:'';
 return voll?klapp('hz-vorv','Trotzdem noch etwas dazu?',inh):ab(l.n?'Passt noch dazu':'Vorschläge',inh,h`${en}${alle}`)};
chg('hz.en',e=>save([['h/'+e.dataset.w,{...tagR(e.dataset.w),en:e.value}]],''));
const spaetHtml=(s,D)=>{const l=s.spaet;if(!l.length)return'';return klapp('hz-spaet',h`${l.length} überfällig und nicht eingeplant`,h`<p class="mut mb">Ältester Termin: ${fD(l[0].e)}. Plane davon nur, was heute zählt, oder gib den Rest neue Termine.</p><button type="button" class="b klein mb" data-act="hz.ordnen">Überfälliges ordnen</button>${l.slice(0,alles?200:12).map(x=>plusZ(x,D))}${l.length>12&&!alles?h`<button type="button" class="b klein mt" data-act="hz.alles">Alle ${l.length} zeigen</button>`:''}`)};
const fertigHtml=(s,D,ohne=new Set())=>{const l=s.fertig.filter(x=>!ohne.has(x.id));return l.length?klapp('hz-fertig',`${l.length} erledigt`,l.map(x=>zeile(x,D)),D<today()):''};

view({id:'heute',fn:'heute',gr:'heute',name:'Heute',html(){
 const T=today(),D=tagZ(),s=satz(D),l=lastAm(D),jetzt=D===T,vorbei=D<T;
 if(!P.steps().length)return h`<div class="kopf">${tagKopf(D)}</div>${P.empty(P.items().length?'Deine Ziele haben noch keine Schritte. Lege einen an, dann kannst du ihn hier einplanen.':'Dein Plan ist noch leer. Lege zuerst ein Ziel an, dann Schritte darunter. Hier siehst du danach jeden Tag, was zählt.',h`<button type="button" class="b pri" data-act="${P.items().length?'hz.neu':'hz.erstes'}">${P.items().length?'Schritt anlegen':'Erstes Ziel anlegen'}</button>`)}${jetzt?h`<div class="karten">${P.slots('heute-kopf')}${P.slots('heute')}</div>`:''}`;
 const fr=jetzt?zuerst():null,top=topL(D).filter(x=>x!==fr),tid=new Set([...top,...(fr?[fr]:[])].map(x=>x.id)),offen_=[...s.plan,...s.faellig].filter(x=>!tid.has(x.id)),voll=l.da?l.summe>=l.da:l.summe>0;
 const lz=laeuft(),lx=lz&&it(lz.id),laufz=jetzt&&lx&&offen(lx)&&!imTag(lx,D)?ab('Läuft gerade',zeile(lx,D)):'';
 const drei=jetzt&&on('nurdrei')&&!alles,alleO=[...(fr?[fr]:[]),...top.filter(offen),...offen_],rest_=drei?Math.max(0,alleO.length-3):0,zeig=new Set((drei?alleO.slice(0,3):alleO).map(x=>x.id));
 const topZ=top.filter(x=>x.st==='fertig'||zeig.has(x.id)),offZ=offen_.filter(x=>zeig.has(x.id)),tn=opt('top3.zahl');
 const dazu=h`<button type="button" class="b klein hz-dazu" data-act="hz.dazu" data-w="${D}"${P.dis()}>Schritt hinzufügen</button>`;
 const frAb=fr?ab('Zuerst',zeile(fr,D)):'',topAb=!vorbei&&on('top3')&&topZ.length?ab(tn===1?'Das Wichtigste':'Die Wichtigsten',topZ.map(x=>zeile(x,D)),top.length>1?h`<span class="mut">${top.filter(x=>x.st==='fertig').length} von ${top.length}</span>`:'','top'):'';
 const leerT=vorbei?'':!alleO.length?h`<p class="mut hz-leer">${s.fertig.length?`Alles erledigt, was für ${jetzt?'heute':'diesen Tag'} eingeplant war.`:jetzt?'Für heute ist noch nichts eingeplant. Nimm einen Vorschlag oder such dir selbst etwas aus.':'Für diesen Tag ist noch nichts eingeplant.'}</p>`:'';
 const haupt=h`${kapHtml(D)}${jetzt?h`${tagFrage(D,s)}${drei||alleO.length?'':restHtml(s)}${laufz}`:''}${frAb}${topAb}
 ${vorbei?(offen_.length?ab('Offen geblieben',offen_.map(x=>zeile(x,D))):s.fertig.length?'':h`<p class="mut hz-leer">Für diesen Tag ist nichts festgehalten.</p>`):ab(topAb||frAb?'Außerdem':jetzt?'Für heute':'Eingeplant und fällig',h`${offZ.map(x=>zeile(x,D))}${leerT}${(topAb||frAb)&&!offZ.length&&alleO.length?h`<p class="mut hz-leer">Sonst nichts.</p>`:''}`,dazu)}
 ${!vorbei&&on('top3')&&!top.length&&alleO.length>tn||jetzt&&on('frosch')&&!fr&&alleO.length>1?h`<p class="hz-wink">${on('top3')&&!top.length&&alleO.length>tn?h`<button type="button" class="hz-tx" data-act="hz.topwahl" data-w="${D}">${tn===1?'Das Wichtigste':`Die ${tn} Wichtigsten`} bestimmen</button>`:''}${jetzt&&on('frosch')&&!fr&&alleO.length>1?h`<button type="button" class="hz-tx" data-act="hz.frosch">Unangenehmes zuerst festlegen</button>`:''}</p>`:''}
 ${rest_?h`<button type="button" class="b klein mt" data-act="hz.alles">${pl(rest_,'weiteren Schritt','weitere Schritte')} zeigen</button>`:''}
 ${jetzt&&!drei&&alleO.length?restHtml(s):''}
 ${vorbei||drei&&alleO.length?'':h`${vorHtml(D,l,voll)}${jetzt?h`${spaetHtml(s,D)}${wartHtml()}`:''}`}${fertigHtml(s,D,tid)}${jetzt&&on('nurdrei')&&alles?h`<button type="button" class="b klein mt" data-act="hz.alles">Wieder nur drei zeigen</button>`:''}`;
 const wz=jetzt?h`<div class="row hz-wz1">${werkzeug(D,alleO)}</div>`:'',blk=on('zeitbloecke')?blockHtml(D):'',kt=(jetzt?[...P.slots('heute-kopf'),...P.slots('heute')]:[]).filter(z=>z&&String(z).trim()),
  /* Breit stehen höchstens vier Karten neben der Liste, das Raster zählt für zwei. Der Rest füllt den Platz darunter. */
  pz=innerWidth>1000?blk?2:4:99,neben=[blk,...kt.slice(0,pz)].filter(Boolean),drunter=kt.slice(pz);
 return h`<div class="kopf hz-kopf">${tagKopf(D)}${phone()?'':wz}</div><div class="hz-zwei${neben.length?'':' eins'}"><div class="hz-haupt">${haupt}${phone()?wz:''}${drunter.length?h`<div class="karten hz-drunter">${drunter}</div>`:''}</div>${neben.length?h`<aside class="hz-neben" aria-label="Karten zum Tag">${neben}</aside>`:''}</div>`}});
act('hz.erstes',()=>P.openEd(null));
const werkzeug=(D,l)=>h`${on('passtjetzt')?h`<button type="button" class="b klein" data-act="hz.passt">Was passt gerade?</button>`:''}${on('fokus')&&l.length?h`<button type="button" class="b klein" data-act="hz.fokus" data-id="${(laeuft()&&it(laeuft().id)&&offen(it(laeuft().id))?it(laeuft().id):l[0]).id}">Fokus öffnen</button>`:''}${on('zufall')?h`<button type="button" class="b klein" data-act="hz.zufall">Zufallsschritt</button>`:''}${on('tagesstart')?h`<button type="button" class="b klein" data-act="hz.start">Tag planen</button>`:''}${on('feierabend')?h`<button type="button" class="b klein" data-act="hz.abend">Tag abschließen</button>`:''}`;
/* Die Wichtigsten aus der Liste des Tages wählen */
act('hz.topwahl',async b=>{const D=okD(b.dataset.w)||today(),n=opt('top3.zahl'),l=[...satz(D).plan,...satz(D).faellig];const da=new Set(l.map(x=>x.id));
 const r=await P.pick({title:n===1?'Was ist heute das Wichtigste?':`Welche ${n} zählen am meisten?`,multi:true,sel:topL(D).map(x=>x.id),filter:x=>da.has(x.id)});if(r)save([['h/'+D,{...tagR(D),top:r.slice(0,n).join(' ')}]],r.length>n?`Die ersten ${n} stehen jetzt oben`:'Die Wichtigsten stehen oben')});
/* Marke in anderen Ansichten: für wann ist der Schritt eingeplant? */
P.badge('heute',(x,wo)=>x.pd&&offen(x)&&!['heute','woche','knapp','zeitplan','messen','bester'].includes(wo)&&leer(x)?h`<span class="mk${x.pd<today()?' warnt':''}" data-tip="Eingeplant für ${fDw(x.pd)}">${x.pd===today()?'heute':x.pd<today()?'war '+fDw(x.pd):fDw(x.pd)}</span>`:'');

/* ==================== Stunden einstellen ==================== */
let sB=null;
const stdSumme=z=>{const f=z.w.map(v=>v===''?null:clamp(num(v),0,24)),n=f.filter(v=>v===null).length,fest=sum(f,v=>v||0),r=n?Math.max(0,P.cap-fest)/n:0;return{s:fest+r*n,r,n}};
const stdSatz=z=>{const{s:v,n,r}=stdSumme(z);return`Zusammen ${std(v)} pro Woche.`+(n&&n<7?` Auf ${n===1?'den leeren Tag entfallen':`die ${n} leeren Tage entfallen je`} ${std(r)}.`:'')};
const stdHtml=()=>{const z=sB.z,{s:v,r}=stdSumme(z),T=today();return h`<form data-sub="hz.stdok"><p class="mut mb">Zeit neben dem Job, die du für deinen Plan hast. Leere Tage teilen sich, was von ${std(P.cap)} pro Woche übrig ist.</p>
 <div class="hz-st">${WTL.map((t,i)=>h`<label><span>${WT[i]}</span><input class="f" type="number" min="0" max="24" step="0.25" inputmode="decimal" value="${z.w[i]}" placeholder="${fN(r)}" data-inp="hz.stw" data-i="${i}" aria-label="Stunden am ${t}"></label>`)}</div><p class="mt" role="status" data-hz-sum>${stdSatz(z)}</p>
 ${Math.abs(v-P.cap)>.01?h`<label class="chk"><input type="checkbox" data-chg="hz.stcap"${z.cap?h` checked`:''}>Überall mit ${std(v)} statt ${std(P.cap)} pro Woche rechnen</label>`:''}
 <h3 class="mt">Feiertage</h3><label class="chk"><input type="checkbox" data-chg="hz.stft"${z.ft!==''?h` checked`:''}>An bundesweiten Feiertagen gelten eigene Stunden</label>${z.ft!==''?h`<label class="fe hz-fth"><span>Stunden an Feiertagen</span><input class="f" type="number" min="0" max="24" step="0.25" inputmode="decimal" value="${z.ft}" data-inp="hz.stfh"></label>`:''}
 <h3 class="mt">Urlaub und freie Tage</h3>${z.frei.length?h`<ul class="hz-fr">${z.frei.map((f,i)=>h`<li${f.bis<T?h` class="mut"`:''}><span>${f.von===f.bis?fD(f.von):`${fD(f.von)} bis ${fD(f.bis)}`}<small>${[f.name,`${std(f.h)} am Tag`].filter(Boolean).join(', ')}</small></span><button type="button" class="b klein" data-act="hz.stweg" data-i="${i}" aria-label="${fD(f.von)} entfernen">Entfernen</button></li>`)}</ul>`:h`<p class="mut">Noch nichts eingetragen.</p>`}
 <div class="hz-fn"><label class="fe"><span>Von</span><input class="f" type="date" value="${z.n.von}" data-inp="hz.stn" name="von"></label><label class="fe"><span>Bis</span><input class="f" type="date" value="${z.n.bis}" data-inp="hz.stn" name="bis"></label><label class="fe"><span>Stunden am Tag</span><input class="f" type="number" min="0" max="24" step="0.25" inputmode="decimal" value="${z.n.h}" data-inp="hz.stn" name="h"></label><label class="fe"><span>Name</span><input class="f" maxlength="60" value="${z.n.name}" placeholder="Urlaub" data-inp="hz.stn" name="name"></label><button type="button" class="b" data-act="hz.stplus">Hinzufügen</button></div>
 <p class="bad" role="alert" data-fehler>${z.f}</p><div class="row mt"><button class="b pri">Speichern</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button></div></form>`};
act('hz.std',()=>{const r=rec('o/std')||{};sB=blatt({title:'Deine Stunden',html:'',onClose:b=>{if(sB===b)sB=null}});sB.z={w:WT.map((_,i)=>r['w'+(i+1)]??''),ft:r.ft??'',frei:[...stdD().frei].sort((a,b)=>a.von.localeCompare(b.von)),n:{von:'',bis:'',h:'0',name:''},cap:false,f:''};sB.set(stdHtml)});
inp('hz.stw',e=>{sB.z.w[+e.dataset.i]=e.value;$('[data-hz-sum]',sB.el).textContent=stdSatz(sB.z)});inp('hz.stfh',e=>{sB.z.ft=e.value===''?'0':e.value});inp('hz.stn',e=>{sB.z.n[e.name]=e.value});
chg('hz.stcap',e=>{sB.z.cap=e.checked});chg('hz.stft',e=>{sB.z.ft=e.checked?'0':'';sB.set(stdHtml)});act('hz.stweg',b=>{sB.z.frei.splice(+b.dataset.i,1);sB.set(stdHtml)});
const stdPlus=z=>{const n=z.n,von=okD(n.von),bis=okD(n.bis)||von;z.f='';if(!von){z.f='Bitte den ersten freien Tag angeben.';return false}if(bis<von){z.f='„Bis“ liegt vor „Von“.';return false}z.frei=z.frei.filter(f=>f.von!==von);z.frei.push({von,bis,h:clamp(num(n.h),0,24),name:n.name.replace(/\|/g,' ').trim().slice(0,60)});z.frei.sort((a,b)=>a.von.localeCompare(b.von));z.n={von:'',bis:'',h:'0',name:''};return true};
act('hz.stplus',()=>{stdPlus(sB.z);sB.set(stdHtml)});
sub('hz.stdok',()=>{const z=sB.z;if(z.n.von&&!stdPlus(z)){sB.set(stdHtml);return}const o={};z.w.forEach((v,i)=>{if(v!=='')o['w'+(i+1)]=clamp(num(v),0,24)});if(z.ft!=='')o.ft=clamp(num(z.ft),0,24);for(const f of z.frei)o['f'+f.von]=[f.bis,f.h,f.name].join('|');
 const{s:v}=stdSumme(z);sB.close();if(z.cap&&v>0)P.setCap(Math.round(v*100)/100);save([['o/std',Object.keys(o).length?o:null]],'Stunden gespeichert')});

/* ==================== Fokus ==================== */
let fB=null;
const tagFolge=()=>{const D=today(),s=satz(D),f=zuerst();return[...new Set([...(f?[f]:[]),...topL(D).filter(offen),...s.plan,...s.faellig])]};
function fokus(id){const x=it(id);if(!x)return;if(!fB){fB=blatt({title:'Fokus',cls:'hz-fokus',html:'',onClose:b=>{if(fB===b)fB=null}})}fB.id=id;fB.set(fHtml);fB.el.querySelector('.bi').scrollTop=0;if(opt('fokus.start'))starte(id)}
const fNach=id=>{const l=tagFolge().filter(x=>x.id!==id),alle=tagFolge(),i=alle.findIndex(x=>x.id===id);return(i>=0?alle.slice(i+1).find(x=>x.id!==id):null)||l[0]||rang().find(x=>x.id!==id)||null};
const clL=x=>{const l=Object.hasOwn(P.FELD,'cl')&&on(P.FELD.cl.fn)?clLies(x.cl):[];return l.length?h`<div class="hz-cl" role="group" aria-label="Checkliste">${l.map((z,i)=>h`<label class="pz${z.an?' done':''}"><input type="checkbox" data-chg="hz.cl" data-id="${x.id}" data-i="${i}"${z.an?h` checked`:''}${P.dis()}><span>${z.t}</span></label>`)}</div>`:''};
chg('hz.cl',e=>{const x=it(e.dataset.id),l=x?clLies(x.cl):[],z=l[+e.dataset.i];if(!z)return;z.an=e.checked;patch(x.id,{cl:clText(l)},z.an?'Punkt abgehakt':'Punkt wieder offen',{quiet:true})});
/* Was andere Module ans Ende einer Zeile stellen, etwa der Link zum Schritt, gehört auch in den Fokus */
const fZeile=x=>{const l=P.hooks('zeile').map(f=>f(x,'fokus')).filter(Boolean);return l.length?h`<p class="hz-fl">${l}</p>`:''};
function fHtml(){
 const x=it(fB.id),n=x?fNach(x.id):tagFolge()[0]||null,naechK=n?h`<button type="button" class="b hz-nx" data-act="hz.fnext" data-id="${n.id}" data-k="fn">Nächster: ${kurz(n.t,60)}</button>`:'',zu=h`<button type="button" class="b" data-act="blatt.zu">Verlassen</button>`;
 if(!x)return h`<div class="hz-fo"><p>Diesen Schritt gibt es nicht mehr.</p><div class="row">${naechK}${zu}</div></div>`;
 if(!offen(x))return h`<div class="hz-fo" style="${P.col(x)}"><p class="mut">${root(x).t}</p><h3 class="hz-ft">${x.t}</h3><p class="gut">${x.st==='fertig'?'Erledigt':'Geparkt'}${P.s.minuten(x.id)?`. ${fMin(P.s.minuten(x.id))} erfasst${x.h?`, geschätzt waren ${std(x.h)}`:''}`:''}.</p><div class="row hz-fk">${naechK}<button type="button" class="b" data-act="hz.fauf" data-id="${x.id}">Doch noch offen</button>${zu}</div></div>`;
 const l=laeuft(),an=l?.id===x.id,ph=an&&l.p?phase(l,J()):null,m=P.s.minuten(x.id);
 return h`<div class="hz-fo" style="${P.col(x)}"><p class="mut">${anc(x).map(a=>a.t).reverse().join(', ')}</p><h3 class="hz-ft">${x.t}</h3><p class="hz-m">${[x.h?`geschätzt ${std(x.h)}`:'ohne Schätzung',m?`bisher ${fMin(m)}`:'',frist(x)].filter(Boolean).map(t=>h`<span>${t}</span>`)}</p>
 ${on('timer')?h`<div class="hz-fu">${an?h`<span class="hz-uhr" role="timer" data-hz-uhr="${ph?'rest':'lauf'}">${uhrWert(ph?'rest':'lauf',l,J())}</span>${ph?h`<span class="mut">${ph.art==='pause'?`Pause nach Runde ${ph.n} von ${ph.von}`:`Runde ${ph.n} von ${ph.von}`}</span>`:''}<button type="button" class="b" data-act="hz.zeit" data-id="${x.id}" data-k="fz">Zeit stoppen</button>`:h`<button type="button" class="b" data-act="hz.zeit" data-id="${x.id}" data-k="fz">${on('pomodoro')&&opt('pomodoro.immer')?'Pomodoro starten':'Zeit starten'}</button>${l?h`<span class="mut">Zurzeit läuft „${name(l.id)}“.</span>`:''}`}</div>`:''}
 ${x.n?h`<p class="hz-fn2">${x.n}</p>`:''}${fZeile(x)}${clL(x)}${P.slots('fokus',x)}
 <div class="row hz-fk"><button type="button" class="b pri" data-act="hz.fertig" data-id="${x.id}" data-k="ff">Erledigt</button><button type="button" class="b" data-act="hz.fmorgen" data-id="${x.id}" data-k="fm">Auf morgen</button>${naechK}</div></div>`}
act('hz.fokus',b=>fokus(b.dataset.id));
/* Beim Weitergehen läuft die Zeit für den nächsten Schritt weiter, wenn sie gerade lief */
act('hz.fnext',b=>{const id=b.dataset.id,an=laeuft()?.id===fB?.id&&!!laeuft();fokus(id);if(an&&!opt('fokus.start'))starte(id)});
act('hz.fauf',b=>patch(b.dataset.id,{st:'offen'},'Wieder offen'));
act('hz.fmorgen',b=>{const x=it(b.dataset.id);if(!x)return;const n=fNach(x.id),l=laeuft(),ops=[planOp(x,addD(today(),1))];if(l?.id===x.id)schliesse(ops,l,J());save(ops,'Eingeplant für morgen');if(n)fokus(n.id);else fB?.close()});

/* ==================== Was passt gerade, Zufall ==================== */
let pB=null;const MINS=[15,30,45,60,90,120];
const minW=()=>clamp(Math.round(+S.hzMin||30),5,600),enW=()=>on('energie')&&Object.hasOwn(EN,S.hzEn||'')?+S.hzEn:0;
const passen=(m,en)=>{const l=rang().filter(x=>!(en&&x.en&&+x.en>en)),r={ganz:[],teil:[],ohne:[]};for(const x of l){const b=restH(x)*60;if(!b){if(r.ohne.length<4)r.ohne.push(x)}else if(b<=m+.5){if(r.ganz.length<6)r.ganz.push(x)}else if(r.teil.length<4)r.teil.push(x);if(r.ohne.length>3&&r.ganz.length>5&&r.teil.length>3)break}return r};
const pZeile=x=>h`<div class="hz-pz" style="${P.col(x)}"><span class="pt"></span><span class="rt">${P.tit(x,'heute')}${meta(x,today())}</span><span class="row">${on('timer')?h`<button type="button" class="b klein" data-act="hz.pstart" data-id="${x.id}">Starten</button>`:''}${x.pd===today()?'':h`<button type="button" class="b klein" data-act="hz.pein" data-id="${x.id}">Heute</button>`}</span></div>`;
const pHtml=()=>{const m=minW(),en=enW(),r=passen(m,en);return h`<div class="seg" role="group" aria-label="Freie Minuten">${MINS.map(n=>h`<button type="button" class="b klein" data-act="hz.pmin" data-w="${n}" data-k="pm${n}" aria-pressed="${m===n}">${n<60?n+' Min':fN(n/60)+' h'}</button>`)}<label class="hz-pm">oder <input class="f" type="number" min="5" max="600" step="5" value="${MINS.includes(m)?'':m}" data-chg="hz.pminf" aria-label="Eigene Minuten"> Min</label></div>
 ${on('energie')?h`<div class="seg" role="group" aria-label="Energie">${[['','Jede Energie'],...Object.entries(EN).map(([k,t])=>[k,k==='3'?'Viel':k==='2'?'Mittel':'Wenig'])].map(([k,t])=>h`<button type="button" class="b klein" data-act="hz.pen" data-w="${k}" data-k="pe${k}" aria-pressed="${String(en||'')===k}">${t}</button>`)}</div>`:''}
 ${r.ganz.length?h`<h3>Passt ganz hinein</h3>${r.ganz.map(pZeile)}`:h`<p class="mut">Kein Schritt passt ganz in ${pl(m,'Minute','Minuten')}${en?' bei dieser Energie':''}.</p>`}
 ${r.teil.length?h`<h3 class="mt">Ein Stück davon</h3>${r.teil.map(pZeile)}`:''}${r.ohne.length?h`<h3 class="mt">Ohne Schätzung</h3>${r.ohne.map(pZeile)}`:''}
 <p class="mut mt">Gerechnet mit deiner Schätzung minus der schon erfassten Zeit, sortiert wie „${P.s.naechsteName()}“. Es fehlt, was wartet, blockiert ist oder erst später beginnt.</p>`};
act('hz.passt',()=>{pB=blatt({title:'Was passt gerade?',html:'',onClose:b=>{if(pB===b)pB=null}});pB.set(pHtml)});
act('hz.pmin',b=>{S.hzMin=+b.dataset.w;keep();pB.set(pHtml)});chg('hz.pminf',e=>{const v=Math.round(+e.value);if(v>=5&&v<=600){S.hzMin=v;keep();e.defaultValue=e.value;pB.set(pHtml)}});act('hz.pen',b=>{S.hzEn=b.dataset.w;keep();pB.set(pHtml)});
act('hz.pstart',b=>{const id=b.dataset.id;b.closest('dialog').close();starte(id)});act('hz.pein',b=>{const id=b.dataset.id;b.closest('dialog').close();plane([id],today())});

let zB=null;
function ziehe(ohne=''){const en=enW(),l=rang().filter(x=>x.id!==ohne&&!(en&&x.en&&+x.en>en)),g=l.map(x=>5+Math.max(0,P.s.wert(x)));let r=Math.random()*sum(g);const i=g.findIndex(w=>(r-=w)<0);return{x:l[i<0?l.length-1:i]||null,n:l.length}}
const zHtml=()=>{const x=it(zB.z.id);if(!x||!offen(x))return h`<p>${zB.z.n?'Dieser Schritt ist nicht mehr offen.':'Es gibt gerade keinen machbaren Schritt.'}</p>${zB.z.n>1?h`<div class="row mt"><button type="button" class="b pri" data-act="hz.zneu">Anderen ziehen</button></div>`:''}`;
 return h`<div style="${P.col(x)}"><p class="mut">${anc(x).map(a=>a.t).reverse().join(', ')}</p><p class="hz-zt">${x.t}</p>${meta(x,today(),false)}<div class="row mt">${on('timer')?h`<button type="button" class="b pri" data-act="hz.pstart" data-id="${x.id}">Zeit starten</button>`:''}${x.pd===today()?'':h`<button type="button" class="b ${on('timer')?'':'pri'}" data-act="hz.pein" data-id="${x.id}">Für heute einplanen</button>`}${zB.z.n>1?h`<button type="button" class="b" data-act="hz.zneu">Anderen ziehen</button>`:''}</div>
 <p class="mut mt">Gezogen aus ${pl(zB.z.n,'machbaren Schritt','machbaren Schritten')}. Je höher der Wert, desto wahrscheinlicher.</p></div>`};
act('hz.zufall',()=>{const r=ziehe();zB=blatt({title:'Wie wäre es damit?',html:'',onClose:b=>{if(zB===b)zB=null}});zB.z={id:r.x?.id||'',n:r.n};zB.set(zHtml)});
act('hz.zneu',()=>{const r=ziehe(zB.z.id);zB.z={id:r.x?.id||'',n:zB.z.n};zB.set(zHtml)});

/* ==================== Tag planen und abschließen ==================== */
/* Fragen im Tagesplan: morgens planen, abends abschließen. „Heute nicht“ gilt für dieses Gerät und diesen Tag. */
const nein=(a,D)=>S.hzNein?.[a]===D;
act('hz.nein',b=>{S.hzNein={...S.hzNein,[b.dataset.w]:today()};keep();later()});
const tagFrage=(D,s)=>{const u=new Date().getHours(),r=tagR(D),z=(a,w,t,tx,k)=>h`<section class="hz-tf"><p><b>${t}</b> ${tx}</p><span class="row"><button type="button" class="b klein pri" data-act="${a}">${k}</button><button type="button" class="b klein" data-act="hz.nein" data-w="${w}">Heute nicht</button></span></section>`;
 if(on('feierabend')&&!r.ab&&u>=opt('feierabend.ab')&&!nein('ab',D)&&(s.plan.length+s.faellig.length+s.fertig.length))return z('hz.abend','ab','Tag abschließen?',`${s.plan.length+s.faellig.length?pl(s.plan.length+s.faellig.length,'Schritt ist','Schritte sind')+' noch offen.':'Alles Geplante ist erledigt.'}`,'Abschließen');
 return on('tagesstart')&&!r.st&&u<opt('feierabend.ab')&&!nein('st',D)?z('hz.start','st','Tag planen?','Reste klären, auswählen, mit deinen Stunden abgleichen.','Planen'):''};
let stunde=new Date().getHours();setInterval(()=>{const u=new Date().getHours();if(u!==stunde){stunde=u;if(S.v==='heute')later()}},30000);

let tsB=null;
const tsPlan=z=>{const s=satz(today()),l=new Map();for(const x of [...s.plan,...s.faellig])if(!z.raus.has(x.id))l.set(x.id,x);for(const[id,w]of Object.entries(z.rest))if(w==='heute'&&it(id))l.set(id,it(id));for(const id of z.w)if(it(id))l.set(id,it(id));return[...l.values()].filter(offen)};
const tsH=(z,x)=>{const D=today(),p=z.ph[x.id];return p===undefined&&z.h[x.id]?clamp(num(z.h[x.id]),0,999):bedarf({...x,pd:D,ph:p!==undefined?clamp(num(p),0,24):x.pd===D?x.ph:0},D)};
const tsSumme=z=>{const l=lastAm(today());return{h:l.getan+sum(tsPlan(z),x=>tsH(z,x)),da:l.da,ohne:tsPlan(z).filter(x=>!x.h&&!tsH(z,x)).length}};
const tsLeiste=z=>{const{h:H,da,ohne}=tsSumme(z),zu=H-da;return h`<div class="hz-kap" role="status"><div class="hz-kz"><b>${fN(H)} von ${std(da)}</b><span class="${zu>.05?'late':'mut'}">${zu>.05?std(zu)+' zu viel':std(-zu)+' frei'}${ohne?`, ${ohne} ohne Schätzung`:''}</span></div>${P.chart.meter(da?H/da*100:H?999:0,{color:zu>.05?'var(--warn)':'var(--act)',name:'Belegt:'})}</div>`};
const TS=['Was ist übrig?','Was kommt heute dran?','Reichen die Stunden?'];
const tsListe=z=>{const s=satz(today()),fest=[...s.plan,...s.faellig],fid=new Set([...fest,...s.rest].map(x=>x.id)),q=z.q.trim().toLowerCase(),v=rang().filter(x=>!fid.has(x.id)&&!z.w.has(x.id)&&!(x.pd>=today())&&dzPasst(x,q)).slice(0,q?20:8),ze=(x,an,sperr)=>h`<label class="pz" style="${P.col(x)}"><input type="checkbox" value="${x.id}" data-chg="hz.tsw" data-k="tw${x.id}"${an?h` checked`:''}${sperr?h` disabled`:''}><span class="pt"></span><span>${x.t}<small>${[root(x).t,x.h?std(restH(x)||x.h):'ohne Schätzung',frist(x)].filter(Boolean).join(', ')}</small></span></label>`;
 return h`${fest.map(x=>ze(x,!z.raus.has(x.id),x.pd!==today()))}${s.rest.filter(x=>z.rest[x.id]==='heute').map(x=>ze(x,true,true))}${[...z.w].map(it).filter(Boolean).map(x=>ze(x,true))}${v.map(x=>ze(x,false))}${q&&!v.length?h`<p class="mut mt">Nichts gefunden.</p>`:''}`};
const tsHtml=()=>{
 const z=tsB.z,s=satz(today()),kn=(t,extra='')=>h`<div class="row hz-tsf">${z.n>z.ab?h`<button type="button" class="b" data-act="hz.tsn" data-n="-1">Zurück</button>`:''}<button type="button" class="b pri" data-act="${z.n<3?'hz.tsn':'hz.tsok'}" data-n="1">${t}</button>${extra}</div>`;
 const kopf=h`<ol class="hz-tsk">${TS.map((t,i)=>h`<li${i+1===z.n?h` aria-current="step"`:''}${i+1<z.n?h` class="da"`:''}><span>${i+1}</span>${t}</li>`)}</ol>`;
 if(z.n===1)return h`${kopf}<p class="mut mb">Diese Schritte waren für frühere Tage eingeplant und sind noch offen.</p>${s.rest.map(x=>h`<div class="hz-oz" style="${P.col(x)}"><span class="hz-ot"><span class="pt"></span><span>${x.t}<small>${root(x).t}, eingeplant war ${tagName(x.pd)}</small></span></span><div class="seg" role="group" aria-label="${x.t}">${[['heute','Heute'],['morgen','Morgen'],['vorrat','Vorrat']].map(([k,t])=>h`<button type="button" class="b klein" data-act="hz.tsr" data-id="${x.id}" data-w="${k}" data-k="tr${x.id}${k}" aria-pressed="${z.rest[x.id]===k}">${t}</button>`)}</div></div>`)}${kn('Weiter')}`;
 if(z.n===2)return h`${kopf}${tsLeiste(z)}<input class="f" type="search" placeholder="Schritt suchen" aria-label="Schritt suchen" value="${z.q}" data-inp="hz.tsq" data-k="tsq"><div class="hz-tsl">${tsListe(z)}</div>${kn('Weiter')}`;
 const l=tsPlan(z),{h:H,da}=tsSumme(z);return h`${kopf}${tsLeiste(z)}<p class="mut mb">${!l.length?'Du hast noch nichts ausgewählt.':H>da+.05?'Nimm etwas heraus oder trag ein, wie viel du davon heute schaffst.':'Das passt. Trag fehlende Schätzungen ein, wenn du magst.'}</p>
 ${l.map(x=>h`<div class="hz-oz ts" style="${P.col(x)}"><span class="hz-ot"><span class="pt"></span><span>${x.t}<small>${root(x).t}${x.h?', geschätzt '+std(x.h):''}</small></span></span><label class="hz-th">${x.h?'heute':'dauert'} <input class="f" type="number" min="0" max="24" step="0.25" inputmode="decimal" value="${x.h?z.ph[x.id]??(x.pd===today()&&x.ph||''):z.h[x.id]??''}" placeholder="${x.h?fN(restH(x),2):''}" data-inp="${x.h?'hz.tsph':'hz.tsh'}" data-id="${x.id}" data-k="tp${x.id}" aria-label="${x.h?'Stunden heute':'Geschätzte Stunden'}: ${x.t}"> h</label>${on('top3')?h`<button type="button" class="b klein" data-act="hz.tst" data-id="${x.id}" data-k="tt${x.id}" aria-pressed="${z.top.includes(x.id)}">Wichtig</button>`:''}${x.e===today()&&x.pd!==today()?h`<span class="hz-lz"></span>`:h`<button type="button" class="zu" data-act="hz.tsweg" data-id="${x.id}" aria-label="${x.t} herausnehmen"></button>`}</div>`)}${kn('Plan übernehmen')}`};
act('hz.start',()=>{const s=satz(today()),ab=s.rest.length?1:2;tsB=blatt({title:'Tag planen',wide:true,cls:'hz-ts',html:'',onClose:b=>{if(tsB===b)tsB=null}});tsB.z={n:ab,ab,q:'',rest:karte(Object.fromEntries(s.rest.map(x=>[x.id,'heute']))),w:new Set(),raus:new Set(),ph:karte(),h:karte(),top:topL(today()).map(x=>x.id)};tsB.set(tsHtml)});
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
 ops.push(['h/'+D,{...tagR(D),st:1,top:z.top.filter(i=>im.has(i)).join(' ')}]);tsB.close();save(ops,'Tag geplant')});

let abB=null;
const abL=()=>{const s=satz(today());return[...s.plan,...s.faellig,...s.rest]};
const abHtml=()=>{const z=abB.z,D=today(),mo=addD(D,1),l=abL(),n=satz(D).fertig.length,m=P.s.minuten(null,D,D),k=l.filter(x=>(z.w[x.id]||'morgen')==='morgen'),H=lastAm(mo).summe+sum(k,restH),da=P.s.stundenAm(mo),zu=H-da,gr=stdGrund(mo);
 return h`<p class="mb">${pl(n,'Schritt','Schritte')} erledigt${m?`, ${fMin(m)} erfasst`:''}.</p>${l.length?h`<h3>Was geschieht mit dem Rest?</h3>${l.map(x=>{const w=z.w[x.id]||'morgen';return h`<div class="hz-oz" style="${P.col(x)}"><span class="hz-ot"><span class="pt"></span><span>${x.t}<small>${[root(x).t,x.h?std(restH(x)||x.h):'',frist(x)].filter(Boolean).join(', ')}</small></span></span><div class="seg" role="group" aria-label="${x.t}">${[['morgen','Morgen'],['tag','Später'],['vorrat','Vorrat'],['fertig','Erledigt']].map(([a,t])=>h`<button type="button" class="b klein" data-act="hz.abw" data-id="${x.id}" data-w="${a}" data-k="aw${x.id}${a}" aria-pressed="${w===a}">${t}</button>`)}</div>${w==='tag'?h`<input class="f" type="date" min="${mo}" value="${z.d[x.id]||''}" data-chg="hz.abd" data-id="${x.id}" aria-label="Tag für ${x.t}">`:''}</div>`})}${k.length?h`<p class="${zu>.05?'late':'mut'} mt">${da?`Morgen: ${fN(H)} von ${std(da)} belegt${zu>.05?`, ${std(zu)} zu viel`:''}.`:`Für morgen hast du keine Stunden vorgesehen${gr?` (${gr})`:''}.`}</p>`:''}`:h`<p class="mut">Alles, was für heute geplant war, ist erledigt.</p>`}
 <label class="fe mt"><span>Eine Zeile zum Tag</span><input class="f" maxlength="200" value="${z.tx}" data-inp="hz.abt" data-k="abt" placeholder="Was lief gut, was nehme ich mit?"></label><p class="bad" role="alert" data-fehler></p><div class="row mt"><button type="button" class="b pri" data-act="hz.abok">Tag abschließen</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button></div>`};
act('hz.abend',()=>{abB=blatt({title:'Tag abschließen',wide:true,html:'',onClose:b=>{if(abB===b)abB=null}});abB.z={w:karte(),d:karte(),tx:tagR(today()).tx||''};abB.set(abHtml)});
act('hz.abw',b=>{abB.z.w[b.dataset.id]=b.dataset.w;abB.set(abHtml)});chg('hz.abd',e=>{abB.z.d[e.dataset.id]=okD(e.value)});inp('hz.abt',e=>{abB.z.tx=e.value});
act('hz.abok',()=>{const z=abB.z,D=today(),ops=[];for(const x of abL()){const w=z.w[x.id]||'morgen';if(w==='tag'&&!(z.d[x.id]>D)){$('[data-fehler]',abB.el).textContent=`Für „${kurz(x.t,40)}“ fehlt noch der Tag.`;return}ops.push(w==='fertig'?[x.id,{...x,st:'fertig'}]:w==='vorrat'?planOp(x,''):planOp(x,w==='tag'?z.d[x.id]:addD(D,1)))}
 ops.push(['h/'+D,{...tagR(D),ab:1,tx:z.tx.trim().slice(0,200)}]);abB.close();save(ops,'Tag abgeschlossen')});

/* ==================== Zeitblöcke ==================== */
/* Höhe einer Stunde: am Handy so, dass auch eine halbe Stunde gut zu treffen ist */
const pxh=()=>phone()?84:56,blockLen=x=>clamp(Math.round((x.pd&&x.ph||restH(x)||x.h||1)*60),15,480);
/* Überschneidungen stehen nebeneinander: sp Spalte, von Anzahl Spalten. Kurze Blöcke brauchen im Bild eine halbe Stunde (v), als Überschneidung zählt nur die echte Zeit. */
const blockL=D=>memo('hz-b'+D,()=>{const l=P.steps().filter(x=>x.pd===D&&minZ(x.pt)!==null&&!wartet(x)).map(x=>{const a=minZ(x.pt);const b=Math.min(1440,a+blockLen(x));return{x,a,b,v:Math.max(b,a+30),sp:0,von:1,mit:false}}).sort((p,q)=>p.a-q.a||q.b-p.b);
 for(let i=0;i<l.length;){let j=i+1,ende=l[i].v;while(j<l.length&&l[j].a<ende)ende=Math.max(ende,l[j++].v);const g=l.slice(i,j),sp=[];for(const z of g){let k=sp.findIndex(e=>e<=z.a);if(k<0)k=sp.length;sp[k]=z.v;z.sp=k}for(const z of g){z.von=sp.length;z.mit=g.some(y=>y!==z&&y.a<z.b&&z.a<y.b)}i=j}return l});
const jetztM=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
function blockHtml(D){
 const PXH=pxh(),l=blockL(D),m=jetztM(),ab=opt('zeitbloecke.von'),ende=opt('zeitbloecke.bis'),von=Math.min(D===today()?clamp(Math.floor(m/60)-1,Math.min(ab,ende-4),Math.max(0,ende-4)):ab,...l.map(z=>Math.floor(z.a/60))),bis=Math.min(24,Math.max(ende,von+1,D===today()?Math.ceil((m+1)/60):0,...l.map(z=>Math.ceil(z.b/60)))),y=m=>Math.round((m-von*60)/60*PXH),frei=[...satz(D).plan,...satz(D).faellig].filter(x=>!(x.pd===D&&x.pt)).length;
 return h`<section class="tafel hz-zb"><h3>Zeitblöcke</h3><p class="mut mb">${frei?`${pl(frei,'Schritt','Schritte')} ohne Uhrzeit. `:''}${zieht()?'Zieh einen Schritt auf eine Uhrzeit oder klick auf eine freie Stelle.':'Tippe auf eine freie Stelle, um dort etwas einzuplanen.'}</p>
 <div class="hz-gr" data-scroll="hzgr"><div class="hz-gi" style="height:${(bis-von)*PXH+8}px">${Array.from({length:bis-von},(_,i)=>von+i).map(u=>h`<div class="hz-gs" style="top:${y(u*60)}px;height:${PXH}px"><span>${u}:00</span><button type="button" data-act="hz.bneu" data-w="${p2(u)}:00" data-d="${D}" aria-label="Um ${u} Uhr etwas einplanen"${P.dis()}></button><i data-ablage="hzzeit" data-w="${p2(u)}:00"></i><i data-ablage="hzzeit" data-w="${p2(u)}:30"></i></div>`)}
 ${D===today()&&m>=von*60&&m<=bis*60?h`<div class="hz-jz" data-hz-jetzt="${von}" style="top:${y(m)}px"><span>jetzt</span></div>`:''}
 <div class="hz-bs">${l.map(z=>h`<div class="hz-bl${z.x.st==='fertig'?' done':''}${z.b-z.a<45?' kurz':''}" style="${P.col(z.x)};top:${y(z.a)}px;height:${y(z.v)-y(z.a)-2}px;left:${Math.round(z.sp/z.von*1e4)/100}%;width:${Math.round(1e4/z.von)/100}%" data-zieh="hzzeit" data-id="${z.x.id}"><button type="button" class="hz-bt" data-act="hz.bform" data-id="${z.x.id}" data-k="hb${z.x.id}"><b>${z.x.pt}</b> ${z.x.t}</button>${z.mit?h`<span class="late">überschneidet sich</span>`:''}</div>`)}</div></div></div></section>`}
/* Am Handy meldet der Browser beim langen Halten auch das Kontextmenü. Während des Ziehens wäre es im Weg. */
document.addEventListener('contextmenu',e=>{if(document.body.classList.contains('zieht')){e.preventDefault();e.stopPropagation()}},true);
/* Beim Ziehen rollt das Raster mit, wenn der Zeiger nahe an seinem Rand steht. Die nachgestellte Bewegung hält das Ziel im Kern aktuell. */
let roll=0;
document.addEventListener('pointermove',e=>{
 if(!e.isTrusted)return;clearInterval(roll);const zieh=()=>document.body.classList.contains('zieht'),g=zieh()&&$('.hz-gr');if(!g||g.scrollHeight<=g.clientHeight)return;
 const r=g.getBoundingClientRect(),x=e.clientX,y=e.clientY,v=x<r.left||x>r.right?0:Math.abs(y-r.top-12)<28?-7:Math.abs(y-r.bottom+12)<28?7:0;
 if(v)roll=setInterval(()=>{const a=g.scrollTop;if(zieh())g.scrollTop+=v;if(g.scrollTop===a){clearInterval(roll);return}document.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y,pointerId:e.pointerId,pointerType:e.pointerType}))},16)});
P.drop('hzzeit',(id,w)=>{if(minZ(w)!==null)plane([id],tagZ(),{pt:w})});
/* Nächste freie halbe Stunde */
const luecke=D=>{const l=blockL(D),ende=opt('zeitbloecke.bis')*60;let a=Math.max(opt('zeitbloecke.von')*60,D===today()?Math.ceil(jetztM()/30)*30:9*60);for(let i=0;i<48&&a<ende;i++,a+=30)if(!l.some(z=>z.a<a+30&&z.b>a))return zMin(a);return'09:00'};
async function blockForm(id,D,pt=''){const x=it(id);if(!x)return;const r=restH(x),w=await P.form({title:'Zeitblock',text:x.t,values:{d:D,pt:pt||x.pd===D&&x.pt||luecke(D),h:x.pd===D&&x.ph||r||x.h||''},fields:[{id:'d',name:'Tag',type:'date',pflicht:true},{id:'pt',name:'Beginn um',type:'time',help:'Leer nimmt die Uhrzeit wieder heraus.'},{id:'h',name:'Dauer',type:'num',unit:'h',min:0,max:16,step:.25,help:x.h?'Weicht sie von der Schätzung ab, gilt sie nur für diesen Tag.':'Wird als Schätzung gespeichert.'}]}),y=it(id);
 if(w&&y)patch(id,{pd:w.d,pt:w.pt,h:y.h||w.h,ph:y.h&&w.h&&Math.abs(w.h-restH(y))>.01?w.h:''},w.pt?`Eingeplant: ${tagName(w.d)} um ${w.pt} Uhr`:'Uhrzeit entfernt')}
act('hz.bform',b=>{const x=it(b.dataset.id);if(x)blockForm(x.id,x.pd)});
let bnB=null;
act('hz.bneu',b=>{const D=okD(b.dataset.d)||today(),w=b.dataset.w,l=[...satz(D).plan,...satz(D).faellig].filter(x=>!(x.pd===D&&x.pt));bnB=blatt({title:`Was um ${+w.slice(0,2)} Uhr?`,cls:'menue',onClose:b=>{if(bnB===b)bnB=null},html:h`${l.length?l.map(x=>h`<button type="button" class="mz hz-mz" data-act="hz.bnimm" data-id="${x.id}" style="${P.col(x)}"><b>${x.t}</b><small>${root(x).t}${x.h?', '+std(restH(x)||x.h):''}</small></button>`):h`<p class="mut mb">Alle Schritte dieses Tages haben schon eine Uhrzeit.</p>`}<button type="button" class="b mt" data-act="hz.bmehr">Anderen Schritt wählen</button>`});bnB.z={D,w}});
act('hz.bnimm',b=>{const{D,w}=bnB.z,id=b.dataset.id;bnB.close();plane([id],D,{pt:w})});
act('hz.bmehr',async()=>{const{D,w}=bnB.z;bnB.close();const r=await P.pick({title:`Was um ${+w.slice(0,2)} Uhr?`,filter:x=>dran(x)});if(r?.length)plane([r[0]],D,{pt:w})});

/* ==================== Woche ==================== */
let woA='',woQ='',woAlle=false;const woM=()=>montag(okD(woA)||today());
act('hz.wschieb',b=>{const m=addD(woM(),7*+b.dataset.n);woA=m===montag(today())?'':m;later()});act('hz.wjetzt',()=>{woA='';later()});act('hz.walle',()=>{woAlle=!woAlle;later()});
/* Was an einem Tag nicht hineinpasst, läuft in die nächsten Tage weiter */
const fluss=bis=>memo('hz-fl'+bis,()=>{const m=new Map();let r=0;for(let D=today(),i=0;D<=bis&&i<150;i++,D=addD(D,1)){const l=lastAm(D),w=l.offen+r-Math.max(0,l.da-l.getan),raus=w>.05?w:0;m.set(D,{rein:r,raus});r=raus}return m});
const woKlein=(x,D)=>{const r=[];if(x.h)r.push(std(x.pd===D&&x.ph?x.ph:restH(x)||x.h));else r.push('ohne Schätzung');if(x.pt&&on('zeitbloecke')&&x.pd===D)r.unshift(x.pt);if(x.e)r.push(x.e<today()?h`<span class="hz-ue">${frist(x)}</span>`:x.e===D?'an dem Tag fällig':frist(x));return h`<small class="hz-m">${r.map(z=>typeof z==='string'?h`<span>${z}</span>`:z)}</small>`};
const woKarte=(x,D='')=>h`<div class="hz-wc${x.st==='fertig'?' done':''}" style="${P.col(x)}"${offen(x)?h` data-zieh="hztag" data-id="${x.id}"`:''}>${P.box(x)}<span class="rt">${P.tit(x,'woche')}${woKlein(x,D)}</span>${offen(x)?h`<button type="button" class="hz-k kal" data-act="hz.wann" data-id="${x.id}" data-k="hw${x.id}"${P.dis()} aria-label="Tag wählen: ${x.t}" data-tip="Tag wählen"></button>`:''}</div>`;
/* mit: was von übervollen Tagen davor hier noch hineinpasst. Rot wird nur der Tag, der selbst zu voll ist. */
const woTag=(D,bis)=>{const T=today(),s=satz(D),l=lastAm(D),war=D<T,mit=war?0:Math.max(0,Math.min(fluss(bis).get(D)?.rein||0,l.da-l.summe)),H=l.summe+mit,zu=l.summe-l.da,gr=stdGrund(D),li=[...s.plan,...s.faellig],offenW=!war&&zu>.05;
 return h`<section class="hz-wt${D===T?' heute':''}${war?' war':''}"${war?'':h` data-ablage="hztag" data-w="${D}"`} aria-label="${fDl(D)}"><div class="hz-wk"><h3>${WT[wtag(D)]} <span>${fDk(D)}${D===T?', heute':''}</span></h3><span class="hz-wz${offenW&&l.da?' late':''}" data-tip="${std(l.offen)} offen${l.getan?`, ${std(l.getan)} erledigt oder erfasst`:''}${mit?`, ${std(mit)} von den Tagen davor`:''}\n${std(l.da)} stehen dir zur Verfügung${gr?` (${gr})`:''}">${war?(l.getan?std(l.getan):''):l.da?`${fN(H)} von ${std(l.da)}`:gr||'keine Stunden'}</span></div>
 ${war?'':P.chart.meter(l.da?H/l.da*100:H>.01?999:0,{color:offenW?'var(--warn)':'var(--act)',name:'Belegt:'})}${mit>=.05?h`<p class="mut hz-wv">davon ${std(mit)} von den Tagen davor</p>`:''}
 ${war?(li.length?h`<p class="mut">${pl(li.length,'Schritt','Schritte')} offen geblieben</p>`:''):li.map(x=>woKarte(x,D))}${s.fertig.length?h`<details class="hz-kl" data-auf="hz-wf${war?1:0}"${P.auf('hz-wf'+(war?1:0),false)}><summary>${s.fertig.length} erledigt</summary>${s.fertig.map(x=>woKarte(x,D))}</details>`:''}${war?(li.length||s.fertig.length?'':h`<p class="mut">Nichts festgehalten</p>`):h`<button type="button" class="hz-wp" data-act="hz.dazu" data-w="${D}"${P.dis()} aria-label="Schritt für ${fDl(D)} hinzufügen">Schritt hinzufügen</button>`}</section>`};
const woVorrat=mo=>{const T=today(),bis=addD(mo,6),s=satz(T),q=woQ.trim().toLowerCase(),dr=[...s.rest,...s.spaet].filter(x=>dzPasst(x,q)),im=new Set(dr.map(x=>x.id)),we=rang().filter(x=>!im.has(x.id)&&!(x.pd>=T)&&!(x.pd&&x.pd<T)&&!(x.e&&x.e>=(mo<T?T:mo)&&x.e<=bis)&&dzPasst(x,q)),n1=woAlle||q?60:6,n2=woAlle||q?60:10;
 return h`${dr.length?h`<h4>Liegen geblieben oder überfällig <span>${dr.length}</span></h4>${dr.slice(0,n1).map(x=>woKarte(x))}`:''}${we.length?h`<h4>Als Nächstes möglich <span>${we.length}</span></h4>${we.slice(0,n2).map(x=>woKarte(x))}`:''}${!dr.length&&!we.length?h`<p class="mut">${q?'Nichts gefunden.':'Alles Offene hat einen Tag oder ist noch nicht dran.'}</p>`:''}${!q&&(dr.length>n1||we.length>n2||woAlle)?h`<button type="button" class="b klein mt" data-act="hz.walle">${woAlle?'Weniger zeigen':'Mehr zeigen'}</button>`:''}`};
inp('hz.wq',e=>{woQ=e.value;P.set($('#hz-vr'),woVorrat(woM()))});
view({id:'woche',fn:'woche',gr:'heute',name:'Woche',html(){
 const mo=woM(),bis=addD(mo,6),T=today(),tage=Array.from({length:7},(_,i)=>addD(mo,i)),n=diffD(montag(T),mo)/7,L=tage.map(lastAm),H=sum(L,l=>l.summe),da=sum(L,l=>l.da),ohne=sum(L,l=>l.ohne.length),raus=bis>=T?fluss(bis).get(bis)?.raus||0:0,zu=H-da;
 if(!P.steps().length)return P.empty('Hier verteilst du Schritte auf die Tage. Lege zuerst ein Ziel mit Schritten an.',h`<button type="button" class="b pri" data-act="${P.items().length?'hz.neu':'hz.erstes'}">${P.items().length?'Schritt anlegen':'Erstes Ziel anlegen'}</button>`);
 return h`<div class="kopf hz-kopf"><div class="hz-tk">${pf('hz.wschieb',-1,'Eine Woche zurück')}<h2>${n===0?'Diese Woche':n===1?'Nächste Woche':n===-1?'Letzte Woche':'Woche '+(+P.kw(mo).slice(6))} <span>${+mo.slice(8)}.${mo.slice(5,7)===bis.slice(5,7)?'':' '+MON[+mo.slice(5,7)-1]} bis ${+bis.slice(8)}. ${MON[+bis.slice(5,7)-1]}${bis.slice(0,4)===T.slice(0,4)?'':' '+bis.slice(0,4)}</span></h2>${pf('hz.wschieb',1,'Eine Woche vor')}${n?h`<button type="button" class="b klein" data-act="hz.wjetzt">Diese Woche</button>`:''}</div></div>
 <div class="hz-wo"><div class="hz-wg"><section class="hz-wt ganz"><div class="hz-wk"><h3>Ganze Woche</h3><span class="hz-wz${zu>.05?' late':''}">${fN(H)} von ${std(da)}</span></div>${P.chart.meter(da?H/da*100:H?999:0,{color:zu>.05?'var(--warn)':'var(--act)',name:'Belegt:'})}
 <p class="mut">${zu>.05?`${std(zu)} mehr, als du Zeit hast.`:raus>.05?`${std(raus)} passen bis Sonntag nicht mehr hinein.`:bis<T?`${std(H)} erledigt oder erfasst.`:`${std(-zu)} sind noch frei.`}${ohne?` ${pl(ohne,'Schritt','Schritte')} ohne Schätzung.`:''}</p>${bis<T?'':h`<button type="button" class="b klein pri" data-act="hz.fuell"${P.dis()}>Woche automatisch füllen</button>`}${on('kapazitaet')?h`<button type="button" class="hz-tx" data-act="hz.std">Stunden anpassen</button>`:''}</section>${phone()&&n===0&&tage[0]<T?h`<details class="hz-kl hz-wvt" data-auf="hz-wvt"${P.auf('hz-wvt')}><summary>${pl(wtag(T),'vergangener Tag','vergangene Tage')}</summary>${tage.filter(D=>D<T).map(D=>woTag(D,bis))}</details>${tage.filter(D=>D>=T).map(D=>woTag(D,bis))}`:tage.map(D=>woTag(D,bis))}</div>
 <aside class="hz-vr" data-ablage="hztag" data-w="" aria-label="Vorrat"><h3>Vorrat</h3><p class="mut">Schritte ohne festen Tag. ${phone()?'Tippe auf den Kalender, um einen Tag zu wählen.':'Zieh sie auf einen Tag oder wähle ihn über den Kalender.'}</p><input class="f" type="search" id="hz-wq" placeholder="Vorrat durchsuchen" aria-label="Vorrat durchsuchen" value="${woQ}" data-inp="hz.wq"><div id="hz-vr">${woVorrat(mo)}</div></aside></div>`}});
P.drop('hztag',(id,w)=>plane([id],okD(w)));

/* ---- Woche füllen ---- Zuerst Fälliges und Liegengebliebenes nach Wert, dann die Reihenfolge aus „Als Nächstes“. Jeder Schritt kommt auf den ersten Tag, an dem er hineinpasst; große laufen über mehrere Tage.
   Gerechnet wird wie in der Wochenansicht: Fälliges ohne Plantag belegt seinen Tag (vor), bis es einen besseren bekommt, Überhang läuft weiter. So passt die Woche auch nach dem Übernehmen.
   Ganz vorn steht, was an seinem Tag nicht unterkommt: Es braucht die Zeit davor. Am Abend zählt für heute nur, was bis zum Ende des Tages (Zeitblöcke, sonst 22 Uhr) noch bleibt. */
function fuelle(mo){
 const T=today(),von=mo<T?T:mo,bis=addD(mo,6),luft=1-opt('woche.luft')/100,ann=opt('woche.annahme'),r={tage:[],block:[],warte:[],gross:[],eng:[],frei:0,abend:0,spaet:false},ende=opt('zeitbloecke.bis'),bleibt=Math.max(0,ende-jetztM()/60);if(bis<T)return r;
 const braucht=x=>x.h?Math.max(.25,restH(x)):ann,al=[],vor=new Map(),ab0=addD(von,-120);
 for(let D=ab0>T?ab0:T,i=0;D<=bis&&i<130;i++,D=addD(D,1)){const l=lastAm(D),s=satz(D),t={D,da:l.da,last:l.getan+sum(s.plan,x=>bedarf(x,D)||(x.h?0:ann))+sum(s.faellig,braucht),frei:0,neu:[],rest:D===T?bleibt:24};al.push(t);for(const x of s.faellig)vor.set(x.id,t)}
 const tage=r.tage=al.filter(t=>t.D>=von),rechne=()=>{let ue=0;for(const t of al){const soll=t.last+ue;ue=Math.max(0,soll-t.da);t.voll=soll>t.da*luft+.01;t.frei=Math.max(0,Math.min(t.da*luft-soll,t.rest))}r.frei=sum(tage,t=>t.frei)};rechne();if(von===T){r.spaet=bleibt<.25;if(!r.spaet&&tage[0].frei>=bleibt)r.abend=ende}
 const pos=new Map(rang().map((x,i)=>[x.id,i])),kand=[];for(const x of P.open()){if(x.pd>=T||x.s>bis)continue;const muss=!!x.e&&x.e<=bis||!!x.pd;if(wartet(x)){if(muss)r.warte.push(x);continue}if(blockiert(x)){if(muss)r.block.push(x);continue}const fest=x.e>=von&&x.e<=bis;kand.push({x,muss,fest,vorn:fest&&!!vor.get(x.id)?.voll,w:P.s.wert(x),n:braucht(x),ohne:!x.h})}
 kand.sort((a,b)=>+b.vorn-+a.vorn||+b.muss-+a.muss||(a.vorn?a.x.e.localeCompare(b.x.e)||b.w-a.w:a.muss?b.w-a.w||nachE(a.x,b.x):(pos.get(a.x.id)??1e6)-(pos.get(b.x.id)??1e6)));
 /* Zu Großes wird genannt: alles, was fällig ist, sonst die drei besten */
 let gr=0;for(const z of kand.slice(0,200)){const x=z.x,v=vor.get(x.id);if(!v&&r.frei<.25)continue;if(v){v.last-=z.n;rechne()}
  const ab=x.s>von?x.s:von,end=z.fest?x.e:bis,ok=tage.filter(t=>t.D>=ab&&t.D<=end),geht=f=>f>=Math.max(.25,z.n-.25)-1e-6,j=ok.findIndex(t=>t.frei>=.25-1e-6);
  let i=ok.findIndex(t=>geht(t.frei));if(i<0&&geht(sum(ok,t=>t.frei)))i=j;
  if(i<0){if(v)v.last+=z.n;if(j>=0&&(z.muss?r.gross.length<8:++gr<4))r.gross.push({...z,D:ok[j].D});else if(z.fest)r.eng.push(x)}
  else{ok[i].neu.push(z);let m=z.n;for(let k=i;k<ok.length&&m>0;k++){const n=Math.min(m,ok[k].frei);ok[k].last+=n;ok[k].rest-=n;m-=n}}
  rechne()}
 return r}
const fuGrund=(z,mo)=>{const x=z.x,T=today();return[x.e&&x.e<T?frist(x):x.e&&x.e<=addD(mo,6)?'fällig am '+fDw(x.e):x.pd&&x.pd<T?`war eingeplant für ${tagName(x.pd)}`:`weit oben in „${P.s.naechsteName()}“`+(x.e?', '+frist(x):''),z.ohne?`ohne Schätzung, angenommen ${std(z.n)}`:std(z.n)].filter(Boolean).join(', ')};
let fuB=null;
const fuHtml=()=>{const{mo,f,aus,dazu}=fuB.z,n=f.tage.reduce((a,t)=>a+t.neu.filter(z=>!aus.has(z.x.id)).length,0)+dazu.size,H=sum(f.tage,t=>sum(t.neu.filter(z=>!aus.has(z.x.id)),z=>z.n))+sum(f.gross.filter(z=>dazu.has(z.x.id)),z=>z.n),ze=(z,an,a)=>h`<label class="pz" style="${P.col(z.x)}"><input type="checkbox" value="${z.x.id}" data-chg="${a}"${an?h` checked`:''}><span class="pt"></span><span>${z.x.t}<small>${root(z.x).t}, ${fuGrund(z,mo)}</small></span></label>`,na=(t,l)=>l.length?h`<p class="mut mt">${t}: ${l.slice(0,6).map(x=>x.t).join(', ')}${l.length>6?` und ${l.length-6} weitere`:''}.</p>`:'';
 const gibt=f.tage.some(t=>t.neu.length);return h`<p class="mut mb">${gibt?`Vorschlag für ${std(H)}. Zuerst kommt, was fällig ist, danach die Reihenfolge aus „${P.s.naechsteName()}“. ${opt('woche.luft')?fP(opt('woche.luft'))+' deiner Zeit bleiben frei. ':''}${f.spaet?'Für heute ist es zu spät. ':f.abend?`Heute zählt nur noch die Zeit bis ${f.abend} Uhr. `:''}Schon Eingeplantes bleibt, wo es ist.`:f.spaet&&f.tage.length===1?'In dieser Woche bleibt keine Zeit mehr.':f.frei<.25?'Die Woche ist schon voll. Verschiebe etwas oder passe deine Stunden an.':'Es gibt gerade keinen Schritt, der in die freien Stunden passt.'}</p>
 ${f.tage.filter(t=>t.neu.length).map(t=>h`<h3 class="hz-fd">${fDl(t.D)}${stdGrund(t.D)?h` <span>${stdGrund(t.D)}</span>`:''}</h3>${t.neu.map(z=>ze(z,!aus.has(z.x.id),'hz.fuw'))}`)}
 ${f.gross.length?h`<h3 class="hz-fd">Passt nicht ganz hinein</h3><p class="mut">Angehakt beginnen sie an dem genannten Tag und laufen in die Tage danach weiter.</p>${f.gross.map(z=>h`<div class="hz-fg">${ze(z,dazu.has(z.x.id),'hz.fug')}<span class="mut">${fDw(z.D)}</span></div>`)}`:''}
 ${na('Kein freier Platz vor dem Termin',f.eng)}${na('Ausgelassen, weil erst etwas anderes fertig werden muss',f.block)}${na('Ausgelassen, weil du auf jemanden wartest',f.warte)}
 <div class="hz-ofuss">${gibt||f.gross.length?h`<button type="button" class="b pri" data-act="hz.fuok"${n?'':h` disabled`}>${n?pl(n,'Schritt','Schritte')+' einplanen':'Einplanen'}</button><button type="button" class="b" data-act="blatt.zu">Abbrechen</button>`:h`<button type="button" class="b pri" data-act="hz.funa">Nächste Woche füllen</button>${on('kapazitaet')?h`<button type="button" class="b" data-act="hz.fustd">Stunden anpassen</button>`:''}<button type="button" class="b" data-act="blatt.zu">Schließen</button>`}</div>`};
act('hz.fustd',b=>{b.closest('dialog').close();act_('hz.std')});act('hz.funa',b=>{const mo=addD(fuB.z.mo,7);b.closest('dialog').close();fuelleS(mo)});
function fuelleS(mo){fuB=blatt({title:mo===montag(today())?'Diese Woche füllen':`Woche ab ${fDk(mo)} füllen`,wide:true,html:'',onClose:b=>{if(fuB===b)fuB=null}});fuB.z={mo,f:fuelle(mo),aus:new Set(),dazu:new Set()};P.set($('.bi',fuB.el),fuHtml())}
act('hz.fuell',b=>{b.closest('dialog')?.close();fuelleS(S.v==='woche'?woM():montag(today()))});
const fuNeu=()=>{const i=$('.bi',fuB.el),y=i.scrollTop,z=P.fokus(i);P.set(i,fuHtml());i.scrollTop=y;z()};
chg('hz.fuw',e=>{const a=fuB.z.aus;e.checked?a.delete(e.value):a.add(e.value);fuNeu()});chg('hz.fug',e=>{const a=fuB.z.dazu;e.checked?a.add(e.value):a.delete(e.value);fuNeu()});
act('hz.fuok',()=>{const{f,aus,dazu}=fuB.z,ops=[];for(const t of f.tage)for(const z of t.neu){const x=it(z.x.id);if(x&&offen(x)&&!aus.has(x.id))ops.push(planOp(x,t.D))}for(const z of f.gross){const x=it(z.x.id);if(x&&offen(x)&&dazu.has(x.id))ops.push(planOp(x,z.D))}fuB.close();if(ops.length)save(ops,`${pl(ops.length,'Schritt','Schritte')} eingeplant`)});

/* ==================== Zeitbericht ==================== */
let zA='',zMehr=false;const zPer=()=>['w','m','j'].includes(S.hzZP)?S.hzZP:'w';
act('hz.zper',b=>{S.hzZP=b.dataset.w;zA='';zMehr=false;keep();later()});act('hz.zmehr',()=>{zMehr=!zMehr;later()});act('hz.zjetzt',()=>{zA='';later()});
act('hz.zschieb',b=>{const per=zPer(),a=P.zr(per,okD(zA)||today()).von,n=+b.dataset.n;zA=per==='w'?addD(a,7*n):P.addM(a,per==='m'?n:12*n);zMehr=false;later()});
const FARBE=id=>{const x=it(id);return x?P.chart.color(area(x)):'var(--mut)'};
const zTitel=(per,z)=>per==='w'?`${+z.von.slice(8)}.${+z.von.slice(5,7)}. bis ${fD(z.bis)}`:per==='m'?P.fMon(z.von):z.von.slice(0,4);
/* Schätzung und Wirklichkeit: erledigte Schritte des Zeitraums, für die es beides gibt */
const zVergl=z=>{let h1=0,m=0,n=0;for(const x of P.steps())if(x.st==='fertig'&&x.d>=z.von&&x.d<=z.bis&&x.h){const t=minuten(x.id);if(t){n++;h1+=x.h;m+=t}}return n?{n,h:h1,m}:null};
/* Die letzten sechs Wochen zum Vergleich, sobald es in einer früheren schon Zeit gibt */
act('hz.zwoche',b=>{const D=okD(b.dataset.w);zA=D===montag(today())?'':D;zMehr=false;later()});
const zWochen=mo=>{const tage=D=>Array.from({length:7},(_,i)=>addD(D,i)),l=Array.from({length:6},(_,i)=>addD(mo,-7*i)).map(D=>({D,bis:addD(D,6),m:minuten(null,D,addD(D,6)),da:sum(tage(D),t=>P.s.stundenAm(t))}));while(l.length&&!l[l.length-1].m)l.pop();
 return l.length<2?'':h`<h3 class="mt">Letzte Wochen</h3>${l.map(z=>h`<button type="button" class="hz-wr" data-act="hz.zwoche" data-w="${z.D}" data-k="zw${z.D}"${z.D===mo?h` aria-current="true"`:''}><span>${fDk(z.D)} bis ${fDk(z.bis)}</span>${P.chart.meter(z.da?z.m/60/z.da*100:z.m?100:0,{name:'Erfasst:'})}<b>${fMin(z.m)}${z.da>.05?` von ${std(z.da)}`:''}</b></button>`)}`};
view({id:'zeiten',fn:'zeiten',gr:'heute',name:'Zeitbericht',html(){
 const T=today(),l=zeitListe(),nach=h`<button type="button" class="b klein" data-act="hz.nach"${P.dis()}>Zeit nachtragen</button>`;
 if(!l.length)return h`${P.empty('Noch ist keine Zeit erfasst. Starte sie in „Heute“ mit dem Knopf neben einem Schritt oder trag sie von Hand nach.',h`<div class="row"><button type="button" class="b pri" data-v="heute"${on('heute')?'':h` hidden`}>Zu Heute</button>${nach}</div>`)}`;
 const per=zPer(),z=P.zr(per,okD(zA)||T),im=l.filter(e=>e.d>=z.von&&e.d<=z.bis),ges=sum(im,e=>e.m),tage=new Set(im.map(e=>e.d)).size,bis=z.bis<T?z.bis:T,ist=T>=z.von&&T<=z.bis;
 let da=0;for(let D=z.von,i=0;D<=bis&&i<400;i++,D=addD(D,1))da+=P.s.stundenAm(D);
 const xs=per==='j'?MON.map((_,i)=>z.von.slice(0,5)+p2(i+1)):Array.from({length:z.tage},(_,i)=>addD(z.von,i)),idx=new Map(xs.map((k,i)=>[k,i])),je=new Map(),ziel=new Map();
 for(const e of im){const x=it(e.id),b=x?area(x):'',i=idx.get(per==='j'?e.d.slice(0,7):e.d);if(!je.has(b))je.set(b,xs.map(()=>0));je.get(b)[i]+=e.m/60;const g=x?root(x).id:'';ziel.set(g,(ziel.get(g)||0)+e.m)}
 const series=[...Object.keys(AREA),''].filter(b=>je.has(b)).map(b=>({name:b?AREA[b]:'Gelöschte Schritte',color:b?P.chart.color(b):'var(--mut)',v:je.get(b)})),vg=zVergl(z),zeigL=zMehr?im.slice(0,600):im.slice(0,14);let tag='';
 return h`<div class="kopf hz-kopf"><div class="hz-tk">${pf('hz.zschieb',-1,'Zeitraum zurück')}<h2>Zeitbericht <span>${zTitel(per,z)}</span></h2>${pf('hz.zschieb',1,'Zeitraum vor')}${ist?'':h`<button type="button" class="b klein" data-act="hz.zjetzt">Zu heute</button>`}</div><div class="row">${P.seg('hz.zper',{w:'Woche',m:'Monat',j:'Jahr'},per,'Zeitraum')}${nach}</div></div>
 <div class="kzn">${P.stat({name:'Erfasst',wert:stdMin(ges)+' h',zusatz:tage?`an ${pl(tage,'Tag','Tagen')}`:'in diesem Zeitraum'})}${tage?P.stat({name:'Im Schnitt',wert:fMin(ges/tage),zusatz:'je Tag mit erfasster Zeit'}):''}${da>.05?P.stat({name:'Von deinen Stunden',wert:fP(ges/60/da*100),zusatz:`${std(da)}${ist?' bis heute':''}`,tip:'Erfasste Zeit geteilt durch die Stunden, die du für den Plan vorgesehen hast.'}):''}${vg?P.stat({name:'Gebraucht statt geschätzt',wert:`${stdMin(vg.m)} statt ${std(vg.h)}`,zusatz:pl(vg.n,'erledigter Schritt','erledigte Schritte'),tip:'Nur erledigte Schritte mit Schätzung und erfasster Zeit.'}):''}</div>
 ${im.length?h`<div class="hz-zg"><section>${P.chart.cols({id:'hz-z'+per,x:xs.map(k=>per==='j'?MON[+k.slice(5)-1].slice(0,3):per==='w'?fDw(k):String(+k.slice(8))),series,fmt:v=>fMin(v*60),y:v=>fN(v)+' h',label:'Erfasste Stunden nach Bereich',kopf:per==='j'?'Monat':'Tag'})}${per==='w'?zWochen(z.von):''}</section>
 <section><h3 class="mb">Nach Bereich</h3>${P.chart.rank(series.map(q=>({name:q.name,v:sum(q.v),color:q.color,text:`${fMin(sum(q.v)*60)}, ${fP(sum(q.v)*60/ges*100)}`})).sort((a,b)=>b.v-a.v))}<h3 class="mt mb">Nach Ziel</h3>${P.chart.rank([...ziel].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([id,m])=>({name:id?it(id).t:'Gelöschte Schritte',ed:id||undefined,v:m,color:FARBE(id),text:fMin(m)})))}</section></div>
 <section class="hz-ab"><div class="hz-ah"><h3>Einträge</h3><span class="mut">Zum Ändern antippen</span></div>${zeigL.map(e=>{const x=it(e.id),neu=e.d!==tag;tag=e.d;return h`${neu?h`<h4 class="hz-zd">${fDl(e.d)} <span>${fMin(minuten(null,e.d,e.d))}</span></h4>`:''}<button type="button" class="hz-ze" data-act="hz.korr" data-id="${e.id}" data-d="${e.d}" data-k="ze${e.id}${e.d}"${x?h` style="${P.col(x)}"`:''}${P.dis()}><span class="pt"></span><span class="rt">${x?x.t:'Gelöschter Schritt'}${x&&x.p?h`<small>${anc(x).map(a=>a.t).reverse().join(', ')}</small>`:''}</span><b>${fMin(e.m)}</b></button>`})}${im.length>14?h`<button type="button" class="b klein mt" data-act="hz.zmehr">${zMehr?'Weniger zeigen':`Alle ${im.length} Einträge zeigen`}</button>`:''}</section>`:h`<p class="mut">In diesem Zeitraum ist keine Zeit erfasst.</p>`}
 ${laeuft()?h`<p class="mut mt">Die laufende Zeit kommt dazu, sobald du sie stoppst.</p>`:''}`}});

/* ==================== In anderen Ansichten ==================== */
/* Viele Aktionen klappt der Eintrag zusammen, dann steht der Zeitknopf auch hier */
const dlHtml=x=>{const m=minuten(x.id),bl=leer(x),l=bl?zeitListe().filter(e=>e.id===x.id):[],pc=x.h?m/x.h/.6:0,an=laeuft()?.id===x.id,ak=P.rw?P.aktionen(x):[],zk=ak.length>6&&ak.find(a=>a.id==='hz-zeit');
 return h`<h3>Zeit</h3><p>${m?`${fMin(m)} erfasst`:'Noch keine Zeit erfasst'}${bl&&x.h?`, geschätzt ${std(x.h)}`:bl&&m?', ohne Schätzung':''}.${an?' Die Zeit läuft gerade.':''}${m&&bl&&x.h?` ${m>x.h*60?`${fMin(m-x.h*60)} mehr als geschätzt.`:`${fMin(x.h*60-m)} übrig.`}`:''}</p>${m&&bl&&x.h?P.chart.meter(pc,{color:pc>100?'var(--warn)':P.chart.color(area(x)),name:'Anteil der Schätzung:'}):''}
 ${bl?h`<div class="row">${zk?h`<button type="button" class="b klein" data-act="aktion" data-id="${x.id}" data-w="hz-zeit">${zk.name}</button>`:''}${l.slice(0,3).map(e=>h`<button type="button" class="b klein" data-act="hz.korr" data-id="${x.id}" data-d="${e.d}"${P.dis()}>${tagName(e.d)}: ${fMin(e.m)}</button>`)}<button type="button" class="b klein" data-act="hz.nach" data-id="${x.id}"${P.dis()}>Zeit nachtragen</button></div>`:''}`};
P.slot('dialog','timer',x=>leer(x)&&x.p||minuten(x.id)?h`<section class="hz-dl" data-hz-dl="${x.id}">${dlHtml(x)}</section>`:'');
/* Der Eintrag bleibt offen, während die Zeit in einem zweiten Fenster geändert wird */
P.hook('draw','timer',()=>{const e=$('#ed[open] [data-hz-dl]'),x=e&&it(e.dataset.hzDl);if(x)P.set(e,dlHtml(x))});
P.slot('ziel','timer',x=>{const m=minuten(x.id);if(!m)return'';const w=minuten(x.id,addD(today(),-6),today());return h`<p class="note hz-zi">Erfasste Zeit: ${fMin(m)}${w?`, davon ${fMin(w)} in den letzten 7 Tagen`:''}.</p>`});
P.slot('uebersicht','zeiten',()=>{const T=today(),mo=montag(T),v=Array.from({length:7},(_,i)=>minuten(null,addD(mo,i),addD(mo,i))),m=sum(v);if(!zeitListe().length)return'';return h`<section class="tafel"><h3>Zeit diese Woche</h3><p><b>${fMin(m)}</b> <span class="mut">von ${std(sum(v.map((_,i)=>P.s.stundenAm(addD(mo,i)))))}</span></p><div class="hz-7" role="img" aria-label="${v.map((n,i)=>WT[i]+' '+fMin(n)).join(', ')}">${v.map((n,i)=>h`<span data-tip="${fDw(addD(mo,i))}: ${fMin(n)}"><i style="height:${Math.round(n/Math.max(60,...v)*100)}%"></i><small>${WT[i]}</small></span>`)}</div><button type="button" class="b klein mt" data-v="zeiten">Zeitbericht öffnen</button></section>`});

/* Energie in der Filterzeile */
P.filter({fn:'energie',id:'hz-en',html:()=>h`<select class="f" data-chg="hz.enf" data-k="enf" aria-label="Energie">${Object.entries({'':'Jede Energie',1:'Niedrige Energie',2:'Mittlere Energie',3:'Hohe Energie',0:'Ohne Angabe'}).sort((a,b)=>a[0]===''?-1:b[0]===''?1:0).map(([k,t])=>h`<option value="${k}"${String(S.hzEnF??'')===k?h` selected`:''}>${t}</option>`)}</select>`,test:x=>{const f=String(S.hzEnF??'');return f===''||leer(x)&&!!x.p&&(f==='0'?!x.en:String(x.en||'')===f)}});
chg('hz.enf',e=>{S.hzEnF=e.value;keep();later()});
P.badge('energie',(x,wo)=>enN(x)&&offen(x)&&!['heute','knapp','woche'].includes(wo)?h`<span class="mk">Energie ${enN(x)}</span>`:'');

/* Befehle */
P.cmd({fn:'heute',name:'Überfälliges ordnen',run:()=>act_('hz.ordnen')});
P.cmd({fn:'heute',name:'Schritt für heute aussuchen',run:()=>act_('hz.dazu')});
P.cmd({fn:'woche',name:'Woche automatisch füllen',run:()=>fuelleS(S.v==='woche'?woM():montag(today()))});
P.cmd({fn:'kapazitaet',name:'Stunden je Wochentag einstellen',run:()=>act_('hz.std')});
P.cmd({fn:'timer',name:'Zeit stoppen',run:()=>laeuft()?stoppe():P.toast('Es läuft keine Zeit.')});
P.cmd({fn:'timer',name:'Zeit nachtragen',run:()=>nachtrag('')});
P.cmd({fn:'fokus',name:'Fokus öffnen',run:()=>{const l=laeuft(),x=l&&it(l.id)||tagFolge()[0]||rang()[0];x?fokus(x.id):P.toast('Es gibt keinen offenen Schritt.')}});
P.cmd({fn:'passtjetzt',name:'Was passt gerade?',run:()=>act_('hz.passt')});P.cmd({fn:'zufall',name:'Zufallsschritt ziehen',run:()=>act_('hz.zufall')});
P.cmd({fn:'tagesstart',name:'Tag planen',run:()=>act_('hz.start')});P.cmd({fn:'feierabend',name:'Tag abschließen',run:()=>act_('hz.abend')});
/* Vorschläge für den Optimierer */
P.hint({fn:'woche',id:'hz-woche',run:()=>{const mo=montag(today()),f=fuelle(mo),n=f.tage.reduce((a,t)=>a+t.neu.length,0);return n?[{id:'hz-woche-'+mo,art:'Wochenplan',titel:'In dieser Woche ist noch Platz',text:`${pl(n,'Schritt passt','Schritte passen')} in deine freien Stunden. Du siehst vorher, welche.`,gewinn:45,label:'',go:()=>{P.go('woche');fuelleS(mo)}}]:[]}});
P.hint({fn:'heute',id:'hz-schaetz',run:()=>{const l=[...satz(today()).plan,...satz(today()).faellig].filter(x=>!x.h);return l.length?[{id:'hz-schaetz-'+today(),art:'Schätzung',titel:`${pl(l.length,'Schritt','Schritte')} für heute ohne Schätzung`,text:'Mit einer groben Schätzung siehst du, ob der Tag reicht.',gewinn:35,label:'',go:()=>schaetze(l)}]:[]}});

P.mod.heute={starte,stoppe,lauf,phase,stuecke,verteile,dauer,folge,naechster,rcText,plane,tagWahl,satz,lastAm,fuelle,fokus,blockL,stdAm,feiertag,ostern,minuten,buche,passen,ziehe,topL,vorschlaege,rang,nachtrag,teilen,toene:()=>tonL.length,ich,RC};
}
