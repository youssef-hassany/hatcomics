// A small WebDriver client for the WebKit test window.
import fs from "node:fs"; import net from "node:net";
import { fileURLToPath } from "node:url";
export const WORK = process.env.STUDIO_TEST_WORK, HERE = fileURLToPath(new URL(".", import.meta.url)), REPO = fileURLToPath(new URL("../../../", import.meta.url)); for (const d of ["shots", "out"]) fs.mkdirSync(`${WORK}/${d}`, { recursive: true }); export const url = process.env.SITE ?? "http://localhost:3471";
const D = `http://127.0.0.1:${process.env.DRIVER ?? 4446}`; const EL = "element-6066-11e4-a52e-4f735466cecf";
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function start() {
  const call = async (method, path, body) => { const r = await fetch(D + path, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(60000) }); const j = await r.json(); if (j.value?.error) throw new Error(`${path.split("/").slice(3).join("/")}: ${j.value.error} ${String(j.value.message).slice(0, 300)}`); return j.value; };
  const s = await call("POST", "/session", { capabilities: { alwaysMatch: { "webkitgtk:browserOptions": { binary: `${HERE}browser.py`, args: [] }, timeouts: { script: 30000, pageLoad: 90000, implicit: 0 } } } });
  const base = `/session/${s.sessionId}`; const post = (p, b = {}) => call("POST", base + p, b); const get = (p) => call("GET", base + p);
  const run = (fn, ...args) => post("/execute/sync", { script: `return (${fn}).apply(null, arguments)`, args });
  const runAsync = (fn, ...args) => post("/execute/async", { script: `const done = arguments[arguments.length - 1]; (${fn}).apply(null, [...arguments].slice(0, -1)).then(done, (e) => done("ERR " + e))`, args });
  const find = async (xpath) => (await post("/elements", { using: "xpath", value: xpath })).map((e) => e[EL]);
  const button = async (name, { starts = false, within = "" } = {}) => { const q = name.includes('"') ? `'${name}'` : `"${name}"`; const t = starts ? `starts-with(@aria-label,${q}) or starts-with(normalize-space(.),${q})` : `@aria-label=${q} or normalize-space(.)=${q}`; for (const id of await find(`${within}//button[${t}] | ${within}//a[${t}] | ${within}//*[@role="button"][${t}]`)) { if (await get(`/element/${id}/displayed`)) return id; } return null; };
  // Real input goes through the compositor.
  const sock = net.connect(4447, "127.0.0.1"); let line = Promise.resolve();
  const send = (list) => (line = line.then(() => new Promise((ok, no) => { sock.once("data", (d) => (String(d).includes("error") ? no(new Error(String(d))) : ok())); sock.write(JSON.stringify(list) + "\n"); })));
  let off = [0, 0]; const X = (x) => x + off[0], Y = (y) => y + off[1]; const pause = (ms) => ({ do: "wait", ms });
  const between = (a, b, n) => Array.from({ length: n }, (_, i) => [a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n]);
  const calibrate = async () => { await run(() => { window.__at = null; addEventListener("pointermove", (e) => { window.__at = [e.clientX, e.clientY]; }, true); }); for (let i = 0; i < 20; i++) { await send([{ do: "move", x: 740 + (i % 3), y: 640 }, pause(60)]); const at = await run(() => window.__at); if (at) { await send([{ do: "move", x: 750, y: 650 }, pause(80)]); const b = await run(() => window.__at); off = [750 - b[0], 650 - b[1]]; await run(() => { window.__keys = 0; addEventListener("keydown", () => window.__keys++, true); }); for (let k = 0; k < 40; k++) { await send([{ do: "key", sym: 0xffe1, on: true }, pause(30), { do: "key", sym: 0xffe1, on: false }, pause(90)]); if ((await run(() => window.__keys)) > 1) break; } if (process.env.HAT_FINGER) { await run(() => { window.__taps = 0; addEventListener("touchstart", () => window.__taps++, true); }); for (let k = 0; k < 40; k++) { await send([{ do: "down", x: off[0] + 3, y: off[1] + 300 }, pause(40), { do: "up" }, pause(120)]); if ((await run(() => window.__taps)) > 1) return off; } throw new Error("no touch"); } return off; } await wait(150); } throw new Error("the window doesn't answer"); };
  const mouse = {
    move: (x, y) => send([{ do: "move", x: X(x), y: Y(y) }, pause(30)]),
    click: (x, y) => send([{ do: "move", x: X(x), y: Y(y) }, pause(40), { do: "button", on: true }, pause(40), { do: "button", on: false }, pause(40)]),
    right: (x, y) => send([{ do: "move", x: X(x), y: Y(y) }, pause(40), { do: "button", button: 273, on: true }, pause(40), { do: "button", button: 273, on: false }, pause(40)]),
    dbl: (x, y) => send([{ do: "move", x: X(x), y: Y(y) }, pause(40), ...[0, 1].flatMap(() => [{ do: "button", on: true }, pause(30), { do: "button", on: false }, pause(60)])]),
    drag: (pts, n = 10) => send([{ do: "move", x: X(pts[0][0]), y: Y(pts[0][1]) }, pause(40), { do: "button", on: true }, pause(30), ...pts.slice(1).flatMap((p, i) => between(pts[i], p, n).flatMap(([x, y]) => [{ do: "move", x: X(x), y: Y(y) }, pause(9)])), pause(40), { do: "button", on: false }, pause(60)]),
    wheel: (steps) => send([{ do: "wheel", steps }, pause(40)]),
  };
  const finger = {
    tap: (x, y) => send([{ do: "down", x: X(x), y: Y(y) }, pause(50), { do: "up" }, pause(30)]),
    dbl: (x, y) => send([0, 1].flatMap(() => [{ do: "down", x: X(x), y: Y(y) }, pause(40), { do: "up" }, pause(70)])),
    hold: (x, y, ms = 800) => send([{ do: "down", x: X(x), y: Y(y) }, pause(ms), { do: "up" }, pause(30)]),
    drag: (pts, n = 10) => send([{ do: "down", x: X(pts[0][0]), y: Y(pts[0][1]) }, pause(30), ...pts.slice(1).flatMap((p, i) => between(pts[i], p, n).flatMap(([x, y]) => [{ do: "drag", x: X(x), y: Y(y) }, pause(12)])), pause(40), { do: "up" }, pause(60)]),
    pinch: (a, b, a2, b2, n = 10) => { const p = between(a, a2, n), q = between(b, b2, n); return send([{ do: "down", id: 0, x: X(a[0]), y: Y(a[1]) }, pause(70), { do: "down", id: 1, x: X(b[0]), y: Y(b[1]) }, pause(30), ...p.flatMap((_, i) => [{ do: "drag", id: 0, x: X(p[i][0]), y: Y(p[i][1]) }, { do: "drag", id: 1, x: X(q[i][0]), y: Y(q[i][1]) }, pause(14)]), { do: "up", id: 0 }, pause(20), { do: "up", id: 1 }, pause(60)]); },
  };
  const SYM = { Escape: 0xff1b, Enter: 0xff0d, Tab: 0xff09, Backspace: 0xff08, Delete: 0xffff, Left: 0xff51, Up: 0xff52, Right: 0xff53, Down: 0xff54, Control: 0xffe3, Shift: 0xffe1, Alt: 0xffe9, " ": 0x20 };
  const sym = (k) => SYM[k] ?? (k.codePointAt(0) < 256 ? k.codePointAt(0) : 0x1000000 + k.codePointAt(0));
  const key = (combo) => { const k = combo.split("+"); return send([...k.flatMap((v) => [{ do: "key", sym: sym(v), on: true }, pause(12)]), ...[...k].reverse().flatMap((v) => [{ do: "key", sym: sym(v), on: false }, pause(12)]), pause(20)]); };
  const type = (text) => send([...text].flatMap((c) => [{ do: "key", sym: sym(c), on: true }, pause(8), { do: "key", sym: sym(c), on: false }, pause(8)]));
  const spot = (id) => run((el) => { const stay = el.closest("[data-stage-ui],aside,header"); let r = el.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth || (!stay && r.top < 80)) { el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }); r = el.getBoundingClientRect(); } return [r.x + r.width / 2, r.y + r.height / 2]; }, { [EL]: id });
  const click = async (name, o) => { const id = await button(name, o); if (!id) throw new Error(`no button "${name}"`); let at = await spot(id); for (let i = 0; i < 20; i++) { await wait(90); const next = await spot(id); const same = Math.hypot(next[0] - at[0], next[1] - at[1]) < 0.5; at = next; if (same) break; } await (o?.touch ? finger.tap(...at) : mouse.click(...at)); await wait(120); };
  const shot = async (name) => fs.writeFileSync(`${WORK}/shots/${name}.png`, Buffer.from(await get("/screenshot"), "base64"));
  const until = async (fn, what, ms = 40000, ...args) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await run(fn, ...args).catch(() => null); if (v) return v; await wait(200); } throw new Error(`waited for ${what}`); };
  const go = async (path) => { await post("/url", { url: url + path }); };
  const watch = () => run(() => { if (window.__logs) return; window.__logs = []; addEventListener("error", (e) => window.__logs.push(`ERROR ${e.message} ${e.filename?.split("/").pop()}:${e.lineno}`)); addEventListener("unhandledrejection", (e) => window.__logs.push(`REJECTED ${e.reason?.message ?? e.reason}`)); const old = console.error; console.error = (...a) => { window.__logs.push(`console.error ${a.map((x) => String(x?.message ?? x)).join(" ").slice(0, 300)}`); old(...a); }; });
  const logs = () => run(() => window.__logs ?? ["not watching"]);
  const saved = () => runAsync(() => new Promise((ok, no) => { const r = indexedDB.open("hatcomics-studio"); r.onerror = () => no(r.error); r.onsuccess = () => { const q = r.result.transaction("comics").objectStore("comics").getAll(); q.onsuccess = () => { r.result.close(); ok(JSON.stringify(q.result.sort((a, b) => b.updated - a.updated)[0])); }; }; })).then((t) => JSON.parse(t));
  const settled = async () => { await wait(200); for (let i = 0; i < 60; i++) { if (await run(() => document.body.innerText.includes("Saved on this device"))) break; await wait(150); } return saved(); };
  const end = async () => { await Promise.race([call("DELETE", base).catch(() => {}), wait(4000)]); sock.destroy(); };
  return { run, runAsync, find, button, click, mouse, finger, key, type, calibrate, shot, until, go, watch, logs, saved, settled, end, post, get, base };
}
