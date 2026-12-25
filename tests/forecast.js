/* Forecast that learns, enemies on the battlefield, Mission Board. The plans are made by hand, so the result is known beforehand. */
const T = require('./lib'), {ok} = T;
const HEUTE = '2027-09-15', tag = n => new Date(Date.parse(HEUTE) + n * 864e5).toISOString().slice(0, 10);
const UI = {start: {weg: 1, hin: 1}};
/* Three goals: “Late” missed eleven of twelve deadlines, “Punctual” kept all of them, “Fresh” has no past */
function plan(o = {}) {
  const items = {}, x = {};
  [['spaet', 'Late goal', 'geld'], ['puenkt', 'Punctual goal', 'beruf'], ['frisch', 'Fresh goal', 'leben']].forEach(([i, t, b], g) => {
    items[i] = {t, b, st: 'offen', ord: (g + 1) * 100, s: tag(-200), e: tag(151)};
    if (g < 2 && !o.ohne) for (let k = 0; k < 12; k++) items[i + '-a' + k] = {t: 'Earlier ' + k, p: i, st: 'fertig', ord: k, h: 1, e: tag(-150 + k * 10), d: tag(-150 + k * 10 + (g === 0 && k ? 6 : -1))};
    items[i + '-1'] = {t: 'Next step of ' + t, p: i, st: 'offen', ord: 50, h: 2, e: tag(40)};
    items[i + '-2'] = {t: 'Later step of ' + t, p: i, st: 'offen', ord: 60, h: 2, e: tag(150)};
  });
  return {items, x, cap: 20, ...o.mehr};
}
const auf = o => T.auf({plan: plan(o), jetzt: HEUTE + 'T10:00:00', ui: UI, ...o});
const p = (t, i) => t.p.evaluate(i => P.mod.vorhersage.schritt(i).p, i);
const ordnung = t => t.p.evaluate(() => P.mod.board.ziele().map(x => x.id).join());
const zurueck = t => t.p.evaluate(() => P.doUndo());

