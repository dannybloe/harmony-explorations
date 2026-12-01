/**
 * A device and an activity removed through the toolkit, and two delays stated, as they ran on a Harmony 650: the test
 * setup after the toolkit's `remove` took the Kodi out and then Plasma kijken, with the Plasma's power on delay and the
 * Denon's delay between devices stated, synced to the bench unit through its adoption record and run on the infrared
 * monitor.
 *
 * **What was run.** The lab's `work/removals-650/h650-removals.json`, its build kept beside it. The bench test
 * `irtests/done/650-removals.json`: Watch a Movie, Play, All Off, Listen to Music, All Off, then the list of devices and
 * the list of activities looked at. The monitor's log of the session holds 32 frames before the run, an earlier start of
 * the same test whose steps were marked out of step with the presses and which is not read.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The document is the toolkit's.** The test setup as the lab holds it, `work/help-650/h650-help.json`, which is the
 *    repository's reference `h650-test`, with the Kodi removed through `recipe.remove` and then Plasma kijken, is the run's
 *    document but for the two delays: the toolkit said what happened to each activity that used the Kodi, marked the
 *    three of them, Film kijken, Muziek and Kodi kijken, as needing attention with the keys that now send nothing, and
 *    took nothing else away. The 650 builds no favourite channels, so a removal has none to settle on it.
 * 2. **The build holds neither**: its devices are the test setup's but the Kodi, and its activities the test setup's but
 *    Plasma kijken. That the remote's lists of devices and activities did not show them was seen at the bench and is in no
 *    run file; what the build holds is asserted instead.
 * 3. **No code of the Kodi was heard**: every press of the run, matched against the build of the run before, which
 *    holds the Kodi, is a code of another device; in that run the Kodi's power was heard at Watch a Movie and All Off.
 *    Play in Film kijken, a key of the Kodi's the toolkit marked as sending nothing now, sent nothing, by the run and by
 *    the monitor's log, a second file written by another path.
 * 4. **Every press is a code the build stores, and every step is what the takeover walk of the build sends**, matched
 *    from the pulses against the build alone, `runs650.ts`, and named by the document's own definitions.
 * 5. **The two delays, as the build states them**, read off it by the takeover, `beginTakeover`, against the build of the
 *    run before, the same setup with the definition's delays, read the same way:
 *    * **the power on delay**, 9.0 s against 5.0 s: from the Plasma's PowerOn to its input, start to start by the host's
 *      clock, 10640 ms against 6686 ms, 3954 ms more where the delays differ by 4000;
 *    * **the delay between devices**, 2.0 s against 0.5 s: the silence the receiver read in front of the Denon's code
 *      that followed another device's, 2115 ms before its PowerOn and before its PowerOff, against 633 ms before its
 *      PowerOn in the run before, 1482 ms more where the delays differ by 1500.
 *
 *    Each difference is held within a tenth of a second, the unit a configuration states a delay in: what the remote adds
 *    of its own, the time a code takes and the silence after it, is in both runs and falls out of the difference. Each
 *    interval is also at least the delay its build states.
 *
 * **What would have falsified it**: a code of the Kodi heard, or anything heard at Play; the Kodi or Plasma kijken in the
 * build; the document differing from the toolkit's removal in anything but the two delays; an interval that did not move
 * with the delay stated.
 *
 * **What this does not show**: a delay after an input change or between commands stated in a document, neither of which
 * this run states; a delay put back to its default heard after one stated, the run before holding the definition's
 * without one ever stated; a removal on any model but the 650.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-650.md`, "A device and an activity removed,
 * and two delays stated"; `reference/remotes/harmony-650/features.md`, "Delays", for where the delay between devices is
 * waited; the codec's tests of a removal's build, `packages/config/test/recipe/toolkitremovalbuilds.test.ts`, and of the
 * marks, `toolkitattention.test.ts`. Logitech's client was not consulted: the question is what a configuration of ours
 * does on a remote. **Which architectures**: the Harmony 650 on application 0.2, one unit, one run; the 600, 665 and 700
 * build the same and have not run it.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and lengths.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  activities,
  beginTakeover,
  devices,
  parse,
  recipe,
  type Recipe,
} from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import type { Step } from '../takeover/takeoverbench.ts';
import {
  PREAMBLE,
  asWalked,
  builtOf,
  documentOf,
  framesInSteps,
  heardCodes,
  heardNames,
  loggedFrames,
  runOf,
  walkedCodes,
} from './runs650.ts';

const DOCUMENT = 'h650_removals_document';
const RUN = 'h650_removals_run';
const LOG = 'h650_removals_monitor_log';
/** The test setup as the lab holds it, the reference the removals were made from. */
const PLAIN = 'h650_help_document';
/** The run before on the unit: the same setup with the Kodi and the definition's delays. */
const BEFORE = 'h650_repeat_count_document';
const BEFORE_RUN = 'h650_repeat_count_run';

