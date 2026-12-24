/* QR-Code, weiteres Gerät, Verbindung mit GitHub, Installation und der Dialog „Speicher“.
   Aufruf: node tests/geraete.js oder nur einzelne Teile: node tests/geraete.js qr,paket */
const T = require('./lib'), { ok, D } = T, { GitHub, KEY, ZU } = require('./github'), fs = require('fs'), path = require('path');
const pause = (t, ms) => t.p.waitForTimeout(ms);
const E = (t, x = {}) => ({ t, st: 'offen', b: 'leben', u: 1000, ...x });

/* ==================== Ein eigener Leser für QR-Codes ====================
   Er teilt keine Zeile mit js/qr.js und wird unten zuerst an veröffentlichten Zahlen geprüft. */
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x *= 2; if (x > 255) x ^= 285; }
const syndrome = (w, np) => { const s = []; for (let i = 0; i < np; i++) { let v = 0; for (const c of w) v = c ^ (v ? EXP[(LOG[v] + i) % 255] : 0); s.push(v); } return s; };
/* Formatangaben laut Norm, Maske 0 bis 7 */
const FORMAT = { L: ['111011111000100', '111001011110011', '111110110101010', '111100010011101', '110011000101111', '110001100011000', '110110001000001', '110100101110110'], M: ['101010000010010', '101000100100101', '101111001111100', '101101101001011', '100010111111001', '100000011001110', '100111110010111', '100101010100000'] };
/* [Prüfwörter je Block, Blöcke der ersten Art, Daten darin, Blöcke der zweiten Art, Daten darin], aus der Norm abgeschrieben */
const AUFBAU = {
  L: { 1: [7, 1, 19], 2: [10, 1, 34], 5: [26, 1, 108], 7: [20, 2, 78], 10: [18, 2, 68, 2, 69], 11: [20, 4, 81], 12: [24, 2, 92, 2, 93], 13: [26, 4, 107], 14: [30, 3, 115, 1, 116], 15: [22, 5, 87, 1, 88], 16: [24, 5, 98, 1, 99], 17: [28, 1, 107, 5, 108], 18: [30, 5, 120, 1, 121], 19: [28, 3, 113, 4, 114], 20: [28, 3, 107, 5, 108], 21: [28, 4, 116, 4, 117], 22: [28, 2, 111, 7, 112], 25: [26, 8, 106, 4, 107], 40: [30, 19, 118, 6, 119] },
  M: { 1: [10, 1, 16], 2: [16, 1, 28], 5: [24, 2, 43], 7: [18, 4, 31], 10: [26, 4, 43, 1, 44], 11: [30, 1, 50, 4, 51], 12: [22, 6, 36, 2, 37], 13: [22, 8, 37, 1, 38], 14: [24, 4, 40, 5, 41], 15: [24, 5, 41, 5, 42], 16: [28, 7, 45, 3, 46], 17: [28, 10, 46, 1, 47], 18: [26, 9, 43, 4, 44], 19: [26, 3, 44, 11, 45], 20: [26, 3, 41, 13, 42], 40: [28, 18, 47, 31, 48] } };
