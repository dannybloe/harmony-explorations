/**
 * **The Harmony One's Remote Assistant as two settings of a document**: the welcome at the remote's start,
 * `startupAssistant`, and the check after each activity starts, `activityAssistant`, each switched on and off on its
 * own, where Logitech's software has both on one variable.
 *
 * **What is claimed.**
 *
 * * **The welcome stated**, a configuration of ours holds the start's ladder on the Assistant's variable, its five
 *   screens without the tour's eleven, Options with the Assistant's row on the first of two pages and its value map,
 *   and the variable starting at 0, as Logitech's compiles start it. Every byte of the five is made again by their
 *   builder, and the setting reads back as stated.
 * * **The check stated**, every activity's start ends in a ladder on the same variable, entering at 0 "If any devices
 *   are not set up correctly", at 1 "The remote has now set up your system", at 2 its copy leading to the hiding
 *   question, and at 3 the working screen; five screens per activity titled with its name, which Help is not bound by.
 *   The setting reads back as stated, and the welcome as not stated.
 * * **Each alone**: the welcome without the check leaves the activities' starts as they were, and the check without the
 *   welcome holds no start ladder, so the start reader names no Assistant at start.
 * * **Neither stated**, nothing of the Assistant is built, which the references hold to their fingerprints.
 * * **In Dutch**, every line both draw is the Dutch file's, the check's two sentences as Logitech's Dutch compile draws
 *   them, and nothing is left in English.
 * * **The check and the build agree** on both, `toolkitsettings.test.ts` holding every value of every row.
 *
 * **The control**: the start reader does not take the check's ladder, whose rungs at 1 to 3 are the start's shape, for
 * the welcome's, so a configuration with the check alone is not read as starting with the welcome.
 *
 * **Which models**: the Harmony One, arch 12, the only model with these two among those whose builds are read.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import '../../../src/support/resources.node.ts';
import { buildFromRecipe, parse, recipe, type Container, type Recipe } from '../../../src/node.ts';
import { takeApart } from '../../../src/build.ts';
import { handlerSets, modeRecords, stateRecords, taggedList } from '../../../src/internal.ts';
import { describeOneWiring } from '../../../src/families/harmony-one/wiring.ts';
import { oneConfigurationSettings } from '../../../src/families/harmony-one/settings.ts';
import { oneTourScreenModes } from '../../../src/families/harmony-one/tourscreens.ts';
import { ONE_FIXED_SCREENS, oneFixedScreenModes } from '../../../src/families/harmony-one/fixedscreens.ts';
import { oneValueMapRoles } from '../../../src/families/harmony-one/caseprograms.ts';
import { oneStartupVariables } from '../../../src/families/harmony-one/startupassistant.ts';
import { buildEmptyOneConfiguration, oneAttributedBytes } from '../../../src/families/harmony-one/empty.ts';
import { ONE_CHOICES } from '../../../src/families/harmony-one/choices.ts';
import { ONE_ACTIVITY_ASSISTANT_SCREENS } from '../../../src/families/harmony-one/activityassistant.ts';
import { activityBindings } from '../../../src/inventory/activities.ts';
import { referenceCutTo } from '../../references/shared.ts';
import { screenStrings } from '../../../src/screens/text.ts';
import { ONE_DUTCH } from '../../../src/families/harmony-one/dutch.ts';
import { ONE_ENGLISH } from '../../../src/families/harmony-one/english.ts';

/** A reference document, opened. */
function reference(name: string): Recipe {
  return recipe.open(JSON.parse(readFileSync(new URL(`../../references/${name}.json`, import.meta.url), 'utf8')) as Recipe);
}

/** The test setup cut to its first activity, the devices it uses and no other, with the two settings stated. */
function oneActivity(startup: boolean, activities: boolean): Recipe {

  const whole = reference('one-test');
  const cut = referenceCutTo(whole, [whole.activities[0]!.name]);
  const welcomed = recipe.setSetting(recipe.open(cut), 'startupAssistant', startup).document;

  return recipe.setSetting(welcomed, 'activityAssistant', activities).document;

}

