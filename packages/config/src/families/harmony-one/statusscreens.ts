/**
 * The Harmony One's status screens built whole from a description, through the template engine,
 * `screentemplate.ts`.
 *
 * **What they are.** The head of a Harmony One configuration's mode table holds one screen per status code, thirty,
 * at modes 10 to 39, and the event map (base slot 4) names them, key `n` to mode `10 + n` on all nineteen compiles.
 * As read in the firmware, it walks the configuration's event map for code 9 alone, "LCD Module Failed", which
 * `fixedscreens.ts` builds, and raises no other code with the configuration's verdict standing, so the other twenty
 * nine are drawn by nothing as read. They are carried anyway because every compile of Logitech's carries them and
 * nobody has run a Harmony One configuration without them; this module builds them so that a configuration of ours
 * can carry them too. **Leaving them out** (a head 29 modes shorter and the event map renumbered) is the other way
 * to go and needs a remote to say whether it accepts that.
 *
 * **One shape, thirty texts.** Every status screen is code 9's shape, measured on the sixteen English compiles
 * of skin 54 and both European ones: its own key map swallows the page arrows, starts a timer on entering and
 * cancels it on leaving, and binds the header handler's three base slot 11 programs; it has one page, whose list
 * is empty; its chrome is the fixed screens', titled "System Message: N" with N the code; and its page draws, in the
 * body font, one to four lines centred on the screen. What differs between the thirty is the code in the title
 * and the lines, `statusLines`, which are Logitech's words for each code: the same words the status container
 * at external `0x002000` draws for 29 of the 30, code 28 being "USB CONNECTED" in capitals there,
 * which is a reading aid and nothing this module reads.
 *
 * **Where text goes**: the title at 6, 4 (the fixed screens' chrome); each line centred on the 176 pixel width
 * rounded down, `floor((176 - w) / 2)`, the compiler's rule; and the lines twelve apart in a block centred on y 168,
 * so n lines start at `174 - 6n`: 168 for one line, 162 for two, 156 for three and 150 for four, on every one of the
 * thirty and on the Dutch compile's thirty too. Code 9's "LCD Module" and "Failed" at 162 and 174 are the same rule.
 *
 * **What the description carries**: the mode each screen is (the event map's value for its code), its hit page,
 * the full screen picture its chrome draws, the timer, the base slot 11 programs, the two lists each screen names
 * (its header handler's and its chrome's), the two fonts, and the homes of texts drawn by reference to a copy
 * outside these screens. **What is generated**: every opcode and constant operand, the tags and their order, both
 * lists' instructions, every word and its place, which text is inline (the first in mode order, `screentemplate.ts`'
 * rule), the entry's flag and the records' bytes.
 *
 * **What is not built**: the event map itself, which names these screens by mode and is the wiring's, and code 9's
 * screen, which is `fixedscreens.ts`'. The lists these screens name call no list of their own.
 *
 * English only; skin 54, and the European skin 59, whose status screens are skin 54's word for word. The Harmony
 * One alone, the One family's; the Harmony 600, 650 and 700 are the four slot family, whose configurations of
 * ours leave the status screens out, and are not built here. Read only towards hardware: the result is pieces.
 */
import type { Container } from '../../container/gspm.ts';
import type { ContainerLayout } from '../../assembly/frame.ts';
import { layOutContainer, takeApart } from '../../assembly/frame.ts';
import { eventMap } from '../../container/sections.ts';
import { ScreenRecordError, assertRebuilt, withModeRecords } from '../../compose/screenrecords.ts';
import type { ValueReader } from '../../shared/spelling.ts';
import {
  ARROWS, type BuiltTemplateScreens, HEADER, type Part, TAG_ENTER, TAG_HEADER, TAG_LEAVE, TIMER_CANCEL,
  TIMER_START, type TemplateScreen, type TemplateScreensDescribed, type TemplateScreensSpec, buildTemplateScreens,
  centred, chrome, describeTemplateScreens, font,
} from './screentemplate.ts';
import { perLanguage } from '../../shared/language.ts';
import { ONE_WORDS } from './words.ts';

/** The status code whose screen the firmware draws from a configuration; `fixedscreens.ts` builds it. */
export const DISPLAY_TEST_CODE = 9;

/**
 * The words for each status code, a line per entry, in code order, in the language's words, `OneWords.statusLines`:
 * the thirty a Harmony One configuration draws below "System Message: N", whose English is Logitech's, read off the
 * sixteen English compiles of skin 54 and both European ones, where they are the same on all eighteen. Code 16's one
 * line holds a backslash, "Battery Trickle\Charge", drawn as one text on every English compile read, which the Dutch
 * compile's two lines for the same code suggest was meant as a line break and was drawn as the character; it is
 * reproduced as drawn.
 */
export const statusLines = (): readonly (readonly string[])[] => ONE_WORDS.statusLines;

/**
 * The status codes a configuration holds a screen for, 0 to 29, every key of the event map on all nineteen compiles:
 * the remote's, so counted here rather than off a language's lines.
 */
export const STATUS_CODES: readonly number[] = Array.from({ length: 30 }, (_, code) => code);

/** The y the lines of a status screen are centred on, and how far apart they are. */
const BLOCK_CENTRE = 168;
const LINE_PITCH = 12;

/**
 * A status screen as a template, for the code given, in the font roles the caller names: the shape every one of
 * the thirty has, code 9's included, which `fixedscreens.ts` builds through this so that the shape is stated once.
 * Its lines are `statusLines`' for the code, centred on the screen in a block centred on y 168.
 */
