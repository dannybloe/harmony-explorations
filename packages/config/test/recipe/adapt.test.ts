/**
 * **Devices and activities imported from one document into another**: `copyIntoDocument`, the closed list of what
 * it leaves out, `AdaptedLeft`, and the closed list of what it asks the person, `AdaptedQuestion`. A whole setup moves to
 * another model as everything imported into an empty document of that model.
 *
 * **What is claimed, on the reference documents, with nothing attached and no archive**:
 *
 * * **Everything into an empty document of its own model gives it back**: each of the six references, the Harmony
 *   One's, 650's, 600's, 700's, 350's and Touch's, comes back with the same devices, activities, favourite channels and
 *   protocol definitions, under the same ids, nothing left and nothing asked, and the target keeps its own settings,
 *   language, look and `about`. Ids are given in the source's order: a source whose first device was removed comes
 *   back with its devices numbered from the first, and the map of ids says which became which, the marks of needing
 *   attention the removal left carried with them.
 * * **Between the Harmony 650 and the Harmony One, and back**: the two test setups hold the same devices and
 *   activities, so the 650's imported into an empty One is the One's, the activity's sequence, written by its commands,
 *   coming over as it is; the same the other way round, and back again nothing is left. Each has no error in
 *   `recipe.check`, as its source has none, and builds, in the slow tier, since a build of either is seconds.
 * * **Past a limit the import asks and changes nothing**: the 650's setup and the Touch's into an empty Harmony 350
 *   ask for four activities fewer; chosen with one, each leaves exactly what the 350 cannot hold, each once, the
 *   screen, and on the Touch's the keys of a model whose keys nobody builds yet and the screen an activity opens on.
 *   The 650's into an empty Harmony 600 asks for two devices fewer, and without the two activities using them fits.
 * * **A control per kind of thing left or asked**: each cause taken away carries the thing. Seven devices are no
 *   question on the 700, which holds eight; activities past the 350's one switched off take no part, so nothing is asked
 *   and they are carried; a screen is carried to a model with one; a sequence's step sending a command the One has no
 *   key for, the 650's Red, is carried, since a sequence names commands and no key; a held press is left on the One
 *   where the short press of the same key is carried; a key the 350 builds none of is carried on the One; the screen an
 *   activity opens on is carried to its own model; favourite channels the One's build writes none of are carried on the
 *   350's own model, as are device keys. The Touch's settings and a language chosen for the One are no device's or
 *   activity's, so the target keeps its own.
 * * **A copy brings an activity's devices, and asks before using one the target holds**: an activity copied into an
 *   empty document brings its three devices in the source's order; a second activity using a device the document holds
 *   with the same content asks, and changes nothing until answered: used, nothing of the source's device is copied;
 *   copied again, the name it would take is the next question, and answered with another it is added under that one.
 *   Copied a second time, every device and the activity's name are asked at once. An answer naming a device that is not
 *   the same is refused. A key sending a command of a device not copied is left as unknown, and carried with that device
 *   chosen; a mark on the favourite channels is left where the target marks another activity, and carried into a
 *   document marking none; a device past the target's count is asked about, after the device it holds is answered; a
 *   device copied brings its favourite channels to a model whose build takes them and leaves them on one whose build
 *   does not. An id the source does not hold is refused.
 * * **A device is copied whole and never looked up again**: a device holding a command learned under a name its
 *   definition lacks, and the library entry and version it was copied from, comes over with both and with the
 *   definition the source held, where it came from included. The control is the same device with neither, which comes
 *   over with neither.
 *
 * **What is not claimed**: that an imported document runs on a remote, and that the result of an import into a model
 * whose build does not read a field the source states builds: such a field is kept, as the toolkit keeps it, and
 * `recipe.check` lists it. A sequence or a command the toolkit refuses on its own is not met on these documents, so the
 * kinds `sequence` and `command` are not exercised.
 *
 * Scope: every model of the reference documents, and the Harmony 700 as a target. No remote.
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

const ONE: RecipeModel = { name: 'Harmony One', skin: 54 };
const H650: RecipeModel = { name: 'Harmony 650', skin: 72 };
const H600: RecipeModel = { name: 'Harmony 600 EMEA', skin: 73 };
const H700: RecipeModel = { name: 'Harmony 700', skin: 66 };
const H350: RecipeModel = { name: 'Harmony 350', skin: 104 };
const TOUCH: RecipeModel = { name: 'Harmony Touch', skin: 99 };

/** A reference document as written, parsed. */
const written = (name: string): Record<string, unknown> => JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8'));

