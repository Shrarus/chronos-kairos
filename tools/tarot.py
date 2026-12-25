#!/usr/bin/env python3
"""Turns the drawings in tools/tarot.txt into the dots of js/tarot.js.

tarot.txt holds the 22 cards as curves, drawn by hand over scans of the deck of 1909/1910 (docs/signs.md says which).
This script smooths the curves, sets the frame, the number and the title, lays evenly spaced dots along every line
and writes them as text. Only needed when a drawing changes:  pip install numpy  and then  python3 tools/tarot.py

Units in tarot.txt: 1000 = width of the card, y grows downwards, the picture lies between 25 and 975 across, 12 and 1580 down.
A block starts with "= number name". The first number after a command is the weight g: 1 main contour, .5 inner drawing, .25 texture.
A capital letter as the command gives closer dots, for faces, hands and other small forms.

  zahl x y                      place of the Roman number
  set skm=1.4                   how far the dots may move apart when there are too many (1.33 without this line)
  hg 0|1                        1: the lines that follow are background. They come later in the order and are left out first
  s g x y x y …                 smooth curve through the points, closed if the last point is the first
  l g x y x y …                 straight lines
  o g cx cy rx ry [from to]     oval or a part of it, in degrees
  t g cx cy r1 r2 n [turn]      star with n points, outer and inner radius
  b g cx cy r [n]               circle, with n strokes from the middle
  rose g cx cy r                rose with a spiral inside
  ro g cx cy r1 r2 turn [f]     ring of five petals, f: closer dots
  bl g x y direction length …   leaves
  fl g x y size …               flames, x y is the foot
  loc g x y r …                 curls
  yod g x y turn …              falling drops
  cha g x y x y …               chain along a curve
  sun g cx cy r long short n    n rays round a disc, long and short by turns, cut where the number stands
  kranz g cx cy rx ry rx ry n   wreath between two ovals, n leaves on each side
  palm g x y size               palm
  h g x0 x1 top bottom step     stalks with ears
  f step x y x y …              raster in a polygon, for areas that are printed black
  frei cx cy r                  no raster in this circle
"""
import re
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np

ORDNER = Path(__file__).resolve().parent
ZIEL = ORDNER.parent / 'js' / 'tarot.js'
HOECHSTENS = 3600
RAHMEN, SCHRIFT, FIGUR, RASTER, GRUND = range(5)
X0, X1, Y0, Y1, TITEL = .025, .975, .0125, 1.7082, 1.5801  # frame, and the line above the title
ABSTAND = {1.: .0098, .5: .0112, .25: .0135}
ROEMISCH = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']


# ---- curves -----------------------------------------------------------------

def laenge(p):
    return float(np.hypot(*np.diff(p, axis=0).T).sum())


def abtast(p, schritt):
    """The same line with points at equal distances."""
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    t = np.linspace(0, s[-1], max(2, int(round(s[-1] / schritt)) + 1))
    return np.c_[np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])]


def weich(p):
    """A cubic spline through the points. Natural at the ends, without a corner where a closed line meets itself."""
    if len(p) < 3:
        return abtast(p, .002)
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T) ** .5)]
    h, d, n = np.diff(t), np.diff(p, axis=0) / np.diff(t)[:, None], len(p)
    a, r = np.eye(n), np.zeros((n, 2))  # for the second derivatives m
    for i in range(1, n - 1):
        a[i, i - 1:i + 2] = h[i - 1], 2 * (h[i - 1] + h[i]), h[i]
        r[i] = 6 * (d[i] - d[i - 1])
    if np.hypot(*(p[0] - p[-1])) < 1e-9:
        a[0, -1] = -1
        a[-1] = 0
        a[-1, [0, 1, -2, -1]] = 2 * h[0], h[0], h[-1], 2 * h[-1]
        r[-1] = 6 * (d[0] - d[-1])
    m = np.linalg.solve(a, r)
    s = np.linspace(0, t[-1], n * 24)
    i = np.clip(np.searchsorted(t, s, 'right') - 1, 0, n - 2)
    u, v, h = (s - t[i])[:, None], (t[i + 1] - s)[:, None], h[i][:, None]
    return abtast((m[i] * v ** 3 + m[i + 1] * u ** 3) / (6 * h) + (p[i] / h - m[i] * h / 6) * v + (p[i + 1] / h - m[i + 1] * h / 6) * u, .002)


