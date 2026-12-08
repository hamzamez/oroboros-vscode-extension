// The vocabulary is the language's (scripts/sync.mjs), where the language's repository is here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const repo = resolve(process.env.OROBOROS ?? join(import.meta.dirname, '..', '..', 'oroboros'));

test('the vocabulary is j.md §1.4\'s and the lexer\'s', { skip: !existsSync(join(repo, 'docs', 'spec', 'j.md')) && `no Oroboros repository at ${repo}` }, () => {
  try {
    execFileSync(process.execPath, [join(import.meta.dirname, '..', 'scripts', 'sync.mjs')], { encoding: 'utf8', stdio: 'pipe' });
  } catch (e) {
    assert.fail(e.stderr || e.message);
  }
});
