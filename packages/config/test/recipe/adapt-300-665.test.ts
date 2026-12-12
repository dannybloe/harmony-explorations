/**
 * **A setup imported into an empty Harmony 300 or Harmony 665, and devices and activities copied into a document of
 * either**: `copyIntoDocument` with the two release models `adapt.test.ts` names nowhere as a target.
 *
 * **What an application does with it.** A person who replaces a remote imports their whole setup into an empty
 * document of the new model, and a person with two remotes copies a device or an activity from one document into the
 * other; each answers with the new document and a closed list of what it could not carry, `AdaptedLeft`, or with what
 * only the person can settle, `AdaptedQuestion`, which the application shows. `adapt.test.ts` holds that on the Harmony
 * One, 600, 650, 700, 350 and Touch. The Harmony 300 and the Harmony 665 are models an application offers the same way,
 * and each is chosen by its own row: the 665 by its record in the model table, the 300 beside the 350 outside it. A row
 * that sent either to the wrong family, or gave it another model's counts, would have passed every test that names its
 * sibling.
 *
 * **What is claimed, on the reference documents, with nothing attached and no archive**:
 *
 * * **The Harmony 665 takes what the Harmony 650 takes.** Its own reference into its own model comes back with nothing
 *   left. Each of the seven references into an empty 665 leaves exactly what it leaves on the 650, thing for thing,
 *   and is the same document but for the model it states: none of the One's setup, 9 of the 350's, 8 of the Touch's and
 *   none of the four of its own family. The 650's setup goes to the 665 and back with nothing left either way, the
 *   665 keeping its own settings. And the count of devices is the 665's own: the 350's eight devices are all carried,
 *   where the Harmony 600 asks for three fewer.
 * * **The Harmony 300 takes what the Harmony 350 takes, but for the favourite channels.** Each of the seven references
 *   asks the same of both, the activities past the one each holds, and with its first activity alone chosen six leave
 *   the same and give the same document. The 350's own setup differs in one thing: its five favourite channels are left
 *   on the 300, whose keypad has four favourite keys, where the 350 has five; the control is the same setup with four
 *   channels, which the 300 carries. Its eight devices come across with their device keys, the four long presses among
 *   them: four devices is what Logitech's software gives a 300 and not a limit of the remote,
 *   `reference/remotes/harmony-300/README.md`. Back on the 350 nothing more is left.
 * * **A copy into an empty document of either** brings an activity's devices in the source's order and says which
 *   id became which; into the 665 a whole setup, its sequence among it; into the 300 an activity's screen and a fifth
 *   favourite channel are left, and a second activity is asked about, since it holds one.
 * * **A model stated with another model's skin is refused**, for both, and so is the 300's other printing, skin
 *   78, which no family of the library serves yet.
 *
 * **How a thing left is held**: by what it is, whom it belongs to and its reason, and never by
 * its sentence, which names the model and is the toolkit's to word.
 *
 * **What is not claimed**: that an imported document runs on a remote. That each builds is the slow tier's
 * last test, since a build is seconds. Scope: the Harmony 300, skin 79, and the Harmony 665 as targets. No remote.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';

import '../../src/support/resources.node.ts';
import {
  type Adapted,
  type AdaptedLeft,
  type AdaptedQuestion,
  buildFromRecipe,
  type CopyChoice,
  copyIntoDocument,
  type Recipe,
  recipe,
  RecipeError,
  type RecipeModel,
} from '../../src/node.ts';

const REFERENCES = new URL('../references/', import.meta.url);

/**
 * A whole setup imported into an empty document of `model`, which is how a setup moves to another model: every device
 * and activity of `document`, with the person's answers where questions arose.
 */
function importAll(
  document: Recipe,
  model: RecipeModel,
  answers: Omit<CopyChoice, 'devices' | 'activities'> = {},
): Adapted {

  const everything: CopyChoice = {
    devices: document.devices.map((one) => one.id!),
    activities: document.activities.map((one) => one.id!),
    ...answers,
  };

  return copyIntoDocument(document, recipe.create(model), everything);

}
const BUILT_AT = '2026-11-15T09:00:00';