T.teile({
  lernen: async () => {
    const t = await auf({}), a = await p(t, 'spaet-1'), b = await p(t, 'puenkt-1'), c = await p(t, 'frisch-1');
    ok('the past decides: late > fresh > punctual', a > c && c > b, [a, c, b]);
    ok('late is more likely than not, punctual is not', a > .5 && b < .3, [a, b]);
    ok('between 0 and 1', [a, b, c].every(v => v > 0 && v < 1));
    const r = await t.p.evaluate(() => ({e: P.mod.vorhersage.erfahrung().n, k: P.mod.vorhersage.erfahrung().k, g: P.mod.vorhersage.gruende(P.mod.vorhersage.schritt('spaet-1')).map(z => z.t).join('|'), r: P.mod.vorhersage.pruefung().rueck}));
    ok('24 deadlines, 11 missed', r.e === 24 && r.k === 11, r);
    ok('names the reason', /late/.test(r.g), r.g);
    ok('knows more than the average on the past', r.r && r.r.fehler < r.r.stumpf, r.r);
    /* Every new experience counts: three more kept deadlines lower the risk */
    await t.p.evaluate(tage => {const ops = tage.map((d, i) => ['neu' + i, {t: 'Kept', p: 'spaet', st: 'fertig', ord: 70 + i, h: 1, e: d, d}]); P.save(ops, 'x')}, [tag(-9), tag(-6), tag(-3), tag(-2)]);
    const a2 = await p(t, 'spaet-1');
    ok('kept deadlines lower the risk', a2 < a - .02, [a, a2]);
    /* Postponing raises it */
    await t.p.evaluate(() => P.save([['frisch-1', {...P.it('frisch-1'), vs: 4}]], 'x'));
    ok('postponing raises the risk', (await p(t, 'frisch-1')) > c + .05);
  },
  rechnung: async () => {
    const t = await auf({ohne: true});
    const r = await t.p.evaluate(tg => {
      const V = P.mod.vorhersage; P.save([['frisch-1', {...P.it('frisch-1'), e: tg[2]}]], 'x'); const a = V.schritt('frisch-1').p;
      P.save([['vor', {t: 'Before', p: 'frisch', st: 'offen', ord: 1, h: 2, e: tg[0]}], ['frisch-1', {...P.it('frisch-1'), dp: 'vor'}]], 'x');
      const b = V.schritt('frisch-1');
      P.save([['vor', {...P.it('vor'), dp: 'frisch-1'}]], 'x');
      const kreis = V.schritt('frisch-1').p, ueber = V.schritt('vor');
      P.save([['frisch-2', {...P.it('frisch-2'), h: 900, e: tg[1]}]], 'x');
      return {a, b: b.p, pV: b.pV, kreis, ueber: ueber.p, ue: ueber.ueber, voll: V.schritt('frisch-2').p, f: [0, .49, .5, .75, .999, 1].map(V.feinde), ohne: V.schritt('frisch-2') && V.ziel('frisch').p};
    }, [tag(-4), tag(20), tag(8)]);
    ok('an overdue predecessor hands on its delay', r.pV > .05 && r.b > r.a, r);
    ok('a circle of predecessors ends', r.kreis > 0 && r.kreis <= 1, r);
    ok('overdue counts as missed', r.ueber === 1 && r.ue);
    ok('900 hours in 20 days do not work', r.voll > .9, r.voll);
    ok('number of enemies grows from 0 to 7', r.f.join() === '0,0,1,4,7,7', r.f);
  },
  leer: async () => {
    const t = await T.auf({plan: 'leer', jetzt: HEUTE + 'T10:00:00', ui: UI, ansicht: 'missionen'});
    ok('empty board says how it fills', (await t.p.locator('#view').innerText()).includes('No missions yet'));
    await t.p.evaluate(() => P.mod.vorhersage && document.querySelector('[data-act="fc.weg"]'));
    await t.p.evaluate(() => P.save([['z', {t: 'Alone', b: 'leben', st: 'offen', ord: 1}]], 'x'));
    await t.p.clock.runFor(600);
    ok('a new goal appears by itself', (await t.p.locator('.mb-r').count()) === 1);
    ok('without dates it invents nothing', (await t.p.locator('.mb-r').innerText()).includes('No date to hold yet'));
  },
  feinde: async () => {
    const t = await auf({}), f = () => t.p.evaluate(() => {Karte.male(); return Object.fromEntries(Karte.feinde.bestand.flatMap(z => z.o.cell.list.map(q => [q.x.id, z.l.n])))});
    await t.p.clock.runFor(1500);
    const a = await f();
    ok('enemies at the late goal', a['spaet-1'] > 0, a);
    ok('shield at the punctual goal', a['puenkt-1'] === 0, a);
    /* Chess pieces: the leader is the threat level, a tapped peak shows its whole army */
    const heer = await t.p.evaluate(() => Figuren.HEER.map(h => [h.length, h.length ? Math.max(...h) - h[0] : 0, Figuren.stufe(h.length)]));
    ok('one to seven pieces, the strongest leads', heer.every(([n, d], i) => n === i && d === 0), heer);
    ok('the threat level grows from pawn to king', heer.map(h => h[2]).join() === '0,1,2,3,4,5,6,6', heer);
    const wahl = id => t.p.evaluate(id => {const z = Karte.feinde.bestand.find(z => z.o.cell.list.some(q => q.x.id === id)); Karte.innen.select(z.o.i, z.o.j)}, id);
    await wahl('spaet-1');
    await t.p.clock.runFor(1200);
    const s = await t.p.locator('#threatZ').innerText();
    ok('the tapped peak shows all its pieces', await t.p.evaluate(() => {Karte.male(); const z = Karte.feinde.bestand.find(z => z.o.selected); return z.E.length === z.l.n && z.E.find(e => !e.k).art === Figuren.stufe(z.l.n) - 1}));
    ok('panel names the piece and its level', /Threat level [1-6] of 6: (pawn|knight|bishop|rook|queen|king)/.test(s), s);
    ok('symbol key explains six pieces', (await t.p.locator('#figurenZ li').count()) === 6);
    ok('panel says it in words', /will probably miss its deadline/.test(s) && /%/.test(s), s);
    await t.p.locator('#threatZ .tz-b').click();
    await t.p.clock.runFor(300);
    ok('sheet with reasons and what helps', /Why/.test(await t.p.locator('dialog[open]').innerText()));
    await t.p.keyboard.press('Escape');
    /* Completing the steps drives the enemies away */
    await t.p.evaluate(() => P.save([['spaet-1', {...P.it('spaet-1'), st: 'fertig', d: P.today()}]], 'x'));
    await t.p.clock.runFor(2500);
    ok('no enemies without open steps', !(await f())['spaet-1']);
    await t.p.evaluate(() => P.schalte('feinde', false));
    await t.p.clock.runFor(500);
    ok('switched off, nothing remains', (await t.p.evaluate(() => {Karte.male(); return Karte.feinde.bestand.length})) === 0 && !(await t.p.locator('#threatZ').isVisible()));
  },
  ruhe: async () => {
    const t = await auf({ruhe: true, mv: false});
    await t.p.clock.runFor(1500);
    const n = await t.p.evaluate(() => {
      const z = Karte.feinde.bestand.find(z => z.l.n), d = () => document.getElementById('topo').toDataURL();
      Karte.male(); const a = d(); Karte.male(); return {gleich: a === d(), n: z.E.length, mv: document.documentElement.dataset.mv};
    });
    ok('without motion the enemies stand still and are there', n.gleich && n.n > 0, n);
  },
  einfach: async () => {
    const t = await auf({ansicht: 'missionen'}), {p: s} = t;
    ok('opens simple', (await s.locator('[data-act="mb.art"][aria-pressed=true]').innerText()) === 'Simple' && (await s.locator('.mb-r').count()) === 3);
    ok('all goals in their order', (await ordnung(t)) === 'spaet,puenkt,frisch');
    await s.locator('[data-act="mb.runter"][data-id=spaet]').click();
    await s.clock.runFor(400);
    ok('arrow moves down', (await ordnung(t)) === 'puenkt,spaet,frisch', await ordnung(t));
    ok('the plan has the same order', (await s.evaluate(() => P.kids('').map(x => x.id).join())) === 'puenkt,spaet,frisch');
    await zurueck(t);
    ok('one undo takes it back', (await ordnung(t)) === 'spaet,puenkt,frisch');
    await s.clock.runFor(400);
    const a = await s.locator('.mb-r[data-id=frisch] .mb-nr').boundingBox(), b = await s.locator('.mb-r[data-id=spaet] .mb-nr').boundingBox();
    await s.mouse.move(a.x + 5, a.y + 8); await s.mouse.down(); await s.mouse.move(a.x + 8, a.y - 30, {steps: 4}); await s.mouse.move(b.x + 5, b.y + 8, {steps: 6}); await s.clock.runFor(100); await s.mouse.up();
    await s.clock.runFor(500);
    ok('dragged to the top', (await ordnung(t)).startsWith('frisch'), await ordnung(t));
    await s.locator('.mb-o summary').click();
    await s.clock.runFor(1500);
    ok('says what the order changes', /top to bottom/.test(await s.locator('.mb-o').innerText()));
    await s.locator('.mb-q').first().click();
    await s.clock.runFor(300);
    ok('front line explains itself', /Experience/.test(await s.locator('dialog[open]').innerText()));
  },
  komplex: async () => {
    const t = await auf({ansicht: 'missionen'}), {p: s} = t;
    await s.locator('[data-act="mb.art"][data-w=komplex]').click();
    await s.clock.runFor(500);
    ok('a card per goal, a group per area', (await s.locator('.mb-n').count()) === 3 && (await s.locator('.mb-h').count()) === 3);
    ok('enemies stand on the branch', (await s.locator('.mb-x').count()) > 0);
    const griff = async id => {const b = await s.locator(`[data-karte=${id}] .mb-c .mb-nr`).boundingBox(); return [b.x + 4, b.y + 6]},
      ziehe = async (von, nach) => {await s.mouse.move(...von); await s.mouse.down(); await s.mouse.move((von[0] + nach[0]) / 2, (von[1] + nach[1]) / 2, {steps: 5}); await s.mouse.move(...nach, {steps: 5}); await s.mouse.up(); await s.clock.runFor(400)},
      gruppe = id => s.evaluate(id => P.rec('mb/n/' + id)?.k, id), b4 = await s.evaluate(() => JSON.stringify(P.items()));
    await ziehe(await griff('spaet'), await griff('puenkt'));
    ok('dropped on another group it joins', (await gruppe('spaet')) === 'a:beruf', await gruppe('spaet'));
    ok('it does not cover the other card', await s.evaluate(() => {const [a, b] = ['spaet', 'puenkt'].map(i => document.querySelector('[data-karte=' + i + '] .mb-c').getBoundingClientRect()); return a.top >= b.bottom || b.top >= a.bottom}));
    ok('the goals themselves stay untouched', (await s.evaluate(() => JSON.stringify(P.items()))) === b4);
    const f = await s.locator('#mbFeld').boundingBox();
    await ziehe(await griff('spaet'), [f.x + f.width / 2, f.y + f.height - 40]);
    ok('dropped outside it stands alone', (await gruppe('spaet')) === '-', await gruppe('spaet'));
    await s.locator('[data-karte=puenkt] .mb-c').focus();
    const x0 = await s.evaluate(() => P.rec('mb/n/puenkt').x);
    await s.keyboard.press('ArrowRight'); await s.keyboard.press('ArrowRight'); await s.clock.runFor(1200);
    ok('arrow keys move the card', (await s.evaluate(() => P.rec('mb/n/puenkt').x)) === x0 + 48);
    await s.locator('[data-act="mb.neu"]').click(); await s.clock.runFor(200);
    await s.locator('dialog[open] input').first().fill('My group'); await s.keyboard.press('Enter'); await s.clock.runFor(500);
    ok('group of its own', (await s.locator('.mb-h.eigen').innerText()).includes('My group'));
    await s.locator('[data-act="mb.menue"][data-id=frisch]').click(); await s.clock.runFor(200);
    await s.locator('dialog[open] [data-act="mb.in"]', {hasText: 'My group'}).click(); await s.clock.runFor(400);
    ok('the menu does the same as dragging', (await s.evaluate(() => P.recs('mb/c/')[0].id === P.rec('mb/n/frisch').k)));
    await s.keyboard.press('Escape'); await s.clock.runFor(300);
    await s.locator('[data-act="mb.ordnung"]').click(); await s.clock.runFor(400);
    ok('tidying up forgets places and keeps groups', await s.evaluate(() => P.recs('mb/n/').every(r => r.x === undefined) && !!P.rec('mb/n/frisch').k));
    await s.evaluate(() => P.save([['frisch', null], ['frisch-1', null], ['frisch-2', null]], 'x'));
    ok('a deleted goal leaves nothing behind', await s.evaluate(() => !P.rec('mb/n/frisch')));
    ok('no sideways overflow', (await t.ueber()) <= 0);
  },
  handy: async () => {
    const t = await auf({w: 390, h: 844, touch: true}), {p: s} = t;
    await s.clock.runFor(800);
    await s.locator('#werkZ .mb-zu').tap(); await s.clock.runFor(600);
    ok('from the map to the board', (await s.locator('.mb-r').count()) === 3);
    ok('no sideways overflow', (await t.ueber()) <= 0);
    const klein = () => s.evaluate(() => [...document.querySelectorAll('.mb button:not([data-ed]),.mb-kopf button')].filter(b => b.offsetParent && b.closest('.mb-welt') === null && b.getBoundingClientRect().height < 32).map(b => b.dataset.act));
    ok('targets are large enough', !(await klein()).length, await klein());
    await s.locator('[data-act="mb.art"][data-w=komplex]').tap(); await s.clock.runFor(500);
    ok('mind map below each other', (await s.locator('.mb-n').count()) === 3 && (await t.ueber()) <= 0);
    /* Swiping in the map must not change the view */
    await s.evaluate(() => {const f = document.getElementById('mbFeld'), r = f.getBoundingClientRect(), z = (a, x) => {const q = new Touch({identifier: 1, target: f, clientX: x, clientY: r.top + 200}); f.dispatchEvent(new TouchEvent(a, {bubbles: true, cancelable: true, touches: a === 'touchend' ? [] : [q], changedTouches: [q]}))}; z('touchstart', 320); for (let x = 300; x > 60; x -= 30) z('touchmove', x); z('touchend', 60)});
    await s.clock.runFor(600);
    ok('a swipe stays in the mind map', (await s.evaluate(() => P.S.v)) === 'missionen');
  },
  gedaechtnis: async () => {
    const pl = plan(); pl.items['frisch-1'].e = tag(10);
    const t = await T.auf({plan: pl, jetzt: HEUTE + 'T10:00:00', ui: UI, ansicht: 'heute'});
    ok('looking changes nothing', await t.p.evaluate(() => !P.recs('fc/').length));
    await t.p.evaluate(() => P.save([['spaet-2', {...P.it('spaet-2'), h: 3}]], 'x'));
    const r = await t.p.evaluate(() => P.rec('fc/frisch-1'));
    ok('two weeks before the deadline the forecast is frozen', r && r.p > 0 && r.p <= 100 && r.e === tag(10), r);
    await t.p.evaluate(() => P.save([['frisch-1', {...P.it('frisch-1'), h: 40}]], 'x'));
    ok('and stays as it was', (await t.p.evaluate(() => P.rec('fc/frisch-1').p)) === r.p);
  },
  beispiel: async () => {
    const t = await T.auf({plan: 'leer', jetzt: HEUTE + 'T10:00:00', ui: UI}), r = [];
    const pl = await t.p.evaluate(() => JSON.parse(JSON.stringify(Beispiel.plan())));
    const u = await T.auf({plan: pl, jetzt: HEUTE + 'T10:00:00', ui: UI});
    await u.p.clock.runFor(1500);
    const n = await u.p.evaluate(() => Karte.feinde.bestand.map(z => z.l.n));
    ok('the example shows held and besieged peaks', n.filter(v => !v).length >= 5 && n.filter(v => v >= 5).length >= 3 && new Set(n).size >= 5, n);
    ok('the example has a group of its own', await u.p.evaluate(() => P.recs('mb/c/').length === 1));
  }
});
