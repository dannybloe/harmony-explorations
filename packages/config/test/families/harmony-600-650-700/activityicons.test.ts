/**
 * **An activity's own icon in front of its name in the list of activities on the Harmony 600, 650, 665 and 700**,
 * `RecipeActivity.icon`, `withActivityMenuIcons`.
 *
 * **What is claimed.**
 *
 * 1. **A document stating an activity's icon builds it, on each of the four models.** Read off the built file: on the
 *    activity menu, the row of each activity stating one draws a picture in front of its label, `ACTIVITY_ICON_SIZE`
 *    square, `ACTIVITY_ICON_GAP` pixels before the name, the two centred together as the name alone is; the picture is
 *    the page's background under it with the icon blended in the colour of the name's letters, the very bytes drawn
 *    again here from the built background. An activity stating none keeps its row as it was, its name centred alone.
 * 2. **The check and the build agree**: an icon the set has is listed by nothing on the four models and built; one
 *    it lacks is listed as an unknown icon and the build refuses it.
 *
 * **What is not claimed.** What the remote shows: nothing here has been written to a unit. Each model's test setup cut to
 * two activities, one stating an icon.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { slow } from '@freeharmony-sdk/lab';

import '../../../src/support/resources.node.ts';
import { buildFromRecipe, parse, type Container, type Recipe } from '../../../src/node.ts';
import {
  activityNames,
  bitmapAt,
  bitmapReference,
  encodeBitmap,
  fontSets,
  glyphOf,
  modeRecords,
  SCREEN_DRAW_IMAGE,
  SCREEN_SELECT_FONT,
  SCREEN_TEXT_AT,
  SCREEN_TEXT_INLINE,
  type ScreenInstruction,
  screenProgram,
} from '../../../src/internal.ts';
import { bitmapPixels } from '../../../src/screens/render.ts';
import { iconOverRows } from '../../../src/drawing/pictures.ts';
import { textWidth } from '../../../src/shared/spelling.ts';
import { ACTIVITY_ICON_GAP, ACTIVITY_ICON_SIZE } from '../../../src/families/harmony-600-650-700/activityicons.ts';
import { fourSlotActivityMenu } from '../../../src/families/harmony-600-650-700/chrome.ts';
import * as recipe from '../../../src/recipe/toolkit.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuiltAt, referenceCutTo, referenceDocument } from '../../references/shared.ts';

type Json = Record<string, any>;

/** Each model's test setup. */
/** Each model's test setup. */
const REFERENCES = ['h600-five', 'h650-test', 'h665-test', 'h700-test-bright'] as const;

/** The activity stating an icon, the icon, and the one beside it stating none. */
const WITH = 'Film kijken';
const ICON = 'movie-open';
const WITHOUT = 'TV kijken';

/** The screen's width, which a row centres its name across. */
const SCREEN = 128;

/** `reference` cut to the two activities, `WITH` stating `icon`. */
function document(reference: string, icon = ICON): Json {

  const json = structuredClone(referenceCutTo(referenceDocument(reference) as Recipe, [WITHOUT, WITH])) as Json;
  (json.activities as Json[]).find((one) => one.name === WITH)!.icon = icon;

  return json;

}

/** The activity menu's first page's program. */
function menuProgram(c: Container): ScreenInstruction[] {

  const records = modeRecords(c) ?? [];
  const menu = fourSlotActivityMenu(c);
  assert.ok(menu !== undefined, 'the configuration holds the activity menu');

  return screenProgram(c, records[menu]!.pages[0]!.program) ?? [];

}

/** The width a label draws, in the font selected before it. */
function labelWidth(c: Container, program: readonly ScreenInstruction[], label: ScreenInstruction): number {

  const font = program.slice(0, program.indexOf(label)).filter((one) => one.opcode === SCREEN_SELECT_FONT).at(-1)!.operands[0]!;

  return textWidth(c, fontSets(c)![font]!, [...(label.glyphs ?? [])]);

}

