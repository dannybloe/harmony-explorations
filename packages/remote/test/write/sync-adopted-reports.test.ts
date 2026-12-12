/**
 * **How many reports a sync through an adoption record puts on the cable, on the full path and on the fast one**, for
 * the same write of the SDK's reference test setup of the Harmony One and of the Harmony 650, `one-test.json` and
 * `h650-test.json`. What a sync costs in time is mostly reports: the remote answers a read in chunks of at most 62
 * bytes and takes a write in packets of at most 63, each a report of its own, so the count is the measure a bench
 * timing is then held against.
 *
 * **Two writes per model.** The reference written over the model's empty setup, which is a person's first sync of a
 * setup: the configuration grows by several blocks, and every block of it is erased and written. And the reference
 * written over itself built at an earlier moment, which stands for every later sync of a setup that changed a little:
 * the build differs only where it states when it was built, so only the few blocks that hold those bytes are erased.
 *
 * **What is counted** is `FakeClassicRemote.reports`: the flash commands' reports both ways, a read's request, its
 * chunks and its acknowledgement, an erase and its acknowledgement, a write's announce, data packets, done and
 * acknowledgement. The handful of other commands, the version, the identity, the cache drop and the restart, are sent
 * once on either path and are left out. A read's answer is counted by the remote's chunking, which is measured for a
 * full chunk and for a short one and inferred for a remainder of 14 bytes or more, `readAnswerReports`, so an answer's
 * count is right to within a few reports per read; a sent report's count is the library's own, `reportCount`.
 *
 * **What the counts show.** On the full path a block written costs its write and about seven block reads: the compare
 * before the erase, both neighbours before and after it, the erase's own check, the read back and the block above,
 * and the whole configuration read back at the end. On the fast path it costs its write and its read back, on a
 * model and build whose erases were measured staying inside their block; the few bytes that say which configuration
 * the remote holds take the place of every block compare; and the blocks past the configuration the remote held, which
 * no checksum covers, are read once before they are erased. Logitech's writes for the One and the 700 read no flash back,
 * `reference/usb-protocol/commands.md`, so a fast sync still puts two to three times the reports on the cable that
 * theirs does: its one read back of a block is about as many reports as the block's write, and on a first sync the
 * blocks past the configuration held are read as well.
 *
 * **In the slow tier**, measured: each sync builds the reference several times over, and the eight of them took about
 * six minutes run alone. A change to how a reference builds moves these counts, and they are then measured again.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { slow } from '@freeharmony-sdk/lab';

import { runAdoptedCommitted, type AdoptedRun, type AdoptedScenario } from './sync-adopted-run.ts';

/** The four syncs of one model: its reference over its empty setup and over itself, each on both paths. */
function syncsOf(model: 'Harmony One' | 'Harmony 650'): { first: Paths; again: Paths } {
  const scenario = (held: 'empty' | 'test-setup', checks: 'full' | 'fast'): AdoptedScenario => ({
    commit: true,
    model,
    heldDocument: held,
    firstDocument: 'test-setup',
    checks,
  });
  const runs = runAdoptedCommitted([
    scenario('empty', 'full'),
    scenario('empty', 'fast'),
    scenario('test-setup', 'full'),
    scenario('test-setup', 'fast'),
  ]) as [AdoptedRun, AdoptedRun, AdoptedRun, AdoptedRun];
  for (const run of runs) {
    assert.equal(run.outcome.result, 'written', run.outcome.message);
    assert.equal(run.holdsTheLastBuild, true);
    assert.equal(run.keptTheBackup, true);
  }
  const [firstFull, firstFast, againFull, againFast] = runs;
  return {
    first: { full: firstFull, fast: firstFast },
    again: { full: againFull, fast: againFast },
  };
}

interface Paths {
  readonly full: AdoptedRun;
  readonly fast: AdoptedRun;
}

/** What one write cost on each path: the blocks it erased, and the reports sent and answered. */
const costOf = (paths: Paths): object => ({
  erased: [paths.full.erases.length, paths.fast.erases.length],
  full: paths.full.flashReports,
  fast: paths.fast.flashReports,
});

test('the reports a sync of the Harmony One\'s reference through its record puts on the cable, on the full path and on the fast one', slow(), () => {
  const { first, again } = syncsOf('Harmony One');
  // The first sync of the reference: fifteen blocks written, the seven past the empty setup read once before their erase.
  // Both syncs measured again once the One's build carried every activity's own help by default: one more read on the
  // full path, 368 bytes, each time, and on the fast path the second sync's few blocks hold seven reports fewer.
  assert.deepEqual(costOf(first), {
    erased: [15, 15],
    full: { sent: 18856, answered: 151233 },
    fast: { sent: 16753, answered: 25715 },
  });
  // The reference again at a later moment: three blocks written. Measured again once its document stated whole key
  // maps and the activity assistant's setting, which our record's checksum of the document carries: one report more
  // answered on the full path.
  assert.deepEqual(costOf(again), {
    erased: [3, 3],
    full: { sent: 4072, answered: 56553 },
    fast: { sent: 3323, answered: 3470 },
  });
});

test('the reports a sync of the Harmony 650\'s reference through its record puts on the cable, on the full path and on the fast one', slow(), () => {
  const { first, again } = syncsOf('Harmony 650');
  // The first sync of the reference: sixteen blocks written, the ten past the empty setup read once before their erase.
  assert.deepEqual(costOf(first), {
    erased: [16, 16],
    full: { sent: 20110, answered: 160510 },
    fast: { sent: 17915, answered: 29813 },
  });
  // The reference again at a later moment: three blocks written.
  assert.deepEqual(costOf(again), {
    erased: [3, 3],
    full: { sent: 4094, answered: 57940 },
    fast: { sent: 3338, answered: 4312 },
  });
});
