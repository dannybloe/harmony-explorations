/**
 * `@freeharmony-sdk/remote`'s main entry, held to a list: a new public name is a
 * line in this file's diff, and so is one taken away. The list is read off the entry's source,
 * `@freeharmony-sdk/testkit/surface`, which shows the types a loaded module does not, and the loaded module is held to the
 * same values, so a reading of the source that missed a name fails here.
 *
 * An application reads a configuration off a remote through this entry; the reader module whole is `./read`,
 * adopting a user's own remote is `./adopt`, filing a read in the lab is `./file`, writing one to a remote is
 * `./write`, and the Touch answerer's inner steps this repository's tests hold kept runs against are `./internal`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { entryNames } from '@freeharmony-sdk/testkit/surface';

const ENTRY = new URL('../../src/index.ts', import.meta.url);
const MANIFEST = new URL('../../package.json', import.meta.url);

/** The main entry's names that exist at run time. */
const VALUES = [
  'BATTERY_CURVE_GROUP', 'BATTERY_CUT_OFFS', 'BatteryReadRefusal', 'FIRMWARE_PLACES', 'FirmwareCheckError',
  'FirmwareFetchError', 'FirmwareFileError', 'FirmwareReadRefusal', 'LOW_BATTERY_LEVEL', 'LiveSettingsRefusal', 'ONE_LIVE_ADDRESSES',
  'PROFILES', 'ReadError', 'STORED_FIRMWARE_PLACES', 'SUPPORTED_FIRMWARE', 'batteryCurveOf', 'batteryCutOffOf', 'batteryLevel',
  'fetchSupportedFirmware', 'firmwareAddress', 'firmwareFileName', 'isSupportedFirmware', 'judgeBattery', 'liveSettingsAgainst', 'oneClockTime', 'packFirmware', 'profileFor', 'readBattery',
  'readConfig', 'readFileFamilyFirmware', 'readFirmware', 'readOneLiveSettings', 'readStoredFirmware', 'supportedFirmwareOf', 'takeLiveSettings', 'unpackFirmware',
];

/** The main entry's types and interfaces, which only the source shows. */
const TYPES = [
  'BatteryCutOff', 'BatteryJudgement', 'BatteryOptions', 'BatteryReader', 'BatteryState', 'ConfigRead', 'ConfigReader',
  'FetchedFirmware', 'FirmwareCache', 'FirmwareDescription', 'FirmwareFacts', 'FirmwareFetchOptions', 'FirmwareFile', 'FirmwareOrigin', 'FirmwarePlace', 'FirmwareReadOptions',
  'FirmwareReader', 'FirmwareSource', 'LiveSettingFound', 'LiveSettingName', 'LiveSettingsReader', 'OneLiveAddresses', 'OneLiveSettings', 'ReadOptions',
  'ReadProgress', 'RemoteProfile', 'SavedFirmware', 'SupportedFirmware', 'UnpackedFirmware',
];

/** The adoption subpath, `./adopt`, an explicit list like the main entry's: its module also holds what the sync shares. */
const ADOPT = new URL('../../src/adopt.ts', import.meta.url);
const ADOPT_VALUES = [
  'ADOPTABLE_MODELS', 'ADOPTION_RECORD_KIND', 'ADOPTION_RECORD_VERSION', 'AdoptionError', 'adoptFileBasedRemote',
  'adoptRemote', 'holdsWhatItsRecordSays', 'leftOutOfBackup', 'listAttached', 'readAdoptionRecord', 'remoteModel',
];
const ADOPT_TYPES = [
  'AdoptedContent', 'AdoptedDocument', 'AdoptedPicture', 'AdoptionReader', 'AdoptionReason', 'AdoptionRecord',
  'AttachedToCheck', 'CheckableRemote', 'LeftOutOfBackup', 'ListedRemote', 'RecordCheckOptions', 'RecordHeld',
  'RecordHeldAnswer', 'RemoteModel', 'RemoteOpener',
];

/**
 * The service's subpath, `./logitech`: Logitech's service as a source of devices, an explicit list, off the main entry
 * since it reaches the network with the person's own sign in.
 */
