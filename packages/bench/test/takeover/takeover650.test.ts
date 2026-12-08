/**
 * The bench test of Logitech's compile of the test setup taken over on a Harmony 650, `irtests/done/650-takeover.json`,
 * held against a build of the document the bench unit is synced with and against Logitech's compile it was taken over
 * from.
 *
 * **What the files are.** Logitech's compile is `h650_test_config`: the test setup's seven devices and five activities
 * as Logitech's service compiled them for the bench Harmony 650. The document is that configuration taken over as an
 * application takes one over, `beginTakeover` and `finishTakeover`, each device chosen as the setup's catalogue device
 * and each activity given the setup's type, as the codec's takeover test of that compile chooses them: the lab's
 * `work/takeover-650/h650-takeover.json`, made by `make-document.ts` beside it. The test builds that document as a
 * sync does, so it holds what the remote will be given, whatever moment the sync stamps.
 *
 * **What this holds.** Every step is walked on both files with `takeovermodel.ts`, the takeover's own reading of a
 * file with which devices are on kept from press to press, and the two are compared by what each code spells, since
 * ours sends the catalogue's codes for the devices chosen where the compile sends the ones it stored. Every start, every
 * key in an activity and in the Denon's own mode sends the same codes to the same devices in the same order; All Off
 * does not, and two steps are in the run to show it: our build switches the devices off in the order of the document's
 * devices, Logitech's compile in an order of its own, which nothing a takeover reads states.
 *
 * **The expectations** are the codes the model says a run can be held to, `heardOrder`, named as the monitor names
 * them from the preview build beside the document, which `BENCH_CONFIGS` lists and which holds the build's codes byte
 * for byte. **The control** judges pretend presses: each step's codes as
 * the model sends them, ours and then Logitech's in our build's numbering, through the bench's own `judge`. Ours hold
 * every verdict; Logitech's fail at exactly the two All Off steps and hold everywhere else.
 *
 * **What it does not show**: what the remote does. That is the run's, and one part of it is read here: Kodi kijken, the
 * activity holding the Switch as a pass through device, R24, judged from the run file against the document and the build.
 *
 * **Which architectures**: architecture 14, the Harmony 650 alone. The same takeover of a compile for the 600, 665 or
 * 700 is not walked.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { beginTakeover, buildFromRecipe, irGroups, parse, payloadOf, type Container } from '@freeharmony-sdk/config/node';
import {
  IR_ARCHIVE_SAMPLE,
  LAB,
  needing,
  require_,
  skipWithoutIrArchiveSample,
  skipWithoutLab,
} from '@freeharmony-sdk/lab';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { BENCH_CODESETS, BENCH_CONFIGS, CodeBook } from '../../src/irmonitor.ts';
import { judge, testDefinitions, type Expectation, type TestDefinition } from '../../src/irsession.ts';
import {
  codeBytes,
  expectationOf,
  groupOf,
  inSendingOrder,
  pretendPress,
  spelled,
  walk,
  type Step,
} from './takeoverbench.ts';
import type { Sent } from './takeovermodel.ts';
import { builtOf, documentOf, runOf } from '../harmony-600-650-700/runs650.ts';

/**
 * Logitech's compile, by its lab name, the document taken over from it, and the build of it `make-document.ts` writes
 * beside it, which the monitor names the build's codes from, since it is on the bench's list before any sync.
 */
const COMPILE = 'h650_test_config';
const DOCUMENT = 'work/takeover-650/h650-takeover.json';
const PREVIEW = 'work/takeover-650/h650-takeover.preview.bin';
const DEFINITION = '650-takeover';

/** The instruction of the step before the presses, which sends nothing. */
const PREAMBLE = 'Off the cable, point at the Flirc';

/** The Harmony 600, 650 and 700's start and All Off wait each device's delay between devices before its codes. */
const OPTIONS = { waitsBetweenDevices: true };

/**
 * Each step after the preamble. The activity list after All Off is at its first page, Kodi kijken and Film kijken, and
 * its second holds Plasma kijken; on TV kijken's device list the Denon is beside the lower left key.
 */
