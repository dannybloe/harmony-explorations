/**
 * **The remote's own settings a family builds from a document**, R47: the data interface both kinds of family carry,
 * `Family.settings` and `DocumentFamily.settings`, so that which settings a model has, what each takes and what it is
 * when the document says nothing are asked the same way of every model. The lookup by model is `settingsOfModel` in
 * `registry.ts`; the toolkit's question `settings`, its change `setSetting` and its `check` all read it, and so do the
 * builds, through the one judgement here, `settingVerdict`.
 *
 * **What a family states, and why.** A setting is a row of the remote's own, such as how long its screen stays lit,
 * which a document states by the name the family gives it, `Recipe.settings`. So a family names **every row its build
 * writes**, with the kind of value it takes, the value the build writes when the document states none, and **how an
 * interface shows it**, a label, the unit its value counts in and what is not known of it, `SettingShown`; the **rows
 * the remote has that its build does not write yet**, each with the requirement it waits on, so a document naming one
 * is told "not built" rather than "no such setting"; **its own judgement of a value**, the one its build refuses with,
 * so the change, the check and the build never disagree about a value; where a row is written for some of its values
 * and not yet for others, **the requirement such a value waits on**, so that value is not built rather than refused;
 * and where the family's builders read a setting among their own choices, **which of those choices the settings set**,
 * so a document never states one there. Any other name is a setting the model does not have.
 *
 * **Which families state theirs**: the Harmony Touch's, `families/harmony-touch/settings.ts`; the Harmony One's,
 * `families/harmony-one/settings.ts`; and the Harmony 600, 650 and 700's, `families/harmony-600-650-700/settings.ts`.
 * **A family that states none** is one whose build reads no setting from a document: the Harmony 300 and 350's, whose
 * settings are not checked, and the Harmony 880 and 885's, which builds nothing from a document yet. For those the
 * question answers not built, R47, and a change writes the document as every change does, `check` listing the field as
 * one the model's build does not read.
 *
 * Generic: nothing here is true of one remote and not another.
 */
import type { RecipeSetting } from '../recipe/recipe.ts';
import { notBuilt } from '../support/contract.ts';
import { ComposeError } from '../support/refusal.ts';
import { ResourceError } from '../support/resources.ts';

/**
 * The kind of value a setting takes: yes or no, the two choices, a whole number from `min` to `max`, both ends
 * taken, any number in that range, or a colour. A document may state a yes or no row as true or false and a number
 * row as a number; how the family's build reads other forms of the same value, text among them, is the family's
 * `refusedValue`.
 */
export type SettingKind =
  | { readonly kind: 'yes or no'; readonly choices: readonly [true, false] }
  | { readonly kind: 'whole number'; readonly min: number; readonly max: number }
  | { readonly kind: 'number'; readonly min: number; readonly max: number }
  | { readonly kind: 'colour' };

/**
 * **What a setting's value counts in, or what each value means**, so an interface can show "20 seconds" where the
 * kind of value alone, a whole number from 0 to 65535, says nothing a person can use:
 *
 * * `seconds`: a time, the number of seconds;
 * * `percent`: a share of the most the remote gives, 100 the most and a lower value scaled in proportion;
 * * `on or off`: true is on, false is off, and the setting's label says what is switched;
 * * `named values`: each value the setting takes with the name a person knows it by, where on and off would not say
 *   which is which, a clock of 12 or 24 hours, or where a number stands for a level;
 * * `colour`: a colour written `#rrggbb`;
 * * `contrast ratio`: how much lighter one colour is than another, the first number of "4.5 to 1".
 *
 * Kept apart from `SettingKind`, which is what the change and the build judge a value by: the unit is what the value
 * means to a person, and two settings of one kind, a glow time in seconds and a sensitivity level, mean different
 * things.
 */
export type SettingUnit =
  | { readonly kind: 'seconds' }
  | { readonly kind: 'percent' }
  | { readonly kind: 'on or off' }
  | { readonly kind: 'named values'; readonly names: readonly { readonly value: boolean | number; readonly name: string }[] }
  | { readonly kind: 'colour' }
  | { readonly kind: 'contrast ratio' };

/**
 * **How an interface shows a setting**, stated by the family beside the setting itself, since only the family knows
 * what its remote does with the value: a short label in plain English, the unit, and what is not known about it.
 *
 * **`notKnown` is said rather than guessed.** Each label and unit rests on what the reference states of the setting;
 * where the reference leaves part of it open, what a value does on one of the family's models or at one end of its
 * range, the sentence says so, in plain words, and an application decides whether a person sees it.
 */
