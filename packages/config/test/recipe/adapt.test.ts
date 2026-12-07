/**
 * **A setup moved to another model, and devices and activities copied from one document into another**, R60: the two
 * functions on the document, `moveToModel` and `copyIntoDocument`, and the closed list of what each leaves out,
 * `AdaptedLeft`.
 *
 * **What is claimed, on the reference documents, with nothing attached and no archive**:
 *
 * * **A move to the document's own model gives it back**: each of the six references, the Harmony One's, 650's, 600's,
 *   700's, 350's and Touch's, comes back equal in everything it states, under the same ids, with nothing left; only the
 *   record of the highest ids given differs, which a fresh document keeps from the toolkit's own counting. Ids are given
 *   in the source's order: a source whose first device was removed comes back with its devices numbered from the first,
 *   and the map of ids says which became which, the marks of needing attention the removal left carried with them.
 * * **Between the Harmony 650 and the Harmony One, and back**: the 650's test setup moved to the One is the One's test
 *   setup in everything but what is each model's own, its look, which the other family does not take, the two settings
 *   the other remote lacks, and its `about`; the activity's sequence, written by its commands, comes over as it is. The
 *   same the other way round, and back again nothing more is left. Each moved document has
 *   no error in `recipe.check`, as its source has none, and builds, in the slow tier, since a build of either is seconds.
 * * **A move to a smaller model leaves out exactly what it cannot hold, each once**: the 650's setup on the Harmony 350
 *   leaves its one screen and four of its five activities and its look, six things; the Touch's on the 350 leaves twelve,
 *   the keys of a model whose keys nobody builds yet, the screen an activity opens on and the screen of a remote with
 *   none, and four activities; the 650's on the Harmony 600 leaves the two devices past the 600's five, and the two
 *   activities' uses of them.
 * * **A control per kind of thing left**: each cause taken away carries the thing. A device past the count is carried to
 *   the 700, which holds eight; an activity past the 350's one is carried switched off, which takes no part; a screen is
 *   carried to a model with one; a sequence's step sending a command the One has no key for, the 650's Red, is carried,
 *   since a sequence names commands and no key; a held press is left on the One where the short press of the same key is carried; a key the 350 builds
 *   none of is carried on the One; the screen an activity opens on is carried to its own model; a setting is left where
 *   the setting both have is carried; the look is carried within its family; a language the 350 takes none of is
 *   carried to the 650; favourite channels the One's build writes none of are carried on the 350's own model, as are
 *   device keys.
 * * **A copy brings an activity's devices, and none twice**: an activity copied into an empty document of another model
 *   brings its three devices in the source's order; a second activity copied into that document uses the device it
 *   already holds, the same catalogue entry, and brings the other two. A name the target has is given a number; a key
 *   sending a command of a device not copied is left as unknown, and carried with that device chosen; a mark on the
 *   favourite channels is left where the target marks another activity, and carried into a document marking none; a
 *   device past the target's count is left with the activity's use of it; a device copied brings its favourite channels
 *   to a model whose build takes them and leaves them on one whose build does not. An id the source does not hold is
 *   refused.
 * * **A device is copied whole and never looked up again**: a device holding a command learned under a name its
 *   definition lacks, and the library entry and version it was copied from, comes over with both and with the
 *   definition the source held, where it came from included. The control is the same device with neither, which comes
 *   over with neither.
 *
 * **What is not claimed**: that a moved or copied document runs on a remote, and that the result of a move to a model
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
 * A document without what a fresh document makes of its own, its counting and its id, decision 52, and without the
 * members named.
 */
