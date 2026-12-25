/* Lens “Resources” on the page: plans worked out by hand, balance, time ranges, sizes, looks, use, text. */
const T = require('./lib'),
  {ok, D} = T,
  H = D.HEUTE,
  nah = (a, b) => Math.abs(a - b) < 0.02;
const hand = (steps, std = 2, extra = {}) => {
  const items = {
      g1: {t: 'Goal One', b: 'beruf', st: 'offen', ord: 1},
      g2: {t: 'Goal Two', b: 'geld', st: 'offen', ord: 2},
      e1: {t: 'Stage', p: 'g1', st: 'offen', ord: 3},
      e2: {t: 'Stage', p: 'g2', st: 'offen', ord: 4},
    },
    x = {
      'o/fn': {kapazitaet: 1, timer: 1, abhaengig: 1, bewertung: 1},
      'o/std': Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(i => ['w' + i, std])),
      ...extra,
    };
  steps.forEach((s, i) => {
    const {tag, z = 1, ...r} = s;
    items['s' + i] = {t: 'Step '+i, p: 'e' + z, st: 'offen', ord: 10 + i, ...(tag == null ? {} : {e: D.add(H, tag)}), ...r};
  });
  return {items, x, cap: 14};
};
const lesen = p =>
  p.evaluate(() => {
    const m = Linsen.O.m,
      g = id => m.schritte.find(s => s.id === id);
    return {
      art: m.art,
      frei: m.frei,
      bedarf: m.bedarf,
      saldo: m.saldo,
      ende: m.ende,
      fehlt: m.fehlt,
      S: [...m.S],
      D: [...m.D],
      rest: [...m.rest],
      vorab: m.vorab,
      vorbei: m.vorbei,
      erst: m.erst && m.erst.id,
      eng: m.eng,
      nebel: m.nebel.length,
      ohne: m.ohne.length,
      kosten: m.kosten,
      W: [...m.W],
      s: Object.fromEntries((m.schritte || []).map(s => [s.id, {h: s.h, fehlt: s.fehlt, fertig: s.fertig, leer: s.leer, aus: s.aus}])),
      satz: document.querySelector('.lt-satz')?.textContent || '',
      tafel: document.getElementById('linsenTafel').textContent,
      wert: document.querySelector('#male .mal[data-linse=wasser] b').textContent,
    };
  });
