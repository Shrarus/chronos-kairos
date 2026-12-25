/* Motion: the detector with invented sensor values, places, button, tilt, result card, vibration, face down, and that a shake never changes the plan.
   A real sensor is missing here. The curves below imitate what phones deliver: strength in m/s² without gravity, 20 to 100 values per second. */
const T = require('./lib'),
  {ok, D} = T;
const HEUTE = D.HEUTE + 'T10:00:00';
const auf = o => T.auf({w: 412, h: 867, touch: true, jetzt: HEUTE, plan: D.plan({n: 120}), ...o});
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
});
