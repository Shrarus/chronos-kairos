#!/usr/bin/env python3
"""Checks the project folder before it is published. After that, everyone can read everything in this folder.

    python3 tools/check.py
    python3 tools/check.py --words ../words.txt      also search for your own words, one per line
    python3 tools/check.py --history                   also all earlier versions in Git
    python3 tools/check.py --links                      also open the links to the web

It looks for keys, email addresses, private links, plans and backups, paths of developer machines,
unsafe places in the code, unknown addresses and broken links in the documentation.
It reports only file, line and reason, never the finding itself. Exit code 1 as soon as something is found."""
import argparse, json, os, pathlib, re, subprocess, sys, unicodedata, urllib.request

R = pathlib.Path(__file__).resolve().parent.parent
AUS = {'.git', 'node_modules', '.bild', '__pycache__'}  # in .gitignore or part of Git
TEXT = {'.js', '.css', '.html', '.py', '.md', '.json', '.webmanifest', '.yml', '.yaml', '.sh', '.txt', '.svg', '.xml', '.csv', ''}

# Real keys are long. So the short, invented keys of the tests do not count.
# Ada Sample is the invented person in the paths of the tests. In earlier versions the name was Ada Muster.
GEHEIM = [
    ('Anthropic key', r'sk-ant-[A-Za-z0-9_-]{32,}'),
    ('OpenRouter key', r'sk-or-(?:v1-)?[A-Za-z0-9]{32,}'),
    ('OpenAI key', r'sk-(?!ant-|or-)(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{32,}'),
    ('Google key', r'AIza[A-Za-z0-9_-]{35}|AQ\.[A-Za-z0-9_-]{40,}|GOCSPX-[A-Za-z0-9_-]{20,}'),
    ('GitHub key', r'gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,}'),
    ('key of another service', r'xox[abprs]-[A-Za-z0-9-]{20,}|AKIA[A-Z0-9]{16}|hf_[A-Za-z0-9]{30,}|gsk_[A-Za-z0-9]{40,}|glpat-[A-Za-z0-9_-]{20,}'),
    ('private key', r'-----BEGIN [A-Z ]*PRIVATE KEY-----'),
    ('sign-in token', r'eyJ[A-Za-z0-9_-]{16,}\.eyJ[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}'),
    ('credentials in plain text', r'(?i)\b(?:api[_-]?key|secret|token|passwor[dt]|kennwort)\b["\']?\s*[:=]\s*["\'][A-Za-z0-9+/_=-]{32,}["\']'),
    ('path of a developer machine', r'(?<![\w.])/(?:home|Users)/(?!linuxbrew/|ada/)[A-Za-z][\w.-]*/|[A-Za-z]:\\{1,2}Users\\{1,2}(?!\\|Ada (?:Sample|Muster)|x\b)'),
    ('link to a private page', r'claude\.ai/(?:code|artifacts?|public/artifacts?|chat|share|project)\b|chatgpt\.com/(?:c|share|g)/'),
]
MAIL = re.compile(r'(?<![\w.+-])[\w.+-]+@(?:[\w-]+\.)+[A-Za-z]{2,}(?![\w-])')
MAIL_FREI = re.compile(r'(?i)@(?:[\w-]+\.)*example\.(?:com|org|net)$|\.(?:example|invalid|test)$|^git@github\.com$|^noreply@|noreply\.github\.com$')

# Hosts that may appear in the app: providers and the pages where you get a key from them
ERLAUBT = {
    'api.github.com', 'github.com', 'docs.github.com', 'api.anthropic.com', 'platform.claude.com', 'claude.ai', 'api.openai.com', 'platform.openai.com',
    'chatgpt.com', 'generativelanguage.googleapis.com', 'aistudio.google.com', 'gemini.google.com', 'openrouter.ai', 'ollama.com', 'calendar.google.com',
    'www.w3.org', 'localhost', '127.0.0.1', 'shrarus.github.io', 'support.claude.com', 'code.claude.com'}
