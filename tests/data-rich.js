/* Invented plan from data.js, plus metrics, daily values, journal and more, so that every view has something to show. reich(220) → {items,x,cap} */
const D = require('./data');
const add = D.add,
  H = D.HEUTE;
module.exports = (n = 220) => {
  const p = D.plan({n}),
    x = p.x;
  const M = [
    ['ma', 'Drink water', 'd', 'n', 8, 'glasses', 'leben'],
    ['mb', 'Practice vocabulary', 'd', 'min', 20, '', 'studium'],
    ['mc', 'Stretching', 'd', 'ja', 1, '', 'leben'],
    ['md', 'Running', 'w', 'n', 3, 'times', 'leben'],
    ['me', 'Writing time', 'w', 'min', 240, '', 'projekt'],
    ['mf', 'Read pages', 'm', 'n', 200, 'pages', 'studium'],
    ['mg', 'Savings', 'g', 'n', 3000, '€', 'geld'],
  ];
  M.forEach(([id, t, per, ty, so, un, b], i) => {
    x['m/' + id] = {t, per, ty, so, un, b, ord: i * 10, s: add(H, -200)};
  });
  x['m/mg'].e = add(H, 200);
  for (let d = -120; d <= 0; d++) {
    const t = add(H, d),
      mo = t.slice(0, 7),
      tag = t.slice(8),
      w = ((((d * 7919) % 101) + 101) % 101) / 101;
    const s = (id, v) => {
      (x['l/' + id + '/' + mo] = x['l/' + id + '/' + mo] || {})[tag] = v;
    };
    s('ma', d === 0 ? 5 : Math.round(3 + w * 6));
    if (w > 0.25) s('mb', Math.round(8 + w * 22));
    if (w > 0.35) s('mc', 1);
    if (d % 3 === 0) s('md', 1);
    if (w > 0.4) s('me', Math.round(w * 80));
    s('mf', Math.round(w * 12));
    if (d % 7 === 0) s('mg', Math.round(40 + w * 120));
    if (d % 2 === 0)
      x['j/' + t] = {
        t: 'Quiet day. Two things got done, one is left over.',
        s: 1 + Math.round(w * 4),
        e: 1 + Math.round((1 - w) * 4),
      };
  }
  const ids = Object.entries(p.items)
    .filter(([k, v]) => k[0] === 's' && v.st === 'offen' && v.e >= H)
    .sort((a, b) => (a[1].e < b[1].e ? -1 : 1))
    .map(e => e[0]);
  x['h/' + H] = {top: ids.slice(0, 3).join(' '), fr: ids[3], st: 1, en: '3'};
  ids.slice(0, 6).forEach((i, k) => {
    p.items[i].pd = add(H, k % 4);
    if (k < 4) p.items[i].pz = ['09:00', '11:00', '14:30', '16:00'][k];
  });
  const G = Object.keys(p.items).filter(k => k[0] === 'g');
  G.forEach((g, i) => {
    x['z/' + g] = {[add(H, -60)]: 4 + (i % 5), [add(H, -30)]: 5 + (i % 4), [add(H, -3)]: 3 + (i % 6)};
    p.items[g].warum = 'Because it matters to me.';
  });
  x['z/bereiche/' + add(H, -90)] = {beruf: 6, studium: 5, sicht: 3, geld: 4, projekt: 7, leben: 6};
  x['z/bereiche/' + add(H, -5)] = {beruf: 7, studium: 6, sicht: 4, geld: 5, projekt: 6, leben: 8};
  x['w/w1'] = {t: 'New book', p: 120, ord: 10};
  x['w/w2'] = {t: 'Movie night', p: 60, ord: 20};
  x['j/brief-a1'] = {am: add(H, -300), auf: add(H, -10), ti: 'Halftime', t: 'How far have you come?'};
  x['s/s1'] = {t: 'More time', std: 18, d: H};
  x['b/b1'] = {
    t: 'Summer snapshot',
    d: add(H, -60),
    v: JSON.stringify(
      Object.entries(p.items)
        .filter(([i, v], n) => i[0] !== 's' || n < 170)
        .map(([i, v]) => {
          let w = i;
          while (p.items[w]?.p && p.items[p.items[w].p]) w = p.items[w].p;
          const k = Object.keys(p.items)
            .filter(q => !p.items[q].p)
            .indexOf(w);
          return [i, '', v.e ? add(v.e, (k % 5) * 21 - 42) : ''];
        }),
    ),
  };
  x['e/e1'] = {
    t: 'Which course first',
    op: JSON.stringify(['Statistics', 'Language']),
    kr: JSON.stringify([
      ['Benefit', 5],
      ['Effort', 3],
    ]),
    pu: JSON.stringify([
      [8, 5],
      [6, 7],
    ]),
    ord: 10,
    d: H,
  };
  return p;
};
