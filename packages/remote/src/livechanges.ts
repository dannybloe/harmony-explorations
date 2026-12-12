/**
 * **What a person changed on a running Harmony One, held against a document**, and taken into it where the person keeps
 * it: the screen's sounds, the touch panel's level and the Remote Assistant at start, the three settings of the One's
 * Options that a document also states, `reference/remotes/harmony-one/features.md`, "Settings, and where each lives".
 *
 * **A change on the remote is a value its configuration did not start it at.** The remote keeps what a person sets on
 * its Options in its data memory, read by `readOneLiveSettings`, and the configuration it holds says what each was at
 * its start, `oneConfigurationSettings`. Where the two differ the person changed it since, and where the document states
 * the same value as the remote there is nothing to offer. So a setting is found where it differs from both.
 *
 * * **The screen's sounds**: the start opens or closes the sound gate, so a gate the other way was set on Options.
 * * **The touch panel's level**: judged only where the configuration's start sends a level. A start that sends none
 *   leaves the panel at whatever it holds, Medium after a battery pull and anything after a warm start, so a level then
 *   says nothing of what a person did; and a document stating none takes the remote's level as it is, so it never
 *   differs.
 * * **The Remote Assistant at start**: read only where the configuration the remote holds has an Assistant, Logitech's
 *   compiles, `readOneLiveSettings`; every build of ours has none.
 *
 * **What becomes of each when the document is written**, `LiveSettingFound.afterWrite`. The sounds and a level the
 * document states are set by the start of the configuration written, at every start, warm or cold, so the document's
 * value is what the remote has afterwards and dropping a change needs nothing but the write. The Assistant's switch is
 * a state variable, seeded from the configuration only at a cold start: where the configuration written has an
 * Assistant, what it then shows turns on whether the restart that ends a write is warm or cold, which is not known,
 * `reference/remotes/harmony-one/behaviour.md`; where it has none, as every build of ours from a document, none greets
 * the remote, which is the document's off.
 *
 * **Keeping one** is the toolkit's own change of the setting, `recipe.setSetting`, so a value the document cannot take
 * is refused there and not here: `keepable` says beforehand which are taken, and the Assistant switched on is not,
 * since no build of ours writes it yet.
 *
 * **Which architectures**: arch 12, the Harmony One. The Harmony 600, 650, 665 and 700 keep what a person changes in a
 * settings store of their own, the saved delays a sync reports, `SavedDelaysReport`.
 */
import { NotBuiltError, recipe, type Recipe } from '@freeharmony-sdk/config';
import { oneConfigurationSettings, oneStartupVariables } from '@freeharmony-sdk/config/build';
import type { Container } from '@freeharmony-sdk/config/internal';

import type { OneLiveSettings } from './livesettings.ts';

/** The settings a person changes on a Harmony One's Options that a document states as well, by the document's names. */
export type LiveSettingName =
  | 'screenSounds'
  | 'screenSensitivity'
  | 'startupAssistant';

/** One setting a person changed on the remote that the document states otherwise. */
export interface LiveSettingFound {
  readonly setting: LiveSettingName;
  /** What the remote holds now: the sounds on or off, the level 1 to 5, the Assistant greeting it or not. */
  readonly onRemote: boolean | number;
  /** What the configuration the remote holds started it at. */
  readonly started: boolean | number;
  /** What the document states, or its family's default where it states none. */
  readonly inDocument: boolean | number;
  /**
   * What the remote has once the document is written: `document`, the document's value, set by the configuration's
   * start; `not known`, the Assistant's switch where the configuration written has an Assistant, kept or seeded
   * depending on whether the restart that ends the write is warm or cold.
   */
  readonly afterWrite: 'document' | 'not known';
  /** Whether the document takes the remote's value, `recipe.setSetting`; false for a value no build writes yet. */
  readonly keepable: boolean;
}

/** The value the document states for `setting`, or its family's default, as the toolkit answers it. */
function documentValue(document: Recipe, setting: LiveSettingName): boolean | number | undefined {

  const answer = recipe
    .settings(document)
    .find((one) => one.name === setting);
  const value = answer?.value;

  return typeof value === 'boolean' || typeof value === 'number' ? value : undefined;

}

