// Writes what src/ makes:
//   syntaxes/oroboros.tmLanguage.json            the language's grammar
//   syntaxes/oroboros.markdown.tmLanguage.json   ```oro blocks in Markdown
//   extension/symbols.json                       the symbols completed on a backslash
//   node scripts/build.mjs           write them
//   node scripts/build.mjs --check   fail if a file on disk is not what src/ makes
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { grammar, markdownGrammar } from '../src/grammar.mjs';
import { symbolList } from '../src/symbols.mjs';

const root = join(import.meta.dirname, '..');
const outputs = [
  ['syntaxes/oroboros.tmLanguage.json', grammar()],
  ['syntaxes/oroboros.markdown.tmLanguage.json', markdownGrammar()],
  ['extension/symbols.json', symbolList()],
];
const check = process.argv.includes('--check');
let stale = false;

for (const [name, g] of outputs) {
  const path = join(root, name);
  const text = JSON.stringify(g, null, 2) + '\n';
  if (check) {
    let disk = '';
    try { disk = readFileSync(path, 'utf8'); } catch { /* missing */ }
    if (disk !== text) {
      console.error(`${name} is not what src/ makes: run \`npm run build\`.`);
      stale = true;
    }
  } else {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
    console.log(`wrote ${path}`);
  }
}
if (stale) process.exit(1);
