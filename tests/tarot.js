/* The 22 cards as dots: names, ranges, spacing, the order of the dots, the size of the file, and what docs/signs.md says about their origin */
const fs = require('fs'), path = require('path'), T = require('./lib'), {ok} = T;
const lies = f => fs.readFileSync(path.join(T.WURZEL, f), 'utf8'), leer = {plan: 'leer', ansicht: 'heute'};
T.teile({
  karten: async () => {
    const t = await T.auf(leer), {p} = t;
    const k = await p.evaluate(() => {
      /* Everything is measured in widths of the card. A grid finds the neighbours of a dot */
      const Z = 0.03, gitter = (q, m) => {const G = new Map(); for (let i = 0; i < m; i++) {const s = Math.floor(q[i * 3] / Z) * 1000 + Math.floor(q[i * 3 + 1] / Z); if (!G.has(s)) G.set(s, []); G.get(s).push(i)} return G};
      const nahe = (q, G, x, y, r, f) => {const a = Math.floor(x / Z), b = Math.floor(y / Z); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const n of G.get((a + i) * 1000 + b + j) || []) {const d = Math.hypot(q[n * 3] - x, q[n * 3 + 1] - y); if (d < r) f(n, d)}};
      return [...Array(Tarot.ANZAHL)].map((_, n) => {
        const c = Tarot.karte(n), q = c.punkte, m = q.length / 3, g = {}, e = {x0: 9, x1: -9, y0: 9, y1: -9}, G = gitter(q, m), F = gitter(q, 700);
        let eng = 9, dicht = 0, da = 0, alle = 0, haupt = 0;
        for (let i = 0; i < m; i++) {
          const x = q[i * 3], y = q[i * 3 + 1]; let um = 0;
          g[q[i * 3 + 2]] = 1 + (g[q[i * 3 + 2]] || 0); e.x0 = Math.min(e.x0, x); e.x1 = Math.max(e.x1, x); e.y0 = Math.min(e.y0, y); e.y1 = Math.max(e.y1, y);
          nahe(q, G, x, y, 0.015, (j, d) => {if (j !== i) {um++; eng = Math.min(eng, d)}}); dicht = Math.max(dicht, um); if (i < 700 && q[i * 3 + 2] === 1) haupt++;
        }
        /* How much of the main contours of the figure lies next to one of the first 700 dots */
        for (const l of c.linien) if (l.art === 2 && l.g === 1) for (let i = 0; i < l.p.length; i += 2) {let h = 0; nahe(q, F, l.p[i], l.p[i + 1], 0.03, () => {h = 1}); alle++; da += h}
        const seite = [0, 0, 0, 0]; for (let i = 0; i < 700; i++) {const x = q[i * 3], y = q[i * 3 + 1]; seite[0] += Math.abs(x - e.x0) < 0.002; seite[1] += Math.abs(x - e.x1) < 0.002; seite[2] += Math.abs(y - e.y0) < 0.002; seite[3] += Math.abs(y - e.y1) < 0.002}
        return {n: c.n, name: c.name, r: c.roemisch, seite: c.seite, art: q instanceof Float32Array, m, g, e, eng, dicht, haupt, deckt: da / alle, rahmen: Math.min(...seite), zeilen: c.linien.reduce((s, l) => s + l.p.length / 2, 0),
          schrift: Math.max(...c.linien.filter(l => l.art === 1).map(l => l.p.length)), gleich: Tarot.karte(n) === c};
      });
    });
    const aus = f => k.filter(c => !f(c)).map(c => c.name);
    ok('22 cards in the order of the deck', k.length === 22 && k.every((c, i) => c.n === i) && new Set(k.map(c => c.name)).size === 22, k.length);
    ok('Strength is VIII and Justice is XI, as in this deck', k[8].name === 'Strength' && k[8].r === 'VIII' && k[11].name === 'Justice' && k[11].r === 'XI' && k[0].name === 'The Fool' && k[0].r === '0' && k[21].name === 'The World' && k[21].r === 'XXI');
    ok('there is no card before the first and after the last', await p.evaluate(() => Tarot.karte(-1) === null && Tarot.karte(22) === null));
    ok('height is 1.72 widths, dots in a Float32Array', !aus(c => c.seite === 1.72 && c.art).length, aus(c => c.seite === 1.72 && c.art));
    ok('all dots lie on the card', !aus(c => c.e.x0 > 0.02 && c.e.x1 < 0.98 && c.e.y0 > 0.01 && c.e.y1 < 1.71).length, k.map(c => c.e));
    ok('three weights, the main contour is always there', !aus(c => Object.keys(c.g).every(g => ['1', '0.5', '0.25'].includes(g)) && c.g[1] > 900).length, k.map(c => c.g));
    ok('2000 to 3600 dots', !aus(c => c.m >= 2000 && c.m <= 3600).length, k.map(c => c.m));
    ok('no two dots in the same place', !aus(c => c.eng > 0.0035).length, k.map(c => [c.name, c.eng]));
    ok('no clumps', !aus(c => c.dicht <= 16).length, k.map(c => [c.name, c.dicht]));
    ok('the first 700 dots are the frame and the main contours', !aus(c => c.haupt > 500 && c.rahmen >= 12).length, k.map(c => [c.name, c.haupt, c.rahmen]));
    ok('the first 700 dots show at least four fifths of the figure', !aus(c => c.deckt >= 0.8).length, k.map(c => [c.name, c.deckt]));
    ok('the lines hold the same dots', !aus(c => c.zeilen === c.m).length, aus(c => c.zeilen === c.m));
    ok('number and title are drawn', !aus(c => c.schrift > 10).length, k.map(c => c.schrift));
    ok('a card is worked out only once', k.every(c => c.gleich));
    /* The drawings behind the dots, and the document */
    const quelle = [...lies('tools/tarot.txt').matchAll(/^= (\d+) (.+)$/gm)].map(z => z[1] + ' ' + z[2]);
    ok('tools/tarot.txt holds the same cards', quelle.join() === k.map(c => c.n + ' ' + c.name).join(), quelle);
    const doc = lies('docs/signs.md').split('\n## The cards')[1] || '';
    ok('docs/signs.md names the deck, the artist, the year and the source', ['Rider', 'Pamela Colman Smith', 'Waite', '1909', 'public domain', 'Wikimedia Commons'].every(w => doc.includes(w)));
    const kb = fs.statSync(path.join(T.WURZEL, 'js/tarot.js')).size / 1024;
    ok('the file has at most 260 KB', kb <= 260, kb);
  },
  tempo: async () => {
    const {p} = await T.auf(leer);
    /* The middle one counts. The very first call also translates the program */
    const ms = await p.evaluate(() => [...Array(22)].map((_, n) => {const a = performance.now(); Tarot.karte(n); return performance.now() - a}).sort((a, b) => a - b));
    ok('a card is ready in less than 15 ms', ms[11] < 15, ms);
  },
});
