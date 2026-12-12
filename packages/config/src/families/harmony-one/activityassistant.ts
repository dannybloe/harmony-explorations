/**
 * **The Remote Assistant's check after an activity starts, built onto the activities of a configuration of ours**,
 * the choice `OneChoices.activityAssistant`: the screens that ask, once the activity's devices have been sent their
 * commands, whether everything turned on.
 *
 * **What Logitech's compiles hold**, read on `one_spare_myharmony` and on the Dutch compile, whose one activity has the
 * same chain in Dutch: every activity's start ends in a deferred call whose list, past the battery and charger tests,
 * runs a ladder on the Remote Assistant's variable, the one the welcome at start tests, `startupassistant.ts`. At 0 it
 * enters "If any devices are not set up correctly, press "Help" now.", at 1, which the welcome's OK writes, "The remote
 * has now set up your system for this Activity." with an OK that goes on to the first, at 2 a copy of the first whose
 * OK asks "Do you want to hide the Remote Assistant?", and at 3, which that question's Yes writes, the activity's
 * working screen. The first two write 2 on entering. So five screens per activity, each titled with the activity's name
 * and a colon in the fixed screens' chrome, drawing "Remote Assistant:" over its lines as the welcome's screens do,
 * the hiding question's Yes running the welcome's list of key lights and entering "To hide the remote assistant, ...".
 * Help is not bound by them, so it reaches the activity's own help as on its working screen. Leaving goes to the
 * working screen, or to the wiring's `ready` while the remote charges.
 *
 * **What ours does otherwise, each a choice**:
 *
 * * **The ladder enters each screen straight.** Logitech's tests the charger before each, as its start does before the
 *   working screen; ours enters the working screen straight, `start.ts`, so its ladder does too. The ladder is the start's
 *   list that showed the screen the activity opens on, `ONE_START.lists`, now calling the ladder, whose last rung shows
 *   that screen: the working screen, or the one the document opens the activity on.
 * * **Its own variable decides nothing more than Logitech's does**: the same variable, so Options' row "Turn Remote
 *   Assistant On" or "Off" shows or hides the check as it does the welcome, and the welcome's OK leads into "The remote
 *   has now set up your system". Switched on without the welcome, the variable starts at 0 and the first start of an
 *   activity says "If any devices are not set up correctly".
 * * **Every list below the five is its own**, as the chain of an activity's help is, `helpscreens.ts`, where Logitech's
 *   shares some between activities; the key lights' lists and the wiring's are the configuration's own, named by
 *   content or by the wiring.
 * * **The hiding question's timer and hit page** are the welcome's where the configuration holds the welcome, and
 *   otherwise appended once, a class of screen with a timer of its own and the question's page, as Logitech's compiles
 *   hold them.
 *
 * The Harmony One alone, the One family's; built only onto activities whose start ends in our shape, so an activity of
 * a Logitech compile keeps its own. Read only towards hardware: the result is a configuration in memory.
 */
import type { Container } from '../../container/gspm.ts';
import { type ContainerLayout, layOutContainer, takeApart } from '../../assembly/frame.ts';
import { ACTION_LIST_TABLE_SLOT, archSlot, parse } from '../../container/gspm.ts';
import { HANDLER_TAG_ENTER, handlerSets, modeRecords, taggedList } from '../../container/sections.ts';
import { DEFERRED } from '../../container/actions.ts';
import { ENTER_MODE } from '../../inventory/instructions.ts';
import { activityBindings } from '../../inventory/activities.ts';
import type { PieceTarget } from '../../assembly/statetables.ts';
import { type ModeRecordsPlace, ScreenRecordError, recordReading, withModeRecords } from '../../compose/screenrecords.ts';
import { blobReader, spelledText } from '../../shared/spelling.ts';
import { appendActionLists, restamped } from '../../shared/core.ts';
import { longestCut } from '../../shared/cutnames.ts';
import { touchPages } from '../../container/tables.ts';
import {
  ARROWS, BAND, CLICK, ENTER, type Entry, HEADER, LIST, type Part, type Step, TAG_ENTER, TAG_HEADER, TAG_LEAVE,
  TIMER_CANCEL, TIMER_START, type TemplateScreen, type TemplateScreensSpec, buildTemplateScreens, chrome, font as fontPart, k, leftHalf, named,
  owns, press, rightHalf, templateNumberSlots, write,
} from './screentemplate.ts';
import { assistantBlock, oneTourScreenModes, ONE_ASSISTANT_SCREENS, ONE_TOUR_SCREENS } from './tourscreens.ts';
import { ONE_FIXED_SCREENS, describeOneFixedScreens, oneFixedScreenModes } from './fixedscreens.ts';
import { describeOneCasePrograms } from './caseprograms.ts';
import { describeOneWiring } from './wiring.ts';
import { oneClockHeaderEntries, CLOCK_HEADER_PROGRAMS, type ClockHeaderProgram } from './clockheader.ts';
import { appendOneRedrawTimer } from './emptywiring.ts';
import { oneHitPageAreas } from './hitpages.ts';
import { MODE_TITLE_WIDTH, withHitPage } from './menus.ts';
import { drawnTargets, firstPageTitle, withHelpStandIns, withNewHelpLists, workingScreenOf } from './helpscreens.ts';
import { ONE_WORDS } from './words.ts';

