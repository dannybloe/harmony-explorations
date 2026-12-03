/**
 * Learning a code on a Harmony Touch, as Logitech's client drives it: the dialect `touchLearnDialect` that
 * `runLearnSession` runs, against a fake that answers as the reference and the client state a Touch answers, with a
 * control that fails when the fake answers as a Harmony 300 does.
 *
 * **Nothing here has met a remote.** The rail of a Touch's learn is `assertTouchLearnAllowed`, behind both learn
 * switches; in the shipped state it refuses the open, which a test below holds, and the runs with the switches set are
 * `learnrail.test.ts`'s, in a process of their own. The sessions here run on the fake's own channel.
 *
 * ## What the code follows, stated by Logitech, in their client
 *
 * The plan is to put a Touch only in the states Logitech's client puts it in, so the dialect sends what the client
 * sends, in its order, with its waits and its handling of silence and of a person cancelling, and nothing the client
 * does not. Read in MyHarmony, decompiled, which is decision 2's client: the learn template for skin 99, which names
 * architecture 18, and the code that runs a template's commands, the operation task's loop, a command's next action,
 * the learn action that parses the packets, and the language commands the learn screen sends. Search terms for
 * whoever holds the same files: `learnir`, `LearnIrAction`, `GetNextAction`, `CancelLearnLanguage`.
 *
 * * **The four requests are the Harmony 300 and 350's, byte for byte**: open `/ir/ir_cap` with `R`, read the handle
 *   with no packets, device control 6 with 6, close. The skin 99 template differs from the skin 78 and 104 ones only in
 *   the model it names. So `fileLearnReports`, the rail's bytes for the 300 and 350, are the Touch's too.
 * * **The open is waited for forty seconds** and checked: the service, the open command, a sequence byte that is not
 *   the error marker, and a size of four zero bytes from offset 7.
 * * **The read is waited for 10,000,000 milliseconds** and takes eleven packets; its first is checked as the read's
 *   reply, the service, the read command and no error marker, and the learn action drops it, so ten learn reports
 *   follow. The action takes the first report's sequence as given and pauses a second before the next command.
 * * **The device control is waited for thirty seconds**, reading packets until `F0 70`, which the same action parses,
 *   so reports past the ten come there.
 * * **The close is waited for thirty seconds** and checked as the open is, without the size.
 * * **A command that times out or fails its check ends the learn**: the task's loop sends nothing after it. There is
 *   no retry anywhere on the path.
 * * **A person cancelling** sends the device control and the close after it, the cancel's own commands.
 *
 * And from the firmware, read before and already in `reference/architectures/harmony-touch/api/names.md`: the program
 * sends the code with the first report numbered 0 and pads with reports of no words to sequence 10. That is where the
 * Touch differs from the Harmony 300 and 350, whose first report carries the read reply's high nibble plus one, 9 for
 * a reply of `0x80`; `filelearn.test.ts` holds that, and the control below holds that the two are not interchangeable.
 *
 * **Negative results**: the client sends no ping, no identity read and nothing on the request channel around a learn;
 * its waits are the only timing it imposes; and nothing in it reads what the remote shows during the learn.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  FILE_CLOSE,
  FILE_DEVCTRL,
  FILE_OPEN,
  FILE_READ,
} from '../../src/filepipe.ts';
import {
  TOUCH_LEARN_WAITS,
  fileLearnDialect,
  readTouchLearnFacts,
  runTouchLearnSession,
  touchLearnDialect,
} from '../../src/filelearn.ts';
import { guardFileProtocol } from '../../src/filepipe.ts';
import { RailError } from '../../src/index.ts';
import { touchUnitIdentity } from '../../src/rails.ts';
import { fileLearnReports } from '../../src/rails.ts';
import { LearnError, captureOfReports, runLearnSession } from '../../src/learn.ts';
import type { Transport } from '../../src/transport.ts';
import {
  EDGES,
  FILE_LEARN_HANDLE,
  FIRST_CYCLE,
  NEC,
  QUICK,
  TOUCH_SERIAL,
  fileLearner,
  streamOf,
  touchReportsOf,
} from '@freeharmony-sdk/testkit/fake-learner';

/** The words of one press of the NEC frame, with a little quiet after it. */
const PRESSED = streamOf(FIRST_CYCLE, EDGES, NEC, 1_000);