const AUSRICHT = { 1: [], 2: [6, 18], 5: [6, 30], 7: [6, 22, 38], 10: [6, 28, 50], 11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62], 14: [6, 26, 46, 66], 15: [6, 26, 48, 70], 16: [6, 26, 50, 74], 17: [6, 30, 54, 78], 18: [6, 30, 56, 82], 19: [6, 30, 58, 86], 20: [6, 34, 62, 90], 21: [6, 28, 50, 72, 94], 22: [6, 26, 50, 74, 98], 25: [6, 32, 58, 84, 110], 40: [6, 30, 58, 86, 114, 142, 170] };
const REGEL = ['(i+j)%2', 'i%2', 'j%3', '(i+j)%3', '((i/2|0)+(j/3|0))%2', '(i*j)%2+(i*j)%3', '((i*j)%2+(i*j)%3)%2', '((i+j)%2+(i*j)%3)%2'].map(f => new Function('i', 'j', `return(${f})===0`));
function lesen(M) { /* M[zeile][spalte] = 0 oder 1 */
  const n = M.length, v = (n - 17) / 4;
  const form = s => { for (const st of ['L', 'M']) { const m = FORMAT[st].indexOf(s); if (m >= 0) return { st, m }; } throw Error('Formatangabe unlesbar: ' + s); };
  const eins = [...[0, 1, 2, 3, 4, 5, 7, 8].map(j => M[8][j]), ...[7, 5, 4, 3, 2, 1, 0].map(i => M[i][8])].join(''), zwei = [...[1, 2, 3, 4, 5, 6, 7].map(k => M[n - k][8]), ...[8, 7, 6, 5, 4, 3, 2, 1].map(k => M[8][n - k])].join('');
  if (eins !== zwei) throw Error('Die beiden Formatangaben widersprechen sich'); if (!M[n - 8][8]) throw Error('Festes dunkles Modul fehlt');
  const { st, m } = form(eins), fest = (i, j) => {
    if (i < 9 && j < 9 || i < 9 && j >= n - 8 || i >= n - 8 && j < 9 || i === 6 || j === 6) return true;
    if (v > 6 && (i < 6 && j >= n - 11 || j < 6 && i >= n - 11)) return true;
    const A = AUSRICHT[v], e = A.length - 1; return A.some((a, x) => A.some((b, y) => !(x === 0 && y === 0 || x === 0 && y === e || x === e && y === 0) && Math.abs(i - a) < 3 && Math.abs(j - b) < 3));
  };
  if (v > 6) { let s = ''; for (let k = 17; k >= 0; k--) s += M[k / 3 | 0][n - 11 + k % 3]; if (parseInt(s.slice(0, 6), 2) !== v) throw Error('Fassung stimmt nicht: ' + s); if (v === 7 && s !== '000111110010010100') throw Error('Fassungsangabe 7 weicht von der Norm ab'); }
  const bits = []; let hoch = true;
  for (let j = n - 1; j > 0; j -= 2) { if (j === 6) j--; for (let k = 0; k < n; k++) { const i = hoch ? n - 1 - k : k; for (const c of [j, j - 1]) if (!fest(i, c)) bits.push(M[i][c] ^ (REGEL[m](i, c) ? 1 : 0)); } hoch = !hoch; }
  const W = []; for (let k = 0; k + 8 <= bits.length; k += 8) W.push(parseInt(bits.slice(k, k + 8).join(''), 2));
  const [np, a, da, b = 0, db = 0] = AUFBAU[st][v], B = [...Array(a).fill(da), ...Array(b).fill(db)].map(l => ({ l, w: [] })); let k = 0;
  for (let i = 0; i < Math.max(da, db); i++) for (const z of B) if (i < z.l) z.w.push(W[k++]); for (let i = 0; i < np; i++) for (const z of B) z.w.push(W[k++]);
  if (k !== W.length) throw Error(`Zahl der Wörter passt nicht: ${k} statt ${W.length}`);
  if (B.some(z => syndrome(z.w, np).some(Boolean))) throw Error('Prüfwörter stimmen nicht');
  const d = B.flatMap(z => z.w.slice(0, z.l)).map(x => x.toString(2).padStart(8, '0')).join(''); if (d.slice(0, 4) !== '0100') throw Error('Kein Bytemodus');
  const lb = v < 10 ? 8 : 16, l = parseInt(d.slice(4, 4 + lb), 2); return { v, st, m, text: Buffer.from(Array.from({ length: l }, (_, i) => parseInt(d.substr(4 + lb + i * 8, 8), 2))).toString() };
}
/* Bild → Module. Die äußersten Punkte gehören wegen halber Bildpunkte schon zum Fenster. Sucht das weiße Feld mit den drei Suchzeichen, wie eine Kamera ohne Schräglage */
async function vomBild(p, png) {
  const M = await p.evaluate(async url => {
    const i = new Image(); i.src = url; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data, an = (x, y) => d[(y * c.width + x) * 4] < 128; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
    for (let y = 3; y < c.height - 3; y++)for (let x = 3; x < c.width - 3; x++)if (an(x, y)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    let s = 0; while (an(x0 + s, y0 + 1)) s++; const w = x1 - x0 + 1, n = Math.round((w / (s / 7) - 17) / 4) * 4 + 17, k = w / n;
    return { rand: Math.min(x0, y0, c.width - 1 - x1, c.height - 1 - y1) / k, M: Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +an(Math.floor(x0 + (j + .5) * k), Math.floor(y0 + (i + .5) * k)))) };
  }, 'data:image/png;base64,' + png.toString('base64')); return { rand: M.rand, ...lesen(M.M) };
}

