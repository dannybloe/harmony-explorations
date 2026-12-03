/**
 * The first learn on each of six more models, R54: the Harmony 600, the Harmony 700, the Harmony 665, the spare Harmony
 * One, the Harmony 300 and the Harmony 350 each learned the KPN box's Channel Up off the box's own remote through its own
 * receiver, from two presses that agree, and each kept code agrees with the one the Harmony 650 learned of the same key.
 * Each learn is filed in the lab's `reads/` as a run, a file per session and a journal, read here and judged again from
 * the remote's own words.
 *
 * **What was run.** One bench test per model, a single learn step: the person is asked for a press, the bench opens one
 * learn session on the remote, start learn, the session's reads and stop learn, and takes what the remote's receiver
 * heard; a press heard as a code is compared with every press before it, and the learn ends once two agree, keeping the
 * shorter of the two, the earlier where both are as long. The KPN box's own remote was held close to the learning
 * sensor each time. The first four ran over the command protocol, the 300 and the 350 over the file protocol, where the
 * session is the open of the capture file, a read of it, a device control and the close. The six runs, each in its
 * model's test notes:
 *
 * * the bench Harmony 600 on 0.2, `docs/test-notes/harmony-600.md`, "The first learn, the KPN's Channel Up";
 * * the bench Harmony 700 on 2.8, `docs/test-notes/harmony-700.md`, the same heading;
 * * the bench Harmony 665 on 0.5, `docs/test-notes/harmony-665.md`, the same heading, whose manual says nothing of
 *   learning, so this run is also what shows it has a learning receiver;
 * * the spare Harmony One on 3.4, `docs/test-notes/harmony-one.md`, "The first learn on the spare, the KPN's Channel Up";
 * * the bench Harmony 300 on 1.4.0, `docs/test-notes/harmony-300.md`, "The first learn, the KPN's Channel Up", and the
 *   bench Harmony 350 on 1.4.0, `docs/test-notes/harmony-350.md`, the same heading; nothing written before these runs
 *   said whether either carries a learning receiver, so they are also what shows each has one.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **Every session is judged again from its reports.** The learn reports, `0x90`, go through the decoder a learn runs
 *    and the capture through `notACode`, so the result, the reason and the capture are worked out here and compared
 *    with the session's file; the count of learn reports is compared with the count the journal wrote while the session
 *    ran. Which earlier presses each press agrees with is worked out again by `capturesAgree` and compared with what the
 *    run filed. Of the thirteen sessions all thirteen were captured.
 * 2. **The file protocol's numbering is worked out again.** On the 300 and the 350 the learn reports do not count from
 *    0: the counter runs on from the sequence byte of the reply to the read that starts the session,
 *    `firstFileLearnSequence`. Each session filed that reply among its reports, so the first report's number is worked
 *    out here by the dialect the learn ran with, `fileLearnDialect`, and comes to 9 in all four sessions, the number
 *    the remote put on each first report. A learn reads the reports from that first report's own number, as
 *    Logitech's client does, so the dialect's working is checked against the remote here and not by the learn. Its
 *    control: the same reports held to 0, as on the command protocol, are refused in all four, the first report out of
 *    sequence, so no capture is made.
 * 3. **The unit and its build**, as the journal wrote them when the run opened the remote, firmware and skin, are the
 *    run's and every session's: the 600 on 0.2 with skin 71, the 700 on 2.8 with skin 66, the 665 on 0.5 with skin 75,
 *    the spare One on 3.4 with skin 54, the 300 on 1.4.0 with skin 79 and the 350 on 1.4.0 with skin 104.
 * 4. **The learn's verdict is judged again**: the two presses the run names agree by `capturesAgree`, and the press
 *    kept is `keptOf` the two, its capture the run's. Their first frames are within 1 to 3 microseconds of each other.
 *    On the 300 press 1 caught five frames, 171 flashes and pauses, and press 2 four, 137, so press 2 is kept.
 * 5. **The 600 asked again.** Its second press brought back one frame of 33 flashes and pauses where the code's first
 *    frame holds 35, so it did not agree with press 1, the journal says why in `capturesAgree`'s own words, and the
 *    person was asked once more; press 3 agrees with press 1 and not with press 2, and press 1 is kept.
 * 6. **Each kept code is the 650's.** Against the 650's kept capture of the same key,
 *    `reads/20261201T122219Z-h650-learn-run.json`, each agrees by `capturesAgree`, 137 flashes and pauses each, the
 *    first frames within 3 microseconds on the 600, 10 on the 700, 1 on the 665, 2 on the One and 1 on the 300 and the
 *    350, against the 100 the comparison allows at least. The 600's carrier reads 56667 Hz and the 700's 56106 against
 *    the 650's 56291, 0.7% and 0.3% apart, inside the 1% the comparison allows; the 665's, the One's, the 300's and the
 *    350's are the 650's to the hertz.
 *
 * **The control**: the kept captures of these seven learns of the Channel Up against the 650's six kept captures of
 * other keys, the LG TV's, the KPN box's and the Denon's Mute, twice each, from the runs
 * `harmony-600-650-700/learn-runs.test.ts` reads. None of the forty two pairs agrees: twenty eight differ in the length
 * of the first frame, and the fourteen against the KPN box's Mute, first frames as long and the carriers within 1%,
 * differ in the same three places. The seven Channel Ups agree with each other, all twenty one pairs, within 12
 * microseconds, the widest the 600's against the 700's; and the 600's one frame press agrees with none of them. So the
 * agreement in steps 4 and 6 tells one code from another and is not a comparison everything passes.
 *
 * **What would have falsified it**: a session's result, reason, capture or report count coming out otherwise from its
 * reports; a file protocol session whose reports read only from 0, or from a number other than its read's reply gives;
 * a firmware or skin in the run that is not the journal's; two kept presses that do not agree, or a kept press that
 * `keptOf` does not choose; a kept capture that does not agree with the 650's of the same key.
 *
 * **What this does not show**: that a code learned on these six is sent by them and obeyed, which is R55 and was run on
 * the 650 alone; why the 600's second press brought back one frame, or how long any key was held, which no file records.
 * Before each of the 300's and the 350's runs a first attempt ended with no reply to its first request and left a
 * journal of one line; nothing here reads those, and why the first request went unanswered is not known.
 * **Which architectures**: the Harmony 600, 700 and 665 of arch 14 on the builds named, the 700 on 2.8 and not on 2.5,
 * the spare Harmony One of arch 12 on 3.4, and the Harmony 300 and 350 of arch 16 on 1.4.0; no other unit or build ran
 * a learn.
 *
 * **Sources checked first**: the six models' test notes above and the 650's test of its own learns,
 * `harmony-600-650-700/learn-runs.test.ts`, whose reading of a run this shares through `learnruns.ts`; the decoder's and
 * the judgement's own tests, `packages/usb/test/write/learn.test.ts` and `learncapture.test.ts`, and the file
 * protocol's session, `packages/usb/test/write/filelearn.test.ts`; `reference/architectures/harmony-600-650-700/usb.md`
 * and `reference/usb-protocol/file-protocol.md`, "Learning a code". Logitech's client was the source of the session's
 * words when the decoder was written, and is not read again here.
 *
 * The files carry the unit's label and no identity; this file asserts equalities, counts and numbers.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';
import {
  AGREE_SHARE,
  AGREE_US,
  FRAME_GAP_US,
  capturesAgree,
  decodeLearnReport,
  firstFrame,
  keptOf,
  type LearnCapture,
} from '@freeharmony-sdk/usb/write';

import {
  apart,
  firstSequenceOf,
  judged,
  learnReportsOf,
  readsFile,
  readsText,
  sessionsOf,
  type FiledRun,
  type FiledSessionRecord,
  type LearnProtocol,
} from './learnruns.ts';

/** What each run is expected to show, every value stated, in the order the runs were made. */
interface Expected {
  /** The model, as its test notes name it. */
  readonly model: string;
  /** The protocol the learn ran over, which says where each session's learn reports start counting. */
  readonly protocol: LearnProtocol;
  /** The run's file, by its name in the lab's table. */
  readonly lab: string;
  /** The run's stamp, the prefix of its files in `reads/`. */
  readonly stamp: string;
  /** The unit's label, as the run and the journal give it. */
  readonly unit: string;
  /** The firmware build and the skin the journal wrote when the run opened the remote. */
  readonly firmware: string;
  readonly skin: number;
  /** Each session's result, as worked out from its reports. */
  readonly sessions: readonly string[];
  /** The learn reports, `0x90`, each session brought back. */
  readonly learnReports: readonly number[];
  /** The flashes and pauses of each session's whole capture. */
  readonly whole: readonly number[];
  /** The frames of each session's capture, a frame ending at a pause over `FRAME_GAP_US`. */
  readonly frames: readonly number[];
  /** The carrier of each session's capture, in hertz. */
  readonly carriers: readonly number[];
  /** For each press, the earlier presses it agrees with. */
  readonly agreesWith: readonly (readonly number[])[];
  /** The two presses that agree, and the one kept. */
  readonly agreed: readonly [number, number];
  readonly kept: number;
  /** The most any one flash or pause of the two agreeing presses' first frames differs, in microseconds. */
  readonly apartUs: number;
  /** The same, of the kept capture against the 650's kept capture of the same key. */
  readonly apartFrom650Us: number;
}

