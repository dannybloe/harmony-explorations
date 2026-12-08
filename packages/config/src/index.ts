/**
 * `@freeharmony-sdk/config`, the main entry: the one Harmony configuration codec as an application uses it, to read a
 * configuration, show its devices, activities and screens, edit it, start a build, check it before a write, and
 * learn and name infrared codes.
 *
 * "One" is the point: `CLAUDE.md` bans a second PIC18 opcode table because two diverging copies once produced
 * readable but wrong listings, and the same reasoning applies here. The Python container parser stays in
 * `src/harmony/` for the reverse engineering tools, and the two are held equal by golden vectors.
 *
 * **Explicit names, grouped by what an application does with them**, plan 013 decision 6;
 * `test/package/surface.test.ts` holds the list, so a new public name is a line in that list's diff. Everything else
 * this package offers is under a named subpath, each module whole: `./build` holds the composers and builders,
 * which stay off this entry by plan 007, and `./internal` the format's parts below the application's view, for
 * this repository's scripts, tests and libraries. A name here may also be reached through the subpath that
 * carries its module; a caller that needs only this entry imports it from here.
 *
 * **This entry loads anywhere**, an Electron renderer or a browser as well as Node, plan 013 decision 5:
 * nothing it reaches imports a Node module or names a Node global, `test/package/mainentry.test.ts`, and the same holds
 * for `./build` and `./internal`. What reads the disk is the Node entry's, `@freeharmony-sdk/config/node`, `node.ts`,
 * which carries this one whole as well; a builder that needs the catalogue is handed a `CatalogueSource`, and
 * one that draws a letter, an icon or a picture asks for what the loader supplies, `resources.ts`.
 */

// Resources: what the codec asks its loader for, the fonts, the icon list, a PNG's deflate and SHA-256. The Node
// entry supplies them as it loads; a renderer supplies them through `supplyResources` before it builds or draws.
// Reading a configuration asks for none of them.
export { ResourceError, supplyResources } from './support/resources.ts';
export type { CodecResources } from './support/resources.ts';

// Reading a configuration: the container out of its bytes, or out of Logitech's EzHex file, and what it says
// about itself.
export { Container, GspmError, parse, timestampOf } from './container/gspm.ts';
export { summary } from './container/summary.ts';
export { configLanguage } from './inventory/language.ts';
export type { ConfigLanguage } from './inventory/language.ts';
export { allChecksPass, decodePayload, EzFileError, INTENDED_VERSION_FIELDS, parseEzhex, payloadOf } from './container/ezhex.ts';
export type { EzHex, IntendedVersionField } from './container/ezhex.ts';
// The names a Harmony 300 or 350 keeps of its devices and their commands, in the archive inside its container.
export { metadataArchive } from './container/metadata.ts';
export type { Metadata, MetadataCommand, MetadataDevice } from './container/metadata.ts';

// Its devices and activities: what each device is and sends, what each activity starts and binds, the device
// mode maps and the keys, and the delays.
export {
  activities,
  activityBindings,
  activityCount,
  activityNames,
  activityScreens,
  deviceCount,
  deviceDelays,
  deviceListRows,
  deviceModeMaps,
  devices,
  inventory,
  keyCodes,
  keyLabels,
  pageScans,
  powerOnDelays,
} from './inventory/inventory.ts';
export type {
  Activity,
  ActivityBinding,
  ActivityName,
  ActivityScreens,
  Device,
  DeviceDelays,
  DeviceListRow,
  DeviceModeMap,
  InfraredCode,
  Inventory,
  KeyCode,
  KeyLabel,
  PowerOnDelay,
} from './inventory/inventory.ts';

// Its screens: drawn as the remote draws them, and a drawing written as a PNG.
export { describeChoices } from './inventory/inventory.ts';
export { renderPage, renderPages, renderVariants, SCREEN_SIZES } from './screens/render.ts';
export type { Raster, RenderedPage, ScreenChoice, ScreenVariant } from './screens/render.ts';
export { encodePng, rasterPng, readPng } from './screens/png.ts';
export type { PngHeader } from './screens/png.ts';

// Editing it in place: the edits a configuration takes without changing its length, and the stamp a save gives it.
export {
  applyEdits,
  clockStateEdits,
  EditError,
  introductionTour,
  localTimestamp,
  saveEdits,
  setPageListEntry,
  setParameter,
  setPowerOnDelay,
  setTimerDuration,
  skipIntroductionTour,
  timestampEdit,
} from './edit/edit.ts';
export type { Edit, EditReport, IntroductionTour } from './edit/edit.ts';
// A device's power keys in device mode pointed at the long press version its configuration holds, and the long press
// versions read off it.
export { longPressVersions, pointPowerKeysAtLongPress } from './edit/longpress.ts';
export type {
  LongPressDirection,
  LongPressVersion,
  PowerKeyLeft,
  PowerKeyPointed,
  PowerKeysPointed,
} from './edit/longpress.ts';

