// How heavy is the start page, and how quickly does the editor open?
import { start, url, press } from "./lib.mjs";
const { page, shot, end } = await start();
let bytes = 0, files = 0; const names = [];
const cdp = await page.context().newCDPSession(page); await cdp.send("Network.enable"); const types = {}; cdp.on("Network.responseReceived", (e) => (types[e.requestId] = e)); cdp.on("Network.loadingFinished", (e) => { const r = types[e.requestId]; if (r?.type === "Script" && r.response.url.includes("/_next/")) { bytes += e.encodedDataLength; files++; } });
const say = (w) => { console.log(`${w}: ${files} scripts, ${Math.round(bytes / 1024)} KB`); };
await page.goto(url + "/studio/creator", { waitUntil: "load", timeout: 40000 }); await page.waitForTimeout(1500); say("start page");
await page.locator("form:not([inert])").filter({ hasText: "Start a new comic" }).waitFor();
await page.getByLabel("Title").click(); await page.waitForTimeout(1200); say("after touching the form");
await page.getByLabel("Title").fill("Quick"); const t = Date.now(); await press(page, "Start"); await page.getByRole("application").waitFor({ timeout: 20000 }); console.log("editor open after", Date.now() - t, "ms"); await page.waitForTimeout(1500); say("in the editor");
await press(page, "Read it"); await page.waitForTimeout(1500); await page.keyboard.press("p"); await page.waitForTimeout(800); await page.keyboard.press("Escape"); await page.waitForTimeout(400);
await page.goto(url + "/studio/creator", { waitUntil: "load" }); await page.waitForTimeout(1500); await shot("load-1");
await end();
