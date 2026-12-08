// The Markdown preview: extension/preview.js's plugin, which extension/main.js hands to VS Code's
// Markdown extension, applied to a markdown-it whose highlighter is the preview's (any language but
// ours its own answer), and test/fixtures/blocks.md rendered.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import MarkdownIt from 'markdown-it';

const require = createRequire(import.meta.url);
const root = join(import.meta.dirname, '..');
const { markdownItPlugin } = require('../extension/preview.js');
const { classOf, isOroboros } = require('../extension/highlight.js');
const source = readFileSync(join(import.meta.dirname, 'fixtures', 'blocks.md'), 'utf8');

// The preview's own highlighter stands in as a marker on whatever it highlights.
const preview = () => new MarkdownIt({ html: true, highlight: (code, lang) => `<i data-preview="${lang}">${code}</i>` });

const pluginP = markdownItPlugin(root);

test('the package declares the plugin and its code', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.contributes['markdown.markdownItPlugins'], true);
  assert.equal(require.resolve(join(root, pkg.main)), require.resolve('../extension/main.js'));
});

test('without the plugin no block is coloured by our grammar (the test sees the plugin)', () => {
  assert.doesNotMatch(preview().render(source), /hljs-/);
});

test('```oro and ```oroboros blocks are coloured by the grammar, others by the preview', async () => {
  const extendMarkdownIt = await pluginP;
  const html = extendMarkdownIt(preview()).render(source);
  assert.match(html, /<code class="language-oro"><span class="hljs-keyword">fn<\/span> <span class="hljs-title function_">square<\/span>/);
  assert.match(html, /<span class="hljs-params">n<\/span> <span class="hljs-operator">∈<\/span> <span class="hljs-type">Int<\/span>/);
  assert.match(html, /<code class="language-oroboros"><span class="hljs-keyword">set<\/span> <span class="hljs-type">Shape<\/span>/);
  assert.match(html, /<span class="hljs-symbol">&#39;<\/span><span class="hljs-symbol">circle<\/span>/);
  assert.match(html, /<span class="hljs-keyword">again<\/span>/);
  assert.match(html, /<i data-preview="go">func square/);
  assert.doesNotMatch(html, /data-preview="oro/);
});

test('text is escaped and every line kept', async () => {
  const extendMarkdownIt = await pluginP;
  const html = extendMarkdownIt(preview()).render('```oro\nx = a < b && "<&>"\n\ny = 1\n```\n');
  assert.match(html, /<span class="hljs-operator">&lt;<\/span>/);
  assert.match(html, /<span class="hljs-operator">&amp;&amp;<\/span>/);
  assert.match(html, /<span class="hljs-string">&lt;&amp;&gt;<\/span>/);
  // three lines, the empty one kept, and no trailing newline of the fence's
  assert.equal(html.match(/<code[^>]*>([\s\S]*)<\/code>/)[1].split('\n').length, 3);
  assert.match(html, /&quot;<\/span>\n\ny <span class="hljs-operator">=<\/span>/);
});

test('a scope chooses its class innermost first; punctuation has none', () => {
  assert.equal(classOf(['source.oroboros', 'meta.function.oroboros', 'storage.type.function.oroboros']), 'hljs-keyword');
  assert.equal(classOf(['source.oroboros', 'string.quoted.double.oroboros', 'punctuation.definition.string.begin.oroboros']), 'hljs-string');
  assert.equal(classOf(['source.oroboros', 'string.quoted.double.template.oroboros', 'meta.interpolation.oroboros', 'variable.other.splice.oroboros']), 'hljs-subst');
  assert.equal(classOf(['source.oroboros', 'meta.function.oroboros', 'punctuation.section.parens.begin.oroboros']), null);
  assert.equal(classOf(['source.oroboros', 'variable.other.oroboros']), null);
  assert.ok(isOroboros('oro') && isOroboros('Oroboros tutorial') && !isOroboros('go') && !isOroboros('orobo'));
});
