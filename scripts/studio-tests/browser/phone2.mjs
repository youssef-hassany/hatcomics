import { devices, newComic, settled, start } from "./lib.mjs";
const { page, ctx, shot, end } = await start({ width: 390, height: 760, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: devices["Pixel 7"].userAgent });
const cdp = await ctx.newCDPSession(page);
const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
await newComic(page, { title: "Phone 2" });
const tap = (n) => page.getByRole("button", { name: n, exact: true }).first().tap();
await tap("Ready-made"); await page.waitForTimeout(900); await page.getByRole("button", { name: /^Two people talking/ }).tap(); await page.waitForTimeout(1000);
// Pick the woman, change how she feels.
await page.touchscreen.tap(90, 215); await page.waitForTimeout(500); await shot("ph2-1");
await tap("Change how it looks"); await page.waitForTimeout(700); await shot("ph2-2");
await page.getByRole("button", { name: "Angry", exact: true }).first().tap().catch(async () => console.log("no Angry button")); await page.waitForTimeout(400); await shot("ph2-3");
await tap("Hide this side"); await page.waitForTimeout(300); await page.touchscreen.tap(8, 420); await page.waitForTimeout(500);
// Type in her bubble: double tap.
await page.touchscreen.tap(148, 146); await page.waitForTimeout(60); await page.touchscreen.tap(148, 146); await page.waitForTimeout(700); await shot("ph2-4");
await page.keyboard.type("It is *not* finished!"); await page.waitForTimeout(400); await shot("ph2-5"); await page.keyboard.press("Escape"); await page.waitForTimeout(400);
// Pinch.
const scale = () => page.evaluate(() => visualViewport.scale);
await touch("touchStart", [[150, 400], [240, 400]]); for (let i = 1; i <= 8; i++) await touch("touchMove", [[150 - i * 8, 400 - i * 3], [240 + i * 8, 400 + i * 3]]); await touch("touchEnd", []); await page.waitForTimeout(400); await shot("ph2-6"); console.log("browser zoom after a pinch on the page:", await scale());
await touch("touchStart", [[150, 740], [240, 740]]); for (let i = 1; i <= 8; i++) await touch("touchMove", [[150 - i * 8, 740], [240 + i * 8, 740]]); await touch("touchEnd", []); await page.waitForTimeout(300); console.log("and on the bar:", await scale());
console.log("words:", (await settled(page)).pages[0].elements.filter((e) => e.type === "balloon").map((e) => e.text).join(" / "));
await end();
