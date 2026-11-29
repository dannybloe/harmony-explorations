/**
 * A sync of a Harmony 600, 650, 665 or 700 reads the delays the remote saved for itself before it writes, and reports
 * each that differs from the document, `SyncOutcome.savedDelays`; the toolkit takes them into the document in one call,
 * `recipe.takeSavedDelays`.
 *
 * **What is claimed**, on a pretend Harmony 650 holding saved delays as the remote's own store holds them: a delay saved
 * under the key of the document's first device, which the new configuration reads back, is reported by that device as
 * kept, with the document's value beside it; a delay under a key no device of the document is saved under is reported
 * under its key as swept, in a sentence saying the remote erases it at its next start; after the committed sync the
 * remote holds the kept one alone, as its restore sweeps the rest at the start the sync ends with; and the document
 * that took the kept one in is synced again with nothing to report. **A takeover's device** is named by the identifier
 * the remote's earlier configuration gave it, `SyncRequest.formerIdentifiers`, and reported as swept, since the new
 * configuration saves it under a key of ours. A dry run reports the same and sweeps nothing. **The empty setup**, whose
 * configuration has no restore and so sweeps nothing: every saved delay is reported as left, in a sentence saying it
 * stays saved, and after the committed sync the remote still holds them all, so the next sync reports them again, as
 * a Harmony 650 on 0.2 did across two starts on the empty configuration,
 * `reference/architectures/harmony-600-650-700/compiler.md`. **The control**: a remote
 * with nothing saved reports nothing found, and a Harmony One, which keeps no store, reports nothing at all.
 *
 * **What is not claimed.** Anything about a remote: the pretend remote holds what it is given in memory, and the read
 * of a real remote's store is the write's, `writeConfiguration`'s `onSavedDelays`, whose shape per build is
 * `packages/usb/test/transport/settings.test.ts`'s.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { recipe, type Recipe } from '@freeharmony-sdk/config/node';
import type { StoredDelay } from '@freeharmony-sdk/config/build';

import { pretendRemote, syncDocument, type PretendRemote, type SyncRequest } from '../../src/write.ts';

const H650 = { name: 'Harmony 650' };

/** A reference's document, opened by the toolkit so its devices carry ids. */
function opened(name: string): Recipe {
  const file = new URL(`../../../config/test/references/${name}.json`, import.meta.url);
  return recipe.open(JSON.parse(readFileSync(file, 'utf8')));
}

/** A sync of `document` to `remote`, committed or a dry run, at one moment. */
async function synced(
  document: Recipe,
  remote: PretendRemote,
  more: Partial<Pick<SyncRequest, 'commit' | 'formerIdentifiers'>> = {},
) {

  const lines: string[] = [];
  const outcome = await syncDocument({
    document,
    remote,
    sources: { builtAt: '2026-11-29T10:00:00' },
    commit: more.commit ?? true,
    onEvent: () => {},
    journal: (line) => lines.push(line),
    ...(more.formerIdentifiers === undefined ? {} : { formerIdentifiers: more.formerIdentifiers }),
  });

  return { outcome, lines };

}

const SAVED: readonly StoredDelay[] = [
  {
    key: 1,
    delay: 'power on',
    tenths: 449,
  },
  {
    key: 99,
    delay: 'inter device',
    tenths: 5,
  },
];

