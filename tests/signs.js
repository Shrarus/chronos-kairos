/* The falling signs: the list, the drawings, the document about their origin, and the key in the app */
const fs = require('fs'), path = require('path'), T = require('./lib'), {ok} = T;
T.run(async () => {
  const t = await T.auf({plan: 'leer', ansicht: 'heute'}), {p} = t;
  const r = await p.evaluate(() => ({
    n: Zeichen.LISTE.map(z => z.k + ' ' + z.n), jeKultur: Object.fromEntries(Object.keys(Zeichen.KULTUR).map(k => [Zeichen.KULTUR[k], Zeichen.LISTE.filter(z => z.k === k).length])),
    aus: Zeichen.LISTE.filter(z => {const q = Zeichen.punkte(z.d); return q.length < 5 || q.some(([x, y]) => !(Math.abs(x) <= 1.08 && Math.abs(y) <= 1.08))}).map(z => z.n),
    gleich: Zeichen.LISTE.length - new Set(Zeichen.LISTE.map(z => z.d)).size
  }));
  ok('more than a hundred signs from nine origins', r.n.length > 100 && Object.keys(r.jeKultur).length === 9, r.jeKultur);
  ok('every sign has a name of its own', new Set(r.n).size === r.n.length);
  ok('every sign can be drawn and stays in its field', !r.aus.length, r.aus);
  ok('no drawing twice', r.gleich === 0, r.gleich);
  const doc = fs.readFileSync(path.join(T.WURZEL, 'docs/signs.md'), 'utf8').split('\n').filter(z => /^\| [^|]+ \| \d+ \|/.test(z)).map(z => +z.split('|')[2]);
  ok('docs/signs.md counts the same', doc.join() === Object.values(r.jeKultur).join(), [doc, r.jeKultur]);
  /* The rain draws them, also without motion */
  ok('something falls', await p.evaluate(() => {Look.probe(40); const c = document.getElementById('rain'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 40; return n > 2000}));
  ok('one frame stays cheap', await p.evaluate(() => {const a = performance.now(); for (let i = 0; i < 30; i++) Look.probe(i * 3.7); return (performance.now() - a) / 30}) < 25);
  await p.evaluate(() => {document.getElementById('keyDialog').showModal(); document.getElementById('zeichenZ').open = true});
  await p.waitForFunction(() => document.querySelectorAll('.zz li').length > 0);
  ok('the key shows all of them with names', (await p.locator('.zz li').count()) === r.n.length);
});
