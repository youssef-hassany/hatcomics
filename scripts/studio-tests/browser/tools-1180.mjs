// Opening and putting away a tool's settings at 1180×820.
import { start } from "./lib.mjs"; import { example } from "./undo-lib.mjs";
const { page, shot, end } = await start({ width: 1180, height: 820, hasTouch: true });
await example(page); await shot("tools-1180-a");
const draw = page.getByRole("toolbar").getByRole("button", { name: "Draw", exact: true });
await draw.click(); await page.waitForTimeout(300); await shot("tools-1180-b");
const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); console.log("sideways scroll:", wide, "phone layout:", await page.getByRole("button", { name: "Hide these settings" }).isVisible() ? "no" : "yes");
await draw.click(); await page.waitForTimeout(200); console.log("put away:", !(await page.getByRole("group", { name: "Brush" }).isVisible()));
await end();
