/**
 * **The Harmony 600, 650 and 700's own settings as a document states them**, R47, `FamilySettings` in
 * `families/settings.ts`: the three MyHarmony offers these models, how long the screen stays lit, the tilt sensor and
 * the Remote Assistant, `reference/remotes/harmony-650/features.md`, "Settings MyHarmony offers", and the kind of help,
 * `FullHelp`, which MyHarmony does not offer them and Logitech's older software offers the Harmony One and 525,
 * Smart help or Full, `reference/architectures/harmony-600-650-700/compiler.md`, "An activity's Help". A document states
 * them in `Recipe.settings`, as it states a Harmony Touch's, so an application asks `settings` and `setSetting` of
 * every model alike, decision 43; `choices` keeps the family's other choices, the look among them.
 *
 * **The names are Logitech's**, `GlowTime`, `TiltSensor` and `RemoteAssistant`, as MyHarmony names them: a name of
 * Logitech's where Logitech has one, as a Harmony Touch's settings are named by the rows of its Settings document. The
 * Harmony One's screen light is `GlowTime` too, being the same setting, `families/harmony-one/settings.ts`.
 *
 * **What the build does with them.** The family's builders read the wiring's settings, `WiringSettings`, out of the
 * choices, `FourSlotChoices.settings`, under their own names, `glowTime`, `tiltSensor` and `remoteAssistant`, beside
 * four that are not a person's to set and stay choices of ours: the Harmony 700's boot step, the tour's form, the
 * restore of saved delays and Help, which no MyHarmony setting names and two of which wait on R44. So a build reads the
 * document's choices, `fourSlotDocumentChoices`, and sets the three from its settings, both in `fourSlotRecipeChoices`.
 * A document never states them in `choices`: there each is a member the choices' `settings` does not have, refused as
 * any other it does not know, by the one reader the build and the toolkit's check both ask, `fourSlotChoicesRefusal`.
 *
 * **Why the tour's form is no setting, where the Harmony One's tour is one.** The One's `welcomeTour` keeps or leaves
 * out sixteen screens and the Options items that reach them, findings sections 412 and 421, which a person sees on the
 * remote. The form here, `WiringSettings.tourShown`, only chooses whether the tour's start list enters the tour's first
 * screen or marks it seen and goes quiet, findings section 286, and a configuration of ours holds no tour screens to
 * enter, `emptyModes`; what decides between the two forms on Logitech's compiles is not known,
 * `reference/remotes/harmony-650/behaviour.md`. So it is a fact of how a configuration is put together and stays a
 * choice, and a tour a person could keep or leave out, as on the One, has nothing of ours to build it from.
 *
 * **A glow time of 0 is taken and not checked.** The range is the timer's, sixteen bits from 0, `glowTimeRefusal`;
 * what the remote does with a screen lit for no seconds has not been seen on any of the three models. Not checked.
 *
 * **What is built.** `RemoteAssistant` switched on builds the Assistant, its screens, chains and gate, `assistant.ts`,
 * on every configuration of ours that holds a device; one of no device builds the off form, for the reason that
 * module's header gives. Full help switched on waits on R51, which the toolkit and the build say rather than the
 * assembly failing on what it does not have. A setup assembled onto one of Logitech's compiles carries their
 * Assistant, which is why `everyValue` lets that route take every value.
 *
 * **Which architectures**: arch 14, the Harmony 600, 650 and 700, whose wiring is one catalogue, `wiring.ts`.
 */
import type { Recipe } from '../../recipe/recipe.ts';
import {
  choicesRefusal,
  statedSettings,
  yesOrNoRefusal,
  type FamilySettings,
  type StatedSettingsOptions,
} from '../settings.ts';
import {
  ChoiceError,
  FOUR_SLOT_CHOICES,
  fourSlotChoices,
  type FourSlotChoices,
  type FourSlotChoicesGiven,
} from './choices.ts';
import { glowTimeRefusal } from './wiring.ts';

