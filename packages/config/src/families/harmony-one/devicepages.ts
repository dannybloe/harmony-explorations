/**
 * The Harmony One's device pages built whole from a description, through the template engine, `screentemplate.ts`, and
 * the hit page rules, `hitpages.ts`, as the activity menu is built, `activitymenu.ts`.
 *
 * **What it is.** Device mode, `reference/how-a-harmony-works.md`: picking a device off the Devices list points every
 * key at that device, and the screen shows its commands as pads, six to a page, a touch sending the command. One
 * mode per device, its **own key map** being the device's map of the hard keys, and its pages the
 * screen half. The modes are found the way the inventory finds a device's mode, `devices`, which names none for
 * `harvest_one_families_1`'s two devices though its mode 73 is a device page this template rebuilds when named; so
 * that one stays as it was, and the reader's gap is open.
 *
 * **One shape, measured on the eighteen English Harmony One compiles in the lab**, 89 device modes of
 * one to 22 pages; the Dutch nineteenth's two modes agree in their own key map, and their pages are not compared:
 *
 * * **its own key map**: the 46 key codes of `DEVICE_MODE_SCANS`, 37 keypad keys and 9 touch codes, each bound straight
 *   to a list of the configuration's (the command the key sends in device mode) or to nothing; on a mode of one page
 *   the page arrows' presses swallowed too; entering it starts the header timer and calls the lists lighting keys 4 and
 *   6 and, where there are several pages, the page keys' pair 2 and 0; leaving it cancels the timer and calls the three
 *   off lists, on a mode of one page too; its header handler runs three base slot 11 programs. Two shapes, 49 and 51
 *   entries;
 * * **its chrome**, `screentemplate.ts`' `chrome`, titled with the device's name, with the page total and "pages"
 *   where there are several pages;
 * * **its pages**, six pads to a page in reading order, two to a row, the last page short: a pad is its picture at
 *   one of `DEVICE_PAGE_SLOTS` and the command's label inside it, each line centred on the pad by its width and
 *   the block on the pad's label row, the compiler's placement; the pad font selected once a page, after the first
 *   pad's picture; then a switch on whether an activity runs drawing "Activities" or "Current" over "Activity" on
 *   the left key, both arms joining a tail that draws "Devices" on the right key and, on a mode of several pages,
 *   the page's own number ending at x 18 and "/" at 18, row 18, in the counter's font;
 * * **its pages' lists**: a pad clicks and calls its command's list; the left key maps the running
 *   activity through a value map, bound straight; the right key clicks and maps through another, which enters the
 *   device list. Each page list's copy runs lists of its own, the same instructions;
 * * **its hit pages**, one per page shape, by the hit page rules: the pads in reading order, then the left and the
 *   right key, then the edges, so the codes are 48 to 53 for six pads and 43 and 44 for the keys, and on a short
 *   page the keys take the next codes after its pads.
 *
 * **What the description carries**: per device its name, read off the chrome's title, every pad's label as the
 * lines it is drawn in, read off the pads, and which hard keys its own key map binds; and the numbering: the mode,
 * every list index (the command each key and each pad runs among them), the timer, the light lists, the value maps,
 * the variable the switch reads, the header and chrome programs, the pictures (the full screen background and each
 * pad's), the five fonts, each page's hit page index and the homes of texts drawn by reference. **What is
 * generated**: every opcode and constant, the tags and their stored order, every list's instructions, the words
 * "Activities", "Current", "Activity", "Devices", "pages" and the page numbers and where each goes, where every
 * label line goes, which text is inline, the records, and the hit pages' rectangles and codes.
 *
 * **A label is described as the lines it is drawn in**, not as the command's name: a Harmony One configuration
 * holds no command name a page could be checked against (558 pads were named by the record they send), and
 * a name cut with `..` cannot be read back whole. A composer lays a name out with `oneLabelLines` and hands the
 * lines in.
 *
 * **Our look is a choice of the same template**: the pad and background pictures and the fonts are the description's,
 * and one structural difference is the One family's, `selectEach`: our pages select the pad font before every pad
 * rather than once a page, so that a word on a circle, which sits on its circle and not on the box, can be smoothed
 * against its own background and drawn in its own ink, `entrylooks.ts`. It is read off a page as it stands, so a
 * description reads both.
 *
 * **On the composed path**, `withOneDevicePage`: a composed device's pages are built by this template, numbered
 * from the configuration's own device modes by role, so nothing of the frame is copied off the donor's page, and
 * the builder on the path, `builders.ts`, rebuilds every device mode the configuration holds, the donor's too.
 *
 * **A subscreen of a device's page is the same template**: a mode of its own with the device's own key map, titled
 * with the subscreen's name, a pad opening it clicking and entering its mode, and its left key below the screen
 * clicking and entering the screen above and drawn with `<` and that screen's name where a device's own page draws
 * "Activities" or "Current Activity", as Logitech's favourites page on the One goes back from that key,
 * `reference/architectures/harmony-one/compiler.md`, "A touch button that opens another screen". No device page of
 * Logitech's has either, so their compiles read and build unchanged by it; `oneDeviceModes` reaches a subscreen through
 * the pad that opens it, so the builder on the path rebuilds it with the device pages.
 *
 * English only, skin 54 and the European skin 59; the Dutch compile is refused by its words. The Harmony One
 * alone, the One family's; the Harmony 600, 650 and 700 draw their device pages with `screenrecords.ts`.
 * Read only towards hardware: the result is pieces.
 */
import { u24 } from '../../support/bytes.ts';
import { type Container, parse } from '../../container/gspm.ts';
import { type ContainerLayout, type ContainerPiece, layOutContainer, takeApart } from '../../assembly/frame.ts';
import type { PieceTarget } from '../../assembly/statetables.ts';
import { devices } from '../../inventory/inventory.ts';
import {
  SCREEN_CALL, SCREEN_DRAW_IMAGE, SCREEN_END, SCREEN_FILL, SCREEN_JUMP, SCREEN_RETURN, SCREEN_SELECT_FONT, SCREEN_SWITCH_NARROW,
  SCREEN_TEXT_AT, SCREEN_TEXT_INLINE, screenProgram,
} from '../../screens/screen.ts';
import {
  type BuiltScreen, type ModeRecordsPlace, ScreenRecordError, assertRebuilt, recordReading, withModeRecords,
} from '../../compose/screenrecords.ts';
import { ACTION_LIST_INDEX_OPCODE as CALL_OPCODE, modeRecords, taggedList } from '../../container/sections.ts';
import { ENTER_MODE } from '../../inventory/inventory.ts';
import { appendActionLists, ComposeError } from '../../shared/core.ts';
import { appendMode } from '../../shared/modes.ts';
import { type ValueReader, blobReader, codesFor, fontThatSpells, textGlyphs, textWidth } from '../../shared/spelling.ts';
import { CUT_MARK, longestCut, noteCutName } from '../../shared/cutnames.ts';
import { TOUCH_AREA_LENGTH, touchPages } from '../../container/tables.ts';
import { characterMap, decode } from '../../screens/text.ts';
import { type HitPart, hitPageAreasOf, hitPageRunOf, oneHitPagesPlace, withOneHitPages } from './hitpages.ts';
import { BACK_WORD_WIDTH, ONE_PAD_HEIGHT, ONE_PAD_WIDTH, ONE_WAY_BACK_MARK, padLineY } from './labels.ts';
import { DEVICE_PAGE_SLOTS, MODE_TITLE_WIDTH, pagingStyle, withHitPage } from './menus.ts';
import { describeOneActivityMenu, pageKeysOn } from './activitymenu.ts';
import { STATE_WRITE_BASE } from '../../container/actions.ts';
import { fontSets } from '../../screens/font.ts';
import { measureSet } from '../../drawing/fonttable.ts';
import { fillTarget, picturesByContent, withBankPictures } from '../../drawing/pictures.ts';
import { contentKey } from '../../screens/screencategories.ts';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../../inventory/touch.ts';
import { ONE_CHOICES, type OneChoices } from './choices.ts';
import { activityPadBox, colour565 } from './activitypictures.ts';
import { padsBehindBackground } from './activityscreen.ts';
import { type OneValueMapRole, oneValueMapRoles } from './caseprograms.ts';
import { CLOCK_HEADER_PROGRAMS, type ClockHeaderProgram, oneClockHeaderEntries } from './clockheader.ts';
import { describeOneDeviceLists, oneDeviceLists } from './devicelists.ts';
import { appendOneRedrawTimer } from './emptywiring.ts';
import { describeOneFixedScreens } from './fixedscreens.ts';
import { describeOneWiring } from './wiring.ts';
import {
  ARROWS, type BuiltTemplateScreens, CLICK, ENTER, type Entry, HEADER, LIST, MAP, lightOff,
  type Part, type Step, SWALLOW, TAG_ENTER, TAG_HEADER, TAG_LEAVE, TIMER_CANCEL, TIMER_START, type TemplateScreen,
  type TemplateScreensDescribed, type TemplateScreensSpec, buildTemplateScreens, chrome, describeTemplateScreens,
  font, leftHalf, named, owns, picture, press, rightHalf, templateSlotRoles, text,
} from './screentemplate.ts';
import { ONE_WORDS } from './words.ts';

