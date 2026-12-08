/**
 * Reset a bench Harmony 600, 650, 665, 700 or the spare Harmony One: the firmware file installed where one is given, the
 * model's empty document or another written through the unit's adoption record, and every delay the remote saved for
 * itself cleared where the model saves any. A thin script over `resetRemote`, `@freeharmony-sdk/remote/write`.
 *
 * **With `--repair`** it repairs instead, `repairRemote`: a remote in safe mode has the copy of firmware it keeps put
 * back, and keeps its configuration where that copy is the version its record states, or is given the document after
 * it otherwise. `--repair` takes no `--firmware`.
 *
 *   node packages/remote/bin/reset-remote.ts --unit h700 [--firmware <firmware.zip>] [--document <file>]
 *   HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 HARMONY_SETTINGS_WRITE=1 \
 *     [HARMONY_FIRMWARE_STAGE=1 HARMONY_FIRMWARE_REINSTALL=1] \
 *     node packages/remote/bin/reset-remote.ts --unit h700 [--firmware <firmware.zip>] [--document <file>] --commit
 *
 * Without `--document` the remote is left with the model's empty document, `recipe.create`, the reset to nothing;
 * with one, the person's own, read in before. Either is kept in the run's folder as `document.json`, and a run that
 * stops is run again with that file as `--document`, since an empty document made again takes a new id and builds
 * other bytes than the write that stopped. Without `--firmware` no firmware step is taken. The configuration goes
 * through the unit's adoption record in the lab's `adopted/<unit>.json` on the fast route, as an application's sync
 * does, and the record the reset returns replaces the stored one, the old one beside it as `.before`.
 *
 * Without `--commit` every step runs as a dry run and nothing that changes the remote is sent. Every run gets a folder
 * of its own in the lab's `reads/`: the journal, every line of every step, the configuration built, and on a commit the
 * staging region and the settings store as they were found, each written there before its step changes them.
 *
 * The unit is the one `--unit` names, compared by its identity block with the lab's `units/<label>.txt` by the firmware
 * and saved delays steps and with its record by the configuration step. The rails, the flags and the remote's own
 * checks are each step's own, and nothing here relaxes one.
 */
import {
  appendFileSync,
  closeSync,
  copyFileSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  writeFileSync,
  writeSync,
} from 'node:fs';
import { join } from 'node:path';

