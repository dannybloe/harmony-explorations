/**
 * **What the Harmony One's screen reader recognises in a pad's picture**, decision 53, `padLook`: a colour area behind a
 * word, named as the colour key of its hue, and one of the four symbols of a games console's pad, by its icon. The
 * takeover leans on it: what it recognises is stated in a document's entry where a build would draw it otherwise, and
 * what it does not becomes a text, `takenover.ts`.
 *
 * Asserted as a census over the nineteen Harmony One compiles in the lab, each compile's recognitions counted, so a
 * reading that finds one picture too many or too few anywhere fails, and a control that takes a symbol's strokes away.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { load, ONE_FAMILY, skipUnless } from '@freeharmony-sdk/lab';
import { type Container, activityScreens, deviceModeMaps, parse } from '../../../src/index.ts';
import { modeRecords } from '../../../src/internal.ts';
import { renderBackdrop } from '../../../src/screens/render.ts';
import { oneActivityScreenItems, oneScreenItems } from '../../../src/families/harmony-one/screenitems.ts';
import { padLook } from '../../../src/families/harmony-one/padlooks.ts';
import { DEVICE_PAGE_SLOTS } from '../../../src/families/harmony-one/menus.ts';
import { ONE_PAD_HEIGHT, ONE_PAD_WIDTH } from '../../../src/families/harmony-one/labels.ts';

const ONE_COMPILES = ONE_FAMILY.full;

const containerOf = (name: string): Container => parse(load(name) as Uint8Array);

test('decision 53: over the nineteen Harmony One compiles the reader finds a colour area under every colour word of two compiles\' working screens and the six symbols of one, and nothing on any device page', skipUnless(...ONE_COMPILES), () => {

  const found: Record<string, Record<string, number>> = {};

  for (const name of ONE_COMPILES) {
    const c = containerOf(name);
    const tally: Record<string, number> = {};
    const count = (where: string, item: { readonly label: string; readonly circle?: string | false; readonly icon?: string }) => {
      if (item.circle === false && item.icon === undefined) return;
      const key = `${where} ${item.label === '' ? '(no word)' : item.label} ${item.circle === false ? 'no circle' : item.circle} ${item.icon ?? 'no symbol'}`;
      tally[key] = (tally[key] ?? 0) + 1;
    };
    for (const { mode } of new Map(deviceModeMaps(c).map((one) => [one.mode, one])).values()) {
      for (const item of oneScreenItems(c, mode)) count('device', item);
    }
    for (const items of oneActivityScreenItems(c).values()) for (const item of items) count('activity', item);
    if (Object.keys(tally).length > 0) found[name] = tally;
  }

  assert.deepEqual(found, {
    one_config: {
      'activity (no word) no circle triangle-outline': 1,
      'activity (no word) no circle circle-outline': 2,
      'activity (no word) no circle square-outline': 1,
      'activity (no word) no circle close': 2,
      'activity Red red no symbol': 1,
      'activity Yellow yellow no symbol': 1,
      'activity Green green no symbol': 1,
      'activity Blue blue no symbol': 1,
    },
    one_config_unprogrammed: {
      'activity Red red no symbol': 1,
      'activity Green green no symbol': 1,
      'activity Yellow yellow no symbol': 1,
      'activity Blue blue no symbol': 1,
    },
  });

});

test('decision 53: a symbol pad of Logitech\'s with its strokes painted over in the plate\'s colour reads as no symbol, and the colour key\'s disc beside it keeps its colour', skipUnless('one_config'), () => {

  const c = containerOf('one_config');
  const records = modeRecords(c)!;
  const looks: string[] = [];
  const blanked: string[] = [];

  for (const mode of new Set(activityScreens(c)?.screens.values() ?? [])) {
    for (const page of records[mode]?.pages ?? []) {
      const backdrop = renderBackdrop(c, page.program)!;
      for (const [x, y] of DEVICE_PAGE_SLOTS) {
        const look = padLook(backdrop, x, y);
        if (look.icon === undefined && look.circle === false) continue;
        looks.push(`${look.circle} ${look.icon ?? '-'}`);
        // Every pixel inside the disc painted the colour of the disc's top, 11 pixels above the centre, which on a
        // plate is the plate's and on a coloured disc its gloss.
        const copy = { ...backdrop, pixels: Int32Array.from(backdrop.pixels) };
        const plate = copy.pixels[(y + 14) * copy.width + x + 40]!;
        for (let row = 0; row < ONE_PAD_HEIGHT; row += 1) {
          for (let column = 0; column < ONE_PAD_WIDTH; column += 1) {
            if (Math.hypot(column + 0.5 - 40.5, row + 0.5 - 25.5) < 12.5) copy.pixels[(y + row) * copy.width + x + column] = plate;
          }
        }
        const again = padLook(copy, x, y);
        blanked.push(`${again.circle} ${again.icon ?? '-'}`);
      }
    }
  }

  assert.deepEqual(looks.sort(), [
    'blue -', 'false circle-outline', 'false circle-outline', 'false close', 'false close', 'false square-outline',
    'false triangle-outline', 'green -', 'red -', 'yellow -',
  ]);
  assert.deepEqual(blanked.sort(), ['blue -', 'false -', 'false -', 'false -', 'false -', 'false -', 'false -', 'green -', 'red -', 'yellow -']);

});
