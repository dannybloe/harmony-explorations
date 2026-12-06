/**
 * `@freeharmony-sdk/config`'s main entry, held to a list, plan 013 decision 6: a new public name is a
 * line in this file's diff, and so is one taken away. The lists are read off the entries' source,
 * `@freeharmony-sdk/testkit/surface`, which shows the types a loaded module does not, and each loaded module is held to the
 * same values, so a reading of the source that missed a name fails here.
 *
 * Five lists: the main entry, what an application reads, names, edits, starts a build with, checks before a write
 * and learns codes with; the Harmony Touch's view on it, the namespace `harmonyTouch`; the document toolkit on it, the namespace `recipe`; a person's device library on it, the namespace `library`; and what the Node entry adds
 * to the main entry, which it carries whole. The composers are `./build` and the format's parts `./internal`, each
 * module whole and held by no list, since they are not the designed surface.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { entryNames } from '@freeharmony-sdk/testkit/surface';

const ENTRY = new URL('../../src/index.ts', import.meta.url);
const TOUCH = new URL('../../src/families/harmony-touch/view.ts', import.meta.url);
const RECIPE = new URL('../../src/recipe/toolkit.ts', import.meta.url);
const LIBRARY = new URL('../../src/recipe/library.ts', import.meta.url);
const NODE = new URL('../../src/node.ts', import.meta.url);
const MANIFEST = new URL('../../package.json', import.meta.url);

/** The main entry: the names that exist at run time. */
const VALUES = [
  'ACTIVITY_ROLE_NAMES', 'ACTIVITY_START_SCREENS', 'ACTIVITY_TYPES', 'ARCHIVE_RELEASE', 'ArchiveError', 'CODE_FROM_A_CONFIGURATION', 'CODE_LEARNED', 'ComposeError', 'Container', 'DEVICE_TYPE_NAMES', 'EditError',
  'EzFileError', 'GspmError', 'INTENDED_VERSION_FIELDS', 'LEARNED_CLOSING_PAUSE_US', 'NoFamilyError', 'NotBuiltError', 'OUR_RECORD_MAX_BYTES', 'OurRecordError', 'PROTOCOLS', 'QueueError', 'RECIPE_VERSION', 'RecipeError',
  'ResourceError', 'SCREEN_COLOUR_KEYS', 'SCREEN_SIZES', 'SCREEN_SYMBOL_KEYS', 'SDK_VERSION', 'StateTableError', 'WHITE_TEXT_CONTRAST', 'activities', 'activityBindings', 'activityCount',
  'activityNames', 'activityScreens', 'allChecksPass', 'applyEdits', 'archiveReleases', 'assertQueueFits',
  'assertStateTableConsistent', 'beginTakeover', 'buildFromRecipe', 'builtDigest', 'capabilitiesOf', 'captureNumbers', 'carriesWhiteText', 'choiceFit', 'chooseByModel', 'clockStateEdits', 'codeKey', 'commandsOfCodeset',
  'configLanguage', 'contrastWithWhite', 'copyIntoDocument', 'decodePayload', 'describeChoices', 'deviceCount', 'deviceDelays', 'deviceDriving',
  'deviceListRows', 'deviceModeMaps', 'deviceOfRecord', 'devices', 'encodePng', 'familyKind', 'familyOfModel',
  'fetchDevice', 'findDevices', 'finishTakeover', 'framesOfPulses', 'fromFirstMark', 'harmonyTouch', 'identifyCodeset', 'introductionTour', 'inventory', 'irFrame',
  'irFrames', 'irGroups', 'irSendsPerPress', 'keyCodes', 'keyLabels', 'library', 'localTimestamp', 'longPressVersions', 'manufacturersOfIndex', 'matchRecord',
  'metadataArchive', 'modelName', 'modelsOfIndex', 'moveToModel', 'networkArchiveSource', 'ourRecord', 'pageScans', 'parse', 'parseEzhex', 'payloadOf',
  'pointPowerKeysAtLongPress', 'powerOnDelays', 'pulsesOfFrame', 'pulsesOfStatedCode', 'rasterPng', 'readPng', 'readPronto', 'readRecipe',
  'recipe', 'recipeTarget', 'renderPage', 'renderPages', 'renderVariants', 'saveEdits', 'screenEntryLook', 'setPageListEntry', 'setParameter',
  'setPowerOnDelay', 'setTimerDuration', 'skipIntroductionTour', 'statedCode', 'statedProtocol', 'summary',
  'supplyResources', 'timestampEdit', 'timestampOf', 'unstatedChoices', 'waveformOfArchiveCommand', 'writePronto',
];

