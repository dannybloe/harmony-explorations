/**
 * Learning a code on a Harmony Touch, as Logitech's client drives it: the dialect `touchLearnDialect` that
 * `runLearnSession` runs, against a fake that answers as the reference and the client state a Touch answers, with a
 * control that fails when the fake answers as a Harmony 300 does. The Touch's dialect is the Harmony 300 and 350's,
 * `fileLearnDialect`, but for the sequence it records, since the client runs one template for all three; where a test
 * here holds the client's handling, it holds it of both.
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
 * * **A command that fails its check ends the learn**: the check throws out of the task's loop, which sends nothing
 *   after it. A failed check of the open or of the read's first packet is therefore a learn that stops there, and the
 *   dialect's `refusesStart` is the read's.
 * * **A command that times out does not**: the timeout comes back from the USB library as an error the learn's own
 *   handler catches, which cancels the operation and goes on, so the commands after it are still sent, as after a
 *   person's cancel. The device control and the close follow a read that timed out, and the close follows a device
 *   control that timed out. The one exception is the open: a command after it needs the handle the open's answer
 *   gives, and with no answer the task's loop throws before sending it. An earlier reading here took a timeout to end
 *   the learn with nothing more sent, having missed that the learn's own handler catches it.
 * * **A person cancelling** cancels the command waiting, and the rest of the template runs: during the read, the
 *   device control and the close after it; during the device control, the close at once. There is no retry anywhere
 *   on the path.
 *
 * And from the firmware, read before and already in `reference/architectures/harmony-touch/api/names.md`: the program
 * sends the code with the first report numbered 0 and pads with reports of no words to sequence 10. That is where the
 * Touch differs from the Harmony 300 and 350, whose first report carries the read reply's high nibble plus one, 9 for
 * a reply of `0x80`; `filelearn.test.ts` holds that. A learn reads both from the first report's own sequence, as the
 * client does, and a test below holds that the two numberings differ all the same.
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
  FILE_LEARN_WAITS,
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

test('a Touch\'s reports from 0 and a Harmony 300\'s from 9 make the same code as a learn reads them, and each held to the other\'s start is refused', async () => {

  const as300 = fileLearner({ heard: PRESSED });
  const read300 = await runLearnSession(as300.channel, { ...QUICK, dialect: fileLearnDialect() });
  const asTouch = fileLearner({ touch: true, heard: PRESSED });
  const readTouch = await runLearnSession(asTouch.channel, { ...QUICK, dialect: touchLearnDialect() });

  // As a learn reads them, from the first report's own sequence, as Logitech's client does for all three models.
  assert.deepEqual(captureOfReports(read300.reports).durations, NEC);
  assert.deepEqual(captureOfReports(readTouch.reports).durations, NEC);

  // The controls: held to the sequence the other model's dialect records, each is refused, so the two numberings
  // differ and the reader is not passing anything whatever its number.
  assert.throws(
    () => captureOfReports(read300.reports, { firstSequence: readTouch.firstSequence }),
    (error: unknown) => error instanceof LearnError && /carries sequence 9 where 0 was due/.test(error.message),
  );
  assert.throws(
    () => captureOfReports(readTouch.reports, { firstSequence: read300.firstSequence }),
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

/**
 * Both sessions run on `spreadOut`'s clock, which moves a step each time the session reads it, so the wait of
 * `QUICK` is counted in the session's own steps rather than in milliseconds. On the wall clock the control's eleven
 * reports had to arrive inside 40 milliseconds, which they did alone and did not always during a whole run of the
 * suite, the machine loaded; on this clock the case and its control wait exactly as long, whatever the load, and
 * differ only in the reports delivered.
 */
