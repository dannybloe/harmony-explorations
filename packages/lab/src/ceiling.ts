/**
 * **The everyday tier's ceiling on one test's time**, as a reporter of Node's test runner: the root `test` script
 * runs it beside the spec reporter, and it fails the run, naming each test, when a test of the everyday tier took
 * longer than `TEST_CEILING_MS`.
 *
 * **Why a ceiling.** The everyday run is what a step waits for, and it grew test by test, each one reasonable on its
 * own: a test that builds a whole configuration from a setup takes seconds, and a test that builds five of them takes
 * a minute. Nothing said so, because a test that takes a minute still passes. The slow tier, `slow()` in `tiers.ts`,
 * is where such a test goes with a fast case of the same claim kept on a step; this is what tells a test's author
 * that it belongs there, at the moment it is written, rather than in a later review of the whole suite.
 *
 * **What it measures.** A leaf test's own duration, as the runner reports it: a suite, and a test that runs subtests
 * of its own, are made of tests that are each measured, so they are not. A skipped or a to do test ran nothing. In
 * the slow tier, `HARMONY_SLOW_TESTS=1`, nothing is measured, since a test there is slow by decision.
 *
 * **Why it may not fail on a busy machine.** The runner runs as many files at once as the machine has cores but one,
 * so the times this is held to are already those of a loaded machine; the ceiling is argued at `TEST_CEILING_MS`
 * from such a run.
 */
import { slowTier } from './tiers.ts';

/**
 * The longest a test of the everyday tier may take, in milliseconds.
 *
 * Set from a full run of the suite, the runner running a file per core: the slowest test left in the everyday tier took
 * 36 seconds there, the comparison of a pretend Harmony One with an attached one, which syncs one document seventeen
 * times over, and 35 the takeover of a Harmony 650 compile kept on its own codes and built again; after them the tests
 * that build one or two whole configurations from a setup, at 20 to 25 seconds. **The margin is wide because load
 * moves these times a lot**: the same two tests took 21 and 12 seconds run alone on an idle machine, so a run already
 * loaded by the runner itself made them up to three times slower. 90 seconds is two and a half times the slowest under
 * that load. What it does not catch is a test a little slower than those: one that builds five or six whole
 * configurations, about a minute under that load, is under it, and is split by a measurement like that run, its extra
 * cases under `slow()`. It catches the test that builds a setup seven or more times over, or that a library change
 * makes several times slower.
 */
export const TEST_CEILING_MS = 90_000;

/** One test the runner reported, as the ceiling reads it. */
export interface TimedTest {
  readonly file: string;
  readonly name: string;
  readonly line: number | undefined;
  readonly ms: number;
}

/** What the runner reports of a test that ended, as far as the ceiling reads it. */
interface Ended {
  readonly type: string;
  readonly data: {
    readonly name: string;
    readonly nesting: number;
    readonly file?: string;
    readonly line?: number;
    readonly skip?: unknown;
    readonly todo?: unknown;
    readonly details?: { readonly duration_ms?: number; readonly type?: string };
  };
}

/**
 * The leaf tests of `events` that took longer than `ceiling`, slowest first.
 *
 * The runner reports a test when it ends, after every subtest of its own, each one level deeper, so a test is a leaf
 * when no test one level below it ended since the last test at its own level in the same file.
 */
export function overCeiling(events: Iterable<Ended>, ceiling: number = TEST_CEILING_MS): TimedTest[] {

  const deeper = new Map<string, boolean[]>();
  const over: TimedTest[] = [];

  for (const event of events) {

    if (event.type !== 'test:pass' && event.type !== 'test:fail') continue;

    const { data } = event;
    const file = data.file ?? '';
    const levels = deeper.get(file) ?? [];
    deeper.set(file, levels);
    const leaf = levels[data.nesting + 1] !== true;
    levels[data.nesting + 1] = false;
    levels[data.nesting] = true;

    const ms = data.details?.duration_ms ?? 0;
    const ran = data.skip === undefined && data.todo === undefined;
    if (leaf && ran && data.details?.type !== 'suite' && ms > ceiling) {
      over.push({ file, name: data.name, line: data.line, ms });
    }

  }

  return over.sort((a, b) => b.ms - a.ms);

}

/** The report of the tests over the ceiling, one line each, or nothing when there are none. */
export function ceilingReport(over: readonly TimedTest[], ceiling: number = TEST_CEILING_MS): string {

  if (over.length === 0) return '';

  const lines = over.map((one) => {
    const where = one.line === undefined ? one.file : `${one.file}:${one.line}`;
    return `  ${(one.ms / 1000).toFixed(1)} s  ${where}  ${one.name}`;
  });

  return [
    `\n${over.length} test(s) of the everyday tier took longer than the ceiling of ${ceiling / 1000} s, `
      + 'packages/lab/src/ceiling.ts; put a test that builds this much under slow(), with a fast case of its '
      + 'claim kept on a step:',
    ...lines,
    '',
  ].join('\n');

}

/**
 * The reporter: reads every event of the run, and at its end prints the tests over the ceiling and fails the run when
 * there are any. In the slow tier it reads the events and says nothing.
 */
export default async function* ceiling(source: AsyncIterable<Ended>): AsyncGenerator<string> {

  const events: Ended[] = [];
  for await (const event of source) {
    if (event.type === 'test:pass' || event.type === 'test:fail') events.push(event);
  }

  if (slowTier()) return;

  const over = overCeiling(events);
  if (over.length === 0) return;

  yield ceilingReport(over);
  process.exitCode = 1;

}
