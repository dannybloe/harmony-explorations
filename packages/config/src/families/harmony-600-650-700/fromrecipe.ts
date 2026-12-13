/**
 * The Harmony 600, 650 and 700 built from a recipe, `Family.fromRecipe`: the empty
 * configuration of `empty.ts` when the recipe holds no device and no activity, and otherwise the recipe assembled onto
 * that configuration by `assembleSetup`, the route the Harmony 600 and 700 setups of ours are built by.
 *
 * **The choices are the recipe's over `OUR_FOUR_SLOT_CHOICES`**, the defaults of a build from nothing: our letters,
 * our pictures and the state colours. `FOUR_SLOT_CHOICES` keeps Logitech's look for the assembly on one of their
 * compiles, which is not a route from nothing and not this one.
 *
 * **Two empties, on purpose**, as on the Harmony One: the empty configuration that is the result has its letters
 * blended when the choices say so, and the one a setup is assembled onto never has, since `assembleSetup` blends once,
 * last, over every text it adds, and refuses a donor that is blended already.
 */
import { withStatedSkin } from '../../assembly/frame.ts';
import { parse, type Container } from '../../container/gspm.ts';
import { recipeToBuild, type BuildRefusal, type Recipe } from '../../recipe/recipe.ts';
import type { RecipeSources } from '../family.ts';
import { activityKeyRefusals } from '../../shared/setup.ts';
import { JUDGED_AT, refuseBeforeComposing, screenJudge, screenRefusalSteps } from '../../shared/screenrefusals.ts';
import { FOUR_SLOT_START } from './start.ts';
import { FOUR_SLOT_ACTIVITY_KEY_EDITOR } from './activitykeys.ts';
import { ComposeError } from '../../shared/core.ts';
import { asLaidOut, laidOutAs } from '../../shared/printing.ts';
import { type DrawnTextSources, drawnLetters } from '../../shared/drawntexts.ts';
import type { CatalogueSource } from '../../catalogue/catalogue.ts';
import { activityRowLabel, fourSlotActivityLabelRefusal, fourSlotStartupRefusal } from './activityscreen.ts';
import { assembleSetup } from './assemble.ts';
import { FOUR_SLOT_CHOICES, fourSlotChoices, OUR_FOUR_SLOT_CHOICES, type FourSlotChoicesGiven } from './choices.ts';
import { FOUR_SLOT_SENDING, FOUR_SLOT_SENDS, FOUR_SLOT_TIMING } from './sends.ts';
import { fourSlotRecipeChoices } from './settings.ts';
import { inOurLook } from './chrome.ts';
import { HARD_KEYS } from './devicemode.ts';
import { deviceListLabel } from './devicescreen.ts';
import { buildEmptyFourSlotConfiguration } from './empty.ts';
import { fourSlotTemplate } from './menus.ts';
import { FOUR_SLOT_LAID_OUT_SKINS } from './skins.ts';
import { ourStateColours, subscreenColourRefusal, withStateLook } from './statelook.ts';
import { FOUR_SLOT_LANGUAGES } from './words.ts';
import { variableCountRefusals } from './variablecount.ts';

/**
 * The configuration `recipe` describes, stating `skin`. A printing the family's builders do not lay out themselves is
 * laid out as its regional twin's and states its own number, `FOUR_SLOT_LAID_OUT_SKINS`: the European 700's 69 builds
 * the 700's bytes with 69 in them, and the European 650's 74 the 650's.
 */
export function fourSlotFromRecipe(recipe: Recipe, skin: number, sources: RecipeSources): Uint8Array {

  const laidOut = laidOutAs(skin, FOUR_SLOT_LAID_OUT_SKINS);
  const bytes = laidOutFromRecipe(recipe, laidOut, sources);

  return laidOut === skin ? bytes : withStatedSkin(bytes, skin);

}