const LOGITECH = new URL('../../src/logitech.ts', import.meta.url);
const LOGITECH_VALUES = [
  'LOGITECH_SOURCE_NAME', 'logitechServiceSource',
];
const LOGITECH_TYPES = [
  'LogitechCredentials', 'LogitechServiceOptions',
];

/**
 * The answerer's inner steps, `./internal`: the answer rule, the line a write of answers is sent as and the two readers
 * of a request list, for the tests of this package and the bench's that hold a kept sync against them. An explicit
 * list, so a name that joins it is a line in this diff, and none of them on the main entry.
 */
const INTERNAL = new URL('../../src/internal.ts', import.meta.url);
const INTERNAL_VALUES = [
  'answerOf', 'answersLine', 'favouritesAskedIn', 'picturesAskedIn',
];
const INTERNAL_TYPES = [
  'PreparedSet', 'RemoteRequest', 'WrittenAnswer',
];

/**
 * Every subpath `package.json` exports, `.` the main entry. `./adopt`: adopting a user's own remote, held to its list
 * here. `./write`: the configuration write and the Touch's sync as functions an application calls, held to their own
 * list in `write-surface.test.ts`. `./logitech`: Logitech's service as a source of devices, held to its list here.
 * `./internal`: the answerer's inner steps for this repository's tests, held to its list here.
 */
const SUBPATHS = [
  '.', './read', './adopt', './file', './write', './logitech', './internal',
];

test('the main entry exports exactly its list, by explicit names', async () => {
  const names = entryNames(ENTRY);
  assert.deepEqual(names.starExports, [], 'an export * makes every name of a module public by default');
  assert.deepEqual(names.values, VALUES);
  assert.deepEqual(names.types, TYPES);
  // The loaded module agrees with the reading of its source.
  assert.deepEqual(Object.keys(await import(ENTRY.href)).sort(), VALUES);
});

test('the adoption subpath exports exactly its list, by explicit names, and the main entry none of them', async () => {
  const names = entryNames(ADOPT);
  assert.deepEqual(names.starExports, []);
  assert.deepEqual(names.values, ADOPT_VALUES);
  assert.deepEqual(names.types, ADOPT_TYPES);
  assert.deepEqual(Object.keys(await import(ADOPT.href)).sort(), ADOPT_VALUES);
  // Off the main entry, which an application loads to read without what adopting needs.
  const main = entryNames(ENTRY);
  for (const name of [...ADOPT_VALUES, ...ADOPT_TYPES]) {
    assert.ok(!main.values.includes(name) && !main.types.includes(name), name);
  }
});

test('the service subpath exports exactly its list, by explicit names, and the main entry none of them', async () => {
  const names = entryNames(LOGITECH);
  assert.deepEqual(names.starExports, []);
  assert.deepEqual(names.values, LOGITECH_VALUES);
  assert.deepEqual(names.types, LOGITECH_TYPES);
  assert.deepEqual(Object.keys(await import(LOGITECH.href)).sort(), LOGITECH_VALUES);
  const main = entryNames(ENTRY);
  for (const name of [...LOGITECH_VALUES, ...LOGITECH_TYPES]) {
    assert.ok(!main.values.includes(name) && !main.types.includes(name), name);
  }
});

test('the internal subpath exports exactly its list, by explicit names, and the main entry none of them', async () => {

  const names = entryNames(INTERNAL);

  assert.deepEqual(names.starExports, []);
  assert.deepEqual(names.values, INTERNAL_VALUES);
  assert.deepEqual(names.types, INTERNAL_TYPES);
  assert.deepEqual(Object.keys(await import(INTERNAL.href)).sort(), INTERNAL_VALUES);

  const main = entryNames(ENTRY);

  for (const name of [...INTERNAL_VALUES, ...INTERNAL_TYPES]) {
    assert.ok(!main.values.includes(name) && !main.types.includes(name), name);
  }

});

test('the package exports exactly its list of subpaths', () => {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as { exports: Record<string, string> };
  assert.deepEqual(Object.keys(manifest.exports), SUBPATHS);
});
