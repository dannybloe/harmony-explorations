/**
 * Learn one infrared code through a Harmony 650 on the bench, and file what its receiver heard in the lab.
 *
 *   node packages/usb/bin/learn-code.ts --unit h650
 *   HARMONY_ENABLE_WRITES=1 HARMONY_LEARN=1 node packages/usb/bin/learn-code.ts --unit h650 --commit
 *
 * **Without `--commit` it only reads**: the remote's version and its identity block, the unit judged against the lab's
 * record, and what a learn would send said in words. Nothing that is not a read reaches the remote.
 *
 * **With `--commit`** it runs one learn session, `learnOneCode`: the start, every report the remote sends until a key
 * has been heard at its receiver and a moment after, and the stop, answered `F0 70`. It prints the capture, the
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
 * what is left when a run goes wrong.
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { LAB, unitIdentity, unitIdentityPath } from '@freeharmony-sdk/lab';
import { commandLine, fail } from '@freeharmony-sdk/lab/cli';

import { listHarmony, openHarmony, unitIdentityFromText } from '../src/index.ts';
import { LEARN_UNITS, LearnRunRefused, learnOneCode } from '../src/learnrun.ts';
import type { LearnRunResult } from '../src/learnrun.ts';
import type { Transport } from '../src/transport.ts';

/** What one run needs, each part a caller's, so a test runs the whole run against a fake learner and a folder of its own. */
export interface LearnAndFile {
  /** The name of the unit's record. */
  readonly unit: string;
  /** The unit's identity block as recorded. */
  readonly permittedUnit: Uint8Array;
  /** Opens the remote. */
  readonly open: () => Promise<Transport>;
  readonly commit: boolean;
  /** The lab directory; the run files into its `reads/`. */
  readonly lab: string;
  /** How long to wait for a key, in milliseconds. */
  readonly waitMs?: number;
  /** Passed on to the session, so a test does not wait the bench's times. */
  readonly session?: { readonly listenMs?: number; readonly stopWaitMs?: number; readonly pollMs?: number };
  /** The moment the run's files are named by; now, when not given. */
  readonly at?: Date;
  /** Where each line goes besides the journal; standard output, when not given. */
  readonly print?: (line: string) => void;
}

/** What a run came to: the run's own result where it got that far, and the files it wrote. */
export interface LearnFiled {
  readonly result?: LearnRunResult;
  readonly refusal?: string;
  readonly journal: string;
  /** The session's record, written only when a session ran. */
  readonly record?: string;
}

const hex = (bytes: Uint8Array): string => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join(' ');

/**
 * One learn and its filing: the journal always, and the session's record, `<stamp>-<unit>-learn.json`, whenever a
 * session ran, a refused capture included, since its reports are the evidence of what went wrong.
 */
export async function learnAndFile(options: LearnAndFile): Promise<LearnFiled> {

  const { unit, commit, lab } = options;
  const at = options.at ?? new Date();
  const print = options.print ?? ((line: string) => process.stdout.write(`${line}\n`));

  // The stamp the other bench scripts name their files by, to the second, so two runs never share a name.
  const stamp = at.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const reads = join(lab, 'reads');
  mkdirSync(reads, { recursive: true });

  const base = join(reads, `${stamp}-${unit}-learn`);
  const journal = `${base}-journal.txt`;

  const say = (line: string): void => {
    print(line);
    appendFileSync(journal, `${line}\n`);
  };

  say(`${commit ? 'commit' : 'dry run, reads only'}: one learn on ${unit}`);

  let result: LearnRunResult;

  try {
    result = await learnOneCode({
      unit,
      permittedUnit: options.permittedUnit,
      open: options.open,
      commit,
      line: say,
      session: {
        ...options.session,
        ...(options.waitMs === undefined ? {} : { waitMs: options.waitMs }),
      },
    });
  } catch (error: unknown) {
    if (!(error instanceof LearnRunRefused)) throw error;

    say(`refused: ${error.message}`);

    return { refusal: error.message, journal };
  }

  if (!commit) {
    say('pass --commit with HARMONY_ENABLE_WRITES=1 and HARMONY_LEARN=1 to learn');

    return { result, journal };
  }

  if (result.session === undefined) {
    return { result, ...(result.refusal === undefined ? {} : { refusal: result.refusal }), journal };
  }

  // Everything the session read, as it came, and what was made of it: the reports are what a later reading of the
  // words is checked against, so they are kept whole rather than as the capture alone.
  const record = `${base}.json`;
  const filed = {
    unit,
    firmware: result.firmware,
    skin: result.skin,
    ending: result.session.ending,
    reports: result.session.raw.map(hex),
    ...(result.capture === undefined ? {} : { capture: result.capture }),
    ...(result.refusal === undefined ? {} : { refusal: result.refusal }),
  };

  writeFileSync(record, `${JSON.stringify(filed, null, 2)}\n`);
  say(`filed as ${record}`);

  return {
    result,
    ...(result.refusal === undefined ? {} : { refusal: result.refusal }),
    journal,
    record,
  };

}

async function main(): Promise<void> {
  const cli = commandLine({
    usage: [
      'usage: node packages/usb/bin/learn-code.ts --unit <label> [--wait <seconds>]',
      '       HARMONY_ENABLE_WRITES=1 HARMONY_LEARN=1 node packages/usb/bin/learn-code.ts --unit <label> --commit',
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
    open: async () => {
      // One remote on the cable, so the unit check judges the one meant rather than whichever enumerated first.
      const attached = await listHarmony();
      if (attached.length !== 1) throw new LearnRunRefused(`${attached.length} remotes are attached; attach only the one to learn with`);
      const found = attached[0]!;

      return openHarmony(found.path === undefined ? { productId: found.productId } : { productId: found.productId, path: found.path });
    },
  });

  if (filed.refusal !== undefined) process.exitCode = 1;
}

if (import.meta.main) await main();
