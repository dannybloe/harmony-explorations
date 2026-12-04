/**
 * The Harmony 600, 650 and 700 built from a recipe, `Family.fromRecipe`, plan 014: the empty
 * configuration of `empty.ts` when the recipe holds no device and no activity, and otherwise the recipe assembled onto
 * that configuration by `assembleSetup`, the route the Harmony 600 and 700 setups of ours were built by, findings
 * section 377 onwards.
 *
 * **The choices are the recipe's over `OUR_FOUR_SLOT_CHOICES`**, the defaults of a build from nothing: our letters,
 * our pictures and the state colours. `FOUR_SLOT_CHOICES` keeps Logitech's look for the assembly on one of their
 * compiles, which is not a route from nothing and not this one.
 *
 * **Two empties, on purpose**, as on the Harmony One: the empty configuration that is the result has its letters
 * blended when the choices say so, and the one a setup is assembled onto never has, since `assembleSetup` blends once,
 * last, over every text it adds, and refuses a donor that is blended already.
 */
import { languageSpoken } from '../../shared/language.ts';
import { withStatedSkin } from '../../assembly/frame.ts';
import { parse, type Container } from '../../container/gspm.ts';
import { activityEntryLabel, recipeToBuild, screenAndSubscreenEntries, type BuildRefusal, type Recipe } from '../../recipe/recipe.ts';
import type { RecipeSources } from '../family.ts';
import {
  activityKeyRefusals,
  activityStepRefusals,
  commandSendingRefusals,
  alwaysSentInputRefusals,
  devicePowerRefusals,
  deviceTimingRefusals,
  sequenceRefusals,
} from '../../shared/setup.ts';
import { FOUR_SLOT_START } from './start.ts';
import { FOUR_SLOT_ACTIVITY_KEY_EDITOR } from './activitykeys.ts';
import { ComposeError, drawnNameRefusal } from '../../shared/core.ts';
import { asLaidOut, laidOutAs } from '../../shared/printing.ts';
import { ResourceError } from '../../support/resources.ts';
import { unreadLettersRefusal } from '../../shared/spelling.ts';
import { type DrawnTextSources, devicePageLabelRefusals, drawnLetters, lettersRefusal } from '../../shared/drawntexts.ts';
import { undrawnCharactersRefusal } from '../../drawing/lettering.ts';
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
  // A field of version 2 this family's build does not read stops this route as every other, decision 43, and an
  // activity switched off or with no device is left out as every build leaves it out, decision 44, `recipeToBuild`.
  const route = 'the Harmony 600, 650 and 700\'s fromRecipe';
  recipe = recipeToBuild(recipe, route, 'compiled');
  // The document's choices with the wiring settings its remote settings set, judged first as the toolkit's check judges
  // them, so Full help switched on is not built rather than an assembly failing on what it does not have. The Remote
  // Assistant switched on is built by the assembly; a document of no device builds the off form, `assistant.ts`.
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
  // More letters beyond ASCII in the texts the screens draw than a configuration has codes for, in the words `check`
  // lists it with, before any name is judged on a configuration that could not spell them.
  const letters = lettersRefusal(recipe, fourSlotDrawing(sources.archive))[0]
    ?? fourSlotLetterRefusals(recipe, skin, sources.archive)[0];
  if (letters !== undefined) throw new ComposeError(letters.message);
  // A device's or an activity's name the build would refuse by drawing it, judged as `check` judges it,
  // `fourSlotNameRefusal`, before anything is assembled and in the words `check` lists it with.
  const name = drawnNameRefusal(recipe, (owner, named) => fourSlotNameRefusal(
    recipe,
    skin,
    owner,
    named,
    sources.archive,
  ));
  if (name !== undefined) throw new ComposeError(name);
  // A label a device's own page or an activity's screen cannot draw, in the words `check` lists it with.
  const label = fourSlotScreenLabelRefusals(recipe, skin, sources.archive)[0];
  if (label !== undefined) throw new ComposeError(label.message);
  // A sequence the assembly would compose and its rails refuse, a pause too long or a sequence too large for the action
  // queue, in the words `check` lists it with, `sequenceRefusals`, by the model the queue's rail runs.
  const sequence = sequenceRefusals(recipe, FOUR_SLOT_SENDS)[0];
  if (sequence !== undefined) throw new ComposeError(sequence.message);
  // The same rails for an activity's extra steps, R30: a pause too long, and steps too many for the action queue once
  // the start or the leave list runs them.
  const steps = activityStepRefusals(recipe, { sends: FOUR_SLOT_SENDS, activityStart: FOUR_SLOT_START })[0];
  if (steps !== undefined) throw new ComposeError(steps.message);
  // A tuning of how a command is sent the composer cannot build, or a lead in a sequence's copy would not carry, in
  // the words `check` lists it with, R89.
  const sending = commandSendingRefusals(recipe, sources.archive, { buildsSending: FOUR_SLOT_SENDING, sends: FOUR_SLOT_SENDS })[0];
  if (sending !== undefined) throw new ComposeError(sending.message);
  // A device's power the composer does not take, a device switched neither on nor off among them, in the words `check`
  // lists it with.
  // A device's delay or repeat count stated past what the family takes, in the words `check` lists it with, R16 and
  // R17: before its power, whose judgement reads the same delays.
  const timing = deviceTimingRefusals(recipe, sources.archive, { buildsTiming: FOUR_SLOT_TIMING })[0];
  if (timing !== undefined) throw new ComposeError(timing.message);
  const power = devicePowerRefusals(recipe, sources.archive)[0];
  if (power !== undefined) throw new ComposeError(power.message);
  // An input sent every time that cannot be, one reached by stepping or by holding a key, or a device's only input, in
  // the words `check` lists it with, R95.
  const always = alwaysSentInputRefusals(recipe, sources.archive)[0];
  if (always !== undefined) throw new ComposeError(always.message);
  // An activity key past the family's three, R29, in the words `check` lists it with.
  const key = activityKeyRefusals(recipe, FOUR_SLOT_ACTIVITY_KEY_EDITOR)[0];
  if (key !== undefined) throw new ComposeError(key.message);
  // A subscreen's own colour white text does not read on, R36, in the words `check` lists it with.
  const colour = subscreenColourRefusals(recipe)[0];
  if (colour !== undefined) throw new ComposeError(colour.message);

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
 *
 * @privateRemarks
 * R36.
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
 * The configurations names are judged on, by skin and choices: the one a setup is assembled onto, as each builder sees
 * it, built once each, since a check asks of every name and a configuration takes a while to build.
 */
