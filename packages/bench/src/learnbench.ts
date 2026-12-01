/**
 * The learn page's half on the server: one learn at a time on a bench unit, started and stopped from the page, its
 * events kept as the latest of each kind, and its outcome shown beside what the infrared monitor heard meanwhile.
 *
 * **No learn logic of its own.** The learn is the SDK's, a code from two presses that agree, `learnAgreedCode`
 * through `learnAgreedAndFile`, with the events and the outcome an application gets, and a capture's numbers are the
 * codec's, `captureNumbers`. What is here is what a bench adds: which unit and which switches, the lab's record of the
 * unit, the Flirc's frames heard during each session and the press among them the remote heard, the comparison of the
 * kept code with it, and the filing.
 *
 * **What reaches a remote from here** is a learn through `HarmonyRemote.learnCode`, behind the learn rail, or on a
 * Harmony 300 or 350 through `runFileLearnSession`, behind the file learn rail, and nothing else: before a learn
 * starts the page only enumerates, which opens nothing, and while one runs it does not even do that, since the remote
 * is open and the session owns its channel. The switches are the rail's own, read when `rails.ts` loads, so a bench
 * started without them says so and refuses a start; the rail would refuse it anyway. Which remote a learn opens is
 * the unit's: `open` is told the unit, so it opens one of the command protocol or of the file protocol as
 * `LEARN_UNITS` states.
 */
import { captureNumbers } from '@freeharmony-sdk/config';
import type { Transport } from '@freeharmony-sdk/usb';
import {
  LEARN_UNITS,
  type AgreedLearnEvent,
  type AgreedLearnOutcome,
  type AgreedLearnRunResult,
  type LearnAgain,
  type LearnAttention,
  type LearnDisconnect,
  type LearnOptions,
  type LearnRunPhase,
  type LearnRunResult,
} from '@freeharmony-sdk/usb/write';

import type { AttachedRemote } from './bench.ts';
import type { HeardFrame } from './irmonitor.ts';
import {
  learnAgreedAndFile,
  type AgreedLearnAndFile,
  type AgreedLearnFiled,
  type SessionWindow,
} from './learnfile.ts';

/** What the learn page is given, each part injected so the whole of it runs against a fake learner in a test. */
export interface LearnBenchDeps {
  /** The two switches as the rail read them: `HARMONY_ENABLE_WRITES=1` and `HARMONY_LEARN=1`. */
  readonly switches: { readonly writes: boolean; readonly learn: boolean };
  /** Which Harmonys are on the cable, by enumeration, which opens nothing. */
  enumerate(): Promise<AttachedRemote[]>;
  /**
   * Opens the one remote on the cable for a learn on `unit`: through `openHarmony` for a unit of the command protocol,
   * through `openFileBasedRemote` for one of the file protocol, as `LEARN_UNITS` states, `openSoleLearnRemote`.
   */
  open(unit: string): Promise<Transport>;
  /** The unit's identity block as the lab records it, or undefined where it records none. */
  identity(unit: string): Uint8Array | undefined;
  /** The lab directory a learn is filed in. */
  lab(): string | undefined;
  /** Starts the infrared monitor listening, so it hears the press the remote learns. */
  listen(): void;
  /** The frames the monitor heard lately, oldest first. */
  heard(): readonly HeardFrame[];
  now(): Date;
  /** The learn and its filing; `learnAgreedAndFile`, unless a test hands in its own. */
  readonly learn?: (options: AgreedLearnAndFile) => Promise<AgreedLearnFiled>;
  /** Passed on to the session: its times, for a test. */
  readonly session?: LearnOptions;
  /** How long a learn waits for a key, in milliseconds; the session's own default when not given. */
  readonly waitMs?: number;
}

/**
 * The press the remote heard in a session, as the monitor heard it, `pressHeardBy`: the first frame of that press, and
 * what named it.
 */
export interface MonitorHeard {
  readonly seq: number;
  readonly at: string;
  /** The number the monitor decoded, as the catalogue keys it, where it decoded one. */
  readonly number: string | undefined;
  readonly bits: number | undefined;
  /** What the bench remotes' configurations call it, `device command`, where any holds it. */
  readonly names: readonly string[];
}

