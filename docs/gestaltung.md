# Gestaltung

Ein Werkzeug für jeden Tag, das auf andere verschlüsselt wirkt und für den Menschen, dem der Plan gehört, genau zu lesen ist. Schwarzer Grund, Licht aus Punkten und feinen Linien, dichte Instrumente, ruhige Zahlen.

## Grundsätze

1. **Bedeutung zuerst.** Jede Lage, Höhe, Linie, Farbe und Bewegung steht für etwas im Plan und lässt sich in einem Satz erklären. Was nichts bedeutet, bleibt leise im Hintergrund.
2. **Die Arbeit beginnt im Instrument.** Keine Begrüßung vor der Karte, kein Erklärtext darüber. Erklärungen stehen hinter dem Fragezeichen und in den Bezeichnungen für Vorleseprogramme.
3. **Auf den ersten Blick eindrucksvoll, auf den zweiten genau.** Die Antwort ist in wenigen Sekunden zu finden, mit den echten Zahlen.
4. **Ehrlich.** Fehlende Schätzungen und kleine Zahlen werden genannt. Beispiele sind als Beispiel erkennbar. Der Plan wird beschrieben, nicht der Mensch bewertet.
5. **Ruhig.** Bewegung ist langsam und hat einen Zweck. Nichts blinkt dauernd. Ohne Bewegung ist das Bild vollständig.

## Drei Looks

| Look | Kennung | Charakter |
|---|---|---|
| Arkanregen | `arkan` | Vorgabe. Tiefes Schwarz, violettes und ultraviolettes Licht aus Punktmustern |
| Coderegen | `nacht` | Schwarz und Grün, fallende Zeichen, schmale kräftige Überschriften |
| Neonstadt | `stadt` | Nachtblau und Cyan, Stadt im Regen |

Entworfen wird zuerst für Arkanregen, danach in den beiden anderen geprüft. Farben stehen nie fest im Code. Stile benutzen die Variablen aus `css/basis.css`, Zeichenflächen die Palette `Look.f`.

| Variable | Rolle |
|---|---|
| `--ground`, `--bg`, `--soft`, `--soft2` | Gründe, von dunkel nach hell |
| `--ink`, `--mut` | Schrift, zurückgenommene Schrift |
| `--line`, `--line2` | Haarlinien, betonte Linien |
| `--act`, `--actink` | Leitfarbe für alles, was man bedienen kann, und die Schrift darauf |
| `--warn`, `--good` | Gefahr, im Lot |
| `--beruf` bis `--leben` | die sechs Bereiche in Schrift und Rahmen, mit `--m-` davor als Flächen in Diagrammen |
| `--fd`, `--ft`, `--fm` | Schrift für Überschriften, Text und Zahlen |

## Zeichen

- **Sechs Bereiche, sechs Punktmuster.** Waben, Fibonacci-Gitter, Wellenringe, Raster, Sierpiński-Dreieck, gestreute Punkte. Man erkennt einen Bereich auch ohne Farbe.
- **Fünf Linsen, fünf Körper.** Bruchzonen ist ein Tetraeder mit Strahlenzeichen, Ressourcen ein Ikosaeder mit Tropfen, Zielerfassung ein Oktaeder mit Gewehr, Gefüge ein Würfel mit Knoten, die Chronik ein Dodekaeder mit Spirale, fern am Horizont.
- **Das Auge** zeigt je Bereich die offenen Schritte und den Fortschritt.
- **Rot** heißt immer Handlungsbedarf: überfällig, überladen, immer wieder verschoben. Rot kommt nie allein, eine Form gehört dazu.

## Fläche und Schrift

- Linien und Tabellen vor Kästen. Ein Rahmen nur um etwas, das wirklich eine Einheit ist.
- Keine Farbverläufe als Schmuck, kein Leuchten in der Fläche, keine runden Karten in Reihe.
- Satzschreibung. Großbuchstaben nur in den Überschriften der Looks und in den kurzen Kennungen der Karte.
- Schrift auf Zeichenflächen mindestens 11 Pixel, am Handy 10. Wenige kräftige Beschriftungen statt vieler, keine überdeckt eine andere.
- Kontrast mindestens 4,5 zu 1, bei großer Schrift 3 zu 1, auch dort, wo der Regen durchscheint. `tests/look.js` misst das.

## Handy und Tastatur

- Alles funktioniert von 360 Pixeln an, ohne seitliches Rollen der Seite. Breite Tabellen rollen in sich.
- Ziele für den Finger sind mindestens 40 Pixel groß, Eingabefelder haben mindestens 16 Pixel Schrift.
- Was beim Zeigen mit der Maus erscheint, ist nie der einzige Ort für etwas Wichtiges.
- Jede Funktion ist mit der Tastatur erreichbar, der Fokus ist sichtbar. Zum Ziehen gibt es immer einen zweiten Weg.
- Die Einstellung „Bewegung reduzieren“ des Geräts gilt. Dazu gibt es einen eigenen Schalter.

## Sprache

Du, einfache Wörter, kurze Sätze, deutsche Anführungszeichen. Keine Ausrufezeichen, keine Emojis, kein Lob, kein Tadel. „Abschlüsse nach Frist“ statt „Versäumnisse“. Fachwörter werden in einem halben Satz erklärt. Knöpfe sagen, was geschieht, und die Meldung danach benutzt dieselben Wörter.
