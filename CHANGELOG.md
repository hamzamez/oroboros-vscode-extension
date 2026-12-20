# Changelog

## 0.1.2 (preview)

- A notation's block is text: `grammar.peg { … }`, `text #{ … }#`, and the names a file asks to write bare, `use grammar (peg)`. Where a name before `{` could be a loop's start, it is left as it was.

## 0.1.1 (preview)

- `throws`, a host declaration that signals failure by throwing, and `by`, in
  `` repr shift 63 by go.`>>`, go.`&` ``, highlighted as the language's words.
- A value named `private` is no longer marked as the refused word; only `private` before a
  declaration is.

## 0.1.0 (preview)

The first release, written from the language's specification, `docs/spec/j.md` §1–2, and its lexer.

- Highlighting for programs, libraries and target files: headers, parameters and modes, blocks
  and state, choice and iteration, sets, formulas, tags and primes, host bodies and their
  templates, and the model's data.
- Every mathematical symbol and its TLA+ ASCII spelling highlighted alike.
- Refused spellings and bidirectional control characters marked.
- Fenced ```oro and ```oroboros blocks in Markdown highlighted as Oroboros, in the editor and in
  the Markdown preview.
- Completion of the mathematical symbols: `\` offers each symbol beside its ASCII spelling and
  writes the symbol, in .oro files and in Markdown's ```oro blocks.
- Comments, brackets, auto-closing pairs, indentation, and whole-name word selection.
