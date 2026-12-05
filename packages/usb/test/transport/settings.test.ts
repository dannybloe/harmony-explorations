/**
 * The settings store over USB and in a lab dump, sections 303 and 304.
 *
 * The read and the write were both sent to the Harmony 600, sections 304 and 305. The
 * scripted tests pin what this library sends and what it accepts, the lab tests pin the reader that a
 * read over USB is compared against and the prediction a write's read back is compared against, and
 * the subprocess tests pin the write's rail with its two flags on.
 *
 * **The saved delays' tables are the firmware build's.** The table picker of each build loads the
 * tables' bounds as literals: the Harmony 600's and 650's 0.2 builds at `0xDDD4` load 24 as the inter
 * device table's first setting, 20 as the power on table's last slot and 44 as the inter device table's
 * last, so six slots a table from `0x00` and `0x18`; the Harmony 650's 0.4 at `0x10374`, the Harmony
 * 665's 0.5 at `0x1058A` and the Harmony 700's 2.8 at `0x1192C` load 32, 28 and 60, eight a table from
 * `0x00` and `0x20`, in routines otherwise the same instruction for instruction but for their RAM banks;
 * the keyed write walks a table's slots from its first to its last. A reader with one shape for every
 * build reports a 2.8 remote's seventh power on slot as an inter device delay and misses its inter
 * device table whole, so the reader takes the build's tables and refuses a build nobody read.
 *
 * **The settings write's rail takes the build's tables too.** On the Harmony 650's 0.4, the Harmony 665's 0.5
 * and the Harmony 700's 2.8 the write's path is the 0.2 builds' with its data moved, read in
 * `tests/harmony_600_650_700/test_arch14_write_target.py`, so the rail names those builds beside 0.2, and a
 * write may name the first five slots of each of a 0.2 build's two tables, the slots section 303 read the
 * meaning of, and all eight of each of a later build's, `SETTINGS_WRITE_SLOTS`. Setting `0x20` is a 0.2
 * build's third inter device slot and a later build's first, so the set is judged in the build's shape, and a
 * setting past a build's tables is refused on every build.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { require_, skipUnless } from '@freeharmony-sdk/lab';
import { HarmonyRemote, delaySlots, delayTablesOf, latestSettings } from '../../src/index.ts';
import {
  delaySettingsOf,
  isReadOnlyReport,
  ACTIVE_BLOCK_HEADER,
  STORE_BLOCK_BYTES,
  STORE_OFFSET_IN_PAGE,
  clearSlotWrites,
  decodeSettingsWriteReply,
  predictStoreAfter,
  settingsReadRequest,
} from '../../src/internal.ts';
import { settingsWriteRequest } from '../../src/writes.ts';
import { SETTINGS_WRITE_READ_ON, SETTINGS_WRITE_SLOTS } from '../../src/rails.ts';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import type { Transport } from '../../src/transport.ts';

function scripted(replies: Uint8Array[]) {
  const written: Uint8Array[] = [];
  const queue = [...replies];
  const transport: Transport = {
    async write(report) { written.push(new Uint8Array(report)); },
    async read() { return queue.shift(); },
    async close() {},
  };
  return { transport, written };
}

function report(...bytes: number[]): Uint8Array {
  const out = new Uint8Array(64);
  out.set(bytes);
  return out;
}

/** The 0.2 builds' tables and those of 0.4, 0.5 and 2.8, as a remote's version block names the build. */
const SIX = delayTablesOf(14, '0.2');
const EIGHT = delayTablesOf(14, '2.8');

/**
 * A store as a remote keeps it: block 0 with the active header and `records` appended, setting then
 * value, block 1 erased.
 */
function storeOf(records: readonly (readonly [number, number])[]): Uint8Array {

  const store = new Uint8Array(2 * STORE_BLOCK_BYTES).fill(0xff);
  store.set(ACTIVE_BLOCK_HEADER, 0);
  records.forEach(([setting, value], i) => store.set([setting, value], 4 + 2 * i));

  return store;

}

/** The four records a save of `key` and `value` into the slot whose first setting is `first` appends. */
function saved(
  first: number,
  key: number,
  value: number,
): [number, number][] {

  return [[first, key >> 8], [first + 1, key & 0xff], [first + 2, value >> 8], [first + 3, value & 0xff]];

}

