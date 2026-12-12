/**
 * A Harmony One built from nothing, numbered: every mode, variable, value map, list and hit page of a configuration
 * with no device and no activity, and from that numbering the description each screen set's builder takes.
 * The One family's half of what `families/harmony-600-650-700/empty.ts`
 * numbers for the Harmony 650.
 *
 * **Why.** Every screen builder of the One family takes a description, and the other route reads every description
 * off a Logitech compile, `describeOne*`. That is the reading half; this module is the other half, the description made
 * from a numbering of our own. `numbering.ts` says what each number a screen takes is, by name; this module decides
 * the value of every name for the empty One and turns the names into each set's numbers. What it decides:
 *
 * * **The modes**, sixty seven, in an order of ours past the forty the remote's own tables fix: the ten firmware screens
 *   at 0 to 9 and the status screens at 10 to 39, code `n` at `10 + n` with code 9's at 19 being the fixed screens'
 *   "LCD Module Failed", which the event map names on all nineteen compiles, `wiring.ts`; then the activity menu, the
 *   idle device list and the list nothing enters, the other twenty two fixed screens in their builder's order, and the
 *   power off help's attempt screen and "Nothing to do", `emptyOneScreens`. Logitech's compiles put the screens
 *   past 39 in other orders.
 * * **The variables**: the firmware's eighteen, the wiring's eighteen, `emptywiring.ts`, then two more the screens
 *   name and the wiring does not. The assistant variable, which USB Connected's leaving list tests whether or not
 *   the configuration holds the Remote Assistant, 0 to 3 and first 0 as on all sixteen; and the Time of Day picker's,
 *   0 to 1 and first 0. Then the clock pickers' variable, which is the configuration's first two byte variable,
 *   `statetables.ts`' `FIRST_WIDE_VARIABLE`, at 38: the state tables put it at the first index past the one byte
 *   ones, on all sixteen compiles.
 * * **The value maps, the wiring's lists and timers, and the clock header's programs**: `emptyOneWiring`'s.
 * * **The lists of the screens' own**: from the first index past the wiring's, by `numbering.ts`' rule, in mode order.
 *   The firmware screens' own lists sit at 0 upward, `ONE_FIRMWARE_OWN_LISTS`, which their builder generates, so
 *   the wiring starts after them.
 * * **The hit pages**: one per shape, in the order the screens first name them in mode order, which is the order of
 *   first use on all nineteen compiles of Logitech's.
 *
 * **What it does not decide**, since none of it is a number: the fonts, which `EMPTY_ONE_FONTS` states as the
 * indices the stated table of `fontsets.ts` puts them at, its order `harvest_one_two_devices`'; the pictures, which the caller supplies by the place each screen draws one, since
 * the look is `pictures.ts`'; and the homes, the texts drawn by reference to a copy elsewhere, none unless given. So
 * `emptyOneSpecs` takes the pictures and makes the rest.
 *
 * **Not checked on a remote**: that a remote runs these screens with these numbers. What is
 * checked: each set's numbers, made from names read off a compile, are that compile's own numbers, on all sixteen
 * English compiles of skin 54, `test/families/harmony-one/onenumbering.test.ts`.
 *
 * The Harmony One alone, the One family's. Read only towards hardware: the result is numbers and descriptions.
 */