const RUNS: readonly Expected[] = [
  {
    model: 'Harmony 600',
    protocol: 'command',
    lab: 'h600_learn_kpn_channel_up_run',
    stamp: '20261201T161528Z',
    unit: 'h600',
    firmware: '0.2',
    skin: 71,
    sessions: ['captured', 'captured', 'captured'],
    learnReports: [69, 30, 72],
    whole: [137, 33, 137],
    frames: [4, 1, 4],
    carriers: [56667, 56478, 56291],
    agreesWith: [[], [], [1]],
    agreed: [1, 3],
    kept: 1,
    apartUs: 3,
    apartFrom650Us: 3,
  },
  {
    model: 'Harmony 700',
    protocol: 'command',
    lab: 'h700_learn_kpn_channel_up_run',
    stamp: '20261201T162012Z',
    unit: 'h700',
    firmware: '2.8',
    skin: 66,
    sessions: ['captured', 'captured'],
    learnReports: [70, 71],
    whole: [137, 137],
    frames: [4, 4],
    carriers: [56106, 56106],
    agreesWith: [[], [1]],
    agreed: [1, 2],
    kept: 1,
    apartUs: 2,
    apartFrom650Us: 10,
  },
  {
    model: 'Harmony 665',
    protocol: 'command',
    lab: 'h665_learn_kpn_channel_up_run',
    stamp: '20261201T162246Z',
    unit: 'h665',
    firmware: '0.5',
    skin: 75,
    sessions: ['captured', 'captured'],
    learnReports: [97, 72],
    whole: [205, 137],
    frames: [6, 4],
    carriers: [56291, 56291],
    agreesWith: [[], [1]],
    agreed: [1, 2],
    kept: 2,
    apartUs: 1,
    apartFrom650Us: 1,
  },
  {
    model: 'spare Harmony One',
    protocol: 'command',
    lab: 'one_spare_learn_kpn_channel_up_run',
    stamp: '20261201T162709Z',
    unit: 'one_spare',
    firmware: '3.4',
    skin: 54,
    sessions: ['captured', 'captured'],
    learnReports: [72, 72],
    whole: [137, 137],
    frames: [4, 4],
    carriers: [56291, 56291],
    agreesWith: [[], [1]],
    agreed: [1, 2],
    kept: 1,
    apartUs: 1,
    apartFrom650Us: 2,
  },
  {
    model: 'Harmony 300',
    protocol: 'file',
    lab: 'h300_learn_kpn_channel_up_run',
    stamp: '20261201T164724Z',
    unit: 'h300',
    firmware: '1.4.0',
    skin: 79,
    sessions: ['captured', 'captured'],
    learnReports: [83, 70],
    whole: [171, 137],
    frames: [5, 4],
    carriers: [56478, 56291],
    agreesWith: [[], [1]],
    agreed: [1, 2],
    kept: 2,
    apartUs: 3,
    apartFrom650Us: 1,
  },
  {
    model: 'Harmony 350',
    protocol: 'file',
    lab: 'h350_learn_kpn_channel_up_run',
    stamp: '20261201T165016Z',
    unit: 'h350',
    firmware: '1.4.0',
    skin: 104,
    sessions: ['captured', 'captured'],
    learnReports: [71, 72],
    whole: [137, 137],
    frames: [4, 4],
    carriers: [56478, 56291],
    agreesWith: [[], [1]],
    agreed: [1, 2],
    kept: 1,
    apartUs: 1,
    apartFrom650Us: 1,
  },
];

