// Opening and putting away a tool's settings at 1920×1080.
import { start } from "./lib.mjs"; import { example } from "./undo-lib.mjs";
const { page, shot, end } = await start({ width: 1920, height: 1080, hasTouch: false });
await example(page); await shot("tools-1920-a");
const draw = page.getByRole("toolbar").getByRole("button", { name: "Draw", exact: true });
await draw.click(); await page.waitForTimeout(300); await shot("tools-1920-b");
const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); console.log("sideways scroll:", wide, "phone layout:", await page.getByRole("button", { name: "Hide these settings" }).isVisible() ? "no" : "yes");
await draw.click(); await page.waitForTimeout(200); console.log("put away:", !(await page.getByRole("group", { name: "Brush" }).isVisible()));
await end();
