/* The phone around the app, page side (js/phone-system.js): what goes to widgets and reminders, what comes back from there.
   The real bridge from android/src/main/res/raw/shell.js runs in front of the page, a stand-in answers instead of the app. */
const T = require('./lib'), { ok, D } = T, fs = require('fs'), path = require('path');
const HUELLE = fs.readFileSync(path.join(T.WURZEL, 'android/src/main/res/raw/shell.js'), 'utf8').trim();
const KANN = ['vollbild', 'stille', 'sperre', 'planen', 'tafel', 'lauf', 'getan', 'teilziel', 'kurz', 'rand', 'zurueck', 'lage', 'spueren', 'vorlesen', 'sprich', 'kalender', 'anheften', 'kachel'];
/* window.sagt[name] is what the app answers, an Error text in window.lehnt[name] refuses */
const ATTRAPPE = `window.rufe=[];window.erlaubt='granted';window.sagt={lage:{sperre:false,gesichert:true,widgets:0}};window.lehnt={};window.kairosHuelle={postMessage(t){const a=JSON.parse(t);rufe.push(a);
  setTimeout(()=>this.onmessage({data:JSON.stringify({nr:a.nr,erlaubnis:erlaubt,...(lehnt[a.was]?{fehler:'No'}:{daten:sagt[a.was]||{}})})}),5)}};
  window.ereignis=(e,d)=>kairosHuelle.onmessage({data:JSON.stringify({nr:0,ereignis:e,daten:d})});`;
const H = D.HEUTE, tag = n => D.add(H, n), JETZT = H + 'T06:30:00+02:00';
const PLAN = (extra = {}) => ({ cap: 20, items: {
  z: { t: 'Garden shed', b: 'projekt', st: 'offen', ord: 1, q: 'eigen' }, e: { t: 'Preparation', p: 'z', st: 'offen', ord: 2 },
  a: { t: 'Measure the plot', p: 'e', st: 'offen', ord: 3, h: 1.5, pd: H, pt: '09:30' }, b: { t: 'Order timber', p: 'e', st: 'offen', ord: 4, h: 1, e: H },
  c: { t: 'Call the office', p: 'e', st: 'offen', ord: 5, e: tag(-3) }, d: { t: 'Collect ideas', p: 'e', st: 'offen', ord: 6, pd: tag(-1), h: .5 },
  f: { t: 'Buy screws', p: 'e', st: 'fertig', d: H, ord: 7 }, g: { t: 'Hand in the form', p: 'e', st: 'offen', ord: 8, e: tag(5), al: '3', h: 2 }, h: { t: 'Much later', p: 'e', st: 'offen', ord: 9, e: tag(60) } },
  x: { 'o/fn': { heute: 1, timer: 1, kapazitaet: 1, zeitbloecke: 1, fokus: 1, tagesstart: 1, feierabend: 1, schnell: 1, ...extra }, 'o/std': { w1: 3, w2: 3, w3: 3, w4: 3, w5: 3, w6: 0, w7: 0 } } });
async function app(o = {}) {
  const t = await T.auf({ w: o.w || 412, h: o.h || 867, touch: true, dsf: 2, mv: false, ruhe: true, jetzt: o.jetzt || JETZT, plan: o.plan || PLAN(o.fn), ansicht: o.ansicht || 'heute', look: o.look, ui: { fn: { erinnerung: 1, 'erinnerung.titel': 1, ...o.ui } } }), p = t.p;
  await p.addInitScript(ATTRAPPE + (o.vorher || '') + HUELLE + `(${JSON.stringify({ fassung: '2.3.0', erlaubnis: o.erlaubnis || 'granted', kann: o.kann || KANN })})`);
  await p.reload(); t.zeit = ms => p.clock.runFor(ms); await t.zeit(2500);
  t.ruf = was => p.evaluate(w => rufe.filter(r => r.was === w).map(r => r.daten), was); t.letzt = async was => (await t.ruf(was)).at(-1);
  t.meldet = async (e, d) => { await p.evaluate(([e, d]) => ereignis(e, d), [e, d]); await t.zeit(900); };
  t.it = id => p.evaluate(i => { const x = P.it(i); return x && { ...x }; }, id); t.toast = () => p.evaluate(() => document.querySelector('#toast')?.textContent || '');
  t.offen = () => p.evaluate(() => document.querySelector('dialog[open] h2')?.textContent || ''); return t; }
