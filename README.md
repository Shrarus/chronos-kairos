# ChronOS Kairos

Deutsch: [README.de.md](README.de.md)

A planner for goals that take years. Goals, stages and steps with hours, dates and dependencies become a map: time runs from left to right, each of the six areas of life is a ridge, and a mountain is as high as the work that lies there. You see where work piles up, where hours run out and what has to be done first, and you open the step behind it with one tap. It is a web page without a server of its own. It runs on phone and laptop, works offline, and keeps the plan on your devices and, if you want, in your own private GitHub repository.

**The app's interface is in German only.** The code comments are German too.

![The map: six rows of dotted mountains over one year, with an eye above them that shows open steps per area, and five signs that open the lenses](docs/bilder/karte.webp)

All pictures show an invented plan. The answer of the AI in the picture below was written for it as an example.

## What is special

**The map.** Nothing on it is decoration that pretends to be data. Height is open work, position is area and date, red marks are overdue steps, steps that were postponed again and again, or steps that took far longer than estimated. The scale goes from seven days to five years.

**Five lenses.** They show the same steps, arranged by a different question:

| Lens | Question | How it works |
|---|---|---|
| Bruchzonen | Where will the plan break? | adds up named reasons for tension per step and finds the clusters |
| Ressourcen | Do hours and money last? | lets free hours flow to the goals, earliest deadline first |
| Zielerfassung | What should I work on now? | puts you in the centre, the more important a step, the closer it is |
| Gefüge | What depends on what? | draws goals as worlds and shows the longest chain |
| Chronik | What worked, what did not? | winds the past into a spiral and tests whether clusters are more than chance |

Every lens says in one sentence what it found and explains its calculation.

![The lens Zielerfassung: a sight with you in the centre, the steps around it by importance, and beside it the list of what is due first](docs/bilder/linse.webp)

The other four, top left to bottom right: Bruchzonen, Gefüge, Ressourcen, Chronik.

![Bruchzonen: a plate with glowing cracks along the most tense zones. Gefüge: goals as small solar systems with the longest chain highlighted. Ressourcen: a river of free hours that feeds the goals and runs dry in October. Chronik: a spiral of the past months](docs/bilder/linsen.webp)

**An AI that proposes, and a person who decides.** You can ask it to optimise your goals, find the best next step, plan the week, split a step or build a new goal. It answers with a proposal that shows every change before and after. You tick what you want. One tap applies it, one tap undoes it. It cannot delete anything.

![A proposal of the AI with single changes, each with the old and the new value, and the effect on the hours per week](docs/bilder/ki.webp)

Behind the map are ordinary views for day, week, plan, forecast, measured goals and review. They contain more than 120 functions, each of which can be switched off.

![On the phone: the map, the day and a lens](docs/bilder/handy.webp)

## Try it

https://shrarus.github.io/chronos-kairos/

Choose "Beispiel ansehen" to look around in an invented plan. Nothing is saved. "Leer beginnen" starts your own plan, which stays in this browser until you connect something.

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

The connection to the providers follows their documentation and is tested against a simulation. If a provider changes something, this may break until it is adjusted. Details: [docs/ki.md](docs/ki.md).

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

**As one file.** `werkzeug/einzeldatei.py` packs everything into a single HTML file that opens with a double click and works without a network:

```sh
python3 werkzeug/einzeldatei.py ../Kairos.html
```

It has its own storage and cannot be installed as an app. In some browsers that storage belongs to the place of the file, so download a backup before you move or rename it. With `--plan backup.json` it contains a plan from the start. Such a file is private, so the script insists on `PRIVAT` in its name and a place outside this folder.

## Change the code

Plain JavaScript and CSS, no framework, no dependencies. After every change in `css/`, `js/`, `fonts/` or `icons/`:

```sh
python3 werkzeug/richten.py    # writes file lists, checksums and version
python3 werkzeug/pruefen.py    # looks for keys, addresses and private files
node tests/lauf.js             # all tests, needs Playwright
```

- [docs/aufbau.md](docs/aufbau.md) (German): architecture, storage format, how to add a function, a lens or an AI provider
- [docs/gestaltung.md](docs/gestaltung.md) (German): the design language
- [tests/README.md](tests/README.md) (German): how to install and run the tests

Before the first publication, run `python3 werkzeug/pruefen.py --verlauf`. It also searches the Git history, which becomes public as well.

## Browsers

Current Chrome, Edge, Firefox and Safari, on phones Safari from iOS 16.4 and Chrome on Android. The automatic tests run in Chromium only.

## Known limits

- The interface is German only, and the six areas of life are fixed.
- The choice of years follows the plan: from the first date to at least four years from today. Dates more than ten years back or fifteen ahead stay in the plan but do not stretch any view.
- One plan per browser. There are no shared plans for several people.
- Reminders come only while the app is open. For reliable ones, export the calendar file.
- There is no live connection to a calendar, only a link per step and a file for everything.
- Installed on an iPhone, the app has its own storage, separate from Safari.

## Licence

Licence: not chosen yet. Until then the usual copyright applies: you may look at the code and fork it on GitHub, other use needs permission. The fonts in `fonts/`, apart from the drawn symbols in `kairos-zeichen.woff2`, are under the SIL Open Font License, see [fonts/OFL.txt](fonts/OFL.txt).
