/**
 * **Which activity an activity key starts, as a document states it**: the field, `RecipeActivity.activityKey`, the one
 * reading of it every build and the toolkit share, `activityKeyHolders`, the toolkit's change, `recipe.setActivity` with
 * `activityKey`, and what the check lists.
 *
 * **What is claimed, and why each is believed.**
 *
 * 1. **The reading.** A key an activity states is its; an activity stating nothing takes the key of its type, the
 *    family's choice, unless an activity taking part states that key, and of several taking one key by their type the
 *    first in the document's order has it; an activity switched off or using no device is on no key; a place past the
 *    keys is on none. Held on hand made documents, each rule beside the document it would read otherwise.
 * 2. **The change, on the Harmony 650's test setup.** Putting Muziek on Watch TV takes the key off TV kijken, which is
 *    put on none and told at TV kijken in words; putting TV kijken on Listen to Music then takes nothing off anybody,
 *    since Muziek left it. Those two changes are the bench run's swap, and the document they give reads back as itself.
 *    `'none'` and `'default'` take an activity off a key and give its type's back, and an activity of the same type
 *    behind it that loses the key it held by its type is told. A change of another member tells nobody.
 * 3. **Where it is refused.** A place past the model's three keys is not on the model, naming the three; a place that is
 *    no whole number from 0 is invalid. On a model with no activity key to choose, the Harmony One, 350 and 885 and the
 *    Harmony Touch, as their capabilities say, it is not on this model; on the Harmony 785, whose keys are not read, it
 *    is not built. The Harmony 600, 665 and 700 take it as the 650 does, since one family builds all four.
 * 4. **The check.** A place past the keys is listed at the activity in the words the build refuses it with; a key on a
 *    Harmony One is listed as not on the model, beside the field its build does not read; a place on the keys is listed
 *    as nothing.
 *
 * **What is not claimed here.** That a build binds what the document states, `statedactivitykeys.test.ts`, and what a
 * remote does with it, which a bench run shows.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { NotBuiltError, readRecipe, recipe, type Recipe } from '../../src/index.ts';
import { activityKeyHolders } from '../../src/recipe/recipe.ts';

const REFERENCES = new URL('../references/', import.meta.url);

/** A reference document of the repository, opened as an application opens it. */
function reference(file: string): Recipe {
  return recipe.open(JSON.parse(readFileSync(new URL(file, REFERENCES), 'utf8')));
}

/** The id of the activity named `name`. */
function idOf(document: Recipe, name: string): string {
  return document.activities.find((one) => one.name === name)!.id!;
}

/** Each activity's stated key, by name, in the document's order. */
function stated(document: Recipe): [string, number | 'none' | undefined][] {
  return document.activities.map((one) => [one.name, one.activityKey]);
}

/** The reason and place of a refused change, or undefined where it went ahead. */
function refused(call: () => unknown): [string, unknown] | undefined {
  try {
    call();
    return undefined;
  } catch (error) {
    if (!(error instanceof recipe.ChangeRefused)) throw error;
    return [error.reason, error.place];
  }
}

const KEYS = ['Watch TV', 'Watch a Movie', 'Listen to Music'];
const BY_TYPE = { WatchTV: 'Watch TV', WatchDvd: 'Watch a Movie', ListenToMusic: 'Listen to Music' };

/** A document of the Harmony 650 holding the activities given, each using one television. */
function holding(activities: readonly Record<string, unknown>[]): Recipe {
  return readRecipe({
    version: 2,
    model: { name: 'Harmony 650', skin: 72 },
    devices: [{ name: 'Television', device: 'Made/TV' }],
    activities: activities.map((one) => ({ type: 'Custom', devices: [{ device: 'Television', roles: ['Display'] }], ...one })),
  });
}

