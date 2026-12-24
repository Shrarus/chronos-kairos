/* Bedient die App auf einem Gerät oder Emulator über adb und prüft, was nur dort zu sehen ist. Braucht Node ab 22 und adb im Pfad.
     node geraet.mjs <ordner für bilder>
   Die Seite selbst wird über das Entwicklerprotokoll der WebView gefragt. Das gibt es bei einer fertigen App nur auf Testgeräten (google_apis, userdebug).
   Vorsicht: Die Prüfung löscht unterwegs die Daten der App. */
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { writeFileSync, mkdirSync } from 'node:fs';
import { verbinde, bis, pause, liste, karteDa } from '../../.github/ablauf/cdp.mjs';

const APP = 'io.github.shrarus.kairos', ordner = process.argv[2] || 'bilder', { ok, teil: abschnitt, ende } = liste();
mkdirSync(ordner, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', timeout: 60000, maxBuffer: 1 << 27, stdio: ['ignore', 'pipe', 'pipe'] });
const sh = b => adb('shell', b), leise = b => { try { return sh(b); } catch { return ''; } };
const hinweis = (n, w) => console.log(`Hinweis ${n}  [${typeof w === 'string' ? w.trim() : JSON.stringify(w)}]`);
const bild = n => { try { writeFileSync(`${ordner}/android-${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { timeout: 60000, maxBuffer: 1 << 27 })); } catch (e) { console.log('Kein Bild ' + n + ': ' + e.message); } };
const vorn = () => leise('dumpsys activity activities').match(/(?:topResumedActivity|ResumedActivity)[=:].*? ([\w.]+)\/[\w.$]+/)?.[1] || '';
const nummer = () => leise(`pidof ${APP}`).trim().split(/\s+/)[0] || '';

/* Verschwindet das Gerät unterwegs, sagt das nichts über die App. Rückgabewert 3, damit emulator.sh neu beginnt. */
const geraetDa = () => { try { return adb('get-state').trim() === 'device'; } catch { return false; } };
const teil = async (name, tu) => { if (!geraetDa()) { console.log('\nDas Gerät ist weg'); process.exit(3); } const von = Date.now(); await abschnitt(name, tu); console.log(`        ${Math.round((Date.now() - von) / 1000)} s`); };

/* ---- Oberfläche von Android, etwa die Dateiauswahl ---- */
const knoten = () => [...adb('exec-out', 'uiautomator', 'dump', '/dev/tty').matchAll(/<node [^>]*>/g)].map(([z]) => {
  const w = n => z.match(new RegExp(` ${n}="([^"]*)"`))?.[1] || '', [a, b, c, d] = (w('bounds').match(/-?\d+/g) || []).map(Number);
  return { text: w('text'), id: w('resource-id'), sagt: w('content-desc'), an: w('enabled') === 'true', x: (a + c) / 2, y: (b + d) / 2 }; });
const finde = async (was, passt, frist = 20000) => bis(was, () => knoten().find(passt), frist);
const tippe = k => sh(`input tap ${Math.round(k.x)} ${Math.round(k.y)}`);
const taste = n => sh(`input keyevent ${n}`);

