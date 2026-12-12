/**
 * The Harmony One's welcome tour and Remote Assistant built whole from a description, the way `fixedscreens.ts`
 * builds its twenty three and through the same engine, `screentemplate.ts`.
 *
 * **The welcome tour is eleven screens**, each one page drawing a picture, a few lines of text left aligned at
 * x 10 and "Exit" at 142, 202, with a chrome that is one rectangle over the whole screen (opcode 1, 176 by 220)
 * and a return. The right arrow (scan 47) and the left (scan 46) step through them, the Activities, Help and Off
 * keys (scans 34, 38 and 37) go on where a screen asks for them, and the touch areas its hit page names go on or
 * leave the tour. Its first screen in the order a person sees it is "Welcome!", which Options' Tutorial row
 * enters on the sixteen English compiles of skin 54, and which the Remote Assistant's second "Ensure all your
 * devices are off" leads on to on 12 of the 18 compiles that keep the assistant.
 *
 * **The Remote Assistant is five screens**, titled "PowerOff:" by the fixed screens' chrome and drawing "Remote
 * Assistant:" over a question or a statement centred on the screen, with "OK", or "Yes" and "No", centred on
 * the halves below it: the welcome, "Ensure all your devices are off" twice (once as the start's ladder enters
 * it, once after the welcome), "Do you want to hide the Remote Assistant?" and "To hide the remote assistant,
 * use the software ...". The welcome's OK writes the assistant's variable 1 and Yes on the question writes it 3,
 * the two values that matter at start; the variable is a number the configuration chose.
 *
 * **Which screens a configuration gets is the wiring's to say**: the start's ladder on the assistant's variable,
 * `OneWiringSettings.startupAssistant`, is on 18 of Logitech's 19 compiles, and the one without it, the everyday One's
 * `one_config`, holds none of the five and still holds the tour. So the five are described and built exactly when the
 * wiring keeps the ladder, and the tour whenever the choice `OneChoices.welcomeTour` keeps it. A configuration of ours
 * holds the five without the tour where a document switches the welcome at start on, `oneStartupAssistantTemplates`,
 * a form no compile holds, read and built here by the same templates. **The start choice does
 * not take them out**: `withoutStartupAssistant` starts the variable at 3, so the remote starts past the assistant,
 * but the ladder still enters the welcome at 1 and "Ensure all your devices are off" at 2, and the configuration
 * writes those values from Options' "Turn Remote Assistant On" value map, the leftover entry's scan 34 press and, on
 * fourteen compiles, the activities' own assistant screens; the leftover entry's events 1 and 5 run the ladder. So the
 * configuration still holds a path to the five, and they are built; what raises those two events is not read, and the
 * path was not seen on a remote. Leaving them out needs the wiring without its ladder, as `one_config` is, and Options
 * without the two rows: `withoutTourAndAssistant`, the composed path's default, after which a configuration holds none
 * of the sixteen and this module describes and builds nothing.
 *
 * **One shape each once the numbering is set aside**, measured on the sixteen English compiles of skin 54 and
 * the two European ones: every tag, opcode and constant operand, every list's length, every word, its font
 * role and its place, and the pictures' places are the same. What differs is the configuration's numbering:
 * the mode each screen is, the base slot 10 index of every list, the modes an `0x7E` enters, the timers, the
 * base slot 11 programs, the assistant's variable, the fonts, the pictures and the hit pages; and whether a
 * text is drawn inline or by reference, `screentemplate.ts`' rule in mode order.
 *
 * **Where text goes**: the tour's lines at x 10, its margin; "Is the TV on?" centred on the screen; "Exit" ending
 * at x 163; "Display" and "Aspect" centred on their picture's two buttons, the tour's "Yes" and "No" on the two
 * halves of theirs; "Watch TV" at a constant 69. The assistant's lines centred on the screen, `floor((176 - w) /
 * 2)`, twelve apart in a block centred on y 111, and its keys' words on the halves, "Yes" on the left and "OK" and
 * "No" on the right, the fixed screens' rules. The tour's y are measured constants.
 *
 * **The lists below them are built too**: the 17 the screens' own lists call, through every level, that the wiring
 * does not build, 13 where "Devices Off Again"'s OK does not go on to the tour, among them the key lights' off lists,
 * what leaving the tour and the assistant runs and what the assistant's buttons run, each at the index the description
 * reads. What is left below them, seven or six lists, is the wiring's, named by index and not built here. Which shape
 * the OK takes is the one setting read here, `onToTour`, off one opcode.
 *
 * Found by structure in any language, and rebuilt byte for byte from Logitech's English compiles; skin 54 and the
 * European skin 59, whose tour and assistant are skin 54's. Read only towards hardware: the result is pieces.
 */