// Building: the recipe a build starts from, the document an application holds for one remote. A build chooses the
// family that builds for the recipe's model, of either kind: a compiled family writes one configuration file, a
// document family, the Harmony Touch's, the documents its sync delivers.
export { CODE_FROM_A_CONFIGURATION, ModelMismatchError, readRecipe, recipeTarget, RecipeError, RECIPE_VERSION } from './recipe/recipe.ts';
export { CODE_LEARNED, LEARNED_CLOSING_PAUSE_US, captureNumbers } from './recipe/learning.ts';
export { SCREEN_COLOUR_KEYS, SCREEN_SYMBOL_KEYS, screenEntryLook } from './recipe/recipe.ts';
export type { ScreenColourKey, ScreenEntryLook } from './recipe/recipe.ts';
// **The one build an application makes**: a recipe in, the configuration or the documents a remote is sent out,
// the family chosen by the recipe's model.
export { buildFromRecipe, builtDigest, unstatedChoices } from './families/fromrecipe.ts';
export type {
  BuildSources,
  Built,
  CutName,
  CutNamePlace,
  LeftOutActivity,
  LeftOutReason,
  TouchAccount,
  Untranslated,
} from './families/fromrecipe.ts';
// Our record: what a configuration we built says about itself, the document it was built from by its id and its
// checksum among it, read back off a configuration as `ourRecord(parse(bytes))`; undefined on one that carries none.
// `matchRecord` holds a document an application keeps against it.
export { OUR_RECORD_MAX_BYTES, OurRecordError, SDK_VERSION, ourRecord } from './container/ourrecord.ts';
export type { OurRecord, OurRecordOfAnotherVersion } from './container/ourrecord.ts';
export { matchRecord } from './recipe/record.ts';
export type {
  Recipe,
  RecipeActivity,
  RecipeActivityDevice,
  RecipeActivityStep,
  RecipeChannelStep,
  RecipeCommand,
  RecipeCommandCode,
  RecipeCommandStep,
  RecipeCopiedFrom,
  RecipeDevice,
  RecipeDeviceKey,
  RecipeDevicePower,
  RecipeDeviceScreenItem,
  RecipeFavourites,
  RecipeIds,
  RecipeKey,
  RecipeKeyAction,
  RecipeLearnedCode,
  RecipeModel,
  RecipePress,
  RecipeScreenCommand,
  RecipeScreenItem,
  RecipeSending,
  RecipeSendingValue,
  RecipeSequence,
  RecipeSetting,
  RecipeSubscreen,
  RecipeSubscreenEntry,
  RecipeTarget,
  SendingRange,
} from './recipe/recipe.ts';
// The document toolkit: everything an application does to one remote's setup, as functions on the recipe that
// each return a new one, the questions it asks one, and the check that lists every problem without building. One
// namespace, `recipe`, so that its short names, `remove`, `move`, `devices`, stand apart from the readers of a
// compiled configuration above. What is not built yet refuses by name, `NotBuiltError`.
export * as recipe from './recipe/toolkit.ts';
export { NotBuiltError } from './support/contract.ts';
// A person's own device library, a shelf of copies: an entry is a whole device definition, copied onto a document
// rather than pointed at, and a document's device notes the entry and version it was copied from. One namespace,
// `library`, beside the toolkit's, since its short names, `check`, `open`, `compare`, are of an entry and not a document.
export * as library from './recipe/library.ts';
// Taking over a setup made with other software: what a configuration read, or the documents a Harmony Touch was given,
// says of its devices and activities, what it leaves for a person to say, and a chosen device held against the codes
// the remote sends for it.
export { beginTakeover, choiceFit } from './recipe/takeover.ts';
export type {
  ChoiceFit,
  Takeover,
  TakeoverActivity,
  TakeoverActivityStep,
  TakeoverCode,
  TakeoverDevice,
  TakeoverDocuments,
  TakeoverInput,
  TakeoverKey,
  TakeoverOpen,
  TakeoverScreenEntry,
  TakeoverSends,
  TakeoverStep,
  TakeoverVariable,
} from './recipe/takeover.ts';
export { finishTakeover } from './recipe/takenover.ts';
// Devices and activities imported from one document into another, empty or not, each adapted to what the target
// holds, with what was left out and what only the person can settle as data an application words itself.
export { copyIntoDocument } from './recipe/adapt.ts';
export type {
  Adapted,
  AdaptedActivityPart,
  AdaptedDevicePart,
  AdaptedIds,
  AdaptedLeft,
  AdaptedQuestion,
  AdaptedWhy,
  CopyChoice,
} from './recipe/adapt.ts';
// A colour of the person's choice, and whether white text reads on it.
export { carriesWhiteText, contrastWithWhite, WHITE_TEXT_CONTRAST } from './support/colour.ts';
export type {
  TakenOver,
  TakenOverDevice,
  TakeoverActivityChoice,
  TakeoverChoices,
  TakeoverDeviceChoice,
  TakeoverLeft,
} from './recipe/takenover.ts';
// Finding a device: across every source at once, and fetched as a definition a document carries.
export { fetchDevice, findDevices } from './catalogue/search.ts';
export { ARCHIVE_RELEASE, archiveReleases, networkArchiveSource } from './catalogue/network.ts';
export type { ModelIndexOptions, ModelIndexStatus, NetworkArchiveSource } from './catalogue/network.ts';
export type {
  CarriedDevice, DeviceCache, DeviceQuery, DeviceSearch, DeviceSource, FoundDevice, NetworkArchiveOptions,
} from './catalogue/search.ts';
export { ACTIVITY_ROLE_NAMES } from './compose/activityroles.ts';
export type { ActivityRoleName } from './compose/activityroles.ts';
// The words a document takes for an activity's type and for the screen it opens on, each a list an application
// offers a choice from: the types are every model's, and the screens are those of the models that have a choice of
// them, the Harmony Touch's so far.
export { ACTIVITY_TYPES } from './recipe/activitytypes.ts';
export type { ActivityTypeName } from './recipe/activitytypes.ts';
export { ACTIVITY_START_SCREENS } from './families/harmony-touch/compose.ts';
export { chooseByModel, familyKind, familyOfModel, modelName, NoFamilyError } from './families/registry.ts';
export type { AnyFamily, ModelChoice, ModelNamed } from './families/registry.ts';
export type { DocumentFamily, DocumentTypes } from './families/document.ts';