/** `fourSlotFromRecipe` for a skin the family lays out. */
function laidOutFromRecipe(recipe: Recipe, skin: number, sources: RecipeSources): Uint8Array {
  // A field of version 2 this family's build does not read stops this route as every other, and an
  // activity switched off or with no device is left out as every build leaves it out, `recipeToBuild`.
  const route = 'the Harmony 600, 650 and 700\'s fromRecipe';
  recipe = recipeToBuild(recipe, route, 'compiled');
  // The document's choices with the wiring settings its remote settings set, judged first as the toolkit's check judges
  // them, so a setting the family does not have is refused before anything is assembled. The Remote Assistant switched
  // on is built by the assembly; a document of no device builds the off form, `assistant.ts`.
  const choices = fourSlotRecipeChoices(recipe, OUR_FOUR_SLOT_CHOICES, route);
  if (recipe.devices.length === 0 && recipe.activities.length === 0) {
    // The language's own words, the off screen's title among them, are drawn by the empty configuration too, so its
    // font table spells their letters beyond ASCII, `drawnLetters`; none for English, which keeps its bytes.
    return buildEmptyFourSlotConfiguration({
      skin,
      builtAt: sources.builtAt,
      choices,
      letters: drawnLetters(recipe, fourSlotDrawing(sources.archive)),
    }).bytes;
  }
  // What the build refuses that only the person can settle, the names and drawn texts first, then the rails of what it
  // sends, and last the family's own, in the words and the order `check` lists it with, before anything is assembled,
  // `FOUR_SLOT_REFUSAL_STEPS`.
  refuseBeforeComposing(
    recipe,
    skin,
    sources.archive,
    FOUR_SLOT_REFUSAL_STEPS,
  );

  // The donor's font table spells the letters beyond ASCII of the texts the screens draw, so every composer finds them.
  const donor = buildEmptyFourSlotConfiguration({
    skin,
    builtAt: sources.builtAt,
    choices: { ...choices, blendLetters: false },
    letters: drawnLetters(recipe, fourSlotDrawing(sources.archive)),
  });
  // Handed to the assembly as the printing it is laid out as, which the assembly holds to the donor's skin.
  return assembleSetup(asLaidOut(recipe, skin), {
    donor: donor.bytes, builtAt: sources.builtAt, ...(sources.archive === undefined ? {} : { archive: sources.archive }),
    ...(sources.activityHelp === undefined ? {} : { activityHelp: sources.activityHelp }),
    ...(sources.delayFixing === undefined ? {} : { delayFixing: sources.delayFixing }),
    ...(sources.fixOffer === undefined ? {} : { fixOffer: sources.fixOffer }),
  }).bytes;
}

/**
 * **What this family's build draws a document's texts from**, `DrawnTextSources`: the catalogue it builds from, the
 * document's own definitions over an archive given, and the family's hard keys, which say which commands a device's
 * page shows. Asked by the build and by `Family.buildRefusals`, so the two count the same letters, `drawnLetters`.
 */
export function fourSlotDrawing(catalogue: CatalogueSource | undefined): DrawnTextSources {
  return { catalogue, hardKeys: HARD_KEYS, words: FOUR_SLOT_LANGUAGES };
}

/**
 * **A subscreen's own colour the family's screens do not draw**, `subscreenColourRefusal`: one too light for the white
 * text a subscreen's page draws on it. Part of `Family.buildRefusals`, and asked by `fourSlotFromRecipe` before anything
 * is assembled.
 */
export function subscreenColourRefusals(recipe: Recipe): BuildRefusal[] {

  const owners = [
    ...recipe.devices.map((device) => ({ owner: { device: device.name }, subscreens: device.subscreens ?? [] })),
    ...recipe.activities.map((activity) => ({ owner: { activity: activity.name }, subscreens: activity.subscreens ?? [] })),
  ];

  return owners.flatMap((one) => one.subscreens.flatMap((subscreen): BuildRefusal[] => {

    const why = subscreen.colour === undefined ? undefined : subscreenColourRefusal(subscreen.colour);
    const name = 'device' in one.owner ? `device ${one.owner.device}` : `activity ${one.owner.activity}`;

    return why === undefined ? [] : [{
      owner: { ...one.owner, subscreen: subscreen.name },
      code: 'not-on-this-model',
      message: `${name}'s subscreen ${subscreen.name}: ${why}`,
    }];

  }));

}

