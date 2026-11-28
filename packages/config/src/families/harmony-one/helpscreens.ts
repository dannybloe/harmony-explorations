/**
 * The Harmony One's power off help built whole from a description, findings section
 * 415, through the template engine of sections 411 to 414, `screentemplate.ts`.
 *
 * **What it is, for a person holding the remote.** Pressing Help while nothing is on (the remote's "PowerOff"
 * state, which titles every one of these screens) runs Logitech's power off help: "Attemping to fix the
 * problem..." (Logitech's spelling) while it sends again the power off command of every device it sends unasked
 * (a device whose power is discrete, not a toggle, but for the PS3: section 415), then "Did that fix the problem? If
 * not, the remote will ask you questions to help correct the problem." and, on No, one device at a time: "Is the
 * Denon AVR-X4800H off?"; No sends that device's power off again and asks "Now is the Denon AVR-X4800H off?", and
 * No there sends it again and asks the first question again, until Yes; Yes goes on to "Did that fix the
 * problem?", whose No goes on to the next device. Yes on any "Did that fix the problem?" leaves help. An activity's
 * own help, titled with the activity's name and asking whether each device is on and set to its input, is the same
 * kind of screen and is not built here.
 *
 * **The screens, per configuration of n devices in the chain**, measured on the eighteen English compiles: the
 * attempt screen, the "If not" question, and per device four, its first question ("Is"), the question after a
 * resend ("Now is"), the first question again after a second resend ("Is" again), and its "Did that fix the
 * problem?"; 4n + 2 screens. **With no device to turn off** (`harvest_one_families_1`, the one compile whose
 * household holds none) two screens: the attempt screen, its enter handler two timers and its leave one bound
 * directly, and "Nothing to do", which the first of those timers enters after three seconds. The test setup's donor,
 * `harvest_one_two_devices`, holds two: ten screens, the four once counted as generic
 * being the attempt, the "If not" and the two devices' "Did that fix the problem?", which go with the devices.
 * **With devices none of which is sent unasked**, every one a toggle, 4n + 1: no "If not" question, the attempt
 * screen the one with no device, and its three second timer entering the first device's first question, on the one
 * compile of Logitech's that holds such a chain, a Dutch one, `helpScreens`.
 *
 * **Which screen goes where is the configuration's numbering**, the modes each screen's lists enter, and the
 * description carries it as the tour's does; what the template states is which kind of list each touch area and
 * handler runs, and that varies only at the chain's end: the last device's first question leaves help on Yes
 * where the others go on to the next device's, and its "Did that fix the problem?" leaves on No as well.
 *
 * **What the description carries**: the devices the chain asks about, in its order, by the name each question
 * draws (read off each device's first question, the one description value that is words); per screen its mode,
 * its hit page and its picture; every list index (the screen's own lists and the device's power off list and the
 * remote's own lists they call), the timers, the value map Help and Yes run, the base slot 11 programs, the
 * modes the lists enter, and the three fonts. **What is generated**: every opcode and constant operand, the tags
 * and their order, every list of the screens' own, every word (the questions from the device names), how a
 * question breaks into lines (`wrapLines` at 171 pixels), every place, which text is inline, the records, and
 * the hit page each kind of screen is touched through, the attempt screen's, every
 * question's and "Nothing to do"'s, `HELP_HIT_PARTS`, at the index the description reads, section 429.
 *
 * **Where text goes**, every text of the 4n + 2 on the eighteen: the title "PowerOff" at 6, 4 (section 411's
 * chrome); the questions centred on the screen, `floor((176 - w) / 2)`, twelve apart in a block centred on y 143
 * (the "If not" question as a block of five with its second row blank); "Yes" and "No" centred on the left and
 * right halves at y 201; the attempt screen's first line centred at y 43 and its other two as a block centred
 * on y 168, the status screens' place.
 *
 * **What is not built**: the lists these screens' own lists call (the devices' power off lists and five of the
 * remote's own on every compile with a device, which stay the configuration's and are named by index), the value
 * map, the timer that enters "Nothing to do" and its list, and what enters the attempt screen, a queued `0x7E` in
 * a value map's case for value 0 (`caseprograms.ts`, section 416).
 *
 * **On the composed path**, `builders.ts`, through `withOneHelpChain`: the
 * chain the donor holds, rebuilt, and four questions for every device the composers added that has a power
 * variable, numbered from the chain's own screens by the role each number plays (`named`, `helpNumbering`). Every
 * block of text is wrapped at the questions' 171 pixels, `block`, which leaves Logitech's lines where they are and
 * breaks the attempt line, which our letters make wider; the attempt screen's other words and the "If not" question
 * are each one paragraph flowed by the same wrap.
 *
 * English only; skin 54 and the European skin 59. The Harmony One alone, the One family's; the Harmony 600,
 * 650 and 700 are the four slot family, whose help is not built anywhere yet, requirement R44.
 * Read only towards hardware: the result is pieces.
 */
import type { Container } from '../../container/gspm.ts';
import type { ContainerLayout, ContainerPiece } from '../../assembly/frame.ts';
import { layOutContainer, takeApart } from '../../assembly/frame.ts';
import { parse } from '../../container/gspm.ts';
import { modePages, modeRecords, pageListCopies, stateRecords, taggedList } from '../../container/sections.ts';
import {
  SCREEN_CALL, SCREEN_DRAW_IMAGE, SCREEN_END, SCREEN_FILL, SCREEN_RETURN, SCREEN_SELECT_FONT, SCREEN_TEXT_AT, SCREEN_TEXT_INLINE,
  type ScreenInstruction, screenProgram,
} from '../../screens/screen.ts';
import { u24 } from '../../support/bytes.ts';
import { fillTarget } from '../../drawing/pictures.ts';
import type { PieceTarget } from '../../assembly/statetables.ts';
import { characterMap, decode } from '../../screens/text.ts';
import { type BuiltScreen, type ModeRecordsPlace, ScreenRecordError, assertRebuilt, recordReading, withModeRecords } from '../../compose/screenrecords.ts';
import { type ValueReader, blobReader, speller, textGlyphs } from '../../shared/spelling.ts';
import { longestCut, noteCutName } from '../../shared/cutnames.ts';
import { TOUCH_AREA_LENGTH, timers, touchPages } from '../../container/tables.ts';
import { deviceVariables } from '../../inventory/inventory.ts';
import { appendActionLists } from '../../shared/core.ts';
import { STATE_WRITE_BASE } from '../../container/actions.ts';
import { describeOneWiring } from './wiring.ts';
import { withHitPage } from './menus.ts';
import { grownList } from './menupages.ts';
import { appendMode } from '../../shared/modes.ts';
import type { ComposedDeviceNote } from '../family.ts';
import {
  HELP_HIT_PARTS, type HitPart, type OneHitPagesPlace, hitPageAreasOf, hitPageRunOf, oneHitPagesPlace, withOneHitPages,
} from './hitpages.ts';
import {
  ARROWS, BAND, type BuiltTemplateScreens, CLICK, ENTER, type Entry, HEADER, LIST, MAP, type Part, type Step, TAG_ENTER,
  TAG_HEADER, TAG_LEAVE, TIMER_CANCEL, TIMER_START, TITLE_AT, type TemplateScreen, type TemplateScreensDescribed,
  type TemplateScreensSpec, buildTemplateScreens, chrome, describeTemplateScreens, font as fontPart, k,
  joinLines, leftHalf, named, owns, picture, press, rightHalf, templateNumberSlots, wrapLines, wrapped, wrapsWithin,
} from './screentemplate.ts';
import { ONE_WORDS } from './words.ts';

/** The fonts the screens select: the chrome's title, the questions and lines, and "Yes" and "No". */
export type HelpScreenFont = 'title' | 'body' | 'ok';
export const HELP_SCREEN_FONTS: readonly HelpScreenFont[] = ['title', 'body', 'ok'];

type HelpPart = Part<HelpScreenFont>;
type HelpScreen = TemplateScreen<HelpScreenFont>;
const font = (which: HelpScreenFont): HelpPart => fontPart(which);

/**
 * The chrome's title on every one of these screens: the name of the state Help is pressed in. English whatever the
 * language, as the attempt screen's first line and "Nothing to do" are, since `oneHelpScreenModes` finds the screens
 * by these three; every other word here is the language's, `ONE_WORDS`.
 */