/** A reference document, opened, so every device and activity has its id. */
const reference = (name: string): Recipe => recipe.open(written(name));

/**
 * A document without what a fresh document makes of its own, its counting and its id, and without the
 * members named.
 */
function without(document: Recipe, ...members: string[]): Record<string, unknown> {

  const out: Record<string, unknown> = { ...document };
  for (const member of ['highestIds', 'id', ...members]) delete out[member];

  return out;

}

/** An activity without its keys, for one imported into another model, whose map is that model's. */
function withoutKeys(activity: Recipe['activities'][number]): Record<string, unknown> {
  const { keys: _keys, ...rest } = activity;
  return rest;
}

/** How many of each kind a list of what was left holds. */
function kinds(left: readonly AdaptedLeft[]): Record<string, number> {

  const out: Record<string, number> = {};
  for (const one of left) out[one.left] = (out[one.left] ?? 0) + 1;

  return out;

}

/** The errors `recipe.check` lists, by code and sentence. */
const errors = (document: Recipe): string[] => recipe
  .check(document)
  .filter((one) => one.severity === 'error')
  .map((one) => `${one.code}: ${one.message}`);

/** What an import carries of a document, its devices and activities with what they bring: the rest is the target's. */
function carried(document: Recipe): Record<string, unknown> {

  const { devices, activities, favourites, protocols } = document;

  return {
    devices,
    activities,
    favourites,
    protocols,
  };

}

/** What an empty document of `model` holds of its own, which an import into it leaves as it is. */
function ownOf(model: RecipeModel): Record<string, unknown> {

  const empty = recipe.create(model);

  return {
    settings: empty.settings,
    language: empty.language,
    choices: empty.choices,
    about: empty.about,
  };

}

/** The same of a document an import made. */
const ownOfDocument = (document: Recipe): Record<string, unknown> => ({
  settings: document.settings,
  language: document.language,
  choices: document.choices,
  about: document.about,
});

/** The question the 350 asks of four activities taking part past its one. */
const FOUR_PAST_THE_350: AdaptedQuestion = {
  ask: 'fewer-activities',
  over: 4,
  message: 'a Harmony 350 holds 1 activity switched on with a device, and the document holds that many',
};

// ---------------------------------------------------------------------------------------------------
// The same model
// ---------------------------------------------------------------------------------------------------

test('everything imported into an empty document of its own model gives each reference back under the same ids, with nothing left', () => {

  const cases = [
    ['one-test', ONE],
    ['h650-test', H650],
    ['h600-five', H600],
    ['h700-test-bright', H700],
    ['h350-test', H350],
    ['touch-test', TOUCH],
  ] as const;

  for (const [name, model] of cases) {

    const source = reference(name);
    const given = JSON.stringify(source);
    const moved = importAll(source, model);

    assert.equal(JSON.stringify(source), given, `${name}: the source is left as it was`);
    assert.deepEqual(moved.questions, [], name);
    assert.deepEqual(moved.left, [], name);
    assert.deepEqual(carried(moved.document), carried(source), name);
    // The remote's own is the empty document's, as the target had it.
    assert.deepEqual(ownOfDocument(moved.document), ownOf(model), name);

    // The document is the target, with an id of its own, where the reference opened has none.
    assert.equal(source.id, undefined, name);
    assert.match(moved.document.id ?? '', /^[0-9a-f]{32}$/, name);

    // Every id maps to itself, since every reference's ids run in order.
    const ids = (list: readonly { readonly id?: string }[]): Record<string, string> =>
      Object.fromEntries(list.map((one) => [one.id!, one.id!]));
    assert.deepEqual(moved.ids.devices, ids(source.devices), name);
    assert.deepEqual(moved.ids.activities, ids(source.activities), name);
    assert.deepEqual(moved.ids.sequences, ids(source.activities.flatMap((one) => one.sequences ?? [])), name);

  }

});

