/**
 * One learn on a remote, as the function an application calls and a bench script calls alike: the unit refused before
 * anything opens unless the library names it, the remote's version and identity read and judged, what the session
 * would send said in words, and, when the caller commits, the session run and its reports turned into a capture.
 *
 * **A code is kept from two presses that agree**: `learnAgreedCode` runs one session after another on
 * the remote it opened once, compares each press heard as a code with every one before it, `capturesAgree`, and keeps
 * one of the first two that agree. `learnOneCode` is one session alone, which the bench uses to measure a single press.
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
 *
 * **On the Harmony 300 and 350 the same run goes over the file protocol**, since a learn unit states its protocol: the
 * remote is the transport `openFileBasedRemote` returned, read and judged by its identity file and `/sys/guid`, and
 * each session is `runFileLearnSession`, the open of `/ir/ir_cap`, one read of its handle, device control 6 and the
 * close, each report judged by `assertFileLearnAllowed` on the same two switches before the guard is told it may pass.
 * What a run does around its sessions, the events, the outcome, the agreement of two presses and the limits, is one
 * program for both protocols, so a screen and a bench file a learn on either alike.
 *
 * **And on the Harmony Touch over the same file protocol, as Logitech's client drives it**: read and judged by its
 * identity file alone, whose serial is the unit, and each session `runTouchLearnSession`, the same four requests with
 * the same waits and checks, Logitech's client's for all three models, each report judged by `assertTouchLearnAllowed`.
 */
import {
  readFileLearnFacts,
  readTouchLearnFacts,
  runFileLearnSession,
  runTouchLearnSession,
} from './filelearn.ts';
import { openingPingWasResent } from './filepipe.ts';
import { readVersion } from './protocol.ts';
import { BENCH_MODELS } from '@freeharmony-sdk/base/models';

import { identifiesAUnit } from './identity.ts';
import {
  LEARN_READ_ON,
  RailError,
  assertUnitIsPermitted,
  touchUnitIdentity,
  type FileLearnPermission,
  type TouchLearnPermission,
} from './rails.ts';
import { HarmonyRemote } from './remote.ts';
import { LEARN_REPORT, captureOfReports, LearnError } from './learn.ts';
import { capturesAgree, keptOf, notACode } from './learncapture.ts';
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
 * has to state and the architecture the remote is opened as: the Harmony 650 of the bench, the model the session was
 * read for on its 0.2 build, and the Harmony 600 of the bench, whose 0.2 build runs the same session byte for byte and
 * which reports skin 71, the Harmony 700 of the bench, skin 66, whose 2.8 build runs it with its data moved, and the
 * Harmony 665 of the bench, skin 75, whose 0.5 build runs it at the 650's 0.4 addresses; and the spare Harmony One,
 * skin 54 by its release word, architecture 12, whose 3.4 runs it too. Never the everyday One, which has no record.
 *
 * **And the Harmony 300 and 350 of the bench, over the file protocol**, architecture 16, each with the skin its
 * identity file states, which is the skin a learn holds it to: the 300's European printing states 79 there while its
 * USB descriptor says 78, the family's base skin, and the 350 states 104; the file write's `FILE_FAMILY_UNITS` holds
 * the same two. Their session is the 0.2 session behind `/ir/ir_cap` on their application 1.4,
 * `reference/usb-protocol/file-protocol.md`, "Learning a code", and whether either board carries a learning receiver
 * is not known.
 *
 * **And the Harmony Touch of the bench**, skin 99, architecture 17 as its identity file states it, over the file
 * protocol as Logitech's client drives it, `reference/remotes/harmony-touch/usb.md`, "Learning a code".
 *
 * **The architecture is the unit's and not the library's**: the session is one program on the Harmony 600, 650, 665
 * and 700 and on the Harmony One, `reference/architectures/harmony-one/usb.md`, "Learning a code", so the same run
 * serves a unit of either platform, and what differs is how the remote is opened, which decides how its reads are
 * judged. The version block's own architecture is what the rail judges; this one has to agree with it, since the skin
 * check below holds the remote to the unit's model.
 *
 * @privateRemarks
 * The library's list, as `FILE_FAMILY_UNITS` and the configuration writer's are, so a script reads this rather than
 * keeping a copy. A unit added here is a line beside the decision that permits it.
 */
export const LEARN_UNITS: Readonly<Record<string, LearnUnit>> = {
  h650: { model: 'Harmony 650', skin: 72, architecture: 14, protocol: 'command' },
  h600: { model: 'Harmony 600', skin: 71, architecture: 14, protocol: 'command' },
  h700: { model: 'Harmony 700', skin: 66, architecture: 14, protocol: 'command' },
  h665: { model: 'Harmony 665', skin: 75, architecture: 14, protocol: 'command' },
  one_spare: { model: 'Harmony One', skin: 54, architecture: 12, protocol: 'command' },
  h300: { model: 'Harmony 300', skin: 79, architecture: 16, protocol: 'file' },
  h350: { model: 'Harmony 350', skin: 104, architecture: 16, protocol: 'file' },
  touch: { model: 'Harmony Touch', skin: 99, architecture: 17, protocol: 'touch' },
};

