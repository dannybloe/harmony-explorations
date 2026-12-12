/**
 * Set a remote's clock to this computer's time and read it back: a Harmony One or a Harmony 600, 650, 665 or 700, a
 * bench unit by its label or a remote through its adoption record. A thin script over `setClock`,
 * `@freeharmony-sdk/remote/write`.
 *
 *   node packages/remote/bin/set-clock.ts --unit one_spare
 *   HARMONY_ENABLE_WRITES=1 node packages/remote/bin/set-clock.ts --unit one_spare --commit
 *   HARMONY_ENABLE_WRITES=1 node packages/remote/bin/set-clock.ts --unit one_spare --at 2026-12-12T03:33:00 --commit
 *   node packages/remote/bin/set-clock.ts --adopted h650
 *
 * Without `--commit` it reads the remote's clock, says what it would write, and sends nothing that changes the remote,
 * so a dry run is also how a clock is read back later. `--at` sets another time than this computer's, in its wall
 * clock: a clock set to a time nobody would read off a watch shows afterwards whether a start kept it or seeded it from
 * the configuration's stamp. Every run gets a folder of its own in the lab's `reads/` with its journal, every line the
 * set reports.
 *
 * `--unit` names a bench unit, compared by its identity block with the lab's `units/<label>.txt`, the list of labels
 * being the library's, `CLOCK_UNITS`. `--adopted` names a unit's adoption record, the lab's `adopted/<label>.json`, whose
 * model, build and identity the set judges as it would a person's own remote's. The rail, the flag and the remote's own
 * checks are `setClock`'s and `HarmonyRemote`'s, and nothing here relaxes one; where the rails shut the data memory
 * write on the remote's architecture, a commit is refused at its first write with nothing written.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { LAB, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';
import { HarmonyRemote, RailError, listHarmony, openHarmony, unitIdentityFromText } from '@freeharmony-sdk/usb';

import { readAdoptionRecord } from '../src/adopt.ts';
import {
  CLOCK_UNITS,
  ClockRefusal,
  ClockStopped,
  setClock,
  type ClockSetter,
} from '../src/write.ts';

const cli = commandLine({
  usage: [
    'usage: node packages/remote/bin/set-clock.ts --unit <label> | --adopted <label>',
    '       HARMONY_ENABLE_WRITES=1 node packages/remote/bin/set-clock.ts --unit <label> | --adopted <label> [--at <YYYY-MM-DDTHH:MM:SS>] --commit',
  ].join('\n'),
  values: ['unit', 'adopted', 'at'],
  flags: ['commit'],
});

const unit = cli.value('unit');
const adoptedUnit = cli.value('adopted');
const commit = cli.flag('commit');
const at = cli.value('at');

if ((unit === undefined) === (adoptedUnit === undefined)) {
  fail(`give one of --unit, a bench unit of ${Object.keys(CLOCK_UNITS).join(', ')}, and --adopted, a unit's adoption record`);
}

if (LAB === undefined) fail('no lab directory found; set HARMONY_LAB');

/** The time `--at` names, in this computer's wall clock, or undefined for the computer's own. */
function timeOf(text: string | undefined): Date | undefined {

  if (text === undefined) return undefined;

  const parts = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/.exec(text);
  if (parts === null) fail(`--at takes YYYY-MM-DDTHH:MM:SS, not ${text}`);

  // Six groups of digits matched, so six numbers.
  const [year, month, day, hour, minute, second] = parts.slice(1).map(Number) as [number, number, number, number, number, number];
  const when = new Date(
    year,
    month - 1,
    day,
    hour,
    minute,
    second,
  );

  // A date the calendar does not have rolls over into the next month, which is not the time asked for.
  if (when.getMonth() !== month - 1 || when.getDate() !== day || when.getHours() !== hour) fail(`--at ${text} is no time`);

  return when;

}

const fixed = timeOf(at);

// The one of the two the command line named, so the run's folder and its first line say which.
const label = (unit ?? adoptedUnit)!;

/** The bench unit's identity from its record in the lab, or the adoption record's unit as the set judges it. */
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
const folder = join(LAB, 'reads', `${stamp}-${label}-set-clock`);
mkdirSync(folder, { recursive: true });

const journal = join(folder, 'journal.txt');

/** Every line to the terminal and to the journal, as it happens, so a run that stops leaves its record. */
function line(text: string): void {
  process.stdout.write(`${text}\n`);
  appendFileSync(journal, `${new Date().toISOString()} ${text}\n`);
}

/**
 * The one remote attached, opened through the guarded transport. Its architecture is learned from the version block
 * the set reads first, so the same open serves a Harmony One and a Harmony 600 family remote.
 */
async function open(): Promise<ClockSetter> {

  const attached = await listHarmony();
  if (attached.length !== 1) throw new Error(`${attached.length} remotes are attached; attach only the one`);

  const found = attached[0] as { productId: number; path: string | undefined };
  const transport = await openHarmony(found.path === undefined
    ? { productId: found.productId }
    : { productId: found.productId, path: found.path });

  return new HarmonyRemote(transport, { timeoutMs: 2000 });

}

line(`set-clock: ${unit !== undefined ? `unit ${unit}` : `adopted ${adoptedUnit}`}${commit ? ', commit' : ', dry run'}`);

try {

  const result = await setClock({
    ...which,
    open,
    line,
    commit,
    ...(fixed === undefined ? {} : { now: () => fixed }),
  });

  line(`outcome: ${result.outcome}`);

} catch (error) {

  if (error instanceof ClockRefusal || error instanceof RailError) {
    line(`refused: ${error.message}`);
    process.exit(1);
  }

  if (error instanceof ClockStopped) {
    line(`stopped: ${error.message}`);
    process.exit(2);
  }

  throw error;

}
