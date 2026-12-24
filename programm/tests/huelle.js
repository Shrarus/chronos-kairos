/* Startet das Programm wirklich, bedient die Seite über die Fernsteuerung von Chromium und prüft, was die Hülle leisten muss.
   node programm/tests/huelle.js                        das Programm aus dem Ordner, mit Electron aus node_modules
   node programm/tests/huelle.js --programm PFAD        ein gebautes oder installiertes Programm, etwa programm/aus/win-unpacked/Kairos.exe
   Bilder landen in programm/aus/bild/ (oder BILD=…). Gearbeitet wird in einem leeren Wegwerfordner, dein Plan bleibt unberührt.
   Braucht nur Node 22. Unter Linux ohne Bildschirm mit xvfb-run davor, und nie als root. */
'use strict';
const {spawn} = require('node:child_process'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');

const HIER = path.join(__dirname, '..'),
  i = process.argv.indexOf('--programm'),
  FERTIG = i > 0 ? path.resolve(process.argv[i + 1]) : '';
const BILD = process.env.BILD || path.join(HIER, 'aus', 'bild'),
  FASSUNG = require('../package.json').version;
const DATEN = fs.mkdtempSync(path.join(os.tmpdir(), 'kairos-probe-'));

let gut = 0,
  schlecht = 0;
const ok = (name, wahr, zusatz = '') => {
  if (wahr) return void gut++;
  schlecht++;
  console.log('FEHLER', name, zusatz === '' ? '' : JSON.stringify(zusatz)?.slice(0, 600));
};
const warte = ms => new Promise(r => setTimeout(r, ms));
async function bis(f, ms, was) {
  for (const ende = Date.now() + ms; Date.now() < ende; await warte(150)) {
    const v = await f().catch(() => null);
    if (v) return v;
  }
  throw Error('Zu lange gewartet: ' + was);
}

function starte() {
  const [datei, vorn] = FERTIG ? [FERTIG, []] : [require('electron'), [HIER]];
  const k = spawn(datei, [...vorn, '--remote-debugging-port=0', '--user-data-dir=' + DATEN], {stdio: ['ignore', 'pipe', 'pipe']});
  k.text = '';
  for (const s of [k.stdout, k.stderr]) s.on('data', d => (k.text += d));
  k.ende = new Promise(r => k.on('exit', (code, signal) => r(code ?? signal)));
  k.on('error', f => (k.text += f.message));
  return k;
}

/* Ein laufendes Programm mit seiner Seite. Der Anschluss steht in einer Datei, die Chromium beim Start schreibt. */
async function auf() {
  const merk = path.join(DATEN, 'DevToolsActivePort');
  fs.rmSync(merk, {force: true});
  const k = starte();
  const seite = await bis(
    async () => {
      const port = fs.readFileSync(merk, 'utf8').split('\n')[0];
      return (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(s => s.type === 'page' && s.url.startsWith('app://kairos/'));
    },
    60000,
    'das Fenster öffnet sich nicht. ' + k.text.slice(-1500),
  );
  const w = new WebSocket(seite.webSocketDebuggerUrl),
    offen = new Map(),
    t = {k, log: [], fremd: [], antworten: null};
  let nr = 0;
  await new Promise((r, f) => ((w.onopen = r), (w.onerror = () => f(Error('Die Fernsteuerung nimmt keine Verbindung an.')))));
  t.ruf = (method, params = {}) =>
    new Promise((r, f) => {
      offen.set(++nr, [r, f]);
      w.send(JSON.stringify({id: nr, method, params}));
    });
  w.onmessage = e => {
    const m = JSON.parse(e.data),
      p = m.params;
    if (m.id) {
      const [r, f] = offen.get(m.id);
      offen.delete(m.id);
      return m.error ? f(Error(m.error.message)) : r(m.result);
    }
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.type)) t.log.push(p.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Runtime.exceptionThrown') t.log.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
    if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(p.entry.level)) t.log.push(p.entry.text);
    /* Nichts geht wirklich ins Netz: Jede Anfrage nach draußen wird hier beantwortet und vermerkt */
    if (m.method === 'Fetch.requestPaused') {
      t.fremd.push(p.request.url);
      const a = t.antworten?.[p.request.url];
      if (!a) return void t.ruf('Fetch.failRequest', {requestId: p.requestId, errorReason: 'InternetDisconnected'});
      const kopf = [
        {name: 'content-type', value: 'application/json'},
        {name: 'access-control-allow-origin', value: '*'},
      ];
      t.ruf('Fetch.fulfillRequest', {requestId: p.requestId, responseCode: 200, responseHeaders: kopf, body: Buffer.from(JSON.stringify(a)).toString('base64')});
    }
  };
  t.tu = async (f, ...a) => {
    const r = await t.ruf('Runtime.evaluate', {expression: `(${f})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true, userGesture: true});
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  t.bild = async name => {
    fs.mkdirSync(BILD, {recursive: true});
    const {data} = await t.ruf('Page.captureScreenshot', {format: 'png'});
    fs.writeFileSync(path.join(BILD, `${process.platform}-${name}.png`), Buffer.from(data, 'base64'));
  };
  /* So schließt auch ein Mensch das Fenster: Die Seite wird gefragt, danach endet das Programm */
  t.zu = async () => {
    t.tu(() => setTimeout(() => window.close(), 50)).catch(() => {});
    const code = await Promise.race([k.ende, warte(15000).then(() => 'läuft noch')]);
    if (code === 'läuft noch') k.kill('SIGKILL');
    return code;
  };
  await t.ruf('Runtime.enable');
  await t.ruf('Log.enable');
  await t.ruf('Fetch.enable', {patterns: [{urlPattern: 'http*'}]});
  await bis(() => t.tu(() => typeof P !== 'undefined' && P.loaded && document.readyState === 'complete'), 30000, 'die Seite wird nicht fertig');
  return t;
}

async function pruefe() {
  let t = await auf();
  /* Die tägliche Nachfrage nach einer neuen Fassung soll nicht dazwischenkommen */
  await t.tu(() => localStorage.setItem('kairos2-programm', JSON.stringify({zuletzt: Date.now()})));
  await warte(2500);
  const da = await t.tu(() => ({adresse: location.href, sicher: isSecureContext, art: Programm.art, system: Programm.system, fassung: Programm.fassung, ordner: Programm.ordner, claude: !!Programm.claude}));
  ok('Seite kommt aus dem Programm', da.adresse.startsWith('app://kairos/index.html') && da.sicher, da);
  ok('Programm stellt sich vor', da.art === 'desktop' && da.system === (process.platform === 'win32' ? 'windows' : 'linux') && da.fassung === FASSUNG && da.claude, da);
  ok('Speicherort', path.resolve(da.ordner) === path.resolve(DATEN), da.ordner);
  ok(
    'Karte ist gezeichnet',
    await t.tu(() => {
      const c = document.querySelector('#topo'),
        d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
      return n > 5000;
    }),
  );
  await t.bild('start');

  /* Ein Ziel wie ein Mensch anlegen */
  await t.tu(async () => {
    const klick = s => document.querySelector(s).click(),
      warte = ms => new Promise(r => setTimeout(r, ms));
    klick('[data-act="anf.ziel"]');
    await warte(300);
    document.querySelector('.anf-ziel [name=t]').value = 'Probeziel für das Programm';
    klick('.anf-ziel .anf-b input');
    klick('.anf-ziel [type=submit]');
    await warte(600);
    klick('#mem');
    await warte(500);
  });
  ok('Ziel angelegt', (await t.tu(() => P.items().map(x => x.t).join())) === 'Probeziel für das Programm');
  const speicher = await t.tu(() => document.querySelector('#cfg').innerText);
  ok('Speicher nennt Ordner und Fassung', speicher.includes(da.ordner) && speicher.includes(FASSUNG), speicher.slice(0, 900));
  ok('Speicher spricht nicht vom Browser', !/browser/i.test(speicher), speicher.match(/.{0,60}browser.{0,40}/gi));
  await t.bild('speicher');

  /* Die Hülle gibt nur die Dateien der Seite heraus und sagt zu fast allem Nein */
  ok('Keine Meldung beim Bedienen', !t.log.length, t.log);
  const wege = await t.tu(() => Promise.all(['/js/kern.js', '/main.js', '/preload.js', '/package.json', '/js/..%2F..%2Fmain.js', '/js/', '/README.md'].map(p => fetch(p).then(r => r.status))));
  ok('Nur die Dateien der Seite', wege.join() === '200,404,404,404,404,404,404', wege);
  await warte(200);
  ok('Chromium meldet nur die sechs fehlenden Dateien', t.log.length === 6 && t.log.every(z => z.includes('404')), t.log);
  t.log.length = 0;
  const rechte = await t.tu(() => Promise.all(['notifications', 'persistent-storage', 'geolocation', 'camera', 'microphone', 'clipboard-read'].map(name => navigator.permissions.query({name}).then(r => r.state))));
  ok('Rechte', rechte.join() === 'granted,granted,denied,denied,denied,denied', rechte);
  ok('Kein Zugriff auf Node', await t.tu(() => typeof require === 'undefined' && typeof process === 'undefined' && typeof module === 'undefined'));
  await t.tu(() => void (location.href = 'https://example.org/'));
  await warte(500);
  ok('Fremde Seiten kommen nicht ins Fenster', (await t.tu(() => location.href)).startsWith('app://kairos/'));
  ok('Keine Anfrage nach draußen', !t.fremd.length, t.fremd);

  /* Hinweis auf eine neue Fassung: eine Zeile, die sich merken lässt */
  t.antworten = {'https://api.github.com/repos/Shrarus/chronos-kairos/releases/latest': {tag_name: 'v99.0.0'}};
  const neu = await t.tu(async () => {
    const haken = document.querySelector('[data-chg="pr.aus"]');
    haken.click();
    haken.click();
    for (let i = 0; i < 40 && !document.querySelector('.gr-neu'); i++) await new Promise(r => setTimeout(r, 100));
    const text = document.querySelector('.gr-neu')?.textContent || '';
    document.querySelector('[data-act="pr.weg"]')?.click();
    return [text, !!document.querySelector('.gr-neu'), JSON.parse(localStorage.getItem('kairos2-programm'))];
  });
  ok('Hinweis auf eine neue Fassung', neu[0].includes('99.0.0') && !neu[1] && neu[2].weg === '99.0.0' && t.fremd.length === 1, [neu, t.fremd]);

  /* Ein zweiter Start holt nur das offene Fenster vor */
  const zwei = starte(),
    code = await Promise.race([zwei.ende, warte(20000).then(() => 'läuft noch')]);
  if (code === 'läuft noch') zwei.kill('SIGKILL');
  ok('Zweiter Start endet von selbst', code === 0, [code, zwei.text.slice(-300)]);
  ok('Das erste Fenster läuft weiter', await t.tu(() => P.loaded));

  ok('Keine Meldung in der Konsole', !t.log.length, t.log);
  ok('Schließen beendet das Programm', (await t.zu()) === 0);
  ok('Fenster gemerkt', JSON.parse(fs.readFileSync(path.join(DATEN, 'fenster.json'), 'utf8')).width > 300);

  t = await auf();
  await warte(1000);
  ok('Der Plan ist nach dem Neustart noch da', (await t.tu(() => P.items().map(x => x.t).join())) === 'Probeziel für das Programm');
  ok('Der Hinweis bleibt weg', !(await t.tu(() => !!document.querySelector('.gr-neu'))));
  await t.bild('neustart');
  ok('Keine Meldung nach dem Neustart', !t.log.length, t.log);
  await t.zu();
}

const start = Date.now();
pruefe()
  .catch(f => {
    schlecht++;
    console.log('ABBRUCH', f.stack?.slice(0, 2500));
  })
  .finally(async () => {
    await warte(500);
    try {
      fs.rmSync(DATEN, {recursive: true, force: true, maxRetries: 5, retryDelay: 400});
    } catch (_) {} /* Windows gibt Dateien manchmal erst später frei */
    console.log(`huelle.js: ${gut} gut, ${schlecht} schlecht, ${((Date.now() - start) / 1000).toFixed(1)} s`);
    process.exit(schlecht ? 1 : 0);
  });
