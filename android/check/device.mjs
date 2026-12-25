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
/* Android ends only an app that has gone to the background completely. On a slow machine that takes a few seconds, so it is asked several times. */
const schliesse = async () => { taste(3); await pause(2500); for (let i = 0; i < 8 && nummer(); i++) { sh(`am kill ${APP}`); await pause(1500); } return !nummer(); };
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

await teil('Map', async () => {
  await ohneBeispiel(); await lege('Test goal'); await lege('Test step', 'Test goal'); await s.werte(() => { P.go('schlachtfeld'); });
  const k = await bis('Dots on the map', async () => { const k = await s.werte(karteDa); return k.punkte > 150 && k; }).catch(() => s.werte(karteDa));
  ok('the map is drawn', k.punkte > 150, k); await pause(2000); bild('2-map'); });

await teil('Edges and rotation', async () => {
  const rand = () => s.werte(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(d); const c = getComputedStyle(d), r = [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(parseFloat); d.remove(); return { rand: r, fenster: [innerWidth, innerHeight], ueber: document.documentElement.scrollWidth - innerWidth }; });
  const h = await rand(), v = +(z => z?.[1])((await s.werte(() => navigator.userAgent)).match(/Chrome\/(\d+)/));
  ok('nothing sticks out at the sides', h.ueber <= 0, h);
  const schirm = +(sh('wm size').match(/(\d+)x(\d+)/)?.[2]), hoch = await s.werte(() => innerHeight * devicePixelRatio);
  ok('the frame keeps the distance, the page does not notice', schirm - hoch > 60 && h.rand.every(r => r === 0), { ...h, schirm, hoch, webview: v });
  await s.werte(() => { window.dieselbe = 1; }); sh('settings put system accelerometer_rotation 0'); sh('settings put system user_rotation 1'); await pause(3000);
  const q = await rand(); ok('landscape', q.fenster[0] > q.fenster[1] && q.ueber <= 0, q); ok('the same page after rotating', await s.werte(() => window.dieselbe === 1)); bild('3-landscape');
  sh('settings put system user_rotation 0'); await pause(2500); ok('back to portrait', (await rand()).fenster[1] > q.fenster[1]); });

await teil('Keyboard', async () => {
  await nachVorn(); const vor = await s.werte(() => innerHeight), hoehe = () => s.werte(() => innerHeight), tastatur = () => /mInputShown=true/.test(leise('dumpsys input_method'));
  const feld = () => s.werte(() => { const f = [...document.querySelectorAll('dialog[open] input:not([type]),dialog[open] input[type=text],dialog[open] input[type=search],dialog[open] textarea')].find(e => e.offsetWidth && !e.disabled); if (!f) return null; const r = f.getBoundingClientRect(), d = devicePixelRatio; return [(r.left + Math.min(40, r.width / 2)) * d, (r.top + r.height / 2) * d]; });
  /* The place is measured right before the tap: a keyboard that is just opening moves the sheet away from under the finger. */
  const insFeld = async () => { const w = await imFenster(0, 0), o = await feld(); if (o) tippe({ x: w.x + o[0], y: w.y + o[1] }); };
  await s.werte(() => { document.querySelector('#new').click(); }); await pause(1500); const da = !!await feld(); ok('there is a text field', da); if (!da) return;
  /* The sheet puts the cursor into its field, so the keyboard comes by itself. On a slow device this takes a while, and only if it does not come is the field tapped. */
  let wie = 'by itself'; await bis('Keyboard', tastatur, 10000).catch(() => {}); for (let i = 1; i < 3 && !tastatur(); i++) { wie = `after tap ${i}`; await insFeld(); await bis('Keyboard', tastatur, 12000).catch(() => {}); }
  await bis('Smaller page', async () => await hoehe() < vor - 100, 8000).catch(() => {}); await pause(800);
  const nach = await s.werte(() => { const a = document.activeElement; return { hoehe: innerHeight, feld: a?.getBoundingClientRect().bottom, art: a?.localName }; }), gut = nach.hoehe < vor - 100 && nach.feld <= nach.hoehe && nach.art === 'input';
  ok('the page makes room for the keyboard, the field stays visible', gut, { vor, ...nach, wie }); bild('4-keyboard'); if (!gut) hinweis('Keyboard', leise('dumpsys input_method | grep -E "mInputShown|mCurClient=|mServedView|mImeWindowVis|mShowRequested" | tr -s " \\n" " "'));
  await insFeld(); await pause(1200); ok('a tap into the field keeps it', tastatur());
  taste(4); const seit = Date.now(); await bis('Keyboard gone', () => !tastatur(), 12000).catch(() => {}); const zeit = Date.now() - seit; await pause(600); // on slow emulators this takes more than a second
  ok('Back closes the keyboard first', !tastatur(), zeit + ' ms'); ok('the window stays open', await s.werte(() => !!document.querySelector('dialog[open]')));
  if (await s.werte(() => !!document.querySelector('dialog[open]'))) taste(4); await pause(900); ok('then the window', await s.werte(() => !document.querySelector('dialog[open]'))); });

