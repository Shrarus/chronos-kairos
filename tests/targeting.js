/* Checks the lens “Targeting”: ranking, choice for the week, isometry, use, sizes, looks, edge cases. */
const T = require('./lib'),
  {ok, D} = T,
  H = D.HEUTE,
  jetzt = H + 'T10:00:00',
  tag = n => D.add(H, n);
/* Small plan: S={id:{…}}, one goal per area, 2 h on every day */
const mini = (S, std = 2, fn = {}) => {
  const items = {},
    x = {
      'o/fn': {timer: 1, abhaengig: 1, kritisch: 1, kapazitaet: 1, bewertung: 1, besterschritt: 1, heute: 1, warten: 1, ...fn},
      'o/std': Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(i => ['w' + i, std])),
    };
  let o = 0;
  for (const b of ['beruf', 'studium', 'sicht', 'geld', 'projekt', 'leben'])
    items['g-' + b] = {t: 'Goal '+b, b, st: 'offen', ord: (o += 10), q: 'eigen'};
  for (const [id, s] of Object.entries(S)) {
    const {b = 'beruf', min, ...r} = s;
    items[id] = {t: 'Step '+id, p: 'g-' + b, st: 'offen', ord: (o += 10), h: 1, ...r};
    if (min) {
      const k = 't/' + id + '/' + H.slice(0, 7);
      x[k] = {...(x[k] || {}), '01': min};
    }
  }
  return {items, x};
};
const lese = p =>
  p.evaluate(() => {
    const m = Linsen.O.m,
      z = q => ({
        id: q.id,
        p: q.p,
        d: q.d,
        rang: q.rang || 0,
        zu: q.gesperrt,
        passt: !!q.passt,
        teile: Object.fromEntries(q.teile.map(t => [t.name, t.p])),
        texte: q.teile.map(t => t.text).join('|'),
        x: m.punkte[q.n].x,
        y: m.punkte[q.n].y,
        r: m.punkte[q.n].r,
      });
    return {
      Q: Object.fromEntries(m.Q.map(q => [q.id, z(q)])),
      rang: m.bereit.map(q => q.id),
      frei: m.frei,
      drin: m.fuell.drin.map(q => q.id).sort(),
      gross: m.fuell.gross.map(q => q.id),
      satz: document.querySelector('.lt-satz')?.textContent,
      tafel: document.querySelector('#linsenTafel').textContent,
    };
  });
const auf = (plan, o = {}) => T.auf({plan, jetzt, linse: 'visier', ...o}),
  still = {mv: false};