/**
 * **The models a person's own remote learns on, through its adoption record**, the second door beside `LEARN_UNITS`:
 * `LearnRun.adopted`. Each is a model a bench unit of which learned a code off an original remote through this run,
 * whose builds the session was read in are the learn rail's, `LEARN_READ_ON`, and whose skins are the model table's,
 * `BENCH_MODELS`, so a remote of either printing of a model is held to it. The architecture is the one it is opened as,
 * and the protocol the one its session goes over, as a unit's are.
 *
 * @privateRemarks
 * The Harmony 600, 650, 665 and 700, whose bench units learned the KPN box's Channel Up off its own remote. The Harmony
 * One, 300, 350 and Touch learned on their bench units too, and are not here: the decision that opened this door named
 * the four of this platform. A model added here is a line beside the decision that permits it.
 */
export const ADOPTED_LEARN_MODELS: Readonly<Record<string, AdoptedLearnModel>> = {
  'Harmony 600': { architecture: 14, protocol: 'command' },
  'Harmony 650': { architecture: 14, protocol: 'command' },
  'Harmony 665': { architecture: 14, protocol: 'command' },
  'Harmony 700': { architecture: 14, protocol: 'command' },
};

/** What the learn needs to know of a model a person's own remote learns on: what it is opened as and spoken to over. */
export interface AdoptedLearnModel {
  readonly architecture: number;
  readonly protocol: 'command';
}

/**
 * **A person's own remote as its adoption record states it**, for `LearnRun.adopted`: the model and the firmware build
 * the record says it runs. Its identity is `LearnRun.permittedUnit`, which the remote on the cable has to match.
 */
export interface AdoptedLearner {
  /** The model, one of `ADOPTED_LEARN_MODELS`; any other is refused before anything is opened. */
  readonly model: string;
  /** The build the record states, refused before anything is opened unless the session was read in it. */
  readonly firmware: string;
}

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

/**
 * **How long after the session opens a person is asked to press the key**, in milliseconds: three seconds, counted
 * from the moment `0x70` was written. Until then they are told to wait; the session is open all the while and nothing
 * else is sent.
 *
 * @privateRemarks
 * Measured on the bench Harmony 650 on 0.2: of eight presses the infrared monitor
 * heard within about two seconds of Start, six were not heard by the remote at all, and after that nearly every press
 * was heard whole. The seconds are good to about one, since a learn's file name holds whole seconds and Start comes a
 * moment before `0x70` is written. The firmware arms the receiver after a wait of its own whose length is not read,
 * `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code", and no session's first report came sooner
 * than 1.17 seconds after `0x70` in twelve learns. Three seconds is past the two and the second the measure is good to.
 */
export const PRESS_AFTER_MS = 3_000;

/** What a person must do while a learn runs. */
export type LearnAttention =
  // The session is open and the remote is not yet listening: wait, and do not press yet.
  | 'wait'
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
  /**
   * The name of the unit's record; refused unless it is a key of `LEARN_UNITS`. Exactly one of this and `adopted` is
   * given.
   */
  readonly unit?: string;
  /**
   * **A person's own remote, through its adoption record**, in place of a unit of `LEARN_UNITS`: its model has to be one
   * of `ADOPTED_LEARN_MODELS`, the build its record states one the session was read in, and `permittedUnit` the record's
   * identity, one that tells a unit apart, each refused before anything is opened. On the cable it is judged as a unit
   * of the list is, by its skin against every skin of the model and its identity block against the record's, and every
   * session meets the same rail.
   */
  readonly adopted?: AdoptedLearner;
  /** The unit's identity block as recorded, or the adoption record's identity. */
  readonly permittedUnit: Uint8Array;
  /**
   * Opens the remote; called once, after the label has passed. For a unit whose protocol is the command protocol, the
   * transport `openHarmony` returns; for one of the file protocol, the Harmony 300 and 350, the one
   * `openFileBasedRemote` returns, `LEARN_UNITS`.
   */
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
  /** How long after the session opens the person is asked to press, `PRESS_AFTER_MS` when not given: for a test. */
  readonly pressAfterMs?: number;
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

/** The results whose outcome carries words of its own, or none. */
type OwnWords = 'captured' | 'not-captured' | 'not-a-code' | 'disconnected';

/** The sentence an outcome carries for each result but those whose words are their own. */
const MESSAGES: Readonly<Record<Exclude<LearnResult, OwnWords>, string>> = {
  'nothing-heard': 'Nothing was heard while the remote listened.',
  stopped: 'Stopped before anything was heard.',
  'stop-unanswered': 'The remote did not answer the stop: it had already left the learn.',
  'start-unanswered': 'The remote did not get ready to learn, and nothing more was sent to it.',
  'dry-run': 'The remote was checked, and nothing was sent to it.',
  refused: 'This remote was not asked to learn, and nothing but reads was sent to it.',
  failed: 'The learn stopped on an error before it finished.',
};

/**
 * One learn on the unit `run.unit` names, or the adopted remote `run.adopted` states. Throws `LearnRunRefused` for a
 * label outside `LEARN_UNITS`, and for an adoption record the door refuses, before anything opens, and for a remote that is not that unit or not that model, before anything but a read is sent; the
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

  const unit = targetOf(run);

  emit({ kind: 'phase', phase: 'identify' });

  const remote = learnerOf(unit, await run.open());

  try {
    const version = await remote.judge(run, unit);

    if (!run.commit) {
      run.line('nothing sent: a dry run sends only reads');

      return {
        ...version,
        outcome: { result: 'dry-run', message: MESSAGES['dry-run'] },
      };
    }

    return await learnOnce(remote, version, run, emit);
  } finally {
    await closeQuietly(remote, run.line);
  }

}

/**
 * The model and skin a learn unit's version block or identity file has to state, the architecture it is opened as,
 * and the protocol its session goes over: `command`, the Harmony One's and the 600, 650, 665 and 700's `0x70` and
 * `0x80`, `file`, the Harmony 300 and 350's `/ir/ir_cap`, or `touch`, the Harmony Touch's, the same requests as
 * Logitech's client sends them.
 */
