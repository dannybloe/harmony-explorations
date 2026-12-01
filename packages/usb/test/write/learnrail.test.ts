/**
 * The learn rail, `assertLearnAllowed`: what lets a learn's four reports reach a remote, and what does not.
 *
 * **The rail reads its two switches once, when `rails.ts` loads**, so the shipped state is tested in this process,
 * with neither set, and every state with a switch set in a process of its own started with that environment, as
 * `rails.test.ts` does for the other doors. The fake learner is the test kit's, `fake-learner.ts`, in both, so the session judged with the
 * switches set is the one `learn.test.ts` holds in the shipped state.
 *
 * What the rail holds, each one a row below:
 *
 * * **Both switches**, `HARMONY_ENABLE_WRITES=1` and `HARMONY_LEARN=1`, the second checked after the first so the
 *   shipped state names the build flag.
 * * **The unit**, by the identity block, as every write path has it.
 * * **The architecture and the build**: the Harmony 600 and 650's platform on 0.2, the build the session was read in,
 *   `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code". The 650's 0.4, the 665's 0.5 and the
 *   700's 2.5 and 2.8 are not read for it.
 * * **Four reports exactly**, `0x70` and `0x80` with the rest of the report zero, and around them the restart
 *   command's start learn and stop learn, `A3 0A 07 00` and `A3 0A 08 00`, as Logitech's client sends them, decision
 *   61. Inside a session any other command ends it unanswered and is lost, so a payload byte or a length nibble is
 *   refused as another command is; and of the restart command only those two entry points with configuration type 0,
 *   which start the "Ready to learn" and "Command Received" entries and touch nothing of the session as far as read,
 *   `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code". The template's own spelling, `A0` with
 *   no length, is refused: the client puts the length in the nibble, and so does `encodeRequest`.
 *
 * And what it deliberately does not do: none of the four joins the transport's list of reads, so the guard
 * `openHarmony` returns still refuses each unless `HarmonyRemote` authorised those exact bytes after the rail.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { RailError } from '../../src/index.ts';
import { LEARN_DOOR, LEARN_READ_ON, ARCHITECTURES_WITH_A_LEARN_TARGET, assertLearnAllowed } from '../../src/rails.ts';
import { startCaptureRequest } from '../../src/writes.ts';
import { UNIT } from '@freeharmony-sdk/testkit/fake-learner';

const here = fileURLToPath(new URL('.', import.meta.url));
const src = (name: string): string => join(here, '..', '..', 'src', name).replaceAll('\\', '/');
// The test kit's fake learner by its file, for the runs in a process of their own, which import it by path.
const FAKE = fileURLToPath(import.meta.resolve('@freeharmony-sdk/testkit/fake-learner')).replaceAll('\\', '/');

/**
 * Run `script` in a process of its own with `env` on top of this one's, the rails, the learn run, the guard and the
 * fake learner imported as `rails`, `run`, `internal`, `writes` and `fake`, and return what it printed.
 */
function withSwitches(env: Record<string, string>, script: string): string {

  const imports = [
    `import * as rails from '${src('rails.ts')}';`,
    `import * as run from '${src('learnrun.ts')}';`,
    `import * as internal from '${src('internal.ts')}';`,
    `import * as writes from '${src('writes.ts')}';`,
    `import * as fake from '${FAKE}';`,
  ];

  return execFileSync(
    process.execPath,
    ['--input-type=module', '--eval', `${imports.join('\n')}\n${script}`],
    { env: { ...process.env, ...env }, encoding: 'utf8' },
  ).trim();

}

/** The judgement of each case in turn, as `name: ALLOWED` or `name: refused by <class>: <message>`. */
const JUDGE = `
  const p = { architecture: 14, identityBlock: fake.UNIT, permittedUnit: fake.UNIT };
  const on = { firmware: '0.2' };
  const judged = [];
  const check = (name, permission, remote, report) => {
    try {
      rails.assertLearnAllowed(permission, remote, report);
      judged.push(name + ': ALLOWED');
    } catch (error) {
      judged.push(name + ': refused by ' + error.constructor.name + ': ' + error.message);
    }
  };
`;

