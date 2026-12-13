/**
 * The page in a real browser, because testing the routes is not testing the page.
 *
 * **This exists because of a bug the route tests could not see.** The drawn screens were served
 * correctly, `curl` fetched them, every server test passed, and every image in the browser was broken:
 * the page's content security policy listed `script-src`, `style-src` and `connect-src` and no
 * `img-src`, so `default-src 'none'` blocked them. A policy is enforced by the browser and by nothing
 * else, so only a browser can check it. The same run also catches an empty picker, a dead click and a
 * script error, none of which a fetch of an endpoint would notice.
 *
 * It drives **the Chrome that is already installed** rather than a downloaded browser: `playwright`'s
 * install step is deliberately not approved in `pnpm-workspace.yaml`, so nothing was fetched at install
 * time, and this skips cleanly where there is no Chrome to drive. That keeps a page test from becoming
 * a reason to run somebody else's postinstall script.
 *
 * Not part of `make ts`: it needs `HARMONY_PAGE_TESTS=1`, or `make page`, for the same reason the
 * hardware tests are gated. A browser launch is seconds, and a suite that is slow stops being run.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';

import { chromium, type Browser } from 'playwright';
import { LAB, load } from '@freeharmony-sdk/lab';

import { Bench, type BenchDeps } from '../../src/bench.ts';
import { HOST, createServer } from '../../src/server.ts';
import { IrMonitor, type HeardFrame } from '../../src/irmonitor.ts';
import { IrSessions } from '../../src/irsession.ts';
import type { AgreedLearnEvent, LearnAgain, LearnEvent, LearnResult } from '@freeharmony-sdk/usb/write';

import { LearnBench } from '../../src/learnbench.ts';
import type { AgreedLearnAndFile, AgreedLearnFiled } from '../../src/learnfile.ts';

/** The page itself, which is what this test is about, so it is served from the source tree. */
const WEB_ROOT = new URL('../../web', import.meta.url).pathname;

/**
 * What the page's own objects look like from here.
 *
 * The browser callbacks run in the browser, and this package's TypeScript has no DOM library on
 * purpose: it is Node code, and pulling `dom` in would let a server file reference `window` and
 * typecheck. So the few properties this test reads are declared, and the conditions it waits for are
 * written as expressions the browser evaluates.
 */
interface ImageNode {
  naturalWidth: number;
}

/** Chrome as macOS and Linux install it. No download, so no browser means no test. */
const CHROME = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

const enabled = process.env['HARMONY_PAGE_TESTS'] === '1';
const chrome = CHROME.find((path) => existsSync(path));
const sample = 'one_config';
const skip = !enabled
  ? { skip: 'set HARMONY_PAGE_TESTS=1 to drive a browser' }
  : chrome === undefined
    ? { skip: 'no Chrome to drive, and no browser is downloaded on purpose' }
    : LAB === undefined || load(sample) === undefined
      ? { skip: `no ${sample} in the lab` }
      : {};

/** Poll a condition for a few seconds. Ten seconds is plenty for a local server drawing one screen. */
async function until(ready: () => Promise<boolean>, complaint: string): Promise<void> {
  for (let tries = 0; tries < 100; tries += 1) {
    if (await ready()) return;
    await new Promise((done) => setTimeout(done, 100));
  }
  assert.fail(complaint);
}

/** The real readers against the real lab, with the hardware half stubbed: no remote is touched. */
function deps(): BenchDeps {
  return {
    listRemotes: async () => [],
    openRemote: async () => {
      throw new Error('the page test never opens a remote');
    },
    labRoot: () => LAB,
    now: () => new Date('2026-08-12T12:00:00Z'),
    configNames: () => [sample],
    loadConfig: (name: string) => (name === sample ? load(name) : undefined),
  };
}

