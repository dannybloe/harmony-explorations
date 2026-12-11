/**
 * A sync of a Harmony 600, 650, 665 or 700 reads the delays the remote saved for itself before it writes, and reports
 * each that differs from the document, `SyncOutcome.savedDelays`; the toolkit takes them into the document in one call,
 * `recipe.takeSavedDelays`.
 *
 * **What is claimed**, on a pretend remote of each of the four models that keep such a store, the Harmony 600, 650, 665
 * and 700, each synced its own test setup and its own empty setup. **Each is synced its test setup cut to the one or
 * two devices a claim is about and no activity**: a sync builds its document itself, a whole test setup in ten seconds
 * and more and a single device in two, and no claim here is about a setup's size, so every claim runs on all four on
 * every step. Holding saved delays as the remote's own store holds them: a
 * delay saved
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
 * **And through the write's own read**: an attached stand in that answers each setting of its store, as a remote on the
 * cable does, synced its model's empty setup in a dry run, reports what it holds as the pretend remote does, on each of
 * the four models and in the shape of the build each runs; on a build whose store nobody read the outcome carries the
 * reason and nothing found. A pretend remote is handed its delays whole, so without this nothing ran a sync over the
 * read that fetches them.
 *
 * **A European printing** is the same remote under another name and skin: a pretend "Harmony 600 EMEA", "Harmony 650
 * EMEA" and "Harmony 700 EMEA", each synced its empty setup, read their stores and report what they hold, as the plain
 * names do; and a sync of an attached stand in of a European 650 or 700 reads its store through the write's own read
 * and reports it, as the plain printing does, where until the wiring was read as its twin's both stopped with nothing
 * written. The control each time is the plain name's report, which has to be the same.
 *
 * **What is not claimed.** Anything about a remote: the pretend remote holds what it is given in memory, and the read
 * of a real remote's store is the write's, `writeConfiguration`'s `onSavedDelays`, run over a stand in that answers
 * each setting in `write-observers.test.ts`, whose shape per build is `packages/usb/test/transport/settings.test.ts`'s.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { recipe, type Recipe } from '@freeharmony-sdk/config/node';
import type { StoredDelay } from '@freeharmony-sdk/config/build';

import { pretendRemote, syncDocument, type PretendRemote, type SyncRequest } from '../../src/write.ts';
import { runSync } from './sync-attached-run.ts';

const H650 = { name: 'Harmony 650' };

/**
 * The four models that keep a store of saved delays, each with the pretend remote's model, the reference of its test
 * setup, whose first device is the LG TV under key 1 on every one and which holds the KPN, and the reference of its
 * empty setup. The Harmony 600's references are its European printing's, which is the same remote under another name.
 */
const KEEPING_A_STORE: readonly (readonly [{ readonly name: string }, string, string])[] = [
  [{ name: 'Harmony 600' }, 'h600-five', 'h600-empty'],
  [H650, 'h650-test', 'h650-empty'],
  [{ name: 'Harmony 665' }, 'h665-test', 'h665-empty'],
  [{ name: 'Harmony 700' }, 'h700-test-bright', 'h700-empty'],
];

/** The three beside the Harmony 650, each synced its test setup cut to the devices a claim needs. */
const BESIDE_THE_650 = KEEPING_A_STORE.filter((one) => one[0] !== H650);

/** A reference's document, opened by the toolkit so its devices carry ids. */
function opened(name: string): Recipe {
  const file = new URL(`../../../config/test/references/${name}.json`, import.meta.url);
  return recipe.open(JSON.parse(readFileSync(file, 'utf8')));
}

/**
 * A reference's document cut to the devices named, in its own order, with no activity and no favourite channels:
 * the devices keep the codes, the timing and the place among the devices that the whole setup gives them, so the
 * first is saved under key 1 as there, and a sync of it builds in a fraction of the whole setup's time.
 */
function cutTo(name: string, ...devices: string[]): Recipe {

  const file = new URL(`../../../config/test/references/${name}.json`, import.meta.url);
  const whole = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown> & { devices: { name: string }[] };
  const cut: Record<string, unknown> = {
    ...whole,
    devices: whole.devices.filter((one) => devices.includes(one.name)),
    activities: [],
  };

  delete cut['favourites'];

  return recipe.open(cut);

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
  await keptSweptAndTaken(H650, cutTo('h650-test', 'LG TV'));
});

test('the same on a pretend Harmony 600, 665 and 700, each on its test setup cut to the LG TV: kept, swept, taken in and synced again with nothing to report', async () => {

  assert.equal(KEEPING_A_STORE.length, 4);
  assert.deepEqual(BESIDE_THE_650.map((one) => one[0].name), ['Harmony 600', 'Harmony 665', 'Harmony 700']);

  for (const [model, setup] of BESIDE_THE_650) {
    await keptSweptAndTaken(model, cutTo(setup, 'LG TV'));
  }

});

