# Architecture

For everybody who wants to change the code. How the app should look is described in [design.md](design.md), how the tests run in [tests/README.md](../tests/README.md).

- [Overview](#overview)
- [German names in the code](#german-names-in-the-code)
- [Files](#files)
- [The plan in storage](#the-plan-in-storage)
- [Sync between devices](#sync-between-devices)
- [The core P](#the-core-p)
- [Add a feature](#add-a-feature)
- [Add a lens](#add-a-lens)
- [The AI](#the-ai)
- [Add an AI provider](#add-an-ai-provider)
- [Rules for the code](#rules-for-the-code)
- [Tools and publishing](#tools-and-publishing)

## Overview

The app is a static page. There is no build step, there are no packages and there is no server of its own. `index.html` loads styles and plain scripts in a fixed order, and every script creates at most one global name.

```
Look, Store, KI          do not know each other and know nothing about the page
        P                core: data, features, templates, connection points
  modules (mod-*.js)     views and features, they register with P
  Karte, Linsen          battlefield and lenses, they register with P too
  geraete, start         storage dialog, second device, first start
  phone, motion          the same page as an app for one thumb: bars, sheets, gestures, shaking
```

When the page opens, `Store` reads the plan from the device, `P` takes it in and draws the current view. Then `Store` syncs with GitHub if it is connected. Every change goes through `P.save`: it lands in the undo list, on the device and shortly afterwards on GitHub. Then the view is drawn again.

## German names in the code

The app started in German. The interface, the comments and the documents are English now, but file names, identifiers, storage keys and stored values are still German. The stored ones have to stay, otherwise existing plans would no longer load. The others stay so that the names match each other. These are the most important ones:

| In the code | Meaning |
|---|---|
| `beruf studium sicht geld projekt leben` | the six areas the app starts with: Career, Degrees, Visibility, Money, My projects, Life. The person can rename them and add own ones, see [below](#the-areas) |
| `offen laeuft fertig geparkt` | the four states: Open, In progress, Done, Parked |
| `schlachtfeld missionen heute plan minmax strategie messen rueck ki` | the nine sections of the menu: Battlefield, Mission Board, Today, Plan, Min-Max, Forecast, Measure, Review, AI |
| `Karte`, `Auge`, `Linsen` | the map on the battlefield, the eye above it, the lenses |
| `bruch wasser visier gefuege chronik` | the five lenses: Fault zones, Resources, Targeting, Lattice, Chronicle |
| `nacht ultra arkan stadt` | the four looks: Code rain, Ultra arcane rain, Arcane rain, Neon city. For styles and drawing `ultra` is `arkan`, plus `data-ultra` on the page and `Look.ultra` |
| `Store.inProbe`, `beispiel` | the example is open, nothing is saved |
| `geraete`, `koppeln`, `zugang` | devices, pair, access to GitHub |
| `kairos2-daten`, `-nutzung`, `-verlauf`, `-ordner` | data, usage, history, folder |
| `tools/`, `desktop/`, `tests/run.js` | tools, desktop program, test runner |
| `stamp.py`, `check.py`, `onefile.py`, `glyphs.py`, `tarot.py` | update the file lists, check the folder, one file, symbols, cards |

## Files

| File | Task |
|---|---|
| `index.html` | page skeleton, Content Security Policy (CSP), list of styles and scripts |
| `sw.js` | service worker: the app starts without a connection and switches to a new version only when asked |
| `js/look.js`, `js/patterns.js` | four looks with their colors, code rain and city, dot patterns, the shared clock for all drawing, which also measures whether the device keeps up (`Look.last`) and then pauses longer |
| `js/store.js` | storage on the device and sync with GitHub |
| `js/core.js` | `P`, the core |
| `js/charts.js` | charts: `P.chart` |
| `js/app.js` | header, navigation, plan views, editor for entries |
| `js/features.js` | the “Features” menu |
| `js/areas.js` | the areas: colors, patterns, symbols, the fields beside the eye, and the sheets for changing them, see below |
| `js/symbols.js`, `js/symbols-*.js` | sets of symbols for the areas, origins in `docs/symbols.md` |
| `js/mod-*.js` | one module each, with several features |
| `js/ai.js`, `js/ai-plan.js`, `js/mod-ai.js`, `js/mod-evaluation.js` | the AI, see below |
| `js/maths.js` | pure math: geometry, statistics, networks, fractals |
| `js/eye.js`, `js/map.js` | the battlefield |
| `js/aim.js` | the apparatus of Targeting on the battlefield, on a canvas of its own above the map. `js/map.js` hands over the projection with `Visier.ruhe(K)` after every redraw and says with `Visier.zeige(true)` that somebody points at it |
| `js/mod-forecast.js` | how likely each deadline is missed, learned from the earlier ones, and what is deliberately not part of it |
| `js/signs.js` | the alchemical signs of the arcane rain, origins in `docs/signs.md` |
| `js/ultra.js` | the buildings of the look Ultra arcane rain: slabs, camera, light as dots, waves, see `docs/design.md` |
| `js/rain.js` | the arcane rain: falling signs, edges they break at, what is highlighted, the cards and how one is chosen, see `docs/signs.md` |
| `js/tarot.js` | 22 cards as dots of light, `Tarot.karte(n)`, origin in `docs/signs.md`. Written by `tools/tarot.py` |
| `js/pieces.js` | the six chess pieces of the enemies, for canvas and page |
| `js/enemies.js` | the forecast on the battlefield: enemies, shields, attack, defense, explosions |
| `js/hologram.js` | camera, light pens and shapes in space on an ordinary canvas. Knows nothing about the plan |
| `js/omens.js` | the maths of the Mission Board: what an arrangement leads to, collisions, ways out, finding an order. Draws nothing and never changes the plan |
| `js/board.js` | the Mission Board: scene, formations, dragging, trial. [How it works](mission-board.md) |
| `js/board-styles.js` | how the board is drawn: phylogenetic trees, Gothic church, microchip. Shapes, clustering and the maze router |
| `js/board-ritual.js` | the pop-up of the board: words about a sign beside a turning circle |
| `js/board-logos.js` | the words and numbers beside it: Logos and the trial console |
| `js/lenses.js`, `js/lens-*.js` | shared frame and the five lenses |
| `js/devices.js`, `js/qr.js` | “Storage” dialog, connection to GitHub, second device, installation |
| `js/shell.js` | what differs when the page runs inside one of the programs (Windows, Linux, Android) |
| `js/example.js`, `js/start.js` | invented example plan, first start |
| `js/phone.js`, `js/phone-touch.js` | the phone, see below: bars, menus, filters and panels from below, Back; swiping, pull to sync, selecting |
| `js/motion.js`, `js/motion-views.js`, `js/lens-shake.js` | shaking, tilting, vibration: the sensor, what a shake shows in the views and in the lenses |
| `js/map-phone.js` | the battlefield on the phone |
| `js/phone-system.js` | what the Android app shows outside the page: widgets, reminders, running time, share, voice, lock |
| `css/` | `base.css` for everything, `arcane.css` for the look Arcane rain, the rest belongs to the script of the same name. For the phone: `phone.css` frame, sheets and forms, `phone-views.css` one view after the other, `phone-lenses.css` the lenses |

The order is defined in one place only: in the lists `STILE` (styles) and `SKRIPTE` (scripts) in `tools/stamp.py`. That script writes them into `index.html` and `sw.js`.

## The plan in storage

The whole plan is one JSON object, on the device and in `plan.json` on GitHub:

```json
{"v":2,"cap":13,"items":{
"e-1":{"t":"Pass the language exam","b":"studium","st":"offen","e":"2028-06-30"},
"e-2":{"t":"Take a practice test","p":"e-1","st":"offen","e":"2027-10-01","h":2}
},"x":{
"t/e-2/2027-09":{"14":45}
}}
```

`cap` is the number of free hours per week. The file has one line per entry, so that the history on GitHub stays readable.

**`items`** are goals, stages and steps on at most three levels. An entry without children that is not a goal is called a step.

| Field | Meaning |
|---|---|
| `p` | id of the entry above, empty for a goal |
| `t`, `n` | title, note |
| `b` | area, only on the goal: `beruf studium sicht geld projekt leben` or the id of an own area, `b-…` |
| `st` | `offen`, `laeuft`, `fertig`, `geparkt` |
| `s`, `e`, `e0`, `d` | start, deadline, original deadline, done on |
| `h`, `c` | estimated hours, costs in euros |
| `ord`, `q`, `u` | order, origin, last changed |

Days are text in the form `YYYY-MM-DD`. Empty fields and zeros count as not present.

Modules add fields of their own, among them `w` weight, `nu` benefit, `dr` urgency, `ri` risk, `mu` mandatory, `dp` predecessors, `h1` and `h2` best and worst case, `fix` fixed date, `pd` and `pt` planned day and time, `rc` repetition, `vs` how often postponed, `tg` tags, `lk` link, `cl` checklist.

**`x`** contains everything else as flat records: text, number or boolean, no lists and no nested objects. The key always contains a slash:

| Key | Content |
|---|---|
| `o/…` | settings, for example `o/fn` for the switches of the features |
| `ar/<area>`, `o/ar` | what the person changed about an area, and the chosen set of symbols, see [The areas](#the-areas) |
| `m/<id>`, `l/<id>/<YYYY-MM>` | metric and its daily values |
| `t/<entry>/<YYYY-MM>` | tracked minutes per day |
| `h/<day>` | day plan |
| `j/<day>`, `r/<w, m or j>/…` | journal, reviews (`w` week, `m` month, `j` year) |
| `s/<id>`, `b/<id>` | scenarios, frozen plan snapshots |
| `v/<id>`, `f/<id>`, `a/<id>` | templates, custom fields, saved views |
| `p/<id>` | trash |
| `mb/o` | the order of the goals was set by hand (`an` 1, `d` day). From then on it counts everywhere. The order itself is `ord` of the goals |
| `mb/n/<goal>`, `mb/c/<id>`, `mb/v/<id>` | Mission Board: group `k` and place `x`, `y` (−1 to 1) of a goal, groups of your own, saved trials (`t` name, `z` arrangement as JSON) |
| `fc/<step>` | forecast frozen two weeks before a deadline (`p` percent, `e` deadline, `d` day), `n` times moved on the last day |
| `re/<id>`, `cl/<time>` | rules, evaluations by the AI |

Unknown fields and keys are kept. An older version of the app therefore deletes nothing that a newer one has written.

**Only on the device** (`localStorage`, or `sessionStorage` if the person chose not to stay signed in):

| Key | Content |
|---|---|
| `kairos2-daten` | `{d: plan, a: what was different in the last state shared with GitHub}`. If the plan equals that state, it says `b: 1` instead, without a shared state `b: null`. `w`: id of a file whose arrival is still unconfirmed |
| `kairos2-zugang` | access to GitHub |
| `kairos2-ui`, `kairos2-look` | expanded parts, chosen view, look |
| `kairos2-ki`, `kairos2-ki-nutzung`, `kairos2-ki-verlauf`, `kairos2-ki-nr` | keys and settings of the AI, usage, chats, short numbers of the entries |
| `kairos2-ordner` (IndexedDB) | chosen folder for Obsidian |

`Store.forget()` deletes all of this except the look. If you add a new key, it belongs in there too.

### The areas

A plan without records about areas has the six from above. That is the normal case, and nothing is written as long as nobody changes an area. Everything else is in the records `ar/<id>`, for one of the six or for an own one with an id from `P.uid('b')`:

| Field | Meaning |
|---|---|
| `t` | name, at most 24 characters |
| `f` | color `c1` to `c16`, a tone from `css/areas.css`. Never a color value, because plans can come from others |
| `z` | symbol `set:number`, or `siegel` for the seal although a set is chosen. Without it the area gets a symbol of the chosen set |
| `o` | order. The six have 10 to 60 without a record |
| `m` | number of its dot pattern in `Muster.FORM`, only for own areas |
| `weg` | 1 for one of the six that was removed. Own ones are deleted |

`o/ar` holds the chosen set of symbols in `set`. If the app does not know that set, the seals are shown and the record stays.

There are 1 to 12 areas. If two devices together have more, the first twelve count and `P.zuviel` names the others. A goal keeps the id of its area even if this device does not know it, and is shown under Life (`P.auffang()`) until the area arrives.

## Sync between devices

`Store` knows three states: the one on the device, the one on GitHub and the last one they shared. They are compared field by field. What was changed on one side only counts. If both sides changed the same field, the device that is syncing right now wins. If both started a journal text or a note in the same empty place, both texts are kept. Minutes (`t/…`) are added up, so that two devices on the same day lose no time. When writing, the app names the version it has read. If GitHub has moved on in the meantime, it reads again and retries. If no answer arrives, it remembers the id of the file it sent and asks at the next sync whether it arrived. Otherwise the same minutes would count twice.

“Undo” takes back only the fields that the step changed, and the editor saves only what was changed in it. In both cases, whatever has come from another device in the meantime stays.

The app never writes to a public repository.

## The core P

`P` is commented in detail in `js/core.js`. The essentials:

**Reading.** `P.it(id)`, `P.items()`, `P.steps()` (steps that are not parked), `P.open()` (the open ones among them), `P.kids(id)`, `P.par(x)`, `P.root(x)`, `P.area(x)`, `P.prog(x)`, `P.late(x)`, `P.rec('m/abc')`, `P.recs('m/')`. Expensive calculations belong in `P.memo('key', () => …)`. The result is valid until data, switches or the day change.

**Areas.** `P.AREA` (id to name) and `P.BEREICHE` (ids in order) are live: they always stay the same objects and are filled again when something changes. Never write a list of the six and never count to six.

| Call | Gives |
|---|---|
| `P.bereich(id)` | `{id, name, farbe, zeichen, satz, i}`: color as a CSS value, strokes of the chosen symbol as in `js/signs.js` or `''`, id of its set or `''`, place in the order. `null` if there is no such area |
| `P.bzeichen(id, size)` | the sign of the area as an SVG in `currentColor`, for `P.set` and templates. The seal if no symbol is chosen, with a third argument `true` nothing in that case |
| `P.bmale(g, id, x, y, r, color)` | the same sign on a canvas, `r` is half its height |
| `Look.f.bereich[i]` | color of `P.BEREICHE[i]` for a canvas |
| `Muster.fuellung(g, i, color, size)` | its dot pattern as a fill |
| `P.hook('bereiche-neu', '', f)` | runs after areas were added, renamed, moved or drawn differently. Colors, patterns and the fields beside the eye are up to date then |

**Writing.** Always as one step for “Undo”:

```js
P.patch(id, {e: '2027-10-01'}, 'Deadline changed');       // fields of one entry
P.put('o/beispiel', {tage: 7}, 'Setting saved');          // one record
P.save([[x.id, {...x, st: 'geparkt'}], P.neu({t: 'Ask again', p: ziel.id})], 'Plan changed');
```

**Drawing.** `h` is a template that escapes every value. Only its results get into the page, through `P.set`, `P.sheet`, views and connection points. In attributes that can be left out completely, use a separate `h`: `${zu ? h` disabled` : ''}`.

**Controls.** Buttons carry `data-act="name"`, inputs `data-chg` and `data-inp`, forms `data-sub`. The counterparts are `P.act`, `P.chg`, `P.inp` and `P.sub`. Dialogs: `P.sheet`, `P.form`, `P.ask`, `P.pick`.

**Connection points.** This is how modules extend each other without knowing each other:

| Call | What for |
|---|---|
| `P.fn({…})` | feature with a switch in the “Features” menu |
| `P.view({…})` | a view of its own |
| `P.field({…})` | field on an entry, including editor and table column |
| `P.aktion({…})` | action on an entry, in the editor, in the context menu and in the command search |
| `P.slot(place, fn, f)` | part of another view, for example `uebersicht` (overview), `heute` (today), `ziel` (goal), `dialog`, `speicher` (storage), `linse` (lens) |
| `P.hook(name, fn, f)` | react to something: `draw`, `saved`, `ops`, `tag` (new day), `pruefen` (plan check), `badge`, `zeile` (row) |
| `P.hint({…})` | suggestions for the optimizer |
| `P.provide(name, fn, f)` | a better answer to a question that others ask with `P.s.name(…)`, for example `gewicht` (weight), `wert` (value), `naechste` (next steps), `blockiert` (blocked), `stundenAm` (hours on a day) |
| `P.cmd`, `P.key`, `P.filter`, `P.column` | command, key, filter, table column. A filter with `chip: () => active && ['Name', remove]` appears on the phone as a chip that takes it off |

An error in a connection point goes to the console and does not stop the rest. If a feature is switched off, all its connection points rest and its data is kept.

**Days and numbers.** `P.today()`, `P.addD(day, n)`, `P.diffD(a, b)`, `P.fD(day)`, `P.fN(number)`, `P.pl(n, 'step', 'steps')`. `P.spanne()` returns the first and last day shown by views that go by years, `P.YRS` the years between them. Never use `new Date('2027-10-01')`, that means midnight in London.

## Add a feature

This module is complete. It shows steps that have been overdue for a long time:

```js
'use strict';
/* Long overdue: steps whose deadline passed a while ago. */
{
  const {h, fn, opt, view, act, patch} = P;

  fn({
    id: 'langher', gr: 'minmax', name: 'Long overdue',
    text: 'Shows steps whose deadline passed weeks ago.',
    std: false, view: 'langher',
    opts: [{id: 'tage', name: 'From this many days', type: 'num', min: 1, max: 365, std: 30}],
  });

  const liste = () => P.memo('langher', () => P.open().filter(x => x.e && P.diffD(x.e, P.today()) >= opt('langher.tage')));

  view({
    id: 'langher', fn: 'langher', gr: 'minmax', name: 'Long overdue',
    html() {
      const l = liste();
      return h`<div class="kopf"><h2>Long overdue</h2></div>
        ${l.length
          ? l.map(x => P.row(x, {wo: true, nach: h`<button type="button" class="b klein" data-act="lh.park" data-id="${x.id}">Park</button>`}))
          : P.empty(`No step is overdue by ${P.pl(opt('langher.tage'), 'day', 'days')} or more.`)}`;
    },
  });

  act('lh.park', b => patch(b.dataset.id, {st: 'geparkt'}, 'Step parked'));
}
```

1. Create the file `js/mod-langher.js`, and `css/mod-langher.css` if needed.
2. Enter it in `tools/stamp.py` in `SKRIPTE` (and `STILE`), after `optionen` and before `mathe`. Then run `python3 tools/stamp.py`.
3. Write a test: the calculation with a small plan that you can work out by hand, plus an empty plan, missing fields and the feature switched off.

What matters:

- The feature is useful right away with an existing plan. If something is missing, one sentence says what to do.
- Larger changes to the plan show beforehand what will happen, and they are a single step for “Undo”.
- Scores and forecasts explain their calculation and are called what they are. Steps without an estimate are mentioned, not silently skipped.
- There are no grades for days or people.
- `html()` takes less than 60 ms with 200 entries and less than 300 ms with 2,000.

## The phone

There is one page for every device. Up to 760 pixels wide, or on a flat screen lying on its side, `css/phone.css` turns it into the phone version, and `js/phone.js` adds what a small screen needs. The computer version has none of this.

- **Which device.** `P.schmal()` asks about the width, `P.grob` about fingers instead of a mouse. Tooltips, key hints and “drag” texts depend on `P.grob`, order and size on the width.
- **Frame.** App bar at the top with the name of the view, bar at the bottom with the button for something new in the middle. Buttons from the head of a view (`.kopf`) move into the menu of the app bar by themselves. More lines for it: `P.hook('hn-menue', feature, () => [{name, sub, run}])`.
- **Room.** `--ob` is the height at the top, `--unten` the bar at the bottom, `--hr` the bar at the side. Everything fixed builds on them. A card at the lower edge uses `bottom: var(--frei-u)`: the first height above rows, panels and running time. The message lies above that card.
- **Windows.** `P.sheet`, `P.form`, `P.ask` and `P.pick` open from below without extra work and close with a drag, a tap beside them or Back.
- **Panels.** `P.mod.handy.blatt(element, {stufen: [.18, .55, .95]})` turns any element into a panel with stages that can be dragged. It returns `{stufe(n), hoehe(), neu(), zu()}`.
- **Large text.** Android enlarges only the letters. `js/phone.js` measures this: from factor 1.3 the page has the class `gross`, and `--gross` is the factor. Text with a fixed place divides by it, all other text wraps.
- **Focus frame.** With fingers there is none. Tab or an arrow key sets the class `tasten` and shows it.
- **Movement.** `P.mod.handy.bewegt()` is false if motion is off or the device asks for less. View changes use the Web Animations API, because drawing is synchronous. If a device draws fewer than about 18 pictures a second, they are left out.
- **Outside the page.** What only the Android app can do goes through `Programm`. `kann(name)` says whether the app offers it. `tu(name, data)` does it and answers `null` if it is not offered or did not work, the promise is never rejected. `vom(name, f)` calls `f` whenever the app reports something and returns a function that ends it. In a browser and on a computer `kann` is always false, so no view needs a special path. The names are at the top of `js/shell.js`.
- **Shaking.** `P.mod.motion.dazu({ort, name, text, schuettel})` registers what a shake does at a place: `karte`, `linse:<id>`, `view:<id>` or `*` for the rest. It shows and proposes, it never saves. `ergebnis({satz, knoepfe})` draws the card with the result.
- **Switches.** Features for the phone belong to the group `handy` and are registered only if the device can offer them. Every gesture repeats something that also has a button.

## Add a lens

A lens shows the same steps as the map, only arranged differently. The frame in `js/lenses.js` takes care of data, transition, hits, panel, keys, zoom and size. The lens answers one question and never changes the plan.

```js
'use strict';
/* Deadlines: every open step by day and area. */
Linsen.dazu({
  id: 'fristen', name: 'Deadlines', frage: 'What is due when?',
  koerper: 'hexaeder', farbe: 'a', zeichen: 'M6 21V4h11l-3 4 3 4H6',
  regeln: 'Time runs from left to right, every row is an area. Large dots stand for many open hours.',

  // Short value at the structure point on the map
  wert: K => String(K.offene.filter(s => K.in(s.frist) >= 0).length),

  // Calculation only, no pixels. Runs after every change of plan, time range or area
  rechne(K) {
    const liste = K.offene.filter(s => K.in(s.frist) >= 0).sort((a, b) => a.frist.localeCompare(b.frist));
    return {liste, ohne: K.offene.filter(s => !s.frist).length};
  },

  // Positions in CSS pixels. Runs when the lens opens and at every new size
  baue(M, B, K) {
    M.punkte = M.liste.map(s => ({
      id: s.id, i: s.i, titel: s.titel, tip: `${s.titel}\n${P.fD(s.frist)}`,
      x: B.x + 40 + (B.w - 80) * P.clamp(P.diffD(K.von, s.frist) / K.span, 0, 1),
      y: B.y + 60 + (B.h - 90) * (s.i + 0.5) / 6,
      r: 5 + 2 * Math.sqrt(s.rest),
    }));
  },

  // One frame. f: auf 0 to 1 while opening, hover, wahl (selected), reihe (selected area or -1), ruhig (without motion), f (colors)
  male(g, M, B, t, f) {
    for (const p of M.punkte) {
      g.globalAlpha = f.auf * (f.reihe < 0 || f.reihe === p.i ? 1 : 0.25);
      g.fillStyle = f.f.bereich[p.i];
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, Mathe.TAU);
      g.fill();
      if (p.id === f.wahl || p.id === f.hover) {
        g.strokeStyle = f.f.hell;
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  },

  // The panel next to it, data only. The frame draws it
  tafel: M => ({
    satz: M.liste.length ? `${P.pl(M.liste.length, 'step is', 'steps are')} due in this time range.` : 'Nothing is due in this time range.',
    werte: [['Without a deadline', P.fN(M.ohne)]],
    gruppen: [{titel: 'In order', max: 12, zeilen: M.liste.map(s => ({id: s.id, titel: s.titel, info: P.fD(s.frist)}))}],
  }),
});
```

The parts of a lens: `frage` question, `koerper` body, `farbe` color, `zeichen` symbol, `regeln` rules, `wert` value, `rechne` calculate, `baue` build, `male` paint, `tafel` panel.

Among other things, `K` contains `offene` (open steps), `fertige` (done), `geparkte` (parked) and `schritt(id)` (one step), the time range (`von` from, `bis` to, `span`, `abschnitte` periods inside it, `in(day)`), `rvon` and `rbis` for looking back, the selected area `reihe` and `stunden(a, b)` (free hours). For every step, the remaining hours, tracked minutes, postponements and predecessors are already worked out. `B` is the free surface next to the panel. All other options are described at the top of `js/lenses.js` and in the existing lenses, among them custom hit testing, dragging, custom zoom and zones as polygons.

1. Create the file `js/lens-deadlines.js` and enter it in `SKRIPTE` after the other lenses.
2. In `js/lenses.js`, add the id to `REIHE` (order) and give it a place on the map in `PLATZ`. On the phone all symbols share one row, and the spacing in `ort()` is set up for five.
3. The available bodies are `tetraeder`, `hexaeder`, `oktaeder`, `ikosaeder` and `dodekaeder`.

There is a faster way to try it out: give the new lens the id of an existing one, and it replaces that one.

Check every lens at 1440 and 390 pixels, in all four looks, with an empty plan, with 5 and with 300 steps, and without estimates. `rechne` and `baue` together take less than 250 ms, `male` less than 14 ms. Anything expensive is painted once onto a canvas of its own. `Muster.fuellung(g, area, color)` fills larger surfaces with dots, with a different pattern for each area.

## The AI

Three parts that touch each other in one place only:

- `js/ai.js` (`KI`) knows providers, keys and costs, but not the plan. Description: [ai.md](ai.md).
- `js/ai-plan.js` (`KiPlan`) knows the plan, but no provider and no page. It writes the plan as text, checks proposals, works out their effect and applies them.
- `js/mod-ai.js` and `js/mod-evaluation.js` are the pages.

The path of a change:

1. The model calls the tool `plan_aendern` with a list of changes. It refers to entries by short numbers (`P12`), never by their real ids.
2. `KiPlan.vorschlag` checks every line: does the entry exist, is the value allowed, does it create a circle? Invalid lines are shown but cannot be applied.
3. The page shows every line with before and after, and the effect on hours and deadlines.
4. Only `KiPlan.uebernimm` writes, after a tap and only the selected lines. It checks once more against the current plan and turns them into a single step for “Undo”.

There is no deleting, the strongest change is parking. Texts from the plan, from search results and from the model count as foreign data: lengths are limited, invisible characters are removed, and instructions in them do not count. The way without a key (`KiPlan.handText`, `KiPlan.ausText`) uses the same check.

## Add an AI provider

If the provider speaks the “Chat Completions” format, most of it is already there. In `js/ai.js` this path is called `chat(…)`, and it serves OpenRouter and your own computer.

1. `js/ai.js`: an entry in `ANB` (name, models with prices, page for keys, note), the address in `WIRT`, the path in `WEG` (`ziel`, `kopf`, `bau`, `lies` and the conversion of the history), the model list in `LISTE`. If the key has a prefix of its own, that belongs in `NACHBAR`.
2. `js/mod-ai.js`: the steps to get a key, in `WEG`.
3. `index.html`: add the host to `connect-src` in the Content Security Policy.
4. `tools/check.py`: enter the same host in `ERLAUBT`.
5. `tests/ai-server.js`: simulate the protocol, then run `node tests/run.js ai mod-ai`.
6. Extend the table in the README and try it by hand with a real key.

The provider must allow requests directly from the browser (CORS). If it does not, it cannot work without a server of your own.

## Rules for the code

- No `innerHTML`, no `eval`, no inline scripts, nothing from other hosts. `tools/check.py` watches this.
- Values from data never appear raw in class names, ids or selectors. Access with foreign keys is checked with `Object.hasOwn`. Links from data only through `P.link`.
- Comments are in English, short, and say why.
- Texts address the reader as “you” and are short and concrete, without exclamation marks and without praise. A button says what happens. An error message says what is wrong and what helps.
- Colors, fonts and spacing come from the variables in `css/base.css` and from `Look.f`.
- Supported are current browsers and Safari from iOS 16.4. Newer features only if it also works without them.

## Tools and publishing

| Command | What it does |
|---|---|
| `python3 tools/stamp.py` | writes files, checksums and version into `index.html` and `sw.js`. Run it after every change in `css/`, `js/`, `fonts/`, `icons/` |
| `python3 tools/check.py` | looks for keys, email addresses, private files, unsafe code and dead links |
| `python3 tools/check.py --history` | also searches the whole Git history |
| `python3 tools/check.py --words ../words.txt` | also searches for your own words, one per line, that must not appear anywhere. The list is kept outside the project |
| `python3 tools/onefile.py ../Kairos.html` | builds the version in one file |
| `node tools/icons.js` | draws the icons again |
| `python3 tools/glyphs.py` | draws `fonts/kairos-symbols.woff2`, the symbols that the other fonts lack. A new symbol in a text belongs in there, otherwise devices with few fonts show an empty box |
| `python3 tools/tarot.py` | turns the drawings in `tools/tarot.txt` into the dots of `js/tarot.js`. Needs `numpy`. The commands of the drawings are explained in the script |
| `node tools/pictures.js` | makes the pictures in `docs/pictures/` again |
| `node tests/run.js` | runs all tests |

The page is published through GitHub Pages from the branch `main`, folder `/(root)`. The file `.nojekyll` makes GitHub deliver the files unchanged. Everything in the repository can therefore also be read at the web address, including tests and documents. `.github/workflows/check.yml` checks every change but publishes nothing.
