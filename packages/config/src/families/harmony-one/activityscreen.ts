/**
 * The Harmony One's activity screens, built rather than copied: the start up
 * screen an activity shows while it starts and the working screen it shows while it runs, with everything
 * the two need. The copying composer in `screens.ts` takes its frame from an existing activity, and the
 * configuration the One's first file is built on has none, so this builds both from what Logitech's compiles
 * were measured to hold: one grammar over the 64 activities of the Harmony One's
 * fifteen compiles in the lab, every byte fixed, the activity's own (its name, type, rows and their paging)
 * or the configuration's.
 *
 * **What the configuration supplies is read off it, never assumed**: its fonts by their faces, the full
 * screen background and the header work its device modes' chrome draws and queues, the timer and the
 * header list their handlers start, the screen lights' lists, the idle device list and the records keyed
 * by the activity. The rest is this module's, each with its measurement:
 *
 * * a start up screen's key map, `STARTUP_TAGS`: the press of 52 keys bound to a list that does nothing, and
 *   its three handlers, the header timer started and stopped and the header list;
 * * its hit page, one area over the screen and the two edges, and its program: the type's icon and two
 *   fixed lines under a chrome drawing "Starting" and the name;
 * * a working screen's key map, its three handlers and on a one page screen the two page turn keys bound
 *   to nothing; its handlers start the header timer and switch on light 7, and light 3 and 1 where it has
 *   several pages, and switch them off again;
 * * its hit page by how many pads the page has, its pages' lists binding the Devices key and the pads each
 *   to a list of its own that beeps first, and its pages' programs: "Devices", the pads in their boxes and
 *   their labels, and the page counter, under a chrome drawing the name and the page total.
 *
 * **Where ours departs from Logitech's, by choice**: Logitech gives each of the 52 keys of a start up screen
 * a list of its own, each the same three empty instructions, and each screen a timer and header lists of its
 * own with the same instructions as every other; ours shares one of each, which runs the same instructions.
 * It draws every text inline where Logitech's often points at a copy elsewhere. It draws no favourite
 * channels, which it has no input for, and not screen instruction 1, which Logitech's "Watch TV", "TV kijken",
 * "LG WebOS" and "Chromecast" activities carry over the whole screen and which is unread. The
 * activity's Devices key enters the idle device list, the one every device is on, where Logitech's enters a
 * list of the activity's own holding every device too, some first and the rest in the idle order.
 *
 * **A row may open a subscreen**: each subscreen is a mode after the working screen in the order `screensOfRows`
 * gives, of the working screen's shape and keys, titled with its own name, its left key below the screen clicking and
 * entering the screen above and drawn with `<` and that screen's name, "<Denon", and its own handlers lighting that key
 * as well, as Logitech's favourites page on the One is compiled, `reference/architectures/harmony-one/compiler.md`, "A
 * touch button that opens another screen". A pad opening one clicks and enters its mode, with nothing in between.
 */
import { u24 } from '../../support/bytes.ts';
import { Writer } from '../../container/emit.ts';
import { type FontSet, fontSets } from '../../screens/font.ts';
import { type Container, type Instruction, parse } from '../../container/gspm.ts';
import {
  activityBindings, caseQueued, compilerTagOrder, ENTER_MODE, handlerSetRoles, MAP_VALUE_OPCODE,
  SCREEN_ITEM_BEEP,
  SELECT_BINDING_SET, SELECT_BINDING_SET_MASK, stateVariables, ACTIVITY_STATE_NAME, idleActivityValue,
} from '../../inventory/inventory.ts';
import { fillBytes, picturesByContent, withBankPictures } from '../../drawing/pictures.ts';
import { bitmapPixels } from '../../screens/render.ts';
import {
  bitmapAt, bitmaps, SCREEN_CALL, SCREEN_DRAW_IMAGE, SCREEN_END, SCREEN_FILL, SCREEN_QUEUE_INSTRUCTION, SCREEN_RETURN,
  SCREEN_SELECT_FONT, SCREEN_TEXT_AT, SCREEN_TEXT_INLINE, screenProgram,
} from '../../screens/screen.ts';
import { contentKey } from '../../screens/screencategories.ts';
import {
  ACTION_LIST_INDEX_OPCODE, HANDLER_TAG_ENTER, handlerSets, modePages, modeRecords, modeTable, taggedList, taggedListBytes,
} from '../../container/sections.ts';
import { activityKeyedMaps } from '../../shared/activities.ts';
import { appendActionLists, ComposeError, restamped } from '../../shared/core.ts';
import { longestCut, noteCutName } from '../../shared/cutnames.ts';
import {
  activityMenuByRows, appendValueMapCase, caseProgram, type ComposeActivityScreenOptions, type ComposedActivityScreen,
  type ComposeScreenRow, type ScreenOfRows, type ScreenRowOf, screensOfRows,
} from '../../shared/menus.ts';
import { type HitPart, hitPageAreasOf } from './hitpages.ts';
import { appendMode, type ModeProgram } from '../../shared/modes.ts';
import { codesFor, textGlyphs, textWidth } from '../../shared/spelling.ts';
import type { TouchArea } from '../../container/tables.ts';
import { characterMap, decode } from '../../screens/text.ts';
import { valueMaps } from '../../container/valuemap.ts';
import type { WithChoices } from '../family.ts';
import {
  ACTIVITY_ROW_FACE, activityIconOf, activityPadBox, colour565, colourBehind, colourUnder, STARTUP_ICON_AT, STARTUP_ICON_SIZE,
  startupIcon,
} from './activitypictures.ts';
import { type ExtraFontSet, fontSetOn, measureSet } from '../../drawing/fonttable.ts';
import { ONE_ADDED_SETS } from './fontsets.ts';
import type { LetterInks } from '../../drawing/lettering.ts';
import { ONE_CHOICES, type OneChoices } from './choices.ts';
import { oneValueMapRoles, withOneScreenTable } from './caseprograms.ts';
import { ScreenRecordError } from '../../compose/screenrecords.ts';
import {
  BACK_WORD_WIDTH, fontOfFace, fontsOfFace, padFontOf, ONE_PAD_HEIGHT, ONE_PAD_WIDTH, type OneLabelLine, oneLabelLength,
  oneLabelLines, oneDevicePageModes, ONE_WAY_BACK_MARK,
} from './labels.ts';
import {
  DEVICE_PAGE_SLOTS,
  MENU_COUNTER_XY,
  MENU_EDGE_SCANS,
  MENU_LABEL_WIDTH,
  MENU_LABEL_X,
  MODE_TITLE_WIDTH,
  MODE_TITLE_X,
  MODE_TITLE_Y,
  pagingStyle,
  withHitPage,
} from './menus.ts';
import {
  devicesWord as devicesKeyWord, KEY_WORD_Y as DEVICES_Y, SIGNAL_AT, startupLines, STARTUP_TAGS, startupTitleWord, STARTUP_TITLE_Y,
  withOneActivityScreensRebuilt,
} from './activityscreens.ts';

/** The screen is this wide, in pixels. */
const SCREEN_WIDTH = 176;
/** The screen's height, which a subscreen in a colour of its own fills whole. */
const SCREEN_HEIGHT = 220;

const TAG_ENTERING = 0x06;
const TAG_LEAVING = 0x07;
const TAG_HEADER = 0x2d;
const PRESS = 0x80;

/** The `0x1F` band's timer sub opcodes, `actions.ts`: start the timer the low byte names, and cancel it. */
const TIMER_START = 0xeb00;
const TIMER_CANCEL = 0xea00;
const STATE_BAND = 0x1f;

/** The list every key of a start up screen runs: three empty instructions, as Logitech's each are. */
const NOTHING: readonly (readonly [number, number])[] = [[0, 0], [0, 0], [0, 0]];

/**
 * The hit areas of the two screens, in the panel's own coordinates, measured on all 64 activities: a start
 * up screen offers one area over the screen, 48, and the two edges; a working screen offers the Devices key,
 * 48, then a pad's area for each pad the page draws, in the order the pads fill the six places, then the
 * two edges. A page of no pad offers the Devices key and the edges.
 */