/**
 * **An activity opening on another screen than its commands with the Remote Assistant on**, which the family does not
 * build: the Assistant's chain enters the activity's working screen where the start would, and goes on to it from its
 * screen, `assistant.ts`, and no build of the two together has been worked out. One refusal per activity stating a screen
 * other than the working screen, "Commands", while the document's settings switch the Assistant on. Part of
 * `Family.buildRefusals`, and asked by `fourSlotFromRecipe` before anything is assembled.
 */
export function openingScreenRefusals(recipe: Recipe): BuildRefusal[] {

  if (recipe.settings?.['RemoteAssistant'] !== true) return [];

  return recipe.activities.flatMap((activity): BuildRefusal[] => (
    activity.opensOn === undefined || activity.opensOn === 'Commands' ? [] : [{
      owner: { activity: activity.name },
      code: 'not-built',
      message: `activity ${activity.name} opens on ${activity.opensOn} with the Remote Assistant on, which the `
        + `${recipe.model.name}'s build does not build yet`,
    }]
  ));

}

/** The configuration a document's names and labels are judged on, as each of the family's builders sees it. */
interface JudgedOn {
  /** In the device state's look, as the device screen's and the activity screen's builders draw on it. */
  readonly device: Container;
  /** As built, which an activity's start up title is judged on. */
  readonly activity: Container;
}

/**
 * **The Harmony 600, 650, 665 and 700's judgement of a document's drawn texts**, `screenJudge`, by what is the family's
 * own:
 *
 * * names, labels and letters are judged on the configuration a setup is assembled onto, `fourSlotFromRecipe`'s donor,
 *   on the layout the build lays out, so a printing laid out as its twin's is judged on its twin's, with the
 *   document's choices over `OUR_FOUR_SLOT_CHOICES` and the letters beyond ASCII of the texts its screens draw,
 *   unblended, as the donor is. The device screen's builder first gives a configuration of ours the device state's
 *   look, which an empty one does not hold until its first device, and judges on that; so the judgement takes the same
 *   step, or it asks a configuration no builder draws on. An activity's start up title is judged by the picture and
 *   the font alone, which the empty configuration holds as it is, `fourSlotStartupRefusal`;
 * * a device's name as its row on a device list, `deviceListLabel`; an activity's twice, as its activity menu row's
 *   label, `activityRowLabel`, in the device pages' label font where the page holds no label yet and in the font of
 *   the label already there otherwise, which is the same one unless that label needed another to be spelled, and as
 *   the title of its start up screen. A second title line with the letters of a row, its own or another activity's, is
 *   built, so the other activities' names do not enter the judgement. A letter no font holds is refused by the
 *   speller, which throws where a width is judged: that is the build's own refusal of the name, so it is the answer;
 * * an activity screen's entry as a row's label by the builder's own drawing, `fourSlotActivityLabelRefusal`, in the
 *   device state's look, since the label fonts and their inks are the same in either state's look. A label a device
 *   page cuts, and an activity's screen draws whole or on two lines and never cut, is one only the person can settle,
 *   by a shorter label or another command. **Two commands a device's page lays out or cuts to one label are no
 *   refusal**: the build runs the entry's own command, the document naming it, `composeSetupParts`;
 * * no judge of a device page's label beyond its letters: the page cuts a label too wide for its corner short with
 *   `..` rather than refusing it.
 */
