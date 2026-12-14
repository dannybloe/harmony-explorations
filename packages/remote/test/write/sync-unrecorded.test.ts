/**
 * A sync of a document to a remote with no record of it, `UnrecordedKeeper` and `UnrecordedConfigWrite`, against the
 * pretend remote of the compiled families: no remote is touched by any of this, and every identity is made up.
 *
 * **What is claimed.**
 *
 * * **A remote of the document's model that was never taken in is written** after a check of its model and its
 *   firmware alone, on the Harmony One, 600, 650, 665 and 700: no adoption record, no region read and no unit record,
 *   through `writeConfiguration` and its rails. Before the first erase the remote is asked what it is and its identity
 *   block read, and every block the new configuration or the one it held reaches is read off it; only the blocks that
 *   differ are erased, and every byte outside them, the remains past the configuration in its last block among them,
 *   is as it was.
 * * **What the write is refused on, before anything that changes the remote is sent**, each with the committed write
 *   above as its control: a remote of another model by its version block, while it enumerates as the document's; one
 *   that enumerates as another model, refused before it is opened; a firmware build whose write end was not read, in a
 *   dry run as in a commit; safe mode; an identity block that tells no unit apart; a model outside the write's list, a
 *   control of the bench, and a document of a model whose sync with no record is not built yet.
 * * **A record handed back where asked for**: the whole region read before the first erase, and a record that reads
 *   back as a stored one, states what the remote then holds, and is one the next sync goes through.
 * * **The everyday Harmony One is refused by the bench's own check**, `openTheBenchUnit`: a unit with no record in the
 *   lab, and a unit other than the one named, each with the remote closed and nothing sent but reads.
 *
 * **What is not claimed.** Anything about a remote: the stand in keeps flash as an array and asserts the real rails,
 * `fake-classic-remote.ts`. A bench unit written this way is the bench's to show.
 *
 * The runs that commit are processes of their own with the two write flags set, `sync-unrecorded-run.ts`; every other
 * run is in this process, where the flags are not set.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { recipe } from '@freeharmony-sdk/config/node';
import { RailError, unitIdentityText, type FoundRemote, type HarmonyRemote } from '@freeharmony-sdk/usb';

import { openTheBenchUnit } from '../../experiments/benchunit.ts';
import { SWITCHED_OFF } from '../../src/sync.ts';
import { ConfigWriteRefusal, syncDocument, writeConfiguration, type UnrecordedConfigWrite } from '../../src/write.ts';
import { FakeClassicRemote, identityFor } from './fake-classic-remote.ts';
import { runUnrecorded, runUnrecordedCommitted, type UnrecordedRun } from './sync-unrecorded-run.ts';
import { BUILT_AT, SYNC_MODELS } from './sync-attached-run.ts';

/** The stand in's calls that change a remote. */
const changes = (run: UnrecordedRun): string[] => run.calls
  .filter((call) => /^(eraseFlash|writeFlash|invalidateCachedRegions|resetDevice)/.test(call));

/** Asserts a run was refused with nothing sent that changes the remote, and the remote as it was. */
function refusedAsItWas(run: UnrecordedRun, words: RegExp): void {
  assert.equal(run.outcome.result, 'refused', run.outcome.message);
  assert.equal(run.outcome.remote, 'as-before');
  assert.match(run.outcome.message ?? '', words);
  assert.deepEqual(changes(run), []);
  assert.equal(run.unchanged, true);
  assert.equal(run.outcome.record, undefined);
}

const MODELS = ['Harmony One', 'Harmony 600', 'Harmony 650', 'Harmony 665', 'Harmony 700'] as const;

test('a remote of each built model with no record is written after its model and firmware are checked', () => {

  const runs = runUnrecordedCommitted(MODELS.map((model) => ({ model, commit: true })));

  for (const [k, run] of runs.entries()) {

    const model = MODELS[k]!;

    assert.equal(run.outcome.result, 'written', `${model}: ${run.outcome.message}`);
    assert.equal(run.holdsTheBuild, true, model);
    assert.equal(run.outcome.record, undefined, 'no record was asked for, so none is handed back');

    // The remote asked what it is and which unit, before the drop, the first command that changes it.
    const drop = run.calls.indexOf('invalidateCachedRegions');
    assert.ok(drop > 0, model);
    assert.ok(run.calls.slice(0, drop).includes('getVersion'), model);
    assert.ok(run.calls.slice(0, drop).includes('readUnitIdentity'), model);

    // Every block either configuration reaches read whole off the remote before the first erase, and nothing read as
    // far as the ceiling: what the write lands on, and no more.
    const extent = Math.max(run.heldBlocks, run.builtBlocks);
    for (let block = 0; block < extent; block += 1) {
      const address = run.base + block * run.blockSize;
      const covered = run.readsBeforeTheErase.some((read) => read.address <= address && read.address + read.count > address);
      assert.ok(covered, `${model}: block 0x${address.toString(16)} read before the first erase`);
    }
    const reach = run.base + (extent + 1) * run.blockSize;
    assert.ok(run.readsBeforeTheErase.every((read) => read.address + read.count <= reach), `${model}: nothing read past the blocks the write lands on and their neighbour`);

    // Only the blocks that differ, each once, and every byte outside them as it was.
    assert.deepEqual(run.erases, run.differingBlocks, model);
    assert.equal(run.outsideTheErasesUnchanged, true, model);

    // The write's own order: the drop first, the restart last.
    const sent = changes(run);
    assert.equal(sent[0], 'invalidateCachedRegions');
    assert.equal(sent.at(-1), 'resetDevice');

  }

});

