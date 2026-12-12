/**
 * Set the spare Harmony One's clock to this computer's time and read it back. A thin script over `setOneClock`,
 * `@freeharmony-sdk/remote/write`.
 *
 *   node packages/remote/bin/set-one-clock.ts --unit one_spare
 *   HARMONY_ENABLE_WRITES=1 node packages/remote/bin/set-one-clock.ts --unit one_spare --commit
 *   HARMONY_ENABLE_WRITES=1 node packages/remote/bin/set-one-clock.ts --unit one_spare --at 2026-12-12T03:33:00 --commit
 *
 * Without `--commit` it reads the remote's clock, says what it would write, and sends nothing that changes the remote.
 * `--at` sets another time than this computer's, in its wall clock: a clock set to a time nobody would read off a watch
 * shows afterwards whether a restart kept it or seeded it from the configuration's stamp.
 * Every run gets a folder of its own in the lab's `reads/` with its journal, every line the set reports.
 *
 * The unit is the one `--unit` names, compared by its identity block with the lab's `units/<label>.txt`; the list of
 * labels is the library's, `ONE_CLOCK_UNITS`. The rail, the flag and the remote's own checks are `setOneClock`'s and
 * `HarmonyRemote`'s, and nothing here relaxes one.
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { LAB, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';
import { HarmonyRemote, RailError, listHarmony, openHarmony, unitIdentityFromText } from '@freeharmony-sdk/usb';

import {
  ONE_CLOCK_UNITS,
  OneClockRefusal,
  OneClockStopped,
  setOneClock,
  type OneClockSetter,
} from '../src/write.ts';

const cli = commandLine({
  usage: [
    'usage: node packages/remote/bin/set-one-clock.ts --unit <label>',
    '       HARMONY_ENABLE_WRITES=1 node packages/remote/bin/set-one-clock.ts --unit <label> [--at <YYYY-MM-DDTHH:MM:SS>] --commit',
  ].join('\n'),
  values: ['unit', 'at'],
  flags: ['commit'],
});

const unit = cli.value('unit');
const commit = cli.flag('commit');
const at = cli.value('at');

if (unit === undefined) fail(`--unit names the unit, one of ${ONE_CLOCK_UNITS.join(', ')}`);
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

const recorded = unitIdentity(unit);
if (recorded === undefined) fail(`the lab has no recorded identity at ${unitIdentityPath(unit)}`);

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const folder = join(LAB, 'reads', `${stamp}-${unit}-set-one-clock`);
mkdirSync(folder, { recursive: true });

const journal = join(folder, 'journal.txt');

/** Every line to the terminal and to the journal, as it happens, so a run that stops leaves its record. */
function line(text: string): void {
  process.stdout.write(`${text}\n`);
  appendFileSync(journal, `${new Date().toISOString()} ${text}\n`);
}

/** The one remote attached, opened through the guarded transport, as a Harmony One. */
async function open(): Promise<OneClockSetter> {

  const attached = await listHarmony();
  if (attached.length !== 1) throw new Error(`${attached.length} remotes are attached; attach only the one`);

  const found = attached[0] as { productId: number; path: string | undefined };
  const transport = await openHarmony(found.path === undefined
    ? { productId: found.productId }
    : { productId: found.productId, path: found.path });

  return new HarmonyRemote(transport, {
    architecture: 12,
    timeoutMs: 2000,
  });

}

line(`set-one-clock: unit ${unit}${commit ? ', commit' : ', dry run'}`);

try {

  const result = await setOneClock({
    unit,
    permittedUnit: unitIdentityFromText(recorded),
    open,
    line,
    commit,
    ...(fixed === undefined ? {} : { now: () => fixed }),
  });

  line(`outcome: ${result.outcome}`);

} catch (error) {

  if (error instanceof OneClockRefusal || error instanceof RailError) {
    line(`refused: ${error.message}`);
    process.exit(1);
  }

  if (error instanceof OneClockStopped) {
    line(`stopped: ${error.message}`);
    process.exit(2);
  }

  throw error;

}
