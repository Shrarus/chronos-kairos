/* Android-App: die Brücke aus android/src/main/res/raw/huelle.js vor der echten Seite, statt der App antwortet eine Attrappe.
   Die App selbst prüft android/pruefung/ in einem Emulator. */
const T = require('./lib'), { ok, D } = T, fs = require('fs'), path = require('path');
const HUELLE = fs.readFileSync(path.join(T.WURZEL, 'android/src/main/res/raw/huelle.js'), 'utf8').trim();
const ATTRAPPE = `window.rufe=[];window.erlaubt='default';window.kairosHuelle={postMessage(t){const a=JSON.parse(t);rufe.push(a);
  if(a.was==='erlaubnis')erlaubt='granted';setTimeout(()=>this.onmessage({data:JSON.stringify({nr:a.nr,erlaubnis:erlaubt,...(window.lehneAb===a.was&&{fehler:'Nein'})})}),5)}};`;
const HANDY = { w: 412, h: 915, touch: true, dsf: 2, mv: false, ruhe: true };
async function app(o = {}) {
  const t = await T.auf({ ...HANDY, plan: D.plan({ n: 40 }), ansicht: 'heute', ...o });
  await t.p.addInitScript(ATTRAPPE + HUELLE + "({fassung:'2.1.0',erlaubnis:'default'})"); await t.p.reload(); await t.p.waitForTimeout(700);
  t.ruf = was => t.p.evaluate(w => rufe.filter(r => r.was === w), was);
  t.warte = async (was, n = 1) => { await t.p.waitForFunction(([w, n]) => rufe.filter(r => r.was === w).length >= n, [was, n], { timeout: 5000 }); return (await t.ruf(was)).at(-1); };
  return t; }
const text = r => Buffer.from(r.daten, 'base64').toString('utf8');