import type { Container } from '../../container/gspm.ts';
import type { ContainerLayout } from '../../assembly/frame.ts';
import { layOutContainer, takeApart } from '../../assembly/frame.ts';
import { ACTION_LIST_TABLE_SLOT, archSlot } from '../../container/gspm.ts';
import { modeRecords, taggedList } from '../../container/sections.ts';
import { SCREEN_CALL, SCREEN_DRAW_IMAGE, SCREEN_FILL, screenProgram } from '../../screens/screen.ts';
import { ScreenRecordError, assertRebuilt, withModeRecords } from '../../compose/screenrecords.ts';
import { type ValueReader, blobReader } from '../../shared/spelling.ts';
import {
  ARROWS, ASSISTANT_ON, BAND, type BuiltTemplateScreens, CALL, CLICK, ENTER, type Entry, HEADER, LIGHT_5_OFF, LIGHT_7_OFF, LIST, MAP,
  PAGE_KEYS_OFF, type Part, SCREEN_WIDTH, SWALLOW, type Step, TAG_ENTER, TAG_HEADER, TAG_LEAVE, TEST, TIMER_CANCEL, TIMER_START,
  type TemplateScreen, type TemplateScreensDescribed, type TemplateScreensSpec, buildTemplateScreens, centred, chrome,
  describeTemplateScreens, font as fontPart, k, leftHalf, named, owns, picture, press, rightHalf, text, write,
} from './screentemplate.ts';
import { describeOneWiring } from './wiring.ts';
import { perLanguage } from '../../shared/language.ts';
import { ONE_WORDS } from './words.ts';

/** The fonts the screens select, by what they draw; each is a number the configuration chose. */
export type TourScreenFont = 'tour' | 'tourTitle' | 'tourButton' | 'tourLabel' | 'tourExit' | 'title' | 'body' | 'ok';
/** The tour's: its lines, "Welcome!", "Watch TV", the small labels "Display", "Aspect", "Yes" and "No", and "Exit". */
export const TOUR_FONTS: readonly TourScreenFont[] = ['tour', 'tourTitle', 'tourButton', 'tourLabel', 'tourExit'];
/** The Remote Assistant's: its chrome's title, its lines, and the words of the keys below the screen. */
export const ASSISTANT_FONTS: readonly TourScreenFont[] = ['title', 'body', 'ok'];

type TourPart = Part<TourScreenFont>;
type TourScreen = TemplateScreen<TourScreenFont>;
const font = (which: TourScreenFont): TourPart => fontPart(which);

// ---------------------------------------------------------------------------------------------------------
// The welcome tour.

/** The tour's lines start at x 10, on every line of the eleven screens. */
const MARGIN = 10;
/** The tour's chrome: a rectangle over the whole screen, opcode 1 with constant operands, and a return. */
const TOUR_CHROME: readonly TourPart[] = [{ op: 'constant', opcode: 1, operands: [0, 0, SCREEN_WIDTH, 220, 0, 0] }, { op: 'return' }];
/**
 * "Exit", the key below the screen's right, ending at x 163: 142 for its 21 pixels in English, and the Dutch
 * compile's "Afsluiten", 53 wide, at 110, which tells the rule from a constant.
 */
const exit = (): readonly TourPart[] => [font('tourExit'), text(ONE_WORDS.exit, { endAt: 163 }, 202)];

/**
 * The tour's lines, each at the margin, at the heights given in order: the heights are the screen's, measured, and the
 * words the language's, which a language's file gives in as many lines as the screen has heights, `OneWords`.
 */
function lines(words: readonly string[], heights: readonly number[]): TourPart[] {

  if (words.length !== heights.length) throw new ScreenRecordError(`${words.length} tour lines for ${heights.length} places`);

  return [font('tour'), ...words.map((word, k) => text(word, MARGIN, heights[k] as number))];

}

/** An arrow that turns the page: the click, the screen it enters, and the empty instruction. */
const ARROW = owns(CLICK, ENTER, SWALLOW);
/**
 * The enter and leave handlers of most tour screens: on entering the wiring's on lists of channel 7 and of the
 * page keys (or of the right one alone), two numbers; on leaving the two off lists, built here.
 */
