// Every drawer, tool and settings panel: does any control stick out of its box or the screen, or lie under something else?
import { newComic, start } from "./lib.mjs";
export async function sweep(width, height, touch) {
  const { page, shot, end } = await start(touch ? { width, height, isMobile: true, hasTouch: true } : { width, height }); await newComic(page, { title: "Sweep" }); const bad = new Map(); let looked = 0;
  const press = (l) => (touch ? l.tap() : l.click()); const phone = width < 768;
  const look = async (where) => { looked++; const found = await page.evaluate(() => {
      const out = []; const name = (e) => (e.ariaLabel || e.title || e.innerText || e.placeholder || e.type || e.tagName).trim().split("\n")[0].slice(0, 30);
      for (const e of document.querySelectorAll("button,input:not([type=file]):not([type=color]),select,textarea,a[href],[role=tab],[role=slider],h2,h3,p,label")) {
        if (!e.offsetParent && getComputedStyle(e).position !== "fixed") continue; if (e.closest(".sr-only,[inert]") || getComputedStyle(e).visibility === "hidden") continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
        let clip = false;
        for (let p = e.parentElement; p; p = p.parentElement) {
          const s = getComputedStyle(p), b = p.getBoundingClientRect(); const slides = /auto|scroll/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1; if (slides) { clip = true; break; }
          const boxy = parseFloat(s.borderRightWidth) > 0 || s.backgroundColor !== "rgba(0, 0, 0, 0)"; if (boxy && (r.right > b.right + 1 || r.left < b.left - 1) && s.position !== "static" + 1 && b.width > 0) { const deco = parseFloat(getComputedStyle(e).marginRight) < 0 || getComputedStyle(e).position === "absolute"; if (!deco) out.push(`"${name(e)}" out of its box by ${Math.round(Math.max(r.right - b.right, b.left - r.left))} px`); break; }
        }
        if (!clip && (r.right > innerWidth + 1 || r.left < -1)) out.push(`"${name(e)}" off the screen by ${Math.round(Math.max(r.right - innerWidth, -r.left))} px`);
        // Something else on top of a control that is in view?
        if (/BUTTON|INPUT|SELECT|TEXTAREA/.test(e.tagName) && !clip && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth) { let hidden = false; for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll|hidden/.test(s.overflowY)) { const b = p.getBoundingClientRect(); if (r.top + r.height / 2 < b.top || r.top + r.height / 2 > b.bottom) hidden = true; } } const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); if (!hidden && t && !e.contains(t) && !t.contains(e) && !e.closest("label")?.contains(t)) out.push(`"${name(e)}" covered by ${t.closest("[role=toolbar],aside,[role=dialog],nav,header")?.ariaLabel ?? t.tagName + "." + String(t.className).slice(0, 40)}`); }
      }
      if (document.scrollingElement.scrollWidth > innerWidth + 1) out.push(`page scrolls sideways by ${document.scrollingElement.scrollWidth - innerWidth}`);
      return [...new Set(out)]; });
    for (const f of found) bad.set(f, [...(bad.get(f) ?? []), where]); };
  const lib = phone ? page.getByRole("navigation", { name: "Library" }) : page; const nav = async (n) => { const b = lib.getByRole("button", { name: n, exact: true }).first(); if ((await b.getAttribute("aria-pressed")) !== "true" && (await b.getAttribute("aria-expanded")) !== "true") await press(b); await page.waitForTimeout(550); };
  await look("opened");
  for (const d of ["Pages", "Panels", "Ready-made", "People", "Bubbles", "Sounds", "Places", "Drawings", "Effects", "Photos", "Mock-ups"]) { await nav(d); await look(`drawer ${d}`); await shot(`sw-${width}-${d}`); }
  for (const [k, t] of [["d", "Draw"], ["e", "Eraser"], ["b", "Paint"], ["t", "Text"], ["r", "Rectangle"], ["l", "Line"], ["n", "New panel"], ["c", "Cut"], ["v", "Select"]]) { await page.keyboard.press(k); await page.waitForTimeout(350); await look(`tool ${t}`); await shot(`sw-${width}-tool-${t}`); }
  // One of each kind, with its settings open.
  for (const [d, tile, kind] of [["Ready-made", 0, "scene"], ["People", 0, "person"], ["Bubbles", 0, "bubble"], ["Sounds", 0, "sound"], ["Drawings", 0, "drawing"], ["Effects", 0, "effect"], ["Places", 0, "place"], ["Mock-ups", 0, "mock-up"]]) {
    await nav(d); const tiles = page.locator("[draggable=true]"); const n = await tiles.count(); if (!n) { console.log(width, d, "no tiles"); continue; } await press(tiles.nth(tile)); await page.waitForTimeout(700); await look(`added ${kind}`);
    const edit = page.getByRole("button", { name: /^(Edit|Edit what’s selected|Change how it looks)$/ }).first(); const open = await page.getByRole("tab", { name: "Edit" }).or(page.getByRole("button", { name: "Edit", exact: true })).count(); if (phone || width < 1280) { if (await edit.count()) await press(edit).catch(() => {}); } await page.waitForTimeout(500); await look(`settings ${kind}`); await shot(`sw-${width}-set-${kind}`); void open;
    if (phone || width < 1280) { const x = page.getByRole("button", { name: /^Close/ }).last(); if (await x.count()) await press(x).catch(() => {}); await page.waitForTimeout(250); }
  }
  console.log(`${width}x${height}: ${looked} looks,`, bad.size ? "" : "nothing sticks out"); for (const [f, w] of bad) console.log("  ", f, "←", [...new Set(w)].slice(0, 5).join(", "), w.length > 5 ? `and ${w.length - 5} more` : ""); await end();
}