test('a click that is working says so, and a click that fails says that', skip, async () => {
  // **The complaint this is the guard on.** Inspecting a Harmony 700 config took 15.6 seconds, because
  // the view called a four hop reader once per mode page, and the page showed nothing while it did, so
  // the report was "no button click does anything". The quadratic has its own test in
  // `bench.test.ts`; this one is about the other half, that a click is visible even when it is slow.
  //
  // The delay is injected here rather than waited for, since the real call is now fast enough that the
  // busy state would be a race: the route is held open, the state is asserted while the request is in
  // flight, and then it is let through. That is also why this test can assert the failure path, which
  // no amount of clicking a working server would reach.
  const server = createServer(new Bench(deps()), WEB_ROOT);
  await new Promise<void>((done) => server.listen(0, HOST, done));
  const { port } = server.address() as AddressInfo;
  let browser: Browser | undefined;
  try {
    browser = await chromium.launch({ executablePath: chrome as string });
    const page = await browser.newPage();
    let release: (() => void) | undefined;
    await page.route('**/api/inventory', async (route) => {
      await new Promise<void>((go) => { release = go; });
      await route.continue();
    });
    await page.goto(`http://127.0.0.1:${port}/`);
    const status = page.locator('#config-status');

    await page.getByRole('button', { name: 'inspect' }).first().click();
    // While it is in flight: the body says it is busy, the line names the config, and the panel that
    // holds the previous config is down rather than showing one config's devices under another's name.
    await until(async () => (await page.locator('body').getAttribute('data-busy')) === 'inventory',
      'the page never said it was busy');
    assert.match(await status.textContent() ?? '', new RegExp(sample), 'the line does not name it');
    assert.equal(await page.locator('#inventory').isVisible(), false, 'the old panel stayed up');
    // And a second click cannot queue behind the first.
    assert.equal(await page.getByRole('button', { name: 'inspect' }).first().isDisabled(), true);

    release?.();
    await until(async () => (await page.locator('body').getAttribute('data-busy')) === null,
      'the busy state never cleared');
    assert.equal(await status.isVisible(), false, 'the line stayed up after it finished');
    assert.equal(await page.locator('#inventory').isVisible(), true, 'the panel never came back');

    // The failure path: a refused read has to end up on the page rather than in an empty panel.
    await page.unroute('**/api/inventory');
    await page.route('**/api/inventory', (route) =>
      route.fulfill({ status: 404, contentType: 'application/json', body: '{"message":"gone"}' }));
    await page.getByRole('button', { name: 'inspect' }).first().click();
    await until(async () => (await status.textContent() ?? '').includes('gone'),
      'a refused read said nothing');
    assert.equal(await page.locator('body').getAttribute('data-busy'), null, 'still busy after a failure');
  } finally {
    await browser?.close();
    await new Promise<void>((done) => server.close(() => done()));
  }
});

test('the page draws a screen, and the browser is what says so', skip, async () => {
  const server = createServer(new Bench(deps()), WEB_ROOT);
  await new Promise<void>((done) => server.listen(0, HOST, done));
  const { port } = server.address() as AddressInfo;
  let browser: Browser | undefined;
  try {
    browser = await chromium.launch({ executablePath: chrome as string });
    const page = await browser.newPage();
    // A content security policy violation is a console error and nothing else, so collecting them is
    // the whole mechanism: an empty list is the assertion that the page is not quietly blocked.
    const complaints: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') complaints.push(message.text());
    });
    page.on('pageerror', (error) => complaints.push(String(error)));
    // A failed request is a complaint too, and it names the resource, which a console line does not.
    page.on('requestfailed', (request) => complaints.push(`failed ${request.url()}`));
    page.on('response', (response) => {
      if (!response.ok()) complaints.push(`${response.status()} ${response.url()}`);
    });
    await page.goto(`http://127.0.0.1:${port}/`);

    await page.getByRole('button', { name: 'inspect' }).first().click();
    const picker = page.locator('#screen-page');
    await picker.waitFor();

    // The picker offers every page that binds a key, and the activity pages are in it: taking the list
    // from the key table instead left them out, because an activity key sends no code of its own.
    const options = await picker.locator('option').allTextContents();
    assert.equal(options.length, 268, 'the pages the bench offers');
    assert.ok(options.some((one) => one.includes('starts ')), 'no activity page in the picker');

    // The image has to have actually decoded. `naturalWidth` is zero for a broken one, which is what a
    // blocked image looks like, and the display of a Harmony One is 176 pixels across.
    const image = page.locator('#screen');
    await image.waitFor();
    const width = async (): Promise<number> =>
      image.evaluate((node) => (node as unknown as ImageNode).naturalWidth);
    // Polled with a passed function rather than `waitForFunction`, which evaluates a string and needs
    // `unsafe-eval`: the page's own policy forbids that, and a test that had to relax the policy to run
    // would be testing a page nobody uses. Found by removing `img-src` to check this test fails, which
    // it did, for the wrong reason.
    await until(async () => (await width()) > 0, 'the image never decoded');
    assert.equal(await width(), 176, 'the drawn screen is not a Harmony One display');

    // The keys of that page are listed beside it, with labels rather than indices.
    const keys = await page.locator('#screen-keys tr').count();
    assert.ok(keys > 1, 'no keys listed beside the screen');

    // A page that switches on the state of the remote offers its appearances, and clicking one draws a
    // different picture. The pages that branch are a minority, so this walks the picker until it finds
    // one rather than hard coding an index that a new config would move.
    let switched = false;
    const values = await picker.locator('option').evaluateAll(
      (nodes) => nodes.map((node) => (node as unknown as { value: string }).value),
    );
    for (const value of values.slice(0, 40)) {
      await picker.selectOption(value);
      const buttons = page.locator('#screen-variants button');
      if ((await buttons.count()) < 2) continue;
      const before = await image.getAttribute('src');
      await buttons.nth(1).click();
      // A new src and a decoded image: the first alone would pass on a broken one.
      await until(async () => (await image.getAttribute('src')) !== before && (await width()) > 0,
        'the variant did not draw');
      const conditions = await buttons.first().textContent();
      assert.match(conditions ?? '', /(=|to) \d+/, 'a variant states no condition');
      switched = true;
      break;
    }
    assert.ok(switched, 'no page with more than one appearance was found in the first forty');

    assert.deepEqual(complaints, [], 'the browser complained, which a fetch would never have shown');
  } finally {
    await browser?.close();
    await new Promise<void>((done) => server.close(() => done()));
  }
});

