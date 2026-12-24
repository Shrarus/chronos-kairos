# Einrichten, Schritt für Schritt

English: [setup.md](setup.md)

Diese Anleitung ist für Menschen, die GitHub noch nie benutzt haben. GitHub gibt es nur auf Englisch, darum stehen die Knöpfe dort in ihrer englischen Beschriftung.

Zum Anschauen brauchst du das alles nicht. Öffne die Seite, wähle „Beispiel ansehen“ und probiere sie aus. Auch auf einem einzelnen Gerät geht es ohne Einrichtung, dann liegt der Plan in diesem Browser. Die Schritte unten sind für deine eigene Kopie, für denselben Plan auf mehreren Geräten und für die KI.

Am Ende hast du:

- **deine Kopie des Programms**, öffentlich, ohne deine Daten
- **ein privates Repository `kairos-daten`** mit deinem Plan, das nur du lesen kannst. Ein Repository ist ein Ordner bei GitHub, der auch frühere Fassungen aufbewahrt.
- **die App** auf Rechner und Handy, beide mit demselben Plan

## 1. Konto bei GitHub anlegen

Öffne [github.com/signup](https://github.com/signup). Ein kostenloses Konto reicht. Dein Benutzername wird Teil der Webadresse deiner Kopie.

## 2. Eigene Kopie anlegen

Du kannst auch eine Kopie benutzen, die jemand anderes veröffentlicht hat. Wer die Seite veröffentlicht, kann aber ihren Code ändern, und dein Plan ist darin geöffnet. Sicherer ist deine eigene.

1. Melde dich an und öffne die [Hauptseite dieses Projekts](../README.de.md) auf GitHub.
2. Klicke oben rechts auf **Fork**.
3. Behalte den Namen `chronos-kairos` und lass den Haken bei **Copy the DEFAULT branch only** gesetzt.
4. Klicke auf **Create fork**.

Ein Fork holt spätere Verbesserungen mit einem Klick (Schritt 8). Zeigt das Projekt einen grünen Knopf **Use this template**, geht es auch damit: Wähle **Create a new repository**, stelle **Public** ein und bestätige. So eine Kopie ist unabhängig und bekommt keine Neuerungen.

Mit einem kostenlosen Konto muss die Kopie öffentlich sein, sonst veröffentlicht GitHub die Seite nicht. Das ist in Ordnung, denn sie enthält nur das Programm. Lege nie deinen Plan oder einen Schlüssel in dieses Repository.

## 3. Webseite einschalten

1. Öffne in deiner Kopie **Settings**. Gemeint ist der Reiter unter dem Namen des Repositorys, nicht die Einstellungen deines Kontos. Auf schmalen Bildschirmen steckt er im Menü **…** am Ende der Reihe.
2. Klicke links unter **Code, planning, and automation** auf **Pages**.
3. Stelle unter **Build and deployment** bei **Source** den Punkt **Deploy from a branch** ein.
4. Wähle darunter den Zweig **main** und den Ordner **/(root)**. Klicke auf **Save**.

Nach einigen Minuten steht deine Seite unter `https://DEIN-NAME.github.io/chronos-kairos/`. Dieselbe Einstellungsseite zeigt die Adresse, sobald sie fertig ist.

Alle Seiten unter deiner GitHub-Adresse teilen sich einen Speicher im Browser. Veröffentliche dort keine fremden Seiten, denen du nicht traust.

## 4. Privates Repository verbinden

Die App führt dich hindurch. Am Rechner geht es leichter als am Handy.

1. Öffne deine Seite. Ist noch das Beispiel offen, wähle „Beispiel beenden“.
2. Klicke im Menü auf **Speicher**, dann auf **Mit GitHub verbinden**. Am Handy ist Speicher das Zeichen oben links.
3. **Repository anlegen** öffnet GitHub, alles ist schon ausgefüllt. Prüfe, ob **Private** gewählt ist, und klicke auf **Create repository**.
4. **Schlüssel anlegen** öffnet das Formular für einen Zugangsschlüssel. Name, Laufzeit und Recht sind ausgefüllt. Es bleibt:
   - bei **Repository access** den Punkt **Only select repositories** wählen und darunter `kairos-daten`
   - ganz unten auf **Generate token** klicken und bestätigen
   - den Schlüssel kopieren, GitHub zeigt ihn nur dieses eine Mal
5. Füge den Schlüssel in der App ein und klicke auf **Prüfen und verbinden**.

Ab jetzt gleicht die App von selbst ab. Ohne Netz merkt sie sich deine Änderungen und sendet sie später.

Ist das Formular nicht ausgefüllt, trägst du es von Hand ein:

| Feld bei GitHub | Wert |
|---|---|
| Ort | **Settings** deines Kontos, **Developer settings**, **Personal access tokens**, **Fine-grained tokens**, **Generate new token** |
| Token name | beliebig, zum Beispiel `Kairos` |
| Expiration | höchstens ein Jahr |
| Repository access | **Only select repositories**, `kairos-daten` |
| Permissions | **Contents**: **Read and write**. **Metadata** kommt von selbst dazu. Sonst nichts. |

## 5. Handy dazunehmen

**iPhone und iPad:** zuerst installieren, dann verbinden. Die App auf dem Home-Bildschirm hat einen eigenen Speicher.

1. Öffne deine Seite in Safari. Tippe auf „Teilen“, dann auf „Zum Home-Bildschirm“.
2. Am Rechner: **Speicher**, dann **Weiteres Gerät verbinden**. Es erscheinen ein QR-Code und ein Code aus zehn Zeichen. Beide gelten 15 Minuten.
3. Scanne den QR-Code mit der Kamera. Die Seite zeigt dir, wie das Paket in die installierte App kommt.
4. Gib den Code ein.

**Android:** Scanne den QR-Code, gib den Code ein und wähle danach im Menü des Browsers „App installieren“ oder „Zum Startbildschirm hinzufügen“.

Am Rechner kannst du ankreuzen, ob der Schlüssel für die KI mitkommt. Im QR-Code steckt dein Zugang in verschlüsselter Form. Zeige ihn niemandem zusammen mit dem Code.

Am Rechner bieten Chrome und Edge das Installieren rechts in der Adresszeile an. In Safari auf dem Mac geht es über „Ablage“ und „Zum Dock hinzufügen“.

## 6. KI verbinden (wenn du willst)

Öffne **KI**, dann **Verbindung**. Wähle einen Anbieter und folge den Schritten dort.

- Du brauchst einen **API-Schlüssel**. Er wird nach Verbrauch abgerechnet, getrennt von einem Abo der Claude- oder ChatGPT-App. Nur das Programm für Windows und Linux kommt ohne aus: Es kann dein Claude-Abo über Claude Code auf demselben Rechner benutzen.
- Setze eine Grenze an zwei Stellen: in der App unter **Verbrauch und Grenze** und auf der Abrechnungsseite des Anbieters.
- Ohne Schlüssel bereitet **Ohne Schlüssel arbeiten** einen Text vor, den du in irgendein KI-Gespräch einfügst. Die Antwort fügst du wieder ein und bekommst dieselben Vorschläge zum Prüfen.
- Ein Modell auf dem eigenen Rechner (Ollama, LM Studio) kostet nichts. Der Server muss die Adresse deiner Seite zulassen: bei Ollama über die Variable `OLLAMA_ORIGINS`, bei LM Studio mit **Enable CORS**. Trage die Adresse deiner Seite ein und nicht `*`, denn damit dürfte jede Webseite dein Modell benutzen. Es geht nur auf demselben Rechner, nicht am Handy und nicht in Safari.

## 7. Einmal im Jahr: Schlüssel erneuern

Der Schlüssel von GitHub läuft spätestens nach einem Jahr ab. Die App sagt dir dann Bescheid und behält deine Änderungen auf dem Gerät. Lege wie in Schritt 4 einen neuen an und trage ihn unter **Speicher**, **Zugang ändern** ein, einmal je Gerät oder wieder per QR-Code.

## 8. Kopie aktualisieren

Öffne deinen Fork auf GitHub, klicke über der Dateiliste auf **Sync fork** und dann auf **Update branch**. Nach einigen Minuten zeigt die App „Neue Fassung bereit“. Dein Plan bleibt unberührt.

## Wenn etwas nicht klappt

| Was du siehst | Was hilft |
|---|---|
| 404 statt der Seite | Warte nach Schritt 3 einige Minuten. Prüfe den Zweig **main**, den Ordner **/(root)** und ob das Repository öffentlich ist. |
| Der Schlüssel wird abgelehnt | Kopiere ihn noch einmal vollständig. Prüfe, ob `kairos-daten` ausgewählt ist und **Contents** auf **Read and write** steht. |
| Auf dem iPhone ist der Plan leer | Browser und installierte App haben getrennte Speicher. Verbinde die App selbst (Schritt 5). |
| „Neue Fassung bereit“ erscheint nicht | Schließe alle Reiter der App und öffne sie neu. |
| Die KI antwortet nicht | Die Meldung nennt den Grund, meistens fehlendes Guthaben, ein Tippfehler im Schlüssel oder eine erreichte Grenze. |
| Ein Gerät ist verloren | Lösche den Schlüssel bei GitHub und den der KI beim Anbieter. Lege neue an. Der Plan bleibt in `kairos-daten`. |
| Du hast etwas gelöscht | Gleich danach „Rückgängig“, später der „Papierkorb“ oder der Verlauf von `plan.json` in `kairos-daten`. |

Eine Sicherung ohne GitHub: **Speicher**, **Sicherung herunterladen**. Die Datei enthält deinen ganzen Plan, aber keine Schlüssel. Lege sie nicht in die öffentliche Kopie.
