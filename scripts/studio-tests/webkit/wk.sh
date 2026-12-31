#!/bin/bash
# One WebKit test with a driver of its own (display.sh must be running).
#   wk.sh <work folder> <test> [WIDTHxHEIGHT] [1 for touch]
[ -n "$2" ] || { echo "usage: $0 <work folder> <test> [WIDTHxHEIGHT] [1 for touch]"; exit 1; }
HERE=$(cd "$(dirname "$0")" && pwd); mkdir -p "$1/logs"; export STUDIO_TEST_WORK=$(cd "$1" && pwd); shift
LOG="$STUDIO_TEST_WORK/logs/driver-$1.log"; PORT=$((4500 + RANDOM % 400))
env -u DISPLAY WAYLAND_DISPLAY=wayland-hat GDK_BACKEND=wayland GTK_USE_PORTAL=0 GIO_USE_VFS=local GVFS_DISABLE_FUSE=1 GSETTINGS_BACKEND=memory NO_AT_BRIDGE=1 HAT_SIZE=${2:-1366x768} HAT_TOUCH=$3 HAT_UA="$HAT_UA" HAT_PROFILE="$HAT_PROFILE" setsid WebKitWebDriver --port=$PORT --host=127.0.0.1 > "$LOG" 2>&1 &
DRV=$!; sleep 0.7
HAT_FINGER=$3 DRIVER=$PORT timeout ${LIMIT:-100} node "$HERE/$1.mjs"; CODE=$?; echo "== $1 $2 $3: exit $CODE"
# The driver has a process group of its own: this ends it and the window it opened, nothing else.
kill -- -$DRV 2>/dev/null; wait $DRV 2>/dev/null
grep -iE "error|warning|crash" "$LOG" | grep -viE "dbus|a11y|clerk|libEGL|Gtk-WARNING|MESA" | sort | uniq -c | sort -rn | head -${LOG_MAX:-8} | cut -c1-260
exit $CODE
