/**
 * **The activity key a document states, built on the Harmony 600, 650, 665 and 700**: the family's build puts each
 * activity on the key the document's reading gives it, `activityKeyHolders`, through the composer that puts a composed
 * activity on the key it is given, `composeActivity` with the family's `activityKeyEditor`, which writes Logitech's own
 * form of a key that starts an activity, `activitykeys.test.ts`.
 *
 * **What is claimed, and why each is believed.**
 *
 * 1. **A person's choice is built.** Each model's test setup of the references is built as it is, every activity on its
 *    type's key, and with the bench run's swap made by the toolkit: on the 650, 665 and 700 Muziek on Watch TV and TV
 *    kijken on Listen to Music, on the 600, whose five devices leave Muziek out, Kodi kijken on Watch TV and TV kijken on
 *    Listen to Music. Read back off the configuration by the family's reader of the keys, each key starts the activity the
 *    document puts on it, by the name the activity's own key map is entered under; Watch a Movie, which neither change
 *    touched, still starts Film kijken.
 * 2. **None is built as an empty key.** On the 650 every activity put on none leaves the three keys opening the screen
 *    an empty key opens, as Logitech compiles one, and an activity of no type with a key, Kodi kijken on Watch a Movie,
 *    goes on it, which no choice by type can give.
 * 3. **A place past the keys is refused** before anything is built, in the words the toolkit's check lists it with.
 *
 * **Scope.** Built and read in configurations; on the remote, each model's swapped document was synced to its bench
 * unit and every key heard starting the activity it states, linked from the proof. Built for each of the four models the
 * family serves, the 600 at the skin its unit reports.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import { activities, buildFromRecipe, type Container, parse, recipe, type Recipe } from '../../../src/node.ts';
import { activityKeys } from '../../../src/families/harmony-600-650-700/activitykeys.ts';
import { ComposeError } from '../../../src/support/refusal.ts';
import { proves } from '@freeharmony-sdk/testkit/proof';

const REFERENCES = new URL('../../references/', import.meta.url);
type Json = Record<string, any>;
const INDEX = JSON.parse(readFileSync(new URL('references.json', REFERENCES), 'utf8')) as Json[];

/** A reference document, opened as an application opens it, and the moment its reference was built at. */
function reference(name: string): { document: Recipe; builtAt: string } {
  const json = JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')) as Json;
  return { document: recipe.open(json), builtAt: INDEX.find((one) => one.name === name)!.builtAt as string };
}

/** The configuration a document builds, our record left out, since it carries the document whole. */
function built(document: Recipe, builtAt: string): Container {
  const result = buildFromRecipe(document, { builtAt, record: false });
  assert.equal(result.kind, 'configuration');
  return parse((result as { bytes: Uint8Array }).bytes);
}

/** What each activity key does, by its printed name: the name of the activity it starts, or what it does otherwise. */
function keysOf(c: Container): Record<string, string> {
  const named = new Map(activities(c).map((one) => [one.set, one.name ?? '?']));
  return Object.fromEntries(activityKeys(c).map((key) => [key.key, key.kind === 'activity' ? named.get(key.set!)! : key.kind]));
}

/** `document` with each activity named in `places` stated on that place, through the toolkit as an application does. */
function puttingOn(document: Recipe, places: readonly (readonly [string, number | 'none'])[]): Recipe {
  return places.reduce((done, [name, activityKey]) => {
    const id = done.activities.find((one) => one.name === name)!.id!;
    return recipe.setActivity(done, id, { activityKey }).document;
  }, document);
}

