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
import { fontSets } from '../../screens/font.ts';
import { characterMap } from '../../screens/text.ts';
import { asLaidOut, laidOutAs } from '../../shared/printing.ts';
import { composeSetup } from '../../shared/setup.ts';
import {
  JUDGED_AT,
  refuseBeforeComposing,
  screenJudge,
  screenRefusalSteps,
  type LabelJudge,
} from '../../shared/screenrefusals.ts';
import { ComposeError } from '../../support/refusal.ts';
import type { RecipeSources } from '../family.ts';
import { oneStartTitleRefusal } from './activityscreen.ts';
import { oneChoices } from './choices.ts';
import { oneDeviceNameRefusal } from './devicelists.ts';
import { firstDevicePageFonts } from './devicepages.ts';
import { oneLabelLines, padFontOf } from './labels.ts';
import { buildEmptyOneConfiguration } from './empty.ts';
import { ONE_SENDING, ONE_SENDS, ONE_TIMING } from './sends.ts';
import { oneRecipeChoices } from './settings.ts';
import { type DrawnTextSources, drawnLetters } from '../../shared/drawntexts.ts';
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
  // What the build refuses that only the person can settle, the names and drawn texts first and then the rails of what
  // it sends, in the words and the order `check` lists it with, before anything is composed, `ONE_REFUSAL_STEPS`.
  refuseBeforeComposing(
    recipe,
    skin,
    sources.archive,
    ONE_REFUSAL_STEPS,
  );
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
 * **The Harmony One's judgement of a document's drawn texts**, `screenJudge`, by what is the One's own:
 *
 * * names, labels and letters are judged on the configuration a setup is composed onto, `oneFromRecipe`'s donor, laid
 *   out as the build lays it out, so the European One is judged on skin 54's, with the document's choices and the
 *   letters beyond ASCII of the texts its screens draw, unblended, as the donor is;
 * * a device's name by its row on a device list, `oneDeviceNameRefusal`, and an activity's by its start up title,
 *   `oneStartTitleRefusal`. A letter no font of the configuration holds is refused by the speller, which throws where a
 *   width is judged: that is the build's own refusal of the name, so it is the answer, and `check` lists it rather
 *   than throwing it;
 * * a label of an activity's screen and of a device's own page alike on a pad, `padJudge`, since the device pages draw
 *   their labels on the same pads, `composeOneDeviceScreen`.
 */
const ONE_JUDGE = screenJudge<Container>({
  drawing: oneDrawing,
  laidOut: ONE_SKELETON_SKINS,
  judgedOn: (recipe, skin, letters) => parse(buildEmptyOneConfiguration({
    skin,
    builtAt: JUDGED_AT,
    blend: false,
    choices: oneChoices(recipe.choices ?? {}),
    letters,
  }).bytes),
  lettersOn: (c) => c,
  nameJudge: (c, recipe, owner, name) => {

    const choices = oneChoices(recipe.choices ?? {});

    try {
      return owner === 'device' ? oneDeviceNameRefusal(c, name) : oneStartTitleRefusal(c, name, choices);
    } catch (error) {
      if (error instanceof ComposeError) return error.message;
      throw error;
    }

  },
  entryJudge: padJudge,
  devicePageJudge: padJudge,
});

/**
 * **Why a build of `recipe` refuses a name**, `Family.nameRefusal`: the shared judgement, `ScreenJudge.nameRefusal`,
 * by the One's builders, `ONE_JUDGE`. **A width is never what is refused**: a name too wide for a place is cut short
 * there with `..` and the build reports it, decision 54, so what a drawing still refuses is a letter no font of the
 * configuration spells, and on a device list's row a doubled space or hyphen. `oneFromRecipe` asks it of every name
 * before anything is composed, `drawnNameRefusal`.
 */
export const oneNameRefusal = ONE_JUDGE.nameRefusal;

/**
 * **What the Harmony One's build refuses before composing, in order**, `screenRefusalSteps`: the shared steps over the
 * One's judge, sends, start, sending and timing, and no refusal of its own. The one list `oneFromRecipe` stops at the
 * first of and the family's `Family.buildRefusals` lists whole for the check, so the two cannot take the steps in
 * different orders.
 */
export const ONE_REFUSAL_STEPS = screenRefusalSteps({
  judge: ONE_JUDGE,
  sends: ONE_SENDS,
  activityStart: ONE_START,
  buildsSending: ONE_SENDING,
  buildsTiming: ONE_TIMING,
});

/**
 * **Why a device's own page or an activity's screen cannot draw a label**, one refusal per label, in the words the build
 * refuses it with, `ScreenJudge.screenLabelRefusals`: an activity's screen's entries and its subscreens' laid out on a
 * pad as the working screen lays them out, `oneLabelLines`, and a device page's labels on the same pads. Part of
 * `Family.buildRefusals`, and asked by `oneFromRecipe` before anything is composed.
 *
 * @privateRemarks
 * R34; R37.
 */
export const oneScreenLabelRefusals = ONE_JUDGE.screenLabelRefusals;

/** `oneScreenLabelRefusals` as `check` asks for them, `ScreenJudge.screenLabelJudgement`. */
export const oneScreenLabelJudgement = ONE_JUDGE.screenLabelJudgement;

/**
 * **The letters of a document a configuration of the family cannot read back**, `ScreenJudge.letterRefusals`, which no
 * pair of our letters is on the Harmony One's faces. Part of `Family.buildRefusals`, and asked by `oneFromRecipe` first.
 */
export const oneLetterRefusals = ONE_JUDGE.letterRefusals;

/** `oneLetterRefusals` as `check` asks it: none where the codec was supplied nothing to draw with. */
export const oneLetterJudgement = ONE_JUDGE.letterJudgement;

/**
 * Why a pad of `c`, the configuration labels are judged on, cannot draw a label: laid out as the working screen lays it
 * out, `oneLabelLines`, in the font the device pages draw their pads in, which on the configuration a build composes
 * onto is the font its fixed screens draw their items in, `firstDevicePageFonts`; undefined where it can.
 */
function padJudge(c: Container): LabelJudge {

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
