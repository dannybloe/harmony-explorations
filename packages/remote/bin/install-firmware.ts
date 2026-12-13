/**
 * Install a firmware file on a Harmony One, 600, 650, 665 or 700, a bench unit by its label or a remote through its
 * adoption record, or bring one in safe mode back from the image it holds staged. The file is a zip as `read-firmware.ts` keeps a dump, the lab's `firmware/files/` holds one per image
 * known, and only the firmware the libraries support on the remote's model is installed. A thin script over `installFirmware`, `@freeharmony-sdk/remote/write`.
 *
 *   node packages/remote/bin/install-firmware.ts --unit h700 --file <firmware.zip>
 *   HARMONY_ENABLE_WRITES=1 HARMONY_FIRMWARE_STAGE=1 HARMONY_FIRMWARE_REINSTALL=1 \
 *     node packages/remote/bin/install-firmware.ts --unit h700 --file <firmware.zip> --commit
 *   node packages/remote/bin/install-firmware.ts --adopted h650 --file <firmware.zip>
 *
 * An install is always followed by a configuration written: the remote's own read in before, or the reset's.
 * This script does not write one; `write-config.ts` does, after it.
 *
 * Without `--file` it brings a remote in safe mode back from what it holds staged, which needs
 * `HARMONY_FIRMWARE_REINSTALL=1` with `HARMONY_ENABLE_WRITES=1` alone.
 *
 * Without `--commit` it reads the remote and says what it would send, and sends nothing that changes it. Every run
 * gets a folder of its own in the lab's `reads/`: the journal, every line the install reports, and on a commit that
 * stages, the staging region as it was found, read twice and identical and written there before anything is erased.
 * That file is the way back: the image in it goes back through the bench's `packages/usb/bin/reinstall-firmware.ts`,
 * which stages a raw image with `--image` and `--backup`.
 *
 * `--unit` names a bench unit, compared by its identity block with the lab's `units/<label>.txt`; the list of labels is
 * the library's, `FIRMWARE_INSTALL_UNITS`. `--adopted` names a unit's adoption record, the lab's
 * `adopted/<label>.json`, whose model, build and identity the install judges as it would a person's own remote's,
 * `ADOPTED_FIRMWARE_MODELS`. The rails, the flags and the remote's own checks are `installFirmware`'s and
 * `HarmonyRemote`'s, and nothing here relaxes one.
 *
 * **Ctrl-C asks the install to stop**, which the library honours only before the first command that changes the
 * remote, `FirmwareInstall.stop`, and not after it, since the staging region is blank between its erase and its write;
 * a second Ctrl-C ends the process at once and says what the remote may then hold.
 */
import { appendFileSync, closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, writeSync } from 'node:fs';
import { join } from 'node:path';

