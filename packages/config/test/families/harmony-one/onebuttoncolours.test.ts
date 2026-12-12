/**
 * **On a Harmony One each button can have a colour of its own**: an activity's row on the activity menu, a device's
 * row on the device lists, and an entry's box on a screen and on a page of the person's own, read back off the built
 * file.
 *
 * **What a row and a pad point at, which decides how this is built.** Every row and every pad is one draw instruction
 * naming a picture by its address, and the look points all those of one kind at one picture of ours: one row box for
 * every activity, one for every device, one pad box per kind. So a button of its own colour is one more picture, its
 * box in that colour, and the draw pointed at it: three address bytes, no program moved. A row's icon is drawn over the
 * box's slice, so it is one more picture per colour too.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **The check and the build agree**: a document stating the three is listed nothing by the check and built; the
 *    same statements on a Harmony 650, whose entries are labels on one background picture, are not built by the check
 *    and the build alike.
 * 2. **Each stated button is drawn as our box in its colour, keeping its kind's rim**: the activity's row, the
 *    television's row on every device list, the receiver's Mute, the box's DVR on the activity's screen, an input on a
 *    page of the receiver's own and a mode on the activity's page.
 * 3. **The buttons stating none keep their kind's one colour**, the receiver's row and the box's Teletext, which is the
 *    control for each reading above.
 * 4. **A light colour takes the dark ink**: the words on DVR's gold and the input's light grey are drawn in another set
 *    than the white words beside them.
 *
 * The document is the shared arranged document cut to TV kijken, with six buttons given a colour.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import '../../../src/support/resources.node.ts';
import { NotBuiltError, buildFromRecipe, parse, recipe, type Container, type Recipe } from '../../../src/node.ts';
import { contentKey, SCREEN_DRAW_IMAGE, screenProgram, screenStrings, type ScreenString } from '../../../src/internal.ts';
import { picturesByContent } from '../../../src/build.ts';
import { ONE_CHOICES } from '../../../src/families/harmony-one/choices.ts';
import { activityPadBox, activityRowBox } from '../../../src/families/harmony-one/activitypictures.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuiltAt, referenceCutTo, referenceDocument, sharedDocument } from '../../references/shared.ts';

type Json = any;

const COLOURS = {
  activity: '#7a2e8a',
  television: '#a0522d',
  mute: '#1f3f8f',
  dvr: '#d9a400',
  input: '#e0e0e0',
  mode: '#8b1a1a',
} as const;

const BUILT_AT = referenceBuiltAt('one-test');

/** The arranged document cut to TV kijken, the six buttons in their colours. */
function coloured(): Json {

  const document: Json = referenceCutTo(sharedDocument('one-arranged') as Recipe, ['TV kijken']);
  const tv = document.activities[0];
  tv.colour = COLOURS.activity;
  tv.screen = tv.screen.map((one: Json) => (one.command === 'DVR' ? { ...one, colour: COLOURS.dvr } : one));
  tv.subscreens[0].screen[0] = { ...tv.subscreens[0].screen[0], colour: COLOURS.mode };
  for (const device of document.devices) {
    if (device.name === 'LG TV') device.colour = COLOURS.television;
    if (device.name !== 'Denon') continue;
    device.screen = device.screen.map((one: Json) => (one.command === 'Mute' ? { ...one, colour: COLOURS.mute } : one));
    const inputs = device.subscreens.find((one: Json) => one.name === 'Inputs');
    inputs.screen = inputs.screen.map((one: Json) => (one.command === 'InputGame1' ? { ...one, colour: COLOURS.input } : one));
  }

  return JSON.parse(JSON.stringify(document));

}

let builtOnce: Container | undefined;

const built = (): Container => (builtOnce ??= parse(builtConfiguration(coloured(), { builtAt: BUILT_AT }).bytes));

/** The address of the picture holding `bytes` in the bank. */
function addressOf(c: Container, bytes: Uint8Array): number {

  const found = picturesByContent(c).get(contentKey(bytes))?.[0];
  assert.ok(found !== undefined, 'a picture this test expects is not in the bank');

  return found;

}

/**
 * Every picture a text drawn as `text` stands on, a row's name where `width` is a row's, at x 63, and a pad's label
 * otherwise: the draw of its program whose box of `width` by 50 holds the text.
 */
