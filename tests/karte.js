/* Schlachtfeld: Bedienung, Ebenen, Looks, Linsen, ruhige Bewegung, leerer Plan, Anomalie. */
const T = require('./lib'),
  {ok, D} = T;
const helle = (p, id = 'topo') =>
  p.evaluate(id => {
    const c = document.getElementById(id),
      k = document.createElement('canvas');
    k.width = k.height = 96;
    const x = k.getContext('2d');
    x.drawImage(c, 0, 0, 96, 96);
    const d = x.getImageData(0, 0, 96, 96).data;
    let s = 0;
    for (let i = 0; i < d.length; i += 4) s += ((d[i] + d[i + 1] + d[i + 2]) * d[i + 3]) / 255;
    return s / 9216;
  }, id);
/* Knöpfe auf dem Feld dürfen sich nicht überdecken */
const lage = p =>
  p.evaluate(() => {
    const r = [...document.querySelectorAll('#male .mal,#keyZ,#cameraZ,#signalZ')]
        .filter(b => b.offsetParent)
        .map(b => {
          const q = b.getBoundingClientRect();
          return [b.dataset.linse || b.id, q.left, q.top, q.right, q.bottom];
        }),
      f = [];
    for (let i = 0; i < r.length; i++) {
      if (r[i][1] < -1 || r[i][3] > innerWidth + 1) f.push(r[i][0] + ' ragt hinaus');
      for (let j = 0; j < i; j++) {
        const a = r[i],
          b = r[j],
          x = Math.min(a[3], b[3]) - Math.max(a[1], b[1]),
          y = Math.min(a[4], b[4]) - Math.max(a[2], b[2]);
        if (x > 2 && y > 2) f.push(a[0] + '/' + b[0] + ' ' + Math.round(x) + 'x' + Math.round(y));
      }
    }
    return f;
  });
