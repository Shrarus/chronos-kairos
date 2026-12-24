#!/bin/bash
# Richtet einen Emulator ein, installiert die App und prüft sie mit geraet.mjs. Gedacht für die Rechner von GitHub, läuft aber überall, wo es KVM und das Android SDK gibt.
#   emulator.sh <apk, unterschrieben> <ordner für bilder>
# Ohne Grafikkarte stürzt der Emulator je nach Fassung beim Zeichnen ab. Geht er unterwegs aus, beginnt die Prüfung mit der nächsten Zeile aus WEGE von vorn.
set -euo pipefail
hier=$(cd "$(dirname "$0")" && pwd); apk=$1; bilder=$2
WEGE=("36 -gpu lavapipe" "36 -gpu swiftshader_indirect -feature -Vulkan" "35 -gpu lavapipe" "34 -gpu swiftshader_indirect -feature -Vulkan")
sdk=${ANDROID_HOME:?ANDROID_HOME fehlt}; export PATH="$sdk/cmdline-tools/latest/bin:$sdk/platform-tools:$sdk/emulator:$PATH"
mkdir -p "$bilder"; [ -w /dev/kvm ] || { echo "::error::Kein Zugriff auf /dev/kvm, ohne ist der Emulator unbrauchbar langsam"; exit 1; }
emu=; ende() { [ -z "$emu" ] || { timeout 10 adb emu kill > /dev/null 2>&1 || true; sleep 2; kill -9 "$emu" 2> /dev/null || true; wait "$emu" 2> /dev/null || true; emu=; }; }
trap ende EXIT
g() { timeout 60 adb "$@"; }

# 0: alles gut, 1: die App hat Fehler, 3: der Emulator ist ausgegangen
versuch() {
  local api=$1 ziel=$2; shift 2; local abbild="system-images;android-$api;google_apis;x86_64" log=$bilder/emulator-$nr.log da='' s=0
  # Ohne Eingabe: Fehlt die Zustimmung zu einer Lizenz, bricht es ab, statt sie stillschweigend zu geben
  sdkmanager --install emulator platform-tools "$abbild" < /dev/null > "$bilder/sdk-$nr.log" 2>&1 || true
  [ -d "$sdk/${abbild//;//}" ] || { echo "::error::$abbild fehlt"; tail -5 "$bilder/sdk-$nr.log"; return 1; }
  ANDROID_AVD_HOME=$(mktemp -d); export ANDROID_AVD_HOME
  avdmanager create avd --name kairos --package "$abbild" --device pixel_6 < /dev/null > /dev/null
  sed -i '/^hw.keyboard=/d' "$ANDROID_AVD_HOME/kairos.avd/config.ini"; echo hw.keyboard=no >> "$ANDROID_AVD_HOME/kairos.avd/config.ini"
  emulator -avd kairos -memory "${speicher:-4096}" -cores 4 -no-window "$@" -no-snapshot -no-audio -no-boot-anim -no-metrics -camera-back none -camera-front none > "$log" 2>&1 & emu=$!
  for _ in $(seq 100); do
    kill -0 "$emu" 2> /dev/null || break
    if [ "$(timeout 10 adb shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ]; then da=1; break; fi; sleep 3
  done
  [ -n "$da" ] || { echo "Android startet nicht"; tail -15 "$log"; return 3; }
  # „Fertig“ heißt bei neuen Abbildern nicht immer, dass die Dienste schon oder noch da sind. Dreimal hintereinander müssen sie antworten.
  local ruhig=0; for _ in $(seq 60); do
    kill -0 "$emu" 2> /dev/null || break
    if timeout 10 adb shell 'settings get global device_name && pm path android' 2> /dev/null | grep -q '^package:'; then ruhig=$((ruhig + 1)); [ $ruhig -lt 3 ] || break; else ruhig=0; fi; sleep 4
  done
  [ $ruhig = 3 ] || { echo "Die Dienste von Android bleiben weg"; timeout 40 adb logcat -b crash -d 2> /dev/null | tail -40 || true; return 3; }
  for w in window_animation_scale transition_animation_scale animator_duration_scale; do g shell settings put global $w 0 || return 3; done
  g shell svc power stayon true || true; g shell locksettings set-disabled true > /dev/null || true; g shell wm dismiss-keyguard || true; g shell input keyevent 3 || true
  g shell settings put secure show_ime_with_hard_keyboard 1 || true
  sleep 20 # der Startbildschirm und die Dienste brauchen nach dem Hochfahren noch einen Moment
  g install -r "$apk" || return 3
  g logcat -c || true
  node "$hier/geraet.mjs" "$ziel" || s=$?
  timeout 40 adb logcat -d > "$bilder/logcat-$nr.txt" 2> /dev/null || true
  if ! kill -0 "$emu" 2> /dev/null; then echo "Der Emulator ist ausgegangen"; grep -v "^INFO.*\(boot\|Storing\)" "$log" | tail -15; return 3; fi
  if [ $s = 1 ]; then echo "::group::Letzte Zeilen der App im Protokoll"; grep -iE "kairos|chromium|AndroidRuntime" "$bilder/logcat-$nr.txt" | tail -60 || true; echo "::endgroup::"; fi
  return $s
}

emulator -help-gpu 2> /dev/null | head -30 || true
ergebnis=; nr=0; for weg in "${WEGE[@]}"; do
  nr=$((nr + 1)); read -r api rest <<< "$weg"; read -ra angaben <<< "$rest"; echo; echo "##### Versuch $nr: Android-API $weg"; s=0
  versuch "$api" "$bilder" "${angaben[@]}" || s=$?
  ende; [ $s = 3 ] || { ergebnis=$s; break; }
done
[ -n "$ergebnis" ] || { echo "::error::Der Emulator hält auf keinem der Wege durch"; exit 1; }

# Dazu das neueste Android, das es als Abbild gibt, mit neuerer WebView. Ein Fehler dort ist eine Warnung und hält keine Fassung auf, denn Abbilder ändern sich ohne unser Zutun.
mapfile -t neue < <({ sdkmanager --list 2> /dev/null || true; } | grep -oE 'system-images;android-[0-9.]+;google_apis;x86_64' | cut -d';' -f2 | sed 's/^android-//' | sort -uV | tail -2 | tac)
echo; echo "Neueste Abbilder: ${neue[*]}"; speicher=6144
for neu in "${neue[@]}"; do
  [ "${neu%%.*}" -gt "$api" ] && [ $SECONDS -lt 1200 ] || break # der Schritt hat 45 Minuten, der Zusatz soll sie nicht reißen
  nr=$((nr + 1)); echo "##### Zusatz: Android-API $neu"; s=0; versuch "$neu" "$bilder/neuestes" "${angaben[@]}" || s=$?; ende
  [ $s != 0 ] || break; echo "::warning::Mit Android-API $neu lief nicht alles durch (Ergebnis $s), siehe Protokoll"; [ $s = 3 ] || break
done
exit "$ergebnis"