import type { StateVariableSpec, PieceTarget } from '../../assembly/statetables.ts';
import { ScreenRecordError } from '../../compose/screenrecords.ts';
import {
  ONE_FIRMWARE_HIT_PAGES, ONE_FIRMWARE_OWN_LISTS, ONE_FIRMWARE_SCREENS, type OneFirmwareScreensSpec,
  oneFirmwarePicturePlaces,
} from './firmwarescreens.ts';
import {
  type ClockHours, type OneFixedScreensSpec, oneFixedHitPages, oneFixedScreenNames, oneFixedScreenTemplates,
} from './fixedscreens.ts';
import { DISPLAY_TEST_CODE, STATUS_CODES, oneStatusTemplates, type OneStatusScreensSpec } from './statusscreens.ts';
import { type OneHelpScreensSpec, helpScreens } from './helpscreens.ts';
import { type OneActivityMenuSpec, activityMenuScreen } from './activitymenu.ts';
import {
  type DeviceListShape, EMPTY_DEVICE_LISTS, type OneDeviceListsSpec, deviceListRoles, deviceListScreen, emptyOneDeviceListsSpec,
} from './devicelists.ts';
import { CLOCK_HEADER_PROGRAMS, type ClockHeaderProgram, type OneClockHeaderSpec } from './clockheader.ts';
import { ONE_HIT_PAGES, ONE_LEAP_HIT_PAGES, type OneHitPagesSpec } from './hitpages.ts';
import { type EmptyOneMode, type EmptyOneWiring, type EmptyOneWiringOptions, emptyOneValueMaps, emptyOneWiring } from './emptywiring.ts';
import { type OneTourScreensSpec, oneStartupAssistantTemplates } from './tourscreens.ts';
import { type ScreenSetForms, type ScreenWalk, type OneScreenSet, OneNumbering, screenSetWalks } from './numbering.ts';
import { ONE_STATE_TABLES } from './statetables.ts';
import { templatePicturePlaces, type TemplateScreen } from './screentemplate.ts';

// ---------------------------------------------------------------------------------------------------------
// The modes.

/** The Remote Assistant's five at start by the names a description gives them, without their `Assistant ` prefix. */
const STARTUP_ASSISTANT_SCREENS: readonly string[] = oneStartupAssistantTemplates().map((one) => one.name.replace(/^Assistant /, ''));

/**
 * Every screen of an empty One built in `year` in mode order, by the keys `emptywiring.ts`' redraw classes use:
 * `firmware:` and the firmware screen's id, `status:` and the code, `fixed:` and the fixed screen's name, the activity
 * menu, the two device lists, and the power off help's two screens. Where the Year picker offers a leap year the two
 * screens it brings come after the other fixed screens, `oneFixedScreenNames`, so every mode before them keeps its
 * number. On a twenty four hour clock there is no Time of Day picker, and every mode after it is one lower. With the
 * Remote Assistant's welcome at start, `startup`, its five come last, `assistant:` and the screen's name, so every mode
 * before them keeps the number it has without them.
 */
export function emptyOneScreens(year: number, hours: ClockHours = 12, startup = false): readonly string[] {
  return [
    ...ONE_FIRMWARE_SCREENS.map((id) => `firmware:${id}`),
    ...STATUS_CODES.map((code) => (code === DISPLAY_TEST_CODE ? 'fixed:LCD Module Failed' : `status:${code}`)),
    'activity menu', 'idle device list', 'device list',
    ...oneFixedScreenNames(year, hours).filter((name) => name !== 'LCD Module Failed').map((name) => `fixed:${name}`),
    'help:attempt', 'help:after',
    ...(startup ? STARTUP_ASSISTANT_SCREENS.map((name) => `assistant:${name}`) : []),
  ];
}

/** The sixty seven of a build year whose Year picker offers no leap year, `emptyOneScreens`. */
export const EMPTY_ONE_SCREENS: readonly string[] = emptyOneScreens(2026);

/** The modes `emptyOneWiring` takes, by its names for them, as screen keys here. */
const WIRING_MODES: Readonly<Record<EmptyOneMode, string>> = {
  'Blank 1': 'fixed:Blank 1', 'Blank 2': 'fixed:Blank 2', 'Blank 3': 'fixed:Blank 3', 'Blank 4': 'fixed:Blank 4',
  'Blank 5': 'fixed:Blank 5', 'Blank 6': 'fixed:Blank 6', 'Blank 7': 'fixed:Blank 7',
  'activity menu': 'activity menu', 'idle device list': 'idle device list', 'help attempt': 'help:attempt', 'help after': 'help:after',
};

/**
 * The timer each blank screen starts on entering, by the wiring's name for it: on all sixteen English compiles of skin
 * 54. Each is one of the six one second timers or the five second one.
 */
export const BLANK_TIMERS: Readonly<Record<string, string>> = {
  'Blank 1': 'second1', 'Blank 2': 'second0', 'Blank 3': 'second3', 'Blank 4': 'enter5', 'Blank 5': 'second5',
  'Blank 6': 'second2', 'Blank 7': 'second4',
};

