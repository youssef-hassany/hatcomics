// Start page: copy, save as a file, delete. Then the same comic in two tabs.
import { readFileSync } from "node:fs";
import { drawer, newComic, settled, start, url, WORK } from "./lib.mjs";
const { page, ctx, shot, end, logs } = await start();
await newComic(page, { title: "Home <b>&\" test" });
await drawer(page, "Ready-made");
await page.getByRole("button", { name: /^By the Nile/ }).click(); await page.waitForTimeout(600); await settled(page);
const editor = page.url();
// Second tab.
const two = await ctx.newPage(); two.setDefaultTimeout(5000); two.on("console", (m) => m.type() === "error" && !/Clerk|ERR_FAILED/.test(m.text()) && logs.push("tab 2: " + m.text().slice(0, 200)));
await two.goto(editor, { waitUntil: "domcontentloaded", timeout: 40000 }); await two.getByRole("application").waitFor({ timeout: 20000 }); await two.waitForTimeout(1200);
const toasts = async (p) => (await p.locator("[data-sonner-toast]").allInnerTexts()).join(" / ");
console.log("tab 1 says:", await toasts(page)); console.log("tab 2 says:", await toasts(two)); await page.screenshot({ path: `${WORK}/shots/home-1-tab1.png` }); await two.screenshot({ path: `${WORK}/shots/home-1-tab2.png` });
await two.close();
await page.goto(url + "/studio/creator", { waitUntil: "domcontentloaded", timeout: 40000 }); await page.waitForTimeout(1500);
const names = () => page.locator("li h3").allInnerTexts();
console.log("listed:", JSON.stringify(await names())); await shot("home-2");
await page.getByRole("button", { name: /^Make a copy of/ }).first().click(); await page.waitForTimeout(900); console.log("after copying:", JSON.stringify(await names()));
const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /^Save .* as a file/ }).first().click()]);
await d.saveAs(`${WORK}/out/home.hatcomic.json`); const f = JSON.parse(readFileSync(`${WORK}/out/home.hatcomic.json`, "utf8")); console.log("file:", d.suggestedFilename(), Object.keys(f).join(","), (f.comic ?? f).title);
await page.getByRole("button", { name: /^Delete/ }).first().click(); await page.waitForTimeout(500); await shot("home-3");
await page.getByRole("button", { name: "Delete it" }).click(); await page.waitForTimeout(900); console.log("after deleting:", JSON.stringify(await names())); await shot("home-4");
await end();