const ENTER_LIGHTS = owns(LIST, LIST);
const LEAVE_LIGHTS = owns(LIGHT_7_OFF, PAGE_KEYS_OFF);
/** The tour's Activities, Off and Help keys, scans 34, 37 and 38. */
const ACTIVITIES = press(34);
const OFF = press(37);
const HELP = press(38);

/**
 * A tour screen: what its right arrow and left arrow do (a page turn or swallowed), its enter and leave
 * handlers, the other keys it binds, its page list and its page's parts after the chrome's call.
 */
function tour(
  name: string, right: Step, left: Step, keys: readonly Entry[], list: readonly Entry[], parts: readonly TourPart[],
  handlers: readonly [Step, Step] = [ENTER_LIGHTS, LEAVE_LIGHTS],
): TourScreen {
  return {
    name,
    own: [[press(47), right], [press(46), left], [TAG_ENTER, handlers[0]], [TAG_LEAVE, handlers[1]], ...keys],
    chrome: TOUR_CHROME,
    pages: [{ list, parts: [{ op: 'chrome' }, ...parts] }],
  };
}

/** The tour's touch areas, scans 48 to 52, as the hit page of each screen names them. */
const touch = press;
/**
 * A touch that leaves the tour: the click and a list below, which writes 0 to the variable the Remote Assistant's
 * start writes 1 to and looks the location's value map up.
 */
const LEAVE_TOUR = owns(CLICK, owns(write(0), MAP));
/** A touch that goes on, the click and the screen it enters. */
const GO_ON = owns(CLICK, ENTER);

/**
 * The eleven, in the order a description lists them, which is the order their modes are laid out in on every
 * compile measured. A person meets them as "Welcome!", the arrows, the Harmony remote, Watch TV, selecting it,
 * the display, another activity, the Help button, Help asks, the Off button and "It's that easy!".
 */
