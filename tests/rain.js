/* The arcane rain (js/rain.js): single signs, how they break at the edges of the page, pixels over what is highlighted, the transport to the points of a card, and which card is chosen.
   The cards appear here as numbers only. What they stand for is not written down anywhere on purpose. */
const fs = require('fs'), path = require('path'), T = require('./lib'), {ok, D} = T, REICH = require('./data-rich');
const JETZT = '2027-09-15T10:00:00', UI = {start: {weg: 1, hin: 1}};
const auf = (o = {}) => T.auf({w: 1440, h: 900, plan: D.plan({n: 80}), jetzt: JETZT, ui: UI, ansicht: 'heute', mv: true, ...o});
const lauf = async (p, ms) => {for (let i = 0; i < ms; i += 200) await p.clock.runFor(200)};
/* Rests the mouse on the title of an entry in the list and gives back its id and its row */
const zeige = async p => {
  const q = await p.evaluate(() => {const e = [...document.querySelectorAll('#view .ti[data-ed]')].find(e => {const b = e.getBoundingClientRect(); return b.width > 40 && b.top > 200 && b.bottom < innerHeight - 60}), b = e.getBoundingClientRect(); return {id: e.dataset.ed, x: b.x + 12, y: b.y + b.height / 2}});
  await p.mouse.move(q.x, q.y);
  return q;
};
/* A plan with a goal that nobody has begun (a) and one that is far and has air (b); c is a copy of b with other names */
const LEICHT = () => {
  const items = {}, x = (id, p, o) => {items[id] = {p, t: 'Entry ' + id, st: 'offen', q: 'eigen', ord: 1, ...o}};
  x('a', '', {b: 'leben', e: '2028-06-30'});
  for (const i of [1, 2, 3]) x('a' + i, 'a', {b: 'leben', h: 2, nu: 5, e: `2028-0${i + 2}-20`});
  for (const [z, b] of [['b', 'sicht'], ['c', 'geld']]) {
    x(z, '', {b, e: '2028-02-28', t: 'Goal ' + z + ' with a name of its own'});
    for (let i = 1; i < 7; i++) x(z + i, z, {b, h: 2, st: 'fertig', d: `2027-0${i < 4 ? 7 : 8}-1${i}`, e: `2027-0${i < 4 ? 7 : 8}-1${i}`});
    for (const i of [7, 8]) x(z + i, z, {b, h: 1, e: '2028-01-1' + i});
  }
  return {items, x: {'o/std': {w1: 2, w2: 2, w3: 2, w4: 2, w5: 0, w6: 5, w7: 0}}};
};
/* All that can be highlighted in a plan, with the card each of them gets */
const alles = p => p.evaluate(() => {
  const r = [], da = (art, o) => {const th = {art, ...o}, f = Regen.lage(th); if (f) {const w = Regen.wahl(f); r.push([JSON.stringify(th), w.n, w.um, x(th)])}}, x = th => th.id && P.it(th.id)?.st === 'fertig';
  for (const y of P.items()) da(P.isLeaf(y) && y.p ? 'schritt' : 'ziel', {id: y.id});
  for (const b of P.BEREICHE) da('bereich', {id: b});
  da('plan', {});
  for (let j = 0; j < 13; j++) {const von = P.addD(P.today(), j * 28), bis = P.addD(von, 27); da('zeit', {von, bis}); for (const b of P.BEREICHE) da('feld', {id: b, von, bis})}
  return r;
});