const STARTUP_AREA: Omit<TouchArea, 'self' | 'address'> = { x: 1257, width: 2791, y: 885, height: 2470, code: 48 };
const DEVICES_AREA: Omit<TouchArea, 'self' | 'address'> = { x: 2406, width: 1150, y: 271, height: 1001, code: 48 };
const EDGE_AREAS: readonly Omit<TouchArea, 'self' | 'address'>[] = [
  { x: 765, width: 492, y: 1400, height: 2000, code: MENU_EDGE_SCANS[0] },
  { x: 3556, width: 492, y: 1400, height: 2000, code: MENU_EDGE_SCANS[1] },
];
/**
 * A pad's area and the key code it reports, in the order the pads fill `DEVICE_PAGE_SLOTS`. The reader of an
 * activity's screen finds each pad by its area alone, `oneActivityScreenItems`, since the code is a place in the page's
 * own order and moves one along on an activity with favourites.
 */
export const PAD_HITS: readonly Omit<TouchArea, 'self' | 'address'>[] = [
  { x: 1257, width: 1284, y: 3016, height: 807, code: 49 },
  { x: 2422, width: 1134, y: 3016, height: 807, code: 50 },
  { x: 1257, width: 1284, y: 2144, height: 807, code: 51 },
  { x: 2422, width: 1134, y: 2144, height: 807, code: 52 },
  { x: 1257, width: 1284, y: 1272, height: 807, code: 53 },
  { x: 2422, width: 1134, y: 1272, height: 807, code: 43 },
];
const DEVICES_SCAN = DEVICES_AREA.code;

/**
 * A subscreen's page's hit page by the hit page rules, as an activity's working screen with favourites has it: the left
 * key below the screen, the right key, then `pads` pads in the order they fill `DEVICE_PAGE_SLOTS`, then the edges,
 * each with the code the rules give it.
 */
function subscreenHitAreas(pads: number): { area: ReturnType<typeof hitPageAreasOf>[number]['area']; code: number }[] {
  return hitPageAreasOf([
    'left',
    'right',
    ...DEVICE_PAGE_SLOTS.slice(0, pads).map(([x, y]): HitPart => ({ button: [x, y, ONE_PAD_WIDTH] })),
  ], `a subscreen page of ${pads} pads`);
}

/** Twice the middle of the left half of the screen, which a way back's word is centred on. */
const HALF_TWICE = 88;

/** The picture of the remote's signal a start up screen's chrome draws, 62 by 33, at `SIGNAL_AT`. */
const SIGNAL_SIZE: readonly [number, number] = [62, 33];
/** "Devices" under the right half of the screen: centred on x 132, on row `DEVICES_Y`. */
const DEVICES_CENTRE_TWICE = 264;
/** The page counter: a page's number ends at the slash, both on row 18, and the chrome draws the total. */
const COUNTER_SLASH_X = 18;
const COUNTER_Y = 18;
const TOTAL_X = 23;
const TOTAL_WORD_X = 35;

/** The faces each text is drawn in, all 64: `fonttable.ts` names them. */
const STARTUP_TITLE_FACE = 'One15';
const STARTUP_LINE_FACE = 'OneR15';

const pressOf = (scan: number): number => PRESS | scan;

/** A text as a program draws it: the font in force, where, and the glyph codes. */
interface Drawn {
  font: number;
  x: number;
  y: number;
  text: string;
}

/** The texts a program draws, with their fonts, following its calls one level. */
function drawnTexts(c: Container, address: number): Drawn[] {
  const map = characterMap(c);
  const out: Drawn[] = [];
  let font: number | undefined;
  const walk = (at: number, depth: number): void => {
    for (const one of screenProgram(c, at) ?? []) {
      if (one.opcode === SCREEN_SELECT_FONT) font = one.operands[0];
      if (one.opcode === SCREEN_CALL && depth === 0) walk(u24(one.operands, 0), 1);
      if ((one.opcode === SCREEN_TEXT_INLINE || one.opcode === SCREEN_TEXT_AT) && font !== undefined && map !== undefined) {
        const glyphs = textGlyphs(c, one);
        if (glyphs !== undefined) out.push({ font, x: one.operands[0] as number, y: one.operands[1] as number, text: decode(glyphs, map) });
      }
    }
  };
  walk(address, 0);
  return out;
}

/**
 * The set "Starting" and the activity's name are drawn in on a start up screen: the face's one set, or, where the
 * configuration holds two of that face, the one its own screens draw at the title's height. Every Logitech
 * One compile with an activity holds two sets of the face and draws its titles in one of them, and the four
 * with none hold one; a configuration holding several and drawing a title in none or more than
 * one is refused rather than guessed at.
 */
function startupTitleSet(c: Container): number {
  const candidates = fontsOfFace(c, STARTUP_TITLE_FACE);
  if (candidates.length === 1) return candidates[0] as number;
  // Each text's font and height only, followed into the chrome a page calls: decoding the words of every page
  // would read the character map once a page, which is most of a second each.
  const used = new Set<number>();
  for (const page of modePages(c)) {
    let font: number | undefined;
    const walk = (at: number, depth: number): void => {
      for (const one of screenProgram(c, at) ?? []) {
        if (one.opcode === SCREEN_SELECT_FONT) font = one.operands[0];
        if (one.opcode === SCREEN_CALL && depth === 0) walk(u24(one.operands, 0), 1);
        if ((one.opcode === SCREEN_TEXT_INLINE || one.opcode === SCREEN_TEXT_AT) && one.operands[1] === STARTUP_TITLE_Y
            && font !== undefined && candidates.includes(font)) used.add(font);
      }
    };
    walk(page.program, 0);
  }
  if (used.size !== 1) {
    throw new ComposeError(`the config holds ${candidates.length} font sets of the start up title's face and draws a title in ${used.size} of them`);
  }
  return [...used][0] as number;
}

/** What the configuration's own device modes draw and run for their header, read off them all. */
export interface DeviceHeader {
  /**
   * The full screen picture their chrome draws first, by its address, or the fill drawn in its place once the
   * background is made one, `withPictureFilled`.
   */
  background: number | { fill: { width: number; height: number; colour: number } };
  /** The two instructions their chrome queues, the first before the page total and the second after. */
  queued: readonly [Instruction, Instruction];
  /** The timer their entering handler starts, which refreshes the header. */
  timer: number;
  /** The list their header handler runs. */
  header: number;
}

/**
 * The header of the configuration's device modes, from every one whose chrome queues two instructions,
 * which is every mode Logitech's compiler wrote; they have to agree. A device page of ours draws no header
 * work and is passed over.
 */
function deviceHeader(c: Container): DeviceHeader {
  const records = modeRecords(c) ?? [];
  const lists = c.actionLists() ?? [];
  const found = new Map<string, DeviceHeader>();
  for (const mode of oneDevicePageModes(c)) {
    const record = records[mode];
    const page = record?.pages[0];
    const call = page === undefined ? undefined : screenProgram(c, page.program)?.[0];
    const chrome = call?.opcode === SCREEN_CALL ? u24(call.operands, 0) : undefined;
    if (record === undefined || chrome === undefined) continue;
    const program = screenProgram(c, chrome) ?? [];
    const queued = program.filter((one) => one.opcode === SCREEN_QUEUE_INSTRUCTION).map((one) => ({
      operand: (one.operands[0] as number) | ((one.operands[1] as number) << 8), opcode: one.operands[2] as number,
    }));
    const background = program.find((one) => (one.opcode === SCREEN_DRAW_IMAGE || one.opcode === SCREEN_FILL)
      && one.operands[0] === 0 && one.operands[1] === 0);
    const entering = record.entries.find((one) => one.tag === TAG_ENTERING);
    const header = record.entries.find((one) => one.tag === TAG_HEADER);
    const timer = entering?.opcode === ACTION_LIST_INDEX_OPCODE
      ? lists[entering.operand]?.find((one) => one.opcode === STATE_BAND && (one.operand & 0xff00) === TIMER_START)
      : undefined;
    if (queued.length !== 2 || background === undefined || timer === undefined
        || header?.opcode !== ACTION_LIST_INDEX_OPCODE) continue;
    const one: DeviceHeader = {
      background: background.opcode === SCREEN_FILL
        ? { fill: { width: background.operands[2] as number, height: background.operands[3] as number,
          colour: ((background.operands[4] as number) << 8) | (background.operands[5] as number) } }
        : u24(background.operands, 2),
      queued: [queued[0] as Instruction, queued[1] as Instruction], timer: timer.operand & 0xff, header: header.operand,
    };
    // Logitech gives every mode a list of its own for what the chrome queues and the header runs, the same
    // instructions in each, so two modes agree when their lists hold the same instructions.
    const body = (one_: Instruction): unknown => (one_.opcode === ACTION_LIST_INDEX_OPCODE ? lists[one_.operand] : one_);
    const key = JSON.stringify({
      ...one, background: typeof one.background === 'number' ? contentKeyAt(c, one.background) : one.background, queued: one.queued.map(body), header: lists[one.header],
    });
    if (!found.has(key)) found.set(key, one);
  }
  if (found.size !== 1) {
    throw new ComposeError(`the device modes' chromes read as ${found.size} different headers, not one`);
  }
  return [...found.values()][0] as DeviceHeader;
}

