/**
 * Learning a code over the file protocol, the Harmony 300 and 350's: the dialect that says which bytes carry the
 * session, the sequence its first report carries, and the session `runLearnSession` runs with it, all against a fake
 * that answers as the firmware was read.
 *
 * **Nothing here has met a remote.** The open of `/ir/ir_cap` is not on `INERT_PATHS` and device control is not a
 * read, so the guard `openFileBasedRemote` puts in front of a remote refuses the session's first request; a test
 * below holds that.
 *
 * **The learn run on a Harmony 300 or 350**, `learnOneCode` and `learnAgreedCode` on a unit whose protocol is the file
 * protocol, `LEARN_UNITS`, is held here in the shipped state, where the rail refuses the session's open: the unit
 * judged by its identity file and `/sys/guid` before anything but a read is sent, a dry run that reads and sends
 * nothing else, and the start refused by `assertFileLearnAllowed`. The run that comes back with a code from two
 * presses that agree, through the guard `openFileBasedRemote` puts in front of a remote, needs both switches and is
 * `learnrail.test.ts`'s, in a process of its own.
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
import { LEARN_UNITS, LearnRunRefused, learnAgreedCode, learnOneCode } from '../../src/learnrun.ts';
import { FILE_FAMILY_UNITS } from '../../src/filewrite.ts';
import type { Transport } from '../../src/transport.ts';
// The fake file learner and the counter it runs the reports' sequence on are the test kit's, since the learn run's own
// tests drive the same fake, in this process and in one with the switches set.
import {
  EDGES,
  FILE_LEARN_HANDLE,
  FIRST_CYCLE,
  NEC,
  OTHER_UNIT,
  QUICK,
  UNIT,
  counterAfterStart,
  fileLearnSysinfo,
  fileLearner,
  streamOf,
} from '@freeharmony-sdk/testkit/fake-learner';

/** The handle the fake's open answers with. */
const HANDLE = FILE_LEARN_HANDLE;

/** The words of one press of the NEC frame, with a little quiet after it. */
const PRESSED = streamOf(FIRST_CYCLE, EDGES, NEC, 1_000);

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

  const fake = fileLearner({ heard: PRESSED });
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

test('the same reports held to the command protocol\'s sequence 0 are refused as a report missing, and read from their own first make the code', async () => {

  const fake = fileLearner({ heard: PRESSED });
  const session = await runLearnSession(fake.channel, { ...QUICK, dialect: fileLearnDialect() });

  // The control: the sequence held to is what refuses them, not anything else about them.
  assert.throws(() => captureOfReports(session.reports, { firstSequence: 0 }), (error: unknown) =>
    error instanceof LearnError && /carries sequence 9 where 0 was due/.test(error.message));

  // And as a learn reads them, from the first report's own sequence, as Logitech's client does: the 9 the dialect
  // worked out from the read's reply is the 9 the remote put on its first report.
  assert.equal(session.reports[0]?.sequence, session.firstSequence);
  assert.deepEqual(captureOfReports(session.reports).durations, NEC);

});

test('a reply at the top of the protocol\'s band starts the reports at 8, and they wrap through 0 as any others do', async () => {

  // Thirteen reports' worth of words, so that the sequence passes 15 and wraps.
  const long = streamOf(FIRST_CYCLE, EDGES, [...NEC, 40_000, ...NEC, 40_000, ...NEC, 40_000, ...NEC], 1_000);
  const fake = fileLearner({ replySequence: 0xb7, heard: long });
  const session = await runLearnSession(fake.channel, { ...QUICK, dialect: fileLearnDialect() });

  assert.equal(session.firstSequence, 8);
  // Every report the fake sent, thirty words each, and the last of them past 15 and round through 0.
  assert.equal(session.reports.length, Math.ceil(long.length / 30));
  assert.ok((session.reports.at(-1)?.sequence ?? 15) < 8, 'the sequence wrapped');
  assert.equal(captureOfReports(session.reports, { firstSequence: session.firstSequence }).durations.length,
    4 * NEC.length + 3);

});

