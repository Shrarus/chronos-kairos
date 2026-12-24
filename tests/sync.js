/* Sync with GitHub, against a replica of GitHub in memory. No request goes to the network. */
const T = require('./lib'), { ok, D } = T, { GitHub, KEY, ZU } = require('./github');
const E = (t, x = {}) => ({ t, st: 'offen', b: 'leben', u: 1000, ...x });
const auf = (gh, plan, mit = true, lager = {}) => T.auf({ w: 1200, h: 800, ansicht: 'ziele', mv: false, ruhe: true, warte: 350, plan: plan || 'leer', netz: gh.netz, stumm: true, lager: { ...(mit ? { 'kairos2-zugang': ZU } : { 'kairos2-start': 1 }), ...lager } });
const sync = t => t.p.evaluate(async () => { await Store.sync(); return { m: Store.mode, a: Store.art, t: Store.msg }; });
const dat = t => t.p.evaluate(() => Store.data);
const put = (t, ops) => t.p.evaluate(o => Store.put(o), ops);
/* check and connect like the dialog: returns {ok} or {art, text} */
const verbinde = (t, c = {}, o) => t.p.evaluate(async ([c, o]) => { try { const z = await Store.pruefe(c); await Store.connect(z, o); return { ok: 1, fern: z.fern, eigen: z.eigen, owner: z.owner, m: Store.mode }; } catch (e) { return { art: e.art, text: e.message, m: Store.mode, cred: Store.cred }; } }, [{ ...ZU, ...c }, o]);

