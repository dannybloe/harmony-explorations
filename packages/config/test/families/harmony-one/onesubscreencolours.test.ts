/**
 * **A page of a person's own on the Harmony One shows in the colour its document states**, read back off the built file.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **The check and the build agree**: a document stating a subscreen's colour, on a device's page and on an
 *    activity's screen, is listed nothing by the check and built.
 * 2. **A subscreen stating a colour fills the whole screen with it**, its chrome's one whole screen fill, and **every
 *    pad it draws is our box smoothed against that colour**: the device's box on the device's, the activity's on the
 *    activity's, the picture the look leaves each pad pointing at.
 * 3. **A subscreen stating none is drawn as before**: the background every other screen draws, black, and the boxes on
 *    it, which is the control for both readings above.
 *
 * The document is the shared arranged document cut to TV kijken, which keeps the receiver and its three pages of the
 * person's own, Inputs with Tuner below it and Sound, and the activity's page Extra; two of them are given a colour.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import '../../../src/support/resources.node.ts';
import { parse, recipe, type Container, type Recipe } from '../../../src/node.ts';
import {
  contentKey, modeRecords, reachablePrograms, SCREEN_CALL, SCREEN_DRAW_IMAGE, SCREEN_FILL, screenProgram, screenStrings,
} from '../../../src/internal.ts';
import { picturesByContent } from '../../../src/build.ts';
import { ONE_CHOICES } from '../../../src/families/harmony-one/choices.ts';
import { activityPadBox, colour565 } from '../../../src/families/harmony-one/activitypictures.ts';
import { DEVICE_PAGE_SLOTS } from '../../../src/families/harmony-one/menus.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuiltAt, referenceCutTo, sharedDocument } from '../../references/shared.ts';

/** A dark red for the receiver's Inputs and a dark green for TV kijken's Extra, both chosen to read white text on. */
const INPUTS = '#5a1e1e';
const EXTRA = '#1e4a2a';

const BUILT_AT = referenceBuiltAt('one-test');

/** The arranged document cut to TV kijken, Inputs and Extra in their colours. */
function coloured(): Recipe {

  const cut = referenceCutTo(sharedDocument('one-arranged') as Recipe, ['TV kijken']);
  const devices = cut.devices.map((device) => (device.name !== 'Denon' || device.subscreens === undefined ? device : {
    ...device,
    subscreens: device.subscreens.map((one) => (one.name === 'Inputs' ? { ...one, colour: INPUTS } : one)),
  }));
  const activities = cut.activities.map((activity) => (activity.subscreens === undefined ? activity : {
    ...activity,
    subscreens: activity.subscreens.map((one) => (one.name === 'Extra' ? { ...one, colour: EXTRA } : one)),
  }));

  return { ...cut, devices, activities };

}

let builtOnce: Container | undefined;

const built = (): Container => (builtOnce ??= parse(builtConfiguration(coloured(), { builtAt: BUILT_AT }).bytes));

/** Per mode titled `title`, what its first page's chrome fills the whole screen with, and each pad's picture. */
function screenOf(c: Container, title: string): { fills: number[]; pads: number[] } {

  const strings = screenStrings(c);

  for (const mode of modeRecords(c) ?? []) {
    const page = mode?.pages[0];
    if (page === undefined) continue;
    const chrome = (screenProgram(c, page.program) ?? []).find((one) => one.opcode === SCREEN_CALL)?.targets[0];
    if (chrome === undefined) continue;
    if (!strings.some((one) => one.program === chrome && one.x === 6 && one.y === 4 && one.text === title)) continue;

    const fills = (screenProgram(c, chrome) ?? [])
      .filter((one) => one.opcode === SCREEN_FILL && one.operands[2] === 176 && one.operands[3] === 220)
      .map((one) => ((one.operands[4] as number) << 8) | (one.operands[5] as number));
    const slots = new Set(DEVICE_PAGE_SLOTS.map(([x, y]) => `${x},${y}`));
    const pads = [...reachablePrograms(c, [page.program]).values()]
      .flat()
      .filter((one) => one.opcode === SCREEN_DRAW_IMAGE && slots.has(`${one.operands[0]},${one.operands[1]}`))
      .map((one) => (one.operands[2] as number) | ((one.operands[3] as number) << 8) | ((one.operands[4] as number) << 16));

    return { fills, pads };
  }

  throw new Error(`no screen titled ${title}`);

}

/** The address of the picture holding `bytes` in the bank. */
function addressOf(c: Container, bytes: Uint8Array): number | undefined {
  return picturesByContent(c).get(contentKey(bytes))?.[0];
}

test('a document stating a subscreen\'s colour, on a device\'s page and on an activity\'s, is listed nothing by the check and built', () => {

  assert.deepEqual(recipe.check(recipe.open(coloured())).filter((one) => one.severity === 'error'), []);
  assert.ok(built().blob.length > 0);

});

test('a subscreen stating a colour fills the screen with it and draws its pads in our box smoothed against it; one stating none is drawn on black as before', () => {

  const c = built();

  const inputs = screenOf(c, 'Inputs');
  assert.deepEqual(inputs.fills, [colour565(INPUTS)]);
  const devicePad = addressOf(c, activityPadBox(ONE_CHOICES.deviceBox, colour565(INPUTS)));
  assert.ok(devicePad !== undefined);
  assert.ok(inputs.pads.length > 0);
  assert.deepEqual(new Set(inputs.pads), new Set([devicePad]));

  const extra = screenOf(c, 'Extra');
  assert.deepEqual(extra.fills, [colour565(EXTRA)]);
  const activityPad = addressOf(c, activityPadBox(ONE_CHOICES.activityBox, colour565(EXTRA)));
  assert.ok(activityPad !== undefined);
  assert.deepEqual(new Set(extra.pads), new Set([activityPad]));

  // The control: Sound, a page of the receiver stating no colour, keeps the black and the box on black.
  const sound = screenOf(c, 'Sound');
  assert.deepEqual(sound.fills, [0x0000]);
  assert.deepEqual(new Set(sound.pads), new Set([addressOf(c, activityPadBox(ONE_CHOICES.deviceBox, 0x0000))]));

});
