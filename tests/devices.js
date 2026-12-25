/* QR code, another device, connection to GitHub, installation and the “Storage” dialog.
   Run: node tests/devices.js or only single parts: node tests/devices.js qr,paket */
const T = require('./lib'), { ok, D } = T, { GitHub, KEY, ZU } = require('./github'), fs = require('fs'), path = require('path');
const pause = (t, ms) => t.p.waitForTimeout(ms);
const E = (t, x = {}) => ({ t, st: 'offen', b: 'leben', u: 1000, ...x });

/* ==================== Our own reader for QR codes ====================
   It shares no line with js/qr.js and is first checked against published numbers below. */
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x *= 2; if (x > 255) x ^= 285; }
const syndrome = (w, np) => { const s = []; for (let i = 0; i < np; i++) { let v = 0; for (const c of w) v = c ^ (v ? EXP[(LOG[v] + i) % 255] : 0); s.push(v); } return s; };
/* Format information according to the standard, masks 0 to 7 */
const FORMAT = { L: ['111011111000100', '111001011110011', '111110110101010', '111100010011101', '110011000101111', '110001100011000', '110110001000001', '110100101110110'], M: ['101010000010010', '101000100100101', '101111001111100', '101101101001011', '100010111111001', '100000011001110', '100111110010111', '100101010100000'] };
/* [check words per block, blocks of the first kind, data in them, blocks of the second kind, data in them], copied from the standard */
const AUFBAU = {
  L: { 1: [7, 1, 19], 2: [10, 1, 34], 5: [26, 1, 108], 7: [20, 2, 78], 10: [18, 2, 68, 2, 69], 11: [20, 4, 81], 12: [24, 2, 92, 2, 93], 13: [26, 4, 107], 14: [30, 3, 115, 1, 116], 15: [22, 5, 87, 1, 88], 16: [24, 5, 98, 1, 99], 17: [28, 1, 107, 5, 108], 18: [30, 5, 120, 1, 121], 19: [28, 3, 113, 4, 114], 20: [28, 3, 107, 5, 108], 21: [28, 4, 116, 4, 117], 22: [28, 2, 111, 7, 112], 25: [26, 8, 106, 4, 107], 40: [30, 19, 118, 6, 119] },
  M: { 1: [10, 1, 16], 2: [16, 1, 28], 5: [24, 2, 43], 7: [18, 4, 31], 10: [26, 4, 43, 1, 44], 11: [30, 1, 50, 4, 51], 12: [22, 6, 36, 2, 37], 13: [22, 8, 37, 1, 38], 14: [24, 4, 40, 5, 41], 15: [24, 5, 41, 5, 42], 16: [28, 7, 45, 3, 46], 17: [28, 10, 46, 1, 47], 18: [26, 9, 43, 4, 44], 19: [26, 3, 44, 11, 45], 20: [26, 3, 41, 13, 42], 40: [28, 18, 47, 31, 48] } };
