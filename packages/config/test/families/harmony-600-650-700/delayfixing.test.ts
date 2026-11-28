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
 * of two ends, and with it the key rule of section 360, which the join assumes and the restore's own key confirms.
 *
 * **The build is read back by the same readers**: the Harmony 650's test setup built from its document, every device
 * saved and restored under the key its number gives, 1 to 7, power on first, in the order of the devices' numbers;
 * the defaults holding the delays the document states; and the wiring's own check holding the start that calls the
 * restore. **The control** is the same document built with the delay fixing left out, `delayFixing` false: no save
 * record, no restore, and the start going straight to the idle entry.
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
  delaySaveKey,
  fourSlotDelayRestore,
  fourSlotDelaySaves,
  INTER_DEVICE_SAVED,
} from '../../../src/families/harmony-600-650-700/delayfixing.ts';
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

const H650_TEST = JSON.parse(readFileSync(fileURLToPath(new URL('../../references/h650-test.json', import.meta.url)), 'utf8'));
const BUILT = new Map<boolean, Container>();

/** The Harmony 650's test setup built with the help, and with the delay fixing or without, once each per run. */
function builtTestSetup(delayFixing: boolean): Container {

  const held = BUILT.get(delayFixing);
  if (held !== undefined) return held;
  const built = buildFromRecipe(H650_TEST, {
    builtAt: '2026-11-01T12:00:00',
    delayFixing,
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

test('the control: with the delay fixing left out nothing is saved or restored, and the start goes straight to the idle entry', slow(), () => {
  const c = builtTestSetup(false);
  assert.deepEqual(fourSlotDelaySaves(c), []);
  assert.equal(fourSlotDelayRestore(c), undefined);
  assert.equal(describeWiring(takeApart(c)).settings.delayRestore, false);
});

test('what the saves and the restore cost the Harmony 650\'s test setup: lists, records and variables, the restore far from the queue\'s top',
  slow(), () => {

    const without = builtTestSetup(false);
    const c = builtTestSetup(true);
    const restore = fourSlotDelayRestore(c)!;
    const devices = H650_TEST.devices.length as number;

    // Per device two records and their 451 and 21 lists, two defaults, and four restore lists a delay; one temporary,
    // unnamed, and the restore's own list besides.
    assert.deepEqual(
      {
        lists: (c.actionLists()?.length ?? 0) - (without.actionLists()?.length ?? 0),
        records: (valueMaps(c)?.length ?? 0) - (valueMaps(without)?.length ?? 0),
        variables: stateVariables(c).length - stateVariables(without).length,
      },
      {
        lists: devices * (451 + 21) + devices * 2 * 4 + 1,
        records: 2 * devices,
        variables: 2 * devices,
      },
    );
    assert.equal(stateVariables(c).length <= 128, true);
    // The restore's peak: one a delay and four more, 18 of the queue's 40 for seven devices, as Logitech's compile of the
    // same seven devices peaks, and its compile of eight at 20.
    assert.equal(queueRun(c, restore.list)?.peak, 2 * devices + 4);
    assert.deepEqual(overflowingLists(c), []);

  });
