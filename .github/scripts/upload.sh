#!/bin/bash
# Uploads all files of a folder to a release on GitHub that already exists, also to a draft, and checks whether each one has arrived in full.
#   upload.sh TAG FOLDER         needs gh with write access
# One after the other, and each one up to four times. What is already there and identical stays, what differs is replaced. Running it a second time does no harm.
# Only through the REST API, because “gh release upload” also needs a second one that is not open everywhere.
set -euo pipefail
marke=$1; ordner=$2; repo=${GH_REPO:-Shrarus/chronos-kairos}; shopt -s nullglob; dateien=("$ordner"/*)
[ ${#dateien[@]} -gt 0 ] || { echo "::error::$ordner is empty"; exit 1; }
# A release that was just created is sometimes in the list only after a few seconds
id=; for _ in 1 2 3 4 5; do id=$(gh api "repos/$repo/releases?per_page=100" --jq "[.[] | select(.tag_name == \"$marke\")][0].id // empty"); [ -z "$id" ] || break; sleep 3; done
[ -n "$id" ] || { echo "::error::There is no release $marke"; exit 1; }
# Id, size and checksum of what is there under this name
dort() { gh api "repos/$repo/releases/$id/assets?per_page=100" --jq ".[] | select(.name == \"$1\") | \"\(.id) \(if .state == \"uploaded\" then .size else 0 end) \(.digest // \"none\")\""; }
schlecht=0
for f in "${dateien[@]}"; do
  n=$(basename "$f"); g=$(stat -c %s "$f"); summe=sha256:$(sha256sum "$f" | cut -d' ' -f1); da=
  for versuch in 1 2 3 4; do
    alt='' groesse='' pruef=''; read -r alt groesse pruef < <(dort "$n") || true
    if [ "$groesse" = "$g" ] && { [ "$pruef" = "$summe" ] || [ "$pruef" = none ]; }; then da=1; break; fi
    if [ -n "$alt" ]; then gh api -X DELETE "repos/$repo/releases/assets/$alt" > /dev/null || true; fi
    [ "$versuch" = 1 ] || { echo "$n: once more"; sleep $((versuch * 4)); }
    gh api -X POST -H "Content-Type: application/octet-stream" --input "$f" "https://uploads.github.com/repos/$repo/releases/$id/assets?name=$n" --jq '"        \(.name) \(.state)"' || true
  done
  [ -n "$da" ] || { read -r alt groesse pruef < <(dort "$n") || true; [ "$groesse" = "$g" ] && [ "$pruef" = "$summe" ] && da=1; }
  if [ -n "$da" ]; then echo "ok    $n, $g bytes"; else echo "::error::$n is not complete: $g bytes here, ${groesse:-none} there"; schlecht=1; fi
done
echo "${#dateien[@]} files checked"; exit $schlecht