export const HELP_TITLE = 'PowerOff';
/** The attempt screen's first line, as Logitech spells it, which is how `oneHelpScreenModes` finds it. */
export const ATTEMPT_LINE = 'Attemping to fix the problem...';
/**
 * The attempt screen's other words and the "If not" question's, each **one paragraph** wrapped at 171 pixels as a
 * question is, `block`, rather than the lines Logitech drew: the greedy wrap of each paragraph in Logitech's letters
 * gives exactly Logitech's lines on all eighteen English compiles ("Keep the remote pointed to" over "your system.",
 * and "If not, the remote will ask you" over "questions to help correct the" over "problem."), so the compiles
 * rebuild byte for byte, and in letters of other widths the paragraph flows again rather than leaving a word alone
 * on a line, as wrapping each of Logitech's lines on its own would in ours.
 */
const attemptText = (): string => ONE_WORDS.helpAttempt;
const fixedText = (): string => ONE_WORDS.helpFixed;
const ifNotText = (): string => ONE_WORDS.helpIfNot;
const ifNot = (): string[] => [fixedText(), '', ifNotText()];

/** The widest a question's line is drawn, `wrapLines`' measurement. */
export const QUESTION_WIDTH = 171;
/** The questions' block is centred on y 143, the lines twelve apart. */
const QUESTION_CENTRE = 143;
const LINE_PITCH = 12;
/** The attempt screen's: its first line's y, and the block its other two make, centred on y 168. */
const ATTEMPT_Y = 43;
const ATTEMPT_CENTRE = 168;
/** "Yes" and "No", the words of the two touch areas below the question. */
const KEYS_Y = 201;
/** The picture under a question, and under the attempt screen's lines. */
const QUESTION_PICTURE = [57, 67] as const;
const ATTEMPT_PICTURE = [57, 95] as const;

/** The touch areas the questions bind, scan 50 for No (the resend) and 49 for Yes (go on). */
export const NO = press(50);
export const YES = press(49);
/** The Help key, scan 38, which runs the value map on every question. */
const HELP_KEY = press(38);
/** Opcode 7 with `0xFFFB`, a constant instruction the attempt and "If not" screens run, as the wiring's start ladder does. */
const SEVEN = k(7, 0xfffb);

/*
 * **Every number the template takes from the configuration carries a role**, `named`, so the screens a composed
 * device needs can be numbered from the ones the configuration holds: the reader
 * and the builder ignore roles, and `helpNumbering` reads each role's value off the chain as described and gives
 * it to the new screens. The roles are what section 415's numbers turned out to be on the test setup's donor:
 * the same two of the remote's lists open every enter handler after the timer, or before it and again after it,
 * the same two close every leave handler, one list follows `07 FFFB` wherever it runs, one timer serves the
 * questions and another the attempt screen, and one value map leaves help. That each role holds one value
 * throughout a chain is checked on every English compile, `onehelpscreens.test.ts`, and refused where not.
 */
const ENTER_1 = named(LIST, 'enter list 1');
const ENTER_2 = named(LIST, 'enter list 2');
const LEAVE_1 = named(LIST, 'leave list 1');
const LEAVE_2 = named(LIST, 'leave list 2');
const SEVEN_LIST = named(LIST, 'seven list');
const QUESTION_START = named(TIMER_START, 'question timer');
const QUESTION_CANCEL = named(TIMER_CANCEL, 'question timer');
const ATTEMPT_START = named(TIMER_START, 'attempt timer');
const ATTEMPT_CANCEL = named(TIMER_CANCEL, 'attempt timer');
const LEAVES = named(MAP, 'map');
/** The enter of the screen named `screen`, whose mode is that screen's. */
const to = (screen: string): Step => named(ENTER, `mode ${screen}`);
/** Device `i`'s power off lists, `count` of them, in its order. */
const offLists = (i: number, count: number): Step[] => Array.from({ length: count }, (_, k) => named(LIST, `off ${i} ${k}`));

/** A question's own key map: the arrows swallowed, its handlers, Help's value map, and the header handler. */
function questionOwn(enter: Step, leave: Step): Entry[] {
  return [...ARROWS, [TAG_ENTER, enter], [TAG_LEAVE, leave], [HELP_KEY, LEAVES], [TAG_HEADER, HEADER]];
}

/** A question screen: its chrome titled "PowerOff", its words above the picture, "Yes" and "No" below it. */
function question(name: string, own: readonly Entry[], no: Step, yes: Step, words: readonly HelpPart[]): HelpScreen {
  return {
    name,
    own,
    // The chrome's count font is never selected on a screen of one page, so the title role stands in for it.
    chrome: chrome<HelpScreenFont>(HELP_TITLE, 1, { title: 'title', count: 'title' }),
    pages: [{
      list: [[NO, no], [YES, yes]],
      parts: [{ op: 'chrome' }, font('body'), ...words, font('ok'), leftHalf(ONE_WORDS.yes, KEYS_Y), rightHalf(ONE_WORDS.no, KEYS_Y),
        picture(...QUESTION_PICTURE)],
    }],
  };
}

/**
 * Rows of a block centred on y `centre`, each wrapped at the questions' width, `wrapped`: a question about a
 * device, wrapped as its name makes it, and every other block of these
 * screens, each paragraph of them one row. In Logitech's letters the wrap gives Logitech's own lines on all eighteen
 * English compiles, the attempt line one line at 170, so the compiles rebuild byte for byte; in ours the attempt
 * line is 177 and breaks in two, where it would otherwise start off the screen, and the "If not" paragraph flows
 * onto its three lines at other breaks. A decision of ours, not a reading: no compile shows a fixed line wrapped
 * other than as Logitech drew it.
 */
const block = (rows: string | readonly string[], centre: number = QUESTION_CENTRE): HelpPart => wrapped(rows, QUESTION_WIDTH, centre, LINE_PITCH);
const asked = (words: string): HelpPart[] => [block(words)];

/** The handlers most questions bind: a timer and two of the remote's lists each. */
const ENTER_PLAIN = owns(QUESTION_START, ENTER_1, ENTER_2);
const LEAVE_PLAIN = owns(QUESTION_CANCEL, LEAVE_1, LEAVE_2);
/** A touch area's list: the click, then what it runs. */
const tap = (...steps: Step[]): Step => owns(CLICK, ...steps);
const LEAVE_HELP = tap(LEAVES);

/**
 * A device the chain asks about: the name its questions draw, and whether its power off command is sent without
 * asking, by the attempt screen and again as its first question comes up. A device whose power off is not resent
 * unasked (`calibration_one`'s Panasonic Blu-ray Player among them) is resent only on No. Which devices those are
 * is the configuration's, read off its lists, section 415: over the 80 chain entries of the eighteen English
 * compiles, the 34 whose power is a toggle (the same code on and off) are not resent, the 39 discrete ones are,
 * and the PS3, discrete, is not, on the seven compiles that hold it. A composer would derive it from the device.
 */
export interface HelpDevice {
  name: string;
  resend: boolean;
  /**
   * How many lists the device's power off is sent as: one on 79 of the 80 chain entries of the eighteen English
   * compiles, two on `compiled_protocols_2`'s Samsung DVD. Each is a list of the configuration's, named by index.
   */
  offLists: number;
}

/** The screen a household with no device to turn off gets beside the attempt screen, `harvest_one_families_1`. */
export const NOTHING_LINE = 'Nothing to do';

/**
 * Every row of these screens whose words are the template's own, a line or a paragraph, every one but the questions
 * about a device: what the questions' wrap at 171 pixels breaks, `block`, into Logitech's own lines in Logitech's
 * letters on all eighteen English compiles and into lines of its own in ours.
 */
export const helpFixedRows = (): readonly string[] => [ATTEMPT_LINE, attemptText(), fixedText(), ifNotText(), NOTHING_LINE];

/**
 * The template's screens for a chain asking about `devices`, in the order a description lists them: the attempt
 * screen, the "If not" question, then per device its first question, the question after a resend, the first
 * question again, and its "Did that fix the problem?". With no device, the attempt screen and "Nothing to do".
 *
 * **With devices none of which is sent unasked**, every one a toggle, there is no "If not" question: the attempt screen
 * is the one a chain of no device has, sending nothing, starting the three second timer and its own on entering and
 * cancelling its own, bound directly, on leaving; and the three second timer enters the first device's first question
 * where it would enter "Nothing to do", through the same list of the remote's, `show3`. Then each device's four
 * questions as in every chain, the first question's enter list resending nothing. 4n + 1 screens. Read on the one
 * compile of Logitech's whose devices are all toggles, `one_friend_asfound_config`, a Dutch one: its nine screens, a
 * television and a set top box, link and send exactly so, by the list each touch area and handler runs; its words are
 * Dutch, so its bytes are not rebuilt here.
 */
