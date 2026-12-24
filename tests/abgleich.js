/* Abgleich mit GitHub, gegen ein nachgebautes GitHub im Speicher. Kein Aufruf geht ins Netz. */
const T = require('./lib'), { ok, D } = T, { GitHub, KEY, ZU } = require('./github');
const E = (t, x = {}) => ({ t, st: 'offen', b: 'leben', u: 1000, ...x });
const auf = (gh, plan, mit = true, lager = {}) => T.auf({ w: 1200, h: 800, ansicht: 'ziele', mv: false, ruhe: true, warte: 350, plan: plan || 'leer', netz: gh.netz, stumm: true, lager: { ...(mit ? { 'kairos2-zugang': ZU } : { 'kairos2-start': 1 }), ...lager } });
const sync = t => t.p.evaluate(async () => { await Store.sync(); return { m: Store.mode, a: Store.art, t: Store.msg }; });
const dat = t => t.p.evaluate(() => Store.data);
const put = (t, ops) => t.p.evaluate(o => Store.put(o), ops);
/* prüfen und verbinden wie der Dialog: ergibt {ok} oder {art, text} */
const verbinde = (t, c = {}, o) => t.p.evaluate(async ([c, o]) => { try { const z = await Store.pruefe(c); await Store.connect(z, o); return { ok: 1, fern: z.fern, eigen: z.eigen, owner: z.owner, m: Store.mode }; } catch (e) { return { art: e.art, text: e.message, m: Store.mode, cred: Store.cred }; } }, [{ ...ZU, ...c }, o]);

