import { drag, drawer, newComic, press, settled, start } from "./lib.mjs";
const { page, shot, end } = await start();
await newComic(page, { title: "Three" });
const list = async () => (await settled(page)).pages[0].elements.filter((e) => e.type !== "panel").map((e) => `${e.type} ${Math.round(e.x)},${Math.round(e.y)} g:${e.groupIds.map((g) => g.slice(0, 3))}`).join(" | ");
await page.keyboard.press("a"); await page.waitForTimeout(200); await shot("three-1"); await drag(page, [[560, 600], [640, 640]]); await shot("three-2"); console.log("arrow:", await list());
await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
await page.mouse.click(800, 440); await drawer(page, "Drawings"); 
for (const [n, x, y] of [["Shield", 620, 380], ["Bomb", 800, 400]]) { const t = page.getByRole("button", { name: n, exact: true }).first(); const b = await t.boundingBox(); await drag(page, [[b.x + 20, b.y + 20], [b.x + 60, b.y + 30], [x, y]]); await page.waitForTimeout(300); }
await page.keyboard.press("Escape"); console.log("two:", await list());
await drag(page, [[532, 278], [912, 468]]); await shot("three-3"); await page.keyboard.press("Control+g"); await page.waitForTimeout(200); console.log("grouped:", await list());
await page.keyboard.down("Alt"); await drag(page, [[620, 380], [625, 385], [640, 400]]); await page.keyboard.up("Alt"); console.log("copied:", await list()); await shot("three-4");
await end();
