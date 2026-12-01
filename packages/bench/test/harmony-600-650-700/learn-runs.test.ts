/**
 * Codes learned by a Harmony 650 from two presses that agree, R54, as the bench unit ran them: seven learns, each filed
 * in the lab's `reads/` as a run and a file per session, read here and judged again from the remote's own words.
 *
 * **What was run.** A learn asks the person for a press, opens one learn session on the remote, start learn, the
 * session's reads and stop learn, and takes what the remote's receiver heard; a press heard as a code is compared with
 * every press before it, and the learn ends once two agree, keeping the shorter of the two. The seven runs, all on the
 * bench 650, the sending remote held close to its learning sensor:
 *
 * * three learns from the learn page, the spare Harmony One's LG TV Mute, the KPN box's own remote's Mute and the
 *   Denon's own remote's Mute, `docs/test-notes/harmony-650.md`, "Learning a code from two presses that agree";
 * * the same three again, each started as a learn step of the bench test "Harmony 650 learning three Mutes as learn
 *   steps", "Three learns as learn steps of a bench test";
 * * the KPN box's own remote's Channel Up, as a learn step of "Harmony 650, learning the KPN's Channel Up", whose code
 *   the 650 then sent and the KPN box obeyed, "A learned code the box obeys: the KPN's Channel Up as the 650 learned it".
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **Every session is judged again from its reports.** Each session's file keeps every report the remote sent, start
 *    learn's answer and the stop's among them. The learn reports, `0x90`, go through the decoder a learn runs,
 *    `captureOfReports`, and the capture it makes through `notACode`, so the session's result is worked out here from
 *    the remote's words and not read off the file: captured, not a code, or not captured, with the same reason the
 *    session filed and the same capture. Of the sixteen sessions, fourteen were captured, one heard a single flash and
 *    one lost reports.
 * 2. **The learn's verdict is judged again**: the two captured presses of each run agree by `capturesAgree`, each
 *    first frame as long as the code's, and the press kept is `keptOf` the two, the one the run names, its capture the
 *    run's. How far the two first frames are apart in any one flash or pause is stated per run, from 1 to 35
 *    microseconds against the 100 the comparison allows at least.
 * 3. **The code kept is the code the infrared monitor heard.** The Flirc, a second receiver beside the 650, heard the
 *    same press and the bench filed what it read as the run's `monitor`. The kept capture read by the codec's own frame
 *    reader, `captureNumbers`, gives the same number: the LG Mute `20DF906F` and the Denon Mute `2A4C0284E86E`, both
 *    times each. The KPN box's codes are of a family no reader here names, so neither end gives a number there; the
 *    monitor named them only by the codes of other configurations stored alike.
 *
 * **The control**: the kept captures of the seven runs compared with each other. Each pair of one key agrees, the LG
 * Mute's two, the KPN Mute's two and the Denon Mute's two, and every pair of two keys differs, the KPN box's Mute and its
 * Channel Up among them, whose first frames are as long, at the same carrier, and differ in three places. So the
 * agreement in step 2 tells one code from another and is not a comparison everything passes.
 *
 * **What would have falsified it**: a session's result, reason or capture coming out otherwise from its reports; two
 * kept presses that do not agree, or a kept press that is not the shorter; a number read off the kept capture that is not
 * the monitor's.
 *
 * **What this does not show**: why the 650 misses a press, which the test notes leave open: of 18 presses the Flirc
 * heard in the first round the 650 heard 6 whole, and of 7 in the learn steps it missed one, presses a session never
 * reports and so no file here holds. That a learned code is sent and obeyed is the test of the Channel Up bench
 * run's, beside this one. **Which architectures**: the Harmony 650 on 0.2's learn session, the one unit the
 * learn's rail names; the 600 and 700 learn by their manuals and have not run it.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-650.md`; the decoder's and the judgement's
 * own tests, `packages/usb/test/write/learn.test.ts` and `learncapture.test.ts`, which hold their constants against the
 * single learns filed before these; `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code". Logitech's
 * client was the source of the session's words when the decoder was written, and is not read again here.
 *
 * The files carry the unit's label and no identity; this file asserts equalities, counts and numbers.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { captureNumbers } from '@freeharmony-sdk/config/node';
import { LAB, skipWithoutLab } from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';
import {
  AGREE_SHARE,
  AGREE_US,
  LearnError,
  capturesAgree,
  captureOfReports,
  decodeLearnReport,
  firstFrame,
  keptOf,
  notACode,
  type LearnCapture,
} from '@freeharmony-sdk/usb/write';

/** What a run's file says of one session. */
interface FiledSession {
  readonly session: number;
  readonly record: string;
  readonly result: string;
  readonly press?: number;
  readonly agreesWith?: readonly number[];
}

