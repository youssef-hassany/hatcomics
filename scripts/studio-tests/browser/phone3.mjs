import { devices, newComic, settled, start } from "./lib.mjs";
const { page, ctx, shot, end } = await start({ width: 390, height: 760, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: devices["Pixel 7"].userAgent });
const cdp = await ctx.newCDPSession(page);
const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
await newComic(page, { title: "Phone 3" });
const tap = (n) => page.getByRole("button", { name: n, exact: true }).first().tap();
await tap("Draw"); await page.waitForTimeout(400);
// Draw with a finger while the settings are open, then look.
await touch("touchStart", [[80, 300]]); for (let i = 1; i <= 24; i++) await touch("touchMove", [[80 + Math.sin(i / 4) * 40 + i * 6, 300 + Math.cos(i / 4) * 40]]); await touch("touchEnd", []); await page.waitForTimeout(500);
console.log("finger drew:", (await settled(page)).pages[0].elements.filter((e) => e.type === "freedraw").length); await shot("ph3-1");
await tap("Select"); await tap("Mock-ups").catch(() => console.log("mock-ups out of reach")); await page.waitForTimeout(900); await shot("ph3-2");
await page.getByRole("button", { name: /close/i }).first().tap(); await page.waitForTimeout(300);
// Long press for the menu.
await touch("touchStart", [[200, 560]]); await page.waitForTimeout(700); await touch("touchEnd", []); await page.waitForTimeout(300); await shot("ph3-3");
await page.keyboard.press("Escape"); await page.touchscreen.tap(20, 700); await page.waitForTimeout(200);
await tap("More"); await page.waitForTimeout(300); await shot("ph3-4");
await page.getByRole("menuitem", { name: /export/i }).first().tap(); await page.waitForTimeout(500); await shot("ph3-5"); await page.keyboard.press("Escape"); await page.waitForTimeout(400);
await tap("More"); await page.waitForTimeout(300); await page.getByRole("menuitem", { name: /read/i }).first().tap(); await page.waitForTimeout(1800); await shot("ph3-6");
await end();