test('the saved delays\' tables are six slots from 0x00 and 0x18 on 0.2, and eight from 0x00 and 0x20 on 0.4, 0.5 and 2.8', () => {
  assert.deepEqual(SIX, { powerOn: 0x00, interDevice: 0x18, slots: 6 });
  for (const build of ['0.4', '0.5', '2.8']) {
    assert.deepEqual(delayTablesOf(14, build), { powerOn: 0x00, interDevice: 0x20, slots: 8 }, build);
  }
  const six = delaySettingsOf(SIX);
  assert.equal(six.length, 48);
  assert.deepEqual([six[0], six[23], six[24], six[47]], [0x00, 0x17, 0x18, 0x2f]);
  const eight = delaySettingsOf(EIGHT);
  assert.equal(eight.length, 64);
  assert.deepEqual([eight[0], eight[31], eight[32], eight[63]], [0x00, 0x1f, 0x20, 0x3f]);
});

test('a build or an architecture whose tables nobody read is refused rather than read in another build\'s shape', () => {
  // The Harmony 700's 2.5 runs a picker nobody read; 0.3 and an unknown build are no build read at all.
  for (const firmware of ['2.5', '0.3', undefined]) {
    assert.throws(() => delayTablesOf(14, firmware), /read on firmware 0\.2, 0\.4, 0\.5, 2\.8, and this remote runs/);
  }
  // A name an object carries from its prototype is not a build.
  assert.throws(() => delayTablesOf(14, 'toString'), /this remote runs toString/);
  for (const architecture of [9, 12, undefined]) {
    assert.throws(() => delayTablesOf(architecture, '0.2'), /keeps no settings store this reads/);
  }
});

test('a 0.2 store\'s sixth slot of each table is read, which five slots a table missed', () => {
  const store = storeOf([...saved(0x14, 0x0e10, 20), ...saved(0x2c, 0x0e11, 30)]);
  assert.deepEqual(delaySlots(latestSettings(store), SIX), [
    { table: 'power on', slot: 5, key: 0x0e10, value: 20 },
    { table: 'inter device', slot: 5, key: 0x0e11, value: 30 },
  ]);
});

test('a 0.4, 0.5 or 2.8 store\'s slots are read in eight a table, its inter device table from 0x20', () => {
  // A power on delay in the seventh slot sits at 0x18, where a 0.2 build's inter device table starts,
  // and inter device delays in the first and the eighth slot sit at 0x20 and 0x3C.
  const store = storeOf([...saved(0x18, 0x0e20, 40), ...saved(0x20, 0x0e21, 5), ...saved(0x3c, 0x0e22, 7)]);
  const expected = [
    { table: 'power on', slot: 6, key: 0x0e20, value: 40 },
    { table: 'inter device', slot: 0, key: 0x0e21, value: 5 },
    { table: 'inter device', slot: 7, key: 0x0e22, value: 7 },
  ];
  for (const build of ['0.4', '0.5', '2.8']) {
    assert.deepEqual(delaySlots(latestSettings(store), delayTablesOf(14, build)), expected, build);
  }
  // The same bytes in a 0.2 build's shape describe delays this remote does not hold, which is why the
  // shape is the build's.
  assert.deepEqual(delaySlots(latestSettings(store), SIX).map((s) => [s.table, s.slot]),
    [['inter device', 0], ['inter device', 2]]);
});

