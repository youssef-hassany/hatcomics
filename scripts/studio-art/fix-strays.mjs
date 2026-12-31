// Removes leftover drafts that lie outside the 128×128 frame of the Noto drawings, then measures the boxes again.
import { createRequire } from "node:module";
import fs from "node:fs";
const { RESULT, SHEETS, site, tools } = createRequire(import.meta.url)("./paths.cjs");
const dir = RESULT + "/", sharp = site("sharp"), { chromium } = tools("playwright");
const b = await chromium.launch();
const page = await b.newPage();
await page.setContent("<svg id=s xmlns='http://www.w3.org/2000/svg'></svg>");
const F = (f) => (f === "skin" ? "#fac036" : f === "skin2" ? "#e48c15" : f);
let uid = 0;
const draw = (ps, line) =>
  ps.filter((p) => (p.o ?? 1) > 0.5).map((p) => `<path d="${p.k || p.d}" fill="${p.f ? "#111" : "none"}" stroke="#111" stroke-width="${line + (p.f ? 0 : p.w || 0)}" stroke-linejoin="round"/>`).join("") +
  ps.map((p) => (p.k ? `<clipPath id="c${++uid}"><path d="${p.k}"/></clipPath><g clip-path="url(#c${uid})">` : "") + `<path d="${p.d}" fill="${p.f ? F(p.f) : "none"}"${p.s ? ` stroke="${F(p.s)}" stroke-width="${p.w}"` : ""}${p.o ? ` opacity="${p.o}"` : ""}${p.eo ? ' fill-rule="evenodd"' : ""}/>` + (p.k ? "</g>" : "")).join("");
async function tight(ps, line, view) {
  const [x, y, w, h] = view, k = 640 / Math.max(w, h);
  const { data, info } = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * k)}" height="${Math.round(h * k)}" viewBox="${view.join(" ")}">${draw(ps, line)}</svg>`), { unlimited: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let j = 0; j < info.height; j++) for (let i = 0; i < info.width; i++) if (data[(j * info.width + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  return [x + x0 / k, y + y0 / k, x + (x1 + 1) / k, y + (y1 + 1) / k].map((v) => +v.toFixed(1));
}
const changed = [];
for (const f of fs.readdirSync(dir).filter((f) => f.startsWith("props-"))) {
  const items = JSON.parse(fs.readFileSync(dir + f, "utf8"));
  const stray = await page.evaluate((items) => {
    const svg = document.getElementById("s");
    const box = (d) => { const el = document.createElementNS("http://www.w3.org/2000/svg", "path"); el.setAttribute("d", d); svg.append(el); const r = el.getBBox(); el.remove(); return [r.x, r.y, r.x + r.width, r.y + r.height]; };
    const out = {};
    for (const [k, v] of Object.entries(items)) {
      if (v.line === 0) continue;
      const boxes = v.p.map((p) => { const a = box(p.d); if (!p.k) return a; const c = box(p.k); return [Math.max(a[0], c[0]), Math.max(a[1], c[1]), Math.min(a[2], c[2]), Math.min(a[3], c[3])]; });
      const gone = boxes.flatMap((r, i) => (r[2] < 1 || r[3] < 1 || r[0] > 127 || r[1] > 127 ? [i] : []));
      const over = boxes.some((r, i) => !gone.includes(i) && (r[0] < -7 || r[1] < -7 || r[2] > 135 || r[3] > 135));
      if (gone.length || over) out[k] = { gone, over };
    }
    return out;
  }, items);
  for (const [k, { gone, over }] of Object.entries(stray)) {
    const v = items[k];
    const before = v.b;
    v.p = v.p.filter((_, i) => !gone.includes(i));
    v.b = await tight(v.p, 9, over ? [-60, -60, 248, 248] : [-12, -12, 152, 152]);
    changed.push([f, k, gone.length, before.join(), v.b.join(), v]);
  }
  if (Object.keys(stray).length) fs.writeFileSync(dir + f, JSON.stringify(items));
}
for (const c of changed) console.log(...c.slice(0, 5));
const cols = 10, c = 130;
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cols * c}" height="${Math.ceil(changed.length / cols) * (c + 14)}"><rect width="100%" height="100%" fill="#fff"/>${changed.map(([, k, , , , v], i) => { const [x0, y0, x1, y1] = v.b; return `<svg x="${(i % cols) * c + 5}" y="${Math.floor(i / cols) * (c + 14) + 2}" width="${c - 10}" height="${c - 10}" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#eef"/>${draw(v.p, 9)}</svg><text x="${(i % cols) * c + 4}" y="${Math.floor(i / cols) * (c + 14) + c + 6}" font-size="11" fill="#c00">${k}</text>`; }).join("")}</svg>`), { unlimited: true }).png().toFile(SHEETS + "/strays.png");
await b.close();
