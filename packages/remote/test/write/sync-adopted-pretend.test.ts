/**
 * **A sync through an adoption record with nothing attached**: a pretend remote standing behind the record's keeper,
 * `AdoptedPretendRemote`, and the adoptions of a pretend remote that give the record.
 *
 * **What is claimed**, through the public entries alone, each with a control on the same pretend remote:
 *
 * * **into flash**, on a pretend Harmony One and Harmony 650, adopted through `pretendReader` as an application adopts a
 *   remote: a committed sync through the record hands its keeper the build and the record stating the build's moment,
 *   never calls the keeper's `open`, and returns the record to keep, which states no moment; the remote then holds
 *   what that record says and differs from the record before it; the returned record replaces it, so a second sync
 *   through it is written and one through the record before it ends `differs`; a dry run keeps nothing and returns the
 *   record it was given. **A write that stops part way** returns the record it was given with the build's moment, as
 *   the attached path does, `sync-adopted.test.ts`; the remote is then `unfinished` against it, and the same document
 *   synced again through it at a later moment is built at the record's moment and finishes;
 * * **a Harmony 300 and 350**, adopted through `adoptFileBasedRemote(pretendFileReader(remote))`, the record naming the
 *   build a sync through it is allowed on: written through the record, the record returned stating the new file, the
 *   remote holding it; a write that stops part way leaves a file that is not whole, `unfinished`, which the next sync
 *   writes whole;
 * * **a Harmony Touch**, adopted by handing the pretend remote to `adoptTouch`: a record of the shape a Touch on the
 *   cable gives, its account the one the sync then takes when the request gives none; written through the record, the
 *   keeper handed the set and asked neither its folder nor its `open`; the record returned holding the new tags, and the
 *   record before it differing; a pretend remote of another model refused as `adoptTouch` refuses one, and one on a
 *   power source but usb ending with no record;
 * * **the refusals a record adds**: another unit behind the record, a keeper of another way, and a record of another
 *   model, each refused with the remote as it was, against the record's own unit, way and model, which go through;
 * * **the two options of a sync through a record**, `SyncRequest.force` and `SyncRequest.noBackup`, as an attached
 *   sync takes them, `sync-adopted-force.test.ts`: a pretend Harmony One, 300 or 350 that differs from its record ends
 *   `differs` without force, and with it is adopted afresh, the keeper handed that record, and written; with no backup
 *   it is written with nothing compared; a pretend Harmony Touch that differs is written with force, the documents it
 *   held then the record's backup, and with no backup, which has nothing to skip there, still ends `differs`; and the
 *   record each returns says what the remote holds.
 *
 * **What is not claimed.** Anything about a remote: the pretend remote holds what it is given in memory. Nor that the
 * pretend remote reaches a rail: it sends nothing, so it needs no switch, and none is set in this process.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { recipe, type Recipe, type RecipeModel } from '@freeharmony-sdk/config/node';

import {
  AdoptionError,
  adoptFileBasedRemote,
  adoptRemote,
  holdsWhatItsRecordSays,
  type AdoptionRecord,
} from '../../src/adopt.ts';
import {
  adoptTouch,
  pretendFileReader,
  pretendReader,
  pretendRemote,
  syncDocument,
  type AdoptedPretendRemote,
  type PretendOptions,
  type PretendRemote,
  type SyncOutcome,
} from '../../src/write.ts';
import { identityFor } from './fake-classic-remote.ts';
import { LATER_AT } from './sync-adopted-run.ts';
import { ACCOUNT } from './sync-attached-touch-run.ts';
import { BUILT_AT } from './sync-attached-run.ts';

/** The Harmony Touch's reference setup, which carries every device's definition, so it builds with no catalogue. */
const TOUCH_SETUP = new URL('../../../config/test/references/touch-test.json', import.meta.url);
const touchSetup = (): Recipe => recipe.open(JSON.parse(readFileSync(TOUCH_SETUP, 'utf8')));

/** What a keeper was asked during a sync: what it kept, and how often its `open` and `folder` were called. */
interface Asked {
  readonly kept: { readonly bytes?: Uint8Array; readonly record?: AdoptionRecord; readonly documents?: number }[];
  opened: number;
  folders: number;
}

