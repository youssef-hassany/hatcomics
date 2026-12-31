// A finger held still opens the menu; letting go must not press anything in it.
import { devices, newComic, settled, start } from "./lib.mjs";
const { page, ctx, shot, end } = await start({ width: 390, height: 760, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: devices["Pixel 7"].userAgent });
const cdp = await ctx.newCDPSession(page); const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
await newComic(page, { title: "Hold" }); const tap = (n) => page.getByRole("button", { name: n, exact: true }).first().tap();
await tap("Ready-made"); await page.waitForTimeout(900); await page.getByRole("button", { name: /^Two people talking/ }).tap(); await page.waitForTimeout(1200); await page.touchscreen.tap(8, 420); await page.waitForTimeout(500);
const key = async () => JSON.stringify((await settled(page)).pages[0].elements.map((e) => [e.id, Math.round(e.x), Math.round(e.y), Math.round(e.width)])); const first = await key();
let bad = 0, n = 0;
// Everywhere on the first picture, empty paper, a gap between panels; unpicked, then picked first.
for (const pick of [false, true]) for (const [x, y] of [[142, 148], [100, 225], [195, 230], [60, 150], [180, 146], [340, 200], [200, 370], [232, 200], [200, 272]]) {
  if (pick) { await page.touchscreen.tap(x, y); await page.waitForTimeout(450); }
  await touch("touchStart", [[x, y]]); await page.waitForTimeout(720); const opened = await page.getByRole("menu").isVisible(); await touch("touchEnd", []); await page.waitForTimeout(250);
  const still = await page.getByRole("menu").isVisible(); const same = (await key()) === first; n++; if (!opened || !still || !same) { bad++; console.log(`${pick ? "picked " : ""}${x},${y}: opened ${opened}, still open ${still}, comic unchanged ${same}`); }
  if (n === 2) await shot("hold-1");
  await page.keyboard.press("Escape"); await page.touchscreen.tap(8, 420); await page.waitForTimeout(350);
}
console.log(`${n} holds, ${bad} wrong`);
// And a real tap in the menu still works.
await touch("touchStart", [[100, 225]]); await page.waitForTimeout(720); await touch("touchEnd", []); await page.waitForTimeout(200); await page.getByRole("menuitem", { name: /^Duplicate/ }).tap(); await page.waitForTimeout(500);
console.log("duplicated:", JSON.parse(await key()).length - JSON.parse(first).length);
await end();
