/* js/programm.js: Im Browser ändert sich nichts. Mit einem nachgespielten Programm (Windows, Linux, Android) verschwindet,
   was nur im Browser Sinn ergibt, und der Hinweis auf eine neue Fassung kommt höchstens einmal am Tag.
   Das echte Programm prüft programm/tests/. */
const T = require('./lib'), {ok, D} = T;
const NEU = 'https://api.github.com/repos/Shrarus/chronos-kairos/releases/latest';

/* Die Seite so öffnen, wie eine Hülle sie öffnet: window.kairosProgramm ist vor dem ersten Skript da */
async function huelle(o, mehr = {}) {
  const erst = await T.auf({stumm: true}), b = erst.p.context().browser();
  const kontext = await b.newContext({viewport: {width: mehr.w || 1440, height: 1000}, locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block'});
  await kontext.addInitScript(o => {
    window.gerufen = [];
    const merke = n => (...a) => { window.gerufen.push([n, ...a]); };
    window.kairosProgramm = Object.freeze({...o, ...(o.art === 'desktop' && {ordner: 'D:\\Daten\\ChronOS Kairos', zahl: merke('zahl'), ordnerZeigen: merke('ordner'), zeigen: merke('zeigen'), claude: {}})});
  }, o);
  const t = await T.auf({plan: D.plan({n: 20}), jetzt: D.HEUTE + 'T10:00:00', kontext, ...mehr});
  t.speicher = () => t.p.evaluate(() => { P.speicher(); return document.querySelector('#cfg').innerText; });
  return t;
}

T.teile({
  browser: async () => {
    const t = await T.auf({plan: D.plan({n: 20}), jetzt: D.HEUTE + 'T10:00:00'});
    await t.p.clock.fastForward(60000);
    const w = await t.p.evaluate(() => {
      P.speicher();
      return {art: Programm.art, system: Programm.system, fassung: Programm.fassung, claude: Programm.claude, ordner: Programm.ordner, teil: !!P.mod.programm, merk: localStorage.getItem('kairos2-programm'), eigen: Object.hasOwn(navigator, 'setAppBadge'), titel: document.querySelector('#c-i-h').textContent, text: document.querySelector('#cfg').innerText};
    });
    ok('kein Programm', w.art === '' && w.system === '' && w.fassung === '' && w.claude === null && w.ordner === '' && !w.teil, w);
    ok('nichts gemerkt, nichts überschrieben', w.merk === null && !w.eigen, w);
    ok('Installation und Browser wie immer', w.titel === 'Als App installieren' && w.text.includes('nur in diesem Browser'), w.text.slice(0, 300));
    ok('keine Nachfrage nach einer neuen Fassung', !t.fremd.length, t.fremd);
    /* Was sonst in window.kairosProgramm steht, zählt nur, wenn es zu einer bekannten Hülle gehört */
    const f = await huelle({art: 'fremd', system: 'windows', fassung: '9.9.9'});
    ok('unbekannte Hülle zählt nicht', await f.p.evaluate(() => Programm.art + Programm.system + Programm.fassung === '' && !P.mod.programm));
  },

  desktop: async () => {
    const t = await huelle({art: 'desktop', system: 'windows', fassung: '2.1.0'}, {netz: (r, u) => r.abort()});
    ok('stellt sich vor', await t.p.evaluate(() => Programm.art === 'desktop' && Programm.system === 'windows' && Programm.fassung === '2.1.0' && !!Programm.claude));
    const s = await t.speicher();
    ok('Abschnitt Programm', /Programm/.test(s) && s.includes('ChronOS Kairos 2.1.0') && s.includes('Daten\\ChronOS Kairos'), s.slice(0, 700));
    ok('nichts über Browser und Installation', !/browser|installier/i.test(s), s.match(/.{0,50}(browser|installier).{0,50}/gi));
    await t.p.click('[data-act="pr.ordner"]');
    ok('Ordner öffnen', (await t.p.evaluate(() => gerufen.filter(x => x[0] === 'ordner').length)) === 1);
    ok('kein Überlauf', await t.ueber() <= 0);
    /* Zahl am Symbol: ein Bild für Windows, gleiche Zahlen nur einmal */
    const z = await t.p.evaluate(async () => { gerufen.length = 0; await navigator.setAppBadge(7); await navigator.setAppBadge(7); await navigator.setAppBadge(123); await navigator.clearAppBadge(); return gerufen.map(x => [x[1], String(x[2]).slice(0, 22), String(x[2]).length < 20000]); });
    ok('Zahl am Symbol', JSON.stringify(z) === JSON.stringify([[7, 'data:image/png;base64,', true], [123, 'data:image/png;base64,', true], [0, '', true]]), z);
    ok('Kopplungslink zeigt ins Netz', await t.p.evaluate(() => Programm.seite === 'https://shrarus.github.io/chronos-kairos/'));
    const k = await huelle({art: 'desktop', system: 'linux', fassung: '2.1.0'}, {w: 390});
    await k.speicher();
    ok('schmal ohne Überlauf', await k.ueber() <= 0 && await k.p.evaluate(() => { const e = document.querySelector('#cfgf'); return e.scrollWidth <= e.clientWidth; }));
  },

  neu: async () => {
    let da = 'v2.2.0', fragen = 0;
    const netz = (r, u) => { if (u.href !== NEU) return r.abort(); fragen++; return r.fulfill({status: 200, headers: {'access-control-allow-origin': '*'}, contentType: 'application/json', body: JSON.stringify({tag_name: da})}); };
    const t = await huelle({art: 'android', system: 'android', fassung: '2.1.0'}, {netz});
    const zeile = () => t.p.evaluate(() => document.querySelector('.gr-neu')?.innerText.replace(/\s+/g, ' ').trim() || '');
    ok('nicht sofort beim Start', fragen === 0);
    await t.p.clock.fastForward(16000); await t.p.waitForTimeout(300);
    ok('eine Zeile', fragen === 1 && (await zeile()).startsWith('Fassung 2.2.0 ist da'), [fragen, await zeile()]);
    await t.p.click('[data-act="pr.weg"]');
    await t.p.clock.fastForward(5 * 36e5); await t.p.waitForTimeout(200);
    ok('am selben Tag keine zweite Frage, Hinweis bleibt weg', fragen === 1 && await zeile() === '', [fragen, await zeile()]);
    da = 'v2.10.0';
    await t.p.clock.fastForward(21 * 36e5); await t.p.waitForTimeout(300);
    ok('am nächsten Tag wieder, 2.10 ist neuer als 2.2', fragen === 2 && (await zeile()).startsWith('Fassung 2.10.0 ist da'), [fragen, await zeile()]);
    await t.p.evaluate(() => { P.speicher(); document.querySelector('[data-chg="pr.aus"]').click(); document.querySelector('.gr-neu')?.remove(); });
    await t.p.clock.fastForward(50 * 36e5); await t.p.waitForTimeout(200);
    ok('abgeschaltet heißt keine Frage mehr', fragen === 2 && await zeile() === '', fragen);
    for (const [v, was] of [['v2.1.0', 'gleiche'], ['v2.0.9', 'ältere'], ['<b>9.9.9', 'unsinnige']]) {
      da = v; const vor = fragen, a = await huelle({art: 'android', system: 'android', fassung: '2.1.0'}, {netz});
      await a.p.clock.fastForward(16000); await a.p.waitForTimeout(300);
      ok(was + ' Fassung: kein Hinweis', fragen === vor + 1 && !await a.p.evaluate(() => !!document.querySelector('.gr-neu')));
    }
  },
});
