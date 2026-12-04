/**
 * Every learning unit on the bench learned the KPN box's Channel Up once more, off the box's own remote, after the
 * learn session was brought in line with Logitech's client, decision 61: its waits, the stop and the close after a
 * wait that runs out, a cancel moving on to the rest, and the readers on the file protocol and on the Harmony Touch
 * taking the first report's own sequence. Eight units ran it: the Harmony Touch, 300, 350, 600, 650, 665 and 700 and
 * the spare Harmony One. Seven kept a code from two presses that agree; the 700 did not until its sixth and seventh
 * learns. Each learn is filed in the lab's `reads/` as a run, a file per session and a journal, read here and judged
 * again from the remote's own words.
 *
 * **What was run.** The bench test "Every learning remote learning the KPN's Channel Up, the learn as MyHarmony drives
 * it", one learn step per unit, the KPN box's own remote held close to each; its record is
 * `reads/20261204T084649Z-ir-test-...`, and a second start of the same test, `reads/20261204T085942Z-ir-test-...`,
 * ran the 700's step alone. Three more 700 learns, 090318Z, 090434Z and 090455Z, are filed by no step of either
 * record. What each unit showed is in its test notes, under "The learn as MyHarmony drives it, the KPN's Channel Up":
 * `docs/test-notes/harmony-touch.md`, `-300`, `-350`, `-600`, `-650`, `-665`, `-700` and `harmony-one.md`.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **Every session is judged again from its reports.** The learn reports, `0x90`, go through the decoder a learn runs
 *    and the capture through `notACode`, so the result, the reason and the capture are worked out here and compared
 *    with the session's file, and the count of learn reports with the count the journal wrote while the session ran.
 *    Of the 21 sessions of the nine learns that kept a code all 21 were captured; of the 30 sessions of the 700's six
 *    learns that did not, one was captured, 24 were refused and 5 were stopped with nothing heard.
 * 2. **The unit and its build**, as the journal wrote them when the run opened the remote, are the run's and every
 *    session's: the Touch on 4.15.330 with skin 99, the 300 on 1.4.0 with 79, the 350 on 1.4.0 with 104, the 600 on
 *    0.2 with 71, the 650 on 0.2 with 72, the 665 on 0.5 with 75, the 700 on 2.8 with 66 in all eight of its learns,
 *    and the spare One on 3.4 with 54.
 * 3. **The learn's verdict is judged again**: which earlier presses each press agrees with, by `capturesAgree`, is
 *    what the run filed; the two the run names agree; the press kept is `keptOf` the two and its capture the run's.
 * 4. **The numbering on the file protocol and on the Touch.** The 300's and the 350's seven sessions each start their
 *    learn reports at 9, the number the file protocol's dialect works out from the read's reply; the Touch's two
 *    sessions start at 0 and run to 10, where the same working from the same reply gives 9. The learn reads both from
 *    the first report's own number. Control: the 300's and the 350's reports held to 0 and the Touch's held to 9 are
 *    refused in every session, the first report out of sequence.
 * 5. **Each kept code against the 650's earlier one.** Against the 650's kept capture of the same key,
 *    `reads/20261201T122219Z-h650-learn-run.json`, eight of the nine kept codes agree by `capturesAgree`, first frames
 *    within 1 to 6 microseconds, and 58 on the 700's 090434Z learn, whose kept press 2 opened on a first flash of 250
 *    microseconds where its press 1 read 308, that flash counting 15 edges after its first where press 1's counted
 *    18, and so a carrier of 57377 Hz, 1.9% over press 1's 56291 and inside the 2% the comparison allows.
 *    **The 300's does not agree**: its first frame holds 33 flashes and pauses where the 650's holds 35.
 * 6. **The KPN box's remote sends its Channel Up in two forms.** The 300's kept first frame and the 650's last as long,
 *    14686 microseconds each, agree in their first 20 flashes and pauses, and part at the 21st, flash 11, which is
 *    short in the 650's, 308 microseconds, and long in the 300's, 625; the rest of each frame is other flashes and
 *    pauses in the same time, two fewer in the 300's. The 300's form is the 600's earlier one frame press,
 *    `reads/20261201T161528Z-h600-learn-2.json`, which agrees with it, and the 300's press 3 and the 350's press 1 are
 *    the same form. Of the 22 presses these runs captured, 18 are the
 *    35 form, 3 the 33 form, and one, the 350's press 2, is the 35 form's first 27 places with the rest of the frame
 *    missing. Why the remote sends two forms is not measured.
 * 7. **The 700's sessions that were refused** all opened on a first flash counted as one edge after its first, the
 *    three opening words a value twice and then 1: (60, 60, 1) in 23 of the 24 and (17, 17, 1) in one, 085510Z's
 *    session 5. `reference/architectures/harmony-600-650-700/usb.md` says a flash of a single edge gives a fixed value
 *    twice and then 1, and that a flash ends after 60 microseconds with no edge where the byte it reads gives that;
 *    the 17 is not explained by it. The one session the 700 captured in those learns, 085510Z's session 1, has a whole
 *    first frame that agrees with the 650's within 12 microseconds, and two later frames that take as long, 14703 and
 *    14699 microseconds against the first's 14700, but hold 69 and 66 flashes where the first holds 18, 103 of them 0
 *    microseconds long.
 * 8. **A report before Press now is no sign of a bad session.** The page tells the person to press three seconds after
 *    the session opens; in 12 sessions the first learn report came before that, and 3 of them were captured and kept
 *    a part in a learn that agreed: the 350's press 3, the spare One's press 2 and the 700's 090455Z press 2.
 *
 * **What would have falsified it**: a session's result, reason, capture or report count coming out otherwise from its
 * reports; a numbering other than 9 on the file protocol or 0 on the Touch, or one that a learn would read held to the
 * other's start; a firmware or skin in a run that is not the journal's; two kept presses that do not agree, or a kept
 * press that `keptOf` does not choose; a kept code that does not agree with the 650's, the 300's aside, or a 300's
 * that does; a refused 700 session that opens otherwise.
 *
 * **What this does not show**: what broke the 700's sessions, and what ended it. By the person at the bench the 700
 * was restarted before its 085958Z learn, covered with the room's LED lighting off for 090434Z and neither for
 * 090455Z; both of those kept a code, so neither the cover nor the light is shown to matter. The 090318Z learn was
 * left with no press: its session's stop answered 73162 ms after it opened, the person having been told to press at
 * 3015 ms. Before the 300's learn a first attempt filed a journal of its opening line alone, and the bench's record
 * says no reply came to the first request within 5000 ms; nothing was sent after it, and why it went unanswered is
 * not known, `reference/usb-protocol/transport.md`, "The first report after the USB layer starts". How long any key
 * was held is in no file.
 * **Which architectures**: the Harmony 600, 650, 665 and 700 of arch 14 on the builds named, the spare Harmony One of
 * arch 12 on 3.4, the Harmony 300 and 350 of arch 16 on 1.4.0 and the Harmony Touch on 4.15.330; no other unit or
 * build ran a learn.
 *
 * **Sources checked first**: the earlier learns' tests, `first-learns-runs.test.ts` beside this one and
 * `harmony-600-650-700/learn-runs.test.ts`, whose reading of a run this shares through `learnruns.ts`; the Touch's
 * first learn in `docs/test-notes/harmony-touch.md`, which no test reads but its kept session's capture; the
 * session's own tests against Logitech's client, `packages/usb/test/write/touchlearn.test.ts` and `filelearn.test.ts`;
 * `reference/architectures/harmony-600-650-700/usb.md` and `reference/usb-protocol/file-protocol.md`, "Learning a
 * code"; decision 61. Logitech's client was read for the session's waits and handling when those were written, and is
 * not read again here.
 *
 * The files carry the unit's label and no identity; this file asserts equalities, counts and numbers.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { durationsAgree } from '@freeharmony-sdk/base/agreement';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';
import {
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
} from './learnruns.ts';

/** The protocol a learn ran over, which says where each session's learn reports start counting. */
type Numbering =
  | 'command'
  | 'file'
  | 'touch';

