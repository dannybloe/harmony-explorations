/**
 * One learn on a remote, as the function an application calls and a bench script calls alike: the unit refused before
 * anything opens unless the library names it, the remote's version and identity read and judged, what the session
 * would send said in words, and, when the caller commits, the session run and its reports turned into a capture.
 *
 * **What an application gets** is the shape a sync already gives it, `SyncEvent` in `@freeharmony-sdk/remote`: events
 * as the learn goes, `LearnEvent`, a phase entered, something a person must do now, a report read, and one outcome at
 * the end, `LearnOutcome`, with a sentence for a person and the data to act on. A learn is stopped early through
 * `LearnRun.stop`, which ends the waiting with the session's own stop. So a screen needs no learn logic of its own: it
 * shows the latest of each kind of event, and the outcome.
 *
 * **Why a library function and not a script alone**: the same reason as every write path here, the `architecture`
 * skill. The list of units is the library's, a caller supplies only what is its own, the unit's record, the open
 * and where the lines go, and the whole run can be driven against a fake transport, which is how it is tested.
 * Filing a run in the lab is a bench's business and not this library's, `packages/bench`.
 *
 * **What lets a commit through** is `assertLearnAllowed`, applied by `HarmonyRemote.learnCode` to each report the
 * session sends, start learn and stop learn around `0x70` and `0x80`: `HARMONY_ENABLE_WRITES=1` and `HARMONY_LEARN=1`,
 * the unit, a build the session was read in and the report byte for byte. Its refusal of the first report is reported
 * as the run's refusal, and the remote was sent nothing but reads.
 */
import { readVersion } from './protocol.ts';
import { RailError, assertUnitIsPermitted } from './rails.ts';
import { HarmonyRemote } from './remote.ts';
import { LEARN_REPORT, captureOfReports, LearnError } from './learn.ts';
import { notACode } from './learncapture.ts';
import type {
  LearnCapture,
  LearnDisconnect,
  LearnOptions,
  LearnPhase,
  LearnSession,
} from './learn.ts';
import type { Transport } from './transport.ts';
import { TransportError } from './transport.ts';

/**
 * The units a learn may be run on, by the name of their record, each with the model and the skin its version block
 * has to state. One unit: the Harmony 650 of the bench, the model the session was read for on its 0.2 build.
 *
 * @privateRemarks
 * The library's list, as `FILE_FAMILY_UNITS` and the configuration writer's are, so a script reads this rather than
 * keeping a copy. A unit added here is a line beside the decision that permits it, decision 61.
 */
export const LEARN_UNITS: Readonly<Record<string, { readonly model: string; readonly skin: number }>> = {
  h650: { model: 'Harmony 650', skin: 72 },
};

/**
 * What a learn is doing, in the order it does it: the remote read and judged, the remote asked to show "Ready to
 * learn", the session open and waiting for a key, listening a moment longer once something was heard, the session
 * being stopped, and the remote sent back from the learn screen. A learn that ends early leaves out the phases after.
 */
export type LearnRunPhase =
  | 'identify'
  | 'start-learn'
  | 'waiting'
  | 'listening'
  | 'stopping'
  | 'stop-learn';

/** What a person must do while a learn runs. */
export type LearnAttention =
  // The session is open: the original remote's key is to be pressed now, once, pointed at the receiver.
  | 'press-now';

/**
 * One thing a learn reports, in the shape a sync reports in: a screen needs no more than the latest of each kind, and
 * the outcome is always the last event of a run that got as far as asking whether the unit is one it may learn on.
 */
export type LearnEvent =
  | { readonly kind: 'phase'; readonly phase: LearnRunPhase }
  | { readonly kind: 'attention'; readonly attention: LearnAttention; readonly message: string }
  // A report read off the remote inside the session, with the milliseconds since the session started, and whether it
  // carried what the receiver heard rather than the stop's answer or anything else.
  | { readonly kind: 'report'; readonly atMs: number; readonly heard: boolean }
  | { readonly kind: 'outcome'; readonly outcome: LearnOutcome };

