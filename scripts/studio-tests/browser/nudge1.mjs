// Arrow keys: one step, Shift for a big step, right after dragging a copy with Alt.
import { drag, drawer, newComic, settled, start } from "./lib.mjs";
const { page, end } = await start();
await newComic(page, { title: "Nudge" });
await page.mouse.click(720, 370); await drawer(page, "Drawings");
await page.getByRole("button", { name: "Bomb", exact: true }).click(); await page.waitForTimeout(700);
const at = async () => (await settled(page)).pages[0].elements.filter((e) => e.type === "drawing").map((e) => `${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(" | ");
const focus = () => page.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.getAttribute("role") ?? ""}`);
const say = async (w) => { await page.waitForTimeout(1500); console.log(w.padEnd(26), await at(), " focus:", await focus()); };
await say("added from the drawer");
await page.keyboard.press("ArrowRight"); await say("right");
await page.keyboard.press("Shift+ArrowDown"); await say("Shift down");
await page.mouse.click(722, 372); await say("clicked it");
await page.keyboard.press("ArrowRight"); await say("right");
await page.keyboard.press("Shift+ArrowDown"); await say("Shift down");
await page.keyboard.down("Alt"); await drag(page, [[722, 376], [760, 380]]); await page.keyboard.up("Alt"); await say("copied with Alt");
await page.keyboard.press("ArrowRight"); await say("right");
await page.keyboard.press("Shift+ArrowDown"); await say("Shift down");
await end();
