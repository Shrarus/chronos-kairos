#!/usr/bin/env python3
"""Prüft den Projektordner, bevor er veröffentlicht wird. Alles in diesem Ordner ist danach für jeden lesbar.

    python3 werkzeug/pruefen.py
    python3 werkzeug/pruefen.py --woerter ../woerter.txt    zusätzlich eigene Wörter suchen, eines je Zeile
    python3 werkzeug/pruefen.py --verlauf                   auch alle früheren Fassungen in Git
    python3 werkzeug/pruefen.py --netz                      auch die Links ins Netz aufrufen

Gesucht wird nach Schlüsseln, Mailadressen, privaten Links, Plänen und Sicherungen, Pfaden von Entwicklerrechnern,
unsicheren Stellen im Programm, fremden Adressen und kaputten Links in den Anleitungen.
Gemeldet werden nur Datei, Zeile und Grund, nie der Fund selbst. Rückgabewert 1, sobald etwas gefunden wird."""
import argparse, json, os, pathlib, re, subprocess, sys, unicodedata, urllib.request

R = pathlib.Path(__file__).resolve().parent.parent
AUS = {'.git', 'node_modules', '.bild', '__pycache__'}  # steht in .gitignore oder gehört zu Git
TEXT = {'.js', '.css', '.html', '.py', '.md', '.json', '.webmanifest', '.yml', '.yaml', '.sh', '.txt', '.svg', '.xml', '.csv', ''}

# Echte Schlüssel sind lang. Die kurzen, erfundenen Schlüssel der Prüfungen fallen deshalb nicht darunter.
# Ada Muster ist die erfundene Person in den Pfaden der Prüfungen.
GEHEIM = [
    ('Schlüssel von Anthropic', r'sk-ant-[A-Za-z0-9_-]{32,}'),
    ('Schlüssel von OpenRouter', r'sk-or-(?:v1-)?[A-Za-z0-9]{32,}'),
    ('Schlüssel von OpenAI', r'sk-(?!ant-|or-)(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{32,}'),
    ('Schlüssel von Google', r'AIza[A-Za-z0-9_-]{35}|AQ\.[A-Za-z0-9_-]{40,}|GOCSPX-[A-Za-z0-9_-]{20,}'),
    ('Schlüssel von GitHub', r'gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,}'),
    ('Schlüssel eines anderen Dienstes', r'xox[abprs]-[A-Za-z0-9-]{20,}|AKIA[A-Z0-9]{16}|hf_[A-Za-z0-9]{30,}|gsk_[A-Za-z0-9]{40,}|glpat-[A-Za-z0-9_-]{20,}'),
    ('privater Schlüssel', r'-----BEGIN [A-Z ]*PRIVATE KEY-----'),
    ('Anmeldetoken', r'eyJ[A-Za-z0-9_-]{16,}\.eyJ[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}'),
    ('Zugangsdaten im Klartext', r'(?i)\b(?:api[_-]?key|secret|token|passwor[dt]|kennwort)\b["\']?\s*[:=]\s*["\'][A-Za-z0-9+/_=-]{32,}["\']'),
    ('Pfad eines Entwicklerrechners', r'(?<![\w.])/(?:home|Users)/(?!linuxbrew/|ada/)[A-Za-z][\w.-]*/|[A-Za-z]:\\{1,2}Users\\{1,2}(?!\\|Ada Muster|x\b)'),
    ('Link auf eine private Seite', r'claude\.ai/(?:code|artifacts?|public/artifacts?|chat|share|project)\b|chatgpt\.com/(?:c|share|g)/'),
]
MAIL = re.compile(r'(?<![\w.+-])[\w.+-]+@(?:[\w-]+\.)+[A-Za-z]{2,}(?![\w-])')
MAIL_FREI = re.compile(r'(?i)@(?:[\w-]+\.)*example\.(?:com|org|net)$|\.(?:example|invalid|test)$|^git@github\.com$|^noreply@|noreply\.github\.com$')