let gespeichert = '';
await teil('Save a backup', async () => {
  await nachVorn(); leise('rm -f /sdcard/Download/chronos-kairos-* /sdcard/Documents/chronos-kairos-*');
  await s.werte(() => { document.querySelector('#mem').click(); }); await pause(700); bild('5-storage'); await s.werte(() => { document.querySelector('#c-save').click(); });
  await bis('Android file picker', () => /documentsui/.test(vorn()), 20000); await pause(1500); bild('6-save-as');
  tippe(await finde('Save button', k => k.an && (k.id === 'android:id/button1' || /^(save|speichern)$/i.test(k.text)))); await bis('back in the app', () => vorn() === APP, 20000); await pause(1500);
  const datei = await bis('File on the device', () => leise("find /sdcard/ -name 'chronos-kairos-backup-*' 2>/dev/null").trim().split('\n')[0]); gespeichert = adb('exec-out', 'cat', datei);
  ok('the file is there and complete', gespeichert === await s.werte(() => Store.pack()), { datei, characters: gespeichert.length }); await s.werte(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); }); });

await teil('Restart', async () => {
  await pause(6500); stopp(); await pause(1000); starte(); await seite(); ok('the plan is still there after the restart', await gibt('Test step'));
  await lege('One second before the end', 'Test goal'); await pause(1000); stopp(); await pause(800);
  starte(); await seite(); ok('also what was added one second before the end', await gibt('One second before the end'));
  await lege('Right before the background', 'Test goal'); taste(3); await pause(1000); stopp(); await pause(800);
  starte(); await seite(); ok('also what was added right before leaving', await gibt('Right before the background')); bild('7-restart'); });

await teil('Android ends the app in the background', async () => {
  await s.werte(() => { P.go('heute'); }); await pause(1200); const p = nummer(); taste(3); await pause(2500); sh(`am kill ${APP}`); await pause(1500);
  ok('the process is gone', nummer() !== p, [p, nummer()]); starte(); await seite(); ok('the same view as before', await s.werte(() => P.S.v) === 'heute', await s.werte(() => P.S.v)); ok('the plan is there', await gibt('Test step')); });

await teil('Back button', async () => {
  await s.werte(() => { P.go('schlachtfeld'); }); await pause(700); await s.werte(() => { P.openEd(P.items().find(x => x.t === 'Test step').id); }); await pause(700);
  taste(4); await pause(1000); ok('closes the open entry', await s.werte(() => !document.querySelector('dialog[open]') && P.S.v === 'schlachtfeld'));
  taste(4); await pause(1000); ok('goes to the previous view', await s.werte(() => P.S.v) === 'heute', await s.werte(() => P.S.v));
  const p = nummer(); for (let i = 0; i < 12 && vorn() === APP; i++) { taste(4); await pause(900); } ok('finally leaves the app, which stays open', vorn() !== APP && nummer() === p, vorn()); starte(); await pause(1500); });

await teil('Links and other sites', async () => {
  await seite(); await ohneTipp("location.href = 'https://example.org/'").catch(() => {}); await pause(2500);
  const da = async () => (await s.werte(() => location.href)).startsWith('https://appassets.androidplatform.net/index.html');
  ok('without a tap the page leads nowhere', vorn() === APP && await da(), vorn()); await nachVorn();
  await s.werte(() => { location.href = 'https://example.org/'; }).catch(() => {}); await pause(2500); ok('other sites never get into our own window', await da()); taste(3); await pause(600); await nachVorn();
  const wege = await s.werte(() => Promise.all(['js/core.js', 'js/../../res/raw/shell.js', '../AndroidManifest.xml', 'does-not-exist.js', 'file:///system/build.prop', 'content://settings/system'].map(u => fetch(u).then(r => r.status, () => 'no')))); ok('only our own files', wege[0] === 200 && wege.slice(1).every(w => w !== 200), wege);
  const tipp = u => s.werte(u => { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); }, u);
  for (const u of ['file:///sdcard/Download/', 'intent://x#Intent;scheme=tel;end', 'content://settings/system']) { await nachVorn(); await tipp(u); await pause(1500); ok(u.split(':')[0] + ': opens nothing', vorn() === APP && await da(), vorn()); }
  await nachVorn();
  await tipp('https://example.org/'); await bis('Browser', () => vorn() !== APP, 12000).catch(() => {}); ok('a link opens another app', vorn() !== APP, vorn()); await pause(1500); bild('8-link'); taste(3); await pause(600); starte(); await pause(1200);
  ok('Kairos is still where it was', (await s.werte(() => location.href)).startsWith('https://appassets.androidplatform.net/')); });

await teil('AI model on the phone', async () => {
  const server = createServer((q, a) => { a.writeHead(200, { 'access-control-allow-origin': '*' }); a.end('here'); }); await new Promise(r => server.listen(0, '127.0.0.1', r)); const o = server.address().port;
  try { adb('reverse', 'tcp:11434', 'tcp:' + o); const hol = u => s.werte(u => fetch(u).then(r => r.text(), e => 'no: ' + e.message), u);
    ok('127.0.0.1 works without encryption', await hol('http://127.0.0.1:11434/') === 'here', await hol('http://127.0.0.1:11434/')); ok('localhost too', await hol('http://localhost:11434/') === 'here', await hol('http://localhost:11434/'));
    ok('other computers do not', (await hol(`http://10.0.2.2:${o}/`)).startsWith('no: ')); } finally { server.close(); leise('true'); } });