const TOUR = perLanguage((): readonly TourScreen[] => [
  tour('Another Activity', ARROW, ARROW, [[ACTIVITIES, ENTER], [HELP, CLICK]],
    [[touch(50), LEAVE_TOUR], [touch(49), ENTER]],
    [picture(3, 118), ...lines(ONE_WORDS.tourAnotherActivity, [39, 50, 61, 83, 94]), ...exit()]),
  tour('Help Button', SWALLOW, ARROW, [[HELP, ENTER]],
    [[touch(50), LEAVE_TOUR], [touch(49), ENTER]],
    [picture(8, 115), ...lines(ONE_WORDS.tourHelpButton, [45, 56, 67, 89]), ...exit()]),
  tour('Selecting Watch TV', ARROW, ARROW, [[HELP, CLICK]],
    [[touch(50), LEAVE_TOUR], [touch(49), ENTER]],
    [picture(30, 123), ...lines(ONE_WORDS.tourSelectingWatchTv, [32, 43, 54, 65, 87, 98]), ...exit()]),
  tour('Display', ARROW, ARROW, [[HELP, CLICK]],
    [[touch(51), ENTER], [touch(52), LEAVE_TOUR]],
    // The two words centred on the picture's two 81 pixel buttons at x 6 and 89, "Display" of odd width.
    [picture(7, 133), font('tourLabel'), text(ONE_WORDS.tourDisplayButtons[0], { in: [6, 81] }, 149),
      text(ONE_WORDS.tourDisplayButtons[1], { in: [89, 81] }, 149), ...lines(ONE_WORDS.tourDisplay, [43, 54, 65, 87, 98]),
      ...exit()]),
  // The one screen that draws "Exit" first, and whose question is centred rather than at the margin.
  tour('Help Asks', ARROW, ARROW, [[HELP, CLICK]],
    [[touch(50), ENTER], [touch(48), LEAVE_TOUR]],
    [...exit(), picture(21, 100), ...lines(ONE_WORDS.tourHelpAsks, [32, 43, 54, 65]), centred(ONE_WORDS.tourHelpQuestion, 135),
    // "Yes" and "No" centred on the two halves of the 133 pixel picture at x 21, [21, 87) and [88, 154): "Yes" of
    // odd width, and the Dutch "Ja" and "Nee" at 47 and 110 by the same rule, the blind reviewer's.
    font('tourLabel'), text(ONE_WORDS.yes, { in: [21, 66] }, 168), text(ONE_WORDS.no, { in: [88, 66] }, 168)]),
  tour('Activities', SWALLOW, ARROW, [[ACTIVITIES, ENTER], [HELP, CLICK]],
    [[touch(50), LEAVE_TOUR], [touch(49), ENTER]],
    [picture(3, 118), ...lines(ONE_WORDS.tourActivities, [25, 36, 47, 58, 69, 91, 102]), ...exit()]),
  tour('Watch TV', SWALLOW, ARROW, [[HELP, CLICK]],
    [[touch(50), ENTER], [touch(51), LEAVE_TOUR], [touch(48), GO_ON], [touch(49), GO_ON]],
    [picture(7, 135), font('tourButton'), text(ONE_WORDS.tourWatchTvButton, 69, 151),
      ...lines(ONE_WORDS.tourWatchTv, [33, 44, 55, 66, 77, 99]), ...exit()]),
  // The tour's start: its enter and leave handlers are bound directly, the wiring's on list of channel 7 and
  // the off list built here.
  tour('Welcome', ARROW, SWALLOW, [[HELP, CLICK]],
    [[touch(50), GO_ON], [touch(51), ENTER], [touch(48), GO_ON], [touch(49), ENTER], [touch(52), LEAVE_TOUR]],
    [picture(65, 137), font('tourTitle'), text(ONE_WORDS.tourWelcomeTitle, MARGIN, 13),
      ...lines(ONE_WORDS.tourWelcome, [56, 67, 78, 89, 100]), ...exit()], [LIST, LIGHT_7_OFF]),
  tour('Arrows', ARROW, ARROW, [[HELP, CLICK]],
    [[touch(50), LEAVE_TOUR], [touch(49), ENTER]],
    [picture(7, 106), ...lines(ONE_WORDS.tourArrows, [35, 46, 57, 79]), ...exit()]),
  tour('Off Button', SWALLOW, ARROW, [[HELP, CLICK], [OFF, ENTER]],
    [[touch(50), LEAVE_TOUR], [touch(49), ENTER]],
    [picture(7, 15), ...lines(ONE_WORDS.tourOffButton, [107, 118, 129, 151, 162]), ...exit()]),
  tour('Easy', SWALLOW, ARROW, [[HELP, CLICK]],
    [[touch(50), LEAVE_TOUR]],
    [picture(68, 148), ...lines(ONE_WORDS.tourEasy, [34, 56, 67, 78, 89, 111]), ...exit()]),
]);

// ---------------------------------------------------------------------------------------------------------
// The Remote Assistant.

/**
 * The assistant's chrome's title, drawn twice as the fixed screens' chromes draw theirs, and what every assistant
 * screen draws first under it, both the language's words; `oneTourScreenModes` finds the screens by the wiring and the
 * lists.
 */
const assistantTitle = (): string => ONE_WORDS.assistantTitle;
const assistantHead = (): string => ONE_WORDS.assistantHead;
/** The y of the words of the keys below the screen. */
const KEYS_Y = 201;
/** The assistant's lines: twelve apart, the block centred on y 111. */
const LINE_PITCH = 12;
const BLOCK_CENTRE = 111;

/**
 * The wiring's on list of the light an off list switches off, by role: channel 5's `keyLights.4.1.1` and channel 7's
 * `keyLights.5.1.1`, the lists every compile's assistant screens light them with, so a screen numbered from roles,
 * `numbering.ts`, calls the wiring's own.
 */
const LIGHT_ON = new Map<Step, Step>([[LIGHT_5_OFF, named(LIST, 'light 5 on')], [LIGHT_7_OFF, named(LIST, 'light 7 on')]]);

/**
 * The lines of a screen of the Remote Assistant's: "Remote Assistant:" over its rows, centred as `assistant` says.
 * The check after an activity starts draws its lines the same way, `activityassistant.ts`.
 */
export const assistantBlock = <F extends string>(rows: readonly string[]): Part<F>[] => {
  const top = BLOCK_CENTRE + LINE_PITCH / 2 - (LINE_PITCH / 2) * (rows.length + 1);
  return [assistantHead(), ...rows].map((row, r) => centred(row, top + LINE_PITCH * r));
};