/* ---- App und Seite ---- */
const starte = (mehr = '') => sh(`am start -W -n ${APP}/.MainActivity ${mehr || '-a android.intent.action.MAIN -c android.intent.category.LAUNCHER'}`);
const stopp = () => sh(`am force-stop ${APP}`);
let s, laeuft = false;
async function seite() {
  s?.zu(); const p = await bis('Prozess der App', nummer, 30000);
  await bis('Anschluss der WebView', () => sh('cat /proc/net/unix').includes(`webview_devtools_remote_${p}`), 40000);
  adb('forward', 'tcp:9444', `localabstract:webview_devtools_remote_${p}`);
  s = await verbinde(9444, /^https:\/\/appassets\.androidplatform\.net\//, 60000);
  await bis('Seite geladen', () => s.werte(() => document.readyState === 'complete' && P.loaded), 60000);
  return s; }
const ohneBeispiel = async () => { await s.werte(() => { P.mod.start?.ende?.(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); }); await pause(400); };
/* werte() führt alles so aus, als hätte gerade jemand getippt. Hier nicht: Ein Tipp wirkt in Chromium fünf Sekunden nach, die müssen vorbei sein. */
const ohneTipp = async ausdruck => { await pause(6000); return s.sende('Runtime.evaluate', { expression: ausdruck, userGesture: false }); };
const nachVorn = async () => { if (vorn() !== APP) { starte(); await pause(1200); } };
const allesZu = async () => { for (let i = 0; i < 4 && await s.werte(() => !!document.querySelector('dialog[open]')); i++) { taste(4); await pause(900); } };
const gibt = t => s.werte(t => P.items().some(x => x.t === t), t);
const lege = (t, p = '') => s.werte((t, p) => { const z = p ? null : P.neu({ t, b: 'projekt', e: P.addD(P.today(), 90) }); P.save([z || P.neu({ t, p: P.items().find(x => x.t === p).id, e: P.addD(P.today(), 5), h: 12 }, 1)], 'Probe'); }, t, p);

await teil('Start', async () => {
  hinweis('Android', ['release', 'sdk'].map(n => leise('getprop ro.build.version.' + n).trim()).join(' / API ') + ', ' + leise('getprop ro.build.type'));
  hinweis('WebView', leise('dumpsys webviewupdate | grep -m1 "Current WebView package"'));
  hinweis('App', leise(`dumpsys package ${APP} | grep -E "versionName|versionCode|targetSdk" | head -2 | tr -s " \\n" " "`));
  const rechte = leise(`dumpsys package ${APP}`).match(/requested permissions:\n([\s\S]*?)\n\s*(?:install|runtime|User|declared)/)?.[1].trim().split(/\s+/) || [];
  ok('nur die zwei vorgesehenen Rechte', rechte.length === 2 && rechte.every(r => /\.(INTERNET|POST_NOTIFICATIONS)/.test(r)), rechte);
  console.log(starte().trim()); await seite();
  const z = await s.werte(() => ({ programm: Programm.art + ' ' + Programm.fassung, chrome: navigator.userAgent.match(/Chrome\/[\d.]+/)?.[0], fenster: [innerWidth, innerHeight, devicePixelRatio], sicher: isSecureContext, bruecke: typeof kairosHuelle }));
  ok('die Seite läuft in der App', z.programm.startsWith('android ' + (process.env.FASSUNG || '')) && z.sicher, z); laeuft = true;
  const von = Date.now(); await bis('Startfenster', () => s.werte(() => !!document.querySelector('#anfang[open] .anf-w')), 30000).catch(() => {});
  ok('der erste Start fragt, womit es losgeht', await s.werte(() => !!document.querySelector('#anfang[open] .anf-w')), `${Date.now() - von} ms nach dem Laden`); await pause(3000); bild('1-start');
});

/* Ohne Seite hat alles Weitere keinen Sinn. Dann zeigen, was zu sehen und zu lesen ist, statt überall auf die Frist zu warten. */
if (!laeuft) {
  if (!geraetDa()) process.exit(3); bild('0-nichts'); hinweis('vorn', vorn()); hinweis('Prozess', nummer() || 'keiner'); hinweis('Anschlüsse', leise('cat /proc/net/unix | grep -o "@.*devtools.*"') || 'keine');
  try { hinweis('auf dem Bildschirm', knoten().map(k => k.text).filter(Boolean).slice(0, 12)); } catch (e) { hinweis('auf dem Bildschirm', e.message.slice(0, 200)); }
  console.log(leise(`logcat -d | grep -iE "kairos|webview|chromium|AndroidRuntime" | tail -40`)); process.exit(ende());
}

await teil('Karte', async () => {
  await ohneBeispiel(); await lege('Probeziel'); await lege('Probeschritt', 'Probeziel'); await s.werte(() => { P.go('schlachtfeld'); });
  const k = await bis('Punkte auf der Karte', async () => { const k = await s.werte(karteDa); return k.punkte > 150 && k; }).catch(() => s.werte(karteDa));
  ok('die Karte ist gezeichnet', k.punkte > 150, k); await pause(2000); bild('2-karte'); });

await teil('Ränder und Drehen', async () => {
  const rand = () => s.werte(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(d); const c = getComputedStyle(d), r = [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(parseFloat); d.remove(); return { rand: r, fenster: [innerWidth, innerHeight], ueber: document.documentElement.scrollWidth - innerWidth }; });
  const h = await rand(), v = +(z => z?.[1])((await s.werte(() => navigator.userAgent)).match(/Chrome\/(\d+)/));
  ok('nichts ragt seitlich hinaus', h.ueber <= 0, h);
  const schirm = +(sh('wm size').match(/(\d+)x(\d+)/)?.[2]), hoch = await s.werte(() => innerHeight * devicePixelRatio);
  ok('der Rahmen hält den Abstand, die Seite erfährt nichts davon', schirm - hoch > 60 && h.rand.every(r => r === 0), { ...h, schirm, hoch, webview: v });
  await s.werte(() => { window.dieselbe = 1; }); sh('settings put system accelerometer_rotation 0'); sh('settings put system user_rotation 1'); await pause(3000);
  const q = await rand(); ok('quer', q.fenster[0] > q.fenster[1] && q.ueber <= 0, q); ok('dieselbe Seite nach dem Drehen', await s.werte(() => window.dieselbe === 1)); bild('3-quer');
  sh('settings put system user_rotation 0'); await pause(2500); ok('wieder hoch', (await rand()).fenster[1] > q.fenster[1]); });

await teil('Tastatur', async () => {
  await s.werte(() => { document.querySelector('#new').click(); }); await pause(900); const vor = await s.werte(() => innerHeight);
  const ort = await s.werte(() => { const f = [...document.querySelectorAll('dialog[open] input:not([type]),dialog[open] input[type=text],dialog[open] input[type=search],dialog[open] textarea')].find(e => e.offsetWidth && !e.disabled); if (!f) return null; const r = f.getBoundingClientRect(); return [(r.left + Math.min(40, r.width / 2)) * devicePixelRatio, (r.top + r.height / 2) * devicePixelRatio]; });
  ok('ein Textfeld ist da', !!ort); if (!ort) return; tippe({ x: ort[0], y: ort[1] });
  const tastatur = () => /mInputShown=true/.test(leise('dumpsys input_method')); await bis('Tastatur', tastatur, 15000).catch(() => {}); await pause(1200);
  const nach = await s.werte(() => ({ hoehe: innerHeight, feld: document.activeElement?.getBoundingClientRect().bottom })); ok('die Seite macht der Tastatur Platz, das Feld bleibt sichtbar', nach.hoehe < vor - 100 && nach.feld <= nach.hoehe, { vor, ...nach }); bild('4-tastatur');
  taste(4); const seit = Date.now(); await bis('Tastatur weg', () => !tastatur(), 12000).catch(() => {}); const zeit = Date.now() - seit; await pause(600); // auf langsamen Emulatoren braucht sie dafür über eine Sekunde
  ok('Zurück schließt erst die Tastatur', !tastatur(), zeit + ' ms'); ok('das Fenster bleibt dabei offen', await s.werte(() => !!document.querySelector('dialog[open]')));
  taste(4); await pause(900); ok('dann das Fenster', await s.werte(() => !document.querySelector('dialog[open]'))); });

let gespeichert = '';
await teil('Sicherung speichern', async () => {
  leise('rm -f /sdcard/Download/chronos-kairos-* /sdcard/Documents/chronos-kairos-*');
  await s.werte(() => { document.querySelector('#mem').click(); }); await pause(700); bild('5-speicher'); await s.werte(() => { document.querySelector('#c-save').click(); });
  await bis('Dateiauswahl von Android', () => /documentsui/.test(vorn()), 20000); await pause(1500); bild('6-speichern-unter');
  tippe(await finde('Knopf zum Speichern', k => k.an && (k.id === 'android:id/button1' || /^(save|speichern)$/i.test(k.text)))); await bis('zurück in der App', () => vorn() === APP, 20000); await pause(1500);
  const datei = await bis('Datei auf dem Gerät', () => leise("find /sdcard/ -name 'chronos-kairos-sicherung-*' 2>/dev/null").trim().split('\n')[0]); gespeichert = adb('exec-out', 'cat', datei);
  ok('Datei ist da und vollständig', gespeichert === await s.werte(() => Store.pack()), { datei, zeichen: gespeichert.length }); await s.werte(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); }); });