await teil('Shortcuts and pairing link', async () => {
  const befehle = leise(`dumpsys shortcut ${APP}`).match(/ShortcutInfo \{id=(\w+)/g) || []; ok('four shortcuts', ['schlachtfeld', 'heute', 'neu', 'ki'].every(k => befehle.some(b => b.endsWith('=' + k))), befehle);
  const vier = async a => { starte(`-a android.intent.action.VIEW --es ansicht ${a}`); await pause(1500); }; await vier('ki'); ok('AI', await s.werte(() => P.S.v) === 'ki'); await vier('heute'); ok('Today', await s.werte(() => P.S.v) === 'heute');
  await vier('neu'); ok('New entry', await s.werte(() => !!document.querySelector('dialog[open]'))); await allesZu(); // the first press of Back only closes the keyboard
  await vier("'does-not-exist'"); ok('Unknown values do nothing', await s.werte(() => P.S.v === 'heute' && !document.querySelector('dialog[open]')));
  const paket = await s.werte(async () => P.mod.geraete.packe({ g: { owner: 'example', repo: 'plan', token: 'x'.repeat(40) } }, 'ABCDEFGHJK', Math.floor(Date.now() / 1000) + 600));
  sh(`am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d kairos://koppeln/${paket}`); await pause(1800); ok('the pairing link asks for the code', vorn() === APP && await s.werte(() => !!document.querySelector('dialog[open] [name=code]'))); bild('9-pairing'); taste(4); await pause(800); });

await teil('Notification', async () => {
  leise(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); taste(3); await pause(800); starte(); await pause(1200); ok('the page knows about the permission', await s.werte(() => Notification.permission) === 'granted', await s.werte(() => Notification.permission));
  await s.werte(() => { new Notification('Your day', { body: 'Two steps\nand one more line', tag: 'probe' }); }); await pause(1500); const d = leise('dumpsys notification --noredact');
  ok('the notification is in the status bar', d.includes(`pkg=${APP}`) && d.includes('Your day')); sh('cmd statusbar expand-notifications'); await pause(1500); bild('10-notification'); sh('cmd statusbar collapse'); await pause(800); });

/* ==================== The phone around the app ==================== Here the app is mostly closed while something happens. */
const schritt = t => s.werte(t => { const x = P.items().find(x => x.t === t); return x ? { ...x } : null; }, t);
const feld = () => s.werte(() => [...document.querySelectorAll('dialog[open] input,dialog[open] textarea')].map(e => e.value).filter(Boolean).join(' | '));
const texte = () => knoten().map(k => k.text).filter(Boolean).slice(0, 25);

await teil('Widget on the home screen', async () => {
  await nachVorn(); await seite(); hinweis('What this phone offers', await s.werte(() => kairosProgramm.kann.join(' ')));
  /* Noon, so that nothing here falls into the night. The clock is put right again at the end. */
  ok('the clock can be set for the check', await stelleUhr(await s.werte(() => new Date().setHours(12, 0, 0, 0)))); stopp(); await pause(800); starte(); await seite();
  await s.werte(() => { P.setFn({ heute: true, timer: true, zeitbloecke: true, schnell: true, erinnerung: true, melder: true, 'erinnerung.titel': true, 'erinnerung.vor': 0, 'erinnerung.wann': 'nie' }); const p = P.items().find(x => x.t === 'Test goal').id; P.save([P.neu({ t: 'Widget probe', p, pd: P.today(), h: 1 }, 1), P.neu({ t: 'Second probe', p, pd: P.today(), h: .5 }, 2), P.neu({ t: 'Third probe', p, pd: P.addD(P.today(), 1), h: 1.5 }, 3)], 'Test'); }); await pause(1500);
  const a = await s.werte(() => Programm.tu('anheften', { welches: 'heute' })); ok('the home screen is asked', a?.an === true, a); if (!a?.an) return;
  await pause(2000); bild('20-widget-question'); tippe(await finde('Question of the home screen', k => k.an && /add to home|automatically/i.test(k.text))); await pause(2500);
  ok('the process is gone', await schliesse()); const da = k => k.text === 'Widget probe'; let k = await finde('Widget', da, 10000).catch(() => null); if (!k) { sh('input swipe 900 1200 150 1200 200'); await pause(1500); k = await finde('Widget on the second page', da, 10000).catch(() => null); }
  bild('21-widget'); const t = texte(); ok('the steps of today are in the widget', !!k && t.includes('Second probe'), t); if (!k) return; ok('below it the next day, only to read', t.includes('Tomorrow') && t.includes('Third probe') && !knoten().some(k => k.sagt.endsWith(': Third probe')), t);
  tippe(await finde('Circle to tick off', k => k.sagt === 'Mark as done: Widget probe')); const an = await finde('Ticked', k => k.sagt === 'Mark as not done: Widget probe', 15000).catch(() => null); ok('a tap ticks it off at once, without the app', !!an); await pause(800); bild('22-widget-ticked');
  starte(); await seite(); await pause(1500); const x = await schritt('Widget probe'), l = await s.werte(() => P.undo.at(-1)?.label); ok('then it is in the plan, under its name', x.st === 'fertig' && x.d === await s.werte(() => P.today()) && /home screen/.test(l), { st: x.st, d: x.d, l });
  await s.werte(() => P.doUndo()); await pause(1500); ok('and can be taken back', (await schritt('Widget probe')).st !== 'fertig'); taste(3); await pause(2000); ok('the widget follows', !!await finde('Open again', k => k.sagt === 'Mark as done: Widget probe', 10000).catch(() => null)); });

await teil('Reminder while the app is closed', async () => {
  await nachVorn(); await seite(); const wann = await s.werte(() => { const d = new Date(Date.now() + 40 * 6e4), z = P.p2(d.getHours()) + ':' + P.p2(d.getMinutes()), x = P.items().find(x => x.t === 'Second probe'); P.save([[x.id, { ...x, pd: P.today(), pt: z }]], 'Test'); return d.setSeconds(0, 0); }); await pause(1500);
  const wecker = () => leise('dumpsys alarm').includes(`${APP}.WECKER`); ok('the process is gone', await schliesse()); ok('an alarm is set', wecker()); ok('nothing before the time', !mitteilung('Second probe'));
  /* An update of the app deletes all alarms. Afterwards they have to be there again without anybody opening it. */
  const ort = sh(`pm path ${APP}`).trim().split('\n')[0].replace('package:', ''); sh(`cp ${ort} /data/local/tmp/kairos.apk && pm install -r /data/local/tmp/kairos.apk`); ok('also after an update of the app', !!await bis('Alarm', wecker, 30000).catch(() => false));
  ok('the clock moves on', await stelleUhr(wann + 60000)); const m = await bis('Reminder', () => mitteilung('Second probe'), 60000).catch(() => null); ok('the reminder comes', !!m); if (!m) return;
  ok('its contents do not belong on the lock screen', /vis=PRIVATE|visibility=PRIVATE/i.test(m), m.split('\n').slice(0, 2)); await schublade(true); bild('23-reminder');
  const k = await finde('Button in the notification', k => /^done$/i.test(k.text), 10000).catch(() => null); ok('Done is right on it', !!k, k ? '' : texte()); if (k) { tippe(k); await pause(2500); ok('then it is gone', !mitteilung('Second probe')); } await schublade(false);
  starte(); await seite(); await pause(1500); ok('and the step is done', (await schritt('Second probe')).st === 'fertig'); });

/** What a button out here sends. The receiver is closed to other apps, only root and Kairos itself get through. */
const drueck = tat => leise(`su 0 am broadcast -a ${APP}.TUN --es tat ${tat} --es schritt '' --es wo mitteilung -n ${APP}/.Signals 2>&1`).split('\n').filter(Boolean).at(-1) || 'no answer';
await teil('Running timer', async () => {
  await nachVorn(); await seite(); await s.werte(() => { P.S.syFrag = 1; P.mod.heute.starte(P.items().find(x => x.t === 'Widget probe').id); }); const m = await bis('Notification of the timer', () => mitteilung('channel=lauf'), 15000).catch(() => ''); ok('runs in the notifications', m.includes('Widget probe') && /showChronometer=Boolean \(true\)/.test(m), m.split('\n')[0]);
  hinweis('Live update', /PROMOTED_ONGOING/.test(m) ? 'promoted' : 'not promoted'); ok('the process is gone', await schliesse()); ok('it stays without the app', !!mitteilung('channel=lauf')); await schublade(true); bild('24-timer');
  await schublade(false);
  /* The running clock keeps uiautomator from ever reading the shade. So the button is read from the notification and what it sends is sent. That a tap on such a button arrives has been shown with the reminder. */
  const knoepfe = [...mitteilung('channel=lauf').matchAll(/^\s*\[\d\] "([^"]*)" -> PendingIntent/gm)].map(m => m[1]); ok('Pause, Stop and Done are right on it', knoepfe.join() === 'Pause,Stop,Done', knoepfe);
  hinweis('Stop', drueck('stopp')); await pause(2500); ok('Stop ends it, still without the app window', !mitteilung('channel=lauf') && vorn() !== APP);
  starte(); await seite(); await pause(1500); ok('and the plan knows', await s.werte(() => !P.mod.heute.lauf())); });

await teil('Text from other apps', async () => {
  await nachVorn(); await seite(); const n = await s.werte(() => P.items().length), teile = (art, extra, t) => sh(`am start -W -a android.intent.action.${art} -t text/plain --es ${extra} '${t}' -n ${APP}/${art === 'SEND' ? '.Teilen' : '.Auswahl'}`);
  teile('SEND', 'android.intent.extra.TEXT', 'Shared <b>text</b> with javascript:alert(1)'); await pause(2000); ok('a shared text lands in the entry, as text', (await feld()).includes('Shared <b>text</b> with javascript:alert(1)'), await feld()); ok('nothing is saved yet', await s.werte(() => P.items().length) === n); bild('25-shared'); await allesZu();
  teile('PROCESS_TEXT', 'android.intent.extra.PROCESS_TEXT', 'Selected words'); await pause(2000); ok('selected text too', (await feld()).includes('Selected words'), await feld()); await allesZu();
  stopp(); await pause(800); teile('SEND', 'android.intent.extra.TEXT', 'Shared into a closed app'); await seite(); await pause(2500); ok('also if the app was closed', (await feld()).includes('Shared into a closed app'), await feld()); await allesZu();
  const vor = await s.werte(() => JSON.stringify(P.items())); starte('--es tat fertig --es schritt x --es wo widget'); await pause(1500); ok('other apps cannot tick anything off', await s.werte(() => JSON.stringify(P.items())) === vor && await s.werte(() => !document.querySelector('dialog[open]')));
  hinweis('Broadcast from outside', leise(`am broadcast -a ${APP}.TUN --es tat fertig --es schritt x -n ${APP}/.Signals 2>&1`).split('\n').filter(Boolean).at(-1) || 'refused'); });

await teil('Tile', async () => {
  const t = `${APP}/${APP}.QuickTile`, klick = async n => { sh('cmd statusbar expand-settings'); await pause(3000); bild(n); leise(`cmd statusbar click-tile ${t}`); }, laeuft = () => s.werte(() => !!P.mod.heute.lauf());
  await nachVorn(); await seite(); leise(`cmd statusbar add-tile ${t}`); if (await laeuft()) { await s.werte(() => { P.mod.heute.stoppe(); }); await pause(800); }
  await s.werte(() => { P.mod.heute.starte(P.items().find(x => x.t === 'Widget probe').id); }); await bis('Notification of the timer', () => mitteilung('channel=lauf'), 15000).catch(() => {}); taste(3); await pause(800);
  /* Android loses a tap on a tile that it has only just added and not connected yet. The tap is repeated only while the timer is still running. */
  for (let i = 0; i < 3 && (!i || mitteilung('channel=lauf')); i++) { await klick('26-tile-stop'); await bis('Timer stopped', () => !mitteilung('channel=lauf'), 8000).catch(() => {}); }
  ok('while the timer runs the tile stops it', !mitteilung('channel=lauf') && vorn() !== APP, vorn()); leise('cmd statusbar collapse'); await nachVorn(); await seite(); await pause(1000); ok('the plan knows', !await laeuft());
  taste(3); await pause(800); await klick('26-tile'); await bis('Kairos', () => vorn() === APP, 15000).catch(() => {}); await pause(1500);
  ok('the tile opens the entry', vorn() === APP && await s.werte(() => !!document.querySelector('dialog[open]')), vorn()); leise('cmd statusbar collapse'); leise(`cmd statusbar remove-tile ${t}`); await nachVorn(); await allesZu(); });

await teil('Shake', async () => {
  await nachVorn(); await seite(); await s.werte(() => { P.go('schlachtfeld'); }); await pause(1500); const kraft = (x, y = 9.8) => { try { adb('emu', 'sensor', 'set', 'acceleration', `${x}:${y}:0`); return true; } catch { return false; } }; if (!kraft(0)) return hinweis('Shake', 'only in the emulator');
  const da = await s.werte(() => { const e = P.mod.motion.hier(); if (!e) return false; window.geschuettelt = []; const alt = e.schuettel; e.schuettel = (k, q) => { geschuettelt.push([Math.round(k * 100) / 100, q?.quelle]); return alt(k, q); }; return true; }); ok('the map listens to a shake', da); if (!da) return;
  await bis('Values of the sensor', () => { kraft((Math.random() * .2).toFixed(3)); return s.werte(() => P.mod.motion.sensor()); }, 10000).catch(() => {}); ok('the WebView hands over the sensor', await s.werte(() => P.mod.motion.sensor()));
  for (let i = 0; i < 12; i++) { kraft(i % 2 ? 32 : -32); await pause(90); } kraft(0); await pause(1200); const g = await s.werte(() => geschuettelt); ok('a shake is recognized', g.length > 0 && g[0][1] === 'sensor', g); bild('27-shaken'); await s.werte(() => { P.mod.motion.zu(); }); });

/** Home, and to the page with the widget. Returns what is written there. */
const zumWidget = async () => { taste(3); await pause(2500); const da = () => texte().some(t => t === 'Today'); if (!da()) { sh('input swipe 900 1200 150 1200 200'); await pause(1500); } return texte(); };
const stelleSchrift = async f => { sh('settings put system font_scale ' + f); await pause(2500); };
await teil('Midnight, time zone, long names, large text', async () => {
  const lang = 'A very long name that no widget and no notification can show in full ' + 'and on and on '.repeat(6) + 'to the end'; await nachVorn(); await seite();
  await s.werte(t => { const p = P.items().find(x => x.t === 'Test goal').id; P.save([P.neu({ t, p, pd: P.addD(P.today(), 1), pt: '18:00', h: 1 }, 1)], 'Test'); }, lang.trim()); await pause(1500);
  /* Another time zone: six in the evening stays six in the evening */
  const wann = () => [...leise('dumpsys alarm').matchAll(/kairos\.WECKER\b[\s\S]{0,300}?origWhen=(\S+ \d\d:\d\d)/g)].map(m => m[1]).sort()[0], zone = leise('getprop persist.sys.timezone').trim(), vorher = await bis('Alarm of the new step', wann, 10000).catch(() => ''); ok('the process is gone', await schliesse());
  try { sh('cmd alarm set-timezone Asia/Tokyo'); await pause(4000); ok('in another time zone the reminder keeps its time of day', !!vorher && wann() === vorher, [vorher, wann(), leise('getprop persist.sys.timezone').trim(), vorher ? '' : leise('dumpsys alarm').split('\n').filter(z => z.includes('kairos')).slice(0, 6)]); } finally { leise('cmd alarm set-timezone ' + zone); await pause(2500); }
  /* Midnight passes while the app is closed */
  const d = new Date(zeitAmGeraet()), morgen = await (async () => { const [h, m, sek] = sh('date +%H:%M:%S').trim().split(':').map(Number); return +d - ((h * 60 + m) * 60 + sek) * 1000 + 864e5; })();
  ok('before midnight it is the step of tomorrow', !(await zumWidget()).includes('Open Kairos once, then today’s steps appear here.') && !knoten().some(k => k.sagt === 'Mark as done: Third probe')); ok('the clock moves on', await stelleUhr(morgen - 15000));
  const k = await finde('The next day', k => k.sagt === 'Mark as done: Third probe', 90000).catch(() => null); /* Android may be up to ten minutes late with it. Then the alarm has to be there, with no longer a window than that. */
  const f = k ? '' : (leise('dumpsys alarm').match(/kairos\.TAG\b[\s\S]{0,300}?window=\+?(\S+)/)?.[1] || ''), kurz = f && !/[dh]/.test(f) && +(f.match(/(\d+)m(?!s)/)?.[1] || 0) <= 10; if (!k) hinweis('Not yet at midnight, the alarm may take', f || 'no alarm');
  ok('after midnight it is the step of today, without the app', !!k || kurz, k ? '' : texte()); bild('32-midnight'); if (!k) await stelleUhr(morgen + 11 * 6e4), await finde('The next day', k => k.sagt === 'Mark as done: Third probe', 60000).catch(() => null);
  ok('a long name takes one line', knoten().filter(k => k.text.startsWith('A very long name')).length === 1); await stelleUhr(morgen + 12 * 36e5);
  /* A second one of the same kind, and text twice as large */
  await nachVorn(); await seite(); const a = await s.werte(() => Programm.tu('anheften', { welches: 'neu' })); if (a?.an) { await pause(2000); tippe(await finde('Question of the home screen', k => k.an && /add to home|automatically/i.test(k.text))); await pause(2500); ok('a second widget stands next to it', (await s.werte(() => Programm.tu('lage'))).widgets === 2); }
  try { await stelleSchrift(2); await nachVorn(); await pause(2000); const u = await s.werte(() => document.documentElement.scrollWidth - innerWidth); hinweis('Text twice as large, sticks out of the page by', String(u)); bild('33-large-page'); const g = await s.werte(() => document.documentElement.classList.contains('gross') && getComputedStyle(document.documentElement).getPropertyValue('--gross')); ok('the page knows how large the letters are', +g > 1.8 && +g < 2.2, g);
    const eng = await s.werte(() => { const m = [...document.querySelectorAll('#male .mal span')].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }).filter(r => r.width).sort((a, b) => a.left - b.left), e = document.querySelector('#epoch'), r = document.createRange(); r.selectNodeContents(e); return { luft: Math.round(10 * Math.min(...m.slice(1).map((x, i) => x.left - m[i].right))) / 10, zuHoch: Math.round(r.getBoundingClientRect().height - e.getBoundingClientRect().height), namen: m.length }; });
    ok('with text twice as large the names of the lenses keep apart and the dates fit their line', eng.namen > 4 && eng.luft >= 1 && eng.zuHoch <= 1, eng);
    await s.werte(() => { P.go('heute'); }); await pause(1500); bild('33-large-today'); await s.werte(() => { P.go('schlachtfeld'); }); await pause(800); await s.werte(() => { Linsen.auf('wasser', document.querySelector('[data-linse="wasser"]')); }); await pause(2000); bild('33-large-lens'); await s.werte(() => { Linsen.zu(true); }); const t = await zumWidget(); bild('33-large-widget'); ok('the widget still shows steps with text twice as large', knoten().some(k => k.sagt.startsWith('Mark as done: ')), t); } finally { await stelleSchrift(1); } });

