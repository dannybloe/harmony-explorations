/**
 * Reading a learn run as the bench filed it, and judging each of its sessions again from the remote's own reports: what
 * the tests of the learn runs on each model share, `harmony-600-650-700/learn-runs.test.ts` and
 * `learning/first-learns-runs.test.ts`.
 *
 * A learn of two presses that agree files one record of the run, `<stamp>-<unit>-learn-run.json`, one record per
 * session it opened, `<stamp>-<unit>-learn-<n>.json`, and the journal of everything it did,
 * `<stamp>-<unit>-learn-journal.txt`, all in the lab's `reads/`. A session's record keeps every report the remote sent,
 * so its result is worked out here from those reports through the decoder and the judgement a learn runs, and never
 * read off the record and believed.
 *
 * **Where a session's learn reports start counting depends on the protocol it ran over.** On the command protocol the
 * start clears the remote's counter and the first learn report carries 0. On the file protocol, the Harmony 300 and
 * 350's, the counter runs on from the protocol's own sequence byte, which the reply to the read that starts the session
 * carries, so the first learn report's sequence is worked out from that reply. A session's record keeps that reply among
 * its reports, so the number is worked out here again, by the dialect the learn ran with, and never read off a field.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { LAB } from '@freeharmony-sdk/lab';
import {
  LearnError,
  captureOfReports,
  decodeLearnReport,
  fileLearnDialect,
  firstFrame,
  notACode,
  type LearnCapture,
} from '@freeharmony-sdk/usb/write';

/** What a run's file says of one session. */
export interface FiledSession {
  readonly session: number;
  readonly record: string;
  readonly result: string;
  readonly press?: number;
  readonly agreesWith?: readonly number[];
}

/** A learn run as the bench filed it, the fields read here. */
export interface FiledRun {
  readonly unit: string;
  readonly firmware?: string;
  readonly skin?: number;
  readonly result: string;
  readonly presses: number;
  readonly sessions: readonly FiledSession[];
  readonly agreed?: readonly number[];
  readonly kept?: number;
  readonly keptRecord?: string;
  readonly capture?: LearnCapture;
  readonly monitor?: { readonly number?: string };
}

/** A session's own file, the fields read here. */
export interface FiledSessionRecord {
  readonly result: string;
  readonly reports: readonly string[];
  readonly capture?: LearnCapture;
  readonly refusal?: string;
}

/**
 * The protocol a learn ran over: `command` for the Harmony One, 600, 650, 665 and 700, whose learn reports count from 0,
 * and `file` for the Harmony 300 and 350, whose count runs on from the reply to the read that starts the session.
 */
export type LearnProtocol =
  | 'command'
  | 'file';

/** A session judged again from its reports: its result, its capture where one was made, and the reason where refused. */
export interface Judged {
  readonly result: 'captured' | 'not-a-code' | 'not-captured';
  readonly capture?: LearnCapture;
  readonly refusal?: string;
}

/** A session judged again, beside its own file and the press the run counted it as. */
export type JudgedSession = Judged & {
  readonly filed: FiledSessionRecord;
  readonly press?: number;
};

/** The text of a file of the lab's `reads/`; it fails rather than skips once the lab is there. */
export function readsText(name: string): string {

  const path = join(LAB ?? '', 'reads', name);
  assert.ok(existsSync(path), `reads/${name} is in the lab`);

  return readFileSync(path, 'utf8');

}

/** A file of the lab's `reads/` as JSON; it fails rather than skips once the lab is there. */
export function readsFile<T>(name: string): T {
  return JSON.parse(readsText(name)) as T;
}

/** Every report a session filed, in the order it was read, each as its bytes. */
function reportsOf(record: FiledSessionRecord): Uint8Array[] {
  return record.reports.map((text) => Uint8Array.from(text.split(' ').map((byte) => parseInt(byte, 16))));
}

/** The learn reports among a session's filed reports, `0x90`, each as its bytes. */
export function learnReportsOf(record: FiledSessionRecord): Uint8Array[] {
  return reportsOf(record).filter((report) => report[0] === 0x90);
}

/**
 * The sequence a session's first learn report was due to carry, as the dialect works it out: undefined on the command
 * protocol, where it is 0, and on the file protocol the number the dialect takes from the reply to the read that
 * started the session. A learn does not hold the reports to it, reading them from the first report's own as Logitech's
 * client does, so it is a check of the dialect's working against what the remote sent. Every filed report is offered to that dialect, as the session
 * offered each report it read; only a reply to a read is taken, and only the first, so the open's reply, the learn
 * reports and the stop's and the close's answers pass by. Undefined too where no read was answered, which leaves the
 * caller nothing to compare.
 */
export function firstSequenceOf(
  record: FiledSessionRecord,
  protocol: LearnProtocol,
): number | undefined {

  if (protocol === 'command') return undefined;

  const dialect = fileLearnDialect();

  for (const report of reportsOf(record)) dialect.aside?.(report);

  return dialect.firstSequence?.();

}

/**
 * A session's learn reports, `0x90`, through the decoder a learn runs, and the capture through `notACode`: the result
 * a session ends with when something was heard, as `learnOneCode` reaches it. `firstSequence` is a sequence the first
 * learn report is held to; when it is not given the first report's own is taken, as `captureOfReports` and a learn
 * take it.
 */
export function judged(
  record: FiledSessionRecord,
  firstSequence?: number,
): Judged {

  const reports = learnReportsOf(record).map(decodeLearnReport);

  let capture: LearnCapture;

  try {
    capture = captureOfReports(reports, { firstSequence });
  } catch (error: unknown) {
    if (!(error instanceof LearnError)) throw error;

    return {
      result: 'not-captured',
      refusal: error.message,
    };
  }

  const refusal = notACode(capture);

  if (refusal !== undefined) {
    return {
      result: 'not-a-code',
      capture,
      refusal,
    };
  }

  return {
    result: 'captured',
    capture,
  };

}

/**
 * Each session of a run judged again, with the press the run counted it as, its learn reports counted from the first
 * report's own sequence, as a learn counts them on either protocol.
 */
export function sessionsOf(run: FiledRun): JudgedSession[] {
  return run.sessions.map((one) => {

    const filed = readsFile<FiledSessionRecord>(one.record);

    return {
      ...judged(filed),
      filed,
      ...(one.press === undefined ? {} : { press: one.press }),
    };

  });
}

/** The most any one flash or pause of two first frames of one length differ, in microseconds. */
export function apart(one: LearnCapture, other: LearnCapture): number {

  const a = firstFrame(one);
  const b = firstFrame(other);

  return Math.max(...a.map((us, at) => Math.abs(us - b[at]!)));

}
