/**
 * The two members of `HarmonyRemote` that change a Harmony 600, 650, 665 or 700 outside its configuration, run
 * whole against a pretend remote: `requestFirmwareReinstall` and `writeSettings`.
 *
 * An application reaches the first when it repairs a remote stuck in safe mode: the remote is asked to install the
 * firmware image already waiting in its own external flash, and restarted so that it does. It reaches the second
 * when it clears a delay the remote saved for itself. Each has a rail, and the rail's every condition is tested
 * where it is defined; what was not run is **the method around the rail**: that everything the rail judges is read
 * off the remote first, that nothing which changes the remote is sent when the rail refuses, the reports that go
 * out when it passes, in their order, and what the method does when the remote answers wrongly in the middle.
 *
 * **What the sequences are held to.** A reinstall is Logitech's own end of a firmware install for these models:
 * the status byte set to 2, `A3 06 00 02`, read back, `B2 06 00`, and the restart, `E1 02`,
 * `reference/architectures/harmony-600-650-700/firmware.md`. Before them the method reads the version block, the
 * identity block and the whole of the staged image, 89088 bytes in three reads, since a read's count is sixteen
 * bits. A settings write is one `14 B3 00 setting value` per record between two reads of the store,
 * `reference/architectures/harmony-600-650-700/usb.md`. The pretend remote appends a record the way the firmware
 * does, written out in `simulated-remote.ts` and not taken from the library, so the store the method returns is
 * held to the library's own prediction from the other side.
 *
 * **Every run is a process of its own**, `remote-writes-run.ts`, because the rails read their flags when they
 * load: the child gets the flags its case names and no other `HARMONY_*` variable of this process, this process
 * sets none, and the child is handed the pretend remote alone and refuses to load `node-hid`.
 */
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

import { clearSlotWrites, delayTablesOf, predictStoreAfter } from '../../src/internal.ts';

import type { WriteRun, WriteScenario } from './remote-writes-run.ts';

const RUNNER = fileURLToPath(new URL('./remote-writes-run.ts', import.meta.url));

/** One run in a child whose environment holds exactly these switches and none of this process's. */
function run(flags: Readonly<Record<string, string>>, scenario: WriteScenario): WriteRun {

  const kept = Object.entries(process.env).filter((entry) => !entry[0].startsWith('HARMONY_'));

  const out = execFileSync(process.execPath, [RUNNER], {
    input: JSON.stringify(scenario),
    env: {
      ...Object.fromEntries(kept),
      ...flags,
    },
    encoding: 'utf8',
  });

  return JSON.parse(out) as WriteRun;

}

const bytesOf = (hex: string): Uint8Array => Uint8Array.from(Buffer.from(hex, 'hex'));

const REINSTALL_FLAGS = {
  HARMONY_ENABLE_WRITES: '1',
  HARMONY_FIRMWARE_REINSTALL: '1',
};
const SETTINGS_FLAGS = {
  HARMONY_ENABLE_WRITES: '1',
  HARMONY_SETTINGS_WRITE: '1',
};

/** What a reinstall reads before its rail is asked: the version, the identity block, the staged image whole. */
const REINSTALL_READS = [
  'version',
  'read 0xfff400 64',
  'read 0x0 32768',
  'read 0x8000 32768',
  'read 0x10000 23552',
];

/** What a settings write reads before its rail is asked: the version, the identity block, the store. */
const SETTINGS_READS = [
  'version',
  'read 0xfff400 64',
  'read 0xffec00 2048',
];

/** A saved power on delay in the third slot of a 0.2 build's table: key `0x0E10`, twenty tenths of a second. */
const SAVED: readonly (readonly [number, number])[] = [[0x08, 0x0e], [0x09, 0x10], [0x0a, 0x00], [0x0b, 0x14]];

/** The four writes that empty that slot, as the library builds them: each of its settings back to `0xFF`. */
const CLEAR = clearSlotWrites(delayTablesOf(14, '0.2'), 'power on', 2);

test('a reinstall from safe mode reads the version, the unit and the staged image, sets the status to 2, reads it back and restarts', () => {

  const safeMode = run(REINSTALL_FLAGS, { method: 'reinstall', softwareType: 4 });

  assert.equal(safeMode.outcome, 'done');
  assert.deepEqual(safeMode.log, [
    ...REINSTALL_READS,
    'write misc 0x6 0x0 0x2',
    'read misc 0x6 0x0',
    'escape 0x2',
  ]);

  // The three reports that act, as bytes: the status write, its read back and the restart.
  assert.deepEqual(
    safeMode.reports.slice(-3).map((report) => report.slice(0, 8)),
    ['a3060002', 'b2060000', 'e1020000'],
  );
  assert.equal(safeMode.reports.length, 8);
  assert.equal(safeMode.status, 2, 'the remote is left told to install');

});