function backgroundPixels(c: Container, address: DeviceHeader['background']): (number | undefined)[][] {
  // A fill is its colour in every pixel of its rectangle, which at 0, 0 is the screen.
  if (typeof address !== 'number') {
    const { width, height, colour } = address.fill;
    return Array.from({ length: height }, () => new Array<number | undefined>(width).fill(colour));
  }
  const background = bitmapAt(c, address);
  const pixels = background === undefined ? undefined : bitmapPixels(c, background);
  if (pixels === undefined) throw new ComposeError('the device pages\' background does not decode');
  return pixels;
}

/** The colour of the background behind the six pad places, which the pad box's corners are smoothed against. */
function padsBehind(pixels: readonly (readonly (number | undefined)[])[]): number {
  return colourBehind(pixels, DEVICE_PAGE_SLOTS.map(([x, y]) => [x, y, ONE_PAD_WIDTH, ONE_PAD_HEIGHT] as const));
}

/** Where the start up screen draws its title, the whole width since it is centred, the face's 15 pixels high. */
const STARTUP_TITLE_AREA: readonly [number, number, number, number] = [0, STARTUP_TITLE_Y, SCREEN_WIDTH, 15];

/** The one colour of the background under the start up screen's title, which its letters are smoothed against. */
function startupBehind(c: Container): number {
  return colourUnder(backgroundPixels(c, deviceHeader(c).background), [STARTUP_TITLE_AREA]);
}

/**
 * Every font set the Harmony One's activity screens of ours draw in that a font step has to add, `ExtraFontSet`:
 * the start up screen's title in `startTitleWeight`, a copy of a set the configuration draws elsewhere in its
 * face's own weight, smoothed against the black it is drawn on. The labels on our boxes need none, since the
 * blending step letters them lighter, `oneLabelWeight`; the title shares black with texts that stay as they are.
 */
export function oneActivityFonts(c: Container, choices: OneChoices): ExtraFontSet[] {
  return [
    { like: startupTitleSet(c), weight: choices.startTitleWeight, background: startupBehind(c) },
    { like: pagingStyle(c).counterFont, background: counterBehind(c), inks: titleInks(c) },
  ];
}

/** Where a page's count is drawn, its number, slash, total and word, the header's row at the counter's height. */
const COUNTER_AREA: readonly [number, number, number, number] = [0, MENU_COUNTER_XY[1], SCREEN_WIDTH, 11];

/** The one colour under the header's page count, which the count's letters are smoothed against. */
function counterBehind(c: Container): number {
  return colourUnder(backgroundPixels(c, deviceHeader(c).background), [COUNTER_AREA]);
}

/** The inks the activity title is drawn in, which a page count in the title's colour is lettered in. */
function titleInks(c: Container): LetterInks {
  const map = characterMap(c);
  const set = (fontSets(c) ?? [])[activityTitleFont(c)];
  if (map === undefined || set === undefined) throw new ComposeError('the activity title\'s font does not read');
  const measured = measureSet(c, set, map);
  return { shadowed: measured.ink, plain: measured.ink, shadow: measured.shadow ?? measured.ink };
}

/**
 * The font a device mode's header draws its page count in: the copy of the count's own font in the activity
 * title's colour that `oneActivityFonts` adds, so the count reads as the title does, since a small orange or
 * green on black is hard to read; undefined where the configuration has none.
 */
export function headerCounterFont(c: Container): number | undefined {
  return fontSetOn(c, pagingStyle(c).counterFont, undefined, counterBehind(c), titleInks(c));
}

/**
 * The colour the pad box of a working screen of this configuration is drawn over, read off the background its
 * device modes' chrome draws: what tells our pad box from Logitech's, since the box is smoothed against it.
 */
export function activityPadBehind(c: Container): number {
  return padsBehind(backgroundPixels(c, deviceHeader(c).background));
}

/**
 * The colour behind the six pad places of a screen whose background is `background`, a picture's address or the fill
 * drawn in its place: what `activityPadBehind` reads off the device modes' chrome, for a caller holding the background
 * itself, the first device page composed onto a configuration with none.
 */
export function padsBehindBackground(c: Container, background: DeviceHeader['background']): number {
  return padsBehind(backgroundPixels(c, background));
}

/**
 * The colour behind `boxes` on a screen whose background is `background`, as `padsBehindBackground` reads the pads':
 * a device list's first row composed onto a list with none, whose row box is smoothed against it, section
 * 435.
 */
export function colourBehindBackground(
  c: Container, background: DeviceHeader['background'], boxes: readonly (readonly [number, number, number, number])[],
): number {
  return colourBehind(backgroundPixels(c, background), boxes);
}

function contentKeyAt(c: Container, address: number): string {
  const bitmap = bitmapAt(c, address);
  const at = c.blobOffsetOf(address);
  if (bitmap?.length === undefined || at === undefined) throw new ComposeError(`no picture at ${address.toString(16)}`);
  return contentKey(c.blob.subarray(at, at + bitmap.length));
}

/**
 * The list switching on or off the screen lights `lights`, in that order: the `0x3F` band's `0xC0` sub
 * opcode once per light, its number in the high nibble of the low byte and 2 for on or 0 for off in the
 * low, then the light's state variable written 1 or 0. Logitech's compiles hold one of each, and the
 * activity screens run them: light 7 always, 3 and 1 where a screen has several pages, 5 with favourites.
 */
function lightList(c: Container, lights: readonly number[], on: boolean): number {
  const lists = c.actionLists() ?? [];
  const found = lists.flatMap((list, k) => {
    if (list.length !== lights.length + 1) return [];
    const ok = lights.every((light, n) => list[n]?.opcode === 0x3f && list[n]?.operand === (0xc000 | (light << 4) | (on ? 2 : 0)));
    const last = list[lights.length] as Instruction;
    return ok && last.opcode >= 0x80 && last.operand === (on ? 1 : 0) ? [k] : [];
  });
  if (found.length !== 1) {
    throw new ComposeError(`the config holds ${found.length} lists switching light ${lights.join(' and ')} ${on ? 'on' : 'off'}, not one`);
  }
  return found[0] as number;
}

/**
 * The light of the left key below the screen, light 5: the wiring's list switching it on, and the body of the list
 * switching it off, the same write of its variable with 0, which a screen leaving it lit runs, as an activity's with
 * favourites does. The off list is found where the configuration holds it and appended otherwise.
 */
interface LeftKeyLight {
  on: number;
  off: readonly (readonly [number, number])[];
}

function leftKeyLight(c: Container): LeftKeyLight {
  const on = lightList(c, [5], true);
  const write = (c.actionLists() ?? [])[on]?.[1] as Instruction;
  return { on, off: [[0xc000 | (5 << 4), 0x3f], [0, write.opcode]] };
}

/** The first list holding exactly `body`, or undefined. */
function listOf(c: Container, body: readonly (readonly [number, number])[]): number | undefined {
  const k = (c.actionLists() ?? []).findIndex((list) => list.length === body.length
    && list.every((one, n) => one.operand === (body[n] as readonly [number, number])[0] && one.opcode === (body[n] as readonly [number, number])[1]));
  return k < 0 ? undefined : k;
}

/** What the idle key map runs that a composed activity needs: the running flag's variable and scan 55's list. */
interface IdleParts {
  /** The variable written 0 by the list the idle key map's entering list calls with `0x07` band `0xFF` first. */
  flag: number;
  /** The list the idle key map binds scan 55 to, which enters the idle device list. */
  scan55: number;
}

/** The "an activity is running" list's first instruction, `0x07` band `0xFF`, and the flag write after it. */
const RUNNING_FIRST = { opcode: 0x07, operand: 0xffff } as const;
const SCAN_DEVICES_KEY = 55;

