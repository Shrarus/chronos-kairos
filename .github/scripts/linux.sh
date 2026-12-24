#!/bin/bash
# Starts the installed program twice under Xvfb and checks it. Runs as an ordinary user, not as root:
#   linux.sh <name> <folder for pictures> <command …>
# Chromium's sandbox stays on. Whether it really works is in the log and counts toward the result.
set -euo pipefail
hier=$(cd "$(dirname "$0")" && pwd); name=$1; bilder=$2; shift 2
port=${PORT:-9222}; schlecht=0; mkdir -p "$bilder"
[ "$(id -u)" != 0 ] || { echo "Do not start this as root, the sandbox is missing then."; exit 1; }
nummer=$(mktemp); Xvfb -displayfd 3 -screen 0 1440x900x24 -nolisten tcp 3> "$nummer" > /dev/null 2>&1 & xvfb=$!; pid=
aufraeumen() { [ -z "$pid" ] || kill "$pid" 2>/dev/null || true; kill "$xvfb" 2>/dev/null || true; }
trap aufraeumen EXIT
for _ in $(seq 50); do [ -s "$nummer" ] && break; sleep 0.2; done
DISPLAY=:$(cat "$nummer"); export DISPLAY; echo "Screen $DISPLAY, port $port"

# The main process of the program: the one with our port, without Chromium's helper processes
programm() { local p; for p in $(pgrep -u "$(id -u)" -f -- "--remote-debugging-port=$port" || true); do tr '\0' ' ' < "/proc/$p/cmdline" 2>/dev/null | grep -q -- '--type=' || echo "$p"; done; }

for lauf in first second; do
  echo "::group::$name, $lauf run"
  "$@" --remote-debugging-port="$port" > "$bilder/$name-$lauf.log" 2>&1 & pid=$!
  if ! node "$hier/window.mjs" "$port" "$bilder" "$name" $lauf; then schlecht=1; fi
  import -window root "$bilder/$name-$lauf-screen.png" 2>/dev/null || echo "No picture of the screen"

  # Every process that draws the page must have a filter for system calls (Seccomp 2) and a namespace of its own
  n=0
  for p in $(pgrep -u "$(id -u)" -f -- '--type=renderer' || true); do
    filter=$(awk '/^Seccomp:/{print $2}' "/proc/$p/status"); raum=$(readlink "/proc/$p/ns/pid" 2>/dev/null || echo locked)
    echo "Renderer $p: Seccomp $filter, namespace $raum, ours $(readlink /proc/$$/ns/pid)"
    if [ "$filter" = 2 ] && [ "$raum" != "$(readlink /proc/$$/ns/pid)" ]; then n=$((n + 1)); fi
  done
  if [ $n -gt 0 ]; then echo "ok    sandbox on"; else echo "::error::$name: the sandbox is off"; schlecht=1; fi
  if pgrep -u "$(id -u)" -f -- '--no-sandbox' > /dev/null; then echo "::error::$name: runs with --no-sandbox"; schlecht=1; fi

  # Like a click on Close, not like a crash. With the AppImage the started process is only the unpacker, so look for the program itself.
  mapfile -t haupt < <(programm); echo "Quit: ${haupt[*]}"; [ ${#haupt[@]} = 0 ] || kill -TERM "${haupt[@]}"
  for _ in $(seq 60); do [ -n "$(programm)" ] || break; sleep 0.25; done
  mapfile -t rest < <(programm); [ ${#rest[@]} = 0 ] || { echo "::error::$name: does not close"; schlecht=1; kill -9 "${rest[@]}" || true; }
  wait "$pid" 2>/dev/null || true; pid=; sleep 1
  echo "--- Output of the program"; grep -v "dbus\|gpu\|GPU\|vaInitialize\|libva\|gl_surface\|viz_main\|appimage_extracted\|^File exists and" "$bilder/$name-$lauf.log" | head -30 || true
  echo "::endgroup::"
done
exit $schlecht
