// Two drawings that needed their own repair: the rainbow and the stadium.
import { createRequire } from "node:module";
import fs from "node:fs";
const { RESULT, SHEETS, site } = createRequire(import.meta.url)("./paths.cjs");
const dir = RESULT + "/", sharp = site("sharp");
const draw = (ps, line) =>
  ps.filter((p) => (p.o ?? 1) > 0.5).map((p) => `<path d="${p.k || p.d}" fill="${p.f ? "#111" : "none"}" stroke="#111" stroke-width="${line + (p.f ? 0 : p.w || 0)}" stroke-linejoin="round"/>`).join("") +
  ps.map((p) => `<path d="${p.d}" fill="${p.f || "none"}"${p.s ? ` stroke="${p.s}" stroke-width="${p.w}"` : ""}${p.o ? ` opacity="${p.o}"` : ""}${p.eo ? ' fill-rule="evenodd"' : ""}/>`).join("");
async function tight(ps, line, view) {
  const [x, y, w, h] = view, k = 640 / Math.max(w, h);
  const { data, info } = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * k)}" height="${Math.round(h * k)}" viewBox="${view.join(" ")}">${draw(ps, line)}</svg>`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let j = 0; j < info.height; j++) for (let i = 0; i < info.width; i++) if (data[(j * info.width + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  return [x + x0 / k, y + y0 / k, x + (x1 + 1) / k, y + (y1 + 1) / k].map((v) => +v.toFixed(1));
}
const nature = JSON.parse(fs.readFileSync(dir + "props-nature.json", "utf8"));
const rainbow = nature.rainbow;
if (rainbow.p.length === 11) {
  const arc = (R, r, f) => ({ d: `M${+(64 - R).toFixed(1)} 66a${R} ${R} 0 0 1 ${2 * R} 0h${+(r - R).toFixed(1)}a${r} ${r} 0 0 0 ${-2 * r} 0z`, f });
  rainbow.p = [arc(62.6, 57.2, "#d7598b"), arc(54.5, 49.1, "#ed6c30"), arc(46.4, 41, "#fcc21b"), arc(38.3, 33, "#bdcf46"), arc(30.2, 24.8, "#40c0e7"), ...rainbow.p.slice(7)];
  rainbow.b = await tight(rainbow.p, 9, [-60, -60, 248, 248]);
}
const places = JSON.parse(fs.readFileSync(dir + "props-places.json", "utf8"));
const stadium = places.stadium;
if (stadium.p.length === 22) {
  stadium.p[19].d = stadium.p[19].d.split("M50 150.6")[0];
  stadium.p[21].d = stadium.p[21].d.replace("m65 26.5h5.2l4.9 3.4.6 4.3-10.4-4.3z", "");
  stadium.p = stadium.p.filter((_, i) => i !== 9 && i !== 10);
  stadium.b = await tight(stadium.p, 9, [-60, -60, 248, 248]);
}
fs.writeFileSync(dir + "props-nature.json", JSON.stringify(nature));
fs.writeFileSync(dir + "props-places.json", JSON.stringify(places));
console.log(rainbow.b, stadium.b);
const one = (v, x) => `<svg x="${x}" y="5" width="240" height="240" viewBox="${v.b[0]} ${v.b[1]} ${v.b[2] - v.b[0]} ${v.b[3] - v.b[1]}">${draw(v.p, 9)}</svg>`;
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="500" height="250"><rect width="100%" height="100%" fill="#eef"/>${one(rainbow, 5)}${one(stadium, 255)}</svg>`)).png().toFile(SHEETS + "/by-hand.png");