const H665: RecipeModel = { name: 'Harmony 665', skin: 75 };
const H650: RecipeModel = { name: 'Harmony 650', skin: 72 };
const H600: RecipeModel = { name: 'Harmony 600 EMEA', skin: 73 };
const H350: RecipeModel = { name: 'Harmony 350', skin: 104 };
const H300: RecipeModel = { name: 'Harmony 300', skin: 79 };

/** Every reference document with a setup in it, one per model that has one. */
const SETUPS = ['one-test', 'h650-test', 'h600-five', 'h700-test-bright', 'h665-test', 'h350-test', 'touch-test'] as const;

/** A reference document as written, parsed. */
const written = (name: string): Record<string, unknown> => JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8'));

/** A reference document, opened, so every device and activity has its id. */
const reference = (name: string): Recipe => recipe.open(written(name));

/** A document without what a fresh document makes of its own, its counting and its id, and without the members named. */
function without(document: Recipe, ...members: string[]): Record<string, unknown> {

  const out: Record<string, unknown> = { ...document };

  for (const member of ['highestIds', 'id', ...members]) delete out[member];

  return out;

}

/**
 * What an import carries of a document, its devices and activities with what they bring: the rest is the target's.
 * Each owner's keys are the person's choices, the presses stated otherwise than the model's rules work them out, since
 * every map is whole and the rest of it is each model's own rules' answer, which an import leaves to the target.
 */
function carried(document: Recipe): Record<string, unknown> {

  const { favourites, protocols } = document;
  const choices = (owner: recipe.Owner, keys: Recipe['devices'][number]['keys']): unknown => {
    try {
      return recipe.keys(document, owner).flatMap((one) => one.presses
        .filter((press) => !press.isDefault)
        .map((press) => `${one.key} ${press.press}: ${JSON.stringify(press.action)}`));
    } catch {
      return keys;
    }
  };
  const devices = document.devices.map((one) => ({ ...one, keys: choices({ device: one.id! }, one.keys) }));
  const activities = document.activities.map((one) => ({ ...one, keys: choices({ activity: one.id! }, one.keys) }));

  return {
    devices,
    activities,
    favourites,
    protocols,
  };

}

/** An activity without its keys, for one imported into another model, whose map is that model's. */
function withoutKeys(activity: Recipe['activities'][number]): Record<string, unknown> {
  const { keys: _keys, ...rest } = activity;
  return rest;
}

/** A document's whole setup imported into an empty document of `model`, with only its first activity chosen. */
function firstActivityOnly(document: Recipe, model: RecipeModel): Adapted {

  const chosen: CopyChoice = {
    devices: document.devices.map((one) => one.id!),
    activities: document.activities.slice(0, 1).map((one) => one.id!),
  };

  return copyIntoDocument(document, recipe.create(model), chosen);

}

/** What was left, each thing without its sentence: what it is, whose and why. */
function things(left: readonly AdaptedLeft[]): Record<string, unknown>[] {

  return left.map((one) => {
    const thing: Record<string, unknown> = { ...one };

    delete thing['message'];

    return thing;
  });

}

/** How many of each kind a list of what was left holds. */
function kinds(left: readonly AdaptedLeft[]): Record<string, number> {

  const out: Record<string, number> = {};

  for (const one of left) out[one.left] = (out[one.left] ?? 0) + 1;

  return out;

}

/** The codes of the errors `recipe.check` lists. */
const errors = (document: Recipe): string[] => recipe
  .check(document)
  .filter((one) => one.severity === 'error')
  .map((one) => one.code);

// ---------------------------------------------------------------------------------------------------
// The Harmony 665
// ---------------------------------------------------------------------------------------------------

