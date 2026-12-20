// THE GRAMMAR, as a function of the vocabulary (src/words.mjs). scripts/build.mjs writes it
// to syntaxes/oroboros.tmLanguage.json, the file VS Code reads.
//
// A TextMate grammar is a lexer with a little memory, not a parser, so this one is built
// from the lexer's token classes (j.md §1.3, core/jlex.go) and keeps memory only where a
// position changes what a word means:
//
//   - a definition's or an arrow's HEADER, `fn f(x ∈ S) (R) where φ ensure ψ pure`, where
//     the clause words and modes are keywords, the binders are parameters, and every
//     UpperCamelCase name is a set (j.md §2.4);
//   - a `set` declaration's line, whose right side is a set (j.md §2.2, §2.9);
//   - a HOST BODY, `host expr "…${x}…" import "p"`, whose string is a template (j.md §2.5,
//     §2.11);
//   - a target file's model lines, `repr …`, `realize …`, `glue …` (j.md §2.12).
//
// Every region ends at a token that cannot belong to it (a brace, a comma, a closing
// parenthesis, the end of its line), so an unbalanced region closes at the next such token
// and nothing leaks past a declaration: test/corpus.test.mjs holds that on every .oro file of
// the language's repository.

import * as W from './words.mjs';

const r = String.raw;

// j.md §1.3: an identifier is UAX #31's, a letter or `_` then letters, digits, marks and `_`,
// with an optional final `?`.
const IDC = r`[\p{L}\p{N}\p{M}_]`;
const ID = r`[\p{L}_]${IDC}*\??`;
const CAP = r`\p{Lu}${IDC}*\??`;
const QUOTED = r`\x60[^\x60\n]*\x60`; // `…`
// A word starts where no identifier character precedes it and it is not a member (j.md §1.4,
// "after `.`, any word is a member"); a range's `..` is no member's dot.
const START = r`(?:(?<=\.\.)|(?<![\p{L}\p{N}\p{M}_?.]))`;
const END = r`(?![\p{L}\p{N}\p{M}_?])`;
// A contextual word is an identifier where an expression uses it: bound, written, applied,
// indexed or projected.
const NOT_USED_AS_NAME = r`(?!\s*(?:=(?![=>])|:=|\(|\[|\.(?!\.)))`;

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
const alt = (ws) => [...ws].sort((a, b) => b.length - a.length).map(esc).join('|');
const word = (ws) => `${START}(?:${alt(ws)})${END}`;

// ---------------------------------------------------------------- operators

const classScope = {
  set: 'keyword.operator.set',
  quantifier: 'keyword.operator.quantifier',
  implication: 'keyword.operator.logical.implication',
  logical: 'keyword.operator.logical',
  comparison: 'keyword.operator.comparison',
  arithmetic: 'keyword.operator.arithmetic',
  bitwise: 'keyword.operator.bitwise',
  mapsto: 'keyword.operator.mapsto',
  assignment: 'keyword.operator.assignment',
  definition: 'keyword.operator.assignment.definition',
  arrow: 'keyword.operator.arrow',
  spread: 'keyword.operator.spread',
  range: 'keyword.operator.range',
  accessor: 'punctuation.accessor',
  colon: 'punctuation.separator.colon',
  comma: 'punctuation.separator.comma',
  semicolon: 'punctuation.terminator.statement',
};
const bracketScope = {
  '(': 'punctuation.section.parens.begin', ')': 'punctuation.section.parens.end',
  '[': 'punctuation.section.brackets.begin', ']': 'punctuation.section.brackets.end',
  '{': 'punctuation.section.braces.begin', '}': 'punctuation.section.braces.end',
};

function symbolOf(sym) {
  for (const [cls, syms] of Object.entries(W.symbolClasses)) {
    if (syms.includes(sym)) return cls;
  }
  throw new Error(`no class for ${sym}`);
}