UNSICHER = [
    ('writes unchecked HTML', r'\b(?:innerHTML|outerHTML)\s*(?:\+?=(?!=))|\.(?:insertAdjacentHTML|setHTMLUnsafe|createContextualFragment)\s*\(|\bsrcdoc\s*='),
    ('runs text as code', r'(?<![\w.$])eval\s*\(|\bnew\s+Function\s*\(|\bset(?:Timeout|Interval)\s*\(\s*["\'`]|\bjavascript:(?!alert)'),
    ('document.write', r'\bdocument\s*\.\s*write(?:ln)?\s*\('),
]
# The one place all HTML passes through. P.h has already escaped every value there.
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
        sys.exit('The word list is in the project folder and would be published too. Put it somewhere else.')
    l = [glatt(z.strip()) for z in p.read_text(encoding='utf-8-sig').splitlines() if z.strip() and not z.startswith('#')]
    kurz = [w for w in l if len(w) < 3]
    if kurz:
        print(f'Note: {len(kurz)} words with fewer than three characters are left out.')
    l = [r'\s+'.join(re.escape(t) for t in w.split()) for w in l if len(w) >= 3]
    print(f'{len(l)} of your own words loaded.')
    # whole words, also with s or es at the end
    return re.compile(r'(?<!\w)(?:' + '|'.join(l) + r')(?:e?s)?(?!\w)') if l else None


def pruefe_text(text, datei, woerter, zeile=None, muster=True):
    """Searches a text. zeile: a fixed line number, otherwise lines are counted. muster=False: only your own words."""
    for nr, z in enumerate(text.split('\n'), 1):
        nr = nr if zeile is None else zeile
        for grund, m in GEHEIM if muster else ():
            if re.search(m, z):
                melde(datei, nr, grund)
        # The list of third-party packages contains notes from their authors, sometimes with their email address
        if muster and not str(datei).endswith('package-lock.json') and any(not MAIL_FREI.search(a) for a in MAIL.findall(z)):
            melde(datei, nr, 'email address')
        if woerter and woerter.search(glatt(z)):
            melde(datei, nr, 'word from your own list')
    if woerter and zeile is None and woerter.search(glatt(' '.join(text.split()))) and not any(f[0] == str(datei) and 'list' in f[2] for f in fund):
        melde(datei, 0, 'word from your own list, across a line break')


def pruefe_name(f, woerter):
    n = f.name.lower()
    if 'privat' in n:  # PRIVATE, and PRIVAT from the German version
        melde(f, 0, 'the file name says PRIVATE')
    if n in ('plan.json', '.env') or ('sicherung' in n or 'backup' in n) and not n.endswith('.xml') or n.endswith(('.pem', '.key', '.p12', '.bak', '.orig')):
        melde(f, 0, 'this looks like a plan, a backup or a key')
    if woerter and woerter.search(glatt(str(f).replace('_', ' ').replace('-', ' '))):
        melde(f, 0, 'word from your own list in the name')
    if (R / f).is_symlink():
        melde(f, 0, 'link that points to another place')


def ist_plan(text):
    try:
        d = json.loads(text)
    except ValueError:
        return False
    return isinstance(d, dict) and isinstance(d.get('d', d), dict) and isinstance(d.get('d', d).get('items'), dict)


def pruefe_programm(f, text):
    """Only for what runs in the browser: index.html, sw.js, css/ and js/."""
    for nr, z in enumerate(text.split('\n'), 1):
        rest = z.replace(TOR, '') if f.as_posix() == 'js/core.js' else z
        for grund, m in UNSICHER:
            if re.search(m, rest):
                melde(f, nr, grund)
        for host in re.findall(r'(?:https?|wss?):\\?/\\?/([A-Za-z0-9.-]+)', z):
            if host.lower() not in ERLAUBT:
                melde(f, nr, 'address of a host that is not on the list (ERLAUBT in tools/check.py)')
    if f.name == 'index.html':
        for nr, z in enumerate(text.split('\n'), 1):
            if re.search(r'<script(?![^>]*\bsrc=)', z) or re.search(r'<[a-z][^>]*\son[a-z]+\s*=', z) or '<style' in z:
                melde(f, nr, 'inline script or style')
        csp = re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', text)
        if not csp or "default-src 'none'" not in csp[1] or "script-src 'self';" not in csp[1] or "require-trusted-types-for 'script'" not in csp[1]:
            melde(f, 0, 'the Content-Security-Policy is missing or weakened')


