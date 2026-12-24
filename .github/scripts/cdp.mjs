/* Talks to a running page through Chromium's developer protocol. Needs only Node 22 or later, no packages.
   const s=await verbinde(9222,/^app:\/\/kairos\//); await s.werte(()=>document.title); await s.bild('map.png') */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export const pause = ms => new Promise(r => setTimeout(r, ms));

/** Repeats tu() until something true comes out. Errors count as “not yet”. */
export async function bis(was, tu, frist = 30000) {
  const ende = Date.now() + frist; let letzter;
  do { try { const w = await tu(); if (w) return w; letzter = undefined; } catch (e) { letzter = e; } await pause(300); } while (Date.now() < ende);
  throw Error(`Not within ${frist / 1000} s: ${was}${letzter ? ' (' + letzter.message + ')' : ''}`);
}

export async function verbinde(port, adresse, frist = 90000) {
  const ziel = await bis(`Page ${adresse} at port ${port}`, async () => {
    const l = await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(5000) })).json();
    return l.find(z => z.type === 'page' && adresse.test(z.url));
  }, frist);
  const ws = new WebSocket(ziel.webSocketDebuggerUrl); await new Promise((ja, nein) => { ws.onopen = ja; ws.onerror = () => nein(Error('Connection to the page refused')); });
  const offen = new Map(), konsole = []; let nr = 0;
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { const o = offen.get(m.id); offen.delete(m.id); m.error ? o?.nein(Error(m.error.message)) : o?.ja(m.result); }
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) konsole.push(m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description).join(' '));
    else if (m.method === 'Runtime.exceptionThrown') konsole.push('Exception: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    else if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(m.params.entry.level)) konsole.push(m.params.entry.level + ': ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  };
  ws.onclose = () => { for (const o of offen.values()) o.nein(Error('The page is gone')); offen.clear(); };
  const sende = (method, params = {}) => new Promise((ja, nein) => {
    if (ws.readyState !== 1) return nein(Error('The page is gone'));
    const id = ++nr, uhr = setTimeout(() => { offen.delete(id); nein(Error('No answer to ' + method)); }, 40000);
    offen.set(id, { ja: w => { clearTimeout(uhr); ja(w); }, nein: e => { clearTimeout(uhr); nein(e); } }); ws.send(JSON.stringify({ id, method, params }));
  });
  await sende('Runtime.enable'); await sende('Log.enable'); await sende('Page.enable');
  return {
    sende, konsole, url: ziel.url, zu: () => ws.close(),
    /** Runs f in the page as if someone had just tapped */
    async werte(f, ...a) {
      const r = await sende('Runtime.evaluate', { expression: typeof f === 'string' ? f : `(${f})(${a.map(x => JSON.stringify(x)).join()})`, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async bild(datei) { const r = await sende('Page.captureScreenshot', { format: 'png' }); mkdirSync(dirname(datei), { recursive: true }); writeFileSync(datei, Buffer.from(r.data, 'base64')); },
  };
}

/** Checklist: every line goes into the log and is counted at the end. A failed one does not hold up the next ones. */
export function liste() {
  const schlecht = []; let gut = 0;
  const ok = (name, wahr, mehr = '') => { console.log(`${wahr ? 'ok  ' : 'FAIL'}  ${name}${mehr !== '' ? '  [' + (typeof mehr === 'string' ? mehr : JSON.stringify(mehr)).slice(0, 600) + ']' : ''}`); wahr ? gut++ : schlecht.push(name); return !!wahr; };
  const teil = async (name, tu) => { console.log('\n== ' + name); try { await tu(); } catch (e) { ok(name + ' aborted', false, e.message); } };
  const ende = () => { console.log(`\n${gut} good, ${schlecht.length} bad`); for (const s of schlecht) console.log((process.env.GITHUB_ACTIONS ? '::error::' : '- ') + s); return schlecht.length ? 1 : 0; };
  return { ok, teil, ende };
}

/** Runs in the page: is the map drawn? Counts bright dots on the canvas of the Battlefield. */
export const karteDa = () => {
  const c = document.querySelector('#topo'); if (!c || !c.width || c.closest('[hidden]')) return { punkte: 0 };
  const k = document.createElement('canvas'); k.width = 240; k.height = 160; const g = k.getContext('2d'); g.drawImage(c, 0, 0, 240, 160);
  const d = g.getImageData(0, 0, 240, 160).data; let punkte = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40 && d[i] + d[i + 1] + d[i + 2] > 90) punkte++;
  return { punkte, breite: c.width, hoehe: c.height };
};
