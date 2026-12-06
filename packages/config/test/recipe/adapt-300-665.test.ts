/**
 * **A setup moved to a Harmony 300 or a Harmony 665, and devices and activities copied into a document of either**,
 * R60: `moveToModel` and `copyIntoDocument` with the two release models `adapt.test.ts` names nowhere as a target.
 *
 * **What an application does with the two functions.** A person who replaces a remote moves their setup to the new
 * model, and a person with two remotes copies a device or an activity from one document into the other; each
 * answers with the new document and a closed list of what it could not carry, `AdaptedLeft`, which the
 * application shows. `adapt.test.ts` holds that on the Harmony One, 600, 650, 700, 350 and Touch. The Harmony 300
 * and the Harmony 665 are models an application offers the same way, and each is chosen by its own row: the 665
 * by its record in the model table, the 300 beside the 350 outside it. A row that sent either to the wrong
 * family, or gave it another model's counts, would have passed every test that names its sibling.
 *
 * **What is claimed, on the reference documents, with nothing attached and no archive**:
 *
 * * **The Harmony 665 takes what the Harmony 650 takes.** Its own reference moved to its own model comes back with
 *   nothing left. Each of the seven references moved to the 665 leaves exactly what it leaves moved to the 650,
 *   thing for thing, and is the same document but for the model it states: 6 things of the One's setup, 9 of the
 *   350's, 15 of the Touch's and none of the four of its own family. The 650's setup goes to the 665 and back with
 *   nothing left either way, its look and its settings carried. And the count of devices is the 665's own: the
 *   350's eight devices are all carried, where the Harmony 600 leaves the three past its five.
 * * **The Harmony 300 takes what the Harmony 350 takes, but for the favourite channels.** Six of the seven
 *   references leave the same on both and give the same document. The 350's own setup differs in one thing: its
 *   five favourite channels are left on the 300, whose keypad has four favourite keys, where the 350 has five; the
 *   control is the same setup with four channels, which the 300 carries. Its eight devices come across with their
 *   device keys, the four long presses among them: four devices is what Logitech's software gives a 300 and not a
 *   limit of the remote, `reference/remotes/harmony-300/README.md`. Back on the 350 nothing more is left.
 * * **A copy into an empty document of either** brings an activity's devices in the source's order and says which
 *   id became which; into the 665 a whole setup, its sequence among it; into the 300 a second activity is left,
 *   since it holds one, as are an activity's screen and a fifth favourite channel.
 * * **A model stated with another model's skin is refused**, for both, and so is the 300's other printing, skin
 *   78, which no family of the library serves yet.
 *
 * **How a thing left is held**: by what it is, whom it belongs to, its reason and its requirement, and never by
 * its sentence, which names the model and is the toolkit's to word.
 *
 * **What is not claimed**: that a moved or copied document runs on a remote. That each builds is the slow tier's
 * last test, since a build is seconds. Scope: the Harmony 300, skin 79, and the Harmony 665 as targets. No remote.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';

import '../../src/support/resources.node.ts';
import {
  RecipeError,
  buildFromRecipe,
  copyIntoDocument,
  moveToModel,
  recipe,
  type AdaptedLeft,
  type Recipe,
  type RecipeModel,
} from '../../src/node.ts';

const REFERENCES = new URL('../references/', import.meta.url);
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

/** What was left, each thing without its sentence: what it is, whose, why, and under which requirement. */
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

test('the 665\'s own setup moved to the 665 comes back under the same ids with nothing left', () => {

  const source = reference('h665-test');
  const given = JSON.stringify(source);
  const moved = moveToModel(source, H665);

  assert.equal(JSON.stringify(source), given, 'the source is left as it was');
  assert.deepEqual(moved.left, []);
  assert.deepEqual(without(moved.document), without(source));
  assert.deepEqual(moved.document.model, H665);
  assert.equal(moved.document.devices.length, 7);
  assert.equal(moved.document.activities.length, 5);
  assert.deepEqual(errors(moved.document), []);

});

