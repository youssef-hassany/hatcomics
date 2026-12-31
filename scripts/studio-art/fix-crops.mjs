// Puts the lost crops back into the drawings that are already in the app. Boxes are measured again.
import { createRequire } from "node:module";
import fs from "node:fs";
const { TMP, RESULT, SHEETS, site, tools } = createRequire(import.meta.url)("./paths.cjs");
const dir = RESULT + "/", sharp = site("sharp"), { chromium } = tools("playwright");
const all = JSON.parse(fs.readFileSync(TMP + "/props-crops.json", "utf8"));
const SK = { "#fac036": "skin", "#fcc21b": "skin", "#f9c035": "skin", "#e48c15": "skin2", "#e39e49": "skin2", "#e28c25": "skin2" };
for (const v of Object.values(all)) if (v.c === "hands") v.p.forEach((p) => { if (SK[p.f]) p.f = SK[p.f]; if (SK[p.s]) p.s = SK[p.s]; });
const F = (f) => (f === "skin" ? "#fac036" : f === "skin2" ? "#e48c15" : f);
let uid = 0;
const tops = (ps) => ps.map((p) => (p.k ? `<clipPath id="c${++uid}"><path d="${p.k}"/></clipPath><g clip-path="url(#c${uid})">` : "") + `<path d="${p.d}" fill="${p.f ? F(p.f) : "none"}"${p.s ? ` stroke="${F(p.s)}" stroke-width="${p.w}"` : ""}${p.o ? ` opacity="${p.o}"` : ""}${p.eo ? ' fill-rule="evenodd"' : ""}/>` + (p.k ? "</g>" : "")).join("");
const under = (ps, line) => ps.filter((p) => (p.o ?? 1) > 0.5).map((p) => `<path d="${p.f && p.k ? p.k : p.d}" fill="${p.f ? "#111" : "none"}" stroke="#111" stroke-width="${line + (p.f ? 0 : p.w || 0)}" stroke-linejoin="round"/>`).join("");
const raster = async (inner, view, size = 320) => { const k = size / Math.max(view[2], view[3]); const { data, info } = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(view[2] * k)}" height="${Math.round(view[3] * k)}" viewBox="${view.join(" ")}">${inner}</svg>`), { unlimited: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, info, k }; };
const tight = async (ps, line, view) => { const { data, info, k } = await raster(under(ps, line) + tops(ps), view, 640); let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let j = 0; j < info.height; j++) for (let i = 0; i < info.width; i++) if (data[(j * info.width + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; } return [view[0] + x0 / k, view[1] + y0 / k, view[0] + (x1 + 1) / k, view[1] + (y1 + 1) / k].map((v) => +v.toFixed(1)); };
const b = await chromium.launch();
const page = await b.newPage();
await page.setContent("<svg id=s xmlns='http://www.w3.org/2000/svg'></svg>");
const KEEP = new Set(["rainbow", "stadium", "sunflower", "tropical-drink"]); // repaired by hand
const V = [-40, -40, 208, 208];
const shown = [], fat = [];
for (const f of fs.readdirSync(dir).filter((f) => f.startsWith("props-"))) {
  const items = JSON.parse(fs.readFileSync(dir + f, "utf8"));
  const fresh = Object.fromEntries(Object.entries(items).filter(([k, v]) => v.line !== 0 && all[k]?.p.some((p) => p.k) && !KEEP.has(k)).map(([k]) => [k, all[k].p]));
  const gone = await page.evaluate((items) => { const svg = document.getElementById("s"); const box = (d) => { const el = document.createElementNS("http://www.w3.org/2000/svg", "path"); el.setAttribute("d", d); svg.append(el); const r = el.getBBox(); el.remove(); return [r.x, r.y, r.x + r.width, r.y + r.height]; };
    return Object.fromEntries(Object.entries(items).map(([k, ps]) => [k, ps.map((p) => { const a = box(p.d); if (!p.k) return a; const c = box(p.k); return [Math.max(a[0], c[0]), Math.max(a[1], c[1]), Math.min(a[2], c[2]), Math.min(a[3], c[3])]; }).flatMap((r, i) => (r[2] < 1 || r[3] < 1 || r[0] > 127 || r[1] > 127 || r[2] <= r[0] || r[3] <= r[1] ? [i] : []))])); }, fresh);
  for (const [k, ps] of Object.entries(fresh)) {
    const old = items[k];
    const p = ps.filter((_, i) => !gone[k].includes(i));
    // Crops that reach well past what's drawn would put ink where there's nothing.
    const [a, c] = await Promise.all([raster(tops(p.map((o) => ({ ...o, o: undefined }))), V), raster(under(p, 0), V)]);
    let extra = 0, area = 0; for (let i = 3; i < a.data.length; i += 4) { if (a.data[i] > 128) area++; else if (c.data[i] > 128) extra++; }
    if (extra > area * 0.012) fat.push(`${k} ${(100 * extra / area).toFixed(1)}%`);
    shown.push([k, old, { p, b: await tight(p, 9, V) }]);
    items[k] = { ...old, b: shown.at(-1)[2].b, p };
  }
  if (process.argv[2] === "write") fs.writeFileSync(dir + f, JSON.stringify(items));
}
console.log(shown.length, "drawings; ink past the drawing:", fat.join(", ") || "none");
const cols = 12, c = 104;
const cell = (v, x, y, w) => `<svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="${v.b[0]} ${v.b[1]} ${v.b[2] - v.b[0]} ${v.b[3] - v.b[1]}">${under(v.p, 9)}${tops(v.p)}</svg>`;
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cols * c}" height="${Math.ceil(shown.length / cols) * (c * 1.9 + 14)}"><rect width="100%" height="100%" fill="#fff"/>${shown.map(([k, o, n], i) => { const x = (i % cols) * c, y = Math.floor(i / cols) * (c * 1.9 + 14); return `<rect x="${x}" y="${y}" width="${c}" height="${c * 0.93}" fill="#fee"/>${cell(o, x + 6, y + 4, c - 14)}${cell(n, x + 6, y + c * 0.95 + 4, c - 14)}<text x="${x + 3}" y="${y + c * 1.9 + 9}" font-size="10" fill="#333">${k.slice(0, 18)}</text>`; }).join("")}</svg>`), { unlimited: true }).png().toFile(SHEETS + "/crops.png");
await b.close();
