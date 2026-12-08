// Every .oro file of the language's repository, tokenized, holding two properties:
//
//   1. NO REGION LEAKS: before every line that begins at column 0 with a top-level item
//      (a declaration, `use`, `module`, a comment) the rule stack is the root's, and it is
//      the root's at the end of the file. A leak is how the first grammar went wrong.
//   2. NOTHING THE COMPILER READS IS MARKED ILLEGAL: no token of the corpus is `invalid.*`.
//
// The repository is found at $OROBOROS, else beside this one (../oroboros), and only read.
// Without it the test is skipped, saying so. Each property first refuses a planted fault.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { tokenize } from './tokenize.mjs';

const repo = resolve(process.env.OROBOROS ?? join(import.meta.dirname, '..', '..', 'oroboros'));
const SKIP = new Set(['.git', 'node_modules']);

function oroFiles(dir, out = []) {
  for (const e of readdirSync(dir)) {
    if (SKIP.has(e)) continue;
    const p = join(dir, e);
    const s = statSync(p);
    if (s.isDirectory()) oroFiles(p, out);
    else if (e.endsWith('.oro')) out.push(p);
  }
  return out;
}

const TOP = /^(?:pub|export|fn|spec|lemma|set|use|module|provides|axiom|repr|realize|glue|\/\/)(?![\p{L}\p{N}_])/u;

async function check(name, text) {
  const leaks = [];
  const illegal = [];
  const lines = await tokenize(text);
  let depth = 1;
  lines.forEach((l, i) => {
    if (TOP.test(l.line) && depth !== 1) {
      leaks.push(`${name}:${i + 1}: a region open since an earlier line: ${l.line.slice(0, 60)}`);
    }
    depth = l.depth;
    for (const [tok, scopes] of l.tokens) {
      if (scopes.some((s) => s.startsWith('invalid.'))) {
        illegal.push(`${name}:${i + 1}: ${JSON.stringify(tok)} ${scopes.at(-1)}`);
      }
    }
  });
  if (depth !== 1) leaks.push(`${name}: a region open at the end of the file`);
  return { leaks, illegal };
}

test('the checks refuse a planted leak and a planted illegal token', async () => {
  const leak = await check('plant', 'fn f(x ∈ Array(Int)\n\nfn g() { 1 }\n');
  assert.ok(leak.leaks.length > 0, 'an unclosed parameter list was not seen');
  const bad = await check('plant', 'x = "a\\q"\n');
  assert.ok(bad.illegal.length > 0, 'an unknown escape was not seen');
  const clean = await check('plant', 'fn f(x ∈ Array(Int)) (Int) { x[0] }\n');
  assert.deepEqual(clean, { leaks: [], illegal: [] });
});

test('the language repository tokenizes with no leak and nothing illegal', { skip: !existsSync(join(repo, 'docs', 'spec', 'j.md')) && `no Oroboros repository at ${repo}` }, async () => {
  const files = oroFiles(repo);
  assert.ok(files.length > 100, `only ${files.length} .oro files under ${repo}`);
  const leaks = [];
  const illegal = [];
  for (const f of files) {
    const r = await check(relative(repo, f).replaceAll('\\', '/'), readFileSync(f, 'utf8'));
    leaks.push(...r.leaks);
    illegal.push(...r.illegal);
  }
  assert.deepEqual(leaks.slice(0, 40), [], `${leaks.length} leaked regions`);
  assert.deepEqual(illegal.slice(0, 40), [], `${illegal.length} illegal tokens`);
});
