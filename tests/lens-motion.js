/* The lenses in the hand: what a shake calculates (small plans worked out by hand), that it never changes the plan, sheet, tilt, calm version, sizes, frame time.
   Every small plan has 2 free hours on every day. Day 0 is Wednesday, 15 September 2027. */
const T = require('./lib'),
  R = require('./data-rich'),
  {ok, D} = T,
  H = D.HEUTE,
  J = H + 'T10:00:00',
  tag = n => D.add(H, n);
const hand = (S, {std = 2, fn = {}, x = {}} = {}) => {
  const items = {ga: {t: 'Goal A', b: 'beruf', st: 'offen', ord: 1}, gb: {t: 'Goal B', b: 'geld', st: 'offen', ord: 2}};
  let o = 10;
  for (const [id, s] of Object.entries(S)) {
    const {tag: e, z = 'ga', ...r} = s;
    items[id] = {t: 'Step ' + id, p: z, st: 'offen', ord: o++, ...(e == null ? {} : {e: tag(e)}), ...r};
  }
  return {items, x: {'o/fn': {kapazitaet: 1, timer: 1, abhaengig: 1, bewertung: 1, heute: 1, ...fn}, 'o/std': Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(i => ['w' + i, std])), ...x}, cap: std * 7};
};
const klein = {w: 412, h: 867, touch: true},
  nah = (a, b, e = 0.01) => Math.abs(a - b) <= e;
