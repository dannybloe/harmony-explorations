/**
 * One learn on a bench unit, filed in the lab: the bench's half of learning a code, which the learn script and the
 * learn page share, so a run is filed alike whichever started it.
 *
 * **The learn itself is the library's**, `learnOneCode` on `@freeharmony-sdk/usb/write`, with the events and the
 * outcome an application gets; what is here is what only a bench does with it, a journal of every line and a record of
 * the session in the lab's `reads/`. Nothing here sends anything: every report reaches the remote through
 * `HarmonyRemote.learnCode`, behind the learn rail, `assertLearnAllowed`.
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { listHarmony, openHarmony, type Transport } from '@freeharmony-sdk/usb';
import {
  LearnRunRefused,
  learnOneCode,
  type LearnEvent,
  type LearnOptions,
  type LearnRunResult,
} from '@freeharmony-sdk/usb/write';

/**
 * What one filed run needs, each part a caller's, so a test runs the whole run against a fake learner and a folder of
 * its own, and the page and the script file alike.
 */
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
  /** Passed on to the session: its times, for a test. */
  readonly session?: LearnOptions;
  /** Told each of the learn's events, `LearnRun.onEvent`. */
  readonly onEvent?: (event: LearnEvent) => void;
  /** Stops the learn early, `LearnRun.stop`. */
  readonly stop?: AbortSignal;
  /** The moment the run's files are named by; now, when not given. */
  readonly at?: Date;
  /** Where each line goes besides the journal; standard output, when not given. */
  readonly print?: (line: string) => void;
  /**
   * Fields a caller adds to the session's record, asked for once the learn is over and before the record is
   * written: the page adds what the infrared monitor heard during the session.
   */
  readonly alongside?: (result: LearnRunResult) => Readonly<Record<string, unknown>>;
}

/** What a run came to: the run's own result where it got that far, and the files it wrote. */
export interface LearnFiled {
  readonly result?: LearnRunResult;
  readonly refusal?: string;
  readonly journal: string;
  /** The session's record, written only when a session ran. */
  readonly record?: string;
}

const spaced = (bytes: Uint8Array): string => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join(' ');

/**
 * One learn and its filing: the journal always, and the session's record, `<stamp>-<unit>-learn.json`, whenever a
 * session ran, a refused capture and a disconnect included, since its reports are the evidence of what went wrong.
 *
 * **The record**: the unit, the build, the session's ending and the run's result, every report as read with the
 * milliseconds since the session started beside it in `reportsAtMs`, whether the learn was stopped early, the
 * disconnect with its moment and the last report sent and read, the capture where the reports made one and the
 * refusal where they did not, and whatever `alongside` adds.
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
      ...(options.onEvent === undefined ? {} : { onEvent: options.onEvent }),
      ...(options.stop === undefined ? {} : { stop: options.stop }),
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

  // Everything the session read, as it came and when, and what was made of it: the reports are what a later reading
  // of the words is checked against, so they are kept whole rather than as the capture alone.
  const { session } = result;
  const lost = session.disconnect;
  const record = `${base}.json`;
  const filed = {
    unit,
    firmware: result.firmware,
    skin: result.skin,
    ending: session.ending,
    result: result.outcome.result,
    reports: session.raw.map(spaced),
    reportsAtMs: session.rawAtMs,
    ...(session.stoppedEarly ? { stoppedEarly: true } : {}),
    ...(lost === undefined ? {} : {
      disconnect: {
        during: lost.during,
        operation: lost.operation,
        atMs: lost.atMs,
        ...(lost.sinceLastReportMs === undefined ? {} : { sinceLastReportMs: lost.sinceLastReportMs }),
        ...(lost.lastSent === undefined ? {} : { lastSent: spaced(lost.lastSent) }),
        ...(lost.lastRead === undefined ? {} : { lastRead: spaced(lost.lastRead) }),
        message: lost.message,
      },
    }),
    ...(result.capture === undefined ? {} : { capture: result.capture }),
    ...(result.refusal === undefined ? {} : { refusal: result.refusal }),
    ...options.alongside?.(result),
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

/**
 * Opens the one Harmony on the cable, refusing when there is not exactly one, so the unit check judges the remote
 * meant rather than whichever enumerated first. Enumeration first, which opens nothing; then `openHarmony`, which
 * returns the guarded transport.
 */
export async function openSoleHarmony(): Promise<Transport> {

  const attached = await listHarmony();

  if (attached.length !== 1) {
    throw new LearnRunRefused(`${attached.length} remotes are attached; attach only the one to learn with`);
  }

  const found = attached[0]!;

  return openHarmony(found.path === undefined
    ? { productId: found.productId }
    : { productId: found.productId, path: found.path });

}