const STEPS: readonly Step[] = [
  { keys: ['Watch TV'], presses: [{ start: 'TV kijken' }] },
  {
    keys: ['Volume Up', 'Channel Up', 'Info'],
    presses: [{ key: 'VolumeUp' }, { key: 'ChannelUp' }, { key: 'Info' }],
  },
  {
    keys: ['Devices', 'Button beside Denon', 'Volume Up', 'Info'],
    presses: [{ device: 'Denon', key: 'VolumeUp' }, { device: 'Denon', key: 'Info' }],
  },
  { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] },
  {
    keys: ['Play', 'Volume Up', 'All Off'],
    presses: [{ key: 'Play' }, { key: 'VolumeUp' }, { allOff: true }],
  },
  { keys: ['Listen to Music'], presses: [{ start: 'Muziek' }] },
  {
    keys: ['Play', 'Volume Up', 'All Off'],
    presses: [{ key: 'Play' }, { key: 'VolumeUp' }, { allOff: true }],
  },
  { keys: ['Button beside Kodi kijken'], presses: [{ start: 'Kodi kijken' }] },
  {
    keys: ['Play', 'Volume Up', 'All Off'],
    presses: [{ key: 'Play' }, { key: 'VolumeUp' }, { allOff: true }],
  },
  { keys: ['Right arrow', 'Button beside Plasma kijken'], presses: [{ start: 'Plasma kijken' }] },
  {
    keys: ['Channel Up', 'Volume Up', 'All Off'],
    presses: [{ key: 'ChannelUp' }, { key: 'VolumeUp' }, { allOff: true }],
  },
];

/** The steps where ours is meant to differ from Logitech's compile, by their place in `STEPS`: the All Off order. */
const DIFFERING_STEPS: readonly number[] = [4, 8];

function definition(): TestDefinition {

  const found = testDefinitions(fileURLToPath(new URL('../../irtests/', import.meta.url)))
    .concat(testDefinitions(fileURLToPath(new URL('../../irtests/done/', import.meta.url))))
    .find((one) => one.id === DEFINITION);

  assert.ok(found, `${DEFINITION}.json in irtests/ or irtests/done/`);

  return found.definition;

}

let builtBytes: Uint8Array | undefined;

/** The document built as a sync builds it, once; the codes do not depend on the moment stamped. */
function ours(): { c: Container } {

  if (builtBytes === undefined) {

    const path = join(LAB!, DOCUMENT);

    // The lab is there, so a missing document fails rather than skips: the claim is about this one file.
    assert.ok(existsSync(path), `${DOCUMENT} is in the lab`);

    const built = buildFromRecipe(JSON.parse(readFileSync(path, 'utf8')), { builtAt: '2026-11-27T12:00:00' });
    if (built.kind !== 'configuration') assert.fail(`a build of ${built.kind}`);
    builtBytes = built.bytes;

  }

  return { c: parse(builtBytes) };

}

const theirs = (): Container => parse(payloadOf(require_(COMPILE)));

/** Each step's codes on a file, spelled, in the order the model queues them. */
function spelledSteps(c: Container): string[][] {

  const walked = walk(c, STEPS, OPTIONS);

  return walked.steps.map((step) => step.sent.map((one) => spelled(walked.remote, one)));

}

/**
 * The preview build in the lab, which the monitor names codes from, held to the build here code for code by bytes, so
 * a name from it is a name of what the remote will be given.
 */
function preview(c: Container): Container {

  const path = join(LAB!, PREVIEW);

  assert.ok(existsSync(path), `${PREVIEW} is in the lab`);

  const named = parse(new Uint8Array(readFileSync(path)));
  const codes = (one: Container): string[][] => irGroups(one)!.map((group, at) => group.addresses
    .map((_, code) => codeBytes(one, at, code)));

  assert.deepEqual(codes(named), codes(c), 'the preview holds the codes of the build, group by group');

  return named;

}

/** The bench's book of the preview build, its codes named from the catalogue as the bench names them. */
function book(c: Container): CodeBook {

  const bytes = new Uint8Array(readFileSync(join(LAB!, PREVIEW)));
  const named = new CodeBook((name) => (name === PREVIEW ? bytes : undefined), [PREVIEW], IR_ARCHIVE_SAMPLE);
  named.nameFromCatalogue(BENCH_CODESETS);
  preview(c);

  return named;

}

