// The same with a mouse, zoomed out.
import { drag, drawer, newComic, press, settled, start } from "./lib.mjs";
const { page, shot, end } = await start(); await newComic(page, { title: "Small mouse" });
await page.getByRole("button", { name: /^Two people talking/ }).click(); await page.waitForTimeout(900); await page.mouse.click(445, 300); await page.waitForTimeout(400);
const get = async () => (await settled(page)).pages[0].elements.filter((e) => e.type === "balloon")[0]; const at = (x, y) => [524 + x * 0.33, 80 + y * 0.33]; const mid = (b) => at(b.x + b.width / 2, b.y + b.height / 2);
const say = async (w) => { const b = await get(); console.log(w.padEnd(28), `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`); return b; };
let b = await say("at first"); await page.mouse.click(...mid(b)); await page.waitForTimeout(500); await page.mouse.dblclick(...mid(b)); await page.waitForTimeout(300); console.log("double click, typing:", await page.locator("textarea[data-stage-ui]").isVisible()); await page.keyboard.press("Escape");
await drag(page, [mid(b), [mid(b)[0] + 30, mid(b)[1] + 10]]); b = await say("dragged by the middle");
const c = at(b.x + b.width, b.y + b.height); await drag(page, [c, [c[0] + 20, c[1] + 15]]); b = await say("dragged by the corner");
const top = at(b.x + b.width / 2, b.y); await page.mouse.dblclick(top[0], top[1]); await page.waitForTimeout(300); console.log("double click on a side handle, typing:", await page.locator("textarea[data-stage-ui]").isVisible()); await page.keyboard.press("Escape"); await say("nothing moved");
const tail = at(b.x + b.tail.tip[0], b.y + b.tail.tip[1]); await drag(page, [tail, [tail[0] + 30, tail[1] + 25]]); const n = await get(); console.log("tail:", b.tail.tip.map(Math.round).join(","), "→", n.tail.tip.map(Math.round).join(","));
await end();
