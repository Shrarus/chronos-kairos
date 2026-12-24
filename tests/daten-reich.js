/* Erfundener Plan aus daten.js, dazu Messziele, Tageswerte, Tagebuch und mehr, damit jede Ansicht etwas zeigt. reich(220) → {items,x,cap} */
const D = require('./daten');
const add = D.add,
  H = D.HEUTE;
module.exports = (n = 220) => {
  const p = D.plan({n}),
    x = p.x;
  const M = [
    ['ma', 'Wasser trinken', 'd', 'n', 8, 'Gläser', 'leben'],
    ['mb', 'Vokabeln üben', 'd', 'min', 20, '', 'studium'],
    ['mc', 'Dehnen', 'd', 'ja', 1, '', 'leben'],
    ['md', 'Laufen', 'w', 'n', 3, 'mal', 'leben'],
    ['me', 'Schreibzeit', 'w', 'min', 240, '', 'projekt'],
    ['mf', 'Seiten lesen', 'm', 'n', 200, 'Seiten', 'studium'],
    ['mg', 'Rücklage', 'g', 'n', 3000, '€', 'geld'],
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
        t: 'Ruhiger Tag. Zwei Dinge sind fertig geworden, eines bleibt liegen.',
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
    p.items[g].warum = 'Weil es mir wichtig ist.';
  });
  x['z/bereiche/' + add(H, -90)] = {beruf: 6, studium: 5, sicht: 3, geld: 4, projekt: 7, leben: 6};
  x['z/bereiche/' + add(H, -5)] = {beruf: 7, studium: 6, sicht: 4, geld: 5, projekt: 6, leben: 8};
  x['w/w1'] = {t: 'Neues Buch', p: 120, ord: 10};
  x['w/w2'] = {t: 'Kinoabend', p: 60, ord: 20};
  x['j/brief-a1'] = {am: add(H, -300), auf: add(H, -10), ti: 'Halbzeit', t: 'Wie weit bist du gekommen?'};
  x['s/s1'] = {t: 'Mehr Zeit', std: 18, d: H};
  x['b/b1'] = {
    t: 'Planstand Sommer',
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
    t: 'Welcher Kurs zuerst',
    op: JSON.stringify(['Statistik', 'Sprache']),
    kr: JSON.stringify([
      ['Nutzen', 5],
      ['Aufwand', 3],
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
