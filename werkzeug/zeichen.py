#!/usr/bin/env python3
"""Zeichnet fonts/kairos-zeichen.woff2: die Sinnbilder, die in den Schriften der App fehlen.

Ohne diese Datei nimmt der Browser eine Schrift des Geräts, und wo keine passt, bleibt ein leeres Kästchen.
Nur nötig, wenn ein Zeichen dazukommt:  pip install fonttools brotli shapely  und danach  python3 werkzeug/zeichen.py
"""
import math
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.geometry import LineString, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

B, M, S = 600, 365, 62  # Breite wie JetBrains Mono, Mitte der Großbuchstaben, Strich
X = B / 2


def zug(*p, s=S, zu=False):
    p = [(X + x, M + y) for x, y in p]
    if zu:
        a = Polygon(p)
        return a.buffer(s / 2, join_style=2, mitre_limit=6).difference(a.buffer(-s / 2, join_style=2, mitre_limit=6))
    return LineString(p).buffer(s / 2, cap_style=2, join_style=2, mitre_limit=6)


def flaeche(*p):
    return Polygon([(X + x, M + y) for x, y in p])


def ring(r, s=S, x=0, y=0):
    m = Point(X + x, M + y)
    return m.buffer(r + s / 2, 14).difference(m.buffer(r - s / 2, 14))


def bogen(r, von, bis, x=0, y=0, s=S, ry=None):
    n = 28
    return zug(*[(x + r * math.cos(math.radians(von + (bis - von) * i / n)), y + (ry or r) * math.sin(math.radians(von + (bis - von) * i / n))) for i in range(n + 1)], s=s)


def welle(y):
    return zug(*[(-215 + 430 * i / 24, y + 52 * math.sin(2 * math.pi * i / 24)) for i in range(25)])


raute = lambda r: [(0, r), (r, 0), (0, -r), (-r, 0)]
sechs = lambda r: [(r * math.sin(math.radians(60 * i)), r * math.cos(math.radians(60 * i))) for i in range(6)]
stern = [(0, 285), (62, 62), (285, 0), (62, -62), (0, -285), (-62, -62), (-285, 0), (-62, 62)]
ecke = lambda a, b: zug((a * 235, b * 95), (a * 235, b * 235), (a * 95, b * 235))

Z = {
    'Δ': zug((-225, -325), (0, 325), (225, -325), zu=True),
    'Σ': zug((215, 334), (-205, 334), (45, 0), (-205, -334), (215, -334)),
    'Ψ': [zug((0, 365), (0, -365)), bogen(225, 180, 360, y=60, ry=235), zug((-225, 50), (-225, 365)), zug((225, 50), (225, 365))],
    'Ω': [bogen(225, -52, 232, y=75, ry=260), zug((-139, -100), (-139, -334), (-265, -334)), zug((139, -100), (139, -334), (265, -334))],
    '∅': [ring(215), zug((-225, -265), (225, 265), s=54)],
    '≈': [welle(105), welle(-105)],
    '≡': [zug((-230, y), (230, y)) for y in (190, 0, -190)],
    '≤': [zug((215, 285), (-190, 75), (215, -135)), zug((-215, -290), (215, -290))],
    '≥': [zug((-215, 285), (190, 75), (-215, -135)), zug((-215, -290), (215, -290))],
    '→': [zug((-250, 0), (225, 0)), zug((55, 185), (238, 0), (55, -185))],
    '⊕': [ring(225), zug((-225, 0), (225, 0)), zug((0, -225), (0, 225))],
    '⌄': zug((-180, 90), (0, -90), (180, 90)),
    '⌖': [ring(165), zug((0, 285), (0, 70)), zug((0, -285), (0, -70)), zug((285, 0), (70, 0)), zug((-285, 0), (-70, 0))],
    '⌬': [zug(*sechs(265), zu=True), ring(118, 50)],
    '▤': [zug((-225, 225), (225, 225), (225, -225), (-225, -225), zu=True, s=52)] + [zug((-225, y), (225, y), s=46) for y in (112, 0, -112)],
    '△': zug((-245, -205), (0, 235), (245, -205), zu=True),
    '▽': zug((-245, 205), (0, -235), (245, 205), zu=True),
    '▾': flaeche((-190, 105), (190, 105), (0, -140)),
    '◇': zug(*raute(245), zu=True),
    '◈': [zug(*raute(250), zu=True, s=52), flaeche(*raute(125))],
    '⛶': [ecke(a, b) for a in (-1, 1) for b in (-1, 1)],
    '✓': zug((-225, -15), (-70, -190), (235, 215), s=70),
    '✧': zug(*stern, zu=True, s=46),
    '⟐': [zug(*raute(250), zu=True, s=56), Point(X, M).buffer(66, 12)],
}


def male(form):
    form = unary_union(form if isinstance(form, list) else [form]).simplify(0.6)
    stift = TTGlyphPen(None)
    for f in getattr(form, 'geoms', [form]):
        f = orient(f, -1)  # außen im Uhrzeigersinn, Löcher dagegen
        for r in [f.exterior, *f.interiors]:
            p = [(round(x), round(y)) for x, y in r.coords[:-1]]
            stift.moveTo(p[0])
            for q in p[1:]:
                stift.lineTo(q)
            stift.closePath()
    return stift.glyph()


leer = TTGlyphPen(None)
g = {'.notdef': leer.glyph(), **{f'uni{ord(c):04X}': male(f) for c, f in Z.items()}}
f = FontBuilder(1000, isTTF=True)
f.setupGlyphOrder(list(g))
f.setupCharacterMap({ord(c): f'uni{ord(c):04X}' for c in Z})
f.setupGlyf(g)
f.setupHorizontalMetrics({n: (B, getattr(v, 'xMin', 0) if v.numberOfContours else 0) for n, v in g.items()})
f.setupHorizontalHeader(ascent=1020, descent=-300)
f.setupNameTable({'familyName': 'Kairos Zeichen', 'styleName': 'Regular', 'uniqueFontIdentifier': 'Kairos Zeichen 1', 'fullName': 'Kairos Zeichen', 'psName': 'KairosZeichen', 'version': 'Version 1.0'})
f.setupOS2(sTypoAscender=1020, sTypoDescender=-300, usWinAscent=1020, usWinDescent=300, sCapHeight=730, sxHeight=550)
f.setupPost(isFixedPitch=1)
f.font['head'].created = f.font['head'].modified = 3880000000  # gleiche Eingabe, gleiche Datei
f.font.recalcTimestamp = False
f.font.flavor = 'woff2'
ziel = Path(__file__).resolve().parent.parent / 'fonts/kairos-zeichen.woff2'
f.save(ziel)
print(ziel.name, ziel.stat().st_size, 'Bytes,', len(Z), 'Zeichen')
