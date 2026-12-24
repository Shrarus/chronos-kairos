#!/bin/bash
# Unterschreibt die App einer Fassung auf diesem Rechner und hängt sie an. Für den Fall, dass der Schlüssel nicht bei GitHub liegt.
#   android/nachreichen.sh MARKE SCHLUESSELORDNER [UNSIGNIERTE.apk]
# Im Schlüsselordner liegen kairos.p12, passwort.txt und zertifikat.txt aus schluessel.sh. Ohne die dritte Angabe kommt die App aus dem Entwurf der Fassung.
# Braucht gh, node und apksigner. Liegt apksigner nur als jar da: APKSIGNER="java -jar /pfad/apksigner.jar"
# Veröffentlicht wird hier nichts, den Befehl dafür nennt das Skript am Ende. Ein zweiter Aufruf schadet nicht.
set -euo pipefail
[ $# -ge 2 ] || { echo "Aufruf: $0 MARKE SCHLUESSELORDNER [UNSIGNIERTE.apk]"; exit 2; }
marke=$1; schluessel=$(cd "$2" && pwd); roh=${3:-}; fassung=${marke#v}; hier=$(cd "$(dirname "$0")/.." && pwd)
export GH_REPO=${GH_REPO:-Shrarus/chronos-kairos}; read -ra signierer <<< "${APKSIGNER:-apksigner}"
for d in kairos.p12 passwort.txt zertifikat.txt; do [ -s "$schluessel/$d" ] || { echo "$schluessel/$d fehlt"; exit 1; }; done
ablage=$(mktemp -d); trap 'rm -rf "$ablage"' EXIT; mkdir "$ablage/neu"; apk=Kairos-$fassung.apk

if [ -z "$roh" ]; then gh release download "$marke" --pattern "Kairos-$fassung-unsigniert.apk" --dir "$ablage"; roh=$ablage/Kairos-$fassung-unsigniert.apk; fi
echo "Ohne Unterschrift: $(sha256sum "$roh" | cut -d' ' -f1)"
"${signierer[@]}" sign --ks "$schluessel/kairos.p12" --ks-pass "file:$schluessel/passwort.txt" --ks-key-alias kairos --v4-signing-enabled false --out "$ablage/neu/$apk" "$roh"
abdruck=$("${signierer[@]}" verify --print-certs "$ablage/neu/$apk" | sed -n 's/.*certificate SHA-256 digest: //p' | head -1)
[ "$abdruck" = "$(tr -d ' :\n' < "$schluessel/zertifikat.txt" | tr A-F a-f)" ] || { echo "Das Zertifikat passt nicht: $abdruck"; exit 1; }
echo "Unterschrieben, Zertifikat $abdruck"

gh release download "$marke" --pattern SHA256SUMS.txt --dir "$ablage"
{ awk -v n="$apk" '$2 != n' "$ablage/SHA256SUMS.txt"; (cd "$ablage/neu" && sha256sum "$apk"); } | sort -k2 > "$ablage/neu/SHA256SUMS.txt"; cat "$ablage/neu/SHA256SUMS.txt"
"$hier/.github/ablauf/hochladen.sh" "$marke" "$ablage/neu"
if gh release view "$marke" --json assets --jq '.assets[].name' | grep -qx "Kairos-$fassung-unsigniert.apk"; then gh release delete-asset "$marke" "Kairos-$fassung-unsigniert.apk" --yes; fi
gh release view "$marke" --json assets --jq .assets | node "$hier/.github/ablauf/notizen.mjs" - "$fassung" > "$ablage/notizen.md"; gh release edit "$marke" --notes-file "$ablage/notizen.md" > /dev/null
echo; echo "Fertig. In der Fassung liegen:"; gh release view "$marke" --json assets,isDraft --jq '(.assets[] | "  \(.name)"), "Entwurf: \(.isDraft)"'
case $fassung in *-*) echo "Veröffentlichen: gh release edit $marke --repo $GH_REPO --draft=false --prerelease" ;; *) echo "Veröffentlichen: gh release edit $marke --repo $GH_REPO --draft=false --latest" ;; esac
