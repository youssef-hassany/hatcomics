#!/bin/bash
# Runs browser tests of the comic creator, two at a time.
#   scripts/studio-tests/run.sh <work folder> [test ...]       (no names: all of them)
#   scripts/studio-tests/run.sh <work folder> stress           (random editing, needs no server)
# The site must be running; SITE says where (default http://localhost:3000).
[ -n "$1" ] || { sed -n 2,5p "$0"; exit 1; }
HERE=$(cd "$(dirname "$0")" && pwd); mkdir -p "$1/logs"; export STUDIO_TEST_WORK=$(cd "$1" && pwd); shift
export SITE=${SITE:-http://localhost:3000}
cd "$STUDIO_TEST_WORK"
[ -f package.json ] || echo '{"private":true}' > package.json
if [ ! -d node_modules/playwright ]; then
  npm i --no-audit --no-fund --silent playwright@1.66.1 esbuild@0.28.2 && npx playwright install chromium firefox || exit 1
fi
if [ "$1" = stress ]; then
  node "$HERE/stress/run.mjs" a & A=$!; node "$HERE/stress/run.mjs" b & B=$!
  wait $A; X=$?; wait $B; exit $((X + $?))
fi
# A development server builds a page the first time it's opened, and tests don't wait that long.
for page in studio/creator studio/creator/x studio/reader studio; do
  curl -s -o /dev/null --max-time 120 "$SITE/$page" || { echo "No answer from $SITE/$page. Is the site running?"; exit 1; }
done
cd "$HERE/browser"
one() {
  A=$(date +%s); timeout 90 node "$1.mjs" > "$STUDIO_TEST_WORK/logs/$1.log" 2>&1; C=$?
  # One echo, so two tests that end together don't mix their lines.
  echo "== $1: exit $C in $(($(date +%s) - A))s
$(grep -v "Skipping auto-scroll" "$STUDIO_TEST_WORK/logs/$1.log" | head -${LINES_MAX:-40} | cut -c1-400)"
  [ $C = 0 ] || echo "$1" >> "$STUDIO_TEST_WORK/logs/failed"
}
export -f one; rm -f "$STUDIO_TEST_WORK/logs/failed"
if [ $# -eq 0 ]; then
  # export1 first: reopen, behind and notfound open the files it makes.
  one export1
  set -- $(ls *.mjs | sed 's/\.mjs$//' | grep -vE "^export1$|(^|-)lib$")
fi
printf '%s\n' "$@" | xargs -P 2 -I{} bash -c 'one {}'
if [ -f "$STUDIO_TEST_WORK/logs/failed" ]; then echo "STOPPED EARLY: $(tr '\n' ' ' < "$STUDIO_TEST_WORK/logs/failed")"; exit 1; fi
