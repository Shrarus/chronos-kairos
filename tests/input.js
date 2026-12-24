/* What people type: quick entry and search in English and German side by side. Every line of a group must mean the same.
   The clock stands at Wednesday, 15 September 2027. In numeric dates the day comes first: 3/5 and 3.5. are 3 May. */
const T = require('./lib'),
  {ok, D} = T,
  jetzt = D.HEUTE + 'T10:00:00';

/* [expected fields, English lines, German lines]. Every line is read after the word “Essay”, which must remain as the name. */
const DATUM = [
  [{e: '2027-09-15'}, ['today', 'tonight', 'by today', 'for today', 'by end of day'], ['heute', 'bis heute']],
  [{e: '2027-09-16'}, ['tomorrow', 'by tomorrow', 'due tomorrow'], ['morgen', 'bis morgen']],
  [{e: '2027-09-17'}, ['day after tomorrow', 'the day after tomorrow'], ['übermorgen', 'uebermorgen']],
  [{e: '2027-09-17'}, ['Friday', 'friday', 'Fri', 'fri', 'by Friday', 'on Friday', 'until Fri', 'for Friday', 'this Friday', 'coming Friday', 'due Friday', 'deadline Friday'], ['Freitag', 'Fr', 'bis Freitag', 'am Fr', 'diesen Freitag', 'kommenden Freitag', 'fällig Freitag', 'spätestens Freitag']],
  [{e: '2027-09-19'}, ['Sunday', 'by Sun', 'on Sunday'], ['Sonntag', 'bis So', 'am Sonntag']],
  [{e: '2027-09-20'}, ['next Monday', 'Monday', 'by Mon'], ['nächsten Montag', 'Montag', 'bis Mo']],
  [{e: '2027-09-24'}, ['next Friday', 'by next Friday'], ['nächsten Freitag', 'bis nächsten Freitag']],
  [{e: '2027-09-19'}, ['this weekend', 'at the weekend', 'on the weekend', 'over the weekend', 'by the weekend'], ['dieses Wochenende', 'am Wochenende', 'bis zum Wochenende']],
  [{e: '2027-09-26'}, ['next week', 'by next week', 'next weekend'], ['nächste Woche', 'bis nächste Woche', 'nächstes Wochenende']],
  [{e: '2028-05-03'}, ['3 May', '3rd May', '3rd of May', 'May 3', 'May 3rd', 'by 3 May', 'on the 3rd of May', '3/5', 'by 3/5', 'on 3/5', '3.5.', 'by 3.5.', '3/5/2028', '3/5/28', '2028-05-03', '3 May 2028', 'May 3, 2028', 'by May 3 2028'], ['3. Mai', 'am 3. Mai', 'bis zum 3. Mai', '3.5.', 'am 3.5', 'bis 3.5.', '3.5.2028', '3.5.28', '2028-05-03', '3. Mai 2028']],
  [{e: '2027-10-04'}, ['4 October', 'Oct 4', '4/10', 'Monday 4 October', 'Mon, 4 Oct 2027', 'Monday, October 4', 'Monday the 4th of October'], ['4. Oktober', '4. Okt', '4.10.', 'Montag 4. Oktober', 'Mo, 4.10.2027', 'Montag, den 4. Oktober']],
  [{e: '2027-12-24'}, ['24 Dec', 'Dec 24', '24 December', '24/12', '24.12.', '24.12.2027'], ['24. Dez', '24. Dezember', '24.12.', '24.12.2027']],
  [{e: '2027-10-06'}, ['in 3 weeks', 'in three weeks'], ['in 3 Wochen', 'in drei Wochen']],
  [{e: '2027-09-22'}, ['in a week', 'in 7 days'], ['in einer Woche', 'in 7 Tagen']],
  [{e: '2027-11-15'}, ['in 2 months', 'in two months'], ['in 2 Monaten', 'in zwei Monaten']],
  [{e: '2028-09-15'}, ['in a year', 'in one year'], ['in einem Jahr']],
  [{e: '2027-09-30'}, ['end of the month', 'by the end of the month', 'by month-end', 'by September', 'this month'], ['Ende des Monats', 'bis Ende des Monats', 'bis Monatsende', 'bis September', 'diesen Monat']],
  [{e: '2027-10-31'}, ['next month', 'end of next month', 'October 2027', 'in October'], ['nächsten Monat', 'Ende nächsten Monats', 'Oktober 2027', 'im Oktober']],
  [{e: '2027-12-31'}, ['end of the year', 'by year-end', 'by year end', 'by December', 'Q4', 'by the fourth quarter', 'next quarter', 'this year'], ['Ende des Jahres', 'bis Jahresende', 'bis Dezember', 'Q4', 'bis 4. Quartal', 'nächstes Quartal', 'dieses Jahr']],
  [{e: '2028-03-10'}, ['early March', 'beginning of March', 'at the start of March'], ['Anfang März']],
  [{e: '2028-03-15'}, ['mid-March', 'mid March', 'middle of March'], ['Mitte März']],
  [{e: '2028-03-31'}, ['late March', 'end of March', 'in March', 'by Mar', 'March 2028', 'Q1', 'Q1 2028', '1st quarter 2028'], ['Ende März', 'im März', 'bis Mrz', 'März 2028', 'Q1', '1. Quartal 2028']],
  [{e: '2028-12-31'}, ['by 2028', 'next year', 'end of 2028', 'late 2028', 'in the year 2028'], ['bis 2028', 'nächstes Jahr', 'Ende 2028', 'im Jahr 2028']],
  [{e: '2027-10-10'}, ['W40', 'CW 40', 'CW40', 'in week 40', 'by week 40', 'week 40 2027'], ['KW 40', 'KW40', 'bis KW 40', 'KW 40 2027']],
];
const ZEITRAUM = [
  [{s: '2028-05-03', e: '2028-05-10'}, ['3 to 10 May', '3-10 May', 'May 3-10', 'May 3 to 10', 'from 3 to 10 May', 'from 3 May to 10 May', 'from May 3 until May 10', '3/5-10/5', '3/5 to 10/5', 'from 3/5 to 10/5', '3.5.-10.5.'], ['3. bis 10. Mai', 'vom 3. bis 10. Mai', '3.5.-10.5.', '3.-10.5.', 'vom 3.5. bis 10.5.', '3.5. bis 10.5.']],
  [{s: '2027-09-20', e: '2027-09-22'}, ['Mon to Wed', 'from Mon to Wed', 'from Monday until Wednesday', 'Monday to Wednesday'], ['Mo bis Mi', 'von Mo bis Mi', 'von Montag bis Mittwoch', 'Montag bis Mittwoch']],
  [{s: '2027-09-20'}, ['from Monday', 'starting Monday', 'starting on Monday', 'as of Monday'], ['ab Montag', 'ab Mo']],
  [{s: '2028-05-03'}, ['from 3 May', 'from 3/5', 'starting May 3', 'from the 3rd of May'], ['ab 3. Mai', 'ab 3.5.', 'ab dem 3. Mai']],
  [{s: '2028-05-03', e: '2028-06-10'}, ['from 3/5 until 10/6', 'from 3 May, due 10 June', 'starting 3 May by June 10'], ['ab 3.5. bis 10.6.', 'ab 3. Mai, fällig 10. Juni']],
];
const DAUER = [
  [{h: 2}, ['2h', '2 h', '2 hrs', '2 hours', 'two hours', 'for 2 hours', 'about 2 hours', '120min', '120 minutes'], ['2h', '2 Std', '2 Stunden', 'zwei Stunden', 'für 2 Stunden', 'ca. 2 Stunden', '120min', '120 Minuten']],
  [{h: 1.5}, ['1.5h', '1.5 hours', '1,5 h', '90min', '90 mins', '1:30 h', '1h30', '1h30m', '1h 30m', '1 hour 30 minutes', '1 hour and 30 minutes', 'an hour and a half', 'one and a half hours'], ['1,5h', '1,5 Stunden', '1.5 h', '90min', '90 Minuten', '1:30 h', '1h30', '1 h 30 min', '1 Stunde 30 Minuten', 'anderthalb Stunden', 'eineinhalb Stunden']],
  [{h: 0.5}, ['half an hour', 'a half hour', '30 min', '30 minutes', '0.5 h'], ['halbe Stunde', 'eine halbe Stunde', '30 min', '30 Minuten', '0,5 h']],
  [{h: 1}, ['1h', 'an hour', 'one hour', '60 min', 'around an hour'], ['1h', 'eine Stunde', '1 Stunde', '60 min', 'etwa eine Stunde']],
];
const KOSTEN = [
  [{c: 50}, ['€50', '€ 50', '50 €', '50€', '50 euros', '50 EUR', 'EUR 50'], ['50 €', '50€', '50 Euro', '50 EUR']],
  [{c: 1234}, ['€1,234', '€1234', '1,234 €', '1.234 €'], ['1.234 €', '1234 €']],
  [{c: 1234.5}, ['€1,234.50', '€1234.5', '1,234.50 €'], ['1.234,50 €', '1234,5 €']],
  [{c: 12.5}, ['€12.50', '12.50 €'], ['12,50 €', '12,5 €']],
];
const TAKT = [
  [{rc: 'tag', e: '2027-09-15'}, ['daily', 'every day', 'each day'], ['täglich', 'jeden Tag']],
  [{rc: 'woche', e: '2027-09-15'}, ['weekly', 'every week'], ['wöchentlich', 'jede Woche']],
  [{rc: 'woche', rn: 2, e: '2027-09-15'}, ['every 2 weeks', 'every two weeks', 'every other week', 'every second week', 'fortnightly'], ['alle 2 Wochen', 'alle zwei Wochen', 'jede zweite Woche', 'jede 2. Woche']],
  [{rc: 'monat', e: '2027-09-15'}, ['monthly', 'every month'], ['monatlich', 'jeden Monat']],
  [{rc: 'monat', rn: 3, e: '2027-09-15'}, ['quarterly', 'every quarter', 'every 3 months'], ['jedes Quartal', 'alle 3 Monate']],
  [{rc: 'jahr', e: '2027-09-15'}, ['yearly', 'annually', 'every year'], ['jährlich', 'jedes Jahr']],
  [{rc: 'werktag', e: '2027-09-15'}, ['weekdays', 'on weekdays', 'every weekday'], ['werktags', 'jeden Werktag']],
  [{rc: 'woche', e: '2027-09-20'}, ['every Monday', 'every Mon', 'Mondays', 'on Mondays'], ['jeden Montag', 'jeden Mo', 'montags']],
  [{rc: 'woche', rn: 2, e: '2027-09-20'}, ['every other Monday', 'every 2nd Monday'], ['jeden zweiten Montag', 'jeden 2. Montag']],
  [{rc: 'woche', e: '2027-09-16', mehr: ['2027-09-20']}, ['every Monday and Thursday', 'every Mon and Thu', 'every Mon, Thu', 'on Mondays and Thursdays'], ['jeden Montag und Donnerstag', 'jeden Mo und Do', 'montags und donnerstags']],
  [{rc: 'woche', rb: '2027-12-31', e: '2027-09-15'}, ['every week until December', 'weekly until the end of the year', 'weekly by year-end'], ['jede Woche bis Dezember', 'wöchentlich bis Jahresende']],
  [{rc: 'woche', e: '2027-10-04'}, ['every Monday from October', 'every Monday starting October'], ['jeden Montag ab Oktober']],
];
const UHR = [
  [{pt: '15:00', e: '2027-09-16', pd: '2027-09-16'}, ['tomorrow at 3pm', 'tomorrow 3pm', 'tomorrow at 3 pm', 'tomorrow 3 p.m.', 'tomorrow at 15:00', 'at 3 PM tomorrow'], ['morgen um 15 Uhr', 'morgen 15 Uhr', 'morgen um 15:00', 'um 15 Uhr morgen']],
  [{pt: '09:30'}, ['at 9:30', '9:30 am', '9:30am', 'at 9.30 am'], ['um 9:30', 'um 9.30 Uhr', '9:30 Uhr']],
  [{pt: '09:00', e: '2027-09-20', pd: '2027-09-20'}, ['9 am Monday', 'Monday at 9am', "Monday at 9 o'clock", 'Monday 9 o’clock'], ['Montag 9 Uhr', 'am Montag um 9 Uhr', '9 Uhr am Montag']],
  [{pt: '12:00'}, ['at noon', '12 pm', 'at 12:00'], ['um 12 Uhr', '12 Uhr']],
  [{pt: '00:00'}, ['12 am', '12am'], ['0 Uhr', 'um 0:00']],
];
/* Whole lines: [English, German, fields, English name, German name] */
const ZEILEN = [
  ['Read chapter tomorrow 2h #study', 'Kapitel lesen morgen 2h #study', {e: '2027-09-16', h: 2, tg: 'study'}, 'Read chapter', 'Kapitel lesen'],
  ['3 May hand in documents, €20, !7', '3. Mai Unterlagen abgeben, 20 €, !7', {e: '2028-05-03', c: 20, nu: 7}, 'hand in documents', 'Unterlagen abgeben'],
  ['An hour of vocab every day at 8am until December', 'Vokabeln jeden Tag 1h um 8 Uhr bis Dezember', {h: 1, rc: 'tag', pt: '08:00', rb: '2027-12-31', e: '2027-09-15', pd: '2027-09-15'}, 'vocab', 'Vokabeln'],
  ['Call back Friday // ask by Monday', 'Zurückrufen Freitag // bis Montag fragen', {e: '2027-09-17'}, 'Call back', 'Zurückrufen'],
  ['Sun 3/10 hike', 'Am So 3.10. Wanderung', {e: '2027-10-03'}, 'hike', 'Wanderung'],
];
/* These lines are names and nothing else */
const NURTEXT = [
  'Do the laundry', 'To Do list', 'What can I do', 'Sat nav update', 'Sun cream', 'sat with Anna', 'sun tan', 'I wed Anna', 'You may go', 'march to the shop', 'March on', 'May report', 'work on March report',
  'weekly report', 'daily standup prep', 'second hand shop', 'first draft', 'a book', 'one more thing', 'read 3 chapters', '10 pages of notes', '24/7 support', '3/5 of the book', 'version 3.5', '3.5 % more', '13/25', '31/2 test',
  'by the way', 'by train', 'on time', 'on hold', 'due diligence', 'at home', 'from Anna', 'photos from 2024', 'letter from A to B', 'Start with chapter 1', 'end of story', 'late show', 'early bird', 'in 2 hours', 'in 10 min', 'in an hour',
  'every time', 'next step', 'this one', 'meeting at 9', 'week 40', 'shift from 9am to 5pm', 'budget for March', '“by Friday” read', '"by 3 May" read',
  'so geht das', 'Fassung 3.5 prüfen', 'in 2 Stunden', 'in Form bringen', 'ab und zu', 'von Anna', 'März Bericht', '1. Kapitel', 'Woche 12',
];
/* Search: every query of a group must find the same entries. The first one is English, the ones after “|” come from German plans. */
const SUCHE = [
  'area:money b:money area:mon | bereich:geld b:geld', 'area:career | bereich:beruf', 'area:degrees | bereich:abschlüsse bereich:studium', 'area:visibility | bereich:sichtbarkeit', 'area:projects area:my | bereich:eigene bereich:projekt', 'area:life | bereich:leben',
  'status:open | status:offen', 'status:progress status:running | status:läuft status:laeuft', 'status:done status:completed | status:fertig status:erledigt', 'status:parked | status:geparkt',
  'is:open | ist:offen', 'is:progress | ist:läuft', 'is:done | ist:fertig', 'is:parked | ist:geparkt',
  'is:overdue | ist:überfällig ist:ueberfaellig', 'is:goal | ist:ziel', 'is:stage | ist:etappe', 'is:step | ist:schritt', 'is:today | ist:heute', 'is:week | ist:woche', 'is:suggestion | ist:vorschlag',
  'with:date has:date | mit:datum mit:termin', 'with:start | mit:beginn', 'with:hours with:estimate | mit:stunden mit:schätzung', 'with:cost with:costs | mit:kosten', 'with:note | mit:notiz', 'with:tag with:tags | mit:schlagwort mit:tag', 'with:link | mit:link', 'with:checklist | mit:checkliste', 'with:steps | mit:schritte mit:unterpunkte',
  'without:hours no:hours | ohne:stunden ohne:schätzung', 'without:date | ohne:datum ohne:termin', 'without:note | ohne:notiz',
  'by:march due:march by:mar | bis:märz fällig:märz termin:maerz ende:mär', 'by<1/12/2027 by<2027-12-01 due<1.12.2027 | bis<1.12.2027 fällig<1.12.27 termin<2027-12-01', 'by>=1/12 | bis>=1.12.', 'by:q4 | bis:q4', 'by:today | bis:heute', 'by:tomorrow | bis:morgen', 'by:w40 by:cw40 | bis:kw40', 'by:"next week" | bis:"nächste woche"', 'by:"end of march" | bis:"ende märz"', 'by:"3 may" by:3/5 by:3.5. | bis:"3. mai" bis:3.5.',
  'from:october start:october | ab:oktober beginn:oktober', 'done:2027 completed:2027 | erledigt:2027 fertigam:2027', 'done:"august 2027" | erledigt:"august 2027"',
  'h>4 hours>4 | stunden>4 std>4', 'h:2-5 hours:2-5 | h:2-5 stunden:2-5', 'h:1.5 | h:1,5', 'cost>100 costs>100 c>100 | kosten>100 euro>100', 'title:draft name:draft | titel:draft', 'note:form | notiz:form', 'goal:shed | ziel:shed', 'in:shed under:shed | unter:shed', 'tag:course | schlagwort:course tag:course',
  'benefit>5 nu>5 | nutzen>5', 'urgency>3 | dringlichkeit>3', 'riskoropportunity>5 | risikooderchance>5', 'certainty>60 si>60 | sicherheit>60', 'confidence:7 zv:7 | zuversicht:7', 'enjoyment>3 | freude>3', 'mustdo:yes | pflicht:ja', 'mustdo:no | pflicht:nein', 'planned:2027 plannedfor:2027 pd:2027 | eingeplant:2027 eingeplantam:2027', 'time:09 | uhrzeit:09', 'energy:high en:high | energie:hoch', 'energy:low | energie:niedrig',
  'repeat:daily | wiederholen:täglich', 'repeat:weekly rc:woche | wiederholen:wöchentlich', 'repeatuntil:2028 | wiederholenbis:2028', 'waitingfor:anna | wartetauf:anna', 'followupon:2027 wd:2027 | nachfassenam:2027', 'why:because | warum:because', 'predecessors:draft | vorgänger:draft', 'fixeddate:yes | festertermin:ja', 'checklist:pen | checkliste:pen', 'remindme:onedaybefore | erinnern:einentagvorher',
  '-status:open | -status:offen', '-is:goal | -ist:ziel',
];
/* Queries with several words, compared as a whole */
const SAETZE = [
  ['area:money status:open', 'bereich:geld status:offen'],
  ['status:open or status:done', 'status:offen oder status:fertig'],
  ['(area:money or area:career) -is:goal', '(bereich:geld oder bereich:beruf) -ist:ziel'],
  ['not status:open and is:step', 'nicht status:offen und ist:schritt'],
  ['draft or offers -area:money', 'draft oder offers -bereich:geld'],
  ['is:step h>2 by<1/6/2028 with:cost', 'ist:schritt h>2 bis<1.6.2028 mit:kosten'],
];
/* A plan with every detail the search can ask for */
function plan() {
  const p = D.plan({n: 60}),
    s = Object.keys(p.items).filter(k => k[0] === 's');
  const setz = [
    {n: 'Fill in the form', tg: 'course', lk: 'https://example.org/a', cl: '0 pen\n1 paper', s: '2027-10-05', e: '2028-03-20'}, {s: '2027-10-20', e: '2028-05-03', wy: 'because', ww: 'Anna', wd: '2027-10-01'}, {e: '2027-09-15', dr: 5, fr: 6, mu: 1, pd: '2027-09-15', pt: '09:00', en: '3'},
    {e: '2027-09-16', rc: 'tag', en: '1', al: '1'}, {e: '2027-09-22', rc: 'woche', rb: '2028-02-01', fix: 1}, {e: '2027-10-06', h: 1.5, q: 'vorschlag'}, {e: '2027-09-17', st: 'geparkt', d: ''}, {e: '2027-08-02', st: 'fertig', d: '2027-08-03'}, {e: '2027-08-02', st: 'offen', d: ''}, {e: '2028-03-30', st: 'laeuft', d: '', c: 300},
  ];
  setz.forEach((z, i) => Object.assign(p.items[s[i * 3]], z));
  p.items[Object.keys(p.items).find(k => k[0] === 'g')].zv = '7';
  return p;
}
const lies = (p, l) => p.evaluate(l => l.map(t => { const r = P.mod.bedienung.lies(t); return {t: r.t, v: r.mehr.length ? {...r.v, mehr: r.mehr} : r.v}; }), l);
const gleich = (a, b) => { const s = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]])); return s(a) === s(b); };
const auf = (x = {}) => T.auf({plan: plan(), jetzt, ansicht: 'ziele', ...x});
const alleAn = p => p.evaluate(() => P.schalte(Object.keys(P.FN), true));

