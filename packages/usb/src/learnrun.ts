/**
 * One learn on a unit of the bench, as a function a script and an application call: the unit refused before
 * anything opens unless the library names it, the remote's version and identity read and judged, what the session
 * would send said in words, and, when the caller commits, the session run and its reports turned into a capture.
 *
 * **Why a library function and not a script alone**: the same reason as every write path here, the `architecture`
 * skill. The list of units is the library's, a caller supplies only what is its own, the unit's record, the open
 * and where the lines go, and the whole run can be driven against a fake transport, which is how it is tested.
 *
 * **What lets a commit through** is `assertLearnAllowed`, applied by `HarmonyRemote.learnCode` to each of the
 * session's two reports: `HARMONY_ENABLE_WRITES=1` and `HARMONY_LEARN=1`, the unit, and a build the session was read
 * in. Its refusal at the start is reported as the run's refusal, and the remote never entered a session.
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { readVersion } from './protocol.ts';
import { RailError, assertUnitIsPermitted } from './rails.ts';
import { HarmonyRemote } from './remote.ts';
import { captureOfReports, LearnError } from './learn.ts';
import type { LearnCapture, LearnOptions, LearnSession } from './learn.ts';
import type { Transport } from './transport.ts';
import { TransportError, listHarmony, openHarmony } from './transport.ts';

/**
 * The units a learn may be run on, by the name of their record, each with the model and the skin its version block
 * has to state. One unit: the Harmony 650 of the bench, the model the session was read for on its 0.2 build.
 *
 * @privateRemarks
 * The library's list, as `FILE_FAMILY_UNITS` and the configuration writer's are, so a script reads this rather than
 * keeping a copy. A unit added here is a line beside the decision that permits it.
 */
export const LEARN_UNITS: Readonly<Record<string, { readonly model: string; readonly skin: number }>> = {
  h650: { model: 'Harmony 650', skin: 72 },
};

/** What a caller has for one learn. */
export interface LearnRun {
  /** The name of the unit's record; refused unless it is a key of `LEARN_UNITS`. */
  readonly unit: string;
  /** The unit's identity block as recorded. */
  readonly permittedUnit: Uint8Array;
  /** Opens the remote; called once, after the label has passed. */
  readonly open: () => Promise<Transport>;
  /** Run the session. Without it the run reads and says what it would send, and sends nothing that is not a read. */
  readonly commit: boolean;
  /** Where every line of the run's account goes, the journal a caller keeps. */
  readonly line: (text: string) => void;
  /** Passed on to the session. */
  readonly session?: LearnOptions;
}

/** What one learn came to. */
export interface LearnRunResult {
  readonly firmware: string;
  readonly skin: number;
  /** Absent on a dry run, and when the transport refused the start. */
  readonly session?: LearnSession;
  /** Present when the session's reports made a capture. */
  readonly capture?: LearnCapture;
  /** Why there is no capture, when a session ran or was refused. */
  readonly refusal?: string;
}

/** A refusal before the session, with the reason in words. */
export class LearnRunRefused extends Error {}

const hex = (bytes: Uint8Array, count: number): string => [...bytes.subarray(0, count)]
  .map((b) => b.toString(16).padStart(2, '0'))
  .join(' ');

/**
 * One learn on the unit `run.unit` names. Throws `LearnRunRefused` for a label outside `LEARN_UNITS`, before
 * anything opens, and for a remote that is not that unit or not that model, before anything but a read is sent.
 */
