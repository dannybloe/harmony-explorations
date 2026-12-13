/**
 * **A Harmony 600, 650, 665 or 700 document stating a background colour builds its screens on it**, read back off the
 * built file.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **The check and the build agree**: the setting `BackgroundColour` is taken by the change and listed nothing by the
 *    check where it is a dark `#rrggbb`; a colour too light for the white text the screens draw, and a value that is no
 *    colour, are invalid to the change and the check and refused by the build in the same words.
 * 2. **On the Harmony 650, 665 and 700 every state is drawn on the colour**: the device state's screens in the colour
 *    itself and the activity's and the idle state's a step of blue from it, `backgroundStateColours`, three colours
 *    since each state's look is found again by its own, read back off the built file, `ourStateColours`. **The setting
 *    wins over the state colours the choices state**: the same document without it draws those, which is the control.
 * 3. **On the Harmony 600 the one look is the colour**, every state on one fill, which its monochrome panel shows as a
 *    grey of its own.
 * 4. **Subscreens keep a look of their own on the colour**: a shared document whose subscreens draw shades of their
 *    state's colour builds with the background stated, each state still read back on it.
 *
 * The documents are each model's test setup cut to its first activity, `referenceCutTo`, and the Harmony 650's shared
 * document of arranged screens, `h650-arranged.json`, for its subscreens.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import '../../../src/support/resources.node.ts';
import { ComposeError, parse, recipe, type Recipe } from '../../../src/node.ts';
import { ourStateColours } from '../../../src/families/harmony-600-650-700/statelook.ts';
import { rgbTo565 } from '../../../src/screens/png.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuiltAt, referenceCutTo, referenceDocument, sharedDocument } from '../../references/shared.ts';

/** A dark purple, which white text reads on: a contrast with white of about 14 to 1. */
const PURPLE = '#2d1b4e';
const PURPLE_565 = rgbTo565(0x2d, 0x1b, 0x4e);

/** State colours a document's choices state, as the matrix's probe of the chosen colours states them. */
const STATED_STATES = {
  device: 0x4208,
  activity: 0x0010,
  idle: 0x4000,
};

/** The test setup of `reference` cut to its first activity, its state colours stated, with the background where given. */
function documentWith(reference: string, colour?: string): Recipe {

  const whole = referenceDocument(reference) as Recipe;
  const cut = referenceCutTo(whole, [whole.activities[0]!.name]);
  // The Harmony 600 draws one look and refuses state colours chosen apart, so its choices state none.
  const looked = /h600/.test(reference) ? cut : { ...cut, choices: { ...cut.choices, stateColours: STATED_STATES } };

  return colour === undefined ? looked : { ...looked, settings: { ...looked.settings, BackgroundColour: colour } };

}

/** The state colours read back off the build of `document` for `reference`. */
function statesOf(document: Recipe, reference: string): ReturnType<typeof ourStateColours> {
  return ourStateColours(parse(builtConfiguration(document, { builtAt: referenceBuiltAt(reference) }).bytes));
}

/** Whether `colour` is `PURPLE` but for its blue, a few of the blue channel's 32 steps away. */
function nearPurple(colour: number | undefined): boolean {
  return colour !== undefined && (colour & ~0x1f) === (PURPLE_565 & ~0x1f) && Math.abs((colour & 0x1f) - (PURPLE_565 & 0x1f)) <= 3;
}

test('the change and the check take a dark background colour and refuse a light one and a value that is no colour, as the build refuses them', () => {

  const reference = 'h650-test';
  const document = recipe.open(documentWith(reference));
  assert.equal(recipe.setSetting(document, 'BackgroundColour', PURPLE).document.settings?.['BackgroundColour'], PURPLE);
  assert.deepEqual(recipe.check(recipe.open(documentWith(reference, PURPLE))).filter((one) => one.severity === 'error'), []);

  for (const wrong of ['#ffff00', 'purple']) {
    assert.throws(() => recipe.setSetting(document, 'BackgroundColour', wrong), (error: Error & { reason?: string }) => error.reason === 'invalid', wrong);
    const said = recipe.check(recipe.open(documentWith(reference, wrong))).filter((one) => one.severity === 'error');
    assert.deepEqual(said.map((one) => one.code), ['invalid'], wrong);
    assert.throws(() => builtConfiguration(documentWith(reference, wrong), { builtAt: referenceBuiltAt(reference) }), (error: unknown) =>
      error instanceof ComposeError && error.message === said[0]?.message, wrong);
  }

});

test('on the Harmony 650, 665 and 700 every state is drawn on the colour stated, over the state colours the choices state', () => {

  // The control: without the setting the state colours the choices state are drawn.
  assert.deepEqual(statesOf(documentWith('h650-test'), 'h650-test'), STATED_STATES);

  for (const reference of ['h650-test', 'h665-test', 'h700-test-bright']) {

    const states = statesOf(documentWith(reference, PURPLE), reference);

    assert.equal(states.device, PURPLE_565, reference);
    assert.ok(nearPurple(states.activity) && nearPurple(states.idle), `${reference}: ${JSON.stringify(states)}`);
    assert.equal(new Set(Object.values(states)).size, 3, reference);

  }

});

test('on the Harmony 600 every state is drawn in the one look, on the colour stated', () => {

  const states = statesOf(documentWith('h600-five', PURPLE), 'h600-five');

  assert.deepEqual(states, { idle: PURPLE_565, device: PURPLE_565, activity: PURPLE_565 });

});

test('a document whose subscreens draw shades of their state builds on the colour stated, each state read back on it', () => {

  const shared = sharedDocument('h650-arranged') as Recipe;
  assert.ok([...shared.devices, ...shared.activities].some((one) => (one.subscreens ?? []).length > 0));

  const document = { ...shared, settings: { ...shared.settings, BackgroundColour: PURPLE } };
  const states = statesOf(document, 'h650-test');

  assert.equal(states.device, PURPLE_565);
  assert.ok(nearPurple(states.activity) && nearPurple(states.idle), JSON.stringify(states));

});