await teil('Neustart', async () => {
  await pause(6500); stopp(); await pause(1000); starte(); await seite(); ok('der Plan ist nach dem Neustart noch da', await gibt('Probeschritt'));
  await lege('Eine Sekunde vor dem Ende', 'Probeziel'); await pause(1000); stopp(); await pause(800);
  starte(); await seite(); ok('auch was eine Sekunde vor dem Ende dazukam', await gibt('Eine Sekunde vor dem Ende'));
  await lege('Direkt vor dem Hintergrund', 'Probeziel'); taste(3); await pause(1000); stopp(); await pause(800);
  starte(); await seite(); ok('auch was direkt vor dem Verlassen dazukam', await gibt('Direkt vor dem Hintergrund')); bild('7-neustart'); });

await teil('Android beendet die App im Hintergrund', async () => {
  await s.werte(() => { P.go('heute'); }); await pause(1200); const p = nummer(); taste(3); await pause(2500); sh(`am kill ${APP}`); await pause(1500);
  ok('Prozess ist weg', nummer() !== p, [p, nummer()]); starte(); await seite(); ok('dieselbe Ansicht wie vorher', await s.werte(() => P.S.v) === 'heute', await s.werte(() => P.S.v)); ok('der Plan ist da', await gibt('Probeschritt')); });

