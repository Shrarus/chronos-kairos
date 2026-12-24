#!/usr/bin/env python3
"""Baut die App als eine einzige HTML-Datei, die ohne Server und ohne Netz läuft.

    python3 werkzeug/einzeldatei.py Kairos.html
    python3 werkzeug/einzeldatei.py ../Kairos-PRIVAT.html --plan ../sicherung.json

Stile, Skripte, Schriften und das Symbol stecken in der Datei. Die Reihenfolge kommt aus index.html.
Mit --plan bringt die Datei einen Startplan mit (eine Sicherung aus dem Dialog „Speicher“). Er wird nur geladen,
wenn der Browser noch keinen Plan hat. Weil die Datei dann private Daten enthält, muss ihr Name PRIVAT enthalten,
und sie darf nicht im Projektordner liegen."""
import argparse, base64, hashlib, json, pathlib, re, sys

R = pathlib.Path(__file__).resolve().parent.parent

# Läuft vor allen anderen Skripten. Ein vorhandener Plan und eine Verbindung zu GitHub gehen immer vor.
# Chromium verbindet den Speicher einer Seite von file:// erst einige Millisekunden nach dem Öffnen. Wer früher liest,
# sieht bis zum nächsten Laden einen leeren Speicher, und was er schreibt, geht verloren. Deshalb die kurze Pause.
# Die Zahl der Runden begrenzt sie, falls die Uhr steht.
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
    """Der einzige Treffer. Hat sich index.html geändert, soll der Bau abbrechen und nichts Halbes schreiben."""
    l = re.findall(muster, text, flags=re.S)
    if len(l) != 1:
        sys.exit(f'index.html: {was} {len(l)}-mal gefunden, erwartet war genau einmal.')
    return l[0]


def stile(ix):
    t = '\n'.join(lies(f) for f in re.findall(r'<link rel="stylesheet" href="([^"?]+)', eines(r'<!-- stile -->(.*?)<!-- /stile -->', ix, 'Stile')))
    t = re.sub(r'url\(\.\./(fonts/[\w.-]+\.woff2)\)', lambda m: f'url({data_url(m[1], "font/woff2")})', t)
    fremd = [u for u in re.findall(r'url\(\s*["\']?([^)"\']{1,80})', t) if not u.startswith(('data:', '#'))]
    if fremd:
        sys.exit('Diese Verweise in css/ lassen sich nicht einbetten: ' + ', '.join(fremd))
    if '</style' in t.lower():
        sys.exit('In css/ steht „</style“. Das würde die Datei zerschneiden.')
    return t


def skripte(ix):
    l = re.findall(r'<script src="([^"?]+)', eines(r'<!-- skripte -->(.*?)<!-- /skripte -->', ix, 'Skripte'))
    # In Zeichenketten und Mustern bedeutet \x3c dasselbe wie <, beendet aber das Skript nicht.
    return [re.sub(r'<(?=/script|script|!--)', r'\\x3c', lies(f), flags=re.I) for f in l]


def startplan(datei):
    try:
        d = json.loads(pathlib.Path(datei).read_text(encoding='utf-8-sig'))
    except (OSError, ValueError) as e:
        sys.exit(f'Die Sicherung lässt sich nicht lesen: {e.__class__.__name__}')
    gut = isinstance(d, dict) and d.get('v') in (1, 2) and all(
        isinstance(m, dict) and all(isinstance(w, dict) for w in m.values()) for m in (d.get('items'), d.get('x', {})))
    if not gut:
        sys.exit('Diese Datei ist kein Plan aus ChronOS Kairos.')
    cap = d.get('cap') if isinstance(d.get('cap'), (int, float)) and d.get('cap') else 13
    t = json.dumps({'items': d['items'], 'x': d.get('x', {}), 'cap': cap}, ensure_ascii=False, separators=(',', ':'))
    return t.replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029'), len(d['items'])


def urheber():
    """Die Lizenz der Schriften verlangt, dass ihr Hinweis jede Kopie begleitet."""
    t = re.split(r'\n-{20,}\n', lies('fonts/OFL.txt'))[0].strip()
    if '--' in t or 'Open Font License' not in t:
        sys.exit('fonts/OFL.txt hat einen anderen Aufbau als erwartet.')
    return f'<!-- {t} -->\n'


def regeln(csp, css, js):
    """Dieselbe Inhaltsregel wie im Netz. Statt 'self' gelten die Prüfsummen der eingebetteten Teile."""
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
    csp = eines(r'http-equiv="Content-Security-Policy" content="([^"]+)"', ix, 'Inhaltsregel')
    kopf = f'<link rel="icon" type="image/png" href="{data_url("icons/192.png", "image/png")}">\n{urheber()}<style>{css}</style>'
    fuss = (f'<script type="application/json" id="startplan">{plan}</script>\n' if plan else '') + '\n'.join(f'<script>{s}</script>' for s in js)
    ix = re.sub(r'<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>', '', ix)
    ix = ix.replace(csp, regeln(csp, css, js))
    ix = re.sub(r'<!-- stile -->.*?<!-- /stile -->', lambda _: kopf, ix, flags=re.S)
    ix = re.sub(r'<!-- skripte -->.*?<!-- /skripte -->', lambda _: fuss, ix, flags=re.S)
    rest = re.findall(r'(?:src|href)="(?!data:|#|https://)([^"]+)"', re.sub(r'<(script|style)\b.*?</\1>', '', ix, flags=re.S))
    if rest:
        sys.exit('Diese Verweise in index.html zeigen nach außen: ' + ', '.join(rest))
    return ix


def main():
    a = argparse.ArgumentParser(description='Baut die App als eine einzige HTML-Datei.')
    a.add_argument('ziel', type=pathlib.Path, help='Name der neuen Datei, zum Beispiel Kairos.html')
    a.add_argument('--plan', type=pathlib.Path, metavar='SICHERUNG.json', help='Startplan aus einer Sicherung. Das Ziel braucht dann PRIVAT im Namen.')
    o = a.parse_args()
    ziel, plan, zahl = o.ziel.resolve(), None, 0
    if ziel.suffix.lower() not in ('.html', '.htm'):
        sys.exit('Das Ziel braucht die Endung .html.')
    if ziel == R / 'index.html':
        sys.exit('index.html gehört zum Projekt und wird nicht überschrieben.')
    if o.plan:
        if 'PRIVAT' not in ziel.name:
            sys.exit('Mit --plan enthält die Datei deinen Plan. Ihr Name muss deshalb PRIVAT enthalten, zum Beispiel Kairos-PRIVAT.html.')
        if ziel.is_relative_to(R):
            sys.exit('Mit --plan enthält die Datei deinen Plan. Speichere sie außerhalb des Projektordners, damit sie nicht veröffentlicht wird.')
        plan, zahl = startplan(o.plan)
    t = bau(plan)
    with open(ziel, 'w', encoding='utf-8', newline='\n') as f:
        f.write(t)
    print(f'{ziel}, {len(t.encode()) / 1e6:.1f} MB' + (f', mit Startplan ({zahl} Einträge). Diese Datei ist privat.' if plan else ', ohne Plan.'))


if __name__ == '__main__':
    main()
