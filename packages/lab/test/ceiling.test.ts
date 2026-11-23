/**
 * The everyday tier's ceiling on one test's time, `src/ceiling.ts`: which tests it measures, what it says, and that the
 * run fails when one is over it.
 *
 * The reporter reads what the runner reports, so it is fed reports here as the runner writes them, in the order it
 * writes them: a subtest before the test that ran it, a suite's tests before the suite. That the root `test` script
 * runs it at all is `tests/project/test_toolchain.py`'s, `TheEverydayRunHasACeiling`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import ceiling, { ceilingReport, overCeiling, TEST_CEILING_MS } from '../src/ceiling.ts';
import { SLOW_TESTS } from '../src/tiers.ts';

const FILE = '/repository/packages/x/test/x.test.ts';

/** A test the runner reports as ended, in `FILE` unless said otherwise. */
function ended(
  name: string,
  nesting: number,
  ms: number,
  more: { type?: 'test' | 'suite'; skip?: string; todo?: string; failed?: boolean; file?: string } = {},
) {

  const { type = 'test', skip, todo, failed = false, file = FILE } = more;

  return {
    type: failed ? 'test:fail' : 'test:pass',
    data: {
      name,
      nesting,
      file,
      line: 7,
      ...(skip === undefined ? {} : { skip }),
      ...(todo === undefined ? {} : { todo }),
      details: { duration_ms: ms, type },
    },
  };

}

const OVER = TEST_CEILING_MS + 1;

test('a leaf test over the ceiling is named, passed or failed, and one at the ceiling, a skipped one and a to do one are not', () => {
  const found = overCeiling([
    ended('quick', 0, 10),
    ended('at the ceiling', 0, TEST_CEILING_MS),
    ended('slow', 0, OVER),
    ended('slow and failed', 0, OVER + 5, { failed: true }),
    ended('skipped', 0, OVER, { skip: 'slow tier' }),
    ended('to do', 0, OVER, { todo: 'later' }),
  ]);
  assert.deepEqual(found.map((one) => one.name), ['slow and failed', 'slow']);
  assert.deepEqual(found[1], { file: FILE, name: 'slow', line: 7, ms: OVER });
});

test('a suite and a test that ran subtests are not measured, their tests are', () => {
  const found = overCeiling([
    // A suite whose two tests are each under the ceiling and together over it.
    ended('first', 1, OVER / 2),
    ended('second', 1, OVER / 2),
    ended('the suite', 0, OVER, { type: 'suite' }),
    // A test that ran a subtest, and the subtest the one over the ceiling.
    ended('the subtest', 1, OVER),
    ended('the parent', 0, OVER),
    // A leaf after them at the parent's level is a leaf again.
    ended('a leaf after', 0, OVER),
  ]);
  assert.deepEqual(found.map((one) => one.name), ['the subtest', 'a leaf after']);
});

test('files reported side by side are told apart, so a subtest of one is not taken for a child of another', () => {
  const found = overCeiling([
    ended('a subtest in one', 1, 10, { file: '/one.test.ts' }),
    ended('a leaf in the other', 0, OVER, { file: '/other.test.ts' }),
    ended('its parent in one', 0, OVER, { file: '/one.test.ts' }),
  ]);
  assert.deepEqual(found.map((one) => one.name), ['a leaf in the other']);
});

test('the report names each test over the ceiling with its file, line and time, and is empty when there is none', () => {
  assert.equal(ceilingReport([]), '');
  const report = ceilingReport([{ file: FILE, name: 'slow', line: 7, ms: 95_400 }], 90_000);
  assert.match(report, /1 test\(s\) of the everyday tier took longer than the ceiling of 90 s/);
  assert.match(report, /\n {2}95\.4 s {2}\/repository\/packages\/x\/test\/x\.test\.ts:7 {2}slow\n/);
});

/** The reporter run over `events`, what it wrote, and the exit code it left, which is put back afterwards. */
async function reported(events: readonly ReturnType<typeof ended>[], slowTier: boolean) {

  const kept = { exitCode: process.exitCode, slow: process.env[SLOW_TESTS] };
  if (slowTier) process.env[SLOW_TESTS] = '1';
  else delete process.env[SLOW_TESTS];

  async function* source() {
    yield* events;
  }

  try {
    process.exitCode = 0;
    let written = '';
    for await (const chunk of ceiling(source())) written += chunk;
    return { written, exitCode: process.exitCode };
  } finally {
    process.exitCode = kept.exitCode;
    if (kept.slow === undefined) delete process.env[SLOW_TESTS];
    else process.env[SLOW_TESTS] = kept.slow;
  }

}

test('the reporter fails the everyday run naming the test over the ceiling, and says nothing of a run under it or of the slow tier', async () => {
  const slow = await reported([ended('quick', 0, 10), ended('slow', 0, OVER)], false);
  assert.equal(slow.exitCode, 1);
  assert.match(slow.written, /took longer than the ceiling[\s\S]* {2}slow\n/);

  // The controls: the same run with no test over the ceiling, and the slow run in the slow tier.
  assert.deepEqual(await reported([ended('quick', 0, 10)], false), { written: '', exitCode: 0 });
  assert.deepEqual(await reported([ended('slow', 0, OVER)], true), { written: '', exitCode: 0 });
});