test('an import gives ids afresh in the source\'s order, says which became which, and carries the marks a removal left', () => {

  const source = recipe.remove(reference('one-test'), { device: 'd1' }).document;
  const moved = importAll(source, ONE);

  assert.deepEqual(moved.left, []);
  assert.deepEqual(moved.document.devices.map((one) => `${one.id} ${one.name}`), [
    'd1 Plasma', 'd2 Denon', 'd3 KPN', 'd4 Kodi', 'd5 Switch', 'd6 Sony HT',
  ]);
  assert.deepEqual(moved.ids.devices, { d2: 'd1', d3: 'd2', d4: 'd3', d5: 'd4', d6: 'd5', d7: 'd6' });

  // The two activities that used LG TV keep the mark the removal set, as recorded.
  const marked = moved.document.activities.filter((one) => one.attention !== undefined).map((one) => one.name);
  assert.deepEqual(marked, ['TV kijken', 'Kodi kijken']);
  assert.deepEqual(moved.document.activities.map((one) => one.attention), source.activities.map((one) => one.attention));

  // The control: the source's ids, which the import does not keep.
  assert.deepEqual(source.devices.map((one) => one.id), ['d2', 'd3', 'd4', 'd5', 'd6', 'd7']);

});

// ---------------------------------------------------------------------------------------------------
// Between the Harmony 650 and the Harmony One
// ---------------------------------------------------------------------------------------------------

test('the 650\'s setup imported into an empty One is the One\'s, and back again nothing is left', () => {

  const h650 = reference('h650-test');
  const one = reference('one-test');

  // The two setups hold the same devices and activities, so each imported into the other's model is the other's.
  const toOne = importAll(h650, ONE);
  assert.deepEqual(toOne.questions, []);
  assert.deepEqual(toOne.left, []);
  assert.deepEqual(carried(toOne.document), carried(one));
  assert.deepEqual(ownOfDocument(toOne.document), ownOf(ONE));
  assert.deepEqual(toOne.document.activities[4]!.screen![3], { sequence: 'Radio' });
  assert.deepEqual(toOne.document.activities[4]!.sequences, [{
    id: 's1',
    name: 'Radio',
    steps: [{ device: 'KPN', command: '1' }, { pause: 20 }, { device: 'KPN', command: '2' }],
  }]);

  const to650 = importAll(one, H650);
  assert.deepEqual(to650.left, []);
  assert.deepEqual(carried(to650.document), carried(h650));
  assert.deepEqual(ownOfDocument(to650.document), ownOf(H650));

  const back = importAll(to650.document, ONE);
  assert.deepEqual(back.left, []);
  assert.deepEqual(carried(back.document), carried(one));

  // Each passes the check as its source does, with no error.
  assert.deepEqual(errors(h650), []);
  assert.deepEqual(errors(one), []);
  assert.deepEqual(errors(toOne.document), []);
  assert.deepEqual(errors(to650.document), []);

});

test('the 650\'s setup imported into the One, the One\'s into the 650, and a copy between them each build', slow(), () => {

  const toOne = importAll(reference('h650-test'), ONE).document;
  const to650 = importAll(reference('one-test'), H650).document;
  const copied = copyIntoDocument(reference('one-test'), recipe.create(H650), { activities: ['a1', 'a2'] }).document;

  for (const document of [toOne, to650, copied]) {
    const built = buildFromRecipe(document, { builtAt: BUILT_AT, record: false });
    assert.equal(built.kind, 'configuration', document.model.name);
    assert.deepEqual(built.leftOut, [], document.model.name);
  }

});

// ---------------------------------------------------------------------------------------------------
// To a smaller model
// ---------------------------------------------------------------------------------------------------

