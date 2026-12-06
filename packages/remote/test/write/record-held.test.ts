/**
 * **Whether a remote still holds what its adoption record says**, `holdsWhatItsRecordSays`, decision 47 as amended on
 * 4 December 2026, against the stand ins the sync's tests use: no remote is touched by any of this, and every identity
 * is made up.
 *
 * **What is claimed**, each answer with a control that gives another on the same stand in:
 *
 * * **into flash**, each of the five models a configuration is written into flash on, the Harmony One, 600, 650,
 *   665 and 700, every case on every one: a remote adopted and left alone holds what its record says;
 *   one whose checksum or stamp changed since differs; another unit on the cable is not the unit; a record stating a
 *   write not yet whole is unfinished; a record whose copy says too little is compared over its configuration; and a
 *   record a write through it moved on holds when the remote holds that write. The check reads the identity ranges
 *   alone where the copy states them, and sends nothing but reads;
 * * **a Harmony 300 or 350**: holds, differs on another configuration, unfinished on a file that is not whole, not the
 *   unit on another `/sys/guid`, sending nothing but reads;
 * * **a Harmony Touch**: holds after its adoption and after a sync through its record, differs on a tag another
 *   computer left and on another account, not the unit on another serial, unfinished where a read back is still
 *   queued, asking the remote `getconfighash` and the provisioning read and nothing else; and refused before anything
 *   is opened without the switches its request rail needs;
 * * **a pretend remote** answers by the same reads, over what it holds: adopted, a pretend Harmony One, Harmony 350 and
 *   Harmony Touch each holds what its record says; told it differs, `PretendOptions.differs`, it differs; another unit
 *   or another model is not the unit; a record stating a write not yet whole is unfinished; and after a committed sync
 *   of another document to it, through no record, each differs from the record it was adopted with, which is the
 *   control that it compares what it holds and not what it was told.
 *
 * **What is not claimed.** Anything about a remote: the stand ins are this repository's, and a bench unit checked
 * through this call is the bench's to show. The Touch runs in a child with the two request switches and no other,
 * refusing `node-hid`, `adopt-touch-run.ts`; everything else runs in this process, where no switch is set, since the
 * check reads only.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildFromRecipe, parse, recipe } from '@freeharmony-sdk/config/node';
import { TRAILER_CHECKSUM_OFFSET } from '@freeharmony-sdk/config/internal';
import type { FoundRemote } from '@freeharmony-sdk/usb';
import { RailError } from '@freeharmony-sdk/usb';
import { guardFileProtocol } from '@freeharmony-sdk/usb/internal';
import { CONFIG_REGION_BASE, ERASE_BLOCK_SIZE } from '@freeharmony-sdk/usb/rails';
import { NOMINAL_FLASH_SIZE } from '@freeharmony-sdk/usb/write';
import { FakeFileRemote } from '@freeharmony-sdk/testkit/fake-file-remote';

import {
  adoptFileBasedRemote,
  adoptRemote,
  holdsWhatItsRecordSays,
  readAdoptionRecord,
  type AdoptionRecord,
  type RecordHeld,
} from '../../src/adopt.ts';
import { recordAfterWrite } from '../../src/adoption.ts';
import { profileFor } from '../../src/index.ts';
import {
  adoptTouch,
  pretendFileReader,
  pretendReader,
  pretendRemote,
  syncDocument,
} from '../../src/write.ts';
import { FIRST_TAGS, runChainsCommitted, type StepRun } from './adopt-touch-run.ts';
import { FakeClassicRemote, identityFor } from './fake-classic-remote.ts';
import { ACCOUNT } from './sync-attached-touch-run.ts';
import { BUILT_AT, HELD_AT, SYNC_MODELS, emptySetup } from './sync-attached-run.ts';

// ---------------------------------------------------------------------------------------------------
// Into flash
// ---------------------------------------------------------------------------------------------------

/**
 * The models a configuration is written into flash on, each with its own stand in: the Harmony One on its
 * architecture, and the four that enumerate alike on theirs, told apart by the skin and the build they state.
 * The check is one function for all five, so each claim below is run on each: a model whose profile, region or
 * record went another way would otherwise pass on the two that happened to be named.
 */
