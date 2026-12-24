'use strict';
/* Auswertung: Claude schaut sich den ganzen Stand an, sucht nach Neuem und macht Vorschläge, die sich einzeln übernehmen lassen.
   Direkt geht das nur auf der Seite bei claude.ai (window.claude, Funktion „sample“). Sonst: Anfrage kopieren, Antwort einfügen.
   Im Web wird nur mit neutral formulierten Fragen gesucht. Der Plan selbst geht nie in eine Anfrage mit Websuche.
   Datensätze  cl/<Zeit>  {a Zeitpunkt, s Schwerpunkt, j geprüfte Antwort als JSON-Text, ue übernommene Nummern, z Kurzstand von damals}
               o/cl       {w was Claude außerdem wissen soll} */
{
const{h,fn,on,opt,act,chg,sub,S,keep,it,kids,later,toast,sheet,rec,recs,save,put,fD,fDk,fN,addD,addM,diffD,today,clamp,pl,p2,okD,okUrl,sum,AREA,ST,MON}=P;
fn({id:'auswertung',gr:'rueck',name:'Auswertung mit Claude',text:'Claude prüft auf Knopfdruck deinen ganzen Stand, sucht nach neuen Entwicklungen und schlägt den besten nächsten Schritt, Änderungen und neue Ziele vor. Mit drei Schwerpunkten.',std:true,view:'auswertung',opts:[
 {id:'suche',name:'Im Web nach Neuem suchen',type:'bool',std:true,text:'Gesucht wird mit neutralen Fragen ohne deine Angaben.'},
 {id:'zeigen',name:'Suchfragen vor der Suche zeigen',type:'bool',std:false,text:'Du kannst sie dann ändern oder streichen.'},
 {id:'anzahl',name:'Höchstens so viele Vorschläge',type:'num',std:6,min:2,max:12}]});

/* ==================== Drei Schwerpunkte ==================== */
const SP={
 tempo:{name:'Schnellster Fortschritt',frage:'Womit kommst du je Stunde am weitesten?',auftrag:'Schwerpunkt „Schnellster Fortschritt“: Suche den größten Fortschritt je eingesetzter Stunde. Welche wenigen Schritte öffnen oder beschleunigen besonders viel? Was kostet Stunden und trägt wenig bei? Was lässt sich kürzen, zusammenlegen, vorziehen oder streichen? Welche Fristen verfallen, wenn jetzt nichts geschieht?'},
 kraft:{name:'Kraft und Machbarkeit',frage:'Hältst du das durch, und wo wird es zu eng?',auftrag:'Schwerpunkt „Kraft und Machbarkeit“: Prüfe, ob die Stunden reichen und wo es zu eng wird. Welche Wochen oder Monate sind überladen, wo fehlen Puffer, welche Schätzungen sind unglaubwürdig? Was kann später, kleiner oder gar nicht kommen, ohne dass die wichtigsten Ziele kippen? Schlage nichts vor, das die Last erhöht, ohne zu sagen, was dafür wegfällt.'},
 kurs:{name:'Neue Chancen und Kurs',frage:'Stimmt die Richtung, und was ist neu dazugekommen?',auftrag:'Schwerpunkt „Neue Chancen und Kurs“: Stelle die Richtung ehrlich infrage. Führen diese Ziele zu dem, was dahinter steht? Welche Entwicklungen aus der Recherche ändern Aufwand, Nutzen oder Aussichten? Welche neuen Ziele oder andere Wege wären lohnender, und was müsste dafür weichen?'}};

/* ==================== Der Stand als Text ==================== */
const heil=(f,std)=>{try{const r=f();return r===undefined?std:r}catch(e){console.warn('Auswertung:',e?.message||e);return std}};
const kurz=(t,n)=>{t=String(t??'').replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-1)+'…':t};
const PERN={d:'am Tag',w:'in der Woche',m:'im Monat',g:'insgesamt'};
function bestand({notizen=true,tagebuch=false}={}){
 const T=today(),z=[],M=P.mod.messen,St=P.mod.strategie,on1=l=>l.filter(Boolean).join(' | ');
 const ks=heil(()=>St.rechne(),null),t0=heil(()=>St.lage().t0,0),tag=n=>n==null||n>=St.kern.LANG?'nach mehr als zehn Jahren':St.kern.dat(t0+n);
 z.push('HEUTE: '+T,`VERFÜGBAR: ${fN(P.cap)} Stunden je Woche neben dem Beruf`);
 const w=String(rec('o/cl')?.w||'').trim();if(w)z.push('','AUSSERDEM WICHTIG (von mir geschrieben):',w.slice(0,3000));
 z.push('','ZIELE, ETAPPEN UND SCHRITTE','Aufbau: [Kennung] Titel | Stand | Zeitraum | offene oder geschätzte Stunden | Bewertung. „ungeprüft“ heißt: ein früherer Vorschlag, den ich noch nicht bestätigt habe. Stunden und Bewertungen sind Schätzungen.');
 const zeile=(x,t)=>{
  const blatt=!kids(x.id).length,p=P.prog(x),g=!x.p&&ks?.von.get(x.id),st=P.eff(x);
  z.push('  '.repeat(t)+(t?'- ':'# ')+`[${x.id}] `+on1([kurz(x.t,160)+(!x.p?` (${AREA[P.area(x)]})`:''),x.st==='geparkt'?'geparkt':P.late(x)?'überfällig':ST[st].toLowerCase()+(x.d?' am '+x.d:''),!blatt&&p.n&&`${p.d} von ${p.n} erledigt`,
   (x.s||x.e)&&(x.s&&x.e?`${x.s} bis ${x.e}`:x.e?'bis '+x.e:'ab '+x.s)+(x.fix?' (fest)':'')+(x.e0&&x.e0!==x.e?`, ursprünglich ${x.e0}`:''),
   blatt?st!=='fertig'&&(x.h?fN(x.h)+' h'+(x.h1&&x.h2?` (${fN(x.h1)} bis ${fN(x.h2)})`:''):x.p&&'ohne Stunden'):P.rest(x)&&fN(P.rest(x))+' h offen',x.c&&fN(x.c)+' €',
   st!=='fertig'&&[x.nu&&'Nutzen '+x.nu,x.dr&&'Dringlichkeit '+x.dr,x.ri&&'Risiko/Chance '+x.ri,x.si&&'Sicherheit '+x.si+' %',x.fr&&'Freude '+x.fr,x.mu&&'Pflicht'].filter(Boolean).join(', '),
   x.dp&&'erst nach '+x.dp.split(' ').filter(it).map(i=>`[${i}]`).join(' '),x.ww&&`wartet auf ${kurz(x.ww,80)}${x.wd?', nachfassen '+x.wd:''}`,x.vs&&`${x.vs}-mal verschoben`,x.pd&&'eingeplant am '+x.pd,x.zv&&`Zuversicht ${x.zv} von 10`,
   g&&g.soll!==null&&`Prognose: fertig etwa ${tag(g.p50)}, Aussicht auf den Termin ${Math.round(g.ch)} %`,x.q==='vorschlag'&&'ungeprüft']));
  const ein='  '.repeat(t+1);if(!x.p&&x.wy)z.push(ein+'Warum: '+kurz(x.wy,400));if(!x.p&&x.ei)z.push(ein+'Auf dem Spiel: '+kurz(x.ei,300));if(notizen&&x.n&&st!=='fertig')z.push(ein+'Notiz: '+kurz(x.n,300));
  for(const k of kids(x.id))zeile(k,Math.min(t+1,4))};
 for(const x of kids(''))zeile(x,0);
 /* Erfolge */
 const fe=P.items().filter(x=>P.isLeaf(x)&&x.st==='fertig'&&x.d).sort((a,b)=>b.d.localeCompare(a.d)),seit=n=>fe.filter(x=>x.d>addD(T,-n)),mitE=fe.filter(x=>x.e0||x.e),ueb=P.open().filter(P.late);
 z.push('','ERFOLGE BISHER',`Erledigt: ${seit(7).length} Schritte in 7 Tagen, ${seit(30).length} in 30 Tagen, ${seit(90).length} in 90 Tagen, ${fe.length} insgesamt.`,`Stunden der erledigten Schritte in 30 Tagen: ${fN(sum(seit(30),x=>x.h))}, in 90 Tagen: ${fN(sum(seit(90),x=>x.h))}.`,
  mitE.length?`Pünktlich: ${mitE.filter(x=>x.d<=(x.e0||x.e)).length} von ${mitE.length} Schritten mit Termin.`:'Noch kein erledigter Schritt mit Termin.',`Überfällig: ${ueb.length}${ueb.length?', '+ueb.slice(0,15).map(x=>`[${x.id}] seit ${x.e}`).join(', '):''}.`);
 if(fe.length)z.push('Zuletzt erledigt: '+fe.slice(0,25).map(x=>`${kurz(x.t,80)} (${x.d})`).join('; '));
 const wo=[];for(let i=11;i>=0;i--){const a=addD(P.montag(T),-7*i),m=heil(()=>P.s.minuten(null,a,addD(a,6)),0)||0;wo.push(`${a}: ${fN(m/60)}`)}
 if(wo.some(t=>!t.endsWith(': 0')))z.push('Erfasste Stunden je Woche ab: '+wo.join(', '));
 /* Messwerte */
 const me=heil(()=>M.liste(),[]);z.push('','MESSZIELE UND MESSWERTE');if(!me.length)z.push('Keine angelegt.');
 for(const m of me){const s=heil(()=>M.stand(m),null),r=heil(()=>M.reihe(m),[]).slice(-12),q=heil(()=>M.quote(m,8),null),n=m.un||(m.ty==='min'?'Min':''),stk=heil(()=>M.staerke(m),null),se=heil(()=>M.serie(m),null);
  z.push(`- ${kurz(m.t,120)} | Ziel: ${m.ri==='max'?'höchstens':'mindestens'} ${fN(m.so,2)}${n?' '+n:m.ty==='ja'?'-mal':''} ${PERN[m.per]}${m.g&&it(m.g)?` | gehört zu [${m.g}]`:''}${m.st==='aus'?' | pausiert':''}${s?` | jetzt ${fN(s.ist,2)} von ${fN(s.so,2)}`:''}${q?` | ${Math.round(q.pc)} % der letzten ${q.n} geschafft`:''}${se?.n?` | ${se.n} in Folge`:''}${stk?` | Gewohnheit ${stk} %`:''}`);
  if(r.length>1)z.push('    Verlauf: '+r.map(p=>`${p.von.slice(5)}: ${fN(p.ist,2)}/${fN(p.so,2)}`).join(', '))}
 /* Auslastung */
 heil(()=>{const la=St.lastJetzt(),l=St.zeitraeume('m',72).filter(m=>m.a<=la.bis);if(!l.length)return;z.push('','AUSLASTUNG JE MONAT (geplante von verfügbaren Stunden)',l.map(m=>{const a=St.imZr(la.ges,m),k=la.kum[m.b+1]-la.kum[m.a];return`${m.v.slice(0,7)}: ${Math.round(a)}/${Math.round(k)}${a>k*1.05+.5?' zu voll':''}`}).join(', '));
  const c=St.check();z.push(c.fehlt?`Bis ${tag(c.eng.d)} fehlen ${Math.round(c.fehlt)} Stunden.`:'Über den ganzen Plan gerechnet reichen die Stunden bis zu jedem Termin. Einzelne Monate können trotzdem zu voll sein.');if(c.ohneT.length)z.push(`${c.ohneT.length} offene Schritte haben keinen Termin.`)});
 const sz=recs('s/').filter(s=>s.t);if(sz.length)z.push('','DURCHGESPIELTE MÖGLICHKEITEN',...sz.map(s=>'- '+on1([kurz(s.t,120),+s.std&&fN(s.std)+' h je Woche',+s.auf&&+s.auf!==100&&`Aufwand ${s.auf} %`,s.park&&'geparkt: '+s.park,s.da&&'dazu: '+s.da])));
 const vor=alle()[0];if(vor)z.push('',`VORIGE AUSWERTUNG (${vor.a.slice(0,10)}, Schwerpunkt ${SP[vor.s].name})`,vor.r.fazit,vor.r.vorschlaege.length?'Vorschläge damals: '+vor.r.vorschlaege.map((v,i)=>`${v.titel} (${vor.ue.has('v'+i)?'übernommen':'nicht übernommen'})`).join('; '):'');
 if(tagebuch){
  const tb=recs('j/').filter(r=>okD(r.id)&&r.id>addD(T,-60)).sort((a,b)=>a.id.localeCompare(b.id)),rb=recs('r/').filter(r=>r.a&&!r.aus).sort((a,b)=>String(a.a).localeCompare(String(b.a))).slice(-8),be=recs('z/bereiche/').sort((a,b)=>a.id.localeCompare(b.id)).slice(-3);
  if(tb.length)z.push('','TAGEBUCH DER LETZTEN 60 TAGE',...tb.map(r=>`${r.id}: ${on1([r.s&&`Stimmung ${r.s} von 5`,r.e&&`Energie ${r.e} von 5`,r.t&&kurz(r.t,500)])}`));
  if(rb.length)z.push('','RÜCKBLICKE',...rb.map(r=>`${r.id}: ${on1([r.g&&'gut: '+kurz(r.g,300),r.s&&'schwierig: '+kurz(r.s,300),r.l&&'gelernt: '+kurz(r.l,300)])}`));
  if(be.length)z.push('','ZUFRIEDENHEIT JE LEBENSBEREICH (0 bis 10)',...be.map(r=>r.id+': '+Object.keys(AREA).filter(k=>r[k]!==undefined).map(k=>`${AREA[k]} ${r[k]}`).join(', ')))}
 return z.filter((t,i)=>t!==''||z[i-1]!=='').join('\n').slice(0,190000)}

