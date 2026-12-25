/* Ultra arcane rain (js/ultra.js): one building for every view and lens, the camera follows the map and the Mission Board, waves answer to what is done, and without motion everything stands still. */
const T = require('./lib'), {ok, D} = T, REICH = require('./data-rich');
const JETZT = '2027-09-15T10:00:00', UI = {start: {weg: 1, hin: 1}};
const auf = (o = {}) => T.auf({w: 1440, h: 900, look: 'ultra', plan: D.plan({n: 80}), jetzt: JETZT, ui: UI, ansicht: 'heute', mv: true, ...o});
const lauf = async (p, ms) => {for (let i = 0; i < ms; i += 200) await p.clock.runFor(200)};
const stand = p => p.evaluate(() => Ultra.stand());
/* What is on the canvas: share of the points that are not black, and a sum that changes with every picture */
const bild = p => p.evaluate(() => {const c = document.querySelector('#ultra'), n = document.createElement('canvas'); n.width = 180; n.height = 110; const g = n.getContext('2d', {willReadFrequently: true}); g.drawImage(c, 0, 0, 180, 110); const d = g.getImageData(0, 0, 180, 110).data; let voll = 0, s = 0; for (let i = 0; i < d.length; i += 4) {if (d[i] + d[i + 1] + d[i + 2] > 24) voll++; s = (s * 31 + d[i] * 7 + d[i + 2]) % 1000003} return {voll: voll / (d.length / 4), s}});
const PLAN = REICH();