// ---------------------------------------------------------------------------------------------------------
// The shape.

/** Pads to a page, the last page short. */
export const DEVICE_PAGE_PADS = DEVICE_PAGE_SLOTS.length;

/**
 * The key codes a device mode's own key map holds, each bound to a list or to nothing, on all 89 device modes of
 * the eighteen English compiles, 46 keys: the keypad's scans 1 to 40 but 34, 37 and 38, the
 * Activities, Off and Help keys as the welcome tour names them, and the touch codes 43 to 45 and 48 to 53. Not the page
 * arrows 46 and 47, which only a mode of one page holds, swallowed. Only keypad keys are ever bound: the two keys
 * below the screen (43, 44), 45 and the pads' codes (48 to 53) are bound to nothing, since the page list binds
 * those.
 */
export const DEVICE_MODE_SCANS: readonly number[] = [
  ...Array.from({ length: 31 }, (_, k) => k + 1), 32, 33, 35, 36, 39, 40, 43, 44, 45, 48, 49, 50, 51, 52, 53,
];

/** The words of the keys below the screen, in the language's words: Logitech's English on every English compile. */
const idleWord = (): string => ONE_WORDS.activitiesKey;
/** The click every touch button's list opens with, `0x75` with `0x0FCA`, `CLICK`'s opcode. */
const CLICK_OPCODE = 0x75;
const runningWords = (): readonly [string, string] => ONE_WORDS.currentActivityKey;
const rightWord = (): string => ONE_WORDS.devicesKey;
/** The rows the key words sit on: one line at 202, two lines at 196 and 207. */
const KEY_WORD_Y = 202;
const RUNNING_WORD_Y = [196, 207] as const;

/** A page's own number ends where the "/" starts, both on the counter's row. */
const COUNTER_Y = 18;
const SLASH_X = 18;

/** The fonts a device page selects, by role. */
export type DevicePageFont = `title ${string}` | 'count' | 'row' | 'left' | 'right';

/**
 * A device's title font is a role of its own, named by the device, where every other role is one font across the
 * device pages: on Logitech's compiles every device mode's title is in one font, so a description reads the same
 * font under each device's role, and a device composed onto a configuration whose title font cannot spell its name,
 * a Logitech compile that is not lettered in ours, takes another of that height that can, `withOneDevicePage`.
 */
export const titleRole = (name: string): DevicePageFont => `title ${name}`;

/** One device as a description gives it: what is not a number. */
export interface DevicePageDevice {
  /** Its name, the chrome's title. */
  name: string;
  /** Per page, per pad, the lines its label is drawn in; a pad with no lines draws its picture alone. */
  pages: string[][][];
  /** The hard keys its own key map binds to a list, ascending. */
  keys: number[];
  /** Whether every pad selects the pad font, our look, or the first pad alone, Logitech's. */
  selectEach: boolean;
  /**
   * Per page, per pad, whether the pad opens a subscreen, clicking and entering its mode, rather than clicking and
   * calling a command's list; absent where no pad does, which is every device page of Logitech's.
   */
  opens?: boolean[][];
  /**
   * Where the mode is a subscreen, the word its left key below the screen draws: `<` and the name of the screen it goes
   * back to, `backWord`, which the key clicks and enters, as Logitech's favourites page on the One goes back from that
   * key. Absent on a device's own pages, whose left key goes back to the activities.
   */
  back?: string;
}

/** The font roles a device of `pages` pages selects: the counter's only on a mode of several. */
function fontRoles(device: DevicePageDevice): DevicePageFont[] {
  return [titleRole(device.name), 'row', 'left', 'right', ...(device.pages.length > 1 ? ['count' as const] : [])];
}

/**
 * Which number of the configuration's each step of the template takes, its role, as in `activitymenu.ts`: a number
 * step's own, `named`, and every list step by this table. A list of the device's own is walked twice on a page, in
 * the page list and in its copy, and the copy's takes the role with " copy" after it. Module local, since the
 * constant steps tagged here are shared with other modules, which never see this table.
 */
const ROLE = new WeakMap<Step, string>();
const roled = <S extends Step>(step: S, role: string): S => {
  ROLE.set(step, role);
  return step;
};
/** An off list's state write, the last step of `[3F C0a0, 3F C0b0, write 0]` and of the one light form. */
const offWrite = (list: Step): Step => {
  if (list.kind !== 'owns') throw new ScreenRecordError('an off list is a list of its own');
  return list.steps[list.steps.length - 1] as Step;
};

/**
 * The roles a composed device takes from the configuration's own device modes rather than numbering afresh: the
 * remote's lists, timers, value maps, programs and variables, the same on every device mode of a compile. Every
 * other list is the device's own.
 */
const SHARED_ROLES = new Set([
  'timer', 'page keys on', 'light 4 on', 'light 6 on', 'header 1', 'header 2', 'header 3', 'chrome 1', 'chrome 2', 'chrome 3',
  'activities', 'devices', 'running', 'page keys off', 'page keys variable', 'light 4 off', 'light 4 variable',
  'light 6 off', 'light 6 variable',
]);

/**
 * The lists switching off the key lights a device mode lights, in the form Logitech's compiles take: keys 4 and 6 alone
 * and the pair 2 and 0, which on a mode of several pages is lit too, the page keys of device mode; the activity menu's
 * are 3 and 1, 5 and 7, `screentemplate.ts`. Measured on all 89 device modes, which call them in this order on leaving
 * and the matching on lists in this order on entering. One copy each, roled once, so a list two device modes reach is
 * built by each alike.
 */
const LIGHT_4_OFF = lightOff(4);
const LIGHT_6_OFF = lightOff(6);
const PAGE_KEYS_OFF = lightOff(2, 0);
const OFF_LISTS = (() => {
  roled(LIGHT_4_OFF, 'light 4 off');
  roled(offWrite(LIGHT_4_OFF), 'light 4 variable');
  roled(LIGHT_6_OFF, 'light 6 off');
  roled(offWrite(LIGHT_6_OFF), 'light 6 variable');
  roled(PAGE_KEYS_OFF, 'page keys off');
  roled(offWrite(PAGE_KEYS_OFF), 'page keys variable');
  return [LIGHT_4_OFF, LIGHT_6_OFF, PAGE_KEYS_OFF];
})();

/** Where pad `k` of a page sits; each line of its label starts in y at `padLineY`. */
function padPlace(k: number): readonly [number, number] {
  return DEVICE_PAGE_SLOTS[k] as readonly [number, number];
}

/**
 * The device as a template screen: the measured shape, every number a step with its role. A device with no pad
 * at all still has a page, as every mode does: one is in the corpus, `compiled_protocols_3`'s Wii, mode 219, and
 * its page draws the keys alone.
 */