const AUSRICHT = { 1: [], 2: [6, 18], 5: [6, 30], 7: [6, 22, 38], 10: [6, 28, 50], 11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62], 14: [6, 26, 46, 66], 15: [6, 26, 48, 70], 16: [6, 26, 50, 74], 17: [6, 30, 54, 78], 18: [6, 30, 56, 82], 19: [6, 30, 58, 86], 20: [6, 34, 62, 90], 21: [6, 28, 50, 72, 94], 22: [6, 26, 50, 74, 98], 25: [6, 32, 58, 84, 110], 40: [6, 30, 58, 86, 114, 142, 170] };
const REGEL = ['(i+j)%2', 'i%2', 'j%3', '(i+j)%3', '((i/2|0)+(j/3|0))%2', '(i*j)%2+(i*j)%3', '((i*j)%2+(i*j)%3)%2', '((i+j)%2+(i*j)%3)%2'].map(f => new Function('i', 'j', `return(${f})===0`));
function lesen(M) { /* M[row][column] = 0 or 1 */
  const n = M.length, v = (n - 17) / 4;
  const form = s => { for (const st of ['L', 'M']) { const m = FORMAT[st].indexOf(s); if (m >= 0) return { st, m }; } throw Error('Format information unreadable: '+s); };
  const eins = [...[0, 1, 2, 3, 4, 5, 7, 8].map(j => M[8][j]), ...[7, 5, 4, 3, 2, 1, 0].map(i => M[i][8])].join(''), zwei = [...[1, 2, 3, 4, 5, 6, 7].map(k => M[n - k][8]), ...[8, 7, 6, 5, 4, 3, 2, 1].map(k => M[8][n - k])].join('');
  if (eins !== zwei) throw Error('The two format informations contradict each other'); if (!M[n - 8][8]) throw Error('Fixed dark module missing');
  const { st, m } = form(eins), fest = (i, j) => {
    if (i < 9 && j < 9 || i < 9 && j >= n - 8 || i >= n - 8 && j < 9 || i === 6 || j === 6) return true;
    if (v > 6 && (i < 6 && j >= n - 11 || j < 6 && i >= n - 11)) return true;
    const A = AUSRICHT[v], e = A.length - 1; return A.some((a, x) => A.some((b, y) => !(x === 0 && y === 0 || x === 0 && y === e || x === e && y === 0) && Math.abs(i - a) < 3 && Math.abs(j - b) < 3));
  };
  if (v > 6) { let s = ''; for (let k = 17; k >= 0; k--) s += M[k / 3 | 0][n - 11 + k % 3]; if (parseInt(s.slice(0, 6), 2) !== v) throw Error('Version does not match: '+s); if (v === 7 && s !== '000111110010010100') throw Error('Version information 7 deviates from the standard'); }
  const bits = []; let hoch = true;
  for (let j = n - 1; j > 0; j -= 2) { if (j === 6) j--; for (let k = 0; k < n; k++) { const i = hoch ? n - 1 - k : k; for (const c of [j, j - 1]) if (!fest(i, c)) bits.push(M[i][c] ^ (REGEL[m](i, c) ? 1 : 0)); } hoch = !hoch; }
  const W = []; for (let k = 0; k + 8 <= bits.length; k += 8) W.push(parseInt(bits.slice(k, k + 8).join(''), 2));
  const [np, a, da, b = 0, db = 0] = AUFBAU[st][v], B = [...Array(a).fill(da), ...Array(b).fill(db)].map(l => ({ l, w: [] })); let k = 0;
  for (let i = 0; i < Math.max(da, db); i++) for (const z of B) if (i < z.l) z.w.push(W[k++]); for (let i = 0; i < np; i++) for (const z of B) z.w.push(W[k++]);
  if (k !== W.length) throw Error(`Number of words does not match: ${k} instead of ${W.length}`);
  if (B.some(z => syndrome(z.w, np).some(Boolean))) throw Error('Check words do not match');
  const d = B.flatMap(z => z.w.slice(0, z.l)).map(x => x.toString(2).padStart(8, '0')).join(''); if (d.slice(0, 4) !== '0100') throw Error('No byte mode');
  const lb = v < 10 ? 8 : 16, l = parseInt(d.slice(4, 4 + lb), 2); return { v, st, m, text: Buffer.from(Array.from({ length: l }, (_, i) => parseInt(d.substr(4 + lb + i * 8, 8), 2))).toString() };
}
/* Picture → modules. Because of half pixels the outermost dots already belong to the window. Looks for the white field with the three finder marks, like a camera without tilt */
async function vomBild(p, png) {
  const M = await p.evaluate(async url => {
    const i = new Image(); i.src = url; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data, an = (x, y) => d[(y * c.width + x) * 4] < 128; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
    for (let y = 3; y < c.height - 3; y++)for (let x = 3; x < c.width - 3; x++)if (an(x, y)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    let s = 0; while (an(x0 + s, y0 + 1)) s++; const w = x1 - x0 + 1, n = Math.round((w / (s / 7) - 17) / 4) * 4 + 17, k = w / n;
    return { rand: Math.min(x0, y0, c.width - 1 - x1, c.height - 1 - y1) / k, M: Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +an(Math.floor(x0 + (j + .5) * k), Math.floor(y0 + (i + .5) * k)))) };
  }, 'data:image/png;base64,' + png.toString('base64')); return { rand: M.rand, ...lesen(M.M) };
}

