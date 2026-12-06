/**
 * **A Harmony 300 or 350 read back lists only its real devices**: `devices`, `beginTakeover` and `finishTakeover` leave
 * out a group no device of its own is on, `emptyDeviceSlots` in `inventory/devicekeys.ts`.
 *
 * **Why it is needed.** A configuration of this family holds an infrared group for every device key and press, eight
 * on a Harmony 350 and on a build of ours for either model, four on a Harmony 300 as Logitech's service compiles it,
 * whether a device is on it or not. Read
 * back, a document of two devices came out as eight, six of them empty groups with no name, no code and no variable,
 * and finishing the takeover reported those six as left out. An application showing a person's devices after reading
 * their remote would have shown six that do not exist.
 *
 * **What marks an empty slot**: no code, **and** no key map of its own selected by the group's device key. Over the
 * nine configurations of the family the lab holds, 20 groups hold no code. 17 of those are selected by no key. 2 are
 * selected for a map of their own, `h350_programmed_config` group 3 and `h350_three_devices_config` group 3, so they are
 * devices with no code and are kept. And 1, `h350_issue37_config` group 6, the bottom left key's long press, selects
 * map 1, which the top right key's short press selects for the device on group 1, with codes: that is the device on
 * group 1 on a second key, not a device of its own, so its group is a slot left empty. Codeless groups are real devices on the other families too, a named one on the
 * bench Harmony 600's configuration and two unnamed ones on the Harmony 665's as found, so the rule asks a reader's
 * table by architecture, `DEVICE_KEY_SLOTS`, and only the Harmony 300 and 350 have an entry.
 *
 * **The index**: a device read keeps its group, which is its key and press, and every caller finds a device by its
 * group, the takeover through its own map from group to place, so nothing is renumbered; the groups kept are asserted
 * here.
 *
 * **The controls**, each a string replacement in `devicekeys.ts` or `devices.ts` restored from a copy: with the map
 * condition dropped, an empty slot being any codeless group, the per configuration test failed on the two codeless
 * devices vanishing; with the shared map condition dropped, it failed on `h350_issue37_config` keeping group 6; with
 * the rule dropped, the built documents' tests failed on 8 devices on both models.
 * The other families' counts held under both, as they must, since the table has no entry for them.
 *
 * Scope: the Harmony 300 and 350 by their family's table; the Harmony 600, 650, 665 and 700 and the Harmony One only as
 * read unchanged. Not checked on the Harmony 880 and 885 or the remotes no family serves, whose architectures have no
 * entry and so read as before.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';

import { load, require_, skipUnless, skipWithoutLab } from '@freeharmony-sdk/lab';

import '../../src/support/resources.node.ts';
import {
  beginTakeover,
  buildFromRecipe,
  devices,
  finishTakeover,
  parse,
  recipe,
  type CarriedDevice,
  type Recipe,
  type RecipeDevice,
} from '../../src/node.ts';
import { irGroups } from '../../src/internal.ts';
import { mapSelectedByDeviceKey } from '../../src/inventory/devicekeys.ts';

const REFERENCES = new URL('../references/', import.meta.url);

/** The Harmony 350's test setup, opened: eight devices on all eight presses, their definitions carried. */
const h350Test = (): Recipe => recipe.open(JSON.parse(readFileSync(new URL('h350-test.json', REFERENCES), 'utf8')));

/**
 * A document of `model` made the way an application makes one, by name alone, holding the test setup's LG TV and KPN,
 * added in that order, so each takes the next free device key: the top left and the top right, groups 0 and 1.
 */
function twoDevices(model: string): Recipe {

  const reference = h350Test();
  let document = recipe.create({ name: model });

  for (const name of ['LG TV', 'KPN']) {
    const from = reference.devices.find((one) => one.name === name)!;
    const device = {
      source: 'library' as const,
      entry: from.device,
      definition: from.definition!,
      protocols: reference.protocols ?? [],
    };
    document = recipe.addDevice(document, { name, device }).document;
  }

  return document;

}

/** A document's device as a source would hand it to be chosen. */
const asChoice = (device: RecipeDevice): CarriedDevice => ({
  source: 'archive',
  entry: device.device,
  definition: device.definition!,
  protocols: [],
});

for (const [model, allocated] of [['Harmony 350', 8], ['Harmony 300', 8]] as const) {
  test(`a ${model} document of two devices, built and read back, lists two devices on groups 0 and 1, and its takeover two with none left out`, () => {

    const document = twoDevices(model);
    const built = buildFromRecipe(document, { builtAt: '2026-12-06T09:00:00' });
    assert.equal(built.kind, 'configuration');

    const c = parse((built as { bytes: Uint8Array }).bytes);

    // The file holds a group for every press all the same: eight on both models, since a build of ours gives the
    // Harmony 300 the long presses Logitech's service does not, `LONG_PRESS_GROUP_BASE`.
    assert.equal(c.architecture, 16);
    assert.equal(irGroups(c)?.length, allocated);

    const read = devices(c);
    assert.deepEqual(
      read.map((one) => [one.group, one.name]),
      [[0, 'LG_TV'], [1, 'KPN']],
    );

    const takeover = beginTakeover(c);
    assert.deepEqual(
      takeover.devices.map((one) => [one.index, one.name, one.key]),
      [
        [0, 'LG TV', { place: 0, press: 'short' }],
        [1, 'KPN', { place: 1, press: 'short' }],
      ],
    );

    const finished = finishTakeover(takeover, {
      model: document.model,
      devices: document.devices.map((device, index) => ({ device: index, chosen: asChoice(device) })),
    });
    assert.deepEqual(finished.left.filter((one) => one.left === 'device-left-out'), []);
    assert.deepEqual(
      finished.document.devices.map((one) => one.name),
      ['LG TV', 'KPN'],
    );

  });
}