function idleParts(c: Container): IdleParts {
  const sets = handlerSets(c);
  const lists = c.actionLists() ?? [];
  if (sets === undefined) throw new ComposeError('base slot 9 does not read');
  const roles = handlerSetRoles(c);
  const flags = new Set<number>();
  const scan55 = new Set<number>();
  sets.addresses.forEach((address, k) => {
    if (roles[k] !== 'idle') return;
    const entries = taggedList(c, address)?.entries ?? [];
    const enter = entries.find((one) => one.tag === HANDLER_TAG_ENTER);
    for (const one of enter?.opcode === ACTION_LIST_INDEX_OPCODE ? lists[enter.operand] ?? [] : []) {
      const called = one.opcode === ACTION_LIST_INDEX_OPCODE ? lists[one.operand] : undefined;
      if (called?.length === 2 && called[0]?.opcode === RUNNING_FIRST.opcode && called[0]?.operand === RUNNING_FIRST.operand
          && (called[1] as Instruction).opcode >= 0x80 && called[1]?.operand === 0) {
        flags.add((called[1] as Instruction).opcode - 0x80);
      }
    }
    const key = entries.find((one) => one.tag === pressOf(SCAN_DEVICES_KEY));
    if (key?.opcode === ACTION_LIST_INDEX_OPCODE) scan55.add(key.operand);
  });
  if (flags.size !== 1 || scan55.size !== 1) {
    throw new ComposeError(`the idle key maps clear ${flags.size} running flags and bind scan 55 to ${scan55.size} lists, not one each`);
  }
  return { flag: [...flags][0] as number, scan55: [...scan55][0] as number };
}

const inlineLength = (codes: readonly number[]): number => 3 + codes.length + 1;
function inline(out: Writer, x: number, y: number, codes: readonly number[]): void {
  out.u8(SCREEN_TEXT_INLINE).u8(x).u8(y);
  codes.forEach((code) => out.u8(code));
  out.u8(0);
}

/** The font an activity's start up title is drawn in: the lighter copy our font step added, `oneActivityFonts`, or the face's own set. */
function oneStartTitleFont(c: Container, choices: OneChoices): number {
  const like = startupTitleSet(c);
  return fontSetOn(c, like, choices.startTitleWeight, startupBehind(c)) ?? like;
}

/**
 * The start up title's font, also where `c` holds no device mode yet to say what is behind the title, a configuration
 * with no device: there it is the set an empty configuration of ours carries for the title, `ONE_ADDED_SETS`, on the
 * background it states. Not the face's own set, which is heavier: "Starting" and twenty A's measure 225 pixels in it
 * and 201 in the title's weight.
 */
function titleFontAsFarAsKnown(c: Container, choices: OneChoices): number {
  try {
    return oneStartTitleFont(c, choices);
  } catch (error) {
    if (!(error instanceof ComposeError)) throw error;
    const like = startupTitleSet(c);
    const added = ONE_ADDED_SETS.find((one) => one.weight === 'startTitleWeight');
    return (added === undefined ? undefined : fontSetOn(c, like, choices.startTitleWeight, added.background ?? colour565(choices.background))) ?? like;
  }
}

/**
 * **An activity's start up title as the builder draws it**, "Starting" and the name on one line no wider than the
 * screen: the name whole where it fits, and otherwise the longest start of it that does with `..` after it,
 * `longestCut`. The name drawn and the whole title, or the whole name where not even its first letter fits, which
 * `oneStartTitleRefusal` then refuses. In the font the title is drawn in on `c`, as `c` stands. A letter the font
 * cannot spell is refused by the speller.
 */
export function oneStartTitle(
  c: Container,
  label: string,
  choices: OneChoices = ONE_CHOICES,
): { readonly name: string; readonly title: string; readonly width: number } {

  const map = characterMap(c);
  if (map === undefined) throw new ComposeError('the config draws no text this can spell from');
  const font = titleFontAsFarAsKnown(c, choices);
  const set = (fontSets(c) ?? [])[font];
  if (set === undefined) throw new ComposeError(`the config does not carry font ${font}`);

  const widthOf = (name: string): number => textWidth(c, set, codesFor(map, c, set, `${startupTitleWord()} ${name}`, font));
  const fits = (name: string): boolean => widthOf(name) <= SCREEN_WIDTH;
  const name = fits(label) ? label : longestCut(label, fits) ?? label;

  return { name, title: `${startupTitleWord()} ${name}`, width: widthOf(name) };

}

/**
 * **Why an activity's name cannot be drawn as its start up title**, or undefined where it can, as the builder draws it,
 * `oneStartTitle`: a name too wide is cut short and is no refusal, so what is left is a letter the font cannot spell,
 * which the speller throws, and a title too wide where not even the name's first letter fits. The one judgement the
 * builder refuses by and the family's `nameRefusal` answers `check` with.
 */
export function oneStartTitleRefusal(c: Container, label: string, choices: OneChoices = ONE_CHOICES): string | undefined {
  const { title, width } = oneStartTitle(c, label, choices);
  return width > SCREEN_WIDTH ? `'${title}' is ${width} pixels wide and the start up screen ${SCREEN_WIDTH}` : undefined;
}

/**
 * The Harmony One's half of `composeActivityScreen`, building both screens rather than copying them off an
 * existing activity. The activity's value must be the next one; its handler set is predicted as the next
 * base slot 9 entry, which `composeActivity` checks.
 */
