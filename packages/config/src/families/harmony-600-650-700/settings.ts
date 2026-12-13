/**
 * **The Harmony 600, 650 and 700's own settings as a document states them**, `FamilySettings` in
 * `families/settings.ts`: the three MyHarmony offers these models, how long the screen stays lit, the tilt sensor and
 * the Remote Assistant, `reference/remotes/harmony-650/features.md`, "Settings MyHarmony offers". The kind of help is no
 * setting: a build of ours makes Smart help, questions about the devices the activity uses, the one kind every compile
 * of these models holds, `help.ts`. A document states them in `Recipe.settings`, as it states a Harmony Touch's, so
 * an application asks `settings` and `setSetting` of every model alike; `choices` keeps the family's other choices,
 * the look among them.
 *
 * **The names are Logitech's**, `GlowTime`, `TiltSensor` and `RemoteAssistant`, as MyHarmony names them: a name of
 * Logitech's where Logitech has one, as a Harmony Touch's settings are named by the rows of its Settings document. The
 * Harmony One's screen light is `GlowTime` too, being the same setting, `families/harmony-one/settings.ts`.
 *
 * **What the build does with them.** The family's builders read the wiring's settings, `WiringSettings`, out of the
 * choices, `FourSlotChoices.settings`, under their own names, `glowTime`, `tiltSensor` and `remoteAssistant`, beside
 * three that are not a person's to set and stay choices of ours: the Harmony 700's boot step, the restore of saved
 * delays and Help, which no MyHarmony setting names; the last two are built after the wiring,
 * `delayfixing.ts` and `help.ts`. So a build reads the document's choices, `fourSlotDocumentChoices`, and sets the
 * three from its settings, both in `fourSlotRecipeChoices`. A document never states them in `choices`: there each is a
 * member the choices' `settings` does not have, refused as any other it does not know, by the one reader the build and
 * the toolkit's check both ask, `fourSlotChoicesRefusal`.
 *
 * **The tour is neither a setting nor a choice.** The SDK offers the welcome tour on no remote, so every build leaves
 * it off, as on the Harmony One: the tour's start list marks it seen and goes quiet, and a configuration of ours holds
 * no tour screens, `emptyModes`. The shown form, `WiringSettings.tourShown`, is read off Logitech's compiles and never
 * chosen: the choices' `settings` has no such member, so a document stating it is refused, and an assembly onto one of
 * Logitech's compiles builds the skipped form whatever the compile held.
 *
 * **A glow time of 0 is taken and not checked.** The range is the timer's, sixteen bits from 0, `glowTimeRefusal`;
 * what the remote does with a screen lit for no seconds has not been seen on any of the three models. Not checked.
 *
 * **What is built.** `RemoteAssistant` switched on builds the Assistant, its screens, chains and gate, `assistant.ts`,
 * on every configuration of ours that holds a device; one of no device builds the off form, for the reason that
 * module's header gives. A setup assembled onto one of Logitech's compiles carries their Assistant.
 *
 * **The background colour**, `BackgroundColour`, is a fourth, a person's own and no setting of MyHarmony's, named as the
 * Harmony One's and the Harmony Touch's: the colour every screen of a device, an activity and the menus is drawn on in
 * place of the family's state colours, refused where white text does not read on it. On the Harmony 600 it is the one
 * look's colour, shown by the monochrome panel as a grey of its own, `backgroundChoices`.
 *
 * **Which architectures**: arch 14, the Harmony 600, 650 and 700, whose wiring is one catalogue, `wiring.ts`.
 */
import type { Recipe } from '../../recipe/recipe.ts';
import {
  choicesRefusal,
  statedSettings,
  yesOrNoRefusal,
  type FamilySettings,
} from '../settings.ts';
import {
  ChoiceError,
  FOUR_SLOT_CHOICES,
  fourSlotChoices,
  type FourSlotChoices,
  type FourSlotChoicesGiven,
} from './choices.ts';
import { glowTimeRefusal } from './wiring.ts';
import { ONE_LOOK_SKINS } from './backgrounds.ts';
import { backgroundStateColours } from './statelook.ts';
import { rgbTo565 } from '../../screens/png.ts';
import { ComposeError } from '../../support/refusal.ts';
import { WHITE_TEXT_CONTRAST, colourChannels, contrastWithWhite } from '../../support/colour.ts';

