/**
 * Ask a remote for its version again and again on one connection, then on a new one, and journal every attempt.
 *
 *   node packages/usb/bin/read-version-repeat.ts --label h650 --wait-for-plug
 *   node packages/usb/bin/read-version-repeat.ts --label h665 --attempts 2 --interval 6000 --first-after 6000
 *
 * **Read only, and it opens the remote.** It sends nothing but the bare version request, which the transport
 * `openHarmony` returns already passes as a read, and never through `HarmonyRemote.getVersion`, whose resend would
 * blur the count. What it measures, and why, is `experiments/versionrepeat.ts`.
 *
 * `--wait-for-plug` is the run that answers the open question: start it with the remote off the cable, then plug the
 * remote in. It looks at the bus every 100 ms, enumerating only, and counts every moment in the journal from the first
 * listing that shows the remote, so the journal says how long after the remote came onto the bus each request went
 * out. It refuses to start while a remote is already attached, since that zero would be wrong.
 *
 * The journal goes into the lab's `reads/` as `<stamp>-<label>-version-repeat.txt`, a line at a time, so a run
 * stopped part way still leaves what it saw.
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { LAB } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';

import { listHarmony, openHarmony, skinId, type FoundRemote } from '../src/index.ts';
import { repeatVersionRequest } from '../experiments/versionrepeat.ts';

const cli = commandLine({
  usage: 'usage: node packages/usb/bin/read-version-repeat.ts --label <unit> [--wait-for-plug] [--attempts 10] '
    + '[--interval 2000] [--first-after 0] [--connections 2] [--gap 0]',
  values: ['label', 'attempts', 'interval', 'first-after', 'connections', 'gap'],
  flags: ['wait-for-plug'],
});

/** How often the bus is looked at while waiting for the remote, and for how long at most. */
const PLUG_POLL_MS = 100;
const PLUG_WAIT_MS = 120_000;

function whole(name: 'attempts' | 'interval' | 'first-after' | 'connections' | 'gap', fallback: number): number {

  const text = cli.value(name);
  if (text === undefined) return fallback;

  const value = Number(text);
  if (!Number.isInteger(value) || value < 0) fail(`--${name} takes a whole number, not ${text}`);

  return value;

}

const label = cli.value('label');
if (label === undefined || !/^[a-z0-9-]+$/.test(label)) fail('--label names the unit, such as h650');
if (LAB === undefined) fail('no lab found; the journal goes into its reads folder');

const options = {
  attempts: whole('attempts', 10),
  intervalMs: whole('interval', 2000),
  firstAfterMs: whole('first-after', 0),
  connections: whole('connections', 2),
  gapMs: whole('gap', 0),
};

const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const reads = join(LAB, 'reads');

mkdirSync(reads, { recursive: true });

const journal = join(reads, `${stamp}-${label}-version-repeat.txt`);

function line(text: string): void {
  process.stdout.write(`${text}\n`);
  appendFileSync(journal, `${text}\n`);
}

line(`# ${cli.argv.slice(1).join(' ')}`);

/** The one remote on the cable, after waiting for it to appear when asked to. Enumerates only. */
async function theRemote(): Promise<{ found: FoundRemote; zeroMs: number }> {

  if (!cli.flag('wait-for-plug')) {

    const attached = await listHarmony();
    if (attached.length !== 1) fail(`${attached.length} remotes attached, want exactly one`);

    return { found: attached[0] as FoundRemote, zeroMs: performance.now() };

  }

  if ((await listHarmony()).length !== 0) fail('a remote is already attached; take it off the cable and start again');
  line('waiting for a remote to be plugged in');

  const until = performance.now() + PLUG_WAIT_MS;

  while (performance.now() < until) {

    const attached = await listHarmony();
    const seen = performance.now();

    if (attached.length > 1) fail(`${attached.length} remotes appeared, want exactly one`);
    if (attached.length === 1) return { found: attached[0] as FoundRemote, zeroMs: seen };

    await new Promise((resolve) => setTimeout(resolve, PLUG_POLL_MS));

  }

  return fail(`no remote appeared within ${PLUG_WAIT_MS / 1000} seconds`);

}

const { found, zeroMs } = await theRemote();
const skin = found.release === undefined ? undefined : skinId(found.release);

line(
  `remote: product 0x${found.productId.toString(16)}, skin ${skin ?? 'unknown'}`
    + (cli.flag('wait-for-plug') ? ', zero is the first listing that showed it' : ', zero is the moment it was listed'),
);

const selector = found.path === undefined
  ? { productId: found.productId }
  : { productId: found.productId, path: found.path };

await repeatVersionRequest(
  () => openHarmony(selector),
  line,
  { ...options, zeroMs },
);

process.stdout.write(`journal: ${journal}\n`);
