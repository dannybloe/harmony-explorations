/**
 * Learning a code over the command protocol: the reader of a learn report, the capture the reports make, the
 * session that sends the two requests, and the run a bench script calls, all against a fake transport.
 *
 * **Nothing here has met a remote**, and nothing can: the session's two requests are not reads, and the transport
 * `openHarmony` returns refuses them because nothing authorises them. The last tests hold that refusal.
 *
 * ## The reading the code leans on
 *
 * Read in the Harmony 650's 0.2 build, `650-0.2-code-base0x9000-bench.bin` at base `0x9000`, which is the Harmony
 * 600's 0.2 byte for byte over every range below: the capture from `0x09010` to `0x094A4`, the command layer from
 * `0x0BC00` to `0x0D2A0`, the USB mode loop from `0x150DA` to `0x15170`, the report arm from `0x154DC` and the USB
 * service from `0x15740`. Checked before the work started: the reference's learning section and its sources,
 * findings sections 91 and 98, Logitech's MyHarmony client (the learn template of skin 66 and its teach parser),
 * and the firmware. `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code", states the facts.
 *
 * * **The bracket.** The command entry at `0x0BC74` masks the command and takes the escape first, at `0x0BCC2`;
 *   then it gates on the command state `0x1C1` at `0x0BD16`. State 5 goes to `0x0C538`, one comparison with
 *   `0x80`, which sets state 6; anything else there, and any command in a state other than 0, 2 and 5, reaches
 *   `0x0C552`, which clears the state and sets the error byte `0x1CD` because the recognised flag `0xD02` is
 *   clear, and sends no answer. `0x70`'s handler, `0x0C21C`, sets state 5, clears the two buffers' status and
 *   length at `0x600`, `0x601`, `0x642` and `0x643`, sets the toggle `0x684` and answers nothing. States 6 and 7
 *   share the executor `0x0CA62`, which sets 7 and answers `0xF0 0x70`, and the routine run once an answer has
 *   gone, `0x0D1E8`, clears the state for 7. A `0x80` in the idle state is not in the idle table and is dropped at
 *   `0x0C552` with no answer, which is why `runLearnSession` treats an unanswered stop as a session already over.
 * * **The report.** The one appender, `0x0926E`, does nothing unless the state is 5; it opens a buffer with status
 *   1, `0x90` and the sequence from `0x1CC`, which it advances by `0x10`, appends each word high byte first, and
 *   counts a buffer full once its length reaches `0x3D`, thirty words. Finding no buffer free, `0x093E8`, it adds
 *   one to `0x1CC`'s low nibble, up to 15, and sets `0x0C3`, so the next word is dropped too. `0x1CC` is cleared by
 *   every command at `0x0C560`, so a session's first report carries sequence 0. The arm at `0x154DC` hands the
 *   endpoint any buffer with status 1 while the state is 5, and `0x1552E` writes the payload length into the
 *   report's last byte.
 * * **The words.** Timer3 is set at `0x1A024` to `0xAC`, the instruction clock over four, and is `CCP2`'s capture
 *   clock: the code at `0x09086` subtracts the capture register from `TMR3` directly. The first flash after the
 *   remote entered USB mode is measured edge by edge in the interrupt at `0x09400` while `0x0C6` is clear, and at
 *   its end, `0x091C2`, three words go out: the second edge less the first, the last edge less the first, and the
 *   count of edges after the first, or `0x0CB` twice and 1 where that count is 0; then `0x0C6` is set, and only
 *   `0x090F4`, run as USB mode is entered, clears it. Every later flash pushes, as it starts, the 24 bit time since
 *   the start of the flash before, `0x09122` to `0x09170`, and as it ends, `0x09242`, its last edge less its first.
 *   A time's bits above sixteen are spelt at `0x09010` and `0x09138` as `0x8000`, `0x0000`, `0x8000`, `0x0000`
 *   per 65536, and `0x09010` also runs on every pass while no flash is under way, so the quiet after a code is
 *   sent as such pieces and its last part is never sent.
 * * **The end of a flash.** The start up calls `0x090C2`, which reads a byte at `0x01F480` through `0x1945A`, takes
 *   15 where it reads `0xFF`, and keeps four times it in `0x0CB`; a flash ends once the time since its last edge
 *   passes `0x0CB` microseconds, compared at `0x0905E` and in the interrupt at `0x09486`. So with the byte unset a
 *   carrier slower than one cycle in 60 microseconds has no flash longer than a cycle, which is
 *   `LONGEST_PERIOD_US`. What memory `0x01F480` names is not read.
 *
 * Logitech's client reads the same words with two differences: it takes the first flash as the span less one
 * cycle, and it subtracts the flash before from every word that opens a flash, pieces included. The test of a
 * long pause below computes its reading beside ours as the control.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { HarmonyRemote, TransportError } from '../../src/index.ts';
import {
  CALIBRATION_TOLERANCE,
  LEARN_REPORT,
  LearnError,
  captureOfReports,
  decodeLearnReport,
  isLearnStopAnswer,
  runLearnSession,
} from '../../src/learn.ts';
import type { LearnReport } from '../../src/learn.ts';
import { LEARN_UNITS, LearnRunRefused, learnOneCode } from '../../src/learnrun.ts';
import {
  IDENTITY_OFFSET,
  encodeVersionBlock,
  guardMutations,
  nextFlashSequence,
  nibbleForPayloadLength,
  payloadLengthForNibble,
} from '../../src/internal.ts';
import { startCaptureRequest, stopCaptureRequest } from '../../src/writes.ts';
import type { Transport } from '../../src/transport.ts';

// ---------------------------------------------------------------------------------------------------
// A word stream as the 0.2 firmware sends it, and the reports that carry it
// ---------------------------------------------------------------------------------------------------

const PIECE = 0x8000;

/** A time as the firmware spells it in the place that opens a flash: a quad of pieces per 65536, then the rest. */
function spelt(us: number): number[] {

  const out: number[] = [];

  for (let left = Math.floor(us / 65536); left > 0; left -= 1) out.push(PIECE, 0, PIECE, 0);

  out.push(us % 65536);

  return out;

}

