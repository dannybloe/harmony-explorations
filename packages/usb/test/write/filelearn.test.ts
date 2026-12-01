/**
 * Learning a code over the file protocol, the Harmony 300 and 350's: the dialect that says which bytes carry the
 * session, the sequence its first report carries, and the session `runLearnSession` runs with it, all against a fake
 * that answers as the firmware was read.
 *
 * **Nothing here has met a remote.** The open of `/ir/ir_cap` is not on `INERT_PATHS` and device control is not a
 * read, so the guard `openFileBasedRemote` puts in front of a remote refuses the session's first request; the last
 * test holds that.
 *
 * ## The reading the code leans on
 *
 * Read in the Harmony 350's application 1.4, the image Logitech's package carries and a Harmony 350 serves as
 * `/fw/normalmode`, at base `0x9000`, and in the Harmony 300's build of the same version, which is the same program
 * with its routines at the same addresses below `0x11356` and ten bytes lower above `0x11A90`,
 * `reference/architectures/harmony-300-350/firmware.md`. The addresses below are the Harmony 350's, with the 300's
 * beside them where they differ. Checked before the work started: the reference's learning section of the file
 * protocol and its source, Logitech's MyHarmony client (the learn template of skins 78 and 104 and its teach parser
 * and learn action), the command protocol's reading in `learn.test.ts`, and the firmware.
 *
 * * **The open starts nothing.** `/ir/ir_cap` is row 12 of the file table, the one stored as a stream; its open is an
 *   ordinary open, answered with the handle at offset 5.
 * * **The first read starts the session.** The read path takes a handle's first read at `0x0E8EC`, whose reply
 *   builder, `0x0ECE6`, writes the service and command, then the protocol's sequence byte `0x33B` at offset 2
 *   (`0x0ED38`) and the rest of the reply, and only then, at `0x0ED7C` to `0x0ED84`, calls `0x0F75C` if the
 *   handle's row, `0xF00`, is 12. That routine sets the file state `0x330` to 5, clears both report buffers' status
 *   and length at `0x600`, `0x601`, `0x642` and `0x643`, sets the toggle `0x684`, which are the variables the Harmony
 *   650's 0.2 start clears, and sets `0x33B` to its high nibble with the low nibble `0xF`. Back in the read path,
 *   `0x0E930` adds one to `0x33B`, puts `0x80` in its place past `0xBF`, and counts the read. So the first learn
 *   report carries the reply's high nibble plus one with a missed count of 0, `firstFileLearnSequence`. The byte is
 *   set from a request at `0x0CC5C` and `0x0D334`, as `0x80` with a byte of the request ORed in.
 * * **The session.** The main loop sets the mode `0x707` to 1 when the file state is 5, at `0x15F20` (300:
 *   `0x15F16`), and the mode's arm, `0x15FB0` (300: `0x15FA6`), drives `PORTC` bit 0 high and the four output pins
 *   a send switches, `PORTC` bit 1 and `PORTB` bits 0, 2 and 3, low; waits a hundred rounds of the timed wait; arms the
 *   capture, `0x181BC` (300: `0x181B2`); and steps it, `0x181D8` (300: `0x181CE`), until the file state is no longer
 *   5, the bus suspends, which also resets the file protocol's state at `0x0CB56`, or `PORTB` bit 1 reads low. Then
 *   it disarms, `0x18336` (300: `0x1832C`), sets the pins back and clears the mode at `0x16080` (300: `0x16076`).
 * * **The reports.** The capture from `0x180E0` (300: `0x180D6`) is the 0.2 capture at `0x09010` instruction for
 *   instruction with its data moved, other routines placed between its parts. Its appender opens a report with
 *   `0x90` and `0x33B` at `0x1845C` (300: `0x18452`) and then adds `0x10` to `0x33B`, and the missed count at
 *   `0x184B8` (300: `0x184AE`) adds one to the low nibble up to `0xF`: the 0.2 report, words high byte first and the
 *   length in the last byte.
 * * **The stop.** Device control's parameter chain, `0x0E988`, takes parameter 6 to `0x0E9BE`, which for row 12
 *   calls `0x0ECCC`: it writes `0xF0` and `0x70`, the command protocol's stop answer, and clears the file state, which
 *   ends the session's loop. Parameter 6 on any other row writes the read terminator `0xFE` instead, at `0x0ECBC`.
 *
 * **What Logitech's client agrees with**: its template opens `/ir/ir_cap` with `R`, reads the handle with a count of
 * 0, sends device control 6 with 6 and reads until `F070`, then closes; its learn action drops the first packet of
 * the first read, the read's reply, and its parser takes the first report's sequence as given, so it never needed to
 * know it, and refuses a report whose low nibble is not 0. The firmware gives a 0 there, as above.
 *
 * **Negative results**: the open's handler calls an empty routine, `0x0F788`, for row 12 and starts nothing; nothing
 * on the session's path writes the screen, the configuration or the settings. What a second read of the handle does
 * during a session depends on a count, `0xF0A`, not read for this row, so the dialect sends one read, as the client
 * does.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  FILE_CLOSE,
  FILE_DEVCTRL,
  FILE_OPEN,
  FILE_READ,
  FILE_SERVICE,
  guardFileProtocol,
  modeLetters,
  requestedPath,
} from '../../src/filepipe.ts';
import { LEARN_FILE_PATH, LEARN_FILE_STOP, fileLearnDialect, firstFileLearnSequence } from '../../src/filelearn.ts';
import { onTheFileLearnRoute } from '../../src/filepipe.ts';
import { fileLearnReports } from '../../src/rails.ts';
import { LearnError, captureOfReports, runLearnSession } from '../../src/learn.ts';
import type { LearnChannel } from '../../src/learn.ts';
import type { Transport } from '../../src/transport.ts';
import {
  EDGES,
  FIRST_CYCLE,
  NEC,
  QUICK,
  learnReport,
  streamOf,
} from '@freeharmony-sdk/testkit/fake-learner';

/** The handle the fake's open answers with. */
const HANDLE = 3;

