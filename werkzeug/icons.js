#!/usr/bin/env node
/* Zeichnet alle Symbole der App in icons/. Aufruf: node werkzeug/icons.js [andererOrdner]
   Das Zeichen ist eine Sanduhr aus Punkten: Strahlen laufen auf einen Punkt zu, jede Reihe ist um denselben Faktor kleiner als die davor
   (eine Potenz des goldenen Schnitts). Der Punkt in der Mitte ist Kairos, der richtige Augenblick.
   Gerechnet wird mit js/mathe.js, geschrieben ohne fremde Pakete. Danach werkzeug/richten.py ausführen. */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const WURZEL = path.join(__dirname, '..'), ZIEL = process.argv[2] || path.join(WURZEL, 'icons');
const M = new Function(fs.readFileSync(path.join(WURZEL, 'js/mathe.js'), 'utf8') + ';return Mathe')();

/* Farben des Arkanregens, hell bis dunkel, wie in js/look.js */
const TON = ['#f3eaff', '#dcc2ff', '#b57aff', '#8f45ff', '#6a26e0', '#4a18ab'], ROT = '#ff2e88';

/* ---------- Zeichen: Listen von [x, y, Radius, Farbe] in −1..1 ---------- */
function sanduhr({ strahlen = 5, reihen = 6, faktor = M.PHI ** -.8, hoehe = .77, breite = .84, punkt = .125, mitte = .15 } = {}) {
  const P = [];
  for (const oben of [-1, 1]) for (let k = 0; k < reihen; k++) {
    const f = faktor ** k;
    for (let i = 0; i < strahlen; i++) {
      const u = i / (strahlen - 1) * 2 - 1, rand = Math.abs(u) === 1;
      /* Der Rand jeder Reihe ist leicht gewölbt, wie der Horizont der Karte */
      const y = oben * hoehe * f * (1 + .15 * (1 - u * u));
      P.push([u * breite * f, y, punkt * f * (rand ? 1 : .84), TON[M.clamp((rand ? 1 : 2) + Math.round(k * .75), 0, 5)]]);
    }
  }
  return [...P, [0, 0, mitte, ROT]];
}
const GROSS = sanduhr(), KLEIN = sanduhr({ strahlen: 3, reihen: 3, faktor: .56, punkt: .2, mitte: .2, breite: .74, hoehe: .72 });
const ring = (n, r, p, ton) => Array.from({ length: n }, (_, i) => [r * Math.cos(M.TAU * i / n - Math.PI / 2), r * Math.sin(M.TAU * i / n - Math.PI / 2), p, ton]);
const KURZ = {
  heute: [...ring(12, .8, .1, TON[3]), ...ring(4, .8, .13, TON[1]), [0, 0, .2, ROT]],
  neu: [-2, -1, 1, 2].flatMap(i => [[i * .36, 0, .14, TON[i % 2 ? 2 : 1]], [0, i * .36, .14, TON[i % 2 ? 2 : 1]]]).concat([[0, 0, .16, ROT]]),
  ki: M.phyllotaxis(34, .86).map(p => [p.x, p.y, .05 + .07 * p.r, p.i ? TON[Math.round(1 + (1 - p.r) * 3)] : ROT]),
};

/* ---------- Punkte rechnen: Scheibe mit glattem Rand und Schein ---------- */
const farbe = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
function male(P, n, { groesse = .8, einfarbig = false, rund = 0 } = {}) {
  const F = new Float32Array(n * n * 3), D = new Float32Array(n * n), s = n / 2;
  for (const [x, y, r, f] of P) {
    const c = farbe(f), cx = s + x * s * groesse, cy = s + y * s * groesse, R = r * s * groesse, G = R * 2.7;
    for (let j = Math.max(0, Math.floor(cy - G - 1)); j <= Math.min(n - 1, cy + G + 1); j++) for (let i = Math.max(0, Math.floor(cx - G - 1)); i <= Math.min(n - 1, cx + G + 1); i++) {
      const d = Math.hypot(i + .5 - cx, j + .5 - cy), a = M.clamp(R + .5 - d) * Math.min(1, R * 1.6), o = j * n + i;
      D[o] = Math.max(D[o], a);
      const schein = d > R ? .3 * M.clamp(1 - (d - R) / (G - R)) ** 2 : 0;
      for (let k = 0; k < 3; k++) F[o * 3 + k] = F[o * 3 + k] * (1 - a) + c[k] * a + (1 - a) * c[k] * schein;
    }
  }
  const B = Buffer.alloc(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const o = j * n + i;
    if (einfarbig) { B.fill(255, o * 4, o * 4 + 3); B[o * 4 + 3] = Math.round(D[o] * 255); continue; }
    for (let k = 0; k < 3; k++) B[o * 4 + k] = Math.min(255, Math.round(F[o * 3 + k]));
    /* rund: Eckenradius als Anteil der Breite */
    const e = rund * n, dx = Math.max(e - i - .5, i + .5 - n + e, 0), dy = Math.max(e - j - .5, j + .5 - n + e, 0);
    B[o * 4 + 3] = rund ? Math.round(255 * M.clamp(e + .5 - Math.hypot(dx, dy))) : 255;
  }
  return B;
}

