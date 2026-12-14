/**
 * `@freeharmony-sdk/remote/write`, held to a list: the configuration write and the Touch's sync as
 * functions an application calls. A new name on the write subpath is a line in this file's diff, the rule
 * `packages/usb/test/package/surface.test.ts` keeps for `@freeharmony-sdk/usb/write`, and so is one taken away.
 *
 * **And the write is on no other entry.** A write function is never on a main entry, so an
 * application that only reads imports `@freeharmony-sdk/remote` and never meets one; this asks every entry
 * `package.json` exports, read from the manifest rather than listed here, so a subpath added there is checked
 * without an edit here.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { entryNames } from '@freeharmony-sdk/testkit/surface';

const WRITE = new URL('../../src/write.ts', import.meta.url);
const MANIFEST = new URL('../../package.json', import.meta.url);

/** The write subpath: the names that exist at run time. */
const WRITE_VALUES = [
  'ADOPTED_CONFIG_WRITE_MODELS', 'ADOPTED_FIRMWARE_MODELS', 'ADOPTED_WRITE_MODELS', 'CLOCK_MODELS', 'CLOCK_UNITS', 'CONFIG_WRITE_MODELS', 'CONFIG_WRITE_UNITS', 'ClockRefusal', 'ClockStopped', 'ConfigWriteRefusal', 'ConfigWriteStopped', 'DocumentsNotReadError', 'FIRMWARE_INSTALL_UNITS', 'FirmwareInstallRefusal', 'FirmwareInstallStopped', 'RECOVERY', 'RemoteDiffers', 'SAVED_DELAYS_CLEAR_MODELS', 'SAVED_DELAYS_CLEAR_UNITS', 'SYNC_ENDINGS', 'SYNC_LINES', 'SYNC_STATES', 'SavedDelaysClearRefusal', 'SavedDelaysClearStopped', 'TOUCH_SYNC_UNITS', 'TouchReadBackRefusal', 'TouchReadBackStopped',
  'adoptTouch', 'adoptionAnswer', 'answerTouchSync', 'assertTouchSyncAllowed', 'clearSavedDelays', 'clearTouchReadBack', 'clockFields', 'installFirmware', 'learnCode', 'prepareSet', 'pretendFileReader', 'pretendReader', 'pretendRemote', 'readBackTouchDocument', 'readHeld', 'repairRemote', 'resetRemote', 'setClock', 'syncDocument', 'syncIsBuilt', 'writeConfiguration',
];

/** The write subpath: the types and interfaces, which only the source shows. */
const WRITE_TYPES = [
  'AdoptedAttachedLearner', 'AdoptedClockSet', 'AdoptedConfigWrite', 'AdoptedConfigWriteModelName', 'AdoptedDocumentKeeper', 'AdoptedFileKeeper', 'AdoptedFirmwareInstall', 'AdoptedFirmwareModelName', 'AdoptedKeeper', 'AdoptedPretendRemote', 'AdoptedSavedDelaysClear', 'AdoptedUnit', 'AdoptedWriteModelName', 'AdoptionAnswer', 'AttachedLearner', 'AttachedRemote', 'AttachedToRead', 'ClockModelName', 'ClockResult', 'ClockSet', 'ClockSetter', 'ClockUnitLabel', 'CompiledKeeper', 'ConfigWrite', 'ConfigWriteModel', 'ConfigWriteModelName', 'ConfigWriteResult', 'ConfigWriteStamp',
  'ConfigWriteStep', 'ConfigWriteUnit', 'ConfigWriteUnitLabel', 'DelaysClearer', 'DocumentKeeper', 'FileKeeper', 'FirmwareInstall', 'FirmwareInstallResult', 'FirmwareInstallStep', 'FirmwareInstallUnitLabel', 'FirmwareInstaller', 'FirmwareStep', 'Held', 'HeldConfiguration', 'HeldDocuments', 'HeldReadOptions', 'InstalledVersion', 'LearnRemote', 'LearnRequest', 'LearnedCode', 'LiveSettingsReport', 'PretendFailure', 'PretendHeard', 'PretendOptions', 'PretendRead', 'PretendRemote', 'ReadableRemote', 'RemoteKeeper', 'RemoteRepair', 'RemoteRepairResult', 'RemoteRepairStep', 'RemoteReset', 'RemoteResetResult', 'RemoteResetStep', 'RemoteResetStepName', 'SavedDelaysClear', 'SavedDelaysClearModelName', 'SavedDelaysClearUnitLabel', 'SavedDelaysCleared', 'SavedDelaysStep', 'SetAnswer', 'SyncAttention', 'SyncEnding', 'SyncEvent',
  'SyncOutcome', 'SyncPhase', 'SyncRemote', 'SyncRequest', 'SyncState', 'TouchAdoption', 'TouchAdoptionResult', 'TouchReadBack', 'TouchReadBackExchange', 'TouchReadBackOptions', 'TouchReadBackRun', 'TouchSet', 'TouchSyncMode', 'TouchSyncOutcome', 'TouchSyncRun', 'UnitRecords',
  'UnrecordedConfigWrite', 'UnrecordedKeeper', 'UnrecordedRead', 'UnrecordedTarget',
];

/** The functions that write to a remote, which no entry but the write subpath may offer. */
const WRITERS = ['writeConfiguration', 'answerTouchSync', 'syncDocument', 'adoptTouch', 'readBackTouchDocument', 'clearTouchReadBack', 'learnCode', 'installFirmware', 'clearSavedDelays', 'resetRemote', 'repairRemote', 'setClock'];

test('the write subpath exports exactly its list, by explicit names', async () => {
  const names = entryNames(WRITE);
  assert.deepEqual(names.starExports, [], 'an export * makes every name of a module public by default');
  assert.deepEqual(names.values, WRITE_VALUES);
  assert.deepEqual(names.types, WRITE_TYPES);
  assert.deepEqual(Object.keys(await import(WRITE.href)).sort(), WRITE_VALUES);
});

test('the write functions are on the write subpath and on no other entry', async () => {
  const exports = (JSON.parse(readFileSync(MANIFEST, 'utf8')) as { exports: Record<string, string> }).exports;
  assert.equal(exports['./write'], './src/write.ts');
  for (const [subpath, file] of Object.entries(exports)) {
    const entry = (await import(new URL(`../../${file}`, import.meta.url).href)) as Record<string, unknown>;
    for (const name of WRITERS) {
      // The control is the write subpath itself, which has to offer both, so the loop is not vacuous.
      assert.equal(typeof entry[name] === 'function', subpath === './write', `${name} on ${subpath}`);
    }
  }
});