export interface SettingShown {
  readonly label: string;
  readonly unit: SettingUnit;
  readonly notKnown?: string;
}

/**
 * One setting a family's build writes: its name, the kind of value it takes, what the build writes unstated, and how
 * an interface shows it, `SettingShown`.
 */
export interface FamilySetting extends SettingShown {
  readonly name: string;
  readonly takes: SettingKind;
  readonly default: boolean | number;
}

/**
 * One setting that takes a colour, by name, with its label and what is not known about it: its unit is always a
 * colour, so the family states only the rest of `SettingShown`.
 */
export interface FamilyColour extends Omit<SettingShown, 'unit'> {
  readonly name: string;
}

/** What a family states about the settings a document may hold, the module header. */
export interface FamilySettings {
  /** Every setting the build writes, in the order it writes them, each with how an interface shows it. */
  readonly rows: readonly FamilySetting[];
  /**
   * The settings the remote has and the build does not write yet, by name, each with the requirement it waits on: a
   * document stating one is not built, where a name in neither list is a setting the model does not have.
   */
  readonly notBuilt: Readonly<Record<string, number>>;
  /**
   * **The settings that take a colour**, `#rrggbb`, each by name with its label, `FamilyColour`: each written only
   * where the document states it, with no default, since unstated the build draws what it draws on its own, a Harmony
   * Touch's background the picture of ours. Kept apart from `rows`, whose every row has a value when the document
   * states none. Absent where the family has none.
   */
  readonly colours?: readonly FamilyColour[];
  /**
   * **The settings that bound what another takes and are written nowhere**, each with the value taken where the
   * document states none: a Harmony Touch's least contrast its background colour must give white text, which the
   * colour is judged by and no document of the remote's holds. Absent where the family has none.
   */
  readonly limits?: readonly FamilySetting[];
  /**
   * Why the build refuses `value` for the row `name`, in the build's own words, or undefined where it takes it.
   * Asked only of a name in `rows`, `colours` or `limits`. `stated` is every setting the document states, `value`
   * among them, for a value judged by another: a colour by a limit the document states, and a limit by the colour
   * it would no longer take.
   */
  refusedValue(name: string, value: RecipeSetting, stated?: Readonly<Record<string, RecipeSetting>>): string | undefined;
  /**
   * The requirement a value of the row `name` waits on where the build writes the row but not yet that value, such as
   * a Remote Assistant switched on where every build leaves the Assistant out; undefined where the build writes the
   * value. Asked only of a value `refusedValue` takes. Absent where every value a row takes is built.
   */
  unbuiltValue?(name: string, value: RecipeSetting): number | undefined;
  /**
   * **The members of the family's own choices that its settings set**, by name, where its builders read a setting among
   * their choices: a document states the setting in `settings` and never these in `choices`, so `unstatedChoices` asks
   * for none of them and the family's reader of a document's choices refuses each as a choice the family does not make.
   * Absent where no setting is a top level member of the family's choices.
   */
  readonly settingChoices?: readonly string[];
}

/**
 * A value the family takes, as the kind of value it is: true or false for a yes or no row, the number for a number
 * row. Asked only of a value `refusedValue` takes, so a text a family reads, `"true"` or `"30"`, comes back as what it
 * means.
 */
export function settingValue(row: FamilySetting, value: RecipeSetting): boolean | number {
  if (row.takes.kind === 'yes or no') return value === true || value === 'true';
  return typeof value === 'number' ? value : Number(value);
}

/**
 * **A yes or no row's judgement where a build reads true or false and nothing else**, the compiled families' rule: a
 * text, a number or anything else is refused in these words, since a configuration holds the switch itself and no text
 * a firmware reads, as a Harmony Touch's Settings does.
 */
export function yesOrNoRefusal(name: string, value: RecipeSetting): string | undefined {
  return typeof value === 'boolean' ? undefined : `${name} takes true or false`;
}

/**
 * **What a family says of one setting a document states**, the one judgement the toolkit's `setSetting` and `check`
 * and every build that reads settings take, so none of them passes what another refuses: nothing where the build writes
 * the row and takes the value; `invalid` for a value the build refuses, in the build's own words, `refusedValue`; not
 * built, with the requirement and what waits, for a row the remote has and the build does not write yet, or for a value
 * of a row the build writes that it does not write yet, `unbuiltValue`; and not on this model for any other name,
 * naming the ones a document states. `stated` is every setting the document states with this one, which a colour and
 * a limit are judged with; the setting alone where not given.
 */
export type SettingVerdict =
  | { readonly reason: 'invalid' | 'not-on-this-model'; readonly message: string }
  | { readonly requirement: number; readonly what: string };

