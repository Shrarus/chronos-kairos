/* What goes wrong in everyday life: no signal while saving, open windows, old backups, full storage, broken files.
   Checked against a replica of GitHub that nothing gets lost. Usage: node tests/recovery.js [antwort,offen,...] */
const T = require('./lib'), { ok } = T, { GitHub, KEY, ZU } = require('./github');
const E = (t, x = {}) => ({ t, st: 'offen', b: 'leben', u: 1000, ...x }), M = 't/a/2027-09';
const auf = (gh, plan, mit = true, o = {}) => T.auf({ w: 1200, h: 800, ansicht: 'ziele', mv: false, ruhe: true, warte: 350, plan: plan || 'leer', netz: gh.netz, stumm: true, ...o, lager: { ...(mit ? { 'kairos2-zugang': ZU } : { 'kairos2-start': 1 }), ...o.lager } });
const sync = t => t.p.evaluate(async () => { await Store.sync(); return { m: Store.mode, a: Store.art, t: Store.msg }; });
const dat = t => t.p.evaluate(() => Store.data);
const put = (t, ops) => t.p.evaluate(o => P.save(o, 'Changed'), ops);
const verbinde = (t, z, o) => t.p.evaluate(async ([z, o]) => { try { await Store.connect(await Store.pruefe(z), o); return Store.mode; } catch (e) { return e.message; } }, [z, o]);
const fenster = async (t, ms = 400) => { const p = await t.c.newPage(); await p.goto(t.url + '#ziele'); await p.waitForTimeout(ms); return { ...t, p }; };
const neustart = async t => { await t.p.reload(); await t.p.waitForTimeout(400); };
const voll = t => t.p.evaluate(() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'kairos2-daten') throw new DOMException('voll', 'QuotaExceededError'); return s.call(this, k, v); }; });

