// @ts-check
'use strict';

// The Markdown preview's plugin over the language's grammar (extension/highlight.js), with the
// grammar loaded by the regex engine VS Code itself runs grammars with.

const fs = require('fs');
const path = require('path');
const vsctm = require('vscode-textmate');
const onig = require('vscode-oniguruma');
const { extendMarkdownIt } = require('./highlight');

/** @param {string} root the extension's folder */
async function loadGrammar(root) {
  const wasm = fs.readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm'));
  await onig.loadWASM(wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength));
  const file = path.join(root, 'syntaxes', 'oroboros.tmLanguage.json');
  const registry = new vsctm.Registry({
    onigLib: Promise.resolve({
      createOnigScanner: (sources) => new onig.OnigScanner(sources),
      createOnigString: (s) => new onig.OnigString(s),
    }),
    loadGrammar: async (scope) =>
      scope === 'source.oroboros' ? vsctm.parseRawGrammar(fs.readFileSync(file, 'utf8'), file) : null,
  });
  const grammar = await registry.loadGrammar('source.oroboros');
  if (!grammar) throw new Error(`no grammar at ${file}`);
  return grammar;
}

/**
 * The plugin, once the grammar is loaded: `md => md` with Oroboros blocks highlighted.
 * @param {string} root the extension's folder
 */
async function markdownItPlugin(root) {
  const grammar = await loadGrammar(root);
  return (/** @type {any} */ md) => extendMarkdownIt(md, grammar, vsctm.INITIAL);
}

module.exports = { loadGrammar, markdownItPlugin };
