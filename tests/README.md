# Tests

All tests run in Chromium against the real page, with an invented plan. None of them talks to GitHub or to an AI provider, both are simulated.

## Set up

You need Node 22 or later and Python 3.10 or later. In the folder of the project:

```sh
npm install --no-save playwright@1.63.0
npx playwright install chromium
```

## Run

```sh
node tests/run.js                    # everything, at most two browsers at a time
node tests/run.js --no-timing       # without time measurements, for slow computers
node tests/run.js bruch ki           # only these files
node tests/run.js bruch:zonen,netz   # only these parts of one file
node tests/faults.js zonen             # one part directly, with all messages
```

Only errors and a summary are shown. The exit code is 1 as soon as something fails.

## What is checked where

| File | Content |
|---|---|
| `views.js`, `clicks.js` | every view without a message and without sideways overflow, real clicks and taps |
| `input.js` | quick entry and search in English and German: every line of a group must mean the same |
| `areas.js` | own areas: adding, names, colors, order, moving goals, undo, symbols, two devices, untrusted records, and one to twelve areas in every view, on the battlefield and in the lenses |
| `map.js`, `frame.js` | battlefield and the shared frame of the lenses |
| `faults.js`, `resources.js`, `targeting.js`, `lattice.js`, `chronicle.js` | the five lenses, with small plans whose result was worked out by hand |
| `motion.js` | shaking, tilting, vibration: the detector with invented sensor values (walking, stairs, driving, putting down must not trigger), places, hint, result card, the numbers behind the shakes worked out by hand, every view with a rich, a tiny and an empty plan, face down |
| `lens-motion.js` | the lenses in the hand: what a shake calculates, worked out by hand, that it never changes the plan, sheet, tilt, the version without motion, labels, frame time |
| `forecast.js` | forecast that learns and enemies on the battlefield: hand-made plans with a known result |
| `board.js` | Mission Board: hologram, dragging, priorities in the whole app, trial and its numbers, omens, Logos, keyboard, phone |
| `signs.js` | the falling signs: drawings, names, the counts in `docs/signs.md`, the key |
| `rain.js` | the arcane rain: single signs, breaking at edges, pixels over what is highlighted, the transport to the points of a card, the same state gives the same card, frame time |
| `tarot.js` | the 22 cards as dots: names, spacing, what the first 700 dots show, size and speed, the origin in `docs/signs.md` |
| `maths.js`, `resources-maths.js` | calculations without a browser |
| `look.js` | four looks: width, contrast, motion, the look the app starts with |
| `ultra.js` | the buildings of Ultra arcane rain: one per view and lens, turning with the map and the board, waves, still without motion, phone, frame time |
| `ai.js`, `ai-plan.js`, `mod-ai.js`, `evaluation.js` | providers, checking of proposals, chat, evaluation |
| `subscription.js` | Claude subscription through Claude Code: the page “Connection” in all states, chat, errors. The connection itself is checked by `desktop/tests/claude.js` |
| `sync.js`, `devices.js`, `offline.js` | GitHub, second device, installation, new versions |
| `recovery.js` | no signal while saving, open windows, old backups, full storage, a broken `plan.json`, files from somebody else |
| `shell.js` | `js/shell.js`: nothing changes in the browser, and with a simulated program everything is missing that makes sense only in a browser |
| `start.js`, `phone.js` | first start, use on the phone |
| `polish.js` | the phone version: app bar and bar below, filter, sheets, gestures, quick entry, table, board, form, then every view at 360 and 412 px, with an empty plan, with letters twice as large and sideways |
| `android.js` | the bridge between the page and the Android app, with a simulated app. The app itself is checked by `android/check/` in the emulator |
| `phone-system.js` | what goes to widgets, reminders and the running timer of the Android app, and what comes back from there |
| `years.js` | years follow the plan, also in 2031, with an old plan and after a typo |
| `onefile.js`, `check.js` | the tools `onefile.py` and `check.py` |
| `docs.js` | the examples from `docs/architecture.md` really run |

Helpers: `lib.js` (server, browser, `ok`), `data.js` and `data-rich.js` (invented plans), `ai-server.js` (simulated AI providers), `github.js` (simulated GitHub).

## Write a test

```js
const T = require('./lib'), {ok, D} = T;
T.teile({
  zahl: async () => {
    const t = await T.auf({w: 390, h: 844, touch: true, plan: D.plan({n: 60}), jetzt: D.HEUTE + 'T10:00:00', ansicht: 'heute'});
    ok('shows the first step', await t.p.evaluate(() => P.open().length > 0));
    ok('no overflow', await t.ueber() <= 0);
  },
});
```

- Every warning in the console and every request to another host makes the test fail. The option `netz` answers requests.
- `jetzt` stops the clock. `t.p.clock.runFor(ms)` moves it on.
- With an empty plan the map first shows the choice for the start. `ui: {start: {weg: 1}}` leaves it out.
- Pictures go to `.bild/`, which is not committed: `await t.bild('name')`.
- Check behavior and numbers, not the look of a picture. Work out small plans by hand.
- Invented data only. Anything that looks like a key is put together by the test in memory, otherwise `tools/check.py` reports it.
