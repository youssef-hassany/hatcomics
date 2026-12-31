// A whole panel onto a new page, Excalidraw's clipboard, moving between pages, page tools.
import fs from "node:fs";
import { arabicKey, drawer, newComic, press, settled, start, HERE } from "./lib.mjs";
const { page, ctx, shot, end } = await start();
await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
await newComic(page, { title: "Copying 2" });
await page.getByRole("button", { name: /^Two people talking/ }).click(); await page.waitForTimeout(900);
const pages = async () => (await settled(page)).pages.map((p) => p.elements.map((e) => e.type[0] + e.type[1]).join(" ")).join("  |  ");
await page.keyboard.press("Control+c"); await page.waitForTimeout(300); // the panel is selected after filling it
await drawer(page, "Pages"); await page.getByRole("button", { name: /Add a page/ }).first().click(); await page.waitForTimeout(300);
await press(page, "No panels"); await page.waitForTimeout(500);
console.log("new page:", await pages());
await page.keyboard.press("Control+v"); await page.waitForTimeout(600);
console.log("panel pasted:", await pages());
const clip = fs.readFileSync(`${HERE}clip.json`, "utf8");
await page.evaluate((t) => navigator.clipboard.writeText(t), clip);
await page.keyboard.press("Escape"); await page.mouse.click(720, 740); await page.keyboard.press("Control+v"); await page.waitForTimeout(800);
console.log("excalidraw pasted:", await pages());
await shot("copy-4");
await page.keyboard.press("PageUp"); await page.waitForTimeout(400); await shot("copy-5");
await page.evaluate(() => navigator.clipboard.writeText("Just some words I copied"));
await page.mouse.click(720, 370); await page.keyboard.press("Control+v"); await page.waitForTimeout(500);
console.log("plain words pasted:", await pages());
// The two-letter Arabic key, with the pasted words selected.
const cdp = await ctx.newCDPSession(page);
await drawer(page, "Bubbles"); await page.getByRole("button", { name: "Speech", exact: true }).first().click(); await page.waitForTimeout(400);
await arabicKey(page, cdp, "لا", "KeyB"); await page.keyboard.press("Escape");
console.log("لا key typed:", (await settled(page)).pages[0].elements.filter((e) => e.type === "balloon").at(-1).text);
await end();