export function settingVerdict(
  family: FamilySettings,
  model: string,
  name: string,
  value: RecipeSetting,
  stated: Readonly<Record<string, RecipeSetting>> = { [name]: value },
): SettingVerdict | undefined {

  if (family.rows.some((one) => one.name === name)) {
    const why = family.refusedValue(name, value, stated);
    if (why !== undefined) {
      return {
        reason: 'invalid',
        message: why,
      };
    }

    // A value of a row the build writes, which it does not write yet: said with the value, since the row itself is.
    const waits = family.unbuiltValue?.(name, value);
    if (waits === undefined) return undefined;

    return {
      requirement: waits,
      what: `setting ${name} at ${JSON.stringify(value)}`,
    };
  }

  // A colour the build draws from, or a limit another setting is judged by: judged by the family's own words, with
  // the rest of what the document states, and taken where it has none.
  const colour = family.colours?.some((one) => one.name === name) === true;
  if (colour || family.limits?.some((one) => one.name === name) === true) {
    const why = family.refusedValue(name, value, stated);

    return why === undefined ? undefined : { reason: 'invalid', message: why };
  }

  // Own names only, so a name such as `constructor` is no setting the table inherits.
  if (Object.hasOwn(family.notBuilt, name)) {
    return {
      requirement: family.notBuilt[name]!,
      what: `setting ${name}`,
    };
  }

  const names = [
    ...family.rows.map((one) => one.name),
    ...(family.colours ?? []).map((one) => one.name),
    ...(family.limits ?? []).map((one) => one.name),
  ].join(', ');

  return {
    reason: 'not-on-this-model',
    message: `a ${model} has no setting ${name}: the settings a document states are ${names}`,
  };

}

/** What `statedSettings` is told about the route that builds. */
export interface StatedSettingsOptions {
  /**
   * Whether the route builds every value a row takes, so `unbuiltValue` is not asked: true for a setup composed onto
   * one of Logitech's compiles, which carries what a build from nothing does not make, the welcome tour or the Remote
   * Assistant, and keeps it where the setting says so. A build from a document leaves it out and is judged by it.
   */
  readonly everyValue?: boolean;
}

/**
 * **The settings a compiled family's build writes**, every row the family states, each with the document's value where
 * it states one and the family's default where it does not, each through the judgement every other reader takes,
 * `settingVerdict`. Refuses, before anything is built: a value the build refuses and a name the model does not have, as
 * `ComposeError`, the class an application catches from every family's build, in the words the check lists them with;
 * a row or a value not built yet, as `NotBuiltError`, `route` naming the build. So a build never writes a configuration
 * without a setting the document asked for, and never writes one the check would have said something of.
 */
export function statedSettings(
  family: FamilySettings,
  model: string,
  stated: Readonly<Record<string, RecipeSetting>> | undefined,
  route: string,
  options: StatedSettingsOptions = {},
): Record<string, boolean | number> {

  const { everyValue = false } = options;
  const given: Readonly<Record<string, RecipeSetting>> = stated ?? {};

  for (const [name, value] of Object.entries(given)) {
    const verdict = settingVerdict(
      family,
      model,
      name,
      value,
      given,
    );
    if (verdict === undefined) continue;

    if (!('requirement' in verdict)) throw new ComposeError(verdict.message);

    // A value of a row the route builds whole is passed; a row the build does not write at all never is.
    const ofValue = family.rows.some((one) => one.name === name);
    if (!(everyValue && ofValue)) notBuilt(`${route} for the ${model}'s ${verdict.what}`, verdict.requirement);
  }

  const out: Record<string, boolean | number> = {};
  for (const row of family.rows) {
    out[row.name] = Object.hasOwn(given, row.name)
      ? settingValue(row, given[row.name]!)
      : row.default;
  }

  return out;

}

/**
 * **Why a family's reader of a document's choices refuses them**, in the reader's own words, or undefined where it
 * takes them: `read` is the reader the family's build reads the choices by, asked here so the toolkit's check lists
 * exactly what the build refuses, `Family.choicesRefusal`. A reader that needs a resource the codec was not supplied,
 * the icon list a choice of icon is judged against, has judged every name before it and is taken: the check's
 * judgement of names, where the document holds a name, says that nothing drawn was judged, and a build without the
 * resource refuses on it anyway.
 */
export function choicesRefusal(read: () => unknown): string | undefined {
  try {
    read();
    return undefined;
  } catch (error) {
    if (error instanceof ResourceError) return undefined;
    if (!(error instanceof ComposeError)) throw error;
    return error.message;
  }
}