T.teile({
  zeichen: async () => {
    const {p} = await auf();
    let ketten = 0, paare = 0, n = 0, mess;
    for (let k = 0; k < 4; k++) {
      await lauf(p, 4000);
      mess = await p.evaluate(() => {
        const S = Regen.S, unter = S.map(a => S.filter(b => b !== a && b.l === a.l && Math.abs(b.x - a.x) < 5 && b.y > a.y && b.y - a.y < (a.s + b.s) * .75));
        return {n: S.length, paare: unter.filter(u => u.length).length, ketten: unter.filter(u => u.some(b => unter[S.indexOf(b)].length)).length, gr: new Set(S.map(z => z.s.toFixed(2))).size, schief: S.filter(z => Math.abs(z.w) > .03).length, drauf: S.filter(z => z.x > 0 && z.x < innerWidth && z.y > -300 && z.y < innerHeight + 60).length, art: new Set(S.map(z => z.k)).size};
      });
      n = mess.n; paare += mess.paare; ketten += mess.ketten;
    }
    ok('sparse: fewer than 120 signs per million pixels', n > 40 && n / 1.296 < 120, n);
    ok('no chain: never three signs below each other', ketten === 0, ketten);
    ok('and hardly ever two', paare <= 6, paare);
    ok('sizes, angles and drawings differ', mess.gr > n * .8 && mess.schief > n * .5 && mess.art > 30, mess);
    ok('they stay around the page', mess.drauf > n * .85, mess);
    const wind = await p.evaluate(() => {let q = 0, m = 0; const e = 2; for (let i = 0; i < 300; i++) {const x = 20 + (i * 197.3) % 1380, y = 20 + (i * 89.7) % 850, w = (a, b) => [...Regen.wind(a, b)]; if (Math.floor((x - e) / 96) !== Math.floor((x + e) / 96) || Math.floor((y - e) / 96) !== Math.floor((y + e) / 96)) continue; q = Math.max(q, Math.abs((w(x + e, y)[0] - w(x - e, y)[0] + w(x, y + e)[1] - w(x, y - e)[1]) / (2 * e))); m = Math.max(m, Math.hypot(...w(x, y)))} return [q, m]});
    ok('the wind has no source and no sink', wind[0] < 1e-3 && wind[1] > 2, wind);
  },
  /* Signs break at structures that are really there */
  bruch: async () => {
    const {p} = await auf();
    await lauf(p, 2500);
    const kante = await p.evaluate(() => {
      const fehlt = [];
      for (const e of document.querySelectorAll('#view button.b')) {const b = e.getBoundingClientRect(); if (b.width < 40 || b.top < 90 || b.top > innerHeight - 20) continue; if (!Regen.ST.some(s => s.y !== undefined && Math.abs(s.y - b.top) < 1.5 && s.x0 <= b.left + 5 && s.x1 >= b.right - 5)) fehlt.push(e.textContent.trim())}
      return {fehlt, n: Regen.ST.length, text: Regen.ST.filter(s => s.art === 'text').length};
    });
    ok('buttons of the page are edges', !kante.fehlt.length && kante.n > 8, kante);
    ok('headings too', kante.text > 0, kante);
    /* Drops one sign of the near layer onto one structure and follows the pieces */
    const wirf = (s, t) => p.evaluate(([s, t]) => {
      Regen.ST.length = 0; Regen.ST.push(s); for (const z of Regen.S) z.y = -5000, z.a = 0; Regen.T.n = 0;
      const z = Regen.S.find(z => z.l === 2), x = s.r ? s.cx - s.r * .3 : (s.x0 + s.x1) / 2, u = performance.now() / 1000; Object.assign(z, {x, y: (s.r ? s.cy - s.r : s.y ?? s.y0 + s.rand[10]) - 70, vx: 0, vy: 50, vt: 56, a: 1, br: 1, ruf: 0});
      let da = 0, erst = null, tief = 0, hoch = 1e9, letzt = null;
      for (let i = 1; i < 100; i++) {for (const o of Regen.S) if (o !== z) o.y = -5000; Regen.male(u + i * .04); const T = Regen.T; if (T.n && !erst) {erst = {i, n: T.n, l: [...T.l.slice(0, T.n)], q: [...T.q.slice(0, T.n)]}} if (T.n && da < t) {da++; for (let j = 0; j < T.n; j++) {hoch = Math.min(hoch, T.y[j]); if (s.y !== undefined && T.x[j] > s.x0 && T.x[j] < s.x1) tief = Math.max(tief, T.y[j] - s.y)}; letzt = [...Array(T.n).keys()].map(j => [T.x[j], T.y[j]])}}
      return {erst, tief, hoch, letzt};
    }, [s, t]);
    const k = await wirf({x0: 300, x1: 900, y: 500, art: 'kante', p: 1}, 30);
    ok('a sign breaks into many pieces', k.erst?.n >= 6, k.erst?.n);
    ok('the pieces are strokes', k.erst && k.erst.l.filter(l => l > .5).length > k.erst.n / 2, k.erst?.l);
    ok('they jump up and never fall through the edge', k.tief < 1 && k.hoch < 490, [k.tief, k.hoch]);
    const t = await wirf({x0: 300, x1: 900, y: 500, art: 'text', p: 1}, 30);
    ok('headings make drops, not splinters', t.erst && t.erst.l.every(l => l < .1), t.erst?.l);
    const r = await wirf({cx: 700, cy: 600, r: 120, art: 'rund', p: 1}, 40);
    ok('on something round they slide along', r.letzt?.length > 3 && r.letzt.every(([x, y]) => Math.hypot(x - 700, y - 600) > 119) && r.letzt.filter(([x, y]) => Math.hypot(x - 700, y - 600) < 150).length > r.letzt.length * .4, r.letzt?.length);
    const g = await wirf({rand: Array.from({length: 200}, (_, i) => 200 + i * .5), s: 2, x0: 400, x1: 800, y0: 200, h: 400, art: 'grat', p: 1}, 20);
    ok('the ridge of the terrain counts as well', g.erst?.n > 4, g.erst?.n);
    const u = await auf({ansicht: 'schlachtfeld'});
    await lauf(u.p, 3000);
    ok('battlefield: ridge, eye and the bodies of the lenses are structures', await u.p.evaluate(() => Regen.ST.some(s => s.rand) && Regen.ST.some(s => s.r > 90) && Regen.ST.filter(s => s.r && s.r < 60).length >= 3), await u.p.evaluate(() => Regen.ST.map(s => s.art + (s.r | 0)).join(' ')));
  },
  /* Only what is highlighted turns signs into pixels, and only there */
  pixel: async () => {
    const {p} = await auf();
    await lauf(p, 7000);
    const px = () => p.evaluate(() => {const T = Regen.T, r = []; for (let i = 0; i < T.n; i++) if (T.q[i] === 2) r.push([T.x[i], T.y[i], T.a[i]]); return r});
    ok('nothing highlighted: no pixels, no card', !(await px()).length && await p.evaluate(() => !Regen.zone && !Regen.karte && !document.querySelector('#arkana.an')));
    const q = await zeige(p);
    await lauf(p, 800);
    const z = await p.evaluate(() => Regen.zone && {...Regen.zone, id: Regen.marke.th?.id});
    ok('the row under the mouse is the zone', z?.id === q.id && z.y0 < q.y && z.y1 > q.y, z);
    const w = await p.evaluate(() => {
      const u = performance.now() / 1000, Z = {...Regen.zone}; let r = [], k = 0;
      for (const s of Regen.S.filter(s => s.l === 2).slice(0, 8)) Object.assign(s, {x: Z.x0 + 30 + k++ * 60, y: Z.y0 - 60, vx: 0, vy: 50, a: 1});
      for (let i = 1; i < 60; i++) {Regen.male(u + i * .04); const T = Regen.T; for (let j = 0; j < T.n; j++) if (T.q[j] === 2 && T.a[j] < .05) r.push([T.x[j] - Z.x0, Z.x1 - T.x[j], T.y[j] - Z.y0])}
      return r;
    });
    ok('signs fall apart into pixels there', w.length > 60, w.length);
    ok('and nowhere else', w.every(([a, b, c]) => a > -60 && b > -60 && Math.abs(c) < 60), w.find(([a, b, c]) => !(a > -60 && b > -60 && Math.abs(c) < 60)));
  },
  /* Optimal transport: a permutation, and no exchange of two targets makes the sum smaller */
  transport: async () => {
    const {p} = await auf();
    const r = await p.evaluate(() => {
      const n = 900, r = Mathe.rng(4), A = [0, 1, 2, 3].map(() => new Float32Array(n));
      for (let i = 0; i < n; i++) {A[0][i] = 100 + 200 * r(); A[1][i] = 100 + 60 * r(); const w = r() * 6.283; A[2][i] = 600 + 90 * Math.cos(w); A[3][i] = 400 + 150 * Math.sin(w)}
      const g = Regen.transport(...A, n); let q, takte = 0; do {q = g.next(); takte++} while (!q.done);
      const o = q.value, d = (i, j) => (A[0][i] - A[2][j]) ** 2 + (A[1][i] - A[3][j]) ** 2, summe = f => {let s = 0; for (let i = 0; i < n; i++) s += d(i, f(i)); return s};
      let besser = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (d(i, o[j]) + d(j, o[i]) < d(i, o[i]) + d(j, o[j]) - .5) besser++;
      const x = [...Array(n).keys()].sort((i, j) => A[0][i] - A[0][j]), y = [...Array(n).keys()].sort((i, j) => A[2][i] - A[2][j]), p = Array(n); x.forEach((i, k) => {p[i] = y[k]});
      return {einmal: new Set(o).size === n && o.length === n, besser, takte, s: summe(i => o[i]), sortiert: summe(i => p[i]), so: summe(i => i)};
    });
    ok('every point is assigned exactly once', r.einmal);
    ok('no exchange of two would be shorter', r.besser === 0, r.besser);
    ok('shorter than sorted from left to right, and than any order', r.s < r.sortiert && r.s < r.so, r);
    ok('the work is cut into small pieces', r.takte > 30, r.takte);
  },
  /* The same state gives the same card, whatever the thing is called */
  wahl: async () => {
    const t = await auf({plan: LEICHT()}), {p} = t, a = await alles(p), von = (l, id) => l.find(z => z[0] === JSON.stringify({art: 'ziel', id}));
    await p.reload(); await p.clock.runFor(1500);
    ok('after a reload everything has the same card', JSON.stringify(await alles(p)) === JSON.stringify(a));
    ok('two goals in the same state have the same card', von(a, 'b')[1] === von(a, 'c')[1] && von(a, 'b')[2] === von(a, 'c')[2], [von(a, 'b'), von(a, 'c')]);
    ok('goals in different states do not', von(a, 'a')[1] !== von(a, 'b')[1], [von(a, 'a'), von(a, 'b')]);
    ok('nothing to measure: no card', await p.evaluate(() => Regen.lage({art: 'bereich', id: 'beruf'}) === null && Regen.lage({art: 'ziel', id: 'not there'}) === null));
    const gesehen = new Map(), auch = l => {for (const [, n, um] of l) {const s = gesehen.get(n) || new Set(); s.add(um); gesehen.set(n, s)}};
    auch(a); await t.c.close();
    for (const [n, plan] of [['example', 'leer'], ['rich', REICH(120)], ['other', D.plan({n: 160, saat: 3})]]) {
      const t = await auf(plan === 'leer' ? {plan} : {plan});
      if (plan === 'leer') {const b = await t.p.evaluate(() => JSON.parse(JSON.stringify(Beispiel.plan()))); await t.c.close(); const u = await auf({plan: b}), l = await alles(u.p), offen = l.filter(z => !z[3]), h = {}; auch(l); for (const z of offen) h[z[1]] = (h[z[1]] || 0) + 1;
        ok('example plan: at least a dozen different cards', new Set(l.map(z => z[1])).size >= 12, h); ok('example plan: none of them for more than a quarter', Math.max(...Object.values(h)) <= offen.length * .25, [offen.length, h]); await u.c.close(); continue}
      auch(await alles(t.p)); await t.c.close();
    }
    ok('each of the 22 cards can appear', gesehen.size === 22, [...Array(22).keys()].filter(n => !gesehen.has(n)));
    ok('in these plans alone ten of them both ways up', [...gesehen.values()].filter(s => s.size === 2).length >= 10, [...gesehen].filter(z => z[1].size < 2).map(z => z[0]));
    /* Values made up so that they fit one line of the table: that card, and the last condition alone turns it */
    const u = await auf(), dreht = await u.p.evaluate(() => Regen.BILDER.map(c => {
      const aus = new Set(); for (let i = 0; i <= 20; i++) {const f = {}; for (const {k, o, v} of c.m) f[k] = o === '>' ? v + (1 - v) * .9 : o === '<' ? v * .1 : v; for (const k of ['alt', 'oh', 'vs', 'gr', 'fe', 'bl', 'li', 'ri', 'la', 'uq']) f[k] ??= 0; f[c.u.k] = i / 20; const w = Regen.wahl(f); if (w.n === c.n) aus.add(w.um)} return aus.size}));
    ok('every card has both sides', dreht.every(n => n === 2), dreht.map((n, i) => n < 2 ? i : '').filter(x => x !== ''));
  },
  /* From the highlight to the last pixel */
  karte: async () => {
    const {p} = await auf(), ph = () => p.evaluate(() => Regen.karte?.ph || '');
    await lauf(p, 7000); const q = await zeige(p), folge = []; let schritte = 0;
    for (; schritte < 140 && !(folge.length && folge.at(-1) === ''); schritte++) {await p.clock.runFor(160); const x = await ph(); if (x && x !== folge.at(-1) || !x && folge.length) folge.push(x); if (x === 'steht' && !p.da) {
      p.da = await p.evaluate(() => {
        const k = Regen.karte, c = document.querySelector('#arkana'), g = c.getContext('2d'), s = getComputedStyle(c), f = c.width / k.ob, d = g.getImageData(0, 0, c.width, c.height), voll = []; let n = 0, hell = 0; for (let i = 0; i < d.data.length; i += 4) hell += d.data[i + 3] > 60 && d.data[i + 2] > 90;
        const w = document.createTreeWalker(document.body, 4), r = document.createRange();
        for (let t = w.nextNode(); t; t = w.nextNode()) {if (!/\S/.test(t.data) || !t.parentElement.checkVisibility({visibilityProperty: true})) continue; r.selectNodeContents(t); for (const b of r.getClientRects()) {const x0 = Math.max(k.x, b.left), x1 = Math.min(k.x + k.w, b.right), y0 = Math.max(k.y, b.top), y1 = Math.min(k.y + k.h, b.bottom); if (x1 - x0 < 3 || y1 - y0 < 3) continue; n++; for (let y = y0 + 1; y < y1 - 1; y += 2) for (let x = x0 + 1; x < x1 - 1; x += 2) if (d.data[(((y - k.oy) * f | 0) * c.width + ((x - k.ox) * f | 0)) * 4 + 3] > 8) {voll.push(t.data.trim().slice(0, 20)); y = 1e9; break}}}
        return {hell, klick: s.pointerEvents, aria: c.getAttribute('aria-hidden'), titel: c.title + (c.getAttribute('aria-label') || ''), voll, w: k.w, h: k.h, x: k.x, y: k.y, N: k.N, zeile: {...k.zone}};
      });
    }}
    /* The looking for a place and the plan may be done within one frame here, because the clock of the test stands still while the page calculates */
    ok('called signs, flight, card, falling: in this order', folge.filter(x => x !== 'platz' && x !== 'plan').join() === 'ruf,flug,steht,faellt,', folge);
    ok('the card is drawn', p.da?.hell > 700, p.da?.hell);
    ok('it lets every click through and is silent for screen readers', p.da?.klick === 'none' && p.da.aria === 'true' && !p.da.titel, p.da);
    ok('text of the page stays free', !p.da?.voll.length, p.da?.voll);
    ok('it has the size of a card and is on the page', p.da && Math.abs(p.da.h / p.da.w - 1.72) < .02 && p.da.x >= 0 && p.da.y >= 0 && p.da.x + p.da.w <= 1440 && p.da.y + p.da.h <= 900, p.da);
    ok('nothing is left of it', await p.evaluate(() => getComputedStyle(document.querySelector('#arkana')).display) === 'none');
    await lauf(p, 32000);
    ok('the same thing does not get a card again soon', await ph() === '' && folge.length < 8);
    /* Something new for longer: earlier than the full pause. Typing ends it at once. */
    await p.evaluate(() => {const r = document.querySelector('#view .ti[data-ed]').getBoundingClientRect(); Regen.zeig(4, true, [...document.querySelectorAll('#view .ti[data-ed]')].at(-1)); return r.x});
    await lauf(p, 2200); ok('a card on its way', !!await ph(), await ph());
    await p.evaluate(() => document.querySelector('#q').dispatchEvent(new KeyboardEvent('keydown', {key: 'a', bubbles: true}))); await p.clock.runFor(200);
    ok('typing sends it away', ['faellt', ''].includes(await ph()), await ph()); await lauf(p, 3000);
    ok('and none comes while somebody types', await ph() === '');
    await p.evaluate(() => {Regen.zeig(4, true, document.querySelector('#view .ti[data-ed]')); Look.sparen(true)}); await lauf(p, 600);
    ok('power saving: no card', await ph() === ''); await p.evaluate(() => Look.sparen(false));
    const hinweis = await p.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll('*')].flatMap(e => [e.title, e.getAttribute('aria-label'), e.dataset?.tip].filter(Boolean))].join('\n'));
    ok('the page says nothing about it', !/tarot|arcana|reversed|upright/i.test(hinweis), hinweis.match(/.{30}(tarot|arcana|reversed|upright).{30}/i)?.[0]);
    ok('the document says that the meaning is not written down', /deliberately not written down/.test(fs.readFileSync(path.join(T.WURZEL, 'docs/signs.md'), 'utf8')));
  },
  /* The highlight moves on: the card of the first thing goes, the next one gets its own */
  wechsel: async () => {
    const {p} = await auf({ansicht: 'schlachtfeld', plan: LEICHT()}), ph = () => p.evaluate(() => Regen.karte?.ph || ''), nr = id => p.evaluate(id => {const w = Regen.wahl(Regen.lage({art: 'bereich', id})); return [w.n, w.um].join()}, id), da = () => p.evaluate(() => Regen.karte && [Regen.karte.n, Regen.karte.um].join());
    await lauf(p, 6500); await p.hover('.sector[data-sector="leben"]'); for (let i = 0; i < 50 && await ph() !== 'steht'; i++) await p.clock.runFor(200);
    ok('the first area has its card', await ph() === 'steht' && await da() === await nr('leben'), [await ph(), await da(), await nr('leben')]);
    await p.hover('.sector[data-sector="geld"]'); await lauf(p, 1600); ok('it goes when another area is highlighted', ['faellt', ''].includes(await ph()), await ph());
    for (let i = 0; i < 120 && await ph() !== 'steht'; i++) await p.clock.runFor(200);
    ok('the other area gets its own', await ph() === 'steht' && await da() === await nr('geld') && await nr('geld') !== await nr('leben'), [await ph(), await da(), await nr('geld')]);
  },
  /* Above an open sheet, and in the other looks */
  blatt: async () => {
    const {p, c} = await auf(); await lauf(p, 6500);
    await p.locator('#view .ti[data-ed]').first().click(); await lauf(p, 6500);
    const r = await p.evaluate(() => {const k = Regen.karte, d = document.querySelector('dialog[open]')?.getBoundingClientRect(); return k && d && {ph: k.ph, x: [k.x, k.w, d.left, d.right], neben: k.x >= d.right - 4 || k.x + k.w <= d.left + 4, oben: document.querySelector('#arkana').matches(':popover-open')}});
    ok('an open entry has a card too, beside the sheet', r?.neben && r.oben, r);
    await p.keyboard.press('Escape'); await lauf(p, 3500); ok('closed: the card goes with it', await p.evaluate(() => !document.querySelector('#arkana.an')), await p.evaluate(() => Regen.karte?.ph)); await c.close();
    for (const look of ['nacht', 'stadt']) {const t = await auf({look}); await lauf(t.p, 7000); await zeige(t.p); await lauf(t.p, 5000); ok(look + ': neither signs nor cards', await t.p.evaluate(() => !Regen.karte && !document.querySelector('#arkana.an') && !Regen.T.n)); await t.c.close()}
  },
  /* Motion off: the card stands at once, stands still and goes again */
  still: async () => {
    const {p} = await auf({mv: false}), daten = () => p.evaluate(() => document.querySelector('#arkana')?.toDataURL() || '');
    ok('some signs already lie broken at edges', await p.evaluate(() => Regen.T.n) > 30, await p.evaluate(() => Regen.T.n));
    await lauf(p, 6500); await zeige(p); await lauf(p, 3600);
    ok('the card appears', await p.evaluate(() => Regen.karte?.ph) === 'steht', await p.evaluate(() => [Regen.karte?.ph, Regen.marke]));
    const a = await daten(); await p.clock.runFor(1200); ok('without movement', a.length > 2000 && a === await daten());
    await lauf(p, 9000); ok('and leaves again', await p.evaluate(() => !Regen.karte && !document.querySelector('#arkana.an')));
  },
  handy: async () => {
    const {p} = await auf({w: 390, h: 844, touch: true, ansicht: 'schlachtfeld'}); await lauf(p, 7000);
    ok('phone: fewer signs', await p.evaluate(() => Regen.S.length) < 70, await p.evaluate(() => Regen.S.length));
    await p.evaluate(() => {const o = Karte.innen.orte[0]; Karte.innen.select(o.cell.i, o.cell.j, false, false)}); await lauf(p, 7000);
    const k = await p.evaluate(() => Regen.karte && {w: Regen.karte.w, N: Regen.karte.N, ph: Regen.karte.ph}); ok('phone: a small card', k && k.w <= 120 && k.N <= 1200, k);
    await p.evaluate(() => {location.hash = 'heute'}); await lauf(p, 1200); ok('phone: gone on other pages', await p.evaluate(() => !document.querySelector('#arkana.an')));
  },
  /* Real clock. One frame costs at most 4 ms on average, with and without a card */
  tempo: async () => {
    const {p} = await T.auf({w: 1440, h: 900, plan: D.plan({n: 80}), ui: UI, ansicht: 'heute', mv: true, warte: 1500});
    const r = await p.evaluate(() => {
      let t = 5000; const reihe = f => {const a = []; for (let i = 0; i < 300 && f(i); i++) {const s = performance.now(); Regen.male(t += .04); a.push(performance.now() - s)} return a.reduce((s, x) => s + x, 0) / a.length};
      const leer = reihe(() => true); Regen.zeig(9, false, document.querySelector('#view .ti[data-ed]')); return {leer, karte: reihe(() => Regen.karte)};
    });
    ok('a frame of the rain', r.leer < 4, r); ok('a frame while a card forms and falls', r.karte < 6, r);
  },
});
