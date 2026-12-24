/* Was im Alltag schiefgeht: Funkloch beim Speichern, offene Fenster, alte Sicherungen, volle Speicher, kaputte Dateien.
   Geprüft wird gegen ein nachgebautes GitHub, dass dabei nichts verloren geht. Aufruf: node tests/notfall.js [antwort,offen,...] */
const T = require('./lib'), { ok } = T, { GitHub, KEY, ZU } = require('./github');
const E = (t, x = {}) => ({ t, st: 'offen', b: 'leben', u: 1000, ...x }), M = 't/a/2027-09';
const auf = (gh, plan, mit = true, o = {}) => T.auf({ w: 1200, h: 800, ansicht: 'ziele', mv: false, ruhe: true, warte: 350, plan: plan || 'leer', netz: gh.netz, stumm: true, ...o, lager: { ...(mit ? { 'kairos2-zugang': ZU } : { 'kairos2-start': 1 }), ...o.lager } });
const sync = t => t.p.evaluate(async () => { await Store.sync(); return { m: Store.mode, a: Store.art, t: Store.msg }; });
const dat = t => t.p.evaluate(() => Store.data);
const put = (t, ops) => t.p.evaluate(o => P.save(o, 'Geändert'), ops);
const verbinde = (t, z, o) => t.p.evaluate(async ([z, o]) => { try { await Store.connect(await Store.pruefe(z), o); return Store.mode; } catch (e) { return e.message; } }, [z, o]);
const fenster = async (t, ms = 400) => { const p = await t.c.newPage(); await p.goto(t.url + '#ziele'); await p.waitForTimeout(ms); return { ...t, p }; };
const neustart = async t => { await t.p.reload(); await t.p.waitForTimeout(400); };
const voll = t => t.p.evaluate(() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'kairos2-daten') throw new DOMException('voll', 'QuotaExceededError'); return s.call(this, k, v); }; });