/** Each model's reference, the swap its bench run makes, and what the keys start without and with it. */
const MODELS = [
  {
    name: 'h650-test',
    swap: [['Muziek', 0], ['TV kijken', 2]],
    before: { 'Watch TV': 'TV kijken', 'Watch a Movie': 'Film kijken', 'Listen to Music': 'Muziek' },
    after: { 'Watch TV': 'Muziek', 'Watch a Movie': 'Film kijken', 'Listen to Music': 'TV kijken' },
  },
  {
    name: 'h665-test',
    swap: [['Muziek', 0], ['TV kijken', 2]],
    before: { 'Watch TV': 'TV kijken', 'Watch a Movie': 'Film kijken', 'Listen to Music': 'Muziek' },
    after: { 'Watch TV': 'Muziek', 'Watch a Movie': 'Film kijken', 'Listen to Music': 'TV kijken' },
  },
  {
    name: 'h700-test-bright',
    swap: [['Muziek', 0], ['TV kijken', 2]],
    before: { 'Watch TV': 'TV kijken', 'Watch a Movie': 'Film kijken', 'Listen to Music': 'Muziek' },
    after: { 'Watch TV': 'Muziek', 'Watch a Movie': 'Film kijken', 'Listen to Music': 'TV kijken' },
  },
  {
    // At skin 71, the one the bench 600 reports; its five devices leave Muziek out, so Listen to Music starts nothing.
    name: 'h600-five',
    model: { name: 'Harmony 600', skin: 71 },
    swap: [['Kodi kijken', 0], ['TV kijken', 2]],
    before: { 'Watch TV': 'TV kijken', 'Watch a Movie': 'Film kijken', 'Listen to Music': 'placeholder' },
    after: { 'Watch TV': 'Kodi kijken', 'Watch a Movie': 'Film kijken', 'Listen to Music': 'TV kijken' },
  },
] as const;

for (const model of MODELS) {

  test(`the ${model.name} reference built puts each activity on its type's key, and with the bench run's swap stated on the key the document states`, slow(), () => {

    const { document: opened, builtAt } = reference(model.name);
    const document = 'model' in model ? recipe.open({ ...opened, model: model.model }) : opened;

    assert.deepEqual(keysOf(built(document, builtAt)), model.before);
    assert.deepEqual(keysOf(built(puttingOn(document, model.swap), builtAt)), model.after);

    // The same document, synced to the bench unit, started on each key the activity it states, heard 7 of 7.
    if (model.name === 'h650-test') proves(29, ['harmony-650'], ['docs/test-notes/harmony-650.md#the-activity-keys-a-person-chose']);
    // The 650's run started Muziek and switched from it to TV kijken; composed activities ended by All Off before it.
    if (model.name === 'h650-test') proves(4, ['harmony-650'], ['docs/test-notes/harmony-650.md#the-activity-keys-a-person-chose']);
    if (model.name === 'h650-test') proves(21, ['harmony-650'], ['docs/test-notes/harmony-650.md#the-activity-keys-a-person-chose', 'docs/test-notes/harmony-650.md#bench-runs']);
    if (model.name === 'h665-test') proves(29, ['harmony-665'], ['docs/test-notes/harmony-665.md#the-activity-keys-a-person-chose-26-november-2026']);
    if (model.name === 'h700-test-bright') proves(29, ['harmony-700'], ['docs/test-notes/harmony-700.md#the-activity-keys-a-person-chose']);
    if (model.name === 'h600-five') proves(29, ['harmony-600'], ['docs/test-notes/harmony-600.md#the-activity-keys-a-person-chose']);

  });

}

test('on the Harmony 650 activities put on none leave the keys empty as Logitech compiles an empty key, and an activity of no type goes on the key it states', slow(), () => {

  const { document, builtAt } = reference('h650-test');

  const none = puttingOn(document, [['TV kijken', 'none'], ['Film kijken', 'none'], ['Muziek', 'none']]);
  assert.deepEqual(keysOf(built(none, builtAt)), {
    'Watch TV': 'placeholder', 'Watch a Movie': 'placeholder', 'Listen to Music': 'placeholder',
  });

  const custom = puttingOn(document, [['Kodi kijken', 1]]);
  assert.deepEqual(keysOf(built(custom, builtAt)), {
    'Watch TV': 'TV kijken', 'Watch a Movie': 'Kodi kijken', 'Listen to Music': 'Muziek',
  });

});

test('a place past the keys is refused before anything is built, in the words the check lists it with', () => {

  const { document, builtAt } = reference('h650-test');
  const past: Recipe = {
    ...document,
    activities: document.activities.map((one) => (one.name === 'Muziek' ? { ...one, activityKey: 3 } : one)),
  };
  const listed = recipe.check(past).find((one) => one.message.includes('activity key'))!.message;

  assert.throws(() => buildFromRecipe(past, { builtAt, record: false }), (error: unknown) => error instanceof ComposeError && error.message === listed);

});
