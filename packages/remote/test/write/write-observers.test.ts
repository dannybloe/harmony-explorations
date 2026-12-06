/**
 * The two observers a configuration write takes, handed to `writeConfiguration` itself: `ConfigWrite.onSavedDelays`
 * and `AdoptedConfigWrite.onDiffering`.
 *
 * **What an application does with them.** A Harmony 600, 650, 665 or 700 keeps delays it saved for itself in a
 * store of its own, and the first start on a new configuration erases every one no device of it reads back; so a
 * write that is asked reads them first and hands them over, and the caller says what becomes of each. And a write
 * through an adoption record that was asked to go on over a remote that no longer holds what its record says is
 * handed what the remote did hold, before anything is erased, so the caller can state it in the record it keeps.
 * `syncDocument` supplies both, and until this file they were run only through it, against a pretend remote that
 * answers the saved delays from memory: the write's own read of the store, setting by setting in the shape of
 * the build the remote runs, was run with nothing saved alone, and what the write does with an observer of the
 * caller's own, one that throws among them, was held by nothing.
 *
 * **What is claimed**, on the stand in of each model a configuration is written into flash on, which answers a
 * settings read from a store this file fills:
 *
 * * the read is every setting of the build's two tables and no other, 48 on a 0.2 build and 64 on 0.5 and 2.8,
 *   after the unit is identified and before the first read of flash, in a dry run;
 * * **one store reads as different slots on different builds**: the same eight settings are a power on and an
 *   inter device delay on the Harmony 600 and 650, whose inter device table starts at `0x18`, and two power on
 *   delays on the 665 and 700, whose power on table runs to `0x1F`. A reader with one shape for every build
 *   would pass on either pair alone;
 * * a build whose tables nobody read is handed the reason and not a reading, with no setting read, and the
 *   write goes on; a Harmony One, which keeps no store, is handed nothing; a write not asked reads nothing;
 * * an observer that throws does not stop the write, for the saved delays; for a differing remote it does, on
 *   purpose, since nothing has been erased yet and a caller that cannot record what it is told must not go on;
 * * the differing remote's region is handed over once, the record's copy with the remote's own bytes where the
 *   write lands, and only on the fast path asked to write: stopped, it is `RemoteDiffers` and nothing is handed.
 *
 * **What is not claimed.** That a block is erased or written: every run here is a dry run, in this process,
 * where no write flag is set, and both observers are called before the first command that changes a remote. A
 * committed write through each is `sync-attached.test.ts`'s and `sync-adopted.test.ts`'s. The stand in is this
 * repository's and says nothing about a remote; the store's shape per build is held to the firmware in
 * `packages/usb/test/transport/settings.test.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildFromRecipe } from '@freeharmony-sdk/config/node';
import { TRAILER_CHECKSUM_OFFSET } from '@freeharmony-sdk/config/internal';
import { unitIdentityFromText, unitIdentityText, type HarmonyRemote } from '@freeharmony-sdk/usb';
import { CONFIG_REGION_BASE, ERASE_BLOCK_SIZE } from '@freeharmony-sdk/usb/rails';
import { NOMINAL_FLASH_SIZE } from '@freeharmony-sdk/usb/write';
import {
  ConfigWriteRefusal,
  RemoteDiffers,
  writeConfiguration,
  type AdoptedConfigWrite,
  type ConfigWrite,
  type ConfigWriteResult,
} from '@freeharmony-sdk/remote/write';

import { adoptRemote, readAdoptionRecord } from '../../src/adopt.ts';
import { bytesOfContent, heldBy } from '../../src/adoption.ts';
import { profileFor } from '../../src/index.ts';
import { FakeClassicRemote, identityFor } from './fake-classic-remote.ts';
import { BUILT_AT, HELD_AT, SYNC_MODELS, emptySetup } from './sync-attached-run.ts';

type Model = keyof typeof SYNC_MODELS;

/** What `onSavedDelays` is handed, as the write's own type states it. */
type SavedRead = Parameters<NonNullable<ConfigWrite['onSavedDelays']>>[0];