test('the 650\'s setup into an empty 350 asks for four activities fewer, and with one chosen leaves its one screen', () => {

  const h650 = reference('h650-test');
  const asked = importAll(h650, H350);

  // Past the 350's one activity nothing is kept: which to leave out is the person's.
  assert.deepEqual(asked.questions, [FOUR_PAST_THE_350]);
  assert.deepEqual(asked.left, []);
  assert.deepEqual(carried(asked.document), carried(recipe.create(H350)));

  const chosen = copyIntoDocument(h650, recipe.create(H350), {
    devices: h650.devices.map((one) => one.id!),
    activities: ['a1'],
  });

  assert.deepEqual(chosen.questions, []);
  assert.deepEqual(chosen.left, [
    { left: 'screen', owner: { activity: 'a1' }, reason: 'not-on-this-model', message: 'a Harmony 350 has no screen' },
  ]);
  assert.equal(chosen.document.devices.length, 7);
  assert.deepEqual(chosen.document.activities.map((one) => one.name), ['TV kijken']);
  // The 350's own settings stay its own: the 650's are no device's or activity's.
  assert.deepEqual(ownOfDocument(chosen.document), ownOf(H350));

});

test('the Touch\'s setup into an empty 350 asks for four activities fewer, and with Watch TV chosen leaves five things, each once', () => {

  const touch = reference('touch-test');
  assert.deepEqual(importAll(touch, H350).questions, [FOUR_PAST_THE_350]);

  const moved = copyIntoDocument(touch, recipe.create(H350), {
    devices: touch.devices.map((one) => one.id!),
    activities: ['a1'],
  });
  // A device's own short press is built on the 350, so the Touch's Info, Red and Exit keys come across; a held press is
  // built on no compiled family, and an activity's key is not built on the 350, whose activity has no map.
  const notBuilt = (
    owner: { readonly device: string } | { readonly activity: string },
    key: string,
    press: 'short' | 'held',
    // What is not built: a held press on any compiled family, or any key of an activity on the 350.
    waits: 'held press' | 'activity map',
  ): AdaptedLeft => ({
    left: 'key',
    owner,
    key,
    press,
    reason: 'not-built',
    message: waits === 'held press'
      ? 'recipe.setKey for a held press is not built yet'
      : 'recipe.setKey for the Harmony 350 is not built yet',
  });

  assert.deepEqual(moved.questions, []);
  assert.deepEqual(moved.left, [
    notBuilt({ device: 'd1' }, 'Menu', 'held', 'held press'),
    notBuilt({ device: 'd2' }, 'Info', 'held', 'held press'),
    {
      left: 'activity-part',
      activity: 'a1',
      part: 'opensOn',
      reason: 'not-on-this-model',
      message: 'a Harmony 350 has no screen, so an activity opens on none',
    },
    notBuilt({ activity: 'a1' }, 'Menu', 'held', 'activity map'),
    { left: 'screen', owner: { activity: 'a1' }, reason: 'not-on-this-model', message: 'a Harmony 350 has no screen' },
  ]);
  assert.deepEqual(kinds(moved.left), { key: 3, 'activity-part': 1, screen: 1 });
  assert.equal(new Set(moved.left.map((one) => JSON.stringify(one))).size, 5, 'each said once');
  assert.equal(moved.document.devices.length, 7);
  assert.deepEqual(moved.document.activities.map((one) => one.name), ['Watch TV']);

});

test('the 650\'s setup into an empty 600 asks for two devices fewer, and without the two activities using them fits', () => {

  const h650 = reference('h650-test');
  const asked = importAll(h650, H600);

  assert.deepEqual(asked.questions, [{
    ask: 'fewer-devices',
    over: 2,
    message: 'a Harmony 600 EMEA holds 5 devices, and the document holds 0',
  }]);
  assert.deepEqual(asked.left, []);
  assert.deepEqual(carried(asked.document), carried(recipe.create(H600)));

  // Muziek uses Sony HT and Kodi kijken Switch, the two past the five: chosen without them, everything fits.
  const chosen = copyIntoDocument(h650, recipe.create(H600), { activities: ['a1', 'a2', 'a5'] });
  assert.deepEqual(chosen.questions, []);
  assert.deepEqual(chosen.left, []);
  assert.deepEqual(chosen.document.devices.map((one) => one.name), ['LG TV', 'Plasma', 'Denon', 'KPN', 'Kodi']);
  assert.deepEqual(errors(chosen.document), []);

});