/* On a phone the map chooses its own time range at the start. The numbers here are worked out for one year. */
const auf = async (plan, linse, o = {}) => {
  const t = await T.auf({jetzt: J, plan, mv: false, ...klein, ...o});
  await t.p.evaluate(() => document.querySelector('#field [data-days="364"]').click());
  if (linse) await t.p.evaluate(id => Linsen.auf(id), linse);
  if (o.jetzt === null) await t.p.waitForTimeout(1200);
  else await t.p.clock.runFor(1600);
  return t;
};
T.teile({
  beben: async () => {
    /* a 4 h due on day 3, b 2 h due on day 10 waits for a, c 6 h due on day 16, d 2 h due on day 30.
       Without a quake: a days 0 and 1, b day 2, c days 3 to 5, d day 6.
       One week falls away: a days 7 and 8 (5 late), b day 9, c days 10 to 12, d day 13.
       Two weeks: a days 14 and 15 (12 late), b day 16 (6 late, waits for a), c days 17 to 19 (3 late, too few hours), d day 20. */
    const t = await auf(hand({a: {tag: 3, h: 4}, b: {tag: 10, h: 2, dp: 'a'}, c: {tag: 16, h: 6}, d: {tag: 30, h: 2}, e: {h: 5}}), 'bruch'),
      w = n => t.p.evaluate(n => { const q = Beben.beben(Linsen.kontext(), n); return {b: q.bruch.map(b => [b.id, b.um, b.art, b.von]), m: q.monate.map(m => [m.m, m.n, m.h]), h: q.h, halt: q.halt && [q.halt.id, q.halt.luft], o: q.ohnehin.length} }, n);
    let q = await w(0);
    ok('no quake: nothing breaks, a has 2 days of slack', !q.b.length && q.halt.join() === 'a,2' && !q.o, q);
    q = await w(1);
    ok('one week: a is 5 days late', JSON.stringify(q.b) === '[["a",5,"zeit",null]]' && q.h === 4, q);
    ok('one week: b holds by one day', q.halt.join() === 'b,1', q);
    q = await w(2);
    ok('two weeks: a, b and c break', JSON.stringify(q.b) === '[["a",12,"zeit",null],["b",6,"zeit","a"],["c",3,"stunden",null]]', q);
    ok('two weeks: 6 h in September, 6 h in October', JSON.stringify(q.m) === '[["2027-09",2,6],["2027-10",1,6]]' && q.h === 12, q.m);
    ok('first week that breaks something', (await t.p.evaluate(() => Beben.abWoche(Linsen.kontext()))) === 1);
    await t.c.close();
    /* p 20 h due on day 40, f 2 h due on day 11 waits for v (2 h, no deadline). Two overdue steps are late anyway.
       u1 1 h, u2 1 h on day 0; v day 1, f day 2. Without v's own deadline it still has to be done before f. */
    const t2 = await auf(hand({v: {h: 2}, f: {tag: 11, h: 2, dp: 'v'}, u1: {tag: -4, h: 1}, u2: {tag: -2, h: 1}, p: {tag: 40, h: 20}}), 'bruch');
    q = await t2.p.evaluate(() => { const q = Beben.beben(Linsen.kontext(), 1); return {b: q.bruch.map(b => b.id), o: q.ohnehin.map(a => a.id).sort().join(), ab: Beben.abWoche(Linsen.kontext()), z: Beben.beben(Linsen.kontext(), 2).bruch.map(b => [b.id, b.um, b.von])} });
    ok('overdue steps are late anyway and do not count', !q.b.length && q.o === 'u1,u2', q);
    ok('two weeks: f is 5 days late behind v', q.ab === 2 && JSON.stringify(q.z) === '[["f",5,"v"]]', q);
    await t2.c.close();
    /* A circle of predecessors must not hang */
    const t3 = await auf(hand({a: {tag: 3, h: 1, dp: 'b'}, b: {tag: 5, h: 1, dp: 'a'}, c: {tag: 9, h: 1}}), 'bruch');
    ok('circle ends', (await t3.p.evaluate(() => Beben.beben(Linsen.kontext(), 1).bruch.length)) === 2);
    await t3.c.close();
  },
  pegel: async () => {
    /* a 8 h due on day 7 (8 days, 16 h free): level 1/2. b 4 h due on day 17: 10 more days with 20 h: level 1/5.
       Everything until day 17: 12 h of 36 h = 1/3 is less than 1/2, so the first stretch is a alone.
       a: 1 h a day, days 0 to 7. b: 0.4 h a day, days 8 to 17. */
    let t = await auf(hand({a: {tag: 7, h: 8}, b: {tag: 17, h: 4, z: 'gb'}, c: {h: 3}, n: {tag: 5}}), 'wasser');
    const lies = () => t.p.evaluate(() => { const q = Beben.pegel(Linsen.kontext()); return {s: q.stufen.map(s => [+s.q.toFixed(3), s.von, s.bis, +s.h.toFixed(2)]), l: q.l.map(a => [a.id, a.a, a.e]), plan: [...q.plan].slice(0, 20).map(x => +x.toFixed(2)), w: q.wochen.map(w => [w.m, +w.vor.toFixed(2), +w.nach.toFixed(2), +w.frei.toFixed(2)]), oF: q.ohneFrist, oS: q.ohneStunden, zu: q.zuviel, oben: q.oben} });
    let q = await lies();
    ok('two levels: 50 % and 20 %', JSON.stringify(q.s) === '[[0.5,0,7,8],[0.2,8,17,4]]', q.s);
    ok('a days 0 to 7, b days 8 to 17', JSON.stringify(q.l) === '[["a",0,7],["b",8,17]]', q.l);
    ok('1 h a day, then 0.4 h', q.plan[0] === 1 && q.plan[7] === 1 && q.plan[8] === 0.4 && q.plan[17] === 0.4 && q.plan[18] === 0, q.plan);
    /* Weeks from Monday: 13 Sep (5 days left), 20 Sep (a is due on Wednesday 22), 27 Sep (b on Saturday 2 Oct) */
    ok('weeks before and after', JSON.stringify(q.w) === '[["2027-09-13",0,5,10],["2027-09-20",8,4.6,14],["2027-09-27",4,2.4,12]]', q.w);
    ok('left out: one without a deadline, one without hours', q.oF === 1 && q.oS === 1 && q.zu === 0, q);
    await t.c.close();
    /* The later deadline is denser: a 2 h on day 7, b 30 h on day 15 (16 days, 32 h free): everything together 32 h in 32 h = 1. */
    t = await auf(hand({a: {tag: 7, h: 2}, b: {tag: 15, h: 30}}), 'wasser');
    q = await lies();
    ok('one full level', JSON.stringify(q.s) === '[[1,0,15,32]]' && nah(q.zu, 0), q);
    await t.c.close();
    /* Too much: 12 h by day 2 with 6 h free: level 2, 6 h too many */
    t = await auf(hand({a: {tag: 2, h: 12}}), 'wasser');
    q = await lies();
    ok('level 2, 6 h too many', JSON.stringify(q.s) === '[[2,0,2,12]]' && nah(q.zu, 6), q);
    await t.c.close();
    /* A start day: a 4 h between day 6 and day 7, b 4 h by day 9. a needs both days in full, b has the other 8 days (16 h): 1/4 */
    t = await auf(hand({a: {tag: 7, h: 4, s: tag(6)}, b: {tag: 9, h: 4}}), 'wasser');
    q = await lies();
    ok('start days are kept', JSON.stringify(q.s) === '[[0.25,0,9,4],[1,6,7,4]]' && JSON.stringify(q.l) === '[["b",0,9],["a",6,7]]', q);
    await t.c.close();
  },
  ziel: async () => {
    /* Same steps of one hour with different deadlines. Overdue and today get all 30 points for the deadline, then the nearer the more.
       a waits for the overdue one and never becomes a target. That makes five targets: alt, heute, nah, fern, ohne. */
    const t = await auf(hand({fern: {tag: 200, h: 1}, nah: {tag: 3, h: 1}, alt: {tag: -4, h: 1}, heute: {tag: 0, h: 1}, ohne: {h: 1}, a: {tag: 2, h: 1, dp: 'alt'}}), 'visier'),
      p = t.p,
      naechstes = async () => {
        await p.evaluate(() => Linsen.schuettle(0.6));
        await p.clock.runFor(200);
        return p.evaluate(() => {
          const e = Linsen.O.e, q = Linsen.O.m.von(e.id), l = Linsen.O.m.ziele;
          return {id: e.id, titel: e.titel, satz: e.satz, p: q.p, teile: q.teile.map(z => z.p), stark: e.stark, danach: l[l.indexOf(q) + 1]?.p, kn: e.knoepfe.map(k => k.text)};
        });
      };
    const L = [];
    for (let i = 0; i < 6; i++) L.push(await naechstes());
    ok('several shakes go through the five targets in order', L.map(q => q.id).join() === 'alt,heute,nah,fern,ohne,alt', L.map(q => q.id));
    ok('counted', L[0].titel === 'Target 1 of 5' && L[4].titel === 'Target 5 of 5' && L[5].titel === 'Target 1 of 5', L.map(q => q.titel));
    ok('says why', L[0].satz.startsWith('“Step alt”: 4 days overdue, 1\u00a0h left to do, unblocks 1 step.'), L[0].satz);
    ok('strongest reason: the deadline with 30 points', L[0].stark[0][0] === 30 && L[0].stark[0][1] === 'Deadline 4 days overdue', L[0].stark);
    ok('points are the sum of the parts', L.every(q => nah(Math.max(1, q.teile.reduce((a, b) => a + b, 0)), q.p, 0.051)), L);
    ok('lead over the next one', L.slice(0, 4).every(q => { const d = Math.round((q.p - q.danach) * 10) / 10; return d > 0 ? q.satz.includes(`, ${d} ahead of “`) : q.satz.includes('as many as') }), L.map(q => [q.satz, q.danach]));
    ok('the reasons stand in the sheet', (await p.evaluate(() => document.querySelector('#linsenTafel .vi-p')?.textContent || '')).includes('4 days overdue'));
    /* The button plans, and only the button */
    ok('nothing planned yet', await p.evaluate(() => !P.it('alt').pd && !P.undo.length));
    await p.evaluate(() => [...document.querySelectorAll('.lt-antwort .b')].find(b => b.textContent === 'Plan for today').click());
    await p.clock.runFor(300);
    ok('“Plan for today” plans the target', (await p.evaluate(() => P.it('alt').pd)) === H);
    await p.evaluate(() => P.doUndo());
    ok('and can be undone', await p.evaluate(() => !P.it('alt').pd));
    await t.c.close();
  },
  lose: async () => {
    /* a 2 h, b 3 h after a, c 1 h after b: chain of 6 h, with 2 h a day done on day 2 (17 September).
       d 4 h with a deadline and e 1 h without a day hang on nothing: 5 h. f is completed and does not count. */
    let t = await auf(hand({a: {h: 2}, b: {h: 3, dp: 'a'}, c: {tag: 40, h: 1, dp: 'b'}, d: {tag: 9, h: 4, z: 'gb'}, e: {h: 1}, f: {h: 5, st: 'fertig', d: tag(-3)}}), 'gefuege');
    const lies = () => t.p.evaluate(() => { Linsen.schuettle(0.6); const e = Linsen.O.e, M = Linsen.O.m; return {satz: e.satz, notiz: e.notiz, lose: (e.lose || []).map(i => M.p[i].id).sort().join(), kn: e.knoepfe.map(k => k.text)} });
    const orte = () => t.p.evaluate(() => Linsen.O.m.p.map(p => [p.x, p.y])),
      vor = await orte();
    let q = await lies();
    ok('d and e fall out', q.lose === 'd,e', q);
    ok('sentence with the numbers', q.satz === '2 of 5 open steps hang on nothing (5 h) and fall out. The longest chain stays: 3 steps, 6 h, done on 17 Sep 2027 at the earliest.', q.satz);
    ok('one of them has no day', q.notiz.startsWith('1 step of them has neither a deadline nor a planned day'), q.notiz);
    ok('buttons', q.kn.join() === 'Start the chain today,Open first link', q.kn);
    await t.p.clock.runFor(200);
    ok('beads lie in a heap per area at the bottom, below the chain', await t.p.evaluate(() => { const M = Linsen.O.m, o = id => M.p.find(p => p.id === id), H = Linsen.O.e.haufen; return H.da.length === 2 && ['d', 'e'].every(id => o(id).y > H.bo - H.hoch - 20) && ['a', 'b', 'c'].every(id => o(id).y < o('d').y - 20) }));
    await t.p.evaluate(() => Linsen.beruhige());
    await t.p.clock.runFor(400);
    ok('afterwards everything is back in its place', (await orte()).every(([x, y], i) => Math.hypot(x - vor[i][0], y - vor[i][1]) < 1.5) && (await t.p.evaluate(() => !Linsen.O.e)));
    await t.c.close();
    /* Everything linked, and nothing linked */
    t = await auf(hand({a: {h: 2}, b: {h: 3, dp: 'a'}}), 'gefuege');
    q = await lies();
    ok('nothing falls out', q.satz.startsWith('Nothing falls out: all 2 open steps are linked. The longest chain stays: 2 steps, 5 h'), q.satz);
    await t.c.close();
    t = await auf(hand({a: {h: 2}, b: {h: 3}}), 'gefuege');
    q = await lies();
    ok('everything falls out', q.satz === 'All 2 open steps hang on nothing (5 h) and fall out. No chain is left.' && q.kn.join() === 'Open the largest one', q);
    await t.c.close();
  },
  wurf: async () => {
    /* x: 1 h, 3 days before its deadline, never postponed. y: 4 h, on the day of its deadline, postponed once.
       Three steps went wrong: 4, 4 and 6 h (median 4), all three postponed. n is open, in the same area and of similar size. */
    const S = {x: {tag: -7, d: tag(-10), st: 'fertig', h: 1}, y: {tag: -30, d: tag(-30), st: 'fertig', h: 4, vs: 1, z: 'gb'}, w1: {tag: -20, d: tag(-15), st: 'fertig', h: 4, vs: 1}, w2: {tag: -40, d: tag(-31), st: 'fertig', h: 4, vs: 2}, w3: {tag: -60, d: tag(-50), st: 'fertig', h: 6, vs: 1}, n: {tag: 5, h: 1.5}, m: {tag: 2, h: 9}};
    let t = await auf(hand(S, {fn: {verschoben: 1}}), 'chronik');
    const lies = () => t.p.evaluate(() => { Linsen.schuettle(0.6); const e = Linsen.O.e; return {id: e.id, titel: e.titel, satz: e.satz, notiz: e.notiz, kn: e.knoepfe.map(k => k.text)} });
    let q = await lies();
    ok('throws up the clearest success', q.id === 'x' && q.titel === '1 of 2 that went well', q);
    ok('day and what was different', q.satz === '“Step x”, done on 5 Sep 2027, 3 days before the deadline. It had 1\u00a0h of work, those that went wrong 4\u00a0h. It was never postponed, 3 of the 3 that went wrong were.', q.satz);
    ok('finds a similar open step', q.notiz === 'Similar and open now: “Step n”, 1.5\u00a0h left, due 20 Sep 2027.' && q.kn[0] === 'Open a similar step', q);
    q = await lies();
    ok('second shake: the next one, without invented differences', q.id === 'y' && q.satz.includes('on the day of its deadline. Otherwise it does not stand out'), q);
    ok('then from the front', (await lies()).id === 'x');
    await t.c.close();
    /* Nothing went well: no invented praise, the example only on request */
    delete S.x;
    delete S.y;
    t = await auf(hand(S), 'chronik');
    q = await lies();
    ok('nothing to throw up', q.titel === 'Nothing to throw up yet' && q.satz.startsWith('No step was completed on time between') && q.kn.join() === 'View the example', q);
    await t.p.evaluate(() => document.querySelector('.lt-antwort .b').click());
    await t.p.clock.runFor(400);
    q = await lies();
    ok('the example says that it is invented', q.satz.startsWith('Invented example: “'), q.satz);
    ok('and saves nothing', (await t.p.evaluate(() => P.undo.length)) === 0);
    await t.c.close();
  },
  plan: async () => {
    /* A shake never changes the plan: all lenses, three strengths, slider, with motion running */
    const t = await auf(R(160), null, {mv: true}),
      p = t.p,
      stand = () => p.evaluate(() => JSON.stringify([P.items(), localStorage.getItem('kairos2-daten'), P.undo.length]));
    const vor = await stand();
    for (const id of ['bruch', 'wasser', 'visier', 'gefuege', 'chronik']) {
      await p.evaluate(id => Linsen.auf(id), id);
      await p.clock.runFor(1500);
      for (const k of [0.2, 0.6, 1]) {
        await p.evaluate(k => Linsen.schuettle(k), k);
        await p.clock.runFor(700);
        ok(id + ' ' + k + ': the picture moves', await p.evaluate(() => !!Linsen.O.e && !Linsen.O.e.fertig));
        await p.clock.runFor(2200);
        const e = await p.evaluate(() => ({f: Linsen.O.e?.fertig, s: document.querySelector('#linsenTafel .lt-antwort .lt-satz')?.textContent, b: document.querySelectorAll('#linsenTafel .lt-antwort .b.pri').length, m: Linsen.O.m.fehler}));
        ok(id + ' ' + k + ': ends in a sentence with numbers and one main button', e.f && /\d/.test(e.s) && e.b === 1 && !e.m, e);
      }
      if (id === 'bruch') {
        await p.evaluate(() => { const r = document.querySelector('[data-inp="linse.regler"]'); r.value = 1; r.dispatchEvent(new Event('input', {bubbles: true})) });
        ok('slider: one week', (await p.evaluate(() => document.querySelector('.lt-antwort .lt-satz').textContent)).startsWith('If nothing gets done for a week'));
      }
    }
    ok('the plan is untouched', vor === (await stand()));
    await t.c.close();
  },
  uebernahme: async () => {
    /* a 8 h until day 7 and b 4 h until day 17, see “pegel”: a begins today, b on day 8 */
    const t = await auf(hand({a: {tag: 7, h: 8}, b: {tag: 17, h: 4, z: 'gb'}}), 'wasser'),
      p = t.p;
    await p.evaluate(() => Linsen.schuettle(0.6));
    const satz = await p.evaluate(() => Linsen.O.e.satz);
    ok('before and after', satz === '8\u00a0h are due in the week of 20 Sep. Spread evenly, no week needs more than 5\u00a0h, at most 50\u00a0% of your free hours, and every deadline holds.', satz);
    await p.evaluate(() => [...document.querySelectorAll('.lt-antwort .b')].find(b => b.textContent === 'Take over as dates').click());
    await p.clock.runFor(300);
    const pd = () => p.evaluate(() => ['a', 'b'].map(i => P.it(i).pd || '').join());
    ok('“Take over as dates”: a today, b on day 8', (await pd()) === H + ',' + tag(8), await pd());
    ok('deadlines stay', (await p.evaluate(() => ['a', 'b'].map(i => P.it(i).e).join())) === tag(7) + ',' + tag(17));
    await p.evaluate(() => P.doUndo());
    ok('one step back takes both away', (await pd()) === ',', await pd());
    await t.c.close();
  },
  blatt: async () => {
    /* Upright: areas, canvas, sheet, one row of lenses, one row of time. Everything on one screen, nothing scrolls. */
    const t = await auf(R(160), 'gefuege'),
      p = t.p,
      mass = () => p.evaluate(() => { const r = s => { const e = document.querySelector(s)?.getBoundingClientRect(); return e && [e.left, e.top, e.right, e.bottom].map(Math.round) }, alle = s => [...document.querySelectorAll(s)].map(e => e.getBoundingClientRect()).filter(e => e.width).map(e => [Math.round(e.top), Math.round(e.height), Math.round(e.width)]); return {c: r('#linse'), b: r('#linsenTafel'), s: r('#linsenTafel .lt-satz'), l: alle('#male [data-linse]'), z: alle('#theatre [data-days]'), k: r('#linsenTafel .bw-knopf'), kopf: alle('#lageZ').length} });
    for (const [w, h] of [[360, 740], [412, 867], [430, 932]]) {
      await p.setViewportSize({width: w, height: h});
      /* The page hears of the new size in real time, the clock here is a set one: give both a chance in turn */
      for (let i = 0; i < 8; i++) {
        await p.waitForTimeout(40);
        await p.clock.runFor(100);
      }
      const m = await mass();
      ok(w + ': five lenses in one row, at least 48 high', m.l.length === 5 && new Set(m.l.map(q => q[0])).size === 1 && m.l.every(q => q[1] >= 48 && q[2] >= 60), m.l);
      ok(w + ': time in one row', m.z.length > 3 && new Set(m.z.map(q => q[0])).size === 1, m.z);
      ok(w + ': the sheet ends above the lenses, the sentence is visible', m.b[3] <= m.l[0][0] + 1 && m.s[3] <= m.b[3] + 1, m);
      ok(w + ': the canvas keeps at least half of the height', m.b[1] - m.c[1] > h * 0.5, m);
      ok(w + ': shake button in the head of the sheet', m.k && m.k[3] - m.k[1] >= 40, m.k);
      ok(w + ': the head of the map is not in the way', !m.kopf);
      ok(w + ': no overflow', (await t.ueber()) <= 0);
    }
    await p.setViewportSize({width: 412, height: 867});
    await p.clock.runFor(500);
    /* The one-time hint stands in the sheet, not on top of the lenses. The next shake takes it away. */
    const frei = await mass();
    await p.evaluate(() => Linsen.tipp('Shake the phone: Shows which steps hang on nothing.'));
    await p.clock.runFor(400);
    const tp = await p.evaluate(() => { const r = document.querySelector('.lt-tipp').getBoundingClientRect(), b = document.querySelector('#linsenTafel').getBoundingClientRect(); return [r.bottom, b.bottom, b.top] });
    ok('hint visible in the sheet, which grows for it', tp[0] <= tp[1] + 1 && tp[2] < frei.b[1] - 30, [tp, frei.b]);
    await p.evaluate(() => { Linsen.schuettle(0.6); Linsen.beruhige() });
    await p.clock.runFor(400);
    ok('hint gone after a shake', await p.evaluate(() => !document.querySelector('.lt-tipp')));
    /* A chosen point goes to the middle of what the sheet leaves free, the sheet to its entry */
    for (const id of ['visier', 'gefuege', 'bruch']) {
      await p.evaluate(id => Linsen.auf(id), id);
      await p.clock.runFor(400);
      await p.evaluate(() => { const O = Linsen.O; Linsen.waehle(O.folge.filter(id => O.m.punkte.some(p => p.id === id))[2]) });
      await p.clock.runFor(900);
      const q = await p.evaluate(() => { const O = Linsen.O, z = O.m.punkte.find(p => p.id === O.wahl), b = document.querySelector('#linsenTafel').getBoundingClientRect(), c = document.querySelector('#linse').getBoundingClientRect(), e = document.querySelector('#linsenTafel .lt-z.an')?.getBoundingClientRect(); return {y: z && z.y + O.sy, mitte: (b.top - c.top) / 2, e: e && [e.top - b.top, b.bottom - e.top]} });
      ok(id + ': chosen point in the middle of the free canvas', Math.abs(q.y - q.mitte) < 6, q);
      ok(id + ': its entry is visible in the sheet', q.e && q.e[0] >= 0 && q.e[1] > 60, q);
    }
    /* Swiping sideways on the head of the sheet changes the lens */
    await p.evaluate(() => Linsen.auf('visier'));
    await p.clock.runFor(400);
    const cdp = await t.c.newCDPSession(p),
      k = await p.evaluate(() => { const r = document.querySelector('#linsenTafel .lt-kopf h2').getBoundingClientRect(); return [r.left + 20, r.top + 8] });
    const wisch = async r => {
      const x = i => k[0] + (r > 0 ? 120 - i * 20 : i * 20);
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: x(0), y: k[1]}]});
      for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: x(i), y: k[1]}]}); await p.clock.runFor(20) }
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
      await p.clock.runFor(500);
      return p.evaluate(() => Linsen.offen.id);
    };
    ok('swipe to the left: next lens', (await wisch(1)) === 'gefuege');
    ok('swipe to the right: back', (await wisch(-1)) === 'visier');
    await t.c.close();
    /* Sideways: panel at the side, nothing overflows */
    const q = await auf(R(160), 'visier', {w: 867, h: 412});
    await q.p.evaluate(() => Linsen.schuettle(0.6));
    await q.p.clock.runFor(300);
    const m = await q.p.evaluate(() => { const c = document.querySelector('#linse').getBoundingClientRect(), b = document.querySelector('#linsenTafel').getBoundingClientRect(); return [Linsen.O.b.w, b.left - c.left, b.right, document.querySelector('.lt-antwort .b.pri').getBoundingClientRect().bottom] });
    ok('sideways: panel beside the canvas, main button visible', Math.abs(m[0] - m[1]) < 3 && m[0] > 430 && m[2] <= 868 && m[3] < 412 && (await q.ueber()) <= 0, m);
    await q.c.close();
  },
  worte: async () => {
    /* Every text on the canvas: at least 11 px, none on top of another, none cut off. At rest, with a choice, after a shake. */
    for (const [w, h, look, n] of [[360, 740, 'arkan', 160], [412, 867, 'nacht', 300], [867, 412, 'stadt', 160]]) {
      const t = await auf(R(n), null, {w, h, look}),
        p = t.p;
      await p.evaluate(() => {
        window.WORTE = [];
        const C = CanvasRenderingContext2D.prototype, f = C.fillText;
        C.fillText = function (t, x, y, ...r) {
          const c = this.canvas, s = document.getElementById('linse');
          if (window.WAN && (c === s || c.width === s.width)) {
            const m = this.getTransform(), q = this.measureText(t), D = s.width / s.clientWidth, px = (parseFloat(this.font.match(/([\d.]+)px/)[1]) * Math.hypot(m.b, m.d)) / D,
              E = [[-q.actualBoundingBoxLeft, -q.actualBoundingBoxAscent], [q.actualBoundingBoxRight, -q.actualBoundingBoxAscent], [-q.actualBoundingBoxLeft, q.actualBoundingBoxDescent], [q.actualBoundingBoxRight, q.actualBoundingBoxDescent]].map(([a, b]) => [(m.a * (x + a) + m.c * (y + b) + m.e) / D, (m.b * (x + a) + m.d * (y + b) + m.f) / D]),
              X = E.map(q => q[0]), Y = E.map(q => q[1]);
            window.WORTE.push({t: String(t), px, a: this.globalAlpha, b: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], dreh: Math.abs(m.b) > 0.01});
          }
          return f.call(this, t, x, y, ...r);
        };
      });
      for (const id of ['bruch', 'wasser', 'visier', 'gefuege', 'chronik']) {
        await p.evaluate(id => Linsen.auf(id), id);
        await p.clock.runFor(700);
        for (const m of ['rest', 'choice', 'shake']) {
          await p.evaluate(m => { const O = Linsen.O; if (m === 'choice') Linsen.waehle(O.folge[Math.min(3, O.folge.length - 1)]); if (m === 'shake') { if (O.wahl) Linsen.waehle(O.wahl); Linsen.schuettle(0.6) } }, m);
          await p.clock.runFor(500);
          /* Lenses keep finished layers. Building the picture again makes them write every text again. */
          await p.evaluate(() => { const O = Linsen.O; window.WORTE.length = 0; window.WAN = true; if (O.m.kb !== undefined) O.m.kb = ''; O.offen.baue(O.m, O.b, O.k); O.dreck = true; Linsen.finger(1, 0, 0, 100, 100) });
          await p.clock.runFor(200);
          const r = await p.evaluate(() => {
            window.WAN = false;
            const O = Linsen.O, u = O.bogen && O.bl && O.b.w === O.b.W ? O.b.H - O.bl : O.b.h, s = new Map(), r = [];
            for (const w of window.WORTE) if (w.a > 0.12 && w.t.trim()) s.set(w.t + Math.round(w.b[0]) + ',' + Math.round(w.b[1]), w);
            const L = [...s.values()].filter(w => w.b[1] < u && w.b[3] > 0);
            for (const w of L) { if (w.px < 10.95) r.push('small ' + w.px.toFixed(1) + ' ' + w.t); if (w.t.length > 1 && (w.b[0] < -1 || w.b[2] > O.b.w + 1 || w.b[1] < -1)) r.push('cut off ' + w.t) }
            for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if ((a.t === b.t && Math.abs(a.b[0] - b.b[0]) < 2) || (a.t.length < 2 && b.t.length < 2)) continue; const x = Math.min(a.b[2], b.b[2]) - Math.max(a.b[0], b.b[0]), y = Math.min(a.b[3], b.b[3]) - Math.max(a.b[1], b.b[1]); if (x > 1.5 && y > 1.5 && ((!a.dreh && !b.dreh) || (x > 4 && y > 4))) r.push('“' + a.t + '” on “' + b.t + '”') }
            O.fest = null;
            return [L.length, ...new Set(r)];
          });
          ok(`${w} ${look} ${id}, ${m}: labels`, r.length === 1 && r[0] > 1, r);
        }
      }
      await t.c.close();
    }
  },
  ruhe: async () => {
    /* Motion off: the answer stands at once and the picture does not run on */
    const t = await auf(R(160), 'bruch'),
      p = t.p;
    for (const id of ['bruch', 'wasser', 'visier', 'gefuege', 'chronik']) {
      await p.evaluate(id => Linsen.auf(id), id);
      await p.clock.runFor(400);
      await p.evaluate(() => { window.N = 0; const l = Linsen.O.offen, m = l.male; l.male = (...a) => { window.N++; return m(...a) }; Linsen.schuettle(0.6) });
      ok(id + ': answer without waiting', await p.evaluate(() => Linsen.O.e.fertig && !!document.querySelector('.lt-antwort')));
      await p.clock.runFor(600);
      const a = await p.evaluate(() => window.N);
      await p.clock.runFor(1500);
      ok(id + ': the picture rests', a > 0 && a < 8 && (await p.evaluate(() => window.N)) === a, a);
    }
    await t.c.close();
    /* Without a plan nothing falls over */
    const l = await auf('leer', null);
    for (const id of ['bruch', 'wasser', 'visier', 'gefuege', 'chronik']) {
      await l.p.evaluate(id => { Linsen.auf(id); Linsen.schuettle(0.6); Linsen.schuettle(1) }, id);
      await l.p.clock.runFor(500);
      ok('empty plan, ' + id, await l.p.evaluate(() => !Linsen.O.m.fehler && document.querySelector('#linsenTafel .lt-satz').textContent.length > 10));
    }
    await l.c.close();
  },
  schalter: async () => {
    /* Phone: the button is there although nobody shakes, “Shake” off takes it away. Steering by tilting only on request. */
    let t = await auf(R(80), 'visier', {mv: true}),
      p = t.p;
    const kn = () => p.evaluate(() => !!document.querySelector('#linsenTafel .bw-knopf'));
    ok('shake button', await kn());
    await p.evaluate(() => document.querySelector('#linsenTafel .bw-knopf').click());
    await p.clock.runFor(2500);
    ok('the button does what the hand does', await p.evaluate(() => Linsen.O.e?.fertig && Linsen.O.e.titel.startsWith('Target 1')));
    ok('steering by tilting is off at first', await p.evaluate(() => !!P.FN.zielneigen && !P.on('zielneigen')));
    await p.evaluate(() => Linsen.beruhige());
    await p.clock.runFor(1500);
    /* A small tilt lies in the dead zone, a real one moves the sight */
    const lenke = async n => {
      await p.evaluate(n => { const m = P.mod.motion; if (!window.NG) P.mod.motion = new Proxy(m, {get: (z, k) => (k === 'neigung' ? window.NG : z[k])}); window.NG = n; window.C0 = Linsen.O.m.c.slice(); Linsen.O.neigt = performance.now() + 900; Linsen.O.dreck = true }, n);
      await p.clock.runFor(800);
      return p.evaluate(() => Math.hypot(Linsen.O.m.c[0] - window.C0[0], Linsen.O.m.c[1] - window.C0[1]));
    };
    let c = await lenke({x: 0.6, y: 0});
    ok('off: tilting does not steer', c < 0.01, c);
    await p.evaluate(() => { P.setFn({zielneigen: true}); Linsen.auf('visier') });
    await p.clock.runFor(1500);
    c = await lenke({x: 0.1, y: 0.1});
    ok('on: dead zone', c < 0.01, c);
    c = await lenke({x: 0.6, y: 0});
    ok('on: tilting steers', c > 0.02, c);
    await p.evaluate(() => { P.setFn({schuetteln: false}); Linsen.auf('visier') });
    await p.clock.runFor(300);
    ok('“Shake” off: no button', !(await kn()));
    await t.c.close();
    /* Computer: a quiet button in the row, can be turned off. No sheet, no steering. */
    t = await auf(R(80), 'bruch', {w: 1440, h: 900, touch: false});
    p = t.p;
    ok('computer: button “Earthquake”', (await p.evaluate(() => document.querySelector('#linsenTafel .lt-stoss')?.textContent)) === 'Earthquake');
    ok('computer: no steering by tilting', await p.evaluate(() => !P.FN.zielneigen && !!P.FN.linsenprobe));
    await p.click('#linsenTafel .lt-stoss');
    await p.clock.runFor(300);
    ok('computer: answer', await p.evaluate(() => /^(If nothing gets done for 2 weeks|Your plan withstands 2 lost weeks)/.test(document.querySelector('.lt-antwort .lt-satz').textContent)));
    await p.evaluate(() => { Linsen.beruhige(); P.setFn({linsenprobe: false}) });
    await p.clock.runFor(200);
    await p.evaluate(() => Linsen.auf('wasser'));
    await p.clock.runFor(300);
    ok('computer: off means off', !(await p.evaluate(() => !!document.querySelector('#linsenTafel .lt-stoss'))));
    await t.c.close();
  },
  ersatz: async () => {
    /* A lens of one's own with the id of a built-in one replaces it, together with its shake (docs/architecture.md). */
    for (const id of ['bruch', 'wasser', 'visier', 'gefuege', 'chronik']) {
      const t = await auf(R(40)),
        r = await t.p.evaluate(async id => {
          Linsen.dazu({id, name: 'Plain', frage: 'What now?', koerper: 'wuerfel', farbe: 'a', rechne: () => ({punkte: []}), male() {}, tafel: () => ({satz: 'Plain sentence.'})});
          Linsen.auf(id);
          await new Promise(r => setTimeout(r, 0));
          return {fehler: !!Linsen.O.m.fehler, satz: document.querySelector('#linsenTafel .lt-satz').textContent, knopf: !!document.querySelector('#linsenTafel .bw-knopf'), hier: P.mod.motion.hier()?.ort || null};
        }, id);
      ok(id + ' replaced: the new lens opens, without the old shake', !r.fehler && r.satz === 'Plain sentence.' && !r.knopf && !r.hier, r);
      await t.c.close();
    }
    /* From one built-in lens to the next, each has its own shake */
    const t = await auf(R(40)),
      r = await t.p.evaluate(async () => {
        const w = [];
        for (const id of ['bruch', 'visier', 'wasser', 'visier', 'gefuege', 'visier', 'chronik', 'visier']) {
          Linsen.auf(id);
          await new Promise(r => setTimeout(r, 0));
          w.push(!Linsen.O.m.fehler && P.mod.motion.hier()?.ort === 'linse:' + id && !!document.querySelector('#linsenTafel .bw-knopf'));
        }
        return w;
      });
    ok('switching between the lenses: every shake belongs to its lens', r.length === 8 && r.every(Boolean), r);
    await t.c.close();
  },
  tempo: async () => {
    /* 300 steps, phone: one picture in the middle of a shake, and the calculation of the answer. The processor of a phone is 4 to 6 times slower. */
    const t = await auf(R(300), null, {mv: true, dsf: 2, uhr: false, jetzt: null}),
      p = t.p;
    for (const id of ['bruch', 'wasser', 'visier', 'gefuege', 'chronik']) {
      await p.evaluate(id => Linsen.auf(id), id);
      await p.waitForTimeout(1500);
      const m = await p.evaluate(async () => {
        const l = Linsen.O.offen, m = l.male, B = [];
        l.male = (...a) => { const t = performance.now(); m(...a); B.push(performance.now() - t) };
        const t = performance.now();
        Linsen.schuettle(0.6);
        const a = performance.now() - t;
        await new Promise(r => setTimeout(r, 1700));
        l.male = m;
        B.sort((a, b) => a - b);
        return {a, m: B[B.length >> 1], n: B.length};
      });
      console.log(`${id}: answer ${m.a.toFixed(0)} ms, picture ${m.m.toFixed(1)} ms, ${m.n} pictures in 1.7 s`);
      ok(id + ': picture in a shake below 8 ms, answer below 120 ms', m.m < 8 && m.a < 120, m);
    }
    await t.c.close();
  },
});