/**
 * A store with two delays saved, by setting: key `0x0E10` with 20 tenths of a second in settings `0x08` to
 * `0x0B`, and key `0x0E26` with 15 in `0x1C` to `0x1F`. A slot is four settings, the key and then the value, high
 * byte first; which table and slot those eight are is the build's.
 */
const STORE: Readonly<Record<number, number>> = {
  0x08: 0x0e, 0x09: 0x10, 0x0a: 0x00, 0x0b: 20,
  0x1c: 0x0e, 0x1d: 0x26, 0x1e: 0x00, 0x1f: 15,
};

/** A model's empty setup built at a moment: what the remote holds, and what is written. */
function builtAt(model: Model, moment: string): Uint8Array {

  const on = SYNC_MODELS[model];
  const built = buildFromRecipe(emptySetup(on.model), {
    builtAt: moment,
    skin: on.model.skin,
  });

  if (built.kind !== 'configuration') throw new Error('no configuration was built');

  return built.bytes;

}

/** The stand in of a model: its flash holding the setup built earlier, a block of remains above it, a pattern elsewhere. */
function standIn(model: Model, more: { readonly firmware?: number; readonly settings?: Readonly<Record<number, number>> } = {}) {

  const on = SYNC_MODELS[model];
  const base = CONFIG_REGION_BASE[on.architecture]!;
  const blockSize = ERASE_BLOCK_SIZE[on.architecture]!;
  const held = builtAt(model, HELD_AT);
  const region = new Uint8Array((Math.ceil(held.length / blockSize) + 1) * blockSize).fill(0x5a);

  region.set(held, 0);

  const flash = new Uint8Array(NOMINAL_FLASH_SIZE[on.architecture]!).fill(0x3c);

  flash.set(region, base);

  const remote = new FakeClassicRemote({
    architecture: on.architecture,
    firmware: more.firmware ?? on.firmware,
    flash,
    flashId: on.flash,
    identity: identityFor(1),
    skin: on.model.skin,
    ...(more.settings === undefined ? {} : { settings: more.settings }),
  });

  // Every setting asked, in order: the stand in folds consecutive calls into one entry of its account.
  const asked: number[] = [];
  const readSetting = remote.readSetting.bind(remote);

  remote.readSetting = async (setting: number): Promise<number> => {
    asked.push(setting);
    return readSetting(setting);
  };

  return { on, base, held, region, flash, remote, asked };

}

/** A dry run of a write to a unit of the libraries' list, as `ConfigWrite` states it, with what the caller adds. */
async function dryRun(
  model: Model,
  stand: ReturnType<typeof standIn>,
  more: Pick<ConfigWrite, 'onSavedDelays'>,
): Promise<{ result: ConfigWriteResult; lines: string[] }> {

  const lines: string[] = [];
  const result = await writeConfiguration({
    config: { name: 'the build', bytes: builtAt(model, BUILT_AT) },
    region: { name: 'held', bytes: stand.region },
    units: [{ label: stand.on.label, regions: new Set(['held']) }],
    records: {
      text: () => unitIdentityText(identityFor(1)),
      where: (label) => `units/${label}.txt`,
    },
    stamp: { kind: 'as-is' },
    commit: false,
    invalidate: true,
    restart: true,
    open: async () => ({ remote: stand.remote as unknown as HarmonyRemote, productId: stand.on.product }),
    saveStamped: () => {},
    say: (line) => lines.push(line),
    ...more,
  });

  return { result, lines };

}

/** The settings of a build's two tables, in the order the write reads them: `first`, `slots` slots of four, twice. */
const tablesOf = (powerOn: number, interDevice: number, slots: number): number[] =>
  [powerOn, interDevice].flatMap((first) => Array.from({ length: 4 * slots }, (_, at) => first + at));

