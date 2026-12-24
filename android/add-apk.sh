#!/bin/bash
# Signs the app of a release on this computer and attaches it. For the case that the key is not on GitHub.
#   android/add-apk.sh TAG KEYFOLDER [UNSIGNED.apk]
# The key folder contains kairos.p12, password.txt and certificate.txt from make-key.sh. Without the third argument the app comes from the draft of the release.
# Needs gh, node and apksigner. If you only have apksigner as a jar: APKSIGNER="java -jar /path/apksigner.jar"
# Nothing is published here, the script prints the command for that at the end. Running it a second time does no harm.
set -euo pipefail
[ $# -ge 2 ] || { echo "Usage: $0 TAG KEYFOLDER [UNSIGNED.apk]"; exit 2; }
marke=$1; schluessel=$(cd "$2" && pwd); roh=${3:-}; fassung=${marke#v}; hier=$(cd "$(dirname "$0")/.." && pwd)
export GH_REPO=${GH_REPO:-Shrarus/chronos-kairos}; read -ra signierer <<< "${APKSIGNER:-apksigner}"
for d in kairos.p12 password.txt certificate.txt; do [ -s "$schluessel/$d" ] || { echo "$schluessel/$d is missing"; exit 1; }; done
ablage=$(mktemp -d); trap 'rm -rf "$ablage"' EXIT; mkdir "$ablage/neu"; apk=Kairos-$fassung.apk; ohne=Kairos-$fassung-unsigned.apk

id=$(gh api "repos/$GH_REPO/releases?per_page=100" --jq "[.[] | select(.tag_name == \"$marke\")][0].id // empty"); [ -n "$id" ] || { echo "There is no release $marke"; exit 1; }
dateien() { gh api "repos/$GH_REPO/releases/$id/assets?per_page=100"; }
nummer() { dateien | node -e 'const l=JSON.parse(require("fs").readFileSync(0,"utf8")).find(d=>d.name===process.argv[1]);if(l)console.log(l.id)' "$1"; }
hole() { local n; n=$(nummer "$1"); [ -n "$n" ] || { echo "$1 is not in the release"; exit 1; }; gh api -H "Accept: application/octet-stream" "repos/$GH_REPO/releases/assets/$n" > "$ablage/$1"; }

[ -n "$roh" ] || { hole "$ohne"; roh=$ablage/$ohne; }
echo "Unsigned: $(sha256sum "$roh" | cut -d' ' -f1)"
"${signierer[@]}" sign --ks "$schluessel/kairos.p12" --ks-pass "file:$schluessel/password.txt" --ks-key-alias kairos --v4-signing-enabled false --out "$ablage/neu/$apk" "$roh"
abdruck=$("${signierer[@]}" verify --print-certs "$ablage/neu/$apk" | sed -n 's/.*certificate SHA-256 digest: //p' | head -1)
[ "$abdruck" = "$(tr -d ' :\n' < "$schluessel/certificate.txt" | tr A-F a-f)" ] || { echo "The certificate does not match: $abdruck"; exit 1; }
echo "Signed, certificate $abdruck"

hole SHA256SUMS.txt
{ awk -v n="$apk" '$2 != n' "$ablage/SHA256SUMS.txt"; (cd "$ablage/neu" && sha256sum "$apk"); } | sort -k2 > "$ablage/neu/SHA256SUMS.txt"; cat "$ablage/neu/SHA256SUMS.txt"
"$hier/.github/scripts/upload.sh" "$marke" "$ablage/neu"
weg=$(nummer "$ohne"); [ -z "$weg" ] || gh api -X DELETE "repos/$GH_REPO/releases/assets/$weg"
dateien | node "$hier/.github/scripts/notes.mjs" - "$fassung" > "$ablage/notes.md"
gh api -X PATCH "repos/$GH_REPO/releases/$id" -F "body=@$ablage/notes.md" --jq '"\nDone. \(.name) contains:", (.assets[] | "  \(.name)"), "Draft: \(.draft)"'
case $fassung in *-*) art="-F prerelease=true -f make_latest=false" ;; *) art="-f make_latest=true" ;; esac
echo; echo "To publish:  gh api -X PATCH repos/$GH_REPO/releases/$id -F draft=false $art --jq .html_url"
