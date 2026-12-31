// The "any colour" button of the drawing tools: always in reach, on every width.
import { newComic, start } from "./lib.mjs";
for (const [width, height] of [[390, 760], [320, 640], [820, 1180], [1366, 768]]) {
  const touch = width < 1000; const { page, shot, end } = await start(touch ? { width, height, isMobile: true, hasTouch: true } : { width, height }); await newComic(page, { title: "Plus" });
  for (const [tool, name] of [["Draw", "draw"], ["Paint", "paint"], ["Shapes", "shapes"]]) {
    await page.keyboard.press({ draw: "d", paint: "b", shapes: "r" }[name]); await page.waitForTimeout(500);
    const seen = await page.evaluate(() => [...document.querySelectorAll("[aria-label='Any colour']")].map((b) => { const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest("button"); let c = b.parentElement; while (c && !/auto|scroll/.test(getComputedStyle(c).overflowX)) c = c.parentElement; const k = c?.getBoundingClientRect(); return `${top === b ? "in reach" : "HIDDEN"}${k ? ` (${Math.round(k.right - r.right)} px from the end, row scrolls ${c.scrollWidth - c.clientWidth} px)` : ""}`; }));
    console.log(width, name.padEnd(7), seen.join(" · ") || "no such button"); await shot(`plus-${width}-${name}`);
  }
  // Scrolled to the end, the last colour must not stay underneath.
  await page.keyboard.press("d"); await page.waitForTimeout(400); console.log(width, "scrolled to the end:", await page.evaluate(() => { const b = document.querySelector("[aria-label='Any colour']"); let c = b.parentElement; while (c && !/auto|scroll/.test(getComputedStyle(c).overflowX)) c = c.parentElement; if (c) c.scrollLeft = 999; const last = b.previousElementSibling.getBoundingClientRect(); return `${Math.round(b.getBoundingClientRect().left - last.right)} px between the last colour and the plus`; })); await shot(`plus-${width}-end`);
  await end();
}