export function buildOneActivityScreens(
  c: Container, activity: number, label: string, screenRows: readonly ComposeScreenRow[],
  options: WithChoices<ComposeActivityScreenOptions, OneChoices> = {},
): ComposedActivityScreen {
  const choices = options.choices ?? ONE_CHOICES;
  // The working screen and each subscreen its rows open: the working screen's rows first, each subscreen a mode
  // after it in the order `screensOfRows` gives.
  const screens = screensOfRows(screenRows);
  const rows = (screens[0] as ScreenOfRows).rows;
  const subscreens = screens.slice(1);
  if (options.startupLike !== undefined) {
    throw new ComposeError('a built start up screen draws the type\'s icon, so there is no other activity\'s to show');
  }
  const map = characterMap(c);
  if (map === undefined) throw new ComposeError('the config draws no text this can spell from');
  const counter = stateVariables(c).find((one) => one.label.startsWith(ACTIVITY_STATE_NAME));
  const idle = idleActivityValue(c);
  if (counter === undefined || idle === undefined) throw new ComposeError(`no ${ACTIVITY_STATE_NAME} variable`);
  const bindings = activityBindings(c);
  const values = [...new Set(bindings.map((one) => one.activity))];
  if (values.includes(activity)) throw new ComposeError(`activity ${activity} already has a working screen`);
  const keyed = activityKeyedMaps(c, counter.index, idle, values, new Map(bindings.map((one) => [one.activity, one.set])));
  if (keyed.select === undefined) throw new ComposeError('the config holds no keypad map record to add the activity to');
  const devicesRecords = oneDevicesRecords(c, keyed.devices);
  const sets = handlerSets(c);
  if (sets === undefined) throw new ComposeError('base slot 9 does not read');
  const set = sets.addresses.length;

  // The configuration's own parts, refused before anything moves.
  const header = deviceHeader(c);
  const idle_ = idleParts(c);
  const devicesMode = (() => {
    const modes = new Set(devicesRecords.map((index) => {
      const entry = valueMapEntry(c, index, idle);
      return entry === undefined ? undefined : caseQueued(c, entry)?.operand;
    }));
    const only = [...modes][0];
    if (modes.size !== 1 || only === undefined) throw new ComposeError('the records under Devices do not agree on the idle device list');
    return only;
  })();
  const lights = {
    on: lightList(c, [7], true), off: lightList(c, [7], false),
    pagedOn: lightList(c, [3, 1], true), pagedOff: lightList(c, [3, 1], false),
  };
  const fonts = {
    startTitle: oneStartTitleFont(c, choices),
    startLines: fontOfFace(c, STARTUP_LINE_FACE),
    title: activityTitleFont(c),
    devices: devicesFont(c, devicesMode),
    pad: padFontOf(c),
  };
  if (fonts.pad === undefined) throw new ComposeError('no device page shows which font a pad is drawn in');
  const setOf = (font: number): FontSet => {
    const one = (fontSets(c) ?? [])[font];
    if (one === undefined) throw new ComposeError(`the config does not carry font ${font}`);
    return one;
  };
  const spelled = (font: number, text: string): number[] => codesFor(map, c, setOf(font), text, font);
  const width = (font: number, codes: readonly number[]): number => textWidth(c, setOf(font), codes);

  // The texts, all laid out now, against the fonts as they are: nothing below changes a glyph.
  // The activity's name as its screens and its menu row draw it, one text for all of them: the name where "Starting"
  // and it fit the start up screen, `oneStartTitle`, it fits the working screen's title, `MODE_TITLE_WIDTH` from the
  // title's place, where the strip along the top begins, and it fits a line of its menu row, `MENU_LABEL_WIDTH` in the
  // menu's row font, `activityRowFont`; and otherwise the longest start of it that fits all three with `..` after it.
  // One text, since a reader names an activity by the text its menu row and its own screens agree on, `activityNames`.
  const tooWide = oneStartTitleRefusal(c, label, choices);
  if (tooWide !== undefined) throw new ComposeError(tooWide);
  const titleFits = (text: string): boolean => width(fonts.title, spelled(fonts.title, text)) <= MODE_TITLE_WIDTH;
  const rowFont = activityRowFont(c);
  const rowFits = (text: string): boolean => width(rowFont, spelled(rowFont, text)) <= MENU_LABEL_WIDTH;
  const allFit = (text: string): boolean => oneStartTitle(c, text, choices).name === text && titleFits(text) && rowFits(text);
  const drawnName = allFit(label) ? label : longestCut(label, allFit);
  if (drawnName === undefined) {
    throw new ComposeError(`no start of '${label}' fits the working screen's title of ${MODE_TITLE_WIDTH} pixels and a menu row of ${MENU_LABEL_WIDTH}`);
  }
  const started = oneStartTitle(c, drawnName, choices);
  const startTitle = spelled(fonts.startTitle, started.title);
  const startTitleWidth = width(fonts.startTitle, startTitle);
  const startTitleX = Math.floor((SCREEN_WIDTH - startTitleWidth) / 2);
  const startLines = startupLines().map(([text, y]) => {
    const codes = spelled(fonts.startLines, text);
    return { codes, x: Math.floor((SCREEN_WIDTH - width(fonts.startLines, codes)) / 2), y };
  });
  // The working screen's title, the name as drawn.
  const title = spelled(fonts.title, drawnName);
  const devicesWord = spelled(fonts.devices, devicesKeyWord());
  const devicesX = Math.floor((DEVICES_CENTRE_TWICE - width(fonts.devices, devicesWord)) / 2);
  const perPage = PAD_HITS.length;
  const pagedRows = (own: readonly ScreenRowOf[]): ScreenRowOf[][] => (own.length === 0 ? [[]]
    : Array.from({ length: Math.ceil(own.length / perPage) }, (_, p) => own.slice(p * perPage, (p + 1) * perPage)));
  const pageRows = pagedRows(rows);
  const paged = pageRows.length > 1;
  if (screens.some((one) => pagedRows(one.rows).length > 9)) throw new ComposeError('a page counter of two digits is not composed');
  const paging = screens.some((one) => pagedRows(one.rows).length > 1) ? pagingStyle(c) : undefined;
  const padSet = setOf(fonts.pad);
  const labelsOf = (own: readonly ScreenRowOf[][]): OneLabelLine[][][] => own.map((onPage) => onPage.map((row, k) => {
    const [x, y] = DEVICE_PAGE_SLOTS[k] as readonly [number, number];
    return oneLabelLines(c, map, padSet, fonts.pad as number, row.label, { x, y });
  }));
  const labels = labelsOf(pageRows);
  const counterOf = (pages: number) => (paging === undefined || pages < 2 ? undefined : {
    total: codesFor(map, c, setOf(paging.totalFont), String(pages), paging.totalFont),
    word: codesFor(map, c, setOf(paging.totalFont), paging.word, paging.totalFont),
    slash: codesFor(map, c, setOf(paging.counterFont), '/', paging.counterFont),
    numbers: Array.from({ length: pages }, (_, p) => codesFor(map, c, setOf(paging.counterFont), String(p + 1), paging.counterFont)),
  });
  const counter_ = counterOf(pageRows.length);
  const existing = c.actionLists()?.length ?? 0;
  for (const row of screens.flatMap((one) => one.rows)) {
    if ('opens' in row) continue;
    if (!Number.isInteger(row.list) || row.list < 0 || row.list >= existing) {
      throw new ComposeError(`'${row.label}' names list ${row.list} of ${existing} that exist`);
    }
  }
  // Each subscreen: its title, its own name cut short where wider than the title's place, as the working screen's is;
  // its way back's word, `<` and the name of the screen above as that screen draws it, cut short after the mark where
  // wider than the left key holds, `BACK_WORD_WIDTH`; its pages, labels and counter.
  const drawnTitles: string[] = [drawnName];
  const subs = subscreens.map((screen, k) => {
    const name = screen.name as string;
    const titleText = titleFits(name) ? name : longestCut(name, titleFits);
    if (titleText === undefined) throw new ComposeError(`no start of '${name}' fits a subscreen's title of ${MODE_TITLE_WIDTH} pixels`);
    drawnTitles.push(titleText);
    const above = drawnTitles[screen.from as number] as string;
    const backFits = (text: string): boolean => width(fonts.devices, spelled(fonts.devices, text)) <= BACK_WORD_WIDTH;
    const backWhole = `${ONE_WAY_BACK_MARK}${above}`;
    const backText = backFits(backWhole) ? backWhole : longestCut(backWhole, backFits);
    if (backText === undefined) {
      throw new ComposeError(`no start of '${backWhole}' fits a way back of ${BACK_WORD_WIDTH} pixels`);
    }
    const back = spelled(fonts.devices, backText);
    const pages = pagedRows(screen.rows);
    return {
      at: k + 1,
      name,
      titleText,
      title: spelled(fonts.title, titleText),
      back,
      backX: Math.floor((HALF_TWICE - width(fonts.devices, back)) / 2),
      from: screen.from as number,
      pages,
      labels: labelsOf(pages),
      counter: counterOf(pages.length),
      // A colour of its own, RGB565, where the document states one: the subscreen fills the screen with it.
      ...(screen.colour === undefined ? {} : { colour: colour565(screen.colour) }),
    };
  });
  const signal = bitmaps(c).filter((one) => one.stride === SIGNAL_SIZE[0] && one.rows === SIGNAL_SIZE[1]);
  const signals = new Set(signal.map((one) => contentKeyAt(c, one.address)));
  if (signals.size !== 1) throw new ComposeError(`the config holds ${signals.size} pictures of the remote's signal, not one`);
  const signalKey = [...signals][0] as string;
  // Every refusal of the texts is behind us, so the name cut is the one built, reported at both screens;
  // its menu row's composer reports the row.
  if (drawnName !== label) {
    noteCutName({
      owner: 'activity',
      name: label,
      place: 'start-up-screen',
      drawn: [started.title],
    });
    noteCutName({
      owner: 'activity',
      name: label,
      place: 'working-screen-title',
      drawn: [drawnName],
    });
  }

  for (const sub of subs) {
    if (sub.titleText === sub.name) continue;
    noteCutName({
      owner: 'activity',
      name: label,
      place: 'subscreen-title',
      drawn: [sub.titleText],
      subscreen: sub.name,
    });
  }

  // 1. Our pictures, in the bank: the pad box and the activity's icon, its own or its type's, over the background where
  // it goes. On a Logitech compile the composers run before the background is made a fill, so the background is a
  // picture; on a donor of ours, the empty One, it is a fill already, and both chromes draw that fill.
  const pixels = backgroundPixels(c, header.background);
  const backgroundFill = typeof header.background === 'number' ? undefined : header.background.fill;
  const backgroundLength = backgroundFill === undefined ? 6 : 7;
  const drawBackground = (out: Writer, shifted: (address: number) => number, now: Container): void => {
    if (backgroundFill !== undefined) fillBytes(0, 0, backgroundFill).forEach((one) => out.u8(one));
    else out.u8(SCREEN_DRAW_IMAGE).u8(0).u8(0).u24(shifted(pictureOf(now, backgroundKey as string)));
  };
  const [ix, iy] = STARTUP_ICON_AT;
  const under = pixels.slice(iy, iy + STARTUP_ICON_SIZE[1]).map((row) => row.slice(ix, ix + STARTUP_ICON_SIZE[0]));
  const padBox = activityPadBox(choices.activityBox, padsBehind(pixels));
  const icon = startupIcon(
    activityIconOf(
      choices,
      options.type,
      options.icon,
    ),
    under,
    choices.activityIconGrid.startup,
  );
  const backgroundKey = typeof header.background === 'number' ? contentKeyAt(c, header.background) : undefined;
  // A subscreen in a colour of its own draws its pads in our box smoothed against that colour, one box per colour.
  const colouredPads = new Map([...new Set(subs.flatMap((sub) => (sub.colour === undefined ? [] : [sub.colour])))]
    .map((colour) => [colour, activityPadBox(choices.activityBox, colour)] as const));
  let current = withBankPictures(c, [padBox, icon, ...colouredPads.values()]).container;
  const pictureOf = (now: Container, key: string): number => {
    const address = picturesByContent(now).get(key)?.[0];
    if (address === undefined) throw new ComposeError('a picture the screens draw left the bank');
    return address;
  };

  // 2. The lists: the empty one every start up key runs, the running list, the Devices key's and each pad's,
  // and the working screen's two handlers. Each found where the configuration has it, appended otherwise.
  const bodies: (readonly (readonly [number, number])[])[] = [];
  const index = (body: readonly (readonly [number, number])[], share: boolean): number => {
    const found = share ? listOf(current, body) : undefined;
    if (found !== undefined) return found;
    const at = bodies.findIndex((one) => JSON.stringify(one) === JSON.stringify(body));
    if (share && at >= 0) return existing + at;
    bodies.push(body);
    return existing + bodies.length - 1;
  };
  const nothing = index(NOTHING, true);
  const running = index([[RUNNING_FIRST.operand, RUNNING_FIRST.opcode], [1, 0x80 + idle_.flag]], true);
  const beep = [SCREEN_ITEM_BEEP.operand, SCREEN_ITEM_BEEP.opcode] as const;
  const devicesKey = index([beep, [devicesMode, ENTER_MODE]], false);
  // A pad clicks and calls its command's list, or, opening a subscreen, clicks and enters the subscreen's mode, as a
  // touch button of Logitech's opens a screen; the subscreens are the modes after the working screen's.
  // The working screen's mode, after the start up screen's at the end of the table, which nothing below adds a mode to
  // before them; the subscreens follow it.
  const working = (modeTable(c)?.addresses.length ?? 0) + 1;
  const padOf = (row: ScreenRowOf): number => index([
    beep,
    'opens' in row ? [working + row.opens, ENTER_MODE] as const : [row.list, ACTION_LIST_INDEX_OPCODE] as const,
  ], false);
  const pads = rows.map(padOf);
  const entering = index([[TIMER_START | header.timer, STATE_BAND], [lights.on, ACTION_LIST_INDEX_OPCODE],
    ...(paged ? [[lights.pagedOn, ACTION_LIST_INDEX_OPCODE] as const] : [])], false);
  const leaving = index([[TIMER_CANCEL | header.timer, STATE_BAND], [lights.off, ACTION_LIST_INDEX_OPCODE],
    [lights.pagedOff, ACTION_LIST_INDEX_OPCODE]], false);
  // Each subscreen's lists: its pads, its way back clicking and entering the screen above, and its two handlers, which
  // light the left key's light 5 as well, as an activity's with favourites do and the favourites page does.
  const left = subs.length === 0 ? undefined : leftKeyLight(c);
  const subLists = subs.map((sub) => {
    const light = left as LeftKeyLight;
    return {
      pads: sub.pages.flat().map(padOf),
      back: index([beep, [working + sub.from, ENTER_MODE]], false),
      entering: index([[TIMER_START | header.timer, STATE_BAND], [light.on, ACTION_LIST_INDEX_OPCODE],
        [lights.on, ACTION_LIST_INDEX_OPCODE], ...(sub.pages.length > 1 ? [[lights.pagedOn, ACTION_LIST_INDEX_OPCODE] as const] : [])], false),
      leaving: index([[TIMER_CANCEL | header.timer, STATE_BAND], [index(light.off, true), ACTION_LIST_INDEX_OPCODE],
        [lights.off, ACTION_LIST_INDEX_OPCODE], [lights.pagedOff, ACTION_LIST_INDEX_OPCODE]], false),
    };
  });
  if (bodies.length > 0) {
    const appended = appendActionLists(current, bodies.map((body) => body.map(([operand, opcode]) => [operand, opcode] as [number, number])));
    if (appended.first !== existing) throw new ComposeError(`the lists went in at ${appended.first}, not ${existing}`);
    current = parse(appended.bytes);
  }

  // 3. The hit pages: the start up screen's, and the working screen's for each page's number of pads.
  const area = (one: Omit<TouchArea, 'self' | 'address'>): readonly [number, TouchArea] =>
    [one.code, { ...one, self: 0, address: 0 }] as const;
  const startHit = withHitPage(current, [area(STARTUP_AREA), ...EDGE_AREAS.map(area)]);
  current = startHit.container;
  const workingLeads: number[] = [];
  for (const onPage of pageRows) {
    const made = withHitPage(current, [area(DEVICES_AREA), ...PAD_HITS.slice(0, onPage.length).map(area), ...EDGE_AREAS.map(area)]);
    current = made.container;
    workingLeads.push(made.lead);
  }

  // A subscreen's pages' hit pages: the left and the right key below the screen, then its pads, by the hit page rules.
  const subLeads = subs.map((sub) => sub.pages.map((onPage) => {
    const made = withHitPage(current, subscreenHitAreas(onPage.length).map(({ area: one, code }) => [code, { ...one, code, self: 0, address: 0 }] as const));
    current = made.container;
    return made.lead;
  }));

  // 4. The start up screen.
  const table = modeTable(current);
  if (table === undefined) throw new ComposeError('base slot 6 states no table');
  const startupMode = table.addresses.length;
  const mode = startupMode + 1;
  if (mode !== working) throw new ComposeError(`the working screen goes in at mode ${mode}, not ${working} as its subscreens were numbered`);
  const startupOwn = STARTUP_TAGS.map((tag) => {
    if (tag === TAG_ENTERING) return { tag, operand: TIMER_START | header.timer, opcode: STATE_BAND };
    if (tag === TAG_LEAVING) return { tag, operand: TIMER_CANCEL | header.timer, opcode: STATE_BAND };
    if (tag === TAG_HEADER) return { tag, operand: header.header, opcode: ACTION_LIST_INDEX_OPCODE };
    return { tag, operand: nothing, opcode: ACTION_LIST_INDEX_OPCODE };
  });
  const queue = (out: Writer, one: Instruction): void => {
    out.u8(SCREEN_QUEUE_INSTRUCTION).u16(one.operand).u8(one.opcode);
  };
  current = appendMode(current, startupMode, startupOwn, [taggedListBytes([])], (now, chromeAt) => {
    const startChrome: ModeProgram = {
      length: 2 + inlineLength(startTitle) + backgroundLength + 4 + 4 + 6 + 6 + 1 + 1,
      build: (shifted) => {
        const out = new Writer(startChrome.length);
        out.u8(SCREEN_SELECT_FONT).u8(fonts.startTitle);
        inline(out, startTitleX, STARTUP_TITLE_Y, startTitle);
        drawBackground(out, shifted, now);
        queue(out, header.queued[0]);
        queue(out, header.queued[1]);
        out.u8(SCREEN_DRAW_IMAGE).u8(SIGNAL_AT[0]).u8(SIGNAL_AT[1]).u24(shifted(pictureOf(now, signalKey)));
        out.u8(SCREEN_TEXT_AT).u8(startTitleX).u8(STARTUP_TITLE_Y).u24(chromeAt + 2 + 3);
        out.u8(SCREEN_RETURN).u8(SCREEN_END);
        return out.bytes;
      },
    };
    const page: ModeProgram = {
      length: 4 + 6 + 2 + startLines.reduce((sum, one) => sum + inlineLength(one.codes), 0) + 1,
      build: (shifted) => {
        const out = new Writer(page.length);
        out.u8(SCREEN_CALL).u24(chromeAt);
        out.u8(SCREEN_DRAW_IMAGE).u8(ix).u8(iy).u24(shifted(pictureOf(now, contentKey(icon))));
        out.u8(SCREEN_SELECT_FONT).u8(fonts.startLines);
        for (const one of startLines) inline(out, one.x, one.y, one.codes);
        out.u8(SCREEN_END);
        return out.bytes;
      },
    };
    return { head: startChrome, pages: [page] };
  }, { leads: [startHit.lead] });

  // A mode of the working screen's shape: its own key map and page lists as given, its chrome titled `title` with the
  // page total on several pages, and each page the right key's "Devices", on a subscreen the way back's word on the left
  // key before it, its pads in our boxes with their labels and its page number.
  interface WorkingMode {
    own: { tag: number; operand: number; opcode: number }[];
    pageLists: Uint8Array[];
    leads: number[];
    title: number[];
    pages: ScreenRowOf[][];
    labels: OneLabelLine[][][];
    counter: ReturnType<typeof counterOf>;
    back?: { codes: number[]; x: number };
    /** A subscreen's own colour, RGB565: its chrome fills the screen with it and its pads take the box smoothed on it. */
    colour?: number;
  }
  const appendWorking = (into: Container, at: number, screen: WorkingMode): Container => appendMode(into, at, screen.own, screen.pageLists, (now, chromeAt) => {
    const counter = screen.counter;
    const own = screen.colour;
    const chrome: ModeProgram = {
      length: 2 + inlineLength(screen.title) + (own === undefined ? backgroundLength : 7) + 4
        + (counter === undefined ? 0 : 2 + inlineLength(counter.total) + inlineLength(counter.word))
        + 4 + (counter === undefined ? 0 : 2) + 6 + 1 + 1,
      build: (shifted) => {
        const out = new Writer(chrome.length);
        out.u8(SCREEN_SELECT_FONT).u8(fonts.title);
        inline(out, MODE_TITLE_X, MODE_TITLE_Y, screen.title);
        if (own === undefined) drawBackground(out, shifted, now);
        else fillBytes(0, 0, { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, colour: own }).forEach((one) => out.u8(one));
        queue(out, header.queued[0]);
        if (counter !== undefined && paging !== undefined) {
          out.u8(SCREEN_SELECT_FONT).u8(paging.totalFont);
          inline(out, TOTAL_X, COUNTER_Y, counter.total);
          inline(out, TOTAL_WORD_X, COUNTER_Y, counter.word);
        }
        queue(out, header.queued[1]);
        if (counter !== undefined) out.u8(SCREEN_SELECT_FONT).u8(fonts.title);
        out.u8(SCREEN_TEXT_AT).u8(MODE_TITLE_X).u8(MODE_TITLE_Y).u24(chromeAt + 2 + 3);
        out.u8(SCREEN_RETURN).u8(SCREEN_END);
        return out.bytes;
      },
    };
    const back = screen.back;
    const pages = screen.pages.map((onPage, p): ModeProgram => {
      const lines = screen.labels[p] as OneLabelLine[][];
      const number = counter?.numbers[p];
      const length = 4 + (back === undefined ? 0 : 2 + inlineLength(back.codes)) + 2 + inlineLength(devicesWord)
        + onPage.reduce((sum, _, k) => sum + 6 + 2 + oneLabelLength(lines[k] as OneLabelLine[]), 0)
        + (counter === undefined || number === undefined ? 0 : 2 + inlineLength(number) + inlineLength(counter.slash)) + 1;
      return {
        length,
        build: (shifted) => {
          const out = new Writer(length);
          out.u8(SCREEN_CALL).u24(chromeAt);
          if (back !== undefined) {
            out.u8(SCREEN_SELECT_FONT).u8(fonts.devices);
            inline(out, back.x, DEVICES_Y, back.codes);
          }
          out.u8(SCREEN_SELECT_FONT).u8(fonts.devices);
          inline(out, devicesX, DEVICES_Y, devicesWord);
          const box = shifted(pictureOf(now, contentKey(own === undefined ? padBox : colouredPads.get(own) as Uint8Array)));
          onPage.forEach((_, k) => {
            const [x, y] = DEVICE_PAGE_SLOTS[k] as readonly [number, number];
            out.u8(SCREEN_DRAW_IMAGE).u8(x).u8(y).u24(box);
            // A select per label, not one after the first box as Logitech's, so each label is smoothed
            // against what is behind it alone, a word on a circle among them, `entrylooks.ts`.
            out.u8(SCREEN_SELECT_FONT).u8(fonts.pad as number);
            for (const line of lines[k] as OneLabelLine[]) inline(out, line.x, line.y, line.codes);
          });
          if (counter !== undefined && number !== undefined && paging !== undefined) {
            out.u8(SCREEN_SELECT_FONT).u8(paging.counterFont);
            inline(out, COUNTER_SLASH_X - width(paging.counterFont, number), COUNTER_Y, number);
            inline(out, COUNTER_SLASH_X, COUNTER_Y, counter.slash);
          }
          out.u8(SCREEN_END);
          return out.bytes;
        },
      };
    });
    return { head: chrome, pages };
  }, { leads: screen.leads });

  // 5. The working screen, then each subscreen after it: a mode of the working screen's shape, titled with its own
  // name, with its way back on the left key below the screen, its pads, its counter, and the working screen's keys.
  const ownOf = (pages: number, enter: number, leave: number): { tag: number; operand: number; opcode: number }[] => [
    ...(pages > 1 ? [] : [...MENU_EDGE_SCANS].reverse().map((scan) => ({ tag: pressOf(scan), operand: 0, opcode: 0 }))),
    { tag: TAG_ENTERING, operand: enter, opcode: ACTION_LIST_INDEX_OPCODE },
    { tag: TAG_LEAVING, operand: leave, opcode: ACTION_LIST_INDEX_OPCODE },
    { tag: TAG_HEADER, operand: header.header, opcode: ACTION_LIST_INDEX_OPCODE },
  ];
  const workingOwn = ownOf(pageRows.length, entering, leaving);
  // Each page's list binds the Devices key and its pads, stored in the compiler's case order, all 64.
  let padAt = 0;
  const pageLists = pageRows.map((onPage) => {
    const bound = new Map<number, number>([[pressOf(DEVICES_SCAN), devicesKey]]);
    onPage.forEach((_, k) => bound.set(pressOf((PAD_HITS[k] as { code: number }).code), pads[padAt + k] as number));
    padAt += onPage.length;
    return taggedListBytes(compilerTagOrder([...bound.keys()])
      .map((tag) => ({ tag, operand: bound.get(tag) as number, opcode: ACTION_LIST_INDEX_OPCODE })));
  });
  current = appendWorking(current, mode, {
    own: workingOwn,
    pageLists,
    leads: workingLeads,
    title,
    pages: pageRows,
    labels,
    counter: counter_,
  });
  subs.forEach((sub, k) => {
    const lists_ = subLists[k] as (typeof subLists)[number];
    let at = 0;
    // Each page's list binds the way back and the Devices key, the two keys below the screen, and its pads, by the
    // codes the page's hit page gives them in its order, the left key first.
    const subPageLists = sub.pages.map((onPage) => {
      const codes = subscreenHitAreas(onPage.length).map((one) => one.code);
      const bound = new Map<number, number>([[pressOf(codes[0] as number), lists_.back], [pressOf(codes[1] as number), devicesKey]]);
      onPage.forEach((_, j) => bound.set(pressOf(codes[2 + j] as number), lists_.pads[at + j] as number));
      at += onPage.length;
      return taggedListBytes(compilerTagOrder([...bound.keys()])
        .map((tag) => ({ tag, operand: bound.get(tag) as number, opcode: ACTION_LIST_INDEX_OPCODE })));
    });
    current = appendWorking(current, mode + sub.at, {
      own: ownOf(sub.pages.length, lists_.entering, lists_.leaving),
      pageLists: subPageLists,
      leads: subLeads[k] as number[],
      title: sub.title,
      pages: sub.pages,
      labels: sub.labels,
      counter: sub.counter,
      back: { codes: sub.back, x: sub.backX },
      ...(sub.colour === undefined ? {} : { colour: sub.colour }),
    });
  });

  // 6. The activity's cases: its working screen, its device list under Devices, its keypad map. Under Devices
  // that is every record `devicesRecords` names, the unread copy among them, as Logitech's compiles give it.
  current = appendValueMapCase(current, keyed.working, activity, caseProgram(ENTER_MODE, mode));
  for (const index_ of devicesRecords) current = appendValueMapCase(current, index_, activity, caseProgram(ENTER_MODE, devicesMode));
  current = appendValueMapCase(current, keyed.select, activity, caseProgram(SELECT_BINDING_SET, SELECT_BINDING_SET_MASK | set));
  // 7. Base slot 11's table naming the four cases' programs where Logitech's compiler names a case's:
  // `appendValueMapCase` points a case at its program by address and enters nothing in the table, and every
  // compile of theirs names every case there. Generated by the case programs' own rule, `withOneScreenTable`, so
  // the composed table is the one that builder generates.
  current = (() => {
    try {
      return withOneScreenTable(current);
    } catch (error) {
      if (error instanceof ScreenRecordError) throw new ComposeError(`base slot 11's table: ${error.message}`);
      throw error;
    }
  })();
  // 8. Every activity's two screens laid out again by the template, `activityscreens.ts`:
  // the new ones described and built with the ones the configuration held, so a text they draw that an earlier screen
  // holds inline is drawn by reference to it, the template's one inline copy, and the activity is in the form the
  // builder on the composed path rebuilds byte for byte. Built alone they drew every text inline.
  current = (() => {
    try {
      return withOneActivityScreensRebuilt(current);
    } catch (error) {
      if (error instanceof ScreenRecordError) throw new ComposeError(`the activity screens: ${error.message}`);
      throw error;
    }
  })();

  return {
    bytes: restamped(current.blob), activity, mode, startupMode, activeList: running, map: keyed.working,
    devicesList: devicesKey, scans: rows.map((_, k) => (PAD_HITS[k % perPage] as { code: number }).code), set,
    keys: [{ scan: SCAN_DEVICES_KEY, list: idle_.scan55 }],
    drawnName,
    ...(subs.length === 0 ? {} : { subscreens: subs.map((sub) => mode + sub.at) }),
  };
}

