/**
 * **The screen an activity of the Harmony 600, 650, 665 and 700 opens on**, `RecipeActivity.opensOn`, stated in a
 * document and built, `fourSlotOpeningInstruction`.
 *
 * **What is claimed.**
 *
 * 1. **An activity stated to open on "Devices" opens on its own device list, on each of the four models.** Read off the
 *    built file: the list its start defers ends on `0x72` on the activity counter through a record under the key under
 *    Devices, the instruction the working screen binds that key to; that record's case for the activity enters a device
 *    list of the activity's own and not the idle one. Picking the running activity again, tag 5, returns to its working
 *    screen. The family's reader of the start, `arch14Starts`, reads the instruction back and still names the working
 *    screen, and the inventory names every activity as the menu draws it. The other activity opens on its working screen.
 * 2. **Nothing else moves**, on the Harmony 650: against the same document stating nothing, the one list that differs is
 *    that activity's deferred list, and "Commands", the working screen, stated builds the very bytes of nothing stated.
 * 3. **The check and the build agree**: "Commands" and "Devices" are listed by nothing and built; "Favorites", the page
 *    Logitech's compiles of a Harmony 650 draw and this build does not, is listed as not built and the build stops as not
 *    built; "Gesturepad", the Harmony Touch's, is listed as not on this model and the build refuses it in the check's
 *    words; and "Devices" with the Remote Assistant on, which is not built, is listed and refused in the same words.
 *
 * **What is not claimed.** What the remote shows: nothing here has been written to a unit. Each model's test setup cut
 * to two activities, since the claim is about one activity.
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
  caseQueued,
  ENTER_MODE,
  HANDLER_TAG_ENTER,
  handlerSets,
  type Instruction,
  MAP_VALUE_OPCODE,
  stateVariables,
  taggedList,
  valueMaps,
} from '../../../src/internal.ts';
import { HANDLER_TAG_RESUME } from '../../../src/shared/core.ts';
import { arch14Starts } from '../../../src/families/harmony-600-650-700/start.ts';
import { activityKeyedRecords } from '../../../src/families/harmony-600-650-700/activityscreen.ts';
import { fourSlotMenus, idleDeviceList } from '../../../src/families/harmony-600-650-700/menus.ts';
import { unbuiltFields } from '../../../src/recipe/recipe.ts';
import { NotBuiltError } from '../../../src/support/contract.ts';
import * as recipe from '../../../src/recipe/toolkit.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuiltAt, referenceCutTo, referenceDocument } from '../../references/shared.ts';

type Json = Record<string, any>;

/** Each model's test setup, the 600 at its European printing as its reference states it. */
const REFERENCES = ['h600-five', 'h650-test', 'h665-test', 'h700-test-bright'] as const;

/** The activity stated to open elsewhere, and the one beside it that states nothing; both are in every reference. */
const OPENING = 'Plasma kijken';
const OTHER = 'TV kijken';

/** `reference` cut to the two activities, with `OPENING` stated to open on `screen`, or on nothing stated. */
function document(reference: string, screen?: string, assistant = false): Json {

  const json = structuredClone(referenceCutTo(referenceDocument(reference) as Recipe, [OTHER, OPENING])) as Json;
  if (screen !== undefined) (json.activities as Json[]).find((one) => one.name === OPENING)!.opensOn = screen;
  if (assistant) json.settings = { ...json.settings, RemoteAssistant: true };

  return json;

}

/** The configuration a document builds, our record left out, since it carries the document. */
function configuration(reference: string, json: Json): Container {
  return parse(builtConfiguration(json, { builtAt: referenceBuiltAt(reference), record: false }).bytes);
}

/** An activity's counter value, by the name its screens and its menu row draw. */
function activityOf(c: Container, name: string): number {

  const found = activityNames(c).find((one) => one.name === name)?.activity;
  assert.ok(found !== undefined, `the configuration holds the activity ${name}`);

  return found;

}

