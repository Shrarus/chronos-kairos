/* Offline, neue Fassungen und die Seite unter einem Unterpfad, wie bei GitHub Pages. Arbeitet auf einer Kopie im Temp-Ordner.
   Aufruf: node tests/offline.js */
const T = require('./lib'), { ok, D } = T, { GitHub, ZU } = require('./github'), { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const PFAD = '/chronos-kairos/', TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'kairos-')), LIVE = path.join(TMP, 'live'), NEU = path.join(TMP, 'neu');
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };
const richte = d => execFileSync('python3', [path.join(d, 'werkzeug/richten.py')], { encoding: 'utf8' }).trim().split(' ').pop();
for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'css', 'js', 'fonts', 'icons', 'werkzeug']) fs.cpSync(path.join(T.WURZEL, f), path.join(NEU, f), { recursive: true });
const veroeffentliche = (nur = () => true) => fs.cpSync(NEU, LIVE, { recursive: true, filter: f => fs.statSync(f).isDirectory() || nur(path.relative(NEU, f)) });

/* Wie GitHub Pages: zehn Minuten im Zwischenspeicher des Browsers. „weg“ nennt Dateien, die gerade fehlen. */
let weg = '', aus = false; const anfragen = [];
const srv = http.createServer((q, a) => {
  if (aus) return q.socket.destroy(); const u = new URL(q.url, 'http://x'); anfragen.push(u.pathname + u.search);
  if (u.pathname === '/anderes/') { a.writeHead(200, { 'content-type': 'text/html' }); return a.end('<title>Andere Seite</title>'); }
  const f = u.pathname.startsWith(PFAD) ? u.pathname.slice(PFAD.length) || 'index.html' : '../nichts', d = path.join(LIVE, f);
  if (f.startsWith('..') || f === weg || !fs.existsSync(d) || fs.statSync(d).isDirectory()) { a.writeHead(404); return a.end('Nicht da'); }
  a.writeHead(200, { 'content-type': TYP[path.extname(d)] || 'application/octet-stream', 'cache-control': 'max-age=600' }); a.end(fs.readFileSync(d));
});
const lager = p => p.evaluate(async () => Object.fromEntries(await Promise.all((await caches.keys()).map(async k => [k, (await (await caches.open(k)).keys()).map(r => r.url)]))));
const fassung = p => p.evaluate(() => document.querySelector('script[src*="js/app.js"]').src.split('=')[1]);
/* Alles, was die Seite geladen hat, gehört zu einer Fassung */
const gemischt = p => p.evaluate(() => new Set(performance.getEntriesByType('resource').map(e => new URL(e.name).searchParams.get('v')).filter(Boolean)).size !== 1);
const hinweis = (p, ms = 6000) => p.waitForSelector('.gr-neu', { timeout: ms }).then(() => true, () => false);