/* ==================== Anfragen ==================== */
const TON='Schreibe auf Deutsch, in einfachen, ganzen Sätzen und in der Du-Form. Kein Lob ohne Grund, keine Floskeln, keine Gedankenstriche als Einschub.';
const fragenText=(sp,b)=>`Du bereitest eine Recherche für einen persönlichen Fünfjahresplan vor. Unten steht der Plan.
Formuliere höchstens 5 Suchfragen, deren Antwort den Plan ändern könnte: Fristen, Zulassungen, Prüfungen, Gesetze, Förderungen, Kosten, Nachfrage, neue Angebote. Nimm die wichtigsten Annahmen des Plans, die sich seit seiner Aufstellung geändert haben können.
${SP[sp].auftrag}
Die Fragen gehen an eine öffentliche Suche. Darum müssen sie allgemein bleiben: keine Namen von Personen, keine Namen eigener Projekte oder Firmen, keine Arbeitgeber, keine Adressen, keine Geldbeträge, keine Gesundheitsangaben und nichts, woran man die Person erkennt. Öffentliche Einrichtungen, Studiengänge und Gesetze darfst du nennen.
Antworte nur mit JSON: {"fragen":["…"]}

PLAN
${b}`;
const sucheText=f=>`Heute ist der ${fD(today())}. Suche im Web nach aktuellen und verlässlichen Antworten auf diese Fragen:
${f.map((q,i)=>`${i+1}. ${q}`).join('\n')}

Antworte auf Deutsch, je Frage in höchstens 6 Sätzen. Nenne Daten, Fristen und Beträge genau, sage von wann die Angabe ist, und schreibe hinter jede Angabe die vollständige Adresse der Seite, auf der sie steht. Bevorzuge amtliche und eigene Seiten der Einrichtungen. Wenn du etwas nicht findest oder Quellen sich widersprechen, sage das.`;
const FORM=n=>`{
 "fazit":"2 bis 4 Sätze: Wo stehe ich, was ist jetzt das Wichtigste",
 "schritt":{"id":"Kennung aus dem Plan oder leer","titel":"der beste nächste Schritt","warum":"warum genau dieser, mit Zahlen aus dem Plan","anfang":"was ich in den ersten 15 Minuten tue"},
 "erfolg":{"urteil":"mehr als genug | genug | knapp | zu wenig | noch nicht zu beurteilen","text":"Reicht das Erreichte, gemessen an Terminen und Messwerten?","belege":["Zahl oder Beobachtung aus dem Plan"]},
 "richtung":{"urteil":"beibehalten | nachstellen | ändern","text":"Stimmt die Richtung, und warum?","wege":[{"titel":"anderer Weg","text":"was dafür und was dagegen spricht"}]},
 "faktoren":[{"titel":"neue Entwicklung","text":"was gilt jetzt, von wann ist die Angabe","folge":"was das für den Plan heißt","quelle":"https-Adresse aus der Recherche"}],
 "vorschlaege":[{"titel":"kurz, was sich ändert","warum":"Grund mit Zahlen","gewinn":"was es bringt, zum Beispiel gesparte Stunden","aenderungen":[ÄNDERUNG]}],
 "ziele":[{"titel":"neues Ziel","warum":"…","bereich":"beruf | studium | sicht | geld | projekt | leben","bis":"JJJJ-MM-TT","schritte":[{"titel":"…","stunden":4,"bis":"JJJJ-MM-TT"}]}],
 "fragen":["was du von mir wissen müsstest, um besser zu urteilen"]
}
Höchstens ${n} Vorschläge, 5 Faktoren, 3 neue Ziele mit je 6 Schritten, 3 andere Wege und 4 Fragen. Lass Listen leer, wenn es nichts Gutes gibt.
ÄNDERUNG ist eines von:
{"id":"Kennung","termin":"JJJJ-MM-TT"}
{"id":"Kennung","beginn":"JJJJ-MM-TT"}
{"id":"Kennung","stunden":6}
{"id":"Kennung","nutzen":8}
{"id":"Kennung","status":"offen | laeuft | geparkt"}
{"neu":"Titel des Schritts","unter":"Kennung des Ziels oder der Etappe","termin":"JJJJ-MM-TT","stunden":3}
{"messziel":"Titel","je":"tag | woche | monat","soll":3,"einheit":"Seiten"}
Ein Vorschlag ohne passende Änderung bekommt eine leere Liste und ist dann ein Rat.`;
const REGELN=`Regeln:
- Stütze jede Aussage auf den Plan oder auf die Recherche. Erfinde nichts. Fakten aus der Außenwelt nur mit Quelle aus der Recherche. Fehlt eine Grundlage, sage es.
- Kennungen genau so schreiben, wie sie im Plan in eckigen Klammern stehen, ohne die Klammern.
- Termine mit „(fest)“ und Erledigtes nicht ändern. Neue Termine liegen nach heute.
- Stunden, Bewertungen und alles mit „ungeprüft“ sind Schätzungen. Baue darauf keine harten Urteile.
- Urteile ehrlich, auch wenn es unbequem ist. Gemessen wird am Erfolg der Ziele, aber mit den Stunden, die wirklich da sind.`;
const haupt=(sp,b,r)=>`Du bist ein nüchterner, erfahrener Berater für Lebens- und Berufsplanung. Du bekommst meinen ganzen Fünfjahresplan mit Zielen, Messwerten, Erfolgen und Auslastung. Denke gründlich nach und werte ihn aus.
${SP[sp].auftrag}
Beantworte: Was ist jetzt der beste nächste Schritt? Reichen die bisherigen Erfolge? Hat sich außerhalb etwas geändert? Was lässt sich verbessern? Sollte ich in eine andere Richtung arbeiten? Sind neue Ziele sinnvoll?
${REGELN}
- ${TON}

Antworte nur mit JSON in genau dieser Form, ohne Text davor oder danach:
${FORM(opt('auswertung.anzahl'))}

RECHERCHE
${r||'Es wurde nicht im Web gesucht. Lass „faktoren“ leer und sage bei Fristen und Regeln dazu, dass sie geprüft werden müssen.'}

PLAN
${b}`;
/* Alles in einer Anfrage, zum Kopieren in ein Gespräch mit Claude */
const einzeln=(sp,b)=>haupt(sp,b,opt('auswertung.suche')?'Suche selbst im Web nach höchstens 5 Punkten, die den Plan ändern könnten: Fristen, Zulassungen, Gesetze, Förderungen, Nachfrage. Nutze dabei nur allgemeine Suchbegriffe ohne meine persönlichen Angaben, Projektnamen oder Beträge.':'');