T.teile({
  rang: async () => {
    /* Same steps, only the deadline differs */
    let t = await auf(mini({fern: {e: tag(200)}, nah: {e: tag(3)}, alt: {e: tag(-4)}, heute: {e: tag(0)}, ohne: {}}), still),
      e = await lese(t.p);
    ok('order by deadline', e.rang.join() === 'alt,heute,nah,fern,ohne', e.rang);
    ok('overdue gets full points', e.Q.alt.teile.Deadline === 30 && e.Q.heute.teile.Deadline === 30, e.Q.alt);
    ok(
      'distance follows the priority',
      e.rang.every((id, i) => !i || e.Q[id].d >= e.Q[e.rang[i - 1]].d),
    );
    ok('deadline in 3 days, 1 h of 8 h', Math.abs(e.Q.nah.teile.Deadline - 30 * (1 - (1 - 1 / (1 + 3 / 14)) * (1 - 1 / 8))) < 0.06, e.Q.nah.teile);
    ok(
      'sum of the parts',
      Object.values(e.Q).every(
        q =>
          Math.abs(
            Math.max(
              1,
              Object.values(q.teile).reduce((a, b) => a + b, 0),
            ) - q.p,
          ) < 0.051,
      ),
      e.Q,
    );
    ok('sentence names the first one', e.satz.includes('“Step alt”') && e.satz.includes('4 days overdue'), e.satz);
    await t.c.close();
    /* More open hours before the same deadline press harder; must-do and day plan raise the priority */
    t = await auf(
      mini({
        klein: {e: tag(6), h: 1},
        gross: {e: tag(6), h: 12},
        muss: {e: tag(6), h: 1, mu: 1},
        plan: {e: tag(6), h: 1, pd: H},
        spaeter: {e: tag(6), h: 1, pd: tag(5)},
      }),
      still,
    );
    e = await lese(t.p);
    ok('many hours press harder', e.Q.gross.teile.Deadline > e.Q.klein.teile.Deadline + 5, e.Q);
    ok('must-do +5', e.Q.muss.teile['Must-do'] === 5);
    ok('day plan +8', e.Q.plan.teile['Day plan'] === 8);
    ok('planned for later −10', e.Q.spaeter.teile.Start === -10 && e.rang.at(-1) === 'spaeter', e.rang);
    await t.c.close();
    /* Blocks: A blocks B and C, C also depends on D; B is urgent, but cannot be done yet */
    t = await auf(
      mini({
        A: {e: tag(60)},
        D: {e: tag(60)},
        F: {e: tag(60)},
        B: {e: tag(-9), dp: 'A', nu: 9},
        C: {e: tag(2), dp: 'A D', nu: 9},
        E: {e: tag(90), dp: 'B'},
      }),
      still,
    );
    e = await lese(t.p);
    ok('blocked steps are not targets', e.rang.slice().sort().join() === 'A,D,F', e.rang);
    ok('predecessor moves up', e.rang[0] === 'A' && e.rang[1] === 'D' && e.rang[2] === 'F', e.rang);
    ok('A unblocks more than D', e.Q.A.teile['Unblocks others'] > e.Q.D.teile['Unblocks others'] && e.Q.D.teile['Unblocks others'] > 0);
    ok('F unblocks nothing', !e.Q.F.teile['Unblocks others']);
    ok('blocked steps stand behind their predecessor', e.Q.B.d >= e.Q.A.d + 0.799 && e.Q.C.d >= Math.max(e.Q.A.d, e.Q.D.d) + 0.799 && e.Q.E.d >= e.Q.B.d + 0.799, [
      e.Q.A.d,
      e.Q.B.d,
      e.Q.E.d,
    ]);
    ok('panel names the predecessor', e.tafel.includes('first “Step A”'));
    await t.c.close();
    /* A circle of predecessors must not hang, parked predecessor, reply */
    t = await auf(mini({K1: {dp: 'K2', e: tag(3)}, K2: {dp: 'K1', e: tag(4)}, P: {st: 'geparkt'}, Q: {dp: 'P', e: tag(5)}}), still);
    e = await lese(t.p);
    ok('circle: everything blocked', e.rang.length === 0 && /waiting for something else/.test(e.satz), e.satz);
    await t.c.close();
  },
  woche: async () => {
    /* 14 h free. Due steps first, then an exact knapsack */
    const S = {
      f1: {e: tag(2), h: 4},
      f2: {e: tag(-1), h: 3},
      f3: {e: tag(4), h: 9},
      r1: {e: tag(20), h: 4},
      r2: {e: tag(22), h: 3},
      r3: {e: tag(24), h: 3.5},
      r4: {e: tag(26), h: 0.5},
      zu: {e: tag(1), h: 1, dp: 'f1'},
      ohne: {e: tag(3), h: 0},
      spaet: {e: tag(30), h: 0.5, pd: tag(20)},
    };
    let t = await auf(mini(S), still),
      e = await lese(t.p);
    ok('14 h free', Math.abs(e.frei - 14) < 0.01, e.frei);
    ok('due steps first', e.drin.includes('f1') && e.drin.includes('f2') && e.gross.join() === 'f3', e);
    ok('blocked, without hours and later are left out', !['zu', 'ohne', 'spaet'].some(i => e.drin.includes(i)), e.drin);
    /* Comparison with all subsets */
    const best = await t.p.evaluate(() => {
      const m = Linsen.O.m,
        R = m.bereit.filter(q => /^r\d/.test(q.id)),
        C = 14 - 7;
      let b = 0;
      for (let k = 0; k < 1 << R.length; k++) {
        let h = 0,
          p = 0;
        R.forEach((q, i) => {
          if ((k >> i) & 1) {
            h += Math.ceil(q.rest * 2) / 2;
            p += q.p;
          }
        });
        if (h <= C && p > b) b = p;
      }
      return [b, m.fuell.drin.filter(q => /^r\d/.test(q.id)).reduce((a, q) => a + q.p, 0)];
    });
    ok('knapsack is the optimum', Math.abs(best[0] - best[1]) < 1e-6, best);
    ok(
      'what is chosen belongs to the range: the outline surrounds everything',
      await t.p.evaluate(() => {
        const m = Linsen.O.m,
          kl = z => {
            const f = 2 / (1 + z[0] * z[0] + z[1] * z[1]);
            return [z[0] * f, z[1] * f];
          },
          H = m.huelleK;
        return (
          H.length > 2 &&
          [[0, 0], ...m.fuell.drin.map(q => q.z)].every(z => {
            const p = kl(z);
            return H.every((a, i) => {
              const b = H[(i + 1) % H.length];
              return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > -1e-9;
            });
          })
        );
      }),
    );
    ok('panel names what does not fit', /Not enough room for “Step f3” \(9.h\)/.test(e.tafel), e.tafel.slice(0, 700));
    ok('missing estimate mentioned', /1 urgent step has no usable estimate/.test(e.tafel));
    await t.c.close();
    /* Tracked time: the rest and today’s hours */
    t = await auf(mini({a: {e: tag(5), h: 3, min: 90}, b: {e: tag(5), h: 1, min: 120}}), still);
    e = await lese(t.p);
    ok('rest after tracked time', /1\.5.h left to do/.test(e.tafel) && /estimate used up/.test(e.tafel) && e.drin.join() === 'a', e.drin);
    await t.c.close();
    t = await auf(mini({a: {e: tag(5), h: 3}}, 0));
    e = await lese(t.p);
    ok('no free hours', e.drin.length === 0 && /not entered any free hours/.test(e.satz), e.satz);
    await t.c.close();
    t = await auf(
      mini({a: {e: tag(50), h: 3}, b: {e: tag(300)}}, 2, {
        besterschritt: 0,
        bewertung: 0,
        abhaengig: 0,
        kritisch: 0,
        kapazitaet: 0,
        timer: 0,
        heute: 0,
      }),
      still,
    );
    e = await lese(t.p);
    ok('optional features off', e.rang[0] === 'a', e.rang);
    await t.c.close();
  },
  mathe: async () => {
    const t = await auf(D.plan({n: 220}), still),
      r = await t.p.evaluate(() => {
        const V = Linsen.Visier,
          m = Linsen.O.m,
          rnd = Mathe.rng(5),
          pt = (R = 0.98) => {
            const a = rnd() * 6.283,
              s = Math.sqrt(rnd()) * R;
            return [s * Math.cos(a), s * Math.sin(a)];
          },
          F = {};
        /* Isometry: all distances stay the same under every shift */
        let e = 0;
        for (let k = 0; k < 400; k++) {
          const a = pt(),
            b = pt(),
            c = pt(0.95);
          e = Math.max(e, Math.abs(V.hypAbst(a, b) - V.hypAbst(V.moebius(a, c), V.moebius(b, c))) / Math.max(1, V.hypAbst(a, b)));
        }
        F.iso = e;
        /* Grabbing: the grabbed point then lies exactly under the finger */
        e = 0;
        for (let k = 0; k < 400; k++) {
          const w = pt(0.95),
            q = pt(0.95),
            c = V.greife(w, q),
            z = V.moebius(w, c);
          if (Math.hypot(...c) >= 1) e = 9;
          e = Math.max(e, Math.hypot(z[0] - q[0], z[1] - q[1]));
        }
        F.greif = e;
        /* Path: split in proportion to the hyperbolic length */
        e = 0;
        for (let k = 0; k < 200; k++) {
          const a = pt(0.9),
            b = pt(0.9),
            z = V.unterwegs(a, b, 0.3),
            d = V.hypAbst(a, b);
          e = Math.max(e, Math.abs(V.hypAbst(a, z) - 0.3 * d), Math.abs(V.hypAbst(z, b) - 0.7 * d));
        }
        F.weg = e;
        /* Tiling: equal edge lengths, and the reduced position shows the same net as the real shift */
        const T = V.pflaster(),
          L = T.kanten.slice(0, 300).map(k => V.hypAbst([k[0], k[1]], [k[2], k[3]]));
        F.kante = Math.max(...L) - Math.min(...L);
        F.kanten = T.kanten.length;
        e = 0;
        for (let k = 0; k < 30; k++) {
          const c = pt(0.93),
            I = V.blickIso(c),
            bild = T.kanten.map(z => V.iso.auf(I, ((z[0] + z[2]) / 2) * 0 + z[0], z[1])),
            echt = T.kanten
              .filter(z => V.hypAbst([z[0], z[1]], c) < 1.2 && Math.hypot(z[0], z[1]) < 0.97)
              .slice(0, 20)
              .map(z => V.moebius([z[0], z[1]], c));
          const alle = [...bild, ...T.kanten.map(z => V.iso.auf(I, z[2], z[3]))];
          for (const w of echt) e = Math.max(e, Math.min(...alle.map(b => Math.hypot(b[0] - w[0], b[1] - w[1]))));
        }
        F.netz = e;
        /* Circles stay circles with the same radius */
        e = 0;
        for (let k = 0; k < 100; k++) {
          const z = pt(0.97),
            s = 0.05 + rnd(),
            [x, y, r] = V.kreis(z, s);
          for (let j = 0; j < 6; j++) e = Math.max(e, Math.abs(V.hypAbst(z, [x + r * Math.cos(j), y + r * Math.sin(j)]) - s));
        }
        F.kreis = e;
        F.lage = Math.max(...m.Q.map(q => Math.abs(V.hypAbst([0, 0], q.z) - q.d)));
        F.sektor = m.Q.every(q => {
          const s = m.sek[q.i];
          let a = q.th;
          return a >= s.a - 1e-9 && a <= s.b + 1e-9;
        });
        return F;
      });
    ok('isometry', r.iso < 1e-6, r);
    ok('grabbing exact', r.greif < 1e-9, r);
    ok('path even', r.weg < 1e-6, r);
    ok('edges equally long', r.kante < 1e-6, r);
    ok('net the same after reduction', r.netz < 1e-6, r);
    ok('circles', r.kreis < 1e-6, r);
    ok('distance from the center = priority distance', r.lage < 1e-6, r);
    ok('steps inside their sector', r.sektor);
    await t.c.close();
  },
  bedienung: async () => {
    const t = await auf(D.plan({n: 220})),
      p = t.p,
      zu = async () => {
        await p.clock.runFor(1300);
      },
      z = i =>
        p.evaluate(i => {
          const m = Linsen.O.m,
            q = m.bereit[i],
            a = m.punkte[q.n],
            r = document.querySelector('#linse').getBoundingClientRect();
          return {id: q.id, x: r.left + a.x, y: r.top + a.y};
        }, i),
      lage = () =>
        p.evaluate(() => {
          const m = Linsen.O.m,
            q = Linsen.O.wahl && m.von(Linsen.O.wahl),
            a = q && m.punkte[q.n];
          return {c: m.c, w: Linsen.O.wahl, ab: a ? Math.hypot(a.x - m.X, a.y - m.Y) : null, zm: m.zm};
        });
    let a = await z(1);
    await p.mouse.click(a.x, a.y);
    await zu();
    let l = await lage();
    ok('click selects and brings to the center', l.w === a.id && l.ab < 2, l);
    ok('calculation is in the panel', /Priority/.test(await p.locator('.lt-z.an .vi-p').innerText()));
    ok('button to the entry', (await p.locator('.lt-z.an [data-ed]').count()) === 1);
    await p.keyboard.press('Escape');
    await zu();
    l = await lage();
    ok('Escape takes you back', !l.w && Math.hypot(...l.c) < 1e-6, l);
    /* Dragging: the grabbed step stays under the pointer, distances stay the same */
    a = await z(3);
    await p.mouse.move(a.x, a.y);
    await p.mouse.down();
    await p.mouse.move(a.x + 40, a.y - 60, {steps: 4});
    await p.mouse.move(a.x - 90, a.y + 70, {steps: 8});
    await p.clock.runFor(60);
    let b = await z(3);
    ok('what is dragged follows the pointer', Math.hypot(b.x - a.x + 90, b.y - a.y - 70) < 6, [a, b]);
    await p.mouse.up();
    await p.clock.runFor(60);
    l = await lage();
    ok('dragging selects nothing', !l.w && Math.hypot(...l.c) > 0.05, l);
    await p.keyboard.press('Escape');
    await zu();
    l = await lage();
    ok('Escape after dragging: center, lens stays open', Math.hypot(...l.c) < 1e-6 && (await p.evaluate(() => Linsen.offen?.id)) === 'visier', l);
    for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowRight');
    await zu();
    l = await lage();
    ok('arrow keys walk through the targets', l.w === (await z(3)).id && l.ab < 2, l);
    await p.click('#moreZ');
    await p.click('#moreZ');
    await p.clock.runFor(100);
    ok('zoom in', (await lage()).zm > 1.4);
    await p.click('#northZ');
    await zu();
    l = await lage();
    ok('center resets', l.zm === 1 && Math.hypot(...l.c) < 1e-6, l);
    await p.locator('.lt-kn .b', {hasText: 'Back to center'}).click();
    await zu();
    l = await lage();
    ok('center button clears the selection', !l.w && Math.hypot(...l.c) < 1e-6, l);
    await p.locator('.lt-kn .b', {hasText: 'Range'}).click();
    await p.clock.runFor(100);
    ok('range off', await p.evaluate(() => !Linsen.O.m.feuer));
    await p.locator('.lt-g .lt-w').nth(6).click();
    await zu();
    ok('a row of the panel brings the step to the center', (await lage()).ab < 2);
    /* Area filter and time ranges */
    await p.keyboard.press('Escape');
    await zu();
    await p.locator('.fieldgrid .sector').nth(1).click();
    await p.clock.runFor(400);
    ok(
      'filter: only this area',
      await p.evaluate(() => {
        const m = Linsen.O.m,
          i = Linsen.O.k.reihe;
        return i >= 0 && m.bereit.every(q => q.i === i) && m.punkte.length === m.Q.length && m.punkte.filter(z => !z.stumm).every(z => z.i === i);
      }),
    );
    await p.locator('.fieldgrid .sector').nth(1).click();
    await p.clock.runFor(200);
    for (const s of ['7D', '28D', '12W', '1Y', '5Y']) {
      await p.getByRole('button', {name: s, exact: true}).first().click();
      await p.clock.runFor(200);
      ok('time range '+s, await p.evaluate(() => Linsen.O.m.punkte.length > 0 && !Linsen.O.m.fehler));
    }
    await p.keyboard.press('Escape');
    await p.clock.runFor(300);
    ok('Escape closes', await p.evaluate(() => !Linsen.offen));
    ok('short value at the structure point', /^\d+ \/ 7D$/.test(await p.locator('.mal[data-linse="visier"] b').innerText()));
    await t.c.close();
  },
  handy: async () => {
    const t = await auf(D.plan({n: 220}), {w: 390, h: 844, touch: true}),
      p = t.p,
      z = i =>
        p.evaluate(i => {
          const m = Linsen.O.m,
            q = m.bereit[i],
            a = m.punkte[q.n],
            r = document.querySelector('#linse').getBoundingClientRect();
          return {id: q.id, x: r.left + a.x, y: r.top + a.y};
        }, i);
    await p.waitForTimeout(900);
    let a = await z(2);
    await p.touchscreen.tap(a.x, a.y);
    await p.clock.runFor(1300);
    let l = await p.evaluate(() => {
      const m = Linsen.O.m,
        q = m.von(Linsen.O.wahl),
        a = m.punkte[q.n];
      return [q.id, Math.hypot(a.x - m.X, a.y - m.Y)];
    });
    ok('tap brings to the center', l[0] === a.id && l[1] < 2, [a, l]);
    await p.evaluate(() => scrollTo(0, 0));
    await p.clock.runFor(200);
    const r = await p.evaluate(() => {
        const r = document.querySelector('#linse').getBoundingClientRect();
        return [r.left, r.top, Linsen.O.m.X + Linsen.O.sx, Linsen.O.m.Y + Linsen.O.sy];
      }),
      cdp = await t.c.newCDPSession(p),
      pt = (x, y) => [{x: r[0] + r[2] + x, y: r[1] + r[3] + y}];
    const c0 = await p.evaluate(() => Linsen.O.m.c.slice());
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: pt(0, 0)});
    for (let k = 1; k <= 8; k++) {
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: pt(k * 9, k * 3)});
      await p.clock.runFor(20);
    }
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await p.clock.runFor(100);
    const c1 = await p.evaluate(() => Linsen.O.m.c.slice());
    ok('swiping moves the view', Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) > 0.05, [c0, c1]);
    /* On the phone the lens is a fixed layer: swiping vertically moves the view as well, the page behind it stands still */
    const y0 = await p.evaluate(() => scrollY);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: pt(0, 60)});
    for (let k = 1; k <= 10; k++) {
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: pt(0, 60 - k * 14)});
      await p.clock.runFor(20);
      await p.waitForTimeout(20);
    }
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await p.clock.runFor(1300);
    const c2 = await p.evaluate(() => [scrollY, ...Linsen.O.m.c]);
    ok('vertical swipe moves the view, not the page', c2[0] === y0 && c2[2] > c1[1] + 0.05, [y0, c1, c2]);
    ok('no overflow', (await t.ueber()) <= 0);
    await t.c.close();
  },
  formen: async () => {
    const pruef = () => {
      const m = Linsen.O.m,
        B = Linsen.O.b;
      return {
        n: m.punkte.length,
        raus: m.punkte.filter(p => !(p.x >= 0 && p.y >= 0 && p.x <= B.w && p.y <= B.h)).length,
        fehler: !!m.fehler,
        X:
          m.X + m.R + (B.mobil ? 16 : 20) <= B.w + 1 &&
          m.X - m.R - (B.mobil ? 16 : 20) >= -1 &&
          m.Y + m.R + (B.mobil ? 16 : 20) <= B.h + 1 &&
          m.Y - m.R - (B.mobil ? 16 : 20) >= -1,
        satz: document.querySelector('.lt-satz')?.textContent,
      };
    };
    for (const [w, h, touch] of [
      [1440, 1000],
      [1024, 768],
      [390, 844, true],
    ])
      for (const n of [0, 5, 260]) {
        const t = await auf(n ? D.plan({n}) : 'leer', {w, h, touch, mv: false, ui: {start: {weg: 1}}});
        const e = await t.p.evaluate(pruef);
        ok(`${w} with ${n} steps`, !e.fehler && !e.raus && e.X && (n === 0 ? /There are no steps in the plan yet/.test(e.satz) : e.n > 0), e);
        ok('no overflow', (await t.ueber()) <= 0);
        await t.c.close();
      }
  },
  looks: async () => {
    const pruef = () => ({fehler: !!Linsen.O.m.fehler});
    for (const look of ['nacht', 'stadt']) {
      const t = await auf(D.plan({n: 220}), {look});
      ok(look, !(await t.p.evaluate(pruef)).fehler);
      await t.c.close();
    }
    const alt = D.plan({n: 80});
    for (const x of Object.values(alt.items)) if (x.h !== undefined) x.h = 0;
    alt.x = {'o/fn': alt.x['o/fn'], 'o/std': alt.x['o/std']};
    let t = await auf(alt);
    ok('without estimates', /no usable estimate/.test((await lese(t.p)).tafel));
    await t.c.close();
    t = await auf(D.plan({n: 220}), {mv: false});
    ok('without motion: complete image', await t.p.evaluate(() => !Linsen.O.m.flug && Linsen.O.m.punkte.length > 0));
    await t.p.locator('.lt-g .lt-w').nth(2).click();
    await t.p.clock.runFor(200);
    ok(
      'without motion: jumps',
      await t.p.evaluate(() => {
        const m = Linsen.O.m,
          a = m.punkte[m.von(Linsen.O.wahl).n];
        return Math.hypot(a.x - m.X, a.y - m.Y) < 2;
      }),
    );
    await t.p.keyboard.press('Escape');
    await t.p.clock.runFor(200);
    ok('without motion: back', await t.p.evaluate(() => Math.hypot(...Linsen.O.m.c) < 1e-6));
    await t.c.close();
  },
  tempo: async () => {
    const t = await T.auf({plan: D.plan({n: 300}), linse: 'visier'}),
      p = t.p,
      m = await p.evaluate(async () => {
        const V = Linsen.Visier,
          med = l => l.sort((a, b) => a - b)[l.length >> 1],
          K = Linsen.kontext(),
          R = [];
        for (let i = 0; i < 7; i++) {
          const a = performance.now();
          const l = Linsen.O.offen,
            m = l.rechne(K);
          l.baue(m, Linsen.O.b, K);
          R.push(performance.now() - a);
        }
        const warte = ms => new Promise(r => setTimeout(r, ms)),
          ruhe = [],
          flug = [];
        for (let i = 0; i < 20; i++) {
          await warte(50);
          ruhe.push(Linsen.O.dauer);
        }
        for (let k = 0; k < 3; k++) {
          document.querySelectorAll('.lt-g .lt-w')[k * 2].click();
          for (let i = 0; i < 40; i++) {
            await new Promise(requestAnimationFrame);
            if (Linsen.O.m.flug) flug.push(Linsen.O.dauer);
          }
          await warte(700);
        }
        return {
          rechne: R.map(x => +x.toFixed(1)),
          ruhe: +med(ruhe).toFixed(2),
          flug: +med(flug).toFixed(2),
          flugMax: +Math.max(...flug).toFixed(2),
          bilder: flug.length,
        };
      });
    ok('calculate and build in under 250 ms', Math.max(...m.rechne) < 250, m);
    ok('image at rest in under 14 ms', m.ruhe < 14, m);
    ok('image in flight in under 14 ms', m.flug < 14, m);
    await t.c.close();
  },
});
