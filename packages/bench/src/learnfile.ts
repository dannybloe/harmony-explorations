/**
 * A learn on a bench unit, filed in the lab: the bench's half of learning a code, which the learn script and the
 * learn page share, so a run is filed alike whichever started it.
 *
 * **The learn itself is the library's** on `@freeharmony-sdk/usb/write`, with the events and the outcome an
 * application gets: a code from two presses that agree, `learnAgreedCode`, which the page and the script run, and one
 * session alone, `learnOneCode`, which the script runs with `--once` to measure a single press. What is here is what
 * only a bench does with them, a journal of every line and a record of each session in the lab's `reads/`, and for a
 * learn of two presses a record of the run naming its sessions and which two agreed. Nothing here sends anything:
 * every report reaches the remote through `HarmonyRemote.learnCode`, behind the learn rail, `assertLearnAllowed`, or
 * on a Harmony 300 or 350 through `runFileLearnSession`, behind the file learn rail, `assertFileLearnAllowed`, as the
 * unit's protocol in `LEARN_UNITS` says. A run on either files alike.
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import {
  listFileBasedRemotes,
  listHarmony,
  openFileBasedRemote,
  openHarmony,
  type Transport,
} from '@freeharmony-sdk/usb';
import {
  LEARN_UNITS,
  LearnRunRefused,
  learnAgreedCode,
  learnOneCode,
  type AgreedLearnEvent,
  type AgreedLearnRunResult,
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
  /** How long after the session opens the person is asked to press, `LearnRun.pressAfterMs`: for a test. */
  readonly pressAfterMs?: number;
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
      ...(options.pressAfterMs === undefined ? {} : { pressAfterMs: options.pressAfterMs }),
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

  const record = `${base}.json`;
  const filed = {
    ...sessionRecord(unit, result),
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
 * A session's record, the part every filed session has: the unit, the build, the session's ending and the run's result,
 * every report as read with the milliseconds since the session started beside it in `reportsAtMs`, whether the learn
 * was stopped early, the disconnect with its moment and the last report sent and read, the capture where the reports
 * made one and the refusal where they did not. Only a result whose session ran has one.
 */
function sessionRecord(unit: string, result: LearnRunResult): Record<string, unknown> {

  const session = result.session;

  if (session === undefined) return {};

  // Everything the session read, as it came and when, and what was made of it: the reports are what a later reading
  // of the words is checked against, so they are kept whole rather than as the capture alone.
  const lost = session.disconnect;

  return {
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
  };

}

/**
 * When a session of a learn of two presses ran: from the end of the one before, or the run's start, to its own end,
 * and the moment the remote first reported a flash in it, where it reported one.
 */
export interface SessionWindow {
  readonly from: Date;
  readonly to: Date;
  /**
   * When the session's first learn report arrived, by the host's clock: the moment the remote said it heard a flash.
   * Absent for a session in which it heard nothing. The press it heard is the one the infrared monitor's frames are
   * paired with, `pressHeardBy` in `learnbench.ts`, since the remote misses presses and every press it missed in a
   * session came before the one it heard.
   */
  readonly heardAt?: Date;
}

/** What a filed learn of two agreeing presses needs: `LearnAndFile`'s fields, with that learn's events and records. */
export interface AgreedLearnAndFile extends Omit<LearnAndFile, 'onEvent' | 'alongside'> {
  /** Told each of the learn's events, `AgreedLearnRun.onEvent`. */
  readonly onEvent?: (event: AgreedLearnEvent) => void;
  /**
   * Fields a caller adds to each session's record, asked for once the learn is over, with when the session ran: the
   * page adds what the infrared monitor heard in that time.
   */
  readonly alongsideSession?: (
    result: LearnRunResult,
    window: SessionWindow,
  ) => Readonly<Record<string, unknown>>;
  /** Fields a caller adds to the run's record, with every session's window in order. */
  readonly alongside?: (
    result: AgreedLearnRunResult,
    windows: readonly SessionWindow[],
  ) => Readonly<Record<string, unknown>>;
}

/** What a learn of two agreeing presses came to: its result where it got that far, and the files it wrote. */
export interface AgreedLearnFiled {
  readonly result?: AgreedLearnRunResult;
  readonly refusal?: string;
  readonly journal: string;
  /** Each session's record, in order, written for every session that ran. */
  readonly sessions: readonly string[];
  /** The run's record, written whenever a session ran. */
  readonly record?: string;
}

/**
 * A code learned from two presses that agree, and its filing: the journal always, one record per session as a single
 * learn files it, `<stamp>-<unit>-learn-<n>.json` with the session's number, when it ran and which press it counted
 * as, and the run's record, `<stamp>-<unit>-learn-run.json`, naming every session's record with its result and press,
 * the two presses that agreed and which was kept, the kept capture, and whatever `alongside` adds.
 *
 * **The moments are the bench's**, taken as the learn's events arrive: when each session began, from the end of the
 * one before, when the person was told to press, `pressNowAt`, and when the remote first reported a flash, `heardAt`,
 * so a later reading can put the presses the monitor heard beside the session they fell in, and pick out the one the
 * remote heard.
 */
export async function learnAgreedAndFile(options: AgreedLearnAndFile): Promise<AgreedLearnFiled> {

  const { unit, commit, lab } = options;
  const at = options.at ?? new Date();
  const print = options.print ?? ((line: string) => process.stdout.write(`${line}\n`));

  // The stamp the other bench scripts name their files by, to the second; the sessions of one run share it.
  const stamp = at.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const reads = join(lab, 'reads');
  mkdirSync(reads, { recursive: true });

  const base = join(reads, `${stamp}-${unit}-learn`);
  const journal = `${base}-journal.txt`;

  const say = (line: string): void => {
    print(line);
    appendFileSync(journal, `${line}\n`);
  };

  // Each session's window, the moment its person was told to press and the moment the remote first reported a flash,
  // by session number, as the events come.
  const windows: SessionWindow[] = [];
  const pressNowAt: (Date | undefined)[] = [];
  const heardAt: (Date | undefined)[] = [];
  let since = at;

  const watch = (event: AgreedLearnEvent): void => {
    if (event.kind === 'session' && event.event.kind === 'attention' && event.event.attention === 'press-now') {
      pressNowAt[event.session - 1] = new Date();
    }

    // The first report that carries what the receiver heard, not start learn's answer or the stop's: the moment the
    // remote heard the press it captured, taken as the report arrives, as `startedAt` and `pressNowAt` are.
    const first = event.kind === 'session'
      && event.event.kind === 'report'
      && event.event.heard
      && heardAt[event.session - 1] === undefined;

    if (first) heardAt[event.session - 1] = new Date();

    if (event.kind === 'session' && event.event.kind === 'outcome') {
      const to = new Date();
      const heard = heardAt[event.session - 1];
      windows[event.session - 1] = {
        from: since,
        to,
        ...(heard === undefined ? {} : { heardAt: heard }),
      };
      since = to;
    }

    options.onEvent?.(event);
  };

  say(`${commit ? 'commit' : 'dry run, reads only'}: a learn of two presses that agree on ${unit}`);

  let result: AgreedLearnRunResult;

  try {
    result = await learnAgreedCode({
      unit,
      permittedUnit: options.permittedUnit,
      open: options.open,
      commit,
      line: say,
      onEvent: watch,
      ...(options.stop === undefined ? {} : { stop: options.stop }),
      ...(options.pressAfterMs === undefined ? {} : { pressAfterMs: options.pressAfterMs }),
      session: {
        ...options.session,
        ...(options.waitMs === undefined ? {} : { waitMs: options.waitMs }),
      },
    });
  } catch (error: unknown) {
    if (!(error instanceof LearnRunRefused)) throw error;

    say(`refused: ${error.message}`);

    return {
      refusal: error.message,
      journal,
      sessions: [],
    };
  }

  if (!commit) {
    say('pass --commit with HARMONY_ENABLE_WRITES=1 and HARMONY_LEARN=1 to learn');

    return {
      result,
      journal,
      sessions: [],
    };
  }

  // A session that ran past the last window seen, which only a learn that ended inside one leaves, ends now.
  const windowOf = (index: number): SessionWindow => {

    const heard = heardAt[index];

    return windows[index] ?? {
      from: since,
      to: new Date(),
      ...(heard === undefined ? {} : { heardAt: heard }),
    };

  };

  // Each session as a single learn files it, with its number, its moments and the press it counted as.
  const sessions = result.sessions.map((one, index) => {
    const record = `${base}-${index + 1}.json`;
    const window = windowOf(index);
    const told = pressNowAt[index];
    const filed = {
      session: index + 1,
      startedAt: window.from.toISOString(),
      endedAt: window.to.toISOString(),
      ...(told === undefined ? {} : { pressNowAt: told.toISOString() }),
      ...(window.heardAt === undefined ? {} : { heardAt: window.heardAt.toISOString() }),
      ...(one.press === undefined ? {} : { press: one.press }),
      ...(one.agreesWith === undefined ? {} : { agreesWith: one.agreesWith }),
      ...sessionRecord(unit, one.result),
      ...options.alongsideSession?.(one.result, window),
    };

    writeFileSync(record, `${JSON.stringify(filed, null, 2)}\n`);
    say(`session ${index + 1} filed as ${record}`);

    return record;
  });

  if (sessions.length === 0) {
    return {
      result,
      ...(result.outcome.result === 'agreed' ? {} : { refusal: result.outcome.message }),
      journal,
      sessions,
    };
  }

  const { outcome } = result;
  const kept = result.sessions.findIndex((one) => one.press !== undefined && one.press === outcome.kept);
  const record = `${base}-run.json`;
  const filed = {
    unit,
    firmware: result.firmware,
    skin: result.skin,
    result: outcome.result,
    message: outcome.message,
    presses: outcome.presses,
    sessions: result.sessions.map((one, index) => ({
      session: index + 1,
      record: basename(sessions[index] ?? ''),
      result: one.result.outcome.result,
      ...(one.press === undefined ? {} : { press: one.press }),
      ...(one.agreesWith === undefined ? {} : { agreesWith: one.agreesWith }),
    })),
    ...(outcome.agreed === undefined ? {} : { agreed: outcome.agreed }),
    ...(outcome.kept === undefined ? {} : { kept: outcome.kept }),
    ...(kept === -1 ? {} : { keptRecord: basename(sessions[kept] ?? '') }),
    ...(outcome.stopLearn === undefined ? {} : { stopLearn: outcome.stopLearn }),
    ...(result.capture === undefined ? {} : { capture: result.capture }),
    ...options.alongside?.(result, result.sessions.map((_, index) => windowOf(index))),
  };

  writeFileSync(record, `${JSON.stringify(filed, null, 2)}\n`);
  say(`the run filed as ${record}`);

  return {
    result,
    ...(outcome.result === 'agreed' ? {} : { refusal: outcome.message }),
    journal,
    sessions,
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

/**
 * Opens the one remote of `unit`'s protocol on the cable, refusing when there is not exactly one of that family, so
 * the unit check judges the remote meant rather than whichever enumerated first: `openSoleHarmony` for a unit of the
 * command protocol, and for one of the file protocol, the Harmony 300 and 350, the family's enumeration, which opens
 * nothing, then `openFileBasedRemote`, which returns that family's guarded transport. A unit `LEARN_UNITS` does not
 * name is refused before anything is enumerated; the learn run would refuse it too, before it opens.
 */
export async function openSoleLearnRemote(unit: string): Promise<Transport> {

  const about = Object.hasOwn(LEARN_UNITS, unit) ? LEARN_UNITS[unit] : undefined;

  if (about === undefined) throw new LearnRunRefused(`${unit} is not a unit a learn may be run on`);

  if (about.protocol !== 'file') return openSoleHarmony();

  const attached = await listFileBasedRemotes();

  if (attached.length !== 1) {
    throw new LearnRunRefused(
      `${attached.length} remotes of the Harmony 300 and 350's family are attached; attach only the one to learn with`,
    );
  }

  const found = attached[0]!;

  return openFileBasedRemote(found.path === undefined
    ? { productId: found.productId }
    : { productId: found.productId, path: found.path });

}