export function devicePageScreen(device: DevicePageDevice): TemplateScreen<DevicePageFont> {
  const pages = Math.max(1, device.pages.length);
  const bound = new Set(device.keys);
  // In the order inserted, which settles the tags that share a bucket, `keyListOrderInserted`: tag 0x06 shares one with
  // scan 15's 0x8F, 0x07 with scan 14's 0x8E and 0x2D with scan 36's 0xA4. On a mode of several pages each handler is
  // stored after its key; on a mode of one page, laid out in the same 128 buckets, 0x06 and 0x07 are stored before
  // theirs and 0x2D still after, on all 89 device modes. Head insertion gives that if the handlers went in before the
  // keys on the first, and on the second the header handler before them and the other two after: the stored order is
  // measured, and this insertion order is one that reproduces it, inferred.
  const handlers: Entry[] = [
    [TAG_ENTER, roled(owns(named(TIMER_START, 'timer'), named(LIST, 'light 4 on'), named(LIST, 'light 6 on'),
      ...(pages > 1 ? [named(LIST, 'page keys on')] : [])), 'enter')],
    [TAG_LEAVE, roled(owns(named(TIMER_CANCEL, 'timer'), ...OFF_LISTS), 'leave')],
    [TAG_HEADER, roled(HEADER, 'header')],
  ];
  const keys: Entry[] = [
    // A mode of one page swallows the page arrows, so the firmware turns to no page; one of several leaves them to the
    // firmware.
    ...(pages === 1 ? ARROWS : []),
    ...DEVICE_MODE_SCANS.map((scan): Entry => [press(scan), bound.has(scan) ? named(LIST, `key ${scan}`) : SWALLOW]),
  ];
  const own = pages === 1 ? [handlers[2] as Entry, ...keys, handlers[0] as Entry, handlers[1] as Entry] : [...handlers, ...keys];
  const head = chrome<DevicePageFont>(device.name, pages, { title: titleRole(device.name), count: 'count' });
  // The chrome queues a list of the device's own, made inside `chrome`, so its role is given here.
  for (const part of head) if (part.op === 'queue' && part.step.kind === 'owns') roled(part.step, 'chrome list');
  const padsOf = (p: number): string[][] => device.pages[p] ?? [];
  return {
    name: `${device.back === undefined ? 'Device' : 'Subscreen'} ${device.name}`,
    own,
    ownInserted: true,
    chrome: head,
    pages: Array.from({ length: pages }, (_, p) => {
      const pads = padsOf(p);
      const codes = [48, 49, 50, 51, 52, 53, 43, 44];
      // A pad clicks and calls its command, or, opening a subscreen, clicks and enters the subscreen's mode, as a
      // touch button of Logitech's opens a screen, with nothing in between.
      const padStep = (k: number): Step => (device.opens?.[p]?.[k] === true
        ? owns(CLICK, named(ENTER, `opens ${p} ${k}`))
        : owns(CLICK, named(LIST, `command ${p} ${k}`)));
      const list: Entry[] = [
        ...pads.map((_, k): Entry => [press(codes[k] as number), roled(padStep(k), `pad ${p} ${k}`)]),
        // The left key bound straight to the value map that says which screen it goes back to; on a
        // subscreen it clicks and enters the screen it goes back to, as the favourites page's "Commands" does.
        device.back === undefined
          ? [press(codes[pads.length] as number), named(MAP, 'activities')]
          : [press(codes[pads.length] as number), roled(owns(CLICK, named(ENTER, 'back')), `back key ${p}`)],
        [press(codes[pads.length + 1] as number), roled(owns(CLICK, named(MAP, 'devices')), `devices key ${p}`)],
      ];
      const padParts: Part<DevicePageFont>[] = pads.flatMap((lines, k) => {
        const [x, y] = padPlace(k);
        return [
          picture(x, y),
          ...(k === 0 || device.selectEach ? [font<DevicePageFont>('row')] : []),
          ...lines.map((line, j) => text(line, { in: [x, ONE_PAD_WIDTH] }, padLineY(y, lines.length, j))),
        ];
      });
      const tail: Part<DevicePageFont>[] = [
        font('right'), rightHalf(rightWord(), KEY_WORD_Y),
        ...(pages > 1 ? [font<DevicePageFont>('count'), text(String(p + 1), { endAt: SLASH_X }, COUNTER_Y), text('/', SLASH_X, COUNTER_Y)] : []),
      ];
      // A subscreen's left key draws the name of the screen it goes back to, whatever runs.
      if (device.back !== undefined) {
        return { list, parts: [{ op: 'chrome' }, ...padParts, font<DevicePageFont>('left'), leftHalf(device.back, KEY_WORD_Y), ...tail] };
      }
      const below: Part<DevicePageFont> = {
        op: 'switch', role: 'running',
        arms: [
          { match: 0, parts: [font('left'), leftHalf(idleWord(), KEY_WORD_Y)] },
          { match: 1, parts: [font('left'), ...runningWords().map((word, j) => leftHalf(word, RUNNING_WORD_Y[j] as number))] },
        ],
        then: tail,
      };
      return { list, parts: [{ op: 'chrome' }, ...padParts, below] };
    }),
  };
}

/** A page's hit page as the hit page rules give it: its pads in reading order, then the two keys. */
function pageHitParts(pads: number): HitPart[] {
  return [
    ...Array.from({ length: pads }, (_, k): HitPart => {
      const [x, y] = padPlace(k);
      return { button: [x, y, ONE_PAD_WIDTH] };
    }),
    'left', 'right',
  ];
}

// ---------------------------------------------------------------------------------------------------------
// The description.

/** A page's touch codes in the order its pads and then its two keys take them, by the hit page rules. */
const PAGE_CODES: readonly number[] = [48, 49, 50, 51, 52, 53, 43, 44];

/** The mode a page's list enters on `code`: where the list it binds there is the click and an `0x7E`, and nothing else. */
function enteredOn(c: Container, list: number, code: number): number | undefined {
  const entry = (taggedList(c, list)?.entries ?? []).find((one) => one.tag === press(code) && one.opcode === CALL_OPCODE);
  const body = entry === undefined ? undefined : (c.actionLists() ?? [])[entry.operand];
  if (body?.length !== 2 || body[0]?.opcode !== CLICK_OPCODE || body[1]?.opcode !== ENTER_MODE) return undefined;
  return body[1].operand;
}

/**
 * The device modes of a configuration, ascending: the modes its device lists enter, one per device, `devices`, and the
 * subscreens their pages open, each a mode a pad of a device page or of another subscreen clicks and enters. No pad of
 * Logitech's device pages enters a mode, every one clicking and calling its command, so on their compiles these are the
 * device lists' modes alone. A subscreen whose mode the table does not hold yet, one a composer is about to add, is
 * left out.
 */
export function oneDeviceModes(c: Container): number[] {

  const found = new Set(devices(c).flatMap((one) => (one.mode === undefined ? [] : [one.mode])));
  const records = modeRecords(c) ?? [];
  const walk = [...found];

  while (walk.length > 0) {

    const mode = walk.shift() as number;

    for (const page of records[mode]?.pages ?? []) {
      for (const code of PAGE_CODES) {
        const entered = enteredOn(c, page.list, code);
        if (entered === undefined || entered >= records.length || found.has(entered)) continue;
        found.add(entered);
        walk.push(entered);
      }
    }

  }

  return [...found].sort((a, b) => a - b);

}

/**
 * **The subscreens of a configuration's device pages**, ascending: the modes `oneDeviceModes` reaches through a pad that
 * clicks and enters a mode, beyond the device lists' own. None on Logitech's compiles.
 */
export function oneDeviceSubscreens(c: Container): number[] {
  const listed = new Set(devices(c).flatMap((one) => (one.mode === undefined ? [] : [one.mode])));
  return oneDeviceModes(c).filter((mode) => !listed.has(mode));
}

/**
 * What a device mode draws that is not a number, read off its pages: the title, each pad's label lines, which keys
 * its own map binds, and whether every pad selects its font. The glyph codes read are the description's, `at`
 * collecting every offset; the template then holds the rest of the mode to the measured shape.
 */
