/**
 * The server, started on a real socket and fetched from.
 *
 * Port 0 so the operating system picks a free one and the suite never collides with a bench that
 * somebody left running.
 *
 * The tests that matter most here are the negative ones. A listening port is a concession this
 * project makes for a bench tool, so the shape of what it exposes is a safety property: loopback
 * only, no route that writes, and no way to walk out of the web directory.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AddressInfo } from 'node:net';

import { Bench, createServer, HOST, IrMonitor, IrSessions, LearnBench, type BenchDeps } from '../../src/index.ts';
import { runFilePath } from '../../src/irsession.ts';
import { FILE_LEARN_HANDLE } from '@freeharmony-sdk/testkit/fake-learner';
import { fileLearnReports } from '@freeharmony-sdk/usb/rails';

const WEB_ROOT = fileURLToPath(new URL('../../web/', import.meta.url));

function deps(): BenchDeps {
  return {
    async listRemotes() {
      return [{ productId: 0xc122, product: 'Harmony Remote 0-0.2.0', path: 'p' }];
    },
    async openRemote() {
      return {
        async getVersion() {
          return Uint8Array.from([2, 17, 28, 21, 224, 71, 12, 2, 0, 0, 2, 2]);
        },
        async readFlash() {
          throw new Error('not in this fixture');
        },
        async close() {},
      };
    },
    configNames: () => [],
    loadConfig: () => undefined,
    labRoot: () => undefined,
    now: () => new Date('2026-08-06T12:00:00.000Z'),
  };
}

/** `fetch` answers `unknown`, and every assertion below is about a field of the reply. */
async function getJson(url: string, init?: RequestInit): Promise<any> {
  const response = init === undefined ? await fetch(url) : await fetch(url, init);
  return response.json();
}

async function withServer(run: (base: string) => Promise<void>): Promise<void> {
  const server = createServer(new Bench(deps()), WEB_ROOT);
  await new Promise<void>((resolve) => server.listen(0, HOST, resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await run(`http://${HOST}:${port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('it binds to loopback and not to anything else', async () => {
  await withServer(async (base) => {
    const server = new URL(base);
    assert.equal(server.hostname, '127.0.0.1');
    const response = await fetch(`${base}/api/remotes`);
    assert.equal(response.status, 200);
  });
});

test('both pages and their assets are served, and nothing above them is', async () => {
  await withServer(async (base) => {
    for (const path of ['/', '/app.js', '/app.css', '/dom.js', '/ir.html', '/ir.js', '/ir.css', '/learn.html', '/learn.js', '/learn.css', '/learnwords.js']) {
      const response = await fetch(base + path);
      assert.equal(response.status, 200, path);
    }
    // The process can see the whole lab directory, so a path that climbs out of the web root is
    // the difference between a bench tool and a file server for somebody's config dumps.
    for (const path of ['/../src/server.ts', '/..%2f..%2fpackage.json', '/../../../etc/hosts']) {
      const response = await fetch(base + path);
      assert.equal(response.status, 404, path);
    }
  });
});

test('the route table is read out of the source, and the routes but the learn reach no remote but by reads', async () => {
  // **The count is enumerated now, and it was never six.** This was called `six reads and nothing
  // that writes`, asserted neither the count nor the table, and checked "nothing that writes" by
  // 404ing four guessed names, which cannot see a write route somebody adds under a fifth name. The
  // table is read out of the source, so a new route has to be added here on purpose.
  const source = readFileSync(new URL('../../src/server.ts', import.meta.url), 'utf8');
  const declared = [...source.matchAll(/req\.method === '(\w+)' && url\.pathname === '([^']+)'/g)]
    .map(([, method, path]) => `${method} ${path}`)
    .sort();
  assert.deepEqual(declared, [
    'GET /api/configs',
    'GET /api/ir/events',
    'GET /api/ir/recent',
    'GET /api/ir/run',
    'GET /api/ir/tests',
    'GET /api/learn',
    'GET /api/log',
    'GET /api/remotes',
    'GET /api/screen',
    'GET /api/variants',
    'GET /favicon.png',
    'POST /api/identify',
    'POST /api/inventory',
    'POST /api/ir/run/mark',
    'POST /api/ir/run/next',
    'POST /api/ir/run/start',
    'POST /api/ir/run/stop',
    'POST /api/learn/start',
    'POST /api/learn/stop',
    'POST /api/read',
  ]);
  // A POST here is a browser handing over arguments, not a write to a remote: `/api/read` reads flash,
  // `/api/identify` reads the version block and `/api/inventory` parses a file the lab already
  // holds. Nothing in `packages/bench` reaches a write path, and `packages/usb`'s rails are what
  // would refuse it if it did. The seven infrared routes were added on 1 October 2026 and touch no
  // remote at all: they listen to a receiver, and the three run routes keep a run and file it in the
  // lab when it stops, the same kind of filing `/api/read` does.
  assert.equal(declared.filter((one) => /write|erase|command/i.test(one)).length, 0);

  await withServer(async (base) => {
    const remotes = await getJson(`${base}/api/remotes`);
    assert.equal(remotes[0].architecture, 14);

    const identity = await getJson(`${base}/api/identify`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ productId: 0xc122 }),
    });
    assert.equal(identity.fields.length, 12);

    const log = await getJson(`${base}/api/log`);
    assert.equal(log[0].what, 'GET_VERSION');

    // The two config routes need no hardware, and the fixture's lab is empty, so the honest answer
    // is an empty list and a refusal rather than an error.
    assert.deepEqual(await getJson(`${base}/api/configs`), []);
    const missing = await fetch(`${base}/api/inventory`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: '' }),
    });
    assert.equal(missing.status, 400);
    const absent = await fetch(`${base}/api/inventory`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'one_config' }),
    });
    assert.equal(absent.status, 500, 'a config the lab does not have is an error, not an empty view');

    // The screen route is a GET because a browser has to name it in an `img` tag, so it is the one
    // route whose refusals are worth checking here: no name is a 400 and an absent config is a 500,
    // and neither returns an image.
    const noName = await fetch(`${base}/api/screen`);
    assert.equal(noName.status, 400);
    const noConfig = await fetch(`${base}/api/screen?config=one_config&page=0`);
    assert.equal(noConfig.status, 500);
    assert.notEqual(noConfig.headers.get('content-type'), 'image/png');

    const noVariants = await fetch(`${base}/api/variants`);
    assert.equal(noVariants.status, 400);

    // There is no generic command endpoint, which is the rail: a page that is broken, or a script
    // somebody points at this port, cannot express a write because no route accepts one.
    for (const path of ['/api/write', '/api/erase', '/api/command', '/api/writeFlash']) {
      const response = await fetch(base + path, { method: 'POST' });
      assert.equal(response.status, 404, path);
    }
  });
});