const JUDGED_ON = new Map<string, { readonly device: Container; readonly activity: Container }>();

/** A moment for the configuration names are judged on: the stamp moves no glyph and no font. */
const JUDGED_AT = '2026-01-01T00:00:00';

/**
 * **Why a build of `recipe` refuses a name**, `Family.nameRefusal`: asked of the configuration the build assembles onto,
 * `fourSlotFromRecipe`'s, by the builders' own drawing, a device's name as its row on a device list, `deviceListLabel`,
 * and an activity's as its activity menu row's label, `activityRowLabel`, and on its start up screen,
 * `fourSlotStartupRefusal`, after a character our faces do not draw, `undrawnCharactersRefusal`, which needs no
 * configuration. **What is refused is a letter, never a width**: each of those places cuts a name too wide for it
 * short with `..`, and the build reports the cut, so the one refusal a drawing still makes is a letter no font of the
 * configuration spells. `catalogue` is what the build composes from, which says the letters the configuration is
 * judged on spells, `fourSlotDrawing`. `fourSlotFromRecipe` asks it of every name before anything is assembled,
 * `drawnNameRefusal`.
 *
 * @privateRemarks
 * Decision 54.
 */
export function fourSlotNameRefusal(
  recipe: Recipe,
  skin: number,
  owner: 'device' | 'activity',
  name: string,
  catalogue?: CatalogueSource,
): string | undefined {

  // A character our faces do not draw is refused whatever the configuration, so before any is asked for.
  const undrawn = undrawnCharactersRefusal(name);
  if (undrawn !== undefined) return undrawn;
  // A document refused for its letters, `lettersStand`, has no configuration to judge a name on.
  if (lettersStand(recipe, skin, catalogue)) return undefined;
  const on = judgedOn(recipe, skin, catalogue);
  const template = fourSlotTemplate(on.device, undefined);

  // A letter no font of the configuration holds is refused by the speller, which throws where a width is judged: that
  // is the build's own refusal of the name, so it is the answer, the same way the start up title's judgement answers.
  try {
    if (owner === 'device') {
      deviceListLabel(on.device, template, name);
      return undefined;
    }
    // An activity's name is drawn twice: as its activity menu row's label, in the device pages' label font where the
    // page holds no label yet and in the font of the label already there otherwise, which is the same one unless that
    // label needed another to be spelled; and as the title of its start up screen. A second title line with the
    // letters of a row, its own or another activity's, is built, so the other activities' names do not enter the
    // judgement.
    activityRowLabel(on.device, name, template.labelFont);
  } catch (error) {
    if (error instanceof ComposeError) return error.message;
    throw error;
  }

  return fourSlotStartupRefusal(on.activity, name);

}

