/* Battlefield: controls, layers, looks, lenses, calm motion, empty plan, anomaly. */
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
/* Buttons on the field must not cover each other */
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
      if (r[i][1] < -1 || r[i][3] > innerWidth + 1) f.push(r[i][0]+' sticks out');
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
  ok(look+': terrain drawn', (await helle(p)) > 4, await helle(p));
  ok(look+': eye drawn', (await helle(p, 'iris')) > 1);
  ok(look+': position of the buttons', !(await lage(p)).length, await lage(p));
  /* Dragging rotates, reset goes back */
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
  ok(look+': dragging rotates', a !== z, [a, z]);
  await p.click('#northZ');
  await lauf(500);
  ok(look+': camera back', (await pr()) === a, [await pr(), a]);
  await p.click('#moreZ');
  await lauf(300);
  ok(look+': zoom in', (await pr()) !== a);
  await p.click('#northZ');
  await lauf(400);
  /* Click a field: scan a grid until a click selects a field; then matrix and map show the same selection */
  const wahl = () => p.evaluate(() => [...document.querySelectorAll('#vector [aria-pressed=true]')].map(b => b.dataset.axis).join(' '));
  await p.mouse.click(b.x + 630, b.y + 400);
  await lauf(300);
  const s1 = await wahl();
  ok(look+': a click selects a field', !!s1, s1);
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
  ok(look+': arrow keys', c1 !== c2 && !!c2, [c0, c1, c2]);
  const zelle = await p.evaluate(() => {
    const b = [...document.querySelectorAll('#vector button')].filter(
      b => /\d/.test(b.textContent) && b.getAttribute('aria-pressed') === 'false',
    )[20];
    b?.click();
    return b?.dataset.axis;
  });
  await lauf(300);
  ok(look+': the matrix selects', (await wahl()).includes(zelle), [zelle, await wahl()]);
  await p.keyboard.press('Escape');
  await lauf(300);
  await p.keyboard.press('Escape');
  await lauf(300);
  /* Large view and oculus */
  const h0 = await p.evaluate(() => document.getElementById('land').clientHeight);
  await p.click('#expandZ');
  await lauf(500);
  const h1 = await p.evaluate(() => document.getElementById('land').clientHeight);
  ok(look+': large view', h1 !== h0 || (await p.evaluate(() => document.getElementById('expandZ').getAttribute('aria-pressed') === 'true')), [
    h0,
    h1,
  ]);
  ok(look+': large view, position', !(await lage(p)).length, await lage(p));
  await p.click('#expandZ');
  await lauf(500);
  ok(look+': large view closed', (await p.evaluate(() => document.getElementById('land').clientHeight)) === h0);
  await p.evaluate(() => document.getElementById('orbit').click());
  await lauf(600);
  ok(look+': oculus on', await p.evaluate(() => document.getElementById('theatre').classList.contains('oculus')));
  await p.evaluate(() => document.getElementById('orbit').click());
  await lauf(600);
  ok(look+': oculus off', !(await p.evaluate(() => document.getElementById('theatre').classList.contains('oculus'))));
  /* Lens open and closed */
  const vor = await helle(p);
  for (const id of ['bruch', 'chronik']) {
    await p.click(`[data-linse="${id}"]`);
    await lauf(2200);
    ok(look+': lens '+id+' open', await p.evaluate(() => !!Linsen.offen));
    await p.keyboard.press('Escape');
    await lauf(2200);
    ok(look+': lens '+id+' closed', !(await p.evaluate(() => Linsen.offen)));
  }
  await p.mouse.move(b.x + 630, b.y + 20);
  await lauf(1200);
  const na = await helle(p);
  ok(look+': map after the lens as before', Math.abs(vor - na) < vor * 0.12, [vor, na]);
  await t.c.close();
};
T.teile({
  arkan: feld('arkan'),
  nacht: feld('nacht'),
  stadt: feld('stadt'),
  ruhig: async () => {
    for (const look of ['arkan', 'ultra', 'nacht', 'stadt'])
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
        ok(`${look} ${w} calm: drawn`, (await helle(p)) > (w === 1024 ? 0.5 : 3), await helle(p));
        const l = await lage(p);
        ok(`${look} ${w}: position`, !l.length, l);
        ok(`${look} ${w}: width`, (await t.ueber()) <= 0);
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
        ok(`${look} ${w} calm: stands still`, a === (await bild()));
        if (w === 1440) {
          await p.hover('[data-linse="visier"]');
          await p.clock.runFor(300);
          /* Targeting draws its apparatus on a canvas of its own (js/aim.js), the others in the map */
          ok(look+' calm: pointing at Targeting shows the apparatus at once', await p.evaluate(() => !document.getElementById('visierbild').hidden && Visier.lage().fertig) && (await helle(p, 'visierbild')) > 6, await helle(p, 'visierbild'));
          await p.hover('[data-linse="bruch"]');
          await p.clock.runFor(300);
          ok(look+' calm: pointing highlights', a !== (await bild()) && (await p.evaluate(() => document.getElementById('visierbild').hidden)));
        }
        if (look === 'arkan') await t.c.close();
      }
  },
  /* Large view: the eye stays, nothing lies behind it, the ring names the areas, Escape leads out step by step */
  auge: async () => {
    for (const [look, w, h, mv] of [['arkan', 1440, 900, true], ['nacht', 1024, 768, false], ['stadt', 1920, 1080, true]]) {
      const t = await auf({w, h, look, mv, ui: {start: {weg: 1}}}),
        p = t.p,
        kl = () => p.evaluate(() => document.getElementById('theatre').className.split(/\s+/).filter(c => ['expanded', 'oculus'].includes(c)).sort().join()),
        ort = () => p.evaluate(() => { const r = document.getElementById('orbit').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round) });
      await p.clock.runFor(500);
      const vor = await ort(), m0 = await p.evaluate(() => Karte.pr(0, 0, 0).map(Math.round).join());
      await p.click('#expandZ');
      await p.clock.runFor(600);
      const m = await p.evaluate(() => {
        const o = document.getElementById('orbit').getBoundingClientRect(), l = document.getElementById('land').getBoundingClientRect(), z = document.getElementById('theatre').getBoundingClientRect(),
          x = o.left + o.width / 2, y = o.top + o.height / 2, da = e => !!e?.closest('#orbit'), X = x - l.left, Y = y - l.top, r = Math.min(o.width, o.height) / 2,
          frei = (a, b, w, h) => Math.hypot(Math.max(0, Math.abs(a - X) - w / 2), Math.max(0, Math.abs(b - Y) - h / 2)) >= r - 1;
        return {h: o.height, oben: o.top - z.top, mitte: Math.abs(x - z.left - z.width / 2), treffer: [[0, 0], [r * .9, 0], [0, -r * .9], [0, r * .9]].every(([a, b]) => da(document.elementFromPoint(x + a, y + b))),
          felder: [...document.querySelectorAll('.sect')].some(e => e.offsetParent), unter: Karte.innen.schilder.filter(q => !frei(q.p[0], q.p[1], ...q.rect)).length, spitzen: Karte.innen.orte.filter(q => !frei(q.pin[0], q.pin[1], 8, 8)).length, n: Karte.innen.schilder.length,
          knoepfe: [...document.querySelectorAll('#male .mal,#keyZ')].filter(e => { const q = e.getBoundingClientRect(); return q.width && !frei(q.left + q.width / 2 - l.left, q.top + q.height / 2 - l.top, q.width, q.height) }).length};
      });
      ok(`${look} ${w}: the eye stays in the large view, in the middle at the top`, m.h >= 170 && m.h <= 320 && Math.abs(m.oben) < 2 && m.mitte < 2 && !m.felder && (await helle(p, 'iris')) > 1, m);
      ok(`${look} ${w}: it can be hit everywhere`, m.treffer, m);
      ok(`${look} ${w}: no label, peak or button behind it`, m.n > 5 && !m.unter && !m.spitzen && !m.knoepfe, m);
      const [x, y, b, H] = await ort(), R = Math.min(H * .482, b * .474), namen = [];
      for (const w of [Math.PI + .84, Math.PI, Math.PI - .84, -.84, 0, .84]) { await p.mouse.move(x + b / 2 + R * .92 * Math.cos(w), y + H / 2 + R * .92 * Math.sin(w)); namen.push(await p.evaluate(() => document.getElementById('tip').hidden ? '' : document.getElementById('tip').textContent.split('\n')[0])) }
      const soll = await p.evaluate(() => [...document.querySelectorAll('.sector')].map(e => P.AREA[e.dataset.sector]));
      /* The left half runs from the top down, the right half too */
      ok(`${look} ${w}: pointing at the ring names the areas`, namen.join() === soll.join(), [namen, soll]);
      await p.mouse.move(x + b / 2, y + H / 2);
      ok(`${look} ${w}: no name in the middle`, await p.evaluate(() => !document.getElementById('orbit').dataset.tip));
      await p.mouse.click(x + b / 2, y + H / 2); await p.clock.runFor(500); const a1 = await kl();
      await p.keyboard.press('Escape'); await p.clock.runFor(500); const a2 = await kl();
      await p.keyboard.press('Escape'); await p.clock.runFor(700); const a3 = await kl();
      ok(`${look} ${w}: a tap opens it in full, Escape leads back step by step`, a1 === 'expanded,oculus' && a2 === 'expanded' && a3 === '', [a1, a2, a3]);
      ok(`${look} ${w}: everything as before`, (await ort()).join() === vor.join() && (await p.evaluate(() => Karte.pr(0, 0, 0).map(Math.round).join())) === m0 && (await p.evaluate(() => [...document.querySelectorAll('.sect')].every(e => e.offsetParent))), [vor, await ort()]);
      await t.c.close();
    }
    const t = await auf({w: 390, h: 844, touch: true, ui: {start: {weg: 1}}}), p = t.p;
    await p.clock.runFor(500); await p.locator('#expandZ').click(); await p.clock.runFor(700);
    const m = await p.evaluate(() => { const o = document.getElementById('orbit').getBoundingClientRect(), l = document.getElementById('land').getBoundingClientRect(); return {o: [o.left, o.top, o.width, o.height], da: !!document.elementFromPoint(o.left + o.width / 2, o.top + o.height / 2)?.closest('#orbit'), unter: Karte.innen.orte.filter(q => q.pin[0] + l.left < o.right && q.pin[1] + l.top < o.bottom).length} });
    ok('phone: the small eye stays in the full view', m.da && m.o[2] >= 40 && m.o[3] >= 40 && m.o[0] < 20 && m.o[1] < 20 && !m.unter, m);
    await t.c.close();
  },
  anomalie: async () => {
    const faelle = {puenktlich: [], spaet: [], keine: [], gemischt: []};
    const mk = (n, f) => {
      const items = {z: {t: 'Goal', b: 'beruf', st: 'offen', ord: 1, q: 'eigen'}};
      for (let i = 0; i < n; i++) items['s' + i] = {t: 'Step '+i, p: 'z', ord: i + 2, h: 2, e: D.add(D.HEUTE, -60 + i), ...f(i)};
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
    ok('on time holds together', w.puenktlich.faktor < 1, w);
    ok('missed falls apart', w.spaet.faktor > 1, w);
    ok('neutral without a history', w.keine.faktor === 1, w);
    ok('mixed close to the edge', Math.abs(w.gemischt.faktor - 1) < 0.03, w);
  },
  /* The phone version (js/map-phone.js): room, time range, marks, fingers, card, full view and the quake with a plan worked out by hand */
  handy: async () => {
    const J = D.HEUTE + 'T10:00:00',
      tag = n => D.add(D.HEUTE, n),
      hand = S => {
        const items = {ga: {t: 'Goal A', b: 'beruf', st: 'offen', ord: 1}, gb: {t: 'Goal B', b: 'geld', st: 'offen', ord: 2}};
        let o = 10;
        for (const [id, {tag: e, z = 'ga', ...r}] of Object.entries(S)) items[id] = {t: 'Step ' + id, p: z, st: 'offen', ord: o++, ...(e == null ? {} : {e: tag(e)}), ...r};
        return {items, x: {'o/fn': {kapazitaet: 1, abhaengig: 1, verschoben: 1, heute: 1}, 'o/std': Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(i => ['w' + i, 2]))}, cap: 14};
      },
      auf = o => T.auf({w: 412, h: 867, touch: true, jetzt: J, plan: D.plan({n: 160}), mv: false, ui: {start: {weg: 1}}, ...o});
    for (const [w, h] of [[360, 740], [412, 867], [430, 932], [867, 412]]) {
      const t = await auf({w, h}),
        m = await t.p.evaluate(() => {
          const r = q => document.querySelector(q).getBoundingClientRect(), l = r('#land'), M = [...document.querySelectorAll('#male .mal')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect());
          return {hoch: l.height / innerHeight, breit: document.documentElement.scrollWidth - innerWidth, linsen: M.length, reihe: new Set(M.map(e => Math.round(e.top / 8))).size, gross: M.every(e => e.width >= 40 && e.height >= 40), knopf: r('.bw-knopf').height, marken: Karte.innen.orte.length};
        });
      ok(`${w}×${h}: the map has at least 60 % of the height`, m.hoch >= 0.6, m);
      ok(`${w}×${h}: nothing sticks out sideways`, m.breit <= 0, m);
      ok(`${w}×${h}: five lenses, large enough`, m.linsen === 5 && m.gross && (w > h || m.reihe === 1), m);
      ok(`${w}×${h}: a button for what a shake does`, m.knopf >= 36, m);
      await t.c.close();
    }
    /* Time range: the smallest one that shows most of the steps, until one is tapped */
    const tage = p => p.evaluate(() => document.querySelector('#field [data-days][aria-pressed="true"],#field [data-days].on,#field [data-days].active')?.dataset.days);
    let t = await auf({plan: hand({a: {tag: 3, h: 1}, b: {tag: 9, h: 2}, c: {tag: 20, h: 2}})}), p = t.p;
    ok('a plan of three weeks starts with 28 days', (await tage(p)) === '28', await tage(p));
    await p.locator('#field [data-days="364"]').click(); await p.clock.runFor(600); await p.evaluate(() => P.patch('a', {h: 2})); await p.clock.runFor(600);
    ok('a range that was tapped stays', (await tage(p)) === '364', await tage(p)); await t.c.close();
    t = await auf({}); p = t.p; ok('a plan of a year starts with a year', (await tage(p)) === '364', await tage(p));
    /* Marks and card */
    const vorher = await p.evaluate(() => JSON.stringify([P.items(), P.recs('')])), ort = await p.evaluate(() => { const r = document.querySelector('#land').getBoundingClientRect(), L = Karte.innen.orte, z = L.filter(a => a.pin[1] > Karte.handy.oben + 30 && L.every(b => a === b || Math.hypot(a.pin[0] - b.pin[0], a.pin[1] - b.pin[1]) > 60)).sort((a, b) => b.cell.list.length - a.cell.list.length)[0] || L[0]; return {x: r.left + z.pin[0], y: r.top + z.pin[1], n: z.cell.list.length} });
    await p.touchscreen.tap(ort.x, ort.y); await p.clock.runFor(500);
    let k = await p.evaluate(() => { const e = document.querySelector('#karteZ'); return {auf: !e.hidden, h2: e.querySelector('h2')?.textContent, n: e.querySelector('.kz-n')?.textContent || '1 of 1', b: [...e.querySelectorAll('.kz-t button')].map(b => b.textContent).join(), auf2: Karte.handy.auf} });
    ok('a tap on a mark opens the card with its steps', k.auf && k.h2 && k.n === `1 of ${ort.n}` && k.b === 'Done,Tomorrow,Open' && k.auf2 === 'karte', [k, ort]);
    ok('Back closes the card first', await p.evaluate(() => Karte.handy.zurueck() && document.querySelector('#karteZ').hidden));
    /* One finger along the time, two fingers, twice, reset */
    const fing = (a, id, x, y) => p.evaluate(([a, id, x, y]) => { const c = document.querySelector('#topo'); c.setPointerCapture = () => {}; const r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent(a, {pointerId: id, pointerType: 'touch', clientX: r.left + x, clientY: r.top + y, bubbles: true, button: 0})) }, [a, id, x, y]), stand = () => p.evaluate(() => ({o: Karte.innen.offset, z: Karte.k.zoom, y: Karte.k.yaw, a: Karte.innen.abschnitte[0].a}));
    const s0 = await stand(); await fing('pointerdown', 1, 200, 240); for (let i = 1; i <= 8; i++) { await fing('pointermove', 1, 200, 240 + i * 25); await p.clock.runFor(16) } await fing('pointerup', 1, 200, 440); await p.clock.runFor(900);
    const s1 = await stand(); ok('one finger along the time moves through the periods', s1.a > s0.a && s1.o > s0.o, [s0, s1]);
    await fing('pointerdown', 1, 160, 300); await fing('pointermove', 1, 172, 300); for (let i = 1; i <= 6; i++) await fing('pointermove', 1, 172 + i * 15, 300); await fing('pointerup', 1, 262, 300); await p.clock.runFor(900);
    const s2 = await stand(); ok('across it turns the map', Math.abs(s2.y - s1.y) > .1, [s1.y, s2.y]);
    await p.locator('#northZ').click(); await p.clock.runFor(600); const s3 = await stand(); ok('the reset button leads back', s3.a === s0.a && Math.abs(s3.y - s0.y) < .01 && s3.z === 1, s3);
    await p.locator('#moreZ').click(); await p.clock.runFor(600); ok('plus goes closer', (await stand()).z > 1.1); await p.locator('#northZ').click(); await p.clock.runFor(600);
    await p.evaluate(() => Karte.handy.finger(1.6, 0, 0, 200, 300)); ok('two fingers go closer', Math.abs((await stand()).z - 1.6) < .02); await p.locator('#northZ').click(); await p.clock.runFor(600);
    /* Full view */
    await p.locator('#expandZ').click(); await p.clock.runFor(500); ok('full view, and Back leads out', await p.evaluate(() => { const a = document.body.classList.contains('karte-gross') && Karte.handy.auf === 'gross'; return a && Karte.handy.zurueck() }));
    await p.clock.runFor(500); ok('looking around has not changed the plan', vorher === (await p.evaluate(() => JSON.stringify([P.items(), P.recs('')])))); await t.c.close();
    /* Quake. 2 h are free on every day.
       a overdue by 3 days: 3. b waits for a, which is overdue: 3. f needs 170 h, with a, b, c, e 176 h are due until then, 81 days have 162 h: 3.
       c was postponed three times: 2. d has no estimate: 1. e holds. g has no date, so it is not on the map. */
    t = await auf({plan: hand({a: {tag: -3, h: 1}, b: {tag: 3, h: 1, dp: 'a'}, c: {tag: 40, h: 2, vs: 3}, d: {tag: 50}, e: {tag: 60, h: 2, z: 'gb'}, f: {tag: 80, h: 170, z: 'gb'}, g: {h: 5}})}); p = t.p;
    const beb = async s => { await p.evaluate(s => P.mod.motion.schuettle(s), s); await p.clock.runFor(700); return p.evaluate(() => { const k = document.querySelector('.bw-karte'); return {h: k.querySelector('h3').textContent, s: k.querySelector('p').textContent, l: [...k.querySelectorAll('li')].map(e => e.textContent.replace(/\u00a0/g, ' ')), b: [...k.querySelectorAll('.row button')].map(e => e.textContent).join()} }) }, alt = await p.evaluate(() => JSON.stringify(P.items()));
    let q = await beb(.2); ok('light: only what is certain to fall', q.h === 'Light quake' && q.s === '3 of 6 steps would not hold: 1 overdue, 1 waits for another step, 1 has too few hours before the deadline.' && q.b === 'Show one by one,Shake harder', q);
    ok('with the true reasons', q.l.includes('Step a3 days overdue') && q.l.includes('Step bwaits for “Step a”, which is overdue') && q.l.includes('Step f176 h due until then, 162 h free'), q.l);
    q = await beb(.5); ok('medium: also what keeps being postponed', q.h === 'Medium quake' && /^4 of 6 .*1 keeps being postponed/.test(q.s), q);
    q = await beb(.9); ok('strong: also what has no estimate', q.h === 'Strong quake' && /^5 of 6 .*1 has no estimate/.test(q.s) && q.b === 'Show one by one', q);
    ok('the weak marks stand above the card', await p.evaluate(() => { const u = document.querySelector('.bw-karte').getBoundingClientRect().top, r = document.querySelector('#land').getBoundingClientRect(), be = Karte.handy.be, I = Karte.innen, L = I.orte.filter(l => be.z[l.cell.i * I.N + l.cell.j]); return L.length > 0 && L.filter(l => r.top + l.pin[1] < u).length >= L.length * .6 }));
    await p.locator('.bw-karte .row button').first().click(); await p.clock.runFor(600); k = await p.evaluate(() => { const e = document.querySelector('#karteZ'); return [!e.hidden, e.querySelector('.kz-n')?.textContent, e.querySelector('h2').textContent] });
    ok('one by one: the first of five', k[0] && k[1] === '1 of 5', k); ok('the quake has not changed the plan', alt === (await p.evaluate(() => JSON.stringify(P.items())))); await t.c.close();
    /* Two shakes in a row with motion: the second one runs to its end */
    t = await auf({mv: true}); p = t.p; for (const s of [.2, .9]) { await p.evaluate(s => P.mod.motion.schuettle(s), s); await p.clock.runFor(3200) }
    ok('a second shake is not stopped by the card of the first', (await p.evaluate(() => document.querySelector('.bw-karte h3')?.textContent)) === 'Strong quake'); await p.evaluate(() => P.mod.motion.zu()); await p.clock.runFor(1500);
    ok('afterwards the ground is whole again', await p.evaluate(() => !Karte.handy.be && Karte.k.zoom === 1));
    /* Quiet when nothing happens: drawings per second right after a touch, after a minute without one, while saving power, and in another view */
    const zahl = async (ms = 6000) => { await p.evaluate(() => { const c = document.querySelector('#topo').getContext('2d'), o = c.constructor.prototype.clearRect; window.nz = 0; c.clearRect = function (...a) { nz++; return o.apply(this, a) } }); await p.clock.runFor(ms); return (await p.evaluate(() => nz)) / (ms / 1000) };
    const r0 = await zahl(), dann = (await p.clock.runFor(62000), await zahl()); ok('at rest at most 14 drawings a second, after a minute at most 5', r0 <= 14 && dann <= 5, [r0, dann]);
    await p.evaluate(() => Look.sparen(true)); await p.clock.runFor(500); const sp = await zahl(); ok('saving power: hardly any', sp <= 3, sp);
    await p.evaluate(() => { Look.sparen(false); P.go('heute') }); await p.clock.runFor(1500); const an = await zahl(3000); ok('in another view: none', an === 0, an); await t.c.close();
    /* Empty plan */
    t = await auf({plan: {items: {}, x: {}, cap: 13}}); ok('empty: says so, and there is nothing to shake', await t.p.evaluate(() => /No steps yet/.test(document.querySelector('#lageZ').textContent) && P.mod.motion.hier() === null && !document.querySelector('#werkZ .bw-knopf'))); await t.c.close();
  },
  /* With a real clock: redrawing, dragging and changing layers, the fastest quarter of each, so that other work on the computer does not count */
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
          `${look} ${w}: every redraw under 200 ms, even without a graphics card`,
          Object.values(z).every(v => v < 200),
          z,
        );
        await t.c.close();
      }
  },
});
