// The fixtures tokenize as their snapshots say. After a deliberate change to the grammar,
// `npm run test:update` rewrites the snapshots; read their diff before committing it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { snapshots } from './snapshot.mjs';

for (const s of await snapshots()) {
  test(`${s.name} tokenizes as its snapshot`, () => {
    assert.ok(existsSync(s.snap), `${s.snap} is missing: run npm run test:update`);
    assert.equal(s.text, readFileSync(s.snap, 'utf8').replaceAll('\r\n', '\n'));
  });
}