// ---------------------------------------------------------------------------------------------------
// A control per kind of thing left
// ---------------------------------------------------------------------------------------------------

test('the controls: each cause taken away, the thing is carried', () => {

  // Devices past the count: the 700 holds eight, so the 650's seven are no question there.
  const to700 = importAll(reference('h650-test'), H700);
  assert.deepEqual(to700.questions, []);
  assert.deepEqual(to700.left, []);
  assert.equal(to700.document.devices.length, 7);

  // Activities past the 350's one: switched off, they take no part, so no question is asked and they are carried;
  // only the screens are left.
  let off = reference('h650-test');
  for (const id of ['a2', 'a3', 'a4', 'a5']) off = recipe.setActivity(off, id, { enabled: false }).document;
  const offTo350 = importAll(off, H350);
  assert.deepEqual(offTo350.questions, []);
  assert.deepEqual(kinds(offTo350.left), { screen: 5 });
  assert.deepEqual(offTo350.document.activities.map((one) => one.enabled), [undefined, false, false, false, false]);

  // A step of a sequence sending a command the One has no key for, the box's Red, which the 650 has a key of: a
  // sequence names a command and no key, so it is carried whole, entry and all, and nothing is left.
  const red = written('h650-test') as { activities: { sequences?: { steps: { command?: string }[] }[] }[] };
  red.activities[4]!.sequences![0]!.steps[2]!.command = 'Red';
  const redToOne = importAll(recipe.open(red), ONE);
  assert.deepEqual(redToOne.left, []);
  assert.deepEqual(redToOne.document.activities[4]!.sequences![0]!.steps, [
    { device: 'KPN', command: '1' },
    { pause: 20 },
    { device: 'KPN', command: 'Red' },
  ]);
  assert.deepEqual(redToOne.document.activities[4]!.screen![3], { sequence: 'Radio' });

  // A held press is left on the One, the short press of the same key carried; a key the 350 builds none of is
  // carried on the One.
  const touchToOne = importAll(reference('touch-test'), ONE);
  const keysLeft = touchToOne.left.flatMap((one) => (one.left === 'key' ? [`${JSON.stringify(one.owner)} ${one.key} ${one.press}`] : []));
  assert.deepEqual(keysLeft, [
    '{"device":"d1"} Menu held',
    '{"device":"d2"} Info held',
    '{"device":"d2"} Red short',
    '{"activity":"a1"} Menu held',
    '{"activity":"a2"} Guide held',
    '{"activity":"a2"} Yellow short',
    '{"activity":"a2"} Yellow held',
    '{"activity":"a4"} FastForward held',
  ]);
  // The person's choices carried over the One's own map, every other key as the One's rules work it out.
  const chosen = (device: string): string[] => recipe.keys(touchToOne.document, { device }).flatMap((one) => one.presses
    .filter((press) => !press.isDefault)
    .map((press) => `${one.key} ${press.press}: ${JSON.stringify(press.action)}`));
  assert.deepEqual(chosen(touchToOne.document.devices[1]!.id!), ['Info short: {"device":"d2","command":"ModeJazzClub"}']);
  assert.deepEqual(chosen(touchToOne.document.devices[5]!.id!), ['Exit short: {"nothing":true}']);

  // The screen an activity opens on: Watch TV's favourites page is one the One has and its build does not open an
  // activity on yet, so not built; Watch a Blu-ray's gesture screen is none the One has; carried to its own model,
  // above, and to none on the 350, which has no screen.
  const opens = touchToOne.left.filter((one) => one.left === 'activity-part');
  assert.deepEqual(opens.map((one) => (one.left === 'activity-part' ? [one.activity, one.part, one.reason] : [])), [
    ['a1', 'opensOn', 'not-built'],
    ['a2', 'opensOn', 'not-on-this-model'],
  ]);

  assert.deepEqual(kinds(touchToOne.left), { key: 8, 'activity-part': 2 });

  // What is the remote's own is the target's whatever the source states: the Touch's seven settings and a language
  // chosen for the One's fixed words are no device's or activity's, so the target keeps its own.
  assert.deepEqual(ownOfDocument(touchToOne.document), ownOf(ONE));
  const english = recipe.setLanguage(reference('one-test'), 'en').document;
  const englishTo650 = importAll(english, H650);
  assert.equal(english.language, 'en');
  assert.deepEqual(ownOfDocument(englishTo650.document), ownOf(H650));

  // Favourite channels and device keys, which the One's build writes none of and it has none of; carried on the 350's
  // own model, above.
  const h350ToOne = importAll(reference('h350-test'), ONE);
  assert.deepEqual(kinds(h350ToOne.left), { 'device-part': 8, favourites: 1 });
  assert.deepEqual(h350ToOne.left.at(-1), {
    left: 'favourites',
    device: 'd4',
    // Not offered on a Harmony One, as the check gave it: a person puts channels on a subscreen instead.
    reason: 'not-on-this-model',
    message: 'a Harmony One takes no favourite channels; put the channels on a page of their own, a subscreen, '
      + 'and the document states some for KPN',
  });
  assert.deepEqual(h350ToOne.left[0], {
    left: 'device-part',
    device: 'd1',
    part: 'deviceKey',
    reason: 'not-on-this-model',
    message: 'a Harmony One has no device keys',
  });
  assert.equal(h350ToOne.document.favourites, undefined);
  assert.deepEqual(h350ToOne.document.devices.map((one) => one.key), new Array(8).fill(undefined));
  assert.deepEqual(errors(h350ToOne.document), []);

});