/** The steps after the preamble, as the walk reads them; a step that only looks at a list has no press. */
const STEPS: readonly Step[] = [
  { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] },
  { keys: ['Play'], presses: [{ key: 'Play' }] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Listen to Music'], presses: [{ start: 'Muziek' }] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Devices'], presses: [] },
  { keys: ['Activities'], presses: [] },
];

/** The places in `STEPS` of Watch a Movie, Play and the first All Off. */
const MOVIE = 0;
const PLAY = 1;
const ALL_OFF = 2;

/** A tenth of a second, the unit a configuration states a delay in, in milliseconds. */
const TENTH = 100;

/** A document's devices' stated timing, by name, as a document holds it. */
const timingOf = (document: Recipe): [string, unknown][] => document.devices.map((one) => [one.name, one.timing]);

/** A device's delays as the takeover reads them off a build. */
function delaysOf(built: Uint8Array, device: string): { powerOnDelay?: number; interDeviceDelay?: number } {

  const found = beginTakeover(parse(built)).devices.find((one) => one.name === device);
  assert.ok(found?.timing !== undefined, `${device}'s timing is read`);

  return found.timing;

}

/** The press of a run named `name` in the step at `step` after the preamble, by its place among the step's presses. */
function placeOf(
  names: readonly (readonly string[])[],
  step: number,
  name: string,
): number {

  const at = names[step]!.indexOf(name);
  assert.ok(at >= 0, `${name} in step ${step}`);

  return at;

}

