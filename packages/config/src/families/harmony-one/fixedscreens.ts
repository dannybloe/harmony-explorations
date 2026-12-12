/**
 * The Harmony One's fixed screens past the firmware's ten, built whole from a description, the way
 * `firmwarescreens.ts` builds the ten.
 *
 * What a configuration of ours needs beyond the ten firmware screens: the status screen
 * the firmware draws by number, code 9's "LCD Module Failed" (mode 19 on every compile); the seven blank
 * screens the timers enter; Options; screen sensitivity, a picker and five confirmations; and the clock's
 * eight pickers, Year, Month, three Day pickers (28, 30 and 31 days), Hour, Minute and Time of Day. A census of
 * the compiles holds them as fixed modes of role `other`, at mode numbers that differ per compile, since they
 * sit between the setup's screens. Twenty three screens; the welcome tour and the Remote Assistant are
 * `tourscreens.ts`'.
 *
 * **One shape each once the numbering is set aside**, measured on the sixteen English compiles of skin 54:
 * every tag, opcode and constant operand, every list's length, every word, its font role and its place, the
 * pictures' places and the hit pages' places in a page record are the same on all sixteen. What differs is
 * the configuration's numbering: the mode each screen is, the base slot 10 index of every list, the modes an
 * `0x7E` enters, the timers, the base slot 11 programs an `0x73` runs, the value maps an `0x72` looks up, the
 * state variables a switch tests, the fonts, the pictures and the hit pages. And whether a text is drawn
 * inline or by reference, which follows from the order the compiler emits programs in, below.
 *
 * **What a screen is made of**, `FixedScreen`:
 *
 * * **its own key map**, the presses it swallows and its handlers: tag 6 on entering and 7 on leaving, `0x2D`
 *   the header handler running three base slot 11 programs, `0x29` on the clock pickers. Each binds a list of
 *   the screen's own or one instruction. The stored order is `keyListOrder`'s hash order; no two tags share
 *   a bucket on these screens, so no insertion order is needed;
 * * **its chrome**, the program every page calls: the title in the title font at 6, 4, the full screen
 *   picture, a base slot 11 program and a list of the screen's own queued, on a screen of several pages the
 *   page count, "N pages", and the title again, by reference to its first copy (the chrome's own, Day 28's for
 *   the other Day pickers, or one outside the screens for Options);
 * * **its pages**, each a hit page, a page list, its copy, and a program: the buttons, each a picture and a
 *   word centred in it, the bottom left key's word, "Back", and on a screen of several pages the page number
 *   ending at x 18 and "/". The page list binds the press of each button, the n buttons scans 48 on in
 *   reading order and the bottom left key the next scan or, on a page of six, scan 43; its copy binds the same
 *   presses to lists of their own with the same instructions. Options draws its rows through switches on state
 *   variables, an arm per value, each arm a program piece of its own jumping back to the next row.
 *
 * **Where text goes**, each a rule measured on all 348 text instructions of each of the sixteen: a body line is
 * centred on the 176 pixel width rounded down, `floor((176 - width) / 2)`, as on the firmware screens; a button's
 * word is centred on the button, `x + floor((width - w) / 2)` for a button at x of width 81 or 164; a word of
 * the key below the screen is centred on that half of the screen, the left half for "Back", the right for
 * "OK"; the page number ends at x 18. The title at 6, 4, the "/" at 18, the page count at 23 and "pages" at 35
 * are measured constants, as is every y. The right half rule rests on "OK" alone, and the full width button
 * rule and the body rule are one function, so neither split is a test of the other.
 *
 * **Inline or by reference** follows the compiler's one inline copy: a text the screens draw that
 * a program outside them already holds is drawn by reference to it, a home the description carries; otherwise
 * the first program to draw it holds it inline and every later one points there. "First" is the order the
 * programs are laid out in, which is mode order, a screen's chrome before its pages, and in a page the main
 * line first, every piece a switch joins at, then each switch's arms: measured on the sixteen, so the builder
 * builds in that order and decides each text the same way.
 *
 * **What the description carries**, read off a configuration: which mode each screen is; per page its hit
 * page; the pictures, in walk order; the fonts, one per role; the build year, since the Year picker offers the
 * build year and the two either side of it, measured on all nineteen compiles (2025 to 2027 on the sixteen,
 * 2022 to 2024 on the two of 2023, 2012 to 2014 on the Dutch one of 2013), a year whose range holds a leap
 * year bringing two screens more, `oneFixedScreenNames`, and a year other than the compile's own needing digits its font
 * sets may not hold, refused by the speller; and every other number the
 * configuration chose, in one walk order. **What is generated**: every opcode, every constant operand, the tags
 * and their order, every list's instructions, the switches' cases, every word and where it is drawn, the page
 * counts and numbers, which text is drawn inline, and the programs' and records' bytes.
 *
 * **The lists below them are built too**: the 154 on each of the sixteen that the screens' own lists call, through
 * every level, and the wiring does not build, among them the clock's setters and handlers, the key lights' off lists
 * and the list turning the Remote Assistant on, each at the index the description reads. What is left below them, five
 * lists, is the wiring's. A list another screen set reaches as well is built by each, identically, and `oneBuiltBytes`
 * gives its bytes to the first in `ONE_BUILT` order.
 *
 * **A leap year in the Year picker's range** brings two screens more, the leap year's Month picker and the Day 29
 * picker, after the twenty three, `oneFixedScreenNames`, so such a build
 * year is built rather than refused. Their shape is the other pickers', read on Logitech's two European compiles, which
 * hold them in English.
 *
 * **The template language, the description reader and the builder are `screentemplate.ts`'**, shared there with
 * the tour and the Remote Assistant, which need them too; this module keeps the twenty three
 * screens, how each is found and the build year.
 *
 * Found by structure in any language, and rebuilt byte for byte from Logitech's English compiles; skin 54, the
 * Harmony One the spare reports. Read only towards hardware: the result is pieces.
 */
import type { Container } from '../../container/gspm.ts';
import type { ContainerLayout, ContainerPiece } from '../../assembly/frame.ts';
import { layOutContainer, takeApart } from '../../assembly/frame.ts';
import { ACTION_LIST_INDEX_OPCODE, eventMap, modeRecords, taggedList } from '../../container/sections.ts';
import { ENTER_MODE as ENTER_OPCODE } from '../../inventory/inventory.ts';
import { SCREEN_CALL, SCREEN_DRAW_IMAGE, SCREEN_FILL, SCREEN_TEXT_AT, SCREEN_TEXT_INLINE, screenProgram } from '../../screens/screen.ts';
import { ScreenRecordError, assertRebuilt, recordReading, withModeRecords } from '../../compose/screenrecords.ts';
import { type ValueReader, blobReader } from '../../shared/spelling.ts';
import { dropModePages } from '../../shared/dropmodes.ts';
import type { PieceTarget } from '../../assembly/statetables.ts';
import {
  ARROWS, ASSISTANT_ON, BAND, CLICK, ENTER, type Entry, HALF, HEADER, LIGHT_5_OFF, LIGHT_7_OFF, LIST, MAP, PAGE_KEYS_OFF, type Part,
  SCAN_38, SET, STATE_WRITE, SWALLOW, type Step, TAG_CLOCK, TAG_ENTER, TAG_HEADER, TAG_LEAVE, TIMER_CANCEL, TIMER_START, TITLE_AT,
  type BuiltTemplateScreens, type TemplatePage, type TemplateScreen, type TemplateScreensDescribed, type TemplateScreensSpec, banded,
  buildTemplateScreens, carriedNumbers, centred, chrome as templateChrome, describeTemplateScreens, font as fontPart, k, lowByte, named,
  owns, picture, press, templatePicturePlaces, text, write,
} from './screentemplate.ts';
// Code 9's screen is one of the thirty status screens, whose one shape `statusscreens.ts` states, so
// it is built through that rather than written here a second time.
import { DISPLAY_TEST_CODE, statusScreen } from './statusscreens.ts';
import { ONE_WORDS } from './words.ts';

