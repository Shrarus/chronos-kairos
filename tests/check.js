/* The check before publishing (tools/check.py) on a copy with built-in mistakes. The fake keys are created only here in memory. */
const T = require('./lib'),
  {ok} = T,
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');
const oben = fs.mkdtempSync(path.join(os.tmpdir(), 'kairos-')),
  K = path.join(oben, 'projekt');
process.on('exit', () => fs.rmSync(oben, {recursive: true, force: true}));
const NICHT = /(^|[\\/])(\.git|\.bild|node_modules|__pycache__|bilder|check\.js)$/;
const neu = () => {
  fs.rmSync(K, {recursive: true, force: true});
  fs.cpSync(T.WURZEL, K, {recursive: true, filter: q => !NICHT.test(path.relative(T.WURZEL, q))});
  fs.writeFileSync(path.join(K, 'README.md'), '# Title\n\n[top](#title)\n');
  for (const f of ['SECURITY.md', 'desktop/README.md']) fs.rmSync(path.join(K, f), {force: true});
  fs.rmSync(path.join(K, 'docs'), {recursive: true, force: true});
  spawnSync(PY, [path.join(K, 'tools/stamp.py')]);
};
const PY = process.env.PYTHON || 'python3',
  laufe = (...a) => {
    const r = spawnSync(PY, [path.join(K, 'tools/check.py'), ...a], {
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
  ok('the clean copy passes', r.code === 0, r.text);
  /* [file, content, reported place, secret part that must never appear in the output] */
  const F = [
    ['docs/a.md', 'one\ntwo sk-' + 'ant-api03-' + x('Ab3_', 12), 'docs/a.md:2: Anthropic key', 'Ab3_Ab3_'],
    ['docs/b.md', 'sk-' + 'proj-' + x('Zz9', 14), 'docs/b.md:1: OpenAI key', 'Zz9Zz9'],
    ['docs/c.md', 'sk-' + 'or-v1-' + x('0af1', 16), 'docs/c.md:1: OpenRouter key', '0af10af1'],
    ['docs/d.md', 'AI' + 'za' + x('Qw3rt', 7), 'docs/d.md:1: Google key', 'Qw3rtQw3rt'],
    ['tests/e.js', '// gh' + 'p_' + x('a1B2', 9), 'tests/e.js:1: GitHub key', 'a1B2a1B2'],
    ['docs/f.md', 'github' + '_pat_' + x('11AA_', 12), 'docs/f.md:1: GitHub key', '11AA_11AA_'],
    ['tests/g.js', 'const api_key="' + x('q7Z', 12) + '"', 'tests/g.js:1: credentials in plain text', 'q7Zq7Z'],
    ['docs/h.md', 'Write to first.last' + '@' + 'firma.de', 'docs/h.md:1: email address', 'first.last'],
    ['docs/i.md', 'https://claude' + '.ai/code/abc', 'docs/i.md:1: link to a private page', 'code/abc'],
    ['tools/j.sh', 'cd /ho' + 'me/someone/project', 'tools/j.sh:1: path of a developer machine', 'someone'],
    ['docs/k.md', 'C:' + '\\Users\\someone\\x', 'docs/k.md:1: path of a developer machine', 'someone'],
    ['Kairos-PRIVATE.html', 'x', 'Kairos-PRIVATE.html: the file name says PRIVATE'],
    ['Kairos-PRIVAT.html', 'x', 'Kairos-PRIVAT.html: the file name says PRIVATE'],
    ['plan.json', '{}', 'plan.json: this looks like a plan'],
    ['docs/stand.json', '{"v":2,"items":{"a":{"t":"x"}}}', 'docs/stand.json: this file contains a plan'],
    ['docs/bild.png', '\u0089PNG /ho' + 'me/someone/picture', 'docs/bild.png: path of a developer machine', 'someone'],
    [
      'docs/l.md',
      '[gone](missing.md) and [heading](../README.md#does-not-exist) and [good](../README.md#title)',
      'docs/l.md:1: link leads nowhere: missing.md',
    ],
    ['docs/l.md', '[heading](../README.md#does-not-exist)', 'docs/l.md:1: this heading does not exist'],
    ['js/charts.js', "document.querySelector('p').inner" + 'HTML=text', 'js/charts.js:1: writes unchecked HTML'],
    ['js/charts.js', '\nev' + 'al(text)', 'js/charts.js:2: runs text as code'],
    ['js/charts.js', "fetch('https://fremd.example/x')", 'js/charts.js:1: address of a host'],
    ['js/fremd.js', '1', 'index.html: Not in the list in stamp.py'],
  ];
  for (const [f, inhalt, erwartet, geheim] of F) {
    const alt = fs.existsSync(path.join(K, f)) ? fs.readFileSync(path.join(K, f)) : null;
    setze(f, inhalt);
    r = laufe();
    ok('found: '+erwartet, r.code === 1 && r.text.includes(erwartet), r.text);
    if (geheim) ok('the finding is not shown: '+f, !r.text.includes(geheim), r.text);
    if (alt) fs.writeFileSync(path.join(K, f), alt);
    else fs.rmSync(path.join(K, f));
  }
  ok('clean again afterwards', laufe().code === 0);
  /* Your own words */
  const liste = path.join(oben, 'woerter.txt');
  fs.writeFileSync(liste, '# Comment\nSamplename\nGrand Café\n');
  setze('docs/m.md', 'one\n\nby SAMPLENAMES hand\n');
  setze('docs/n.md', 'a grand\ncafé');
  r = laufe('--words', liste);
  ok('your own word with file and line', r.code === 1 && r.text.includes('docs/m.md:3: word from your own list'), r.text);
  ok('also across the line break', r.text.includes('docs/n.md: word from your own list'), r.text);
  ok('the word itself stays secret', !/samplename|café/i.test(r.text), r.text);
  setze('docs/m.md', 'Samplenamelist');
  fs.rmSync(path.join(K, 'docs/n.md'));
  ok('only whole words', laufe('--words', liste).code === 0);
  setze('woerter.txt', 'abc');
  ok('a word list in the project is refused', laufe('--words', path.join(K, 'woerter.txt')).code === 1);
  fs.rmSync(path.join(K, 'woerter.txt'));
  /* History: a small replacement program plays Git */
  if (process.platform !== 'win32') {
    const git = (autor, datei, zeile) => {
      const commit = [
        '\x01abc1234',
        autor,
        'noreply@github.com',
        'First version',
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
    r = laufe('--history');
    ok('clean history', r.code === 0 && r.text.includes('1 commits'), r.text);
    git('someone' + '@' + 'firma.de', 'plan.json', 'gh' + 'p_' + x('a1B2', 9));
    r = laufe('--history');
    ok('email address in the history', r.text.includes('Commit abc1234: email address'), r.text);
    ok('key in the history', r.text.includes('Commit abc1234, plan.json: GitHub key'), r.text);
    ok('plan in the history', r.text.includes('Commit abc1234, plan.json: this looks like a plan'), r.text);
  }
});