/** The words of one press of the NEC frame, with a little quiet after it. */
const PRESSED = streamOf(FIRST_CYCLE, EDGES, NEC, 1_000);

/**
 * The firmware's sequence counter `0x33B` across the start, step by step as the reading has it: the read's reply
 * carries `reply`; the start keeps the high nibble and sets the low nibble to `0xF`; the read path adds one and puts
 * `0x80` in its place past `0xBF`. Written out apart from `firstFileLearnSequence`, which computes the same in one
 * expression, so that the two can be held against each other.
 */
function counterAfterStart(reply: number): number {

  const kept = (reply & 0xf0) | 0x0f;
  const added = (kept + 1) & 0xff;

  return added > 0xbf ? 0x80 : added;

}

/**
 * A Harmony 350 on 1.4 as far as a learn over the file protocol goes, answering as the reading says: an open of
 * `/ir/ir_cap` for reading answered with a handle; the first read of it answered with its reply and then, when
 * `words` are given, the learn reports a press brings, thirty words each; device control 6 on the handle answered
 * `0xF0 0x70`; and the close answered. Anything else is answered with the error marker.
 */
function fileLearner(options: {
  readonly replySequence?: number;
  readonly words?: readonly number[];
  readonly refuseOpen?: boolean;
} = {}) {

  const { replySequence = 0x80, words = PRESSED, refuseOpen = false } = options;

  const writes: Uint8Array[] = [];
  const queue: Uint8Array[] = [];
  let open = false;
  let reads = 0;
  let counter = replySequence;

  const reply = (command: number, sequence: number, ...rest: number[]): Uint8Array => {
    const report = new Uint8Array(64);
    report.set([FILE_SERVICE, command, sequence, ...rest]);
    return report;
  };

  const channel: LearnChannel = {
    async write(report: Uint8Array): Promise<void> {
      writes.push(Uint8Array.from(report));

      const command = report[1];
      const handle = report[5];

      if (command === FILE_OPEN && requestedPath(report) === LEARN_FILE_PATH && modeLetters(report).join() === 'R') {
        if (refuseOpen) {
          queue.push(reply(FILE_OPEN, 0xff, 0x01, 0x0b));
          return;
        }

        open = true;
        // Two parameters: the handle, a byte, then the size, a u32, at offsets 5 and 7.
        queue.push(reply(FILE_OPEN, replySequence, 2, 1, HANDLE, 4, 0, 0, 0, 0));
        return;
      }

      if (command === FILE_READ && open && handle === HANDLE && reads === 0) {
        reads += 1;
        queue.push(reply(FILE_READ, replySequence, 0));
        counter = counterAfterStart(replySequence);

        // The press: each report opened with the counter, which then moves on by 0x10.
        for (let at = 0; at < words.length; at += 30) {
          queue.push(learnReport(counter >> 4, words.slice(at, at + 30), counter & 0x0f));
          counter = (counter + 0x10) & 0xff;
        }

        return;
      }

      if (command === FILE_DEVCTRL && open && handle === HANDLE && report[7] === LEARN_FILE_STOP) {
        const answer = new Uint8Array(64);
        answer.set([0xf0, 0x70]);
        queue.push(answer);
        return;
      }

      if (command === FILE_CLOSE && open && handle === HANDLE) {
        open = false;
        queue.push(reply(FILE_CLOSE, replySequence, 0));
        return;
      }

      queue.push(reply(command ?? 0, 0xff));
    },
    async read(): Promise<Uint8Array | undefined> {
      return queue.shift();
    },
  };

  return { channel, writes };

}

