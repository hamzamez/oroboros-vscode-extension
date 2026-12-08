// Writes syntaxes/oroboros.tmLanguage.json from src/grammar.mjs.
//   node scripts/build.mjs           write it
//   node scripts/build.mjs --check   fail if the file on disk is not what src/ makes
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { grammar } from '../src/grammar.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'syntaxes', 'oroboros.tmLanguage.json');
const text = JSON.stringify(grammar(), null, 2) + '\n';

if (process.argv.includes('--check')) {
  let disk = '';
  try { disk = readFileSync(out, 'utf8'); } catch { /* missing */ }
  if (disk !== text) {
    console.error('syntaxes/oroboros.tmLanguage.json is not what src/ makes: run `npm run build`.');
    process.exit(1);
  }
} else {
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, text);
  console.log(`wrote ${out}`);
}
