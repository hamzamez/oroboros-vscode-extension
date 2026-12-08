# Oroboros for Visual Studio Code

Syntax highlighting for [Oroboros](https://github.com/hamzamez/Oroboros) (`.oro`), a language whose
types are sets and whose programs compile to Go, Windows, Android and the browser.

> **Preview.** Oroboros is young and changes quickly; this extension follows its surface, J, as
> specified in [`docs/spec/j.md`](https://github.com/hamzamez/Oroboros/blob/main/docs/spec/j.md).

## What it highlights

- **Programs**: definitions and their headers, `fn f(x ∈ S) (R) where φ ensure ψ pure`, with
  parameters, named results, modes (`linear`, `inout`, `out`, `kept`) and arrows; blocks, `var`
  state and `:=` writes; `loop`/`again`, `case`, `if`, `try`, `expect`, `assert`.
- **Sets and logic**: every mathematical symbol and its TLA+ ASCII spelling alike, `∈ \in`,
  `∪ \cup`, `⊆ \subseteq`, `∀ \A`, `⇒ =>`, `⊕ \oplus`, `÷ \div`, `↦ \mapsto`, `∅ \emptyset`;
  ranges `0..n-1`, `lo..`, `..hi`; formers `array { … }`, `set { x ∈ S : φ }`, `map { … }`,
  `record { … }`.
- **Values**: tags `'some(v)` and primes `x'`, told apart as the lexer does; integers, hexadecimal
  integers and numerals; strings with their six escapes, an unknown escape marked as an error;
  quoted names `` go.`>=` ``.
- **Target files**: host bodies `host expr "…${x}…" import "p"` with their named splices, C calls
  `host expr call F(&x, NULL) stdcall lib "kernel32"`, and the model's data: `repr`, `realize`,
  `glue`, `triple`, `fact`, `runtime`, `build`, ….
- **Markdown**: a fenced block marked `oro` or `oroboros` is highlighted as Oroboros in the
  editor and in the preview (`Ctrl+Shift+V`), by the same grammar, and `Ctrl+/` inside it
  writes `//`:

  ````markdown
  ```oro
  fn square(n ∈ Int) (Int) { n * n }
  ```
  ````
- **Typing the symbols**: type `\` and a list offers every symbol with its ASCII spelling beside
  it, `∈  \in`, `∪  \cup`, `⇒  =>`, …; keep typing to narrow it (`\cu` leaves `∪`) and pick one to
  write the symbol. It works in `.oro` files and in Markdown's ```oro blocks, and not inside a
  string, where `\` begins an escape.
- **Refused spellings** (`private`, `cdecl`, `jump`, …) are marked, as are the bidirectional
  control characters the language refuses anywhere.

Comments toggle with `Ctrl+/`, brackets and quotes close themselves, and a double click selects
a whole name, `upper?` and `text_of` included.

## Install

From the Marketplace, search for **Oroboros**. Or build it yourself:

```sh
npm ci
npm run package        # oroboros-0.1.0.vsix
code --install-extension oroboros-0.1.0.vsix
```

## Development

The grammar is generated, not written by hand: `src/words.mjs` is the vocabulary, each list
beside the place in the language's repository it comes from, and `src/grammar.mjs` builds
`syntaxes/oroboros.tmLanguage.json` from it.

```sh
npm run build          # write the grammar from src/
npm test               # the grammar is src/'s, the fixtures match their snapshots,
                       # and, with the language's repository beside this one, every .oro file
                       # in it tokenizes with no leaked region and no false error
npm run test:update    # rewrite the snapshots after a deliberate change, then read the diff
npm run sync           # the vocabulary against j.md §1.4 and the lexer, core/jlex.go
node test/tokenize.mjs FILE.oro   # every token of a file and its scope
```

The language's repository is looked for at `../oroboros`, or wherever `OROBOROS` points.
Press `F5` in VS Code to try the extension in a new window.

## License

[MIT](LICENSE)
