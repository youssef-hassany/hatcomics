// One change, one undo: people, bubbles, backgrounds.
import { drag, drawer, example, press, settled, start, tester } from "./undo-lib.mjs";
const { page, shot, end } = await start(); await example(page); const t = tester(page);
const p = (await settled(page)).pages[0]; const at = (x, y) => [524 + (x * 396) / p.width, 80 + (y * 396) / p.width]; const mid = (e, ky = 0.62) => at(e.x + e.width / 2, e.y + e.height * ky);
const who = p.elements.filter((e) => e.type === "character"); const bub = p.elements.filter((e) => e.type === "balloon");
const side = page.getByRole("complementary").last(); const btn = (n) => side.getByRole("button", { name: n, exact: true }).first();
const pick = async (e, ky) => { await page.mouse.click(445, 300); await page.waitForTimeout(450); await page.mouse.click(...mid(e, ky)); await page.waitForTimeout(250); };
await pick(who[0]);
await t.step("feeling", () => btn("Angry").click());
await t.step("pose", () => btn("Hoodie").click());
await t.step("surprise me", () => btn("Surprise me").click());
await t.step("say", () => btn("Say").click());
await pick(who[1]);
await t.step("mirror", () => btn("Mirror").click());
await t.step("to the back", () => btn("To the back").click());
await t.step("standing", async () => { await btn("Standing").click(); await page.waitForTimeout(700); await side.getByRole("button", { pressed: false }).filter({ has: page.locator("canvas") }).last().click(); await page.waitForTimeout(300); });
await pick(who[1], 0.3);
await t.step("drag", () => drag(page, [mid(who[1]), [mid(who[1])[0] + 40, mid(who[1])[1] - 20]]));
await shot("undo-1"); t.done(); await end();
