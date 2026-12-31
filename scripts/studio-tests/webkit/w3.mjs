// Every drawer, tool box and settings panel, as WebKit draws them.
import { start, wait } from "./wk.mjs";
const w = await start(); const at = (x, y) => [524 + x * 0.33, 80 + y * 0.33];
try {
  await w.go("/studio/creator"); await w.watch(); await w.calibrate(); await wait(600);
  await w.click("Take one apart", { starts: true }); await w.until(() => document.querySelector("[role=application]"), "the editor"); await wait(3000); await w.shot("wk3-example");
  const p = (await w.settled()).pages[0]; let n = 0;
  for (const d of ["Pages", "Panels", "People", "Bubbles", "Sounds", "Places", "Drawings", "Effects", "Photos", "Mock-ups"]) { await w.click(d); await wait(1300); await w.shot(`wk3-${n++}`); }
  const types = ["character", "balloon", "text", "scene"]; for (const t of types) { const e = p.elements.find((x) => x.type === t && !(t === "text" && !x.effect)); if (!e) continue; await w.mouse.click(445, 300); await wait(250); await w.mouse.click(...at(e.x + e.width / 2, e.y + e.height * (t === "scene" ? 0.97 : 0.55))); await wait(600); await w.shot(`wk3-in-${t}`); }
  await w.mouse.click(445, 300); for (const k of ["d", "e", "b", "r"]) { await w.key(k); await wait(450); await w.shot(`wk3-tool-${k}`); } await w.key("v");
  await w.click("See it as data"); await wait(600); await w.shot("wk3-data"); await w.click("Keyboard shortcuts (?)"); await wait(600); await w.shot("wk3-keys"); await w.key("Escape");
  console.log("logs:", (await w.logs()).join("\n") || "none");
} catch (e) { console.log("FAILED", e.message); await w.shot("wk-failed").catch(() => {}); console.log((await w.logs().catch(() => [])).join("\n")); }
await w.end();