/** The 650's learn of the same key, the one its own test reads and the code it sent and the box obeyed. */
const REFERENCE = 'h650_learn_kpn_channel_up_run';

/** The 650's learns of other keys, by stamp, the control's other side, as `learn-runs.test.ts` reads them. */
const OTHER_KEYS: readonly { readonly stamp: string; readonly key: string }[] = [
  { stamp: '20261201T093727Z', key: 'LG TV Mute' },
  { stamp: '20261201T094155Z', key: 'KPN Mute' },
  { stamp: '20261201T094210Z', key: 'Denon Mute' },
  { stamp: '20261201T101522Z', key: 'LG TV Mute' },
  { stamp: '20261201T101603Z', key: 'KPN Mute' },
  { stamp: '20261201T101630Z', key: 'Denon Mute' },
];

/** A run's own file, by its name in the lab's table; it fails rather than skips once the lab is there. */
function runNamed(name: string): FiledRun {
  return JSON.parse(new TextDecoder().decode(lab.require_(name))) as FiledRun;
}

/** The journal the run wrote as it went. */
const journalOf = (expected: Expected): string => readsText(`${expected.stamp}-${expected.unit}-learn-journal.txt`);

/** The frames of a capture: one, and one more after every pause over `FRAME_GAP_US`. */
function framesOf(capture: LearnCapture): number {
  return capture.durations.filter((us, at) => at % 2 === 1 && us > FRAME_GAP_US).length + 1;
}