/** A learn run as the bench filed it, the fields read here. */
interface FiledRun {
  readonly unit: string;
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
interface FiledSessionRecord {
  readonly result: string;
  readonly reports: readonly string[];
  readonly capture?: LearnCapture;
  readonly refusal?: string;
}

/** What each run is expected to show, every value stated, in the order the runs were made. */
interface Expected {
  /** The run's stamp, the prefix of its files in `reads/`. */
  readonly stamp: string;
  /** What was pressed, as the test notes name it. */
  readonly key: string;
  /** Each session's result, as worked out from its reports. */
  readonly sessions: readonly string[];
  /** The press kept. */
  readonly kept: number;
  /** The flashes and pauses of the code's first frame. */
  readonly firstFrame: number;
  /** The flashes and pauses of each of the two whole captures, press 1 and press 2. */
  readonly whole: readonly [number, number];
  /** The carrier of each of the two captures, in hertz. */
  readonly carriers: readonly [number, number];
  /** The most any one flash or pause of the two first frames differs, in microseconds. */
  readonly apartUs: number;
  /** The number the monitor and the kept capture read as, or none. */
  readonly number?: string;
}

const RUNS: readonly Expected[] = [
  {
    stamp: '20261201T093727Z',
    key: 'LG TV Mute',
    sessions: ['captured', 'not-a-code', 'captured'],
    kept: 1,
    firstFrame: 67,
    whole: [67, 87],
    carriers: [38096, 38096],
    apartUs: 29,
    number: '20df906f',
  },
  {
    stamp: '20261201T094155Z',
    key: 'KPN Mute',
    sessions: ['captured', 'captured'],
    kept: 2,
    firstFrame: 35,
    whole: [137, 103],
    carriers: [56291, 56291],
    apartUs: 3,
  },
  {
    stamp: '20261201T094210Z',
    key: 'Denon Mute',
    sessions: ['not-captured', 'captured', 'captured'],
    kept: 2,
    firstFrame: 99,
    whole: [399, 259],
    carriers: [38039, 38027],
    apartUs: 7,
    number: '2a4c0284e86e',
  },
  {
    stamp: '20261201T101522Z',
    key: 'LG TV Mute',
    sessions: ['captured', 'captured'],
    kept: 2,
    firstFrame: 67,
    whole: [79, 75],
    carriers: [38096, 38096],
    apartUs: 35,
    number: '20df906f',
  },
  {
    stamp: '20261201T101603Z',
    key: 'KPN Mute',
    sessions: ['captured', 'captured'],
    kept: 1,
    firstFrame: 35,
    whole: [137, 137],
    carriers: [56291, 56291],
    apartUs: 1,
  },
  {
    stamp: '20261201T101630Z',
    key: 'Denon Mute',
    sessions: ['captured', 'captured'],
    kept: 1,
    firstFrame: 99,
    whole: [299, 299],
    carriers: [38050, 38050],
    apartUs: 2,
    number: '2a4c0284e86e',
  },
  {
    stamp: '20261201T122219Z',
    key: 'KPN Channel Up',
    sessions: ['captured', 'captured'],
    kept: 1,
    firstFrame: 35,
    whole: [137, 137],
    carriers: [56291, 56291],
    apartUs: 1,
  },
];

/** A file of the lab's `reads/` as JSON; it fails rather than skips once the lab is there. */
function readsFile<T>(name: string): T {

  const path = join(LAB ?? '', 'reads', name);
  assert.ok(existsSync(path), `reads/${name} is in the lab`);

  return JSON.parse(readFileSync(path, 'utf8')) as T;

}

/** The run's own file. */
const runOf = (expected: Expected): FiledRun => readsFile<FiledRun>(`${expected.stamp}-h650-learn-run.json`);

/** A session judged again from its reports: its result, its capture where one was made, and the reason where refused. */
interface Judged {
  readonly result: 'captured' | 'not-a-code' | 'not-captured';
  readonly capture?: LearnCapture;
  readonly refusal?: string;
}

/**
 * A session's learn reports, `0x90`, through the decoder a learn runs, and the capture through `notACode`: the result
 * a session ends with when something was heard, as `learnOneCode` reaches it.
 */
function judged(record: FiledSessionRecord): Judged {

  const reports = record.reports
    .map((text) => Uint8Array.from(text.split(' ').map((byte) => parseInt(byte, 16))))
    .filter((report) => report[0] === 0x90)
    .map(decodeLearnReport);

  let capture: LearnCapture;

  try {
    capture = captureOfReports(reports);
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

/** Each session of a run judged again, with the press the run counted it as. */
function sessionsOf(run: FiledRun): (Judged & { readonly filed: FiledSessionRecord; readonly press?: number })[] {
  return run.sessions.map((one) => {

    const filed = readsFile<FiledSessionRecord>(one.record);

    return {
      ...judged(filed),
      filed,
      ...(one.press === undefined ? {} : { press: one.press }),
    };

  });
}

/** The two captured presses of a run, press 1 first, judged again from their reports. */
function pressesOf(run: FiledRun): [LearnCapture, LearnCapture] {

  const captured = sessionsOf(run).filter((one) => one.result === 'captured');

  assert.deepEqual(captured.map((one) => one.press), [1, 2]);

  return [captured[0]!.capture!, captured[1]!.capture!];

}

/** The most any one flash or pause of two first frames of one length differ, in microseconds. */
function apart(one: LearnCapture, other: LearnCapture): number {

  const a = firstFrame(one);
  const b = firstFrame(other);

  return Math.max(...a.map((us, at) => Math.abs(us - b[at]!)));

}

for (const expected of RUNS) {

  test(`${expected.stamp}, the ${expected.key}: each session's result, reason and capture come out of its reports as filed`,
    skipWithoutLab(), () => {

      const run = runOf(expected);
      const sessions = sessionsOf(run);

      assert.equal(run.unit, 'h650');
      assert.deepEqual(sessions.map((one) => one.result), expected.sessions);
      assert.deepEqual(run.sessions.map((one) => one.result), expected.sessions);

      // Each session's own file says the same, with the same reason and the same capture the decoder makes here.
      for (const one of sessions) {
        assert.equal(one.filed.result, one.result);
        assert.equal(one.filed.refusal, one.refusal);
        assert.deepEqual(one.filed.capture, one.capture);
      }

    });

  test(`${expected.stamp}, the ${expected.key}: two presses agree and the shorter is kept, the run's capture`,
    skipWithoutLab(), () => {

      const run = runOf(expected);
      const [one, two] = pressesOf(run);

      assert.equal(run.result, 'agreed');
      assert.equal(run.presses, 2);
      assert.deepEqual(run.agreed, [1, 2]);
      assert.deepEqual(capturesAgree(one, two), { agree: true });

      assert.deepEqual([firstFrame(one).length, firstFrame(two).length], [expected.firstFrame, expected.firstFrame]);
      assert.deepEqual([one.durations.length, two.durations.length], expected.whole);
      assert.deepEqual([one.carrierHz, two.carrierHz], expected.carriers);
      assert.equal(apart(one, two), expected.apartUs);

      // The press kept is the one `keptOf` chooses, and its capture is the run's, the code a document is given.
      const kept = keptOf(one, two) === one ? 1 : 2;

      assert.equal(kept, expected.kept);
      assert.equal(run.kept, expected.kept);
      assert.equal(run.keptRecord, run.sessions.find((session) => session.press === kept)?.record);
      assert.deepEqual(run.capture, kept === 1 ? one : two);

    });

  test(`${expected.stamp}, the ${expected.key}: the kept capture reads as the number the infrared monitor heard`,
    skipWithoutLab(), () => {

      const run = runOf(expected);
      const [one, two] = pressesOf(run);
      const kept = keptOf(one, two);

      assert.ok(run.monitor !== undefined, 'the monitor heard the press');
      assert.equal(run.monitor.number, expected.number);
      assert.deepEqual(captureNumbers(kept), expected.number === undefined ? [] : [expected.number]);

    });

}

test('the control: the kept captures of one key agree, and of two keys differ, the KPN\'s Mute and Channel Up among them',
  skipWithoutLab(), () => {

    const kept = RUNS.map((expected) => ({
      key: expected.key,
      capture: runOf(expected).capture!,
    }));

    const same: string[] = [];
    const differ: string[] = [];

    kept.forEach((one, at) => kept.slice(at + 1).forEach((other) => {

      const agree = capturesAgree(one.capture, other.capture).agree;

      // Every pair lands on the side its keys say, and a pair on the wrong side fails here by name.
      assert.equal(agree, one.key === other.key, `${one.key} against ${other.key}`);
      (agree ? same : differ).push(`${one.key} / ${other.key}`);

    }));

    assert.deepEqual(same, ['LG TV Mute / LG TV Mute', 'KPN Mute / KPN Mute', 'Denon Mute / Denon Mute']);
    assert.equal(differ.length, 18);

    // The pair that could most easily pass: two of the KPN box's codes, first frames as long and at one carrier.
    const mute = kept[4]!.capture;
    const channelUp = kept[6]!.capture;

    assert.equal(firstFrame(mute).length, firstFrame(channelUp).length);
    assert.equal(mute.carrierHz, channelUp.carrierHz);
    assert.equal(capturesAgree(mute, channelUp).agree, false);

    // Where they differ by more than the comparison allows: the last three flashes and pauses of the first frame.
    const muteFrame = firstFrame(mute);
    const channelUpFrame = firstFrame(channelUp);
    const places = muteFrame
      .map((_, at) => at)
      .filter((at) => {

        const x = muteFrame[at]!;
        const y = channelUpFrame[at]!;

        return Math.abs(x - y) > Math.max(AGREE_SHARE * Math.min(x, y), AGREE_US);

      });

    assert.deepEqual(places, [32, 33, 34]);

    proves(54, ['harmony-650'], [
      'docs/test-notes/harmony-650.md#learning-a-code-from-two-presses-that-agree-three-learns-1-december-2026',
      'docs/test-notes/harmony-650.md#three-learns-as-learn-steps-of-a-bench-test-1-december-2026',
      'docs/test-notes/harmony-650.md#a-learned-code-the-box-obeys-the-kpns-channel-up-as-the-650-learned-it-1-december-2026',
    ]);

  });