/** The main entry: the types and interfaces, which only the source shows. */
const TYPES = [
  'Activity', 'ActivityBinding', 'ActivityName', 'ActivityRoleName', 'ActivityScreens', 'ActivityTypeName', 'Adapted', 'AdaptedActivityPart',
  'AdaptedDevicePart', 'AdaptedIds', 'AdaptedLeft', 'AdaptedWhy', 'AnyFamily',
  'ArchiveManifest', 'ArchiveProtocol', 'BenchModelKey', 'BuildSources', 'Built', 'CarriedDevice', 'CatalogueCommand', 'CatalogueDevice', 'CatalogueManufacturer',
  'CatalogueModel', 'CatalogueSource', 'ChoiceFit', 'CodecResources', 'ConfigLanguage', 'CopyChoice', 'CutName', 'CutNamePlace', 'Device', 'DeviceCache', 'DeviceChannelTuning',
  'DeviceDelays', 'DeviceDriving', 'DeviceInput', 'DeviceInputs', 'DeviceListRow', 'DeviceModeMap', 'DevicePower',
  'DeviceQuery', 'DeviceSearch', 'DeviceSource', 'DeviceState', 'DeviceTiming', 'DocumentFamily', 'DocumentTypes', 'Edit', 'EditReport', 'EzHex',
  'FoundDevice', 'Identification', 'InfraredCode', 'IntendedVersionField', 'IntroductionTour', 'Inventory', 'IrFrame', 'IrGroup',
  'KeyCode', 'KeyLabel', 'LeftOutActivity', 'LeftOutReason', 'LongPressDirection', 'LongPressVersion', 'Metadata', 'MetadataCommand', 'MetadataDevice', 'ModelCapabilities', 'ModelChoice', 'ModelIndexOptions', 'ModelIndexStatus', 'ModelNamed',
  'ModelProperties', 'NetworkArchiveOptions', 'NetworkArchiveSource', 'OurRecord', 'OurRecordOfAnotherVersion', 'PngHeader',
  'PowerKeyLeft', 'PowerKeyPointed', 'PowerKeysPointed', 'PowerOnDelay', 'ProntoCode', 'Proof', 'Pulse', 'Raster', 'Recipe', 'RecipeActivity', 'RecipeActivityDevice',
  'RecipeActivityStep', 'RecipeChannelStep', 'RecipeCommand', 'RecipeCommandCode', 'RecipeCommandStep', 'RecipeCopiedFrom', 'RecipeDevice', 'RecipeDeviceKey', 'RecipeDevicePower', 'RecipeDeviceScreenItem',
  'RecipeFavourites', 'RecipeIds', 'RecipeKey', 'RecipeKeyAction', 'RecipeLearnedCode', 'RecipeModel', 'RecipePress', 'RecipeScreenCommand', 'RecipeScreenItem',
  'RecipeSending', 'RecipeSendingValue', 'RecipeSequence', 'RecipeSetting', 'RecipeSubscreen', 'RecipeSubscreenEntry', 'RecipeTarget',
  'RenderedPage', 'Requirement', 'RequirementAnswer', 'RequirementState', 'RequirementStatus', 'RequirementWait', 'ScreenChoice', 'ScreenColourKey', 'ScreenEntryLook', 'ScreenVariant', 'SendingRange', 'StatedCode', 'StatedProtocol',
  'TakenOver', 'TakenOverDevice', 'Takeover', 'TakeoverActivity', 'TakeoverActivityChoice', 'TakeoverActivityStep', 'TakeoverChoices', 'TakeoverCode', 'TakeoverDevice', 'TakeoverDeviceChoice', 'TakeoverDocuments',
  'TakeoverInput', 'TakeoverKey', 'TakeoverLeft', 'TakeoverOpen', 'TakeoverScreenEntry', 'TakeoverSends', 'TakeoverStep', 'TakeoverVariable', 'TouchAccount', 'Untranslated',
];