def bogen(cx, cy, rx, ry, a, b, n=14):
    t = np.radians(np.linspace(a, b, n))
    return [(cx + rx * np.cos(x), cy + ry * np.sin(x)) for x in t]


def um(form, x, y, a, l=1):
    """A small form, turned by a degrees, l times as large, at x y."""
    c, s = np.cos(np.radians(a)), np.sin(np.radians(a))
    return [(x + l * (u * c - o * s), y + l * (u * s + o * c)) for u, o in form]


def dreier(w, n):
    return [tuple(w[i:i + n]) for i in range(0, len(w) - n + 1, n)]


BLATT = [(0, 0), (.3, .24), (.62, .24), (1, 0), (.62, -.24), (.3, -.24), (0, 0)]
FLAMME = [(0, 0), (-.42, -.2), (-.5, -.6), (-.3, -.95), (-.18, -.7), (.02, -1.35), (.2, -.8), (.38, -1), (.5, -.5), (.36, -.14), (0, 0)]
TROPFEN = [(-18, -10), (-4, -16), (10, -10), (16, 4), (14, 22), (4, 10), (-10, 6), (-18, -10)]
WEDEL = [(14, -4, 40, -34, 62, -26), (14, 2, 52, -10, 88, 18), (14, 14, 48, 14, 80, 50), (14, 30, 40, 40, 58, 84), (8, -10, 16, -40, 30, -52)]


