// One change, one undo: drawing, panels, pages, title.
import { drag, drawer, example, press, settled, start, tester } from "./undo-lib.mjs";
const { page, shot, end } = await start(); await example(page); const t = tester(page);
const p = (await settled(page)).pages[0]; const at = (x, y) => [524 + (x * 396) / p.width, 80 + (y * 396) / p.width];
const side = page.getByRole("complementary").last(); const bar = (n) => page.getByRole("toolbar").getByRole("button", { name: n, exact: true }).click();
await bar("Draw"); await press(page, "Hide these settings");
await t.step("draw", () => drag(page, [[600, 330], [640, 300], [680, 340]]));
await bar("Eraser"); await press(page, "Hide these settings");
await t.step("rub out", () => drag(page, [[636, 285], [642, 320]]));
await bar("Paint"); await press(page, "Hide these settings");
await t.step("paint clothes", () => page.mouse.click(655, 430));
await bar("Cut"); 
await t.step("cut a panel", () => drag(page, [[720, 262], [722, 482]]));
await bar("New panel");
await t.step("new panel", () => drag(page, [[560, 120], [640, 180]]));
await t.step("delete a panel", async () => { await page.keyboard.press("Delete"); });
await page.keyboard.press("v"); await page.mouse.click(445, 300); await page.waitForTimeout(450);
await t.step("move the gap", () => drag(page, [[765, 180], [735, 180]]));
await shot("undo-2"); t.done(); await end();