/** A keeper of the record's way that writes down what it is asked, its `open` and `folder` failing if they are called. */
function keeperOf(record: AdoptionRecord, asked: Asked): AdoptedPretendRemote['keeper'] {

  const open = async (): Promise<never> => {
    asked.opened += 1;
    throw new Error('the keeper was asked to open a remote');
  };

  if (record.backup.kind === 'region') {
    return {
      kind: 'adopted',
      record,
      keep: (bytes, about) => {
        asked.kept.push({ bytes, record: about });
      },
      open,
    };
  }

  if (record.backup.kind === 'file') {
    return {
      kind: 'adopted-file',
      record,
      keep: (bytes) => {
        asked.kept.push({ bytes });
      },
      open,
    };
  }

  return {
    kind: 'adopted-document',
    record,
    folder: () => {
      asked.folders += 1;
      throw new Error('the keeper was asked for a folder');
    },
    keep: (set) => {
      asked.kept.push({ documents: set.answers.length });
    },
    open,
  };

}

/** A sync of `document` through `record` to `pretend`, with what its keeper was asked and every journal line. */
async function throughRecord(
  pretend: PretendRemote,
  record: AdoptionRecord,
  document: Recipe,
  options: {
    readonly builtAt?: string;
    readonly commit?: boolean;
    readonly force?: boolean;
    readonly noBackup?: boolean;
  } = {},
): Promise<{ outcome: SyncOutcome; asked: Asked; lines: string[] }> {

  const {
    builtAt = BUILT_AT,
    commit = true,
    force,
    noBackup,
  } = options;
  const asked: Asked = { kept: [], opened: 0, folders: 0 };
  const lines: string[] = [];

  const outcome = await syncDocument({
    document,
    remote: {
      kind: 'adopted-pretend',
      pretend,
      keeper: keeperOf(record, asked),
    },
    sources: { builtAt },
    commit,
    ...(force === undefined ? {} : { force }),
    ...(noBackup === undefined ? {} : { noBackup }),
    onEvent: () => undefined,
    journal: (line) => lines.push(line),
  });

  return { outcome, asked, lines };

}

/** A pretend remote of a model whose configuration is written into flash, holding its empty setup, and its record. */
async function adoptedFlash(
  model: RecipeModel,
  more: Partial<PretendOptions> = {},
): Promise<{ pretend: PretendRemote; record: AdoptionRecord }> {

  const pretend = pretendRemote({
    model,
    holds: recipe.create(model),
    identity: identityFor(1),
    ...more,
  });
  const { reader, profile } = pretendReader(pretend);

  return { pretend, record: await adoptRemote(reader, profile) };

}

const ONE = { name: 'Harmony One', skin: 54 } as const;
const H650 = { name: 'Harmony 650' } as const;

for (const model of [ONE, H650]) {
  test(`a pretend ${model.name} is synced through its record: the keeper keeps the build, open is never called, and the record returned replaces the one given`, async () => {

    const { pretend, record } = await adoptedFlash(model);
    const document = recipe.create(model);

    const first = await throughRecord(pretend, record, document);
    assert.equal(first.outcome.result, 'written', first.outcome.message);
    assert.equal(first.asked.opened, 0);
    assert.equal(first.asked.kept.length, 1);
    assert.equal(first.asked.kept[0]!.record?.builtAt, BUILT_AT);
    assert.ok(first.asked.kept[0]!.bytes !== undefined && first.asked.kept[0]!.bytes.length > 0);

    // The record to keep states no moment, and holds what the remote now holds; the record before it does not.
    const kept = first.outcome.record!;
    assert.equal(kept.builtAt, undefined);
    assert.notDeepEqual(kept.written, record.written);
    assert.deepEqual(kept.backup, record.backup, 'a sync takes no backup of its own');
    assert.equal((await holdsWhatItsRecordSays(pretend, kept)).answer, 'holds');
    assert.equal((await holdsWhatItsRecordSays(pretend, record)).answer, 'differs');

    // The returned record replaces the given one: through it the next sync is written, through the old one it differs.
    const later = await throughRecord(pretend, kept, document, { builtAt: LATER_AT });
    assert.equal(later.outcome.result, 'written', later.outcome.message);
    const stale = await throughRecord(pretend, kept, document, { builtAt: BUILT_AT });
    assert.equal(stale.outcome.result, 'differs', stale.outcome.message);
    assert.equal(stale.outcome.remote, 'as-before');

    // A dry run keeps nothing and gives back the record it was given.
    const dry = await throughRecord(pretend, later.outcome.record!, document, { commit: false, builtAt: LATER_AT });
    assert.equal(dry.outcome.result, 'nothing-to-write', dry.outcome.message);
    assert.equal(dry.asked.kept.length, 0);
    assert.deepEqual(dry.outcome.record, later.outcome.record);

  });
}

