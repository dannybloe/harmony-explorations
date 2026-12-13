/**
 * The bench test of a Harmony One configuration of Logitech's taken over, `irtests/done/one-takeover.json`, held against a
 * build of the document the spare Harmony One is synced with and against Logitech's compile it was taken over from.
 *
 * **What the files are.** Logitech's compile is `one_config`: a Harmony One's five devices and eight activities as
 * Logitech's software compiled them, the One compile the codec's kept codes test takes over with nothing chosen. The
 * document is that configuration taken over as an application takes one over, `beginTakeover` and `finishTakeover`
 * with nothing chosen, so every device keeps the codes the remote stored: `bench/documents/takeover-one/one-takeover.json`,
 * made by `make-document.ts` beside it. The test builds that document as a sync does, so it holds what the remote will
 * be given, whatever moment the sync stamps.
 *
 * **What this holds.** Every step is walked on both files with `takeovermodel.ts`, the takeover's own reading of a
 * file with which devices are on kept from press to press, and the two are compared by each code's bytes. Every start
 * of the eight activities, the switch between two, and every key in an activity and in the Denon's own mode sends the
 * same codes to the same devices in the same order; Off does not wherever two devices or more are on, five steps of the
 * run: our build switches the devices off in the order of the document's devices, Logitech's compile in an order of
 * its own, which nothing a takeover reads states.
 *
 * **The expectations** are the codes the model says a run can be held to, `heardOrder`, each named as the monitor names
 * the compile's code of the same bytes, since every code ours sends is one the compile stores and `BENCH_CONFIGS` lists
 * the compile. **The control** judges pretend presses: each step's codes as the model sends them, ours and then
 * Logitech's, through the bench's own `judge`. Ours hold every verdict; Logitech's fail at exactly the five Off steps and
 * hold everywhere else.
 *
 * **What it does not show**: what the remote does. That is the run's.
 *
 * **Which architectures**: architecture 12, the Harmony One.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildFromRecipe, devices, irGroups, parse, payloadOf, type Container } from '@freeharmony-sdk/config/node';
import {
  filePath,
  IR_ARCHIVE_SAMPLE,
  needing,
  require_,
  skipWithoutIrArchiveSample,
  skipWithoutLab,
} from '@freeharmony-sdk/lab';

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
import type { Sent, TakeoverRemote } from './takeovermodel.ts';

/** Logitech's compile, by its lab name, and the document taken over from it, by its path in the lab. */
const COMPILE = 'one_config';
const DOCUMENT = 'bench/documents/takeover-one/one-takeover.json';
const DEFINITION = 'one-takeover';

/** The instruction of the step before the presses, which sends nothing. */
const PREAMBLE = 'Off the cable, point at the Flirc';

/** The keys of the two after an activity's start: its Play and its volume, then Off. */
const KEYS_AND_OFF: Step = {
  keys: ['Play', 'Volume Up', 'Off'],
  presses: [{ key: 'Play' }, { key: 'VolumeUp' }, { allOff: true }],
};

/**
 * Each step after the preamble. My Activities holds three rows a page, in the document's order: Kodi kijken,
 * Bluetooth and LG WebOS; PlayStation 3, TV kijken and HDMI Extra; Chromecast and Heos/Spotify. TV kijken's device list
 * puts its own devices first, the Denon third.
 */
