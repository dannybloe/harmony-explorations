/**
 * **A build read through the cache is the build**: `built` of `built.ts`, which the tests that look at a built
 * configuration ask in place of `buildFromRecipe`. Held on the two references that build in well under a second, the
 * Harmony 350's test setup and the Harmony Touch's, a configuration and documents: what `built` answers, asked once
 * and again, is what the build gives, member for member and byte for byte. And a build that reads an archive, whose
 * files the key does not hold, is refused rather than kept.
 *
 * How a build is kept, and when it is made again, is the cache's own test,
 * `packages/testkit/test/build-cache.test.ts`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import '../../src/support/resources.node.ts';
import { buildFromRecipe, type BuildSources } from '../../src/node.ts';
import { carriedCatalogue } from '../../src/catalogue/carried.ts';
import { readRecipe } from '../../src/recipe/recipe.ts';
import { built, builtConfiguration } from './built.ts';

const read = (name: string): unknown => JSON.parse(readFileSync(new URL(`${name}.json`, import.meta.url), 'utf8'));

const ACCOUNT = read('john-doe-account') as NonNullable<BuildSources['account']>;
const BUILT_AT = '2026-12-10T12:00:00';

test('what the cache answers for a document is what its build gives, a configuration with our record and a Harmony Touch\'s documents alike', () => {

  const cases: readonly (readonly [string, Omit<BuildSources, 'archive'>])[] = [
    ['h350-test', { builtAt: BUILT_AT }],
    ['h350-test', { builtAt: BUILT_AT, record: false }],
    ['touch-test', { builtAt: BUILT_AT, account: ACCOUNT }],
  ];

  for (const [name, sources] of cases) {
    const direct = buildFromRecipe(read(name), sources);
    // Asked twice, so that whichever of the two was read from disk is held to the build as well.
    assert.deepStrictEqual(built(read(name), sources), direct, name);
    assert.deepStrictEqual(built(read(name), sources), direct, name);
  }

  // The control: the two builds of the Harmony 350's setup differ, by our record, so one was not answered for the other.
  const [recorded, plain] = [
    builtConfiguration(read('h350-test'), { builtAt: BUILT_AT }),
    builtConfiguration(read('h350-test'), { builtAt: BUILT_AT, record: false }),
  ];

  assert.notEqual(recorded.record, undefined);
  assert.equal(plain.record, undefined);
  assert.ok(recorded.bytes.length > plain.bytes.length);

  // And the options in another order are the same build.
  assert.deepStrictEqual(builtConfiguration(read('h350-test'), { record: false, builtAt: BUILT_AT }), plain);

});

test('a build that reads an archive is refused by the cache, and a Harmony Touch\'s documents are no configuration', () => {

  const document = read('h350-test');
  const archive = carriedCatalogue(readRecipe(document));

  assert.notEqual(archive, undefined);

  // Typed as sources without an archive, which is how a caller that slipped one in would hold them: the type alone
  // does not keep an archive out of an object made elsewhere.
  const withArchive = { builtAt: BUILT_AT, archive } as Omit<BuildSources, 'archive'>;

  assert.throws(() => built(document, withArchive), /inputs\.options\.archive.* is no plain data/);

  assert.throws(
    () => builtConfiguration(read('touch-test'), { builtAt: BUILT_AT, account: ACCOUNT }),
    /the Harmony Touch's build is documents, not a configuration/,
  );

});