function readDevice(c: Container, mode: number, read: ValueReader, at: Set<number>): DevicePageDevice {
  const map = characterMap(c);
  const record = modeRecords(c)?.[mode];
  if (map === undefined || record === undefined) throw new ScreenRecordError(`device mode ${mode} does not read`);
  const spelled = (one: { opcode: number; start: number; operands: Uint8Array }): string => {
    const glyphs = textGlyphs(c, one as Parameters<typeof textGlyphs>[1]);
    if (glyphs === undefined) throw new ScreenRecordError(`device mode ${mode} draws a text that does not spell`);
    const from = one.opcode === SCREEN_TEXT_INLINE ? one.start + 3 : c.blobOffsetOf(u24(one.operands, 2));
    if (from === undefined) throw new ScreenRecordError(`device mode ${mode} draws a text outside the configuration`);
    const codes = Uint8Array.from(glyphs, (_, k) => {
      at.add(from + k);
      return read(from + k);
    });
    return decode(codes, map);
  };
  let name: string | undefined;
  let selectEach = true;
  let pads = 0;
  // A subscreen's pages draw the word of its way back where a device's own switch on the running activity: the first
  // text below the pads, on the keys' row.
  const backs: (string | undefined)[] = [];
  const pages = record.pages.map((page) => {
    const program = screenProgram(c, page.program) ?? [];
    const call = program.find((one) => one.opcode === SCREEN_CALL);
    if (name === undefined && call?.targets[0] !== undefined) {
      const title = screenProgram(c, call.targets[0])?.find((one) => one.opcode === SCREEN_TEXT_INLINE || one.opcode === SCREEN_TEXT_AT);
      if (title !== undefined) name = spelled(title);
    }
    const switched = program.some((one) => one.opcode === SCREEN_SWITCH_NARROW);
    let back: string | undefined;
    // Every text inside the pad drawn last is a line of its label, up to the switch that draws the keys' words.
    const out: string[][] = [];
    for (const one of program) {
      if (one.opcode === SCREEN_SWITCH_NARROW) break;
      if (!switched && (one.opcode === SCREEN_TEXT_INLINE || one.opcode === SCREEN_TEXT_AT) && one.operands[1] === KEY_WORD_Y) {
        back = spelled(one);
        break;
      }
      if (one.opcode === SCREEN_DRAW_IMAGE) {
        const k = DEVICE_PAGE_SLOTS.findIndex(([x, y]) => one.operands[0] === x && one.operands[1] === y);
        if (k !== out.length) throw new ScreenRecordError(`device mode ${mode} draws a picture at (${one.operands[0]}, ${one.operands[1]}) where pad ${out.length + 1} goes`);
        out.push([]);
      } else if (one.opcode === SCREEN_TEXT_INLINE || one.opcode === SCREEN_TEXT_AT) {
        const pad = out.at(-1);
        const [x, y] = padPlace(out.length - 1);
        const [tx, ty] = [one.operands[0] as number, one.operands[1] as number];
        if (pad === undefined || tx < x || tx >= x + ONE_PAD_WIDTH || ty < y || ty >= y + ONE_PAD_HEIGHT) {
          throw new ScreenRecordError(`device mode ${mode} draws a text at (${tx}, ${ty}) outside its pads`);
        }
        pad.push(spelled(one));
      }
      // A pad after the first whose picture no select follows makes the page Logitech's, a select once a page.
      if (one.opcode === SCREEN_DRAW_IMAGE && out.length > 1) {
        const next = program[program.indexOf(one) + 1];
        if (next?.opcode !== SCREEN_SELECT_FONT) selectEach = false;
      }
    }
    pads += out.length;
    backs.push(back);
    return out;
  });
  if (name === undefined) throw new ScreenRecordError(`device mode ${mode} draws no title`);
  const back = backs[0];
  if (backs.some((one) => one !== back)) throw new ScreenRecordError(`device mode ${mode} draws a way back on some pages only`);
  const keys = record.entries.filter((one) => one.tag >= 0x80 && DEVICE_MODE_SCANS.includes(one.tag & 0x3f) && one.opcode !== 0)
    .map((one) => one.tag & 0x3f).sort((a, b) => a - b);
  // Which pads open a subscreen, read off each page's list by the pad's code: the structure, opcodes only, the mode each
  // enters being the template engine's to read.
  const opens = pages.map((onPage, p) => onPage.map((_, k) => enteredOn(c, (record.pages[p] as { list: number }).list, PAGE_CODES[k] as number) !== undefined));
  // A mode whose every page holds one pad at most says nothing about the selects; it is read as Logitech's, which
  // builds the same bytes.
  return {
    name,
    pages,
    keys,
    selectEach: selectEach && pages.some((page) => page.length > 1),
    ...(opens.some((onPage) => onPage.includes(true)) ? { opens } : {}),
    ...(back === undefined ? {} : { back }),
  };
}

export interface OneDevicePagesSpec {
  /** The devices in mode order, the setup's. */
  devices: DevicePageDevice[];
  /** Their numbering, pictures, fonts, hit pages and homes, the template engine's description of them. */
  screen: TemplateScreensSpec<DevicePageFont>;
}

export interface OneDevicePagesPlace {
  screens: ModeRecordsPlace;
  hits: ReturnType<typeof oneHitPagesPlace>;
}

export interface OneDevicePagesDescribed {
  spec: OneDevicePagesSpec;
  place: OneDevicePagesPlace;
  described: Set<number>;
  structure: Set<number>;
  regions: { from: number; to: number; what: string }[];
}

/**
 * Read off a configuration what a composer would supply for its device pages, and where their pieces sat: each
 * device's name, labels and bound keys, then every device mode against the template for it, then each page's hit
 * page. Refuses a mode that is not the measured shape, a font two places of one role disagree on, and, at the
 * build, a page whose hit page is not the rules' page for it. `layout` is `takeApart(c)`; `read` is where every
 * value is taken from, so a caller can blind every byte the description does not read. `modes` chooses the device
 * modes, all of them by default.
 */
export function describeOneDevicePages(
  c: Container, layout: ContainerLayout, read: ValueReader = blobReader(c), modes: readonly number[] = oneDeviceModes(c),
): OneDevicePagesDescribed {
  const names = new Set<number>();
  const found = modes.map((mode) => readDevice(c, mode, read, names));
  const roles = [...new Set(found.flatMap(fontRoles))];
  const d: TemplateScreensDescribed<DevicePageFont> = describeTemplateScreens(c, layout, found.map(devicePageScreen), modes, roles, read);
  for (const at of names) d.described.add(at);
  // Each page's hit page: the rules' page at the index its page record's lead names. Its areas and header are this
  // builder's; the table is the hit pages builder's, `hitpages.ts`, which builds it over every page.
  const map = touchPages(c);
  if (map === undefined) throw new ScreenRecordError('the configuration has no touch map');
  new Set(d.spec.screens.flatMap((one) => one.leads)).forEach((index) => {
    const page = map.records[index];
    if (page === undefined) throw new ScreenRecordError(`a device page names hit page ${index} of a table of ${map.records.length}`);
    const first = page.start - TOUCH_AREA_LENGTH * page.areas.length;
    for (let k = first; k < page.start + page.length; k += 1) d.structure.add(k);
    d.regions.push({ from: first, to: page.start + page.length, what: `a device page's hit page ${index}` });
  });
  return {
    spec: { devices: found, screen: d.spec },
    place: { screens: d.place, hits: oneHitPagesPlace(c, layout) },
    described: d.described, structure: d.structure, regions: d.regions,
  };
}

// ---------------------------------------------------------------------------------------------------------
// The builder.

export interface BuiltOneDevicePages {
  screens: BuiltTemplateScreens;
  /** Each page's hit page as its run, by the index its page names. */
  hits: Map<number, ContainerPiece[]>;
}

/**
 * The device pages built from a description: the screens by the template engine, each page's hit page by section
 * 417's rules. Refuses two pages of different shapes named to one hit page.
 */
export function buildOneDevicePages(c: Container, spec: OneDevicePagesSpec): BuiltOneDevicePages {
  const screens = buildTemplateScreens(c, spec.screen, spec.devices.map(devicePageScreen));
  const hits = new Map<number, ContainerPiece[]>();
  const shapes = new Map<number, string>();
  spec.screen.screens.forEach((described, s) => {
    described.leads.forEach((index, p) => {
      const pads = (spec.devices[s] as DevicePageDevice).pages[p]?.length ?? 0;
      const areas = hitPageAreasOf(pageHitParts(pads), `a device page of ${pads} pads`);
      const shape = JSON.stringify(areas);
      const was = shapes.get(index);
      if (was !== undefined && was !== shape) throw new ScreenRecordError(`two device pages of other shapes are both hit page ${index}`);
      shapes.set(index, shape);
      if (was === undefined) hits.set(index, hitPageRunOf(areas));
    });
  });
  return { screens, hits };
}

/** A layout with the device pages and their hit pages swapped for the built ones, where the configuration's sat. */
export function withOneDevicePages(layout: ContainerLayout, built: BuiltOneDevicePages, place: OneDevicePagesPlace): ContainerLayout {
  // The hit pages first: `withModeRecords` makes every piece afresh, so the hit pages' place, read off `layout`,
  // names pieces only `layout` holds.
  return withModeRecords(withOneHitPages(layout, { runs: built.hits }, place.hits), built.screens, place.screens);
}

