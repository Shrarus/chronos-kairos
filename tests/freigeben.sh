#!/bin/sh
# Übernimmt fertige Dateien in die eingefrorene Kopie, damit andere damit bauen: tests/freigeben.sh js/ki.js css/mod-ki.css
cd "$(dirname "$0")/.." || exit 1
S="${STAND:-../kairos-stand}"
for f in "$@"; do mkdir -p "$S/$(dirname "$f")" && cp "$f" "$S/$f" && echo "frei: $f"; done
