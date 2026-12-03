/**
 * The version request asked again and again on one connection, then on a new one, with every attempt's moment
 * journalled: the measurement behind `bin/read-version-repeat.ts`.
 *
 * **What it is for.** A remote whose USB layer has just started drops the first report a host sends it, read in the
 * firmware, `reference/usb-protocol/transport.md`, "The first report after the USB layer starts". Twice on the bench a
 * second version request on the same connection met silence as well, and a new connection a little later was
 * answered at once. The reading of the remote does not lose a second report, and the host's code does not tell a new
 * connection from a later report, the same page, so what is left is either a remote that stays silent for a while
 * after it starts, whatever the connection, or something that does follow the connection. One series of requests at
 * a fixed interval on one connection, then the same series on a new connection, separates the two: silence that ends
 * part way through the first connection is the remote's time, and silence that lasts the whole first connection and
 * ends with the first request of the second is the connection's.
 *
 * **What it records per attempt**, since the earlier runs recorded too little to say which it was: when the request
 * went out, how long the write itself took, and every report that came back before the next request, with its moment.
 * The write's own duration matters: the remote's hardware holds a report off while its buffer is not handed back, and
 * whether a write then waits or returns is not read for the host's driver, so a write that takes seconds is a remote
 * that is not taking reports, where a quick write met by silence is a remote that took the report and did not answer.
 *
 * **It sends nothing but the bare version request**, `getVersionRequest()`, which the guarded transport `openHarmony`
 * returns already passes as a read; no other command, no payload, nothing that writes. It deliberately does not go
 * through `HarmonyRemote.getVersion`, whose resend would put a second request into an attempt's window and hide the
 * thing being counted.
 *
 * An experiment, not a library function: no application calls it, so it sits beside its script, and its tests drive
 * it against a fake remote with a clock of its own.
 */
import { decodeReply, getVersionRequest } from '../src/protocol.ts';
import type { Transport } from '../src/transport.ts';

/** One report that came back, with the moment it was read. */
export interface RepeatReply {

  /** Milliseconds since the run's zero. */
  atMs: number;

  /** Milliseconds since the attempt it is counted against went out, or since the connection opened. */
  afterMs: number;

  /** The decoded reply's kind, or `undecodable`. */
  kind: string;

  /** The first eight bytes, in hex, as the learn journals show a report. */
  head: string;

}

/** One version request and what followed it until the next one. */
export interface RepeatAttempt {

  connection: number;
  attempt: number;
  sentAtMs: number;
  writeMs: number;

  /** Every report read between this request and the next one, or the end of the connection. */
  replies: RepeatReply[];

  /** Why the connection ended here, when a write or a read failed. */
  failed?: string;

}

/** What one connection saw before its first request: anything left over, and how long the open took. */
export interface RepeatConnection {

  connection: number;
  openedAtMs: number;
  openMs: number;
  before: RepeatReply[];

  /** Why the connection could not be opened, or ended before its first request. */
  failed?: string;

}

export interface RepeatRun {
  connections: RepeatConnection[];
  attempts: RepeatAttempt[];
}

export interface RepeatOptions {

  /** Version requests per connection. */
  attempts?: number;

  /** How long each request is listened for once its write has returned, so also from one request to the next. */
  intervalMs?: number;

  /** How long each connection listens before its first request, as the writer's drain of leftovers does. */
  firstAfterMs?: number;

  /** How many connections, each opened after the one before was closed. */
  connections?: number;

  /** Between closing one connection and opening the next. */
  gapMs?: number;

  /** The longest single read; a reply returns at once whatever this is, so it only bounds a wait. */
  sliceMs?: number;

  /** The clock, in milliseconds. The run's zero is its value when the run starts, unless `zeroMs` is given. */
  now?: () => number;

  /** The clock's value the journal counts from, such as the moment a plugged remote was first seen. */
  zeroMs?: number;

  /** Waits without a connection open, for `gapMs`. */
  sleep?: (ms: number) => Promise<void>;

}

const DEFAULT_ATTEMPTS = 10;
const DEFAULT_INTERVAL_MS = 2000;
const DEFAULT_CONNECTIONS = 2;
const DEFAULT_SLICE_MS = 500;