/** The places of two first frames of one length where they differ by more than the comparison allows. */
function placesApart(one: LearnCapture, other: LearnCapture): number[] {

  const a = firstFrame(one);
  const b = firstFrame(other);

  return a
    .map((_, at) => at)
    .filter((at) => {

      const x = a[at]!;
      const y = b[at]!;

      return Math.abs(x - y) > Math.max(AGREE_SHARE * Math.min(x, y), AGREE_US);

    });

}

/** Each press's capture, by its press number, judged again from its reports as a learn judges them. */
function capturesOf(run: FiledRun): Map<number, LearnCapture> {

  const captured = sessionsOf(run).filter((one) => one.result === 'captured');

  return new Map(captured.map((one) => [one.press!, one.capture!]));

}

for (const expected of RUNS) {

  test(`the ${expected.model}'s learn of the KPN's Channel Up: each session's result, reason, capture and count of `
    + 'learn reports come out of its reports as filed and as the journal counted them', lab.skipWithoutLab(), () => {

    const run = runNamed(expected.lab);
    const sessions = sessionsOf(run);

    assert.equal(run.unit, expected.unit);
    assert.deepEqual(sessions.map((one) => one.result), expected.sessions);
    assert.deepEqual(run.sessions.map((one) => one.result), expected.sessions);

    // Each session's own file says the same, with the same reason and the same capture the decoder makes here.
    for (const one of sessions) {
      assert.equal(one.filed.result, one.result);
      assert.equal(one.filed.refusal, one.refusal);
      assert.deepEqual(one.filed.capture, one.capture);
    }

    const captures = sessions.map((one) => one.capture!);

    assert.deepEqual(sessions.map((one) => learnReportsOf(one.filed).length), expected.learnReports);
    assert.deepEqual(captures.map((one) => one.durations.length), expected.whole);
    assert.deepEqual(captures.map(framesOf), expected.frames);
    assert.deepEqual(captures.map((one) => one.carrierHz), expected.carriers);

    // The journal wrote each session's count of learn reports while it ran, before any file was written.
    const counted = [...journalOf(expected).matchAll(/^session ended: heard, (\d+) learn reports, 0 other reports$/gm)]
      .map((match) => Number(match[1]));

    assert.deepEqual(counted, expected.learnReports);

  });

  test(`the ${expected.model}'s learn of the KPN's Channel Up: the run and every session name the unit, firmware `
    + 'and skin the journal wrote when the run opened the remote', lab.skipWithoutLab(), () => {

    const run = runNamed(expected.lab);
    const journal = journalOf(expected);
    const opened = /^firmware (\S+), skin (\d+)$/m.exec(journal);

    assert.ok(opened !== null, 'the journal names the firmware and the skin');
    assert.deepEqual([opened[1], Number(opened[2])], [expected.firmware, expected.skin]);
    assert.ok(journal.includes(`\nthe unit on the cable is the recorded ${expected.unit}\n`));

    assert.deepEqual([run.unit, run.firmware, run.skin], [expected.unit, expected.firmware, expected.skin]);

    for (const one of run.sessions) {

      const filed = readsFile<{ unit: string; firmware: string; skin: number }>(one.record);

      assert.deepEqual([filed.unit, filed.firmware, filed.skin], [expected.unit, expected.firmware, expected.skin]);

    }

  });

  test(`the ${expected.model}'s learn of the KPN's Channel Up: the two presses the run names agree, each press `
    + 'agrees with the earlier presses the run filed, and the press kept is keptOf the two, the run\'s capture',
  lab.skipWithoutLab(), () => {

    const run = runNamed(expected.lab);
    const captures = capturesOf(run);
    const [first, second] = expected.agreed;
    const one = captures.get(first)!;
    const two = captures.get(second)!;

    assert.equal(run.result, 'agreed');
    assert.equal(run.presses, expected.sessions.length);
    assert.deepEqual(run.agreed, expected.agreed);
    assert.deepEqual(capturesAgree(one, two), { agree: true });
    assert.equal(apart(one, two), expected.apartUs);

    // Which earlier presses each press agrees with, worked out again, is what the run filed for it.
    const agreesWith = [...captures.entries()].map((entry) => {

      const [press, capture] = entry;

      return [...captures.entries()]
        .filter((earlier) => earlier[0] < press && capturesAgree(earlier[1], capture).agree)
        .map((earlier) => earlier[0]);

    });

    assert.deepEqual(agreesWith, expected.agreesWith);
    assert.deepEqual(run.sessions.map((session) => session.agreesWith), expected.agreesWith);

    // The press kept is the one `keptOf` chooses, and its capture is the run's, the code a document is given.
    const kept = keptOf(one, two) === one ? first : second;

    assert.equal(kept, expected.kept);
    assert.equal(run.kept, expected.kept);
    assert.equal(run.keptRecord, run.sessions.find((session) => session.press === kept)?.record);
    assert.deepEqual(run.capture, captures.get(kept));

  });

  test(`the ${expected.model}'s learn of the KPN's Channel Up: the kept capture agrees with the 650's kept capture of `
    + `the same key, first frames within ${expected.apartFrom650Us} microseconds`, lab.skipWithoutLab(), () => {

    const kept = runNamed(expected.lab).capture!;
    const reference = runNamed(REFERENCE).capture!;

    assert.deepEqual(capturesAgree(kept, reference), { agree: true });
    assert.deepEqual([kept.durations.length, reference.durations.length], [137, 137]);
    assert.deepEqual([firstFrame(kept).length, firstFrame(reference).length], [35, 35]);
    assert.equal(apart(kept, reference), expected.apartFrom650Us);
    assert.deepEqual([kept.carrierHz, reference.carrierHz], [expected.carriers[expected.kept - 1], 56291]);

  });

}

