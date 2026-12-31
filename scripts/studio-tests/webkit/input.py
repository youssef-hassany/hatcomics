#!/usr/bin/python3 -I
# Real mouse, touch and keyboard input for my own headless compositor. One JSON command per line on 127.0.0.1:4447.
import gi, json, socketserver, sys, time
gi.require_version("Gio", "2.0")
from gi.repository import Gio, GLib
bus = Gio.bus_get_sync(Gio.BusType.SESSION, None)
def proxy(name, path, iface): return Gio.DBusProxy.new_sync(bus, Gio.DBusProxyFlags.NONE, None, name, path, iface, None)
for _ in range(50):
    try:
        rd = proxy("org.gnome.Mutter.RemoteDesktop", "/org/gnome/Mutter/RemoteDesktop", "org.gnome.Mutter.RemoteDesktop"); path = rd.CreateSession(); break
    except Exception as e: err = e; time.sleep(0.2)
else: sys.exit(f"no remote desktop: {err}")
ses = proxy("org.gnome.Mutter.RemoteDesktop", path, "org.gnome.Mutter.RemoteDesktop.Session"); sid = ses.get_cached_property("SessionId").unpack()
stream = ""
try:
    sc = proxy("org.gnome.Mutter.ScreenCast", "/org/gnome/Mutter/ScreenCast", "org.gnome.Mutter.ScreenCast")
    cp = sc.CreateSession("(a{sv})", {"remote-desktop-session-id": GLib.Variant("s", sid)})
    cast = proxy("org.gnome.Mutter.ScreenCast", cp, "org.gnome.Mutter.ScreenCast.Session"); stream = cast.RecordMonitor("(sa{sv})", "", {})
except Exception as e: print("no stream:", e, flush=True)
ses.Start(); print("ready", stream, flush=True)
def do(c):
    k = c["do"]
    if k == "move": ses.NotifyPointerMotionAbsolute("(sdd)", stream, c["x"], c["y"])
    elif k == "button": ses.NotifyPointerButton("(ib)", c.get("button", 272), c["on"])
    elif k == "wheel": ses.NotifyPointerAxisDiscrete("(ui)", 0, c["steps"])
    elif k == "down": ses.NotifyTouchDown("(sudd)", stream, c.get("id", 0), c["x"], c["y"])
    elif k == "drag": ses.NotifyTouchMotion("(sudd)", stream, c.get("id", 0), c["x"], c["y"])
    elif k == "up": ses.NotifyTouchUp("(u)", c.get("id", 0))
    elif k == "key": ses.NotifyKeyboardKeysym("(ub)", c["sym"], c["on"])
    elif k == "wait": time.sleep(c["ms"] / 1000)
class H(socketserver.StreamRequestHandler):
    def handle(self):
        for line in self.rfile:
            try:
                for c in json.loads(line): do(c)
                self.wfile.write(b'"ok"\n')
            except Exception as e: self.wfile.write((json.dumps({"error": str(e)[:300]}) + "\n").encode())
class T(socketserver.ThreadingTCPServer): allow_reuse_address = True; daemon_threads = True
T(("127.0.0.1", 4447), H).serve_forever()
