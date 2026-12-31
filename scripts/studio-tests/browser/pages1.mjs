// Pages: add, copy, move, delete, undo.
import { drawer, newComic, press, settled, start } from "./lib.mjs";
const { page, shot, end } = await start();
await newComic(page, { title: "Pages" });
await drawer(page, "Ready-made");
await page.getByRole("button", { name: /^Two people talking/ }).click(); await page.waitForTimeout(700); await page.keyboard.press("Escape");
const say = async (what) => { const c = await settled(page); const ids = c.pages.flatMap((p) => [p.id, ...p.elements.map((e) => e.id)]); console.log(`${what}: ${c.pages.map((p) => `${p.elements.filter((e) => e.type === "panel").length}p+${p.elements.filter((e) => e.type !== "panel").length}`).join(" | ")}${new Set(ids).size === ids.length ? "" : "  SAME ID TWICE"}  ·  ${(await page.getByRole("button", { name: "All pages" }).first().innerText())}`); };
await say("start");
await drawer(page, "Pages"); await page.waitForTimeout(300); await shot("pages-1");
const act = async (name) => { await page.getByRole("button", { name, exact: true }).first().click(); await page.waitForTimeout(350); };
await act("Duplicate page"); await say("copied page 1");
await act("Add a page after this one"); await shot("pages-2"); await act("Four panels"); await say("added four panels");
await act("Move earlier"); await say("moved it earlier"); await act("Move earlier"); await say("and first"); await shot("pages-3");
await act("Move later"); await say("later again");
await act("Delete page"); await say("deleted it");
await page.keyboard.press("Control+z"); await say("undone"); await page.keyboard.press("Control+Shift+z"); await say("done again");
await page.keyboard.press("PageUp"); await page.waitForTimeout(300); await say("page up"); await page.keyboard.press("PageDown"); await page.waitForTimeout(300); await say("page down");
await act("Page 1"); await say("clicked page 1"); await act("Delete page"); await act("Delete page"); await say("deleted all"); await shot("pages-4");
await end();