test('in the shipped state the learn door is shut and the rail names the build flag first', () => {

  assert.equal(LEARN_DOOR, false);
  assert.throws(
    () => assertLearnAllowed({ architecture: 14, identityBlock: UNIT, permittedUnit: UNIT }, { firmware: '0.2' }, startCaptureRequest()),
    (error: unknown) => error instanceof RailError && /HARMONY_ENABLE_WRITES=1/.test(error.message),
  );

  // The lists the reference's write standing table is generated from: one architecture, one build.
  assert.deepEqual(ARCHITECTURES_WITH_A_LEARN_TARGET, [14]);
  assert.deepEqual(LEARN_READ_ON, { 14: ['0.2'] });

});

test('with writes enabled and the learn door shut, a learn is still refused, by the door', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1' }, `${JUDGE}
    check('the start', p, on, writes.startCaptureRequest());
    console.log(JSON.stringify(judged));
  `);

  const [row] = JSON.parse(output) as string[];
  assert.match(row ?? '', /^the start: refused by RailError: a learn session needs HARMONY_LEARN=1/);

});

test('with both switches set, the four reports pass on the 0.2 build of the recorded unit, and every other case is refused', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${JUDGE}
    const start = writes.startCaptureRequest();
    const stop = writes.stopCaptureRequest();
    const startLearn = writes.startLearnEntryRequest();
    const stopLearn = writes.stopLearnEntryRequest();
    const restart = (entry, type) => internal.encodeRequest(0xa0, [0x0a, entry, type]);
    const asWritten = Uint8Array.from(startLearn);
    asWritten[0] = 0xa0;
    const strayAfterStopLearn = Uint8Array.from(stopLearn);
    strayAfterStopLearn[4] = 0x01;
    const another = Uint8Array.from(fake.UNIT);
    another[20] ^= 0xff;
    const withPayload = Uint8Array.from(start);
    withPayload[0] = 0x71;
    withPayload[1] = 0x01;
    const strayByte = Uint8Array.from(stop);
    strayByte[63] = 0x01;
    check('the start', p, on, start);
    check('the stop', p, on, stop);
    check('start learn', p, on, startLearn);
    check('stop learn', p, on, stopLearn);
    check('start learn as the template spells it, a0', p, on, asWritten);
    check('stop learn with a stray byte after it', p, on, strayAfterStopLearn);
    check('the restart command at entry point 5, start update', p, on, restart(5, 0));
    check('the restart command at entry point 9, start upgrade', p, on, restart(9, 0));
    check('the restart command at entry point 10, stop upgrade', p, on, restart(10, 0));
    check('start learn with configuration type 2', p, on, restart(7, 2));
    check('start learn on another unit', { ...p, identityBlock: another }, on, startLearn);
    check('start learn on the 650 on 0.4', p, { firmware: '0.4' }, startLearn);
    check('stop learn on the Harmony 885', { ...p, architecture: 8 }, on, stopLearn);
    check('the drop of cached descriptors', p, on, internal.encodeRequest(0xa0, [0x02]));
    check('another unit on the cable', { ...p, identityBlock: another }, on, start);
    check('the Harmony One', { ...p, architecture: 12 }, on, start);
    check('the 650 on 0.4', p, { firmware: '0.4' }, start);
    check('the 665 on 0.5', p, { firmware: '0.5' }, start);
    check('the 700 on 2.8', p, { firmware: '2.8' }, start);
    check('a build not read off the remote', p, {}, start);
    check('the start with a payload byte', p, on, withPayload);
    check('the stop with a stray byte at the end', p, on, strayByte);
    check('the start cut short', p, on, start.subarray(0, 8));
    check('a version request', p, on, internal.encodeRequest(0x10));
    check('the escape that ends a session', p, on, internal.encodeRequest(0xe0, [0x01]));
    console.log(JSON.stringify(judged));
  `);

  const judged = (JSON.parse(output) as string[]).map((row) => row.replace(/: refused by RailError: .*/, ': refused'));

  assert.deepEqual(judged, [
    'the start: ALLOWED',
    'the stop: ALLOWED',
    'start learn: ALLOWED',
    'stop learn: ALLOWED',
    'start learn as the template spells it, a0: refused',
    'stop learn with a stray byte after it: refused',
    'the restart command at entry point 5, start update: refused',
    'the restart command at entry point 9, start upgrade: refused',
    'the restart command at entry point 10, stop upgrade: refused',
    'start learn with configuration type 2: refused',
    'start learn on another unit: refused',
    'start learn on the 650 on 0.4: refused',
    'stop learn on the Harmony 885: refused',
    'the drop of cached descriptors: refused',
    'another unit on the cable: refused',
    'the Harmony One: refused',
    'the 650 on 0.4: refused',
    'the 665 on 0.5: refused',
    'the 700 on 2.8: refused',
    'a build not read off the remote: refused',
    'the start with a payload byte: refused',
    'the stop with a stray byte at the end: refused',
    'the start cut short: refused',
    'a version request: refused',
    'the escape that ends a session: refused',
  ]);

  // Every refusal is the rail's own, never a TypeError out of a rail somebody broke.
  assert.equal((JSON.parse(output) as string[]).filter((row) => / refused by (?!RailError)/.test(row)).length, 0);

});

