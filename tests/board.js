/* Mission Board: hologram, priorities in the whole app, trial, omens, Logos. The plans are made by hand, so the result is known beforehand. */
const T = require('./lib'), {ok} = T;
const HEUTE = '2027-09-15', tag = n => new Date(Date.parse(HEUTE) + n * 864e5).toISOString().slice(0, 10);
const UI = {start: {weg: 1, hin: 1}};
/* Four goals that share ten hours a week. “Alpha” and “Beta” want the same weeks, “Gamma” has plenty of time, “Delta” is parked. */
function plan(mehr = {}) {
  const items = {}, x = {};
  [['alpha', 'Alpha mission', 'geld', 60, 'offen'], ['beta', 'Beta mission', 'beruf', 62, 'offen'], ['gamma', 'Gamma mission', 'leben', 300, 'offen'], ['delta', 'Delta mission', 'sicht', 200, 'geparkt']].forEach(([i, t, b, e, st], g) => {
    items[i] = {t, b, st, ord: (g + 1) * 100, e: tag(e)};
    for (let k = 0; k < 4; k++) items[i + k] = {t: t.split(' ')[0] + ' step ' + k, p: i, st: 'offen', ord: k + 1, h: g < 2 ? 8 : 4, e: tag(Math.round(e * (k + 1) / 4))};
  });
  return {items: {...items, ...mehr}, x, cap: 10};
}
const auf = (o = {}) => T.auf({plan: plan(o.mehr), jetzt: HEUTE + 'T10:00:00', ui: UI, ansicht: 'missionen', ...o});
const ids = t => t.p.evaluate(() => P.mod.omen.ids().join()), lauf = async (t, n = 8) => {for (let i = 0; i < n; i++) await t.p.clock.runFor(120)};
const chance = (t, i) => t.p.evaluate(i => P.mod.vorhersage.ziel(i).p, i);
/* Where a mission or a part stands on the screen */
const ort = (t, id) => t.p.evaluate(id => {const b = P.mod.board, q = b.orte().get(id), r = b.leinwand.getBoundingClientRect(), s = q ? b.kamera.p(q.x, q.y, 0) : (z => [z.x, z.y])(b.treffer().find(z => z.id === id || z.k?.x.id === id || z.art === id)); return [s[0] + r.left, s[1] + r.top]}, id);
const ziehe = async (t, von, nach) => {const m = t.p.mouse; await m.move(...von); await m.down(); for (let i = 1; i <= 6; i++) {await m.move(von[0] + (nach[0] - von[0]) * i / 6, von[1] + (nach[1] - von[1]) * i / 6); await t.p.clock.runFor(50)} await lauf(t, 3); const tip = await t.p.locator('.mr-k').textContent(); await m.up(); await lauf(t, 5); return tip};
const zurueck = async t => {await t.p.evaluate(() => P.doUndo()); await lauf(t, 4)};

