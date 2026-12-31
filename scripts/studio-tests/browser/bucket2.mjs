// Paint: a blob with a visible gap, one crossing the panel's edge, the background around a blob, a tight corner.
import { drag, newComic, press, settled, start } from "./lib.mjs";
const { page, shot, end } = await start({ browser: process.argv[2] ?? "chromium" });
await newComic(page, { title: "Bucket" }); await page.keyboard.press("Escape"); await page.keyboard.press("Escape"); await page.waitForTimeout(300);
const box = await page.getByRole("application").boundingBox(); console.log(JSON.stringify(box));
await page.keyboard.press("Shift+Digit1"); await page.waitForTimeout(300);
await page.keyboard.press("d");
// Where the page is now: middle of the stage.
const cx = box.x + box.width / 2, x0 = cx - 198, y0 = 80; const q = (x, y) => [x0 + x * 0.33, y0 + y * 0.33];
const blob = (x, y, r, gap, n = 26) => Array.from({ length: n }, (_, i) => { const a = gap / r + ((Math.PI * 2 - gap / r) * i) / (n - 1) - Math.PI / 2; return q(x + Math.cos(a) * r * (1 + Math.sin(a * 3) * 0.08), y + Math.sin(a) * r); });
await drag(page, blob(300, 300, 150, 16), { steps: 2 });   // 16 unit gap in panel 1
await drag(page, blob(900, 850, 170, 24), { steps: 2 });   // 24 unit gap in the wide panel
await drag(page, blob(440, 1450, 170, 0), { steps: 2 });   // closed, crosses the panel's edge
await drag(page, blob(900, 1450, 150, 0), { steps: 2 });   // closed: paint around it
await page.keyboard.press("b");
const polys = async () => { const e = (await settled(page)).pages[0].elements; return `${e.filter((x) => x.type === "line").length} fills, ${e.filter((x) => x.type === "panel" && x.backgroundColor !== "#ffffff").length} painted panels`; };
for (const [n, p] of [["gap 16", q(300, 300)], ["gap 24", q(900, 850)], ["over the edge", q(330, 1450)], ["around", q(740, 1250)]]) { const t = Date.now(); await page.mouse.click(...p); console.log(n, "→", await polys()); }
await shot("bucket-" + (process.argv[2] ?? "chromium"));
await end();