/** A learn's outcome as the page shows it. */
export interface LearnOutcomeView {
  readonly result: AgreedLearnOutcome['result'] | 'error';
  readonly message?: string;
  /** The two presses that agree and the one kept, on `agreed`. */
  readonly agreed?: AgreedLearnOutcome['agreed'];
  readonly kept?: number;
  /** How many presses were heard as codes, and how many sessions ran. */
  readonly presses?: number;
  readonly sessions?: number;
  /** The capture in three numbers: the carrier, how many flashes, and how long from the first flash to the last. */
  readonly capture?: {
    readonly carrierHz: number;
    readonly flashes: number;
    readonly totalUs: number;
  };
  readonly disconnect?: Pick<LearnDisconnect, 'during' | 'operation' | 'atMs' | 'sinceLastReportMs'>;
  /** Stop learn unanswered or refused: the remote may still show "Ready to learn" until it is taken off the cable. */
  readonly stopLearn?: AgreedLearnOutcome['stopLearn'];
  /** The kept press as the monitor heard it, `pressHeardBy` in its session, where the monitor heard it. */
  readonly monitor?: MonitorHeard;
  /** The numbers the kept code reads as, through the codec's own reader. */
  readonly captureNumbers?: readonly string[];
  /**
   * Whether the capture reads as the number the monitor heard, on a capture and a monitor frame with a number; absent
   * where either has none, since then there is nothing to compare.
   */
  readonly agrees?: boolean;
  /** The lab files the learn went into: the run's record, and each session's. */
  readonly record?: string;
  readonly sessionRecords?: readonly string[];
  readonly journal?: string;
  /** The session the kept code came from, by its number, and its record, on `agreed`. */
  readonly keptSession?: number;
  readonly keptRecord?: string;
}

/**
 * A learn of the bench starting or ending, told to whoever watches the bench's learns, `LearnBench.watch`: the
 * infrared monitor's test runs, which keep a learn on the step it was started in.
 */
export type LearnChange =
  | { readonly kind: 'started'; readonly unit: string; readonly startedAt: string }
  | {
    readonly kind: 'ended';
    readonly unit: string;
    readonly startedAt: string;
    readonly outcome: LearnOutcomeView;
  };

/** The press a learn asked for last: which, of how many, why again where it was, and the line a person reads. */
export interface PressView {
  readonly press: number;
  readonly of: number;
  readonly again?: LearnAgain;
  readonly message: string;
}

/** What the page shows: whether it may learn, what is on the cable, the learn in progress, and the last outcome. */
export interface LearnView {
  readonly enabled: boolean;
  /** Why learning is off, in words, when it is. */
  readonly disabled?: string;
  readonly units: readonly { readonly unit: string; readonly model: string }[];
  /** What enumeration found; while a learn runs, what it found before the learn started. */
  readonly attached: readonly AttachedRemote[];
  readonly running: boolean;
  readonly unit?: string;
  readonly startedAt?: string;
  /** The latest phase the learn reported. */
  readonly phase?: LearnRunPhase;
  /** The latest thing the learn asked of a person, with its words. */
  readonly attention?: { readonly attention: LearnAttention; readonly message: string };
  /** The press the learn asked for last, and the session it runs in. */
  readonly press?: PressView;
  readonly session?: number;
  /** How many presses were heard as codes so far. */
  readonly heardAsCodes: number;
  /** The last press compared, in a sentence: heard, or agreeing with or differing from the ones before it. */
  readonly compared?: string;
  /** How many reports the remote sent in this session, and when the last came, since the session started. */
  readonly reports: number;
  readonly lastReportAtMs?: number;
  readonly outcome?: LearnOutcomeView;
}

/** A start the page may not make, with the reason in words. */
export class LearnBenchError extends Error {}

/** One learn at a time, for the server's three learn routes. */
export class LearnBench {

  private readonly deps: LearnBenchDeps;
  private attached: AttachedRemote[] = [];
  private running = false;
  private unit: string | undefined;
  private started: Date | undefined;
  private phase: LearnRunPhase | undefined;
  private attention: LearnView['attention'];
  private press: PressView | undefined;
  private session: number | undefined;
  private heardAsCodes = 0;
  private compared: string | undefined;
  private reports = 0;
  private lastReportAtMs: number | undefined;
  private outcome: LearnOutcomeView | undefined;
  private stopper: AbortController | undefined;
  private readonly watchers: ((change: LearnChange) => void)[] = [];

  constructor(deps: LearnBenchDeps) {
    this.deps = deps;
  }

  /**
   * Told each learn as it starts and as it ends, whichever page started it. What a watcher throws is dropped, as a
   * screen's is in the learn itself: a watcher never stops a learn or keeps its outcome from the page.
   */
  watch(watcher: (change: LearnChange) => void): void {
    this.watchers.push(watcher);
  }

  /** One change, told to every watcher. */
  private tell(change: LearnChange): void {

    for (const watcher of this.watchers) {
      try {
        watcher(change);
      } catch {
        // Dropped on purpose.
      }
    }

  }