export async function learnOneCode(run: LearnRun): Promise<LearnRunResult> {

  const unit = Object.hasOwn(LEARN_UNITS, run.unit) ? LEARN_UNITS[run.unit] : undefined;

  if (unit === undefined) {
    throw new LearnRunRefused(
      `${run.unit} is not a unit a learn may be run on; the library names ${Object.keys(LEARN_UNITS).join(', ')}`,
    );
  }

  const remote = new HarmonyRemote(await run.open(), { architecture: 14 });

  try {
    const version = readVersion(await remote.getVersion());
    run.line(`firmware ${version.firmware}, skin ${version.skin}`);

    if (version.skin !== unit.skin) {
      throw new LearnRunRefused(
        `the remote states skin ${version.skin}, and ${run.unit} is a ${unit.model}, skin ${unit.skin}`,
      );
    }

    const identityBlock = await remote.readUnitIdentity();

    try {
      assertUnitIsPermitted({ identityBlock, permittedUnit: run.permittedUnit });
    } catch (error: unknown) {
      throw new LearnRunRefused(error instanceof Error ? error.message : String(error));
    }

    run.line(`the unit on the cable is the recorded ${run.unit}`);
    run.line('a learn sends 70, reads the reports until a key is pressed at the receiver and a moment after, '
      + 'then sends 80 and reads until f0 70; nothing else is sent while the session is open');

    if (!run.commit) {
      run.line('nothing sent: a dry run sends only reads');

      return { firmware: version.firmware, skin: version.skin };
    }

    let session: LearnSession;

    try {
      session = await remote.learnCode({ permittedUnit: run.permittedUnit }, {
        ...run.session,
        onStep: (step) => {
          run.line(`session: ${step}`);
          run.session?.onStep?.(step);
        },
        onReport: (report, atMs) => {
          run.line(`report at ${atMs} ms: ${hex(report, 8)} ... last byte ${report[report.length - 1]}`);
          run.session?.onReport?.(report, atMs);
        },
      });
    } catch (error: unknown) {
      // The rail refuses at the start, before anything is sent, and the remote never entered a session. A failure of
      // the transport inside a session is not thrown but comes back as the ending `disconnected`, so a TransportError
      // here is from `learnCode`'s own reads before the session, and nothing but reads had been sent.
      if (!(error instanceof RailError) && !(error instanceof TransportError)) throw error;

      const refusal = error instanceof RailError
        ? `the learn rail refused the start, so the remote never entered a session: ${error.message}`
        : `the transport failed before the session, so the remote never entered one: ${error.message}`;
      run.line(refusal);

      return {
        firmware: version.firmware,
        skin: version.skin,
        refusal,
      };
    }

    run.line(`session ended: ${session.ending}, ${session.reports.length} learn reports, `
      + `${session.other.length} other reports${session.stoppedEarly ? ', stopped early' : ''}`);

    if (session.disconnect !== undefined) {
      const lost = session.disconnect;
      const refusal = disconnectSentence(lost);
      run.line(refusal);
      run.line(`last sent ${lost.lastSent === undefined ? 'nothing' : hex(lost.lastSent, 2)}, `
        + `last read ${lost.lastRead === undefined ? 'nothing' : hex(lost.lastRead, 8)}; nothing more was sent`);

      return {
        firmware: version.firmware,
        skin: version.skin,
        session,
        refusal,
      };
    }

    if (session.ending !== 'heard') {
      return {
        firmware: version.firmware,
        skin: version.skin,
        session,
        refusal: session.ending,
      };
    }

    try {
      const capture = captureOfReports(session.reports);
      run.line(`carrier ${capture.carrierHz} Hz, ${(capture.durations.length + 1) / 2} flashes, `
        + `quiet after at least ${capture.quietAfterUs} us${capture.cutInAFlash ? ', stopped in a flash' : ''}`);
      run.line(`durations ${capture.durations.join(' ')}`);

      return {
        firmware: version.firmware,
        skin: version.skin,
        session,
        capture,
      };
    } catch (error: unknown) {
      if (!(error instanceof LearnError)) throw error;

      run.line(`no capture: ${error.message}`);

      return {
        firmware: version.firmware,
        skin: version.skin,
        session,
        refusal: error.message,
      };
    }
  } finally {
    // A remote that left the bus may refuse its close as well; that is said and not thrown, so a run that met a
    // disconnect still comes back to be filed.
    try {
      await remote.close();
    } catch (error: unknown) {
      run.line(`the close failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

}

/** A disconnect in one sentence, as a run's refusal and the journal say it. */
function disconnectSentence(lost: NonNullable<LearnSession['disconnect']>): string {

  const after = lost.sinceLastReportMs === undefined
    ? 'no report had been read'
    : `${lost.sinceLastReportMs} ms after the last report`;

  return `the connection failed on a ${lost.operation} while ${PHASE_WORDS[lost.during]}, `
    + `${lost.atMs} ms into the session and ${after}: ${lost.message}`;

}

/** Where a session stood, in the words a journal line uses. */
const PHASE_WORDS: Readonly<Record<NonNullable<LearnSession['disconnect']>['during'], string>> = {
  start: 'sending the start',
  waiting: 'waiting for a key',
  listening: 'listening after a report',
  stopping: 'stopping',
};

// ---------------------------------------------------------------------------------------------------
// Filing a run in the lab, which the bench script and the bench page both do
// ---------------------------------------------------------------------------------------------------

/**
 * What one filed run needs, each part a caller's, so a test runs the whole run against a fake learner and a folder of
 * its own, and the bench page and the bench script file alike.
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
  /** Passed on to the session: its times for a test, and a caller's signal and steps for a page. */
  readonly session?: LearnOptions;
  /** The moment the run's files are named by; now, when not given. */
  readonly at?: Date;
  /** Where each line goes besides the journal; standard output, when not given. */
  readonly print?: (line: string) => void;
  /**
   * Fields a caller adds to the session's record, asked for once the session is over and before the record is
   * written: the bench page adds what the infrared monitor heard during the session.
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
 * **The record**: the unit, the build, the ending, every report as read with the milliseconds since the session
 * started beside it in `reportsAtMs`, whether the caller stopped it early, the disconnect with its moment and the last
 * report sent and read, the capture where the reports made one and the refusal where they did not.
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
