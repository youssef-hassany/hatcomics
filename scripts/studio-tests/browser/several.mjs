// Picking several things by touch, on a tablet held upright: group them, join two panels.
import { devices, settled, start } from "./lib.mjs"; import { example } from "./undo-lib.mjs";
const { page, ctx, shot, end } = await start({ width: 820, height: 1180, isMobile: true, hasTouch: true, userAgent: devices["Pixel 7"].userAgent });
const cdp = await ctx.newCDPSession(page); const touch = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
await example(page); const p = (await settled(page)).pages[0]; const z = 664 / p.width; const at = (x, y) => [117 + x * z, 80 + y * z]; const mid = (e, ky = 0.62) => at(e.x + e.width / 2, e.y + e.height * ky);
const who = p.elements.filter((e) => e.type === "character"); const panels = p.elements.filter((e) => e.type === "panel");
const hold = async ([x, y]) => { await touch("touchStart", [[x, y]]); await page.waitForTimeout(700); await touch("touchEnd", []); await page.waitForTimeout(350); };
const tap = async ([x, y]) => { await page.waitForTimeout(420); await page.touchscreen.tap(x, y); await page.waitForTimeout(200); };
await hold(mid(who[1])); await shot("several-1"); await page.getByRole("menuitem", { name: "Pick more things" }).tap(); await tap(mid(who[2])); await shot("several-2");
await tap(at(panels[2].x + panels[2].width * 0.45, panels[2].y + panels[2].height * 0.8)); // the panel behind: ignored
await page.getByRole("toolbar", { name: "Quick actions" }).getByRole("button", { name: "More" }).tap(); await page.waitForTimeout(300); console.log("menu:", (await page.getByRole("menuitem").allInnerTexts()).map((t) => t.split("\n")[0]).join(" | "));
await page.getByRole("menuitem", { name: /^Group/ }).tap(); await page.waitForTimeout(300); let c = await settled(page); console.log("in a group:", c.pages[0].elements.filter((e) => e.groupIds.length).map((e) => e.type).join(","));
await tap(mid(who[0])); console.log("after that a tap picks one:", await page.getByRole("toolbar", { name: "Quick actions" }).isVisible());
await tap([90, 600]); await tap([90, 640]);
await hold(at(panels[3].x + panels[3].width * 0.85, panels[3].y + panels[3].height * 0.12)); await shot("several-3"); console.log("menu on a panel:", (await page.getByRole("menuitem").allInnerTexts()).map((t) => t.split("\n")[0]).slice(0, 5).join(" | "));
await page.getByRole("menuitem", { name: "Pick more panels" }).tap(); await tap(at(panels[4].x + panels[4].width * 0.12, panels[4].y + panels[4].height * 0.1)); await shot("several-4");
await page.getByRole("toolbar", { name: "Quick actions" }).getByRole("button", { name: "More" }).tap(); await page.waitForTimeout(300); await page.getByRole("menuitem", { name: "Join into one panel" }).tap(); await page.waitForTimeout(400); c = await settled(page); console.log("panels:", panels.length, "→", c.pages[0].elements.filter((e) => e.type === "panel").length); await shot("several-5");
await end();