test('the Harmony 600\'s second press caught one frame of 33 flashes and pauses, did not agree with press 1, and the '
  + 'person was asked once more', lab.skipWithoutLab(), () => {

  const expected = RUNS[0]!;
  const captures = capturesOf(runNamed(expected.lab));
  const journal = journalOf(expected);
  const second = captures.get(2)!;

  // One frame, all of it the first: no pause in it is long enough to end a frame.
  assert.deepEqual([second.durations.length, firstFrame(second).length, framesOf(second)], [33, 33, 1]);

  const against1 = capturesAgree(second, captures.get(1)!);
  const against3 = capturesAgree(captures.get(3)!, second);

  assert.deepEqual(against1, {
    agree: false,
    why: 'one first frame holds 33 flashes and pauses and the other 35',
  });

  assert.deepEqual(against3, {
    agree: false,
    why: 'one first frame holds 35 flashes and pauses and the other 33',
  });

  // The journal says each verdict in the comparison's own words, with the earlier press's frame named first, and the
  // third session opened on the request for one more press.
  const verdicts = [...journal.matchAll(/^press (\d) against press (\d): (.*)$/gm)].map((match) => match.slice(1).join(' '));

  assert.deepEqual(verdicts, [
    '2 1 they differ, one first frame holds 35 flashes and pauses and the other 33',
    '3 1 they agree',
    '3 2 they differ, one first frame holds 33 flashes and pauses and the other 35',
  ]);

  assert.ok(journal.includes('\nsession 3, for press 3: These two differ, press once more.\n'));

});