/** The infrared page needs no lab and no receiver: a listener the test speaks for, and a temporary test. */
const irSkip = !enabled
  ? { skip: 'set HARMONY_PAGE_TESTS=1 to drive a browser' }
  : chrome === undefined
    ? { skip: 'no Chrome to drive, and no browser is downloaded on purpose' }
    : {};

test('the infrared page shows one mode at a time, and a test is a checklist that ticks', irSkip, async () => {
  // **Two things this guards, both found by looking rather than by a test.** The modes swap panels with
  // the `hidden` attribute, and a panel that sets its own `display` beats that attribute, so in Test
  // mode the signal panel stayed on screen drawn over the timeline; only a browser applies a stylesheet.
  // And a test showed nothing until Start, where the person doing it expected the list of steps first.
  const dir = mkdtempSync(join(tmpdir(), 'bench-irpage-'));
  writeFileSync(join(dir, 'three-steps.json'), JSON.stringify({
    name: 'Three steps', description: 'For the page test.',
    steps: [
      { instruction: 'Press Off' },
      { instruction: 'Start TV kijken', expect: [{ device: 'TV', command: 'PowerOn' }] },
      { instruction: 'Wait → Press Off again' },
    ],
  }));
  let feed: (line: string) => void = () => {};
  const source = { start(onLine: (line: string) => void) { feed = onLine; }, stop() {} };
  const monitor = new IrMonitor(source, () => ({ match: () => [], guess: () => [] }), () => new Date(), undefined);
  const runs = new IrSessions(monitor, () => new Date(), () => undefined, (run) => monitor.publish({ type: 'run', run }));
  const server = createServer(new Bench(deps()), WEB_ROOT, monitor, { runs, tests: dir });
  await new Promise<void>((done) => server.listen(0, HOST, done));
  const { port } = server.address() as AddressInfo;
  let browser: Browser | undefined;
  try {
    browser = await chromium.launch({ executablePath: chrome as string });
    const page = await browser.newPage();
    const complaints: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') complaints.push(message.text());
    });
    page.on('pageerror', (error) => complaints.push(String(error)));
    await page.goto(`http://127.0.0.1:${port}/ir.html`);
    await until(async () => (await page.locator('#status').textContent() ?? '').includes('listening'),
      'the page never said it was listening');

    // The page opens on Test, the mode a bench session is mostly spent in.
    assert.equal(await page.locator('#run').isVisible(), true, 'the page did not open on Test');
    assert.equal(await page.locator('#signal').isVisible(), false);
    await page.getByRole('button', { name: 'Live', exact: true }).click();

    // A code nobody holds, heard: it is listed, and Live shows it with its signal.
    feed('+1000000');
    feed('+9000 -4500 ' + '+560 -1690 '.repeat(16) + '+560 -560 '.repeat(16) + '+560');
    await until(async () => (await page.locator('#list li').count()) === 1, 'the heard code was not listed');
    assert.equal(await page.locator('#signal').isVisible(), true);

    await page.getByRole('button', { name: 'Test', exact: true }).click();
    // One mode's panels and not the other's: this is the overlap.
    assert.equal(await page.locator('#signal').isVisible(), false, 'the signal panel is still drawn in Test mode');
    assert.equal(await page.locator('#last').isVisible(), false);
    assert.equal(await page.locator('#run').isVisible(), true);
    // No timeline in Test mode: the steps take its room, the checklist being what is read at the bench.
    assert.equal(await page.locator('#timeline').isVisible(), false, 'the timeline is drawn in Test mode');
    const [run, lastRow] = await Promise.all([page.locator('#run').boundingBox(), page.locator('#history').boundingBox()]);
    assert.ok(run !== null && lastRow !== null && run.y + run.height > lastRow.y + lastRow.height / 2, 'the run does not take the timeline\'s room');

    // Picked, not started: every step is already there, none ticked.
    const steps = page.locator('#run-steps li');
    await until(async () => (await steps.count()) === 3, 'the checklist did not show before Start');
    assert.equal(await page.locator('#run-steps input:checked').count(), 0);
    // Each expected command is a row of its own, a checklist, rather than one "listening for" line.
    assert.match(await steps.nth(1).locator('.verdict').first().textContent() ?? '', /· TV · PowerOn/);
    assert.doesNotMatch(await steps.nth(1).textContent() ?? '', /listening for/);
    // An instruction of several actions is drawn one action per line.
    assert.equal(await steps.nth(2).locator('.instruction .action').count(), 2);

    await page.getByRole('button', { name: 'Start test' }).click();
    await until(async () => (await steps.nth(0).getAttribute('class')) === 'current', 'step 1 is not marked current');
    // Ticking the open step is the same as Done: it is checked and the next one opens.
    await steps.nth(0).locator('input[type=checkbox]').check();
    await until(async () => (await steps.nth(1).getAttribute('class')) === 'current', 'ticking did not move on');
    assert.equal(await steps.nth(0).locator('input[type=checkbox]').isChecked(), true);
    // The open step has a Done of its own as well as the one at the top, so a long list need not be scrolled back.
    assert.equal(await steps.nth(0).locator('.step-done').count(), 0, 'a closed step kept its Done');
    assert.equal(await steps.nth(1).locator('.step-done').isVisible(), true, 'the open step has no Done');
    assert.equal(await page.locator('#run-next').isVisible(), true, 'the Done at the top is gone');

    await page.getByRole('button', { name: 'Abandon' }).click();
    await until(async () => (await page.locator('#run-summary').textContent() ?? '').startsWith('Abandoned'),
      'an abandoned test did not say so');
    assert.match(await steps.nth(2).textContent() ?? '', /not reached/);

    assert.deepEqual(complaints, [], 'the browser complained');
  } finally {
    await browser?.close();
    await new Promise<void>((done) => server.close(() => done()));
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the learn page asks for each press, says to wait and then to press, asks again when a press is no use, shows the kept code beside the monitor, and stops on Stop', irSkip, async () => {
  // **No remote and no rail here**: the learn is handed in, a stand in for `learnAgreedAndFile` that tells the page the
  // events the SDK's learn of two agreeing presses tells, one step at a time as the test lets it. What is tested is the
  // page: the words it shows while a learn runs, press 1 of 2, wait, press now, nothing heard, not a code, these two
  // differ, the kept code beside the monitor's frame, and, in a second learn, that Stop reaches the learn.
  const NEC = [9000, 4500];
  for (const byte of [0x04, 0xfb, 0x08, 0xf7]) {
    for (let bit = 0; bit < 8; bit += 1) NEC.push(560, (byte >> bit) & 1 ? 1690 : 560);
  }
  NEC.push(560);

  const capture = {
    carrierHz: 37999,
    periodUs: 26.3,
    edges: 342,
    durations: NEC,
    quietAfterUs: 0,
    cutInAFlash: false,
  };

  // Each step of the pretend learn waits here until the test has seen what the page shows and lets it go on.
  let next: () => void = () => {};
  const step = (): Promise<void> => new Promise<void>((done) => { next = done; });
  let learns = 0;

  const pretend = async (options: AgreedLearnAndFile): Promise<AgreedLearnFiled> => {
    const tell = (event: AgreedLearnEvent): void => options.onEvent?.(event);
    const inSession = (session: number, event: LearnEvent): void => tell({ kind: 'session', session, event });
    const press = (pressed: number, message: string, again?: LearnAgain): void => tell({
      kind: 'press',
      press: pressed,
      of: Math.max(2, pressed),
      ...(again === undefined ? {} : { again }),
      message,
    });
    const opens = (session: number): void => {
      inSession(session, { kind: 'phase', phase: 'waiting' });
      inSession(session, { kind: 'attention', attention: 'wait', message: 'Wait: the remote is getting ready to listen.' });
    };
    const ends = (session: number, result: LearnResult): void => {
      inSession(session, { kind: 'outcome', outcome: { result } });
    };

    learns += 1;
    press(1, 'Press 1 of 2.');
    inSession(1, { kind: 'phase', phase: 'identify' });
    opens(1);

    // The second learn is stopped from the page while it waits.
    if (learns === 2) {
      await new Promise<void>((done) => options.stop?.addEventListener('abort', () => done()));
      ends(1, 'stopped');

      const outcome = {
        result: 'stopped' as const,
        message: 'Stopped before two presses agreed, so no code was kept.',
        presses: 0,
        sessions: 1,
      };
      tell({ kind: 'outcome', outcome });

      return {
        result: { firmware: '0.2', skin: 72, sessions: [], outcome },
        journal: '/lab/reads/journal.txt',
        sessions: [],
      };
    }

    await step();
    inSession(1, { kind: 'attention', attention: 'press-now', message: 'Press the key on the original remote now.' });
    await step();
    ends(1, 'captured');
    tell({ kind: 'compared', press: 1, agreesWith: [], message: 'Press 1 heard.' });
    press(2, 'Press 2 of 2.');
    opens(2);
    ends(2, 'nothing-heard');
    press(2, 'Nothing heard, press again: 2 of 2.', 'nothing-heard');
    opens(3);
    await step();
    ends(3, 'not-a-code');
    press(2, 'Not a code, press again: 2 of 2.', 'not-a-code');
    opens(4);
    await step();
    ends(4, 'captured');
    tell({ kind: 'compared', press: 2, agreesWith: [], message: 'Press 2 differs from press 1.' });
    press(3, 'These two differ, press once more.', 'differ');
    opens(5);
    await step();
    ends(5, 'captured');
    tell({ kind: 'compared', press: 3, agreesWith: [1], message: 'Press 3 agrees with press 1.' });

    const session = (result: LearnResult, pressed?: number) => ({
      result: { firmware: '0.2', skin: 72, outcome: { result } },
      ...(pressed === undefined ? {} : { press: pressed }),
    });
    const outcome = {
      result: 'agreed' as const,
      message: 'Presses 1 and 3 agree; the code of press 1 is kept.',
      capture,
      agreed: [1, 3] as const,
      kept: 1,
      presses: 3,
      sessions: 5,
    };
    const result = {
      firmware: '0.2',
      skin: 72,
      sessions: [
        session('captured', 1),
        session('nothing-heard'),
        session('not-a-code'),
        session('captured', 2),
        session('captured', 3),
      ],
      capture,
      outcome,
    };

    // Every session ran while the monitor's frame was heard, and the remote heard it as it came, so the kept one's
    // window holds it and pairs it with the press the remote heard.
    const always = { from: new Date(0), to: new Date(Date.now() + 600_000), heardAt: new Date() };
    options.alongside?.(result, result.sessions.map(() => always));
    tell({ kind: 'outcome', outcome });

    return {
      result,
      journal: '/lab/reads/journal.txt',
      sessions: [1, 2, 3, 4, 5].map((n) => `/lab/reads/learn-${n}.json`),
      record: '/lab/reads/learn-run.json',
    };
  };

  // The frame the monitor heard, the same NEC code, stamped as it is asked for.
  const heard = (): HeardFrame => ({
    seq: 1,
    at: new Date().toISOString(),
    gapUs: undefined,
    pulses: NEC.map((us, at) => ({ mark: at % 2 === 0, us })),
    number: '20df10ef',
    bits: 32,
    matches: [],
    guesses: [],
    repeatOf: undefined,
    bare: false,
    unreadable: false,
    compare: undefined,
  });
  const learning = new LearnBench({
    switches: { writes: true, learn: true },
    enumerate: async () => [{
      productId: 0xc122,
      product: 'Harmony 650',
      path: 'p',
      known: true,
      model: 'Harmony 650',
      architecture: 14,
    }],
    open: async () => {
      throw new Error('the page test never opens a remote');
    },
    identity: () => new Uint8Array(64),
    lab: () => '/lab',
    listen: () => {},
    heard: () => [heard()],
    now: () => new Date(),
    learn: pretend,
  });
  const server = createServer(new Bench(deps()), WEB_ROOT, undefined, undefined, learning);
  await new Promise<void>((done) => server.listen(0, HOST, done));
  const { port } = server.address() as AddressInfo;
  let browser: Browser | undefined;
  try {
    browser = await chromium.launch({ executablePath: chrome as string });
    const page = await browser.newPage();
    const complaints: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') complaints.push(message.text());
    });
    page.on('pageerror', (error) => complaints.push(String(error)));
    await page.goto(`http://127.0.0.1:${port}/learn.html`);

    await until(async () => (await page.locator('#attached').textContent() ?? '').includes('Harmony 650'),
      'the page did not show what is on the cable');
    assert.match(await page.locator('#aim').textContent() ?? '', /No replug is needed/);

    const shows = async (press: string, state: string): Promise<void> => {
      await until(async () => (await page.locator('#press').textContent() ?? '') === press
        && (await page.locator('#state').textContent() ?? '') === state,
      `the page did not show "${press}" and "${state}"`);
    };

    await page.getByRole('button', { name: 'Start learning' }).click();
    // Wait first, and press now only once the learn says so.
    await shows('Press 1 of 2.', 'Wait: do not press yet');
    assert.equal(await page.getByRole('button', { name: 'Start learning' }).isDisabled(), true);
    next();
    await shows('Press 1 of 2.', 'Press the key now');
    next();
    await shows('Nothing heard, press again: 2 of 2.', 'Wait: do not press yet');
    assert.equal(await page.locator('#compared').textContent(), 'Press 1 heard.');
    next();
    await shows('Not a code, press again: 2 of 2.', 'Wait: do not press yet');
    next();
    await shows('These two differ, press once more.', 'Wait: do not press yet');
    assert.equal(await page.locator('#compared').textContent(), 'Press 2 differs from press 1.');
    next();

    await until(async () => await page.locator('#outcome').isVisible(), 'the outcome never showed');
    const table = await page.locator('#outcome-table').textContent() ?? '';
    assert.match(await page.locator('#outcome-message').textContent() ?? '', /^Kept\. Presses 1 and 3 agree/);
    assert.match(table, /1 and 3 agree, press 1 kept/);
    assert.match(table, /37999 Hz/);
    assert.match(table, /34/);
    assert.match(table, /20df10ef, 32 bits/);
    assert.match(table, /yes: the capture reads as the number the monitor heard/);

    // A second learn, stopped while it waits.
    await page.getByRole('button', { name: 'Start learning' }).click();
    await shows('Press 1 of 2.', 'Wait: do not press yet');
    await page.getByRole('button', { name: 'Stop' }).click();
    await until(async () => (await page.locator('#outcome-message').textContent() ?? '').startsWith('Stopped'),
      'a stopped learn did not say so');

    assert.deepEqual(complaints, [], 'the browser complained');
  } finally {
    await browser?.close();
    await new Promise<void>((done) => server.close(() => done()));
  }
});

