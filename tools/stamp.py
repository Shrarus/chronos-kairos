#!/usr/bin/env python3
"""Enters all styles and scripts in index.html and sw.js and sets the version from the content.
Run it after every change to css/, js/, fonts/ or icons/: python3 tools/stamp.py
With --check nothing is written, it only reports whether both files are up to date."""
import base64, hashlib, json, pathlib, re, sys

R = pathlib.Path(__file__).resolve().parent.parent
# The order matters: first the basics, then the modules, then map and lenses.
STILE = ['fonts', 'base', 'lenses', 'map', 'arcane', 'rain', 'ultra', 'areas', 'aim', 'lens-faults', 'lens-resources', 'lens-targeting', 'lens-lattice',
         'lens-chronicle', 'mod-ai', 'forecast', 'board', 'board-ritual', 'start', 'devices', 'motion', 'phone',
         'phone-views', 'phone-lenses', 'phone-system']
SKRIPTE = ['signs', 'symbols', 'symbols-1', 'symbols-2', 'symbols-3', 'look', 'store', 'shell', 'ai', 'core', 'charts', 'app', 'features', 'areas', 'mod-metrics', 'mod-minmax', 'mod-planning', 'mod-today',
           'mod-review', 'mod-controls', 'mod-data', 'mod-workload', 'mod-google', 'ai-plan', 'mod-ai', 'mod-evaluation', 'mod-forecast',
           'maths', 'patterns', 'tarot', 'rain', 'ultra', 'motion', 'eye', 'aim', 'map', 'map-phone', 'pieces', 'enemies', 'hologram', 'omens', 'board-styles', 'board', 'board-ritual', 'board-logos', 'lenses', 'lens-shake', 'lens-faults', 'lens-resources', 'lens-targeting', 'lens-lattice',
           'lens-chronicle', 'qr', 'devices', 'example', 'start', 'phone', 'phone-touch', 'motion-views', 'phone-system']


def da(ordner, namen, endung):
    return [f'{ordner}/{n}.{endung}' for n in namen if (R / ordner / f'{n}.{endung}').exists()]


def inhalt(f):
    """Bytes of a file, text with simple line endings. That is how Git stores it, also from Windows."""
    b = (R / f).read_bytes()
    return b.replace(b'\r\n', b'\n') if f.endswith(('.css', '.js', '.webmanifest')) else b


def summe(f):
    return 'sha256-' + base64.b64encode(hashlib.sha256(inhalt(f)).digest()).decode()


def bau():
    css, js = da('css', STILE, 'css'), da('js', SKRIPTE, 'js')
    for ordner, liste, endung in (('css', css, 'css'), ('js', js, 'js')):
        rest = sorted({f'{ordner}/{f.name}' for f in (R / ordner).glob('*.' + endung)} - set(liste))
        if rest:
            sys.exit('Not in the list in stamp.py: ' + ', '.join(rest))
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
    # Only the operating system fetches large icons and those of the shortcuts, when installing. They do not have to be available offline.
    # Styles and scripts get a checksum: the browser refuses a file that does not belong to this version.
    offline = [f for f in neben if not re.search(r'icons/(kurz-|maske-|512)', f)]
    liste = '/* liste */const V=' + json.dumps(v) + ',F=[\n' + ',\n'.join(
        json.dumps(z, ensure_ascii=False) for z in [['./']] + [[f'{f}?v={v}', summe(f)] for f in css + js] + [[f] for f in offline]) + '];/* /liste */'
    sw = re.sub(r'/\* liste \*/.*?/\* /liste \*/', lambda _: liste, sw, flags=re.S)
    return v, ix, sw


if __name__ == '__main__':
    v, ix, sw = bau()
    alt = ((R / 'index.html').read_text(encoding='utf-8'), (R / 'sw.js').read_text(encoding='utf-8'))
    if '--check' in sys.argv:
        ok = alt == (ix, sw)
        print('Version', v, 'is entered' if ok else 'is still missing. Please run python3 tools/stamp.py.')
        sys.exit(0 if ok else 1)
    (R / 'index.html').write_text(ix, encoding='utf-8')
    (R / 'sw.js').write_text(sw, encoding='utf-8')
    print('Version', v)
