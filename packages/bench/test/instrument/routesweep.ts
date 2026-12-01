/**
 * Every route the bench server answers, called once each against the test kit's fake learner behind the guarded
 * transport, with what each call let through to the fake recorded: the sweep `server.test.ts` runs in a process of
 * its own, with and without the learn rail's two switches, since the rail reads them when `rails.ts` loads.
 *
 * **What it records is what got past the guard**, the reports the fake was handed, so a route that reached a write,
 * an erase, a settings write, a write of data memory, a restart or the cache drop would show its command here whatever
 * path it took. Every route of the source's table is called, read off `server.ts` the way the route table test reads
 * it, so a route added later is swept without being named here.
 *
 * **A learn on a Harmony 300** opens the test kit's fake file learner instead, behind the guard `openFileBasedRemote`
 * returns, `guardFileProtocol`, since that family's learn goes over the file protocol: every other route still opens
 * the command protocol's fake, and what the file learner was sent and logged is returned beside the routes, since the
 * command protocol's reading of a report as a read does not apply to it.
 *
 * Not a test file itself, so the runner does not pick it up; a module because the sweep runs in another process.
 */
import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';

import {
  fileLearner,
  learner,
  reportsOf,
  streamOf,
  EDGES,
  FIRST_CYCLE,
  NEC,
  QUICK,
  UNIT,
} from '@freeharmony-sdk/testkit/fake-learner';
import { HarmonyRemote, type Transport } from '@freeharmony-sdk/usb';
import { guardFileProtocol, guardMutations } from '@freeharmony-sdk/usb/internal';
import { isReadOnlyReport } from '@freeharmony-sdk/usb/protocol';
import { LEARN_DOOR, WRITES_ENABLED } from '@freeharmony-sdk/usb/rails';

import { Bench, HOST, IrMonitor, IrSessions, LearnBench, createServer } from '../../src/index.ts';

const WEB_ROOT = fileURLToPath(new URL('../../web/', import.meta.url));

/** The routes the server's source declares, `METHOD /path`, as the route table test reads them. */
export function declaredRoutes(): string[] {

  const source = readFileSync(new URL('../../src/server.ts', import.meta.url), 'utf8');

  return [...source.matchAll(/req\.method === '(\w+)' && url\.pathname === '([^']+)'/g)]
    .map(([, method, path]) => `${method} ${path}`)
    .sort();

}

/** The NEC frame the fake learner hears, as the infrared receiver's listener prints a frame: marks plus, spaces minus. */
const NEC_LINE = NEC.map((us, at) => `${at % 2 === 0 ? '+' : '-'}${us}`).join(' ');

/**
 * What one sweep found: per route, the commands that reached the fake that are not reads, and the learn's outcome;
 * and on a learn of a Harmony 300, what the fake file learner logged, every report the guard let through to it, and
 * how many of them came before the learn's start.
 */
export interface Swept {
  readonly switches: { readonly writes: boolean; readonly learn: boolean };
  readonly routes: Readonly<Record<string, readonly string[]>>;
  readonly outcome: unknown;
  readonly file?: {
    readonly log: readonly string[];
    readonly sent: readonly (readonly number[])[];
    readonly beforeLearn: number;
  };
}

/**
 * Calls every declared route once, the learn's start last for `unit`, and waits for the learn to end; files into
 * `lab`. A learn unit of the file protocol, `h300`, learns on the fake file learner; any other on the fake learner.
 */