/** An activity's start lists: its enter list's deferred list and its picking again, tag 5, by index. */
function startListsOf(c: Container, activity: number): { deferred: number; resume: number } {

  const lists = c.actionLists() ?? [];
  const set = activityBindings(c).find((one) => one.activity === activity)?.set;
  const address = set === undefined ? undefined : handlerSets(c)?.addresses[set];
  const entries = address === undefined ? [] : taggedList(c, address)?.entries ?? [];
  const enter = entries.find((one) => one.tag === HANDLER_TAG_ENTER);
  const resume = entries.find((one) => one.tag === HANDLER_TAG_RESUME);
  assert.ok(enter !== undefined && resume !== undefined, `activity ${activity} has an enter list and a picking again`);

  // The enter list defers through its second to last instruction, a call.
  const call = lists[enter.operand]?.at(-2);
  assert.equal(call?.opcode, ACTION_LIST_INDEX_OPCODE, 'the enter list calls the list it defers');

  return { deferred: call!.operand, resume: resume.operand };

}

/** What a list shows last: the deferred list's second instruction, or tag 5's second to last. */
function shown(c: Container, activity: number): { deferred: Instruction; resume: Instruction } {

  const lists = c.actionLists() ?? [];
  const at = startListsOf(c, activity);

  return { deferred: lists[at.deferred]![1]!, resume: lists[at.resume]!.at(-2)! };

}

const builds = new Map<string, Container>();

/** A model's document built once per screen stated, for the tests that read it. */
function built(reference: string, screen?: string, assistant = false): Container {

  const key = `${reference}:${screen ?? ''}:${assistant}`;
  let c = builds.get(key);
  if (c === undefined) {
    c = configuration(reference, document(reference, screen, assistant));
    builds.set(key, c);
  }

  return c;

}

test('an activity stated to open on Devices opens on its own device list on the Harmony 600, 650, 665 and 700, as the key under Devices opens it', slow(), () => {

  for (const reference of REFERENCES) {

    const c = built(reference, 'Devices');
    const activity = activityOf(c, OPENING);
    const counter = stateVariables(c).find((one) => one.label.startsWith(ACTIVITY_STATE_NAME))?.index;
    const records = activityKeyedRecords(c);
    const first = shown(c, activity);
    const starts = arch14Starts(c);

    // `0x72` on the activity counter, through a record under the key under Devices, at the start; picking the activity
    // again returns to its working screen.
    assert.equal(first.deferred.opcode, MAP_VALUE_OPCODE, reference);
    assert.equal(first.deferred.operand & 0xff, counter, `${reference}: mapped on the activity counter`);
    // The operand's high byte names the record; taken out first, as the bounds check reads a shift as a comparison.
    const record = first.deferred.operand >> 8;
    assert.ok(records.devices.includes(record), `${reference}: a record under the key under Devices`);
    assert.deepEqual(first.resume, { opcode: ENTER_MODE, operand: starts.endsOn.get(activity) }, reference);

    // The record's case for the activity enters a device list of the activity's own, not the idle one.
    const target = valueMaps(c)?.[record]?.entries.find(([key]) => key === activity)?.[1];
    const queued = target === undefined ? undefined : caseQueued(c, target);
    assert.equal(queued?.opcode, ENTER_MODE, reference);
    const own = fourSlotMenus(c).filter((one) => one.kind === 'activity device list').map((one) => one.menu);
    assert.ok(own.includes(queued!.operand), `${reference}: the case enters mode ${queued!.operand}, an activity's device list`);
    assert.notEqual(queued!.operand, idleDeviceList(c), `${reference}: and not the idle one`);

    // The start's reader reads the instruction back and still names the working screen, the mode the working screen
    // record enters for the activity; the inventory names both activities as the menu draws them.
    assert.deepEqual(starts.opensOn.get(activity), first.deferred, reference);
    const working = valueMaps(c)?.[records.working]?.entries.find(([key]) => key === activity)?.[1];
    assert.equal(starts.endsOn.get(activity), caseQueued(c, working!)?.operand, reference);

    // The other activity opens on its working screen.
    const other = activityOf(c, OTHER);
    assert.deepEqual(shown(c, other).deferred, { opcode: ENTER_MODE, operand: starts.endsOn.get(other) }, reference);
    assert.equal(starts.opensOn.has(other), false, reference);
    assert.deepEqual(
      activityNames(c).map((one) => one.name).sort(),
      [OPENING, OTHER].sort(),
      `${reference}: the activities' names`,
    );

  }

});