/**
 * **The labels a device's own page or an activity's screen cannot draw**: a device page's, for a character our faces
 * do not draw, `devicePageLabelRefusals`, since a page cuts a label too wide for its corner short rather than refusing
 * it; and an activity's, one refusal per screen entry, in the words `fourSlotFromRecipe`
 * refuses with before anything is assembled, on the configuration a build assembles onto, in the device state's look its
 * corner labels are judged in, since the label fonts and their inks are the same in either state's look: each entry's label, and each sequence's name, drawn as a row's label by the builder's own drawing,
 * `fourSlotActivityLabelRefusal`, after a character our faces do not draw, `undrawnCharactersRefusal`, which is judged
 * also where the document is refused for its letters. An entry's label is the one the build draws, `activityEntryLabel`: a label of its own
 * where the entry states one, and otherwise the one its device's own screen draws the command under. A label a
 * device page cuts, and an activity's screen draws whole or on two lines and never cut, is one only the person can
 * settle, by a shorter label or another command. **Two commands a device's page lays out or cuts to one label are no
 * refusal**: the build runs the entry's own command, the document naming it, `composeSetupParts`.
 *
 * Part of `Family.buildRefusals`.
 *
 * @privateRemarks
 * R34; R37; R78.
 */
export function fourSlotScreenLabelRefusals(
  recipe: Recipe,
  skin: number,
  catalogue: CatalogueSource | undefined,
): BuildRefusal[] {

  // A device's own page cuts a label too wide for its corner short with `..`, so only its letters are judged there.
  const refused = devicePageLabelRefusals(recipe, fourSlotDrawing(catalogue));
  // Every entry of an activity's screen and of its subscreens, each drawn in a corner of a working screen's kind.
  const items = recipe.activities.flatMap((activity) => screenAndSubscreenEntries(activity).map((one) => ({ activity, item: one.item })));
  if (items.length === 0) return refused;

  // A character our faces do not draw is refused whatever the configuration; the row is judged only where the document
  // is not refused for its letters, `lettersStand`, as `fourSlotNameRefusal` judges no name there.
  const choices = fourSlotChoices((recipe.choices ?? {}) as FourSlotChoicesGiven, OUR_FOUR_SLOT_CHOICES);
  const row = lettersStand(recipe, skin, catalogue)
    ? undefined
    : fourSlotActivityLabelRefusal(judgedOn(recipe, skin, catalogue).device, choices);
  const judge = (label: string): string | undefined => undrawnCharactersRefusal(label) ?? row?.(label);

  for (const one of items) {
    const activity = one.activity.name;
    if ('subscreen' in one.item) {
      // An entry opening a subscreen is a row drawn by the subscreen's name, R36.
      const why = judge(one.item.subscreen);
      if (why !== undefined) {
        refused.push({
          owner: { activity },
          code: 'not-on-this-model',
          message: `activity ${activity}'s screen opens the subscreen ${one.item.subscreen}, whose name it cannot draw: ${why}`,
        });
      }
      continue;
    }
    if (!('device' in one.item)) {
      // A sequence is a row drawn by its name, whether written where it sits or one of the activity's own.
      const why = judge(one.item.sequence);
      if (why !== undefined) {
        refused.push({
          owner: { activity },
          code: 'not-on-this-model',
          message: `activity ${activity}'s screen shows the sequence ${one.item.sequence}, whose label it cannot draw: ${why}`,
        });
      }
      continue;
    }

    const { device, command } = one.item;
    const label = activityEntryLabel(recipe, one.item);
    const why = judge(label);
    if (why !== undefined) {
      refused.push({
        owner: { activity },
        code: 'not-on-this-model',
        message: label === command
          ? `activity ${activity}'s screen shows ${device}'s ${command}, whose label it cannot draw: ${why}`
          : `activity ${activity}'s screen shows ${device}'s ${command} as '${label}', which it cannot draw: ${why}`,
      });
    }
  }

  return refused;

}