test('a key an activity states is its, an activity stating nothing takes its type\'s key where nobody states it, the first of a type has it, and an activity left out is on none', () => {

  // By type alone, each on its type's key, and Custom on none.
  assert.deepEqual(activityKeyHolders(holding([
    { name: 'TV', type: 'WatchTV' }, { name: 'Film', type: 'WatchDvd' }, { name: 'Kodi' },
  ]), KEYS, BY_TYPE), ['TV', 'Film', undefined]);

  // A stated key wins over a type, wherever in the order, and the type's activity is on none; none stated is none.
  assert.deepEqual(activityKeyHolders(holding([
    { name: 'TV', type: 'WatchTV' }, { name: 'Film', type: 'WatchDvd', activityKey: 'none' }, { name: 'Kodi', activityKey: 0 },
  ]), KEYS, BY_TYPE), ['Kodi', undefined, undefined]);

  // Two of a type: the first has the key, so one added behind it takes nothing from it.
  assert.deepEqual(activityKeyHolders(holding([
    { name: 'TV', type: 'WatchTV' }, { name: 'News', type: 'WatchTV' },
  ]), KEYS, BY_TYPE), ['TV', undefined, undefined]);

  // Switched off, or with no device, an activity is on no key, the one it states or its type's, and the next of its
  // type takes the type's key.
  assert.deepEqual(activityKeyHolders(holding([
    { name: 'TV', type: 'WatchTV', enabled: false }, { name: 'News', type: 'WatchTV' }, { name: 'Kodi', activityKey: 2, devices: [] },
  ]), KEYS, BY_TYPE), ['News', undefined, undefined]);

  // A place past the keys is on none, and leaves the type's key to its type.
  assert.deepEqual(activityKeyHolders(holding([
    { name: 'TV', type: 'WatchTV' }, { name: 'Kodi', activityKey: 3 },
  ]), KEYS, BY_TYPE), ['TV', undefined, undefined]);

});

test('on a Harmony 650 Muziek put on Watch TV takes it off TV kijken, which is told, and TV kijken put on Listen to Music then takes nothing off anybody', () => {

  const document = reference('h650-test.json');
  assert.deepEqual(activityKeyHolders(document, KEYS, BY_TYPE), ['TV kijken', 'Film kijken', 'Muziek']);

  const first = recipe.setActivity(document, idOf(document, 'Muziek'), { activityKey: 0 });
  assert.deepEqual(stated(first.document), [
    ['TV kijken', 'none'], ['Film kijken', undefined], ['Muziek', 0], ['Kodi kijken', undefined], ['Plasma kijken', undefined],
  ]);
  assert.deepEqual(first.effects, [{
    place: { kind: 'activity', activity: idOf(document, 'TV kijken') },
    effect: 'changed',
    message: 'activity TV kijken was started by the Watch TV key, and is on no activity key now',
  }]);
  // Listen to Music is empty now: Muziek states another key, and no other activity is of its type.
  assert.deepEqual(activityKeyHolders(first.document, KEYS, BY_TYPE), ['Muziek', 'Film kijken', undefined]);

  const second = recipe.setActivity(first.document, idOf(document, 'TV kijken'), { activityKey: 2 });
  assert.deepEqual(second.effects, []);
  assert.deepEqual(activityKeyHolders(second.document, KEYS, BY_TYPE), ['Muziek', 'Film kijken', 'TV kijken']);

  // The document the two changes give reads back as itself, and the one it started from is as it was.
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(second.document))), second.document);
  assert.deepEqual(stated(document).map((one) => one[1]), [undefined, undefined, undefined, undefined, undefined]);

});

test('none takes an activity off its key and default gives its type\'s back, and an activity of the same type that loses the key it held by its type is told', () => {

  const document = reference('h650-test.json');
  const film = idOf(document, 'Film kijken');
  const kodi = idOf(document, 'Kodi kijken');

  const off = recipe.setActivity(document, film, { activityKey: 'none' });
  assert.deepEqual(off.effects, []);
  assert.deepEqual(activityKeyHolders(off.document, KEYS, BY_TYPE), ['TV kijken', undefined, 'Muziek']);

  // Kodi kijken made of Film kijken's type takes the key nobody holds; it is the activity changed, so nobody is told.
  const kodiFilm = recipe.setActivity(off.document, kodi, { type: 'WatchDvd' });
  assert.deepEqual(kodiFilm.effects, []);
  assert.deepEqual(activityKeyHolders(kodiFilm.document, KEYS, BY_TYPE), ['TV kijken', 'Kodi kijken', 'Muziek']);

  // Film kijken given its type's key back has it, being the first of the type, and Kodi kijken is told it lost it.
  const back = recipe.setActivity(kodiFilm.document, film, { activityKey: 'default' });
  assert.equal(back.document.activities.find((one) => one.id === film)!.activityKey, undefined);
  assert.ok(!('activityKey' in back.document.activities.find((one) => one.id === film)!));
  assert.deepEqual(back.effects, [{
    place: { kind: 'activity', activity: kodi },
    effect: 'changed',
    message: 'activity Kodi kijken was started by the Watch a Movie key, and is on no activity key now',
  }]);

  // The control: a change of another member tells nobody of a key.
  assert.deepEqual(recipe.setActivity(document, film, { name: 'Films' }).effects, []);

});