test('an open refused ends the session there, the open the only request sent and nothing left to close', async () => {

  const fake = fileLearner({ heard: PRESSED, refuseOpen: true });
  const session = await runLearnSession(fake.channel, { ...QUICK, dialect: fileLearnDialect() });

  assert.equal(session.ending, 'start unanswered');
  assert.equal(fake.writes.length, 1);
  assert.equal(session.firstSequence, undefined, 'no read, so no sequence');

});

test('a session in which nothing is heard is stopped by the device control and closed', async () => {

  const fake = fileLearner({ heard: [] });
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

// ---------------------------------------------------------------------------------------------------
// The learn run on a Harmony 300 or 350, in the shipped state
// ---------------------------------------------------------------------------------------------------

/** What the fake was asked before a session: the identity file and `/sys/guid`, each pinged, opened, read and closed. */
const JUDGED = [
  'ping',
  'open /sys/sysinfo',
  'read /sys/sysinfo',
  'close /sys/sysinfo',
  'ping',
  'open /sys/guid',
  'read /sys/guid',
  'close /sys/guid',
];

test('the Harmony 300 and 350 are learn units over the file protocol, with the skin their identity file states and the file write holds', () => {

  assert.deepEqual(LEARN_UNITS['h300'], {
    model: 'Harmony 300',
    skin: 79,
    architecture: 16,
    protocol: 'file',
  });
  assert.deepEqual(LEARN_UNITS['h350'], {
    model: 'Harmony 350',
    skin: 104,
    architecture: 16,
    protocol: 'file',
  });

  // The file write's list of the same two units is the other reading of the same skins, so the two cannot drift apart.
  for (const label of ['h300', 'h350']) {
    const unit = LEARN_UNITS[label];
    assert.deepEqual({ model: unit?.model, skin: unit?.skin }, FILE_FAMILY_UNITS[label], label);
  }

  // And every other learn unit speaks the command protocol.
  assert.deepEqual(
    Object.entries(LEARN_UNITS)
      .filter(([, unit]) => unit.protocol === 'command')
      .map(([label]) => label),
    ['h650', 'h600', 'h700', 'h665', 'one_spare'],
  );

});

test('a dry run on a Harmony 300 reads its identity file and /sys/guid and sends nothing else', async () => {

  const fake = fileLearner({ heard: PRESSED });
  const lines: string[] = [];
  const result = await learnOneCode({
    unit: 'h300',
    permittedUnit: UNIT,
    open: async () => fake.transport,
    commit: false,
    line: (text) => lines.push(text),
  });

  assert.equal(result.outcome.result, 'dry-run');
  assert.equal(result.firmware, '1.4.0');
  assert.equal(result.skin, 79);
  assert.equal(result.session, undefined);
  assert.deepEqual(fake.log, JUDGED);
  // Every report sent was a ping, an open for reading, a read or a close: nothing that writes, and no device control.
  assert.ok(fake.writes.every((report) => [0x00, FILE_OPEN, FILE_READ, FILE_CLOSE].includes(report[1] as number)));
  assert.ok(lines.some((line) => line.startsWith('a learn opens /ir/ir_cap for reading')));
  assert.ok(lines.includes('the opening ping was answered at the first try'));
  assert.equal(lines.at(-1), 'nothing sent: a dry run sends only reads');

});

test('a learn on a Harmony 300 whose USB layer has just started says in its journal that the opening ping was resent', async () => {

  // The remote drops the first report after its USB layer starts, `reference/usb-protocol/transport.md`; this one drops
  // the first report written to it and passes every later one to the pretend remote behind.
  const fake = fileLearner({ heard: PRESSED });
  let dropped = false;
  const justStarted: Transport = {
    read: (timeoutMs: number) => fake.transport.read(timeoutMs),
    close: () => fake.transport.close(),
    write: async (report: Uint8Array): Promise<void> => {

      if (!dropped) {
        dropped = true;

        return;
      }

      await fake.transport.write(report);

    },
  };
  const lines: string[] = [];

  const result = await learnOneCode({
    unit: 'h300',
    permittedUnit: UNIT,
    open: async () => justStarted,
    commit: false,
    line: (text) => lines.push(text),
  });

  assert.equal(result.outcome.result, 'dry-run');
  assert.ok(lines.includes('the first opening ping met silence and the second was answered'));
  assert.ok(!lines.includes('the opening ping was answered at the first try'));

});

test('a Harmony 300 whose /sys/guid is not the recorded unit is refused before the open of /ir/ir_cap', async () => {

  for (const learn of [learnOneCode, learnAgreedCode]) {
    const fake = fileLearner({ heard: PRESSED, guid: OTHER_UNIT });
    const outcomes: string[] = [];

    await assert.rejects(() => learn({
      unit: 'h300',
      permittedUnit: UNIT,
      open: async () => fake.transport,
      commit: true,
      line: () => {},
      session: QUICK,
      onEvent: (event: { kind: string; outcome?: { result: string } }) => {
        if (event.kind === 'outcome') outcomes.push(event.outcome?.result ?? '');
      },
    }), (error: unknown) => error instanceof LearnRunRefused && /not the unit/.test(error.message));

    assert.deepEqual(fake.log, JUDGED, 'the two reads, and nothing after them');
    assert.deepEqual(outcomes, ['refused']);
  }

});

test('a Harmony 350 is refused as an h300, by the skin its identity file states, before anything but a read', async () => {

  const fake = fileLearner({ heard: PRESSED, sysinfo: fileLearnSysinfo({ skin: 0x68 }) });

  await assert.rejects(() => learnOneCode({
    unit: 'h300',
    permittedUnit: UNIT,
    open: async () => fake.transport,
    commit: true,
    line: () => {},
  }), /the remote states skin 104, and h300 is a Harmony 300, skin 79/);
  assert.ok(!fake.log.includes('open /ir/ir_cap'));

  // The same remote as the h350 it is passes the judgement, in a dry run.
  const same = fileLearner({ heard: PRESSED, sysinfo: fileLearnSysinfo({ skin: 0x68 }) });
  const result = await learnOneCode({
    unit: 'h350',
    permittedUnit: UNIT,
    open: async () => same.transport,
    commit: false,
    line: () => {},
  });

  assert.equal(result.outcome.result, 'dry-run');

});

test('a committed learn on a Harmony 300 in the shipped state is refused by the file learn rail at the open, and nothing but reads reaches it', async () => {

  const fake = fileLearner({ heard: PRESSED });
  const result = await learnOneCode({
    unit: 'h300',
    permittedUnit: UNIT,
    open: async () => guardFileProtocol(fake.transport),
    commit: true,
    line: () => {},
    session: QUICK,
  });

  assert.equal(result.outcome.result, 'refused');
  assert.match(result.refusal ?? '', /^the learn rail refused the start, so the remote never entered a session: writing is disabled/);
  assert.deepEqual(fake.log, JUDGED);

});

test('the control: the file learner\'s remote learned through the command protocol is never read, judged or learned', async () => {

  // The same fake behind a command protocol unit's run: the version request is not the file protocol, so it is
  // refused, and the run ends before any session. What makes a Harmony 300 learn is the unit's protocol, not the fake.
  const fake = fileLearner({ heard: PRESSED });

  await assert.rejects(() => learnOneCode({
    unit: 'h650',
    permittedUnit: UNIT,
    open: async () => fake.transport,
    commit: true,
    line: () => {},
    session: QUICK,
  }));
  assert.ok(!fake.log.includes('open /ir/ir_cap'));
  assert.ok(!fake.log.includes('start'));

});
