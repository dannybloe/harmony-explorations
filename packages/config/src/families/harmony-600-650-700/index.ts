/**
 * The four slot family, plan 007: the Harmony 600, 650 and 700, whose screens are 128 by 128 with an
 * item in each corner. Its modules are `chrome.ts`, `menus.ts`, `devicescreen.ts`, `activityscreen.ts`
 * and `devicelist.ts`, its choices `choices.ts`, its wiring `wiring.ts` and mode 0 `modezero.ts`, and the
 * chain that builds a whole configuration from a setup, `assemble.ts`, which this index does not take, since
 * nothing the registry hands out runs it; this is the object the registry hands out.
 */
import type { Family } from '../family.ts';
import type { CatalogueSource } from '../../catalogue/catalogue.ts';
import type { Recipe } from '../../recipe/recipe.ts';
import { RECORD_SENDING_RANGES } from '../../shared/infrared.ts';
import { inTheDocumentsLanguage } from '../../shared/language.ts';
import { fourSlotLanguages } from './words.ts';
import {
  activityKeyRefusals,
  activityStepRefusals,
  commandSendingRefusals,
  alwaysSentInputRefusals,
  devicePowerRefusals,
  deviceTimingRefusals,
  screenFamilyRefusals,
  sequenceRefusals,
} from '../../shared/setup.ts';
import { FOUR_SLOT_ACTIVITY_KEYS } from './keypadrules.ts';
import { fourSlotActivityScreenItems, fourSlotDrawsName, fourSlotScreenItems } from './screenitems.ts';
import { HARD_KEYS } from './devicemode.ts';
import { composeFourSlotActivityRow, composeFourSlotActivityScreen } from './activityscreen.ts';
import { composeFourSlotDeviceScreen } from './devicescreen.ts';
import { composeActivityDeviceList } from './devicelist.ts';
import { fourSlotActivityMenu, fourSlotMenuMarkerWriter } from './chrome.ts';
import { FOUR_SLOT_CHOICES, OUR_FOUR_SLOT_CHOICES, type FourSlotChoices } from './choices.ts';
import { FOUR_SLOT_ACTIVITY_KEY_EDITOR } from './activitykeys.ts';
import { FOUR_SLOT_STATE_TABLES } from './statetables.ts';
import { FOUR_SLOT_FONTS } from './fonts.ts';
import { FOUR_SLOT_SENDING, FOUR_SLOT_SENDS, FOUR_SLOT_TIMING } from './sends.ts';
import { FOUR_SLOT_START, fourSlotActivityRewiring } from './start.ts';
import { checkWiring } from './wiring.ts';
import {
  fourSlotDrawing, fourSlotFromRecipe, fourSlotLetterJudgement, fourSlotNameRefusal, fourSlotScreenLabelJudgement, subscreenColourRefusals,
} from './fromrecipe.ts';
import { FOUR_SLOT_SETTINGS, fourSlotChoicesRefusal } from './settings.ts';
import { FOUR_SLOT_RECIPE_KEYS } from './recipekeys.ts';
import { FOUR_SLOT_MAPS } from './recipemaps.ts';

// The assembler, `assemble.ts`, and the screen records, backgrounds and comparison are the family's own modules
// and take what they need from its other modules, so the index passes nothing on: it is the object the registry
// hands out.

/**
 * The Harmony 600, 650, 665 and 700's firmware builds on which our record may be written, `Family.recordReadOn`: the
 * 600's and 650's 0.2, the 650's 0.4, the 665's 0.5 and the 700's 2.5 and 2.8, each image's section seeker called for
 * raw slots 3 to 17 and never 0 or 1, and its one routine that addresses the container's header from a constant called
 * by the seeker and by the validator alone, `tests/firmware/test_base_slot_0_unread.py`. Each regional twin, 73, 74
 * and 69, beside its model, since a Harmony 600 whose firmware reports 71 runs configurations stating 73; the 665 has
 * none in the model table.
 */
export const FOUR_SLOT_RECORD_READ_ON: Readonly<Record<number, readonly string[]>> = {
  71: ['0.2'],
  73: ['0.2'],
  72: ['0.2', '0.4'],
  74: ['0.2', '0.4'],
  66: ['2.5', '2.8'],
  69: ['2.5', '2.8'],
  75: ['0.5'],
};

