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
 * 4. **The status strip on a page in a colour of its own stands on that colour**: every program its mode runs for the
 *    strip, from its header handler, its chrome and the redraw timer it starts, paints no pixel in the background's
 *    black and draws the page's colour, where a page stating none runs the strip every screen runs, on black. Those
 *    are copies at later entries of base slot 11, which the finder of the strip does not take for the strip, and the
 *    sending mark's copy still answers the transmitter, `07 FFFA`, which the remote waits for after every change of
 *    its sending flag. Read off the built bytes, since the renderer does not draw the strip.
 * 5. **The words on the page are in an ink that reads there**: the title and the words above the keys keep their ink
 *    where it reads on the page's colour, the light blue title on both and "<Denon" on the red, and the orange words
 *    above the keys, at about 3.3 to 1 on the green and 4.2 on the red, below the 4.5 the family takes, are white,
 *    the light ink; read off the drawn page, where a page stating no colour keeps its orange.
 *
 * The document is the shared arranged document cut to TV kijken, which keeps the receiver and its three pages of the
 * person's own, Inputs with Tuner below it and Sound, and the activity's page Extra; two of them are given a colour.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import '../../../src/support/resources.node.ts';
import { parse, recipe, type Container, type Recipe } from '../../../src/node.ts';
import {
  archSlot, bitmapAt, bitmapPixels, bitmapReference, contentKey, modeRecords, reachablePrograms, renderPage, renderVariants,
  SCREEN_CALL, SCREEN_DRAW_IMAGE, SCREEN_FILL, SCREEN_QUEUE_INSTRUCTION, SCREEN_TABLE_SLOT, screenProgram, screenStrings,
  timers, type TextDrawn,
} from '../../../src/internal.ts';
import { oneClockHeaderEntries } from '../../../src/families/harmony-one/clockheader.ts';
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

/** The mode whose first page's chrome draws `title` as a page title. */
function modeTitled(c: Container, title: string): number {

  const strings = screenStrings(c);
  const mode = (modeRecords(c) ?? []).findIndex((record) => {
    const page = record?.pages[0];
    const chrome = page === undefined ? undefined : (screenProgram(c, page.program) ?? []).find((one) => one.opcode === SCREEN_CALL)?.targets[0];
    return strings.some((one) => one.program === chrome && one.x === 6 && one.y === 4 && one.text === title);
  });
  if (mode < 0) throw new Error(`no screen titled ${title}`);

  return mode;

}

/**
 * The strip a mode runs, read off its bytes: the base slot 11 entries its header handler's list, its chrome's queued
 * instructions and lists, and the redraw timer its entering handler starts run, with every colour those programs paint,
 * a picture's pixels and a fill's colour, and whether one of them queues the transmitter's answer `07 FFFA`.
 */
function stripOf(c: Container, title: string): { entries: Set<number>; colours: Set<number>; answers: boolean } {

  const record = (modeRecords(c) ?? [])[modeTitled(c, title)];
  const lists = c.actionLists() ?? [];
  const steps: { opcode: number; operand: number }[] = [];
  const run = (index: number): void => { steps.push(...(lists[index] ?? [])); };

  for (const entry of record?.entries ?? []) {
    if (entry.tag === 0x2d) run(entry.operand);
    if (entry.tag !== 0x06) continue;
    for (const one of lists[entry.operand] ?? []) {
      if (one.opcode === 0x1f && one.operand >> 8 === 0xeb) run(timers(c)?.records[one.operand & 0xff]?.instruction.operand as number);
    }
  }
  const chrome = (screenProgram(c, record?.pages[0]?.program as number) ?? []).find((one) => one.opcode === SCREEN_CALL)?.targets[0];
  for (const one of screenProgram(c, chrome as number) ?? []) {
    if (one.opcode !== SCREEN_QUEUE_INSTRUCTION) continue;
    const step = { operand: (one.operands[0] as number) | ((one.operands[1] as number) << 8), opcode: one.operands[2] as number };
    if (step.opcode === 0x7f) run(step.operand);
    else steps.push(step);
  }

  const entries = new Set(steps.filter((one) => one.opcode === 0x73).map((one) => one.operand & 0xff));
  const table = c.pointerArray(archSlot(c.architecture as number, SCREEN_TABLE_SLOT)) ?? [];
  const colours = new Set<number>();
  let answers = false;
  for (const [, program] of reachablePrograms(c, [...entries].map((entry) => table[entry] as number))) {
    for (const one of program) {
      if (one.opcode === SCREEN_FILL) colours.add(((one.operands[4] as number) << 8) | (one.operands[5] as number));
      if (one.opcode === SCREEN_QUEUE_INSTRUCTION && one.operands[2] === 0x07 && one.operands[0] === 0xfa && one.operands[1] === 0xff) answers = true;
      if (one.opcode !== SCREEN_DRAW_IMAGE) continue;
      const picture = bitmapAt(c, bitmapReference(one) as number);
      for (const row of picture === undefined ? [] : bitmapPixels(c, picture) ?? []) for (const pixel of row) if (pixel !== undefined) colours.add(pixel);
    }
  }

  return { entries, colours, answers };

}

