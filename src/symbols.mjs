// The completion list's data, `extension/symbols.json`: each mathematical symbol with the ASCII
// spelling the reader accepts for it and what it is, in j.md §1.6's order.
import * as W from './words.mjs';

export function symbolList() {
  const spellingOf = {};
  for (const [spelling, symbol] of Object.entries(W.asciiSpellings)) spellingOf[symbol] = spelling;
  spellingOf['∖'] = '\\'; // a backslash beginning no spelling (core/jlex.go)
  spellingOf['⇒'] = '=>';
  spellingOf['⇔'] = '<=>';

  for (const symbol of Object.values(W.asciiSpellings)) {
    if (!(symbol in W.symbolNames)) throw new Error(`src/words.mjs symbolNames has no entry for ${symbol}`);
  }
  return Object.entries(W.symbolNames).map(([symbol, name]) => {
    const spelling = spellingOf[symbol];
    if (!spelling) throw new Error(`no ASCII spelling for ${symbol}`);
    return { symbol, spelling, name };
  });
}