test('the one list a stated Devices changes is the activity\'s deferred list, and Commands stated builds the very bytes of nothing stated', slow(), () => {

  // One model is enough: the start's lists are the family's one shape on all four, which the test above reads.
  for (const reference of ['h650-test']) {

    const base = built(reference);
    const devices = built(reference, 'Devices');
    const [x, y] = [base.actionLists() ?? [], devices.actionLists() ?? []];
    assert.equal(y.length, x.length, reference);
    const moved = x.flatMap((one, k) => (JSON.stringify(one) === JSON.stringify(y[k]) ? [] : [k]));
    const at = startListsOf(devices, activityOf(devices, OPENING));
    assert.deepEqual(moved, [at.deferred], reference);

    // The default stated.
    const at2 = referenceBuiltAt(reference);
    const commands = builtConfiguration(document(reference, 'Commands'), { builtAt: at2, record: false }).bytes;
    const nothing = builtConfiguration(document(reference), { builtAt: at2, record: false }).bytes;
    assert.deepEqual(commands, nothing, reference);

  }

});

test('the check lists what the build refuses of the screen an activity opens on, and nothing of what it builds', slow(), () => {

  const reference = 'h650-test';
  const at = referenceBuiltAt(reference);
  const listed = (json: Json) => recipe
    .check(recipe.open(json as Recipe))
    .filter((one) => one.severity === 'error')
    .map((one) => [one.code, one.message]);

  // Built: listed by nothing, read by the build, and built.
  for (const word of ['Commands', 'Devices']) {
    assert.deepEqual(listed(document(reference, word)), [], word);
    assert.deepEqual(unbuiltFields(recipe.open(document(reference, word) as Recipe)), [], word);
  }
  assert.doesNotThrow(() => built(reference, 'Devices'));

  // The favourites page, which Logitech's compiles of a Harmony 650 open from the working screen and this build draws
  // as a page of the person's own: listed and stopped as not built.
  const favourites = document(reference, 'Favorites');
  const notYet = listed(favourites);
  assert.deepEqual(notYet.map((one) => one[0]), ['not-built']);
  assert.match(notYet[0]![1]!, /the activity Plasma kijken's opening screen, which the Harmony 650's build does not read yet/);
  assert.throws(() => buildFromRecipe(favourites, { builtAt: at, record: false }), NotBuiltError);

  // A screen these remotes do not have: listed as not on this model, and the build refuses it in the same words.
  const gestures = document(reference, 'Gesturepad');
  const words = 'an activity of a Harmony 650 opens on Commands, Devices, and not on Gesturepad';
  assert.deepEqual(listed(gestures), [['not-on-this-model', `activity ${OPENING} opens on Gesturepad, and ${words}`]]);
  assert.throws(
    () => buildFromRecipe(gestures, { builtAt: at, record: false }),
    (error: unknown) => error instanceof Error && error.message.includes(words),
  );

  // With the Remote Assistant on, whose chain goes on to the working screen: listed as not built and refused in the same
  // words; "Commands" with it builds.
  const assisted = document(reference, 'Devices', true);
  const said = `activity ${OPENING} opens on Devices with the Remote Assistant on, which the Harmony 650's build does not build yet`;
  assert.deepEqual(listed(assisted), [['not-built', said]]);
  assert.throws(
    () => buildFromRecipe(assisted, { builtAt: at, record: false }),
    (error: unknown) => error instanceof Error && error.message.includes(said),
  );
  assert.deepEqual(listed(document(reference, 'Commands', true)), []);

});
