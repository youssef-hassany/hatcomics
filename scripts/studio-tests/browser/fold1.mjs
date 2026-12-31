// A tool's settings can be put away on a computer, and each tool remembers.
import { drag, newComic, press, settled, start } from "./lib.mjs";
const { page, shot, end } = await start();
await newComic(page, { title: "Fold" });
const shown = async () => ({ brush: await page.getByRole("group", { name: "Brush" }).isVisible(), paint: await page.getByRole("group", { name: "Paint colour" }).isVisible(), line: await page.getByRole("group", { name: "Line colour" }).isVisible() });
const bar = (n) => page.getByRole("toolbar").getByRole("button", { name: n, exact: true }).click();
const say = async (w) => console.log(w.padEnd(26), JSON.stringify(await shown()));
await press(page, "Draw"); await say("draw"); await shot("fold-1");
await press(page, "Hide these settings"); await say("hidden"); await page.mouse.move(10, 400); await page.waitForTimeout(200); await shot("fold-2");
await drag(page, [[600, 600], [700, 640], [860, 600]]); const c = await settled(page); console.log("drew low down:", c.pages[0].elements.filter((e) => e.type === "freedraw").length);
await press(page, "Paint"); await say("paint"); await press(page, "Draw"); await say("draw again"); await press(page, "Draw"); await say("clicked twice");
await page.keyboard.press("a"); await say("arrow key"); await bar("Arrow"); await say("folded"); await drag(page, [[560, 600], [640, 640]]); console.log("arrow drawn low down:", (await settled(page)).pages[0].elements.filter((e) => e.type === "arrow").length); await say("select after a shape");
await bar("Shapes"); await say("shapes stay folded"); await bar("Rectangle"); await say("open again"); await page.getByRole("button", { name: "Circle", exact: true }).first().click(); await say("another shape"); await shot("fold-3");
await bar("Cut"); await page.waitForTimeout(150); console.log("hint:", await page.getByText("Drag a line across a panel").isVisible()); await bar("Cut"); console.log("hint after second click:", await page.getByText("Drag a line across a panel").isVisible());
await end();