/**
 * How a learn ended.
 *
 * * `captured`: a key was heard and the reports made a capture that holds a code, `LearnOutcome.capture`.
 * * `not-captured`: something was heard, and the reports did not make a capture; the message says why, and what to
 *   do where something can be done.
 * * `not-a-code`: the reports made a capture, and it holds no code, `notACode`: a lone flash, or a repeat frame
 *   alone. The key is to be pressed again.
 * * `nothing-heard`: the session waited its whole time and nothing was heard.
 * * `stopped`: the caller stopped the session before anything was heard.
 * * `stop-unanswered`: the remote did not answer the stop, which by the reading means the session had already ended.
 * * `start-unanswered`: the remote did not answer the request to show "Ready to learn", so the session was not opened
 *   and nothing more was sent to it.
 * * `disconnected`: the connection to the remote failed inside the session, `LearnOutcome.disconnect` says where and
 *   when; nothing more was sent to it.
 * * `dry-run`: the remote was read and judged, and nothing that is not a read was sent.
 * * `refused`: the remote was not asked to learn: a unit the library does not name, a remote that is not that unit or
 *   model, or the rail at the start. Nothing but reads reached it.
 * * `failed`: an error the run does not know ended it, and is thrown on to the caller after this outcome. A session
 *   that was open had been stopped first, `runLearnSession`.
 */
export type LearnResult =
  | 'captured'
  | 'not-captured'
  | 'not-a-code'
  | 'nothing-heard'
  | 'stopped'
  | 'stop-unanswered'
  | 'start-unanswered'
  | 'disconnected'
  | 'dry-run'
  | 'refused'
  | 'failed';

/**
 * How a learn ended, for a person and for an application. **Words for a person, data for an application**, as a
 * sync's outcome: `message` names no command, script, path or switch; what an application acts on is `result`, the
 * capture and the disconnect.
 */
export interface LearnOutcome {
  readonly result: LearnResult;
  /** Why, in a sentence, for every result but `captured`. */
  readonly message?: string;
  /** What was heard, on `captured`. The codec's `recipe.codeOfCapture` makes it the code a device's command holds. */
  readonly capture?: LearnCapture;
  /** Where and when the connection failed, on `disconnected`. */
  readonly disconnect?: LearnDisconnect;
  /**
   * Present when the remote was asked to leave the learn screen and did not, unanswered or refused: it may still show
   * "Ready to learn" until it is taken off the cable. The result and the capture stand either way.
   */
  readonly stopLearn?: 'unanswered' | 'refused';
}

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
  /** Where every line of the run's account goes, the journal a caller keeps; required, as a write path's is. */
  readonly line: (text: string) => void;
  /** Told each `LearnEvent` as it happens. What it throws is dropped: a screen never stops a session. */
  readonly onEvent?: (event: LearnEvent) => void;
  /**
   * Stop the learn early: the session stops waiting and sends its own stop, the one way out of a session the reading
   * found, and the run ends as it would have; nothing else is sent.
   */
  readonly stop?: AbortSignal;
  /** Passed on to the session: its times, for a test. */
  readonly session?: LearnOptions;
}

/** What one learn came to. */
export interface LearnRunResult {
  readonly firmware: string;
  readonly skin: number;
  /** Absent on a dry run, and when the start was refused. */
  readonly session?: LearnSession;
  /**
   * Present when the session's reports made a capture: on `captured`, and on `not-a-code`, where it is kept as the
   * evidence of what was heard and is no code.
   */
  readonly capture?: LearnCapture;
  /** Why there is no capture, when a session ran or was refused, in the journal's words. */
  readonly refusal?: string;
  /** How it ended, as the last event said it. */
  readonly outcome: LearnOutcome;
}

/** A refusal before the session, with the reason in words. */
export class LearnRunRefused extends Error {}

const hex = (bytes: Uint8Array, count: number): string => [...bytes.subarray(0, count)]
  .map((b) => b.toString(16).padStart(2, '0'))
  .join(' ');

/** Where a session stood, in the words a person reads. */
const PHASE_WORDS: Readonly<Record<LearnPhase, string>> = {
  'start learn': 'getting the remote ready to learn',
  start: 'starting',
  waiting: 'waiting for a key',
  listening: 'listening after something was heard',
  stopping: 'stopping',
  'stop learn': 'sending the remote back from the learn screen',
};