T.teile({
  bruecke: async () => {
    const t = await app(), p = t.p;
    ok('die Seite erkennt die App', await p.evaluate(() => Programm.art === 'android' && Programm.system === 'android' && Programm.fassung === '2.1.0'));
    await p.evaluate(() => { P.dl('chronos-kairos-sicherung-2027-09-15.json', Store.pack()); });
    let r = await t.warte('speichern'); ok('Sicherung geht an die App', r.name === 'chronos-kairos-sicherung-2027-09-15.json' && JSON.parse(text(r)).v === 2 && Object.keys(JSON.parse(text(r)).items).length >= 40, r.name);
    ok('unverändert', text(r) === await p.evaluate(() => Store.pack()));
    await p.evaluate(() => P.export.csv()); r = await t.warte('speichern', 2); ok('CSV mit Umlauten und Kennung am Anfang', r.name.endsWith('.csv') && text(r).startsWith('\uFEFF'), r.name);
    await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 4; c.toBlob(b => P.dl('bild.png', b)); });
    r = await t.warte('speichern', 3); ok('Bild bleibt ein Bild', Buffer.from(r.daten, 'base64').subarray(1, 4).toString() === 'PNG');
    await p.evaluate(() => navigator.clipboard.writeText('Grüße')); ok('Kopieren', (await t.warte('kopieren')).text === 'Grüße');
    await p.evaluate(() => navigator.share({ title: 'A', text: 'B', url: 'https://example.org/' })); r = await t.warte('teilen'); ok('Teilen', r.titel === 'A' && r.text === 'B\nhttps://example.org/' && !r.dateien.length, r);
    await p.evaluate(async () => { const f = new File(['x'], 'a.png', { type: 'image/png' }); if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }); }); r = await t.warte('teilen', 2); ok('Datei teilen', r.dateien[0]?.name === 'a.png' && text(r.dateien[0]) === 'x', r);
    ok('nichts zu teilen', await p.evaluate(() => navigator.share({}).then(() => false, e => e instanceof TypeError)));
    await p.evaluate(() => { window.lehneAb = 'teilen'; }); ok('abgelehnt kommt als Fehler an', await p.evaluate(() => navigator.share({ text: 'x' }).then(() => false, e => e.message === 'Nein')));
    await t.c.close(); },

  mitteilungen: async () => {
    const t = await app({ ansicht: 'funktionen' }), p = t.p;
    ok('anfangs nicht erlaubt', await p.evaluate(() => Notification.permission) === 'default');
    ok('Anfrage geht an die App', await p.evaluate(() => Notification.requestPermission()) === 'granted' && (await t.ruf('erlaubnis')).length === 1);
    await p.evaluate(() => new Notification('Dein Tag', { body: '2 Schritte', tag: 'planer-frueh' })); const r = await t.warte('mitteilen'); ok('Mitteilung', r.titel === 'Dein Tag' && r.text === '2 Schritte' && r.marke === 'planer-frueh', r);
    ok('Drucken meldet Anfang und Ende', await p.evaluate(() => new Promise(ja => { let v = 0; addEventListener('beforeprint', () => { v = 1; }); addEventListener('afterprint', () => ja(v)); print(); })) === 1);
    ok('Bildschirm anlassen und loslassen', await p.evaluate(async () => { const w = await navigator.wakeLock.request('screen'); await w.release(); await w.release(); return rufe.filter(r => r.was === 'wach').map(r => r.an).join(); }) === 'true,false');
    await t.c.close(); },

  zurueck: async () => {
    const t = await app(), p = t.p, z = () => p.evaluate(() => P.zurueck()), offen = () => p.evaluate(() => !!document.querySelector('dialog[open]'));
    ok('nichts offen: false', await z() === false);
    await p.evaluate(() => P.openEd(P.open()[0].id)); await p.waitForTimeout(200); ok('Eintrag offen', await offen()); ok('Zurück schließt ihn', await z() === true && !await offen());
    await p.evaluate(() => P.go('schlachtfeld')); await p.waitForTimeout(400); await p.tap('[data-linse="bruch"]'); await p.waitForTimeout(500);
    ok('Linse offen', await p.evaluate(() => !!Linsen.offen)); ok('Zurück schließt sie', await z() === true && !await p.evaluate(() => Linsen.offen));
    ok('kein Eintrag bleibt im Verlauf hängen', await p.evaluate(() => !history.state?.ebene));
    /* Kurzbefehle und Pakete kommen als neuer Teil hinter # */
    await p.evaluate(() => { location.hash = 'ki'; }); await p.waitForTimeout(300); ok('Kurzbefehl KI', await p.evaluate(() => P.S.v) === 'ki');
    await p.evaluate(() => { location.hash = 'neu'; }); await p.waitForTimeout(300); ok('Kurzbefehl Neu', await offen() && !p.url().endsWith('#neu')); await z();
    await p.evaluate(async () => { const x = await P.mod.geraete.packe({ g: { owner: 'beispiel', repo: 'plan', token: 'x'.repeat(40) } }, 'ABCDEFGHJK', Math.floor(Date.now() / 1000) + 600); window.paket = x; location.hash = 'koppeln=' + x; }); await p.waitForTimeout(400);
    ok('Paket fragt nach dem Code', await p.evaluate(() => !!document.querySelector('dialog[open] [name=code]') && !document.querySelector('dialog[open] [name=paket]')) && !p.url().includes('koppeln'));
    ok('kein Hinweis auf die App in der App', await p.evaluate(() => !document.querySelector('a[href^="intent:"]')));
    await t.c.close(); },

  browser: async () => {
    const t = await T.auf({ ...HANDY, plan: 'leer', ansicht: 'heute' }), p = t.p;
    await p.addInitScript(() => Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' })); await p.reload(); await p.waitForTimeout(700);
    const paket = await p.evaluate(async () => { const x = await P.mod.geraete.packe({ g: { owner: 'beispiel', repo: 'plan', token: 'x'.repeat(40) } }, 'ABCDEFGHJK', Math.floor(Date.now() / 1000) + 600); location.hash = 'koppeln=' + x; return x; }); await p.waitForTimeout(400);
    const a = await p.evaluate(() => document.querySelector('dialog[open] a[href^="intent:"]')?.getAttribute('href'));
    ok('im Browser führt der Kopplungslink in die App', a?.startsWith(`intent://koppeln/${paket}#Intent;scheme=kairos;package=io.github.shrarus.kairos;`) && a.endsWith(';end'), a);
    ok('das Feld für den Code ist trotzdem da', await p.evaluate(() => !!document.querySelector('dialog[open] [name=code]'))); ok('nichts ragt hinaus', await t.ueber() <= 0); await t.bild('i-koppeln-412');
    await t.c.close(); } });