T.teile({
  /* Every view and every lens has its building, all slabs are used, nothing overflows */
  bauten: async () => {
    const t = await auf({plan: PLAN}), p = t.p, je = await p.evaluate(() => Object.fromEntries(Object.values(P.NAV).map(n => [n.id, P.views(n.id)[0]]))), da = new Set();
    for (const [id, v] of Object.entries(je)) {
      await p.evaluate(v => {location.hash = v}, v); await lauf(p, 3400); const s = await stand(p), b = await bild(p);
      da.add(s.name); ok(`${id}: a building stands there`, s.N === 372 && s.ecken > 150 && s.uebergang === 1 && b.voll > .05, {...s, ...b}); ok(`${id}: no overflow`, (await t.ueber()) <= 0);
    }
    ok('nine sections, nine buildings', da.size === 9 && [...da].every(n => n), [...da]);
    await p.evaluate(() => {location.hash = 'funktionen'}); await lauf(p, 3400); ok('everything else has the cathedral', (await stand(p)).name === 'schiff');
    await t.c.close();
    for (const [id, n] of [['bruch', 'waage'], ['wasser', 'klang'], ['visier', 'stern'], ['gefuege', 'wuerfel'], ['chronik', 'turm']]) {const u = await auf({plan: PLAN, ansicht: 'schlachtfeld', linse: id}); await lauf(u.p, 1200); ok(`lens ${id} has its building`, (await stand(u.p)).name === n, await stand(u.p)); await u.c.close()}
  },
  /* Turn the map or the board: the building turns with it, the same way, but less */
  kamera: async () => {
    const t = await auf({plan: PLAN, ansicht: 'schlachtfeld'}), p = t.p; await lauf(p, 3000); const a = await stand(p), m0 = await p.evaluate(() => Karte.mass.yaw), r = await p.evaluate(() => {const b = document.querySelector('#topo').getBoundingClientRect(); return {x: b.x + b.width * .82, y: b.y + b.height * .55}});
    await p.mouse.move(r.x, r.y); await p.mouse.down(); for (let i = 1; i < 9; i++) {await p.mouse.move(r.x - i * 25, r.y); await p.clock.runFor(60)} await p.mouse.up(); await lauf(p, 1600);
    const b = await stand(p), m1 = await p.evaluate(() => Karte.mass.yaw);
    ok('the building follows the turn of the map', abs(m1 - m0) > .2 && abs(b.yaw - a.yaw) > .1 && abs(b.yaw - a.yaw) < abs(m1 - m0), {a: a.yaw, b: b.yaw, m0, m1}); ok('and the other way round on the screen as the camera has to', Math.sign(b.yaw - a.yaw) === -Math.sign(m1 - m0));
    await p.evaluate(() => {location.hash = 'missionen'}); await lauf(p, 4000); const c = await stand(p), h = await p.evaluate(() => {const b = document.querySelector('#mbHolo').getBoundingClientRect(); return {x: b.x + 60, y: b.y + b.height * .6}});
    await p.mouse.move(h.x, h.y); await p.mouse.down(); for (let i = 1; i < 9; i++) {await p.mouse.move(h.x + i * 22, h.y - i * 9); await p.clock.runFor(60)} await p.mouse.up(); await lauf(p, 1200); const d = await stand(p);
    ok('the building follows the turn of the Mission Board', c.name === 'wuerfel' && abs(d.yaw - c.yaw) > .08, {c: c.yaw, d: d.yaw}); await t.c.close();
  },
  /* A finished step sends a wave, undo sends one back, the share of finished steps grows */
  antwort: async () => {
    const t = await auf(), p = t.p; await lauf(p, 3000); const a = await stand(p);
    await p.evaluate(() => {const x = P.steps().filter(x => x.st !== 'fertig').slice(0, 12); P.save(x.map(x => [x.id, {...x, st: 'fertig', d: P.today()}]), 'Done')}); await p.clock.runFor(200); const b = await stand(p); ok('a wave after a change', a.wellen === 0 && b.wellen >= 1, [a.wellen, b.wellen]);
    await lauf(p, 4600); const c = await stand(p); ok('the wave runs out, more light in the building', c.wellen === 0 && c.anteil > a.anteil + .04, [a.anteil, c.anteil]);
    await p.keyboard.press('Control+z'); await p.clock.runFor(200); ok('undo sends a wave too', (await stand(p)).wellen >= 1); await lauf(p, 4600); ok('and takes the light back', abs((await stand(p)).anteil - a.anteil) < .02);
    await p.click('#new'); await lauf(p, 2000); ok('an open sheet calms it down', (await stand(p)).ruhe > .9); await p.keyboard.press('Escape'); await lauf(p, 5000); ok('and it wakes up again', (await stand(p)).ruhe < .1); await t.c.close();
  },
  /* Only this look has the buildings, the plan stays as it is */
  looks: async () => {
    const t = await auf(), p = t.p, vor = await p.evaluate(() => localStorage.getItem('kairos2-daten')), l = []; await lauf(p, 1500);
    for (let i = 0; i < 4; i++) {await p.click('#lk'); await lauf(p, 1200); l.push(await p.evaluate(() => [document.querySelector('#lk').textContent.slice(6), document.documentElement.dataset.look, document.documentElement.hasAttribute('data-ultra'), getComputedStyle(document.querySelector('#ultra')).display, document.querySelector('#ultra').width > 1].join()))}
    ok('four looks in a circle, one with buildings', l.join(' ') === 'Arcane rain,arkan,false,none,false Neon city,stadt,false,none,false Code rain,nacht,false,none,false Ultra arcane rain,arkan,true,block,true', l);
    ok('the choice is kept', await p.evaluate(() => JSON.parse(localStorage.getItem('kairos2-look')).look === 'ultra')); ok('the plan stays as it is', vor === await p.evaluate(() => localStorage.getItem('kairos2-daten'))); await t.c.close();
  },
  /* Without motion one still picture, a new one only for another view */
  still: async () => {
    for (const [n, o] of [['switched off', {mv: false}]]) {const t = await auf({...o}), p = t.p; await lauf(p, 1000); const a = await bild(p), s = await stand(p); await lauf(p, 3000); await p.mouse.move(400, 500); await p.clock.runFor(600); const b = await bild(p); ok(`${n}: a picture is there and stands still`, a.voll > .05 && a.s === b.s, [a, b]);
      await p.evaluate(() => {location.hash = 'missionen'}); await lauf(p, 800); const c = await bild(p); ok(`${n}: another view, another picture`, (await stand(p)).name === 'wuerfel' && c.s !== a.s && s.name === 'uhr', [a, c]); await t.c.close()}
    /* The class of the battlefield goes only after the next view has been drawn */
    for (const o of [{}, {w: 390, h: 844, touch: true, dsf: 2}]) {const t = await auf({mv: false, ansicht: 'schlachtfeld', ...o}), p = t.p, n = async () => (await stand(p)).name; await lauf(p, 1000); const a = await n(); await p.evaluate(() => {location.hash = 'missionen'}); await lauf(p, 600); const b = await n(); await p.evaluate(() => {location.hash = 'schlachtfeld'}); await lauf(p, 600); const c = await n();
      ok(`${o.w ? 'phone' : 'computer'}: without motion the building changes with the view too`, [a, b, c].join() === 'tor,wuerfel,tor', [a, b, c]); await t.c.close()}
  },
  /* Phone: fewer slabs, only behind the battlefield and the board, elsewhere nothing is computed */
  handy: async () => {
    const t = await auf({w: 390, h: 844, touch: true, dsf: 2, ansicht: 'schlachtfeld'}), p = t.p; await lauf(p, 4000); let s = await stand(p); ok('battlefield: the city with 150 slabs at most', s.name === 'tor' && s.N <= 150 && s.ecken > 40, s);
    await p.evaluate(() => {location.hash = 'missionen'}); await lauf(p, 4000); s = await stand(p); ok('board: the hypercube', s.name === 'wuerfel' && s.ecken > 60, s);
    await p.evaluate(() => {location.hash = 'heute'}); await lauf(p, 600); const a = await bild(p); await lauf(p, 2000); ok('Today: nothing moves behind the text', a.s === (await bild(p)).s); ok('no overflow', (await t.ueber()) <= 0); await t.c.close();
  },
  /* Real clock, so that the time per frame is true */
  tempo: async () => {
    const t = await T.auf({w: 1440, h: 900, look: 'ultra', plan: PLAN, ui: UI, ansicht: 'heute', warte: 9000}), d = await t.p.evaluate(() => Ultra.dauer); ok('one frame takes less than 14 ms, on a slow computer after it has left something out', d > 0 && d < 14, d); await t.c.close();
  },
});
function abs(x) {return Math.abs(x)}
