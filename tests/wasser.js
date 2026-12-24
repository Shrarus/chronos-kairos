/* Linse „Ressourcen“ in der Seite: Hand-Pläne, Bilanz, Zeiträume, Größen, Looks, Bedienung, Text. */
const T = require('./lib'),
  {ok, D} = T,
  H = D.HEUTE,
  nah = (a, b) => Math.abs(a - b) < 0.02;
const hand = (steps, std = 2, extra = {}) => {
  const items = {
      g1: {t: 'Ziel Eins', b: 'beruf', st: 'offen', ord: 1},
      g2: {t: 'Ziel Zwei', b: 'geld', st: 'offen', ord: 2},
      e1: {t: 'Etappe', p: 'g1', st: 'offen', ord: 3},
      e2: {t: 'Etappe', p: 'g2', st: 'offen', ord: 4},
    },
    x = {
      'o/fn': {kapazitaet: 1, timer: 1, abhaengig: 1, bewertung: 1},
      'o/std': Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(i => ['w' + i, std])),
      ...extra,
    };
  steps.forEach((s, i) => {
    const {tag, z = 1, ...r} = s;
    items['s' + i] = {t: 'Schritt ' + i, p: 'e' + z, st: 'offen', ord: 10 + i, ...(tag == null ? {} : {e: D.add(H, tag)}), ...r};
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
    ok(n + ': Schritt nie über Bedarf', q <= s.h + 0.001, [q, s.h]);
  }
  ok(
    n + ': Abschnitt nie über Vorrat',
    je.every((h, j) => h <= r.S[j] + 0.001),
    [je, r.S],
  );
  if (r.art === 'stunden' && !r.vorab)
    ok(
      n + ': Vorrat = verteilt + Reserve',
      r.S.every((h, j) => nah(h, je[j] + r.rest[j])),
      [r.S, je, r.rest],
    );
};
const texte = (n, t) => {
  ok(
    n + ': keine Sonderzeichen, die nicht in den Text gehören',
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
      'genug',
      hand([
        {tag: 6, h: 4},
        {tag: 20, h: 10, z: 2},
      ]),
      r => {
        ok('genug: 28 Tage zu 2 h', nah(r.frei, 56) && nah(r.bedarf, 14) && nah(r.saldo, 42) && nah(r.ende, 42), r);
        ok('genug: nichts fehlt', r.fehlt === 0 && /^Die Stunden reichen: 56\sh sind frei, 14\sh/.test(r.satz), r.satz);
        ok('genug: engste Stelle am 6. Tag mit 10 h', nah(r.eng.w, 10), r.eng);
        ok('genug: Verbraucher', /„Ziel Zwei“ mit 10\sh/.test(r.satz));
        ok('Kurzwert', r.wert.replace(/\s/g, ' ') === '+42 h', r.wert);
      },
      {sp: '28T'},
    );
    await pro(
      'genau genug',
      hand([{tag: 2, h: 6}]),
      r => {
        ok('genau: 3 Tage, 6 h, nichts fehlt', r.fehlt === 0 && nah(r.eng.w, 0), [r.fehlt, r.eng]);
      },
      {sp: '7T'},
    );
    await pro(
      'knapp',
      hand([{tag: 2, h: 10}]),
      r => {
        ok('knapp: 4 h fehlen', nah(r.fehlt, 4) && r.erst === 's0', r.fehlt);
        ok('knapp: ganz gedeckt am 5. Tag', r.s.s0.fertig === D.add(H, 4), r.s.s0);
        ok(
          'knapp: Satz nennt Tag und Menge',
          r.satz.includes('17.9.2027') && /4\sh zu wenig/.test(r.satz) && r.satz.includes('nicht überall rechtzeitig'),
          r.satz,
        );
      },
      {sp: '7T'},
    );
    await pro(
      'zwei Fristen',
      hand([
        {tag: 2, h: 6},
        {tag: 4, h: 6, z: 2},
      ]),
      r => ok('Streit: nur die spätere Frist verliert 2 h', r.s.s0.fehlt === 0 && nah(r.s.s1.fehlt, 2), r.s),
      {sp: '7T'},
    );
    await pro(
      'gleiche Frist',
      hand([
        {tag: 2, h: 6},
        {tag: 2, h: 6, z: 2, mu: 1},
      ]),
      r => ok('Pflicht zuerst', nah(r.s.s0.fehlt, 6) && r.s.s1.fehlt === 0, r.s),
      {sp: '7T'},
    );
    await pro(
      'überfällig',
      hand([
        {tag: -3, h: 5},
        {tag: 3, h: 4, z: 2},
      ]),
      r => {
        ok('überfällig trinkt zuerst, 1 h fehlt', nah(r.s.s1.fehlt, 1) && nah(r.vorbei, 5), r.s);
        ok('Hinweis: ohne Überfälliges reicht es', r.satz.includes('Ohne das Überfällige würde es reichen'), r.satz);
        ok('überfällig zählt in den ersten Abschnitt', nah(r.D[0], 5), r.D);
        ok('Fluss beginnt im Rückstand', nah(r.W[0], -5), r.W);
      },
      {sp: '7T'},
    );
    await pro(
      'ohne Schätzung',
      hand([{tag: 3}, {tag: 4, z: 2}, {h: 3}]),
      r => {
        ok('Nebel gezählt', r.nebel === 2 && r.bedarf === 0 && r.ohne === 1, r);
        ok('Nebel im Text', /2 Schritte mit unbekanntem Bedarf/.test(r.tafel));
      },
      {sp: '7T'},
    );
  },
  vorrat: async () => {
    await pro(
      'nichts frei',
      hand(
        [
          {tag: 3, h: 4},
          {tag: -2, h: 2},
        ],
        0,
      ),
      r => {
        ok('Vorrat 0', r.frei === 0 && nah(r.fehlt, 4) && nah(r.saldo, -6), r);
        ok('Satz', r.satz.startsWith('In diesem Zeitraum sind keine Stunden frei. Gebraucht werden 6'), r.satz);
        ok('kein erfundenes Enddatum', r.s.s0.fertig === '' && /auf absehbare Zeit nicht/.test(r.tafel) === false, r.s);
      },
      {sp: '7T'},
    );
    await pro(
      'Beginn',
      hand([{tag: 5, h: 6, s: D.add(H, 4)}]),
      r => {
        ok('Fenster von zwei Tagen: 2 h fehlen', nah(r.fehlt, 2), r.s);
        ok(
          'Fenster: Satz nennt den Beginn, nicht einen trockenen Fluss',
          /zwischen Beginn und Frist/.test(r.satz) && !/trocken/.test(r.satz) && /Mit früherem Beginn würden die Stunden reichen/.test(r.satz),
          r.satz,
        );
      },
      {sp: '7T'},
    );
    await pro(
      'Vorlauf',
      hand([{tag: 13, h: 20}]),
      (r, p) =>
        ok(
          '28 Tage: sieben Tage davor müssen mitliefern',
          r.fehlt === 0 &&
            r.s.s0.aus.length >= 3 &&
            nah(
              r.s.s0.aus.reduce((a, q) => a + q.h, 0),
              20,
            ),
          r.s.s0.aus,
        ),
      {sp: '28T'},
    );
    await pro(
      'später',
      hand([{tag: 9, h: 16}]),
      r => {
        ok('für andere Fristen', nah(r.vorab, 10) && nah(r.saldo, 14), [r.vorab, r.saldo]);
      },
      {sp: '7T'},
    );
    await pro(
      'erfasst heute',
      hand([{tag: 5, h: 6}], 2, {['t/s0/' + H.slice(0, 7)]: {[H.slice(8)]: 90}}),
      r => {
        ok('Gebuchtes geht vom Vorrat und vom Bedarf ab', nah(r.frei, 12.5) && nah(r.bedarf, 4.5), [r.frei, r.bedarf]);
      },
      {sp: '7T'},
    );
    await pro(
      'aufgebraucht',
      hand([{tag: 5, h: 1}], 2, {['t/s0/' + H.slice(0, 7)]: {[D.add(H, -1).slice(8)]: 90}}),
      r => ok('aufgebrauchte Schätzung ist Nebel, nicht null', r.nebel === 1 && /aufgebraucht/.test(r.tafel)),
      {sp: '7T'},
    );
    await pro(
      'Kosten',
      hand([
        {tag: 3, h: 1, c: 120},
        {tag: 5, h: 1, z: 2, c: 30},
        {c: 9, h: 1},
      ]),
      async (r, p) => {
        ok('Kosten gezählt', r.kosten === 150);
        await p.click('#linsenTafel >> text=Geld');
        await p.clock.runFor(300);
        const q = await lesen(p);
        ok(
          'Geld: Summe und Seen',
          q.art === 'geld' && q.bedarf === 150 && /150\s€/.test(q.satz) && q.satz.includes('Einnahmen kennt der Plan nicht'),
          q.satz,
        );
        texte('Geld', q.tafel);
        await p.click('#linsenTafel >> text=Erfasst');
        await p.clock.runFor(300);
        const e = await lesen(p);
        ok('Erfasst ohne Zeiten: ehrlich leer', e.art === 'erfasst' && /ist keine Zeit erfasst/.test(e.satz), e.satz);
        texte('Erfasst', e.tafel);
      },
      {sp: '7T'},
    );
  },
  zeitraeume: async () => {
    const t = await T.auf({plan: D.plan({n: 260}), jetzt: H + 'T10:00:00', linse: 'wasser'}),
      p = t.p;
    for (const sp of ['7T', '28T', '12W', '1J', '5J']) {
      await spanne(p, sp);
      const r = await lesen(p);
      bilanz(sp, r);
      texte(sp, r.tafel);
      const d = await drin(p);
      ok(sp + ': alles in der Fläche', !d.aus && !d.seen && !d.dop && !d.ueber, d);
      ok(
        sp + ': Summe je Abschnitt',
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
        sp + ': wie die Karte',
        await p.evaluate(() => {
          const K = Linsen.O.k;
          return Math.abs(Linsen.O.m.frei - K.abschnitte.reduce((s, a) => s + Math.max(0, a.stunden - a.gebucht), 0)) < 0.02;
        }),
      );
    }
    await spanne(p, '1J');
    /* nächster und voriger Zeitraum */
    const pf = async n => {
      await p.evaluate(
        n => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === n && b.offsetParent && !b.closest('#linsenTafel')).click(),
        n,
      );
      await p.clock.runFor(400);
    };
    await pf('›');
    let r = await lesen(p);
    ok('nächster Zeitraum beginnt mit dem Vorrat von vorher', r.art === 'stunden' && nah(r.W[0] + r.saldo, r.ende) && /Von vorher/.test(r.tafel), [
      r.W[0],
      r.saldo,
      r.ende,
    ]);
    bilanz('nächster', r);
    await pf('‹');
    await pf('‹');
    r = await lesen(p);
    ok('voriger Zeitraum zeigt Erfasstes', r.art === 'erfasst' && r.bedarf > 0 && r.wert === '', [r.art, r.bedarf, r.wert]);
    texte('voriger', r.tafel);
    bilanz('voriger', r);
    ok('Stunden sind dort keine Wahl', (await p.locator('#linsenTafel [data-act="linse.knopf"]').count()) === 2);
    const m0 = await p.evaluate(() => {
      const m = Linsen.O.m;
      return Math.abs(P.s.minuten(null, m.von, m.bis) / 60 - m.bedarf);
    });
    ok('Erfasst = Zeitkonto', m0 < 0.05, m0);
    await pf('›');
    /* Bereich */
    await p.evaluate(() => document.querySelectorAll('.fieldgrid .sector')[1].click());
    await p.clock.runFor(400);
    r = await lesen(p);
    ok(
      'Bereichsfilter im Satz und in der Liste',
      r.satz.startsWith('Der Bereich Abschlüsse braucht') &&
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
    /* Auswahl von jedem Punkt, See, Abschnitt; Wege tragen dieselben Stunden */
    const w = await p.evaluate(() => {
      const O = Linsen.O,
        l = O.offen,
        c = document.createElement('canvas').getContext('2d'),
        r = [];
      for (const id of [...O.m.punkte.map(p => p.id), ...O.m.zonen.map(z => z.id)]) {
        const f = {auf: 1, roh: 1, hover: id, wahl: id, ruhig: true, reihe: -1, f: Look.f, zoom: 1};
        l.male(c, O.m, O.b, 3, f);
        const h = O.m.hl,
          s = [...h.q.values()].reduce((a, b) => a + b, 0),
          t = l.tafel(O.m, id, O.k);
        r.push([id, s, h.l.every(z => z.p.every(isFinite)), t.gruppen.some(g => g.id === id || g.zeilen.some(z => z.id === id)), h.l.length]);
      }
      return r;
    });
    ok(
      'Wege überall endlich',
      w.every(z => z[2]),
    );
    ok(
      'jede Auswahl steht in der Tafel',
      w.every(z => z[3]),
      w.filter(z => !z[3]),
    );
    const z = await p.evaluate(() => {
      const m = Linsen.O.m;
      return m.seen.map(s => [s.id, m.fluss.filter(q => q.e.see === s).reduce((a, q) => a + q.h, 0)]);
    });
    for (const [id, h] of z) ok('See: Weg = verteilte Stunden', nah(w.find(q => q[0] === id)[1], h), [id, h]);
    /* Maus, Tastatur, Zeigen */
    const pt = await p.evaluate(() => {
      const q = Linsen.O.m.punkte.find(p => p.e),
        r = document.getElementById('linse').getBoundingClientRect();
      return {id: q.id, x: r.left + q.x, y: r.top + q.y};
    });
    await p.mouse.move(pt.x, pt.y);
    await p.clock.runFor(200);
    ok('Hinweis beim Zeigen', await p.locator('#linsenTip').isVisible());
    await p.mouse.click(pt.x, pt.y);
    await p.clock.runFor(300);
    ok('Klick wählt den Schritt', (await p.evaluate(() => Linsen.O.wahl)) === pt.id);
    ok('Eintrag öffnen steht bereit', (await p.locator('#linsenTafel .lt-z.an [data-ed]').count()) === 1);
    await p.keyboard.press('Escape');
    await p.keyboard.press('ArrowDown');
    ok('Pfeiltaste wählt', await p.evaluate(() => !!Linsen.O.wahl));
    await p.keyboard.press('Escape');
    const qx = await p.evaluate(() => {
      const G = Linsen.O.m.G,
        r = document.getElementById('linse').getBoundingClientRect();
      return [r.left + G.X(4), r.top + 40];
    });
    await p.mouse.click(...qx);
    await p.clock.runFor(200);
    ok('Klick auf Abschnitt', (await p.evaluate(() => Linsen.O.wahl)) === 'q4');
    /* Plan bleibt unverändert */
    ok('Linse ändert nichts', (await p.evaluate(() => P.undo.length)) === 0);
    await t.c.close();
  },
  faelle: async () => {
    await pro(
      'ohne jede Schätzung',
      (() => {
        const q = D.plan({n: 120});
        for (const k in q.items) delete q.items[k].h;
        return q;
      })(),
      r => ok('alles Nebel', r.bedarf === 0 && r.nebel > 20 && !/Größte Verbraucher/.test(r.tafel), r.nebel),
    );
    await pro(
      'keine Vergangenheit',
      (() => {
        const q = D.plan({n: 60});
        for (const k in q.x) if (k.startsWith('t/')) delete q.x[k];
        return q;
      })(),
      async (r, p) => {
        await p.click('#linsenTafel >> text=Erfasst');
        await p.clock.runFor(200);
        ok('keine Zeit erfasst', /ist keine Zeit erfasst/.test((await lesen(p)).satz));
      },
    );
    await pro('fünf Schritte', hand([{tag: 3, h: 2}, {tag: 30, h: 5, z: 2}, {tag: 90, h: 8}, {tag: 200, h: 3, z: 2}, {tag: 300}]), async (r, p) => {
      const d = await drin(p);
      ok('fünf Schritte da', d.n === 5 && !d.aus && !d.seen, d);
    });
    await pro('leer', 'leer', (r, p) => ok('leerer Plan: ehrlicher Satz', /kein geschätzter Schritt/.test(r.satz) && r.bedarf === 0, r.satz), {
      ui: {start: {weg: 1}},
    });
  },
  groessen: async () => {
    for (const [w, h, touch] of [
      [1440, 1000],
      [1024, 768],
      [390, 844, true],
    ])
      for (const look of ['arkan', 'nacht', 'stadt']) {
        const t = await T.auf({w, h, touch, look, plan: D.plan({n: 260}), jetzt: H + 'T10:00:00', linse: 'wasser'}),
          d = await drin(t.p);
        ok(w + ' ' + look + ': in der Fläche, ohne Überschneidung', d.n > 90 && !d.aus && !d.seen && !d.ueber, d);
        ok(w + ': kein Überlauf', (await t.ueber()) <= 0);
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
        ok(w + ' ' + look + ': gezeichnet, Schwarz überwiegt', farbe > 0.02 && farbe < 0.5, farbe);
        ok(
          w + ' ' + look + ': Schrift groß genug und ohne Überschneidung',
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
    ok('300 Schritte: rechnen und aufbauen unter 250 ms', z[3] < 250, z);
    const b = await p.evaluate(async () => {
      const d = [];
      for (let i = 0; i < 20; i++) {
        await new Promise(r => setTimeout(r, 60));
        d.push(Linsen.O.dauer);
      }
      return d.sort((a, b) => a - b);
    });
    ok('Einzelbild unter 14 ms', b[15] < 14, b);
    console.log('Aufbau Mittel ' + z[3].toFixed(0) + ' ms, Bild Mittel ' + b[10].toFixed(1) + ' ms, höchstens ' + b[19].toFixed(1) + ' ms');
    await p.click('#lk');
    await p.waitForTimeout(500);
    ok('Look wechselt bei offener Linse', await p.evaluate(() => Look.id !== 'arkan' && !!Linsen.O.m.G));
    await t.c.close();
    const s = await T.auf({plan: D.plan({n: 220, heute: new Date().toISOString().slice(0, 10)}), ruhe: true, mv: false, linse: 'wasser'}),
      bild = () =>
        s.p.evaluate(() => document.getElementById('linse').toDataURL().length + ':' + Mathe.hash(document.getElementById('linse').toDataURL()));
    const a = await bild();
    await s.p.waitForTimeout(400);
    ok('ruhig: stilles, vollständiges Bild', a === (await bild()));
  },
});
