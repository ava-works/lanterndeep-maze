// Hand-in program: copy the playable game and its screenshots to the output
// directory and write the dossier the judge reads, byte for byte reproducible.

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(output, { recursive: true });
for (const name of ["game", "screenshots", "dossier.json"]) {
  rmSync(join(output, name), { recursive: true, force: true });
}
cpSync(join(root, "game"), join(output, "game"), { recursive: true });
cpSync(join(root, "screenshots"), join(output, "screenshots"), { recursive: true });
writeFileSync(
  join(output, "dossier.json"),
  buildDossier(output, { text_max_bytes: 163840 }),
);
console.log("Lanterndeep handed in: game/, screenshots/ and dossier.json written.");