def anker(text):
    """The anchors GitHub makes from the headings"""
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
                    melde(f, nr, 'link to the web does not answer: ' + u)
                continue
            if re.match(r'[a-z]+:', u):
                melde(f, nr, 'link with an unusual beginning')
                continue
            pfad, _, marke = u.partition('#')
            ziel = (R / f.parent / pfad).resolve() if pfad else R / f
            if not ziel.is_relative_to(R) or not ziel.exists():
                melde(f, nr, 'link leads nowhere: ' + u)
            elif marke and ziel.suffix == '.md' and marke not in set(anker(ziel.read_text(encoding='utf-8'))):
                melde(f, nr, 'this heading does not exist: ' + u)


def erreichbar(u):
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20) as a:
            return a.status < 400
    except urllib.error.HTTPError as e:
        return e.code in (401, 403, 405, 429)  # there, but only for browsers or after signing in
    except (OSError, ValueError):
        return False


def pruefe_verlauf(woerter):
    """Publishing the project also publishes every earlier version, every message and the email addresses of the commits."""
    r = subprocess.run(['git', '-C', str(R), 'log', '--all', '-p', '--no-color', '--unified=0', '--format=%x01%h%n%ae%n%ce%n%B%x02'],
                       capture_output=True, encoding='utf-8', errors='replace')
    if r.returncode:
        sys.exit('Git returns no history. Is this a Git project with at least one commit?')
    zahl = 0
    for teil in r.stdout.split('\x01')[1:]:
        kopf, _, rest = teil.partition('\x02')
        h, autor, setzer, *text = kopf.split('\n')
        zahl += 1
        if any(not MAIL_FREI.search(a) for a in (autor, setzer)):
            melde(f'Commit {h}', 0, 'email address in the personal details')
        pruefe_text('\n'.join(text), f'Commit {h}, message', woerter, 0)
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
    print(f'{zahl} commits in the history searched.')


def main():
    a = argparse.ArgumentParser(description='Checks the project folder before it is published.')
    a.add_argument('--words', metavar='FILE', help='your own words, one per line. The file must be outside the project.')
    a.add_argument('--history', action='store_true', help='also search all earlier versions in Git')
    a.add_argument('--links', action='store_true', help='also open the links to the web')
    o = a.parse_args()
    woerter = lies_woerter(o.words) if o.words else None

    zahl = 0
    for f in dateien():
        zahl += 1
        pruefe_name(f, woerter)
        roh = (R / f).read_bytes()
        if f.suffix.lower() not in TEXT:
            # Pictures sometimes contain paths or texts. Search only for what does not appear there by chance.
            t = roh.decode('latin-1')
            for grund, m in GEHEIM:
                if re.search(m, t):
                    melde(f, 0, grund)
            continue
        try:
            text = roh.decode('utf-8')
        except UnicodeDecodeError:
            melde(f, 0, 'not UTF-8')
            continue
        # The license of the fonts names their authors, and this file here contains the patterns themselves
        pruefe_text(text, f, woerter, muster=f.name != 'OFL.txt' and f.as_posix() != 'tools/check.py')
        if f.suffix == '.json' and ist_plan(text):
            melde(f, 0, 'this file contains a plan')
        if f.parts[0] in ('js', 'css') or f.as_posix() in ('index.html', 'sw.js', 'manifest.webmanifest'):
            pruefe_programm(f, text)
        if f.suffix == '.md':
            pruefe_links(f, text, o.links)
    if not (R / '.nojekyll').exists():
        melde('.nojekyll', 0, 'is missing. Without it GitHub Pages would rebuild the site')

    r = subprocess.run([sys.executable, str(R / 'tools/stamp.py'), '--check'], capture_output=True, encoding='utf-8')
    if r.returncode:
        melde('index.html', 0, (r.stdout + r.stderr).strip() or 'stamp.py --check fails')
    if o.history:
        pruefe_verlauf(woerter)

    for datei, zeile, grund in fund:
        print(f'{datei}{":" + str(zeile) if zeile else ""}: {grund}')
    print(f'{zahl} files checked, ' + (f'findings: {len(fund)}. Please fix them before you publish.' if fund else 'nothing found.'))
    sys.exit(1 if fund else 0)


if __name__ == '__main__':
    main()
