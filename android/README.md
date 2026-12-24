# Kairos als App für Android

Eine kleine App in Java um dieselbe Seite, die auch im Browser läuft. Sie zeigt sie in der WebView von Android und ergänzt, was der WebView im Vergleich zu einem Browser fehlt: Dateien speichern, teilen, drucken, Mitteilungen, die Zurück-Taste. Die Seite liegt nur einmal im Projekt, im Ordner über diesem. Beim Bauen kommt sie unverändert in die App, und die Fassung kommt aus `programm/package.json`.

Ab Android 8. Die App verlangt zwei Rechte: Internet, für GitHub und die KI, und Mitteilungen, die Android erst erfragt, wenn jemand Erinnerungen einschaltet.

| Datei | Aufgabe |
|---|---|
| `src/main/java/…/MainActivity.java` | das Fenster: Seite laden, Links nach außen, Ränder, Tastatur, Zurück, Neustart nach einem Absturz der Seite |
| `src/main/java/…/Huelle.java` | was die Seite von der App bekommt, und nicht mehr |
| `src/main/java/…/Regeln.java` | alle Entscheidungen ohne Android darin: welche Adresse darf wohin, was darf ein Kurzbefehl |
| `src/main/res/raw/huelle.js` | die andere Hälfte der Hülle. Läuft vor den Skripten der Seite und gibt ihr alles unter den gewohnten Namen: `navigator.share`, `Notification`, `print` |
| `build.gradle.kts` | Bauplan. Kopiert Seite und Zeichen, rechnet aus der Fassung die Nummer für Android |
| `pruefung/` | bedient die App in einem Emulator |
| `schluessel.sh`, `nachreichen.sh` | legen den Schlüssel an, unterschreiben die App einer Fassung |

## Bauen

Du brauchst Java 21 und das Android SDK mit der Plattform 37, `ANDROID_HOME` zeigt darauf. Gradle holt sich selbst.

```sh
cd android
./gradlew assembleRelease testDebugUnitTest
```

Heraus kommt `build/outputs/apk/release/kairos-release-unsigned.apk`. Ohne Unterschrift installiert Android sie nicht, siehe unten. Der Ablauf „Programme“ bei GitHub macht dasselbe bei jeder Änderung.

## Prüfen

```sh
node tests/lauf.js android                          # die Brücke, mit einer nachgespielten App, ohne Android
android/pruefung/emulator.sh APP.apk BILDER         # richtet einen Emulator ein und bedient die App, braucht KVM
node android/pruefung/geraet.mjs BILDER             # dasselbe auf einem Gerät oder Emulator, der schon läuft
```

`geraet.mjs` löscht unterwegs die Daten der App. Nimm es nie auf einem Handy mit einem echten Plan. Es braucht ein Testabbild (`google_apis`), weil sich eine fertige App nur dort von außen befragen lässt.

## Was feststeht

- **Die Adresse.** Der Speicher mit dem Plan gehört zu `https://appassets.androidplatform.net`. Ändert sich sie oder der Name `io.github.shrarus.kairos`, findet niemand mehr seinen Plan. Einen Server hinter der Adresse gibt es nicht, die App liefert die Dateien selbst.
- **Kein Backup durch Android.** Plan und Schlüssel liegen im selben Speicher der WebView und lassen sich nicht trennen. Schlüssel gehören nicht in eine Cloud, darum ist beides ausgenommen, auch beim Umzug auf ein neues Handy. Den Plan sichern der Abgleich mit GitHub und „Sicherung herunterladen“.
- **Nichts verlässt das Fenster.** Es zeigt nur die eigene Seite. Ein Link öffnet den Browser, und nur, wenn jemand ihn antippt. Adressen wie `file:` oder `intent:` öffnen nichts.
- **Die Hülle hört nur auf die eigene Seite.** Lesen kann die Seite über sie nichts vom Handy. Speichern geht nur über die Dateiauswahl von Android, der Mensch bestimmt den Ort.
- **Unverschlüsselt nur zum Handy selbst.** `http` geht zu `localhost` und `127.0.0.1`, für ein KI-Modell auf demselben Gerät. Alles andere braucht `https`.
- **Der Speicher ist doppelt gesichert.** Die WebView schreibt `localStorage` frühestens fünf Sekunden nach einer Änderung, gedrosselt auf etwa 10 MB je Stunde. Wischt jemand die App vorher weg, wäre das Letzte verloren. Darum legt die App jeden Stand gleich in eine eigene Datei (`nachschrift.json`) und gibt ihn beim Start zurück, wenn die WebView weniger weiß. Ein Zähler entscheidet, welcher Stand neuer ist.
- **WebView ab 111.** Ältere zeigen einen Hinweis statt einer kaputten Seite.
- **Den Abstand zu Statusleiste, Kamera und Gestenleiste hält das Fenster**, nicht die Seite. Ab Fassung 144 könnte es auch die Seite, dann lägen ihre Dialoge hochkant aber unter der Statusleiste. So verhält sich jede WebView gleich.

