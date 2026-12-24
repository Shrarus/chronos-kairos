#!/bin/bash
# Richtet einen Emulator ein, installiert die App und prüft sie mit geraet.mjs. Gedacht für die Rechner von GitHub, läuft aber überall, wo es KVM und das Android SDK gibt.
#   emulator.sh <apk, unterschrieben> <ordner für bilder> [api, sonst 36]
set -euo pipefail
hier=$(cd "$(dirname "$0")" && pwd); apk=$1; bilder=$2; api=${3:-36}
sdk=${ANDROID_HOME:?ANDROID_HOME fehlt}; abbild="system-images;android-$api;google_apis;x86_64"
export PATH="$sdk/cmdline-tools/latest/bin:$sdk/platform-tools:$sdk/emulator:$PATH"
mkdir -p "$bilder"; [ -w /dev/kvm ] || { echo "::error::Kein Zugriff auf /dev/kvm, ohne ist der Emulator unbrauchbar langsam"; exit 1; }

echo "::group::Emulator einrichten"
# Ohne Eingabe: Fehlt die Zustimmung zu einer Lizenz, bricht es ab, statt sie stillschweigend zu geben
sdkmanager --install emulator platform-tools "$abbild" < /dev/null | grep -v "^\[" || true
[ -d "$sdk/${abbild//;//}" ] || { echo "::error::$abbild fehlt"; exit 1; }
ANDROID_AVD_HOME=$(mktemp -d); export ANDROID_AVD_HOME
avdmanager create avd --name kairos --package "$abbild" --device pixel_6 < /dev/null
sed -i '/^hw.keyboard=/d' "$ANDROID_AVD_HOME/kairos.avd/config.ini"; echo hw.keyboard=no >> "$ANDROID_AVD_HOME/kairos.avd/config.ini"
fehlt=$(ldd "$sdk"/emulator/qemu/linux-x86_64/qemu-system-x86_64 | grep "not found" || true); [ -z "$fehlt" ] || { echo "::error::Dem Emulator fehlen Bibliotheken: $fehlt"; }
emulator -version | head -1 || true
echo "::endgroup::"

emulator -avd kairos -memory 4096 -cores 4 -partition-size 4096 -no-window -gpu swiftshader_indirect -no-snapshot -no-audio -no-boot-anim -no-metrics -camera-back none -camera-front none > "$bilder/emulator.log" 2>&1 & emu=$!
trap 'adb emu kill > /dev/null 2>&1 || true; sleep 2; kill $emu 2>/dev/null || true' EXIT
da=; for _ in $(seq 120); do
  kill -0 $emu 2>/dev/null || { echo "::error::Der Emulator ist ausgegangen"; tail -30 "$bilder/emulator.log"; exit 1; }
  if [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; then da=1; break; fi; sleep 3
done
[ -n "$da" ] || { echo "::error::Android startet nicht"; tail -30 "$bilder/emulator.log"; exit 1; }
for w in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $w 0; done
adb shell svc power stayon true; adb shell locksettings set-disabled true > /dev/null || true; adb shell wm dismiss-keyguard; adb shell input keyevent 3
adb shell settings put secure show_ime_with_hard_keyboard 1
sleep 15 # der Startbildschirm und die Dienste brauchen nach dem Hochfahren noch einen Moment

adb install -r "$apk"; adb logcat -c || true
s=0; node "$hier/geraet.mjs" "$bilder" || s=$?
adb logcat -d > "$bilder/logcat.txt" 2>/dev/null || true
if [ $s != 0 ]; then echo "::group::Letzte Zeilen der App im Protokoll"; grep -E "kairos|chromium|AndroidRuntime" "$bilder/logcat.txt" | tail -60 || true; echo "::endgroup::"; fi
exit $s