const spanne = async (p, s) => {
  await p.evaluate(s => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === s && b.offsetParent).click(), s);
  await p.clock.runFor(400).catch(() => {});
};
const bilanz = (n, r) => {
  const je = r.S.map(() => 0);
  for (const s of Object.values(r.s)) {
    let q = 0;
    for (const a of s.aus) {
      je[a.j] += a.h;
      q += a.h;
    }
    ok(n+': step never above its need', q <= s.h + 0.001, [q, s.h]);
  }
  ok(
    n+': period never above its supply',
    je.every((h, j) => h <= r.S[j] + 0.001),
    [je, r.S],
  );
  if (r.art === 'stunden' && !r.vorab)
    ok(
      n+': supply = distributed + reserve',
      r.S.every((h, j) => nah(h, je[j] + r.rest[j])),
      [r.S, je, r.rest],
    );
};
const texte = (n, t) => {
  ok(
    n+': no special characters that do not belong in the text',
    !/[—!→←↑↓]|undefined|NaN|\[object/.test(t),
    t.match(/.{20}([—!→←↑↓]|undefined|NaN|\[object).{20}/)?.[0],
  );
};
const drin = p =>
  p.evaluate(() => {
    const O = Linsen.O,
      B = O.b;
    return {
      aus: O.m.punkte.filter(p => !(p.x >= 2 && p.y >= 2 && p.x <= B.w - 2 && p.y <= B.h - 2 && isFinite(p.r))).length,
      seen: O.m.seen.filter(s => !(s.x - s.r >= 0 && s.x + s.r <= B.w && s.y + s.r <= B.h && s.y - s.r > 0)).length,
      n: O.m.punkte.length,
      dop: O.m.punkte.length - new Set(O.m.punkte.map(p => p.id)).size,
      ueber: O.m.seen.flatMap((a, i) => O.m.seen.slice(i + 1).filter(b => Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.93)).length,
    };
  });
const pro = async (n, plan, f, o = {}) => {
  const t = await T.auf({plan, jetzt: H + 'T10:00:00', linse: 'wasser', mv: false, ...o});
  try {
    if (o.sp) await spanne(t.p, o.sp);
    const r = await lesen(t.p);
    bilanz(n, r);
    texte(n, r.tafel);
    await f(r, t.p, t);
  } finally {
    await t.c.close();
  }
};
T.teile({
  fristen: async () => {
    await pro(
      'enough',
      hand([
        {tag: 6, h: 4},
        {tag: 20, h: 10, z: 2},
      ]),
      r => {
        ok('enough: 28 days of 2 h', nah(r.frei, 56) && nah(r.bedarf, 14) && nah(r.saldo, 42) && nah(r.ende, 42), r);
        ok('enough: nothing is missing', r.fehlt === 0 && /^The hours are enough: you have 56\sh free and need 14\sh/.test(r.satz), r.satz);
        ok('enough: tightest spot on day 6 with 10 h', nah(r.eng.w, 10), r.eng);
        ok('enough: biggest consumer', /“Goal Two” needs the most: 10\sh/.test(r.satz));
        ok('short value', r.wert.replace(/\s/g, ' ') === '+42 h', r.wert);
      },
      {sp: '28D'},
    );
    await pro(
      'exactly enough',
      hand([{tag: 2, h: 6}]),
      r => {
        ok('exact: 3 days, 6 h, nothing is missing', r.fehlt === 0 && nah(r.eng.w, 0), [r.fehlt, r.eng]);
      },
      {sp: '7D'},
    );
    await pro(
      'short',
      hand([{tag: 2, h: 10}]),
      r => {
        ok('short: 4 h are missing', nah(r.fehlt, 4) && r.erst === 's0', r.fehlt);
        ok('short: fully covered on day 5', r.s.s0.fertig === D.add(H, 4), r.s.s0);
        ok(
          'short: sentence names day and amount',
          r.satz.includes('17 Sep 2027') && /lacks 4\sh in total/.test(r.satz) && r.satz.includes('not everywhere in time'),
          r.satz,
        );
      },
      {sp: '7D'},
    );
    await pro(
      'two deadlines',
      hand([
        {tag: 2, h: 6},
        {tag: 4, h: 6, z: 2},
      ]),
      r => ok('conflict: only the later deadline loses 2 h', r.s.s0.fehlt === 0 && nah(r.s.s1.fehlt, 2), r.s),
      {sp: '7D'},
    );
    await pro(
      'same deadline',
      hand([
        {tag: 2, h: 6},
        {tag: 2, h: 6, z: 2, mu: 1},
      ]),
      r => ok('must-do first', nah(r.s.s0.fehlt, 6) && r.s.s1.fehlt === 0, r.s),
      {sp: '7D'},
    );
    await pro(
      'overdue',
      hand([
        {tag: -3, h: 5},
        {tag: 3, h: 4, z: 2},
      ]),
      r => {
        ok('overdue drinks first, 1 h is missing', nah(r.s.s1.fehlt, 1) && nah(r.vorbei, 5), r.s);
        ok('note: without the overdue steps it is enough', r.satz.includes('Without the overdue steps, the hours would be enough'), r.satz);
        ok('overdue counts toward the first period', nah(r.D[0], 5), r.D);
        ok('river starts with a shortfall', nah(r.W[0], -5), r.W);
      },
      {sp: '7D'},
    );
    await pro(
      'no estimate',
      hand([{tag: 3}, {tag: 4, z: 2}, {h: 3}]),
      r => {
        ok('fog counted', r.nebel === 2 && r.bedarf === 0 && r.ohne === 1, r);
        ok('fog in the text', /2 steps with unknown hours/.test(r.tafel));
      },
      {sp: '7D'},
    );
  },
  vorrat: async () => {
    await pro(
      'nothing free',
      hand(
        [
          {tag: 3, h: 4},
          {tag: -2, h: 2},
        ],
        0,
      ),
      r => {
        ok('supply 0', r.frei === 0 && nah(r.fehlt, 4) && nah(r.saldo, -6), r);
        ok('sentence', r.satz.startsWith('There are no free hours in this time range, but the steps need 6'), r.satz);
        ok('no invented end date', r.s.s0.fertig === '' && /in the foreseeable future/.test(r.tafel) === false, r.s);
      },
      {sp: '7D'},
    );
    await pro(
      'start',
      hand([{tag: 5, h: 6, s: D.add(H, 4)}]),
      r => {
        ok('window of two days: 2 h are missing', nah(r.fehlt, 2), r.s);
        ok(
          'window: sentence names the start, not a dry river',
          /between start and deadline/.test(r.satz) && !/dry/.test(r.satz) && /With an earlier start, the hours would be enough/.test(r.satz),
          r.satz,
        );
      },
      {sp: '7D'},
    );
    await pro(
      'lead time',
      hand([{tag: 13, h: 20}]),
      (r, p) =>
        ok(
          '28 days: seven days before must help supply',
          r.fehlt === 0 &&
            r.s.s0.aus.length >= 3 &&
            nah(
              r.s.s0.aus.reduce((a, q) => a + q.h, 0),
              20,
            ),
          r.s.s0.aus,
        ),
      {sp: '28D'},
    );
    await pro(
      'later',
      hand([{tag: 9, h: 16}]),
      r => {
        ok('for other deadlines', nah(r.vorab, 10) && nah(r.saldo, 14), [r.vorab, r.saldo]);
      },
      {sp: '7D'},
    );
    await pro(
      'tracked today',
      hand([{tag: 5, h: 6}], 2, {['t/s0/' + H.slice(0, 7)]: {[H.slice(8)]: 90}}),
      r => {
        ok('tracked time is taken off the supply and the need', nah(r.frei, 12.5) && nah(r.bedarf, 4.5), [r.frei, r.bedarf]);
      },
      {sp: '7D'},
    );
    await pro(
      'used up',
      hand([{tag: 5, h: 1}], 2, {['t/s0/' + H.slice(0, 7)]: {[D.add(H, -1).slice(8)]: 90}}),
      r => ok('a used-up estimate is fog, not zero', r.nebel === 1 && /used up/.test(r.tafel)),
      {sp: '7D'},
    );
    await pro(
      'costs',
      hand([
        {tag: 3, h: 1, c: 120},
        {tag: 5, h: 1, z: 2, c: 30},
        {c: 9, h: 1},
      ]),
      async (r, p) => {
        ok('costs counted', r.kosten === 150);
        await p.click('#linsenTafel >> text=Money');
        await p.clock.runFor(300);
        const q = await lesen(p);
        ok(
          'money: total and lakes',
          q.art === 'geld' && q.bedarf === 150 && /€150/.test(q.satz) && q.satz.includes('The plan does not know your income'),
          q.satz,
        );
        texte('Money', q.tafel);
        await p.click('#linsenTafel >> text=Tracked');
        await p.clock.runFor(300);
        const e = await lesen(p);
        ok('Tracked without times: honestly empty', e.art === 'erfasst' && /no time was tracked/.test(e.satz), e.satz);
        texte('Tracked', e.tafel);
      },
      {sp: '7D'},
    );
  },
  zeitraeume: async () => {
    const t = await T.auf({plan: D.plan({n: 260}), jetzt: H + 'T10:00:00', linse: 'wasser'}),
      p = t.p;
    for (const sp of ['7D', '28D', '12W', '1Y', '5Y']) {
      await spanne(p, sp);
      const r = await lesen(p);
      bilanz(sp, r);
      texte(sp, r.tafel);
      const d = await drin(p);
      ok(sp+': everything inside the area', !d.aus && !d.seen && !d.dop && !d.ueber, d);
      ok(
        sp+': total per period',
        nah(
          r.S.reduce((a, b) => a + b, 0),
          r.frei,
        ) &&
          nah(
            r.D.reduce((a, b) => a + b, 0),
            r.bedarf,
          ) &&
          nah(r.ende, r.saldo),
        r,
      );
      ok(
        sp+': same as the map',
        await p.evaluate(() => {
          const K = Linsen.O.k;
          return Math.abs(Linsen.O.m.frei - K.abschnitte.reduce((s, a) => s + Math.max(0, a.stunden - a.gebucht), 0)) < 0.02;
        }),
      );
    }
    await spanne(p, '1Y');
    /* next and previous time range */
    const pf = async n => {
      await p.evaluate(
        n => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === n && b.offsetParent && !b.closest('#linsenTafel')).click(),
        n,
      );
      await p.clock.runFor(400);
    };
    await pf('›');
    let r = await lesen(p);
    ok('next time range starts with the supply from before', r.art === 'stunden' && nah(r.W[0] + r.saldo, r.ende) && /Carried over/.test(r.tafel), [
      r.W[0],
      r.saldo,
      r.ende,
    ]);
    bilanz('next', r);
    await pf('‹');
    await pf('‹');
    r = await lesen(p);
    ok('previous time range shows tracked time', r.art === 'erfasst' && r.bedarf > 0 && r.wert === '', [r.art, r.bedarf, r.wert]);
    texte('previous', r.tafel);
    bilanz('previous', r);
    ok('hours are not a choice there', (await p.locator('#linsenTafel [data-act="linse.knopf"]').count()) === 2);
    const m0 = await p.evaluate(() => {
      const m = Linsen.O.m;
      return Math.abs(P.s.minuten(null, m.von, m.bis) / 60 - m.bedarf);
    });
    ok('Tracked = time account', m0 < 0.05, m0);
    await pf('›');
    /* Area */
    await p.evaluate(() => document.querySelectorAll('.fieldgrid .sector')[1].click());
    await p.clock.runFor(400);
    r = await lesen(p);
    ok(
      'area filter in the sentence and in the list',
      /^You have [\d.,]+\sh free, and the area “Degrees” needs/.test(r.satz) &&
        (await p.evaluate(() => {
          const m = Linsen.O.m;
          return [...document.querySelectorAll('#linsenTafel .lt-w')].every(
            b => /^(q\d+|reserve)$/.test(b.dataset.w) || P.area(P.it(b.dataset.w)) === 'studium',
          );
        })),
      r.satz,
    );
    await p.evaluate(() => document.querySelectorAll('.fieldgrid .sector')[1].click());
    await p.clock.runFor(400);
    /* Selecting every point, lake and period; paths carry the same hours */
    const w = await p.evaluate(() => {
      const O = Linsen.O,
        l = O.offen,
        c = document.createElement('canvas').getContext('2d'),
        r = [];
      for (const id of [...O.m.punkte.map(p => p.id), ...O.m.zonen.map(z => z.id)]) {
        const f = {auf: 1, roh: 1, hover: id, wahl: id, ruhig: true, reihe: -1, f: Look.f, zoom: 1, neig: {x: 0, y: 0}, sx: 0, sy: 0, sicht: [0, 0, O.b.w, O.b.h], fein: 1};
        l.male(c, O.m, O.b, 3, f);
        const h = O.m.hl,
          s = [...h.q.values()].reduce((a, b) => a + b, 0),
          t = l.tafel(O.m, id, O.k);
        r.push([id, s, h.l.every(z => z.p.every(isFinite)), t.gruppen.some(g => g.id === id || g.zeilen.some(z => z.id === id)), h.l.length]);
      }
      return r;
    });
    ok(
      'paths finite everywhere',
      w.every(z => z[2]),
    );
    ok(
      'every selection is shown in the panel',
      w.every(z => z[3]),
      w.filter(z => !z[3]),
    );
    const z = await p.evaluate(() => {
      const m = Linsen.O.m;
      return m.seen.map(s => [s.id, m.fluss.filter(q => q.e.see === s).reduce((a, q) => a + q.h, 0)]);
    });
    for (const [id, h] of z) ok('lake: path = distributed hours', nah(w.find(q => q[0] === id)[1], h), [id, h]);
    /* Mouse, keyboard, pointing */
    const pt = await p.evaluate(() => {
      const q = Linsen.O.m.punkte.find(p => p.e),
        r = document.getElementById('linse').getBoundingClientRect();
      return {id: q.id, x: r.left + q.x, y: r.top + q.y};
    });
    await p.mouse.move(pt.x, pt.y);
    await p.clock.runFor(200);
    ok('hint on hover', await p.locator('#linsenTip').isVisible());
    await p.mouse.click(pt.x, pt.y);
    await p.clock.runFor(300);
    ok('click selects the step', (await p.evaluate(() => Linsen.O.wahl)) === pt.id);
    ok('Open entry is ready', (await p.locator('#linsenTafel .lt-z.an [data-ed]').count()) === 1);
    await p.keyboard.press('Escape');
    await p.keyboard.press('ArrowDown');
    ok('arrow key selects', await p.evaluate(() => !!Linsen.O.wahl));
    await p.keyboard.press('Escape');
    const qx = await p.evaluate(() => {
      const G = Linsen.O.m.G,
        r = document.getElementById('linse').getBoundingClientRect();
      return [r.left + G.X(4), r.top + 40];
    });
    await p.mouse.click(...qx);
    await p.clock.runFor(200);
    ok('click on a period', (await p.evaluate(() => Linsen.O.wahl)) === 'q4');
    /* The plan stays unchanged */
    ok('lens changes nothing', (await p.evaluate(() => P.undo.length)) === 0);
    await t.c.close();
  },
  faelle: async () => {
    await pro(
      'without any estimate',
      (() => {
        const q = D.plan({n: 120});
        for (const k in q.items) delete q.items[k].h;
        return q;
      })(),
      r => ok('all fog', r.bedarf === 0 && r.nebel > 20 && !/Biggest consumers/.test(r.tafel), r.nebel),
    );
    await pro(
      'no past',
      (() => {
        const q = D.plan({n: 60});
        for (const k in q.x) if (k.startsWith('t/')) delete q.x[k];
        return q;
      })(),
      async (r, p) => {
        await p.click('#linsenTafel >> text=Tracked');
        await p.clock.runFor(200);
        ok('no time tracked', /no time was tracked/.test((await lesen(p)).satz));
      },
    );
    await pro('five steps', hand([{tag: 3, h: 2}, {tag: 30, h: 5, z: 2}, {tag: 90, h: 8}, {tag: 200, h: 3, z: 2}, {tag: 300}]), async (r, p) => {
      const d = await drin(p);
      ok('five steps there', d.n === 5 && !d.aus && !d.seen, d);
    });
    await pro('leer', 'empty', (r, p) => ok('empty plan: honest sentence', /no estimated step/.test(r.satz) && r.bedarf === 0, r.satz), {
      ui: {start: {weg: 1}},
    });
  },
  groessen: async () => {
    for (const [w, h, touch] of [
      [1440, 1000],
      [1024, 768],
      [390, 844, true],
    ])
      for (const look of ['arkan', 'ultra', 'nacht', 'stadt']) {
        const t = await T.auf({w, h, touch, look, plan: D.plan({n: 260}), jetzt: H + 'T10:00:00', linse: 'wasser'}),
          d = await drin(t.p);
        ok(w+' '+look+': inside the area, without overlap', d.n > 90 && !d.aus && !d.seen && !d.ueber, d);
        ok(w+': no overflow', (await t.ueber()) <= 0);
        const farbe = await t.p.evaluate(() => {
          const c = document.getElementById('linse'),
            q = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let n = 0,
            s = 0;
          for (let i = 3; i < q.length; i += 4) {
            s++;
            if (q[i] > 20 && q[i - 1] + q[i - 2] + q[i - 3] > 60) n++;
          }
          return n / s;
        });
        ok(w+' '+look+': drawn, mostly black', farbe > 0.02 && farbe < 0.5, farbe);
        ok(
          w+' '+look+': type large enough and without overlap',
          await t.p.evaluate(mob => {
            const m = Linsen.O.m,
              T = m.txt.filter(s => s.g >= (mob ? 10 : 11));
            if (T.length !== m.txt.length) return false;
            const R = T.map(s => {
              const w = s.t.length * s.g * 0.602,
                x = s.al === 'left' ? s.x : s.x - w / 2;
              return [x, s.y - s.g * 0.8, w, s.g, s.t];
            });
            for (let i = 0; i < R.length; i++) {
              if (R[i][0] < -1 || R[i][0] + R[i][2] > Linsen.O.b.w + 1) return false;
              for (let j = 0; j < i; j++)
                if (
                  R[i][0] < R[j][0] + R[j][2] - 1 &&
                  R[i][0] + R[i][2] > R[j][0] + 1 &&
                  R[i][1] < R[j][1] + R[j][3] - 1 &&
                  R[i][1] + R[i][3] > R[j][1] + 1
                )
                  return false;
            }
            return true;
          }, !!touch),
        );
        await t.c.close();
      }
  },
  tempo: async () => {
    const t = await T.auf({plan: D.plan({n: 300, heute: new Date().toISOString().slice(0, 10)}), linse: 'wasser'}),
      p = t.p,
      z = await p.evaluate(() => {
        const O = Linsen.O,
          l = O.offen,
          r = [];
        for (let i = 0; i < 6; i++) {
          const a = performance.now(),
            K = Linsen.kontext(),
            m = l.rechne(K);
          l.baue(m, O.b, K);
          r.push(performance.now() - a);
        }
        return r.sort((a, b) => a - b);
      });
    ok('300 steps: calculate and build in under 250 ms', z[3] < 250, z);
    const b = await p.evaluate(async () => {
      const d = [];
      for (let i = 0; i < 20; i++) {
        await new Promise(r => setTimeout(r, 60));
        d.push(Linsen.O.dauer);
      }
      return d.sort((a, b) => a - b);
    });
    ok('one image in under 14 ms', b[15] < 14, b);
    console.log('Build median '+z[3].toFixed(0)+' ms, image median '+b[10].toFixed(1)+' ms, at most '+b[19].toFixed(1)+' ms');
    await p.click('#lk');
    await p.waitForTimeout(500);
    ok('look changes while the lens is open', await p.evaluate(() => Look.id !== 'arkan' && !!Linsen.O.m.G));
    await t.c.close();
    const s = await T.auf({plan: D.plan({n: 220, heute: new Date().toISOString().slice(0, 10)}), ruhe: true, mv: false, linse: 'wasser'}),
      bild = () =>
        s.p.evaluate(() => document.getElementById('linse').toDataURL().length + ':' + Mathe.hash(document.getElementById('linse').toDataURL()));
    const a = await bild();
    await s.p.waitForTimeout(400);
    ok('calm: still, complete image', a === (await bild()));
  },
});
