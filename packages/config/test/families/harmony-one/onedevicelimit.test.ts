/**
 * **As many devices as a Harmony One itself takes, 16**, `Family.devicesAtMost`, where Logitech's software allowed 15.
 *
 * **What is claimed.**
 *
 * 1. **A document of sixteen devices builds, and every device is on the remote.** Read off the built file: sixteen
 *    devices, each named as the document names it, each in an infrared group of its own from 0 to 15, the groups the
 *    firmware's infrared queue tells apart; every send of the configuration names one of those groups; and the device
 *    list offers sixteen rows.
 * 2. **The check, the changes and the build agree at the limit**: sixteen devices list nothing over the limit and the
 *    capability answer says 16; a seventeenth added is refused over the limit, a file of seventeen is listed as over
 *    it, and the build of that file refuses it, each in a sentence naming 16.
 *
 * **What is not claimed.** What the remote does with sixteen: nothing here has been written to a unit. The test setup
 * cut to one activity, with copies of one small device for the rest, since the claim is about the count.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { slow } from '@freeharmony-sdk/lab';

import '../../../src/support/resources.node.ts';
import { buildFromRecipe, capabilitiesOf, deviceListRows, devices, irGroups, parse, type Recipe } from '../../../src/node.ts';
import { SEND_INFRARED } from '../../../src/internal.ts';
import * as recipe from '../../../src/recipe/toolkit.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuiltAt, referenceCutTo, referenceDocument } from '../../references/shared.ts';

type Json = Record<string, any>;

const REFERENCE = 'one-test';

/** The device copied to fill the document, the smallest of the test setup's. */
const COPIED = 'Switch';

/** The test setup cut to one activity and its three devices, with copies of `COPIED` up to `count` devices. */
function document(count: number): Json {

  const cut = structuredClone(referenceCutTo(referenceDocument(REFERENCE) as Recipe, ['Kodi kijken'])) as Json;
  const devices = cut.devices as Json[];
  const copied = devices.find((one) => one.name === COPIED)!;
  for (let k = devices.length + 1; k <= count; k += 1) devices.push({ ...structuredClone(copied), name: `${COPIED} ${k}` });

  return cut;

}

test('a Harmony One document of sixteen devices builds with every device in a group of its own, 0 to 15, and on the device list', slow(), () => {

  const json = document(16);
  const c = parse(builtConfiguration(json, { builtAt: referenceBuiltAt(REFERENCE), record: false }).bytes);

  // Sixteen devices, in the document's order, each named as the document names it, a space spelt as the names of the
  // state variables spell it, and in the group of its place.
  const read = devices(c);
  assert.deepEqual(read.map((one) => one.name), (json.devices as Json[]).map((one) => one.name.replaceAll(' ', '_')));
  assert.deepEqual(read.map((one) => one.group), Array.from({ length: 16 }, (_, k) => k));
  assert.equal(irGroups(c)?.length, 16);

  // Every send names one of those groups, so none reaches past the queue's four bits.
  const sent = new Set((c.actionLists() ?? []).flatMap((list) => list.filter((one) => one.opcode === SEND_INFRARED).map((one) => one.operand >> 8)));
  assert.deepEqual([...sent].sort((a, b) => a - b), Array.from({ length: 16 }, (_, k) => k));

  // The device list the Devices key shows offers every one.
  assert.equal(deviceListRows(c).length, 16);

});

test('the check, the changes and the build of a Harmony One agree on 16 devices: the seventeenth is over the limit in each', slow(), () => {

  assert.equal(capabilitiesOf('harmony-one')?.properties.maxDevices, 16);

  // Sixteen: nothing over the limit, and a seventeenth added refused.
  const json = document(16);
  const sixteen = recipe.open(json);
  assert.deepEqual(recipe.check(sixteen).filter((one) => one.code === 'over-limit'), []);
  // The copied device again under a name of its own, as a catalogue search would carry it.
  const copied = (json.devices as Json[]).find((one) => one.name === COPIED)!;
  const carried = {
    source: 'archive',
    entry: copied.device,
    definition: copied.definition,
    protocols: [],
  };
  assert.throws(
    () => recipe.addDevice(sixteen, { name: 'One more', device: carried }),
    (error: unknown) => error instanceof recipe.ChangeRefused && error.reason === 'over-limit'
      && /holds 16 devices/.test(error.message),
  );

  // Seventeen in a file: listed over the limit, and the build refuses the same count.
  const seventeen = document(17);
  assert.deepEqual(
    recipe.check(recipe.open(seventeen)).filter((one) => one.code === 'over-limit').map((one) => one.message),
    ['a Harmony One holds 16 devices, and the document holds 17'],
  );
  assert.throws(
    () => buildFromRecipe(seventeen, { builtAt: referenceBuiltAt(REFERENCE), record: false }),
    /this model holds 16/,
  );

});