/** What each model's build makes of `STORE`, and which settings its read asks. */
const SAVED_ON: Readonly<Record<Exclude<Model, 'Harmony One'>, { settings: number[]; slots: unknown[] }>> = {
  // 0.2: six slots a table, power on from 0x00 and inter device from 0x18.
  'Harmony 600': {
    settings: tablesOf(0x00, 0x18, 6),
    slots: [
      { table: 'power on', slot: 2, key: 0x0e10, value: 20 },
      { table: 'inter device', slot: 1, key: 0x0e26, value: 15 },
    ],
  },
  'Harmony 650': {
    settings: tablesOf(0x00, 0x18, 6),
    slots: [
      { table: 'power on', slot: 2, key: 0x0e10, value: 20 },
      { table: 'inter device', slot: 1, key: 0x0e26, value: 15 },
    ],
  },
  // 0.5 and 2.8: eight slots a table, power on from 0x00 and inter device from 0x20, so 0x1C is power on's eighth.
  'Harmony 665': {
    settings: tablesOf(0x00, 0x20, 8),
    slots: [
      { table: 'power on', slot: 2, key: 0x0e10, value: 20 },
      { table: 'power on', slot: 7, key: 0x0e26, value: 15 },
    ],
  },
  'Harmony 700': {
    settings: tablesOf(0x00, 0x20, 8),
    slots: [
      { table: 'power on', slot: 2, key: 0x0e10, value: 20 },
      { table: 'power on', slot: 7, key: 0x0e26, value: 15 },
    ],
  },
};

test('a write asked for the saved delays reads every setting of the build\'s two tables and hands over the slots that hold a key, on the Harmony 600, 650, 665 and 700', async () => {

  assert.deepEqual(Object.keys(SAVED_ON).sort(), Object.keys(SYNC_MODELS).filter((model) => model !== 'Harmony One').sort());

  for (const model of ['Harmony 600', 'Harmony 650', 'Harmony 665', 'Harmony 700'] as const) {
    const stand = standIn(model, { settings: STORE });
    const handed: SavedRead[] = [];
    const { result, lines } = await dryRun(model, stand, { onSavedDelays: (read) => handed.push(read) });

    assert.equal(result.outcome, 'dry run', model);

    // Handed over once, the two slots that hold a key, in the build's own shape.
    assert.deepEqual(handed, [{ slots: SAVED_ON[model].slots }], model);

    // Read setting by setting: both tables whole, in order, and nothing outside them.
    assert.deepEqual(stand.asked, SAVED_ON[model].settings, model);
    assert.equal(stand.asked.length, model === 'Harmony 600' || model === 'Harmony 650' ? 48 : 64, model);

    // After the unit is identified and before the first read of flash, and nothing that changes the remote.
    assert.deepEqual(stand.remote.calls, ['drainLeftovers', 'getVersion', 'readUnitIdentity', 'readSetting', 'readFlash', 'close'], model);

    // And the account says what was read, once.
    assert.equal(lines.filter((line) => line.startsWith('saved delays: ')).length, 1, model);
    assert.equal(lines.some((line) => /saved delays: .*key 3600 20 tenths.*key 3622 15 tenths/.test(line)), true, model);
  }

});

test('a remote with nothing saved hands over no slots, having read the same settings: the control for the store above', async () => {

  for (const model of ['Harmony 600', 'Harmony 700'] as const) {
    const stand = standIn(model);
    const handed: SavedRead[] = [];

    await dryRun(model, stand, { onSavedDelays: (read) => handed.push(read) });

    assert.deepEqual(handed, [{ slots: [] }], model);
    assert.deepEqual(stand.asked, SAVED_ON[model].settings, model);
  }

});

