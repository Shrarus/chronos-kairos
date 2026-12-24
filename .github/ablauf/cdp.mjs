/* Spricht mit einer laufenden Seite über das Entwicklerprotokoll von Chromium. Braucht nur Node ab 22, keine Pakete.
   const s=await verbinde(9222,/^app:\/\/kairos\//); await s.werte(()=>document.title); await s.bild('karte.png') */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export const pause = ms => new Promise(r => setTimeout(r, ms));

/** Wiederholt tu(), bis etwas Wahres herauskommt. Fehler zählen als „noch nicht“. */
export async function bis(was, tu, frist = 30000) {
  const ende = Date.now() + frist; let letzter;
  do { try { const w = await tu(); if (w) return w; letzter = undefined; } catch (e) { letzter = e; } await pause(300); } while (Date.now() < ende);
  throw Error(`Nicht innerhalb von ${frist / 1000} s: ${was}${letzter ? ' (' + letzter.message + ')' : ''}`);
}

export async function verbinde(port, adresse, frist = 90000) {
  const ziel = await bis(`Seite ${adresse} an Port ${port}`, async () => {
    const l = await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(5000) })).json();
    return l.find(z => z.type === 'page' && adresse.test(z.url));
  }, frist);
  const ws = new WebSocket(ziel.webSocketDebuggerUrl); await new Promise((ja, nein) => { ws.onopen = ja; ws.onerror = () => nein(Error('Verbindung zur Seite abgelehnt')); });
  const offen = new Map(), konsole = []; let nr = 0;
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { const o = offen.get(m.id); offen.delete(m.id); m.error ? o?.nein(Error(m.error.message)) : o?.ja(m.result); }
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) konsole.push(m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description).join(' '));
    else if (m.method === 'Runtime.exceptionThrown') konsole.push('Ausnahme: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    else if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(m.params.entry.level)) konsole.push(m.params.entry.level + ': ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  };
  ws.onclose = () => { for (const o of offen.values()) o.nein(Error('Die Seite ist nicht mehr da')); offen.clear(); };
  const sende = (method, params = {}) => new Promise((ja, nein) => {
    if (ws.readyState !== 1) return nein(Error('Die Seite ist nicht mehr da'));
    const id = ++nr, uhr = setTimeout(() => { offen.delete(id); nein(Error('Keine Antwort auf ' + method)); }, 40000);
    offen.set(id, { ja: w => { clearTimeout(uhr); ja(w); }, nein: e => { clearTimeout(uhr); nein(e); } }); ws.send(JSON.stringify({ id, method, params }));
  });
  await sende('Runtime.enable'); await sende('Log.enable'); await sende('Page.enable');
  return {
    sende, konsole, url: ziel.url, zu: () => ws.close(),
    /** Führt f in der Seite aus, so als hätte gerade jemand getippt */
    async werte(f, ...a) {
      const r = await sende('Runtime.evaluate', { expression: typeof f === 'string' ? f : `(${f})(${a.map(x => JSON.stringify(x)).join()})`, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async bild(datei) { const r = await sende('Page.captureScreenshot', { format: 'png' }); mkdirSync(dirname(datei), { recursive: true }); writeFileSync(datei, Buffer.from(r.data, 'base64')); },
  };
}

/** Prüfliste: Jede Zeile steht im Protokoll, am Ende zählt sie. Eine misslungene hält die nächsten nicht auf. */
export function liste() {
  const schlecht = []; let gut = 0;
  const ok = (name, wahr, mehr = '') => { console.log(`${wahr ? 'ok    ' : 'FEHLER'}  ${name}${mehr !== '' ? '  [' + (typeof mehr === 'string' ? mehr : JSON.stringify(mehr)).slice(0, 600) + ']' : ''}`); wahr ? gut++ : schlecht.push(name); return !!wahr; };
  const teil = async (name, tu) => { console.log('\n== ' + name); try { await tu(); } catch (e) { ok(name + ' abgebrochen', false, e.message); } };
  const ende = () => { console.log(`\n${gut} gut, ${schlecht.length} schlecht`); for (const s of schlecht) console.log((process.env.GITHUB_ACTIONS ? '::error::' : '- ') + s); return schlecht.length ? 1 : 0; };
  return { ok, teil, ende };
}

/** Läuft in der Seite: Ist die Karte gezeichnet? Zählt helle Punkte auf der Leinwand des Schlachtfelds. */
export const karteDa = () => {
  const c = document.querySelector('#topo'); if (!c || !c.width || c.closest('[hidden]')) return { punkte: 0 };
  const k = document.createElement('canvas'); k.width = 240; k.height = 160; const g = k.getContext('2d'); g.drawImage(c, 0, 0, 240, 160);
  const d = g.getImageData(0, 0, 240, 160).data; let punkte = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40 && d[i] + d[i + 1] + d[i + 2] > 90) punkte++;
  return { punkte, breite: c.width, hoehe: c.height };
};
