/**
 * The One family: the Harmony One, whose screen is 176 by 220 under a touch panel. Its
 * modules are `menus.ts` and `screens.ts`, its choices `choices.ts`; this is the object the registry hands out.
 */
import type { Family } from '../family.ts';
import { RECORD_SENDING_RANGES } from '../../shared/infrared.ts';
import { inTheDocumentsLanguage } from '../../shared/language.ts';
import { oneLanguages } from './words.ts';
import { listedRefusals } from '../../shared/screenrefusals.ts';
import { ComposeError } from '../../support/refusal.ts';
import { ONE_ACTIVITY_KEYS } from './keypadrules.ts';
import { oneActivityFavourites, oneActivityScreenItems, oneDrawsName, oneScreenItems } from './screenitems.ts';
import { composeOneActivityRow, composeOneActivityScreen, composeOneDeviceScreen } from './screens.ts';
import { ONE_CHOICES, type OneChoices } from './choices.ts';
import { ONE_SETTINGS, oneChoicesRefusal, oneConfigurationSettings, oneRecipeChoices } from './settings.ts';
import { ONE_HARD_KEYS } from './devicekeys.ts';
import { oneActivityMenu } from './activityscreen.ts';
import { letterOneDonor, oneDonorFaces, withOneLook } from './look.ts';
import { ONE_STATE_TABLES } from './statetables.ts';
import { ONE_FONTS } from './fonts.ts';
import { checkOneWiring } from './wiring.ts';
import { ONE_DEVICES_AT_MOST, ONE_SENDING, ONE_SENDS, ONE_TIMING } from './sends.ts';
import { ONE_START } from './start.ts';
import { withOneComposedBuilders } from './builders.ts';
import { oneActivityRowName, withOneActivityMenuRow } from './activitymenu.ts';
import { withOneActivityDeviceList } from './devicelists.ts';
import { oneMenuMarkerWriter } from './menus.ts';
import { ONE_REFUSAL_STEPS, oneFromRecipe, oneNameRefusal } from './fromrecipe.ts';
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
  activityFavourites: oneActivityFavourites,
  activityKeyRules: ONE_ACTIVITY_KEYS,
  deviceModeKeys: ONE_HARD_KEYS,
  // A recipe's key choices: an activity's through the shared composer, device mode's rebound in place.
  recipeKeys: ONE_RECIPE_KEYS,
  // An activity's own sequences, on a screen entry and on a key, through the shared composer.
  buildsSequences: true,
  // An activity's extra commands and pauses: built where `ONE_START.steps` puts them, and read where Logitech's
  // compile of a Harmony One keeps them.
  buildsActivitySteps: true,
  readsActivitySteps: true,
  // A channel an activity tunes, through the device's number sender record. Flags 4 on every record of Logitech's
  // Harmony One compiles read, the KPN box's with no channel tuning and the Sony television's with a finish alike.
  numberSender: { flags: { tuned: 4, untuned: 4 } },
  // A device's own screen as a document states it: its entries laid on its pages by the shared composer of a
  // catalogue device, and its pages drawn and rebuilt from them as any device's are.
  buildsDeviceScreens: true,
  // A subscreen of a device's or an activity's screen: a mode of its own entered from a touch of its entry and left
  // from the left key below the screen, as Logitech's favourites page on the One is, `composeOneDeviceScreen` and
  // `buildOneActivityScreens`.
  buildsSubscreens: true,
  // A subscreen in a colour of its own where a document states one: its chrome fills the screen with the colour and
  // its pads are our box smoothed against it, `withOneDevicePage` and `composeOneActivityScreen`'s subscreens; one
  // stating none draws the screen above's background, as before.
  buildsSubscreenColours: true,
  // An activity's screen entry under a label of the person's own: the shared activity composer draws each row from
  // the label it is given.
  buildsActivityScreenLabels: true,
  // What a screen entry shows and what stands behind it: an icon or nothing in place of its text, and a
  // colour circle, drawn on the entry's pad by the look, `withScreenEntryLooks`, on device pages and working screens.
  buildsScreenIcons: true,
  buildsScreenCircles: true,
  // A button in a colour of its own: an activity's row, `withOneActivityMenuRow`, a device's row, `withOneDeviceLook`,
  // and a screen entry's box on a screen or a subscreen, `withScreenEntryLooks`; the settings screens keep their colour.
  buildsButtonColours: true,
  // An activity's own icon: drawn on its menu row and its start up screen in place of its type's,
  // `activityIconOf`.
  buildsActivityIcons: true,
  // How one command is sent: the values the shared composer of a device's records takes per command, which reach
  // every record built from the command, its own, its power step and its input step; this family's sequences send the
  // record a command's key sends, `ONE_SENDS.sequenceRecords`, so a lead in reaches a sequence too.
  buildsSending: ONE_SENDING,
  // How far each of those values goes: the shared composer's own bounds, since it builds this family's records.
  sendingRanges: RECORD_SENDING_RANGES,
  buildsLearnedCodes: true,
  // A device's power and inputs as a document states them: each member over the catalogue's, handed to
  // the shared composer of a catalogue device, which composes the power and input variables from them.
  buildsStatedPower: true,
  buildsStatedInputs: true,
  // A device a document states always on: its power starts at on and nothing switches it off, as Logitech's
  // compiles hold one, `withAlwaysOn`.
  buildsAlwaysOn: true,
  // A device's input sent every time: every state an input sets written to be sent on every write, over the
  // catalogue's and the person's, `drivingSendingInputsEveryTime`.
  buildsAlwaysSentInput: true,
  // A command of a device's definition taken away: left out of its record, keys and page by the shared composer of a
  // catalogue device, as a codeset without it is laid out.
  buildsRemovedCommands: true,
  // An activity's devices switched on, and put on their inputs, in the order the document states, as Logitech's
  // compiles follow a stored power on order; the order they are switched off in stays All Off's.
  buildsPowerOrder: true,
  // A device's delays and repeat count a person states, where the family keeps each, `sends.ts`.
  buildsTiming: ONE_TIMING,
  // As many devices as the firmware's infrared queue tells apart, one more than Logitech's software allowed.
  devicesAtMost: ONE_DEVICES_AT_MOST,
  // A device's power keys pointed at the long press version a configuration read off a remote holds: its power
  // commands are on its device mode's screen, each key running a send and its quantity, as on this family's compiles.
  longPressPowerKeys: true,
  // The places, the commands carried and the default maps, derived by the functions the build runs.
  maps: ONE_MAPS,
  stateTables: ONE_STATE_TABLES,
  fonts: ONE_FONTS,
  sends: ONE_SENDS,
  activityStart: ONE_START,
  wiring: { check: checkOneWiring },
  composeDeviceScreen: composeOneDeviceScreen,
  activityMenu: oneActivityMenu,
  // The Harmony One writes the marker outside its rows 2 to 9 times; the leftover entry's Devices key list
  // writes it 1 on all nineteen compiles, which names it on a configuration with no row.
  menuMarkerWriter: oneMenuMarkerWriter,
  // A row in our pictures, which the activity's type gives, the composed path's, is put on by building the whole menu
  // again; without a type the copying composer adds one to a menu of Logitech's in its look.
  // The row draws the name as the activity's screens draw it, cut short where they cut it.
  composeActivityRow: (c, label, set, menu, marker, options) => {
    const drawn = oneActivityRowName(label, options.drawnName);
    // A row in a colour of its own is drawn in our pictures, which take the activity's type.
    if (options.type === undefined && options.colour !== undefined) {
      throw new ComposeError('a row in a colour of its own is drawn in our pictures, which take the activity\'s type');
    }
    return options.type === undefined
      ? composeOneActivityRow(c, drawn, set, menu, marker, options)
      : withOneActivityMenuRow(c, drawn, set, menu, marker, options);
  },
  composeActivityScreen: composeOneActivityScreen,
  // The Devices item opens a list of the activity's own, every device with those its start switches on first, as on
  // Logitech's compiles, rather than the idle list.
  activityDeviceList: withOneActivityDeviceList,
  composedLook: { letterDonor: letterOneDonor, look: withOneLook, donorOfOurs: oneDonorFaces },
  // The parts the donor carried that a builder of the family's makes from a description,
  // after the welcome tour and the Remote Assistant are left out unless chosen.
  composedBuilders: withOneComposedBuilders,
  composedSkins: new Set([54]),
  // The configuration a recipe describes, from nothing. In the document's language, which the family's words answer
  // in, `shared/language.ts`.
  fromRecipe: inTheDocumentsLanguage(oneFromRecipe),
  // Where our record is written.
  recordReadOn: ONE_RECORD_READ_ON,
  nameRefusal: inTheDocumentsLanguage(oneNameRefusal),
  // The steps the build from a document refuses by, every refusal of each in the build's order, so the first a build
  // throws is the first the check lists, `ONE_REFUSAL_STEPS`.
  buildRefusals: inTheDocumentsLanguage(listedRefusals(ONE_REFUSAL_STEPS)),
  // The document's choices with the members its settings set. Composing keeps every value a setting takes, since a
  // donor of Logitech's carries the tour and the Assistant; the build from a document judges first, `oneFromRecipe`.
  readChoices: (recipe) => oneRecipeChoices(
    recipe,
    'composeSetup',
    { everyValue: true },
  ),
  // The document's choices judged by the reader the build reads them by, so the check lists what the build refuses.
  choicesRefusal: oneChoicesRefusal,
  // The remote's own settings a document states: the screen light, the Assistant at start and the tour.
  settings: ONE_SETTINGS,
  // The same settings read back off a configuration, which a takeover states where they differ from the defaults.
  readSettings: oneConfigurationSettings,
  // The languages it has the remote's own words in.
  languages: oneLanguages,
};
