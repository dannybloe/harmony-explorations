/**
 * **As many devices as a Harmony 600, 650, 665 or 700 itself takes**: sixteen by the firmware's infrared queue,
 * `FOUR_SLOT_DEVICES_AT_MOST`, where Logitech's software allowed five to ten, and fewer where the state variables run out
 * first, counted before the build, `fourSlotVariableCount`.
 *
 * **What is claimed.**
 *
 * 1. **The count is the build's**: on each model's test setup and on the 650's arranged and named documents, the
 *    variables counted equal those of the built file's state table.
 * 2. **The check and the build agree at the edge**, on the Harmony 650's test setup cut to one activity and filled with
 *    copies of its smallest device: eleven devices need 128 variables, which the check lists nothing for and the build
 *    builds, its state table holding 128; a twelfth needs 136, which the check lists over the limit and the build
 *    refuses in the same words.
 * 3. **Sixteen is the device count and the variables decide below it**: every model answers 16 as its most devices, a
 *    Harmony 600 takes a sixth device where Logitech's software stopped at five, sixteen copies are refused by the
 *    variables in the check and the build alike, and a seventeenth device is refused by the count.
 *
 * **What is not claimed.** What the remote does with them: nothing here has been written to a unit.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { slow } from '@freeharmony-sdk/lab';

import '../../../src/support/resources.node.ts';
import { buildFromRecipe, capabilitiesOf, parse, type Recipe } from '../../../src/node.ts';
import { carriedCatalogue, stateTable } from '../../../src/internal.ts';
import { recipeToBuild } from '../../../src/recipe/recipe.ts';
import * as recipe from '../../../src/recipe/toolkit.ts';
import { fourSlotVariableCount } from '../../../src/families/harmony-600-650-700/variablecount.ts';
import { builtConfiguration } from '../../references/built.ts';
import {
  referenceBuilt,
  referenceBuiltAt,
  referenceCutTo,
  referenceDocument,
  sharedBuilt,
  sharedDocument,
  type SharedDocument,
} from '../../references/shared.ts';

type Json = Record<string, any>;

const REFERENCE = 'h650-test';

/** The device copied to fill a document, the smallest of the test setup's: power, one input and its delays. */
const COPIED = 'Switch';

/** The 650's test setup cut to one activity and its devices, with copies of `COPIED` up to `count` devices. */
function filled(count: number): Json {

  const whole = referenceDocument(REFERENCE) as Json;
  const cut = structuredClone(referenceCutTo(whole as Recipe, ['TV kijken'])) as Json;
  const devices = cut.devices as Json[];
  const copied = (whole.devices as Json[]).find((one) => one.name === COPIED)!;
  if (!devices.some((one) => one.name === COPIED)) devices.push(structuredClone(copied));
  for (let k = devices.length + 1; k <= count; k += 1) devices.push({ ...structuredClone(copied), name: `${COPIED} ${k}` });

  return cut;

}

/** The variables a document's build is counted to use, exactly. */
function counted(json: unknown): number | undefined {

  const read = recipeToBuild(recipe.open(json as Recipe), 'the count', 'compiled');
  const skin = read.model.skin;
  assert.ok(skin !== undefined, 'the document states its skin');

  return fourSlotVariableCount(read, skin, carriedCatalogue(read), { exact: true })?.count;

}

/** What the check lists over the limit. */
function overLimit(json: unknown): string[] {
  return recipe
    .check(recipe.open(json as Recipe))
    .filter((one) => one.code === 'over-limit')
    .map((one) => one.message);
}

test('the variables counted before the build are the built file\'s, on every model\'s test setup and on the 650\'s arranged and named documents', slow(), () => {

  for (const reference of ['h600-five', 'h650-test', 'h665-test', 'h700-test-bright']) {
    const built = stateTable(parse(referenceBuilt(reference).bytes))?.count;
    assert.equal(counted(referenceDocument(reference)), built, reference);
  }
  const named: readonly SharedDocument[] = ['h650-arranged', 'h650-arranged-otherwise', 'h650-names'];
  for (const name of named) {
    const built = stateTable(parse(sharedBuilt(name).bytes))?.count;
    assert.equal(counted(sharedDocument(name)), built, name);
  }

});

test('the check and the build agree on the Harmony 650 at the edge: eleven of its smallest devices fit in 128 variables, a twelfth needs 136', slow(), () => {

  const at = referenceBuiltAt(REFERENCE);

  // Eleven: nothing listed, built, and the state table full to the last index a write names.
  const eleven = filled(11);
  assert.deepEqual(overLimit(eleven), []);
  assert.equal(counted(eleven), 128);
  assert.equal(stateTable(parse(builtConfiguration(eleven, { builtAt: at, record: false }).bytes))?.count, 128);

  // Twelve: listed over the limit, and the build refuses it in the same words, before anything is assembled.
  const twelve = filled(12);
  const said = 'a Harmony 650 holds 128 state variables, and a build of these 12 devices and 1 activities needs 136';
  assert.deepEqual(overLimit(twelve), [said]);
  assert.throws(
    () => buildFromRecipe(twelve, { builtAt: at, record: false }),
    (error: unknown) => error instanceof Error && error.message.includes(said),
  );

});

test('every model takes sixteen devices by count, the variables refusing sixteen of the smallest, and a seventeenth is over the count', slow(), () => {

  for (const model of ['harmony-600', 'harmony-650', 'harmony-665', 'harmony-700'] as const) {
    assert.equal(capabilitiesOf(model)?.properties.maxDevices, 16, model);
  }

  // A sixth device on a Harmony 600, where Logitech's software allowed five: taken.
  const five = referenceDocument('h600-five') as Json;
  const six = recipe.open(five as Recipe);
  const kodi = (five.devices as Json[]).find((one) => one.name === 'Kodi')!;
  const carried = { source: 'archive', entry: kodi.device, definition: kodi.definition, protocols: [] };
  assert.doesNotThrow(() => recipe.addDevice(six, { name: 'Kodi upstairs', device: carried }));

  // Sixteen of the smallest: within the count, refused by the variables in the check and the build alike.
  const sixteen = filled(16);
  const said = 'a Harmony 650 holds 128 state variables, and a build of these 16 devices and 1 activities needs 168';
  assert.deepEqual(overLimit(sixteen), [said]);
  assert.throws(
    () => buildFromRecipe(sixteen, { builtAt: referenceBuiltAt(REFERENCE), record: false }),
    (error: unknown) => error instanceof Error && error.message.includes(said),
  );

  // A seventeenth: over the count, at the change and in the check.
  const seventeen = filled(17);
  assert.ok(overLimit(seventeen).includes('a Harmony 650 holds 16 devices, and the document holds 17'));
  const full = filled(16);
  const opened = recipe.open(full as Recipe);
  const copied = (full.devices as Json[]).find((one) => one.name === COPIED)!;
  assert.throws(
    () => recipe.addDevice(opened, {
      name: 'One more',
      device: { source: 'archive', entry: copied.device, definition: copied.definition, protocols: [] },
    }),
    (error: unknown) => error instanceof recipe.ChangeRefused && error.reason === 'over-limit' && /holds 16 devices/.test(error.message),
  );

});
