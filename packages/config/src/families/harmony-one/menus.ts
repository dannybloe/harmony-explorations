/**
 * The Harmony One's menu pages: the device list and its pages, the hit areas a touch lands in, and
 * paging a menu that has filled. Plan 007's One family, cut out of `compose.ts` unchanged; it still
 * copies its chrome, fonts and pictures off the donor's own pages.
 */
import { u24 } from '../../support/bytes.ts';
import { Writer } from '../../container/emit.ts';
import { ACTION_LIST_TABLE_SLOT, archSlot, Container, INSTRUCTION_LENGTH, type Instruction, parse, SCAN_MASK } from '../../container/gspm.ts';
import { handlerSetRoles } from '../../inventory/inventory.ts';
import { STATE_WRITE_BASE } from '../../container/actions.ts';
import { excise, relocate } from '../../edit/relocate.ts';
import {
  SCREEN_DRAW_IMAGE, SCREEN_END, SCREEN_JUMP, SCREEN_RETURN, SCREEN_SELECT_FONT, SCREEN_SWITCH_NARROW,
  SCREEN_TEXT_AT, SCREEN_TEXT_INLINE, type ScreenInstruction, screenProgram,
} from '../../screens/screen.ts';
import {
  ACTION_LIST_INDEX_OPCODE, handlerSets, type ModePage, type ModeRecord, modeRecords, taggedList,
} from '../../container/sections.ts';
import { ComposeError, restamped } from '../../shared/core.ts';
import { DEVICE_MENU_MARKER_VALUE, pageTexts } from '../../shared/menus.ts';
import { headerOf, textAt, textGlyphs } from '../../shared/spelling.ts';
import { TOUCH_AREA_LENGTH, type TouchArea, touchPages } from '../../container/tables.ts';
import { characterMap, decode } from '../../screens/text.ts';
import { SCREEN_ROW_PITCH } from '../../inventory/touch.ts';

/*
 * ---- The screen half, Harmony One (arch 12) only ----
 *
 * Every shape below is the corpus's own, measured off `one_config`'s device modes in the lab notes
 * of 25 August 2026: the six row slots of a device page and where their labels sit, the chrome
 * program a page calls for its title and top bar, the two row layouts of the device list menus,
 * and the three instruction row that enters a device mode. The positions are the layout of the
 * model's screen rather than of one config, which is why they are constants; the pictures are per
 * config and are taken from the pages that already draw them.
 */

/** The touch scans of the six command slots of a device page, rows top to bottom, left then
 *  right, which is hit page order and also the order the corpus draws the labels in. */
export const DEVICE_PAGE_SCANS = [48, 49, 50, 51, 52, 53] as const;

/** Where each slot's button background is drawn, `[x, y]`, same index as the scans. */
export const DEVICE_PAGE_SLOTS: readonly (readonly [number, number])[] = [
  [0x06, 0x26], [0x59, 0x26], [0x06, 0x5c], [0x59, 0x5c], [0x06, 0x92], [0x59, 0x92],
];

/** A slot's label sits twenty pixel rows below its background's top, uniformly in the corpus. */
export const DEVICE_LABEL_DROP = 20;

/** The title of a mode, `(x, y)` of its first glyph. */
export const MODE_TITLE_X = 0x06;

export const MODE_TITLE_Y = 0x04;

/**
 * **The widest a mode's title is drawn from `MODE_TITLE_X`, in pixels of its font**: 120, the widest title Logitech's
 * compiles draw there. Measured on the eighteen English Harmony One compiles in the lab, every text their screen
 * programs draw at the title's place, the device pages', the activities' and the menus' alike: the widest is
 * `Pioneer Laserdisc Pl..`, 120 pixels, and ten device page titles of six names are cut short with `..` by the
 * compiler, where the narrowest start one letter longer would have made is 123 pixels (`Panasonic Blu-ray Pla..`,
 * `Microsoft Media Play..`, `Rosen Aviation 0602-..`, `Samsung Samsung T..`). So the compiler's limit lies between 120
 * and 122, and the widest drawn is taken, so no title of ours ends further right than one of theirs. The device page
 * titles are held by `onedevicepages.test.ts`: `devicePageTitle` at this width draws 88 of the 89 as the compiler did,
 * the eight cut ones among them.
 *
 * Why there is a limit at all: the strip along the top draws the sending mark, a picture 22 pixels wide, at x 128 and
 * the battery gauge at x 153 on the title's rows, `clockheader.ts`, so a title ending past x 126 runs into them. The
 * same place on every screen the chrome titles, a device's own pages and an activity's working screen alike, which
 * is why it is here and not with either.
 */
