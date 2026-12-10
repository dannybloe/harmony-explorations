/**
 * The remote's own delay fixing on the Harmony 600, 650, 665 and 700: the save records, the defaults and the restore of
 * the delays saved on the remote, read off Logitech's compiles and built into a configuration of ours,
 * `fourSlotDelaySaves`, `fourSlotDelayRestore` and `withFourSlotDelaySaves`.
 *
 * **What the reading rests on.** Over the 22 compiles of `ARCH14_22_FAMILY` and Logitech's one compile of two devices
 * and no activity, every delay variable a device carries has a save record and is read back by the restore, 290 of
 * 290. The two readers share nothing: the save records are found by their cases and joined to a variable by the key
 * its identifier gives, `delaySaveKey`, and the restore is walked from the list the start calls. So each delay the
 * restore reads back having a save record under the same key, of the same kind and for the same variable is a closure
 * of two ends, and with it the key rule of the wiring's lists, which the join assumes and the restore's own key confirms.
 *
 * **The menu Help held opens is read by a third walk**, `fourSlotDelayMenu`, from Help's repeat in the idle entry
 * through the confirmation, the picker and each device's screens to the save record each delay screen's Done saves
 * through. On the same 23 compiles every one of the 145 devices' two delay screens saves through the record
 * `fourSlotDelaySaves` finds for that delay, of the same kind and variable, "-" and "+" bound to 10 and 450 in steps of
 * 10 and to 0 and 20 in steps of 5, and every activity's key map binds Help's repeat to the same confirmation.
 *
 * **The build is read back by the same readers**: the Harmony 650's test setup built from its document, every device
 * saved and restored under the key its number gives, 1 to 7, power on first, in the order of the devices' numbers;
 * the defaults holding the delays the document states; the menu walked as Logitech's is, its screens drawing our
 * words, and the wiring's own check holding the start that calls the restore and the idle entry that binds Help's
 * repeat. **The control** is the same document built with the delay fixing left out, `delayFixing` false: no save
 * record, no restore, no menu, and the start going straight to the idle entry.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { ARCH14_22_FAMILY, require_, sampled, skipUnless, slow } from '@freeharmony-sdk/lab';
import { buildFromRecipe, type Container, parse } from '../../../src/index.ts';
import { stateVariables } from '../../../src/inventory/statevariables.ts';
import { valueMaps } from '../../../src/container/valuemap.ts';
import { checkWiring, describeWiring } from '../../../src/families/harmony-600-650-700/wiring.ts';
import { takeApart } from '../../../src/assembly/frame.ts';
import { overflowingLists, queueRun } from '../../../src/container/queue.ts';
import {
  type DelayMenuRead,
  delaySaveKey,
  fourSlotDelayMenu,
  fourSlotDelayRestore,
  fourSlotDelaySaves,
  INTER_DEVICE_SAVED,
} from '../../../src/families/harmony-600-650-700/delayfixing.ts';
import { modeRecords, modeTable, stateTable, taggedList } from '../../../src/container/sections.ts';
import { characterMap, screenStrings } from '../../../src/screens/text.ts';
import { archSlot } from '../../../src/container/slots.ts';
import { FIRST_DEVICE_IDENTIFIER } from '../../../src/shared/core.ts';
import '../../../src/support/resources.node.ts';

/** Logitech's compiles the readers walk: the family's pair on a step, all 22 in the slow tier, and the one of no activity. */
const WALKED = [...sampled(ARCH14_22_FAMILY), 'harvest_650_two_devices'];
const WHOLE = WALKED.length === ARCH14_22_FAMILY.full.length + 1;

const containerOf = (name: string): Container => parse(require_(name));

/** The delay variables a configuration's devices carry, by their labels. */
function delayVariables(c: Container): { index: number; label: string }[] {
  return stateVariables(c)
    .filter((one) => /^(PowerOnDelay|InterDeviceDelay)_[0-9]+$/.test(one.label))
    .map((one) => ({ index: one.index, label: one.label }));
}