def befehl(t, g, w, zahl):
    """One line of tarot.txt as a list of (weight, points, command)."""
    k = t.lower()
    if k in ('s', 'l'):
        return [(g, dreier(w, 2), t)]
    if k == 'o':
        a, b = w[4:6] or (-90, 270)
        return [(g, bogen(*w[:4], a, b, max(8, int(abs(b - a) / 8))), t)]
    if k == 't':
        cx, cy, a, b, m, d = (w + [0])[:6]
        return [(g, [(cx + (b if i % 2 else a) * np.cos(q), cy + (b if i % 2 else a) * np.sin(q)) for i in range(int(2 * m) + 1) for q in [np.radians(-90 + d + 180 / m * i)]], 'L' if t == 'T' else 'l')]
    if t == 'b':
        cx, cy, r, m = (w + [0])[:4]
        aus = [(g, bogen(cx, cy, r, r, 0, 360, 24), 'S')]
        for i in range(int(m)):
            c, s = np.cos(2 * np.pi * i / m - 1.2), np.sin(2 * np.pi * i / m - 1.2)
            aus.append((g, [(cx + r * .18 * c, cy + r * .18 * s), (cx + r * .72 * c, cy + r * .72 * s)], 'L'))
        return aus
    if t == 'rose':
        cx, cy, r = w
        a, b = np.linspace(0, 2 * np.pi, 46), np.linspace(0, 3.6 * np.pi, 40)
        m, n = r * (1 + .1 * np.cos(5 * a)), r * (.12 + .56 * b / b[-1])
        return [(g, np.c_[cx + m * np.cos(a), cy + m * np.sin(a)], 'S'), (.5, np.c_[cx + n * np.cos(b), cy + n * np.sin(b)], 'S')]
    if t == 'ro':
        cx, cy, r, q, d = w[:5]
        a = np.linspace(0, 2 * np.pi, 90)
        m = r + (q - r) * np.abs(np.cos(2.5 * (a - np.radians(d)))) ** .6
        return [(g, np.c_[cx + m * np.cos(a), cy + m * np.sin(a)], 'S' if len(w) > 5 else 's')]
    if t == 'bl':
        return [(g, um(BLATT, x, y, a, l), 's') for x, y, a, l in dreier(w, 4)]
    if t == 'fl':
        return [(g, um(FLAMME, x, y, 0, q), 'S') for x, y, q in dreier(w, 3)]
    if t == 'yod':
        return [(g, um(TROPFEN, x, y, a), 'S') for x, y, a in dreier(w, 3)]
    if t == 'loc':
        aus = []
        for n, (x, y, r) in enumerate(dreier(w, 3)):
            a, m = np.linspace(0, 4.6, 16) * (-1 if n % 2 else 1) + (3 * n + 1) * 1.7, r * np.linspace(1, .3, 16)
            aus.append((g, np.c_[x + m * np.cos(a), y + m * np.sin(a)], 's'))
        return aus
    if t == 'cha':
        p, aus, a = abtast(weich(np.array(dreier(w, 2)) / 1000), .027) * 1000, [], np.linspace(0, 2 * np.pi, 14)
        for i, (u, v) in enumerate(zip(p[:-1], p[1:])):
            d = (v - u) / 2 * 1.05
            q = np.array([-d[1], d[0]]) * (.55 if i % 2 else .3)
            aus.append((g if i % 2 else .5, (u + v) / 2 + np.outer(np.cos(a), d) + np.outer(np.sin(a), q), 'S' if i % 2 else 's'))
        return aus
    if t == 'sun':
        cx, cy, r, la, ku, m = w
        d, aus = 360 / m, []
        for i in range(int(m)):
            a, l = -90 + i * d, ku if i % 2 else la
            auf = lambda v, u: (cx + u * np.cos(np.radians(a + v)), cy + u * np.sin(np.radians(a + v)))
            x, y = auf(0, l)
            if abs(x - zahl[0]) < 118 and y < zahl[1] + 44:  # the number of the card cuts this ray
                l = min(la, (cy - zahl[1] - 40) / max(.2, -np.sin(np.radians(a))))
                if l >= r + 16:
                    aus += [(g, [auf(-d * .33, r + 6), auf(-d * .2, l)], 'l'), (g, [auf(d * .2, l), auf(d * .33, r + 6)], 'l')]
                continue
            aus.append((g, [auf(-d * .36, r + 6), (x, y), auf(d * .36, r + 6)], 'l'))
        return aus
    if t == 'kranz':
        cx, cy, ax, ay, ix, iy, m = w
        aus = []
        for i in range(int(m)):
            for v in (-1, 1):  # both halves run from the tie at the top to the tie at the bottom
                a, e = np.pi * (i + 1.15) / (m + 1.3), []
                for f, d in ((.06, -.018), (.3, .012), (.5, .045), (.7, .012), (.94, -.018)):
                    e.append((cx + v * (ix + (ax - ix) * f) * np.sin(a + d), cy - (iy + (ay - iy) * f) * np.cos(a + d)))
                aus.append((g, e, 'S'))
        return aus
    if t == 'palm':
        x, y, q = w
        aus = [(g, um([(-10, 0), (0, -14), (10, 0), (12, 40), (0, 92), (-12, 40), (-10, 0)], x, y, 0, q), 'S')]
        aus += [(g, um([(v * p[0], p[1]), (v * p[2], p[3]), (v * p[4], p[5])], x, y, 0, q), 's') for v in (-1, 1) for p in WEDEL]
        return aus + [(g, um([(v * 12, 92), (v * 15, 150)], x, y, 0, q), 'l') for v in (-1, 1)]
    if t == 'h':
        x, x1, o, b, schritt = w
        z, aus = np.random.default_rng(7), []
        while x < x1:
            y, n = o + z.uniform(-22, 30), z.uniform(-9, 9)
            aus += [(g, [(x, b), (x + n * .4, (y + b) / 2), (x + n, y + 44)], 's'),
                    (g, [(x + n, y + 44), (x + n - 8, y + 28), (x + n - 7, y + 12), (x + n * 1.3, y - 6), (x + n + 8, y + 12), (x + n + 7, y + 28), (x + n, y + 44)], 'S')]
            x += schritt * z.uniform(.8, 1.2)
        return aus
    sys.exit('tarot.txt: unknown command ' + t)