await teil('App lock', async () => {
  await nachVorn(); await seite(); const stand = () => s.werte(() => Programm.tu('lage')), ohne = await s.werte(() => Programm.tu('sperre', { an: true, nach: 0 })); ok('without a screen lock nobody is locked out', ohne?.an === false && ohne.warum === 'ohne', ohne);
  sh('locksettings set-pin 1379'); try {
    const frage = () => /BiometricPrompt|ConfirmDeviceCredential|ConfirmLock/.test(leise('dumpsys window | grep mCurrentFocus')), gib = async n => { await bis('Question of the phone', frage, 15000).catch(() => hinweis('no question of the phone in front', leise('dumpsys window | grep mCurrentFocus'))); await pause(1500); bild(n); sh('input text 1379'); await pause(400); taste(66); await pause(2500); };
    await s.werte(() => { P.setFn({ sperre: true, 'sperre.nach': '0' }); }); await gib('28-lock-question'); ok('turned on after the code', (await stand()).sperre === true && await s.werte(() => P.on('sperre')), await stand());
    const w = await zumWidget(); bild('28-lock-widget'); ok('widgets show no names any more', w.some(t => /^Titles are hidden/.test(t)) && !w.some(t => /probe|very long/i.test(t)), w);
    stopp(); await pause(800); starte(); await pause(3500); taste(4); await pause(1500); await nachVorn(); await pause(1000); const zu = texte(); bild('29-locked'); ok('a locked app shows nothing of the plan', zu.includes('Kairos is locked') || frage(), zu);
    const k = knoten().find(k => /^unlock$/i.test(k.text)); if (k) tippe(k); await gib('29-locked-question'); await seite(); await pause(800); ok('the code opens it', !texte().includes('Kairos is locked')); bild('30-unlocked');
    await s.werte(() => { P.setFn({ sperre: false }); }); await gib('31-lock-off'); ok('off again', (await stand()).sperre === false, await stand());
  } finally { leise('locksettings clear --old 1379'); leise('locksettings set-disabled true'); leise('wm dismiss-keyguard'); } });

