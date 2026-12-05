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
import { languageSpoken } from '../../shared/language.ts';
import { withStatedSkin } from '../../assembly/frame.ts';
import { parse, type Container } from '../../container/gspm.ts';
import { activityEntryLabel, recipeToBuild, type BuildRefusal, type Recipe } from '../../recipe/recipe.ts';
import { fontSets } from '../../screens/font.ts';
import { characterMap } from '../../screens/text.ts';
import { asLaidOut, laidOutAs } from '../../shared/printing.ts';
import {
  activityStepRefusals,
  commandSendingRefusals,
  composeSetup,
  alwaysSentInputRefusals,
  devicePowerRefusals,
  deviceTimingRefusals,
  sequenceRefusals,
} from '../../shared/setup.ts';
import { ComposeError } from '../../support/refusal.ts';
import { ResourceError } from '../../support/resources.ts';
import type { RecipeSources } from '../family.ts';
import { oneStartTitleRefusal } from './activityscreen.ts';
import { oneChoices } from './choices.ts';
import { oneDeviceNameRefusal } from './devicelists.ts';
import { firstDevicePageFonts } from './devicepages.ts';
import { oneLabelLines, padFontOf } from './labels.ts';
import { buildEmptyOneConfiguration } from './empty.ts';
import { ONE_SENDING, ONE_SENDS, ONE_TIMING } from './sends.ts';
import { oneRecipeChoices } from './settings.ts';
import { unreadLettersRefusal } from '../../shared/spelling.ts';
import { type DrawnTextSources, devicePageLabelRefusals, drawnLetters, lettersRefusal } from '../../shared/drawntexts.ts';
import { drawnNameRefusal } from '../../shared/core.ts';
import { undrawnCharactersRefusal } from '../../drawing/lettering.ts';
import type { CatalogueSource } from '../../catalogue/catalogue.ts';
import { ONE_HARD_KEYS } from './devicekeys.ts';
import { ONE_SKELETON_SKINS } from './skeleton.ts';
import { ONE_START } from './start.ts';
import { ONE_LANGUAGES } from './words.ts';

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
    // The language's own words, the menu titles and the off screen among them, are drawn by the empty configuration
    // too, so its font table spells their letters beyond ASCII, `drawnLetters`; none for English, which keeps its bytes.
    return buildEmptyOneConfiguration({
      skin,
      builtAt: sources.builtAt,
      choices,
      letters: drawnLetters(recipe, oneDrawing(sources.archive)),
    }).bytes;
  }
  // More letters beyond ASCII in the texts the screens draw than a configuration has codes for, or two it draws alike,
  // in the words `check` lists them with.
  const letters = lettersRefusal(recipe, oneDrawing(sources.archive))[0]
    ?? oneLetterRefusals(recipe, skin, sources.archive)[0];
  if (letters !== undefined) throw new ComposeError(letters.message);
  // A device's or an activity's name the build would refuse by drawing it, judged as `check` judges it,
  // `oneNameRefusal`, before the composer meets it on whichever screen draws it first.
  const name = drawnNameRefusal(recipe, (owner, named) => oneNameRefusal(
    recipe,
    skin,
    owner,
    named,
    sources.archive,
  ));
  if (name !== undefined) throw new ComposeError(name);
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
  // A device's delay or repeat count stated past what the family takes, in the words `check` lists it with, R16 and
  // R17: before its power, whose judgement reads the same delays.
  const timing = deviceTimingRefusals(recipe, sources.archive, { buildsTiming: ONE_TIMING })[0];
  if (timing !== undefined) throw new ComposeError(timing.message);
  const power = devicePowerRefusals(recipe, sources.archive)[0];
  if (power !== undefined) throw new ComposeError(power.message);
  // An input sent every time that cannot be, one reached by stepping or by holding a key, or a device's only input, in
  // the words `check` lists it with, R95.
  const always = alwaysSentInputRefusals(recipe, sources.archive)[0];
  if (always !== undefined) throw new ComposeError(always.message);
  // A label a device's own page or an activity's screen cannot draw, in the words `check` lists it with.
  const label = oneScreenLabelRefusals(recipe, skin, sources.archive)[0];
  if (label !== undefined) throw new ComposeError(label.message);
  // The donor's font table spells the letters beyond ASCII of the texts the screens draw, so every composer finds them.
  const donor = buildEmptyOneConfiguration({
    skin,
    builtAt: sources.builtAt,
    blend: false,
    choices,
    letters: drawnLetters(recipe, oneDrawing(sources.archive)),
  });
  // Handed to the composer as the printing it is laid out as, which the composer holds to the skins it was run on.
  // Every activity's own help unless the sources leave it out, `RecipeSources.activityHelp` false, as the Harmony 600,
  // 650, 665 and 700's build reads the same field: since a build with it ran on a Harmony One, question for question
  // and code for code, `reference/architectures/harmony-one/compiler.md`, "An activity's help, built", R44. The
  // composer reads the option the other way round, building the help only where it is true, since it also composes
  // onto Logitech's compiles, which carry help of their own; so the default is decided here, where the donor is ours.
  return composeSetup(asLaidOut(recipe, skin), {
    donor: donor.bytes,
    builtAt: sources.builtAt,
    ...(sources.archive === undefined ? {} : { archive: sources.archive }),
    activityHelp: sources.activityHelp !== false,
  }).bytes;
}