test('the status strip on a page in a colour of its own is drawn on that colour, by copies the finder of the strip does not take for it', () => {

  const c = built();
  const own = new Set(oneClockHeaderEntries(c).entries);
  assert.deepEqual([...own].sort((a, b) => a - b), [0, 1, 2, 3]);

  for (const [title, colour] of [['Extra', EXTRA], ['Inputs', INPUTS]] as const) {
    const strip = stripOf(c, title);
    // The gauge, the clock and the sending mark from the header, the clock and the charging gauge from the timer.
    assert.equal(strip.entries.size, 4, title);
    assert.ok([...strip.entries].every((entry) => !own.has(entry)), title);
    assert.ok(strip.colours.has(colour565(colour)), title);
    assert.ok(!strip.colours.has(0x0000), title);
    assert.ok(strip.answers, title);
  }

  // The two colours, two strips.
  assert.equal(new Set([...stripOf(c, 'Extra').entries, ...stripOf(c, 'Inputs').entries]).size, 8);

  // The control: Sound states no colour and runs the strip every screen runs, on black.
  const sound = stripOf(c, 'Sound');
  assert.deepEqual(sound.entries, own);
  assert.ok(sound.colours.has(0x0000));
  assert.ok(sound.answers);

});

/** The title and the two words above the keys, the lowest a page draws: the colours each one's box holds once drawn. */
function wordsOn(c: Container, title: string): { title: Set<number>; left: Set<number>; right: Set<number> } {

  const page = (modeRecords(c) ?? [])[modeTitled(c, title)]?.pages[0];
  if (page === undefined) throw new Error(`${title} has no page`);
  const raster = renderPage(c, page)?.raster;
  if (raster === undefined) throw new Error(`${title} does not draw`);

  const texts: TextDrawn[] = [];
  renderVariants(c, page.program, 1, (text) => { if (!text.covered) texts.push(text); });
  const coloursIn = (text: TextDrawn | undefined): Set<number> => {
    if (text === undefined) throw new Error(`a word ${title} draws is missing`);
    const out = new Set<number>();
    for (let y = text.y; y < text.y + text.height; y += 1) {
      for (let x = text.x; x < text.x + text.width; x += 1) out.add(raster.pixels[y * raster.width + x] as number);
    }
    return out;
  };
  const lowest = Math.max(...texts.map((one) => one.y));
  const below = texts.filter((one) => one.y === lowest);

  return {
    title: coloursIn(texts.find((one) => one.x === 6 && one.y === 4)),
    left: coloursIn(below.find((one) => one.x < 88)),
    right: coloursIn(below.find((one) => one.x >= 88)),
  };

}

test('the title and the words above the keys keep their ink where it reads on the page\'s colour and are white where it does not', () => {

  const c = built();
  const white = colour565('#ffffff');
  const blue = colour565('#94e7f7');
  const orange = colour565('#de7918');

  const extra = wordsOn(c, 'Extra');
  assert.ok(extra.title.has(blue));
  for (const one of [extra.left, extra.right]) {
    assert.ok(one.has(white));
    assert.ok(!one.has(orange));
  }

  const inputs = wordsOn(c, 'Inputs');
  assert.ok(inputs.title.has(blue));
  assert.ok(inputs.left.has(blue));
  assert.ok(inputs.right.has(white));
  assert.ok(!inputs.right.has(orange));

  // The control: Sound, on black, keeps its orange.
  const sound = wordsOn(c, 'Sound');
  assert.ok(sound.right.has(orange));
  assert.ok(!sound.right.has(white));

});
