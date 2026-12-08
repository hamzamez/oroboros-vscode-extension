// Is the grammar's vocabulary the language's? Reads, and never writes, the Oroboros
// repository at $OROBOROS (else ../oroboros) and compares src/words.mjs against:
//
//   - docs/spec/j.md §1.4: the reserved words, the contextual and model words, the refused
//     ones (the compiler's TestJsKeywordsAreTheReadersKeywords pins these to its reader);
//   - core/jlex.go: the lexer's `symbols` and TLA+ `ascii` spellings;
//   - docs/spec/inventory.md: the `repr` choices, every one of which must be a model word here.
//
// Exits 1 naming each difference, so a change to the language shows up as a failing check.
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as W from '../src/words.mjs';

const repo = resolve(process.env.OROBOROS ?? join(import.meta.dirname, '..', '..', 'oroboros'));
if (!existsSync(join(repo, 'docs', 'spec', 'j.md'))) {
  console.error(`no Oroboros repository at ${repo}; set OROBOROS to its path`);
  process.exit(2);
}
const read = (p) => readFileSync(join(repo, p), 'utf8').replaceAll('\r\n', '\n');
const problems = [];

function compare(what, theirs, ours) {
  const t = new Set(theirs);
  const o = new Set(ours);
  const missing = [...t].filter((x) => !o.has(x)).sort();
  const extra = [...o].filter((x) => !t.has(x)).sort();
  if (missing.length) problems.push(`${what}: in the language, not in src/words.mjs: ${missing.join(' ')}`);
  if (extra.length) problems.push(`${what}: in src/words.mjs, not in the language: ${extra.join(' ')}`);
}

// ---------------------------------------------------------------- j.md §1.4
const jmd = read('docs/spec/j.md');
const section = jmd.slice(jmd.indexOf('### 1.4 Words'), jmd.indexOf('### 1.5'));
const paragraph = (lead) => {
  const start = section.indexOf(lead);
  if (start < 0) throw new Error(`j.md §1.4 has no paragraph "${lead}"`);
  const end = section.indexOf('\n\n', start);
  return section.slice(start, end < 0 ? undefined : end);
};
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
const wordsOf = (text) =>
  [...text.matchAll(/`([^`]+)`/g)].flatMap((m) => m[1].split(/\s+/)).filter((w) => IDENT.test(w) && w !== '_');

const reserved = wordsOf(paragraph('**Reserved**'));
const contextual = wordsOf(paragraph('**Contextual**'));
const refused = wordsOf(paragraph('**Read and refused**')).filter((w) => !contextual.includes(w) && !reserved.includes(w));

compare('j.md §1.4 reserved words', reserved, W.reserved);
compare('j.md §1.4 contextual and model words', contextual, [...W.contextual, ...W.model]);
compare('j.md §1.4 refused words', refused, W.refused);

// ---------------------------------------------------------------- core/jlex.go
const jlex = read('core/jlex.go');
const block = (start) => {
  const i = jlex.indexOf(start);
  if (i < 0) throw new Error(`core/jlex.go has no "${start}"`);
  return jlex.slice(i, jlex.indexOf('}\n', i));
};
const symbols = [...block('var symbols = []string{').matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
compare('core/jlex.go symbols', symbols, Object.values(W.symbolClasses).flat());

const ascii = Object.fromEntries(
  [...block('var ascii = map[string]string{').matchAll(/`([^`]+)`:\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]),
);
const ours = { ...W.asciiSpellings };
delete ours['\\emptyset']; // the lexer reads it as a name, not through `ascii`
compare('core/jlex.go ASCII spellings', Object.entries(ascii).map(([k, v]) => `${k}=${v}`), Object.entries(ours).map(([k, v]) => `${k}=${v}`));
if (!jlex.includes('`\\emptyset`')) problems.push('core/jlex.go no longer reads \\emptyset');

// ---------------------------------------------------------------- inventory.md
const inv = read('docs/spec/inventory.md');
const reprStart = inv.indexOf('### `repr` subjects and choices');
const reprTable = inv.slice(reprStart, inv.indexOf('\n### ', reprStart + 1));
const choices = [...reprTable.matchAll(/^\| `([^`|]+)`(?: `([^`|]+)`)?/gm)].flatMap((m) => [m[1], m[2]]).filter((w) => w && IDENT.test(w));
const missingChoices = choices.filter((w) => !W.reprWords.includes(w));
if (choices.length === 0) problems.push('inventory.md: no `repr` choices found; has the table moved?');
if (missingChoices.length) problems.push(`inventory.md repr choices not in src/words.mjs reprWords: ${missingChoices.join(' ')}`);

if (problems.length) {
  console.error(`The grammar's vocabulary differs from the language at ${repo}:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`src/words.mjs agrees with ${repo}: ${reserved.length} reserved, ${contextual.length} contextual and model, ${refused.length} refused words; ${symbols.length} symbols, ${Object.keys(ascii).length} ASCII spellings; ${choices.length} repr choices.`);