def lies():
    karten = []
    for z in (ORDNER / 'tarot.txt').read_text().split('\n'):
        if not z or z[0] == '#':
            continue
        t, *w = z.split()
        if t == '=':
            assert int(w[0]) == len(karten)
            k = dict(n=len(karten), name=' '.join(w[1:]), zahl=(500., 60.), skm=1.33, linien=[], raster=[], frei=[])
            karten.append(k)
            hg = False
            continue
        if t == 'set':
            k.update({a: float(b) for a, b in (x.split('=') for x in w)})
            continue
        w = [1. if x == 'f' else float(x) for x in w]
        if t == 'zahl':
            k['zahl'] = tuple(w)
        elif t == 'hg':
            hg = w[0] == 1
        elif t == 'f':
            k['raster'].append((w[0] / 1000, np.array(dreier(w[1:], 2)) / 1000))
        elif t == 'frei':
            k['frei'].append([x / 1000 for x in w])
        else:
            for g, p, wie in befehl(t, w[0], w[1:], k['zahl']):
                p = np.array(p, float) / 1000
                p = abtast(p, .002) if wie in 'lL' else weich(p)
                k['linien'].append(dict(g=g, p=p, l=laenge(p), art=GRUND if hg else FIGUR, fein=wie.isupper(), rest=False))
    return karten


# ---- lettering: capitals of single strokes, after the letters of the deck. Height 1, y down: width, strokes ----

def fuss(x, y, s=.09):
    return [(x - s, y), (x + s, y)]


BUCHSTABEN = {
    'T': (.74, [[(.02, .14), (.05, 0), (.69, 0), (.72, .14)], [(.37, 0), (.37, 1)], fuss(.37, 1, .12)]),
    'H': (.78, [[(.14, 0), (.14, 1)], [(.64, 0), (.64, 1)], [(.14, .5), (.64, .5)], fuss(.14, 0), fuss(.14, 1), fuss(.64, 0), fuss(.64, 1)]),
    'E': (.62, [[(.56, .13), (.54, 0), (.12, 0), (.12, 1), (.56, 1), (.6, .86)], [(.12, .48), (.44, .48)], [(.44, .4), (.44, .56)]]),
    'F': (.6, [[(.56, .13), (.54, 0), (.12, 0), (.12, 1)], [(.12, .48), (.42, .48)], [(.42, .4), (.42, .56)], fuss(.12, 1)]),
    'O': (.84, [bogen(.42, .5, .36, .5, -90, 270, 28)]),
    'L': (.62, [[(.14, 0), (.14, 1), (.56, 1), (.6, .84)], fuss(.14, 0)]),
    'M': (.96, [[(.1, 1), (.16, 0), (.48, .78), (.8, 0), (.86, 1)], fuss(.1, 1), fuss(.86, 1)]),
    'A': (.8, [[(.08, 1), (.4, 0), (.72, 1)], [(.2, .64), (.6, .64)], fuss(.08, 1), fuss(.72, 1)]),
    'G': (.8, [bogen(.42, .5, .36, .5, -42, -285, 22) + [(.7, .86), (.7, .56)], fuss(.68, .56, .1)]),
    'I': (.3, [[(.15, 0), (.15, 1)], fuss(.15, 0, .11), fuss(.15, 1, .11)]),
    'C': (.74, [bogen(.42, .5, .36, .5, -45, -315, 22)]),
    'N': (.84, [[(.12, 1), (.12, 0), (.7, 1), (.7, 0)], fuss(.12, 1), fuss(.7, 0)]),
    'P': (.64, [[(.14, 1), (.14, 0), (.34, 0)] + bogen(.34, .26, .24, .26, -90, 90, 9) + [(.14, .52)], fuss(.14, 1)]),
    'R': (.72, [[(.14, 1), (.14, 0), (.34, 0)] + bogen(.34, .25, .24, .25, -90, 90, 9) + [(.14, .5)], [(.36, .5), (.66, 1), (.72, 1)], fuss(.14, 1)]),
    'S': (.58, [bogen(.3, .25, .22, .25, -30, -250, 11) + bogen(.29, .74, .25, .26, -70, 150, 12)]),
    'U': (.8, [[(.13, 0), (.13, .62)] + bogen(.4, .66, .27, .34, 170, 10, 11) + [(.67, .62), (.67, 0)], fuss(.13, 0), fuss(.67, 0)]),
    'D': (.8, [[(.14, 0), (.14, 1), (.36, 1)] + bogen(.36, .5, .36, .5, 90, -90, 14) + [(.05, 0)]]),
    'V': (.8, [[(.08, 0), (.4, 1), (.72, 0)], fuss(.08, 0), fuss(.72, 0)]),
    'W': (1.1, [[(.08, 0), (.32, 1), (.55, .14), (.78, 1), (1.02, 0)], fuss(.08, 0), fuss(1.02, 0)]),
    'J': (.46, [[(.3, 0), (.3, .78)] + bogen(.12, .8, .18, .2, 0, 130, 6), fuss(.3, 0)]),
    'o': (.44, [bogen(.22, .68, .17, .3, -90, 270, 14)]),
    'f': (.4, [[(.42, .24), (.34, .14), (.24, .2), (.2, .4), (.2, 1.18), (.1, 1.28)], [(.06, .46), (.34, .46)]]),
    ' ': (.42, []),
}