test('an activity stating its icon draws it in front of its name on the activity menu, the two centred together, on the Harmony 600, 650, 665 and 700', slow(), () => {

  for (const reference of REFERENCES) {

    const c = parse(builtConfiguration(document(reference), { builtAt: referenceBuiltAt(reference), record: false }).bytes);
    const program = menuProgram(c);
    const labels = program.filter((one) => one.opcode === SCREEN_TEXT_INLINE || one.opcode === SCREEN_TEXT_AT);
    const named = new Map(activityNames(c).map((one) => [one.name, one]));
    assert.ok(named.has(WITH) && named.has(WITHOUT), reference);

    // The rows' labels, at y 35 and 79, each the name drawn inline.
    const rows = labels.filter((one) => one.operands[1] === 35 || one.operands[1] === 79);
    assert.equal(rows.length, 2, reference);
    const draws = program.filter((one) => one.opcode === SCREEN_DRAW_IMAGE && !(one.operands[0] === 0 && one.operands[1] === 0));
    assert.equal(draws.length, 1, `${reference}: one icon, for the one activity stating it`);
    const draw = draws[0]!;
    const label = program[program.indexOf(draw) + 1]!;
    assert.ok(rows.includes(label), `${reference}: the icon is drawn just before a row's label`);
    const other = rows.find((one) => one !== label)!;

    // The icon and the name centred together; the other name centred alone.
    const width = labelWidth(c, program, label);
    const x = Math.floor((SCREEN - (ACTIVITY_ICON_SIZE + ACTIVITY_ICON_GAP + width)) / 2);
    assert.deepEqual([draw.operands[0], label.operands[0]], [x, x + ACTIVITY_ICON_SIZE + ACTIVITY_ICON_GAP], reference);
    assert.equal(other.operands[0], Math.floor((SCREEN - labelWidth(c, program, other)) / 2), reference);

    // The picture: the background under it with the icon blended in the letters' white, drawn again here.
    const background = program.find((one) => one.opcode === SCREEN_DRAW_IMAGE && one.operands[0] === 0 && one.operands[1] === 0)!;
    const pixels = bitmapPixels(c, bitmapAt(c, bitmapReference(background)!)!)!;
    const [iconX, iconY] = [draw.operands[0]!, draw.operands[1]!];
    const under = Array.from({ length: ACTIVITY_ICON_SIZE }, (_, y) => Array.from(
      { length: ACTIVITY_ICON_SIZE },
      (__, k) => pixels[iconY + y]![iconX + k],
    ));
    const font = program.slice(0, program.indexOf(label)).filter((one) => one.opcode === SCREEN_SELECT_FONT).at(-1)!.operands[0]!;
    const set = fontSets(c)![font]!;
    assert.equal(iconY, label.operands[1]! + Math.floor((set.height - ACTIVITY_ICON_SIZE) / 2), reference);
    const inks = new Set([...(label.glyphs ?? [])].flatMap((code) => glyphOf(c, set, code)!.rows.flat().filter((one) => one !== undefined)));
    assert.ok(inks.has(0xffff), `${reference}: the name's letters are white`);
    const expected = encodeBitmap(iconOverRows(under, 0, 0, ACTIVITY_ICON_SIZE, ACTIVITY_ICON_SIZE, ICON, ACTIVITY_ICON_SIZE, 0xffff));
    const at = c.blobOffsetOf(bitmapReference(draw)!)!;
    assert.deepEqual(c.blob.subarray(at, at + expected.length), expected, reference);

  }

});

test('the check lists nothing of an icon the set has and the build draws it; an icon the set lacks is listed and refused', slow(), () => {

  const listed = (json: Json) => recipe
    .check(recipe.open(json as Recipe))
    .filter((one) => one.severity === 'error')
    .map((one) => one.code);

  for (const reference of REFERENCES) {
    assert.deepEqual(listed(document(reference)), [], reference);
  }

  const reference = 'h700-test-bright';
  const missing = document(reference, 'no-such-icon-at-all');
  assert.deepEqual(listed(missing), ['unknown-icon']);
  assert.throws(() => buildFromRecipe(missing, { builtAt: referenceBuiltAt(reference), record: false }), /no-such-icon-at-all/);

});
