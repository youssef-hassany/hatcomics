// Files back in: the studio file, an Excalidraw drawing, the CBZ in the reader. Then the list of comics.
import fs from "node:fs";
import { press, saved, start, url, WORK, HERE } from "./lib.mjs";
const { page, shot, end } = await start();
await page.goto(`${url}/studio/creator`, { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: /^Open a file/ }).waitFor();
await page.waitForTimeout(800);
const input = page.locator("input[type=file]");
await input.setInputFiles(`${WORK}/out/comic.json`);
await page.getByRole("application").waitFor({ timeout: 40000 }); await page.waitForTimeout(1500);
const c = await saved(page);
const before = JSON.parse(fs.readFileSync(`${WORK}/out/comic.json`, "utf8"));
const same = JSON.stringify(before.pages.map((p) => p.elements.map((e) => [e.id, e.type, Math.round(e.x), Math.round(e.y), e.text ?? ""]))) === JSON.stringify(c.pages.map((p) => p.elements.map((e) => [e.id, e.type, Math.round(e.x), Math.round(e.y), e.text ?? ""])));
console.log("studio file round trip:", same ? "same" : "DIFFERENT", c.title);
await page.getByRole("link", { name: /back|your comics/i }).first().click();
await page.getByText("Your comics").first().waitFor(); await page.waitForTimeout(2000);
await shot("reopen-1-list", { fullPage: true });
// Excalidraw sample
await input.setInputFiles(`${HERE}sample.excalidraw`);
await page.getByRole("application").waitFor({ timeout: 40000 }); await page.waitForTimeout(2000);
await shot("reopen-2-excalidraw");
// Not a comic
await page.goBack(); await page.getByRole("button", { name: /^Open a file/ }).waitFor(); await page.waitForTimeout(800);
fs.writeFileSync(`${WORK}/out/bad.json`, '{"hello": 1}');
await input.setInputFiles(`${WORK}/out/bad.json`); await page.waitForTimeout(500);
console.log("bad file:", await page.getByRole("alert").allInnerTexts());
await page.goto(`${url}/studio/reader`, { waitUntil: "domcontentloaded" }); await page.waitForTimeout(1500);
await page.locator("input[type=file]").first().setInputFiles(`${WORK}/out/comic.cbz`); await page.waitForTimeout(3000);
await shot("reopen-3-reader");
await end();
