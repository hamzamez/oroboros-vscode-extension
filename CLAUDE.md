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

Scopes are TextMate's standard ones (`keyword.control`, `storage.type.function`,
`entity.name.function`, `variable.parameter`, `constant.other.symbol`, …) so every theme colours
the language without rules of its own. Each ends in `.oroboros`.

## Checks

- `npm test`: the grammar is `src/`'s; each fixture in `test/fixtures/` tokenizes as its `.snap`;
  every `.oro` file of the language's repository (about 1,500) tokenizes with no leaked region and
  no `invalid.*` token; the vocabulary agrees with the language. The corpus and sync checks skip,
  saying so, without the repository. Each check refuses a planted fault first.
- After a deliberate grammar change: `npm run test:update`, then read the snapshots' diff.
- `node test/tokenize.mjs FILE [FIRST [LAST]]` shows every token and its scope.
- CI (`.github/workflows/ci.yml`) checks out the language beside the extension, runs the tests,
  packages the `.vsix`, and runs weekly so a change in the language shows.

## Publishing

`npm run package` makes `oroboros-X.Y.Z.vsix`; `.vscodeignore` ships only the manifest, the grammar,
the language configuration, the icons, README, CHANGELOG and LICENSE. Publishing (`vsce publish`,
and `ovsx publish` for Open VSX) needs the owner's tokens and is his to do. The icon is drawn by
`npm run icon` (`scripts/icon.mjs`), never edited as a picture.

## Next, when asked

Completion of the mathematical symbols: typing `\` offers each symbol with its ASCII spelling beside
it (`∈ \in`, `∪ \cup`, …), from `asciiSpellings` in `src/words.mjs`. It needs the extension's first
code (`main`, an activation event, a completion provider), so it is a version of its own.