/** The longest glow time, a timer's duration being sixteen bits, `glowTimeRefusal`. */
const LONGEST_GLOW_TIME = 0xffff;

/**
 * **What the reference leaves open on one of the family's models**: the Harmony 665's own settings are not checked,
 * `reference/remotes/harmony-665/features.md`, "Not checked", where the 600's, the 650's and the 700's are. Said on every
 * row, since the rows are the family's and the same on all four models.
 */
const NOT_CHECKED_ON_THE_665 = 'The setting is not checked on the Harmony 665.';

/**
 * **The screens' background as a colour of the person's choice**, the setting's name in a document, as the Harmony One's
 * and the Harmony Touch's: a colour, `#rrggbb`, with no row of its own, since unstated the build draws the family's
 * state colours, `FourSlotChoices.stateColours`, or on the Harmony 600 its one grey, `oneLookColour`.
 */
const BACKGROUND_COLOUR = 'BackgroundColour';

/**
 * **Why the screens' background does not take `value`**, or undefined where it does: a value that is no `#rrggbb`, a
 * colour too light for the white letters these screens draw on their background, at the contrast every screen family
 * is judged at, `WHITE_TEXT_CONTRAST`, and a colour with no three near it that keep the states' looks apart,
 * `backgroundStateColours`, asked here so the check refuses what the build would.
 */
function backgroundRefusal(value: unknown): string | undefined {

  const contrast = typeof value === 'string' ? contrastWithWhite(value) : undefined;

  if (contrast === undefined) return `${BACKGROUND_COLOUR} takes a colour written #rrggbb`;
  if (contrast < WHITE_TEXT_CONTRAST) {
    return `${BACKGROUND_COLOUR}: ${value as string} is too light for the white text a Harmony 600, 650, 665 or 700 draws `
      + `on its background, a contrast of ${contrast.toFixed(1)} to 1 where ${WHITE_TEXT_CONTRAST} to 1 is the least taken`;
  }

  try {
    backgroundStateColours(rgbTo565(...(colourChannels(value) as [number, number, number])));
  } catch (error) {
    if (error instanceof ComposeError) return `${BACKGROUND_COLOUR}: ${error.message}`;
    throw error;
  }

  return undefined;

}

/** The family's defaults for the three, `FOUR_SLOT_CHOICES.settings`, so a document stating none builds as it did. */
const DEFAULTS = FOUR_SLOT_CHOICES.settings;

/**
 * **The Harmony 600, 650 and 700's settings as their family states them**: the three rows with the defaults the
 * family's builders use; the build's own judgement of a value, `glowTimeRefusal` for the light and true or false for
 * the other two; every value of each built; and no row named as not built, since MyHarmony offers these models these
 * three and no other, `reference/remotes/harmony-650/features.md`. No member of the family's choices is
 * named as one the settings set, since the three sit inside its `settings` rather than at the top, where
 * `fourSlotDocumentChoices` refuses them.
 *
 * **How each is shown**, `SettingShown`, every label and unit as the reference states the setting: the screen light in
 * seconds, the configuration's timer whose duration is how long the screen stays lit, written as 20 and as 10 and timed
 * on a Harmony 650, `reference/config-format/state.md` and `reference/remotes/harmony-650/display.md`; waking when
 * picked up and the Remote Assistant on or off, `reference/remotes/harmony-650/features.md`, "Settings MyHarmony
 * offers". **What the reference leaves open is said**, `notKnown`: a light of 0 seconds, the module header; the sensor
 * seen on the Harmony 650 alone, `reference/remotes/harmony-600/hardware.md` and the 700's; and every row on the
 * Harmony 665, whose own settings are not checked.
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
  ],
  notBuilt: [],
  colours: [
    {
      name: BACKGROUND_COLOUR,
      label: 'Background colour',
      notKnown: 'The Harmony 600\'s screen is monochrome and shows the colour as a grey of its own; which grey is not '
        + 'known. The Harmony 665 is not checked.',
    },
  ],
  refusedValue: (name, value) => {
    if (name === BACKGROUND_COLOUR) return backgroundRefusal(value);
    return name === 'GlowTime' ? glowTimeRefusal(value) : yesOrNoRefusal(name, value);
  },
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

  // The background's look too, which depends on how deep the document's subscreens nest, so the check refuses a colour
  // the build cannot keep three looks of, `backgroundChoices`, as the build does.
  return choicesRefusal(() => backgroundChoices(recipe, fourSlotDocumentChoices(recipe, defaults)));

}

/**
 * **What the family's builders compose a document with**: its own choices over `defaults`, `fourSlotDocumentChoices`,
 * with the three wiring settings its remote settings set, each through the family's judgement, `statedSettings`,
 * refusing what the toolkit's check lists. `route` names the build in a refusal. Every value of each setting is built,
 * so a setup assembled onto one of Logitech's compiles is judged as a build from a document is.
 */