test('a slot is cleared in its build\'s table, and a write may name five slots of a 0.2 table and all eight of a later build\'s', () => {
  assert.deepEqual(clearSlotWrites(EIGHT, 'inter device', 7).map((w) => w.setting), [0x3c, 0x3d, 0x3e, 0x3f]);
  assert.deepEqual(clearSlotWrites(SIX, 'inter device', 5).map((w) => w.setting), [0x2c, 0x2d, 0x2e, 0x2f]);
  assert.throws(() => clearSlotWrites(SIX, 'power on', 6), /no delay slot 6/);
  assert.throws(() => clearSlotWrites(EIGHT, 'power on', 8), /no delay slot 8/);
  // The builds the rail names are the builds it names slots for, and each has tables this library reads.
  assert.deepEqual(SETTINGS_WRITE_READ_ON, { 14: ['0.2', '0.4', '0.5', '2.8'] });
  assert.deepEqual(Object.keys(SETTINGS_WRITE_SLOTS), ['14']);
  assert.deepEqual(Object.keys(SETTINGS_WRITE_SLOTS[14]!), SETTINGS_WRITE_READ_ON[14]);
  assert.deepEqual(SETTINGS_WRITE_SLOTS[14], { '0.2': 5, '0.4': 8, '0.5': 8, '2.8': 8 });
  for (const [build, slots] of Object.entries(SETTINGS_WRITE_SLOTS[14]!)) {
    assert.ok(slots <= delayTablesOf(14, build).slots, build);
  }
  // On 0.2 the first five slots of each table, and nothing of a sixth.
  const six = delaySettingsOf(SIX);
  const five = delaySettingsOf(SIX, 5);
  assert.equal(five.length, 40);
  assert.ok(five.every((s) => six.includes(s)));
  assert.deepEqual(six.filter((s) => !five.includes(s)), [0x14, 0x15, 0x16, 0x17, 0x2c, 0x2d, 0x2e, 0x2f]);
  // On a later build every setting of its tables, 0x00 to 0x3F, and a count past the tables is no count.
  assert.deepEqual(delaySettingsOf(EIGHT, 8), Array.from({ length: 64 }, (_, i) => i));
  assert.throws(() => delaySettingsOf(SIX, 7), /6 slots each, and 7 is not a count of them/);
  assert.throws(() => delaySettingsOf(EIGHT, -1), /8 slots each, and -1 is not a count of them/);
});

test('a settings read sends 0x13 0xB2 0x00 and the setting, and the transport classifies it as a read', () => {
  const request = settingsReadRequest(0x08);
  assert.deepEqual([...request.subarray(0, 5)], [0x13, 0xb2, 0x00, 0x08, 0x00]);
  assert.ok(isReadOnlyReport(request));
  // 0xFF and above are refused before sending: the remote answers a refused lookup with 0xFF, which
  // is also what an empty slot holds.
  assert.throws(() => settingsReadRequest(0xff), /outside/);
  assert.throws(() => settingsReadRequest(-1), /outside/);
});

test('the reply is taken from the seventh byte of an exact frame and anything else is an error', async () => {
  // The frame the Harmony 600 answered with for setting 0, with setting 8's value from the lab dump.
  const { transport, written } = scripted([report(0xf0, 0x11, 0xb2, 0x01, 0x01, 0x01, 0x0e)]);
  const remote = new HarmonyRemote(transport, { timeoutMs: 1, architecture: 14 });
  assert.equal(await remote.readSetting(0x08), 0x0e);
  assert.equal(written.length, 1);

  // A frame that differs anywhere is refused with its bytes, and so is the error status.
  for (const wrong of [
    report(0xf0, 0x11, 0xb3, 0x01, 0x01, 0x01, 0x0e),
    report(0xf0, 0x11, 0xb2, 0x01, 0x00, 0x01, 0x0e),
    report(0xf0, 0x0e),
    report(0x28, 0x02),
  ]) {
    const remote = new HarmonyRemote(scripted([wrong]).transport, { timeoutMs: 1, architecture: 14 });
    await assert.rejects(() => remote.readSetting(0x08), /setting 0x8: not a settings read reply/);
  }
  // A 4 in the fourth byte is what a command that clears the firmware's flag answers, a failed
  // settings write among them, so it is not a settings read reply.
  const other = new HarmonyRemote(scripted([report(0xf0, 0x11, 0xb2, 0x04, 0x01, 0x01, 0x0e)]).transport,
    { timeoutMs: 1, architecture: 14 });
  await assert.rejects(() => other.readSetting(0x08), /answers 4 where every read answers 1/);
});

test('a settings read is refused off arch 14 and on an unpinned remote, and sends nothing', async () => {
  for (const architecture of [9, 12, undefined]) {
    const { transport, written } = scripted([]);
    const remote = new HarmonyRemote(transport, architecture === undefined
      ? { timeoutMs: 1 } : { timeoutMs: 1, architecture });
    await assert.rejects(() => remote.readSetting(0x08), /arch 14 only/);
    assert.equal(written.length, 0);
  }
});

