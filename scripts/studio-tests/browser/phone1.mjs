// The editor on a phone, by touch.
import { devices, newComic, start } from "./lib.mjs";
const { page, shot, end } = await start({ width: 390, height: 760, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: devices["Pixel 7"].userAgent });
await newComic(page, { title: "Phone" });
await shot("phone-0");
const tap = (n) => page.getByRole("button", { name: n, exact: true }).first().tap();
await tap("Ready-made"); await page.waitForTimeout(1200);
await shot("phone-1-drawer");
await page.getByRole("button", { name: /^Two people talking/ }).tap(); await page.waitForTimeout(1500);
await shot("phone-2-added");
await page.touchscreen.tap(195, 480); await page.waitForTimeout(400);
await tap("Draw"); await page.waitForTimeout(500);
await shot("phone-3-draw");
await end();