/** The Harmony Touch's view, `harmonyTouch` on the main entry: the names that exist at run time. */
const TOUCH_VALUES = [
  'BETWEEN_STEPS_MS', 'CHANNEL_DEVICE_ORDER', 'CONFIGURATION_DOCUMENTS', 'CONTENT_DEVICE', 'CONTENT_SERVICE',
  'CONTENT_USER', 'DEFAULT_PRESS_REPEATS', 'DELETED_ON_REMOTE', 'FAVOURITES_ROLES', 'FIRMWARE_SETTINGS',
  'HARMONY_TOUCH_FAMILY', 'INFRARED_TRANSPORT', 'NUMBER_PAD_GROUP', 'NUMBER_PAD_LEFT', 'NUMBER_PAD_RIGHT',
  'SCREENS_IDENTIFIER', 'TIMING', 'TouchEngine', 'airtimeOf', 'checkConfiguration', 'documentKeyOf',
  'documentsOfAnswers', 'favouritesAddressFindings', 'findingsByRule', 'idText', 'kindOf', 'mapIdentifier',
  'numberPadKey', 'readConfiguration', 'readContext', 'readSettings', 'readerRaises', 'refusalsBeforeASync',
  'stationLogo', 'uploadedLogo',
];

/** The Harmony Touch's view, `harmonyTouch` on the main entry: the types and interfaces. */
const TOUCH_TYPES = [
  'Activity', 'ActivityAction', 'ActivityList', 'Airtime', 'Atom', 'Button', 'ButtonActionDocument', 'ButtonMap',
  'Carried', 'Channel', 'CodeSegment', 'Command', 'Configuration', 'ContentDevice', 'ContentService',
  'ContentUser', 'Context', 'Device', 'DeviceFeature', 'DeviceList', 'DeviceWithFeatures', 'DialPosition',
  'Encoding', 'FeatureAction', 'Finding', 'FirstFrame', 'Id', 'Input', 'IrProtocol', 'IrSegment', 'MapList',
  'Place', 'ProtocolList', 'ReadActivity', 'ReadActivityDevice', 'ReadActivityStep', 'ReadButton',
  'ReadButtonAction', 'ReadChannelTuning', 'ReadCommand', 'ReadContext', 'ReadDevice', 'ReadFavourite',
  'ReadFavourites', 'ReadFeatureAction', 'ReadInput', 'ReadMap', 'ReadPower', 'ReadProtocol', 'ReadRole',
  'ReadSequence', 'ReadSettings', 'Role', 'Rule', 'SegmentReference', 'Send', 'Sequence', 'Setting',
  'SettingValue', 'Settings', 'SyncAnswer', 'SyncDocuments', 'Timing', 'TouchTypes', 'Typed',
];

/** The document toolkit, `recipe` on the main entry: the names that exist at run time. */
const RECIPE_VALUES = [
  'ChangeRefused', 'LEARNED_POWER_ON_DELAY_MS', 'PROBLEM_CODES', 'activities', 'addActivity', 'addDevice', 'addSequence', 'addSubscreen', 'check', 'clearAttention', 'codeOfCapture', 'commands',
  'commandsToTeach', 'create', 'devices', 'favourites', 'inputs', 'key', 'keyNames', 'keys', 'learnedDevice', 'markAttention', 'move', 'moveEntry', 'open', 'refreshDevice', 'remove', 'removeSubscreen', 'screen', 'sequences',
  'setActivity', 'setDevice', 'setDeviceCommand', 'setFavourites', 'setKey', 'setLanguage', 'setLook', 'setScreen', 'setSequence',
  'setSetting', 'setSubscreen', 'settings', 'takeSavedDelays', 'unfilled', 'uses',
];