// ---------------------------------------------------------------------------------------------------------
// The fonts.

/**
 * Each set's font roles as indices of the stated table, `fontsets.ts`' `ONE_FONT_SETS`, whose order is
 * `harvest_one_two_devices`' own: so these are the fonts every builder's description reads off that compile, section
 * 432. Only the roles an empty One's screens select; the activity menu's and the device lists' page counts are not
 * drawn with no row.
 */
export const EMPTY_ONE_FONTS = {
  firmware: { body: 0, ok: 1 },
  fixed: { body: 0, ok: 1, title: 2, count: 6, item: 7, key: 8, wide: 11 },
  status: { body: 0, title: 2 },
  help: { body: 0, ok: 1, title: 2 },
  'activity menu': { title: 3, left: 4, right: 5 },
  'device lists': { left: 8, title: 13 },
  clock: { clock: 15 },
  // The Remote Assistant's chrome, lines and key words are the fixed screens' title, body and key fonts, as on
  // `one_spare_20260830`, `oneempty.test.ts`.
  assistant: { title: 2, body: 0, ok: 1 },
} as const;

// ---------------------------------------------------------------------------------------------------------
// The numbering.

export interface EmptyOneNumberingOptions extends Omit<EmptyOneWiringOptions, 'modes' | 'firstList' | 'assistant'> {
  /** The build year, which the Year picker offers with the year either side. */
  year: number;
  /** A twelve hour clock, as on skin 54, unless given. */
  hours?: 12 | 24;
  /**
   * The Remote Assistant: Options' row turning it on and off, and with `startup` its five screens at start and the
   * start's ladder entering them, `emptyOneWiring`. None unless given.
   */
  assistant?: { startup: boolean };
}

/** One screen of an empty One as its set's builder takes it, every number but its pictures'. */
export interface EmptyOneScreen {
  /** The key `emptyOneScreens` gives it. */
  key: string;
  mode: number;
  /** Each page's hit page. */
  leads: number[];
  /** Every other number, in the builder's walk order. */
  numbers: number[];
  /** Where it draws each picture the description supplies, in order. */
  places: { x: number; y: number }[];
}

export interface EmptyOneNumbering {
  /** Each screen's mode by its key, `emptyOneScreens`' order. */
  modes: ReadonlyMap<string, number>;
  /** The wiring, timers, fixed cases and hour list, `emptyOneWiring`'s. */
  wiring: EmptyOneWiring;
  /** Every variable after the firmware's in index order, the wiring's and then the screens' two, each by name. */
  variables: readonly (readonly [string, StateVariableSpec])[];
  /** The clock pickers' variable, the first two byte one, past every variable of `variables`. */
  clockPicker: number;
  /** The value of every name the screens take, `numbering.ts`' keys. */
  keys: ReadonlyMap<string, number>;
  /** The forms of the sets' templates: no device, no activity, one page of Options. */
  forms: ScreenSetForms;
  /** Per set, its screens in its description's order; the Remote Assistant's five only where it is there at start. */
  screens: Readonly<Record<Exclude<OneScreenSet, 'clock'>, EmptyOneScreen[]>>;
  /** The clock header's two calls' numbers, the minute's and the hour's. */
  clockCalls: number[][];
  /** The clock header's programs' base slot 11 entries. */
  clockEntries: Readonly<Record<ClockHeaderProgram, number>>;
  /**
   * The hit pages by shape, `ONE_HIT_PAGES`' names and the sets' own, each with the index it takes in the table,
   * which is the order the screens first name them in mode order.
   */
  hitPages: ReadonlyMap<string, number>;
  /** The first base slot 10 index past every list numbered here. */
  nextList: number;
}

/** A screen's hit page shapes, per page, for the sets whose own builders build theirs. */
const OWN_HIT_PAGES: Readonly<Record<string, string>> = {
  'activity menu': 'activity menu, no row', 'idle device list': 'device list, no row', 'device list': 'device list, no row',
  'help:attempt': 'help attempt', 'help:after': 'help nothing to do',
  // The Remote Assistant's: a taller message over OK, the sensitivity confirmations' page, and its question.
  'assistant:Hide Question': 'question', 'assistant:Hidden': 'confirmation', 'assistant:Welcome': 'confirmation',
  'assistant:Devices Off': 'confirmation', 'assistant:Devices Off Again': 'confirmation',
};