test('fewer than ten reports by the end of the wait is a wait run out: the stop and the close follow, and what came is kept', async () => {

  const steps: string[] = [];
  const fake = fileLearner({ touch: true, heard: PRESSED });
  const short = spreadOut(fake, 0, 5);
  const session = await runLearnSession(short.transport, {
    ...QUICK,
    now: short.now,
    dialect: touchLearnDialect(),
    onStep: (step: string) => steps.push(step),
  });

  assert.equal(session.abandoned, undefined);
  assert.equal(session.ending, 'heard', 'what came is kept, as heard');
  assert.equal(session.reports.length, 5);
  assert.deepEqual(commands(fake.writes), [FILE_OPEN, FILE_READ, FILE_DEVCTRL, FILE_CLOSE]);
  assert.ok(!steps.includes('heard'), 'the five never made the read\'s ten');

  // The control: all eleven delivered, on the same clock and with the same wait, the ten are heard before it runs out.
  const whole: string[] = [];
  const all = fileLearner({ touch: true, heard: PRESSED });
  const every = spreadOut(all, 0);
  const control = await runLearnSession(every.transport, {
    ...QUICK,
    now: every.now,
    dialect: touchLearnDialect(),
    onStep: (step: string) => whole.push(step),
  });

  assert.ok(whole.includes('heard'));
  assert.equal(control.reports.length, 11);

});

test('an open answered with a size other than 0 ends the learn there, the open the only request sent, on the Touch and the 300 alike', async () => {

  for (const touch of [true, false]) {
    const fake = fileLearner({ touch, heard: PRESSED, openSize: 1 });
    const dialect = touch ? touchLearnDialect() : fileLearnDialect();
    const session = await runLearnSession(fake.channel, { ...QUICK, dialect });

    assert.equal(session.ending, 'start unanswered', `touch ${touch}`);
    assert.deepEqual(commands(fake.writes), [FILE_OPEN], `touch ${touch}`);
  }

  // The control: the same open with a size of 0 goes on to the read.
  const zero = fileLearner({ touch: true, heard: PRESSED });
  await runLearnSession(zero.channel, { ...QUICK, dialect: touchLearnDialect() });

  assert.equal(zero.writes[1]?.[1], FILE_READ);

});

test('a read refused, or a learn report before the read\'s reply, ends the learn with nothing more sent, on the Touch and the 300 alike', async () => {

  for (const touch of [true, false]) {
    for (const options of [{ refuseRead: true }, { reportBeforeReply: true }]) {
      const fake = fileLearner({ touch, heard: PRESSED, ...options });
      const dialect = touch ? touchLearnDialect() : fileLearnDialect();
      const session = await runLearnSession(fake.channel, { ...QUICK, dialect });
      const label = JSON.stringify({ touch, ...options });

      assert.equal(session.ending, 'start unanswered', label);
      assert.equal(session.abandoned, 'start', label);
      assert.deepEqual(commands(fake.writes), [FILE_OPEN, FILE_READ], `no stop and no close, ${label}`);
      assert.equal(session.other.length, 1, `the report that refused the start is kept as unexpected, ${label}`);
    }
  }

  // The control: the read's reply first, and the session runs to its close.
  const fine = fileLearner({ heard: PRESSED });
  const session = await runLearnSession(fine.channel, { ...QUICK, dialect: fileLearnDialect() });

  assert.equal(session.abandoned, undefined);
  assert.deepEqual(commands(fine.writes), [FILE_OPEN, FILE_READ, FILE_DEVCTRL, FILE_CLOSE]);

});