test('each of the seven setups moved to the 665 leaves what it leaves on the 650, thing for thing, and is the same document but for its model', () => {

  /** How many things each setup leaves on the 665, by kind. */
  const expected: Readonly<Record<(typeof SETUPS)[number], Record<string, number>>> = {
    // The One's five settings a 665 has none of, and its look.
    'one-test': { setting: 5, look: 1 },
    'h650-test': {},
    'h600-five': {},
    'h700-test-bright': {},
    'h665-test': {},
    // The 350's eight device keys, which a remote with a screen has none of, and its favourite channels.
    'h350-test': { 'device-part': 8, favourites: 1 },
    // The Touch's six held keys, two screens an activity opens on, and its seven settings.
    'touch-test': { key: 6, 'activity-part': 2, setting: 7 },
  };

  assert.deepEqual(Object.keys(expected), [...SETUPS]);

  for (const name of SETUPS) {
    const on665 = moveToModel(reference(name), H665);
    const on650 = moveToModel(reference(name), H650);

    assert.deepEqual(kinds(on665.left), expected[name], name);
    assert.deepEqual(things(on665.left), things(on650.left), `${name}: what is left`);
    assert.deepEqual(on665.ids, on650.ids, `${name}: which id became which`);
    assert.deepEqual(without(on665.document, 'model'), without(on650.document, 'model'), `${name}: the document`);
    assert.deepEqual(on665.document.model, H665, name);
  }

});

test('the 650\'s setup goes to the 665 and back with nothing left either way, its look and its settings carried', () => {

  const h650 = reference('h650-test');
  const to665 = moveToModel(h650, H665);

  assert.deepEqual(to665.left, []);
  assert.deepEqual(to665.document.choices, h650.choices);
  assert.deepEqual(to665.document.settings, h650.settings);
  assert.deepEqual(errors(to665.document), []);

  const back = moveToModel(to665.document, H650);

  assert.deepEqual(back.left, []);
  assert.deepEqual(without(back.document), without(h650));

});

test('the count of devices is the 665\'s own: the 350\'s eight are carried to it, where the Harmony 600 leaves the three past its five', () => {

  const overLimit = (left: readonly AdaptedLeft[]): unknown[] => things(left).filter((one) => one['reason'] === 'over-limit');

  const on665 = moveToModel(reference('h350-test'), H665);

  assert.equal(on665.document.devices.length, 8);
  assert.deepEqual(overLimit(on665.left), []);

  // The control: the same setup on a model of the same family that holds five.
  const on600 = moveToModel(reference('h350-test'), H600);

  assert.equal(on600.document.devices.length, 5);
  assert.deepEqual(overLimit(on600.left), [
    { left: 'device', device: 'd6', reason: 'over-limit' },
    { left: 'device', device: 'd7', reason: 'over-limit' },
    { left: 'device', device: 'd8', reason: 'over-limit' },
  ]);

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
  assert.deepEqual(first.document.activities, [one.activities[0]]);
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
    { left: 'activity-part', activity: 'a1', part: 'opensOn', reason: 'not-built', requirement: 91 },
    { left: 'key', owner: { activity: 'a1' }, key: 'Menu', press: 'held', reason: 'not-on-this-model' },
  ]);

});

// ---------------------------------------------------------------------------------------------------
// The Harmony 300
// ---------------------------------------------------------------------------------------------------

test('the 350\'s setup moved to the 300 keeps its eight devices with their device keys and its one activity, and leaves its five favourite channels', () => {

  const h350 = reference('h350-test');
  const moved = moveToModel(h350, H300);

  // One thing: KPN's five channels, one more than the four favourite keys of a 300.
  assert.deepEqual(things(moved.left), [{ left: 'favourites', device: 'd4', reason: 'not-on-this-model' }]);
  assert.equal(moved.document.favourites, undefined);
  assert.deepEqual(h350.favourites?.map((one) => one.channels.length), [5]);

  // Everything else is the 350's setup: eight devices, each on its device key, four of them on a long press.
  assert.deepEqual(without(moved.document, 'model'), without(h350, 'model', 'favourites'));
  assert.deepEqual(moved.document.model, H300);
  assert.equal(moved.document.devices.length, 8);
  assert.deepEqual(moved.document.devices.map((device) => device.key), h350.devices.map((device) => device.key));
  assert.equal(moved.document.devices.filter((device) => device.key?.press === 'long').length, 4);
  assert.deepEqual(moved.document.activities.map((activity) => activity.name), ['TV kijken']);
  assert.deepEqual(errors(moved.document), []);

  // Back on the 350 nothing more is left, and the channels left on the way are not brought back.
  const back = moveToModel(moved.document, H350);

  assert.deepEqual(back.left, []);
  assert.deepEqual(without(back.document), without(h350, 'favourites'));

});

test('the control: with four favourite channels the same setup is carried to the 300 whole', () => {

  const four = written('h350-test') as { favourites: { channels: string[] }[] };

  four.favourites[0]!.channels.pop();

  const source = recipe.open(four);
  const moved = moveToModel(source, H300);

  assert.deepEqual(moved.left, []);
  assert.deepEqual(moved.document.favourites, [{ device: 'KPN', channels: ['1', '2', '3', '666'] }]);
  assert.deepEqual(without(moved.document, 'model'), without(source, 'model'));
  assert.deepEqual(errors(moved.document), []);

});

