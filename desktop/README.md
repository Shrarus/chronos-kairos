# Kairos as a program for Windows and Linux

An [Electron](https://www.electronjs.org) window around the same page that also runs in the browser. The page exists only once in the project, in the folder above this one. The build puts `index.html`, `css/`, `js/`, `fonts/`, `icons/` and `manifest.webmanifest` into the package unchanged.

| File | Task |
|---|---|
| `main.js` | window, own scheme `app://kairos/`, permissions, save as, zoom, crashes |
| `preload.js` | the only thing the page sees of the program: `window.kairosProgramm` |
| `claude.js` | asks Claude Code on this computer, see [docs/ai.md](../docs/ai.md) |
| `../js/shell.js` | turns this into `Programm` and shows the section “Program” in Storage |
| `electron-builder.yml` | build plan of the packages |
| `windows/installer.nsh` | for this account only, question about the plan when uninstalling |
| `arch/PKGBUILD` | package for Arch and Garuda from the published version |
| `icons/` | icons, drawn by `tools/icons.js` |

The version number is only in `package.json`.

## Try it

You need Node 22 or later.

```sh
cd programm
npm ci
npm start
```

At the first start Electron downloads itself. Started like this, the program uses the folder `ChronOS Kairos Entwicklung` (development), so your real plan is not touched. F12 opens the developer tools, the finished package does not have them.

## Build packages

```sh
npm run windows    # Kairos-Setup-2.1.0.exe and Kairos-2.1.0-portable.exe
npm run linux      # kairos_2.1.0_amd64.deb, kairos-2.1.0-x86_64.pkg.tar.zst, Kairos-2.1.0-x86_64.AppImage
```

Everything ends up in `desktop/dist/`. Packing takes a few minutes.

- On Ubuntu, the package for Arch also needs `sudo apt install libarchive-tools zstd`. Without `zstd` an empty file is left behind.
- The packages for Windows are best built on Windows. On Linux it works with Wine (`wine64` and `wine32`). If Wine crashes right away, an environment without very long variables helps: `env -i HOME="$HOME" PATH="$PATH" npm run windows`.
- The packages are not signed. That is why Windows warns at the first start.

## Check

```sh
node desktop/tests/run.js       # both checks of the program one after the other, also with --program PATH
node desktop/tests/claude.js     # only the connection to Claude Code, with a stand-in
node desktop/tests/shell.js     # only the shell: starts the program and operates it
node desktop/tests/shell.js --program desktop/dist/win-unpacked/Kairos.exe
node tests/shell.js            # js/shell.js in the browser and with a simulated shell, see tests/README.md
```

`shell.js` needs nothing but Node. It works in an empty throwaway folder, lets no request reach the network and puts pictures into `desktop/dist/pictures/`, or elsewhere with `BILD=folder`. Before the first run without `--program`, `npx install-electron` in `desktop/` fetches the matching Electron. On Linux without a screen, put `xvfb-run -a` in front. The program does not start as root, and on Ubuntu 24.04 only the installed deb may sandbox its view, see below.

## What is fixed

- The storage belongs to the origin `app://kairos`. If the scheme or the name changes, the program no longer finds the existing plans.
- On Windows the plan is in `%APPDATA%\ChronOS Kairos`, on Linux in `~/.config/ChronOS Kairos`. If there is a folder `Kairos-Data` next to the portable version, it uses that one. An existing `Kairos-Daten` from an earlier version still works.
- The page always runs in the sandbox, without Node, and gets only three permissions: notifications, writing to the clipboard, keeping its storage. Other pages open in the computer’s browser.
- The program never downloads a new version on its own. It asks GitHub at most once a day for the number of the latest release, which can be switched off under “Storage”.
- Ubuntu 24.04 allows sandboxed views only for programs with an AppArmor profile. The deb brings one along. An AppImage cannot do that and only shows a notice there.

## New version

1. Raise the number in `package.json`, then run `npm install --package-lock-only`.
2. Keep `electron` and `electron-builder` up to date, always with an exact number. Electron provides security fixes only for its latest three major versions.
3. After publishing, adjust the number in `arch/PKGBUILD` and run `updpkgsums`.
