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
 *   `reference/architectures/harmony-600-650-700/usb.md`, "Learning a code", and the 700's 2.5 and 2.8, the 665's
 *   0.5 and the 650's 0.4, which run the same session, `learn.test.ts`; and the Harmony One on 3.4, which runs it
 *   too, its builds listed under its own architecture so that 3.4 on the 600's platform is refused.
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
 *
 * The runs with both switches set are the ways a learn reaches a remote through the guard: one session,
 * `learnOneCode`, and a code from two presses that agree, `learnAgreedCode`, one session after another on the remote it
 * judged once, each session the same four reports and the rail's version read before them, for a unit of the list and
 * for a person's own remote through its adoption record alike.
 *
 * **And the same learn over the file protocol**, the Harmony 300 and 350's, whose rail is `assertFileLearnAllowed` on
 * the same two switches and whose guard is the one `openFileBasedRemote` returns: the last tests run a code from two
 * presses that agree on the test kit's fake file learner through that guard, and the refusals before its open.
 *
 * **And the Harmony Touch's**, whose rail is `assertTouchLearnAllowed` on the same two switches: the same four reports
 * byte for byte, a remote that states architecture 17, skin 99, the Touch's product id and build 4.15.330, and the
 * unit by its identity file's serial as the request channel compares it. The fake file learner answers as a Touch with
 * `touch`, and the run goes through the same guard, whose learn route is by the reports' shape and the authorisation,
 * so it needs nothing of its own for a Touch.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { RailError } from '../../src/index.ts';
import { LEARN_DOOR, LEARN_READ_ON, ARCHITECTURES_WITH_A_LEARN_TARGET, assertLearnAllowed } from '../../src/rails.ts';
import { startCaptureRequest } from '../../src/writes.ts';
import { LEARN_MOST_PRESSES, LEARN_MOST_SESSIONS } from '../../src/write.ts';
import { UNIT } from '@freeharmony-sdk/testkit/fake-learner';

const here = fileURLToPath(new URL('.', import.meta.url));
const src = (name: string): string => join(here, '..', '..', 'src', name).replaceAll('\\', '/');
// The test kit's fake learner by its file, for the runs in a process of their own, which import it by path.
const FAKE = fileURLToPath(import.meta.resolve('@freeharmony-sdk/testkit/fake-learner')).replaceAll('\\', '/');

/**
 * Run `script` in a process of its own with `env` on top of this one's, the rails, the learn run, the guard and the
 * fake learner imported as `rails`, `run`, `internal`, `writes` and `fake`, with `refusedBy` naming a refusal by its
 * class, and return what it printed.
 */
function withSwitches(env: Record<string, string>, script: string): string {

  const imports = [
    `import * as rails from '${src('rails.ts')}';`,
    `import * as run from '${src('learnrun.ts')}';`,
    `import * as internal from '${src('internal.ts')}';`,
    `import * as writes from '${src('writes.ts')}';`,
    `import * as fake from '${FAKE}';`,
    // A rail's refusal told by its class, with `instanceof`, the way an application tells it, and not by the name
    // its constructor carries; anything else keeps its constructor's name, so the wrong kind of error still shows.
    `const refusedBy = (error) => (error instanceof rails.RailError ? 'RailError' : error.constructor.name);`,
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
      judged.push(name + ': refused by ' + refusedBy(error) + ': ' + error.message);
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
  assert.deepEqual(ARCHITECTURES_WITH_A_LEARN_TARGET, [14, 12]);
  assert.deepEqual(LEARN_READ_ON, { 14: ['0.2', '2.5', '2.8', '0.5', '0.4'], 12: ['3.4'] });

});

