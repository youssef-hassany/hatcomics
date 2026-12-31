// Leaving the editor frees its pictures; coming back draws everything again.
import { start, url, press, saved } from "./lib.mjs";
const { page, shot, end } = await start();
// Count canvas memory still held by the page.
await page.addInitScript(() => {
  const made = []; window.__made = made; const old = document.createElement.bind(document);
  document.createElement = (n, o) => { const el = old(n, o); if (String(n).toLowerCase() === "canvas") made.push(new WeakRef(el)); return el; };
});
const held = () => page.evaluate(() => { let px = 0, n = 0; for (const r of window.__made) { const c = r.deref(); if (c && c.width * c.height > 0) { px += c.width * c.height; n++; } } return `${n} canvases, ${(px / 1e6).toFixed(1)} million pixels`; });
await page.goto(url + "/studio/creator", { waitUntil: "load" });
await page.locator("form:not([inert])").filter({ hasText: "Start a new comic" }).waitFor();
await page.getByRole("button", { name: /Take one apart/ }).first().click();
await page.getByRole("application").waitFor({ timeout: 20000 }); await page.waitForTimeout(2500);
console.log("in the editor:", await held()); await shot("leave-1");
await page.getByRole("link", { name: "Back to your comics" }).click();
await page.locator("form").filter({ hasText: "Start a new comic" }).waitFor(); await page.waitForTimeout(1500);
console.log("after leaving:", await held()); await shot("leave-2");
await page.goBack(); await page.getByRole("application").waitFor({ timeout: 20000 }); await page.waitForTimeout(2500);
console.log("back again:", await held()); await shot("leave-3");
const c = await saved(page); console.log("elements:", c.pages.map((p) => p.elements.length).join(","));
await end();
