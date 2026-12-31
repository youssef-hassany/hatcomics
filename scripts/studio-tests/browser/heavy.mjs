// A crowded page: how smooth is dragging, panning and typing?
import { at, drag, newComic, press, settled, start } from "./lib.mjs";
const { page, shot, end } = await start();
await newComic(page, { title: "Heavy" });
const tiles = ["Two people talking", "Running late", "By the Nile", "Hero landing", "Alone in the rain"]; const spots = [[640, 180], [830, 180], [720, 370], [620, 570], [830, 570]];
for (let i = 0; i < 5; i++) { await page.mouse.click(...spots[i]); await page.getByRole("button", { name: new RegExp("^" + tiles[i]) }).click(); await page.waitForTimeout(450); }
await page.keyboard.press("Escape"); await page.keyboard.press("Escape"); await page.waitForTimeout(200); await page.keyboard.press("Shift+Digit1"); await page.waitForTimeout(200);
await page.keyboard.press("d"); // ink all over
const t0 = Date.now(); for (let i = 0; i < 45; i++) { const x = 560 - 142 + (i % 9) * 40, y = 100 + Math.floor(i / 9) * 110; await drag(page, [[x, y], [x + 20, y + 30], [x + 5, y + 60], [x + 30, y + 90]], { steps: 3 }); }
console.log("45 strokes in", Date.now() - t0, "ms;", (await settled(page)).pages[0].elements.length, "elements");
// Frame times while dragging a person, panning, drawing, typing.
const measure = async (what, act) => {
  await page.evaluate(() => { window.__f = []; let last = performance.now(); const tick = (t) => { window.__f.push(t - last); last = t; window.__r = requestAnimationFrame(tick); }; window.__r = requestAnimationFrame(tick); });
  await act();
  const f = await page.evaluate(() => { cancelAnimationFrame(window.__r); return window.__f.slice(2); });
  f.sort((a, b) => a - b); console.log(`${what}: ${f.length} frames, middle ${f[f.length >> 1].toFixed(0)} ms, slowest tenth ${f[Math.floor(f.length * 0.9)].toFixed(0)} ms, worst ${f.at(-1).toFixed(0)} ms`);
};
await page.keyboard.press("v");
const person = [520, 330];
await page.mouse.click(...person); await page.waitForTimeout(200); await shot("heavy-1");
await measure("dragging", async () => { await page.mouse.move(...person); await page.mouse.down(); for (let i = 0; i < 90; i++) await page.mouse.move(person[0] + Math.sin(i / 8) * 60, person[1] + Math.cos(i / 8) * 25); await page.mouse.up(); });
await measure("panning", async () => { await page.keyboard.down("Space"); await page.mouse.down(); for (let i = 0; i < 90; i++) await page.mouse.move(person[0] + i, person[1] + Math.sin(i / 9) * 60); await page.mouse.up(); await page.keyboard.up("Space"); });
await measure("zooming", async () => { await page.keyboard.down("Control"); for (let i = 0; i < 40; i++) { await page.mouse.wheel(0, i < 20 ? -60 : 60); await page.waitForTimeout(16); } await page.keyboard.up("Control"); });
await page.keyboard.press("Shift+Digit1"); await page.keyboard.press("d");
await measure("drawing", async () => { await page.mouse.move(430, 600); await page.mouse.down(); for (let i = 0; i < 90; i++) await page.mouse.move(430 + i * 3, 600 + Math.sin(i / 6) * 30); await page.mouse.up(); });
await end();
