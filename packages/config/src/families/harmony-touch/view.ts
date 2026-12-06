/**
 * The Harmony Touch as the codec's main entry offers it, as the namespace `harmonyTouch`: its documents, the view
 * of them the remote reads, the check of what it would refuse or ignore, its engine's sends, and its family,
 * plan 013 decision 6. Explicit names, so a module of this folder that gains an export does not join the main entry
 * by default; `test/package/surface.test.ts` holds the list. The composers of the folder, a device, an activity,
 * favourites, settings, a removal, a whole setup and the documents built from nothing, are the namespace of the
 * same name on `@freeharmony-sdk/config/build`, `index.ts` in this folder, whole.
 */

// Its documents: the documents a Touch stores as its configuration, typed, and the set a sync delivers.
export {
  CONFIGURATION_DOCUMENTS,
  CONTENT_DEVICE,
  CONTENT_SERVICE,
  CONTENT_USER,
  documentKeyOf,
  documentsOfAnswers,
  idText,
  kindOf,
} from './documents.ts';
export type {
  Activity,
  ActivityAction,
  ActivityList,
  Atom,
  Button,
  ButtonActionDocument,
  ButtonMap,
  Carried,
  Channel,
  CodeSegment,
  Command,
  ContentDevice,
  ContentService,
  ContentUser,
  Context,
  Device,
  DeviceFeature,
  DeviceList,
  DeviceWithFeatures,
  DialPosition,
  Encoding,
  FeatureAction,
  Id,
  Input,
  IrProtocol,
  IrSegment,
  MapList,
  ProtocolList,
  Role,
  SegmentReference,
  Sequence,
  Setting,
  Settings,
  SyncAnswer,
  SyncDocuments,
  Typed,
} from './documents.ts';

// Reading them as the remote does: devices, activities, buttons, favourites, context and settings.
//
// The numbers the firmware gives a document's fields, the screens' identifier, the number pad's group, a deleted
// entry's state, the infrared transport, the names the number pad places beside 0 and the roles the engine picks a
// favourite's device by, are how the reader reads and not what an application asks: the read answers in their place
// (`mapIdentifier`, `numberPadKey`, a deleted entry left out, a favourites activity found). They stay on the
// namespace of the same name on `@freeharmony-sdk/config/build`, with the rest of this folder.
export {
  DEFAULT_PRESS_REPEATS,
  FIRMWARE_SETTINGS,
  mapIdentifier,
  numberPadKey,
  readConfiguration,
  readContext,
  readSettings,
  stationLogo,
  uploadedLogo,
} from './read.ts';
export type {
  Configuration,
  Place,
  ReadActivity,
  ReadActivityDevice,
  ReadActivityStep,
  ReadButton,
  ReadButtonAction,
  ReadChannelTuning,
  ReadCommand,
  ReadContext,
  ReadDevice,
  ReadFavourite,
  ReadFavourites,
  ReadFeatureAction,
  ReadInput,
  ReadMap,
  ReadPower,
  ReadProtocol,
  ReadRole,
  ReadSequence,
  ReadSettings,
  SettingValue,
} from './read.ts';

// The check: what the remote would refuse or ignore in them, and what refuses a set before a sync.
export {
  checkConfiguration,
  favouritesAddressFindings,
  findingsByRule,
  readerRaises,
  refusalsBeforeASync,
} from './check.ts';
export type { Finding, Rule } from './check.ts';

// The engine: what the remote's engine sends for a press, and when, predicted from the documents. The pause it takes
// between two steps by default, `BETWEEN_STEPS_MS`, is `TouchEngine.idle`'s own default and is on `./build`.
export { airtimeOf, TIMING, TouchEngine } from './engine.ts';
export type { Airtime, FirstFrame, Send, Timing } from './engine.ts';

// The family: the Touch as a document family, which the registry chooses by model.
export { HARMONY_TOUCH_FAMILY } from './family.ts';
export type { TouchTypes } from './family.ts';