/** Describe, build and put back, and compare every byte with the configuration's. */
export function checkOneDevicePages(c: Container, read?: ValueReader): {
  devices: number; pages: number; pads: number; lists: number; hitPages: number; described: number; structure: number;
} {
  const layout = takeApart(c);
  const d = describeOneDevicePages(c, layout, read);
  const built = buildOneDevicePages(c, d.spec);
  assertRebuilt(layOutContainer(withOneDevicePages(layout, built, d.place)).bytes, c, d.regions);
  return {
    devices: d.spec.devices.length,
    pages: d.spec.devices.reduce((sum, one) => sum + one.pages.length, 0),
    pads: d.spec.devices.reduce((sum, one) => sum + one.pages.reduce((n, page) => n + page.length, 0), 0),
    lists: built.screens.lists.size, hitPages: built.hits.size, described: d.described.size, structure: d.structure.size,
  };
}

// ---------------------------------------------------------------------------------------------------------
// Numbering by role, for a device the configuration does not hold yet.

/** The role of each number a device's template takes, in the order it takes them, by this module's `ROLE`: `templateSlotRoles`. */
function slotRoles(screen: TemplateScreen<DevicePageFont>): { role: string; list: boolean }[] {
  return templateSlotRoles(screen, ROLE, 'a device page');
}

/** The role of each number a device's template takes, in the order its description holds them. */
export function devicePageSlotRoles(device: DevicePageDevice): string[] {
  return slotRoles(devicePageScreen(device)).map(({ role }) => role);
}

/**
 * The shared roles' values over every device a description holds, `SHARED_ROLES`: the numbers every device mode of
 * a compile takes alike. Refuses a role two devices hold as two values.
 */
function sharedRoles(spec: OneDevicePagesSpec): Map<string, number> {
  const roles = new Map<string, number>();
  spec.devices.forEach((device, s) => {
    const numbers = (spec.screen.screens[s] as TemplateScreensSpec['screens'][number]).numbers;
    const slots = slotRoles(devicePageScreen(device));
    if (slots.length !== numbers.length) throw new ScreenRecordError(`${device.name}'s page takes ${slots.length} numbers and its description holds ${numbers.length}`);
    slots.forEach(({ role }, k) => {
      if (!SHARED_ROLES.has(role)) return;
      const value = numbers[k] as number;
      const was = roles.get(role);
      if (was !== undefined && was !== value) throw new ScreenRecordError(`the device pages hold ${value} as their ${role} where they also hold ${was}`);
      roles.set(role, value);
    });
  });
  return roles;
}

// ---------------------------------------------------------------------------------------------------------
// A device's pages added on the composed path.

/**
 * A pad of a composed device: its label laid out in lines, `oneLabelLines`, and the list of the command it sends, or the
 * mode of the subscreen it opens.
 */
export type ComposedPad =
  | { lines: string[]; command: number }
  | { lines: string[]; opens: number };

/**
 * Where a page `withOneDevicePage` builds is a subscreen of a device's page: the name of the device it is a subscreen
 * of, which a cut title is reported under, and the screen its left key goes back to, by the name that key draws and by
 * its mode.
 */
export interface OneSubscreenPlace {
  readonly owner: string;
  readonly back: { readonly name: string; readonly mode: number };
  /**
   * The subscreen's own colour as its document states it, `#rrggbb`: its chrome fills the screen with it in place of
   * the background the device pages draw, and its pads are our box smoothed against it. Left out, the subscreen draws
   * the device pages' background, as every subscreen did before a document could state one.
   */
  readonly colour?: string;
}

/** A stand in page program's length: the chrome's call, a switch of two arms, its join and its two arms. */
const STAND_IN_PAGE = 4 + 12 + 1 + 4 + 4;

/**
 * A device's pages put on the configuration as a mode of their own, built by `devicePageScreen` in our look:
 * `composeOneDeviceScreen`'s middle, in place of copying the
 * frame off an existing device page and binding the keys below the screen as that page binds them.
 *
 * 1. **The device pages as they are, described**, `describeOneDevicePages`, and their shared numbering read by
 *    role, `sharedRoles`: the timer, the light lists, the value maps the keys below the screen map through, the
 *    variable the switch reads, the header and chrome programs. A mode of several pages where none is held calls
 *    the wiring's list lighting the page keys, `pageKeysOn`, and draws its counter in the paging font.
 * 2. **The device described**: its name as its title draws it, cut short with `..` where it is wider than the title's
 *    place, `devicePageTitle`, which the build reports; its pads six to a page, each a click and a call of its command,
 *    the hard keys `keys` binds (the device's own map), our select before every pad, `selectEach`; its pictures the
 *    configuration's own, the background its device pages' chrome draws and each pad place's picture, which the look
 *    then points at our boxes; its fonts the device pages'.
 * 3. **Numbered**: the shared roles' values, the keys' and the pads' commands, and every list of the device's own
 *    the next free base slot 10 index in the order the template takes them.
 * 4. **Its hit pages**: the table's page of each page's shape, or one appended, `withHitPage`.
 * 5. **Made room for**: the new lists appended as built, then the mode, `appendMode`, with its own key map, page
 *    lists and copies as built and stand in programs of the built pages' shape, a chrome's call and a switch whose
 *    two arms jump to its join, so the record reads as one this builds.
 * 6. **Built and put in place**, every piece read off the grown configuration by `recordReading`.
 *
 * `mode` is the next free mode, which the caller's menu row already enters.
 */
