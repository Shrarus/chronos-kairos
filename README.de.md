# ChronOS Kairos

English: [README.md](README.md)

Ein Planer für Ziele, die Jahre brauchen. Aus Zielen, Etappen und Schritten mit Stunden, Fristen und Abhängigkeiten wird eine Karte: Die Zeit läuft von links nach rechts, jeder der sechs Lebensbereiche ist ein Höhenzug, und ein Berg ist so hoch wie die Arbeit, die dort liegt. Du siehst, wo sich Arbeit ballt, wo die Stunden nicht reichen und was zuerst dran ist, und öffnest den Schritt dahinter mit einem Tipp. Das Ganze ist eine Webseite ohne eigenen Server. Sie läuft auf Handy und Rechner, geht auch ohne Netz und bewahrt den Plan auf deinen Geräten auf und, wenn du willst, in deinem eigenen privaten Repository bei GitHub.

Die Oberfläche gibt es nur auf Deutsch.

![Die Karte: sechs Reihen gepunkteter Berge über ein Jahr, darüber ein Auge mit den offenen Schritten je Bereich und fünf Zeichen, die die Linsen öffnen](docs/bilder/karte.webp)

Alle Bilder zeigen einen erfundenen Plan. Auch die Antwort der KI auf dem Bild weiter unten ist ein dafür geschriebenes Beispiel.

## Was besonders ist

**Die Karte.** Nichts darauf ist Schmuck, der wie Daten aussieht. Die Höhe steht für offene Arbeit, die Lage für Bereich und Datum. Rot markiert sind überfällige Schritte, solche, die immer wieder verschoben wurden, und solche, die viel länger dauern als geschätzt. Der Maßstab reicht von sieben Tagen bis fünf Jahre.

**Fünf Linsen.** Sie zeigen dieselben Schritte, geordnet nach einer anderen Frage:

| Linse | Frage | Weg |
|---|---|---|
| Bruchzonen | Wo bricht der Plan? | zählt je Schritt benannte Gründe für Spannung zusammen und sucht Häufungen |
| Ressourcen | Reichen Stunden und Geld? | lässt freie Stunden zu den Zielen fließen, die früheste Frist zuerst |
| Zielerfassung | Woran arbeite ich jetzt? | stellt dich in die Mitte, je wichtiger ein Schritt, desto näher liegt er |
| Gefüge | Was hängt woran? | zeichnet Ziele als Welten und zeigt die längste Kette |
| Chronik | Was gelang, was nicht? | legt die Vergangenheit in eine Spirale und prüft, ob Häufungen mehr sind als Zufall |

Jede Linse sagt in einem Satz, was sie gefunden hat, und erklärt ihre Rechnung.

![Die Linse Zielerfassung: ein Visier mit dir in der Mitte, die Schritte darum nach Wichtigkeit, daneben die Liste mit dem, was zuerst dran ist](docs/bilder/linse.webp)

Die vier anderen, von links oben nach rechts unten: Bruchzonen, Gefüge, Ressourcen, Chronik.

![Bruchzonen: eine Platte, deren Risse an den Stellen mit der größten Spannung leuchten. Gefüge: Ziele als kleine Sonnensysteme mit hervorgehobener längster Kette. Ressourcen: ein Fluss aus freien Stunden, der die Ziele speist und im Oktober austrocknet. Chronik: eine Spirale der vergangenen Monate](docs/bilder/linsen.webp)

**Eine KI, die vorschlägt, und ein Mensch, der entscheidet.** Du kannst sie bitten, deine Ziele zu optimieren, den besten nächsten Schritt zu finden, die Woche zu planen, einen Schritt zu zerlegen oder ein neues Ziel aufzubauen. Sie antwortet mit einem Vorschlag, der jede Änderung vorher und nachher zeigt. Du kreuzt an, was du willst. Ein Tipp übernimmt es, ein Tipp nimmt es zurück. Löschen kann sie nichts.

![Ein Vorschlag der KI mit einzelnen Änderungen, je mit altem und neuem Wert, und der Wirkung auf die Stunden je Woche](docs/bilder/ki.webp)

Hinter der Karte liegen gewöhnliche Ansichten für Tag, Woche, Plan, Prognose, gemessene Ziele und Rückblick. Darin stecken mehr als 120 Funktionen, und jede lässt sich ausschalten.