T.run(async () => {
  /* ---- First connection ---- */
  let gh = new GitHub(), a = await auf(gh, null, false), r = await verbinde(a, { owner: '' });
  ok('empty device, empty repository', r.ok && r.owner === 'mara-test' && r.fern === null && r.m === 'ok', r);
  ok('the file is created right away', gh.plan && gh.plan.v === 2 && !Object.keys(gh.plan.items).length, gh.plan);
  await a.p.close();

  gh = new GitHub(); a = await auf(gh, D.plan({ n: 60 }), false); r = await verbinde(a);
  const n = Object.keys((await dat(a)).items).length;
  ok('filled device, empty repository', r.ok && n > 50 && Object.keys(gh.plan.items).length === n, r);
  ok('the file has one line per entry', gh.repo.datei.toString().split('\n').length > n);
  ok('the token is not in the file', !gh.repo.datei.includes('github_pat'));
  ok('the token is not in the backup', !(await a.p.evaluate(() => Store.pack())).includes('github_pat'));

  let b = await auf(gh, null, false); r = await verbinde(b);
  ok('second, empty device gets everything', r.ok && r.fern === n && Object.keys((await dat(b)).items).length === n, r);
  ok('this creates no new version', gh.repo.commits.length === 1, gh.repo.commits.length);

  /* ---- Two devices change something at the same time ---- */
  await a.p.evaluate(() => Store.put([['neu-a', { t: 'Only A', st: 'offen', b: 'leben', u: 1 }]])); await sync(a);
  await b.p.evaluate(() => Store.put([['neu-b', { t: 'Only B', st: 'offen', b: 'geld', u: 1 }]])); await sync(b); await sync(a);
  let da = await dat(a), db = await dat(b);
  ok('different entries: both on both devices', da.items['neu-a'] && da.items['neu-b'] && db.items['neu-a'] && db.items['neu-b']);
  gh.aus = true;
  await put(a, [['neu-a', { t: 'Title from A', st: 'offen', b: 'leben', u: 2 }], ['l/m1/2027-09', { '01': 5 }], ['t/neu-a/2027-09', { '01': 30 }]]);
  await put(b, [['neu-a', { t: 'Only A', st: 'offen', b: 'leben', e: '2027-10-01', u: 3 }], ['l/m1/2027-09', { '02': 7 }], ['t/neu-a/2027-09', { '01': 15 }]]);
  r = await sync(a); ok('without a connection: offline, nothing lost', r.m === 'offline' && (await dat(a)).items['neu-a'].t === 'Title from A', r); await sync(b);
  ok('reload without a connection: the change is still there', await (async () => { await a.p.reload(); await a.p.waitForTimeout(300); return (await dat(a)).items['neu-a'].t === 'Title from A'; })());
  gh.aus = false; await sync(a); await sync(b); await sync(a); da = await dat(a); db = await dat(b);
  ok('same entry, different fields: both stay', da.items['neu-a'].t === 'Title from A' && da.items['neu-a'].e === '2027-10-01', da.items['neu-a']);
  ok('daily values of both devices stay', da.x['l/m1/2027-09']['01'] === 5 && da.x['l/m1/2027-09']['02'] === 7);
  ok('minutes are added up', da.x['t/neu-a/2027-09']['01'] === 45, da.x['t/neu-a/2027-09']);
  ok('both devices are the same', await a.p.evaluate(o => { const s = JSON.stringify; return s(Object.keys(Store.data.items).sort()) === s(Object.keys(o.items).sort()); }, db));
  await put(a, [['neu-a', { ...da.items['neu-a'], t: 'A last' }]]); await put(b, [['neu-a', { ...da.items['neu-a'], t: 'B last' }]]);
  await Promise.all([sync(a), sync(b)]); await sync(a); await sync(b); await sync(a);
  ok('same field: the same value on both in the end', (await dat(a)).items['neu-a'].t === (await dat(b)).items['neu-a'].t);
  await put(a, [['neu-b', null]]); await put(b, [['neu-b', { t: 'B lives', st: 'offen', b: 'geld', u: 9 }]]); await sync(a); await sync(b); await sync(a);
  ok('deleted against changed: the change stays', (await dat(a)).items['neu-b']?.t === 'B lives');
  await put(a, [['neu-b', null], ['neu-c', E('Added')]]); await sync(a); await sync(b);
  ok('a deletion arrives on the other device', !(await dat(b)).items['neu-b']);
  await b.p.close();

  /* ---- Conflicts and disruptions ---- */
  let k = 0; gh.vor = (m, u) => m === 'PUT' && k++ < 2 ? [k === 1 ? 409 : 422, { message: 'x' }] : null;
  await put(a, [['k1', E('Conflict')]]); r = await sync(a);
  ok('409 and 422: a new attempt succeeds', r.m === 'ok' && gh.plan.items.k1 && k === 3, [r, k]);
  gh.vor = m => m === 'PUT' ? [409, { message: 'x' }] : null; await put(a, [['k2', E('Permanent conflict')]]); r = await sync(a);
  ok('permanent conflict: error, data stays', r.m === 'fehler' && r.a === 'konflikt' && !!(await dat(a)).items.k2, r);
  gh.vor = m => m === 'PUT' ? [502, { message: 'x' }] : null; r = await sync(a); ok('502 counts as offline', r.m === 'offline', r);
  gh.vor = null; r = await sync(a); ok('caught up afterwards', r.m === 'ok' && !!gh.plan.items.k2, r);
  /* Shortly after saving, GitHub still delivers the old version */
  const vorher = gh.repo.datei; await put(a, [['frisch', E('Just saved')]]); await sync(a); gh.alt = vorher; await sync(a);
  ok('an outdated version reverts nothing', !!(await dat(a)).items.frisch); gh.alt = null; await sync(a);
  ok('unchanged data comes back as 304', await (async () => { const l = gh.log.length; await sync(a); return gh.log.length === l + 1; })());
  /* A change while something is being sent */
  await a.p.evaluate(async () => { Store.put([['w1', { t: 'One', st: 'offen', b: 'leben', u: 1 }]]); const s = Store.sync(); await new Promise(r => setTimeout(r, 5)); Store.put([['w2', { t: 'Two', st: 'offen', b: 'leben', u: 1 }]]); await s; await Store.sync(); });
  ok('a change during sending is not lost', gh.plan.items.w1 && gh.plan.items.w2);

  /* ---- Token and permissions during use ---- */
  gh.schluessel[KEY].abgelaufen = true; await put(a, [['spaet', E('After expiry')]]); r = await sync(a);
  ok('expired token: clear message', r.a === 'schluessel' && /Enter a new one/.test(r.t) && !!(await dat(a)).items.spaet, r);
  const NEU = 'github_pat_TEST1111111111111111111111'; gh.schluessel[NEU] = { login: 'mara-test', repos: ['kairos-daten'], schreiben: true };
  r = await verbinde(a, { key: NEU }); ok('a new token catches up on everything', r.ok && !!gh.plan.items.spaet, r);
  gh.schluessel[NEU].grenze = true; r = await sync(a); ok('the limit of GitHub is not reported as a missing permission', r.a === 'grenze', r); gh.schluessel[NEU].grenze = false;
  gh.repo.private = false; await put(a, [['geheim', E('Not public')]]); r = await sync(a);
  ok('made public: nothing is saved', r.a === 'oeffentlich' && !gh.plan.items.geheim, r); gh.repo.private = true; await sync(a);
  const gut = gh.repo.datei; gh.commit(Buffer.from('{"v":2,"items":{')); r = await sync(a);
  ok('damaged file: error, the plan stays', r.a === 'kaputt' && !!(await dat(a)).items.geheim, r);
  await a.p.evaluate(() => Store.ersetze()); ok('damaged file replaced by this plan', !!gh.plan.items.geheim && await a.p.evaluate(() => Store.mode) === 'ok');
  gh.commit(Buffer.from(gut.toString().replace('"v":2', '"v":3'))); r = await sync(a); ok('a newer version is not overwritten', r.a === 'neuer', r); gh.commit(gut); await sync(a);
  ok('history and an earlier version', await a.p.evaluate(async () => { const l = await Store.verlauf(); const f = await Store.fassung(l[0].sha); return l.length > 5 && Object.keys(f.items).length > 50; }));
  gh.repo.datei = null; r = await sync(a); ok('file deleted on GitHub: it is created again', r.m === 'ok' && Object.keys(gh.plan.items).length > 50, r);
  await a.p.close();

  /* ---- Checks during setup: precise answers, nothing is left behind ---- */
  gh = new GitHub(); gh.leg({ items: { z1: E('Remote') } }); a = await auf(gh, { items: { h1: E('Here') } }, false);
  const P = (s, x) => (gh.schluessel[s] = { login: 'mara-test', repos: ['kairos-daten'], schreiben: true, ...x }, s);
  const falsch = async (name, c, art, muster) => { const r = await verbinde(a, c); ok(name, r.art === art && muster.test(r.text) && !r.cred && r.m === 'lokal' && Object.keys((await dat(a)).items).join() === 'h1', r); };
  await falsch('wrong token', { key: 'github_pat_FALSCH00000000000000' }, 'schluessel', /not valid/);
  await falsch('half a token', { key: 'github' }, 'form', /whole GitHub token/);
  await falsch('key of an AI provider', { key: 'sk-ant-api03-test-test-test-test' }, 'form', /AI provider/);
  await falsch('space in the name', { owner: 'mara test' }, 'form', /account name/);
  await falsch('path as repository', { repo: '..' }, 'form', /repository/);
  await falsch('token without a repository', { key: P('github_pat_OHNE0000000000000000', { repos: [] }) }, 'repo', /Only select repositories/);
  await falsch('the repository has a different name', { repo: 'kairos-datei' }, 'repo', /It works for: kairos-daten/);
  await falsch('the account has a different name', { owner: 'mara-tset' }, 'name', /“mara-test”/);
  await falsch('read access only', { key: P('github_pat_LESEN000000000000000', { schreiben: false }) }, 'recht', /Read and write/);
  gh.repo.private = false; await falsch('public repository', {}, 'oeffentlich', /public/); gh.repo.private = true;
  gh.repo.archived = true; await falsch('archived repository', {}, 'recht', /archived/); gh.repo.archived = false;
  gh.aus = true; await falsch('no connection', {}, 'netz', /internet connection/); gh.aus = false;
  const leer = new GitHub(); Object.assign(leer.schluessel[KEY], { schreiben: false }); gh.repo = leer.repo; gh.schluessel[KEY].schreiben = false;
  await falsch('read access only, empty repository', {}, 'recht', /Read and write/); gh.schluessel[KEY].schreiben = true;
  gh.repo = new GitHub().repo; gh.leg({ items: { z1: E('Remote') } });
  r = await verbinde(a, { key: ` ${KEY}\n` }); da = await dat(a);
  ok('whitespace around the token does not matter, both plans combined', r.ok && r.fern === 1 && r.eigen === 1 && da.items.h1 && da.items.z1 && gh.plan.items.h1, r);
  await a.p.evaluate(() => Store.forget()); ok('removed from the device', await a.p.evaluate(() => !localStorage['kairos2-daten'] && !localStorage['kairos2-zugang'])); await a.p.close();

  a = await auf(gh, { items: { weg: E('Example') } }, false); r = await verbinde(a, {}, { nur: true });
  ok('take only the plan from GitHub', r.ok && !(await dat(a)).items.weg && !!(await dat(a)).items.z1 && !gh.plan.items.weg, r); await a.p.close();

  /* Both sides know the entry but have no common version (for example after a backup was loaded) */
  gh = new GitHub(); gh.leg({ items: { a: E('remote old', { u: 10 }), c: E('remote new', { u: 90 }) }, x: { 't/a/2027-09': { '01': 30, '02': 10 }, 'l/m/2027-09': { '03': 1 } } });
  a = await auf(gh, { items: { a: E('here new', { u: 50 }), c: E('here old', { u: 20 }) }, x: { 't/a/2027-09': { '01': 45 }, 'l/m/2027-09': { '04': 2 } } }, false); await verbinde(a); da = await dat(a);
  ok('first contact: the newer change wins', da.items.a.t === 'here new' && da.items.c.t === 'remote new', da.items);
  ok('first contact: times not doubled, values added', da.x['t/a/2027-09']['01'] === 45 && da.x['t/a/2027-09']['02'] === 10 && da.x['l/m/2027-09']['03'] === 1 && da.x['l/m/2027-09']['04'] === 2, da.x); await a.p.close();

  /* ---- Large files and full browser storage ---- */
  gh = new GitHub(); const viele = {}; for (let i = 0; i < 3000; i++) viele['g' + i] = E('Entry '+i, { n: 'Note with special letters äöüß '.repeat(16) }); gh.leg({ items: viele });
  ok('test file over 1 MB', gh.repo.datei.length > 1e6, gh.repo.datei.length);
  a = await auf(gh, null, false); r = await verbinde(a); ok('large file arrives', r.ok && r.fern === 3000 && /äöüß/.test((await dat(a)).items.g7.n), r);
  ok('an identical version is stored only once on the device', await a.p.evaluate(() => JSON.parse(localStorage['kairos2-daten']).b === 1));
  await put(a, [['nach', E('Afterwards')]]); r = await sync(a); ok('large file is saved', r.m === 'ok' && !!gh.plan.items.nach, r);
  await a.p.evaluate(() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'kairos2-daten') throw new DOMException('voll', 'QuotaExceededError'); return s.call(this, k, v); }; });
  await put(a, [['voll', E('No space left')]]); r = await sync(a);
  ok('full browser storage: the change still goes to GitHub', !!gh.plan.items.voll && !!(await dat(a)).items.voll && r.a === 'voll' && /saved on GitHub/.test(r.t), r); await a.p.close();

  /* ---- By itself: after a change, on coming back, two windows on one device ---- */
  gh = new GitHub(); gh.leg({ items: { a: E('Beginning') } }); a = await auf(gh, null); const zwei = await a.c.newPage(); await zwei.goto(a.url + '#ziele'); await zwei.waitForTimeout(400);
  await a.p.evaluate(() => P.save([P.neu({ id: 'selbst', t: 'By itself' })], 'Created')); await a.p.waitForTimeout(2700);
  ok('saves by itself after two seconds', !!gh.plan.items.selbst); ok('the second window sees it', await zwei.evaluate(() => !!Store.data.items.selbst));
  ok('only one new version', gh.repo.commits.length === 2, gh.repo.commits.length);
  gh.schluessel[KEY].abgelaufen = true; await sync(a); const l = gh.log.length; await a.p.evaluate(() => { dispatchEvent(new Event('online')); document.dispatchEvent(new Event('visibilitychange')); }); await a.p.waitForTimeout(200);
  ok('with an expired token it does not keep asking', gh.log.length === l, gh.log.slice(l));
});
