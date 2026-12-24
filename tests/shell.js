/* js/shell.js: nothing changes in a browser. With a replayed program (Windows, Linux, Android) everything disappears
   that only makes sense in a browser, and the note about a new version comes once a day at most.
   The real program is checked by desktop/tests/. */
const T = require('./lib'), {ok, D} = T;
const NEU = 'https://api.github.com/repos/Shrarus/chronos-kairos/releases/latest';

/* Open the page the way a shell opens it: window.kairosProgramm is there before the first script */
async function huelle(o, mehr = {}) {
  const erst = await T.auf({stumm: true}), b = erst.p.context().browser();
  const kontext = await b.newContext({viewport: {width: mehr.w || 1440, height: 1000}, locale: 'en-GB', timezoneId: 'Europe/Berlin', serviceWorkers: 'block'});
  await kontext.addInitScript(o => {
    window.gerufen = [];
    const merke = n => (...a) => { window.gerufen.push([n, ...a]); };
    window.kairosProgramm = Object.freeze({...o, ...(o.art === 'desktop' && {ordner: 'D:\\Data\\ChronOS Kairos', zahl: merke('zahl'), ordnerZeigen: merke('ordner'), zeigen: merke('zeigen'), claude: {}})});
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
    ok('no program', w.art === '' && w.system === '' && w.fassung === '' && w.claude === null && w.ordner === '' && !w.teil, w);
    ok('nothing remembered, nothing overwritten', w.merk === null && !w.eigen, w);
    ok('installation and browser as always', w.titel === 'Install as an app' && w.text.includes('only in this browser'), w.text.slice(0, 300));
    ok('no request for a new version', !t.fremd.length, t.fremd);
    /* Whatever else is in window.kairosProgramm only counts if it belongs to a known shell */
    const f = await huelle({art: 'fremd', system: 'windows', fassung: '9.9.9'});
    ok('unknown shell does not count', await f.p.evaluate(() => Programm.art + Programm.system + Programm.fassung === '' && !P.mod.programm));
  },

  desktop: async () => {
    const t = await huelle({art: 'desktop', system: 'windows', fassung: '2.1.0'}, {netz: (r, u) => r.abort()});
    ok('introduces itself', await t.p.evaluate(() => Programm.art === 'desktop' && Programm.system === 'windows' && Programm.fassung === '2.1.0' && !!Programm.claude));
    const s = await t.speicher();
    ok('section Program', /Program/.test(s) && s.includes('ChronOS Kairos 2.1.0') && s.includes('Data\\ChronOS Kairos'), s.slice(0, 700));
    ok('nothing about browser and installation', !/browser|install/i.test(s), s.match(/.{0,50}(browser|install).{0,50}/gi));
    await t.p.click('[data-act="pr.ordner"]');
    ok('open folder', (await t.p.evaluate(() => gerufen.filter(x => x[0] === 'ordner').length)) === 1);
    ok('no overflow', await t.ueber() <= 0);
    /* Number on the icon: a picture for Windows, equal numbers only once */
    const z = await t.p.evaluate(async () => { gerufen.length = 0; await navigator.setAppBadge(7); await navigator.setAppBadge(7); await navigator.setAppBadge(123); await navigator.clearAppBadge(); return gerufen.map(x => [x[1], String(x[2]).slice(0, 22), String(x[2]).length < 20000]); });
    ok('number on the icon', JSON.stringify(z) === JSON.stringify([[7, 'data:image/png;base64,', true], [123, 'data:image/png;base64,', true], [0, '', true]]), z);
    ok('pairing link points to the web', await t.p.evaluate(() => Programm.seite === 'https://shrarus.github.io/chronos-kairos/'));
    const k = await huelle({art: 'desktop', system: 'linux', fassung: '2.1.0'}, {w: 390});
    await k.speicher();
    ok('narrow without overflow', await k.ueber() <= 0 && await k.p.evaluate(() => { const e = document.querySelector('#cfgf'); return e.scrollWidth <= e.clientWidth; }));
  },

  neu: async () => {
    let da = 'v2.2.0', fragen = 0;
    const netz = (r, u) => { if (u.href !== NEU) return r.abort(); fragen++; return r.fulfill({status: 200, headers: {'access-control-allow-origin': '*'}, contentType: 'application/json', body: JSON.stringify({tag_name: da})}); };
    const t = await huelle({art: 'android', system: 'android', fassung: '2.1.0'}, {netz});
    const zeile = () => t.p.evaluate(() => document.querySelector('.gr-neu')?.innerText.replace(/\s+/g, ' ').trim() || '');
    ok('not right at the start', fragen === 0);
    await t.p.clock.fastForward(16000); await t.p.waitForTimeout(300);
    ok('one line', fragen === 1 && (await zeile()).startsWith('Version 2.2.0 is available'), [fragen, await zeile()]);
    await t.p.click('[data-act="pr.weg"]');
    await t.p.clock.fastForward(5 * 36e5); await t.p.waitForTimeout(200);
    ok('no second request on the same day, note stays away', fragen === 1 && await zeile() === '', [fragen, await zeile()]);
    da = 'v2.10.0';
    await t.p.clock.fastForward(21 * 36e5); await t.p.waitForTimeout(300);
    ok('again on the next day, 2.10 is newer than 2.2', fragen === 2 && (await zeile()).startsWith('Version 2.10.0 is available'), [fragen, await zeile()]);
    await t.p.evaluate(() => { P.speicher(); document.querySelector('[data-chg="pr.aus"]').click(); document.querySelector('.gr-neu')?.remove(); });
    await t.p.clock.fastForward(50 * 36e5); await t.p.waitForTimeout(200);
    ok('turned off means no more requests', fragen === 2 && await zeile() === '', fragen);
    for (const [v, was] of [['v2.1.0', 'same'], ['v2.0.9', 'older'], ['<b>9.9.9', 'nonsensical']]) {
      da = v; const vor = fragen, a = await huelle({art: 'android', system: 'android', fassung: '2.1.0'}, {netz});
      await a.p.clock.fastForward(16000); await a.p.waitForTimeout(300);
      ok(was+' version: no note', fragen === vor + 1 && !await a.p.evaluate(() => !!document.querySelector('.gr-neu')));
    }
  },
});