test('nothing heard by the end of the wait sends the stop and the close, on the Touch as on the 300, where a refused start sends neither', async () => {

  for (const touch of [true, false]) {
    const fake = fileLearner({ touch, heard: [] });
    const dialect = touch ? touchLearnDialect() : fileLearnDialect();
    const session = await runLearnSession(fake.channel, { ...QUICK, dialect });

    assert.equal(session.ending, 'nothing heard', `touch ${touch}`);
    assert.equal(session.abandoned, undefined, `touch ${touch}`);
    assert.deepEqual(commands(fake.writes), [FILE_OPEN, FILE_READ, FILE_DEVCTRL, FILE_CLOSE], `touch ${touch}`);
  }

  // The control: the same silence after a read refused stops at the read.
  const refused = fileLearner({ touch: true, heard: [], refuseRead: true });
  await runLearnSession(refused.channel, { ...QUICK, dialect: touchLearnDialect() });

  assert.deepEqual(commands(refused.writes), [FILE_OPEN, FILE_READ]);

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

test('a stop left unanswered is followed by the close, and the read\'s reports are kept', async () => {

  const fake = fileLearner({ touch: true, heard: PRESSED, answersStop: false });
  const session = await runLearnSession(fake.channel, { ...QUICK, dialect: touchLearnDialect() });

  assert.equal(session.ending, 'stop unanswered');
  assert.equal(session.abandoned, undefined);
  assert.equal(session.stopLearn, 'answered');
  assert.deepEqual(commands(fake.writes), [FILE_OPEN, FILE_READ, FILE_DEVCTRL, FILE_CLOSE]);
  assert.deepEqual(captureOfReports(session.reports, { firstSequence: 0 }).durations, NEC);

  // The control: the stop answered, the session ends heard.
  const answered = fileLearner({ touch: true, heard: PRESSED });
  const heard = await runLearnSession(answered.channel, { ...QUICK, dialect: touchLearnDialect() });

  assert.equal(heard.ending, 'heard');

});

/**
 * A session over the fake whose stop is left unanswered, cancelled the moment the stop has been written or at the
 * start, on a clock that moves a second a reading: how many seconds passed between the stop and the close.
 */
async function secondsAfterStop(dialect: ReturnType<typeof touchLearnDialect>, cancelAt: 'stop' | 'start') {

  const fake = fileLearner({ touch: true, heard: PRESSED, answersStop: false });
  const cancel = new AbortController();
  let clock = 0;
  let stoppedAt = 0;
  let closedAt = 0;

  const transport: Transport = {
    write: async (report: Uint8Array) => {
      await fake.transport.write(report);

      if (report[1] === FILE_DEVCTRL) {
        stoppedAt = clock;
        if (cancelAt === 'stop') cancel.abort();
      }

      if (report[1] === FILE_CLOSE) closedAt = clock;
    },
    close: () => fake.transport.close(),
    read: (timeoutMs: number) => fake.transport.read(timeoutMs),
  };

  const session = await runLearnSession(transport, {
    ...QUICK,
    ...FILE_LEARN_WAITS,
    now: () => {
      clock += 1_000;
      return clock;
    },
    dialect,
    signal: cancel.signal,
    onStep: (step: string) => {
      if (step === 'started' && cancelAt === 'start') cancel.abort();
    },
  });

  assert.deepEqual(commands(fake.writes), [FILE_OPEN, FILE_READ, FILE_DEVCTRL, FILE_CLOSE]);
  assert.equal(session.ending, 'stop unanswered');

  return (closedAt - stoppedAt) / 1_000;

}

test('a cancel while the stop\'s answer is awaited moves on to the close at once, as the client cancels the device control', async () => {

  assert.ok(await secondsAfterStop(touchLearnDialect(), 'stop') < 5, 'the cancel cut the stop\'s wait short');

  // The controls: a dialect that does not cut the wait keeps to its thirty seconds, and so does a cancel that came
  // before the stop, which is what sent it, as the client runs the device control as usual after a cancel of the read.
  const keeps = { ...touchLearnDialect(), cancelEndsStopWait: false };

  assert.ok(await secondsAfterStop(keeps, 'stop') >= 30);
  assert.ok(await secondsAfterStop(touchLearnDialect(), 'start') >= 30);

});

test('the waits are the client\'s, and a step\'s own wait is the one the session keeps to', async () => {

  const dialect = touchLearnDialect();

  assert.equal(dialect.enter.waitMs, 40_000);
  assert.equal(dialect.leave.waitMs, 30_000);
  assert.equal(fileLearnDialect().enter.waitMs, 40_000, 'one template, the 300 and 350\'s too');
  assert.equal(fileLearnDialect().leave.waitMs, 30_000);
  assert.deepEqual(FILE_LEARN_WAITS, {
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
    ...FILE_LEARN_WAITS,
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