test('the Harmony 600\'s store in the lab holds the two saved delays section 303 found',
     skipUnless('h600_internal_ff_region'), () => {
  // The 600 runs a 0.2 build.
  const latest = latestSettings(require_('h600_internal_ff_region'));
  assert.deepEqual(delaySlots(latest, SIX), [
    { table: 'power on', slot: 2, key: 0x0edc, value: 10 },
    { table: 'inter device', slot: 2, key: 0x0e26, value: 15 },
  ]);
  // Every other delay setting is erased, the sixth slots' too, and setting 0x80's latest value is 0xFE,
  // section 282.
  const erased = delaySettingsOf(SIX).filter((s) => (latest.get(s) ?? 0xff) === 0xff);
  assert.equal(erased.length, 40);
  assert.equal(latest.get(0x80), 0xfe);
});

test('the Harmony 650\'s and 700\'s stores in the lab hold no saved delay',
     skipUnless('h650_page_ff', 'h700_28_internal_ff'), () => {
  // Each read in the shape of the build the unit ran: the bench 650's own 0.2, the 700's 2.8.
  for (const [name, build] of [['h650_page_ff', '0.2'], ['h700_28_internal_ff', '2.8']] as const) {
    const latest = latestSettings(require_(name));
    assert.deepEqual(delaySlots(latest, delayTablesOf(14, build)), [], name);
    assert.deepEqual([...latest.keys()], [0x80], name);
  }
});

test('the Harmony 665\'s store in the lab holds one saved inter device delay, in the first slot of its 0.5 build\'s table',
     skipUnless('h665_internal_ff', 'h665_internal_ff_2'), () => {
  for (const name of ['h665_internal_ff', 'h665_internal_ff_2']) {
    const latest = latestSettings(require_(name));
    assert.deepEqual([...latest.keys()].sort((a, b) => a - b), [0x20, 0x21, 0x22, 0x23, 0x80], name);
    assert.deepEqual(delaySlots(latest, delayTablesOf(14, '0.5')), [
      { table: 'inter device', slot: 0, key: 0x92fc, value: 5 },
    ], name);
    // Five slots a table from 0x18, the reading this replaced, put the same four settings in the third slot.
    assert.deepEqual(delaySlots(latest, SIX).map((s) => [s.table, s.slot]), [['inter device', 2]], name);
  }
});

test('a settings write sends 0x14 0xB3 0x00, the setting and the value, and the transport does not take it for a read', () => {
  const request = settingsWriteRequest(0x08, 0xff);
  assert.deepEqual([...request.subarray(0, 6)], [0x14, 0xb3, 0x00, 0x08, 0xff, 0x00]);
  assert.ok(!isReadOnlyReport(request));
  assert.throws(() => settingsWriteRequest(0xff, 0), /outside/);
  assert.throws(() => settingsWriteRequest(0x08, 0x100), /one byte/);
});

test('a settings write succeeds on status 1 with code 0, and every code the append returns otherwise is an error', () => {
  // The executor clears the firmware's flag only when the append returns nonzero, `0xCD24`, so a
  // success answers 1 and a failure 4, with the code in the seventh byte.
  decodeSettingsWriteReply(report(0xf0, 0x11, 0xb3, 0x01, 0x01, 0x01, 0x00));
  for (const [code, meaning] of [[4, /no free record/], [5, /0xFF or more/], [6, /neither block/], [7, /read back differ/]] as const) {
    assert.throws(() => decodeSettingsWriteReply(report(0xf0, 0x11, 0xb3, 0x04, 0x01, 0x01, code)), meaning);
  }
  assert.throws(() => decodeSettingsWriteReply(report(0xf0, 0x11, 0xb2, 0x01, 0x01, 0x01, 0x00)), /not a settings write reply/);
  assert.throws(() => decodeSettingsWriteReply(report(0xf0, 0x0e)), /not a settings write reply/);
});