await teil('Zurück-Taste', async () => {
  await s.werte(() => { P.go('schlachtfeld'); }); await pause(700); await s.werte(() => { P.openEd(P.items().find(x => x.t === 'Probeschritt').id); }); await pause(700);
  taste(4); await pause(1000); ok('schließt den offenen Eintrag', await s.werte(() => !document.querySelector('dialog[open]') && P.S.v === 'schlachtfeld'));
  taste(4); await pause(1000); ok('geht zur vorigen Ansicht', await s.werte(() => P.S.v) === 'heute', await s.werte(() => P.S.v));
  const p = nummer(); for (let i = 0; i < 12 && vorn() === APP; i++) { taste(4); await pause(900); } ok('verlässt am Ende die App, die offen bleibt', vorn() !== APP && nummer() === p, vorn()); starte(); await pause(1500); });

await teil('Links und fremde Seiten', async () => {
  await seite(); await ohneTipp("location.href = 'https://example.org/'").catch(() => {}); await pause(2500);
  const da = async () => (await s.werte(() => location.href)).startsWith('https://appassets.androidplatform.net/index.html');
  ok('ohne einen Tipp führt die Seite nirgends hin', vorn() === APP && await da(), vorn()); await nachVorn();
  await s.werte(() => { location.href = 'https://example.org/'; }).catch(() => {}); await pause(2500); ok('fremde Seiten kommen nie ins eigene Fenster', await da()); taste(3); await pause(600); await nachVorn();
  const wege = await s.werte(() => Promise.all(['js/kern.js', 'js/../../res/raw/huelle.js', '../AndroidManifest.xml', 'gibtsnicht.js', 'file:///system/build.prop', 'content://settings/system'].map(u => fetch(u).then(r => r.status, () => 'nein')))); ok('nur die eigenen Dateien', wege[0] === 200 && wege.slice(1).every(w => w !== 200), wege);
  const tipp = u => s.werte(u => { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); }, u);
  for (const u of ['file:///sdcard/Download/', 'intent://x#Intent;scheme=tel;end', 'content://settings/system']) { await nachVorn(); await tipp(u); await pause(1500); ok(u.split(':')[0] + ': öffnet nichts', vorn() === APP && await da(), vorn()); }
  await nachVorn();
  await tipp('https://example.org/'); await bis('Browser', () => vorn() !== APP, 12000).catch(() => {}); ok('ein Link öffnet eine andere App', vorn() !== APP, vorn()); await pause(1500); bild('8-link'); taste(3); await pause(600); starte(); await pause(1200);
  ok('Kairos steht noch, wo es war', (await s.werte(() => location.href)).startsWith('https://appassets.androidplatform.net/')); });

await teil('KI-Modell auf dem Handy', async () => {
  const server = createServer((q, a) => { a.writeHead(200, { 'access-control-allow-origin': '*' }); a.end('da'); }); await new Promise(r => server.listen(0, '127.0.0.1', r)); const o = server.address().port;
  try { adb('reverse', 'tcp:11434', 'tcp:' + o); const hol = u => s.werte(u => fetch(u).then(r => r.text(), e => 'nein: ' + e.message), u);
    ok('127.0.0.1 geht ohne Verschlüsselung', await hol('http://127.0.0.1:11434/') === 'da', await hol('http://127.0.0.1:11434/')); ok('localhost auch', await hol('http://localhost:11434/') === 'da', await hol('http://localhost:11434/'));
    ok('andere Rechner nicht', (await hol(`http://10.0.2.2:${o}/`)).startsWith('nein')); } finally { server.close(); leise('true'); } });

