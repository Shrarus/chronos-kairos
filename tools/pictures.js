/* Makes the pictures in docs/pictures/ again, all from the invented example plan (js/example.js).
   node tools/pictures.js                all of them, which takes two to three minutes
   node tools/pictures.js map phone      only these: map board ultra targeting lens lenses ai phone
   Needs Playwright like the tests, see tests/README.md. The answer of the AI is in the script below, nobody is asked. */
const T = require('../tests/lib'),
  S = require('../tests/ai-server'),
  {ok} = T,
  fs = require('fs'),
  path = require('path');
const ZIEL = path.join(T.WURZEL, 'docs/pictures'),
  GRENZE = 390000;
const JETZT = '2027-09-15T08:12:00',
  UI = {start: {weg: 1, hin: 1}};
let plan = null;

const auf = async o => {
  if (!plan) {
    const t = await T.auf({plan: 'leer', jetzt: JETZT, ui: UI});
    plan = await t.p.evaluate(() => JSON.parse(JSON.stringify(Beispiel.plan())));
    await t.c.close();
  }
  return T.auf({w: 1440, h: 900, dsf: 2, plan, jetzt: JETZT, look: 'nacht', ansicht: 'schlachtfeld', ui: UI, ...o});
};
/* At this moment none of the moving figures covers a label */
const ruhe = async t => {
  await t.p.clock.runFor(2600);
  await t.p.clock.fastForward(31400);
  await t.p.clock.runFor(1000);
};
const foto = async (t, x = {}) => (await t.p.screenshot(x)).toString('base64');

/* Puts screenshots on one sheet and saves it as WebP, as good as possible below the limit.
   teile: [{bild, x, y, b, h, rund}] in pixels of the finished sheet */
async function blatt(name, breite, hoehe, teile) {
  const t = await T.auf({plan: 'leer', ui: UI, ansicht: 'heute', mv: false, stumm: true});
  const url = await t.p.evaluate(
    async ({breite, hoehe, teile, grenze}) => {
      const c = document.createElement('canvas'),
        g = c.getContext('2d');
      c.width = breite;
      c.height = hoehe;
      g.imageSmoothingQuality = 'high';
      for (const q of teile) {
        const i = new Image();
        i.src = 'data:image/png;base64,' + q.bild;
        await i.decode();
        g.save();
        if (q.rund) {
          g.beginPath();
          g.roundRect(q.x, q.y, q.b, q.h, q.rund);
          g.clip();
        }
        g.drawImage(i, q.x, q.y, q.b, q.h);
        g.restore();
        if (q.rund) {
          g.strokeStyle = '#3a4a52';
          g.lineWidth = 3;
          g.beginPath();
          g.roundRect(q.x + 1.5, q.y + 1.5, q.b - 3, q.h - 3, q.rund);
          g.stroke();
        }
      }
      for (let guete = 0.94; guete > 0.3; guete -= 0.03) {
        const u = c.toDataURL('image/webp', guete);
        if (u.length * 0.75 < grenze) return u;
      }
      return '';
    },
    {breite, hoehe, teile, grenze: GRENZE},
  );
  await t.c.close();
  if (!ok(name+' fits below the limit', url.startsWith('data:image/webp'))) return;
  fs.mkdirSync(ZIEL, {recursive: true});
  const b = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(path.join(ZIEL, name + '.webp'), b);
  console.log(`${name}.webp, ${breite} × ${hoehe}, ${Math.round(b.length / 1000)} kB`);
}

/* The proposal in the picture. The app assigns the numbers of the entries, so they are looked up only there. */
const drehbuch = nr => {
  const frist = (id, wert, grund) => ({nr: nr[id], felder: [{feld: 'ende', wert}], grund});
  return [
    {
      text: 'From mid-October to early November you need 50 hours and have 48. The garden shed, the exam and the guide fall into the same weeks. Two things can wait without any goal missing its deadline.',
      rufe: [
        {
          name: 'plan_aendern',
          ein: {
            titel: 'Free up October',
            grund:
              'The garden shed and the exam keep their dates. The guide gets two more weeks, and the trial run still starts as planned.',
            neu: [],
            aendern: [
              frist('bsp-bau-11', '2027-11-20', 'No other step is waiting for the boards.'),
              frist('bsp-ein-e2', '2027-11-16', 'There is still enough time before the trial run in January.'),
              frist('bsp-ein-6', '2027-11-10', 'Five hours that do not fit into October.'),
              frist('bsp-ein-8', '2027-11-16', 'Follows the chapter.'),
            ],
            verschieben: [],
            teilen: [
              {
                nr: nr['bsp-bau-8'],
                teile: [
                  {titel: 'Dig the holes and set the formwork', stunden: '3', ende: '2027-09-17'},
                  {titel: 'Pour the concrete and smooth it', stunden: '4', ende: '2027-09-19'},
                ],
                grund: 'Postponed three times and too big for one evening.',
              },
            ],
            messziele: [],
            werte: [],
            stunden_je_woche: 0,
            fragen: [],
          },
        },
      ],
    },
  ];
};