async function gruppen(l) {
  const t = await auf();
  await alleAn(t.p);
  for (const [v, en, de] of l)
    for (const [sprache, zeilen] of [['English', en], ['German', de]])
      (await lies(t.p, zeilen.map(z => 'Essay ' + z))).forEach((r, i) => ok(`${sprache}: “${zeilen[i]}”`, r.t === 'Essay' && gleich(r.v, v), r));
}
T.teile({
  datum: () => gruppen([...DATUM, ...ZEITRAUM]),
  mengen: () => gruppen([...DAUER, ...KOSTEN, ...TAKT, ...UHR]),
  zeilen: async () => {
    const t = await auf();
    await alleAn(t.p);
    for (const [en, de, v, ten, tde] of ZEILEN) {
      const [a, b] = await lies(t.p, [en, de]);
      delete a.v.n;
      delete b.v.n;
      ok(`“${en}”`, a.t === ten && gleich(a.v, v), a);
      ok(`“${de}”`, b.t === tde && gleich(b.v, v), b);
    }
    (await lies(t.p, NURTEXT)).forEach((r, i) => ok(`“${NURTEXT[i]}” stays a name`, r.t === NURTEXT[i] && !Object.keys(r.v).length, r));
    /* 9 am Montag is German: “am” belongs to the day */
    ok('German “am” after a number is not a time', (await lies(t.p, ['Seite 9 am Montag']))[0].v.pt === undefined);
  },
  suche: async () => {
    const t = await auf(),
      frag = l => t.p.evaluate(l => l.map(q => { const r = P.mod.bedienung.qBaum(q); return {fremd: r.fremd.length, t: r.b?.t, ids: P.items().filter(x => P.mod.bedienung.qPasst(r.b, x)).map(x => x.id).join(' ')}; }), l);
    await alleAn(t.p);
    const teil = s => s.match(/(?:[^\s"]|"[^"]*")+/g) || [],
      leer = [];
    for (const z of SUCHE) {
      const [en, de] = z.split(' | ').map(teil),
        l = [...en, ...de],
        r = await frag(l);
      r.forEach((x, i) => ok(`${l[i]} means ${l[0]}`, !x.fremd && x.ids === r[0].ids && x.t === r[0].t, {gefunden: x.t, soll: r[0].t, fremd: x.fremd}));
      if (!r[0].ids) leer.push(l[0]);
    }
    ok('every keyword finds something in the plan', !leer.length, leer);
    for (const [en, de] of SAETZE) {
      const [a, b] = await frag([en, de]);
      ok(`“${de}” means “${en}”`, a.ids && a.ids === b.ids && a.t === b.t && !a.fremd && !b.fremd, [a.t, b.t]);
    }
    const [f] = await frag(['colour:red']);
    ok('an unknown keyword is searched as a word', f.fremd === 1 && !f.ids);
  },
  gespeichert: async () => {
    /* A plan from the German version: saved views, a custom field called “Note” */
    const p = plan(),
      s = Object.keys(p.items).filter(k => k[0] === 's')[1];
    p.x['a/alt'] = {t: 'Offenes Geld', v: 'ziele', q: 'bereich:geld status:offen oder ist:überfällig', a: '', y: '', so: 'plan', sp: '', lv: '1', j: '{}', ord: 1};
    p.x['f/note'] = {t: 'Note', ty: 'num', ord: 1};
    p.items[s].u_note = 2;
    const t = await auf({plan: p});
    await alleAn(t.p);
    await t.p.evaluate(() => P.mod.bedienung.anHol('alt'));
    await t.p.clock.runFor(500);
    const r = await t.p.evaluate(() => { const b = P.mod.bedienung, ids = q => { const z = b.qBaum(q); return P.items().filter(x => b.qPasst(z.b, x)).map(x => x.id).join(' ') + (z.fremd.length ? ' unknown' : ''); }; return {q: P.S.q, alt: ids(P.S.q), neu: ids('area:money status:open or is:overdue'), note: ids('note>1'), eigen: ids('mit:note'), notiz: ids('mit:notiz')}; });
    ok('a saved German search is brought back unchanged', r.q === 'bereich:geld status:offen oder ist:überfällig', r.q);
    ok('and finds the same as in English', r.alt.length > 0 && r.alt === r.neu, r);
    ok('a custom field called “Note” keeps its keyword', r.note === s && r.eigen === s && r.notiz !== s, r);
  },
  beispiele: async () => {
    /* Everything the page itself suggests is English and is understood by the page */
    const t = await auf(),
      p = t.p;
    await alleAn(p);
    await p.keyboard.press('n');
    await p.clock.runFor(400);
    const bsp = await p.locator('[data-act="bd.bsp"]').allTextContents();
    ok('three examples in quick entry', bsp.length === 3, bsp);
    (await lies(p, bsp)).forEach((r, i) => ok(`example “${bsp[i]}”`, r.v.e && r.t.length < bsp[i].length && !/\d|#/.test(r.t), r));
    await p.keyboard.press('Escape');
    await p.clock.runFor(300);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    await p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'bd.hilfe'; document.body.append(b); b.click(); b.remove(); });
    await p.clock.runFor(400);
    const q = await p.locator('[data-act="bd.qbsp"]').evaluateAll(l => l.map(b => b.dataset.w)),
      wort = (await p.locator('dialog[open] .bd-dl dd').last().textContent()).trim().split(/\s+/);
    ok('examples in the search help', q.length >= 7, q);
    for (const z of q) ok(`search example ${z}`, await p.evaluate(z => !P.mod.bedienung.qBaum(z).fremd.length, z));
    ok('more keywords are listed', wort.length > 10 && wort.every(w => w.endsWith(':')), wort);
    for (const w of wort) ok(`keyword ${w}`, await p.evaluate(w => P.mod.bedienung.qBaum(w).b === null && !P.mod.bedienung.qBaum(w).fremd.length, w));
    const vorl = await p.evaluate(() => JSON.stringify(P.mod.bedienung.MITG).replace(/"\w+":/g, ''));
    ok('built-in templates without German letters', vorl.length > 500 && !/[äöüß]|\b(und|der|die|das|mit)\b/i.test(vorl), vorl.match(/.{20}([äöüß]|\b(und|der|die|das|mit)\b).{20}/i)?.[0]);
  },
});
