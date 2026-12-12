/**
 * **The Harmony One's own settings as a document states them**, `FamilySettings` in `families/settings.ts`: how long
 * the screen stays lit, whether the Remote Assistant greets the remote at start, whether it asks after each activity
 * starts, whether the configuration keeps the welcome tour, whether the remote starts with its screen's sounds on, and
 * the colour behind
 * everything the screens draw, `BackgroundColour`, the one taking a colour, `FamilySettings.colours`. A document states
 * them in `Recipe.settings`, as it states a Harmony Touch's, so an application asks `settings` and `setSetting` of
 * every model alike; `choices` keeps the family's other choices, the look among them.
 *
 * **What the build does with them.** The family's builders compose with one object of choices, `OneChoices`, which
 * holds them as `screenLightSeconds`, `startupAssistant`, `activityAssistant`, `welcomeTour` and `screenSounds`, because
 * every builder from
 * the empty configuration to the composed look reads them there. So a build reads the document's choices,
 * `oneDocumentChoices`, and sets them from its settings, `oneSettingChoices`, both in `oneRecipeChoices`. A document never states them
 * in `choices`: there each is a choice the family does not make, refused as any other name it does not know, by the one
 * reader the build and the toolkit's check both ask, `oneChoicesRefusal`.
 *
 * **The names.** The screen light is `GlowTime`, Logitech's name for how long the screen of a Harmony 600, 650 or 700
 * stays lit, because it is the same setting: on both, how many seconds the screen stays lit is the duration of a timer
 * the configuration holds, so an application shows one setting under one name across
 * those models. The range is each family's own: a One's light is refused at 0, which none of Logitech's compiles holds.
 * Logitech's service offers the One no setting at all, `reference/remotes/harmony-one/features.md`, so the others
 * have no name of Logitech's and keep the family's own: the Assistant at start here is a step of the configuration's
 * start, the Assistant after an activity starts a step of each activity's start, `activityAssistant`, which Logitech's
 * compiles switch with the one at start on one variable and ours switch each on its own, and the tour a set of screens
 * kept or left out, none of which is the 600 family's `RemoteAssistant`, whose off leaves the Assistant out of every
 * place it is reached from. A Harmony Touch's `ScreenTimeout` is not the screen
 * light: it puts the whole remote to sleep, off USB power alone, and its lock screen takes half of it.
 *
 * **What is not built.** A build from a document starts from the empty configuration of ours, which holds no welcome
 * tour, so the tour switched on is not built: its eleven screens draw pictures of Logitech's that ours has no drawing
 * of. The Remote Assistant is built either way, at start, `emptynumbering.ts`, and after each activity starts,
 * `activityassistant.ts`. A setup composed onto one of Logitech's compiles keeps theirs where the setting says so,
 * which is why `everyValue` lets that route take both.
 *
 * **Which architectures**: arch 12, the Harmony One alone.
 */
import type { Recipe } from '../../recipe/recipe.ts';
import { takeApart } from '../../assembly/frame.ts';
import { WiringError } from '../../assembly/wiringparts.ts';
import type { Container } from '../../container/gspm.ts';
import { stateRecords } from '../../container/sections.ts';
import { timers } from '../../container/tables.ts';
import { ComposeError } from '../../support/refusal.ts';
import { WHITE_TEXT_CONTRAST, contrastWithWhite } from '../../support/colour.ts';
import {
  choicesRefusal,
  statedSettings,
  yesOrNoRefusal,
  type FamilySettings,
  type StatedSettingsOptions,
} from '../settings.ts';
import { ONE_CHOICES, oneChoices, type OneChoices } from './choices.ts';
import { oneScreenLightTimer, screenLightRefusal } from './screenlight.ts';
import { ASSISTANT_HIDDEN, oneStartupVariables } from './startupassistant.ts';
import { oneTourScreenModes } from './tourscreens.ts';
import { ONE_SENSITIVITY_LEVELS, oneFixedClockHours } from './fixedscreens.ts';
import { describeOneWiring } from './wiring.ts';
import { oneActivitiesAsk } from './activityassistant.ts';
import { activityBindings } from '../../inventory/activities.ts';
import { describeOneCasePrograms } from './caseprograms.ts';
import { ScreenRecordError } from '../../compose/screenrecords.ts';