/**
 * An assistant screen: its handlers, a timer and lists of the configuration's; the other keys it binds; its
 * page list; and its lines, "Remote Assistant:" first, centred on the screen twelve pixels apart as a block
 * centred on y 111, so n lines start at `117 - 6n` (on all five, and on the Dutch compile's blocks of 4, 5, 6 and
 * 8 lines too); then its keys' words.
 */
function assistant(
  name: string, leave: readonly Step[], keys: readonly Entry[], list: readonly Entry[], rows: readonly string[],
  below: readonly TourPart[],
): TourScreen {
  // Entering, the wiring's on lists, a number each; leaving, the off lists of the same lights, built here.
  const lists = leave.map((off) => LIGHT_ON.get(off) ?? LIST);
  return {
    name,
    own: [...ARROWS, [TAG_ENTER, owns(TIMER_START, ...lists)], [TAG_LEAVE, owns(TIMER_CANCEL, ...leave)], ...keys,
      [TAG_HEADER, HEADER]],
    chrome: chrome<TourScreenFont>(assistantTitle(), 1, { title: 'title', count: 'title' }),
    pages: [{
      list,
      parts: [{ op: 'chrome' }, font('body'), ...assistantBlock<TourScreenFont>(rows), font('ok'), ...below],
    }],
  };
}

const ok = (): readonly TourPart[] => [rightHalf(ONE_WORDS.ok, KEYS_Y)];

/** The Remote Assistant's variable, which the start's ladder tests and its screens write, `startupassistant.ts`. */
const ASSISTANT_WRITE = (value: number): Step => named(write(value), 'assistant variable');

/**
 * The lists below the assistant's buttons. Leaving the assistant: `1F FB01`, a comparison of the
 * firmware's variable 13, the charger, the wiring's `ready` where it is charging and the activity menu's value map
 * looked up on the location where it is not; "Hide Question"'s "Yes" and "Hidden"'s OK each run a copy of their own,
 * as on every compile that keeps the assistant, so each call makes lists of its own.
 */
const leaveAssistant = (): Step => owns(k(BAND, 0xfb01), owns(k(0x71, 0x800d), named(LIST, 'assistant leaves'), named(MAP, 'assistant leaves map')));
/**
 * "Devices Off Again"'s OK: the same opening, then where the assistant has not been hidden the Remote Assistant
 * turned on, `ASSISTANT_ON`, with two variables written 1, and the location's value map looked up.
 */
const DEVICES_OFF_AGAIN = owns(k(BAND, 0xfb01), owns(k(0x71, 0x800d), named(LIST, 'assistant leaves'),
  owns(k(BAND, 0xfb00), owns(TEST(0x80), owns(ASSISTANT_ON, write(1), write(1)), MAP))));
/**
 * Hiding the assistant, "Hide Question"'s "No": the key light lists the wiring's `e4.0x17.keys` calls, two of them
 * copies of the wiring's `boot.keys.2` and `boot.keys.0` of their own, and one the wiring's.
 */
const HIDE = owns(owns(k(BAND, 0xfb02), k(0x0f, 0xffe1)), named(LIST, 'hide keys'), k(0x0f, 0xffe3), k(0x0f, 0xffe3), owns(k(BAND, 0xfb00), k(0x0f, 0xffe1)));

/**
 * The five, in the order a description lists them. "Devices Off" is the one the start's ladder enters, whose OK
 * enters the question; "Devices Off Again" is the one the welcome's OK enters, whose OK runs a list that on
 * eleven of the sixteen English compiles of skin 54 goes on to the tour's "Welcome!", and on the
 * other five leaves as "Hidden"'s OK does, `onToTour`.
 */
const assistantScreens = (onToTour: boolean): readonly TourScreen[] => [
  assistant('Hide Question', [LIGHT_5_OFF, LIGHT_7_OFF], [],
    [[touch(50), owns(CLICK, leaveAssistant())],
      [touch(49), owns(CLICK, ASSISTANT_WRITE(3), HIDE, named(ENTER, 'mode Assistant Hidden'))]],
    ONE_WORDS.assistantHideQuestion, [leftHalf(ONE_WORDS.yes, KEYS_Y), rightHalf(ONE_WORDS.no, KEYS_Y)]),
  assistant('Hidden', [LIGHT_7_OFF], [],
    [[touch(49), owns(CLICK, leaveAssistant())]],
    ONE_WORDS.assistantHidden, ok()),
  assistant('Welcome', [LIGHT_7_OFF], [[press(34), ASSISTANT_WRITE(1)]],
    [[touch(49), owns(CLICK, ASSISTANT_WRITE(1), named(ENTER, 'mode Assistant Devices Off Again'))]],
    ONE_WORDS.assistantWelcome, ok()),
  assistant('Devices Off', [LIGHT_7_OFF], [],
    [[touch(49), owns(CLICK, named(ENTER, 'mode Assistant Hide Question'))]],
    ONE_WORDS.assistantDevicesOff, ok()),
  assistant('Devices Off Again', [LIGHT_7_OFF], [],
    [[touch(49), owns(CLICK, onToTour ? DEVICES_OFF_AGAIN : leaveAssistant())]],
    ONE_WORDS.assistantDevicesOff, ok()),
];

