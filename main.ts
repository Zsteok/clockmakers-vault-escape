// The Clockmaker's Vault — entry hand-in program (Node 22, stdlib only).
//
// The game itself is the static site under game/ (index.html plus its
// ES modules, playable offline in a desktop browser). This program's
// whole job is to hand that game in: copy game/ and screenshots/ into
// the output directory and write dossier.json with the vendored
// make.fun library, so the dossier matches the gate's own rebuild
// byte for byte. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The bounty's caps: the dossier text budget, at most four screenshots
// of 256 KiB, and a game tree that leaves room beside dossier.json.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyIntoOutput(name: string): void {
  const source = join(repoRoot, name);
  if (!existsSync(source)) {
    throw new Error(`main.ts: ${name}/ is missing beside main.ts`);
  }
  cpSync(source, join(outputDir, name), { recursive: true });
}

function handInTheVault(): void {
  mkdirSync(outputDir, { recursive: true });
  copyIntoOutput("game");
  copyIntoOutput("screenshots");
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(
    `The Clockmaker's Vault handed in: game/, screenshots/ and ` +
      `dossier.json (${dossier.length} bytes) in ${outputDir}`,
  );
}

try {
  handInTheVault();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused — ${err.message}`);
    console.error("Check game/ and screenshots/ against the caps, then run again.");
  } else {
    console.error(`main.ts: ${(err as Error).message}`);
  }
  process.exitCode = 1;
}