const BILD = {
  // The Mission Board: trees from the front and turned, below them the church drawing and the microchip
  board: async () => {
    const t = await auf({ansicht: 'missionen', h: 1000}),
      ab = {clip: {x: 180, y: 0, width: 1260, height: 1000}},
      teile = [],
      dazu = async () => teile.push({bild: await foto(t, ab), x: (teile.length % 2) * 1290, y: teile.length < 2 ? 0 : 1028, b: 1270, h: 1008, rund: 14});
    await ruhe(t);
    await dazu();
    await t.p.evaluate(() => P.mod.board.drehe(-42, -13));
    await ruhe(t);
    await dazu();
    for (const blick of [-30, 34]) {
      await t.p.click('[data-act="mb.stil"]');
      await t.p.mouse.move(700, 990);
      await t.p.evaluate(b => P.mod.board.drehe(b, -11), blick);
      await ruhe(t);
      await dazu();
    }
    await blatt('board', 2560, 2036, teile);
  },
  // The buildings of the look Ultra arcane rain behind four views
  ultra: async () => {
    const teile = [];
    for (const [i, ansicht] of ['schlachtfeld', 'missionen', 'heute', 'optimierer'].entries()) {
      const t = await auf({ansicht, look: 'ultra'});
      await t.p.clock.runFor(4000);
      if (ansicht === 'missionen') await t.p.evaluate(() => P.mod.board.drehe(-26, -10));
      await ruhe(t);
      teile.push({bild: await foto(t), x: (i % 2) * 1290, y: i < 2 ? 0 : 814, b: 1270, h: 794, rund: 14});
      await t.c.close();
    }
    await blatt('ultra', 2560, 1608, teile);
  },
  map: async () => {
    const t = await auf({h: 1000});
    await ruhe(t);
    // Map with the bar of layers, without the cut-off table below it
    const height = await t.p.evaluate(() => Math.round(document.querySelector('#theatre .layers').getBoundingClientRect().bottom)),
      h = Math.round((height * 2400) / 1440);
    await blatt('map', 2400, h, [{bild: await foto(t, {clip: {x: 0, y: 0, width: 1440, height}}), x: 0, y: 0, b: 2400, h}]);
  },

  /* The large map while the pointer rests on Targeting */
  targeting: async () => {
    const t = await auf({});
    await t.p.click('#expandZ');
    await ruhe(t);
    await t.p.hover('[data-linse="visier"]');
    await t.p.clock.runFor(2600);
    const clip = await t.p.evaluate(() => {
      const r = document.getElementById('theatre').getBoundingClientRect();
      return {x: r.x, y: r.y, width: r.width, height: Math.min(r.height, innerHeight - r.y)};
    });
    await blatt('targeting', 2400, Math.round((clip.height * 2400) / clip.width), [{bild: await foto(t, {clip}), x: 0, y: 0, b: 2400, h: Math.round((clip.height * 2400) / clip.width)}]);
  },

  lens: async () => {
    const t = await auf({linse: 'visier'});
    await t.p.clock.runFor(2600);
    await blatt('lens', 2400, 1500, [{bild: await foto(t), x: 0, y: 0, b: 2400, h: 1500}]);
  },

  /* The four other lenses, only the drawing area without the panel */
  lenses: async () => {
    const teile = [];
    for (const [i, id] of ['bruch', 'gefuege', 'wasser', 'chronik'].entries()) {
      const t = await auf({linse: id});
      await t.p.clock.runFor(2600);
      const clip = await t.p.evaluate(() => {
        const r = document.getElementById('linse').getBoundingClientRect(),
          b = Linsen.O.b;
        return {x: r.x, y: r.y, width: b.w, height: b.h};
      });
      const b = 1180,
        h = Math.round((b * clip.height) / clip.width);
      teile.push({bild: await foto(t, {clip}), x: (i % 2) * (b + 40), y: Math.floor(i / 2) * (h + 40), b, h, rund: 18});
      await t.c.close();
    }
    const e = teile[3];
    await blatt('lenses', e.x + e.b, e.y + e.h, teile);
  },

  ai: async () => {
    S.zurueck();
    const t = await auf({w: 1280, h: 1356, ansicht: 'ki', netz: S.netz, lager: S.lager('claude')}),
      p = t.p;
    const nr = await p.evaluate(() => Object.fromEntries(P.items().map(x => [x.id, KiPlan.nr(x.id)])));
    S.antworte(drehbuch(nr));
    await p.fill('#ki-t', 'October is getting too full. What can wait?');
    await p.press('#ki-t', 'Control+Enter');
    for (let n = 0; n < 80 && !(await p.evaluate(() => document.querySelector('.kv') && document.querySelector('.ki-lauf').hidden)); n++)
      await p.clock.runFor(100);
    await p.clock.runFor(1500);
    ok('The script follows the provider’s rules', !S.fehler.length, S.fehler);
    ok(
      'all lines are valid',
      await p.evaluate(() => document.querySelectorAll('.kv-z').length === 5 && !document.querySelector('.kv-z .bad')),
      await p.evaluate(() => document.querySelector('.kv')?.innerText),
    );
    await blatt('ai', 2064, 2187, [{bild: await foto(t), x: 0, y: 0, b: 2064, h: 2187}]);
  },

  /* The map, the same map after a shake, the day and a lens */
  phone: async () => {
    const teile = [],
      b = 620,
      h = Math.round((b * 844) / 390);
    for (const [i, o] of [{}, {stoss: 0.7}, {ansicht: 'heute'}, {linse: 'bruch'}].entries()) {
      const t = await auf({w: 390, h: 844, touch: true, ...o});
      await ruhe(t);
      await t.p.evaluate(() => P.mod.motion.zu());
      if (o.stoss) {
        await t.p.evaluate(k => P.mod.motion.schuettle(k), o.stoss);
        await t.p.clock.runFor(4000);
      }
      await t.p.clock.runFor(600);
      teile.push({bild: await foto(t), x: i * (b + 36), y: 0, b, h, rund: 46});
      await t.c.close();
    }
    await blatt('phone', 4 * b + 3 * 36, h, teile);
  },
};

const wahl = process.argv.slice(2);
T.teile(BILD, wahl.length ? wahl.join(',') : undefined);