/**
 * The words of one session that heard `durations`, flash and pause in turn from a flash, with a carrier cycle of
 * `firstCycle` over `edges` edges, and `quietUs` of quiet after the last flash before the stop.
 */
function streamOf(
  firstCycle: number,
  edges: number,
  durations: readonly number[],
  quietUs: number,
): number[] {

  const words = [firstCycle, durations[0] as number, edges];

  for (let at = 1; at + 1 < durations.length; at += 2) {
    const before = durations[at - 1] as number;
    words.push(...spelt(before + (durations[at] as number)), durations[at + 1] as number);
  }

  // The quiet: only whole turns of the timer are ever sent, as pieces.
  const last = durations[durations.length - 1] as number;

  for (let turns = Math.floor((last + quietUs) / 65536); turns > 0; turns -= 1) words.push(PIECE, 0, PIECE, 0);

  return words;

}

/** One learn report: `0x90`, the sequence and missed nibbles, the words, and the length in the last byte. */
function learnReport(
  sequence: number,
  words: readonly number[],
  missed = 0,
): Uint8Array {

  const report = new Uint8Array(64);
  report[0] = LEARN_REPORT;
  report[1] = ((sequence & 0x0f) << 4) | missed;
  words.forEach((word, at) => {
    report[2 + 2 * at] = word >> 8;
    report[3 + 2 * at] = word & 0xff;
  });
  report[63] = 2 + 2 * words.length;

  return report;

}