interface LearnUnit {
  readonly model: string;
  readonly skin: number;
  readonly architecture: number;
  readonly protocol:
    | 'command'
    | 'file'
    | 'touch';
}

/**
 * **The remote a run is for, whichever door it came through**: its model, every skin that model may state, what it is
 * opened as and spoken to over, and what the journal calls it. A unit of the list states one skin; a person's own
 * remote any of its model's printings.
 */
interface LearnTarget {
  readonly model: string;
  readonly skins: readonly number[];
  readonly architecture: number;
  readonly protocol: LearnUnit['protocol'];
  /** The unit's label, or "the adopted Harmony 650". */
  readonly name: string;
  /** The line that says the remote on the cable is it. */
  readonly matched: string;
}

/**
 * A remote opened for a learn, whichever protocol it speaks: judged once, then one session after another, then closed.
 * **The run around the sessions is one program**, so the two protocols differ here and nowhere else: how the remote
 * is read and judged, and which session runs.
 */
interface Learner {
  /**
   * The remote read and held to the unit, and what a session will send said in the journal. Sends nothing but reads;
   * throws `LearnRunRefused` for a remote that is not that unit or not that model.
   */
  judge(
    run: Pick<LearnRun, 'permittedUnit' | 'line' | 'session'>,
    unit: LearnTarget,
  ): Promise<LearnVersion>;
  /** One session, judged by the protocol's rail report by report. A refusal of its first report is thrown as it came. */
  session(permittedUnit: Uint8Array, options: LearnOptions): Promise<LearnSession>;
  close(): Promise<void>;
}

/** The learner for a unit's protocol, over the transport its open returned. */
function learnerOf(unit: LearnTarget, transport: Transport): Learner {
  if (unit.protocol === 'file') return fileLearner(transport);
  if (unit.protocol === 'touch') return touchLearner(transport);

  return commandLearner(transport, unit);
}

/** A remote of the command protocol: a `HarmonyRemote`, its version block and identity block, and `learnCode`. */
function commandLearner(transport: Transport, unit: LearnTarget): Learner {

  const remote = new HarmonyRemote(transport, { architecture: unit.architecture });

  return {
    judge: (run, judgedUnit) => judged(remote, run, judgedUnit),
    session: (permittedUnit, options) => remote.learnCode({ permittedUnit }, options),
    close: () => remote.close(),
  };

}

/**
 * A remote of the file protocol, the Harmony 300 and 350: its identity file and `/sys/guid` read once, before the
 * first session, and every session judged against those reads, `runFileLearnSession`.
 */
function fileLearner(transport: Transport): Learner {

  // Set by `judge`, which every run calls before its first session; a session before it has nothing to be judged on.
  let facts: FileLearnPermission | undefined;

  return {
    judge: async (run, unit) => {

      facts = await readFileLearnFacts(transport, run.permittedUnit);

      const firmware = facts.sysinfo.get('fw_ver') ?? 'unknown';
      const stated = facts.sysinfo.get('skin');
      // The identity file states the skin in hexadecimal, as the file write reads it.
      const skin = stated === undefined ? Number.NaN : Number.parseInt(stated, 16);
      run.line(`firmware ${firmware}, skin ${Number.isNaN(skin) ? 'unknown' : skin}`);

      if (!unit.skins.includes(skin)) {
        throw new LearnRunRefused(
          `the remote states skin ${stated === undefined ? 'nothing' : skin}, and ${unit.name} is a ${unit.model}, `
            + `skin ${unit.skins.join(' or ')}`,
        );
      }

      try {
        assertUnitIsPermitted({ identityBlock: facts.guid, permittedUnit: run.permittedUnit });
      } catch (error: unknown) {
        throw new LearnRunRefused(error instanceof Error ? error.message : String(error));
      }

      run.line(unit.matched);

      // Whether the remote dropped the first report of this connection, which its USB layer does after it starts:
      // the one thing a run that works on the first click cannot otherwise show.
      run.line(openingPingWasResent(transport)
        ? 'the first opening ping met silence and the second was answered'
        : 'the opening ping was answered at the first try');
      run.line('a learn opens /ir/ir_cap for reading and waits up to 40 s for a size of 0, reads its handle once and '
        + 'waits for its reply and ten reports, pauses a second, sends device control 6 and reads until f0 70 for up '
        + 'to 30 s, then closes the handle and waits up to 30 s, as Logitech\'s client does; an answer that fails its '
        + 'check ends the learn with nothing more sent, and a wait that runs out is followed by the rest');

      return {
        firmware,
        skin,
      };

    },
    session: (_permittedUnit, options) => {

      if (facts === undefined) throw new LearnError('the remote was not read and judged before the session');

      // The facts carry the unit the run named, which `judge` held `/sys/guid` to; the rail holds it again per report.
      return runFileLearnSession(transport, facts, options);

    },
    close: () => transport.close(),
  };

}

/**
 * A Harmony Touch: its identity file read once, before the first session, the skin and the unit by its serial held to
 * the run's unit, and every session judged against that read, `runTouchLearnSession`.
 */
