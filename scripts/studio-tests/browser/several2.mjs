// Picking several by touch: panels full of art, and things that lie next to the handles of the first one.
import { devices, settled, start } from "./lib.mjs"; import { example } from "./undo-lib.mjs";
const { page, ctx, shot, end } = await start({ width: 820, height: 1180, isMobile: true, hasTouch: true, userAgent: devices["Pixel 7"].userAgent });
const cdp = await ctx.newCDPSession(page); const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
await example(page); const p = (await settled(page)).pages[0]; const z = 664 / p.width; const at = (x, y) => [117 + x * z, 80 + y * z]; const mid = (e, ky = 0.62) => at(e.x + e.width / 2, e.y + e.height * ky);
const hold = async ([x, y]) => { await touch("touchStart", [[x, y]]); await page.waitForTimeout(700); await touch("touchEnd", []); await page.waitForTimeout(350); };
const tap = async ([x, y]) => { await page.waitForTimeout(420); await page.touchscreen.tap(x, y); await page.waitForTimeout(250); };
const more = async () => { await page.getByRole("toolbar", { name: "Quick actions" }).getByRole("button", { name: "More" }).tap(); await page.waitForTimeout(300); const t = (await page.getByRole("menuitem").allInnerTexts()).map((x) => x.split("\n")[0]).join(" | "); await page.keyboard.press("Escape"); await page.waitForTimeout(200); return t; };
const panels = p.elements.filter((e) => e.type === "panel"), who = p.elements.filter((e) => e.type === "character"), said = p.elements.filter((e) => e.type === "balloon");
console.log("panels", panels.length, "people", who.map((e) => panels.findIndex((q) => q.id === e.frameId)).join(","), "bubbles", said.map((e) => panels.findIndex((q) => q.id === e.frameId)).join(","));
// 1. A panel picked, then tap on the person standing in another panel: that panel joins in.
const other = who.find((e) => e.frameId !== panels[3].id && panels.some((q) => q.id === e.frameId));
await hold(at(panels[3].x + panels[3].width * 0.85, panels[3].y + panels[3].height * 0.12)); await page.getByRole("menuitem", { name: "Pick more panels" }).tap(); await tap(mid(other)); await shot("several2-1"); console.log("two panels:", await more());
await tap([90, 600]); await tap([90, 640]); console.log("ended:", !(await page.getByRole("toolbar", { name: "Quick actions" }).isVisible()));
// 2. A person picked, then the bubble above their head, right where the turning handle is.
const b = said.find((m) => who.some((e) => e.frameId === m.frameId)); const near = who.filter((e) => e.frameId === b.frameId).sort((m, n) => Math.abs(m.x - b.x) - Math.abs(n.x - b.x))[0];
await hold(mid(near)); await page.getByRole("menuitem", { name: "Pick more things" }).tap(); await tap([mid(near)[0], at(0, near.y)[1] - 26]); await shot("several2-2");
await tap(mid(b, 0.5)); await shot("several2-3"); console.log("person and bubble:", await more());
// 3. Tapping a picked one near its corner takes it out again.
const corner = at(near.x + near.width * 0.9, near.y + near.height * 0.93); await tap(corner); await shot("several2-4"); console.log("one left:", (await more()).includes("Group") ? "no" : "yes");
await end();