/**
 * The base slot 14 records an activity's case under Devices goes in: those `activityKeyedMaps` found, `found`, and
 * the unread copy of the Devices record, which the One family's catalogue names, `oneValueMapRoles`.
 *
 * **Why the copy needs naming here.** Every Logitech compile of the nineteen holds a second record with the Devices
 * record's cases byte for byte, which no instruction looks up, and gives it each activity's case as well, 64
 * activities on 19 of 19. `activityKeyedMaps` finds it on a configuration with an activity, where its
 * cases match the Devices record's, but with no activity it takes only the records something looks up on the
 * counter, since there the idle case alone cannot tell the records apart, and nothing looks the copy up. So the first
 * activity composed onto the compile of two devices left it at its idle case, and every later one then passed it by
 * too, its keys no longer the activities'. The catalogue tells it by what its idle case does, which holds with no
 * activity as with several, so the copy is taken from there and added where `found` lacks it.
 *
 * Refused, as a composition, where the catalogue does not read: the case programs' builder on the composed path
 * reads the same catalogue, so a configuration it refuses is one that path refuses anyway. The Harmony One alone.
 */
function oneDevicesRecords(c: Container, found: readonly number[]): number[] {
  let unread: number | undefined;
  try {
    unread = oneValueMapRoles(c).records.get('devices unread');
  } catch (error) {
    if (error instanceof ScreenRecordError) throw new ComposeError(`the value maps do not read as the One's catalogue: ${error.message}`);
    throw error;
  }
  return unread === undefined || found.includes(unread) ? [...found] : [...found, unread];
}

