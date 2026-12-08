// Each fixture's tokens, rendered one per line beside the fixture as NAME.oro.snap.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, tokenize } from './tokenize.mjs';

export const fixtures = join(import.meta.dirname, 'fixtures');

export async function snapshots() {
  const out = [];
  for (const f of readdirSync(fixtures).filter((x) => x.endsWith('.oro')).sort()) {
    const path = join(fixtures, f);
    const lines = await tokenize(readFileSync(path, 'utf8'));
    out.push({ name: f, snap: `${path}.snap`, text: render(lines) + '\n' });
  }
  return out;
}
