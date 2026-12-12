/**
 * **The screen a Harmony One activity opens on**, `RecipeActivity.opensOn`, stated in a document and built.
 *
 * **What is claimed.**
 *
 * 1. **An activity stated to open on "Devices" opens on its own device list.** The list its start's deferred call runs
 *    holds the one instruction Logitech's compiles queue to open the running activity's device list, `0x72` on the record
 *    of every activity's device list keyed by the activity counter, and that record's case for the activity enters a
 *    device list that is the activity's own and not the idle one. Read off the built file, from the activity's enter
 *    list, tag 1 of its handler set, through its last call. The other activity of the document still opens on its working
 *    screen, the mode its record of working screens enters for it.
 * 2. **Nothing else moves**: against the same document stating nothing, the one list that differs is that activity's
 *    show list, and every other byte of the action lists is the same.
 * 3. **"Commands", the working screen, is the default**: stated, it builds the very bytes the document stating nothing
 *    builds.
 * 4. **The check and the build agree**: "Commands" and "Devices" are listed by nothing and built; "Favorites", the
 *    favourites page the One has and its build does not draw yet, is listed as not built and the build stops as not
 *    built; "Gesturepad", a screen of the Harmony Touch's, is listed as not on this model and the build refuses it, in
 *    the check's words.
 *
 * **What is not claimed.** What the remote shows: nothing here has been written to a unit. The test setup cut to two of
 * its activities, since the claim is about one activity.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { slow } from '@freeharmony-sdk/lab';

import '../../../src/support/resources.node.ts';
import { buildFromRecipe, parse, type Container, type Recipe } from '../../../src/node.ts';
import {
  ACTION_LIST_INDEX_OPCODE,
  ACTIVITY_STATE_NAME,
  activityBindings,
  activityNames,
  activityScreens,
  caseQueued,
  ENTER_MODE,
  HANDLER_TAG_ENTER,
  handlerSets,
  MAP_VALUE_OPCODE,
  stateVariables,
  taggedList,
  valueMaps,
} from '../../../src/internal.ts';
import { oneDeviceLists } from '../../../src/families/harmony-one/devicelists.ts';
import { unbuiltFields } from '../../../src/recipe/recipe.ts';
import { NotBuiltError } from '../../../src/support/contract.ts';
import * as recipe from '../../../src/recipe/toolkit.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuiltAt, referenceCutTo, referenceDocument } from '../../references/shared.ts';

type Json = Record<string, any>;

const REFERENCE = 'one-test';

/** The activity stated to open elsewhere, and the one beside it that states nothing. */
const OPENING = 'Plasma kijken';
const OTHER = 'TV kijken';

/** The test setup cut to the two activities, with `OPENING` stated to open on `screen`, or on nothing stated. */
function document(screen?: string): Json {

  const cut = referenceCutTo(referenceDocument(REFERENCE) as Recipe, [OTHER, OPENING]) as Json;
  const json = structuredClone(cut);
  if (screen !== undefined) (json.activities as Json[]).find((one) => one.name === OPENING)!.opensOn = screen;

  return json;

}

/** The configuration a document builds, our record left out, since it carries the document. */
function configuration(json: Json): Container {
  return parse(builtConfiguration(json, { builtAt: referenceBuiltAt(REFERENCE), record: false }).bytes);
}

/** An activity's counter value, by the name its screens and its menu row draw. */
function activityOf(c: Container, name: string): number {

  const found = activityNames(c).find((one) => one.name === name)?.activity;
  assert.ok(found !== undefined, `the configuration holds the activity ${name}`);

  return found;

}

/**
 * The list an activity's start shows its first screen with, by its index: the enter list, tag 1 of the activity's
 * handler set, ends with a call of the list that defers, whose second instruction calls it.
 */
function showListOf(c: Container, activity: number): number {

  const lists = c.actionLists() ?? [];
  const set = activityBindings(c).find((one) => one.activity === activity)?.set;
  const address = set === undefined ? undefined : handlerSets(c)?.addresses[set];
  const enter = address === undefined ? undefined : taggedList(c, address)?.entries.find((one) => one.tag === HANDLER_TAG_ENTER);
  assert.ok(enter !== undefined, `activity ${activity} has an enter list`);

  const last = lists[enter.operand]?.at(-1);
  assert.equal(last?.opcode, ACTION_LIST_INDEX_OPCODE, 'the enter list ends with a call');
  const defer = lists[last.operand] ?? [];
  assert.equal(defer.length, 2, 'the deferring list is two instructions');
  assert.equal(defer[1]!.opcode, ACTION_LIST_INDEX_OPCODE, 'the deferring list calls the list that shows the screen');

  return defer[1]!.operand;

}