test('the instructions name only the keys pressed, in order', () => {

  const steps = definition().steps;

  assert.equal(steps.length, STEPS.length + 1);
  assert.equal(steps[0]!.instruction, PREAMBLE);
  assert.deepEqual(steps[0]!.expect ?? [], []);

  STEPS.forEach((step, at) => {
    assert.equal(steps[at + 1]!.instruction, step.keys.join(' → '), `step ${at + 2}`);
  });

});

test('the build sends the codes Logitech\'s compile sends, by what they spell, in the same order but for All Off',
  needing(skipWithoutLab()), () => {

    const [a, b] = [spelledSteps(ours().c), spelledSteps(theirs())];

    STEPS.forEach((_, at) => {
      if (DIFFERING_STEPS.includes(at)) return;
      assert.deepEqual(a[at], b[at], `step ${at + 2}`);
    });

    // All Off sends the same codes in another order: ours in the order of the document's devices, Logitech's its own.
    for (const at of DIFFERING_STEPS) {
      assert.deepEqual([...a[at]!].sort(), [...b[at]!].sort(), `step ${at + 2}`);
      assert.notDeepEqual(a[at], b[at], `step ${at + 2}`);
    }

    // The devices All Off switches off, in the order it sends their codes.
    const offs = (c: Container): (string | undefined)[][] => {
      const walked = walk(c, STEPS, OPTIONS);
      return DIFFERING_STEPS.map((at) => walked.steps[at]!.sent
        .filter((one) => one.kind === 'power-off')
        .map((one) => walked.remote.takeover.devices[one.device]!.name));
    };

    assert.deepEqual(offs(ours().c), [['Plasma', 'KPN', 'Denon', 'Kodi'], ['Kodi', 'LG TV', 'Switch']]);
    assert.deepEqual(offs(theirs()), [['Plasma', 'Denon', 'KPN', 'Kodi'], ['LG TV', 'Kodi', 'Switch']]);

  });

test('every expectation in the bench test is what the monitor will name the code the build sends, where its order is certain',
  needing(skipWithoutLab(), skipWithoutIrArchiveSample()), () => {

    const { c } = ours();
    const named = book(c);

    assert.ok(BENCH_CONFIGS.includes(PREVIEW), 'the preview build is on the bench\'s list, so the monitor names its codes');

    const walked = walk(c, STEPS, OPTIONS);
    const expected = walked.steps.map((step) => step.heard.map((one) => {
      const found = expectationOf(named, PREVIEW, preview(c), groupOf(c, walked.remote, one), one.code);
      assert.ok(found, `${spelled(walked.remote, one)} is a code the preview build stores`);
      return found;
    }));

    assert.deepEqual(definition().steps.slice(1).map((step) => step.expect ?? []), expected);
    assert.equal(expected.flat().length, 46);

  });

test('the control: judged against what each file sends, ours holds every verdict and Logitech\'s fails at the two All Off steps alone',
  needing(skipWithoutLab(), skipWithoutIrArchiveSample()), () => {

    const { c } = ours();
    const named = book(c);
    const mine = walk(c, STEPS, OPTIONS);
    const compiled = walk(theirs(), STEPS, OPTIONS);
    const steps = definition().steps.slice(1);

    // Our build's send a send of Logitech's stands for, in the same step: the same device by name, a code spelling the
    // same number, each of ours taken once. Our build may store a code twice, so a number alone would not say which.
    const asOurs = (step: number, pool: Sent[], one: Sent): Sent => {
      const device = compiled.remote.takeover.devices[one.device]!;
      const number = device.stored[one.code]!.number;
      const at = pool.findIndex((other) => {
        const mineDevice = mine.remote.takeover.devices[other.device]!;
        return mineDevice.name === device.name && mineDevice.stored[other.code]!.number === number;
      });
      assert.ok(at >= 0, `step ${step + 2}: ${spelled(compiled.remote, one)} is a code our build sends there`);
      return pool.splice(at, 1)[0]!;
    };

    // Every code a step sends, judged or not, press after press, within a press in the order the model says it goes
    // out, as our build's codes.
    const verdicts = (walked: ReturnType<typeof walk>): boolean[] => walked.steps.map((step, at) => {
      const pool = [...mine.steps[at]!.sent];
      const sent = step.presses
        .flatMap(inSendingOrder)
        .map((one) => (walked === mine ? one : asOurs(at, pool, one)));
      const presses = sent.map((one, k) => pretendPress(named, PREVIEW, groupOf(c, mine.remote, one), one.code, k));
      const expect: readonly Expectation[] = steps[at]!.expect ?? [];
      return judge({ expect, presses }).every((one) => one.ok);
    });

    assert.deepEqual(verdicts(mine), STEPS.map(() => true));
    assert.deepEqual(verdicts(compiled), STEPS.map((_, at) => !DIFFERING_STEPS.includes(at)));

  });