export const MODE_TITLE_WIDTH = 120;

/**
 * The fonts, as base slot 7 indices: a device page's rows in font 9 and a menu's in font 7, as the
 * corpus draws them. A composed device page's title is a choice, `OneChoices.deviceTitleFont`.
 */
export const DEVICE_ROW_FONT = 9;

/** A menu row's label is left aligned at this x. */
export const MENU_LABEL_X = 0x3f;

/**
 * **The widest a line of a name is drawn on a menu row, in pixels of the row font**, the name starting at
 * `MENU_LABEL_X` on the row picture 164 pixels wide from x 6. Measured on the device lists, section 424: all 659 rows
 * of the eighteen English compiles' 99 lists, 37 distinct names, are their names broken by `wrapLines` at any width
 * from 101 to 103, 101 being the widest line drawn ("JVC AV Receiver") and 104 the narrowest a next piece would have
 * made. The band is set by three names in two compiles; the other names wrap alike over a wider band. Three lines on
 * one row, `harvest_one_families_1`'s "Samsung Samsung Test Device 3".
 *
 * **The activity menu's row is the same row**, the same picture with its name at the same place, and draws one line:
 * none of the 63 activity rows of those compiles is wider than 88 pixels or cut, so they say nothing about where the
 * line ends, and the device lists' measured line is taken for it.
 */
export const MENU_LABEL_WIDTH = 101;

/**
 * The first row of a device list page, section 240: its background, the device icon drawn a pixel
 * in from the background's corner, and the label's baseline. The rows sit `MENU_ROW_PITCH` apart,
 * so row `k` is each of these plus `54 * k`, which is how a row's icon is found for reuse.
 */
export const MENU_ROW1_BG: readonly [number, number] = [0x06, 0x26];

export const MENU_ICON_OFFSET: readonly [number, number] = [5, 1];

export const MENU_ROW1_LABEL_Y = 0x39;

/**
 * The rows' pixel pitch, which is `screen.ts`'s and not a number of this file's own: the two were
 * the same 54 in two places until 7 September 2026, which is the state `isa.py`'s docstring forbids.
 */
export const MENU_ROW_PITCH = SCREEN_ROW_PITCH;

/** Where a page draws its own number, top left, and the `/` that follows it. */
export const MENU_COUNTER_XY: readonly [number, number] = [13, 18];

const MENU_COUNTER_SLASH_X = 18;

/** The scan codes of a device list hit page, rows first, then the bottom key, then the two edges. */
export const MENU_ROW_SCAN = 48;

export const MENU_EDGE_SCANS: readonly [number, number] = [46, 47];

/** The two row layouts of a device list page, as base slot 17 hit page indices, section 125. */
/**
 * The scan codes a device list hit page offers, in order, per row count it supports.
 *
 * **The lead byte is an index into the config's own hit map table and never a layout**, section
 * 125, so a number here would be per config: the three row page is index 12 in `one_config` and in
 * the spare's own configuration, 4 in the protocol campaign compiles, and the two row page is 13 in
 * the first and 15, 16, 17 and more in the second. The composer used 12 and 13 and got the spare's
 * three row page right by luck. So a page is matched on **what its hit page offers** instead.
 *
 * A page's rows sit on the lowest scans, the **left bottom key** on the next one up, and the last two
 * are the two rectangles either side of the display. So the row count is the area count minus three,
 * and this table is that spelled out rather than computed, since the order is what a match needs.
 *
 * **Neither of those is a page flip and this file said the fourth one was**, until 7 September 2026,
 * when it was corrected from a remote in the hand and section 275 measured it. A Harmony One
 * turns a list's pages with the two buttons **beside** the display, which are scans 46 and 47, and
 * **no mode page in either configuration binds either of them**, 0 bindings over 778 pages, so the
 * paging is answered above the page and never on it. The rectangle above the edges is the left of the
 * two physical buttons **below** the display, which in device mode the screen labels "Activities";
 * every one of the 29 device list pages here binds it, all 29 through opcode `0x72`, which
 * `actions.ts` names as mapping a state variable's value rather than as any kind of flip. The right
 * bottom button has no rectangle at all on a device list page, which is Logitech's way of saying it
 * is not enabled there.
 */
