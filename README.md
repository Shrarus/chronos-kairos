# ChronOS Kairos

A planner for goals that take years. Goals, stages and steps with hours, dates and dependencies become a map: time runs from left to right, each area of life is a ridge, and a mountain is as high as the work that lies there. You see where work piles up, where hours run out and what has to be done first, and you open the step behind it with one tap. It is a web page without a server of its own. It runs on phone and laptop, works offline, and keeps the plan on your devices and, if you want, in your own private GitHub repository.

![The map: six rows of glowing mountains over one year under falling green characters, with an eye above them that shows open steps per area, and five signs that open the lenses](docs/pictures/map.webp)

All pictures show an invented plan. The answer of the AI in the picture below was written for it as an example.

## What is special

**The map.** Nothing on it is decoration that pretends to be data. Height is open work, position is area and date, red marks are overdue steps, steps that were postponed again and again, or steps that took far longer than estimated. The scale goes from seven days to five years.

**Five lenses.** They show the same steps, arranged by a different question:

| Lens | Question | How it works |
|---|---|---|
| Fault zones | Where will the plan break? | adds up named reasons for tension per step and finds the clusters |
| Resources | Do hours and money last? | lets free hours flow to the goals, earliest deadline first |
| Targeting | What should I work on now? | puts you in the center, the more important a step, the closer it is |
| Lattice | What depends on what? | draws goals as worlds and shows the longest chain |
| Chronicle | What worked, what did not? | winds the past into a spiral and tests whether clusters are more than chance |

Every lens says in one sentence what it found and explains its calculation.

Targeting also works on the map itself. Point at it, and an astrolabe aims at the step that comes first, with a ring for every day that is left, a seal of the next four weeks and a course through the steps after it.

![The large map with the pointer on Targeting: an astrolabe with a magic square throws a beam on the first step, from there curves lead through the seven steps after it, and the eye watches from above](docs/pictures/targeting.webp)

![The lens Targeting: a sight with you in the center, the steps around it by importance, and beside it the list of what is due first](docs/pictures/lens.webp)

The other four, top left to bottom right: Fault zones, Lattice, Resources, Chronicle.

![Fault zones: a plate with glowing cracks along the most tense zones. Lattice: goals as small solar systems with the longest chain highlighted. Resources: a river of free hours that feeds the goals and runs dry in October. Chronicle: a spiral of the past months](docs/pictures/lenses.webp)

**An AI that proposes, and a person who decides.** You can ask it to optimize your goals, find the best next step, plan the week, split a step or build a new goal. It answers with a proposal that shows every change before and after. You select what you want. One tap applies it, one tap undoes it. It cannot delete anything.

![A proposal of the AI with single changes, each with the old and the new value, and the effect on the hours per week](docs/pictures/ai.webp)

**Enemies and forecast.** Every kept or missed deadline teaches the app how likely the next one is to hold. Peaks that will probably be missed are surrounded by enemies built after chess pieces. The strongest one is the threat level, from pawn to king. Tap a peak to see the attack, the defense and the reasons.

**Mission Board.** All goals as a hologram. From the front it is a structured board, turned a little it opens into the depth of time with every sub-goal behind it. Drag a mission closer to the middle, and its priority changes in the whole app. Drop one on another, and they are linked. Alchemical signs show what goes wrong: too few hours, collisions, a date that will not hold. A button changes how all of it is drawn: as moving trees of descent, as the plan of a cathedral, or as the lines of a microchip. In a trial you try everything out first and see the consequences, calculated in the app without an AI: [how it works](docs/mission-board.md).

![The Mission Board four times: drawn as trees from the front, with glowing seals around a core, and turned, with stages, steps and months in the depth, below that as the plan of a cathedral and as the lines of a microchip](docs/pictures/board.webp)