test('with writes enabled and the learn door shut, a learn is still refused, by the door', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1' }, `${JUDGE}
    check('the start', p, on, writes.startCaptureRequest());
    console.log(JSON.stringify(judged));
  `);

  const [row] = JSON.parse(output) as string[];
  assert.match(row ?? '', /^the start: refused by RailError: a learn session needs HARMONY_LEARN=1/);

});

test('with both switches set, the four reports pass on a build the rail names on the recorded unit, and every other case is refused', () => {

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
    check('the Harmony One on 3.4', { ...p, architecture: 12 }, { firmware: '3.4' }, start);
    check('the 650 on 3.4, the build of the One on another platform', p, { firmware: '3.4' }, start);
    check('the 650 on 0.4', p, { firmware: '0.4' }, start);
    check('the 665 on 0.5', p, { firmware: '0.5' }, start);
    check('the 700 on 2.8', p, { firmware: '2.8' }, start);
    check('a build not read off the remote', p, {}, start);
    check('the 600 on 0.3, a build nobody read', p, { firmware: '0.3' }, start);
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
    'start learn on the 650 on 0.4: ALLOWED',
    'stop learn on the Harmony 885: refused',
    'the drop of cached descriptors: refused',
    'another unit on the cable: refused',
    'the Harmony One: refused',
    'the Harmony One on 3.4: ALLOWED',
    'the 650 on 3.4, the build of the One on another platform: refused',
    'the 650 on 0.4: ALLOWED',
    'the 665 on 0.5: ALLOWED',
    'the 700 on 2.8: ALLOWED',
    'a build not read off the remote: refused',
    'the 600 on 0.3, a build nobody read: refused',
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
    // The carrier's three words in the first report, as the firmware appends them and Logitech's client reads them.
    const heard = fake.reportsOf(fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, fake.NEC, 70000), [3, 9]);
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

  // The fake answers as a 650 on 0.2; its version report's firmware byte is changed to 0.3 on the way out, a build of
  // the platform that is not read, which is the case of a unit updated since the record was made.
  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `
    const learner = fake.learner({ heard: fake.reportsOf([26, 9000, 342]) });
    const updated = {
      write: (report) => learner.transport.write(report),
      read: async (ms) => {
        const report = await learner.transport.read(ms);
        if (report !== undefined && report[0] === 0x28) report[1] = 0x03;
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

  assert.equal(result.firmware, '0.3');
  assert.match(result.refusal ?? '', /^the learn rail refused the start.*firmware 0\.3.*read on 0\.2, 2\.5, 2\.8, 0\.5, 0\.4 only/);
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
    'wait',
    // The session listens once the two packets Logitech's client's start takes have come.
    'heard',
    'heard',
    'listening',
    ...Array(reports - 2).fill('heard'),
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
    // The carrier's three words in the first report, as the firmware appends them and Logitech's client reads them.
    const heard = fake.reportsOf(fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, fake.NEC, 70000), [3, 9]);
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
    'wait',
    // The session listens once the two packets Logitech's client's start takes have come.
    'heard',
    'heard',
    'listening',
    ...Array(reports - 2).fill('heard'),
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

/**
 * The learn of two agreeing presses, run in a process of its own with both switches set against the fake learner,
 * whose sessions each hear what `heardEach` gives them in turn. Defined in the script it is pasted into: `agreed`
 * runs one learn and returns its result, its events in short words, and what the fake was sent.
 */
const AGREED = `
  // A whole code at 38 kHz, as the fake sends it: an NEC frame, and a repeat frame after it when asked for.
  const code = (command, repeats = 0) => {
    const durations = [...fake.necFrame(0x04, command)];
    for (let at = 0; at < repeats; at += 1) durations.push(40000, 9000, 2250, 560);
    return fake.reportsOf(fake.streamOf(14, 343, durations, 0));
  };
  const flash = fake.reportsOf(fake.streamOf(14, 21, [525], 0));
  // An NEC frame fading out, four flashes and pauses short.
  const fading = fake.reportsOf(fake.streamOf(14, 343, fake.necFrame(0x04, 0x08).slice(0, 63), 0));
  const nothing = [];
  const agreed = async (heardEach, extra = {}) => {
    const learner = fake.learner({ heardEach, ...(extra.learner ?? {}) });
    const events = [];
    const stop = new AbortController();
    const result = await run.learnAgreedCode({
      ...(extra.door ?? { unit: 'h650' }),
      permittedUnit: fake.UNIT,
      open: async () => internal.guardMutations(learner.transport),
      commit: extra.commit ?? true,
      line: () => {},
      stop: stop.signal,
      onEvent: (event) => {
        if (event.kind === 'press') events.push(event.message);
        if (event.kind === 'compared') events.push(event.message);
        if (event.kind === 'session' && event.event.kind === 'outcome') events.push(event.session + ': ' + event.event.outcome.result);
        if (event.kind === 'outcome') events.push('outcome: ' + event.outcome.result);
        // Stopped as a press is asked for, as a press is compared, or inside a session as the person is told to wait.
        const asked = event.kind === 'session' && event.event.kind === 'attention' ? 'wait' : event.kind;
        if (extra.stopOn !== undefined && asked === extra.stopOn) stop.abort();
      },
      session: { ...fake.QUICK, listenMs: 20 },
    });
    return {
      outcome: { ...result.outcome, capture: result.outcome.capture?.durations.length },
      sessions: result.sessions.map((one) => [one.result.outcome.result, one.press ?? null, one.agreesWith ?? null]),
      events,
      log: learner.log.filter((line) => line !== 'read'),
    };
  };
`;

test('with both switches set, two presses that agree are kept, each its own session, and nothing else is sent', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${AGREED}
    console.log(JSON.stringify(await agreed([code(0x08, 2), code(0x08, 1)])));
  `);

  const { outcome, sessions, events, log } = JSON.parse(output) as {
    outcome: Record<string, unknown>;
    sessions: unknown[];
    events: string[];
    log: string[];
  };

  assert.deepEqual(events, [
    'Press 1 of 2.',
    '1: captured',
    'Press 1 heard.',
    'Press 2 of 2.',
    '2: captured',
    'Press 2 agrees with press 1.',
    'outcome: agreed',
  ]);
  // The shorter of the two whole captures is kept: the second, a frame and one repeat, 71 flashes and pauses.
  assert.deepEqual(outcome, {
    result: 'agreed',
    message: 'Presses 1 and 2 agree; the code of press 2 is kept.',
    capture: 71,
    agreed: [1, 2],
    kept: 2,
    presses: 2,
    sessions: 2,
  });
  assert.deepEqual(sessions, [['captured', 1, []], ['captured', 2, [1]]]);
  // The remote judged once, then two sessions, each its version read for the rail and then start learn, the start, the
  // stop and stop learn.
  assert.deepEqual(log, [
    'version',
    'version',
    'start learn',
    'start',
    'stop',
    'stop learn',
    'version',
    'start learn',
    'start',
    'stop',
    'stop learn',
  ]);

});

test('with both switches set, a person\'s own Harmony 650 of the European printing learns through its adoption record as the bench unit does', () => {

  // Skin 74, the 650's European printing, which no unit of the list states; the record's identity is the fake's unit.
  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${AGREED}
    console.log(JSON.stringify(await agreed([code(0x08, 2), code(0x08, 1)], {
      door: { adopted: { model: 'Harmony 650', firmware: '0.2' } },
      learner: { skin: 74 },
    })));
  `);

  const { outcome, log } = JSON.parse(output) as { outcome: Record<string, unknown>; log: string[] };

  assert.equal(outcome['result'], 'agreed');
  assert.equal(outcome['kept'], 2);
  // The same four reports a session of a bench unit sends, the rail's version read before each.
  assert.deepEqual(log, [
    'version',
    'version',
    'start learn',
    'start',
    'stop',
    'stop learn',
    'version',
    'start learn',
    'start',
    'stop',
    'stop learn',
  ]);

});