test('with both switches set, a committed run through the guarded transport sends the two reports and comes back with the code', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `
    const heard = fake.reportsOf(fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, fake.NEC, 70000), [2, 9]);
    const learner = fake.learner({ heard });
    const passed = [];
    const counting = {
      write: async (report) => { passed.push(report[0]); await learner.transport.write(report); },
      read: (ms) => learner.transport.read(ms),
      close: async () => {},
    };
    const result = await run.learnOneCode({
      unit: 'h650',
      permittedUnit: fake.UNIT,
      open: async () => internal.guardMutations(counting),
      commit: true,
      line: () => {},
      // The session without its learn entries, the two reports this rail admits; the entries are learn.test.ts's.
      session: { ...fake.QUICK, learnEntries: false },
    });
    console.log(JSON.stringify({
      durations: result.capture?.durations,
      carrierHz: result.capture?.carrierHz,
      refusal: result.refusal,
      log: learner.log.filter((line) => line !== 'read'),
      passed: passed.filter((code) => (code & 0xf0) !== 0x50).map((code) => code.toString(16)),
      nec: fake.NEC,
    }));
  `);

  const result = JSON.parse(output) as {
    durations?: number[];
    carrierHz?: number;
    refusal?: string;
    log: string[];
    passed: string[];
    nec: number[];
  };

  assert.equal(result.refusal, undefined);
  assert.deepEqual(result.durations, result.nec);
  assert.equal(result.carrierHz, 37999);
  assert.deepEqual(result.log, ['version', 'version', 'start', 'stop']);

  // What got past the guard to the fake, the flash reads of the identity left out: two version requests, the start
  // and the stop, and nothing else.
  assert.deepEqual(result.passed, ['10', '10', '70', '80']);

});

test('with both switches set, a remote on a build the session was not read in never enters a session', () => {

  // The fake answers as a 650 on 0.2; its version report's firmware byte is changed to 0.4 on the way out, which is
  // the case of a unit updated since the record was made.
  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `
    const learner = fake.learner({ heard: fake.reportsOf([26, 9000, 342]) });
    const updated = {
      write: (report) => learner.transport.write(report),
      read: async (ms) => {
        const report = await learner.transport.read(ms);
        if (report !== undefined && report[0] === 0x28) report[1] = 0x04;
        return report;
      },
      close: async () => {},
    };
    const result = await run.learnOneCode({
      unit: 'h650',
      permittedUnit: fake.UNIT,
      open: async () => internal.guardMutations(updated),
      commit: true,
      line: () => {},
      session: fake.QUICK,
    });
    console.log(JSON.stringify({ firmware: result.firmware, refusal: result.refusal, log: learner.log }));
  `);

  const result = JSON.parse(output) as { firmware: string; refusal?: string; log: string[] };

  assert.equal(result.firmware, '0.4');
  assert.match(result.refusal ?? '', /^the learn rail refused the start.*firmware 0\.4.*read on 0\.2 only/);
  assert.ok(!result.log.includes('start'));

});