/** How a kept code compares with the 650's earlier kept capture of the same key. */
type Against650 =
  | { readonly apartUs: number }
  | { readonly why: string };

/** What each learn that kept a code is expected to show, every value stated, in the order the learns were made. */
interface Expected {
  /** The model, as its test notes name it, and the learn's time where the model kept more than one code. */
  readonly model: string;
  readonly which?: string;
  readonly numbering: Numbering;
  /** The run's file, by its name in the lab's table. */
  readonly lab: string;
  /** The run's stamp, the prefix of its files in `reads/`. */
  readonly stamp: string;
  readonly unit: string;
  /** The firmware build and the skin the journal wrote when the run opened the remote. */
  readonly firmware: string;
  readonly skin: number;
  /** The learn reports, `0x90`, each session brought back. */
  readonly learnReports: readonly number[];
  /** The flashes and pauses of each session's whole capture, and of its first frame. */
  readonly whole: readonly number[];
  readonly firstFrames: readonly number[];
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
  readonly against650: Against650;
}

const FROM_THE_650_BY_LENGTH = 'one first frame holds 33 flashes and pauses and the other 35';

const RUNS: readonly Expected[] = [
  {
    model: 'Harmony Touch',
    numbering: 'touch',
    lab: 'touch_myharmony_learn_run',
    stamp: '20261204T084655Z',
    unit: 'touch',
    firmware: '4.15.330',
    skin: 99,
    learnReports: [11, 11],
    whole: [103, 171],
    firstFrames: [35, 35],
    frames: [3, 5],
    carriers: [56478, 56478],
    agreesWith: [[], [1]],
    agreed: [1, 2],
    kept: 1,
    apartUs: 5,
    against650: { apartUs: 2 },
  },
  {
    model: 'Harmony 300',
    numbering: 'file',
    lab: 'h300_myharmony_learn_run',
    stamp: '20261204T084914Z',
    unit: 'h300',
    firmware: '1.4.0',
    skin: 79,
    learnReports: [47, 56, 59],
    whole: [75, 101, 101],
    firstFrames: [35, 33, 33],
    frames: [3, 3, 3],
    carriers: [56478, 56856, 56478],
    agreesWith: [[], [], [2]],
    agreed: [2, 3],
    kept: 2,
    apartUs: 3,
    against650: { why: FROM_THE_650_BY_LENGTH },
  },
  {
    model: 'Harmony 350',
    numbering: 'file',
    lab: 'h350_myharmony_learn_run',
    stamp: '20261204T085139Z',
    unit: 'h350',
    firmware: '1.4.0',
    skin: 104,
    learnReports: [87, 65, 73, 58],
    whole: [169, 129, 137, 103],
    firstFrames: [33, 27, 35, 35],
    frames: [5, 4, 4, 3],
    carriers: [56291, 56856, 56291, 56291],
    agreesWith: [[], [], [], [3]],
    agreed: [3, 4],
    kept: 4,
    apartUs: 2,
    against650: { apartUs: 2 },
  },
  {
    model: 'Harmony 600',
    numbering: 'command',
    lab: 'h600_myharmony_learn_run',
    stamp: '20261204T085250Z',
    unit: 'h600',
    firmware: '0.2',
    skin: 71,
    learnReports: [72, 72],
    whole: [137, 137],
    firstFrames: [35, 35],
    frames: [4, 4],
    carriers: [56291, 56291],
    agreesWith: [[], [1]],
    agreed: [1, 2],
    kept: 1,
    apartUs: 3,
    against650: { apartUs: 1 },
  },
  {
    model: 'Harmony 650',
    numbering: 'command',
    lab: 'h650_myharmony_learn_run',
    stamp: '20261204T085356Z',
    unit: 'h650',
    firmware: '0.2',
    skin: 72,
    learnReports: [71, 58],
    whole: [137, 103],
    firstFrames: [35, 35],
    frames: [4, 3],
    carriers: [56291, 56291],
    agreesWith: [[], [1]],
    agreed: [1, 2],
    kept: 2,
    apartUs: 2,
    against650: { apartUs: 5 },
  },
  {
    model: 'Harmony 665',
    numbering: 'command',
    lab: 'h665_myharmony_learn_run',
    stamp: '20261204T085433Z',
    unit: 'h665',
    firmware: '0.5',
    skin: 75,
    learnReports: [54, 58],
    whole: [103, 103],
    firstFrames: [35, 35],
    frames: [3, 3],
    carriers: [56291, 56291],
    agreesWith: [[], [1]],
    agreed: [1, 2],
    kept: 1,
    apartUs: 3,
    against650: { apartUs: 4 },
  },
  {
    model: 'spare Harmony One',
    numbering: 'command',
    lab: 'one_spare_myharmony_learn_run',
    stamp: '20261204T085824Z',
    unit: 'one_spare',
    firmware: '3.4',
    skin: 54,
    learnReports: [70, 71],
    whole: [137, 137],
    firstFrames: [35, 35],
    frames: [4, 4],
    carriers: [56478, 56478],
    agreesWith: [[], [1]],
    agreed: [1, 2],
    kept: 1,
    apartUs: 1,
    against650: { apartUs: 2 },
  },
  {
    model: 'Harmony 700',
    which: '090434Z',
    numbering: 'command',
    lab: 'h700_myharmony_learn_run_7',
    stamp: '20261204T090434Z',
    unit: 'h700',
    firmware: '2.8',
    skin: 66,
    learnReports: [71, 58],
    whole: [137, 103],
    firstFrames: [35, 35],
    frames: [4, 3],
    carriers: [56291, 57377],
    agreesWith: [[], [1]],
    agreed: [1, 2],
    kept: 2,
    apartUs: 59,
    against650: { apartUs: 58 },
  },
  {
    model: 'Harmony 700',
    which: '090455Z',
    numbering: 'command',
    lab: 'h700_myharmony_learn_run_8',
    stamp: '20261204T090455Z',
    unit: 'h700',
    firmware: '2.8',
    skin: 66,
    learnReports: [56, 55],
    whole: [103, 103],
    firstFrames: [35, 35],
    frames: [3, 3],
    carriers: [56291, 56106],
    agreesWith: [[], [1]],
    agreed: [1, 2],
    kept: 1,
    apartUs: 5,
    against650: { apartUs: 6 },
  },
];

