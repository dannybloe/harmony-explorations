/**
 * **A device's number stays with it**, `deviceNumbers`, and on the Harmony 600, 650, 665 and 700 the device's
 * identifier is built from it, `fourSlotIdentifier`: the number its delay variables are named by, and the remote's key
 * for a delay saved under the device, the identifier's last five decimal digits.
 *
 * **Why.** A remote of these models keeps a delay a person changed on it in its settings store, under that key, across
 * every write. Until the number was read the identifiers followed the devices' places in the document, first device
 * first, so removing a device handed every later device the identifier of the one before it, and with it whatever the
 * remote had saved for that one. The toolkit's ids are never given twice, so a number read off the id
 * stays with the device.
 *
 * **What holds it**: the numbers against the ids the toolkit's `open` gives, on a document with ids, without and with
 * both; the Harmony 650's test setup, which states no ids, built with one identifier per device, the first of ours plus
 * its number, `FIRST_DEVICE_IDENTIFIER` plus 1 up, so device 1 saves under key 1 and no device under key 0; and the same setup with its first device removed, where every device left
 * keeps its identifier and the first one is gone, the first of those in the slow tier since the references' fingerprints
 * hold the same build byte for byte, `test/recipe/references.test.ts`. The identifiers moved up by one when the delay
 * fixing was built, which moved every reference's fingerprint of these models once. **The control** is the last of those with the devices renumbered by
 * their places in the list, which is what the build read before the number: the identifiers then close up, and differ.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import {
  buildFromRecipe,
  parse,
  recipe,
  type Recipe,
} from '../../../src/node.ts';
import { stateVariables } from '../../../src/internal.ts';
import { deviceNumbers } from '../../../src/recipe/recipe.ts';
import { FIRST_DEVICE_IDENTIFIER } from '../../../src/shared/core.ts';
import { fourSlotIdentifier } from '../../../src/families/harmony-600-650-700/sends.ts';
import { referenceBuilt, referenceCutTo } from '../../references/shared.ts';

const FOLDER = fileURLToPath(new URL('../../references/', import.meta.url));
const ACCOUNT = JSON.parse(readFileSync(join(FOLDER, 'john-doe-account.json'), 'utf8')) as never;
const BUILT_AT = '2026-11-28T12:00:00';

/** The reference document `name` as its file states it, with no ids. */
const stated = (name: string): Recipe => JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')) as Recipe;

/** Every device identifier the delay variables of a document's build are named by, ascending. */
function identifiersBuilt(document: Recipe): number[] {

  const built = buildFromRecipe(document, {
    builtAt: BUILT_AT,
    account: ACCOUNT,
  });

  assert.equal(built.kind, 'configuration');

  return identifiersOf((built as { bytes: Uint8Array }).bytes);

}

/** Every device identifier the delay variables of a built configuration are named by, ascending. */
function identifiersOf(bytes: Uint8Array): number[] {

  const found = new Set<number>();
  for (const variable of stateVariables(parse(bytes))) {
    const match = /^PowerOnDelay_(\d+)$/.exec(variable.label);
    if (match !== null) found.add(Number(match[1]));
  }

  return [...found].sort((a, b) => a - b);

}

test('a device\'s number is the one its toolkit id carries, and where it has none the one opening the document gives it', () => {

  const devices = (ids: readonly (string | undefined)[]): Recipe['devices'] => ids.map((id, k) => ({
    ...(id === undefined ? {} : { id }),
    name: `Device ${k}`,
    device: 'Sony/TV',
  }));
  const base: Recipe = {
    ...stated('h650-empty'),
    activities: [],
  };
  const cases: Recipe[] = [
    { ...base, devices: devices([undefined, undefined, undefined]) },
    { ...base, devices: devices(['d4', 'd2', 'd9']) },
    { ...base, devices: devices(['d2', undefined, 'mine', 'd3']) },
    { ...base, devices: devices([undefined, 'd1']), highestIds: { device: 7 } },
  ];

  assert.deepEqual(cases.map(deviceNumbers), [[1, 2, 3], [4, 2, 9], [2, 4, 5, 3], [8, 1]]);

  // The same numbers the toolkit's ids carry once the document is opened, the id written otherwise aside.
  for (const document of cases) {
    const opened = recipe.open(document).devices.map((one) => one.id);
    const numbers = deviceNumbers(document);
    document.devices.forEach((one, k) => {
      if (one.id === 'mine') return;
      assert.equal(opened[k], `d${numbers[k]}`);
    });
  }

});

test('an identifier is the first one of ours plus the number, and a number past what keeps the key its own is refused', () => {
  assert.equal(fourSlotIdentifier(1), FIRST_DEVICE_IDENTIFIER + 1);
  assert.equal(fourSlotIdentifier(65_535), FIRST_DEVICE_IDENTIFIER + 65_535);
  assert.throws(() => fourSlotIdentifier(0), /a device's number is 1 to 65535/);
  assert.throws(() => fourSlotIdentifier(65_536), /a device's number is 1 to 65535/);
});

test('the Harmony 650\'s test setup, stating no ids, builds its devices\' identifiers from the first of ours plus 1 up', slow(), () => {
  // Read off the test setup as its reference builds it, the build the other tests of the Harmony 650 read too.
  const document = stated('h650-test');
  const identifiers = identifiersOf(referenceBuilt('h650-test').bytes);
  assert.deepEqual(identifiers, document.devices.map((_, k) => FIRST_DEVICE_IDENTIFIER + k + 1));
});

test('the same setup with its first device removed: every device left keeps its identifier, and the first one is gone', () => {

  // The setup cut to its first activity and the three devices that uses: the claim is about the numbers of the
  // devices left when the first goes, which three devices show as seven do.
  const opened = recipe.open(referenceCutTo(stated('h650-test'), ['TV kijken']));
  assert.equal(opened.devices.length, 3);
  const first = opened.devices[0]!;
  const after = recipe.remove(opened, { device: first.id! }).document;
  const identifiers = identifiersBuilt(after);

  assert.deepEqual(identifiers, opened.devices.slice(1).map((_, k) => FIRST_DEVICE_IDENTIFIER + k + 2));

  // The control: the devices numbered by their place in the list, which is what the build did before, close up.
  const placed: Recipe = {
    ...after,
    devices: after.devices.map((one, k) => ({ ...one, id: `d${k + 1}` })),
  };
  assert.notDeepEqual(identifiersBuilt(placed), identifiers);

});