export function helpScreens(devices: readonly HelpDevice[]): HelpScreen[] {
  // The first line a block of its own centred on y 43, so in our letters it breaks into two lines around it.
  const attemptParts: HelpPart[] = [{ op: 'chrome' }, font('body'), block([ATTEMPT_LINE], ATTEMPT_Y),
    block([attemptText()], ATTEMPT_CENTRE), picture(...ATTEMPT_PICTURE)];
  const attempt = (enter: Step, leave: Step): HelpScreen => ({
    name: ATTEMPT_SCREEN,
    own: [...ARROWS, [TAG_ENTER, enter], [TAG_LEAVE, leave], [TAG_HEADER, HEADER]],
    chrome: chrome<HelpScreenFont>(HELP_TITLE, 1, { title: 'title', count: 'title' }),
    pages: [{ list: [], parts: attemptParts }],
  });
  // The attempt screen that sends nothing: on entering, the three second timer and then its own; on leaving, its own
  // cancelled, bound directly. The roles, section 432. What the three second timer enters, after three seconds through a
  // list of the configuration's (`07 FFFB`, one of the remote's lists, the enter), is not built here: "Nothing to do"
  // with no device, the first device's first question where none is sent unasked.
  const attemptSendingNothing = (): HelpScreen => attempt(owns(named(TIMER_START, 'three second timer'), ATTEMPT_START), ATTEMPT_CANCEL);
  // No device: nothing to resend and no question to ask, so "Nothing to do" is the other screen. `harvest_one_families_1`
  // alone, one compile.
  if (devices.length === 0) {
    // "Nothing to do" starts the questions' timer and lights channel 7, and switches it off through the off list the
    // other screens build.
    return [attemptSendingNothing(), {
      name: NOTHING_SCREEN,
      own: questionOwn(owns(QUESTION_START, named(LIST, 'light 7 on')), owns(QUESTION_CANCEL, named(LIST, 'light 7 off'))),
      chrome: chrome<HelpScreenFont>(HELP_TITLE, 1, { title: 'title', count: 'title' }),
      pages: [{
        list: [[YES, LEAVE_HELP]],
        parts: [{ op: 'chrome' }, font('body'), block([NOTHING_LINE]), font('ok'),
          rightHalf(ONE_WORDS.ok, KEYS_Y), picture(...QUESTION_PICTURE)],
      }],
    }];
  }
  const n = devices.length;
  const resent = devices.reduce((sum, one) => sum + (one.resend ? one.offLists : 0), 0);
  const names = devices.map((_, i) => helpScreenNames(i));
  // A chain none of whose devices is sent unasked has the attempt screen that sends nothing and no "If not" question,
  // and its timer goes on to the first device, as Logitech's one such compile does; why it leaves the question out is
  // not read.
  const opening: HelpScreen[] = resent === 0 ? [attemptSendingNothing()] : [
    // The power off lists of every device resent unasked, in the chain's order, then the "If not" question entered.
    attempt(owns(SEVEN, ...devices.flatMap((one, i) => (one.resend ? offLists(i, one.offLists) : [])), to(IF_NOT_SCREEN), ATTEMPT_START),
      owns(SEVEN_LIST, ATTEMPT_CANCEL)),
    question(IF_NOT_SCREEN, questionOwn(owns(ENTER_1, ENTER_2, QUESTION_START, ENTER_1, ENTER_2), owns(SEVEN, SEVEN_LIST, QUESTION_CANCEL, LEAVE_1, LEAVE_2)),
      tap(SEVEN, SEVEN_LIST, to(names[0]!.first)), LEAVE_HELP, [block(ifNot())]),
  ];
  return [
    ...opening,
    ...devices.flatMap(({ name, resend, offLists: count }, i) => {
      const own = names[i] as HelpScreenNames;
      // The device after this one's first question, or leaving help after the last.
      const next = i === n - 1 ? LEAVE_HELP : tap(to((names[i + 1] as HelpScreenNames).first));
      // Every first question runs a second pair of the remote's lists before the timer, as "If not" does; a device
      // resent unasked is resent again as its first question comes up, its lists between the two pairs. No
      // resends them on every question and goes on to the screen after.
      const first = owns(ENTER_1, ENTER_2, ...(resend ? offLists(i, count) : []), QUESTION_START, ENTER_1, ENTER_2);
      const sendAgain = (screen: string): Step => tap(...offLists(i, count), to(screen));
      const fixed = tap(to(own.fixed));
      return [
        question(own.first, questionOwn(first, LEAVE_PLAIN), sendAgain(own.now), next, asked(ONE_WORDS.helpIsOff(name))),
        question(own.now, questionOwn(ENTER_PLAIN, LEAVE_PLAIN), sendAgain(own.again), fixed, asked(ONE_WORDS.helpNowOff(name))),
        question(own.again, questionOwn(ENTER_PLAIN, LEAVE_PLAIN), sendAgain(own.now), fixed, asked(ONE_WORDS.helpIsOff(name))),
        question(own.fixed, questionOwn(ENTER_PLAIN, LEAVE_PLAIN), next, LEAVE_HELP, [block([fixedText()])]),
      ];
    }),
  ];
}

/** The "If not" question's name, which its mode's role is named by. */
const IF_NOT_SCREEN = 'Help If Not';
/** The attempt screen's and "Nothing to do"'s names, which also say which hit page each is touched through. */
const ATTEMPT_SCREEN = 'Help Attempt';
const NOTHING_SCREEN = 'Help Nothing To Do';

/** A device's four screens' names, in the order `helpScreens` lists them, by its place in the chain. */
interface HelpScreenNames { first: string; now: string; again: string; fixed: string }
const helpScreenNames = (i: number): HelpScreenNames => ({
  first: `Help ${i + 1} Is Off`, now: `Help ${i + 1} Now Off`, again: `Help ${i + 1} Is Off Again`, fixed: `Help ${i + 1} Fixed`,
});

// ---------------------------------------------------------------------------------------------------------
// Which mode each screen is.

/** The modes of a chain, in `helpScreens`' order, and per device the mode of its first question. */
export interface HelpChain {
  modes: number[];
  /**
   * Per device in the chain's order: the mode of its first question, which its name is read off, and whether
   * that question's enter list resends the power off list its No resends, `HelpDevice.resend`.
   */
  firsts: { mode: number; resend: boolean; offLists: number }[];
}

/**
 * The mode each screen is, found the way the configuration links them. The attempt screen by look: the one page
 * screen whose chrome is titled "PowerOff" at 6, 4 and whose page first draws "Attemping to fix the problem...".
 * Then by the lists: the attempt screen's enter list enters the "If not" question; its No enters the first
 * device's first question, or, where the attempt screen enters nothing, the first timer it starts does, `timerEnters`,
 * which enters "Nothing to do" where the chain asks about no device; a first question's No the question after a resend, whose No enters the first question
 * again and whose Yes the device's "Did that fix the problem?"; and that one's No, or the first question's Yes,
 * the next device's first question, until both run the value map. Refused: no attempt screen or two, a link that
 * is not a list holding one entering, a screen reached twice, or a screen titled "PowerOff" left out of the chain.
 */