const MENU_HIT_AREAS: readonly (readonly number[])[] = [
  [48, 49, 46, 47],
  [48, 49, 50, 46, 47],
  [48, 49, 50, 51, 46, 47],
];

/** How many device rows a hit page offering `areas` supports, or undefined if it is not one. */
export function menuRowCapacity(areas: readonly number[]): number | undefined {
  const at = MENU_HIT_AREAS.findIndex(
    (want) => want.length === areas.length && want.every((code, k) => areas[k] === code),
  );
  return at < 0 ? undefined : at + 1;
}

/*
 * There is no device page hit page number: it is the configuration's own, 10 on the everyday Harmony One,
 * 26 on Logitech's compile of the Denon and the LG, 4 on the factory file, and a composer reads it off an
 * existing device page. A constant of 10 stood here until findings section 394 counted them.
 */


/** The first op 2 drawing at `(x, y)` in the program at `address`, as a picture address. */
export function pictureDrawnAt(
  c: Container, address: number, x: number, y: number,
): number | undefined {
  for (const i of screenProgram(c, address) ?? []) {
    if (i.opcode === SCREEN_DRAW_IMAGE && i.operands[0] === x && i.operands[1] === y) {
      return u24(i.operands, 2);
    }
  }
  return undefined;
}

/** The four numbers a hit rectangle is, for comparing two areas by geometry rather than identity. */
function sameRectangle(a: TouchArea, b: TouchArea): boolean {
  return a.x === b.x && a.width === b.width && a.y === b.y && a.height === b.height;
}

/**
 * The hit page offering exactly `wanted`, area for area and code for code: an existing one where the
 * configuration has it, and otherwise one composed after the last, and its index in the table, which
 * is what a page record's lead byte states.
 *
 * **One step for every menu page builder**, since the device list's and the activity menu's each
 * carried a copy of it until section 293 added a third caller. Composed the way both did it: the table
 * gains a pointer first, at an existing page, so the census knows the slot before the areas exist;
 * then the areas and the header go in after the last hit page, each area ending in its own address;
 * then the pointer is swapped in place.
 */
export function withHitPage(
  start: Container, wanted: readonly (readonly [number, TouchArea])[],
): { container: Container; lead: number } {
  let current = start;
  const hits = touchPages(current);
  const any = hits?.records[0];
  if (hits === undefined || any === undefined) throw new ComposeError('the hit map stopped reading');
  const found = hits.records.findIndex((page) => page.areas.length === wanted.length
    && wanted.every(([code, want], k) => page.areas[k]?.code === code
      && sameRectangle(page.areas[k] as TouchArea, want)));
  if (found >= 0) return { container: current, lead: found };
  const lead = hits.records.length;
  // Not `appendTableEntries`: that helper wants the slot's whole extent to be the table, and here the
  // section's extent runs on past the pointers, so the table is grown off what `touchPages` read
  // instead, a byte of count and three per page.
  const tableAt = hits.start + hits.length;
  const grownTable = relocate(current, tableAt, 3);
  grownTable.bytes.set(new Writer(3).u24(any.address).bytes, tableAt);
  grownTable.bytes[hits.start] = hits.records.length + 1;
  current = parse(grownTable.bytes);
  const before = touchPages(current);
  if (before === undefined) throw new ComposeError('the hit map stopped reading');
  const at = Math.max(...before.records.map((page) => page.start + page.length));
  const base = current.flashBase + at;
  const page = new Writer(wanted.length * TOUCH_AREA_LENGTH + 1 + 3 * wanted.length);
  wanted.forEach(([code, want], k) => {
    page.u16(want.x).u16(want.width).u16(want.y).u16(want.height).u8(code)
      .u24(base + TOUCH_AREA_LENGTH * k);
  });
  page.u8(wanted.length);
  wanted.forEach((_, k) => { page.u24(base + TOUCH_AREA_LENGTH * k); });
  const hole = relocate(current, at, page.bytes.length);
  hole.bytes.set(page.bytes, at);
  const placed = parse(hole.bytes);
  const table = touchPages(placed);
  if (table === undefined) throw new ComposeError('the hit map stopped reading');
  placed.blob.set(new Writer(3).u24(base + wanted.length * TOUCH_AREA_LENGTH).bytes,
                  table.start + 1 + 3 * lead);
  current = parse(placed.blob);
  const grown = touchPages(current)?.records[lead];
  if (grown === undefined || grown.areas.length !== wanted.length) {
    throw new ComposeError('the composed hit page does not read back');
  }
  return { container: current, lead };
}

