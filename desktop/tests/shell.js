/* Really starts the program, operates the page through Chromium's remote control and checks what the shell has to do.
   node desktop/tests/shell.js                        the program from the folder, with Electron from node_modules
   node desktop/tests/shell.js --program PATH        a built or installed program, such as desktop/dist/win-unpacked/Kairos.exe
   Pictures go to desktop/dist/pictures/ (or BILD=…). It works in an empty throwaway folder, your plan is not touched.
   Needs only Node 22. On Linux without a screen put xvfb-run in front, and never run it as root. */
'use strict';
const {spawn} = require('node:child_process'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');

const HIER = path.join(__dirname, '..'),
  i = process.argv.indexOf('--program'),
  FERTIG = i > 0 ? path.resolve(process.argv[i + 1]) : '';
const BILD = process.env.BILD || path.join(HIER, 'dist', 'pictures'),
  FASSUNG = require('../package.json').version;
const DATEN = fs.mkdtempSync(path.join(os.tmpdir(), 'kairos-probe-'));

let gut = 0,
  schlecht = 0;
const ok = (name, wahr, zusatz = '') => {
  if (wahr) return void gut++;
  schlecht++;
  console.log('FAIL', name, zusatz === '' ? '' : JSON.stringify(zusatz)?.slice(0, 600));
};
const warte = ms => new Promise(r => setTimeout(r, ms));
async function bis(f, ms, was) {
  for (const ende = Date.now() + ms; Date.now() < ende; await warte(150)) {
    const v = await f().catch(() => null);
    if (v) return v;
  }
  throw Error('Waited too long: '+was);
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

/* A running program with its page. The port is in a file that Chromium writes when it starts. */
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
    'the window does not open. '+k.text.slice(-1500),
  );
  const w = new WebSocket(seite.webSocketDebuggerUrl),
    offen = new Map(),
    t = {k, log: [], fremd: [], antworten: null};
  let nr = 0;
  await new Promise((r, f) => ((w.onopen = r), (w.onerror = () => f(Error('The remote control accepts no connection.')))));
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
    /* Nothing really goes to the network: every request to the outside is answered and noted here */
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
  /* This is how a person closes the window too: the page is asked, then the program ends */
  t.zu = async () => {
    t.tu(() => setTimeout(() => window.close(), 50)).catch(() => {});
    const code = await Promise.race([k.ende, warte(15000).then(() => 'still running')]);
    if (code === 'still running') k.kill('SIGKILL');
    return code;
  };
  await t.ruf('Runtime.enable');
  await t.ruf('Log.enable');
  await t.ruf('Fetch.enable', {patterns: [{urlPattern: 'http*'}]});
  await bis(() => t.tu(() => typeof P !== 'undefined' && P.loaded && document.readyState === 'complete'), 30000, 'the page does not finish loading');
  return t;
}

