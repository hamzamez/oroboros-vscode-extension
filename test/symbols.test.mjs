// Completion of the mathematical symbols on `\` (extension/symbols.js), and its wiring into VS
// Code (extension/main.js) against a stand-in for the `vscode` module that records what the
// extension registers and builds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { join } from 'node:path';
import { asciiSpellings, symbolNames } from '../src/words.mjs';

const require = createRequire(import.meta.url);
const root = join(import.meta.dirname, '..');
const { SYMBOLS, backslashBefore, insideString, items, insideOroFence } = require('../extension/symbols.js');

test('the list is every symbol the lexer spells, with its spelling and name', () => {
  for (const [spelling, symbol] of Object.entries(asciiSpellings)) {
    assert.ok(SYMBOLS.some((s) => s.symbol === symbol && s.spelling === spelling), `${spelling} ${symbol}`);
  }
  assert.deepEqual(SYMBOLS.map((s) => s.symbol), Object.keys(symbolNames));
  assert.deepEqual(SYMBOLS.find((s) => s.symbol === '∖').spelling, '\\');
  assert.deepEqual(SYMBOLS.find((s) => s.symbol === '⇒').spelling, '=>');
  assert.ok(SYMBOLS.every((s) => s.name));
});

test('a completion starts at the backslash before the cursor, letters between', () => {
  assert.equal(backslashBefore('x \\', 3), 2);
  assert.equal(backslashBefore('x \\in', 5), 2);
  assert.equal(backslashBefore('x \\su', 4), 2); // the cursor inside the word
  assert.equal(backslashBefore('a\\cup', 5), 1); // after a name, as the lexer reads it
  assert.equal(backslashBefore('// x \\in S', 8), 5); // a comment holds symbols too
  assert.equal(backslashBefore('x in', 4), null);
  assert.equal(backslashBefore('x \\i n', 6), null);
  assert.equal(backslashBefore('\\in', 0), null);
});

test('not inside a string, where a backslash begins an escape', () => {
  assert.equal(backslashBefore('s = "a\\n', 8), null);
  assert.equal(backslashBefore('s = "a\\"b" ∪ \\cu', 16), 13);
  assert.equal(insideString('s = "a\\"b', 9), true);
  assert.equal(insideString('x // "', 6), false);
});

test('the editor filters by the spelling and keeps the list in its order', () => {
  const it = items();
  assert.equal(it[0].symbol, '∈');
  assert.equal(it[0].filterText, '\\in');
  assert.equal(it.find((s) => s.symbol === '⇒').filterText, '\\=>');
  assert.deepEqual(it.map((s) => s.sortText), [...it.map((s) => s.sortText)].sort());
  assert.deepEqual(it.filter((s) => s.filterText.startsWith('\\cu')).map((s) => s.symbol), ['∪']);
  assert.deepEqual(it.filter((s) => s.filterText.startsWith('\\subset')).map((s) => s.symbol), ['⊆', '⊂']);
});

test('in Markdown, only inside a ```oro or ```oroboros fence', () => {
  const md = ['# t', '```oro', 'x = a', '```', 'prose', '~~~oroboros tutorial', 'y', '~~~', '```go', 'z', '```', '````oro', '```', 'w', '````'];
  const at = (n) => insideOroFence(md, n);
  assert.deepEqual([0, 2, 3, 4, 6, 7, 9, 10, 13, 14].map(at), [false, true, false, false, true, false, false, false, true, false]);
});

// ---------------------------------------------------------------- the wiring, in a stand-in VS Code
class Range { constructor(l1, c1, l2, c2) { Object.assign(this, { l1, c1, l2, c2 }); } }
class CompletionItem { constructor(label, kind) { Object.assign(this, { label, kind }); } }
class MarkdownString { constructor(value) { this.value = value; } }
const registered = [];
const fakeVscode = {
  Range, CompletionItem, MarkdownString,
  CompletionItemKind: { Operator: 'Operator', Constant: 'Constant' },
  languages: { registerCompletionItemProvider: (selector, provider, ...triggers) => (registered.push({ selector, provider, triggers }), { dispose() {} }) },
};
const doc = (languageId, lines) => ({ languageId, lineAt: (n) => ({ text: lines[n] }) });

test('activate registers the completion on `\\` for .oro and Markdown, and the preview plugin', async () => {
  const load = Module._load;
  Module._load = function (request, ...rest) { return request === 'vscode' ? fakeVscode : load.call(this, request, ...rest); };
  try {
    const subscriptions = [];
    const exports = await require('../extension/main.js').activate({ extensionPath: root, subscriptions });
    assert.equal(typeof exports.extendMarkdownIt, 'function');
    assert.equal(registered.length, 1);
    const { selector, provider, triggers } = registered[0];
    assert.deepEqual(selector.map((s) => s.language).sort(), ['markdown', 'oroboros']);
    assert.deepEqual(triggers, ['\\']);
    assert.equal(subscriptions.length, 1);

    const list = provider.provideCompletionItems(doc('oroboros', ['fn f(x \\in S)']), { line: 0, character: 10 });
    const first = list[0];
    assert.deepEqual(first.label, { label: '∈', detail: '  \\in', description: 'element of' });
    assert.equal(first.insertText, '∈');
    assert.equal(first.filterText, '\\in');
    assert.deepEqual(first.range, new Range(0, 7, 0, 10));
    assert.equal(list.length, Object.keys(symbolNames).length);

    assert.equal(provider.provideCompletionItems(doc('markdown', ['text \\in']), { line: 0, character: 8 }), undefined);
    assert.equal(provider.provideCompletionItems(doc('markdown', ['```oro', 'x \\in']), { line: 1, character: 5 }).length, list.length);
  } finally {
    Module._load = load;
  }
});

test('the package activates for .oro and Markdown and ships the list', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.deepEqual(pkg.activationEvents.sort(), ['onLanguage:markdown', 'onLanguage:oroboros']);
  assert.match(readFileSync(join(root, '.vscodeignore'), 'utf8'), /^!extension\/symbols\.json$/m);
});