test('the toolkit\'s removal of a device and an activity, built and run: the activities that used the device marked, neither in the build, no code of the device heard and its key sending nothing',
  lab.skipUnless(DOCUMENT, RUN, LOG, PLAIN, BEFORE, BEFORE_RUN), () => {

    proves(13, ['harmony-650'], [
      'packages/bench/test/harmony-600-650-700/removals-runs.test.ts',
      'docs/test-notes/harmony-650.md#a-device-and-an-activity-removed-and-two-delays-stated-30-november-2026',
    ]);
    proves(26, ['harmony-650'], [
      'packages/bench/test/harmony-600-650-700/removals-runs.test.ts',
      'docs/test-notes/harmony-650.md#a-device-and-an-activity-removed-and-two-delays-stated-30-november-2026',
    ]);

    // The toolkit's removal of the test setup, the Kodi and then Plasma kijken, is the document but for the two delays.
    const setup = recipe.open(documentOf(PLAIN) as unknown as Recipe);
    const kodi = setup.devices.find((one) => one.name === 'Kodi')!.id!;
    const withoutKodi = recipe.remove(setup, { device: kodi });
    const plasmaKijken = withoutKodi.document.activities.find((one) => one.name === 'Plasma kijken')!.id!;
    const removed = recipe.remove(withoutKodi.document, { activity: plasmaKijken });
    const document = recipe.open(documentOf(DOCUMENT) as unknown as Recipe);
    const undelayed = {
      ...document,
      devices: document.devices.map((one) => {
        const { timing: _stated, ...rest } = one;
        return rest;
      }),
    };

    assert.deepEqual(undelayed, removed.document);
    assert.deepEqual(removed.effects, []);
    assert.deepEqual(timingOf(document).filter((one) => one[1] !== undefined), [
      ['Plasma', { powerOnDelay: 9000 }],
      ['Denon', { interDeviceDelay: 2000 }],
    ]);

    // What the removal of the Kodi said: the three activities that used it, each marked.
    const marked = withoutKodi.effects
      .map((one) => one.message)
      .filter((one) => one.includes('needs attention'))
      .map((one) => one.split(' needs attention')[0]);

    assert.deepEqual(marked, ['activity Film kijken', 'activity Muziek', 'activity Kodi kijken']);
    assert.deepEqual(
      document.activities.map((one) => [one.name, (one.attention ?? []).map((mark) => mark.happened)]),
      [['TV kijken', []], ['Film kijken', ['device-removed']], ['Muziek', ['device-removed']], ['Kodi kijken', ['device-removed']]],
    );

    // The build holds the test setup's devices and activities but the two removed.
    const built = builtOf(DOCUMENT);
    const plain = parse(builtOf(PLAIN));

    assert.deepEqual(devices(parse(built)).map((one) => one.name), devices(plain).map((one) => one.name).filter((one) => one !== 'Kodi'));
    assert.deepEqual(activities(parse(built)).map((one) => one.name), activities(plain).map((one) => one.name).filter((one) => one !== 'Plasma kijken'));

    // No press is a code of the Kodi, matched against the build of the run before, which holds it.
    const before = builtOf(BEFORE);
    const kodiGroup = devices(parse(before)).find((one) => one.name === 'Kodi')!.group;
    const ofKodi = (codes: readonly string[]): boolean => codes.some((one) => Number(one.split('.')[0]) === kodiGroup);
    const run = runOf(RUN);
    const heardBefore = heardCodes(before, run).flat();

    assert.equal(heardBefore.length, 11);
    assert.ok(heardBefore.every((codes) => codes.length > 0 && !ofKodi(codes)));

    // The control: in the run before, the Kodi's power at Watch a Movie and at All Off.
    assert.deepEqual(heardCodes(before, runOf(BEFORE_RUN)).map((step) => step.filter(ofKodi).length), [0, 0, 1, 1]);

    // Play, a key of the Kodi's that the toolkit marked as sending nothing now: no press, and no frame in the log.
    const film = document.activities.find((one) => one.name === 'Film kijken')!;
    const play = film.attention![0]!.keys!.find((one) => one.key === 'Play')!;

    assert.deepEqual([play.was, play.now], [{ device: 'Kodi', command: 'Play' }, { nothing: true }]);
    assert.deepEqual(run.steps[PLAY + 1]!.presses, []);
    assert.equal(framesInSteps(loggedFrames(LOG), run)[PLAY + 1], 0);

  });

test('the run is the bench test\'s steps, every press a code the build stores and every step the walk\'s, and the log holds its frames and an earlier start before it',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    const built = builtOf(DOCUMENT);
    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'Watch a Movie, wait until the remote is done',
      'Play',
      'All Off, wait until the remote is done',
      'Listen to Music, wait until the remote is done',
      'All Off, wait until the remote is done',
      'Devices, look whether Kodi is in the list',
      'Activities, look whether Plasma kijken is in the list',
    ]);
    assert.deepEqual(run.steps[0]!.presses, []);

    const heard = heardCodes(built, run);
    const walked = walkedCodes(parse(built), STEPS);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [4, 0, 2, 4, 1, 0, 0]);
    assert.deepEqual(walked.map((step, at) => asWalked(heard[at]!, step)), STEPS.map(() => true));
    assert.deepEqual(heardNames(documentOf(DOCUMENT), run), [
      ['Plasma PowerOn', 'Denon PowerOn or Denon PowerOn-MainZone', 'Denon InputMediaPlayer', 'Plasma InputHdmi2'],
      [],
      ['Plasma PowerOff', 'Denon PowerOff or Denon PowerOff-MainZone'],
      ['Sony HT PowerToggle', 'Sony HT Function', 'Sony HT Function', 'Sony HT Function'],
      ['Sony HT PowerToggle'],
      [],
      [],
    ]);

    // The log: per step the frames the run holds, its presses and their repeats; before the run, the earlier start.
    const log = loggedFrames(LOG);
    const counted = run.steps.map((step) => step.presses.reduce((sum, one) => sum + 1 + one.repeats, 0));

    assert.deepEqual(framesInSteps(log, run), counted);
    assert.equal(log.length - counted.reduce((sum, one) => sum + one, 0), 32);
    assert.equal(log.filter((one) => Date.parse(one.at) < Date.parse(run.startedAt)).length, 32);

  });

