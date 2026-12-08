// @ts-check
'use strict';

// A block of Oroboros as the Markdown preview's HTML: the editor's own grammar
// (syntaxes/oroboros.tmLanguage.json) tokenizes it, and each token's scopes choose one of
// highlight.js's classes, which the preview's stylesheet colours for every theme. So the
// preview and the editor agree, and there is one grammar.

/** Each scope prefix and the highlight.js class it becomes, tried innermost scope first. */
const CLASSES = [
  ['comment', 'hljs-comment'],
  ['invalid', 'hljs-deletion'],
  ['meta.interpolation', 'hljs-subst'],
  ['punctuation.section.interpolation', 'hljs-subst'],
  ['variable.other.splice', 'hljs-subst'],
  ['constant.other.placeholder', 'hljs-subst'],
  ['constant.character.escape', 'hljs-char escape_'],
  ['string', 'hljs-string'],
  ['constant.numeric', 'hljs-number'],
  ['constant.language', 'hljs-literal'],
  ['constant.other.symbol', 'hljs-symbol'],
  ['punctuation.definition.tag', 'hljs-symbol'],
  ['support.function', 'hljs-built_in'],
  ['support.type', 'hljs-type'],
  ['entity.name.type', 'hljs-type'],
  ['entity.name.function', 'hljs-title function_'],
  ['entity.name.namespace', 'hljs-title class_'],
  ['variable.parameter', 'hljs-params'],
  ['variable.other.property', 'hljs-property'],
  ['variable.language', 'hljs-variable language_'],
  ['storage', 'hljs-keyword'],
  ['keyword.operator', 'hljs-operator'],
  ['keyword', 'hljs-keyword'],
];

/**
 * The class of a token from its scopes, innermost first; a punctuation or a plain name has
 * none, but a string's or a comment's delimiters take the class of what they delimit.
 * @param {string[]} scopes
 * @returns {string | null}
 */
function classOf(scopes) {
  for (let i = scopes.length - 1; i >= 0; i--) {
    const s = scopes[i];
    for (const [prefix, cls] of CLASSES) {
      if (s === prefix || s.startsWith(prefix + '.')) return cls;
    }
    if (s.startsWith('punctuation.') && !s.startsWith('punctuation.definition.')) return null;
  }
  return null;
}

/** @param {string} s */
function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

/**
 * @param {import('vscode-textmate').IGrammar} grammar
 * @param {import('vscode-textmate').StateStack} initial
 * @param {string} code
 */
function highlight(grammar, initial, code) {
  let stack = initial;
  const out = [];
  for (const line of code.split(/\r?\n/)) {
    const r = grammar.tokenizeLine(line, stack);
    stack = r.ruleStack;
    let html = '';
    for (const t of r.tokens) {
      const text = escapeHtml(line.slice(t.startIndex, t.endIndex));
      const cls = classOf(t.scopes);
      html += cls ? `<span class="${cls}">${text}</span>` : text;
    }
    out.push(html);
  }
  return out.join('\n');
}

/** A fence's language: the first word of its info string. @param {string} lang */
const isOroboros = (lang) => /^(oro|oroboros)$/i.test((lang ?? '').trim().split(/\s+/)[0] ?? '');

/**
 * The markdown-it plugin: the preview's highlighter, answering for Oroboros blocks and handing
 * every other block to the highlighter it had.
 * @param {any} md a markdown-it instance
 * @param {import('vscode-textmate').IGrammar} grammar
 * @param {import('vscode-textmate').StateStack} initial
 */
function extendMarkdownIt(md, grammar, initial) {
  const previous = md.options.highlight;
  md.options.highlight = (/** @type {string} */ code, /** @type {string} */ lang, /** @type {string} */ attrs) => {
    if (isOroboros(lang)) {
      try {
        return highlight(grammar, initial, code.replace(/\n$/, ''));
      } catch {
        // fall through to the preview's own
      }
    }
    return previous ? previous(code, lang, attrs) : '';
  };
  return md;
}

module.exports = { classOf, highlight, isOroboros, extendMarkdownIt };