/**
 * Where a multi page screen's header draws its page total, and the word after it, `(x, y)` of the
 * first glyph, on arch 12 (Harmony One). Every page of such a screen draws its own number on row 18
 * ending where the `/` at `MENU_COUNTER_SLASH_X` begins, and the header it calls draws the total and
 * "pages" after them, so the screen reads "2/3 pages". Section 293, over the six Harmony One
 * containers: the header's total equals the page count on 58 of 58 multi page screens, and none of
 * the 598 one page screens' headers draws a total.
 */
const MENU_TOTAL_XY: readonly [number, number] = [0x17, 0x12];

const MENU_TOTAL_WORD_X = 0x23;

/** The two page turn keys, the rectangles either side of the display, section 275. */
const PAGE_TURN_SCANS: readonly number[] = MENU_EDGE_SCANS;

/**
 * A page's own number: the text drawn on the counter's row left of the slash. **It is not at a fixed
 * place**, since the number is right aligned against the slash: it ends at x 18 on every page of every
 * multi page Harmony One screen, a "4" starting at 12 because its glyph is a pixel wider and a "10" at
 * 8. So it is found by its row and its side of the slash, and placed by its width. Section 293.
 */
function numberAt(
  program: readonly ScreenInstruction[],
): { index: number; font: number | undefined } | undefined {
  let font: number | undefined;
  for (let index = 0; index < program.length; index += 1) {
    const one = program[index] as ScreenInstruction;
    if (one.opcode === SCREEN_SELECT_FONT) font = one.operands[0];
    if ((one.opcode === SCREEN_TEXT_INLINE || one.opcode === SCREEN_TEXT_AT)
        && one.operands[1] === MENU_COUNTER_XY[1] && (one.operands[0] as number) < MENU_COUNTER_SLASH_X) {
      return { index, font };
    }
  }
  return undefined;
}

/**
 * Where a page's counter is drawn: the page's own program, or, on a device list page that closes on
 * a switch, the program its arms jump back to, which is the byte after the switch on 80 of 80 such
 * pages, 73 of them on screens of several pages. **That is not always where the number is**: on 7 of the 73 what follows is a second switch, so
 * the walk follows the arms until they rejoin at a program that ends plainly. Section 293.
 */
function counterProgram(c: Container, page: ModePage): number {
  let at = page.program;
  for (let hops = 0; hops < 8; hops += 1) {
    const closing = (screenProgram(c, at) ?? []).at(-1);
    if (closing?.opcode !== SCREEN_SWITCH_NARROW) return at;
    const arm = closing.targets[0] === undefined ? undefined : screenProgram(c, closing.targets[0]);
    const jump = arm?.at(-1);
    if (jump?.opcode !== SCREEN_JUMP || jump.targets[0] === undefined) {
      throw new ComposeError('a page\'s switch has an arm that does not jump back');
    }
    at = jump.targets[0];
  }
  throw new ComposeError('a page\'s switches do not rejoin');
}

/** What a configuration's own multi page screens draw their paging in, read rather than assumed. */
export interface PagingStyle {
  /** The font a page's number and slash are drawn in. */
  counterFont: number;
  /** The font the header's total and word are drawn in. */
  totalFont: number;
  /** The word after the total, in this configuration's language. */
  word: string;
}