// ---------------------------------------------------------------------------------------------------
// Copies
// ---------------------------------------------------------------------------------------------------

test('an activity copied into an empty document brings its devices, and a second asks before using one the document holds', () => {

  const one = reference('one-test');
  const target = recipe.create(H650);
  const first = copyIntoDocument(one, target, { activities: ['a1'] });

  assert.deepEqual(first.left, []);
  // A copy adds to the target, which stays the same document under its own id.
  assert.notEqual(target.id, undefined);
  assert.equal(first.document.id, target.id);
  assert.deepEqual(first.document.devices.map((one) => `${one.id} ${one.name}`), ['d1 LG TV', 'd2 Denon', 'd3 KPN']);
  assert.deepEqual(first.ids, { devices: { d1: 'd1', d3: 'd2', d4: 'd3' }, activities: { a1: 'a1' }, sequences: {} });
  // The activity as the One's states it, its keys the 650's own map worked out, since none of the One's is a choice.
  assert.deepEqual(first.document.activities.map((one) => withoutKeys(one)), [withoutKeys(one.activities[0]!)]);
  assert.deepEqual(recipe.resetKeys(first.document, { activity: 'a1' }).effects, []);

  // Film kijken uses Denon too, which the document holds with the same content: whether to use it or add it again is
  // the person's, so the import asks and changes nothing.
  const asked = copyIntoDocument(one, first.document, { activities: ['a2'] });
  assert.deepEqual(asked.questions, [{ ask: 'same-device', device: 'd3', held: ['d2'] }]);
  assert.deepEqual(asked.left, []);
  assert.equal(asked.document, first.document);
  assert.deepEqual(asked.ids, { devices: {}, activities: {}, sequences: {} });

  // Answered with the document's own, it is used and nothing of the source's Denon is copied.
  const second = copyIntoDocument(one, first.document, { activities: ['a2'], sameDevices: { d3: 'd2' } });
  assert.deepEqual(second.questions, []);
  assert.deepEqual(second.left, []);
  assert.deepEqual(second.document.devices.map((one) => one.name), ['LG TV', 'Denon', 'KPN', 'Plasma', 'Kodi']);
  assert.deepEqual(second.ids.devices, { d3: 'd2', d2: 'd4', d5: 'd5' });
  assert.deepEqual(withoutKeys(second.document.activities[1]!), withoutKeys(one.activities[1]!));
  assert.deepEqual(recipe.resetKeys(second.document, { activity: second.document.activities[1]!.id! }).effects, []);
  assert.deepEqual(errors(second.document), []);

  // The control: into the empty document Film kijken brings Denon with it.
  const alone = copyIntoDocument(one, recipe.create(H650), { activities: ['a2'] });
  assert.deepEqual(alone.left, []);
  assert.deepEqual(alone.document.devices.map((one) => one.name), ['Plasma', 'Denon', 'Kodi']);

  // Answered `copy`, Denon is added again, and its name, which the document holds, is the next question; answered
  // with another name, it is added under that one.
  const copyAgain = copyIntoDocument(one, first.document, { activities: ['a2'], sameDevices: { d3: 'copy' } });
  assert.deepEqual(copyAgain.questions, [{ ask: 'device-name', device: 'd3', name: 'Denon' }]);
  const named = copyIntoDocument(one, first.document, {
    activities: ['a2'],
    sameDevices: { d3: 'copy' },
    deviceNames: { d3: 'Denon in the bedroom' },
  });
  assert.deepEqual(named.questions, []);
  assert.deepEqual(named.document.devices.map((one) => one.name), ['LG TV', 'Denon', 'KPN', 'Plasma', 'Denon in the bedroom', 'Kodi']);
  assert.deepEqual(errors(named.document), []);

  // Copied again, every device is one the document holds and the activity's name is taken: four questions, each
  // asked at once, and answered the activity comes in under its new name using the document's three devices.
  const again = copyIntoDocument(one, second.document, { activities: ['a2'] });
  assert.deepEqual(again.questions, [
    { ask: 'same-device', device: 'd2', held: ['d4'] },
    { ask: 'same-device', device: 'd3', held: ['d2'] },
    { ask: 'same-device', device: 'd5', held: ['d5'] },
    { ask: 'activity-name', activity: 'a2', name: 'Film kijken' },
  ]);
  const answered = copyIntoDocument(one, second.document, {
    activities: ['a2'],
    sameDevices: { d2: 'd4', d3: 'd2', d5: 'd5' },
    activityNames: { a2: 'Film kijken boven' },
  });
  assert.deepEqual(answered.left, []);
  assert.equal(answered.document.devices.length, 5);
  assert.deepEqual(answered.document.activities.map((one) => one.name), ['TV kijken', 'Film kijken', 'Film kijken boven']);

  // An answer naming a device of the document that is not the same device is refused.
  assert.throws(() => copyIntoDocument(one, first.document, { activities: ['a2'], sameDevices: { d3: 'd1' } }), (error: unknown) => {
    assert.ok(error instanceof recipe.ChangeRefused);
    assert.equal(error.reason, 'invalid');
    assert.equal(error.message, 'device d1 of the target is not the same device as d3');
    return true;
  });

});