/**
 * How many pages Options has: two with the Assistant's row, one without. Read by structure, since a finished build's
 * letters are blended and a description of the fixed screens reads an unblended one.
 */
function optionsPages(c: Container): number | undefined {
  return modeRecords(c)?.[oneFixedScreenModes(c)[ONE_FIXED_SCREENS.indexOf('Options')] as number]?.pages.length;
}

/** The configuration a document builds to, at one fixed moment. */
function built(document: Recipe): Container {

  const out = buildFromRecipe(document, { builtAt: '2026-12-12T10:00:00' });
  assert.equal(out.kind, 'configuration');

  return parse((out as { bytes: Uint8Array }).bytes);

}

/** The lists an activity's start reaches past its deferred call, the ladder's four rungs and comparisons, as pairs. */
function ladderOf(c: Container): { variable: number; enters: number[]; last: [number, number] } {

  const lists = c.actionLists() ?? [];
  const set = activityBindings(c)[0]!.set;
  const enter = taggedList(c, handlerSets(c)!.addresses[set] as number)!.entries.find((one) => one.tag === 1)!;
  const deferred = lists[lists[enter.operand]!.at(-1)!.operand]!;
  const show = lists[deferred[1]!.operand]!;
  assert.equal(show.length, 1, 'the start shows its opening screen with one instruction');
  assert.equal(show[0]!.opcode, 0x7f, 'which calls the ladder');

  const enters: number[] = [];
  let rung = show[0]!.operand;
  for (let value = 0; value < 3; value += 1) {
    const [load, call] = lists[rung]!;
    assert.deepEqual([load!.opcode, load!.operand], [0x1f, 0xfb00 | value], `rung ${value} loads ${value}`);
    const [test, arm, next] = lists[call!.operand]!;
    assert.equal(test!.opcode, 0x71);
    assert.equal(arm!.opcode, 0x7e, `rung ${value} enters a screen`);
    enters.push(arm!.operand);
    rung = next!.operand;
  }
  const [load, call] = lists[rung]!;
  assert.deepEqual([load!.opcode, load!.operand], [0x1f, 0xfb03]);
  const [test, arm] = lists[call!.operand]!;

  return { variable: test!.operand & 0xff, enters, last: [arm!.opcode, arm!.operand] };

}

test('the welcome at start stated, the empty One holds the start\'s ladder, the five screens, Options\' row and its value map, and reads back as stated', () => {

  const c = built(recipe.setSetting(reference('one-empty'), 'startupAssistant', true).document);
  const wiring = describeOneWiring(takeApart(c));

  assert.equal(wiring.settings.startupAssistant, true);
  assert.deepEqual(oneTourScreenModes(c).modes.length, 5);
  assert.equal(oneTourScreenModes(c).tour, false);
  // Options on two pages, the Assistant's row first, and the value map its row looks up.
  assert.equal(optionsPages(c), 2);
  assert.ok(oneValueMapRoles(c).records.has('assistant'));
  // The variable starts at 0, as on Logitech's compiles, and is the one the wiring's ladder tests.
  const variable = oneStartupVariables(c).assistant;
  assert.equal(variable, wiring.variables['assistantStep']);
  assert.equal(stateRecords(c)?.[variable as number]?.first, 0);
  assert.equal(oneConfigurationSettings(c)['startupAssistant'], true);
  // No activity, so whether one asks is not read.
  assert.equal(oneConfigurationSettings(c)['activityAssistant'], undefined);

});

test('every byte of the empty One with either Assistant is made by a generator and none carried, the welcome\'s five by their builder', () => {

  for (const one of [{ startupAssistant: true }, { activityAssistant: true }]) {
    const choices = { ...ONE_CHOICES, ...one };
    const empty = buildEmptyOneConfiguration({ skin: 54, builtAt: '2026-12-12T10:00:00', choices });
    const made = oneAttributedBytes(empty.container, empty.blended, choices);
    assert.deepEqual(Object.fromEntries(made.carried), {}, JSON.stringify(one));
    // The five where the welcome is, and nothing of them where only the check after an activity is.
    assert.equal(made.generated['tour and Remote Assistant'] > 0, one.startupAssistant === true, JSON.stringify(one));
  }

});

