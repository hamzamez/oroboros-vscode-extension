// Rewrites every fixture's snapshot from the grammar as it is.
import { writeFileSync } from 'node:fs';
import { snapshots } from './snapshot.mjs';

for (const s of await snapshots()) {
  writeFileSync(s.snap, s.text);
  console.log(`wrote ${s.snap}`);
}
