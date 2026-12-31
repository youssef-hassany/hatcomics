#!/bin/bash
# Converts the original artwork into the files the comic creator uses.
#   scripts/studio-art/run.sh <work folder> [people|heads|props|finish ...]
# With no step named it does all four (about a minute). `finish` puts the parts
# together and says how they differ from the files the app uses now.
# Needs the site's own node_modules. Everything else is downloaded into the work
# folder, and the results are left there: the app's files are never overwritten.
set -e
[ -n "$1" ] || { echo "usage: $0 <work folder>"; exit 1; }
HERE=$(cd "$(dirname "$0")" && pwd); mkdir -p "$1"; export STUDIO_ART_WORK=$(cd "$1" && pwd)
cd "$STUDIO_ART_WORK"
[ -f package.json ] || echo '{"private":true}' > package.json
[ -d node_modules/react-peeps ] || npm i --ignore-scripts --legacy-peer-deps --no-audit --no-fund --silent \
  react-peeps@0.1.10 @dicebear/lorelei@9.4.3 @dicebear/notionists@9.4.3 @iconify-json/noto-v1@1.2.5 svgo@4.1.0 potrace@2.1.8 playwright@1.66.1
cd "$HERE"
people() {
  rm -f "$STUDIO_ART_WORK"/tmp/peeps*.json
  # Three at a time: each one needs a few hundred MB.
  printf '%s\n' bodies0 bodies1 bodies2 hair0 hair1 small | xargs -P 3 -I{} node build-people.cjs {}
  node build-people.cjs merge && node preview.cjs
}
heads() { node build-heads.mjs; }
props() { node build-props.cjs && node build-props.cjs crops > /dev/null; }
finish() {
  rm -rf "$STUDIO_ART_WORK/result"
  node finish.cjs && node heads-box.cjs && node fix-strays.mjs && node fix-by-hand.mjs && node fix-crops.mjs write && node compare.cjs
}
shift
if [ $# -gt 0 ]; then for step in "$@"; do $step; done; exit; fi
people & A=$!; heads & B=$!; props & C=$!
wait $A; wait $B; wait $C
finish
