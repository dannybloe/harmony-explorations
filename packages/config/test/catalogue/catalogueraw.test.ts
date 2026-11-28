/**
 * The raw capture behind the infrared archive, section 305.
 *
 * Three kinds of claim. The projection, the alignment and the side file's sparseness, on records made up
 * here, which need no lab and are not Logitech's data. The archive's statement that every action list is
 * in `Order` sequence, measured over the whole capture for the per input and per state lists, which the
 * section's first measurement left out. And the derived files `make catalogue-raw` writes: fresh against
 * the lab's `SHA256SUMS` or failing loudly, a device fetched without a scan, and the fields the archive
 * drops arriving through the one door on the calibration devices of section 321.
 *
 * **And what Logitech's service answers for a device, as the archive's record states it**, `serviceDriving`: the
 * features and the catalogue row turned into the record's driving blocks by the one projection, on a device made up
 * here, and over every device of the archive's sample, decision 42, each held to the sample's record field by field
 * from the capture's own answers for it. The archive's author built the record from those answers, so this is the
 * closure: the archive's projection on one side, ours on the other, the same service answers under both.
 *
 * **The repeat count of a press** is the one value the read answers do not state as the record does: the catalogue
 * row's `PressMinRepeats` is 0 on every row of the capture, and the record's `pressMinRepeats` is the service's
 * resolved count, which it states only in the device profile of a device put on an account. Over the whole capture of
 * the release of 10 November 2026 the resolved count is the row's `MinRepeats` up to 3, and 3 where the row states
 * more or none, on 278199 of 278220 devices, and the record's count is the resolved one on all of them, measured
 * outside the suite. Measured the same way, the projection states all five blocks of 278166 of the 278220 records
 * alike; of the other 54, 53 hold a timing the device profile states otherwise than the catalogue row, the 21 press
 * counts among them, and one a state stated twice differently, which the projection names and does not carry. The
 * sample holds none of the 54.
 *
 * **Token rule: never print a raw line or a whole device**, here or while debugging one of these tests.
 * One line is up to 130 KB.
 */
