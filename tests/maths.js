// node tests/maths.js   Checks the calculations against known values
const fs = require('fs'),
  path = require('path');
const M = new Function(fs.readFileSync(path.join(__dirname, '../js/maths.js'), 'utf8') + ';return Mathe')();
let gut = 0,
  schlecht = 0;
const ok = (n, b, z = '') => {
    if (b) gut++;
    else {
      schlecht++;
      console.log('FAIL', n, z);
    }
  },
  nah = (a, b, e = 1e-6) => Math.abs(a - b) < e;
// Solids: Euler V−E+F=2
for (const [n, v, e] of [
  ['tetraeder', 4, 6],
  ['hexaeder', 8, 12],
  ['oktaeder', 6, 12],
  ['ikosaeder', 12, 30],
  ['dodekaeder', 20, 30],
])
  ok(n, M.koerper[n].ecken.length === v && M.koerper[n].kanten.length === e, JSON.stringify([M.koerper[n].ecken.length, M.koerper[n].kanten.length]));
// Delaunay: empty circumcircle, Euler
const r = M.rng(5),
  P = Array.from({length: 60}, () => ({x: r() * 100, y: r() * 100})),
  T = M.delaunay(P);
const uk = t => {
  const [a, b, c] = t.map(i => P[i]),
    D = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)),
    q = p => p.x * p.x + p.y * p.y,
    x = (q(a) * (b.y - c.y) + q(b) * (c.y - a.y) + q(c) * (a.y - b.y)) / D,
    y = (q(a) * (c.x - b.x) + q(b) * (a.x - c.x) + q(c) * (b.x - a.x)) / D;
  return {x, y, r: Math.hypot(a.x - x, a.y - y)};
};
ok(
  'Delaunay empty circumcircle',
  T.every(t => {
    const k = uk(t);
    return P.every((p, i) => t.includes(i) || Math.hypot(p.x - k.x, p.y - k.y) > k.r - 1e-3);
  }),
);
const h = M.huelle(P).length;
ok('Delaunay count', T.length === 2 * 60 - 2 - h, T.length + ' ' + (118 - h));
// Voronoi: areas fill the frame, each point lies in its cell, neighbors are mutual
const B = {x0: 0, y0: 0, x1: 100, y1: 100},
  V = M.voronoi(P, B);
ok(
  'Voronoi area',
  nah(
    V.reduce((s, z) => s + Math.abs(M.flaeche(z.poly)), 0),
    1e4,
    1e-4,
  ),
);
ok(
  'Voronoi inside',
  V.every((z, i) => M.imVieleck(P[i].x, P[i].y, z.poly)),
);
ok(
  'Voronoi neighbors',
  V.every((z, i) => z.nachbar.every(j => j < 0 || V[j].nachbar.includes(i))),
);
const Vg = M.voronoi(
  [
    {x: 25, y: 50},
    {x: 75, y: 50},
  ],
  B,
  [1000, 0],
);
ok('Voronoi weighted', Math.abs(M.flaeche(Vg[0].poly)) > Math.abs(M.flaeche(Vg[1].poly)));
// Spanning tree against Kruskal
const E = [];
for (let i = 0; i < 60; i++) for (let j = 0; j < i; j++) E.push([M.abst(P[i], P[j]), i, j]);
E.sort((a, b) => a[0] - b[0]);
const U = M.vereinigung(60);
let L = 0;
for (const [d, i, j] of E) if (U.eins(i, j)) L += d;
ok(
  'Spanning tree',
  nah(
    M.spannbaum(60, (i, j) => M.abst(P[i], P[j])).reduce((s, e) => s + e.d, 0),
    L,
    1e-6,
  ),
);
// Persistence: chain 0 3 1 5 0 2 → peaks 5 (tod 0), 3 (tod 1), 2 (tod 0)
const pe = M.persistenz(
  [0, 3, 1, 5, 0, 2],
  [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
  ],
);
ok(
  'Persistence',
  pe.length === 3 && pe[0].geburt === 5 && pe[1].geburt === 3 && pe[1].pers === 2 && pe[2].geburt === 2 && pe[2].pers === 2,
  JSON.stringify(pe),
);
// Articulation points: two triangles joined at node 2
const ge = M.gelenke(6, [
  [0, 1],
  [1, 2],
  [2, 0],
  [2, 3],
  [3, 4],
  [4, 2],
  [4, 5],
]);
ok('Articulation points', ge.punkte.sort().join() === '2,4' && ge.bruecken.length === 1 && ge.bruecken[0] === 6, JSON.stringify(ge));
// Clusters
const G = [...Array(8)].map((_, i) => ({x: i % 3, y: (i / 3) | 0})).concat([...Array(6)].map((_, i) => ({x: 50 + (i % 3), y: (i / 3) | 0})));
ok(
  'Clusters',
  M.haeufungen(14, (i, j) => M.abst(G[i], G[j]), 3)
    .gruppen.map(g => g.length)
    .join() === '8,6',
);
// Spectral layout separates two cliques
const K = [];
for (const o of [0, 5]) for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) K.push([o + i, o + j]);
K.push([4, 5]);
const s = M.spektral(10, K, 1)[0];
ok('Spectral layout separates', s.slice(0, 5).every(v => v * s[0] > 0) && s.slice(5).every(v => v * s[0] < 0), s.map(v => v.toFixed(2)).join());
// Hyperbolic: the shift keeps distances, geodesics are additive
const z = [0.3, 0.2],
  w = [-0.4, 0.5],
  a = [0.25, -0.6];