const STEPS: readonly Step[] = [
  { keys: ['Activities', 'page 2', 'TV kijken'], presses: [{ start: 'TV kijken' }] },
  {
    keys: ['Volume Up', 'Channel Up', 'Info'],
    presses: [{ key: 'VolumeUp' }, { key: 'ChannelUp' }, { key: 'Info' }],
  },
  {
    keys: ['Devices', 'Denon', 'Volume Up', 'Info'],
    presses: [{ device: 'Denon', key: 'VolumeUp' }, { device: 'Denon', key: 'Info' }],
  },
  { keys: ['Activities', 'page 2', 'PlayStation 3'], presses: [{ start: 'PlayStation 3' }] },
  KEYS_AND_OFF,
  { keys: ['Activities', 'Kodi kijken'], presses: [{ start: 'Kodi kijken' }] },
  KEYS_AND_OFF,
  { keys: ['Activities', 'Bluetooth'], presses: [{ start: 'Bluetooth' }] },
  KEYS_AND_OFF,
  { keys: ['Activities', 'LG WebOS'], presses: [{ start: 'LG WebOS' }] },
  KEYS_AND_OFF,
  { keys: ['Activities', 'page 2', 'HDMI Extra'], presses: [{ start: 'HDMI Extra' }] },
  KEYS_AND_OFF,
  { keys: ['Activities', 'page 3', 'Chromecast'], presses: [{ start: 'Chromecast' }] },
  KEYS_AND_OFF,
  { keys: ['Activities', 'page 3', 'Heos/Spotify'], presses: [{ start: 'Heos/Spotify' }] },
  KEYS_AND_OFF,
];

/** The steps where ours is meant to differ from Logitech's compile, by their place in `STEPS`: Off with two devices on. */
const DIFFERING_STEPS: readonly number[] = [4, 6, 10, 12, 14];

function definition(): TestDefinition {

  const found = testDefinitions(fileURLToPath(new URL('../../irtests/', import.meta.url)))
    .concat(testDefinitions(fileURLToPath(new URL('../../irtests/done/', import.meta.url))))
    .find((one) => one.id === DEFINITION);

  assert.ok(found, `${DEFINITION}.json in irtests/ or irtests/done/`);

  return found.definition;

}

let builtBytes: Uint8Array | undefined;

/** The document built as a sync builds it, once; the codes do not depend on the moment stamped. */
function ours(): Container {

  if (builtBytes === undefined) {

    const path = filePath(DOCUMENT);

    // Once the test runs, a missing document fails rather than skips: the claim is about this one file.
    assert.ok(path !== undefined, `${DOCUMENT} is there`);

    const built = buildFromRecipe(JSON.parse(readFileSync(path, 'utf8')), { builtAt: '2026-11-27T12:00:00' });
    if (built.kind !== 'configuration') assert.fail(`a build of ${built.kind}`);
    builtBytes = built.bytes;

  }

  return parse(builtBytes);

}

const theirs = (): Container => parse(payloadOf(require_(COMPILE)));

/** A send by its device's name and its code's bytes, the form two files are compared in. */
function byBytes(c: Container, remote: TakeoverRemote, one: Sent): string {
  return `${remote.takeover.devices[one.device]!.name} ${codeBytes(c, groupOf(c, remote, one), one.code)} ${one.kind}`;
}

/** Each step's codes on a file, by their bytes, in the order the model queues them. */
function bytesSteps(c: Container): string[][] {

  const walked = walk(c, STEPS);

  return walked.steps.map((step) => step.sent.map((one) => byBytes(c, walked.remote, one)));

}

/** The compile's code a send of ours is: the same bytes in the group of the device of the same name. */
function inCompile(c: Container, remote: TakeoverRemote, compile: Container, one: Sent): { group: number; code: number } {

  const label = remote.takeover.devices[one.device]!.name?.replaceAll(' ', '_');
  const want = codeBytes(c, groupOf(c, remote, one), one.code);
  const group = devices(compile).find((device) => device.name === label)?.group ?? -1;
  const code = group < 0 ? -1 : irGroups(compile)![group]!.addresses.findIndex((_, at) => codeBytes(compile, group, at) === want);

  assert.ok(code >= 0, `${spelled(remote, one)} is a code the compile stores`);

  return { group, code };

}

