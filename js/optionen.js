'use strict';
/* Funktionsmenü: jede Funktion einzeln an- und ausschalten, nach Gruppen geordnet, mit Suche, Vorauswahl und Einstieg über das Problem */
{
const{h,S,keep,FN,GR,on,swi,opt,setFn,input,act,chg,inp,rein,rec,save,later,toast,$}=P;
const alle=()=>Object.values(FN),name=i=>FN[i]?.name||i;
/* Alles, was f braucht, und alles, was f braucht, damit es läuft */
const vor=(i,s=new Set())=>{for(const n of FN[i]?.needs||[])if(!s.has(n)){s.add(n);vor(n,s)}return s};
const nach=i=>alle().filter(f=>vor(f.id).has(i));
const liste=l=>l.map(i=>`„${name(i)}“`).join(', ').replace(/, ([^,]*)$/,' und $1');

function schalte(ids,an){
 const w={};for(const i of ids){w[i]=an;if(an)for(const n of vor(i))w[n]=true}
 const mit=an?Object.keys(w).filter(i=>!ids.includes(i)&&!swi(FN[i])):[];
 const ruht=an?[]:nach(ids[0]).filter(f=>ids.length===1&&swi(f)).map(f=>f.id);
 setFn(w,ids.length===1?`${name(ids[0])} ${an?'eingeschaltet':'ausgeschaltet'}${mit.length?', dazu '+liste(mit):''}${ruht.length?`. Ruht jetzt: ${liste(ruht)}`:''}`:`${ids.length} Funktionen ${an?'eingeschaltet':'ausgeschaltet'}`)}

/* ==================== Vorauswahl ==================== */
const WAHL={schlank:['Schlank','Nur das Nötigste: Ziele, Zeitplan und Zielleiste.',f=>!!f.lean],empfohlen:['Empfohlen','Eine ausgewogene Auswahl zum Loslegen.',f=>!!f.std],
 minmax:['Min-Max','Empfohlen, dazu alles zum Bewerten, Rechnen und Vorhersagen.',f=>!!f.std||['minmax','strategie'].includes(f.gr)],alles:['Alles an','Jede Funktion, zum Ausprobieren.',()=>true]};
/* Eigene Auswahl: o/fw {Name: 'an,an|aus,aus'}. Was es damals noch nicht gab, bekommt die Vorgabe. */
const eigene=()=>Object.entries(rec('o/fw')||{}).filter(([k,v])=>typeof v==='string'&&v.includes('|')).map(([k,v])=>{const[a,b]=v.split('|').map(z=>new Set(z.split(',')));return[k,f=>a.has(f.id)||!b.has(f.id)&&!!f.std]});
const folge=f=>{const r=new Set(alle().filter(f).map(z=>z.id));for(const i of[...r])for(const n of vor(i))r.add(n);return r};
const anders=f=>{const z=folge(f);let an=0,aus=0;for(const g of alle()){const s=swi(g),w=z.has(g.id);if(w&&!s)an++;if(!w&&s)aus++}return{an,aus}};
const setze=(f,t)=>{const z=folge(f),w={};for(const g of alle())w[g.id]=z.has(g.id);setFn(w,`Auswahl „${t}“ übernommen`)};
act('opt.wahl',b=>{const[t,,f]=WAHL[b.dataset.w];setze(f,t)});
act('opt.eig',b=>{const e=eigene().find(z=>z[0]===b.dataset.w);if(e)setze(e[1],e[0])});
act('opt.merk',async()=>{const w=await P.form({title:'Auswahl merken',text:'Hält fest, welche Funktionen gerade an sind. So kannst du zum Beispiel zwischen einer ruhigen und einer vollen Ansicht wechseln.',fields:[{id:'t',name:'Name',type:'text',max:40,pflicht:true,wide:true}],check:w=>w.t.trim()==='__proto__'?'Bitte einen anderen Namen wählen.':''});
 if(w){const a=alle().filter(swi).map(f=>f.id).join(),b=alle().filter(f=>!swi(f)).map(f=>f.id).join();save([['o/fw',{...(rec('o/fw')||{}),[w.t.trim()]:a+'|'+b}]],`Auswahl „${w.t.trim()}“ gemerkt`)}});
act('opt.weg',b=>{const o={...(rec('o/fw')||{})};delete o[b.dataset.w];save([['o/fw',Object.keys(o).length?o:null]],`Auswahl „${b.dataset.w}“ gelöscht`)});

/* ==================== Einstieg über das Problem ==================== */
const PROB={ueberblick:['Mir fehlt der Überblick',['uebersicht','v-zeitplan','zielrad','kalender','leiste','countdown','quartale','rueckblicke']],
 anfang:['Ich weiß nicht, womit ich anfangen soll',['besterschritt','rangliste','matrix','top3','passtjetzt','duell','grenznutzen','entscheidung','zufall']],
 zuviel:['Ich nehme mir zu viel vor',['termincheck','auslastung','woche','kapazitaet','glaetten','budget','szenarien','plancheck','nurdrei']],
 aufschieben:['Ich schiebe auf',['verschoben','frosch','pomodoro','wenndann','warum','einsatz','rueckwaerts','tagesaufgabe']],
 schaetzen:['Ich verschätze mich bei der Zeit',['timer','zeiten','kalibrierung','prognose','burnup','plantreue']],
 dranbleiben:['Ich bleibe nicht dran',['messziele','serien','minimum','gestern','erinnerung','staerke','feierabend','punkte','abzeichen']],
 ablenken:['Ich lasse mich ablenken',['fokus','pomodoro','nurdrei','top3','zeitbloecke']],
 tippen:['Eingeben dauert mir zu lange',['schnell','befehle','listeneingabe','vorlagen','mehrfach','duplizieren','wiederholen','kuerzel','regeln']],
 lernen:['Ich will aus Erfahrung besser werden',['rueckblicke','muster','messverlauf','plantreue','zuversicht','kalibrierung','tagebuch','prueftermin']],
 austausch:['Ich nutze auch Obsidian, Excel oder einen Kalender',['obsidian','kalenderdatei','v-tabelle','verweise','bericht','messdaten']]};
/* Bekannte Namen, unter denen jemand sucht */
const SUCH={'v-zeitplan':'Gantt','v-board':'Kanban',messziele:'Gewohnheit Habit Tracker KPI OKR',serien:'Streak',staerke:'Habit Score',gesamtziele:'Sparziel Zielwert',matrix:'Eisenhower Quadrant',bewertung:'WSJF RICE ICE MoSCoW Priorität',rangliste:'WSJF RICE ICE Priorität',budget:'Rucksack Knapsack Optimierung',besterschritt:'Next Action GTD',duell:'Paarvergleich Elo',pareto:'80 20 Prinzip',grenznutzen:'Grenznutzen',werkbank:'Regler Schieberegler tüfteln',optimierer:'Vorschläge Hintergrund KI',entscheidung:'Nutzwertanalyse',
 autoplan:'Auto-Scheduling KI Planung',prognose:'Monte Carlo Wahrscheinlichkeit',kritisch:'CPM Netzplan',burnup:'Burndown Sprint Velocity',szenarien:'Simulation What-if',abhaengig:'Abhängigkeit Vorgänger Nachfolger',glaetten:'Leveling Ressourcen',basis:'Baseline',countdown:'Deadline Frist',timer:'Stoppuhr Time Tracking',pomodoro:'Tomate 25 Minuten',fokus:'Deep Work Zen',frosch:'Eat the Frog',warten:'GTD Waiting for',wiederholen:'Serie Routine',zeitbloecke:'Time Blocking',energie:'Kontext',
 zielrad:'Sunburst Rad',gedankenkarte:'Mindmap',quartale:'Roadmap OKR',befehle:'Strg K Palette',tags:'Label Etikett Hashtag',vorlagen:'Template',eigenefelder:'Custom Fields',papierkorb:'Gelöscht',rueckblicke:'Review Retrospektive',tagebuch:'Journal',stimmung:'Mood Tracker',muster:'Korrelation',zuversicht:'Confidence OKR',balance:'Lebensrad Wheel of Life',punkte:'XP Level Gamification',abzeichen:'Badges Achievements',wenndann:'Implementation Intention',regeln:'Automatisierung Automation',erinnerung:'Notification Benachrichtigung Push',fassungen:'Verlauf Versionen Backup Sicherung',kalenderdatei:'ICS iCal Google Outlook',obsidian:'Markdown Vault',statusbild:'Teilen Share'};

let q='',nur='alle',prob='';
const probListe=k=>(PROB[k]?.[1]||[]).filter(i=>FN[i]);
act('opt.prob',b=>{prob=prob===b.dataset.w?'':b.dataset.w;q='';nur='alle';later()});
act('opt.proball',()=>schalte(probListe(prob),true));

/* ==================== Liste ==================== */
chg('opt.an',e=>schalte([e.value],e.checked));
act('opt.gr',b=>{const an=b.dataset.w==='1';schalte(alle().filter(f=>f.gr===b.dataset.g).map(f=>f.id),an)});
chg('opt.wert',e=>{const[i,o]=e.dataset.o.split('.'),d=FN[i].opts.find(z=>z.id===o),v=d.type==='bool'?+e.checked:rein(d,e.value);setFn({[e.dataset.o]:v===''||v===0&&d.type!=='bool'&&d.min>0?d.std:v})});
const geaendert=f=>swi(f)!==!!f.std||f.opts.some(o=>String(opt(f.id+'.'+o.id))!==String(o.std));
act('opt.vorg',b=>{const f=FN[b.dataset.id],w={[f.id]:undefined};for(const o of f.opts)w[f.id+'.'+o.id]=undefined;setFn(w,`„${f.name}“ steht wieder auf der Vorgabe`)});
inp('opt.q',e=>{q=e.value.trim().toLowerCase();if(prob){prob='';later()}P.set($('#optl'),inhalt());P.set($('#opti'),verz())});
act('opt.nur',b=>{nur=b.dataset.w;later()});
act('opt.zu',b=>{const s=$('#og-'+b.dataset.g),d=s?.closest('details');if(d&&!d.open)d.open=true;s?.scrollIntoView({behavior:document.documentElement.dataset.mv==='aus'?'auto':'smooth',block:'start'})});

const passt=f=>(!q||[f.name,f.text,f.from,GR[f.gr]?.name,Object.hasOwn(SUCH,f.id)?SUCH[f.id]:'',...f.opts.map(o=>o.name)].join(' ').toLowerCase().includes(q))&&(nur==='alle'||(nur==='geaendert'?geaendert(f):swi(f)===(nur==='an')));
function zeile(f){
 const an=swi(f),aktiv=on(f.id),fehlt=f.needs.filter(n=>!on(n));
 return h`<div class="of1${an?' an':''}"><label class="sw1"><input type="checkbox" role="switch" value="${f.id}" data-chg="opt.an" data-k="of${f.id}"${an?h` checked`:''} aria-describedby="od-${f.id}"><span class="on1">${f.name}</span></label>
 <p id="od-${f.id}">${f.text}${f.from?h` <span class="mut">Bekannt aus ${f.from}.</span>`:''}${an&&!aktiv?h` <span class="late">Ruht, weil ${liste(fehlt)} aus ist.</span>`:!an&&fehlt.length?h` <span class="mut">Schaltet auch ${liste(fehlt)} ein.</span>`:''}${f.local?h` <span class="mut">Gilt nur auf diesem Gerät.</span>`:''}</p>
 ${aktiv&&(f.view||f.opts.length||f.go)||nur==='geaendert'?h`<div class="oz">${aktiv&&f.view?h`<button type="button" class="b klein" data-v="${f.view}">Öffnen</button>`:''}${aktiv&&f.go?h`<button type="button" class="b klein" data-act="${f.go}">${f.goName||'Öffnen'}</button>`:''}${nur==='geaendert'?h`<button type="button" class="b klein" data-act="opt.vorg" data-id="${f.id}">Auf Vorgabe zurück</button>`:''}${aktiv&&f.opts.length?h`<details data-auf="op-${f.id}"${P.auf('op-'+f.id)}><summary>Einstellen</summary><div class="gitter">${f.opts.map(o=>input({...o,help:o.text,pflicht:true},opt(f.id+'.'+o.id),{id:'o-'+f.id+'-'+o.id,zero:true,attr:h` data-chg="opt.wert" data-o="${f.id}.${o.id}"`}))}</div></details>`:''}</div>`:''}</div>`}
const gruppen=()=>Object.values(GR).map(g=>({...g,alle:alle().filter(f=>f.gr===g.id)})).filter(g=>g.alle.length).map(g=>({...g,l:g.alle.filter(passt)}));
const verz=()=>prob?'':gruppen().map(g=>h`<button type="button" data-act="opt.zu" data-g="${g.id}"${g.l.length?'':h` disabled`}><span>${g.name}</span><b>${g.alle.filter(swi).length}/${g.alle.length}</b></button>`);
function inhalt(){
 if(prob){const l=probListe(prob).map(i=>FN[i]);return h`<section class="og"><div class="ok1"><div><h3>${PROB[prob][0]}</h3><p class="mut">Diese Funktionen helfen am ehesten, die stärksten zuerst. Eine oder zwei genügen für den Anfang.</p></div><div class="row"><button type="button" class="b klein" data-act="opt.proball"${l.every(swi)?h` disabled`:''}>Alle einschalten</button><button type="button" class="b klein" data-act="opt.prob" data-w="${prob}">Alle Funktionen zeigen</button></div></div>${l.map(zeile)}</section>`}
 const l=gruppen().filter(g=>g.l.length),zu=matchMedia('(max-width:760px)').matches&&!q&&nur==='alle';
 return l.length?l.map(g=>{const n=g.alle.filter(swi).length;return h`<details class="og" ${zu||S.auf['og-'+g.id]===false&&!q&&nur==='alle'?h`data-auf="og-${g.id}"${P.auf('og-'+g.id,!zu)}`:q||nur!=='alle'?h`open`:h`data-auf="og-${g.id}" open`}><summary id="og-${g.id}"><span class="ogn">${g.name}</span><span class="mut">${n} von ${g.alle.length} an</span></summary><div class="ok1"><p class="mut">${g.text}</p><div class="row"><button type="button" class="b klein" data-act="opt.gr" data-g="${g.id}" data-w="1"${n===g.alle.length?h` disabled`:''}>Alle an</button><button type="button" class="b klein" data-act="opt.gr" data-g="${g.id}" data-w="0"${n?'':h` disabled`}>Alle aus</button></div></div>${g.l.map(zeile)}</details>`})
 :P.empty(nur==='geaendert'?'Alles steht auf der Vorgabe.':'Keine Funktion passt zu deiner Suche.')}
const karte=(a,k,t,text,f,weg)=>{const d=anders(f),gl=!d.an&&!d.aus;return h`<div class="wk"><button type="button" data-act="${a}" data-w="${k}" aria-pressed="${gl}"><b>${t}</b>${text?h`<span>${text}</span>`:''}<small>${gl?'Ist gerade eingestellt':[d.an&&`schaltet ${d.an} ein`,d.aus&&`${d.an?'':'schaltet '}${d.aus} aus`].filter(Boolean).join(', ')}</small></button>${weg?h`<button type="button" class="zu" data-act="opt.weg" data-w="${k}" aria-label="Auswahl ${t} löschen"></button>`:''}</div>`};
P.view({id:'funktionen',name:'Funktionen',html(){
 const n=alle().filter(swi).length,ganz=alle().length,ch=alle().filter(geaendert).length;
 return h`<div class="opk"><div><h2>Funktionen</h2><p>${n} von ${ganz} sind an. Schalte ein, was dir hilft, am besten ein oder zwei auf einmal. Ausschalten löscht nichts: Deine Angaben sind wieder da, sobald du die Funktion einschaltest.</p></div>
 <div class="wahl" role="group" aria-label="Vorauswahl">${Object.entries(WAHL).map(([k,[t,x,f]])=>karte('opt.wahl',k,t,x,f))}${eigene().map(([k,f])=>karte('opt.eig',k,k,'',f,true))}</div>
 <div class="row"><button type="button" class="b klein" data-act="opt.merk"${P.dis()}>Jetzige Auswahl merken</button></div>
 <div><h3 id="opph">Was fehlt dir gerade?</h3><div class="opp" role="group" aria-labelledby="opph" data-scroll="opp">${Object.entries(PROB).map(([k,[t]])=>h`<button type="button" class="b klein" data-act="opt.prob" data-w="${k}" data-k="pr${k}" aria-pressed="${prob===k}">${t}</button>`)}</div></div></div>
 <div class="opf"><input class="f" type="search" id="optq" placeholder="Funktion suchen, etwa Timer" aria-label="Funktion suchen" value="${q}" data-inp="opt.q">${P.seg('opt.nur',{alle:'Alle',an:'Eingeschaltete',aus:'Ausgeschaltete',geaendert:`Geänderte (${ch})`},nur,'Anzeigen')}</div>
 <div class="opg${prob?' eins':''}"><div id="opti" role="group" aria-label="Gruppen" data-scroll="opti">${verz()}</div><div id="optl">${inhalt()}</div></div>`}});
P.schalte=schalte;P.mod.optionen={PROB,SUCH,WAHL};
}
