/* Prüft die Linse Chronik: Einordnung, Anteile, Häufungen, Vergleiche, Beispiel, Bedienung, Größen, Looks */
const T = require('./lib'),
  {ok, D} = T,
  H = D.HEUTE,
  A = n => D.add(H, n);
const BER = ['beruf', 'studium', 'sicht', 'geld', 'projekt', 'leben'];
const bau = l => {
  const items = {},
    x = {};
  BER.forEach((b, i) => (items['g' + i] = {t: 'Ziel ' + (i + 1), b, st: 'offen', ord: i}));
  l.forEach(
    (s, k) =>
      (items[s.id || 's' + k] = {
        t: s.t || 'Schritt ' + k,
        p: s.p || 'g' + (s.i || 0),
        st: s.st || 'offen',
        ord: 10 + k,
        e: s.e == null ? '' : A(s.e),
        d: s.d == null ? '' : A(s.d),
        h: s.h || 0,
        vs: s.vs || 0,
        dp: s.dp || '',
        ...(s.e0 != null ? {e0: A(s.e0)} : {}),
      }),
  );
  return {items, x};
};
const gut = (i, tag, h = 2) => ({i, st: 'fertig', e: tag, d: tag, h}),
  spaet = (i, tag, um, h = 2) => ({i, st: 'fertig', e: tag - um, d: tag, h}),
  offen = (i, tag, h = 2) => ({i, e: tag, h});
const wil = (k, n, z = 1.64) => {
  const p = k / n,
    a = p + (z * z) / (2 * n),
    b = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n)),
    c = 1 + (z * z) / n;
  return [(a - b) / c, (a + b) / c];
};
const fak = n => (n < 2 ? 1 : n * fak(n - 1)),
  bin = (k, n, p) => {
    let s = 0;
    for (let j = k; j <= n; j++) s += (fak(n) / fak(j) / fak(n - j)) * p ** j * (1 - p) ** (n - j);
    return s;
  };
const nah = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const lies = p =>
  p.evaluate(() => {
    const m = Linsen.O.m;
    return {
      n: m.n,
      gut: m.gut,
      spaet: m.spaet,
      offen: m.offen,
      schub: m.schub,
      park: m.park,
      ohneTag: m.ohneTag,
      draussen: m.draussen,
      ohneFrist: m.ohneFrist,
      ext: m.ext,
      w: m.w,
      beispiel: m.beispiel,
      arten: Object.fromEntries(m.punkte.map(q => [q.id, [q.e.art, q.e.d]])),
      H: m.H.map(g => ({art: g.art, ids: g.l.map(e => e.id).sort(), k: g.k, n: g.n, p: g.p, auf: !!g.auf, name: g.name, probe: g.probe})),
      V: m.V.map(v => ({id: v.id, erst: v.erst && [v.erst.name, v.erst.k, v.erst.n], s: v.s.map(c => [c.name, c.k, c.n])})),
      satz: document.querySelector('.lt-satz')?.textContent,
    };
  });
