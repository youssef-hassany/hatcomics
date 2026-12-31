// The three public Studio pages in WebKit, top to bottom.
import { start, wait } from "./wk.mjs";
const w = await start(); const tag = process.env.HAT_FINGER ? "p" : "d";
try {
  for (const [name, path] of [["hub", "/studio"], ["start", "/studio/creator"], ["reader", "/studio/reader"]]) {
    await w.go(path); await w.watch(); await w.until(() => document.readyState === "complete" && document.fonts.status === "loaded", "the page"); await wait(900);
    const m = await w.run(() => { const el = document.scrollingElement; return { wide: el.scrollWidth - innerWidth, tall: el.scrollHeight, view: innerHeight, h1: document.querySelector("h1")?.innerText, broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.src).map((i) => i.src.slice(0, 80)) }; });
    const n = Math.min(4, Math.ceil(m.tall / m.view)); for (let i = 0; i < n; i++) { await w.run((y) => scrollTo(0, y), i * m.view); await wait(500); await w.shot(`wk7-${tag}-${name}-${i}`); }
    console.log(name, JSON.stringify(m), "shots", n, "logs:", (await w.logs()).join(" | ").slice(0, 300) || "none");
  }
} catch (e) { console.log("FAILED", e.message); await w.shot("wk-failed").catch(() => {}); console.log((await w.logs().catch(() => [])).join("\n")); }
await w.end();