function touchLearner(transport: Transport): Learner {

  // Set by `judge`, which every run calls before its first session.
  let facts: TouchLearnPermission | undefined;

  return {
    judge: async (run, unit) => {

      facts = await readTouchLearnFacts(transport, run.permittedUnit);

      const firmware = facts.sysinfo.get('fw_ver') ?? 'unknown';
      const stated = facts.sysinfo.get('skin');
      const skin = stated === undefined ? Number.NaN : Number.parseInt(stated, 16);
      run.line(`firmware ${firmware}, skin ${Number.isNaN(skin) ? 'unknown' : skin}`);

      if (!unit.skins.includes(skin)) {
        throw new LearnRunRefused(
          `the remote states skin ${stated === undefined ? 'nothing' : skin}, and ${unit.name} is a ${unit.model}, `
            + `skin ${unit.skins.join(' or ')}`,
        );
      }

      // The unit by the identity file's serial, as the request channel compares it.
      try {
        assertUnitIsPermitted({ identityBlock: touchUnitIdentity(facts.sysinfo), permittedUnit: run.permittedUnit });
      } catch (error: unknown) {
        throw new LearnRunRefused(error instanceof Error ? error.message : String(error));
      }

      run.line(unit.matched);
      run.line(openingPingWasResent(transport)
        ? 'the first opening ping met silence and the second was answered'
        : 'the opening ping was answered at the first try');
      run.line('a learn opens /ir/ir_cap for reading and waits up to 40 s for a size of 0, reads its handle once and '
        + 'waits for its reply and ten reports, pauses a second, sends device control 6 and reads until f0 70 for up '
        + 'to 30 s, then closes the handle and waits up to 30 s, as Logitech\'s client does; an answer that fails its '
        + 'check ends the learn with nothing more sent, and a wait that runs out is followed by the rest');

      return {
        firmware,
        skin,
      };

    },
    session: (_permittedUnit, options) => {

      if (facts === undefined) throw new LearnError('the remote was not read and judged before the session');

      return runTouchLearnSession(transport, facts, options);

    },
    close: () => transport.close(),
  };

}

/** The firmware and skin a judged remote stated. */
interface LearnVersion {
  readonly firmware: string;
  readonly skin: number;
}

/** The unit a label names in `LEARN_UNITS`; throws `LearnRunRefused` for any other, before anything opens. */
function unitOf(label: string): LearnTarget {

  const unit = Object.hasOwn(LEARN_UNITS, label) ? LEARN_UNITS[label] : undefined;

  if (unit === undefined) {
    throw new LearnRunRefused(
      `${label} is not a unit a learn may be run on; the library names ${Object.keys(LEARN_UNITS).join(', ')}`,
    );
  }

  return {
    model: unit.model,
    skins: [unit.skin],
    architecture: unit.architecture,
    protocol: unit.protocol,
    name: label,
    matched: `the unit on the cable is the recorded ${label}`,
  };

}

/**
 * The adopted remote a record states, after every check that needs no remote, each refused with `LearnRunRefused`
 * before anything opens: a model not on `ADOPTED_LEARN_MODELS`, a build the session was not read in, and an identity
 * that tells no unit apart, which would match every remote of the model.
 */
function adoptedOf(adopted: AdoptedLearner, permittedUnit: Uint8Array): LearnTarget {

  const { model, firmware } = adopted;
  const facts = Object.hasOwn(ADOPTED_LEARN_MODELS, model) ? ADOPTED_LEARN_MODELS[model] : undefined;

  if (facts === undefined) {
    throw new LearnRunRefused(`a ${model} is not a model a person's own remote learns on: those are `
      + `${Object.keys(ADOPTED_LEARN_MODELS).join(', ')}`);
  }

  const builds = LEARN_READ_ON[facts.architecture] ?? [];

  if (!builds.includes(firmware)) {
    throw new LearnRunRefused(`the record says the ${model} runs firmware ${firmware}, and the learn session is read on `
      + `${builds.join(', ')} only`);
  }

  if (!identifiesAUnit(permittedUnit)) {
    throw new LearnRunRefused('the record\'s unit identity carries no per unit value, so nothing can say whether the '
      + 'remote on the cable is that unit');
  }

  // Every printing of the model, so a person's European remote is held to its own skin as surely as an American one.
  const skins = BENCH_MODELS.find((one) => one.name === model)?.skins ?? [];

  return {
    model,
    skins,
    architecture: facts.architecture,
    protocol: facts.protocol,
    name: `the adopted ${model}`,
    matched: `the unit on the cable is the adopted ${model}, by its identity block`,
  };

}

/** The remote a run is for, through the door it names: exactly one of a unit's label and an adoption record. */
function targetOf(run: Pick<LearnRun, 'unit' | 'adopted' | 'permittedUnit'>): LearnTarget {

  if ((run.unit === undefined) === (run.adopted === undefined)) {
    throw new LearnRunRefused('a learn names one remote: a unit of the library\'s list or an adoption record, not both '
      + 'and not neither');
  }

  return run.adopted === undefined ? unitOf(run.unit!) : adoptedOf(run.adopted, run.permittedUnit);

}

/**
 * The remote's version read and held to the unit's skin, its identity block to the unit's record, and what a session
 * will send said in the journal. Sends nothing but reads; throws `LearnRunRefused` for a remote that is not that unit
 * or not that model.
 */
