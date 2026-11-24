/**
 * The Harmony One built from a recipe, `Family.fromRecipe`, plan 014: the empty configuration of
 * `empty.ts` when the recipe holds no device and no activity, and otherwise the recipe composed onto that configuration
 * by `composeSetup`, the route `bin/empty-one.ts` has taken for every setup of ours the spare Harmony One ran.
 *
 * **Two empties, on purpose.** Our letters are blended into the colour under them as the look's last step. The empty
 * configuration that is the result is blended; the one a setup is composed onto is not, since the blending runs once,
 * last, over every text the composers add, `EmptyOneOptions.blend`.
 *
 * **The recipe's choices over `ONE_CHOICES`, with the members its settings set**, `oneRecipeChoices`, in both: the
 * empty configuration is built with them, and `composeSetup` reads them again through `Family.readChoices` for every
 * step it runs. The settings are judged here first, as the toolkit's check judges them, so a setting switched on that a
 * configuration of ours cannot hold, the welcome tour or the Remote Assistant, is not built rather than left out.
 */
import { withStatedSkin } from '../../assembly/frame.ts';
import { parse, type Container } from '../../container/gspm.ts';
import { recipeToBuild, type Recipe } from '../../recipe/recipe.ts';
import { asLaidOut, laidOutAs } from '../../shared/printing.ts';
import {
  activityStepRefusals,
  commandSendingRefusals,
  composeSetup,
  devicePowerRefusals,
  sequenceRefusals,
} from '../../shared/setup.ts';
import { ComposeError } from '../../support/refusal.ts';
import type { RecipeSources } from '../family.ts';
import { oneStartTitleRefusal } from './activityscreen.ts';
import { oneChoices } from './choices.ts';
import { oneDeviceNameRefusal } from './devicelists.ts';
import { buildEmptyOneConfiguration } from './empty.ts';
import { ONE_SENDING, ONE_SENDS } from './sends.ts';
import { oneRecipeChoices } from './settings.ts';
import { ONE_SKELETON_SKINS } from './skeleton.ts';
import { ONE_START } from './start.ts';

/**
 * The configuration `recipe` describes, stating `skin`. The European Harmony One, skin 59, is laid out as skin 54, the
 * one layout of ours, `ONE_SKELETON_SKINS`, and states 59: the same bytes but for that number.
 */
export function oneFromRecipe(recipe: Recipe, skin: number, sources: RecipeSources): Uint8Array {

  const laidOut = laidOutAs(skin, ONE_SKELETON_SKINS);
  const bytes = laidOutFromRecipe(recipe, laidOut, sources);

  return laidOut === skin ? bytes : withStatedSkin(bytes, skin);

}

/** `oneFromRecipe` for a skin the skeleton lays out. */
function laidOutFromRecipe(recipe: Recipe, skin: number, sources: RecipeSources): Uint8Array {
  // A field of version 2 this family's build does not read stops this route as every other, decision 43, and an
  // activity switched off or with no device is left out as every build leaves it out, decision 44, `recipeToBuild`.
  recipe = recipeToBuild(recipe, 'the Harmony One\'s fromRecipe', 'compiled');
  const choices = oneRecipeChoices(recipe, 'the Harmony One\'s fromRecipe');
  if (recipe.devices.length === 0 && recipe.activities.length === 0) {
    return buildEmptyOneConfiguration({ skin, builtAt: sources.builtAt, choices }).bytes;
  }
  // A sequence the composer would compose and its rails refuse, a pause too long or a sequence too large for the action
  // queue, in the words `check` lists it with, `sequenceRefusals`, by the model the queue's rail runs.
  const sequence = sequenceRefusals(recipe, ONE_SENDS)[0];
  if (sequence !== undefined) throw new ComposeError(sequence.message);
  // The same rails for an activity's extra steps, R30: a pause too long, and steps too many for the action queue once
  // the start or the leave list runs them.
  const steps = activityStepRefusals(recipe, { sends: ONE_SENDS, activityStart: ONE_START })[0];
  if (steps !== undefined) throw new ComposeError(steps.message);
  // A tuning of how a command is sent the composer cannot build, in the words `check` lists it with, R89.
  const sending = commandSendingRefusals(recipe, sources.archive, { buildsSending: ONE_SENDING, sends: ONE_SENDS })[0];
  if (sending !== undefined) throw new ComposeError(sending.message);
  // A device's power the composer does not take, a device switched neither on nor off among them, in the words `check`
  // lists it with.
  const power = devicePowerRefusals(recipe, sources.archive)[0];
  if (power !== undefined) throw new ComposeError(power.message);
  const donor = buildEmptyOneConfiguration({ skin, builtAt: sources.builtAt, blend: false, choices });
  // Handed to the composer as the printing it is laid out as, which the composer holds to the skins it was run on.
  return composeSetup(asLaidOut(recipe, skin), {
    donor: donor.bytes, builtAt: sources.builtAt, ...(sources.archive === undefined ? {} : { archive: sources.archive }),
  }).bytes;
}

/**
 * The configurations names are judged on, by skin and choices: the one a setup is composed onto, built once each,
 * since a check asks of every name and a configuration takes a while to build.
 */
const JUDGED_ON = new Map<string, Container>();

/** A moment for the configuration names are judged on: the stamp moves no glyph and no font. */
const JUDGED_AT = '2026-01-01T00:00:00';

/**
 * **Why a build of `recipe` refuses a name**, `Family.nameRefusal`: asked of the configuration the build composes onto,
 * `oneFromRecipe`'s, by the builders' own judgements, a device's name on a device list's row, `oneDeviceNameRefusal`,
 * and an activity's on its start up title, `oneStartTitleRefusal`.
 */
export function oneNameRefusal(recipe: Recipe, stated: number, owner: 'device' | 'activity', name: string): string | undefined {
  // Judged on the layout the build lays out, so the European One is judged on skin 54's.
  const skin = laidOutAs(stated, ONE_SKELETON_SKINS);
  const choices = oneChoices(recipe.choices ?? {});
  const key = `${skin} ${JSON.stringify(recipe.choices ?? {})}`;
  let c = JUDGED_ON.get(key);
  if (c === undefined) {
    c = parse(buildEmptyOneConfiguration({ skin, builtAt: JUDGED_AT, blend: false, choices }).bytes);
    JUDGED_ON.set(key, c);
  }

  // A letter no font of the configuration holds is refused by the speller, which throws where a width is judged: that
  // is the build's own refusal of the name, so it is the answer, and `check` lists it rather than throwing it, as the
  // Harmony 600, 650 and 700's judgement does. A name a Logitech compile draws with a letter outside ASCII, such as
  // an accented one, meets this, since our letters draw printable ASCII alone.
  try {
    return owner === 'device' ? oneDeviceNameRefusal(c, name) : oneStartTitleRefusal(c, name, choices);
  } catch (error) {
    if (error instanceof ComposeError) return error.message;
    throw error;
  }

}
