// Small things on a phone: double tap types, the middle drags, corners still resize, holding opens the menu.
import { devices, newComic, settled, start } from "./lib.mjs";
const { page, ctx, shot, end } = await start({ width: 390, height: 760, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: devices["Pixel 7"].userAgent });
const cdp = await ctx.newCDPSession(page); const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
await newComic(page, { title: "Small" }); const tap = (n) => page.getByRole("button", { name: n, exact: true }).first().tap();
await tap("Ready-made"); await page.waitForTimeout(900); await page.getByRole("button", { name: /^Two people talking/ }).tap(); await page.waitForTimeout(1200); await page.touchscreen.tap(8, 420); await page.waitForTimeout(500);
const bubble = async () => (await settled(page)).pages[0].elements.filter((e) => e.type === "balloon")[0]; const z = 347 / 1200; const X = 22, Y = 108;
const say = async (w) => { const b = await bubble(); console.log(w.padEnd(30), `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`); return b; };
const mid = (b) => [X + (b.x + b.width / 2) * z, Y + (b.y + b.height / 2) * z]; const slide = async (from, to) => { await touch("touchStart", [from]); for (let i = 1; i <= 8; i++) await touch("touchMove", [[from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8]]); await touch("touchEnd", []); await page.waitForTimeout(500); };
let b = await say("at first"); console.log("on screen:", Math.round(b.width * z), "x", Math.round(b.height * z), "px at", mid(b).map(Math.round).join(","));
const typing = () => page.locator("textarea[data-stage-ui]").isVisible();
await page.touchscreen.tap(...mid(b)); await page.waitForTimeout(500); console.log("picked, typing:", await typing());
await page.touchscreen.tap(...mid(b)); await page.waitForTimeout(80); await page.touchscreen.tap(...mid(b)); await page.waitForTimeout(500); console.log("double tap, typing:", await typing()); await shot("small-1");
await page.keyboard.press("Escape"); await page.waitForTimeout(500);
await slide(mid(b), [mid(b)[0] - 30, mid(b)[1] + 12]); b = await say("dragged by the middle");
const corner = [X + (b.x + b.width) * z + 5, Y + (b.y + b.height) * z + 5]; await slide(corner, [corner[0] + 14, corner[1] + 12]); b = await say("dragged by the corner");
const c2 = [X + (b.x + b.width) * z + 3, Y + (b.y + b.height) * z + 3]; await slide(c2, [c2[0] + 3, c2[1] + 2]); await say("a tap that slipped 3 px");
await touch("touchStart", [c2]); await page.waitForTimeout(750); await touch("touchEnd", []); await page.waitForTimeout(300); console.log("held on a corner:", (await page.getByRole("menuitem").allInnerTexts()).map((t) => t.split("\n")[0]).slice(0, 4).join(" | ")); await shot("small-2");
await end();