/** The case program `record` names for `key`, or undefined. */
function valueMapEntry(c: Container, record: number, key: number): number | undefined {
  return valueMaps(c)?.[record]?.entries.find(([one]) => one === key)?.[1];
}

/**
 * The font an activity's title is drawn in at the working screen's corner: the font the activity menu's own
 * header draws its title in. Measured on the fifteen Harmony One compiles: the working
 * screens' title font is the menu header's on 15 of 15 and the device pages' on none. A font carries its
 * colour in its glyphs, so taking the device pages' drew the title in their colour rather than the menu's.
 */
export function activityTitleFont(c: Container): number {
  const menu = oneActivityMenu(c);
  const first = menu === undefined ? undefined : modeRecords(c)?.[menu]?.pages[0];
  const title = first === undefined ? undefined
    : drawnTexts(c, first.program).find((one) => one.x === MODE_TITLE_X && one.y === MODE_TITLE_Y);
  if (title === undefined) throw new ComposeError('the activity menu draws no title to take the activity title\'s font from');
  return title.font;
}

/**
 * **The font an activity's name is drawn in on its menu row**: the font the activity menu's rows are drawn in, read off
 * its pages at the row name's place, `MENU_LABEL_X`, and on a menu with no row yet the face every activity row of the
 * compiles is drawn in, `ACTIVITY_ROW_FACE`, which is the font `withOneActivityMenuRow` then draws the first row in. So
 * the activity's screens measure its name in the font the row will draw it in.
 */
