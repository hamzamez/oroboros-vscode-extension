// @ts-check
'use strict';

// Completion of the mathematical symbols: typing `\` offers each symbol with the ASCII spelling
// the reader accepts for it (j.md §1.6), `∈  \in`, and choosing one writes the symbol in place of
// the spelling typed so far, since a file stores the symbol (ADR 0065). The list is
// symbols.json, which scripts/build.mjs makes from src/words.mjs, so it is the lexer's.
//
// Nothing here needs VS Code; extension/main.js turns these answers into its completion items.

/** @type {{ symbol: string, spelling: string, name: string }[]} */
const SYMBOLS = require('./symbols.json');

/**
 * Where a completion would start on this line: the backslash before the cursor, with only
 * letters between them, or null where there is none, or the cursor is inside a string (where a
 * backslash begins an escape).
 * @param {string} line the line's text
 * @param {number} cursor the cursor's column
 * @returns {number | null} the backslash's column
 */
function backslashBefore(line, cursor) {
  let i = cursor;
  while (i > 0 && /[A-Za-z]/.test(line[i - 1])) i--;
  if (i === 0 || line[i - 1] !== '\\') return null;
  const start = i - 1;
  if (insideString(line, start)) return null;
  return start;
}

/**
 * Whether column `at` is inside a string literal: an odd number of unescaped quotes before it,
 * outside a comment.
 * @param {string} line
 * @param {number} at
 */
function insideString(line, at) {
  let inside = false;
  for (let i = 0; i < at; i++) {
    const c = line[i];
    if (!inside && c === '/' && line[i + 1] === '/') return false;
    if (inside && c === '\\') { i++; continue; }
    if (c === '"') inside = !inside;
  }
  return inside;
}

/**
 * The symbols a completion offers, their order, and what the editor filters them by: the
 * spelling, so `\cu` leaves ∪.
 */
function items() {
  return SYMBOLS.map((s, i) => ({
    symbol: s.symbol,
    spelling: s.spelling,
    name: s.name,
    filterText: s.spelling.startsWith('\\') ? s.spelling : `\\${s.spelling}`,
    sortText: String(i).padStart(2, '0'),
  }));
}

/**
 * Whether line `at` of a Markdown document, given its lines up to and including that one, is
 * inside a fenced block whose language is `oro` or `oroboros` (CommonMark's fences: three or
 * more backticks or tildes, closed by at least as many of the same character).
 * @param {string[]} lines
 * @param {number} at
 */
function insideOroFence(lines, at) {
  /** @type {{ char: string, length: number, oro: boolean } | null} */
  let open = null;
  /** @param {string | undefined} line @param {{ char: string, length: number }} o */
  const closes = (line, o) => {
    const m = /^\s{0,3}(`{3,}|~{3,})\s*$/.exec(line ?? '');
    return !!m && m[1][0] === o.char && m[1].length >= o.length;
  };
  for (let i = 0; i < at; i++) {
    if (open) {
      if (closes(lines[i], open)) open = null;
      continue;
    }
    const m = /^\s{0,3}(`{3,}|~{3,})(.*)$/.exec(lines[i]);
    if (!m) continue;
    const [, fence, info] = m;
    if (fence[0] === '`' && info.includes('`')) continue; // an inline span, not a fence
    open = { char: fence[0], length: fence.length, oro: /^(oro|oroboros)$/i.test(info.trim().split(/\s+/)[0] ?? '') };
  }
  // the closing fence's own line is outside
  return !!open && open.oro && !closes(lines[at], open);
}

module.exports = { SYMBOLS, backslashBefore, insideString, items, insideOroFence };