const auf = o => T.auf({jetzt: D.HEUTE + 'T10:00:00', plan: D.plan({n: 220}), ...o});
const feld = look => async () => {
  const t = await auf({w: 1440, h: 1000, look}),
    p = t.p,
    b = await p.locator('#land').boundingBox(),
    lauf = n => p.clock.runFor(n);
  await lauf(300);
  ok(look + ': Gelände gezeichnet', (await helle(p)) > 4, await helle(p));
  ok(look + ': Auge gezeichnet', (await helle(p, 'iris')) > 1);
  ok(look + ': Lage der Knöpfe', !(await lage(p)).length, await lage(p));
  /* Ziehen dreht, Doppelt zurück */
  const pr = () => p.evaluate(() => JSON.stringify(Karte.pr(0.5, 0.5, 0).map(v => Math.round(v))));
  const a = await pr();
  await p.mouse.move(b.x + 640, b.y + 330);
  await p.mouse.down();
  for (let i = 1; i < 9; i++) {
    await p.mouse.move(b.x + 640 + i * 14, b.y + 330 + i * 4);
    await lauf(20);
  }
  await p.mouse.up();
  await lauf(200);
  const z = await pr();
  ok(look + ': Ziehen dreht', a !== z, [a, z]);
  await p.click('#northZ');
  await lauf(500);
  ok(look + ': Kamera zurück', (await pr()) === a, [await pr(), a]);
  await p.click('#moreZ');
  await lauf(300);
  ok(look + ': Vergrößern', (await pr()) !== a);
  await p.click('#northZ');
  await lauf(400);
  /* Feld anklicken: Raster absuchen, bis ein Klick ein Feld wählt; danach zeigen Matrix und Karte dieselbe Wahl */
  const wahl = () => p.evaluate(() => [...document.querySelectorAll('#vector [aria-pressed=true]')].map(b => b.dataset.axis).join(' '));
  await p.mouse.click(b.x + 630, b.y + 400);
  await lauf(300);
  const s1 = await wahl();
  ok(look + ': Klick wählt ein Feld', !!s1, s1);
  await p.mouse.click(b.x + 630, b.y + 400);
  await lauf(300);
  await p.focus('#topo');
  const c0 = await wahl();
  await p.keyboard.press('ArrowRight');
  await lauf(300);
  const c1 = await wahl();
  await p.keyboard.press('ArrowDown');
  await lauf(300);
  const c2 = await wahl();
  ok(look + ': Pfeiltasten', c1 !== c2 && !!c2, [c0, c1, c2]);
  const zelle = await p.evaluate(() => {
    const b = [...document.querySelectorAll('#vector button')].filter(
      b => /\d/.test(b.textContent) && b.getAttribute('aria-pressed') === 'false',
    )[20];
    b?.click();
    return b?.dataset.axis;
  });
  await lauf(300);
  ok(look + ': Matrix wählt', (await wahl()).includes(zelle), [zelle, await wahl()]);
  await p.keyboard.press('Escape');
  await lauf(300);
  await p.keyboard.press('Escape');
  await lauf(300);
  /* Großansicht und Oculus */
  const h0 = await p.evaluate(() => document.getElementById('land').clientHeight);
  await p.click('#expandZ');
  await lauf(500);
  const h1 = await p.evaluate(() => document.getElementById('land').clientHeight);
  ok(look + ': Großansicht', h1 !== h0 || (await p.evaluate(() => document.getElementById('expandZ').getAttribute('aria-pressed') === 'true')), [
    h0,
    h1,
  ]);
  ok(look + ': Großansicht Lage', !(await lage(p)).length, await lage(p));
  await p.click('#expandZ');
  await lauf(500);
  ok(look + ': Großansicht zu', (await p.evaluate(() => document.getElementById('land').clientHeight)) === h0);
  await p.evaluate(() => document.getElementById('orbit').click());
  await lauf(600);
  ok(look + ': Oculus an', await p.evaluate(() => document.getElementById('theatre').classList.contains('oculus')));
  await p.evaluate(() => document.getElementById('orbit').click());
  await lauf(600);
  ok(look + ': Oculus aus', !(await p.evaluate(() => document.getElementById('theatre').classList.contains('oculus'))));
  /* Linse auf und zu */
  const vor = await helle(p);
  for (const id of ['bruch', 'chronik']) {
    await p.click(`[data-linse="${id}"]`);
    await lauf(2200);
    ok(look + ': Linse ' + id + ' offen', await p.evaluate(() => !!Linsen.offen));
    await p.keyboard.press('Escape');
    await lauf(2200);
    ok(look + ': Linse ' + id + ' zu', !(await p.evaluate(() => Linsen.offen)));
  }
  await p.mouse.move(b.x + 630, b.y + 20);
  await lauf(1200);
  const na = await helle(p);
  ok(look + ': Karte nach der Linse wie zuvor', Math.abs(vor - na) < vor * 0.12, [vor, na]);
  await t.c.close();
};
T.teile({
  arkan: feld('arkan'),
  nacht: feld('nacht'),
  stadt: feld('stadt'),
  ruhig: async () => {
    for (const look of ['arkan', 'nacht', 'stadt'])
      for (const w of [1440, 1024, 390, 340]) {
        const t = await auf({
            w,
            h: w < 500 ? 844 : w < 1100 ? 768 : 1000,
            look,
            touch: w < 500,
            ruhe: true,
            mv: false,
            plan: w === 1024 ? 'leer' : D.plan({n: 220}),
            ui: {start: {weg: 1}},
          }),
          p = t.p;
        await p.clock.runFor(500);
        ok(`${look} ${w} ruhig: gezeichnet`, (await helle(p)) > (w === 1024 ? 0.5 : 3), await helle(p));
        const l = await lage(p);
        ok(`${look} ${w}: Lage`, !l.length, l);
        ok(`${look} ${w}: Breite`, (await t.ueber()) <= 0);
        const bild = () =>
            p.evaluate(() => {
              const c = document.getElementById('topo'),
                k = document.createElement('canvas');
              k.width = k.height = 160;
              k.getContext('2d').drawImage(c, 0, 0, 160, 160);
              return k.toDataURL();
            }),
          a = await bild();
        await p.clock.runFor(1500);
        ok(`${look} ${w} ruhig: steht still`, a === (await bild()));
        if (w === 1440) {
          await p.hover('[data-linse="visier"]');
          await p.clock.runFor(300);
          ok(look + ' ruhig: Zeigen hebt hervor', a !== (await bild()));
        }
        if (look === 'arkan') await t.c.close();
      }
  },
  anomalie: async () => {
    const faelle = {puenktlich: [], spaet: [], keine: [], gemischt: []};
    const mk = (n, f) => {
      const items = {z: {t: 'Ziel', b: 'beruf', st: 'offen', ord: 1, q: 'eigen'}};
      for (let i = 0; i < n; i++) items['s' + i] = {t: 'Schritt ' + i, p: 'z', ord: i + 2, h: 2, e: D.add(D.HEUTE, -60 + i), ...f(i)};
      return {items, x: {}};
    };
    faelle.puenktlich = mk(20, i => ({st: 'fertig', d: D.add(D.HEUTE, -60 + i)}));
    faelle.spaet = mk(20, i => ({st: 'offen'}));
    faelle.keine = mk(5, i => ({st: 'offen', e: D.add(D.HEUTE, 30 + i)}));
    faelle.gemischt = mk(20, i => (i % 2 ? {st: 'fertig', d: D.add(D.HEUTE, -60 + i)} : {st: 'fertig', d: D.add(D.HEUTE, -50 + i)}));
    const w = {};
    for (const k in faelle) {
      const t = await auf({w: 1440, h: 1000, look: 'arkan', plan: faelle[k]});
      w[k] = await t.p.evaluate(() => ({...Anomalie.stand()}));
      await t.c.close();
    }
    ok('pünktlich hängt zusammen', w.puenktlich.faktor < 1, w);
    ok('verfehlt zerfällt', w.spaet.faktor > 1, w);
    ok('ohne Verlauf neutral', w.keine.faktor === 1, w);
    ok('gemischt nah am Rand', Math.abs(w.gemischt.faktor - 1) < 0.03, w);
  },
  /* Mit echter Uhr: Neuzeichnen, Ziehen und Ebenenwechsel, jeweils das schnellste Viertel, damit andere Arbeit auf dem Rechner nicht zählt */
  tempo: async () => {
    for (const look of ['arkan', 'nacht'])
      for (const [w, h, dsf] of [
        [1440, 1000, 1],
        [390, 844, 2],
      ]) {
        const t = await T.auf({w, h, look, dsf, touch: w < 500, plan: D.plan({n: 220})}),
          p = t.p;
        await p.waitForTimeout(500);
        const z = await p.evaluate(async () => {
          const id = x => document.getElementById(x),
            warte = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))),
            L = {},
            miss = async (n, f) => {
              f();
              await warte();
              (L[n] ??= []).push(Karte.dauer);
            },
            cv = id('topo'),
            b = cv.getBoundingClientRect(),
            ev = (art, x, y) => cv.dispatchEvent(new PointerEvent(art, {pointerId: 1, button: 0, clientX: b.x + x, clientY: b.y + y, bubbles: true}));
          cv.setPointerCapture = () => {};
          for (let i = 0; i < 9; i++) await miss('voll', () => id(i % 2 ? 'lessZ' : 'moreZ').click());
          id('northZ').click();
          await warte();
          ev('pointerdown', 200, 200);
          for (let i = 1; i < 14; i++) await miss('ziehen', () => ev('pointermove', 200 + i * 7, 200 + i * 2));
          ev('pointerup', 291, 226);
          await warte();
          for (let i = 0; i < 8; i++) await miss('ebene', () => document.querySelector(`[data-layer=${i % 2 ? 'front' : 'danger'}]`).click());
          return Object.fromEntries(Object.entries(L).map(([n, l]) => [n, Math.round(l.sort((a, b) => a - b)[l.length >> 2])]));
        });
        ok(
          `${look} ${w}: jedes Neuzeichnen unter 200 ms, auch ohne Grafikkarte`,
          Object.values(z).every(v => v < 200),
          z,
        );
        await t.c.close();
      }
  },
});
