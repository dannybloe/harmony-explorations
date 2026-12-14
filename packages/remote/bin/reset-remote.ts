/**
 * Reset a bench Harmony 600, 650, 665, 700, the spare Harmony One, or a bench Harmony 300 or 350: the firmware file
 * installed where one is given, every delay the remote saved for itself cleared where the model saves any, and the
 * model's empty document or another written through the unit's adoption record, in that order. A thin script over
 * `resetRemote`, `@freeharmony-sdk/remote/write`.
 *
 * **With `--repair`** it repairs instead, `repairRemote`: a remote in safe mode has the copy of firmware it keeps put
 * back, and keeps its configuration where that copy is the version its record states, or is given the document after
 * it otherwise. `--repair` takes no `--firmware`.
 *
 *   node packages/remote/bin/reset-remote.ts --unit h700 [--firmware <firmware.zip>] [--document <file>]
 *   node packages/remote/bin/reset-remote.ts --unit h650 --repair --by-record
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
 * and saved delays steps and with its record by the configuration step. **With `--by-record`** every step goes through
 * the unit's adoption record, as an application's reset or repair of a person's own remote does: the firmware and
 * saved delays steps judge the record's model, build and identity, `AdoptedFirmwareInstall` and
 * `AdoptedSavedDelaysClear`, in place of the bench label. The rails, the flags and the remote's own checks are each
 * step's own, and nothing here relaxes one.
 *
 * **The Harmony 300 and 350**, `--unit h300` or `--unit h350`, the units of the library's `FILE_FAMILY_UNITS`, are reset
 * by the configuration step alone, written through their adoption record by the file write behind `syncDocument`, so a
 * commit needs `HARMONY_ENABLE_WRITES=1 HARMONY_FILE_WRITE=1`. The remote is found as `file-family-sync.ts` finds it,
 * on the file based family's list by its product id, and opened by the sync through the file protocol's own guard,
 * never through `openHarmony`, which refuses it. There is no firmware step, since their firmware install is not built
 * and needs a decision of its own, so `--firmware` is refused; no saved delays step, since nothing a person does writes
 * their settings store, `reference/architectures/harmony-300-350/memory.md`; and `--repair` is refused, since a repair
 * there is an install from a firmware file, and that install is not built. The dry run reads only.
 *
 * **Ctrl-C asks the run to stop**, which the library honours only before anything changes the remote or, with no
 * firmware, between the saved delays and the configuration, never once a firmware has begun to go on,
 * `RemoteReset.stop`; a second Ctrl-C ends the process at once and says what the remote may then hold.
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
import {
  HarmonyRemote,
  RailError,
  listFileBasedRemotes,
  listHarmony,
  openHarmony,
  unitIdentityFromText,
} from '@freeharmony-sdk/usb';
import { HARMONY_300_350_PRODUCT_ID } from '@freeharmony-sdk/usb/internal';
import { FILE_FAMILY_UNITS } from '@freeharmony-sdk/usb/write';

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
  type RemoteRepairStep,
  type RemoteResetStep,
  type SyncEvent,
} from '../src/write.ts';

const cli = commandLine({
  usage: [
    'usage: node packages/remote/bin/reset-remote.ts --unit <label> [--firmware <firmware.zip>] [--document <file>]',
    '       HARMONY_ENABLE_WRITES=1 HARMONY_FIRST_WRITE=1 HARMONY_SETTINGS_WRITE=1 \\',
    '         [HARMONY_FIRMWARE_STAGE=1 HARMONY_FIRMWARE_REINSTALL=1] \\',
    '         node packages/remote/bin/reset-remote.ts --unit <label> [--firmware <firmware.zip>] [--document <file>] --commit',
    '       node packages/remote/bin/reset-remote.ts --unit <label> --repair [--document <file>] [--commit]',
    '       --by-record takes the firmware and saved delays steps through the unit\'s adoption record as well',
  ].join('\n'),
  values: ['unit', 'firmware', 'document'],
  flags: ['commit', 'repair', 'by-record'],
});

const unit = cli.value('unit');
const firmwarePath = cli.value('firmware');
const documentPath = cli.value('document');
const commit = cli.flag('commit');
const repair = cli.flag('repair');
const byRecord = cli.flag('by-record');

// The units this resets, from the library's own lists and never a copy: the firmware install's, the Harmony 600, 650,
// 665 and 700 and the spare Harmony One, and the file write's, the Harmony 300 and 350.
const units = [...FIRMWARE_INSTALL_UNITS, ...Object.keys(FILE_FAMILY_UNITS)];

if (unit === undefined) fail(`--unit names the unit, one of ${units.join(', ')}`);
if (!units.includes(unit)) fail(`${unit} is not a unit this resets; the list is ${units.join(', ')}`);
if (LAB === undefined) fail('no lab directory found; set HARMONY_LAB');
if (repair && firmwarePath !== undefined) fail('--repair puts back the copy the remote keeps, so it takes no --firmware');

// A Harmony 300 or 350, which keeps its configuration as a file and is reset by the configuration step alone.
const fileFamily = Object.hasOwn(FILE_FAMILY_UNITS, unit);

if (fileFamily && firmwarePath !== undefined) {
  fail(`${unit} takes no --firmware: installing firmware on a Harmony 300 or 350 is not built, and needs a decision of `
    + 'its own');
}

if (fileFamily && repair) {
  fail(`${unit} takes no --repair: a repair of a Harmony 300 or 350 is an install from a firmware file, `
    + 'and that install is not built');
}

// The recorded identity the firmware and saved delays steps compare the remote's with; a Harmony 300 or 350 takes
// neither step, and its configuration step compares the remote with its adoption record.
const recorded = unitIdentity(unit);
if (recorded === undefined && !fileFamily) fail(`the lab has no recorded identity at ${unitIdentityPath(unit)}`);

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

// Enumerated only, nothing opened: a Harmony 300 or 350 on the file based family's list by its product id, which
// leaves the Harmony Touch on the same list out, and every other remote on the classic list.
const attached = fileFamily
  ? (await listFileBasedRemotes()).filter((found) => found.productId === HARMONY_300_350_PRODUCT_ID)
  : await listHarmony();
if (attached.length !== 1) fail(`${attached.length} remotes are attached; this writes, so it refuses to guess`);

const permittedUnit = recorded === undefined ? new Uint8Array(0) : unitIdentityFromText(recorded);

// The door the firmware and saved delays steps go through: the bench label and its unit file, or with --by-record the
// adoption record, judged as a person's own remote's is.
const door = byRecord
  ? {
    adopted: {
      model: record.model,
      identity: unitIdentityFromText(record.unit),
      firmware: record.firmware,
    },
  }
  : { unit, permittedUnit };

line(`reset-remote: unit ${unit}${byRecord ? ' by its record' : ''}, ${documentPath === undefined ? 'the empty document' : `document ${documentPath}`}`
  + `, ${repair ? 'a repair from the copy the remote keeps' : firmwarePath === undefined ? 'no firmware'
    : `firmware ${firmwarePath}`}${commit ? ', commit' : ', dry run'}`);

// The configuration's keeper: for a Harmony 300 or 350 its record behind the file write, which keeps the file about to
// be written and opens the remote through the file protocol's guard; for the others its record behind the write into
// flash, which keeps the build with the record stating its moment.
const keeper = fileFamily
  ? {
    kind: 'adopted-file' as const,
    record,
    keep: (bytes: Uint8Array) => {
      writeFileSync(join(folder, 'configuration.built.bin'), bytes);
    },
  }
  : {
    kind: 'adopted' as const,
    record,
    // The build and the record stating its moment, kept before the remote is opened, as an application keeps them.
    keep: (bytes: Uint8Array, about: AdoptionRecord) => {
      writeFileSync(join(folder, 'configuration.built.bin'), bytes);
      storeRecord(about);
    },
  };

const sync = {
  remote: {
    kind: 'attached' as const,
    found: attached[0] as (typeof attached)[number],
    keeper,
  },
  sources: { builtAt: localTimestamp(new Date()) },
  checks: 'fast' as const,
  onEvent: () => undefined,
};

// The first Ctrl-C asks the run to stop, honoured where the library says; the second ends the process.
const stop = new AbortController();

process.on('SIGINT', () => {

  if (!stop.signal.aborted) {
    line('interrupted: the run stops before anything changes the remote, or after the saved delays are cleared and '
      + 'before the configuration; once firmware has gone on, the delays and the configuration after it are done first. '
      + 'Ctrl-C again to end at once');
    stop.abort();
    return;
  }

  line('interrupted again: if a firmware install or a write had begun, the remote may hold neither the old nor the new; '
    + `run the reset again with --document ${keptDocument}`);
  process.exit(130);

});

// Where the run is, printed beside the account and marked, and kept out of the journal, which is the account's alone.
// A step is printed when it changes, so a count of bytes does not fill the screen.
let lastStep = '';

/** A sync event in a few words, for the terminal. */
function eventText(event: SyncEvent): string {

  if (event.kind === 'phase') return `phase ${event.phase}`;
  if (event.kind === 'progress') return `${event.phase} ${event.done} of ${event.total}`;
  if (event.kind === 'attention') return `${event.attention}: ${event.message}`;

  return `ended ${event.outcome.result}, the remote ${event.outcome.remote}`;

}