export function statusScreen<F extends string>(code: number, fonts: { title: F; body: F }): TemplateScreen<F> {
  const rows = statusLines()[code];
  if (rows === undefined) throw new ScreenRecordError(`there is no status code ${code}`);
  // n lines twelve apart centred on 168: the first at 168 - 6 (n - 1), which is 174 - 6n.
  const top = BLOCK_CENTRE - (LINE_PITCH / 2) * (rows.length - 1);
  const parts: Part<F>[] = [{ op: 'chrome' }, font(fonts.body), ...rows.map((row, r) => centred(row, top + LINE_PITCH * r))];
  return {
    name: `Status ${code}`,
    own: [...ARROWS, [TAG_ENTER, TIMER_START], [TAG_LEAVE, TIMER_CANCEL], [TAG_HEADER, HEADER]],
    // The chrome's count font is never selected on a screen of one page, so the title role stands in for it.
    chrome: chrome<F>(ONE_WORDS.statusTitle(code), 1, { title: fonts.title, count: fonts.title }),
    pages: [{ list: [], parts }],
  };
}

/** The fonts these screens select: the chrome's title and the lines'. */
export type StatusScreenFont = 'title' | 'body';
export const STATUS_SCREEN_FONTS: readonly StatusScreenFont[] = ['title', 'body'];

/** The codes this module builds, every code but the display test's, in code order. */
const BUILT_CODES: readonly number[] = STATUS_CODES.filter((code) => code !== DISPLAY_TEST_CODE);

// Made once per language a build speaks, since the screens draw the language's words: a table made as the module
// loads would draw English whatever the document states.
const SCREENS = perLanguage((): readonly TemplateScreen<StatusScreenFont>[] =>
  BUILT_CODES.map((code) => statusScreen<StatusScreenFont>(code, { title: 'title', body: 'body' })));

/** The screens' names, in the order a description lists them, which is code order. */
export const ONE_STATUS_SCREENS: readonly string[] = SCREENS().map((one) => one.name);

/**
 * The twenty nine as templates, in code order, for a configuration numbered from nothing, `numbering.ts`, in the
 * language spoken when asked.
 */
export function oneStatusTemplates(): readonly TemplateScreen<StatusScreenFont>[] {
  return SCREENS();
}

// ---------------------------------------------------------------------------------------------------------
// Which mode each screen is.

/**
 * The mode each of the twenty nine is: the event map's value for its code, which is how the configuration names
 * a status screen and the only way the firmware would reach one. Refuses a configuration whose event map does
 * not hold exactly the thirty codes, or names one mode for two codes, since the template's screens would then
 * not be one to one with the configuration's.
 */
export function oneStatusScreenModes(c: Container): number[] {
  const map = eventMap(c);
  if (map === undefined) throw new ScreenRecordError('the configuration holds no event map');
  const keys = [...map.entries.keys()].sort((a, b) => a - b);
  if (keys.join() !== STATUS_CODES.join()) {
    throw new ScreenRecordError(`the event map names codes ${keys.join(', ')}, not 0 to ${STATUS_CODES.length - 1}`);
  }
  const modes = BUILT_CODES.map((code) => map.entries.get(code) as number);
  if (new Set([...modes, map.entries.get(DISPLAY_TEST_CODE)]).size !== STATUS_CODES.length) {
    throw new ScreenRecordError('the event map names one mode for two codes');
  }
  return modes;
}

// ---------------------------------------------------------------------------------------------------------
// The description, the builder and the check.

export type OneStatusScreensSpec = TemplateScreensSpec<StatusScreenFont>;
export type OneStatusScreensDescribed = TemplateScreensDescribed<StatusScreenFont>;

/**
 * Read off a configuration what a composer would supply for the twenty nine: `describeTemplateScreens` at the
 * modes the event map names. Refuses a screen whose tags, instructions, lists or programs are not the status
 * screen's shape, or a font that two places of one role disagree on. `layout` is `takeApart(c)`; `read` is where
 * every value is taken from, so a caller can blind every byte the description does not read.
 */
export function describeOneStatusScreens(c: Container, layout: ContainerLayout, read?: ValueReader): OneStatusScreensDescribed {
  return describeTemplateScreens(c, layout, SCREENS(), oneStatusScreenModes(c), STATUS_SCREEN_FONTS, read);
}

export type BuiltOneStatusScreens = BuiltTemplateScreens;

/** The screens built from a description, in mode order; everything but the description's numbers is generated. */
export function buildOneStatusScreens(c: Container, spec: OneStatusScreensSpec): BuiltOneStatusScreens {
  return buildTemplateScreens(c, spec, SCREENS());
}

/** A layout with these screens swapped for the built ones, where the configuration's sat. */
export function withOneStatusScreens(
  layout: ContainerLayout, built: BuiltOneStatusScreens, place: OneStatusScreensDescribed['place'],
): ContainerLayout {
  return withModeRecords(layout, built, place);
}

/** Describe, build and put back, and compare every byte with the configuration's. */
export function checkOneStatusScreens(c: Container, read?: ValueReader): { screens: number; lists: number; described: number; structure: number } {
  const layout = takeApart(c);
  const described = describeOneStatusScreens(c, layout, read);
  const built = buildOneStatusScreens(c, described.spec);
  assertRebuilt(layOutContainer(withOneStatusScreens(layout, built, described.place)).bytes, c, described.regions);
  return { screens: built.screens.length, lists: built.lists.size, described: described.described.size, structure: described.structure.size };
}
