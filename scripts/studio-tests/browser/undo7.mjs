// One change, one undo: data, groups, locks, tails, hands, backgrounds.
import { drag, drawer, example, newComic, press, settled, start, tester } from "./undo-lib.mjs";
const { page, shot, end } = await start(); await example(page); const t = tester(page);
const p = (await settled(page)).pages[0]; const at = (x, y) => [524 + (x * 396) / p.width, 80 + (y * 396) / p.width]; const who = p.elements.filter((e) => e.type === "character"); const bub = p.elements.filter((e) => e.type === "balloon" && e.tail);
const mid = (e, ky = 0.62) => at(e.x + e.width / 2, e.y + e.height * ky); const side = page.getByRole("complementary").last(); const btn = (n) => side.getByRole("button", { name: n, exact: true }).first();
const clear = async () => { await page.mouse.click(445, 300); await page.waitForTimeout(450); };
await page.mouse.dblclick(745, 430); await page.waitForTimeout(400); console.log("background:", (await side.innerText()).split("\n")[2]);
await t.step("background colour of day", () => side.getByRole("button", { name: "Night", exact: true }).click());
await t.step("shuffle the place", () => side.getByRole("button", { name: "Shuffle", exact: true }).click());
await clear(); await page.mouse.click(...mid(who[0])); await page.waitForTimeout(200); await side.getByRole("tab", { name: "Data" }).click(); await page.waitForTimeout(300);
await t.step("edit the data", async () => { await side.getByRole("button", { name: "Edit", exact: true }).last().click(); const box = side.locator("textarea"); const v = await box.inputValue(); const o = JSON.parse(v); const el = Array.isArray(o) ? o[0] : (o.elements?.[0] ?? o); el.opacity = 55; await box.fill(JSON.stringify(o, null, 2)); await side.getByRole("button", { name: /Apply|Use|Save|Done/ }).last().click(); await page.waitForTimeout(300); });
await shot("undo-7"); t.done(); await end();
