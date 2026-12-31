// Shared by every browser test. Start them through ../run.sh, which sets the work folder.
import fs from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
if (!process.env.STUDIO_TEST_WORK) throw new Error("Run the tests through run.sh (or set STUDIO_TEST_WORK to a work folder).");
/** Screenshots, exported files and the test tools live here, outside the project. */
export const WORK = process.env.STUDIO_TEST_WORK;
export const HERE = fileURLToPath(new URL(".", import.meta.url));
export const REPO = fileURLToPath(new URL("../../../", import.meta.url));
for (const d of ["shots", "out"]) fs.mkdirSync(`${WORK}/${d}`, { recursive: true });
const { chromium, firefox, devices } = createRequire(`${WORK}/package.json`)("playwright");
export { devices };
export const url = process.env.SITE ?? "http://localhost:3471";
/** A browser page that collects errors. */
export async function start({ width = 1366, height = 768, browser = "chromium", ...more } = {}) {
  const b = await (browser === "firefox" ? firefox : chromium).launch();
  const ctx = await b.newContext({ viewport: { width, height }, acceptDownloads: true, ...more });
  // Never load the site's ads or analytics from a test.
  await ctx.route(/googlesyndication|doubleclick|google-analytics|googletagmanager|googleadservices|adtrafficquality|clarity\.ms|posthog|vercel-insights|fundingchoices/, (r) => r.abort());
  // The development badge covers a button on phones.
  await ctx.addInitScript(() => document.addEventListener("DOMContentLoaded", () => { const e = document.createElement("style"); e.textContent = "nextjs-portal{display:none}"; document.head.append(e); }));
  if (process.env.MAC) await ctx.addInitScript(() => Object.defineProperty(navigator, "platform", { get: () => "MacIntel" }));
  const page = await ctx.newPage();
  page.setDefaultTimeout(5000);
  const logs = [];
  const skip = /Clerk|Skipping auto-scroll|scroll-behavior: smooth|bounce tracker|downloadable font|AdSense|adsbygoogle|DevTools|googlesyndication|glyf: Glyph bbox|ERR_FAILED|NS_ERROR/;
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && !skip.test(m.text()) && logs.push(`${m.type()}: ${m.text().slice(0, 500)}`));
  page.on("pageerror", (e) => logs.push(`PAGEERROR ${e.message.slice(0, 500)}`));
  const shot = (name, o = {}) => page.screenshot({ path: `${WORK}/shots/${name}.png`, ...o });
  process.on("uncaughtException", async (e) => {
    console.log("FAILED", String(e.message).slice(0, 400), "\n", [...new Set(logs)].join("\n"));
    await page.screenshot({ path: `${WORK}/shots/failed.png` }).catch(() => {});
    process.exit(1);
  });
  const end = async () => {
    const all = [...new Set(logs)];
    console.log(all.length ? `LOGS\n${all.join("\n")}` : "no errors in the console");
    await b.close();
  };
  return { b, ctx, page, logs, shot, end };
}
/** Make a comic from the start page and wait for the editor. */
export async function newComic(page, { size, title, rtl } = {}) {
  await page.goto(`${url}/studio/creator`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.getByRole("button", { name: "Start", exact: true }).waitFor({ timeout: 40000 });
  await page.locator("form:not([inert])").filter({ hasText: "Start a new comic" }).waitFor({ timeout: 40000 }); // hydration
  await page.waitForTimeout(150);
  if (title) await page.getByLabel("Title").fill(title);
  if (size) await page.getByRole("button", { name: new RegExp(`^${size}`) }).click();
  if (rtl) await page.getByRole("button", { name: "Right to left" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("application").waitFor({ timeout: 25000 });
  await page.waitForTimeout(900);
}
/** Open a drawer of the library. */
export async function drawer(page, name) {
  const t = page.getByRole("button", { name, exact: true }).first();
  if ((await t.getAttribute("aria-pressed")) !== "true" && (await t.getAttribute("aria-expanded")) !== "true") await t.click();
  await page.waitForTimeout(500);
}
export const press = (page, name) => page.getByRole("button", { name, exact: true }).first().click();
export async function drag(page, pts, { hold = 0, steps = 6 } = {}) {
  await page.mouse.move(...pts[0]);
  await page.mouse.down();
  for (const p of pts.slice(1)) await page.mouse.move(...p, { steps });
  if (hold) await page.waitForTimeout(hold);
  await page.mouse.up();
  await page.waitForTimeout(200);
}
/** What was saved for the newest comic. */
export const saved = (page) =>
  page.evaluate(
    () =>
      new Promise((ok, no) => {
        const r = indexedDB.open("hatcomics-studio");
        r.onerror = no;
        r.onsuccess = () => {
          const q = r.result.transaction("comics").objectStore("comics").getAll();
          q.onsuccess = () => ok(q.result.sort((a, b) => b.updated - a.updated)[0]);
        };
      })
  );

/** What was saved, once the editor says it has finished saving. */
export async function settled(page) {
  await page.waitForTimeout(150);
  await page.getByText("Saved on this device").waitFor({ timeout: 15000 });
  return saved(page);
}
/** A real key press from an Arabic keyboard: `key` is what it writes, `code` the key itself. */
export async function arabicKey(page, cdp, key, code, mods = 0) {
  const vk = code.startsWith("Key") ? code.charCodeAt(3) : code === "Space" ? 32 : 0;
  await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key, code, text: mods ? undefined : key, windowsVirtualKeyCode: vk, modifiers: mods });
  await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk, modifiers: mods });
}
/** Page units to the screen, for a page 1200 wide shown whole at 1366×768. */
export const at = (x, y, s = 396 / 1200) => [524.5 + x * s, 80 + y * s];