# Rechner, die im Programm vorkommen dürfen: Anbieter und die Seiten, auf denen man dort einen Schlüssel bekommt
ERLAUBT = {
    'api.github.com', 'github.com', 'docs.github.com', 'api.anthropic.com', 'platform.claude.com', 'claude.ai', 'api.openai.com', 'platform.openai.com',
    'chatgpt.com', 'generativelanguage.googleapis.com', 'aistudio.google.com', 'gemini.google.com', 'openrouter.ai', 'ollama.com', 'calendar.google.com',
    'www.w3.org', 'localhost', '127.0.0.1', 'shrarus.github.io', 'support.claude.com', 'code.claude.com'}
UNSICHER = [
    ('schreibt ungeprüftes HTML', r'\b(?:innerHTML|outerHTML)\s*(?:\+?=(?!=))|\.(?:insertAdjacentHTML|setHTMLUnsafe|createContextualFragment)\s*\(|\bsrcdoc\s*='),
    ('führt Text als Programm aus', r'(?<![\w.$])eval\s*\(|\bnew\s+Function\s*\(|\bset(?:Timeout|Interval)\s*\(\s*["\'`]|\bjavascript:(?!alert)'),
    ('document.write', r'\bdocument\s*\.\s*write(?:ln)?\s*\('),
]
# Die eine Stelle, durch die alles HTML geht. P.h hat dort jeden Wert schon maskiert.
TOR = 'el.innerHTML=tt?tt.createHTML(s):s'

fund = []


def melde(datei, zeile, grund):
    f = (str(datei).replace(os.sep, '/'), zeile, grund)
    if f not in fund:
        fund.append(f)


def dateien():
    for ordner, unter, namen in os.walk(R):
        unter[:] = sorted(u for u in unter if u not in AUS)
        for n in sorted(namen):
            yield (pathlib.Path(ordner) / n).relative_to(R)


def glatt(t):
    return unicodedata.normalize('NFC', t).casefold()


def lies_woerter(datei):
    p = pathlib.Path(datei).resolve()
    if p.is_relative_to(R):
        sys.exit('Die Wortliste liegt im Projektordner und würde mit veröffentlicht. Lege sie an einen anderen Ort.')
    l = [glatt(z.strip()) for z in p.read_text(encoding='utf-8-sig').splitlines() if z.strip() and not z.startswith('#')]
    kurz = [w for w in l if len(w) < 3]
    if kurz:
        print(f'Hinweis: {len(kurz)} Wörter mit weniger als drei Zeichen bleiben außen vor.')
    l = [r'\s+'.join(re.escape(t) for t in w.split()) for w in l if len(w) >= 3]
    print(f'{len(l)} eigene Wörter geladen.')
    # ganze Wörter, auch mit angehängtem s oder es
    return re.compile(r'(?<!\w)(?:' + '|'.join(l) + r')(?:e?s)?(?!\w)') if l else None


def pruefe_text(text, datei, woerter, zeile=None, muster=True):
    """Sucht in einem Text. zeile: feste Zeilennummer, sonst wird mitgezählt. muster=False: nur die eigenen Wörter."""
    for nr, z in enumerate(text.split('\n'), 1):
        nr = nr if zeile is None else zeile
        for grund, m in GEHEIM if muster else ():
            if re.search(m, z):
                melde(datei, nr, grund)
        # In der Liste der fremden Pakete stehen Hinweise ihrer Verfasser, manchmal mit deren Mailadresse
        if muster and not str(datei).endswith('package-lock.json') and any(not MAIL_FREI.search(a) for a in MAIL.findall(z)):
            melde(datei, nr, 'Mailadresse')
        if woerter and woerter.search(glatt(z)):
            melde(datei, nr, 'Wort aus der eigenen Liste')
    if woerter and zeile is None and woerter.search(glatt(' '.join(text.split()))) and not any(f[0] == str(datei) and 'Liste' in f[2] for f in fund):
        melde(datei, 0, 'Wort aus der eigenen Liste, über einen Zeilenumbruch hinweg')


def pruefe_name(f, woerter):
    n = f.name.lower()
    if 'privat' in n and 'private' not in n:
        melde(f, 0, 'Der Dateiname sagt PRIVAT')
    if n in ('plan.json', '.env') or ('sicherung' in n or 'backup' in n) and not n.endswith('.xml') or n.endswith(('.pem', '.key', '.p12', '.bak', '.orig')):
        melde(f, 0, 'Das sieht nach einem Plan, einer Sicherung oder einem Schlüssel aus')
    if woerter and woerter.search(glatt(str(f).replace('_', ' ').replace('-', ' '))):
        melde(f, 0, 'Wort aus der eigenen Liste im Namen')
    if (R / f).is_symlink():
        melde(f, 0, 'Verknüpfung, die auf einen anderen Ort zeigt')


