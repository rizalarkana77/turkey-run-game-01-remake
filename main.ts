// GOBBLE GAUNTLET — entrypoint for make.fun turkey-run-game-01.
// Node 22, standard library only. It validates the entry against the
// scorer's caps, copies game/ and screenshots/ from beside this file
// to /output, and writes /output/dossier.json with the vendored
// make.fun library, so the dossier the judge reads always matches the
// playable build. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The game is a vertical three-lane turkey escape in game/ (canvas,
// no assets, no network). This file only packages it.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function refuse(message) {
  throw new Error('GOBBLE GAUNTLET entry refused: ' + message);
}

// Walk a directory tree counting entries and bytes (the grader caps
// both), refusing anything that is not a plain file or directory.
function measureTree(dir) {
  let entries = 0;
  let bytes = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const st = statSync(path);
    entries++;
    if (st.isDirectory()) {
      const sub = measureTree(path);
      entries += sub.entries;
      bytes += sub.bytes;
    } else if (st.isFile()) {
      bytes += st.size;
    } else {
      refuse('game/ holds a non-file entry at ' + path);
    }
  }
  return { entries, bytes };
}

// --- validate against the scorer's caps before writing anything ---
const gameDir = join(here, 'game');
if (!existsSync(gameDir)) refuse('game/ is missing');
const gameStats = measureTree(gameDir);
if (gameStats.entries > 993) refuse('game/ holds ' + gameStats.entries + ' entries, over the 993 cap');
if (gameStats.bytes > 50331648) refuse('game/ is ' + gameStats.bytes + ' bytes, over the 48 MiB cap');

const indexPath = join(gameDir, 'index.html');
if (!existsSync(indexPath)) refuse('game/index.html is missing');
const indexSize = statSync(indexPath).size;
if (indexSize > 1048576) refuse('game/index.html is ' + indexSize + ' bytes, over the 1 MiB cap');

const shotsDir = join(here, 'screenshots');
if (existsSync(shotsDir)) {
  const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
  if (shots.length < 3 || shots.length > 4) refuse('need 3 or 4 screenshots, found ' + shots.length);
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > 262144) refuse('screenshot ' + name + ' is ' + size + ' bytes, over the 256 KiB cap');
  }
}

// --- copy the playable build and its renders into the output ---
mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(shotsDir)) cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

// --- write the dossier the judge reads ---
const dossierPath = join(out, 'dossier.json');
writeFileSync(
  dossierPath,
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

// Verify the artifact we just handed in: a dossier that is missing,
// empty, or not valid JSON would be refused by the gate anyway —
// fail here with a clear message instead of shipping it silently.
const dossierBytes = statSync(dossierPath).size;
if (dossierBytes === 0) refuse('dossier.json was written empty (0 bytes)');
try {
  JSON.parse(readFileSync(dossierPath, 'utf8'));
} catch (err) {
  refuse('dossier.json is not valid JSON: ' + err.message);
}
console.log('GOBBLE GAUNTLET entry packaged: ' + gameStats.entries + ' game entries, ' + gameStats.bytes + ' bytes, dossier.json ' + dossierBytes + ' bytes (valid JSON).');
