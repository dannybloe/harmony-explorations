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
 * problem?", whose No goes on to the next device. Yes on any "Did that fix the problem?" leaves help. **An activity's
 * own help**, Help pressed while the activity runs, is the same chain of the same template titled with the activity's
 * name, asking whether each device is on and set to its input and sending the activity's start again where the power
 * off help sends the off, every way out entering the activity's working screen: read on every activity of Logitech's
 * compiles, `oneActivityHelpChains` and `describeOneActivityHelp`, and built by `withOneActivityHelp`
 * further down.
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
 * Found by structure in any language, R94, a question read back in the sentences of the language spoken, and rebuilt
 * byte for byte from Logitech's English compiles; skin 54 and the European skin 59. The Harmony One alone, the One family's; the Harmony 600,
 * 650, 665 and 700 are the four slot family, whose help is that family's `help.ts`, requirement R44.
 * Read only towards hardware: the result is pieces.
 */
import type { Container } from '../../container/gspm.ts';
import type { ContainerLayout, ContainerPiece } from '../../assembly/frame.ts';
import { layOutContainer, takeApart } from '../../assembly/frame.ts';
import { parse } from '../../container/gspm.ts';
import { HANDLER_TAG_ENTER, handlerSets, modePages, modeRecords, pageListCopies, stateRecords, taggedList } from '../../container/sections.ts';
import { valueMaps } from '../../container/valuemap.ts';
import { ENTER_MODE } from '../../inventory/instructions.ts';
import { activityBindings, caseQueued } from '../../inventory/activities.ts';
import { describeActivityHelp, withHandlerEntry } from '../../shared/activityhelp.ts';
import { oneValueMapRoles } from './caseprograms.ts';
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
  TAG_HEADER, TAG_LEAVE, TIMER_CANCEL, TIMER_START, TITLE_AT, n, type TemplateScreen, type TemplateScreensDescribed,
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
 * The chrome's title on every one of these screens, the name of the state Help is pressed in, and the attempt screen's
 * first line, as Logitech spells it in English: the language's words, as every other word here is, `ONE_WORDS`.
 * `oneHelpScreenModes` finds the screens by the lists that reach and link them, not by these.
 */
export const helpTitle = (): string => ONE_WORDS.helpTitle;
export const attemptLine = (): string => ONE_WORDS.helpAttemptLine;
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
/** The timer an activity's "Ensure the Kodi is on." screen starts and cancels, another than the questions'. */
const ENSURE_START = named(TIMER_START, 'ensure timer');
const ENSURE_CANCEL = named(TIMER_CANCEL, 'ensure timer');
const LEAVES = named(MAP, 'map');
/**
 * **What leaves an activity's help**: the enter of the activity's working screen, bound straight to Help on every
 * question and run by every touch area that leaves, where the power off help runs the value map, `LEAVES`.
 */
const TO_WORKING = named(ENTER, 'mode working');
/** The enter of the screen named `screen`, whose mode is that screen's. */
const to = (screen: string): Step => named(ENTER, `mode ${screen}`);
/** Device `i`'s power off lists, `count` of them, in its order; on an activity's help, question `i`'s sends. */
const offLists = (i: number, count: number): Step[] => Array.from({ length: count }, (_, k) => named(LIST, `off ${i} ${k}`));
/** What question `i` sends, unasked or on No: its lists, and the wait after them where it has one, `HelpDevice.wait`. */
const sendsOf = (one: HelpDevice, i: number): Step[] => [
  ...offLists(i, one.offLists),
  ...(one.wait === true ? [named(n(0x7c, 'pause'), `wait ${i}`)] : []),
];

/**
 * **Which help a chain is**: the power off help, titled "PowerOff" and asking whether each device is off, or an
 * activity's own, titled with the activity's name and asking whether each device is on and set to its input. The two
 * are one template on Logitech's compiles but for these words and what leaves help, `leavesOf`; findings section 415
 * for the power off help, and `reference/architectures/harmony-one/compiler.md`, "An activity's help", for an
 * activity's.
 */
export interface HelpChainKind {
  /** The chrome's title on every screen of the chain. */
  readonly title: string;
  /** What each question asks: whether the device is off, or whether it is on or set to its input. */
  readonly asks: 'off' | 'on';
}

/** The power off help's kind, the one every configuration holds, titled in the language spoken. */
export const powerOffHelp = (): HelpChainKind => ({ title: helpTitle(), asks: 'off' });

/** What leaves a chain of `kind`, bound to Help on every question and run by every touch area that leaves. */
const leavesOf = (kind: HelpChainKind): Step => (kind.asks === 'off' ? LEAVES : TO_WORKING);

/** A question's own key map: the arrows swallowed, its handlers, Help bound to what leaves, and the header handler. */
function questionOwn(enter: Step, leave: Step, leaves: Step = LEAVES): Entry[] {
  return [...ARROWS, [TAG_ENTER, enter], [TAG_LEAVE, leave], [HELP_KEY, leaves], [TAG_HEADER, HEADER]];
}