/** The screens' names, in the order a description lists them: the tour's eleven, then the assistant's five. */
export const ONE_TOUR_SCREENS: readonly string[] = TOUR().map((one) => `Tour ${one.name}`);
export const ONE_ASSISTANT_SCREENS: readonly string[] = assistantScreens(true).map((one) => `Assistant ${one.name}`);

/**
 * The Remote Assistant's five as a configuration of ours without the tour holds them, `OneChoices.startupAssistant`:
 * "Devices Off Again"'s OK leaves as "Hidden"'s does, the form five of the sixteen English compiles of skin 54 hold,
 * since there is no tour to go on to. Named as a description names them, for a numbering from nothing,
 * `emptynumbering.ts`.
 */
export function oneStartupAssistantTemplates(): TemplateScreen<TourScreenFont>[] {
  return tourScreens(true, false, false);
}

/**
 * The template's screens for a configuration with or without the Remote Assistant, and with "Devices Off
 * Again"'s OK going on to the tour or not.
 */
function tourScreens(withAssistant: boolean, onToTour: boolean, tour = true): TourScreen[] {
  // No tour to go on to where there is none.
  if (onToTour && !tour) throw new ScreenRecordError('Assistant Devices Off Again\'s OK goes on to a tour the configuration does not hold');
  const name = (prefix: string) => (one: TourScreen): TourScreen => ({ ...one, name: `${prefix} ${one.name}` });
  return [...(tour ? TOUR().map(name('Tour')) : []), ...(withAssistant ? assistantScreens(onToTour).map(name('Assistant')) : [])];
}

/**
 * Whether "Devices Off Again"'s OK goes on to the tour, read off the configuration: its OK's list calls one list, that
 * list calls a comparison's, and the third instruction there calls the list leading on (`0x7F`) or looks the
 * location's value map up and stops (`0x72`), a setting that differs between compiles. What decides it is not read, so
 * it is the description's, one byte, the opcode, read through `read` so a blind control keeps it. Refused where that
 * byte is neither.
 */
/** A value map looked up, `0x72`, `screentemplate.ts`' `MAP`. */
const MAP_OPCODE = 0x72;

function readOnToTour(c: Container, mode: number, read: ValueReader): { onToTour: boolean; at: number } {
  const lists = c.actionLists() ?? [];
  const page = (modeRecords(c) ?? [])[mode]?.pages[0];
  const ok = page === undefined ? undefined : taggedList(c, page.list)?.entries.find((one) => one.tag === press(49));
  const first = ok === undefined ? undefined : lists[ok.operand]?.[1];
  const second = first === undefined ? undefined : lists[first.operand]?.[1];
  const table = c.pointerArray(archSlot(c.architecture as number, ACTION_LIST_TABLE_SLOT)) ?? [];
  const address = second === undefined ? undefined : table[second.operand];
  const off = address === undefined ? undefined : c.blobOffsetOf(address);
  if (off === undefined || lists[second!.operand]?.length !== 3) {
    throw new ScreenRecordError('Assistant Devices Off Again\'s OK does not lead to a comparison of three instructions');
  }
  const at = off + 1 + 3 * 2 + 2;
  const opcode = read(at);
  if (opcode !== CALL && opcode !== MAP_OPCODE) {
    throw new ScreenRecordError(`Assistant Devices Off Again's OK's comparison ends in opcode 0x${opcode.toString(16)}`);
  }
  return { onToTour: opcode === CALL, at };
}

// ---------------------------------------------------------------------------------------------------------
// Which mode each screen is.

