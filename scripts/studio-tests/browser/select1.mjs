// Whatever adds or copies something leaves exactly that selected: an arrow key then moves it, and nothing else.
import { drag, drawer, newComic, press, settled, start } from "./lib.mjs";
const { page, shot, end } = await start({ permissions: ["clipboard-read", "clipboard-write"] });
await newComic(page, { title: "Select" });
const all = async () => (await settled(page)).pages[0].elements;
let before = await all();
const seen = (list) => new Map(list.map((e) => [e.id, e]));
let bad = 0;
/** Run something, then nudge. New things should have moved; old ones not. */
async function check(name, run, { moves = true } = {}) {
  await run(); await page.waitForTimeout(350);
  const added = await all(); const was = seen(before); const fresh = added.filter((e) => !was.has(e.id));
  await page.keyboard.press("ArrowRight"); const after = await all(); const mid = seen(added);
  const moved = after.filter((e) => mid.has(e.id) && Math.abs(e.x - mid.get(e.id).x) > 0.5);
  const freshIds = new Set(fresh.map((e) => e.id)); const others = moved.filter((e) => !freshIds.has(e.id)); const still = fresh.filter((e) => !moved.some((m) => m.id === e.id));
  const ok = fresh.length > 0 && !others.length && (moves ? !still.length : true);
  if (!ok) bad++;
  console.log(`${ok ? "ok " : "BAD"} ${name.padEnd(24)} new: ${fresh.map((e) => e.type).join(",") || "-"}${still.length ? ` | didn't move: ${still.map((e) => e.type)}` : ""}${others.length ? ` | moved too: ${others.map((e) => e.type)}` : ""}`);
  before = after;
}
const tile = async (d, name) => { await drawer(page, d); await page.getByRole("button", { name, exact: true }).and(page.locator("div")).first().click(); await page.waitForTimeout(500); };
const P1 = [620, 200], P3 = [800, 440], P4 = [610, 570], P5 = [800, 570];
await page.mouse.click(...P3);
await check("drawing", () => tile("Drawings", "Bomb"));
await check("Ctrl D", () => page.keyboard.press("Control+d"));
await check("Ctrl C, V", async () => { await page.keyboard.press("Control+c"); await page.waitForTimeout(250); await page.keyboard.press("Control+v"); });
await page.keyboard.press("Escape"); await page.mouse.click(...P4);
await check("sound", () => tile("Sounds", "Punch"));
await page.keyboard.press("Escape"); await page.mouse.click(...P5);
await check("mock-up", () => tile("Mock-ups", "Waving"));
await page.keyboard.press("Escape"); await page.mouse.click(...P1);
await check("bubble", () => tile("Bubbles", "Speech"));
await page.keyboard.press("Escape");
await check("rectangle", async () => { await page.keyboard.press("r"); await drag(page, [[560, 500], [600, 530]]); });
await check("arrow", async () => { await page.keyboard.press("a"); await drag(page, [[560, 490], [640, 540]]); });
await page.keyboard.press("Escape");
await check("new panel", async () => { await page.keyboard.press("n"); await drag(page, [[850, 120], [895, 180]]); });
await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
await shot("select-1"); console.log(bad ? `${bad} PROBLEMS` : "all right"); await end();
