// Key names on a Mac.
import { drawer, start } from "./lib.mjs"; import { example } from "./undo-lib.mjs";
process.env.MAC = "1"; const { page, shot, end } = await start(); await example(page);
console.log((await page.locator("header button[aria-label]").evaluateAll((l) => l.map((b) => b.ariaLabel))).join(" | ")); await page.mouse.click(835, 200, { button: "right" }); await page.waitForTimeout(400); console.log((await page.getByRole("menuitem").allInnerTexts()).map((t) => t.replace(/\n+/g, " ")).join(" | ")); await page.keyboard.press("Escape");
await page.getByRole("button", { name: /^Keyboard shortcuts/ }).click(); await page.waitForTimeout(500); console.log((await page.locator("dl").allInnerTexts()).join(" ").replace(/\n+/g, " ")); await shot("mac1"); await page.keyboard.press("Escape"); await end();
