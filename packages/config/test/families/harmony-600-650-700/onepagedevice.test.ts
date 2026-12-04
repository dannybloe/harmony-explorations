/**
 * **A setup whose every device's own screen fits one page builds** on the Harmony 600, 650, 665 and 700.
 *
 * **What failed.** The build reads the fonts a device page draws its title, its page counter and its labels in off a
 * device page the configuration already holds, `fourSlotTemplate`, and it recognised only a page that draws a counter.
 * A device whose screen holds four entries or fewer has one page, and a page of ours draws no counter where there is
 * one page, so a setup whose only devices were such had no page of that shape, and every build of it stopped with "no
 * device mode page has the shape its fonts are read from". Measured on the empty setup of each of the four models
 * given one device: a screen of one to four entries stopped, five built. A device made of learned codes meets it
 * first, since its screen holds only what no hard key takes, often its power command alone.
 *
 * **What a one page device page is**, read off the build here: the picture and the chrome every device page opens
 * with, the title's font select and the title, the labels' font select and the labels, then the bottom word. The
 * lookup now takes the fonts off such a page where no page draws a counter, and the counter's font is then the
 * title's, as on every page of ours and as the fonts described for a configuration with no device page give it. A
 * page with a counter is still read first wherever one is held, since only it says which font a counter is drawn in.
 *
 * **The control**: the same device given four inputs, so its screen holds five entries on two pages and its first page
 * draws a counter, which the lookup reads where it is held: its title's and its labels' font selects, at the places
 * the counted rule reads, name the same two fonts as the places the new rule reads on a page with no counter.
 *
 * **Which architectures**: architecture 14, the Harmony 600, 650, 665 and 700; the 650 runs every day and the other
 * three in the slow tier. The Harmony One's family reads its pages otherwise and built these setups already.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';

import '../../../src/support/resources.node.ts';
import { buildFromRecipe, parse, recipe, type Container, type Recipe } from '../../../src/node.ts';
import { deviceListRows } from '../../../src/inventory/inventory.ts';
import { modeRecords } from '../../../src/container/sections.ts';
import { SCREEN_SELECT_FONT, type ScreenInstruction, screenProgram } from '../../../src/screens/screen.ts';

const REFERENCES = new URL('../../references/', import.meta.url);
const ACCOUNT = JSON.parse(readFileSync(new URL('john-doe-account.json', REFERENCES), 'utf8')) as never;

/** A code of its own for each command, a header and four cells, the second cell longer for each later command. */
function codeOf(k: number) {

  return recipe.codeOfCapture({
    carrierHz: 38000,
    durations: [9000, 4500, 560, 560 + 120 * (k + 1), 560, 1690, 560],
    cutInAFlash: false,
  });

}

/**
 * The model's empty setup given one television of learned codes: its power toggle and its Mute, which a hard key
 * takes, so its screen holds the power toggle alone; and with `inputs`, a command per input besides, each on the screen.
 */
function setupWith(reference: string, inputs: readonly string[]): Recipe {

  const names = ['Power Toggle', 'Mute', ...inputs.map((name) => `Input${name}`)];
  const device = recipe.learnedDevice({
    name: 'Old TV',
    manufacturer: 'Acme',
    model: 'X1',
    type: 1,
    power: 'toggle',
    ...(inputs.length === 0 ? {} : { inputs: { way: 'discrete' as const, names: inputs } }),
    commands: Object.fromEntries(names.map((name, k) => [name, codeOf(k)])),
  });
  const empty = recipe.open(JSON.parse(readFileSync(new URL(`${reference}.json`, REFERENCES), 'utf8')));

  return recipe.addDevice(empty, device).document;

}

function built(document: Recipe): Container {

  const made = buildFromRecipe(document, {
    builtAt: '2026-12-04T12:00:00',
    account: ACCOUNT,
    record: true,
  });

  assert.equal(made.kind, 'configuration');

  return parse((made as { bytes: Uint8Array }).bytes);

}

/** The program of each page of the one device's mode, in order. */
function devicePages(c: Container): ScreenInstruction[][] {

  const [row] = deviceListRows(c);

  assert.ok(row !== undefined);

  return (modeRecords(c)?.[row.mode]?.pages ?? []).map((page) => screenProgram(c, page.program) ?? []);

}

/** Whether a page draws no counter: its labels' font select straight after the title's font select and the title. */
const uncounted = (page: readonly ScreenInstruction[]): boolean => page[3]?.opcode === SCREEN_SELECT_FONT && page[5]?.opcode === SCREEN_SELECT_FONT;

const MODELS = [
  { name: 'Harmony 650', reference: 'h650-empty', daily: true },
  { name: 'Harmony 600', reference: 'h600-empty', daily: false },
  { name: 'Harmony 665', reference: 'h665-empty', daily: false },
  { name: 'Harmony 700', reference: 'h700-empty', daily: false },
];

for (const model of MODELS) {
  test(`${model.name}: the empty setup given one device whose screen fits one page builds, its one page drawing no counter`, model.daily ? {} : slow(), () => {

    const pages = devicePages(built(setupWith(model.reference, [])));

    assert.equal(pages.length, 1);
    assert.ok(uncounted(pages[0]!), 'the one page draws no counter');

  });
}

test('Harmony 650: one to four entries on the device\'s screen all build on one page', () => {

  const counts = [[], ['HDMI1'], ['HDMI1', 'HDMI2'], ['HDMI1', 'HDMI2', 'HDMI3']].map((inputs) => devicePages(built(setupWith('h650-empty', inputs))).length);

  assert.deepEqual(counts, [1, 1, 1, 1]);

});

/** The fonts the first page of the device given four inputs draws its title and its labels in, read where a counted page holds them. */
function countedFonts(): unknown[] {

  const pages = devicePages(built(setupWith('h650-empty', ['HDMI1', 'HDMI2', 'HDMI3', 'HDMI4'])));

  assert.equal(pages.length, 2);
  assert.equal(uncounted(pages[0]!), false, 'the first page draws a counter');
  assert.equal(pages[0]![8]!.opcode, SCREEN_SELECT_FONT);

  return [pages[0]![3]!.operands[0], pages[0]![8]!.operands[0]];

}

test('Harmony 650: a page with no counter draws its title in the font its fourth instruction selects and its labels in the sixth\'s, where the lookup reads them, the two fonts a counted page draws in', () => {

  const [page] = devicePages(built(setupWith('h650-empty', [])));

  assert.ok(uncounted(page!));

  const fonts = [page![3]!.operands[0], page![5]!.operands[0]];

  assert.deepEqual(fonts, countedFonts());
  assert.notEqual(fonts[0], fonts[1], 'two fonts, so reading one place for the other would show');

});