export function oneHelpScreenModes(c: Container): HelpChain {
  const map = characterMap(c);
  if (map === undefined) throw new ScreenRecordError('the configuration draws no text this can read');
  const records = modeRecords(c) ?? [];
  const lists = c.actionLists() ?? [];
  const words = (address: number): string[] => (screenProgram(c, address) ?? []).flatMap((one) => {
    const glyphs = textGlyphs(c, one);
    return glyphs === undefined ? [] : [decode(glyphs, map)];
  });
  // The one page screens titled "PowerOff" by their chrome, as section 411's chromes draw a title.
  const titled = new Set<number>();
  let attempt: number[] = [];
  let nothing: number[] = [];
  records.forEach((record, mode) => {
    if (record.pages.length !== 1) return;
    const program = (record.pages[0] as { program: number }).program;
    const call = (screenProgram(c, program) ?? []).find((one) => one.opcode === SCREEN_CALL);
    if (call === undefined) return;
    const title = (screenProgram(c, call.targets[0] as number) ?? []).find((one) => textGlyphs(c, one) !== undefined);
    if (title === undefined || title.operands[0] !== TITLE_AT[0] || title.operands[1] !== TITLE_AT[1]) return;
    if (decode(textGlyphs(c, title) as Uint8Array, map) !== HELP_TITLE) return;
    titled.add(mode);
    // The first line or lines: the attempt line is one line in Logitech's letters and two in ours, `block`.
    const drawn = words(program);
    if (opensWith(drawn, ATTEMPT_LINE)) attempt = [...attempt, mode];
    if (opensWith(drawn, NOTHING_LINE)) nothing = [...nothing, mode];
  });
  if (attempt.length !== 1) throw new ScreenRecordError(`the configuration holds ${attempt.length} power off attempt screens, not one`);
  const start = attempt[0] as number;

  // The list a binding calls, or a refusal.
  const called = (entry: { opcode: number; operand: number } | undefined, what: string) => {
    if (entry === undefined || entry.opcode !== 0x7f) throw new ScreenRecordError(`${what} calls no list`);
    const list = lists[entry.operand];
    if (list === undefined) throw new ScreenRecordError(`${what} calls list ${entry.operand}, which is not there`);
    return list;
  };
  // Where a mode's touch area goes: the mode its list enters, or undefined where it runs the value map instead.
  const target = (mode: number, tag: number): number | undefined => {
    const page = records[mode]?.pages[0];
    const entry = page === undefined ? undefined : taggedList(c, page.list)?.entries.find((one) => one.tag === tag);
    const list = called(entry, `mode ${mode}'s touch area ${tag.toString(16)}`);
    const enters = list.filter((one) => one.opcode === 0x7e);
    if (enters.length > 1) throw new ScreenRecordError(`mode ${mode}'s touch area ${tag.toString(16)} enters ${enters.length} modes`);
    if (enters.length === 0 && !list.some((one) => one.opcode === MAP_OPCODE)) {
      throw new ScreenRecordError(`mode ${mode}'s touch area ${tag.toString(16)} neither enters a mode nor runs a value map`);
    }
    return enters[0]?.operand;
  };
  const must = (mode: number | undefined, what: string): number => {
    if (mode === undefined) throw new ScreenRecordError(`${what} leaves help where the chain goes on`);
    return mode;
  };

  const enter = (records[start]?.entries ?? []).find((one) => one.tag === TAG_ENTER);
  const into = enter?.opcode === 0x7f ? (lists[enter.operand] ?? []).filter((one) => one.opcode === 0x7e) : [];
  const modes = [start];
  const firsts: HelpChain['firsts'] = [];
  // The enter list of a mode, as its instructions.
  const enterOf = (mode: number) => called((records[mode]?.entries ?? []).find((one) => one.tag === TAG_ENTER), `mode ${mode}'s enter handler`);
  // The first device's first question, where the chain asks about a device; undefined where it asks about none.
  let next: number | undefined;
  if (into.length === 0) {
    // An attempt screen that enters nothing: what its first timer enters is "Nothing to do", found by its look, where
    // the chain asks about no device, and otherwise the first device's first question, where none is sent unasked.
    const reached = timerEnters(c, enterOf(start), `mode ${start}'s enter handler`);
    if (nothing.includes(reached)) {
      if (nothing.length !== 1) throw new ScreenRecordError(`the power off help asks about no device and holds ${nothing.length} "${NOTHING_LINE}" screens, not one`);
      modes.push(reached);
    } else {
      if (!titled.has(reached)) throw new ScreenRecordError(`the attempt screen's timer enters mode ${reached}, which is not titled ${HELP_TITLE}`);
      next = reached;
    }
  } else {
    const ifNot = (into[0] as { operand: number }).operand;
    modes.push(ifNot);
    next = target(ifNot, NO);
  }
  while (next !== undefined) {
    const first = next;
    const now = must(target(first, NO), `mode ${first}'s No`);
    const again = must(target(now, NO), `mode ${now}'s No`);
    const fixed = must(target(now, YES), `mode ${now}'s Yes`);
    if (target(again, NO) !== now || target(again, YES) !== fixed) {
      throw new ScreenRecordError(`mode ${again} does not go where mode ${now} goes`);
    }
    // The first question's Yes and its "Did that fix the problem?"'s No go on to the same device, or both leave.
    const after = target(first, YES);
    if (target(fixed, NO) !== after) throw new ScreenRecordError(`mode ${fixed}'s No and mode ${first}'s Yes go on to different screens`);
    modes.push(first, now, again, fixed);
    // The power off lists the first question's No resends, and whether its enter list sends them as well.
    const page = records[first]?.pages[0];
    const no = called(page === undefined ? undefined : taggedList(c, page.list)?.entries.find((one) => one.tag === NO), `mode ${first}'s No`);
    const off = no.filter((one) => one.opcode === 0x7f).map((one) => one.operand);
    if (off.length === 0) throw new ScreenRecordError(`mode ${first}'s No resends no list`);
    const sent = enterOf(first).filter((one) => one.opcode === 0x7f).map((one) => one.operand);
    firsts.push({ mode: first, resend: off.every((list) => sent.includes(list)), offLists: off.length });
    if (modes.length > records.length) throw new ScreenRecordError('the power off help goes round in a loop');
    next = after;
  }
  if (new Set(modes).size !== modes.length) throw new ScreenRecordError('the power off help reaches one screen twice');
  const left = [...titled].filter((mode) => !modes.includes(mode));
  if (left.length > 0) throw new ScreenRecordError(`modes ${left.join(', ')} are titled ${HELP_TITLE} and are not in the chain`);
  return { modes, firsts };
}

/** The value map opcode, `MAP`'s. */
const MAP_OPCODE = 0x72;

/** The band a timer is started by, `TIMER_START`'s: `1F EBnn` starts timer `nn`. */
const TIMER_START_BAND = 0xeb;

/**
 * **The mode the first timer an enter list starts goes on to**: the timer's one instruction calls a list of the
 * configuration's, and that list enters one mode. On the attempt screen that sends nothing it is the three second timer,
 * whose list is the wiring's `show3`, `07 FFFB`, the lights and the enter, section 410. Refused where any link is not
 * there or not that shape, so a chain is never read past a guess.
 */
function timerEnters(
  c: Container,
  enter: readonly { opcode: number; operand: number }[],
  what: string,
): number {

  const start = enter.find((one) => one.opcode === BAND && one.operand >> 8 === TIMER_START_BAND);
  if (start === undefined) throw new ScreenRecordError(`${what} enters no mode and starts no timer`);

  const timer = timers(c)?.records[start.operand & 0xff];
  if (timer === undefined) throw new ScreenRecordError(`${what} starts timer ${start.operand & 0xff}, which is not there`);
  if (timer.instruction.opcode !== CALL_OPCODE) throw new ScreenRecordError(`${what} starts a timer that calls no list`);

  const enters = (c.actionLists()?.[timer.instruction.operand] ?? []).filter((one) => one.opcode === 0x7e);
  if (enters.length !== 1) throw new ScreenRecordError(`${what} starts a timer whose list enters ${enters.length} modes, not one`);

  return (enters[0] as { operand: number }).operand;

}

// ---------------------------------------------------------------------------------------------------------
// The names.

/**
 * The name a device's first question draws, read through `read` so that its glyph codes are the description's:
 * the question's lines in the body font joined (a line after one ending in a hyphen without a space) and "Is the"
 * and "off?" taken off. `at` collects every offset read. Refused where the lines are not that question.
 */
function nameOf(c: Container, mode: number, read: ValueReader, at: Set<number>): string {
  const map = characterMap(c);
  const page = modeRecords(c)?.[mode]?.pages[0];
  if (map === undefined || page === undefined) throw new ScreenRecordError(`mode ${mode} draws no question`);
  const program = screenProgram(c, page.program) ?? [];
  // The question's lines: every text between the first font selected and the second.
  const selects = program.flatMap((one, i) => (one.opcode === SCREEN_SELECT_FONT ? [i] : []));
  const lines = program.slice((selects[0] ?? 0) + 1, selects[1] ?? program.length).map((one) => {
    const glyphs = textGlyphs(c, one);
    if (glyphs === undefined) throw new ScreenRecordError(`mode ${mode}'s question holds an instruction that is not a text`);
    // Where the codes sit: inline after the opcode and the place, or where the reference points.
    const from = one.opcode === SCREEN_TEXT_INLINE ? one.start + 3 : glyphsOffset(c, one);
    const codes = Uint8Array.from(glyphs, (_, j) => {
      at.add(from + j);
      return read(from + j);
    });
    return decode(codes, map);
  });
  const whole = joinLines(lines);
  const found = /^Is the (.+) off\?$/.exec(whole);
  if (found === null) throw new ScreenRecordError(`mode ${mode} asks '${whole}', not whether a device is off`);
  return found[1] as string;
}