/**
 * **The labels judged as `check` asks for them**, `fourSlotScreenLabelRefusals`, or one note at the document that none
 * was judged where the codec was supplied nothing to draw with: judging a label draws it, and the main entry loads
 * with no icon list and no font, `resources.ts`. The note stops nothing, as the names' note does not, and a build
 * asks `fourSlotScreenLabelRefusals` itself, which has every resource or refuses for want of one.
 */
export function fourSlotScreenLabelJudgement(
  recipe: Recipe,
  skin: number,
  catalogue: CatalogueSource | undefined,
): BuildRefusal[] {

  try {
    return fourSlotScreenLabelRefusals(recipe, skin, catalogue);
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
 * draws alike. None asked where those texts hold more letters than a configuration spells, `lettersRefusal`, which is
 * refused first. Part of `Family.buildRefusals`, and asked by `fourSlotFromRecipe` before anything is assembled.
 */
export function fourSlotLetterRefusals(
  recipe: Recipe,
  skin: number,
  catalogue: CatalogueSource | undefined,
): BuildRefusal[] {

  const drawing = fourSlotDrawing(catalogue);
  const letters = drawnLetters(recipe, drawing);

  if (letters.length === 0 || lettersRefusal(recipe, drawing).length > 0) return [];

  return unreadLettersRefusal(judgedOn(recipe, skin, catalogue).device, letters, recipe.model.name);

}

/** `fourSlotLetterRefusals` as `check` asks it: none where the codec was supplied nothing to draw with. */
export function fourSlotLetterJudgement(
  recipe: Recipe,
  skin: number,
  catalogue: CatalogueSource | undefined,
): BuildRefusal[] {
  try {
    return fourSlotLetterRefusals(recipe, skin, catalogue);
  } catch (error) {
    if (!(error instanceof ResourceError)) throw error;
    return [];
  }
}

/** Whether the document is refused for its letters, so no name or label of it is judged. */
function lettersStand(recipe: Recipe, skin: number, catalogue: CatalogueSource | undefined): boolean {
  return lettersRefusal(recipe, fourSlotDrawing(catalogue)).length > 0
    || fourSlotLetterRefusals(recipe, skin, catalogue).length > 0;
}

/** The configurations a recipe's names and labels are judged on, `JUDGED_ON`, built where not built yet. */
function judgedOn(
  recipe: Recipe,
  stated: number,
  catalogue: CatalogueSource | undefined,
): { readonly device: Container; readonly activity: Container } {
  // Judged on the layout the build lays out, so a printing laid out as its twin's is judged on its twin's.
  const skin = laidOutAs(stated, FOUR_SLOT_LAID_OUT_SKINS);
  const given = (recipe.choices ?? {}) as FourSlotChoicesGiven;
  // With the letters beyond ASCII of the texts the screens draw, as the build's donor spells them, `fourSlotFromRecipe`.
  const letters = drawnLetters(recipe, fourSlotDrawing(catalogue));
  // And in the language spoken, since the configuration draws the remote's own words in it, `shared/language.ts`.
  const key = `${skin} ${JSON.stringify(given)} ${letters.join('')} ${languageSpoken()}`;
  let judged = JUDGED_ON.get(key);
  if (judged === undefined) {
    const c = parse(buildEmptyFourSlotConfiguration({
      skin,
      builtAt: JUDGED_AT,
      choices: fourSlotChoices({ ...given, blendLetters: false }, OUR_FOUR_SLOT_CHOICES),
      letters,
    }).bytes);
    // The device screen's builder first gives a configuration of ours the device state's look, which an empty one does
    // not hold until its first device, and judges on that; so the judgement here takes the same step, or it asks a
    // configuration no builder draws on. An activity's start up title is judged by the picture and the font alone,
    // which the empty configuration holds as it is, `fourSlotStartupRefusal`.
    const device = inOurLook(c) ? withStateLook(c, ourStateColours(c).device ?? FOUR_SLOT_CHOICES.stateColours.device) : c;
    judged = { device, activity: c };
    JUDGED_ON.set(key, judged);
  }

  return judged;

}