const FIRST_BLOCK = 48;
const BLOCKS = 6;
const LEFT_KEY = 43;

/** The fonts the screens select, by what they draw; each is a number the configuration chose. */
export type FixedScreenFont = 'title' | 'count' | 'item' | 'wide' | 'key' | 'body' | 'ok';
export const FIXED_SCREEN_FONTS: readonly FixedScreenFont[] = ['title', 'count', 'item', 'wide', 'key', 'body', 'ok'];

type FixedPage = TemplatePage<FixedScreenFont>;
type FixedScreen = TemplateScreen<FixedScreenFont>;
type FixedPart = Part<FixedScreenFont>;

const font = (which: FixedScreenFont): Part<FixedScreenFont> => fontPart(which);
/** A chrome in these screens' title and count fonts, `screentemplate.ts`' `chrome`. */
const chrome = (title: string | undefined, pages: number): Part<FixedScreenFont>[] =>
  templateChrome<FixedScreenFont>(title, pages, { title: 'title', count: 'count' });

/** The word of the left key below the screen, centred on the left half, in the key font. */
const leftKey = (...words: readonly (readonly [string, number])[]): FixedPart[] =>
  [font('key'), ...words.map(([word, y]) => text(word, { in: [0, HALF] }, y))];
const backKey = (): FixedPart[] => leftKey([ONE_WORDS.back, 202]);

/** The page number ending at x 18 and the "/" after it, in the count font. */
const pageNumber = (page: number): FixedPart[] => [font('count'), text(String(page), { endAt: 18 }, 18), text('/', 18, 18)];

/** A button: its picture's place and width, and how far below its top its word sits. */
interface Button { x: number; y: number; width: number; below: number }
const half = (x: number, y: number): Button => ({ x, y, width: 81, below: 20 });
const whole = (y: number): Button => ({ x: 6, y, width: 164, below: 19 });
/** Six half width buttons, two to a row, in reading order. */
const GRID: readonly Button[] = [half(6, 38), half(89, 38), half(6, 92), half(89, 92), half(6, 146), half(89, 146)];

interface Item { word: string; step: Step }

/**
 * A picker: its items on pages of the buttons given, the n items of a page at scans 48 on and Back at the next
 * scan, or scan 43 when the page holds six, entering `back`; its chrome counts its pages where there are several.
 */
function picker(
  name: string, title: string, own: readonly Entry[], items: readonly Item[], buttons: readonly Button[], itemFont: FixedScreenFont,
  back: string,
): FixedScreen {
  const pages: FixedPage[] = [];
  const count = Math.ceil(items.length / buttons.length);
  for (let p = 0; p < count; p += 1) {
    const on = items.slice(p * buttons.length, (p + 1) * buttons.length);
    const parts: FixedPart[] = [{ op: 'chrome' }];
    on.forEach((item, i) => {
      const b = buttons[i] as Button;
      parts.push(picture(b.x, b.y));
      if (i === 0) parts.push(font(itemFont));
      parts.push(text(item.word, { in: [b.x, b.width] }, b.y + b.below));
    });
    parts.push(...backKey());
    if (count > 1) parts.push(...pageNumber(p + 1));
    const backScan = on.length < BLOCKS ? FIRST_BLOCK + on.length : LEFT_KEY;
    const list: Entry[] = [...on.map((item, i): Entry => [press(FIRST_BLOCK + i), item.step]), [press(backScan), owns(CLICK, to(back))]];
    pages.push({ list, parts });
  }
  return { name, own, chrome: chrome(title, count), pages };
}

// ---------------------------------------------------------------------------------------------------------
// Roles: every number the screens take that is not a list of their own says which
// number of the configuration's it is, `named`, so a configuration built from nothing can number them,
// `numbering.ts`. The reader and the builder ignore roles; Options' roles were named
// first, for carrying Options from one form to the other, and keep their names.

/** The enter of the screen named `screen`, by its name in `ONE_FIXED_SCREENS`. */
const to = (screen: string): Step => named(ENTER, `mode ${screen}`);
/** The wiring's lists the screens' entering lists call: the page keys' lights, channel 5's and channel 7's. */
const PAGE_KEYS_ON = named(LIST, 'page keys on');
const LIGHT_5_ON = named(LIST, 'light 5 on');
const LIGHT_7_ON = named(LIST, 'light 7 on');
/** The wiring's list a blank screen's leaving list calls, `events`. */
const EVENTS = named(LIST, 'events');
/** The variable the clock pickers' lists read and write, and the one AM and PM write. */
const CLOCK_VARIABLE = 'clock picker variable';
const TIME_OF_DAY_VARIABLE = 'time of day variable';

/** The clock's fields as the `0x29` handler names them: minute 1, hour 2, day 3, month 5, year 6. */
const FIELD = { minute: 1, hour: 2, day: 3, month: 5, year: 6 } as const;

// ---------------------------------------------------------------------------------------------------------
// The lists below the screens: every list the screens' own lists call that the wiring does not
// build, stated here as the screens' own lists are and built with them, its index the description's. The lists
// the wiring builds stay `LIST`, a number: the key lights' on lists, `lights` and `events`.

/** The leaving list of every screen that lights the page keys and the key of channel 5 on entering. */
const LEAVE_LIGHTS = [PAGE_KEYS_OFF, LIGHT_5_OFF] as const;
/** The entering list's two calls of the wiring's on lists, the page keys' pair and channel 5's. */
const ENTER_LIGHTS = [PAGE_KEYS_ON, LIGHT_5_ON] as const;

/**
 * A setter a clock picker's button runs: `07 FFFF` and the firmware's clock variable of the field written. The
 * clock is state variables 0 to 6 on every configuration, so the variable is the field and not a
 * number the configuration chose; the value is the button's, a day counting from 0, and a year
 * less 2000.
 */
const setField = (field: number, value: number): Step => {
  // One step per field and value, since Logitech's compiles hold one list per setter however many pickers run it: the
  // Day 28, Day 30 and Day 31 pickers share the list writing each day, on 16 of 16, and a numbering
  // shares a list between screens only where the template states it once, `numbering.ts`.
  const key = `${field} ${value}`;
  const made = SETTERS.get(key) ?? owns(SET, k(STATE_WRITE + field, value));
  SETTERS.set(key, made);
  return made;
};
const SETTERS = new Map<string, Step>();

/**
 * What a clock picker opens with, in the order its `0x29` handler and its entering list repeat it: the field
 * selected, `1F EF00 | field`, and on the Year picker the offset of its first year, `0x79`. `w` is the operand
 * of the `0x77` and `0x78` that follow, 6 on the clock fields' pickers and 3 on the Year's; what it means is not
 * read.
 */
interface ClockHead { head: readonly Step[]; w: number; map: 'clock grid map' | 'clock column map' }

/**
 * Tag `0x29`'s handler, which the firmware runs as the clock ticks over, and the chain of three lists below it, each
 * picker's own but the last, which the six pickers of two digits (Month, the three Days, Hour and Minute) share and the
 * Year's has a copy of with its own `w`: it runs `0x70` and a variable twice, once with `07` in the high byte in a list
 * of its own, compares by band `0xF0` and `0xEE`, and looks a value map up.
 */