test('a read without a label is refused rather than filed under nothing', async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/read`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ productId: 0xc122, label: '  ' }),
    });
    assert.equal(response.status, 400);
    const body = (await response.json()) as { message: string };
    assert.match(body.message, /label is required/);
  });
});

test('a failing read ends the stream with an error line rather than hanging', async () => {
  await withServer(async (base) => {
    // labRoot is undefined in this fixture, so the read refuses. The page has to be told.
    const response = await fetch(`${base}/api/read`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ productId: 0xc122, label: 'x' }),
    });
    assert.equal(response.status, 200, 'the stream opened before the failure was known');
    const lines = (await response.text()).trim().split('\n').map((l) => JSON.parse(l));
    assert.equal(lines.at(-1).type, 'error');
    assert.match(lines.at(-1).message, /no lab directory/);
  });
});

test('the page\'s content security policy covers every kind of thing the page loads', async () => {
  // The cheap half of the lesson behind `page.test.ts`, and the half that runs without a browser. A
  // policy is enforced by the browser alone, so a missing directive is invisible to every fetch: with
  // `default-src 'none'` and no `img-src`, every drawn screen was blocked and every test still passed.
  //
  // So this reads the page and demands a directive for each kind of resource it actually references.
  // Add an `audio` tag to the page and this fails until the policy mentions it.
  for (const page of ['index.html', 'ir.html', 'learn.html']) checkPolicy(page);
});

/** One page's policy against what that page loads. */
function checkPolicy(page: string): void {
  const html = readFileSync(join(WEB_ROOT, page), 'utf8');
  const policy = /content="([^"]*default-src[^"]*)"/.exec(html)?.[1];
  assert.ok(policy !== undefined, `${page} has no policy at all`);
  const directives = new Map(policy.split(';').map((one) => {
    const [name, ...sources] = one.trim().split(/\s+/);
    return [name as string, sources];
  }));
  assert.deepEqual(directives.get('default-src'), ["'none'"], `${page}: the default has to be nothing`);
  const needed: Array<[RegExp, string]> = [
    [/<img\b/, 'img-src'],
    [/<script\b/, 'script-src'],
    [/<link[^>]+stylesheet/, 'style-src'],
    [/<audio\b/, 'media-src'],
    [/<video\b/, 'media-src'],
    [/<iframe\b/, 'frame-src'],
  ];
  for (const [pattern, directive] of needed) {
    if (!pattern.test(html)) continue;
    assert.ok(directives.has(directive),
      `${page} uses ${pattern.source} and its policy has no ${directive}`);
    assert.deepEqual(directives.get(directive), ["'self'"], `${directive} should be 'self' alone`);
  }
  // And the two escapes that would make the policy decorative. The page test polls with a passed
  // function rather than an evaluated string precisely so that `unsafe-eval` is not needed.
  assert.ok(!policy.includes('unsafe-'), `${page}: no unsafe source is allowed`);
  // The icon is a route rather than a data URI, which is what lets img-src stay at 'self'.
  assert.match(html, /<link rel="icon" href="\/favicon\.png"/, page);
}

test('the icon is drawn by the server, so nothing asks for a file that is not there', async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/favicon.png`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'image/png');
    const bytes = new Uint8Array(await response.arrayBuffer());
    assert.deepEqual([...bytes.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47]);
    // Sixteen square, which is what the IHDR states.
    const view = new DataView(bytes.buffer);
    assert.equal(view.getUint32(16), 16);
    assert.equal(view.getUint32(20), 16);
  });
});