test('on a build whose tables nobody read the write hands over the reason, reads no setting, and goes on: a Harmony 700 on 2.5', async () => {

  const stand = standIn('Harmony 700', { firmware: 0x25, settings: STORE });
  const handed: SavedRead[] = [];
  const { result, lines } = await dryRun('Harmony 700', stand, { onSavedDelays: (read) => handed.push(read) });

  assert.equal(handed.length, 1);

  const read = handed[0]!;

  assert.ok('notRead' in read, 'a reason and no reading');

  // The reason is the store reader's own, which names the builds read and the one this remote runs.
  assert.match(read.notRead, /read on firmware 0\.2, 0\.4, 0\.5, 2\.8, and this remote runs 2\.5/);
  assert.deepEqual(stand.asked, []);
  assert.equal(lines.filter((line) => line.startsWith('saved delays not read: ')).length, 1);

  // The write is not stopped by it: the dry run goes on to its compare and its plan.
  assert.equal(result.outcome, 'dry run');
  assert.equal(result.firmware, '2.5');
  assert.equal(stand.remote.calls.includes('readFlash'), true);

});

test('a Harmony One, which keeps no store, is handed nothing, and a write that was not asked reads no setting', async () => {

  const one = standIn('Harmony One', { settings: STORE });
  const handed: SavedRead[] = [];
  const asked = await dryRun('Harmony One', one, { onSavedDelays: (read) => handed.push(read) });

  assert.equal(asked.result.outcome, 'dry run');
  assert.deepEqual(handed, []);
  assert.deepEqual(one.asked, []);

  // The same Harmony 650 as above with no observer: its store is not read at all.
  const h650 = standIn('Harmony 650', { settings: STORE });
  const unasked = await dryRun('Harmony 650', h650, {});

  assert.equal(unasked.result.outcome, 'dry run');
  assert.deepEqual(h650.asked, []);
  assert.equal(unasked.lines.some((line) => line.startsWith('saved delays')), false);

});

test('an observer of the saved delays that throws does not stop the write: the run ends as the same run with a quiet observer', async () => {

  const quiet = await dryRun('Harmony 650', standIn('Harmony 650', { settings: STORE }), { onSavedDelays: () => {} });
  const stand = standIn('Harmony 650', { settings: STORE });
  let called = 0;
  const loud = await dryRun('Harmony 650', stand, {
    onSavedDelays: () => {
      called += 1;
      throw new Error('the screen failed');
    },
  });

  assert.equal(called, 1);
  assert.deepEqual(loud.result, quiet.result);
  assert.deepEqual(loud.lines, quiet.lines);
  assert.equal(stand.remote.calls.at(-1), 'close');

});

// ---------------------------------------------------------------------------------------------------
// A remote that differs from its adoption record
// ---------------------------------------------------------------------------------------------------

/** A Harmony One adopted off its stand in, then changed: the trailer checksum's stored word, one bit. */
async function adoptedAndChanged() {

  const stand = standIn('Harmony One');
  const record = readAdoptionRecord(JSON.parse(JSON.stringify(await adoptRemote(stand.remote, profileFor(stand.on.product)))));
  const copy = bytesOfContent(heldBy(record));
  const at = stand.held.length - TRAILER_CHECKSUM_OFFSET;

  stand.flash[stand.base + at] = stand.flash[stand.base + at]! ^ 0x01;
  stand.remote.calls.length = 0;

  return { stand, record, copy, at };

}

/** A dry run through the record, as `AdoptedConfigWrite` states it, with what the caller adds. */
async function throughTheRecord(
  setup: Awaited<ReturnType<typeof adoptedAndChanged>>,
  more: Pick<AdoptedConfigWrite, 'checks' | 'whenTheRemoteDiffers' | 'onDiffering'>,
): Promise<ConfigWriteResult> {

  const { stand, record, copy } = setup;

  return writeConfiguration({
    config: { name: 'the build', bytes: builtAt('Harmony One', BUILT_AT) },
    region: { name: 'the record', bytes: copy },
    adopted: {
      model: record.model,
      identity: unitIdentityFromText(record.unit),
      firmware: record.firmware,
    },
    stamp: { kind: 'as-is' },
    commit: false,
    invalidate: true,
    restart: true,
    open: async () => ({ remote: stand.remote as unknown as HarmonyRemote, productId: stand.on.product }),
    saveStamped: () => {},
    say: () => {},
    ...more,
  });

}

