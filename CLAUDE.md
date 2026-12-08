# CLAUDE.md

The VS Code extension for Oroboros: syntax highlighting for `.oro`, published to the Marketplace as
`hamzamez.oroboros`, version 0.1.x, a preview while the language is unreleased.

## Where the truth is

- **The language's repository is read, never written.** It is `../oroboros` (or `$OROBOROS`),
  GitHub `hamzamez/Oroboros`. Its `docs/spec/j.md` §1 (lexical structure) and §2 (grammar) say what
  the highlighter must know; `core/jlex.go` is the lexer itself; `docs/spec/inventory.md` lists every
  word the compiler knows.
- **`src/words.mjs` is the vocabulary**, each list beside its source; `npm run sync` compares it
  with j.md §1.4, the lexer's `symbols` and `ascii` tables, and inventory.md's `repr` choices. When
  the language changes, sync fails first: change the list, then the grammar if a word's place is new.
- **`src/grammar.mjs` builds the grammar**; `syntaxes/oroboros.tmLanguage.json` is its output,
  committed because VS Code reads it, and checked by `npm test` to be what `src/` makes. Never edit
  the JSON by hand.

## How the grammar is built

A TextMate grammar is a lexer with a little memory, so this one is the lexer's token classes
(j.md §1.3) plus four regions where a position changes a word's meaning: a header (`fn`, `spec`,
`lemma`, and an arrow inside a binder), a `set` declaration's line, a host body, and the model's
lines in a target file. **Every region ends at a token that cannot belong to it** (a brace, a comma,
a closing parenthesis, the end of its line), so nothing leaks past a declaration. The first version
(another agent's, replaced 2026-12-08) leaked through long state machines; do not reintroduce one.

**Markdown**: `markdownGrammar()` in the same file is an injection into VS Code's Markdown grammar
(`L:text.html.markdown`, `injectTo` in package.json) for fences whose first word is `oro` or
`oroboros`, written in the shape Markdown's own grammar uses for ```` ```go ````. hamza chose these
two fence names only (2026-12-08); the language's repository writes Oroboros as ```` ```go ```` and
moving it is the repository's decision, not the extension's. `test/markdown.test.mjs` runs the
injection against VS Code's Markdown grammar, vendored in `test/vendor/` (MIT, never packaged).

**The Markdown preview** colours code with highlight.js, which no grammar reaches, so the extension
has code for it alone: `extension/main.js`, activated by VS Code's Markdown extension through
`markdown.markdownItPlugins`, loads the same TextMate grammar with `vscode-textmate` and
`vscode-oniguruma` (the extension's only runtime dependencies) and wraps the preview's `highlight`
function; `extension/highlight.js` answers for `oro`/`oroboros` fences with highlight.js's class
names, chosen from each token's scopes, which the preview's stylesheet colours per theme. One grammar,
so editor and preview cannot disagree; do not add a second, highlight.js, grammar.

Scopes are TextMate's standard ones (`keyword.control`, `storage.type.function`,
`entity.name.function`, `variable.parameter`, `constant.other.symbol`, …) so every theme colours
the language without rules of its own. Each ends in `.oroboros`.

## Checks

- `npm test`: the grammars are `src/`'s; ```oro blocks are Oroboros inside Markdown, in the editor
  (`test/markdown.test.mjs`) and the preview (`test/preview.test.mjs`, markdown-it with the plugin);
  each fixture in `test/fixtures/` tokenizes as its `.snap`; every `.oro` file of the language's repository (about 1,500) tokenizes with no leaked region and
  no `invalid.*` token; the vocabulary agrees with the language. The corpus and sync checks skip,
  saying so, without the repository. Each check refuses a planted fault first.
- After a deliberate grammar change: `npm run test:update`, then read the snapshots' diff.
- `node test/tokenize.mjs FILE [FIRST [LAST]]` shows every token and its scope.
- CI (`.github/workflows/ci.yml`) checks out the language beside the extension, runs the tests,
  packages the `.vsix`, and runs weekly so a change in the language shows.

## Publishing

`npm run package` makes `oroboros-X.Y.Z.vsix`; `.vscodeignore` ships only the manifest, the grammars,
the language configuration, the icons, `extension/*.js`, the files of the two runtime dependencies
that code loads (about 550 KB, mostly `onig.wasm`), README, CHANGELOG and LICENSE. After changing
what ships, unpack the `.vsix` and run its plugin from there: nothing outside it may be needed. Publishing (`vsce publish`,
and `ovsx publish` for Open VSX) needs the owner's tokens and is his to do. The icon is drawn by
`npm run icon` (`scripts/icon.mjs`), never edited as a picture.

## The extension's code

`extension/main.js` is all of it that touches VS Code, activated on `onLanguage:oroboros` and
`onLanguage:markdown` and by the Markdown preview:

- **Symbol completion** (`extension/symbols.js`): typing `\` offers each symbol beside its ASCII
  spelling (`∈  \in`), filtered by the spelling, writing the symbol, since a file stores the symbol
  (j.md §1.6). The list is `extension/symbols.json`, made by `npm run build` from `src/words.mjs`
  (`asciiSpellings`, and `symbolNames` for what each is, which the build requires for every
  spelling the lexer has), so it is the lexer's. Not inside a string (a backslash begins an
  escape); in Markdown only inside a ```oro block.
- **The preview plugin** (`extension/preview.js`, `extension/highlight.js`), above.

`symbols.js`, `preview.js` and `highlight.js` need no VS Code and are tested directly;
`test/symbols.test.mjs` runs `main.js`'s `activate` against a stand-in `vscode` module. Never run a
test that opens a VS Code window.
