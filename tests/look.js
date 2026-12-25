/* The four looks: every view fits the width, text stands out from the painted ground, the rain respects the motion setting. */
const T = require('./lib'),
  {ok, D} = T,
  reich = require('./data-rich'),
  jetzt = D.HEUTE + 'T10:00:00';
/* Additional rules. The content policy of the page would not allow a <style>. */
const stilDazu = (p, text) =>
  p.evaluateHandle(t => {
    const s = new CSSStyleSheet();
    s.replaceSync(t);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, s];
    return s;
  }, text);
/* All features on, transitions waited for */
const auf = async (look, w, o = {}) => {
  const t = await T.auf({w, h: w < 700 ? 844 : 1000, touch: w < 1000, look, mv: false, ruhe: true, plan: reich(120), jetzt, ...o});
  await t.p.evaluate(() => P.schalte(Object.keys(P.FN), true));
  await t.p.clock.runFor(6000);
  return t;
};
const breite = (look, w) => async () => {
  const t = await auf(look, w),
    p = t.p,
    V = await p.evaluate(() => Object.keys(P.VIEW));
  ok(look+': there are views', V.length > 40, V.length);
  for (const v of V) {
    await p.evaluate(v => P.go(v), v);
    await p.clock.runFor(200);
    const u = await t.ueber();
    ok(`${look} ${w} ${v}: no overflow`, u <= 0, u);
    ok(`${look} ${w} ${v}: no message`, !t.log.length, t.log.splice(0).slice(0, 3));
  }
};
/* Text against the ground as it is really painted, patterns included: picture without text, then mean and brightest 10 percent per piece of text */
const kontrast = look => async () => {
  const maler = (await T.auf({plan: 'leer', ansicht: 'heute', stumm: true})).p;
  for (const w of [1440, 390]) {
    const t = await auf(look, w),
      p = t.p;
    for (const v of ['heute', 'ziele', 'tabelle', 'messziele', 'uebersicht', 'funktionen']) {
      await p.evaluate(v => {
        P.go(v);
        scrollTo(0, 0);
      }, v);
      await p.clock.runFor(900);
      const L = await p.evaluate(() => {
        const A = [],
          q = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = q.nextNode())) {
          if (!n.data.trim()) continue;
          const e = n.parentElement,
            s = getComputedStyle(e);
          if (
            e.closest('canvas,script,style,option,svg,[hidden],:disabled,[aria-disabled=true]') ||
            s.visibility !== 'visible' ||
            /* Numbers that the background paints in the shape of letters. Older browsers report background-clip differently. */
            /text/.test(s.backgroundClip) ||
            (/, 0\)$/.test(s.webkitTextFillColor) && !/, 0\)$/.test(s.backgroundColor)) ||
            !e.checkVisibility()
          )
            continue;
          const r = document.createRange();
          r.selectNodeContents(n);
          const b = r.getClientRects()[0];
          if (!b || b.width < 3 || b.height < 3 || b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth) continue;
          /* Places with something else on top do not count */
          const ecken = [
            [0.5, 0.5],
            [0.02, 0.1],
            [0.98, 0.1],
            [0.02, 0.9],
            [0.98, 0.9],
          ].map(([u, v]) => document.elementFromPoint(b.x + b.width * u, b.y + b.height * v));
          if (ecken.some(o => !o || (!e.contains(o) && !o.contains(e)))) continue;
          let op = 1;
          for (let a = e; a; a = a.parentElement) op *= +getComputedStyle(a).opacity;
          A.push({
            t: n.data.trim().slice(0, 28),
            k: e.tagName + '.' + (e.getAttribute('class') || ''),
            c: s.webkitTextFillColor,
            op,
            fs: parseFloat(s.fontSize),
            fw: +s.fontWeight,
            r: [b.x, b.y, b.width, b.height],
          });
        }
        return A;
      });
      const stil = await stilDazu(
        p,
        '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;transition:none!important}',
      );
      const bild = (await p.screenshot()).toString('base64');
      await stil.evaluate(s => (document.adoptedStyleSheets = [...document.adoptedStyleSheets].filter(x => x !== s)));
      const matt = await maler.evaluate(
        async ({bild, L}) => {
          const i = new Image();
          i.src = 'data:image/png;base64,' + bild;
          await i.decode();
          const c = document.createElement('canvas');
          c.width = i.width;
          c.height = i.height;
          const g = c.getContext('2d', {willReadFrequently: true});
          g.drawImage(i, 0, 0);
          const lin = v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
            hell = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]),
            abstand = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
            schlecht = [];
          for (const a of L) {
            let f = a.c.match(/[\d.]+/g).map(Number);
            if (a.c.startsWith('color(srgb')) f = [...f.slice(0, 3).map(x => x * 255), ...f.slice(3)];
            const al = (f[3] ?? 1) * a.op,
              [x, y, w, h] = a.r.map(Math.round);
            if (w < 2 || h < 2) continue;
            const d = g.getImageData(x, y, w, h).data,
              px = [];
            for (let j = 0; j < d.length; j += 4) px.push([d[j], d[j + 1], d[j + 2]]);
            px.sort((a, b) => hell(a) - hell(b));
            const mitte = [0, 1, 2].map(j => px.reduce((s, q) => s + q[j], 0) / px.length),
              hoch = px[Math.floor(px.length * 0.9)];
            const k = [mitte, hoch].map(u => abstand(hell([0, 1, 2].map(j => f[j] * al + u[j] * (1 - al))), hell(u))),
              gross = a.fs >= 24 || (a.fs >= 18.6 && a.fw >= 700);
            if (k[0] < (gross ? 3 : 4.5) || k[1] < 3) schlecht.push([a.k, a.t, +k[0].toFixed(2), +k[1].toFixed(2)]);
          }
          return schlecht;
        },
        {bild, L},
      );
      ok(`${look} ${w} ${v}: ${L.length} pieces of text measured`, L.length > 10);
      ok(`${look} ${w} ${v}: text stands out`, !matt.length, matt);
    }
    await t.c.close();
  }
};
T.teile({
  arkan390: breite('arkan', 390),
  arkan768: breite('arkan', 768),
  arkan1440: breite('arkan', 1440),
  nacht390: breite('nacht', 390),
  stadt390: breite('stadt', 390),
  ultra390: breite('ultra', 390),
  ultra1440: breite('ultra', 1440),
  kontrastArkan: kontrast('arkan'),
  kontrastUltra: kontrast('ultra'),
  kontrastNacht: kontrast('nacht'),
  kontrastStadt: kontrast('stadt'),
  /* Motion off: the rain stands still. Without a choice of your own the system setting applies. */
  bewegung: async () => {
    for (const [n, o, still, ohne] of [
      ['Switch off', {mv: false}, true],
      ['System wants calm, nothing chosen', {ruhe: true}, true, true],
      ['System wants calm, motion chosen by the person', {ruhe: true}, false],
      ['Motion on', {}, false],
      ['double density', {dsf: 2}, false],
    ]) {
      const t = await T.auf({ansicht: 'heute', plan: D.plan({n: 60}), jetzt, ...o}),
        p = t.p;
      if (ohne) {
        await p.evaluate(() => localStorage.removeItem('kairos2-look'));
        await p.reload();
        await p.clock.runFor(1500);
        ok(n+': the app starts with the code rain', await p.evaluate(() => Look.id === 'nacht' && !Look.ultra && document.querySelector('#lk').textContent === 'Look: Code rain'));
      }
      await stilDazu(p, 'body>*:not(#rain),body>*:not(#rain) *{visibility:hidden!important}#rain{opacity:1!important}');
      const a = await p.screenshot();
      await p.clock.runFor(2500);
      const b = await p.screenshot();
      ok(n+': the rain is there', a.length > 30000, a.length);
      ok(n + (still ? ': stands still' : ': moves'), a.equals(b) === still);
      await t.c.close();
    }
  },
});