// Maximal munch over every symbol and ASCII spelling at once (j.md §1.6): one regex whose
// alternatives are longest first, each its own group, so `<=>` is never `<=` then `>`.
function operators() {
  const entries = [];
  for (const [cls, syms] of Object.entries(W.symbolClasses)) {
    for (const s of syms) {
      const scope = cls === 'brackets' ? bracketScope[s] : classScope[cls];
      entries.push({ re: esc(s), len: s.length, scope });
    }
  }
  for (const [spelling, sym] of Object.entries(W.asciiSpellings)) {
    if (sym === '∅') continue; // a name, below
    entries.push({ re: `${esc(spelling)}${END}`, len: spelling.length, scope: classScope[symbolOf(sym)] });
  }
  // A backslash that begins no spelling is set difference (core/jlex.go).
  entries.push({ re: r`\\`, len: 1, scope: classScope.set });
  entries.sort((a, b) => b.len - a.len);
  const captures = {};
  entries.forEach((e, i) => { captures[i + 1] = { name: `${e.scope}.oroboros` }; });
  return { match: entries.map((e) => `(${e.re})`).join('|'), captures };
}

// ---------------------------------------------------------------- the grammar

const n = (scope) => ({ name: `${scope}.oroboros` });
const inc = (...names) => names.map((x) => ({ include: `#${x}` }));

// Oroboros inside Markdown: a fenced block whose info string's first word is `oro` or
// `oroboros`, ```oro, injected into VS Code's Markdown grammar ahead of its own rules (`L:`),
// its body the language's grammar. The fence's shape is Markdown's own, as its grammar
// writes it for ```go (markdown-basics, `fenced_code_block_go`).
export const FENCE_LANGUAGES = ['oro', 'oroboros'];

// notationBlock is a notation's name, its arguments and its block after `before`, whose one group, where it has one, is code.
function notationBlock(before, open, close, inner) {
  const lead = before.startsWith('^') ? before : `${before}()`;
  return {
    // a construct's word is no notation's name
    begin: `${lead}(?!(?:${alt([...W.reserved, 'record'])})${END})(?:(${ID})\\.)?(${ID})(\\((?:[^()\\n]|\\([^()\\n]*\\))*\\))?\\s*${open}`,
    beginCaptures: {
      1: { patterns: inc('item') },
      2: n('entity.name.namespace'),
      3: n('entity.name.function.notation'),
      4: { patterns: inc('item') },
      5: n('punctuation.definition.string.begin'),
      6: n('punctuation.definition.string.begin'),
    },
    end: close,
    endCaptures: { 1: n('punctuation.definition.string.end'), 2: n('punctuation.definition.string.end') },
    contentName: 'string.unquoted.notation.oroboros',
    patterns: inner,
  };
}

export function markdownGrammar() {
  return {
    $schema: 'https://raw.githubusercontent.com/martinring/tmlanguage/master/tmlanguage.json',
    scopeName: 'markdown.oroboros.codeblock',
    injectionSelector: 'L:text.html.markdown',
    patterns: [{ include: '#fenced' }],
    repository: {
      fenced: {
        begin: `(^|\\G)(\\s*)(\`{3,}|~{3,})\\s*(?i:(${FENCE_LANGUAGES.join('|')})((\\s+|:|,|\\{|\\?)[^\`]*)?$)`,
        name: 'markup.fenced_code.block.markdown',
        end: r`(^|\G)(\2|\s{0,3})(\3)\s*$`,
        beginCaptures: {
          3: { name: 'punctuation.definition.markdown' },
          4: { name: 'fenced_code.block.language.markdown' },
          5: { name: 'fenced_code.block.language.attributes.markdown' },
        },
        endCaptures: { 3: { name: 'punctuation.definition.markdown' } },
        patterns: [
          {
            begin: r`(^|\G)(\s*)(.*)`,
            while: r`(^|\G)(?!\s*([\x60~]{3,})\s*$)`,
            contentName: 'meta.embedded.block.oroboros',
            patterns: [{ include: 'source.oroboros' }],
          },
        ],
      },
    },
  };
}