import assert from 'node:assert/strict';
import { createReadStream, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { IR_ARCHIVE_SAMPLE, imagePath, needing, skipWithoutIrArchiveSample, slow } from '@freeharmony-sdk/lab';
import { deviceDriving } from '../../src/catalogue/driving.ts';
import {
  RAW_BLOCKS_FILE,
  RAW_CATALOGUE_FILE,
  RAW_DERIVED_DIRECTORY,
  RAW_FIELDS,
  RAW_FIELDS_FILE,
  RAW_FIELDS_FORMAT,
  RAW_INDEX_FILE,
  RAW_MANIFEST_FILE,
  RAW_SUMS_FILE,
  type RawDeviceRecord,
  alignDevice,
  rawFieldsEntry,
  rawProjection,
  serviceDriving,
} from '../../src/catalogue/catalogueraw.ts';
import { rawCaptureDevice, rawDerivedState } from '../../src/catalogue/catalogueraw.node.ts';

/** The timing block every archive record carries, made up. */
const TIMING = {
  interKeyDelay: 100, interDeviceDelay: 500, holdInterDeviceDelay: 0, inputDelay: 0,
  connectedAppPowerOnDelay: 0, pressMinRepeats: 3, isInterKeyDelayOptimized: false,
};

const press = (name: string, order: number) => ({ __type: 'IRPressAction', Order: order, Duration: null, IRCommandName: name });
const record = (state: string, value: string, order: number, devActionType: number) =>
  ({ __type: 'IRDevAction', Order: order, DevActionType: devActionType, StateName: state, StateValue: value });

/** A made up raw device with every shape the projection has to get right, and two the archive drops. */
const SCREEN = {
  __type: 'InternalStateFeature:#x', StateName: 'Screen', NextActions: [],
  StateValues: [
    { StateValueName: 'A', ActionSetType: 0, Actions: [] },
    // Stored out of order, and repeated word for word, which the archive keeps once.
    { StateValueName: 'A', ActionSetType: 2, Actions: [press('InputTv', 2), record('Other', 'X', 1, 1)] },
    { StateValueName: 'A', ActionSetType: 2, Actions: [press('InputTv', 2), record('Other', 'X', 1, 1)] },
  ],
};
const RAW: RawDeviceRecord = {
  id: 1,
  features: [
    { __type: 'PowerFeature:#x', PowerToggleActions: [press('Power', 2), { __type: 'IRDelayAction', Order: 1, Delay: 500 }] },
    {
      __type: 'InputFeature:#x', Inputs: [
        { InputName: 'HDMI 1', InputOrder: 2, IsOnline: false, Actions: [record('Screen', 'A', 1, 1)] },
        { InputName: null, InputOrder: 9, IsOnline: false, Actions: [] },
        { InputName: 'Netflix', InputOrder: 1, IsOnline: true, Actions: [press('Netflix', 1)] },
      ],
    },
    SCREEN,
    // The same state stated again word for word, which the archive also keeps once.
    SCREEN,
  ],
};
/** The archive's projection of the same device, written the way the archive writes it. */
const ARCHIVED = {
  timing: TIMING,
  power: { type: 'toggle', toggle: [{ delayMs: 500 }, 'Power'] },
  inputs: { type: 0, list: [{ name: 'HDMI 1', commands: [{ set: 'Screen', to: 'A' }] }, { name: 'Netflix', commands: ['Netflix'] }] },
  states: { Screen: { values: [{ name: 'A', select: [{ setType: 2, commands: [{ set: 'Other', to: 'X' }, 'InputTv'] }] }] } },
};

test('a raw device projects onto the archive\'s coordinates: sorted on Order, values grouped, repeats and nameless inputs dropped', () => {
  const projection = rawProjection(RAW);
  assert.deepEqual(projection.lists.map((one) => one.path), [
    'power.toggle', 'inputs.list[0].commands', 'inputs.list[1].commands', 'states["Screen"].values[0].select[0]',
  ]);
  assert.deepEqual(projection.inputs.map((one) => one['InputName']), ['HDMI 1', 'Netflix']);
  const alignment = alignDevice(projection, deviceDriving(ARCHIVED));
  assert.deepEqual(alignment.unaligned, []);
  assert.ok(alignment.compared.every((one) => one.matchesSorted));
  // The power toggle is stored [2, 1]: the archive equals it sorted, and not as stored.
  const toggle = alignment.compared.find((one) => one.path === 'power.toggle')!;
  assert.deepEqual([toggle.storedOutOfOrder, toggle.matchesSorted, toggle.matchesStored], [true, true, false]);
});

test('the side file stores only what differs from each field\'s usual value, in the archive\'s coordinates', () => {
  const projection = rawProjection(RAW);
  const entry = rawFieldsEntry(projection, alignDevice(projection, deviceDriving(ARCHIVED)));
  assert.deepEqual(entry, {
    // Input 0 is numbered 2 where its position says 1, and Netflix 1 where its position says 2, and online.
    i: { 0: { inputOrder: 2 }, 1: { inputOrder: 1, online: true } },
    // Both state steps only record; the press beside one carries no step field at all.
    s: { 'inputs.list[0].commands[0]': { devActionType: 1 }, 'states["Screen"].values[0].select[0][0]': { devActionType: 1 } },
  });
  // The field list is the one place to extend, and every entry hangs off something the door can address.
  assert.deepEqual(RAW_FIELDS.map((one) => [one.name, one.raw, one.anchor]), [
    ['devActionType', 'DevActionType', 'step'], ['inputOrder', 'InputOrder', 'input'], ['online', 'IsOnline', 'input'],
  ]);
});

test('a list the archive states differently is left unaligned and nothing is attached under it', () => {
  const projection = rawProjection(RAW);
  // The control for each: a changed command, renamed inputs, and a state stated twice differently.
  const changed = { ...ARCHIVED, inputs: { type: 0, list: [ARCHIVED.inputs.list[0]!, { name: 'Netflix', commands: ['Other'] }] } };
  const one = alignDevice(projection, deviceDriving(changed));
  assert.deepEqual(one.unaligned, ['inputs.list[1].commands']);
  const renamed = { ...ARCHIVED, inputs: { type: 0, list: [{ name: 'HDMI', commands: [{ set: 'Screen', to: 'A' }] }, ARCHIVED.inputs.list[1]!] } };
  const two = alignDevice(projection, deviceDriving(renamed));
  assert.deepEqual(two.unaligned, ['inputs.list']);
  assert.equal(rawFieldsEntry(projection, two)?.i, undefined);
  const twice = { ...RAW, features: [...RAW.features!, { ...SCREEN, NextActions: [press('Blue', 1)] }] };
  assert.deepEqual(alignDevice(rawProjection(twice), deviceDriving(ARCHIVED)).unaligned, ['states["Screen"]']);
});

test('derived files are absent without a manifest and stale when SHA256SUMS states another capture', () => {
  const directory = mkdtempSync(join(tmpdir(), 'raw-'));
  try {
    assert.deepEqual(rawDerivedState(directory), { state: 'absent' });
    mkdirSync(join(directory, RAW_DERIVED_DIRECTORY));
    for (const file of [RAW_BLOCKS_FILE, RAW_INDEX_FILE, RAW_FIELDS_FILE]) writeFileSync(join(directory, RAW_DERIVED_DIRECTORY, file), '');
    const manifest = {
      format: RAW_FIELDS_FORMAT, source: { file: 'device_features_raw.jsonl.gz', sha256: 'a'.repeat(64) },
      archive: { generated: 'x' }, fields: RAW_FIELDS.map((one) => one.name), devices: 0, blockLines: 16,
    };
    writeFileSync(join(directory, RAW_DERIVED_DIRECTORY, RAW_MANIFEST_FILE), JSON.stringify(manifest));
    writeFileSync(join(directory, RAW_SUMS_FILE), `${'a'.repeat(64)}  device_features_raw.jsonl.gz\n`);
    assert.equal(rawDerivedState(directory).state, 'fresh');
    // A newer release downloaded and not yet derived: stale, naming both checksums.
    writeFileSync(join(directory, RAW_SUMS_FILE), `${'b'.repeat(64)}  device_features_raw.jsonl.gz\n`);
    const stale = rawDerivedState(directory);
    assert.equal(stale.state, 'stale');
    assert.match((stale as { reason: string }).reason, /aaaaaaaaaaaa.*bbbbbbbbbbbb/);
    // And a field list that has moved since the derivation.
    writeFileSync(join(directory, RAW_SUMS_FILE), `${'a'.repeat(64)}  device_features_raw.jsonl.gz\n`);
    writeFileSync(join(directory, RAW_DERIVED_DIRECTORY, RAW_MANIFEST_FILE), JSON.stringify({ ...manifest, fields: ['devActionType'] }));
    assert.equal(rawDerivedState(directory).state, 'stale');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

const featuresPath = imagePath('ir_archive_raw_features');
const RAW_DIRECTORY = featuresPath === undefined ? undefined : dirname(featuresPath);

/**
 * Skip when no derivation exists, and only then: a derivation that exists and is stale is a failure, so a
 * newer release downloaded and not derived is noticed rather than read through.
 */
function skipWithoutDerived(): { skip: string | false } {
  if (RAW_DIRECTORY === undefined) return { skip: 'no raw capture in the lab' };
  if (rawDerivedState(RAW_DIRECTORY).state === 'absent') return { skip: 'no derived raw files; run make catalogue-raw' };
  return { skip: false };
}

test('the derived raw files are fresh against the lab\'s SHA256SUMS', needing(skipWithoutDerived()), () => {
  const state = rawDerivedState(RAW_DIRECTORY!);
  assert.equal(state.state, 'fresh', state.state === 'stale' ? state.reason : '');
  if (state.state !== 'fresh') return;
  assert.equal(state.manifest.devices, 278220);
  // The index holds every device once, sorted, which is what the binary search relies on.
  const index = readFileSync(join(RAW_DIRECTORY!, RAW_DERIVED_DIRECTORY, RAW_INDEX_FILE));
  assert.equal(index.readUInt32LE(4), 278220);
  let previous = -1;
  for (let at = 0; at < 278220; at++) {
    const id = index.readUInt32LE(8 + at * 20);
    assert.ok(id > previous, `index entry ${at} is out of order`);
    previous = id;
  }
});

test('one device is fetched out of the capture without a scan', needing(skipWithoutDerived()), () => {
  // The Panasonic television of section 305, cold and then warm. Only fields are compared, never printed.
  let started = performance.now();
  const device = rawCaptureDevice(RAW_DIRECTORY!, 219481);
  const cold = performance.now() - started;
  assert.equal(device?.id, 219481);
  assert.equal(device?.ok, true);
  started = performance.now();
  for (const id of [154, 260473, 512015]) assert.equal(rawCaptureDevice(RAW_DIRECTORY!, id)?.id, id);
  const warm = (performance.now() - started) / 3;
  // `assert.ok` on purpose: `assert.equal` would print the whole device if one came back, which is the
  // token rule broken by a failing test. Global ids run from 1 to the low six figures, so this one is free.
  assert.ok(rawCaptureDevice(RAW_DIRECTORY!, 4000000000) === undefined, 'an id the capture does not hold');
  // Ceilings at about fifty times what was measured, 4 ms cold and 1.5 ms warm, so they catch a scan
  // creeping back in and say nothing about a slow machine.
  assert.ok(cold < 250, `cold lookup took ${cold.toFixed(0)} ms`);
  assert.ok(warm < 100, `warm lookup took ${warm.toFixed(0)} ms`);
});

// ---------------------------------------------------------------------------------------------------
// What Logitech's service answers for a device, as the archive's record states it
// ---------------------------------------------------------------------------------------------------

/** A made up catalogue row of the service: its delays and its two repeat counts. */
const ROW = {
  InterKeyDelay: 100,
  InterDeviceDelay: 500,
  HoldInterDeviceDelay: 0,
  PressMinRepeats: 0,
  MinRepeats: null,
  IsInterKeyDelayOptimized: null,
};

/** The power and input features the made up row's timing takes the rest of its delays from. */
const POWER = {
  __type: 'PowerFeature:#x',
  PowerTypeId: 2,
  PowerToggleActions: [press('Power', 2), { __type: 'IRDelayAction', Order: 1, Delay: 500 }],
  PowerOnDelay: 3000,
  ConnectedAppPowerOnDelay: 0,
  PowerOnResetInputName: null,
};
const INPUTS = {
  __type: 'InputFeature:#x',
  InputType: 0,
  InputDelay: 0,
  CanSkipInputs: 0,
  Inputs: RAW.features![1]!['Inputs'],
};

test('the service\'s features and catalogue row become the record\'s driving blocks, written as the archive writes them', () => {

  const driving = serviceDriving({
    features: [POWER, INPUTS, SCREEN, SCREEN, { __type: 'ChannelTuningFeature:#x', FixedDigits: null, FinishActions: null }],
    row: ROW,
  });

  // The archive's projection of the same device, with the timing the row and the two features state; a channel entry
  // stating nothing is no block, as in the archive.
  assert.deepEqual(driving, {
    blocks: {
      ...ARCHIVED,
      timing: { ...TIMING, powerOnDelay: 3000 },
    },
    notCarried: [],
  });
  assert.deepEqual(deviceDriving(driving.blocks).power?.toggle, [{ kind: 'wait', ms: 500 }, { kind: 'send', command: 'Power' }]);

  // The press count is the row's MinRepeats up to 3, and 3 where it states more or none.
  const press = (minRepeats: number | null) => (serviceDriving({ features: [POWER, INPUTS], row: { ...ROW, MinRepeats: minRepeats } })
    .blocks['timing'] as { pressMinRepeats: number; minRepeats?: number });

  assert.deepEqual([null, 0, 1, 2, 3, 4, 5].map((one) => press(one).pressMinRepeats), [3, 0, 1, 2, 3, 3, 3]);
  assert.deepEqual([null, 1, 5].map((one) => press(one).minRepeats), [undefined, 1, 5]);

  // A device switched by nothing and stating only its kind of inputs has neither block, as in the archive.
  const bare = serviceDriving({
    features: [{ ...POWER, PowerTypeId: 3, PowerToggleActions: [] }, { ...INPUTS, InputType: 6, Inputs: [] }],
    row: ROW,
  });

  assert.deepEqual(Object.keys(bare.blocks), ['timing']);

});

test('what the service states and the archive\'s record has no place for is named and not carried, and nothing is guessed', () => {

  // A row with no features: no timing, since its delays after power on and after an input change are the features';
  // features with no row: the blocks and no timing. Saying why a part was not given is the caller's.
  assert.deepEqual(serviceDriving({ row: ROW }), {
    blocks: {},
    notCarried: ['its timing: the catalogue row and the power and input features do not state every delay and count of it'],
  });
  assert.deepEqual(Object.keys(serviceDriving({ features: [POWER, INPUTS] }).blocks), ['power', 'inputs']);

  // A state stated twice differently, a reset of a state, an input the power on reset names, an output that acts and
  // a kind of feature nobody has seen.
  const odd = serviceDriving({
    features: [
      { ...POWER, PowerOnResetInputName: 'HDMI 1' },
      INPUTS,
      SCREEN,
      { ...SCREEN, NextActions: [press('Blue', 1)] },
      { __type: 'InternalStateFeature:#x', StateName: 'Mode', StateValues: [], ResetActions: [press('Reset', 1)] },
      { __type: 'OutputFeature:#x', Outputs: [{ Name: 'HDMI', Actions: [press('Out', 1)] }] },
      { __type: 'LightingFeature:#x' },
    ],
    row: ROW,
  });

  assert.deepEqual(odd.notCarried, [
    'its LightingFeature: a kind of feature the archive\'s record has no place for',
    'its states["Screen"]: stated twice, differently, where the archive keeps one',
    'the input its power on reset names: the archive\'s record has no place for it',
    'the reset of its state Mode: the archive\'s record has no place for it',
    'the actions of its outputs: the archive\'s record has no place for them',
  ]);
  assert.deepEqual(Object.keys(odd.blocks['states'] as object), ['Mode']);

  // An action of a kind the archive has no step for: nothing of the driving is carried, and the reason says why.
  const unknown = serviceDriving({
    features: [{ ...POWER, PowerToggleActions: [{ __type: 'IRBlinkAction', Order: 1 }] }, INPUTS],
    row: ROW,
  });

  assert.deepEqual(unknown, {
    blocks: {},
    notCarried: ['its power, inputs, channel entry and states: unknown action IRBlinkAction, which the archive has no step for'],
  });

});

/**
 * Skip unless the capture's derived files are fresh and were aligned against the archive build the sample was taken
 * from, so the two sides of the comparison are one release.
 */
function skipUnlessSampleRelease(): { skip: string | false } {

  const derived = skipWithoutDerived();

  if (derived.skip !== false) return derived;

  const sample = skipWithoutIrArchiveSample();

  if (sample.skip !== false) return sample;

  const state = rawDerivedState(RAW_DIRECTORY!);
  const generated = (JSON.parse(readFileSync(join(IR_ARCHIVE_SAMPLE!, 'manifest.json'), 'utf8')) as { generated?: string }).generated;

  if (state.state !== 'fresh' || state.manifest.archive.generated !== generated) {
    return { skip: `the raw capture in the lab is not of the archive build the sample was taken from, ${generated}` };
  }

  return { skip: false };

}

test('every device of the archive\'s sample is stated by the service\'s answers for it as the archive\'s record states it, block by block',
  needing(skipUnlessSampleRelease(), slow()), async () => {

    // The sample's records by catalogue id: their driving blocks, the identity and the codeset left to the archive.
    const records = new Map<number, Record<string, unknown>>();

    for (const maker of readdirSync(join(IR_ARCHIVE_SAMPLE!, 'devices'))) {
      for (const file of readdirSync(join(IR_ARCHIVE_SAMPLE!, 'devices', maker))) {
        if (file === 'index.json') continue;
        const record = JSON.parse(readFileSync(join(IR_ARCHIVE_SAMPLE!, 'devices', maker, file), 'utf8')) as Record<string, unknown>;
        records.set(record['globalDeviceId'] as number, record);
      }
    }

    // Their catalogue rows out of the capture, one line per device, scanned once.
    const rows = new Map<number, Record<string, unknown>>();
    const lines = createInterface({ input: createReadStream(join(RAW_DIRECTORY!, RAW_CATALOGUE_FILE)).pipe(createGunzip()) });

    for await (const line of lines) {
      const id = Number(/"Id":\s*(\d+)/.exec(line)?.[1]);
      if (records.has(id)) rows.set(id, JSON.parse(line) as Record<string, unknown>);
    }

    const differing: string[] = [];

    for (const [id, record] of records) {

      const features = rawCaptureDevice(RAW_DIRECTORY!, id)?.features ?? undefined;
      const row = rows.get(id);
      const driving = serviceDriving({
        ...(features === undefined || features === null ? {} : { features }),
        ...(row === undefined ? {} : { row }),
      });

      for (const block of ['timing', 'power', 'inputs', 'channelTuning', 'states']) {
        if (JSON.stringify(sorted(driving.blocks[block])) !== JSON.stringify(sorted(record[block]))) differing.push(`${id} ${block}`);
      }

      if (driving.notCarried.length > 0) differing.push(`${id} not carried: ${driving.notCarried.join('; ')}`);

    }

    // Named by id and block only, never by content: the token rule.
    assert.equal(records.size, 87);
    assert.equal(rows.size, 87);
    assert.deepEqual(differing, []);

  });

/** A value with every object's keys sorted, so two blocks compare by content and not by the order keys were written. */
function sorted(value: unknown): unknown {

  if (Array.isArray(value)) return value.map(sorted);

  if (typeof value !== 'object' || value === null) return value ?? null;

  return Object.fromEntries(Object.keys(value)
    .sort()
    .map((key) => [key, sorted((value as Record<string, unknown>)[key])]));

}