test('the 665\'s own setup imported into an empty 665 comes back under the same ids with nothing left', () => {

  const source = reference('h665-test');
  const given = JSON.stringify(source);
  const moved = importAll(source, H665);

  assert.equal(JSON.stringify(source), given, 'the source is left as it was');
  assert.deepEqual(moved.questions, []);
  assert.deepEqual(moved.left, []);
  assert.deepEqual(carried(moved.document), carried(source));
  assert.deepEqual(moved.document.model, H665);
  assert.equal(moved.document.devices.length, 7);
  assert.equal(moved.document.activities.length, 5);
  assert.deepEqual(errors(moved.document), []);

});

test('each of the seven setups imported into an empty 665 leaves what it leaves on the 650, thing for thing, and is the same document but for its model', () => {

  /** How many things each setup leaves on the 665, by kind. */
  const expected: Readonly<Record<(typeof SETUPS)[number], Record<string, number>>> = {
    'one-test': {},
    'h650-test': {},
    'h600-five': {},
    'h700-test-bright': {},
    'h665-test': {},
    // The 350's eight device keys, which a remote with a screen has none of, and its favourite channels.
    'h350-test': { 'device-part': 8, favourites: 1 },
    // The Touch's six held keys and two screens an activity opens on.
    'touch-test': { key: 6, 'activity-part': 2 },
  };

  assert.deepEqual(Object.keys(expected), [...SETUPS]);

  for (const name of SETUPS) {
    const on665 = importAll(reference(name), H665);
    const on650 = importAll(reference(name), H650);

    assert.deepEqual(on665.questions, [], name);
    assert.deepEqual(kinds(on665.left), expected[name], name);
    assert.deepEqual(things(on665.left), things(on650.left), `${name}: what is left`);
    assert.deepEqual(on665.ids, on650.ids, `${name}: which id became which`);
    assert.deepEqual(without(on665.document, 'model'), without(on650.document, 'model'), `${name}: the document`);
    assert.deepEqual(on665.document.model, H665, name);
  }

});

test('the 650\'s setup goes into an empty 665 and back with nothing left either way', () => {

  const h650 = reference('h650-test');
  const to665 = importAll(h650, H665);

  assert.deepEqual(to665.left, []);
  assert.deepEqual(carried(to665.document), carried(h650));
  // The look and the settings are the remote's own, so the 665 keeps those of its empty document.
  assert.deepEqual(to665.document.settings, recipe.create(H665).settings);
  assert.deepEqual(errors(to665.document), []);

  const back = importAll(to665.document, H650);

  assert.deepEqual(back.left, []);
  assert.deepEqual(carried(back.document), carried(h650));

});

test('the count of devices is the 665\'s own: the 350\'s eight are carried to it, where the Harmony 600 asks for three fewer than its five', () => {

  const on665 = importAll(reference('h350-test'), H665);

  assert.deepEqual(on665.questions, []);
  assert.equal(on665.document.devices.length, 8);

  // The control: the same setup on a model of the same family that holds five.
  const on600 = importAll(reference('h350-test'), H600);

  assert.deepEqual(on600.questions.map((one) => (one.ask === 'fewer-devices' ? [one.ask, one.over] : [one.ask])), [['fewer-devices', 3]]);
  assert.deepEqual(on600.document.devices, []);

});