T.teile({
  /* Die Datei kommt bei GitHub an, die Antwort aber nicht zurück */
  async antwort() {
    const gh = new GitHub(); gh.leg({ items: { a: E('A') }, x: { [M]: { '01': 30 } } });
    let weg = false; const netz = async (r, u) => { const q = r.request(); if (weg && q.method() === 'PUT') { weg = false; gh.antwort('PUT', u, await q.allHeaders(), q.postData()); return r.abort('connectionreset'); } return gh.netz(r, u); };
    const a = await auf(gh, null, true, { netz }), min = () => gh.plan.x[M]['01'];
    await put(a, [[M, { '01': 45 }]]); weg = true; let r = await sync(a);
    ok('Antwort fehlt: offline, obwohl gespeichert', r.m === 'offline' && min() === 45, r);
    await neustart(a); r = await sync(a); ok('nach dem Neustart zählen die Minuten nicht doppelt', r.m === 'ok' && min() === 45, [r, min()]);
    const b = await auf(gh); await put(a, [[M, { '01': 50 }], ['a', E('Von A')]]); weg = true; await sync(a); await a.p.close();
    await sync(b); await b.p.evaluate(() => P.patch('a', { t: 'Danach von B' }, 'x')); await sync(b);
    const c = await fenster(a); r = await sync(c);
    ok('auch nicht, wenn ein anderes Gerät dazwischen schreibt', r.m === 'ok' && min() === 50, [r, min()]);
    ok('und dessen neuerer Titel bleibt', gh.plan.items.a.t === 'Danach von B', gh.plan.items.a);
    ok('danach ist nichts mehr unterwegs', await c.p.evaluate(() => !Store.dirty() && !JSON.parse(localStorage['kairos2-daten']).w));
    /* Als abgelehnt gemeldet und trotzdem gespeichert */
    let k = 0; await c.p.route(/contents\/plan\.json/, q => { const d = q.request().postData(); if (d && !k++) { gh.commit(Buffer.from(JSON.parse(d).content, 'base64')); gh.vor = m => m === 'PUT' ? (gh.vor = null, [409, { message: 'x' }]) : null; } return q.fallback(); });
    await put(c, [[M, { '01': 70 }]]); r = await sync(c); ok('als Konflikt gemeldet und doch gespeichert: Minuten stimmen', r.m === 'ok' && k === 1 && min() === 70, [r, k, min()]);
  },
  /* Vom Gerät entfernt, während gerade gesendet wird: kurz davor und solange die Antwort aussteht */
  async entfernt() {
    for (const [was, halt] of [['vor dem Senden', (m, u) => /kairos-daten$/.test(u)], ['beim Senden', m => m === 'PUT']]) {
      const gh = new GitHub(); gh.leg({ items: { a: E('A') } }); const a = await auf(gh); gh.vor = m => m === 'PUT' ? [409, { message: 'x' }] : null; await put(a, [['a', E('B')]]);
      let da; const gekommen = new Promise(r => { da = r; }); await a.p.route(/api\.github\.com/, async q => { if (halt(q.request().method(), q.request().url())) { da(); await new Promise(r => setTimeout(r, 300)); } return q.fallback(); });
      const s = a.p.evaluate(() => Store.sync()); await gekommen; await a.p.evaluate(() => Store.forget()); await s; await a.p.waitForTimeout(100);
      ok('Entfernen ' + was + ': Plan und Schlüssel bleiben weg', await a.p.evaluate(() => !localStorage['kairos2-daten'] && !localStorage['kairos2-zugang'])); await a.p.close();
    }
  },
  /* Ein Eintrag ist offen, der Abgleich bringt Neues */
  async offen() {
    const gh = new GitHub(); gh.leg({ items: { z: E('Ziel'), a: E('Schritt', { p: 'z', e: '2027-10-01', b: '' }), b: E('Zwei', { p: 'z', b: '' }) } }); const a = await auf(gh), b = await auf(gh);
    const speichern = async n => { await a.p.fill('#e-n', n); await a.p.click('#edf [type=submit]'); await a.p.waitForTimeout(80); };
    await a.p.evaluate(() => P.openEd('a')); await b.p.evaluate(() => P.patch('a', { e: '2028-01-15', st: 'laeuft' }, 'x')); await sync(b); await sync(a); await speichern('Notiz'); await sync(a); let x = gh.plan.items.a;
    ok('Speichern überschreibt nur, was hier geändert wurde', x.e === '2028-01-15' && x.st === 'laeuft' && x.n === 'Notiz', x);
    await a.p.evaluate(() => P.openEd('b')); await b.p.evaluate(() => P.save([['b', null]], 'x')); await sync(b); await sync(a); await speichern('Langer Text');
    ok('inzwischen gelöscht: Fenster bleibt offen und sagt es', await a.p.evaluate(() => document.querySelector('#ed').open && /inzwischen gelöscht/.test(document.querySelector('#e-info').textContent) && document.querySelector('#e-n').value === 'Langer Text'));
    await a.p.click('#edf [type=submit]'); await a.p.waitForTimeout(80); x = await a.p.evaluate(() => P.items().find(x => x.n === 'Langer Text'));
    ok('zweites Speichern legt ihn neu an', x?.t === 'Zwei' && x.p === 'z' && !await a.p.evaluate(() => document.querySelector('#ed').open), x);
    await a.p.evaluate(() => P.openEd('a')); await b.p.evaluate(() => P.save([['a', null]], 'x')); await sync(b); await sync(a); await a.p.click('#e-del');
    ok('Löschen eines gelöschten Eintrags schließt nur das Fenster', !await a.p.evaluate(() => document.querySelector('#ed').open) && !a.log.some(l => /TypeError/.test(l)), a.log);
  },
  /* Rückgängig, nachdem ein anderes Gerät denselben Eintrag geändert hat */
  async zurueck() {
    const gh = new GitHub(); gh.leg({ items: { a: E('Alt', { e: '2027-10-01' }), b: E('Zwei') }, x: { 'm/m1': { t: 'Lesen', so: 20 } } }); const a = await auf(gh), b = await auf(gh), tu = f => a.p.evaluate(f);
    await tu(() => P.save([['a', { ...P.it('a'), t: 'Neu', n: 'Notiz' }], ['m/m1', { t: 'Laufen', so: 20 }]], 'x')); await sync(a); await sync(b);
    await b.p.evaluate(() => P.save([['a', { ...P.it('a'), e: '2028-01-15' }], ['m/m1', { t: 'Laufen', so: 30 }]], 'x')); await sync(b); await sync(a);
    await tu(() => P.doUndo()); let d = await dat(a);
    ok('Rückgängig: der eigene Schritt ist zurück', d.items.a.t === 'Alt' && !d.items.a.n && d.x['m/m1'].t === 'Lesen', d);
    ok('Rückgängig: Änderungen des anderen Geräts bleiben', d.items.a.e === '2028-01-15' && d.x['m/m1'].so === 30, d);
    await tu(() => P.doRedo()); d = await dat(a); ok('Wiederherstellen ebenso', d.items.a.t === 'Neu' && d.items.a.n === 'Notiz' && d.items.a.e === '2028-01-15', d.items.a);
    await tu(() => P.save([['b', null], P.neu({ id: 'c', t: 'Drei' })], 'x')); await tu(() => P.doUndo()); d = await dat(a); ok('Gelöschtes kommt zurück, Neues geht', d.items.b?.t === 'Zwei' && !d.items.c, d.items);
    await tu(() => P.doRedo()); d = await dat(a); ok('und wieder andersherum', !d.items.b && d.items.c?.t === 'Drei', d.items);
  },
  /* Alte Sicherung auf einem Gerät ohne Verbindung, danach verbinden */
  async sicherung() {
    const gh = new GitHub(), h = Date.now(); gh.leg({ items: { a: E('Neu am Laptop', { u: h - 36e5 }) } }); const a = await auf(gh, null, false);
    await a.p.evaluate(u => P.restore(Store.unpack(JSON.stringify({ v: 2, cap: 13, items: { a: { t: 'Vom letzten Monat', st: 'offen', b: 'leben', u }, b: { t: 'Nur gesichert', st: 'offen', b: 'leben', u } }, x: {} })), 'Sicherung'), h - 30 * 864e5);
    await verbinde(a, ZU); ok('die neuere Fassung auf GitHub gilt, der Rest kommt dazu', gh.plan.items.a.t === 'Neu am Laptop' && gh.plan.items.b?.t === 'Nur gesichert', gh.plan.items);
  },
  /* Beide Geräte schreiben ohne Netz einen Text an dieselbe leere Stelle */
  async texte() {
    const gh = new GitHub(); gh.leg({ items: { a: E('A'), b: E('B', { n: 'Alt' }) } }); const a = await auf(gh), b = await auf(gh), J = 'j/2027-09-14';
    await put(a, [[J, { t: 'Morgens am Laptop', s: 4 }], ['a', E('A', { n: 'Notiz am Laptop' })], ['b', E('B', { n: 'Laptop' })]]); await put(b, [[J, { t: 'Abends am Handy', e: 2 }], ['a', E('A', { n: 'Notiz am Handy' })], ['b', E('B', { n: 'Handy' })]]);
    await sync(a); await sync(b); await sync(a); const d = await dat(a);
    ok('Tagebuch: beide Texte', /Morgens am Laptop/.test(d.x[J].t) && /Abends am Handy/.test(d.x[J].t) && d.x[J].s === 4 && d.x[J].e === 2, d.x[J]);
    ok('erste Notiz: beide Texte', /Laptop/.test(d.items.a.n) && /Handy/.test(d.items.a.n), d.items.a);
    ok('geänderte Notiz: die spätere gilt', d.items.b.n === 'Handy', d.items.b);
    for (let i = 0; i < 2; i++) { await sync(b); await sync(a); } ok('es kommt nichts doppelt dazu', (await dat(b)).x[J].t.match(/Laptop/g).length === 1 && gh.plan.x[J].t === d.x[J].t, gh.plan.x[J]);
  },
  /* Ein angefangener Tagebuchtext liegt noch da, inzwischen kam einer von einem anderen Gerät */
  async entwurf() {
    const gh = new GitHub(); gh.leg({ items: { a: E('A') }, x: { 'o/fn': { tagebuch: 1 } } }); const a = await auf(gh, null, true, { ansicht: 'tagebuch' }); await sync(a); await a.p.evaluate(() => { P.schalte(['tagebuch'], true); P.go('tagebuch'); }); await sync(a); await a.p.waitForTimeout(200);
    const d = await a.p.evaluate(() => P.today()), fern = () => { const p = gh.plan; p.x['j/' + d] = { t: 'Vom Handy' }; gh.leg(p); }, text = () => a.p.evaluate(d => P.rec('j/' + d)?.t, d);
    await a.p.click('.rb-ta'); await a.p.keyboard.type('Vom Laptop'); fern(); await sync(a); await a.p.keyboard.type(' weiter'); await a.p.evaluate(() => document.activeElement.blur()); await a.p.waitForTimeout(100);
    ok('beim Schreiben: beide Texte bleiben', await text() === 'Vom Handy\n\nVom Laptop weiter', await text());
    await a.p.evaluate(d => P.put('j/' + d, null, 'x'), d); await sync(a); await a.p.waitForTimeout(200); await a.p.click('.rb-ta'); await a.p.keyboard.type('Entwurf'); await a.p.goto('about:blank'); fern();
    await a.p.goto(a.url + '#tagebuch'); await a.p.waitForTimeout(800); await a.p.click('.rb-ta'); await a.p.click('[data-sub="rb.tbs"] [type=submit]'); await a.p.waitForTimeout(100);
    ok('nach dem Neustart ebenso', await text() === 'Vom Handy\n\nEntwurf', await text());
    await a.p.click('.rb-ta'); await a.p.keyboard.press('End'); await a.p.keyboard.type(' mehr'); await a.p.click('[data-sub="rb.tbs"] [type=submit]'); await a.p.waitForTimeout(100); ok('ohne fremden Text wird nichts angehängt', await text() === 'Vom Handy\n\nEntwurf mehr', await text());
  },
  /* Zwei Fenster auf einem Gerät */
  async fenster() {
    const gh = new GitHub(); gh.leg({ items: { a: E('A') } }); const a = await auf(gh), b = await fenster(a), k2 = 'github_pat_TEST1111111111111111111111';
    gh.schluessel[KEY].abgelaufen = true; await sync(a); await sync(b); gh.schluessel[k2] = { login: 'mara-test', repos: ['kairos-daten'], schreiben: true };
    await b.p.evaluate(() => { window.marke = 1; }); await verbinde(a, { ...ZU, key: k2 }); await b.p.waitForTimeout(1200);
    let r = await b.p.evaluate(() => [Store.mode, window.marke]); ok('neuer Schlüssel: das andere Fenster macht damit weiter, ohne neu zu laden', r[0] === 'ok' && r[1] === 1, r);
    /* Ein eingeschlafenes Fenster hält die Sperre. Die Wartezeit ist hier verkürzt. */
    await a.p.evaluate(() => { navigator.locks.request('kairos2-abgleich', () => new Promise(() => { })); }); await b.p.evaluate(() => { const t = AbortSignal.timeout.bind(AbortSignal); AbortSignal.timeout = ms => t(ms === 90000 ? 300 : ms); });
    await put(b, [['a', E('Trotz Sperre')]]); r = await sync(b); ok('ein hängendes Fenster hält den Abgleich nicht für immer auf', r.m === 'ok' && gh.plan.items.a.t === 'Trotz Sperre', r);
    await a.p.evaluate(() => Store.forget()); await b.p.waitForTimeout(500); await b.p.evaluate(() => P.it('a') && P.patch('a', { t: 'x' }, 'x')); await b.p.waitForTimeout(100);
    ok('vom Gerät entfernt: das andere Fenster schreibt den Plan nicht zurück', await b.p.evaluate(() => !localStorage['kairos2-daten']?.includes('Trotz') && !localStorage['kairos2-zugang']));
  },
  /* Was seit dem letzten Abgleich geändert wurde, übersteht den Neustart, und der Platz reicht auch bei großen Plänen */
  async stand() {
    const gh = new GitHub(), viel = {}; for (let i = 0; i < 400; i++) viel['v' + i] = E('Eintrag ' + i, { n: 'Notiz '.repeat(20) }); gh.leg({ items: { ...viel, a: E('A', { h: 1 }), b: E('B') }, x: { [M]: { '01': 10 } } });
    const a = await auf(gh), b = await auf(gh), groesse = () => a.p.evaluate(() => localStorage['kairos2-daten'].length), vor = await groesse();
    gh.aus = true; await put(a, [['a', E('A neu', { h: 1 })], ['b', null], ['c', E('C')], [M, { '01': 25 }]]); ok('nur die Änderungen liegen doppelt', await groesse() < vor * 1.1, [vor, await groesse()]); await neustart(a);
    gh.aus = false; await b.p.evaluate(() => P.save([['a', { ...P.it('a'), h: 5 }], ['t/a/2027-09', { '01': 15 }]], 'x')); await sync(b); await sync(a); const p = gh.plan;
    ok('beide Änderungen nach dem Neustart', p.items.a.t === 'A neu' && p.items.a.h === 5 && !p.items.b && p.items.c && p.x[M]['01'] === 30, [p.items.a, p.items.b, p.items.c, p.x]);
    /* Stand, wie ihn frühere Fassungen abgelegt haben */
    const alt = { cap: 13, items: { a: E('A'), w: E('Weg') }, x: {} }, g2 = new GitHub(); g2.leg({ items: { a: E('A', { h: 3 }), w: E('Weg') } });
    const c = await auf(g2, null, true, { plan: undefined, lager: { 'kairos2-daten': { d: { cap: 13, items: { a: E('A hier') }, x: {} }, b: alt } } }); await sync(c);
    ok('gespeicherter Stand der Fassung davor wird gelesen', g2.plan.items.a.t === 'A hier' && g2.plan.items.a.h === 3 && !g2.plan.items.w, g2.plan.items);
  },
  /* Speicher voll oder gesperrt */
  async speicher() {
    const gh = new GitHub(), a = await auf(gh, { items: { a: E('A') } }, false); await voll(a); await a.p.evaluate(() => P.patch('a', { t: 'B' }, 'x')); let art = ''; a.p.on('dialog', d => { art = d.type(); d.accept().catch(() => { }); });
    await a.p.click('body'); await a.p.close({ runBeforeUnload: true }); await new Promise(r => setTimeout(r, 400)); ok('voll und ohne Verbindung: fragt vor dem Schließen', art === 'beforeunload', art);
    const c = await a.c.browser().newContext({ serviceWorkers: 'block' }), p = await c.newPage(), log = []; p.on('pageerror', e => log.push(e.message));
    await p.addInitScript(() => { for (const n of ['localStorage', 'sessionStorage']) Object.defineProperty(window, n, { get() { throw new DOMException('Access is denied', 'SecurityError'); } }); });
    await p.goto(a.url + '#ziele'); await p.waitForTimeout(500); const r = await p.evaluate(() => { P.save([P.neu({ t: 'x' })], 'x'); return [Store.art, P.items().length]; }); await c.close();
    ok('gesperrt: läuft und sagt es', !log.length && r[0] === 'voll' && r[1] === 1, [log, r]);
  },
  /* Eine von Hand veränderte oder feindliche plan.json */
  async kaputt() {
    const gh = new GitHub(), tief = {}; let v = ''; for (let i = 0; i < 300; i++) { tief['t' + i] = E('Tief ' + i, { p: v }); v = 't' + i; } gh.leg(JSON.stringify({ v: 2, cap: 1e308, items: { a: { t: { toString: 1, valueOf: 1 }, st: ['x'], n: 'Notiz' }, k1: E('K1', { p: 'k2' }), k2: E('K2', { p: 'k1' }), ...tief }, x: { 'o/std': { w1: { valueOf: 1 }, w2: 3 } } }));
    const a = await auf(gh); let r = await sync(a); ok('Verschachteltes fällt weg, der Rest bleibt', r.m === 'ok' && await a.p.evaluate(() => P.it('a').t === 'Ohne Titel' && P.it('a').n === 'Notiz' && P.rec('o/std').w2 === 3), r);
    await neustart(a); r = await a.p.evaluate(() => [P.rw, P.items().length, P.cap, Math.max(...P.items().map(x => P.anc(x).length)), P.kids('').some(x => /^k/.test(x.id))]);
    ok('auch nach dem Neustart läuft alles', r[0] && r[1] === 303, r); ok('Stunden je Woche sind begrenzt', r[2] === 168, r); ok('endlose Ketten und Kreise sind aufgetrennt', r[3] < 9 && r[4], r);
  },
  /* Verbinden misslingt: alles bleibt, wie es war */
  async verbinden() {
    const gh = new GitHub(); gh.leg({ items: { fern: E('Fern') } }); const a = await auf(gh, { items: { a: E('Hier') } }, false);
    gh.vor = m => m === 'PUT' ? [409, { message: 'x' }] : null; const r = await verbinde(a, ZU); let d = await dat(a);
    ok('misslungenes Verbinden: Plan unverändert, kein Schlüssel', /Abgleich/.test(r) && d.items.a && !d.items.fern && await a.p.evaluate(() => !Store.cred && !localStorage['kairos2-zugang'] && !!localStorage['kairos2-daten']), [r, d]);
    gh.vor = null; await verbinde(a, ZU); gh.schluessel[KEY].abgelaufen = true; await sync(a);
    const k = await a.p.evaluate(() => { P.speicher(); return [...document.querySelectorAll('#c-wo button,#c-geraete button')].map(b => b.dataset.act); });
    ok('abgelaufener Schlüssel: neu eintragen oder von einem anderen Gerät übernehmen', k.includes('gr.github') && k.includes('gr.nehmen') && !k.includes('gr.zeig'), k);
  },
});
