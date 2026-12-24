#!/usr/bin/env python3
"""Builds the app as a single HTML file that runs without a server and without a network.

    python3 tools/onefile.py Kairos.html
    python3 tools/onefile.py ../Kairos-PRIVATE.html --plan ../backup.json

Styles, scripts, fonts and the icon are inside the file. The order comes from index.html.
With --plan the file brings a starting plan (a backup from the “Storage” window). It is loaded only
if the browser has no plan yet. Because the file then contains private data, its name must contain PRIVATE,
and it must not be in the project folder."""
import argparse, base64, hashlib, json, pathlib, re, sys

R = pathlib.Path(__file__).resolve().parent.parent

# Runs before all other scripts. An existing plan and a connection to GitHub always come first.
# Chromium connects the storage of a page from file:// only a few milliseconds after it opens. Whoever reads earlier
# sees empty storage until the next load, and whatever they write is lost. That is why there is a short pause.
# The number of rounds limits it in case the clock stands still.
SAAT = """'use strict';
for (let n = 0, t = performance.now(); n < 2e6 && performance.now() - t < 40; n++);
try {
  const s = document.getElementById('startplan'), da = k => localStorage.getItem(k) || sessionStorage.getItem(k);
  if (s && !da('kairos2-daten') && !da('kairos2-zugang')) localStorage.setItem('kairos2-daten', '{"d":' + s.textContent + ',"b":null}');
} catch (_) {}
"""


def lies(f):
    return (R / f).read_text(encoding='utf-8')


def data_url(f, art):
    return f'data:{art};base64,' + base64.b64encode((R / f).read_bytes()).decode()


def summe(text):
    return "'sha256-" + base64.b64encode(hashlib.sha256(text.encode('utf-8')).digest()).decode() + "'"


def eines(muster, text, was):
    """The only match. If index.html has changed, the build should stop and not write anything half done."""
    l = re.findall(muster, text, flags=re.S)
    if len(l) != 1:
        sys.exit(f'index.html: {was} found {len(l)} times, expected exactly once.')
    return l[0]


def stile(ix):
    t = '\n'.join(lies(f) for f in re.findall(r'<link rel="stylesheet" href="([^"?]+)', eines(r'<!-- stile -->(.*?)<!-- /stile -->', ix, 'styles')))
    t = re.sub(r'url\(\.\./(fonts/[\w.-]+\.woff2)\)', lambda m: f'url({data_url(m[1], "font/woff2")})', t)
    fremd = [u for u in re.findall(r'url\(\s*["\']?([^)"\']{1,80})', t) if not u.startswith(('data:', '#'))]
    if fremd:
        sys.exit('These references in css/ cannot be embedded: ' + ', '.join(fremd))
    if '</style' in t.lower():
        sys.exit('css/ contains “</style”. That would cut the file apart.')
    return t


def skripte(ix):
    l = re.findall(r'<script src="([^"?]+)', eines(r'<!-- skripte -->(.*?)<!-- /skripte -->', ix, 'scripts'))
    # In strings and patterns \x3c means the same as <, but does not end the script.
    return [re.sub(r'<(?=/script|script|!--)', r'\\x3c', lies(f), flags=re.I) for f in l]


def startplan(datei):
    try:
        d = json.loads(pathlib.Path(datei).read_text(encoding='utf-8-sig'))
    except (OSError, ValueError) as e:
        sys.exit(f'The backup cannot be read: {e.__class__.__name__}')
    gut = isinstance(d, dict) and d.get('v') in (1, 2) and all(
        isinstance(m, dict) and all(isinstance(w, dict) for w in m.values()) for m in (d.get('items'), d.get('x', {})))
    if not gut:
        sys.exit('This file is not a plan from ChronOS Kairos.')
    cap = d.get('cap') if isinstance(d.get('cap'), (int, float)) and d.get('cap') else 13
    t = json.dumps({'items': d['items'], 'x': d.get('x', {}), 'cap': cap}, ensure_ascii=False, separators=(',', ':'))
    return t.replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029'), len(d['items'])


def urheber():
    """The license of the fonts requires its notice to be part of every copy."""
    t = re.split(r'\n-{20,}\n', lies('fonts/OFL.txt'))[0].strip()
    if '--' in t or 'Open Font License' not in t:
        sys.exit('fonts/OFL.txt has a different structure than expected.')
    return f'<!-- {t} -->\n'


def regeln(csp, css, js):
    """The same Content-Security-Policy as on the web. Instead of 'self' the checksums of the embedded parts apply."""
    neu = []
    for r in csp.split(';'):
        name, *werte = r.split()
        werte = [w for w in werte if w != "'self'"]
        if name == 'script-src':
            werte += [summe(s) for s in js]
        elif name == 'style-src':
            werte += [summe(css)]
        elif name == 'font-src':
            werte += ['data:']
        elif name in ('manifest-src', 'worker-src'):
            continue
        neu.append(' '.join([name, *(werte or ["'none'"])]))
    return '; '.join(neu)


def bau(plan=None):
    ix, css, js = lies('index.html'), None, None
    css, js = stile(ix), [SAAT, *skripte(ix)]
    csp = eines(r'http-equiv="Content-Security-Policy" content="([^"]+)"', ix, 'Content-Security-Policy')
    kopf = f'<link rel="icon" type="image/png" href="{data_url("icons/192.png", "image/png")}">\n{urheber()}<style>{css}</style>'
    fuss = (f'<script type="application/json" id="startplan">{plan}</script>\n' if plan else '') + '\n'.join(f'<script>{s}</script>' for s in js)
    ix = re.sub(r'<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>', '', ix)
    ix = ix.replace(csp, regeln(csp, css, js))
    ix = re.sub(r'<!-- stile -->.*?<!-- /stile -->', lambda _: kopf, ix, flags=re.S)
    ix = re.sub(r'<!-- skripte -->.*?<!-- /skripte -->', lambda _: fuss, ix, flags=re.S)
    rest = re.findall(r'(?:src|href)="(?!data:|#|https://)([^"]+)"', re.sub(r'<(script|style)\b.*?</\1>', '', ix, flags=re.S))
    if rest:
        sys.exit('These references in index.html point outside: ' + ', '.join(rest))
    return ix


def main():
    a = argparse.ArgumentParser(description='Builds the app as a single HTML file.')
    a.add_argument('ziel', type=pathlib.Path, help='name of the new file, for example Kairos.html')
    a.add_argument('--plan', type=pathlib.Path, metavar='BACKUP.json', help='starting plan from a backup. The target then needs PRIVATE in its name.')
    o = a.parse_args()
    ziel, plan, zahl = o.ziel.resolve(), None, 0
    if ziel.suffix.lower() not in ('.html', '.htm'):
        sys.exit('The target must end in .html.')
    if ziel == R / 'index.html':
        sys.exit('index.html is part of the project and is not overwritten.')
    if o.plan:
        if 'PRIVAT' not in ziel.name:  # the German PRIVAT still counts
            sys.exit('With --plan the file contains your plan. So its name must contain PRIVATE, for example Kairos-PRIVATE.html.')
        if ziel.is_relative_to(R):
            sys.exit('With --plan the file contains your plan. Save it outside the project folder so that it is not published.')
        plan, zahl = startplan(o.plan)
    t = bau(plan)
    with open(ziel, 'w', encoding='utf-8', newline='\n') as f:
        f.write(t)
    print(f'{ziel}, {len(t.encode()) / 1e6:.1f} MB' + (f', with a starting plan (entries: {zahl}). This file is private.' if plan else ', without a plan.'))


if __name__ == '__main__':
    main()
