/**
 * **The build and the check of a screen family refuse by one list of steps, in one order**, `screenRefusalSteps`: the
 * Harmony One's build from a document and the Harmony 600, 650, 665 and 700's stop at the first refusal of the list,
 * `refuseBeforeComposing`, and each family's `Family.buildRefusals`, which the toolkit's `check` asks, lists every
 * refusal of the same list, `listedRefusals`. So the first refusal a build throws is the first error the check lists.
 *
 * **What is held, and how.** Each family's list is read off the code, the value its `fromRecipe` walks, and asked step
 * by step of a reference document given faults in several steps: what the family's `buildRefusals` answers has to be
 * every step's refusals in the list's order and nothing else, and the build's refusal the first step's first. A
 * `buildRefusals` written out by hand again, in an order of its own, fails the first assertion whenever two of the
 * faulty steps trade places; the list's order is not written in this file, so moving a step in the list moves both
 * sides alike, which is the point.
 *
 * **Why the faults are spread over steps**: a document with one fault holds one step's place and says nothing of the
 * order. The count of faulty steps is asserted exactly, so a fault that stops being found, or one found twice, shows.
 *
 * **The names before the letters**: the check judges every name, `Family.nameRefusal`, before it asks
 * `Family.buildRefusals`, and a name holding a character our faces do not draw is refused whatever else the document
 * holds, so the build asks the names first too. Until then a Harmony 650 document with such a name and two letters its
 * fonts draw alike was refused by the build for the letters and listed by the check for the name first.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import '../../src/support/resources.node.ts';
import { buildFromRecipe, chooseByModel, ComposeError, recipe, type Recipe, type RecipeActivity } from '../../src/node.ts';
import { carriedCatalogue } from '../../src/catalogue/carried.ts';
import type { RefusalStep } from '../../src/shared/screenrefusals.ts';
import { ONE_REFUSAL_STEPS } from '../../src/families/harmony-one/fromrecipe.ts';
import { FOUR_SLOT_REFUSAL_STEPS } from '../../src/families/harmony-600-650-700/fromrecipe.ts';

const FOLDER = fileURLToPath(new URL('../references/', import.meta.url));
const BUILT_AT = '2026-11-18T09:00:00';

/** A reference recipe as written, the JSON a document is opened from. */
function written(name: string): Recipe {
  return JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')) as Recipe;
}

/** The build's refusal of `document`, or undefined where it builds. */
function refusalOf(document: Recipe): string | undefined {

  try {
    buildFromRecipe(document, { builtAt: BUILT_AT });
    return undefined;
  } catch (error) {
    if (error instanceof ComposeError) return error.message;
    throw error;
  }

}

/** The messages of the errors `check` lists of `document`, in its order. */
function errorsOf(document: Recipe): string[] {
  return recipe
    .check(document)
    .filter((problem) => problem.severity === 'error')
    .map((problem) => problem.message);
}

/**
 * A reference with a fault in each of several steps: its first activity shows its first command entry once more under a
 * label too long for any screen family's activity screen, every pause of its sequences is longer than a pause waits,
 * its first device's delay between commands is no whole number of tenths, and, with `activityKey`, its second activity
 * is put on an activity key no model of the Harmony 600 family has.
 */
function faulty(
  name: string,
  activityKey?: number,
): Recipe {

  const json = written(name);
  const [first, second, ...rest] = json.activities;
  const screen = first!.screen ?? [];
  const entry = screen.flatMap((item) => ('device' in item ? [item] : []))[0]!;
  const long = 'Aaaa Bbbb Cccc Dddd Eeee Ffff Gggg Hhhh Iiii Jjjj';
  const shown = {
    ...first!,
    screen: [...screen, { ...entry, label: long }],
  };
  const keyed = activityKey === undefined ? second! : { ...second!, activityKey };
  const paused = [shown, keyed, ...rest].map((activity): RecipeActivity => (activity.sequences === undefined
    ? activity
    : {
      ...activity,
      sequences: activity.sequences.map((one) => ({
        ...one,
        steps: one.steps.map((step) => ('pause' in step ? { pause: 300 } : step)),
      })),
    }));
  const [device, ...others] = json.devices;
  const timed = {
    ...device!,
    timing: {
      interKeyDelay: 150,
    },
  };

  return {
    ...json,
    devices: [timed, ...others],
    activities: paused,
  };

}

/**
 * Holds `steps`, the list a family's build from a document walks, to the `buildRefusals` and the build of the family
 * that builds for `json`'s model, on `json`, whose faults lie in exactly `faulty` steps.
 */
function walkedAlike(
  json: Recipe,
  steps: readonly RefusalStep[],
  faulty: number,
): void {

  const document = recipe.open(json);
  const choice = chooseByModel(document.model);
  const family = choice.family;
  assert.ok(family.kind === 'compiled' && family.buildRefusals !== undefined, `${document.model.name} lists refusals`);

  const skin = choice.skin;
  const catalogue = carriedCatalogue(document, undefined);
  const byStep = steps.map((step) => (step.listed ?? step.refused)(document, skin, catalogue));

  // The check's list is every step's refusals in the order the build walks them, and nothing beside them.
  assert.deepEqual(family.buildRefusals(document, skin, catalogue), byStep.flat());
  assert.equal(byStep.filter((refusals) => refusals.length > 0).length, faulty, JSON.stringify(byStep));

  // The build throws the first refusal of the first step that finds one, as the build judges it.
  const first = steps
    .map((step) => step.refused(document, skin, catalogue))
    .find((refusals) => refusals.length > 0)![0]!.message;
  const refusal = refusalOf(document);
  assert.ok(refusal?.endsWith(first), `${refusal} ends with ${first}`);

  // And the toolkit's check lists the same first, and the rest of the list after it in order.
  const errors = errorsOf(document);
  assert.deepEqual(errors, byStep.flat().map((one) => one.message));

}

test('the Harmony One\'s build refuses the first of the steps its check lists, in the same order: a label, a sequence\'s pause and a device\'s delay', () => {
  walkedAlike(faulty('one-test'), ONE_REFUSAL_STEPS, 3);
});

test('the Harmony 650\'s build refuses the first of the steps its check lists, in the same order: a label, a sequence\'s pause, a device\'s delay and an activity key of the family\'s own', () => {
  walkedAlike(faulty('h650-test', 5), FOUR_SLOT_REFUSAL_STEPS, 4);
});

test('a Harmony 650 document with a name our faces do not draw and two letters its fonts draw alike is refused by the build for the name, which the check lists first', () => {

  let document = recipe.open(written('h650-test'));
  const [one, two, three] = document.devices;
  document = recipe.setDevice(document, one!.id!, { name: 'Être' }).document;
  document = recipe.setDevice(document, two!.id!, { name: 'Ěva' }).document;
  document = recipe.setDevice(document, three!.id!, { name: 'Ŵow' }).document;

  const errors = errorsOf(document);
  const name = 'the build cannot draw the device Ŵow\'s name: the letters its screens draw hold no \'Ŵ\'';
  // The letters are listed after it, so the document has two faults and the order between them is what is held.
  assert.equal(errors.length, 2, JSON.stringify(errors));
  assert.equal(errors[0], name);
  assert.match(errors[1]!, /^the letters \u00ca \u011a are drawn alike /);
  assert.equal(refusalOf(document), name);

});
