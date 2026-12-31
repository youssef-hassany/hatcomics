// Drawing: a shaky line, a circle held still, a rectangle, mirror, eraser, bucket.
import { newComic, start } from "./lib.mjs";
const { page, shot, end } = await start();
await newComic(page, { title: "Draw 1" });
const pick = (n) => page.getByRole("button", { name: n, exact: true }).first().click();
const path = async (pts, hold = 0) => { await page.mouse.move(...pts[0]); await page.mouse.down(); for (const p of pts.slice(1)) { await page.mouse.move(...p); } if (hold) await page.waitForTimeout(hold); await page.mouse.up(); await page.waitForTimeout(150); };
await pick("Draw");
await page.waitForTimeout(500);
await shot("draw-0");
const N = 46;
// shaky wave
await path(Array.from({ length: N }, (_, i) => [560 + i * 4, 140 + Math.sin(i / 6) * 14 + (i % 3) * 1.8]));
// rough circle, held at the end
await path(Array.from({ length: N + 1 }, (_, i) => [620 + Math.cos((i / N) * 6.28) * (34 + (i % 4)), 215 + Math.sin((i / N) * 6.28) * (32 + (i % 3))]), 800);
// rough rectangle, held
const rect = [[560, 300], [600, 302], [640, 299], [690, 301], [691, 330], [689, 360], [690, 392], [650, 390], [610, 393], [561, 391], [559, 360], [561, 330], [560, 302]];
const dense = rect.flatMap((p, i) => (i ? Array.from({ length: 6 }, (_, k) => [rect[i - 1][0] + ((p[0] - rect[i - 1][0]) * (k + 1)) / 6, rect[i - 1][1] + ((p[1] - rect[i - 1][1]) * (k + 1)) / 6]) : [p]));
await path(dense, 800);
// a free closed blob, not held
await path(Array.from({ length: N + 1 }, (_, i) => [800 + Math.cos((i / N) * 6.28) * (50 + Math.sin(i / 2) * 6), 350 + Math.sin((i / N) * 6.28) * 40]));
await shot("draw-1");
await pick("Paint");
await page.waitForTimeout(500);
await shot("draw-2-paint");
await page.mouse.click(620, 215); await page.waitForTimeout(500);
await page.mouse.click(800, 350); await page.waitForTimeout(700);
await shot("draw-3-painted");
await pick("Eraser"); await page.waitForTimeout(300);
await path(Array.from({ length: 20 }, (_, i) => [600 + i * 3, 110 + i * 3]));
await page.waitForTimeout(300);
await shot("draw-4-erased");
await end();
