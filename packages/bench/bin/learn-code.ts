/**
 * Learn an infrared code through a bench remote, a Harmony 650 or any unit the library's learn names, and file what its
 * receiver heard in the lab.
 *
 *   node packages/bench/bin/learn-code.ts --unit h650
 *   HARMONY_ENABLE_WRITES=1 HARMONY_LEARN=1 node packages/bench/bin/learn-code.ts --unit h650 --commit [--once]
 *
 * A Harmony 300 or 350, `--unit h300` or `--unit h350`, is opened as its family is, through `openFileBasedRemote`, and
 * learns over the file protocol, the same session behind `/ir/ir_cap`; everything else below holds for it as written.
 *
 * **Without `--commit` it only reads**: the remote's version and its identity block, the unit judged against the lab's
 * record, and what a learn would send said in words. Nothing that is not a read reaches the remote.
 *
 * **With `--commit`** it learns a code from two presses that agree, the library's `learnAgreedCode`, decision 61: one
 * session after another, each start learn, `0x70`, every report the remote sends until a key has been heard at its
 * receiver and a moment after, `0x80` and stop learn, until the first frames of two presses agree. It prints, on a line
 * of its own, what the person at the remote is to do: which press it asks for, "Wait" as each session opens and "Press"
 * once the remote listens; and files each session in the lab's `reads/`, the reports as they came and the capture, a
 * record of the run naming its sessions and which two agreed, and the journal of every line it printed. With `--once`
 * it runs one session alone, `learnOneCode`, filed as before, to measure a single press. `--wait <seconds>` is how
 * long a session waits for a key; when not given it waits as Logitech's client does, until a key is pressed or the
 * learn is stopped. **Ctrl-C stops the learn** the way the learn page's stop does: the session waiting is stopped and
 * the remote taken out of the learn before the script ends, so a run is never left with the remote in a session; a
 * second Ctrl-C ends the script at once. Each session needs both switches, the unit the lab's record names
 * and a build the session was read in, which `assertLearnAllowed` judges before each of its reports; a refusal at the
 * start is printed as the run's refusal, and the remote never entered a session.
 *
 * **How to run it.** Keep every other remote away from the receiver, start the run, and press the original remote's key
 * once, briefly, pointed at the receiver, each time the script says to press. No replug is needed between sessions:
 * every session opens on the carrier's words, `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code".
 *
 * Every line it prints is also appended to the journal, which is the writer's journal rule: a session's record is
 * what is left when a run goes wrong. A session whose connection fails is filed too, with the moment it failed and
 * the last report sent and read, and nothing is sent after it. The learn is the library's and its filing the bench's,
 * `learnAgreedAndFile` and `learnAndFile`, which the bench's learn page calls as well, so both file alike.
 */
import { LAB, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';

import { unitIdentityFromText } from '@freeharmony-sdk/usb';
import { LEARN_UNITS } from '@freeharmony-sdk/usb/write';

import { learnAgreedAndFile, learnAndFile, openSoleLearnRemote } from '../src/learnfile.ts';

async function main(): Promise<void> {
  const cli = commandLine({
    usage: [
      'usage: node packages/bench/bin/learn-code.ts --unit <label> [--wait <seconds>]',
      '       HARMONY_ENABLE_WRITES=1 HARMONY_LEARN=1 node packages/bench/bin/learn-code.ts --unit <label> --commit [--once]',
      `The units: ${Object.keys(LEARN_UNITS).join(', ')}. A code is kept once two presses agree; --once runs one session.`,
    ].join('\n'),
    values: ['unit', 'wait'],
    flags: ['commit', 'once'],
  });

  const unit = cli.value('unit');
  const waitText = cli.value('wait');

  if (unit === undefined) fail('usage: learn-code.ts --unit <label> [--wait <seconds>] [--commit] [--once]');

  const waitSeconds = waitText === undefined ? undefined : Number(waitText);

  if (waitSeconds !== undefined && !(Number.isFinite(waitSeconds) && waitSeconds > 0)) {
    fail(`--wait ${waitText} is not a number of seconds`);
  }

  if (LAB === undefined) fail('no lab directory, and a learn is filed there');

  const stored = unitIdentity(unit);

  if (stored === undefined) fail(`the lab has no recorded identity at ${unitIdentityPath(unit)}`);

  // Ctrl-C asks the learn to stop, so the session's own stop and stop learn go out before the script ends; a second one
  // is the ordinary interrupt.
  const stopper = new AbortController();

  process.once('SIGINT', () => {
    process.stdout.write('\n>>> Stopping the learn.\n\n');
    stopper.abort();
  });

  const run = {
    unit,
    permittedUnit: unitIdentityFromText(stored),
    commit: cli.flag('commit'),
    lab: LAB,
    stop: stopper.signal,
    ...(waitSeconds === undefined ? {} : { waitMs: waitSeconds * 1000 }),
    open: () => openSoleLearnRemote(unit),
  };

  // What the person at the remote is told, on a line of its own: wait as the session opens, press once it listens.
  const tell = (message: string): void => {
    process.stdout.write(`\n>>> ${message}\n\n`);
  };

  if (cli.flag('once')) {
    const filed = await learnAndFile({
      ...run,
      onEvent: (event) => {
        if (event.kind === 'attention') tell(event.message);
      },
    });

    if (filed.refusal !== undefined) process.exitCode = 1;

    return;
  }

  // And which press is asked for, before each session, and how each press compared.
  const filed = await learnAgreedAndFile({
    ...run,
    onEvent: (event) => {
      if (event.kind === 'press' || event.kind === 'compared') tell(event.message);
      if (event.kind === 'session' && event.event.kind === 'attention') tell(event.event.message);
      if (event.kind === 'outcome') tell(event.outcome.message);
    },
  });

  if (filed.refusal !== undefined) process.exitCode = 1;
}

if (import.meta.main) await main();