test('with both switches set, nothing heard and a capture that is no code are not counted, and two that differ ask for one more', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${AGREED}
    console.log(JSON.stringify(await agreed([nothing, code(0x08), flash, fading, code(0x08, 1)])));
  `);

  const { outcome, sessions, events } = JSON.parse(output) as {
    outcome: Record<string, unknown>;
    sessions: unknown[];
    events: string[];
  };

  assert.deepEqual(events, [
    'Press 1 of 2.',
    '1: nothing-heard',
    'Nothing heard, press again: 1 of 2.',
    '2: captured',
    'Press 1 heard.',
    'Press 2 of 2.',
    '3: not-a-code',
    'Not a code, press again: 2 of 2.',
    '4: captured',
    'Press 2 differs from press 1.',
    'These two differ, press once more.',
    '5: captured',
    'Press 3 agrees with press 1.',
    'outcome: agreed',
  ]);
  // Press 1 is a frame alone, 67, and press 3 a frame and a repeat, 71: the first is kept.
  assert.equal(outcome['kept'], 1);
  assert.equal(outcome['capture'], 67);
  assert.deepEqual(outcome['agreed'], [1, 3]);
  assert.equal(outcome['presses'], 3);
  assert.equal(outcome['sessions'], 5);
  assert.deepEqual(sessions, [
    ['nothing-heard', null, null],
    ['captured', 1, []],
    ['not-a-code', null, null],
    ['captured', 2, []],
    ['captured', 3, [1]],
  ]);

});

test('with both switches set, four presses heard as codes with no two agreeing end the learn, and so do eight sessions', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${AGREED}
    console.log(JSON.stringify({
      presses: await agreed([code(0x01), code(0x02), code(0x03), code(0x04), code(0x01)]),
      sessions: await agreed(Array(9).fill(flash)),
    }));
  `);

  const { presses, sessions } = JSON.parse(output) as Record<'presses' | 'sessions', {
    outcome: Record<string, unknown>;
    events: string[];
    log: string[];
  }>;

  assert.equal(presses.outcome['result'], 'no-agreement');
  assert.equal(presses.outcome['message'], '4 presses were heard as codes and no two agree, so no code was kept.');
  assert.equal(presses.outcome['capture'], undefined);
  assert.equal(presses.outcome['sessions'], 4);
  assert.deepEqual(presses.events.filter((event) => /once more/.test(event)), [
    'These two differ, press once more.',
    'No two of these 3 agree, press once more.',
  ]);
  assert.equal(presses.log.filter((line) => line === 'start').length, 4);

  assert.equal(sessions.outcome['result'], 'no-agreement');
  assert.equal(sessions.outcome['message'], '8 learns brought no two presses that agree, so no code was kept.');
  assert.equal(sessions.outcome['presses'], 0);
  assert.equal(sessions.log.filter((line) => line === 'start').length, 8);

  // The two limits an application shows a person ("press the key up to four times") are the ones the run gives up
  // at, read off the write entry rather than written out again.
  assert.equal(presses.log.filter((line) => line === 'start').length, LEARN_MOST_PRESSES);
  assert.equal(sessions.log.filter((line) => line === 'start').length, LEARN_MOST_SESSIONS);

});

