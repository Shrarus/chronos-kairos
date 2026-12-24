#!/bin/bash
# Legt den Schlüssel an, mit dem die Android-App unterschrieben wird. Das braucht es genau einmal.
#   android/schluessel.sh ORDNER        der Ordner wird neu angelegt und liegt außerhalb jedes Repositorys
#
# Android nimmt eine Aktualisierung nur an, wenn sie denselben Schlüssel trägt wie die installierte App. Geht er verloren, muss jeder die App entfernen,
# und mit ihr den Plan darauf. Bekommt ihn jemand anderes, kann der Aktualisierungen unterschieben. Also: zwei Kopien an zwei Orten, keine davon öffentlich.
set -euo pipefail
ziel=${1:-}; repo=Shrarus/chronos-kairos; alias=kairos
[ -n "$ziel" ] || { echo "Aufruf: $0 ORDNER"; exit 2; }
command -v keytool > /dev/null || { echo "keytool fehlt. Es kommt mit Java, zum Beispiel: sudo apt install default-jre-headless"; exit 1; }
[ ! -e "$ziel" ] || { echo "$ziel gibt es schon. Ein vorhandener Schlüssel wird nie überschrieben, nimm einen neuen Ordner."; exit 1; }
umask 077; mkdir -p "$ziel"; ziel=$(cd "$ziel" && pwd)
if git -C "$ziel" rev-parse --is-inside-work-tree > /dev/null 2>&1; then rmdir "$ziel"; echo "$ziel liegt in einem Repository. Der Schlüssel darf dort nie landen, nimm einen anderen Ordner."; exit 1; fi

# 32 zufällige Zeichen. Niemand muss es sich merken, es liegt im Passwortspeicher und bei GitHub.
KAIROS_PASS=$(od -An -N64 -tx1 /dev/urandom | tr -d ' \n' | cut -c1-32); export KAIROS_PASS
# Rund 100 Jahre gültig. Im Zertifikat steht nur der Name der App, denn es steckt in jeder Datei und ist für alle lesbar.
keytool -genkeypair -keystore "$ziel/kairos.p12" -storetype PKCS12 -storepass:env KAIROS_PASS -alias $alias -keyalg RSA -keysize 4096 -sigalg SHA256withRSA -validity 36500 -dname "CN=Kairos" 2> /dev/null
printf %s "$KAIROS_PASS" > "$ziel/passwort.txt"
base64 < "$ziel/kairos.p12" | tr -d '\n' > "$ziel/kairos.p12.base64"
abdruck=$(keytool -exportcert -keystore "$ziel/kairos.p12" -storepass:env KAIROS_PASS -alias $alias 2> /dev/null | sha256sum | cut -d' ' -f1); printf %s "$abdruck" > "$ziel/zertifikat.txt"

cat <<TEXT
Fertig, in $ziel:
  kairos.p12          der Schlüssel (Name darin: $alias)
  passwort.txt        sein Passwort
  kairos.p12.base64   der Schlüssel als Text, für GitHub
  zertifikat.txt      Fingerabdruck des Zertifikats, darf öffentlich sein
                      $abdruck

1. Lege kairos.p12 und passwort.txt in deinen Passwortspeicher und dazu an einen zweiten Ort, etwa auf einen Stick in der Schublade.
2. Unterschreibe die App einer Fassung auf diesem Rechner mit android/nachreichen.sh, siehe android/README.md.
   Oder überlass das GitHub und hinterlege dort beides. Entweder im Browser unter https://github.com/$repo/settings/secrets/actions
     Secret   ANDROID_KEYSTORE_B64    Inhalt von kairos.p12.base64
     Secret   ANDROID_KEYSTORE_PASS   Inhalt von passwort.txt
     Variable ANDROID_ZERTIFIKAT      Inhalt von zertifikat.txt
   oder hier, wenn gh eingerichtet ist:
     gh secret set ANDROID_KEYSTORE_B64 --repo $repo < "$ziel/kairos.p12.base64"
     gh secret set ANDROID_KEYSTORE_PASS --repo $repo < "$ziel/passwort.txt"
     gh variable set ANDROID_ZERTIFIKAT --repo $repo < "$ziel/zertifikat.txt"
3. Prüfe, dass die Kopien aus Schritt 1 sich öffnen lassen. GitHub zeigt ein Secret nie wieder an, von dort kommt der Schlüssel nicht zurück.
4. Lösche den Ordner, wenn du ihn auf diesem Rechner nicht zum Unterschreiben brauchst.
TEXT
