// Two fingers zoom, whatever the tool: nothing may be added, changed or undone by it.
import { devices, newComic, settled, start } from "./lib.mjs";
const { page, ctx, shot, end } = await start({ width: 390, height: 760, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: devices["Pixel 7"].userAgent });
const cdp = await ctx.newCDPSession(page); const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
await newComic(page, { title: "Pinch" }); const tap = (n) => page.getByRole("button", { name: n, exact: true }).first().tap();
await tap("Ready-made"); await page.waitForTimeout(900); await page.getByRole("button", { name: /^Two people talking/ }).tap(); await page.waitForTimeout(1200); await page.touchscreen.tap(8, 420); await page.waitForTimeout(500);
const key = async () => JSON.stringify((await settled(page)).pages[0].elements.map((e) => [e.id, e.type, Math.round(e.x), Math.round(e.y), Math.round(e.width)])); const first = await key();
// Fingers never land at the same moment: first one, a little wait, then the other.
const pinch = async (x, y, wait) => { await touch("touchStart", [[x, y]]); await page.waitForTimeout(wait); await touch("touchMove", [[x + 1, y]]); await touch("touchStart", [[x, y], [x + 70, y + 90]]); for (let i = 1; i <= 8; i++) await touch("touchMove", [[x - i * 3, y - i * 3], [x + 70 + i * 6, y + 90 + i * 6]]); await touch("touchEnd", []); await page.waitForTimeout(350); };
const tools = ["Select", "Draw", "Eraser", "Paint", "Text", "(Shapes|Rectangle)", "New panel", "Cut", "Move"]; let bad = 0;
for (const t of tools) for (const [x, y] of [[100, 200], [150, 330]]) {
  await page.getByRole("toolbar", { name: "Drawing tools" }).getByRole("button", { name: new RegExp(`^${t}`) }).first().tap(); await page.waitForTimeout(250);
  await pinch(x, y, 90); const typing = await page.locator("textarea[data-stage-ui]").count(); const same = (await key()) === first; const undo = await page.getByRole("button", { name: /^Undo/ }).first().isEnabled();
  if (!same || typing) { bad++; console.log(`${t} at ${x},${y}: unchanged ${same}, typing ${typing}`); await shot(`pinch-${t}`); if (typing) await page.keyboard.press("Escape"); if (!same) { await tap("Undo (Ctrl Z)").catch(() => page.keyboard.press("Control+z")); await page.waitForTimeout(300); } }
  await page.keyboard.press("Shift+1"); await page.waitForTimeout(450);
}
// A plain tap with the text tool still writes there, and the box stays open.
await page.keyboard.press("Shift+1"); await page.waitForTimeout(400); await page.getByRole("toolbar", { name: "Drawing tools" }).getByRole("button", { name: /^Text/ }).tap(); await page.waitForTimeout(250);
await page.touchscreen.tap(150, 330); await page.waitForTimeout(700); console.log("text tool, typing:", await page.locator("textarea[data-stage-ui]").count()); await page.keyboard.type("Hi there"); await page.waitForTimeout(300); await shot("pinch-text"); await page.keyboard.press("Escape"); await page.waitForTimeout(300);
console.log("words:", (await settled(page)).pages[0].elements.filter((e) => e.type === "text").map((e) => e.text).join(" / "));
console.log(`${tools.length * 2} pinches, ${bad} wrong`);
await end();