test('each of the seven setups moved to the 300 leaves what it leaves on the 350, but for the 350\'s own favourite channels', () => {

  /** How many things each setup leaves on the 300, by kind. */
  const expected: Readonly<Record<(typeof SETUPS)[number], Record<string, number>>> = {
    // The screen of the one activity kept, the four activities past the one a 300 holds, and the look.
    'one-test': { screen: 1, activity: 4, look: 1 },
    'h650-test': { screen: 1, activity: 4, look: 1 },
    // The 600's setup holds four activities, so three are past the one.
    'h600-five': { screen: 1, activity: 3, look: 1 },
    'h700-test-bright': { screen: 1, activity: 4, look: 1 },
    'h665-test': { screen: 1, activity: 4, look: 1 },
    'h350-test': { favourites: 1 },
    'touch-test': { key: 3, 'activity-part': 1, screen: 1, activity: 4 },
  };

  assert.deepEqual(Object.keys(expected), [...SETUPS]);

  for (const name of SETUPS) {
    const on300 = moveToModel(reference(name), H300);
    const on350 = moveToModel(reference(name), H350);

    assert.deepEqual(kinds(on300.left), expected[name], name);
    assert.deepEqual(on300.document.model, H300, name);
    assert.equal(on300.document.activities.length, 1, `${name}: a 300 holds one activity`);

    if (name === 'h350-test') {
      // The one setup that differs: nothing is left on its own model, and its channels on the 300.
      assert.deepEqual(on350.left, [], name);
      assert.deepEqual(without(on300.document, 'model'), without(on350.document, 'model', 'favourites'), name);
      continue;
    }

    assert.deepEqual(things(on300.left), things(on350.left), `${name}: what is left`);
    assert.deepEqual(on300.ids, on350.ids, `${name}: which id became which`);
    assert.deepEqual(without(on300.document, 'model'), without(on350.document, 'model'), `${name}: the document`);
  }

});

test('a copy into an empty 300 document brings an activity\'s devices, leaves a fifth favourite channel, a screen and a second activity, and takes seven devices', () => {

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

  // Two activities of the 650's setup: the first is held, the second is past the one a 300 holds, and the
  // devices of both come, since a device is copied whether or not its activity is.
  const two = copyIntoDocument(reference('h650-test'), recipe.create(H300), { activities: ['a1', 'a2'] });

  assert.deepEqual(two.document.activities.map((activity) => activity.name), ['TV kijken']);
  assert.deepEqual(two.document.devices.map((device) => device.name), ['LG TV', 'Plasma', 'Denon', 'KPN', 'Kodi']);
  assert.deepEqual(things(two.left), [
    { left: 'screen', owner: { activity: 'a1' }, reason: 'not-on-this-model' },
    { left: 'activity', activity: 'a2', reason: 'over-limit' },
  ]);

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
    assert.throws(() => moveToModel(source, model), RecipeError, JSON.stringify(model));

    // A copy's target is a document, and no document of such a model can be made to copy into.
    assert.throws(() => recipe.create(model), RecipeError, JSON.stringify(model));
  }

  assert.equal(JSON.stringify(source), given, 'a refused move leaves the source as it was');

  // By name alone each is the model the library knows it as, and takes a move.
  assert.deepEqual(moveToModel(source, { name: 'Harmony 665' }).document.model, { name: 'Harmony 665' });
  assert.deepEqual(moveToModel(source, { name: 'Harmony 300' }).document.model, { name: 'Harmony 300' });

});

// ---------------------------------------------------------------------------------------------------
// Builds
// ---------------------------------------------------------------------------------------------------

test('a setup moved to the 665, a copy into it, the 350\'s setup moved to the 300 and a copy into it each build', slow(), () => {

  const four = written('h350-test') as { favourites: { channels: string[] }[] };

  four.favourites[0]!.channels.pop();

  const documents = [
    moveToModel(reference('h650-test'), H665).document,
    copyIntoDocument(reference('one-test'), recipe.create(H665), { activities: ['a1', 'a2'] }).document,
    moveToModel(reference('h350-test'), H300).document,
    moveToModel(recipe.open(four), H300).document,
    copyIntoDocument(reference('h350-test'), recipe.create(H300), { activities: ['a1'] }).document,
  ];

  for (const document of documents) {
    const built = buildFromRecipe(document, { builtAt: BUILT_AT, record: false });

    assert.equal(built.kind, 'configuration', document.model.name);
    assert.deepEqual(built.leftOut, [], document.model.name);
  }

});