function clockHandler({ head, w, map }: ClockHead): Step {
  // Every variable here is the one the pickers read, the configuration's first two byte variable.
  const variable = named(banded(0xed, 'variable'), CLOCK_VARIABLE);
  // The last list is one step per form, so the pickers that share it in Logitech's compiles share it here, where a
  // numbering shares a list between screens only when the template states it once, `numbering.ts`.
  const form = `${w} ${map}`;
  const last = CLOCK_LAST.get(form) ?? owns(k(0x77, w), k(0x78, w), CLOCK_READ, k(BAND, 0xfb00), named(banded(0xf0, 'variable'), CLOCK_VARIABLE), named(banded(0xee, 'variable'), CLOCK_VARIABLE), named(MAP, map));
  CLOCK_LAST.set(form, last);
  const chain = owns(named(lowByte(0x70, 0x00, 'variable'), CLOCK_VARIABLE), owns(...head, variable, ...head, last));
  return owns(k(BAND, 0xe700), variable, ...head, k(0x77, w), chain);
}

const CLOCK_LAST = new Map<string, Step>();
/** The list the last list calls, `07` in the high byte: one list on all seven pickers, the Year's copy too, 16 of 16. */
const CLOCK_READ = owns(named(lowByte(0x70, 0x07, 'variable'), CLOCK_VARIABLE), SWALLOW);

/** The list a clock field's picker's entering list calls first: the field selected and the `0x77` the handler runs. */
const fieldEnter = (field: number): Step => owns(k(BAND, 0xef00 | field), k(0x77, 6), k(BAND, 0xf776), k(0x07, 0xfff7));

/**
 * The Hour picker's entering list's first call, and Time of Day's PM: `1F FB0C`, a comparison of the firmware's
 * hour, variable 2, and the hour moved by twelve, `1F FAF4` back on entering and `1F FA0C` on for PM. The
 * firmware's variables 0 to 17 are every configuration's, so the comparison is a constant, as the wiring writes it.
 */
const twelve = (form: number, by: number): Step =>
  owns(k(BAND, 0xfb0c), owns(k(0x71, (form << 8) | 2), owns(k(BAND, 0xf002), k(BAND, 0xfa00 | by), k(BAND, 0xee02))));

/** The clock pickers' own key map: a page of several swallows no arrow, and tag `0x29` writes the picker's field. */
function clockOwn(enter: readonly Step[], field: number, single = false): Entry[] {
  return [
    ...(single ? ARROWS : []),
    [TAG_ENTER, owns(TIMER_START, ...enter)],
    [TAG_LEAVE, owns(TIMER_CANCEL, ...LEAVE_LIGHTS)],
    [TAG_CLOCK, clockHandler({ head: [k(BAND, 0xef00 | field)], w: 6, map: 'clock grid map' })],
    SCAN_38, [TAG_HEADER, HEADER],
  ];
}
const months = (): readonly string[] => ONE_WORDS.months;

/**
 * A day picker of `days` days: each day writes the day and goes on to the Hour picker, and Back enters `back`, the
 * Month picker, or where the Year picker offers a leap year the one whose February enters the Day 29 picker for
 * every Day picker but Day 28's, `LEAP_MONTH`.
 */
function dayPicker(days: number, back = 'Month'): FixedScreen {
  const items = Array.from({ length: days }, (_, d): Item => ({
    word: String(d + 1), step: owns(CLICK, setField(FIELD.day, d), k(0x07, 0xfff8), to('Hour')),
  }));
  return picker(`Day ${days}`, ONE_WORDS.dayTitle, clockOwn([fieldEnter(FIELD.day), ...ENTER_LIGHTS], FIELD.day), items, GRID, 'item', back);
}

/**
 * The name of the second Month picker a Year picker offering a leap year brings, titled "Month" as the first is, whose
 * February enters the Day 29 picker: the leap year's button enters it, the other two years' the first.
 */
export const LEAP_MONTH = 'Month in a leap year';
/** The two screens a Year picker offering a leap year brings, after the twenty three in the order a description lists them. */
export const LEAP_SCREENS: readonly string[] = [LEAP_MONTH, 'Day 29'];

/** The leap year among the three a Year picker of `year` offers, the year and the one either side, or undefined. */
export function leapYearOffered(year: number): number | undefined {
  return [year - 1, year, year + 1].find((one) => (one % 4 === 0 && one % 100 !== 0) || one % 400 === 0);
}

/**
 * The five screen sensitivity levels in the order the picker shows them, each by its English name, which names its
 * confirmation screen in a description, and what it writes. The words drawn for them are the language's,
 * `OneWords.sensitivityLevels` in the same order; `oneFixedScreenModes` finds a confirmation by the level its button
 * sends and not by the word it draws.
 */
export const ONE_SENSITIVITY_LEVELS: readonly (readonly [string, number])[] = [
  ['Very Low', 0xf508], ['Low', 0xf50c], ['Medium', 0xf500], ['High', 0xf504], ['Very High', 0xf507]];
const SENSITIVITY = ONE_SENSITIVITY_LEVELS;

/** The seven blank screens in mode order, by what their enter and leave lists do. */
function blank(index: number, kind: 'three' | 'two', extra: boolean): FixedScreen {
  const enter = kind === 'three'
    ? [k(0x07, 0xfffb), k(BAND, 0xfe03), TIMER_START]
    : [k(0x07, 0xfffb), k(BAND, 0xfe02), k(BAND, 0xe805), TIMER_START];
  // The wiring's `events`, then the page keys' off list.
  const leave = kind === 'three'
    ? [k(BAND, 0xfd03), EVENTS, TIMER_CANCEL, PAGE_KEYS_OFF]
    : [k(0x07, 0xfffb), k(BAND, 0xfd02), EVENTS, TIMER_CANCEL, PAGE_KEYS_OFF];
  // Two of the seven increment the wiring's `readyVar` on entering.
  const ready = named(banded(0xf2, 'variable'), 'ready variable');
  return {
    name: `Blank ${index}`,
    own: [...ARROWS, [TAG_ENTER, owns(...enter, ...(extra ? [ready] : []))], [TAG_LEAVE, owns(...leave)], SCAN_38],
    chrome: [picture(0, 0), { op: 'return' }],
    pages: [{ list: [], parts: [{ op: 'chrome' }] }],
  };
}

/**
 * The bottom left key's word on Options, by whether an activity runs: "Activities" or "Current Activity", and the
 * page number after it where Options has several pages.
 */
const optionsKey = (page: number | undefined): FixedPart => ({
  op: 'switch', role: 'options key variable',
  arms: [
    { match: 0, parts: leftKey([ONE_WORDS.activitiesKey, 202]) },
    { match: 1, parts: leftKey([ONE_WORDS.currentActivityKey[0], 196], [ONE_WORDS.currentActivityKey[1], 207]) },
  ],
  then: page === undefined ? [] : pageNumber(page),
});
const row = (y: number, ...words: readonly (readonly [string, number])[]): FixedPart[] =>
  [picture(6, y), font('wide'), ...words.map(([word, below]) => text(word, { in: [6, 164] }, y + below))];