export function withOneDevicePage(
  into: Container, mode: number, label: string, pads: readonly ComposedPad[], keys: ReadonlyMap<number, number>,
  choices: OneChoices = ONE_CHOICES, subscreen?: OneSubscreenPlace,
): Container {
  // 1. The device pages as they are; on a configuration holding none, the empty One, what the first one takes from the
  // configuration's other screens, `firstDevicePage`, with the timer and the pad
  // picture it brings added.
  const heldModes = oneDeviceModes(into);
  const opening = heldModes.length === 0 ? firstDevicePage(into, choices) : undefined;
  const start = opening?.container ?? into;
  const held = opening === undefined ? describeOneDevicePages(start, takeApart(start), blobReader(start), heldModes) : undefined;
  const roles = opening?.roles ?? sharedRoles((held as OneDevicePagesDescribed).spec);
  const fonts = { ...(opening?.fonts ?? (held as OneDevicePagesDescribed).spec.screen.fonts) } as Partial<Record<DevicePageFont, number>>;
  // A text a held page draws by reference to a copy elsewhere is drawn so again; the first device's are inline.
  const homes = held?.spec.screen.homes ?? new Map<string, PieceTarget>();
  // The mode whose chrome draws the background a device page takes: the first held device's, or for the first device
  // the idle device list's, whose chrome draws the same background on the empty One.
  const chromeMode = opening?.chromeMode ?? (heldModes[0] as number);

  // 2. The device.
  const pages: string[][][] = [];
  for (let first = 0; first < pads.length; first += DEVICE_PAGE_PADS) pages.push(pads.slice(first, first + DEVICE_PAGE_PADS).map((pad) => [...pad.lines]));
  // A subscreen of no entry is a page of its two keys alone, as a device page of no pad is; a device's own has one.
  if (pages.length === 0 && subscreen === undefined) throw new ComposeError('a device page has at least one pad');
  if (pages.length === 0) pages.push([]);
  const unknown = [...keys.keys()].filter((scan) => !DEVICE_MODE_SCANS.includes(scan));
  if (unknown.length > 0) throw new ComposeError(`a device mode binds no key of scan ${unknown.join(', ')}`);
  // The title in the device pages' title font where it spells the name, and otherwise in another of its height
  // that does, `fontThatSpells`: a Logitech compile's title font holds only the letters of its own devices' names.
  // A name wider than the title's place is drawn cut short, `devicePageTitle`, and the device is described by the
  // title it draws, as a description reads a device off its pages.
  const map = characterMap(start);
  const heldDevice = held?.spec.devices[0];
  const heldTitle = opening?.title ?? (heldDevice === undefined ? undefined : fonts[titleRole(heldDevice.name)]);
  if (map === undefined || heldTitle === undefined) throw new ComposeError('no device page shows which font a title is drawn in');
  const title = devicePageTitle(start, map, label, fonts[titleRole(label)] ?? fontThatSpells(start, map, label, heldTitle), heldTitle);
  fonts[titleRole(title.text)] ??= title.font;
  // A subscreen's way back draws `<` and the name of the screen above on the left key, cut short where wider than the
  // key holds.
  const back = subscreen === undefined ? undefined : backWord(start, map, subscreen.back.name, fonts.left);
  const opens = pages.map((page, p) => page.map((_, k) => 'opens' in (pads[DEVICE_PAGE_PADS * p + k] as ComposedPad)));
  const device: DevicePageDevice = {
    name: title.text,
    pages,
    keys: [...keys.keys()].sort((a, b) => a - b),
    selectEach: true,
    ...(opens.some((page) => page.includes(true)) ? { opens } : {}),
    ...(back === undefined ? {} : { back }),
  };
  if (pages.length > 1 && !roles.has('page keys on')) {
    const variable = roles.get('page keys variable');
    if (variable === undefined) throw new ComposeError('no device page says which variable the page keys\' lights write');
    roles.set('page keys on', pageKeysOn(start, variable, [2, 0]));
  }
  if (pages.length > 1 && fonts.count === undefined) {
    const style = pagingStyle(start);
    if (style.counterFont !== style.totalFont) throw new ComposeError('the configuration draws its page numbers and its page totals in two fonts, and a device page draws both in one');
    fonts.count = style.counterFont;
  }
  const screen = devicePageScreen(device);

  // 3. Numbered.
  const firstList = (start.actionLists() ?? []).length;
  let nextList = firstList;
  const given = new Map<string, number>();
  const numbers = slotRoles(screen).map(({ role, list }) => {
    const shared = roles.get(role);
    if (shared !== undefined) return shared;
    const key = /^key (\d+)$/.exec(role);
    if (key !== null) return keys.get(Number(key[1])) as number;
    const command = /^(command|opens) (\d+) (\d+)$/.exec(role);
    if (command !== null) {
      const pad = pads[DEVICE_PAGE_PADS * Number(command[2]) + Number(command[3])] as ComposedPad;
      return 'opens' in pad ? pad.opens : pad.command;
    }
    if (role === 'back' && subscreen !== undefined) return subscreen.back.mode;
    const made = given.get(role);
    if (made !== undefined) return made;
    // A shared role is the configuration's, except an off list the first device finds nowhere else, which it numbers
    // as its own, as a device after it then shares, `firstDevicePage`.
    if (!list || (SHARED_ROLES.has(role) && opening?.fresh.has(role) !== true)) {
      throw new ComposeError(`a device page takes a number, its ${role}, the configuration does not say`);
    }
    given.set(role, nextList);
    return nextList++;
  });

  // 4. The hit pages, each page's shape found in the table or appended.
  let c = start;
  const leads = pages.map((page) => {
    const wanted = hitPageAreasOf(pageHitParts(page.length), `a device page of ${page.length} pads`);
    const grown = withHitPage(c, wanted.map(({ area, code }) => [code, { ...area, code, self: 0, address: 0 }] as const));
    c = grown.container;
    return grown.lead;
  });

  // 5. Room. Built once for the lists' and the pages' bytes, which no picture changes, so a held picture stands in
  // for every one, or on the first device a fill, which sizes nothing that is kept.
  const stand = opening === undefined ? held?.spec.screen.screens[0]?.pictures[0] : fillTarget(SCREEN_WIDTH, SCREEN_HEIGHT, 0);
  if (stand === undefined) throw new ComposeError('the device pages draw no picture');
  const padCount = pages.reduce((sum, page) => sum + page.length, 0);
  const specWith = (pictures: PieceTarget[], with_: Map<string, PieceTarget>): TemplateScreensSpec<DevicePageFont> => ({
    fonts: fonts as Record<DevicePageFont, number>, homes: with_, screens: [{ mode, leads, pictures, numbers: [...numbers] }],
  });
  const first = buildTemplateScreens(c, specWith(Array<PieceTarget>(1 + padCount).fill(stand), homes), [screen]);
  const fresh = [...first.lists.keys()].filter((index) => index >= firstList).sort((a, b) => a - b);
  if (fresh.length !== nextList - firstList || fresh.some((index, k) => index !== firstList + k)) {
    throw new ComposeError('a device page\'s new lists are not the next free indices in order');
  }
  const appended = appendActionLists(c, fresh.map((index) => {
    const bytes = (first.lists.get(index) as ContainerPiece).bytes;
    return Array.from({ length: bytes[0] as number }, (_, k): [number, number] =>
      [(bytes[1 + 3 * k] as number) | ((bytes[2 + 3 * k] as number) << 8), bytes[3 + 3 * k] as number]);
  }));
  if (appended.first !== firstList) throw new ComposeError(`a device page's new lists start at ${appended.first}, not ${firstList}`);
  c = parse(appended.bytes);
  const made = first.screens[0] as BuiltScreen;
  const ownBytes = made.own.bytes;
  if (ownBytes.length !== 1 + 4 * (ownBytes[0] as number)) throw new ComposeError('a device mode\'s own key map is not in the narrow form');
  const entries = Array.from({ length: ownBytes[0] as number }, (_, k) => ({
    tag: ownBytes[1 + 4 * k] as number,
    operand: (ownBytes[2 + 4 * k] as number) | ((ownBytes[3 + 4 * k] as number) << 8),
    opcode: ownBytes[4 + 4 * k] as number,
  }));
  const running = roles.get('running');
  if (running === undefined && back === undefined) throw new ComposeError('no device page says which variable tells an activity is running');
  c = appendMode(c, mode, entries, made.lists.map((one) => one.bytes), (_, headAt) => ({
    // The stand in chrome returns at once; each page calls it, then switches on the running variable, whose two
    // arms jump to the join, which ends: the built page's pieces one for one, so `withModeRecords` replaces them. A
    // subscreen's page draws no switch, so its stand in calls the chrome and ends.
    head: { length: 1, build: () => Uint8Array.of(SCREEN_RETURN) },
    pages: back !== undefined ? pages.map(() => ({
      length: 5,
      build: () => Uint8Array.from([SCREEN_CALL, headAt & 0xff, (headAt >> 8) & 0xff, headAt >> 16, SCREEN_END]),
    })) : pages.map((_, p) => {
      const at = headAt + 1 + p * (STAND_IN_PAGE + 7);
      const join = at + 16;
      const u = (address: number): number[] => [address & 0xff, (address >> 8) & 0xff, address >> 16];
      return {
        length: STAND_IN_PAGE,
        build: () => Uint8Array.from([
          SCREEN_CALL, ...u(headAt),
          SCREEN_SWITCH_NARROW, running as number, 2, 0, ...u(join + 1), 1, ...u(join + 5), 0,
          SCREEN_END,
          SCREEN_JUMP, ...u(join), SCREEN_JUMP, ...u(join),
        ]),
      };
    }),
  }), { copies: made.copies, leads });

  // A subscreen in a colour of its own: our pad box smoothed against the colour, in the bank before anything is read
  // below, since the bank sits in front of the programs and growing it moves them.
  const ownColour = subscreen?.colour === undefined ? undefined : colour565(subscreen.colour);
  const colouredPad = ownColour === undefined ? undefined : activityPadBox(choices.deviceBox, ownColour);
  if (colouredPad !== undefined) c = withBankPictures(c, [colouredPad]).container;

  // 6. Built over the grown configuration with every device mode it held and put in place, every piece read off it:
  // the device pages are built together, as the builder on the path builds them, because a text the new pages draw
  // that a held page draws inline is drawn by reference to that copy, the template's one inline copy,
  // and only a build of them all knows the held pages' copies.
  const layout = takeApart(c);
  const again = describeOneDevicePages(c, layout, blobReader(c), heldModes);
  const reading = recordReading(c, layout, blobReader(c));
  const f = reading.frame(screen.name, mode);
  const extras = back !== undefined ? [] : f.pages.flatMap((page) => {
    const call = page.program.at(-1);
    if (call?.opcode !== SCREEN_SWITCH_NARROW) throw new ComposeError('a stand in device page does not end on its switch');
    const join = call.targets[0] === undefined ? undefined : screenProgram(c, call.targets[0])?.at(-1)?.targets[0];
    if (join === undefined) throw new ComposeError('a stand in device page\'s switch does not join');
    return [join, ...call.targets].map((address, k) => reading.program(address, `${screen.name}'s stand in ${k}`).piece);
  });
  const stands = reading.placeOf(screen.name, f, extras);
  // The pictures, read off the grown configuration: the background `chromeMode`'s chrome draws, a picture or the fill
  // drawn in its place, and each pad place's picture as the held device pages draw it, the first page drawing that
  // place; the first device's pads all draw the pad box it brought, found by its content.
  const records = modeRecords(c) ?? [];
  const background = backgroundOf(c, records[chromeMode]?.pages[0]?.program);
  if (background === undefined) throw new ComposeError('the device pages draw no background to take');
  const ownPad = opening === undefined ? undefined : picturesByContent(c).get(contentKey(opening.pad))?.[0];
  if (opening !== undefined && ownPad === undefined) throw new ComposeError('the first device page\'s pad picture left the bank');
  const drawnAt = DEVICE_PAGE_SLOTS.map(([x, y]) => {
    if (ownPad !== undefined) return ownPad;
    for (const m of heldModes) {
      for (const page of records[m]?.pages ?? []) {
        const found = pictureAt(c, page.program, x, y);
        if (found !== undefined) return found;
      }
    }
    return undefined;
  });
  // A place no held page draws, where the held devices' pages hold fewer pads than this one, takes the one pad picture
  // the held pages draw at every place they draw, as every device page composed on this path does, all drawing the
  // first device's box. Logitech's device pages draw a picture of each place's own, so where the held pages draw two
  // or more, the place's picture is not known and stays refused below.
  const drawnPictures = new Set(drawnAt.filter((one) => one !== undefined));
  const everyPlace = drawnPictures.size === 1 ? [...drawnPictures][0] : undefined;
  const colouredAt = colouredPad === undefined ? undefined : picturesByContent(c).get(contentKey(colouredPad))?.[0];
  if (colouredPad !== undefined && colouredAt === undefined) throw new ComposeError('the subscreen\'s pad picture left the bank');
  const padPictures = drawnAt.map((one) => colouredAt ?? one ?? everyPlace);
  // A subscreen in a colour of its own fills the whole screen with it, a fill as the background is on a donor of ours.
  const backdrop = ownColour === undefined
    ? (typeof background === 'number' ? reading.targetOf(background) : background)
    : fillTarget(SCREEN_WIDTH, SCREEN_HEIGHT, ownColour);
  const pictures = [backdrop, ...pages.flatMap((page) => page.map((_, k) => {
    const address = padPictures[k];
    if (address === undefined) throw new ComposeError(`no device page draws a pad at place ${k + 1} to take its picture`);
    return reading.targetOf(address);
  }))];
  const all: TemplateScreensSpec<DevicePageFont> = {
    ...again.spec.screen, fonts: { ...again.spec.screen.fonts, ...fonts } as Record<DevicePageFont, number>,
    screens: [...again.spec.screen.screens, ...specWith(pictures, again.spec.screen.homes).screens],
  };
  const built = buildTemplateScreens(c, all, [...again.spec.devices.map(devicePageScreen), screen]);
  // Every list the new pages build that the held ones do not is read where it sits, the new ones, so each is put
  // back in place.
  for (const index of built.lists.keys()) if (!again.place.screens.lists.has(index)) reading.list(index, `${label}'s device page`);
  const place: ModeRecordsPlace = {
    screens: [...again.place.screens.screens, stands],
    lists: new Map([...again.place.screens.lists, ...reading.lists]),
    lengths: new Map([...again.place.screens.lengths, ...reading.lengths]),
    inline: new Map([...again.place.screens.inline, ...reading.inline]),
  };
  const out = layOutContainer(withModeRecords(layout, built, place)).container;

  // Every refusal is behind us, so the title cut short is the one built, and the build reports it: a
  // subscreen's under the device it is a subscreen of.
  if (title.text !== label && subscreen === undefined) {
    noteCutName({
      owner: 'device',
      name: label,
      place: 'device-page-title',
      drawn: [title.text],
    });
  }

  if (title.text !== label && subscreen !== undefined) {
    noteCutName({
      owner: 'device',
      name: subscreen.owner,
      place: 'subscreen-title',
      drawn: [title.text],
      subscreen: label,
    });
  }

  return out;

}

