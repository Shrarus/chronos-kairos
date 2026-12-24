'use strict';
/* Messen: Tages-, Wochen-, Monats- und Gesamtziele mit Zielleiste, Serien, Stärke und Verlauf.
   Messziel  m/<id>            {t, per:'d|w|m|g', ty:'ja|n|min', so, mi Minimum, ri:'max'?, un, wd:'12345' Wochentage, iv alle n Tage, au, g, b, s, e, sch, ord, st:'aus'?}
                               Gesamtziele (per g) dazu {a0 Anfangsstand, art:'stand'?}
   Tageswert l/<id>/<JJJJ-MM>  {'05':Zahl oder 's' für ausgelassen, 'n05':'Notiz'}
   Pause     o/pause           {von, bis} */
{
const{h,fn,on,opt,rec,recs,save,put,today,addD,addM,diffD,zr,wtag,montag,fN,fMin,fD,fDw,fDk,act,chg,sub,sheet,later,it,area,clamp,memo,okD,num,$,AREA,WT,WTL,MON,p2}=P;
const NAME={d:'Heute',w:'Woche',m:'Monat',g:'Insgesamt'},JE={d:'am Tag',w:'pro Woche',m:'pro Monat',g:'insgesamt'},LANG={d:'Tagesziele',w:'Wochenziele',m:'Monatsziele',g:'Gesamtziele'};
const G='messen';
fn({id:'leiste',gr:G,name:'Zielleiste',text:'Zeigt auf jeder Seite, wie weit du mit deinen Zielen für heute, diese Woche und diesen Monat bist.',from:'Streaks, Loop Habit Tracker',std:true,lean:true,needs:['messziele'],opts:[{id:'stil',name:'Größe am Rechner',type:'wahl',options:{voll:'Mit Namen und Werten',knapp:'Nur Balken und Anzahl'},std:'voll'}]});
fn({id:'messziele',gr:G,name:'Messziele',text:'Eigene Ziele je Tag, Woche oder Monat: abhaken, zählen oder Minuten sammeln, mindestens oder höchstens.',from:'Strides, Habitify, TickTick',std:true,lean:true,view:'messziele'});
fn({id:'gesamtziele',gr:G,name:'Gesamtziele',text:'Eine Menge bis zu einem Datum, zum Beispiel 500 Seiten oder 3.000 €. Mit Soll, Prognose und dem, was am Tag nötig ist.',from:'Strides, Griply, Beeminder',std:true,needs:['messziele']});
fn({id:'autoziele',gr:G,name:'Ziele aus dem Plan',text:'Setzt fällige Schritte und Stunden aus deinem Plan von selbst in die Zielleiste.',from:'Todoist (Tages- und Wochenziel)',std:true,lean:true,needs:['messziele']});
fn({id:'tempo',gr:G,name:'Tempomarke',text:'Markiert in Wochen- und Monatszielen, wo du heute stehen solltest.',from:'Strides, Beeminder',std:true,needs:['messziele']});
fn({id:'bedarf',gr:G,name:'Heute nötig',text:'Rechnet aus, was du heute tun musst, damit das Wochen-, Monats- oder Gesamtziel aufgeht.',from:'Beeminder',std:true,needs:['messziele']});
fn({id:'gestern',gr:G,name:'Gestern nachtragen',text:'Fragt am nächsten Tag kurz nach Tageszielen, bei denen gestern nichts eingetragen wurde.',from:'Habitica',std:true,needs:['messziele']});
fn({id:'serien',gr:G,name:'Serien',text:'Zählt, wie viele Tage, Wochen oder Monate in Folge du ein Ziel erreicht hast.',from:'Streaks, Duolingo',std:true,needs:['messziele'],opts:[{id:'joker',name:'Joker je 30 Tage',type:'num',min:0,max:10,step:1,std:2,text:'So viele verpasste Tage brechen eine Tagesserie nicht. Bei Wochen- und Monatszielen gilt ein Joker je Jahr und eingestelltem Joker.'}]});
fn({id:'minimum',gr:G,name:'Minimum und Ideal',text:'Ein kleines Minimum hält an schweren Tagen die Serie, die Zielleiste misst weiter das volle Ziel.',from:'Nutzerwünschen zu Strides',needs:['messziele','serien']});
fn({id:'staerke',gr:G,name:'Gewohnheitsstärke',text:'Ein Wert von 0 bis 100 Prozent, der mit jeder Erledigung wächst und bei einem Aussetzer nur wenig sinkt.',from:'Loop Habit Tracker',std:true,needs:['messziele']});
fn({id:'puffertage',gr:G,name:'Sicherheitspuffer',text:'Zeigt bei Wochen- und Monatszielen, wie viele Tage du aussetzen kannst, ohne in Rückstand zu geraten.',from:'Beeminder',needs:['messziele']});
fn({id:'messverlauf',gr:G,name:'Verlauf und Muster',text:'Jahreskalender, Erfüllung je Woche und deine stärksten Wochentage.',from:'Loop Habit Tracker, Way of Life',std:true,needs:['messziele'],view:'verlauf'});
fn({id:'messvorschlag',gr:G,name:'Vorschläge',text:'Fertige Messziele zum Übernehmen und Anpassen.',from:'Habitify, Streaks',std:true,needs:['messziele']});
fn({id:'steigern',gr:G,name:'Ziele mitwachsen lassen',text:'Schlägt ein höheres Ziel vor, wenn du es vier Wochen lang schaffst, und ein kleineres, wenn es dauerhaft zu groß ist.',from:'Beeminder (Autodialer)',needs:['messziele'],opts:[{id:'schritt',name:'Erhöhung',type:'num',min:5,max:50,step:5,std:10,unit:'%'}]});
fn({id:'pause',gr:G,name:'Urlaub und Pause',text:'Setzt alle Messziele für einen Zeitraum aus. Serien und Stärke bleiben erhalten.',from:'Habitify, Habitica',needs:['messziele']});
fn({id:'messnotiz',gr:G,name:'Notiz zum Tageswert',text:'Halte zu einem Tag fest, warum es gut oder schlecht lief.',from:'Loop Habit Tracker, Way of Life',needs:['messziele']});

/* ==================== Rechnen ==================== */
const AUTO=[{id:'auto-d',per:'d',t:'Schritte heute',au:'faellig',ty:'n',auto:true},{id:'auto-w',per:'w',t:'Schritte der Woche',au:'faellig',ty:'n',auto:true},{id:'auto-h',per:'w',t:'Stunden der Woche',au:'stunden',ty:'n',un:'h',auto:true},{id:'auto-m',per:'m',t:'Schritte im Monat',au:'faellig',ty:'n',auto:true}];
/* Ohne Einträge gibt es nichts, was von selbst zählt, auch keine Wochenstunden */
const autos=per=>on('autoziele')&&P.items().length?AUTO.filter(m=>m.per===per):[];
const eigene=()=>memo('ms-l',()=>recs('m/').filter(m=>m.t&&Object.hasOwn(NAME,m.per)&&(m.per!=='g'||on('gesamtziele'))).map(m=>({...m,so:+m.so||1})).sort((a,b)=>(a.ord||0)-(b.ord||0)||a.t.localeCompare(b.t,'de')));
const ziel=id=>eigene().find(m=>m.id===id)||AUTO.find(m=>m.id===id);
const bereich=m=>m.g&&it(m.g)?area(it(m.g)):Object.hasOwn(AREA,m.b||'')?m.b:'leben';
const farbe=m=>m.auto?'var(--act)':P.chart.color(bereich(m));
const pausiert=d=>{if(!on('pause'))return false;const p=rec('o/pause');return!!p&&d>=(p.von||'0')&&d<=(p.bis||'9')&&!!(p.von||p.bis)};
const imZeitraum=(m,d)=>(!m.s||d>=m.s)&&(!m.e||d<=m.e);
/* Zählt dieser Tag für das Ziel? */
const gilt=(m,d)=>imZeitraum(m,d)&&!pausiert(d)&&!(m.per==='d'&&(m.iv>1?diffD(m.s||d,d)%m.iv:m.wd&&!String(m.wd).includes(String(wtag(d)+1))));
const inZiel=(x,g)=>x.id===g||P.anc(x).some(a=>a.id===g);
const fertigAm=()=>memo('ms-f',()=>{const r={};for(const x of P.items())if(x.d&&x.st==='fertig'&&P.isLeaf(x))(r[x.d]=r[x.d]||[]).push(x);return r});
/* Tageswert: Zahl, 's' ausgelassen, null nichts eingetragen */
function wert(m,d){
 if(m.au==='schritte')return(fertigAm()[d]||[]).filter(x=>!m.g||inZiel(x,m.g)).length||null;
 if(m.au==='minuten')return P.s.minuten(m.g||null,d,d)||null;
 const v=rec('l/'+m.id+'/'+d.slice(0,7))?.[d.slice(8)];return v===undefined?null:v==='s'?'s':+v||0}
const notiz=(m,d)=>rec('l/'+m.id+'/'+d.slice(0,7))?.['n'+d.slice(8)]||'';
/* Fällige und geplante Schritte im Zeitraum. Geparktes und was nur überfällig ist, zählt nicht. */
const faellig=(von,bis)=>P.steps().filter(x=>x.pd?x.pd>=von&&x.pd<=bis:x.e>=von&&x.e<=bis);
/* Stand eines Ziels im Zeitraum um den Tag d */
/* Gesamtziel: Weg vom Anfangsstand zum Ziel, das auch darunter liegen darf. Prognose aus dem Tempo der letzten 30 Tage. */
const tage30=30;
const bisTag=(m,t)=>{const a=+m.a0||0,s=m.s||beginn(m);
 if(m.au==='minuten')return a+P.s.minuten(m.g||null,s,t);if(m.au==='schritte'){let n=0;for(const[d,l]of Object.entries(fertigAm()))if(d>=s&&d<=t)n+=l.filter(x=>!m.g||inZiel(x,m.g)).length;return a+n}
 const l=memo('ms-lg'+m.id,()=>recs('l/'+m.id+'/').flatMap(r=>Object.entries(r).filter(([k,v])=>/^\d\d$/.test(k)&&typeof v==='number').map(([k,v])=>[r.id+'-'+k,v])).sort((x,y)=>x[0]<y[0]?-1:1));
 let w=a;for(const[d,v]of l){if(d>t)break;if(d<s)continue;w=m.art==='stand'?v:w+v}return Math.round(w*100)/100};
function gesamt(m,d){
 const s=m.s||beginn(m),e=okD(m.e)&&m.e>s?m.e:addM(s,12),a=+m.a0||0,weg=m.so-a||1,vz=Math.sign(weg),tage=diffD(s,e)+1,um=clamp(diffD(s,d)+1,0,tage),ist=bisTag(m,d),ok=vz*(ist-m.so)>=0,bis=a+weg*Math.max(0,um-1)/tage;
 const v=addD(d,-tage30)<s?s:addD(d,-tage30),n=Math.max(1,diffD(v,d)+(v===s?1:0)),rate=(ist-(v===s?a:bisTag(m,v)))/n,rest=Math.abs(m.so-ist),vor=vz*(ist-bis);
 return{ist,so:m.so,akt:tage,frei:d<s,ok,lim:false,pc:clamp((ist-a)/weg*100,0,100),zuviel:false,tempo:um/tage*100,hinten:!ok&&vor<-1e-9,fehlt:Math.max(0,-vor),puffer:ok?0:Math.max(0,Math.floor(vor/(Math.abs(weg)/tage)+1e-9)),rest:ok?0:rest,tage:Math.max(0,diffD(d,e)+1),z:{von:s,bis:e,tage,um},rate,ende:!ok&&rate*vz>0?addD(d,Math.min(20000,Math.ceil(rest/Math.abs(rate)))):''}}
function stand(m,d=today()){return memo('ms-s'+m.id+'|'+d,()=>{
 if(m.per==='g')return gesamt(m,d);
 const z=zr(m.per,d);
 if(m.au==='faellig'){const l=faellig(z.von,z.bis),i=l.filter(x=>x.st==='fertig').length;return fertig(m,z,i,l.length,z.tage,z.um)}
 if(m.au==='stunden'){let i=P.s.minuten(null,z.von,z.bis)/60;if(!i)for(let t=z.von;t<=z.bis;t=addD(t,1))i+=P.sum(fertigAm()[t]||[],x=>x.h);return fertig(m,z,Math.round(i*10)/10,P.cap,z.tage,z.um)}
 let ist=0,akt=0,um=0;
 for(let t=z.von,i=0;i<z.tage;i++,t=addD(t,1)){const v=wert(m,t);if(gilt(m,t)&&v!=='s'){akt++;if(t<=d)um++}if(typeof v==='number')ist+=m.ty==='ja'?+(v>0):v}
 let so=m.so;if(m.per!=='d'&&akt<z.tage&&m.ri!=='max'){so=m.so*akt/z.tage;so=Number.isInteger(m.so)?Math.max(1,Math.round(so)):Math.round(so*10)/10}
 return fertig(m,z,ist,so,akt,um)})}
function fertig(m,z,ist,so,akt,um){
 const lim=m.ri==='max',frei=!akt,mini=on('minimum')&&!lim&&+m.mi>0&&ist>=m.mi,ok=!frei&&(lim?ist<=so:ist>=so),bis=akt?so*(um-1)/akt:0,rate=akt?so/akt:0;
 return{ist,so,akt,frei,ok,lim,mini,pc:so?clamp(ist/so*100,0,100):0,zuviel:lim&&ist>so,tempo:akt?um/akt*100:0,hinten:!lim&&!ok&&!frei&&m.per!=='d'&&ist<bis-1e-9,fehlt:Math.max(0,bis-ist),puffer:!lim&&rate&&m.per!=='d'?Math.max(0,Math.floor((ist-bis)/rate+1e-9)):0,rest:Math.max(0,so-ist),tage:akt-um+1,z}}
const dazu=m=>m.un&&m.ty!=='min'?' '+m.un:'';
const zahl=(m,n)=>m.ty==='min'?fMin(n):fN(n)+dazu(m);
const stText=(m,s)=>m.ty==='min'?P.fMin2(s.ist,s.so):`${fN(s.ist)} von ${fN(s.so)}${dazu(m)}`;
/* Langes „/Soll“ und Einheiten fallen in schmalen Feldern weg */
const kurzText=(m,s)=>{const a=fN(s.ist),b=fN(s.so);return h`<b${a.length+b.length>4?h` class="lang"`:''}>${a}<s>/${b}</s>${m.ty==='min'||m.un?h`<i> ${m.ty==='min'?'Min':m.un}</i>`:''}</b>`};
const sollText=m=>m.per==='g'?`${zahl(m,m.so)} bis ${fD(m.e)||'zu einem Datum'}`:`${m.ri==='max'?'höchstens':m.ty==='ja'&&m.per==='d'?'':'mindestens'} ${m.ty==='ja'?(m.per==='d'?m.iv>1?`alle ${fN(m.iv)} Tage`:m.wd?'an '+[...String(m.wd)].map(i=>WT[i-1]).join(', '):'jeden Tag':fN(m.so)+'-mal '+JE[m.per]):zahl(m,m.so)+' '+JE[m.per]+(m.per==='d'&&m.iv>1?`, alle ${fN(m.iv)} Tage`:'')}`.trim();
/* Was heute nötig ist: Rest gleichmäßig auf die übrigen Tage, abzüglich dessen, was heute schon eingetragen ist */
function noetig(m,s){
 if(!on('bedarf')||m.auto||s.ok||s.lim||s.frei||!s.rest||s.tage<1)return'';if(m.per==='d')return m.ty==='ja'?'':'noch '+zahl(m,s.rest);
 if(m.ty==='ja')return s.rest>s.tage?'nicht mehr ganz zu schaffen':s.rest===s.tage?'ab jetzt jeden Tag nötig':`noch ${fN(s.rest)}-mal in ${P.pl(s.tage,'Tag','Tagen')}`;
 if(m.art==='stand')return`noch ${zahl(m,s.rest)} in ${P.pl(s.tage,'Tag','Tagen')}`;const v=wert(m,today()),h0=typeof v==='number'?v:0,j=(s.rest+h0)/s.tage-h0;
 return j<=1e-9?'heute genug':'heute noch '+zahl(m,j>=10||m.ty==='min'?Math.ceil(j):Math.ceil(j*10)/10)}

/* Alle vergangenen Zeiträume eines Ziels, ältester zuerst: 1 geschafft, 0 verpasst, null zählt nicht */
const beginn=m=>memo('ms-b'+m.id,()=>{if(m.s)return m.s;let b='';for(const r of recs('l/'+m.id+'/'))if(!b||r.id<b)b=r.id;return b?b+'-01':today()});
const davor=(per,d)=>per==='d'?addD(d,-1):per==='w'?addD(montag(d),-7):addM(d.slice(0,8)+'01',-1);
const danach=(per,d)=>per==='d'?addD(d,1):per==='w'?addD(montag(d),7):addM(d.slice(0,8)+'01',1);
function reihe(m){return memo('ms-r'+m.id,()=>{
 const r=[];if(m.auto||m.per==='g')return r;const h0=today(),akt=zr(m.per,h0).von;let t=zr(m.per,beginn(m)).von;
 for(let i=0;t<=akt&&i<2200;i++,t=danach(m.per,t)){const e=zr(m.per,t).bis,s=stand(m,e>h0?h0:e);r.push({von:t,ist:s.ist,so:s.so,ok:s.frei?null:(s.ok||s.mini)&&(!s.lim||t<akt)?1:t===akt?null:0})}
 return r})}
/* Serie mit Jokern */
function serie(m){return memo('ms-se'+m.id,()=>{
 let n=0,best=0,jok=[];const J=opt('serien.joker'),fenster=m.per==='d'?30:365;
 for(const p of reihe(m)){if(p.ok===1){n++;best=Math.max(best,n)}else if(p.ok===0){jok=jok.filter(d=>diffD(d,p.von)<fenster);if(n&&jok.length<J)jok.push(p.von);else n=0}}
 return{n,best,joker:jok.filter(d=>diffD(d,today())<fenster).length}})}
const EINH={d:['Tag','Tage'],w:['Woche','Wochen'],m:['Monat','Monate'],g:['Zeitraum','Zeiträume']};
/* Stärke: gleitender Wert nach Tagen. Jeder Tag zieht den Wert ein Stück zur heutigen Erfüllung (0 bis 1).
   Seltene Ziele bewegen sich langsamer: Faktor 0,5 hoch (Wurzel der Häufigkeit durch 13). */
function staerke(m){return memo('ms-st'+m.id,()=>{
 if(m.auto||m.per==='g')return null;const F=m.per==='d'?1:m.per==='w'?(m.ty==='ja'?clamp(m.so/7,1/7,1):1/2):1/6,q=.5**(Math.sqrt(F)/13),b=beginn(m),h0=today();let s=0,n=0;
 const w=m.per==='d'?1:m.per==='w'?7:30,puf=[];
 for(let t=b;t<=h0&&n<2200;t=addD(t,1),n++){const v=wert(m,t),x=typeof v==='number'?(m.ty==='ja'?+(v>0):v):0;puf.push(x);if(puf.length>w)puf.shift();if(!gilt(m,t)||v==='s'||(t===h0&&v===null))continue;
  const su=P.sum(puf),e=m.ri==='max'?(su<=m.so?1:clamp(2-su/m.so,0,1)):clamp(su/m.so,0,1);s=s*q+e*(1-q)}
 return Math.round(s*100)})}
/* Anteil geschaffter Zeiträume in den letzten n */
const quote=(m,n)=>{const a=reihe(m).filter(p=>p.ok!==null),l=a.slice(-n),v=a.slice(-2*n,-n);return l.length?{pc:P.sum(l,p=>p.ok)/l.length*100,n:l.length,vor:v.length>=n/2?P.sum(v,p=>p.ok)/v.length*100:null}:null};

/* Ziele, die in Leiste und Listen für diesen Tag zählen */
const fuer=(per,d=today())=>[...(autos(per)),...eigene().filter(m=>m.per===per&&m.st!=='aus')].map(m=>({m,s:stand(m,d)})).filter(({m,s})=>m.auto?s.so>0:!s.frei||wert(m,d)==='s'&&m.per!=='d');
const zaehl=l=>{const z=l.filter(x=>!x.s.lim);return{n:z.length,ok:z.filter(x=>x.s.ok).length,pc:z.length?P.sum(z,x=>x.s.pc)/z.length:0,zuviel:l.filter(x=>x.s.zuviel).length}};
P.provide('messListe','messziele',(per,d)=>fuer(per,d).map(({m,s})=>({id:m.id,t:m.t,per,auto:!!m.auto,area:m.auto?'':bereich(m),color:farbe(m),ist:s.ist,soll:s.so,pc:s.pc,ok:s.ok,limit:s.lim,hinten:s.hinten,text:stText(m,s),serie:m.auto?0:serie(m).n})));
P.provide('messTage','messziele',(id,von,bis)=>{const m=ziel(id);if(!m||m.auto)return[];const r=[];for(let t=von;t<=bis;t=addD(t,1)){const v=wert(m,t);r.push({d:t,v:v==='s'||!gilt(m,t)?null:v===null?0:v})}return r});

/* ==================== Eintragen ==================== */
const setz=(m,d,v,label='')=>put('l/'+m.id+'/'+d.slice(0,7),{[d.slice(8)]:v===null||v===''?null:v},label,{quiet:true});
function plus(id,d=today(),n){const m=ziel(id);if(!m||m.auto||m.au)return false;const v=wert(m,d),a=typeof v==='number'?v:0;return setz(m,d,m.ty==='ja'&&n===undefined?(a>0?null:1):Math.max(0,Math.round((a+(n??(+m.sch||(m.ty==='min'?15:1))))*100)/100),m.t)}
P.mod.messen={plus,ziel,stand,serie,staerke,wert,setz,liste:eigene,fuer,quote,noetig,reihe,neu:v=>bearbeite(null,v)};
act('ms.tap',b=>{const m=ziel(b.dataset.id);if(m)plus(m.id,b.dataset.d||today())});
act('ms.minus',b=>{const m=ziel(b.dataset.id);plus(m.id,b.dataset.d||today(),-(+m.sch||(m.ty==='min'?15:1)))});
act('ms.zeig',b=>{const m=ziel(b.dataset.id);m?.auto?zeigAuto(m):zeig(b.dataset.id)});

/* ==================== Zielleiste ==================== */
const haken=h`<span class="ms-hk"></span>`;
const knopf=(m,s,d=today())=>{if(m.auto||m.au)return h`<span class="ms-kn fest${s.ok&&!s.lim?' an':''}" data-tip="Zählt von selbst${m.au==='minuten'?' aus der Zeiterfassung':' aus deinem Plan'}">${haken}</span>`;const z=m.ty==='ja',v=wert(m,d),an=z?v>0:s.ok&&!s.lim;
 if(m.art==='stand')return h`<button type="button" class="ms-kn${an?' an':''}" data-act="ms.zeig" data-id="${m.id}" aria-label="${m.t}: Stand eintragen">${an?haken:h`<span class="ms-pl"></span>`}</button>`;
 return h`<button type="button" class="ms-kn${an?' an':''}${s.zuviel?' zv':''}" data-act="ms.tap" data-id="${m.id}" data-d="${d}" aria-label="${m.t}: ${z?an?'Haken entfernen':'abhaken':`plus ${zahl(m,+m.sch||(m.ty==='min'?15:1))}`}"${z?h` aria-pressed="${an}"`:''}>${an||z?haken:h`<span class="ms-pl"></span>`}</button>`};
const tipp=(m,s)=>[m.t,stText(m,s),s.zuviel?'über der Grenze':s.lim?'im Rahmen':s.ok?'geschafft':s.hinten&&on('tempo')?`im Rückstand, es fehlen ${zahl(m,Math.ceil(s.fehlt*10)/10)} bis zum Soll`:s.frei?'heute frei':'',noetig(m,s)].filter(Boolean).join('\n');
const fuell=({m,s})=>h`${s.ok&&!s.lim?' ok':''}${s.zuviel?' zv':''}${s.lim?' lim':''}" style="--k:${farbe(m)};--p:${Math.round(s.pc)}%`;
const marke=({m,s})=>on('tempo')&&m.per!=='d'&&!s.ok&&!s.lim?h`<u style="left:${Math.round(s.tempo)}%"></u>`:'';
const strich=z=>h`<span class="ms-st${fuell(z)}">${marke(z)}</span>`;
const segm=z=>{const{m,s}=z;return h`<div class="ms-sg${fuell(z)}" data-tip="${tipp(m,s)}"><button type="button" class="ms-nm" data-act="ms.zeig" data-id="${m.id}"><span>${m.t}</span></button><span class="ms-wz">${kurzText(m,s)}${m.auto&&!s.ok?'':knopf(m,s)}</span>${marke(z)}</div>`};
P.slot('leiste','leiste',()=>{
 /* Passen die Namen nicht in eine Zeile, bekommt der Monat eine eigene. Reicht auch das nicht, kommt die knappe Form. */
 const Z={d:fuer('d'),w:fuer('w'),m:fuer('m')},breit=Math.min(innerWidth*.94,1200),dw=Z.d.length+Z.w.length||1,eine=(breit-300)/(dw+Z.m.length)>=74;
 const knapp=matchMedia('(max-width:760px),(max-height:700px)').matches||opt('leiste.stil')==='knapp'||!eine&&(breit-200)/dw<62;
 return h`<div class="w ms-le${knapp?' knapp':eine?'':' zwei'}">${['d','w','m'].map(per=>{const l=Z[per],z=zaehl(l),k=h`<b>${NAME[per]}</b><span class="${z.n&&z.ok===z.n?'gut':''}">${z.n?`${z.ok}/${z.n}`:'0'}</span>`,lab=z.n?`${NAME[per]}: ${z.ok} von ${z.n} geschafft. Alle zeigen`:`${NAME[per]}: noch kein Ziel`;
  return knapp?h`<button type="button" class="ms-zb" data-act="ms.zone" data-per="${per}" aria-label="${lab}"><span class="ms-zk">${k}</span><span class="ms-ss">${l.length?l.map(strich):h`<span class="ms-st"></span>`}</span></button>`
  :h`<section class="ms-zo" style="flex-grow:${clamp(l.length,1.4,6)}" aria-label="${NAME[per]}"><button type="button" class="ms-zk" data-act="ms.zone" data-per="${per}" aria-label="${lab}">${k}</button><div class="ms-sl">${l.length?l.map(segm):h`<button type="button" class="ms-lz" data-act="ms.neu" data-per="${per}">Ziel festlegen</button>`}</div></section>`})}</div>`});
/* Fenster mit allen Zielen eines Zeitraums, vor allem für das Handy */
let zf=null;
const zoneHtml=per=>{const l=fuer(per);return h`${l.length?l.map(({m,s})=>zeile(m,s,today(),true)):h`<p class="mut">Noch kein Ziel für diesen Zeitraum.</p>`}<div class="row mt"><button type="button" class="b pri" data-act="ms.neu" data-per="${per}">Neues Ziel</button><button type="button" class="b" data-act="ms.alle">Alle Messziele</button></div>`};
act('ms.zone',b=>{const per=b.dataset.per;const z=zf={per};z.b=sheet({title:{d:'Heute, '+fDw(today()),w:'Diese Woche',m:MON[+today().slice(5,7)-1]}[per],html:()=>zoneHtml(per),onClose:()=>{if(zf===z)zf=null}})});
act('ms.alle',b=>{b.closest('dialog')?.close();P.go('messziele')});

/* ==================== Ansicht Messziele ==================== */
/* Sieben Tage der laufenden Woche zum Nachtragen */
const streifen=(m,d0=today())=>{const mo=montag(d0),h0=today();return h`<span class="ms-wo" role="group" aria-label="Tage der Woche">${WT.map((t,i)=>{const d=addD(mo,i),v=wert(m,d),g=gilt(m,d),z=d>h0,p=v==='s'?0:m.per==='d'&&m.ty!=='ja'?clamp((v||0)/m.so*100,0,100):v>0?100:0;
 return h`<button type="button" class="ms-tg${z?' zu':''}${v==='s'?' frei':''}${!g?' aus':''}${d===h0?' he':''}" style="--k:${farbe(m)};--p:${Math.round(p)}%" data-act="ms.tag" data-id="${m.id}" data-d="${d}"${z||m.au?h` disabled`:''} data-tip="${fDw(d)}: ${v==='s'?'ausgelassen':v===null?'nichts eingetragen':m.ty==='ja'?'erledigt':zahl(m,v)}" aria-label="${WTL[i]}">${t}</button>`})}</span>`};
act('ms.tag',b=>{const m=ziel(b.dataset.id);m.ty==='ja'?plus(m.id,b.dataset.d):zeig(m.id,b.dataset.d)});
const marken=(m,s)=>{if(m.auto)return'';if(m.per==='g')return h`${s.ok?h`<span class="mk gutt">Erreicht</span>`:s.ende?h`<span class="mk${s.ende>s.z.bis?' warnt':' gutt'}" data-tip="Wenn es so weitergeht wie in den letzten 30 Tagen">fertig etwa ${fD(s.ende)}</span>`:''}${s.hinten&&on('tempo')?h`<span class="mk warnt">Rückstand ${zahl(m,Math.ceil(s.fehlt*10)/10)}</span>`:''}`;const e=on('serien')&&serie(m),st=on('staerke')&&staerke(m);
 return h`${s.mini&&!s.ok?h`<span class="mk gutt">Minimum geschafft</span>`:''}${e&&e.n>1?h`<span class="mk" data-tip="Beste Serie: ${e.best} ${EINH[m.per][1]}${e.joker?'\nJoker eingesetzt: '+e.joker:''}">${e.n} ${EINH[m.per][1]} in Folge</span>`:''}${st?h`<span class="mk" data-tip="Gewohnheitsstärke: wächst mit jeder Erledigung">Stärke ${st} %</span>`:''}${on('puffertage')&&s.puffer&&!s.ok?h`<span class="mk gutt">${P.pl(s.puffer,'Tag','Tage')} Puffer</span>`:''}${s.hinten&&on('tempo')?h`<span class="mk warnt">Rückstand ${zahl(m,Math.ceil(s.fehlt*10)/10)}</span>`:''}`};
/* Zahl und Einheit bleiben in einer Zeile */
const fest=t=>String(t).replace(/(\d) (?=\S)/g,'$1\u00a0');
const zeile=(m,s,d=today(),knapp)=>h`<div class="ms-z${s.ok&&!s.lim?' ok':''}">${knopf(m,s,d)}<div class="ms-zt"><button type="button" class="ti" data-act="ms.zeig" data-id="${m.id}">${m.t}</button><span class="mut">${m.auto?'aus deinem Plan':sollText(m)}${m.g&&it(m.g)?h`, für ${it(m.g).t}`:''}</span>${marken(m,s)}</div>${knapp||m.auto||m.per==='g'?'':streifen(m,d)}<div class="ms-zm"><span class="ms-zw"><small>${fest(noetig(m,s))}</small><span class="due${s.zuviel?' late':''}">${stText(m,s)}</span></span>${P.chart.meter(s.pc,{pace:on('tempo')&&m.per!=='d'&&!s.lim&&!s.ok?s.tempo:null,color:s.zuviel?'var(--warn)':farbe(m),name:m.t})}</div></div>`;
P.view({id:'messziele',fn:'messziele',gr:'messen',name:'Messziele',html(){
 const alle=eigene(),aus=alle.filter(m=>m.st==='aus'),p=rec('o/pause');
 return h`<div class="kopf"><h2>Messziele</h2><div class="row"><button type="button" class="b pri" data-act="ms.neu">Neues Messziel</button>${on('messvorschlag')?h`<button type="button" class="b" data-act="ms.vor">Vorschläge</button>`:''}${on('pause')?h`<button type="button" class="b" data-act="ms.pause">${pausiert(today())?'Pause ändern':'Pause planen'}</button>`:''}</div>
 <p class="mut">Was du regelmäßig tust, bringt die großen Ziele voran. Lege fest, was du am Tag, in der Woche oder im Monat schaffen willst, oder bis zu einem Datum.${on('pause')&&p?.von?h` <b>Pause vom ${fD(p.von)} bis ${fD(p.bis)||'auf Weiteres'}.</b>`:''}</p></div>
 ${gesternK()}${['d','w','m',...(on('gesamtziele')?['g']:[])].map(per=>{const l=[...(autos(per).filter(m=>stand(m).so>0)),...alle.filter(m=>m.per===per&&m.st!=='aus')];return h`<h3 class="ms-h">${LANG[per]}</h3>${l.length?l.map(m=>zeile(m,stand(m))):h`<p class="mut mb">Noch keins. <button type="button" class="lnk" data-act="ms.neu" data-per="${per}">Festlegen</button></p>`}`})}
 ${aus.length?h`<details class="mt" data-auf="ms-aus"${P.auf('ms-aus')}><summary>Stillgelegt (${aus.length})</summary>${aus.map(m=>h`<div class="r"><span class="rt">${m.t}</span><button type="button" class="b klein" data-act="ms.an" data-id="${m.id}">Wieder aufnehmen</button></div>`)}</details>`:''}`}});
act('ms.an',b=>put('m/'+b.dataset.id,{st:null},'Wieder aufgenommen'));

/* Gestern: Tagesziele ohne Eintrag. Eine 0 heißt nicht geschafft, dann fragt niemand mehr. */
const offenGestern=()=>{const d=addD(today(),-1);return eigene().filter(m=>m.per==='d'&&m.st!=='aus'&&!m.au&&m.ri!=='max'&&beginn(m)<=d&&gilt(m,d)&&wert(m,d)===null)};
const gesternK=()=>{const l=on('gestern')?offenGestern():[],d=addD(today(),-1);return l.length?h`<section class="tafel mb"><h3>Gestern, ${fDw(d)}</h3><p class="mut">Hier ist noch nichts eingetragen.</p>${l.map(m=>h`<div class="r">${m.ty==='ja'?knopf(m,stand(m,d),d):h`<button type="button" class="ms-kn" data-act="ms.tagauf" data-id="${m.id}" data-d="${d}" aria-label="${m.t}: Wert eintragen"><span class="ms-pl"></span></button>`}<button type="button" class="ti" data-act="ms.tagauf" data-id="${m.id}" data-d="${d}">${m.t}</button></div>`)}<div class="row mt"><button type="button" class="b klein" data-act="ms.nein">${l.length>1?'Alle nicht geschafft':'Nicht geschafft'}</button></div></section>`:''};
act('ms.tagauf',b=>zeig(b.dataset.id,b.dataset.d));
act('ms.nein',()=>{const d=addD(today(),-1);save(offenGestern().map(m=>{const k='l/'+m.id+'/'+d.slice(0,7);return[k,{...(rec(k)||{}),[d.slice(8)]:0}]}),'Als nicht geschafft vermerkt')});
P.slot('heute-kopf','gestern',gesternK);
P.slot('heute','messziele',()=>{const l=fuer('d').filter(z=>!z.m.auto);return l.length?h`<section class="tafel"><h3>Tagesziele</h3>${l.map(({m,s})=>zeile(m,s,today(),true))}</section>`:''});
P.slot('uebersicht','messziele',()=>{const l=['d','w','m'].map(per=>[per,zaehl(fuer(per))]).filter(([,z])=>z.n);return l.length?h`<section class="tafel"><h3>Messziele</h3><div class="row ms-ri">${l.map(([per,z])=>h`<div>${P.chart.ring(z.pc,{text:`${z.ok}/${z.n}`,name:NAME[per]})}<span>${NAME[per]}</span></div>`)}</div><button type="button" class="b klein mt" data-v="messziele">Messziele öffnen</button></section>`:''});

/* Ziele aus dem Plan: die Schritte dahinter, gleich zum Abhaken */
function autoHtml(m,platz){
 const z=zr(m.per,today()),s=stand(m),l=m.au==='faellig'?faellig(z.von,z.bis):Object.entries(fertigAm()).filter(([d])=>d>=z.von&&d<=z.bis).flatMap(([,l])=>l);
 /* Erledigtes steht beim Öffnen unten. Danach bleibt jede Zeile, wo sie ist, sonst rutscht beim Abhaken die nächste unter den Zeiger */
 l.sort((a,b)=>+(a.st==='fertig')-+(b.st==='fertig')||(a.e||'9').localeCompare(b.e||'9'));for(const x of l)if(!platz.has(x.id))platz.set(x.id,platz.size);l.sort((a,b)=>platz.get(a.id)-platz.get(b.id));
 return h`<p>${NAME[m.per]}: <b>${stText(m,s)}</b></p>${P.chart.meter(s.pc,{pace:on('tempo')&&m.per!=='d'?s.tempo:null,color:farbe(m),name:m.t})}
 <p class="mut mt mb">${m.au==='faellig'?'Schritte aus deinem Plan, die in diesem Zeitraum fällig oder dafür eingeplant sind.':`Erfasste Zeit dieser Woche. Ohne Zeiterfassung zählen die geschätzten Stunden erledigter Schritte. Die Grenze von ${fN(P.cap)} Stunden änderst du unter „Monate“.`}</p>
 ${l.map(x=>P.row(x,{wo:true,where:'messen'}))}`}
function zeigAuto(m){zf?.b.close();const platz=new Map();sheet({title:m.t,html:()=>autoHtml(m,platz)})}

/* ==================== Ein Ziel im Einzelnen ==================== */
let off=null;
function zeig(id,d=today()){const m=ziel(id);if(!m)return;zf?.b.close();if(off?.b.el.open){off.id=id;off.d=d;off.b.title(m.t).set(blatt);return}const o=off={id,d};o.b=sheet({title:m.t,wide:true,html:blatt,onClose:()=>{if(off===o)off=null}});P.chart.ende(o.b.el)}
const blatt=()=>{const m=ziel(off.id);return m?detail(m,off.d):''};
const gesamtK=(m,s)=>h`${P.stat({name:'Soll heute',wert:zahl(m,Math.round(((+m.a0||0)+(m.so-(+m.a0||0))*s.tempo/100)*10)/10)})}${P.stat({name:'Tempo',wert:zahl(m,Math.round(s.rate*70)/10)+' je Woche',zusatz:'letzte 30 Tage'})}${P.stat({name:'Fertig etwa',wert:s.ok?'erreicht':s.ende?fD(s.ende):'noch offen',zusatz:s.ok||!s.ende?'':s.ende<=s.z.bis?'rechtzeitig':`${P.pl(diffD(s.z.bis,s.ende),'Tag','Tage')} zu spät`,tip:'Geschätzt aus dem Tempo der letzten 30 Tage'})}`;
const gesamtV=(m,s)=>{const n=Math.min(30,s.z.tage-1)||1,x=Array.from({length:n+1},(_,i)=>addD(s.z.von,Math.round(i*(s.z.tage-1)/n))),a=+m.a0||0,h0=today();return h`<h3 class="mt">Verlauf bis zum Ziel</h3>${P.chart.line({id:'ms-g',x:x.map(t=>fDk(t)+(s.z.tage>300?t.slice(2,4):'')),series:[{name:'Stand',color:farbe(m),v:x.map(t=>t<=h0?bisTag(m,t):null)},{name:'Soll',color:'var(--mut)',v:x.map((t,i)=>a+(m.so-a)*i/n)}],fmt:v=>m.ty==='min'?fMin(v):fN(v),label:'Stand und Soll bis zum Zieldatum',h:180})}`};
function detail(m,d){
 const v=wert(m,d),s=stand(m,d),h0=today(),q=quote(m,m.per==='d'?30:m.per==='w'?12:12),e=serie(m),von=addD(h0,-364),w=m.ty!=='ja';
 const tage=memo('ms-wt'+m.id,()=>{const a=WT.map(()=>[0,0]);if(m.per==='d')for(const p of reihe(m).filter(p=>p.ok!==null).slice(-180)){const i=wtag(p.von);a[i][1]++;a[i][0]+=p.ok}else for(let t=addD(h0,-180);t<=h0;t=addD(t,1))if(t>=beginn(m)){const i=wtag(t);a[i][1]++;a[i][0]+=+(wert(m,t)>0)}return a.map(([x,n])=>n?x/n*100:0)});
 const r=reihe(m).slice(m.per==='d'?-30:m.per==='w'?-26:-24);
 return h`<div class="ms-de"><div class="tafel"><div class="row zw"><button type="button" class="b klein" data-act="ms.dt" data-n="-1" aria-label="Einen Tag zurück">Zurück</button><b>${d===h0?'Heute':fDw(d)+' '+d.slice(0,4)}</b><button type="button" class="b klein" data-act="ms.dt" data-n="1"${d>=h0?h` disabled`:''} aria-label="Einen Tag vor">Vor</button></div>
 ${m.au?h`<p class="mt">Zählt von selbst: ${m.au==='schritte'?'erledigte Schritte':'erfasste Minuten'}${m.g&&it(m.g)?h` in ${it(m.g).t}`:''}. An diesem Tag: <b>${zahl(m,v||0)}</b>.</p>`:h`<div class="ms-ein">${w?h`<button type="button" class="b" data-act="ms.minus" data-id="${m.id}" data-d="${d}" aria-label="Weniger">−</button><label class="ms-wt"><span class="vh">Wert</span><input class="f" type="number" min="0" step="any" inputmode="decimal" value="${typeof v==='number'?v:''}" placeholder="0" data-chg="ms.wert" data-id="${m.id}" data-d="${d}"></label><button type="button" class="b" data-act="ms.tap" data-id="${m.id}" data-d="${d}" aria-label="Mehr">+</button><span class="mut">${m.ty==='min'?'Minuten':m.un||''}</span>`:h`<button type="button" class="b${v>0?' pri':''}" data-act="ms.tap" data-id="${m.id}" data-d="${d}" aria-pressed="${v>0}">${v>0?'Erledigt':'Abhaken'}</button>`}<button type="button" class="b klein" data-act="ms.aus" data-id="${m.id}" data-d="${d}" aria-pressed="${v==='s'}" data-tip="Zählt weder als geschafft noch als verpasst">${v==='s'?'Doch nicht auslassen':'Auslassen'}</button></div>`}
 ${on('messnotiz')&&!m.au?h`<label class="fe mt"><span>Notiz zu diesem Tag</span><input class="f" maxlength="300" value="${notiz(m,d)}" data-chg="ms.notiz" data-id="${m.id}" data-d="${d}"></label>`:''}
 <p class="mt">${NAME[m.per]}: <b>${stText(m,s)}</b>${noetig(m,s)?h`, ${noetig(m,s)}`:''}${s.zuviel?h`, <span class="late">über der Grenze</span>`:s.ok&&!s.lim?h`, <span class="gut">geschafft</span>`:''}</p>${P.chart.meter(s.pc,{pace:on('tempo')&&m.per!=='d'&&!s.lim?s.tempo:null,color:s.zuviel?'var(--warn)':farbe(m),name:m.t})}</div>
 <div class="kzn">${P.stat({name:'Ziel',wert:sollText(m)})}${m.per==='g'?gesamtK(m,s):h`${on('serien')?P.stat({name:'Serie',wert:P.pl(e.n,...EINH[m.per]),zusatz:`beste: ${e.best}${e.joker?`, ${e.joker} Joker eingesetzt`:''}`}):''}${on('staerke')?P.stat({name:'Stärke',wert:staerke(m)+' %',tip:'Wächst mit jeder Erledigung und sinkt bei einem Aussetzer nur wenig'}):''}${q?P.stat({name:'Geschafft',wert:P.fP(q.pc),zusatz:`letzte ${q.n} ${EINH[m.per][1]}${q.vor!==null?`, davor ${P.fP(q.vor)}`:''}`}):''}`}</div>${m.per==='g'?gesamtV(m,s):''}
 ${on('messverlauf')?h`<h3 class="mt mb">Letzte zwölf Monate</h3>${P.chart.heat({von,bis:h0,act:m.au?'':'ms.heat',color:farbe(m),val:t=>{const x=wert(m,t);return{v:t<beginn(m)&&x===null?null:x==='s'?0:m.ty==='ja'?+(x>0):clamp((x||0)/(m.per==='d'?m.so:m.per==='g'?Math.abs(m.so-(+m.a0||0))/s.z.tage*2:m.so/3),0,1),cls:x==='s'||!gilt(m,t)&&t>=beginn(m)?'frei':'',tip:`${fDw(t)} ${t.slice(0,4)}: ${x==='s'?'ausgelassen':x===null?'nichts eingetragen':m.ty==='ja'?'erledigt':zahl(m,x)}${notiz(m,t)?'\n'+notiz(m,t):''}`}}})}
 ${r.length>1&&(w||m.per!=='d')?h`<h3 class="mt">Je ${EINH[m.per][0]}</h3>${P.chart.cols({id:'ms-'+m.per,x:r.map(p=>fDk(p.von)),series:[{name:m.un||'Wert',color:farbe(m),v:r.map(p=>p.ist)}],refs:[{name:'Ziel',v:m.so}],fmt:n=>m.ty==='min'?fMin(n):fN(n),label:'Werte je Zeitraum',h:150})}`:''}
 <h3 class="mt mb">Deine Wochentage</h3>${P.chart.rank(WTL.map((t,i)=>({name:t,v:tage[i],color:farbe(m)})),{fmt:P.fP,max:100})}`:''}
 <div class="row mt"><button type="button" class="b" data-act="ms.ed" data-id="${m.id}">Ziel ändern</button><button type="button" class="b" data-act="ms.still" data-id="${m.id}">Stilllegen</button><button type="button" class="b bad" data-act="ms.weg" data-id="${m.id}">Löschen</button></div></div>`}
act('ms.dt',b=>zeig(off.id,addD(off.d,+b.dataset.n)));act('ms.heat',b=>zeig(off.id,b.dataset.d));
act('ms.aus',b=>{const m=ziel(b.dataset.id);setz(m,b.dataset.d,wert(m,b.dataset.d)==='s'?null:'s',m.t+' ausgelassen')});
chg('ms.wert',e=>{const m=ziel(e.dataset.id);setz(m,e.dataset.d,e.value===''?null:Math.max(0,+e.value||0),m.t)});
chg('ms.notiz',e=>put('l/'+e.dataset.id+'/'+e.dataset.d.slice(0,7),{['n'+e.dataset.d.slice(8)]:e.value.trim()||null},'Notiz gespeichert',{quiet:true}));
act('ms.still',b=>{off?.b.close();put('m/'+b.dataset.id,{st:'aus'},'Stillgelegt. Alle Werte bleiben erhalten.')});
act('ms.weg',async b=>{const id=b.dataset.id,m=ziel(id),n=recs('l/'+id+'/').length;if(await P.ask({title:'Messziel löschen?',text:`„${m.t}“${n?' und alle eingetragenen Werte werden':' wird'} gelöscht. Mit „Stilllegen“ bliebe der Verlauf erhalten.`,ok:'Löschen',bad:true})){off?.b.close();save([['m/'+id,null],...recs('l/'+id+'/').map(r=>[r.key,null])],'Messziel gelöscht')}});
/* ==================== Anlegen und ändern ==================== */
function formular(w){
 const feld=(f,v)=>P.input(f,v??w[f.id]),ja=w.ty==='ja',eh=(n,t)=>h`<label class="chk ms-ra"><input type="radio" class="kl" name="${n}" value="${t[0]}" data-chg="ms.fo"${String(w[n]||'')===t[0]?h` checked`:''}>${t[1]}</label>`;
 return h`<form class="gitter ms-fo" data-sub="ms.ok">${feld({id:'t',name:w.per==='g'?'Was willst du erreichen?':'Was willst du regelmäßig tun?',type:'text',max:120,wide:true,ph:'Zum Beispiel: Statistik lernen'})}
 <fieldset class="wide"><legend>Zeitraum</legend><div class="row">${[['d','Tag'],['w','Woche'],['m','Monat'],...(on('gesamtziele')?[['g','Gesamt bis Datum']]:[])].map(t=>eh('per',t))}</div></fieldset>
 <fieldset class="wide"><legend>So wird gezählt</legend><div class="row">${[...(w.per==='g'?[]:[['ja','Abhaken']]),['n','Menge'],['min','Minuten']].map(t=>eh('ty',t))}</div></fieldset>
 ${w.per==='g'?'':h`<fieldset class="wide"><legend>Richtung</legend><div class="row">${[['','Mindestens'],['max','Höchstens']].map(t=>eh('ri',t))}</div></fieldset>`}
 ${ja&&w.per==='d'?'':feld({id:'so',name:ja?`Wie oft ${JE[w.per]}?`:`Ziel ${JE[w.per]}`,type:'num',min:0,max:100000,unit:w.ty==='min'?'Minuten':''})}
 ${w.per==='g'?h`${feld({id:'a0',name:'Stand am Anfang',type:'num',min:0,max:1e6,ph:'0'})}${feld({id:'art',name:'Gezählt wird',type:'wahl',options:{summe:'Alles zusammen, was du einträgst',stand:'Der letzte eingetragene Stand'},std:'summe'})}`:''}${on('minimum')&&!ja&&w.per!=='g'&&w.ri!=='max'?feld({id:'mi',name:'Minimum an schweren Tagen',type:'num',min:0,max:100000,help:'Reicht, damit deine Serie hält.'}):''}
 ${w.ty==='n'?feld({id:'un',name:'Einheit',type:'text',max:20,ph:'Seiten, km, €'}):''}
 ${ja?'':feld({id:'sch',name:'Ein Tipp zählt',type:'num',min:0,max:10000,unit:w.ty==='min'?'Minuten':w.un||'',ph:w.ty==='min'?'15':'1'})}
 ${w.per==='d'?feld({id:'iv',name:'Alle wie viele Tage?',type:'num',min:1,max:60,step:1,ph:'1',help:'1 heißt an jedem gewählten Wochentag.'}):''}
 ${w.per==='d'&&!(w.iv>1)?h`<fieldset class="wide"><legend>An diesen Tagen</legend><div class="row">${WT.map((t,i)=>h`<label class="chk ms-wd"><input type="checkbox" name="wd" value="${i+1}"${!w.wd||w.wd.includes(String(i+1))?h` checked`:''}>${t}</label>`)}</div></fieldset>`:''}
 <label class="fe"><span>Hilft diesem Ziel</span><select class="f" name="g" data-chg="ms.fo"><option value="">Keinem bestimmten</option>${P.kids('').filter(x=>!P.parked(x)||x.id===w.g).map(x=>h`<option value="${x.id}"${w.g===x.id?h` selected`:''}>${x.t}</option>`)}</select></label>
 ${w.g?'':h`<label class="fe"><span>Bereich</span><select class="f" name="b">${Object.entries(AREA).map(([k,t])=>h`<option value="${k}"${(w.b||'leben')===k?h` selected`:''}>${t}</option>`)}</select></label>`}
 ${ja?'':h`<label class="fe"><span>Eintragen</span><select class="f" name="au" data-chg="ms.fo"><option value="">Von Hand</option>${w.ty==='n'?h`<option value="schritte"${w.au==='schritte'?h` selected`:''}>Von selbst: erledigte Schritte</option>`:h`<option value="minuten"${w.au==='minuten'?h` selected`:''}>Von selbst: Zeiterfassung</option>`}</select>${w.au==='minuten'&&!on('timer')?h`<small>Schalte dafür unter Funktionen die Zeiterfassung ein.</small>`:''}</label>`}
 ${feld({id:'s',name:'Beginn',type:'date'})}${feld({id:'e',name:w.per==='g'?'Bis wann':'Ende, falls es eins gibt',type:'date'})}
 <p class="wide bad" role="alert" data-fehler></p><div class="wide row"><button class="b pri" type="submit">Speichern</button><button class="b" type="button" data-act="blatt.zu">Abbrechen</button></div></form>`}
let ed=null;
function bearbeite(id,vor={}){const m=id?rec('m/'+id):null,w={t:'',per:'d',ty:'ja',so:1,s:today(),b:'leben',...vor,...(m||{})};if(w.ty==='min'&&!m&&!vor.so)w.so=30;if(w.per==='g'&&!w.e)w.e=addM(today(),12);const e=ed={id,w};e.b=sheet({title:m?'Messziel ändern':'Neues Messziel',html:formular(w),onClose:()=>{if(ed===e)ed=null}})}
const lies=f=>{const d=new FormData(f),w={...ed.w};for(const k of['t','per','ty','ri','un','g','b','au','s','e','art'])if(d.has(k))w[k]=String(d.get(k)).trim();for(const k of['so','sch','a0','mi','iv'])if(d.has(k))w[k]=num(d.get(k));if(f.querySelector('[name=wd]')){const l=d.getAll('wd').join('');w.wd=l.length===7?'':l||'-'}return w};
chg('ms.fo',e=>{const w=lies(e.form),n=e.name;if(n==='ty'){if(w.ty==='min'&&w.so<5)w.so=30;if(w.ty==='ja'&&(w.so>31||w.per==='d'))w.so=w.per==='d'?1:3;w.au='';w.sch=0}if(n==='per'){if(w.per==='g'){if(w.ty==='ja'){w.ty='n';w.so=100}w.ri='';w.e=w.e||addM(today(),12)}else if(w.ty==='ja')w.so=w.per==='d'?1:w.per==='w'?3:4}ed.w=w;ed.b.set(formular(w));$(`[name="${n}"]${e.type==='radio'?`[value="${e.value}"]`:''}`,ed.b.el)?.focus()});
sub('ms.ok',f=>{const w=lies(f),fehl=t=>$('[data-fehler]',f).textContent=t;if(!w.t)return fehl('Bitte sag kurz, was du tun willst.');if(w.wd==='-')return fehl('Wähle mindestens einen Wochentag.');if(w.ty==='ja'&&w.per==='d')w.so=1;if(!(w.so>0)&&w.ri!=='max')return fehl('Bitte gib eine Zahl größer als 0 an.');if(w.ty==='ja'&&w.per==='w'&&w.so>7)return fehl('Eine Woche hat nur sieben Tage.');if(w.s&&w.e&&w.s>w.e)return fehl('Das Ende liegt vor dem Beginn.');if(w.per==='g'){if(!w.s)w.s=today();if(!w.e||w.e===w.s)return fehl('Bitte gib an, bis wann du es erreichen willst.');if(w.so===(w.a0||0))return fehl('Ziel und Anfangsstand sind gleich.')}if(w.mi&&w.mi>=w.so)return fehl('Das Minimum muss kleiner sein als das Ziel.');
 const id=ed.id||P.uid('m'),neu=!ed.id,leer=['ri','un','wd','au','g','b','s','e','sch','a0','mi','iv','art'];if(w.per!=='g'){w.a0=0;w.art=''}if(w.art==='summe')w.art='';if(w.per!=='d'||w.iv<=1)w.iv=0;if(w.iv)w.wd='';for(const k of leer)if(!w[k])w[k]=null;if(w.g)w.b=null;if(w.per!=='d')w.wd=null;ed.b.close();put('m/'+id,{...w,ord:w.ord||Date.now()%1e9},neu?'Messziel angelegt':'Gespeichert')});
act('ms.neu',b=>{const per=b.dataset.per;b.closest('dialog')?.close();bearbeite(null,per==='g'?{per,ty:'n',so:100}:per?{per,so:per==='d'?1:per==='w'?3:4}:{})});
act('ms.ed',b=>{const id=b.dataset.id;off?.b.close();bearbeite(id)});

/* Vorschläge */
const VOR=[['Lernen','studium',{per:'d',ty:'min',so:45,sch:15}],['Fachtext lesen','studium',{per:'d',ty:'n',so:10,un:'Seiten',sch:5}],['An einem eigenen Projekt arbeiten','projekt',{per:'w',ty:'min',so:180,sch:30}],['Schritte aus dem Plan erledigen','beruf',{per:'w',ty:'n',so:3,au:'schritte'}],['Kontakt pflegen','beruf',{per:'w',ty:'ja',so:2}],['Etwas veröffentlichen','sicht',{per:'m',ty:'n',so:1,un:'Beitrag',sch:1}],['Geld zurücklegen','geld',{per:'m',ty:'n',so:200,un:'€',sch:50}],['Ausgaben für Extras','geld',{per:'w',ty:'n',so:50,un:'€',sch:10,ri:'max'}],['Bewegung','leben',{per:'w',ty:'ja',so:3}],['Draußen sein','leben',{per:'d',ty:'min',so:30,sch:15}],['Vor 23 Uhr im Bett','leben',{per:'d',ty:'ja',so:1}],['Zeit am Handy','leben',{per:'d',ty:'min',so:60,sch:15,ri:'max'}],['Freie Abende','leben',{per:'w',ty:'ja',so:2}],['Freunde oder Familie treffen','leben',{per:'m',ty:'ja',so:4}],['Rücklage aufbauen','geld',{per:'g',ty:'n',so:3000,un:'€',sch:100}],['Fachbuch durcharbeiten','studium',{per:'g',ty:'n',so:500,un:'Seiten',sch:10}]];
act('ms.vor',()=>sheet({title:'Vorschläge',html:h`<p class="mut mb">Übernimm, was passt, und ändere Zahl und Zeitraum nach Bedarf.</p>${VOR.map(([t,b,w],i)=>w.per==='g'&&!on('gesamtziele')?'':h`<div class="r" style="${P.col(b)}"><span class="pt"></span><span class="rt">${t}<small>${sollText({...w,t})}</small></span><button type="button" class="b klein" data-act="ms.nimm" data-i="${i}">Übernehmen</button></div>`)}`}));
act('ms.nimm',b=>{const[t,br,w]=VOR[+b.dataset.i];b.closest('dialog').close();bearbeite(null,{t,b:br,...w})});

/* Pause */
act('ms.pause',async()=>{const p=rec('o/pause')||{},w=await P.form({title:'Pause planen',text:'In dieser Zeit zählt kein Messziel, und keine Serie reißt. Leere beide Felder, um die Pause zu beenden.',fields:[{id:'von',name:'Von',type:'date'},{id:'bis',name:'Bis',type:'date'}],values:p.von?p:{von:today()},check:w=>w.von&&w.bis&&w.von>w.bis?'Das Ende liegt vor dem Beginn.':''});if(w)put('o/pause',w.von||w.bis?{von:w.von||null,bis:w.bis||null}:null,w.von||w.bis?'Pause gespeichert':'Pause beendet')});

/* ==================== Verlauf ==================== */
let vw=26;
act('ms.vw',b=>{vw=+b.dataset.w;later()});
P.view({id:'verlauf',fn:'messverlauf',gr:'messen',name:'Verlauf',html(){
 const l=eigene().filter(m=>m.st!=='aus'&&m.per!=='g');if(!l.length)return P.empty('Sobald du ein Messziel hast, siehst du hier deinen Verlauf.',h`<button type="button" class="b pri" data-act="ms.neu">Neues Messziel</button>`);
 const h0=today(),tage=l.filter(m=>m.per==='d'),anteil=d=>memo('ms-an'+d,()=>{let n=0,k=0;for(const m of tage){if(d<beginn(m)||!gilt(m,d)||wert(m,d)==='s')continue;const s=stand(m,d);if(s.lim&&wert(m,d)===null)continue;n++;k+=s.ok?1:s.pc/100*(s.lim?0:1)}return n?[k/n,n,k]:null});
 const mo=montag(h0),wochen=Array.from({length:vw},(_,i)=>addD(mo,-7*(vw-1-i))),q=wochen.map(w=>{let a=0,n=0;for(const m of l){if(m.per==='d'){for(let i=0;i<7;i++){const d=addD(w,i);if(d>h0||d<beginn(m)||!gilt(m,d)||wert(m,d)==='s')continue;n++;a+=+stand(m,d).ok}}else if(m.per==='w'&&addD(w,6)>=beginn(m)){const s=stand(m,addD(w,6)>h0?h0:addD(w,6));if(!s.frei){n++;a+=s.lim?+s.ok:s.pc/100}}}return n?a/n*100:null});
 return h`<div class="kopf"><h2>Verlauf</h2>${P.seg('ms.vw',{12:'12 Wochen',26:'26 Wochen',52:'52 Wochen'},vw,'Zeitraum')}</div>
 ${tage.length?h`<h3 class="mb">Tagesziele im letzten Jahr</h3>${P.chart.heat({von:addD(h0,-364),bis:h0,val:d=>{const a=anteil(d);return a?{v:a[0],tip:`${fDw(d)} ${d.slice(0,4)}: ${P.fP(a[0]*100)} von ${a[1]} Zielen`}:{v:null,tip:fD(d)+': kein Ziel'}}})}`:''}
 <h3 class="mt">Erfüllung je Woche</h3>${P.chart.line({id:'ms-wo',x:wochen.map(fDk),series:[{name:'Erfüllt',color:'var(--act)',v:q}],min:0,max:100,fmt:P.fP,label:'Anteil erfüllter Ziele je Woche',kopf:'Woche ab'})}
 <h3 class="mt mb">Je Ziel</h3>${P.chart.rank(l.map(m=>({m,q:quote(m,m.per==='d'?30:12)})).filter(z=>z.q).sort((a,b)=>b.q.pc-a.q.pc).map(({m,q})=>({name:m.t,v:q.pc,color:farbe(m),tip:`${m.t}\n${P.fP(q.pc)} der letzten ${q.n} ${EINH[m.per][1]} geschafft`})),{fmt:P.fP,max:100})||''}`},after(el,neu){if(neu)P.chart.ende(el)}});

/* ==================== Verbindung zu Plan und Optimierer ==================== */
P.slot('ziel','messziele',x=>{const l=eigene().filter(m=>m.g===x.id&&m.st!=='aus');return l.length?h`<div class="ms-an">${l.map(m=>zeile(m,stand(m),today(),true))}</div>`:''});
P.slot('dialog','messziele',x=>{if(x.p)return'';const l=eigene().filter(m=>m.g===x.id);return h`<h3 class="mt mb">Messziele dafür</h3>${l.map(m=>h`<p>${m.t}: <span class="mut">${sollText(m)}</span></p>`)}<button type="button" class="b klein" data-act="ms.fuer" data-id="${x.id}">Messziel anlegen</button>`});
act('ms.fuer',b=>{const g=b.dataset.id;$('#ed').close();bearbeite(null,{g})});
P.hint({fn:'steigern',id:'steigern',run(){const r=[];for(const m of eigene()){if(m.st==='aus'||m.ri==='max'||m.ty==='ja'||m.au||m.per==='g')continue;const n=m.per==='d'?28:m.per==='w'?4:3,q=quote(m,n);if(!q||q.n<n)continue;const f=opt('steigern.schritt')/100,rund=v=>v>=20?Math.round(v/5)*5:Math.max(1,Math.round(v)),neu=q.pc>=85?Math.max(m.so+1,rund(m.so*(1+f))):q.pc<40?Math.min(m.so-1,rund(m.so*(1-2*f))):0;if(!neu||neu<1)continue;
 r.push({id:'steigern-'+m.id+'-'+neu,art:'Messziele',titel:`„${m.t}“ auf ${neu===1?1:zahl(m,neu)} ${neu>m.so?'erhöhen':'senken'}`,text:`In den letzten ${q.n} ${{d:'Tagen',w:'Wochen',m:'Monaten'}[m.per]} hast du es zu ${P.fP(q.pc)} geschafft.`,gewinn:neu>m.so?35:45,label:'Ziel angepasst',ops:()=>[['m/'+m.id,{...rec('m/'+m.id),so:neu}]]})}return r}});
P.cmd({fn:'messziele',name:'Neues Messziel',run:()=>bearbeite(null)});
}