/** The fonts the five select: the chrome's title, the lines, and the words of the keys below the screen. */
type AssistantFont = 'title' | 'body' | 'ok';
type AssistantPart = Part<AssistantFont>;
type AssistantScreen = TemplateScreen<AssistantFont>;
const font = (which: AssistantFont): AssistantPart => fontPart(which);

/** The y of the words of the keys below the screen, as on the welcome's screens. */
const KEYS_Y = 201;

/** The assistant's variable, written 2 on entering the first screens and 3 by hiding it. */
const ASSISTANT_WRITE = (value: number): Step => named(write(value), 'assistant variable');

/**
 * Leaving the check: `1F FB01`, a comparison of the firmware's variable 13, the charger, the wiring's `ready` where it
 * is charging and the activity's working screen where it is not, on every activity of `one_spare_myharmony`. Each call
 * makes lists of its own.
 */
const leave = (): Step => owns(k(BAND, 0xfb01), owns(k(0x71, 0x800d), named(LIST, 'assistant leaves'), named(ENTER, 'mode working')));

/**
 * Hiding the assistant, the hiding question's Yes: the welcome's list of key lights, two copies of the wiring's
 * `boot.keys.2` and `boot.keys.0` of its own and one the wiring's, the same five instructions on `one_spare_myharmony`.
 */
const hide = (): Step => owns(
  owns(k(BAND, 0xfb02), k(0x0f, 0xffe1)),
  named(LIST, 'hide keys'),
  k(0x0f, 0xffe3),
  k(0x0f, 0xffe3),
  owns(k(BAND, 0xfb00), k(0x0f, 0xffe1)),
);

/** The wiring's lists lighting channels 5 and 7, and the configuration's switching them off, by role. */
const LIGHT_5_ON = named(LIST, 'light 5 on');
const LIGHT_7_ON = named(LIST, 'light 7 on');
const LIGHT_5_OFF = named(LIST, 'light 5 off');
const LIGHT_7_OFF = named(LIST, 'light 7 off');

/**
 * One screen of the five: what entering runs, the timer it starts and the lights it lights, after `first`; leaving
 * runs the timer's cancel and the lights' off lists; its page's bindings, its lines and its keys' words.
 */
function screen(
  name: string,
  title: string,
  options: {
    first?: readonly Step[];
    timer: string;
    lights: readonly ('5' | '7')[];
    list: readonly Entry[];
    rows: readonly string[];
    below: readonly AssistantPart[];
  },
): AssistantScreen {

  const { first = [], timer, lights, list, rows, below } = options;
  const on = lights.map((one) => (one === '5' ? LIGHT_5_ON : LIGHT_7_ON));
  const off = lights.map((one) => (one === '5' ? LIGHT_5_OFF : LIGHT_7_OFF));

  return {
    name,
    own: [
      ...ARROWS,
      [TAG_ENTER, owns(...first, named(TIMER_START, timer), ...on)],
      [TAG_LEAVE, owns(named(TIMER_CANCEL, timer), ...off)],
      [TAG_HEADER, HEADER],
    ],
    chrome: chrome<AssistantFont>(title, 1, { title: 'title', count: 'title' }),
    pages: [{
      list,
      parts: [{ op: 'chrome' }, font('body'), ...assistantBlock<AssistantFont>(rows), font('ok'), ...below],
    }],
  };

}