def titel(name):
    """The name on the band at the bottom. Letters keep their height and get narrower in a long name."""
    t = ' '.join(x if x == 'of' else x.upper() for x in name.split())
    breit, hoch, y = min(.885, .066 * len(t) + .1), .074, TITEL + .031
    b = [BUCHSTABEN[c][0] for c in t]
    voll = sum(b) + .12 * (len(t) - 1)
    sx = min(hoch, breit / voll)
    sy = hoch if len(t) > 9 else sx
    x, aus = .5 - voll * sx / 2, []
    for c, w in zip(t, b):
        aus += [np.array([(x + px * sx, y + py * sy) for px, py in z]) for z in BUCHSTABEN[c][1]]
        x += (w + .12) * sx
    return aus


def nummer(t, x, y, h=.052):
    """The Roman number between two bars, as on the deck."""
    if t == '0':
        return [np.array(bogen(x, y + h / 2, h * .4, h * .5, -90, 270, 24))]
    b = [.34 if c == 'I' else .72 for c in t]
    w, r, aus = sum(b) * h, .27 * h, []
    q = x - w / 2
    for c, s in zip(t, b):
        m = q + s * h / 2
        aus += {'I': [[(m, y), (m, y + h)]], 'V': [[(m - r, y), (m, y + h), (m + r, y)]], 'X': [[(m - r, y), (m + r, y + h)], [(m + r, y), (m - r, y + h)]]}[c]
        q += s * h
    return [np.array(p) for p in aus + [[(x - w / 2 - .06 * h, v), (x + w / 2 + .06 * h, v)] for v in (y, y + h)]]


# ---- dots -------------------------------------------------------------------

def laeufe(ok):
    """The runs of True as index ranges."""
    i = np.flatnonzero(np.diff(np.r_[0, ok.astype(int), 0]))
    return [np.arange(a, b) for a, b in zip(i[::2], i[1::2])]


def innen(p, form):
    """Which of the points lie in the polygon."""
    a, b = form, np.roll(form, -1, axis=0)
    drin = np.zeros(len(p), bool)
    for (x0, y0), (x1, y1) in zip(a, b):
        if y0 != y1:
            drin ^= ((y0 > p[:, 1]) != (y1 > p[:, 1])) & (p[:, 0] < (x1 - x0) * (p[:, 1] - y0) / (y1 - y0) + x0)
    return drin