test('a reinstall from the application is requested on 2.8 and refused on 2.3, whose status byte handler nobody read', () => {

  const read = run(REINSTALL_FLAGS, { method: 'reinstall', firmware: 0x28 });

  assert.equal(read.outcome, 'done');
  assert.deepEqual(read.log.slice(-3), ['write misc 0x6 0x0 0x2', 'read misc 0x6 0x0', 'escape 0x2']);

  const unread = run(REINSTALL_FLAGS, { method: 'reinstall', firmware: 0x23 });

  assert.match(unread.outcome, /^threw: .*application builds 2\.5, 2\.8, 0\.5 only/);
  assert.equal(unread.rail, true, 'a RailError, by its class');
  assert.deepEqual(unread.log, REINSTALL_READS);
  assert.equal(unread.status, 0);

});

test('a refused reinstall sends reads and nothing else: no flag, one flag of the two, another unit, another architecture, an image that does not verify', () => {

  const safeMode = { method: 'reinstall', softwareType: 4 } as const;

  const cases: readonly (readonly [string, Readonly<Record<string, string>>, WriteScenario, RegExp])[] = [
    ['no flag', {}, safeMode, /^threw: writing is disabled: this build is read only/],
    ['the door alone', { HARMONY_FIRMWARE_REINSTALL: '1' }, safeMode, /^threw: writing is disabled: this build is read only/],
    ['writes alone', { HARMONY_ENABLE_WRITES: '1' }, safeMode, /^threw: a firmware reinstall needs HARMONY_FIRMWARE_REINSTALL=1/],
    ['another unit', REINSTALL_FLAGS, { ...safeMode, onCable: 2 }, /^threw: the remote on the cable is not the unit/],
    ['a Harmony 525', REINSTALL_FLAGS, { ...safeMode, architecture: 9 }, /^threw: architecture 9 has no staging region read from its firmware/],
    ['a broken image', REINSTALL_FLAGS, { ...safeMode, stagedBroken: true }, /^threw: the image staged in external flash does not verify/],
  ];

  for (const [name, flags, scenario, refusal] of cases) {
    const refused = run(flags, scenario);

    assert.match(refused.outcome, refusal, name);
    assert.equal(refused.rail, true, `${name}: a RailError, by its class`);

    // Everything the rail judged was read off the remote, and that is all the remote saw. A Harmony 525 has no staged
    // copy to read, so it is refused after its version and its identity, read from its EEPROM.
    assert.deepEqual(refused.log, name === 'a Harmony 525' ? ['version', 'read 0x200010 64'] : REINSTALL_READS, name);
    assert.equal(refused.status, 0, name);
  }

});

test('a reinstall does not restart a remote whose status byte does not read back 2, nor one that acknowledges the write as another command', () => {

  // The remote took the write and still holds 0: restarting it would install nothing, or something else.
  const kept = run(REINSTALL_FLAGS, { method: 'reinstall', softwareType: 4, statusKept: true });

  assert.equal(kept.outcome, 'threw: the update status reads back 0, not 2: not restarting');
  assert.equal(kept.rail, false, 'the remote\'s answer stops it, not a rail');
  assert.deepEqual(kept.log, [...REINSTALL_READS, 'write misc 0x6 0x0 0x2', 'read misc 0x6 0x0']);

  // An acknowledgement naming READ_FLASH is the end of some other transfer, not an answer to this write.
  const other = run(REINSTALL_FLAGS, { method: 'reinstall', softwareType: 4, statusAcknowledgedAs: 0x50 });

  assert.equal(other.outcome, 'threw: the update status write was not acknowledged as WRITE_MISC');
  assert.equal(other.rail, false, 'the remote\'s answer stops it, not a rail');
  assert.deepEqual(other.log, [...REINSTALL_READS, 'write misc 0x6 0x0 0x2']);

});

test('a settings write that clears a saved delay reads the store, sends one report per record and reads the store again, as the prediction says', () => {

  const cleared = run(SETTINGS_FLAGS, { method: 'settings', records: SAVED, writes: CLEAR });

  assert.equal(cleared.outcome, 'done');
  assert.deepEqual(cleared.log, [
    ...SETTINGS_READS,
    'setting 0x8 = 0xff',
    'setting 0x9 = 0xff',
    'setting 0xa = 0xff',
    'setting 0xb = 0xff',
    'read 0xffec00 2048',
  ]);

  // Each write as bytes: 14 B3 00, the setting and the value.
  assert.deepEqual(cleared.reports.slice(3, 7), ['14b30008ff00', '14b30009ff00', '14b3000aff00', '14b3000bff00']);

  const returned = cleared.returned!;
  const before = bytesOf(returned.before);
  const after = bytesOf(returned.after);

  // Before is the store as the remote held it: the header and the four records of the saved delay.
  assert.deepEqual([...before.subarray(0, 12)], [0xfc, 0xff, 0x00, 0x00, 0x08, 0x0e, 0x09, 0x10, 0x0a, 0x00, 0x0b, 0x14]);

  // After is what the remote holds now, four records further on, and it is what the library predicts from
  // before: two workings of the firmware's append, the pretend remote's and the library's, on one store.
  assert.equal(returned.after, cleared.storeNow);
  assert.deepEqual([...after.subarray(12, 20)], [0x08, 0xff, 0x09, 0xff, 0x0a, 0xff, 0x0b, 0xff]);
  assert.deepEqual([...after], [...predictStoreAfter(before, CLEAR).after]);
  assert.equal(after.filter((byte, at) => byte !== before[at]).length, 4, 'four setting bytes, each value 0xFF as erased');

  // Every reply is kept, seven bytes each, and none failed.
  assert.deepEqual(returned.replies, Array.from({ length: 4 }, () => 'f011b301010100'));
  assert.equal(returned.error, undefined);

});

