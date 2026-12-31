// One change, one undo: drawing, panels, pages, title.
import { drag, drawer, example, press, settled, start, tester } from "./undo-lib.mjs";
const { page, shot, end } = await start(); await example(page); const t = tester(page);
const p = (await settled(page)).pages[0]; const at = (x, y) => [524 + (x * 396) / p.width, 80 + (y * 396) / p.width];
const side = page.getByRole("complementary").last(); const bar = (n) => page.getByRole("toolbar").getByRole("button", { name: n, exact: true }).click();
await t.step("title", async () => { await page.getByLabel("Comic title").fill("Another name"); await page.keyboard.press("Enter"); });
await drawer(page, "Panels"); await t.step("layout", async () => { await page.getByRole("button", { name: "Six panels", exact: true }).click(); });
await t.step("reading direction", async () => { await page.mouse.click(445, 300); await page.getByRole("button", { name: "Right to left" }).last().click(); });
await drawer(page, "Pages"); await t.step("copy page", () => page.getByRole("button", { name: /Copy page|Duplicate/i }).first().click());
await t.step("delete page", () => page.getByRole("button", { name: /Delete page|Delete this page/i }).first().click());
await drawer(page, "Sounds"); await t.step("add a sound", async () => { await page.getByRole("button", { name: "Splash", exact: true }).first().click(); await page.waitForTimeout(500); });
await t.step("nudge 5 times", async () => { for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowDown"); });
await shot("undo-4"); t.done(); await end();