/** The longest screen light a timer holds, the firmware clamping its duration to sixteen bits. */
const LONGEST_SCREEN_LIGHT = 0xffff;

/** Each setting's name in a document, and the member of `OneChoices` the builders read it from. */
const ONE_SETTING_CHOICES = {
  GlowTime: 'screenLightSeconds',
  startupAssistant: 'startupAssistant',
  activityAssistant: 'activityAssistant',
  welcomeTour: 'welcomeTour',
  screenSounds: 'screenSounds',
  screenSensitivity: 'screenSensitivity',
  TwelveHourClock: 'twelveHourClock',
} as const satisfies Readonly<Record<string, keyof OneChoices>>;

/** The members of `OneChoices` the document's settings set. */
type OneSettingMember = (typeof ONE_SETTING_CHOICES)[keyof typeof ONE_SETTING_CHOICES];

/**
 * **Why a sensitivity of `value` is refused**, or undefined where it is taken: a whole number from 0, none sent, to 5,
 * Options' Very High, the one rule the change, the check and the build ask.
 */
function sensitivityRefusal(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= ONE_SENSITIVITY_LEVELS.length) return undefined;

  return `a screen sensitivity of ${String(value)} is none of 0, sent none, and 1 to ${ONE_SENSITIVITY_LEVELS.length}, Very Low to Very High`;
}

/**
 * **The value the start sends the touch panel for a sensitivity of `level`**, the low byte of Options' picker's
 * `3F F5vv` for that level, `ONE_SENSITIVITY_LEVELS`: Very Low 1 sends 8, Low 2 sends 12, Medium 3 sends 0, High 4 sends
 * 4 and Very High 5 sends 7; undefined for 0, which sends none.
 */
export function oneSensitivityOperand(level: number): number | undefined {
  const entry = level >= 1 ? ONE_SENSITIVITY_LEVELS[level - 1] : undefined;
  return entry === undefined ? undefined : entry[1] & 0xff;
}

/**
 * **The name a person knows each sensitivity by**: 0, none sent, as the panel keeping the level it holds, which is what
 * a start that sends none leaves it at, and 1 to 5 by the names Options' picker gives its five levels,
 * `ONE_SENSITIVITY_LEVELS`, so the names an interface shows are the ones the remote shows,
 * `reference/remotes/harmony-one/display.md` and `features.md`, "Settings, and where each lives".
 */
const SENSITIVITY_NAMES = [
  { value: 0, name: 'As the remote holds it' },
  ...ONE_SENSITIVITY_LEVELS.map((level, index) => ({ value: index + 1, name: level[0] })),
];

/**
 * **The clock's two forms by what they show**, since on and off would not say which is which: true a clock of 12
 * hours, false one of 24, `reference/remotes/harmony-one/features.md`, "12 or 24 hours".
 */
const CLOCK_NAMES = [
  { value: true, name: '12 hour' },
  { value: false, name: '24 hour' },
];

/**
 * **The screens' background as a colour of the person's choice**, the setting's name in a document, Logitech's name for
 * the same choice on a Harmony Touch: a colour, `#rrggbb`, with no row of its own, since unstated the build draws
 * Logitech's black, `OneChoices.background`.
 */
const BACKGROUND_COLOUR = 'BackgroundColour';

/**
 * **Why the screens' background does not take `value`**, or undefined where it does: a value that is no `#rrggbb`, and a
 * colour too light for the white text the One's screens draw on their background, their body, their buttons' words and
 * the clock, at the contrast every screen family is judged at, `WHITE_TEXT_CONTRAST`.
 */
function backgroundRefusal(value: unknown): string | undefined {

  const contrast = typeof value === 'string' ? contrastWithWhite(value) : undefined;

  if (contrast === undefined) return `${BACKGROUND_COLOUR} takes a colour written #rrggbb`;
  if (contrast >= WHITE_TEXT_CONTRAST) return undefined;

  return `${BACKGROUND_COLOUR}: ${value as string} is too light for the white text a Harmony One draws on its `
    + `background, a contrast of ${contrast.toFixed(1)} to 1 where ${WHITE_TEXT_CONTRAST} to 1 is the least taken`;

}