/**
 * **What the Harmony One's build draws a document's texts from**, `DrawnTextSources`: the catalogue it builds from, the
 * document's own definitions over an archive given, and the One's hard keys, which say which commands a device's page
 * shows. Asked by the build and by `Family.buildRefusals`, so the two count the same letters, `drawnLetters`.
 */
export function oneDrawing(catalogue: CatalogueSource | undefined): DrawnTextSources {
  return { catalogue, hardKeys: ONE_HARD_KEYS, words: ONE_LANGUAGES };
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
 * and an activity's on its start up title, `oneStartTitleRefusal`, after a character our faces do not draw,
 * `undrawnCharactersRefusal`, which needs no configuration. **A width is never what is refused**: a name too wide for
 * a place is cut short there with `..` and the build reports it, decision 54, so what a drawing still refuses is a
 * letter no font of the configuration spells, and on a device list's row a doubled space or hyphen. `catalogue` is what the build composes from, which says the
 * letters the configuration is judged on spells, `oneDrawing`. `oneFromRecipe` asks it of every name before anything is
 * composed, `drawnNameRefusal`.
 */
export function oneNameRefusal(
  recipe: Recipe,
  stated: number,
  owner: 'device' | 'activity',
  name: string,
  catalogue?: CatalogueSource,
): string | undefined {

  // A character our faces do not draw is refused whatever the configuration, so before any is asked for.
  const undrawn = undrawnCharactersRefusal(name);
  if (undrawn !== undefined) return undrawn;
  // A document refused for its letters, `lettersStand`, has no configuration to judge a name on.
  if (lettersStand(recipe, stated, catalogue)) return undefined;
  const c = oneJudgedOn(recipe, stated, catalogue);
  const choices = oneChoices(recipe.choices ?? {});

  // A letter no font of the configuration holds is refused by the speller, which throws where a width is judged: that
  // is the build's own refusal of the name, so it is the answer, and `check` lists it rather than throwing it, as the
  // Harmony 600, 650 and 700's judgement does. A character our faces do not draw is refused above, in its own words.
  try {
    return owner === 'device' ? oneDeviceNameRefusal(c, name) : oneStartTitleRefusal(c, name, choices);
  } catch (error) {
    if (error instanceof ComposeError) return error.message;
    throw error;
  }

}

/**
 * The configuration a recipe's names and labels are judged on, `JUDGED_ON`, built where not built yet: the one the
 * build composes onto, on the layout the build lays out, so the European One is judged on skin 54's, and with the
 * letters beyond ASCII of the texts its screens draw, as the build's donor spells them, `oneFromRecipe`.
 */
function oneJudgedOn(recipe: Recipe, stated: number, catalogue: CatalogueSource | undefined): Container {

  const skin = laidOutAs(stated, ONE_SKELETON_SKINS);
  const choices = oneChoices(recipe.choices ?? {});
  const letters = drawnLetters(recipe, oneDrawing(catalogue));
  // And in the language spoken, since the configuration draws the remote's own words in it, `shared/language.ts`.
  const key = `${skin} ${JSON.stringify(recipe.choices ?? {})} ${letters.join('')} ${languageSpoken()}`;
  let c = JUDGED_ON.get(key);
  if (c === undefined) {
    c = parse(buildEmptyOneConfiguration({
      skin,
      builtAt: JUDGED_AT,
      blend: false,
      choices,
      letters,
    }).bytes);
    JUDGED_ON.set(key, c);
  }

  return c;

}

/**
 * **Why a device's own page or an activity's screen cannot draw a label**, one refusal per label, in the words the build
 * refuses it with. A device's page's labels are judged by `devicePageLabelRefusals`, for their letters and on a pad as
 * below, since the device pages draw their labels on the same pads. An activity's screen's entries: the label laid out on a pad as the working screen lays it out, `oneLabelLines`, in the font the device pages
 * draw their pads in, which on the configuration a build composes onto is the font its fixed screens draw their items
 * in, `firstDevicePageFonts`. An entry's label is the one the build draws, `activityEntryLabel`, and a sequence's row is
 * drawn by the sequence's name. A character our faces do not draw, `undrawnCharactersRefusal`, judged first and also
 * where the document is refused for its letters, and a label longer than a pad's lines are what it refuses.
 *
 * Part of `Family.buildRefusals`, and asked by `oneFromRecipe` before anything is composed.
 *
 * @privateRemarks
 * R34; R37.
 */
export function oneScreenLabelRefusals(
  recipe: Recipe,
  skin: number,
  catalogue: CatalogueSource | undefined,
): BuildRefusal[] {

  // The working screen's entries and each subscreen's, where the subscreen's entries are drawn on the same pads, R36.
  const items = recipe.activities.flatMap((activity) => [
    ...(activity.screen ?? []).map((item) => ({ activity, item, subscreen: undefined as string | undefined })),
    ...(activity.subscreens ?? []).flatMap((subscreen) => subscreen.screen.map((item) => ({ activity, item, subscreen: subscreen.name as string | undefined }))),
  ]);

  // A character our faces do not draw is refused whatever the configuration; the pad is judged where a label is drawn
  // on one and the document is not refused for its letters, `lettersStand`, as `oneNameRefusal` judges no name there.
  const pad = (items.length === 0 && recipe.devices.length === 0) || lettersStand(recipe, skin, catalogue)
    ? undefined
    : padJudge(oneJudgedOn(recipe, skin, catalogue));
  const judge = (label: string): string | undefined => undrawnCharactersRefusal(label) ?? pad?.(label);
  // A device's own page draws its labels on the same pads as an activity's screen, `composeOneDeviceScreen`.
  const refused = devicePageLabelRefusals(recipe, oneDrawing(catalogue), pad);

  for (const one of items) {
    const activity = one.activity.name;
    const screen = one.subscreen === undefined ? `activity ${activity}'s screen` : `activity ${activity}'s subscreen ${one.subscreen}`;
    const owner = one.subscreen === undefined ? { activity } : { activity, subscreen: one.subscreen };
    // An entry opening a subscreen is drawn with the subscreen's name on a pad.
    if ('subscreen' in one.item) {
      const why = judge(one.item.subscreen);
      if (why !== undefined) {
        refused.push({
          owner,
          code: 'not-on-this-model',
          message: `${screen} opens the subscreen ${one.item.subscreen}, whose name it cannot draw: ${why}`,
        });
      }
      continue;
    }
    if (!('device' in one.item)) {
      const why = judge(one.item.sequence);
      if (why !== undefined) {
        refused.push({
          owner,
          code: 'not-on-this-model',
          message: `${screen} shows the sequence ${one.item.sequence}, whose label it cannot draw: ${why}`,
        });
      }
      continue;
    }

    const { device, command } = one.item;
    const label = activityEntryLabel(recipe, one.item);
    const why = judge(label);
    if (why !== undefined) {
      refused.push({
        owner,
        code: 'not-on-this-model',
        message: label === command
          ? `${screen} shows ${device}'s ${command}, whose label it cannot draw: ${why}`
          : `${screen} shows ${device}'s ${command} as '${label}', which it cannot draw: ${why}`,
      });
    }
  }

  return refused;

}

/**
 * Why a pad of `c`, the configuration labels are judged on, cannot draw a label: laid out as the working screen lays it
 * out, `oneLabelLines`, in the font the device pages draw their pads in, `firstDevicePageFonts`; undefined where it can.
 */
function padJudge(c: Container): (label: string) => string | undefined {

  const map = characterMap(c);
  const font = padFontOf(c) ?? firstDevicePageFonts(c).row;
  const set = (fontSets(c) ?? [])[font];
  if (map === undefined || set === undefined) throw new ComposeError('the configuration a label is judged on draws no pad font');

  return (label) => {
    try {
      oneLabelLines(c, map, set, font, label, { x: 0, y: 0 });
      return undefined;
    } catch (error) {
      if (error instanceof ComposeError) return error.message;
      throw error;
    }
  };

}

/**
 * **The labels judged as `check` asks for them**, `oneScreenLabelRefusals`, or one note at the document that none was
 * judged where the codec was supplied nothing to draw with, as the Harmony 600, 650 and 700's judgement notes it: judging
 * a label draws it, and the main entry loads with no font.
 */
export function oneScreenLabelJudgement(
  recipe: Recipe,
  skin: number,
  catalogue: CatalogueSource | undefined,
): BuildRefusal[] {

  try {
    return oneScreenLabelRefusals(recipe, skin, catalogue);
  } catch (error) {
    if (!(error instanceof ResourceError)) throw error;

    return [{
      owner: 'document',
      code: 'names-not-judged',
      severity: 'note',
      message: `no screen entry's label was judged against what a ${recipe.model.name} draws, since ${error.message}`,
    }];
  }

}

/**
 * **The letters of a document a configuration of the family cannot read back**, `unreadLettersRefusal` on the
 * configuration names are judged on: two letters of the texts its screens draw, `drawnLetters`, that every font of it
 * draws alike, which no pair of our letters is on the Harmony One's faces. None asked where those texts hold more
 * letters than a configuration spells, `lettersRefusal`, which is refused first. Part of `Family.buildRefusals`, and
 * asked by `oneFromRecipe` first.
 */
export function oneLetterRefusals(
  recipe: Recipe,
  skin: number,
  catalogue: CatalogueSource | undefined,
): BuildRefusal[] {

  const drawing = oneDrawing(catalogue);
  const letters = drawnLetters(recipe, drawing);

  if (letters.length === 0 || lettersRefusal(recipe, drawing).length > 0) return [];

  return unreadLettersRefusal(oneJudgedOn(recipe, skin, catalogue), letters, recipe.model.name);

}

/** `oneLetterRefusals` as `check` asks it: none where the codec was supplied nothing to draw with. */
export function oneLetterJudgement(
  recipe: Recipe,
  skin: number,
  catalogue: CatalogueSource | undefined,
): BuildRefusal[] {
  try {
    return oneLetterRefusals(recipe, skin, catalogue);
  } catch (error) {
    if (!(error instanceof ResourceError)) throw error;
    return [];
  }
}

/** Whether the document is refused for its letters, so no name or label of it is judged. */
function lettersStand(recipe: Recipe, skin: number, catalogue: CatalogueSource | undefined): boolean {
  return lettersRefusal(recipe, oneDrawing(catalogue)).length > 0
    || oneLetterRefusals(recipe, skin, catalogue).length > 0;
}
