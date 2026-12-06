/**
 * The One family, plan 007: the Harmony One, whose screen is 176 by 220 under a touch panel. Its
 * modules are `menus.ts` and `screens.ts`, its choices `choices.ts`; this is the object the registry hands out.
 */
import type { Family } from '../family.ts';
import type { CatalogueSource } from '../../catalogue/catalogue.ts';
import type { Recipe } from '../../recipe/recipe.ts';
import { RECORD_SENDING_RANGES } from '../../shared/infrared.ts';
import { inTheDocumentsLanguage } from '../../shared/language.ts';
import { oneLanguages } from './words.ts';
import {
  activityStepRefusals,
  commandSendingRefusals,
  alwaysSentInputRefusals,
  devicePowerRefusals,
  deviceTimingRefusals,
  screenFamilyRefusals,
  sequenceRefusals,
} from '../../shared/setup.ts';
import { ONE_ACTIVITY_KEYS } from './keypadrules.ts';
import { oneActivityScreenItems, oneDrawsName, oneScreenItems } from './screenitems.ts';
import { composeOneActivityRow, composeOneActivityScreen, composeOneDeviceScreen } from './screens.ts';
import { ONE_CHOICES, type OneChoices } from './choices.ts';
import { ONE_SETTINGS, oneChoicesRefusal, oneConfigurationSettings, oneRecipeChoices } from './settings.ts';
import { ONE_HARD_KEYS } from './devicekeys.ts';
import { oneActivityMenu } from './activityscreen.ts';
import { letterOneDonor, oneDonorFaces, withOneLook } from './look.ts';
import { ONE_STATE_TABLES } from './statetables.ts';
import { ONE_FONTS } from './fonts.ts';
import { checkOneWiring } from './wiring.ts';
import { ONE_SENDING, ONE_SENDS, ONE_TIMING } from './sends.ts';
import { ONE_START } from './start.ts';
import { withOneComposedBuilders } from './builders.ts';
import { oneActivityRowName, withOneActivityMenuRow } from './activitymenu.ts';
import { withOneActivityDeviceList } from './devicelists.ts';
import { oneMenuMarkerWriter } from './menus.ts';
import { oneDrawing, oneFromRecipe, oneLetterJudgement, oneNameRefusal, oneScreenLabelJudgement } from './fromrecipe.ts';
import { ONE_RECIPE_KEYS } from './recipekeys.ts';
import { ONE_MAPS } from './recipemaps.ts';

/**
 * The Harmony One's firmware builds on which our record may be written, `Family.recordReadOn`: 3.4, the build whose
 * section seeker, `0x2BA76`, is called for raw slots 2 to 19 and never 0 or 1, and whose one routine that addresses
 * the container's header from a constant, `0x2BA2C`, is called by the seeker and by the validator alone. Skin 59, the
 * One EMEA, beside 54, since a Harmony One reporting 54 ran configurations stating 59.
 */
export const ONE_RECORD_READ_ON: Readonly<Record<number, readonly string[]>> = { 54: ['3.4'], 59: ['3.4'] };