/** `words` in reports of the sizes given in turn, the last size repeated, at most thirty words each. */
function reportsOf(words: readonly number[], sizes: readonly number[] = [30]): Uint8Array[] {

  const out: Uint8Array[] = [];
  let at = 0;

  while (at < words.length) {
    const size = Math.min(30, sizes[Math.min(out.length, sizes.length - 1)] as number);
    out.push(learnReport(out.length, words.slice(at, at + size)));
    at += size;
  }

  return out;

}

const decoded = (reports: readonly Uint8Array[]): LearnReport[] => reports.map(decodeLearnReport);

// An NEC frame of address 0x04 and command 0x08 at 38 kHz, a flash of 9000 and a pause of 4500, then 32 bits.
const NEC: number[] = [9000, 4500];

for (const byte of [0x04, 0xfb, 0x08, 0xf7]) {
  for (let bit = 0; bit < 8; bit += 1) NEC.push(560, (byte >> bit) & 1 ? 1690 : 560);
}

NEC.push(560);

// One carrier cycle of 26 microseconds read first, and the span of the first flash over 342 edges: 38 kHz.
const FIRST_CYCLE = 26;
const EDGES = 342;

// ---------------------------------------------------------------------------------------------------
// The report and the capture
// ---------------------------------------------------------------------------------------------------

test('a learn report is read by the length in its last byte, its words high byte first', () => {

  const report = learnReport(3, [0x001a, 0x2328, 0x0156], 2);
  const read = decodeLearnReport(report);

  assert.deepEqual(read, {
    sequence: 3,
    missed: 2,
    words: [26, 9000, 342],
  });

  // The first byte's length nibble is zero on every learn report, so a reader that took the length from it, as
  // every other reply's, would read no words at all.
  assert.equal(report[0]! & 0x0f, 0);
  assert.equal(payloadLengthForNibble(report[0]! & 0x0f), 0);

});

test('a report that is not a learn report, or whose last byte no report can hold, is refused', () => {

  const ack = new Uint8Array(64);
  ack.set([0xf0, 0x70]);

  assert.throws(() => decodeLearnReport(ack), LearnError);
  assert.equal(isLearnStopAnswer(ack), true);

  const odd = learnReport(0, [1, 2]);
  odd[63] = 7;
  assert.throws(() => decodeLearnReport(odd), /no report holds/);

  const long = learnReport(0, [1, 2]);
  long[63] = 64;
  assert.throws(() => decodeLearnReport(long), /no report holds/);

});

test('a pressed code comes back as the carrier and every flash and pause it was sent with', () => {

  const words = streamOf(FIRST_CYCLE, EDGES, NEC, 200_000);
  // Reports of any size: the remote hands over a buffer as soon as it holds anything and the endpoint is free.
  const capture = captureOfReports(decoded(reportsOf(words, [3, 1, 30, 7])));

  assert.deepEqual(capture.durations, NEC);
  assert.equal(capture.edges, EDGES);
  assert.equal(capture.periodUs, (9000 - 26) / 341);
  assert.equal(capture.carrierHz, 37999);
  // Three turns of the timer were sent as pieces after the last flash; the part of the fourth was never sent.
  assert.equal(capture.quietAfterUs, 3 * 65536 - 560);
  assert.equal(capture.cutInAFlash, false);

});

test('a pause past sixteen bits is the sum of its pieces less the flash before, taken off once', () => {

  // A flash, a pause of 100 milliseconds, a flash: the second flash opens with one quad of pieces and the rest.
  const durations = [9000, 100_000, 560];
  const words = streamOf(FIRST_CYCLE, EDGES, durations, 0);

  assert.deepEqual(words.slice(3), [PIECE, 0, PIECE, 0, (9000 + 100_000) % 65536, 560]);
  assert.deepEqual(captureOfReports(decoded(reportsOf(words))).durations, durations);

  // The control: Logitech's client takes the flash before off every non zero word in that place, so the same
  // words give it a pause short by that flash once for each piece.
  let client = 0;

  for (const word of [PIECE, PIECE, (9000 + 100_000) % 65536]) client += word - 9000;

  assert.equal(client, 100_000 - 2 * 9000);

});

