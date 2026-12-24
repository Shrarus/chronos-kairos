/* Offline, new versions and the page under a subpath, as on GitHub Pages. Works on a copy in the temp folder.
   Usage: node tests/offline.js */
const T = require('./lib'), { ok, D } = T, { GitHub, ZU } = require('./github'), { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const PFAD = '/chronos-kairos/', TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'kairos-')), LIVE = path.join(TMP, 'live'), NEU = path.join(TMP, 'neu');
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };
const richte = d => execFileSync('python3', [path.join(d, 'tools/stamp.py')], { encoding: 'utf8' }).trim().split(' ').pop();
for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'css', 'js', 'fonts', 'icons', 'werkzeug']) fs.cpSync(path.join(T.WURZEL, f), path.join(NEU, f), { recursive: true });
const veroeffentliche = (nur = () => true) => fs.cpSync(NEU, LIVE, { recursive: true, filter: f => fs.statSync(f).isDirectory() || nur(path.relative(NEU, f)) });

/* Like GitHub Pages: ten minutes in the browser cache. “weg” names files that are missing right now. */
let weg = '', aus = false; const anfragen = [];
const srv = http.createServer((q, a) => {
  if (aus) return q.socket.destroy(); const u = new URL(q.url, 'http://x'); anfragen.push(u.pathname + u.search);
  if (u.pathname === '/anderes/') { a.writeHead(200, { 'content-type': 'text/html' }); return a.end('<title>Other page</title>'); }
  const f = u.pathname.startsWith(PFAD) ? u.pathname.slice(PFAD.length) || 'index.html' : '../nichts', d = path.join(LIVE, f);
  if (f.startsWith('..') || f === weg || !fs.existsSync(d) || fs.statSync(d).isDirectory()) { a.writeHead(404); return a.end('Not here'); }
  a.writeHead(200, { 'content-type': TYP[path.extname(d)] || 'application/octet-stream', 'cache-control': 'max-age=600' }); a.end(fs.readFileSync(d));
});
const lager = p => p.evaluate(async () => Object.fromEntries(await Promise.all((await caches.keys()).map(async k => [k, (await (await caches.open(k)).keys()).map(r => r.url)]))));
const fassung = p => p.evaluate(() => document.querySelector('script[src*="js/app.js"]').src.split('=')[1]);
/* Everything the page has loaded belongs to one version */
const gemischt = p => p.evaluate(() => new Set(performance.getEntriesByType('resource').map(e => new URL(e.name).searchParams.get('v')).filter(Boolean)).size !== 1);
const hinweis = (p, ms = 6000) => p.waitForSelector('.gr-neu', { timeout: ms }).then(() => true, () => false);