// Options' numbers by role, so its form without the Remote Assistant's and the Tutorial's rows is numbered from the
// form a configuration holds, `carriedNumbers`. The reader and the builder ignore a role, so Logitech's Options reads
// and builds unchanged by them.
const OPTIONS_KEY_MAP = named(MAP, 'options key map');
const OPTIONS_SOUND_MAP = named(MAP, 'options sound map');
const OPTIONS_DATE = owns(CLICK, named(ENTER, 'options date'));
const OPTIONS_SENSITIVITY = owns(CLICK, named(ENTER, 'options sensitivity'));
const OPTIONS_LIGHT_5_ON = named(LIST, 'options light 5 on');
const OPTIONS_PAGE_KEYS_ON = named(LIST, 'options page keys on');
const OPTIONS_LEAVE: Entry = [TAG_LEAVE, owns(TIMER_CANCEL, LIGHT_5_OFF, PAGE_KEYS_OFF, LIGHT_5_OFF)];
/** Options' entering list, by name, since its form of one page holds fewer steps than the form it is numbered from. */
const optionsEnter = (...steps: Step[]): Entry => [TAG_ENTER, named(owns(TIMER_START, ...steps), 'options enter')];
const OPTIONS_OWN: readonly Entry[] = [
  // The wiring's on lists of channel 5, the page keys and channel 5 again, and the off lists in their order.
  optionsEnter(OPTIONS_LIGHT_5_ON, OPTIONS_PAGE_KEYS_ON, OPTIONS_LIGHT_5_ON), OPTIONS_LEAVE,
  SCAN_38, [TAG_HEADER, HEADER],
];
/**
 * Options of one page enters as Logitech's one page screens do, the timer and channel 5's on list and **not** the page
 * keys' on list: Screen Sensitivity's and Time of Day's entering lists are exactly that on every compile read, where
 * every screen of several pages calls the page keys' list as well. Calling it lit the page keys over a screen with
 * nothing to turn to, which the spare Harmony One showed at the bench. Leaving still
 * switches them off, as the one page screens' leaving lists do too.
 */
const OPTIONS_ONE_PAGE_OWN: readonly Entry[] = [
  optionsEnter(OPTIONS_LIGHT_5_ON), OPTIONS_LEAVE, SCAN_38, [TAG_HEADER, HEADER],
];
/** Screen sounds' row, which writes the button sound variable's other value through its value map. */
const soundRow = (y: number): FixedPart => ({
  op: 'switch', role: 'options sound variable',
  arms: [
    { match: 0, parts: row(y, [ONE_WORDS.screenSoundsOff, 19]) },
    { match: 1, parts: row(y, [ONE_WORDS.screenSoundsOn, 19]) },
  ],
  then: [],
});

/** The Remote Assistant's row, "Turn Remote Assistant" over "On" where it is hidden and "Off" where it shows. */
const assistantRow = (then: readonly FixedPart[]): FixedPart => ({
  op: 'switch', role: 'options assistant variable',
  arms: [{ match: 3, parts: row(38, [ONE_WORDS.remoteAssistant, 13], [ONE_WORDS.on, 25]) },
    { match: [0, 2], parts: row(38, [ONE_WORDS.remoteAssistant, 13], [ONE_WORDS.off, 25]) }],
  then,
});

/**
 * Options. **As Logitech's compiles hold it**, measured on the sixteen English compiles of skin 54, two pages:
 * "Turn Remote Assistant On" or "Off", "Tutorial" and "Date and Time", then "Turn Screen Sounds Off" or "On" and
 * "Screen Sensitivity". **Without the welcome tour and the Remote Assistant**, our form,
 * the first two rows are gone and the three left are one page in the same order: so its own key map swallows the page
 * arrows, as every one page screen's does, and it draws no page count and no page number.
 *
 * **With the Remote Assistant and without the tour**, `assistant`, a form of ours no compile holds: Logitech's two
 * pages with the Tutorial's row taken out, so the Assistant's row stays first on the first page, as theirs, and Date
 * and Time moves up into the Tutorial's place; the second page is theirs. Both pages are then two rows over the left
 * key, the hit page Logitech's second page is touched through, so nothing is drawn or touched that their compiles do
 * not hold. Which form a configuration holds is its Options' page count and its first page's bindings, `optionsForm`.
 */
function optionsScreen(tour: boolean, assistant = false): FixedScreen {
  if (!tour && assistant) {
    return {
      name: 'Options',
      own: OPTIONS_OWN,
      chrome: chrome(ONE_WORDS.optionsTitle, 2),
      pages: [
        {
          list: [[press(48), named(MAP, 'options assistant map')], [press(49), OPTIONS_DATE], [press(50), OPTIONS_KEY_MAP]],
          parts: [{ op: 'chrome' }, assistantRow([...row(92, [ONE_WORDS.dateAndTime, 19]), optionsKey(1)])],
        },
        {
          list: [[press(48), OPTIONS_SOUND_MAP], [press(49), OPTIONS_SENSITIVITY], [press(50), OPTIONS_KEY_MAP]],
          parts: [{ op: 'chrome' }, { ...soundRow(38), then: [...row(92, [ONE_WORDS.screenSensitivity, 19]), optionsKey(2)] } as FixedPart],
        },
      ],
    };
  }
  if (!tour) {
    const sounds = soundRow(92);
    return {
      name: 'Options',
      own: [...ARROWS, ...OPTIONS_ONE_PAGE_OWN],
      chrome: chrome(ONE_WORDS.optionsTitle, 1),
      pages: [{
        list: [[press(48), OPTIONS_DATE], [press(49), OPTIONS_SOUND_MAP], [press(50), OPTIONS_SENSITIVITY], [press(51), OPTIONS_KEY_MAP]],
        parts: [{ op: 'chrome' }, ...row(38, [ONE_WORDS.dateAndTime, 19]),
          { ...sounds, then: [...row(146, [ONE_WORDS.screenSensitivity, 19]), optionsKey(undefined)] } as FixedPart],
      }],
    };
  }
  return {
    name: 'Options',
    own: OPTIONS_OWN,
    chrome: chrome(ONE_WORDS.optionsTitle, 2),
    pages: [
      {
        list: [[press(48), named(MAP, 'options assistant map')], [press(49), owns(CLICK, ASSISTANT_ON)], [press(50), OPTIONS_DATE],
          [press(51), OPTIONS_KEY_MAP]],
        parts: [{ op: 'chrome' }, assistantRow([
          ...row(92, [ONE_WORDS.tutorial, 19]), picture(6, 146), text(ONE_WORDS.dateAndTime, { in: [6, 164] }, 165),
          optionsKey(1),
        ])],
      },
      {
        list: [[press(48), OPTIONS_SOUND_MAP], [press(49), OPTIONS_SENSITIVITY], [press(50), OPTIONS_KEY_MAP]],
        parts: [{ op: 'chrome' }, { ...soundRow(38), then: [...row(92, [ONE_WORDS.screenSensitivity, 19]), optionsKey(2)] } as FixedPart],
      },
    ],
  };
}

/**
 * The twenty three screens, in the order a description lists them; `year` is the build year the Year picker
 * is centred on, `tour` whether Options holds the Remote Assistant's and the Tutorial's rows, `hours` the clock's,
 * and `assistant` whether Options holds the Remote Assistant's row without the tour's, `optionsScreen`.
 * On a twenty four hour clock, as Logitech's two European compiles of skin 59 hold it, the Hour picker offers "00" to
 * "23" on four pages and enters the Minute picker without moving the hour by twelve, and a minute sets the clock and
 * enters Options as AM and PM do, so there is no Time of Day picker and twenty two screens.
 */
