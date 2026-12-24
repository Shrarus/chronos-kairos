/* Runs the tests, at most two at a time, and only shows errors and a summary.
   node tests/run.js                    everything
   node tests/run.js faults ai          only these files
   node tests/run.js faults:zonen,netz  only these parts of a file
   node tests/run.js --no-timing         without the time measurements, useful on slow or shared computers
   A file in tests/ counts as a test if it calls T.run, T.teile or process.exit. With T.teile every part runs on its own.
   The exit code is 1 as soon as something fails. */
const {spawn, spawnSync} = require('child_process'),
  fs = require('fs'),
  path = require('path');
const ZUGLEICH = 2,
  GRENZE = 180000;
const HELFER = ['run', 'lib'];
/* The same test under other conditions */
const FAELLE = {
  views: [{args: ['1440', 'arkan']}, {args: ['390', 'arkan']}, {args: ['844', 'nacht', '390']}],
  clicks: [{}, {env: {HANDY: '1'}}, {env: {LEER: '1'}}],
  sync: [{}, {env: {SHA1: '1'}}],
  recovery: [{}, {env: {SHA1: '1'}}],
};

const wahl = process.argv.slice(2).filter(a => !a.startsWith('--')),
  ohneTempo = process.argv.includes('--no-timing');
const text = n => fs.readFileSync(path.join(__dirname, n + '.js'), 'utf8');
const alle = fs
  .readdirSync(__dirname)
  .filter(f => f.endsWith('.js'))
  .map(f => f.slice(0, -3))
  .filter(n => !HELFER.includes(n) && /\bT\.(run|teile)\(|\brun\(|process\.exit\(/.test(text(n)));

function auftraege(n, teile) {
  if (text(n).includes('T.teile(')) {
    const da = spawnSync(process.execPath, [path.join(__dirname, n + '.js'), '--parts'], {encoding: 'utf8'})
      .stdout.trim()
      .split(' ');
    return (FAELLE[n] || [{}]).flatMap(f => (teile || da).map(t => ({n, ...f, args: [t], name: [n, t, ...Object.keys(f.env || {})].join(' '), tempo: t === 'tempo'})));
  }
  return (FAELLE[n] || [{}]).map(f => ({n, ...f, name: [n, ...(f.args || []), ...Object.keys(f.env || {})].join(' ')}));
}

function starte(a) {
  return new Promise(fertig => {
    const start = Date.now(),
      k = spawn(process.execPath, [path.join(__dirname, a.n + '.js'), ...(a.args || [])], {env: {...process.env, ...a.env}});
    let aus = '';
    k.stdout.on('data', d => (aus += d));
    k.stderr.on('data', d => (aus += d));
    const uhr = setTimeout(() => {
      aus += `\nStopped after ${GRENZE / 1000} seconds.`;
      k.kill('SIGKILL');
    }, GRENZE);
    k.on('close', code => {
      clearTimeout(uhr);
      const z = aus.match(/(\d+) good, (\d+) bad/);
      fertig({...a, code, aus, gut: z ? +z[1] : 0, schlecht: z ? +z[2] : 0, s: (Date.now() - start) / 1000});
    });
  });
}

(async () => {
  const falsch = wahl.map(w => w.split(':')[0]).filter(n => !alle.includes(n));
  if (falsch.length) {
    console.log('This test does not exist: '+falsch.join(', ')+'\nAvailable: '+alle.join(', '));
    process.exit(2);
  }
  let liste = wahl.length ? wahl.flatMap(w => auftraege(w.split(':')[0], w.split(':')[1]?.split(','))) : alle.flatMap(n => auftraege(n));
  if (ohneTempo) liste = liste.filter(a => !a.tempo);
  const start = Date.now(),
    erg = [],
    zeige = () => process.stdout.isTTY && process.stdout.write(`\r${erg.length} of ${liste.length} done `);
  const nimm = async schlange => {
    for (let a; (a = schlange.shift()); ) {
      const e = await starte(a);
      erg.push(e);
      if (e.code) console.log(`\n✗ ${e.name}\n${e.aus.trim().replace(/^/gm, '  ')}`);
      zeige();
    }
  };
  zeige();
  const viele = liste.filter(a => !a.tempo);
  await Promise.all(Array.from({length: ZUGLEICH}, () => nimm(viele)));
  /* Time is measured at the end and alone, otherwise the times disturb each other */
  await nimm(liste.filter(a => a.tempo));
  const kaputt = erg.filter(e => e.code),
    summe = f => erg.reduce((s, e) => s + e[f], 0);
  console.log(`\n${erg.length} runs, ${summe('gut')} checks good, ${summe('schlecht')} bad, ${Math.round((Date.now() - start) / 1000)} s`);
  if (kaputt.length) console.log('Failed: '+kaputt.map(e => e.name).join(', '));
  process.exit(kaputt.length ? 1 : 0);
})();