test('with both switches set, a stop between two sessions starts no further one, and a dry run starts none', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${AGREED}
    console.log(JSON.stringify({
      between: await agreed([code(0x08), code(0x08)], { stopOn: 'compared' }),
      asked: await agreed([code(0x08)], { stopOn: 'press' }),
      inside: await agreed([nothing, code(0x08)], { stopOn: 'wait' }),
      dry: await agreed([code(0x08)], { commit: false }),
    }));
  `);

  const { between, asked, inside, dry } = JSON.parse(output) as Record<'between' | 'asked' | 'inside' | 'dry', {
    outcome: Record<string, unknown>;
    events: string[];
    log: string[];
  }>;

  assert.equal(between.outcome['result'], 'stopped');
  assert.equal(between.outcome['message'], 'Stopped before two presses agreed, so no code was kept.');
  assert.equal(between.log.filter((line) => line === 'start').length, 1);

  // Stopped as the first press was asked for: no session is started, and the remote was only judged.
  assert.equal(asked.outcome['result'], 'stopped');
  assert.deepEqual(asked.log, ['version']);

  // Stopped inside the first session while it waits for the key: it ends with its own stop and is the last.
  assert.equal(inside.outcome['result'], 'stopped');
  assert.deepEqual(inside.log, ['version', 'version', 'start learn', 'start', 'stop', 'stop learn']);

  assert.equal(dry.outcome['result'], 'dry-run');
  assert.deepEqual(dry.log, ['version']);

});

test('with both switches set, a session whose stop learn goes unanswered ends the learn, and the remote is sent no further session', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${AGREED}
    console.log(JSON.stringify(await agreed([code(0x08), code(0x08)], { learner: { answersStopLearn: false } })));
  `);

  const { outcome, log } = JSON.parse(output) as { outcome: Record<string, unknown>; log: string[] };

  assert.equal(outcome['result'], 'learn-screen-left');
  assert.equal(outcome['stopLearn'], 'unanswered');
  assert.equal(outcome['presses'], 1);
  assert.equal(log.filter((line) => line === 'start').length, 1);

});

test('with both switches set, the person is told to wait as the session opens and to press only after the wait, and never once something was heard', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `
    const learn = async (heard, pressAfterMs) => {
      const learner = fake.learner({ heard });
      const told = [];
      const lines = [];
      const began = Date.now();
      const result = await run.learnOneCode({
        unit: 'h650',
        permittedUnit: fake.UNIT,
        open: async () => internal.guardMutations(learner.transport),
        commit: true,
        line: (text) => lines.push(text),
        onEvent: (event) => {
          if (event.kind === 'attention') told.push({ attention: event.attention, message: event.message, at: Date.now() });
          if (event.kind === 'phase') told.push({ phase: event.phase, at: Date.now() });
        },
        session: { ...fake.QUICK, waitMs: 400 },
        pressAfterMs,
      });
      return {
        result: result.outcome.result,
        told,
        log: learner.log.filter((line) => line !== 'read'),
        tookMs: Date.now() - began,
        pressLine: lines.find((line) => line.startsWith('the person is told to press now')),
      };
    };
    console.log(JSON.stringify({
      quiet: await learn([], 150),
      heard: await learn(fake.reportsOf(fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, fake.NEC, 0)), 10000),
      constant: run.PRESS_AFTER_MS,
    }));
  `);

  type Told = { attention?: string; phase?: string; message?: string; at: number };
  const { quiet, heard, constant } = JSON.parse(output) as {
    quiet: { result: string; told: Told[]; log: string[]; pressLine?: string };
    heard: { result: string; told: Told[]; tookMs: number; pressLine?: string };
    constant: number;
  };

  assert.equal(constant, 3000);

  // Nothing pressed: wait as the session opens, press now once the wait is over, and the session as before.
  assert.deepEqual(quiet.told.map((one) => one.attention ?? one.phase), [
    'identify',
    'start-learn',
    'waiting',
    'wait',
    'press-now',
    'stopping',
    'stop-learn',
  ]);

  const wait = quiet.told.find((one) => one.attention === 'wait')!;
  const press = quiet.told.find((one) => one.attention === 'press-now')!;

  assert.equal(wait.message, 'Wait: the remote is getting ready to listen. Do not press yet.');
  assert.ok(press.at - wait.at >= 140, `press now came ${press.at - wait.at} ms after wait`);
  assert.match(quiet.pressLine ?? '', /^the person is told to press now, \d+ ms after the session opened$/);
  // Nothing was sent during the wait: the session's four reports alone.
  assert.deepEqual(quiet.log, ['version', 'version', 'start learn', 'start', 'stop', 'stop learn']);
  assert.equal(quiet.result, 'nothing-heard');

  // Heard before the wait was over: never asked to press, and the wait's timer does not hold the run up.
  assert.equal(heard.result, 'captured');
  assert.deepEqual(heard.told.filter((one) => one.attention !== undefined).map((one) => one.attention), ['wait']);
  assert.equal(heard.pressLine, undefined);
  assert.ok(heard.tookMs < 5000, `the run took ${heard.tookMs} ms`);

});