/** The command byte of every report the fake was sent, in order. */
const commands = (writes: readonly Uint8Array[]): number[] => writes.map((report) => report[1] as number);

test('the Touch\'s four requests are the rail\'s for the Harmony 300 and 350, byte for byte', () => {

  const dialect = touchLearnDialect();
  const open = dialect.enter.request();
  const answer = new Uint8Array(64);

  answer.set([0xff, FILE_OPEN, 0x80, 2, 1, FILE_LEARN_HANDLE, 4, 0, 0, 0, 0]);
  assert.ok(dialect.enter.answers(answer));

  const sent = [
    open,
    dialect.start(),
    dialect.stop(),
    dialect.leave.request(),
  ];

  assert.deepEqual(sent.map((report) => [...report]), fileLearnReports(FILE_LEARN_HANDLE));

});

test('a press on a Touch is heard from sequence 0 and its capture is the code pressed', async () => {

  const fake = fileLearner({ touch: true, heard: PRESSED });
  const session = await runLearnSession(fake.channel, { ...QUICK, dialect: touchLearnDialect() });

  assert.equal(session.ending, 'heard');
  assert.equal(session.abandoned, undefined);
  assert.deepEqual(commands(fake.writes), [FILE_OPEN, FILE_READ, FILE_DEVCTRL, FILE_CLOSE]);
  assert.deepEqual(session.other, [], 'the read\'s reply is the dialect\'s own');
  assert.equal(session.stopLearn, 'answered');

  // Every report the fake sent, the padding to sequence 10 among them, and the first numbered 0.
  assert.equal(session.firstSequence, 0);
  assert.deepEqual(session.reports.map((report) => report.sequence), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

  const capture = captureOfReports(session.reports, { firstSequence: session.firstSequence });

  assert.deepEqual(capture.durations, NEC);
  assert.equal(capture.carrierHz, 37999);

});

test('the reports are numbered from 0 whatever sequence the read\'s reply carries', async () => {

  for (const replySequence of [0x80, 0x8f, 0xb7]) {
    const fake = fileLearner({ touch: true, heard: PRESSED, replySequence });
    const session = await runLearnSession(fake.channel, { ...QUICK, dialect: touchLearnDialect() });

    assert.equal(session.firstSequence, 0, `a reply of ${replySequence.toString(16)}`);
    assert.deepEqual(captureOfReports(session.reports, { firstSequence: 0 }).durations, NEC);
  }

});

test('the control: a remote answering as a Harmony 300 does is refused by the Touch\'s dialect, and the Touch by the 300\'s', async () => {

  // The 300 numbers its reports on from the read's reply, 9 for 0x80.
  const as300 = fileLearner({ heard: PRESSED });
  const read300 = await runLearnSession(as300.channel, { ...QUICK, dialect: touchLearnDialect() });

  assert.throws(
    () => captureOfReports(read300.reports, { firstSequence: read300.firstSequence }),
    (error: unknown) => error instanceof LearnError && /carries sequence 9 where 0 was due/.test(error.message),
  );

  // And the other way round: the Touch's reports read by the 300's dialect, which expects 9.
  const asTouch = fileLearner({ touch: true, heard: PRESSED });
  const readTouch = await runLearnSession(asTouch.channel, { ...QUICK, dialect: fileLearnDialect() });

  assert.throws(
    () => captureOfReports(readTouch.reports, { firstSequence: readTouch.firstSequence }),
    (error: unknown) => error instanceof LearnError && /carries sequence 0 where 9 was due/.test(error.message),
  );

});

/**
 * The fake's channel with its learn reports spread out, `gap` empty readings before each, and those from sequence
 * `dropFrom` on never delivered; and a clock that moves one step a reading, so the session's waits are counted in
 * readings and the test does not depend on how fast it runs.
 */
function spreadOut(fake: ReturnType<typeof fileLearner>, gap: number, dropFrom = 16) {

  let pending = 0;
  let clock = 0;
  const transport: Transport = {
    write: (report: Uint8Array) => fake.transport.write(report),
    close: () => fake.transport.close(),
    read: async (timeoutMs: number): Promise<Uint8Array | undefined> => {

      if (pending > 0) {
        pending -= 1;
        return undefined;
      }

      for (;;) {
        const report = await fake.transport.read(timeoutMs);

        if (report === undefined || report[0] !== 0x90) return report;

        if ((report[1] as number) >> 4 >= dropFrom) continue;

        pending = gap;

        return report;
      }

    },
  };

  return {
    transport,
    now: () => {
      clock += 1;
      return clock;
    },
  };

}

test('the stop waits for the ten reports of the read, as the client\'s read takes them', async () => {

  const run = async (readsReports: number): Promise<number> => {
    const fake = fileLearner({ touch: true, heard: PRESSED });
    const spread = spreadOut(fake, 20);
    let read = 0;
    let atStop = -1;

    await runLearnSession(spread.transport, {
      ...QUICK,
      waitMs: 100_000,
      listenMs: 5,
      pollMs: 0,
      now: spread.now,
      dialect: { ...touchLearnDialect(), readsReports },
      onReport: (report: Uint8Array) => {
        if (report[0] === 0x90) read += 1;
      },
      onStep: (step: string) => {
        if (step === 'stopping') atStop = read;
      },
    });

    return atStop;
  };

  // Twenty empty readings between reports and a listening of five: the stop comes after the tenth and before the
  // eleventh.
  assert.equal(await run(10), 10, 'the Touch\'s dialect stops after the tenth report');

  // The control: waiting for the first report alone, the stop goes while the read's reports are still coming.
  assert.equal(await run(1), 1, 'a dialect that waits for one report stops after the first');

});

test('fewer than ten reports by the end of the wait is a wait run out: nothing more is sent', async () => {

  const fake = fileLearner({ touch: true, heard: PRESSED });
  const short = spreadOut(fake, 0, 5);
  const session = await runLearnSession(short.transport, { ...QUICK, dialect: touchLearnDialect() });

  assert.equal(session.abandoned, 'waiting');
  assert.equal(session.ending, 'heard', 'what came is kept, as heard');
  assert.equal(session.reports.length, 5);
  assert.deepEqual(commands(fake.writes), [FILE_OPEN, FILE_READ]);

});

test('an open answered with a size other than 0 ends the learn there, the open the only request sent', async () => {

  const fake = fileLearner({ touch: true, heard: PRESSED, openSize: 1 });
  const session = await runLearnSession(fake.channel, { ...QUICK, dialect: touchLearnDialect() });

  assert.equal(session.ending, 'start unanswered');
  assert.deepEqual(commands(fake.writes), [FILE_OPEN]);

  // The control: the same open with a size of 0 goes on to the read.
  const zero = fileLearner({ touch: true, heard: PRESSED });
  await runLearnSession(zero.channel, { ...QUICK, dialect: touchLearnDialect() });

  assert.equal(zero.writes[1]?.[1], FILE_READ);

});

test('a read refused, or a learn report before the read\'s reply, abandons the learn with nothing more sent', async () => {

  for (const options of [{ refuseRead: true }, { reportBeforeReply: true }]) {
    const fake = fileLearner({ touch: true, heard: PRESSED, ...options });
    const session = await runLearnSession(fake.channel, { ...QUICK, dialect: touchLearnDialect() });

    assert.equal(session.ending, 'start unanswered', JSON.stringify(options));
    assert.equal(session.abandoned, 'start');
    assert.deepEqual(commands(fake.writes), [FILE_OPEN, FILE_READ], 'no stop and no close');
    assert.equal(session.other.length, 1, 'the report that refused the start is kept as unexpected');
  }

});

test('nothing heard by the end of the wait abandons the learn with no stop and no close, where the 300\'s sends both', async () => {

  const touch = fileLearner({ touch: true, heard: [] });
  const session = await runLearnSession(touch.channel, { ...QUICK, dialect: touchLearnDialect() });

  assert.equal(session.ending, 'nothing heard');
  assert.equal(session.abandoned, 'waiting');
  assert.deepEqual(commands(touch.writes), [FILE_OPEN, FILE_READ]);

  // The control: the 300's dialect stops and closes on the same silence.
  const h300 = fileLearner({ heard: [] });
  await runLearnSession(h300.channel, { ...QUICK, dialect: fileLearnDialect() });

  assert.deepEqual(commands(h300.writes), [FILE_OPEN, FILE_READ, FILE_DEVCTRL, FILE_CLOSE]);

});

test('a person cancelling sends the stop and the close, as the client\'s cancel does', async () => {

  const fake = fileLearner({ touch: true, heard: [] });
  const cancel = new AbortController();
  const session = await runLearnSession(fake.channel, {
    ...QUICK,
    waitMs: 60_000,
    dialect: touchLearnDialect(),
    signal: cancel.signal,
    onStep: (step: string) => {
      if (step === 'started') cancel.abort();
    },
  });

  assert.equal(session.stoppedEarly, true);
  assert.equal(session.abandoned, undefined);
  assert.equal(session.ending, 'nothing heard');
  assert.deepEqual(commands(fake.writes), [FILE_OPEN, FILE_READ, FILE_DEVCTRL, FILE_CLOSE]);
  assert.equal(session.stopLearn, 'answered');

});

test('a stop left unanswered abandons the learn with no close after it', async () => {

  const fake = fileLearner({ touch: true, heard: PRESSED, answersStop: false });
  const session = await runLearnSession(fake.channel, { ...QUICK, dialect: touchLearnDialect() });

  assert.equal(session.ending, 'stop unanswered');
  assert.equal(session.abandoned, 'stopping');
  assert.equal(session.stopLearn, undefined);
  assert.deepEqual(commands(fake.writes), [FILE_OPEN, FILE_READ, FILE_DEVCTRL]);

  // The reports of the read are kept all the same.
  assert.deepEqual(captureOfReports(session.reports, { firstSequence: 0 }).durations, NEC);

});

test('the waits are the client\'s, and a step\'s own wait is the one the session keeps to', async () => {

  const dialect = touchLearnDialect();

  assert.equal(dialect.enter.waitMs, 40_000);
  assert.equal(dialect.leave.waitMs, 30_000);
  assert.deepEqual(TOUCH_LEARN_WAITS, {
    waitMs: 10_000_000,
    listenMs: 1_000,
    stopWaitMs: 30_000,
  });

  // A close left unanswered is waited for as long as its step says, not `learnEntryWaitMs`: with a clock that moves a
  // second a reading, the step's 30 seconds end it after a bounded number of reads where a wait of an hour would not.
  const fake = fileLearner({ touch: true, heard: PRESSED, answersClose: false });
  let clock = 0;
  const session = await runLearnSession(fake.channel, {
    ...QUICK,
    ...TOUCH_LEARN_WAITS,
    learnEntryWaitMs: 3_600_000,
    now: () => {
      clock += 1_000;
      return clock;
    },
    dialect: touchLearnDialect(),
  });

  assert.equal(session.stopLearn, 'unanswered');
  assert.ok(clock < 200_000, `the close's wait ended near its 30 seconds, the clock at ${clock}`);

});

test('the fake\'s Touch reports run from 0 and pad to sequence 10, as the reference reads them', () => {

  const reports = touchReportsOf(PRESSED);

  assert.deepEqual(reports.map((report) => report[1]! >> 4), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  // Report 0 holds the three carrier words alone, and the padding holds none.
  assert.equal(reports[0]?.[63], 2 + 2 * 3);
  assert.equal(reports.at(-1)?.[63], 2);
  assert.deepEqual(touchReportsOf([]), []);

});

test('in the shipped state a Touch\'s learn is refused by its rail at the open, and the remote is sent only the identity file\'s read', async () => {

  const fake = fileLearner({ touch: true, heard: PRESSED });
  const guarded = guardFileProtocol(fake.transport);
  const unit = touchUnitIdentity(new Map([['serial_number', TOUCH_SERIAL]]));
  const facts = await readTouchLearnFacts(guarded, unit);

  await assert.rejects(
    () => runTouchLearnSession(guarded, facts, QUICK),
    (error: unknown) => error instanceof RailError && /HARMONY_ENABLE_WRITES=1/.test(error.message),
  );
  assert.deepEqual(fake.log, ['ping', 'open /sys/sysinfo', 'read /sys/sysinfo', 'close /sys/sysinfo']);

});
