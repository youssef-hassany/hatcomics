import { drag, drawer, newComic, press, settled, start, url } from "./lib.mjs";
export { drag, drawer, newComic, press, settled, start, url };
/** Open the finished example. */
export async function example(page) {
  await page.goto(`${url}/studio/creator`, { waitUntil: "domcontentloaded", timeout: 40000 });
  await page.locator("form:not([inert])").filter({ hasText: "Start a new comic" }).waitFor({ timeout: 40000 });
  await page.getByRole("button", { name: /Take one apart/ }).click();
  await page.getByRole("application").waitFor({ timeout: 25000 }); await page.waitForTimeout(1200);
}
/** Page 1 at 33%: page units to screen. */
export async function mapper(page) {
  const c = await settled(page); const r = await page.evaluate(() => { const m = document.querySelector("[role=application]").getBoundingClientRect(); return { x: m.x, y: m.y, w: m.width, h: m.height }; });
  const p = c.pages[0]; const k = Math.min((r.w - 40) / p.width, (r.h - 60) / p.height); return { r, k, p };
}
export function tester(page) {
  let bad = 0; const strip = (c) => JSON.stringify({ t: c.title, d: c.direction, p: c.pages });
  const firstDiff = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return `…${a.slice(Math.max(0, i - 50), i + 50)}  ≠  …${b.slice(Math.max(0, i - 50), i + 50)}`; };
  async function step(name, run) {
    const before = strip(await settled(page));
    try { await run(); } catch (e) { bad++; console.log("BAD", name.padEnd(28), "could not do it:", String(e.message).split("\n")[0].slice(0, 150)); return; }
    await page.waitForTimeout(250); const after = strip(await settled(page));
    if (after === before) { bad++; return console.log("BAD", name.padEnd(28), "changed nothing"); }
    await page.evaluate(() => document.activeElement?.blur?.());
    await page.keyboard.press("Control+z"); await page.waitForTimeout(120); const undone = strip(await settled(page));
    await page.keyboard.press("Control+Shift+z"); await page.waitForTimeout(120); const redone = strip(await settled(page));
    const ok = undone === before && redone === after; if (!ok) bad++;
    console.log(ok ? "ok " : "BAD", name.padEnd(28), undone === before ? "" : `undo differs: ${firstDiff(before, undone)}`, redone === after ? "" : `redo differs: ${firstDiff(after, redone)}`);
  }
  return { step, done: () => console.log(bad ? `${bad} PROBLEMS` : "all right") };
}