test('a session stopped while a flash was under way keeps what came before and says so', () => {

  const words = [...streamOf(FIRST_CYCLE, EDGES, [9000, 4500, 560], 0), 9000 + 4500 + 560 + 40_000];
  const capture = captureOfReports(decoded(reportsOf(words)));

  assert.deepEqual(capture.durations, [9000, 4500, 560]);
  assert.equal(capture.cutInAFlash, true);
  assert.equal(capture.quietAfterUs, 0);

});

test('a stream that does not open on the carrier\'s three words is refused, with what to do about it', () => {

  // A second session in one stay on the cable: the carrier's words were spent on the first infrared heard, so the
  // stream opens on a flash's two words, the time since the flash before and its length.
  const later = streamOf(FIRST_CYCLE, EDGES, NEC, 0).slice(3);

  assert.throws(() => captureOfReports(decoded(reportsOf([4000, ...later]))), /does not open on the carrier/);
  assert.throws(() => captureOfReports(decoded(reportsOf(later))), /Take the remote off the cable/);

  // The tolerance is a share of the cycle the whole flash gives, 26.3 here: a first cycle of 32 is inside a quarter
  // of it and believed, one of 36 is not.
  assert.equal(CALIBRATION_TOLERANCE, 0.25);
  assert.doesNotThrow(() => captureOfReports(decoded(reportsOf([32, 9000, 342]))));
  assert.throws(() => captureOfReports(decoded(reportsOf([36, 9000, 342]))), /does not open on the carrier/);

});

test('a first flash of a single edge measures no carrier and is refused', () => {

  // The firmware's spelling of it: its threshold twice and then 1.
  assert.throws(() => captureOfReports(decoded(reportsOf([60, 60, 1, 4000, 560]))), /single edge/);

});

test('a missing report or missing words refuse the capture rather than shift what follows', () => {

  const reports = reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0), [10]);

  assert.throws(() => captureOfReports(decoded([reports[0]!, reports[2]!])), /a report is missing/);

  const missed = Uint8Array.from(reports[1]!);
  missed[1] = (missed[1]! & 0xf0) | 1;

  assert.throws(() => captureOfReports(decoded([reports[0]!, missed, ...reports.slice(2)])), /words are missing/);
  assert.throws(() => captureOfReports([]), /nothing was heard/);

});

// ---------------------------------------------------------------------------------------------------
// The session, against a fake learner
// ---------------------------------------------------------------------------------------------------

const UNIT = new Uint8Array(64).fill(0xee, 0, 16);

for (let i = 16; i < 48; i += 1) UNIT[i] = (i * 7 + 1) & 0xff;

const OTHER_UNIT = Uint8Array.from(UNIT);
OTHER_UNIT[20] = UNIT[20]! ^ 0xff;

/**
 * A Harmony 650 on 0.2 as far as a learn goes: it answers the version and a read of its identity, and in a session
 * it behaves as the reading says, the reports at once on `0x70`, `0xF0 0x70` on `0x80`, and any other command
 * ending the session with no answer and not carried out. `log` records what it was sent, in words.
 */