/* ==================== Antwort prüfen ==================== */
/* Die Antwort ist fremder Text: Jedes Feld wird einzeln gelesen, begrenzt und geprüft. */
function ausJson(t){
 t=String(t||'');const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<=a)throw Error('In dieser Antwort steht keine Auswertung. Sie muss mit { beginnen und mit } enden.');
 let d;try{d=JSON.parse(t.slice(a,b+1))}catch(_){try{d=JSON.parse(t.slice(a,b+1).replace(/,\s*([}\]])/g,'$1'))}catch(_){throw Error('Die Antwort ist unvollständig oder beschädigt. Versuche es noch einmal.')}}
 return d}
const TX=(v,n=600)=>typeof v==='string'||typeof v==='number'?kurz(v,n):'',LI=(v,n)=>Array.isArray(v)?v.slice(0,n):[],OB=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const ID=v=>{const i=String(v??'').replace(/^\[|\]$/g,'').trim();return/^[A-Za-z0-9_-]{1,80}$/.test(i)?i:''},ZA=(v,a,b)=>{const n=typeof v==='string'?parseFloat(v.replace(',','.')):+v;return isFinite(n)&&n>=a&&n<=b?n:null};
const WEB=v=>typeof v==='string'&&/^https?:\/\//i.test(v)&&okUrl(v)&&v.length<600?v:'';
function lies(d){
 d=OB(d);const s=OB(d.schritt),e=OB(d.erfolg),r=OB(d.richtung),aus=(v,l,std)=>l.includes(v=String(v||'').toLowerCase().trim())?v:std;
 const o={fazit:TX(d.fazit,1200),schritt:{id:ID(s.id),titel:TX(s.titel,200),warum:TX(s.warum,900),anfang:TX(s.anfang,500)},
  erfolg:{urteil:aus(e.urteil,['mehr als genug','genug','knapp','zu wenig','noch nicht zu beurteilen'],''),text:TX(e.text,900),belege:LI(e.belege,6).map(t=>TX(t,300)).filter(Boolean)},
  richtung:{urteil:aus(r.urteil,['beibehalten','nachstellen','ändern'],''),text:TX(r.text,900),wege:LI(r.wege,3).map(OB).map(w=>({titel:TX(w.titel,200),text:TX(w.text,600)})).filter(w=>w.titel)},
  faktoren:LI(d.faktoren,6).map(OB).map(f=>({titel:TX(f.titel,200),text:TX(f.text,700),folge:TX(f.folge,500),quelle:WEB(f.quelle)})).filter(f=>f.titel),
  vorschlaege:LI(d.vorschlaege,12).map(OB).map(v=>({titel:TX(v.titel,200),warum:TX(v.warum,800),gewinn:TX(v.gewinn,300),aend:LI(v.aenderungen,12).map(aendLies).filter(Boolean)})).filter(v=>v.titel),
  ziele:LI(d.ziele,3).map(OB).map(z=>({titel:TX(z.titel,200),warum:TX(z.warum,800),bereich:Object.hasOwn(AREA,z.bereich)?z.bereich:'leben',bis:okD(z.bis),schritte:LI(z.schritte,8).map(OB).map(k=>({titel:TX(k.titel,200),stunden:ZA(k.stunden,0,1000)||0,bis:okD(k.bis)})).filter(k=>k.titel)})).filter(z=>z.titel),
  fragen:LI(d.fragen,5).map(t=>TX(t,300)).filter(Boolean)};
 if(!o.fazit&&!o.schritt.titel&&!o.vorschlaege.length)throw Error('In dieser Antwort fehlen Fazit, Schritt und Vorschläge. Versuche es noch einmal.');
 return o}