/** The claim of the tests above on one model's pretend remote and a setup whose first device is the LG TV. */
async function keptSweptAndTaken(model: { readonly name: string }, document: Recipe): Promise<void> {

  const remote = pretendRemote({
    model,
    savedDelays: SAVED,
  });
  const first = await synced(document, remote);
  assert.equal(first.outcome.result, 'written', `${model.name}: ${first.outcome.message}`);
  const report = first.outcome.savedDelays;
  assert.ok(report !== undefined && 'found' in report, `${model.name}: the store was read`);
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
  assert.deepEqual(second.outcome.savedDelays, { found: [] }, model.name);

}

test('a delay saved under the identifier the remote\'s earlier setup gave a device is named by the document\'s device, and swept', async () => {
  await namedByItsFormerIdentifier(H650, cutTo('h650-test', 'LG TV', 'KPN'));
});

test('the same on a pretend Harmony 600, 665 and 700, each on its test setup cut to the LG TV and the KPN: named by the KPN, and swept', async () => {

  for (const [model, setup] of BESIDE_THE_650) {
    await namedByItsFormerIdentifier(model, cutTo(setup, 'LG TV', 'KPN'));
  }

});

/** The claim of the tests above on one model's pretend remote and a setup that holds the KPN. */
async function namedByItsFormerIdentifier(model: { readonly name: string }, document: Recipe): Promise<void> {

  const kpn = document.devices.find((one) => one.name === 'KPN')!;
  const remote = pretendRemote({
    model,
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
  const bare = await synced(document, pretendRemote({ model, savedDelays: [{ key: 8301, delay: 'power on', tenths: 30 }] }), { commit: false });
  const plain = bare.outcome.savedDelays;
  assert.ok(plain !== undefined && 'found' in plain);
  assert.deepEqual(plain.found.map((one) => [one.key, one.device, one.fate]), [[8301, undefined, 'swept']], model.name);

}

test('the empty setup sweeps nothing: every saved delay is reported as left, and the remote still holds them after the sync', async () => {
  await leftByTheEmptySetup(H650, 'h650-empty', cutTo('h650-test', 'LG TV'));
});

test('the same on a pretend Harmony 600, 665 and 700: left by the empty setup twice over, and taken up again by its test setup cut to the LG TV', async () => {

  for (const [model, setup, empty] of BESIDE_THE_650) {
    await leftByTheEmptySetup(model, empty, cutTo(setup, 'LG TV'));
  }

});

/**
 * The claim of the tests above on one model's pretend remote and its empty setup, synced twice, and then a setup
 * whose first device is the LG TV synced to the same remote.
 */
async function leftByTheEmptySetup(
  model: { readonly name: string },
  empty: string,
  later: Recipe,
): Promise<void> {

  const document = opened(empty);
  const remote = pretendRemote({
    model,
    savedDelays: SAVED,
  });
  const first = await synced(document, remote);
  assert.equal(first.outcome.result, 'written', `${model.name}: ${first.outcome.message}`);
  const report = first.outcome.savedDelays;
  assert.ok(report !== undefined && 'found' in report, `${model.name}: the store was read`);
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
  const afterwards = await synced(later, remote);
  const taken = afterwards.outcome.savedDelays;
  assert.ok(taken !== undefined && 'found' in taken);
  assert.deepEqual(taken.found.map((one) => [one.key, one.fate]), [[1, 'kept'], [99, 'swept']], model.name);

}

test('the control: a remote with nothing saved reports nothing found, and a Harmony One, which keeps no store, reports nothing', async () => {

  const empty = await synced(cutTo('h650-test', 'LG TV'), pretendRemote({ model: H650 }));
  assert.equal(empty.outcome.result, 'written', empty.outcome.message);
  assert.deepEqual(empty.outcome.savedDelays, { found: [] });

  // The other three, each on its empty setup, which is quick to build: read, and nothing found.
  for (const [model, , emptySetup] of BESIDE_THE_650) {
    const nothing = await synced(opened(emptySetup), pretendRemote({ model }));
    assert.equal(nothing.outcome.result, 'written', `${model.name}: ${nothing.outcome.message}`);
    assert.deepEqual(nothing.outcome.savedDelays, { found: [] }, model.name);
  }

  const one = await synced(opened('one-empty'), pretendRemote({ model: { name: 'Harmony One' } }));
  assert.equal(one.outcome.result, 'written', one.outcome.message);
  assert.equal(one.outcome.savedDelays, undefined);

});

test('a pretend European printing of the Harmony 600, 650 and 700 reads its store as the model it is a printing of does', async () => {

  const printings = [
    ['Harmony 600 EMEA', 'Harmony 600'],
    ['Harmony 650 EMEA', 'Harmony 650'],
    ['Harmony 700 EMEA', 'Harmony 700'],
  ] as const;

  for (const [european, plain] of printings) {

    // The European printing's own empty setup, which a sync builds for the skin that printing reports.
    const document = recipe.create({ name: european });
    const theirs = await synced(document, pretendRemote({ model: { name: european }, savedDelays: SAVED }));
    assert.equal(theirs.outcome.result, 'written', `${european}: ${theirs.outcome.message}`);

    const report = theirs.outcome.savedDelays;
    assert.ok(report !== undefined && 'found' in report, `${european}: the store was read, ${JSON.stringify(report)}`);
    assert.deepEqual(report.found.map((one) => [one.key, one.delay, one.fate]), [
      [1, 'power on', 'left'],
      [99, 'inter device', 'left'],
    ], european);

    // The control: the plain name, synced its own empty setup, reports the same.
    const ours = await synced(recipe.create({ name: plain }), pretendRemote({ model: { name: plain }, savedDelays: SAVED }));
    assert.deepEqual(ours.outcome.savedDelays, report, plain);
  }

});

/**
 * A store with two delays saved, by setting: key 3600 with 20 tenths of a second in settings `0x08` to `0x0B`, a
 * power on slot on every build, and key 3622 with 15 in `0x1C` to `0x1F`, an inter device slot on a 0.2 build, whose
 * inter device table starts at `0x18`, and a power on slot on 0.5 and 2.8, whose power on table runs to `0x1F`.
 */
const STORE: Readonly<Record<number, number>> = {
  0x08: 0x0e, 0x09: 0x10, 0x0a: 0x00, 0x0b: 20,
  0x1c: 0x0e, 0x1d: 0x26, 0x1e: 0x00, 0x1f: 15,
};

test('a sync of an attached stand in reads the store setting by setting and reports what it holds, in the shape of the build each of the four models runs', async () => {

  // Which table the second delay is in, by the build the stand in of each model states.
  const second = {
    'Harmony 600': 'inter device',
    'Harmony 650': 'inter device',
    'Harmony 665': 'power on',
    'Harmony 700': 'power on',
  } as const;

  for (const model of ['Harmony 600', 'Harmony 650', 'Harmony 665', 'Harmony 700'] as const) {
    const run = await runSync({ model, settings: STORE });

    assert.equal(run.outcome.result, 'dry-run', `${model}: ${run.outcome.message}`);
    assert.equal(run.calls.includes('readSetting'), true, `${model}: the store was read off the remote`);

    const report = run.outcome.savedDelays;

    assert.ok(report !== undefined && 'found' in report, `${model}: the store was read`);

    // The empty setup reads neither key back and sweeps nothing, so both are left.
    assert.deepEqual(report.found.map((one) => [one.key, one.delay, one.savedMs, one.device, one.fate]), [
      [3600, 'power on', 2000, undefined, 'left'],
      [3622, second[model], 1500, undefined, 'left'],
    ], model);
    assert.equal(run.lines.filter((line) => line.includes('saved on the remote:')).length, 1, model);
  }

});

test('a sync of an attached stand in of a European Harmony 650 or 700 reads its store and reports what it holds, as the plain printing does', async () => {

  for (const [model, printing] of [
    ['Harmony 650', { name: 'Harmony 650 EMEA', skin: 74 }],
    ['Harmony 700', { name: 'Harmony 700 EMEA', skin: 69 }],
  ] as const) {

    const european = await runSync({ model, printing, settings: STORE });
    assert.equal(european.outcome.result, 'dry-run', `${printing.name}: ${european.outcome.message}`);

    // The control: the plain printing on the same stand in, whose report has to be the same.
    const plain = await runSync({ model, settings: STORE });
    assert.deepEqual(european.outcome.savedDelays, plain.outcome.savedDelays, printing.name);
    assert.ok(plain.outcome.savedDelays !== undefined && 'found' in plain.outcome.savedDelays, model);
  }

});

test('the control for the read: the same stand in with an erased store reports nothing found, and on a build whose store nobody read, the reason', async () => {

  const erased = await runSync({ model: 'Harmony 700' });

  assert.deepEqual(erased.outcome.savedDelays, { found: [] });
  assert.equal(erased.calls.includes('readSetting'), true);

  // A Harmony 700 on 2.5: its tables are not read, so no setting is asked and the outcome says why.
  const unread = await runSync({ model: 'Harmony 700', firmware: 0x25, settings: STORE });
  const report = unread.outcome.savedDelays;

  assert.equal(unread.outcome.result, 'dry-run', unread.outcome.message);
  assert.ok(report !== undefined && 'notRead' in report, 'the reason, and nothing found');
  // The store reader's own sentence, which names the build.
  assert.match(report.notRead, /this remote runs 2\.5/);
  assert.equal(unread.calls.includes('readSetting'), false);

});