/** Whether the toolkit takes `value` for `setting` into the document; a value it does not build yet is not taken. */
function takes(document: Recipe, setting: LiveSettingName, value: boolean | number): boolean {

  try {
    recipe.setSetting(document, setting, value);
  } catch (error) {
    if (error instanceof NotBuiltError) return false;
    throw error;
  }

  return true;

}

/**
 * **Every setting a person changed on the running remote that the document states otherwise**, in the order
 * `LiveSettingName` lists them: `live`, read off the remote by `readOneLiveSettings`; `held`, the configuration the
 * remote holds, which says what each started at; `document`, the document about to be written; `built`, the
 * configuration built from it, which says whether an Assistant is written. Empty where nothing differs.
 */
export function liveSettingsAgainst(
  live: OneLiveSettings,
  held: Container,
  document: Recipe,
  built: Container,
): LiveSettingFound[] {

  const started = oneConfigurationSettings(held);
  const found: LiveSettingFound[] = [];

  const add = (
    setting: LiveSettingName,
    onRemote: boolean | number | undefined,
    afterWrite: LiveSettingFound['afterWrite'],
  ): void => {

    const was = started[setting];
    const inDocument = documentValue(document, setting);

    // Nothing to judge where the remote's value, its start's or the document's is not known.
    if (onRemote === undefined || was === undefined || inDocument === undefined) return;

    // Not changed on the remote, or the document already states what the remote holds.
    if (onRemote === was || onRemote === inDocument) return;

    found.push({
      setting,
      onRemote,
      started: was,
      inDocument,
      afterWrite,
      keepable: takes(document, setting, onRemote),
    });

  };

  add('screenSounds', live.screenSounds, 'document');

  // A level is judged only against a start that sends one, and only where the document states one too: 0 is a start
  // that sends none, and a document stating none takes the remote's level as it is.
  const sentAtStart = started['screenSensitivity'];
  const statedLevel = documentValue(document, 'screenSensitivity');
  if (typeof sentAtStart === 'number' && sentAtStart > 0 && typeof statedLevel === 'number' && statedLevel > 0) {
    add('screenSensitivity', live.screenSensitivity, 'document');
  }

  // The Assistant's switch is seeded only at a cold start, so where the configuration written has one, what the remote
  // shows after the write is not known; where it has none, none greets the remote.
  const writesAnAssistant = oneStartupVariables(built).assistant !== undefined;
  add('startupAssistant', live.startupAssistant, writesAnAssistant ? 'not known' : 'document');

  return found;

}

/**
 * **The document with the remote's value of each setting in `keep`**, through `recipe.setSetting`, so a value the
 * document cannot take is refused by the toolkit, `NotBuiltError` for the Assistant switched on. A setting not in
 * `keep` is left as the document states it, and the write then puts the document's value on the remote.
 */
export function takeLiveSettings(document: Recipe, keep: readonly LiveSettingFound[]): Recipe {

  let taken = document;

  for (const one of keep) taken = recipe.setSetting(taken, one.setting, one.onRemote).document;

  return taken;

}

/** The words a person reads for each setting. */
const SETTING_WORDS: Readonly<Record<LiveSettingName, string>> = {
  screenSounds: 'the screen sounds',
  screenSensitivity: 'the screen sensitivity',
  startupAssistant: 'the Remote Assistant at start',
};

/** A value as a person reads it. */
function valueWords(setting: LiveSettingName, value: boolean | number): string {

  if (setting === 'screenSensitivity') return `level ${String(value)}`;

  return value === true ? 'on' : 'off';

}

/**
 * **What was found, in a sentence for a person**, or undefined where nothing was: each setting with what the remote
 * holds, what the document states and what the remote has once the document is written.
 */
export function liveSettingsWords(found: readonly LiveSettingFound[]): string | undefined {

  if (found.length === 0) return undefined;

  const said = found.map((one) => {

    const after = one.afterWrite === 'document'
      ? `writing the document sets it ${valueWords(one.setting, one.inDocument)}`
      : 'whether writing the document changes it is not known';

    return `${SETTING_WORDS[one.setting]} ${valueWords(one.setting, one.onRemote)} on the remote, set there since it `
      + `started, where the document has ${valueWords(one.setting, one.inDocument)}; ${after}`;

  });

  return said.join('; ');

}