/* Eine Änderung in kurzer Form: [Art, Kennung oder Titel, Wert, …] */
function aendLies(a){
 a=OB(a);
 if(a.neu)return{art:'neu',t:TX(a.neu,200),p:ID(a.unter),e:okD(a.termin),h:ZA(a.stunden,0,1000)||0};
 if(a.messziel){const so=ZA(a.soll,.01,1e6),per={tag:'d',woche:'w',monat:'m'}[String(a.je||'').toLowerCase()];return so&&per?{art:'mess',t:TX(a.messziel,120),per,so,un:TX(a.einheit,20)}:null}
 const id=ID(a.id);if(!id)return null;
 if(a.termin!==undefined)return okD(a.termin)?{art:'e',id,v:a.termin}:null;if(a.beginn!==undefined)return okD(a.beginn)?{art:'s',id,v:a.beginn}:null;
 if(a.stunden!==undefined){const v=ZA(a.stunden,.1,5000);return v?{art:'h',id,v}:null}if(a.nutzen!==undefined){const v=ZA(a.nutzen,1,10);return v?{art:'nu',id,v:Math.round(v)}:null}
 return['offen','laeuft','geparkt'].includes(a.status)?{art:'st',id,v:a.status}:null}
/* Was eine Änderung am Plan täte: {text, ops} oder {text, geht:false, warum} */
const FELDN={e:'Termin',s:'Beginn',h:'Stunden',nu:'Nutzen',st:'Stand'};
function wirkung(a){
 if(a.art==='neu'){const p=it(a.p);if(!p)return{text:`Neuer Schritt „${a.t}“`,geht:false,warum:'Das Ziel dazu gibt es nicht mehr.'};if(P.anc(p).length>1)return{text:`Neuer Schritt „${a.t}“`,geht:false,warum:`„${p.t}“ ist selbst ein Schritt.`};return{text:`Neuer Schritt „${a.t}“ unter „${p.t}“${a.e?', bis '+fD(a.e):''}${a.h?`, ${fN(a.h)} h`:''}`,neu:a}}
 if(a.art==='mess')return{text:`Neues Messziel „${a.t}“: ${fN(a.so,2)}${a.un?' '+a.un:'-mal'} ${PERN[a.per]}`,mess:a};
 const x=it(a.id);if(!x)return{text:FELDN[a.art],geht:false,warum:'Diesen Eintrag gibt es nicht mehr.'};
 const alt=x[a.art],wert=v=>a.art==='e'||a.art==='s'?v?fD(v):'keiner':a.art==='h'?v?fN(v)+' h':'keine':a.art==='st'?ST[v]:v||'keiner',text=`„${x.t}“: ${FELDN[a.art]} ${wert(a.v)}, bisher ${wert(alt)}`;
 if(P.done(x))return{text,geht:false,warum:'Schon erledigt.'};if((a.art==='e'||a.art==='s')&&x.fix)return{text,geht:false,warum:'Der Termin steht fest.'};if(a.art==='e'&&a.v<today())return{text,geht:false,warum:'Der Tag liegt in der Vergangenheit.'};
 if(a.art==='h'&&kids(x.id).length)return{text,geht:false,warum:'Die Stunden stehen bei den Schritten darunter.'};if(alt===a.v)return{text,geht:false,warum:'Das steht schon so im Plan.'};
 return{text,aend:a}}
