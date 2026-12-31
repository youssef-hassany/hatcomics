// Whatever adds or copies something leaves exactly that selected: an arrow key then moves it, and nothing else.
import { drag, drawer, newComic, press, settled, start } from "./lib.mjs";
const { page, shot, end } = await start({ permissions: ["clipboard-read", "clipboard-write"] });
await newComic(page, { title: "Select" });
const all = async () => (await settled(page)).pages[0].elements;
let before = await all();
const seen = (list) => new Map(list.map((e) => [e.id, e]));
let bad = 0;
/** Run something, then nudge. New things should have moved; old ones not. */
async function check(name, run, { moves = true, panel = false } = {}) {
  await run(); await page.waitForTimeout(350);
  const added = await all(); const was = seen(before); const fresh = added.filter((e) => !was.has(e.id));
  await page.keyboard.press("ArrowRight"); const after = await all(); const mid = seen(added);
  const moved = after.filter((e) => mid.has(e.id) && Math.abs(e.x - mid.get(e.id).x) > 0.5);
  const freshIds = new Set(fresh.map((e) => e.id)); const others = moved.filter((e) => !freshIds.has(e.id) && !(panel && e.type === "panel")); const still = fresh.filter((e) => !moved.some((m) => m.id === e.id));
  const ok = fresh.length > 0 && !others.length && (moves ? !still.length : true);
  if (!ok) bad++;
  console.log(`${ok ? "ok " : "BAD"} ${name.padEnd(24)} new: ${fresh.map((e) => e.type).join(",") || "-"}${still.length ? ` | didn't move: ${still.map((e) => e.type)}` : ""}${others.length ? ` | moved too: ${others.map((e) => e.type)}` : ""}`);
  before = after;
}
const tile = async (d, name) => { await drawer(page, d); await page.getByRole("button", { name, exact: true }).and(page.locator("div")).first().click(); await page.waitForTimeout(500); };

const P1 = [620, 200], P3 = [800, 440], P4 = [610, 570], P5 = [800, 570];
await page.mouse.click(...P4);
await check("person", () => tile("People", "Maya"));
await page.keyboard.press("Escape"); await page.mouse.click(...P5);
await check("two people talking", () => tile("Ready-made", "Two people talking"), { moves: false, panel: true });
await page.keyboard.press("Escape"); await page.mouse.click(...P1);
await check("anger mark", () => tile("Effects", "Anger mark"));
await page.keyboard.press("Escape"); await page.mouse.click(...P3);
await check("dropped from a drawer", async () => { await drawer(page, "Drawings"); const t = page.getByRole("button", { name: "Shield", exact: true }).first(); await t.hover(); const b = await t.boundingBox(); await drag(page, [[b.x + 20, b.y + 20], [b.x + 60, b.y + 30], [620, 380]]); await page.waitForTimeout(400); });
await page.keyboard.press("Escape");
await check("dropped a bubble", async () => { await drawer(page, "Bubbles"); const t = page.getByRole("button", { name: "Thought", exact: true }).first(); const b = await t.boundingBox(); await drag(page, [[b.x + 20, b.y + 20], [b.x + 60, b.y + 30], [850, 330]]); await page.waitForTimeout(400); });
await page.keyboard.press("Escape");
// Alt-drag on a panel's border copies the panel with what is in it.
await check("Alt-drag a panel", async () => { await page.mouse.click(543, 560); await page.waitForTimeout(200); await page.keyboard.down("Alt"); await drag(page, [[543, 560], [563, 590], [590, 600]]); await page.keyboard.up("Alt"); await page.waitForTimeout(300); });
await page.keyboard.press("Control+z"); await page.keyboard.press("Control+z"); await drawer(page, "Drawings"); before = await all();
// Several things at once: pick with a box, group, then Alt-drag the group.
await check("Alt-drag a group", async () => { await drag(page, [[532, 278], [912, 468]]); await page.keyboard.press("Control+g"); await page.waitForTimeout(200); await page.keyboard.down("Alt"); await drag(page, [[620, 380], [625, 385], [640, 400]]); await page.keyboard.up("Alt"); await page.waitForTimeout(300); });
await shot("select-2"); console.log(bad ? `${bad} PROBLEMS` : "all right"); await end();