/** What each of the 700's learns that kept no code is expected to show. */
interface ExpectedBroken {
  readonly lab: string;
  readonly stamp: string;
  /** How the run ended, as it filed it, and the presses it counted heard. */
  readonly result: string;
  readonly presses: number;
  /** Each session's result as filed: a session stopped with nothing heard is filed `stopped`. */
  readonly sessions: readonly string[];
  readonly learnReports: readonly number[];
  /** The first of the three opening words of each refused session, which opens on that value twice and then 1. */
  readonly openings: readonly number[];
}

const REFUSED = 'not-captured';
const STOPPED = 'stopped';

const BROKEN: readonly ExpectedBroken[] = [
  {
    lab: 'h700_myharmony_learn_run_1',
    stamp: '20261204T085510Z',
    result: 'stopped',
    presses: 1,
    sessions: ['captured', REFUSED, REFUSED, REFUSED, REFUSED, REFUSED, REFUSED, STOPPED],
    learnReports: [57, 57, 58, 58, 70, 70, 72, 0],
    openings: [60, 60, 60, 17, 60, 60],
  },
  {
    lab: 'h700_myharmony_learn_run_2',
    stamp: '20261204T085605Z',
    result: 'stopped',
    presses: 0,
    sessions: [REFUSED, REFUSED, REFUSED, REFUSED, REFUSED, STOPPED],
    learnReports: [71, 84, 57, 58, 69, 0],
    openings: [60, 60, 60, 60, 60],
  },
  {
    lab: 'h700_myharmony_learn_run_3',
    stamp: '20261204T085958Z',
    result: 'no-agreement',
    presses: 0,
    sessions: [REFUSED, REFUSED, REFUSED, REFUSED, REFUSED, REFUSED, REFUSED, REFUSED],
    learnReports: [72, 84, 57, 112, 114, 43, 43, 155],
    openings: [60, 60, 60, 60, 60, 60, 60, 60],
  },
  {
    lab: 'h700_myharmony_learn_run_4',
    stamp: '20261204T090047Z',
    result: 'stopped',
    presses: 0,
    sessions: [REFUSED, REFUSED, REFUSED, STOPPED],
    learnReports: [83, 83, 56, 0],
    openings: [60, 60, 60],
  },
  {
    lab: 'h700_myharmony_learn_run_5',
    stamp: '20261204T090105Z',
    result: 'stopped',
    presses: 0,
    sessions: [REFUSED, REFUSED, STOPPED],
    learnReports: [58, 43, 0],
    openings: [60, 60],
  },
  {
    lab: 'h700_myharmony_learn_run_6',
    stamp: '20261204T090318Z',
    result: 'stopped',
    presses: 0,
    sessions: [STOPPED],
    learnReports: [0],
    openings: [],
  },
];