/**
 * The paging style of a configuration, off the first multi page screen that draws all of it.
 *
 * **A font holds only the glyphs its configuration draws**, section 275, so the digits, the slash and
 * the word are spelled in the fonts a screen of this configuration already spells them in, and the
 * word is read rather than written in English. A configuration with no multi page screen at all has
 * nothing to copy, and paging is refused rather than drawn in a font that may not have the glyphs.
 */
export function pagingStyle(c: Container): PagingStyle {
  const map = characterMap(c);
  if (map === undefined) throw new ComposeError('the config carries no character map');
  for (const record of modeRecords(c) ?? []) {
    const first = record.pages[0];
    if (record.pages.length < 2 || first === undefined) continue;
    const header = headerOf(c, first);
    if (header === undefined) continue;
    const headerProgram = screenProgram(c, header) ?? [];
    const total = textAt(headerProgram, ...MENU_TOTAL_XY);
    const word = textAt(headerProgram, MENU_TOTAL_WORD_X, MENU_TOTAL_XY[1]);
    const counter = numberAt(screenProgram(c, counterProgram(c, first)) ?? []);
    if (total?.font === undefined || word === undefined || counter?.font === undefined) continue;
    const glyphs = textGlyphs(c, headerProgram[word.index] as ScreenInstruction);
    if (glyphs === undefined) continue;
    return { counterFont: counter.font, totalFont: total.font, word: decode(glyphs, map) };
  }
  throw new ComposeError('no screen in this config has more than one page, so there is no paging '
    + 'to copy the fonts and the word from');
}

export function paginate(start: Container, menu: number): Container {
  if (start.architecture !== 12) throw new ComposeError('paging is composed for the Harmony One alone');
  const t = pageTexts(start, menu);
  const recordOf = (): ModeRecord => {
    const record = modeRecords(t.current)?.[menu];
    if (record === undefined) throw new ComposeError(`menu ${menu} stopped reading`);
    return record;
  };
  const count = recordOf().pages.length;
  if (count < 2) throw new ComposeError(`menu ${menu} has one page, so there is nothing to page`);
  const style = pagingStyle(t.current);
  const map = characterMap(t.current);
  if (map === undefined) throw new ComposeError('the config carries no character map');
  // 1. The page turn keys, cut out of the mode record's own list one entry at a time. The count byte
  // is restated after each cut, since the census has to read the list as it was to move the rest.
  for (;;) {
    const record = recordOf();
    const list = taggedList(t.current, record.start);
    if (list === undefined) throw new ComposeError(`menu ${menu}'s record list does not read`);
    const at = list.entries.findIndex((entry) => PAGE_TURN_SCANS.includes(entry.tag & SCAN_MASK));
    if (at < 0) break;
    if (list.wide) throw new ComposeError(`menu ${menu}'s record list is the wide form, which is not cut`);
    const entry = list.entries[at] as { opcode: number; operand: number };
    if (entry.opcode !== 0 || entry.operand !== 0) {
      throw new ComposeError(`menu ${menu} runs something on a page turn key, which paging would drop`);
    }
    const off = t.current.blobOffsetOf(record.start);
    if (off === undefined) throw new ComposeError(`menu ${menu}'s record moved out of reach`);
    const cut = excise(t.current, off + 1 + 4 * at, 4);
    cut.bytes[off] = list.entries.length - 1;
    t.current = parse(restamped(cut.bytes));
  }

  // 2. The header's total. Every page calls one header and no two screens share one, 656 screens and
  // 656 headers on the six Harmony One containers, so restating it changes this screen and no other.
  const headers = new Set(recordOf().pages.map((page) => headerOf(t.current, page)));
  const header = [...headers][0];
  if (headers.size !== 1 || header === undefined) {
    throw new ComposeError(`menu ${menu}'s pages do not all call one header`);
  }
  const headerProgram = screenProgram(t.current, header) ?? [];
  const total = textAt(headerProgram, ...MENU_TOTAL_XY);
  if (total !== undefined) {
    t.restate(headerProgram[total.index] as ScreenInstruction, total.font, String(count), 'page total');
  } else {
    // A one page screen's header, which ends in a return and the end marker: the total and the word
    // go in before the return, and the font it had is put back after them.
    const back = headerProgram.at(-2);
    if (back?.opcode !== SCREEN_RETURN || headerProgram.at(-1)?.opcode !== SCREEN_END) {
      throw new ComposeError(`menu ${menu}'s header does not end the way the corpus ends one`);
    }
    const before = headerProgram.slice(0, -2).findLast((one) => one.opcode === SCREEN_SELECT_FONT)?.operands[0];
    t.insert(back.start, [
      ...t.drawn(...MENU_TOTAL_XY, String(count), style.totalFont, undefined),
      ...t.drawn(MENU_TOTAL_WORD_X, MENU_TOTAL_XY[1], style.word, style.totalFont, undefined),
      ...(before === undefined ? [] : [SCREEN_SELECT_FONT, before]),
    ]);
  }

  // 3. Every page's own number and slash, in page order, re-reading the record after each insertion.
  for (let k = 0; k < count; k += 1) {
    const page = recordOf().pages[k] as ModePage;
    const where = counterProgram(t.current, page);
    const program = screenProgram(t.current, where) ?? [];
    const number = numberAt(program);
    if (number !== undefined) {
      t.restate(program[number.index] as ScreenInstruction, number.font, String(k + 1), `page ${k + 1}'s number`,
              MENU_COUNTER_SLASH_X);
      continue;
    }
    const closing = program.at(-1);
    if (closing?.opcode !== SCREEN_END) {
      throw new ComposeError(`menu ${menu}'s page ${k + 1} draws no number and does not end plainly`);
    }
    t.insert(closing.start, [
      ...t.drawn(MENU_COUNTER_SLASH_X - t.width(style.counterFont, String(k + 1)), MENU_COUNTER_XY[1],
               String(k + 1), style.counterFont, undefined),
      ...t.drawn(MENU_COUNTER_SLASH_X, MENU_COUNTER_XY[1], '/', style.counterFont, undefined),
    ], { opens: where !== page.program && closing.start === (t.current.blobOffsetOf(where) as number) });
  }
  // 4. The page keys' lights, which the screen's entry has to switch on now that the keys turn pages.
  return withPageKeyLights(t.current, menu);
}

