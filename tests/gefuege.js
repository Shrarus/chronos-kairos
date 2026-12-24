/* Prüfungen zur Linse Gefüge mit kleinen, von Hand gerechneten Plänen */
const T = require('./lib'),
  {ok, D} = T,
  H = D.HEUTE,
  J = H + 'T10:00:00';
/* Jeden Tag genau 2 Stunden frei */
const X = {'o/fn': {abhaengig: 1, kapazitaet: 1, timer: 1}, 'o/std': {w1: 2, w2: 2, w3: 2, w4: 2, w5: 2, w6: 2, w7: 2}};
const E = (t, p, x = {}) => ({t, p, st: 'offen', ord: 1, ...x}),
  Z = (t, b) => ({t, b, st: 'offen', ord: 1});
const netz = p =>
  p.evaluate(() => {
    const N = Linsen.O.m.N,
      i = l => l.map(k => N.S[k].id);
    return {
      kette: i(N.kette),
      h: N.ketten[6].h,
      tragend: N.tragend.map(z => [N.S[z.i].id, z.n, z.h]),
      allein: i(N.allein),
      kreise: N.kreise.map(e => e.a + '>' + e.b),
      quer: N.aktiv.filter(e => e.quer).map(e => e.a + '>' + e.b),
      bereich: N.aktiv.filter(e => e.bereich).length,
      welten: N.welten.map(g => [g.id, g.n, g.offen]),
      last: Object.fromEntries(N.last.map(z => [N.S[z.i].id, z.n])),
      satz: document.querySelector('.lt-satz').textContent,
      werte: [...document.querySelectorAll('.lt-werte dd')].map(d => d.textContent),
      gr: [...document.querySelectorAll('.lt-g h3')].map(d => d.textContent),
      wert: document.querySelector('.mal[data-linse="gefuege"] b')?.textContent,
    };
  });