/* ==================== Two devices ==================== */
const KIS = 'sk-ant-api03-TEST' + 'x'.repeat(80), KIK = { anb: 'claude', modell: {}, schluessel: { claude: KIS } };
const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15',
  android: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
  fuchsWin: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:143.0) Gecko/20100101 Firefox/143.0', fuchsLinux: 'Mozilla/5.0 (X11; Linux x86_64; rv:143.0) Gecko/20100101 Firefox/143.0'
};
let erst = null;
async function als(ua, o = {}) {
  erst = erst || await T.auf({ plan: 'leer', ansicht: 'heute' }); const handy = ['iphone', 'android'].includes(ua);
  const kontext = await erst.c.browser().newContext({ userAgent: UA[ua], viewport: handy ? { width: 390, height: 844 } : { width: 1280, height: 900 }, hasTouch: handy, isMobile: handy, locale: 'en-GB', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' });
  if (o.finger) await kontext.addInitScript(n => Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => n }), o.finger);
  return T.auf({ kontext, warte: 250, mv: false, plan: 'leer', ...o });
}
const laptop = (gh, o = {}) => T.auf({ w: 1280, h: 900, mv: false, ruhe: true, warte: 500, ansicht: 'ziele', plan: { items: { a: E('Laptop') } }, netz: gh.netz, lager: { 'kairos2-zugang': ZU, 'kairos2-ki': KIK }, ...o });
async function zeig(t, ki) {
  await t.p.evaluate(() => P.mod.geraete.oeffne('verbinden')); await t.p.waitForSelector('svg.gr-bild'); if (ki) { await t.p.check('[data-chg="gr.mit"][value=ki]'); await t.p.waitForSelector('svg.gr-bild'); }
  return { link: await t.p.inputValue('.gr-paket'), code: (await t.p.textContent('.gr-code b')).trim() };
}
const text = (t, s = 'dialog[open]:last-of-type') => t.p.evaluate(s => [...document.querySelectorAll(s)].pop()?.innerText.replace(/\s+/g, ' ') || '', s);
const fehler = t => t.p.evaluate(() => [...document.querySelectorAll('dialog[open] [data-fehler],dialog[open] p.bad')].map(e => e.textContent).filter(Boolean).join(' '));
/* The browser reports refused requests itself. Everything else remains an error. */
const sauber = (...l) => l.forEach(t => ok('no other message', t.log.every(z => /^Failed to load resource/.test(z)), t.log.filter(z => !/^Failed to load/.test(z)).slice(0, 3)));
const tippe = async (t, code) => { await t.p.fill('[name=code]', code); await t.p.click('[data-sub="gr.auf"] [type=submit]'); await t.p.waitForFunction(() => !document.querySelector('[data-sub="gr.auf"] [type=submit]')?.disabled, null, { timeout: 15000 }); };