import { LAB, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';
import { HarmonyRemote, RailError, listHarmony, openHarmony, unitIdentityFromText } from '@freeharmony-sdk/usb';

import { readAdoptionRecord } from '../src/adopt.ts';
import {
  FIRMWARE_INSTALL_UNITS,
  FirmwareInstallRefusal,
  FirmwareInstallStopped,
  installFirmware,
  type FirmwareInstallStep,
  type FirmwareInstaller,
} from '../src/write.ts';

const cli = commandLine({
  usage: [
    'usage: node packages/remote/bin/install-firmware.ts --unit <label> | --adopted <label> [--file <firmware.zip>]',
    '       HARMONY_ENABLE_WRITES=1 HARMONY_FIRMWARE_STAGE=1 HARMONY_FIRMWARE_REINSTALL=1 \\',
    '         node packages/remote/bin/install-firmware.ts --unit <label> | --adopted <label> [--file <firmware.zip>] --commit',
  ].join('\n'),
  values: ['unit', 'adopted', 'file'],
  flags: ['commit'],
});

const unit = cli.value('unit');
const adoptedUnit = cli.value('adopted');
const filePath = cli.value('file');
const commit = cli.flag('commit');

if ((unit === undefined) === (adoptedUnit === undefined)) {
  fail(`give one of --unit, a bench unit of ${FIRMWARE_INSTALL_UNITS.join(', ')}, and --adopted, a unit's adoption record`);
}

if (LAB === undefined) fail('no lab directory found; set HARMONY_LAB');

// The one of the two the command line named, so the run's folder and its first line say which.
const label = (unit ?? adoptedUnit)!;

/** The bench unit's identity from its record in the lab, or the adoption record's unit as the install judges it. */
function door(): { readonly unit: string; readonly permittedUnit: Uint8Array } | { readonly adopted: { readonly model: string; readonly identity: Uint8Array; readonly firmware: string } } {

  if (unit !== undefined) {
    const recorded = unitIdentity(unit);
    if (recorded === undefined) fail(`the lab has no recorded identity at ${unitIdentityPath(unit)}`);

    return { unit, permittedUnit: unitIdentityFromText(recorded) };
  }

  const recordPath = join(LAB!, 'adopted', `${label}.json`);
  if (!existsSync(recordPath)) fail(`no adoption record ${recordPath}; adopt the unit first with adopt-remote.ts --unit ${label}`);

  const record = readAdoptionRecord(JSON.parse(readFileSync(recordPath, 'utf8')));

  return {
    adopted: {
      model: record.model,
      identity: unitIdentityFromText(record.unit),
      firmware: record.firmware,
    },
  };

}

const which = door();

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const folder = join(LAB, 'reads', `${stamp}-${label}-firmware-install`);
mkdirSync(folder, { recursive: true });

const journal = join(folder, 'journal.txt');

/** Every line to the terminal and to the journal, as it happens, so a run that stops leaves its record. */
function line(text: string): void {
  process.stdout.write(`${text}\n`);
  appendFileSync(journal, `${new Date().toISOString()} ${text}\n`);
}

/** The one remote attached, opened through the guarded transport. */
async function open(): Promise<FirmwareInstaller> {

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

/** The staging region written to the run's folder and flushed to disk before the install goes on. */
async function keepBackup(region: Uint8Array): Promise<void> {

  const path = join(folder, 'staging-region-as-found.bin');
  const handle = openSync(path, 'wx');

  try {
    writeSync(handle, region);
    fsyncSync(handle);
  } finally {
    closeSync(handle);
  }

  line(`backup: ${path}`);

}

line(`install-firmware: ${unit !== undefined ? `unit ${unit}` : `adopted ${adoptedUnit}`}, ${filePath === undefined ? 'no file, a recovery' : `file ${filePath}`}`
  + `${commit ? ', commit' : ', dry run'}`);

// The first Ctrl-C asks the install to stop, honoured before the first command that changes the remote; the second
// ends the process.
const stop = new AbortController();

process.on('SIGINT', () => {

  if (!stop.signal.aborted) {
    line('interrupted: the install stops if nothing that changes the remote has been sent; otherwise it runs to its '
      + 'end. Ctrl-C again to end at once');
    stop.abort();
    return;
  }

  line('interrupted again: if the stage had begun, the staging region may be blank or part written and the status '
    + `byte is 0, so nothing installs; the region as found is in ${folder}`);
  process.exit(130);

});

// Where the install is, printed beside the account and marked, and kept out of the journal, which is the account's
// alone; a step is printed when it changes, so a count of bytes does not fill the screen.
let lastStep = '';

/** Print a step of the install when it differs from the last printed. */
function onStep(at: FirmwareInstallStep): void {

  if (at.step === lastStep) return;

  lastStep = at.step;
  process.stdout.write(`  [step] ${at.step}\n`);

}

try {

  const result = await installFirmware({
    ...which,
    ...(filePath === undefined ? {} : { firmwareFile: new Uint8Array(readFileSync(filePath)) }),
    open,
    keepBackup,
    line,
    commit,
    stop: stop.signal,
    onStep,
  });

  line(`outcome: ${result.outcome}`);

  // An install not shown by the firmware read back, or a remote that never came back, ends the run with a failure.
  if (result.outcome === 'not confirmed' || result.outcome === 'not back') process.exit(2);

} catch (error) {

  // A stop honoured is the person's own choice and sent nothing, so it is told apart from a refusal.
  if (error instanceof FirmwareInstallStopped) {
    line(`stopped: ${error.message}`);
    process.exit(2);
  }

  if (error instanceof FirmwareInstallRefusal || error instanceof RailError) {
    line(`refused: ${error.message}`);
    process.exit(1);
  }

  throw error;

}