export function fourSlotRecipeChoices(
  recipe: Recipe,
  defaults: FourSlotChoices,
  route: string,
): FourSlotChoices {

  const choices = fourSlotDocumentChoices(recipe, defaults);
  const values = statedSettings(
    FOUR_SLOT_SETTINGS,
    recipe.model.name,
    recipe.settings,
    route,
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
    ...backgroundChoices(recipe, choices),
    settings,
  };

}

/**
 * **The look a background of the person's choice gives**, over the choices it would otherwise be drawn in, or nothing
 * where the document states none: on a model drawn in one look, the Harmony 600, its one colour, `oneLookColour`, which
 * the monochrome panel shows as a grey of its own; on the others every state's colour, the person's colour and two a
 * step of blue from it, `backgroundStateColours`, kept off the firmware screens' fill, `iconBackground`. **The setting
 * wins over the colours the choices state**, which are the family's look until a person's setting replaces them, as
 * `FourSlotChoices.stateColours` says; a subscreen's own colour stays its own, `subscreenColours`. Judged before, by
 * `statedSettings`, so a value here is one the family takes.
 */
function backgroundChoices(recipe: Recipe, choices: FourSlotChoices): Partial<FourSlotChoices> {

  const stated = recipe.settings?.[BACKGROUND_COLOUR];
  const channels = colourChannels(stated);
  if (channels === undefined) return {};

  // A document that names its model without a skin gives both: the empty configuration of ours draws a model in one
  // look by its skin alone, and the assembly reads the choices again off the document with its skin stated, `asLaidOut`.
  const colour = rgbTo565(...channels);
  const skin = recipe.model.skin;
  if (skin !== undefined && ONE_LOOK_SKINS.has(skin)) return { oneLookColour: colour };

  const stateColours = backgroundStateColours(
    colour,
    [choices.iconBackground],
    subscreenDepth(recipe),
  );

  return {
    stateColours,
    ...(skin === undefined ? { oneLookColour: colour } : {}),
  };

}

/**
 * **How deep the document's subscreens nest**, 0 where it states none: a subscreen opened from a device's or an
 * activity's own screen is 1 deep, one opened from that 2, and so on, each opened by exactly one entry,
 * `RecipeSubscreen`. A subscreen with no colour of its own is drawn in a shade of the screen above, `subscreenShade`,
 * so this is how many shades of a state's colour a configuration of the document can hold.
 */
function subscreenDepth(recipe: Recipe): number {

  const owners = [...recipe.devices, ...recipe.activities];
  let deepest = 0;

  for (const owner of owners) {

    const subscreens = owner.subscreens ?? [];
    const opened = (items: readonly unknown[]): string[] => items.flatMap((item) => (
      typeof item === 'object' && item !== null && 'subscreen' in item ? [String(item.subscreen)] : []
    ));

    // Each level the subscreens the one above opens, until none is opened or every one has been met.
    let level = opened(owner.screen ?? []);
    const met = new Set<string>();
    for (let depth = 1; level.length > 0; depth += 1) {
      deepest = Math.max(deepest, depth);
      level.forEach((name) => met.add(name));
      level = subscreens
        .filter((one) => level.includes(one.name))
        .flatMap((one) => opened(one.screen))
        .filter((name) => !met.has(name));
    }

  }

  return deepest;

}