function fixedScreens(year: number, tour = true, hours: ClockHours = 12, assistant = false): FixedScreen[] {
  const leap = leapYearOffered(year);
  const confirmation = (level: string, word: string): FixedScreen => ({
    name: `Sensitivity ${level}`,
    own: [...ARROWS, [TAG_ENTER, owns(TIMER_START, LIGHT_7_ON)], [TAG_LEAVE, owns(TIMER_CANCEL, LIGHT_7_OFF)], SCAN_38, [TAG_HEADER, HEADER]],
    chrome: chrome(undefined, 1),
    pages: [{
      list: [[press(49), owns(CLICK, to('Options'))]],
      parts: [{ op: 'chrome' }, font('body'), centred(ONE_WORDS.sensitivitySet, 105), centred(word, 117),
        font('ok'), text(ONE_WORDS.ok, { in: [HALF, HALF] }, 201)],
    }],
  });
  const sensitivityButtons = [half(6, 38), half(89, 38), half(48, 92), half(6, 146), half(89, 146)];
  const hourWords = hours === 12
    ? Array.from({ length: 12 }, (_, h) => `${h === 0 ? 12 : h}:00`)
    : Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'));
  // On a twelve hour clock a minute leads on to AM or PM, which set the clock; on twenty four it sets the clock itself.
  const minuteStep = (m: number): Step => (hours === 12
    ? owns(CLICK, setField(FIELD.minute, m), to('Time of Day'))
    : owns(CLICK, setField(FIELD.minute, m), k(0x07, 0xfff9), to('Options')));
  const hourEnter = hours === 12 ? [twelve(3, 0xf4), fieldEnter(FIELD.hour), ...ENTER_LIGHTS] : [fieldEnter(FIELD.hour), ...ENTER_LIGHTS];
  // The Year picker's `0x79` takes the first year it offers, less 2000, off the clock's year: -25 (`FFE7`) on
  // the sixteen of 2026, -22 on the two of 2023 and -12 on the Dutch one of 2013, so it is generated from the
  // build year rather than written as the sixteen's constant. Found by the blind reviewer.
  const yearOffset = (2001 - year) & 0xffff;
  // What the Year picker's entering list and its `0x29` handler open with: the year field and that offset.
  const yearHead = [k(BAND, 0xef00 | FIELD.year), k(0x79, yearOffset)];
  // Each month's button enters the Day picker of its length; February's is 28, and 29 on the Month picker the leap
  // year's button enters, where the Year picker offers one.
  const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const month = (name: string, february: number): FixedScreen => picker(name, ONE_WORDS.monthTitle, clockOwn([fieldEnter(FIELD.month), ...ENTER_LIGHTS], FIELD.month),
    months().map((word, m) => ({ word, step: owns(CLICK, setField(FIELD.month, m), to(`Day ${m === 1 ? february : monthDays[m] as number}`)) })), GRID, 'item',
    'Year');
  // On Logitech's two European compiles, whose Year picker offers a leap year, the Day 29, 30 and 31 pickers' Back
  // enters the leap year's Month picker and Day 28's the other, read back through these templates; the
  // Dutch one, the third holding the two screens, was read so by a scratch script only, its words not being ours.
  const longBack = leap === undefined ? 'Month' : LEAP_MONTH;
  return [
    { ...statusScreen<FixedScreenFont>(DISPLAY_TEST_CODE, { title: 'title', body: 'body' }), name: 'LCD Module Failed' },
    optionsScreen(tour, assistant),
    picker('Screen Sensitivity', ONE_WORDS.sensitivityTitle,
      [...ARROWS, [TAG_ENTER, owns(TIMER_START, LIGHT_5_ON)], [TAG_LEAVE, owns(TIMER_CANCEL, ...LEAVE_LIGHTS)], SCAN_38, [TAG_HEADER, HEADER]],
      SENSITIVITY.map(([level, writes], i) => ({ word: ONE_WORDS.sensitivityLevels[i] as string, step: owns(CLICK, k(0x3f, writes), to(`Sensitivity ${level}`)) })),
      sensitivityButtons, 'item',
      'Options'),
    ...SENSITIVITY.map(([level], i) => confirmation(level, ONE_WORDS.sensitivityLevels[i] as string)),
    picker('Year', ONE_WORDS.yearTitle,
      [...ARROWS,
        [TAG_ENTER, owns(TIMER_START, ...yearHead, owns(k(0x77, 3), k(BAND, 0xf776), k(0x07, 0xfff7)), LIGHT_5_ON)],
        [TAG_LEAVE, owns(TIMER_CANCEL, ...LEAVE_LIGHTS)],
        [TAG_CLOCK, clockHandler({ head: yearHead, w: 3, map: 'clock column map' })],
        SCAN_38, [TAG_HEADER, HEADER]],
      [year - 1, year, year + 1].map((one) => ({ word: String(one), step: owns(CLICK, setField(FIELD.year, one - 2000), to(one === leap ? LEAP_MONTH : 'Month')) })),
      [whole(38), whole(92), whole(146)], 'wide', 'Options'),
    month('Month', 28),
    dayPicker(28), dayPicker(30, longBack), dayPicker(31, longBack),
    picker('Hour', ONE_WORDS.hourTitle, clockOwn(hourEnter, FIELD.hour),
      hourWords.map((word, h) => ({ word, step: owns(CLICK, setField(FIELD.hour, h), to('Minute')) })), GRID, 'item', 'Day 31'),
    picker('Minute', ONE_WORDS.minuteTitle, clockOwn([fieldEnter(FIELD.minute), ...ENTER_LIGHTS], FIELD.minute),
      Array.from({ length: 60 }, (_, m) => ({ word: String(m).padStart(2, '0'), step: minuteStep(m) })),
      GRID, 'item', 'Hour'),
    // AM and PM write 0 and 1 to a variable the configuration chose, PM moving the hour on by twelve first.
    ...(hours === 12 ? [picker('Time of Day', ONE_WORDS.timeOfDayTitle,
      [...ARROWS, [TAG_ENTER, owns(TIMER_START, LIGHT_5_ON)], [TAG_LEAVE, owns(TIMER_CANCEL, ...LEAVE_LIGHTS)], [TAG_HEADER, HEADER]],
      [{ word: ONE_WORDS.am, step: owns(CLICK, owns(SET, named(write(0), TIME_OF_DAY_VARIABLE)), k(0x07, 0xfff9), to('Options')) },
        { word: ONE_WORDS.pm, step: owns(CLICK, twelve(2, 0x0c), owns(SET, named(write(1), TIME_OF_DAY_VARIABLE)), k(0x07, 0xfff9), to('Options')) }],
      [half(6, 38), half(89, 38)], 'item', 'Minute')] : []),
    blank(1, 'three', false), blank(2, 'three', false), blank(3, 'three', true),
    blank(4, 'two', false), blank(5, 'two', false), blank(6, 'two', false), blank(7, 'two', true),
    // A leap year's two last, so the twenty three keep their places in a description whatever the year.
    ...(leap === undefined ? [] : [month(LEAP_MONTH, 29), dayPicker(29, LEAP_MONTH)]),
  ];
}

/**
 * The screens' names, in the order a description lists them, for a build year whose Year picker offers no leap year:
 * the twenty three every compile of skin 54 in English holds. Where it offers one, `LEAP_SCREENS` follow them,
 * `oneFixedScreenNames`.
 */
export const ONE_FIXED_SCREENS: readonly string[] = fixedScreens(2026).map((one) => one.name);

