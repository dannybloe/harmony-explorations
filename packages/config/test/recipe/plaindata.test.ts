/**
 * A document of the toolkit is plain data: it equals itself after a trip through JSON, and the toolkit's entry, the
 * namespace `recipe`, exports no class but the refusal it throws.
 *
 * The documents are the references' own, opened, and each after a device renamed and one removed, so a change's
 * result is held as well as an opened file. The comparison is strict, so a `Map`, a `Date`, a class instance or a
 * field set to `undefined` in a document fails it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

import { recipe, type Recipe } from '../../src/index.ts';

const REFERENCES = new URL('../references/', import.meta.url);

/** Every document of the references, opened through the toolkit. */
function references(): { readonly name: string; readonly document: Recipe }[] {

  return readdirSync(REFERENCES)
    .filter((name) => /^(?:one|h\d+|touch)-[\w-]+\.json$/.test(name))
    .sort()
    .map((name) => ({
      name,
      document: recipe.open(JSON.parse(readFileSync(new URL(name, REFERENCES), 'utf8'))),
    }));

}

/** The classes among a namespace's values, by name, but a refusal: a class whose instances are errors. */
function classesOf(namespace: Readonly<Record<string, unknown>>): string[] {

  return Object.entries(namespace)
    .filter((entry) => typeof entry[1] === 'function' && /^class[\s{]/.test(Function.prototype.toString.call(entry[1])))
    .filter((entry) => !((entry[1] as { prototype: unknown }).prototype instanceof Error))
    .map((entry) => entry[0])
    .sort();

}

/** Whether a value equals itself after a trip through JSON, compared strictly. */
function survivesJson(value: unknown): boolean {

  try {
    assert.deepStrictEqual(JSON.parse(JSON.stringify(value)), value);
    return true;
  } catch {
    return false;
  }

}

test('every document the toolkit opens or changes equals itself after a trip through JSON', () => {

  // A document crosses disk, processes and undo as data.
  const all = references();
  const names = all.map((one) => one.name);
  assert.ok(names.includes('one-test.json') && names.includes('touch-test.json'), 'one of each kind of family was read');

  for (const one of all) {

    const { name, document } = one;
    assert.ok(survivesJson(document), `${name} as opened`);

    const first = document.devices[0]?.id;
    if (first === undefined) continue;

    const renamed = recipe.setDevice(document, first, { name: 'Renamed' }).document;
    assert.ok(survivesJson(renamed), `${name} with a device renamed`);

    const removed = recipe.remove(document, { device: first }).document;
    assert.ok(survivesJson(removed), `${name} with a device removed`);

  }

  const fresh = recipe.create({ name: 'Harmony One', skin: 54 });
  assert.ok(survivesJson(fresh), 'a fresh document');

});

test('the toolkit\'s entry exports no class, but the refusal it throws', () => {

  assert.deepEqual(classesOf(recipe as unknown as Record<string, unknown>), []);

});

test('the control: a class, a map, a date and an undefined field are found, and their plain forms pass', () => {

  class Thing {}
  class Refused extends Error {}

  assert.deepEqual(classesOf({
    create: () => ({}),
    Thing,
    Refused,
  }), ['Thing']);

  assert.equal(survivesJson({ devices: new Map() }), false);
  assert.equal(survivesJson({ at: new Date(0) }), false);
  assert.equal(survivesJson({ name: undefined }), false);
  assert.equal(survivesJson({ device: new Thing() }), false);

  // The allowed forms of the same: a list, a string, a field left out and a plain object.
  assert.equal(survivesJson({ devices: [] }), true);
  assert.equal(survivesJson({ at: new Date(0).toISOString() }), true);
  assert.equal(survivesJson({}), true);
  assert.equal(survivesJson({ device: {} }), true);

});
