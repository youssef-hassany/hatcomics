// A photo from the computer, each filter, tracing it, then dropping one on the page.
import fs from "node:fs";
import { drawer, newComic, press, settled, start, REPO } from "./lib.mjs";
const { page, shot, end } = await start();
await newComic(page, { title: "Photos" });
await page.mouse.click(720, 370);
await drawer(page, "Photos"); await shot("photo-0");
await page.locator("input[type=file]").first().setInputFiles(`${REPO}/public/wolverine-comics.jpg`); await page.waitForTimeout(1500);
await shot("photo-1");
const im = async () => { const e = (await settled(page)).pages[0].elements.filter((e) => e.type === "image"); return e.map((x) => `${Math.round(x.width)}x${Math.round(x.height)} ${x.filter?.kind ?? x.filter ?? ""}`).join(" | "); };
console.log("added:", await im());
const names = (await page.locator("aside, [aria-label='Edit']").last().getByRole("button").allInnerTexts()).map((t) => t.trim()).filter(Boolean); console.log("buttons:", names.join(" · "));
for (const [i, f] of ["Comic", "Ink", "Halftone", "Trace"].entries()) { const b = page.getByRole("button", { name: new RegExp(`^${f}`, "i") }).first(); if (!(await b.count())) { console.log("no button", f); continue; } const t = Date.now(); await b.click(); await page.waitForTimeout(900); console.log(f, await im(), Date.now() - t - 900 - 150, "ms"); await shot(`photo-${i + 2}`); }
const data = fs.readFileSync(`${REPO}/public/wolverine-comics.jpg`).toString("base64");
await page.evaluate(async (b64) => {
  const blob = await (await fetch("data:image/jpeg;base64," + b64)).blob(); const dt = new DataTransfer(); dt.items.add(new File([blob], "p.jpg", { type: "image/jpeg" }));
  const el = document.querySelector("[role=application]"); const o = { bubbles: true, cancelable: true, clientX: 830, clientY: 570, dataTransfer: dt };
  el.dispatchEvent(new DragEvent("dragenter", o)); el.dispatchEvent(new DragEvent("dragover", o)); el.dispatchEvent(new DragEvent("drop", o));
}, data);
await page.waitForTimeout(1500); console.log("dropped:", await im()); await shot("photo-6");
await page.reload({ waitUntil: "domcontentloaded" }); await page.getByRole("application").waitFor(); await page.waitForTimeout(2000); await shot("photo-7");
await end();