/**
 * **What tells each tour screen from the others**, read off the template rather than written a second time: where the
 * first picture of its page is drawn, and whether its right arrow turns the page. The picture's place alone tells
 * ten of the eleven apart; the two drawing theirs at 3, 118, "Another Activity" and "Activities", differ by the arrow.
 */
function tourSignature(parts: readonly TourPart[], right: Step): string {
  const first = parts.find((part): part is Extract<TourPart, { op: 'picture' }> => part.op === 'picture');
  return `${first?.x} ${first?.y} ${right.kind === 'owns'}`;
}

/**
 * **The mode each screen is, and whether the configuration keeps the Remote Assistant**, found by structure and never
 * by the words the screens draw, so a configuration in any language is read alike.
 *
 * * **The tour's eleven**: the one page modes whose chrome is the tour's, a rectangle over the whole screen and a
 *   return, each told from the others by where its page draws its first picture and whether its right arrow enters a
 *   screen, `tourSignature`.
 * * **The assistant's five** through the wiring and the lists that link them: the welcome and "Devices Off" are the
 *   screens the start's ladder enters, `assistantWelcome` and `assistantDevicesOff`; the welcome's OK enters "Devices
 *   Off Again", "Devices Off"'s OK the question whether to hide the assistant, and that question's Yes "Hidden".
 *   Whether the assistant is there at all is the wiring's `startupAssistant`.
 *
 * On the eighteen English compiles and every build of ours this finds the modes the tour's English first lines and
 * the assistant's English title and lines would, `test/families/harmony-one/onereadersbystructure.test.ts`, and on
 * the Dutch compile it finds them too. A configuration holding a screen other than once is refused.
 */
export function oneTourScreenModes(c: Container, layout: ContainerLayout = takeApart(c)): { modes: number[]; assistant: boolean; tour: boolean } {

  const wiring = describeOneWiring(layout);
  const withAssistant = wiring.settings.startupAssistant;
  const records = modeRecords(c) ?? [];
  const lists = c.actionLists() ?? [];
  const templates = TOUR();
  const signatures = templates.map((one) => tourSignature(one.pages[0]?.parts ?? [], (one.own.find(([tag]) => tag === press(47)) as Entry)[1]));
  const found = new Map<string, number[]>();
  const add = (name: string, mode: number): void => { found.set(name, [...(found.get(name) ?? []), mode]); };

  // What a binding enters: its own `0x7E`, or the one in the list it calls.
  const enters = (entry: { opcode: number; operand: number } | undefined): number | undefined => {
    if (entry === undefined) return undefined;
    if (entry.opcode === 0x7e) return entry.operand;
    return entry.opcode === CALL ? lists[entry.operand]?.find((one) => one.opcode === 0x7e)?.operand : undefined;
  };

  records.forEach((record, mode) => {
    if (record.pages.length !== 1) return;
    const program = screenProgram(c, (record.pages[0] as { program: number }).program) ?? [];
    const call = program.find((one) => one.opcode === SCREEN_CALL);
    const chromeProgram = call === undefined ? undefined : screenProgram(c, call.targets[0] as number);
    if (chromeProgram?.length !== 3 || chromeProgram[0]?.opcode !== 1) return;
    const picture = program.find((one) => one.opcode === SCREEN_DRAW_IMAGE || one.opcode === SCREEN_FILL);
    const right = record.entries.find((one) => one.tag === press(47));
    const at = signatures.indexOf(`${picture?.operands[0]} ${picture?.operands[1]} ${enters(right) !== undefined}`);
    if (at >= 0) add(ONE_TOUR_SCREENS[at] as string, mode);
  });

  // The tour is there where any of its eleven is: every compile of Logitech's holds it, and ours only where chosen.
  const tour = ONE_TOUR_SCREENS.some((name) => found.has(name));
  if (withAssistant) {
    // The OK or Yes of an assistant screen, touch 49, and the screen it enters.
    const ok = (mode: number | undefined): number | undefined => {
      const page = mode === undefined ? undefined : records[mode]?.pages[0];
      return enters(page === undefined ? undefined : taggedList(c, page.list)?.entries.find((one) => one.tag === press(49)));
    };
    const welcome = wiring.modes['assistantWelcome'];
    const devicesOff = wiring.modes['assistantDevicesOff'];
    const question = ok(devicesOff);
    const linked: readonly (readonly [string, number | undefined])[] = [
      ['Assistant Hide Question', question], ['Assistant Hidden', ok(question)], ['Assistant Welcome', welcome],
      ['Assistant Devices Off', devicesOff], ['Assistant Devices Off Again', ok(welcome)],
    ];
    for (const [name, mode] of linked) if (mode !== undefined) add(name, mode);
  } else if (!tour) {
    // Ours without the tour as well: none of the eleven, which no compile of Logitech's is.
    return { modes: [], assistant: false, tour: false };
  }

  // Ours may hold the assistant's five without the tour's eleven, `OneChoices.startupAssistant`.
  const names = [...(tour ? ONE_TOUR_SCREENS : []), ...(withAssistant ? ONE_ASSISTANT_SCREENS : [])];
  const modes = names.map((name) => {
    const at = found.get(name) ?? [];
    if (at.length !== 1) throw new ScreenRecordError(`the configuration holds ${at.length} screens of the look of ${name}, not one`);
    return at[0] as number;
  });
  if (new Set(modes).size !== modes.length) throw new ScreenRecordError('two of the tour\'s and the Remote Assistant\'s screens are one mode');

  return { modes, assistant: withAssistant, tour };

}

