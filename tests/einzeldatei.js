/* Die Fassung in einer Datei (werkzeug/einzeldatei.py): bauen, von file:// öffnen, alle Ansichten, Linsen, KI, Startplan. */
const T = require('./lib'),
  S = require('./ki-server'),
  {ok, D} = T,
  fs = require('fs'),
  os = require('os'),
  path = require('path'),
  {spawnSync} = require('child_process');
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'kairos-')),
  jetzt = D.HEUTE + 'T10:00:00';
process.on('exit', () => fs.rmSync(ordner, {recursive: true, force: true}));
const baue = (...a) => {
  const r = spawnSync(process.env.PYTHON || 'python3', [path.join(T.WURZEL, 'werkzeug/einzeldatei.py'), ...a], {encoding: 'utf8'});
  return {gut: r.status === 0, text: (r.stdout || '') + (r.stderr || '')};
};
const privat = path.join(ordner, 'Kairos-PRIVAT.html'),
  sicherung = path.join(ordner, 'sicherung.json');
/* Die leere Fassung entsteht erst, wenn ein Teil sie braucht */
const leer = () => {
  const ziel = path.join(ordner, 'Kairos.html');
  if (!fs.existsSync(ziel)) {
    const b = baue(ziel);
    ok('Datei gebaut', b.gut, b.text);
  }
  return ziel;
};
T.teile({
  ansichten: async () => {
    const t = await T.auf({datei: leer(), plan: D.plan({n: 120}), jetzt, mv: false, ruhe: true}),
      p = t.p;
    ok('läuft von file://', await p.evaluate(() => location.protocol === 'file:' && P.items().length > 100));
    ok(
      'Schriften geladen',
      await p.evaluate(async () => {
        await Promise.all([...document.fonts].map(f => f.load()));
        return [...document.fonts].length >= 10 && [...document.fonts].every(f => f.status === 'loaded');
      }),
    );
    ok('kein Service Worker, kein Manifest', await p.evaluate(() => !document.querySelector('link[rel=manifest],link[rel=stylesheet],script[src]')));
    await p.evaluate(() => P.schalte(Object.keys(P.FN), true));
    await p.clock.runFor(6000);
    for (const v of await p.evaluate(() => Object.keys(P.VIEW))) {
      await p.evaluate(v => P.go(v), v);
      await p.clock.runFor(200);
      ok(v + ' ohne Überlauf', (await t.ueber()) <= 0);
      ok(v + ' ohne Meldung', !t.log.length, t.log.splice(0).slice(0, 3));
    }
    await p.evaluate(() => P.go('schlachtfeld'));
    await p.clock.runFor(400);
    for (const id of ['bruch', 'wasser', 'visier', 'gefuege', 'chronik']) {
      await p.click(`.mal[data-linse="${id}"]`);
      await p.clock.runFor(400);
      ok(id + ' offen', await p.evaluate(id => Linsen.offen?.id === id && !Linsen.O.m.fehler, id));
    }
  },
  regel: async () => {
    const t = await T.auf({datei: leer(), plan: 'leer', ansicht: 'heute', jetzt, stumm: true}),
      r = await t.p.evaluate(() => {
        const c = document.querySelector('meta[http-equiv]').content,
          s = document.createElement('script');
        s.append('window.fremd=1');
        let tt = 'kein Schutz';
        try {
          document.body.innerHTML = '<p>x</p>';
        } catch (e) {
          tt = e.name;
        }
        document.body.append(s);
        return {c, fremd: window.fremd, tt};
      });
    ok(
      'Skripte nur mit Prüfsumme',
      /script-src( 'sha256-[\w+/=]+')+;/.test(r.c) && !r.c.includes("'self'") && !/script-src[^;]*unsafe/.test(r.c),
      r.c.slice(0, 200),
    );
    ok('fremdes Skript bleibt stehen', r.fremd === undefined);
    ok('Trusted Types gelten', r.tt === 'TypeError', r.tt);
  },
  startplan: async () => {
    const plan = D.plan({n: 20}),
      boese = '</script><!-- <script>window.boese=1</script> \u2028 <b>';
    plan.items.boese = {t: boese, p: Object.keys(plan.items)[0], st: 'offen', ord: 1};
    fs.writeFileSync(sicherung, JSON.stringify({v: 2, ...plan}));
    const b = baue(privat, '--plan', sicherung);
    ok('Datei mit Startplan gebaut', b.gut, b.text);
    const t = await T.auf({datei: privat, plan: 'leer', jetzt}),
      p = t.p,
      n = Object.keys(plan.items).length;
    ok('Startplan geladen', (await p.evaluate(() => P.items().length)) === n);
    ok('Titel unverändert und harmlos', (await p.evaluate(() => [P.it('boese').t, window.boese])) + '' === boese + ',');
    await p.evaluate(() => P.patch('boese', {t: 'Geändert'}, ''));
    await p.clock.runFor(1000);
    await p.reload();
    await p.clock.runFor(1500);
    ok('nach dem Neuladen gilt der eigene Stand', (await p.evaluate(() => P.it('boese').t)) === 'Geändert');
    await t.c.close();
    const u = await T.auf({datei: privat, plan: D.plan({n: 5}), jetzt});
    ok(
      'ein vorhandener Plan bleibt',
      (await u.p.evaluate(() => P.items().length)) === Object.keys(D.plan({n: 5}).items).length && (await u.p.evaluate(() => !P.it('boese'))),
    );
  },
  weigern: async () => {
    fs.writeFileSync(sicherung, JSON.stringify({v: 2, ...D.plan({n: 5})}));
    const drin = path.join(T.WURZEL, 'Test-PRIVAT.html'),
      name = path.join(ordner, 'Kairos-mit-Plan.html');
    ok('mit Plan nur mit PRIVAT im Namen', !baue(name, '--plan', sicherung).gut && !fs.existsSync(name));
    ok('mit Plan nie im Projektordner', !baue(drin, '--plan', sicherung).gut && !fs.existsSync(drin));
    fs.writeFileSync(sicherung, '{"v":2,"items":[1]}');
    ok('nur ein echter Plan', !baue(privat, '--plan', sicherung).gut);
    ok('überschreibt index.html nicht', !baue(path.join(T.WURZEL, 'index.html')).gut);
  },
  ki: async () => {
    S.zurueck();
    const t = await T.auf({datei: leer(), plan: D.plan({n: 60}), jetzt, ansicht: 'ki', netz: S.netz, lager: S.lager('claude')}),
      p = t.p;
    const bis = async (name, f) => {
      for (let n = 0; n < 120; n++) {
        if (await p.evaluate(f)) return ok(name, true);
        await p.clock.runFor(100);
      }
      ok(name, false, await p.evaluate(() => document.querySelector('main').innerText.slice(-300)));
    };
    const x = await p.evaluate(() => {
      const x = P.open().find(x => x.e && !x.fix);
      return {id: x.id, nr: KiPlan.nr(x.id)};
    });
    S.antworte([
      {
        text: 'Mehr Luft.',
        rufe: [
          {
            name: 'plan_aendern',
            ein: {
              titel: 'Luft schaffen',
              grund: 'Der Termin ist zu eng.',
              neu: [],
              aendern: [{nr: x.nr, felder: [{feld: 'ende', wert: '2028-11-20'}], grund: 'Mehr Zeit.'}],
              verschieben: [],
              teilen: [],
              messziele: [],
              werte: [],
              stunden_je_woche: 0,
              fragen: [],
            },
          },
        ],
      },
    ]);
    await p.fill('#ki-t', 'Schaff mir Luft');
    await p.press('#ki-t', 'Control+Enter');
    await bis('Vorschlag da', () => document.querySelectorAll('.kv-z').length === 1 && document.querySelector('.ki-lauf').hidden);
    ok('noch nichts geändert', await p.evaluate(i => P.it(i).e !== '2028-11-20', x.id));
    await p.click('[data-act="kv.nimm"]');
    await p.clock.runFor(500);
    ok('übernommen', await p.evaluate(i => P.it(i).e === '2028-11-20', x.id));
    await p.reload();
    await p.clock.runFor(1500);
    ok('nach dem Neuladen noch da', await p.evaluate(i => P.it(i).e === '2028-11-20', x.id));
    ok('Regeln des Anbieters', !S.fehler.length, S.fehler);
  },
});