  /** Why learning is off, or undefined when both switches are on. */
  private disabled(): string | undefined {

    const { writes, learn } = this.deps.switches;

    if (writes && learn) return undefined;

    return 'This bench was started without HARMONY_ENABLE_WRITES=1 and HARMONY_LEARN=1, so it does not learn. '
      + 'Start it with both, as docs/README.md says under the bench.';

  }

  /** The page's view. Enumerates the cable when no learn is running, and never opens anything. */
  async view(): Promise<LearnView> {

    if (!this.running) this.attached = await this.deps.enumerate();

    const disabled = this.disabled();

    return {
      enabled: disabled === undefined,
      ...(disabled === undefined ? {} : { disabled }),
      units: Object.entries(LEARN_UNITS).map(([unit, about]) => ({ unit, model: about.model })),
      attached: this.attached,
      running: this.running,
      ...(this.unit === undefined ? {} : { unit: this.unit }),
      ...(this.started === undefined ? {} : { startedAt: this.started.toISOString() }),
      ...(this.phase === undefined ? {} : { phase: this.phase }),
      ...(this.attention === undefined ? {} : { attention: this.attention }),
      ...(this.press === undefined ? {} : { press: this.press }),
      ...(this.session === undefined ? {} : { session: this.session }),
      heardAsCodes: this.heardAsCodes,
      ...(this.compared === undefined ? {} : { compared: this.compared }),
      reports: this.reports,
      ...(this.lastReportAtMs === undefined ? {} : { lastReportAtMs: this.lastReportAtMs }),
      ...(this.outcome === undefined ? {} : { outcome: this.outcome }),
    };

  }

  /**
   * Starts a learn of two agreeing presses on `unit` and returns at once; the learn runs on, and `view` follows it.
   * Throws `LearnBenchError` while a learn runs, with the switches off, for a unit the library does not name, and
   * where the lab has no record of the unit or no folder to file in.
   */
  async start(unit: string): Promise<LearnView> {

    const disabled = this.disabled();

    if (this.running) throw new LearnBenchError('a learn is already running; stop it first');
    if (disabled !== undefined) throw new LearnBenchError(disabled);

    if (!Object.hasOwn(LEARN_UNITS, unit)) {
      throw new LearnBenchError(`${unit} is not a unit a learn may be run on`);
    }

    const lab = this.deps.lab();

    if (lab === undefined) throw new LearnBenchError('there is no lab directory to file the learn in');

    const permittedUnit = this.deps.identity(unit);

    if (permittedUnit === undefined) throw new LearnBenchError(`the lab holds no record of ${unit}`);

    // The enumeration the page shows while the learn runs, taken before the remote is opened.
    this.attached = await this.deps.enumerate();
    this.running = true;
    this.unit = unit;
    this.started = this.deps.now();
    this.phase = undefined;
    this.attention = undefined;
    this.press = undefined;
    this.session = undefined;
    this.heardAsCodes = 0;
    this.compared = undefined;
    this.reports = 0;
    this.lastReportAtMs = undefined;
    this.outcome = undefined;
    this.stopper = new AbortController();
    this.deps.listen();

    const from = this.started;
    this.tell({
      kind: 'started',
      unit,
      startedAt: from.toISOString(),
    });
    const learn = this.deps.learn ?? learnAgreedAndFile;

    // What the monitor heard while one session ran: every frame with its moment, the evidence of the presses the
    // remote missed, and the press the remote heard, paired by the moment it first reported a flash; and what its
    // capture reads as, where it holds a code: what a capture that holds none reads as says nothing.
    const heardIn = (result: LearnRunResult, window: SessionWindow): Record<string, unknown> => {
      const frames = this.deps.heard();
      const heard = pressHeardBy(frames, window);
      const read = result.capture === undefined || result.outcome.result !== 'captured'
        ? undefined
        : captureNumbers(result.capture);

      return {
        monitorFrames: framesIn(frames, window),
        ...(heard === undefined ? {} : { monitor: heard }),
        ...(read === undefined ? {} : { captureNumbers: read }),
        ...agreement(read, heard),
      };
    };

    // The kept code beside what the monitor heard in its session, read once, when the learn is over, and the same
    // answer goes into the run's record and the view.
    let monitor: MonitorHeard | undefined;
    let numbers: string[] | undefined;
    const compare = (result: AgreedLearnRunResult, windows: readonly SessionWindow[]): Record<string, unknown> => {
      const kept = result.sessions.findIndex((one) => one.press !== undefined && one.press === result.outcome.kept);
      const window = windows[kept];

      if (result.capture === undefined || window === undefined) return {};

      monitor = pressHeardBy(this.deps.heard(), window);
      numbers = captureNumbers(result.capture);

      return {
        ...(monitor === undefined ? {} : { monitor }),
        captureNumbers: numbers,
        ...agreement(numbers, monitor),
      };
    };

    void learn({
      unit,
      permittedUnit,
      open: () => this.deps.open(unit),
      commit: true,
      lab,
      at: from,
      print: () => {},
      stop: this.stopper.signal,
      onEvent: (event) => this.take(event),
      alongsideSession: heardIn,
      alongside: compare,
      ...(this.deps.waitMs === undefined ? {} : { waitMs: this.deps.waitMs }),
      ...(this.deps.session === undefined ? {} : { session: this.deps.session }),
    }).then((filed) => {
      const outcome = filed.result?.outcome;

      // A refusal before the remote was opened has no result; the outcome event already said `refused`.
      if (outcome === undefined) {
        this.outcome = {
          result: 'refused',
          ...(filed.refusal === undefined ? {} : { message: filed.refusal }),
          journal: filed.journal,
        };

        return;
      }

      // The session the kept code came from, by the press it counted as, and the record it was filed in.
      const keptAt = filed.result?.sessions.findIndex((one) => one.press !== undefined && one.press === outcome.kept);
      const kept = keptAt === undefined || keptAt === -1 ? {} : {
        keptSession: keptAt + 1,
        ...(filed.sessions[keptAt] === undefined ? {} : { keptRecord: filed.sessions[keptAt] }),
      };

      this.outcome = {
        ...viewOf(outcome),
        ...(monitor === undefined ? {} : { monitor }),
        ...(numbers === undefined ? {} : { captureNumbers: numbers }),
        ...agreement(numbers, monitor),
        ...(filed.record === undefined ? {} : { record: filed.record }),
        sessionRecords: filed.sessions,
        journal: filed.journal,
        ...kept,
      };
    }, (error: unknown) => {
      this.outcome = { result: 'error', message: error instanceof Error ? error.message : String(error) };
    }).finally(() => {
      this.running = false;
      this.stopper = undefined;

      // Told once the view holds the outcome, so a watcher that reads the view meanwhile sees it too.
      if (this.outcome !== undefined) {
        this.tell({
          kind: 'ended',
          unit,
          startedAt: from.toISOString(),
          outcome: this.outcome,
        });
      }
    });

    return this.view();

  }

