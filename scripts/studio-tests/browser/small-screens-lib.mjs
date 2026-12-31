import { start } from "./lib.mjs"; import { example } from "./undo-lib.mjs";
export async function check(name, width, height) {
  const { page, shot, end } = await start({ width, height, hasTouch: true, isMobile: true });
  await example(page);
  const look = async (w) => { await page.waitForTimeout(400); const r = await page.evaluate(() => { const b = (e) => { if (!e) return "-"; const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }; const m = document.querySelector("main").getBoundingClientRect(); const t = [...document.querySelectorAll('[aria-label="Drawing tools"] button')].map((x) => x.getBoundingClientRect()); return `stage ${b(document.querySelector("[role=application]"))} library ${b(document.querySelector("section[aria-label=People], section[aria-label=Pages]"))} settings ${b(document.querySelector("aside"))} tools ${Math.round(Math.min(...t.map((x) => x.width)))}px wide, inside: ${t.every((x) => x.left >= m.left - 1 && x.right <= m.right + 1)} window ${innerWidth}`; }); console.log(name, w.padEnd(9), r); };
  await look("opened"); await shot(`${name}-1`);
  await page.getByRole("navigation", { name: "Library" }).getByRole("button", { name: "People" }).click(); await look("people"); await shot(`${name}-2`);
  if (await page.getByRole("button", { name: "See it as data" }).isVisible()) await page.getByRole("button", { name: "See it as data" }).click(); else { await page.getByRole("button", { name: "More" }).first().click(); await page.getByRole("menuitem", { name: /Page settings/ }).click(); }
  await look("settings"); await shot(`${name}-3`); await end();
}