/**
 * The empty One numbered: sixty seven modes, and sixty nine where the Year picker offers a leap year,
 * `emptyOneScreens`. Refuses anything `emptyOneWiring` refuses.
 */
export function emptyOneNumbering(options: EmptyOneNumberingOptions): EmptyOneNumbering {
  const hours = options.hours ?? 12;
  const assistant = options.assistant !== undefined;
  const startup = options.assistant?.startup === true;
  const forms: ScreenSetForms = {
    year: options.year,
    tour: false,
    helpDevices: [],
    activities: [],
    deviceLists: EMPTY_DEVICE_LISTS,
    hours,
    ...(assistant ? { optionsAssistant: true } : {}),
    ...(startup ? { startupAssistant: true } : {}),
  };
  const screensInOrder = emptyOneScreens(options.year, hours, startup);
  const modes = new Map(screensInOrder.map((key, mode) => [key, mode]));
  const modeOf = (key: string): number => {
    const mode = modes.get(key);
    if (mode === undefined) throw new ScreenRecordError(`an empty One holds no screen ${key}`);
    return mode;
  };

  const wiring = emptyOneWiring({
    ...(options.clockEntries === undefined ? {} : { clockEntries: options.clockEntries }),
    ...(options.screenLight === undefined ? {} : { screenLight: options.screenLight }),
    ...(options.screenLightAgain === undefined ? {} : { screenLightAgain: options.screenLightAgain }),
    ...(options.screenSounds === undefined ? {} : { screenSounds: options.screenSounds }),
    ...(options.screenSensitivity === undefined ? {} : { screenSensitivity: options.screenSensitivity }),
    modes: Object.fromEntries(Object.entries(WIRING_MODES).map(([name, key]) => [name, modeOf(key)])) as Record<EmptyOneMode, number>,
    firstList: ONE_FIRMWARE_OWN_LISTS,
    ...(assistant ? {
      assistant: startup ? { startup: { welcome: modeOf('assistant:Welcome'), devicesOff: modeOf('assistant:Devices Off') } } : {},
    } : {}),
  });
  const clockEntries = options.clockEntries
    ?? Object.fromEntries(CLOCK_HEADER_PROGRAMS.map((role, k) => [role, k])) as Record<ClockHeaderProgram, number>;

  // The variables: the wiring's, then the two the screens name, then the clock pickers' two byte one past them. The
  // assistant's is the wiring's own where its start's ladder tests it, and is not named twice.
  const wiringNamesAssistant = wiring.variables.some(([name]) => name === 'assistantStep');
  const variables: (readonly [string, StateVariableSpec])[] = [
    ...wiring.variables,
    ...(wiringNamesAssistant ? [] : [['assistantStep', { first: 0, max: 3 }] as const]),
    ['time of day', { first: 0, max: 1 }],
  ];
  const clockPicker = ONE_STATE_TABLES.firmwareVariables + variables.length;

  // Every name's value.
  const keys = new Map<string, number>();
  for (const key of screensInOrder) if (key.startsWith('fixed:')) keys.set(`mode ${key.slice(6)}`, modeOf(key));
  for (const key of screensInOrder) if (key.startsWith('assistant:')) keys.set(`mode Assistant ${key.slice(10)}`, modeOf(key));
  keys.set('mode idle device list', modeOf('idle device list'));
  for (const [index, name] of wiring.wiring.listNames) keys.set(`list ${name}`, index);
  keys.set('list hour', wiring.hourList.index);
  wiring.spec.timers.forEach((name, at) => { if (name !== '') keys.set(`timer ${name}`, at); });
  for (const [screen, timer] of wiring.redrawTimers) keys.set(`timer of ${screen}`, timer);
  for (const [screen, name] of Object.entries(BLANK_TIMERS)) keys.set(`timer of fixed:${screen}`, keys.get(`timer ${name}`) as number);
  variables.forEach(([name], k) => keys.set(`variable ${name}`, ONE_STATE_TABLES.firmwareVariables + k));
  keys.set('variable clock picker', clockPicker);
  emptyOneValueMaps(assistant).forEach((role, k) => keys.set(`map ${role}`, k));
  // The Remote Assistant's toggle writes the variable the numbering holds for it, which the wiring had to agree with.
  const toggle = wiring.cases.spec.assistant?.variable;
  if (toggle !== undefined && toggle !== keys.get('variable assistantStep')) {
    throw new ScreenRecordError(`the Remote Assistant's toggle writes variable ${toggle}, and the numbering puts it at ${keys.get('variable assistantStep')}`);
  }
  for (const role of CLOCK_HEADER_PROGRAMS) keys.set(`program ${role}`, clockEntries[role]);

  // The lists of the screens' own, from the first index past the wiring's, every walk collected before any is numbered.
  let next = wiring.nextList;
  const numbering = new OneNumbering(keys, () => next++);
  const walks = screenSetWalks(forms);
  const all = (Object.entries(walks) as [OneScreenSet, ScreenWalk[]][])
    .flatMap(([set, list]) => list.map((walk, k) => ({ set, walk, key: walkKey(set, walk, k) })));
  // In mode order, the clock header's calls last, so the lists come out in the order the screens are built.
  const order = (one: { set: OneScreenSet; key: string }): number => (one.set === 'clock' ? screensInOrder.length : modeOf(one.key));
  all.sort((a, b) => order(a) - order(b));
  for (const one of all) numbering.collect(one.walk);
  const numbers = new Map(all.map((one) => [one.walk, numbering.numbers(one.walk)]));

  // The hit pages, by the screens' shapes in mode order.
  const shapes = new Map<string, string[]>();
  ONE_FIRMWARE_SCREENS.forEach((id, mode) => shapes.set(`firmware:${id}`, [ONE_FIRMWARE_HIT_PAGES[mode] as string]));
  for (const code of STATUS_CODES) if (code !== DISPLAY_TEST_CODE) shapes.set(`status:${code}`, ['message']);
  const fixedPages = oneFixedHitPages(options.year, false, hours, assistant);
  oneFixedScreenNames(options.year, hours).forEach((name, k) => shapes.set(`fixed:${name}`, fixedPages[k] as string[]));
  for (const [key, shape] of Object.entries(OWN_HIT_PAGES)) shapes.set(key, [shape]);
  const hitPages = new Map<string, number>();
  for (const key of screensInOrder) {
    const pages = shapes.get(key);
    if (pages === undefined) throw new ScreenRecordError(`no hit page is stated for ${key}`);
    for (const shape of pages) if (!hitPages.has(shape)) hitPages.set(shape, hitPages.size);
  }
  const leadsOf = (key: string): number[] => (shapes.get(key) as string[]).map((shape) => hitPages.get(shape) as number);

  // Each set's screens, in its description's order.
  const fixedTemplates = oneFixedScreenTemplates(options.year, false, hours, assistant);
  const screen = (walk: ScreenWalk, key: string, places: { x: number; y: number }[]): EmptyOneScreen => ({
    key, mode: modeOf(key), leads: leadsOf(key), numbers: numbers.get(walk) as number[], places,
  });
  const template = (set: OneScreenSet, k: number, key: string, of: TemplateScreen): EmptyOneScreen =>
    screen((walks[set] as ScreenWalk[])[k] as ScreenWalk, key, templatePicturePlaces(of));
  const screens = {
    firmware: walks.firmware.map((walk, mode) => screen(walk, `firmware:${ONE_FIRMWARE_SCREENS[mode] as string}`, oneFirmwarePicturePlaces(mode))),
    fixed: fixedTemplates.map((one, k) => template('fixed', k, `fixed:${one.name}`, one)),
    status: oneStatusTemplates().map((one, k) => template('status', k, `status:${STATUS_CODES.filter((code) => code !== DISPLAY_TEST_CODE)[k] as number}`, one)),
    help: helpScreens([]).map((one, k) => template('help', k, k === 0 ? 'help:attempt' : 'help:after', one)),
    'activity menu': [template('activity menu', 0, 'activity menu', activityMenuScreen([]))],
    'device lists': EMPTY_DEVICE_LISTS.map((shape, k) => template('device lists', k, k === 0 ? 'idle device list' : 'device list', deviceListScreen(shape))),
    assistant: startup
      ? oneStartupAssistantTemplates().map((one, k) => template('assistant', k, `assistant:${STARTUP_ASSISTANT_SCREENS[k] as string}`, one))
      : [],
  };
  if (screens.help.length !== 2) throw new ScreenRecordError(`the power off help with no device holds ${screens.help.length} screens, not 2`);
  return {
    modes, wiring, variables, clockPicker, keys, forms, screens,
    clockCalls: walks.clock.map((walk) => numbers.get(walk) as number[]), clockEntries, hitPages, nextList: next,
  };
}