/** A report as the journal shows it: the first eight bytes in hex. */
function headOf(report: Uint8Array): string {

  return [...report.subarray(0, 8)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join(' ');

}

function kindOf(report: Uint8Array): string {

  try {
    return decodeReply(report).kind;
  } catch {
    return 'undecodable';
  }

}

/** The attempt numbers as a short list, `1, 2, 3`, or `none`. */
function listed(numbers: readonly number[]): string {
  return numbers.length === 0 ? 'none' : numbers.join(', ');
}

function said(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Open, ask, listen, close, `connections` times, and say every step on `line` as it happens, so a run that is stopped
 * part way still leaves its journal. Returns the same record for a caller that wants to judge it.
 *
 * Sends the bare version request only. A write or a read that throws ends that connection, recorded, and the next
 * connection is still tried, since a remote that left the bus and came back is itself a result.
 */
export async function repeatVersionRequest(
  open: () => Promise<Transport>,
  line: (text: string) => void,
  options: RepeatOptions = {},
): Promise<RepeatRun> {

  const {
    attempts = DEFAULT_ATTEMPTS,
    intervalMs = DEFAULT_INTERVAL_MS,
    firstAfterMs = 0,
    connections = DEFAULT_CONNECTIONS,
    gapMs = 0,
    sliceMs = DEFAULT_SLICE_MS,
    now = () => performance.now(),
    sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  } = options;

  const zero = options.zeroMs ?? now();
  const at = (): number => Math.round(now() - zero);
  const run: RepeatRun = { connections: [], attempts: [] };

  line(
    `version request, ${attempts} per connection, ${intervalMs} ms apart, the first after ${firstAfterMs} ms, `
      + `${connections} connection(s) ${gapMs} ms apart; times are ms since the run's zero`,
  );

  for (let connection = 1; connection <= connections; connection += 1) {

    if (connection > 1 && gapMs > 0) await sleep(gapMs);

    const opening = now();
    let transport: Transport;

    try {
      transport = await open();
    } catch (error) {
      run.connections.push({
        connection,
        openedAtMs: at(),
        openMs: Math.round(now() - opening),
        before: [],
        failed: said(error),
      });
      line(`connection ${connection}: could not be opened at ${at()} ms: ${said(error)}`);
      continue;
    }

    const record: RepeatConnection = {
      connection,
      openedAtMs: at(),
      openMs: Math.round(now() - opening),
      before: [],
    };

    run.connections.push(record);
    line(`connection ${connection}: opened at ${record.openedAtMs} ms, the open took ${record.openMs} ms`);

    /**
     * Read until the clock passes `until`, putting every report into `into`, measured from `from`. Answers the read's
     * failure, if one ends the listening.
     */
    const listen = async (
      until: number,
      from: number,
      into: RepeatReply[],
      label: string,
    ): Promise<string | undefined> => {

      for (;;) {

        const remaining = until - now();
        if (remaining <= 0) return undefined;

        let report: Uint8Array | undefined;

        try {
          report = await transport.read(Math.max(1, Math.min(sliceMs, Math.ceil(remaining))));
        } catch (error) {
          return `a read failed at ${at()} ms: ${said(error)}`;
        }

        if (report === undefined) continue;

        const reply: RepeatReply = {
          atMs: at(),
          afterMs: Math.round(now() - from),
          kind: kindOf(report),
          head: headOf(report),
        };

        into.push(reply);
        line(`  ${label}: a ${reply.kind} report at ${reply.atMs} ms, ${reply.afterMs} ms after, ${reply.head}`);

      }

    };

    const opened = now();
    let failed = await listen(opened + firstAfterMs, opened, record.before, 'before the first request');

    if (failed !== undefined) {
      record.failed = failed;
      line(`connection ${connection}: ${failed}`);
    }

    for (let attempt = 1; attempt <= attempts && failed === undefined; attempt += 1) {

      const sending = now();
      const entry: RepeatAttempt = {
        connection,
        attempt,
        sentAtMs: at(),
        writeMs: 0,
        replies: [],
      };

      run.attempts.push(entry);

      try {
        await transport.write(getVersionRequest());
      } catch (error) {
        entry.writeMs = Math.round(now() - sending);
        failed = `the write failed after ${entry.writeMs} ms: ${said(error)}`;
        entry.failed = failed;
        line(`attempt ${connection}.${attempt}: sent at ${entry.sentAtMs} ms; ${failed}`);
        break;
      }

      const written = now();

      entry.writeMs = Math.round(written - sending);
      line(`attempt ${connection}.${attempt}: sent at ${entry.sentAtMs} ms, the write took ${entry.writeMs} ms`);

      // A whole interval from the moment the write returned, so a write the remote held off still gets its own window
      // and its answer is not counted against the next request. The cadence stretches by the write's duration, which
      // the journal shows, since every send carries its own moment. A reply's delay is still counted from the send.
      failed = await listen(
        written + intervalMs,
        sending,
        entry.replies,
        `attempt ${connection}.${attempt}`,
      );

      if (failed !== undefined) entry.failed = failed;

      const answered = entry.replies.some((reply) => reply.kind === 'version');
      const verdict = answered ? 'answered' : 'silent';

      line(`attempt ${connection}.${attempt}: ${verdict}${failed === undefined ? '' : `; ${failed}`}`);

    }

    try {
      await transport.close();
      line(`connection ${connection}: closed at ${at()} ms`);
    } catch (error) {
      line(`connection ${connection}: the close failed at ${at()} ms: ${said(error)}`);
    }

  }

  for (const summary of summarise(run)) line(summary);

  return run;

}

/**
 * The run in a few lines: per connection, which attempts were answered and which were silent, the longest write, and
 * any attempt that read more than one version reply, which is a late answer to an earlier request.
 */
export function summarise(run: RepeatRun): string[] {

  const out: string[] = [];

  for (const connection of run.connections) {

    const mine = run.attempts.filter((attempt) => attempt.connection === connection.connection);

    const versions = (attempt: RepeatAttempt): number => attempt.replies
      .filter((reply) => reply.kind === 'version')
      .length;

    const answered = mine
      .filter((attempt) => versions(attempt) > 0)
      .map((attempt) => attempt.attempt);

    const silent = mine
      .filter((attempt) => versions(attempt) === 0)
      .map((attempt) => attempt.attempt);

    const doubled = mine
      .filter((attempt) => versions(attempt) > 1)
      .map((attempt) => attempt.attempt);

    const longestWrite = Math.max(0, ...mine.map((attempt) => attempt.writeMs));

    out.push(
      `connection ${connection.connection}: ${mine.length} request(s), answered ${listed(answered)}; `
        + `silent ${listed(silent)}; the longest write ${longestWrite} ms`
        + (doubled.length === 0 ? '' : `; more than one version reply after ${listed(doubled)}`)
        + (connection.before.length === 0 ? '' : `; ${connection.before.length} report(s) before the first request`),
    );

  }

  const first = run.attempts.find((attempt) => attempt.replies.some((reply) => reply.kind === 'version'));

  out.push(
    first === undefined
      ? 'no version request was answered'
      : `first answered: attempt ${first.connection}.${first.attempt}, sent at ${first.sentAtMs} ms`,
  );

  return out;

}