test('a device is copied whole, its own learned command and the library entry it came from with it', () => {

  // The One's LG TV as a person would hold it after a while: copied from an entry of their library, and given a
  // command learned from its own remote under a name the catalogue's definition does not have.
  const source = written('one-test') as { devices: Record<string, unknown>[] };
  const learned = {
    learned: [9000, 4500, 560, 560, 560, 1690],
    periodNs: 26315,
    source: 'learned',
  };
  const copiedFrom = {
    entry: 'lg-tv',
    version: 'a'.repeat(64),
  };

  source.devices[0] = {
    ...source.devices[0],
    commands: { 'Sound Mode': { code: learned } },
    copiedFrom,
  };

  const one = recipe.open(source);
  const copied = copyIntoDocument(one, recipe.create(H650), { activities: ['a1'] });
  const tv = copied.document.devices.find((device) => device.name === 'LG TV');

  assert.deepEqual(copied.left, []);
  assert.deepEqual(tv?.commands, { 'Sound Mode': { code: learned } });
  assert.deepEqual(tv?.copiedFrom, copiedFrom);
  // The definition is the one the document held, where it came from included: nothing was looked up again.
  assert.deepEqual(tv?.definition, one.devices[0]!.definition);

  // The control: a device that came from no entry and holds no command of its own comes over without either.
  const plain = copyIntoDocument(reference('one-test'), recipe.create(H650), { activities: ['a1'] });
  const plainTv = plain.document.devices.find((device) => device.name === 'LG TV');

  assert.equal(plainTv?.copiedFrom, undefined);
  assert.equal(plainTv?.commands, undefined);

});