/**
 * The screens' names for a build year, in the order a description lists them: the twenty three, and where the Year
 * picker offers a leap year the leap year's Month picker and the Day 29 picker after them. Logitech's compiles hold
 * those two exactly where the Year picker offers a leap year, 19 of 19 both ways, seen on the two European compiles of
 * 2023 (2024 in range) and the Dutch one of 2013 (2012), each in another look or language.
 */
export function oneFixedScreenNames(year: number, hours: ClockHours = 12): readonly string[] {
  const names = hours === 12 ? ONE_FIXED_SCREENS : ONE_FIXED_SCREENS.filter((name) => name !== 'Time of Day');
  return leapYearOffered(year) === undefined ? names : [...names, ...LEAP_SCREENS];
}

/** A clock of twelve hours, as every English compile of skin 54 holds, or of twenty four, as the European ones. */
export type ClockHours = 12 | 24;

/**
 * The twenty three as templates for a build year and a form of Options, in the order a description lists them, for a
 * configuration numbered from nothing, `numbering.ts`: twenty five where the Year picker offers a leap year, `oneFixedScreenNames`.
 */
export function oneFixedScreenTemplates(
  year: number,
  tour: boolean,
  hours: ClockHours = 12,
  assistant = false,
): TemplateScreen<FixedScreenFont>[] {
  return fixedScreens(year, tour, hours, assistant);
}

/**
 * The hit page each page of the twenty three is touched through, by its name in `hitpages.ts`' table, per screen in
 * the order a description lists them, for a configuration numbered from nothing: code 9's
 * message; Options' three rows, and its second page's two where it keeps the tour's rows; Screen Sensitivity's five
 * buttons; a confirmation's message over OK; the Year's three rows; a picker's page by how many of the six buttons
 * it fills, six, four, two or one; a blank screen's page of no area. Each page's hit page on all sixteen English
 * compiles of skin 54, `test/families/harmony-one/onenumbering.test.ts`.
 */
export function oneFixedHitPages(year: number, tour: boolean, hours: ClockHours = 12, assistant = false): string[][] {
  const filled: Readonly<Record<number, string>> = { 6: 'six buttons', 5: 'five buttons', 4: 'four buttons', 2: 'two buttons', 1: 'one button' };
  // Options with the Remote Assistant's row and not the tour's is two rows on each of its pages, `optionsScreen`.
  const options = tour ? ['three rows', 'two rows'] : assistant ? ['two rows', 'two rows'] : ['three rows'];
  return fixedScreens(year, tour, hours, assistant).map((screen) => {
    if (screen.name === 'LCD Module Failed') return ['message'];
    if (screen.name === 'Options') return options;
    if (screen.name === 'Screen Sensitivity') return ['sensitivity'];
    if (screen.name.startsWith('Sensitivity ')) return ['confirmation'];
    if (screen.name === 'Year') return ['three rows'];
    if (screen.name.startsWith('Blank ')) return ['blank'];
    // A picker's page binds a press per button it fills and Back.
    return screen.pages.map((page) => {
      const name = filled[page.list.length - 1];
      if (name === undefined) throw new ScreenRecordError(`${screen.name} has a page of ${page.list.length - 1} buttons, which no hit page is`);
      return name;
    });
  });
}

// ---------------------------------------------------------------------------------------------------------
// Which mode each screen is.

/**
 * The mode each of the twenty three screens is, found by its look: code 9's screen by the event map, the
 * others by what they draw, the title at 6, 4 their chrome draws, the confirmations by their level, the Day
 * pickers by how many days they offer, and the blank screens as the seven modes of one page whose chrome draws
 * only a picture and whose own key map binds the arrows, the two handlers and scan 38, in mode order. Where the
 * configuration's build year offers a leap year, `oneFixedScreenNames`, the two it brings after them: the Day 29
 * picker by its days, and of the two Month pickers the one whose page lists enter the Day 29 picker. Refuses a
 * configuration holding one of them other than once.
 */
export function oneFixedScreenModes(c: Container): number[] {
  const all = modeRecords(c) ?? [];
  const found = fixedLooks(c);
  const names = oneFixedScreenNamesOf(c, found, all);
  if (names.includes(LEAP_MONTH)) {
    // The two Month pickers told apart by where February goes: the leap year's enters the Day 29 picker.
    const day29 = found.get('Day 29') ?? [];
    const months = found.get('Month') ?? [];
    const leap = months.filter((mode) => day29.length === 1 && entersMode(c, all[mode] as (typeof all)[number], day29[0] as number));
    found.set(LEAP_MONTH, leap);
    found.set('Month', months.filter((mode) => !leap.includes(mode)));
  }
  return names.map((name) => {
    const modes = found.get(name) ?? [];
    if (modes.length !== 1) throw new ScreenRecordError(`the configuration holds ${modes.length} screens of the look of ${name}, not one`);
    return modes[0] as number;
  });
}

/** The clock's fields as a picker's `0x29` handler selects them, `1F EF00 | field`, by the picker each names. */
const PICKER_OF_FIELD: Readonly<Record<number, string>> = { [FIELD.year]: 'Year', [FIELD.month]: 'Month', [FIELD.day]: 'Day', [FIELD.hour]: 'Hour', [FIELD.minute]: 'Minute' };

/**
 * **The modes of each look the fixed screens are found by**, `oneFixedScreenModes`, the blank screens numbered in mode
 * order: by structure and never by a word they draw, so a configuration in any language is read alike.
 *
 * * **Code 9's screen** by the event map.
 * * **The clock pickers** by tag `0x29`, which the firmware runs as the clock ticks over and no other screen binds: the
 *   field its handler's list selects, `1F EF00 | field`, names Year, Month, Day, Hour or Minute, and a Day picker is
 *   named by how many days its pages offer, every page's buttons but its Back.
 * * **Screen Sensitivity** as the one page screen whose page binds five buttons each sending the touch panel a level,
 *   `3F F5vv`; **each confirmation** as the screen the button sending its level enters, named by that level,
 *   `ONE_SENSITIVITY_LEVELS`; and **Options** as the screen its Back enters.
 * * **Time of Day** as the screen a minute of the Minute picker enters, where that is not Options: on a twenty four
 *   hour clock a minute sets the clock and goes back to Options, and there is no Time of Day.
 * * **The blank screens** as the seven modes of one page whose chrome draws only a picture and no title and whose own
 *   key map binds the arrows, the two handlers and scan 38.
 *
 * On the eighteen English compiles and every build of ours this finds the modes their English titles, "Options",
 * "Year" and the rest, would, `test/families/harmony-one/onereadersbystructure.test.ts`, and on the Dutch compile it
 * finds them too.
 */