export const ONE: Family<OneChoices> = {
  kind: 'compiled',
  name: 'the Harmony One',
  traits: { screenItemsBeep: true },
  choices: ONE_CHOICES,
  screenItems: oneScreenItems,
  drawsName: oneDrawsName,
  activityScreenItems: oneActivityScreenItems,
  activityKeyRules: ONE_ACTIVITY_KEYS,
  deviceModeKeys: ONE_HARD_KEYS,
  // A recipe's key choices, R31 and R32: an activity's through the shared composer, device mode's rebound in place.
  recipeKeys: ONE_RECIPE_KEYS,
  // An activity's own sequences, R37, on a screen entry and on a key, through the shared composer.
  buildsSequences: true,
  // An activity's extra commands and pauses, R30: built where `ONE_START.steps` puts them, and read where Logitech's
  // compile of a Harmony One keeps them.
  buildsActivitySteps: true,
  readsActivitySteps: true,
  // A device's own screen as a document states it, R35: its entries laid on its pages by the shared composer of a
  // catalogue device, and its pages drawn and rebuilt from them as any device's are.
  buildsDeviceScreens: true,
  // A subscreen of a device's or an activity's screen, R36: a mode of its own entered from a touch of its entry and left
  // from the left key below the screen, as Logitech's favourites page on the One is, `composeOneDeviceScreen` and
  // `buildOneActivityScreens`.
  buildsSubscreens: true,
  // An activity's screen entry under a label of the person's own: the shared activity composer draws each row from
  // the label it is given.
  buildsActivityScreenLabels: true,
  // What a screen entry shows and what stands behind it, decision 53: an icon or nothing in place of its text, and a
  // colour circle, drawn on the entry's pad by the look, `withScreenEntryLooks`, on device pages and working screens.
  buildsScreenIcons: true,
  buildsScreenCircles: true,
  // An activity's own icon, decision 49: drawn on its menu row and its start up screen in place of its type's,
  // `activityIconOf`.
  buildsActivityIcons: true,
  // How one command is sent, R89: the values the shared composer of a device's records takes per command, which reach
  // every record built from the command, its own, its power step and its input step; this family's sequences send the
  // record a command's key sends, `ONE_SENDS.sequenceRecords`, so a lead in reaches a sequence too.
  buildsSending: ONE_SENDING,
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
  buildsTiming: ONE_TIMING,
  // A device's power keys pointed at the long press version a configuration read off a remote holds, R14: its power
  // commands are on its device mode's screen, each key running a send and its quantity, as on this family's compiles.
  longPressPowerKeys: true,
  // The places, the commands carried and the default maps, decision 43, derived by the functions the build runs.
  maps: ONE_MAPS,
  stateTables: ONE_STATE_TABLES,
  fonts: ONE_FONTS,
  sends: ONE_SENDS,
  activityStart: ONE_START,
  wiring: { check: checkOneWiring },
  composeDeviceScreen: composeOneDeviceScreen,
  activityMenu: oneActivityMenu,
  // The Harmony One writes the marker outside its rows 2 to 9 times, section 329; the leftover entry's Devices key list
  // writes it 1 on all nineteen compiles, which names it on a configuration with no row, section 435.
  menuMarkerWriter: oneMenuMarkerWriter,
  // A row in our pictures, which the activity's type gives, the composed path's, is put on by building the whole menu
  // again, section 419; without a type the copying composer adds one to a menu of Logitech's in its look.
  // The row draws the name as the activity's screens draw it, cut short where they cut it, decision 54.
  composeActivityRow: (c, label, set, menu, marker, options) => {
    const drawn = oneActivityRowName(label, options.drawnName);
    return options.type === undefined
      ? composeOneActivityRow(c, drawn, set, menu, marker, options)
      : withOneActivityMenuRow(c, drawn, set, menu, marker, options);
  },
  composeActivityScreen: composeOneActivityScreen,
  // The Devices item opens a list of the activity's own, every device with those its start switches on first, as on
  // Logitech's compiles, findings section 424, rather than the idle list.
  activityDeviceList: withOneActivityDeviceList,
  composedLook: { letterDonor: letterOneDonor, look: withOneLook, donorOfOurs: oneDonorFaces },
  // The parts the donor carried that a builder of the family's makes from a description,
  // after the welcome tour and the Remote Assistant are left out unless chosen, section 421.
  composedBuilders: withOneComposedBuilders,
  composedSkins: new Set([54]),
  // The configuration a recipe describes, from nothing, plan 014.
  // In the document's language, which the family's words answer in, `shared/language.ts`.
  fromRecipe: inTheDocumentsLanguage(oneFromRecipe),
  // Where our record is written, decision 48.
  recordReadOn: ONE_RECORD_READ_ON,
  nameRefusal: inTheDocumentsLanguage(oneNameRefusal),
  buildRefusals: inTheDocumentsLanguage((recipe: Recipe, skin: number, catalogue: CatalogueSource | undefined) => [
    // The texts the screens draw counted by the catalogue the build composes from and the One's hard keys.
    ...screenFamilyRefusals(recipe, oneDrawing(catalogue)),
    // Two letters of the texts the screens draw that every font draws alike, as `oneFromRecipe` refuses them.
    ...oneLetterJudgement(recipe, skin, catalogue),
    // A screen entry's label the activity's screen cannot draw, as `oneFromRecipe` refuses it.
    ...oneScreenLabelJudgement(recipe, skin, catalogue),
    // A sequence's pause too long and a sequence too large for the action queue, as the build from a document refuses
    // them, `oneFromRecipe`.
    ...sequenceRefusals(recipe, ONE_SENDS),
    // An activity's extra step pausing too long, and its steps too many for the action queue, as `oneFromRecipe`
    // refuses them.
    ...activityStepRefusals(recipe, { sends: ONE_SENDS, activityStart: ONE_START }),
    // How a command is sent, a value the composer cannot build on the command's code, as `oneFromRecipe` refuses it.
    ...commandSendingRefusals(recipe, catalogue, { buildsSending: ONE_SENDING, sends: ONE_SENDS }),
    // A device's power the composer does not take, as `oneFromRecipe` refuses it.
    // A device's delay or repeat count past what the family takes, as `oneFromRecipe` refuses it.
    ...deviceTimingRefusals(recipe, catalogue, { buildsTiming: ONE_TIMING }),
    ...devicePowerRefusals(recipe, catalogue),
    // An input sent every time that cannot be, as `oneFromRecipe` refuses it.
    ...alwaysSentInputRefusals(recipe, catalogue),
  ]),
  // The document's choices with the members its settings set. Composing keeps every value a setting takes, since a
  // donor of Logitech's carries the tour and the Assistant; the build from a document judges first, `oneFromRecipe`.
  readChoices: (recipe) => oneRecipeChoices(
    recipe,
    'composeSetup',
    { everyValue: true },
  ),
  // The document's choices judged by the reader the build reads them by, so the check lists what the build refuses.
  choicesRefusal: oneChoicesRefusal,
  // The remote's own settings a document states, R47: the screen light, the Assistant at start and the tour.
  settings: ONE_SETTINGS,
  // The same settings read back off a configuration, which a takeover states where they differ from the defaults.
  readSettings: oneConfigurationSettings,
  // The languages it has the remote's own words in, R94.
  languages: oneLanguages,
};
