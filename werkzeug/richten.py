#!/usr/bin/env python3
"""Trägt alle Stile und Skripte in index.html und sw.js ein und setzt die Fassung aus dem Inhalt.
Nach jeder Änderung an css/, js/, fonts/ oder icons/ ausführen: python3 werkzeug/richten.py
Mit --pruefen wird nichts geschrieben, nur gemeldet, ob beide Dateien aktuell sind."""
import base64, hashlib, json, pathlib, re, sys

R = pathlib.Path(__file__).resolve().parent.parent
# Die Reihenfolge zählt: erst die Grundlagen, dann die Module, dann Karte und Linsen.
STILE = ['schrift', 'basis', 'linsen', 'karte-v2', 'arkan', 'linse-bruch', 'linse-wasser', 'linse-visier', 'linse-gefuege',
         'linse-chronik', 'mod-ki', 'start', 'geraete', 'handy']
SKRIPTE = ['look', 'store', 'programm', 'ki', 'kern', 'dia', 'app', 'optionen', 'mod-messen', 'mod-minmax', 'mod-strategie', 'mod-heute',
           'mod-rueckblick', 'mod-bedienung', 'mod-daten', 'mod-auslastung', 'mod-google', 'ki-plan', 'mod-ki', 'mod-auswertung',
           'mathe', 'muster', 'auge', 'karte', 'linsen', 'linse-bruch', 'linse-wasser', 'linse-visier', 'linse-gefuege',
           'linse-chronik', 'qr', 'geraete', 'beispiel', 'start']


def da(ordner, namen, endung):
    return [f'{ordner}/{n}.{endung}' for n in namen if (R / ordner / f'{n}.{endung}').exists()]


def inhalt(f):
    """Bytes einer Datei, bei Text mit einfachen Zeilenenden. So legt Git sie ab, auch von Windows aus."""
    b = (R / f).read_bytes()
    return b.replace(b'\r\n', b'\n') if f.endswith(('.css', '.js', '.webmanifest')) else b


def summe(f):
    return 'sha256-' + base64.b64encode(hashlib.sha256(inhalt(f)).digest()).decode()


def bau():
    css, js = da('css', STILE, 'css'), da('js', SKRIPTE, 'js')
    for ordner, liste, endung in (('css', css, 'css'), ('js', js, 'js')):
        rest = sorted({f'{ordner}/{f.name}' for f in (R / ordner).glob('*.' + endung)} - set(liste))
        if rest:
            sys.exit('Nicht in der Liste von richten.py: ' + ', '.join(rest))
    neben = ['manifest.webmanifest'] + sorted(f'icons/{f.name}' for f in (R / 'icons').glob('*.png')) + sorted(
        f'fonts/{f.name}' for f in (R / 'fonts').glob('*.woff2'))
    ix, sw = (R / 'index.html').read_text(encoding='utf-8'), (R / 'sw.js').read_text(encoding='utf-8')
    ohne = re.sub(r'<!-- (stile|skripte) -->.*?<!-- /\1 -->', '', ix, flags=re.S)
    kern = re.sub(r'/\* liste \*/.*?/\* /liste \*/', '', sw, flags=re.S)
    m = hashlib.sha256((ohne + kern).encode())
    for f in css + js + neben:
        m.update(f.encode())
        m.update(inhalt(f))
    v = m.hexdigest()[:10]
    ix = re.sub(r'<!-- stile -->.*?<!-- /stile -->', lambda _: '<!-- stile -->\n' + '\n'.join(
        f'<link rel="stylesheet" href="{f}?v={v}">' for f in css) + '\n<!-- /stile -->', ix, flags=re.S)
    ix = re.sub(r'<!-- skripte -->.*?<!-- /skripte -->', lambda _: '<!-- skripte -->\n' + '\n'.join(
        f'<script src="{f}?v={v}"></script>' for f in js) + '\n<!-- /skripte -->', ix, flags=re.S)
    # Große Symbole und die der Kurzbefehle holt nur das Betriebssystem beim Installieren, sie müssen nicht offline bereitliegen.
    # Stile und Skripte bekommen eine Prüfsumme: Der Browser lehnt eine Datei ab, die nicht zu dieser Fassung gehört.
    offline = [f for f in neben if not re.search(r'icons/(kurz-|maske-|512)', f)]
    liste = '/* liste */const V=' + json.dumps(v) + ',F=[\n' + ',\n'.join(
        json.dumps(z, ensure_ascii=False) for z in [['./']] + [[f'{f}?v={v}', summe(f)] for f in css + js] + [[f] for f in offline]) + '];/* /liste */'
    sw = re.sub(r'/\* liste \*/.*?/\* /liste \*/', lambda _: liste, sw, flags=re.S)
    return v, ix, sw


if __name__ == '__main__':
    v, ix, sw = bau()
    alt = ((R / 'index.html').read_text(encoding='utf-8'), (R / 'sw.js').read_text(encoding='utf-8'))
    if '--pruefen' in sys.argv:
        ok = alt == (ix, sw)
        print('Fassung', v, 'ist eingetragen' if ok else 'fehlt noch. Bitte python3 werkzeug/richten.py ausführen.')
        sys.exit(0 if ok else 1)
    (R / 'index.html').write_text(ix, encoding='utf-8')
    (R / 'sw.js').write_text(sw, encoding='utf-8')
    print('Fassung', v)
