// One change, one undo: data, groups, locks, tails, hands, backgrounds.
import { drag, drawer, example, newComic, press, settled, start, tester } from "./undo-lib.mjs";
const { page, shot, end } = await start(); await example(page); const t = tester(page);
const p = (await settled(page)).pages[0]; const at = (x, y) => [524 + (x * 396) / p.width, 80 + (y * 396) / p.width]; const who = p.elements.filter((e) => e.type === "character"); const bub = p.elements.filter((e) => e.type === "balloon" && e.tail);
const mid = (e, ky = 0.62) => at(e.x + e.width / 2, e.y + e.height * ky); const side = page.getByRole("complementary").last(); const btn = (n) => side.getByRole("button", { name: n, exact: true }).first();
const clear = async () => { await page.mouse.click(445, 300); await page.waitForTimeout(450); };
await page.mouse.click(...mid(bub[1], 0.5)); await page.waitForTimeout(300);
const tip = at(bub[1].x + bub[1].tail.tip[0], bub[1].y + bub[1].tail.tip[1]);
await t.step("drag a tail", () => drag(page, [tip, [tip[0] + 25, tip[1] + 30]]));
await t.step("lock", () => side.getByText("Locked in place").click());
await clear(); await page.mouse.click(...mid(who[1])); await page.waitForTimeout(300);
await t.step("stick out", () => side.getByText("Let it stick out of the panel").click());
await t.step("group", async () => { await page.keyboard.down("Shift"); await page.mouse.click(...mid(who[2])); await page.keyboard.up("Shift"); await page.keyboard.press("Control+g"); });
await t.step("ungroup", () => page.keyboard.press("Control+Shift+g"));
await t.step("line up", async () => { await side.getByRole("button", { name: /^Line up: top/i }).click(); });
await shot("undo-6"); t.done(); await end();