/** The document toolkit, `recipe` on the main entry: the types and interfaces. */
const RECIPE_TYPES = [
  'ActivityChanges', 'ActivityDeviceChoice', 'ActivityId', 'ActivityStep', 'ActivitySummary', 'Attention', 'AttentionKey', 'Change', 'CheckSources',
  'CommandChange', 'CommandCode', 'CommandSummary', 'CommandTuningAnswer', 'DeviceChanges', 'DeviceId', 'DeviceSettingsAnswer', 'DeviceSummary',
  'Effect', 'EntryPlace', 'Favourite', 'KeyAction', 'KeyAnswer', 'KeyBinder', 'KeyPlace', 'KeyPlaceSummary', 'KeySurface', 'LearnedCapture', 'LearnedDevice', 'LearnedInputs', 'LearnedPower', 'MemberChanges', 'Movable',
  'NewActivity', 'NewDevice', 'NewSequence', 'NewSubscreen', 'Owner', 'Place', 'PressAnswer', 'Problem', 'ProblemCode', 'QuestionSources',
  'RefusalReason', 'RemoteSettingAnswer', 'Removable', 'SavedDelayFound', 'SavedDelayKind', 'ScreenAnswer', 'ScreenEntryAnswer', 'ScreenItem', 'SendingAnswer', 'SequenceAnswer', 'SequenceId',
  'SequenceStep', 'SequenceStepAnswer', 'SequenceSummary', 'SettingAnswer', 'SettingKind',
];

/** A person's device library, `library` on the main entry: the names that exist at run time. */
const LIBRARY_VALUES = [
  'SOURCE_NAME', 'atSource', 'behind', 'check', 'codeOrigins', 'compare', 'copyOnto', 'duplicate', 'fromCatalogue', 'notOnShelf',
  'onShelf', 'open', 'putOnShelf', 'rename', 'replace', 'replacing', 'shelfSource', 'takeFromSource',
];

/** A person's device library, `library` on the main entry: the types and interfaces. */
const LIBRARY_TYPES = [
  'AtSource', 'BehindDevice', 'CodeOrigin', 'Comparison', 'Copied', 'Difference', 'Entry', 'EntryDevice', 'EntryProblem', 'Laid',
  'Layout', 'LayoutKey', 'LayoutScreenEntry', 'NotOnShelf', 'Put', 'PutOptions', 'Replacement',
];

/** What the Node entry adds to the main entry: the names that exist at run time. */
const NODE_VALUES = [
  'NODE_RESOURCES', 'archiveAt', 'archiveManifest', 'archiveProtocols', 'archiveSourceAt', 'carryCodes', 'catalogueByRhythm', 'catalogueCommands',
  'catalogueDevice', 'catalogueDriving', 'catalogueManufacturers', 'catalogueModels', 'catalogueRules',
  'codeIndex', 'folderCache', 'rawCaptureDevice', 'rawCaptureLine', 'rawDerivedState', 'segmentLengthsModule', 'statedSha256',
];

/** What the Node entry adds to the main entry: the types and interfaces, which only the source shows. */
const NODE_TYPES: string[] = [];

/** Every subpath `package.json` exports, `.` the main entry. */
const SUBPATHS = [
  '.', './node', './build', './internal',
];

test('the main entry exports exactly its list, by explicit names', async () => {
  const names = entryNames(ENTRY);
  assert.deepEqual(names.starExports, [], 'an export * makes every name of a module public by default');
  assert.deepEqual(names.values, VALUES);
  assert.deepEqual(names.types, TYPES);
  // The loaded module agrees with the reading of its source.
  assert.deepEqual(Object.keys(await import(ENTRY.href)).sort(), VALUES);
});