test('clearing the Harmony 600\'s KPN slot appends four records at the first free one and leaves only the PS3\'s saved delay',
     skipUnless('h600_internal_ff_region'), () => {
  const store = require_('h600_internal_ff_region').subarray(STORE_OFFSET_IN_PAGE, STORE_OFFSET_IN_PAGE + 2 * STORE_BLOCK_BYTES);
  const writes = clearSlotWrites(SIX, 'power on', 2);
  assert.deepEqual(writes.map((w) => w.setting), [0x08, 0x09, 0x0a, 0x0b]);
  const { after, appended, freeBefore } = predictStoreAfter(store, writes);
  assert.equal(appended, 4);
  // 59 records from offset 4, so the first free one is at 0x7A and 451 remain.
  assert.equal(freeBefore, 451);
  const changed = [...after.keys()].filter((i) => after[i] !== store[i]);
  // Only the setting bytes change: each value is 0xFF, which an erased byte already holds.
  assert.deepEqual(changed, [0x7a, 0x7c, 0x7e, 0x80]);
  assert.deepEqual([...after.subarray(0x7a, 0x82)], [0x08, 0xff, 0x09, 0xff, 0x0a, 0xff, 0x0b, 0xff]);
  assert.deepEqual(delaySlots(latestSettings(after), SIX).map((s) => [s.table, s.key, s.value]),
    [['inter device', 0x0e26, 15]]);
  // Writing the values it already holds appends nothing, as the firmware's append returns 0 unwritten.
  assert.equal(predictStoreAfter(after, writes).appended, 0);
});

test('the prediction refuses a wrong header, a second live block, stray bytes, a write onto the last record and a wrong length', () => {
  const blank = () => {
    const store = new Uint8Array(2 * STORE_BLOCK_BYTES).fill(0xff);
    store.set(ACTIVE_BLOCK_HEADER, 0);
    return store;
  };
  const writes = clearSlotWrites(SIX, 'power on', 0);
  assert.equal(predictStoreAfter(blank(), writes).appended, 0);
  const one = [{ setting: 0x00, value: 0x01 }];
  assert.equal(predictStoreAfter(blank(), one).appended, 1);

  const header = blank(); header[0] = 0xfe;
  assert.throws(() => predictStoreAfter(header, one), /not the active header/);
  const second = blank(); second[STORE_BLOCK_BYTES + 10] = 0;
  assert.throws(() => predictStoreAfter(second, one), /block 1 is not erased/);
  const stray = blank(); stray[0x100] = 0;
  assert.throws(() => predictStoreAfter(stray, one), /bytes after its first free record/);
  // A block with one free record left: the write would land on the last record, which starts the copy.
  const full = blank(); full.fill(0x00, 4, STORE_BLOCK_BYTES - 2);
  assert.throws(() => predictStoreAfter(full, one), /fill the block/);
  const nearly = blank(); nearly.fill(0x00, 4, STORE_BLOCK_BYTES - 4);
  assert.equal(predictStoreAfter(nearly, one).appended, 1);
  assert.throws(() => predictStoreAfter(new Uint8Array(100), one), /two blocks/);
  // No free record at all is refused the same way, since the firmware would answer it with the copy.
  const none = blank(); none.fill(0x00, 4, STORE_BLOCK_BYTES);
  assert.throws(() => predictStoreAfter(none, one), /fill the block/);
});

test('a slot whose key\'s high byte is 0xFF is empty, as the firmware\'s save tests it', () => {
  // What a clear interrupted after its first write leaves: 0xFFDC, which the save at 0xE0D0 treats as
  // free. Reporting it as a live slot would describe a delay the remote no longer has.
  assert.deepEqual(delaySlots(new Map([[0x08, 0xff], [0x09, 0xdc], [0x0a, 0x00], [0x0b, 0x0a]]), SIX), []);
  assert.deepEqual(delaySlots(new Map([[0x08, 0x0e], [0x09, 0xff], [0x0a, 0x00], [0x0b, 0x0a]]), SIX).map((s) => s.key), [0x0eff]);
});

function withEnv(extra: Record<string, string>, script: string): string {
  const here = fileURLToPath(new URL('.', import.meta.url));
  // The rails and the protocol and transport they are used with, as the barrel carried both before the rails
  // went off the main entry to a subpath of their own; one namespace, so the scripts below read as they did.
  const rails = join(here, '..', '..', 'src', 'rails.ts').replaceAll('\\', '/');
  const internal = join(here, '..', '..', 'src', 'internal.ts').replaceAll('\\', '/');
  return execFileSync(
    process.execPath,
    ['--input-type=module', '--eval',
      `import * as railsOnly from '${rails}';\nimport * as internal from '${internal}';\nconst usb = { ...internal, ...railsOnly };\n${script}`],
    { env: { ...process.env, ...extra }, encoding: 'utf8' },
  ).trim();
}