/** The five's names, in the order a description lists them and the modes they take after the configuration's. */
export const ONE_ACTIVITY_ASSISTANT_SCREENS = ['Set Up', 'Help Now', 'Help Now Again', 'Hide Question', 'Hidden'] as const;

/**
 * The five screens of an activity's check, titled `title`, in `ONE_ACTIVITY_ASSISTANT_SCREENS`' order: every number a
 * role, a list of their own a list step, as `numberedActivityAssistant` numbers them.
 */
export function activityAssistantScreens(title: string): AssistantScreen[] {

  const ok: AssistantPart[] = [rightHalf(ONE_WORDS.ok, KEYS_Y)];
  const touch = press;

  return [
    screen('Set Up', title, {
      first: [ASSISTANT_WRITE(2), named(LIST, 'lights')],
      timer: 'confirmation timer',
      lights: ['7'],
      list: [[touch(49), owns(CLICK, named(ENTER, 'mode Help Now'))]],
      rows: ONE_WORDS.assistantSetUp,
      below: ok,
    }),
    screen('Help Now', title, {
      first: [ASSISTANT_WRITE(2)],
      timer: 'confirmation timer',
      lights: ['7'],
      list: [[touch(49), owns(CLICK, leave())]],
      rows: ONE_WORDS.assistantHelpNow,
      below: ok,
    }),
    screen('Help Now Again', title, {
      timer: 'confirmation timer',
      lights: ['7'],
      list: [[touch(49), owns(CLICK, named(ENTER, 'mode Hide Question'))]],
      rows: ONE_WORDS.assistantHelpNow,
      below: ok,
    }),
    // Yes on the left, touch 49, hides it; No on the right, touch 50, leaves for the working screen.
    screen('Hide Question', title, {
      timer: 'question timer',
      lights: ['5', '7'],
      list: [
        [touch(50), owns(CLICK, leave())],
        [touch(49), owns(CLICK, ASSISTANT_WRITE(3), hide(), named(ENTER, 'mode Hidden'))],
      ],
      rows: ONE_WORDS.assistantHideQuestion,
      below: [leftHalf(ONE_WORDS.yes, KEYS_Y), rightHalf(ONE_WORDS.no, KEYS_Y)],
    }),
    screen('Hidden', title, {
      timer: 'confirmation timer',
      lights: ['7'],
      list: [[touch(49), owns(CLICK, leave())]],
      rows: ONE_WORDS.assistantHidden,
      below: ok,
    }),
  ];

}

/**
 * Every screen's numbers in the order its builder takes them: a list of its own the next index from `nextList`, and
 * every other number its role's value in `roles`. Refused where a number has no role or `roles` holds none for it.
 */
function numberedActivityAssistant(
  template: readonly AssistantScreen[],
  roles: ReadonlyMap<string, number>,
  nextList: number,
): { numbers: number[][]; nextList: number } {

  let next = nextList;
  const numbers = template.map((one) => templateNumberSlots(one).map((slot) => {
    if (slot.kind === 'owns') return next++;
    const role = slot.kind === 'constant' ? undefined : slot.role;
    const value = role === undefined ? undefined : roles.get(role);
    if (value === undefined) throw new ScreenRecordError(`${one.name} takes a number, ${role ?? 'with no role'}, the configuration does not hold`);
    return value;
  }));

  return { numbers, nextList: next };

}

// ---------------------------------------------------------------------------------------------------------
// What every activity's check shares, read off the configuration once.

/** The numbers, fonts, hit pages and pictures every activity's five take alike. */
interface SharedCheck {
  container: Container;
  roles: Map<string, number>;
  fonts: Record<AssistantFont, number>;
  /** The hit page of a message over OK, and of the question. */
  confirmationLead: number;
  questionLead: number;
  /** The fixed confirmation screen whose chrome draws what the five's chromes draw. */
  confirmation: number;
}

