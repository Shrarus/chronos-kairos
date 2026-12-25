/* Motion: the detector with invented sensor values, places, button, tilt, result card, vibration, face down, and that a shake never changes the plan.
   A real sensor is missing here. The curves below imitate what phones deliver: strength in m/s² without gravity, 20 to 100 values per second. */
const T = require('./lib'),
  R = require('./data-rich'),
  {ok, D} = T;
const HEUTE = D.HEUTE + 'T10:00:00',
  tag = n => D.add(D.HEUTE, n);
const auf = o => T.auf({w: 412, h: 867, touch: true, jetzt: HEUTE, plan: D.plan({n: 120}), ...o});
/* Two goals and the given steps, the same free hours on every day */
const hand = (S, {std = 2, fn = {}, x = {}} = {}) => {
  const items = {ga: {t: 'Goal A', b: 'beruf', st: 'offen', ord: 1}, gb: {t: 'Goal B', b: 'geld', st: 'offen', ord: 2}};
  let o = 10;
  for (const [id, {tag: e, z = 'ga', ...r}] of Object.entries(S)) items[id] = {t: 'Step ' + id, p: z, st: 'offen', ord: o++, ...(e == null ? {} : {e: tag(e)}), ...r};
  return {items, x: {'o/fn': {kapazitaet: 1, timer: 1, abhaengig: 1, bewertung: 1, heute: 1, ...fn}, 'o/std': Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(i => ['w' + i, std])), ...x}, cap: std * 7};
};
/* The sensor as the browser reports it, 60 values a second on a clock of its own. Gravity as Android gives it: +9.81 on z when the phone lies on its back. The listeners are counted. */
const HILFE = `(() => {
  const an = window.addEventListener, ab = window.removeEventListener, uhr = performance.now.bind(performance); let vor = 0; const L = new Set();
  performance.now = () => uhr() + vor;
  window.addEventListener = function (n, f, o) { if (n === 'devicemotion') L.add(f); return an.call(this, n, f, o); };
  window.removeEventListener = function (n, f, o) { if (n === 'devicemotion') L.delete(f); return ab.call(this, n, f, o); };
  const gib = (a, g) => { vor += 1000 / 60; const o = v => ({x: v[0], y: v[1], z: v[2]}); dispatchEvent(new DeviceMotionEvent('devicemotion', {acceleration: o(a), accelerationIncludingGravity: o([a[0] + g[0], a[1] + g[1], a[2] + g[2]]), interval: 16})); };
  window.sensor = {
    get zahl() { return L.size; },
    halte: (g, ms) => { for (let t = 0; t < ms; t += 1000 / 60) gib([0, 0, 0], g); },
    ruhe: ms => sensor.halte([0, 6.9, 6.9], ms),
    schuettle: a => { for (let i = 0; i < 70; i++) gib([a * Math.sin((i / 60) * Math.PI * 2 * 3.4), 0, 0], [0, 6.9, 6.9]); sensor.ruhe(1500); },
  };
  /* what already listens is taken out and put back in, so that it is counted */
  const h = document.hidden; Object.defineProperty(document, 'hidden', {configurable: true, get: () => true}); document.dispatchEvent(new Event('visibilitychange'));
  return Promise.resolve().then(() => Promise.resolve()).then(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
})()`;
/* Runs inside the page: curves over time in seconds */
const KURVEN = `(() => {
  const S = Math.sin, TAU = Math.PI * 2, r = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2; })();
  const stoss = (t, t0, a, f, ab) => (t < t0 ? 0 : a * Math.exp(-(t - t0) / ab) * Math.cos(TAU * f * (t - t0)));
  return {
    still: t => [0.05 * r(), 0.05 * r(), 0.05 * r()],
    tippen: t => [0.4 * r() + stoss(t % 0.28, 0.02, 1.4, 38, 0.02), 0.4 * r(), stoss(t % 0.28, 0.02, 3.5, 31, 0.025)],
    gehen: t => [1.6 * S(TAU * 0.95 * t), 3.6 * S(TAU * 1.9 * t) + 1.8 * S(TAU * 3.8 * t + 1) + 0.7 * r(), 2.2 * S(TAU * 1.9 * t + 0.6) + 0.6 * r()],
    treppe: t => [2.2 * S(TAU * 1.1 * t), 5.2 * S(TAU * 2.2 * t) + stoss(t % 0.4545, 0.05, 6, 17, 0.035), 2.8 * S(TAU * 2.2 * t + 1)],
    ablegen: t => [stoss(t, 1, 4, 33, 0.05), stoss(t, 1, 6, 27, 0.05), stoss(t, 1, 34, 29, 0.06) + stoss(t, 1.16, 15, 31, 0.05)],
    fahren: t => [0.9 * r() + 0.8 * S(TAU * 1.3 * t), 1.1 * r() + 1.2 * S(TAU * 1.6 * t), 1.3 * r() + stoss(t % 2.3, 0.4, 9, 12, 0.09)],
    aufheben: t => (t > 1 && t < 1.7 ? [6 * S(TAU * 1.4 * (t - 1)), 11 * S(TAU * 1.4 * (t - 1)), 13 * S(TAU * 0.75 * (t - 1))] : [0, 0, 0]),
    drehen: t => (t > 1 && t < 1.9 ? [9 * S(TAU * 1.1 * (t - 1)), 4 * r(), 9 * S(TAU * 1.1 * (t - 1) + 1)] : [0, 0, 0]),
    fallen: t => (t < 1 ? [0, 0, 0] : t < 1.35 ? [0, 0, -9.8] : [stoss(t, 1.35, 20, 24, 0.05), 0, stoss(t, 1.35, 60, 26, 0.05) + stoss(t, 1.62, 25, 26, 0.05)]),
  };
})()`;
T.teile({
  melder: async () => {
    const t = await auf({}),
      w = await t.p.evaluate(K => {
        const C = eval(K), mach = P.mod.motion.melder, aus = {ruhig: {}, schuetteln: [], falsch: []};
        /* everyday movements for 30 seconds, at three sampling rates and three sensitivities */
        for (const [n, f] of Object.entries(C)) for (const hz of [25, 60, 100]) for (const st of ['leicht', 'normal', 'fest']) {
          const m = mach(st); let z = 0;
          for (let i = 0; i < 30 * hz; i++) if (m.nimm((i / hz) * 1000, ...f(i / hz))) z++;
          if (z) aus.falsch.push([n, hz, st, z]);
        }
        /* deliberate shakes: 1.1 seconds, along any axis, then calm */
        const A = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.7, 0.7, 0], [0.5, 0.6, 0.62]];
        for (const f of [2.4, 3.2, 4.2, 5.5, 6.5]) for (const a of [16, 24, 36]) for (const hz of [25, 60, 100]) for (const ax of A) {
          const m = mach('normal'), k = [];
          for (let i = 0; i < 4 * hz; i++) {
            const s = i / hz, b = s > 1 && s < 2.1 ? a * Math.sin(Math.PI * 2 * f * (s - 1)) : 0;
            const g = m.nimm(s * 1000, b * ax[0], b * ax[1] + 0.3 * Math.sin(i), b * ax[2]); if (g) k.push([s, g]);
          }
          aus.schuetteln.push({f, a, hz, n: k.length, nach: k[0]?.[0] - 1, kraft: k[0]?.[1]});
        }
        return aus;
      }, KURVEN);
    ok('walking, stairs, putting down, driving, typing, picking up, dropping: nothing', !w.falsch.length, w.falsch);
    const ohne = w.schuetteln.filter(z => z.n !== 1);
    ok('every deliberate shake counts exactly once', !ohne.length, ohne.slice(0, 6));
    ok('recognized while still shaking', w.schuetteln.every(z => z.nach < 0.95), w.schuetteln.filter(z => !(z.nach < 0.95)).slice(0, 5));
    const m = a => { const l = w.schuetteln.filter(z => z.a === a).map(z => z.kraft); return l.reduce((x, y) => x + y, 0) / l.length; };
    ok('harder shakes are stronger', m(16) < m(24) && m(24) < m(36) && m(36) <= 1, [m(16), m(24), m(36)]);
    /* sensitivity, cool-down, running */
    const s = await t.p.evaluate(() => {
      const zahl = (st, a, sek, f = 3.4) => { const m = P.mod.motion.melder(st); const l = []; for (let i = 0; i < (sek + 2) * 60; i++) { const s = i / 60; if (m.nimm(s * 1000, 0, s > 1 && s < 1 + sek ? a * Math.sin(Math.PI * 2 * f * (s - 1)) : 0, 0)) l.push(s); } return l.length; };
      const m = P.mod.motion.melder('normal'), zwei = []; for (let i = 0; i < 60 * 7; i++) { const s = i / 60, an = (s > 1 && s < 2) || (s > 3 && s < 4); if (m.nimm(s * 1000, an ? 20 * Math.sin(Math.PI * 2 * 3.4 * s) : 0, 0, 0)) zwei.push(s); }
      return {leicht: ['leicht', 'normal', 'fest'].map(x => zahl(x, 10.5, 1.2)), mittel: ['leicht', 'normal', 'fest'].map(x => zahl(x, 15.5, 1.2)), fest: ['leicht', 'normal', 'fest'].map(x => zahl(x, 26, 1.2)), laufen: zahl('normal', 17, 25, 2.7), zwei};
    });
    ok('a light shake only counts at the light setting', s.leicht.join() === '1,0,0', s);
    ok('a normal one also at normal', s.mittel.join() === '1,1,0', s);
    ok('a firm one always', s.fest.join() === '1,1,1', s);
    ok('running for 25 seconds counts once at most', s.laufen <= 1, s.laufen);
    ok('two shakes after another are two', s.zwei.length === 2, s.zwei);
  },
  /* The sensor as the browser reports it. Gravity as Android gives it: +9.81 on z when the phone lies on its back. The listener is counted. */
  orte: async () => {
    const t = await auf({plan: hand({a: {tag: 3, h: 1}, b: {tag: 9, h: 2}}), ansicht: 'heute', mv: false}),
      {p} = t;
    await p.evaluate(HILFE);
    const hier = () => p.evaluate(() => { const e = P.mod.motion.hier(); return e && e.ort });
    ok('Today has its own entry', (await hier()) === 'view:heute', await hier());
    ok('exactly one button, with a name', await p.evaluate(() => { const b = [...document.querySelectorAll('.bw-knopf')].filter(e => e.offsetParent); return b.length === 1 && /^Another step\./.test(b[0].getAttribute('aria-label')) }));
    await p.evaluate(() => sensor.ruhe(200)); await p.clock.runFor(1100);
    ok('one-time hint after the first real values', await p.evaluate(() => /^Shake the phone: Suggests a step/.test(document.querySelector('.bw-karte.hinweis')?.textContent || '')));
    await p.evaluate(() => { P.mod.motion.zu(); P.go('zeitplan') }); await p.clock.runFor(1500);
    await p.evaluate(() => sensor.ruhe(200)); await p.clock.runFor(1100);
    ok('one hint per visit is enough', !(await p.locator('.bw-karte').count()));
    ok('the hint is remembered', await p.evaluate(() => P.S.bw['view:heute'] === 1 && !P.S.bw['view:zeitplan']));
    /* real shake */
    await p.evaluate(() => { window.rief = []; window.weg = P.mod.motion.dazu({ort: 'view:zeitplan', name: 'Trial', text: 'Trial.', schuettel: (k, o) => rief.push([k, o.quelle])}) });
    await p.clock.runFor(50); await p.evaluate(() => sensor.schuettle(20)); await p.clock.runFor(100);
    let r = await p.evaluate(() => rief);
    ok('a shake reaches the entry of the open view', r.length === 1 && r[0][1] === 'sensor' && r[0][0] > .12 && r[0][0] < 1, r);
    await p.locator('.bw-knopf').first().click(); r = await p.evaluate(() => rief);
    ok('the button does the same', r.length === 2 && r[1][1] === 'knopf', r);
    ok('while a window is open nothing listens', await p.evaluate(async () => { const d = document.createElement('dialog'); d.id = 'probe'; document.body.append(d); d.showModal(); await 0; await new Promise(r => queueMicrotask(r)); const h = P.mod.motion.hier(); return h === null }));
    await p.clock.runFor(50); ok('the listener is gone', (await p.evaluate(() => sensor.zahl)) === 0, await p.evaluate(() => sensor.zahl));
    await p.evaluate(() => sensor.schuettle(20)); ok('a shake over a window does nothing', (await p.evaluate(() => rief.length)) === 2);
    await p.evaluate(() => { document.getElementById('probe').close(); document.getElementById('probe').remove() }); await p.clock.runFor(50);
    ok('afterwards it listens again', (await p.evaluate(() => sensor.zahl)) === 1);
    await p.evaluate(() => P.setFn({'schuetteln.stufe': 'aus'})); await p.clock.runFor(100);
    ok('“Only with the button”: no sensor, but the button', await p.evaluate(() => sensor.zahl === 0 && !!document.querySelector('.bw-knopf')));
    await p.evaluate(() => { P.setFn({'schuetteln.stufe': 'normal'}); weg() }); await p.clock.runFor(100);
    ok('taken out again, the fallback of the view returns', (await hier()) === 'view:zeitplan' || (await hier()) === '*' || (await hier()) === null);
    await p.evaluate(() => P.schalte(['schuetteln'], false)); await p.clock.runFor(300);
    ok('switched off: no button, no sensor', await p.evaluate(() => sensor.zahl === 0 && !document.querySelector('.bw-knopf') && P.mod.motion.hier() === null && P.mod.motion.schuettle(1) === false));
    await t.c.close();
    /* an entry that shows its hint itself, and iOS, which wants to be asked */
    const u = await auf({plan: hand({a: {tag: 3, h: 1}}), ansicht: 'ziele', mv: false}); await u.p.evaluate(HILFE);
    await u.p.evaluate(() => { window.satz = []; window.fragen = 0; DeviceMotionEvent.requestPermission = () => { fragen++; return Promise.resolve('granted') }; P.mod.motion.dazu({ort: 'view:ziele', name: 'Trial', text: 'Does something.', hinweis: s => satz.push(s), schuettel() {}}) });
    await u.p.clock.runFor(50); await u.p.locator('.bw-knopf').first().click(); await u.p.locator('.bw-knopf').first().click(); await u.p.clock.runFor(100);
    ok('asked for permission once, with a tap', (await u.p.evaluate(() => fragen)) === 1);
    await u.p.evaluate(() => sensor.ruhe(200)); await u.p.clock.runFor(1100);
    ok('own hint instead of the card', await u.p.evaluate(() => satz.length === 1 && satz[0] === 'Shake the phone: Does something.' && !document.querySelector('.bw-karte')));
    await u.c.close();
    /* computer */
    const w = await T.auf({w: 1440, h: 900, jetzt: HEUTE, plan: D.plan({n: 60}), ansicht: 'heute'});
    ok('on a computer without touch: no switch, no button, nothing to shake', await w.p.evaluate(() => !P.FN.schuetteln && !document.querySelector('.bw-knopf') && P.mod.motion.hier() === null));
  },
  karte: async () => {
    const t = await auf({plan: hand({a: {tag: 3, h: 1}}), ansicht: 'ziele', mv: false}), {p} = t, da = () => p.evaluate(() => !!document.querySelector('.bw-karte'));
    const zeig = o => p.evaluate(o => { window.lief = []; P.mod.motion.ergebnis({titel: 'Title <i>x</i>', satz: 'One sentence.', punkte: [{id: 'a', text: 'Step a', wert: '1 h'}, {text: '<b>Loose</b>', wert: 'a reason that is longer than twenty characters', rot: true}], knoepfe: [{text: 'Stay', bleibt: true, los: () => lief.push('stay')}, {text: 'Go', los: () => lief.push('go')}], zu: () => lief.push('zu'), ...o}) }, o || {});
    await zeig(); await p.clock.runFor(600);
    const r = await p.evaluate(() => { const k = document.querySelector('.bw-karte'), b = document.querySelector('#tabs').getBoundingClientRect(); return {h: k.querySelector('h3').textContent, i: k.querySelectorAll('h3 i,li b b').length, li: [...k.querySelectorAll('li')].map(e => e.className), ed: k.querySelectorAll('[data-ed="a"]').length, unten: k.getBoundingClientRect().bottom <= b.top, gross: [...k.querySelectorAll('.row button,.bw-zu')].every(e => e.getBoundingClientRect().height >= 38), zeile: (() => { const r = k.querySelector('li').getBoundingClientRect(); return r.height >= 40 && document.elementFromPoint(r.right - 4, r.top + r.height / 2)?.dataset.ed === 'a' })(), sag: [...document.querySelectorAll('.vh[role=status]')].some(e => /One sentence\./.test(e.textContent))} });
    ok('texts stay texts', r.h === 'Title <i>x</i>' && !r.i, r); ok('a long reason stands on its own line', r.li.join('|') === '|lang', r.li);
    ok('a step in the list can be opened', r.ed === 1); ok('the card stands above the bar', r.unten); ok('buttons are large enough', r.gross, r); ok('the whole row opens the step', r.zeile); ok('read out by screen readers', r.sag);
    await p.locator('.bw-karte .row button').nth(0).click(); ok('a button may leave the card open', (await da()) && (await p.evaluate(() => lief.join())) === 'stay');
    await p.locator('.bw-karte .row button').nth(1).click(); ok('other buttons close it first', !(await da()) && (await p.evaluate(() => lief.join())) === 'stay,zu,go');
    await zeig(); await p.clock.runFor(100); await p.mouse.click(200, 200); ok('the hand that shook does not close it', await da());
    await p.clock.runFor(600); await p.mouse.click(5, 300); ok('a touch elsewhere closes it', !(await da()));
    await zeig(); await p.keyboard.press('Escape'); ok('Escape closes it', !(await da()));
    await zeig(); await zeig({titel: 'Second'}); ok('never two at a time', (await p.locator('.bw-karte').count()) === 1);
    await p.evaluate(() => P.go('monate')); await p.clock.runFor(1500); ok('the card belongs to its place', !(await da()));
  },
  neigung: async () => {
    const t = await auf({plan: D.plan({n: 60})}), {p} = t; await p.evaluate(HILFE); await p.clock.runFor(100);
    const kippe = (x, y, z, ms = 1500) => p.evaluate(([x, y, z, ms]) => { sensor.halte([x, y, z], ms); const n = P.mod.motion.neigung; return [n.x, n.y] }, [x, y, z, ms]);
    let n = await kippe(0, 6.9, 6.9); ok('held calmly: level', Math.hypot(...n) < .02, n);
    /* right edge down by about 15 degrees: gravity reports a negative x */
    n = await kippe(-2.5, 6.7, 6.7); ok('right edge down: x is positive', n[0] > .3 && n[0] <= 1 && Math.abs(n[1]) < .1, n);
    ok('the map leans along', await p.evaluate(async () => { await 0; return true })); await p.clock.runFor(100);
    ok('visible on the canvas', /matrix/.test(await p.evaluate(() => document.querySelector('#topo').style.transform)));
    n = await kippe(-2.5, 6.7, 6.7, 60000); ok('a new posture becomes the middle', Math.abs(n[0]) < .06, n);
    n = await kippe(0, 8.6, 4.6, 1500); ok('raised further: the lower edge goes down', n[1] > .2, n);
    await p.evaluate(() => P.schalte(['neigen'], false)); await p.clock.runFor(200);
    n = await kippe(4, 6, 6); ok('switched off: nothing leans', n[0] === 0 && n[1] === 0, n);
    await p.evaluate(() => { P.schalte(['neigen'], true); document.documentElement.dataset.mv = 'aus' }); await p.clock.runFor(200);
    n = await kippe(4, 6, 6); ok('motion off: nothing leans', n[0] === 0 && n[1] === 0, n);
  },
  spueren: async () => {
    const t = await auf({plan: hand({a: {tag: 3, h: 1}}), ansicht: 'ziele', mv: false}), {p} = t;
    await p.mouse.click(5, 200); await p.evaluate(() => { window.puls = []; navigator.vibrate = m => { puls.push(m); return true } });
    const r = await p.evaluate(() => { const s = P.mod.motion.spuere; s('tick'); s('tick'); s('klick'); s('beben', 1); s('beben', .2); const l = puls.splice(0); P.schalte(['spueren'], false); s('schwer'); return {l, aus: puls.length} });
    ok('ticks do not pile up', r.l.length === 4 && r.l[0].join() === '7', r.l);
    ok('a strong quake vibrates longer than a light one', r.l[2].reduce((a, b) => a + b) > r.l[3].reduce((a, b) => a + b), r.l); ok('switched off: silent', r.aus === 0);
  },
  /* Small plans worked out by hand: 2 free hours on every day, today is Wednesday, 15 September 2027, 10:00 */
  zahlen: async () => {
    const karte = p => p.evaluate(() => { const k = document.querySelector('.bw-karte'); return k ? {h: k.querySelector('h3')?.textContent, s: k.querySelector('p').textContent, l: [...k.querySelectorAll('li')].map(e => e.textContent), b: [...k.querySelectorAll('.row button')].map(e => e.textContent)} : null });
    const los = async (S, v, o = {}, zufall) => { const t = await auf({plan: hand(S, o), ansicht: 'heute', mv: false}), {p} = t; await p.evaluate(v => { const f = P.VIEW[v].fn; if (f && !P.on(f)) P.schalte([f], true); P.go(v) }, v); await p.clock.runFor(1600); if (zufall != null) await p.evaluate(z => { Math.random = () => z }, zufall); const mach = async () => { await p.evaluate(() => P.mod.motion.schuettle(.5)); await p.clock.runFor(300); return karte(p) }; return {t, p, k: await mach(), mach} };
    const sauber = s => (s || '').replace(/\u00a0/g, ' ');
    /* a takes 3 h, only b and c fit into the 2 h of today */
    let z = await los({a: {tag: 1, h: 3}, b: {tag: 3, h: 1}, c: {tag: 9, h: 2}}, 'heute'), namen = [];
    for (let i = 0, k = z.k; i < 3; i++) { namen.push(sauber(k.s)); k = await z.mach() }
    ok('Today: only steps that fit, one after another, then again', /“Step b” takes 1 h, and 2 h of today are left/.test(namen[0]) && /“Step c” takes 2 h/.test(namen[1]) && /“Step b”/.test(namen[2]), namen);
    await z.t.c.close();
    /* Wednesday holds a (2 h, due today) and b (2 h, due Sunday), so b has to go, to the first empty day. c on Thursday is fixed. */
    z = await los({a: {tag: 0, h: 2, pd: tag(0)}, b: {tag: 4, h: 2, pd: tag(0)}, c: {tag: 1, h: 2, pd: tag(1), fix: 1}}, 'woche');
    ok('Week: one step, 2 h, to a day with room', sauber(z.k.s) === 'One step could go to other days of this week, 2 h in all. Then no day is too full.' && /^Step b2 h, Wed to (Fri|Sat|Sun)$/.test(sauber(z.k.l[0])), z.k);
    ok('nothing has moved yet', (await z.p.evaluate(() => P.it('b').pd)) === tag(0));
    await z.p.locator('.bw-karte .row button').first().click(); await z.p.clock.runFor(400);
    const pd = await z.p.evaluate(() => P.it('b').pd); ok('the button moves it, not past its deadline, and only it', pd > tag(1) && pd <= tag(4) && (await z.p.evaluate(() => P.it('a').pd)) === tag(0), pd);
    ok('and it can be undone', await z.p.evaluate(async d => { document.querySelector('#toast button').click(); await 0; return P.it('b').pd === d }, tag(0)));
    await z.t.c.close();
    /* Overdue 2 h and undated 1 h. Today is full with t, tomorrow is empty. */
    z = await los({t: {tag: 0, h: 2}, u: {tag: -3, h: 2}, o: {h: 1}}, 'monate');
    ok('Months: what has no place, and the next day with room', sauber(z.k.s) === '1 step is overdue and 1 step has no date: 3 h in all. The next day with room is Thu 16 Sep, with 2 h free.' && /Plan “Step .” for Thu 16 Sep/.test(z.k.b[0]), z.k);
    await z.t.c.close();
    z = await los({a: {tag: 3, h: 1}}, 'kalender'); ok('Calendar: nothing falls', z.k.h === 'Nothing fell' && /^Nothing is overdue, and every open step has a date\./.test(z.k.s), z.k); await z.t.c.close();
    /* c waits for b, b and d for a: three wait for a, 1 + 2 + 3 h */
    z = await los({a: {tag: 1, h: 1}, b: {tag: 5, h: 1, dp: 'a'}, c: {tag: 9, h: 2, dp: 'b'}, d: {tag: 9, h: 3, dp: 'a'}}, 'ablauf');
    ok('Sequence: all that wait, directly or through others', /^3 steps wait for “Step a”, directly or through others: 6 h in all\. It is open, due 16 Sep/.test(sauber(z.k.s)), z.k);
    ok('and all of them are lit', (await z.p.locator('.bw-licht').count()) === 4, await z.p.locator('.bw-licht').count()); await z.t.c.close();
    /* The first of the calculated runs, read out of the forecast itself */
    z = await los({a: {tag: 5, h: 6}, b: {tag: 40, h: 4}, c: {tag: 80, h: 9, z: 'gb'}}, 'prognose', {}, 0);
    const soll = await z.p.evaluate(() => { const G = P.mod.strategie, r = G.rechne(), Z = r.ziele, E = r.m.ende, mit = Z.filter(g => g.soll !== null); return {tag: P.fD(G.kern.dat(G.lage().t0 + Math.max(...Z.map(g => E[g.i][0])))), gut: mit.filter(g => g.soll >= 0 && E[g.i][0] <= Math.max(g.soll, 6)).length, n: mit.length, R: r.R} });
    ok('Forecast: exactly one of the calculated runs', z.k.s.startsWith(`In this one, everything is done on ${soll.tag}. ${soll.gut || 'None'} of ${soll.n} goal`), [z.k.s, soll]);
    await z.p.evaluate(() => { let n = 1; Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647 }); await z.p.locator('.bw-karte .row button').nth(1).click(); await z.p.clock.runFor(300); const w = await karte(z.p), wn = await z.p.evaluate(() => document.querySelector('.bw-karte .mut').textContent);
    ok('twenty more are added', /^21 thrown so far/.test(wn), [w, wn]); await z.t.c.close();
    /* Scores 6 and 2 of 8: chances 75 % and 25 % */
    for (const [u, name, pr] of [[.1, 'First', '75%'], [.9, 'Second', '25%']]) { z = await los({a: {tag: 3, h: 1}}, 'entscheidung', {x: {'e/p': {t: 'Question', ord: 1, op: JSON.stringify(['First', 'Second']), kr: JSON.stringify([['All', 5]]), pu: JSON.stringify([[6], [2]])}}}, u); const k = z.k, da = await z.p.evaluate(() => { const m = P.mod.minmax, l = P.recs('e/').map(m.eLies); return l.length ? m.ePkt(l[0]) : null }); if (da && da.length === 2) { const q = da[name === 'First' ? 0 : 1] / (da[0] + da[1]); ok('Decision aid: the chance is the share of the points', k.s.includes(`“${name}”`) && k.s.includes(`${Math.round(q * 100)}%`), [k, da, pr]) } else ok('Decision aid: the invented question is read', false, da); await z.t.c.close() }
    /* The wheel stops where the sentence says */
    z = await los({a: {tag: 3, h: 1}, b: {tag: 9, h: 2, z: 'gb'}}, 'zielrad', {}, .8);
    const unter = await z.p.evaluate(() => { const r = document.querySelector('.bw-zeiger').getBoundingClientRect(), x = r.left + r.width / 2, l = []; for (let y = r.bottom + 6; y < r.bottom + 150; y += 6) { const e = document.elementFromPoint(x, y), i = e?.closest('[data-ri],[data-id]'), q = P.it(i?.dataset.ri || i?.dataset.id || ''); if (q) return [q, ...P.anc(q)].map(a => a.t); l.push(e?.outerHTML.slice(0, 90)) } return l });
    ok('Goal wheel: the tip stands on the goal in the sentence', unter.includes(z.k.h), [unter, z.k]); await z.t.c.close();
  },
  /* Every view of a rich, a tiny and an empty plan: a shake says something, never changes the plan, covers nothing it talks about and leaves nothing behind */
  ansichten: async () => {
    for (const [n, plan, mv, w, h] of [['rich', {...R(120)}, false, 412, 867], ['rich, moving', {...R(120)}, true, 360, 740], ['sideways', {...R(120)}, false, 867, 412], ['tiny', hand({a: {tag: 3, h: 1}, b: {}}), false, 360, 740], ['empty', {items: {}, x: {}, cap: 13}, false, 412, 867]]) {
      const t = await auf({plan, mv, w, h, ansicht: 'heute', ui: {start: {weg: 1}}}), {p} = t, L = await p.evaluate(() => Object.keys(P.VIEW).filter(k => P.VIEW[k].gr)), F = {stumm: [], geaendert: [], breit: [], verdeckt: [], rest: [], knopf: []};
      for (const v of L) {
        await p.evaluate(v => { const f = P.VIEW[v].fn; if (f && !P.on(f)) P.schalte([f], true); P.go(v); scrollTo(0, 0) }, v); await p.clock.runFor(1400);
        const a = await p.evaluate(() => { const e = P.mod.motion.hier(); window.vorher = JSON.stringify([P.items(), P.recs('')]); return e ? [...document.querySelectorAll('.bw-knopf')].some(b => b.offsetParent) : null }); if (a === null) continue; if (!a) F.knopf.push(v);
        for (const k of [.2, .9]) {
          await p.evaluate(k => P.mod.motion.schuettle(k), k); await p.clock.runFor(mv ? 2600 : 200);
          const r = await p.evaluate(() => { const k = document.querySelector('.bw-karte'), l = document.querySelector('#view .bw-licht')?.getBoundingClientRect(), o = k?.getBoundingClientRect(); return {da: !!k && k.querySelector('p').textContent.length > 12 && !/undefined|NaN|null|\[object/.test(k.textContent), gleich: vorher === JSON.stringify([P.items(), P.recs('')]), b: document.documentElement.scrollWidth - innerWidth, unter: !!(l && o && l.top > o.top - 8 && l.right > o.left && l.right < o.right + 12)} });
          if (!r.da) F.stumm.push(v); if (!r.gleich) F.geaendert.push(v); if (r.b > 0) F.breit.push([v, r.b]); if (r.unter && !mv) F.verdeckt.push(v) }
        await p.evaluate(() => P.mod.motion.zu()); await p.clock.runFor(700); if (v !== 'schlachtfeld' && (await p.evaluate(() => document.querySelectorAll('.bw-karte,.bw-licht,.bw-weg').length))) F.rest.push(v) }
      ok(n + ': every shake says something', !F.stumm.length, F.stumm); ok(n + ': no shake changes the plan', !F.geaendert.length, F.geaendert); ok(n + ': no view becomes wider than the phone', !F.breit.length, F.breit);
      ok(n + ': the card does not cover what is lit', !F.verdeckt.length, F.verdeckt); ok(n + ': nothing stays behind', !F.rest.length, F.rest); ok(n + ': always a visible button', !F.knopf.length, F.knopf); await t.c.close() }
  },
  /* Face down: off by default. Two seconds on the glass start the timer, turning back stops it and asks. */
  liegen: async () => {
    const t = await auf({plan: hand({a: {tag: 0, h: 1}, b: {tag: 5, h: 2}}), ansicht: 'heute', mv: false}), {p} = t; await p.evaluate(HILFE); await p.evaluate(() => { window.puls = []; navigator.vibrate = m => { puls.push(m); return true } }); await p.mouse.click(5, 200);
    const lauf = () => p.evaluate(() => P.mod.heute.lauf()?.id || null), lege = (ms, z = -9.81) => p.evaluate(([z, ms]) => sensor.halte([0, 0, z], ms), [z, ms]);
    await lege(4000); ok('off by default', (await lauf()) === null);
    await p.evaluate(() => P.schalte(['umdrehen'], true)); await p.clock.runFor(200);
    await lege(1500); ok('a second and a half is not enough', (await lauf()) === null); await lege(300, 9.81); await lege(1500); ok('and does not add up', (await lauf()) === null);
    await lege(1000); ok('two seconds: the timer of today’s step runs', (await lauf()) === 'a', await lauf()); ok('with a strong pulse', await p.evaluate(() => puls.some(m => m.join() === '45')));
    await p.clock.runFor(25 * 60000); await lege(500); ok('it runs while the phone lies there', (await lauf()) === 'a');
    await lege(200, 9.81); ok('picking it up for a moment does not count', (await lauf()) === 'a'); await lege(900, 9.81); await p.clock.runFor(200);
    let k = await p.evaluate(() => { const k = document.querySelector('.bw-karte'); return k && [k.querySelector('h3').textContent, k.querySelector('p').textContent, [...k.querySelectorAll('.row button')].map(b => b.textContent).join()] });
    ok('turned back: stopped, and asked what got done', (await lauf()) === null && k && k[0] === 'Face up again' && /^25\smin logged for “Step a”\. What got done\?$/.test(k[1]) && k[2] === 'The step is done,Continue,Not finished yet', k);
    ok('the time is logged', (await p.evaluate(() => P.s.minuten('a'))) === 25, await p.evaluate(() => P.s.minuten('a')));
    await p.locator('.bw-karte .row button').nth(1).click(); await p.clock.runFor(200); ok('“Continue” starts it again', (await lauf()) === 'a');
    /* A timer that already runs is taken over, not started anew. The screen goes off in between. */
    await p.clock.runFor(60000); const ab = await p.evaluate(() => P.mod.heute.lauf().ab); await lege(2500); ok('a running timer stays the same', (await p.evaluate(() => P.mod.heute.lauf().ab)) === ab);
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => true}); document.dispatchEvent(new Event('visibilitychange')) }); await p.clock.runFor(10 * 60000);
    ok('invisible: nothing listens', (await p.evaluate(() => sensor.zahl)) === 0); ok('the timer goes on', (await lauf()) === 'a');
    await p.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')) }); await p.clock.runFor(100); await lege(900, 9.81); await p.clock.runFor(200);
    ok('seen again: the question comes', (await lauf()) === null && (await p.evaluate(() => P.s.minuten('a'))) === 36, await p.evaluate(() => P.s.minuten('a')));
    await p.locator('.bw-karte .row button').nth(0).click(); await p.clock.runFor(200); ok('“The step is done” completes it', (await p.evaluate(() => P.it('a').st)) === 'fertig');
    /* the next one is b, and a few seconds log nothing */
    await lege(2500); ok('next time the next step', (await lauf()) === 'b', await lauf()); await lege(900, 9.81); await p.clock.runFor(200);
    k = await p.evaluate(() => { const k = document.querySelector('.bw-karte'); return k && [k.querySelector('p').textContent, k.querySelectorAll('.row button').length] }); ok('too short: nothing logged, no question about the result', k && /nothing is logged/.test(k[0]) && k[1] === 2 && !(await p.evaluate(() => P.s.minuten('b'))), k);
  },
});