const WRITE_CASES = `
  const unit = new Uint8Array(64).fill(0xee, 0, 16);
  for (let i = 16; i < 48; i += 1) unit[i] = (i * 7 + 1) & 0xff;
  const other = unit.slice(); other[20] ^= 0xff;
  const store = new Uint8Array(2 * usb.STORE_BLOCK_BYTES).fill(0xff);
  store.set(usb.ACTIVE_BLOCK_HEADER, 0);
  const copied = store.slice(); copied[usb.STORE_BLOCK_BYTES] = 0xfc;
  const p = { architecture: 14, identityBlock: unit, permittedUnit: unit };
  const six = usb.delayTablesOf(14, '0.2');
  const eight = usb.delayTablesOf(14, '2.8');
  const clear = usb.clearSlotWrites(six, 'power on', 2);
  const cases = {
    'the whole of it': [p, { firmware: '0.2', store }, clear],
    'another unit': [{ ...p, identityBlock: other }, { firmware: '0.2', store }, clear],
    'arch 12': [{ ...p, architecture: 12 }, { firmware: '0.2', store }, clear],
    'running 2.5': [p, { firmware: '2.5', store }, clear],
    'running 2.8, an eighth slot': [p, { firmware: '2.8', store }, usb.clearSlotWrites(eight, 'inter device', 7)],
    'running 0.4, a seventh slot': [p, { firmware: '0.4', store }, usb.clearSlotWrites(eight, 'power on', 6)],
    'running 0.5, a first slot': [p, { firmware: '0.5', store }, usb.clearSlotWrites(eight, 'inter device', 0)],
    'running 0.5, past its tables': [p, { firmware: '0.5', store }, [{ setting: 0x40, value: 0xff }]],
    'running toString': [p, { firmware: 'toString', store }, clear],
    'no writes': [p, { firmware: '0.2', store }, []],
    'nine writes': [p, { firmware: '0.2', store }, [...clear, ...clear, clear[0]]],
    'setting 0x80': [p, { firmware: '0.2', store }, [{ setting: 0x80, value: 0 }]],
    'a sixth slot': [p, { firmware: '0.2', store }, usb.clearSlotWrites(six, 'power on', 5)],
    'a value past a byte': [p, { firmware: '0.2', store }, [{ setting: 0x08, value: 256 }]],
    'a store mid copy': [p, { firmware: '0.2', store: copied }, clear],
  };
  for (const [name, [perm, remote, writes]] of Object.entries(cases)) {
    try { usb.assertSettingsWriteAllowed(perm, remote, writes); console.log(name + ': allowed'); }
    catch (error) { console.log(name + ': refused: ' + error.message); }
  }
`;

test('with writing disabled, or the settings door shut, every settings write case is refused', () => {
  for (const env of [{ HARMONY_ENABLE_WRITES: '', HARMONY_SETTINGS_WRITE: '1' }, { HARMONY_ENABLE_WRITES: '1', HARMONY_SETTINGS_WRITE: '' }]) {
    const lines = withEnv(env, WRITE_CASES).split('\n');
    assert.equal(lines.length, 15);
    const reason = env.HARMONY_ENABLE_WRITES === '1' ? 'needs HARMONY_SETTINGS_WRITE=1' : 'this build is read only';
    assert.ok(lines.every((line) => line.includes(': refused: ') && line.includes(reason)), lines.join('\n'));
  }
});