/** The index of the list holding exactly `body`, or undefined. */
function listHolding(c: Container, body: readonly (readonly [number, number])[]): number | undefined {
  const lists = c.actionLists() ?? [];
  const at = lists.findIndex((list) => list.length === body.length
    && list.every((one, k) => one.operand === body[k]?.[0] && one.opcode === body[k]?.[1]));
  return at < 0 ? undefined : at;
}

/** The redraw timer a mode's enter handler starts, as its enter list's `1F EBnn` names it. */
function timerStartedBy(c: Container, mode: number, what: string): number {
  const enter = (modeRecords(c) ?? [])[mode]?.entries.find((one) => one.tag === TAG_ENTER);
  const body = enter === undefined ? [] : enter.opcode === 0x7f ? c.actionLists()?.[enter.operand] ?? [] : [enter];
  const start = body.find((one) => one.opcode === BAND && (one.operand & 0xff00) === 0xeb00);
  if (start === undefined) throw new ScreenRecordError(`${what} starts no timer on entering`);
  return start.operand & 0xff;
}

/** The clock header's programs by the roles a header and a chrome run them under, as `numbering.ts` names them. */
const PROGRAM_ROLES: Readonly<Record<string, ClockHeaderProgram>> = {
  'header 1': 'gauge', 'header 2': 'clock', 'header 3': 'sending', 'chrome 1': 'sending', 'chrome 2': 'clock', 'chrome 3': 'charging',
};

/**
 * What every activity's five take alike, read off `c`: the wiring's lists and variables, the key lights' off lists by
 * their content, the clock header's programs, the confirmation's timer and hit page, and the hiding question's,
 * appended where the configuration has neither, `appendOneRedrawTimer` and `withHitPage`.
 */
function sharedCheck(start: Container): SharedCheck {

  let c = start;
  const layout = takeApart(c);
  const wiring = describeOneWiring(layout);
  const roles = new Map<string, number>();
  const wiringList = (role: string, name: string): void => {
    const index = wiring.lists[name];
    if (index === undefined) throw new ScreenRecordError(`the configuration holds no list ${name}, the Remote Assistant's ${role}`);
    roles.set(role, index);
  };
  wiringList('assistant leaves', 'ready');
  wiringList('hide keys', 'boot.keys.0');
  wiringList('lights', 'lights');
  wiringList('light 5 on', 'keyLights.4.1.1');
  wiringList('light 7 on', 'keyLights.5.1.1');

  // The off lists are the screens', switching the light and writing 0 to the variable its on list writes 1 to.
  const offList = (role: string, channel: number, variable: string): void => {
    const index = wiring.variables[variable];
    const list = index === undefined ? undefined : listHolding(c, [[0xc000 | (channel << 4), 0x3f], [0, 0x80 + index]]);
    if (list === undefined) throw new ScreenRecordError(`the configuration holds no list switching channel ${channel} off, the Remote Assistant's ${role}`);
    roles.set(role, list);
  };
  offList('light 5 off', 5, 'keyLight4');
  offList('light 7 off', 7, 'keyLight5');

  // The variable Options' row writes, which the welcome's ladder tests where it is there.
  const toggle = describeOneCasePrograms(c, layout).spec.assistant;
  if (toggle === undefined) throw new ScreenRecordError('the configuration holds no Remote Assistant row in Options to show the check again');
  roles.set('assistant variable', toggle.variable);

  const { entries } = oneClockHeaderEntries(c);
  for (const [role, program] of Object.entries(PROGRAM_ROLES)) roles.set(role, entries[CLOCK_HEADER_PROGRAMS.indexOf(program)] as number);

  // The confirmation's timer and hit page, the fixed screens' "Sensitivity Very Low", which every configuration holds.
  const fixed = oneFixedScreenModes(c);
  const confirmation = fixed[ONE_FIXED_SCREENS.indexOf('Sensitivity Very Low')] as number;
  roles.set('confirmation timer', timerStartedBy(c, confirmation, 'the sensitivity confirmation'));
  const confirmationLead = modeRecords(c)?.[confirmation]?.pages[0]?.lead;
  if (confirmationLead === undefined) throw new ScreenRecordError('the sensitivity confirmation names no hit page');

  // The hiding question's: the welcome's where it is there, otherwise a timer and a page of its own.
  const tour = oneTourScreenModes(c, layout);
  const at = (tour.tour ? ONE_TOUR_SCREENS.length : 0) + ONE_ASSISTANT_SCREENS.indexOf('Assistant Hide Question');
  const welcomeQuestion = tour.assistant ? tour.modes[at] : undefined;
  let questionLead: number;
  if (welcomeQuestion === undefined) {
    const timed = appendOneRedrawTimer(c);
    c = timed.container;
    roles.set('question timer', timed.timer);
    const wanted = oneHitPageAreas('question').map(({ area, code }) => [code, { ...area, code, self: 0, address: 0 }] as const);
    const paged = withHitPage(c, wanted);
    c = paged.container;
    questionLead = paged.lead;
  } else {
    roles.set('question timer', timerStartedBy(c, welcomeQuestion, 'the Remote Assistant\'s question'));
    const lead = modeRecords(c)?.[welcomeQuestion]?.pages[0]?.lead;
    if (lead === undefined) throw new ScreenRecordError('the Remote Assistant\'s question names no hit page');
    questionLead = lead;
  }
  if (touchPages(c) === undefined) throw new ScreenRecordError('the hit map stopped reading');

  const d = describeOneFixedScreens(c, takeApart(c)).spec.fonts;
  const fonts = { title: d.title, body: d.body, ok: d.ok };

  return { container: c, roles, fonts, confirmationLead, questionLead, confirmation };

}

