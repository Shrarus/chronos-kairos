/* Führt die Prüfungen aus, höchstens zwei zugleich, und zeigt nur Fehler und eine Zusammenfassung.
   node tests/lauf.js                    alles
   node tests/lauf.js bruch ki           nur diese Dateien
   node tests/lauf.js bruch:zonen,netz   nur diese Teile einer Datei
   node tests/lauf.js --ohne-tempo       ohne die Zeitmessungen, sinnvoll auf langsamen oder geteilten Rechnern
   Eine Datei in tests/ gilt als Prüfung, wenn sie T.run, T.teile oder process.exit aufruft. Bei T.teile läuft jeder Teil für sich.
   Der Rückgabewert ist 1, sobald etwas fehlschlägt. */
const {spawn, spawnSync} = require('child_process'),
  fs = require('fs'),
  path = require('path');
const ZUGLEICH = 2,
  GRENZE = 180000;
const HELFER = ['lauf', 'lib'];
/* Dieselbe Prüfung unter anderen Bedingungen */
const FAELLE = {
  alle: [{args: ['1440', 'arkan']}, {args: ['390', 'arkan']}, {args: ['844', 'nacht', '390']}],
  klick: [{}, {env: {HANDY: '1'}}, {env: {LEER: '1'}}],
  abgleich: [{}, {env: {SHA1: '1'}}],
  notfall: [{}, {env: {SHA1: '1'}}],
};

const wahl = process.argv.slice(2).filter(a => !a.startsWith('--')),
  ohneTempo = process.argv.includes('--ohne-tempo');
const text = n => fs.readFileSync(path.join(__dirname, n + '.js'), 'utf8');
const alle = fs
  .readdirSync(__dirname)
  .filter(f => f.endsWith('.js'))
  .map(f => f.slice(0, -3))
  .filter(n => !HELFER.includes(n) && /\bT\.(run|teile)\(|\brun\(|process\.exit\(/.test(text(n)));

function auftraege(n, teile) {
  if (text(n).includes('T.teile(')) {
    const da = spawnSync(process.execPath, [path.join(__dirname, n + '.js'), '--teile'], {encoding: 'utf8'})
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
      aus += `\nNach ${GRENZE / 1000} Sekunden abgebrochen.`;
      k.kill('SIGKILL');
    }, GRENZE);
    k.on('close', code => {
      clearTimeout(uhr);
      const z = aus.match(/(\d+) gut, (\d+) schlecht/);
      fertig({...a, code, aus, gut: z ? +z[1] : 0, schlecht: z ? +z[2] : 0, s: (Date.now() - start) / 1000});
    });
  });
}

(async () => {
  const falsch = wahl.map(w => w.split(':')[0]).filter(n => !alle.includes(n));
  if (falsch.length) {
    console.log('Diese Prüfung gibt es nicht: ' + falsch.join(', ') + '\nEs gibt: ' + alle.join(', '));
    process.exit(2);
  }
  let liste = wahl.length ? wahl.flatMap(w => auftraege(w.split(':')[0], w.split(':')[1]?.split(','))) : alle.flatMap(n => auftraege(n));
  if (ohneTempo) liste = liste.filter(a => !a.tempo);
  const start = Date.now(),
    erg = [],
    zeige = () => process.stdout.isTTY && process.stdout.write(`\r${erg.length} von ${liste.length} fertig `);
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
  /* Gemessen wird am Ende und allein, sonst stören sich die Zeiten */
  await nimm(liste.filter(a => a.tempo));
  const kaputt = erg.filter(e => e.code),
    summe = f => erg.reduce((s, e) => s + e[f], 0);
  console.log(`\n${erg.length} Läufe, ${summe('gut')} Prüfungen gut, ${summe('schlecht')} schlecht, ${Math.round((Date.now() - start) / 1000)} s`);
  if (kaputt.length) console.log('Fehlgeschlagen: ' + kaputt.map(e => e.name).join(', '));
  process.exit(kaputt.length ? 1 : 0);
})();