![Auf dem Handy: die Karte, der Tag und eine Linse](docs/bilder/handy.webp)

## Ausprobieren

https://shrarus.github.io/chronos-kairos/

Mit „Beispiel ansehen“ schaust du dich in einem erfundenen Plan um. Davon wird nichts gespeichert. „Leer beginnen“ startet deinen eigenen Plan. Er bleibt in diesem Browser, bis du etwas verbindest.

## Installieren

| Gerät | Datei aus der [neuesten Fassung](https://github.com/Shrarus/chronos-kairos/releases/latest) | Anleitung |
|---|---|---|
| Windows 10 und 11 | `Kairos-Setup-….exe`, ohne Installation `Kairos-…-portable.exe` | [Schritte](docs/installieren.de.md#windows-10-und-11) |
| Ubuntu 24.04 | `kairos_…_amd64.deb` | [Schritte](docs/installieren.de.md#ubuntu-2404) |
| Arch und Garuda | `kairos-…-x86_64.pkg.tar.zst` | [Schritte](docs/installieren.de.md#arch-und-garuda) |
| Android ab 8 | `Kairos-….apk` | [Schritte](docs/installieren.de.md#android) |
| iPhone und alles andere | keine, die Webseite lässt sich aus dem Browser installieren | [Schritte](docs/einrichten.de.md) |

Die Programme für Windows und Linux können auch dein Claude-Abo benutzen, ohne Schlüssel: [so geht es](docs/installieren.de.md#dein-claude-abo-im-programm-benutzen).

## Auf Handy und Rechner benutzen

Für deinen eigenen Plan legst du am besten eine eigene Kopie dieses Projekts an. Dafür brauchst du ein kostenloses Konto bei GitHub und kein Wissen über das Programmieren: [Einrichten, Schritt für Schritt](docs/einrichten.de.md).

- **Abgleich.** Der Plan ist eine einzige Datei, `plan.json`, in einem zweiten Repository, das privat ist und dir gehört. Die App führt Änderungen Feld für Feld zusammen, zwei Geräte können also gleichzeitig arbeiten. Ohne Netz speichert sie auf dem Gerät und gleicht später ab. Frühere Fassungen stehen im Verlauf bei GitHub.
- **Zweites Gerät.** QR-Code scannen, einen Code aus zehn Zeichen eintippen, fertig.
- **Als App.** Browser können die Seite installieren. Dann startet sie auch ohne Netz.

## KI verbinden

| Anbieter | Schlüssel | Websuche |
|---|---|---|
| Claude (Anthropic) | ja, mit Guthaben | ja |
| Modelle von ChatGPT (OpenAI) | ja, mit Guthaben | ja |
| Gemini (Google) | ja, einige Modelle in Grenzen kostenlos | nein |
| OpenRouter (Modelle vieler Firmen) | ja, mit Guthaben | ja |
| Eigener Rechner (Ollama, LM Studio) | keiner | nein |

- **Kosten.** Du zahlst direkt beim Anbieter, nach Verbrauch. Ein Abo der Claude- oder ChatGPT-App enthält das nicht. Ausnahme: Das Programm für Windows und Linux kann dein [Claude-Abo über Claude Code](docs/installieren.de.md#dein-claude-abo-im-programm-benutzen) benutzen. Die App schätzt die Kosten je Frage, zählt den Verbrauch auf diesem Gerät und hört bei deiner Monatsgrenze auf.
- **Was gesendet wird.** Deine Frage und der Plan, oder der Teil davon, den du wählst, gehen an den Anbieter, den du eingestellt hast, und nur, wenn du etwas abschickst. Bei der kostenlosen Nutzung von Gemini darf Google Eingaben zum Verbessern seiner Produkte verwenden. Websuchen laufen getrennt und enthalten nur neutrale Fragen ohne deinen Plan.
- **Ohne Schlüssel.** Die App bereitet einen Text vor, den du in irgendein KI-Gespräch einfügst. Die Antwort fügst du wieder ein und prüfst dieselbe Art von Vorschlag.

Die Verbindung zu den Anbietern folgt deren Dokumentation und ist gegen eine Nachbildung getestet. Ändert ein Anbieter etwas, kann sie ausfallen, bis jemand sie anpasst. Einzelheiten auf Englisch: [docs/ki.md](docs/ki.md).

## Datenschutz und Sicherheit

- Es gibt keinen Server dieses Projekts, kein Konto und keine Auswertung deines Verhaltens. Die Seite lädt keine Skripte, Schriften oder Bilder von anderswo.
- Der Plan liegt im Browser auf deinem Gerät und, wenn verbunden, in deinem privaten Repository. GitHub kann ihn dort technisch lesen.
- Der Schlüssel für GitHub und die Schlüssel für die KI bleiben auf dem Gerät, sie stehen nie im Plan und nie in einer Sicherung. Verschlüsselt sind sie dort nicht: Wer dein entsperrtes Gerät benutzt, kann sie benutzen.
- Der Schlüssel für GitHub darf nur in ein Repository schreiben und läuft spätestens nach einem Jahr ab.
- Dieses öffentliche Repository enthält nur das Programm. Lege nie einen Plan oder einen Schlüssel hinein.

Das ganze Modell auf Englisch, auch das, wovor es nicht schützt: [SECURITY.md](SECURITY.md).

## Auf dem eigenen Rechner starten

```sh
python3 -m http.server
```

Öffne dann `http://localhost:8000`. Es gibt nichts zu installieren und nichts zu bauen.

**Als eine Datei.** `werkzeug/einzeldatei.py` packt alles in eine einzige HTML-Datei, die sich mit einem Doppelklick öffnet und ohne Netz läuft:

```sh
python3 werkzeug/einzeldatei.py ../Kairos.html
```

Sie hat ihren eigenen Speicher und lässt sich nicht als App installieren. In manchen Browsern hängt dieser Speicher am Ort der Datei. Lade darum eine Sicherung herunter, bevor du sie verschiebst oder umbenennst. Mit `--plan sicherung.json` enthält sie von Anfang an einen Plan. So eine Datei ist privat, darum verlangt das Skript `PRIVAT` im Namen und einen Ort außerhalb dieses Ordners.

## Den Code ändern

Einfaches JavaScript und CSS, ohne Framework und ohne fremde Pakete. Nach jeder Änderung in `css/`, `js/`, `fonts/` oder `icons/`:

```sh
python3 werkzeug/richten.py    # schreibt Dateilisten, Prüfsummen und Fassung
python3 werkzeug/pruefen.py    # sucht Schlüssel, Adressen und private Dateien
node tests/lauf.js             # alle Tests, braucht Playwright
```

- [docs/aufbau.md](docs/aufbau.md): Aufbau, Speicherformat, wie du eine Funktion, eine Linse oder einen KI-Anbieter ergänzt
- [docs/gestaltung.md](docs/gestaltung.md): die Bildsprache
- [tests/README.md](tests/README.md): Tests einrichten und ausführen

Vor der ersten Veröffentlichung hilft `python3 werkzeug/pruefen.py --verlauf`. Das durchsucht auch den Verlauf von Git, denn der wird mit veröffentlicht.

## Browser

Aktuelle Fassungen von Chrome, Edge, Firefox und Safari, am Handy Safari ab iOS 16.4 und Chrome auf Android. Die automatischen Tests laufen nur in Chromium.

## Bekannte Grenzen

- Die Oberfläche gibt es nur auf Deutsch, und die sechs Lebensbereiche stehen fest.
- Die Auswahl der Jahre folgt dem Plan: vom ersten Termin bis mindestens vier Jahre nach heute. Termine, die mehr als zehn Jahre zurück oder fünfzehn voraus liegen, bleiben im Plan, strecken aber keine Ansicht.
- Ein Plan je Browser. Gemeinsame Pläne für mehrere Menschen gibt es nicht.
- Erinnerungen kommen nur, solange die App offen ist. Verlässlicher ist die Kalenderdatei.
- Es gibt keine laufende Verbindung zu einem Kalender, nur einen Link je Schritt und eine Datei für alles.
- Auf dem iPhone hat die installierte App einen eigenen Speicher, getrennt von Safari.

## Lizenz

Lizenz: noch nicht gewählt. Bis dahin gilt das übliche Urheberrecht: Du darfst den Code ansehen und auf GitHub forken, alles andere braucht eine Erlaubnis. Die Schriften in `fonts/`, außer den eigenen Sinnbildern in `kairos-zeichen.woff2`, stehen unter der SIL Open Font License, siehe [fonts/OFL.txt](fonts/OFL.txt).