  /** Ends the running learn early, through the session's own stop; nothing when none runs. */
  async stop(): Promise<LearnView> {

    this.stopper?.abort();

    return this.view();

  }

  /** One event of the learn, kept as the latest of its kind. */
  private take(event: AgreedLearnEvent): void {

    // A press asked for: a session is about to start, so what the one before showed is cleared.
    if (event.kind === 'press') {
      this.press = {
        press: event.press,
        of: event.of,
        ...(event.again === undefined ? {} : { again: event.again }),
        message: event.message,
      };
      this.attention = undefined;
      this.reports = 0;
      this.lastReportAtMs = undefined;
    }

    if (event.kind === 'compared') {
      this.heardAsCodes = event.press;
      this.compared = event.message;
    }

    if (event.kind === 'outcome') this.attention = undefined;

    if (event.kind !== 'session') return;

    // A session's own events: its phase, what a person must do, and its reports.
    const inner = event.event;
    this.session = event.session;

    if (inner.kind === 'phase') this.phase = inner.phase;

    if (inner.kind === 'attention') {
      this.attention = {
        attention: inner.attention,
        message: inner.message,
      };
    }

    if (inner.kind === 'report') {
      this.reports += 1;
      this.lastReportAtMs = inner.atMs;
    }

    if (inner.kind === 'outcome') this.attention = undefined;

  }

}

/** The SDK's outcome as the page shows it: the kept code in three numbers, the disconnect without its bytes. */
function viewOf(outcome: AgreedLearnOutcome): LearnOutcomeView {

  const { capture, disconnect } = outcome;

  return {
    result: outcome.result,
    message: outcome.message,
    ...(outcome.agreed === undefined ? {} : { agreed: outcome.agreed }),
    ...(outcome.kept === undefined ? {} : { kept: outcome.kept }),
    presses: outcome.presses,
    sessions: outcome.sessions,
    ...(capture === undefined ? {} : {
      capture: {
        carrierHz: capture.carrierHz,
        flashes: (capture.durations.length + 1) / 2,
        totalUs: capture.durations.reduce((sum, us) => sum + us, 0),
      },
    }),
    ...(disconnect === undefined ? {} : {
      disconnect: {
        during: disconnect.during,
        operation: disconnect.operation,
        atMs: disconnect.atMs,
        ...(disconnect.sinceLastReportMs === undefined ? {} : { sinceLastReportMs: disconnect.sinceLastReportMs }),
      },
    }),
    ...(outcome.stopLearn === undefined ? {} : { stopLearn: outcome.stopLearn }),
  };

}