T.run(async () => {
  const v1 = richte(NEU); veroeffentliche(); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const U = `http://localhost:${srv.address().port}`, A = U + PFAD;
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1200, height: 800 }, locale: 'de-DE' }), log = [], gh = new GitHub();
  await c.route(u => u.hostname === 'api.github.com', (r, q) => gh.netz(r, new URL(q.url())));
  const seite = async u => { const p = await c.newPage(); p.on('console', m => { if (['error', 'warning'].includes(m.type())) log.push(m.text()); }); p.on('pageerror', e => log.push('Seite: ' + e.message)); await p.goto(u); return p; };
  try {
    /* Eine andere Seite unter derselben Adresse hat ein eigenes Lager */
    const f = await seite(U + '/anderes/'); await f.evaluate(async () => { await (await caches.open('fremdes-lager')).put('/anderes/x', new Response('bleibt')); });
    let p = await seite(A + '#heute'); await p.evaluate(({ plan, zu }) => { localStorage.setItem('kairos2-daten', JSON.stringify({ d: plan, b: null })); localStorage.setItem('kairos2-zugang', JSON.stringify(zu)); }, { plan: { cap: 13, x: {}, ...D.plan({ n: 30 }) }, zu: ZU });
    await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 }); ok('kein Hinweis beim ersten Besuch', !await p.$('.gr-neu')); ok('gilt nur für den eigenen Pfad', await p.evaluate(async () => (await navigator.serviceWorker.ready).scope) === A);
    let L = await lager(p); ok('eine Fassung im Lager, dazu das fremde', Object.keys(L).sort().join() === ['fremdes-lager', 'kairos2-' + v1].sort().join(), Object.keys(L)); const liste = L['kairos2-' + v1].length;
    const da = L['kairos2-' + v1].map(u => u.replace(A, '').split('?')[0]), soll = ['', ...['css', 'js', 'fonts'].flatMap(o => fs.readdirSync(path.join(LIVE, o)).filter(f => !f.endsWith('.txt')).map(f => o + '/' + f))]; ok('alle Stile, Skripte und Schriften liegen bereit', soll.every(f => da.includes(f)), soll.filter(f => !da.includes(f)));

    /* Zweiter Start ohne Netz, in jedem Look mit Schriften */
    aus = true; gh.aus = true; await p.close(); log.length = 0; const alt = anfragen.length;
    for (const look of ['arkan', 'nacht', 'stadt']) {
      p = await seite(A); await p.evaluate(l => localStorage.setItem('kairos2-look', JSON.stringify({ look: l, mv: false })), look); await p.reload(); await p.waitForTimeout(500);
      const r = await p.evaluate(async () => { await document.fonts.ready; const s = [...document.fonts].filter(f => f.status !== 'unloaded'); return { look: document.documentElement.dataset.look, n: P.items().length, fehl: s.filter(f => f.status !== 'loaded').map(f => f.family), geladen: s.length }; });
      ok(`ohne Netz im Look ${look}`, r.look === look && r.n > 30 && !r.fehl.length && r.geladen > 1, r); if (look !== 'stadt') await p.close();
    }
    ok('mit Suchteil und als index.html', (await (await p.goto(A + '?quelle=app')).text()).includes(v1) && (await (await p.goto(A + 'index.html#ziele')).text()).includes(v1)); ok('dabei keine Anfrage an den Server', anfragen.length === alt, anfragen.slice(alt)); ok('ohne Netz nur die eine erwartete Meldung', log.every(z => /^Failed to load resource/.test(z)), log.slice(0, 4));
    await p.evaluate(() => P.save([P.neu({ id: 'ohnenetz', t: 'Ohne Netz' })], 'Angelegt')); await p.waitForTimeout(200); await p.reload(); await p.waitForTimeout(400); ok('Eintrag ohne Netz bleibt', await p.evaluate(() => !!P.it('ohnenetz')));
    aus = gh.aus = false; await p.evaluate(() => Store.sync()); await p.waitForTimeout(600); ok('und geht danach zu GitHub', !!gh.plan?.items.ohnenetz); L = await lager(p); ok('Antworten von GitHub landen nicht im Lager', L['kairos2-' + v1].length === liste && !Object.values(L).flat().some(u => u.includes('api.github')));

    /* Kaputte Veröffentlichungen: Die alte Fassung bleibt ganz */
    const js = path.join(NEU, 'js/muster.js'); fs.appendFileSync(js, '\nwindow.FASSUNG=2;\n'); const v2 = richte(NEU); const pruefe = () => p.evaluate(async () => { const r = await navigator.serviceWorker.ready; try { await r.update(); } catch (_) { } const w = r.installing; if (w) await new Promise(g => w.addEventListener('statechange', g, { once: true })); return !!r.waiting; });
    const bleibt = async n => { ok(n + ': nichts wartet', !await pruefe()); const k = Object.keys(await lager(p)); ok(n + ': alte Fassung vollständig, kein Rest', k.includes('kairos2-' + v1) && !k.includes('kairos2-' + v2), k); const z = await seite(A); ok(n + ': Seite läuft', await fassung(z) === v1 && !await gemischt(z)); await z.close(); };
    veroeffentliche(f => f === 'sw.js'); await bleibt('nur sw.js ist neu'); veroeffentliche(f => f !== 'js/muster.js'); await bleibt('ein Skript ist noch alt');
    /* Es fehlt dieselbe Datei, die eben noch alt war, und zwar schon vor dem Veröffentlichen. Jede geöffnete Seite sucht nebenbei nach einer neuen Fassung:
       Ein solcher Versuch von eben fände sonst für einen Augenblick alles vollständig vor und dürfte zu Recht wechseln. */
    weg = 'js/muster.js'; veroeffentliche(); await bleibt('eine Datei fehlt'); weg = '';

    /* Vollständige neue Fassung */
    const q = await seite(A + '#ziele'); await q.waitForTimeout(300); await p.evaluate(() => { window.marke = 1; }); ok('neue Fassung wartet', await pruefe() || await pruefe()); ok('Hinweis erscheint', await hinweis(p) && /Neue Fassung bereit/.test(await p.textContent('.gr-neu'))); ok('kein erzwungenes Neuladen', await p.evaluate(() => window.marke === 1 && !window.FASSUNG));
    const w = await seite(A); ok('bis dahin starten Fenster noch ganz in der alten Fassung', await fassung(w) === v1 && !await gemischt(w)); ok('und nennen die neue', await hinweis(w)); await w.close();
    const breite = await p.evaluate(() => { const r = document.querySelector('.gr-neu').getBoundingClientRect(); return [r.left >= 0, r.right <= innerWidth, r.bottom <= innerHeight, ...[...document.querySelectorAll('.gr-neu button')].map(b => b.offsetHeight >= 40)]; }); ok('Hinweis liegt ganz im Bild', breite.every(Boolean), breite);
    await q.evaluate(() => { window.marke = 2; }); await Promise.all([p.waitForEvent('load'), p.click('.gr-neu .pri')]); await p.waitForTimeout(400); ok('nach dem Knopf läuft die neue', await fassung(p) === v2 && await p.evaluate(() => window.FASSUNG === 2) && !await gemischt(p)); ok('Plan ist noch da', await p.evaluate(() => !!P.it('ohnenetz'))); ok('kein zweiter Hinweis', !await p.$('.gr-neu'));
    ok('das andere Fenster lädt nicht ungefragt neu, sagt es aber', await q.evaluate(() => window.marke === 2) && await hinweis(q)); await Promise.all([q.waitForEvent('load'), q.click('.gr-neu .pri')]); ok('und wechselt auf Knopfdruck', await fassung(q) === v2);
    L = Object.keys(await lager(p)).sort(); ok('alte Fassung weggeräumt, fremdes Lager bleibt', L.join() === ['fremdes-lager', 'kairos2-' + v2].sort().join(), L);
    ok('andere Seiten derselben Adresse bleiben unberührt', (await (await f.goto(U + '/anderes/')).text()).includes('Andere Seite'));

    /* Zurück auf die laufende Fassung, während schon die nächste wartet, und erst sw.js ist da: Der Versuch darf das eigene Lager nicht löschen */
    const v2js = fs.readFileSync(js); fs.appendFileSync(js, '\nwindow.FASSUNG=3;\n'); richte(NEU); veroeffentliche(); await pruefe() || await pruefe(); fs.writeFileSync(js, v2js); ok('Zurück ergibt dieselbe Fassung', richte(NEU) === v2);
    weg = 'js/muster.js'; veroeffentliche(); await pruefe(); L = await lager(p); ok('Zurück auf die laufende Fassung: ihr Lager bleibt vollständig', L['kairos2-' + v2]?.length === liste, Object.keys(L));
    aus = true; const n = await seite(A); ok('und sie startet ohne Netz', await fassung(n) === v2); await n.close(); aus = false; weg = '';
    const m = JSON.parse(fs.readFileSync(path.join(LIVE, 'manifest.webmanifest'), 'utf8')); ok('Manifest: Start liegt im eigenen Pfad', new URL(m.start_url, A + 'manifest.webmanifest').href.startsWith(A) && new URL(m.scope, A + 'manifest.webmanifest').href === A);

    /* Als Datei geöffnet */
    log.length = 0; const g = await seite('file://' + path.join(LIVE, 'index.html') + '#ziele'); await g.waitForTimeout(500); await g.evaluate(() => P.save([P.neu({ id: 'datei', t: 'Als Datei' })], 'Angelegt')); await g.click('#mem'); ok('läuft auch als Datei', await g.evaluate(() => !!P.it('datei')) && /als Datei geöffnet/.test(await g.textContent('#c-app')), log.slice(0, 5)); ok('dabei ohne Fehler', !log.length, log.slice(0, 4));
    await g.evaluate(zu => localStorage.setItem('kairos2-zugang', JSON.stringify(zu)), ZU); await g.reload(); await g.waitForTimeout(600); await g.evaluate(() => P.mod.geraete.oeffne('verbinden')); await g.waitForFunction(() => /^[\w-]{200,}$/.test(document.querySelector('.gr-paket')?.value || '')); ok('Datei: Paket als Text statt Bild, Abgleich geht', !await g.$('svg.gr-bild') && await g.evaluate(() => Store.mode) === 'ok');
  } finally { await b.close(); srv.close(); fs.rmSync(TMP, { recursive: true, force: true }); }
});