test('the same document at the same moment with no record again has nothing to write', () => {

  const [run] = runUnrecordedCommitted([{ commit: true, thenAgain: true }]) as [UnrecordedRun];

  assert.equal(run.outcome.result, 'written', run.outcome.message);
  assert.equal(run.second?.outcome.result, 'nothing-to-write', run.second?.outcome.message);

});

test('a record asked for is read whole before the first erase, reads back, and the next sync goes through it', () => {

  const [run, control] = runUnrecordedCommitted([
    { commit: true, record: true, thenThroughTheRecord: true },
    { model: 'Harmony One', commit: true, record: true },
  ]) as [UnrecordedRun, UnrecordedRun];

  for (const one of [run, control]) {
    assert.equal(one.outcome.result, 'written', one.outcome.message);
    assert.equal(one.recordReadsBack, true);
    assert.equal(one.recordMatchesTheRemote, true, 'the record states what the remote holds once written');
    const read = one.readsBeforeTheErase
      .filter((piece) => piece.address >= one.base && piece.address < one.base + one.room)
      .reduce((n, piece) => n + piece.count, 0);
    assert.ok(read >= one.room, 'the whole region read before the first erase');
    assert.equal(one.record?.unit, unitIdentityText(identityFor(7)));
  }

  // A later build through the record handed back: compared with it, and written.
  assert.equal(run.second?.outcome.result, 'written', run.second?.outcome.message);
  assert.notEqual(run.second?.outcome.record?.written, undefined);

});

test('a remote of another model by its version block is refused before anything is sent', async () => {

  // A Harmony 600's document, the remote enumerating as a 600 and stating a 650's skin, 72, in its version block: the
  // two share an architecture, so the skin is the write's model check.
  const run = await runUnrecorded({ commit: true, remoteSkin: 72 });

  refusedAsItWas(run, /skin 72, a Harmony 650, and this configuration is for a Harmony 600/);
  assert.equal(run.calls.includes('readUnitIdentity'), false, 'refused before its identity was asked');

});

test('a remote that enumerates as another model is refused before it is opened', async () => {

  const run = await runUnrecorded({ commit: true, enumeratedSkin: 72, remoteSkin: 72 });

  refusedAsItWas(run, /the document is for a Harmony 600/);
  assert.equal(run.opened, 0);

});

test('a firmware build whose write end was not read is refused, in a dry run as in a commit', async () => {

  for (const commit of [false, true]) {
    const run = await runUnrecorded({ commit, remoteFirmware: 0x03 });
    refusedAsItWas(run, new RegExp(ConfigWriteRefusal.BUILD_NOT_READ));
  }

});

test('safe mode and an identity that tells no unit apart are refused before anything is sent', async () => {

  refusedAsItWas(await runUnrecorded({ commit: true, safeMode: true }), /is in safe mode/);
  refusedAsItWas(await runUnrecorded({ commit: true, fillerIdentity: true }), /carries no per unit value/);

});

test('a dry run reads what the write lands on and writes nothing, and a commit without the write flags is refused', async () => {

  const dry = await runUnrecorded({});

  assert.equal(dry.outcome.result, 'dry-run', dry.outcome.message);
  assert.equal(dry.unchanged, true);
  assert.deepEqual(changes(dry), []);
  assert.ok(dry.readsBeforeTheErase.some((read) => read.address === dry.base));

  // In this process neither write flag is set, which is the control for every run that commits above.
  const refused = await runUnrecorded({ commit: true });

  assert.equal(refused.outcome.result, 'refused');
  assert.equal(refused.outcome.message, SWITCHED_OFF);
  assert.equal(refused.unchanged, true);
  assert.equal(refused.kept, 1, 'what was about to be written was kept before the remote was opened');

});

