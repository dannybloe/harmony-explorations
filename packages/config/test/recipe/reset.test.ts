/**
 * **The reset's document**, a remote's configuration emptied: no device, no activity, every choice and setting the
 * family's default. It is `recipe.create` for the model, the document an application starts from, and a reset writes it
 * as it stands, so it is maintained by the build and never as a file of its own.
 *
 * What a reset needs of it, held here on every model of the first release, the Harmony One, 300, 350, 600, 650, 665,
 * 700 and Touch: it opens clean, `recipe.check` lists nothing, and it builds from nothing, with no archive and no lab,
 * a compiled family to a configuration and the Harmony Touch to its documents. The Touch is built with an account,
 * since its documents carry its account's identifiers, which a sync takes from the adoption record; John Doe's here,
 * invented.
 *
 * **The fingerprints of an empty document are the references'**, `references.test.ts`, `*-empty`: those state every
 * choice, so a default moved later shows there; this test holds what the reset needs whatever the defaults are.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import type { BenchModelKey } from '@freeharmony-sdk/base/requirements';

import '../../src/support/resources.node.ts';
import { buildFromRecipe, capabilitiesOf, recipe } from '../../src/node.ts';

const ACCOUNT = JSON.parse(readFileSync(
  fileURLToPath(new URL('../references/john-doe-account.json', import.meta.url)),
  'utf8',
)) as never;

/** The models of the first release. */
const RELEASE: readonly BenchModelKey[] = [
  'harmony-one',
  'harmony-300',
  'harmony-350',
  'harmony-600',
  'harmony-650',
  'harmony-665',
  'harmony-700',
  'harmony-touch',
];

describe('the reset\'s document, recipe.create, on every model of the first release', () => {

  for (const key of RELEASE) {

    it(`${key}: opens clean and builds from nothing`, () => {

      const model = capabilitiesOf(key)!.recipeModel;
      const document = recipe.create(model);

      assert.deepEqual(document.devices, []);
      assert.deepEqual(document.activities, []);
      assert.deepEqual(recipe.check(document), []);

      const built = buildFromRecipe(document, {
        builtAt: '2026-12-08T12:00:00',
        account: ACCOUNT,
      });

      // A compiled family gives one configuration, the Harmony Touch its documents.
      assert.equal(built.kind, key === 'harmony-touch' ? 'documents' : 'configuration');

    });

  }

  it('the control: a Harmony Touch document naming a device it does not carry still needs the archive', () => {

    const model = capabilitiesOf('harmony-touch')!.recipeModel;
    const document = {
      ...recipe.create(model),
      devices: [{
        id: 'd1',
        name: 'LG TV',
        device: 'LG/OLED65G36LA',
      }],
    };

    assert.throws(
      () => buildFromRecipe(document, {
        builtAt: '2026-12-08T12:00:00',
        account: ACCOUNT,
      }),
      /no archive was given/,
    );

  });

});
