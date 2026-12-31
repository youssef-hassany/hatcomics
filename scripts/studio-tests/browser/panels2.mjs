// Splitting, joining, another layout with things in the panels, slants, deleting a panel.
import { drawer, newComic, press, settled, start } from "./lib.mjs";
const { page, shot, end } = await start();
await newComic(page, { title: "Panels" });
await page.getByRole("button", { name: /^Two people talking/ }).click(); await page.waitForTimeout(800);
await page.mouse.click(720, 370); await page.waitForTimeout(150);
await page.getByRole("button", { name: /^Running late/ }).click(); await page.waitForTimeout(800);
await page.mouse.click(600, 600); await page.waitForTimeout(150);
await page.getByRole("button", { name: /^Big surprise/ }).click(); await page.waitForTimeout(800);
const n = async () => { const e = (await settled(page)).pages[0].elements; return `${e.filter((x) => x.type === "panel").length} panels, ${e.length} things, loose: ${e.filter((x) => x.type !== "panel" && !x.frameId).length}`; };
console.log(await n()); await shot("panels-1");
await press(page, "Stacked"); await page.waitForTimeout(500); console.log("split:", await n()); await shot("panels-2");
await page.keyboard.press("Control+z"); await page.waitForTimeout(300);
// Hold Shift and click the neighbour to join.
await page.mouse.click(720, 660); await page.waitForTimeout(150);
await page.keyboard.down("Shift"); await page.mouse.click(548, 660); await page.keyboard.up("Shift"); await page.waitForTimeout(300);
await shot("panels-3");
await press(page, "Join into one panel"); await page.waitForTimeout(500); console.log("joined:", await n());
await shot("panels-4");
await drawer(page, "Panels"); await page.waitForTimeout(400); await shot("panels-5");
await page.getByRole("button", { name: "Six panels", exact: true }).click().catch(async () => console.log((await page.getByRole("button").allInnerTexts()).slice(0, 60).join("|")));
await page.waitForTimeout(700); console.log("six:", await n()); await shot("panels-6");
await end();