/** The bench's book of the compile, its codes named from the catalogue as the bench names them. */
function book(blob: Uint8Array): CodeBook {

  const named = new CodeBook((name) => (name === COMPILE ? blob : undefined), [COMPILE], IR_ARCHIVE_SAMPLE);
  named.nameFromCatalogue(BENCH_CODESETS);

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

test('the build sends the codes Logitech\'s compile sends, by their bytes, in the same order but for Off',
  needing(skipWithoutLab()), () => {

    const [a, b] = [bytesSteps(ours()), bytesSteps(theirs())];

    STEPS.forEach((_, at) => {
      if (DIFFERING_STEPS.includes(at)) return;
      assert.deepEqual(a[at], b[at], `step ${at + 2}`);
    });

    // Off sends the same codes in another order: ours in the order of the document's devices, Logitech's its own.
    for (const at of DIFFERING_STEPS) {
      assert.deepEqual([...a[at]!].sort(), [...b[at]!].sort(), `step ${at + 2}`);
      assert.notDeepEqual(a[at], b[at], `step ${at + 2}`);
    }

    // The devices Off switches off, in the order it sends their codes.
    const offs = (c: Container): (string | undefined)[][] => {
      const walked = walk(c, STEPS);
      return DIFFERING_STEPS.map((at) => walked.steps[at]!.sent
        .filter((one) => one.kind === 'power-off')
        .map((one) => walked.remote.takeover.devices[one.device]!.name));
    };

    const two = (first: string, second: string): string[][] => [[first, second], [first, second], [first, second], [first, second]];

    assert.deepEqual(offs(ours()), [['Denon', 'PS3', 'TV'], ...two('Denon', 'TV')]);
    assert.deepEqual(offs(theirs()), [['TV', 'Denon', 'PS3'], ...two('TV', 'Denon')]);

  });

test('every expectation in the bench test is what the monitor will name the compile\'s code of the bytes the build sends, where its order is certain',
  needing(skipWithoutLab(), skipWithoutIrArchiveSample()), () => {

    const c = ours();
    const blob = payloadOf(require_(COMPILE));
    const compile = parse(blob);
    const named = book(blob);

    assert.ok(BENCH_CONFIGS.includes(COMPILE), 'the compile is on the bench\'s list, so the monitor names its codes');

    const walked = walk(c, STEPS);
    const expected = walked.steps.map((step) => step.heard.map((one) => {
      const { group, code } = inCompile(c, walked.remote, compile, one);
      const found = expectationOf(named, COMPILE, compile, group, code);
      assert.ok(found, `${spelled(walked.remote, one)} is a code the compile stores`);
      return found;
    }));

    assert.deepEqual(definition().steps.slice(1).map((step) => step.expect ?? []), expected);
    assert.equal(expected.flat().length, 61);

  });

test('the control: judged against what each file sends, ours holds every verdict and Logitech\'s fails at the five Off steps alone',
  needing(skipWithoutLab(), skipWithoutIrArchiveSample()), () => {

    const c = ours();
    const blob = payloadOf(require_(COMPILE));
    const compile = parse(blob);
    const named = book(blob);
    const steps = definition().steps.slice(1);

    // Every code a step sends, judged or not, press after press, within a press in the order the model says it goes
    // out, as the compile's codes of the same bytes, which the monitor names them by.
    const verdicts = (file: Container): boolean[] => {
      const walked = walk(file, STEPS);
      return walked.steps.map((step, at) => {
        const presses = step.presses
          .flatMap(inSendingOrder)
          .map((one, k) => {
            const { group, code } = inCompile(file, walked.remote, compile, one);
            return pretendPress(named, COMPILE, group, code, k);
          });
        const expect: readonly Expectation[] = steps[at]!.expect ?? [];
        return judge({ expect, presses }).every((one) => one.ok);
      });
    };

    assert.deepEqual(verdicts(c), STEPS.map(() => true));
    assert.deepEqual(verdicts(compile), STEPS.map((_, at) => !DIFFERING_STEPS.includes(at)));

  });