/** The reason a learn gives for a session that brought no learn report. */
const NOTHING_HEARD = 'the session brought no learn report: nothing was heard';

/** The reason a learn gives for a session that opens on a flash of one edge after its first. */
const ONE_EDGE = 'the first flash counted 1 edges after its first, fewer than the three a carrier is measured over';

/** The 650's earlier learn of the same key, the code it sent and the box obeyed. */
const REFERENCE = 'h650_learn_kpn_channel_up_run';

/** The 600's earlier learn, whose press 2 caught one frame of 33. */
const EARLIER_600 = 'h600_learn_kpn_channel_up_run';

/** A run's own file, by its name in the lab's table; it fails rather than skips once the lab is there. */
function runNamed(name: string): FiledRun {
  return JSON.parse(new TextDecoder().decode(lab.require_(name))) as FiledRun;
}

/** The journal a run wrote as it went. */
function journalOf(stamp: string): string {
  return readsText(`${stamp}-h700-learn-journal.txt`);
}

/** The journal of a learn that kept a code. */
function keptJournalOf(expected: Expected): string {
  return readsText(`${expected.stamp}-${expected.unit}-learn-journal.txt`);
}

/** The frames of a capture: one, and one more after every pause over `FRAME_GAP_US`. */
function framesOf(capture: LearnCapture): number {
  return capture.durations.filter((us, at) => at % 2 === 1 && us > FRAME_GAP_US).length + 1;
}