async function pruefe() {
  let t = await auf();
  /* The daily check for a new version should not get in the way */
  await t.tu(() => localStorage.setItem('kairos2-programm', JSON.stringify({zuletzt: Date.now()})));
  await warte(2500);
  const da = await t.tu(() => ({adresse: location.href, sicher: isSecureContext, art: Programm.art, system: Programm.system, fassung: Programm.fassung, ordner: Programm.ordner, claude: !!Programm.claude}));
  ok('Page comes from the program', da.adresse.startsWith('app://kairos/index.html') && da.sicher, da);
  ok('Program introduces itself', da.art === 'desktop' && da.system === (process.platform === 'win32' ? 'windows' : 'linux') && da.fassung === FASSUNG && da.claude, da);
  ok('Storage location', path.resolve(da.ordner) === path.resolve(DATEN), da.ordner);
  ok(
    'Map is drawn',
    await t.tu(() => {
      const c = document.querySelector('#topo'),
        d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
      return n > 5000;
    }),
  );
  await t.bild('start');

  /* Create a goal the way a person does */
  await t.tu(async () => {
    const klick = s => document.querySelector(s).click(),
      warte = ms => new Promise(r => setTimeout(r, ms));
    klick('[data-act="anf.ziel"]');
    await warte(300);
    document.querySelector('.anf-ziel [name=t]').value = 'Test goal for the program';
    klick('.anf-ziel .anf-b input');
    klick('.anf-ziel [type=submit]');
    await warte(600);
    klick('#mem');
    await warte(500);
  });
  ok('Goal created', (await t.tu(() => P.items().map(x => x.t).join())) === 'Test goal for the program');
  const speicher = await t.tu(() => document.querySelector('#cfg').innerText);
  ok('Storage shows folder and version', speicher.includes(da.ordner) && speicher.includes(FASSUNG), speicher.slice(0, 900));
  ok('Storage does not mention the browser', !/browser/i.test(speicher), speicher.match(/.{0,60}browser.{0,40}/gi));
  await t.bild('speicher');

  /* The shell hands out only the page's files and says no to almost everything */
  ok('No message during use', !t.log.length, t.log);
  const wege = await t.tu(() => Promise.all(['/js/core.js', '/main.js', '/preload.js', '/package.json', '/js/..%2F..%2Fmain.js', '/js/', '/README.md'].map(p => fetch(p).then(r => r.status))));
  ok('Only the page\'s files', wege.join() === '200,404,404,404,404,404,404', wege);
  await warte(200);
  ok('Chromium reports only the six missing files', t.log.length === 6 && t.log.every(z => z.includes('404')), t.log);
  t.log.length = 0;
  const rechte = await t.tu(() => Promise.all(['notifications', 'persistent-storage', 'geolocation', 'camera', 'microphone', 'clipboard-read'].map(name => navigator.permissions.query({name}).then(r => r.state))));
  ok('Permissions', rechte.join() === 'granted,granted,denied,denied,denied,denied', rechte);
  /* A finished program brings only English texts along. Out of node_modules Electron has all languages. */
  const sprache = await t.tu(() => [navigator.language, Object.assign(document.createElement('input'), {required: true}).validationMessage]);
  ok('Built-in texts are English', sprache[0] === 'en-GB' && (!FERTIG || /^Please fill/.test(sprache[1])), sprache);
  ok('No access to Node', await t.tu(() => typeof require === 'undefined' && typeof process === 'undefined' && typeof module === 'undefined'));
  await t.tu(() => void (location.href = 'https://example.org/'));
  await warte(500);
  ok('Other pages do not get into the window', (await t.tu(() => location.href)).startsWith('app://kairos/'));
  ok('No request to the outside', !t.fremd.length, t.fremd);

  /* Notice about a new version: one line that can be dismissed for good */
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
  ok('Notice about a new version', neu[0].includes('99.0.0') && !neu[1] && neu[2].weg === '99.0.0' && t.fremd.length === 1, [neu, t.fremd]);

  /* A second start only brings the open window to the front */
  const zwei = starte(),
    code = await Promise.race([zwei.ende, warte(20000).then(() => 'still running')]);
  if (code === 'still running') zwei.kill('SIGKILL');
  ok('Second start ends by itself', code === 0, [code, zwei.text.slice(-300)]);
  ok('The first window keeps running', await t.tu(() => P.loaded));

  ok('No message in the console', !t.log.length, t.log);
  ok('Closing ends the program', (await t.zu()) === 0);
  ok('Window remembered', JSON.parse(fs.readFileSync(path.join(DATEN, 'fenster.json'), 'utf8')).width > 300);

  t = await auf();
  await warte(1000);
  ok('The plan is still there after a restart', (await t.tu(() => P.items().map(x => x.t).join())) === 'Test goal for the program');
  ok('The notice stays away', !(await t.tu(() => !!document.querySelector('.gr-neu'))));
  await t.bild('neustart');
  ok('No message after the restart', !t.log.length, t.log);
  await t.zu();
}

const start = Date.now();
pruefe()
  .catch(f => {
    schlecht++;
    console.log('ABORTED', f.stack?.slice(0, 2500));
  })
  .finally(async () => {
    await warte(500);
    try {
      fs.rmSync(DATEN, {recursive: true, force: true, maxRetries: 5, retryDelay: 400});
    } catch (_) {} /* Windows sometimes releases files a little later */
    console.log(`shell.js: ${gut} good, ${schlecht} bad, ${((Date.now() - start) / 1000).toFixed(1)} s`);
    process.exit(schlecht ? 1 : 0);
  });