/* Alle Änderungen eines Vorschlags zu einem Schritt zum Rückgängigmachen */
function opsFuer(l){
 const m=new Map(),ops=[];let i=0;
 for(const a of l){const w=wirkung(a);if(w.geht===false)continue;
  if(w.aend){const x=m.get(a.id)||{...it(a.id)};x[a.art]=a.v;if(a.art==='e'&&x.s&&x.s>a.v)x.s='';if(a.art==='s'&&x.e&&x.e<a.v)continue;m.set(a.id,x)}
  else if(w.neu)ops.push(P.neu({t:a.t,p:a.p,e:a.e,h:a.h,q:'vorschlag'},i++));
  else if(w.mess)ops.push(['m/'+P.uid('m'),{t:a.t,per:a.per,ty:a.un&&/^min/i.test(a.un)?'min':'n',so:a.so,un:/^min/i.test(a.un)?'':a.un,s:today(),ord:Date.now()%1e9}])}
 return[...[...m].map(([k,v])=>[k,v]),...ops]}

/* ==================== Ablauf ==================== */
const A={fn:undefined,web:false,lauf:null,fehler:'',zeig:''};
/* Bis die Seite antwortet, kann es dauern. Ohne window.claude steht die Antwort sofort fest. */
const holFn=()=>A.p||(A.p=(async()=>{let f=null;try{f=window.claude?await window.claude.use('sample'):null}catch(_){}A.fn=f;if(f){try{A.web=!!(await f.limits?.())?.webSearch}catch(_){}}later();return f})());
const STUFE=['Stand zusammenstellen','Suchfragen überlegen','Im Web nachsehen','Auswerten und Vorschläge machen'];
const alle=()=>P.memo('aw-l',()=>recs('cl/').map(r=>{try{return{key:r.key,id:r.id,a:String(r.a||''),s:Object.hasOwn(SP,r.s)?r.s:'tempo',ue:new Set(String(r.ue||'').split(' ').filter(Boolean)),r:lies(entpack(r.j)),q:r.q?JSON.parse(r.q):[]}}catch(_){return null}}).filter(Boolean).sort((a,b)=>b.a.localeCompare(a.a)||b.id.localeCompare(a.id)));
/* Gespeichert wird die geprüfte Fassung. „lies“ versteht nur die Form der Antwort, darum werden die Änderungen zurückgeschrieben. */
const zurueck=a=>a.art==='neu'?{neu:a.t,unter:a.p,termin:a.e||undefined,stunden:a.h}:a.art==='mess'?{messziel:a.t,je:{d:'tag',w:'woche',m:'monat'}[a.per],soll:a.so,einheit:a.un}:{id:a.id,[{e:'termin',s:'beginn',h:'stunden',nu:'nutzen',st:'status'}[a.art]]:a.v};
const pack=o=>JSON.stringify({...o,vorschlaege:o.vorschlaege.map(({aend,...v})=>({...v,aenderungen:aend.map(zurueck)}))}),entpack=j=>JSON.parse(j);
function merke(o,sp,quellen=[]){
 let id=new Date().toISOString().replace(/\D/g,'').slice(0,14);while(rec('cl/'+id))id+='a';const a=new Date().toISOString(),q=quellen.filter(z=>WEB(z?.url)).slice(0,12).map(z=>({url:z.url,title:TX(z.title,140)})),alt=alle().slice(9);
 save([['cl/'+id,{a,s:sp,j:pack(o),...(q.length?{q:JSON.stringify(q)}:{})}],...alt.map(z=>[z.key,null])],'',{undo:true,quiet:true});A.zeig=id;later()}
const FEHLER={not_granted:'Claude darf auf dieser Seite noch nicht antworten. Tippe noch einmal auf „Jetzt auswerten“ und erlaube es.',rate_limited:'Dein Claude-Konto hat gerade sein Limit erreicht. Versuche es später noch einmal.',sampling_disabled:'In deinem Claude-Konto sind Antworten auf Seiten ausgeschaltet.'};
const sag=e=>e?.name==='AbortError'||e?.code==='aborted'?'':Object.hasOwn(FEHLER,e?.code||'')?FEHLER[e.code]:e?.eigen||e?.code===undefined&&e?.message?e.message:'Claude hat nicht geantwortet. Versuche es in ein paar Minuten noch einmal.';
/* Eine Anfrage. Nimmt das Konto die Angabe zur Gründlichkeit nicht an, läuft sie ohne. */
async function frag(text,o={}){
 const L=A.lauf,g={signal:L.ab.signal,cache:false,...o};let r;
 try{r=await A.fn(text,g)}catch(e){if(!g.effort||L.ab.signal.aborted||!/invalid|unsupported|bad_request/.test(e?.code||''))throw e;const{effort:_,...ohne}=g;r=await A.fn(text,ohne)}
 if(L.ab.signal.aborted)throw Object.assign(Error(''),{code:'aborted'});if(r.truncated)throw Error('Die Antwort war zu lang und wurde abgeschnitten. Stelle unter „Funktionen“ weniger Vorschläge ein.');return r}