ok('Möbius isometry', nah(M.hypAbst(z, w), M.hypAbst(M.moebius(z, a), M.moebius(w, a)), 1e-9));
ok('Möbius inverse', nah(M.moebius(M.moebius(z, a), [-a[0], -a[1]])[0], z[0], 1e-12));
const g = M.geodaete(z, w, 10);
ok('Geodesic ends', nah(g[0][0], z[0]) && nah(g[10][1], w[1]));
ok('Geodesic additive', nah(M.hypAbst(z, g[4]) + M.hypAbst(g[4], w), M.hypAbst(z, w), 1e-9));
const pf = M.pflasterung(7, 3, 400),
  le = pf.map(([p, q]) => M.hypAbst(p, q));
ok('Tiling with equal lengths', Math.max(...le.slice(0, 200)) - Math.min(...le.slice(0, 200)) < 1e-3, Math.min(...le) + ' ' + Math.max(...le));
ok('Tiling count', pf.length > 150, pf.length);
// Fractals
const j0 = M.julia(0, 0, 41, 41, 1.5, 60);
ok('Julia c=0 is a circle', j0[20 * 41 + 20] === 0 && j0[0] > 0 && j0[20 * 41 + 20 + 12] === 0 && j0[20 * 41 + 20 + 15] > 0);
ok('Mandelbrot', M.mandelbrot(0, 0, 0.1, 5, 5)[12] === 0 && M.mandelbrot(1, 1, 0.1, 5, 5)[12] > 0);
ok('Cardioid', nah(M.kardioide(0, 1)[0], 0.25) && nah(M.kardioide(Math.PI, 1)[0], -0.75));
const ap = M.apollonius(0.03, 400);
ok('Apollonius inside the circle', ap.slice(1).every(c => Math.hypot(c.x, c.y) + c.r < 1 + 1e-9) && ap.length > 40, ap.length);
ok(
  'Apollonius without overlaps',
  ap.slice(1).every((c, i) => ap.slice(1).every((d, k) => k <= i || Math.hypot(c.x - d.x, c.y - d.y) >= c.r + d.r - 1e-9)),
);
const bl = M.bruchlinie([0, 0], [100, 0], 0.6, 5, 3);
ok('Fracture line', bl.length === 33 && bl[0][0] === 0 && bl[32][0] === 100);
// The contour line of a cone is a circle
const F = new Float32Array(41 * 41);
for (let y = 0; y < 41; y++) for (let x = 0; x < 41; x++) F[y * 41 + x] = 10 - Math.hypot(x - 20, y - 20);
const iso = M.isolinien(F, 41, 41, {x0: 0, y0: 0, x1: 40, y1: 40}, 4);
ok('Contour line', iso.length > 20 && iso.every(q => nah(Math.hypot(q[0] - 20, q[1] - 20), 6, 0.1)));
// Density, flow
const D = M.dichte([{x: 50, y: 50, g: 2}], B, 11, 11, 10);
ok('Density', nah(D[5 * 11 + 5], 2, 1e-6) && D[0] < 0.01);
ok('Source flows away', M.stroemung([{x: 0, y: 0, q: 1}], 10, 0)[0] > 0);
// Statistics
const wi = M.wilson(8, 10, 1.96);
ok('Wilson', nah(wi.u, 0.4902, 0.001) && nah(wi.o, 0.9433, 0.001), JSON.stringify(wi));
ok('Entropy', nah(M.entropie([1, 1, 1, 1]), 1) && M.entropie([4, 0, 0, 0]) === 0);
ok('Quantile', M.quantil([1, 2, 3, 4], 0.5) === 2.5);
// Seal: the same for the same text, inside the frame
const si = M.siegel('Register for the exam');
ok('Seal', JSON.stringify(si) === JSON.stringify(M.siegel('Register for the exam')) && si.length >= 3 && si.flat().every(v => v >= -1 && v <= 1));
ok('Seal of an empty text', M.siegel('').length >= 3);
const ph = M.phyllotaxis(100, 50);
ok(
  'Phyllotaxis',
  ph.every(p => Math.hypot(p.x, p.y) <= 50),
);
// Forecast: normal distribution, joined risks, logistic regression
ok('Normal distribution', nah(M.normal(0), 0.5, 1e-6) && nah(M.normal(1.96), 0.975, 1e-4) && nah(M.normalInv(0.975), 1.96, 1e-3) && nah(M.normal(M.normalInv(0.123)), 0.123, 1e-5));
ok('Independent risks multiply', nah(M.gemeinsam([0.2, 0.5], 0), 0.6, 2e-3), M.gemeinsam([0.2, 0.5], 0));
ok('Fully linked risks count once', Math.abs(M.gemeinsam([0.2, 0.5], 0.98) - 0.5) < 0.02, M.gemeinsam([0.2, 0.5], 0.98));
{
  const v = M.gemeinsam([0.2, 0.5], 0.5);
  ok('Linked risks lie in between', v > 0.5 && v < 0.6, v);
  ok('One certain risk is enough', M.gemeinsam([1, 0.1], 0.5) > 0.999);
  const L = M.cholesky([[4, 2], [2, 3]]);
  ok('Cholesky', nah(L[0][0], 2) && nah(L[1][0], 1) && nah(L[1][1], Math.SQRT2), JSON.stringify(L));
  const z = M.rng(7),
    X = Array.from({length: 4000}, () => [1, z() * 4 - 2]),
    y = X.map(x => +(z() < M.sigmoid(-0.5 + 1.2 * x[1]))),
    m = M.logistisch(X, y, X.map(() => 1), [0, 0], [10, 10]);
  ok('Logistic regression finds the weights again', nah(m.b[0], -0.5, 0.15) && nah(m.b[1], 1.2, 0.15), m.b);
  const w = M.logitWert(m, [1, 0]);
  ok('with a range around the estimate', w.u < w.p && w.p < w.o && w.o - w.u < 0.1, JSON.stringify(w));
  ok('Without data the assumption stays', nah(M.logistisch([], [], [], [0.7, -1], [1, 1]).b[0], 0.7, 1e-6));
}
console.log(gut+' good, '+schlecht+' bad');
process.exit(schlecht ? 1 : 0);