export async function sweep(lab: string, unit = 'h650'): Promise<Swept> {

  const fake = learner({ heard: reportsOf(streamOf(FIRST_CYCLE, EDGES, NEC, 0)) });
  const passed: Uint8Array[] = [];

  // The Harmony 300's fake, heard the same press, and what its guard let through to it.
  const file = fileLearner({ heard: streamOf(FIRST_CYCLE, EDGES, NEC, 0) });
  const filePassed: Uint8Array[] = [];
  const fileRecorder: Transport = {
    write: async (report) => {
      filePassed.push(Uint8Array.from(report));
      await file.transport.write(report);
    },
    read: (ms) => file.transport.read(ms),
    close: async () => {},
  };

  // What the guard let through, on its way to the fake: the place a command that is not a read would show.
  const recorder: Transport = {
    write: async (report) => {
      passed.push(Uint8Array.from(report));
      await fake.transport.write(report);
    },
    read: (ms) => fake.transport.read(ms),
    close: async () => {},
  };

  // Every route that opens a remote opens this one, through the guard, as `openHarmony` hands one out.
  const opened = (): Transport => guardMutations(recorder);
  const bench = new Bench({
    listRemotes: async () => [{ productId: 0xc122, product: 'Harmony 650', path: 'p' }],
    openRemote: async () => {
      const remote = new HarmonyRemote(opened(), { timeoutMs: 1, idlePolls: 2, architecture: 14 });

      return {
        getVersion: () => remote.getVersion(),
        readFlash: (address: number, count: number) => remote.readFlash(address, count),
        close: () => remote.close(),
      };
    },
    configNames: () => [],
    loadConfig: () => undefined,
    labRoot: () => undefined,
    now: () => new Date(),
  });

  let feed: (line: string) => void = () => {};
  const source = {
    start(onLine: (line: string) => void) {
      feed = onLine;
    },
    stop() {},
  };
  const monitor = new IrMonitor(source, () => ({ match: () => [], guess: () => [] }), () => new Date(), undefined);
  const runs = new IrSessions(monitor, () => new Date(), () => undefined, () => {});
  const learning = new LearnBench({
    switches: { writes: WRITES_ENABLED, learn: LEARN_DOOR },
    enumerate: () => bench.remotes(),
    // The remote of the unit's protocol, as the bench's own open chooses it.
    open: async (learning) => (learning === 'h300' ? guardFileProtocol(fileRecorder) : opened()),
    identity: () => UNIT,
    lab: () => lab,
    // The monitor hears the press the fake learner is given, as the Flirc would beside the remote.
    listen: () => {
      monitor.start();
      feed('+1000000');
      feed(NEC_LINE);
    },
    heard: () => monitor.recent(),
    now: () => new Date(),
    session: { ...QUICK, listenMs: 100 },
  });

  const server = createServer(bench, WEB_ROOT, monitor, { runs, tests: WEB_ROOT }, learning);
  await new Promise<void>((resolve) => server.listen(0, HOST, resolve));

  const { port } = server.address() as AddressInfo;
  const base = `http://${HOST}:${port}`;
  const routes: Record<string, string[]> = {};
  const body = JSON.stringify({
    productId: 0xc122,
    label: 'sweep',
    name: 'sweep',
    unit,
    kind: 'recording',
  });

  const call = async (route: string): Promise<void> => {
    const [method, path] = route.split(' ') as [string, string];
    const before = passed.length;
    const stop = new AbortController();
    // The event stream never ends by itself; it is read for a moment and let go.
    const timer = setTimeout(() => stop.abort(), 300);

    try {
      const response = await fetch(`${base}${path}?config=sweep&page=0`, {
        method,
        signal: stop.signal,
        ...(method === 'POST' ? { headers: { 'content-type': 'application/json' }, body } : {}),
      });
      await response.text();
    } catch {
      // An aborted stream, or a route that refused: what matters is what reached the fake.
    } finally {
      clearTimeout(timer);
    }

    routes[route] = passed
      .slice(before)
      .filter((report) => !isReadOnlyReport(report))
      .map((report) => (report[0] as number).toString(16));
  };

  try {
    const all = declaredRoutes();

    for (const route of all.filter((one) => one !== 'POST /api/learn/start')) await call(route);

    const beforeLearn = filePassed.length;

    await call('POST /api/learn/start');

    // The start returns at once; the learn runs on, and what it sends is counted against the start.
    const before = passed.length - routes['POST /api/learn/start']!.length;
    let view: { running: boolean; outcome?: unknown } = { running: true };

    for (let tries = 0; tries < 100 && view.running; tries += 1) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      view = await (await fetch(`${base}/api/learn`)).json() as typeof view;
    }

    routes['POST /api/learn/start'] = passed
      .slice(before)
      .filter((report) => !isReadOnlyReport(report))
      .map((report) => (report[0] as number).toString(16));

    return {
      switches: { writes: WRITES_ENABLED, learn: LEARN_DOOR },
      routes,
      outcome: view.outcome,
      ...(unit === 'h300' ? {
        file: {
          log: file.log,
          sent: filePassed.map((report) => [...report]),
          beforeLearn,
        },
      } : {}),
    };
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

}