test('the key a delay is saved under is the identifier\'s last five digits, or its last four where five pass 65535', () => {
  assert.equal(delaySaveKey(44063548), 63548);
  assert.equal(delaySaveKey(92595307), 5307);
  assert.equal(delaySaveKey(83908301), 8301);
  assert.equal(delaySaveKey(FIRST_DEVICE_IDENTIFIER + 1), 1);
  assert.equal(delaySaveKey(FIRST_DEVICE_IDENTIFIER + 65_535), 65_535);
});

test('on every compile of Logitech\'s each device delay is saved and read back at start, under the key its identifier gives',
  skipUnless(...WALKED), () => {

    let delays = 0;
    let restored = 0;
    for (const name of WALKED) {
      const c = containerOf(name);
      const variables = delayVariables(c);
      const saves = fourSlotDelaySaves(c);
      const restore = fourSlotDelayRestore(c);
      assert.ok(restore !== undefined, name);

      // Every delay variable has its save record, and the restore reads each back once.
      assert.deepEqual(saves.map((one) => one.variable).sort((a, b) => a - b), variables.map((one) => one.index).sort((a, b) => a - b), name);
      assert.equal(restore.delays.length, variables.length, name);
      for (const delay of restore.delays) {
        const save = saves.find((one) => one.variable === delay.variable);
        assert.ok(save !== undefined, `${name}: variable ${delay.variable}`);
        assert.equal(delay.key, save.key, `${name}: variable ${delay.variable}`);
        assert.equal(delay.kind, save.kind, `${name}: variable ${delay.variable}`);
      }
      // The temporary is none of the delays.
      assert.equal(variables.some((one) => one.index === restore.temporary), false, name);
      delays += variables.length;
      restored += restore.delays.length;
    }
    if (WHOLE) assert.deepEqual({ delays, restored }, { delays: 290, restored: 290 });

  });

/**
 * Each delay screen of a menu joined to the save record `fourSlotDelaySaves` found for it: the same variable and kind,
 * the bounds and steps Logitech's screens have. Answers how many delay screens joined.
 */
function joinedToSaves(c: Container, menu: DelayMenuRead, name: string): number {

  const saves = fourSlotDelaySaves(c);
  let joined = 0;
  for (const device of menu.devices) {
    for (const [kind, screen] of [['power on', device.powerOn], ['inter device', device.interDevice]] as const) {
      const save = saves.find((one) => one.record === screen.record);
      assert.deepEqual(save && { variable: save.variable, kind: save.kind }, { variable: screen.variable, kind }, `${name}: mode ${screen.mode}`);
      const bounds = kind === 'power on' ? { low: 10, high: 450, step: 10 } : { low: 0, high: 20, step: 5 };
      assert.deepEqual({ low: screen.low, high: screen.high, step: screen.step }, bounds, `${name}: mode ${screen.mode}`);
      joined += 1;
    }
  }

  return joined;

}

test('on every compile of Logitech\'s Help held opens the menu, and each delay screen\'s Done saves through that delay\'s record',
  skipUnless(...WALKED), () => {

    let devices = 0;
    let joined = 0;
    for (const name of WALKED) {
      const c = containerOf(name);
      const menu = fourSlotDelayMenu(c);
      assert.ok(menu !== undefined, name);
      assert.equal(menu.everyActivity, true, name);
      assert.equal(menu.devices.length * 2, fourSlotDelaySaves(c).length, name);
      devices += menu.devices.length;
      joined += joinedToSaves(c, menu, name);
    }
    if (WHOLE) assert.deepEqual({ devices, joined }, { devices: 145, joined: 290 });

  });

const H650_TEST = JSON.parse(readFileSync(fileURLToPath(new URL('../../references/h650-test.json', import.meta.url)), 'utf8'));
const BUILT = new Map<boolean, Container>();

/**
 * The Harmony 650's test setup built with the help, and with the delay fixing or without, once each per run; All Off's
 * offer, which the delay fixing makes room for, left out, so what is measured here is the delay fixing alone, the
 * offer being `fixoffer.test.ts`'s.
 */
