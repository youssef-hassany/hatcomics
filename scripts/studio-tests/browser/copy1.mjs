// Copy and paste: inside a page, to a new page, from Excalidraw's clipboard; several pages.
import fs from "node:fs";
import { drawer, newComic, press, settled, start } from "./lib.mjs";
const { page, ctx, shot, end } = await start();
await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
await newComic(page, { title: "Copying" });
await page.getByRole("button", { name: /^Two people talking/ }).click(); await page.waitForTimeout(900);
const count = async (i = 0) => (await settled(page)).pages[i].elements.map((e) => e.type).join(",");
console.log("scene:", await count());
// Pick the woman, copy, paste.
await page.mouse.click(607, 240); await page.waitForTimeout(200);
await page.keyboard.press("Control+c"); await page.waitForTimeout(400);
console.log("clipboard:", (await page.evaluate(() => navigator.clipboard.readText())).slice(0, 90));
await page.keyboard.press("Control+v"); await page.waitForTimeout(500);
console.log("pasted:", await count());
await shot("copy-1");
// The whole panel, onto a new page.
await page.mouse.click(545, 101); await page.waitForTimeout(300);
await shot("copy-2");
await page.keyboard.press("Control+c"); await page.waitForTimeout(400);
await drawer(page, "Pages"); await page.getByRole("button", { name: /Add a page/ }).first().click(); await page.waitForTimeout(500);
await shot("copy-3");
await end();
