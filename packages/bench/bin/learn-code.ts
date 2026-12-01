/**
 * Learn one infrared code through a Harmony 650 on the bench, and file what its receiver heard in the lab.
 *
 *   node packages/bench/bin/learn-code.ts --unit h650
 *   HARMONY_ENABLE_WRITES=1 HARMONY_LEARN=1 node packages/bench/bin/learn-code.ts --unit h650 --commit
 *
 * **Without `--commit` it only reads**: the remote's version and its identity block, the unit judged against the lab's
 * record, and what a learn would send said in words. Nothing that is not a read reaches the remote.
 *
 * **With `--commit`** it runs one learn session, the library's `learnOneCode`: the start, every report the remote
 * sends until a key has been heard at its receiver and a moment after, and the stop, answered `F0 70`. It prints the capture, the
 * carrier and every flash and pause, and files the session in the lab's `reads/`, the reports as they came and the
 * capture, beside the journal of every line it printed. `--wait <seconds>` is how long it waits for a key, 30 when not
 * given. The session needs both switches, the unit the lab's record names and a build the session was read in, which
 * `assertLearnAllowed` judges before each of its two reports; a refusal at the start is printed as the run's refusal,
 * and the remote never entered a session.
 *
 * **How to run it, and why in that order.** The remote reports the carrier only for the first flash its receiver hears
 * after it is put on the cable, `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code": take it off
 * the cable and put it back, keep every other remote away from its receiver, start the run, and press the original
 * remote's key once, briefly, pointed at the receiver. A second learn needs the cable taken out and put back again.
 *
 * Every line it prints is also appended to the journal, which is the writer's journal rule: a session's record is
 * what is left when a run goes wrong. A session whose connection fails is filed too, with the moment it failed and
 * the last report sent and read, and nothing is sent after it. The learn is the library's, `learnOneCode`, and its
 * filing the bench's, `learnAndFile`, which the bench's learn page calls as well, so both file alike.
 */
import { LAB, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';

import { unitIdentityFromText } from '@freeharmony-sdk/usb';
import { LEARN_UNITS } from '@freeharmony-sdk/usb/write';

import { learnAndFile, openSoleHarmony } from '../src/learnfile.ts';

async function main(): Promise<void> {
  const cli = commandLine({
    usage: [
      'usage: node packages/bench/bin/learn-code.ts --unit <label> [--wait <seconds>]',
      '       HARMONY_ENABLE_WRITES=1 HARMONY_LEARN=1 node packages/bench/bin/learn-code.ts --unit <label> --commit',
      `The units: ${Object.keys(LEARN_UNITS).join(', ')}. Take the remote off the cable and put it back first.`,
    ].join('\n'),
    values: ['unit', 'wait'],
    flags: ['commit'],
  });

  const unit = cli.value('unit');
  const waitText = cli.value('wait');

  if (unit === undefined) fail('usage: learn-code.ts --unit <label> [--wait <seconds>] [--commit]');

  const waitSeconds = waitText === undefined ? undefined : Number(waitText);

  if (waitSeconds !== undefined && !(Number.isFinite(waitSeconds) && waitSeconds > 0)) {
    fail(`--wait ${waitText} is not a number of seconds`);
  }

  if (LAB === undefined) fail('no lab directory, and a learn is filed there');

  const stored = unitIdentity(unit);

  if (stored === undefined) fail(`the lab has no recorded identity at ${unitIdentityPath(unit)}`);

  const filed = await learnAndFile({
    unit,
    permittedUnit: unitIdentityFromText(stored),
    commit: cli.flag('commit'),
    lab: LAB,
    ...(waitSeconds === undefined ? {} : { waitMs: waitSeconds * 1000 }),
    open: openSoleHarmony,
    // What the person at the remote is told, on a line of its own: wait as the session opens, press once it listens.
    onEvent: (event) => {
      if (event.kind === 'attention') process.stdout.write(`\n>>> ${event.message}\n\n`);
    },
  });

  if (filed.refusal !== undefined) process.exitCode = 1;
}

if (import.meta.main) await main();