test('the check after an activity starts stated, the start\'s ladder enters its three screens at 0 to 2 and the working screen at 3, and reads back as stated', () => {

  const c = built(oneActivity(false, true));
  const records = modeRecords(c) ?? [];
  const ladder = ladderOf(c);

  // The five are the last modes, in their order; 0 is "Help Now", 1 "Set Up" and 2 "Help Now Again".
  const first = records.length - ONE_ACTIVITY_ASSISTANT_SCREENS.length;
  assert.deepEqual(ladder.enters, [first + 1, first, first + 2]);
  assert.equal(ladder.last[0], 0x7e, 'at 3 the working screen is entered');
  assert.ok(ladder.last[1] < first);
  // The ladder tests the variable Options' row writes, which starts at 0.
  assert.equal(optionsPages(c), 2);
  assert.equal(stateRecords(c)?.[ladder.variable]?.first, 0);
  // No screen of the five binds Help, so it reaches the activity's own help.
  for (let mode = first; mode < records.length; mode += 1) {
    assert.ok(!records[mode]!.entries.some((one) => one.tag === 0xa6), `mode ${mode} binds Help`);
  }
  const settings = oneConfigurationSettings(c);
  assert.equal(settings['activityAssistant'], true);
  assert.equal(settings['startupAssistant'], false);

});

test('each alone: the welcome without the check leaves the start showing its screen, and both together share the variable', () => {

  const welcome = built(oneActivity(true, false));
  const lists = welcome.actionLists() ?? [];
  const set = activityBindings(welcome)[0]!.set;
  const enter = taggedList(welcome, handlerSets(welcome)!.addresses[set] as number)!.entries.find((one) => one.tag === 1)!;
  const deferred = lists[lists[enter.operand]!.at(-1)!.operand]!;
  assert.equal(lists[deferred[1]!.operand]![0]!.opcode, 0x7e, 'the start enters its opening screen straight');
  assert.deepEqual([oneConfigurationSettings(welcome)['startupAssistant'], oneConfigurationSettings(welcome)['activityAssistant']], [true, false]);

  const both = built(oneActivity(true, true));
  assert.equal(ladderOf(both).variable, oneStartupVariables(both).assistant);
  assert.deepEqual([oneConfigurationSettings(both)['startupAssistant'], oneConfigurationSettings(both)['activityAssistant']], [true, true]);

});

test('in Dutch both draw the Dutch file\'s words, the check\'s two sentences among them, and none is left untranslated', () => {

  const document = recipe.setLanguage(oneActivity(true, true), 'nl').document;
  const out = buildFromRecipe(document, { builtAt: '2026-12-12T10:00:00' });
  assert.equal(out.kind, 'configuration');
  assert.deepEqual((out as { untranslated: readonly unknown[] }).untranslated, []);

  const drawn = new Set(screenStrings(parse((out as { bytes: Uint8Array }).bytes)).map((one) => one.text));
  for (const line of [...ONE_DUTCH.assistantSetUp, ...ONE_DUTCH.assistantHelpNow, ...ONE_DUTCH.assistantWelcome, ONE_DUTCH.assistantHead]) {
    assert.ok(drawn.has(line), line);
  }
  assert.ok(!drawn.has(ONE_ENGLISH.assistantSetUp[0] as string));

});

test('the control: the check\'s ladder alone is not read as the welcome at start', () => {

  const c = built(oneActivity(false, true));

  assert.equal(oneStartupVariables(c).assistant, undefined);
  assert.equal(describeOneWiring(takeApart(c)).settings.startupAssistant, false);

});

test('neither stated, nothing of the Assistant is built: no row in Options and no value map', () => {

  const c = built(oneActivity(false, false));

  assert.equal(optionsPages(c), 1);
  assert.ok(!oneValueMapRoles(c).records.has('assistant'));
  assert.equal(oneConfigurationSettings(c)['activityAssistant'], false);

});