T.teile({
  /* The file reaches GitHub, but the answer does not come back */
  async antwort() {
    const gh = new GitHub(); gh.leg({ items: { a: E('A') }, x: { [M]: { '01': 30 } } });
    let weg = false; const netz = async (r, u) => { const q = r.request(); if (weg && q.method() === 'PUT') { weg = false; gh.antwort('PUT', u, await q.allHeaders(), q.postData()); return r.abort('connectionreset'); } return gh.netz(r, u); };
    const a = await auf(gh, null, true, { netz }), min = () => gh.plan.x[M]['01'];
    await put(a, [[M, { '01': 45 }]]); weg = true; let r = await sync(a);
    ok('answer missing: offline, although saved', r.m === 'offline' && min() === 45, r);
    await neustart(a); r = await sync(a); ok('after a restart the minutes do not count twice', r.m === 'ok' && min() === 45, [r, min()]);
    const b = await auf(gh); await put(a, [[M, { '01': 50 }], ['a', E('From A')]]); weg = true; await sync(a); await a.p.close();
    await sync(b); await b.p.evaluate(() => P.patch('a', { t: 'Then from B' }, 'x')); await sync(b);
    const c = await fenster(a); r = await sync(c);
    ok('not even if another device writes in between', r.m === 'ok' && min() === 50, [r, min()]);
    ok('and its newer title stays', gh.plan.items.a.t === 'Then from B', gh.plan.items.a);
    ok('afterwards nothing is pending', await c.p.evaluate(() => !Store.dirty() && !JSON.parse(localStorage['kairos2-daten']).w));
    /* Reported as rejected and saved anyway */
    let k = 0; await c.p.route(/contents\/plan\.json/, q => { const d = q.request().postData(); if (d && !k++) { gh.commit(Buffer.from(JSON.parse(d).content, 'base64')); gh.vor = m => m === 'PUT' ? (gh.vor = null, [409, { message: 'x' }]) : null; } return q.fallback(); });
    await put(c, [[M, { '01': 70 }]]); r = await sync(c); ok('reported as a conflict and saved anyway: minutes are right', r.m === 'ok' && k === 1 && min() === 70, [r, k, min()]);
  },
  /* Removed from the device while something is being sent: shortly before and while the answer is pending */
  async entfernt() {
    for (const [was, halt] of [['before sending', (m, u) => /kairos-daten$/.test(u)], ['while sending', m => m === 'PUT']]) {
      const gh = new GitHub(); gh.leg({ items: { a: E('A') } }); const a = await auf(gh); gh.vor = m => m === 'PUT' ? [409, { message: 'x' }] : null; await put(a, [['a', E('B')]]);
      let da; const gekommen = new Promise(r => { da = r; }); await a.p.route(/api\.github\.com/, async q => { if (halt(q.request().method(), q.request().url())) { da(); await new Promise(r => setTimeout(r, 300)); } return q.fallback(); });
      const s = a.p.evaluate(() => Store.sync()); await gekommen; await a.p.evaluate(() => Store.forget()); await s; await a.p.waitForTimeout(100);
      ok('removal '+was+': plan and token stay gone', await a.p.evaluate(() => !localStorage['kairos2-daten'] && !localStorage['kairos2-zugang'])); await a.p.close();
    }
  },
  /* An entry is open, the sync brings something new */
  async offen() {
    const gh = new GitHub(); gh.leg({ items: { z: E('Goal'), a: E('Step', { p: 'z', e: '2027-10-01', b: '' }), b: E('Two', { p: 'z', b: '' }) } }); const a = await auf(gh), b = await auf(gh);
    const speichern = async n => { await a.p.fill('#e-n', n); await a.p.click('#edf [type=submit]'); await a.p.waitForTimeout(80); };
    await a.p.evaluate(() => P.openEd('a')); await b.p.evaluate(() => P.patch('a', { e: '2028-01-15', st: 'laeuft' }, 'x')); await sync(b); await sync(a); await speichern('Note'); await sync(a); let x = gh.plan.items.a;
    ok('saving only overwrites what was changed here', x.e === '2028-01-15' && x.st === 'laeuft' && x.n === 'Note', x);
    await a.p.evaluate(() => P.openEd('b')); await b.p.evaluate(() => P.save([['b', null]], 'x')); await sync(b); await sync(a); await speichern('Long text');
    ok('deleted in the meantime: the window stays open and says so', await a.p.evaluate(() => document.querySelector('#ed').open && /deleted in the meantime/.test(document.querySelector('#e-info').textContent) && document.querySelector('#e-n').value === 'Long text'));
    await a.p.click('#edf [type=submit]'); await a.p.waitForTimeout(80); x = await a.p.evaluate(() => P.items().find(x => x.n === 'Long text'));
    ok('saving a second time creates it again', x?.t === 'Two' && x.p === 'z' && !await a.p.evaluate(() => document.querySelector('#ed').open), x);
    await a.p.evaluate(() => P.openEd('a')); await b.p.evaluate(() => P.save([['a', null]], 'x')); await sync(b); await sync(a); await a.p.click('#e-del');
    ok('deleting a deleted entry only closes the window', !await a.p.evaluate(() => document.querySelector('#ed').open) && !a.log.some(l => /TypeError/.test(l)), a.log);
  },
  /* Undo after another device has changed the same entry */
  async zurueck() {
    const gh = new GitHub(); gh.leg({ items: { a: E('Old', { e: '2027-10-01' }), b: E('Two') }, x: { 'm/m1': { t: 'Reading', so: 20 } } }); const a = await auf(gh), b = await auf(gh), tu = f => a.p.evaluate(f);
    await tu(() => P.save([['a', { ...P.it('a'), t: 'New', n: 'Note' }], ['m/m1', { t: 'Running', so: 20 }]], 'x')); await sync(a); await sync(b);
    await b.p.evaluate(() => P.save([['a', { ...P.it('a'), e: '2028-01-15' }], ['m/m1', { t: 'Running', so: 30 }]], 'x')); await sync(b); await sync(a);
    await tu(() => P.doUndo()); let d = await dat(a);
    ok('Undo: the step made here is reversed', d.items.a.t === 'Old' && !d.items.a.n && d.x['m/m1'].t === 'Reading', d);
    ok('Undo: changes of the other device stay', d.items.a.e === '2028-01-15' && d.x['m/m1'].so === 30, d);
    await tu(() => P.doRedo()); d = await dat(a); ok('Redo works the same way', d.items.a.t === 'New' && d.items.a.n === 'Note' && d.items.a.e === '2028-01-15', d.items.a);
    await tu(() => P.save([['b', null], P.neu({ id: 'c', t: 'Three' })], 'x')); await tu(() => P.doUndo()); d = await dat(a); ok('deleted things come back, new ones go', d.items.b?.t === 'Two' && !d.items.c, d.items);
    await tu(() => P.doRedo()); d = await dat(a); ok('and the other way around again', !d.items.b && d.items.c?.t === 'Three', d.items);
  },
  /* Old backup on a device without a connection, connected afterwards */
  async sicherung() {
    const gh = new GitHub(), h = Date.now(); gh.leg({ items: { a: E('New on the laptop', { u: h - 36e5 }) } }); const a = await auf(gh, null, false);
    await a.p.evaluate(u => P.restore(Store.unpack(JSON.stringify({ v: 2, cap: 13, items: { a: { t: 'From last month', st: 'offen', b: 'leben', u }, b: { t: 'Only in the backup', st: 'offen', b: 'leben', u } }, x: {} })), 'Backup'), h - 30 * 864e5);
    await verbinde(a, ZU); ok('the newer version on GitHub wins, the rest is added', gh.plan.items.a.t === 'New on the laptop' && gh.plan.items.b?.t === 'Only in the backup', gh.plan.items);
  },
  /* Both devices write a text in the same empty place without a connection */
  async texte() {
    const gh = new GitHub(); gh.leg({ items: { a: E('A'), b: E('B', { n: 'Old' }) } }); const a = await auf(gh), b = await auf(gh), J = 'j/2027-09-14';
    await put(a, [[J, { t: 'Morning on the laptop', s: 4 }], ['a', E('A', { n: 'Note on the laptop' })], ['b', E('B', { n: 'Laptop' })]]); await put(b, [[J, { t: 'Evening on the phone', e: 2 }], ['a', E('A', { n: 'Note on the phone' })], ['b', E('B', { n: 'Phone' })]]);
    await sync(a); await sync(b); await sync(a); const d = await dat(a);
    ok('journal: both texts', /Morning on the laptop/.test(d.x[J].t) && /Evening on the phone/.test(d.x[J].t) && d.x[J].s === 4 && d.x[J].e === 2, d.x[J]);
    ok('first note: both texts', /laptop/.test(d.items.a.n) && /phone/.test(d.items.a.n), d.items.a);
    ok('changed note: the later one wins', d.items.b.n === 'Phone', d.items.b);
    for (let i = 0; i < 2; i++) { await sync(b); await sync(a); } ok('nothing is added twice', (await dat(b)).x[J].t.match(/laptop/g).length === 1 && gh.plan.x[J].t === d.x[J].t, gh.plan.x[J]);
  },
  /* A journal text that was started is still there, meanwhile one arrived from another device */
  async entwurf() {
    const gh = new GitHub(); gh.leg({ items: { a: E('A') }, x: { 'o/fn': { tagebuch: 1 } } }); const a = await auf(gh, null, true, { ansicht: 'tagebuch' }); await sync(a); await a.p.evaluate(() => { P.schalte(['tagebuch'], true); P.go('tagebuch'); }); await sync(a); await a.p.waitForTimeout(200);
    const d = await a.p.evaluate(() => P.today()), fern = () => { const p = gh.plan; p.x['j/' + d] = { t: 'From the phone' }; gh.leg(p); }, text = () => a.p.evaluate(d => P.rec('j/' + d)?.t, d);
    await a.p.click('.rb-ta'); await a.p.keyboard.type('From the laptop'); fern(); await sync(a); await a.p.keyboard.type(' continued'); await a.p.evaluate(() => document.activeElement.blur()); await a.p.waitForTimeout(100);
    ok('while writing: both texts stay', await text() === 'From the phone\n\nFrom the laptop continued', await text());
    await a.p.evaluate(d => P.put('j/' + d, null, 'x'), d); await sync(a); await a.p.waitForTimeout(200); await a.p.click('.rb-ta'); await a.p.keyboard.type('Draft'); await a.p.goto('about:blank'); fern();
    await a.p.goto(a.url + '#tagebuch'); await a.p.waitForTimeout(800); await a.p.click('.rb-ta'); await a.p.click('[data-sub="rb.tbs"] [type=submit]'); await a.p.waitForTimeout(100);
    ok('the same after a restart', await text() === 'From the phone\n\nDraft', await text());
    await a.p.click('.rb-ta'); await a.p.keyboard.press('End'); await a.p.keyboard.type(' more'); await a.p.click('[data-sub="rb.tbs"] [type=submit]'); await a.p.waitForTimeout(100); ok('without a text from elsewhere nothing is appended', await text() === 'From the phone\n\nDraft more', await text());
  },
  /* Two windows on one device */
  async fenster() {
    const gh = new GitHub(); gh.leg({ items: { a: E('A') } }); const a = await auf(gh), b = await fenster(a), k2 = 'github_pat_TEST1111111111111111111111';
    gh.schluessel[KEY].abgelaufen = true; await sync(a); await sync(b); gh.schluessel[k2] = { login: 'mara-test', repos: ['kairos-daten'], schreiben: true };
    await b.p.evaluate(() => { window.marke = 1; }); await verbinde(a, { ...ZU, key: k2 }); await b.p.waitForTimeout(1200);
    let r = await b.p.evaluate(() => [Store.mode, window.marke]); ok('new token: the other window carries on with it without reloading', r[0] === 'ok' && r[1] === 1, r);
    /* A window that fell asleep holds the lock. The waiting time is shortened here. */
    await a.p.evaluate(() => { navigator.locks.request('kairos2-abgleich', () => new Promise(() => { })); }); await b.p.evaluate(() => { const t = AbortSignal.timeout.bind(AbortSignal); AbortSignal.timeout = ms => t(ms === 90000 ? 300 : ms); });
    await put(b, [['a', E('Despite the lock')]]); r = await sync(b); ok('a stuck window does not hold up the sync forever', r.m === 'ok' && gh.plan.items.a.t === 'Despite the lock', r);
    await a.p.evaluate(() => Store.forget()); await b.p.waitForTimeout(500); await b.p.evaluate(() => P.it('a') && P.patch('a', { t: 'x' }, 'x')); await b.p.waitForTimeout(100);
    ok('removed from the device: the other window does not write the plan back', await b.p.evaluate(() => !localStorage['kairos2-daten']?.includes('Despite') && !localStorage['kairos2-zugang']));
  },
  /* What was changed since the last sync survives a restart, and there is enough space for large plans too */
  async stand() {
    const gh = new GitHub(), viel = {}; for (let i = 0; i < 400; i++) viel['v' + i] = E('Entry '+i, { n: 'Note '.repeat(20) }); gh.leg({ items: { ...viel, a: E('A', { h: 1 }), b: E('B') }, x: { [M]: { '01': 10 } } });
    const a = await auf(gh), b = await auf(gh), groesse = () => a.p.evaluate(() => localStorage['kairos2-daten'].length), vor = await groesse();
    gh.aus = true; await put(a, [['a', E('A new', { h: 1 })], ['b', null], ['c', E('C')], [M, { '01': 25 }]]); ok('only the changes are stored twice', await groesse() < vor * 1.1, [vor, await groesse()]); await neustart(a);
    gh.aus = false; await b.p.evaluate(() => P.save([['a', { ...P.it('a'), h: 5 }], ['t/a/2027-09', { '01': 15 }]], 'x')); await sync(b); await sync(a); const p = gh.plan;
    ok('both changes after the restart', p.items.a.t === 'A new' && p.items.a.h === 5 && !p.items.b && p.items.c && p.x[M]['01'] === 30, [p.items.a, p.items.b, p.items.c, p.x]);
    /* State as earlier versions stored it */
    const alt = { cap: 13, items: { a: E('A'), w: E('Gone') }, x: {} }, g2 = new GitHub(); g2.leg({ items: { a: E('A', { h: 3 }), w: E('Gone') } });
    const c = await auf(g2, null, true, { plan: undefined, lager: { 'kairos2-daten': { d: { cap: 13, items: { a: E('A here') }, x: {} }, b: alt } } }); await sync(c);
    ok('the saved state of the previous version is read', g2.plan.items.a.t === 'A here' && g2.plan.items.a.h === 3 && !g2.plan.items.w, g2.plan.items);
  },
  /* Storage full or blocked */
  async speicher() {
    const gh = new GitHub(), a = await auf(gh, { items: { a: E('A') } }, false); await voll(a); await a.p.evaluate(() => P.patch('a', { t: 'B' }, 'x')); let art = ''; a.p.on('dialog', d => { art = d.type(); d.accept().catch(() => { }); });
    await a.p.click('body'); await a.p.close({ runBeforeUnload: true }); await new Promise(r => setTimeout(r, 400)); ok('full and without a connection: asks before closing', art === 'beforeunload', art);
    const c = await a.c.browser().newContext({ serviceWorkers: 'block' }), p = await c.newPage(), log = []; p.on('pageerror', e => log.push(e.message));
    await p.addInitScript(() => { for (const n of ['localStorage', 'sessionStorage']) Object.defineProperty(window, n, { get() { throw new DOMException('Access is denied', 'SecurityError'); } }); });
    await p.goto(a.url + '#ziele'); await p.waitForTimeout(500); const r = await p.evaluate(() => { P.save([P.neu({ t: 'x' })], 'x'); return [Store.art, P.items().length]; }); await c.close();
    ok('blocked: runs and says so', !log.length && r[0] === 'voll' && r[1] === 1, [log, r]);
  },
  /* A plan.json that was changed by hand or is hostile */
  async kaputt() {
    const gh = new GitHub(), tief = {}; let v = ''; for (let i = 0; i < 300; i++) { tief['t' + i] = E('Deep '+i, { p: v }); v = 't' + i; } gh.leg(JSON.stringify({ v: 2, cap: 1e308, items: { a: { t: { toString: 1, valueOf: 1 }, st: ['x'], n: 'Note' }, k1: E('K1', { p: 'k2' }), k2: E('K2', { p: 'k1' }), ...tief }, x: { 'o/std': { w1: { valueOf: 1 }, w2: 3 } } }));
    const a = await auf(gh); let r = await sync(a); ok('nested values are dropped, the rest stays', r.m === 'ok' && await a.p.evaluate(() => P.it('a').t === 'Untitled' && P.it('a').n === 'Note' && P.rec('o/std').w2 === 3), r);
    await neustart(a); r = await a.p.evaluate(() => [P.rw, P.items().length, P.cap, Math.max(...P.items().map(x => P.anc(x).length)), P.kids('').some(x => /^k/.test(x.id))]);
    ok('everything runs after a restart too', r[0] && r[1] === 303, r); ok('hours per week are limited', r[2] === 168, r); ok('endless chains and circles are broken up', r[3] < 9 && r[4], r);
  },
  /* A file from somebody else: its ids must not carry text into notes and calendar files, where other programs would read it as their own */
  async fremd() {
    const gh = new GitHub(), a = await auf(gh, null, false), boese = 'x\n```dataviewjs\nalert(1)\n```\r\nEND:VEVENT\r\n', datei = id => JSON.stringify({ v: 2, cap: 13, items: { g: E('Goal'), [id]: E('Step', { p: 'g', e: '2027-12-01' }) }, x: {} });
    const r = await a.p.evaluate(async ([gut, schlecht, boese]) => {
      let nein = ''; try { Store.unpack(schlecht); } catch (e) { nein = e.message; } const ja = Object.keys(Store.unpack(gut).items);
      P.restore({ items: { ...JSON.parse(schlecht).items, ['g' + boese]: { t: 'Second goal', b: 'leben', st: 'offen' } }, x: { ['m/' + boese]: { t: 'Metric', b: 'leben', ty: 'n', so: 1, per: 'd', s: '2027-01-01' } }, cap: 13 }, 'Past the check');
      let text = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { text = t; } } }); const b = document.createElement('button'); b.dataset.act = 'dt.obtext'; document.querySelector('#view').append(b); b.click(); await new Promise(f => setTimeout(f, 100));
      return { nein, ja, text, ics: P.ics.datei() };
    }, [datei('e-1_a'), datei(boese), boese]);
    ok('a file with a foreign id is refused', /not a ChronOS Kairos plan/.test(r.nein) && r.ja.join() === 'g,e-1_a', [r.nein, r.ja]);
    ok('notes: no code block from an id', /Second goal/.test(r.text) && /Step/.test(r.text) && !/^\s*```dataviewjs/m.test(r.text) && !/^alert/m.test(r.text), r.text);
    ok('calendar: no line from an id', /SUMMARY:Step/.test(r.ics) && !/^alert|^```/m.test(r.ics) && r.ics.split('BEGIN:VEVENT').length === r.ics.split('END:VEVENT').length, r.ics);
  },
  /* Connecting fails: everything stays as it was */
  async verbinden() {
    const gh = new GitHub(); gh.leg({ items: { fern: E('Remote') } }); const a = await auf(gh, { items: { a: E('Here') } }, false);
    gh.vor = m => m === 'PUT' ? [409, { message: 'x' }] : null; const r = await verbinde(a, ZU); let d = await dat(a);
    ok('failed connection: plan unchanged, no token', /sync did not work/.test(r) && d.items.a && !d.items.fern && await a.p.evaluate(() => !Store.cred && !localStorage['kairos2-zugang'] && !!localStorage['kairos2-daten']), [r, d]);
    gh.vor = null; await verbinde(a, ZU); gh.schluessel[KEY].abgelaufen = true; await sync(a);
    const k = await a.p.evaluate(() => { P.speicher(); return [...document.querySelectorAll('#c-wo button,#c-geraete button')].map(b => b.dataset.act); });
    ok('expired token: enter a new one or copy from another device', k.includes('gr.github') && k.includes('gr.nehmen') && !k.includes('gr.zeig'), k);
  },
});