/**
 * **How long after the remote's first report the monitor's line of the press it heard may come**, in milliseconds:
 * half a second.
 *
 * The receiver beside the remote reports a frame once the frame has ended, and the remote reports a flash as it
 * hears it, so the press the remote heard can reach the monitor's list after the remote's first report of it.
 *
 * @privateRemarks
 * Measured on the bench Harmony 650 on 0.2, the three learns of two agreeing presses in `docs/test-notes/harmony-650.md`:
 * in the seven sessions whose remote heard a press after it said to press, its first report came from 115 ms before
 * the monitor's first frame of that press to 425 ms after it, inside the press's repeats. Those moments are the
 * session's "press now" less three seconds plus its reports' moments, which puts each report a little later than it
 * came, so the remote's lead is if anything larger. Within a session the presses began at least 2.3 seconds apart, so
 * half a second reaches the press the remote heard and never the next one. Pairing with the first frame of the
 * session, as the bench did before, picked a press the remote missed in four of those seven.
 */
export const MONITOR_LINE_AFTER_MS = 500;

/**
 * The press the remote heard in a session, as the monitor heard it: of the monitor's frames in the session's window
 * that were a command of their own, not a repeat of a press before them and not a frame nothing reads, the last one
 * that began no later than `MONITOR_LINE_AFTER_MS` after the remote first reported a flash. So the press the remote's
 * heard moment falls in, or the last one before it.
 *
 * **Not the first frame of the session**: the remote misses presses, and every press it missed in a session came
 * before the one it heard, which ends the session. Undefined for a session in which the remote heard nothing, since
 * then no press is the one it heard, and where the monitor heard no command up to that moment.
 */
export function pressHeardBy(
  frames: readonly HeardFrame[],
  window: SessionWindow,
): MonitorHeard | undefined {

  const { from, to, heardAt } = window;

  if (heardAt === undefined) return undefined;

  const latest = Math.min(to.getTime(), heardAt.getTime() + MONITOR_LINE_AFTER_MS);
  const commands = frames
    .filter((one) => one.repeatOf === undefined && !one.unreadable)
    .filter((one) => Date.parse(one.at) >= from.getTime() && Date.parse(one.at) <= latest);
  const frame = commands.at(-1);

  if (frame === undefined) return undefined;

  return {
    seq: frame.seq,
    at: frame.at,
    number: frame.number,
    bits: frame.bits,
    names: namesOf(frame),
  };

}

/**
 * One frame the monitor heard during a session, as a session's record keeps it: when, what it read as, and whether it
 * repeated a press before it or was a frame nothing reads. The durations stay in the monitor's own log.
 */
export interface MonitorFrame {
  readonly seq: number;
  readonly at: string;
  readonly number?: string;
  readonly bits?: number;
  /** The press it repeats, by that press's `seq`. */
  readonly repeatOf?: number;
  readonly unreadable?: true;
  readonly names: readonly string[];
}

/**
 * Every frame the monitor heard in a session's window, oldest first: the record of each press during the session, so
 * the presses the remote missed are on file beside the one it heard.
 */
export function framesIn(
  frames: readonly HeardFrame[],
  window: SessionWindow,
): MonitorFrame[] {

  return frames
    .filter((one) => Date.parse(one.at) >= window.from.getTime() && Date.parse(one.at) <= window.to.getTime())
    .map((one) => ({
      seq: one.seq,
      at: one.at,
      ...(one.number === undefined ? {} : { number: one.number }),
      ...(one.bits === undefined ? {} : { bits: one.bits }),
      ...(one.repeatOf === undefined ? {} : { repeatOf: one.repeatOf }),
      ...(one.unreadable ? { unreadable: true as const } : {}),
      names: namesOf(one),
    }));

}

/** What the bench remotes' configurations call a frame, `device command`, once each. */
function namesOf(frame: HeardFrame): string[] {
  return [...new Set(frame.matches.map((one) => `${one.device} ${one.command ?? `code ${one.code}`}`))];
}

/** Whether the capture reads as the monitor's number, where both have one. */
function agreement(
  numbers: readonly string[] | undefined,
  monitor: MonitorHeard | undefined,
): { agrees?: boolean } {

  if (numbers === undefined || monitor?.number === undefined) return {};

  return { agrees: numbers.includes(monitor.number) };

}