test('the infrared routes run a test over HTTP, and a bench without a receiver says it has none', async () => {
  // Without a monitor the infrared routes answer 404 with a reason rather than starting anything.
  await withServer(async (base) => {
    for (const path of ['/api/ir/recent', '/api/ir/tests', '/api/ir/run']) {
      const response = await fetch(base + path);
      assert.equal(response.status, 404, path);
    }
  });

  const dir = mkdtempSync(join(tmpdir(), 'bench-ir-'));
  try {
    writeFileSync(join(dir, 'two-steps.json'), JSON.stringify({
      name: 'Two steps',
      steps: [{ instruction: 'Press Off' }, { instruction: 'Start TV kijken' }],
    }));
    // A listener that never hears anything: the routes are about the run, not about the receiver.
    const silent = { start() {}, stop() {} };
    const monitor = new IrMonitor(silent, () => ({ match: () => [], guess: () => [] }), () => new Date(), undefined);
    const runs = new IrSessions(monitor, () => new Date('2026-10-01T06:00:00.000Z'), () => undefined, () => {});
    const server = createServer(new Bench(deps()), WEB_ROOT, monitor, { runs, tests: dir });
    await new Promise<void>((resolve) => server.listen(0, HOST, resolve));
    const { port } = server.address() as AddressInfo;
    const base = `http://${HOST}:${port}`;
    const post = (path: string, body: unknown) => fetch(base + path, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    const postJson = async (path: string, body: unknown): Promise<any> => (await post(path, body)).json();
    try {
      assert.deepEqual((await getJson(`${base}/api/ir/tests`)).map((one: { id: string }) => one.id), ['two-steps']);
      assert.equal(await getJson(`${base}/api/ir/run`), null);
      assert.equal((await post('/api/ir/run/start', { kind: 'test', test: 'no-such-test' })).status, 400);

      const started = await postJson('/api/ir/run/start', { kind: 'test', test: 'two-steps' });
      assert.equal(started.name, 'Two steps');
      // A second start while one is open is refused, not a second run.
      assert.equal((await post('/api/ir/run/start', { kind: 'recording', name: 'x' })).status, 500);
      // A step marked wrong keeps the person's words, and empty text takes the mark off.
      assert.equal((await postJson('/api/ir/run/mark', { text: ' no page counter ' })).steps[0].problem, 'no page counter');
      assert.equal((await postJson('/api/ir/run/mark', { text: '' })).steps[0].problem, undefined);
      await postJson('/api/ir/run/mark', { text: 'wrong title' });
      const next = await postJson('/api/ir/run/next', {});
      assert.equal(next.current, 1);
      assert.equal(next.steps[0].problem, 'wrong title');
      assert.equal(next.steps[1].problem, undefined);
      // Next on the last step is the end of the test.
      const done = await postJson('/api/ir/run/next', {});
      assert.ok(done.endedAt !== undefined);
      assert.equal((await getJson(`${base}/api/ir/run`)).endedAt, done.endedAt);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------------------------------
// The learn page: the one route that reaches a command which is not a read, and only through the learn
// ---------------------------------------------------------------------------------------------------

const SWEEP = fileURLToPath(new URL('./routesweep.ts', import.meta.url)).replaceAll('\\', '/');

/**
 * Runs the sweep of every route in a process of its own, with `env` on top of this one's, the learn's start for
 * `unit`, and returns what it found.
 */
function sweepWith(env: Record<string, string>, lab: string, unit = 'h650'): {
  switches: { writes: boolean; learn: boolean };
  routes: Record<string, string[]>;
  file?: { log: string[]; sent: number[][]; beforeLearn: number };
  outcome?: {
    result: string;
    capture?: { carrierHz: number; flashes: number };
    monitor?: { number?: string };
    captureNumbers?: string[];
    agrees?: boolean;
    record?: string;
  };
} {

  // The switches are taken out of the environment first, so the run without them is without them whatever this
  // process was started with.
  const base = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('HARMONY_')));
  const output = execFileSync(
    process.execPath,
    ['--input-type=module', '--eval', `
      import { sweep } from '${SWEEP}';
      console.log(JSON.stringify(await sweep(${JSON.stringify(lab)}, ${JSON.stringify(unit)})));
    `],
    { env: { ...base, ...env }, encoding: 'utf8' },
  );

  return JSON.parse(output);

}

test('every route swept with the learn switches set: only the learn start reaches past a read, and only to start learn, 0x70, 0x80 and stop learn, once a press', () => {

  const lab = mkdtempSync(join(tmpdir(), 'bench-sweep-'));

  try {
    const swept = sweepWith({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, lab);

    assert.deepEqual(swept.switches, { writes: true, learn: true });
    // Every route of the table was called, so a route added later is in the sweep without being named here.
    assert.equal(Object.keys(swept.routes).length, 20);

    for (const [route, commands] of Object.entries(swept.routes)) {
      if (route === 'POST /api/learn/start') continue;
      assert.deepEqual(commands, [], `${route} reached a command that is not a read`);
    }

    // The learn's start and its stop between start learn and stop learn, and nothing else: no flash write or erase, no
    // settings write, no write of data memory, no restart and no cache drop, from this route or any other. The `a3`
    // are the restart command with the learn entry points alone, which the rail holds byte for byte. Two sessions,
    // since the fake hears the same code at each press and a code is kept once two presses agree.
    assert.deepEqual(swept.routes['POST /api/learn/start'], ['a3', '70', '80', 'a3', 'a3', '70', '80', 'a3']);

    // The learn came back with the code the fake was given, beside the frame the monitor heard, read as the same number.
    assert.equal(swept.outcome?.result, 'agreed');
    assert.equal(swept.outcome?.capture?.flashes, 34);
    assert.equal(swept.outcome?.monitor?.number, '20df10ef');
    assert.deepEqual(swept.outcome?.captureNumbers, ['20df10ef']);
    assert.equal(swept.outcome?.agrees, true);

    // Filed as the learn script files it: each session, the run naming them, with the monitor's frame and the
    // comparison beside the kept code, and the journal.
    const filed = readdirSync(join(lab, 'reads'));
    assert.equal(filed.filter((name) => /-h650-learn-\d\.json$/.test(name)).length, 2);
    assert.equal(filed.filter((name) => name.endsWith('-h650-learn-run.json')).length, 1);
    assert.equal(filed.filter((name) => name.endsWith('-h650-learn-journal.txt')).length, 1);

    const record = JSON.parse(readFileSync(swept.outcome?.record ?? '', 'utf8')) as {
      result: string;
      agreed: number[];
      monitor: { number: string };
      captureNumbers: string[];
      agrees: boolean;
    };
    assert.equal(record.result, 'agreed');
    assert.deepEqual(record.agreed, [1, 2]);
    assert.equal(record.monitor.number, '20df10ef');
    assert.equal(record.agrees, true);
  } finally {
    rmSync(lab, { recursive: true, force: true });
  }

});

test('every route swept without the switches: none reaches past a read, and the learn start is refused before it opens', () => {

  const lab = mkdtempSync(join(tmpdir(), 'bench-sweep-'));

  try {
    const swept = sweepWith({}, lab);

    assert.deepEqual(swept.switches, { writes: false, learn: false });

    for (const [route, commands] of Object.entries(swept.routes)) {
      assert.deepEqual(commands, [], `${route} reached a command that is not a read`);
    }

    assert.equal(swept.outcome, undefined);
  } finally {
    rmSync(lab, { recursive: true, force: true });
  }

});

test('every route swept with the learn switches set and a Harmony 300 to learn: the learn start reaches it over the file protocol, two reads and its four reports a press, and no other route reaches it', () => {

  const lab = mkdtempSync(join(tmpdir(), 'bench-sweep-'));

  try {
    const swept = sweepWith({ HARMONY_ENABLE_WRITES: '1', HARMONY_LEARN: '1' }, lab, 'h300');

    assert.deepEqual(swept.switches, { writes: true, learn: true });
    assert.equal(Object.keys(swept.routes).length, 20);

    // Every route but the learn start reaches the command protocol's fake with reads alone, as with the Harmony 650,
    // and the learn start reaches that fake with nothing at all: the Harmony 300 is learned on its own family's fake.
    for (const [route, commands] of Object.entries(swept.routes)) {
      assert.deepEqual(commands, [], `${route} reached a command that is not a read`);
    }

    // Nothing reached the Harmony 300's fake before the learn's start; then its identity file and /sys/guid were read
    // once, and each of two sessions was the open of /ir/ir_cap, one read of its handle, the stop and the close.
    const file = swept.file;
    const session = ['open /ir/ir_cap', 'start', 'stop', 'close /ir/ir_cap'];

    assert.equal(file?.beforeLearn, 0);
    assert.deepEqual(file?.log, [
      'ping',
      'open /sys/sysinfo',
      'read /sys/sysinfo',
      'close /sys/sysinfo',
      'ping',
      'open /sys/guid',
      'read /sys/guid',
      'close /sys/guid',
      ...session,
      ...session,
    ]);

    // And the eight reports of the two sessions are the file learn rail's four, byte for byte, each session in order.
    const four = fileLearnReports(FILE_LEARN_HANDLE);
    assert.deepEqual(file?.sent.slice(-8), [...four, ...four]);

    // The learn came back with the code the fake was given, beside the frame the monitor heard, read as the same number.
    assert.equal(swept.outcome?.result, 'agreed');
    assert.equal(swept.outcome?.capture?.flashes, 34);
    assert.equal(swept.outcome?.monitor?.number, '20df10ef');
    assert.deepEqual(swept.outcome?.captureNumbers, ['20df10ef']);
    assert.equal(swept.outcome?.agrees, true);

    // Filed as a learn on the Harmony 650 is: each session, the run naming them, and the journal, under the unit's name.
    const filed = readdirSync(join(lab, 'reads'));
    assert.equal(filed.filter((name) => /-h300-learn-\d\.json$/.test(name)).length, 2);
    assert.equal(filed.filter((name) => name.endsWith('-h300-learn-run.json')).length, 1);
    assert.equal(filed.filter((name) => name.endsWith('-h300-learn-journal.txt')).length, 1);

    const record = JSON.parse(readFileSync(swept.outcome?.record ?? '', 'utf8')) as {
      unit: string;
      firmware: string;
      skin: number;
      result: string;
      agreed: number[];
    };
    assert.equal(record.unit, 'h300');
    assert.equal(record.firmware, '1.4.0');
    assert.equal(record.skin, 79);
    assert.equal(record.result, 'agreed');
    assert.deepEqual(record.agreed, [1, 2]);
  } finally {
    rmSync(lab, { recursive: true, force: true });
  }

});

test('every route swept without the switches and a Harmony 300 to learn: nothing but reads reaches either fake, and the learn is refused at the open', () => {

  const lab = mkdtempSync(join(tmpdir(), 'bench-sweep-'));

  try {
    const swept = sweepWith({}, lab, 'h300');

    assert.deepEqual(swept.switches, { writes: false, learn: false });

    for (const [route, commands] of Object.entries(swept.routes)) {
      assert.deepEqual(commands, [], `${route} reached a command that is not a read`);
    }

    // The page refuses the start before anything opens, so the Harmony 300's fake was sent nothing.
    assert.deepEqual(swept.file?.log, []);
    assert.equal(swept.outcome, undefined);
  } finally {
    rmSync(lab, { recursive: true, force: true });
  }

});

test('the bench reaches the SDK\'s learn and nothing else that is not a read, by what its sources import', () => {

  // The sweep above sees what the routes did with one fake; this sees what the sources could do. The bench imports
  // from the write subpath and the rails exactly the learn and the two switches it shows, and names no write, erase,
  // settings write, data memory write, restart or cache drop anywhere in its source.
  const dir = fileURLToPath(new URL('../../src/', import.meta.url));
  const imported = new Set<string>();
  const named: string[] = [];

  for (const file of readdirSync(dir).filter((name) => name.endsWith('.ts'))) {
    const text = readFileSync(join(dir, file), 'utf8');

    for (const match of text.matchAll(/import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*'@freeharmony-sdk\/usb\/(write|rails)'/g)) {
      for (const name of (match[1] as string).split(',')) {
        const clean = name.replace(/\btype\b/, '').trim();
        if (clean !== '') imported.add(`${match[2]}:${clean}`);
      }
    }

    for (const word of ['writeFlash', 'eraseFlash', 'writeSettings', 'writeRam', 'writeConfiguration', 'invalidate', 'reset(', 'writeBlock', 'stageFirmware']) {
      if (text.includes(word)) named.push(`${file}: ${word}`);
    }
  }

  assert.deepEqual([...imported].sort(), [
    'write:AgreedLearnEvent',
    'write:AgreedLearnOutcome',
    'write:AgreedLearnRunResult',
    'write:LEARN_UNITS',
    'write:LearnAgain',
    'write:LearnAttention',
    'write:LearnDisconnect',
    'write:LearnEvent',
    'write:LearnOptions',
    'write:LearnRunPhase',
    'write:LearnRunRefused',
    'write:LearnRunResult',
    'write:learnAgreedCode',
    'write:learnOneCode',
  ]);
  assert.deepEqual(named, []);

});

test('the learn routes say when learning is off, refuse a start then, and a bench without them answers 404', async () => {

  // Without a learn bench, as a bench built before the learn page is.
  await withServer(async (base) => {
    assert.equal((await fetch(`${base}/api/learn`)).status, 404);
  });

  let opened = 0;
  const learning = new LearnBench({
    switches: { writes: true, learn: false },
    enumerate: async () => [],
    open: async () => {
      opened += 1;
      throw new Error('the test never opens a remote');
    },
    identity: () => undefined,
    lab: () => undefined,
    listen: () => {},
    heard: () => [],
    now: () => new Date(),
  });
  const server = createServer(new Bench(deps()), WEB_ROOT, undefined, undefined, learning);
  await new Promise<void>((resolve) => server.listen(0, HOST, resolve));
  const { port } = server.address() as AddressInfo;
  const base = `http://${HOST}:${port}`;

  try {
    const view = await getJson(`${base}/api/learn`);
    assert.equal(view.enabled, false);
    assert.match(view.disabled, /HARMONY_ENABLE_WRITES=1 and HARMONY_LEARN=1/);
    assert.deepEqual(view.units, [
      { unit: 'h650', model: 'Harmony 650' },
      { unit: 'h600', model: 'Harmony 600' },
      { unit: 'h700', model: 'Harmony 700' },
      { unit: 'h665', model: 'Harmony 665' },
      { unit: 'one_spare', model: 'Harmony One' },
      { unit: 'h300', model: 'Harmony 300' },
      { unit: 'h350', model: 'Harmony 350' },
      { unit: 'touch', model: 'Harmony Touch' },
    ]);
    assert.equal(view.running, false);

    const start = await fetch(`${base}/api/learn/start`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ unit: 'h650' }),
    });
    assert.equal(start.status, 409);
    assert.match((await start.json() as { message: string }).message, /started without/);
    assert.equal(opened, 0);

    // A stop with nothing running changes nothing.
    assert.equal((await getJson(`${base}/api/learn/stop`, { method: 'POST' })).running, false);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

});

test('a learn started through the learn routes while a test\'s learn step is open is kept on that step, and in the run file the stop writes', async () => {

  // The infrared page starts a learn through the learn page's own route, so a learn step adds no route and reaches
  // the remote through the same gate; what the server adds is telling the test runs, which keep the learn on the step
  // it was started in. The learn is handed in, no remote and no rail, and ends at once with a code kept.
  const lab = mkdtempSync(join(tmpdir(), 'bench-learnstep-'));

  try {
    mkdirSync(join(lab, 'reads'));
    writeFileSync(join(lab, 'learn-step.json'), JSON.stringify({
      name: 'A learn step',
      steps: [{
        instruction: 'Start learning → Spare One: Mute, at each press now',
        learn: { unit: 'h650', sender: 'the spare One', command: 'LG TV Mute', number: '20DF10EF' },
      }],
    }));

    const silent = { start() {}, stop() {} };
    const monitor = new IrMonitor(silent, () => ({ match: () => [], guess: () => [] }), () => new Date(), undefined);
    const runs = new IrSessions(monitor, () => new Date('2026-10-01T06:00:00.000Z'), (run) => runFilePath(lab, run), () => {});
    const capture = {
      carrierHz: 37999,
      periodUs: 26.3,
      edges: 342,
      durations: [9000, 4500, 560],
      quietAfterUs: 0,
      cutInAFlash: false,
    };
    const learning = new LearnBench({
      switches: { writes: true, learn: true },
      enumerate: async () => [],
      open: async () => {
        throw new Error('the test never opens a remote');
      },
      identity: () => new Uint8Array(64),
      lab: () => lab,
      listen: () => {},
      heard: () => [],
      now: () => new Date(),
      learn: async () => {
        const outcome = {
          result: 'agreed' as const,
          message: 'Presses 1 and 2 agree; the code of press 1 is kept.',
          capture,
          agreed: [1, 2] as const,
          kept: 1,
          presses: 2,
          sessions: 2,
        };
        const session = (press: number) => ({
          result: { firmware: '0.2', skin: 72, outcome: { result: 'captured' as const } },
          press,
        });

        return {
          result: { firmware: '0.2', skin: 72, sessions: [session(1), session(2)], capture, outcome },
          journal: join(lab, 'reads', 'x-journal.txt'),
          sessions: [join(lab, 'reads', 'x-learn-1.json'), join(lab, 'reads', 'x-learn-2.json')],
          record: join(lab, 'reads', 'x-learn-run.json'),
        };
      },
    });
    const server = createServer(new Bench(deps()), WEB_ROOT, monitor, { runs, tests: lab }, learning);
    await new Promise<void>((resolve) => server.listen(0, HOST, resolve));
    const { port } = server.address() as AddressInfo;
    const base = `http://${HOST}:${port}`;
    const post = async (path: string, body: unknown): Promise<any> => (await fetch(base + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })).json();

    try {
      await post('/api/ir/run/start', { kind: 'test', test: 'learn-step' });
      await post('/api/learn/start', { unit: 'h650' });

      let view = await getJson(`${base}/api/learn`);

      for (let tries = 0; tries < 100 && view.running; tries += 1) {
        await new Promise((resolve) => setTimeout(resolve, 10));
        view = await getJson(`${base}/api/learn`);
      }

      const step = (await getJson(`${base}/api/ir/run`)).steps[0];
      assert.equal(step.learns.length, 1);
      assert.equal(step.learns[0].unit, 'h650');
      assert.equal(step.learns[0].result, 'agreed');
      assert.equal(step.learns[0].keptSession, 1);
      assert.equal(step.learns[0].keptRecord, join(lab, 'reads', 'x-learn-1.json'));
      assert.equal(step.learns[0].record, join(lab, 'reads', 'x-learn-run.json'));
      assert.equal(step.verdicts[0].expected, 'learn · LG TV Mute from the spare One as 20df10ef');

      // The run file the stop writes holds the learn on its step.
      const stopped = await post('/api/ir/run/stop', {});
      const written = JSON.parse(readFileSync(stopped.file, 'utf8'));
      assert.deepEqual(written.steps[0].learn, { unit: 'h650', sender: 'the spare One', command: 'LG TV Mute', number: '20DF10EF' });
      assert.equal(written.steps[0].learns[0].keptRecord, join(lab, 'reads', 'x-learn-1.json'));
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  } finally {
    rmSync(lab, { recursive: true, force: true });
  }

});