def ist_plan(text):
    try:
        d = json.loads(text)
    except ValueError:
        return False
    return isinstance(d, dict) and isinstance(d.get('d', d), dict) and isinstance(d.get('d', d).get('items'), dict)


def pruefe_programm(f, text):
    """Nur für das, was im Browser läuft: index.html, sw.js, css/ und js/."""
    for nr, z in enumerate(text.split('\n'), 1):
        rest = z.replace(TOR, '') if f.as_posix() == 'js/kern.js' else z
        for grund, m in UNSICHER:
            if re.search(m, rest):
                melde(f, nr, grund)
        for host in re.findall(r'(?:https?|wss?):\\?/\\?/([A-Za-z0-9.-]+)', z):
            if host.lower() not in ERLAUBT:
                melde(f, nr, 'Adresse eines Rechners, der nicht auf der Liste steht (ERLAUBT in werkzeug/pruefen.py)')
    if f.name == 'index.html':
        for nr, z in enumerate(text.split('\n'), 1):
            if re.search(r'<script(?![^>]*\bsrc=)', z) or re.search(r'<[a-z][^>]*\son[a-z]+\s*=', z) or '<style' in z:
                melde(f, nr, 'eingebettetes Skript oder Stil')
        csp = re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', text)
        if not csp or "default-src 'none'" not in csp[1] or "script-src 'self';" not in csp[1] or "require-trusted-types-for 'script'" not in csp[1]:
            melde(f, 0, 'Die Inhaltsregel (Content-Security-Policy) fehlt oder ist aufgeweicht')


def anker(text):
    """Die Sprungmarken, die GitHub aus den Überschriften macht"""
    da, ohne = {}, re.sub(r'```.*?```', '', text, flags=re.S)
    for t in re.findall(r'^#{1,6}\s+(.+?)\s*#*$', ohne, flags=re.M):
        t = re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', t)
        t = re.sub(r'[^\w\- ]', '', t.strip().lower()).replace(' ', '-')
        da[t] = da.get(t, -1) + 1
        yield t if not da[t] else f'{t}-{da[t]}'
    yield from re.findall(r'<a (?:name|id)="([^"]+)"', text)


def pruefe_links(f, text, netz):
    ohne = re.sub(r'```.*?```|`[^`\n]*`', lambda m: re.sub(r'[^\n]', ' ', m[0]), text, flags=re.S)
    for nr, z in enumerate(ohne.split('\n'), 1):
        for u in re.findall(r'\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)|(?:src|href)="([^"]+)"', z):
            u = u[0] or u[1]
            if u.startswith(('http://', 'https://')):
                if netz and 'OWNER' not in u and not erreichbar(u):
                    melde(f, nr, 'Link ins Netz antwortet nicht: ' + u)
                continue
            if re.match(r'[a-z]+:', u):
                melde(f, nr, 'Link mit ungewöhnlichem Anfang')
                continue
            pfad, _, marke = u.partition('#')
            ziel = (R / f.parent / pfad).resolve() if pfad else R / f
            if not ziel.is_relative_to(R) or not ziel.exists():
                melde(f, nr, 'Link führt ins Leere: ' + u)
            elif marke and ziel.suffix == '.md' and marke not in set(anker(ziel.read_text(encoding='utf-8'))):
                melde(f, nr, 'Diese Überschrift gibt es nicht: ' + u)


def erreichbar(u):
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20) as a:
            return a.status < 400
    except urllib.error.HTTPError as e:
        return e.code in (401, 403, 405, 429)  # da, aber nur für Browser oder nach Anmeldung
    except (OSError, ValueError):
        return False