// What a model can do: its properties, and how far the FHSDK serves it, the status of every requirement with its
// evidence. An application offers a feature where its requirement is met on the model. Asked by the skin a remote
// reported or by a document, it also gives the model a document is made for, `recipeModel`, and the drawing of the
// remote's face; a name and a skin of two different models are refused, `ModelMismatchError`.
export { capabilitiesOf } from './families/capabilities.ts';
export type {
  BenchModelKey, FirmwareStep, FirmwareStepName, ModelAsked, ModelCapabilities, ModelProperties, Proof, Requirement, RequirementAnswer,
  RequirementState, RequirementStatus, RequirementWait,
} from './families/capabilities.ts';
export { ComposeError } from './shared/core.ts';

// Before a write: the checks a writer runs before anything is erased, the action queue's peak depth and the
// state table's sizing.
export { assertQueueFits, QueueError } from './container/queue.ts';
export { assertStateTableConsistent, StateTableError } from './container/sections.ts';

// Infrared: a configuration's codes, a code heard or learned cut into frames, Pronto Hex, the table of protocol
// rhythms, and Logitech's device catalogue and protocol definitions as parsed from what a caller hands over (the
// Node entry reads them off the disk).
export { irGroups } from './infrared/ir.ts';
export type { IrGroup } from './infrared/ir.ts';
export { framesOfPulses, fromFirstMark, irFrame, irFrames, irSendsPerPress, pulsesOfFrame } from './infrared/irframe.ts';
export type { IrFrame, Pulse } from './infrared/irframe.ts';
export { readPronto, writePronto } from './infrared/pronto.ts';
export type { ProntoCode } from './infrared/pronto.ts';
export { PROTOCOLS } from './infrared/protocols.ts';
export type { StatedProtocol } from './infrared/protocols.ts';
export { pulsesOfStatedCode, statedCode, statedProtocol } from './infrared/stated.ts';
export type { StatedCode } from './infrared/stated.ts';
export { ArchiveError, waveformOfArchiveCommand } from './catalogue/archive.ts';
export type { ArchiveManifest, ArchiveProtocol } from './catalogue/archive.ts';
export {
  codeKey,
  commandsOfCodeset,
  DEVICE_TYPE_NAMES,
  deviceOfRecord,
  identifyCodeset,
  manufacturersOfIndex,
  modelsOfIndex,
} from './catalogue/catalogue.ts';
export type {
  CatalogueCommand,
  CatalogueDevice,
  CatalogueManufacturer,
  CatalogueModel,
  CatalogueSource,
  Identification,
} from './catalogue/catalogue.ts';
export { deviceDriving } from './catalogue/driving.ts';
export type {
  DeviceChannelTuning,
  DeviceDriving,
  DeviceInput,
  DeviceInputs,
  DevicePower,
  DeviceState,
  DeviceTiming,
} from './catalogue/driving.ts';

// The Harmony Touch's configuration: not a container but Logitech's documents, which the remote fetches
// through the computer and keeps itself. Read into a typed view, checked for what the remote would refuse or
// ignore, its engine's sends predicted, and its family. One namespace, `harmonyTouch`, kept apart by name from
// the families of the compiled remotes; its composers are the namespace of the same name on `./build`.
export * as harmonyTouch from './families/harmony-touch/view.ts';