// ---------------------------------------------------------------------------------------------------------
// An activity's check.

/** An activity of ours as its check is built: its key map, its working screen and the start's list it calls. */
interface CheckedActivity {
  value: number;
  set: number;
  working: number;
  /** The list the start's deferred call runs, one instruction showing the screen the activity opens on. */
  show: number;
}

/**
 * The activities whose start ends in our shape, `ONE_START.lists`: the enter list's last call is a list of the
 * deferred call and a call of a list of one instruction, the screen the activity opens on. An activity of Logitech's,
 * whose deferred list runs tests first, is not among them.
 */
function ourActivities(c: Container): CheckedActivity[] {

  const lists = c.actionLists() ?? [];
  const sets = handlerSets(c);
  const seen = new Set<number>();
  const out: CheckedActivity[] = [];

  for (const binding of activityBindings(c)) {
    if (seen.has(binding.set)) continue;
    seen.add(binding.set);
    const enter = taggedList(c, sets?.addresses[binding.set] as number)?.entries.find((one) => one.tag === HANDLER_TAG_ENTER);
    const body = enter?.opcode === 0x7f ? lists[enter.operand] ?? [] : [];
    const last = body.at(-1);
    const deferred = last?.opcode === 0x7f ? lists[last.operand] : undefined;
    const call = deferred?.length === 2 && deferred[0]?.opcode === DEFERRED.opcode && deferred[0].operand === DEFERRED.operand
      ? deferred[1]
      : undefined;
    const show = call?.opcode === 0x7f ? lists[call.operand] : undefined;
    // One instruction showing a screen; a call there is a check built already, which is not built twice.
    if (call === undefined || show?.length !== 1 || show[0]?.opcode === 0x7f) continue;
    const what = `activity ${binding.activity}`;
    out.push({ value: binding.activity, set: binding.set, working: workingScreenOf(c, binding.activity, what), show: call.operand });
  }

  return out;

}

/**
 * The title the five draw: the activity's name as its working screen's title draws it with a colon after it, as
 * Logitech's compiles title them, cut short with `..` where the two do not fit the title's place.
 */
function checkTitle(c: Container, working: number, titleFont: number, what: string): string {

  const name = firstPageTitle(c, working);
  if (name === undefined) throw new ScreenRecordError(`${what}'s working screen draws no title to title its check with`);
  const fits = (text: string): boolean => spelledText(c, titleFont, text).width <= MODE_TITLE_WIDTH;
  if (name.endsWith('..')) return name;
  if (fits(`${name}:`)) return `${name}:`;

  return longestCut(name, fits) ?? name;

}