// ---------------------------------------------------------------------------------------------------
// A learn over the file protocol, the Harmony 300 and 350's, through the guard openFileBasedRemote returns
// ---------------------------------------------------------------------------------------------------

/**
 * A learn of two agreeing presses on a Harmony 300, run in a process of its own with both switches set against the
 * test kit's fake file learner behind `guardFileProtocol`, the guard `openFileBasedRemote` puts in front of a remote.
 * Defined in the script it is pasted into: `fileAgreed` runs one learn and returns its result, its events in short
 * words, what the fake logged and every report it was sent, and the rail's four reports on the fake's handle.
 */
const FILE_AGREED = `
  const press = (command) => fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, fake.necFrame(0x04, command), 1000);
  const fileAgreed = async (heardEach, extra = {}) => {
    const learner = fake.fileLearner({ heardEach, ...(extra.learner ?? {}) });
    const events = [];
    let result;
    let refused;
    try {
      result = await run.learnAgreedCode({
        unit: extra.unit ?? 'h300',
        permittedUnit: fake.UNIT,
        open: async () => internal.guardFileProtocol(learner.transport),
        commit: true,
        line: () => {},
        onEvent: (event) => {
          if (event.kind === 'press') events.push(event.message);
          if (event.kind === 'compared') events.push(event.message);
          if (event.kind === 'session' && event.event.kind === 'outcome') events.push(event.session + ': ' + event.event.outcome.result);
          if (event.kind === 'outcome') events.push('outcome: ' + event.outcome.result);
        },
        session: { ...fake.QUICK, ...(extra.session ?? {}) },
        pressAfterMs: 1,
      });
    } catch (error) {
      refused = refusedBy(error) + ': ' + error.message;
    }
    return {
      ...(result === undefined ? {} : {
        outcome: { ...result.outcome, capture: result.outcome.capture?.durations },
        sessions: result.sessions.map((one) => [one.result.outcome.result, one.press ?? null]),
        refusals: result.sessions.map((one) => one.result.refusal ?? null),
      }),
      ...(refused === undefined ? {} : { refused }),
      events,
      log: learner.log,
      sent: learner.writes.map((report) => [...report]),
      four: rails.fileLearnReports(fake.FILE_LEARN_HANDLE),
      nec: fake.NEC,
    };
  };
`;

/** What the fake file learner logs while a learn reads and judges it: each of the two files pinged, opened, read, closed. */
const FILE_JUDGED = [
  'ping',
  'open /sys/sysinfo',
  'read /sys/sysinfo',
  'close /sys/sysinfo',
  'ping',
  'open /sys/guid',
  'read /sys/guid',
  'close /sys/guid',
];

/** One session over the file protocol as the fake file learner logs it. */
const FILE_SESSION = ['open /ir/ir_cap', 'start', 'stop', 'close /ir/ir_cap'];

interface FileAgreed {
  readonly outcome?: Record<string, unknown>;
  readonly sessions?: unknown[];
  readonly refusals?: (string | null)[];
  readonly refused?: string;
  readonly events: string[];
  readonly log: string[];
  readonly sent: number[][];
  readonly four: number[][];
  readonly nec: number[];
}