/** The longest glow time, a timer's duration being sixteen bits, `glowTimeRefusal`. */
const LONGEST_GLOW_TIME = 0xffff;

/** The requirement a yes or no setting switched on waits on, the module header: Full help, R51. */
const ON_WAITS: Readonly<Record<string, number>> = {
  FullHelp: 51,
};

/**
 * The kind of help an activity's Help is, Logitech's Smart help where off: questions about the devices the activity
 * uses, the one kind every compile of these models holds, and the kind a build of ours makes. On, Full help, asking
 * about every device, waits on R51.
 */
const FULL_HELP_DEFAULT = false;

/**
 * **The two kinds of help by what each asks about**, since on and off would not say which is which: false Logitech's
 * Smart help, the devices the activity uses, true Full help, every device,
 * `reference/architectures/harmony-600-650-700/compiler.md`, "An activity's Help".
 */
const HELP_NAMES = [
  { value: false, name: 'Smart: the activity\'s devices' },
  { value: true, name: 'Full: every device' },
];

/**
 * **What the reference leaves open on one of the family's models**: the Harmony 665's own settings are not checked,
 * `reference/remotes/harmony-665/features.md`, "Not checked", where the 600's, the 650's and the 700's are. Said on every
 * row, since the rows are the family's and the same on all four models.
 */
const NOT_CHECKED_ON_THE_665 = 'The setting is not checked on the Harmony 665.';

/** The family's defaults for the three, `FOUR_SLOT_CHOICES.settings`, so a document stating none builds as it did. */
const DEFAULTS = FOUR_SLOT_CHOICES.settings;

/**
 * **The Harmony 600, 650 and 700's settings as their family states them**: the three rows with the defaults the
 * family's builders use, and the kind of help, Smart by default; the build's own judgement of a value, `glowTimeRefusal`
 * for the light and true or false for the other three; the value not built yet, Full help on; and
 * no row named as not built, since MyHarmony offers these models these three and no other,
 * `reference/remotes/harmony-650/features.md`, and the help a build makes is the Smart kind. No member of the family's choices is
 * named as one the settings set, since the three sit inside its `settings` rather than at the top, where
 * `fourSlotDocumentChoices` refuses them.
 *
 * **How each is shown**, `SettingShown`, every label and unit as the reference states the setting: the screen light in
 * seconds, the configuration's timer whose duration is how long the screen stays lit, written as 20 and as 10 and timed
 * on a Harmony 650, `reference/config-format/state.md` and `reference/remotes/harmony-650/display.md`; waking when
 * picked up and the Remote Assistant on or off, `reference/remotes/harmony-650/features.md`, "Settings MyHarmony
 * offers"; and the help by what it asks about. **What the reference leaves open is said**, `notKnown`: a light of 0
 * seconds, the module header; the sensor seen on the Harmony 650 alone, `reference/remotes/harmony-600/hardware.md` and
 * the 700's; what Full help shows; and every row on the Harmony 665, whose own settings are not checked.
 */
export const FOUR_SLOT_SETTINGS: FamilySettings = {
  rows: [
    {
      name: 'GlowTime',
      takes: {
        kind: 'whole number',
        min: 0,
        max: LONGEST_GLOW_TIME,
      },
      default: DEFAULTS.glowTime,
      label: 'Screen light',
      unit: { kind: 'seconds' },
      notKnown: `What the remote does with a light of 0 seconds is not known. ${NOT_CHECKED_ON_THE_665}`,
    },
    {
      name: 'TiltSensor',
      takes: {
        kind: 'yes or no',
        choices: [true, false],
      },
      default: DEFAULTS.tiltSensor,
      label: 'Wake when picked up',
      unit: { kind: 'on or off' },
      notKnown: 'Seen on the Harmony 650 only: on the 600 and 700 Logitech\'s manuals say the remote senses being picked '
        + 'up, and the Harmony 665 is not checked.',
    },
    {
      name: 'RemoteAssistant',
      takes: {
        kind: 'yes or no',
        choices: [true, false],
      },
      default: DEFAULTS.remoteAssistant,
      label: 'Remote Assistant',
      unit: { kind: 'on or off' },
      notKnown: NOT_CHECKED_ON_THE_665,
    },
    {
      name: 'FullHelp',
      takes: {
        kind: 'yes or no',
        choices: [true, false],
      },
      default: FULL_HELP_DEFAULT,
      label: 'Help',
      unit: {
        kind: 'named values',
        names: HELP_NAMES,
      },
      notKnown: `What Full help shows on these models is not known. ${NOT_CHECKED_ON_THE_665}`,
    },
  ],
  notBuilt: {},
  refusedValue: (name, value) => (name === 'GlowTime' ? glowTimeRefusal(value) : yesOrNoRefusal(name, value)),
  unbuiltValue: (name, value) => (value === true ? ON_WAITS[name] : undefined),
};