/**
 * The device lists' description by `emptyOneDeviceListsSpec`, its roles read off the numbering's numbers
 * with `deviceListRoles`. Refuses numbers that maker would not give back unchanged.
 */
function deviceListsSpec(
  screens: readonly EmptyOneScreen[], pictures: (one: EmptyOneScreen) => PieceTarget[], homes: Map<string, PieceTarget>,
): OneDeviceListsSpec {
  const spec = emptyOneDeviceListsSpec({
    lists: screens.map((one, k) => ({ mode: one.mode, lead: one.leads[0] as number, roles: deviceListRoles(EMPTY_DEVICE_LISTS[k] as DeviceListShape, one.numbers) })),
    fonts: { ...EMPTY_ONE_FONTS['device lists'] },
    // Both lists draw one background, as 429's maker states it: the idle list's.
    background: pictures(screens[0] as EmptyOneScreen)[0] as PieceTarget,
    homes,
  });
  spec.screen.screens.forEach((one, k) => {
    if (one.numbers.join() !== (screens[k] as EmptyOneScreen).numbers.join()) throw new ScreenRecordError(`device list ${k} is numbered two ways`);
  });
  return spec;
}

/** The key of walk `k` of a set, `emptyOneScreens`' for every set but the clock header's calls. */
function walkKey(set: OneScreenSet, walk: ScreenWalk, k: number): string {
  if (set === 'firmware') return `firmware:${walk.name}`;
  if (set === 'fixed') return `fixed:${walk.name}`;
  if (set === 'status') return `status:${STATUS_CODES.filter((code) => code !== DISPLAY_TEST_CODE)[k] as number}`;
  if (set === 'help') return k === 0 ? 'help:attempt' : 'help:after';
  if (set === 'activity menu') return 'activity menu';
  if (set === 'device lists') return k === 0 ? 'idle device list' : 'device list';
  if (set === 'assistant') return `assistant:${STARTUP_ASSISTANT_SCREENS[k] as string}`;
  return `clock:${walk.name}`;
}

