# Installieren

English: [install.md](install.md)

Kairos gibt es als Programm für Windows und Linux, als App für Android und als Webseite. Alle zeigen dieselbe Oberfläche und können denselben Plan benutzen, wenn du sie mit demselben privaten Repository verbindest ([Einrichten](einrichten.de.md)).

- [Windows 10 und 11](#windows-10-und-11)
- [Ubuntu 24.04](#ubuntu-2404)
- [Arch und Garuda](#arch-und-garuda)
- [Android](#android)
- [Dein Claude-Abo im Programm benutzen](#dein-claude-abo-im-programm-benutzen)
- [Wo der Plan liegt](#wo-der-plan-liegt)
- [Ist die Datei echt?](#ist-die-datei-echt)

## Windows 10 und 11

Alle Dateien liegen auf der Seite mit der [neuesten Fassung](https://github.com/Shrarus/chronos-kairos/releases/latest).

1. Lade `Kairos-Setup-2.1.0.exe`. Meldet Edge, dass die Datei selten heruntergeladen wird, wähle im Menü mit den drei Punkten „Beibehalten“.
2. Öffne die Datei. Windows zeigt ein blaues Fenster: „Der Computer wurde durch Windows geschützt“. Klicke auf „Weitere Informationen“ und dann auf „Trotzdem ausführen“.
3. Bestätige den Ordner oder wähle einen anderen. Administratorrechte brauchst du nicht, das Programm gehört nur zu deinem Benutzerkonto.

Danach startest du Kairos über das Symbol auf dem Desktop oder im Startmenü.

**Warum die Warnung?** Das Programm ist nicht signiert, denn ein Zertifikat dafür kostet jedes Jahr Geld. Windows kennt den Herausgeber deshalb nicht und warnt bei jeder solchen Datei. Ob deine Datei unverändert ist, zeigt die [Prüfsumme](#ist-die-datei-echt). Fehlt „Trotzdem ausführen“, ist unter Windows 11 wahrscheinlich die „Intelligente App-Steuerung“ an. Sie lässt für einzelne Programme keine Ausnahme zu. Nimm dann die Webseite.

**Ohne Installation.** `Kairos-2.1.0-portable.exe` läuft von jedem Ort und startet etwas langsamer, weil sie sich jedes Mal auspackt. Der Plan liegt trotzdem auf dem Rechner. Soll er mit auf den Stick, lege neben die Datei einen leeren Ordner namens `Kairos-Daten`.

**Entfernen.** Einstellungen, „Apps“, „Installierte Apps“ (unter Windows 10 „Apps & Features“), ChronOS Kairos, „Deinstallieren“. Dabei wirst du gefragt, ob auch dein Plan gelöscht werden soll. Mit „Nein“ bleibt er liegen und ist nach einer neuen Installation wieder da.

## Ubuntu 24.04

```sh
cd ~/Downloads
curl -LO https://github.com/Shrarus/chronos-kairos/releases/download/v2.1.0/kairos_2.1.0_amd64.deb
sudo apt install ./kairos_2.1.0_amd64.deb
```

Kairos steht danach bei den Anwendungen, im Terminal startet es mit `kairos`. Schreibt `apt` am Ende etwas von `_apt` und „unsandboxed“, kannst du das übergehen.

Nimm unter Ubuntu nicht das AppImage. Ubuntu verbietet ihm die Abschottung, ohne die Kairos nicht startet.

Entfernen: `sudo apt remove kairos`. Der Plan bleibt liegen.

## Arch und Garuda

```sh
curl -LO https://github.com/Shrarus/chronos-kairos/releases/download/v2.1.0/kairos-2.1.0-x86_64.pkg.tar.zst
sudo pacman -U ./kairos-2.1.0-x86_64.pkg.tar.zst
```

Lade die Datei zuerst herunter, wie oben. Mit der Adresse direkt hinter `pacman -U` verlangt pacman eine Signatur, und die gibt es nicht.

Wer lieber selbst ein Paket baut, nimmt das [PKGBUILD](../programm/arch/PKGBUILD). Es holt das deb aus derselben Fassung:

```sh
sudo pacman -S --needed base-devel
mkdir kairos-bin && cd kairos-bin
curl -LO https://github.com/Shrarus/chronos-kairos/releases/download/v2.1.0/PKGBUILD
makepkg -si
```

Entfernen: `sudo pacman -R kairos`, nach dem Weg über das PKGBUILD `sudo pacman -R kairos-bin`. Der Plan bleibt liegen.

**Anderes Linux.** Das AppImage braucht keine Installation:

```sh
chmod +x Kairos-2.1.0-x86_64.AppImage
./Kairos-2.1.0-x86_64.AppImage
```

## Android

Es gibt zwei Wege. Beide zeigen dieselbe Oberfläche.

| | App (APK) | Webseite aus Chrome installieren |
|---|---|---|
| Einrichten | Datei laden und einmal eine Erlaubnis geben | zwei Tipps im Menü von Chrome |
| Neue Fassungen | sagt Bescheid, du installierst die Datei | kommen von selbst |
| Daten | im Speicher der App | im Speicher von Chrome. Wer dort die Websitedaten löscht, löscht auch den Plan |
| KI-Modell auf demselben Handy | geht | hängt vom Browser ab |

**Welcher Weg passt?** Nimm die Webseite, wenn es schnell gehen soll und du nichts von Hand aktualisieren willst. Nimm die App, wenn dein Plan nicht am Browser hängen soll. Entscheide dich am besten für einen Weg, denn die beiden teilen ihren Speicher nicht. Umziehen geht mit einer Sicherung oder über den Abgleich mit GitHub.

**Die App installieren.** Ab Android 8.

1. Öffne auf dem Handy die Seite mit der [neuesten Fassung](https://github.com/Shrarus/chronos-kairos/releases/latest) und tippe auf `Kairos-2.1.0.apk`.
2. Chrome fragt, ob du die Datei wirklich laden willst. Bestätige das und öffne sie danach.
3. Android meldet, dass dein Browser keine unbekannten Apps installieren darf. Tippe auf „Einstellungen“, schalte bei deinem Browser „Dieser Quelle vertrauen“ ein und gehe zurück.
4. Tippe auf „Installieren“. Fragt Google Play Protect nach einer Überprüfung, kannst du sie zulassen.
5. Schalte die Erlaubnis danach wieder aus: Einstellungen, Apps, Spezieller App-Zugriff, „Unbekannte Apps installieren“. Bei manchen Herstellern heißen die Punkte etwas anders.

Zum Aktualisieren installierst du die neue Datei über die alte. Der Plan bleibt. Entferne die App nicht vorher, sonst ist er weg. Android sichert ihn auch nicht in deinem Google-Konto, weil daneben deine Schlüssel liegen. Verbinde ein privates Repository bei GitHub oder lade ab und zu unter „Speicher“ eine Sicherung herunter.

Google ändert ab 2027 schrittweise, wie sich Apps von außerhalb des Play Store installieren lassen. Dann können weitere Schritte nötig sein. Die Webseite betrifft das nicht.

**Die Webseite installieren.** Öffne https://shrarus.github.io/chronos-kairos/ in Chrome, tippe auf das Menü mit den drei Punkten und auf „Zum Startbildschirm hinzufügen“, dann „Installieren“.

**KI auf dem Handy.** Dein Claude-Abo kann nur das Programm für Windows und Linux benutzen, weil dort Claude Code läuft. Auf dem Handy bleiben zwei Wege:

- **Mit Schlüssel.** Du hinterlegst unter „KI“ einen Schlüssel von Anthropic, OpenAI, Google oder OpenRouter und zahlst dort nach Verbrauch.
- **Kopieren und einfügen.** Kairos schreibt den Text für die KI. Du fügst ihn in die App deiner KI ein, zum Beispiel in die von Claude, und die Antwort wieder in Kairos. Das kostet nichts extra und benutzt das Abo, das du dort schon hast.

## Dein Claude-Abo im Programm benutzen

Das Programm für Windows und Linux kann mit deinem Claude-Abo arbeiten, ohne Schlüssel und ohne eigene Rechnung. Es benutzt dafür Claude Code, das offizielle Programm von Anthropic, auf demselben Rechner. Du brauchst Claude Pro, Max, Ultra, Team oder Enterprise.

1. Öffne im Programm „KI“, „Verbindung“ und wähle „Claude-Abo über Claude Code“.
2. Ist Claude Code noch nicht da, zeigt die Seite den Befehl zum Installieren. Kopiere ihn, öffne das Terminal mit dem Knopf daneben, füge ihn ein und drücke Enter.
   Windows (PowerShell): `irm https://claude.ai/install.ps1 | iex`
   Linux: `curl -fsSL https://claude.ai/install.sh | bash`
3. Klicke auf „Claude Code öffnen“ und melde dich dort mit deinem Claude-Konto an. Bist du schon angemeldet, entfällt das.
4. Zurück im Programm: „Erneut prüfen“. Danach geht alles wie mit einem Schlüssel: Gespräch, Vorschläge, Auswertung, Websuche.

**Was wohin geht.** Deine Frage und der Teil des Plans, den du wählst, gehen an Claude Code auf deinem Rechner und von dort an Anthropic, nur wenn du etwas abschickst. Claude Code bekommt dabei keinen Zugriff auf deine Dateien und kann keine Befehle ausführen. Deine Anmeldung bleibt in Claude Code, der Planer liest sie nicht.

**Grenzen.** Die Fragen zählen zum normalen Kontingent deines Abos, zusammen mit allem, was du sonst mit Claude machst. Wie viel davon verbraucht ist, steht nach der ersten Antwort unter „Verbindung“. Ist es leer, sagt der Planer, wann es weitergeht. Das Modell Fable kann je nach Abo zusätzliches Guthaben kosten.

**Im Browser und am Handy** geht dieser Weg nicht, weil dort kein Claude Code läuft. In Claude Max, Ultra und Team steckt aber jeden Monat Guthaben für einen gewöhnlichen Schlüssel (100 $ bei Max, 200 $ bei Ultra, nicht bei Pro). Du holst es auf claude.ai unter Einstellungen und Abrechnung: [Anleitung von Anthropic](https://support.claude.com/en/articles/17154008-monthly-api-credits-for-max-ultra-and-team-plans).

## Wo der Plan liegt

| | Ordner |
|---|---|
| Windows | `%APPDATA%\ChronOS Kairos` |
| Linux | `~/.config/ChronOS Kairos` |

- Im Programm öffnest du ihn unter „Speicher“ mit „Ordner öffnen“. Als Sicherung taugt er nicht, dafür gibt es dort „Sicherung herunterladen“. Neben dem Plan liegen darin auch deine Schlüssel, gib ihn also nicht weiter.
- Das Programm und der Browser teilen ihren Speicher nicht. Hast du schon einen Plan im Browser, lade dort eine Sicherung herunter und im Programm wieder hoch. Oder verbinde beide mit demselben privaten Repository, dann bleiben sie gleich.
- **Neue Fassung.** Das Programm fragt höchstens einmal am Tag bei GitHub, ob es eine gibt, und zeigt dann eine Zeile. Geladen wird nichts von selbst. Du installierst die neue Datei über die alte, der Plan bleibt. Abschalten kannst du das unter „Speicher“.
- **Alles löschen.** Entferne zuerst das Programm, dann den Ordner aus der Tabelle. Unter Linux: `rm -r ~/.config/"ChronOS Kairos"`. Was auf GitHub liegt, bleibt.

## Ist die Datei echt?

Neben den Dateien liegt `SHA256SUMS.txt`. Die Prüfsumme deiner Datei muss mit der Zeile darin übereinstimmen.

- Windows, in der PowerShell: `Get-FileHash .\Kairos-Setup-2.1.0.exe`
- Linux: `sha256sum --ignore-missing -c SHA256SUMS.txt`
- Android: am einfachsten am Rechner prüfen und dann aufs Handy übertragen

Stärker ist der Beleg von GitHub selbst. Er zeigt, dass ein Paket für Windows oder Linux aus genau diesem Quelltext gebaut wurde: `gh attestation verify Kairos-Setup-2.1.0.exe --repo Shrarus/chronos-kairos` mit dem [Programm von GitHub](https://cli.github.com).

Die Android-App trägt dafür eine Unterschrift. Android prüft sie bei jeder Aktualisierung selbst: Eine Datei mit einem anderen Schlüssel lässt sich nicht über Kairos installieren.