// ---------------------------------------------------------------------------------------------------------
// The description, the builder and the check.

export interface OneTourScreensSpec extends TemplateScreensSpec<TourScreenFont> {
  /**
   * Whether the tour's eleven are described and built: every compile of Logitech's holds them, and ours leave them
   * out with the assistant's five unless chosen, which this module then builds nothing of.
   */
  tour: boolean;
  /** Whether the Remote Assistant's five are described and built after the tour's eleven: the wiring's ladder. */
  assistant: boolean;
  /** Whether "Devices Off Again"'s OK goes on to the tour, `readOnToTour`; false where there is no assistant. */
  onToTour: boolean;
}

export interface OneTourScreensDescribed extends Omit<TemplateScreensDescribed<TourScreenFont>, 'spec'> {
  spec: OneTourScreensSpec;
}

/**
 * Read off a configuration what a composer would supply for the tour and, where its wiring keeps one, the
 * Remote Assistant: `describeTemplateScreens` at the modes `oneTourScreenModes` finds. `layout` is
 * `takeApart(c)`; `read` is where every value is taken from.
 */
export function describeOneTourScreens(c: Container, layout: ContainerLayout, read?: ValueReader): OneTourScreensDescribed {
  const { modes, assistant, tour } = oneTourScreenModes(c, layout);
  const roles = [...(tour ? TOUR_FONTS : []), ...(assistant ? ASSISTANT_FONTS : [])];
  const reader = read ?? blobReader(c);
  const first = tour ? ONE_TOUR_SCREENS.length : 0;
  const setting = assistant
    ? readOnToTour(c, modes[first + ONE_ASSISTANT_SCREENS.indexOf('Assistant Devices Off Again')] as number, reader)
    : undefined;
  const d = describeTemplateScreens(c, layout, tourScreens(assistant, setting?.onToTour ?? false, tour), modes, roles, reader);
  // The setting's byte is the description's, inside a list the screens build.
  if (setting !== undefined) d.described.add(setting.at);
  return { ...d, spec: { ...d.spec, tour, assistant, onToTour: setting?.onToTour ?? false } };
}

export type BuiltOneTourScreens = BuiltTemplateScreens;

/** The screens built from a description, in mode order; everything but the description's numbers is generated. */
export function buildOneTourScreens(c: Container, spec: OneTourScreensSpec): BuiltOneTourScreens {
  return buildTemplateScreens(c, spec, tourScreens(spec.assistant, spec.onToTour, spec.tour));
}

/** A layout with these screens swapped for the built ones, where the configuration's sat. */
export function withOneTourScreens(
  layout: ContainerLayout, built: BuiltOneTourScreens, place: OneTourScreensDescribed['place'],
): ContainerLayout {
  return withModeRecords(layout, built, place);
}

/** Describe, build and put back, and compare every byte with the configuration's. */
export function checkOneTourScreens(c: Container, read?: ValueReader): { screens: number; lists: number; described: number; structure: number } {
  const layout = takeApart(c);
  const described = describeOneTourScreens(c, layout, read);
  const built = buildOneTourScreens(c, described.spec);
  assertRebuilt(layOutContainer(withOneTourScreens(layout, built, described.place)).bytes, c, described.regions);
  return { screens: built.screens.length, lists: built.lists.size, described: described.described.size, structure: described.structure.size };
}