/** The microseconds a run of flashes and pauses lasts. */
function lasting(durations: readonly number[]): number {
  return durations.reduce((sum, us) => sum + us, 0);
}

/** Each press's capture, by its press number, judged again from its reports as a learn judges them. */
function capturesOf(run: FiledRun): Map<number, LearnCapture> {

  const captured = sessionsOf(run).filter((one) => one.result === 'captured');

  return new Map(captured.map((one) => [one.press!, one.capture!]));

}

/** Each session's count of learn reports and how it ended, as the journal wrote them while it ran. */
function journalSessions(journal: string): { heard: boolean; reports: number }[] {

  const pattern = /^session ended: (heard|nothing heard), (\d+) learn reports, 0 other reports(?:, stopped early)?$/gm;

  return [...journal.matchAll(pattern)].map((match) => ({
    heard: match[1] === 'heard',
    reports: Number(match[2]),
  }));

}

/**
 * Whether each session's first learn report came before the page told the person to press, from the journal's own
 * order; undefined for a session that brought no learn report.
 */
function reportsBeforePressNow(journal: string): (boolean | undefined)[] {

  const parts = journal.split(/^session \d+, for press/m).slice(1);

  return parts.map((part) => {

    const report = part.search(/^report at \d+ ms: 90 /m);
    const pressNow = part.search(/^the person is told to press now/m);

    if (report === -1) return undefined;

    return pressNow === -1 || report < pressNow;

  });

}