def pruefe_verlauf(woerter):
    """Wer das Projekt veröffentlicht, veröffentlicht auch jede frühere Fassung, jede Beschreibung und die Mailadressen der Commits."""
    r = subprocess.run(['git', '-C', str(R), 'log', '--all', '-p', '--no-color', '--unified=0', '--format=%x01%h%n%ae%n%ce%n%B%x02'],
                       capture_output=True, encoding='utf-8', errors='replace')
    if r.returncode:
        sys.exit('Git liefert keinen Verlauf. Ist das ein Git-Projekt mit mindestens einem Commit?')
    zahl = 0
    for teil in r.stdout.split('\x01')[1:]:
        kopf, _, rest = teil.partition('\x02')
        h, autor, setzer, *text = kopf.split('\n')
        zahl += 1
        if any(not MAIL_FREI.search(a) for a in (autor, setzer)):
            melde(f'Commit {h}', 0, 'Mailadresse in den Angaben zur Person')
        pruefe_text('\n'.join(text), f'Commit {h}, Beschreibung', woerter, 0)
        datei = ''
        for z in rest.split('\n'):
            if z.startswith('+++ '):
                datei = z[6:] if z != '+++ /dev/null' else ''
                if datei:
                    alt = len(fund)
                    pruefe_name(pathlib.PurePosixPath(datei), woerter)
                    fund[alt:] = [(f'Commit {h}, {n}', nr, g) for n, nr, g in fund[alt:]]
            elif z.startswith('+') and datei and pathlib.PurePosixPath(datei).name != 'OFL.txt':
                pruefe_text(z[1:], f'Commit {h}, {datei}', woerter, 0)
    print(f'{zahl} Commits im Verlauf durchgesehen.')


def main():
    a = argparse.ArgumentParser(description='Prüft den Projektordner vor dem Veröffentlichen.')
    a.add_argument('--woerter', metavar='DATEI', help='eigene Wörter, eines je Zeile. Die Datei muss außerhalb des Projekts liegen.')
    a.add_argument('--verlauf', action='store_true', help='auch alle früheren Fassungen in Git durchsehen')
    a.add_argument('--netz', action='store_true', help='auch die Links ins Netz aufrufen')
    o = a.parse_args()
    woerter = lies_woerter(o.woerter) if o.woerter else None

    zahl = 0
    for f in dateien():
        zahl += 1
        pruefe_name(f, woerter)
        roh = (R / f).read_bytes()
        if f.suffix.lower() not in TEXT:
            # In Bildern stehen manchmal Pfade oder Texte. Gesucht wird nur nach dem, was dort nicht zufällig vorkommt.
            t = roh.decode('latin-1')
            for grund, m in GEHEIM:
                if re.search(m, t):
                    melde(f, 0, grund)
            continue
        try:
            text = roh.decode('utf-8')
        except UnicodeDecodeError:
            melde(f, 0, 'kein UTF-8')
            continue
        # Die Lizenz der Schriften nennt ihre Verfasser, und in dieser Datei hier stehen die Muster selbst
        pruefe_text(text, f, woerter, muster=f.name != 'OFL.txt' and f.as_posix() != 'werkzeug/pruefen.py')
        if f.suffix == '.json' and ist_plan(text):
            melde(f, 0, 'Diese Datei enthält einen Plan')
        if f.parts[0] in ('js', 'css') or f.as_posix() in ('index.html', 'sw.js', 'manifest.webmanifest'):
            pruefe_programm(f, text)
        if f.suffix == '.md':
            pruefe_links(f, text, o.netz)
    if not (R / '.nojekyll').exists():
        melde('.nojekyll', 0, 'fehlt. GitHub Pages würde die Seite sonst umbauen')

    r = subprocess.run([sys.executable, str(R / 'werkzeug/richten.py'), '--pruefen'], capture_output=True, encoding='utf-8')
    if r.returncode:
        melde('index.html', 0, (r.stdout + r.stderr).strip() or 'richten.py --pruefen schlägt fehl')
    if o.verlauf:
        pruefe_verlauf(woerter)

    for datei, zeile, grund in fund:
        print(f'{datei}{":" + str(zeile) if zeile else ""}: {grund}')
    print(f'{zahl} Dateien geprüft, ' + (f'{len(fund)} Funde. Bitte erst beheben, dann veröffentlichen.' if fund else 'nichts gefunden.'))
    sys.exit(1 if fund else 0)


if __name__ == '__main__':
    main()