/** Whether the first of `drawn`'s lines, one or more, are `text` wrapped. */
function opensWith(drawn: readonly string[], text: string): boolean {
  return drawn.some((_, k) => joinLines(drawn.slice(0, k + 1)) === text);
}

/** The blob offset of the glyph codes a text drawn by reference points at. */
function glyphsOffset(c: Container, one: ScreenInstruction): number {
  if (one.opcode !== SCREEN_TEXT_AT) throw new ScreenRecordError('not a text drawn by reference');
  const o = one.operands;
  const off = c.blobOffsetOf((o[2] as number) | ((o[3] as number) << 8) | ((o[4] as number) << 16));
  if (off === undefined) throw new ScreenRecordError('a text points outside the configuration');
  return off;
}

// ---------------------------------------------------------------------------------------------------------
// The description, the builder and the check.

export interface OneHelpScreensSpec extends TemplateScreensSpec<HelpScreenFont> {
  /** The devices the chain asks about, in its order: the name its questions draw, and whether it is resent unasked. */
  devices: HelpDevice[];
}

/** Where the screens and the hit pages they name sat: the template engine's place, and the touch map's pages. */
export type OneHelpScreensPlace = ModeRecordsPlace & { hits: OneHitPagesPlace };

export interface OneHelpScreensDescribed extends Omit<TemplateScreensDescribed<HelpScreenFont>, 'spec' | 'place'> {
  spec: OneHelpScreensSpec;
  place: OneHelpScreensPlace;
}

/**
 * The hit page a screen of the chain is touched through, `HELP_HIT_PARTS`, by what the screen is: the attempt
 * screen, "Nothing to do", or a question, every other one. Findings section 429.
 */
function helpHitParts(screen: HelpScreen): readonly HitPart[] {
  if (screen.name === ATTEMPT_SCREEN) return HELP_HIT_PARTS.attempt;
  if (screen.name === NOTHING_SCREEN) return HELP_HIT_PARTS.nothing;
  return HELP_HIT_PARTS.question;
}

/**
 * Read off a configuration what a composer would supply for the power off help: the devices' names off their
 * first questions, then `describeTemplateScreens` at the modes `oneHelpScreenModes` finds, against the template
 * those names make, and the hit pages the screens name, whose index each screen's page record leads with, the one
 * value of them the description reads. `layout` is `takeApart(c)`; `read` is where every value is taken from, so a
 * caller can blind every byte the description does not read, the names' glyph codes among what it reads.
 */
export function describeOneHelpScreens(c: Container, layout: ContainerLayout, read: ValueReader = blobReader(c)): OneHelpScreensDescribed {
  const { modes, firsts } = oneHelpScreenModes(c);
  const named = new Set<number>();
  const devices = firsts.map(({ mode, resend, offLists }): HelpDevice => ({ name: nameOf(c, mode, read, named), resend, offLists }));
  const d = describeTemplateScreens(c, layout, helpScreens(devices), modes, HELP_SCREEN_FONTS, read);
  for (const at of named) d.described.add(at);
  // The hit pages the screens name, by the index each page's record leads with: their areas and headers are this
  // builder's, the table the hit pages builder's, `hitpages.ts`, which builds it over every page.
  const table = touchPages(c);
  if (table === undefined) throw new ScreenRecordError('the configuration has no touch map');
  new Set(d.spec.screens.flatMap((one) => one.leads)).forEach((index) => {
    const page = table.records[index];
    if (page === undefined) throw new ScreenRecordError(`a help screen names hit page ${index} of a table of ${table.records.length}`);
    const from = page.start - TOUCH_AREA_LENGTH * page.areas.length;
    for (let k = from; k < page.start + page.length; k += 1) d.structure.add(k);
    d.regions.push({ from, to: page.start + page.length, what: `a help screen's hit page ${index}` });
  });
  return { ...d, spec: { ...d.spec, devices }, place: { ...d.place, hits: oneHitPagesPlace(c, layout) } };
}

/** The screens built, and each hit page they name as its run, by the index its pages lead with. */
export type BuiltOneHelpScreens = BuiltTemplateScreens & { hits: Map<number, ContainerPiece[]> };

/**
 * Each hit page `screens` name, built by `HELP_HIT_PARTS` at the index `leads` gives each screen's page. Refuses two
 * screens of other kinds naming one hit page, which would be one page holding two shapes.
 */
function helpHitPages(screens: readonly HelpScreen[], leads: readonly (readonly number[])[]): Map<number, ContainerPiece[]> {
  const hits = new Map<number, ContainerPiece[]>();
  const shapes = new Map<number, readonly HitPart[]>();
  screens.forEach((screen, s) => (leads[s] ?? []).forEach((index) => {
    const parts = helpHitParts(screen);
    const was = shapes.get(index);
    if (was !== undefined && was !== parts) throw new ScreenRecordError(`two help screens of other kinds are both hit page ${index}`);
    if (was !== undefined) return;
    shapes.set(index, parts);
    hits.set(index, hitPageRunOf(hitPageAreasOf(parts, `${screen.name}'s hit page`)));
  }));
  return hits;
}

/** The screens built from a description, in mode order, and their hit pages; everything but the description's numbers and names is generated. */
export function buildOneHelpScreens(c: Container, spec: OneHelpScreensSpec): BuiltOneHelpScreens {
  const screens = helpScreens(spec.devices);
  return { ...buildTemplateScreens(c, spec, screens), hits: helpHitPages(screens, spec.screens.map((one) => one.leads)) };
}

/** A layout with these screens and their hit pages swapped for the built ones, where the configuration's sat. */
export function withOneHelpScreens(
  layout: ContainerLayout, built: BuiltOneHelpScreens, place: OneHelpScreensPlace,
): ContainerLayout {
  // The hit pages first: `withModeRecords` makes every piece afresh, so the hit pages' place, read off `layout`,
  // names pieces only `layout` holds, as `withOneDeviceLists` does.
  return withModeRecords(withOneHitPages(layout, { runs: built.hits }, place.hits), built, place);
}

/** Describe, build and put back, and compare every byte with the configuration's. */
export function checkOneHelpScreens(c: Container, read?: ValueReader): { devices: number; screens: number; lists: number; described: number; structure: number } {
  const layout = takeApart(c);
  const described = describeOneHelpScreens(c, layout, read);
  const built = buildOneHelpScreens(c, described.spec);
  assertRebuilt(layOutContainer(withOneHelpScreens(layout, built, described.place)).bytes, c, described.regions);
  return {
    devices: described.spec.devices.length, screens: built.screens.length, lists: built.lists.size,
    described: described.described.size, structure: described.structure.size,
  };
}

// ---------------------------------------------------------------------------------------------------------
// A composed device's help, section 415's "putting it on the path".

/**
 * A chain as a description reads it, numbered by role, `named`: every role's one value (the remote's lists, the
 * timers, the value map, the base slot 11 programs, the modes and the devices' power off lists), and per screen
 * the lists of its own in the order it takes them. The roles are read through `templateNumberSlots`, the
 * builder's own walk, so each of the description's numbers is paired with the step that takes it.
 *
 * Refused: a chain with no device, whose two screens hold no question to number another by, and a role two
 * screens hold different values for, which would leave a new screen two numbers to choose between.
 */
export interface HelpNumbering {
  roles: Map<string, number>;
  own: number[][];
}

export function helpNumbering(d: OneHelpScreensDescribed): HelpNumbering {
  if (d.spec.devices.length === 0) throw new ScreenRecordError('the power off help asks about no device, so it holds no question a device\'s could be numbered by');
  return chainNumbering(d);
}

