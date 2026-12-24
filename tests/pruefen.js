/* Die Prüfung vor dem Veröffentlichen (werkzeug/pruefen.py) an einer Kopie mit eingebauten Fehlern. Die falschen Schlüssel entstehen erst hier im Speicher. */
const T = require('./lib'),
  {ok} = T,
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');
const oben = fs.mkdtempSync(path.join(os.tmpdir(), 'kairos-')),
  K = path.join(oben, 'projekt');
process.on('exit', () => fs.rmSync(oben, {recursive: true, force: true}));
const NICHT = /(^|[\\/])(\.git|\.bild|node_modules|__pycache__|bilder|pruefen\.js)$/;
const neu = () => {
  fs.rmSync(K, {recursive: true, force: true});
  fs.cpSync(T.WURZEL, K, {recursive: true, filter: q => !NICHT.test(path.relative(T.WURZEL, q))});
  fs.writeFileSync(path.join(K, 'README.md'), '# Titel\n\n[oben](#titel)\n');
  for (const f of ['README.de.md', 'SECURITY.md']) fs.rmSync(path.join(K, f), {force: true});
  fs.rmSync(path.join(K, 'docs'), {recursive: true, force: true});
  spawnSync(PY, [path.join(K, 'werkzeug/richten.py')]);
};
const PY = process.env.PYTHON || 'python3',
  laufe = (...a) => {
    const r = spawnSync(PY, [path.join(K, 'werkzeug/pruefen.py'), ...a], {
      encoding: 'utf8',
      env: {...process.env, PATH: oben + path.delimiter + process.env.PATH},
    });
    return {code: r.status, text: (r.stdout || '') + (r.stderr || '')};
  };
const setze = (f, t) => {
    fs.mkdirSync(path.dirname(path.join(K, f)), {recursive: true});
    fs.writeFileSync(path.join(K, f), t);
  },
  x = (z, n) => z.repeat(n);