async function judged(
  remote: HarmonyRemote,
  run: Pick<LearnRun, 'permittedUnit' | 'line' | 'session'>,
  unit: LearnTarget,
): Promise<LearnVersion> {

  const version = readVersion(await remote.getVersion());
  run.line(`firmware ${version.firmware}, skin ${version.skin}`);

  if (!unit.skins.includes(version.skin)) {
    throw new LearnRunRefused(
      `the remote states skin ${version.skin}, and ${unit.name} is a ${unit.model}, skin ${unit.skins.join(' or ')}`,
    );
  }

  const identityBlock = await remote.readUnitIdentity();

  try {
    assertUnitIsPermitted({ identityBlock, permittedUnit: run.permittedUnit });
  } catch (error: unknown) {
    throw new LearnRunRefused(error instanceof Error ? error.message : String(error));
  }

  run.line(unit.matched);

  // What the session will send, in the journal's words: the learn entries unless the caller turned them off.
  const entries = run.session?.learnEntries ?? true;
  run.line((entries ? 'a learn sends a3 0a 07 00 and reads f0 a0, then ' : 'a learn ')
    + 'sends 70, reads the reports until a key is pressed at the receiver and a moment after, '
    + 'then sends 80 and reads until f0 70' + (entries ? ', then sends a3 0a 08 00 and reads until f0 a0' : '')
    + '; nothing else is sent while the session is open');

  return {
    firmware: version.firmware,
    skin: version.skin,
  };

}

/**
 * One session on a remote already judged, and what its reports came to. Every event but the outcome is told to
 * `emit`; the remote is left open for the caller to close.
 */
async function learnOnce(
  remote: Learner,
  version: LearnVersion,
  run: Pick<LearnRun, 'permittedUnit' | 'line' | 'stop' | 'session' | 'pressAfterMs'>,
  emit: (event: LearnEvent) => void,
): Promise<LearnRunResult> {

  const pressAfterMs = run.pressAfterMs ?? PRESS_AFTER_MS;

  // The wait before "press now": set as the session opens, and cleared once something is heard or the session stops,
  // whichever comes first, so a person is never asked to press after the key was heard.
  let pressNow: ReturnType<typeof setTimeout> | undefined;

  const quiet = (): void => {
    clearTimeout(pressNow);
    pressNow = undefined;
  };

  const ask = (opened: number): void => {
    pressNow = setTimeout(() => {
      pressNow = undefined;
      run.line(`the person is told to press now, ${Date.now() - opened} ms after the session opened`);
      emit({
        kind: 'attention',
        attention: 'press-now',
        message: 'Press the key on the original remote now, once, pointed at the receiver.',
      });
    }, pressAfterMs);
  };

  try {
    return await sessionOnce(
      remote,
      version,
      run,
      emit,
      ask,
      quiet,
    );
  } finally {
    quiet();
  }

}

/**
 * The session of `learnOnce` itself: `ask` is called as the session opens, with the moment, to set the wait before
 * the key is asked for, and `quiet` once something is heard or the session stops.
 */