/** A question screen: its chrome titled `title`, its words above the picture, "Yes" and "No" below it. */
function question(
  name: string,
  own: readonly Entry[],
  no: Step,
  yes: Step,
  words: readonly HelpPart[],
  title: string = helpTitle(),
): HelpScreen {
  return {
    name,
    own,
    // The chrome's count font is never selected on a screen of one page, so the title role stands in for it.
    chrome: chrome<HelpScreenFont>(title, 1, { title: 'title', count: 'title' }),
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
   * compiles, two on `compiled_protocols_2`'s Samsung DVD. Each is a list of the configuration's, named by index. On
   * an activity's help, how many lists the question sends: its device's power on, or each step of its input.
   */
  offLists: number;
  /**
   * On an activity's help, the input the question asks about, "Is the Sony TV set to the HDMI 2 input?", where the
   * question is about an input rather than the device's power; absent on every question of the power off help.
   */
  input?: string;
  /**
   * On an activity's help, where the question names a state of the catalogue's and its value rather than an input, "Is
   * the TV Screen set to HDMI1?", as Logitech's compiler asks where the catalogue reaches an input through states of the
   * device's own: the state's name joined to the device's is `name`, its value `input`, and the question carries no
   * "input". Logitech's form only: a configuration of ours asks one question per input in the document's words.
   */
  state?: true;
  /**
   * On an activity's help, a device the activity switches on with no power command: one screen, "Ensure the Kodi is
   * on.", with OK alone, which sends nothing and goes on to the next question, in place of the four. Logitech's form
   * only: a configuration of ours asks nothing about such a device, as the Harmony 600, 650 and 700's do not.
   */
  ensure?: true;
  /**
   * On an activity's help, a wait after the question's sends, a `0x7C` of the configuration's, wherever they are sent:
   * Logitech's compiler puts the device's wait after an input there, as the activity's start has it.
   */
  wait?: true;
}

/** The screen a household with no device to turn off gets beside the attempt screen, `harvest_one_families_1`. */
const nothingLine = (): string => ONE_WORDS.helpNothing;

/**
 * Every row of these screens whose words are the template's own, a line or a paragraph, every one but the questions
 * about a device: what the questions' wrap at 171 pixels breaks, `block`, into Logitech's own lines in Logitech's
 * letters on all eighteen English compiles and into lines of its own in ours.
 */
export const helpFixedRows = (): readonly string[] => [attemptLine(), attemptText(), fixedText(), ifNotText(), nothingLine()];

/**
 * The two questions a device's screens ask, "Is" and "Now is": the power off help whether it is off, an activity's
 * whether it is on, or set to the input or the state's value the question names.
 */
function askedWords(one: HelpDevice, kind: HelpChainKind): { is: string; now: string } {
  if (kind.asks === 'off') return { is: ONE_WORDS.helpIsOff(one.name), now: ONE_WORDS.helpNowOff(one.name) };
  if (one.input === undefined) return { is: ONE_WORDS.helpIsOn(one.name), now: ONE_WORDS.helpNowOn(one.name) };
  if (one.state === true) return { is: ONE_WORDS.helpIsAt(one.name, one.input), now: ONE_WORDS.helpNowAt(one.name, one.input) };
  return { is: ONE_WORDS.helpIsSet(one.name, one.input), now: ONE_WORDS.helpNowSet(one.name, one.input) };
}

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
export function helpScreens(devices: readonly HelpDevice[], kind: HelpChainKind = powerOffHelp()): HelpScreen[] {
  const { title } = kind;
  const leaves = leavesOf(kind);
  const leaveHelp = tap(leaves);
  const words = (one: HelpDevice): { is: string; now: string } => askedWords(one, kind);
  // The first line a block of its own centred on y 43, so in our letters it breaks into two lines around it.
  const attemptParts: HelpPart[] = [{ op: 'chrome' }, font('body'), block([attemptLine()], ATTEMPT_Y),
    block([attemptText()], ATTEMPT_CENTRE), picture(...ATTEMPT_PICTURE)];
  const attempt = (enter: Step, leave: Step): HelpScreen => ({
    name: ATTEMPT_SCREEN,
    own: [...ARROWS, [TAG_ENTER, enter], [TAG_LEAVE, leave], [TAG_HEADER, HEADER]],
    chrome: chrome<HelpScreenFont>(title, 1, { title: 'title', count: 'title' }),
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
    // An activity with nothing to ask gets no help at all, so no chain of that kind is ever empty.
    if (kind.asks !== 'off') throw new ScreenRecordError(`an activity's help asks about no device: ${title}`);
    // "Nothing to do" starts the questions' timer and lights channel 7, and switches it off through the off list the
    // other screens build.
    return [attemptSendingNothing(), {
      name: NOTHING_SCREEN,
      own: questionOwn(owns(QUESTION_START, named(LIST, 'light 7 on')), owns(QUESTION_CANCEL, named(LIST, 'light 7 off'))),
      chrome: chrome<HelpScreenFont>(title, 1, { title: 'title', count: 'title' }),
      pages: [{
        list: [[YES, LEAVE_HELP]],
        parts: [{ op: 'chrome' }, font('body'), block([nothingLine()]), font('ok'),
          rightHalf(ONE_WORDS.ok, KEYS_Y), picture(...QUESTION_PICTURE)],
      }],
    }];
  }
  const n = devices.length;
  const resent = devices.reduce((sum, one) => sum + (one.resend ? one.offLists : 0), 0);
  const names = devices.map((_, i) => helpScreenNames(i));
  // A chain none of whose devices is sent unasked has the attempt screen that sends nothing and no "If not" question,
  // and its timer goes on to the first device, as Logitech's one such compile does; why it leaves the question out is
  // not read. An activity's help keeps the "If not" question whatever it resends, the attempt screen then sending
  // nothing: a choice of ours, since every activity's chain on Logitech's compiles resends something, and the shape that
  // sends nothing would need a three second timer and a list of its own per activity to reach the first question.
  const opening: HelpScreen[] = resent === 0 && kind.asks === 'off' ? [attemptSendingNothing()] : [
    // The power off lists of every device resent unasked, in the chain's order, then the "If not" question entered.
    attempt(owns(SEVEN, ...devices.flatMap((one, i) => (one.resend ? sendsOf(one, i) : [])), to(IF_NOT_SCREEN), ATTEMPT_START),
      owns(SEVEN_LIST, ATTEMPT_CANCEL)),
    question(IF_NOT_SCREEN, questionOwn(owns(ENTER_1, ENTER_2, QUESTION_START, ENTER_1, ENTER_2), owns(SEVEN, SEVEN_LIST, QUESTION_CANCEL, LEAVE_1, LEAVE_2), leaves),
      tap(SEVEN, SEVEN_LIST, to(names[0]!.first)), leaveHelp, [block(ifNot())], title),
  ];
  return [
    ...opening,
    ...devices.flatMap((one, i): HelpScreen[] => {
      const { resend } = one;
      const own = names[i] as HelpScreenNames;
      // The device after this one's first question, or leaving help after the last.
      const next = i === n - 1 ? leaveHelp : tap(to((names[i + 1] as HelpScreenNames).first));
      // A device switched on with no power command: one screen asking the person to see to it, OK going on, which
      // starts a timer of its own and lights channel 7 as "Nothing to do" does, through the lists the questions light
      // it by.
      if (one.ensure === true) {
        return [{
          name: own.first,
          own: questionOwn(owns(ENSURE_START, ENTER_2), owns(ENSURE_CANCEL, LEAVE_2), leaves),
          chrome: chrome<HelpScreenFont>(title, 1, { title: 'title', count: 'title' }),
          pages: [{
            list: [[YES, next]],
            parts: [{ op: 'chrome' }, font('body'), block([ONE_WORDS.helpEnsureOn(one.name)]), font('ok'),
              rightHalf(ONE_WORDS.ok, KEYS_Y), picture(...QUESTION_PICTURE)],
          }],
        }];
      }
      const asks = words(one);
      // Every first question runs a second pair of the remote's lists before the timer, as "If not" does; a device
      // resent unasked is resent again as its first question comes up, its lists between the two pairs. No
      // resends them on every question and goes on to the screen after.
      const first = owns(ENTER_1, ENTER_2, ...(resend ? sendsOf(one, i) : []), QUESTION_START, ENTER_1, ENTER_2);
      const sendAgain = (screen: string): Step => tap(...sendsOf(one, i), to(screen));
      const fixed = tap(to(own.fixed));
      return [
        question(own.first, questionOwn(first, LEAVE_PLAIN, leaves), sendAgain(own.now), next, asked(asks.is), title),
        question(own.now, questionOwn(ENTER_PLAIN, LEAVE_PLAIN, leaves), sendAgain(own.again), fixed, asked(asks.now), title),
        question(own.again, questionOwn(ENTER_PLAIN, LEAVE_PLAIN, leaves), sendAgain(own.now), fixed, asked(asks.is), title),
        question(own.fixed, questionOwn(ENTER_PLAIN, LEAVE_PLAIN, leaves), next, leaveHelp, [block([fixedText()])], title),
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
  firsts: { mode: number; resend: boolean; offLists: number; ensure?: true; wait?: true }[];
}

/**
 * **The mode each screen is, found the way the configuration reaches and links them**, never by the words they draw,
 * so a configuration in any language is read alike, R94. The attempt screen as Help reaches it while no activity runs:
 * the one handler set whose Help, tag `0xA6`, looks a value map up, and that map's case for 0 a queued `0x7E`,
 * `reference/architectures/harmony-one/compiler.md`, "The power off help". Then by the lists: the attempt screen's
 * enter list enters the "If not" question; its No enters the first device's first question, or, where the attempt
 * screen enters nothing, the first timer it starts does, `timerEnters`, which enters "Nothing to do" where the chain
 * asks about no device, the screen whose page binds OK alone; a first question's No the question after a resend, whose
 * No enters the first question again and whose Yes the device's "Did that fix the problem?"; and that one's No, or the
 * first question's Yes, the next device's first question, until both run the value map. Refused: no handler set
 * reaching the attempt screen so or two, a link that is not a list holding one entering, a screen reached twice, or a
 * one page screen titled as the attempt screen is, at 6, 4, left out of the chain.
 *
 * Until R94 the attempt screen was found by its English title "PowerOff" and first line, and "Nothing to do" by its
 * words; on the eighteen English compiles and every build of ours the two find the same modes,
 * `test/families/harmony-one/onereadersbystructure.test.ts`, and on the Dutch compile only this one finds them.
 */
export function oneHelpScreenModes(c: Container): HelpChain {

  const records = modeRecords(c) ?? [];
  const attempts = (handlerSets(c)?.addresses ?? []).flatMap((address) => {
    const help = taggedList(c, address)?.entries.find((one) => one.tag === HELP_TAG);
    if (help?.opcode !== MAP_OPCODE) return [];
    const target = valueMaps(c)?.[help.operand >> 8]?.entries.find(([key]) => key === 0)?.[1];
    const queued = target === undefined ? undefined : caseQueued(c, target);
    return queued?.opcode === ENTER_MODE ? [queued.operand] : [];
  });
  if (attempts.length !== 1) throw new ScreenRecordError(`the configuration holds ${attempts.length} power off attempt screens, not one`);
  const start = attempts[0] as number;
  const chain = walkHelpChain(c, start, {});

  // Every one page screen titled as the attempt screen is belongs to its chain.
  const title = chromeTitle(c, start);
  const left = records.flatMap((_, mode) => (title !== undefined && !chain.modes.includes(mode) && chromeTitle(c, mode) === title ? [mode] : []));
  if (left.length > 0) throw new ScreenRecordError(`modes ${left.join(', ')} are titled ${title} and are not in the chain`);

  return chain;

}

/**
 * **A chain walked from its attempt screen**, `start`, by the lists that link its screens, `oneHelpScreenModes`' walk
 * and `oneActivityHelpChains`': `leave` the mode an activity's help leaves for, its working screen, whose enter is
 * leaving help as running the value map is on the power off help, absent on the power off help. Refused: a link that
 * is not a list holding one entering, a screen reached twice.
 */
function walkHelpChain(c: Container, start: number, options: { leave?: number }): HelpChain {
  const { leave } = options;
  const records = modeRecords(c) ?? [];
  const lists = c.actionLists() ?? [];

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
    // Entering the screen an activity's help leaves for is leaving, as the value map is on the power off help.
    const entered = enters[0]?.operand;
    return entered === leave ? undefined : entered;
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
    // An attempt screen that enters nothing: what its first timer enters is "Nothing to do" where the power off help
    // asks about no device, the one screen of it whose page binds OK alone, and otherwise the first device's first
    // question, where none is sent unasked.
    const reached = timerEnters(c, enterOf(start), `mode ${start}'s enter handler`);
    const binds = taggedList(c, records[reached]?.pages[0]?.list ?? 0)?.entries ?? [];
    if (leave === undefined && binds.length === 1 && binds[0]?.tag === YES) {
      modes.push(reached);
    } else {
      if (chromeTitle(c, reached) !== chromeTitle(c, start)) {
        throw new ScreenRecordError(`the attempt screen's timer enters mode ${reached}, which is not titled as the attempt screen is`);
      }
      next = reached;
    }
  } else {
    const ifNot = (into[0] as { operand: number }).operand;
    modes.push(ifNot);
    next = target(ifNot, NO);
  }
  while (next !== undefined) {
    const first = next;
    // An activity's "Ensure the Kodi is on.": a screen whose page binds OK alone, which goes on.
    const binds = taggedList(c, records[first]?.pages[0]?.list ?? 0)?.entries ?? [];
    if (leave !== undefined && binds.length === 1 && binds[0]?.tag === YES) {
      modes.push(first);
      firsts.push({ mode: first, resend: false, offLists: 0, ensure: true });
      if (modes.length > records.length) throw new ScreenRecordError('the help goes round in a loop');
      next = target(first, YES);
      continue;
    }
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
    const wait = no.some((one) => one.opcode === PAUSE_OPCODE);
    firsts.push({ mode: first, resend: off.every((list) => sent.includes(list)), offLists: off.length, ...(wait ? { wait } : {}) });
    if (modes.length > records.length) throw new ScreenRecordError('the power off help goes round in a loop');
    next = after;
  }
  if (new Set(modes).size !== modes.length) throw new ScreenRecordError('the help reaches one screen twice');
  return { modes, firsts };
}

/** An activity's help as a configuration holds it: its chain, the handler set that reaches it, and where it leaves for. */
export interface OneActivityHelpChain extends HelpChain {
  /** The base slot 9 entry whose Help, its tag `0xA6`, enters the attempt screen straight: the activity's own. */
  set: number;
  /** The activity's working screen, which Help on every question and every way out of the chain enters. */
  working: number;
}

/** The tag Help's release raises, scan 38, as a handler set binds it. */
export const HELP_TAG = HELP_KEY;

/**
 * **Every activity's own help a configuration holds**, in base slot 9's order: each handler set binding Help, tag
 * `0xA6`, straight to `0x7E` a one page screen with a title at 6, 4 and no page list, as an attempt screen is, that set
 * being the activity's own (the idle set reaches the power off help through a value map instead); then the chain
 * walked from that attempt screen as the power off help's is, `walkHelpChain`, leaving for the screen Help on its
 * first screen after the attempt enters, the activity's working screen. Refused: an attempt screen two sets reach, and
 * whatever the walk refuses. Until R94 an attempt screen was told by its first line in English and by a title other
 * than "PowerOff"; the two find the same chains on the eighteen English compiles and every build of ours,
 * `test/families/harmony-one/onereadersbystructure.test.ts`.
 */
export function oneActivityHelpChains(c: Container): OneActivityHelpChain[] {

  const records = modeRecords(c) ?? [];
  const lists = c.actionLists() ?? [];
  const sets = handlerSets(c)?.addresses ?? [];

  // An attempt screen's look: one page, a title, and no page list.
  const opens = (mode: number): boolean => {
    const page = records[mode]?.pages.length === 1 ? records[mode]?.pages[0] : undefined;
    return page !== undefined && chromeTitle(c, mode) !== undefined && (taggedList(c, page.list)?.entries.length ?? 0) === 0;
  };
  const chains: OneActivityHelpChain[] = [];
  const reached = new Set<number>();

  sets.forEach((address, set) => {
    const help = taggedList(c, address)?.entries.find((one) => one.tag === HELP_TAG);
    if (help?.opcode !== 0x7e || !opens(help.operand)) return;
    const start = help.operand;
    if (reached.has(start)) throw new ScreenRecordError(`two handler sets enter the attempt screen, mode ${start}`);
    reached.add(start);
    // The screen after the attempt, "If not" or the first question where nothing is sent unasked, and where Help on it
    // goes: the activity's working screen.
    const enter = records[start]?.entries.find((one) => one.tag === TAG_ENTER);
    const body = enter?.opcode === CALL_OPCODE ? lists[enter.operand] ?? [] : [];
    const into = body.find((one) => one.opcode === 0x7e)?.operand ?? timerEnters(c, body, `mode ${start}'s enter handler`);
    const out = records[into]?.entries.find((one) => one.tag === HELP_TAG);
    if (out?.opcode !== 0x7e) throw new ScreenRecordError(`Help on mode ${into} enters no screen, where an activity's help leaves for its own`);
    chains.push({ ...walkHelpChain(c, start, { leave: out.operand }), set, working: out.operand });
  });

  return chains;

}

/**
 * The title a one page mode's chrome draws at 6, 4, as section 411's chromes draw one, or undefined where it draws
 * none there.
 */
function chromeTitle(c: Container, mode: number): string | undefined {
  return modeRecords(c)?.[mode]?.pages.length !== 1 ? undefined : firstPageTitle(c, mode);
}

/**
 * The title the chrome of a mode's first page draws at 6, 4, or undefined where it draws none there: `chromeTitle`
 * without its demand of one page, for a screen of several pages such as an activity's working screen, whose pages all
 * call the one chrome.
 */
function firstPageTitle(c: Container, mode: number): string | undefined {
  const map = characterMap(c);
  const record = modeRecords(c)?.[mode];
  if (map === undefined || record === undefined || record.pages.length === 0) return undefined;
  const program = (record.pages[0] as { program: number }).program;
  const call = (screenProgram(c, program) ?? []).find((one) => one.opcode === SCREEN_CALL);
  if (call === undefined) return undefined;
  const title = (screenProgram(c, call.targets[0] as number) ?? []).find((one) => textGlyphs(c, one) !== undefined);
  if (title === undefined || title.operands[0] !== TITLE_AT[0] || title.operands[1] !== TITLE_AT[1]) return undefined;
  return decode(textGlyphs(c, title) as Uint8Array, map);
}

/** The value map opcode, `MAP`'s. */
const MAP_OPCODE = 0x72;

/** A per device wait, `0x7C`, its operand `(group << 8) | tenths`. */
const PAUSE_OPCODE = 0x7c;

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
  const whole = questionOf(c, mode, read, at);
  const found = filledIn(ONE_WORDS.helpIsOff, 1, whole);
  if (found === undefined) throw new ScreenRecordError(`mode ${mode} asks '${whole}', not whether a device is off`);
  return found[0] as string;
}

/**
 * **What a question of the language spoken holds where its device, input or value goes**, `form` being the word that
 * makes the question from `count` of them, `OneWords.helpIsOff` and the rest, or undefined where `text` is not that
 * question: each place matched as short as it can be but the last, as long as it can. So the questions are read in
 * the words they were built in, English outside every build and the document's inside one, as the builders draw them.
 */
function filledIn(form: (...names: string[]) => string, count: number, text: string): string[] | undefined {

  // Each place marked by a character no word holds, 1 to `count`, and matched in the order the words put them.
  const marks = Array.from({ length: count }, (_, k) => String.fromCharCode(1 + k));
  const order: number[] = [];
  const pattern = form(...marks)
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/[\u0001-\u0002]/g, (mark) => {
      order.push(mark.charCodeAt(0) - 1);
      return order.length === count ? '(.+)' : '(.+?)';
    });
  const found = new RegExp(`^${pattern}$`).exec(text);
  if (found === null || order.length !== count) return undefined;

  const out: string[] = [];
  order.forEach((place, group) => {
    out[place] = found[group + 1] as string;
  });

  return out;

}

/**
 * What an activity's question asks, read as `nameOf` reads a device's name: "Is the Sony TV on?" gives the device,
 * "Is the Sony TV set to the HDMI 1/MHL input?" the device and the input. Refused where the lines are neither.
 */
function askedOf(c: Container, mode: number, read: ValueReader, at: Set<number>): { name: string; input?: string; state?: true } {
  const whole = questionOf(c, mode, read, at);
  const input = filledIn(ONE_WORDS.helpIsSet, 2, whole);
  if (input !== undefined) return { name: input[0] as string, input: input[1] as string };
  // A state of the catalogue's and its value, with no "input": the name is the device's and the state's together.
  const state = filledIn(ONE_WORDS.helpIsAt, 2, whole);
  if (state !== undefined) return { name: state[0] as string, input: state[1] as string, state: true };
  const on = filledIn(ONE_WORDS.helpIsOn, 1, whole);
  if (on === undefined) throw new ScreenRecordError(`mode ${mode} asks '${whole}', not whether a device is on or set to an input`);
  return { name: on[0] as string };
}

/** The device an activity's "Ensure the Kodi is on." names, read as `askedOf` reads a question. */
function ensuredOf(c: Container, mode: number, read: ValueReader, at: Set<number>): string {
  const whole = questionOf(c, mode, read, at);
  const found = filledIn(ONE_WORDS.helpEnsureOn, 1, whole);
  if (found === undefined) throw new ScreenRecordError(`mode ${mode} says '${whole}', not to ensure a device is on`);
  return found[0] as string;
}

/** A question's lines joined, read through `read`, every offset read collected in `at`: `nameOf`'s and `askedOf`'s. */
function questionOf(c: Container, mode: number, read: ValueReader, at: Set<number>): string {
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
  return joinLines(lines);
}

/**
 * The title a mode's chrome draws, read through `read` so that its glyph codes are the description's, as `nameOf` reads
 * a name: an activity's help is titled with the activity's name, the one value of its chrome that is words. The chrome
 * draws it twice, the second time by reference to the first, so the first is the one read. Refused where the chrome
 * draws no title.
 */
function titleRead(c: Container, mode: number, read: ValueReader, at: Set<number>): string {
  const map = characterMap(c);
  const page = modeRecords(c)?.[mode]?.pages[0];
  const call = page === undefined ? undefined : (screenProgram(c, page.program) ?? []).find((one) => one.opcode === SCREEN_CALL);
  const title = call === undefined ? undefined : (screenProgram(c, call.targets[0] as number) ?? []).find((one) => textGlyphs(c, one) !== undefined);
  if (map === undefined || title === undefined) throw new ScreenRecordError(`mode ${mode}'s chrome draws no title`);
  const glyphs = textGlyphs(c, title) as Uint8Array;
  const from = title.opcode === SCREEN_TEXT_INLINE ? title.start + 3 : glyphsOffset(c, title);
  const codes = Uint8Array.from(glyphs, (_, j) => {
    at.add(from + j);
    return read(from + j);
  });
  return decode(codes, map);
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
  /** Which help the chain is, an activity's by its name; absent is the power off help, `powerOffHelp`. */
  kind?: HelpChainKind;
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
  if (screen.name === NOTHING_SCREEN || screen.pages[0]?.list.length === 1) return HELP_HIT_PARTS.nothing;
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
  return describedChain(c, layout, modes, devices, undefined, read, named);
}

/**
 * **An activity's own help read off a configuration**, as `describeOneHelpScreens` reads the power off help: the chain
 * `chain` names, `oneActivityHelpChains`, its title, the activity's name, read off its chrome, and each question's
 * device and input off its first question, all three the description's words; then `describeTemplateScreens` against
 * the template those make, and the hit pages it names.
 */
export function describeOneActivityHelp(
  c: Container,
  layout: ContainerLayout,
  chain: OneActivityHelpChain,
  read: ValueReader = blobReader(c),
): OneHelpScreensDescribed {

  const named = new Set<number>();
  const title = titleRead(c, chain.modes[0] as number, read, named);
  const devices = chain.firsts.map(({ mode, resend, offLists, ensure, wait }): HelpDevice => (ensure === true
    ? { name: ensuredOf(c, mode, read, named), resend, offLists, ensure }
    : { ...askedOf(c, mode, read, named), resend, offLists, ...(wait === true ? { wait } : {}) }));

  return describedChain(c, layout, chain.modes, devices, { title, asks: 'on' }, read, named);

}

/** The description of a chain of either kind at `modes`, its words read at `named`, with the hit pages it names. */
function describedChain(
  c: Container,
  layout: ContainerLayout,
  modes: readonly number[],
  devices: readonly HelpDevice[],
  kind: HelpChainKind | undefined,
  read: ValueReader,
  named: ReadonlySet<number>,
): OneHelpScreensDescribed {
  const d = describeTemplateScreens(c, layout, helpScreens(devices, kind), [...modes], HELP_SCREEN_FONTS, read);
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
  const spec: OneHelpScreensSpec = kind === undefined ? { ...d.spec, devices: [...devices] } : { ...d.spec, devices: [...devices], kind };
  return { ...d, spec, place: { ...d.place, hits: oneHitPagesPlace(c, layout) } };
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
  const screens = helpScreens(spec.devices, spec.kind);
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

/**
 * Every activity's help described, built and put back, one chain at a time, and every byte compared with the
 * configuration's, as `checkOneHelpScreens` checks the power off help; per chain what it holds.
 */
export function checkOneActivityHelp(c: Container, read?: ValueReader): { title: string; questions: number; inputs: number; screens: number; lists: number; described: number }[] {
  return oneActivityHelpChains(c).map((chain) => {
    const layout = takeApart(c);
    const described = describeOneActivityHelp(c, layout, chain, read);
    const built = buildOneHelpScreens(c, described.spec);
    assertRebuilt(layOutContainer(withOneHelpScreens(layout, built, described.place)).bytes, c, described.regions);
    return {
      title: described.spec.kind?.title ?? helpTitle(),
      questions: described.spec.devices.length,
      inputs: described.spec.devices.filter((one) => one.input !== undefined).length,
      screens: built.screens.length,
      lists: built.lists.size,
      described: described.described.size,
    };
  });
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
  const own = helpScreens(d.spec.devices, d.spec.kind).map((screen, s) => {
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
 * no such piece, since the row's lines are narrower than a question's. `asks` gives the questions that name it, the power
 * off help's two where not given, an activity's help's "on" or input questions otherwise.
 *
 * @privateRemarks
 * Decision 54.
 */
function helpQuestionName(
  c: Container,
  font: number,
  name: string,
  asks: (name: string) => readonly string[] = (one) => [ONE_WORDS.helpIsOff(one), ONE_WORDS.helpNowOff(one)],
): string {

  const spell = speller(c);
  const widthOf = (line: string): number => spell(font, line).width;
  const fits = (text: string): boolean => asks(text).every((question) => wrapsWithin(question, QUESTION_WIDTH, widthOf));

  if (fits(name)) return name;

  const cut = longestCut(name, fits) ?? name;
  noteCutName({
    owner: 'device',
    name,
    place: 'help-question',
    drawn: wrapLines(asks(cut)[0] as string, QUESTION_WIDTH, widthOf),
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
  const room = withNewHelpLists(c, first, firstList, nextList - firstList);
  const { fresh } = room;
  let grown = room.container;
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
  grown = withHelpStandIns(grown, first, template, {
    from: held,
    modeOf,
    leadsOf: (s) => (specOf(d).screens[s] as OneHelpScreensSpec['screens'][number]).leads,
  });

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
 * The lists `first` built that a configuration does not hold yet, `count` of them from `firstList` on, appended to base
 * slot 10 as built. Refused unless they are the next free indices in order, which is how the numbering gave them.
 */
function withNewHelpLists(
  c: Container,
  first: BuiltTemplateScreens,
  firstList: number,
  count: number,
): { container: Container; fresh: number[] } {

  const fresh = [...first.lists.keys()].filter((index) => index >= firstList).sort((a, b) => a - b);
  if (fresh.length !== count || fresh.some((index, k) => index !== firstList + k)) {
    throw new ScreenRecordError('the new screens\' lists are not the next free indices in order');
  }

  const appended = appendActionLists(c, fresh.map((index) => {
    const bytes = (first.lists.get(index) as ContainerPiece).bytes;
    return Array.from({ length: bytes[0] as number }, (_, k): [number, number] =>
      [(bytes[1 + 3 * k] as number) | ((bytes[2 + 3 * k] as number) << 8), bytes[3 + 3 * k] as number]);
  }));
  if (appended.first !== firstList) throw new ScreenRecordError(`the new lists start at ${appended.first}, not ${firstList}`);

  return { container: parse(appended.bytes), fresh };

}

/**
 * Each screen of `template` from `from` on appended at `modeOf(s)`, `appendMode`, with its own key map, page list and
 * copy as `first` built them and a stand in program that calls a stand in chrome, so the records have their final
 * shape before the screens are built over them; each page touched through `leadsOf(s)`.
 */
function withHelpStandIns(
  c: Container,
  first: BuiltTemplateScreens,
  template: readonly HelpScreen[],
  options: { from: number; modeOf: (s: number) => number; leadsOf: (s: number) => readonly number[] },
): Container {

  const { from, modeOf, leadsOf } = options;
  let grown = c;

  for (let s = from; s < template.length; s += 1) {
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
    }), { copies: [screen.copies[0] as Uint8Array], leads: [...leadsOf(s)] });
  }

  return grown;

}

/**
 * What a program draws as a picture, in order, each as the template takes it: a picture as the piece `reading` finds at
 * its address, and a fill, the background `OneChoices.backgroundFill` draws, as `fillTarget`.
 */
function drawnTargets(reading: ReturnType<typeof recordReading>, program: readonly ScreenInstruction[]): PieceTarget[] {
  return program
    .filter((one) => (one.opcode === SCREEN_DRAW_IMAGE || one.opcode === SCREEN_FILL))
    .map((one) => (one.opcode === SCREEN_FILL
      ? fillTarget(one.operands[2] as number, one.operands[3] as number, ((one.operands[4] as number) << 8) | (one.operands[5] as number))
      : reading.targetOf(u24(one.operands, 2))));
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
  const drawn = (program: readonly ScreenInstruction[]): PieceTarget[] => drawnTargets(reading, program);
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

// ---------------------------------------------------------------------------------------------------------
// An activity's own help, built from a document.

/** An activity as its help is built from a document, `withOneActivityHelp`. */
export interface OneHelpActivity {
  /** The activity's value, the case its working screen's value map holds, `composeSetupParts`' `activityValues`. */
  readonly value: number;
  /** Its name, which titles every screen of its help as it titles its working screen. */
  readonly name: string;
  /** Each device of the activity by the document's name, with the input the document sets it to, if any. */
  readonly devices: readonly { readonly device: string; readonly input?: string | undefined }[];
}

/** What `withOneActivityHelp` built for one activity: its key map, the attempt screen Help enters, and the questions. */
export interface BuiltOneActivityHelp {
  readonly value: number;
  readonly set: number;
  readonly attempt: number;
  /** Each question's first words, in the chain's order. */
  readonly questions: readonly string[];
}

/** A question of an activity's help as built from a document: the device asked about and the lists it sends. */
export interface OneActivityHelpQuestion {
  readonly device: HelpDevice;
  /** The lists No sends, and the attempt where the question is sent unasked: each one a list holding a `0x7D`. */
  readonly lists: readonly number[];
}

/**
 * **The questions an activity's help asks, built from its start**, `describeActivityHelp`, in the document's words, as
 * the Harmony 600, 650 and 700's are, `fourSlotHelpQuestions`: one per device switched on, those whose power toggles
 * first, "Is the LG TV on?", and **one per input the document sets**, "Is the LG TV set to the HDMI 1 input?", where
 * Logitech's compiler asks one per state the input reaches. Each sends the lists the start's transition sends, and is
 * sent unasked unless a resend would undo it, a toggling power or an input reached by stepping. A device switched on
 * with no power command, and an input whose transition sends nothing, are asked nothing: Logitech's "Ensure" screen is
 * not built, as the Harmony 600, 650 and 700's is not.
 *
 * Measured against Logitech's compiles of the Harmony One, `reference/architectures/harmony-one/compiler.md`, "An
 * activity's help": the start gives the chain's codes and order on every activity of theirs.
 *
 * `names` maps a device's label, as the configuration names its variables, to the name the document gives it.
 */
export function oneActivityHelpQuestions(
  c: Container,
  set: number,
  activity: OneHelpActivity,
  names: ReadonlyMap<string, string>,
): OneActivityHelpQuestion[] {

  const described = describeActivityHelp(c, set);
  const nameOf = (label: string): string => {
    const name = names.get(label);
    if (name === undefined) throw new ScreenRecordError(`no device of the document is the configuration's ${label}`);
    return name;
  };
  const questions: OneActivityHelpQuestion[] = [];

  for (const power of described.powers) {
    if (power.sends.length === 0) continue;
    questions.push({
      device: {
        name: nameOf(power.device),
        resend: !power.toggles,
        offLists: power.sends.length,
      },
      lists: power.sends,
    });
  }

  for (const input of described.inputs) {
    const lists = input.parts.flatMap((part) => part.sends);
    if (lists.length === 0) continue;
    const name = nameOf(input.device);
    const stated = activity.devices.find((one) => one.device === name)?.input;
    if (stated === undefined) throw new ScreenRecordError(`the activity's start sets the ${name}'s input and the document names none`);
    // One question resends all its lists or none: an input one of whose steps a resend would undo is not sent unasked.
    const resend = !input.parts.some((part) => part.toggles && part.sends.length > 0);
    questions.push({
      device: {
        name,
        resend,
        offLists: lists.length,
        input: stated,
      },
      lists,
    });
  }

  return questions;

}

/**
 * **Every activity's own help, in a configuration of ours**, built as Logitech's compiler builds it on the Harmony One,
 * `reference/architectures/harmony-one/compiler.md`, "An activity's help": per activity a chain of the power off help's
 * template, `helpScreens`, titled with the activity's name and asking whether each device is on and set to its input,
 * `oneActivityHelpQuestions`, every way out entering the activity's working screen; and Help in the activity's own key
 * map, tag `0xA6`, bound to enter its attempt screen, `withHandlerEntry`. An activity whose help would ask nothing is
 * left as it is.
 *
 * Each chain is numbered from the power off help's by role, as `withOneHelpChain` numbers a composed device's questions:
 * the remote's lists and the timers are the values the power off help's screens hold, on Logitech's compiles too; the
 * modes are the next free ones and the lists of its own the next free base slot 10 indices; each screen is touched
 * through the power off help's page of its kind, and draws the power off help's pictures but for a question's, which is
 * the picture the activity's start up screen draws, as Logitech's draw a copy of it. Then made room for and built as
 * `withOneHelpChain` builds a new screen, and read back by `oneActivityHelpChains`. Activities in the order given, each
 * on the configuration the one before left.
 *
 * Refused: an activity with no key map or no working screen, one whose key map binds Help already, a power off help
 * that asks about no device, which holds no question to number one by, and whatever the numbering or the builder
 * refuses.
 *
 * `names` maps a device's label to the document's name for it, as `oneActivityHelpQuestions` takes it.
 */
export function withOneActivityHelp(
  c: Container,
  activities: readonly OneHelpActivity[],
  names: ReadonlyMap<string, string>,
): { container: Container; built: BuiltOneActivityHelp[] } {

  let current = c;
  const built: BuiltOneActivityHelp[] = [];

  for (const activity of activities) {
    const one = withOneActivityChain(current, activity, names);
    if (one === undefined) continue;
    current = one.container;
    built.push(one.built);
  }

  return { container: current, built };

}

/** `withOneActivityHelp` for one activity, or undefined where its help would ask nothing. */
function withOneActivityChain(
  c: Container,
  activity: OneHelpActivity,
  names: ReadonlyMap<string, string>,
): { container: Container; built: BuiltOneActivityHelp } | undefined {

  const what = `activity ${activity.value}, ${activity.name},`;
  const set = activityBindings(c).find((one) => one.activity === activity.value)?.set;
  if (set === undefined) throw new ScreenRecordError(`${what} has no key map to build its help on`);
  const own = taggedList(c, handlerSets(c)?.addresses[set] as number);
  if (own === undefined) throw new ScreenRecordError(`${what} has a key map that does not read`);
  if (own.entries.some((one) => one.tag === HELP_TAG)) throw new ScreenRecordError(`${what} binds Help already`);
  const working = workingScreenOf(c, activity.value, what);
  const startup = startupScreenOf(c, set, what);

  const asked = oneActivityHelpQuestions(c, set, activity, names);
  if (asked.length === 0) return undefined;

  // The power off help, which every configuration of ours holds, numbers the chain: every role but its modes and its
  // devices' lists.
  const d = describeOneHelpScreens(c, takeApart(c));
  if (d.spec.devices.length === 0) {
    throw new ScreenRecordError(`the power off help asks about no device, so it holds no question ${what}'s help could be numbered by`);
  }
  const roles = new Map([...helpNumbering(d).roles].filter(([role]) => !role.startsWith('mode ') && !role.startsWith('off ')));
  roles.set('mode working', working);
  // A power off help none of whose devices is sent unasked, every device a toggle, has no "If not" question and an
  // attempt screen that sends nothing, so it holds no number for the roles only those take, the list after `07 FFFB`
  // among them, while an activity's help that sends something unasked takes them. Those roles are the wiring's own
  // lists on every English compile holding a device, findings section 435, `FIRST_DEVICE_HELP_LISTS`, as a chain of no
  // device is numbered for its first devices, so a missing one is taken from the wiring by its catalogue name.
  const missing = Object.entries(FIRST_DEVICE_HELP_LISTS).filter(([role]) => !roles.has(role));
  if (missing.length > 0) {

    const wiring = describeOneWiring(takeApart(c));
    for (const [role, name] of missing) {
      const index = wiring.lists[name];
      if (index === undefined) throw new ScreenRecordError(`the configuration holds no list ${name}, ${what}'s help's ${role}`);
      roles.set(role, index);
    }

  }

  // Titled with the activity's name as its working screen's title draws it, the same chrome at the same place: cut
  // short where that title cuts it, so no screen of the activity draws a name too wide for the title's place. The
  // working screen's composer reports the cut, decision 54, and the help draws the one text its screens agree on.
  const title = firstPageTitle(c, working);
  if (title === undefined) throw new ScreenRecordError(`${what}'s working screen draws no title to title its help with`);
  // Each device asked about by the name its questions draw, cut where a piece of it is wider than a line on its own.
  const kind: HelpChainKind = { title, asks: 'on' };
  const devices = asked.map((one): HelpDevice => {
    const name = helpQuestionName(c, d.spec.fonts.body, one.device.name, (named) => {
      const words = askedWords({ ...one.device, name: named }, kind);
      return [words.is, words.now];
    });
    return { ...one.device, name };
  });
  const template = helpScreens(devices, kind);

  const firstMode = (modeRecords(c) ?? []).length;
  const firstList = (c.actionLists() ?? []).length;
  const modeOf = (s: number): number => firstMode + s;
  template.forEach((screen, s) => roles.set(`mode ${screen.name}`, modeOf(s)));
  asked.forEach((one, i) => one.lists.forEach((list, k) => roles.set(`off ${i} ${k}`, list)));
  let nextList = firstList;
  const owned = template.map((screen) => Array.from(
    { length: templateNumberSlots(screen).filter((slot) => slot.kind === 'owns').length },
    () => nextList++,
  ));
  const numbers = numberedHelpScreens(template, roles, owned);

  // The attempt screen touched through the power off help's attempt page, and every question through the page of its
  // last device's first question, the one page every question of a chain is touched through.
  const offScreens = d.spec.screens;
  const offAttempt = offScreens[0] as OneHelpScreensSpec['screens'][number];
  const offQuestion = offScreens[offScreens.length - 4] as OneHelpScreensSpec['screens'][number];
  const leadsOf = (s: number): readonly number[] => (s === 0 ? offAttempt.leads : offQuestion.leads);

  // The pictures, read off whichever configuration the screens are built over: the power off help's attempt screen's
  // for the attempt, and for a question its background and the picture the start up screen draws under its title.
  const specOver = (on: Container, layout: ContainerLayout): OneHelpScreensSpec => {
    const reading = recordReading(on, layout, blobReader(on));
    const drawnOn = (mode: number, part: 'chrome' | 'page'): PieceTarget[] => {
      const page = reading.frame(`mode ${mode}`, mode).pages[0];
      return drawnTargets(reading, (part === 'chrome' ? page?.chrome?.program : page?.program) ?? []);
    };
    const icon = drawnOn(startup, 'page');
    if (icon.length !== 1) throw new ScreenRecordError(`${what}'s start up screen draws ${icon.length} pictures under its title, not one`);
    const attemptPictures = [...drawnOn(offAttempt.mode, 'chrome'), ...drawnOn(offAttempt.mode, 'page')];
    const questionPictures = [...drawnOn(offQuestion.mode, 'chrome'), ...icon];
    return {
      fonts: d.spec.fonts,
      homes: reading.homes(),
      devices,
      kind,
      screens: template.map((_, s) => ({
        mode: modeOf(s),
        leads: [...leadsOf(s)],
        pictures: s === 0 ? attemptPictures : questionPictures,
        numbers: numbers[s] as number[],
      })),
    };
  };

  // Room: the new lists as built, then every screen with stand ins for its programs.
  const first = buildTemplateScreens(c, specOver(c, takeApart(c)), template);
  const room = withNewHelpLists(c, first, firstList, nextList - firstList);
  const grown = withHelpStandIns(room.container, first, template, { from: 0, modeOf, leadsOf });

  // Built over the grown configuration and put in place of the stand ins, read where they sit, as `firstChainBuilt`
  // puts a chain whose every screen is new; the hit pages they name built as the power off help's own.
  const layout = takeApart(grown);
  const spec = specOver(grown, layout);
  const reading = recordReading(grown, layout, blobReader(grown));
  const places = template.map((screen, s) => reading.placeOf(screen.name, reading.frame(screen.name, modeOf(s))));
  for (const index of room.fresh) reading.list(index, `${what}'s help`);
  const screens = buildTemplateScreens(grown, spec, template);
  const place: ModeRecordsPlace = { screens: places, lists: reading.lists, lengths: reading.lengths, inline: reading.inline };
  const hits = helpHitPages(template, spec.screens.map((one) => one.leads));
  const laid = layOutContainer(withOneHelpScreens(layout, { ...screens, hits }, { ...place, hits: oneHitPagesPlace(grown, layout) })).container;

  // Help in the activity's own key map, entering the attempt screen straight, as on Logitech's compiles.
  const container = parse(withHandlerEntry(laid, set, { tag: HELP_TAG, operand: modeOf(0), opcode: ENTER_MODE }));

  return {
    container,
    built: {
      value: activity.value,
      set,
      attempt: modeOf(0),
      questions: devices.map((one) => askedWords(one, kind).is),
    },
  };

}

/** The working screen activity `value` ends its start on: the case its value holds in the record of the working screens. */
function workingScreenOf(c: Container, value: number, what: string): number {
  const record = oneValueMapRoles(c).records.get('working');
  const cases = record === undefined ? undefined : valueMaps(c)?.[record];
  const target = cases?.entries.find(([held]) => held === value)?.[1];
  const queued = target === undefined ? undefined : caseQueued(c, target);
  if (queued?.opcode !== ENTER_MODE) throw new ScreenRecordError(`${what} has no working screen to leave its help for`);
  return queued.operand;
}

/** The start up screen an activity's enter list enters first, `ONE_START`, whose picture the help's questions draw. */
function startupScreenOf(c: Container, set: number, what: string): number {
  const enter = taggedList(c, handlerSets(c)?.addresses[set] as number)?.entries.find((one) => one.tag === HANDLER_TAG_ENTER);
  const body = enter?.opcode === CALL_OPCODE ? c.actionLists()?.[enter.operand] : undefined;
  const startup = body?.[0]?.opcode === ENTER_MODE ? body[0].operand : undefined;
  if (startup === undefined) throw new ScreenRecordError(`${what}'s enter list enters no start up screen first`);
  return startup;
}

/**
 * **Every activity's help the configuration holds, built again where it sits**, one chain at a time, each described
 * off the configuration the one before left and put back, as `checkOneActivityHelp` does without the comparison: what
 * the builders run over a configuration whose chains are there already, Logitech's or ours. With what the descriptions
 * span and read, by offset: a chain rebuilt is the same length as the one it replaces, so every chain's offsets are the
 * configuration's.
 */
export function withOneActivityHelpRebuilt(c: Container): {
  container: Container;
  described: Set<number>;
  structure: Set<number>;
  regions: { from: number; to: number; what: string }[];
} {

  let current = c;
  const described = new Set<number>();
  const structure = new Set<number>();
  const regions: { from: number; to: number; what: string }[] = [];

  // The chains are found once, on the configuration as it is: a rebuild keeps every mode and set where it was.
  for (const chain of oneActivityHelpChains(c)) {
    const layout = takeApart(current);
    const d = describeOneActivityHelp(current, layout, chain);
    for (const at of d.described) described.add(at);
    for (const at of d.structure) structure.add(at);
    regions.push(...d.regions);
    current = layOutContainer(withOneHelpScreens(layout, buildOneHelpScreens(current, d.spec), d.place)).container;
  }

  return { container: current, described, structure, regions };

}