function learner(options: {
  readonly heard?: readonly Uint8Array[];
  readonly skin?: number;
  readonly unit?: Uint8Array;
  readonly answersStop?: boolean;
} = {}) {

  const queue: Uint8Array[] = [];
  const log: string[] = [];
  const pageFF = new Uint8Array(0x10000).fill(0xff);
  pageFF.set(options.unit ?? UNIT, IDENTITY_OFFSET);
  let learning = false;

  const reply = (...bytes: number[]) => {
    const r = new Uint8Array(64);
    r.set(bytes);
    queue.push(r);
  };

  const stream = (from: number, count: number) => {
    let sequence: number | undefined;
    let at = 0;

    while (at < count) {
      const n = Math.min(62, count - at);
      sequence = sequence === undefined ? 1 : nextFlashSequence(sequence);
      reply(0x60 | nibbleForPayloadLength(n + 1), sequence, ...pageFF.subarray(from + at, from + at + n));
      at += n;
    }

    reply(0xf0, 0x50);
  };

  const transport: Transport = {
    async write(report) {
      const code = report[0]! & 0xf0;
      const payload = report.subarray(1, 1 + payloadLengthForNibble(report[0]! & 0x0f));

      if (learning) {
        learning = false;

        if (code === 0x80) {
          log.push('stop');
          if (options.answersStop ?? true) reply(0xf0, 0x70);
        } else {
          log.push(`0x${report[0]!.toString(16)} in a session, which ended it and was lost`);
        }

        return;
      }

      if (code === 0x10) {
        log.push('version');
        reply(0x28, ...encodeVersionBlock({ firmware: 0x02, architecture: 14, skin: options.skin ?? 72 }));
      } else if (code === 0x50) {
        log.push('read');
        stream(((payload[1]! << 8) | payload[2]!) & 0xffff, (payload[3]! << 8) | payload[4]!);
      } else if (code === 0x70) {
        log.push('start');
        learning = true;
        queue.push(...(options.heard ?? []));
      } else {
        log.push(`0x${report[0]!.toString(16)}, dropped`);
      }
    },
    async read() {
      return queue.shift();
    },
    async close() {},
  };

  return { transport, log };

}

const QUICK = {
  waitMs: 40,
  listenMs: 5,
  stopWaitMs: 40,
  pollMs: 1,
};

test('a session sends 0x70 and 0x80 and nothing else, and reads every report until the stop\'s answer', async () => {

  const heard = reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 70_000), [4]);
  const { transport, log } = learner({ heard });
  const sent: Uint8Array[] = [];
  const steps: string[] = [];

  const session = await runLearnSession({
    write: async (report) => {
      sent.push(report);
      await transport.write(report);
    },
    read: (ms) => transport.read(ms),
  }, { ...QUICK, onStep: (step) => steps.push(step) });

  assert.deepEqual(sent.map((r) => [...r]), [[...startCaptureRequest()], [...stopCaptureRequest()]]);
  assert.deepEqual([...sent[0]!.subarray(0, 2)], [0x70, 0x00]);
  assert.deepEqual([...sent[1]!.subarray(0, 2)], [0x80, 0x00]);
  assert.deepEqual(log, ['start', 'stop']);
  assert.deepEqual(steps, ['started', 'heard', 'stopping', 'stopped']);
  assert.equal(session.ending, 'heard');
  assert.equal(session.reports.length, heard.length);
  assert.equal(session.raw.length, heard.length + 1);
  assert.deepEqual(session.other, []);
  assert.deepEqual(captureOfReports(session.reports).durations, NEC);

});

test('a session in which nothing is heard is stopped, by the stop and by nothing else', async () => {

  const { transport, log } = learner();
  const session = await runLearnSession(transport, QUICK);

  assert.equal(session.ending, 'nothing heard');
  assert.deepEqual(log, ['start', 'stop']);

});

test('a report that will not decode still leaves the remote out of the session before the error is passed on', async () => {

  const broken = learnReport(0, [26, 9000, 342]);
  broken[63] = 9;
  const { transport, log } = learner({ heard: [broken] });

  await assert.rejects(() => runLearnSession(transport, QUICK), /no report holds/);
  assert.deepEqual(log, ['start', 'stop']);

});

test('an unanswered stop is reported and nothing more is sent', async () => {

  const { transport, log } = learner({ heard: reportsOf([26, 9000, 342]), answersStop: false });
  const session = await runLearnSession(transport, QUICK);

  assert.equal(session.ending, 'stop unanswered');
  assert.deepEqual(log, ['start', 'stop']);

});