test('the first report carries the read reply\'s high nibble plus one, 0x80 in its place past 0xbf, for every reply', () => {

  for (let reply = 0; reply < 0xff; reply += 1) {
    assert.equal(firstFileLearnSequence(reply), counterAfterStart(reply) >> 4, `a reply of ${reply.toString(16)}`);
    assert.equal(counterAfterStart(reply) & 0x0f, 0, 'the missed count starts at 0, as the client requires');
  }

  // The values a session meets: a reply of 0x80 starts the reports at 9, and the top of the band wraps to 8.
  assert.equal(firstFileLearnSequence(0x80), 9);
  assert.equal(firstFileLearnSequence(0x8f), 9);
  assert.equal(firstFileLearnSequence(0xb0), 8);
  assert.equal(firstFileLearnSequence(0xbf), 8);
  assert.equal(firstFileLearnSequence(0xf0), 0);

});

test('a file protocol session sends the open, one read, the device control and the close, and brings back the code pressed', async () => {

  const fake = fileLearner();
  const session = await runLearnSession(fake.channel, { ...QUICK, dialect: fileLearnDialect() });

  assert.equal(session.ending, 'heard');
  assert.deepEqual(session.other, [], 'the read\'s reply is the dialect\'s own and is not kept as unexpected');
  assert.equal(session.stopLearn, 'answered', 'the close was answered');

  // The four requests, in order, each read by the guard's own readers of a request.
  assert.deepEqual(fake.writes.map((report) => [report[0], report[1], report[3]]), [
    [FILE_SERVICE, FILE_OPEN, 2],
    [FILE_SERVICE, FILE_READ, 2],
    [FILE_SERVICE, FILE_DEVCTRL, 2],
    [FILE_SERVICE, FILE_CLOSE, 1],
  ]);
  assert.equal(requestedPath(fake.writes[0] as Uint8Array), '/ir/ir_cap');
  assert.deepEqual(modeLetters(fake.writes[0] as Uint8Array), ['R']);
  assert.deepEqual([...(fake.writes[1] as Uint8Array).subarray(4, 8)], [1, HANDLE, 1, 0], 'the handle, and no packets');
  assert.deepEqual([...(fake.writes[2] as Uint8Array).subarray(4, 8)], [1, HANDLE, 1, 6], 'the handle, and 6');
  assert.deepEqual([...(fake.writes[3] as Uint8Array).subarray(4, 6)], [1, HANDLE]);

  // The reports run on from 9, and the session says so; the capture is the press.
  assert.equal(session.firstSequence, 9);
  assert.equal(session.reports[0]?.sequence, 9);

  const capture = captureOfReports(session.reports, { firstSequence: session.firstSequence });

  assert.deepEqual(capture.durations, NEC);
  // The fake learner's carrier, as the command protocol's test reads the same stream.
  assert.equal(capture.carrierHz, 37999);

});

test('the same reports read as the command protocol\'s, from sequence 0, are refused as a report missing', async () => {

  const fake = fileLearner();
  const session = await runLearnSession(fake.channel, { ...QUICK, dialect: fileLearnDialect() });

  // The control: the option is what makes them a capture, not anything else about them.
  assert.throws(() => captureOfReports(session.reports), (error: unknown) =>
    error instanceof LearnError && /carries sequence 9 where 0 was due/.test(error.message));

});