export function activityRowFont(c: Container): number {

  const menu = oneActivityMenu(c);
  const fonts = new Set<number>();
  for (const page of (menu === undefined ? undefined : modeRecords(c)?.[menu]?.pages) ?? []) {
    for (const one of drawnTexts(c, page.program)) if (one.x === MENU_LABEL_X) fonts.add(one.font);
  }
  if (fonts.size > 1) throw new ComposeError(`the activity menu draws its rows in ${fonts.size} fonts, not one`);

  return [...fonts][0] ?? fontOfFace(c, ACTIVITY_ROW_FACE);

}

/**
 * The font a composed working screen draws "Devices" in, the key below it on the right: the font the idle device list
 * draws its title in, at the title's place, `MODE_TITLE_X` and `MODE_TITLE_Y`, through its chrome. **Found by that
 * place and not by the word**, so a configuration in any language reads alike: on the eighteen English compiles and
 * every build of ours it is the font the idle list draws the word "Devices" in,
 * `test/families/harmony-one/onereadersbystructure.test.ts`. Refused where the list draws its title in other
 * than one font.
 */
function devicesFont(c: Container, devicesMode: number): number {
  const fonts = new Set<number>();
  for (const page of modeRecords(c)?.[devicesMode]?.pages ?? []) {
    for (const one of drawnTexts(c, page.program)) if (one.x === MODE_TITLE_X && one.y === MODE_TITLE_Y) fonts.add(one.font);
  }
  if (fonts.size !== 1) throw new ComposeError(`the idle device list draws its title in ${fonts.size} fonts, not one`);
  return [...fonts][0] as number;
}


/**
 * The Harmony One's activity menu, found the way the remote reaches it when no activity runs: the working
 * screen record's case for the idle value maps the location variable through a record of one case, and
 * that case enters the menu. On all fifteen of the Harmony One's compiles that hold
 * an activity row it is the mode `activityMenuByRows` finds, and it finds the menu on the four with no
 * activity, where the rows cannot. Where the records do not read this way, the rows decide.
 */
export function oneActivityMenu(c: Container): number | undefined {
  const counter = stateVariables(c).find((one) => one.label.startsWith(ACTIVITY_STATE_NAME));
  const idle = idleActivityValue(c);
  const maps = valueMaps(c);
  if (counter === undefined || idle === undefined || maps === undefined) return activityMenuByRows(c);
  // The records mapped through on the counter, wherever a `0x72` names one: a mode's key map, an action list
  // or a case's program. Read off them rather than off `activityKeyedMaps`, which wants the activities'
  // rows, and a composed activity has its screens before its row.
  const named = new Set<number>();
  const note = (one: Instruction | undefined): void => {
    if (one?.opcode === MAP_VALUE_OPCODE && (one.operand & 0xff) === counter.index) named.add(one.operand >> 8);
  };
  for (const record of modeRecords(c) ?? []) for (const entry of record.entries) note(entry);
  for (const list of c.actionLists() ?? []) for (const one of list) note(one);
  for (const map of maps) for (const [, target] of map.entries) note(caseQueued(c, target));
  const menus = new Set<number>();
  for (const index of named) {
    const idleCase = valueMapEntry(c, index, idle);
    const location = idleCase === undefined ? undefined : caseQueued(c, idleCase);
    if (location?.opcode !== MAP_VALUE_OPCODE) continue;
    const record = maps[location.operand >> 8];
    const only = record?.entries.length === 1 && record.ranges.length === 0 ? record.entries[0] : undefined;
    const enters = only === undefined ? undefined : caseQueued(c, only[1]);
    if (enters?.opcode === ENTER_MODE) menus.add(enters.operand);
  }
  return menus.size === 1 ? [...menus][0] : activityMenuByRows(c);
}