test('a settings write on a Harmony 700 on 2.8 clears the eighth slot of its inter device table, settings 0x3C to 0x3F', () => {

  const writes = clearSlotWrites(delayTablesOf(14, '2.8'), 'inter device', 7);
  const records = [[0x3c, 0x0e], [0x3d, 0x26], [0x3e, 0x00], [0x3f, 0x0f]] as const;
  const cleared = run(SETTINGS_FLAGS, { method: 'settings', firmware: 0x28, records, writes });

  assert.equal(cleared.outcome, 'done');
  assert.deepEqual(cleared.log.slice(3, 7), [
    'setting 0x3c = 0xff',
    'setting 0x3d = 0xff',
    'setting 0x3e = 0xff',
    'setting 0x3f = 0xff',
  ]);
  assert.deepEqual([...bytesOf(cleared.returned!.after)], [...predictStoreAfter(bytesOf(cleared.returned!.before), writes).after]);

});

test('a settings write stops at the first reply that is not a success, keeps that reply, and still reads the store back', () => {

  const failed = run(SETTINGS_FLAGS, {
    method: 'settings',
    records: SAVED,
    writes: CLEAR,
    settingFails: { setting: 0x09, code: 7 },
  });

  assert.equal(failed.outcome, 'done', 'a failed write is reported, not thrown');
  assert.deepEqual(failed.log, [
    ...SETTINGS_READS,
    'setting 0x8 = 0xff',
    'setting 0x9 = 0xff',
    'read 0xffec00 2048',
  ]);

  const returned = failed.returned!;

  assert.deepEqual(returned.replies, ['f011b301010100', 'f011b304010107']);
  assert.match(returned.error!, /^setting 0x9: the settings write answered code 7, the bytes read back differ from the bytes written/);

  // What landed is the first record alone, and the caller is shown it.
  assert.equal(returned.after, failed.storeNow);
  assert.deepEqual([...bytesOf(returned.after).subarray(12, 16)], [0x08, 0xff, 0xff, 0xff]);

});

test('a refused settings write sends reads and nothing else: no flag, one flag of the two, another unit, a Harmony One, a build nobody read, a setting outside the tables', () => {

  const clear = { method: 'settings', records: SAVED, writes: CLEAR } as const;

  const cases: readonly (readonly [string, Readonly<Record<string, string>>, WriteScenario, RegExp])[] = [
    ['no flag', {}, clear, /^threw: writing is disabled: this build is read only/],
    ['the door alone', { HARMONY_SETTINGS_WRITE: '1' }, clear, /^threw: writing is disabled: this build is read only/],
    ['writes alone', { HARMONY_ENABLE_WRITES: '1' }, clear, /^threw: a settings write needs HARMONY_SETTINGS_WRITE=1/],
    ['another unit', SETTINGS_FLAGS, { ...clear, onCable: 2 }, /^threw: the remote on the cable is not the unit/],
    ['a Harmony One', SETTINGS_FLAGS, { ...clear, architecture: 12 }, /^threw: architecture 12 has no settings store this may write/],
    ['running 2.5', SETTINGS_FLAGS, { ...clear, firmware: 0x25 }, /^threw: the remote runs firmware 2\.5, and the settings write is read on/],
    ['setting 0x80', SETTINGS_FLAGS, { ...clear, writes: [{ setting: 0x80, value: 0 }] }, /^threw: setting 0x80 is not a delay setting/],
    ['no writes', SETTINGS_FLAGS, { ...clear, writes: [] }, /^threw: a settings write takes one to eight records, and this is 0/],
  ];

  for (const [name, flags, scenario, refusal] of cases) {
    const refused = run(flags, scenario);

    assert.match(refused.outcome, refusal, name);
    assert.equal(refused.rail, true, `${name}: a RailError, by its class`);
    assert.deepEqual(refused.log, SETTINGS_READS, name);
    assert.equal(refused.returned, undefined, name);

    // The store is as it was: the header and the saved delay's four records, and erased from there on.
    const store = bytesOf(refused.storeNow);

    assert.deepEqual([...store.subarray(4, 12)], SAVED.flat(), name);
    assert.equal(store.subarray(12).every((byte) => byte === 0xff), true, name);
  }

});
