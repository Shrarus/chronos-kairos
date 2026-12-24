/* Bruchzonen: Rechnung an kleinen Plänen mit bekannter Antwort, Aufbau der Platte, Bedienung, alle Lagen */
const T = require('./lib'),
  {ok, D} = T,
  H = D.HEUTE,
  d = n => D.add(H, n);
/* mini({bereich:[schritte]}, extra): je Bereich ein Ziel mit einer Etappe. std: Stunden je Wochentag */
const mini = (b, {std = 6, fn = {}, x = {}, items = {}} = {}) => {
  const I = {};
  let n = 0;
  for (const k in b) {
    I['Z' + k] = {t: 'Ziel ' + k, b: k, st: 'offen', ord: ++n * 1000};
    I['E' + k] = {t: 'Etappe ' + k, p: 'Z' + k, st: 'offen', ord: n * 1000 + 1};
    b[k].forEach((s, i) => {
      const id = s.id || k + i;
      I[id] = {t: 'Schritt ' + id, p: 'E' + k, st: 'offen', ord: n * 1000 + 10 + i, h: 1, ...s, id: undefined};
    });
  }
  const an = {timer: 1, verschoben: 1, abhaengig: 1, kritisch: 0, kapazitaet: 1, heute: 1, ...fn},
    w = {};
  for (let i = 1; i < 8; i++) w['w' + i] = std;
  return {items: {...I, ...items}, x: {'o/fn': an, 'o/std': w, ...x}, cap: std * 7};
};
const JETZT = H + 'T10:00:00',
  auf = (plan, o = {}) => T.auf({jetzt: JETZT, plan, linse: 'bruch', mv: false, ...o});
const lies = p =>
  p.evaluate(() => {
    const m = Linsen.O.m,
      A = m.A;
    return {
      fehler: m.fehler,
      satz: document.querySelector('.lt-satz').textContent,
      wert: Linsen.offen.wert(Linsen.O.k),
      zonen: A.zonen.map(z => ({id: z.id, name: z.name, ids: z.schritte.map(o => o.id), liste: z.liste.map(o => o.id), hoehe: z.hoehe})),
      s: Object.fromEntries(
        A.S.map(o => [
          o.id,
          {T: o.T, g: o.G.map(g => g.art), p: Object.fromEntries(o.G.map(g => [g.art, g.p])), t: o.G.map(g => g.text), teil: o.teil, x: o.x, y: o.y},
        ]),
      ),
      gelenk: [...A.N.gelenk],
      folge: Object.fromEntries([...A.N.folge].map(([k, v]) => [k, v.length])),
      text: document.getElementById('linsenTafel').textContent,
    };
  });
