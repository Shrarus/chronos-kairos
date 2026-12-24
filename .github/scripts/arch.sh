#!/bin/bash
# Runs as root in a fresh Arch Linux: installs the package the way someone with Arch or Garuda would, and starts it as an ordinary user.
#   arch.sh <folder with the package> <folder for pictures>
set -euo pipefail
hier=$(cd "$(dirname "$0")" && pwd)
pacman -Syu --noconfirm --needed xorg-server-xvfb imagemagick nodejs procps-ng ttf-dejavu > /tmp/pacman.log 2>&1 || { tail -40 /tmp/pacman.log; exit 1; }
paket=$(find "$1" -maxdepth 1 -name 'kairos-*.pkg.tar.zst' | head -1); echo "Package: $paket"
pacman -Qip "$paket"
pacman -U --noconfirm "$paket"
pacman -Qkk kairos || true
command -v kairos; ls -l "$(dirname "$(readlink -f "$(command -v kairos)")")/chrome-sandbox"
# If a library is missing, pacman does not mention it, but the program crashes
ldd "$(readlink -f "$(command -v kairos)")" | grep "not found" && { echo "::error::The package lacks dependencies"; exit 1; } || echo "ok    all libraries there"
useradd -m mensch; heim=$(getent passwd mensch | cut -d: -f6); install -d -o mensch "$2"
s=0; runuser -u mensch -- env HOME="$heim" FASSUNG="${FASSUNG:-}" GITHUB_ACTIONS="${GITHUB_ACTIONS:-}" bash "$hier/linux.sh" arch "$2" kairos || s=$?
pacman -R --noconfirm kairos; if command -v kairos; then echo "::error::Something is still there after uninstalling"; s=1; fi
[ -d "$heim/.config/ChronOS Kairos" ] && echo "ok    the plan stays after uninstalling"
chmod -R a+rwX "$2"; exit $s
