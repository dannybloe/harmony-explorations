/**
 * **A device's favourite channels through the toolkit**, `recipe.favourites` and `recipe.setFavourites`, on the
 * Harmony 350's and the Harmony 300's reference documents, which need no lab: the KPN's five channels as the
 * reference states them, 07 among them.
 *
 * **What is claimed.** That the reader answers what the document states, each channel's number as text and its name
 * where it has one, on every model; that a change replaces one device's list whole and in order, keeps it where it was
 * among the devices' lists, places a device that had none after the others and keeps an empty list, stating that the
 * device has none, which a 350 builds byte for byte as favourites never stated, our record left out;
 * that what is no channel or no name and an icon on a model with no screen are refused at the favourite they concern,
 * and more channels than the printing has keys for listed by the check; that a model whose build writes no favourite answers that the function is not
 * built for it, naming the model and the requirement; and that the document a change returns is untouched as given,
 * reads as a recipe, and builds into a configuration a takeover reads the same channels back off, in the new order.
 *
 * **What is not claimed.** What the build refuses beyond what the change refuses, a digit the device has no command for
 * or a second device's favourites: the check lists those in the build's words, `toolkitbuildrefusals.test.ts`. A name is
 * kept in the document and nowhere else, since these remotes have no screen to show it, so the takeover does not read
 * one back.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import '../../src/support/resources.node.ts';
import { buildFromRecipe, NotBuiltError, parse, readRecipe, recipe, type Recipe } from '../../src/node.ts';
import { beginTakeover } from '../../src/recipe/takeover.ts';
import { onAnotherModel } from '../references/shared.ts';

const FOLDER = fileURLToPath(new URL('../references/', import.meta.url));
const ACCOUNT = JSON.parse(readFileSync(join(FOLDER, 'john-doe-account.json'), 'utf8')) as never;
const BUILT_AT = '2026-11-24T09:00:00';

/** A reference recipe opened, as an application opens one off disk. */
function opened(name: string, model?: Recipe['model']): Recipe {

  const json = JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')) as Recipe;

  return recipe.open(model === undefined ? json : { ...json, model });

}

/** The id the document gave the device of that name. */
function idOf(document: Recipe, name: string): string {

  const device = document.devices.find((one) => one.name === name);
  assert.ok(device?.id !== undefined, `the document holds ${name}`);

  return device.id;

}

/** What a call refused with, or undefined where it returned. */
function refusal(call: () => unknown): unknown {
  try {
    call();
    return undefined;
  } catch (error) {
    return error;
  }
}

test('the reader answers each device\'s favourite channels as the document states them, a name where one is written, and none for a device without', () => {
  const document = opened('h350-test');
  const kpn = idOf(document, 'KPN');

  assert.deepEqual(recipe.favourites(document, kpn), ['1', '2', '3', '666', '07'].map((channel) => ({ channel })));
  assert.deepEqual(recipe.favourites(document, idOf(document, 'Denon')), []);

  const named = recipe.open({
    ...document,
    favourites: [{ device: 'KPN', channels: ['1', { channel: '07', name: 'Sport' }] }],
  });
  assert.deepEqual(recipe.favourites(named, kpn), [{ channel: '1' }, { channel: '07', name: 'Sport' }]);

  // On a model whose build writes none, the reader still answers what the document holds.
  const one = opened('h350-test', { name: 'Harmony One' });
  assert.deepEqual(recipe.favourites(one, idOf(one, 'KPN')).length, 5);
});

test('a change replaces one device\'s list whole and in order, keeps it where it was, puts a new one after the others and keeps an empty one, which builds as none', () => {
  const document = opened('h350-test');
  const kpn = idOf(document, 'KPN');
  const denon = idOf(document, 'Denon');
  const before = JSON.stringify(document);

  // Reordered, one named, one left out: the list is the one given.
  const change = recipe.setFavourites(document, kpn, [{ channel: '07' }, { channel: '666', name: 'Film' }, { channel: '1' }]);
  assert.deepEqual(change.effects, []);
  assert.deepEqual(change.document.favourites, [{ device: 'KPN', channels: ['07', { channel: '666', name: 'Film' }, '1'] }]);
  assert.deepEqual(recipe.favourites(change.document, kpn), [{ channel: '07' }, { channel: '666', name: 'Film' }, { channel: '1' }]);
  assert.equal(JSON.stringify(document), before, 'the document given was changed');
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(change.document))), change.document);

  // A device that had none goes after the others, and the first keeps its place when it changes again.
  const two = recipe.setFavourites(change.document, denon, [{ channel: '5' }]).document;
  assert.deepEqual(two.favourites?.map((one) => one.device), ['KPN', 'Denon']);
  const again = recipe.setFavourites(two, kpn, [{ channel: '2' }]).document;
  assert.deepEqual(again.favourites, [{ device: 'KPN', channels: ['2'] }, { device: 'Denon', channels: ['5'] }]);

  // An empty list stays where the device's was, stating that it has none, which a Harmony Touch is given as documents
  // holding none rather than left keeping its own; it reads back as a recipe.
  const fewer = recipe.setFavourites(again, kpn, []).document;
  assert.deepEqual(fewer.favourites, [{ device: 'KPN', channels: [] }, { device: 'Denon', channels: ['5'] }]);
  const none = recipe.setFavourites(fewer, denon, []).document;
  assert.deepEqual(none.favourites, [{ device: 'KPN', channels: [] }, { device: 'Denon', channels: [] }]);
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(none))), none);
  assert.deepEqual(recipe.favourites(none, kpn), []);

  // A Harmony 350 holds no favourite it was not given, so the list stated empty builds as favourites never stated, with
  // our record left out, since the record holds the document; the check lists nothing for either.
  const { favourites: _, ...rest } = document;
  const never = rest as Recipe;
  const bytes = (one: Recipe) => (buildFromRecipe(one, { builtAt: BUILT_AT, record: false }) as { bytes: Uint8Array }).bytes;
  const stated = recipe.setFavourites(never, kpn, []).document;
  assert.deepEqual(stated.favourites, [{ device: 'KPN', channels: [] }]);
  assert.deepEqual(recipe.check(stated), recipe.check(never));
  assert.ok(Buffer.from(bytes(stated)).equals(Buffer.from(bytes(never))), 'the 350\'s build of an empty list differs from its build of none');
});

