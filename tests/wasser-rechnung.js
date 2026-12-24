/* Rechnung der Linse „Ressourcen“ ohne Seite: Hand-Pläne mit bekannter Lösung und Zufallspläne gegen einen größten Fluss */
const fs = require('fs'),
  path = require('path'),
  q = f => fs.readFileSync(path.join(__dirname, '../js/' + f), 'utf8');
const Mathe = new Function(q('mathe.js') + ';return Mathe')(),
  src = q('linse-wasser.js').split('/*@@bild@@*/')[0];
const W = new Function('Mathe', 'P', 'Look', 'Muster', 'Linsen', src.replace(/\nLinsen\.dazu[\s\S]*$/, '') + ';return Wasser')(
  Mathe,
  {fN: n => String(n)},
  {},
  {},
  {},
);
let gut = 0,
  schlecht = 0;
const ok = (n, w, z = '') => {
    if (w) gut++;
    else {
      schlecht++;
      console.log('FEHLER', n, JSON.stringify(z));
    }
  },
  nah = (a, b) => Math.abs(a - b) < 1e-4,
  sum = l => Array.from(l).reduce((a, b) => a + b, 0);
function pruef(n, L, kap, v) {
  const je = new Float64Array(kap.length),
    t = new Float64Array(L.length);
  for (const [i, d, h, a] of v.fluss) {
    je[d] += h;
    t[i] += h;
    ok(n + ': Menge positiv', h > 0);
    if (a === 'p') ok(n + ': im Fenster', d <= L[i].t && d >= (L[i].r || 0), [i, d, L[i]]);
    if (a === 's') ok(n + ': danach', d > L[i].t);
  }
  ok(
    n + ': nie über Vorrat',
    je.every((x, d) => x <= kap[d] + 1e-5),
  );
  ok(
    n + ': nie über Bedarf',
    t.every((x, i) => x <= L[i].h + 1e-5),
  );
  ok(n + ': Bilanz', nah(sum(je) + sum(v.frei), sum(kap)));
  ok(
    n + ': Aufgabe = geflossen + offen',
    t.every((x, i) => nah(x + v.offen[i], L[i].h)),
    [...t],
  );
}
const tag = (n, c) => Array(n).fill(c);
{
  const L = [
      {h: 4, t: 3},
      {h: 3, t: 6},
    ],
    k = tag(10, 2),
    v = W.verteile(L, k);
  pruef('genug', L, k, v);
  ok('genug: nichts fehlt', sum(v.fehlt) === 0);
  ok(
    'genug: so spät wie möglich',
    v.fluss
      .filter(f => f[0] === 0)
      .map(f => f[1])
      .sort()
      .join() === '2,3' &&
      v.fluss
        .filter(f => f[0] === 1)
        .map(f => f[1])
        .sort()
        .join() === '5,6',
    v.fluss,
  );
  ok('genug: Rest vorn frei', v.frei[0] === 2 && v.frei[1] === 2);
}
{
  const L = [{h: 8, t: 3}],
    k = tag(6, 2),
    v = W.verteile(L, k);
  pruef('genau', L, k, v);
  ok('genau genug', v.fehlt[0] === 0 && sum(v.frei) === 4);
}
{
  const L = [{h: 13, t: 3}],
    k = tag(10, 2),
    v = W.verteile(L, k);
  pruef('knapp', L, k, v);
  ok('knapp um 5', nah(v.fehlt[0], 5));
  ok('nachgeholt am Tag 6', v.fertig[0] === 6, v.fertig);
}
{
  const L = [
      {h: 6, t: 2, rang: 1},
      {h: 6, t: 2, rang: 9},
    ],
    k = tag(9, 2),
    v = W.verteile(L, k);
  pruef('Streit', L, k, v);
  ok('Streit: höherer Rang trinkt', v.fehlt[1] === 0 && nah(v.fehlt[0], 6), [...v.fehlt]);
}
{
  const L = [
      {h: 6, t: 2},
      {h: 4, t: 4},
    ],
    k = tag(9, 2),
    v = W.verteile(L, k);
  ok('zwei Fristen gehen genau auf', sum(v.fehlt) === 0);
  const L2 = [
      {h: 6, t: 2},
      {h: 6, t: 4},
    ],
    v2 = W.verteile(L2, k);
  pruef('zwei', L2, k, v2);
  ok('zwei Fristen: 2 fehlen der späteren', v2.fehlt[0] === 0 && nah(v2.fehlt[1], 2));
}
{
  const L = [
      {h: 5, t: -4},
      {h: 4, t: 3},
    ],
    k = tag(8, 2),
    v = W.verteile(L, k);
  pruef('vorbei', L, k, v);
  ok('Vorbei trinkt zuerst, dann fehlt 1', nah(v.fehlt[1], 1) && v.fehlt[0] === 0 && v.fertig[0] === 2, [...v.fehlt]);
}
{
  const L = [
      {h: 5, t: -4},
      {h: 4, t: 3},
    ],
    k = tag(8, 0),
    v = W.verteile(L, k);
  pruef('nichts frei', L, k, v);
  ok('Vorrat 0: alles offen', v.offen[0] === 5 && v.offen[1] === 4 && v.fertig[0] === null && !v.fluss.length);
}
{
  const L = [
      {h: 4, t: 5, r: 4},
      {h: 6, t: 5},
    ],
    k = tag(8, 2),
    v = W.verteile(L, k);
  pruef('Beginn', L, k, v);
  ok('Beginn: passt beides', sum(v.fehlt) === 0, [...v.fehlt]);
  const L2 = [{h: 6, t: 5, r: 4}],
    v2 = W.verteile(L2, k);
  ok('Beginn: Fenster zu klein', nah(v2.fehlt[0], 2));
}
ok('leer', W.verteile([], [1, 2]).frei[1] === 2);
ok('ohne Tage', W.verteile([{h: 2, t: 3}], []).offen[0] === 2);
/* Zufall gegen Edmonds-Karp: Mit keiner Reihenfolge fehlt weniger */
function fluss(L, kap) {
  const n = L.length,
    H = kap.length,
    N = n + H + 2,
    C = Array.from({length: N}, () => new Float64Array(N));
  L.forEach((a, i) => {
    C[N - 2][i] = a.h;
    for (let d = a.r || 0; d <= a.t && d < H; d++) C[i][n + d] = 1e9;
  });
  for (let d = 0; d < H; d++) C[n + d][N - 1] = kap[d];
  let F = 0;
  for (;;) {
    const v = Array(N).fill(-1),
      Q = [N - 2];
    v[N - 2] = N - 2;
    while (Q.length && v[N - 1] < 0) {
      const u = Q.shift();
      for (let w = 0; w < N; w++)
        if (v[w] < 0 && C[u][w] > 1e-9) {
          v[w] = u;
          Q.push(w);
        }
    }
    if (v[N - 1] < 0) return F;
    let q = 1 / 0;
    for (let w = N - 1; w !== N - 2; w = v[w]) q = Math.min(q, C[v[w]][w]);
    for (let w = N - 1; w !== N - 2; w = v[w]) {
      C[v[w]][w] -= q;
      C[w][v[w]] += q;
    }
    F += q;
  }
}
const r = Mathe.rng(5);
for (let z = 0; z < 150; z++) {
  const H = 8 + Math.floor(r() * 10),
    k = Array.from({length: H}, () => (r() < 0.2 ? 0 : Math.round(r() * 8) / 2)),
    L = Array.from({length: 2 + Math.floor(r() * 8)}, () => {
      const a = Math.floor(r() * H),
        t = a + Math.floor(r() * (H - a));
      return {h: 0.5 + Math.round(r() * 14) / 2, t, r: r() < 0.5 ? a : 0, rang: r() * 9};
    }),
    v = W.verteile(L, k);
  pruef('Zufall ' + z, L, k, v);
  const p = sum(v.puenktlich);
  ok('Zufall ' + z + ': größter Fluss', nah(p, fluss(L, k)), [p, fluss(L, k)]);
  ok('Zufall ' + z + ': rückwärts vollständig', nah(sum(v.fluss.filter(f => f[3] === 'p').map(f => f[2])), p));
}
{
  const L = Array.from({length: 300}, () => ({h: r() * 9, t: Math.floor(r() * 1800) - 30, r: r() < 0.2 ? Math.floor(r() * 900) : 0, rang: r()})),
    k = tag(2300, 1.9),
    a = performance.now();
  for (const x of L) if (x.r > x.t) x.r = 0;
  const v = W.verteile(L, k),
    d = performance.now() - a;
  pruef('groß', L, k, v);
  console.log('300 Schritte, 2.300 Tage:', d.toFixed(1), 'ms');
  ok('schnell', d < 60, d);
}
console.log('wasser-rechnung: ' + gut + ' gut, ' + schlecht + ' schlecht');
process.exit(schlecht ? 1 : 0);
