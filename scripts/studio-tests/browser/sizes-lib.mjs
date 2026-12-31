// One editor per window size given: library, settings and drawing tools must leave the page usable.
import { start } from "./lib.mjs"; import { example } from "./undo-lib.mjs";
export async function check(name, width, height, touch) {
  const { page, shot, end } = await start({ width, height, hasTouch: touch });
  await example(page);
  const stage = async (w) => { await page.waitForTimeout(350); const r = await page.evaluate(() => { const b = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); }; const tools = [...document.querySelectorAll('[aria-label="Drawing tools"] button')].map((x) => x.getBoundingClientRect()); const m = document.querySelector("main").getBoundingClientRect(); return { stage: b("[role=application]"), library: b("section[aria-label]"), side: b("aside"), toolsInside: tools.every((t) => t.left >= m.left - 1 && t.right <= m.right + 1), sideways: document.documentElement.scrollWidth - innerWidth }; }); const zoom = await page.getByRole("button", { name: /Show the whole page/ }).textContent().catch(() => "-"); console.log(name, w.padEnd(18), "stage", r.stage.join(","), "| library", r.library?.join(",") ?? "-", "| settings", r.side?.join(",") ?? "-", "| tools inside:", r.toolsInside, "| sideways:", r.sideways, "|", zoom); };
  await stage("opened"); await shot(`${name}-1`);
  await page.getByRole("navigation", { name: "Library" }).getByRole("button", { name: "People" }).click(); await stage("people"); await shot(`${name}-2`);
  const b = await page.evaluate(() => { const r = document.querySelector("[role=application]").getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
  const edit = page.getByRole("button", { name: /Edit what|^More$/ }).first();
  if (await page.getByRole("button", { name: /Edit what/ }).isVisible()) await page.getByRole("button", { name: /Edit what/ }).click(); else { await page.getByRole("button", { name: "More" }).first().click(); await page.getByRole("menuitem", { name: /Page settings|Change/ }).click(); }
  await stage("settings"); await shot(`${name}-3`);
  await page.getByRole("button", { name: "Hide this side" }).click(); await page.getByRole("toolbar", { name: "Drawing tools" }).getByRole("button", { name: "Draw", exact: true }).click(); await stage("drawing"); await shot(`${name}-4`);
  await end();
}
