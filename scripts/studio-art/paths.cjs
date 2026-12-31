// Where the scripts read and write. Nothing here touches the app's own files:
// the finished files land in <work>/result, to be compared and copied by hand.
const path = require("path"), fs = require("fs"), { createRequire } = require("module");
if (!process.env.STUDIO_ART_WORK) throw new Error("Run these through run.sh (or set STUDIO_ART_WORK to a work folder).");
const WORK = path.resolve(process.env.STUDIO_ART_WORK);
const REPO = path.resolve(__dirname, "../..");
const TMP = path.join(WORK, "tmp"), RESULT = path.join(WORK, "result"), SHEETS = path.join(WORK, "sheets");
for (const d of [TMP, RESULT, SHEETS]) fs.mkdirSync(d, { recursive: true });
/** Packages from the site itself (sharp, react) and from the work folder (svgo, potrace, the artwork). */
const site = createRequire(path.join(REPO, "package.json")), tools = createRequire(path.join(WORK, "package.json"));
module.exports = { WORK, REPO, TMP, RESULT, SHEETS, MODULES: path.join(WORK, "node_modules"), site, tools };
