// THE VOCABULARY: every word and symbol the grammar gives a meaning to, each list
// beside the place in the Oroboros repository it is taken from. `npm run sync`
// (scripts/sync.mjs) reads those places and fails where a list here differs.
//
// The source of truth for words is docs/spec/j.md §1.4, which the compiler pins to
// the reader by TestJsKeywordsAreTheReadersKeywords; for symbols it is core/jlex.go's
// `symbols` and `ascii` tables, the lexer itself.

// j.md §1.4, "Reserved, never an identifier".
export const reserved = [
  'fn', 'spec', 'lemma', 'set', 'array', 'map', 'var', 'loop', 'again', 'case', 'if', 'else',
  'try', 'expect', 'assert', 'use', 'module', 'provides', 'pub', 'export', 'axiom', 'true', 'false',
];

// j.md §1.4, "Contextual": keywords only in the clause positions the grammar gives them.
export const contextual = [
  'where', 'ensure', 'invariant', 'pure', 'index', 'variadic', 'throws', 'inout', 'out', 'linear', 'as',
  'host', 'expr', 'stmt', 'call', 'stdcall', 'import', 'lib', 'checked', 'comma_ok', 'success',
  'relevant', 'calls', 'ordered', 'kept', 'ctx', 'mod', 'record', 'with', 'notation',
];

// j.md §1.4, the model's data words (§2.12), and `NULL` among a C call's arguments.
export const model = [
  'repr', 'word', 'niche', 'narrow', 'segment', 'structural', 'backend', 'link', 'build', 'artifact',
  'data', 'include', 'fact', 'underlying', 'read', 'write', 'realize', 'glue', 'triple', 'cpu',
  'runtime', 'c', 'pack', 'size', 'len', 'NULL', 'by',
];

// j.md §1.4, "Read and refused", each with a message naming what replaced it.
export const refused = ['the', 'private', 'max_len', 'big_repr', 'int_repr', 'elem', 'ref', 'null', 'cdecl', 'jump', 'over'];

// ---------------------------------------------------------------- how the grammar uses them

// The clause words of a header (j.md §2.4): after a definition's or an arrow's parameters.
export const clauses = ['where', 'ensure', 'invariant'];
// `throws`: a host that signals failure by throwing (ADR 0222).
export const headerMarkers = ['pure', 'index', 'variadic', 'throws', 'calls', 'ordered'];
// A mode follows a binder's set (j.md §2.4); `kept` follows a host's callback parameter.
export const modes = ['linear', 'inout', 'out', 'kept'];
// A variant's markers after its union (j.md §2.2).
export const setMarkers = ['success', 'relevant'];

// The model's declarations, each the first word of its line in a target file (j.md §2.12;
// inventory.md §2 "Forms"). `repr` and `realize` have rules of their own.
export const modelLines = [
  'structural', 'backend', 'link', 'build', 'artifact', 'data', 'include', 'fact', 'underlying',
  'glue', 'triple', 'cpu', 'runtime',
];

// What may follow `repr SUBJECT` (inventory.md §2, "`repr` subjects and choices"), with the
// words of a C layout, `repr NAME c(…) pack(p)`, and `= size` (llvm.md §6b); `by` names a quotient by
// 2^k's shift and mask, `repr shift 63 by go.\`>>\`, go.\`&\`` (ADR 0226).
export const reprWords = [
  'word', 'niche', 'narrow', 'segment', 'read', 'write', 'big', 'limbs', 'shift', 'pair', 'wrap',
  'double', 'divide', 'scalar', 'emulated', 'library', 'ref', 'c', 'pack', 'size', 'by',
];

// A host body's clauses (j.md §2.5, inventory.md §2 "Header and host clauses").
export const hostKinds = ['expr', 'stmt'];
export const hostClauses = ['import', 'lib', 'checked', 'comma_ok', 'niche', 'segment'];
// Words of a host body that were replaced: `jump` and `cdecl` (ADR 0174), and among a C
// call's arguments `elem`, `ref` and `null` (ADR 0131).
export const hostRefused = ['jump', 'cdecl', 'elem', 'ref', 'null'];

// The language's set names (j.md §1.5, inventory.md §1 "The type language"). Any other
// UpperCamelCase name is a set by convention and is coloured as a type, not as a builtin.
export const builtinSets = ['Int', 'Nat', 'Bool', 'String', 'F64', 'Array', 'Map', 'Option'];

// Names the compiler gives every program, coloured as builtins where they are applied
// (inventory.md §1, "Names the compiler injects into every target", in J's spelling, and
// j.md §2.7's `zero`, §2.4's `elems`, ADR 0043's `ignore`, ADR 0147's `decimal`).
export const builtinFunctions = [
  'len', 'ignore', 'zero', 'elems', 'round', 'alloc', 'string_of', 'ascii', 'nulfree', 'nonempty',
  'utf8_decode', 'utf8_encode', 'utf8_valid', 'decimal',
];

// ---------------------------------------------------------------- symbols

// core/jlex.go's `ascii`: TLA+'s (and TeX's) ASCII spelling of each mathematical symbol,
// with `\emptyset`, which the lexer reads as the name ∅. A lone `\` is set difference.
export const asciiSpellings = {
  '\\in': '∈', '\\notin': '∉', '\\cup': '∪', '\\cap': '∩', '\\subseteq': '⊆', '\\subset': '⊂',
  '\\X': '×', '\\A': '∀', '\\E': '∃', '\\oplus': '⊕', '\\div': '÷', '\\mapsto': '↦',
  '\\emptyset': '∅',
};

// What each symbol is, for the completion list that offers it on `\` (extension/symbols.js), in
// j.md §1.6's order. The list's spellings are asciiSpellings, `\` alone for ∖, and `=>`, `<=>`
// for ⇒, ⇔ (j.md §1.6).
export const symbolNames = {
  '∈': 'element of',
  '∉': 'not an element of',
  '∪': 'union',
  '∩': 'intersection',
  '∖': 'set difference',
  '⊆': 'subset or equal',
  '⊂': 'proper subset',
  '×': 'Cartesian product',
  '∀': 'for all',
  '∃': 'there exists',
  '⇒': 'implies',
  '⇔': 'if and only if',
  '⊕': 'exclusive or',
  '÷': 'exact quotient',
  '↦': 'points to',
  '∅': 'the empty set',
};

// core/jlex.go's `symbols`, each in the class the grammar gives it.
export const symbolClasses = {
  set: ['∈', '∉', '∪', '∩', '∖', '⊆', '⊂', '×'],
  quantifier: ['∀', '∃'],
  implication: ['⇒', '⇔', '=>', '<=>'],
  logical: ['&&', '||', '!'],
  comparison: ['==', '!=', '<=', '>=', '<', '>'],
  arithmetic: ['++', '+', '-', '*', '/', '%', '^', '÷'],
  bitwise: ['<<', '>>', '&', '|', '~', '⊕'],
  mapsto: ['↦'],
  assignment: [':='],
  definition: ['='],
  arrow: ['->'],
  spread: ['...'],
  range: ['..'],
  accessor: ['.'],
  colon: [':'],
  comma: [','],
  semicolon: [';'],
  brackets: ['(', ')', '[', ']', '{', '}'],
};