test('a reply at the top of the protocol\'s band starts the reports at 8, and they wrap through 0 as any others do', async () => {

  // Thirteen reports' worth of words, so that the sequence passes 15 and wraps.
  const long = streamOf(FIRST_CYCLE, EDGES, [...NEC, 40_000, ...NEC, 40_000, ...NEC, 40_000, ...NEC], 1_000);
  const fake = fileLearner({ replySequence: 0xb7, words: long });
  const session = await runLearnSession(fake.channel, { ...QUICK, dialect: fileLearnDialect() });

  assert.equal(session.firstSequence, 8);
  // Every report the fake sent, thirty words each, and the last of them past 15 and round through 0.
  assert.equal(session.reports.length, Math.ceil(long.length / 30));
  assert.ok((session.reports.at(-1)?.sequence ?? 15) < 8, 'the sequence wrapped');
  assert.equal(captureOfReports(session.reports, { firstSequence: session.firstSequence }).durations.length,
    4 * NEC.length + 3);

});

test('an open refused ends the session there, the open the only request sent and nothing left to close', async () => {

  const fake = fileLearner({ refuseOpen: true });
  const session = await runLearnSession(fake.channel, { ...QUICK, dialect: fileLearnDialect() });

  assert.equal(session.ending, 'start unanswered');
  assert.equal(fake.writes.length, 1);
  assert.equal(session.firstSequence, undefined, 'no read, so no sequence');

});

test('a session in which nothing is heard is stopped by the device control and closed', async () => {

  const fake = fileLearner({ words: [] });
  const session = await runLearnSession(fake.channel, { ...QUICK, dialect: fileLearnDialect() });

  assert.equal(session.ending, 'nothing heard');
  assert.deepEqual(fake.writes.map((report) => report[1]), [FILE_OPEN, FILE_READ, FILE_DEVCTRL, FILE_CLOSE]);

});

test('a dialect asked for the handle before its open was answered refuses, rather than sending a request without one', () => {

  const dialect = fileLearnDialect();

  assert.throws(() => dialect.start(), LearnError);
  assert.throws(() => dialect.stop(), LearnError);

});

test('on the transport openFileBasedRemote returns, the open is refused and the remote is sent nothing', async () => {

  const sent: Uint8Array[] = [];
  const inner: Transport = {
    async write(report: Uint8Array): Promise<void> {
      sent.push(report);
    },
    async read(): Promise<Uint8Array | undefined> {
      return undefined;
    },
    async close(): Promise<void> {},
  };
  const guarded = guardFileProtocol(inner);
  const session = await runLearnSession(guarded, { ...QUICK, dialect: fileLearnDialect() });

  // The guard throws at the write, which a channel with no check of its own records as the ending.
  assert.equal(session.ending, 'disconnected');
  assert.equal(session.disconnect?.during, 'start learn');
  assert.match(session.disconnect?.message ?? '', /ir_cap/);
  assert.deepEqual(sent, []);

});

test('the rail\'s four reports are the dialect\'s, byte for byte, and the guard\'s route takes those and no others', () => {

  const dialect = fileLearnDialect();
  const open = dialect.enter?.request() as Uint8Array;
  const answer = new Uint8Array(64);
  answer.set([FILE_SERVICE, FILE_OPEN, 0x80, 2, 1, HANDLE]);
  dialect.enter?.answers(answer);

  const sent = [open, dialect.start(), dialect.stop(), dialect.leave?.request() as Uint8Array];

  assert.deepEqual(sent.map((report) => [...report]), fileLearnReports(HANDLE));
  assert.ok(sent.every(onTheFileLearnRoute));

  // The controls: another path, another mode, a read asking for packets, another device control parameter.
  const other = (at: number, byte: number, from: Uint8Array): Uint8Array => {
    const copy = Uint8Array.from(from);
    copy[at] = byte;
    return copy;
  };
  assert.equal(onTheFileLearnRoute(other(9, 0x78, open)), false, 'another path');
  assert.equal(onTheFileLearnRoute(other(17, 0x57, open)), false, 'mode W');
  assert.equal(onTheFileLearnRoute(other(7, 32, sent[1] as Uint8Array)), false, 'a read of 32 packets');
  assert.equal(onTheFileLearnRoute(other(7, 0x66, sent[2] as Uint8Array)), false, 'device control 0x66');

});
