/**
 * **The Harmony One's own settings as a document states them**, R47, `FamilySettings` in `families/settings.ts`: how
 * long the screen stays lit, whether the Remote Assistant greets the remote at start, whether the configuration
 * keeps the welcome tour and the Assistant at all, and whether the remote starts with its screen's sounds on. A document states them in `Recipe.settings`, as it states a Harmony
 * Touch's, so an application asks `settings` and `setSetting` of every model alike, decision 43; `choices` keeps the
 * family's other choices, the look among them.
 *
 * **What the build does with them.** The family's builders compose with one object of choices, `OneChoices`, which
 * holds them as `screenLightSeconds`, `startupAssistant`, `welcomeTour` and `screenSounds`, because every builder from
 * the empty configuration to the composed look reads them there. So a build reads the document's choices,
 * `oneDocumentChoices`, and sets them from its settings, `oneSettingChoices`, both in `oneRecipeChoices`. A document never states them
 * in `choices`: there each is a choice the family does not make, refused as any other name it does not know, by the one
 * reader the build and the toolkit's check both ask, `oneChoicesRefusal`.
 *
 * **The names.** The screen light is `GlowTime`, Logitech's name for how long the screen of a Harmony 600, 650 or 700
 * stays lit, because it is the same setting: on both, how many seconds the screen stays lit is the duration of a timer
 * the configuration holds, findings sections 292 and 400, so an application shows one setting under one name across
 * those models. The range is each family's own: a One's light is refused at 0, which none of Logitech's compiles holds.
 * Logitech's service offers the One no setting at all, `reference/remotes/harmony-one/features.md`, so the other two
 * have no name of Logitech's and keep the family's own: the Assistant at start here is a step of the configuration's
 * start, and the tour a set of screens kept or left out, neither of which is the 600 family's `RemoteAssistant`, whose
 * off leaves the Assistant out of every place it is reached from. A Harmony Touch's `ScreenTimeout` is not the screen
 * light: it puts the whole remote to sleep, off USB power alone, and its lock screen takes half of it.
 *
 * **What is not built.** A build from a document starts from the empty configuration of ours, which holds no welcome
 * tour and no Remote Assistant, so either switched on is not built: the tour waits on R47, which names the tutorial,
 * and the Assistant on R50. A setup composed onto one of Logitech's compiles keeps theirs where the setting says so,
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
import { describeOneWiring } from './wiring.ts';

/** The longest screen light a timer holds, the firmware clamping its duration to sixteen bits. */
const LONGEST_SCREEN_LIGHT = 0xffff;

/** Each setting's name in a document, and the member of `OneChoices` the builders read it from. */
const ONE_SETTING_CHOICES = {
  GlowTime: 'screenLightSeconds',
  startupAssistant: 'startupAssistant',
  welcomeTour: 'welcomeTour',
  screenSounds: 'screenSounds',
} as const satisfies Readonly<Record<string, keyof OneChoices>>;

/** The members of `OneChoices` the document's settings set. */
type OneSettingMember = (typeof ONE_SETTING_CHOICES)[keyof typeof ONE_SETTING_CHOICES];

/** The requirement a yes or no setting switched on waits on, the module header: the Assistant R50, the tour R47. */
const ON_WAITS: Readonly<Record<string, number>> = {
  startupAssistant: 50,
  welcomeTour: 47,
};

/**
 * **The Harmony One's settings as its family states them**: the three rows, each with the default the family's builders
 * use, `ONE_CHOICES`, so a document stating none builds as it did; the build's own judgement of a value,
 * `screenLightRefusal` for the light and true or false for the other two; the values not built yet, either switch on;
 * and the members of `OneChoices` they set, which a document never states among its choices. **The screen's sounds**,
 * `screenSounds`, are set at every start, since the firmware keeps them in its data memory and nothing of them in flash,
 * `reference/remotes/harmony-one/features.md`: on, as Logitech's start list sets them, or off, a start as silent as
 * Options' row leaves the remote, `OneWiringSettings.screenSounds`. The name is the family's own, Logitech's service
 * offering the One no setting.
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
    },
    {
      name: 'startupAssistant',
      takes: {
        kind: 'yes or no',
        choices: [true, false],
      },
      default: ONE_CHOICES.startupAssistant,
    },
    {
      name: 'welcomeTour',
      takes: {
        kind: 'yes or no',
        choices: [true, false],
      },
      default: ONE_CHOICES.welcomeTour,
    },
    {
      name: 'screenSounds',
      takes: {
        kind: 'yes or no',
        choices: [true, false],
      },
      default: ONE_CHOICES.screenSounds,
    },
  ],
  notBuilt: {},
  refusedValue: (name, value) => (name === 'GlowTime' ? screenLightRefusal(value) : yesOrNoRefusal(name, value)),
  unbuiltValue: (name, value) => (value === true ? ON_WAITS[name] : undefined),
  settingChoices: Object.values(ONE_SETTING_CHOICES),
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
): Pick<OneChoices, OneSettingMember> {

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
  return Object.fromEntries(members) as Pick<OneChoices, OneSettingMember>;

}

/**
 * **The settings a One's configuration holds**, by the names `ONE_SETTINGS` gives its rows, each read where the
 * configuration has it in the shape every compile read has it, and left out where it does not, so a takeover states
 * nothing it did not read, `Family.readSettings`:
 *
 * * `GlowTime`, the duration of the screen light pair's first timer, `oneScreenLightTimer`, which is the timer a build
 *   sets from the setting;
 * * `startupAssistant`, true where the start's ladder tests the Assistant's variable and the variable starts below
 *   the value hiding it, `oneStartupVariables`: false on a configuration with no ladder, as every build from a
 *   document and one of Logitech's nineteen compiles are, and on one whose Assistant starts hidden, as a setup composed
 *   with the setting off is;
 * * `welcomeTour`, whether the configuration keeps the tour's screens, `oneTourScreenModes`, left out where those
 *   screens do not read, as on one compile of the nineteen whose tour is not the shape the reader finds;
 * * `screenSounds`, whether the start opens the sound gate, the wiring's reading, `describeOneWiring`, left out where the
 *   wiring does not read.
 *
 * Read on the nineteen compiles of Logitech's for the One, findings section 405's population, and on builds of ours.
 */
export function oneConfigurationSettings(c: Container): Readonly<Record<string, boolean | number>> {

  const out: Record<string, boolean | number> = {};

  const light = oneScreenLightTimer(c);
  const seconds = light === undefined ? undefined : timers(c)?.records[light]?.duration;
  if (seconds !== undefined) out['GlowTime'] = seconds;

  const assistant = oneStartupVariables(c).assistant;
  const first = assistant === undefined ? undefined : stateRecords(c)?.[assistant]?.first;
  out['startupAssistant'] = first !== undefined && first < ASSISTANT_HIDDEN;

  // The tour's screens are found by their look and words; a configuration whose screens do not read is not judged.
  try {
    out['welcomeTour'] = oneTourScreenModes(c).tour;
  } catch (error) {
    if (!(error instanceof ComposeError) && !(error instanceof WiringError)) throw error;
  }

  // The start's sounds are the wiring's, read with the rest of it.
  try {
    out['screenSounds'] = describeOneWiring(takeApart(c)).settings.screenSounds;
  } catch (error) {
    if (!(error instanceof WiringError)) throw error;
  }

  return out;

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
