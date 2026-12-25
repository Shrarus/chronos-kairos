#!/bin/bash
# Sets up an emulator, installs the app and checks it with device.mjs. Meant for GitHub's machines, but runs wherever there is KVM and the Android SDK.
#   emulator.sh <apk, signed> <folder for pictures>
# Without a graphics card the emulator crashes while drawing, depending on its version. If it goes down along the way, the check starts over with the next line of WEGE.
set -euo pipefail
hier=$(cd "$(dirname "$0")" && pwd); apk=$1; bilder=$2
WEGE=("36 -gpu lavapipe" "36 -gpu swiftshader_indirect -feature -Vulkan" "35 -gpu lavapipe" "34 -gpu swiftshader_indirect -feature -Vulkan")
sdk=${ANDROID_HOME:?ANDROID_HOME is missing}; export PATH="$sdk/cmdline-tools/latest/bin:$sdk/platform-tools:$sdk/emulator:$PATH"
mkdir -p "$bilder"; [ -w /dev/kvm ] || { echo "::error::No access to /dev/kvm, without it the emulator is too slow to use"; exit 1; }
emu=; ende() { [ -z "$emu" ] || { timeout 10 adb emu kill > /dev/null 2>&1 || true; sleep 2; kill -9 "$emu" 2> /dev/null || true; wait "$emu" 2> /dev/null || true; emu=; }; }
trap ende EXIT
g() { timeout 60 adb "$@"; }

# New images restart their services after “completed”, some more than once. Until the user is unlocked afterwards, Android knows no ordinary app: starting one fails with “does not exist”.
# Ready means: for half a minute the same services, they answer, and the user is unlocked. $1: how often in a row, $2: seconds at most
bereit() {
  local ruhig=0 wer='' alt=- bis=$((SECONDS + $2))
  while [ $SECONDS -lt $bis ]; do
    kill -0 "$emu" 2> /dev/null || return 1
    wer=$(timeout 10 adb shell 'pidof system_server; settings get global device_name > /dev/null && pm path android > /dev/null && am get-started-user-state 0' 2> /dev/null | tr -d '\r' | tr '\n' ' ') || wer=''
    if [[ $wer == *RUNNING_UNLOCKED* && $wer == "$alt" ]]; then ruhig=$((ruhig + 1)); [ $ruhig -lt "$1" ] || return 0; else [ $ruhig = 0 ] || echo "Android's services: '$alt', now '$wer'"; ruhig=0; fi
    alt=$wer; sleep 4
  done
  echo "Last answer of Android's services: '$wer'"; return 1
}
abstuerze() { timeout 40 adb logcat -b crash -d > "$bilder/crash-$nr$1.txt" 2> /dev/null || true; [ -s "$bilder/crash-$nr$1.txt" ] || rm -f "$bilder/crash-$nr$1.txt"; }