/** Is every text painted that the page has in view? Returns how many there are and which are missing. Drivers have swallowed some before, see css/phone.css, "Own layer". */
let rand = null;
const ungemalt = async (wo = '#view') => { if (!rand) { const w = await bis('Page on the screen', () => knoten().find(k => k.art === 'android.webkit.WebView'), 20000); rand = { x: w.links, y: w.oben, d: await s.werte(() => devicePixelRatio) }; }
  const l = await s.werte(wo => { const o = [], w = [...document.querySelectorAll(wo)].at(-1); if (!w) return o; const g = document.createTreeWalker(w, NodeFilter.SHOW_TEXT), bar = document.querySelector('#tabs').getBoundingClientRect().top || innerHeight; while (g.nextNode()) { const n = g.currentNode, v = n.parentElement; if (!n.textContent.trim() || !v.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; const r = document.createRange(); r.selectNodeContents(n); const q = r.getClientRects()[0]; if (!q || q.width < 8 || q.height < 8 || q.left < 0 || q.right > innerWidth || q.bottom > innerHeight || wo === '#view' && (q.top < 60 || q.bottom > bar - 40)) continue; const e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (e !== v && !v.contains(e) && !e?.contains(v)) continue; o.push([n.textContent.trim().slice(0, 24), q.left, q.top, q.width, q.height]); } return o; }, wo);
  const r = execFileSync('adb', ['exec-out', 'screencap'], { timeout: 60000, maxBuffer: 1 << 28 }), b = r.readUInt32LE(0), h = r.readUInt32LE(4), d = r.subarray(r.length - b * h * 4), weg = [];
  for (const [t, x, y, w, hh] of l) { let hell = 0, dunkel = 999; for (let j = Math.round(rand.y + y * rand.d); j < Math.min(h, rand.y + (y + hh) * rand.d); j++) for (let i = Math.round(rand.x + x * rand.d); i < Math.min(b, rand.x + (x + w) * rand.d); i++) { const k = (j * b + i) * 4, m = d[k] + d[k + 1] + d[k + 2]; if (m > hell) hell = m; if (m < dunkel) dunkel = m; } if (hell - dunkel < 90) weg.push(t); } return { zahl: l.length, weg }; };
await teil('Main views with an invented plan', async () => {
  await nachVorn(); await seite(); /* Android describes a window only while it is quiet, so the place of the page is measured on a view without a moving picture. */ await s.werte(() => { P.go('funktionen'); }); await pause(1500); await ungemalt(); const { items, x } = createRequire(import.meta.url)('../../tests/data.js').plan({ heute: await s.werte(() => P.today()), n: 140 }); await s.werte((i, x) => { P.save([...Object.entries(i), ...Object.entries(x)], 'Test plan', { raw: true }); }, items, x); await pause(2500);
  for (const v of ['schlachtfeld', 'missionen', 'heute', 'woche', 'auslastung', 'monate', 'ki', 'funktionen']) { if (!await s.werte(v => !!P.VIEW[v], v)) { hinweis(v, 'does not exist'); continue; } await s.werte(v => { P.go(v); }, v); await pause(v === 'missionen' || v === 'schlachtfeld' ? 6000 : 1800); bild('40-' + v); if (v === 'missionen' || v === 'schlachtfeld') hinweis(v, JSON.stringify(await s.werte(() => ({ last: Math.round(Look.last), lighter: P.mod.board.leicht })))); const u = await s.werte(() => document.documentElement.scrollWidth - innerWidth); ok(v + ': nothing sticks out', u <= 0, u); const m = await ungemalt(); ok(v + ': every text is painted', !m.weg.length, m); }
  await s.werte(() => { P.go('schlachtfeld'); }); await pause(800); await s.werte(() => { Linsen.auf('bruch', document.querySelector('[data-linse="bruch"]')); }); await pause(2500); bild('41-lens'); taste(4); await pause(1000); ok('Back closes the lens', await s.werte(() => !Linsen.offen));
  for (let i = 0; i < 3; i++) { const ms = await s.werte(async () => { const t = performance.now(); document.querySelector('#lk').click(); for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); return Math.round(performance.now() - t); }), look = await s.werte(() => JSON.parse(localStorage.getItem('kairos2-look')).look); hinweis('Look ' + look, `three frames after ${ms} ms`); await pause(4000); bild('42-look-' + look); if (look === 'ultra') { await s.werte(() => { P.go('missionen'); }); await pause(9000); bild('42-board-ultra'); hinweis('Buildings', JSON.stringify(await s.werte(() => { const u = Ultra.stand(); return { n: u.name, ms: +u.dauer.toFixed(1), slabs: u.N, step: u.stufe }; }))); await s.werte(() => { P.go('schlachtfeld'); }); await pause(1500); } } await s.werte(() => { document.querySelector('#lk').click(); }); await pause(800); });

