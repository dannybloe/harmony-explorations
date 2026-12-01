/**
 * Start the bench instrument.
 *
 *   node packages/bench/bin/bench.ts [--port 8731]
 *
 * Then open the printed address. The server binds to the loopback address only, so nothing on the
 * network can reach it.
 *
 * **For a learn sitting**, a bench test's learn steps on the infrared monitor at `/ir.html`, or the learn page at
 * `/learn.html` for a learn outside a test, start it with the learn rail's two switches:
 *
 *   HARMONY_ENABLE_WRITES=1 HARMONY_LEARN=1 make bench
 *
 * Started without them both pages say so and offer no learn; the rail reads them when it loads, so they cannot be
 * turned on in a bench that is running.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { IR_ARCHIVE, LAB, load, unitIdentity } from '@freeharmony-sdk/lab';
import { listFileBasedRemotes, unitIdentityFromText } from '@freeharmony-sdk/usb';
import { LEARN_DOOR, WRITES_ENABLED } from '@freeharmony-sdk/usb/rails';

import {
  Bench,
  createServer,
  DEFAULT_PORT,
  HOST,
  IrMonitor,
  IrSessions,
  LearnBench,
  liveDeps,
} from '../src/index.ts';
import {
  BENCH_CONFIGS,
  BENCH_TOUCH_SETS,
  CodeBook,
  irtoolsSource,
  monitorLogPath,
  openSoleLearnRemote,
  runFilePath,
} from '../src/internal.ts';
import { commandLine } from '@freeharmony-sdk/lab/cli';

const cli = commandLine({
  usage: 'usage: node packages/bench/bin/bench.ts [--port 8731]',
  values: ['port'],
  flags: ['port'],
});

// `--port` with nothing after it is NaN rather than the default, as it was before the scripts shared one command
// line reader.
const port = cli.flag('port') ? Number(cli.value('port')) : DEFAULT_PORT;

// The infrared monitor's code book is built on first use, since it parses every bench remote's
// configuration, and its catalogue names follow straight after, which is a full pass over the archive
// and holds the process for several seconds once.
let book: CodeBook | undefined;
// A lab name, or a path inside the lab for a configuration no lab table names: a bench unit's current
// file is a working copy, and naming it would put it in every corpus population the tables feed.
const loadBenchConfig = (name: string): Uint8Array | undefined => {
  if (!name.includes('/')) return load(name);
  if (LAB === undefined) return undefined;
  const path = join(LAB, name);
  return existsSync(path) ? new Uint8Array(readFileSync(path)) : undefined;
};
const codeBook = (): CodeBook => {
  if (book === undefined) {
    book = new CodeBook(loadBenchConfig, BENCH_CONFIGS, IR_ARCHIVE, BENCH_TOUCH_SETS);
    const named = book;
    setTimeout(() => {
      named.nameFromCatalogue();
      process.stdout.write(`infrared monitor: ${named.size} stored frames from ${named.configs.length} configurations`
        + `${named.named ? ', named from the catalogue' : ', no catalogue'}\n`);
    }, 0);
  }
  return book;
};
const monitor = new IrMonitor(irtoolsSource(), codeBook, () => new Date(), monitorLogPath(LAB, new Date()));

const webRoot = fileURLToPath(new URL('../web/', import.meta.url));
const runs = new IrSessions(monitor, () => new Date(), (run) => runFilePath(LAB, run),
  (run) => monitor.publish({ type: 'run', run }));
const tests = fileURLToPath(new URL('../irtests/', import.meta.url));
const bench = new Bench(await liveDeps());

// The bench's learn, for the learn page and the learn steps of a test: the switches as the rail read them, the one
// remote on the cable, the unit's record in the lab, and the monitor's frames to hold a capture against. The cable is
// enumerated for both families a learn opens, the command protocol's and the Harmony 300 and 350's, and a learn opens
// the remote of its unit's protocol; enumerating opens nothing.
const learning = new LearnBench({
  switches: { writes: WRITES_ENABLED, learn: LEARN_DOOR },
  enumerate: async () => {

    const files = await listFileBasedRemotes();

    return [
      ...await bench.remotes(),
      ...files.map((found) => ({
        productId: found.productId,
        product: found.product,
        path: found.path,
        known: false,
        model: undefined,
        architecture: undefined,
      })),
    ];

  },
  open: openSoleLearnRemote,
  identity: (unit) => {
    const stored = unitIdentity(unit);

    return stored === undefined ? undefined : unitIdentityFromText(stored);
  },
  lab: () => LAB,
  listen: () => monitor.start(),
  // Every frame the monitor still holds, not the last 200 the page asks for: a learn of eight sessions of held keys
  // can pass 200 frames, and each session's record lists every frame heard while it ran.
  heard: () => monitor.recent(1000),
  now: () => new Date(),
});

const server = createServer(bench, webRoot, monitor, { runs, tests }, learning);
process.on('SIGINT', () => { monitor.stop(); process.exit(0); });

server.listen(port, HOST, () => {
  const mode = WRITES_ENABLED && LEARN_DOOR
    ? 'reads, and a learn from a learn step or the learn page'
    : 'read only';
  process.stdout.write(`bench on http://${HOST}:${port}\n  ${mode}, and bound to loopback\n`);
  // Built now rather than on the first press, so that press is not the one that waits for it.
  codeBook();
});