test('with both switches set, a Harmony 300 learns a code from two presses that agree through the file protocol\'s guard, and nothing else is sent', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${FILE_AGREED}
    console.log(JSON.stringify(await fileAgreed([[], press(0x08), press(0x08)])));
  `);

  const result = JSON.parse(output) as FileAgreed;

  // A session in which nothing was heard is not counted, as on the command protocol, and the next two agree.
  assert.deepEqual(result.events, [
    'Press 1 of 2.',
    '1: nothing-heard',
    'Nothing heard, press again: 1 of 2.',
    '2: captured',
    'Press 1 heard.',
    'Press 2 of 2.',
    '3: captured',
    'Press 2 agrees with press 1.',
    'outcome: agreed',
  ]);
  assert.equal(result.outcome?.['result'], 'agreed');
  assert.deepEqual(result.outcome?.['agreed'], [1, 2]);
  assert.deepEqual(result.outcome?.['capture'], result.nec, 'the code kept is the frame pressed');
  assert.deepEqual(result.sessions, [['nothing-heard', null], ['captured', 1], ['captured', 2]]);

  // The remote read and judged once, then three sessions, each the open, the start, the stop and the close.
  assert.deepEqual(result.log, [...FILE_JUDGED, ...FILE_SESSION, ...FILE_SESSION, ...FILE_SESSION]);

  // And every report past the two reads is one of the rail's four, byte for byte: nothing else reached the remote.
  const learnReports = result.sent.slice(result.sent.length - 12);
  const allowed = new Set(result.four.map((report) => report.join()));

  assert.ok(learnReports.every((report) => allowed.has(report.join())));
  assert.deepEqual(learnReports.slice(0, 4), result.four);

});

test('with both switches set, a Harmony 300 that is another unit, another model or on a build not read never has /ir/ir_cap opened', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${FILE_AGREED}
    console.log(JSON.stringify([
      await fileAgreed([press(0x08), press(0x08)], { learner: { guid: fake.OTHER_UNIT } }),
      await fileAgreed([press(0x08), press(0x08)], { learner: { sysinfo: fake.fileLearnSysinfo({ skin: 0x68 }) } }),
      await fileAgreed([press(0x08), press(0x08)], { learner: { sysinfo: fake.fileLearnSysinfo({ build: '1.3.0' }) } }),
    ]));
  `);

  const [other, model, build] = JSON.parse(output) as FileAgreed[];

  // Another unit and another model are the run's own refusals, before any session.
  assert.match(other?.refused ?? '', /^LearnRunRefused: .*not the unit/);
  assert.deepEqual(other?.log, FILE_JUDGED);
  assert.match(model?.refused ?? '', /^LearnRunRefused: the remote states skin 104, and h300 is a Harmony 300, skin 79/);
  assert.deepEqual(model?.log, FILE_JUDGED);

  // A build the session was not read in passes the run's judgement and is refused by the rail at the open.
  assert.equal(build?.outcome?.['result'], 'refused');
  assert.match(build?.refusals?.[0] ?? '', /learn rail refused the start.*firmware 1\.3\.0/);
  assert.deepEqual(build?.log, FILE_JUDGED);

});

