/* The frame of the lenses: open, close, keys, time ranges, change of look, map key, AI button. The plan stays unchanged. */
const T = require('./lib'),
  {ok, D} = T,
  L = ['bruch', 'wasser', 'visier', 'gefuege', 'chronik'],
  plan = () => D.plan({n: 120}),
  jetzt = D.HEUTE + 'T10:00:00';
const offen = p => p.evaluate(() => (Linsen.offen && !Linsen.O.m.fehler ? Linsen.offen.id : ''));
T.teile({
  grund: async () => {
    const t = await T.auf({plan: plan(), jetzt}),
      p = t.p,
      epoche = () => p.textContent('#epoch'),
      e0 = await epoche();
    ok('five structure points', (await p.locator('.mal[data-linse]:not(.zurueck)').count()) === 5);
    for (const id of L) {
      await p.click(`.mal[data-linse="${id}"]`);
      await p.clock.runFor(1500);
      ok(id+' open', (await offen(p)) === id);
      ok(id+' is marked in the switch', (await p.getAttribute(`.mal[data-linse="${id}"]`, 'aria-pressed')) === 'true');
    }
    await p.keyboard.press('ArrowRight');
    ok('arrow selects', await p.evaluate(() => !!Linsen.O.wahl));
    await p.keyboard.press('Escape');
    ok('Escape clears the selection', (await p.evaluate(() => !Linsen.O.wahl)) && (await offen(p)) === 'chronik');
    await p.keyboard.press('Escape');
    await p.clock.runFor(300);
    ok('Escape closes the lens', !(await offen(p)));
    ok('map is back', await p.locator('#topo').isVisible());
    ok('time range of the map is back', (await epoche()) === e0, [e0, await epoche()]);
    ok('no overflow', (await t.ueber()) <= 0);
  },
  handy: async () => {
    for (const [w, h] of [
      [390, 844],
      [360, 740],
      [844, 390],
    ]) {
      const t = await T.auf({w, h, touch: true, plan: plan(), jetzt}),
        p = t.p;
      for (const id of ['wasser', 'chronik']) {
        await p.tap(`.mal[data-linse="${id}"]`);
        await p.clock.runFor(1500);
        ok(`${w}: ${id} open`, (await offen(p)) === id);
        ok(`${w}: no overflow`, (await t.ueber()) <= 0, await t.ueber());
      }
      await p.tap('[data-act="linse.zu"]');
      await p.clock.runFor(300);
      ok(w+': cross closes', !(await offen(p)));
      await t.c.close();
    }
  },
  wechsel: async () => {
    const t = await T.auf({plan: plan(), jetzt, mv: false}),
      p = t.p,
      stand = () => p.evaluate(() => localStorage.getItem('kairos2-daten') + P.rev),
      s0 = await stand();
    for (const id of L) {
      await p.click(`.mal[data-linse="${id}"]`);
      await p.clock.runFor(1300);
      const looks = [];
      for (let i = 0; i < 4; i++) {
        await p.click('#lk');
        await p.clock.runFor(200);
        looks.push(await p.evaluate(() => (Look.ultra ? 'ultra' : Look.id)));
        ok(id+' after a change of look', (await offen(p)) === id, looks);
      }
      ok(id+': four looks in a circle', new Set(looks).size === 4 && looks[3] === 'arkan', looks);
      for (const d of [7, 28, 84, 1820, 364]) {
        await p.click(`.spans [data-days="${d}"]`);
        await p.clock.runFor(150);
        ok(`${id} with ${d} days`, (await offen(p)) === id);
      }
      await p.click('#backZ');
      await p.clock.runFor(150);
      await p.click('#nextZ');
      await p.clock.runFor(150);
      ok(id+' after time range back and forward', (await offen(p)) === id);
    }
    await p.evaluate(() => {
      location.hash = 'heute';
    });
    await p.clock.runFor(400);
    await p.evaluate(() => {
      location.hash = 'schlachtfeld';
    });
    await p.clock.runFor(500);
    ok(
      'after a change of view the map is open, no lens',
      await p.evaluate(() => !Linsen.offen && document.querySelector('#topo').offsetHeight > 100),
    );
    ok('plan unchanged', s0 === (await stand()));
  },
  schluessel: async () => {
    const t = await T.auf({plan: plan(), jetzt}),
      p = t.p;
    await p.click('#keyZ');
    await p.clock.runFor(200);
    ok(
      'map key open, with rules for five lenses',
      await p.evaluate(() => document.querySelector('#keyDialog').open && document.querySelectorAll('#linsenRegeln h3').length === 5),
    );
    await p.keyboard.press('Escape');
    ok('and closed again', await p.evaluate(() => !document.querySelector('#keyDialog').open));
    await p.evaluate(() => {
      P.mod.ki = {
        ...P.mod.ki,
        oeffne: o => {
          window.gerufen = o;
        },
      };
    });
    await p.click('#kiZ');
    ok('AI button opens the chat from the map', (await p.evaluate(() => window.gerufen?.von)) === 'karte');
    await p.click('#new');
    await p.clock.runFor(300);
    ok('New opens a dialog', (await p.locator('dialog[open]').count()) === 1);
  },
  leer: async () => {
    const t = await T.auf({plan: 'leer', ui: {start: {weg: 1}}, jetzt, mv: false}),
      p = t.p;
    for (const id of L) {
      await p.evaluate(id => Linsen.auf(id, document.querySelector(`.mal[data-linse="${id}"]`)), id);
      await p.clock.runFor(1300);
      ok(id+' with an empty plan', (await offen(p)) === id);
      ok(id+' says that nothing is there yet', (await p.textContent('.lt-satz')).length > 20, await p.textContent('.lt-satz'));
    }
  },
});