T.teile({
  menue: async () => {
    const t = await auf(), n = await t.p.locator('#tabs [data-nav]').evaluateAll(l => l.map(b => b.dataset.nav));
    ok('a section of its own between Battlefield and Today', n.slice(0, 4).join() === 'schlachtfeld,missionen,heute,plan', n);
    ok('the battlefield has no second tab any more', await t.p.evaluate(() => P.views('schlachtfeld').length === 1 && P.VIEW.missionen.gr === 'missionen'));
    await t.p.locator('#tabs [data-nav=heute]').click(); await lauf(t, 2);
    await t.p.locator('#tabs [data-nav=schlachtfeld]').click(); await lauf(t, 3); await t.p.locator('#tabs [data-nav=missionen]').click(); await lauf(t, 3);
    const voll = await t.p.evaluate(() => {const b = document.querySelector('.mbrett').getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom), innerHeight]});
    ok('coming from the battlefield it fills the window too', voll[1] === voll[2], voll);
    await t.p.locator('#tabs [data-nav=heute]').click(); await lauf(t, 2);
    ok('leaving gives the page back', await t.p.evaluate(() => !document.body.classList.contains('atBoard')));
    await t.p.locator('#tabs [data-nav=missionen]').click(); await lauf(t, 4);
    ok('and opens again', await t.p.locator('#mbHolo').isVisible());
    /* The spacing class mb and the board once had the same name, and paragraphs elsewhere became as tall as the window */
    const hoch = await t.p.evaluate(() => {const e = document.createElement('p'); e.className = 'mb'; e.textContent = 'x'; document.querySelector('#view').append(e); const h = e.getBoundingClientRect().height; e.remove(); return h});
    ok('no rule of the board reaches the spacing class of the other pages', hoch < 60, hoch);
  },
  leer: async () => {
    const t = await auf({plan: 'leer'});
    ok('empty board says how it fills', (await t.p.locator('#view').innerText()).includes('no open goals yet'));
    await t.p.evaluate(() => P.save([['z', {t: 'Alone', b: 'leben', st: 'offen', ord: 1}]], 'x')); await lauf(t);
    ok('a new goal appears by itself', (await t.p.locator('.mb-t').count()) === 1);
    ok('without dates it invents nothing', /No forecast/.test(await t.p.locator('.mb-t').getAttribute('aria-label')));
  },
  hologramm: async () => {
    const t = await auf(); await lauf(t, 24);
    const teile = () => t.p.evaluate(() => {const z = P.mod.board.treffer(), n = a => z.filter(q => q.art === a).length; return {m: n('mission'), s: n('schritt'), e: n('monat'), k: n('kern'), o: n('omen')}});
    const a = await teile();
    ok('from the front: every mission, the core and a tree with a leaf for each step', a.m === 3 && a.k === 1 && a.s === 12, a);
    await t.p.evaluate(() => P.mod.board.drehe(-45, -14)); await lauf(t, 14);
    const b = await teile();
    ok('turned a little the depth opens: steps and months', b.s === 12 && b.e >= 6, b);
    const [x, y] = await t.p.evaluate(() => {const r = P.mod.board.leinwand.getBoundingClientRect(); return [r.right - 60, r.bottom - 130]});
    await ziehe(t, [x, y], [x - 120, y]);
    ok('dragging the empty space turns it', (await t.p.evaluate(() => P.mod.board.blick.g)) < -60);
    await t.p.locator('#mbHolo').focus(); await t.p.keyboard.press('0'); await lauf(t, 3);
    ok('0 shows the front', (await t.p.evaluate(() => P.mod.board.blick.g)) === 0);
    await t.p.locator('#mbDreh').fill('30'); ok('the slider turns it too', (await t.p.evaluate(() => P.mod.board.blick.g)) === 30);
    await t.p.mouse.dblclick(...await ort(t, 'alpha')); await lauf(t, 4);
    ok('double-click dives into a mission', (await t.p.evaluate(() => P.mod.board.fokus)) === 'alpha');
    await t.p.keyboard.press('Escape'); await lauf(t, 2);
    ok('Escape comes back', (await t.p.evaluate(() => P.mod.board.fokus)) === null);
    ok('nothing in the plan has changed', (await t.p.evaluate(() => P.undo.length)) === 0);
    /* A point on the screen and the way back must agree, whatever the angle */
    const f = await t.p.evaluate(() => {const K = Holo.kamera(); Object.assign(K, {gier: -.7, nick: .4, zoom: 1.3, x: 30, y: -20, z: 90, ox: 500, oy: 400}); K.stell(); let m = 0; for (const [x, y, z] of [[0, 0, 0], [200, -150, 0], [-90, 260, 140]]) {const s = K.p(x, y, z), q = K.zurueck(s[0], s[1], z); m = Math.max(m, Math.hypot(q[0] - x, q[1] - y))} return m});
    ok('camera there and back', f < 1e-6, f);
  },
  prioritaet: async () => {
    const t = await auf(), {p: s} = t; await lauf(t, 24);
    const vor = await chance(t, 'beta'), next = () => s.evaluate(() => P.s.naechste().slice(0, 3).map(x => x.id).join());
    ok('without a change only deadlines count', await s.evaluate(() => P.s.reihe() === null));
    const n0 = await next(), mitte = await s.evaluate(() => {const b = P.mod.board, r = b.leinwand.getBoundingClientRect(), p = b.kamera.p(0, 0, 0); return [p[0] + r.left, p[1] + r.top]}), v = await ort(t, 'beta');
    const tip = await ziehe(t, v, [mitte[0] + (v[0] - mitte[0]) * .55, mitte[1] + (v[1] - mitte[1]) * .55]);
    ok('closer to the middle: more important', (await ids(t)) === 'beta,alpha,gamma', await ids(t));
    ok('while dragging the tip names the consequences', /Priority 1 of 3/.test(tip) && /Beta mission\d+% to \d+%/.test(tip), tip);
    ok('the goals of the plan have this order', (await s.evaluate(() => P.kids('').map(x => x.id).slice(0, 2).join())) === 'beta,alpha');
    ok('it counts in the forecast', (await chance(t, 'beta')) < vor - .03, [vor, await chance(t, 'beta')]);
    ok('and in what comes next', (await next()) !== n0 && (await next()).startsWith('beta0') && await s.evaluate(() => P.mod.minmax.beste()[0].g.some(g => g.t === 'priority 1 of 3 on the Mission Board')), [n0, await next()]);
    ok('a step is worth more in an important mission', await s.evaluate(() => P.s.wert(P.it('beta1')) > P.s.wert(P.it('alpha1'))));
    await zurueck(t);
    ok('one undo takes everything back', (await ids(t)) === 'alpha,beta,gamma' && Math.abs((await chance(t, 'beta')) - vor) < 1e-9 && await s.evaluate(() => P.s.reihe() === null));
    await s.locator('.mb-t[data-id=gamma]').focus(); await s.keyboard.press('ArrowUp'); await lauf(t, 4);
    ok('arrow keys do the same', (await ids(t)) === 'alpha,gamma,beta', await ids(t));
    ok('and keep the focus', (await s.evaluate(() => document.activeElement.dataset.id)) === 'gamma');
    await s.keyboard.press('Enter'); await lauf(t, 2); await s.locator('[data-act="mb.runter"]').click(); await lauf(t, 4);
    ok('and so do the buttons', (await ids(t)) === 'alpha,beta,gamma');
  },
  ordnen: async () => {
    const t = await auf(), {p: s} = t;
    await s.locator('[data-act="mb.form"][data-w=saeulen]').click(); await lauf(t, 24);
    const x = await t.p.evaluate(() => {const b = P.mod.board, r = b.leinwand.getBoundingClientRect(); return b.treffer().filter(z => z.art === 'spalte').map(z => [z.k, z.x + r.left])});
    ok('a column per area', x.length === 3, x);
    const a = await ort(t, 'alpha'); await ziehe(t, a, [x.find(q => q[0] === 'a:leben')[1], a[1]]);
    ok('dropped in another column it changes its area', (await s.evaluate(() => P.it('alpha').b)) === 'leben');
    await zurueck(t);
    await s.locator('[data-act="mb.gruppen"]').click(); await s.locator('dialog[open] [data-act="mb.neu"]').click(); await s.clock.runFor(200);
    await s.locator('dialog[open] input').last().fill('My group'); await s.keyboard.press('Enter'); await lauf(t, 3); await s.keyboard.press('Escape'); await lauf(t, 8);
    ok('a column of your own', await s.evaluate(() => P.mod.board.treffer().filter(z => z.art === 'spalte').length === 4));
    const g = await t.p.evaluate(() => {const b = P.mod.board, r = b.leinwand.getBoundingClientRect(); return b.treffer().find(z => z.art === 'spalte' && !z.k.startsWith('a:')).x + r.left}), b0 = await ort(t, 'gamma');
    await ziehe(t, b0, [g, b0[1]]);
    ok('it takes missions, their area stays', await s.evaluate(() => P.rec('mb/n/gamma')?.k === P.recs('mb/c/')[0].id && P.it('gamma').b === 'leben'));
    await s.evaluate(() => P.save([['gamma', null], ...[0, 1, 2, 3].map(i => ['gamma' + i, null])], 'x'));
    ok('a deleted goal leaves nothing behind', await s.evaluate(() => !P.rec('mb/n/gamma'))); await zurueck(t);
    await s.locator('[data-act="mb.form"][data-w=strom]').click(); await lauf(t, 24);
    const c = await ort(t, 'alpha'); await ziehe(t, c, [c[0] + 160, c[1]]);
    const e = await s.evaluate(() => [P.it('alpha').e, P.it('alpha3').e, P.it('alpha0').e]);
    ok('sideways in the stream its dates move by whole weeks', e[0] > tag(60) && (Date.parse(e[0]) - Date.parse(tag(60))) % 6048e5 === 0 && e[2] > tag(15), e); await zurueck(t);
    await s.locator('[data-act="mb.form"][data-w=kreis]').click(); await lauf(t, 24);
    await ziehe(t, await ort(t, 'gamma'), await ort(t, 'dock'));
    ok('dropped at the edge it is parked', (await s.evaluate(() => P.it('gamma').st)) === 'geparkt');
    const m = await ort(t, 'alpha'); await ziehe(t, await ort(t, 'delta'), [m[0] + 190, m[1] + 170]);
    ok('dragged back in it goes on', (await s.evaluate(() => P.it('delta').st)) === 'offen');
    await zurueck(t); await zurueck(t); await lauf(t, 16);
    await ziehe(t, await ort(t, 'gamma'), await ort(t, 'alpha'));
    await s.locator('dialog[open] [data-n=nach]').first().click(); await lauf(t, 3);
    ok('dropped on another mission it can wait for it', (await s.evaluate(() => P.it('gamma').dp)) === 'alpha');
    await ziehe(t, await ort(t, 'alpha'), await ort(t, 'gamma')); await s.locator('dialog[open] [data-n=nach]').first().click(); await lauf(t, 3);
    ok('a circle is refused', !(await s.evaluate(() => P.it('alpha').dp)), await s.locator('#toast').innerText());
    await s.keyboard.press('Escape'); await s.evaluate(() => P.mod.board.gibAb('alpha2', 'beta')); await lauf(t, 3);
    ok('a step moves to another mission', (await s.evaluate(() => P.it('alpha2').p)) === 'beta');
  },
  geloescht: async () => {
    const t = await auf(), {p: s} = t; await s.evaluate(() => {P.S.mbF = 'saeulen'; P.later()}); await lauf(t, 12);
    /* A frame can come between deleting and redrawing, and a sync can delete what you are just dragging */
    await s.evaluate(() => {const r = Look.spaeter; Look.spaeter = (f, ms) => {if (f.name === 'male') window.bildJetzt = f; return r(f, ms)}; P.mod.board.an()}); await lauf(t, 2);
    const fehler = await s.evaluate(() => {P.save([['gamma', null], ...[0, 1, 2, 3].map(i => ['gamma' + i, null])], 'x'); try {bildJetzt(performance.now()); return ''} catch (e) {return String(e)}});
    ok('a frame right after deleting draws without an error', !fehler, fehler); await zurueck(t);
    await lauf(t, 10); const w = await ort(t, 'gamma'); await s.mouse.move(...w); await s.mouse.down(); await s.mouse.move(w[0] - 40, w[1] - 30); await s.clock.runFor(100);
    await s.evaluate(([x, y]) => {P.save([['gamma', null], ...[0, 1, 2, 3].map(i => ['gamma' + i, null])], 'x'); P.mod.board.leinwand.dispatchEvent(new PointerEvent('pointermove', {pointerId: 1, clientX: x, clientY: y, bubbles: true}))}, [w[0] - 60, w[1] - 50]);
    await lauf(t, 2); await s.mouse.up(); await lauf(t, 2);
    ok('deleted while it is dragged, the board goes on', await s.evaluate(() => P.mod.board.bild.ids.join() === 'alpha,beta'));
  },
  versuch: async () => {
    const t = await auf(), {p: s} = t; await lauf(t, 10);
    const roh = () => s.evaluate(() => JSON.stringify([P.items(), P.recs('mb/'), P.rec('o/std')], (k, v) => k === 'u' ? undefined : v)), vor = await roh();
    await s.locator('[data-act="mb.probe"]').click(); await lauf(t, 3);
    await s.evaluate(() => {const b = P.mod.board; b.rangZu('beta', 0); b.schiebe('gamma', 3); b.parke('alpha')}); await lauf(t, 3);
    await s.locator('[data-k="mbs+"]').click(); await lauf(t, 3);
    ok('a trial leaves the plan alone', (await roh()) === vor);
    ok('and shows the change', (await s.evaluate(() => P.mod.board.bild.ids.join())) === 'beta,gamma', await s.evaluate(() => P.mod.board.bild.ids.join()));
    await s.locator('[data-act="mb.schritt"]').click(); await lauf(t, 3);
    ok('step back inside the trial', (await s.evaluate(() => P.S.mbT.z.std)) === 0);
    await s.evaluate(() => {P.mod.board.weiter('alpha')}); await lauf(t, 2);
    /* What the trial shows is what the plan shows after applying it, for every kind of change */
    for (const [n, z] of Object.entries({order: {rei: ['gamma', 'beta', 'alpha']}, weeks: {ver: {alpha: 4}}, parking: {park: ['alpha']}, resuming: {da: ['delta']}, link: {warte: [['beta', 'alpha']]}, step: {um: {alpha1: 'gamma', alpha2: 'gamma'}}, hours: {std: 14}, all: {rei: ['beta', 'gamma', 'alpha'], ver: {gamma: -2}, da: ['delta'], um: {alpha3: 'delta'}, std: 13}})) {
      const r = await s.evaluate(z0 => {const O = P.mod.omen, z = O.sauber(z0), lies = b => Object.fromEntries(b.liste.map(m => [m.id, [m.p, m.ch, m.p50, m.soll]])), a = lies(O.bild(z)), n = P.undo.length; P.save(O.ops(z), 'x'); const b = lies(O.bild()), e = P.undo.length - n; P.doUndo();
        let d = 0; for (const i in a) for (const k of [0, 1, 2, 3]) d = Math.max(d, Math.abs((a[i][k] ?? 0) - (b[i]?.[k] ?? 0))); return {d, e, gleich: Object.keys(a).join() === Object.keys(b).join(), a, b}}, z);
      ok('applied, the numbers are those of the trial: ' + n, r.gleich && r.d < 1e-9 && r.e === 1, r);
    }
    ok('and undo restores the plan', (await roh()) === vor);
    await s.evaluate(() => P.mod.board.setzProbe({rei: ['beta', 'alpha', 'gamma']})); await lauf(t, 3);
    await s.locator('[data-act="mb.logos"]').click(); await lauf(t, 4);
    await s.locator('[data-act="mb.merke"]').click(); await s.clock.runFor(200); await s.locator('dialog[open] [type=submit]').click(); await lauf(t, 3);
    ok('a trial can be saved', (await s.evaluate(() => P.recs('mb/v/').length)) === 1);
    await s.locator('.mb-logos [data-act="mb.verwirf"]').click(); await lauf(t, 3);
    ok('discarding changes nothing', (await ids(t)) === 'alpha,beta,gamma' && !(await s.evaluate(() => P.mod.board.probe())));
    await s.locator('[data-act="mb.lade"]').click(); await lauf(t, 3); await s.locator('.mb-logos [data-act="mb.nimm"]').click(); await lauf(t, 3);
    ok('loaded and applied', (await ids(t)) === 'beta,alpha,gamma');
  },
  omen: async () => {
    const t = await auf(), {p: s} = t; await lauf(t, 24);
    const r = await s.evaluate(() => {const O = P.mod.omen, b = O.bild(); O.stoss(b); return {zeichen: Object.keys(O.ART).filter(k => !O.zeichen(k)), verschieden: new Set(Object.values(O.ART).map(a => a[0])).size === Object.keys(O.ART).length, n: Object.keys(O.ART).length, monate: Array.from({length: 12}, (_, i) => O.monat('2027-' + String(i + 1).padStart(2, '0') + '-01')?.n), a: Object.fromEntries(b.liste.map(m => [m.id, m.omen.map(o => o.k)])), st: b.stoss.map(x => x.von + x.nach)}});
    ok('every kind of problem has a real sign of its own', !r.zeichen.length && r.verschieden && r.n >= 20, r);
    ok('twelve months, twelve hexagrams', new Set(r.monate).size === 12 && r.monate.every(Boolean), r.monate);
    ok('two missions that want the same hours collide', r.a.beta.includes('kollision') && r.st.includes('alphabeta'), r);
    ok('too few hours are reported', r.a.beta.includes('stunden') || r.a.beta.includes('spaet'), r.a);
    ok('a mission with plenty of time holds', r.a.gamma.includes('haelt') && !r.a.gamma.includes('spaet'), r.a);
    /* Without Logos no name and no number stands on the board */
    ok('nothing is written on the board', !/alpha|beta|gamma|%|\d/i.test(await s.locator('.mbrett').innerText()), await s.locator('.mbrett').innerText());
    const o = await s.evaluate(() => {const b = P.mod.board, z = b.treffer().find(z => z.art === 'omen' && z.m.id === 'beta'), r = b.leinwand.getBoundingClientRect(); return [z.x + r.left, z.y + r.top]});
    await s.mouse.move(...o); await s.clock.runFor(150);
    ok('hovering a sign says what it means', /Beta mission/.test(await s.locator('.mr-k').textContent()) && await s.locator('.mr-k').isVisible(), await s.locator('.mr-k').textContent());
    ok('the pop-up does not lie over the sign', await s.evaluate(([x, y]) => {const r = document.querySelector('.mr-k').getBoundingClientRect(); return x < r.left || x > r.right || y < r.top || y > r.bottom}, o));
    const w = await s.evaluate(() => {const O = P.mod.omen, z = O.sauber({}), w = O.wege(z, 'beta'); return {jetzt: w.jetzt, l: w.l.map(q => [q.k, q.ch, !!q.knapp])}});
    ok('ways out of different kinds, each one enough', w.jetzt < 80 && w.l.length >= 3 && w.l.every(q => q[2] || q[1] >= 80), w);
    const such = await s.evaluate(() => new Promise(g => P.mod.omen.suche(P.mod.omen.sauber({}), {fertig: g})).then(r => r) , null).catch(() => null) || null;
    ok('looking for an order never makes it worse', !such || such.nach >= such.vor, such);
  },
  logos: async () => {
    const t = await auf(), {p: s} = t; await lauf(t, 6);
    await s.locator('[data-act="mb.logos"]').click(); await lauf(t, 6);
    const x = await s.locator('.mb-logos').innerText();
    ok('names, chances and hours in words', /Alpha mission/.test(x) && /\d+% to hold/.test(x) && /average chance/.test(x) && /Parked: Delta/.test(x), x.slice(0, 500));
    ok('at the plates only their number, the words are in the panel', (await s.locator('.mb-tn').innerText()).split(/\s+/).filter(Boolean).join() === '1,2,3', await s.locator('.mb-tn').innerText());
    await s.locator('.mb-rl [data-act="mb.mission"][data-id=beta]').first().click(); await lauf(t, 3);
    await s.locator('[data-act="mb.wege"]').click(); await lauf(t, 2);
    ok('ways out for the chosen mission', (await s.locator('.mb-wl li').count()) >= 3);
    await s.locator('[data-act="mb.weg"]').first().click(); await lauf(t, 4);
    ok('trying one opens a trial', await s.evaluate(() => P.mod.board.probe()));
    ok('the tools for a mission cover no other button', await s.evaluate(() => document.querySelector('.mb-wahl').getBoundingClientRect().right < document.querySelector('.mb-un').getBoundingClientRect().left));
    ok('before and after in a table', /Trial/.test(await s.locator('.mb-tb').first().innerText()));
    ok('no sideways overflow', (await t.ueber()) <= 0);
    await s.locator('[data-act="fc.weg"]').click(); await s.clock.runFor(200);
    ok('the forecast explains the order', /priority/.test(await s.locator('dialog[open]').innerText()));
  },
  stil: async () => {
    const t = await auf(), {p: s} = t; await lauf(t, 24);
    const lage = () => s.evaluate(() => {const b = P.mod.board; return JSON.stringify([...b.orte()].map(([i, q]) => [i, Math.round(q.zu.x), Math.round(q.zu.y), +q.zu.h.toFixed(4)]))}), bild = () => s.evaluate(() => {const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 96; c.height = 64; g.drawImage(P.mod.board.leinwand, 0, 0, 96, 64); const d = g.getImageData(0, 0, 96, 64).data; let n = 0; const l = []; for (let i = 0; i < d.length; i += 4) l.push(d[i] + d[i + 1] + d[i + 2]); return l});
    const v = await lage(), B = [], K = s.locator('[data-act="mb.stil"]'), namen = [];
    for (let i = 0; i < 3; i++) {B.push(await bild()); namen.push(await s.evaluate(() => P.mod.board.stil)); await K.click(); await s.mouse.move(700, 895); await lauf(t, 26); ok('the drawing changes, places and numbers stay: ' + namen[i], (await lage()) === v)}
    ok('one button, three styles, then the first again', namen.join() === 'baum,dom,chip' && (await s.evaluate(() => P.mod.board.stil)) === 'baum', namen);
    const ab = (a, b) => a.reduce((n, w, i) => n + (Math.abs(w - b[i]) > 40 ? 1 : 0), 0) / a.length;
    ok('the whole picture is different', ab(B[0], B[1]) > .12 && ab(B[1], B[2]) > .12 && ab(B[0], B[2]) > .08, [ab(B[0], B[1]), ab(B[1], B[2]), ab(B[0], B[2])]);
    ok('nothing in the plan has changed', (await s.evaluate(() => P.undo.length)) === 0);
    /* The mathematics behind the drawings */
    const r = await s.evaluate(() => {const M = P.mod.boardStil, b = P.mod.board, w = M.stammbaum(b.C), tiefe = k => k.k ? k.k.every(q => q.h <= k.h + 1e-9 && tiefe(q)) : true, L = M.verlege({R: 300, form: () => 'kreis', M: new Map(), B: {von: new Map()}, Z: {kern: {x: 0, y: 0, r: 40}}}, [{a: [-200, 0], b: [200, 0], r: 4}, {a: [0, -200], b: [0, 200], r: 4}]), F = M.foil(5);
      return {blaetter: w.l.length, tiefe: tiefe(w), winkel: L.every(l => l.every((p, i) => {if (!i) return true; const dx = Math.abs(p[0] - l[i - 1][0]), dy = Math.abs(p[1] - l[i - 1][1]); return dx < .5 || dy < .5 || Math.abs(dx - dy) < .5})), kern: L[0].slice(1).every((p, i) => {const q = L[0][i]; for (let k = 0; k <= 20; k++) if (Math.hypot(q[0] + (p[0] - q[0]) * k / 20, q[1] + (p[1] - q[1]) * k / 20) < 38) return false; return true}), foil: F.length === 5 && F.every((l, i) => Math.hypot(l.at(-1)[0] - F[(i + 1) % 5][0][0], l.at(-1)[1] - F[(i + 1) % 5][0][1]) < 1e-9)}});
    ok('kinship: every mission once, joints further in lie deeper', r.blaetter === 3 && r.tiefe, r);
    ok('lanes run in eight directions and around the core', r.winkel && r.kern, r);
    ok('neighboring foils meet in a cusp', r.foil, r);
  },
  ritual: async () => {
    const lang = 'Finish the extraordinarily long dissertation about interdisciplinary communication', t = await auf({mehr: {alpha: {t: lang, b: 'geld', st: 'offen', ord: 100, e: tag(60)}}}), {p: s} = t; await lauf(t, 24);
    await s.mouse.click(...await ort(t, 'alpha')); await lauf(t, 8);
    const G = s.locator('.mr-g'), x = await G.innerText();
    ok('a click opens the large pop-up with name, date, chance and steps', x.includes(lang) && /Target date/.test(x) && /Chance of keeping it\s+\d+%/.test(x) && /0 of 4/.test(x), x);
    const m = await s.evaluate(() => {const g = document.querySelector('.mr-g'), l = [...g.querySelectorAll('b,h3,p,dt,dd')].filter(e => e.offsetParent), gr = new Set(l.map(e => getComputedStyle(e).fontSize)), fa = new Set(l.map(e => getComputedStyle(e).fontFamily)), z = l.map(e => parseFloat(getComputedStyle(e).lineHeight) / parseFloat(getComputedStyle(e).fontSize)); let eng = 0; for (const d of g.querySelectorAll('dl>div')) {const [a, b] = [...d.children].map(e => {const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect()}); if (b.left - a.right < 14) eng++} const r = g.getBoundingClientRect(), q = P.mod.board.orte().get('alpha'), p = P.mod.board.kamera.p(q.x, q.y, 0), c = P.mod.board.leinwand.getBoundingClientRect(), X = p[0] + c.left, Y = p[1] + c.top; return {gr: [...gr], fa: fa.size, z: Math.min(...z), eng, frei: X + q.r < r.left || X - q.r > r.right, breite: g.scrollWidth - g.clientWidth}});
    ok('one family, two sizes, wide lines', m.gr.length === 2 && m.fa === 1 && m.z >= 1.39, m);
    ok('words keep their distance and nothing is cut off', !m.eng && m.breite <= 0, m);
    ok('it does not cover its plate', m.frei, m);
    const b = () => s.evaluate(() => document.querySelector('.mr-g canvas').toDataURL()), b0 = await b(); await lauf(t, 4);
    ok('the circle turns', (await b()) !== b0);
    ok('it is complete for a screen reader', (await G.getAttribute('aria-label')) === lang);
    await s.locator('[data-act="mr.zu"]').click(); await lauf(t, 3);
    ok('closed, the mission stays selected', !(await G.isVisible()) && (await s.evaluate(() => P.mod.board.wahl)) === 'alpha');
    await s.mouse.click(...await ort(t, 'beta')); await lauf(t, 6);
    ok('the next mission opens it again', /Beta mission/.test(await G.innerText()));
    await s.keyboard.press('Escape'); await lauf(t, 3); ok('Escape closes it', !(await G.isVisible()));
    await s.mouse.move(...await ort(t, 'gamma')); await s.clock.runFor(200); const k = s.locator('.mr-k');
    ok('resting on a plate shows the small one', await k.isVisible() && /Gamma mission/.test(await k.innerText()));
    await s.mouse.move(5, 895); await s.clock.runFor(100); ok('and it goes with the pointer', !(await k.isVisible()));
    const h = await auf({w: 390, h: 780, touch: true}); await lauf(h, 20); await h.p.touchscreen.tap(...await ort(h, 'alpha')); await lauf(h, 10);
    const hr = await h.p.evaluate(() => {const g = document.querySelector('.mr-g'), r = g.getBoundingClientRect(), q = P.mod.board.orte().get('alpha'), c = P.mod.board.leinwand.getBoundingClientRect(), p = P.mod.board.kamera.p(q.x, q.y, 0); return {da: !g.hidden, frei: p[1] + c.top + q.r < r.top, drin: r.left >= 0 && r.right <= innerWidth, zu: g.querySelector('.mr-x').getBoundingClientRect().height}});
    ok('on the phone a sheet, the board makes room above it', hr.da && hr.frei && hr.drin && hr.zu >= 40 && (await h.ueber()) <= 0, hr);
  },
  langsam: async () => {
    const t = await auf(), st = () => t.p.evaluate(() => [P.mod.board.leicht, P.mod.board.leinwand.width]), halte = ms => t.p.evaluate(ms => {Object.defineProperty(Look, 'last', {configurable: true, get: () => ms, set() {}})}, ms);
    await halte(16); await lauf(t, 20); const a = await st(); ok('a device that keeps up gets the full picture', a[0] === 0, a);
    await halte(70); await lauf(t, 60); const b = await st(); ok('a slow one gets fewer dots and less glow, in steps', b[0] === 3 && b[1] <= a[1], [a, b]);
    ok('and the pauses between two pictures become longer', await t.p.evaluate(() => {const r = window.setTimeout, z = [], von = performance.now(); window.setTimeout = (f, ms) => {z.push(ms); return 0}; Look.spaeter(() => {}, 80); Object.defineProperty(Look, 'last', {configurable: true, writable: true, value: 16}); Look.spaeter(() => {}, 80); window.setTimeout = r; return z[0] > z[1] * 1.8}));
    await lauf(t, 4); ok('it stays light until the page is loaded again', (await st())[0] === 3); ok('the board still answers', (await t.p.evaluate(() => P.mod.board.treffer().filter(z => z.art === 'mission').length)) === 3);
  },
  ruhe: async () => {
    const t = await auf({ruhe: true, mv: false}); await lauf(t, 6);
    const n = await t.p.evaluate(async () => {const c = document.getElementById('mbHolo'), a = c.toDataURL(); P.mod.board.an(); await new Promise(r => setTimeout(r, 200)); return {gleich: a === c.toDataURL(), voll: a.length > 60000, m: P.mod.board.treffer().filter(z => z.art === 'mission').length}}).catch(e => String(e));
    ok('without motion the board stands still and is complete', n.gleich && n.voll && n.m === 3, n);
  },
  handy: async () => {
    for (const w of [390, 360]) {
      const t = await auf({w, h: 780, touch: true, dsf: 2}), {p: s} = t; await lauf(t, 20);
      const b = await s.locator('#tabs button').evaluateAll(l => l.filter(b => b.offsetParent).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).map(b => [b.dataset.nav || b.id, b.scrollWidth - b.clientWidth]));
      ok('bar: battlefield, board, plus, today, plan, more', b.map(z => z[0]).join() === 'schlachtfeld,missionen,hn-plus,heute,plan,hn-mehr' && b.every(z => z[1] <= 0), b);
      ok('no sideways overflow and nothing to scroll', (await t.ueber()) <= 0 && await s.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), await s.evaluate(() => [document.documentElement.scrollHeight, innerHeight]));
      await s.locator('[data-act="mb.probe"]').tap(); await lauf(t, 3); await s.evaluate(() => P.mod.board.waehle('alpha')); await lauf(t, 3);
      const klein = await s.evaluate(() => [...document.querySelectorAll('.mbrett button:not(.mb-t)')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 40).map(b => b.dataset.act)), raus = await s.evaluate(() => [...document.querySelectorAll('.mbrett button:not(.mb-t)')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect()).filter(r => r.left < 0 || r.right > innerWidth + .5).length);
      ok('targets are large enough and inside', !klein.length && !raus, [klein, raus]);
      await s.locator('[data-act="mb.verwirf"]').tap(); await lauf(t, 8);
      if (w === 360) continue;
      const cdp = await t.c.newCDPSession(s), tip = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x, y}]});
      const wisch = async (von, nach, halt) => {await tip('touchStart', ...von); await s.clock.runFor(halt); for (let i = 1; i <= 6; i++) {await tip('touchMove', von[0] + (nach[0] - von[0]) * i / 6, von[1] + (nach[1] - von[1]) * i / 6); await s.clock.runFor(40)} await lauf(t, 2); await tip('touchEnd'); await lauf(t, 5)};
      const v = await ort(t, 'beta'), m = await s.evaluate(() => {const b = P.mod.board, r = b.leinwand.getBoundingClientRect(), p = b.kamera.p(0, 0, 0); return [p[0] + r.left, p[1] + r.top]}), nah = [m[0] + (v[0] - m[0]) * .5, m[1] + (v[1] - m[1]) * .5];
      await wisch(v, nah, 20);
      ok('a quick finger turns the board and changes nothing', (await ids(t)) === 'alpha,beta,gamma' && await s.evaluate(() => P.mod.board.blick.g || P.mod.board.blick.n) !== 0 && (await s.evaluate(() => P.S.v)) === 'missionen');
      await s.evaluate(() => P.mod.board.front()); await lauf(t, 14);
      await wisch(await ort(t, 'beta'), nah, 400);
      ok('held first, the mission comes along', (await ids(t)) === 'beta,alpha,gamma', await ids(t));
      await s.locator('[data-act="mb.logos"]').tap(); await lauf(t, 5);
      ok('Logos as a sheet at the bottom, the board stays in view', await s.evaluate(() => {const l = document.querySelector('.mb-logos').getBoundingClientRect(), b = document.querySelector('.mbrett').getBoundingClientRect(); return l.width >= innerWidth - 1 && l.top > b.top + 180}));
      ok('no sideways overflow with Logos', (await t.ueber()) <= 0);
    }
  }
});