test('with both switches set, a Harmony 300 whose close of /ir/ir_cap goes unanswered starts no further session, and the person is told to unplug it rather than of a screen it has not got', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${FILE_AGREED}
    // The close is waited for the client's thirty seconds, on a clock that moves a second a reading, so the session's
    // other waits are given in the same seconds.
    let clock = 0;
    const session = { now: () => (clock += 1000), waitMs: 60_000, listenMs: 2_000, stopWaitMs: 30_000 };
    console.log(JSON.stringify(await fileAgreed([press(0x08), press(0x08)], { learner: { answersClose: false }, session })));
  `);

  const result = JSON.parse(output) as FileAgreed;

  assert.equal(result.outcome?.['result'], 'learn-screen-left');
  assert.equal(result.outcome?.['stopLearn'], 'unanswered');
  assert.equal(
    result.outcome?.['message'],
    'The remote did not answer the end of the learn, so no further press was asked for; take it off the cable before '
      + 'the next learn.',
  );
  assert.deepEqual(result.log, [...FILE_JUDGED, ...FILE_SESSION]);

});

// ---------------------------------------------------------------------------------------------------
// A learn on a Harmony Touch, as Logitech's client drives it, through the same guard
// ---------------------------------------------------------------------------------------------------

/**
 * The judgement of each case of a Touch's learn in turn, as `name: ALLOWED` or `name: refused by <class>: <message>`,
 * defined in the script it is pasted into: `touchCheck` judges one report against an identity file, on the fake's
 * handle, for the unit the fake's made up serial names.
 */
const TOUCH_JUDGE = `
  const sysinfoOf = (text) => new Map(text.split('\\n').map((line) => [line.slice(0, line.indexOf(' ')), line.slice(line.indexOf(' ') + 1)]));
  const permittedUnit = rails.touchUnitIdentity(new Map([['serial_number', fake.TOUCH_SERIAL]]));
  const four = rails.fileLearnReports(fake.FILE_LEARN_HANDLE).map((report) => Uint8Array.from(report));
  const judged = [];
  const touchCheck = (name, sysinfo, report, unit = permittedUnit) => {
    try {
      rails.assertTouchLearnAllowed({ sysinfo: sysinfoOf(sysinfo), permittedUnit: unit }, report, fake.FILE_LEARN_HANDLE);
      judged.push(name + ': ALLOWED');
    } catch (error) {
      judged.push(name + ': refused by ' + refusedBy(error) + ': ' + error.message);
    }
  };
`;

test('in the shipped state a Touch\'s learn is refused, the build flag named first', () => {

  const output = withSwitches({}, `${TOUCH_JUDGE}
    touchCheck('the open', fake.touchLearnSysinfo(), four[0]);
    console.log(JSON.stringify(judged));
  `);

  const [row] = JSON.parse(output) as string[];

  assert.match(row ?? '', /^the open: refused by RailError: writing is disabled.*HARMONY_ENABLE_WRITES=1/);

});

test('with writes enabled and the learn door shut, a Touch\'s learn is still refused, by the door', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1' }, `${TOUCH_JUDGE}
    touchCheck('the open', fake.touchLearnSysinfo(), four[0]);
    console.log(JSON.stringify(judged));
  `);

  const [row] = JSON.parse(output) as string[];

  assert.match(row ?? '', /^the open: refused by RailError: a learn session needs HARMONY_LEARN=1/);

});

test('with both switches set, a Touch\'s four reports pass on the recorded unit on 4.15.330, and every other case is refused', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${TOUCH_JUDGE}
    const own = fake.touchLearnSysinfo();
    four.forEach((report, at) => touchCheck('report ' + at, own, report));
    const otherUnit = rails.touchUnitIdentity(new Map([['serial_number', 'FAKE0043']]));
    touchCheck('another unit', own, four[0], otherUnit);
    touchCheck('a Harmony Elite', fake.touchLearnSysinfo({ skin: '0x6f' }), four[0]);
    touchCheck('a hub\\'s architecture', fake.touchLearnSysinfo({ arch: '0x12' }), four[0]);
    touchCheck('another product', fake.touchLearnSysinfo({ usb_product_id: '0xc124' }), four[0]);
    touchCheck('build 4.15.250', fake.touchLearnSysinfo({ fw_ver: '4.15.250' }), four[0]);
    touchCheck('packets of 32', fake.touchLearnSysinfo({ link_packet_length: '32' }), four[0]);
    touchCheck('no serial', fake.touchLearnSysinfo({ serial_number: undefined }), four[0]);
    const packets = Uint8Array.from(four[1]);
    packets[7] = 32;
    touchCheck('a read of 32 packets', own, packets);
    const otherPath = Uint8Array.from(four[0]);
    otherPath[9] = 0x78;
    touchCheck('another path', own, otherPath);
    const write = Uint8Array.from(four[0]);
    write[17] = 0x57;
    touchCheck('mode W', own, write);
    const other = Uint8Array.from(four[2]);
    other[7] = 0x07;
    touchCheck('device control 7', own, other);
    console.log(JSON.stringify(judged));
  `);

  const rows = JSON.parse(output) as string[];
  const allowed = rows.filter((row) => row.endsWith(': ALLOWED'));

  assert.deepEqual(allowed, ['report 0: ALLOWED', 'report 1: ALLOWED', 'report 2: ALLOWED', 'report 3: ALLOWED']);
  assert.equal(rows.length, 15);

  // Each refusal for the reason it is refused, so a check that refuses for the wrong reason does not pass.
  const reason = (name: string): string => rows.find((row) => row.startsWith(`${name}: `)) ?? '';

  assert.match(reason('another unit'), /refused by RailError: the remote on the cable is not the unit/);
  for (const name of ['a Harmony Elite', 'a hub\'s architecture', 'another product']) {
    assert.match(reason(name), /a Touch's learn is sent to a Harmony Touch alone/, name);
  }
  assert.match(reason('build 4.15.250'), /firmware 4\.15\.250/);
  assert.match(reason('packets of 32'), /packet length of 32/);
  assert.match(reason('no serial'), /no serial_number/);
  for (const name of ['a read of 32 packets', 'another path', 'mode W', 'device control 7']) {
    assert.match(reason(name), /sends nothing else/, name);
  }

});

/**
 * A learn of two agreeing presses on a Harmony Touch, run in a process of its own with both switches set against the
 * fake file learner answering as a Touch, behind `guardFileProtocol`, the guard `openFileBasedRemote` puts in front of
 * a remote. Defined in the script it is pasted into: `touchAgreed` runs one learn and returns what `fileAgreed` does.
 */
