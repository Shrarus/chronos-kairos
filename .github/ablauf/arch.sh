#!/bin/bash
# Läuft in einem frischen Arch-Linux als root: installiert das Paket so, wie es jemand mit Arch oder Garuda täte, und startet es als gewöhnlicher Mensch.
#   arch.sh <ordner mit dem paket> <ordner für bilder>
set -euo pipefail
hier=$(cd "$(dirname "$0")" && pwd)
pacman -Syu --noconfirm --needed xorg-server-xvfb imagemagick nodejs procps-ng ttf-dejavu > /tmp/pacman.log 2>&1 || { tail -40 /tmp/pacman.log; exit 1; }
paket=$(find "$1" -maxdepth 1 -name 'kairos-*.pkg.tar.zst' | head -1); echo "Paket: $paket"
pacman -Qip "$paket"
pacman -U --noconfirm "$paket"
pacman -Qkk kairos || true
command -v kairos; ls -l "$(dirname "$(readlink -f "$(command -v kairos)")")/chrome-sandbox"
# Fehlt eine Bibliothek, nennt pacman sie nicht, das Programm aber stürzt ab
ldd "$(readlink -f "$(command -v kairos)")" | grep "not found" && { echo "::error::Dem Paket fehlen Abhängigkeiten"; exit 1; } || echo "ok      alle Bibliotheken da"
useradd -m mensch; heim=$(getent passwd mensch | cut -d: -f6); install -d -o mensch "$2"
s=0; runuser -u mensch -- env HOME="$heim" FASSUNG="${FASSUNG:-}" GITHUB_ACTIONS="${GITHUB_ACTIONS:-}" bash "$hier/linux.sh" arch "$2" kairos || s=$?
pacman -R --noconfirm kairos; if command -v kairos; then echo "::error::Nach dem Entfernen ist noch etwas da"; s=1; fi
[ -d "$heim/.config/ChronOS Kairos" ] && echo "ok      der Plan bleibt nach dem Entfernen liegen"
chmod -R a+rwX "$2"; exit $s