test('the library refuses a model outside its list and the bench\'s controls before anything is opened', async () => {

  let opened = 0;
  const request = (overrides: Partial<UnrecordedConfigWrite>): UnrecordedConfigWrite => ({
    config: { name: 'a configuration', bytes: new Uint8Array(64) },
    unrecorded: { model: 'Harmony 600' },
    keepRead: () => undefined,
    stamp: { kind: 'as-is' },
    commit: false,
    invalidate: true,
    restart: true,
    open: async () => {
      opened += 1;
      throw new Error('opened');
    },
    saveStamped: () => undefined,
    say: () => undefined,
    ...overrides,
  });

  for (const model of ['Harmony 885', 'Harmony 300', 'Harmony Touch']) {
    await assert.rejects(writeConfiguration(request({ unrecorded: { model } })), (error: unknown) => (
      error instanceof ConfigWriteRefusal && /not a model whose configuration this writes with no record/.test(error.message)
    ));
  }
  await assert.rejects(writeConfiguration(request({ invalidate: false })), /are the bench's/);
  await assert.rejects(writeConfiguration(request({ only: 'drop' })), /are the bench's/);

  assert.equal(opened, 0);

});

test('a document of a model whose sync with no record is not built is refused before anything is opened', async () => {

  // The Harmony Touch's answered sync and the Harmony 300's file each refuse a keeper with no record, by name.
  const remotes: readonly [string, FoundRemote][] = [
    ['Harmony Touch', { vendorId: 0x046d, productId: 0xc12b, path: undefined, product: 'Harmony Remote', manufacturer: 'Logitech', release: 0x1099 }],
    ['Harmony 350', { vendorId: 0x046d, productId: 0xc124, path: undefined, product: 'Harmony Remote', manufacturer: 'Logitech', release: 0x1104 }],
  ];

  for (const [model, found] of remotes) {
    let opened = 0;
    const outcome = await syncDocument({
      document: recipe.create({ name: model }),
      remote: {
        kind: 'attached',
        found,
        keeper: {
          kind: 'unrecorded',
          keep: () => undefined,
          open: async () => {
            opened += 1;
            throw new Error('opened');
          },
        },
      },
      sources: { builtAt: BUILT_AT },
      commit: false,
      onEvent: () => undefined,
      journal: () => undefined,
    });
    assert.equal(outcome.result, 'refused', `${model}: ${outcome.message}`);
    assert.match(outcome.message ?? '', /with no record of the remote is not built yet/);
    assert.equal(opened, 0, model);
  }

});

test('the bench refuses the everyday Harmony One, which has no unit record, and any unit but the one named', async () => {

  const one = SYNC_MODELS['Harmony One'];
  const flash = new Uint8Array(0x10000);
  const remoteOf = (seed: number): FakeClassicRemote => new FakeClassicRemote({
    architecture: one.architecture,
    firmware: one.firmware,
    flash,
    identity: identityFor(seed),
    skin: one.model.skin,
  });
  const openOf = (remote: FakeClassicRemote) => async () => ({ remote: remote as unknown as HarmonyRemote, productId: one.product });

  // The everyday One has no record in the lab: refused before anything is opened.
  const everyday = remoteOf(2);
  await assert.rejects(openTheBenchUnit({
    label: 'one_everyday',
    recorded: undefined,
    where: 'units/one_everyday.txt',
    open: openOf(everyday),
  }), (error: unknown) => error instanceof RailError && /holds no unit record for one_everyday/.test(error.message));
  assert.deepEqual(everyday.calls, []);

  // The everyday One on the cable where the spare is named: refused by its identity, the remote closed, nothing but
  // reads sent.
  const slip = remoteOf(2);
  await assert.rejects(openTheBenchUnit({
    label: 'one_spare',
    recorded: unitIdentityText(identityFor(1)),
    where: 'units/one_spare.txt',
    open: openOf(slip),
  }), (error: unknown) => error instanceof RailError && /the remote on the cable is not one_spare/.test(error.message));
  assert.equal(slip.closed, true);
  assert.deepEqual(slip.calls, ['drainLeftovers', 'getVersion', 'readUnitIdentity', 'close']);

  // The control: the spare itself is handed on, open.
  const spare = remoteOf(1);
  const opened = await openTheBenchUnit({
    label: 'one_spare',
    recorded: unitIdentityText(identityFor(1)),
    where: 'units/one_spare.txt',
    open: openOf(spare),
  });
  assert.equal(opened.remote as unknown, spare);
  assert.equal(spare.closed, false);

});