/** The sentence an outcome carries for each result but those whose words are their own. */
const MESSAGES: Readonly<Record<Exclude<LearnResult, 'captured' | 'not-captured' | 'not-a-code' | 'disconnected'>, string>> = {
  'nothing-heard': 'Nothing was heard while the remote listened.',
  stopped: 'Stopped before anything was heard.',
  'stop-unanswered': 'The remote did not answer the stop: it had already left the learn, and nothing more was sent to it.',
  'start-unanswered': 'The remote did not get ready to learn, and nothing more was sent to it.',
  'dry-run': 'The remote was checked, and nothing was sent to it.',
  refused: 'This remote was not asked to learn, and nothing but reads was sent to it.',
  failed: 'The learn stopped on an error before it finished.',
};

/**
 * One learn on the unit `run.unit` names. Throws `LearnRunRefused` for a label outside `LEARN_UNITS`, before
 * anything opens, and for a remote that is not that unit or not that model, before anything but a read is sent; the
 * outcome `refused` is told to `onEvent` first, and `failed` before any other error is thrown on, so a screen hears
 * every end.
 */
export async function learnOneCode(run: LearnRun): Promise<LearnRunResult> {

  // An observer never stops a learn: a screen that throws inside a session must not be what leaves the remote in it.
  const emit = (event: LearnEvent): void => {
    try {
      run.onEvent?.(event);
    } catch {
      // Dropped on purpose.
    }
  };

  try {
    const result = await learnUnobserved(run, emit);
    emit({ kind: 'outcome', outcome: result.outcome });

    return result;
  } catch (error: unknown) {
    const result = error instanceof LearnRunRefused ? 'refused' : 'failed';
    emit({ kind: 'outcome', outcome: { result, message: MESSAGES[result] } });

    throw error;
  }

}