const nr = (n, art, id, o = {}) => ({ nr: 'n' + n, art, id, t: Date.parse(JETZT) - 36e5, d: H, wo: 'widget', ...o });

T.teile({
  tafel: async () => {
    const t = await app(), p = t.p, a = await t.letzt('tafel'), z = id => a.l.find(x => x.id === id);
    ok('order: planned, due, left over, overdue, done', a.l.filter(x => x.d <= H).map(x => x.id).join('') === 'abdcf', a.l);
    ok('time and minutes', z('a').z === '09:30' && z('a').m === 90 && z('b').m === 60 && !z('c').m, a.l);
    ok('each keeps its day', z('d').d === tag(-1) && z('c').d === tag(-3) && z('f').f === true && z('g').d === tag(5) && !z('h'));
    ok('two weeks from Monday', a.last.ab === '2027-09-13' && a.last.plan.length === 14 && a.last.frei.join() === '3,3,3,3,3,0,0,3,3,3,3,3,0,0' && a.last.plan[2] === 2.5, a.last);
    ok('colors of the look', Object.values(a.farben).every(f => /^#[0-9a-f]{6}$/i.test(f)), a.farben);
    const n = (await t.ruf('tafel')).length; await p.evaluate(() => P.later()); await t.zeit(1500); ok('nothing new, nothing sent', (await t.ruf('tafel')).length === n);
    await p.evaluate(() => P.save([['b', { ...P.it('b'), st: 'fertig' }]], 'Done')); await t.zeit(900); ok('a change goes out', (await t.letzt('tafel')).l.find(x => x.id === 'b').f === true && (await t.ruf('tafel')).length === n + 1);
    await p.evaluate(() => { P.save([['b', { ...P.it('b'), t: 'Order oak timber' }]], 'Name'); Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    ok('at once when leaving', (await t.letzt('tafel')).l.find(x => x.id === 'b').t === 'Order oak timber');
    await p.evaluate(() => P.setFn({ widgets: false })); await t.zeit(900); ok('feature off: the widgets know', (await t.letzt('tafel')).aus === true);
    await p.evaluate(() => { document.documentElement.dataset.look = 'nacht'; }); await t.zeit(900); ok('another look, other colors', (await t.letzt('tafel')).farben.text !== a.farben.text && (await t.letzt('rand')).look === 'nacht', await t.letzt('rand'));
    await t.c.close(); },

  planen: async () => {
    const t = await app(), p = t.p; let a = await t.letzt('planen'); const z = k => a.l.find(x => x.k === k);
    ok('on, without contents on the lock screen', a.an === true && a.offen === false);
    ok('seven mornings and evenings', a.l.filter(x => x.art === 'frueh').length === 7 && a.l.filter(x => x.art === 'abend').length > 0, a.l.map(x => x.k));
    const f = z('frueh|' + H); ok('morning', f.z === H + 'T08:00' && f.b === H + 'T13:00' && f.titel === 'Your day' && f.zeilen[0].l.map(x => x.id).join('') === 'ab' && f.zeilen.at(-1).ohne === true && f.zeilen.at(-1).l.length === 1, f);
    ok('only today’s line takes what is moved to that day outside', f.zeilen[0].tag === H && f.zeilen.slice(1).every(x => !x.tag), f.zeilen.map(x => x.tag));
    const g = a.l.find(x => x.art === 'termin'); ok('deadline three days ahead, three days at most', g.z === tag(2) + 'T08:00' && g.b === tag(5) + 'T23:59' && g.id === 'g' && g.uhr === true && g.titel === 'Hand in the form', g);
    const pl = a.l.find(x => x.art === 'plan'); ok('planned step a little earlier', pl.id === 'a' && pl.z < H + 'T09:30' && pl.b === H + 'T09:45' && pl.text === 'Planned for 09:30', pl);
    ok('in order and with unique names', a.l.every((x, i) => !i || a.l[i - 1].z <= x.z) && new Set(a.l.map(x => x.k)).size === a.l.length);
    await p.evaluate(() => P.setFn({ 'erinnerung.titel': false, 'melder.offen': true })); await t.zeit(900); a = await t.letzt('planen');
    ok('without titles', a.offen === true && !a.l.some(x => /Hand in|Measure/.test(x.titel)) && a.l.find(x => x.art === 'frueh').zeilen.every(x => x.ohne) && a.l.filter(x => x.id).every(x => x.ohne && !x.uhr), a.l.slice(0, 3));
    await p.evaluate(() => P.setFn({ 'erinnerung.wann': 'frueh' })); await t.zeit(900); ok('mornings only', !(await t.letzt('planen')).l.some(x => x.art === 'abend'));
    await p.evaluate(() => P.setFn({ melder: false })); await t.zeit(900); a = await t.letzt('planen'); ok('off: the list is empty', a.an === false && !a.l.length);
    await t.c.close();
    /* Everything of the past has either been shown or stands in front of the person */
    const u = await app({ jetzt: H + 'T21:00:00+02:00' }); ok('nothing in the past', (await u.letzt('planen')).l.every(x => x.z >= H + 'T20:50')); ok('no second notification from the page', !(await u.p.evaluate(() => rufe.some(r => r.was === 'mitteilen')))); await u.c.close(); },

  taten: async () => {
    const t = await app(), p = t.p;
    await t.meldet('tun', { liste: [nr(1, 'fertig', 'a'), nr(2, 'fertig', 'b', { d: tag(-1) })] });
    ok('ticked on their own day', (await t.it('a')).st === 'fertig' && (await t.it('a')).d === H && (await t.it('b')).d === tag(-1), await t.it('b'));
    ok('confirmed', (await t.letzt('getan')).nrn.join() === 'n1,n2'); ok('named', /2 steps ticked on the home screen/.test(await t.toast()), await t.toast());
    const wer = await p.evaluate(() => rufe.filter(r => ['tafel', 'getan'].includes(r.was)).slice(-2).map(r => r.was).join()); ok('first the new extract, then the confirmation', wer === 'tafel,getan', wer);
    await p.evaluate(() => P.doUndo()); await t.zeit(900); ok('one step back for both', (await t.it('a')).st === 'offen' && (await t.it('b')).st === 'offen');
    await t.meldet('tun', { liste: [nr(1, 'fertig', 'a'), nr(2, 'fertig', 'b')] }); ok('never twice', (await t.it('a')).st === 'offen' && (await t.ruf('getan')).length === 2);
    await t.meldet('tun', { liste: [nr(3, 'morgen', 'a', { wo: 'mitteilung' }), nr(4, 'offen', 'f', { wo: 'mitteilung' })] }); ok('tomorrow, without the old time', (await t.it('a')).pd === tag(1) && !(await t.it('a')).pt && (await t.it('f')).st === 'offen' && !(await t.it('f')).d); ok('label', /2 steps changed from a notification/.test(await t.toast()), await t.toast());
    await t.meldet('tun', { liste: [nr(5, 'fertig', 'gone'), nr(6, 'fertig', 'z'), nr(7, 'fertig', '__proto__'), { nr: 8 }, null, nr(9, 'loesche', 'c')] }); ok('unknown, a goal or nonsense changes nothing', (await t.it('z')).st === 'offen' && await t.it('c') && (await t.letzt('getan')).nrn.length === 5);
    /* Timer: started and stopped outside, with the real times */
    const jetzt = await p.evaluate(() => Date.now()); await t.meldet('tun', { liste: [nr(10, 'start', 'c', { t: jetzt - 50 * 6e4 }), nr(11, 'stopp', 'c', { t: jetzt - 20 * 6e4 })] });
    ok('half an hour logged', await p.evaluate(() => P.s.minuten('c')) === 30, await p.evaluate(() => P.s.minuten('c')));
    const j2 = await p.evaluate(() => Date.now()); await t.meldet('tun', { liste: [nr(12, 'start', 'g', { t: j2 - 10 * 6e4 })] }); let l = await t.letzt('lauf'); ok('the running time goes back out', l.id === 'g' && Math.abs(l.ab - (j2 - 10 * 6e4)) < 1000 && l.zeige === true && l.t === 'Hand in the form', l);
    const j3 = await p.evaluate(() => Date.now()); await t.meldet('tun', { liste: [nr(13, 'fertig', 'g', { t: j3 - 5 * 6e4 })] }); ok('ticking ends its timer at the tap', (await t.it('g')).st === 'fertig' && Math.abs(await p.evaluate(() => P.s.minuten('g')) - 5) <= 1 && !(await t.letzt('lauf')).id, await p.evaluate(() => P.s.minuten('g')));
    /* After a reload the app may send the same list again */
    await p.reload(); await t.zeit(2500); const vor = await t.it('a'); await t.meldet('tun', { liste: [nr(1, 'fertig', 'a')] }); ok('nor after a reload', JSON.stringify(await t.it('a')) === JSON.stringify(vor) && (await t.letzt('getan')).nrn.join() === 'n1');
    await t.c.close();
    /* What arrives while the page is still loading */
    const u = await app({ vorher: `addEventListener('DOMContentLoaded',()=>ereignis('tun',{liste:[${JSON.stringify(nr(20, 'fertig', 'b'))}]}));` }); ok('it waits for the plan', (await u.it('b')).st === 'fertig' && (await u.letzt('getan')).nrn.join() === 'n20'); await u.c.close(); },

  /* What a person does sooner or later with widgets, reminders and the timer */
  grenzen: async () => {
    const lang = 'A very long name '.repeat(20).trim(), plan = PLAN(); Object.assign(plan.items, { w: { t: 'Water the plants', p: 'e', st: 'offen', ord: 10, pd: H, e: H, rc: 'tag' }, l: { t: lang, p: 'e', st: 'offen', ord: 11, pd: tag(1), h: 1 } });
    const t = await app({ plan }), p = t.p; ok('a very long name is cut for the outside', (await t.letzt('tafel')).l.find(x => x.id === 'l').t.length <= 121 && (await t.it('l')).t === lang, (await t.letzt('tafel')).l.find(x => x.id === 'l').t.length);
    await t.meldet('tun', { liste: [nr(1, 'fertig', 'w')] }); let a = (await t.letzt('tafel')).l.filter(x => x.t === 'Water the plants'); ok('a repeating step ticked outside comes again tomorrow', (await t.it('w')).st === 'fertig' && a.length === 2 && a.some(x => x.f && x.d === H) && a.some(x => !x.f && x.d === tag(1)), a);
    await p.evaluate(() => P.doUndo()); await t.zeit(900); a = (await t.letzt('tafel')).l.filter(x => x.t === 'Water the plants'); ok('taken back in one go', a.length === 1 && !a[0].f, a);
    await p.evaluate(() => P.mod.heute.starte('c')); await t.zeit(900); ok('the timer is out there', (await t.letzt('lauf')).id === 'c');
    await p.evaluate(() => P.save(P.items().map(x => [x.id, null]), 'Emptied')); await t.zeit(900); const b = await t.letzt('tafel'), w = await t.letzt('planen');
    ok('an emptied plan empties the widgets and reminders', !b.l.length && b.last.plan.every(h => !h) && w.an === true && !w.l.some(x => x.id || x.zeilen?.some(z => z.l.length)), [b.l, w.l.slice(0, 3)]);
    const v = await t.letzt('lauf'); ok('the timer of a deleted step can still be stopped', !v.id || v.t === '', v); await t.meldet('tun', { liste: [nr(2, 'fertig', 'a'), nr(3, 'stopp', 'c')] }); ok('and what was still ticked there is confirmed', (await t.letzt('getan')).nrn.join() === 'n2,n3' && !(await t.letzt('lauf')).id && !await p.evaluate(() => P.items().length), await t.letzt('lauf'));
    await t.c.close(); },

  hinein: async () => {
    const t = await app(), p = t.p, feld = () => p.evaluate(() => document.querySelector('#bd-q')?.value);
    await t.meldet('hinein', { text: 'Interesting article\nhttps://example.org/a <img src=x onerror=alert(1)>' }); ok('quick entry with the first line', await feld() === 'Interesting article', await feld());
    const vorher = await p.evaluate(() => P.items().length); ok('nothing saved yet, nothing executed', vorher === 9 && !await p.evaluate(() => document.querySelector('dialog[open] img')));
    await p.keyboard.press('Enter'); await t.zeit(900); const neu = await p.evaluate(() => P.items().find(x => x.t === 'Interesting article')); ok('the rest becomes the note', neu?.n.includes('https://example.org/a <img'), neu);
    await p.evaluate(() => { while (P.zurueck()); }); await t.zeit(300);
    await p.evaluate(() => P.openEd('c')); await t.zeit(300); await t.meldet('hinein', { text: 'Second text' }); ok('an open window stays', await feld() === undefined && await p.evaluate(() => !!document.querySelector('dialog[open]')));
    /* The browser reports the closed window in its own time, not in that of the test clock. Only then may the clock go on. */
    await p.evaluate(() => new Promise(r => { document.addEventListener('close', r, { capture: true, once: true }); P.zurueck(); }).then(() => 0)); await t.zeit(900); ok('then it comes', await feld() === 'Second text', await feld()); await p.evaluate(() => { while (P.zurueck()); }); await t.zeit(300);
    await p.evaluate(() => P.setFn({ hineinteilen: false })); await t.zeit(600); ok('off: gone from the share menu', JSON.stringify(await t.letzt('teilziel')) === '{"teilen":false,"auswahl":false}'); await t.meldet('hinein', { text: 'Third' }); ok('and nothing opens', await feld() === undefined);
    await t.meldet('auf', { was: 'oeffne', id: 'c' }); ok('a step opens', await p.evaluate(() => [...document.querySelectorAll('dialog[open] input,dialog[open] textarea')].some(e => e.value === 'Call the office'))); await p.evaluate(() => { while (P.zurueck()); }); await t.zeit(300);
    await p.evaluate(() => P.go('schlachtfeld')); await t.zeit(500); await t.meldet('auf', { was: 'tagesstart', id: '' }); ok('morning: the day opens', await p.evaluate(() => P.S.v === 'heute' && !!document.querySelector('dialog[open]')), await t.offen());
    await p.evaluate(() => { while (P.zurueck()); }); await t.meldet('auf', { was: 'oeffne', id: 'gone' }); ok('an unknown step leads to Today', await p.evaluate(() => P.S.v === 'heute' && !document.querySelector('dialog[open]')));
    await t.c.close(); },

  stimme: async () => {
    const t = await app(), p = t.p; await p.evaluate(() => { sagt.sprich = { text: 'Water the plants tomorrow' }; }); await t.meldet('auf', { was: 'sprich', id: '' }); await t.zeit(300);
    ok('spoken text lands in the entry', await p.evaluate(() => document.querySelector('#bd-q')?.value) === 'Water the plants tomorrow'); await p.evaluate(() => { while (P.zurueck()); }); await t.zeit(300);
    await p.evaluate(() => { sagt.vorlesen = { ganz: true }; P.mod.system.vorlesen(); }); await t.zeit(200); const v = await t.letzt('vorlesen');
    ok('the day read aloud', /^Wednesday, 15 September\./.test(v.text) && /1 step is planned\. 09:30, Measure the plot\./.test(v.text) && /1 step is due\. Order timber\./.test(v.text) && /1 step is overdue/.test(v.text), v.text);
    await p.evaluate(() => { P.setFn({ diktat: false }); }); ok('voice entry off', !await p.evaluate(() => P.mod.system.kannSprechen()));
    const k = await p.evaluate(() => P.aktionen(P.it('a')).find(a => a.id === 'sy-kal')?.run(P.it('a'))); await t.zeit(100); const c = await t.letzt('kalender');
    ok('calendar entry with time', c.titel === 'Measure the plot' && c.von === H + 'T09:30' && c.bis === H + 'T11:00' && c.ganztags === false, c); await t.c.close();
    const u = await app({ kann: KANN.filter(k => !['sprich', 'vorlesen', 'kalender', 'anheften', 'kachel'].includes(k)) }); ok('what the phone cannot do is not offered', await u.p.evaluate(() => !P.FN.diktat && !P.FN.vorlesen && !P.FN.handykalender && !!P.FN.widgets)); await u.c.close(); },

  sperre: async () => {
    const t = await app(), p = t.p; await p.evaluate(() => { sagt.sperre = { an: false, warum: 'ohne' }; P.setFn({ sperre: true }); }); await t.zeit(300);
    ok('without a screen lock it stays off', !await p.evaluate(() => P.on('sperre')) && /no screen lock/.test(await t.toast()), await t.toast()); ok('asked once', (await t.ruf('sperre')).length === 1);
    await p.evaluate(() => { sagt.sperre = { an: true }; P.setFn({ sperre: true }); }); await t.zeit(300); ok('confirmed: on', await p.evaluate(() => P.on('sperre')) && (await t.letzt('sperre')).nach === 5);
    await p.evaluate(() => { sagt.sperre = { an: true, warum: 'nein' }; P.setFn({ sperre: false }); }); await t.zeit(300); ok('not confirmed: stays on', await p.evaluate(() => P.on('sperre')) && (await t.ruf('sperre')).length === 3);
    await p.evaluate(() => { sagt.sperre = { an: true }; P.setFn({ 'sperre.nach': '0' }); }); await t.zeit(300); ok('a new time goes to the app', (await t.letzt('sperre')).nach === 0); await t.c.close();
    const u = await app({ vorher: 'sagt.lage={sperre:true,gesichert:true};' }); ok('the app knows better', await u.p.evaluate(() => P.on('sperre')) && !(await u.ruf('sperre')).length); await u.c.close(); },

  rahmen: async () => {
    const t = await app({ w: 360, h: 740 }), p = t.p; ok('nothing open', (await t.letzt('zurueck')).an === false); await p.evaluate(() => P.openEd('a')); await t.zeit(200); ok('something open', (await t.letzt('zurueck')).an === true);
    await p.evaluate(() => P.zurueck()); await t.zeit(200); ok('closed again', (await t.letzt('zurueck')).an === false);
    await p.evaluate(() => P.go('schlachtfeld')); await t.zeit(600); await p.evaluate(() => Linsen.auf('bruch', document.querySelector('[data-linse="bruch"]'))); await t.zeit(900); ok('a lens counts too', (await t.letzt('zurueck')).an === true); await p.evaluate(() => P.zurueck()); await t.zeit(900);
    for (let i = 0; i < 4; i++) { await p.evaluate(() => P.go('woche')); await t.zeit(300); await p.evaluate(() => P.go('heute')); await t.zeit(300); } await p.evaluate(() => P.later()); await t.zeit(300); await p.evaluate(() => P.setFn({ widgets: true })); await t.zeit(300);
    ok('the view used most becomes a shortcut', (await t.letzt('kurz')).liste.map(x => x.id).join() === 'woche', await t.letzt('kurz'));
    await p.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'sy.widgets'; document.body.append(b); b.click(); b.remove(); }); await t.zeit(400); ok('sheet for the home screen', await t.offen() === 'On the home screen', await t.offen()); ok('no sideways scrolling', await t.ueber() <= 0); await t.bild('sy-widgets-360');
    await p.evaluate(() => { sagt.anheften = { an: true }; }); await p.tap('dialog[open] [data-w=last]'); await t.zeit(100); ok('the phone is asked', (await t.letzt('anheften')).welches === 'last'); await t.c.close();
    /* The first timer asks once for the permission */
    const u = await app({ erlaubnis: 'default', vorher: "erlaubt='default';" }); await u.p.evaluate(() => P.mod.heute.starte('a')); await u.zeit(1500); ok('asked at the first timer', /running timer/.test(await u.offen()), await u.offen()); await u.p.evaluate(() => { while (P.zurueck()); }); await u.zeit(200);
    await u.p.evaluate(() => { P.mod.heute.stoppe(Date.now()); }); await u.p.evaluate(() => P.mod.heute.starte('b')); await u.zeit(1500); ok('never again', !await u.offen()); await u.c.close(); },

  browser: async () => { const t = await T.auf({ w: 412, h: 867, touch: true, plan: D.plan({ n: 30 }), ansicht: 'heute' }); ok('in a browser nothing of it exists', await t.p.evaluate(() => !P.mod.system && !P.FN.widgets && !P.FN.sperre)); await t.c.close(); } });