const saubFr=l=>LI(l,5).map(t=>TX(t,220)).filter(t=>t.length>8&&!/@|\d{5,}|€|\+\d/.test(t));
async function starte(sp){
 if(A.lauf||!A.fn||!P.rw)return;const L=A.lauf={i:0,sp,ab:new AbortController(),t:Date.now(),n:0,fr:[]};A.fehler='';later();const weiter=i=>{L.i=i;later()};
 try{
  await new Promise(r=>setTimeout(r,30));const b=bestand(wahl());let r='',q=[];
  if(opt('auswertung.suche')&&A.web){
   weiter(1);L.fr=saubFr(OB(ausJson((await frag(fragenText(sp,b),{modelTier:'default',effort:'medium'})).text)).fragen);
   if(opt('auswertung.zeigen')&&L.fr.length){const w=await P.form({title:'Damit wird im Web gesucht',text:'Diese Fragen gehen an die Websuche, sonst nichts. Du kannst sie ändern oder löschen, eine Frage je Zeile.',fields:[{id:'f',name:'Suchfragen',type:'area',max:2000}],values:{f:L.fr.join('\n')},ok:'Suchen'});if(!w)throw Object.assign(Error(''),{code:'aborted'});L.fr=saubFr(w.f.split('\n').map(t=>t.trim()).filter(Boolean))}
   if(L.fr.length){weiter(2);try{const s=await frag(sucheText(L.fr),{webSearch:true,modelTier:'complex',effort:'medium'});r=s.text.slice(0,40000);q=LI(s.sources,20)}catch(e){if(L.ab.signal.aborted||['rate_limited','not_granted'].includes(e?.code))throw e;r='Die Websuche ist diesmal fehlgeschlagen. Lass „faktoren“ leer und sage im Fazit, dass aktuelle Entwicklungen nicht geprüft wurden.';L.ohne=true}}}
  weiter(3);let z=0;const a=await frag(haupt(sp,b,r),{modelTier:'complex',effort:'high',onText:({text})=>{if(text.length-z>400){z=text.length;L.n=z;later()}}});
  merke(lies(ausJson(a.text)),sp,q);toast('Die Auswertung ist fertig')
 }catch(e){A.fehler=sag(e);if(A.fehler)console.warn('Auswertung:',e?.code||e?.message||e)}
 A.lauf=null;later()}
const wahl=()=>({notizen:S.awN!==false,tagebuch:!!S.awT}),spW=()=>Object.hasOwn(SP,S.awS||'')?S.awS:'tempo';
act('aw.sp',b=>{S.awS=b.dataset.w;keep();later()});chg('aw.n',e=>{S.awN=e.checked;keep();later()});chg('aw.t',e=>{S.awT=e.checked;keep();later()});
act('aw.los',()=>starte(spW()));act('aw.ab',()=>A.lauf?.ab.abort());
sub('aw.w',f=>{const w=f.elements.w.value.trim().slice(0,3000);save([['o/cl',{...(rec('o/cl')||{}),w}]],w?'Gemerkt':'Gelöscht')});
act('aw.sehen',()=>{const t=bestand(wahl());sheet({title:'Das bekommt Claude',wide:true,html:h`<p class="mb">Dazu kommt der Auftrag für den gewählten Schwerpunkt. In die Websuche geht davon nichts, nur allgemeine Fragen.</p><pre class="aw-pre" tabindex="0">${t}</pre>`})});
/* Ohne Verbindung: Anfrage kopieren, Antwort einfügen */
async function kopier(t){try{await navigator.clipboard.writeText(t);return true}catch(_){const e=document.createElement('textarea');e.value=t;e.className='aw-weg';(document.querySelector('dialog[open]')||document.body).append(e);e.select();let r=false;try{r=document.execCommand('copy')}catch(_){}e.remove();return r}}
act('aw.kop',async()=>{const t=einzeln(spW(),bestand(wahl()));if(await kopier(t))toast('Anfrage kopiert. Füge sie jetzt bei Claude ein');else sheet({title:'Anfrage kopieren',wide:true,html:h`<p class="mb">Der Browser erlaubt das Kopieren hier nicht. Markiere den Text und kopiere ihn selbst.</p><textarea class="f aw-ein" readonly>${t}</textarea>`})});
act('aw.ein',async()=>{const sp=spW(),w=await P.form({title:'Antwort von Claude einfügen',text:`Kopiere die ganze Antwort aus dem Gespräch und füge sie hier ein. Sie wird unter „${SP[sp].name}“ abgelegt.`,wide:true,fields:[{id:'t',name:'Antwort',type:'area',max:200000,pflicht:true}],ok:'Einlesen',check:w=>{try{lies(ausJson(w.t));return''}catch(e){return e.message}}});if(w){merke(lies(ausJson(w.t)),sp);toast('Auswertung eingelesen')}});

/* ==================== Übernehmen ==================== */
const jetzt=()=>{const l=alle();return l.find(z=>z.id===A.zeig)||l[0]||null};
const hak=(z,n)=>['cl/'+z.id,{...rec('cl/'+z.id),ue:[...z.ue,n].join(' ')}];
act('aw.zeig',b=>{A.zeig=b.dataset.id;later()});
act('aw.nimm',b=>{const z=jetzt(),i=+b.dataset.i,v=z?.r.vorschlaege[i];if(!v)return;const ops=opsFuer(v.aend);if(!ops.length){toast('Daran lässt sich nichts mehr ändern');return}save([...ops,hak(z,'v'+i)],'Übernommen: '+v.titel)});
act('aw.ziel',b=>{const z=jetzt(),i=+b.dataset.i,g=z?.r.ziele[i];if(!g)return;const o=P.neu({t:g.titel,b:g.bereich,e:g.bis,st:'geparkt',q:'vorschlag',n:g.warum});save([o,...g.schritte.map((k,n)=>P.neu({t:k.titel,p:o[0],e:k.bis,h:k.stunden,q:'vorschlag'},n+1)),hak(z,'z'+i)],'Neues Ziel geparkt: '+g.titel)});
act('aw.heute',b=>{const x=it(b.dataset.id);if(x)P.patch(x.id,{pd:today()},'Für heute eingeplant')});
act('aw.schritt',()=>{const z=jetzt(),s=z?.r.schritt;if(!s?.titel)return;const E=it('eingang'),ops=E?[]:[P.neu({id:'eingang',t:'Eingang',b:'leben',n:'Hier sammelt sich, was du schnell notierst. Verschiebe es in ein Ziel, wenn du Zeit hast.'})];ops.push(P.neu({t:s.titel,p:'eingang',pd:today(),q:'vorschlag',n:[s.warum,s.anfang&&'Anfang: '+s.anfang].filter(Boolean).join('\n')},1));save([...ops,hak(z,'s')],'Schritt für heute angelegt')});
act('aw.weg',async()=>{const z=jetzt();if(z&&await P.ask({title:'Auswertung löschen',text:'Was du daraus übernommen hast, bleibt im Plan.',ok:'Löschen',bad:true})){A.zeig='';save([[z.key,null]],'Auswertung gelöscht')}});