test('a write asked to go on over a remote that differs hands over the record\'s copy with the remote\'s own bytes where it lands, once, before anything changes', async () => {

  const setup = await adoptedAndChanged();
  const handed: Uint8Array[] = [];
  const result = await throughTheRecord(setup, {
    checks: 'fast',
    whenTheRemoteDiffers: 'write',
    onDiffering: (region) => handed.push(Uint8Array.from(region)),
  });

  assert.equal(result.outcome, 'dry run');
  assert.equal(handed.length, 1);

  // As long as the record's copy, and different from it in exactly the byte changed on the remote, which it
  // holds as the remote does: what the caller's record has to say the remote held.
  const region = handed[0]!;
  const differing = [...region.keys()].filter((k) => region[k] !== setup.copy[k]);

  assert.equal(region.length, setup.copy.length);
  assert.deepEqual(differing, [setup.at]);
  assert.equal(region[setup.at], setup.stand.flash[setup.stand.base + setup.at]);

  // Reads and nothing else reached the remote.
  assert.deepEqual(setup.stand.remote.calls.filter((call) => !/^(drainLeftovers|getVersion|readUnitIdentity|readFlash|close)$/.test(call)), []);

});

test('stopped, the default, the same remote ends the write with RemoteDiffers and hands nothing over', async () => {

  for (const whenTheRemoteDiffers of ['stop', undefined] as const) {
    const setup = await adoptedAndChanged();
    const handed: Uint8Array[] = [];

    await assert.rejects(
      () => throughTheRecord(setup, {
        checks: 'fast',
        ...(whenTheRemoteDiffers === undefined ? {} : { whenTheRemoteDiffers }),
        onDiffering: (region) => handed.push(region),
      }),
      (error: unknown) => error instanceof RemoteDiffers && error instanceof ConfigWriteRefusal,
    );
    assert.equal(handed.length, 0);
  }

});

test('on the full sequence the same remote is refused whatever was asked, as a refusal that is not RemoteDiffers, and nothing is handed over', async () => {

  for (const checks of ['full', undefined] as const) {
    const setup = await adoptedAndChanged();
    const handed: Uint8Array[] = [];

    await assert.rejects(
      () => throughTheRecord(setup, {
        ...(checks === undefined ? {} : { checks }),
        whenTheRemoteDiffers: 'write',
        onDiffering: (region) => handed.push(region),
      }),
      (error: unknown) => error instanceof ConfigWriteRefusal && !(error instanceof RemoteDiffers),
    );
    assert.equal(handed.length, 0);
  }

});

test('a remote that holds what its record says hands nothing over: the control for the differing one', async () => {

  const setup = await adoptedAndChanged();

  // The change undone, so the remote is as it was adopted.
  setup.stand.flash[setup.stand.base + setup.at] = setup.stand.flash[setup.stand.base + setup.at]! ^ 0x01;

  const handed: Uint8Array[] = [];
  const result = await throughTheRecord(setup, {
    checks: 'fast',
    whenTheRemoteDiffers: 'write',
    onDiffering: (region) => handed.push(region),
  });

  assert.equal(result.outcome, 'dry run');
  assert.equal(handed.length, 0);

});

test('an observer of the differing remote that throws stops the write with what it threw, the remote sent reads alone', async () => {

  const setup = await adoptedAndChanged();
  const thrown = new Error('the record could not be kept');

  await assert.rejects(
    () => throughTheRecord(setup, {
      checks: 'fast',
      whenTheRemoteDiffers: 'write',
      onDiffering: () => {
        throw thrown;
      },
    }),
    (error: unknown) => error === thrown,
  );

  // The handle is closed and nothing but reads was sent.
  assert.equal(setup.stand.remote.calls.at(-1), 'close');
  assert.deepEqual(setup.stand.remote.calls.filter((call) => !/^(drainLeftovers|getVersion|readUnitIdentity|readFlash|close)$/.test(call)), []);

});
