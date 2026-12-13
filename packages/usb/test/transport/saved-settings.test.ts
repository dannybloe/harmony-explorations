/**
 * **What a Harmony 600, 650, 665 or 700 saved of its own settings**, `readSavedSettings`, against a pretend remote that
 * answers its version, its identity and a settings store built as the firmware appends, `predictStoreAfter`'s shape.
 *
 * What the read has to hold, each a test below:
 *
 * * **every saved delay comes back per device key, in the shape of the build the remote runs**: six slots a table on
 *   0.2 and eight on 0.4, 0.5 and 2.8, the latest record of a setting winning and a slot emptied by a clear gone;
 * * **setting `0x80`'s bit 0 says whether the checksum is checked**, on the builds whose validator was read alone, an
 *   absent setting asking for it; every other setting comes back as it is, and the store's room is counted;
 * * **an adoption record's identity holds the read to its unit**, refused before the store is read, and an identity of
 *   filler is refused before the remote is asked anything;
 * * **a remote of another platform, one in safe mode, a build whose tables nobody read and a store whose block in use
 *   cannot be told are refused**, the first three before the store is read;
 * * **nothing but the three reads is asked**, since the reader has no other method.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { SavedSettingsRefusal, readSavedSettings, type SavedSettingsReader } from '../../src/index.ts';
import {
  ACTIVE_BLOCK_HEADER,
  IDENTITY_BYTES,
  IDENTITY_FIELDS,
  STORE_BLOCK_BYTES,
  encodeVersionBlock,
} from '../../src/internal.ts';

/** An identity block in a remote's shape: `0xEE` where the serial field is and two GUIDs that tell units apart. */
function identityFor(seed: number): Uint8Array {

  const block = new Uint8Array(IDENTITY_BYTES).fill(0);

  block.fill(0xee, IDENTITY_FIELDS.serial, IDENTITY_FIELDS.guidA);
  for (let i = 0; i < 0x20; i += 1) block[IDENTITY_FIELDS.guidA + i] = (seed * 31 + i * 7 + 1) & 0xff;

  return block;

}

/** A store of two blocks, block 0 in use holding `records` in order, block 1 erased. */
function storeOf(records: readonly (readonly [number, number])[]): Uint8Array {

  const store = new Uint8Array(2 * STORE_BLOCK_BYTES).fill(0xff);
  let at = 4;

  store.set(ACTIVE_BLOCK_HEADER, 0);

  for (const [setting, value] of records) {
    store[at] = setting;
    store[at + 1] = value;
    at += 2;
  }

  return store;

}

/** The four records a slot is saved with, key and value high byte first, from its first setting. */
function slot(first: number, key: number, tenths: number): [number, number][] {
  return [
    [first, key >> 8],
    [first + 1, key & 0xff],
    [first + 2, tenths >> 8],
    [first + 3, tenths & 0xff],
  ];
}

/** What a pretend remote is, and what it was asked. */
interface Pretend {
  readonly reader: SavedSettingsReader;
  readonly calls: string[];
}

/** A pretend remote of the platform: a 700 on 2.8 of unit 1 holding `store`, unless told otherwise. */
function pretend(
  store: Uint8Array,
  remote: { firmware?: number; architecture?: number; softwareType?: number; unit?: number } = {},
): Pretend {

  const calls: string[] = [];

  const reader: SavedSettingsReader = {
    async getVersion() {
      calls.push('getVersion');

      return encodeVersionBlock({
        firmware: remote.firmware ?? 0x28,
        flash: [0x15, 0x1c],
        architecture: remote.architecture ?? 14,
        softwareType: remote.softwareType ?? 0,
        skin: 66,
      });
    },
    async readUnitIdentity() {
      calls.push('readUnitIdentity');
      return identityFor(remote.unit ?? 1);
    },
    async readSettingsStore() {
      calls.push('readSettingsStore');
      return store.slice();
    },
  };

  return { reader, calls };

}

/** The refusal a read ends in, with what the pretend remote was asked by then. */
async function refused(one: Pretend, identity?: Uint8Array): Promise<{ message: string; calls: string[] }> {

  try {
    await readSavedSettings(one.reader, identity === undefined ? {} : { identity });
  } catch (error) {
    assert.ok(error instanceof SavedSettingsRefusal, String(error));

    return { message: error.message, calls: one.calls };
  }

  assert.fail('the read was not refused');

}

