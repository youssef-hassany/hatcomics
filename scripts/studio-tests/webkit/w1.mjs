import { start, wait } from "./wk.mjs";
const w = await start(); const t0 = Date.now(); const step = (m) => console.log(`${String(Date.now() - t0).padStart(6)} ms  ${m}`);
try {
  await w.go("/studio/creator"); await w.watch(); console.log("window at", (await w.calibrate()).map(Math.round).join(",")); step("loaded " + (await w.run(() => navigator.userAgent)));
  await w.until(() => { const f = [...document.querySelectorAll("form")].find((x) => x.textContent.includes("Start a new comic")); return f && !f.closest("[inert]") && !f.inert; }, "the form"); await wait(400); await w.shot("wk-start"); step("form ready");
  await w.click("Start"); await w.until(() => document.querySelector("[role=application]"), "the editor"); await wait(2500); await w.shot("wk-editor"); step("editor open at " + (await w.run(() => location.pathname.replace(/[^/]+$/, "…"))));
  console.log("logs:", (await w.logs()).join("\n") || "none");
} catch (e) { console.log("FAILED", e.message); await w.shot("wk-failed").catch(() => {}); console.log((await w.logs().catch(() => [])).join("\n")); }
await w.end();
