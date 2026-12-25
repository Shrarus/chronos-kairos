/* Operates the app on a device or emulator through adb and checks what can only be seen there. Needs Node 22 or later and adb in the path.
     node device.mjs <folder for pictures>
   The page itself is asked through the developer protocol of the WebView. For a finished app that exists only on test devices (google_apis, userdebug).
   Careful: along the way the check deletes the app's data. */
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { writeFileSync, mkdirSync } from 'node:fs';
import { verbinde, bis, pause, liste, karteDa } from '../../.github/scripts/cdp.mjs';

const APP = 'io.github.shrarus.kairos', ordner = process.argv[2] || 'bilder', { ok, teil: abschnitt, ende } = liste();
mkdirSync(ordner, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', timeout: 60000, maxBuffer: 1 << 27, stdio: ['ignore', 'pipe', 'pipe'] });
const sh = b => adb('shell', b), leise = b => { try { return sh(b); } catch { return ''; } };
const hinweis = (n, w) => console.log(`Note  ${n}  [${typeof w === 'string' ? w.trim() : JSON.stringify(w)}]`);
const bild = n => { try { writeFileSync(`${ordner}/android-${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { timeout: 60000, maxBuffer: 1 << 27 })); } catch (e) { console.log('No picture ' + n + ': ' + e.message); } };
const vorn = () => leise('dumpsys activity activities').match(/(?:topResumedActivity|ResumedActivity)[=:].*? ([\w.]+)\/[\w.$]+/)?.[1] || '';
const nummer = () => leise(`pidof ${APP}`).trim().split(/\s+/)[0] || '';

/* If the device disappears along the way, that says nothing about the app. Exit code 3, so that emulator.sh starts over. */
const geraetDa = () => { try { return adb('get-state').trim() === 'device'; } catch { return false; } };
const teil = async (name, tu) => { if (!geraetDa()) { console.log('\nThe device is gone'); process.exit(3); } const von = Date.now(); await abschnitt(name, tu); console.log(`      ${Math.round((Date.now() - von) / 1000)} s`); };

/* ---- Android's own interface, such as the file picker ---- */
const knoten = () => [...adb('exec-out', 'uiautomator', 'dump', '/dev/tty').matchAll(/<node [^>]*>/g)].map(([z]) => {
  const w = n => z.match(new RegExp(` ${n}="([^"]*)"`))?.[1] || '', [a, b, c, d] = (w('bounds').match(/-?\d+/g) || []).map(Number);
  return { text: w('text'), id: w('resource-id'), sagt: w('content-desc'), an: w('enabled') === 'true', x: (a + c) / 2, y: (b + d) / 2 }; });
const finde = async (was, passt, frist = 20000) => bis(was, () => knoten().find(passt), frist);
const tippe = k => sh(`input tap ${Math.round(k.x)} ${Math.round(k.y)}`);
const taste = n => sh(`input keyevent ${n}`);

/* ---- App and page ---- */
const starte = (mehr = '') => sh(`am start -W -n ${APP}/.MainActivity ${mehr || '-a android.intent.action.MAIN -c android.intent.category.LAUNCHER'}`);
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