test('a sync reports a saved delay a device reads back as kept, one under no device as swept, and the toolkit takes the kept one in', async () => {

  const document = opened('h650-test');
  const remote = pretendRemote({
    model: H650,
    savedDelays: SAVED,
  });
  const first = await synced(document, remote);
  assert.equal(first.outcome.result, 'written', first.outcome.message);
  const report = first.outcome.savedDelays;
  assert.ok(report !== undefined && 'found' in report);
  assert.deepEqual(report.found.map((one) => ({ ...one, documentMs: undefined })), [
    {
      key: 1,
      delay: 'power on',
      savedMs: 44900,
      device: { id: 'd1', name: 'LG TV' },
      documentMs: undefined,
      fate: 'kept',
    },
    {
      key: 99,
      delay: 'inter device',
      savedMs: 500,
      documentMs: undefined,
      fate: 'swept',
    },
  ]);
  assert.equal(typeof report.found[0]!.documentMs, 'number');
  assert.notEqual(report.found[0]!.documentMs, 44900);
  assert.match(report.message ?? '', /LG TV's power on delay of 44\.9 s saved on the remote.*which the remote keeps using/);
  assert.match(report.message ?? '', /under key 99, which no device of this setup reads, and which the remote erases at its next start/);
  assert.equal(first.lines.filter((line) => line.includes('saved on the remote:')).length, 1);

  // Taken into the document, the LG TV's own power on delay is the saved one, and the same remote, which swept the
  // value under key 99 at the start the first sync ended with, has nothing left to report.
  const taken = recipe.takeSavedDelays(document, report.found);
  assert.equal(taken.document.devices[0]!.timing?.powerOnDelay, 44900);
  const second = await synced(taken.document, remote);
  assert.equal(second.outcome.result, 'written', second.outcome.message);
  assert.deepEqual(second.outcome.savedDelays, { found: [] });

});

test('a delay saved under the identifier the remote\'s earlier setup gave a device is named by the document\'s device, and swept', async () => {

  const document = opened('h650-test');
  const kpn = document.devices.find((one) => one.name === 'KPN')!;
  const remote = pretendRemote({
    model: H650,
    savedDelays: [{ key: 8301, delay: 'power on', tenths: 30 }],
  });
  const { outcome } = await synced(document, remote, {
    commit: false,
    formerIdentifiers: [{ device: kpn.id!, identifier: 83908301 }],
  });
  assert.equal(outcome.result, 'dry-run', outcome.message);
  const report = outcome.savedDelays;
  assert.ok(report !== undefined && 'found' in report);
  assert.deepEqual(report.found.map((one) => [one.key, one.device?.name, one.fate]), [[8301, 'KPN', 'swept']]);
  assert.match(report.message ?? '', /the KPN's power on delay of 3\.0 s saved on the remote under its earlier setup/i);

  // Without the identifier the same value is reported under its key alone.
  const bare = await synced(document, pretendRemote({ model: H650, savedDelays: [{ key: 8301, delay: 'power on', tenths: 30 }] }), { commit: false });
  const plain = bare.outcome.savedDelays;
  assert.ok(plain !== undefined && 'found' in plain);
  assert.deepEqual(plain.found.map((one) => [one.key, one.device, one.fate]), [[8301, undefined, 'swept']]);

});

test('the empty setup sweeps nothing: every saved delay is reported as left, and the remote still holds them after the sync', async () => {

  const document = opened('h650-empty');
  const remote = pretendRemote({
    model: H650,
    savedDelays: SAVED,
  });
  const first = await synced(document, remote);
  assert.equal(first.outcome.result, 'written', first.outcome.message);
  const report = first.outcome.savedDelays;
  assert.ok(report !== undefined && 'found' in report);
  assert.deepEqual(report.found.map((one) => [one.key, one.delay, one.device, one.fate]), [
    [1, 'power on', undefined, 'left'],
    [99, 'inter device', undefined, 'left'],
  ]);
  assert.match(report.message ?? '', /under key 1, which no device of this setup reads, and which stays saved on the remote: a later setup with a device under key 1 uses it again/);
  assert.doesNotMatch(report.message ?? '', /erases/);

  // Restarted on the empty configuration, the remote swept nothing: the same sync again finds both still saved.
  const second = await synced(document, remote);
  assert.equal(second.outcome.result, 'nothing-to-write', second.outcome.message);
  assert.deepEqual(second.outcome.savedDelays, report);

  // And a setup whose device reads key 1 back takes the saved value up again, which wins at its every start.
  const later = await synced(opened('h650-test'), remote);
  const taken = later.outcome.savedDelays;
  assert.ok(taken !== undefined && 'found' in taken);
  assert.deepEqual(taken.found.map((one) => [one.key, one.fate]), [[1, 'kept'], [99, 'swept']]);

});

test('the control: a remote with nothing saved reports nothing found, and a Harmony One, which keeps no store, reports nothing', async () => {

  const empty = await synced(opened('h650-test'), pretendRemote({ model: H650 }));
  assert.equal(empty.outcome.result, 'written', empty.outcome.message);
  assert.deepEqual(empty.outcome.savedDelays, { found: [] });

  const one = await synced(opened('one-empty'), pretendRemote({ model: { name: 'Harmony One' } }));
  assert.equal(one.outcome.result, 'written', one.outcome.message);
  assert.equal(one.outcome.savedDelays, undefined);

});