async function sessionOnce(
  remote: Learner,
  version: LearnVersion,
  run: Pick<LearnRun, 'permittedUnit' | 'line' | 'stop' | 'session'>,
  emit: (event: LearnEvent) => void,
  ask: (opened: number) => void,
  quiet: () => void,
): Promise<LearnRunResult> {

  const ended = (
    fields: Omit<LearnRunResult, 'firmware' | 'skin' | 'outcome'>,
    outcome: LearnOutcome,
  ): LearnRunResult => ({
    firmware: version.firmware,
    skin: version.skin,
    ...fields,
    outcome,
  });

  let session: LearnSession;

  try {
    session = await remote.session(run.permittedUnit, {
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
          // The session is open and the receiver not yet armed: the person waits, and is asked to press after
          // `PRESS_AFTER_MS`.
          emit({ kind: 'phase', phase: 'waiting' });
          run.line('the person is told to wait');
          emit({
            kind: 'attention',
            attention: 'wait',
            message: 'Wait: the remote is getting ready to listen. Do not press yet.',
          });
          ask(Date.now());
        } else if (step === 'heard') {
          quiet();
          emit({ kind: 'phase', phase: 'listening' });
        } else if (step === 'stopping') {
          quiet();
          emit({ kind: 'phase', phase: 'stopping' });
        } else if (step === 'disconnected') {
          quiet();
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
    // here is from `learnCode`'s own reads before the session, and nothing but reads had been sent. A session over the
    // file protocol reads nothing before its open, its facts having been read once by `judge`, and its rail is
    // `assertFileLearnAllowed`, whose refusal is a RailError as well.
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
    // The first report's own sequence, as Logitech's client reads it; the reports after it must follow on.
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

}

/**
 * Closes the remote a learn opened. A remote that left the bus may refuse its close as well; that is said and not
 * thrown, so a run that met a disconnect still comes back to its caller.
 */
async function closeQuietly(
  remote: Learner,
  line: (text: string) => void,
): Promise<void> {

  try {
    await remote.close();
  } catch (error: unknown) {
    line(`the close failed: ${error instanceof Error ? error.message : String(error)}`);
  }

}

// ---------------------------------------------------------------------------------------------------
// A code learned from two presses that agree
// ---------------------------------------------------------------------------------------------------

/**
 * **How many presses heard as codes a learn compares before it gives up**: four, each one compared with every one
 * before it, so after two that differ the person is asked twice more at most.
 *
 * @privateRemarks
 * Measured on the bench Harmony 650 on 0.2: of 24 captures the learn page filed that held a code by
 * `FEWEST_FLASHES_OF_A_CODE`, 21 were whole and 3 broken, a fading LG frame, a fading Denon frame and an LG frame
 * caught part way. Were each press whole seven times in eight, independently of the one before, which is not shown,
 * fewer than two whole ones among four would come about once in 140 learns, and among three once in 23. A code that
 * comes back broken on every press then ends after four presses rather than having the person press on.
 */
export const LEARN_MOST_PRESSES = 4;

/**
 * **How many sessions a learn runs at most**, counting those that brought no code: eight, twice `LEARN_MOST_PRESSES`.
 *
 * @privateRemarks
 * Measured on the bench Harmony 650 on 0.2: of 31 sessions filed, 7 brought no capture that held a code, two with
 * nothing heard, two whose reports came incomplete, one single flash and two repeat frames alone. So four presses heard
 * as codes take about five sessions, and eight leaves room for that while a learn whose presses the remote never hears
 * still ends by itself.
 */
export const LEARN_MOST_SESSIONS = 8;

/**
 * Why a press is asked for again: nothing was heard, what was heard was not a code or not heard whole, or the presses
 * heard as codes so far differ.
 */
export type LearnAgain =
  | 'nothing-heard'
  | 'not-a-code'
  | 'not-captured'
  | 'differ';

/**
 * One thing a learn of two agreeing presses reports, in the shape `LearnEvent` has.
 *
 * * `press`: a session is about to start, to take press `press` of `of`: 1 of 2, 2 of 2, and once more past two,
 *   with why the key is asked for again where it is. The message is the line a screen shows a person.
 * * `session`: an event of session `session`, as `learnOneCode` tells it, its outcome included. The remote is opened
 *   and judged once, before the first session, and that phase is told as the first session's.
 * * `compared`: a press heard as a code, compared with every one before it, and the presses it agrees with.
 * * `outcome`: how the learn ended, always last.
 */
export type AgreedLearnEvent =
  | {
    readonly kind: 'press';
    readonly press: number;
    readonly of: number;
    readonly again?: LearnAgain;
    readonly message: string;
  }
  | { readonly kind: 'session'; readonly session: number; readonly event: LearnEvent }
  | {
    readonly kind: 'compared';
    readonly press: number;
    readonly agreesWith: readonly number[];
    readonly message: string;
  }
  | { readonly kind: 'outcome'; readonly outcome: AgreedLearnOutcome };

/**
 * How a learn of two agreeing presses ended.
 *
 * * `agreed`: two presses agree, `AgreedLearnOutcome.agreed`, and the capture of one of them is kept,
 *   `AgreedLearnOutcome.capture`.
 * * `no-agreement`: `LEARN_MOST_PRESSES` presses were heard as codes and no two agree, or `LEARN_MOST_SESSIONS`
 *   sessions ran without two that agree; no code is kept.
 * * `learn-screen-left`: a session's stop learn went unanswered or was refused, so no further session was started. On
 *   the Harmony 300 and 350, which have no screen, stop learn is the close of the capture file, and its message says
 *   to take the remote off the cable, which ends what the close did not.
 * * The rest as `LearnResult` says, for the session that ended the learn: `stopped`, also for a stop between two
 *   sessions; `stop-unanswered`, `start-unanswered`, `disconnected`, `dry-run`, `refused` and `failed`.
 */
export type AgreedLearnResult =
  | 'agreed'
  | 'no-agreement'
  | 'learn-screen-left'
  | 'stopped'
  | 'stop-unanswered'
  | 'start-unanswered'
  | 'disconnected'
  | 'dry-run'
  | 'refused'
  | 'failed';

/** How a learn of two agreeing presses ended, for a person and for an application, as `LearnOutcome` is. */
export interface AgreedLearnOutcome {
  readonly result: AgreedLearnResult;
  /** Why, in a sentence, for every result. */
  readonly message: string;
  /** The code kept, on `agreed`. The codec's `recipe.codeOfCapture` makes it the code a device's command holds. */
  readonly capture?: LearnCapture;
  /** The two presses that agree, the earlier first, on `agreed`. */
  readonly agreed?: readonly [number, number];
  /** Which of the two presses was kept, `keptOf`, on `agreed`. */
  readonly kept?: number;
  /** How many presses were heard as codes. */
  readonly presses: number;
  /** How many sessions ran. */
  readonly sessions: number;
  /** Where and when the connection failed, on `disconnected`. */
  readonly disconnect?: LearnDisconnect;
  /** As `LearnOutcome.stopLearn`, for the last session. */
  readonly stopLearn?: 'unanswered' | 'refused';
}

/** What a caller has for a learn of two agreeing presses: what `LearnRun` holds, with this learn's events. */
export interface AgreedLearnRun extends Omit<LearnRun, 'onEvent'> {
  /** Told each `AgreedLearnEvent` as it happens. What it throws is dropped: a screen never stops a session. */
  readonly onEvent?: (event: AgreedLearnEvent) => void;
}

/** One session of a learn of two agreeing presses. */
export interface AgreedLearnSession {
  readonly result: LearnRunResult;
  /** Which press it was counted as, when it was heard as a code. */
  readonly press?: number;
  /** The presses before it that it agrees with, when it was heard as a code. */
  readonly agreesWith?: readonly number[];
}

/** What a learn of two agreeing presses came to. */
export interface AgreedLearnRunResult {
  readonly firmware: string;
  readonly skin: number;
  /** Every session that ran, in order; none on a dry run. */
  readonly sessions: readonly AgreedLearnSession[];
  /** The code kept, on `agreed`. */
  readonly capture?: LearnCapture;
  readonly outcome: AgreedLearnOutcome;
}

/** The results a session ends a learn of two agreeing presses with, whatever came before it. */
const ENDS_THE_LEARN = [
  'stopped',
  'stop-unanswered',
  'start-unanswered',
  'disconnected',
  'refused',
] as const;

/** Whether a session's result ends a learn of two agreeing presses, `ENDS_THE_LEARN`. */
function endsTheLearn(result: LearnResult): result is (typeof ENDS_THE_LEARN)[number] {
  return (ENDS_THE_LEARN as readonly string[]).includes(result);
}

/** The line a person is shown before a session: which press of how many, and why again where it is. */
function askFor(press: number, again: LearnAgain | undefined): string {

  const next = press <= 2 ? `press again: ${press} of 2` : 'press once more';

  if (again === 'nothing-heard') return `Nothing heard, ${next}.`;
  if (again === 'not-a-code') return `Not a code, ${next}.`;
  if (again === 'not-captured') return `Not heard whole, ${next}.`;

  if (again === 'differ') {
    return press === 3 ? 'These two differ, press once more.' : `No two of these ${press - 1} agree, press once more.`;
  }

  return `Press ${press} of 2.`;

}

/** A press heard as a code and compared, in a sentence. */
function comparedWords(press: number, agreesWith: readonly number[]): string {

  if (agreesWith.length > 0) return `Press ${press} agrees with press ${agreesWith[0]}.`;
  if (press === 1) return 'Press 1 heard.';

  return `Press ${press} differs from ${press === 2 ? 'press 1' : 'each press before it'}.`;

}

/**
 * A code learned from two presses that agree, on the unit `run.unit` names or the adopted remote `run.adopted` states:
 * one session after another, each its own, start learn, `0x70`, `0x80` and stop learn as `learnOneCode` runs it, until
 * the captures of two presses agree, `capturesAgree`.
 *
 * * **A press is counted when it is heard as a code.** A session in which nothing was heard, whose capture holds no
 *   code, `notACode`, or whose reports made no capture is not counted, and the same press is asked for again.
 * * **Each press heard as a code is compared with every one before it**, and the learn ends as soon as any two agree.
 *   The capture kept is `keptOf` the two: the shorter, which keeps less that was never compared.
 * * **It gives up** after `LEARN_MOST_PRESSES` presses heard as codes with no two agreeing, or after
 *   `LEARN_MOST_SESSIONS` sessions, and keeps no code.
 * * **A stop ends it at any point**: inside a session through the session's own stop, between two by starting no
 *   further one. A session whose stop learn went unanswered or was refused ends it too, since the remote may still be
 *   on the learn screen, and so does a session that ended any way but with something heard or nothing heard.
 *
 * The remote is opened, read and judged once, before the first session, and closed after the last. Throws as
 * `learnOneCode` does, the outcome told first.
 */
export async function learnAgreedCode(run: AgreedLearnRun): Promise<AgreedLearnRunResult> {

  // As `learnOneCode`'s: an observer never stops a learn.
  const emit = (event: AgreedLearnEvent): void => {
    try {
      run.onEvent?.(event);
    } catch {
      // Dropped on purpose.
    }
  };

  // Kept as the learn goes, so an outcome told on a throw still says how far it got.
  const tally = {
    presses: 0,
    sessions: 0,
  };

  try {
    const result = await agreeUnobserved(run, emit, tally);
    emit({ kind: 'outcome', outcome: result.outcome });

    return result;
  } catch (error: unknown) {
    const result = error instanceof LearnRunRefused ? 'refused' : 'failed';
    emit({
      kind: 'outcome',
      outcome: {
        result,
        message: MESSAGES[result],
        ...tally,
      },
    });

    throw error;
  }

}

/** The learn of two agreeing presses itself, every event but the outcome told to `emit`. */
async function agreeUnobserved(
  run: AgreedLearnRun,
  emit: (event: AgreedLearnEvent) => void,
  tally: { presses: number; sessions: number },
): Promise<AgreedLearnRunResult> {

  const unit = targetOf(run);

  // A session's events, each told with the session's number.
  const tell = (session: number) => (event: LearnEvent): void => emit({ kind: 'session', session, event });

  tell(1)({ kind: 'phase', phase: 'identify' });

  const remote = learnerOf(unit, await run.open());

  try {
    const version = await remote.judge(run, unit);
    const sessions: AgreedLearnSession[] = [];
    const counted: { readonly press: number; readonly capture: LearnCapture }[] = [];

    const ended = (outcome: Omit<AgreedLearnOutcome, 'presses' | 'sessions'>): AgreedLearnRunResult => ({
      ...version,
      sessions,
      ...(outcome.capture === undefined ? {} : { capture: outcome.capture }),
      outcome: {
        ...outcome,
        ...tally,
      },
    });

    if (!run.commit) {
      run.line('nothing sent: a dry run sends only reads');

      return ended({ result: 'dry-run', message: MESSAGES['dry-run'] });
    }

    let again: LearnAgain | undefined;

    // Asked each time, since a stop comes from outside at any moment, an event told on the way included.
    const stopAsked = (): boolean => run.stop?.aborted === true;

    for (;;) {
      if (stopAsked()) {
        run.line('stopped between two sessions');

        return ended({ result: 'stopped', message: AGREED_MESSAGES.stopped });
      }

      if (tally.sessions >= LEARN_MOST_SESSIONS) {
        run.line(`${tally.sessions} sessions ran with no two presses that agree`);

        return ended({
          result: 'no-agreement',
          message: `${tally.sessions} learns brought no two presses that agree, so no code was kept.`,
        });
      }

      const number = tally.sessions + 1;
      const press = tally.presses + 1;
      const message = askFor(press, again);

      run.line(`session ${number}, for press ${press}: ${message}`);
      emit({
        kind: 'press',
        press,
        of: Math.max(2, press),
        ...(again === undefined ? {} : { again }),
        message,
      });

      // A stop asked for as the press was: no session is started for it.
      if (stopAsked()) {
        run.line('stopped before the session started');

        return ended({ result: 'stopped', message: AGREED_MESSAGES.stopped });
      }

      const told = tell(number);
      const result = await learnOnce(remote, version, run, told);
      const { outcome } = result;
      tally.sessions = number;
      told({ kind: 'outcome', outcome });

      const screen = outcome.stopLearn === undefined ? {} : { stopLearn: outcome.stopLearn };

      if (endsTheLearn(outcome.result)) {
        sessions.push({ result });

        return ended({
          result: outcome.result,
          message: outcome.result === 'stopped' ? AGREED_MESSAGES.stopped : outcome.message ?? '',
          ...(outcome.disconnect === undefined ? {} : { disconnect: outcome.disconnect }),
          ...screen,
        });
      }

      if (outcome.result === 'captured' && result.capture !== undefined) {
        const capture = result.capture;

        // Compared with every press before it, each verdict in the journal with its reason.
        const verdicts = counted.map((one) => ({
          press: one.press,
          capture: one.capture,
          agreement: capturesAgree(one.capture, capture),
        }));

        for (const verdict of verdicts) {
          run.line(`press ${press} against press ${verdict.press}: `
            + `${verdict.agreement.agree ? 'they agree' : `they differ, ${verdict.agreement.why}`}`);
        }

        const agreesWith = verdicts
          .filter((verdict) => verdict.agreement.agree)
          .map((verdict) => verdict.press);

        counted.push({ press, capture });
        sessions.push({ result, press, agreesWith });
        tally.presses = press;
        emit({
          kind: 'compared',
          press,
          agreesWith,
          message: comparedWords(press, agreesWith),
        });

        const partner = verdicts.find((verdict) => verdict.agreement.agree);

        if (partner !== undefined) {
          const kept = keptOf(partner.capture, capture);
          const keptPress = kept === capture ? press : partner.press;
          run.line(`presses ${partner.press} and ${press} agree; press ${keptPress} is kept`);

          return ended({
            result: 'agreed',
            message: `Presses ${partner.press} and ${press} agree; the code of press ${keptPress} is kept.`,
            capture: kept,
            agreed: [partner.press, press],
            kept: keptPress,
            ...screen,
          });
        }

        if (tally.presses >= LEARN_MOST_PRESSES) {
          run.line(`${tally.presses} presses heard as codes, and no two agree`);

          return ended({
            result: 'no-agreement',
            message: `${tally.presses} presses were heard as codes and no two agree, so no code was kept.`,
            ...screen,
          });
        }

        again = tally.presses >= 2 ? 'differ' : undefined;
      } else {
        // Nothing heard, not a code, or no capture: not counted, and the same press is asked for again.
        sessions.push({ result });
        again = againOf(outcome.result);
      }

      if (outcome.stopLearn !== undefined) {
        // The Harmony 300 and 350 have no screen: what their session leaves is the capture file open, which the
        // remote's file protocol holds until the bus is suspended, so the person is told that instead.
        const left = unit.protocol === 'command' ? 'learn-screen-left' : 'learn-file-left';
        run.line(unit.protocol !== 'command'
          ? 'the remote did not answer the close of /ir/ir_cap, so no further session is started'
          : 'the remote did not leave the learn screen, so no further session is started');

        return ended({
          result: 'learn-screen-left',
          message: AGREED_MESSAGES[left],
          ...screen,
        });
      }
    }
  } finally {
    await closeQuietly(remote, run.line);
  }

}

/** Why the press is asked for again after a session that was not counted. */
function againOf(result: LearnResult): LearnAgain {

  if (result === 'nothing-heard') return 'nothing-heard';
  if (result === 'not-a-code') return 'not-a-code';

  return 'not-captured';

}

/** The sentences of a learn of two agreeing presses that are its own. */
const AGREED_MESSAGES = {
  stopped: 'Stopped before two presses agreed, so no code was kept.',
  'learn-screen-left': 'The remote did not leave the learn screen, so no further press was asked for; it may show '
    + 'Ready to learn until it is taken off the cable.',
  'learn-file-left': 'The remote did not answer the end of the learn, so no further press was asked for; take it off '
    + 'the cable before the next learn.',
} as const;

/** A disconnect in one sentence, as a run's refusal and the journal say it. */
function disconnectSentence(lost: LearnDisconnect): string {

  const after = lost.sinceLastReportMs === undefined
    ? 'no report had been read'
    : `${lost.sinceLastReportMs} ms after the last report`;

  return `the connection failed on a ${lost.operation} while ${PHASE_WORDS[lost.during]}, `
    + `${lost.atMs} ms into the session and ${after}: ${lost.message}`;

}
