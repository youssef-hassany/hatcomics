import { example } from "./undo-lib.mjs"; import { start, url, WORK } from "./lib.mjs";
const { page, end } = await start(); const t0 = Date.now(); let step = ""; const at = () => `${((Date.now() - t0) / 1000).toFixed(1)}s [${step}]`;
page.on("requestfailed", (r) => { if (!/clerk|google|adtraffic|doubleclick/.test(r.url())) console.log(at(), "failed", r.url().slice(0, 90), r.failure()?.errorText, r.resourceType()); });
page.on("console", (m) => m.type() === "error" && !/Clerk|google/.test(m.text()) && console.log(at(), "error", m.text().slice(0, 120), m.location().url?.slice(0, 90)));
step = "example"; await example(page); step = "read"; await page.getByRole("button", { name: /^Read it/ }).click(); await page.waitForTimeout(1800); step = "close"; await page.keyboard.press("Escape"); await page.waitForTimeout(1200);
step = "read again, close at once"; await page.getByRole("button", { name: /^Read it/ }).click(); await page.waitForTimeout(120); await page.keyboard.press("Escape"); await page.waitForTimeout(1200);
step = "leave"; await page.getByRole("link", { name: "Back to your comics" }).click(); await page.getByText("Start a new comic").waitFor(); await page.waitForTimeout(1200);
step = "reader page"; await page.goto(`${url}/studio/reader`); await page.waitForTimeout(1500); await page.locator("input[type=file]").setInputFiles(`${WORK}/out/comic.cbz`); await page.locator("[role=dialog][aria-label^=Reading]").waitFor({ timeout: 15000 }); await page.waitForTimeout(1500); step = "reader page: closed"; await page.keyboard.press("Escape"); await page.waitForTimeout(1200);
await end();