const TOUCH_AGREED = `
  const press = (command) => fake.streamOf(fake.FIRST_CYCLE, fake.EDGES, fake.necFrame(0x04, command), 1000);
  const touchAgreed = async (heardEach, extra = {}) => {
    const learner = fake.fileLearner({ touch: true, heardEach, ...(extra.learner ?? {}) });
    const events = [];
    let result;
    let refused;
    try {
      result = await run.learnAgreedCode({
        unit: 'touch',
        permittedUnit: rails.touchUnitIdentity(new Map([['serial_number', extra.serial ?? fake.TOUCH_SERIAL]])),
        open: async () => internal.guardFileProtocol(learner.transport),
        commit: true,
        line: () => {},
        onEvent: (event) => {
          if (event.kind === 'session' && event.event.kind === 'outcome') events.push(event.session + ': ' + event.event.outcome.result);
          if (event.kind === 'outcome') events.push('outcome: ' + event.outcome.result);
        },
        session: { ...fake.QUICK, listenMs: 5 },
        pressAfterMs: 1,
      });
    } catch (error) {
      refused = refusedBy(error) + ': ' + error.message;
    }
    return {
      ...(result === undefined ? {} : {
        outcome: { ...result.outcome, capture: result.outcome.capture?.durations },
      }),
      ...(refused === undefined ? {} : { refused }),
      events,
      log: learner.log,
      sent: learner.writes.map((report) => [...report]),
      four: rails.fileLearnReports(fake.FILE_LEARN_HANDLE),
      nec: fake.NEC,
    };
  };
`;

/** What the fake logs while a Touch's learn reads and judges it: the identity file alone, a Touch refusing /sys/guid. */
const TOUCH_JUDGED = ['ping', 'open /sys/sysinfo', 'read /sys/sysinfo', 'close /sys/sysinfo'];

test('with both switches set, a Harmony Touch learns a code from two presses that agree through the file protocol\'s guard, and nothing else is sent', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${TOUCH_AGREED}
    console.log(JSON.stringify(await touchAgreed([press(0x08), press(0x08)])));
  `);

  const result = JSON.parse(output) as FileAgreed;

  assert.deepEqual(result.events, ['1: captured', '2: captured', 'outcome: agreed']);
  assert.deepEqual(result.outcome?.['capture'], result.nec, 'the code kept is the frame pressed');
  assert.deepEqual(result.log, [...TOUCH_JUDGED, ...FILE_SESSION, ...FILE_SESSION]);

  // Every report past the identity file's read is one of the rail's four, in their order, twice.
  const learnReports = result.sent.slice(result.sent.length - 8);

  assert.deepEqual(learnReports, [...result.four, ...result.four]);

});

test('with both switches set, a Touch\'s wait for a press that runs out is stopped and closed, and the press is asked for again', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${TOUCH_AGREED}
    console.log(JSON.stringify(await touchAgreed([[], press(0x08), press(0x08)])));
  `);

  const result = JSON.parse(output) as FileAgreed;

  // Logitech's client's runner sends the rest of its template after a command that timed out, the device control and
  // the close, and the learn screen starts another learn; so the silent session ends as any nothing heard does.
  assert.deepEqual(result.events, ['1: nothing-heard', '2: captured', '3: captured', 'outcome: agreed']);
  assert.deepEqual(result.log, [...TOUCH_JUDGED, ...FILE_SESSION, ...FILE_SESSION, ...FILE_SESSION]);

});

test('with both switches set, another Touch or a Harmony Elite never has /ir/ir_cap opened', () => {

  const output = withSwitches({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, `${TOUCH_AGREED}
    console.log(JSON.stringify([
      await touchAgreed([press(0x08), press(0x08)], { serial: 'FAKE0043' }),
      await touchAgreed([press(0x08), press(0x08)], { learner: { sysinfo: fake.touchLearnSysinfo({ skin: '0x6f' }) } }),
      await touchAgreed([press(0x08), press(0x08)], { learner: { sysinfo: fake.touchLearnSysinfo({ fw_ver: '4.15.250' }) } }),
    ]));
  `);

  const [other, elite, build] = JSON.parse(output) as FileAgreed[];

  assert.match(other?.refused ?? '', /^LearnRunRefused: the remote on the cable is not the unit/);
  assert.deepEqual(other?.log, TOUCH_JUDGED);
  assert.match(elite?.refused ?? '', /^LearnRunRefused: the remote states skin 111, and touch is a Harmony Touch, skin 99/);
  assert.deepEqual(elite?.log, TOUCH_JUDGED);

  // A build the learn is not sent on passes the run's judgement and is refused by the rail at the open.
  assert.equal(build?.outcome?.['result'], 'refused');
  assert.deepEqual(build?.log, TOUCH_JUDGED);

});
