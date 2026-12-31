// Firefox: drag a tile onto the page, draw, type, paste, export.
import fs from "node:fs";
import { drag, drawer, newComic, press, settled, start, WORK } from "./lib.mjs";
const { page, shot, end } = await start({ browser: "firefox" });
await newComic(page, { title: "Firefox" });
const n = async () => (await settled(page)).pages[0].elements.filter((e) => e.type !== "panel").map((e) => e.type).join(",");
await page.getByRole("button", { name: /^Two people talking/ }).dragTo(page.getByRole("application"), { targetPosition: { x: 350, y: 320 } }); await page.waitForTimeout(1200);
console.log("dragged a scene:", await n());
await shot("ff-1");
await page.keyboard.press("Escape"); await page.keyboard.press("d");
await drag(page, [[560, 500], [600, 520], [650, 505], [700, 560], [640, 620], [570, 600], [558, 505]], { steps: 8 });
console.log("drew:", await n());
await page.keyboard.press("b"); await page.mouse.click(630, 560); await page.waitForTimeout(500); console.log("filled:", await n());
await page.keyboard.press("v"); await drawer(page, "Bubbles"); await page.mouse.click(830, 570); await page.getByRole("button", { name: "Shout", exact: true }).first().click(); await page.waitForTimeout(500);
await page.keyboard.type("Works here too!", { delay: 10 }); await page.waitForTimeout(300); await shot("ff-2"); await page.keyboard.press("Escape");
await page.keyboard.press("Control+d"); await page.waitForTimeout(200); console.log("typed and duplicated:", (await settled(page)).pages[0].elements.filter((e) => e.type === "balloon").map((e) => e.text).join(" / "));
await press(page, "Export"); await page.waitForTimeout(400);
const [d] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), page.getByRole("button", { name: /^This page/ }).click()]); await d.saveAs(`${WORK}/out/ff.png`); console.log("exported", fs.statSync(`${WORK}/out/ff.png`).size >> 10, "KB");
await end();
