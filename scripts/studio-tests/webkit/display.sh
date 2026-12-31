#!/bin/bash
# A headless desktop of its own for the WebKit tests: nothing shows up on the real one.
# Leave it running in another terminal; Ctrl+C ends it.
export HAT_INPUT="$(cd "$(dirname "$0")" && pwd)/input.py"
export GIO_USE_VFS=local GVFS_DISABLE_FUSE=1 GSETTINGS_BACKEND=memory GTK_USE_PORTAL=0 NO_AT_BRIDGE=1
exec dbus-run-session -- bash -c 'env -u DISPLAY -u WAYLAND_DISPLAY mutter --headless --wayland --no-x11 --wayland-display=wayland-hat --virtual-monitor 1500x1300 & M=$!; trap "kill $M" EXIT; sleep 2; python3 -I "$HAT_INPUT"'