test('a write to a pretend Harmony One that stops part way returns the record with the build\'s moment, is unfinished against it, and is finished through it at a later moment', async () => {

  const { pretend, record } = await adoptedFlash(ONE, { failIn: 'write' });
  const document = recipe.create(ONE);

  const stopped = await throughRecord(pretend, record, document);
  assert.equal(stopped.outcome.result, 'failed', stopped.outcome.message);
  assert.equal(stopped.outcome.phase, 'write');
  // As on the attached path: the record it was given, with the moment of its build, and the one its keeper was handed.
  assert.deepEqual(stopped.outcome.record, { ...record, builtAt: BUILT_AT });
  assert.deepEqual(stopped.asked.kept[0]!.record, stopped.outcome.record);
  assert.equal((await holdsWhatItsRecordSays(pretend, stopped.outcome.record!)).answer, 'unfinished');

  // The same document through that record, given a later moment, is built at the record's moment and finishes.
  const again = await throughRecord(pretend, stopped.outcome.record!, document, { builtAt: LATER_AT });
  assert.equal(again.outcome.result, 'written', again.outcome.message);
  assert.equal(again.outcome.record?.builtAt, undefined);
  assert.ok(again.lines.some((line) => line.includes(`built at its moment, ${BUILT_AT}, and not at ${LATER_AT}`)));
  assert.equal((await holdsWhatItsRecordSays(pretend, again.outcome.record!)).answer, 'holds');

  // The control: through the record from before the write, which states no moment, the build at the later moment is
  // other bytes than the part written block holds, and nothing is written.
  const { pretend: other, record: before } = await adoptedFlash(ONE, { failIn: 'write' });
  await throughRecord(other, before, document);
  const refused = await throughRecord(other, before, document, { builtAt: LATER_AT });
  assert.equal(refused.outcome.result, 'differs', refused.outcome.message);

});

for (const model of [{ name: 'Harmony 300' }, { name: 'Harmony 350' }] as const) {
  test(`a pretend ${model.name} is adopted through its files and synced through the record, and a write that stops part way is finished by the next`, async () => {

    const pretend = pretendRemote({
      model,
      holds: recipe.create(model),
      identity: identityFor(3),
    });
    const record = await adoptFileBasedRemote(pretendFileReader(pretend));
    assert.deepEqual([record.model, record.backup.kind, record.firmware], [model.name, 'file', '1.4.0']);
    assert.equal((await holdsWhatItsRecordSays(pretend, record)).answer, 'holds');

    const document = recipe.create(model);
    const written = await throughRecord(pretend, record, document);
    assert.equal(written.outcome.result, 'written', written.outcome.message);
    assert.equal(written.asked.opened, 0);
    assert.equal(written.asked.kept.length, 1);
    assert.equal((await holdsWhatItsRecordSays(pretend, written.outcome.record!)).answer, 'holds');
    assert.equal((await holdsWhatItsRecordSays(pretend, record)).answer, 'differs');

    // Stopped part way, the file is not whole; the record is the one given, and the next sync through it writes it.
    const stopping = pretendRemote({
      model,
      holds: recipe.create(model),
      identity: identityFor(3),
      failIn: 'write',
    });
    const adopted = await adoptFileBasedRemote(pretendFileReader(stopping));
    const stopped = await throughRecord(stopping, adopted, document);
    assert.equal(stopped.outcome.result, 'failed', stopped.outcome.message);
    assert.deepEqual(stopped.outcome.record, adopted);
    assert.equal((await holdsWhatItsRecordSays(stopping, adopted)).answer, 'unfinished');
    const again = await throughRecord(stopping, adopted, document);
    assert.equal(again.outcome.result, 'written', again.outcome.message);
    assert.equal((await holdsWhatItsRecordSays(stopping, again.outcome.record!)).answer, 'holds');

  });
}

