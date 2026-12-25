/* Android app: the bridge from android/src/main/res/raw/shell.js in front of the real page, a stand-in answers instead of the app.
   The app itself is checked by android/check/ in an emulator. */
const T = require('./lib'), { ok, D } = T, fs = require('fs'), path = require('path');
const HUELLE = fs.readFileSync(path.join(T.WURZEL, 'android/src/main/res/raw/shell.js'), 'utf8').trim();
const ATTRAPPE = `window.rufe=[];window.erlaubt='default';window.kairosHuelle={postMessage(t){const a=JSON.parse(t);rufe.push(a);
  if(a.was==='erlaubnis')erlaubt='granted';setTimeout(()=>this.onmessage({data:JSON.stringify({nr:a.nr,erlaubnis:erlaubt,...(window.lehneAb===a.was&&{fehler:'No'})})}),5)}};`;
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
    ok('the page recognizes the app', await p.evaluate(() => Programm.art === 'android' && Programm.system === 'android' && Programm.fassung === '2.1.0'));
    await p.evaluate(() => { P.dl('chronos-kairos-backup-2027-09-15.json', Store.pack()); });
    let r = await t.warte('speichern'); ok('the backup goes to the app', r.name === 'chronos-kairos-backup-2027-09-15.json' && JSON.parse(text(r)).v === 2 && Object.keys(JSON.parse(text(r)).items).length >= 40, r.name);
    ok('unchanged', text(r) === await p.evaluate(() => Store.pack()));
    await p.evaluate(() => P.export.csv()); r = await t.warte('speichern', 2); ok('CSV with umlauts and a byte order mark at the start', r.name.endsWith('.csv') && text(r).startsWith('\uFEFF'), r.name);
    await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 4; c.toBlob(b => P.dl('picture.png', b)); });
    r = await t.warte('speichern', 3); ok('a picture stays a picture', Buffer.from(r.daten, 'base64').subarray(1, 4).toString() === 'PNG');
    await p.evaluate(() => navigator.clipboard.writeText('Café')); ok('Copy', (await t.warte('kopieren')).text === 'Café');
    await p.evaluate(() => navigator.share({ title: 'A', text: 'B', url: 'https://example.org/' })); r = await t.warte('teilen'); ok('Share', r.titel === 'A' && r.text === 'B\nhttps://example.org/' && !r.dateien.length, r);
    await p.evaluate(async () => { const f = new File(['x'], 'a.png', { type: 'image/png' }); if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }); }); r = await t.warte('teilen', 2); ok('Share a file', r.dateien[0]?.name === 'a.png' && text(r.dateien[0]) === 'x', r);
    ok('nothing to share', await p.evaluate(() => navigator.share({}).then(() => false, e => e instanceof TypeError)));
    await p.evaluate(() => { window.lehneAb = 'teilen'; }); ok('a refusal arrives as an error', await p.evaluate(() => navigator.share({ text: 'x' }).then(() => false, e => e.message === 'No')));
    await t.c.close(); },

  mitteilungen: async () => {
    const t = await app({ ansicht: 'funktionen' }), p = t.p;
    ok('not allowed at first', await p.evaluate(() => Notification.permission) === 'default');
    ok('the request goes to the app', await p.evaluate(() => Notification.requestPermission()) === 'granted' && (await t.ruf('erlaubnis')).length === 1);
    await p.evaluate(() => new Notification('Your day', { body: '2 steps', tag: 'planer-frueh' })); const r = await t.warte('mitteilen'); ok('Notification', r.titel === 'Your day' && r.text === '2 steps' && r.marke === 'planer-frueh', r);
    ok('Printing reports start and end', await p.evaluate(() => new Promise(ja => { let v = 0; addEventListener('beforeprint', () => { v = 1; }); addEventListener('afterprint', () => ja(v)); print(); })) === 1);
    ok('Keep the screen on and release it', await p.evaluate(async () => { const w = await navigator.wakeLock.request('screen'); await w.release(); await w.release(); return rufe.filter(r => r.was === 'wach').map(r => r.an).join(); }) === 'true,false');
    await t.c.close(); },

  zurueck: async () => {
    const t = await app(), p = t.p, z = () => p.evaluate(() => P.zurueck()), offen = () => p.evaluate(() => !!document.querySelector('dialog[open]'));
    ok('nothing open: false', await z() === false);
    await p.evaluate(() => P.openEd(P.open()[0].id)); await p.waitForTimeout(200); ok('Entry open', await offen()); ok('Back closes it', await z() === true && !await offen());
    await p.evaluate(() => P.go('schlachtfeld')); await p.waitForTimeout(400); await p.tap('[data-linse="bruch"]'); await p.waitForTimeout(500);
    ok('Lens open', await p.evaluate(() => !!Linsen.offen)); ok('Back closes it', await z() === true && !await p.evaluate(() => Linsen.offen));
    ok('no entry stays in the history', await p.evaluate(() => !history.state?.ebene));
    /* Shortcuts and packages arrive as a new part after # */
    await p.evaluate(() => { location.hash = 'ki'; }); await p.waitForTimeout(300); ok('AI shortcut', await p.evaluate(() => P.S.v) === 'ki');
    await p.evaluate(() => { location.hash = 'neu'; }); await p.waitForTimeout(300); ok('New shortcut', await offen() && !p.url().endsWith('#neu')); await z();
    await p.evaluate(async () => { const x = await P.mod.geraete.packe({ g: { owner: 'example', repo: 'plan', token: 'x'.repeat(40) } }, 'ABCDEFGHJK', Math.floor(Date.now() / 1000) + 600); window.paket = x; location.hash = 'koppeln=' + x; }); await p.waitForTimeout(400);
    ok('the package asks for the code', await p.evaluate(() => !!document.querySelector('dialog[open] [name=code]') && !document.querySelector('dialog[open] [name=paket]')) && !p.url().includes('koppeln'));
    ok('no hint about the app inside the app', await p.evaluate(() => !document.querySelector('a[href^="intent:"]')));
    await t.c.close(); },

  nachschrift: async () => {
    /* First a session in which a step is added. Then one whose localStorage never received it, as after swiping the app away. */
    let t = await app(), p = t.p; const letzter = async () => JSON.parse((await t.ruf('merken')).at(-1).stand);
    const vorher = await p.evaluate(() => localStorage.getItem('kairos2-daten'));
    await p.evaluate(() => { P.save([P.neu({ t: 'Right before swiping away', p: P.items()[0].id, e: P.today() }, 1)], 'Test'); }); await p.waitForTimeout(500);
    const stand = await letzter(); ok('every change goes to the app at once', stand.nr > 0 && stand.werte['kairos2-daten'].includes('Right before swiping away'), stand.nr);
    ok('the counter itself is not included', !('kairos-huelle-nr' in stand.werte));
    const n = (await t.ruf('merken')).length; await p.evaluate(() => sessionStorage.setItem('x', '1')); await p.waitForTimeout(450); ok('the storage of the session is left out', (await t.ruf('merken')).length === n);
    await p.evaluate(() => { P.save([[P.items()[0].id, { ...P.items()[0], n: 'at the last moment' }]], 'Test'); Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    ok('no waiting in the background', (await letzter()).werte['kairos2-daten'].includes('at the last moment')); await t.c.close();

    const mit = async (nachschrift, lager) => { const t = await T.auf({ ...HANDY, plan: 'leer', ansicht: 'heute' });
      await t.p.addInitScript(`if(!sessionStorage.getItem('probe-da')){sessionStorage.setItem('probe-da','1');const l=${JSON.stringify(lager)};localStorage.clear();for(const k in l)localStorage.setItem(k,l[k])}`);
      await t.p.addInitScript(ATTRAPPE + HUELLE + `(${JSON.stringify({ fassung: '2.1.0', erlaubnis: 'default', nachschrift })})`); await t.p.reload(); await t.p.waitForTimeout(900); return t; };
    const da = p => p.evaluate(() => P.items().some(x => x.t === 'Right before swiping away'));
    t = await mit(stand, { 'kairos2-daten': vorher, 'kairos-huelle-nr': String(stand.nr - 1), 'kairos2-alt': 'gone' });
    ok('what the WebView is missing comes back', await da(t.p)); ok('and what was deleted stays deleted', await t.p.evaluate(() => localStorage.getItem('kairos2-alt')) === null); await t.c.close();
    t = await mit(JSON.stringify(stand), { 'kairos2-daten': vorher, 'kairos-huelle-nr': String(stand.nr - 1) }); ok('also as the text the app hands over', await da(t.p)); await t.c.close();
    t = await mit(JSON.stringify(stand), { 'kairos2-daten': vorher, 'kairos-huelle-nr': String(stand.nr) }); ok('as text with the same number: nothing to do', !await da(t.p)); await t.c.close();
    t = await mit('{"nr":99999,"werte":{"kair', { 'kairos2-daten': vorher, 'kairos-huelle-nr': '3' }); ok('a torn file does no harm', await t.p.evaluate(() => P.items().length > 5) && !await da(t.p)); await t.c.close();
    t = await mit(stand, {}); ok('also when its storage is completely empty', await da(t.p)); await t.c.close();
    t = await mit(stand, { 'kairos2-daten': vorher, 'kairos-huelle-nr': String(stand.nr + 5) }); ok('if the WebView is further along, it counts', !await da(t.p));
    await t.p.evaluate(() => localStorage.setItem('kairos2-probe', '1')); await t.p.waitForTimeout(450); const neu = JSON.parse((await t.p.evaluate(() => rufe.filter(r => r.was === 'merken'))).at(-1).stand); ok('and the app receives its state', neu.nr > stand.nr && !neu.werte['kairos2-daten'].includes('Right before swiping away'), neu.nr);
    await t.p.evaluate(() => { Store.forget(); }); await t.p.waitForTimeout(450); const leer = JSON.parse((await t.p.evaluate(() => rufe.filter(r => r.was === 'merken'))).at(-1).stand); ok('Deleting also deletes the file of the app', !leer.werte['kairos2-daten'] && leer.nr > neu.nr, Object.keys(leer.werte));
    await t.c.close(); },

  telefon: async () => {
    /* Interface for everything that only a phone can do: kann, tu, vom */
    const K = { fassung: '2.2.0', erlaubnis: 'default', kann: ['spueren', 'sprich'], sparsam: true }, t = await T.auf({ ...HANDY, plan: D.plan({ n: 20 }), ansicht: 'heute' }), p = t.p;
    await p.addInitScript(ATTRAPPE + "window.schicke=(e,d)=>kairosHuelle.onmessage({data:JSON.stringify({nr:0,ereignis:e,daten:d})});" + HUELLE + `(${JSON.stringify(K)});schicke('hinein',{text:'early'});`); await p.reload(); await p.waitForTimeout(700);
    const was = await p.evaluate(() => rufe.map(r => r.was)); ok('the app learns that the page listens, and later that it stands', was[0] === 'bereit' && was.filter(w => w === 'da').length === 1 && was.indexOf('da') > 0, was);
    ok('only what the app offers', await p.evaluate(() => Programm.kann('spueren') && !Programm.kann('planen') && !Programm.kann('toString')));
    ok('done', JSON.stringify(await p.evaluate(() => Programm.tu('spueren', { art: 'tick' }))) === '{}' && (await p.evaluate(() => rufe.filter(r => r.was === 'spueren').at(-1).daten.art)) === 'tick');
    ok('not offered: null, and the app hears nothing', await p.evaluate(async () => await Programm.tu('planen', {}) === null && !rufe.some(r => r.was === 'planen')));
    ok('refused: null as well', await p.evaluate(async () => { window.lehneAb = 'sprich'; return await Programm.tu('sprich') === null; }));
    ok('the battery saver reaches every new listener', await p.evaluate(() => new Promise(ja => Programm.vom('sparsam', e => ja(e.an)))));
    ok('what came too early is kept', await p.evaluate(() => new Promise(ja => Programm.vom('hinein', e => ja(e.text)))) === 'early');
    ok('a listener can go again', await p.evaluate(() => { let n = 0; const weg = Programm.vom('x', () => n++); schicke('x', {}); weg(); schicke('x', {}); return n === 1; }));
    ok('one that fails does not stop the others', await p.evaluate(() => { let n = 0; const log = console.error; console.error = () => {}; Programm.vom('y', () => { throw Error('test'); }); Programm.vom('y', () => n++); schicke('y', {}); console.error = log; return n === 1; }));
    ok('before getan the plan itself is in safety', await p.evaluate(async () => { P.save([[P.steps()[0].id, { ...P.steps()[0], n: 'just now' }]], 'Test'); window.kairosProgramm.tu('getan', { nrn: ['a'] }); const l = rufe.map(r => r.was), i = l.lastIndexOf('merken'); return i > 0 && i < l.lastIndexOf('getan') && rufe[i].stand.includes('just now'); }));
    await t.c.close(); },

  stift: async () => {
    /* A screen that also takes a pen: the WebView reports only a fine pointer, although fingers use it. The computer without a touch screen is the control. */
    const lauf = async finger => {
      const t = await T.auf({ ...HANDY, touch: false, plan: D.plan({ n: 40 }), ansicht: 'schlachtfeld' }), p = t.p;
      await p.addInitScript(n => Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => n, configurable: true }), finger);
      await p.addInitScript(ATTRAPPE + HUELLE + "({fassung:'2.1.0',erlaubnis:'default'})"); await p.reload(); await p.waitForTimeout(900);
      const e = await p.evaluate(() => { const regeln = l => [...l].flatMap(r => [r.media?.mediaText || '', ...(r.cssRules ? regeln(r.cssRules) : [])]);
        return { grob: P.grob, frage: matchMedia('(pointer:coarse)').matches, maus: matchMedia('(hover:hover) and (pointer:fine)').matches, breit: matchMedia('(max-width:760px)').matches, dunkel: matchMedia('(prefers-reduced-motion:reduce)').matches,
          schuetteln: !!P.on('schuetteln'), ort: !!P.mod.motion.hier(), offen: [...document.styleSheets].flatMap(s => regeln(s.cssRules)).filter(m => m.includes('coarse')).length }; });
      await t.c.close(); return e; };
    const f = await lauf(5), m = await lauf(0);
    ok('a phone with a pen counts as a finger', f.grob && f.frage && !f.maus, f); ok('and has the shake', f.schuetteln && f.ort, f); ok('no style asks for the finger in vain', f.offen === 0, f.offen); ok('other questions stay as they are', f.breit && f.dunkel === m.dunkel, f);
    ok('without a touch screen nothing changes', !m.grob && !m.frage && m.maus && !m.schuetteln && m.offen > 5, m); },

  browser: async () => {
    const t = await T.auf({ ...HANDY, plan: 'leer', ansicht: 'heute' }), p = t.p;
    await p.addInitScript(() => Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' })); await p.reload(); await p.waitForTimeout(700);
    const paket = await p.evaluate(async () => { const x = await P.mod.geraete.packe({ g: { owner: 'example', repo: 'plan', token: 'x'.repeat(40) } }, 'ABCDEFGHJK', Math.floor(Date.now() / 1000) + 600); location.hash = 'koppeln=' + x; return x; }); await p.waitForTimeout(400);
    const a = await p.evaluate(() => document.querySelector('dialog[open] a[href^="intent:"]')?.getAttribute('href'));
    ok('in the browser the pairing link leads to the app', a?.startsWith(`intent://koppeln/${paket}#Intent;scheme=kairos;package=io.github.shrarus.kairos;`) && a.endsWith(';end'), a);
    ok('the field for the code is there anyway', await p.evaluate(() => !!document.querySelector('dialog[open] [name=code]'))); ok('nothing sticks out', await t.ueber() <= 0); await t.bild('i-koppeln-412');
    await t.c.close(); } });