/* ==================== Zwei Geräte ==================== */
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
  const kontext = await erst.c.browser().newContext({ userAgent: UA[ua], viewport: handy ? { width: 390, height: 844 } : { width: 1280, height: 900 }, hasTouch: handy, isMobile: handy, locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: 'block' });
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
/* Abgelehnte Anfragen meldet der Browser selbst. Alles andere bleibt ein Fehler. */
const sauber = (...l) => l.forEach(t => ok('sonst keine Meldung', t.log.every(z => /^Failed to load resource/.test(z)), t.log.filter(z => !/^Failed to load/.test(z)).slice(0, 3)));
const tippe = async (t, code) => { await t.p.fill('[name=code]', code); await t.p.click('[data-sub="gr.auf"] [type=submit]'); await t.p.waitForFunction(() => !document.querySelector('[data-sub="gr.auf"] [type=submit]')?.disabled, null, { timeout: 15000 }); };

T.teile({
  async qr() {
    /* Der Leser selbst: veröffentlichtes Beispiel „HELLO WORLD“, 1-M */
    const HW = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17, 196, 35, 39, 119, 235, 215, 231, 226, 93, 23];
    ok('Leser: bekannte Prüfwörter stimmen', syndrome(HW, 10).every(x => !x)); ok('Leser: ein falsches Wort fällt auf', syndrome(HW.map((x, i) => i === 3 ? x ^ 1 : x), 10).some(Boolean));
    const t = await T.auf({ plan: 'leer', ansicht: 'heute', warte: 300 });
    /* Fassungsgrößen der Norm im Bytemodus */
    const PL = { L: { 1: 17, 5: 106, 10: 271, 20: 858, 40: 2953 }, M: { 1: 14, 5: 84, 10: 213, 20: 666, 40: 2331 } }, ist = await t.p.evaluate(P0 => Object.fromEntries(Object.entries(P0).map(([s, o]) => [s, Object.fromEntries(Object.keys(o).map(v => [v, QR.platz(+v, s)]))])), PL);
    ok('Platz je Fassung wie in der Norm', JSON.stringify(ist) === JSON.stringify(PL), ist);
    const satz = 'Grüße https://beispiel.test/#koppeln=' + 'aB3-_9xYz'.repeat(400);
    for (const st of ['L', 'M']) for (const v of Object.keys(AUFBAU[st])) {
      const r = await t.p.evaluate(([s, st, v]) => { let l = QR.platz(v, st); while (new TextEncoder().encode(s.slice(0, l)).length > QR.platz(v, st)) l--; const q = s.slice(0, l), m = QR.matrix(q, { stufe: st }); return { q, v: m.v, maske: m.maske, M: Array.from({ length: m.n }, (_, i) => Array.from({ length: m.n }, (_, j) => +m.an(j, i))) }; }, [satz, st, +v]);
      let d; try { d = lesen(r.M); } catch (e) { d = { text: e.message }; } ok(`gelesen ${v}-${st}`, d.text === r.q && d.v === +v && d.st === st && d.m === r.maske, d.text?.slice(0, 80));
    }
    ok('zu langer Text', await t.p.evaluate(() => { try { QR.matrix('x'.repeat(3000)); return false; } catch (_) { return true; } }));
  },

  async hin() {/* Rechner zeigt, Handy liest das Bild */
    const gh = new GitHub(); gh.leg({ items: { a: E('Laptop') }, cap: 9 }); const a = await laptop(gh, { look: 'nacht' }); let z = await zeig(a);
    ok('ohne Schalter keine KI', !await a.p.isChecked('[value=ki]') && /Zugang zur KI mitgeben \(Claude\)/.test(await text(a))); const nurGit = z.link.length; z = await zeig(a, true); ok('mit KI wird das Paket größer', z.link.length > nurGit + 90);
    for (const [breit, dsf] of [[1280, 1], [390, 2]]) { await a.p.setViewportSize({ width: breit, height: 900 }); const b = await vomBild(a.p, await a.p.locator('svg.gr-bild').screenshot()); ok(`Bild lesbar bei ${breit} Punkten`, b.text === z.link && b.rand > 3.5, [b.v, b.rand]); }
    const farbe = await a.p.evaluate(() => [...document.querySelectorAll('svg.gr-bild path')].map(e => getComputedStyle(e).fill)); ok('dunkel auf hell, auch im dunklen Look', farbe[0] === 'rgb(255, 255, 255)' && farbe[1] === 'rgb(0, 0, 0)', farbe);
    ok('Schlüssel steht nirgends lesbar', !z.link.includes('github_pat') && !(await a.p.content()).includes(KEY) && !Buffer.from(z.link.split('koppeln=')[1], 'base64url').toString('latin1').includes('github'));
    ok('Code hat zehn eindeutige Zeichen', /^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/.test(z.code), z.code); const vorher = gh.log.length;

    const b = await als('android', { netz: gh.netz, ansicht: new URL(z.link).hash.slice(1), look: 'arkan' });
    ok('Paket sofort aus der Adresse', !/koppeln/.test(b.p.url()), b.p.url()); ok('und aus dem Verlauf', await b.p.evaluate(() => history.length) <= 2);
    ok('fragt nach dem Code, ohne Begrüßung davor', /Code vom anderen Gerät/.test(await text(b)) && !await b.p.$('#anfang')); ok('vor dem Code keine Anfrage', gh.log.length === vorher);
    await tippe(b, 'AAAAA-AAAAA'); ok('falscher Code', /passt nicht/.test(await fehler(b)), await fehler(b)); await tippe(b, 'ABC'); ok('zu kurzer Code', /zehn Zeichen/.test(await fehler(b)));
    await tippe(b, ' ' + z.code.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'l').replace('-', ' ')); const s = await text(b); ok('Verwechslungen beim Tippen zählen nicht, Übersicht erscheint', /mara-test\/kairos-daten, 1 Eintrag/.test(s) && /Zugang zur KI: Claude/.test(s), s);
    ok('noch nichts gespeichert', await b.p.evaluate(() => !localStorage.getItem('kairos2-zugang') && !localStorage.getItem('kairos2-ki')));
    await b.p.click('[data-sub="gr.nimm"] [type=submit]'); await b.p.waitForFunction(() => document.querySelector('#toast')?.textContent.includes('Verbunden'), null, { timeout: 8000 });
    const r = await b.p.evaluate(() => ({ n: P.items().map(x => x.t), cap: P.cap, look: document.documentElement.dataset.look, ki: KI.stand().bereit, zu: Store.cred.owner + '/' + Store.cred.repo, u: location.href })); ok('Plan, Look und KI sind da', r.n[0] === 'Laptop' && r.cap === 9 && r.look === 'nacht' && r.ki && r.zu === 'mara-test/kairos-daten' && !/koppeln/.test(r.u), r);
    await b.p.evaluate(() => P.save([P.neu({ id: 'vomhandy', t: 'Vom Handy' })], 'Angelegt')); await pause(b, 2800); await a.p.evaluate(() => Store.sync()); await pause(a, 700); ok('Eintrag vom Handy kommt am Rechner an', await a.p.evaluate(() => !!P.it('vomhandy')));
  },

  async paket() {/* Falsche, alte und fremde Pakete, und der Weg ohne Kamera */
    const gh = new GitHub(); gh.leg({ items: { a: E('Laptop') } }); const a = await laptop(gh), z = await zeig(a); const roh = z.link.split('koppeln=')[1];
    const b = await als('android', { netz: gh.netz, stumm: true, ansicht: 'ziele', plan: { items: { h: E('Nur am Handy') } } });
    const mache = (o, bis) => a.p.evaluate(([o, bis]) => P.mod.geraete.packe(o, 'ABCDEFGHJK', Math.floor(Date.now() / 1000) + bis), [o, bis]);
    const nimm = async (t, paket, code) => { await t.p.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); P.mod.geraete.oeffne('koppeln'); }); await t.p.fill('[name=paket]', paket); await tippe(t, code); return fehler(t); };
    ok('Unsinn', /kein vollständiges Paket/.test(await nimm(b, 'hallo', z.code))); ok('abgeschnitten', /passt nicht|kein vollständiges/.test(await nimm(b, roh.slice(0, -20), z.code)));
    ok('abgelaufen', /abgelaufen/.test(await nimm(b, await mache({ g: ZU }, -5), 'ABCDEFGHJK')));
    const spaeter = Buffer.from(await mache({ g: ZU }, -5), 'base64url'); spaeter.writeUInt32BE(Math.floor(Date.now() / 1000) + 9e5, 1); ok('Ablauf nachträglich verlängert', /passt nicht/.test(await nimm(b, spaeter.toString('base64url'), 'ABCDEFGHJK')));
    const kaputt = Buffer.from(roh, 'base64url'); kaputt[60] ^= 1; ok('verändert', /passt nicht/.test(await nimm(b, kaputt.toString('base64url'), z.code)));
    ok('ungültiger Zugang wird erklärt', /Schlüssel/.test(await nimm(b, await mache({ g: { ...ZU, key: 'github_pat_FALSCH00000000000000' } }, 60), 'ABCDEFGHJK'))); ok('und ändert nichts', await b.p.evaluate(() => !Store.cred && !!P.it('h') && !localStorage.getItem('kairos2-zugang')));
    ok('fremde Einstellungen werden gesiebt', await (async () => { await nimm(b, await mache({ g: ZU, l: { look: '"><b>', mv: 1 }, f: { 'dichte.wert': { a: 1 }, unbekannt: 1, __proto__: 2 } }, 60), 'ABCDEFGHJK'); return /1 Eintrag, auf GitHub 1 Eintrag/.test(await text(b)); })(), await text(b));
    await b.p.click('[data-sub="gr.nimm"] [type=submit]'); await b.p.waitForFunction(() => document.querySelector('#toast')?.textContent.includes('Verbunden'), null, { timeout: 8000 });
    ok('zusammengeführt', await b.p.evaluate(() => !!P.it('a') && !!P.it('h') && document.documentElement.dataset.look === 'arkan' && !('unbekannt' in P.S.fn))); await pause(b, 400); ok('auch auf GitHub', !!gh.plan.items.h && !!gh.plan.items.a);
    /* Nur den Plan von GitHub nehmen, als ganzer Link eingefügt, ohne „angemeldet bleiben“ */
    const c = await als('android', { netz: gh.netz, ansicht: 'ziele', plan: { items: { weg: E('Alter Rest') } } }); await nimm(c, ' ' + z.link + '\n', z.code); await c.p.check('[name=gr-w][value=nur]'); await c.p.uncheck('#c-keep'); await c.p.click('[data-sub="gr.nimm"] [type=submit]'); await c.p.waitForFunction(() => document.querySelector('#toast')?.textContent.includes('Verbunden'), null, { timeout: 8000 });
    ok('nur der Plan von GitHub', await c.p.evaluate(() => !!P.it('a') && !P.it('weg')) && !gh.plan.items.weg); ok('nicht angemeldet bleiben: nichts im dauerhaften Speicher', await c.p.evaluate(() => !localStorage.getItem('kairos2-zugang') && !localStorage.getItem('kairos2-daten') && !!sessionStorage.getItem('kairos2-zugang')));
    /* Link kommt an, während die Seite schon offen ist */
    await b.p.evaluate(l => { location.hash = '#koppeln=' + l; }, roh); await pause(b, 300); ok('Link in der offenen Seite', /Code vom anderen Gerät/.test(await text(b)) && !/koppeln/.test(b.p.url()));
    /* Ablauf in der Anzeige */
    await a.p.evaluate(() => { const D0 = Date.now; Date.now = () => D0() + 16 * 60e3; }); await a.p.waitForFunction(() => /Abgelaufen/.test(document.querySelector('.gr-kop')?.textContent || ''), null, { timeout: 4000 }); ok('abgelaufenes Bild verschwindet', !await a.p.$('svg.gr-bild')); sauber(b);
  },

  async github() {
    const gh = new GitHub(), t = await als('fuchsLinux', { stumm: true, netz: gh.netz, ansicht: 'ziele', plan: { items: { a: E('Von hier') } } }); await t.p.evaluate(() => P.mod.geraete.oeffne('github'));
    const L = await t.p.$$eval('.gr-schritte a', l => l.map(a => [a.href, a.rel, a.target])), q = i => new URL(L[i][0]); ok('Links öffnen einen eigenen Tab ohne Rückweg', L.every(l => l[1].includes('noopener') && l[2] === '_blank'));
    ok('Repository vorausgefüllt', q(1).pathname === '/new' && q(1).searchParams.get('name') === 'kairos-daten' && q(1).searchParams.get('visibility') === 'private');
    const s = q(2).searchParams; ok('Schlüssel vorausgefüllt', q(2).pathname === '/settings/personal-access-tokens/new' && s.get('contents') === 'write' && +s.get('expires_in') <= 366 && s.get('name').length <= 40, L[2][0]);
    const versuch = async (k, vor) => { vor?.(gh); await t.p.fill('#c-k', k); await t.p.click('#c-go'); await t.p.waitForFunction(() => !document.querySelector('#c-go')?.disabled); return fehler(t); };
    ok('leer', /Schlüssel/.test(await versuch(''))); ok('falscher Schlüssel', /Schlüssel/.test(await versuch('github_pat_FALSCH00000000000000')));
    gh.schluessel[KEY].repos = []; ok('Repository beim Schlüssel nicht gewählt', /kairos-daten/.test(await versuch(KEY)), await fehler(t)); gh.schluessel[KEY].repos = ['kairos-daten'];
    gh.repo.private = false; ok('öffentliches Repository wird abgelehnt', /öffentlich/i.test(await versuch(KEY)), await fehler(t)); gh.repo.private = true; gh.aus = true; ok('ohne Netz', /erreichbar|Internet/.test(await versuch(KEY))); gh.aus = false; ok('nach Fehlern noch nicht verbunden', await t.p.evaluate(() => !Store.cred));
    await versuch(KEY); ok('verbunden, Name aus dem Schlüssel gelesen', /Verbunden mit mara-test\/kairos-daten/.test(await text(t)) && !!gh.plan.items.a, await text(t)); await t.p.click('dialog[open] .pri'); await t.p.waitForSelector('svg.gr-bild'); ok('danach gleich das nächste Gerät', true);
    /* Beide Seiten haben etwas */
    const u = await als('android', { stumm: true, netz: gh.netz, ansicht: 'ziele', plan: { items: { b: E('Vom Handy') } } }); await u.p.evaluate(() => P.mod.geraete.oeffne('github')); await u.p.fill('#c-k', KEY); await u.p.click('#c-go'); await u.p.waitForSelector('[data-sub="gr.los"]');
    ok('fragt, bevor er zwei Pläne verbindet', await u.p.evaluate(() => !Store.cred) && !gh.plan.items.b); await u.p.click('[data-sub="gr.los"] [type=submit]'); await u.p.waitForSelector('.gr-gut'); ok('zusammengeführt', !!gh.plan.items.a && !!gh.plan.items.b);
    /* Abgelaufener Schlüssel: Hinweis oben führt zum richtigen Knopf */
    gh.schluessel[KEY].abgelaufen = true; await u.p.keyboard.press('Escape'); await u.p.evaluate(() => Store.sync()); await u.p.waitForSelector('#ban:not([hidden])'); await u.p.click('#ban button'); ok('Dialog nennt den Fehler und den Ausweg', /Neuen Schlüssel eintragen/.test(await text(u, '#c-wo')), await text(u, '#c-wo'));
    const k2 = 'github_pat_NEU00000000000000000000'; gh.schluessel[k2] = { login: 'mara-test', repos: ['kairos-daten'], schreiben: true }; await u.p.click('[data-act="gr.github"].pri'); await u.p.fill('#c-k', k2); await u.p.click('#c-go'); await u.p.waitForSelector('.gr-gut'); ok('neuer Schlüssel ohne Rückfrage', await u.p.evaluate(() => Store.mode === 'ok' && document.querySelector('#ban').hidden)); sauber(t, u);
  },

  async speicher() {
    const gh = new GitHub(), t = await T.auf({ w: 1280, h: 900, mv: false, ruhe: true, ansicht: 'ziele', plan: { items: { a: E('Eins'), b: E('Zwei') } }, netz: gh.netz, lager: { 'kairos2-ki': KIK } }), p = t.p;
    await p.click('#mem'); const s = await text(t, '#cfg'); ok('sagt, dass alles nur hier liegt', /2 Einträge, nur in diesem Browser auf diesem Gerät/.test(s), s.slice(0, 200));
    ok('Reihenfolge', JSON.stringify(await p.$$eval('#cfg h3', l => l.map(e => e.textContent))) === JSON.stringify(['Wo dein Plan liegt', 'Geräte', 'Als App installieren', 'Sicherung', 'Mehr', 'Dieses Gerät']));
    ok('Knöpfe groß genug', await p.$$eval('#cfg button', l => l.filter(b => b.offsetParent).every(b => b.offsetHeight >= 40)));
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#c-save')]), datei = await d.path(), inhalt = fs.readFileSync(datei, 'utf8'); ok('Sicherung ohne Schlüssel', JSON.parse(inhalt).items.a.t === 'Eins' && !/sk-ant|github_pat|schluessel/.test(inhalt) && /^chronos-kairos-sicherung-\d{4}-\d\d-\d\d\.json$/.test(d.suggestedFilename()));
    await p.evaluate(() => P.save([['a', null]], 'Gelöscht')); await p.setInputFiles('#c-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(inhalt) }); await pause(t, 200); ok('Sicherung geladen', await p.evaluate(() => !!P.it('a')) && /2 Einträgen? geladen/.test(await text(t, '#c-sich')), await text(t, '#c-sich'));
    await p.setInputFiles('#c-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from('{"v":9}') }); await pause(t, 200); ok('fremde Datei', /neueren Fassung|kein Plan/.test(await text(t, '#c-sich')));
    await p.click('#c-out'); ok('Entfernen fragt nach', /Dein Plan liegt nur hier/.test(await text(t, '#c-weg')) && await p.evaluate(() => P.items().length === 2)); await p.keyboard.press('Escape'); await p.click('#mem'); ok('Rückfrage ist nach dem Schließen wieder weg', /^Von diesem Gerät entfernen$/.test(await p.textContent('#c-out')));
    await p.click('#c-out'); await p.click('#c-out'); await pause(t, 800); ok('Plan und Schlüssel sind weg', await p.evaluate(() => !localStorage.getItem('kairos2-daten') && !localStorage.getItem('kairos2-ki') && !P.items().length));
    /* Kein Fenster läuft seitlich über, auch nicht am kleinen Handy */
    gh.leg({ items: { a: E('Eins') } }); const eng = await T.auf({ w: 360, h: 700, touch: true, mv: false, ansicht: 'ziele', plan: { items: { a: E('Eins') } }, netz: gh.netz, lager: { 'kairos2-zugang': ZU, 'kairos2-ki': KIK } });
    for (const w of [360, 768]) for (const teil of ['sicherung', 'github', 'koppeln', 'verbinden']) { await eng.p.setViewportSize({ width: w, height: 700 }); await eng.p.evaluate(n => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); P.mod.geraete.oeffne(n); document.querySelectorAll('dialog[open] details').forEach(d => { d.open = true; }); }, teil); if (teil === 'verbinden') await eng.p.waitForSelector('svg.gr-bild'); const u = await eng.p.evaluate(() => [...document.querySelectorAll('dialog[open] .bi')].map(e => e.scrollWidth - e.clientWidth)); ok(`${teil} bei ${w} ohne seitlichen Überlauf`, u.length && u.every(x => x <= 0), u); }
    /* Tastatur: Escape schließt, Fokus kommt zurück */
    const u = await T.auf({ w: 1280, h: 900, mv: false, ansicht: 'ziele', plan: { items: { a: E('Eins') } } }); await u.p.focus('#mem'); await u.p.keyboard.press('Enter'); await u.p.keyboard.press('Escape'); ok('Tastatur: Fokus kehrt zurück', await u.p.evaluate(() => document.activeElement.id === 'mem' && !document.querySelector('dialog[open]')));
  },

  async installieren() {
    const app = async (ua, o) => { const t = await als(ua, { plan: { items: { a: E('x') } }, ansicht: 'ziele', ...o }); await t.p.evaluate(() => P.mod.geraete.oeffne('installieren')); return { t, s: await text(t, '#c-app') }; };
    let r = await app('iphone'); ok('iPhone', /Zum Home-Bildschirm/.test(r.s) && /eigenen Speicher/.test(r.s) && /Als Web-App öffnen/.test(r.s), r.s); r = await app('mac'); ok('Mac mit Safari', /Zum Dock hinzufügen/.test(r.s) && /eigenen Speicher/.test(r.s), r.s);
    r = await app('mac', { finger: 5 }); ok('iPad gibt sich als Mac aus', /Home-Bildschirm/.test(r.s), r.s); r = await app('fuchsWin'); ok('Firefox unter Windows', /Adresszeile/.test(r.s)); r = await app('fuchsLinux'); ok('Firefox unter Linux', /nur unter Windows und Android/.test(r.s));
    r = await app('android'); ok('Android ohne Angebot', /App installieren/.test(r.s));
    await r.t.p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.gerufen = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.zu = !dispatchEvent(e); }); ok('Angebot des Browsers wird aufgehoben', await r.t.p.evaluate(() => zu) && await r.t.p.isVisible('[data-act="gr.inst"]')); await r.t.p.click('[data-act="gr.inst"]'); ok('Knopf installiert', await r.t.p.evaluate(() => gerufen === 1)); ok('kein Fenster beim Start', await (async () => { const t = await als('android', { plan: { items: { a: E('x') } }, ansicht: 'ziele' }); return !await t.p.$('dialog[open]'); })());
    /* iPhone nach dem Scannen: zuerst die App, dann das Paket mitnehmen */
    const gh = new GitHub(); gh.leg({ items: { a: E('Laptop') } }); const a = await laptop(gh), z = await zeig(a), i = await als('iphone', { netz: gh.netz, ansicht: new URL(z.link).hash.slice(1) }), s = await text(i); ok('iPhone: Hinweis auf den eigenen Speicher und Paket zum Mitnehmen', /eigenen Speicher/.test(s) && /Paket kopieren/.test(s) && /hier im Browser/.test(s), s);
    /* Kurzbefehl der App */
    const n = await als('android', { plan: { items: { a: E('x') } }, ansicht: 'neu' }); ok('Kurzbefehl „Neuer Eintrag“', !/#neu/.test(n.p.url()) && !!await n.p.$('dialog[open]'), n.p.url());
    const m = JSON.parse(fs.readFileSync(path.join(T.WURZEL, 'manifest.webmanifest'), 'utf8')); ok('Manifest: relative Adressen, Symbole vorhanden', m.start_url.startsWith('./') && m.scope === './' && m.shortcuts.length === 4 && [...m.icons, ...m.shortcuts.flatMap(s => s.icons || [])].every(i => { const b = fs.readFileSync(path.join(T.WURZEL, i.src)); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}` === i.sizes; }));
  },

  async kalender() {
    const HEUTE = '2027-06-01', items = { z: E('Garten; mit, Komma\\Strich', { b: 'leben' }), a: E('Beete planen', { p: 'z', e: '2027-06-20', n: 'Zeile eins\nZeile zwei' }), g: E('Ähren und Körbe für das große Erntefest im Gemeinschaftsgarten am Mühlbach besorgen und beschriften 🌾', { p: 'z', e: '2027-07-01', pd: '2027-06-18', pt: '23:30', h: 1.5 }), alt: E('Vorbei', { p: 'z', e: '2027-01-01' }) };
    const t = await T.auf({ w: 1280, h: 900, mv: false, ruhe: true, ansicht: 'google', plan: { items }, jetzt: HEUTE + 'T10:00:00' }), roh = await t.p.evaluate(() => P.ics.datei()), B = s => Buffer.byteLength(s);
    ok('Kalender: Zeilenenden und Zeilenlänge', roh.endsWith('\r\n') && !/[^\r]\n|\r[^\n]/.test(roh) && roh.split('\r\n').every(z => B(z) <= 75)); const Z = roh.replace(/\r\n[ \t]/g, '').trim().split('\r\n'), offen = [], ev = []; let e = null, heil = true;
    for (const z of Z) { const [, k, v] = z.match(/^([A-Z-]+)(?:;[^:]*)?:(.*)$/) || (heil = false, []); if (k === 'BEGIN') { offen.push(v); if (v === 'VEVENT') ev.push(e = {}); } else if (k === 'END') heil = heil && offen.pop() === v; else if (e && offen.at(-1) === 'VEVENT') e[k] = v; }
    ok('Kalender: Aufbau stimmt', heil && !offen.length && Z[0] === 'BEGIN:VCALENDAR' && Z.includes('VERSION:2.0') && Z.filter(z => z.startsWith('PRODID')).length === 1);
    ok('Kalender: Pflichtangaben, Ende nach Beginn, Kennungen eindeutig', ev.length >= 3 && ev.every(x => x.UID && /^\d{8}T\d{6}Z$/.test(x.DTSTAMP) && x.DTSTART < x.DTEND) && new Set(ev.map(x => x.UID)).size === ev.length, ev);
    const klar = s => s.replace(/\\n/g, '\n').replace(/\\([\\,;])/g, '$1'); ok('Kalender: Text kommt unverändert an', klar(ev.find(x => x.UID.startsWith('g@')).SUMMARY) === items.g.t && klar(ev.find(x => x.UID.startsWith('a@')).DESCRIPTION) === items.z.t + '\n' + items.a.n);
    const frist = ev.find(x => x.UID.startsWith('a@')), plan = ev.find(x => x.UID.startsWith('g-plan')); ok('Kalender: Frist ganztägig und ohne „beschäftigt“, geplante Zeit über Mitternacht', frist.DTSTART === '20270620' && frist.DTEND === '20270621' && frist.TRANSP === 'TRANSPARENT' && plan.DTSTART === '20270618T233000' && plan.DTEND === '20270619T010000', [frist, plan]); ok('Kalender: Vergangenes bleibt weg', !roh.includes('Vorbei'));
    const L = await t.p.$$eval('#view a.b', l => l.map(a => [a.href, a.rel])), q = L.map(l => new URL(l[0]).searchParams); ok('Google: ein Link je Schritt, nach Tag sortiert', L.length === 2 && L.every(l => l[0].startsWith('https://calendar.google.com/calendar/render?') && /noopener/.test(l[1])), L); ok('Google: Zeiten', q[0].get('dates') === '20270618T233000/20270619T010000' && q[0].get('ctz') === 'Europe/Berlin' && q[1].get('dates') === '20270620/20270621' && q[0].get('text') === items.g.t && /Fällig bis/.test(q[0].get('details')), q.map(String)); ok('Google: Seite nennt keine Verbindung, die es nicht gibt', !/claude|Abgleich|verbinden/i.test(await t.p.textContent('#view'))); await t.bild('d-google-1280');
  },
});