**Your own areas.** The plan starts with six areas of life. Rename them, reorder them, add your own, up to twelve, and choose their symbols from 50 sets, from the seals of the planets to runes, Vodou vèvè and star maps of China: [all sets and their sources](docs/symbols.md). Own areas get a color, a dot pattern, a ridge on the map and a field beside the eye like the others.

**Four looks.** The app starts with Code rain: green characters fall behind the map, the Mission Board and the pages. One tap at the lower left (on the phone under “More”) changes to Ultra arcane rain, Arcane rain or Neon city.

**Ultra arcane rain.** Behind every view stands a building of black slabs, from a gate with a city whose quarters grow with the open hours of each area to a hypercube behind the Mission Board and a sundial that shows the time. It turns when you turn the map or the board, answers with a wave to what you save, and carries as much light as you have finished: [what stands where](docs/design.md#ultra-arcane-rain).

![Ultra arcane rain four times: the gate and the city behind the map, the hypercube behind the Mission Board, the sundial behind Today, the hourglass behind Min-Max](docs/pictures/ultra.webp)

**Arcane rain.** In both arcane looks old signs of alchemy fall behind the page, one by one, and break where they hit something. Over what you highlight, something else can form out of the pieces. The app does not say what it means. Whoever uses it for a while will find out.

Behind the map are ordinary views for day, week, plan, forecast, metrics and review. They contain more than 130 features, each of which can be switched off.

**The phone as an instrument.** Shake it, and the ground under the plan trembles: what would not hold gives way, with the reason. Each lens and each chart reacts in its own way, from the possible future to the even spread of hours. A shake only shows and proposes, it never changes the plan. The Android app adds widgets, reminders while it is closed, the running timer in the notifications, adding from other apps, voice entry and an app lock: [on the phone](docs/phone.md).

![On the phone: the map, the map after a shake, the day and a lens](docs/pictures/phone.webp)

## Try it

https://shrarus.github.io/chronos-kairos/

Choose “View the example” to look around in an invented plan. Nothing is saved. “Start empty” starts your own plan, which stays in this browser until you connect something.

## Install

| Device | File from the [latest version](https://github.com/Shrarus/chronos-kairos/releases/latest) | How |
|---|---|---|
| Windows 10 and 11 | `Kairos-Setup-….exe`, or `Kairos-…-portable.exe` without installing | [guide](docs/install.md#windows-10-and-11) |
| Ubuntu 24.04 | `kairos_…_amd64.deb` | [guide](docs/install.md#ubuntu-2404) |
| Arch and Garuda | `kairos-…-x86_64.pkg.tar.zst` | [guide](docs/install.md#arch-and-garuda) |
| Android 8 or later | `Kairos-….apk` | [guide](docs/install.md#android) |
| iPhone and everything else | none, install the web page from the browser | [guide](docs/setup.md) |

The programs for Windows and Linux can also use your Claude subscription, without a key: [how it works](docs/install.md#use-your-claude-subscription-in-the-program).

## Use it on phone and laptop

For your own plan, make your own copy of this project. It takes a free GitHub account and no knowledge of programming: [setup, step by step](docs/setup.md).

- **Sync.** The plan is one file, `plan.json`, in a second repository that is private and belongs to you. The app merges changes field by field, so two devices can work at the same time. Without a connection it saves on the device and syncs later. The history on GitHub keeps earlier versions.
- **Second device.** Scan a QR code, type a ten-character code, done.
- **As an app.** Browsers can install the page. It then starts without a connection too.

## Connect an AI

| Provider | Key | Web search |
|---|---|---|
| Claude (Anthropic) | yes, prepaid credit | yes |
| ChatGPT models (OpenAI) | yes, prepaid credit | yes |
| Gemini (Google) | yes, some models free within limits | no |
| OpenRouter (models of many companies) | yes, prepaid credit | yes |
| Own computer (Ollama, LM Studio) | none | no |

- **Cost.** You pay the provider directly, by use. A subscription to the Claude or ChatGPT app does not include this. Exception: the program for Windows and Linux can use your [Claude subscription through Claude Code](docs/install.md#use-your-claude-subscription-in-the-program). The app shows an estimate per question, counts what was used on this device and stops at a monthly limit you set.
- **What is sent.** Your question and the plan, or the part of it you choose, go to the provider you picked, only when you send something. With the free use of Gemini, Google may use inputs to improve its products. Web searches are separate and contain only neutral questions without your plan.
- **Without a key.** The app prepares a text that you paste into any AI chat. You paste the answer back and check the same kind of proposal.

The connection to the providers follows their documentation and is tested against a simulation. If a provider changes something, this may break until it is adjusted. Details: [docs/ai.md](docs/ai.md).

## Privacy and security

- There is no server of this project, no account, no tracking. The page contains no scripts, fonts or images from elsewhere.
- The plan is in the browser on your device and, if connected, in your private repository. GitHub can technically read it there.
- The GitHub token and AI keys stay on the device, never in the plan or a backup. They are not encrypted there: whoever uses your unlocked device can use them.
- The token can write to one repository only and expires after a year at the latest.
- This public repository contains only the program. Never commit a plan or a key to it.

The full model, including what it does not protect against: [SECURITY.md](SECURITY.md).

## Run it locally

```sh
python3 -m http.server
```

Then open `http://localhost:8000`. There is nothing to install and nothing to build.

**As one file.** `tools/onefile.py` packs everything into a single HTML file that opens with a double click and works without a network:

```sh
python3 tools/onefile.py ../Kairos.html
```

It has its own storage and cannot be installed as an app. In some browsers that storage belongs to the place of the file, so download a backup before you move or rename it. With `--plan backup.json` it contains a plan from the start. Such a file is private, so the script insists on `PRIVATE` in its name and a place outside this folder.

## Change the code

Plain JavaScript and CSS, no framework, no dependencies. After every change in `css/`, `js/`, `fonts/` or `icons/`:

```sh
python3 tools/stamp.py    # writes file lists, checksums and version
python3 tools/check.py    # looks for keys, addresses and private files
node tests/run.js         # all tests, needs Playwright
```

- [docs/architecture.md](docs/architecture.md): architecture, storage format, how to add a feature, a lens or an AI provider
- [docs/mission-board.md](docs/mission-board.md): the Mission Board, its signs and its maths
- [docs/design.md](docs/design.md): the design language
- [docs/symbols.md](docs/symbols.md) and [docs/signs.md](docs/signs.md): where the symbols of the areas, the falling signs and the cards come from
- [tests/README.md](tests/README.md): how to install and run the tests

Before the first publication, run `python3 tools/check.py --history`. It also searches the Git history, which becomes public as well.

## Browsers

Current Chrome, Edge, Firefox and Safari, on phones Safari from iOS 16.4 and Chrome on Android. The automatic tests run in Chromium only.

## Known limits

- A plan has at most twelve areas of life.
- The choice of years follows the plan: from the first date to at least four years from today. Dates more than ten years back or fifteen ahead stay in the plan but do not stretch any view.
- One plan per browser. There are no shared plans for several people.
- Reminders come only while the app is open. For reliable ones, export the calendar file.
- There is no live connection to a calendar, only a link per step and a file for everything.
- Installed on an iPhone, the app has its own storage, separate from Safari.

## Planned

- **Files at goals and steps.** Photos, PDFs and other files, kept where you want them: only on your device, or in a cloud of your choice. The order is fixed: an [Obsidian](https://obsidian.md) vault first, then Google Drive, then OneDrive. Not started yet.

## License

All rights reserved, see [LICENSE](LICENSE). You may read the code, fork it on GitHub, use the app and keep your own copy for your own plan as the [setup](docs/setup.md) describes. Any other use needs permission. The fonts in `fonts/`, apart from the drawn symbols in `kairos-symbols.woff2`, are under the SIL Open Font License, see [fonts/OFL.txt](fonts/OFL.txt).