T.run(async () => {
  const v1 = richte(NEU); veroeffentliche(); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const U = `http://localhost:${srv.address().port}`, A = U + PFAD;
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1200, height: 800 }, locale: 'en-GB' }), log = [], gh = new GitHub();
  await c.route(u => u.hostname === 'api.github.com', (r, q) => gh.netz(r, new URL(q.url())));
  const seite = async u => { const p = await c.newPage(); p.on('console', m => { if (['error', 'warning'].includes(m.type())) log.push(m.text()); }); p.on('pageerror', e => log.push('Page: '+e.message)); await p.goto(u); return p; };
  try {
    /* Another page at the same address has its own cache */
    const f = await seite(U + '/anderes/'); await f.evaluate(async () => { await (await caches.open('fremdes-lager')).put('/anderes/x', new Response('bleibt')); });
    let p = await seite(A + '#heute'); await p.evaluate(({ plan, zu }) => { localStorage.setItem('kairos2-daten', JSON.stringify({ d: plan, b: null })); localStorage.setItem('kairos2-zugang', JSON.stringify(zu)); }, { plan: { cap: 13, x: {}, ...D.plan({ n: 30 }) }, zu: ZU });
    await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 }); ok('no notice on the first visit', !await p.$('.gr-neu')); ok('applies only to its own path', await p.evaluate(async () => (await navigator.serviceWorker.ready).scope) === A);
    let L = await lager(p); ok('one version in the cache, plus the foreign one', Object.keys(L).sort().join() === ['fremdes-lager', 'kairos2-' + v1].sort().join(), Object.keys(L)); const liste = L['kairos2-' + v1].length;
    const da = L['kairos2-' + v1].map(u => u.replace(A, '').split('?')[0]), soll = ['', ...['css', 'js', 'fonts'].flatMap(o => fs.readdirSync(path.join(LIVE, o)).filter(f => !f.endsWith('.txt')).map(f => o + '/' + f))]; ok('all styles, scripts and fonts are ready', soll.every(f => da.includes(f)), soll.filter(f => !da.includes(f)));

    /* Second start without a connection, in every look with fonts */
    aus = true; gh.aus = true; await p.close(); log.length = 0; const alt = anfragen.length;
    for (const look of ['arkan', 'nacht', 'stadt']) {
      p = await seite(A); await p.evaluate(l => localStorage.setItem('kairos2-look', JSON.stringify({ look: l, mv: false })), look); await p.reload(); await p.waitForTimeout(500);
      const r = await p.evaluate(async () => { await document.fonts.ready; const s = [...document.fonts].filter(f => f.status !== 'unloaded'); return { look: document.documentElement.dataset.look, n: P.items().length, fehl: s.filter(f => f.status !== 'loaded').map(f => f.family), geladen: s.length }; });
      ok(`offline in the look ${look}`, r.look === look && r.n > 30 && !r.fehl.length && r.geladen > 1, r); if (look !== 'stadt') await p.close();
    }
    ok('with a search part and as index.html', (await (await p.goto(A + '?quelle=app')).text()).includes(v1) && (await (await p.goto(A + 'index.html#ziele')).text()).includes(v1)); ok('no request to the server', anfragen.length === alt, anfragen.slice(alt)); ok('offline only the one expected message', log.every(z => /^Failed to load resource/.test(z)), log.slice(0, 4));
    await p.evaluate(() => P.save([P.neu({ id: 'ohnenetz', t: 'Offline' })], 'Created')); await p.waitForTimeout(200); await p.reload(); await p.waitForTimeout(400); ok('an entry made offline stays', await p.evaluate(() => !!P.it('ohnenetz')));
    aus = gh.aus = false; await p.evaluate(() => Store.sync()); await p.waitForTimeout(600); ok('and goes to GitHub afterwards', !!gh.plan?.items.ohnenetz); L = await lager(p); ok('answers from GitHub do not end up in the cache', L['kairos2-' + v1].length === liste && !Object.values(L).flat().some(u => u.includes('api.github')));

    /* Broken releases: the old version stays complete */
    const js = path.join(NEU, 'js/patterns.js'); fs.appendFileSync(js, '\nwindow.FASSUNG=2;\n'); const v2 = richte(NEU); const pruefe = () => p.evaluate(async () => { const r = await navigator.serviceWorker.ready; try { await r.update(); } catch (_) { } const w = r.installing; if (w) await new Promise(g => w.addEventListener('statechange', g, { once: true })); return !!r.waiting; });
    const bleibt = async n => { ok(n+': nothing is waiting', !await pruefe()); const k = Object.keys(await lager(p)); ok(n+': old version complete, nothing left over', k.includes('kairos2-' + v1) && !k.includes('kairos2-' + v2), k); const z = await seite(A); ok(n+': the page runs', await fassung(z) === v1 && !await gemischt(z)); await z.close(); };
    veroeffentliche(f => f === 'sw.js'); await bleibt('only sw.js is new'); veroeffentliche(f => f !== 'js/patterns.js'); await bleibt('one script is still old');
    /* The same file is missing that was still old a moment ago, and already before publishing. Every open page also looks for a new version:
       otherwise such an attempt from a moment ago would briefly find everything complete and would be right to switch. */
    weg = 'js/patterns.js'; veroeffentliche(); await bleibt('a file is missing'); weg = '';

    /* Complete new version */
    const q = await seite(A + '#ziele'); await q.waitForTimeout(300); await p.evaluate(() => { window.marke = 1; }); ok('the new version is waiting', await pruefe() || await pruefe()); ok('the notice appears', await hinweis(p) && /New version ready/.test(await p.textContent('.gr-neu'))); ok('no forced reload', await p.evaluate(() => window.marke === 1 && !window.FASSUNG));
    const w = await seite(A); ok('until then windows still start completely in the old version', await fassung(w) === v1 && !await gemischt(w)); ok('and mention the new one', await hinweis(w)); await w.close();
    const breite = await p.evaluate(() => { const r = document.querySelector('.gr-neu').getBoundingClientRect(); return [r.left >= 0, r.right <= innerWidth, r.bottom <= innerHeight, ...[...document.querySelectorAll('.gr-neu button')].map(b => b.offsetHeight >= 40)]; }); ok('the notice is completely in view', breite.every(Boolean), breite);
    await q.evaluate(() => { window.marke = 2; }); await Promise.all([p.waitForEvent('load'), p.click('.gr-neu .pri')]); await p.waitForTimeout(400); ok('after the button the new one runs', await fassung(p) === v2 && await p.evaluate(() => window.FASSUNG === 2) && !await gemischt(p)); ok('the plan is still there', await p.evaluate(() => !!P.it('ohnenetz'))); ok('no second notice', !await p.$('.gr-neu'));
    ok('the other window does not reload unasked, but says so', await q.evaluate(() => window.marke === 2) && await hinweis(q)); await Promise.all([q.waitForEvent('load'), q.click('.gr-neu .pri')]); ok('and switches at the press of a button', await fassung(q) === v2);
    L = Object.keys(await lager(p)).sort(); ok('old version cleared away, the foreign cache stays', L.join() === ['fremdes-lager', 'kairos2-' + v2].sort().join(), L);
    ok('other pages at the same address stay untouched', (await (await f.goto(U + '/anderes/')).text()).includes('Other page'));

    /* Back to the running version while the next one is already waiting, and only sw.js is there so far: the attempt must not delete its own cache */
    const v2js = fs.readFileSync(js); fs.appendFileSync(js, '\nwindow.FASSUNG=3;\n'); richte(NEU); veroeffentliche(); await pruefe() || await pruefe(); fs.writeFileSync(js, v2js); ok('going back gives the same version', richte(NEU) === v2);
    weg = 'js/patterns.js'; veroeffentliche(); await pruefe(); L = await lager(p); ok('back to the running version: its cache stays complete', L['kairos2-' + v2]?.length === liste, Object.keys(L));
    aus = true; const n = await seite(A); ok('and it starts offline', await fassung(n) === v2); await n.close(); aus = false; weg = '';
    const m = JSON.parse(fs.readFileSync(path.join(LIVE, 'manifest.webmanifest'), 'utf8')); ok('manifest: the start is inside its own path', new URL(m.start_url, A + 'manifest.webmanifest').href.startsWith(A) && new URL(m.scope, A + 'manifest.webmanifest').href === A);

    /* Opened as a file */
    log.length = 0; const g = await seite('file://' + path.join(LIVE, 'index.html') + '#ziele'); await g.waitForTimeout(500); await g.evaluate(() => P.save([P.neu({ id: 'datei', t: 'As a file' })], 'Created')); await g.click('#mem'); ok('also runs as a file', await g.evaluate(() => !!P.it('datei')) && /open as a file/.test(await g.textContent('#c-app')), log.slice(0, 5)); ok('without errors', !log.length, log.slice(0, 4));
    await g.evaluate(zu => localStorage.setItem('kairos2-zugang', JSON.stringify(zu)), ZU); await g.reload(); await g.waitForTimeout(600); await g.evaluate(() => P.mod.geraete.oeffne('verbinden')); await g.waitForFunction(() => /^[\w-]{200,}$/.test(document.querySelector('.gr-paket')?.value || '')); ok('file: package as text instead of a picture, sync works', !await g.$('svg.gr-bild') && await g.evaluate(() => Store.mode) === 'ok');
  } finally { await b.close(); srv.close(); fs.rmSync(TMP, { recursive: true, force: true }); }
});