await teil('Kurzbefehle und Kopplungslink', async () => {
  const befehle = leise(`dumpsys shortcut ${APP}`).match(/ShortcutInfo \{id=(\w+)/g) || []; ok('vier Kurzbefehle', ['schlachtfeld', 'heute', 'neu', 'ki'].every(k => befehle.some(b => b.endsWith('=' + k))), befehle);
  const vier = async a => { starte(`-a android.intent.action.VIEW --es ansicht ${a}`); await pause(1500); }; await vier('ki'); ok('KI', await s.werte(() => P.S.v) === 'ki'); await vier('heute'); ok('Heute', await s.werte(() => P.S.v) === 'heute');
  await vier('neu'); ok('Neuer Eintrag', await s.werte(() => !!document.querySelector('dialog[open]'))); await allesZu(); // die erste Zurück-Taste schließt nur die Tastatur
  await vier("'gibtsnicht'"); ok('Unbekanntes bewirkt nichts', await s.werte(() => P.S.v === 'heute' && !document.querySelector('dialog[open]')));
  const paket = await s.werte(async () => P.mod.geraete.packe({ g: { owner: 'beispiel', repo: 'plan', token: 'x'.repeat(40) } }, 'ABCDEFGHJK', Math.floor(Date.now() / 1000) + 600));
  sh(`am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d kairos://koppeln/${paket}`); await pause(1800); ok('der Kopplungslink fragt nach dem Code', vorn() === APP && await s.werte(() => !!document.querySelector('dialog[open] [name=code]'))); bild('9-koppeln'); taste(4); await pause(800); });

await teil('Mitteilung', async () => {
  leise(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); taste(3); await pause(800); starte(); await pause(1200); ok('die Seite weiß von der Erlaubnis', await s.werte(() => Notification.permission) === 'granted', await s.werte(() => Notification.permission));
  await s.werte(() => { new Notification('Dein Tag', { body: 'Zwei Schritte\nund eine Zeile mehr', tag: 'probe' }); }); await pause(1500); const d = leise('dumpsys notification --noredact');
  ok('Mitteilung steht in der Leiste', d.includes(`pkg=${APP}`) && d.includes('Dein Tag')); sh('cmd statusbar expand-notifications'); await pause(1500); bild('10-mitteilung'); sh('cmd statusbar collapse'); await pause(800); });

await teil('Sicherung in eine leere App laden', async () => {
  if (!gespeichert) throw Error('keine Sicherung vorhanden'); sh(`pm clear ${APP}`); await pause(1000); starte(); await seite(); ok('die App ist leer', !await gibt('Probeschritt')); await ohneBeispiel();
  await s.werte(() => { document.querySelector('#mem').click(); }); await pause(700); await s.werte(() => { document.querySelector('#c-load').click(); }); await bis('Dateiauswahl von Android', () => /documentsui/.test(vorn()), 20000); await pause(1500); bild('11-laden');
  const passt = k => k.text.startsWith('chronos-kairos-sicherung'); let k = await finde('Datei in der Auswahl', passt, 8000).catch(() => null);
  if (!k) { tippe(await finde('Menü der Dateiauswahl', k => /roots|menü|menu/i.test(k.sagt))); await pause(1000); tippe(await finde('Downloads', k => /^downloads?$/i.test(k.text))); await pause(1200); k = await finde('Datei in Downloads', passt); }
  tippe(k); await bis('zurück in der App', () => vorn() === APP, 20000); await bis('Sicherung geladen', () => gibt('Probeschritt'), 15000).catch(() => {});
  ok('der Plan ist wieder da', await gibt('Probeschritt') && await s.werte(() => Store.pack()) === gespeichert); bild('12-geladen'); });

await teil('Am Ende', async () => {
  const fremd = s.konsole.filter(z => !/example\.org|api\.github\.com|10\.0\.2\.2|gibtsnicht/.test(z)); ok('keine Fehler in der Konsole seit dem letzten Start', !fremd.length, fremd.slice(0, 5));
  const absturz = leise('logcat -b crash -d'); ok('kein Absturz', !absturz.includes(APP), absturz.split('\n').filter(z => /FATAL|Exception|at io\.github/.test(z)).slice(0, 8)); });
s?.zu(); process.exit(ende());