/**
 * One deflated or stored entry of a ZIP by name, through its central directory: another owner's Harmony 350
 * configuration arrived as the archive Logitech's client keeps, and the codec reads no ZIP of that kind, so this test
 * reads its one entry itself, as `noscreenrouting.test.ts` does.
 */
function zipEntry(bytes: Uint8Array, wanted: string): Uint8Array {

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  assert.ok(end >= 0, 'a ZIP end record');

  let at = view.getUint32(end + 16, true);
  for (let k = 0; k < view.getUint16(end + 10, true); k += 1) {
    const nameLength = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    if (name === wanted) {
      const local = view.getUint32(at + 42, true);
      const dataAt = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = bytes.subarray(dataAt, dataAt + view.getUint32(at + 20, true));
      return view.getUint16(at + 10, true) === 0 ? data.slice() : new Uint8Array(inflateRawSync(data));
    }
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }

  throw new Error(`no ${wanted} in the ZIP`);

}

/** A configuration of the lab by name, the one that arrived as a ZIP taken out of it. */
function labConfiguration(name: string) {

  const bytes = require_(name);

  return parse(name === 'h350_issue37_config' ? zipEntry(bytes, 'Result.EzHex') : bytes);

}

/**
 * Each configuration of the family the lab holds, with the groups `devices` lists on it. A group missing from a list
 * is an empty slot; the configurations of eight devices have none.
 */
const FAMILY_CONFIGURATIONS: readonly (readonly [string, readonly number[]])[] = [
  ['h350_config', [0, 1, 3]],
  ['h350_programmed_config', [0, 1, 2, 3]],
  ['h350_three_devices_config', [0, 1, 3]],
  ['h300_config', [0, 1]],
  ['h300_programmed_config', [0, 1, 2, 3]],
  ['h300_dvdr_config', [0, 1, 2, 3]],
  ['h350_stepped_config', [0, 1, 2, 3, 4, 5, 6, 7]],
  ['h350_held_input_config', [0, 1, 2, 3, 4, 5, 6, 7]],
  ['h350_issue37_config', [0, 1, 2, 3, 5]],
];

test('over the nine configurations of the Harmony 300 and 350 the lab holds, each lists exactly its real devices, the two codeless devices with a map of their own among them and not a key selecting another device', skipWithoutLab(), () => {

  const listed = FAMILY_CONFIGURATIONS.map((entry) => {

    const [name] = entry;
    const c = labConfiguration(name);
    const groups = devices(c).map((one) => one.group);

    // The takeover lists the same devices, by the same groups.
    assert.equal(beginTakeover(c).devices.length, groups.length, name);

    return [name, groups, irGroups(c)?.length] as const;

  });

  assert.deepEqual(
    listed.map((entry) => [entry[0], entry[1]]),
    FAMILY_CONFIGURATIONS,
  );

  // The counts: 18 groups left out of the 59 the nine files hold, eight on each Harmony 350 compiled by the current
  // service, seven on the one from 2017, and four on each 300.
  assert.deepEqual(
    listed.map((entry) => entry[2]),
    [8, 8, 8, 4, 4, 4, 8, 8, 7],
  );
  assert.deepEqual(
    listed.map((entry) => entry[1].length),
    [3, 4, 3, 2, 4, 4, 8, 8, 5],
  );

  // The two codeless devices: no code, and a map of their own selected by their key, so a device and not a slot.
  for (const [name, group, map] of [
    ['h350_programmed_config', 3, 2],
    ['h350_three_devices_config', 3, 3],
  ] as const) {
    const c = labConfiguration(name);
    const device = devices(c).find((one) => one.group === group);
    assert.equal(device?.codes, 0, name);
    assert.equal(mapSelectedByDeviceKey(c, group), map, name);
  }

  // The key selecting another device: group 6 holds no code and selects map 1, which group 1, a device with codes, is
  // selected for, so it is left out and group 1 is listed.
  const issue37 = labConfiguration('h350_issue37_config');
  const groups = irGroups(issue37) ?? [];
  assert.equal(groups[6]?.addresses.length, 0);
  assert.equal(mapSelectedByDeviceKey(issue37, 6), 1);
  assert.equal(mapSelectedByDeviceKey(issue37, 1), 1);
  assert.ok((groups[1]?.addresses.length ?? 0) > 0);

});

/**
 * Configurations of the other families with the devices `devices` listed on them before an empty slot was left out,
 * each holding a codeless group where one is in the lab: the bench Harmony 600's a named device with no code, group 2,
 * and the Harmony 665's as found two unnamed ones, groups 5 and 7. No Harmony One configuration in the lab holds one.
 */
const OTHER_FAMILIES: readonly (readonly [string, number, readonly number[]])[] = [
  ['h600_config', 4, [2]],
  ['h665_asfound_config', 10, [5, 7]],
  ['one_steps_config', 10, []],
  ['one_config', 5, []],
];

test('a Harmony 600, 665 and One configuration list exactly the devices they listed before, codeless groups included', skipUnless(...OTHER_FAMILIES.map((one) => one[0])), () => {

  for (const [name, count, codeless] of OTHER_FAMILIES) {

    const c = parse(load(name)!);
    const read = devices(c);

    assert.equal(read.length, count, name);
    assert.equal(beginTakeover(c).devices.length, count, name);
    assert.deepEqual(
      read.filter((one) => one.group !== undefined && one.codes === 0).map((one) => one.group),
      codeless,
      name,
    );

    // The table has no entry for these architectures, so no group of theirs is read as a device key's.
    assert.ok(read.every((one) => one.group === undefined || mapSelectedByDeviceKey(c, one.group) === undefined), name);

  }

});