// ---------------------------------------------------------------------------------------------------------
// The descriptions.

/**
 * What an empty One's descriptions take beyond its numbering: a picture for every place a screen draws one, by the
 * screen's key, the place and its turn among the screen's pictures; the clock header's pictures, its programs' and the
 * sixteen it shares by slot, `CLOCK_HEADER_PICTURES`; and the homes of texts drawn by reference to a copy elsewhere,
 * per set, none unless given.
 */
export interface EmptyOneLook {
  picture: (screen: string, place: { x: number; y: number }, k: number) => PieceTarget;
  clock: { programs: PieceTarget[][]; slots: PieceTarget[] };
  homes?: Partial<Record<OneScreenSet, Map<string, PieceTarget>>>;
}

export interface EmptyOneSpecs {
  firmware: OneFirmwareScreensSpec;
  fixed: OneFixedScreensSpec;
  status: OneStatusScreensSpec;
  help: OneHelpScreensSpec;
  activityMenu: OneActivityMenuSpec;
  deviceLists: OneDeviceListsSpec;
  clock: OneClockHeaderSpec;
  /** The table's hit pages, `buildOneHitPages`' share: the ones the sets' own builders do not build. */
  hitPages: OneHitPagesSpec;
  /** The Remote Assistant's five at start, `buildOneTourScreens`' description, where the numbering holds them. */
  assistant?: OneTourScreensSpec;
}

