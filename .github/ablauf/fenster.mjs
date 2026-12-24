/* Prüft das laufende Programm von außen: Ist die Seite da, die Karte gezeichnet, der Plan nach einem Neustart noch vorhanden?
     node fenster.mjs <port> <ordner für bilder> <name> erster     legt ein Ziel mit einem Schritt an
     node fenster.mjs <port> <ordner für bilder> <name> zweiter    findet ihn nach dem Neustart wieder
     node fenster.mjs <port> <ordner für bilder> <name> nur        nur Start und Karte */
import { verbinde, bis, pause, liste, karteDa } from './cdp.mjs';
const [port, ordner, name, lauf = 'nur'] = process.argv.slice(2), { ok, teil, ende } = liste();

let s;
await teil(`Start (${name}, ${lauf})`, async () => {
  s = await verbinde(+port, /^app:\/\/kairos\//, 120000);
  const z = await bis('Seite geladen', () => s.werte(() => document.readyState === 'complete' && P.loaded && { titel: document.title, adresse: location.href, programm: { art: Programm.art, system: Programm.system, fassung: Programm.fassung, bruecke: !!Programm.claude }, chromium: navigator.userAgent.match(/Chrome\/([\d.]+)/)?.[1], fenster: [innerWidth, innerHeight, devicePixelRatio], sichtbar: document.visibilityState, schrift: document.fonts.size }), 60000);
  ok('die Seite läuft als Programm', z.programm.art === 'desktop' && z.programm.fassung === (process.env.FASSUNG || z.programm.fassung).replace(/-.*/, ''), z);
  await pause(2500); await s.bild(`${ordner}/${name}-${lauf}-start.png`);
});
if (s) {
  await teil('Karte', async () => {
    /* Beim ersten Start ist der Beispielplan offen. Erst beenden, sonst landet der Schritt darin und verschwindet mit ihm. */
    await s.werte(() => { P.mod.start?.ende?.(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); }); await pause(400);
    if (lauf === 'zweiter') ok('der Schritt aus dem ersten Lauf ist noch da', await s.werte(() => P.open().some(x => x.t === 'Probe aus dem Bau')), await s.werte(() => P.open().length));
    else await s.werte(() => { const z = P.neu({ t: 'Probe', b: 'projekt', e: P.addD(P.today(), 90) }); P.save([z, P.neu({ t: 'Probe aus dem Bau', p: z[0], e: P.addD(P.today(), 5), h: 12 }, 1)], 'Probe'); });
    await s.werte(() => { P.go('schlachtfeld'); });
    const k = await bis('Punkte auf der Karte', async () => { const k = await s.werte(karteDa); return k.punkte > 150 && k; }).catch(async () => s.werte(karteDa));
    ok('die Karte ist gezeichnet', k.punkte > 150, k); await pause(1500); await s.bild(`${ordner}/${name}-${lauf}-karte.png`);
  });
  await teil('Heute', async () => { await s.werte(() => { P.go('heute'); }); await pause(900); ok('Ansicht Heute', await s.werte(() => P.S.v === 'heute' && document.body.innerText.length > 100)); await s.bild(`${ordner}/${name}-${lauf}-heute.png`); await s.werte(() => { P.go('schlachtfeld'); }); await pause(900); });
  /* Der Blick nach einer neuen Fassung scheitert auf den geteilten Rechnern von GitHub öfter am Zählwerk der Schnittstelle. Das steht im Protokoll, ist aber kein Fehler. */
  await teil('Konsole', async () => { const netz = s.konsole.filter(z => z.includes('api.github.com')), rest = s.konsole.filter(z => !z.includes('api.github.com')); for (const z of netz) console.log('Hinweis ' + z); ok('keine Fehler in der Konsole', !rest.length, rest.slice(0, 6)); });
  s.zu();
}
process.exit(ende());
