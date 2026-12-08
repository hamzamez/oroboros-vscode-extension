// The grammar as VS Code runs it: vscode-textmate over the Oniguruma VS Code ships.
//   node test/tokenize.mjs FILE [FIRST [LAST]]   print each line's tokens and scopes
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vsctm from 'vscode-textmate';
import onig from 'vscode-oniguruma';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const grammarPath = join(root, 'syntaxes', 'oroboros.tmLanguage.json');

let onigReady;
export function onigLib() {
  onigReady ??= (async () => {
    const wasm = readFileSync(join(dirname(require.resolve('vscode-oniguruma')), 'onig.wasm'));
    await onig.loadWASM(wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength));
    return {
      createOnigScanner: (sources) => new onig.OnigScanner(sources),
      createOnigString: (s) => new onig.OnigString(s),
    };
  })();
  return onigReady;
}

// A registry of grammars by scope name, `{ scope: path }`, with VS Code's injections.
export function registry(paths, injections = {}) {
  return new vsctm.Registry({
    onigLib: onigLib(),
    loadGrammar: async (scope) => {
      const p = paths[scope];
      return p ? vsctm.parseRawGrammar(readFileSync(p, 'utf8'), p) : null;
    },
    getInjections: (scope) => injections[scope],
  });
}

export const syntaxes = join(root, 'syntaxes');

let loaded;
export async function loadGrammar() {
  loaded ??= await registry({ 'source.oroboros': grammarPath }).loadGrammar('source.oroboros');
  return loaded;
}

// Each line's tokens, `[text, scopes below the root]`, and the rule stack's depth after it.
export async function tokenize(text) {
  const g = await loadGrammar();
  const lines = text.split(/\r?\n/);
  let stack = vsctm.INITIAL;
  const out = [];
  for (const line of lines) {
    const r = g.tokenizeLine(line, stack);
    stack = r.ruleStack;
    out.push({
      line,
      tokens: r.tokens.map((t) => [line.slice(t.startIndex, t.endIndex), t.scopes.slice(1)]),
      depth: stack.depth,
    });
  }
  return out;
}

// One line per token: its text, then its innermost scope (and the enclosing meta scopes).
export function render(lines, first = 1, last = lines.length) {
  const rows = [];
  for (let i = first - 1; i < last && i < lines.length; i++) {
    const { line, tokens } = lines[i];
    rows.push(`${String(i + 1).padStart(3)} | ${line}`);
    for (const [text, scopes] of tokens) {
      if (text.trim() === '') continue;
      const inner = scopes.length ? scopes[scopes.length - 1].replace(/\.oroboros$/, '') : '-';
      const meta = scopes.slice(0, -1).filter((s) => s.startsWith('meta.')).map((s) => s.replace(/\.oroboros$/, ''));
      rows.push(`      ${JSON.stringify(text).padEnd(24)} ${inner}${meta.length ? `  [${meta.join(' ')}]` : ''}`);
    }
  }
  return rows.join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, first, last] = process.argv.slice(2);
  const lines = await tokenize(readFileSync(file, 'utf8'));
  console.log(render(lines, first ? +first : 1, last ? +last : lines.length));
}