test('a pretend Harmony Touch is adopted through adoptTouch and synced through the record, its account the record\'s', async () => {

  // Holding the reference setup, whose favourite channels give the record the favourites a tuning device needs.
  const pretend = pretendRemote({
    model: { name: 'Harmony Touch' },
    holds: touchSetup(),
    heldSources: {
      builtAt: BUILT_AT,
      // The made up account's type is wider than the build's, as every test that hands it on says.
      account: ACCOUNT as never,
    },
    identity: identityFor(4),
  });
  const adoption = await adoptTouch(pretend);
  assert.equal(adoption.outcome?.ending, 'finished');
  const record = adoption.record!;
  assert.deepEqual([record.model, record.backup.kind], ['Harmony Touch', 'documents']);
  assert.ok(record.favourites !== undefined, 'the record keeps the favourites');
  assert.equal((await holdsWhatItsRecordSays(pretend, record)).answer, 'holds');

  // The same setup with its first device renamed, synced with no account of its own: the record's is the one the
  // documents carry.
  const setup = touchSetup();
  const renamed = recipe.setDevice(setup, setup.devices[0]!.id!, { name: 'Renamed' }).document;
  const written = await throughRecord(pretend, record, renamed);
  assert.equal(written.outcome.result, 'written', written.outcome.message);
  assert.deepEqual([written.asked.opened, written.asked.folders, written.asked.kept.length], [0, 0, 1]);
  const kept = written.outcome.record!;
  assert.equal((await holdsWhatItsRecordSays(pretend, kept)).answer, 'holds');
  assert.equal((await holdsWhatItsRecordSays(pretend, record)).answer, 'differs');

  // Through the record from before, the remote holds other documents than it says, and nothing is delivered.
  const stale = await throughRecord(pretend, record, renamed, { builtAt: LATER_AT });
  assert.equal(stale.outcome.result, 'differs', stale.outcome.message);
  assert.equal(stale.outcome.remote, 'as-before');

  // Another model is refused as adoptTouch refuses one on the cable, and a Touch on batteries leaves no record.
  await assert.rejects(adoptTouch(pretendRemote({ model: ONE })), AdoptionError);
  const unpowered = await adoptTouch(pretendRemote({ model: { name: 'Harmony Touch' }, powerSource: 'battery' }));
  assert.equal(unpowered.outcome?.ending, 'refused');
  assert.equal(unpowered.record, undefined);

});

test('another unit behind a record, a keeper of another way and a record of another model are refused with the remote as it was', async () => {

  const { pretend, record } = await adoptedFlash(ONE);
  const document = recipe.create(ONE);

  // The record's own unit is the control, in a dry run.
  const own = await throughRecord(pretend, record, document, { commit: false });
  assert.equal(own.outcome.result, 'dry-run', own.outcome.message);

  const otherUnit = pretendRemote({
    model: ONE,
    holds: recipe.create(ONE),
    identity: identityFor(2),
  });
  const unit = await throughRecord(otherUnit, record, document);
  assert.equal(unit.outcome.result, 'refused', unit.outcome.message);
  assert.equal(unit.outcome.remote, 'as-before');

  // A Harmony 350's record behind a Harmony One: a keeper of another way.
  const h350 = pretendRemote({ model: { name: 'Harmony 350' }, holds: recipe.create({ name: 'Harmony 350' }) });
  const fileRecord = await adoptFileBasedRemote(pretendFileReader(h350));
  const way = await throughRecord((await adoptedFlash(ONE)).pretend, fileRecord, document);
  assert.equal(way.outcome.result, 'refused', way.outcome.message);
  assert.match(way.outcome.message ?? '', /keeper holds an adoption record for a remote synced by/);

  // A Harmony 650's record behind a Harmony One, of the same way.
  const { record: h650Record } = await adoptedFlash(H650);
  const model = await throughRecord((await adoptedFlash(ONE)).pretend, h650Record, document);
  assert.equal(model.outcome.result, 'refused', model.outcome.message);
  assert.equal(model.asked.kept.length, 0);

});

test('a pretend Harmony One that differs from its record is forced through a fresh backup, or written with no backup, and each record returned says what it holds', async () => {

  // The record from before a sync that wrote another moment: the remote no longer holds what it says.
  const { pretend, record } = await adoptedFlash(ONE);
  const document = recipe.create(ONE);
  const moved = await throughRecord(pretend, record, document);
  assert.equal(moved.outcome.result, 'written', moved.outcome.message);

  // The control: without force a sync through the stale record stops there.
  const stopped = await throughRecord(pretend, record, document, { builtAt: LATER_AT });
  assert.equal(stopped.outcome.result, 'differs', stopped.outcome.message);

  // Forced: what the remote holds now becomes the record's backup, handed the keeper before the write.
  const { reader, profile } = pretendReader(pretend);
  const now = await adoptRemote(reader, profile);
  const forced = await throughRecord(pretend, record, document, { builtAt: LATER_AT, force: true });
  assert.equal(forced.outcome.result, 'written', forced.outcome.message);
  assert.equal(forced.asked.kept.length, 2);
  assert.deepEqual(forced.asked.kept[1]!.record?.backup, now.backup);
  assert.deepEqual(forced.outcome.record!.backup, now.backup);
  assert.notDeepEqual(forced.outcome.record!.backup, record.backup);
  assert.equal((await holdsWhatItsRecordSays(pretend, forced.outcome.record!)).answer, 'holds');

  // With no backup, through the stale record again: written with nothing compared, the backup the record had kept.
  const bare = await throughRecord(pretend, record, document, { builtAt: BUILT_AT, noBackup: true });
  assert.equal(bare.outcome.result, 'written', bare.outcome.message);
  assert.equal(bare.asked.kept.length, 1);
  assert.deepEqual(bare.outcome.record!.backup, record.backup);
  assert.equal((await holdsWhatItsRecordSays(pretend, bare.outcome.record!)).answer, 'holds');

});