let builds: { readonly base: Container; readonly devices: Container } | undefined;

/** The document stating nothing and stating "Devices", each built once for the tests that read them. */
function built(): { readonly base: Container; readonly devices: Container } {
  builds ??= { base: configuration(document()), devices: configuration(document('Devices')) };
  return builds;
}

test('an activity stated to open on Devices opens on its own device list, through the instruction Logitech\'s compiles open the running activity\'s with', slow(), () => {

  const c = built().devices;
  const lists = c.actionLists() ?? [];
  const activity = activityOf(c, OPENING);
  const show = lists[showListOf(c, activity)] ?? [];

  // One instruction: `0x72` on the activity counter, through a record of the value maps.
  assert.equal(show.length, 1);
  assert.equal(show[0]!.opcode, MAP_VALUE_OPCODE);
  const counter = stateVariables(c).find((one) => one.label.startsWith(ACTIVITY_STATE_NAME))?.index;
  assert.equal(show[0]!.operand & 0xff, counter, 'mapped on the activity counter');

  // The record's case for the activity enters a device list of the activity's own, not the idle one.
  const record = valueMaps(c)?.[show[0]!.operand >> 8];
  const target = record?.entries.find(([key]) => key === activity)?.[1];
  const queued = target === undefined ? undefined : caseQueued(c, target);
  assert.equal(queued?.opcode, ENTER_MODE);
  const mode = queued!.operand;
  const list = oneDeviceLists(c).find((one) => one.mode === mode);
  assert.ok(list !== undefined, `the case enters mode ${mode}, a device list`);
  assert.notEqual(list.idle, true, 'and not the idle one');

  // The other activity opens on its working screen, the mode the working screens' record enters for it.
  const other = activityOf(c, OTHER);
  const working = activityScreens(c)?.screens.get(other);
  assert.deepEqual(lists[showListOf(c, other)], [{ opcode: ENTER_MODE, operand: working }]);

});

test('the one list a stated Devices changes is the activity\'s show list, and Commands stated builds the very bytes of nothing stated', slow(), () => {

  const { base, devices } = built();
  const [x, y] = [base.actionLists() ?? [], devices.actionLists() ?? []];
  assert.equal(y.length, x.length);
  const moved = x.flatMap((one, k) => (JSON.stringify(one) === JSON.stringify(y[k]) ? [] : [k]));
  assert.deepEqual(moved, [showListOf(devices, activityOf(devices, OPENING))]);

  // Without the document's word, the same list enters the working screen.
  const working = activityScreens(base)?.screens.get(activityOf(base, OPENING));
  assert.deepEqual(x[moved[0]!], [{ opcode: ENTER_MODE, operand: working }]);

  // The default stated.
  const commands = builtConfiguration(document('Commands'), { builtAt: referenceBuiltAt(REFERENCE), record: false }).bytes;
  const nothing = builtConfiguration(document(), { builtAt: referenceBuiltAt(REFERENCE), record: false }).bytes;
  assert.deepEqual(commands, nothing);

});

test('the check lists what the build refuses of the screen an activity opens on, and nothing of what it builds', slow(), () => {

  const at = referenceBuiltAt(REFERENCE);
  const listed = (json: Json) => recipe
    .check(recipe.open(json as Recipe))
    .filter((one) => one.severity === 'error')
    .map((one) => [one.code, one.message]);

  // Built: listed by nothing, read by the build, and built.
  for (const word of ['Commands', 'Devices']) {
    assert.deepEqual(listed(document(word)), [], word);
    assert.deepEqual(unbuiltFields(recipe.open(document(word) as Recipe)), [], word);
  }
  assert.doesNotThrow(() => built());

  // A screen the One has and its build does not open an activity on yet: listed and stopped as not built.
  const favourites = document('Favorites');
  const notYet = listed(favourites);
  assert.deepEqual(notYet.map((one) => one[0]), ['not-built']);
  assert.match(notYet[0]![1]!, /the activity Plasma kijken's opening screen, which the Harmony One's build does not read yet/);
  assert.throws(() => buildFromRecipe(favourites, { builtAt: at, record: false }), NotBuiltError);

  // A screen the One does not have: listed as not on this model, and the build refuses it in the same words.
  const gestures = document('Gesturepad');
  const missing = listed(gestures);
  const words = 'an activity of a Harmony One opens on Commands, Devices, and not on Gesturepad';
  assert.deepEqual(missing, [['not-on-this-model', `activity ${OPENING} opens on Gesturepad, and ${words}`]]);
  assert.throws(() => buildFromRecipe(gestures, { builtAt: at, record: false }), (error: unknown) => error instanceof Error && error.message.includes(words));

});