const nah = (a, b, e = 0.051) => Math.abs(a - b) <= e;
T.teile({
  druck: async () => {
    let t;
    /* Druck von nebenan allein trägt keine Zone: Summe der eigenen Schritte mindestens 3, in jedem Zeitraum */
    for (const jetzt of ['2026-12-24T10:00:00', JETZT])
      for (const tage of [28, 84, 364]) {
        t = await T.auf({jetzt, plan: D.plan({n: 220}), linse: 'bruch', mv: false});
        await t.p.click(`button[data-days="${tage}"]`);
        await t.p.clock.runFor(1500);
        const q = await t.p.evaluate(() => Linsen.O.m.A.zonen.map(z => [z.summe, z.schritte.reduce((a, o) => a + o.T, 0), z.hoehe]));
        ok(
          `jede Zone trägt sich selbst, ${jetzt.slice(0, 4)}, ${tage} Tage: ${q.length}`,
          q.every(([a, b]) => a >= 2.95 && Math.abs(a - b) < 0.01),
          q,
        );
        await t.c.close();
      }
  },
  zonen: async () => {
    /* Zonen */
    let t = await auf(
        mini({beruf: [{e: d(-20)}, {e: d(-22)}, {e: d(-19)}], leben: [{e: d(-3)}, {e: d(-2)}, {e: d(-4)}], geld: [{e: d(100)}, {e: d(200)}]}),
      ),
      m = await lies(t.p);
    ok('zwei Häufungen, zwei Zonen', m.zonen.length === 2, m.zonen);
    ok(
      'getrennt nach Bereich',
      m.zonen.every(z => z.ids.length === 3 && new Set(z.ids.map(i => i.slice(0, 3))).size === 1),
      m.zonen,
    );
    ok(
      'Name aus Bereich und Monat',
      m.zonen
        .map(z => z.name)
        .sort()
        .join('|') === 'Beruf im August|Leben im September',
      m.zonen.map(z => z.name),
    );
    ok('Kurzwert gleich', m.wert === '2');
    ok('Satz nennt Zahl', m.satz.startsWith('2 Bruchzonen. Die größte heißt „Beruf im August“'), m.satz);
    await t.c.close();
    t = await auf(mini({beruf: [{e: d(-1)}], geld: [{e: d(60)}, {e: d(120)}], leben: [{e: d(90)}]}));
    m = await lies(t.p);
    ok('ein einzelner überfälliger Schritt, eine Zone', m.zonen.length === 1 && m.zonen[0].ids.join() === 'beruf0', m.zonen);
    ok(
      'Einzahl im Satz',
      /^Eine Bruchzone\. Sie heißt „Beruf im September“: Dort steht ein Schritt unter Spannung, 1 Tag überfällig\.$/.test(m.satz),
      m.satz,
    );
    ok('Spannung 3 plus Anteil', nah(m.s.beruf0.T, 3.1), m.s.beruf0);
    await t.c.close();
    t = await auf(
      mini({
        beruf: [{e: d(20)}, {e: d(60), dp: 'beruf0'}, {e: d(90), dp: 'beruf1'}, {e: d(120), dp: 'beruf2'}, {e: d(150), dp: 'beruf3'}],
        geld: [{e: d(5)}, {e: d(80)}],
      }),
    );
    m = await lies(t.p);
    ok('ruhiger Plan ohne Zone', m.zonen.length === 0 && m.wert === '0', m.zonen);
    ok('Platte hält', m.satz === 'Die Platte hält. Keiner der 7 offenen Schritte steht unter Bruchspannung.', m.satz);
    ok('Kette: tragender Schritt trotzdem genannt', /Tragende Schritte/.test(m.text) && m.gelenk.includes('beruf0') && m.folge.beruf0 === 4);
    ok('Tragen allein spannt nicht', !m.s.beruf0.g.includes('last') && m.s.beruf0.T === 0, m.s.beruf0);
    await t.c.close();
    t = await auf(mini({beruf: [{e: d(-9)}]}));
    m = await lies(t.p);
    ok('ein einziger Schritt im Plan', m.zonen.length === 1 && m.zonen[0].ids.length === 1, m);
    await t.c.close();
    /* Nur verstärkende Gründe ergeben keine Zone */
    t = await auf(mini({beruf: [{e: d(0), h: 0}, {e: d(1), dp: 'beruf0'}, {e: d(2), dp: 'beruf1'}, {e: d(1)}, {e: d(3)}]}));
    m = await lies(t.p);
    ok('bald fällig allein bricht nicht', m.zonen.length === 0 && m.s.beruf0.T === 3, [m.zonen, m.s]);
    ok('Satz dazu', m.satz.startsWith('Die Platte hält. Keine Stelle'), m.satz);
  },
  gruende: async () => {
    /* Gründe und Gewichte */
    const zeit = {['t/mehr/' + H.slice(0, 7)]: {10: 400, 11: 200}};
    let t = await auf(
        mini(
          {
            beruf: [
              {id: 'spaet28', e: d(-28)},
              {id: 'spaet99', e: d(-99)},
              {id: 'tag', pd: d(-2), e: d(40)},
              {id: 'heute', e: d(0)},
              {id: 'sechs', e: d(6)},
              {id: 'sieben', e: d(7)},
            ],
            geld: [
              {id: 'v1', e: d(100), vs: 1},
              {id: 'v2', e: d(110), vs: 2},
              {id: 'v9', e: d(120), vs: 9},
              {id: 'mehr', e: d(90), h: 4},
            ],
            leben: [
              {id: 'ohne', e: d(12), h: 0},
              {id: 'spaeter', e: d(50), dp: 'v1'},
              {id: 'nachspaet', e: d(60), dp: 'spaet28'},
              {id: 'offen', e: d(130), dp: 'v1'},
            ],
          },
          {std: 20, x: zeit},
        ),
      ),
      m = await lies(t.p),
      s = m.s;
    ok('28 Tage überfällig: 5', nah(s.spaet28.p.ueber, 5));
    ok('Deckel bei 5', nah(s.spaet99.p.ueber, 5));
    ok('geplanter Tag vorbei: 1,5', s.tag.p.verpasst === 1.5 && s.tag.teil === 'alt', s.tag);
    ok('heute fällig: 2', s.heute.p.bald === 2);
    ok('in 6 Tagen: 1', s.sechs.p.bald === 1);
    ok('in 7 Tagen: nichts', s.sieben.T === 0, s.sieben);
    ok('einmal verschoben zählt nicht', s.v1.T === 0, s.v1);
    ok('zweimal: 1', s.v2.p.verschoben === 1);
    ok('neunmal: Deckel 2,6', s.v9.p.verschoben === 2.6);
    ok('10 h statt 4 h: 1,7', nah(s.mehr.p.mehr, 1.7), s.mehr);
    ok('Text dazu', s.mehr.t.includes('10 h gebraucht, 4 h geschätzt'), s.mehr.t);
    ok('ohne Schätzung kurz vor der Frist', s.ohne.p.ohneh === 1);
    ok('Vorgänger endet später: 2', s.spaeter.p.spaet === 2, s.spaeter);
    ok('Vorgänger überfällig: 2', s.nachspaet.p.spaet === 2 && /überfällig/.test(s.nachspaet.t[0]), s.nachspaet);
    ok('wartet nur: 0,5', s.offen.p.wartet === 0.5 && s.offen.T === 0.5, s.offen);
    ok(
      'Summe',
      Object.values(s).every(o =>
        nah(
          o.T,
          Object.values(o.p).reduce((a, b) => a + b, 0),
          0.06,
        ),
      ),
    );
    await t.p.click('[data-w="grund-ueber"]');
    await t.p.clock.runFor(100);
    ok('Grund betont seine Schritte', await t.p.evaluate(() => Linsen.O.wahl === 'grund-ueber' && Linsen.O.m.merk.ids.size === 2));
    await t.c.close();
    /* Überbuchung: 28 Tage, 7 Abschnitte zu 4 Tagen, 2 h je Tag = 8 h frei, 16 h nötig */
    t = await auf(
      mini(
        {
          beruf: [
            {id: 'gross', e: d(9), h: 12},
            {id: 'klein', e: d(10), h: 4},
            {id: 'luft', e: d(20), h: 3},
          ],
        },
        {std: 2},
      ),
      {linse: ''},
    );
    await t.p.click('button[data-days="28"]');
    await t.p.clock.runFor(200);
    await t.p.evaluate(() => Linsen.auf('bruch'));
    await t.p.clock.runFor(1500);
    m = await lies(t.p);
    ok('überbucht 200 %: 3 für den größten', m.s.gross.p.voll === 3, m.s.gross);
    ok('Anteil für den kleinen', nah(m.s.klein.p.voll, 3 * (0.4 + 0.6 / 3)), m.s.klein);
    ok('freier Abschnitt', m.s.luft.T === 0);
    ok('Text der Überbuchung', m.s.gross.t[0] === '23.9. bis 26.9. überbucht: 16 h nötig, 8 h frei', m.s.gross.t);
    ok('eine Zone um den größten', m.zonen.length === 1 && m.zonen[0].ids[0] === 'gross', m.zonen);
    ok('Zeitraum in der Tafel', /Überbuchte Zeiträume/.test(m.text));
    await t.p.click('[data-w="ab2"]');
    await t.p.clock.runFor(80);
    ok('Abschnitt betont', await t.p.evaluate(() => [...Linsen.O.m.merk.ids].sort().join() === 'gross,klein'));
    await t.c.close();
    /* Spielraum aus dem kritischen Weg */
    t = await auf(mini({beruf: [{id: 'eng', e: d(10), h: 60}]}, {std: 3, fn: {kritisch: 1}}));
    m = await lies(t.p);
    ok('negativer Puffer zählt', m.s.eng.p.puffer >= 1.5 && m.s.eng.p.puffer <= 3 && /zu wenig bis zur Frist/.test(m.s.eng.t.join()), m.s.eng);
    await t.c.close();
    /* Keine Schätzung im ganzen Plan */
    t = await auf(
      mini({
        beruf: [
          {e: d(3), h: 0},
          {e: d(30), h: 0},
        ],
        leben: [{e: d(-5), h: 0}],
      }),
    );
    m = await lies(t.p);
    ok('ohne jede Schätzung kein Abzug dafür', !m.s.beruf0.g.includes('ohneh'));
    ok('sagt, was offen bleibt', /Kein Schritt hat eine Schätzung/.test(m.text));
    ok('Überfälliges bleibt Zone', m.zonen.length === 1);
  },
  netz: async () => {
    /* Netz der Vorgänger */
    let t = await auf(
        mini({
          beruf: [
            {id: 'a', e: d(-3)},
            {id: 'b', e: d(30), dp: 'a'},
            {id: 'c', e: d(31), dp: 'a'},
            {id: 'd', e: d(60), dp: 'b c'},
            {id: 'e', e: d(70), dp: 'd'},
            {id: 'f', e: d(80), dp: 'e'},
            {id: 'g', e: d(85), dp: 'e'},
          ],
          geld: [{id: 'h', e: d(50), dp: 'Eleben'}],
          leben: [
            {id: 'i', e: d(20)},
            {id: 'j', e: d(25)},
          ],
        }),
      ),
      m = await lies(t.p);
    ok(
      'Raute: Kopf, Zusammenfluss und Verzweigung sind Gelenke',
      ['a', 'd', 'e'].every(i => m.gelenk.includes(i)) && !['b', 'c', 'f', 'g'].some(i => m.gelenk.includes(i)),
      m.gelenk,
    );
    ok('Folgeschritte gezählt', m.folge.a === 6 && m.folge.d === 3 && m.folge.b === 4 && m.folge.e === 2, m.folge);
    ok('über die Etappe gewartet', m.folge.i === 1 && m.folge.j === 1, m.folge);
    ok('Last verstärkt den überfälligen Kopf: 1,6', nah(m.s.a.p.last, 1.6), m.s.a);
    await t.p.evaluate(() => {
      const b = [...document.querySelectorAll('.lt-g')].find(g => /Tragende/.test(g.textContent)).querySelector('.lt-w');
      b.click();
    });
    await t.p.clock.runFor(200);
    const w = await t.p.evaluate(() => ({
      w: Linsen.O.wahl,
      n: Linsen.O.m.merk.ids.size,
      k: Linsen.O.m.merk.kanten.length,
      t: document.querySelector('.lt-z.an .lt-m')?.textContent,
    }));
    ok('Auswahl zeigt alles, was daran hängt', w.w === 'a' && w.n === 7 && w.k === 7, w);
    ok('Titel der Folgeschritte', /verschiebt sich auch: „Schritt b“/.test(w.t), w.t);
    await t.c.close();
    /* Kreis und verwaiste Vorgänger dürfen nichts blockieren */
    t = await auf(
      mini({
        beruf: [
          {id: 'x1', e: d(5), dp: 'x2'},
          {id: 'x2', e: d(6), dp: 'x1'},
          {id: 'x3', e: d(7), dp: 'fehlt'},
        ],
      }),
    );
    m = await lies(t.p);
    ok('Kreis hält nicht an', !m.fehler && m.folge.x1 === 1, m.folge);
  },
  aufbau: async () => {
    /* Aufbau: jede Zelle enthält ihren Punkt, Ränder schließen, Schilder frei, alles im Bild */
    for (const [n, tage, w, h] of [
      [220, 364, 1440, 1000],
      [460, 364, 1440, 1000],
      [220, 28, 1024, 768],
      [220, 1820, 390, 844],
      [60, 7, 390, 844],
    ]) {
      const t = await T.auf({w, h, touch: w < 761, dsf: w < 761 ? 2 : 1, plan: D.plan({n, saat: n}), jetzt: JETZT, mv: false}),
        p = t.p;
      await p.evaluate(d => document.querySelector(`button[data-days="${d}"]`).click(), tage);
      await p.clock.runFor(200);
      await p.evaluate(() => Linsen.auf('bruch'));
      await p.clock.runFor(1500);
      const r = await p.evaluate(() => {
        const m = Linsen.O.m,
          A = m.A,
          B = Linsen.O.b,
          M = Mathe,
          ink = A.S.filter(o => !M.imVieleck(o.x, o.y, A.V[o.nr])).length,
          raus = m.punkte.filter(p => p.x < B.x + 4 || p.x > B.x + B.w - 4 || p.y < B.y + 4 || p.y > B.y + B.h - 4).length;
        let nah = 0;
        for (let i = 0; i < m.punkte.length; i++)
          for (let j = 0; j < i; j++) if (Math.hypot(m.punkte[i].x - m.punkte[j].x, m.punkte[i].y - m.punkte[j].y) < 5) nah++;
        const S = m.schild,
          ub = S.filter((a, i) => S.some((b, j) => j < i && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y)).length,
          aus = S.filter(a => a.x < 0 || a.y < 0 || a.x + a.w > B.w || a.y + a.h > B.h).length,
          offen = A.zonen.filter(z => !z.rand[0] || !M.imVieleck(m.X(A.S[z.schritte[0].nr].x), m.Y(A.S[z.schritte[0].nr].y), z.rand[0])).length,
          zeile = A.S.filter(o => o.y < A.Z[o.i].y0 || o.y > A.Z[o.i].y1).length,
          T = A.TE.zeit,
          ab = Math.max(0, ...A.S.filter(o => o.teil === 'zeit').map(o => Math.abs(o.x - o.x0)));
        let ord = 0;
        const flaeche = A.V.reduce((a, v) => a + M.flaeche(v), 0);
        return {ink, raus, nah, ub, aus, offen, zeile, ab, flaeche, zonen: A.zonen.length, n: A.S.length};
      });
      const k = `${n}/${tage}/${w}: `;
      ok(k + 'Punkt liegt in seiner Zelle', !r.ink, r);
      ok(k + 'im freien Bereich', !r.raus, r);
      ok(k + 'keine Punkte aufeinander', r.nah <= (w < 761 ? r.n * 0.06 : 0), r);
      ok(k + 'Schilder überdecken sich nicht', !r.ub && !r.aus, r);
      ok(k + 'Zone umschließt ihren stärksten Schritt', !r.offen, r);
      ok(k + 'jeder in seiner Zeile', !r.zeile, r);
      ok(k + 'Datum höchstens leicht verschoben', r.ab < 38, r.ab);
      ok(k + 'Zellen füllen die Fläche', nah(r.flaeche / (1120 * 1000), 1, 0.001), r.flaeche);
      ok(k + 'kein Überlauf', (await t.ueber()) <= 0);
      await t.c.close();
    }
  },
  bedienung: async () => {
    /* Bedienung */
    const t = await T.auf({plan: D.plan({n: 220}), jetzt: JETZT, linse: 'bruch'}),
      p = t.p,
      zu = async (x, y) => {
        const r = await p.locator('#linse').boundingBox();
        await p.mouse.move(r.x + x, r.y + y);
        await p.mouse.down();
        await p.mouse.up();
        await p.clock.runFor(120);
      };
    const z = await p.evaluate(() => {
      const m = Linsen.O.m,
        z = m.A.zonen[0],
        q = z.rand[0];
      /* freie Stelle in der Zone, fern von Punkten */ for (let i = 0; i < 4000; i++) {
        const a = q[(i * 7) % q.length],
          x = a[0] + (z.px - a[0]) * ((i % 19) / 19),
          y = a[1] + (z.py - a[1]) * ((i % 19) / 19);
        if (Mathe.imVieleck(x, y, q) && m.punkte.every(p => Math.hypot(p.x - x, p.y - y) > 16)) return {x, y, id: z.id};
      }
    });
    await zu(z.x, z.y);
    ok('Zone anklicken', (await p.evaluate(() => Linsen.O.wahl)) === z.id);
    ok('Tafel zeigt sie', (await p.locator('.lt-g h3 button[aria-pressed=true]').count()) === 1);
    await p.keyboard.press('Escape');
    ok('Escape hebt auf', await p.evaluate(() => !Linsen.O.wahl && !!Linsen.offen));
    const s = await p.evaluate(() => {
      const q = Linsen.O.m.punkte.find(q => q.o.T >= 3);
      return {x: q.x, y: q.y, id: q.id};
    });
    await zu(s.x, s.y);
    ok('Schritt anklicken', (await p.evaluate(() => Linsen.O.wahl)) === s.id);
    ok('Eintrag öffnen ist da', (await p.locator('.lt-z.an [data-ed]').count()) >= 1);
    ok('Gründe mit Punkten', (await p.locator('.lt-z.an .br-g li').count()) >= 1);
    await p.keyboard.press('Escape');
    await p.mouse.move(700, 300);
    const q = await p.evaluate(() => {
        const q = Linsen.O.m.punkte.find(q => q.o.T >= 3);
        return {x: q.x, y: q.y};
      }),
      r = await p.locator('#linse').boundingBox();
    await p.mouse.move(r.x + q.x, r.y + q.y);
    ok('Hinweis beim Zeigen', /Spannung \d/.test(await p.locator('#linsenTip').textContent()));
    await p.mouse.move(r.x + 400, r.y + r.height - 90);
    const F = await p.evaluate(() => Linsen.O.folge.length);
    for (let i = 0; i < 4; i++) {
      await p.keyboard.press('ArrowDown');
      await p.clock.runFor(60);
    }
    ok('Pfeiltasten', (await p.evaluate(() => !!Linsen.O.wahl)) && F > 10);
    await p.keyboard.press('Escape');
    /* Bereichsfilter */
    await p.evaluate(() => document.querySelectorAll('.sector')[2].click());
    await p.clock.runFor(300);
    const f = await p.evaluate(() => {
      const m = Linsen.O.m;
      return {
        r: m.K.reihe,
        ok: m.A.zonen.every(z => z.liste.length && z.liste.every(o => o.i === 2)),
        w: Linsen.offen.wert(m.K),
        n: m.A.zonen.length,
        p: m.punkte.length,
      };
    });
    ok('Filter: nur Zonen und Schritte des Bereichs', f.r === 2 && f.ok && +f.w === f.n && f.p > 100, f);
    await p.evaluate(() => document.querySelectorAll('.sector')[2].click());
    await p.clock.runFor(200);
    /* Plan ändert sich: Schritt erledigt, Zone weg */
    const vor = await lies(p),
      x = vor.zonen.find(z => z.ids.length === 1);
    if (x) {
      await p.evaluate(id => P.patch(id, {st: 'fertig'}, ''), x.ids[0]);
      await p.clock.runFor(400);
      const nach = await lies(p);
      ok('erledigt entspannt', !nach.zonen.some(z => z.ids.includes(x.ids[0])) && !nach.s[x.ids[0]], nach.zonen);
    }
    ok('Plan sonst unverändert', (await p.evaluate(() => P.undo.length)) === 1);
    /* Looks */
    for (let i = 0; i < 3; i++) {
      await p.click('#lk');
      await p.clock.runFor(200);
      ok('Look ' + i, await p.evaluate(() => !Linsen.O.m.fehler && !!Linsen.O.m.platte));
    }
    for (const d of [7, 28, 84, 1820, 364])
      for (const s of ['nextZ', 'backZ', 'backZ', 'nextZ']) {
        await p.click(`button[data-days="${d}"]`);
        await p.click('#' + s);
        await p.clock.runFor(120);
        const m = await lies(p);
        ok(`Zeitraum ${d} ${s}`, !m.fehler && m.wert === (m.wert === '' ? '' : String(m.zonen.length)), m.fehler);
      }
  },
  rand: async () => {
    /* Leer, wenig, ohne Bewegung, Handy */
    let t = await auf('leer', {ui: {start: {weg: 1}}}),
      m = await lies(t.p);
    ok('leerer Plan', !m.fehler && /keinen offenen Schritt/.test(m.satz) && m.wert === '', m.satz);
    await t.c.close();
    t = await auf(mini({beruf: [{st: 'fertig', d: d(-3)}], leben: [{}, {}]}));
    m = await lies(t.p);
    ok('nur Schritte ohne Datum', !m.fehler && m.zonen.length === 0 && Object.values(m.s).every(s => s.teil === 'ohne'), m.s);
    await t.c.close();
    t = await T.auf({plan: D.plan({n: 220}), ruhe: true, mv: false, linse: 'bruch'});
    const b = () =>
        t.p.evaluate(() => {
          const c = document.getElementById('linse');
          return c.toDataURL().length + '/' + c.toDataURL().slice(5000, 5200);
        }),
      b1 = await b();
    await t.p.waitForTimeout(500);
    ok('ohne Bewegung ein stehendes Bild', (await b()) === b1);
    await t.c.close();
    t = await T.auf({w: 390, h: 844, touch: true, dsf: 2, plan: D.plan({n: 220}), jetzt: JETZT, linse: 'bruch'});
    const q = await t.p.evaluate(() => {
      const p = Linsen.O.m.punkte.find(q => q.o.T >= 3),
        r = document.getElementById('linse').getBoundingClientRect();
      return {x: r.x + p.x, y: r.y + p.y, id: p.id};
    });
    await t.p.touchscreen.tap(q.x, q.y);
    await t.p.clock.runFor(200);
    ok('antippen am Handy', (await t.p.evaluate(() => Linsen.O.wahl)) === q.id);
    ok('kein Überlauf am Handy', (await t.ueber()) <= 0);
  },
  /* Mit echter Uhr und Bewegung */
  tempo: async () => {
    for (const [n, w, h] of [
      [220, 1440, 1000],
      [460, 1440, 1000],
      [220, 390, 844],
    ]) {
      const t = await T.auf({
          w,
          h,
          touch: w < 761,
          dsf: w < 761 ? 2 : 1,
          plan: D.plan({n, heute: new Date().toISOString().slice(0, 10)}),
          linse: 'bruch',
        }),
        p = t.p;
      const r = await p.evaluate(async () => {
        const O = Linsen.O,
          l = Linsen.offen,
          zeit = f => {
            const a = performance.now();
            f();
            return performance.now() - a;
          },
          rechne = [],
          baue = [],
          bild = [];
        for (let i = 0; i < 4; i++) {
          P.setCap(P.cap);
          const K = Linsen.kontext();
          rechne.push(zeit(() => l.rechne(K)));
          baue.push(zeit(() => l.baue(O.m, O.b, O.k)));
        }
        for (let i = 0; i < 15; i++) {
          await new Promise(r => setTimeout(r, 70));
          bild.push(O.dauer);
        }
        const mitte = l => l.sort((a, b) => a - b)[l.length >> 1];
        return {rechne: mitte(rechne), baue: mitte(baue), bild: mitte(bild)};
      });
      ok(`${n} Schritte, ${w}: rechnen und bauen unter ${n > 300 ? 400 : 250} ms`, r.rechne + r.baue < (n > 300 ? 400 : 250), r);
      ok(`${n} Schritte, ${w}: ein Bild unter 14 ms`, r.bild < 14, r);
      await t.c.close();
    }
  },
});
