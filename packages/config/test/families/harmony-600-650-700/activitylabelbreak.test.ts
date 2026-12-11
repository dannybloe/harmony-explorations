/**
 * **An activity's working screen breaks a command's name where the device's own page breaks it**, on the Harmony 600,
 * 650 and 700: at its spaces, and a name with no space at its first word boundary, `labelLines`, the one rule both pages
 * call.
 *
 * Logitech's compiles show it. The LG TV's `SmartMenu` is a catalogue name with no space, and on the activities'
 * working screens of 11 compiles of the Harmony 650 and 700 it is drawn `Smart` over `Menu`, in the same font and at
 * the same places as on the LG TV's own page; across the 21 compiles of the three models, 151 working screen items run
 * a list a device page also shows, and 150 carry the lines that page draws, the one other a label of another case,
 * `SubTitle` against `Subtitle`, on a Harmony 600. No compile of a Harmony 600 draws `SmartMenu` on a working screen,
 * so on the 600 the rule rests on the 650's and 700's compiles. A census of corner labels that reads each label
 * back with its two lines joined by a space counts `Smart Menu` as a label broken at a space and cannot tell the
 * two kinds apart. The SmartMenu name is the catalogue's, as the test
 * setup's reference document carries it for its LG TV, the device Logitech's compiles of that setup hold. The counts
 * are the census test's below.
 *
 * Held two ways: on each of those compiles an activity screen composed with `SmartMenu` in that corner draws it as the
 * compile does, line for line, font and place, where a name with no space drawn whole would be one line; and a document
 * showing the Plasma's `TeletextSubtitle` on an activity's screen builds on each model, the activity's item reading back
 * as the Plasma's page draws the same command, `Teletext` over `Subtitle`. The control: a name with no space and no
 * word boundary, too wide for every label font, is still refused, since an activity's screen never cuts a name.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ARCH14_FAMILY, LATER_650_FAMILY, require_, skipUnless, slow } from '@freeharmony-sdk/lab';
import '../../../src/support/resources.node.ts';
import {
  activities,
  buildFromRecipe,
  ComposeError,
  type Container,
  deviceListRows,
  parse,
  recipe,
  type Recipe,
} from '../../../src/node.ts';
import {
  ACTION_LIST_INDEX_OPCODE,
  caseQueued,
  characterMap,
  modeRecords,
  screenStrings,
  taggedList,
  valueMaps,
} from '../../../src/internal.ts';
import { composeActivityScreen, nextActivityValue } from '../../../src/build.ts';
import { activityKeyedRecords } from '../../../src/families/harmony-600-650-700/activityscreen.ts';
import { arch14Starts } from '../../../src/families/harmony-600-650-700/start.ts';
import { FOUR_SLOT_ITEMS, fourSlotCellAt } from '../../../src/families/harmony-600-650-700/geometry.ts';
import { fourSlotDrawsName, fourSlotScreenItems } from '../../../src/families/harmony-600-650-700/screenitems.ts';
import { sharedBuilt } from '../../references/shared.ts';

const FOLDER = fileURLToPath(new URL('../../references/', import.meta.url));
const BUILT_AT = '2026-11-18T09:00:00';

/** Every compile of the three models a census of their working screens reads. */
const ALL_HOSTS = [...ARCH14_FAMILY.full, ...LATER_650_FAMILY.full];

/** The compiles whose working screens draw the LG TV's SmartMenu, found by the first test below; none is a Harmony 600's. */
const SMART_MENU_HOSTS = [
  'h650_config_region', 'h650_panasonic_config', 'h700_28_config_region',
  'h650_power_hold_compile', 'h650_power_hold_compile_2', 'h700_power_hold_compile',
  'h700_power_hold_compile_2', 'h700_power_hold_compile_3', 'h700_power_hold_compile_4',
  'h650_assistant_off_config', 'h650_tilt_off_config',
];

/** One corner of a page: the list its key runs and its label's lines, each with its font and place. */
interface Corner {
  readonly cell: number;
  readonly list: number;
  readonly lines: readonly string[];
}