# 0: all good, 1: the app has errors, 3: the emulator went down
versuch() {
  local api=$1 ziel=$2; shift 2; local abbild="system-images;android-$api;google_apis;x86_64" log=$bilder/emulator-$nr.log da='' s=0
  # Without input: if a license has not been accepted, it aborts instead of accepting it silently
  sdkmanager --install emulator platform-tools "$abbild" < /dev/null > "$bilder/sdk-$nr.log" 2>&1 || true
  [ -d "$sdk/${abbild//;//}" ] || { echo "::error::$abbild is missing"; tail -5 "$bilder/sdk-$nr.log"; return 1; }
  cp "$sdk/${abbild//;//}/advancedFeatures.ini" "$bilder/features-$nr.txt" 2> /dev/null || true # what the image expects of the emulator, for when it goes down
  ANDROID_AVD_HOME=$(mktemp -d); export ANDROID_AVD_HOME
  avdmanager create avd --name kairos --package "$abbild" --device pixel_6 < /dev/null > /dev/null
  # The newest images fill the usual data partition themselves, then nothing can be installed any more. The file only grows as far as it is used.
  sed -i '/^hw.keyboard=/d; /^disk.dataPartition.size=/d' "$ANDROID_AVD_HOME/kairos.avd/config.ini"; printf 'hw.keyboard=no\ndisk.dataPartition.size=12G\n' >> "$ANDROID_AVD_HOME/kairos.avd/config.ini"
  emulator -avd kairos -memory "${speicher:-4096}" -cores 4 -no-window "$@" -no-snapshot -no-audio -no-boot-anim -no-metrics -camera-back none -camera-front none > "$log" 2>&1 & emu=$!
  for _ in $(seq 100); do
    kill -0 "$emu" 2> /dev/null || break
    if [ "$(timeout 10 adb shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ]; then da=1; break; fi; sleep 3
  done
  [ -n "$da" ] || { echo "Android does not start"; tail -15 "$log"; return 3; }
  bereit 8 300 || { echo "Android's services do not come up"; abstuerze -start; tail -40 "$bilder/crash-$nr-start.txt" 2> /dev/null || true; return 3; }
  for w in window_animation_scale transition_animation_scale animator_duration_scale; do g shell settings put global $w 0 || { echo "Android does not take settings"; abstuerze -start; return 3; }; done
  g shell svc power stayon true || true; g shell locksettings set-disabled true > /dev/null || true; g shell wm dismiss-keyguard || true; g shell input keyevent 3 || true
  g shell settings put secure show_ime_with_hard_keyboard 1 || true
  sleep 20 # after booting, the home screen and the services need a moment
  g install -r "$apk" || { echo "The app cannot be installed"; abstuerze -start; return 3; }
  bereit 3 120 || { echo "Android's services do not stay up"; abstuerze -start; tail -40 "$bilder/crash-$nr-start.txt" 2> /dev/null || true; return 3; }
  abstuerze -start; g logcat -c || true
  timeout "${frist:-1500}" node "$hier/device.mjs" "$ziel" || s=$?; [ $s != 124 ] || { echo "The check takes too long"; s=3; }
  timeout 40 adb logcat -d > "$bilder/logcat-$nr.txt" 2> /dev/null || true; abstuerze ''
  if ! kill -0 "$emu" 2> /dev/null; then echo "The emulator went down"; grep -v "^INFO.*\(boot\|Storing\)" "$log" | tail -15; return 3; fi
  if [ $s = 1 ]; then echo "::group::Last lines of the app in the log"; grep -iE "kairos|chromium|AndroidRuntime" "$bilder/logcat-$nr.txt" | tail -60 || true; echo "::endgroup::"; fi
  return $s
}

emulator -help-gpu 2> /dev/null | head -30 || true
ergebnis=; nr=0; for weg in "${WEGE[@]}"; do
  nr=$((nr + 1)); read -r api rest <<< "$weg"; read -ra angaben <<< "$rest"; echo; echo "##### Attempt $nr: Android API $weg"; s=0
  mkdir -p "$bilder/$nr"; versuch "$api" "$bilder/$nr" "${angaben[@]}" || s=$?
  ende; [ $s = 3 ] || ergebnis=$s; [ $nr -lt 2 ] || break
done
[ -n "$ergebnis" ] || { echo "::error::The emulator does not last in any of the ways tried"; exit 1; }

# Then also the latest Android there is as an image, with a newer WebView: first the version that is on phones (37.0), then its newest update (37.2).
# An error there is a warning and holds up no release, because images change without us doing anything. If an image goes down, it gets a second way: these images read
# the screen through a feature of the emulator (hasReadColorBufferDma) and crash without it, so there it is asked for by name.
exit "${ergebnis:-1}"
mapfile -t alle < <({ sdkmanager --list 2> /dev/null || true; } | grep -oE 'system-images;android-[0-9.]+;google_apis;x86_64' | cut -d';' -f2 | sed 's/^android-//' | sort -uV)
neue=(); if [ ${#alle[@]} -gt 0 ]; then
  for a in "${alle[@]}"; do [ "${a%%.*}" != "${alle[-1]%%.*}" ] || { neue=("$a"); break; }; done; [ "${neue[0]}" = "${alle[-1]}" ] || neue+=("${alle[-1]}")
fi
echo; echo "Latest images: ${neue[*]}"; speicher=6144; frist=900
for neu in "${neue[@]}"; do
  [ "${neu%%.*}" -gt "$api" ] || break
  for weg in "${angaben[*]}" "${angaben[*]} -feature GLDirectMem,HasSharedSlotsHostMemoryAllocator"; do
    [ $SECONDS -lt 1600 ] || { echo "No time left for Android API $neu"; break 2; } # the step has 55 minutes, the extra runs must not exceed them
    read -ra wege <<< "$weg"; nr=$((nr + 1)); echo "##### Extra: Android API $neu $weg"; s=0; versuch "$neu" "$bilder/latest" "${wege[@]}" || s=$?; ende
    [ $s != 0 ] || break 2; echo "::warning::Not everything passed with Android API $neu (result $s), see the log"; [ $s = 3 ] || break 2
  done
done
exit "$ergebnis"