function underTexts(c: Container, text: string, width: number): number[] {

  const strings = screenStrings(c).filter((one: ScreenString) => one.text === text && (width !== 164 || one.x === 63));
  assert.ok(strings.length > 0, `nothing draws ${text}`);

  return strings.map((one) => {
    const draw = (screenProgram(c, one.program) ?? []).find((step) => step.opcode === SCREEN_DRAW_IMAGE
      && (step.operands[0] as number) <= one.x && one.x < (step.operands[0] as number) + width
      && (step.operands[1] as number) <= one.y && one.y < (step.operands[1] as number) + 50);
    assert.ok(draw !== undefined, `no picture under ${text}`);
    return (draw.operands[2] as number) | ((draw.operands[3] as number) << 8) | ((draw.operands[4] as number) << 16);
  });

}

/** A kind's box in `fill`, keeping the kind's rim. */
const box = (kind: { readonly rim: string }, fill: string) => ({ fill, rim: kind.rim });

test('a document stating the buttons\' colours is listed nothing by the check and built; on a Harmony 650 they are not built by the check and the build alike', () => {

  assert.deepEqual(recipe.check(recipe.open(coloured())).filter((one) => one.severity === 'error'), []);
  assert.ok(built().blob.length > 0);

  const h650: Json = referenceCutTo(referenceDocument('h650-test') as Recipe, ['TV kijken']);
  h650.activities[0].colour = COLOURS.activity;
  h650.devices[0].colour = COLOURS.television;
  const said = recipe.check(recipe.open(h650)).filter((one) => one.severity === 'error');
  assert.deepEqual(said.map((one) => one.code), ['not-built', 'not-built']);
  assert.throws(() => buildFromRecipe(h650, { builtAt: BUILT_AT }), NotBuiltError);

});

test('each stated button is our box in its colour with its kind\'s rim, and the buttons stating none keep their kind\'s', () => {

  const c = built();
  const { activityBox, deviceBox } = ONE_CHOICES;

  // The rows, on the activity menu and on every device list, are drawn on black.
  assert.deepEqual(underTexts(c, 'TV kijken', 164), [addressOf(c, activityRowBox(box(activityBox, COLOURS.activity), 0))]);
  assert.deepEqual(new Set(underTexts(c, 'LG TV', 164)), new Set([addressOf(c, activityRowBox(box(deviceBox, COLOURS.television), 0))]));
  assert.deepEqual(new Set(underTexts(c, 'Denon', 164)), new Set([addressOf(c, activityRowBox(deviceBox, 0))]));

  // The pads.
  assert.deepEqual(underTexts(c, 'Mute', 81), [addressOf(c, activityPadBox(box(deviceBox, COLOURS.mute), 0))]);
  // The box's own page draws DVR and Teletext too, in the device's box: the activity's screen's alone are stated.
  assert.deepEqual(new Set(underTexts(c, 'DVR', 81)), new Set([addressOf(c, activityPadBox(box(activityBox, COLOURS.dvr), 0)), addressOf(c, activityPadBox(deviceBox, 0))]));
  assert.deepEqual(underTexts(c, 'InputGame1', 81), [addressOf(c, activityPadBox(box(deviceBox, COLOURS.input), 0))]);
  // The receiver's page Sound draws ModeMovie too, stating no colour.
  assert.deepEqual(new Set(underTexts(c, 'ModeMovie', 81)), new Set([addressOf(c, activityPadBox(box(activityBox, COLOURS.mode), 0)), addressOf(c, activityPadBox(deviceBox, 0))]));
  assert.deepEqual(new Set(underTexts(c, 'Teletext', 81)), new Set([addressOf(c, activityPadBox(activityBox, 0)), addressOf(c, activityPadBox(deviceBox, 0))]));

});

test('a light colour takes the dark ink: its words are drawn in another set than the white words beside them', () => {

  const fontOf = (text: string): number[] => screenStrings(built()).filter((one) => one.text === text).map((one) => one.font);

  assert.equal(new Set([...fontOf('DVR'), ...fontOf('Teletext')]).size, 3);
  assert.notDeepEqual(fontOf('InputGame1'), fontOf('InputCbl/Sat'));

});
