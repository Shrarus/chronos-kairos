'use strict';
/* Features menu: turn every feature on and off, sorted into groups, with search, presets and an entry by problem */
{
const{h,S,keep,FN,GR,on,swi,opt,setFn,input,act,chg,inp,rein,rec,save,later,toast,$}=P;
const alle=()=>Object.values(FN),name=i=>FN[i]?.name||i;
/* Everything f needs, and everything that needs f to run */
const vor=(i,s=new Set())=>{for(const n of FN[i]?.needs||[])if(!s.has(n)){s.add(n);vor(n,s)}return s};
const nach=i=>alle().filter(f=>vor(f.id).has(i));
const liste=l=>l.map(i=>`“${name(i)}”`).join(', ').replace(/, ([^,]*)$/,' and $1');

function schalte(ids,an){
 const w={};for(const i of ids){w[i]=an;if(an)for(const n of vor(i))w[n]=true}
 const mit=an?Object.keys(w).filter(i=>!ids.includes(i)&&!swi(FN[i])):[];
 const ruht=an?[]:nach(ids[0]).filter(f=>ids.length===1&&swi(f)).map(f=>f.id);
 setFn(w,ids.length===1?`${name(ids[0])} ${an?'turned on':'turned off'}${mit.length?', along with '+liste(mit):''}${ruht.length?`. Paused now: ${liste(ruht)}`:''}`:`${ids.length} features ${an?'turned on':'turned off'}`)}

/* ==================== Presets ==================== */
const WAHL={schlank:['Lean','Only the essentials: goals, timeline and goal bar.',f=>!!f.lean],empfohlen:['Recommended','A balanced selection to get started.',f=>!!f.std],
 minmax:['Min-Max','Recommended, plus everything for rating, calculating and forecasting.',f=>!!f.std||['minmax','strategie'].includes(f.gr)],alles:['Everything on','Every feature, for trying things out.',()=>true]};
/* Own selection: o/fw {name: 'on,on|off,off'}. Features that did not exist back then get the default. */
const eigene=()=>Object.entries(rec('o/fw')||{}).filter(([k,v])=>typeof v==='string'&&v.includes('|')).map(([k,v])=>{const[a,b]=v.split('|').map(z=>new Set(z.split(',')));return[k,f=>a.has(f.id)||!b.has(f.id)&&!!f.std]});
const folge=f=>{const r=new Set(alle().filter(f).map(z=>z.id));for(const i of[...r])for(const n of vor(i))r.add(n);return r};
const anders=f=>{const z=folge(f);let an=0,aus=0;for(const g of alle()){const s=swi(g),w=z.has(g.id);if(w&&!s)an++;if(!w&&s)aus++}return{an,aus}};
const setze=(f,t)=>{const z=folge(f),w={};for(const g of alle())w[g.id]=z.has(g.id);setFn(w,`Selection “${t}” applied`)};
act('opt.wahl',b=>{const[t,,f]=WAHL[b.dataset.w];setze(f,t)});
act('opt.eig',b=>{const e=eigene().find(z=>z[0]===b.dataset.w);if(e)setze(e[1],e[0])});
act('opt.merk',async()=>{const w=await P.form({title:'Save selection',text:'Remembers which features are on right now. This way you can switch between a quiet and a full view, for example.',fields:[{id:'t',name:'Name',type:'text',max:40,pflicht:true,wide:true}],check:w=>w.t.trim()==='__proto__'?'Please choose another name.':''});
 if(w){const a=alle().filter(swi).map(f=>f.id).join(),b=alle().filter(f=>!swi(f)).map(f=>f.id).join();save([['o/fw',{...(rec('o/fw')||{}),[w.t.trim()]:a+'|'+b}]],`Selection “${w.t.trim()}” saved`)}});
act('opt.weg',b=>{const o={...(rec('o/fw')||{})};delete o[b.dataset.w];save([['o/fw',Object.keys(o).length?o:null]],`Selection “${b.dataset.w}” deleted`)});

/* ==================== Entry by problem ==================== */
const PROB={ueberblick:['I have lost the overview',['missionen','uebersicht','v-zeitplan','zielrad','kalender','leiste','countdown','quartale','rueckblicke']],
 anfang:['I don’t know where to start',['besterschritt','rangliste','matrix','top3','passtjetzt','duell','grenznutzen','entscheidung','zufall']],
 zuviel:['I take on too much',['termincheck','auslastung','woche','kapazitaet','glaetten','budget','szenarien','plancheck','nurdrei']],
 aufschieben:['I keep putting things off',['verschoben','frosch','pomodoro','wenndann','warum','einsatz','rueckwaerts','tagesaufgabe']],
 schaetzen:['I misjudge how long things take',['timer','zeiten','kalibrierung','prognose','burnup','plantreue']],
 dranbleiben:['I don’t stick with it',['messziele','serien','minimum','gestern','erinnerung','staerke','feierabend','punkte','abzeichen']],
 ablenken:['I get distracted',['fokus','pomodoro','nurdrei','top3','zeitbloecke']],
 tippen:['Entering things takes too long',['schnell','befehle','listeneingabe','vorlagen','mehrfach','duplizieren','wiederholen','kuerzel','regeln']],
 lernen:['I want to learn from experience',['rueckblicke','muster','messverlauf','plantreue','zuversicht','kalibrierung','tagebuch','prueftermin']],
 austausch:['I also use Obsidian, Excel or a calendar',['obsidian','kalenderdatei','v-tabelle','verweise','bericht','messdaten']]};
/* Well-known names somebody might search for, and the German names of the features */
const SUCH={missionen:'hologram 3D board trial scenario reprioritize conflicts collisions dependencies omens sigils Logos mind map mindmap missions priorities priority groups cluster kanban goals Missionen Ziele Prioritäten',erfahrung:'probability likelihood risk late learning regression prediction Wahrscheinlichkeit Prognose Vorhersage',feinde:'enemy enemies attack defense shield explosion threat Feinde Angriff Verteidigung Gegner',abhaengig:'dependency predecessor successor Abhängigkeit Vorgänger Nachfolger',abzeichen:'achievements Badges Abzeichen',ansichten:'filter Gespeicherte Ansichten',auslastung:'workload capacity Auslastung',auslastungbilder:'workload capacity Auslastung: weitere Darstellungen',auswertung:'analysis Claude Auswertung mit der KI',autoplan:'auto-scheduling automatic planning KI Planung Automatisch einplanen',autoziele:'Ziele aus dem Plan',balance:'wheel of life Lebensrad Lebensbereiche',
 basis:'baseline snapshot Planstand einfrieren',bedarf:'Heute nötig',befehle:'Ctrl K palette Strg K Befehlssuche',belohnung:'treat Belohnungen',bericht:'print PDF Bericht zum Drucken',besterschritt:'next action GTD Bester nächster Schritt',bewertung:'WSJF RICE ICE MoSCoW priority score Priorität Bewertung',brief:'future self Brief an dich',budget:'knapsack optimization Rucksack Optimierung Stundenbudget',burnup:'burndown sprint velocity Soll und Ist',checkliste:'Checkliste im Schritt',
 countdown:'deadline milestone Frist Meilensteine',datencheck:'repair Datencheck',dichte:'compact text size Dichte und Schrift',duell:'pairwise comparison Elo Paarvergleich Duelle',duplizieren:'copy shift Duplizieren und verschieben',eigenefelder:'property Custom Fields Eigene Felder',einsatz:'commitment bet Einsatz',energie:'context Kontext Energie',entscheidung:'weighted scoring Nutzwertanalyse Entscheidungshilfe',erinnerung:'notification push Benachrichtigung Erinnerungen',erledigt:'log completed Erledigt-Liste',
 fassungen:'history restore backup Verlauf Versionen Sicherung Frühere Fassungen',feierabend:'evening shutdown Tagesabschluss',feiern:'Kleiner Effekt beim Abhaken',fokus:'deep work zen Fokusmodus',frosch:'eat the frog Unangenehmes zuerst',gedankenkarte:'mindmap Gedankenkarte',gesamtziele:'savings goal sum Sparziel Zielwert Gesamtziele',gestern:'backfill missed day Gestern nachtragen',gewicht:'priority Gewichte',glaetten:'leveling resources Ressourcen Auslastung glätten',google:'sync Google Kalender',
 grenznutzen:'marginal benefit Grenznutzen Nächste Stunde',heute:'to-do today Tagesplan',kalender:'month Kalender',kalenderdatei:'ICS iCal Google Outlook export Kalenderdatei',kalibrierung:'estimates accuracy Schätzungen verbessern',kapazitaet:'working hours capacity Stunden je Wochentag','ki-fragen':'Claude ChatGPT KI an Einträgen und Linsen','ki-hand':'copy paste prompt Ohne Schlüssel arbeiten','ki-merken':'Gespräche auf diesem Gerät merken','ki-neben':'Gespräch neben der Ansicht',
 'ki-web':'research internet Im Web nachsehen lassen',ki:'Claude ChatGPT assistant Mit der KI am Plan arbeiten',konflikte:'conflict overlap Konflikte',kosten:'money budget Kosten',kritisch:'CPM critical path network Netzplan Kritischer Weg',kuerzel:'hotkeys Tastenkürzel',leiste:'progress bar Zielleiste',liste:'to-do shopping Freie Liste',listeneingabe:'Liste einfügen',matrix:'Eisenhower quadrant urgent important',mehrfach:'bulk edit Mehrere ändern',messdaten:'CSV Excel Messwerte als Tabelle',
 messnotiz:'Notiz zum Tageswert',messverlauf:'chart statistics heatmap Verlauf und Muster',messvorschlag:'Vorschläge',messziele:'habit tracker KPI OKR target Gewohnheit Messziele',mindest:'time quota Mindestzeit je Bereich',minimum:'small version Minimum und Ideal',muster:'correlation insight Korrelation Zusammenhänge',nurdrei:'Nur drei zeigen',obsidian:'Markdown vault',ohnefertig:'done Erledigtes ausblenden',optimierer:'suggestions background Vorschläge Hintergrund KI Optimierer',
 papierkorb:'deleted recycle bin Gelöscht Papierkorb',pareto:'principle 80 20 Prinzip',passtjetzt:'Was passt gerade',pause:'holiday break Urlaub und Pause',plancheck:'warnings Plan prüfen',plantreue:'planned actual Plan und Wirklichkeit',pomodoro:'tomato 25 minutes Tomate 25 Minuten',prognose:'Monte Carlo probability forecast Wahrscheinlichkeit Prognose',prueftermin:'review Ziele regelmäßig prüfen',puffertage:'slack Sicherheitspuffer',punkte:'XP gamification Level Punkte und Stufen',quartale:'roadmap OKR Quartale',
 rangliste:'WSJF RICE ICE priority order Priorität Rangliste',regeln:'automation Automatisierung Regeln',rueckblicke:'retrospective weekly Review Retrospektive Rückblicke',rueckwaerts:'latest start Spätester Beginn',schnell:'Schnelleingabe',serien:'chain Streak Serien',staerke:'habit score Gewohnheitsstärke',startseite:'home Startansicht',statusbild:'share PNG Teilen Fortschrittsbild',steigern:'raise progressive Ziele mitwachsen lassen',stimmung:'mood tracker Stimmung und Energie',suche:'filter query Genaue Suche',
 szenarien:'simulation what-if scenario Was wäre wenn',tagebuch:'diary Journal Tagebuch',tagesaufgabe:'Tagesaufgabe',tagesstart:'morning Tagesstart',tags:'label hashtag Etikett Schlagworte',tempo:'Tempomarke',termincheck:'deadline check Termincheck',timer:'stopwatch Stoppuhr Time Tracking Zeiterfassung',top3:'MIT most important Drei Wichtigste',uebersicht:'dashboard Übersicht','v-board':'Kanban','v-monate':'month calendar Monate','v-tabelle':'spreadsheet Excel Tabelle','v-zeitplan':'Gantt chart schedule Zeitplan',
 verschoben:'procrastination Aufschieber erkennen',verweise:'URL website Verknüpfungen',vorlagen:'template Vorlagen',warten:'GTD delegated Waiting for Warten auf',warum:'motivation reason Warum',wenndann:'implementation intention Wenn-dann-Plan',werkbank:'slider tinker Regler Schieberegler tüfteln Werkbank',wiederholen:'recurring routine series Serie Wiederholen',woche:'weekly planning Wochenplan',zeitbloecke:'time blocking Zeitblöcke',zeiten:'timesheet Zeitbericht',zielrad:'sunburst wheel Rad Zielrad',
 zufall:'dice Zufallsschritt',zuversicht:'OKR Confidence Zuversicht'};

let q='',nur='alle',prob='';
const probListe=k=>(PROB[k]?.[1]||[]).filter(i=>FN[i]);
act('opt.prob',b=>{prob=prob===b.dataset.w?'':b.dataset.w;q='';nur='alle';later()});
act('opt.proball',()=>schalte(probListe(prob),true));

/* ==================== List ==================== */
chg('opt.an',e=>schalte([e.value],e.checked));
act('opt.gr',b=>{const an=b.dataset.w==='1';schalte(alle().filter(f=>f.gr===b.dataset.g).map(f=>f.id),an)});
chg('opt.wert',e=>{const[i,o]=e.dataset.o.split('.'),d=FN[i].opts.find(z=>z.id===o),v=d.type==='bool'?+e.checked:rein(d,e.value);setFn({[e.dataset.o]:v===''||v===0&&d.type!=='bool'&&d.min>0?d.std:v})});
const geaendert=f=>swi(f)!==!!f.std||f.opts.some(o=>String(opt(f.id+'.'+o.id))!==String(o.std));
act('opt.vorg',b=>{const f=FN[b.dataset.id],w={[f.id]:undefined};for(const o of f.opts)w[f.id+'.'+o.id]=undefined;setFn(w,`“${f.name}” is back to its default`)});
inp('opt.q',e=>{q=e.value.trim().toLowerCase();if(prob){prob='';later()}P.set($('#optl'),inhalt());const v=$('#opti');if(v)P.set(v,verz())});
act('opt.nur',b=>{nur=b.dataset.w;later()});
act('opt.zu',b=>{const s=$('#og-'+b.dataset.g),d=s?.closest('details');if(d&&!d.open)d.open=true;s?.scrollIntoView({behavior:document.documentElement.dataset.mv==='aus'?'auto':'smooth',block:'start'})});

const passt=f=>(!q||[f.name,f.text,f.from,GR[f.gr]?.name,Object.hasOwn(SUCH,f.id)?SUCH[f.id]:'',...f.opts.map(o=>o.name)].join(' ').toLowerCase().includes(q))&&(nur==='alle'||(nur==='geaendert'?geaendert(f):swi(f)===(nur==='an')));
function zeile(f){
 const an=swi(f),aktiv=on(f.id),fehlt=f.needs.filter(n=>!on(n));
 return h`<div class="of1${an?' an':''}"><label class="sw1"><input type="checkbox" role="switch" value="${f.id}" data-chg="opt.an" data-k="of${f.id}"${an?h` checked`:''} aria-describedby="od-${f.id}"><span class="on1">${f.name}</span></label>
 <p id="od-${f.id}">${f.text}${f.from?h` <span class="mut">Known from ${f.from}.</span>`:''}${an&&!aktiv?h` <span class="late">Paused because this is off: ${liste(fehlt)}.</span>`:!an&&fehlt.length?h` <span class="mut">Also turns on ${liste(fehlt)}.</span>`:''}${f.local?h` <span class="mut">Applies only to this device.</span>`:''}</p>
 ${aktiv&&(f.view||f.opts.length||f.go)||nur==='geaendert'?h`<div class="oz">${aktiv&&f.view?h`<button type="button" class="b klein" data-v="${f.view}">Open</button>`:''}${aktiv&&f.go?h`<button type="button" class="b klein" data-act="${f.go}">${f.goName||'Open'}</button>`:''}${nur==='geaendert'?h`<button type="button" class="b klein" data-act="opt.vorg" data-id="${f.id}">Back to default</button>`:''}${aktiv&&f.opts.length?h`<details data-auf="op-${f.id}"${P.auf('op-'+f.id)}><summary>Settings</summary><div class="gitter">${f.opts.map(o=>input({...o,help:o.text,pflicht:true},opt(f.id+'.'+o.id),{id:'o-'+f.id+'-'+o.id,zero:true,attr:h` data-chg="opt.wert" data-o="${f.id}.${o.id}"`}))}</div></details>`:''}</div>`:''}</div>`}
/* On the phone its own group comes first */
const gruppen=()=>Object.values(GR).sort((a,b)=>P.grob?(b.id==='handy')-(a.id==='handy'):0).map(g=>({...g,alle:alle().filter(f=>f.gr===g.id)})).filter(g=>g.alle.length).map(g=>({...g,l:g.alle.filter(passt)}));
const verz=()=>prob?'':gruppen().map(g=>h`<button type="button" data-act="opt.zu" data-g="${g.id}"${g.l.length?'':h` disabled`}><span>${g.name}</span><b>${g.alle.filter(swi).length}/${g.alle.length}</b></button>`);
function inhalt(){
 if(prob){const l=probListe(prob).map(i=>FN[i]);return h`<section class="og"><div class="ok1"><div><h3>${PROB[prob][0]}</h3><p class="mut">These features are most likely to help, the strongest first. One or two are enough to start with.</p></div><div class="row"><button type="button" class="b klein" data-act="opt.proball"${l.every(swi)?h` disabled`:''}>Turn all on</button><button type="button" class="b klein" data-act="opt.prob" data-w="${prob}">Show all features</button></div></div>${l.map(zeile)}</section>`}
 const l=gruppen().filter(g=>g.l.length),zu=matchMedia('(max-width:760px)').matches&&!q&&nur==='alle';
 return l.length?l.map(g=>{const n=g.alle.filter(swi).length;return h`<details class="og" ${zu||S.auf['og-'+g.id]===false&&!q&&nur==='alle'?h`data-auf="og-${g.id}"${P.auf('og-'+g.id,!zu)}`:q||nur!=='alle'?h`open`:h`data-auf="og-${g.id}" open`}><summary id="og-${g.id}"><span class="ogn">${g.name}</span><span class="mut">${n} of ${g.alle.length} on</span></summary><div class="ok1"><p class="mut">${g.text}</p><div class="row"><button type="button" class="b klein" data-act="opt.gr" data-g="${g.id}" data-w="1"${n===g.alle.length?h` disabled`:''}>All on</button><button type="button" class="b klein" data-act="opt.gr" data-g="${g.id}" data-w="0"${n?'':h` disabled`}>All off</button></div></div>${g.l.map(zeile)}</details>`})
 :P.empty(nur==='geaendert'?'Everything is on its default.':'No feature matches your search.')}
const karte=(a,k,t,text,f,weg)=>{const d=anders(f),gl=!d.an&&!d.aus;return h`<div class="wk"><button type="button" data-act="${a}" data-w="${k}" aria-pressed="${gl}"><b>${t}</b>${text?h`<span>${text}</span>`:''}<small>${gl?'Currently in use':[d.an&&`turns ${d.an} on`,d.aus&&`${d.an?'':'turns '}${d.aus} off`].filter(Boolean).join(', ')}</small></button>${weg?h`<button type="button" class="zu" data-act="opt.weg" data-w="${k}" aria-label="Delete selection ${t}"></button>`:''}</div>`};
/* The phone starts with the search and the list, the ready-made selections fold up below it */
const eng=(n,ganz,ch)=>h`<div class="opf"><input class="f" type="search" id="optq" placeholder="Search ${ganz} features" aria-label="Search features" enterkeyhint="search" value="${q}" data-inp="opt.q">${P.seg('opt.nur',{alle:'All',an:`On (${n})`,aus:'Off',geaendert:`Changed (${ch})`},nur,'Show')}</div>
 <div class="opp" role="group" aria-label="What do you need right now?" data-scroll="opp">${Object.entries(PROB).map(([k,[t]])=>h`<button type="button" class="b klein" data-act="opt.prob" data-w="${k}" data-k="pr${k}" aria-pressed="${prob===k}">${t}</button>`)}</div>
 <div class="opg eins"><div id="optl">${inhalt()}</div></div>
 <details class="op-w" data-auf="op-wahl"${P.auf('op-wahl')}><summary>Ready-made selections</summary><div class="wahl" role="group" aria-label="Presets">${Object.entries(WAHL).map(([k,[t,x,f]])=>karte('opt.wahl',k,t,x,f))}${eigene().map(([k,f])=>karte('opt.eig',k,k,'',f,true))}</div><button type="button" class="b" data-act="opt.merk"${P.dis()}>Save current selection</button></details>
 <p class="mut mt">Turning a feature off deletes nothing. Your entries are back as soon as you turn it on again.</p>`;
P.view({id:'funktionen',name:'Features',html(){
 const n=alle().filter(swi).length,ganz=alle().length,ch=alle().filter(geaendert).length;
 if(P.schmal())return eng(n,ganz,ch);
 return h`<div class="opk"><div><h2>Features</h2><p>${n} of ${ganz} are on. Turn on what helps you, ideally one or two at a time. Turning a feature off deletes nothing. Your entries are back as soon as you turn it on again.</p></div>
 <div class="wahl" role="group" aria-label="Presets">${Object.entries(WAHL).map(([k,[t,x,f]])=>karte('opt.wahl',k,t,x,f))}${eigene().map(([k,f])=>karte('opt.eig',k,k,'',f,true))}</div>
 <div class="row"><button type="button" class="b klein" data-act="opt.merk"${P.dis()}>Save current selection</button></div>
 <div><h3 id="opph">What do you need right now?</h3><div class="opp" role="group" aria-labelledby="opph" data-scroll="opp">${Object.entries(PROB).map(([k,[t]])=>h`<button type="button" class="b klein" data-act="opt.prob" data-w="${k}" data-k="pr${k}" aria-pressed="${prob===k}">${t}</button>`)}</div></div></div>
 <div class="opf"><input class="f" type="search" id="optq" placeholder="Search features, such as timer" aria-label="Search features" value="${q}" data-inp="opt.q">${P.seg('opt.nur',{alle:'All',an:'On',aus:'Off',geaendert:`Changed (${ch})`},nur,'Show')}</div>
 <div class="opg${prob?' eins':''}"><div id="opti" role="group" aria-label="Groups" data-scroll="opti">${verz()}</div><div id="optl">${inhalt()}</div></div>`}});
P.schalte=schalte;P.mod.optionen={PROB,SUCH,WAHL,zeile};
}