/** One instruction of a list: its operand and opcode, as `appendActionLists` takes them. */
type Instruction = readonly [number, number];

/**
 * The ladder on the assistant's variable `variable` that replaces the start's showing of the opening screen: four
 * rungs, each loading 0 to 3 into the byte register and calling a comparison, the first three entering the screen of
 * that value or calling the next rung, the last showing the opening screen, `opening`, as Logitech's ladder's rung at 3
 * goes on to the working screen. From index `first`, two lists a rung.
 */
function ladderLists(first: number, variable: number, screens: readonly number[], opening: Instruction): Instruction[][] {

  const out: Instruction[][] = [];
  for (let value = 0; value < 4; value += 1) {
    const rung = first + 2 * value;
    out.push([[0xfb00 | value, BAND], [rung + 1, 0x7f]]);
    const screenAt = screens[value];
    out.push(screenAt === undefined
      ? [[variable, 0x71], opening]
      : [[0x8000 | variable, 0x71], [screenAt, ENTER_MODE], [rung + 2, 0x7f]]);
  }

  return out;

}

/** The configuration with list `index`'s one instruction replaced, the same length, and its checksum stamped again. */
function withListInstruction(c: Container, index: number, instruction: Instruction): Container {

  const table = c.pointerArray(archSlot(c.architecture as number, ACTION_LIST_TABLE_SLOT)) ?? [];
  const address = table[index];
  const at = address === undefined ? undefined : c.blobOffsetOf(address);
  if (at === undefined || c.blob[at] !== 1) throw new ScreenRecordError(`list ${index} is not a list of one instruction`);
  const bytes = Uint8Array.from(c.blob);
  bytes[at + 1] = instruction[0] & 0xff;
  bytes[at + 2] = instruction[0] >> 8;
  bytes[at + 3] = instruction[1];

  return parse(restamped(bytes));

}

/** `withOneActivityAssistant` for one activity, on a configuration holding what it shares, `shared`. */
function withActivityCheck(c: Container, activity: CheckedActivity, shared: SharedCheck): Container {

  const what = `activity ${activity.value}`;
  const title = checkTitle(c, activity.working, shared.fonts.title, what);
  const template = activityAssistantScreens(title);
  const firstMode = (modeRecords(c) ?? []).length;
  const firstList = (c.actionLists() ?? []).length;
  const modeOf = (s: number): number => firstMode + s;
  const roles = new Map(shared.roles);
  roles.set('mode working', activity.working);
  ONE_ACTIVITY_ASSISTANT_SCREENS.forEach((name, s) => roles.set(`mode ${name}`, modeOf(s)));
  const numbered = numberedActivityAssistant(template, roles, firstList);
  const leadsOf = (s: number): readonly number[] => [ONE_ACTIVITY_ASSISTANT_SCREENS[s] === 'Hide Question' ? shared.questionLead : shared.confirmationLead];

  // Each chrome draws what the confirmation's chrome draws, the whole screen's background, read off the layout the
  // screens are built into, since appending moves it and a picture or a text's home is a piece of that layout.
  const specOver = (on: Container, layout: ContainerLayout): TemplateScreensSpec<AssistantFont> => {
    const reading = recordReading(on, layout, blobReader(on));
    const page = reading.frame('the sensitivity confirmation', shared.confirmation).pages[0];
    const pictures: PieceTarget[] = drawnTargets(reading, page?.chrome?.program ?? []);
    return {
      fonts: shared.fonts,
      homes: reading.homes(),
      screens: template.map((_, s) => ({ mode: modeOf(s), leads: [...leadsOf(s)], pictures, numbers: numbered.numbers[s] as number[] })),
    };
  };

  // Room: the new lists as built, then every screen with stand ins for its programs; then built over the grown
  // configuration and put in place of the stand ins, as an activity's help is, `withOneActivityHelp`.
  const first = buildTemplateScreens(c, specOver(c, takeApart(c)), template);
  const room = withNewHelpLists(c, first, firstList, numbered.nextList - firstList);
  const grown = withHelpStandIns(room.container, first, template, { from: 0, modeOf, leadsOf });
  const layout = takeApart(grown);
  const reading = recordReading(grown, layout, blobReader(grown));
  const places = template.map((one, s) => reading.placeOf(one.name, reading.frame(one.name, modeOf(s))));
  for (const index of room.fresh) reading.list(index, `${what}'s Remote Assistant`);
  const built = buildTemplateScreens(grown, specOver(grown, layout), template);
  const place: ModeRecordsPlace = { screens: places, lists: reading.lists, lengths: reading.lengths, inline: reading.inline };
  let out = layOutContainer(withModeRecords(layout, built, place)).container;

  // The ladder, and the start's showing of the opening screen made a call of it.
  const opening = (out.actionLists() ?? [])[activity.show]?.[0];
  if (opening === undefined) throw new ScreenRecordError(`${what}'s start shows no screen to show after its check`);
  const ladderAt = (out.actionLists() ?? []).length;
  const screens = [modeOf(1), modeOf(0), modeOf(2)];
  const appended = appendActionLists(out, ladderLists(ladderAt, roles.get('assistant variable') as number, screens, [opening.operand, opening.opcode]));
  if (appended.first !== ladderAt) throw new ScreenRecordError(`the ladder's lists start at ${appended.first}, not ${ladderAt}`);
  out = withListInstruction(parse(appended.bytes), activity.show, [ladderAt, 0x7f]);

  return out;

}