test('the Switch a pass through device in Kodi kijken on the unit: switched on and to its input with no key of its own, Play and Volume Up to the devices of their roles, and off at All Off',
  lab.skipUnless('h650_takeover_document', 'h650_takeover_run'), () => {

    proves(24, ['harmony-650'], [
      'packages/bench/test/takeover/takeover650.test.ts',
      'docs/test-notes/harmony-650.md#logitechs-compile-of-the-test-setup-taken-over-built-by-us-and-heard-27-november-2026',
    ]);

    // The document synced: the Switch in Kodi kijken on its input 2 with no role, so no key of the activity is its.
    const document = documentOf('h650_takeover_document') as unknown as {
      activities: { name: string; devices: { device: string; input?: string; roles: string[] }[] }[];
    };
    const kodiKijken = document.activities.find((one) => one.name === 'Kodi kijken')!;

    assert.deepEqual(kodiKijken.devices.find((one) => one.device === 'Switch'), { device: 'Switch', input: 'Input 2', roles: [] });

    // The build kept beside it: the Switch among the activity's devices, switched on and its input set, and no key
    // sending to it.
    const takeover = beginTakeover(parse(builtOf('h650_takeover_document')));
    const switchAt = takeover.devices.findIndex((one) => one.name === 'Switch');
    const activity = takeover.activities.find((one) => one.name === 'Kodi kijken')!;
    const keysToSwitch = activity.keys
      .filter((key) => key.steps.some((step) => 'device' in step && step.device === switchAt))
      .length;

    assert.ok(switchAt >= 0, 'the Switch is a device of the build');
    assert.ok(activity.devices.includes(switchAt));
    assert.ok(activity.switchesOn.includes(switchAt));
    assert.ok(activity.inputs.some((one) => one.device === switchAt));
    assert.equal(keysToSwitch, 0);

    // The run: Kodi kijken started from off, then Play, Volume Up and All Off. The takeover's document names its devices
    // by the catalogue and carries no protocol, so the presses are held to the run's own expectations, each a device and
    // a code of the preview build or a device and a command, which the judge held press by press.
    const run = runOf('h650_takeover_run');
    const start = run.steps.findIndex((step) => step.instruction === 'Button beside Kodi kijken');
    const step = (at: number) => run.steps[at] as unknown as {
      expect: { device: string; code?: number; command?: string }[];
      verdicts: { ok: boolean }[];
      presses: unknown[];
    };
    const devicesOf = (at: number): string[] => step(at).expect.map((one) => one.device);

    assert.equal(run.steps[start + 1]!.instruction, 'Play \u2192 Volume Up \u2192 All Off');

    // The start: five presses, every one held, two of them the Switch's, its power and its input.
    assert.deepEqual(devicesOf(start), ['LG_TV', 'Kodi', 'Switch', 'Switch', 'LG_TV']);
    assert.equal(step(start).presses.length, 5);
    assert.deepEqual(step(start).verdicts.map((one) => one.ok), [true, true, true, true, true]);

    // Play to Kodi, Volume Up to the LG TV, the devices of those roles, and the Switch reached again only at All Off.
    assert.deepEqual(step(start + 1).expect.slice(0, 2), [{ device: 'Kodi', command: 'Play' }, { device: 'LG_TV', command: 'VolumeUp' }]);
    assert.deepEqual(devicesOf(start + 1).slice(2), ['Kodi', 'LG_TV', 'Switch']);
    assert.equal(step(start + 1).presses.length, 5);
    assert.deepEqual(step(start + 1).verdicts.map((one) => one.ok), [true, true, true, true, true]);

  });