/**
 * **The way back of a subscreen, as its left key draws it**: `ONE_WAY_BACK_MARK` and the name of the screen it goes
 * back to, "<Denon", whole in the left key's font where it is no wider than `BACK_WORD_WIDTH`, and otherwise the
 * longest start of it with `..` after it that is, `longestCut`, as an entry's label is cut, so the mark stays and the
 * name is cut. Refused where the font does not spell it or not even the mark and a first letter fit.
 */
function backWord(
  c: Container,
  map: NonNullable<ReturnType<typeof characterMap>>,
  name: string,
  font: number | undefined,
): string {

  const set = font === undefined ? undefined : (fontSets(c) ?? [])[font];
  if (font === undefined || set === undefined) throw new ComposeError('no device page shows which font its left key draws in');

  const fits = (text: string): boolean => textWidth(c, set, codesFor(map, c, set, text, font)) <= BACK_WORD_WIDTH;
  const whole = `${ONE_WAY_BACK_MARK}${name}`;
  const drawn = fits(whole) ? whole : longestCut(whole, fits);
  if (drawn === undefined) {
    throw new ComposeError(`no start of '${whole}' fits a way back of ${BACK_WORD_WIDTH} pixels`);
  }

  return drawn;

}

/**
 * **A device's name as the title of its own pages draws it**, one line at the title's place in the title font: the
 * name whole in `font` where it is no wider than the place holds, `MODE_TITLE_WIDTH`, and otherwise the longest start
 * of it that is with `..` after it, `longestCut`, in a font of the title's height that spells the name and the dots,
 * `fontThatSpells` from `preferred`. The text drawn and its font. A name that fits is drawn exactly as before, in
 * `font`; the title is never broken onto two lines nor drawn a size down, since Logitech's compiles cut theirs too,
 * `MODE_TITLE_WIDTH`. A letter no font of the configuration spells is refused by the speller.
 */
export function devicePageTitle(
  c: Container,
  map: NonNullable<ReturnType<typeof characterMap>>,
  name: string,
  font: number,
  preferred: number,
): { readonly text: string; readonly font: number } {

  const sets = fontSets(c) ?? [];
  const widthIn = (one: number, text: string): number => {
    const set = sets[one];
    if (set === undefined) throw new ComposeError(`the config does not carry font ${one}`);
    return textWidth(c, set, codesFor(map, c, set, text, one));
  };
  if (widthIn(font, name) <= MODE_TITLE_WIDTH) return { text: name, font };

  // Cut: every candidate is a start of the name and the two dots, so a font spelling both spells each of them.
  const cutFont = fontThatSpells(c, map, `${name}${CUT_MARK}`, preferred);
  const text = longestCut(name, (candidate) => widthIn(cutFont, candidate) <= MODE_TITLE_WIDTH);
  if (text === undefined) throw new ComposeError(`no start of '${name}' fits a device page's title of ${MODE_TITLE_WIDTH} pixels`);

  return { text, font: cutFont };

}

/**
 * The whole screen picture the chrome of the page program at `page` draws at 0, 0: its address, or the fill's target
 * where the background is a fill, `withPictureFilled`. The page calls its chrome first.
 */
function backgroundOf(c: Container, page: number | undefined): number | PieceTarget | undefined {
  const chromeAt = page === undefined ? undefined : screenProgram(c, page)?.find((one) => one.opcode === SCREEN_CALL)?.targets[0];
  const drawn = chromeAt === undefined ? undefined : screenProgram(c, chromeAt)?.find((one) =>
    (one.opcode === SCREEN_DRAW_IMAGE || one.opcode === SCREEN_FILL) && one.operands[0] === 0 && one.operands[1] === 0);
  if (drawn === undefined) return undefined;
  return drawn.opcode === SCREEN_FILL
    ? fillTarget(drawn.operands[2] as number, drawn.operands[3] as number, ((drawn.operands[4] as number) << 8) | (drawn.operands[5] as number))
    : u24(drawn.operands, 2);
}

// ---------------------------------------------------------------------------------------------------------
// The first device page, on a configuration holding none.

/**
 * The numbering keys the shared roles of the first device page take, by role: the wiring's lists and variables by their
 * catalogue names, the clock header's programs, and the value maps the keys below the screen look up, each
 * `(record << 8) | variable`. Measured on the fifteen English compiles of skin 54 holding a device page, every device
 * page of each: each role's one value is the configuration's number by that key,
 * `test/families/harmony-one/composeempty.test.ts`. What the key names is Logitech's; that a device page takes it where
 * no device page is held to read it off is the inference.
 */
