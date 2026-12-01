/**
 * The learn page's half on the server: one learn at a time on a bench unit, started and stopped from the page, its
 * events kept as the latest of each kind, and its outcome shown beside what the infrared monitor heard meanwhile.
 *
 * **No learn logic of its own.** The learn is the SDK's, a code from two presses that agree, `learnAgreedCode`
 * through `learnAgreedAndFile`, with the events and the outcome an application gets, and a capture's numbers are the
 * codec's, `captureNumbers`. What is here is what a bench adds: which unit and which switches, the lab's record of the
 * unit, the Flirc's frame heard during each session, the comparison of the kept code with it, and the filing.
 *
 * **What reaches a remote from here** is a learn through `HarmonyRemote.learnCode`, behind the learn rail, and nothing
 * else: before a learn starts the page only enumerates, which opens nothing, and while one runs it does not even do
 * that, since the remote is open and the session owns its channel. The switches are the rail's own, read when
 * `rails.ts` loads, so a bench started without them says so and refuses a start; the rail would refuse it anyway.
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
  /** Opens the one remote on the cable for a learn. */
  open(): Promise<Transport>;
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

/** What the monitor heard during a learn: its first frame that was a command of its own, and what named it. */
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
  /** What the monitor heard during the kept press's session, where it heard a command. */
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
}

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

  constructor(deps: LearnBenchDeps) {
    this.deps = deps;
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
    const learn = this.deps.learn ?? learnAgreedAndFile;

    // What the monitor heard while one session ran, and what its capture reads as, where it holds a code: what a
    // capture that holds none reads as says nothing.
    const heardIn = (result: LearnRunResult, window: SessionWindow): Record<string, unknown> => {
      const heard = firstCommandHeard(this.deps.heard(), window.from, window.to);
      const read = result.capture === undefined || result.outcome.result !== 'captured'
        ? undefined
        : captureNumbers(result.capture);

      return {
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

      monitor = firstCommandHeard(this.deps.heard(), window.from, window.to);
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
      open: () => this.deps.open(),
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

      this.outcome = {
        ...viewOf(outcome),
        ...(monitor === undefined ? {} : { monitor }),
        ...(numbers === undefined ? {} : { captureNumbers: numbers }),
        ...agreement(numbers, monitor),
        ...(filed.record === undefined ? {} : { record: filed.record }),
        sessionRecords: filed.sessions,
        journal: filed.journal,
      };
    }, (error: unknown) => {
      this.outcome = { result: 'error', message: error instanceof Error ? error.message : String(error) };
    }).finally(() => {
      this.running = false;
      this.stopper = undefined;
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
 * The first frame the monitor heard from `from` to `to` that was a command of its own: not a repeat of a press before
 * it and not a frame nothing reads, since a camera's light or a stray repeat says nothing about the code learned.
 */
export function firstCommandHeard(
  frames: readonly HeardFrame[],
  from: Date,
  to: Date,
): MonitorHeard | undefined {

  const frame = frames.find((one) => {
    const at = Date.parse(one.at);

    return at >= from.getTime() && at <= to.getTime() && one.repeatOf === undefined && !one.unreadable;
  });

  if (frame === undefined) return undefined;

  return {
    seq: frame.seq,
    at: frame.at,
    number: frame.number,
    bits: frame.bits,
    names: [...new Set(frame.matches.map((one) => `${one.device} ${one.command ?? `code ${one.code}`}`))],
  };

}

/** Whether the capture reads as the monitor's number, where both have one. */
function agreement(
  numbers: readonly string[] | undefined,
  monitor: MonitorHeard | undefined,
): { agrees?: boolean } {

  if (numbers === undefined || monitor?.number === undefined) return {};

  return { agrees: numbers.includes(monitor.number) };

}
