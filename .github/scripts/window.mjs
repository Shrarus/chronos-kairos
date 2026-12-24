/* Checks the running program from the outside: is the page there, the map drawn, the plan still there after a restart?
     node window.mjs <port> <folder for pictures> <name> first      creates a goal with one step
     node window.mjs <port> <folder for pictures> <name> second     finds it again after the restart
     node window.mjs <port> <folder for pictures> <name> only       only start and map */
import { verbinde, bis, pause, liste, karteDa } from './cdp.mjs';
const [port, ordner, name, lauf = 'only'] = process.argv.slice(2), { ok, teil, ende } = liste();

let s;
await teil(`Start (${name}, ${lauf})`, async () => {
  s = await verbinde(+port, /^app:\/\/kairos\//, 120000);
  const z = await bis('Page loaded', () => s.werte(() => document.readyState === 'complete' && P.loaded && { titel: document.title, adresse: location.href, programm: { art: Programm.art, system: Programm.system, fassung: Programm.fassung, bruecke: !!Programm.claude }, chromium: navigator.userAgent.match(/Chrome\/([\d.]+)/)?.[1], fenster: [innerWidth, innerHeight, devicePixelRatio], sichtbar: document.visibilityState, schrift: document.fonts.size }), 60000);
  ok('the page runs as a program', z.programm.art === 'desktop' && z.programm.fassung === (process.env.FASSUNG || z.programm.fassung).replace(/-.*/, ''), z);
  await pause(2500); await s.bild(`${ordner}/${name}-${lauf}-start.png`);
});
if (s) {
  await teil('Map', async () => {
    /* On the first start the sample plan is open. End it first, otherwise the step ends up in it and disappears with it. */
    await s.werte(() => { P.mod.start?.ende?.(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); }); await pause(400);
    if (lauf === 'second') ok('the step from the first run is still there', await s.werte(() => P.open().some(x => x.t === 'Test from the build')), await s.werte(() => P.open().length));
    else await s.werte(() => { const z = P.neu({ t: 'Test', b: 'projekt', e: P.addD(P.today(), 90) }); P.save([z, P.neu({ t: 'Test from the build', p: z[0], e: P.addD(P.today(), 5), h: 12 }, 1)], 'Test'); });
    await s.werte(() => { P.go('schlachtfeld'); });
    const k = await bis('Dots on the map', async () => { const k = await s.werte(karteDa); return k.punkte > 150 && k; }).catch(async () => s.werte(karteDa));
    ok('the map is drawn', k.punkte > 150, k); await pause(1500); await s.bild(`${ordner}/${name}-${lauf}-map.png`);
  });
  await teil('Today', async () => { await s.werte(() => { P.go('heute'); }); await pause(900); ok('View Today', await s.werte(() => P.S.v === 'heute' && document.body.innerText.length > 100)); await s.bild(`${ordner}/${name}-${lauf}-today.png`); await s.werte(() => { P.go('schlachtfeld'); }); await pause(900); });
  /* On GitHub's shared machines the check for a new version often fails because of the rate limit of the API. That goes into the log but is not an error. */
  await teil('Console', async () => { const netz = s.konsole.filter(z => z.includes('api.github.com')), rest = s.konsole.filter(z => !z.includes('api.github.com')); for (const z of netz) console.log('Note  ' + z); ok('no errors in the console', !rest.length, rest.slice(0, 6)); });
  s.zu();
}
process.exit(ende());