const auf = (items, o = {}) => T.auf({jetzt: J, linse: 'gefuege', mv: false, plan: {items, x: X, cap: 14}, ...o});
T.teile({
  /* 1. Bekannte längste Kette: a(3)-b(4)-d(5)=12 gegen a(3)-c(1)-d(5)=9; e steht allein; f ist fertig und hält g nicht auf */
  async kette() {
    const t = await auf({
        g1: Z('Ziel A', 'beruf'),
        g2: Z('Ziel B', 'geld'),
        et: E('Etappe', 'g1'),
        a: E('a', 'et', {h: 3, e: '2027-10-01'}),
        b: E('b', 'et', {h: 4, dp: 'a', e: '2027-10-02'}),
        c: E('c', 'et', {h: 1, dp: 'a'}),
        d: E('d', 'et', {h: 5, dp: 'b c', e: '2027-09-18'}),
        e: E('e', 'g2', {h: 9}),
        f: E('f', 'g2', {h: 8, st: 'fertig', d: '2027-09-01'}),
        g: E('g', 'g2', {h: 2, dp: 'f'}),
        k: E('k', 'g2', {h: 1, dp: 'd'}),
      }),
      n = await netz(t.p);
    ok('Kette a b d k', n.kette.join() === 'a,b,d,k', n.kette);
    ok('13 h', Math.abs(n.h - 13) < 1e-6, n.h);
    /* 13 h bei 2 h am Tag ab dem 15.9.: Tage 15 bis 21, also 21.9. */
    ok('Ende 21.9.', /21\.9\.2027/.test(n.satz), n.satz);
    ok('tragend: nur a mit 4', JSON.stringify(n.tragend) === '[["a",4,11]]', n.tragend);
    ok('allein: nur e', n.allein.join() === 'e', n.allein);
    ok('Brücke über Bereiche', n.quer.join() === 'd>k' && n.bereich === 1, n.quer);
    ok('d hat einen dahinter, b zwei, g null', n.last.d === 1 && n.last.b === 2 && n.last.g === 0, n.last);
    ok('Welten zählen Erledigtes mit', JSON.stringify(n.welten) === '[["g1",4,4],["g2",4,3]]', n.welten);
    ok('Etappe und Kreis tauchen richtig auf', !n.gr.includes('Im Kreis') && n.gr.includes('Brücken zwischen Bereichen'), n.gr);
    /* Frist von d am 18.9., frühestens am 20.9.: rot vermerkt */
    ok('Verspätung in der Kette', await t.p.evaluate(() => /frühestens 20\.9\.2027/.test(document.querySelector('#linsenTafel').textContent)));
    /* Strang von d: davor a b c mit 8 h, danach k */
    await t.p.evaluate(() => document.querySelector('[data-w="d"]').click());
    await t.p.clock.runFor(200);
    const w = await t.p.evaluate(() => {
      const M = Linsen.O.m;
      return [
        M.wahl.vor.length,
        M.wahl.hv,
        M.wahl.nach.length,
        M.wahl.kv.length,
        M.wahl.kn.length,
        document.querySelector('.lt-z.an .lt-m').textContent,
      ];
    });
    ok('Strang d', w[0] === 3 && w[1] === 8 && w[2] === 1 && w[3] === 4 && w[4] === 1, w);
    ok('Text dazu', /3 Schritte, 8 h/.test(w[5]) && /1 Schritt, 1 h/.test(w[5]), w[5]);
  },
  /* 2. Vorgänger an Etappe und Ziel: ganz g1 vor Etappe e2. x1(2) x2(3) vor y1(1) y2(4): längste Kette x2,y2 = 7 */
  async gruppen() {
    const t = await auf({
        g1: Z('A', 'beruf'),
        x1: E('x1', 'g1', {h: 2}),
        x2: E('x2', 'g1', {h: 3}),
        g2: Z('B', 'beruf'),
        e2: E('E2', 'g2', {dp: 'g1'}),
        y1: E('y1', 'e2', {h: 1}),
        y2: E('y2', 'e2', {h: 4}),
        z: E('z', 'g2', {h: 50}),
      }),
      n = await netz(t.p);
    ok('Kette durch Gruppen', n.kette.join() === 'x2,y2' && n.h === 7, n);
    ok('x1 trägt zwei', n.last.x1 === 2 && n.last.x2 === 2, n.last);
    ok('z allein', n.allein.join() === 'z', n.allein);
    ok('Brücke im selben Bereich', n.quer.join() === 'g1>e2' && n.bereich === 0, n);
    await t.p.evaluate(() => {
      const M = Linsen.O.m,
        g = M.N.wi.get('g2'),
        r = document.querySelector('#linse').getBoundingClientRect();
      window.o = [r.left + g.x, r.top + g.y];
    });
    const [x, y] = await t.p.evaluate(() => window.o);
    await t.p.mouse.click(x, y);
    await t.p.clock.runFor(200);
    const w = await t.p.evaluate(() => [
      Linsen.O.wahl,
      Linsen.O.m.wahl?.vor.length,
      Linsen.O.m.wahl?.hv,
      Linsen.O.m.wahl?.nach.length,
      !!document.querySelector('.gf-wahl [data-ed="g2"]'),
    ]);
    ok('Ziel gewählt: von außen 2 Schritte, 5 h', w[0] === 'g2' && w[1] === 2 && w[2] === 5 && w[3] === 0 && w[4], w);
  },
  /* 3. Kreise: a>b>a, c wartet auf sich selbst, Ziel wartet auf eigenen Schritt. Daneben eine heile Kette */
  async kreis() {
    const t = await auf({
        g1: Z('A', 'beruf'),
        a: E('a', 'g1', {h: 9, dp: 'b'}),
        b: E('b', 'g1', {h: 9, dp: 'a'}),
        c: E('c', 'g1', {h: 9, dp: 'c'}),
        g2: Z('B', 'leben'),
        d: E('d', 'g2', {h: 1}),
        e: E('e', 'g2', {h: 1, dp: 'd'}),
        g3: {...Z('C', 'geld'), dp: 'q'},
        q: E('q', 'g3', {h: 3}),
        weg: E('w', 'g2', {h: 1, dp: 'gibtsnicht d'}),
      }),
      n = await netz(t.p);
    ok('Kreise gefunden', ['a>b', 'b>a', 'c>c', 'q>g3'].every(k => n.kreise.includes(k)) && n.kreise.length === 4, n.kreise);
    ok('heile Kette bleibt', n.kette.length === 2 && n.kette[0] === 'd' && n.h === 2, n);
    ok('Gruppe Im Kreis', n.gr[0] === 'Im Kreis', n.gr);
  },
  /* 4. Ohne Schätzung zählt die Zahl der Schritte */
  async ohneSchaetzung() {
    const t = await auf({g1: Z('A', 'beruf'), a: E('a', 'g1'), b: E('b', 'g1', {dp: 'a'}), c: E('c', 'g1', {dp: 'b'}), d: E('d', 'g1', {dp: 'a'})}),
      n = await netz(t.p);
    ok('drei Glieder', n.kette.join() === 'a,b,c' && n.h === 0, n);
    ok('Satz ehrlich', /3 Schritte\. Ohne Schätzungen/.test(n.satz) && n.werte[2] === '3 Schritte' && n.werte[3] === 'offen', [n.satz, n.werte]);
  },
  /* 5. Ohne Vorgänger, ausgeschaltete Funktion, leerer Plan, leeres Ziel */
  async rand() {
    let t = await auf({g1: Z('A', 'beruf'), a: E('a', 'g1', {h: 1}), g2: Z('Leer', 'geld')}),
      n = await netz(t.p);
    ok('kein Vorgänger', /Noch hat kein Schritt/.test(n.satz) && n.gr.join() === 'Ziele ohne offene Schritte', n);
    ok('leeres Ziel ist eine Welt', n.welten.length === 2);
    t = await T.auf({
      jetzt: J,
      linse: 'gefuege',
      plan: {items: {g1: Z('A', 'beruf'), a: E('a', 'g1', {h: 1}), b: E('b', 'g1', {h: 1, dp: 'a'})}, x: {'o/fn': {abhaengig: 0}}, cap: 14},
    });
    n = await netz(t.p);
    ok('Funktion aus', /ausgeschaltet/.test(n.satz) && n.kette.length === 0, n.satz);
    t = await T.auf({jetzt: J, plan: 'leer', ui: {start: {weg: 1}}, linse: 'gefuege'});
    ok('leer', /Noch ist nichts da/.test(await t.p.textContent('.lt-satz')));
    await t.p.clock.runFor(300);
  },
  /* 6. Beginn-Datum verschiebt das Ende, ohne freie Stunden gibt es keins */
  async ende() {
    let t = await auf({g1: Z('A', 'beruf'), a: E('a', 'g1', {h: 2}), b: E('b', 'g1', {h: 4, dp: 'a', s: '2027-10-01'})});
    ok('Beginn 1.10. plus 4 h: 2.10.', /2\.10\.2027/.test(await t.p.textContent('.lt-satz')), await t.p.textContent('.lt-satz'));
    t = await T.auf({
      jetzt: J,
      linse: 'gefuege',
      plan: {
        items: {g1: Z('A', 'beruf'), a: E('a', 'g1', {h: 2}), b: E('b', 'g1', {h: 4, dp: 'a'})},
        x: {'o/fn': {abhaengig: 1, kapazitaet: 1}, 'o/std': {w1: 0, w2: 0, w3: 0, w4: 0, w5: 0, w6: 0, w7: 0}},
        cap: 14,
      },
    });
    const s = await t.p.textContent('.lt-satz');
    ok('keine Stunden', /kein Ende absehbar/.test(s) || /frühestens/.test(s), s);
  },
  /* 7. Geometrie: Hopf-Kreise berühren sich nie, Welten überlappen nicht, alle Punkte im Bild, auch nach dem Drehen */
  async lage() {
    for (const [w, h, touch] of [
      [1440, 1000, 0],
      [1024, 768, 0],
      [390, 844, 1],
    ])
      for (const n of w > 1100 ? [5, 60, 260] : [5, 260]) {
        const t = await T.auf({w, h, touch, jetzt: J, mv: false, plan: D.plan({n}), linse: 'gefuege'}),
          p = t.p;
        const pruef = () =>
          p.evaluate(() => {
            const M = Linsen.O.m,
              B = Linsen.O.b,
              W = M.N.welten,
              r = [];
            for (const a of W) for (const b of W) if (a.nr < b.nr && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 1) r.push([a.nr, b.nr]);
            const raus = M.punkte.filter(q => !(q.x >= B.x - 1 && q.x <= B.x + B.w + 1 && q.y >= B.y - 1 && q.y <= B.y + B.h + 1)).length;
            return {deck: r.length, raus, n: M.punkte.length, nan: M.punkte.filter(q => !isFinite(q.x + q.y + q.r)).length};
          });
        const a = await pruef();
        ok(`Lage ${w} ${n}`, !a.deck && !a.raus && !a.nan, a);
        if (!touch) {
          const b = await p.locator('#linse').boundingBox();
          await p.mouse.move(b.x + 200, b.y + 200);
          await p.mouse.down();
          await p.mouse.move(b.x + 390, b.y + 330, {steps: 6});
          await p.mouse.up();
          await p.clock.runFor(300);
          const c = await pruef();
          ok(`gedreht ${w} ${n}`, !c.raus && !c.nan, c);
          ok('Drehen wählt nichts', (await p.evaluate(() => Linsen.O.wahl)) === null);
        }
        ok('kein Überlauf', (await t.ueber()) <= 0);
        await t.c.close();
      }
  },
  /* 8. Bedienung: Treffer liegen auf den Perlen, auch in Bewegung; Pfeiltasten laufen alle Zeilen durch */
  async bedienung() {
    const t = await T.auf({jetzt: J, plan: D.plan({n: 220}), linse: 'gefuege'}),
      p = t.p;
    let tr = 0,
      ges = 0;
    for (let k = 0; k < 6; k++) {
      const z = await p.evaluate(k => {
        const M = Linsen.O.m,
          l = M.p.filter(o => o.s && !o.s.fertig),
          o = l[(k * 37) % l.length],
          r = document.querySelector('#linse').getBoundingClientRect(),
          n = M.p.filter(q => Math.hypot(q.x - o.x, q.y - o.y) < q.r + o.r).map(q => q.id);
        return [r.left + o.x, r.top + o.y, n];
      }, k);
      await p.mouse.move(z[0], z[1]);
      await p.mouse.click(z[0], z[1]);
      ges++;
      const w = await p.evaluate(() => Linsen.O.wahl);
      if (z[2].includes(w)) tr++;
      await p.keyboard.press('Escape');
      await p.clock.runFor(900);
    }
    ok('Klick trifft die Perle', tr === ges, [tr, ges]);
    await p.focus('#linse');
    const f = await p.evaluate(() => [Linsen.O.folge.length, new Set(Linsen.O.folge).size]);
    ok('Zeilen eindeutig', f[0] === f[1], f);
    const ge = new Set();
    for (let k = 0; k < 16; k++) {
      await p.keyboard.press('ArrowRight');
      ge.add(await p.evaluate(() => Linsen.O.wahl));
    }
    ok('Pfeile laufen weiter', ge.size === 16, ge.size);
    await p.keyboard.press('Escape');
    await p.click('#moreZ');
    await p.click('#moreZ');
    await p.click('#moreZ');
    const z0 = await p.evaluate(() => {
      const O = Linsen.O,
        M = O.m,
        B = O.b,
        r = document.querySelector('#linse').getBoundingClientRect();
      for (let y = 80; y < B.h - 60; y += 12)
        for (let x = 80; x < B.w - 80; x += 12) {
          const u = (x - B.cx - O.zx) / O.zz + B.cx,
            v = (y - B.cy - O.zy) / O.zz + B.cy;
          if (M.N.welten.every(w => Math.hypot(w.x - u, w.y - v) > w.r + 9)) return [r.left + x, r.top + y, u, v];
        }
      return null;
    });
    if (z0) {
      await p.mouse.move(z0[0], z0[1]);
      await p.mouse.down();
      await p.mouse.move(z0[0] + 60, z0[1] + 30, {steps: 5});
      const q = await p.evaluate(
        ([x, y]) => {
          const O = Linsen.O,
            B = O.b,
            r = document.querySelector('#linse').getBoundingClientRect();
          return [(x - r.left - B.cx - O.zx) / O.zz + B.cx, (y - r.top - B.cy - O.zy) / O.zz + B.cy];
        },
        [z0[0] + 60, z0[1] + 30],
      );
      await p.mouse.up();
      ok('Vergrößert verschiebt der Griff die Fläche mit dem Zeiger', Math.hypot(q[0] - z0[2], q[1] - z0[3]) < 1.5, [q, z0]);
    } else ok('freie Stelle gefunden', false);
    await p.click('#northZ');
    ok('Mitte setzt zurück', await p.evaluate(() => Linsen.O.zz === 1 && Linsen.O.zx === 0));
    await p.focus('#linse');
    await p.keyboard.press('ArrowRight');
    await p.keyboard.press('Enter');
    await p.clock.runFor(400);
    ok('Eingabe öffnet den Eintrag', (await p.locator('dialog[open]').count()) === 1);
  },
  /* 9. Alle Looks, Zeiträume, Bereiche ohne Fehler, Plan unverändert, Bewegung aus = Standbild */
  async alles() {
    for (const look of ['arkan', 'nacht', 'stadt']) {
      const t = await T.auf({jetzt: J, look, plan: D.plan({n: 120}), linse: 'gefuege'}),
        p = t.p,
        vor = await p.evaluate(() => localStorage.getItem('kairos2-daten'));
      for (const k of await p.locator('[data-span]').all()) {
        await k.click().catch(() => {});
        await p.clock.runFor(200);
      }
      const s = p.locator('.fieldgrid .sector');
      for (let i = 0; i < 6; i++) {
        await s.nth(i).click();
        await p.clock.runFor(250);
        const x = await p.evaluate(() => [Linsen.O.k.reihe, Linsen.O.m.kette.length ? Linsen.O.m.N.S[Linsen.O.m.kette.at(-1)].i : -1]);
        ok('Kette endet im Bereich', x[1] < 0 || x[0] === x[1], x);
      }
      await p.click('#mv');
      await p.clock.runFor(400);
      const a = await p.evaluate(
        () => document.querySelector('#linse').toDataURL().length + document.querySelector('#linse').toDataURL().slice(-400),
      );
      await p.clock.runFor(2000);
      const b = await p.evaluate(
        () => document.querySelector('#linse').toDataURL().length + document.querySelector('#linse').toDataURL().slice(-400),
      );
      ok('steht still', a === b);
      ok('Plan unverändert', vor === (await p.evaluate(() => localStorage.getItem('kairos2-daten'))));
      await t.c.close();
    }
  },
  /* 11. 25 Ziele, 260 Schritte, viele Fäden zwischen den Zielen, Schlagworte, tiefe Etappen */
  async viele() {
    const R = new Function(require('fs').readFileSync(__dirname + '/../js/mathe.js', 'utf8') + ';return Mathe')().rng(5),
      items = {},
      A = ['beruf', 'studium', 'sicht', 'geld', 'projekt', 'leben'],
      alle = [];
    for (let g = 0; g < 25; g++) {
      items['g' + g] = Z('Vorhaben Nummer ' + (g + 1), A[g % 6]);
      for (let e = 0; e < 1 + (g % 4); e++) {
        items[`g${g}e${e}`] = E('Teil ' + (e + 1), 'g' + g, {ord: e, tg: R() < 0.3 ? 'draussen' : ''});
        if (g === 3) items[`g${g}e${e}u`] = E('Unterteil', 'g3e' + e);
      }
    }
    for (let k = 0; k < 260; k++) {
      const g = Math.floor(R() * R() * 25),
        e = Math.floor(R() * (1 + (g % 4))),
        id = 's' + k;
      items[id] = E('Arbeit ' + k, g === 3 ? `g3e${e}u` : R() < 0.8 ? `g${g}e${e}` : 'g' + g, {
        h: Math.round(R() * 20) / 2,
        e: D.add(H, Math.floor(R() * 700) - 30),
        dp: R() < 0.5 && alle.length ? alle[Math.floor(R() * alle.length)] : '',
        tg: R() < 0.1 ? 'telefon' : '',
        st: R() < 0.15 ? 'fertig' : 'offen',
      });
      alle.push(id);
    }
    for (const [w, h, touch] of [
      [1440, 1000, 0],
      [390, 844, 1],
    ]) {
      const t = await auf(items, {w, h, touch}),
        p = t.p,
        n = await netz(p);
      ok('viele: Kette', n.kette.length > 4, n.kette.length);
      const a = await p.evaluate(() => {
        const M = Linsen.O.m,
          B = Linsen.O.b,
          W = M.N.welten;
        let d = 0;
        for (const a of W) for (const b of W) if (a.nr < b.nr && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r - 1) d++;
        return [W.length, d, M.punkte.filter(q => !(q.x >= 0 && q.x <= B.w && q.y >= 0 && q.y <= B.h)).length, Math.min(...W.map(q => q.r))];
      });
      ok('25 Welten, keine Überlappung, alles im Bild', a[0] === 25 && !a[1] && !a[2], a);
      await p.evaluate(() => document.querySelectorAll('[data-act="linse.knopf"]').forEach((_, i) => document.querySelectorAll('[data-act="linse.knopf"]')[i].click()));
      await p.clock.runFor(400);
    }
  },
  /* 10. Zeiten in echter Bewegung */
  async tempo() {
    for (const [w, h, dsf, touch] of [
      [1440, 1000, 1, 0],
      [1440, 1000, 2, 0],
      [390, 844, 2, 1],
    ]) {
      const t = await T.auf({w, h, dsf, touch, plan: D.plan({n: 300, heute: new Date().toISOString().slice(0, 10)}), linse: 'gefuege', warte: 900}),
        p = t.p;
      await p.waitForTimeout(1200);
      const r = await p.evaluate(async () => {
        const O = Linsen.O,
          l = O.offen,
          d = [];
        for (let i = 0; i < 30; i++) {
          await new Promise(r => requestAnimationFrame(r));
          d.push(O.dauer);
        }
        const P_ = P.memo;
        let a = performance.now();
        P.index();
        const K = Linsen.kontext();
        K.schritte;
        const a1 = performance.now();
        const M = l.rechne(K),
          a2 = performance.now();
        l.baue(M, O.b, K);
        const a3 = performance.now();
        return {male: d.sort((x, y) => x - y)[24], rechne: a2 - a1, baue: a3 - a2};
      });
      console.log(w, '×', dsf, JSON.stringify(r));
      ok('male unter 14 ms', r.male < 14, r);
      ok('rechnen und bauen unter 250 ms', r.rechne + r.baue < 250, r);
      await t.c.close();
    }
  },
});
