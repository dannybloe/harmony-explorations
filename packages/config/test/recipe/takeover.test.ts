/**
 * **A takeover begun from a configuration, and a chosen device held against it**, `beginTakeover` and `choiceFit`,
 * requirement R83, decision 50: what a configuration says of its devices and activities, what it leaves for a person
 * to say, and how many of a device's codes the code set of a device chosen for it holds.
 *
 * **Over what.** The test setups this repository holds as documents, built here for a Harmony 650 and a Harmony One,
 * and the configuration read as one made by somebody else would be: through the readers alone, never through our
 * record inside it. The documents carry their devices' definitions, so each device on the "remote" has a right
 * choice, its own definition, and six wrong ones, the other devices'.
 *
 * **What is claimed.**
 *
 * * The takeover lists the setup's seven devices and five activities by the names the remote shows, each activity's
 *   devices among the seven, and leaves every device to be chosen and nothing to be named.
 * * Held against its own definition a device's numbers are all in it, on six of the seven; held against any other
 *   device's, none is. **That zero is the control**: the count tells a right choice from a wrong one.
 * * The seventh, the receiver, holds 86 of its 110: the count is a count and no verdict, which is why an application
 *   shows it and the person judges. Which 24 its definition lacks is not gone into here.
 * * A device that sends nothing fits every choice with 0 of 0.
 *
 * **What is not claimed.** Anything about a configuration Logitech's software built: the lab holds those, and the
 * measure of this on them is the takeover's own scoring, not this file's. Nor that an activity's devices are all of
 * the devices the activity uses: they are the ones the reader finds it addressing.
 *
 * **Which models**: built and read for the Harmony 650 and the Harmony One.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import '../../src/support/resources.node.ts';
import {
  beginTakeover, buildFromRecipe, choiceFit, parse, recipe, type CarriedDevice, type Recipe, type RecipeDevice,
} from '../../src/node.ts';

/** A reference setup's document, and the takeover begun from the configuration it builds to. */
function taken(name: string) {
  const document = recipe.open(JSON.parse(readFileSync(new URL(`../references/${name}.json`, import.meta.url), 'utf8')) as Recipe);
  const built = buildFromRecipe(document, { builtAt: '2026-11-20T09:00:00' });
  assert.equal(built.kind, 'configuration');
  return { document, takeover: beginTakeover(parse((built as { bytes: Uint8Array }).bytes)) };
}

/** A document's device as a source would hand it to be chosen. */
const asChoice = (device: RecipeDevice): CarriedDevice => ({
  source: 'archive', entry: device.device, definition: device.definition!, protocols: [],
});

for (const name of ['h650-test', 'one-test']) {
  test(`${name}: the takeover lists the devices and activities the remote shows, every device to be chosen and nothing to be named`, () => {
    const { takeover } = taken(name);
    // The names as the configuration states them, which writes a space as an underscore.
    assert.deepEqual(takeover.devices.map((one) => one.name), ['LG_TV', 'Plasma', 'Denon', 'KPN', 'Kodi', 'Switch', 'Sony_HT']);
    assert.deepEqual(takeover.devices.map((one) => one.numbers.length), [60, 63, 110, 35, 59, 7, 54]);
    assert.ok(takeover.devices.every((one) => one.numbers.length <= one.codes && new Set(one.numbers).size === one.numbers.length));
    assert.deepEqual(takeover.activities.map((one) => [one.name, one.devices]), [
      ['TV kijken', [2, 3]], ['Film kijken', [2, 4]], ['Muziek', [4, 6]], ['Kodi kijken', [0, 4]], ['Plasma kijken', [1, 3]],
    ]);
    assert.deepEqual(takeover.open, takeover.devices.map((one) => ({ need: 'choose-device', device: one.index })));
  });

  test(`${name}: a device held against its own definition and against every other's`, () => {
    const { document, takeover } = taken(name);
    const fits = takeover.devices.map((device) => document.devices.map((choice) => choiceFit(device, asChoice(choice)).held));
    // Row by row the remote's device, column by column the document's: its own holds them, no other holds one.
    assert.deepEqual(fits, [
      [60, 0, 0, 0, 0, 0, 0],
      [0, 63, 0, 0, 0, 0, 0],
      [0, 0, 86, 0, 0, 0, 0],
      [0, 0, 0, 35, 0, 0, 0],
      [0, 0, 0, 0, 59, 0, 0],
      [0, 0, 0, 0, 0, 7, 0],
      [0, 0, 0, 0, 0, 0, 54],
    ]);
    const receiver = choiceFit(takeover.devices[2]!, asChoice(document.devices[2]!));
    assert.deepEqual([receiver.held, receiver.of, receiver.missing.length], [86, 110, 24]);
    assert.ok(receiver.missing.every((number) => takeover.devices[2]!.numbers.includes(number)));
  });
}

test('a device that sends nothing fits every choice with 0 of 0', () => {
  const { document } = taken('h650-test');
  const silent = { index: 0, name: 'Wii', codes: 0, numbers: [] };
  assert.deepEqual(choiceFit(silent, asChoice(document.devices[0]!)), { held: 0, of: 0, missing: [] });
});
