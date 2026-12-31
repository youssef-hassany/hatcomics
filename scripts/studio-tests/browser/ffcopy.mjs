// Copy, cut and paste in Firefox; then in browsers without ClipboardItem, and in ones that refuse.
import { settled, start, newComic } from "./lib.mjs";
const kinds = async (page) => (await settled(page)).pages[0].elements.map((e) => e.type.slice(0, 2)).join(" ");
for (const [name, opts, prepare] of [
  ["Firefox", { browser: "firefox" }, null],
  ["Chrome without ClipboardItem", { permissions: ["clipboard-read", "clipboard-write"] }, () => { delete window.ClipboardItem; }],
  ["Chrome that refuses", {}, () => { const no = () => Promise.reject(new DOMException("no", "NotAllowedError")); Object.defineProperty(navigator, "clipboard", { value: { write: no, writeText: no, read: no, readText: no } }); }],
]) {
  const { page, end } = await start(opts); if (prepare) await page.addInitScript(prepare); await newComic(page, { title: "Copy" });
  await page.getByRole("button", { name: /^Two people talking/ }).click(); await page.waitForTimeout(1000); const p = (await settled(page)).pages[0]; const c = p.elements.filter((e) => e.type === "character")[1]; const spot = [524 + (c.x + c.width / 2) * 0.33, 80 + (c.y + c.height * 0.8) * 0.33];
  await page.mouse.click(445, 300); await page.waitForTimeout(400); await page.mouse.click(...spot); await page.waitForTimeout(400); const a = await kinds(page); await page.keyboard.press("Control+c"); await page.waitForTimeout(400); await page.keyboard.press("Control+v"); await page.waitForTimeout(600); const b = await kinds(page);
  await page.keyboard.press("Control+x"); await page.waitForTimeout(500); const d = await kinds(page); await page.keyboard.press("Control+v"); await page.waitForTimeout(600); const e = await kinds(page);
  await page.mouse.click(445, 300); await page.waitForTimeout(400); await page.mouse.click(560, 600, { button: "right" }); await page.waitForTimeout(300); await page.getByRole("menuitem", { name: /^Paste/ }).click(); await page.waitForTimeout(700); const f = await kinds(page); const told = (await page.locator("[data-sonner-toast]").allInnerTexts()).join(" / ");
  const count = (s) => s.split(" ").filter((k) => k === "ch").length; console.log(`${name}: people ${count(a)} → copy, paste ${count(b)} → cut ${count(d)} → paste ${count(e)} → menu paste ${count(f)} ${told && `(told: ${told})`}`); await end();
}