test('with both switches set, a learn tells its caller each phase, what to do, every report and one outcome last', () => {

  // The events a screen is built from, in the shape a sync gives them: a phase entered, what a person must do, a
  // report read with its moment, and the outcome. An observer that throws is dropped and the learn goes on.
  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `
    const heard = fake.reportsOf(fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, fake.NEC, 0));
    const learner = fake.learner({ heard });
    const events = [];
    const result = await run.learnOneCode({
      unit: 'h650',
      permittedUnit: fake.UNIT,
      open: async () => internal.guardMutations(learner.transport),
      commit: true,
      line: () => {},
      onEvent: (event) => {
        events.push(event);
        throw new Error('a screen that throws');
      },
      // The session without its learn entries, the two reports this rail admits; the entries are learn.test.ts's.
      session: { ...fake.QUICK, listenMs: 100, learnEntries: false },
    });
    console.log(JSON.stringify({ events, outcome: result.outcome, reports: heard.length, nec: fake.NEC }));
  `);

  const { events, outcome, reports, nec } = JSON.parse(output) as {
    events: Array<{ kind: string; phase?: string; attention?: string; atMs?: number; heard?: boolean; outcome?: unknown }>;
    outcome: { result: string; message?: string; capture?: { durations: number[] } };
    reports: number;
    nec: number[];
  };

  // Every learn report heard, then the stop's answer, each a report event of its own.
  const shown = events.map((event) => (event.kind === 'phase' ? event.phase : event.kind === 'attention'
    ? event.attention
    : event.kind === 'report' ? (event.heard ? 'heard' : 'answer') : event.kind));

  assert.deepEqual(shown, [
    'identify',
    'waiting',
    'press-now',
    'heard',
    'listening',
    ...Array(reports - 1).fill('heard'),
    'stopping',
    'answer',
    'outcome',
  ]);
  assert.ok(events.filter((event) => event.kind === 'report').every((event) => typeof event.atMs === 'number'));
  assert.equal(outcome.result, 'captured');
  assert.equal(outcome.message, undefined);
  assert.deepEqual(outcome.capture?.durations, nec);
  assert.deepEqual(events.at(-1)?.outcome, outcome);

});

test('with both switches set, a stop asked for before anything is heard ends the learn as stopped, through the session\'s own stop', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `
    const learner = fake.learner();
    const stop = new AbortController();
    const result = await run.learnOneCode({
      unit: 'h650',
      permittedUnit: fake.UNIT,
      open: async () => internal.guardMutations(learner.transport),
      commit: true,
      line: () => {},
      stop: stop.signal,
      onEvent: (event) => {
        if (event.kind === 'attention') stop.abort();
      },
      // The session without its learn entries, the two reports this rail admits; the entries are learn.test.ts's.
      session: { ...fake.QUICK, waitMs: 60000, learnEntries: false },
    });
    console.log(JSON.stringify({ outcome: result.outcome, log: learner.log.filter((line) => line !== 'read') }));
  `);

  const { outcome, log } = JSON.parse(output) as { outcome: { result: string; message: string }; log: string[] };

  assert.equal(outcome.result, 'stopped');
  assert.equal(outcome.message, 'Stopped before anything was heard.');
  assert.deepEqual(log, ['version', 'version', 'start', 'stop']);

});