export function grammar() {
  const repository = {
    // ------------------------------------------------------------ gaps and literals
    bidi: {
      // j.md §1.1: refused anywhere, comments and strings included (Trojan Source).
      match: r`[\x{202A}-\x{202E}\x{2066}-\x{2069}]`,
      name: 'invalid.illegal.bidi-control.oroboros',
    },
    comment: {
      begin: '//',
      beginCaptures: { 0: n('punctuation.definition.comment') },
      end: '$',
      name: 'comment.line.double-slash.oroboros',
      patterns: inc('bidi'),
    },
    escape: {
      patterns: [
        { match: r`\\(?:[tnr\\"]|u\{[0-9A-Fa-f]{1,6}\})`, name: 'constant.character.escape.oroboros' },
        { match: r`\\.?`, name: 'invalid.illegal.unknown-escape.oroboros' },
      ],
    },
    string: {
      // j.md §1.3: six escapes, no raw newline, so a string ends with its line.
      begin: '"',
      beginCaptures: { 0: n('punctuation.definition.string.begin') },
      end: r`"|$`,
      endCaptures: { 0: n('punctuation.definition.string.end') },
      name: 'string.quoted.double.oroboros',
      patterns: inc('escape', 'bidi'),
    },
    template: {
      // j.md §2.11: a host template's named splices, `${x}`, `${#}`, `${r:b}`, `${b.lo}`, with
      // `$${` a literal `${`; and §2.12's positional `%s` in the model's data.
      begin: '"',
      beginCaptures: { 0: n('punctuation.definition.string.begin') },
      end: r`"|$`,
      endCaptures: { 0: n('punctuation.definition.string.end') },
      name: 'string.quoted.double.template.oroboros',
      patterns: [
        { match: r`\$\$\{`, name: 'constant.character.escape.oroboros' },
        {
          match: r`(\$\{)([^}"\n]*)(\})`,
          name: 'meta.interpolation.oroboros',
          captures: {
            1: n('punctuation.section.interpolation.begin'),
            2: n('variable.other.splice'),
            3: n('punctuation.section.interpolation.end'),
          },
        },
        { match: '%s', name: 'constant.other.placeholder.oroboros' },
        ...inc('escape', 'bidi'),
      ],
    },
    quoted: {
      // j.md §1.3: a quoted name names what an identifier cannot, `` go.`>=` ``, `` `big+` ``.
      patterns: [
        {
          match: `(${QUOTED})(?=\\s*\\()`,
          captures: { 1: n('entity.name.function') },
        },
        { match: QUOTED, name: 'variable.other.quoted.oroboros' },
      ],
    },
    number: {
      // j.md §1.3, §1.6: a hexadecimal integer, a numeral (a `.` must be followed by a digit,
      // so `0..n` is a range), a decimal integer.
      patterns: [
        { match: r`(?<![\p{L}\p{N}\p{M}_])0[xX][0-9A-Fa-f]+`, name: 'constant.numeric.integer.hexadecimal.oroboros' },
        { match: r`(?<![\p{L}\p{N}\p{M}_])[0-9]+(?:\.[0-9]+(?:[eE][+-]?[0-9]+)?|[eE][+-]?[0-9]+)`, name: 'constant.numeric.decimal.oroboros' },
        { match: r`(?<![\p{L}\p{N}\p{M}_])[0-9]+`, name: 'constant.numeric.integer.decimal.oroboros' },
      ],
    },
    tag: {
      // j.md §1.3: `'` after an identifier is a prime, `x'`; anywhere else it begins a tag.
      patterns: [
        { match: r`(?<=[\p{L}\p{N}\p{M}_?])'`, name: 'keyword.operator.prime.oroboros' },
        {
          match: `(')(${r`[\p{L}_][\p{L}\p{N}_]*\??`})`,
          name: 'constant.other.symbol.tag.oroboros',
          captures: { 1: n('punctuation.definition.tag') },
        },
      ],
    },
    constant: {
      patterns: [
        { match: word(['true', 'false']), name: 'constant.language.boolean.oroboros' },
        // ∅ is a name, the empty set's (ADR 0090).
        { match: r`∅|\\emptyset(?![\p{L}\p{N}_])`, name: 'constant.language.empty-set.oroboros' },
      ],
    },
    operator: operators(),

    // ------------------------------------------------------------ names
    member: {
      // After `.`, any word is a member, reserved ones included (j.md §1.4).
      patterns: [
        {
          match: `(?<!\\.)(\\.)\\s*(${QUOTED}|${ID})(?=\\s*\\()`,
          captures: { 1: n('punctuation.accessor'), 2: n('entity.name.function') },
        },
        {
          match: `(?<!\\.)(\\.)\\s*(${CAP})`,
          captures: { 1: n('punctuation.accessor'), 2: n('entity.name.type') },
        },
        {
          match: `(?<!\\.)(\\.)\\s*(${QUOTED})`,
          captures: { 1: n('punctuation.accessor'), 2: n('variable.other.quoted') },
        },
        {
          match: `(?<!\\.)(\\.)\\s*(?=')`,
          captures: { 1: n('punctuation.accessor') },
        },
        {
          match: `(?<!\\.)(\\.)\\s*(${ID})`,
          captures: { 1: n('punctuation.accessor'), 2: n('variable.other.property') },
        },
      ],
    },
    builtin: {
      patterns: [
        { match: `${START}(?:${alt(W.builtinFunctions)})${END}(?=\\s*\\()`, name: 'support.function.builtin.oroboros' },
        { match: word(W.builtinSets), name: 'support.type.builtin.oroboros' },
      ],
    },
    name: {
      // In an expression an applied name is a function, an UpperCamelCase one a set by
      // convention (j.md §1.5), `_` the wildcard.
      patterns: [
        { match: `${START}(${ID})(?=\\s*\\()`, captures: { 1: n('entity.name.function') } },
        { match: `${START}${CAP}`, name: 'entity.name.type.oroboros' },
        { match: `${START}_${END}`, name: 'variable.language.wildcard.oroboros' },
        { match: `${START}${ID}`, name: 'variable.other.oroboros' },
      ],
    },
    'set-name': {
      // Where a set is expected every UpperCamelCase name is one, applied or not:
      // `Array(Int)`, `result.Result(T, E)`.
      patterns: [
        { match: `(?<!\\.)(\\.)\\s*(${CAP})`, captures: { 1: n('punctuation.accessor'), 2: n('entity.name.type') } },
        { match: `${START}${CAP}`, name: 'entity.name.type.oroboros' },
      ],
    },

    // ------------------------------------------------------------ keywords
    keyword: {
      patterns: [
        { match: word(['loop', 'case', 'if', 'else', 'try', 'expect']), name: 'keyword.control.oroboros' },
        { match: word(['again']), name: 'keyword.control.again.oroboros' },
        { match: word(['assert']), name: 'keyword.other.assert.oroboros' },
        { match: word(['axiom']), name: 'keyword.other.axiom.oroboros' },
        { match: word(['pub', 'export']), name: 'storage.modifier.oroboros' },
        {
          match: `${START}(var)${END}\\s*(${ID})?`,
          captures: { 1: n('storage.type.var'), 2: n('variable.other.readwrite') },
        },
        // A former always has its keyword (j.md §2.9): `array { … }`, `set { … }`,
        // `map { … }`, `map(cap)`, `record { … }`.
        { match: `${word(['array', 'set', 'map'])}`, name: 'keyword.other.former.oroboros' },
        { match: `${START}record(?=\\s*\\{)`, name: 'keyword.other.former.oroboros' },
        // `with` between a value and a brace (ADR 0128); `mod` between two operands (ADR 0082).
        { match: r`(?<=[\p{L}\p{N}\p{M}_?')\]\x60"])(\s+)(with)(?=\s*\{)`, captures: { 2: n('keyword.operator.with') } },
        { match: r`(?<=[\p{L}\p{N}\p{M}_?')\]\x60"])(\s+)(mod)(?=\s)`, captures: { 2: n('keyword.operator.arithmetic.mod') } },
        // A claim's words outside a header: a loop's `invariant`, a `where` on its own line.
        { match: `${word(W.clauses)}${NOT_USED_AS_NAME}(?!\\s*[,)])`, name: 'keyword.other.clause.oroboros' },
        // `out T` as an argument (j.md §2.7).
        { match: `${START}out(?=\\s+[\\p{L}_(])`, name: 'storage.modifier.mode.oroboros' },
        // `private` before a declaration is refused, private being the default (ADR 0078); a
        // value named `private` is a name.
        { match: r`^\s*(private)(?=\s+(?:pub|export|fn|spec|lemma|set)(?![\p{L}\p{N}\p{M}_?]))`, captures: { 1: n('invalid.deprecated.refused') } },
      ],
    },

    // ------------------------------------------------------------ items
    use: {
      match: `${START}(use)\\s+(${ID}(?:/${ID})*)(?:\\s+(as)\\s+(${ID}))?(?:\\s*(\\()([^()\\n]*)(\\)))?`,
      captures: {
        1: n('keyword.control.import'),
        2: n('entity.name.namespace'),
        3: n('keyword.control.import'),
        4: n('entity.name.namespace'),
        // the notations the file writes bare, `use grammar (peg)` (ADR 0258)
        5: n(bracketScope['(']),
        6: { patterns: [{ match: ID, name: 'entity.name.function.notation.oroboros' }, ...inc('operator')] },
        7: n(bracketScope[')']),
      },
    },
    // A NOTATION'S BLOCK IS TEXT (j.md §1.3, ADR 0251, 0258): `m.k(a) { w }`, its braces balanced, or `#ⁿ{ w }#ⁿ`. A grammar cannot look up which names are notations, and need not: `#{` begins nothing else, and
    // a name with `{` after it, where a value is bound on a line of its own or just past `(`, `,` or `->`, is no construct's head, which stands after `if`, `loop` and the like (`loop k = start {`).
    notation: {
      patterns: [
        notationBlock(START, r`(#+)(\{)`, r`(\})(\5)`, []),
        notationBlock(r`(?:(?<=[(,])|(?<=[(,>]\s))`, r`()(\{)`, r`(\})()`, inc('notation-braces')),
        notationBlock(`^(\\s*(?:pub\\s+)?${ID}\\s*:?=\\s*)`, r`()(\{)`, r`(\})()`, inc('notation-braces')),
      ],
    },
    'notation-braces': { begin: r`\{`, end: r`\}`, patterns: inc('notation-braces') },
    module: {
      patterns: [
        {
          match: `${START}(module)\\s+(${ID}(?:/${ID})*)`,
          captures: { 1: n('keyword.other.module'), 2: n('entity.name.namespace') },
        },
        {
          match: `${START}(provides)\\s+(${ID})\\s+(${ID}(?:/${ID})*)`,
          captures: { 1: n('keyword.other.module'), 2: n('entity.name.namespace'), 3: n('entity.name.namespace') },
        },
      ],
    },
    header: {
      // A definition's, a λ's or an arrow's header (j.md §2.2, §2.4, §2.7). It ends at the
      // brace of its body, or where an arrow ends inside a list, or at a line that does not
      // continue it.
      begin: `${START}(fn|spec|lemma|notation(?=\\s+${ID}\\())${END}\\s*(?:(${QUOTED})|(${ID}))?`,
      beginCaptures: {
        1: n('storage.type.function'),
        2: n('entity.name.function'),
        3: n('entity.name.function'),
      },
      // A line continues the header when it begins with a clause, a marker or a mode.
      end: r`(?=[{};,)\]}])|(?=^\s*(?!(?:` + alt([...W.clauses, ...W.headerMarkers, ...W.modes]) + r`)(?![\p{L}\p{N}\p{M}_?]))\S)`,
      name: 'meta.function.oroboros',
      patterns: [
        ...inc('comment', 'bidi'),
        {
          begin: r`\G\s*(\()`,
          beginCaptures: { 1: n('punctuation.section.parameters.begin') },
          end: r`\)`,
          endCaptures: { 0: n('punctuation.section.parameters.end') },
          name: 'meta.parameters.oroboros',
          patterns: [...inc('comment', 'binder'), { include: '#in-header' }],
        },
        {
          begin: r`\(`,
          beginCaptures: { 0: n('punctuation.section.parens.begin') },
          end: r`\)`,
          endCaptures: { 0: n('punctuation.section.parens.end') },
          name: 'meta.result.oroboros',
          patterns: [...inc('comment', 'named-binder'), { include: '#in-header' }],
        },
        { include: '#in-header' },
      ],
    },
    binder: {
      // A parameter: a name followed by its set, its mode, the next binder or the list's end.
      match: r`(?:(?<=[(,])|^)\s*` + `(${ID})` + r`(?=\s*'?\s*(?:[,)∈⊆]|\\in(?![\p{L}])|\\subseteq(?![\p{L}])))`,
      captures: { 1: n('variable.parameter') },
    },
    'named-binder': {
      // A named result, `(r ∈ U)`, `(dst' ∈ Array(0..255) linear)`: a lone name there is a set.
      match: r`(?:(?<=[(,])|^)\s*` + `(${ID})` + r`(?=\s*'?\s*(?:∈|\\in(?![\p{L}])))`,
      captures: { 1: n('variable.parameter') },
    },
    'in-header': {
      patterns: [
        ...inc('comment', 'bidi', 'string', 'header'),
        { include: '#former' },
        { include: '#group' },
        { match: word(W.clauses), name: 'keyword.other.clause.oroboros' },
        { match: word(W.headerMarkers), name: 'storage.modifier.oroboros' },
        { match: word(W.modes), name: 'storage.modifier.mode.oroboros' },
        ...inc('quoted', 'tag', 'constant', 'number', 'builtin', 'set-name', 'member', 'name', 'operator'),
      ],
    },
    group: {
      begin: r`\(`,
      beginCaptures: { 0: n('punctuation.section.parens.begin') },
      end: r`\)`,
      endCaptures: { 0: n('punctuation.section.parens.end') },
      patterns: inc('in-header'),
    },
    former: {
      // A former inside a header or a set: its braces are no body's.
      begin: `${START}(set|array|map|record)\\s*(\\{)`,
      beginCaptures: { 1: n('keyword.other.former'), 2: n('punctuation.section.braces.begin') },
      end: r`\}`,
      endCaptures: { 0: n('punctuation.section.braces.end') },
      patterns: inc('in-header'),
    },
    'set-declaration': {
      // `set S = e markers`, `set F(T, …) = e` (j.md §2.2): its right side is a set.
      begin: `^\\s*(?:(pub|export)\\s+)?(?:(pub|export)\\s+)?(set)\\s+(?:(${QUOTED})|(${ID}))`,
      beginCaptures: {
        1: n('storage.modifier'),
        2: n('storage.modifier'),
        3: n('storage.type.set'),
        4: n('entity.name.type'),
        5: n('entity.name.type'),
      },
      end: '$',
      name: 'meta.set.oroboros',
      patterns: [
        {
          begin: r`\G\s*(\()`,
          beginCaptures: { 1: n('punctuation.section.parameters.begin') },
          end: r`\)`,
          endCaptures: { 0: n('punctuation.section.parameters.end') },
          name: 'meta.parameters.oroboros',
          patterns: [...inc('comment', 'binder'), { include: '#in-header' }],
        },
        { include: '#host' },
        { match: word(W.setMarkers), name: 'storage.modifier.marker.oroboros' },
        { include: '#in-header' },
      ],
    },
    host: {
      // A host body (j.md §2.5): `host expr "…" import "p"`, `host stmt call F(&x, NULL) stdcall
      // lib "kernel32" niche NULL`, `set T = host "…"`.
      begin: `${START}(host)${END}${NOT_USED_AS_NAME}`,
      beginCaptures: { 1: n('keyword.other.host') },
      end: r`(?=\})|$`,
      name: 'meta.host.oroboros',
      patterns: [
        ...inc('comment', 'template'),
        { match: word(W.hostKinds), name: 'keyword.other.host-kind.oroboros' },
        {
          match: `${START}(call)\\s+(${ID})`,
          captures: { 1: n('keyword.other.call'), 2: n('entity.name.function') },
        },
        { match: word(W.hostClauses), name: 'keyword.other.host-clause.oroboros' },
        { match: word(['stdcall']), name: 'storage.modifier.convention.oroboros' },
        { match: word(['NULL']), name: 'constant.language.null.oroboros' },
        { match: word(W.hostRefused), name: 'invalid.deprecated.refused.oroboros' },
        { match: `${START}(?:len|size|ctx)(?=\\s*\\()`, name: 'support.function.builtin.oroboros' },
        { match: '&(?!&)', name: 'keyword.operator.address.oroboros' },
        ...inc('quoted', 'number', 'member', 'name', 'operator'),
      ],
    },
    repr: {
      // `repr 0..255 host "byte"`, `repr -2^63..2^63-1 word`, `repr POINT c(x, y) pack(4)`.
      begin: `^\\s*(repr)${END}(?:\\s+(${CAP})(?=\\s+c\\s*\\())?`,
      beginCaptures: { 1: n('keyword.other.model'), 2: n('entity.name.type') },
      end: '$',
      name: 'meta.model.repr.oroboros',
      patterns: [
        ...inc('comment', 'host', 'template'),
        { include: '#repr-word' },
        {
          // A C layout's fields, `c(dwSize ∈ DWORD = size, hwnd, &prc, name[N])`, may run on.
          begin: r`\(`,
          beginCaptures: { 0: n('punctuation.section.parens.begin') },
          end: r`\)`,
          endCaptures: { 0: n('punctuation.section.parens.end') },
          patterns: inc('repr-word', 'in-header'),
        },
        ...inc('in-header'),
      ],
    },
    'repr-word': { match: word(W.reprWords), name: 'keyword.other.model.oroboros' },
    realize: {
      // `realize OP = A, B checked C` (ADR 0088).
      begin: `^\\s*(realize)${END}`,
      beginCaptures: { 1: n('keyword.other.model') },
      end: '$',
      name: 'meta.model.realize.oroboros',
      patterns: [
        ...inc('comment'),
        { match: word(['checked']), name: 'keyword.other.host-clause.oroboros' },
        ...inc('quoted', 'member', 'name', 'operator'),
      ],
    },
    'model-line': {
      // The model's other declarations, each the first word of its line (j.md §2.12).
      begin: `^\\s*(${alt(W.modelLines)})${END}${NOT_USED_AS_NAME}`,
      beginCaptures: { 1: n('keyword.other.model') },
      end: '$',
      name: 'meta.model.oroboros',
      patterns: [
        ...inc('comment', 'template'),
        { match: word(['lib']), name: 'keyword.other.host-clause.oroboros' },
        ...inc('in-header'),
      ],
    },

    // ------------------------------------------------------------ everything
    item: {
      patterns: inc(
        'comment', 'bidi', 'string', 'use', 'notation', 'module', 'set-declaration', 'repr', 'realize',
        'model-line', 'host', 'header', 'keyword', 'constant', 'quoted', 'tag', 'number',
        'member', 'builtin', 'name', 'operator',
      ),
    },
  };

  return {
    $schema: 'https://raw.githubusercontent.com/martinring/tmlanguage/master/tmlanguage.json',
    name: 'Oroboros',
    scopeName: 'source.oroboros',
    fileTypes: ['oro'],
    patterns: inc('item'),
    repository,
  };
}