test('a copy into an empty 665 document brings an activity\'s devices, a whole setup with its sequence, and leaves a Touch\'s held keys', () => {

  // TV kijken of the One's setup: its three devices in the source's order, under ids of the target's own.
  const one = reference('one-test');
  const target = recipe.create(H665);
  const first = copyIntoDocument(one, target, { activities: ['a1'] });

  assert.deepEqual(first.left, []);
  assert.equal(first.document.id, target.id, 'a copy adds to the target, which stays the same document');
  assert.deepEqual(first.document.model, H665);
  assert.deepEqual(first.document.devices.map((device) => `${device.id} ${device.name}`), ['d1 LG TV', 'd2 Denon', 'd3 KPN']);
  assert.deepEqual(first.ids, { devices: { d1: 'd1', d3: 'd2', d4: 'd3' }, activities: { a1: 'a1' }, sequences: {} });
  // The activity as the One's states it, its keys the 665's own map worked out, since none of the One's is a choice.
  assert.deepEqual(first.document.activities.map((activity) => withoutKeys(activity)), [withoutKeys(one.activities[0]!)]);
  assert.deepEqual(recipe.resetKeys(first.document, { activity: 'a1' }).effects, []);
  assert.deepEqual(errors(first.document), []);

  // The 650's whole setup, by its five activities: seven devices, the sequence one of them holds, nothing left.
  const h650 = reference('h650-test');
  const whole = copyIntoDocument(h650, recipe.create(H665), { activities: ['a1', 'a2', 'a3', 'a4', 'a5'] });

  assert.deepEqual(whole.left, []);
  assert.equal(whole.document.devices.length, 7);
  assert.deepEqual(whole.document.activities, h650.activities);
  assert.deepEqual(whole.ids.sequences, { s1: 's1' });
  assert.deepEqual(errors(whole.document), []);

  // Watch TV of the Touch's setup: its two devices come, and what a 665 has none of is left, three held keys and
  // the screen the activity opens on.
  const touch = copyIntoDocument(reference('touch-test'), recipe.create(H665), { activities: ['a1'] });

  assert.deepEqual(touch.document.devices.map((device) => device.name), ['LG TV', 'Denon AV Receiver']);
  assert.deepEqual(things(touch.left), [
    { left: 'key', owner: { device: 'd1' }, key: 'Menu', press: 'held', reason: 'not-on-this-model' },
    { left: 'key', owner: { device: 'd2' }, key: 'Info', press: 'held', reason: 'not-on-this-model' },
    { left: 'activity-part', activity: 'a1', part: 'opensOn', reason: 'not-built' },
    { left: 'key', owner: { activity: 'a1' }, key: 'Menu', press: 'held', reason: 'not-on-this-model' },
  ]);

});

// ---------------------------------------------------------------------------------------------------
// The Harmony 300
// ---------------------------------------------------------------------------------------------------

test('the 350\'s setup imported into an empty 300 keeps its eight devices with their device keys and its one activity, and leaves its five favourite channels', () => {

  const h350 = reference('h350-test');
  const moved = importAll(h350, H300);

  // One thing: KPN's five channels, one more than the four favourite keys of a 300.
  assert.deepEqual(things(moved.left), [{ left: 'favourites', device: 'd4', reason: 'not-on-this-model' }]);
  assert.equal(moved.document.favourites, undefined);
  assert.deepEqual(h350.favourites?.map((one) => one.channels.length), [5]);

  // Everything else is the 350's setup: eight devices, each on its device key, four of them on a long press.
  assert.deepEqual(carried(moved.document), { ...carried(h350), favourites: undefined });
  assert.deepEqual(moved.document.model, H300);
  assert.equal(moved.document.devices.length, 8);
  assert.deepEqual(moved.document.devices.map((device) => device.key), h350.devices.map((device) => device.key));
  assert.equal(moved.document.devices.filter((device) => device.key?.press === 'long').length, 4);
  assert.deepEqual(moved.document.activities.map((activity) => activity.name), ['TV kijken']);
  assert.deepEqual(errors(moved.document), []);

  // Back on the 350 nothing more is left, and the channels left on the way are not brought back.
  const back = importAll(moved.document, H350);

  assert.deepEqual(back.left, []);
  assert.deepEqual(carried(back.document), { ...carried(h350), favourites: undefined });

});

test('the control: with four favourite channels the same setup is carried to the 300 whole', () => {

  const four = written('h350-test') as { favourites: { channels: string[] }[] };

  four.favourites[0]!.channels.pop();

  const source = recipe.open(four);
  const moved = importAll(source, H300);

  assert.deepEqual(moved.left, []);
  assert.deepEqual(moved.document.favourites, [{ device: 'KPN', channels: ['1', '2', '3', '666'] }]);
  assert.deepEqual(carried(moved.document), carried(source));
  assert.deepEqual(errors(moved.document), []);

});