def punkte(k, linien, sk):
    """Dots along the lines, evenly spaced. A dot too near to one that is there already is left out and the line is split."""
    git, z, reihen = defaultdict(list), .0125, []

    def nah(x, y, r):
        i, j = int(x / z), int(y / z)
        return any((u - x) ** 2 + (v - y) ** 2 < r * r for a in (-1, 0, 1) for b in (-1, 0, 1) for u, v in git[i + a, j + b])

    ecken = [(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1), (X0, Y0)]
    fest = [(RAHMEN, .5, np.array(e)) for e in [*zip(ecken[:-1], ecken[1:]), [(X0, TITEL), (X1, TITEL)]]]
    x, y = k['zahl']
    fest += [(SCHRIFT, 1., p) for p in titel(k['name']) + nummer(ROEMISCH[k['n']], x / 1000, y / 1000 - .026)]
    alle = [(a, g, p, .0142 if a == RAHMEN else .0092) for a, g, p in fest]
    for l in sorted(linien, key=lambda l: -l['g']):
        # when the dots move apart, the small forms and the main contours do so least
        alle.append((l['art'], l['g'], l['p'], ABSTAND[l['g']] * (.68 if l['fein'] else 1) * sk ** ((.2 if l['g'] == 1 else .5) if l['fein'] else (.5 if l['g'] == 1 else 1))))
    for art, g, p, schritt in alle:
        u = abtast(p, schritt)
        ok = np.zeros(len(u), bool)
        for i, (x, y) in enumerate(u):
            if X0 <= x <= X1 and Y0 <= y <= Y1 and not nah(x, y, schritt * .62):  # what sticks out of the frame is cut off
                ok[i] = True
                git[int(x / z), int(y / z)].append((x, y))
        reihen += [(art, g, u[r]) for r in laeufe(ok)]
    for schritt, form in k['raster']:
        for j, y in enumerate(np.arange(Y0 + .024, TITEL - .02, schritt * .866)):
            x = np.arange(X0 + .022 + (j % 2) * schritt / 2, X1 - .02, schritt)
            p = np.c_[x, np.full(len(x), y)]
            ok = innen(p, form) & ~((np.abs(x * 1000 - k['zahl'][0]) < 95) & (abs(y * 1000 - k['zahl'][1]) < 44))
            for cx, cy, r in k['frei']:
                ok &= np.hypot(p[:, 0] - cx, p[:, 1] - cy) > r
            ok &= np.array([not nah(a, b, .0115) for a, b in p])
            reihen += [(RASTER, .25, p[r]) for r in laeufe(ok)]
    return reihen


def baue(k):
    """All dots of a card. Too many: first they move apart, then short inner lines go, those of the background first."""
    linien, sk, n = k['linien'], 1., lambda r: sum(len(p) for _, _, p in r)
    reihen, weg = punkte(k, linien, sk), 0
    while (u := n(reihen) - HOECHSTENS) > 0:
        if sk < k['skm'] - .01:
            sk = min(k['skm'], sk * max(1.012, 1 + (n(reihen) / 3590 - 1) * 1.25))
        else:
            u += 20
            for l in sorted((l for l in linien if l['g'] < 1), key=lambda l: (l['g'] > .3) + (l['art'] == FIGUR) * .16 + l['fein'] * .3 + l['l']):
                if u <= 0:
                    break
                u -= l['l'] / .0125 + 1
                linien, weg = [x for x in linien if x is not l], weg + 1
        reihen = punkte(k, linien, sk)
    print(f"{k['n']:2d} {k['name']:20s} {n(reihen)} dots, spacing x {sk:.2f}, {weg} short lines left out")
    return reihen


# ---- text for js/tarot.js, the counterpart of lies() there -------------------

ZEICHEN = ''.join(chr(c) for c in range(40, 127) if c not in (60, 64, 92))
Z = len(ZEICHEN)


def kodiere(reihen):
    aus, zwei = [], lambda v: ZEICHEN[v // Z] + ZEICHEN[v % Z]
    for art, g, p in reihen:
        v = 2 if art == RASTER else 1
        q = np.round(p * 2000 / v).astype(int)
        d = np.diff(q, axis=0)
        assert np.abs(d).max(initial=0) <= Z // 2, 'step too wide'
        aus.append(ZEICHEN[art * 3 + {1.: 0, .5: 1, .25: 2}[g]] + zwei(len(q)) + zwei(q[0, 0] * v) + zwei(q[0, 1] * v) + ''.join(ZEICHEN[a + Z // 2] + ZEICHEN[b + Z // 2] for a, b in d))
    return ''.join(aus)


if __name__ == '__main__':
    daten = ',\n'.join("'" + kodiere(baue(k)) + "'" for k in lies())
    alt = ZIEL.read_text()
    neu = re.sub(r'(?s)(\nconst DATEN=\[\n).*?(\n\];\n)', lambda m: m[1] + daten + m[2], alt)
    ZIEL.write_text(neu)
    print(ZIEL.name, len(neu.encode()), 'bytes. Now run python3 tools/stamp.py')
