/* Operates the app on a device or emulator through adb and checks what can only be seen there. Needs Node 22 or later and adb in the path.
     node device.mjs <folder for pictures>
   The page itself is asked through the developer protocol of the WebView. For a finished app that exists only on test devices (google_apis, userdebug).
   Careful: along the way the check deletes the app's data. */
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { verbinde, bis, pause, liste, karteDa } from '../../.github/scripts/cdp.mjs';

const APP = 'io.github.shrarus.kairos', ordner = process.argv[2] || 'bilder', { ok, teil: abschnitt, ende } = liste();
mkdirSync(ordner, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', timeout: 60000, maxBuffer: 1 << 27, stdio: ['ignore', 'pipe', 'pipe'] });
const sh = b => adb('shell', b), leise = b => { try { return sh(b); } catch { return ''; } };
const hinweis = (n, w) => console.log(`Note  ${n}  [${typeof w === 'string' ? w.trim() : JSON.stringify(w)}]`);
/* On some new images screencap crashes in the graphics code of the emulator and writes its error message instead of a picture. Then the emulator itself takes it. */
const bild = n => { const f = resolve(ordner, `android-${n}.png`); try { const b = execFileSync('adb', ['exec-out', 'screencap', '-p'], { timeout: 60000, maxBuffer: 1 << 27 }); if (b[0] === 0x89) writeFileSync(f, b); else adb('emu', 'screenrecord', 'screenshot', f); } catch (e) { console.log('No picture ' + n + ': ' + e.message); } };
const vorn = () => leise('dumpsys activity activities').match(/(?:topResumedActivity|ResumedActivity)[=:].*? ([\w.]+)\/[\w.$]+/)?.[1] || '';
const nummer = () => leise(`pidof ${APP}`).trim().split(/\s+/)[0] || '';

/* If the device disappears along the way, that says nothing about the app. Exit code 3, so that emulator.sh starts over. */
const geraetDa = () => { try { return adb('get-state').trim() === 'device'; } catch { return false; } };
/* The same if Android restarts its services: whatever was open is gone then. The reason stands in the log, so that nobody blames the wrong one. */
const dienste = () => leise('pidof system_server').trim(), anfangs = dienste();
const teil = async (name, tu) => { if (!geraetDa()) { console.log('\nThe device is gone'); process.exit(3); } const jetzt = dienste(); if (jetzt && jetzt !== anfangs) { console.log(`\nAndroid has restarted its services (${anfangs}, now ${jetzt})\n` + leise('logcat -b crash -d | tail -60')); process.exit(3); } const von = Date.now(); await abschnitt(name, tu); console.log(`      ${Math.round((Date.now() - von) / 1000)} s`); };

/* ---- Android's own interface, such as the file picker ---- */
const knoten = () => [...adb('exec-out', 'uiautomator', 'dump', '/dev/tty').matchAll(/<node [^>]*>/g)].map(([z]) => {
  const w = n => z.match(new RegExp(` ${n}="([^"]*)"`))?.[1] || '', [a, b, c, d] = (w('bounds').match(/-?\d+/g) || []).map(Number);
  return { text: w('text'), id: w('resource-id'), sagt: w('content-desc'), art: w('class'), an: w('enabled') === 'true', links: a, oben: b, x: (a + c) / 2, y: (b + d) / 2 }; });
const finde = async (was, passt, frist = 20000) => bis(was, () => knoten().find(passt), frist);
const tippe = k => sh(`input tap ${Math.round(k.x)} ${Math.round(k.y)}`);
/** A place in the page on the screen: the page begins below the status bar */
const imFenster = async (x, y) => { const w = await bis('Page on the screen', () => knoten().find(k => k.art === 'android.webkit.WebView'), 20000), d = await s.werte(() => devicePixelRatio); return { x: w.links + x * d, y: w.oben + y * d }; };
const taste = n => sh(`input keyevent ${n}`);

/* ---- App and page ---- */
/* Until the user is unlocked, Android knows no activity of ordinary apps and answers “does not exist”. On a phone nobody can tap anything then, here the check may be too early. */
const nutzer = () => leise('am get-started-user-state 0').trim() || 'no answer', schlaf = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const starte = (mehr = '', nochmal = true) => { const b = `am start -W -n ${APP}/.MainActivity ${mehr || '-a android.intent.action.MAIN -c android.intent.category.LAUNCHER'}`; try { return sh(b); } catch (e) {
  const wie = nutzer(); console.log(`am start did not work, the user is ${wie}:\n${`${e.stdout || ''}${e.stderr || ''}`.trim() || e.message}`); if (!nochmal || wie === 'RUNNING_UNLOCKED') throw Error('am start did not work, see above');
  for (let i = 0; i < 40 && nutzer() !== 'RUNNING_UNLOCKED'; i++) schlaf(3000); console.log(`Once more, the user is ${nutzer()}`); return starte(mehr, false); } };
const stopp = () => sh(`am force-stop ${APP}`);
let s, laeuft = false;
async function seite() {
  s?.zu(); const p = await bis('Process of the app', nummer, 30000);
  await bis('Socket of the WebView', () => sh('cat /proc/net/unix').includes(`webview_devtools_remote_${p}`), 40000);
  adb('forward', 'tcp:9444', `localabstract:webview_devtools_remote_${p}`);
  s = await verbinde(9444, /^https:\/\/appassets\.androidplatform\.net\//, 60000);
  await bis('Page loaded', () => s.werte(() => document.readyState === 'complete' && P.loaded), 60000);
  return s; }
const ohneBeispiel = async () => { await s.werte(() => { P.mod.start?.ende?.(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); }); await pause(400); };
/* werte() runs everything as if someone had just tapped. Not here: in Chromium a tap keeps its effect for five seconds, and they have to be over. */
const ohneTipp = async ausdruck => { await pause(6000); return s.sende('Runtime.evaluate', { expression: ausdruck, userGesture: false }); };
const nachVorn = async () => { if (vorn() !== APP) { starte(); await pause(1200); } };
const allesZu = async () => { for (let i = 0; i < 4 && await s.werte(() => !!document.querySelector('dialog[open]')); i++) { taste(4); await pause(900); } };
const gibt = t => s.werte(t => P.items().some(x => x.t === t), t);
const lege = (t, p = '') => s.werte((t, p) => { const z = p ? null : P.neu({ t, b: 'projekt', e: P.addD(P.today(), 90) }); P.save([z || P.neu({ t, p: P.items().find(x => x.t === p).id, e: P.addD(P.today(), 5), h: 12 }, 1)], 'Test'); }, t, p);

/* ---- What the app shows outside its window ---- */
/** The notifications that are there right now, each as the text that dumpsys prints about it */
const mitteilungen = () => { const l = []; let z = null; for (const r of leise('dumpsys notification --noredact').split('\n')) { if (/^\s*NotificationRecord\(/.test(r)) l.push(z = [r]); else if (/^\s{0,3}\S/.test(r)) z = null; else z?.push(r); } return l.map(z => z.join('\n')).filter(z => z.includes(`pkg=${APP}`)); };
const mitteilung = t => mitteilungen().find(z => z.includes(t));
const schublade = async an => { sh('cmd statusbar ' + (an ? 'expand-notifications' : 'collapse')); await pause(an ? 2000 : 1000); };
/** To the home screen, then the process ends as if Android needed the memory. Alarms, notifications and widgets stay, unlike with force-stop. */
const schliesse = async () => { taste(3); await pause(2500); sh(`am kill ${APP}`); await pause(1500); return !nummer(); };
const zeitAmGeraet = () => +sh('date +%s') * 1000;
const stelleUhr = async ms => { leise('settings put global auto_time 0'); leise(`cmd alarm set-time ${Math.round(ms)}`); await pause(1500); if (Math.abs(zeitAmGeraet() - ms) > 60000) { leise(`su 0 toybox date @${Math.round(ms / 1000)}`); await pause(1500); } return Math.abs(zeitAmGeraet() - ms) < 60000; };
/** Share of the screen that is nearly white. Raw picture: 16 bytes in front, then four bytes for each pixel. */
const weiss = () => { const b = execFileSync('adb', ['exec-out', 'screencap'], { timeout: 60000, maxBuffer: 1 << 27 }), n = Math.floor((b.length - 16) / 4); if (n < 1e5) return -1; let hell = 0, z = 0; for (let i = 0; i < n; i += 997) { const k = 16 + i * 4; z++; if (b[k] > 235 && b[k + 1] > 235 && b[k + 2] > 235) hell++; } return Math.round(hell / z * 100) / 100; };

await teil('Start', async () => {
  hinweis('Android', ['release', 'sdk'].map(n => leise('getprop ro.build.version.' + n).trim()).join(' / API ') + ', ' + leise('getprop ro.build.type'));
  hinweis('WebView', leise('dumpsys webviewupdate | grep -m1 "Current WebView package"'));
  hinweis('User', nutzer());
  hinweis('App', leise(`dumpsys package ${APP} | grep -E "versionName|versionCode|targetSdk" | head -2 | tr -s " \\n" " "`));
  const rechte = leise(`dumpsys package ${APP}`).match(/requested permissions:\n([\s\S]*?)\n\s*(?:install|runtime|User|declared)/)?.[1].trim().split(/\s+/) || [];
  const soll = ['INTERNET', 'POST_NOTIFICATIONS', 'POST_PROMOTED_NOTIFICATIONS', 'RECEIVE_BOOT_COMPLETED', 'USE_BIOMETRIC', 'VIBRATE'];
  ok('only the six intended permissions', rechte.map(r => r.replace(/:$/, '').replace('android.permission.', '')).sort().join() === soll.join(), rechte);
  console.log(starte().trim()); await seite();
  const z = await s.werte(() => ({ programm: Programm.art + ' ' + Programm.fassung, chrome: navigator.userAgent.match(/Chrome\/[\d.]+/)?.[0], fenster: [innerWidth, innerHeight, devicePixelRatio], sicher: isSecureContext, bruecke: typeof kairosHuelle }));
  ok('the page runs in the app', z.programm.startsWith('android ' + (process.env.FASSUNG || '')) && z.sicher, z); laeuft = true;
  /* What the WebView itself answers (a style sheet of its own, js/shell.js does not correct that one), what the page makes of it, and which devices Android names */
  const finger = await s.werte(() => { const b = new CSSStyleSheet(), w = document.documentElement; b.replaceSync('@media(pointer:coarse){html{--p1:coarse}}@media(pointer:fine){html{--p1:fine}}@media(any-pointer:coarse){html{--p2:coarse}}@media(hover:hover){html{--p3:hover}}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, b]; const c = getComputedStyle(w), r = ['--p1', '--p2', '--p3'].map(n => c.getPropertyValue(n) || '-').join(' '); document.adoptedStyleSheets = document.adoptedStyleSheets.filter(x => x !== b); return { webview: r, finger: navigator.maxTouchPoints, grob: P.grob, schuetteln: !!P.on('schuetteln') }; });
  ok('the page knows that a finger points here', finger.grob && finger.schuetteln, finger); hinweis('Input devices', leise('dumpsys input | grep -E "^ +(Device -?[0-9]+: |Sources:)" | tr -s " \\n" " "').slice(0, 900));
  const von = Date.now(); await bis('Start window', () => s.werte(() => !!document.querySelector('#anfang[open] .anf-w')), 30000).catch(() => {});
  ok('the first start asks what to begin with', await s.werte(() => !!document.querySelector('#anfang[open] .anf-w')), `${Date.now() - von} ms after loading`); await pause(3000); bild('1-start');
});

/* Without the page nothing else makes sense. Then show what can be seen and read, instead of waiting for the timeout everywhere. */
if (!laeuft) {
  if (!geraetDa()) process.exit(3); bild('0-nothing'); hinweis('in front', vorn()); hinweis('Process', nummer() || 'none'); hinweis('Sockets', leise('cat /proc/net/unix | grep -o "@.*devtools.*"') || 'none');
  try { hinweis('on the screen', knoten().map(k => k.text).filter(Boolean).slice(0, 12)); } catch (e) { hinweis('on the screen', e.message.slice(0, 200)); }
  console.log(leise(`logcat -d | grep -iE "kairos|webview|chromium|AndroidRuntime" | tail -40`)); process.exit(ende());
}


/* Experiment: is everything painted that should be visible? */
const roh = () => { const b = execFileSync('adb', ['exec-out', 'screencap'], { timeout: 60000, maxBuffer: 1 << 28 }), w = b.readUInt32LE(0), h = b.readUInt32LE(4); return { w, h, d: b.subarray(b.length - w * h * 4) }; };
let rand = null;
const fehlt = async () => { if (!rand) { const w = await bis('Page on the screen', () => knoten().find(k => k.art === 'android.webkit.WebView'), 20000); rand = { x: w.links, y: w.oben ?? w.ob, d: await s.werte(() => devicePixelRatio) }; hinweis('Page on the screen', rand); }
  const l = await s.werte(() => { const o = [], g = document.createTreeWalker(document.querySelector('#view'), NodeFilter.SHOW_TEXT); while (g.nextNode()) { const n = g.currentNode; if (!n.textContent.trim() || !n.parentElement.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; const r = document.createRange(); r.selectNodeContents(n); const q = r.getClientRects()[0]; if (!q || q.width < 8 || q.height < 8 || q.top < 60 || q.bottom > innerHeight - 90 || q.left < 0 || q.right > innerWidth) continue; const e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (e !== n.parentElement && !n.parentElement.contains(e) && !e?.contains(n.parentElement)) continue; o.push([n.textContent.trim().slice(0, 24), q.left, q.top, q.width, q.height]); } return o; });
  const b = roh(), weg = []; for (const [t, x, y, w, h] of l) { let m = 0; for (let j = Math.round(rand.y + y * rand.d); j < rand.y + (y + h) * rand.d; j++) for (let i = Math.round(rand.x + x * rand.d); i < rand.x + (x + w) * rand.d; i++) { const k = (j * b.w + i) * 4; m = Math.max(m, b.d[k] + b.d[k + 1] + b.d[k + 2]); } if (m < 200) weg.push(t); } return [l.length, weg]; };
await teil('Leftovers', async () => {
  await nachVorn(); await seite(); await ohneBeispiel(); const { items, x } = createRequire(import.meta.url)('../../tests/data.js').plan({ heute: await s.werte(() => P.today()), n: 140 }); await s.werte((i, x) => { P.save([...Object.entries(i), ...Object.entries(x)], 'Test plan', { raw: true }); }, items, x); await pause(7000);
  hinweis('GPU', await s.werte(() => { const g = document.createElement('canvas').getContext('webgl'), e = g?.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'none'; })); hinweis('Browser', await s.werte(() => navigator.userAgent));
  const stil = t => s.werte(t => { const b = new CSSStyleSheet(); b.replaceSync(t); document.adoptedStyleSheets = t ? [b] : []; }, t);
  const reihe = async (name, css, nach) => { await stil(css); await s.werte(() => { P.go('schlachtfeld'); }); await pause(700); for (const v of ['heute', 'auslastung', 'monate', 'ziele', 'wirkung']) { if (!await s.werte(v => !!P.VIEW[v], v)) continue; await s.werte(v => { P.go(v); }, v); await pause(1500); if (nach) { await nach(); await pause(900); } const [n, weg] = await fehlt(); console.log(`      ${name} / ${v}: ${n} texts, ${weg.length} missing ${JSON.stringify(weg.slice(0, 6))}`); if (v === 'monate') bild('x-' + name.replaceAll(' ', '-')); } };
  await reihe('base', '');
  await reihe('no masks', '#view *,#view *::before,#view *::after{-webkit-mask:none!important;mask:none!important}');
  await reihe('main without clip', 'main.w{overflow:visible!important}'); await reihe('own layer', '#view{will-change:transform}'); await reihe('contain paint', '#view{contain:paint}'); await reihe('main own layer', 'main.w{will-change:transform}');
  await reihe('bars not fixed', '#oben,#oben *,#hn-bar,#leiste{position:static!important}'); await reihe('no canvas', 'canvas{display:none!important}'); await reihe('no backgrounds', '#view *,#view *::before,#view *::after{background-image:none!important}');
  await reihe('no effects', '*,*::before,*::after{filter:none!important;backdrop-filter:none!important;mix-blend-mode:normal!important;will-change:auto!important;clip-path:none!important}');
  await reihe('no body ground', 'html,body{background:#000!important}html::before,body::before,html::after,body::after{display:none!important}');
  await reihe('scrolled and back', '', async () => { await s.werte(async () => { scrollTo(0, 300); await new Promise(r => setTimeout(r, 300)); scrollTo(0, 0); }); });
  await reihe('small shift', '', async () => { await s.werte(async () => { const e = document.querySelector('#view'); e.style.opacity = '.999'; for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); e.style.opacity = ''; }); });
  await reihe('base once more', ''); try { const b = await s.sende('Page.captureScreenshot', { format: 'png' }); writeFileSync(resolve(ordner, 'android-x-cdp.png'), Buffer.from(b.data || b.result?.data, 'base64')); } catch (e) { hinweis('no picture from the page', String(e)); }
  await stil(''); ok('done', true); });
await teil('At the end', async () => {
  const fremd = s.konsole.filter(z => !/example\.org|api\.github\.com|10\.0\.2\.2|does-not-exist|res\/raw\/shell\.js|AndroidManifest\.xml|file:\/\/\/system|content:\/\/settings/.test(z)); ok('no errors in the console since the last start', !fremd.length, fremd.slice(0, 5));
  const absturz = leise('logcat -b crash -d'); ok('no crash', !absturz.includes(APP), absturz.split('\n').filter(z => /FATAL|Exception|at io\.github/.test(z)).slice(0, 8)); });
s?.zu(); process.exit(ende());
