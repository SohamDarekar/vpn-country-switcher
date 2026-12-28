// Copies the self-hosted assets the UI needs into public/: flags for every country the
// backend knows (ISO2 map in app/countries.py) and the PWA icons. Runs before dev/build.
import { readFileSync, mkdirSync, copyFileSync, existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const web = join(here, "..");
const py = readFileSync(join(web, "../app/countries.py"), "utf8");
const block = py.slice(py.indexOf("ISO2: dict[str, str] = {"), py.indexOf("}", py.indexOf("ISO2: dict[str, str] = {")));
const codes = [...block.matchAll(/"([A-Z]{2})":/g)].map((m) => m[1].toLowerCase());
if (codes.length < 90) throw new Error(`only ${codes.length} ISO codes found`);

const out = join(web, "public/flags");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const src = join(web, "node_modules/flag-icons/flags/1x1");
let n = 0;
for (const c of codes) {
  const f = join(src, `${c}.svg`);
  if (!existsSync(f)) throw new Error(`missing flag ${c}`);
  copyFileSync(f, join(out, `${c}.svg`));
  n++;
}
copyFileSync(join(src, "xx.svg"), join(out, "xx.svg"));
console.log(`copied ${n} flags`);