test('with both switches set, a disconnect is an outcome with its moment, in words that name no switch or command', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `
    const learner = fake.learner({ gone: 'reading' });
    const result = await run.learnOneCode({
      unit: 'h650',
      permittedUnit: fake.UNIT,
      open: async () => internal.guardMutations(learner.transport),
      commit: true,
      line: () => {},
      // The session without its learn entries, the two reports this rail admits; the entries are learn.test.ts's.
      session: { ...fake.QUICK, learnEntries: false },
    });
    console.log(JSON.stringify({ outcome: result.outcome, log: learner.log.filter((line) => line !== 'read') }));
  `);

  const { outcome, log } = JSON.parse(output) as {
    outcome: { result: string; message: string; disconnect: { during: string; atMs: number } };
    log: string[];
  };

  assert.equal(outcome.result, 'disconnected');
  assert.equal(outcome.disconnect.during, 'waiting');
  assert.ok(outcome.disconnect.atMs >= 0);
  assert.match(outcome.message, /^The connection to the remote was lost \d+\.\d seconds into the learn, while waiting for a key; nothing more was sent to it\.$/);
  assert.doesNotMatch(outcome.message, /HARMONY|0x|--/);
  assert.deepEqual(log, ['version', 'version', 'start']);

});

test('with both switches set, a committed run sends start learn, the session and stop learn through the guarded transport, and comes back with the code', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `
    const heard = fake.reportsOf(fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, fake.NEC, 70000), [2, 9]);
    const learner = fake.learner({ heard });
    const passed = [];
    const counting = {
      write: async (report) => { passed.push([...report.subarray(0, 4)]); await learner.transport.write(report); },
      read: (ms) => learner.transport.read(ms),
      close: async () => {},
    };
    const result = await run.learnOneCode({
      unit: 'h650',
      permittedUnit: fake.UNIT,
      open: async () => internal.guardMutations(counting),
      commit: true,
      line: () => {},
      session: fake.QUICK,
    });
    console.log(JSON.stringify({
      durations: result.capture?.durations,
      outcome: result.outcome,
      stopLearn: result.session?.stopLearn,
      log: learner.log.filter((line) => line !== 'read'),
      passed: passed.filter((bytes) => (bytes[0] & 0xf0) !== 0x50),
      nec: fake.NEC,
    }));
  `);

  const result = JSON.parse(output) as {
    durations?: number[];
    outcome: { result: string; stopLearn?: string };
    stopLearn?: string;
    log: string[];
    passed: number[][];
    nec: number[];
  };

  assert.equal(result.outcome.result, 'captured');
  assert.equal(result.outcome.stopLearn, undefined);
  assert.equal(result.stopLearn, 'answered');
  assert.deepEqual(result.durations, result.nec);
  assert.deepEqual(result.log, ['version', 'version', 'start learn', 'start', 'stop', 'stop learn']);

  // What got past the guard to the fake, the flash reads of the identity left out: two version requests, start
  // learn, the start, the stop and stop learn, and nothing else.
  assert.deepEqual(result.passed, [
    [0x10, 0, 0, 0],
    [0x10, 0, 0, 0],
    [0xa3, 0x0a, 0x07, 0x00],
    [0x70, 0, 0, 0],
    [0x80, 0, 0, 0],
    [0xa3, 0x0a, 0x08, 0x00],
  ]);

});

test('with both switches set, a learn names start learn and stop learn as phases of their own, around the session', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `
    const heard = fake.reportsOf(fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, fake.NEC, 0));
    const learner = fake.learner({ heard });
    const events = [];
    const result = await run.learnOneCode({
      unit: 'h650',
      permittedUnit: fake.UNIT,
      open: async () => internal.guardMutations(learner.transport),
      commit: true,
      line: () => {},
      onEvent: (event) => events.push(event),
      session: { ...fake.QUICK, listenMs: 100 },
    });
    console.log(JSON.stringify({ events, reports: heard.length }));
  `);

  const { events, reports } = JSON.parse(output) as {
    events: Array<{ kind: string; phase?: string; attention?: string; heard?: boolean }>;
    reports: number;
  };

  const shown = events.map((event) => (event.kind === 'phase' ? event.phase : event.kind === 'attention'
    ? event.attention
    : event.kind === 'report' ? (event.heard ? 'heard' : 'answer') : event.kind));

  assert.deepEqual(shown, [
    'identify',
    'start-learn',
    'answer',
    'waiting',
    'press-now',
    'heard',
    'listening',
    ...Array(reports - 1).fill('heard'),
    'stopping',
    'answer',
    'stop-learn',
    'answer',
    'outcome',
  ]);

});

