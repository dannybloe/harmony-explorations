/**
 * **An activity's devices are switched on in the order the document states**, `RecipeActivity.powerOrder`, built on the
 * Harmony One and on the Harmony 600, 650, 665 and 700 by the shared activity composer, `composeSetupActivity`.
 *
 * **What is claimed, and why each is believed.**
 *
 * 1. **The toolkit's check and the build agree**: TV kijken with its three devices in the reverse of the order it lists
 *    them, stated through the toolkit, lists nothing as not built and no error the document without it does not list,
 *    and the build takes it.
 * 2. **The start switches the devices on in that order, and puts them on their inputs in it**, read back with the
 *    takeover's reader of an activity's start: the box, the receiver and the television where the activity lists the
 *    television, the box and the receiver, and the receiver's input before the television's. That is the order
 *    Logitech's compiles of a Harmony One and a Harmony 650 follow for a stored power on order, the inputs in the order
 *    the devices are switched on. The control is the build without the order, read the same way. That is the order
 *    the build writes the inputs in; the spare Harmony One sent the receiver's input before the television's both with
 *    the television stated first and without an order, so what the remote sends the inputs in is not this order.
 * 3. **Nothing else moves**: the devices the start switches off and their order are the same, since on these remotes the
 *    order of switching off is All Off's, one list for the whole remote; and the two builds are the same length, since
 *    only the order of the start's writes changes.
 *
 * **Scope.** The test setups of the Harmony One and of the Harmony 600, 650, 665 and 700, each cut to TV kijken. Read in
 * configurations built here; no remote is involved. The order devices are switched off in is not built.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { slow } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import { beginTakeover, buildFromRecipe, parse, recipe, type Recipe } from '../../src/node.ts';
import type { TakeoverActivity, Takeover } from '../../src/recipe/takeover.ts';
import { referenceCutTo } from '../references/shared.ts';

const FOLDER = fileURLToPath(new URL('../references/', import.meta.url));
const INDEX = JSON.parse(readFileSync(join(FOLDER, 'references.json'), 'utf8')) as { name: string; builtAt?: string }[];

/** The references of the compiled families whose build switches an activity's devices on in its power order. */
const COMPILED = ['one-test', 'h650-test', 'h600-five', 'h665-test', 'h700-test-bright'] as const;

/** A reference cut to TV kijken, opened, so every device and activity has its id. */
function cut(name: string): Recipe {

  const json = JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')) as Recipe;

  return recipe.open(referenceCutTo(json, ['TV kijken']));

}

/** When a reference was built, the moment its builds here are made at. */
const builtAtOf = (name: string): string => INDEX.find((one) => one.name === name)!.builtAt!;

/** `document` with TV kijken's devices switched on in the reverse of the order it lists them, through the toolkit. */
function reversed(document: Recipe): Recipe {

  const activity = document.activities.find((one) => one.name === 'TV kijken')!;
  const idOf = (name: string): string => document.devices.find((one) => one.name === name)!.id!;
  const order = activity.devices.map((one) => idOf(one.device)).reverse();

  return recipe.setActivity(document, activity.id!, { powerOrder: order }).document;

}

/** A build of `document`, our record left out, its bytes and its takeover. */
function built(document: Recipe, builtAt: string): { bytes: Uint8Array; takeover: Takeover } {

  const made = buildFromRecipe(document, { builtAt, record: false });
  assert.equal(made.kind, 'configuration');
  const bytes = (made as { bytes: Uint8Array }).bytes;

  return { bytes, takeover: beginTakeover(parse(bytes)) };

}

/** What TV kijken's start does, by device name: the order it switches them on, their inputs, and what it switches off. */
function startOf(takeover: Takeover): { on: string[]; inputs: string[]; off: string[] } {

  const nameOf = (index: number): string => takeover.devices[index]!.name!;
  const activity = takeover.activities.find((one) => one.name === 'TV kijken') as TakeoverActivity;

  return {
    on: activity.switchesOn.map(nameOf),
    inputs: activity.inputs.map((one) => nameOf(one.device)),
    off: activity.switchesOff.map(nameOf),
  };

}

for (const name of COMPILED) {

  test(`the ${name} reference cut to TV kijken with its devices in the reverse order: the check lists nothing, and the start switches them on and puts them on their inputs in that order, and nothing else moves`, slow(), () => {

    const builtAt = builtAtOf(name);
    const before = cut(name);
    const after = reversed(before);

    // 1. Nothing not built, and no error the document before does not have.
    const errors = (document: Recipe): string[] => recipe
      .check(document)
      .filter((one) => one.severity === 'error')
      .map((one) => one.message);
    assert.deepEqual(recipe.check(after).filter((one) => one.code === 'not-built'), [], name);
    assert.deepEqual(errors(after), errors(before), name);

    // The control: without an order the start follows the order the activity lists its devices in.
    const plain = built(before, builtAt);
    const startBefore = startOf(plain.takeover);
    assert.deepEqual(startBefore.on, ['LG TV', 'KPN', 'Denon'], name);
    assert.deepEqual(startBefore.inputs, ['LG TV', 'Denon'], name);

    // 2. With it, the stated order, and the inputs in it.
    const ordered = built(after, builtAt);
    const startAfter = startOf(ordered.takeover);
    assert.deepEqual(startAfter.on, ['Denon', 'KPN', 'LG TV'], name);
    assert.deepEqual(startAfter.inputs, ['Denon', 'LG TV'], name);

    // 3. What the start switches off, and in which order, is All Off's and stays; the start is reordered in place.
    assert.deepEqual(startAfter.off, startBefore.off, name);
    assert.equal(ordered.bytes.length, plain.bytes.length, name);

  });

}

test('a power order stated with no change of order builds byte for byte what no order builds', slow(), () => {

  const before = cut('one-test');
  const activity = before.activities.find((one) => one.name === 'TV kijken')!;
  const idOf = (name: string): string => before.devices.find((one) => one.name === name)!.id!;
  const same = recipe.setActivity(before, activity.id!, { powerOrder: activity.devices.map((one) => idOf(one.device)) }).document;
  const builtAt = builtAtOf('one-test');

  assert.deepEqual(built(same, builtAt).bytes, built(before, builtAt).bytes);

});