/** `helpNumbering` without its refusal: a chain of no device read too, the attempt screen and "Nothing to do". */
function chainNumbering(d: OneHelpScreensDescribed): HelpNumbering {
  const roles = new Map<string, number>();
  const own = helpScreens(d.spec.devices).map((screen, s) => {
    const numbers = (d.spec.screens[s] as OneHelpScreensSpec['screens'][number]).numbers;
    const slots = templateNumberSlots(screen);
    if (slots.length !== numbers.length) throw new ScreenRecordError(`${screen.name} takes ${slots.length} numbers and its description holds ${numbers.length}`);
    const lists: number[] = [];
    slots.forEach((slot, j) => {
      const value = numbers[j] as number;
      if (slot.kind === 'owns') {
        lists.push(value);
        return;
      }
      const role = slot.kind === 'number' ? slot.role : undefined;
      if (role === undefined) throw new ScreenRecordError(`${screen.name}'s number ${j} has no role`);
      const was = roles.get(role);
      if (was !== undefined && was !== value) {
        throw new ScreenRecordError(`${screen.name} holds ${value} as its ${role} where the chain's other screens hold ${was}`);
      }
      roles.set(role, value);
    });
    return lists;
  });
  return { roles, own };
}

/**
 * The numbers each screen of `template` takes, in the order it takes them: a list of its own from `own`, in
 * order, and every other number from `roles`. `helpNumbering`'s other half, so on a chain as described the two
 * give back the description's numbers, which `onehelpscreens.test.ts` holds on every English compile.
 */
export function numberedHelpScreens(
  template: readonly HelpScreen[], roles: ReadonlyMap<string, number>, own: readonly (readonly number[])[],
): number[][] {
  return template.map((screen, s) => {
    const lists = [...(own[s] ?? [])];
    const numbers = templateNumberSlots(screen).map((slot) => {
      if (slot.kind === 'owns') {
        const one = lists.shift();
        if (one === undefined) throw new ScreenRecordError(`${screen.name} runs more lists of its own than it is given`);
        return one;
      }
      const role = slot.kind === 'number' ? slot.role : undefined;
      const value = role === undefined ? undefined : roles.get(role);
      if (value === undefined) throw new ScreenRecordError(`${screen.name} takes a number, ${role ?? 'with no role'}, the chain does not hold`);
      return value;
    });
    if (lists.length !== 0) throw new ScreenRecordError(`${screen.name} runs fewer lists of its own than it is given`);
    return numbers;
  });
}

/**
 * The roles a chain asking about devices takes that a chain of no device does not hold, by where every English compile
 * holding a device has them, findings section 435: the first list each question's enter handler runs, the wiring's
 * `keyLights.4.1.1`, lighting channel 5; the second, the light 7 on list "Nothing to do" runs too; the list after
 * `07 FFFB`, the wiring's `lights`; and the two each question's leave handler runs, the lists switching channels 5 and
 * 7 off, section 400's form, the second the one "Nothing to do" runs.
 */
export const FIRST_DEVICE_HELP_LISTS: Readonly<Record<string, string>> = { 'enter list 1': 'keyLights.4.1.1', 'seven list': 'lights' };

/**
 * A chain of no device numbered for the first devices it asks about: the empty One's, section 434. A chain that holds
 * a device numbers a composed device's questions from that device's, and this one has none to number from. What it is
 * numbered from instead: the roles the two screens hold, `chainNumbering`, with those a question takes that they do
 * not, `FIRST_DEVICE_HELP_LISTS`: the wiring's two lists by their catalogue names, the light 7 lists "Nothing to do" runs, and the list switching channel
 * 5 off, found by its instructions among the configuration's lists. Refuses where any is not found.
 */
function firstHelpNumbering(c: Container, d: OneHelpScreensDescribed): HelpNumbering {
  const numbered = chainNumbering(d);
  const wiring = describeOneWiring(takeApart(c));
  for (const [role, name] of Object.entries(FIRST_DEVICE_HELP_LISTS)) {
    const index = wiring.lists[name];
    if (index === undefined) throw new ScreenRecordError(`the configuration holds no list ${name}, a question's ${role}`);
    numbered.roles.set(role, index);
  }
  const on = numbered.roles.get('light 7 on');
  const off = numbered.roles.get('light 7 off');
  if (on === undefined || off === undefined) throw new ScreenRecordError('the chain of no device runs no light 7 lists to number a question\'s by');
  numbered.roles.set('enter list 2', on);
  numbered.roles.set('leave list 2', off);
  const variable = wiring.variables.keyLight4;
  if (variable === undefined) throw new ScreenRecordError('the configuration holds no variable keyLight4, which channel 5\'s off list writes');
  const wanted = [{ opcode: 0x3f, operand: 0xc000 | (5 << 4) }, { opcode: STATE_WRITE_BASE + variable, operand: 0 }];
  const found = (c.actionLists() ?? []).findIndex((list) => list.length === wanted.length
    && list.every((one, k) => one.opcode === wanted[k]?.opcode && one.operand === wanted[k]?.operand));
  if (found < 0) throw new ScreenRecordError('the configuration holds no list switching channel 5 off, a question\'s leave list 1');
  numbered.roles.set('leave list 1', found);
  return numbered;
}

/** A hit page's areas and codes as one string, for telling two pages apart by what they hold. */
const hitShape = (areas: readonly { x: number; width: number; y: number; height: number; code: number }[]): string =>
  areas.map((a) => `${a.x},${a.width},${a.y},${a.height}:${a.code}`).join(' ');

/**
 * The hit page the first questions are touched through, on a chain of no device: a page of the question's shape the
 * table holds, else "Nothing to do"'s, rebuilt in place as a question's by the build where no other screen names it,
 * since the "If not" question takes that screen's mode, else one appended, `withHitPage`.
 */
function firstQuestionPage(c: Container, nothing: number): { container: Container; lead: number } {
  const table = touchPages(c);
  if (table === undefined) throw new ScreenRecordError('the configuration has no touch map');
  const wanted = hitPageAreasOf(HELP_HIT_PARTS.question, 'a help question\'s hit page');
  const shape = hitShape(wanted.map(({ area, code }) => ({ ...area, code })));
  const same = table.records.findIndex((one) => hitShape(one.areas) === shape);
  if (same >= 0) return { container: c, lead: same };
  const namers = (modeRecords(c) ?? []).flatMap((record) => record?.pages ?? []).filter((one) => one.lead === nothing).length;
  if (namers === 1) return { container: c, lead: nothing };
  return withHitPage(c, wanted.map(({ area, code }) => [code, { ...area, code, self: 0, address: 0 }] as const));
}

/**
 * **A device's name as its help questions draw it**, in `font`, the questions' body font of `c`: whole where both
 * questions that name it wrap at `QUESTION_WIDTH`, and otherwise the longest start of it with `..` after it that does,
 * `longestCut`, reported by the build as a cut. The wrap refuses only a piece wider than a line on its own, which no
 * compile shows broken, so that is the one width a name is cut for here; a name its device list row draws whole has
 * no such piece, since the row's lines are narrower than a question's.
 *
 * @privateRemarks
 * Decision 54.
 */
function helpQuestionName(c: Container, font: number, name: string): string {

  const spell = speller(c);
  const widthOf = (line: string): number => spell(font, line).width;
  const fits = (text: string): boolean => [ONE_WORDS.helpIsOff(text), ONE_WORDS.helpNowOff(text)]
    .every((question) => wrapsWithin(question, QUESTION_WIDTH, widthOf));

  if (fits(name)) return name;

  const cut = longestCut(name, fits) ?? name;
  noteCutName({
    owner: 'device',
    name,
    place: 'help-question',
    drawn: wrapLines(ONE_WORDS.helpIsOff(cut), QUESTION_WIDTH, widthOf),
  });

  return cut;

}

/** A device a composer added, as its help asks about it: `HelpDevice`, and the power off lists it resends. */
export interface ComposedHelpDevice extends HelpDevice {
  lists: number[];
}

/** The opcode a transition calls a list by, and a list calls another by. */
const CALL_OPCODE = 0x7f;

/**
 * A device the composers added as the power off help asks about it, or undefined where it is not asked about.
 *
 * * **In the chain or not**: exactly the devices with a power state variable are, on all nineteen compiles,
 *   section 415, so a composed device with none is left out, as Kodi is on eight compiles.
 * * **Its name** is the setup's, which its device list row draws.
 * * **Its power off lists** are read back off the configuration, through the variable `joinPowerOff` put in the
 *   all off list: its transition from on to off runs what the device composer made, the off action's send list,
 *   or for an action of several steps a list calling each step's send list in order (section 320,
 *   `composeDevice`); the lists a question resends are those send lists, as a Logitech compile's resend each
 *   step's own (two on `compiled_protocols_2`'s Samsung DVD).
 * * **Sent unasked or not** by the power type the catalogue states: a discrete device's power off is sent
 *   unasked, a toggle's is not. That is section 415's measured rule, 73 of 80 chain entries over the eighteen
 *   English compiles, **with its exception**: the PS3, discrete, is not sent unasked on any of the seven compiles
 *   holding it, unexplained. Sending a toggle blind could turn a device back on, which is a reason, not a reading.
 *   A device whose catalogue states no type is refused rather than guessed.
 */
