#!/bin/bash
# Startet das installierte Programm zweimal unter Xvfb und prüft es. Läuft als gewöhnlicher Mensch, nicht als root:
#   linux.sh <name> <ordner für bilder> <befehl …>
# Der Sandkasten von Chromium bleibt an. Ob er wirklich greift, steht im Protokoll und entscheidet mit.
set -euo pipefail
hier=$(cd "$(dirname "$0")" && pwd); name=$1; bilder=$2; shift 2
port=${PORT:-9222}; schlecht=0; mkdir -p "$bilder"
[ "$(id -u)" != 0 ] || { echo "Nicht als root starten, dann fehlt der Sandkasten."; exit 1; }
nummer=$(mktemp); Xvfb -displayfd 3 -screen 0 1440x900x24 -nolisten tcp 3> "$nummer" > /dev/null 2>&1 & xvfb=$!; pid=
aufraeumen() { [ -z "$pid" ] || kill "$pid" 2>/dev/null || true; kill "$xvfb" 2>/dev/null || true; }
trap aufraeumen EXIT
for _ in $(seq 50); do [ -s "$nummer" ] && break; sleep 0.2; done
DISPLAY=:$(cat "$nummer"); export DISPLAY; echo "Bildschirm $DISPLAY, Port $port"

# Der Hauptprozess des Programms: der mit unserem Port, ohne die Hilfsprozesse von Chromium
programm() { local p; for p in $(pgrep -u "$(id -u)" -f -- "--remote-debugging-port=$port" || true); do tr '\0' ' ' < "/proc/$p/cmdline" 2>/dev/null | grep -q -- '--type=' || echo "$p"; done; }

for lauf in erster zweiter; do
  echo "::group::$name, $lauf Lauf"
  "$@" --remote-debugging-port="$port" > "$bilder/$name-$lauf.log" 2>&1 & pid=$!
  if ! node "$hier/fenster.mjs" "$port" "$bilder" "$name" $lauf; then schlecht=1; fi
  import -window root "$bilder/$name-$lauf-bildschirm.png" 2>/dev/null || echo "Kein Bild vom Bildschirm"

  # Jeder Prozess, der die Seite zeichnet, muss einen Filter für Systemaufrufe haben (Seccomp 2) und einen eigenen Namensraum
  n=0
  for p in $(pgrep -u "$(id -u)" -f -- '--type=renderer' || true); do
    filter=$(awk '/^Seccomp:/{print $2}' "/proc/$p/status"); raum=$(readlink "/proc/$p/ns/pid" 2>/dev/null || echo gesperrt)
    echo "Renderer $p: Seccomp $filter, Namensraum $raum, eigener $(readlink /proc/$$/ns/pid)"
    if [ "$filter" = 2 ] && [ "$raum" != "$(readlink /proc/$$/ns/pid)" ]; then n=$((n + 1)); fi
  done
  if [ $n -gt 0 ]; then echo "ok      Sandkasten an"; else echo "::error::$name: Der Sandkasten ist aus"; schlecht=1; fi
  if pgrep -u "$(id -u)" -f -- '--no-sandbox' > /dev/null; then echo "::error::$name: läuft mit --no-sandbox"; schlecht=1; fi

  # Wie ein Klick auf Schließen, nicht wie ein Absturz. Beim AppImage ist der gestartete Prozess nur der Auspacker, darum das Programm selbst suchen.
  mapfile -t haupt < <(programm); echo "Beenden: ${haupt[*]}"; [ ${#haupt[@]} = 0 ] || kill -TERM "${haupt[@]}"
  for _ in $(seq 60); do [ -n "$(programm)" ] || break; sleep 0.25; done
  mapfile -t rest < <(programm); [ ${#rest[@]} = 0 ] || { echo "::error::$name: schließt sich nicht"; schlecht=1; kill -9 "${rest[@]}" || true; }
  wait "$pid" 2>/dev/null || true; pid=; sleep 1
  echo "--- Ausgabe des Programms"; grep -v "dbus\|gpu\|GPU\|vaInitialize\|libva\|gl_surface\|viz_main\|appimage_extracted\|^File exists and" "$bilder/$name-$lauf.log" | head -30 || true
  echo "::endgroup::"
done
exit $schlecht
