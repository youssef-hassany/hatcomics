#!/usr/bin/python3 -I
# A bare WebKit window for tests: throwaway profile, only localhost and the site's sign-in service reachable.
import gi, os
gi.require_version("Gtk", "3.0"); gi.require_version("WebKit2", "4.1")
from gi.repository import Gtk, WebKit2
W, H = (int(n) for n in os.environ.get("HAT_SIZE", "1366x768").split("x"))
kept = os.environ.get("HAT_PROFILE")  # a folder of its own in the scratchpad, or nothing is kept
ctx = WebKit2.WebContext.new_with_website_data_manager(WebKit2.WebsiteDataManager(base_data_directory=kept + "/data", base_cache_directory=kept + "/cache")) if kept else WebKit2.WebContext.new_ephemeral()
ctx.get_website_data_manager().set_network_proxy_settings(WebKit2.NetworkProxyMode.CUSTOM, WebKit2.NetworkProxySettings.new("http://127.0.0.1:9", ["localhost", "*.accounts.dev"]))
ctx.set_automation_allowed(True)
def create(session):
    ucm = WebKit2.UserContentManager()
    if os.environ.get("HAT_TOUCH"):
        ucm.add_script(WebKit2.UserScript.new("const mm = window.matchMedia.bind(window); window.matchMedia = (q) => { const m = mm(q); return /pointer: ?coarse/.test(q) ? new Proxy(m, { get: (t, k) => k === 'matches' ? true : typeof t[k] === 'function' ? t[k].bind(t) : t[k] }) : m; };", WebKit2.UserContentInjectedFrames.TOP_FRAME, WebKit2.UserScriptInjectionTime.START, None, None))
    view = WebKit2.WebView(web_context=ctx, is_controlled_by_automation=True, user_content_manager=ucm)
    s = view.get_settings(); s.set_enable_write_console_messages_to_stdout(True)
    if os.environ.get("HAT_UA"): s.set_user_agent(os.environ["HAT_UA"])
    view.connect("context-menu", lambda *_: True)
    win = Gtk.Window(); win.set_decorated(False); win.set_default_size(W, H); win.add(view); win.connect("destroy", Gtk.main_quit); view.connect("close", lambda *_: win.destroy()); win.show_all()
    return view
def started(_, session):
    info = WebKit2.ApplicationInfo(); info.set_name("hat-test"); info.set_version(1, 0, 0)
    session.set_application_info(info); session.connect("create-web-view", create)
ctx.connect("automation-started", started)
Gtk.main()
