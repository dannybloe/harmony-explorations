/**
 * What makes `packages/base` a base: nothing native, nothing reading the disk, nothing outside Node's own.
 *
 * Plan 013 decision 4. The point of the package is that a browser page, an Electron window and the codec
 * can all load it without the HID transport, so the property that matters is about its imports, and no
 * other test would notice one being added. The key reader page publishes `keys.ts` and `models.ts` to a
 * stranger's browser as they are, which is the strictest reader: there, any import at all is a file
 * nobody chose to publish.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { proves } from '@freeharmony-sdk/testkit/proof';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const MANIFEST = fileURLToPath(new URL('../package.json', import.meta.url));

/** The import and export from specifiers of a module, comment lines skipped. */
function specifiers(source: string): string[] {
  const found: string[] = [];
  for (const line of source.split('\n')) {
    if (/^\s*(\*|\/\/)/.test(line)) continue;
    // A statement on one line, or the last line of one spread over several, `} from '...'`: without the second
    // form an import written over several lines would go unseen, which is how a type export of the index once did.
    const match = /^\s*(?:(?:import|export)\b.*\b|\}\s*)from\s+['"]([^'"]+)['"]/.exec(line) ?? /\bimport\(\s*['"]([^'"]+)['"]/.exec(line);
    if (match) found.push(match[1]!);
  }
  return found;
}

test('the package holds exactly its seven modules and its index', () => {
  // Exact, so a module added here is a decision that shows up in this diff and gets asked whether it belongs. The
  // seventh, the room two measured durations agree within, joined because the USB package and the codec both need it.
  assert.deepEqual(readdirSync(SRC).sort(), ['agreement.ts', 'bytes.ts', 'index.ts', 'keys.ts', 'models.ts', 'proofs.ts', 'requirements.ts', 'trailer.ts']);
});

test('the seven modules import nothing but the requirements their proofs, and the index only them', () => {
  proves(74, 'every');
  for (const name of ['agreement.ts', 'bytes.ts', 'keys.ts', 'models.ts', 'proofs.ts', 'trailer.ts']) {
    assert.deepEqual(specifiers(readFileSync(SRC + name, 'utf8')), [], name);
  }
  // The requirements derive a met from the proofs, generated data beside them, and import nothing else.
  assert.deepEqual(specifiers(readFileSync(SRC + 'requirements.ts', 'utf8')), ['./proofs.ts']);
  // The index may name a module more than once, for its values and for its types, `test/surface.test.ts`; still
  // the modules and nothing else, the byte comparison the fourth.
  // The requirements, the fifth, are data, the proofs beside them their one import; the agreement the seventh.
  assert.deepEqual([...new Set(specifiers(readFileSync(SRC + 'index.ts', 'utf8')))], ['./models.ts', './trailer.ts', './keys.ts', './bytes.ts', './agreement.ts', './requirements.ts']);
});

test('the package depends on nothing, and its tests on the test kit alone', () => {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as Record<string, unknown>;
  assert.equal(manifest['dependencies'], undefined);
  // The allow list test reads the main entry's names through `@freeharmony-sdk/testkit/surface`. A dev
  // dependency is not installed with the package and nothing in `src` may import it, which the test above holds.
  assert.deepEqual(manifest['devDependencies'], { '@freeharmony-sdk/testkit': 'workspace:*' });
});
