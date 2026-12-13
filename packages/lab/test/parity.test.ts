/**
 * The two fixture tables must name the same files under the same logical names.
 *
 * There are two of them because there are two suites, and the port is only provably equivalent
 * if both read the same bytes. A name present on one side only produces a golden vector nobody
 * checks, which looks exactly like a passing test.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { IMAGES, PARSEABLE_EXCLUDED } from '../src/index.ts';

const REPO_ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..', '..');

function pythonImages(): Record<string, string> {
  const source = readFileSync(join(REPO_ROOT, 'tests', 'lab.py'), 'utf8');
  const block = /^IMAGES = \{$(.*?)^\}$/ms.exec(source);
  assert.ok(block, 'tests/lab.py has no IMAGES table in the expected shape');
  const out: Record<string, string> = {};
  for (const m of block[1]!.matchAll(/^\s*'([a-z0-9_]+)':\s*'([^']+)',/gm)) {
    out[m[1]!] = m[2]!;
  }
  return out;
}

test('the TypeScript and Python fixture tables agree', () => {
  assert.deepEqual(IMAGES, pythonImages());
});

test('the Python table was actually parsed, rather than read as empty', () => {
  // Without this, a change to lab.py's formatting would turn the check above into a comparison
  // of two empty objects, and it would pass.
  //
  // Exact, and the number is the point: a floor is satisfied by a fraction of the table, and a regex
  // that lost most of the lines would pass. This is a **pure text** check on lab.py, so it runs with
  // no lab at all; the count moves with every registration, and `make test-nolab` catches one left
  // behind.
  assert.equal(Object.keys(pythonImages()).length, 1587, 'every fixture tests/lab.py names');
});

test('the two sides exclude the same fixtures from the parseable population', () => {
  // A second pair of lists that nobody compares lets the two languages disagree about what the corpus
  // is, and this one decides two corpus wide totals, so it gets the same equality check as IMAGES
  // rather than a comment asking people to keep them in step.
  const source = readFileSync(join(REPO_ROOT, 'tests', 'lab.py'), 'utf8');
  const block = /^PARSEABLE_EXCLUDED = \((.*?)\)$/ms.exec(source);
  assert.ok(block, 'tests/lab.py has no PARSEABLE_EXCLUDED tuple in the expected shape');
  // **Comments are stripped before the names are read out, and that is not tidiness.** Pulling quoted
  // tokens straight out of the tuple lets an apostrophe in a comment inside it silently re-pair every
  // quote after it: `525's` opens a string that closes on the next real name, so the last entry
  // vanishes and the two lists "disagree" about a name both of them have. A parser reading a language
  // it does not understand has to at least remove the parts of it that are prose.
  const withoutComments = block[1]!.replaceAll(/#[^\n]*/g, '');
  const names = [...withoutComments.matchAll(/'([^']+)'/g)].map((m) => m[1]!);
  assert.deepEqual([...PARSEABLE_EXCLUDED].sort(), names.sort());
  // Each one is a container already counted, that container plus a known edit, or a compare base whose
  // remote is not yet in the corpus. Counting a duplicate or an edited copy would count one configuration
  // twice for every total that does not depend on those bytes, which is all of them. A write needs a region
  // read, because an edit moves the trailer checksum into a block a container stops part way through, and
  // the write path's compare demands one state of a remote per write, so this list grows with the writes by
  // design. A container this project built is not a corpus member either, and one the remote will not run
  // would put a configuration no remote executes into the corpus. A compare base whose remote is not in the
  // corpus is excluded so that registering it does not quietly add a configuration to every total; whether
  // that model joins is a decision of its own.
  assert.equal(names.length, 204,'each one a container already counted, that container plus a known '
    + 'edit, or a compare base whose remote is not yet in the corpus');
});
