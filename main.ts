// Turkey Run — the entrypoint (Node 22, standard library only).
//
// What this file does, in three steps:
//   1. Find the game's folders beside this file: game/ (plain static files,
//      index.html plus its ES modules, no library, no network request) and
//      screenshots/ (the 4 real renders, first by name is the cover).
//   2. Copy both into the output directory: /output inside the grader, or
//      $MAKEFUN_OUTPUT_DIR when running locally, e.g.
//        mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   3. Write /output/dossier.json with the vendored make.fun library:
//      a summary of the game files and screenshots that the judge reads.
//
// The game itself is Turkey Run, not the starter: a turkey escapes
// Thanksgiving dinner by running 1000 m from the farmyard, through the
// barn and the kitchen, out to the woods, outrunning the farmer, jumping
// fences, dodging falling and thrown carving knives, hiding in hay bales,
// dashing past the hot oven, and collecting corn and pie. Title screen,
// HUD (score, distance, lives, stage, dash), pause, and two endings:
// caught for dinner, or escaped.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The scorer's caps (from the kit's reference/gate.json): only
// text_max_bytes shapes the dossier's bytes; the rest refuse an entry
// the scorer would refuse — more than 4 screenshots or one over 256 KiB,
// more than 993 files in game/ or 48 MiB of game files in all, or a path
// under game/ over 1000 bytes.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyFolder(source, target) {
  if (!existsSync(source)) return 0;
  mkdirSync(target, { recursive: true });
  cpSync(source, target, { recursive: true });
  return readdirSync(target).length;
}

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
const gameEntries = copyFolder(join(here, 'game'), join(out, 'game'));
const shotEntries = copyFolder(join(here, 'screenshots'), join(out, 'screenshots'));

writeFileSync(join(out, 'dossier.json'), buildDossier(out, DOSSIER_CAPS));
console.log(`Turkey Run: copied ${gameEntries} game entries and ${shotEntries} screenshots to ${out}`);
