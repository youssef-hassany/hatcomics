// Only the keyboard: Tab to a drawer and a tile, add, type, Tab to the next bubble, tools, pages.
import { drawer, newComic, press, settled, start } from "./lib.mjs";
const { page, shot, end } = await start();
await newComic(page, { title: "Keys" });
const focus = () => page.evaluate(() => { const a = document.activeElement; return `${a?.tagName} ${a?.getAttribute("aria-label") || a?.textContent?.trim().slice(0, 30)}`; });
let seen = []; for (let i = 0; i < 40; i++) { await page.keyboard.press("Tab"); seen.push(await focus()); if (/Two people/.test(seen.at(-1))) break; }
console.log("Tab order:", seen.join(" → "));
await page.keyboard.press("Enter"); await page.waitForTimeout(900);
const has = async () => { const c = await settled(page); return c.pages.map((p) => p.elements.filter((e) => e.type !== "panel").length).join("/"); };
console.log("after Enter on a tile:", await has(), "| focus:", await focus());
await shot("keys-1");
// Typing through bubbles with Tab.
await page.mouse.dblclick(638, 118); await page.waitForTimeout(300); await page.keyboard.press("Control+a"); await page.keyboard.type("First bubble"); await page.keyboard.press("Tab"); await page.keyboard.press("Control+a"); await page.keyboard.type("Second one"); await page.keyboard.press("Escape");
console.log("words:", (await settled(page)).pages[0].elements.filter((e) => e.type === "balloon").map((e) => e.text).join(" / "));
await shot("keys-2");
await page.keyboard.press("Escape"); await page.keyboard.press("Shift+Digit1");
for (const [k, n] of [["d", "Draw"], ["e", "Eraser"], ["b", "Paint"], ["t", "Text"], ["c", "Cut"], ["n", "New panel"], ["v", "Select"]]) { await page.keyboard.press(k); const on = await page.getByRole("button", { name: n, exact: true }).last().getAttribute("aria-pressed"); if (on !== "true") console.log("key", k, "→", n, on); }
await page.keyboard.press("Shift+?"); await page.waitForTimeout(500); await shot("keys-3"); await page.keyboard.press("Escape"); await page.waitForTimeout(400);
await page.keyboard.press("Control+="); await page.waitForTimeout(200); await page.keyboard.press("Control+0"); await page.waitForTimeout(200);
await page.mouse.click(545, 180); await page.waitForTimeout(200); await page.keyboard.press("Shift+Digit2"); await page.waitForTimeout(400); await shot("keys-4");
await end();