test('a copy leaves a key sending a device not copied and a second mark on the favourites, and asks of a device past the count', () => {

  // A key of TV kijken sending Kodi's Info, a device the activity does not use: left as unknown, and carried with
  // Kodi chosen.
  const one = recipe.setKey(reference('one-test'), { owner: { activity: 'a1' }, key: 'Info' }, { device: 'd5', command: 'Info' }).document;
  const withoutKodi = copyIntoDocument(one, recipe.create(H650), { activities: ['a1'] });
  assert.deepEqual(withoutKodi.left, [{
    left: 'key',
    owner: { activity: 'a1' },
    key: 'Info',
    press: 'short',
    reason: 'unknown',
    message: 'it sends a command of Kodi, which is not copied: only the devices chosen and those an activity uses come with it',
  }]);
  const withKodi = copyIntoDocument(one, recipe.create(H650), { activities: ['a1'], devices: ['d5'] });
  assert.deepEqual(withKodi.left, []);
  assert.deepEqual(withKodi.document.activities[0]!.keys!.find((one) => one.key === 'Info'), { key: 'Info', action: { device: 'Kodi', command: 'Info' } });

  // Watch TV marked to show the favourite channels, copied into the Touch's setup, which marks its own Watch TV: the
  // mark is left, since one activity shows them; into an empty Touch document it is carried.
  const touch = reference('touch-test');
  const intoTouch = copyIntoDocument(touch, touch, {
    activities: ['a1'],
    sameDevices: { d1: 'd1', d2: 'd2' },
    activityNames: { a1: 'Watch TV 2' },
  });
  assert.deepEqual(intoTouch.left, [
    {
      left: 'activity-part',
      activity: 'a1',
      part: 'favourites',
      reason: 'invalid',
      message: 'the document marks activity Watch TV to show the favourite channels, and one activity shows them',
    },
  ]);
  assert.equal(intoTouch.document.activities.at(-1)!.favourites, undefined);
  assert.equal(intoTouch.document.activities[0]!.favourites, true);
  const intoEmpty = copyIntoDocument(touch, recipe.create(TOUCH), { activities: ['a1'] });
  assert.deepEqual(intoEmpty.left, []);
  assert.equal(intoEmpty.document.activities[0]!.favourites, true);

  // Muziek of the 650's setup into the 600's five: Kodi is held, and with it used Sony HT is one past the count, which
  // the import asks about rather than leaving it out.
  const five = reference('h600-five');
  const intoFive = copyIntoDocument(reference('h650-test'), five, { activities: ['a3'] });
  assert.deepEqual(intoFive.questions, [{ ask: 'same-device', device: 'd5', held: ['d5'] }]);
  const pastFive = copyIntoDocument(reference('h650-test'), five, { activities: ['a3'], sameDevices: { d5: 'd5' } });
  assert.deepEqual(pastFive.questions, [{
    ask: 'fewer-devices',
    over: 1,
    message: 'a Harmony 600 EMEA holds 5 devices, and the document holds 5',
  }]);
  assert.equal(pastFive.document, five);

  // The 350's TV kijken brings KPN and its favourite channels into an empty 350 document; into a One's they are left,
  // with the three device keys, which a One has none of.
  const h350 = reference('h350-test');
  const into350 = copyIntoDocument(h350, recipe.create(H350), { activities: ['a1'] });
  assert.deepEqual(into350.left, []);
  assert.deepEqual(into350.document.favourites, h350.favourites);
  const intoOne = copyIntoDocument(h350, recipe.create(ONE), { activities: ['a1'] });
  assert.deepEqual(kinds(intoOne.left), { 'device-part': 3, favourites: 1 });
  assert.equal(intoOne.document.favourites, undefined);

  // An id the source does not hold is refused.
  assert.throws(() => copyIntoDocument(touch, touch, { activities: ['a9'] }), (error: unknown) => {
    assert.ok(error instanceof recipe.ChangeRefused);
    assert.equal(error.reason, 'unknown');
    assert.equal(error.message, 'the source holds no activity a9');
    return true;
  });

});