test('the Harmony Touch on the main entry is its view, by explicit names, and no composer', async () => {
  const names = entryNames(TOUCH);
  assert.deepEqual(names.starExports, []);
  assert.deepEqual(names.values, TOUCH_VALUES);
  assert.deepEqual(names.types, TOUCH_TYPES);
  const { harmonyTouch } = await import(ENTRY.href) as { harmonyTouch: Record<string, unknown> };
  assert.deepEqual(Object.keys(harmonyTouch).sort(), TOUCH_VALUES);
  // The control: the composers are on `./build`'s namespace of the same name, so this is a boundary and not a loss.
  const build = await import('../../src/build.ts');
  assert.equal(typeof build.harmonyTouch.composeTouchDeviceOfRow, 'function');
  assert.equal(harmonyTouch['composeTouchDeviceOfRow'], undefined);
});

test('a Harmony Touch\'s setup file of the earlier form is on no entry an application imports, only in its own namespace on ./internal', async () => {
  // Decision 43: the converter and the tests that rebuild what was sent to a remote read it; no build an application
  // reaches does. So neither `harmonyTouch` namespace carries its reader or its builder, and the main entry has no name of it.
  const build = await import('../../src/build.ts') as unknown as { harmonyTouch: Record<string, unknown> };
  const main = await import(ENTRY.href) as { harmonyTouch: Record<string, unknown> } & Record<string, unknown>;
  for (const name of ['readEarlierTouchSetupFile', 'buildEarlierTouchDocuments', 'setupOfEarlierSetupFile', 'readTouchSetupFile']) {
    assert.equal(build.harmonyTouch[name], undefined, `./build: ${name}`);
    assert.equal(main.harmonyTouch[name], undefined, `main: ${name}`);
    assert.equal(main[name], undefined, `main: ${name}`);
  }
  assert.equal(main['earlierTouchSetupFile'], undefined);
  // The control: the namespace on ./internal carries them, so the names looked for above are the right ones.
  const internal = await import('../../src/internal.ts') as unknown as { earlierTouchSetupFile: Record<string, unknown> };
  assert.equal(typeof internal.earlierTouchSetupFile['readEarlierTouchSetupFile'], 'function');
  assert.equal(typeof internal.earlierTouchSetupFile['buildEarlierTouchDocuments'], 'function');
  // The application's builder of a document of version 2 is on ./build's namespace.
  assert.equal(typeof build.harmonyTouch['buildTouchDocuments'], 'function');
});

test('the document toolkit on the main entry is its own list, by explicit names', async () => {
  const names = entryNames(RECIPE);
  assert.deepEqual(names.starExports, []);
  assert.deepEqual(names.values, RECIPE_VALUES);
  assert.deepEqual(names.types, RECIPE_TYPES);
  const { recipe } = await import(ENTRY.href) as { recipe: Record<string, unknown> };
  assert.deepEqual(Object.keys(recipe).sort(), RECIPE_VALUES);
});

test('a person\'s device library on the main entry is its namespace, by explicit names', async () => {
  const names = entryNames(LIBRARY);
  assert.deepEqual(names.starExports, []);
  assert.deepEqual(names.values, LIBRARY_VALUES);
  assert.deepEqual(names.types, LIBRARY_TYPES);
  const { library } = await import(ENTRY.href) as { library: Record<string, unknown> };
  assert.deepEqual(Object.keys(library).sort(), LIBRARY_VALUES);
});

test('the Node entry is the main entry whole and its own list', async () => {
  const names = entryNames(NODE);
  // The one export * is the main entry, whose names are its own list.
  assert.deepEqual(names.starExports, ['./index.ts']);
  assert.deepEqual(names.values, NODE_VALUES);
  assert.deepEqual(names.types, NODE_TYPES);
  assert.deepEqual(Object.keys(await import(NODE.href)).sort(), [...VALUES, ...NODE_VALUES].sort());
});

test('the package exports exactly its list of subpaths', () => {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as { exports: Record<string, string> };
  assert.deepEqual(Object.keys(manifest.exports), SUBPATHS);
});