await teil('Start', async () => {
  hinweis('Android', ['release', 'sdk'].map(n => leise('getprop ro.build.version.' + n).trim()).join(' / API ') + ', ' + leise('getprop ro.build.type'));
  hinweis('WebView', leise('dumpsys webviewupdate | grep -m1 "Current WebView package"'));
  hinweis('App', leise(`dumpsys package ${APP} | grep -E "versionName|versionCode|targetSdk" | head -2 | tr -s " \\n" " "`));
  const rechte = leise(`dumpsys package ${APP}`).match(/requested permissions:\n([\s\S]*?)\n\s*(?:install|runtime|User|declared)/)?.[1].trim().split(/\s+/) || [];
const soll = ['INTERNET', 'POST_NOTIFICATIONS', 'POST_PROMOTED_NOTIFICATIONS', 'RECEIVE_BOOT_COMPLETED', 'USE_BIOMETRIC', 'VIBRATE'];
  ok('only the six intended permissions', rechte.map(r => r.replace(/:$/, '').replace('android.permission.', '')).sort().join() === soll.join(), rechte);
  console.log(starte().trim()); await seite();
  const z = await s.werte(() => ({ programm: Programm.art + ' ' + Programm.fassung, chrome: navigator.userAgent.match(/Chrome\/[\d.]+/)?.[0], fenster: [innerWidth, innerHeight, devicePixelRatio], sicher: isSecureContext, bruecke: typeof kairosHuelle }));
  ok('the page runs in the app', z.programm.startsWith('android ' + (process.env.FASSUNG || '')) && z.sicher, z); laeuft = true;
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
  await s.werte(() => { document.querySelector('#new').click(); }); await pause(900); const vor = await s.werte(() => innerHeight);
  const ort = await s.werte(() => { const f = [...document.querySelectorAll('dialog[open] input:not([type]),dialog[open] input[type=text],dialog[open] input[type=search],dialog[open] textarea')].find(e => e.offsetWidth && !e.disabled); if (!f) return null; const r = f.getBoundingClientRect(); return [(r.left + Math.min(40, r.width / 2)) * devicePixelRatio, (r.top + r.height / 2) * devicePixelRatio]; });
  ok('there is a text field', !!ort); if (!ort) return; tippe({ x: ort[0], y: ort[1] });
  const tastatur = () => /mInputShown=true/.test(leise('dumpsys input_method')); await bis('Keyboard', tastatur, 15000).catch(() => {}); await pause(1200);
  const nach = await s.werte(() => ({ hoehe: innerHeight, feld: document.activeElement?.getBoundingClientRect().bottom })); ok('the page makes room for the keyboard, the field stays visible', nach.hoehe < vor - 100 && nach.feld <= nach.hoehe, { vor, ...nach }); bild('4-keyboard');
  taste(4); const seit = Date.now(); await bis('Keyboard gone', () => !tastatur(), 12000).catch(() => {}); const zeit = Date.now() - seit; await pause(600); // on slow emulators this takes more than a second
  ok('Back closes the keyboard first', !tastatur(), zeit + ' ms'); ok('the window stays open', await s.werte(() => !!document.querySelector('dialog[open]')));
  taste(4); await pause(900); ok('then the window', await s.werte(() => !document.querySelector('dialog[open]'))); });

let gespeichert = '';
await teil('Save a backup', async () => {
  leise('rm -f /sdcard/Download/chronos-kairos-* /sdcard/Documents/chronos-kairos-*');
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

await teil('Load a backup into an empty app', async () => {
  if (!gespeichert) throw Error('there is no backup'); sh(`pm clear ${APP}`); await pause(1000); starte(); await seite(); ok('the app is empty', !await gibt('Test step')); await ohneBeispiel();
  await s.werte(() => { document.querySelector('#mem').click(); }); await pause(700); await s.werte(() => { document.querySelector('#c-load').click(); }); await bis('Android file picker', () => /documentsui/.test(vorn()), 20000); await pause(1500); bild('11-load');
  const passt = k => k.text.startsWith('chronos-kairos-backup'); let k = await finde('File in the picker', passt, 8000).catch(() => null);
  if (!k) { tippe(await finde('Menu of the file picker', k => /roots|menü|menu/i.test(k.sagt))); await pause(1000); tippe(await finde('Downloads', k => /^downloads?$/i.test(k.text))); await pause(1200); k = await finde('File in Downloads', passt); }
  tippe(k); await bis('back in the app', () => vorn() === APP, 20000); await bis('Backup loaded', () => gibt('Test step'), 15000).catch(() => {});
  ok('the plan is back', await gibt('Test step') && await s.werte(() => Store.pack()) === gespeichert); bild('12-loaded'); });

await teil('At the end', async () => {
  const fremd = s.konsole.filter(z => !/example\.org|api\.github\.com|10\.0\.2\.2|does-not-exist/.test(z)); ok('no errors in the console since the last start', !fremd.length, fremd.slice(0, 5));
  const absturz = leise('logcat -b crash -d'); ok('no crash', !absturz.includes(APP), absturz.split('\n').filter(z => /FATAL|Exception|at io\.github/.test(z)).slice(0, 8)); });
s?.zu(); process.exit(ende());