function without(document: Recipe, ...members: string[]): Record<string, unknown> {

  const out: Record<string, unknown> = { ...document };
  for (const member of ['highestIds', 'id', ...members]) delete out[member];

  return out;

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

/** The message the toolkit refuses a setting with, the settings the model takes listed. */
const noSetting = (model: string, setting: string, takes: string): AdaptedLeft => ({
  left: 'setting',
  setting,
  reason: 'not-on-this-model',
  message: `a ${model} has no setting ${setting}: the settings a document states are ${takes}`,
});

const ONE_SETTINGS = 'GlowTime, startupAssistant, welcomeTour, screenSounds, screenSensitivity, TwelveHourClock';
const FOUR_SLOT_SETTINGS = 'GlowTime, TiltSensor, RemoteAssistant, FullHelp';

/** The refusal of an activity past the 350's one. */
const pastThe350 = (activity: string): AdaptedLeft => ({
  left: 'activity',
  activity,
  reason: 'over-limit',
  message: 'a Harmony 350 holds 1 activity switched on with a device, and the document holds that many',
});

// ---------------------------------------------------------------------------------------------------
// The same model
// ---------------------------------------------------------------------------------------------------

test('a move to its own model gives each reference back under the same ids, with nothing left', () => {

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
    const moved = moveToModel(source, model);

    assert.equal(JSON.stringify(source), given, `${name}: the source is left as it was`);
    assert.deepEqual(moved.left, [], name);
    assert.deepEqual(without(moved.document), without(source), name);

    // The document moved is a new one, with an id of its own, where the reference opened has none.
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

test('a move gives ids afresh in the source\'s order, says which became which, and carries the marks a removal left', () => {

  const source = recipe.remove(reference('one-test'), { device: 'd1' }).document;
  const moved = moveToModel(source, ONE);

  assert.deepEqual(moved.left, []);
  assert.deepEqual(moved.document.devices.map((one) => `${one.id} ${one.name}`), [
    'd1 Plasma', 'd2 Denon', 'd3 KPN', 'd4 Kodi', 'd5 Switch', 'd6 Sony HT',
  ]);
  assert.deepEqual(moved.ids.devices, { d2: 'd1', d3: 'd2', d4: 'd3', d5: 'd4', d6: 'd5', d7: 'd6' });

  // The two activities that used LG TV keep the mark the removal set, as recorded.
  const marked = moved.document.activities.filter((one) => one.attention !== undefined).map((one) => one.name);
  assert.deepEqual(marked, ['TV kijken', 'Kodi kijken']);
  assert.deepEqual(moved.document.activities.map((one) => one.attention), source.activities.map((one) => one.attention));

  // The control: the source's ids, which the move does not keep.
  assert.deepEqual(source.devices.map((one) => one.id), ['d2', 'd3', 'd4', 'd5', 'd6', 'd7']);

});

// ---------------------------------------------------------------------------------------------------
// Between the Harmony 650 and the Harmony One
// ---------------------------------------------------------------------------------------------------

test('the 650\'s setup moved to the One is the One\'s but for each model\'s own, and back again nothing more is left', () => {

  const h650 = reference('h650-test');
  const one = reference('one-test');

  const toOne = moveToModel(h650, ONE);
  assert.deepEqual(toOne.left, [
    noSetting('Harmony One', 'TiltSensor', ONE_SETTINGS),
    noSetting('Harmony One', 'RemoteAssistant', ONE_SETTINGS),
    noSetting('Harmony One', 'FullHelp', ONE_SETTINGS),
    { left: 'look', reason: 'not-on-this-model', message: 'the Harmony One makes no choice called letters' },
  ]);
  // Everything else is the One's own setup, the sequence's commands among it as they are.
  assert.deepEqual(without(toOne.document, 'about', 'choices', 'settings'), without(one, 'about', 'choices', 'settings'));
  assert.deepEqual(toOne.document.settings, { GlowTime: 20 });
  assert.equal(toOne.document.choices, undefined);
  assert.equal(toOne.document.about, h650.about);
  assert.deepEqual(toOne.document.activities[4]!.screen![3], { sequence: 'Radio' });
  assert.deepEqual(toOne.document.activities[4]!.sequences, [{
    id: 's1',
    name: 'Radio',
    steps: [{ device: 'KPN', command: '1' }, { pause: 20 }, { device: 'KPN', command: '2' }],
  }]);

  const to650 = moveToModel(one, H650);
  assert.deepEqual(to650.left, [
    noSetting('Harmony 650', 'startupAssistant', FOUR_SLOT_SETTINGS),
    noSetting('Harmony 650', 'welcomeTour', FOUR_SLOT_SETTINGS),
    noSetting('Harmony 650', 'screenSounds', FOUR_SLOT_SETTINGS),
    noSetting('Harmony 650', 'screenSensitivity', FOUR_SLOT_SETTINGS),
    noSetting('Harmony 650', 'TwelveHourClock', FOUR_SLOT_SETTINGS),
    { left: 'look', reason: 'not-on-this-model', message: 'the Harmony 600, 650 and 700 make no choice called deviceTitleFont' },
  ]);
  assert.deepEqual(without(to650.document, 'about', 'choices', 'settings'), without(h650, 'about', 'choices', 'settings'));
  assert.deepEqual(to650.document.settings, { GlowTime: 10 });

  // Back to the One, nothing more is left: the One's setup but for its look and the five settings left on the way.
  const back = moveToModel(to650.document, ONE);
  assert.deepEqual(back.left, []);
  assert.deepEqual(without(back.document, 'choices', 'settings'), without(one, 'choices', 'settings'));
  assert.deepEqual(back.document.settings, { GlowTime: 10 });

  // Each passes the check as its source does, with no error.
  assert.deepEqual(errors(h650), []);
  assert.deepEqual(errors(one), []);
  assert.deepEqual(errors(toOne.document), []);
  assert.deepEqual(errors(to650.document), []);

});

test('the 650\'s setup moved to the One, the One\'s to the 650, and a copy between them each build', slow(), () => {

  const toOne = moveToModel(reference('h650-test'), ONE).document;
  const to650 = moveToModel(reference('one-test'), H650).document;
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

test('the 650\'s setup on the 350 leaves its one screen, four activities and its look, each once', () => {

  const moved = moveToModel(reference('h650-test'), H350);

  assert.deepEqual(moved.left, [
    { left: 'screen', owner: { activity: 'a1' }, reason: 'not-on-this-model', message: 'a Harmony 350 has no screen' },
    pastThe350('a2'),
    pastThe350('a3'),
    pastThe350('a4'),
    pastThe350('a5'),
    { left: 'look', reason: 'not-on-this-model', message: 'a Harmony 350\'s family makes no choice of the look a document states' },
  ]);
  assert.deepEqual(kinds(moved.left), { screen: 1, activity: 4, look: 1 });
  assert.equal(moved.document.devices.length, 7);
  assert.deepEqual(moved.document.activities.map((one) => one.name), ['TV kijken']);
  // The 350's family states no settings, so the toolkit writes them as given, and the check lists them as unread.
  assert.deepEqual(moved.document.settings, { GlowTime: 20, TiltSensor: true, RemoteAssistant: false, FullHelp: false });

});

test('the Touch\'s setup on the 350 leaves nine things, each once: three held keys, a screen it opens on, a screen and four activities', () => {

  const moved = moveToModel(reference('touch-test'), H350);
  // A device's own short press is built on the 350, so the Touch's Info, Red and Exit keys come across; a held press is
  // built on no compiled family, R38, and an activity's key is not built on the 350, whose activity has no map, R31.
  const notBuilt = (
    owner: { readonly device: string } | { readonly activity: string },
    key: string,
    press: 'short' | 'held',
    requirement: number,
  ): AdaptedLeft => ({
    left: 'key',
    owner,
    key,
    press,
    reason: 'not-built',
    message: requirement === 38
      ? 'recipe.setKey for a held press is not built yet'
      : 'recipe.setKey for the Harmony 350 is not built yet',
    requirement,
  });

  assert.deepEqual(moved.left, [
    notBuilt({ device: 'd1' }, 'Menu', 'held', 38),
    notBuilt({ device: 'd2' }, 'Info', 'held', 38),
    {
      left: 'activity-part',
      activity: 'a1',
      part: 'opensOn',
      reason: 'not-on-this-model',
      message: 'a Harmony 350 has no screen, so an activity opens on none',
    },
    notBuilt({ activity: 'a1' }, 'Menu', 'held', 31),
    { left: 'screen', owner: { activity: 'a1' }, reason: 'not-on-this-model', message: 'a Harmony 350 has no screen' },
    pastThe350('a2'),
    pastThe350('a3'),
    pastThe350('a4'),
    pastThe350('a5'),
  ]);
  assert.deepEqual(kinds(moved.left), { key: 3, 'activity-part': 1, screen: 1, activity: 4 });
  assert.equal(new Set(moved.left.map((one) => JSON.stringify(one))).size, 9, 'each said once');
  assert.equal(moved.document.devices.length, 7);
  assert.deepEqual(moved.document.activities.map((one) => one.name), ['Watch TV']);

});

test('the 650\'s setup on the 600 leaves the two devices past its five and the two activities\' uses of them', () => {

  const moved = moveToModel(reference('h650-test'), H600);
  const past = (device: string): AdaptedLeft => ({
    left: 'device',
    device,
    reason: 'over-limit',
    message: 'a Harmony 600 EMEA holds 5 devices, and the document holds that many',
  });

  assert.deepEqual(moved.left, [
    past('d6'),
    past('d7'),
    { left: 'activity-device', activity: 'a3', device: 'd7' },
    { left: 'activity-device', activity: 'a4', device: 'd6' },
  ]);
  assert.deepEqual(moved.document.devices.map((one) => one.name), ['LG TV', 'Plasma', 'Denon', 'KPN', 'Kodi']);
  assert.deepEqual(moved.document.activities[2]!.devices.map((one) => one.device), ['Kodi']);
  assert.deepEqual(errors(moved.document), []);

});

// ---------------------------------------------------------------------------------------------------
// A control per kind of thing left
// ---------------------------------------------------------------------------------------------------

test('the controls: each cause taken away, the thing is carried', () => {

  // A device past the count: the 700 holds eight, and the look and the settings are its family's.
  const to700 = moveToModel(reference('h650-test'), H700);
  assert.deepEqual(to700.left, []);
  assert.equal(to700.document.devices.length, 7);
  assert.deepEqual(to700.document.choices, reference('h650-test').choices);

  // An activity past the 350's one: switched off, it takes no part, so it is carried; only the screens are left.
  let off = reference('h650-test');
  for (const id of ['a2', 'a3', 'a4', 'a5']) off = recipe.setActivity(off, id, { enabled: false }).document;
  const offTo350 = moveToModel(off, H350);
  assert.deepEqual(kinds(offTo350.left), { screen: 5, look: 1 });
  assert.deepEqual(offTo350.document.activities.map((one) => one.enabled), [undefined, false, false, false, false]);

  // A step of a sequence sending a command the One has no key for, the box's Red, which the 650 has a key of: a
  // sequence names a command and no key, so it is carried whole, entry and all, and only what the move leaves anyway
  // is left.
  const red = written('h650-test') as { activities: { sequences?: { steps: { command?: string }[] }[] }[] };
  red.activities[4]!.sequences![0]!.steps[2]!.command = 'Red';
  const redToOne = moveToModel(recipe.open(red), ONE);
  assert.deepEqual(redToOne.left, moveToModel(reference('h650-test'), ONE).left);
  assert.deepEqual(redToOne.document.activities[4]!.sequences![0]!.steps, [
    { device: 'KPN', command: '1' },
    { pause: 20 },
    { device: 'KPN', command: 'Red' },
  ]);
  assert.deepEqual(redToOne.document.activities[4]!.screen![3], { sequence: 'Radio' });

  // A held press is left on the One, the short press of the same key carried; a key the 350 builds none of is
  // carried on the One.
  const touchToOne = moveToModel(reference('touch-test'), ONE);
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
  assert.deepEqual(touchToOne.document.devices[1]!.keys, [{ key: 'Info', action: { device: 'Denon AV Receiver', command: 'ModeJazzClub' } }]);
  assert.deepEqual(touchToOne.document.devices[5]!.keys, [{ key: 'Exit', action: { nothing: true } }]);

  // The screen an activity opens on: not built for the One's family, which names no screens yet; carried to its own
  // model, above, and to none on the 350, which has no screen.
  const opens = touchToOne.left.filter((one) => one.left === 'activity-part');
  assert.deepEqual(opens.map((one) => (one.left === 'activity-part' ? [one.activity, one.part, one.reason, one.requirement] : [])), [
    ['a1', 'opensOn', 'not-built', 91],
    ['a2', 'opensOn', 'not-built', 91],
  ]);

  // The settings: six of the Touch's seven are none of the One's, and its clock is, `TwelveHourClock` on both, so it is
  // carried; the One's glow time is the 650's too, and carried, above.
  assert.deepEqual(kinds(touchToOne.left), { key: 8, 'activity-part': 2, setting: 6 });
  assert.equal(touchToOne.document.settings?.['TwelveHourClock'], false);

  // A language the 350 takes none of, the 650 takes.
  const english = recipe.setLanguage(reference('one-test'), 'en').document;
  assert.deepEqual(moveToModel(english, H350).left.filter((one) => one.left === 'language'), [{
    left: 'language',
    reason: 'not-on-this-model',
    message: 'a Harmony 350 takes no language: it shows no fixed words a document chooses the language of',
  }]);
  const englishTo650 = moveToModel(english, H650);
  assert.equal(englishTo650.document.language, 'en');
  assert.deepEqual(englishTo650.left.filter((one) => one.left === 'language'), []);

  // Favourite channels and device keys, which the One's build writes none of and it has none of; carried on the 350's
  // own model, above.
  const h350ToOne = moveToModel(reference('h350-test'), ONE);
  assert.deepEqual(kinds(h350ToOne.left), { 'device-part': 8, favourites: 1 });
  assert.deepEqual(h350ToOne.left.at(-1), {
    left: 'favourites',
    device: 'd4',
    // Not built, with the requirement the check gave it: a Harmony One has favourite channels and its build writes
    // none yet, which is another answer than a model that has none.
    reason: 'not-built',
    message: 'favourite channels are not built for a Harmony One yet, and the document states some for KPN',
    requirement: 45,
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

test('an activity copied into an empty document of another model brings its devices, and a second uses the one it holds', () => {

  const one = reference('one-test');
  const target = recipe.create(H650);
  const first = copyIntoDocument(one, target, { activities: ['a1'] });

  assert.deepEqual(first.left, []);
  // A copy adds to the target, which stays the same document under its own id.
  assert.notEqual(target.id, undefined);
  assert.equal(first.document.id, target.id);
  assert.deepEqual(first.document.devices.map((one) => `${one.id} ${one.name}`), ['d1 LG TV', 'd2 Denon', 'd3 KPN']);
  assert.deepEqual(first.ids, { devices: { d1: 'd1', d3: 'd2', d4: 'd3' }, activities: { a1: 'a1' }, sequences: {} });
  assert.deepEqual(first.document.activities, [one.activities[0]]);

  // Film kijken uses Denon too, which the document holds: the same catalogue entry, so it is not copied again.
  const second = copyIntoDocument(one, first.document, { activities: ['a2'] });
  assert.deepEqual(second.left, [{ left: 'device-already-held', device: 'd3', as: 'd2' }]);
  assert.deepEqual(second.document.devices.map((one) => one.name), ['LG TV', 'Denon', 'KPN', 'Plasma', 'Kodi']);
  assert.deepEqual(second.ids.devices, { d3: 'd2', d2: 'd4', d5: 'd5' });
  assert.deepEqual(second.document.activities[1], one.activities[1]);
  assert.deepEqual(errors(second.document), []);

  // The control: into the empty document Film kijken brings Denon with it.
  const alone = copyIntoDocument(one, recipe.create(H650), { activities: ['a2'] });
  assert.deepEqual(alone.left, []);
  assert.deepEqual(alone.document.devices.map((one) => one.name), ['Plasma', 'Denon', 'Kodi']);

  // Copied again, the activity's name is given a number and every device is one the document holds.
  const again = copyIntoDocument(one, second.document, { activities: ['a2'] });
  assert.deepEqual(kinds(again.left), { 'device-already-held': 3, 'activity-renamed': 1 });
  assert.deepEqual(again.left.at(-1), { left: 'activity-renamed', activity: 'a2', name: 'Film kijken 2' });
  assert.equal(again.document.devices.length, 5);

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
  assert.deepEqual(tv?.definition, one.devices[0].definition);

  // The control: a device that came from no entry and holds no command of its own comes over without either.
  const plain = copyIntoDocument(reference('one-test'), recipe.create(H650), { activities: ['a1'] });
  const plainTv = plain.document.devices.find((device) => device.name === 'LG TV');

  assert.equal(plainTv?.copiedFrom, undefined);
  assert.equal(plainTv?.commands, undefined);

});

test('a copy leaves a key sending a device not copied, a second mark on the favourites and a device past the count', () => {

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
  assert.deepEqual(withKodi.document.activities[0]!.keys, [{ key: 'Info', action: { device: 'Kodi', command: 'Info' } }]);

  // Watch TV marked to show the favourite channels, copied into the Touch's setup, which marks its own Watch TV: the
  // mark is left, since one activity shows them; into an empty Touch document it is carried.
  const touch = reference('touch-test');
  const intoTouch = copyIntoDocument(touch, touch, { activities: ['a1'] });
  assert.deepEqual(intoTouch.left, [
    { left: 'device-already-held', device: 'd1', as: 'd1' },
    { left: 'device-already-held', device: 'd2', as: 'd2' },
    { left: 'activity-renamed', activity: 'a1', name: 'Watch TV 2' },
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

  // Muziek of the 650's setup into the 600's five: Kodi is held, Sony HT is past the count.
  const intoFive = copyIntoDocument(reference('h650-test'), reference('h600-five'), { activities: ['a3'] });
  assert.deepEqual(intoFive.left, [
    { left: 'device-already-held', device: 'd5', as: 'd5' },
    {
      left: 'device',
      device: 'd7',
      reason: 'over-limit',
      message: 'a Harmony 600 EMEA holds 5 devices, and the document holds that many',
    },
    { left: 'activity-device', activity: 'a3', device: 'd7' },
  ]);
  assert.deepEqual(intoFive.document.activities.at(-1)!.devices.map((one) => one.device), ['Kodi']);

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
