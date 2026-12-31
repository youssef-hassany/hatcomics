// Text fields smaller than 16 px on a phone: Safari on iPhones zooms the site into those.
import { devices, newComic, start } from "./lib.mjs";
const { page, shot, end } = await start({ width: 390, height: 760, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: devices["Pixel 7"].userAgent });
const list = async (w) => { const f = await page.evaluate(() => [...document.querySelectorAll("input:not([type=range]):not([type=checkbox]):not([type=color]):not([type=file]),textarea,select")].filter((e) => e.offsetParent).map((e) => `${e.ariaLabel ?? e.labels?.[0]?.innerText ?? e.placeholder}: ${getComputedStyle(e).fontSize}`)); console.log(w.padEnd(18), f.join(" | ") || "none"); };
await page.goto(`${process.env.SITE ?? "http://localhost:3471"}/studio/creator`); await page.waitForTimeout(1500); await list("start page");
await newComic(page, { title: "Fields" }); await list("editor"); const tap = (n) => page.getByRole("button", { name: n, exact: true }).first().tap(); const nav = (n) => page.getByRole("navigation", { name: "Library" }).getByRole("button", { name: n, exact: true }).tap();
for (const d of ["Pages", "Sounds", "Drawings", "People"]) { await nav(d); await page.waitForTimeout(800); await list(d); }
await nav("Ready-made"); await page.waitForTimeout(900); await page.getByRole("button", { name: /^Two people talking/ }).tap(); await page.waitForTimeout(1200); await page.touchscreen.tap(8, 420); await page.waitForTimeout(500);
await page.touchscreen.tap(142, 148); await page.waitForTimeout(500); await tap("Change how it looks"); await page.waitForTimeout(600); await list("bubble, Edit"); await page.getByRole("tab", { name: "Data" }).or(page.getByRole("button", { name: "Data", exact: true })).first().tap(); await page.waitForTimeout(500); await list("Data"); await page.getByRole("button", { name: "Edit", exact: true }).last().tap(); await page.waitForTimeout(400); await list("Data, editing"); await shot("fields");
await end();