test('with both switches set, start learn unanswered is an outcome of its own and the remote is sent nothing more', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `
    const learner = fake.learner({ heard: fake.reportsOf([26, 9000, 342]), answersStartLearn: false });
    const result = await run.learnOneCode({
      unit: 'h650',
      permittedUnit: fake.UNIT,
      open: async () => internal.guardMutations(learner.transport),
      commit: true,
      line: () => {},
      session: fake.QUICK,
    });
    console.log(JSON.stringify({ outcome: result.outcome, log: learner.log.filter((line) => line !== 'read') }));
  `);

  const { outcome, log } = JSON.parse(output) as { outcome: { result: string; message: string }; log: string[] };

  assert.equal(outcome.result, 'start-unanswered');
  assert.equal(outcome.message, 'The remote did not get ready to learn, and nothing more was sent to it.');
  assert.deepEqual(log, ['version', 'version', 'start learn']);

});

test('with both switches set, stop learn unanswered leaves the capture standing and says the learn screen may be up', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `
    const heard = fake.reportsOf(fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, fake.NEC, 0));
    const learner = fake.learner({ heard, answersStopLearn: false });
    const result = await run.learnOneCode({
      unit: 'h650',
      permittedUnit: fake.UNIT,
      open: async () => internal.guardMutations(learner.transport),
      commit: true,
      line: () => {},
      session: { ...fake.QUICK, listenMs: 100 },
    });
    console.log(JSON.stringify({ outcome: result.outcome, nec: fake.NEC }));
  `);

  const { outcome, nec } = JSON.parse(output) as {
    outcome: { result: string; stopLearn?: string; capture?: { durations: number[] } };
    nec: number[];
  };

  assert.equal(outcome.result, 'captured');
  assert.equal(outcome.stopLearn, 'unanswered');
  assert.deepEqual(outcome.capture?.durations, nec);

});

test('with both switches set, a capture that holds no code is not captured, and the person is asked to press again', () => {

  // A single flash of 525 microseconds and then silence, as the bench Harmony 650 brought one back when the LG TV's
  // Mute was pressed, and the LG code's repeat frame alone, as it brought two back: the decoder takes both, and
  // neither is a code, `learncapture.test.ts`.
  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `
    const learn = async (durations) => {
      // As many edges as a 38 kHz carrier gives over the first flash, so the carrier reads as the bench's did.
      const edges = Math.round(durations[0] / 26.25) + 1;
      const learner = fake.learner({ heard: fake.reportsOf(fake.streamOf(14, edges, durations, 0)) });
      const lines = [];
      const result = await run.learnOneCode({
        unit: 'h650',
        permittedUnit: fake.UNIT,
        open: async () => internal.guardMutations(learner.transport),
        commit: true,
        line: (text) => lines.push(text),
        session: { ...fake.QUICK, listenMs: 100 },
      });
      return { outcome: result.outcome, capture: result.capture, refusal: result.refusal, lines };
    };
    console.log(JSON.stringify({ flash: await learn([525]), repeat: await learn([8934, 2248, 561]) }));
  `);

  const { flash, repeat } = JSON.parse(output) as Record<'flash' | 'repeat', {
    outcome: { result: string; message: string; capture?: unknown };
    capture?: { durations: number[] };
    refusal?: string;
    lines: string[];
  }>;

  assert.equal(flash.outcome.result, 'not-a-code');
  assert.equal(
    flash.outcome.message,
    'Something was heard, and it was not a code: a single flash was heard, and a code holds many. Press the key again.',
  );
  // What was heard is kept for the record, and is not the outcome's capture, which a caller would keep as a code.
  assert.equal(flash.outcome.capture, undefined);
  assert.deepEqual(flash.capture?.durations, [525]);
  assert.equal(flash.refusal, 'a single flash was heard, and a code holds many');
  assert.ok(flash.lines.includes('not a code: a single flash was heard, and a code holds many; the key is to be pressed again'));

  assert.equal(repeat.outcome.result, 'not-a-code');
  assert.match(repeat.outcome.message, /only 2 flashes were heard/);

});