/** A step of the reset or the repair in a few words, a reset's step inside a repair as the reset's own. */
function stepText(at: RemoteResetStep | RemoteRepairStep): string {

  if (at.step === 'reset') return stepText(at.reset);
  if (at.step === 'firmware') return `firmware ${at.install.step}`;
  if (at.step === 'configuration') return `configuration ${eventText(at.event)}`;

  return at.step;

}

/** Print a step of the reset or the repair when it differs from the last printed. */
function onStep(at: RemoteResetStep | RemoteRepairStep): void {

  const text = stepText(at);

  if (text === lastStep) return;

  lastStep = text;
  process.stdout.write(`  [step] ${text}\n`);

}

// The saved delays step on a model that saves them; a Harmony One keeps no settings store, so its reset has none.
const savedDelays = !(SAVED_DELAYS_CLEAR_UNITS as readonly string[]).includes(unit) ? undefined : {
  ...door,
  open,
  keepBackup: keepInFolder('settings-store-as-found.bin'),
};

try {

  if (repair) {

    const repaired = await repairRemote({
      document,
      sync,
      firmware: {
        ...door,
        open,
      },
      ...(savedDelays === undefined ? {} : { savedDelays }),
      line,
      commit,
      stop: stop.signal,
      onStep,
    });

    // A repair that wrote the document returns the record to keep, as a reset does; one that kept the configuration
    // leaves the stored record as it is.
    const configuration = repaired.reset?.configuration;
    if (commit && configuration?.record !== undefined) storeRecord(configuration.record, configuration.result === 'written');

    line(`outcome: ${repaired.outcome}, the copy ${repaired.copy}, the record ${repaired.recordFirmware}, `
      + `${repaired.configurationKept ? 'configuration kept' : 'document written'}`
      + `${repaired.message === undefined ? '' : `: ${repaired.message}`}`);

    if (repaired.outcome === 'stopped' || repaired.outcome === 'stopped as asked') process.exit(2);
    process.exit(0);

  }

  const result = await resetRemote({
    document,
    sync,
    ...(firmwarePath === undefined ? {} : {
      firmware: {
        ...door,
        firmwareFile: new Uint8Array(readFileSync(firmwarePath)),
        open,
        keepBackup: keepInFolder('staging-region-as-found.bin'),
      },
    }),
    ...(savedDelays === undefined ? {} : { savedDelays }),
    line,
    commit,
    stop: stop.signal,
    onStep,
  });

  // The record to keep from now on, after the configuration step of a commit, whatever its outcome.
  const after = result.configuration?.record;
  if (commit && after !== undefined) storeRecord(after, result.configuration?.result === 'written');

  line(`outcome: ${result.outcome}${result.taken === undefined ? '' : `, steps taken: ${result.taken.length === 0
    ? 'none' : result.taken.join(', ')}`}${result.message === undefined ? '' : `: ${result.message}`}`);

  if (result.outcome === 'stopped' || result.outcome === 'stopped as asked') {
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
