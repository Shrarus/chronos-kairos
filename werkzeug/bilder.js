/* Macht die Bilder in docs/bilder/ neu, alle aus dem erfundenen Beispielplan (js/beispiel.js).
   node werkzeug/bilder.js                alle, das dauert zwei bis drei Minuten
   node werkzeug/bilder.js karte handy    nur diese: karte linse linsen ki handy
   Braucht Playwright wie die Tests, siehe tests/README.md. Die Antwort der KI steht unten im Drehbuch, gefragt wird niemand. */
const T = require('../tests/lib'),
  S = require('../tests/ki-server'),
  {ok} = T,
  fs = require('fs'),
  path = require('path');
const ZIEL = path.join(T.WURZEL, 'docs/bilder'),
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
  return T.auf({w: 1440, h: 900, dsf: 2, plan, jetzt: JETZT, ansicht: 'schlachtfeld', ui: UI, ...o});
};
/* In diesem Augenblick verdeckt keine der wandernden Figuren eine Beschriftung */
const ruhe = async t => {
  await t.p.clock.runFor(2600);
  await t.p.clock.fastForward(31400);
  await t.p.clock.runFor(1000);
};
const foto = async (t, x = {}) => (await t.p.screenshot(x)).toString('base64');

/* Setzt Aufnahmen auf ein Blatt und speichert es als WebP, so gut es unter der Grenze geht.
   teile: [{bild, x, y, b, h, rund}] in Bildpunkten des fertigen Blatts */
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
          g.strokeStyle = '#48288c';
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
  if (!ok(name + ' passt unter die Grenze', url.startsWith('data:image/webp'))) return;
  fs.mkdirSync(ZIEL, {recursive: true});
  const b = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(path.join(ZIEL, name + '.webp'), b);
  console.log(`${name}.webp, ${breite} × ${hoehe}, ${Math.round(b.length / 1000)} kB`);
}

/* Der Vorschlag im Bild. Die Nummern der Einträge vergibt die App, deshalb werden sie erst dort nachgesehen. */
const drehbuch = nr => {
  const frist = (id, wert, grund) => ({nr: nr[id], felder: [{feld: 'ende', wert}], grund});
  return [
    {
      text: 'Von Mitte Oktober bis Anfang November brauchst du 64 Stunden und hast 48. Gartenhaus, Prüfung und Leitfaden fallen in dieselben Wochen. Zwei Dinge können warten, ohne dass ein Ziel sein Ende verliert.',
      rufe: [
        {
          name: 'plan_aendern',
          ein: {
            titel: 'Oktober entlasten',
            grund:
              'Gartenhaus und Prüfung behalten ihre Termine. Der Leitfaden bekommt zwei Wochen mehr, der Probelauf beginnt trotzdem wie geplant.',
            neu: [],
            aendern: [
              frist('bsp-bau-11', '2027-11-20', 'Kein anderer Schritt wartet auf die Bretter.'),
              frist('bsp-ein-e2', '2027-11-16', 'Bis zum Probelauf im Januar bleibt genug Zeit.'),
              frist('bsp-ein-6', '2027-11-10', 'Acht Stunden, die im Oktober nicht unterkommen.'),
              frist('bsp-ein-8', '2027-11-16', 'Folgt auf das Kapitel.'),
            ],
            verschieben: [],
            teilen: [
              {
                nr: nr['bsp-bau-8'],
                teile: [
                  {titel: 'Löcher ausheben und Schalung setzen', stunden: '3', ende: '2027-09-17'},
                  {titel: 'Beton gießen und abziehen', stunden: '4', ende: '2027-09-19'},
                ],
                grund: 'Dreimal verschoben und für einen Abend zu groß.',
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
  karte: async () => {
    const t = await auf({h: 1000});
    await ruhe(t);
    // Karte mit der Leiste der Ebenen, ohne die angeschnittene Tabelle darunter
    const height = await t.p.evaluate(() => Math.round(document.querySelector('#theatre .layers').getBoundingClientRect().bottom)),
      h = Math.round((height * 2400) / 1440);
    await blatt('karte', 2400, h, [{bild: await foto(t, {clip: {x: 0, y: 0, width: 1440, height}}), x: 0, y: 0, b: 2400, h}]);
  },

  linse: async () => {
    const t = await auf({linse: 'visier'});
    await t.p.clock.runFor(2600);
    await blatt('linse', 2400, 1500, [{bild: await foto(t), x: 0, y: 0, b: 2400, h: 1500}]);
  },

  /* Die vier anderen Linsen, nur die Zeichenfläche ohne die Tafel */
  linsen: async () => {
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
    await blatt('linsen', e.x + e.b, e.y + e.h, teile);
  },

  ki: async () => {
    S.zurueck();
    const t = await auf({w: 1280, h: 1356, ansicht: 'ki', netz: S.netz, lager: S.lager('claude')}),
      p = t.p;
    const nr = await p.evaluate(() => Object.fromEntries(P.items().map(x => [x.id, KiPlan.nr(x.id)])));
    S.antworte(drehbuch(nr));
    await p.fill('#ki-t', 'Der Oktober wird mir zu voll. Was kann warten?');
    await p.press('#ki-t', 'Control+Enter');
    for (let n = 0; n < 80 && !(await p.evaluate(() => document.querySelector('.kv') && document.querySelector('.ki-lauf').hidden)); n++)
      await p.clock.runFor(100);
    await p.clock.runFor(1500);
    ok('Drehbuch passt zu den Regeln des Anbieters', !S.fehler.length, S.fehler);
    ok(
      'alle Zeilen sind gültig',
      await p.evaluate(() => document.querySelectorAll('.kv-z').length === 5 && !document.querySelector('.kv-z .bad')),
      await p.evaluate(() => document.querySelector('.kv')?.innerText),
    );
    await blatt('ki', 2064, 2187, [{bild: await foto(t), x: 0, y: 0, b: 2064, h: 2187}]);
  },

  handy: async () => {
    const teile = [];
    for (const [i, o] of [{}, {ansicht: 'heute'}, {linse: 'bruch'}].entries()) {
      const t = await auf({w: 390, h: 844, touch: true, ...o});
      await ruhe(t);
      teile.push({bild: await foto(t), x: i * 830, y: 0, b: 780, h: 1688, rund: 56});
      await t.c.close();
    }
    await blatt('handy', 2440, 1688, teile);
  },
};

const wahl = process.argv.slice(2);
T.teile(BILD, wahl.length ? wahl.join(',') : undefined);
