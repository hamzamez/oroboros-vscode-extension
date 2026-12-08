// @ts-check
'use strict';

// The extension's code. Highlighting is declared in package.json and runs none; this adds:
//
//   - completion of the mathematical symbols on `\`, in .oro files and in Markdown's ```oro
//     blocks (extension/symbols.js);
//   - the Markdown preview's highlighting of ```oro blocks (extension/preview.js), handed to VS
//     Code's Markdown extension, which activates this one for it (`markdown.markdownItPlugins`).

const vscode = require('vscode');
const { backslashBefore, insideOroFence, items } = require('./symbols');
const { markdownItPlugin } = require('./preview');

/** @param {vscode.TextDocument} document @param {vscode.Position} position */
function completions(document, position) {
  const line = document.lineAt(position.line).text;
  const start = backslashBefore(line, position.character);
  if (start === null) return undefined;
  if (document.languageId === 'markdown') {
    const lines = [];
    for (let i = 0; i <= position.line; i++) lines.push(document.lineAt(i).text);
    if (!insideOroFence(lines, position.line)) return undefined;
  }
  const range = new vscode.Range(position.line, start, position.line, position.character);
  return items().map((s) => {
    const item = new vscode.CompletionItem(
      { label: s.symbol, detail: `  ${s.spelling}`, description: s.name },
      s.symbol === '∅' ? vscode.CompletionItemKind.Constant : vscode.CompletionItemKind.Operator,
    );
    item.insertText = s.symbol;
    item.filterText = s.filterText;
    item.sortText = s.sortText;
    item.range = range;
    item.documentation = new vscode.MarkdownString(`\`${s.symbol}\` ${s.name}, spelled \`${s.spelling}\` in ASCII.`);
    return item;
  });
}

/** @param {vscode.ExtensionContext} context */
async function activate(context) {
  context.subscriptions.push(
    vscode.languages.registerCompletionItemProvider(
      [{ language: 'oroboros' }, { language: 'markdown' }],
      { provideCompletionItems: completions },
      '\\',
    ),
  );
  // The preview's plugin; if the grammar cannot be loaded the preview stays as it was, and
  // completion, registered above, still works.
  try {
    return { extendMarkdownIt: await markdownItPlugin(context.extensionPath) };
  } catch (e) {
    console.error('Oroboros: the Markdown preview will not highlight ```oro blocks:', e);
    return { extendMarkdownIt: (/** @type {any} */ md) => md };
  }
}

function deactivate() {}

module.exports = { activate, deactivate };
