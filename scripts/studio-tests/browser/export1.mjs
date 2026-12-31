// The example comic, every way out of the studio, and back in again.
import fs from "node:fs";
import { press, start, url, WORK } from "./lib.mjs";
const { page, shot, end } = await start();
await page.goto(`${url}/studio/creator`, { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: /^Take one apart/ }).waitFor();
await page.waitForTimeout(800);
let t = Date.now();
await page.getByRole("button", { name: /^Take one apart/ }).click();
await page.getByRole("application").waitFor({ timeout: 40000 });
console.log("example open in", Date.now() - t);
await page.waitForTimeout(2500);
await shot("export-0");
await press(page, "Export"); await page.waitForTimeout(500);
for (const [label, file] of [["This page", "page.png"], ["Every page", "pages.zip"], ["Every panel", "panels.zip"], ["Comic book (CBZ)", "comic.cbz"], ["PDF", "comic.pdf"], ["Studio file", "comic.json"]]) {
  t = Date.now();
  const [d] = await Promise.all([page.waitForEvent("download", { timeout: 40000 }), page.getByRole("button", { name: new RegExp("^" + label.replace(/[()]/g, "\\$&")) }).click()]);
  await d.saveAs(`${WORK}/out/${file}`);
  console.log(label, "→", d.suggestedFilename(), Math.round(fs.statSync(`${WORK}/out/${file}`).size / 1024), "KB in", Date.now() - t, "ms");
}
await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await press(page, "Read it"); await page.waitForTimeout(2000);
await shot("export-1-read");
await end();