test('the control of the file protocol\'s numbering: each session of the Harmony 300\'s and the 350\'s learns starts its '
  + 'learn reports at 9, from the reply to the read that started it, and the same reports counted from 0 are refused',
lab.skipWithoutLab(), () => {

  const files = RUNS.filter((expected) => expected.protocol === 'file');

  assert.deepEqual(files.map((expected) => expected.model), ['Harmony 300', 'Harmony 350']);

  for (const expected of files) {

    const run = runNamed(expected.lab);
    const records = run.sessions.map((one) => readsFile<FiledSessionRecord>(one.record));

    // Where the file protocol's dialect puts the first learn report, from the read's reply each session filed.
    const firstSequences = records.map((record) => firstSequenceOf(record, 'file'));

    assert.deepEqual(
      firstSequences,
      [9, 9],
      expected.model,
    );

    // A learn reads the reports from the first one's own sequence, as Logitech's client does; the dialect's working
    // and the remote's numbering agree on every session.
    assert.deepEqual(
      records.map((record) => learnReportsOf(record).map(decodeLearnReport)[0]?.sequence),
      firstSequences,
      expected.model,
    );

    // Held to 0, as on the command protocol, the first learn report is out of sequence in every session, so no capture
    // is made: the numbering is checked, not something any count would pass.
    const fromZero = records.map((record) => judged(record, 0));

    const refused = records.map(() => ({
      result: 'not-captured',
      refusal: 'report 0 carries sequence 9 where 0 was due, so a report is missing',
    }));

    assert.deepEqual(
      fromZero,
      refused,
      expected.model,
    );

  }

});

test('the control: the seven kept Channel Ups agree with each other, and with no kept capture of another key nor the 600\'s one frame press',
  lab.skipWithoutLab(), () => {

    const channelUps = [...RUNS.map((expected) => expected.lab), REFERENCE].map((name) => runNamed(name).capture!);
    const others = OTHER_KEYS.map((other) => ({
      key: other.key,
      capture: readsFile<FiledRun>(`${other.stamp}-h650-learn-run.json`).capture!,
    }));

    // Every pair of the same key agrees, and the widest any first frame of them is apart is the 600's against the 700's.
    const widest = channelUps.flatMap((one, at) => channelUps.slice(at + 1).map((other) => {

      assert.deepEqual(capturesAgree(one, other), { agree: true });

      return apart(one, other);

    }));

    assert.equal(widest.length, 21);
    assert.equal(Math.max(...widest), 12);

    // Every pair of two keys differs: by the length of the first frame against the LG and Denon Mutes, and against the
    // KPN box's Mute, whose first frame is as long and whose carrier is within 1%, in the same three places each time.
    const byLength: string[] = [];
    const byPlace: number[][] = [];

    for (const one of channelUps) {
      for (const other of others) {

        const agreement = capturesAgree(one, other.capture);

        assert.equal(agreement.agree, false, `a Channel Up against the ${other.key}`);

        if (firstFrame(one).length === firstFrame(other.capture).length) {
          byPlace.push(placesApart(one, other.capture));
        } else {
          byLength.push(`${other.key}: ${agreement.why}`);
        }

      }
    }

    // Each reason by how often it was given, fourteen of each.
    const reasons = new Map<string, number>();

    for (const reason of byLength) reasons.set(reason, (reasons.get(reason) ?? 0) + 1);

    assert.deepEqual([...reasons], [
      ['LG TV Mute: one first frame holds 35 flashes and pauses and the other 67', 14],
      ['Denon Mute: one first frame holds 35 flashes and pauses and the other 99', 14],
    ]);

    assert.deepEqual(byPlace, Array.from({ length: 14 }, () => [32, 33, 34]));

    // The 600's press of one frame agrees with none of the seven.
    const single = capturesOf(runNamed(RUNS[0]!.lab)).get(2)!;

    assert.deepEqual(channelUps.map((one) => capturesAgree(single, one).agree), Array.from({ length: 7 }, () => false));

    proves(54, ['harmony-600', 'harmony-700', 'harmony-665', 'harmony-one', 'harmony-300', 'harmony-350'], [
      'docs/test-notes/harmony-600.md#the-first-learn-the-kpns-channel-up-1-december-2026',
      'docs/test-notes/harmony-700.md#the-first-learn-the-kpns-channel-up-1-december-2026',
      'docs/test-notes/harmony-665.md#the-first-learn-the-kpns-channel-up-1-december-2026',
      'docs/test-notes/harmony-one.md#the-first-learn-on-the-spare-the-kpns-channel-up-1-december-2026',
      'docs/test-notes/harmony-300.md#the-first-learn-the-kpns-channel-up-1-december-2026',
      'docs/test-notes/harmony-350.md#the-first-learn-the-kpns-channel-up-1-december-2026',
    ]);

  });