/** The yes or no settings whose value on the build does not write yet, the module header: the tour. */
const ON_WAITS: readonly string[] = ['welcomeTour'];

/**
 * **The Harmony One's settings as its family states them**: the seven rows, each with the default the family's builders
 * use, `ONE_CHOICES`, so a document stating none builds as it did; the build's own judgement of a value,
 * `screenLightRefusal` for the light, `sensitivityRefusal` for the level and true or false for the five switches; the
 * value not built yet, the tour switched on; and the members of `OneChoices` they set, which a document never states
 * among its choices.
 *
 * **How each is shown**, `SettingShown`, every label and unit as `reference/remotes/harmony-one/features.md`,
 * "Settings, and where each lives", states the setting: the screen light in seconds, a light raised to 60 having stayed
 * lit about 60 seconds, `hardware.md`; the Assistant at start and after an activity starts, the tour, which Options
 * calls the Tutorial, and the screen sounds on or off; the sensitivity by the names of Options' five levels; and the clock as 12 or 24 hours.
 * Nothing of the seven is left unknown by the reference, so none says `notKnown`. **The screen's sounds**,
 * `screenSounds`, are set at every start, since the firmware keeps them in its data memory and nothing of them in flash,
 * `reference/remotes/harmony-one/features.md`: on, as Logitech's start list sets them, or off, a start as silent as
 * Options' row leaves the remote, `OneWiringSettings.screenSounds`. The name is the family's own, Logitech's service
 * offering the One no setting. **The screen's sensitivity**, `screenSensitivity`, is a level the start sends the touch
 * panel's device, 1 to 5 for Options' Very Low to Very High, or 0 for none, the default, as every compile of Logitech's
 * sends none and the panel keeps what it holds; a level stated is sent at every start, so one a person picks on the
 * remote lasts until the next start. **The clock's hours**, `TwelveHourClock`, Logitech's name for the same choice on a
 * Harmony Touch: true, the default, a twelve hour clock with AM and PM as every English compile of theirs, or false,
 * twenty four hours as their European compiles, the strip along the top and the Hour picker counting to 23 and no
 * Time of Day picker. A setup composed onto one of Logitech's compiles keeps that compile's clock.
 */
export const ONE_SETTINGS: FamilySettings = {
  rows: [
    {
      name: 'GlowTime',
      takes: {
        kind: 'whole number',
        min: 1,
        max: LONGEST_SCREEN_LIGHT,
      },
      default: ONE_CHOICES.screenLightSeconds,
      label: 'Screen light',
      unit: { kind: 'seconds' },
    },
    {
      name: 'startupAssistant',
      takes: {
        kind: 'yes or no',
        choices: [true, false],
      },
      default: ONE_CHOICES.startupAssistant,
      label: 'Remote Assistant at start',
      unit: { kind: 'on or off' },
    },
    {
      name: 'activityAssistant',
      takes: {
        kind: 'yes or no',
        choices: [true, false],
      },
      default: ONE_CHOICES.activityAssistant,
      label: 'Remote Assistant after an activity starts',
      unit: { kind: 'on or off' },
    },
    {
      name: 'welcomeTour',
      takes: {
        kind: 'yes or no',
        choices: [true, false],
      },
      default: ONE_CHOICES.welcomeTour,
      label: 'Welcome tour',
      unit: { kind: 'on or off' },
    },
    {
      name: 'screenSounds',
      takes: {
        kind: 'yes or no',
        choices: [true, false],
      },
      default: ONE_CHOICES.screenSounds,
      label: 'Screen sounds',
      unit: { kind: 'on or off' },
    },
    {
      name: 'screenSensitivity',
      takes: {
        kind: 'whole number',
        min: 0,
        max: ONE_SENSITIVITY_LEVELS.length,
      },
      default: ONE_CHOICES.screenSensitivity,
      label: 'Screen sensitivity',
      unit: {
        kind: 'named values',
        names: SENSITIVITY_NAMES,
      },
    },
    {
      name: 'TwelveHourClock',
      takes: {
        kind: 'yes or no',
        choices: [true, false],
      },
      default: ONE_CHOICES.twelveHourClock,
      label: 'Clock',
      unit: {
        kind: 'named values',
        names: CLOCK_NAMES,
      },
    },
  ],
  notBuilt: [],
  colours: [{ name: BACKGROUND_COLOUR, label: 'Background colour' }],
  refusedValue: (name, value) => {
    if (name === BACKGROUND_COLOUR) return backgroundRefusal(value);
    if (name === 'GlowTime') return screenLightRefusal(value);
    if (name === 'screenSensitivity') return sensitivityRefusal(value);
    return yesOrNoRefusal(name, value);
  },
  unbuiltValue: (name, value) => value === true && ON_WAITS.includes(name),
  settingChoices: [...Object.values(ONE_SETTING_CHOICES), 'background'],
};