test('every saved delay comes back per device key on 2.8, the latest record winning, with the store\'s room', async () => {

  // Two power on delays and one between devices; the first device's power on delay saved twice, the later one kept.
  const store = storeOf([
    [0x80, 0xfe],
    ...slot(0x00, 10001, 30),
    ...slot(0x0c, 10004, 25),
    ...slot(0x24, 10002, 10),
    [0x03, 60],
  ]);
  const one = pretend(store);
  const saved = await readSavedSettings(one.reader);

  assert.equal(saved.firmware, '2.8');
  assert.equal(saved.skin, 66);
  assert.deepEqual(saved.delays, [
    {
      key: 10001,
      delay: 'power on',
      tenths: 60,
      slot: 0,
    },
    {
      key: 10004,
      delay: 'power on',
      tenths: 25,
      slot: 3,
    },
    {
      key: 10002,
      delay: 'inter device',
      tenths: 10,
      slot: 1,
    },
  ]);
  assert.equal(saved.checksumAtStart, false);
  assert.deepEqual(saved.others, []);
  assert.equal(saved.records, 14);
  assert.equal(saved.freeRecords, 510 - 14);
  assert.deepEqual(one.calls, ['getVersion', 'readSettingsStore']);

});

test('on a 0.2 build the tables are six slots each, so setting 0x18 is the first delay between devices', async () => {

  const store = storeOf([...slot(0x18, 2, 5), ...slot(0x00, 2, 50)]);
  const saved = await readSavedSettings(pretend(store, { firmware: 0x02 }).reader);

  assert.deepEqual(saved.delays.map((one) => `${one.delay} ${one.slot} ${one.key} ${one.tenths}`), [
    'power on 0 2 50',
    'inter device 0 2 5',
  ]);
  // No setting 0x80 in the store asks for the checksum, as an erased setting reads.
  assert.equal(saved.checksumAtStart, true);

});

test('a slot a clear emptied, its key\'s high byte erased, is no saved delay', async () => {

  const store = storeOf([...slot(0x00, 10001, 30), [0x00, 0xff], [0x01, 0xff], [0x02, 0xff], [0x03, 0xff]]);
  const saved = await readSavedSettings(pretend(store).reader);

  assert.deepEqual(saved.delays, []);
  assert.equal(saved.records, 8);

});

test('every other setting comes back as it is, and setting 0x80 is said only where its gate was read', async () => {

  const store = storeOf([[0x80, 0xf9], [0x90, 0x12], [0x41, 0x07]]);
  const on28 = await readSavedSettings(pretend(store).reader);
  const on05 = await readSavedSettings(pretend(store, { firmware: 0x05 }).reader);

  // 0x41 is past 2.8's tables, which end at 0x3F, so it is a setting of its own.
  assert.deepEqual(on28.others, [{ setting: 0x41, value: 0x07 }, { setting: 0x90, value: 0x12 }]);
  assert.equal(on28.checksumAtStart, true);
  assert.equal(on05.checksumAtStart, undefined);

});

test('an adoption record\'s identity holds the read to its unit, refused before the store is read', async () => {

  const same = pretend(storeOf([...slot(0x00, 3, 40)]));
  const saved = await readSavedSettings(same.reader, { identity: identityFor(1) });

  assert.equal(saved.delays.length, 1);
  assert.deepEqual(same.calls, ['getVersion', 'readUnitIdentity', 'readSettingsStore']);

  const other = await refused(pretend(storeOf([]), { unit: 2 }), identityFor(1));

  assert.match(other.message, /^the remote on the cable is not the unit the read is for/);
  assert.deepEqual(other.calls, ['getVersion', 'readUnitIdentity']);

});

test('an identity of filler is refused before the remote is asked anything', async () => {

  const filler = new Uint8Array(IDENTITY_BYTES).fill(0xee);
  const run = await refused(pretend(storeOf([])), filler);

  assert.match(run.message, /^the identity given carries no per unit value/);
  assert.deepEqual(run.calls, []);

});

test('another platform, safe mode and a build whose tables nobody read are refused before the store is read', async () => {

  const one = await refused(pretend(storeOf([]), { architecture: 12, firmware: 0x34 }));
  const safe = await refused(pretend(storeOf([]), { softwareType: 4 }));
  // The Harmony 700's 2.5, whose table picker is not read.
  const unread = await refused(pretend(storeOf([]), { firmware: 0x25 }));

  assert.match(one.message, /^the remote reports architecture 12, which keeps no settings store/);
  assert.match(safe.message, /^the remote is in safe mode/);
  assert.match(unread.message, /^the saved delays' tables are read on firmware/);

  for (const run of [one, safe, unread]) assert.deepEqual(run.calls, ['getVersion']);

});

test('a store whose two blocks both carry a header is refused, since the block in use cannot be told', async () => {

  const store = storeOf([]);
  store.set(ACTIVE_BLOCK_HEADER, STORE_BLOCK_BYTES);

  const run = await refused(pretend(store));

  assert.match(run.message, /^the store cannot be read: 2 of the store's two blocks carry a header/);

});