/** Every bound corner of every page of `mode`, its lines read in order from the top. */
function corners(c: Container, mode: number): Corner[] {
  const strings = screenStrings(c, characterMap(c));
  const found: Corner[] = [];
  for (const page of modeRecords(c)![mode]!.pages) {
    const entries = taggedList(c, page.list)?.entries ?? [];
    FOUR_SLOT_ITEMS.forEach((item, cell) => {
      const entry = entries.find((one) => (one.tag & 0x3f) === item.scan && one.opcode === ACTION_LIST_INDEX_OPCODE);
      if (entry === undefined) return;
      const lines = strings
        .filter((one) => one.program === page.program && one.y >= 20 && one.y <= 100 && fourSlotCellAt(one.x, one.y) === cell)
        .sort((a, b) => a.y - b.y)
        .map((one) => `${one.text} in font ${one.font} at ${one.x}, ${one.y}`);
      found.push({ cell, list: entry.operand, lines });
    });
  }

  return found;

}

/** The working screen modes of `c` by activity, through the working screen record's cases, the idle value's left out. */
function workingScreens(c: Container): Map<number, number> {
  const record = valueMaps(c)![activityKeyedRecords(c).working]!;
  const idle = arch14Starts(c).idle;

  return new Map(record.entries
    .filter((entry) => entry[0] !== idle)
    .map((entry) => [entry[0], caseQueued(c, entry[1])!.operand]));

}

test('on 11 compiles of the Harmony 650 and 700 an activity screen composed with SmartMenu draws it as the compile\'s own working screens do, Smart over Menu',
     skipUnless(...ALL_HOSTS), () => {
  // The population is found, not listed: every compile of the three models whose working screens draw an item whose
  // first line reads Smart, which are the eleven named above and no other.
  const drawing: string[] = [];
  for (const host of ALL_HOSTS) {
    const c = parse(require_(host));
    const theirs = [...workingScreens(c).values()]
      .flatMap((mode) => corners(c, mode))
      .find((one) => one.lines[0]?.startsWith('Smart in'));
    if (theirs === undefined) continue;
    drawing.push(host);

    // The command in the same corner of a composed activity's screen, the corners before it taken by other commands.
    const rows = [
      ...['Power', 'Menu', 'Home'].slice(0, theirs.cell).map((label) => ({ label, list: theirs.list })),
      { label: 'SmartMenu', list: theirs.list },
    ];
    const screen = composeActivityScreen(
      c,
      nextActivityValue(c),
      'Play Audio',
      rows,
    );
    const after = parse(screen.bytes);
    const ours = corners(after, screen.mode).find((one) => one.cell === theirs.cell);
    assert.equal(theirs.lines.length, 2, host);
    assert.deepEqual(ours?.lines, theirs.lines, host);
  }
  assert.deepEqual(drawing, SMART_MENU_HOSTS);
});

test('the census: on the 21 compiles 151 working screen items run a list a device page shows and 150 carry the lines that page draws, the other a Harmony 600\'s SubTitle against Subtitle',
     skipUnless(...ALL_HOSTS), () => {
  // Lines by text alone, top to bottom, as the device page and the working screen read them.
  const text = (corner: Corner): string => corner.lines.map((line) => line.split(' in font')[0]).join(' / ');
  let shown = 0;
  const differing: string[] = [];
  for (const host of ALL_HOSTS) {
    const c = parse(require_(host));
    // The lines each list is drawn under on the device pages, a list on two pages taking the later one's.
    const onDevicePage = new Map<number, string>();
    for (const row of deviceListRows(c)) {
      for (const corner of corners(c, row.mode)) onDevicePage.set(corner.list, text(corner));
    }
    for (const mode of workingScreens(c).values()) {
      for (const corner of corners(c, mode)) {
        const theirs = onDevicePage.get(corner.list);
        if (theirs === undefined) continue;
        shown += 1;
        if (theirs !== text(corner)) differing.push(`${host}: ${text(corner)} against ${theirs}`);
      }
    }
  }
  assert.equal(shown, 151);
  assert.deepEqual(differing, ['h600_config: SubTitle against Subtitle']);
});