for (const expected of RUNS) {

  const learn = expected.which === undefined ? 'learn' : `learn at ${expected.which}`;

  test(`the ${expected.model}'s ${learn} as MyHarmony drives it: each session's result, reason, capture and count of `
    + 'learn reports come out of its reports as filed and as the journal counted them', lab.skipWithoutLab(), () => {

    const run = runNamed(expected.lab);
    const sessions = sessionsOf(run);
    const all = expected.learnReports.map(() => 'captured');

    assert.equal(run.unit, expected.unit);
    assert.deepEqual(sessions.map((one) => one.result), all);
    assert.deepEqual(run.sessions.map((one) => one.result), all);

    // Each session's own file says the same, with the same reason and the same capture the decoder makes here.
    for (const one of sessions) {
      assert.equal(one.filed.result, one.result);
      assert.equal(one.filed.refusal, one.refusal);
      assert.deepEqual(one.filed.capture, one.capture);
    }

    const captures = sessions.map((one) => one.capture!);

    assert.deepEqual(sessions.map((one) => learnReportsOf(one.filed).length), expected.learnReports);
    assert.deepEqual(captures.map((one) => one.durations.length), expected.whole);
    assert.deepEqual(captures.map((one) => firstFrame(one).length), expected.firstFrames);
    assert.deepEqual(captures.map(framesOf), expected.frames);
    assert.deepEqual(captures.map((one) => one.carrierHz), expected.carriers);

    // The journal wrote each session's count of learn reports while it ran, before any file was written.
    const counted = journalSessions(keptJournalOf(expected));

    assert.deepEqual(counted.map((one) => one.reports), expected.learnReports);
    assert.ok(counted.every((one) => one.heard));

  });

  test(`the ${expected.model}'s ${learn} as MyHarmony drives it: the run and every session name the unit, firmware `
    + 'and skin the journal wrote when the run opened the remote', lab.skipWithoutLab(), () => {

    const run = runNamed(expected.lab);
    const journal = keptJournalOf(expected);
    const opened = /^firmware (\S+), skin (\d+)$/m.exec(journal);
    const unit = [expected.unit, expected.firmware, expected.skin];

    assert.ok(opened !== null, 'the journal names the firmware and the skin');
    assert.deepEqual([opened[1], Number(opened[2])], [expected.firmware, expected.skin]);
    assert.ok(journal.includes(`\nthe unit on the cable is the recorded ${expected.unit}\n`));
    assert.deepEqual([run.unit, run.firmware, run.skin], unit);

    for (const one of run.sessions) {

      const filed = readsFile<{ unit: string; firmware: string; skin: number }>(one.record);

      assert.deepEqual([filed.unit, filed.firmware, filed.skin], unit);

    }

  });

  test(`the ${expected.model}'s ${learn} as MyHarmony drives it: the two presses the run names agree, each press `
    + 'agrees with the earlier presses the run filed, and the press kept is keptOf the two, the run\'s capture',
  lab.skipWithoutLab(), () => {

    const run = runNamed(expected.lab);
    const captures = capturesOf(run);
    const [first, second] = expected.agreed;
    const one = captures.get(first)!;
    const two = captures.get(second)!;

    assert.equal(run.result, 'agreed');
    assert.equal(run.presses, expected.learnReports.length);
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

  const verdict = 'why' in expected.against650
    ? 'does not agree with the 650\'s earlier capture of the same key, its first frame two places shorter'
    : `agrees with the 650's earlier capture of the same key, first frames within ${expected.against650.apartUs} `
      + (expected.against650.apartUs === 1 ? 'microsecond' : 'microseconds');

  const title = `the ${expected.model}'s ${learn} as MyHarmony drives it: the kept capture ${verdict}`;

  test(title, lab.skipWithoutLab(), () => {

    const kept = runNamed(expected.lab).capture!;
    const reference = runNamed(REFERENCE).capture!;

    if ('why' in expected.against650) {
      assert.deepEqual(capturesAgree(kept, reference), {
        agree: false,
        why: expected.against650.why,
      });
    } else {
      assert.deepEqual(capturesAgree(kept, reference), { agree: true });
      assert.equal(apart(kept, reference), expected.against650.apartUs);
    }

    assert.equal(kept.carrierHz, expected.carriers[expected.kept - 1]);

  });

}

test('the Harmony Touch\'s learn as MyHarmony drives it: two presses that agree, the kept code the 650\'s',
  lab.skipWithoutLab(), () => {

    proves(54, ['harmony-touch'], [
      'docs/test-notes/harmony-touch.md#the-learn-as-myharmony-drives-it-the-kpns-channel-up-4-december-2026',
    ]);

    const run = runNamed('touch_myharmony_learn_run');
    const reference = runNamed(REFERENCE).capture!;

    assert.equal(run.result, 'agreed');
    assert.deepEqual(capturesAgree(run.capture!, reference), { agree: true });

  });

test('the numbering on the file protocol and on the Touch: the 300\'s and the 350\'s learn reports start at 9 as '
  + 'the read\'s reply gives, the Touch\'s at 0 where the same reply gives 9, and each held to the other\'s start is '
  + 'refused',
lab.skipWithoutLab(), () => {

  const byNumbering = (numbering: Numbering): FiledSessionRecord[] => RUNS
    .filter((expected) => expected.numbering === numbering)
    .flatMap((expected) => runNamed(expected.lab).sessions)
    .map((one) => readsFile<FiledSessionRecord>(one.record));

  const files = byNumbering('file');
  const touch = byNumbering('touch');
  const firstOf = (record: FiledSessionRecord) => learnReportsOf(record).map(decodeLearnReport)[0]?.sequence;

  assert.equal(files.length, 7);
  assert.equal(touch.length, 2);

  // The 300 and the 350 number from where the dialect works it out, the read's reply; a learn reads from the first
  // report's own number and meets the same.
  assert.deepEqual(files.map((record) => firstSequenceOf(record, 'file')), Array.from({ length: 7 }, () => 9));
  assert.deepEqual(files.map(firstOf), Array.from({ length: 7 }, () => 9));

  // The Touch's read's reply carries what the 300's carries, and the Touch numbers from 0 all the same, to 10.
  assert.deepEqual(touch.map((record) => firstSequenceOf(record, 'file')), [9, 9]);

  const sequences = touch.map((record) => learnReportsOf(record).map(decodeLearnReport).map((one) => one.sequence));

  assert.deepEqual(sequences, [0, 1].map(() => Array.from({ length: 11 }, (_, at) => at)));

  // Held to the other's start, every session is refused at its first report: the numbering is checked, not
  // something any count would pass.
  const refused = (due: number, carried: number) => ({
    result: 'not-captured',
    refusal: `report 0 carries sequence ${carried} where ${due} was due, so a report is missing`,
  });

  assert.deepEqual(files.map((record) => judged(record, 0)), files.map(() => refused(0, 9)));
  assert.deepEqual(touch.map((record) => judged(record, 9)), touch.map(() => refused(9, 0)));

});

test('the KPN box\'s remote sends its Channel Up in two forms: the 300\'s kept first frame lasts as long as the '
  + '650\'s, agrees in its first 20 places and parts at flash 11, and is the 600\'s earlier one frame press',
lab.skipWithoutLab(), () => {

  const reference = runNamed(REFERENCE).capture!;
  const kept = runNamed('h300_myharmony_learn_run').capture!;
  const thirtyFive = firstFrame(reference);
  const thirtyThree = firstFrame(kept);

  assert.deepEqual([thirtyFive.length, thirtyThree.length], [35, 33]);
  assert.deepEqual([lasting(thirtyFive), lasting(thirtyThree)], [14686, 14686]);

  // The first place where the two do not agree, and what stands there in each.
  const parting = thirtyThree.findIndex((us, at) => !durationsAgree(us, thirtyFive[at]!));

  assert.equal(parting, 20);
  assert.deepEqual([thirtyFive[20], thirtyThree[20]], [308, 625]);

  // The 33 form came before: the 600's earlier press 2, one frame of 33, agrees with the 300's kept code, and so do
  // the 300's press 3 and the 350's press 1 of these runs.
  const earlier600 = capturesOf(runNamed(EARLIER_600)).get(2)!;
  const h300 = capturesOf(runNamed('h300_myharmony_learn_run'));
  const h350 = capturesOf(runNamed('h350_myharmony_learn_run'));

  for (const capture of [earlier600, h300.get(3)!, h350.get(1)!]) {
    assert.deepEqual(capturesAgree(capture, kept), { agree: true });
  }

  // The 350's press 2 is the 35 form's first 27 places, the rest of its frame missing.
  const cut = firstFrame(h350.get(2)!);

  assert.equal(cut.length, 27);
  assert.ok(cut.every((us, at) => durationsAgree(us, thirtyFive[at]!)));

  // Every press these runs captured, by the length of its first frame: 18 of the 35 form, 3 of the 33 and the cut one.
  const captured = [
    ...RUNS.flatMap((expected) => [...capturesOf(runNamed(expected.lab)).values()]),
    ...capturesOf(runNamed(BROKEN[0]!.lab)).values(),
  ];

  const byLength = new Map<number, number>();

  for (const capture of captured) {
    const length = firstFrame(capture).length;

    byLength.set(length, (byLength.get(length) ?? 0) + 1);
  }

  assert.deepEqual([...byLength].sort((a, b) => b[0] - a[0]), [[35, 18], [33, 3], [27, 1]]);

});

for (const expected of BROKEN) {

  test(`the Harmony 700's learn ${expected.stamp} kept no code: each session's result and count of learn reports `
    + 'come out of its reports as filed and as the journal counted them, and each refused session opens on a flash '
    + 'of one edge', lab.skipWithoutLab(), () => {

    const run = runNamed(expected.lab);
    const sessions = sessionsOf(run);
    const journal = journalOf(expected.stamp);
    const opened = /^firmware (\S+), skin (\d+)$/m.exec(journal);

    assert.deepEqual([run.unit, run.firmware, run.skin], ['h700', '2.8', 66]);
    assert.deepEqual([opened?.[1], Number(opened?.[2])], ['2.8', 66]);
    assert.deepEqual([run.result, run.presses], [expected.result, expected.presses]);
    assert.equal(run.capture, undefined);
    assert.deepEqual(run.sessions.map((one) => one.result), expected.sessions);
    assert.deepEqual(sessions.map((one) => one.filed.result), expected.sessions);
    assert.deepEqual(sessions.map((one) => learnReportsOf(one.filed).length), expected.learnReports);

    // The journal's own counts, and a session stopped with nothing heard where no learn report came.
    const counted = journalSessions(journal);

    assert.deepEqual(counted.map((one) => one.reports), expected.learnReports);
    assert.deepEqual(counted.map((one) => one.heard), expected.learnReports.map((count) => count > 0));

    for (const one of sessions) {
      if (one.filed.result === STOPPED) {
        assert.deepEqual([one.result, one.refusal], [REFUSED, NOTHING_HEARD]);
        assert.equal(one.filed.refusal, 'nothing heard');
      } else {
        assert.deepEqual([one.result, one.refusal], [one.filed.result, one.filed.refusal]);
        assert.deepEqual(one.capture, one.filed.capture);
      }
    }

    // Each refused session, for the one reason, and its three opening words a value twice and then 1.
    const refused = sessions.filter((one) => one.result === REFUSED && one.filed.result === REFUSED);
    const openings = refused.map((one) => [...learnReportsOf(one.filed).map(decodeLearnReport)[0]!.words.slice(0, 3)]);

    assert.ok(refused.every((one) => one.refusal === ONE_EDGE));
    assert.deepEqual(openings, expected.openings.map((value) => [value, value, 1]));

  });

}

test('the Harmony 700\'s one press captured in a learn that kept no code: its first frame the 650\'s, its two later '
  + 'frames as long but holding 103 flashes of 0 microseconds', lab.skipWithoutLab(), () => {

  const capture = capturesOf(runNamed(BROKEN[0]!.lab)).get(1)!;
  const durations = capture.durations;
  const reference = runNamed(REFERENCE).capture!;

  assert.deepEqual(capturesAgree(capture, reference), { agree: true });
  assert.equal(apart(capture, reference), 12);
  assert.deepEqual([durations.length, framesOf(capture), capture.carrierHz], [305, 3, 56106]);

  // The frames, cut at the pauses that end one.
  const ends = durations
    .map((us, at) => (at % 2 === 1 && us > FRAME_GAP_US ? at : -1))
    .filter((at) => at !== -1);

  const frames = [
    durations.slice(0, ends[0]),
    durations.slice(ends[0]! + 1, ends[1]),
    durations.slice(ends[1]! + 1),
  ];

  const flashes = (frame: readonly number[]) => frame.filter((_, at) => at % 2 === 0);

  assert.deepEqual(frames.map(lasting), [14700, 14703, 14699]);
  assert.deepEqual(frames.map((frame) => flashes(frame).length), [18, 69, 66]);
  assert.deepEqual(frames.map((frame) => flashes(frame).filter((us) => us === 0).length), [0, 53, 50]);

});

test('a first learn report before Press now came in 12 sessions, 3 of them captured and part of a learn that agreed',
  lab.skipWithoutLab(), () => {

    // Every learn of these runs, its journal's sessions in order beside the run's own results.
    const learns = [
      ...RUNS.map((expected) => ({
        name: `${expected.unit} ${expected.stamp}`,
        journal: keptJournalOf(expected),
        run: runNamed(expected.lab),
      })),
      ...BROKEN.map((expected) => ({
        name: `h700 ${expected.stamp}`,
        journal: journalOf(expected.stamp),
        run: runNamed(expected.lab),
      })),
    ];

    const early: string[] = [];

    for (const learn of learns) {

      const before = reportsBeforePressNow(learn.journal);

      assert.equal(before.length, learn.run.sessions.length, learn.name);

      before.forEach((first, at) => {
        if (first === true) early.push(`${learn.name} ${at + 1} ${learn.run.sessions[at]!.result}`);
      });

    }

    assert.deepEqual(early, [
      'h350 20261204T085139Z 3 captured',
      'one_spare 20261204T085824Z 2 captured',
      'h700 20261204T090455Z 2 captured',
      'h700 20261204T085510Z 2 not-captured',
      'h700 20261204T085605Z 5 not-captured',
      'h700 20261204T085958Z 2 not-captured',
      'h700 20261204T085958Z 6 not-captured',
      'h700 20261204T085958Z 7 not-captured',
      'h700 20261204T085958Z 8 not-captured',
      'h700 20261204T090047Z 2 not-captured',
      'h700 20261204T090047Z 3 not-captured',
      'h700 20261204T090105Z 2 not-captured',
    ]);

  });

test('the Harmony 700\'s learn left with no press: its one session stopped 73162 ms after it opened, nothing heard',
  lab.skipWithoutLab(), () => {

    const journal = journalOf('20261204T090318Z');

    assert.ok(journal.includes('\nthe person is told to press now, 3015 ms after the session opened\n'));
    assert.ok(journal.includes('\nreport at 73162 ms: f0 70 '));
    assert.ok(journal.includes('\nsession ended: nothing heard, 0 learn reports, 0 other reports, stopped early\n'));

  });

test('the two bench records list every learn this file reads but the 700\'s last three, and the 300\'s first attempt '
  + 'as unanswered, its journal one line', lab.skipWithoutLab(), () => {

  const decode = (name: string) => JSON.parse(new TextDecoder().decode(lab.require_(name))) as {
    steps: { learns: { result: string; message: string; record?: string }[] }[];
  };

  const listed = (name: string) => decode(name).steps.map((step) => step.learns.map((one) => (
    one.record === undefined ? `${one.result}: ${one.message}` : one.record.split('/').at(-1)
  )));

  assert.deepEqual(listed('myharmony_learns_test_run'), [
    ['20261204T084655Z-touch-learn-run.json'],
    ['error: no reply to command 0x0 within 5000 ms', '20261204T084914Z-h300-learn-run.json'],
    ['20261204T085139Z-h350-learn-run.json'],
    ['20261204T085250Z-h600-learn-run.json'],
    ['20261204T085356Z-h650-learn-run.json'],
    ['20261204T085433Z-h665-learn-run.json'],
    ['20261204T085510Z-h700-learn-run.json', '20261204T085605Z-h700-learn-run.json'],
    ['20261204T085824Z-one_spare-learn-run.json'],
  ]);

  assert.deepEqual(listed('myharmony_learns_test_run_again'), [
    [],
    [],
    [],
    [],
    [],
    [],
    [
      '20261204T085958Z-h700-learn-run.json',
      '20261204T090047Z-h700-learn-run.json',
      '20261204T090105Z-h700-learn-run.json',
    ],
    [],
  ]);

  const unanswered = new TextDecoder().decode(lab.require_('h300_myharmony_learn_unanswered_journal'));

  assert.equal(unanswered, 'commit: a learn of two presses that agree on h300\n');

});