/* ==================== Seite ==================== */
const wann=z=>{const d=new Date(z.a);return isNaN(d)?'':`${d.getDate()}.${d.getMonth()+1}.${d.getFullYear()}, ${p2(d.getHours())}:${p2(d.getMinutes())}`};
const LAGE={'mehr als genug':'gutt','genug':'gutt','knapp':'warnt','zu wenig':'warnt','ändern':'warnt','beibehalten':'gutt'},URT={'mehr als genug':'Mehr als genug','genug':'Genug','knapp':'Knapp','zu wenig':'Zu wenig','noch nicht zu beurteilen':'Noch nicht zu beurteilen','beibehalten':'Beibehalten','nachstellen':'Nachstellen','ändern':'Ändern'};
const marke=u=>u?h`<span class="mk ${LAGE[u]||''}">${URT[u]}</span>`:'';
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(_){return'Quelle'}};
function ergebnis(z){
 const r=z.r,s=r.schritt,x=it(s.id),off=x&&!P.done(x);
 return h`<section class="aw-erg">
 <div class="aw-ek"><div><h3>${SP[z.s].name}</h3><small>${wann(z)}</small></div>${alle().length>1?h`<div class="row aw-fr">${alle().map(a=>h`<button type="button" class="chip" data-act="aw.zeig" data-id="${a.id}" aria-pressed="${a.id===z.id}">${SP[a.s].name}, ${fDk(a.a.slice(0,10))}</button>`)}</div>`:''}</div>
 <p class="aw-fz">${r.fazit}</p>
 ${s.titel?h`<section class="tafel aw-ns"${x?h` style="${P.col(x)}"`:''}><h3>Der nächste Schritt</h3><p class="aw-gr">${s.titel}</p>${s.warum?h`<p>${s.warum}</p>`:''}${s.anfang?h`<p class="mut"><b>So fängst du an:</b> ${s.anfang}</p>`:''}<div class="row mt">${off?h`${P.isLeaf(x)?x.pd===today()?h`<span class="mk gutt">Für heute eingeplant</span>`:h`<button type="button" class="b pri" data-act="aw.heute" data-id="${x.id}"${P.dis()}>Für heute einplanen</button>`:''}<button type="button" class="b" data-ed="${x.id}">Öffnen</button>`:x?h`<span class="mk gutt">Erledigt</span>`:z.ue.has('s')?h`<span class="mk gutt">Angelegt</span>`:h`<button type="button" class="b pri" data-act="aw.schritt"${P.dis()}>Für heute anlegen</button>`}</div></section>`:''}
 <div class="aw-zw">${r.erfolg.text?h`<section class="tafel"><h3>Reichen die Erfolge? ${marke(r.erfolg.urteil)}</h3><p>${r.erfolg.text}</p>${r.erfolg.belege.length?h`<ul>${r.erfolg.belege.map(t=>h`<li>${t}</li>`)}</ul>`:''}</section>`:''}
 ${r.richtung.text?h`<section class="tafel"><h3>Stimmt die Richtung? ${marke(r.richtung.urteil)}</h3><p>${r.richtung.text}</p>${r.richtung.wege.map(w=>h`<p><b>${w.titel}.</b> ${w.text}</p>`)}</section>`:''}</div>
 <h3 class="aw-h">Vorschläge</h3>${r.vorschlaege.length?r.vorschlaege.map((v,i)=>{const da=z.ue.has('v'+i),w=v.aend.map(wirkung),geht=w.some(k=>k.geht!==false);
  return h`<article class="aw-v${da?' da':''}"><div><h4>${v.titel}</h4><p>${v.warum}</p>${v.gewinn?h`<p class="aw-gw">${v.gewinn}</p>`:''}${w.length&&!da?h`<ul class="aw-ae">${w.map(k=>h`<li${k.geht===false?h` class="nein"`:''}><span>${k.text}</span>${k.geht===false?h` <small>${k.warum}</small>`:''}</li>`)}</ul>`:''}</div><div>${da?h`<span class="mk gutt">Übernommen</span>`:w.length?h`<button type="button" class="b" data-act="aw.nimm" data-i="${i}"${geht&&P.rw?'':h` disabled`} aria-label="Übernehmen: ${v.titel}">Übernehmen</button>`:h`<span class="mk">Rat</span>`}</div></article>`}):h`<p class="mut">Claude würde an deinem Plan gerade nichts ändern.</p>`}
 <h3 class="aw-h">Was sich draußen geändert hat</h3>${r.faktoren.length?r.faktoren.map(f=>h`<article class="aw-v"><div><h4>${f.titel}</h4><p>${f.text}</p>${f.folge?h`<p class="aw-gw">${f.folge}</p>`:''}</div><div>${f.quelle?h`<a class="lnk" href="${f.quelle}" target="_blank" rel="noopener noreferrer">${host(f.quelle)}</a>`:h`<span class="mk warnt">Ohne Quelle</span>`}</div></article>`):h`<p class="mut">Diesmal wurde nichts gefunden oder nicht im Web gesucht.</p>`}
 ${z.q.length?h`<details class="mt" data-auf="aw-q"${P.auf('aw-q')}><summary>Gelesene Seiten: ${z.q.length}</summary><ul class="aw-q">${z.q.map(k=>h`<li>${P.link(k.url,k.title||host(k.url))}</li>`)}</ul></details>`:''}
 ${r.ziele.length?h`<h3 class="aw-h">Mögliche neue Ziele</h3>${r.ziele.map((g,i)=>h`<article class="aw-v${z.ue.has('z'+i)?' da':''}" style="${P.col(g.bereich)}"><div><h4><span class="pt"></span>${g.titel}</h4><p>${g.warum}</p><p class="mut">${AREA[g.bereich]}${g.bis?', bis '+fD(g.bis):''}${g.schritte.length?`, ${pl(g.schritte.length,'Schritt','Schritte')} mit ${fN(sum(g.schritte,k=>k.stunden))} h`:''}</p>${g.schritte.length?h`<ul class="aw-ae">${g.schritte.map(k=>h`<li>${k.titel}${k.stunden?`, ${fN(k.stunden)} h`:''}${k.bis?', bis '+fD(k.bis):''}</li>`)}</ul>`:''}</div><div>${z.ue.has('z'+i)?h`<span class="mk gutt">Geparkt im Plan</span>`:h`<button type="button" class="b" data-act="aw.ziel" data-i="${i}"${P.dis()} aria-label="Geparkt anlegen: ${g.titel}">Geparkt anlegen</button>`}</div></article>`)}<p class="mut">Neue Ziele kommen geparkt in den Plan. Deine Auslastung ändert sich erst, wenn du sie startest.</p>`:''}
 ${r.fragen.length?h`<h3 class="aw-h">Das wüsste Claude gern</h3><ul>${r.fragen.map(t=>h`<li>${t}</li>`)}</ul><p class="mut">Antworte oben unter „Das soll Claude wissen“ und werte dann noch einmal aus.</p>`:''}
 <p class="mut mt">Claude kann sich irren. Prüfe Fristen und Regeln an der Quelle, bevor du danach handelst. <button type="button" class="lnk" data-act="aw.weg"${P.dis()}>Diese Auswertung löschen</button></p></section>`}
