#!/bin/bash
# Creates the key the Android app is signed with. You need this exactly once.
#   android/make-key.sh FOLDER        the folder is created new and lies outside of any repository
#
# Android accepts an update only if it carries the same key as the installed app. If the key gets lost, everyone has to uninstall the app,
# and with it the plan on it. If someone else gets it, they can slip in fake updates. So keep two copies in two places, neither of them public.
set -euo pipefail
ziel=${1:-}; repo=Shrarus/chronos-kairos; alias=kairos
[ -n "$ziel" ] || { echo "Usage: $0 FOLDER"; exit 2; }
command -v keytool > /dev/null || { echo "keytool is missing. It comes with Java, for example: sudo apt install default-jre-headless"; exit 1; }
[ ! -e "$ziel" ] || { echo "$ziel already exists. An existing key is never overwritten, choose a new folder."; exit 1; }
umask 077; mkdir -p "$ziel"; ziel=$(cd "$ziel" && pwd)
if git -C "$ziel" rev-parse --is-inside-work-tree > /dev/null 2>&1; then rmdir "$ziel"; echo "$ziel is inside a repository. The key must never end up there, choose a different folder."; exit 1; fi

# 32 random characters. Nobody has to remember them, they are in the password manager and on GitHub.
KAIROS_PASS=$(od -An -N64 -tx1 /dev/urandom | tr -d ' \n' | cut -c1-32); export KAIROS_PASS
# Valid for about 100 years. The certificate contains only the name of the app, because it is in every file and everyone can read it.
keytool -genkeypair -keystore "$ziel/kairos.p12" -storetype PKCS12 -storepass:env KAIROS_PASS -alias $alias -keyalg RSA -keysize 4096 -sigalg SHA256withRSA -validity 36500 -dname "CN=Kairos" 2> /dev/null
printf %s "$KAIROS_PASS" > "$ziel/password.txt"
base64 < "$ziel/kairos.p12" | tr -d '\n' > "$ziel/kairos.p12.base64"
abdruck=$(keytool -exportcert -keystore "$ziel/kairos.p12" -storepass:env KAIROS_PASS -alias $alias 2> /dev/null | sha256sum | cut -d' ' -f1); printf %s "$abdruck" > "$ziel/certificate.txt"

cat <<TEXT
Done, in $ziel:
  kairos.p12          the key (name inside: $alias)
  password.txt        its password
  kairos.p12.base64   the key as text, for GitHub
  certificate.txt     fingerprint of the certificate, may be public
                      $abdruck

1. Put kairos.p12 and password.txt into your password manager and also in a second place, for example on a USB stick in a drawer.
2. Sign the app of a release on this computer with android/add-apk.sh, see android/README.md.
   Or leave that to GitHub and store both there. Either in the browser at https://github.com/$repo/settings/secrets/actions
     Secret   ANDROID_KEYSTORE_B64    content of kairos.p12.base64
     Secret   ANDROID_KEYSTORE_PASS   content of password.txt
     Variable ANDROID_CERTIFICATE      content of certificate.txt
   or here, if gh is set up:
     gh secret set ANDROID_KEYSTORE_B64 --repo $repo < "$ziel/kairos.p12.base64"
     gh secret set ANDROID_KEYSTORE_PASS --repo $repo < "$ziel/password.txt"
     gh variable set ANDROID_CERTIFICATE --repo $repo < "$ziel/certificate.txt"
3. Check that you can open the copies from step 1. GitHub never shows a secret again, so you cannot get the key back from there.
4. Delete the folder if you do not need it for signing on this computer.
TEXT