/** The band `0xC0` instruction switching one key light: its number in bits 4 to 7, 2 for on and 0 for off. */
const KEY_LIGHT_OPCODE = 0x3f;
const KEY_LIGHT_BAND = 0xc000;
/** A mode record's own entry tags for entering and leaving the screen. */
const ENTER_TAG = 0x06;
const LEAVE_TAG = 0x07;

/**
 * The lights of a screen's page keys switched on as it is entered.
 *
 * **The firmware has no page logic for these lights**: it switches a key's light exactly when an action
 * list says so, through band `0xC0`, and Logitech's compiler puts the call switching the page keys' pair on
 * into the entry list of every screen whose page keys turn pages, white on the activity screens and amber
 * in device mode, findings section 400. A one page menu grown to several pages keeps the leaving list's
 * call switching the pair off and has no call switching it on, so its keys turn pages in the dark, which is
 * what the spare Harmony One showed on the activity list and both device lists.
 *
 * So the pair is the one the leaving list switches off, its "on" list is the configuration's own list that
 * switches the same lights on and writes 1 where the "off" list writes 0, and the call goes in after the
 * entry list's first instruction. Logitech's multi page screens have it there or two or three instructions
 * later, 82, 145 and 110 of 337, so the place is a choice among theirs. A screen whose entry already makes the
 * call is left as it is.
 */
