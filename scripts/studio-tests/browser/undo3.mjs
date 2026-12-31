// One change, one undo: people, bubbles, backgrounds.
import { drag, drawer, example, press, settled, start, tester } from "./undo-lib.mjs";
const { page, shot, end } = await start(); await example(page); const t = tester(page);
const p = (await settled(page)).pages[0]; const at = (x, y) => [524 + (x * 396) / p.width, 80 + (y * 396) / p.width]; const mid = (e, ky = 0.62) => at(e.x + e.width / 2, e.y + e.height * ky);
const who = p.elements.filter((e) => e.type === "character"); const bub = p.elements.filter((e) => e.type === "balloon");
const side = page.getByRole("complementary").last(); const btn = (n) => side.getByRole("button", { name: n, exact: true }).first();
const pick = async (e, ky) => { await page.mouse.click(445, 300); await page.waitForTimeout(450); await page.mouse.click(...mid(e, ky)); await page.waitForTimeout(250); };
await pick(bub[1], 0.5);
await t.step("typing", async () => { await page.keyboard.press("Enter"); await page.waitForTimeout(250); await page.keyboard.type("Brand new words here", { delay: 20 }); await page.keyboard.press("Escape"); });
console.log((await side.getByRole("button").evaluateAll((l) => l.map((b) => (b.getAttribute("aria-label") ?? b.textContent).trim().slice(0, 18)))).slice(0, 34).join(" | "));
await t.step("bubble kind", () => btn("Shout").click());
await t.step("bold", () => side.getByRole("button", { name: /bold/i }).first().click());
await t.step("opacity slider", async () => { const s = side.getByRole("slider", { name: "Opacity" }); await s.focus(); for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft"); });
await shot("undo-3"); t.done(); await end();