/**
 * **The members of `OneChoices` a document's settings set**, each through the family's judgement, `statedSettings`,
 * refusing what the toolkit's check lists: the setting's value where the document states one and the family's default
 * where it does not.
 */
export function oneSettingChoices(
  recipe: Recipe,
  route: string,
  options: StatedSettingsOptions = {},
): Pick<OneChoices, OneSettingMember | 'background'> {

  const values = statedSettings(
    ONE_SETTINGS,
    recipe.model.name,
    recipe.settings,
    route,
    options,
  );

  const members = Object
    .entries(ONE_SETTING_CHOICES)
    .map(([name, member]) => [member, values[name]]);

  // Each row's value is of the kind its member holds, the row's `takes` says so and `statedSettings` judged it, which
  // the type system cannot follow through the table of names.
  const rows = Object.fromEntries(members) as Pick<OneChoices, OneSettingMember>;

  // The background colour is no row, so `statedSettings`, which judged it with the rest, answers none for it: the
  // document's colour where it states one, Logitech's black where it does not.
  const background = recipe.settings?.[BACKGROUND_COLOUR];

  return { ...rows, background: typeof background === 'string' ? background : ONE_CHOICES.background };

}

/**
 * **The settings a One's configuration holds**, by the names `ONE_SETTINGS` gives its rows, each read where the
 * configuration has it in the shape every compile read has it, and left out where it does not, so a takeover states
 * nothing it did not read, `Family.readSettings`:
 *
 * * `GlowTime`, the duration of the screen light pair's first timer, `oneScreenLightTimer`, which is the timer a build
 *   sets from the setting;
 * * `startupAssistant`, true where the start's ladder tests the Assistant's variable and the variable starts below
 *   the value hiding it, `oneStartupVariables`: false on a configuration with no ladder, as a build from a document with
 *   the setting off and one of Logitech's nineteen compiles are, and on one whose Assistant starts hidden, as a setup
 *   composed with the setting off is;
 * * `activityAssistant`, true where an activity's start reaches a ladder on the same variable, the one Options' row
 *   writes where no start ladder tests it, and the variable starts below the value hiding it, `oneActivitiesAsk`; left
 *   out where the configuration holds no activity, as four of the nineteen hold none;
 * * `welcomeTour`, whether the configuration keeps the tour's screens, `oneTourScreenModes`, left out where those
 *   screens do not read, as on one compile of the nineteen whose tour is not the shape the reader finds;
 * * `screenSounds`, whether the start opens the sound gate, and `screenSensitivity`, the level the start sends the touch
 *   panel, 0 where it sends none, both the wiring's reading, `describeOneWiring`, left out where the wiring does not
 *   read, and the level where the start sends a value no level of the picker sends.
 *
 * Read on the nineteen compiles of Logitech's for the One and on builds of ours.
 */
