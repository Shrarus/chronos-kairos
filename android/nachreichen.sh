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
ablage=$(mktemp -d); trap 'rm -rf "$ablage"' EXIT; mkdir "$ablage/neu"; apk=Kairos-$fassung.apk; ohne=Kairos-$fassung-unsigniert.apk

id=$(gh api "repos/$GH_REPO/releases?per_page=100" --jq "[.[] | select(.tag_name == \"$marke\")][0].id // empty"); [ -n "$id" ] || { echo "Die Fassung $marke gibt es nicht"; exit 1; }
dateien() { gh api "repos/$GH_REPO/releases/$id/assets?per_page=100"; }
nummer() { dateien | node -e 'const l=JSON.parse(require("fs").readFileSync(0,"utf8")).find(d=>d.name===process.argv[1]);if(l)console.log(l.id)' "$1"; }
hole() { local n; n=$(nummer "$1"); [ -n "$n" ] || { echo "$1 liegt nicht in der Fassung"; exit 1; }; gh api -H "Accept: application/octet-stream" "repos/$GH_REPO/releases/assets/$n" > "$ablage/$1"; }

[ -n "$roh" ] || { hole "$ohne"; roh=$ablage/$ohne; }
echo "Ohne Unterschrift: $(sha256sum "$roh" | cut -d' ' -f1)"
"${signierer[@]}" sign --ks "$schluessel/kairos.p12" --ks-pass "file:$schluessel/passwort.txt" --ks-key-alias kairos --v4-signing-enabled false --out "$ablage/neu/$apk" "$roh"
abdruck=$("${signierer[@]}" verify --print-certs "$ablage/neu/$apk" | sed -n 's/.*certificate SHA-256 digest: //p' | head -1)
[ "$abdruck" = "$(tr -d ' :\n' < "$schluessel/zertifikat.txt" | tr A-F a-f)" ] || { echo "Das Zertifikat passt nicht: $abdruck"; exit 1; }
echo "Unterschrieben, Zertifikat $abdruck"

hole SHA256SUMS.txt
{ awk -v n="$apk" '$2 != n' "$ablage/SHA256SUMS.txt"; (cd "$ablage/neu" && sha256sum "$apk"); } | sort -k2 > "$ablage/neu/SHA256SUMS.txt"; cat "$ablage/neu/SHA256SUMS.txt"
"$hier/.github/ablauf/hochladen.sh" "$marke" "$ablage/neu"
weg=$(nummer "$ohne"); [ -z "$weg" ] || gh api -X DELETE "repos/$GH_REPO/releases/assets/$weg"
dateien | node "$hier/.github/ablauf/notizen.mjs" - "$fassung" > "$ablage/notizen.md"
gh api -X PATCH "repos/$GH_REPO/releases/$id" -F "body=@$ablage/notizen.md" --jq '"\nFertig. In \(.name) liegen:", (.assets[] | "  \(.name)"), "Entwurf: \(.draft)"'
case $fassung in *-*) art="-F prerelease=true -f make_latest=false" ;; *) art="-f make_latest=true" ;; esac
echo; echo "Veröffentlichen:  gh api -X PATCH repos/$GH_REPO/releases/$id -F draft=false $art --jq .html_url"