## Kopplungslink

Im Browser am Handy zeigt die Seite bei einem Kopplungslink „In der App öffnen“. Dahinter steckt `kairos://koppeln/PAKET`. Einen gewöhnlichen `https`-Link kann die App nicht übernehmen: Android verlangt dafür eine Datei im Wurzelverzeichnis der Adresse, und das gehört hier nicht zum Projekt. Das Paket allein bewirkt nichts, die Seite fragt nach dem Code vom anderen Gerät.

## Der Schlüssel

Android nimmt eine Aktualisierung nur an, wenn sie denselben Schlüssel trägt wie die installierte App. Er gehört nie in dieses Repository.

```sh
android/schluessel.sh ~/kairos-schluessel
```

Das Skript legt ihn an und sagt, was wohin gehört. Danach gibt es zwei Wege.

**Auf dem eigenen Rechner unterschreiben.** Bei GitHub liegt dann kein Schlüssel. Eine Marke `v2.1.0` baut und prüft alles und legt die Fassung als Entwurf an, den nur Berechtigte sehen. Darin liegt auch `Kairos-2.1.0-unsigniert.apk`. Dann:

```sh
android/nachreichen.sh v2.1.0 ~/kairos-schluessel
```

Das Skript holt die Datei, unterschreibt sie, vergleicht den Fingerabdruck, ergänzt `SHA256SUMS.txt` und den Text der Fassung und entfernt die Datei ohne Unterschrift. Veröffentlicht wird dabei nichts. Den Befehl dafür nennt es am Ende. Es braucht `gh`, `node` und `apksigner`. Der liegt im Android SDK unter `build-tools/`, unter Ubuntu gibt es ihn auch mit `sudo apt install apksigner`.

**GitHub unterschreiben lassen.** Dann erscheint die Fassung ohne weiteres Zutun, sobald alles grün ist. Dafür braucht es zwei Secrets und eine Variable:

| Name | Inhalt |
|---|---|
| Secret `ANDROID_KEYSTORE_B64` | der Schlüssel als Text |
| Secret `ANDROID_KEYSTORE_PASS` | sein Passwort |
| Secret `ANDROID_KEY_ALIAS` | nur nötig, wenn der Name darin nicht `kairos` ist |
| Variable `ANDROID_ZERTIFIKAT` | Fingerabdruck. Passt er nicht, bricht der Ablauf ab, statt mit dem falschen Schlüssel zu unterschreiben |

## Neue Fassung

1. Nummer in `programm/package.json` erhöhen. Aus `2.1.0` wird für Android `2010099`, aus `2.1.0-beta.3` wird `2010033`. So liegt eine Vorabfassung immer unter der fertigen.
2. Nach Neuerungen sehen: Android Gradle Plugin und `androidx` in `build.gradle.kts`, Gradle in `gradle/wrapper/`. Bei einem neuen Gradle ändert sich auch die Prüfsumme der `gradle-wrapper.jar` in `.github/workflows/programme.yml`, sie steht auf gradle.org.
3. Eine Marke `v2.1.0` setzen. Der Ablauf baut und prüft, danach geht es weiter wie unter „Der Schlüssel“.

## Ab 2027

Google führt ab Januar 2027 weltweit eine Anmeldung für Entwickler ein. Apps aus Quellen außerhalb des Play Store lassen sich auf zertifizierten Geräten danach nur noch einfach installieren, wenn Name und Schlüssel der App bei Google angemeldet sind. Ohne Anmeldung bleibt ein umständlicher Weg über die Entwickleroptionen mit einem Tag Wartezeit. Für kleine Kreise gibt es ein kostenloses Konto ohne Ausweis für bis zu 50 Geräte. Auch dafür zählt der Schlüssel: Angemeldet wird das Paar aus App-Name und Schlüssel. Stand Dezember 2026, Einzelheiten unter https://developer.android.com/developer-verification.