T.teile({
  async qr() {
    /* The reader itself: published example “HELLO WORLD”, 1-M */
    const HW = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17, 196, 35, 39, 119, 235, 215, 231, 226, 93, 23];
    ok('reader: known check words are right', syndrome(HW, 10).every(x => !x)); ok('reader: one wrong word is noticed', syndrome(HW.map((x, i) => i === 3 ? x ^ 1 : x), 10).some(Boolean));
    const t = await T.auf({ plan: 'leer', ansicht: 'heute', warte: 300 });
    /* Version sizes of the standard in byte mode */
    const PL = { L: { 1: 17, 5: 106, 10: 271, 20: 858, 40: 2953 }, M: { 1: 14, 5: 84, 10: 213, 20: 666, 40: 2331 } }, ist = await t.p.evaluate(P0 => Object.fromEntries(Object.entries(P0).map(([s, o]) => [s, Object.fromEntries(Object.keys(o).map(v => [v, QR.platz(+v, s)]))])), PL);
    ok('space per version as in the standard', JSON.stringify(ist) === JSON.stringify(PL), ist);
    const satz = 'Grüße https://example.test/#koppeln='+'aB3-_9xYz'.repeat(400);
    for (const st of ['L', 'M']) for (const v of Object.keys(AUFBAU[st])) {
      const r = await t.p.evaluate(([s, st, v]) => { let l = QR.platz(v, st); while (new TextEncoder().encode(s.slice(0, l)).length > QR.platz(v, st)) l--; const q = s.slice(0, l), m = QR.matrix(q, { stufe: st }); return { q, v: m.v, maske: m.maske, M: Array.from({ length: m.n }, (_, i) => Array.from({ length: m.n }, (_, j) => +m.an(j, i))) }; }, [satz, st, +v]);
      let d; try { d = lesen(r.M); } catch (e) { d = { text: e.message }; } ok(`read ${v}-${st}`, d.text === r.q && d.v === +v && d.st === st && d.m === r.maske, d.text?.slice(0, 80));
    }
    ok('text too long', await t.p.evaluate(() => { try { QR.matrix('x'.repeat(3000)); return false; } catch (_) { return true; } }));
  },

  async hin() {/* The computer shows, the phone reads the picture */
    const gh = new GitHub(); gh.leg({ items: { a: E('Laptop') }, cap: 9 }); const a = await laptop(gh, { look: 'nacht' }); let z = await zeig(a);
    ok('no AI without the switch', !await a.p.isChecked('[value=ki]') && /Include access to the AI \(Claude\)/.test(await text(a))); const nurGit = z.link.length; z = await zeig(a, true); ok('the package gets larger with AI', z.link.length > nurGit + 90);
    for (const [breit, dsf] of [[1280, 1], [390, 2]]) { await a.p.setViewportSize({ width: breit, height: 900 }); const b = await vomBild(a.p, await a.p.locator('svg.gr-bild').screenshot()); ok(`picture readable at ${breit} pixels`, b.text === z.link && b.rand > 3.5, [b.v, b.rand]); }
    const farbe = await a.p.evaluate(() => [...document.querySelectorAll('svg.gr-bild path')].map(e => getComputedStyle(e).fill)); ok('dark on light, also in the dark look', farbe[0] === 'rgb(255, 255, 255)' && farbe[1] === 'rgb(0, 0, 0)', farbe);
    ok('token is not readable anywhere', !z.link.includes('github_pat') && !(await a.p.content()).includes(KEY) && !Buffer.from(z.link.split('koppeln=')[1], 'base64url').toString('latin1').includes('github'));
    ok('code has ten unambiguous characters', /^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/.test(z.code), z.code); const vorher = gh.log.length;

    const b = await als('android', { netz: gh.netz, ansicht: new URL(z.link).hash.slice(1), look: 'arkan' });
    ok('package gone from the address at once', !/koppeln/.test(b.p.url()), b.p.url()); ok('and from the history', await b.p.evaluate(() => history.length) <= 2);
    ok('asks for the code, no welcome in front of it', /Code from the other device/.test(await text(b)) && !await b.p.$('#anfang')); ok('no request before the code', gh.log.length === vorher);
    await tippe(b, 'AAAAA-AAAAA'); ok('wrong code', /does not match/.test(await fehler(b)), await fehler(b)); await tippe(b, 'ABC'); ok('code too short', /ten characters/.test(await fehler(b)));
    await tippe(b, ' ' + z.code.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'l').replace('-', ' ')); const s = await text(b); ok('mix-ups when typing do not count, overview appears', /mara-test\/kairos-daten, 1 entry/.test(s) && /Access to the AI: Claude/.test(s), s);
    ok('nothing saved yet', await b.p.evaluate(() => !localStorage.getItem('kairos2-zugang') && !localStorage.getItem('kairos2-ki')));
    await b.p.click('[data-sub="gr.nimm"] [type=submit]'); await b.p.waitForFunction(() => document.querySelector('#toast')?.textContent.includes('Connected'), null, { timeout: 8000 });
    const r = await b.p.evaluate(() => ({ n: P.items().map(x => x.t), cap: P.cap, look: document.documentElement.dataset.look, ki: KI.stand().bereit, zu: Store.cred.owner + '/' + Store.cred.repo, u: location.href })); ok('plan, look and AI are there', r.n[0] === 'Laptop' && r.cap === 9 && r.look === 'nacht' && r.ki && r.zu === 'mara-test/kairos-daten' && !/koppeln/.test(r.u), r);
    await b.p.evaluate(() => P.save([P.neu({ id: 'vomhandy', t: 'From the phone' })], 'Created')); await pause(b, 2800); await a.p.evaluate(() => Store.sync()); await pause(a, 700); ok('entry from the phone arrives on the computer', await a.p.evaluate(() => !!P.it('vomhandy')));
  },

  async paket() {/* Wrong, old and foreign packages, and the way without a camera */
    const gh = new GitHub(); gh.leg({ items: { a: E('Laptop') } }); const a = await laptop(gh), z = await zeig(a); const roh = z.link.split('koppeln=')[1];
    const b = await als('android', { netz: gh.netz, stumm: true, ansicht: 'ziele', plan: { items: { h: E('Only on the phone') } } });
    const mache = (o, bis) => a.p.evaluate(([o, bis]) => P.mod.geraete.packe(o, 'ABCDEFGHJK', Math.floor(Date.now() / 1000) + bis), [o, bis]);
    const nimm = async (t, paket, code) => { await t.p.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); P.mod.geraete.oeffne('koppeln'); }); await t.p.fill('[name=paket]', paket); await tippe(t, code); return fehler(t); };
    ok('nonsense', /not a complete package/.test(await nimm(b, 'hallo', z.code))); ok('cut off', /does not match|not a complete/.test(await nimm(b, roh.slice(0, -20), z.code)));
    ok('expired', /expired/.test(await nimm(b, await mache({ g: ZU }, -5), 'ABCDEFGHJK')));
    const spaeter = Buffer.from(await mache({ g: ZU }, -5), 'base64url'); spaeter.writeUInt32BE(Math.floor(Date.now() / 1000) + 9e5, 1); ok('expiry extended afterwards', /does not match/.test(await nimm(b, spaeter.toString('base64url'), 'ABCDEFGHJK')));
    const kaputt = Buffer.from(roh, 'base64url'); kaputt[60] ^= 1; ok('changed', /does not match/.test(await nimm(b, kaputt.toString('base64url'), z.code)));
    ok('invalid access is explained', /token/.test(await nimm(b, await mache({ g: { ...ZU, key: 'github_pat_FALSCH00000000000000' } }, 60), 'ABCDEFGHJK'))); ok('and changes nothing', await b.p.evaluate(() => !Store.cred && !!P.it('h') && !localStorage.getItem('kairos2-zugang')));
    ok('foreign settings are filtered', await (async () => { await nimm(b, await mache({ g: ZU, l: { look: '"><b>', mv: 1 }, f: { 'dichte.wert': { a: 1 }, unbekannt: 1, __proto__: 2 } }, 60), 'ABCDEFGHJK'); return /1 entry here and 1 entry on GitHub/.test(await text(b)); })(), await text(b));
    await b.p.click('[data-sub="gr.nimm"] [type=submit]'); await b.p.waitForFunction(() => document.querySelector('#toast')?.textContent.includes('Connected'), null, { timeout: 8000 });
    ok('merged', await b.p.evaluate(() => !!P.it('a') && !!P.it('h') && document.documentElement.dataset.look === 'nacht' && !('unbekannt' in P.S.fn))); await pause(b, 400); ok('on GitHub as well', !!gh.plan.items.h && !!gh.plan.items.a);
    /* Take only the plan from GitHub, pasted as a whole link, without “stay signed in” */
    const c = await als('android', { netz: gh.netz, ansicht: 'ziele', plan: { items: { weg: E('Old leftover') } } }); await nimm(c, ' ' + z.link + '\n', z.code); await c.p.check('[name=gr-w][value=nur]'); await c.p.uncheck('#c-keep'); await c.p.click('[data-sub="gr.nimm"] [type=submit]'); await c.p.waitForFunction(() => document.querySelector('#toast')?.textContent.includes('Connected'), null, { timeout: 8000 });
    ok('only the plan from GitHub', await c.p.evaluate(() => !!P.it('a') && !P.it('weg')) && !gh.plan.items.weg); ok('not staying signed in: nothing in permanent storage', await c.p.evaluate(() => !localStorage.getItem('kairos2-zugang') && !localStorage.getItem('kairos2-daten') && !!sessionStorage.getItem('kairos2-zugang')));
    /* A link arrives while the page is already open */
    await b.p.evaluate(l => { location.hash = '#koppeln=' + l; }, roh); await pause(b, 300); ok('link in the open page', /Code from the other device/.test(await text(b)) && !/koppeln/.test(b.p.url()));
    /* Expiry in the display */
    await a.p.evaluate(() => { const D0 = Date.now; Date.now = () => D0() + 16 * 60e3; }); await a.p.waitForFunction(() => /Expired/.test(document.querySelector('.gr-kop')?.textContent || ''), null, { timeout: 4000 }); ok('expired picture disappears', !await a.p.$('svg.gr-bild')); sauber(b);
  },

  async github() {
    const gh = new GitHub(), t = await als('fuchsLinux', { stumm: true, netz: gh.netz, ansicht: 'ziele', plan: { items: { a: E('From here') } } }); await t.p.evaluate(() => P.mod.geraete.oeffne('github'));
    const L = await t.p.$$eval('.gr-schritte a', l => l.map(a => [a.href, a.rel, a.target])), q = i => new URL(L[i][0]); ok('links open a tab of their own without a way back', L.every(l => l[1].includes('noopener') && l[2] === '_blank'));
    ok('repository filled in', q(1).pathname === '/new' && q(1).searchParams.get('name') === 'kairos-daten' && q(1).searchParams.get('visibility') === 'private');
    const s = q(2).searchParams; ok('token filled in', q(2).pathname === '/settings/personal-access-tokens/new' && s.get('contents') === 'write' && +s.get('expires_in') <= 366 && s.get('name').length <= 40, L[2][0]);
    const versuch = async (k, vor) => { vor?.(gh); await t.p.fill('#c-k', k); await t.p.click('#c-go'); await t.p.waitForFunction(() => !document.querySelector('#c-go')?.disabled); return fehler(t); };
    ok('empty', /token/.test(await versuch(''))); ok('wrong token', /token/.test(await versuch('github_pat_FALSCH00000000000000')));
    gh.schluessel[KEY].repos = []; ok('repository not selected for the token', /kairos-daten/.test(await versuch(KEY)), await fehler(t)); gh.schluessel[KEY].repos = ['kairos-daten'];
    gh.repo.private = false; ok('public repository is refused', /public/i.test(await versuch(KEY)), await fehler(t)); gh.repo.private = true; gh.aus = true; ok('without internet', /reached|internet/.test(await versuch(KEY))); gh.aus = false; ok('not connected yet after errors', await t.p.evaluate(() => !Store.cred));
    await versuch(KEY); ok('connected, name read from the token', /Connected to mara-test\/kairos-daten/.test(await text(t)) && !!gh.plan.items.a, await text(t)); await t.p.click('dialog[open] .pri'); await t.p.waitForSelector('svg.gr-bild'); ok('the next device right after that', true);
    /* Both sides have something */
    const u = await als('android', { stumm: true, netz: gh.netz, ansicht: 'ziele', plan: { items: { b: E('From the phone') } } }); await u.p.evaluate(() => P.mod.geraete.oeffne('github')); await u.p.fill('#c-k', KEY); await u.p.click('#c-go'); await u.p.waitForSelector('[data-sub="gr.los"]');
    ok('asks before it connects two plans', await u.p.evaluate(() => !Store.cred) && !gh.plan.items.b); await u.p.click('[data-sub="gr.los"] [type=submit]'); await u.p.waitForSelector('.gr-gut'); ok('merged', !!gh.plan.items.a && !!gh.plan.items.b);
    /* Expired token: the note at the top leads to the right button */
    gh.schluessel[KEY].abgelaufen = true; await u.p.keyboard.press('Escape'); await u.p.evaluate(() => Store.sync()); await u.p.waitForSelector('#ban:not([hidden])'); await u.p.click('#ban button'); ok('dialog names the error and the way out', /Enter new token/.test(await text(u, '#c-wo')), await text(u, '#c-wo'));
    const k2 = 'github_pat_NEU00000000000000000000'; gh.schluessel[k2] = { login: 'mara-test', repos: ['kairos-daten'], schreiben: true }; await u.p.click('[data-act="gr.github"].pri'); await u.p.fill('#c-k', k2); await u.p.click('#c-go'); await u.p.waitForSelector('.gr-gut'); ok('new token without asking back', await u.p.evaluate(() => Store.mode === 'ok' && document.querySelector('#ban').hidden)); sauber(t, u);
  },

  async speicher() {
    const gh = new GitHub(), t = await T.auf({ w: 1280, h: 900, mv: false, ruhe: true, ansicht: 'ziele', plan: { items: { a: E('One'), b: E('Two') } }, netz: gh.netz, lager: { 'kairos2-ki': KIK } }), p = t.p;
    await p.click('#mem'); const s = await text(t, '#cfg'); ok('says that everything is only here', /2 entries, only in this browser on this device/.test(s), s.slice(0, 200));
    ok('order', JSON.stringify(await p.$$eval('#cfg h3', l => l.map(e => e.textContent))) === JSON.stringify(['Where your plan is stored', 'Devices', 'Install as an app', 'Backup', 'More', 'This device']));
    ok('buttons large enough', await p.$$eval('#cfg button', l => l.filter(b => b.offsetParent).every(b => b.offsetHeight >= 40)));
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#c-save')]), datei = await d.path(), inhalt = fs.readFileSync(datei, 'utf8'); ok('backup without keys', JSON.parse(inhalt).items.a.t === 'One' && !/sk-ant|github_pat|schluessel/.test(inhalt) && /^chronos-kairos-backup-\d{4}-\d\d-\d\d\.json$/.test(d.suggestedFilename()));
    await p.evaluate(() => P.save([['a', null]], 'Deleted')); await p.setInputFiles('#c-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(inhalt) }); await pause(t, 200); ok('backup loaded', await p.evaluate(() => !!P.it('a')) && /2 entries loaded/.test(await text(t, '#c-sich')), await text(t, '#c-sich'));
    await p.setInputFiles('#c-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from('{"v":9}') }); await pause(t, 200); ok('foreign file', /newer version|not a ChronOS Kairos plan/.test(await text(t, '#c-sich')));
    await p.click('#c-out'); ok('removing asks back', /Your plan is only here/.test(await text(t, '#c-weg')) && await p.evaluate(() => P.items().length === 2)); await p.keyboard.press('Escape'); await p.click('#mem'); ok('the question is gone again after closing', /^Remove from this device$/.test(await p.textContent('#c-out')));
    await p.click('#c-out'); await p.click('#c-out'); await pause(t, 800); ok('plan and token are gone', await p.evaluate(() => !localStorage.getItem('kairos2-daten') && !localStorage.getItem('kairos2-ki') && !P.items().length));
    /* No window overflows sideways, not even on a small phone */
    gh.leg({ items: { a: E('One') } }); const eng = await T.auf({ w: 360, h: 700, touch: true, mv: false, ansicht: 'ziele', plan: { items: { a: E('One') } }, netz: gh.netz, lager: { 'kairos2-zugang': ZU, 'kairos2-ki': KIK } });
    for (const w of [360, 768]) for (const teil of ['sicherung', 'github', 'koppeln', 'verbinden']) { await eng.p.setViewportSize({ width: w, height: 700 }); await eng.p.evaluate(n => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); P.mod.geraete.oeffne(n); document.querySelectorAll('dialog[open] details').forEach(d => { d.open = true; }); }, teil); if (teil === 'verbinden') await eng.p.waitForSelector('svg.gr-bild'); const u = await eng.p.evaluate(() => [...document.querySelectorAll('dialog[open] .bi')].map(e => e.scrollWidth - e.clientWidth)); ok(`${teil} at ${w} without sideways overflow`, u.length && u.every(x => x <= 0), u); }
    /* Keyboard: Escape closes, the focus comes back */
    const u = await T.auf({ w: 1280, h: 900, mv: false, ansicht: 'ziele', plan: { items: { a: E('One') } } }); await u.p.focus('#mem'); await u.p.keyboard.press('Enter'); await u.p.keyboard.press('Escape'); ok('keyboard: focus returns', await u.p.evaluate(() => document.activeElement.id === 'mem' && !document.querySelector('dialog[open]')));
  },

  async installieren() {
    const app = async (ua, o) => { const t = await als(ua, { plan: { items: { a: E('x') } }, ansicht: 'ziele', ...o }); await t.p.evaluate(() => P.mod.geraete.oeffne('installieren')); return { t, s: await text(t, '#c-app') }; };
    let r = await app('iphone'); ok('iPhone', /Add to Home Screen/.test(r.s) && /own storage/.test(r.s) && /Open as Web App/.test(r.s), r.s); r = await app('mac'); ok('Mac with Safari', /Add to Dock/.test(r.s) && /own storage/.test(r.s), r.s);
    r = await app('mac', { finger: 5 }); ok('iPad pretends to be a Mac', /Home Screen/.test(r.s), r.s); r = await app('fuchsWin'); ok('Firefox on Windows', /address bar/.test(r.s)); r = await app('fuchsLinux'); ok('Firefox on Linux', /only on Windows and Android/.test(r.s));
    r = await app('android'); ok('Android without an offer', /Install app/.test(r.s));
    await r.t.p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.gerufen = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.zu = !dispatchEvent(e); }); ok('the browser’s offer is kept', await r.t.p.evaluate(() => zu) && await r.t.p.isVisible('[data-act="gr.inst"]')); await r.t.p.click('[data-act="gr.inst"]'); ok('button installs', await r.t.p.evaluate(() => gerufen === 1)); ok('no window at the start', await (async () => { const t = await als('android', { plan: { items: { a: E('x') } }, ansicht: 'ziele' }); return !await t.p.$('dialog[open]'); })());
    /* iPhone after scanning: first the app, then take the package along */
    const gh = new GitHub(); gh.leg({ items: { a: E('Laptop') } }); const a = await laptop(gh), z = await zeig(a), i = await als('iphone', { netz: gh.netz, ansicht: new URL(z.link).hash.slice(1) }), s = await text(i); ok('iPhone: note about the separate storage and package to take along', /own storage/.test(s) && /Copy package/.test(s) && /here in the browser/.test(s), s);
    /* Shortcut of the app */
    const n = await als('android', { plan: { items: { a: E('x') } }, ansicht: 'neu' }); ok('shortcut “New entry”', !/#neu/.test(n.p.url()) && !!await n.p.$('dialog[open]'), n.p.url());
    const m = JSON.parse(fs.readFileSync(path.join(T.WURZEL, 'manifest.webmanifest'), 'utf8')); ok('manifest: relative addresses, icons present', m.start_url.startsWith('./') && m.scope === './' && m.shortcuts.length === 4 && [...m.icons, ...m.shortcuts.flatMap(s => s.icons || [])].every(i => { const b = fs.readFileSync(path.join(T.WURZEL, i.src)); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}` === i.sizes; }));
  },

  async kalender() {
    const HEUTE = '2027-06-01', items = { z: E('Garden; with, comma\\backslash', { b: 'leben' }), a: E('Plan the beds', { p: 'z', e: '2027-06-20', n: 'Line one\nLine two' }), g: E('Get and label the jars and baskets for the big harvest festival in the community garden by the Mühlbach river 🌾', { p: 'z', e: '2027-07-01', pd: '2027-06-18', pt: '23:30', h: 1.5 }), alt: E('Past', { p: 'z', e: '2027-01-01' }) };
    const t = await T.auf({ w: 1280, h: 900, mv: false, ruhe: true, ansicht: 'google', plan: { items }, jetzt: HEUTE + 'T10:00:00' }), roh = await t.p.evaluate(() => P.ics.datei()), B = s => Buffer.byteLength(s);
    ok('calendar: line endings and line length', roh.endsWith('\r\n') && !/[^\r]\n|\r[^\n]/.test(roh) && roh.split('\r\n').every(z => B(z) <= 75)); const Z = roh.replace(/\r\n[ \t]/g, '').trim().split('\r\n'), offen = [], ev = []; let e = null, heil = true;
    for (const z of Z) { const [, k, v] = z.match(/^([A-Z-]+)(?:;[^:]*)?:(.*)$/) || (heil = false, []); if (k === 'BEGIN') { offen.push(v); if (v === 'VEVENT') ev.push(e = {}); } else if (k === 'END') heil = heil && offen.pop() === v; else if (e && offen.at(-1) === 'VEVENT') e[k] = v; }
    ok('calendar: structure is right', heil && !offen.length && Z[0] === 'BEGIN:VCALENDAR' && Z.includes('VERSION:2.0') && Z.filter(z => z.startsWith('PRODID')).length === 1);
    ok('calendar: required fields, end after start, unique ids', ev.length >= 3 && ev.every(x => x.UID && /^\d{8}T\d{6}Z$/.test(x.DTSTAMP) && x.DTSTART < x.DTEND) && new Set(ev.map(x => x.UID)).size === ev.length, ev);
    const klar = s => s.replace(/\\n/g, '\n').replace(/\\([\\,;])/g, '$1'); ok('calendar: text arrives unchanged', klar(ev.find(x => x.UID.startsWith('g@')).SUMMARY) === items.g.t && klar(ev.find(x => x.UID.startsWith('a@')).DESCRIPTION) === items.z.t + '\n' + items.a.n);
    const frist = ev.find(x => x.UID.startsWith('a@')), plan = ev.find(x => x.UID.startsWith('g-plan')); ok('calendar: deadline all day and not “busy”, planned time past midnight', frist.DTSTART === '20270620' && frist.DTEND === '20270621' && frist.TRANSP === 'TRANSPARENT' && plan.DTSTART === '20270618T233000' && plan.DTEND === '20270619T010000', [frist, plan]); ok('calendar: past items stay out', !roh.includes('Past'));
    const L = await t.p.$$eval('#view a.b', l => l.map(a => [a.href, a.rel])), q = L.map(l => new URL(l[0]).searchParams); ok('Google: one link per step, sorted by day', L.length === 2 && L.every(l => l[0].startsWith('https://calendar.google.com/calendar/render?') && /noopener/.test(l[1])), L); ok('Google: times', q[0].get('dates') === '20270618T233000/20270619T010000' && q[0].get('ctz') === 'Europe/Berlin' && q[1].get('dates') === '20270620/20270621' && q[0].get('text') === items.g.t && /Due by/.test(q[0].get('details')), q.map(String)); ok('Google: page names no connection that does not exist', !/claude|sync|connect/i.test(await t.p.textContent('#view'))); await t.bild('d-google-1280');
  },
});
