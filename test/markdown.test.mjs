// ```oro and ```oroboros blocks in Markdown are Oroboros, injected into VS Code's own Markdown
// grammar (test/vendor) as package.json's `injectTo` makes VS Code do; any other block is not.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vsctm from 'vscode-textmate';
import { registry, syntaxes } from './tokenize.mjs';

const paths = {
  'text.html.markdown': join(import.meta.dirname, 'vendor', 'markdown.tmLanguage.json'),
  'source.oroboros': join(syntaxes, 'oroboros.tmLanguage.json'),
  'markdown.oroboros.codeblock': join(syntaxes, 'oroboros.markdown.tmLanguage.json'),
};
const pkg = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8'));
const injection = pkg.contributes.grammars.find((g) => g.scopeName === 'markdown.oroboros.codeblock');

async function tokens(injected) {
  const injections = injected ? Object.fromEntries(injection.injectTo.map((s) => [s, [injection.scopeName]])) : {};
  const g = await registry(paths, injections).loadGrammar('text.html.markdown');
  const lines = readFileSync(join(import.meta.dirname, 'fixtures', 'blocks.md'), 'utf8').split(/\r?\n/);
  let stack = vsctm.INITIAL;
  const out = new Map(); // a line's text → [token, scopes] of each token
  for (const line of lines) {
    const r = g.tokenizeLine(line, stack);
    stack = r.ruleStack;
    out.set(line, r.tokens.map((t) => [line.slice(t.startIndex, t.endIndex), t.scopes]));
  }
  return out;
}

const scopesOf = (lines, line, tok) => {
  const t = lines.get(line)?.find(([text]) => text === tok);
  assert.ok(t, `no token ${JSON.stringify(tok)} on ${JSON.stringify(line)}`);
  return t[1];
};
const isOro = (scopes) => scopes.includes('meta.embedded.block.oroboros') && scopes.at(-1).endsWith('.oroboros');

test('package.json injects the block grammar into Markdown and maps its embedded scope', () => {
  assert.deepEqual(injection.injectTo, ['text.html.markdown']);
  assert.equal(injection.embeddedLanguages['meta.embedded.block.oroboros'], 'oroboros');
});

test('without the injection an ```oro block is plain Markdown (the test sees the injection)', async () => {
  const lines = await tokens(false);
  const toks = lines.get('fn square(n ∈ Int) (Int) { n * n }');
  assert.ok(toks.length > 0 && toks.every(([, scopes]) => !scopes.some((s) => s.endsWith('.oroboros'))));
});

test('```oro and ```oroboros blocks are Oroboros, in a list too', async () => {
  const lines = await tokens(true);
  const fn = scopesOf(lines, 'fn square(n ∈ Int) (Int) { n * n }', 'fn');
  assert.ok(isOro(fn), fn.join(' '));
  assert.equal(fn.at(-1), 'storage.type.function.oroboros');
  assert.equal(scopesOf(lines, 'fn square(n ∈ Int) (Int) { n * n }', '∈').at(-1), 'keyword.operator.set.oroboros');
  assert.equal(scopesOf(lines, "set Shape = 'circle(Int) ∪ 'none", 'circle').at(-1), 'constant.other.symbol.tag.oroboros');
  assert.equal(scopesOf(lines, '  loop i = 0 { i >= 10 -> i; else -> again(i + 1) }', 'again').at(-1), 'keyword.control.again.oroboros');
  assert.equal(scopesOf(lines, '```oro', 'oro').at(-1), 'fenced_code.block.language.markdown');
});

test('a ```go block and the prose after the blocks are not Oroboros', async () => {
  const lines = await tokens(true);
  for (const [text, scopes] of lines.get('func square(n int) int { return n * n }')) {
    assert.ok(!scopes.some((s) => s.endsWith('.oroboros')), `${text}: ${scopes.join(' ')}`);
  }
  for (const [text, scopes] of lines.get('After the blocks, fn is a word of prose.')) {
    assert.ok(!scopes.some((s) => s.endsWith('.oroboros')), `${text}: ${scopes.join(' ')}`);
  }
});