function fixedLooks(c: Container): Map<string, number[]> {

  const all = modeRecords(c) ?? [];
  const lists = c.actionLists() ?? [];
  const status = eventMap(c)?.entries.get(DISPLAY_TEST_CODE);
  if (status === undefined) throw new ScreenRecordError(`the event map names no screen for code ${DISPLAY_TEST_CODE}`);
  const found = new Map<string, number[]>();
  const add = (name: string, mode: number): void => { found.set(name, [...(found.get(name) ?? []), mode]); };
  add('LCD Module Failed', status);

  // What a binding runs, its own instruction or the list it calls, and the mode it enters, if any.
  const body = (entry: { opcode: number; operand: number }): readonly { opcode: number; operand: number }[] =>
    (entry.opcode === ACTION_LIST_INDEX_OPCODE ? lists[entry.operand] ?? [] : [entry]);
  const entered = (entry: { opcode: number; operand: number }): number | undefined =>
    body(entry).find((one) => one.opcode === ENTER_OPCODE)?.operand;
  const pageList = (mode: number, page = 0) => taggedList(c, all[mode]?.pages[page]?.list ?? 0)?.entries ?? [];

  const sensitivity: number[] = [];
  all.forEach((record, mode) => {
    if (mode === status || record.pages.length === 0) return;

    // A clock picker, by the field its `0x29` handler selects.
    const clock = record.entries.find((one) => one.tag === TAG_CLOCK);
    if (clock !== undefined) {
      const field = body(clock).find((one) => one.opcode === BAND && (one.operand & 0xff00) === 0xef00)?.operand;
      const picker = field === undefined ? undefined : PICKER_OF_FIELD[field & 0xff];
      if (picker === 'Day') add(`Day ${record.pages.reduce((sum, _, p) => sum + pageList(mode, p).length - 1, 0)}`, mode);
      else if (picker !== undefined) add(picker, mode);
      return;
    }

    // Screen Sensitivity: one page whose five buttons each send the touch panel a level.
    const levels = pageList(mode).filter((entry) => body(entry).some((one) => one.opcode === SENSITIVITY_OPCODE && (one.operand & 0xff00) === SENSITIVITY_BAND));
    if (record.pages.length === 1 && levels.length === SENSITIVITY.length) {
      sensitivity.push(mode);
      return;
    }

    // A blank screen: its one picture, or the fill a background made one is, and no title.
    const first = screenProgram(c, (record.pages[0] as { program: number }).program) ?? [];
    const call = first.find((one) => one.opcode === SCREEN_CALL);
    const chromeProgram = call === undefined ? undefined : screenProgram(c, call.targets[0] as number);
    if (chromeProgram === undefined) return;
    const titled = chromeProgram.some((one) => (one.opcode === SCREEN_TEXT_AT || one.opcode === SCREEN_TEXT_INLINE)
      && one.operands[0] === TITLE_AT[0] && one.operands[1] === TITLE_AT[1]);
    const tags = record.entries.map((one) => one.tag).sort((a, b) => a - b).join(',');
    const drawn = chromeProgram[0]?.opcode;
    const bare = first.length === 2 && chromeProgram.length === 3 && (drawn === SCREEN_DRAW_IMAGE || drawn === SCREEN_FILL);
    if (!titled && bare && record.pages.length === 1 && tags === [TAG_ENTER, TAG_LEAVE, press(38), press(46), press(47)].join(',')) {
      add('blank', mode);
    }
  });

  // Screen Sensitivity's buttons name its confirmations by the level each sends, and its Back enters Options.
  for (const mode of sensitivity) {
    add('Screen Sensitivity', mode);
    for (const entry of pageList(mode)) {
      const sent = body(entry).find((one) => one.opcode === SENSITIVITY_OPCODE && (one.operand & 0xff00) === SENSITIVITY_BAND)?.operand;
      const to = entered(entry);
      if (to === undefined) continue;
      const level = sent === undefined ? undefined : SENSITIVITY.find(([, writes]) => writes === sent);
      if (sent !== undefined && level === undefined) throw new ScreenRecordError(`Screen Sensitivity sends level 0x${sent.toString(16)}, which is none of the five`);
      add(level === undefined ? 'Options' : `Sensitivity ${level[0]}`, to);
    }
  }

  // Time of Day: where the first minute, scan 48, goes, where that is not Options.
  const minute = found.get('Minute') ?? [];
  const options = found.get('Options') ?? [];
  if (minute.length === 1) {
    const first = pageList(minute[0] as number).find((entry) => entry.tag === press(FIRST_BLOCK));
    const to = first === undefined ? undefined : entered(first);
    if (to !== undefined && !options.includes(to)) add('Time of Day', to);
  }

  const blanks = found.get('blank') ?? [];
  if (blanks.length !== 7) throw new ScreenRecordError(`the configuration holds ${blanks.length} blank screens of this look, not 7`);
  blanks.forEach((mode, i) => found.set(`Blank ${i + 1}`, [mode]));

  return found;

}

/** The instruction that sends the touch panel a level, `3F F5vv`, its band in the operand's high byte. */
const SENSITIVITY_OPCODE = 0x3f;
const SENSITIVITY_BAND = 0xf500;

/**
 * The clock's hours by the Hour picker's look, read off a configuration: four pages of hours on a twenty four hour clock,
 * two on a twelve hour one, the Hour picker found by its title, `oneFixedScreenModes`. Refuses a configuration with no
 * Hour picker of that look, or several, and any other count.
 */
export function oneFixedClockHours(c: Container): ClockHours {
  const hour = fixedLooks(c).get('Hour') ?? [];
  if (hour.length !== 1) throw new ScreenRecordError(`the configuration holds ${hour.length} screens of the look of Hour, not one`);
  return oneFixedScreenNamesOf(c).includes('Time of Day') ? 12 : 24;
}

/**
 * The names of the fixed screens a configuration holds, in the order a description lists them: its build year's, on
 * the clock its Hour picker counts, four pages of hours being twenty four and two twelve.
 */
function oneFixedScreenNamesOf(
  c: Container,
  found: ReadonlyMap<string, number[]> = fixedLooks(c),
  all: readonly { pages: readonly unknown[] }[] = modeRecords(c) ?? [],
): readonly string[] {
  const hour = found.get('Hour') ?? [];
  const pages = hour.length === 1 ? all[hour[0] as number]?.pages.length : undefined;
  if (pages !== undefined && pages !== 2 && pages !== 4) throw new ScreenRecordError(`the Hour picker has ${pages} pages, where it has two on a twelve hour clock and four on twenty four`);
  const hours: ClockHours = pages === 4 ? 24 : 12;
  const year = Number(c.builtAt?.slice(0, 4));
  // With no build year stated, the names of a year that offers no leap year.
  return oneFixedScreenNames(Number.isInteger(year) ? year : 2026, hours);
}

/** Whether a press on some page of `record` enters `mode`, straight or through the list it calls. */
function entersMode(c: Container, record: { pages: readonly { list: number }[] }, mode: number): boolean {
  const lists = c.actionLists() ?? [];
  return record.pages.some((page) => (taggedList(c, page.list)?.entries ?? []).some((entry) => {
    const body = entry.opcode === ACTION_LIST_INDEX_OPCODE ? lists[entry.operand] ?? [] : [entry];
    return body.some((one) => one.opcode === ENTER_OPCODE && one.operand === mode);
  }));
}

// ---------------------------------------------------------------------------------------------------------
// The description.

export interface OneFixedScreensSpec extends TemplateScreensSpec<FixedScreenFont> {
  /** The build year, which the Year picker offers with the year either side. */
  year: number;
  /**
   * Whether Options holds the Remote Assistant's and the Tutorial's rows, on two pages as Logitech's compiles do,
   * or is the one page our configurations hold without the tour and the assistant.
   */
  tour: boolean;
  /** The clock's hours, which say whether the Hour picker offers twelve or twenty four and whether Time of Day is there. */
  hours: ClockHours;
  /**
   * Whether Options holds the Remote Assistant's row without the tour's, two pages of two rows, a form of ours,
   * `optionsScreen`; absent where it does not.
   */
  assistant?: boolean;
}

export interface OneFixedScreensDescribed extends Omit<TemplateScreensDescribed<FixedScreenFont>, 'spec'> {
  spec: OneFixedScreensSpec;
}

