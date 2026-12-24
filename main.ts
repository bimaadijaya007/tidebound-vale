// Tidebound Vale entrypoint for make.fun.
// The playable game is the static site in game/ (index.html plus ES modules,
// no network, no libraries). This program only hands it in: copy game/ and
// screenshots/ to the output folder and write dossier.json with the vendored
// make.fun library so the judge can read the summary.
// Locally: mkdir -p /tmp/vale-out && MAKEFUN_OUTPUT_DIR=/tmp/vale-out node main.ts
// To play:  node serve.ts  then open http://localhost:8080
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Scorer caps: dossier text 160 KiB, at most 4 screenshots of 256 KiB,
// game/ at most 993 entries and 48 MiB, paths at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  if (!existsSync(join(here, 'game', 'index.html'))) {
    console.error('game/index.html is missing beside main.ts');
    process.exitCode = 1;
    return;
  }
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  try {
    const dossier = buildDossier(out, caps);
    writeFileSync(join(out, 'dossier.json'), dossier);
    console.log(`dossier.json written to ${out} (${Buffer.byteLength(dossier)} bytes)`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`buildDossier refused this entry: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}
handIn();