/** A reference with `command` of the Plasma added to its first activity's screen, the Plasma used by it. */
function onFirstScreen(
  reference: string,
  command: string,
  extra: readonly string[] = [],
): Recipe {

  const json = JSON.parse(readFileSync(join(FOLDER, `${reference}.json`), 'utf8')) as Recipe;
  const first = json.activities[0]!;
  const uses = first.devices.some((one) => one.device === 'Plasma');

  return {
    ...json,
    // A made up command of the Plasma's sends the code of its first command, so the device can carry it.
    devices: json.devices.map((one) => {
      if (one.name !== 'Plasma' || extra.length === 0) return one;
      const definition = one.definition!;
      const keycode = definition.commands[0]!.keycode;
      const commands = [
        ...definition.commands,
        ...extra.map((name) => ({ name, keycode })),
      ];
      return {
        ...one,
        definition: { ...definition, commands },
      };
    }),
    activities: [
      {
        ...first,
        devices: uses ? first.devices : [...first.devices, { device: 'Plasma', roles: [] }],
        screen: [...(first.screen ?? []), { device: 'Plasma', command }],
      },
      ...json.activities.slice(1),
    ],
  };

}

/** TeletextSubtitle on the first activity's screen of `reference` built, and read back against the Plasma's page. */
function teletextSubtitle(reference: string): void {
  const built = buildFromRecipe(recipe.open(onFirstScreen(reference, 'TeletextSubtitle')), { builtAt: BUILT_AT });
  assert.equal(built.kind, 'configuration');
  teletextSubtitleRead(parse((built as { bytes: Uint8Array }).bytes), 'TV kijken', reference);
}

/** TeletextSubtitle on the screen of the activity `shownBy` of a configuration, read back against the Plasma's page. */
function teletextSubtitleRead(
  c: Container,
  shownBy: string,
  reference: string,
): void {

  // The Plasma's own page draws the command on two lines, Teletext over Subtitle.
  const plasma = deviceListRows(c).find((one) => one.label === 'Plasma')!.mode;
  const page = corners(c, plasma).find((one) => one.lines[0]?.startsWith('Teletext in') && one.lines[1]?.startsWith('Subtitle in'));
  assert.ok(page !== undefined, `${reference}: the Plasma's page draws Teletext over Subtitle`);

  // The first activity's working screen runs the same list under a label of the same two lines, read back as the
  // command's name as a device page lays it out.
  const first = workingScreens(c).get(activities(c).find((one) => one.name === shownBy)!.activity)!;
  const item = corners(c, first).find((one) => one.list === page.list);
  assert.deepEqual(item?.lines.map((line) => line.split(' in font')[0]), ['Teletext', 'Subtitle'], reference);
  const read = fourSlotScreenItems(c, first).find((one) => one.list === page.list)!;
  assert.equal(read.label, 'Teletext Subtitle', reference);
  assert.ok(fourSlotDrawsName(c, read, 'TeletextSubtitle'), reference);

}

/** The control: a name with no space and no word boundary, too wide for every label font, an activity's screen
 * cannot draw, since it never cuts one. Refused before anything is composed. */
function uncutRefused(reference: string): void {
  const uncut = onFirstScreen(reference, 'Supercalifragilistic', ['Supercalifragilistic']);
  assert.throws(() => buildFromRecipe(recipe.open(uncut), { builtAt: BUILT_AT }),
    (error: unknown) => error instanceof ComposeError && /Supercalifragilistic, whose label it cannot draw/.test(error.message), reference);
}

test('on the Harmony 650, TeletextSubtitle on an activity\'s screen reads back as Teletext over Subtitle, as the Plasma\'s page draws it', () => {
  // Read off the Harmony 650's shared document of arranged screens, `shared/h650-arranged.json`, whose Plasma kijken
  // shows the command among its entries.
  teletextSubtitleRead(parse(sharedBuilt('h650-arranged').bytes), 'Plasma kijken', 'h650-arranged');
  uncutRefused('h650-test');
});

test('built from the Harmony 700\'s reference, TeletextSubtitle on an activity\'s screen reads back as Teletext over Subtitle, as the Plasma\'s page draws it',
     slow(), () => {
  teletextSubtitle('h700-test-bright');
  uncutRefused('h700-test-bright');
});

test('built from the Harmony 600\'s reference, TeletextSubtitle on an activity\'s screen reads back as Teletext over Subtitle, as the Plasma\'s page draws it',
     slow(), () => {
  teletextSubtitle('h600-five');
  uncutRefused('h600-five');
});