// ---------------------------------------------------------------------------------------------------
// What reaches a remote: nothing but reads, while the rail is not applied
// ---------------------------------------------------------------------------------------------------

test('on the transport openHarmony returns, the start is refused and the remote is never in a session', async () => {

  const { transport, log } = learner({ heard: reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0)) });
  const remote = new HarmonyRemote(guardMutations(transport), { timeoutMs: 1, architecture: 14 });

  await assert.rejects(() => remote.learnCode({ permittedUnit: UNIT }, QUICK), TransportError);
  assert.deepEqual(log.filter((line) => line !== 'read'), ['version']);

});

test('learnCode checks the unit before it sends anything that is not a read', async () => {

  const { transport, log } = learner({ unit: OTHER_UNIT });
  const remote = new HarmonyRemote(transport, { timeoutMs: 1, architecture: 14 });

  await assert.rejects(() => remote.learnCode({ permittedUnit: UNIT }, QUICK), /not the unit/);
  assert.ok(!log.includes('start'));

});

test('a learn run refuses a unit the library does not name before it opens anything', async () => {

  let opened = 0;

  await assert.rejects(() => learnOneCode({
    unit: 'h600',
    permittedUnit: UNIT,
    open: async () => {
      opened += 1;
      return learner().transport;
    },
    commit: true,
    line: () => {},
  }), LearnRunRefused);
  assert.equal(opened, 0);
  assert.deepEqual(Object.keys(LEARN_UNITS), ['h650']);

});

test('a dry run reads the remote, says what a learn would send, and sends nothing that is not a read', async () => {

  const { transport, log } = learner();
  const lines: string[] = [];
  const result = await learnOneCode({
    unit: 'h650',
    permittedUnit: UNIT,
    open: async () => transport,
    commit: false,
    line: (text) => lines.push(text),
  });

  assert.deepEqual(log.filter((line) => line !== 'read'), ['version']);
  assert.equal(result.firmware, '0.2');
  assert.equal(result.session, undefined);
  assert.ok(lines.some((line) => line.startsWith('a learn sends 70')));
  assert.equal(lines[lines.length - 1], 'nothing sent: a dry run sends only reads');

});

test('a learn run refuses another model and another unit before the session', async () => {

  const run = (fake: ReturnType<typeof learner>) => learnOneCode({
    unit: 'h650',
    permittedUnit: UNIT,
    open: async () => fake.transport,
    commit: true,
    line: () => {},
  });

  const six = learner({ skin: 71 });
  await assert.rejects(() => run(six), /skin 71/);
  assert.ok(!six.log.includes('start'));

  const other = learner({ unit: OTHER_UNIT });
  await assert.rejects(() => run(other), LearnRunRefused);
  assert.ok(!other.log.includes('start'));

});

test('a committed run on a remote opened the ordinary way is refused at the start, and says so', async () => {

  const { transport, log } = learner({ heard: reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0)) });
  const result = await learnOneCode({
    unit: 'h650',
    permittedUnit: UNIT,
    open: async () => guardMutations(transport),
    commit: true,
    line: () => {},
    session: QUICK,
  });

  assert.match(result.refusal ?? '', /^the transport refused the start/);
  assert.equal(result.capture, undefined);
  assert.ok(!log.includes('start'));

});

test('a committed run against the fake learner comes back with the code it heard', async () => {

  const { transport, log } = learner({ heard: reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 70_000), [2, 9]) });
  const result = await learnOneCode({
    unit: 'h650',
    permittedUnit: UNIT,
    open: async () => transport,
    commit: true,
    line: () => {},
    session: QUICK,
  });

  assert.deepEqual(result.capture?.durations, NEC);
  assert.equal(result.capture?.carrierHz, 37999);
  assert.deepEqual(log.filter((line) => line !== 'read'), ['version', 'version', 'start', 'stop']);

});