/**
 * **The Remote Assistant's check after an activity starts built onto every activity of ours** that `c` holds, one at a
 * time, after what they share is read and, where the welcome's is not there, the hiding question's timer and hit page
 * appended. A configuration whose activities are all Logitech's, or that holds none, is returned as it is. Refused where
 * Options holds no row to show the check again, which a configuration of ours holds wherever the choice is on,
 * `emptynumbering.ts`.
 */
export function withOneActivityAssistant(c: Container): Container {

  if (ourActivities(c).length === 0) return c;

  const shared = sharedCheck(c);
  let out = shared.container;
  // Found again on each configuration, since a check appended moves every list and mode after it; the first one with
  // no check yet each time, until none is left.
  for (let activity = ourActivities(out)[0]; activity !== undefined; activity = ourActivities(out)[0]) {
    out = withActivityCheck(out, activity, shared);
  }

  return out;

}

/**
 * **Whether a configuration's activities ask after they start**, for `oneConfigurationSettings`: true where an activity's
 * start, through its calls and its deferred call, reaches a ladder's first rung on the Remote Assistant's variable
 * `variable`, a list loading 0 and calling a comparison of it, as ours and Logitech's do; whether the variable starts
 * below the value hiding it is the caller's to say. False where no activity does, and undefined where the configuration
 * holds no activity.
 */
export function oneActivitiesAsk(c: Container, variable: number): boolean | undefined {

  const lists = c.actionLists() ?? [];
  const sets = handlerSets(c);
  const starts = [...new Set(activityBindings(c).map((one) => one.set))];
  if (starts.length === 0) return undefined;

  // A list of the shape `[1F FB00, 7F T]` whose T compares the variable and enters a screen.
  const testsZero = (list: number): boolean => {
    const body = lists[list] ?? [];
    const test = body[1]?.opcode === 0x7f ? lists[body[1].operand] ?? [] : [];
    return body[0]?.opcode === BAND && body[0].operand === 0xfb00
      && test[0]?.opcode === 0x71 && (test[0].operand & 0xff) === variable;
  };
  // Every list an activity's start reaches, through calls and the deferred call, to a bounded depth.
  const reaches = (from: number): boolean => {
    const seen = new Set<number>();
    const walk = (list: number, depth: number): boolean => {
      if (seen.has(list) || depth > 12) return false;
      seen.add(list);
      if (testsZero(list)) return true;
      return (lists[list] ?? []).some((one) => one.opcode === 0x7f && walk(one.operand, depth + 1));
    };
    return walk(from, 0);
  };

  return starts.some((set) => {
    const enter = taggedList(c, sets?.addresses[set] as number)?.entries.find((one) => one.tag === HANDLER_TAG_ENTER);
    return enter?.opcode === 0x7f && reaches(enter.operand);
  });

}
