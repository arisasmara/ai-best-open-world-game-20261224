// Sundrift Vale hand-in: copy the game and its screenshots to the output
// folder and write the dossier the judge reads, using the kit library.
import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(output, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  const source = join(here, folder);
  if (!existsSync(source)) throw new Error(`missing ${folder}/ beside main.ts`);
  cpSync(source, join(output, folder), { recursive: true });
}
const dossier = buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(output, 'dossier.json'), dossier);
console.log(`Sundrift Vale handed in: dossier ${dossier.length} bytes -> ${output}`);