/**
 * A pretend learn for a learn step on the infrared page: one press asked for and heard, then a second that agrees,
 * each step waiting until the test lets it go on through `next`. As in the learn page's test, no remote and no rail.
 */
function steppedLearn(): {
  learn: (options: AgreedLearnAndFile) => Promise<AgreedLearnFiled>;
  next: () => void;
  heard: () => HeardFrame[];
} {

  const NEC = [9000, 4500];
  for (const byte of [0x04, 0xfb, 0x08, 0xf7]) {
    for (let bit = 0; bit < 8; bit += 1) NEC.push(560, (byte >> bit) & 1 ? 1690 : 560);
  }
  NEC.push(560);

  const capture = {
    carrierHz: 37999,
    periodUs: 26.3,
    edges: 342,
    durations: NEC,
    quietAfterUs: 0,
    cutInAFlash: false,
  };

  let release: () => void = () => {};
  const step = (): Promise<void> => new Promise<void>((done) => { release = done; });

  const learn = async (options: AgreedLearnAndFile): Promise<AgreedLearnFiled> => {
    const tell = (event: AgreedLearnEvent): void => options.onEvent?.(event);
    const inSession = (session: number, event: LearnEvent): void => tell({ kind: 'session', session, event });

    tell({ kind: 'press', press: 1, of: 2, message: 'Press 1 of 2.' });
    inSession(1, { kind: 'phase', phase: 'waiting' });
    inSession(1, { kind: 'attention', attention: 'wait', message: 'Wait: the remote is getting ready to listen.' });
    await step();
    inSession(1, { kind: 'attention', attention: 'press-now', message: 'Press the key on the original remote now.' });
    await step();
    inSession(1, { kind: 'outcome', outcome: { result: 'captured' } });
    tell({ kind: 'compared', press: 1, agreesWith: [], message: 'Press 1 heard.' });
    tell({ kind: 'press', press: 2, of: 2, message: 'Press 2 of 2.' });
    inSession(2, { kind: 'phase', phase: 'waiting' });
    inSession(2, { kind: 'attention', attention: 'wait', message: 'Wait: the remote is getting ready to listen.' });
    await step();
    inSession(2, { kind: 'outcome', outcome: { result: 'captured' } });
    tell({ kind: 'compared', press: 2, agreesWith: [1], message: 'Press 2 agrees with press 1.' });

    const session = (pressed: number) => ({
      result: { firmware: '0.2', skin: 72, outcome: { result: 'captured' as const } },
      press: pressed,
    });
    const outcome = {
      result: 'agreed' as const,
      message: 'Presses 1 and 2 agree; the code of press 2 is kept.',
      capture,
      agreed: [1, 2] as const,
      kept: 2,
      presses: 2,
      sessions: 2,
    };
    const result = {
      firmware: '0.2',
      skin: 72,
      sessions: [session(1), session(2)],
      capture,
      outcome,
    };

    // The remote heard the press the monitor heard, in each session's window.
    const window = { from: new Date(0), to: new Date(Date.now() + 600_000), heardAt: new Date() };
    options.alongside?.(result, [window, window]);
    tell({ kind: 'outcome', outcome });

    return {
      result,
      journal: '/lab/reads/x-h650-learn-journal.txt',
      sessions: ['/lab/reads/x-h650-learn-1.json', '/lab/reads/x-h650-learn-2.json'],
      record: '/lab/reads/x-h650-learn-run.json',
    };
  };

  // The frame the monitor heard, the same NEC code, stamped a moment before it is asked for.
  const heard = (): HeardFrame[] => [{
    seq: 1,
    at: new Date(Date.now() - 1000).toISOString(),
    gapUs: undefined,
    pulses: NEC.map((us, at) => ({ mark: at % 2 === 0, us })),
    number: '20df10ef',
    bits: 32,
    matches: [],
    guesses: [],
    repeatOf: undefined,
    bare: false,
    unreadable: false,
    compare: undefined,
  }];

  return {
    learn,
    next: () => release(),
    heard,
  };

}