test('with both flags, each condition of the settings write refuses by itself and the whole of it passes', () => {
  const lines = withEnv({ HARMONY_ENABLE_WRITES: '1', HARMONY_SETTINGS_WRITE: '1' }, WRITE_CASES).split('\n');
  const expected: [string, RegExp][] = [
    ['the whole of it', /^the whole of it: allowed$/],
    ['another unit', /: refused: the remote on the cable is not the unit/],
    ['arch 12', /: refused: architecture 12 has no settings store/],
    ['running 2.5', /: refused: the remote runs firmware 2\.5, and the settings write is read on 0\.2, 0\.4, 0\.5, 2\.8 only/],
    // The later builds' tables, eight slots from 0x00 and 0x20, are theirs whole.
    ['running 2.8, an eighth slot', /^running 2\.8, an eighth slot: allowed$/],
    ['running 0.4, a seventh slot', /^running 0\.4, a seventh slot: allowed$/],
    ['running 0.5, a first slot', /^running 0\.5, a first slot: allowed$/],
    ['running 0.5, past its tables', /: refused: setting 0x40 is not a delay setting a write may name on firmware 0\.5/],
    ['running toString', /: refused: the remote runs firmware toString, and the settings write is read on/],
    ['no writes', /: refused: a settings write takes one to eight records, and this is 0/],
    ['nine writes', /: refused: a settings write takes one to eight records, and this is 9/],
    ['setting 0x80', /: refused: setting 0x80 is not a delay setting/],
    // A 0.2 table's sixth slot is the remote's, and outside what the rail permits.
    ['a sixth slot', /: refused: setting 0x14 is not a delay setting a write may name on firmware 0\.2/],
    ['a value past a byte', /: refused: a setting holds one byte/],
    ['a store mid copy', /: refused: refusing the settings write: block 1 is not erased/],
  ];
  assert.equal(lines.length, expected.length, lines.join('\n'));
  expected.forEach(([name, pattern], i) => assert.ok(lines[i]!.startsWith(name) && pattern.test(lines[i]!), lines[i]));
});

test('the Harmony 600\'s store read back after the clear is the prediction, byte for byte',
     skipUnless('h600_settings_before_clear', 'h600_settings_after_clear'), () => {
  // Section 305: four writes sent, and the two blocks read back afterwards. The same comparison the
  // script made on the bench, made again here out of the filed bytes rather than its journal.
  const before = require_('h600_settings_before_clear');
  const after = require_('h600_settings_after_clear');
  const predicted = predictStoreAfter(before, clearSlotWrites(SIX, 'power on', 2));
  assert.equal(predicted.appended, 4);
  assert.deepEqual([...after], [...predicted.after]);
  assert.deepEqual(delaySlots(latestSettings(after), SIX).map((s) => [s.table, s.slot, s.key, s.value]),
    [['inter device', 2, 0x0e26, 15]]);
});

test('the Harmony 700\'s store read back after the clear is the prediction, byte for byte, and holds no saved delay',
     skipUnless('h700_settings_before_clear', 'h700_settings_after_clear', 'h700_settings_clear_journal'), () => {

  // The bench Harmony 700 on 2.8, its first settings write: the power on delay the remote had saved for one device,
  // two seconds in slot 0 of its 2.8 table, cleared with four writes, and the two blocks read back afterwards. The
  // same comparison `write-settings.ts` made on the bench, made again here out of the filed bytes in the build's
  // eight slot tables.
  const before = require_('h700_settings_before_clear');
  const after = require_('h700_settings_after_clear');

  assert.deepEqual(delaySlots(latestSettings(before), EIGHT).map((s) => [s.table, s.slot, s.key, s.value]),
    [['power on', 0, 0x0004, 20]]);

  const writes = clearSlotWrites(EIGHT, 'power on', 0);
  const predicted = predictStoreAfter(before, writes);

  assert.deepEqual(writes.map((w) => [w.setting, w.value]), [[0x00, 0xff], [0x01, 0xff], [0x02, 0xff], [0x03, 0xff]]);
  assert.deepEqual([predicted.appended, predicted.freeBefore, after.length], [4, 491, 2048]);
  assert.deepEqual([...after], [...predicted.after]);
  assert.deepEqual(delaySlots(latestSettings(after), EIGHT), []);

  // Writing the values it now holds appends nothing.
  assert.equal(predictStoreAfter(after, writes).appended, 0);

  // The journal's own verdicts, each a whole line; the journal also holds the unit's identity, which is not compared.
  const journal = new TextDecoder().decode(require_('h700_settings_clear_journal')).split('\n');

  assert.deepEqual([
    'sent 4 of 4 writes',
    'read back against the prediction: 2048 of 2048 bytes agree',
    'the slot is empty, on the store\'s bytes and through the remote\'s own lookup',
  ].map((line) => journal.includes(line)), [true, true, true]);

});