/** The members of the choices' `settings` the document's settings set, refused when the choices state one. */
const SET_BY_SETTINGS = ['glowTime', 'tiltSensor', 'remoteAssistant'] as const;

/**
 * **A document's own choices as the family reads them**, over `defaults`, without its settings: `fourSlotChoices`,
 * which refuses a choice the family does not make and a member a part of it does not have, and before it each of the
 * three the settings set stated in the choices' `settings`, refused in the words `fourSlotChoices` refuses every member
 * that `settings` does not have with. The choices hold the four wiring flags that are ours, and the setting's value
 * would otherwise silently win over the one stated here.
 */
export function fourSlotDocumentChoices(recipe: Recipe, defaults: FourSlotChoices): FourSlotChoices {

  // A document's choices are JSON the family has not read yet; `fourSlotChoices` refuses every name and member it does
  // not make, which is the reading the type stands for.
  const given = (recipe.choices ?? {}) as FourSlotChoicesGiven;
  for (const key of SET_BY_SETTINGS) {
    const stated = given.settings !== undefined && Object.hasOwn(given.settings, key);
    if (stated) throw new ChoiceError(`settings has no ${key}`);
  }

  return fourSlotChoices(given, defaults);

}

/**
 * **Why the family refuses a document's choices**, in the words the build refuses them with, or undefined where it
 * takes them: `fourSlotDocumentChoices` asked over the defaults of a build from a document, the one reader the build
 * reads them by, so the toolkit's check lists exactly what the build refuses. Which defaults does not change what is
 * refused, since `fourSlotChoices` judges the choices given alone. `Family.choicesRefusal`.
 */
export function fourSlotChoicesRefusal(recipe: Recipe, defaults: FourSlotChoices): string | undefined {
  return choicesRefusal(() => fourSlotDocumentChoices(recipe, defaults));
}

/**
 * **What the family's builders compose a document with**: its own choices over `defaults`, `fourSlotDocumentChoices`,
 * with the three wiring settings its remote settings set, each through the family's judgement, `statedSettings`,
 * refusing what the toolkit's check lists. `route` names the build in a refusal; `everyValue` is for a setup assembled
 * onto one of Logitech's compiles, which carries their Assistant.
 */
export function fourSlotRecipeChoices(
  recipe: Recipe,
  defaults: FourSlotChoices,
  route: string,
  options: StatedSettingsOptions = {},
): FourSlotChoices {

  const choices = fourSlotDocumentChoices(recipe, defaults);
  const values = statedSettings(
    FOUR_SLOT_SETTINGS,
    recipe.model.name,
    recipe.settings,
    route,
    options,
  );

  // Each row's value is of the kind its member holds, the row's `takes` says so and `statedSettings` judged it, which
  // the type system cannot follow through the record of values by name.
  const settings = {
    ...choices.settings,
    glowTime: values['GlowTime'] as number,
    tiltSensor: values['TiltSensor'] as boolean,
    remoteAssistant: values['RemoteAssistant'] as boolean,
  };

  return {
    ...choices,
    settings,
  };

}
