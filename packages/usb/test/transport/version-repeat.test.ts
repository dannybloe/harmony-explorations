/**
 * The repeated version request of `experiments/versionrepeat.ts`, against a fake remote with a clock of its own.
 *
 * **Why the measurement exists.** The first report after a remote's USB layer starts is dropped, read in the
 * firmware, `reference/usb-protocol/transport.md`. Twice a second version request on the same connection, six seconds
 * after the first, met silence too, and a new connection a little later was answered. Read on both sides since: on
 * the Harmony 650's 0.2, the 665's 0.5 and the Harmony 350's 1.4.0 the remote services its USB endpoint only from its
 * main loop's USB task, which drops the first report and hands the buffer back in the same pass, so the reading loses
 * no second report; and the host's library sends the remote nothing when a connection opens, so a request on a new
 * connection is, to the remote, only a later report. The bench runs told the two apart by nothing but time, so this
 * measurement has to: a series of requests on one connection, then the same on a new one, each attempt with its
 * moment, its write's duration and every reply in its window.
 *
 * **What these tests hold** is that the journal and the summary say what the fake did, for each of the outcomes the
 * bench could show: a remote that drops the first report only; a remote silent for a stretch of time whatever the
 * connection; and, the control that makes the second one mean something, a remote whose silence follows the
 * connection, which the summary has to report differently. Then the three ways a single attempt can mislead: a reply
 * late enough to land in the next attempt's window, a write the remote holds off, and a read that fails. And that
 * nothing but the bare version request goes out, through the guarded transport `openHarmony` returns.
 *
 * The fake is deliberately a model of time rather than of polls: every read advances its clock by what it waited, a
 * reply is due at a moment, and a reply due on a connection that has closed is lost, as it is on the cable when no
 * handle is open to receive it. So the tests run in no time and the moments they assert are exact.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  GET_VERSION,
  encodeRequest,
  getVersionRequest,
  guardMutations,
  type Transport,
} from '../../src/internal.ts';
import { repeatVersionRequest, type RepeatRun } from '../../experiments/versionrepeat.ts';

/** A version reply in the shape the command layer decodes, twelve fields after the reply byte. */
function versionReply(): Uint8Array {

  const out = new Uint8Array(64);

  out.set([0x28, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

  return out;

}

/** How the fake remote treats a request: the nth over the whole run, sent at `atMs` on connection `connection`. */
interface Request {
  n: number;
  atMs: number;
  connection: number;
}

interface FakeSpec {

  /** Whether the remote answers this request. */
  answers: (request: Request) => boolean;

  /** How long after the request the answer is due. */
  latencyMs?: (request: Request) => number;

  /** How long the write itself takes, which is how a remote that is not taking reports shows on the host. */
  writeMs?: (request: Request) => number;

  /** A read on this connection fails once its clock reaches this moment. */
  readFailsAt?: (connection: number) => number | undefined;

  /** Reports waiting when a connection opens. */
  leftovers?: (connection: number) => number;

}

/**
 * A remote with a clock: `open` gives a new connection to it, `now` and `sleep` are the run's clock, and `written`
 * holds every report that went out with its moment and connection.
 */
function fakeRemote(spec: FakeSpec) {

  let clock = 0;
  let requests = 0;
  let connections = 0;

  const written: { atMs: number; connection: number; report: Uint8Array }[] = [];
  const pending: { atMs: number; connection: number; report: Uint8Array }[] = [];

  const open = async (): Promise<Transport> => {

    connections += 1;

    const connection = connections;
    const failsAt = spec.readFailsAt?.(connection);

    for (let n = 0; n < (spec.leftovers?.(connection) ?? 0); n += 1) {
      pending.push({ atMs: clock, connection, report: versionReply() });
    }

    return {
      async write(report: Uint8Array): Promise<void> {

        requests += 1;

        const request = { n: requests, atMs: clock, connection };

        written.push({ atMs: clock, connection, report: new Uint8Array(report) });

        // A write the remote holds off returns when the remote takes the report, so the answer is due after that.
        clock += spec.writeMs?.(request) ?? 0;

        if (spec.answers(request)) {
          pending.push({
            atMs: clock + (spec.latencyMs?.(request) ?? 5),
            connection,
            report: versionReply(),
          });
        }

      },
      async read(timeoutMs: number): Promise<Uint8Array | undefined> {

        if (failsAt !== undefined && clock >= failsAt) throw new Error('could not read data from device');

        const due = pending
          .filter((one) => one.connection === connection && one.atMs <= clock + timeoutMs)
          .sort((a, b) => a.atMs - b.atMs)[0];

        if (due === undefined) {
          clock += timeoutMs;
          return undefined;
        }

        pending.splice(pending.indexOf(due), 1);
        clock = Math.max(clock, due.atMs);

        return due.report;

      },
      async close(): Promise<void> {
        // A reply still due on this connection has no handle to arrive at any more.
        for (let i = pending.length - 1; i >= 0; i -= 1) {
          if (pending[i]?.connection === connection) pending.splice(i, 1);
        }
      },
    };

  };

  return {
    open,
    written,
    now: () => clock,
    sleep: async (ms: number) => {
      clock += ms;
    },
  };

}

/** Run the measurement against a fake, collecting its journal. */
async function measure(
  spec: FakeSpec,
  options: { attempts?: number; intervalMs?: number; firstAfterMs?: number; connections?: number } = {},
) {

  const remote = fakeRemote(spec);
  const lines: string[] = [];

  const run: RepeatRun = await repeatVersionRequest(
    remote.open,
    (text) => lines.push(text),
    {
      attempts: 4,
      intervalMs: 2000,
      ...options,
      now: remote.now,
      sleep: remote.sleep,
    },
  );

  return { run, lines, written: remote.written };

}

/** The attempts of one connection that read a version reply, by number. */
function answered(run: RepeatRun, connection: number): number[] {

  return run.attempts
    .filter((attempt) => attempt.connection === connection)
    .filter((attempt) => attempt.replies.some((reply) => reply.kind === 'version'))
    .map((attempt) => attempt.attempt);

}

test('a remote that drops only the first report is silent at the first attempt and answers every other', async () => {

  const { run, lines } = await measure({ answers: (request) => request.n > 1 });

  assert.deepEqual(answered(run, 1), [2, 3, 4]);
  assert.deepEqual(answered(run, 2), [1, 2, 3, 4]);
  assert.deepEqual(lines.slice(-3), [
    'connection 1: 4 request(s), answered 2, 3, 4; silent 1; the longest write 0 ms',
    'connection 2: 4 request(s), answered 1, 2, 3, 4; silent none; the longest write 0 ms',
    'first answered: attempt 1.2, sent at 2000 ms',
  ]);

});

test('silence that ends with time ends on the same connection', async () => {

  // A remote that answers nothing sent before 15 seconds, whatever the connection: ten requests two seconds apart
  // reach it at 0, 2000 and on, so the ninth, at 16000, is the first it answers.
  const { run, lines } = await measure(
    { answers: (request) => request.atMs >= 15000 },
    { attempts: 10 },
  );

  assert.deepEqual(answered(run, 1), [9, 10]);
  assert.deepEqual(answered(run, 2), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(lines.at(-1), 'first answered: attempt 1.9, sent at 16000 ms');

});

test('the control: silence that follows the connection lasts the whole first one and ends with the second', async () => {

  // The outcome the bench would show if the connection itself were the cause. The same series, and the summary
  // has to come out differently from the one above, or the measurement could not tell the two apart.
  const { run, lines } = await measure(
    { answers: (request) => request.connection > 1 },
    { attempts: 10 },
  );

  assert.deepEqual(answered(run, 1), []);
  assert.deepEqual(answered(run, 2), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(lines.at(-1), 'first answered: attempt 2.1, sent at 20000 ms');

});

test('a reply later than the interval is read in the next window, and the summary says two came there', async () => {

  // The first request answered three seconds late and the second at once: both replies land after the second
  // request, so counted by window the first looks silent, and the summary has to say the second window read two.
  const { run, lines } = await measure(
    {
      answers: (request) => request.n <= 2,
      latencyMs: (request) => (request.n === 1 ? 3000 : 5),
    },
    { connections: 1 },
  );

  const second = run.attempts.find((attempt) => attempt.attempt === 2);

  assert.deepEqual(second?.replies.map((reply) => reply.afterMs), [5, 1000]);
  assert.equal(
    lines.at(-2),
    'connection 1: 4 request(s), answered 2; silent 1, 3, 4; the longest write 0 ms; more than one version reply after 2',
  );

});

test('a write the remote holds off is journalled with how long it took, and its answer is still its own', async () => {

  const { run, lines } = await measure(
    {
      answers: () => true,
      writeMs: (request) => (request.n === 1 ? 4000 : 0),
    },
    { connections: 1 },
  );

  const [first, second] = run.attempts;

  assert.equal(first?.writeMs, 4000);
  assert.deepEqual(first?.replies.map((reply) => reply.afterMs), [4005], 'counted from the send, the write included');
  assert.equal(second?.sentAtMs, 6000, 'a whole interval listened for after the write returned');
  assert.ok(lines.includes('attempt 1.1: sent at 0 ms, the write took 4000 ms'));
  assert.equal(lines.at(-2), 'connection 1: 4 request(s), answered 1, 2, 3, 4; silent none; the longest write 4000 ms');

});

test('a read that fails ends its connection, and the next connection is still opened and asked', async () => {

  const { run, lines } = await measure({
    answers: () => true,
    readFailsAt: (connection) => (connection === 1 ? 3000 : undefined),
  });

  const firstConnection = run.attempts.filter((attempt) => attempt.connection === 1);

  assert.equal(firstConnection.length, 2);
  // The fake fails the first read that starts at or after 3000 ms, and its empty reads wait 500 ms each from the
  // answer at 2005, so the failure is met at 3005.
  assert.equal(firstConnection[1]?.failed, 'a read failed at 3005 ms: could not read data from device');
  assert.deepEqual(answered(run, 2), [1, 2, 3, 4]);
  assert.ok(lines.includes('attempt 1.2: answered; a read failed at 3005 ms: could not read data from device'));

});

test('reports waiting before the first request are counted apart from every attempt', async () => {

  const { run, lines } = await measure(
    {
      answers: () => true,
      leftovers: (connection) => (connection === 1 ? 1 : 0),
    },
    { firstAfterMs: 6000, connections: 1 },
  );

  assert.equal(run.connections[0]?.before.length, 1);
  assert.equal(run.attempts[0]?.sentAtMs, 6000);
  assert.deepEqual(answered(run, 1), [1, 2, 3, 4]);
  assert.match(lines.at(-2) ?? '', /; 1 report\(s\) before the first request$/);

});

test('nothing but the bare version request goes out, through the guarded transport a remote is opened with', async () => {

  const remote = fakeRemote({ answers: () => true });
  const opened: Transport[] = [];

  await repeatVersionRequest(
    async () => {
      const guarded = guardMutations(await remote.open());
      opened.push(guarded);
      return guarded;
    },
    () => {},
    {
      attempts: 3,
      now: remote.now,
      sleep: remote.sleep,
    },
  );

  assert.equal(remote.written.length, 6);

  for (const one of remote.written) assert.deepEqual(one.report, getVersionRequest());

  // The control: the same guard refuses the version request's own command with a payload, which on the Harmony 600,
  // 650 and 700 writes the settings store, so passing the bare one above is a statement about that request and not
  // about a guard that lets everything through.
  const settingsWrite = encodeRequest(GET_VERSION, [0xb3, 0x00, 0x00]);

  await assert.rejects(() => (opened[0] as Transport).write(settingsWrite), /refusing to send command 0x10/);

});
