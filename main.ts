// The hand-in for When the Mountain Calls (Node 22, standard library only):
// the game is this directory's game/ folder, plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and
// no network request), and the program hands it in. It copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of refusalHints(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

// A short list of what buildDossier would refuse, for a local run: the
// screenshots (count, size, PNG or JPEG) and game/index.html, plus the
// game/ caps from the scorer (at most 993 files and 48 MiB in all).
function refusalHints(dir: string): string[] {
  const found: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  try {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const path = join(shotsDir, name);
      const size = lstatSync(path).size;
      if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
      const head = readFileSync(path).subarray(0, 3);
      const png = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
      const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!png && !jpeg) found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  } catch {
    found.push('dossier: screenshots/ cannot be read');
  }
  if (!existsSync(join(dir, 'game', 'index.html'))) found.push('dossier: game/index.html is missing');
  try {
    let files = 0;
    let bytes = 0;
    const walk = (d: string): void => {
      for (const name of readdirSync(d)) {
        const path = join(d, name);
        const st = lstatSync(path);
        if (st.isDirectory()) walk(path);
        else if (st.isFile()) {
          files += 1;
          bytes += st.size;
        }
      }
    };
    walk(join(dir, 'game'));
    if (files > 993) found.push(`dossier cap: game/ has ${files} files (max 993)`);
    if (bytes > 50331648) found.push(`dossier cap: game/ is ${bytes} bytes (max 50331648)`);
  } catch {
    found.push('dossier: game/ cannot be read');
  }
  return found;
}
