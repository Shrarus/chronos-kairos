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
const auf = (plan, linse, o = {}) => T.auf({jetzt: J, plan, linse, mv: false, ...klein, ...o});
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
});