export function oneConfigurationSettings(c: Container): Readonly<Record<string, boolean | number>> {

  const out: Record<string, boolean | number> = {};

  const light = oneScreenLightTimer(c);
  const seconds = light === undefined ? undefined : timers(c)?.records[light]?.duration;
  if (seconds !== undefined) out['GlowTime'] = seconds;

  const assistant = oneStartupVariables(c).assistant;
  const first = assistant === undefined ? undefined : stateRecords(c)?.[assistant]?.first;
  out['startupAssistant'] = first !== undefined && first < ASSISTANT_HIDDEN;

  // The check after an activity starts, on the same variable, which Options' row writes where the welcome's ladder
  // does not test it: read where the configuration holds an activity, and left out where it holds none.
  const variable = assistant ?? oneAssistantToggle(c);
  const holdsActivity = activityBindings(c).length > 0;
  const asks = variable !== undefined && oneActivitiesAsk(c, variable) === true;
  const shown = variable === undefined ? undefined : stateRecords(c)?.[variable]?.first;
  if (holdsActivity) out['activityAssistant'] = asks && shown !== undefined && shown < ASSISTANT_HIDDEN;

  // The tour's screens are found by their look and words; a configuration whose screens do not read is not judged.
  try {
    out['welcomeTour'] = oneTourScreenModes(c).tour;
  } catch (error) {
    if (!(error instanceof ComposeError) && !(error instanceof WiringError)) throw error;
  }

  // The start's sounds and the level it sends are the wiring's, read with the rest of it; a level no picker sends is
  // not read as one.
  try {
    const wiring = describeOneWiring(takeApart(c)).settings;
    out['screenSounds'] = wiring.screenSounds;
    const sent = wiring.screenSensitivity;
    const level = sent === undefined ? 0 : ONE_SENSITIVITY_LEVELS.findIndex((one) => (one[1] & 0xff) === sent) + 1;
    if (level > 0 || sent === undefined) out['screenSensitivity'] = level;
  } catch (error) {
    if (!(error instanceof WiringError)) throw error;
  }

  // The clock's hours as Date and Time's Hour picker counts them; screens that do not read are not judged.
  try {
    out['TwelveHourClock'] = oneFixedClockHours(c) === 12;
  } catch (error) {
    if (!(error instanceof ComposeError)) throw error;
  }

  return out;

}

/**
 * The variable Options' "Turn Remote Assistant" row writes, its value map's, or undefined where the configuration holds
 * no such row or its value maps do not read as the One's.
 */
function oneAssistantToggle(c: Container): number | undefined {

  try {
    return describeOneCasePrograms(c, takeApart(c)).spec.assistant?.variable;
  } catch (error) {
    if (error instanceof ScreenRecordError) return undefined;
    throw error;
  }

}

/**
 * **A document's own choices as the family reads them**, without its settings: `oneChoices` over `ONE_CHOICES`, which
 * refuses a choice the family does not make and an icon it cannot draw, and before it each member the settings set,
 * refused in the words `oneChoices` refuses every name the family does not make with. The document's choices hold the
 * look and nothing the settings hold, and the setting's value would otherwise silently win over the one stated here.
 */
export function oneDocumentChoices(recipe: Recipe): OneChoices {

  const given = recipe.choices ?? {};
  for (const name of ONE_SETTINGS.settingChoices ?? []) {
    if (Object.hasOwn(given, name)) throw new ComposeError(`the Harmony One makes no choice called ${name}`);
  }

  return oneChoices(given);

}

/**
 * **Why the family refuses a document's choices**, in the words the build refuses them with, or undefined where it
 * takes them: `oneDocumentChoices` asked, the one reader the build reads them by, so the toolkit's check lists exactly
 * what the build refuses. `Family.choicesRefusal`.
 */
export function oneChoicesRefusal(recipe: Recipe): string | undefined {
  return choicesRefusal(() => oneDocumentChoices(recipe));
}

/**
 * **What a One's builders compose a document with**: its own choices, `oneDocumentChoices`, with the three its settings
 * set, `oneSettingChoices`. What the build from a document starts from, and what `Family.readChoices` answers for
 * `composeSetup`, which composes onto a configuration of ours or one of Logitech's and so builds every value.
 */
export function oneRecipeChoices(
  recipe: Recipe,
  route: string,
  options: StatedSettingsOptions = {},
): OneChoices {

  return {
    ...oneDocumentChoices(recipe),
    ...oneSettingChoices(recipe, route, options),
  };

}
