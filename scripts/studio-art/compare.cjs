// Says how the files in <work>/result differ from the ones the app uses now.
const fs = require("fs"), path = require("path"), { REPO, RESULT } = require("./paths.cjs");
const ART = path.join(REPO, "public/studio/art"), CATALOG = path.join(REPO, "lib/studio/creator/catalog.ts");
const text = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n") : null);
for (const f of fs.readdirSync(RESULT).sort()) {
  const made = text(path.join(RESULT, f)), used = text(f === "catalog.ts" ? CATALOG : path.join(ART, f));
  if (used === null) { console.log(f, "- not in the app"); continue; }
  if (made === used) { console.log(f, "- the same"); continue; }
  if (!f.endsWith(".json")) { console.log(f, "- different"); continue; }
  // people.json and heads.json hold groups of parts; the others hold drawings.
  const flat = (o) => (f.startsWith("props-") ? o : Object.fromEntries(Object.entries(o).flatMap(([g, v]) => (typeof v === "object" && !Array.isArray(v) ? Object.entries(v).map(([k, x]) => [`${g}/${k}`, x]) : [[g, v]]))));
  const a = flat(JSON.parse(made)), b = flat(JSON.parse(used));
  const names = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  console.log(f, "- different:", names.length ? `${names.length} of ${Object.keys(b).length}: ${names.slice(0, 30).join(", ")}` : "only the order");
}
