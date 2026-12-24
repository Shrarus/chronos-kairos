#!/bin/bash
# Fetches the signed app that was attached to the release by hand and checks it. For the case that the key is not on GitHub.
#   signed-app.sh TAG UNSIGNED.apk TOOLS          TOOLS is the folder with apksigner and aapt2
# It must carry the usual certificate (EXPECTED) and be the same app as the one just built: same name, same number, same web page.
# Exit code 0: Kairos-….apk is in the current folder. 3: none is attached. 1: something is wrong with it.
set -euo pipefail
marke=$1; roh=$2; tools=$3; apk=Kairos-${marke#v}.apk
gh release download "$marke" --pattern "$apk" --dir . --clobber 2> /dev/null || { echo "No $apk is attached to $marke"; exit 3; }
abdruck=$("$tools/apksigner" verify --print-certs "$apk" | sed -n 's/.*certificate SHA-256 digest: //p' | head -1); echo "Certificate: $abdruck"
[ -n "$abdruck" ] && [ "$abdruck" = "$(tr -d ': ' <<< "$EXPECTED" | tr A-F a-f)" ] || { echo "::error::$apk does not carry the usual certificate"; exit 1; }
kopf() { "$tools/aapt2" dump badging "$1" | sed -n 1p; }
[ "$(kopf "$apk")" = "$(kopf "$roh")" ] || { echo "::error::$apk is a different version: $(kopf "$apk")"; exit 1; }
# Name and checksum of each file of the web page inside the app
seite() { unzip -v "$1" 'assets/web/*' | awk '$8 ~ /^assets/ { print $7, $8 }' | sort; }
[ -n "$(seite "$roh")" ] && diff <(seite "$roh") <(seite "$apk") || { echo "::error::$apk contains a different web page than this source code"; exit 1; }
echo "$apk fits: $(seite "$apk" | wc -l) files of the web page are the same"