type FlashModel = keyof typeof SYNC_MODELS;

const FLASH_MODELS: readonly FlashModel[] = ['Harmony One', 'Harmony 600', 'Harmony 650', 'Harmony 665', 'Harmony 700'];

/** How a flash case differs from a remote adopted and left alone. */
interface FlashCase {
  readonly model?: FlashModel;
  /** A byte changed on the remote since: the trailer checksum's, or one past the configuration in its last block. */
  readonly changed?: 'checksum' | 'past-the-end';
  readonly onCable?: number;
  /** The record states a write through it not yet whole. */
  readonly unfinished?: boolean;
  /** The record's copy and the remote both have the header's first byte damaged, so the copy's length cannot be read. */
  readonly headerUnreadable?: boolean;
  /** A later build written on the remote, with the record moved on to it, `recordAfterWrite`, or left as it was. */
  readonly written?: 'record-moved-on' | 'record-left';
}

interface FlashRun {
  readonly held: RecordHeld;
  /** How long the configuration held is, and how much of the region the record holds. */
  readonly configurationLength: number;
  readonly regionLength: number;
  readonly calls: readonly string[];
  readonly bytesRead: number;
  readonly lines: readonly string[];
}

/** The check of one flash case: a remote adopted off a stand in's flash, changed as the case says, then checked. */
async function checkFlash(asked: FlashCase): Promise<FlashRun> {

  const on = SYNC_MODELS[asked.model ?? 'Harmony One'];
  const base = CONFIG_REGION_BASE[on.architecture]!;
  const blockSize = ERASE_BLOCK_SIZE[on.architecture]!;
  const build = (builtAt: string): Uint8Array => {

    const built = buildFromRecipe(emptySetup(on.model), {
      builtAt,
      skin: on.model.skin,
    });

    if (built.kind !== 'configuration') throw new Error('no configuration was built');

    return built.bytes;

  };
  const held = build(HELD_AT);

  // The configuration, a block of remains above it, and a pattern everywhere else, as the sync's tests lay it out.
  const flash = new Uint8Array(NOMINAL_FLASH_SIZE[on.architecture]!).fill(0x3c);
  flash.fill(0x5a, base, base + (Math.ceil(held.length / blockSize) + 1) * blockSize);
  flash.set(held, base);

  const fake = (identity: number): FakeClassicRemote => new FakeClassicRemote({
    architecture: on.architecture,
    firmware: on.firmware,
    flash,
    flashId: on.flash,
    identity: identityFor(identity),
    skin: on.model.skin,
  });

  let record = readAdoptionRecord(JSON.parse(JSON.stringify(await adoptRemote(fake(1), profileFor(on.product)))));

  // The header's magic damaged in the record's copy and on the remote alike, so the two still agree and only the
  // configuration's length cannot be read off the copy.
  if (asked.headerUnreadable === true) {
    const copy = Buffer.from(record.backup.base64, 'base64');
    copy[0] = copy[0]! ^ 0xff;
    flash[base] = flash[base]! ^ 0xff;
    record = {
      ...record,
      backup: {
        ...record.backup,
        base64: copy.toString('base64'),
        sha256: createHash('sha256').update(copy).digest('hex'),
      },
    };
  }

  if (asked.changed === 'checksum') {
    const at = base + held.length - TRAILER_CHECKSUM_OFFSET;
    flash[at] = flash[at]! ^ 0x01;
  }

  if (asked.changed === 'past-the-end') flash[base + held.length + 3] = flash[base + held.length + 3]! ^ 0xa5;

  if (asked.unfinished === true) record = { ...record, builtAt: BUILT_AT };

  if (asked.written !== undefined) {

    const later = build(BUILT_AT);
    flash.set(later, base);

    const region = flash.slice(base, base + Buffer.from(record.backup.base64, 'base64').length);

    if (asked.written === 'record-moved-on') record = recordAfterWrite(record, region);
  }

  const remote = fake(asked.onCable ?? 1);
  const found: FoundRemote = {
    vendorId: 0x046d,
    productId: on.product,
    path: undefined,
    product: 'Harmony Remote',
    manufacturer: 'Logitech',
    release: on.release,
  };
  const lines: string[] = [];
  const answer = await holdsWhatItsRecordSays(
    { kind: 'attached', found, openFlash: async () => remote },
    record,
    { journal: (line) => lines.push(line) },
  );

  return {
    held: answer,
    configurationLength: parse(held).length,
    regionLength: Buffer.from(record.backup.base64, 'base64').length,
    calls: remote.calls,
    bytesRead: remote.reads.reduce((n, read) => n + read.count, 0),
    lines,
  };

}