test('each of the seven setups into an empty 300 asks what it asks on the 350, and with its first activity chosen leaves the same, but for the 350\'s own favourite channels', () => {

  /** How many activities taking part each setup has past the one a 300 holds. */
  const past: Readonly<Record<(typeof SETUPS)[number], number>> = {
    'one-test': 4,
    'h650-test': 4,
    // The 600's setup holds four activities, so three are past the one.
    'h600-five': 3,
    'h700-test-bright': 4,
    'h665-test': 4,
    'h350-test': 0,
    'touch-test': 4,
  };

  /** How many things each setup leaves on the 300 with its first activity alone chosen, by kind. */
  const expected: Readonly<Record<(typeof SETUPS)[number], Record<string, number>>> = {
    // The screen of the one activity, which a 300 has none of.
    'one-test': { screen: 1 },
    'h650-test': { screen: 1 },
    'h600-five': { screen: 1 },
    'h700-test-bright': { screen: 1 },
    'h665-test': { screen: 1 },
    'h350-test': { favourites: 1 },
    'touch-test': { key: 3, 'activity-part': 1, screen: 1 },
  };

  assert.deepEqual(Object.keys(past), [...SETUPS]);
  assert.deepEqual(Object.keys(expected), [...SETUPS]);

  for (const name of SETUPS) {

    const asked = importAll(reference(name), H300);
    const over = asked.questions.flatMap((one) => (one.ask === 'fewer-activities' ? [one.over] : []));

    assert.deepEqual(over, past[name] === 0 ? [] : [past[name]], name);
    // The same questions as on the 350, but for the sentence, which names the model.
    const unworded = (questions: readonly AdaptedQuestion[]): unknown[] => questions.map((one) => ({ ...one, message: undefined }));
    assert.deepEqual(unworded(asked.questions), unworded(importAll(reference(name), H350).questions), `${name}: what is asked`);

    const on300 = firstActivityOnly(reference(name), H300);
    const on350 = firstActivityOnly(reference(name), H350);

    assert.deepEqual(on300.questions, [], name);
    assert.deepEqual(kinds(on300.left), expected[name], name);
    assert.deepEqual(on300.document.model, H300, name);
    assert.equal(on300.document.activities.length, 1, `${name}: a 300 holds one activity`);

    if (name === 'h350-test') {
      // The one setup that differs: nothing is left on its own model, and its channels on the 300.
      assert.deepEqual(on350.left, [], name);
      assert.deepEqual(carried(on300.document), { ...carried(on350.document), favourites: undefined }, name);
      continue;
    }

    assert.deepEqual(things(on300.left), things(on350.left), `${name}: what is left`);
    assert.deepEqual(on300.ids, on350.ids, `${name}: which id became which`);
    assert.deepEqual(carried(on300.document), carried(on350.document), `${name}: the document`);

  }

});

