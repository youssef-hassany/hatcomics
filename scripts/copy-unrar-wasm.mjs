// The CBR reader in /studio loads unrar's WebAssembly from /unrar.wasm.
// Copy it out of node_modules on install so it always matches the package version.
import { copyFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pkg = require.resolve("node-unrar-js/package.json");
copyFileSync(new URL("esm/js/unrar.wasm", `file://${pkg}`), new URL("../public/unrar.wasm", import.meta.url));