/** The learn itself, every event but the outcome told to `emit`. */
async function learnUnobserved(
  run: LearnRun,
  emit: (event: LearnEvent) => void,
): Promise<LearnRunResult> {

  const unit = Object.hasOwn(LEARN_UNITS, run.unit) ? LEARN_UNITS[run.unit] : undefined;

  if (unit === undefined) {
    throw new LearnRunRefused(
      `${run.unit} is not a unit a learn may be run on; the library names ${Object.keys(LEARN_UNITS).join(', ')}`,
    );
  }

  emit({ kind: 'phase', phase: 'identify' });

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

    // What the session will send, in the journal's words: the learn entries unless the caller turned them off.
    const entries = run.session?.learnEntries ?? true;
    run.line((entries ? 'a learn sends a3 0a 07 00 and reads f0 a0, then ' : 'a learn ')
      + 'sends 70, reads the reports until a key is pressed at the receiver and a moment after, '
      + 'then sends 80 and reads until f0 70' + (entries ? ', then sends a3 0a 08 00 and reads until f0 a0' : '')
      + '; nothing else is sent while the session is open');

    const ended = (
      fields: Omit<LearnRunResult, 'firmware' | 'skin' | 'outcome'>,
      outcome: LearnOutcome,
    ): LearnRunResult => ({
      firmware: version.firmware,
      skin: version.skin,
      ...fields,
      outcome,
    });

    if (!run.commit) {
      run.line('nothing sent: a dry run sends only reads');

      return ended({}, { result: 'dry-run', message: MESSAGES['dry-run'] });
    }

    let session: LearnSession;

    try {
      session = await remote.learnCode({ permittedUnit: run.permittedUnit }, {
        ...run.session,
        ...(run.stop === undefined ? {} : { signal: run.stop }),
        onStep: (step) => {
          run.line(`session: ${step}`);

          // The session's own steps as the phases a screen shows; its last steps are the outcome's to say.
          if (step === 'start learn') {
            emit({ kind: 'phase', phase: 'start-learn' });
          } else if (step === 'stop learn') {
            emit({ kind: 'phase', phase: 'stop-learn' });
          } else if (step === 'started') {
            emit({ kind: 'phase', phase: 'waiting' });
            emit({
              kind: 'attention',
              attention: 'press-now',
              message: 'Press the key on the original remote now, once, pointed at the receiver.',
            });
          } else if (step === 'heard') {
            emit({ kind: 'phase', phase: 'listening' });
          } else if (step === 'stopping') {
            emit({ kind: 'phase', phase: 'stopping' });
          }

          run.session?.onStep?.(step);
        },
        onReport: (report, atMs) => {
          run.line(`report at ${atMs} ms: ${hex(report, 8)} ... last byte ${report[report.length - 1]}`);
          emit({
            kind: 'report',
            atMs,
            heard: report[0] === LEARN_REPORT,
          });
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

      return ended({ refusal }, { result: 'refused', message: MESSAGES.refused });
    }

    run.line(`session ended: ${session.ending}, ${session.reports.length} learn reports, `
      + `${session.other.length} other reports${session.stoppedEarly ? ', stopped early' : ''}`);

    if (session.stopLearn !== undefined) {
      run.line(`stop learn ${session.stopLearn}`
        + `${session.stopLearnRefusal === undefined ? '' : `: ${session.stopLearnRefusal}`}`);
    }

    // The learn screen left up, for the outcome of every session that ran: data for an application, which says no
    // more than that the remote may still show "Ready to learn".
    const screen = session.stopLearn === 'unanswered' || session.stopLearn === 'refused'
      ? { stopLearn: session.stopLearn }
      : {};

    if (session.disconnect !== undefined) {
      const lost = session.disconnect;
      const refusal = disconnectSentence(lost);
      run.line(refusal);
      run.line(`last sent ${lost.lastSent === undefined ? 'nothing' : hex(lost.lastSent, 2)}, `
        + `last read ${lost.lastRead === undefined ? 'nothing' : hex(lost.lastRead, 8)}; nothing more was sent`);

      const seconds = (lost.atMs / 1000).toFixed(1);

      return ended({ session, refusal }, {
        result: 'disconnected',
        message: `The connection to the remote was lost ${seconds} seconds into the learn, while `
          + `${PHASE_WORDS[lost.during]}; nothing more was sent to it.`,
        disconnect: lost,
      });
    }

    if (session.ending === 'start unanswered') {
      return ended({ session, refusal: session.ending }, {
        result: 'start-unanswered',
        message: MESSAGES['start-unanswered'],
      });
    }

    if (session.ending === 'stop unanswered') {
      return ended({ session, refusal: session.ending }, {
        result: 'stop-unanswered',
        message: MESSAGES['stop-unanswered'],
        ...screen,
      });
    }

    if (session.ending === 'nothing heard') {
      const result = session.stoppedEarly ? 'stopped' : 'nothing-heard';

      return ended({ session, refusal: session.ending }, {
        result,
        message: MESSAGES[result],
        ...screen,
      });
    }

    try {
      const capture = captureOfReports(session.reports);
      run.line(`carrier ${capture.carrierHz} Hz, ${(capture.durations.length + 1) / 2} flashes, `
        + `quiet after at least ${capture.quietAfterUs} us${capture.cutInAFlash ? ', stopped in a flash' : ''}`);
      run.line(`durations ${capture.durations.join(' ')}`);

      // A capture that holds no code is not called captured: measured on the bench Harmony 650, a lone flash and a
      // repeat frame alone came back as captures the decoder took, and neither is a code a device could send.
      const nothing = notACode(capture);

      if (nothing !== undefined) {
        run.line(`not a code: ${nothing}; the key is to be pressed again`);

        const fields = {
          session,
          capture,
          refusal: nothing,
        };

        return ended(fields, {
          result: 'not-a-code',
          message: `Something was heard, and it was not a code: ${nothing}. Press the key again.`,
          ...screen,
        });
      }

      return ended({ session, capture }, {
        result: 'captured',
        capture,
        ...screen,
      });
    } catch (error: unknown) {
      if (!(error instanceof LearnError)) throw error;

      run.line(`no capture: ${error.message}`);

      return ended({ session, refusal: error.message }, {
        result: 'not-captured',
        message: `Something was heard, and it did not make a code: ${error.message}.`,
        ...screen,
      });
    }
  } finally {
    // A remote that left the bus may refuse its close as well; that is said and not thrown, so a run that met a
    // disconnect still comes back to its caller.
    try {
      await remote.close();
    } catch (error: unknown) {
      run.line(`the close failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

}

/** A disconnect in one sentence, as a run's refusal and the journal say it. */
function disconnectSentence(lost: LearnDisconnect): string {

  const after = lost.sinceLastReportMs === undefined
    ? 'no report had been read'
    : `${lost.sinceLastReportMs} ms after the last report`;

  return `the connection failed on a ${lost.operation} while ${PHASE_WORDS[lost.during]}, `
    + `${lost.atMs} ms into the session and ${after}: ${lost.message}`;

}