/**
 * Read off a configuration what a composer would supply for these screens, and where Logitech's sat:
 * `describeTemplateScreens` over the twenty three of the configuration's build year, at the modes
 * `oneFixedScreenModes` finds. Refuses a screen whose tags, instructions, lists or programs are not this
 * module's shape, or a font that two places of one role disagree on. `layout` is `takeApart(c)`; `read` is
 * where every value is taken from.
 */
export function describeOneFixedScreens(
  c: Container, layout: ContainerLayout, read?: ValueReader,
): OneFixedScreensDescribed {
  const year = Number(c.builtAt?.slice(0, 4));
  if (!Number.isInteger(year)) throw new ScreenRecordError('the configuration states no build year');
  const modes = oneFixedScreenModes(c);
  const { tour, assistant } = optionsForm(c, modes);
  const hours = oneFixedClockHours(c);
  const d = describeTemplateScreens(c, layout, fixedScreens(year, tour, hours, assistant), modes, FIXED_SCREEN_FONTS, read);
  return { ...d, spec: { ...d.spec, year, tour, hours, ...(assistant ? { assistant } : {}) } };
}

/** How many bindings the first page of Options binds in Logitech's form: three rows and the left key. */
const TOUR_FIRST_PAGE_BINDINGS = 4;

/**
 * Which Options a configuration holds, by its page count: two pages with the Remote Assistant's and the Tutorial's
 * rows, as Logitech's compiles hold it, or one without them, ours, `optionsScreen`. Two pages whose first binds two
 * rows and the left key rather than three rows are ours with the Remote Assistant's row alone. Refuses any other count.
 */
function optionsForm(c: Container, modes: readonly number[]): { tour: boolean; assistant: boolean } {
  const record = (modeRecords(c) ?? [])[modes[ONE_FIXED_SCREENS.indexOf('Options')] as number];
  const pages = record?.pages.length;
  if (pages !== 1 && pages !== 2) throw new ScreenRecordError(`Options has ${pages} pages, where it has two with the tour's rows and one without`);
  if (pages === 1) return { tour: false, assistant: false };
  const page = record?.pages[0];
  const first = page === undefined ? undefined : taggedList(c, page.list)?.entries.length;
  const tour = first === TOUR_FIRST_PAGE_BINDINGS;
  return { tour, assistant: !tour };
}

// ---------------------------------------------------------------------------------------------------------
// The builder.

export type BuiltOneFixedScreens = BuiltTemplateScreens;

/**
 * The screens built from a description, `buildTemplateScreens` over the twenty three of the description's
 * build year: in mode order, since the programs are laid out in that order and the first program to draw a
 * text holds it inline. Everything but the description's numbers is generated.
 */
export function buildOneFixedScreens(c: Container, spec: OneFixedScreensSpec): BuiltOneFixedScreens {
  return buildTemplateScreens(c, spec, fixedScreens(spec.year, spec.tour, spec.hours, spec.assistant === true));
}

/** A layout with these screens swapped for the built ones, where the configuration's sat. */
export function withOneFixedScreens(
  layout: ContainerLayout, built: BuiltOneFixedScreens, place: OneFixedScreensDescribed['place'],
): ContainerLayout {
  return withModeRecords(layout, built, place);
}

/** Describe, build and put back, and compare every byte with the configuration's. */
export function checkOneFixedScreens(c: Container, read?: ValueReader): { screens: number; lists: number; described: number; structure: number } {
  const layout = takeApart(c);
  const described = describeOneFixedScreens(c, layout, read);
  const built = buildOneFixedScreens(c, described.spec);
  const out = layOutContainer(withOneFixedScreens(layout, built, described.place)).bytes;
  assertRebuilt(out, c, described.regions);
  return { screens: built.screens.length, lists: built.lists.size, described: described.described.size, structure: described.structure.size };
}

// ---------------------------------------------------------------------------------------------------------
// Options without the tour's rows.

/**
 * The configuration with Options in its form without the Remote Assistant's and the Tutorial's rows, our form: one page
 * of "Date and Time", the screen sounds' row and "Screen Sensitivity", numbered from the Options the configuration
 * holds. A configuration holding that form already is returned as it is.
 *
 * 1. **Numbered from Logitech's form**, `carriedNumbers`: every number of the one page is the one its role, or the
 *    same step, holds on the two, so the rows run the lists, enter the modes and look up the value maps they did, and
 *    the hit page is the first page's, whose three whole width buttons and left key are the one page's too.
 * 2. **The second page taken out**, `dropModePages`: its record, list, copy and the programs only it reaches. The
 *    lists the dropped rows ran are left in base slot 10 for the caller to drop, the Tutorial's leading on to the
 *    tour's "Welcome!" among them.
 * 3. **The one page built and put in place of the first**, read with a template of that page alone; its pictures
 *    are the chrome's and the row button's that page draws.
 *
 * Refused where Options does not read as Logitech's form, where its row pictures are not one button, and wherever
 * a step's own check refuses.
 */
export function withOneOptionsWithoutTour(c: Container): Container {
  const d = describeOneFixedScreens(c, takeApart(c));
  if (!d.spec.tour) return c;
  const s = ONE_FIXED_SCREENS.indexOf('Options');
  const held = d.spec.screens[s] as OneFixedScreensSpec['screens'][number];
  const from = optionsScreen(true);
  const to = optionsScreen(false);
  const numbers = carriedNumbers(from, held.numbers, to);

  const one = dropModePages(c, held.mode, 1);
  const layout = takeApart(one);
  const firstPage: FixedScreen = { ...from, pages: [from.pages[0] as FixedPage] };
  const d1 = describeTemplateScreens(one, layout, [firstPage], [held.mode], ['title', 'count', 'wide', 'key'] as FixedScreenFont[]);
  const read = d1.spec.screens[0] as OneFixedScreensSpec['screens'][number];
  // Each picture by where it is drawn: the screen's and a row button per row, which differ by row on every compile
  // read (the Year picker draws the same three).
  const byPlace = new Map<string, PieceTarget>();
  templatePicturePlaces(firstPage).forEach(({ x, y }, k) => {
    const target = read.pictures[k] as PieceTarget;
    const was = byPlace.get(`${x},${y}`);
    if (was !== undefined && (was.to !== target.to || was.offset !== target.offset)) {
      throw new ScreenRecordError(`Options draws two pictures at ${x}, ${y}`);
    }
    byPlace.set(`${x},${y}`, target);
  });
  const pictures = templatePicturePlaces(to).map(({ x, y }) => {
    const target = byPlace.get(`${x},${y}`);
    if (target === undefined) throw new ScreenRecordError(`Options draws no picture at ${x}, ${y} to carry`);
    return target;
  });
  const built = buildTemplateScreens(one, {
    fonts: d.spec.fonts, homes: d1.spec.homes,
    screens: [{ mode: held.mode, leads: [held.leads[0] as number], pictures, numbers }],
  }, [to]);
  // The lists the one page runs: the first page's where it ran them, and the second page's read where they sit.
  const reading = recordReading(one, layout, blobReader(one));
  const lists = new Map<number, ContainerPiece>();
  const lengths = new Map(d1.place.lengths);
  for (const index of built.lists.keys()) {
    const had = d1.place.lists.get(index);
    if (had !== undefined) {
      lists.set(index, had);
      continue;
    }
    const { piece } = reading.list(index, 'Options');
    lists.set(index, piece);
    lengths.set(piece, reading.lengths.get(piece) as number);
  }
  return layOutContainer(withModeRecords(layout, built, { screens: d1.place.screens, lists, lengths, inline: d1.place.inline })).container;
}
