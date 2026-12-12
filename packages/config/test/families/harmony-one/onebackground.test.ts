/**
 * **A Harmony One document stating a background colour builds every screen on it**, read back off the built file.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **The check and the build agree**: the setting `BackgroundColour` is taken by the change and listed nothing by the
 *    check where it is a dark `#rrggbb`; a colour too light for the white text the screens draw, and a value that is no
 *    colour, are invalid to the change and the check and refused by the build in the same words.
 * 2. **Every whole screen fill is the colour**, as many as the build with no colour stated draws in black, and none in
 *    black is left: the background is one fill per draw, `OneChoices.backgroundFill`.
 * 3. **Every fixed picture of ours is drawn on the colour**, as many as the black build holds: the status strip's,
 *    the firmware screens', the power off help's and the settings buttons', whose paper is the background,
 *    `oneOurPictures` reading each by its rule with the colour.
 * 4. **The two font sets smoothed against the screen are smoothed against the colour**: the stated table built with
 *    the colour holds its two added sets lettered on it, where the table with none holds them on black.
 *
 * The document is the test setup cut to TV kijken, `referenceCutTo`; the claims are about the screens of the remote and
 * hold for any setup.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import '../../../src/support/resources.node.ts';
import { ComposeError, parse, recipe, type Container, type Recipe } from '../../../src/node.ts';
import { reachablePrograms, SCREEN_FILL } from '../../../src/internal.ts';
import { ONE_CHOICES, type OneChoices } from '../../../src/families/harmony-one/choices.ts';
import { colour565 } from '../../../src/families/harmony-one/activitypictures.ts';
import { oneOurPictures } from '../../../src/families/harmony-one/pictures.ts';
import { buildOneFontTable } from '../../../src/families/harmony-one/fontsets.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuiltAt, referenceCutTo, referenceDocument } from '../../references/shared.ts';

/** A dark purple, which white text reads on: a contrast with white of about 14 to 1. */
const PURPLE = '#2d1b4e';

const BUILT_AT = referenceBuiltAt('one-test');

/** The test setup cut to TV kijken, with the background `colour` stated where one is given. */
function documentWith(colour?: string): Recipe {

  const cut = referenceCutTo(referenceDocument('one-test') as Recipe, ['TV kijken']);

  return colour === undefined ? cut : { ...cut, settings: { ...cut.settings, BackgroundColour: colour } };

}

let purpleOnce: Container | undefined;
let blackOnce: Container | undefined;

const purple = (): Container => (purpleOnce ??= parse(builtConfiguration(documentWith(PURPLE), { builtAt: BUILT_AT }).bytes));
const black = (): Container => (blackOnce ??= parse(builtConfiguration(documentWith(), { builtAt: BUILT_AT }).bytes));

/** The fills of the whole screen each program draws, once per instruction, by colour, RGB565. */
function screenFills(c: Container): Map<number, number> {

  const out = new Map<number, number>();
  const seen = new Set<number>();

  for (const program of reachablePrograms(c).values()) {
    for (const one of program) {
      if (one.opcode !== SCREEN_FILL || seen.has(one.start)) continue;
      seen.add(one.start);
      const [x, y, width, height, high, low] = one.operands;
      if (x !== 0 || y !== 0 || width !== 176 || height !== 220) continue;
      const colour = ((high as number) << 8) | (low as number);
      out.set(colour, (out.get(colour) ?? 0) + 1);
    }
  }

  return out;

}

test('the change and the check take a dark background colour and refuse a light one and a value that is no colour, as the build refuses them', () => {

  const document = recipe.open(documentWith());
  assert.equal(recipe.setSetting(document, 'BackgroundColour', PURPLE).document.settings?.['BackgroundColour'], PURPLE);
  assert.deepEqual(recipe.check(recipe.open(documentWith(PURPLE))).filter((one) => one.severity === 'error'), []);

  for (const wrong of ['#ffff00', 'purple']) {
    assert.throws(() => recipe.setSetting(document, 'BackgroundColour', wrong), (error: Error & { reason?: string }) => error.reason === 'invalid', wrong);
    const said = recipe.check(recipe.open(documentWith(wrong))).filter((one) => one.severity === 'error');
    assert.deepEqual(said.map((one) => one.code), ['invalid'], wrong);
    assert.throws(() => builtConfiguration(documentWith(wrong), { builtAt: BUILT_AT }), (error: unknown) =>
      error instanceof ComposeError && error.message === said[0]?.message, wrong);
  }

});

test('every whole screen fill of the build is the colour stated, as many as the build with none draws in black', () => {

  const stated = screenFills(purple());
  const none = screenFills(black());

  assert.deepEqual([...none.keys()], [0x0000]);
  assert.ok((none.get(0x0000) ?? 0) > 0);
  assert.deepEqual([...stated.entries()], [[colour565(PURPLE), none.get(0x0000)]]);

});

test('every fixed picture of ours is drawn on the colour stated, as many as the build with none holds on black', () => {

  const choices: OneChoices = { ...ONE_CHOICES, background: PURPLE };
  const onColour = oneOurPictures(purple(), choices).map((one) => one.name).sort();
  const onBlack = oneOurPictures(black(), ONE_CHOICES).map((one) => one.name).sort();

  assert.ok(onBlack.length > 0);
  assert.deepEqual(onColour, onBlack);
  // The control: the pictures on the colour are not black ones read twice.
  assert.deepEqual(oneOurPictures(purple(), ONE_CHOICES), []);

});

test('the two font sets smoothed against the screen are smoothed against the colour stated', () => {

  const choices: OneChoices = { ...ONE_CHOICES, background: PURPLE };
  const table = buildOneFontTable(choices);
  const added = table.faces.slice(-2);

  assert.deepEqual(added.map((face) => face.background), [colour565(PURPLE), colour565(PURPLE)]);
  assert.deepEqual(buildOneFontTable(ONE_CHOICES).faces.slice(-2).map((face) => face.background), [0x0000, 0x0000]);

});
