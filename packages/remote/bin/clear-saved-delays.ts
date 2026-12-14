/**
 * Clear every delay a Harmony 600, 650, 665 or 700 saved for itself, the reset's step before its configuration: a bench
 * unit by its label or a remote through its adoption record. A thin script over `clearSavedDelays`, `@freeharmony-sdk/remote/write`.
 *
 *   node packages/remote/bin/clear-saved-delays.ts --unit h700
 *   HARMONY_ENABLE_WRITES=1 HARMONY_SETTINGS_WRITE=1 \
 *     node packages/remote/bin/clear-saved-delays.ts --unit h700 --commit
 *   node packages/remote/bin/clear-saved-delays.ts --adopted h650
 *
 * Without `--commit` it reads the remote, lists the delays saved and the records a clear would append, and sends
 * nothing. Every run gets a folder of its own in the lab's `reads/`: the journal, every line the clear reports, and on a
 * commit the store as it was found, written there before the first write.
 *
 * `--unit` names a bench unit, compared by its identity block with the lab's `units/<label>.txt`; the list of labels is
 * the library's, `SAVED_DELAYS_CLEAR_UNITS`. `--adopted` names a unit's adoption record, the lab's
 * `adopted/<label>.json`, whose model, build and identity the clear judges as it would a person's own remote's. The
 * rail, the flags and the remote's own checks are `clearSavedDelays`'s and `HarmonyRemote`'s, and nothing here relaxes
 * one.
 */
import { appendFileSync, closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, writeSync } from 'node:fs';
import { join } from 'node:path';

import { LAB, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';
import { HarmonyRemote, RailError, listHarmony, openHarmony, unitIdentityFromText } from '@freeharmony-sdk/usb';

import { readAdoptionRecord } from '../src/adopt.ts';
import {
  SAVED_DELAYS_CLEAR_UNITS,
  SavedDelaysClearRefusal,
  SavedDelaysClearStopped,
  clearSavedDelays,
  type DelaysClearer,
} from '../src/write.ts';

const cli = commandLine({
  usage: [
    'usage: node packages/remote/bin/clear-saved-delays.ts --unit <label> | --adopted <label>',
    '       HARMONY_ENABLE_WRITES=1 HARMONY_SETTINGS_WRITE=1 \\',
    '         node packages/remote/bin/clear-saved-delays.ts --unit <label> | --adopted <label> --commit',
  ].join('\n'),
  values: ['unit', 'adopted'],
  flags: ['commit'],
});

const unit = cli.value('unit');
const adoptedUnit = cli.value('adopted');
const commit = cli.flag('commit');

if ((unit === undefined) === (adoptedUnit === undefined)) {
  fail(`give one of --unit, a bench unit of ${SAVED_DELAYS_CLEAR_UNITS.join(', ')}, and --adopted, a unit's adoption record`);
}

if (LAB === undefined) fail('no lab directory found; set HARMONY_LAB');

// The one of the two the command line named, so the run's folder and its first line say which.
const label = (unit ?? adoptedUnit)!;

/** The bench unit's identity from its record in the lab, or the adoption record's unit as the clear judges it. */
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
const folder = join(LAB, 'reads', `${stamp}-${label}-clear-saved-delays`);
mkdirSync(folder, { recursive: true });

const journal = join(folder, 'journal.txt');

/** Every line to the terminal and to the journal, as it happens, so a run that stops leaves its record. */
function line(text: string): void {
  process.stdout.write(`${text}\n`);
  appendFileSync(journal, `${new Date().toISOString()} ${text}\n`);
}

/** The one remote attached, opened through the guarded transport. */
async function open(): Promise<DelaysClearer> {

  const attached = await listHarmony();
  if (attached.length !== 1) throw new Error(`${attached.length} remotes are attached; attach only the one`);

  const found = attached[0] as { productId: number; path: string | undefined };
  const transport = await openHarmony(found.path === undefined
    ? { productId: found.productId }
    : { productId: found.productId, path: found.path });

  return new HarmonyRemote(transport, {
    architecture: 14,
    timeoutMs: 2000,
  });

}

/** The store written to the run's folder and flushed to disk before the clear goes on. */
async function keepBackup(store: Uint8Array): Promise<void> {

  const path = join(folder, 'settings-store-as-found.bin');
  const handle = openSync(path, 'wx');

  try {
    writeSync(handle, store);
    fsyncSync(handle);
  } finally {
    closeSync(handle);
  }

  line(`backup: ${path}`);

}

line(`clear-saved-delays: ${unit !== undefined ? `unit ${unit}` : `adopted ${adoptedUnit}`}${commit ? ', commit' : ', dry run'}`);

try {

  const result = await clearSavedDelays({
    ...which,
    open,
    keepBackup,
    line,
    commit,
  });

  line(`outcome: ${result.outcome}`);

} catch (error) {

  if (error instanceof SavedDelaysClearRefusal || error instanceof RailError) {
    line(`refused: ${error.message}`);
    process.exit(1);
  }

  if (error instanceof SavedDelaysClearStopped) {
    line(`stopped: ${error.message}`);
    process.exit(2);
  }

  throw error;

}