export function composedHelpDevice(c: Container, note: ComposedDeviceNote): ComposedHelpDevice | undefined {
  const power = deviceVariables(c).find((one) => one.device === note.label && one.property === 'Power');
  if (power === undefined) return undefined;
  if (note.power === undefined) {
    throw new ScreenRecordError(`the catalogue states no power type for ${note.name}, which is what says whether its power off is sent unasked`);
  }
  const off = stateRecords(c)?.[power.index]?.values.find((one) => one.from === 1 && one.to === 0);
  if (off === undefined || off.opcode !== CALL_OPCODE) throw new ScreenRecordError(`${note.name}'s power variable calls no list switching it off`);
  const body = c.actionLists()?.[off.operand];
  if (body === undefined || body.length === 0) throw new ScreenRecordError(`${note.name}'s power off list ${off.operand} does not read`);
  const lists = body.every((one) => one.opcode === CALL_OPCODE) ? body.map((one) => one.operand) : [off.operand];
  return { name: note.name, resend: note.power === 'discrete', offLists: lists.length, lists };
}

/**
 * The power off help put in place of the configuration's own, asking about every composed device too:
 * section 415's "putting it on the path". With no composed device asked about,
 * the chain described, built and put back, as `checkOneHelpScreens` does without the comparison.
 *
 * **With some**, each gets the four screens a device's questions are, after the chain's own devices, in the
 * order composed: no rule for the chain's order was found, section 415, so **this order is a choice of ours**.
 * The section's lead, that a chain puts every device not sent unasked before every one that is on 16 of 17
 * chains, is not followed: it is a lead, and following it would move the configuration's own devices. Then:
 *
 * 1. **Numbered from the chain**, `helpNumbering`: every number a new screen takes that is not its own list or a
 *    mode or a power off list is the value the configuration's screens hold for that role, the remote's lists,
 *    the timers, the value map and the programs; its modes are the next free ones, in the template's order, its
 *    lists of its own the next free base slot 10 indices, and its hit page and pictures the same screen's of
 *    the chain's last device. The chain's own screens keep every number but where the chain grows: the attempt
 *    screen resends the composed devices sent unasked too, and the last of its own devices goes on to the first
 *    composed one rather than leaving help.
 * 2. **Made room for**, since `withModeRecords` replaces records and adds none: the new lists appended to base
 *    slot 10 as built, and each new screen appended with `appendMode`, its own key map, page list and copy as
 *    built and a stand in program that calls a stand in chrome, so the records have their final shape.
 * 3. **Built and put in place**, the chain's own screens where they sat and the stand ins replaced, as every
 *    builder on the composed path puts its part; the stand ins' places read by `recordReading`, which the
 *    description reads every record by.
 *
 * The value map's case entering the attempt screen stays where it is (`caseprograms.ts`): the attempt
 * screen keeps its mode. Refused: a chain with no device, a composed device already asked about by name, and
 * whatever the description, the numbering or the builder refuses.
 */