export const FOUR_SLOT: Family<FourSlotChoices> = {
  kind: 'compiled',
  name: 'the Harmony 600, 650 and 700',
  traits: { screenItemsBeep: false },
  choices: FOUR_SLOT_CHOICES,
  screenItems: fourSlotScreenItems,
  drawsName: fourSlotDrawsName,
  activityScreenItems: fourSlotActivityScreenItems,
  activityKeyRules: FOUR_SLOT_ACTIVITY_KEYS,
  activityKeyEditor: FOUR_SLOT_ACTIVITY_KEY_EDITOR,
  stateTables: FOUR_SLOT_STATE_TABLES,
  fonts: FOUR_SLOT_FONTS,
  sends: FOUR_SLOT_SENDS,
  activityStart: FOUR_SLOT_START,
  activityRewiring: fourSlotActivityRewiring,
  // The family's catalogue over the shared engine, `wiring.ts`.
  wiring: { check: checkWiring },
  deviceModeKeys: HARD_KEYS,
  // A document's key choices, R31 and R32: an activity's through the shared composer, device mode's rebound in place.
  recipeKeys: FOUR_SLOT_RECIPE_KEYS,
  // An activity's own sequences, R37, on a screen entry and on a key, through the shared composer.
  buildsSequences: true,
  // An activity's extra commands and pauses, R30: built where `FOUR_SLOT_START.steps` puts them, and read where Logitech's
  // compile of a Harmony 650 keeps them.
  buildsActivitySteps: true,
  readsActivitySteps: true,
  // A device's own screen as a document states it, R35: its entries laid on its pages by the shared composer of a
  // catalogue device, and its pages drawn from them as any device's are.
  buildsDeviceScreens: true,
  // A subscreen of a device's or an activity's screen, R36: a mode of its own entered straight from its entry, as
  // Logitech's favourites page is, `fourSlotScreenCells`, and left straight from the key under the screen, which draws
  // `<` and the name of the screen above, `fourSlotWayBacks`.
  buildsSubscreens: true,
  // Each subscreen in a colour of its own, a shade of the screen above or its document's, R36.
  buildsSubscreenColours: true,
  // An activity's screen entry under a label of the person's own: the shared activity composer draws each row from
  // the label it is given.
  buildsActivityScreenLabels: true,
  // How one command is sent, R89: the values the shared composer of a device's records takes per command, which reach
  // every record built from the command, its own, its power step and its input step; a lead in on a command a sequence
  // sends is refused, since this family's sequences send a command's one block copy, `FOUR_SLOT_SENDS.sequenceRecords`.
  buildsSending: FOUR_SLOT_SENDING,
  // How far each of those values goes: the shared composer's own bounds, since it builds this family's records.
  sendingRanges: RECORD_SENDING_RANGES,
  buildsLearnedCodes: true,
  // A device's power and inputs as a document states them, R14 and R15: each member over the catalogue's, handed to
  // the shared composer of a catalogue device, which composes the power and input variables from them.
  buildsStatedPower: true,
  buildsStatedInputs: true,
  // A device's input sent every time, R95: every state an input sets written to be sent on every write, over the
  // catalogue's and the person's, `drivingSendingInputsEveryTime`.
  buildsAlwaysSentInput: true,
  // A device's delays and repeat count a person states, R16 and R17, where the family keeps each, `sends.ts`.
  buildsTiming: FOUR_SLOT_TIMING,
  // A device's power keys pointed at the long press version a configuration read off a remote holds, R14: its power
  // commands are on its device mode's screen, each key running a send of three lists, as on this family's compiles.
  longPressPowerKeys: true,
  // The places, the commands carried and the default maps, decision 43, derived by the functions the build runs.
  maps: FOUR_SLOT_MAPS,
  composeDeviceScreen: composeFourSlotDeviceScreen,
  activityMenu: fourSlotActivityMenu,
  menuMarkerWriter: fourSlotMenuMarkerWriter,
  composeActivityRow: composeFourSlotActivityRow,
  composeActivityScreen: composeFourSlotActivityScreen,
  activityDeviceList: (c, activity) => composeActivityDeviceList(c, activity).bytes,
  // The configuration a recipe describes, from nothing, plan 014.
  // In the document's language, which the family's words answer in, `shared/language.ts`.
  fromRecipe: inTheDocumentsLanguage(fourSlotFromRecipe),
  // Where our record is written, decision 48.
  recordReadOn: FOUR_SLOT_RECORD_READ_ON,
  nameRefusal: inTheDocumentsLanguage(fourSlotNameRefusal),
  buildRefusals: inTheDocumentsLanguage((recipe: Recipe, skin: number, catalogue: CatalogueSource | undefined) => [
    // The texts the screens draw counted by the catalogue the build composes from and this family's hard keys.
    ...screenFamilyRefusals(recipe, fourSlotDrawing(catalogue)),
    // Two letters of the texts the screens draw that every font draws alike, as `fourSlotFromRecipe` refuses them.
    ...fourSlotLetterJudgement(recipe, skin, catalogue),
    ...fourSlotScreenLabelJudgement(recipe, skin, catalogue),
    // A sequence's pause too long and a sequence too large for the action queue, as the build from a document refuses
    // them, `fourSlotFromRecipe`.
    ...sequenceRefusals(recipe, FOUR_SLOT_SENDS),
    // An activity's extra step pausing too long, and its steps too many for the action queue, as `fourSlotFromRecipe`
    // refuses them.
    ...activityStepRefusals(recipe, { sends: FOUR_SLOT_SENDS, activityStart: FOUR_SLOT_START }),
    // How a command is sent, a value the composer cannot build on the command's code or a lead in a sequence's copy
    // would not carry, as `fourSlotFromRecipe` refuses it.
    ...commandSendingRefusals(recipe, catalogue, { buildsSending: FOUR_SLOT_SENDING, sends: FOUR_SLOT_SENDS }),
    // A device's power the composer does not take, as `fourSlotFromRecipe` refuses it.
    // A device's delay or repeat count past what the family takes, as `fourSlotFromRecipe` refuses it.
    ...deviceTimingRefusals(recipe, catalogue, { buildsTiming: FOUR_SLOT_TIMING }),
    ...devicePowerRefusals(recipe, catalogue),
    // An input sent every time that cannot be, as `fourSlotFromRecipe` refuses it.
    ...alwaysSentInputRefusals(recipe, catalogue),
    // An activity key past the family's three, as the shared composer refuses it.
    ...activityKeyRefusals(recipe, FOUR_SLOT_ACTIVITY_KEY_EDITOR),
    // A subscreen's own colour white text does not read on, as `fourSlotFromRecipe` refuses it.
    ...subscreenColourRefusals(recipe),
  ]),
  // The document's choices judged by the reader the build reads them by, over the defaults of a build from a document,
  // so the check lists what the build refuses.
  choicesRefusal: (recipe) => fourSlotChoicesRefusal(recipe, OUR_FOUR_SLOT_CHOICES),
  // The remote's own settings a document states, R47: MyHarmony's three, the glow time, the tilt sensor and the Assistant.
  settings: FOUR_SLOT_SETTINGS,
  // The languages it has the remote's own words in, R94.
  languages: fourSlotLanguages,
};