T.run(async () => {
  neu();
  let r = laufe();
  ok('die saubere Kopie besteht', r.code === 0, r.text);
  /* [Datei, Inhalt, gemeldete Stelle, geheimer Teil, der nie in der Ausgabe stehen darf] */
  const F = [
    ['docs/a.md', 'eins\nzwei sk-' + 'ant-api03-' + x('Ab3_', 12), 'docs/a.md:2: Schlüssel von Anthropic', 'Ab3_Ab3_'],
    ['docs/b.md', 'sk-' + 'proj-' + x('Zz9', 14), 'docs/b.md:1: Schlüssel von OpenAI', 'Zz9Zz9'],
    ['docs/c.md', 'sk-' + 'or-v1-' + x('0af1', 16), 'docs/c.md:1: Schlüssel von OpenRouter', '0af10af1'],
    ['docs/d.md', 'AI' + 'za' + x('Qw3rt', 7), 'docs/d.md:1: Schlüssel von Google', 'Qw3rtQw3rt'],
    ['tests/e.js', '// gh' + 'p_' + x('a1B2', 9), 'tests/e.js:1: Schlüssel von GitHub', 'a1B2a1B2'],
    ['docs/f.md', 'github' + '_pat_' + x('11AA_', 12), 'docs/f.md:1: Schlüssel von GitHub', '11AA_11AA_'],
    ['tests/g.js', 'const api_key="' + x('q7Z', 12) + '"', 'tests/g.js:1: Zugangsdaten im Klartext', 'q7Zq7Z'],
    ['docs/h.md', 'Schreib an vorname.nachname' + '@' + 'firma.de', 'docs/h.md:1: Mailadresse', 'vorname.nachname'],
    ['docs/i.md', 'https://claude' + '.ai/code/abc', 'docs/i.md:1: Link auf eine private Seite', 'code/abc'],
    ['werkzeug/j.sh', 'cd /ho' + 'me/jemand/projekt', 'werkzeug/j.sh:1: Pfad eines Entwicklerrechners', 'jemand'],
    ['docs/k.md', 'C:' + '\\Users\\jemand\\x', 'docs/k.md:1: Pfad eines Entwicklerrechners', 'jemand'],
    ['Kairos-PRIVAT.html', 'x', 'Kairos-PRIVAT.html: Der Dateiname sagt PRIVAT'],
    ['plan.json', '{}', 'plan.json: Das sieht nach einem Plan'],
    ['docs/stand.json', '{"v":2,"items":{"a":{"t":"x"}}}', 'docs/stand.json: Diese Datei enthält einen Plan'],
    ['docs/bild.png', '\u0089PNG /ho' + 'me/jemand/bild', 'docs/bild.png: Pfad eines Entwicklerrechners', 'jemand'],
    [
      'docs/l.md',
      '[weg](fehlt.md) und [Marke](../README.md#gibt-es-nicht) und [gut](../README.md#titel)',
      'docs/l.md:1: Link führt ins Leere: fehlt.md',
    ],
    ['docs/l.md', '[Marke](../README.md#gibt-es-nicht)', 'docs/l.md:1: Diese Überschrift gibt es nicht'],
    ['js/dia.js', "document.querySelector('p').inner" + 'HTML=text', 'js/dia.js:1: schreibt ungeprüftes HTML'],
    ['js/dia.js', '\nev' + 'al(text)', 'js/dia.js:2: führt Text als Programm aus'],
    ['js/dia.js', "fetch('https://fremd.example/x')", 'js/dia.js:1: Adresse eines Rechners'],
    ['js/fremd.js', '1', 'index.html: Nicht in der Liste von richten.py'],
  ];
  for (const [f, inhalt, erwartet, geheim] of F) {
    const alt = fs.existsSync(path.join(K, f)) ? fs.readFileSync(path.join(K, f)) : null;
    setze(f, inhalt);
    r = laufe();
    ok('gefunden: ' + erwartet, r.code === 1 && r.text.includes(erwartet), r.text);
    if (geheim) ok('Fund wird nicht gezeigt: ' + f, !r.text.includes(geheim), r.text);
    if (alt) fs.writeFileSync(path.join(K, f), alt);
    else fs.rmSync(path.join(K, f));
  }
  ok('danach wieder sauber', laufe().code === 0);
  /* Eigene Wörter */
  const liste = path.join(oben, 'woerter.txt');
  fs.writeFileSync(liste, '# Kommentar\nMustername\nGroßes Vorhaben\n');
  setze('docs/m.md', 'eins\n\nvon MUSTERNAMES Hand\n');
  setze('docs/n.md', 'ein großes\nVorhaben');
  r = laufe('--woerter', liste);
  ok('eigenes Wort mit Datei und Zeile', r.code === 1 && r.text.includes('docs/m.md:3: Wort aus der eigenen Liste'), r.text);
  ok('auch über den Zeilenumbruch', r.text.includes('docs/n.md: Wort aus der eigenen Liste'), r.text);
  ok('das Wort selbst bleibt geheim', !/mustername|vorhaben/i.test(r.text), r.text);
  setze('docs/m.md', 'Musternamenliste');
  fs.rmSync(path.join(K, 'docs/n.md'));
  ok('nur ganze Wörter', laufe('--woerter', liste).code === 0);
  setze('woerter.txt', 'abc');
  ok('Wortliste im Projekt wird abgelehnt', laufe('--woerter', path.join(K, 'woerter.txt')).code === 1);
  fs.rmSync(path.join(K, 'woerter.txt'));
  /* Verlauf: ein kleines Ersatzprogramm spielt Git */
  if (process.platform !== 'win32') {
    const git = (autor, datei, zeile) => {
      const commit = [
        '\x01abc1234',
        autor,
        'noreply@github.com',
        'Erste Fassung',
        '\x02',
        '--- /dev/null',
        '+++ b/' + datei,
        '@@ -0,0 +1 @@',
        '+' + zeile,
        '',
      ];
      fs.writeFileSync(path.join(oben, 'verlauf.txt'), commit.join('\n'));
      fs.writeFileSync(path.join(oben, 'git'), '#!/bin/sh\ncat "$(dirname "$0")/verlauf.txt"\n', {mode: 0o755});
    };
    git('1+a@users.noreply.github.com', 'x.js', 'const a=1');
    r = laufe('--verlauf');
    ok('sauberer Verlauf', r.code === 0 && r.text.includes('1 Commits'), r.text);
    git('jemand' + '@' + 'firma.de', 'plan.json', 'gh' + 'p_' + x('a1B2', 9));
    r = laufe('--verlauf');
    ok('Mailadresse im Verlauf', r.text.includes('Commit abc1234: Mailadresse'), r.text);
    ok('Schlüssel im Verlauf', r.text.includes('Commit abc1234, plan.json: Schlüssel von GitHub'), r.text);
    ok('Plan im Verlauf', r.text.includes('Commit abc1234, plan.json: Das sieht nach einem Plan'), r.text);
  }
});
