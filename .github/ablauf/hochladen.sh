#!/bin/bash
# Lädt alle Dateien eines Ordners an eine Fassung bei GitHub, die es schon gibt, und prüft, ob jede vollständig angekommen ist.
#   hochladen.sh MARKE ORDNER
# Eine nach der anderen und jede bis zu viermal. Ein zweiter Aufruf ersetzt, was schon da ist, und schadet nicht.
set -euo pipefail
marke=$1; ordner=$2; shopt -s nullglob; dateien=("$ordner"/*)
[ ${#dateien[@]} -gt 0 ] || { echo "::error::$ordner ist leer"; exit 1; }
for f in "${dateien[@]}"; do
  for versuch in 1 2 3 4; do
    if gh release upload "$marke" "$f" --clobber; then break; fi
    [ "$versuch" -lt 4 ] || { echo "::error::$(basename "$f") kommt nicht an"; exit 1; }
    echo "$(basename "$f"): Versuch $versuch misslungen, gleich noch einmal"; sleep $((versuch * 5))
  done
done
# GitHub nennt Größe und Prüfsumme dessen, was dort liegt
gh release view "$marke" --json assets --jq '.assets[] | "\(.name) \(.size) \(.digest // "")"' > "${TMPDIR:-/tmp}/liegt-dort.$$"
schlecht=0
for f in "${dateien[@]}"; do
  n=$(basename "$f"); g=$(stat -c %s "$f"); read -r dort summe < <(awk -v n="$n" '$1 == n { print $2, $3 }' "${TMPDIR:-/tmp}/liegt-dort.$$") || true
  if [ "${dort:-}" != "$g" ] || { [ -n "${summe:-}" ] && [ "$summe" != "sha256:$(sha256sum "$f" | cut -d' ' -f1)" ]; }; then echo "::error::$n ist nicht vollständig: hier $g, dort ${dort:-nichts}"; schlecht=1
  else echo "ok      $n, $g Bytes${summe:+, Prüfsumme gleich}"; fi
done
rm -f "${TMPDIR:-/tmp}/liegt-dort.$$"; echo "${#dateien[@]} Dateien geprüft"; exit $schlecht