T.run(async () => {
  /* ---- Erste Verbindung ---- */
  let gh = new GitHub(), a = await auf(gh, null, false), r = await verbinde(a, { owner: '' });
  ok('leeres Gerät, leeres Repository', r.ok && r.owner === 'mara-test' && r.fern === null && r.m === 'ok', r);
  ok('Datei entsteht sofort', gh.plan && gh.plan.v === 2 && !Object.keys(gh.plan.items).length, gh.plan);
  await a.p.close();

  gh = new GitHub(); a = await auf(gh, D.plan({ n: 60 }), false); r = await verbinde(a);
  const n = Object.keys((await dat(a)).items).length;
  ok('gefülltes Gerät, leeres Repository', r.ok && n > 50 && Object.keys(gh.plan.items).length === n, r);
  ok('Datei hat eine Zeile je Eintrag', gh.repo.datei.toString().split('\n').length > n);
  ok('Schlüssel steht nicht in der Datei', !gh.repo.datei.includes('github_pat'));
  ok('Schlüssel steht nicht in der Sicherung', !(await a.p.evaluate(() => Store.pack())).includes('github_pat'));

  let b = await auf(gh, null, false); r = await verbinde(b);
  ok('zweites, leeres Gerät bekommt alles', r.ok && r.fern === n && Object.keys((await dat(b)).items).length === n, r);
  ok('dabei entsteht kein neuer Stand', gh.repo.commits.length === 1, gh.repo.commits.length);

  /* ---- Zwei Geräte ändern gleichzeitig ---- */
  await a.p.evaluate(() => Store.put([['neu-a', { t: 'Nur A', st: 'offen', b: 'leben', u: 1 }]])); await sync(a);
  await b.p.evaluate(() => Store.put([['neu-b', { t: 'Nur B', st: 'offen', b: 'geld', u: 1 }]])); await sync(b); await sync(a);
  let da = await dat(a), db = await dat(b);
  ok('verschiedene Einträge: beide auf beiden Geräten', da.items['neu-a'] && da.items['neu-b'] && db.items['neu-a'] && db.items['neu-b']);
  gh.aus = true;
  await put(a, [['neu-a', { t: 'Titel von A', st: 'offen', b: 'leben', u: 2 }], ['l/m1/2027-09', { '01': 5 }], ['t/neu-a/2027-09', { '01': 30 }]]);
  await put(b, [['neu-a', { t: 'Nur A', st: 'offen', b: 'leben', e: '2027-10-01', u: 3 }], ['l/m1/2027-09', { '02': 7 }], ['t/neu-a/2027-09', { '01': 15 }]]);
  r = await sync(a); ok('ohne Netz: offline, nichts verloren', r.m === 'offline' && (await dat(a)).items['neu-a'].t === 'Titel von A', r); await sync(b);
  ok('ohne Netz neu laden: Änderung noch da', await (async () => { await a.p.reload(); await a.p.waitForTimeout(300); return (await dat(a)).items['neu-a'].t === 'Titel von A'; })());
  gh.aus = false; await sync(a); await sync(b); await sync(a); da = await dat(a); db = await dat(b);
  ok('selber Eintrag, verschiedene Felder: beides bleibt', da.items['neu-a'].t === 'Titel von A' && da.items['neu-a'].e === '2027-10-01', da.items['neu-a']);
  ok('Tageswerte beider Geräte bleiben', da.x['l/m1/2027-09']['01'] === 5 && da.x['l/m1/2027-09']['02'] === 7);
  ok('Minuten werden addiert', da.x['t/neu-a/2027-09']['01'] === 45, da.x['t/neu-a/2027-09']);
  ok('beide Geräte gleich', await a.p.evaluate(o => { const s = JSON.stringify; return s(Object.keys(Store.data.items).sort()) === s(Object.keys(o.items).sort()); }, db));
  await put(a, [['neu-a', { ...da.items['neu-a'], t: 'A zuletzt' }]]); await put(b, [['neu-a', { ...da.items['neu-a'], t: 'B zuletzt' }]]);
  await Promise.all([sync(a), sync(b)]); await sync(a); await sync(b); await sync(a);
  ok('selbes Feld: am Ende derselbe Wert auf beiden', (await dat(a)).items['neu-a'].t === (await dat(b)).items['neu-a'].t);
  await put(a, [['neu-b', null]]); await put(b, [['neu-b', { t: 'B lebt', st: 'offen', b: 'geld', u: 9 }]]); await sync(a); await sync(b); await sync(a);
  ok('gelöscht gegen geändert: die Änderung bleibt', (await dat(a)).items['neu-b']?.t === 'B lebt');
  await put(a, [['neu-b', null], ['neu-c', E('Dazu')]]); await sync(a); await sync(b);
  ok('gelöscht kommt auf dem anderen Gerät an', !(await dat(b)).items['neu-b']);
  await b.p.close();

  /* ---- Konflikte und Störungen ---- */
  let k = 0; gh.vor = (m, u) => m === 'PUT' && k++ < 2 ? [k === 1 ? 409 : 422, { message: 'x' }] : null;
  await put(a, [['k1', E('Konflikt')]]); r = await sync(a);
  ok('409 und 422: neuer Versuch gelingt', r.m === 'ok' && gh.plan.items.k1 && k === 3, [r, k]);
  gh.vor = m => m === 'PUT' ? [409, { message: 'x' }] : null; await put(a, [['k2', E('Dauerkonflikt')]]); r = await sync(a);
  ok('dauernder Konflikt: Fehler, Daten bleiben', r.m === 'fehler' && r.a === 'konflikt' && !!(await dat(a)).items.k2, r);
  gh.vor = m => m === 'PUT' ? [502, { message: 'x' }] : null; r = await sync(a); ok('502 gilt als offline', r.m === 'offline', r);
  gh.vor = null; r = await sync(a); ok('danach nachgeholt', r.m === 'ok' && !!gh.plan.items.k2, r);
  /* GitHub liefert kurz nach dem Speichern noch den alten Stand */
  const vorher = gh.repo.datei; await put(a, [['frisch', E('Gerade gespeichert')]]); await sync(a); gh.alt = vorher; await sync(a);
  ok('veralteter Stand dreht nichts zurück', !!(await dat(a)).items.frisch); gh.alt = null; await sync(a);
  ok('Unverändertes kommt als 304', await (async () => { const l = gh.log.length; await sync(a); return gh.log.length === l + 1; })());
  /* Änderung, während gerade gesendet wird */
  await a.p.evaluate(async () => { Store.put([['w1', { t: 'Eins', st: 'offen', b: 'leben', u: 1 }]]); const s = Store.sync(); await new Promise(r => setTimeout(r, 5)); Store.put([['w2', { t: 'Zwei', st: 'offen', b: 'leben', u: 1 }]]); await s; await Store.sync(); });
  ok('Änderung während des Sendens geht nicht verloren', gh.plan.items.w1 && gh.plan.items.w2);

  /* ---- Schlüssel und Rechte im Betrieb ---- */
  gh.schluessel[KEY].abgelaufen = true; await put(a, [['spaet', E('Nach Ablauf')]]); r = await sync(a);
  ok('abgelaufener Schlüssel: klare Meldung', r.a === 'schluessel' && /neuen ein/.test(r.t) && !!(await dat(a)).items.spaet, r);
  const NEU = 'github_pat_TEST1111111111111111111111'; gh.schluessel[NEU] = { login: 'mara-test', repos: ['kairos-daten'], schreiben: true };
  r = await verbinde(a, { key: NEU }); ok('neuer Schlüssel holt alles nach', r.ok && !!gh.plan.items.spaet, r);
  gh.schluessel[NEU].grenze = true; r = await sync(a); ok('Grenze von GitHub wird nicht als fehlendes Recht gemeldet', r.a === 'grenze', r); gh.schluessel[NEU].grenze = false;
  gh.repo.private = false; await put(a, [['geheim', E('Nicht öffentlich')]]); r = await sync(a);
  ok('öffentlich geworden: nichts wird gespeichert', r.a === 'oeffentlich' && !gh.plan.items.geheim, r); gh.repo.private = true; await sync(a);
  const gut = gh.repo.datei; gh.commit(Buffer.from('{"v":2,"items":{')); r = await sync(a);
  ok('beschädigte Datei: Fehler, Plan bleibt', r.a === 'kaputt' && !!(await dat(a)).items.geheim, r);
  await a.p.evaluate(() => Store.ersetze()); ok('beschädigte Datei durch diesen Plan ersetzt', !!gh.plan.items.geheim && await a.p.evaluate(() => Store.mode) === 'ok');
  gh.commit(Buffer.from(gut.toString().replace('"v":2', '"v":3'))); r = await sync(a); ok('neuere Fassung wird nicht überschrieben', r.a === 'neuer', r); gh.commit(gut); await sync(a);
  ok('Verlauf und frühere Fassung', await a.p.evaluate(async () => { const l = await Store.verlauf(); const f = await Store.fassung(l[0].sha); return l.length > 5 && Object.keys(f.items).length > 50; }));
  gh.repo.datei = null; r = await sync(a); ok('Datei auf GitHub gelöscht: entsteht neu', r.m === 'ok' && Object.keys(gh.plan.items).length > 50, r);
  await a.p.close();

  /* ---- Prüfung beim Einrichten: genaue Antworten, nichts bleibt hängen ---- */
  gh = new GitHub(); gh.leg({ items: { z1: E('Fern') } }); a = await auf(gh, { items: { h1: E('Hier') } }, false);
  const P = (s, x) => (gh.schluessel[s] = { login: 'mara-test', repos: ['kairos-daten'], schreiben: true, ...x }, s);
  const falsch = async (name, c, art, muster) => { const r = await verbinde(a, c); ok(name, r.art === art && muster.test(r.text) && !r.cred && r.m === 'lokal' && Object.keys((await dat(a)).items).join() === 'h1', r); };
  await falsch('falscher Schlüssel', { key: 'github_pat_FALSCH00000000000000' }, 'schluessel', /ungültig/);
  await falsch('halber Schlüssel', { key: 'github' }, 'form', /ganzen Schlüssel/);
  await falsch('Schlüssel einer KI', { key: 'sk-ant-api03-test-test-test-test' }, 'form', /KI/);
  await falsch('Leerzeichen im Namen', { owner: 'mara test' }, 'form', /Kontoname/);
  await falsch('Pfad als Repository', { repo: '..' }, 'form', /Repository/);
  await falsch('Schlüssel ohne Repository', { key: P('github_pat_OHNE0000000000000000', { repos: [] }) }, 'repo', /Only select repositories/);
  await falsch('Repository heißt anders', { repo: 'kairos-datei' }, 'repo', /Er gilt für: kairos-daten/);
  await falsch('Konto heißt anders', { owner: 'mara-tset' }, 'name', /„mara-test“/);
  await falsch('nur Leserecht', { key: P('github_pat_LESEN000000000000000', { schreiben: false }) }, 'recht', /Read and write/);
  gh.repo.private = false; await falsch('öffentliches Repository', {}, 'oeffentlich', /öffentlich/); gh.repo.private = true;
  gh.repo.archived = true; await falsch('archiviertes Repository', {}, 'recht', /archiviert/); gh.repo.archived = false;
  gh.aus = true; await falsch('kein Netz', {}, 'netz', /Internetverbindung/); gh.aus = false;
  const leer = new GitHub(); Object.assign(leer.schluessel[KEY], { schreiben: false }); gh.repo = leer.repo; gh.schluessel[KEY].schreiben = false;
  await falsch('nur Leserecht, leeres Repository', {}, 'recht', /Read and write/); gh.schluessel[KEY].schreiben = true;
  gh.repo = new GitHub().repo; gh.leg({ items: { z1: E('Fern') } });
  r = await verbinde(a, { key: ` ${KEY}\n` }); da = await dat(a);
  ok('Leerraum um den Schlüssel stört nicht, beide Pläne zusammen', r.ok && r.fern === 1 && r.eigen === 1 && da.items.h1 && da.items.z1 && gh.plan.items.h1, r);
  await a.p.evaluate(() => Store.forget()); ok('vom Gerät entfernt', await a.p.evaluate(() => !localStorage['kairos2-daten'] && !localStorage['kairos2-zugang'])); await a.p.close();

  a = await auf(gh, { items: { weg: E('Beispiel') } }, false); r = await verbinde(a, {}, { nur: true });
  ok('nur den Plan von GitHub nehmen', r.ok && !(await dat(a)).items.weg && !!(await dat(a)).items.z1 && !gh.plan.items.weg, r); await a.p.close();

  /* Beide Seiten kennen den Eintrag, aber keinen gemeinsamen Stand (zum Beispiel nach einer geladenen Sicherung) */
  gh = new GitHub(); gh.leg({ items: { a: E('fern alt', { u: 10 }), c: E('fern neu', { u: 90 }) }, x: { 't/a/2027-09': { '01': 30, '02': 10 }, 'l/m/2027-09': { '03': 1 } } });
  a = await auf(gh, { items: { a: E('hier neu', { u: 50 }), c: E('hier alt', { u: 20 }) }, x: { 't/a/2027-09': { '01': 45 }, 'l/m/2027-09': { '04': 2 } } }, false); await verbinde(a); da = await dat(a);
  ok('erste Begegnung: die neuere Änderung gilt', da.items.a.t === 'hier neu' && da.items.c.t === 'fern neu', da.items);
  ok('erste Begegnung: Zeiten nicht doppelt, Werte ergänzt', da.x['t/a/2027-09']['01'] === 45 && da.x['t/a/2027-09']['02'] === 10 && da.x['l/m/2027-09']['03'] === 1 && da.x['l/m/2027-09']['04'] === 2, da.x); await a.p.close();

  /* ---- Große Dateien und voller Browserspeicher ---- */
  gh = new GitHub(); const viele = {}; for (let i = 0; i < 3000; i++) viele['g' + i] = E('Eintrag ' + i, { n: 'Notiz mit Umlauten äöüß '.repeat(16) }); gh.leg({ items: viele });
  ok('Testdatei über 1 MB', gh.repo.datei.length > 1e6, gh.repo.datei.length);
  a = await auf(gh, null, false); r = await verbinde(a); ok('große Datei kommt an', r.ok && r.fern === 3000 && /äöüß/.test((await dat(a)).items.g7.n), r);
  ok('gleicher Stand liegt nur einmal auf dem Gerät', await a.p.evaluate(() => JSON.parse(localStorage['kairos2-daten']).b === 1));
  await put(a, [['nach', E('Danach')]]); r = await sync(a); ok('große Datei wird gespeichert', r.m === 'ok' && !!gh.plan.items.nach, r);
  await a.p.evaluate(() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'kairos2-daten') throw new DOMException('voll', 'QuotaExceededError'); return s.call(this, k, v); }; });
  await put(a, [['voll', E('Kein Platz mehr')]]); r = await sync(a);
  ok('voller Browserspeicher: Änderung geht trotzdem zu GitHub', !!gh.plan.items.voll && !!(await dat(a)).items.voll && r.a === 'voll' && /auf GitHub gesichert/.test(r.t), r); await a.p.close();

  /* ---- Von selbst: nach einer Änderung, beim Zurückkommen, zwei Fenster auf einem Gerät ---- */
  gh = new GitHub(); gh.leg({ items: { a: E('Anfang') } }); a = await auf(gh, null); const zwei = await a.c.newPage(); await zwei.goto(a.url + '#ziele'); await zwei.waitForTimeout(400);
  await a.p.evaluate(() => P.save([P.neu({ id: 'selbst', t: 'Von selbst' })], 'Angelegt')); await a.p.waitForTimeout(2700);
  ok('speichert nach zwei Sekunden von selbst', !!gh.plan.items.selbst); ok('zweites Fenster sieht es', await zwei.evaluate(() => !!Store.data.items.selbst));
  ok('nur ein neuer Stand', gh.repo.commits.length === 2, gh.repo.commits.length);
  gh.schluessel[KEY].abgelaufen = true; await sync(a); const l = gh.log.length; await a.p.evaluate(() => { dispatchEvent(new Event('online')); document.dispatchEvent(new Event('visibilitychange')); }); await a.p.waitForTimeout(200);
  ok('mit abgelaufenem Schlüssel fragt er nicht ständig nach', gh.log.length === l, gh.log.slice(l));
});
