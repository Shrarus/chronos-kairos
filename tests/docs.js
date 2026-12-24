/* The examples from docs/architecture.md really run: the module, the lens and the plan file. */
const T = require('./lib'),
  {ok, D} = T,
  fs = require('fs'),
  path = require('path');
const TEXT = fs.readFileSync(path.join(T.WURZEL, 'docs/architecture.md'), 'utf8');
const block = (art, wort) => [...TEXT.matchAll(new RegExp('```' + art + '\\n([\\s\\S]*?)```', 'g'))].map(m => m[1]).find(t => t.includes(wort));
const JETZT = D.HEUTE + 'T10:00:00';

T.teile({
  funktion: async () => {
    const code = block('js', "id: 'langher'"),
      ziel = {t: 'Goal', b: 'leben', st: 'offen'};
    const items = {z: ziel, a: {t: 'Old', p: 'z', st: 'offen', e: '2027-06-01'}, b: {t: 'New <b>', p: 'z', st: 'offen', e: '2027-09-10'}};
    const t = await T.auf({plan: {items, x: {}}, jetzt: JETZT, mv: false, ansicht: 'heute'}),
      p = t.p;
    await p.evaluate(code);
    ok('Feature is off at first', !(await p.evaluate(() => P.on('langher'))));
    await p.evaluate(() => (P.setFn({langher: true}), P.go('langher')));
    await p.clock.runFor(500);
    const zeilen = () => p.evaluate(() => [...document.querySelectorAll('#view .r .ti')].map(e => e.textContent));
    ok('only the step that is long overdue', (await zeilen()).join() === 'Old', await zeilen());
    await p.evaluate(() => P.setFn({'langher.tage': 5}));
    await p.clock.runFor(500);
    ok('Setting takes effect', (await zeilen()).length === 2, await zeilen());
    await p.click('[data-act="lh.park"][data-id="a"]');
    await p.clock.runFor(500);
    ok('Parking works and can be undone', await p.evaluate(() => P.it('a').st === 'geparkt' && (P.doUndo(), P.it('a').st === 'offen')));
  },

  linse: async () => {
    /* With the id of an existing lens the new one replaces it. That is also what the instructions say. */
    const code = block('js', "id: 'fristen'").replace("id: 'fristen'", "id: 'visier'");
    for (const [w, plan] of [
      [1440, D.plan({n: 120})],
      [390, {items: {}, x: {}}],
    ]) {
      const t = await T.auf({w, h: 900, touch: w < 500, plan, jetzt: JETZT, mv: false, ui: {start: {weg: 1}}}),
        p = t.p;
      await p.evaluate(code);
      await p.evaluate(() => Linsen.auf('visier', document.querySelector('.mal[data-linse="visier"]')));
      await p.clock.runFor(1500);
      const r = await p.evaluate(() => {
        const {m, b, k} = Linsen.O;
        return {
          name: document.querySelector('#linsenTafel h2').textContent,
          satz: document.querySelector('#linsenTafel .lt-satz').textContent,
          zahl: m.punkte.length,
          soll: k.offene.filter(s => k.in(s.frist) >= 0).length,
          drin: m.punkte.every(q => q.x >= b.x && q.x <= b.x + b.w && q.y >= b.y && q.y <= b.y + b.h),
        };
      });
      ok(w+': lens open', r.name === 'Deadlines' && r.zahl === r.soll && r.drin && (w < 500 ? !r.zahl : r.zahl > 10), r);
      if (w > 500) {
        await p.click('#linsenTafel .lt-w');
        ok('Selection from the panel', await p.evaluate(() => Linsen.O.wahl === Linsen.O.m.liste[0].id));
      }
    }
  },

  datei: async () => {
    const t = await T.auf({plan: D.plan({n: 5}), jetzt: JETZT, mv: false, ansicht: 'heute'});
    const r = await t.p.evaluate(
      text => {
        const d = Store.unpack(text);
        P.restore(d, 'loaded');
        return {n: P.items().length, wurzel: P.root(P.it('e-2')).id, min: P.s.minuten('e-2', '2027-09-01', '2027-09-30')};
      },
      block('json', '"v":2'),
    );
    ok('Plan file from the instructions', r.n === 2 && r.wurzel === 'e-1' && r.min === 45, r);
  },
});
