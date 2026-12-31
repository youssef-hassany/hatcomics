// Random gestures with every tool in the real editor, then a look at what was saved.
import { newComic, press, settled, start } from "./lib.mjs";
let seed = Number(process.argv[2] ?? 1); const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = (a) => a[Math.floor(r() * a.length)];
const { page, shot, end, logs } = await start();
await newComic(page, { title: "Monkey", rtl: r() < 0.5 });
const p = () => [540 + r() * 365, 95 + r() * 575];
const names = ["Two people talking", "Lost in thought", "Punch", "Running late", "Hero landing"];
for (let i = 0; i < 3; i++) { await page.mouse.click(...pick([[640, 180], [830, 180], [720, 370], [620, 570], [830, 570]])); await page.getByRole("button", { name: new RegExp("^" + pick(names)) }).click(); await page.waitForTimeout(500); }
const t0 = Date.now(); let n = 0; const trail = [];
const errors = () => logs.filter((l) => !/auto-scroll/.test(l)).length;
while (Date.now() - t0 < 22000) {
  const tool = pick(["v", "v", "v", "v", "d", "d", "e", "b", "t", "r", "o", "l", "a", "n", "c"]); trail.push(tool); n++;
  await page.keyboard.press("Escape"); await page.keyboard.press("Escape"); await page.keyboard.press(tool);
  const mods = ["v", "r", "o", "l"].includes(tool) ? [r() < 0.15 && "Shift", r() < 0.1 && "Alt"].filter(Boolean) : [];
  for (const m of mods) await page.keyboard.down(m);
  const a = p(); await page.mouse.move(...a);
  if (r() < 0.25 || ["b", "t"].includes(tool)) { await page.mouse.click(...a, r() < 0.15 && tool === "v" ? { clickCount: 2 } : {}); if (tool === "t" || r() < 0.1) { await page.keyboard.type(pick(["Hi!", "What is *that*?", "كلام"])); } }
  else { await page.mouse.down(); const steps = 1 + Math.floor(r() * 5); let q = a; for (let i = 0; i < steps; i++) { q = r() < 0.6 ? [q[0] + r() * 90 - 45, q[1] + r() * 90 - 45] : p(); await page.mouse.move(...q, { steps: 3 }); } if (r() < 0.05) await page.keyboard.press("Escape"); await page.mouse.up(); }
  for (const m of mods) await page.keyboard.up(m);
  if (r() < 0.12) { await page.keyboard.press("Escape"); await page.keyboard.press("v"); await page.mouse.click(...p()); await page.keyboard.press(pick(["Control+d", "Delete", "ArrowUp", "Control+g", "Control+z", "Control+z", "Control+Shift+z", "[", "]", "Control+["])); trail.push("+key"); }
  if (errors()) { console.log("error after", trail.slice(-6).join(" ")); break; }
}
await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
await shot("monkey-" + (process.argv[2] ?? 1));
const c = await settled(page);
const bad = [];
for (const pg of c.pages) { const ids = new Map(pg.elements.map((e) => [e.id, e])); if (ids.size !== pg.elements.length) bad.push("same id twice"); if (new Set(pg.elements.map((e) => e.index)).size !== pg.elements.length) bad.push("same place twice"); for (const e of pg.elements) { if (e.frameId && ids.get(e.frameId)?.type !== "panel") bad.push(`${e.type} in a missing panel`); if (e.speaker && !ids.has(e.speaker.elementId)) bad.push("speaker missing"); if (/null|NaN/.test(JSON.stringify([e.x, e.y, e.width, e.height, e.angle, e.points ?? 0]))) bad.push(`${e.type} has a broken number`); if (!e.width && !e.height) bad.push(`${e.type} has no size`); } }
const kinds = {}; for (const e of c.pages[0].elements) kinds[e.type] = (kinds[e.type] ?? 0) + 1;
console.log(`${n} gestures; now ${JSON.stringify(kinds)}; ${bad.length ? [...new Set(bad)].join(", ") : "all sound"}`);
await end();