await teil('Cold start', async () => {
  const zeiten = []; for (let i = 0; i < 4; i++) { taste(3); await pause(1200); stopp(); await pause(1500); leise('logcat -c -b system,main'); const a = starte().match(/TotalTime: (\d+)/)?.[1], f = await bis('Fully drawn', () => leise('logcat -d -s ActivityTaskManager:I').match(/Fully drawn [^:]*kairos[^:]*: \+(?:(\d+)s)?(\d+)ms/), 20000).catch(() => null); zeiten.push([+a, f ? (+f[1] || 0) * 1000 + +f[2] : null]); }
  ok('the app says when its view stands', zeiten.every(z => z[1] > 0), zeiten); hinweis('First picture and finished view in ms, four cold starts on this machine', zeiten.map(z => z.join(' / ')).join(', '));
  taste(3); await pause(1200); stopp(); await pause(1500); sh(`am start -n ${APP}/.MainActivity`); const hell = []; for (let i = 0; i < 8; i++) hell.push(weiss()); ok('no white flash', Math.max(...hell) < .5, hell); await seite(); });

leise(`cmd alarm set-time ${Date.now()}`); leise('settings put global auto_time 1');

await teil('Load a backup into an empty app', async () => {
  if (!gespeichert) throw Error('there is no backup'); sh(`pm clear ${APP}`); await pause(1000); starte(); await seite(); ok('the app is empty', !await gibt('Test step')); await ohneBeispiel();
  await s.werte(() => { document.querySelector('#mem').click(); }); await pause(700); await s.werte(() => { document.querySelector('#c-load').click(); }); await bis('Android file picker', () => /documentsui/.test(vorn()), 20000); await pause(1500); bild('11-load');
  const passt = k => k.text.startsWith('chronos-kairos-backup'); let k = await finde('File in the picker', passt, 8000).catch(() => null);
  if (!k) { tippe(await finde('Menu of the file picker', k => /roots|menü|menu/i.test(k.sagt))); await pause(1000); tippe(await finde('Downloads', k => /^downloads?$/i.test(k.text))); await pause(1200); k = await finde('File in Downloads', passt); }
  tippe(k); await bis('back in the app', () => vorn() === APP, 20000); await bis('Backup loaded', () => gibt('Test step'), 15000).catch(() => {});
  ok('the plan is back', await gibt('Test step') && await s.werte(() => Store.pack()) === gespeichert); bild('12-loaded'); });