function builtTestSetup(delayFixing: boolean): Container {

  const held = BUILT.get(delayFixing);
  if (held !== undefined) return held;
  const built = buildFromRecipe(H650_TEST, {
    builtAt: '2026-11-01T12:00:00',
    delayFixing,
    fixOffer: false,
  });
  assert.equal(built.kind, 'configuration');
  const c = parse((built as { bytes: Uint8Array }).bytes);
  BUILT.set(delayFixing, c);

  return c;

}

test('a configuration of ours saves and restores every device\'s two delays under the key its number gives, read back as Logitech\'s',
  slow(), () => {

    const c = builtTestSetup(true);
    const devices = H650_TEST.devices.length as number;
    const saves = fourSlotDelaySaves(c);
    const restore = fourSlotDelayRestore(c);
    assert.ok(restore !== undefined);

    // Device k of the document, numbered k as it states no ids, keys k: power on, then inter device, in number order.
    const keys = Array.from({ length: devices }, (_, k) => k + 1);
    assert.deepEqual(restore.delays.map((one) => `${one.key} ${one.kind}`), keys.flatMap((key) => [`${key} power on`, `${key} inter device`]));
    assert.equal(saves.length, 2 * devices);
    for (const delay of restore.delays) {
      const save = saves.find((one) => one.variable === delay.variable);
      assert.deepEqual(save && { key: save.key, kind: save.kind }, { key: delay.key, kind: delay.kind });
      assert.equal(delaySaveKey(save!.identifier), delay.key);
    }

    // Each default holds the delay the configuration states, and the save records save only the delays' values.
    const byLabel = new Map(stateVariables(c).map((one) => [one.label, one]));
    for (const save of saves) {
      const property = save.kind === 'power on' ? 'PowerOnDelay' : 'InterDeviceDelay';
      const own = byLabel.get(`${property}_${save.identifier}`)?.record?.first;
      assert.equal(byLabel.get(`Default${property}_${save.identifier}`)?.record?.first, own, `${property}_${save.identifier}`);
      const cases = valueMaps(c)![save.record]!.entries.length;
      assert.equal(cases, save.kind === 'power on' ? 451 : 21);
    }
    assert.equal(INTER_DEVICE_SAVED, 0x8000);

    // The start calls it, as the wiring's own rebuild holds.
    assert.equal(describeWiring(takeApart(c)).settings.delayRestore, true);
    checkWiring(c);

  });

test('a configuration of ours opens the menu from Help held as Logitech\'s do, a device a corner in number order, drawn in our words',
  slow(), () => {

    const c = builtTestSetup(true);
    const menu = fourSlotDelayMenu(c);
    assert.ok(menu !== undefined);
    assert.equal(menu.everyActivity, true);
    assert.equal(joinedToSaves(c, menu, 'h650-test'), 2 * H650_TEST.devices.length);
    assert.equal(describeWiring(takeApart(c)).settings.delayFixing, true);

    // Device k of the document is the picker's corner k, its delay screens saving under key k.
    const saves = fourSlotDelaySaves(c);
    assert.deepEqual(
      menu.devices.map((device) => saves.find((one) => one.record === device.powerOn.record)?.key),
      H650_TEST.devices.map((_: unknown, k: number) => k + 1),
    );

    // The words each screen draws, the first device's.
    const strings = screenStrings(c, characterMap(c));
    const records = modeRecords(c)!;
    const wordsOf = (mode: number): string[] => strings
      .filter((one) => records[mode]?.pages.some((page) => page.program === one.program))
      .map((one) => one.text);
    const first = menu.devices[0]!;
    assert.deepEqual(wordsOf(menu.confirm), ['Delay Fixing', 'Change how long the', 'remote waits for a', 'device?', 'No', 'Yes', 'Exit']);
    assert.deepEqual(wordsOf(menu.picker).slice(0, 9), ['Select device', '1', '/', '2', 'LG TV', 'Plasma', 'Denon', 'KPN', 'Exit']);
    assert.deepEqual(wordsOf(first.screen), ['LG TV', 'Set to default', 'Change Delay', 'Back']);
    assert.deepEqual(wordsOf(first.choice), ['LG TV', 'Power On Delay', 'Inter-device Delay', 'Back']);
    assert.deepEqual(wordsOf(first.powerOn.mode), ['Power On delay', 'How long the LG TV', 'needs after it is', 'switched on', '-', '+', 'Done']);
    assert.deepEqual(wordsOf(first.interDevice.mode), ['Inter-device delay', 'How long the LG TV', 'needs between two', 'commands', '-', '+', 'Done']);
    assert.deepEqual(wordsOf(first.defaulted), ['Delay Fixing', 'The LG TV\'s delays', 'are back to their', 'defaults.', 'OK']);

  });