export function withOneHelpChain(start: Container, composed: readonly ComposedDeviceNote[] = []): Container {
  const layout0 = takeApart(start);
  const d0 = describeOneHelpScreens(start, layout0);
  // Each device asked about by the name its questions draw: the setup's, cut short where a piece of it is wider than a
  // question's line on its own, `helpQuestionName`.
  const added = composed.flatMap((note) => {
    const one = composedHelpDevice(start, note);
    if (one === undefined) return [];
    const name = helpQuestionName(start, d0.spec.fonts.body, one.name);
    return [{ ...one, name }];
  });
  if (added.length === 0) return layOutContainer(withOneHelpScreens(layout0, buildOneHelpScreens(start, d0.spec), d0.place)).container;

  const asked = new Set(d0.spec.devices.map((one) => one.name));
  const twice = added.find((one) => asked.has(one.name));
  if (twice !== undefined) throw new ScreenRecordError(`the power off help already asks about ${twice.name}`);
  // A chain of no device, the empty One's: its two screens become the attempt screen
  // and the "If not" question, which takes "Nothing to do"'s mode, its lists of their own reused and more appended,
  // and every question is touched through the question's hit page, `firstQuestionPage`. Where no device added is sent
  // unasked there is no "If not" question: the attempt screen stays as it is and the first device's first question takes
  // "Nothing to do"'s mode, which the three second timer already enters, as on the one compile of Logitech's whose
  // devices are all toggles.
  const noDevice = d0.spec.devices.length === 0;
  const questionPage = noDevice ? firstQuestionPage(start, (d0.spec.screens[1] as OneHelpScreensSpec['screens'][number]).leads[0] as number) : undefined;
  const c = questionPage?.container ?? start;
  const d = questionPage === undefined || questionPage.container === start ? d0 : describeOneHelpScreens(c, takeApart(c));
  const { roles, own } = noDevice ? firstHelpNumbering(c, d) : helpNumbering(d);
  const devices: HelpDevice[] = [...d.spec.devices, ...added.map(({ name, resend, offLists }) => ({ name, resend, offLists }))];
  // A chain whose devices are all toggles has no "If not" question, so a device sent unasked added to one would put a
  // screen in the middle of the screens held, which are numbered and placed as they sit. Only a Dutch compile holds such
  // a chain, and it is refused as a donor before this; refused here too rather than numbered wrongly.
  if (!noDevice && !d.spec.devices.some((one) => one.resend) && devices.some((one) => one.resend)) {
    throw new ScreenRecordError('the power off help asks about no device sent unasked, so it has no "If not" question to put one after');
  }
  const template = helpScreens(devices);
  // The screens the configuration holds are the template's first ones, the attempt, "If not" and its devices'.
  const held = d.spec.screens.length;
  const firstMode = (modeRecords(c) ?? []).length;
  const firstList = (c.actionLists() ?? []).length;
  const modeOf = (s: number): number => (s < held ? (d.spec.screens[s] as OneHelpScreensSpec['screens'][number]).mode : firstMode + s - held);
  template.forEach((screen, s) => roles.set(`mode ${screen.name}`, modeOf(s)));
  added.forEach((one, j) => one.lists.forEach((list, k) => roles.set(`off ${d.spec.devices.length + j} ${k}`, list)));
  let nextList = firstList;
  // A held screen's lists of its own are its own still; where the template takes more, a chain of no device's two
  // screens becoming the attempt screen and "If not", the rest are the next free indices.
  const owned = template.map((screen, s) => {
    const wanted = templateNumberSlots(screen).filter((slot) => slot.kind === 'owns').length;
    const kept = s < held ? (own[s] as number[]).slice(0, wanted) : [];
    // A consistency check on a held screen, on either donor: the template never takes fewer lists than the screen it
    // replaces runs, which no compile read breaks; refused rather than leaving a held list unnumbered.
    if (s < held && kept.length < (own[s] as number[]).length) throw new ScreenRecordError(`${screen.name} runs fewer lists of its own than the screen it replaces`);
    return [...kept, ...Array.from({ length: wanted - kept.length }, () => nextList++)];
  });
  const numbers = numberedHelpScreens(template, roles, owned);
  // A new screen's hit page and pictures are the same screen's of the chain's last device: the four kinds of
  // question each take one, the same on every device of a chain.
  // On a chain of no device every question draws what "Nothing to do" draws, the background and the power picture
  // where a question draws its picture, and is touched through the question's page.
  const referenceOf = (s: number): number => (noDevice ? 1 : held - 4 + ((s - held) % 4));
  const specOf = (one: OneHelpScreensDescribed): OneHelpScreensSpec => ({
    ...one.spec, devices,
    screens: template.map((_, s) => {
      const from = one.spec.screens[s < held ? s : referenceOf(s)] as OneHelpScreensSpec['screens'][number];
      const leads = noDevice && s > 0 ? [questionPage?.lead as number] : [...from.leads];
      return { mode: modeOf(s), leads, pictures: [...from.pictures], numbers: numbers[s] as number[] };
    }),
  });

  // 2. Room: the new lists as built, then each new screen with stand ins for its programs.
  const first = buildTemplateScreens(c, specOf(d), template);
  const fresh = [...first.lists.keys()].filter((index) => index >= firstList).sort((a, b) => a - b);
  if (fresh.length !== nextList - firstList || fresh.some((index, k) => index !== firstList + k)) {
    throw new ScreenRecordError('the new screens\' lists are not the next free indices in order');
  }
  const appended = appendActionLists(c, fresh.map((index) => {
    const bytes = (first.lists.get(index) as ContainerPiece).bytes;
    return Array.from({ length: bytes[0] as number }, (_, k): [number, number] =>
      [(bytes[1 + 3 * k] as number) | ((bytes[2 + 3 * k] as number) << 8), bytes[3 + 3 * k] as number]);
  }));
  if (appended.first !== firstList) throw new ScreenRecordError(`the new lists start at ${appended.first}, not ${firstList}`);
  let grown = parse(appended.bytes);
  // A chain of no device's two screens become the attempt screen and "If not", or the first device's first question
  // where none is sent unasked, whose page binds No as well as Yes:
  // each held page's list and its copy grown to the built ones first, the copy before the list since the pool sits
  // below the page lists, and its lead pointed at the page it is touched through, as the activity menu grows a page.
  if (noDevice) {
    for (let s = 0; s < held; s += 1) {
      const screen = first.screens[s] as BuiltScreen;
      const what = `${(template[s] as HelpScreen).name}'s page`;
      const pageOf = () => {
        const one = modeRecords(grown)?.[modeOf(s)]?.pages[0];
        if (one === undefined) throw new ScreenRecordError(`${what} does not read`);
        return one;
      };
      const rank = modePages(grown).findIndex((one) => one.address === pageOf().address);
      const copyOff = pageListCopies(grown)[rank];
      if (copyOff === undefined) throw new ScreenRecordError(`${what} has no copy`);
      // A list the build leaves as it is stays where it is: `grownList` reads the narrow form alone, and the attempt
      // screen's page list, which binds nothing, is the two byte empty form on both chains.
      // A list's first byte is its count, so a held list matching every built byte is the same length too.
      const holds = (at: number, bytes: Uint8Array): boolean => bytes.every((one, k) => grown.blob[at + k] === one);
      const copy = screen.copies[0] as Uint8Array;
      if (!holds(copyOff, copy)) grown = grownList(grown, copyOff, copy, what);
      const list = (screen.lists[0] as ContainerPiece).bytes;
      const listOff = grown.blobOffsetOf(pageOf().list) as number;
      if (!holds(listOff, list)) grown = grownList(grown, listOff, list, what);
      grown.blob[grown.blobOffsetOf(pageOf().address) as number] = (specOf(d).screens[s] as OneHelpScreensSpec['screens'][number]).leads[0] as number;
      grown = parse(grown.blob);
    }
  }
  for (let s = held; s < template.length; s += 1) {
    const screen = first.screens[s] as BuiltScreen;
    const ownBytes = screen.own.bytes;
    if (ownBytes.length !== 1 + 4 * (ownBytes[0] as number)) throw new ScreenRecordError(`${(template[s] as HelpScreen).name}'s own key map is not in the narrow form`);
    const entries = Array.from({ length: ownBytes[0] as number }, (_, k) => ({
      tag: ownBytes[1 + 4 * k] as number,
      operand: (ownBytes[2 + 4 * k] as number) | ((ownBytes[3 + 4 * k] as number) << 8),
      opcode: ownBytes[4 + 4 * k] as number,
    }));
    grown = appendMode(grown, modeOf(s), entries, [(screen.lists[0] as ContainerPiece).bytes], (_, headAt) => ({
      // The stand in chrome returns at once, and the page calls it and ends, so the record reads as a Harmony One
      // page whose chrome the built one replaces.
      head: { length: 1, build: () => Uint8Array.of(SCREEN_RETURN) },
      pages: [{ length: 5, build: () => Uint8Array.of(SCREEN_CALL, headAt & 0xff, (headAt >> 8) & 0xff, headAt >> 16, SCREEN_END) }],
    }), { copies: [screen.copies[0] as Uint8Array], leads: (specOf(d).screens[s] as OneHelpScreensSpec['screens'][number]).leads });
  }

  // 3. Built over the grown configuration and put in place: the chain's own screens where the description of the
  // chain as it was finds them, the stand ins where `recordReading` reads them.
  const grownLayout = takeApart(grown);
  if (noDevice) return firstChainBuilt(grown, grownLayout, template, modeOf, numbers, owned.flat(), devices, d.spec.fonts, questionPage?.lead as number);
  const again = describeOneHelpScreens(grown, grownLayout);
  const built = buildTemplateScreens(grown, specOf(again), template);
  const reading = recordReading(grown, grownLayout, blobReader(grown));
  const stands = template.slice(held).map((screen, j) => reading.placeOf(screen.name, reading.frame(screen.name, firstMode + j)));
  for (const index of fresh) reading.list(index, 'a composed device\'s help');
  const place: ModeRecordsPlace = {
    screens: [...again.place.screens, ...stands],
    lists: new Map([...again.place.lists, ...reading.lists]),
    lengths: new Map([...again.place.lengths, ...reading.lengths]),
    inline: new Map([...again.place.inline, ...reading.inline]),
  };
  // The hit pages the whole chain names, the new screens on their reference screens' pages, built as the chain's own.
  const hits = helpHitPages(template, specOf(again).screens.map((one) => one.leads));
  return layOutContainer(withOneHelpScreens(grownLayout, { ...built, hits }, { ...place, hits: again.place.hits })).container;
}

/**
 * `withOneHelpChain`'s last step on a chain of no device: the two screens it held no
 * longer read as the template they were described by, "Nothing to do"'s page list holding the "If not" question's two
 * bindings now, so every screen of the chain is read where it sits by `recordReading`, as the stand ins are, and its
 * pictures off the programs the configuration holds: the attempt screen's its own, and every question's those of
 * "Nothing to do", the background and the power picture at a question's place. The attempt screen keeps its hit page
 * and every question takes `questionLead`. Then built and put in place, and the hit pages the chain names built.
 */
function firstChainBuilt(
  c: Container, layout: ContainerLayout, template: readonly HelpScreen[], modeOf: (s: number) => number,
  numbers: readonly (readonly number[])[], lists: readonly number[], devices: readonly HelpDevice[],
  fonts: Record<HelpScreenFont, number>, questionLead: number,
): Container {
  const reading = recordReading(c, layout, blobReader(c));
  const frames = template.map((screen, s) => reading.frame(screen.name, modeOf(s)));
  const places = template.map((screen, s) => reading.placeOf(screen.name, frames[s] as ReturnType<typeof reading.frame>));
  for (const index of lists) reading.list(index, 'the power off help');
  const drawn = (program: readonly ScreenInstruction[]): PieceTarget[] => program
    .filter((one) => (one.opcode === SCREEN_DRAW_IMAGE || one.opcode === SCREEN_FILL)).map((one) => (one.opcode === SCREEN_FILL
      ? fillTarget(one.operands[2] as number, one.operands[3] as number, ((one.operands[4] as number) << 8) | (one.operands[5] as number))
      : reading.targetOf(u24(one.operands, 2))));
  const picturesOf = (s: number): PieceTarget[] => {
    const page = (frames[s] as ReturnType<typeof reading.frame>).pages[0];
    return [...drawn(page?.chrome?.program ?? []), ...drawn(page?.program ?? [])];
  };
  const attemptLead = modeRecords(c)?.[modeOf(0)]?.pages[0]?.lead;
  if (attemptLead === undefined) throw new ScreenRecordError('the attempt screen names no hit page');
  const spec: OneHelpScreensSpec = {
    fonts, homes: reading.homes(), devices: [...devices],
    screens: template.map((_, s) => ({
      mode: modeOf(s), leads: [s === 0 ? attemptLead : questionLead], pictures: picturesOf(s === 0 ? 0 : 1), numbers: [...(numbers[s] as number[])],
    })),
  };
  const built = buildTemplateScreens(c, spec, template);
  const place: ModeRecordsPlace = { screens: places, lists: reading.lists, lengths: reading.lengths, inline: reading.inline };
  const hits = helpHitPages(template, spec.screens.map((one) => one.leads));
  return layOutContainer(withOneHelpScreens(layout, { ...built, hits }, { ...place, hits: oneHitPagesPlace(c, layout) })).container;
}