export const FIRST_DEVICE_KEYS: Readonly<Record<string, string>> = {
  'light 4 on': 'list keyLights.6.1.1', 'light 6 on': 'list keyLights.7.1.1', 'page keys on': 'list keyLights.3.1.1.1.1',
  'light 4 variable': 'variable keyLight6', 'light 6 variable': 'variable keyLight7', 'page keys variable': 'variable keyLightsB',
  running: 'variable bootVar5',
  'header 1': 'program gauge', 'header 2': 'program clock', 'header 3': 'program sending',
  'chrome 1': 'program sending', 'chrome 2': 'program clock', 'chrome 3': 'program charging',
  activities: 'map page on bootVar5', devices: 'map devices route on location',
};

/** The off lists a device page reaches on leaving, by role, each with the variable role its write names. */
const FIRST_OFF_LISTS: readonly { role: string; variable: string; step: Step }[] = [
  { role: 'light 4 off', variable: 'light 4 variable', step: LIGHT_4_OFF },
  { role: 'light 6 off', variable: 'light 6 variable', step: LIGHT_6_OFF },
  { role: 'page keys off', variable: 'page keys variable', step: PAGE_KEYS_OFF },
];

/**
 * The numbers a configuration holds by `FIRST_DEVICE_KEYS`' names, read off it: the wiring's lists and variables,
 * `describeOneWiring`, the clock header's programs, `oneClockHeaderEntries`, and the two value maps,
 * `oneValueMapRoles`. Refuses a name the configuration does not hold.
 */
export function firstDeviceRoles(c: Container): Map<string, number> {
  const wiring = describeOneWiring(takeApart(c));
  const clock = oneClockHeaderEntries(c);
  const maps = oneValueMapRoles(c);
  const variable = (name: string): number | undefined => wiring.variables[name];
  const record = (role: OneValueMapRole): number | undefined => maps.records.get(role);
  const byKey = (key: string): number | undefined => {
    const [kind, ...rest] = key.split(' ');
    const name = rest.join(' ');
    if (kind === 'list') return wiring.lists[name];
    if (kind === 'variable') return variable(name);
    if (kind === 'program') return clock.entries[CLOCK_HEADER_PROGRAMS.indexOf(name as ClockHeaderProgram)];
    const map = /^(.+) on (.+)$/.exec(name);
    if (kind === 'map' && map !== null) {
      const at = record(map[1] as OneValueMapRole);
      const on = map[2] === 'location' ? maps.location : variable(map[2] as string);
      return at === undefined || on === undefined ? undefined : (at << 8) | on;
    }
    return undefined;
  };
  return new Map(Object.entries(FIRST_DEVICE_KEYS).map(([role, key]) => {
    const value = byKey(key);
    if (value === undefined) throw new ComposeError(`the configuration holds no ${key}, a device page's ${role}`);
    return [role, value] as const;
  }));
}

/**
 * The fonts the first device page draws in, read off the configuration's other screens: the title and the key words
 * on the left in the device lists' title and left fonts, the word on the right in the activity menu's, the pads in the
 * fixed screens' item font, and the page counter in the configuration's One11 set in the title's colours, where it
 * holds one. Each is what every device page draws on the fifteen English compiles of skin 54 holding one; the
 * counter's set is absent from a configuration that holds none, and the composer then takes the
 * paging font, as it does on a held device page with no counter.
 */
export function firstDevicePageFonts(c: Container): { title: number; row: number; left: number; right: number; count?: number } {
  const layout = takeApart(c);
  const lists = describeOneDeviceLists(c, layout).spec.screen.fonts;
  const menu = describeOneActivityMenu(c, layout).spec.screen.fonts;
  const fixed = describeOneFixedScreens(c, layout).spec.fonts;
  const map = characterMap(c);
  const sets = fontSets(c) ?? [];
  const titleSet = sets[lists.title];
  if (map === undefined || titleSet === undefined) throw new ComposeError('the device lists\' title font does not read');
  const title = measureSet(c, titleSet, map);
  const counts = sets.flatMap((set, k) => {
    try {
      const one = measureSet(c, set, map);
      return one.face === COUNTER_FACE && one.ink === title.ink && one.shadow === title.shadow ? [k] : [];
    } catch {
      return [];
    }
  });
  if (counts.length > 1) throw new ComposeError(`the configuration holds ${counts.length} ${COUNTER_FACE} sets in the title's colours`);
  return { title: lists.title, row: fixed.item, left: lists.left, right: menu.right, ...(counts.length === 1 ? { count: counts[0] as number } : {}) };
}

/** The face a device page's counter is drawn in on every compile holding one with several pages. */
const COUNTER_FACE = 'One11';

interface FirstDevicePage {
  /** The configuration with the pad picture in its bank and the device pages' redraw timer appended. */
  container: Container;
  roles: Map<string, number>;
  fonts: Partial<Record<DevicePageFont, number>>;
  title: number;
  /** The off lists no list of the configuration already is, which the page numbers as its own. */
  fresh: Set<string>;
  /** The mode whose chrome draws the background: the idle device list. */
  chromeMode: number;
  /** The pad box's bytes, which find it again once the configuration has grown. */
  pad: Uint8Array;
}

/**
 * What the first device page composed onto a configuration holding none takes: the
 * empty One, which holds no device page to read it all off, as a Logitech compile does.
 *
 * * **The shared roles**, `firstDeviceRoles`, by the names they have on every compile.
 * * **The off lists**, a list of the configuration's own of the same instructions where there is one, the device
 *   lists' light 4 off among them, and otherwise the page's own.
 * * **The timer**: a redraw timer of the device pages' own, appended, `appendOneRedrawTimer`, as each of
 *   Logitech's compiles gives its device pages one.
 * * **The fonts**, `firstDevicePageFonts`.
 * * **The pictures**: the background the idle device list's chrome draws and our pad box in the device pages' look,
 *   `OneChoices.deviceBox`, put in the bank, the box the look gives every device page on the composed path.
 */
function firstDevicePage(c: Container, choices: OneChoices): FirstDevicePage {
  const idle = oneDeviceLists(c).find((one) => one.idle === true);
  if (idle === undefined) throw new ComposeError('the configuration holds no idle device list to take a device page\'s background from');
  const background = backgroundOf(c, (modeRecords(c) ?? [])[idle.mode]?.pages[0]?.program);
  if (background === undefined) throw new ComposeError('the idle device list draws no background');
  const pad = activityPadBox(choices.deviceBox, padsBehindBackground(c, typeof background === 'number'
    ? background : { fill: { width: background.to.bytes[0] as number, height: background.to.bytes[1] as number, colour: ((background.to.bytes[2] as number) << 8) | (background.to.bytes[3] as number) } }));
  const roles = firstDeviceRoles(c);
  const fresh = new Set<string>();
  const lists = c.actionLists() ?? [];
  for (const off of FIRST_OFF_LISTS) {
    const wanted = offInstructions(off.step, roles.get(off.variable) as number);
    const found = lists.findIndex((list) => list.length === wanted.length && list.every((one, k) => one.opcode === wanted[k]?.opcode && one.operand === wanted[k]?.operand));
    if (found >= 0) roles.set(off.role, found);
    else fresh.add(off.role);
  }
  const fonts = firstDevicePageFonts(c);
  const pictured = withBankPictures(c, [pad]).container;
  const timed = appendOneRedrawTimer(pictured);
  roles.set('timer', timed.timer);
  return {
    container: timed.container, roles, title: fonts.title, fresh, chromeMode: idle.mode, pad,
    fonts: { row: fonts.row, left: fonts.left, right: fonts.right, ...(fonts.count === undefined ? {} : { count: fonts.count }) },
  };
}

/** An off list's instructions, Logitech's form: each light's `3F C0n0`, then 0 written to `variable`. */
function offInstructions(step: Step, variable: number): { opcode: number; operand: number }[] {
  if (step.kind !== 'owns') throw new ComposeError('an off list is a list of its own');
  return step.steps.map((one) => {
    if (one.kind === 'constant') return { opcode: one.opcode, operand: one.operand };
    if (one.kind === 'write') return { opcode: STATE_WRITE_BASE + variable, operand: one.operand };
    throw new ComposeError(`an off list holds a ${one.kind} step`);
  });
}

/** The first picture the program at `address` draws at `(x, y)`, as an address. */
function pictureAt(c: Container, address: number, x: number, y: number): number | undefined {
  const one = screenProgram(c, address)?.find((i) => i.opcode === SCREEN_DRAW_IMAGE && i.operands[0] === x && i.operands[1] === y);
  return one === undefined ? undefined : u24(one.operands, 2);
}