test('a power on delay and a delay between devices stated in the document are the build\'s, and the intervals heard moved with them against the run before',
  lab.skipUnless(DOCUMENT, RUN, BEFORE, BEFORE_RUN), () => {

    const built = builtOf(DOCUMENT);
    const before = builtOf(BEFORE);

    // The build's delays, read off it, are the document's, and the run before's the definition's.
    const powerOn = [delaysOf(built, 'Plasma').powerOnDelay!, delaysOf(before, 'Plasma').powerOnDelay!];
    const between = [delaysOf(built, 'Denon').interDeviceDelay!, delaysOf(before, 'Denon').interDeviceDelay!];

    assert.deepEqual([powerOn, between], [[9000, 5000], [2000, 500]]);

    const runs = { now: runOf(RUN), before: runOf(BEFORE_RUN) };
    const names = {
      now: heardNames(documentOf(DOCUMENT), runs.now),
      before: heardNames(documentOf(BEFORE), runs.before),
    };
    // Watch a Movie, by its place among the steps after the preamble: the first in this run, the third in the one before.
    const movie = { now: MOVIE, before: 2 };

    // The power on delay: from the Plasma's PowerOn to its input, start to start.
    const powerToInput = (way: 'now' | 'before'): number => {

      const presses = runs[way].steps[movie[way] + 1]!.presses;
      const on = placeOf(names[way], movie[way], 'Plasma PowerOn');
      const input = placeOf(names[way], movie[way], 'Plasma InputHdmi2');

      return presses[input]!.atMs - presses[on]!.atMs;

    };
    const intervals = [powerToInput('now'), powerToInput('before')];

    assert.deepEqual(intervals, [10640, 6686]);
    assert.ok(intervals.every((one, at) => one >= powerOn[at]!));
    assert.ok(Math.abs(intervals[0]! - intervals[1]! - (powerOn[0]! - powerOn[1]!)) < TENTH, `${intervals[0]! - intervals[1]!} ms`);

    // The delay between devices: the silence in front of the Denon's code that followed another device's.
    const silenceBefore = (way: 'now' | 'before', step: number, name: string): number => {

      const at = placeOf(names[way], step, name);
      assert.ok(at > 0 && !names[way][step]![at - 1]!.startsWith('Denon'), `${name} follows another device's code`);

      return runs[way].steps[step + 1]!.presses[at]!.frame.gapUs! / 1000;

    };
    const now = [
      silenceBefore('now', MOVIE, 'Denon PowerOn or Denon PowerOn-MainZone'),
      silenceBefore('now', ALL_OFF, 'Denon PowerOff or Denon PowerOff-MainZone'),
    ];
    const earlier = silenceBefore('before', movie.before, 'Denon PowerOn or Denon PowerOn-MainZone');

    assert.deepEqual([...now, earlier], [2115, 2115, 633]);
    assert.ok(now.every((one) => one >= between[0]!) && earlier >= between[1]!);
    assert.ok(Math.abs(now[0]! - earlier - (between[0]! - between[1]!)) < TENTH, `${now[0]! - earlier} ms`);

  });