for (const model of [{ name: 'Harmony 300' }, { name: 'Harmony 350' }] as const) {
  test(`a pretend ${model.name} that differs from its record is forced through a fresh backup, or written with no backup`, async () => {

    const pretend = pretendRemote({
      model,
      holds: recipe.create(model),
      identity: identityFor(3),
    });
    const record = await adoptFileBasedRemote(pretendFileReader(pretend));
    const document = recipe.create(model);
    const moved = await throughRecord(pretend, record, document);
    assert.equal(moved.outcome.result, 'written', moved.outcome.message);

    // The control: through the record from before, the remote holds another file, and the sync stops there.
    const stopped = await throughRecord(pretend, record, document, { builtAt: LATER_AT });
    assert.equal(stopped.outcome.result, 'differs', stopped.outcome.message);

    // Forced: its file read afresh is the record's backup, handed the keeper before the write, then written.
    const now = await adoptFileBasedRemote(pretendFileReader(pretend));
    const forced = await throughRecord(pretend, record, document, { builtAt: LATER_AT, force: true });
    assert.equal(forced.outcome.result, 'written', forced.outcome.message);
    assert.equal(forced.asked.kept.length, 2);
    assert.deepEqual(forced.outcome.record!.backup, now.backup);
    assert.notDeepEqual(forced.outcome.record!.backup, record.backup);
    assert.equal((await holdsWhatItsRecordSays(pretend, forced.outcome.record!)).answer, 'holds');

    // With no backup, through the stale record again: written with nothing read or compared, its backup kept.
    const bare = await throughRecord(pretend, record, document, { builtAt: BUILT_AT, noBackup: true });
    assert.equal(bare.outcome.result, 'written', bare.outcome.message);
    assert.deepEqual(bare.outcome.record!.backup, record.backup);
    assert.equal((await holdsWhatItsRecordSays(pretend, bare.outcome.record!)).answer, 'holds');

  });
}

test('a pretend Harmony Touch that differs from its record is forced, the documents it held the record\'s backup, and no backup has nothing to skip', async () => {

  const pretend = pretendRemote({
    model: { name: 'Harmony Touch' },
    holds: touchSetup(),
    heldSources: {
      builtAt: BUILT_AT,
      // The made up account's type is wider than the build's, as every test that hands it on says.
      account: ACCOUNT as never,
    },
    identity: identityFor(4),
  });
  const record = (await adoptTouch(pretend)).record!;
  const setup = touchSetup();
  const renamed = recipe.setDevice(setup, setup.devices[0]!.id!, { name: 'Renamed' }).document;
  const moved = await throughRecord(pretend, record, renamed);
  assert.equal(moved.outcome.result, 'written', moved.outcome.message);

  // With no backup the answered sync has no read to skip, so the stale record still ends differs, as without it.
  const bare = await throughRecord(pretend, record, renamed, { builtAt: LATER_AT, noBackup: true });
  assert.equal(bare.outcome.result, 'differs', bare.outcome.message);

  // Forced through the stale record: delivered, and the record's backup is the documents the remote held then.
  const forced = await throughRecord(pretend, record, setup, { builtAt: LATER_AT, force: true });
  assert.equal(forced.outcome.result, 'written', forced.outcome.message);
  assert.notDeepEqual(forced.outcome.record!.backup, record.backup);
  assert.equal(forced.outcome.record!.backup.sha256, moved.outcome.record!.written!.sha256);
  assert.equal((await holdsWhatItsRecordSays(pretend, forced.outcome.record!)).answer, 'holds');

});