/* ---------- PNG ---------- */
const TAFEL = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = TAFEL[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
function teil(art, daten) {
  const b = Buffer.concat([Buffer.from(art), daten]), l = Buffer.alloc(4), c = Buffer.alloc(4);
  l.writeUInt32BE(daten.length); c.writeUInt32BE(crc(b));
  return Buffer.concat([l, b, c]);
}
/* Ohne Durchsicht fällt der vierte Kanal weg: iOS füllt durchsichtige Stellen sonst schwarz oder weiß */
function png(n, px) {
  const voll = px.every((v, i) => i % 4 < 3 || v === 255), K = voll ? 3 : 4, Z = [];
  let vor = Buffer.alloc(n * K);
  for (let y = 0; y < n; y++) {
    const zeile = Buffer.alloc(n * K);
    for (let i = 0; i < n; i++) px.copy(zeile, i * K, (y * n + i) * 4, (y * n + i) * 4 + K);
    let best = null, wert = Infinity;
    for (const f of [0, 1, 2, 4]) {
      const z = Buffer.alloc(n * K + 1); z[0] = f; let s = 0;
      for (let i = 0; i < zeile.length; i++) {
        const a = i < K ? 0 : zeile[i - K], b = vor[i], c = i < K ? 0 : vor[i - K], p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        const v = zeile[i] - (f === 1 ? a : f === 2 ? b : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0) & 255;
        z[i + 1] = v; s += v < 128 ? v : 256 - v;
      }
      if (s < wert) { wert = s; best = z; }
    }
    Z.push(best); vor = zeile;
  }
  const kopf = Buffer.alloc(13); kopf.writeUInt32BE(n); kopf.writeUInt32BE(n, 4); kopf[8] = 8; kopf[9] = voll ? 2 : 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), teil('IHDR', kopf), teil('IDAT', zlib.deflateSync(Buffer.concat(Z), { level: 9 })), teil('IEND', Buffer.alloc(0))]);
}

/* ---------- Ausgabe ----------
   maske: Android schneidet bis auf einen Kreis mit 80 % der Breite ab. mono: einfarbiges Zeichen für getönte Startbildschirme. */
const BILDER = {
  48: [KLEIN, 48, { groesse: .92, rund: .2 }], 180: [GROSS, 180, { groesse: .82 }], 192: [GROSS, 192, { groesse: .86, rund: .2 }], 512: [GROSS, 512, { groesse: .86, rund: .2 }],
  'maske-512': [GROSS, 512, { groesse: .64 }], 'mono-512': [GROSS, 512, { groesse: .66, einfarbig: true }],
  'kurz-karte': [KLEIN, 96, { groesse: .66 }], 'kurz-heute': [KURZ.heute, 96, { groesse: .62 }], 'kurz-neu': [KURZ.neu, 96, { groesse: .62 }], 'kurz-ki': [KURZ.ki, 96, { groesse: .66 }],
};
fs.mkdirSync(ZIEL, { recursive: true });
for (const [name, [P, n, o]] of Object.entries(BILDER)) {
  const b = png(n, male(P, n, o));
  fs.writeFileSync(path.join(ZIEL, name + '.png'), b);
  console.log(name + '.png', n + ' px', (b.length / 1024).toFixed(1) + ' kB');
}
