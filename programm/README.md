# Kairos als Programm für Windows und Linux

Ein Fenster von [Electron](https://www.electronjs.org) um dieselbe Seite, die auch im Browser läuft. Die Seite liegt nur einmal im Projekt, im Ordner über diesem. Beim Bauen kommen `index.html`, `css/`, `js/`, `fonts/`, `icons/` und `manifest.webmanifest` unverändert ins Paket.

| Datei | Aufgabe |
|---|---|
| `main.js` | Fenster, eigenes Schema `app://kairos/`, Rechte, Speichern unter, Zoom, Abstürze |
| `preload.js` | das Einzige, was die Seite vom Programm sieht: `window.kairosProgramm` |
| `claude.js` | fragt Claude Code auf diesem Rechner, siehe `docs/ki.md` |
| `../js/programm.js` | macht daraus `Programm` und zeigt den Abschnitt „Programm“ im Speicher |
| `electron-builder.yml` | Bauplan der Pakete |
| `windows/installer.nsh` | nur für dieses Konto, Frage nach dem Plan beim Entfernen |
| `arch/PKGBUILD` | Paket für Arch und Garuda aus der veröffentlichten Fassung |
| `bild/` | Symbole, gezeichnet von `werkzeug/icons.js` |

Die Fassung steht nur in `package.json`.

## Ausprobieren

Du brauchst Node 22 oder neuer.

```sh
cd programm
npm ci
npm start
```

Beim ersten Start lädt Electron sich selbst. So gestartet benutzt das Programm den Ordner „ChronOS Kairos Entwicklung“, dein echter Plan bleibt unberührt. F12 öffnet die Entwicklerwerkzeuge, im fertigen Paket gibt es sie nicht.

## Pakete bauen

```sh
npm run windows    # Kairos-Setup-2.1.0.exe und Kairos-2.1.0-portable.exe
npm run linux      # kairos_2.1.0_amd64.deb, kairos-2.1.0-x86_64.pkg.tar.zst, Kairos-2.1.0-x86_64.AppImage
```

Alles landet in `programm/aus/`. Das Packen dauert einige Minuten.

- Unter Ubuntu brauchst du für das Paket für Arch zusätzlich `sudo apt install libarchive-tools zstd`. Ohne `zstd` bleibt eine leere Datei liegen.
- Die Pakete für Windows entstehen am besten unter Windows. Unter Linux geht es mit Wine (`wine64` und `wine32`). Stürzt Wine sofort ab, hilft eine Umgebung ohne sehr lange Variablen: `env -i HOME="$HOME" PATH="$PATH" npm run windows`.
- Die Pakete sind nicht signiert. Windows warnt deshalb beim ersten Start.

## Prüfen

```sh
node programm/tests/lauf.js       # beide Prüfungen des Programms nacheinander, auch mit --programm PFAD
node programm/tests/claude.js     # nur die Verbindung zu Claude Code, mit einer Attrappe
node programm/tests/huelle.js     # nur die Hülle: startet das Programm und bedient es
node programm/tests/huelle.js --programm programm/aus/win-unpacked/Kairos.exe
node tests/programm.js            # js/programm.js im Browser und mit nachgespielter Hülle, siehe tests/README.md
```

`huelle.js` braucht außer Node nichts. Es arbeitet in einem leeren Wegwerfordner, lässt keine Anfrage ins Netz und legt Bilder in `programm/aus/bild/` ab, mit `BILD=ordner` woanders. Vor dem ersten Lauf ohne `--programm` holt `npx install-electron` in `programm/` das passende Electron. Unter Linux ohne Bildschirm hilft `xvfb-run -a` davor. Als root startet das Programm nicht, und unter Ubuntu 24.04 darf erst das installierte deb seine Ansicht abschotten, siehe unten.

## Was feststeht

- Der Speicher gehört zur Herkunft `app://kairos`. Ändert sich Schema oder Name, findet das Programm die vorhandenen Pläne nicht mehr.
- Der Plan liegt unter Windows in `%APPDATA%\ChronOS Kairos`, unter Linux in `~/.config/ChronOS Kairos`. Liegt neben der tragbaren Fassung ein Ordner `Kairos-Daten`, nimmt sie den.
- Die Seite läuft immer abgeschottet, ohne Node, und bekommt nur drei Rechte: Mitteilungen, in die Zwischenablage schreiben, Speicher behalten. Fremde Seiten öffnet der Browser des Rechners.
- Das Programm lädt keine neue Fassung von selbst. Es fragt höchstens einmal am Tag bei GitHub nach der Nummer der letzten Veröffentlichung, abschaltbar unter „Speicher“.
- Ubuntu 24.04 erlaubt abgeschottete Ansichten nur Programmen mit einem AppArmor-Profil. Das deb bringt eines mit. Ein AppImage kann das nicht und zeigt dort nur einen Hinweis.

## Neue Fassung

1. Nummer in `package.json` erhöhen, dann `npm install --package-lock-only`.
2. `electron` und `electron-builder` aktuell halten, immer mit genauer Nummer. Electron bekommt nur für die letzten drei Hauptfassungen Sicherheitskorrekturen.
3. Nach der Veröffentlichung in `arch/PKGBUILD` die Nummer anpassen und `updpkgsums` laufen lassen.