/**
 * The description of every screen set of an empty One, made from its numbering rather than read off a file: what
 * `buildOneFirmwareScreens`, `buildOneFixedScreens`, `buildOneStatusScreens`, `buildOneHelpScreens`,
 * `buildOneActivityMenu`, `buildOneDeviceLists`, `buildOneClockHeader` and `buildOneHitPages` take.
 */
export function emptyOneSpecs(numbering: EmptyOneNumbering, look: EmptyOneLook): EmptyOneSpecs {
  const homes = (set: OneScreenSet): Map<string, PieceTarget> => look.homes?.[set] ?? new Map();
  const pictures = (one: EmptyOneScreen): PieceTarget[] => one.places.map((place, k) => look.picture(one.key, place, k));
  const templated = (list: readonly EmptyOneScreen[]): { mode: number; leads: number[]; pictures: PieceTarget[]; numbers: number[] }[] =>
    list.map((one) => ({ mode: one.mode, leads: one.leads, pictures: pictures(one), numbers: one.numbers }));
  const s = numbering.screens;
  // The table's pages, every one `ONE_HIT_PAGES` names that the screens name, in that table's order, and a leap
  // year's after them.
  const names = [...ONE_HIT_PAGES, ...ONE_LEAP_HIT_PAGES].filter((name) => numbering.hitPages.has(name));
  if (look.clock.programs.length !== CLOCK_HEADER_PROGRAMS.length) {
    throw new ScreenRecordError(`the clock header has ${CLOCK_HEADER_PROGRAMS.length} programs and ${look.clock.programs.length} are drawn`);
  }
  return {
    firmware: {
      fonts: { ...EMPTY_ONE_FONTS.firmware }, homes: homes('firmware'),
      screens: s.firmware.map((one) => ({ hitPage: one.leads[0] as number, pictures: pictures(one), numbers: one.numbers })),
    },
    fixed: {
      fonts: { ...EMPTY_ONE_FONTS.fixed }, homes: homes('fixed'), screens: templated(s.fixed), year: numbering.forms.year, tour: false,
      hours: numbering.forms.hours, ...(numbering.forms.optionsAssistant === true ? { assistant: true } : {}),
    },
    status: { fonts: { ...EMPTY_ONE_FONTS.status }, homes: homes('status'), screens: templated(s.status) },
    help: { fonts: { ...EMPTY_ONE_FONTS.help }, homes: homes('help'), screens: templated(s.help), devices: [] },
    activityMenu: {
      rows: [],
      screen: { fonts: { ...EMPTY_ONE_FONTS['activity menu'] } as OneActivityMenuSpec['screen']['fonts'], homes: homes('activity menu'), screens: templated(s['activity menu']) },
    },
    // Through the maker of the two lists' description, `deviceListsSpec`, from each list's numbers by role, so the two
    // derivations of those numbers are one: a number by role that the numbering gave and that maker's walk takes
    // otherwise is refused below.
    deviceLists: deviceListsSpec(s['device lists'], pictures, homes('device lists')),
    clock: {
      fonts: { ...EMPTY_ONE_FONTS.clock }, hours: numbering.forms.hours, homes: homes('clock'), slots: look.clock.slots,
      programs: CLOCK_HEADER_PROGRAMS.map((role, k) => ({ entry: numbering.clockEntries[role], pictures: look.clock.programs[k] as PieceTarget[], numbers: [] })),
      calls: numbering.clockCalls,
    },
    hitPages: { names, indices: names.map((name) => numbering.hitPages.get(name) as number) },
    ...(s.assistant.length === 0 ? {} : {
      assistant: {
        // The tour's roles are not drawn where the tour is not held, so only the assistant's three are given.
        fonts: { ...EMPTY_ONE_FONTS.assistant } as OneTourScreensSpec['fonts'],
        homes: homes('assistant'), screens: templated(s.assistant), tour: false, assistant: true, onToTour: false,
      },
    }),
  };
}
