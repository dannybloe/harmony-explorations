/**
 * **What every shared document must be**: `shared/*.json`, the documents many tests read one build of, `shared.ts`,
 * and that are meant for a remote on the bench as well.
 *
 * A shared document that is refused, or that the check lists a problem for, fails every test that reads it at once,
 * each with words about its own case. So what holds for all of them is held here, where the failure names the
 * document: each file is listed, named on the page beside them, a document the check lists nothing for, and holds the
 * devices of the reference setup it is made from; and, in the slow tier, since each build of a test setup takes
 * seconds, it builds whole with no activity left out, and the reference setup built the same way is the build its
 * fingerprint is of.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import { builtDigest, recipe, type Recipe } from '../../src/node.ts';
import {
  choicesIn, referenceBuilt, referenceDocument, SHARED_DOCUMENTS, SHARED_REMOTES, sharedBuilt, sharedDocument, type SharedDocument,
} from './shared.ts';

const FOLDER = new URL('./shared/', import.meta.url);
const NAMES = Object.keys(SHARED_DOCUMENTS) as SharedDocument[];
const README = readFileSync(new URL('README.md', FOLDER), 'utf8');

/** A reference's record in `references.json`, as far as this reads it. */
interface Recorded {
  readonly name: string;
  readonly sha256: string;
}

test('the shared documents listed are the files there are, and the page beside them names each', () => {

  const files = readdirSync(FOLDER)
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.slice(0, -5))
    .sort();

  assert.deepEqual(files, [...NAMES].sort());
  for (const name of NAMES) assert.ok(README.includes(`\`${name}.json\``), `the page names ${name}`);

});

for (const name of NAMES) {

  test(`${name}: a document the check lists nothing for, of its reference setup's model, holding that setup's devices`, () => {

    const shared = recipe.open(sharedDocument(name));
    const reference = referenceDocument(SHARED_DOCUMENTS[name]) as Recipe;

    assert.deepEqual(recipe.check(shared), []);
    assert.deepEqual(shared.model, reference.model);

    // The devices by what each is, the entry it was picked as: a document may name one otherwise.
    assert.deepEqual(shared.devices.map((one) => one.device), reference.devices.map((one) => one.device));

    // And it says of itself what it is for.
    assert.ok((shared.about ?? '').length > 0);

  });

  test(`${name}: builds whole, every activity taking part, as its reference setup's model`, slow(), () => {

    const shared = sharedDocument(name) as Recipe;
    const built = sharedBuilt(name);

    assert.equal(built.model, shared.model.name);
    assert.deepEqual(built.leftOut, []);
    assert.deepEqual(built.record?.activities.map((one) => one.name), shared.activities.map((one) => one.name));

  });

}

test('the two documents that tune commands and time devices hold the test setup\'s devices, activities, keys and screens, with nothing but how commands are sent, how devices wait and one taught code stated beside them', () => {

  // What makes a build of either differ from the test setup's in infrared records and delays alone, which the tests
  // that read them count on: taken out, each document is its reference setup. On every remote that has them.
  for (const name of NAMES.filter((one) => /-tuned(-otherwise)?$/.test(one))) {
    const reference = referenceDocument(SHARED_DOCUMENTS[name]) as Recipe;
    const shared = sharedDocument(name) as Recipe;
    const stated = shared.devices.filter((one) => one.commands !== undefined || one.timing !== undefined);
    assert.ok(stated.length > 0, name);
    const without = {
      ...shared,
      about: reference.about,
      devices: shared.devices.map((one) => {
        const { commands: _commands, timing: _timing, ...rest } = one;
        return rest;
      }),
    };
    assert.deepEqual(without, reference, name);
  }

});

for (const reference of Object.values(SHARED_REMOTES)) {

  test(`${reference} built as the shared documents are built is the build its reference's fingerprint is of`, slow(), () => {

    const recorded = (JSON.parse(readFileSync(new URL('../references.json', FOLDER), 'utf8')) as readonly Recorded[])
      .find((one) => one.name === reference)!;

    assert.equal(builtDigest(referenceBuilt(reference)), recorded.sha256);

  });

}

// The Harmony One's documents are four, one arranged document holding what the other remotes spread over two, so its
// reference setup is held here on its own and is not among the remotes above, whose documents are five each.
test('one-test built as the shared documents are built is the build its reference\'s fingerprint is of', slow(), () => {

  const recorded = (JSON.parse(readFileSync(new URL('../references.json', FOLDER), 'utf8')) as readonly Recorded[])
    .find((one) => one.name === 'one-test')!;

  assert.equal(builtDigest(referenceBuilt('one-test')), recorded.sha256);

});

test('the Harmony One\'s arranged document states each of its cases on a device or an activity of its own, and leaves one activity as the test setup has it', () => {

  // What the tests that read it count on: no two cases on one key, one screen or one step list, and Muziek, the
  // activity a test reads for one nobody arranged, as its reference setup states it.
  const reference = referenceDocument('one-test') as Recipe;
  const shared = sharedDocument('one-arranged') as Recipe;
  // Every map is whole, so a device arranges its keys where it states one otherwise than the rules work it out.
  const arranged = (one: object, at: number): string[] => Object
    .keys(one)
    .filter((member) => ['keys', 'screen', 'subscreens', 'sequences', 'start', 'end'].includes(member))
    .filter((member) => member !== 'keys' || choicesIn(shared, 'devices', at) !== undefined);

  assert.deepEqual(
    shared.activities.find((one) => one.name === 'Muziek'),
    reference.activities.find((one) => one.name === 'Muziek'),
  );

  // Each device states its own keys or its own screen and pages, never both, and three state nothing.
  assert.deepEqual(shared.devices.map((one, at) => [one.name, arranged(one, at)]), [
    ['LG TV', ['keys']],
    ['Plasma', ['screen', 'subscreens']],
    ['Denon', ['screen', 'subscreens']],
    ['KPN', []],
    ['Kodi', []],
    ['Switch', []],
    ['Sony HT', ['keys']],
  ]);

  // And no key of an activity or a device is chosen twice.
  for (const owner of [...shared.devices, ...shared.activities]) {
    const keys = (owner.keys ?? []).map((one) => one.key);
    assert.equal(new Set(keys).size, keys.length, owner.name);
  }

});