test('a channel that is no number written as text, an empty name and an icon are refused at the favourite they concern', () => {
  const document = opened('h350-test');
  const kpn = idOf(document, 'KPN');

  const cases: readonly (readonly [() => unknown, string, string, number])[] = [
    [() => recipe.setFavourites(document, kpn, [{ channel: '1' }, { channel: '12a' }]), 'invalid', 'favourite 2 is not a channel number written as text', 1],
    [() => recipe.setFavourites(document, kpn, [{ channel: 7 as unknown as string }]), 'invalid', 'favourite 1 is not a channel number written as text', 0],
    [() => recipe.setFavourites(document, kpn, [{ channel: '1', name: '' }]), 'invalid', 'favourite 1\'s name is not a name', 0],
    [() => recipe.setFavourites(document, kpn, [{ channel: '1', icon: 'tv' }]), 'not-on-this-model', 'a Harmony 350 has no screen to show a favourite\'s icon', 0],
  ];

  for (const [call, reason, message, favourite] of cases) {
    const error = refusal(call);
    assert.ok(error instanceof recipe.ChangeRefused, message);
    assert.equal(error.reason, reason);
    assert.equal(error.message, message);
    assert.deepEqual(error.place, { kind: 'favourite', device: kpn, favourite });
  }

  // The control: a channel with a dot and a name that is one are taken, the dot being the check's to list on this model.
  const taken = recipe.setFavourites(document, kpn, [{ channel: '1.5', name: 'Radio' }]).document;
  assert.deepEqual(taken.favourites, [{ device: 'KPN', channels: [{ channel: '1.5', name: 'Radio' }] }]);
});

test('more channels than the printing has favourite keys for are the check\'s to list, as the build refuses them, and as many as it has are taken', () => {
  // The capability API states no number of favourites for the Harmony 300 and 350, whose model table has no record and
  // whose Harmony 300 has four keys on one printing and five on the other; so the change takes the list and the check
  // lists what the build refuses, in the build's words.
  const document = opened('h350-test');
  const kpn = idOf(document, 'KPN');
  // The setup on a European Harmony 300, its maps worked out again for that printing, from a build of four channels.
  const four = { ...document, favourites: document.favourites!.map((one) => ({ ...one, channels: one.channels.slice(0, 4) })) };
  const as300 = onAnotherModel(four, { name: 'Harmony 300', skin: 79 });
  const kpn300 = idOf(as300, 'KPN');
  const errors = (changed: Recipe) => recipe
    .check(changed)
    .filter((one) => one.severity === 'error')
    .map((one) => one.message);

  const six = recipe.setFavourites(document, kpn, ['1', '2', '3', '4', '5', '6'].map((channel) => ({ channel }))).document;
  assert.deepEqual(errors(six), ['KPN\'s favourite channels: the keypad of skin 104 has 5 favourite keys, one channel each, and 6 channels are given']);
  const five = recipe.setFavourites(as300, kpn300, ['1', '2', '3', '4', '5'].map((channel) => ({ channel }))).document;
  assert.deepEqual(errors(five), ['KPN\'s favourite channels: the keypad of skin 79 has 4 favourite keys, one channel each, and 5 channels are given']);

  // The controls: as many as each printing has keys for.
  assert.deepEqual(errors(recipe.setFavourites(document, kpn, ['1', '2', '3', '4', '5'].map((channel) => ({ channel }))).document), []);
  assert.deepEqual(errors(recipe.setFavourites(as300, kpn300, ['1', '2', '3', '4'].map((channel) => ({ channel }))).document), []);
});

test('on a model whose build writes no favourite channel the change is not built, naming the model', () => {
  for (const model of [{ name: 'Harmony One' }, { name: 'Harmony 650' }, { name: 'Harmony 700' }]) {
    const document = opened('h350-test', model);
    const error = refusal(() => recipe.setFavourites(document, idOf(document, 'KPN'), [{ channel: '1' }]));
    assert.ok(error instanceof NotBuiltError, model.name);
    assert.equal(error.contract, `recipe.setFavourites for the ${model.name}`);
  }
});

test('the favourites a change states build, and a takeover of the build reads the same channels back on the favourite keys in the new order', () => {
  const document = opened('h350-test');
  const kpn = idOf(document, 'KPN');
  const changed = recipe.setFavourites(document, kpn, [{ channel: '07' }, { channel: '666', name: 'Film' }, { channel: '12' }]).document;

  assert.deepEqual(recipe.check(changed).filter((one) => one.severity === 'error'), []);
  const built = buildFromRecipe(changed, { builtAt: BUILT_AT, account: ACCOUNT });
  assert.equal(built.kind, 'configuration');
  if (built.kind !== 'configuration') return;

  const read = beginTakeover(parse(built.bytes)).devices.map((one) => [one.name, (one.favourites ?? []).map((held) => [held.place, held.scan, held.channel])]);
  assert.deepEqual(read.filter((one) => (one[1] as unknown[]).length > 0), [['KPN', [[0, 8, '07'], [1, 9, '666'], [2, 11, '12']]]]);
});