/** The stand in's calls that change a remote, which a check never sends. */
const changes = (calls: readonly string[]): string[] => calls.filter((call) => /^(eraseFlash|writeFlash|invalidateCachedRegions|resetDevice|writeRam)/.test(call));

test('the flash cases run on exactly the five models the sync is run on', () => {
  // The list above is written out, so a model the sync's stand ins gain shows here before it goes unchecked.
  assert.deepEqual([...FLASH_MODELS].sort(), Object.keys(SYNC_MODELS).sort());
  assert.equal(FLASH_MODELS.length, 5);
});

test('into flash a remote adopted and left alone holds what its record says, read by its identity alone, and one whose checksum changed since differs, on each of the five models', async () => {
  for (const model of FLASH_MODELS) {
    const left = await checkFlash({ model });
    assert.equal(left.held.answer, 'holds', `${model}: ${left.held.message}`);
    assert.deepEqual(changes(left.calls), []);
    // The header, stamp, checksum and record, a few hundred bytes, and not a block of the configuration.
    assert.ok(left.bytesRead < 0x2000, `${model}: ${left.bytesRead} bytes read`);
    assert.ok(left.lines.some((line) => /header, stamp, checksum, record are the record's/.test(line)), model);

    // The control: the same remote with its checksum changed since.
    const changed = await checkFlash({ model, changed: 'checksum' });
    assert.equal(changed.held.answer, 'differs', model);
    assert.match(changed.held.message, /holds something other than its record says.*checksum/);
    assert.deepEqual(changes(changed.calls), []);
  }
});

test('into flash another unit on the cable is not the unit, and a record stating a write not yet whole is unfinished, on each of the five models', async () => {
  for (const model of FLASH_MODELS) {
    const other = await checkFlash({ model, onCable: 2 });
    assert.equal(other.held.answer, 'not-the-unit', model);
    assert.match(other.held.message, /not the one this record was taken of/);
    const unfinished = await checkFlash({ model, unfinished: true });
    assert.equal(unfinished.held.answer, 'unfinished', model);
    assert.match(unfinished.held.message, /did not finish; the same document synced again finishes it/);
    // Neither reads the configuration: the unit and the record decide it.
    for (const run of [other, unfinished]) assert.ok(run.bytesRead < 0x100, `${model}: ${run.bytesRead} bytes read`);
  }
});

test('into flash a record whose copy says too little is compared over its configuration, and a change in it is seen, on each of the five models', async () => {
  for (const model of FLASH_MODELS) {
    const unreadable = await checkFlash({ model, headerUnreadable: true });
    assert.equal(unreadable.held.answer, 'holds', `${model}: ${unreadable.held.message}`);
    assert.ok(unreadable.lines.some((line) => /is not compared by its identity/.test(line)), model);
    assert.ok(unreadable.bytesRead >= 0x10000, `${model}: ${unreadable.bytesRead} bytes read`);
    // The control: the same, with the checksum changed on the remote, which the whole compare covers.
    const changed = await checkFlash({ model, headerUnreadable: true, changed: 'checksum' });
    assert.equal(changed.held.answer, 'differs', model);
  }
});

test('into flash a record a write moved on holds what that write left, and the record from before it differs, on each of the five models', async () => {
  for (const model of FLASH_MODELS) {
    const moved = await checkFlash({ model, written: 'record-moved-on' });
    assert.equal(moved.held.answer, 'holds', `${model}: ${moved.held.message}`);
    const left = await checkFlash({ model, written: 'record-left' });
    assert.equal(left.held.answer, 'differs', model);
    assert.match(left.held.message, /stamp/);
  }
});

test('into flash a byte past the configuration is not compared: the same limit as the fast sync, which compares it only in a block it erases', async () => {
  for (const model of FLASH_MODELS) {
    const past = await checkFlash({ model, changed: 'past-the-end' });
    assert.equal(past.held.answer, 'holds', `${model}: ${past.held.message}`);
    // The control that the byte is one the record holds, past its configuration: the record's region reaches it.
    assert.ok(past.regionLength > past.configurationLength + 3, `${model}: ${past.regionLength} bytes held`);
  }
});

// ---------------------------------------------------------------------------------------------------
// A Harmony 300 or 350
// ---------------------------------------------------------------------------------------------------

/** The skins and identity files the file stand in serves. */
const FILE_MODELS = {
  'Harmony 350': { skin: 104 },
  'Harmony 300': { skin: 79 },
} as const;

/** The check of a Harmony 300 or 350 adopted off a stand in, whose file and unit are then as the case says. */
async function checkFile(
  model: keyof typeof FILE_MODELS,
  holds: 'backup' | 'other' | 'partial',
  onCable = 1,
): Promise<{ readonly held: RecordHeld; readonly sent: readonly string[] }> {

  const document = emptySetup({ name: model });
  const build = (builtAt: string): Uint8Array => {

    const built = buildFromRecipe(document, { builtAt });

    if (built.kind !== 'configuration') throw new Error('no configuration was built');

    return built.bytes;

  };
  const held = build(HELD_AT);
  const sysinfo = `arch 0x10\nskin 0x${FILE_MODELS[model].skin.toString(16)}\nfw_ver 1.4.0\nlink_packet_length 64\n`;
  const adopting = new FakeFileRemote({ sysinfo, guid: identityFor(1), usercfg: held });
  const record = readAdoptionRecord(JSON.parse(JSON.stringify(await adoptFileBasedRemote(guardFileProtocol(adopting)))));
  const usercfg = holds === 'other' ? build(BUILT_AT) : holds === 'partial' ? held.subarray(0, 200) : held;
  const remote = new FakeFileRemote({ sysinfo, guid: identityFor(onCable), usercfg });
  const found: FoundRemote = {
    vendorId: 0x046d,
    productId: 0xc129,
    path: undefined,
    product: 'Harmony Remote',
    manufacturer: 'Logitech',
    release: 0x1078,
  };
  const answer = await holdsWhatItsRecordSays({
    kind: 'attached',
    found,
    openFile: async () => guardFileProtocol(remote),
  }, record);

  // The service and command of every report sent, as the file sync's tests name them.
  const sent = remote.sent.map((report) => [...report.subarray(0, 2)].map((b) => b.toString(16).padStart(2, '0')).join(' '));

  return { held: answer, sent };

}

test('a Harmony 300 or 350 holds what its record says, differs on another configuration, is unfinished on a file that is not whole, and is not the unit on another', async () => {
  for (const model of ['Harmony 350', 'Harmony 300'] as const) {
    const left = await checkFile(model, 'backup');
    assert.equal(left.held.answer, 'holds', `${model}: ${left.held.message}`);
    // The open, the read, the close and the ping: the file protocol's reads, and nothing that writes, resets or reboots.
    assert.ok(left.sent.length > 0 && left.sent.every((r) => ['ff 00', 'ff 01', 'ff 04', 'ff 07'].includes(r)), left.sent.join(', '));
    const other = await checkFile(model, 'other');
    assert.equal(other.held.answer, 'differs', model);
    assert.match(other.held.message, /its configuration file is not the record's/);
    const partial = await checkFile(model, 'partial');
    assert.equal(partial.held.answer, 'unfinished', model);
    const unit = await checkFile(model, 'backup', 2);
    assert.equal(unit.held.answer, 'not-the-unit', model);
  }
});

// ---------------------------------------------------------------------------------------------------
// A Harmony Touch
// ---------------------------------------------------------------------------------------------------

/** Every check that reaches the pretend Touch, in one child with the two request switches. */
const touch = runChainsCommitted([
  // 0: adopted and checked; 1: adopted, synced through the record, and checked through the record the sync returned.
  [{ action: 'adopt' }, { action: 'check' }],
  [{ action: 'adopt' }, { action: 'sync' }, { action: 'check' }],
  // 2: another computer left the activities under another tag; 3: the remote provisioned on another account.
  [{ action: 'adopt' }, { action: 'check', retagged: 'ActivityList' }],
  [{ action: 'adopt' }, { action: 'check', otherAccount: true }],
  // 4: another Touch on the cable; 5: a read back its adoption left queued.
  [{ action: 'adopt' }, { action: 'check', serial: '20000101000000-434343' }],
  [{ action: 'adopt', readBackStops: 'DeviceList' }, { action: 'check' }],
]);

/** The check step of a chain, the last. */
const checkOf = (chain: number): StepRun => touch[chain]!.at(-1)!;

test('a Harmony Touch holds what its record says after its adoption and after a sync through it, asking getconfighash and the provisioning read and nothing else', () => {
  for (const chain of [0, 1]) {
    const run = checkOf(chain);
    assert.equal(run.held?.answer, 'holds', run.held?.message ?? run.error?.message);
    // What was written into the request channel, the announcements aside: the two reads of the read tier.
    assert.deepEqual(run.written.filter((line) => line.startsWith('vnd.')), [
      'vnd.logitech.harmony/vnd.logitech.harmony.engine?getconfighash',
      'vnd.logitech.setup/vnd.logitech.account?getprovisioninfo',
    ]);
    assert.deepEqual(run.answers, []);
  }
  // The record the sync returned states the tags it wrote, which are not the adoption's.
  assert.notDeepEqual(checkOf(1).tags, FIRST_TAGS);
});

test('a Harmony Touch differs on a tag another computer left and on another account, and is not the unit on another serial', () => {
  const retagged = checkOf(2);
  assert.equal(retagged.held?.answer, 'differs', retagged.error?.message);
  assert.match(retagged.held?.message ?? '', /tags it reports .* are not the record's/);
  const account = checkOf(3);
  assert.equal(account.held?.answer, 'differs', account.error?.message);
  assert.match(account.held?.message ?? '', /provisioned on another account/);
  const other = checkOf(4);
  assert.equal(other.held?.answer, 'not-the-unit', other.error?.message);
  // Another serial is told before the session opens, so nothing is written into the request channel.
  assert.deepEqual(other.written.filter((line) => line.startsWith('vnd.')), []);
});

test('a Harmony Touch whose adoption left a read back queued is unfinished, told before anything is opened', () => {
  const queued = checkOf(5);
  assert.equal(queued.held?.answer, 'unfinished', queued.error?.message);
  assert.match(queued.held?.message ?? '', /read back of DeviceList its adoption began is still queued/);
  assert.equal(queued.opened, 0);
});

test('without the switches its request rail needs a Harmony Touch is refused before anything is opened', async () => {
  assert.equal(process.env['HARMONY_TOUCH_REQUESTS'], undefined);
  const record = touch[0]![0]!.record!;
  let opened = 0;
  const found: FoundRemote = {
    vendorId: 0x046d,
    productId: 0xc12b,
    path: undefined,
    product: 'Harmony Remote',
    manufacturer: 'Logitech',
    release: 0x1099,
  };
  await assert.rejects(holdsWhatItsRecordSays({
    kind: 'attached',
    found,
    openFile: async () => {
      opened += 1;
      throw new Error('opened');
    },
  }, record), RailError);
  assert.equal(opened, 0);
});

// ---------------------------------------------------------------------------------------------------
// A pretend remote
// ---------------------------------------------------------------------------------------------------

test('a pretend remote answers by the same reads over what it holds: holds once adopted, differs where told to or once another document was synced to it, and another model or unit is not the unit', async () => {

  const one = { name: 'Harmony One', skin: 54 } as const;
  const h350 = { name: 'Harmony 350' } as const;
  const touchModel = { name: 'Harmony Touch' } as const;

  // Each adopted as an application adopts it, through the readers a pretend remote gives.
  const pretendOne = pretendRemote({ model: one, holds: recipe.create(one), identity: identityFor(1) });
  const { reader, profile } = pretendReader(pretendOne);
  const oneRecord = await adoptRemote(reader, profile);
  const pretend350 = pretendRemote({ model: h350, holds: recipe.create(h350), identity: identityFor(3) });
  const fileRecord = await adoptFileBasedRemote(pretendFileReader(pretend350));
  const pretendTouch = pretendRemote({ model: touchModel, identity: identityFor(4) });
  const touchRecord = (await adoptTouch(pretendTouch)).record!;

  for (const [name, remote, record] of [
    ['Harmony One', pretendOne, oneRecord],
    ['Harmony 350', pretend350, fileRecord],
    ['Harmony Touch', pretendTouch, touchRecord],
  ] as const) {
    assert.equal((await holdsWhatItsRecordSays(remote, record)).answer, 'holds', name);
  }

  // Told it differs, on the same configuration, and another unit or another model on the same record.
  const toldOne = pretendRemote({ model: one, holds: recipe.create(one), identity: identityFor(1), differs: true });
  assert.equal((await holdsWhatItsRecordSays(toldOne, oneRecord)).answer, 'differs');
  const otherOne = pretendRemote({ model: one, holds: recipe.create(one), identity: identityFor(2) });
  assert.equal((await holdsWhatItsRecordSays(otherOne, oneRecord)).answer, 'not-the-unit');
  const a650 = pretendRemote({ model: { name: 'Harmony 650' }, identity: identityFor(1) });
  assert.equal((await holdsWhatItsRecordSays(a650, oneRecord)).answer, 'not-the-unit');
  const otherTouch = pretendRemote({ model: touchModel, identity: identityFor(5) });
  assert.equal((await holdsWhatItsRecordSays(otherTouch, touchRecord)).answer, 'not-the-unit');
  const unfinished = await holdsWhatItsRecordSays(pretendOne, { ...oneRecord, builtAt: BUILT_AT });
  assert.equal(unfinished.answer, 'unfinished');

  // A committed sync of another document, through no record, and each remote holds something else than its record:
  // the same empty setup built at another moment, and for the Touch its reference setup, which carries its devices.
  const touchSetup = new URL('../../../config/test/references/touch-test.json', import.meta.url);

  for (const [name, remote, record, document] of [
    ['Harmony One', pretendOne, oneRecord, recipe.create(one)],
    ['Harmony 350', pretend350, fileRecord, recipe.create(h350)],
    ['Harmony Touch', pretendTouch, touchRecord, recipe.open(JSON.parse(readFileSync(touchSetup, 'utf8')))],
  ] as const) {

    const outcome = await syncDocument({
      document,
      remote,
      sources: {
        builtAt: BUILT_AT,
        // The made up account's type is wider than the build's, as every test that hands it on says.
        account: ACCOUNT as never,
      },
      commit: true,
      onEvent: () => undefined,
      journal: () => undefined,
    });

    assert.equal(outcome.result, 'written', `${name}: ${outcome.message}`);
    assert.equal((await holdsWhatItsRecordSays(remote, record)).answer, 'differs', name);
  }

});

/** A Harmony One's record, adopted off a stand in holding its empty setup. */
async function adoptedOneRecord(): Promise<AdoptionRecord> {

  const on = SYNC_MODELS['Harmony One'];
  const base = CONFIG_REGION_BASE[on.architecture]!;
  const built = buildFromRecipe(emptySetup(on.model), { builtAt: HELD_AT, skin: on.model.skin });

  if (built.kind !== 'configuration') throw new Error('no configuration was built');

  const flash = new Uint8Array(NOMINAL_FLASH_SIZE[on.architecture]!).fill(0x3c);
  flash.set(built.bytes, base);

  const fake = new FakeClassicRemote({
    architecture: on.architecture,
    firmware: on.firmware,
    flash,
    flashId: on.flash,
    identity: identityFor(1),
    skin: on.model.skin,
  });

  return readAdoptionRecord(JSON.parse(JSON.stringify(await adoptRemote(fake, profileFor(on.product)))));

}