test('the control: with the delay fixing left out nothing is saved or restored, no menu opens, and the start goes straight to the idle entry',
  slow(), () => {

    const c = builtTestSetup(false);
    assert.deepEqual(fourSlotDelaySaves(c), []);
    assert.equal(fourSlotDelayRestore(c), undefined);
    assert.equal(fourSlotDelayMenu(c), undefined);
    assert.equal(describeWiring(takeApart(c)).settings.delayRestore, false);
    assert.equal(describeWiring(takeApart(c)).settings.delayFixing ?? false, false);

  });

test('what the delay fixing costs the Harmony 650\'s test setup: lists, records, variables, screens, the restore far from the queue\'s top',
  slow(), () => {

    const without = builtTestSetup(false);
    const c = builtTestSetup(true);
    const restore = fourSlotDelayRestore(c)!;
    const menu = fourSlotDelayMenu(c)!;
    const devices = H650_TEST.devices.length as number;
    const screenPrograms = (one: Container): number => one.pointerArray(archSlot(14, 11))?.length ?? 0;

    // Per device two records and their 451 and 21 lists, two defaults, and four restore lists a delay; one temporary
    // and the restore's own list besides. The menu: 25 lists its screens share, "-" and "+" and their rounding for
    // both delays, leaving and Help's repeat, and 16 a device; two working values; two screens and five a device; and
    // the two programs drawing a working value.
    assert.deepEqual(
      {
        lists: (c.actionLists()?.length ?? 0) - (without.actionLists()?.length ?? 0),
        records: (valueMaps(c)?.length ?? 0) - (valueMaps(without)?.length ?? 0),
        named: stateVariables(c).length - stateVariables(without).length,
        variables: (stateTable(c)?.count ?? 0) - (stateTable(without)?.count ?? 0),
        modes: (modeTable(c)?.addresses.length ?? 0) - (modeTable(without)?.addresses.length ?? 0),
        programs: screenPrograms(c) - screenPrograms(without),
      },
      {
        lists: devices * (451 + 21) + devices * 2 * 4 + 1 + 25 + 16 * devices,
        records: 2 * devices,
        named: 2 * devices,
        variables: 2 * devices + 1 + 2,
        modes: 2 + 5 * devices,
        programs: 2,
      },
    );
    assert.equal((stateTable(c)?.count ?? 0) <= 128, true);
    assert.equal(menu.confirm, modeTable(without)?.addresses.length);
    // The restore's peak: one a delay and four more, 18 of the queue's 40 for seven devices, as Logitech's compile of the
    // same seven devices peaks, and its compile of eight at 20.
    assert.equal(queueRun(c, restore.list)?.peak, 2 * devices + 4);
    assert.deepEqual(overflowingLists(c), []);

    // The menu's deepest list is a delay screen's "-", 10 of the 40, as on Logitech's compile of the Harmony 650 read.
    const records = modeRecords(c)!;
    const modes = [menu.confirm, menu.picker, ...menu.devices.flatMap((one) => [
      one.screen,
      one.choice,
      one.defaulted,
      one.powerOn.mode,
      one.interDevice.mode,
    ])];
    const bound = modes.flatMap((mode) => [
      ...records[mode]!.entries,
      ...records[mode]!.pages.flatMap((page) => taggedList(c, page.list)?.entries ?? []),
    ]);
    const lists = [menu.hold, ...bound.filter((one) => one.opcode === 0x7f).map((one) => one.operand)];
    assert.equal(Math.max(...lists.map((list) => queueRun(c, list)?.peak ?? 0)), 10);

  });