test('a place past the three keys is not on the model and one that is no whole number is invalid; a model with no activity key to choose refuses it and the 785 answers not built', () => {

  const document = reference('h650-test.json');
  const muziek = idOf(document, 'Muziek');
  const place = { kind: 'activity', activity: muziek };

  assert.deepEqual(refused(() => recipe.setActivity(document, muziek, { activityKey: 3 })), ['not-on-this-model', place]);
  assert.throws(() => recipe.setActivity(document, muziek, { activityKey: 3 }),
    /a Harmony 650 has 3 activity keys, counted from 0: 0 Watch TV, 1 Watch a Movie, 2 Listen to Music, and no key 3/);
  for (const wrong of [-1, 1.5, 'Watch TV', null]) {
    assert.deepEqual(refused(() => recipe.setActivity(document, muziek, { activityKey: wrong as never })), ['invalid', place], String(wrong));
  }

  // The models whose capabilities say they have no activity key to choose, a place and none alike.
  for (const model of [{ name: 'Harmony One' }, { name: 'Harmony 350', skin: 104 }, { name: 'Harmony 885' }, { name: 'Harmony Touch' }]) {
    const other = recipe.open({ ...JSON.parse(JSON.stringify(document)), model });
    for (const activityKey of [0, 'none'] as const) {
      assert.deepEqual(refused(() => recipe.setActivity(other, muziek, { activityKey })), ['not-on-this-model', place], `${model.name}, ${activityKey}`);
    }
  }

  // The Harmony 785, whose keys are not read: not built, naming the requirement.
  const h785 = recipe.open({ ...JSON.parse(JSON.stringify(document)), model: { name: 'Harmony 785' } });
  assert.throws(() => recipe.setActivity(h785, muziek, { activityKey: 0 }),
    (error: unknown) => error instanceof NotBuiltError && error.requirement === 29 && /Harmony 785/.test(error.contract));

  // The 600, 665 and 700 take it, one family building all four.
  for (const file of ['h600-five.json', 'h665-test.json', 'h700-test-bright.json']) {
    const own = reference(file);
    const tv = idOf(own, 'TV kijken');
    assert.equal(recipe.setActivity(own, tv, { activityKey: 2 }).document.activities.find((one) => one.id === tv)!.activityKey, 2, file);
  }

});

test('the check lists a place past the keys in the build\'s words and a key on a Harmony One as not on the model, and a place on the keys as nothing', () => {

  const json = JSON.parse(readFileSync(new URL('h650-test.json', REFERENCES), 'utf8'));
  const muziek = (json.activities as Record<string, unknown>[]).find((one) => one['name'] === 'Muziek')!;
  const keyProblems = (document: Recipe) => recipe.check(document)
    .filter((one) => one.message.includes('activity key'))
    .map((one) => [one.severity, one.code, one.message]);

  muziek['activityKey'] = 3;
  assert.deepEqual(keyProblems(recipe.open(json)), [[
    'error', 'not-on-this-model',
    'activity Muziek is on activity key 3, and a Harmony 650 has 3, counted from 0: 0 Watch TV, 1 Watch a Movie, 2 Listen to Music',
  ]]);

  // On a Harmony One: not on the model, and a field its build does not read, which is not built and coded so.
  muziek['activityKey'] = 0;
  assert.deepEqual(keyProblems(recipe.open({ ...json, model: { name: 'Harmony One' } })).map((one) => one.slice(0, 2)), [
    ['error', 'not-on-this-model'], ['error', 'not-built'],
  ]);

  // The control: a place on the keys is listed as nothing.
  assert.deepEqual(keyProblems(recipe.open(json)), []);

});