const FOUR_SLOT_JUDGE = screenJudge<JudgedOn>({
  drawing: fourSlotDrawing,
  laidOut: FOUR_SLOT_LAID_OUT_SKINS,
  judgedOn: (recipe, skin, letters) => {

    const given = (recipe.choices ?? {}) as FourSlotChoicesGiven;
    const c = parse(buildEmptyFourSlotConfiguration({
      skin,
      builtAt: JUDGED_AT,
      choices: fourSlotChoices({ ...given, blendLetters: false }, OUR_FOUR_SLOT_CHOICES),
      letters,
    }).bytes);
    const device = inOurLook(c) ? withStateLook(c, ourStateColours(c).device ?? FOUR_SLOT_CHOICES.stateColours.device) : c;

    return { device, activity: c };

  },
  lettersOn: (judged) => judged.device,
  nameJudge: (judged, _recipe, owner, name) => {

    const template = fourSlotTemplate(judged.device, undefined);

    try {
      if (owner === 'device') {
        deviceListLabel(judged.device, template, name);
        return undefined;
      }
      activityRowLabel(judged.device, name, template.labelFont);
    } catch (error) {
      if (error instanceof ComposeError) return error.message;
      throw error;
    }

    return fourSlotStartupRefusal(judged.activity, name);

  },
  entryJudge: (judged, recipe) => fourSlotActivityLabelRefusal(
    judged.device,
    fourSlotChoices((recipe.choices ?? {}) as FourSlotChoicesGiven, OUR_FOUR_SLOT_CHOICES),
  ),
});

/**
 * **Why a build of `recipe` refuses a name**, `Family.nameRefusal`: the shared judgement, `ScreenJudge.nameRefusal`, by
 * the family's builders, `FOUR_SLOT_JUDGE`. **What is refused is a letter, never a width**: each place a name is drawn
 * cuts a name too wide for it short with `..`, and the build reports the cut. `fourSlotFromRecipe` asks it of every
 * name before anything is assembled, `drawnNameRefusal`.
 */
export const fourSlotNameRefusal = FOUR_SLOT_JUDGE.nameRefusal;

/**
 * **What the Harmony 600, 650, 665 and 700's build refuses before composing, in order**, `screenRefusalSteps`: the
 * shared steps over the family's judge, sends, start, sending and timing, and last its own, an activity key past its
 * three, a subscreen's own colour white text does not read on, an activity opening elsewhere with the Remote
 * Assistant on, and a setup needing more state variables than the remote names. The one list `fourSlotFromRecipe` stops at
 * the first of and the family's `Family.buildRefusals` lists whole for the check, so the two cannot take the steps in
 * different orders.
 */
export const FOUR_SLOT_REFUSAL_STEPS = screenRefusalSteps({
  judge: FOUR_SLOT_JUDGE,
  sends: FOUR_SLOT_SENDS,
  activityStart: FOUR_SLOT_START,
  buildsSending: FOUR_SLOT_SENDING,
  buildsTiming: FOUR_SLOT_TIMING,
  ownRefusals: [
    (document) => activityKeyRefusals(document, FOUR_SLOT_ACTIVITY_KEY_EDITOR),
    subscreenColourRefusals,
    openingScreenRefusals,
    // Last, since it builds: a setup needing more state variables than a write can name, `variablecount.ts`.
    variableCountRefusals,
  ],
});

/**
 * **The labels a device's own page or an activity's screen cannot draw**, `ScreenJudge.screenLabelRefusals`: a device
 * page's for a character our faces do not draw, and an activity's, one refusal per entry of its screen or of a
 * subscreen, owned by the screen it sits on. Part of `Family.buildRefusals`, and asked by `fourSlotFromRecipe` before
 * anything is assembled.
 */
export const fourSlotScreenLabelRefusals = FOUR_SLOT_JUDGE.screenLabelRefusals;

/** `fourSlotScreenLabelRefusals` as `check` asks for them, `ScreenJudge.screenLabelJudgement`. */
export const fourSlotScreenLabelJudgement = FOUR_SLOT_JUDGE.screenLabelJudgement;

/**
 * **The letters of a document a configuration of the family cannot read back**, `ScreenJudge.letterRefusals`. Part of
 * `Family.buildRefusals`, and asked by `fourSlotFromRecipe` before anything is assembled.
 */
export const fourSlotLetterRefusals = FOUR_SLOT_JUDGE.letterRefusals;

/** `fourSlotLetterRefusals` as `check` asks it: none where the codec was supplied nothing to draw with. */
export const fourSlotLetterJudgement = FOUR_SLOT_JUDGE.letterJudgement;