/* Everywhere else animations are switched off in the emulator. Here the moving pictures run on its slow graphics, which is the hardest case for them. */
await teil('With motion on a slow device', async () => {
  const { items, x } = createRequire(import.meta.url)('../../tests/data.js').plan({ heute: await s.werte(() => P.today()), n: 140 }); await s.werte((i, x) => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); P.save([...Object.entries(i), ...Object.entries(x)], 'Test plan', { raw: true }); if (document.documentElement.dataset.mv !== 'an') document.querySelector('#mv').click(); }, items, x);
  const antwort = []; for (const [look, v] of [['nacht', 'missionen'], ['nacht', 'schlachtfeld'], ['ultra', 'missionen'], ['ultra', 'schlachtfeld']]) {
    await s.werte((l, v) => { for (let i = 0; i < 4 && JSON.parse(localStorage.getItem('kairos2-look') || '{"look":"nacht"}').look !== l; i++) document.querySelector('#lk').click(); P.go(v); }, look, v); await pause(12000);
    const von = Date.now(), st = await s.werte(() => { const u = Ultra.stand(); return { last: Math.round(Look.last), lighter: P.mod.board.leicht, building: Look.ultra ? [u.name, +u.dauer.toFixed(1), u.stufe] : '' }; }), ms = Date.now() - von; antwort.push(ms); hinweis(`${look}, ${v}`, JSON.stringify({ answer: ms, ...st })); bild(`50-motion-${look}-${v}`); }
  ok('the app answers while everything moves', Math.max(...antwort) < 5000 && vorn() === APP, antwort); await s.werte(() => { document.querySelector('#mv').click(); P.go('heute'); }); await pause(1000); });

await teil('At the end', async () => {
  const fremd = s.konsole.filter(z => !/example\.org|api\.github\.com|10\.0\.2\.2|does-not-exist|res\/raw\/shell\.js|AndroidManifest\.xml|file:\/\/\/system|content:\/\/settings/.test(z)); ok('no errors in the console since the last start', !fremd.length, fremd.slice(0, 5));
  const absturz = leise('logcat -b crash -d'); ok('no crash', !absturz.includes(APP), absturz.split('\n').filter(z => /FATAL|Exception|at io\.github/.test(z)).slice(0, 8)); });
s?.zu(); process.exit(ende());
