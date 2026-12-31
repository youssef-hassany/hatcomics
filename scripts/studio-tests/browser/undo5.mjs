// What comes back after undo and redo is selected; other pages come back into view.
import { drag, drawer, example, press, settled, start, tester } from "./undo-lib.mjs";
const { page, shot, end } = await start(); await example(page); const t = tester(page);
const p = (await settled(page)).pages[0]; const at = (x, y) => [524 + (x * 396) / p.width, 80 + (y * 396) / p.width]; const who = p.elements.filter((e) => e.type === "character");
const side = page.getByRole("complementary").last(); const head = async () => (await side.innerText()).split("\n")[2];
const say = async (w) => { await page.waitForTimeout(250); console.log(w.padEnd(34), "|", await head(), "|", (await settled(page)).pages.map((q) => q.elements.length).join(",")); };
await page.mouse.click(...at(who[1].x + who[1].width / 2, who[1].y + who[1].height * 0.62)); await say("picked a person");
await page.keyboard.press("Delete"); await say("deleted");
await page.keyboard.press("Control+z"); await say("undone"); await page.keyboard.press("Control+Shift+z"); await say("redone"); await page.keyboard.press("Control+z"); await say("undone again");
await page.keyboard.press("Control+d"); await say("copied"); await page.keyboard.press("Control+z"); await say("undone"); await page.keyboard.press("Control+Shift+z"); await say("redone");
await page.mouse.click(445, 300); await say("nothing picked"); await page.keyboard.press("Control+z"); await say("undone");
await side.getByRole("button", { name: "Surprise me" }).click(); await say("surprise"); await t.step("surprise again", () => side.getByRole("button", { name: "Surprise me" }).click());
await page.keyboard.press("PageDown"); await say("page 2"); await page.keyboard.press("Control+z"); await say("undone from page 2"); console.log(await page.getByText(/Page \d of \d/).first().textContent());
t.done(); await end();