/** A bench test of one learn step and a step after it, in a folder of the test's own. */
function learnStepTest(): string {

  const dir = mkdtempSync(join(tmpdir(), 'bench-irlearn-'));

  writeFileSync(join(dir, 'learn-step.json'), JSON.stringify({
    name: 'A learn step',
    steps: [
      {
        instruction: 'Start learning → Spare One: Mute, at each press now',
        learn: { unit: 'h650', sender: 'the spare One', command: 'LG TV Mute', number: '20DF10EF' },
      },
      { instruction: 'Press Off' },
    ],
  }));

  return dir;

}

test('a learn step on the infrared page learns in the learn page\'s words, keeps the step open while it runs, and keeps the code on the step', irSkip, async () => {
  // **What is tested is the infrared page**: that a step stating a learn offers Start learning, shows wait, press
  // now, the press asked for and the comparison as the learn page does, holds Next while the learn runs, and shows
  // the learn's outcome and verdict on the step once it ends; and that the run the server keeps has the learn on the
  // step. The learn is handed in, `steppedLearn`; the routes are the learn page's own.
  const dir = learnStepTest();
  const pretend = steppedLearn();
  let feed: (line: string) => void = () => {};
  const source = { start(onLine: (line: string) => void) { feed = onLine; }, stop() {} };
  const monitor = new IrMonitor(source, () => ({ match: () => [], guess: () => [] }), () => new Date(), undefined);
  const runs = new IrSessions(monitor, () => new Date(), () => undefined, (run) => monitor.publish({ type: 'run', run }));
  const learning = new LearnBench({
    switches: { writes: true, learn: true },
    enumerate: async () => [],
    open: async () => {
      throw new Error('the page test never opens a remote');
    },
    identity: () => new Uint8Array(64),
    lab: () => '/lab',
    listen: () => {},
    heard: pretend.heard,
    now: () => new Date(),
    learn: pretend.learn,
  });
  const server = createServer(new Bench(deps()), WEB_ROOT, monitor, { runs, tests: dir }, learning);
  await new Promise<void>((done) => server.listen(0, HOST, done));
  const { port } = server.address() as AddressInfo;
  let browser: Browser | undefined;
  try {
    browser = await chromium.launch({ executablePath: chrome as string });
    const page = await browser.newPage();
    const complaints: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') complaints.push(message.text());
    });
    page.on('pageerror', (error) => complaints.push(String(error)));
    await page.goto(`http://127.0.0.1:${port}/ir.html`);
    feed('+1000000');

    const steps = page.locator('#run-steps li');
    await until(async () => (await steps.count()) === 2, 'the checklist did not show before Start');
    // The learn is a row of the checklist from the moment the test is picked.
    assert.match(await steps.nth(0).textContent() ?? '', /· learn · LG TV Mute from the spare One as 20df10ef/);

    await page.getByRole('button', { name: 'Start test' }).click();
    await until(async () => await page.locator('#run-learn').isVisible(), 'the learn step showed no learn');
    assert.match(await page.locator('#learn-what').textContent() ?? '', /^Learning LG TV Mute from the spare One on h650, which should read as 20df10ef\.$/);
    const start = page.getByRole('button', { name: 'Start learning' });
    await until(async () => await start.isVisible(), 'a bench that learns offered no Start learning');
    assert.equal(await page.locator('#learn-off').isVisible(), false);
    // The panel sits in the open step's own row, so a long test never scrolls its buttons out of view.
    assert.equal(await page.locator('#run-steps li.current #run-learn').count(), 1);

    const shows =async (press: string, state: string): Promise<void> => {
      await until(async () => (await page.locator('#learn-press').textContent() ?? '') === press
        && (await page.locator('#learn-state').textContent() ?? '') === state,
      `the page did not show "${press}" and "${state}"`);
    };

    await start.click();
    await shows('Press 1 of 2.', 'Wait: do not press yet');
    // The step stays open while its learn runs: Next and its box wait for the learn.
    assert.equal(await page.locator('#run-next').isDisabled(), true);
    assert.equal(await steps.nth(0).locator('input[type=checkbox]').isDisabled(), true);
    assert.equal(await start.isDisabled(), true);
    pretend.next();
    await shows('Press 1 of 2.', 'Press the key now');
    pretend.next();
    await shows('Press 2 of 2.', 'Wait: do not press yet');
    assert.equal(await page.locator('#learn-compared').textContent(), 'Press 1 heard.');
    pretend.next();

    // The outcome, on the step, as the run keeps it: kept, from which session, read as which number.
    await until(async () => (await page.locator('#learn-outcome').textContent() ?? '').startsWith('Kept from'),
      'the learn\'s outcome never showed on the step');
    assert.match(await page.locator('#learn-outcome').textContent() ?? '',
      /^Kept from session 2, reads as 20df10ef; the receiver heard 20df10ef in that session\. Presses 1 and 2 agree; the code of press 2 is kept\.$/);
    await until(async () => /✓ learn · LG TV Mute from the spare One as 20df10ef: kept from session 2, reads as 20df10ef/
      .test(await steps.nth(0).textContent() ?? ''), 'the step\'s verdict did not pass');
    await until(async () => !(await page.locator('#run-next').isDisabled()), 'Next stayed held after the learn ended');

    // The run the server keeps holds the learn on the step, with its files and the kept session.
    const kept = await (await fetch(`http://127.0.0.1:${port}/api/ir/run`)).json() as {
      steps: { learns: { result: string; keptSession: number; keptRecord: string; record: string }[] }[];
    };
    assert.equal(kept.steps[0]?.learns[0]?.result, 'agreed');
    assert.equal(kept.steps[0]?.learns[0]?.keptSession, 2);
    assert.equal(kept.steps[0]?.learns[0]?.keptRecord, '/lab/reads/x-h650-learn-2.json');
    assert.equal(kept.steps[0]?.learns[0]?.record, '/lab/reads/x-h650-learn-run.json');

    // The step after it learns nothing, and shows no learn.
    await page.locator('#run-steps .step-done').click();
    await until(async () => (await steps.nth(1).getAttribute('class')) === 'current', 'Next did not move on');
    assert.equal(await page.locator('#run-learn').isVisible(), false);

    assert.deepEqual(complaints, [], 'the browser complained');
  } finally {
    await browser?.close();
    await new Promise<void>((done) => server.close(() => done()));
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a learn step in a bench started without the learn switches says learning is off, offers no button, and the test runs on', irSkip, async () => {
  const dir = learnStepTest();
  const source = { start() {}, stop() {} };
  const monitor = new IrMonitor(source, () => ({ match: () => [], guess: () => [] }), () => new Date(), undefined);
  const runs = new IrSessions(monitor, () => new Date(), () => undefined, (run) => monitor.publish({ type: 'run', run }));
  const learning = new LearnBench({
    switches: { writes: true, learn: false },
    enumerate: async () => [],
    open: async () => {
      throw new Error('the page test never opens a remote');
    },
    identity: () => undefined,
    lab: () => undefined,
    listen: () => {},
    heard: () => [],
    now: () => new Date(),
  });
  const server = createServer(new Bench(deps()), WEB_ROOT, monitor, { runs, tests: dir }, learning);
  await new Promise<void>((done) => server.listen(0, HOST, done));
  const { port } = server.address() as AddressInfo;
  let browser: Browser | undefined;
  try {
    browser = await chromium.launch({ executablePath: chrome as string });
    const page = await browser.newPage();
    const complaints: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') complaints.push(message.text());
    });
    page.on('pageerror', (error) => complaints.push(String(error)));
    await page.goto(`http://127.0.0.1:${port}/ir.html`);

    const steps = page.locator('#run-steps li');
    await until(async () => (await steps.count()) === 2, 'the checklist did not show before Start');
    await page.getByRole('button', { name: 'Start test' }).click();
    await until(async () => await page.locator('#learn-off').isVisible(), 'the step did not say learning is off');
    assert.match(await page.locator('#learn-off').textContent() ?? '', /^Learning is off, so this step learns nothing; the rest of the test runs\. This bench was started without/);
    assert.equal(await page.getByRole('button', { name: 'Start learning' }).count(), 0);
    assert.equal(await page.locator('#run-next').isDisabled(), false);

    await page.locator('#run-steps .step-done').click();
    await until(async () => (await steps.nth(1).getAttribute('class')) === 'current', 'the test did not run on');
    assert.match(await steps.nth(0).textContent() ?? '', /✗ learn · LG TV Mute from the spare One as 20df10ef: no learn has ended in this step/);

    assert.deepEqual(complaints, [], 'the browser complained');
  } finally {
    await browser?.close();
    await new Promise<void>((done) => server.close(() => done()));
    rmSync(dir, { recursive: true, force: true });
  }
});
