#!/bin/bash
# Lädt alle Dateien eines Ordners an eine Fassung bei GitHub, die es schon gibt, auch an einen Entwurf, und prüft, ob jede vollständig angekommen ist.
#   hochladen.sh MARKE ORDNER       braucht gh mit Schreibrecht
# Eine nach der anderen und jede bis zu viermal. Was gleich schon dort liegt, bleibt, was anders ist, wird ersetzt. Ein zweiter Aufruf schadet nicht.
# Nur über die REST-Schnittstelle, denn „gh release upload“ braucht dazu noch eine zweite, die nicht überall offen ist.
set -euo pipefail
marke=$1; ordner=$2; repo=${GH_REPO:-Shrarus/chronos-kairos}; shopt -s nullglob; dateien=("$ordner"/*)
[ ${#dateien[@]} -gt 0 ] || { echo "::error::$ordner ist leer"; exit 1; }
# Eine eben angelegte Fassung steht manchmal erst nach ein paar Sekunden in der Liste
id=; for _ in 1 2 3 4 5; do id=$(gh api "repos/$repo/releases?per_page=100" --jq "[.[] | select(.tag_name == \"$marke\")][0].id // empty"); [ -z "$id" ] || break; sleep 3; done
[ -n "$id" ] || { echo "::error::Die Fassung $marke gibt es nicht"; exit 1; }
# Kennung, Größe und Prüfsumme dessen, was unter diesem Namen dort liegt
dort() { gh api "repos/$repo/releases/$id/assets?per_page=100" --jq ".[] | select(.name == \"$1\") | \"\(.id) \(if .state == \"uploaded\" then .size else 0 end) \(.digest // \"ohne\")\""; }
schlecht=0
for f in "${dateien[@]}"; do
  n=$(basename "$f"); g=$(stat -c %s "$f"); summe=sha256:$(sha256sum "$f" | cut -d' ' -f1); da=
  for versuch in 1 2 3 4; do
    alt='' groesse='' pruef=''; read -r alt groesse pruef < <(dort "$n") || true
    if [ "$groesse" = "$g" ] && { [ "$pruef" = "$summe" ] || [ "$pruef" = ohne ]; }; then da=1; break; fi
    if [ -n "$alt" ]; then gh api -X DELETE "repos/$repo/releases/assets/$alt" > /dev/null || true; fi
    [ "$versuch" = 1 ] || { echo "$n: noch einmal"; sleep $((versuch * 4)); }
    gh api -X POST -H "Content-Type: application/octet-stream" --input "$f" "https://uploads.github.com/repos/$repo/releases/$id/assets?name=$n" --jq '"        \(.name) \(.state)"' || true
  done
  [ -n "$da" ] || { read -r alt groesse pruef < <(dort "$n") || true; [ "$groesse" = "$g" ] && [ "$pruef" = "$summe" ] && da=1; }
  if [ -n "$da" ]; then echo "ok      $n, $g Bytes"; else echo "::error::$n ist nicht vollständig: hier $g Bytes, dort ${groesse:-keine}"; schlecht=1; fi
done
echo "${#dateien[@]} Dateien geprüft"; exit $schlecht
