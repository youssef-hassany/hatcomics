// Leaving with a dialog or the reader open: the next page must scroll again.
import { press, start, url } from "./lib.mjs"; import { example } from "./undo-lib.mjs";
const { page, shot, end } = await start({ width: 1100, height: 600 });
const scrolls = async () => page.evaluate(async () => { scrollTo(0, 0); scrollTo(0, 300); await new Promise((r) => setTimeout(r, 100)); const y = scrollY; scrollTo(0, 0); return `${y > 100 ? "scrolls" : "STUCK"} (${getComputedStyle(document.documentElement).overflow} / ${getComputedStyle(document.body).overflow})`; });
await example(page); console.log("in the editor:", await scrolls());
await press(page, "Export"); await page.waitForTimeout(300); await page.goBack(); await page.waitForTimeout(1500); console.log("back with a dialog open:", page.url().replace(url, ""), await scrolls());
await page.goForward(); await page.getByRole("application").waitFor(); await page.waitForTimeout(1200);
await press(page, "Read it"); await page.waitForTimeout(1200); await page.goBack(); await page.waitForTimeout(1500); console.log("back with the reader open:", page.url().replace(url, ""), await scrolls());
await page.goForward(); await page.getByRole("application").waitFor(); await page.waitForTimeout(1200); await press(page, "Read it"); await page.waitForTimeout(800); await page.keyboard.press("Escape"); await page.waitForTimeout(400); console.log("reader closed, editor there:", await page.getByRole("application").isVisible(), await scrolls());
await page.getByRole("link", { name: "Back to your comics" }).click(); await page.waitForTimeout(1500); console.log("left normally:", await scrolls());
await end();