const wohin=()=>h`<details class="mt" data-auf="aw-wo"${P.auf('aw-wo')}><summary>Was wohin geht</summary><div class="aw-wo"><p>An Claude gehen Ziele, Etappen und Schritte mit Terminen, Stunden und Bewertungen, dazu Messwerte, Erfolge und Auslastung. Notizen und Tagebuch nur, wenn der Haken gesetzt ist.</p><p>An die Websuche gehen nur allgemeine Fragen. Der Planer streicht Fragen mit Mailadressen, langen Zahlen und Geldbeträgen. Welche Seiten gelesen wurden, steht unter dem Ergebnis.</p><p>Die Auswertung läuft über dein Claude-Konto und zählt zu dessen Nutzung. Am Plan ändert sich erst etwas, wenn du einen Vorschlag übernimmst.</p></div></details>`;
P.nav('auswertung','Auswertung');
P.view({id:'auswertung',fn:'auswertung',gr:'auswertung',name:'Auswertung',html(){
 holFn();const sp=spW(),L=A.lauf,z=jetzt(),da=!!A.fn,w=String(rec('o/cl')?.w||'');
 return h`<div class="kopf"><h2>Auswertung mit Claude</h2></div>
 <div class="aw-sp" role="group" aria-label="Schwerpunkt">${Object.entries(SP).map(([k,s])=>h`<button type="button" class="aw-k" data-act="aw.sp" data-w="${k}" aria-pressed="${k===sp}"${L?h` disabled`:''}><b>${s.name}</b><span>${s.frage}</span></button>`)}</div>
 ${A.fehler?h`<p class="bad mb" role="alert">${A.fehler}</p>`:''}
 ${L?h`<section class="tafel aw-lf" aria-live="polite"><ol>${STUFE.map((t,i)=>i===1&&!(opt('auswertung.suche')&&A.web)||i===2&&!(opt('auswertung.suche')&&A.web)?'':h`<li class="${i<L.i?'fertig':i===L.i?'jetzt':''}">${t}${i===3&&L.i===3&&L.n?h` <small>${fN(L.n/1000)} Tausend Zeichen</small>`:''}</li>`)}</ol>${L.fr.length?h`<p class="mut">Gesucht wird: ${L.fr.join(' ')}</p>`:''}<p class="mut">Das dauert ein paar Minuten. Lass die Seite so lange offen.</p><button type="button" class="b klein" data-act="aw.ab">Abbrechen</button></section>`
 :da?h`<div class="row aw-st"><button type="button" class="b pri" data-act="aw.los"${P.dis()}>Jetzt auswerten</button><button type="button" class="lnk" data-act="aw.sehen">Ansehen, was Claude bekommt</button></div>`
 :A.fn===undefined&&window.claude?h`<p class="mut">Die Verbindung zu Claude wird geprüft.</p>`
 :h`<section class="tafel aw-ohne"><h3>So geht es in dieser Fassung</h3><p>Mit einem Klick läuft die Auswertung auf der Planer-Seite bei claude.ai. Dein Claude-Konto lässt sich außerhalb davon nicht einbinden. Hier geht es in drei Schritten:</p><ol><li><button type="button" class="b klein" data-act="aw.kop">Anfrage kopieren</button></li><li><a class="b klein" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Claude öffnen</a> und dort einfügen. Schalte die Websuche und das gründliche Nachdenken ein.</li><li><button type="button" class="b klein" data-act="aw.ein"${P.dis()}>Antwort einfügen</button></li></ol><button type="button" class="lnk" data-act="aw.sehen">Ansehen, was Claude bekommt</button></section>`}
 <details class="mt" data-auf="aw-mehr"${P.auf('aw-mehr')}><summary>Das soll Claude wissen</summary><div class="aw-mehr"><label class="chk"><input type="checkbox" data-chg="aw.n"${S.awN!==false?h` checked`:''}>Notizen mitschicken</label><label class="chk"><input type="checkbox" data-chg="aw.t"${S.awT?h` checked`:''}>Tagebuch, Stimmung und Rückblicke mitschicken</label>
 <form data-sub="aw.w"><label class="fe wide"><span>Was sonst noch wichtig ist</span><textarea class="f" name="w" maxlength="3000" placeholder="Was hat sich geändert, was steht bevor, was macht dir Sorgen?">${w}</textarea></label><button type="submit" class="b klein mt"${P.dis()}>Merken</button></form></div></details>${wohin()}
 ${z&&!L?ergebnis(z):!L?h`<p class="mut mt">Hier erscheinen dann der nächste Schritt, eine Einschätzung deiner Erfolge und der Richtung, neue Entwicklungen mit Quellen und Vorschläge, die du einzeln übernehmen kannst.</p>`:''}`}});
P.cmd({fn:'auswertung',name:'Plan von Claude auswerten lassen',run:()=>P.go('auswertung')});
P.mod.auswertung={bestand,lies,ausJson,wirkung,opsFuer,einzeln,fragenText,sucheText,haupt,saubFr,pack,A,SP,alle};
}
