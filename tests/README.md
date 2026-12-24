# Tests

Alle Tests laufen in Chromium gegen die echte Seite, mit einem erfundenen Plan. Keiner spricht mit GitHub oder einem KI-Anbieter, beide werden nachgespielt.

## Einrichten

Du brauchst Node 22 oder neuer und Python 3.10 oder neuer. Im Ordner des Projekts:

```sh
npm install --no-save playwright@1.63.0
npx playwright install chromium
```

## Ausführen

```sh
node tests/lauf.js                    # alles, höchstens zwei Browser zugleich
node tests/lauf.js --ohne-tempo       # ohne Zeitmessungen, für langsame Rechner
node tests/lauf.js bruch ki           # nur diese Dateien
node tests/lauf.js bruch:zonen,netz   # nur diese Teile einer Datei
node tests/bruch.js zonen             # ein Teil direkt, mit allen Meldungen
```

Gezeigt werden nur Fehler und eine Zusammenfassung. Der Rückgabewert ist 1, sobald etwas fehlschlägt.

## Was wo geprüft wird

| Datei | Inhalt |
|---|---|
| `alle.js`, `klick.js` | jede Ansicht ohne Meldung und ohne seitlichen Überlauf, echte Klicks und Tipps |
| `karte.js`, `rahmen.js` | Schlachtfeld und der gemeinsame Rahmen der Linsen |
| `bruch.js`, `wasser.js`, `visier.js`, `gefuege.js`, `chronik.js` | die fünf Linsen, mit kleinen Plänen, deren Ergebnis von Hand feststeht |
| `mathe.js`, `wasser-rechnung.js` | Rechenwerk ohne Browser |
| `look.js` | drei Looks: Breite, Kontrast, Bewegung |
| `ki.js`, `ki-plan.js`, `mod-ki.js`, `auswertung.js` | Anbieter, Prüfung der Vorschläge, Gespräch, Auswertung |
| `abo.js` | Claude-Abo über Claude Code: Seite „Verbindung“ in allen Zuständen, Gespräch, Fehler. Die Verbindung selbst prüft `programm/tests/claude.js` |
| `abgleich.js`, `geraete.js`, `offline.js` | GitHub, weiteres Gerät, Installation, neue Fassungen |
| `notfall.js` | Funkloch beim Speichern, offene Fenster, alte Sicherungen, volle Speicher, kaputte `plan.json` |
| `programm.js` | `js/programm.js`: im Browser ändert sich nichts, mit nachgespieltem Programm fehlt, was nur im Browser Sinn ergibt |
| `start.js`, `handy.js` | erster Start, Bedienung am Handy |
| `android.js` | die Brücke zwischen Seite und Android-App, mit einer nachgespielten App. Die App selbst prüft `android/pruefung/` im Emulator |
| `jahre.js` | Jahre folgen dem Plan, auch 2031, mit altem Plan und nach einem Tippfehler |
| `einzeldatei.js`, `pruefen.js` | die Werkzeuge `einzeldatei.py` und `pruefen.py` |
| `doku.js` | die Beispiele aus `docs/aufbau.md` laufen wirklich |

Hilfen: `lib.js` (Server, Browser, `ok`), `daten.js` und `daten-reich.js` (erfundene Pläne), `ki-server.js` (nachgespielte KI-Anbieter), `github.js` (nachgespieltes GitHub).

## Einen Test schreiben

```js
const T = require('./lib'), {ok, D} = T;
T.teile({
  zahl: async () => {
    const t = await T.auf({w: 390, h: 844, touch: true, plan: D.plan({n: 60}), jetzt: D.HEUTE + 'T10:00:00', ansicht: 'heute'});
    ok('zeigt den ersten Schritt', await t.p.evaluate(() => P.open().length > 0));
    ok('kein Überlauf', await t.ueber() <= 0);
  },
});
```

- Jede Warnung in der Konsole und jede Anfrage an einen fremden Rechner lässt den Test scheitern. Anfragen beantwortet die Angabe `netz`.
- `jetzt` hält die Uhr an. Weiter geht sie mit `t.p.clock.runFor(ms)`.
- Mit leerem Plan zeigt die Karte zuerst die Auswahl für den Start. `ui: {start: {weg: 1}}` lässt sie weg.
- Bilder landen in `.bild/`, das nicht ins Repository kommt: `await t.bild('name')`.
- Prüfe Verhalten und Zahlen, nicht das Aussehen eines Bildes. Rechne kleine Pläne von Hand nach.
- Nur erfundene Daten. Was wie ein Schlüssel aussieht, setzt der Test erst im Speicher zusammen, sonst meldet es `werkzeug/pruefen.py`.