test('a copy into an empty 300 document brings an activity\'s devices, leaves a fifth favourite channel and a screen, asks of a second activity, and takes seven devices', () => {

  // The 350's TV kijken: its three devices under the target's ids, each on its device key, and KPN's five
  // favourite channels left, as the move leaves them.
  const h350 = reference('h350-test');
  const target = recipe.create(H300);
  const first = copyIntoDocument(h350, target, { activities: ['a1'] });

  assert.equal(first.document.id, target.id);
  assert.deepEqual(first.document.model, H300);
  assert.deepEqual(first.document.devices.map((device) => `${device.id} ${device.name}`), ['d1 LG TV', 'd2 Denon', 'd3 KPN']);
  assert.deepEqual(first.ids, { devices: { d1: 'd1', d3: 'd2', d4: 'd3' }, activities: { a1: 'a1' }, sequences: {} });
  assert.deepEqual(first.document.devices.map((device) => device.key), [
    { place: 0, press: 'short' },
    { place: 2, press: 'short' },
    { place: 3, press: 'short' },
  ]);
  assert.deepEqual(things(first.left), [{ left: 'favourites', device: 'd4', reason: 'not-on-this-model' }]);
  assert.equal(first.document.favourites, undefined);
  assert.deepEqual(errors(first.document), []);

  // The One's TV kijken: the same three devices, and the screen of a remote that has one is left.
  const one = copyIntoDocument(reference('one-test'), recipe.create(H300), { activities: ['a1'] });

  assert.deepEqual(one.document.devices.map((device) => device.name), ['LG TV', 'Denon', 'KPN']);
  assert.deepEqual(things(one.left), [{ left: 'screen', owner: { activity: 'a1' }, reason: 'not-on-this-model' }]);

  // Two activities of the 650's setup: the second is past the one a 300 holds, so the import asks for one fewer and
  // changes nothing.
  const two = copyIntoDocument(reference('h650-test'), recipe.create(H300), { activities: ['a1', 'a2'] });

  assert.deepEqual(two.questions.map((one) => (one.ask === 'fewer-activities' ? [one.ask, one.over] : [one.ask])), [['fewer-activities', 1]]);
  assert.deepEqual(two.document.activities, []);
  assert.deepEqual(two.document.devices, []);

  // Seven devices and no activity: all seven are held, three more than Logitech's software gives a 300.
  const seven = copyIntoDocument(reference('h650-test'), recipe.create(H300), { devices: ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7'] });

  assert.deepEqual(seven.left, []);
  assert.equal(seven.document.devices.length, 7);
  assert.deepEqual(seven.document.activities, []);

});

// ---------------------------------------------------------------------------------------------------
// A model that is not the one named
// ---------------------------------------------------------------------------------------------------

test('a 300 or a 665 stated with another model\'s skin is refused, and so is the 300\'s other printing, which no family serves', () => {

  const source = reference('h350-test');
  const given = JSON.stringify(source);

  const refused: readonly RecipeModel[] = [
    // The 650's skin under the 665's name, and the 350's under the 300's.
    { name: 'Harmony 665', skin: 72 },
    { name: 'Harmony 300', skin: 104 },
    // Skin 78, the 300's other printing: the library knows the 300 by skin 79 alone.
    { name: 'Harmony 300', skin: 78 },
  ];

  for (const model of refused) {
    assert.throws(() => importAll(source, model), RecipeError, JSON.stringify(model));

    // A copy's target is a document, and no document of such a model can be made to copy into.
    assert.throws(() => recipe.create(model), RecipeError, JSON.stringify(model));
  }

  assert.equal(JSON.stringify(source), given, 'a refused move leaves the source as it was');

  // By name alone each is the model the library knows it as, and takes a move.
  assert.deepEqual(importAll(source, { name: 'Harmony 665' }).document.model, { name: 'Harmony 665' });
  assert.deepEqual(importAll(source, { name: 'Harmony 300' }).document.model, { name: 'Harmony 300' });

});

// ---------------------------------------------------------------------------------------------------
// Builds
// ---------------------------------------------------------------------------------------------------

test('a setup imported into the 665, a copy into it, the 350\'s setup imported into the 300 and a copy into it each build', slow(), () => {

  const four = written('h350-test') as { favourites: { channels: string[] }[] };

  four.favourites[0]!.channels.pop();

  const documents = [
    importAll(reference('h650-test'), H665).document,
    copyIntoDocument(reference('one-test'), recipe.create(H665), { activities: ['a1', 'a2'] }).document,
    importAll(reference('h350-test'), H300).document,
    importAll(recipe.open(four), H300).document,
    copyIntoDocument(reference('h350-test'), recipe.create(H300), { activities: ['a1'] }).document,
  ];

  for (const document of documents) {
    const built = buildFromRecipe(document, { builtAt: BUILT_AT, record: false });

    assert.equal(built.kind, 'configuration', document.model.name);
    assert.deepEqual(built.leftOut, [], document.model.name);
  }

});