import { LAB, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';
import { localTimestamp, recipe } from '@freeharmony-sdk/config/node';
import { HarmonyRemote, RailError, listHarmony, openHarmony, unitIdentityFromText } from '@freeharmony-sdk/usb';

import { readAdoptionRecord, type AdoptionRecord } from '../src/adopt.ts';
import {
  FIRMWARE_INSTALL_UNITS,
  FirmwareInstallRefusal,
  SAVED_DELAYS_CLEAR_UNITS,
  SavedDelaysClearRefusal,
  SavedDelaysClearStopped,
  repairRemote,
  resetRemote,
  type DelaysClearer,
  type FirmwareInstaller,
} from '../src/write.ts';

const cli = commandLine({
  usage: [
    'usage: node packages/remote/bin/reset-remote.ts --unit <label> [--firmware <firmware.zip>] [--document <file>]',
    '       HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 HARMONY_SETTINGS_WRITE=1 \\',
    '         [HARMONY_FIRMWARE_STAGE=1 HARMONY_FIRMWARE_REINSTALL=1] \\',
    '         node packages/remote/bin/reset-remote.ts --unit <label> [--firmware <firmware.zip>] [--document <file>] --commit',
    '       node packages/remote/bin/reset-remote.ts --unit <label> --repair [--document <file>] [--commit]',
  ].join('\n'),
  values: ['unit', 'firmware', 'document'],
  flags: ['commit', 'repair'],
});

const unit = cli.value('unit');
const firmwarePath = cli.value('firmware');
const documentPath = cli.value('document');
const commit = cli.flag('commit');
const repair = cli.flag('repair');

if (unit === undefined) fail(`--unit names the unit, one of ${FIRMWARE_INSTALL_UNITS.join(', ')}`);
if (LAB === undefined) fail('no lab directory found; set HARMONY_LAB');
if (repair && firmwarePath !== undefined) fail('--repair puts back the copy the remote keeps, so it takes no --firmware');

const recorded = unitIdentity(unit);
if (recorded === undefined) fail(`the lab has no recorded identity at ${unitIdentityPath(unit)}`);

const recordPath = join(LAB, 'adopted', `${unit}.json`);
if (!existsSync(recordPath)) fail(`no adoption record ${recordPath}; adopt the unit first with adopt-remote.ts --unit ${unit}`);

// Read back through the checks a sync makes itself, so a damaged record is refused before anything opens.
const record = readAdoptionRecord(JSON.parse(readFileSync(recordPath, 'utf8')));

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const folder = join(LAB, 'reads', `${stamp}-${unit}-${repair ? 'repair' : 'reset'}`);
mkdirSync(folder, { recursive: true });

const journal = join(folder, 'journal.txt');

/** Every line to the terminal and to the journal, as it happens, so a run that stops leaves its record. */
function line(text: string): void {
  process.stdout.write(`${text}\n`);
  appendFileSync(journal, `${new Date().toISOString()} ${text}\n`);
}

/** The one remote attached, opened through the guarded transport, for the firmware and saved delays steps. */
async function open(): Promise<FirmwareInstaller & DelaysClearer> {

  const attached = await listHarmony();
  if (attached.length !== 1) throw new Error(`${attached.length} remotes are attached; attach only the one`);

  const found = attached[0] as { productId: number; path: string | undefined };
  const transport = await openHarmony(found.path === undefined
    ? { productId: found.productId }
    : { productId: found.productId, path: found.path });

  // The architecture is the remote's own answer, not pinned: a Harmony One goes through here as well as the 600,
  // 650, 665 and 700, and the address rules of every read after this one follow from it.
  const remote = new HarmonyRemote(transport, { timeoutMs: 2000 });

  try {
    await remote.getVersion();
  } catch (error) {
    await remote.close().catch(() => undefined);
    throw error;
  }

  return remote;

}

/** Bytes written to the run's folder under `name` and flushed to disk before the step goes on. */
function keepInFolder(name: string): (bytes: Uint8Array) => Promise<void> {
  return async (bytes) => {

    const path = join(folder, name);
    const handle = openSync(path, 'wx');

    try {
      writeSync(handle, bytes);
      fsyncSync(handle);
    } finally {
      closeSync(handle);
    }

    line(`backup: ${path}`);

  };
}

/**
 * The record to keep from now on in place of the one stored; nothing where they are the same. The one it replaces goes
 * beside it with the moment where `history` asks, after a write.
 */
function storeRecord(next: AdoptionRecord, history = false): void {

  const text = `${JSON.stringify(next, null, 2)}\n`;
  if (readFileSync(recordPath, 'utf8') === text) return;

  if (history) copyFileSync(recordPath, `${recordPath}.${new Date().toISOString().replace(/[:.]/g, '')}.before`);
  writeFileSync(recordPath, text);

}

const document = documentPath === undefined
  ? recipe.create({ name: record.model, skin: record.skin })
  : recipe.open(JSON.parse(readFileSync(documentPath, 'utf8')));

// The document kept beside the journal, so a run that stops part way through its write is run again with the same
// one: the empty document takes a new id each time it is made, and the id is built into the configuration, so a new
// one builds other bytes than the write that stopped was sending, and the rerun cannot recognise that write's blocks.
const keptDocument = join(folder, 'document.json');
writeFileSync(keptDocument, `${JSON.stringify(document, null, 2)}\n`);

const attached = await listHarmony();
if (attached.length !== 1) fail(`${attached.length} remotes are attached; this writes, so it refuses to guess`);

const permittedUnit = unitIdentityFromText(recorded);

line(`reset-remote: unit ${unit}, ${documentPath === undefined ? 'the empty document' : `document ${documentPath}`}`
  + `, ${repair ? 'a repair from the copy the remote keeps' : firmwarePath === undefined ? 'no firmware'
    : `firmware ${firmwarePath}`}${commit ? ', commit' : ', dry run'}`);

const sync = {
  remote: {
    kind: 'attached' as const,
    found: attached[0] as (typeof attached)[number],
    keeper: {
      kind: 'adopted' as const,
      record,
      // The build and the record stating its moment, kept before the remote is opened, as an application keeps them.
      keep: (bytes: Uint8Array, about: AdoptionRecord) => {
        writeFileSync(join(folder, 'configuration.built.bin'), bytes);
        storeRecord(about);
      },
    },
  },
  sources: { builtAt: localTimestamp(new Date()) },
  checks: 'fast' as const,
  onEvent: () => undefined,
};

// The saved delays step on a model that saves them; a Harmony One keeps no settings store, so its reset has none.
const savedDelays = !(SAVED_DELAYS_CLEAR_UNITS as readonly string[]).includes(unit) ? undefined : {
  unit,
  permittedUnit,
  open,
  keepBackup: keepInFolder('settings-store-as-found.bin'),
};

try {

  if (repair) {

    const repaired = await repairRemote({
      document,
      sync,
      firmware: {
        unit,
        permittedUnit,
        open,
      },
      ...(savedDelays === undefined ? {} : { savedDelays }),
      line,
      commit,
    });

    // A repair that wrote the document returns the record to keep, as a reset does; one that kept the configuration
    // leaves the stored record as it is.
    const configuration = repaired.reset?.configuration;
    if (commit && configuration?.record !== undefined) storeRecord(configuration.record, configuration.result === 'written');

    line(`outcome: ${repaired.outcome}, the copy ${repaired.copy}, the record ${repaired.recordFirmware}, `
      + `${repaired.configurationKept ? 'configuration kept' : 'document written'}`
      + `${repaired.message === undefined ? '' : `: ${repaired.message}`}`);

    if (repaired.outcome === 'stopped') process.exit(2);
    process.exit(0);

  }

  const result = await resetRemote({
    document,
    sync,
    ...(firmwarePath === undefined ? {} : {
      firmware: {
        unit,
        permittedUnit,
        firmwareFile: new Uint8Array(readFileSync(firmwarePath)),
        open,
        keepBackup: keepInFolder('staging-region-as-found.bin'),
      },
    }),
    ...(savedDelays === undefined ? {} : { savedDelays }),
    line,
    commit,
  });

  // The record to keep from now on, after the configuration step of a commit, whatever its outcome.
  const after = result.configuration?.record;
  if (commit && after !== undefined) storeRecord(after, result.configuration?.result === 'written');

  line(`outcome: ${result.outcome}${result.message === undefined ? '' : `: ${result.message}`}`);

  if (result.outcome === 'stopped') {
    if (commit) line(`to run it again, give the same document: --document ${keptDocument}`);
    process.exit(2);
  }

} catch (error) {

  if (error instanceof FirmwareInstallRefusal || error instanceof SavedDelaysClearRefusal || error instanceof RailError) {
    line(`refused: ${error.message}`);
    process.exit(1);
  }

  if (error instanceof SavedDelaysClearStopped) {
    line(`stopped: ${error.message}`);
    process.exit(2);
  }

  throw error;

}