export function withPageKeyLights(c: Container, mode: number): Container {
  const lists = c.actionLists();
  const record = modeRecords(c)?.[mode];
  if (lists === undefined || record === undefined) throw new ComposeError(`mode ${mode} does not read`);
  const call = (tag: number): number | undefined => {
    const entry = record.entries.find((one) => one.tag === tag);
    return entry?.opcode === ACTION_LIST_INDEX_OPCODE ? entry.operand : undefined;
  };
  const enter = call(ENTER_TAG);
  const leave = call(LEAVE_TAG);
  if (enter === undefined || leave === undefined) throw new ComposeError(`mode ${mode} has no list to enter or leave by`);
  // A pair switch: two key lights and the state write that remembers them, `[3F C0a0, 3F C0b0, write 0]`.
  const pairOf = (list: readonly Instruction[], on: boolean): string | undefined => {
    if (list.length !== 3) return undefined;
    const [one, two, write] = list as [Instruction, Instruction, Instruction];
    const light = (i: Instruction): number | undefined => (i.opcode === KEY_LIGHT_OPCODE
      && (i.operand & 0xff0f) === (KEY_LIGHT_BAND | (on ? 2 : 0)) ? (i.operand >> 4) & 0xf : undefined);
    const lights = [light(one), light(two)];
    if (lights.includes(undefined) || write.opcode < 0x80 || write.operand !== (on ? 1 : 0)) return undefined;
    return `${lights.join(',')} ${write.opcode}`;
  };
  const off = (lists[leave] ?? []).filter((one) => one.opcode === ACTION_LIST_INDEX_OPCODE)
    .map((one) => pairOf(lists[one.operand] ?? [], false)).find((pair) => pair !== undefined);
  if (off === undefined) return c;
  const on = lists.findIndex((list) => pairOf(list, true) === off);
  if (on < 0) throw new ComposeError(`the configuration holds no list switching lights ${off} on`);
  const entering = lists[enter] ?? [];
  if (entering.some((one) => one.opcode === ACTION_LIST_INDEX_OPCODE && one.operand === on)) return c;
  if (entering.length === 0 || entering.length >= 0xff) throw new ComposeError(`mode ${mode}'s entry list cannot take a call`);
  const table = c.pointerArray(archSlot(c.architecture as number, ACTION_LIST_TABLE_SLOT));
  const listAt = table === undefined ? undefined : c.blobOffsetOf(table[enter] as number);
  if (listAt === undefined) throw new ComposeError(`mode ${mode}'s entry list moved out of reach`);
  const at = listAt + 1 + INSTRUCTION_LENGTH;
  const grown = relocate(c, at, INSTRUCTION_LENGTH).bytes;
  grown.set([on & 0xff, on >>> 8, ACTION_LIST_INDEX_OPCODE], at);
  grown[listAt] = entering.length + 1;
  return parse(restamped(grown));
}

// ---------------------------------------------------------------------------------------------------------
// The menu marker outside the rows, section 435.

/** The Devices key's press, scan 55, as the leftover entry binds it, section 329's entry: `0x80 | 55`. */
const DEVICES_KEY_PRESS = 0xb7;

/**
 * The menu marker as the Harmony One writes it outside its menu rows, `Family.menuMarkerWriter`: the variable the
 * leftover entry's Devices key list writes 1 last, the wiring's `idleB7`, `enter idleB7.screen | idleB7Var := 1`,
 * section 410. Undefined where the configuration has no leftover entry, or that key runs no list ending so.
 *
 * **Measured on all nineteen Harmony One compiles**, findings section 435: the marker every device list row and
 * every activity row writes last, `menuMarkerOf` read off the rows, is the wiring's `idleB7Var` on 19 of 19, nine
 * different variables over them. So a configuration with no menu row of either kind, the empty One, section 434,
 * still names its marker, and the first device row composed onto it writes the variable the Devices key writes,
 * where until then no row meant no marker and the device composer refused. A row, where there is one, is held to
 * this answer by `menuMarkerOf`, which refuses two variables.
 */
export function oneMenuMarkerWriter(c: Container): number | undefined {
  const sets = handlerSets(c);
  const roles = handlerSetRoles(c);
  const lists = c.actionLists() ?? [];
  const idle = roles.indexOf('idle');
  const address = idle < 0 ? undefined : sets?.addresses[idle];
  if (address === undefined) return undefined;
  const bound = (taggedList(c, address)?.entries ?? []).find((one) => one.tag === DEVICES_KEY_PRESS);
  if (bound?.opcode !== ACTION_LIST_INDEX_OPCODE) return undefined;
  const last = lists[bound.operand]?.at(-1);
  if (last === undefined || last.opcode < STATE_WRITE_BASE || last.operand !== DEVICE_MENU_MARKER_VALUE) return undefined;
  return last.opcode - STATE_WRITE_BASE;
}