T.teile({
  daten: async () => {
    /* ---- Einordnung ---- */
    const plan = bau([
      {id: 'puenkt', i: 0, st: 'fertig', e: -5, d: -5, h: 1},
      {id: 'spaet1', i: 0, st: 'fertig', e: -5, d: -4, h: 5},
      {id: 'ohnefrist', i: 1, st: 'fertig', d: -9},
      {id: 'ueber', i: 2, e: -3, vs: 4},
      {id: 'schub', i: 3, e: 30, vs: 2},
      {id: 'schub1', i: 3, e: 30, vs: 1},
      {id: 'park', i: 4, e: -20, st: 'geparkt'},
      {id: 'normal', i: 5, e: 10},
      {id: 'ohnetag', i: 5, st: 'fertig', e: -2},
      {id: 'ohnetag2', i: 5, st: 'fertig'},
      {id: 'verlegt', i: 5, st: 'fertig', e: -2, e0: -30, d: -2},
      {id: 'alt', i: 0, st: 'fertig', e: -500, d: -500},
      {id: 'boese', t: '<img src=x onerror=window.x9=1>', i: 0, st: 'fertig', e: -1, d: -1},
    ]);
    const t = await T.auf({plan, jetzt: H + 'T10:00:00', linse: 'chronik', mv: false}),
      p = t.p,
      m = await lies(p);
    ok(
      'Einordnung',
      JSON.stringify(m.arten) ===
        JSON.stringify({
          puenkt: ['gut', 0],
          spaet1: ['spaet', 1],
          ohnefrist: ['gut', 0],
          ueber: ['offen', 3],
          verlegt: ['gut', 0],
          boese: ['gut', 0],
          schub: ['schub', 0],
          park: ['park', 0],
        }) ||
        (Object.keys(m.arten).length === 8 &&
          m.arten.spaet1[1] === 1 &&
          m.arten.ueber[0] === 'offen' &&
          m.arten.ueber[1] === 3 &&
          m.arten.park[0] === 'park' &&
          m.arten.schub[0] === 'schub'),
      m.arten,
    );
    ok('Zahlen', m.gut === 4 && m.spaet === 1 && m.offen === 1 && m.schub === 1 && m.park === 1 && m.n === 6 && m.ohneFrist === 1, m);
    ok('ohne Tag genannt', m.ohneTag === 2 && (await p.textContent('.ch-z')).includes('2 fertige Schritte ohne Tag'));
    ok('außerhalb gezählt', m.draussen === 1 && (await p.textContent('.ch-z')).includes('1 Schritt mit Ergebnis liegt außerhalb'));
    const w = wil(4, 6);
    ok('Wilson-Spanne', nah(m.w.u, w[0]) && nah(m.w.o, w[1]), [m.w, w]);
    ok('Anteil steht da', (await p.textContent('.lt-werte')).includes('67'));
    ok('Titel bleibt Text', await p.evaluate(() => !window.x9 && !document.querySelector('#linsenTafel img')));
    await p.click('.lt-w[data-w="spaet1"]');
    ok('Eintrag öffnen da', (await p.locator('.lt-z.an [data-ed="spaet1"]').count()) === 1);
    ok('info', (await p.textContent('.lt-z.an')).includes('1 Tag nach der Frist'));
    await p.click('[data-days="7"]');
    await p.clock.runFor(300);
    const s = await lies(p);
    ok('7 Tage: nur was drin liegt', s.n === 5 && !s.arten.ohnefrist && s.draussen === 2, s);
    await p.click('[data-days="1820"]');
    await p.clock.runFor(300);
    const j = await lies(p);
    ok(
      '5 Jahre: auch das Alte',
      j.n === 8 && j.gut === 6 && j.draussen === 0 && j.ext > 500 && j.ohneTag === 1 && j.arten.ohnetag2?.[0] === 'gut' && !j.arten.ohnetag,
      j,
    );
    ok(
      'Kurzwert der Karte',
      (await p.evaluate(() => {
        return document.querySelector('.mal[data-linse="chronik"]').lastElementChild.textContent;
      })) === '6/8',
    );
  },
  tag1: async () => {
    /* ---- Erster Tag: 3 fertige ohne Tag und Frist, 1 überfällig, 20 zurückgestellte ---- */
    const l = [
      {id: 'u1', i: 2, st: 'fertig'},
      {id: 'u2', i: 4, st: 'fertig'},
      {id: 'u3', i: 4, st: 'fertig'},
      {id: 'ue', i: 1, e: -1},
    ];
    for (let k = 0; k < 20; k++) l.push({i: k % 3, st: 'geparkt'});
    for (const w of [1440, 390]) {
      const t = await T.auf({w, h: w > 400 ? 1000 : 844, touch: w < 400, plan: bau(l), jetzt: H + 'T10:00:00', linse: 'chronik', mv: false}),
        m = await lies(t.p);
      ok('3 von 4', m.gut === 3 && m.n === 4 && m.park === 20 && m.satz.startsWith('3 von 4') && m.satz.includes('zu wenige'), m);
      ok('nichts ist auffällig', !m.H.length);
      ok('Tag unbekannt genannt', (await t.p.textContent('.ch-z')).includes('Bei 3 fertigen Schritten ist der Tag unbekannt'));
      ok('Spirale beginnt nah', m.ext === 7);
      ok('Beispiel angeboten', (await t.p.locator('#linsenTafel >> text=Beispiel ansehen').count()) === 1);
      ok(
        'vier Schilder ohne Überdeckung',
        await t.p.evaluate(() => {
          const S = Linsen.O.m.schilder.map(q => q.b);
          return S.length >= 3 && S.every((a, i) => S.every((b, j) => i === j || a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1]));
        }),
      );
      await t.c.close();
    }
  },
  haeufung: async () => {
    /* ---- Bekannte Häufung: 6 Verfehlte in Geld binnen 12 Tagen, 2 verstreut, 26 gute gleichmäßig ---- */
    const l = [];
    for (let k = 0; k < 26; k++) l.push(gut(k % 6 === 3 ? 0 : k % 6, -6 - k * 12));
    const f = [-104, -101, -99, -97, -94, -92].map((d, j) => ({id: 'f' + j, ...(j % 2 ? offen(3, d) : spaet(3, d, 4))}));
    l.push(...f, offen(0, -20), spaet(5, -250, 6));
    let t = await T.auf({plan: bau(l), jetzt: H + 'T10:00:00', linse: 'chronik', mv: false}),
      p = t.p,
      m = await lies(p);
    const g = m.H.filter(q => q.art === 'fehl');
    ok('genau eine Häufung von Verfehltem', g.length === 1 && g[0].ids.join() === 'f0,f1,f2,f3,f4,f5', g);
    ok('Anteil im Feld', g[0]?.k === 6 && g[0]?.n === 6);
    ok('Binomialwert', nah(g[0].p, bin(6, 6, 8 / 34), 1e-9), [g[0].p, bin(6, 6, 8 / 34)]);
    ok('auffällig', g[0].auf && m.satz.includes('Auffällig') && m.satz.includes('6 von 6'), m.satz);
    const sch = await p.evaluate(() => {
      const q = Linsen.O.m.schilder[0];
      return q && Linsen.offen.treffer(Linsen.O.m, (q.b[0] + q.b[2]) / 2, (q.b[1] + q.b[3]) / 2)?.id;
    });
    ok('Schild führt zur Häufung', (sch || '').startsWith('hauf:fehl'), sch);
    ok('Name mit Bereich', g[0].name.startsWith('Geld, '), g[0].name);
    const be = m.V.find(v => v.id === 'wo:bereich');
    ok('Vergleich nennt Geld', be?.erst?.join() === 'Geld,0,6', be);
    /* Klick auf den Saum der Häufung wählt sie */
    const pt = await p.evaluate(() => {
      const O = Linsen.O,
        q = O.m.H.find(g => g.art === 'fehl'),
        L = O.m.sp,
        l = q.l.map(e => O.m.karte.get(e.id)),
        r = document.getElementById('linse').getBoundingClientRect();
      for (let k = 1; k < l.length; k++) {
        const w = (q.l[k].w + q.l[k - 1].w) / 2,
          rr = L.R * Math.exp(-(0.476 / 6.28319) * w - 0.476 * q.l[k].v - O.m.sig * 1.35),
          x = L.x - rr * Math.sin(w),
          y = L.y - rr * Math.cos(w);
        const z = Linsen.offen.treffer(O.m, x, y, false);
        if (z && z.id === q.id) return [x + r.left, y + r.top];
      }
      return null;
    });
    ok('Saum ist treffbar', !!pt);
    if (pt) {
      await p.mouse.move(...pt);
      await p.clock.runFor(100);
      ok('Tipp an der Häufung', (await p.textContent('#linsenTip')).includes('6 von 6 nicht nach Plan'));
      await p.mouse.click(...pt);
      await p.clock.runFor(200);
      ok('Häufung gewählt', (await p.evaluate(() => Linsen.O.wahl)).startsWith('hauf:fehl'));
      ok('Mitglieder gelistet', (await p.locator('.lt-z.an .ch-l button').count()) === 6);
      await p.click('.lt-z.an .ch-l button >> nth=0');
      ok('Mitglied wählbar', (await p.evaluate(() => Linsen.O.wahl)) === 'f5');
    }
    /* Volle Zeit ist keine schlechte Zeit: gleicher Anteil, nur dichter */
    const v = [];
    for (let k = 0; k < 24; k++) v.push(k % 4 === 3 ? spaet(k % 6, -20 - k * 11, 3) : gut(k % 6, -20 - k * 11));
    for (let k = 0; k < 20; k++) v.push(k % 4 === 1 ? spaet(1, -140 - Math.floor(k * 0.7), 3) : gut(1, -140 - Math.floor(k * 0.7)));
    t = await T.auf({plan: bau(v), jetzt: H + 'T10:00:00', linse: 'chronik', mv: false});
    m = await lies(t.p);
    ok(
      'volle Wochen sind nicht auffällig',
      m.H.some(q => q.n >= 8) && !m.H.some(q => q.auf),
      m.H.map(q => [q.art, q.k, q.n, q.probe]),
    );
    ok('Satz sagt es', !m.satz.includes('Auffällig'), m.satz);
    /* Zufällige Pläne: falscher Alarm bleibt selten (Soll: höchstens etwa 5 von 100 je Richtung) */
    const fa = await t.p.evaluate(() => {
      const l = Linsen.offen,
        K = Linsen.O.k;
      let a = 0,
        n = 0;
      for (let s = 1; s <= 60; s++) {
        const r = Mathe.rng(s * 977),
          S = Array.from({length: 70}, (_, j) => {
            const d = P.addD(K.heute, -1 - Math.floor(r() * 350)),
              sp = r() < 0.3;
            return {
              id: 'z' + j,
              x: null,
              i: Math.floor(r() * 6),
              titel: 'z',
              h: 2,
              frist: d,
              fertig: true,
              erledigt: sp ? P.addD(d, 1) : d,
              geparkt: false,
              verschoben: 0,
              ueber: false,
              vor: [],
            };
          });
        const m = l.rechne({...K, alle: S, reihe: -1});
        n++;
        if (m.H.some(q => q.auf && q.art === 'fehl')) a++;
      }
      return [a, n];
    });
    ok('Fehlalarm höchstens 7 von 60', fa[0] <= 7, fa);
    /* Wochentag: Freitagsfristen gehen schief */
    const wt = [];
    for (let k = 1; k <= 100; k += 2) {
      const d = new Date(A(-k) + 'T12:00:00Z').getUTCDay();
      wt.push(d === 5 ? spaet(k % 6, -k + 2, 2) : gut(k % 6, -k));
    }
    t = await T.auf({plan: bau(wt), jetzt: H + 'T10:00:00', linse: 'chronik', mv: false});
    m = await lies(t.p);
    const w = m.V.find(q => q.id === 'wo:wochentag');
    ok('Freitag ist deutlich', w?.erst?.[0] === 'Freitag' && w.erst[1] === 0, w);
    await t.p.click('.lt-w[data-w="wo:wochentag"]');
    await t.p.clock.runFor(200);
    ok('Tabelle mit Spannen', (await t.p.locator('.lt-z.an .ch-t tr').count()) >= 6);
    await t.c.close();
  },
  beispiel: async () => {
    /* ---- Beispiel: nur im Speicher ---- */
    const t = await T.auf({plan: 'leer', ui: {start: {weg: 1}}, jetzt: H + 'T10:00:00', linse: 'chronik'}),
      p = t.p;
    await p.keyboard.press('Escape');
    await p.clock.runFor(300);
    if (!(await p.evaluate(() => Linsen.offen?.id))) await p.evaluate(() => Linsen.auf('chronik'));
    await p.clock.runFor(1500);
    let m = await lies(p);
    ok('leer: ehrlich', m.n === 0 && m.satz.includes('nichts fertig') && m.H.length === 0, m.satz);
    ok('leer: Kurzwert leer', (await p.evaluate(() => document.querySelector('.mal[data-linse="chronik"]').lastElementChild.textContent)) === '');
    const vor = await p.evaluate(() => JSON.stringify({...localStorage}) + P.rev);
    await p.click('#linsenTafel >> text=Beispiel ansehen');
    await p.clock.runFor(1500);
    m = await lies(p);
    ok(
      'Beispiel voll',
      m.beispiel && m.n > 90 && m.H.some(q => q.auf && q.art === 'fehl'),
      m.H.map(q => [q.art, q.k, q.n, q.probe]),
    );
    ok('Tafel sagt Beispiel', (await p.textContent('.ch-bsp')).startsWith('Beispiel, nicht dein Plan'));
    ok(
      'jeder Titel trägt Beispiel',
      await p.evaluate(() => Linsen.O.m.punkte.every(q => q.titel.startsWith('Beispiel ') && q.id.startsWith('beispiel-'))),
    );
    ok('nichts gespeichert', (await p.evaluate(() => JSON.stringify({...localStorage}) + P.rev)) === vor);
    ok('Kurzwert bleibt leer', (await p.evaluate(() => document.querySelector('.mal[data-linse="chronik"]').lastElementChild.textContent)) === '');
    ok(
      'kein Eintrag zu öffnen',
      await p.evaluate(() => {
        const q = document.querySelector('.lt-w[data-w^="beispiel-"]');
        q.click();
        return !document.querySelector('#linsenTafel [data-ed]');
      }),
    );
    /* Der Schriftzug steht bei jeder Reise und Wahl im Bild: Pixel im Kasten oben links */
    const helles = () =>
      p.evaluate(() => {
        const c = document.getElementById('linse'),
          D = Linsen.O.b.D,
          k = document.createElement('canvas');
        k.width = 150 * D;
        k.height = 20 * D;
        const q = k.getContext('2d', {willReadFrequently: true});
        q.drawImage(c, -12 * D, -12 * D);
        const d = q.getImageData(0, 0, k.width, k.height).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 200 && d[i - 3] > 150) n++;
        return n;
      });
    ok('Schriftzug im Bild', (await helles()) > 60, await helles());
    await p.click('#moreZ');
    await p.click('#moreZ');
    await p.clock.runFor(1500);
    ok('Schriftzug auch unterwegs', (await helles()) > 60);
    await p.click('#linsenTafel >> text=Beispiel beenden');
    await p.clock.runFor(300);
    m = await lies(p);
    ok('beendet', !m.beispiel && m.n === 0);
    await p.click('#linsenTafel >> text=Beispiel ansehen');
    await p.click('[data-act="linse.zu"]');
    await p.clock.runFor(200);
    await p.evaluate(() => Linsen.auf('chronik'));
    await p.clock.runFor(1500);
    ok('Schließen beendet das Beispiel', !(await lies(p)).beispiel);
    await t.c.close();
  },
  bedienung: async () => {
    /* ---- Reise, Ziehen, Filter, Tasten, Ruhe ---- */
    const t = await T.auf({plan: D.plan({n: 220}), jetzt: H + 'T10:00:00', linse: 'chronik'}),
      p = t.p;
    const v = () => p.evaluate(() => Linsen.O.m.sp.v);
    await p.click('#moreZ');
    await p.clock.runFor(1500);
    const a = await v();
    ok('Plus reist zurück', a > 1, a);
    await p.click('#lessZ');
    await p.clock.runFor(2500);
    ok('Minus reist vor', (await v()) < 0.01, await v());
    const o = await p.evaluate(() => {
      const r = document.getElementById('linse').getBoundingClientRect(),
        L = Linsen.O.m.sp;
      return [r.left + L.x, r.top + L.y, L.R];
    });
    await p.mouse.move(o[0] - o[2] * 0.5, o[1]);
    await p.mouse.down();
    for (let k = 1; k <= 8; k++) await p.mouse.move(o[0] - o[2] * 0.5 * Math.cos(k * 0.12), o[1] - o[2] * 0.5 * Math.sin(k * 0.12));
    await p.mouse.up();
    await p.clock.runFor(1500);
    ok('Ziehen im Uhrzeigersinn dreht zurück in die Zeit', Math.abs((await v()) - 0.96) < 0.25, await v());
    await p.click('#northZ');
    await p.clock.runFor(1500);
    ok('Mitte stellt zurück', (await v()) < 0.01);
    const q = await p.evaluate(() => {
      const r = document.getElementById('linse').getBoundingClientRect(),
        z = Linsen.O.m.punkte.find(q => q.e.art === 'spaet' && q.s > 8);
      return [z.id, z.x + r.left, z.y + r.top];
    });
    await p.mouse.click(q[1], q[2]);
    await p.clock.runFor(200);
    ok('Klick wählt den Schritt', (await p.evaluate(() => Linsen.O.wahl)) === q[0]);
    ok('Zeile sichtbar', await p.locator('.lt-z.an').isVisible());
    await p.keyboard.press('Escape');
    await p.keyboard.press('ArrowDown');
    ok('Pfeil wählt', !!(await p.evaluate(() => Linsen.O.wahl)));
    await p.keyboard.press('Escape');
    await p.click('.sector >> nth=2');
    await p.clock.runFor(400);
    let m = await p.evaluate(() => ({
      n: Linsen.O.m.L.every(e => e.i === 2),
      zeilen: [...document.querySelectorAll('.lt-w')]
        .map(b => b.dataset.w)
        .filter(id => P.it(id))
        .every(id => P.area(P.it(id)) === 'sicht'),
      stumm: Linsen.O.m.punkte.filter(q => q.i !== 2).every(q => q.stumm),
      satz: document.querySelector('.lt-satz').textContent,
    }));
    ok('Bereichsfilter', m.n && m.zeilen && m.stumm && m.satz.startsWith('Sichtbarkeit: '), m);
    await t.c.close();
    const r = await T.auf({plan: D.plan({n: 120}), jetzt: H + 'T10:00:00', linse: 'chronik', mv: false}),
      b = () =>
        r.p.evaluate(() => {
          const c = document.getElementById('linse');
          return Mathe.hash(c.toDataURL());
        });
    const x = await b();
    await r.p.clock.runFor(3000);
    ok('ohne Bewegung steht das Bild', x === (await b()));
    await r.p.click('#moreZ');
    await r.p.clock.runFor(200);
    ok('ohne Bewegung springt die Reise', await r.p.evaluate(() => Linsen.O.m.sp.v > 1));
    await r.c.close();
  },
  groessen: async () => {
    /* ---- Größen, Looks, Zeiträume, Planumfang ---- */
    for (const [w, h, look, n] of [
      [1440, 1000, 'arkan', 300],
      [1024, 768, 'nacht', 220],
      [390, 844, 'arkan', 300],
      [390, 844, 'stadt', 5],
    ]) {
      const t = await T.auf({w, h, look, touch: w < 760, plan: D.plan({n}), jetzt: H + 'T10:00:00', linse: 'chronik', mv: false}),
        p = t.p;
      for (const d of [7, 28, 84, 364, 1820]) {
        await p.evaluate(d => document.querySelector(`[data-days="${d}"]`).click(), d);
        await p.clock.runFor(200);
        const m = await p.evaluate(() => {
          const O = Linsen.O,
            B = O.b;
          return {
            raus: O.m.punkte.filter(q => q.x - q.s < B.x || q.y - q.s < B.y || q.x + q.s > B.x + B.w || q.y + q.s > B.y + B.h).map(q => q.id),
            nan: O.m.punkte.filter(q => !isFinite(q.x + q.y + q.s)).length,
            ueber: document.documentElement.scrollWidth - innerWidth,
            fehler: !!O.m.fehler || !O.m.sp,
            namen: O.m.zNamen,
          };
        });
        ok(w + ' ' + look + ' ' + d + ' Tage: alles im Feld', !m.raus.length && !m.nan && !m.fehler && m.ueber <= 0, m);
      }
      await t.c.close();
    }
  },
  /* Mit echter Uhr und Bewegung */
  tempo: async () => {
    for (const [w, h, dsf] of [
      [1440, 1000, 1],
      [390, 844, 2],
    ]) {
      const t = await T.auf({
          w,
          h,
          touch: w < 760,
          dsf,
          plan: D.plan({n: 300, heute: new Date().toISOString().slice(0, 10)}),
          linse: 'chronik',
          warte: 900,
        }),
        p = t.p;
      await p.waitForTimeout(2000);
      const r = await p.evaluate(async () => {
        const l = Linsen.offen,
          O = Linsen.O,
          mitte = (f, n) => {
            const L = [];
            for (let i = 0; i < n; i++) {
              const a = performance.now();
              f();
              L.push(performance.now() - a);
            }
            return L.sort((a, b) => a - b)[n >> 1];
          },
          M = l.rechne(O.k),
          rechne = mitte(() => l.rechne(O.k), 5),
          baue = mitte(() => l.baue(M, O.b, O.k), 5),
          bild = [];
        for (let i = 0; i < 20; i++) {
          await new Promise(r => setTimeout(r, 110));
          bild.push(O.dauer);
        }
        return {rechne, baue, bild: bild.sort((a, b) => a - b)[10]};
      });
      ok(w + ': rechnen und bauen unter 250 ms', r.rechne + r.baue < 250, r);
      ok(w + ': ein Bild unter 14 ms', r.bild < 14, r);
      await t.c.close();
    }
  },
});
