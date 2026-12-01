/**
 * Keys chosen in a document and an activity switched off, as they ran on a Harmony 650: the test setup with five changes
 * synced to the bench unit through its adoption record, run on the infrared monitor, and a later document with the
 * activity switched on run the same way.
 *
 * **What was run.** The lab's `work/combined-650/h650-combined.json`, the test setup with TV kijken's Channel Up given
 * the Denon's Mute and its Channel Down nothing, Film kijken's start and end given steps of their own, the Plasma stating
 * a repeat count of 3, the KPN's own Volume Up given the Denon's VolumeUp, and Muziek switched off; its build kept beside
 * it. The bench test `irtests/done/650-combined.json`: Watch TV, Channel Up, Channel Down, Watch a Movie, All Off, the
 * Plasma from Devices and its Menu, the KPN from Devices and its Volume Up and Channel Up, Listen to Music, and the list of
 * activities looked at. The start and end steps are read by `activity-steps-runs.test.ts` and the repeat count by
 * `repeat-count-runs.test.ts`. Then `work/removals-650/h650-removals.json`, read by `removals-runs.test.ts`, which holds
 * Muziek again, and whose Listen to Music is read here.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **Every press is a code the build stores, and every step is what the takeover walk of the build sends**, press for
 *    press and in the order the walk is sure of: matched from the pulses against the build alone, `runs650.ts`, and
 *    named again by the document's own definitions.
 * 2. **A key chosen in an activity**: Channel Up in TV kijken, which the document gives the Denon's Mute, sent the Denon's
 *    Mute; Channel Down, which it gives nothing, sent nothing, and the monitor's log, a second file written by another
 *    path, holds no frame inside that step.
 * 3. **A key chosen in device mode**: the KPN's own Volume Up, which the document gives the Denon's VolumeUp, sent the
 *    Denon's VolumeUp; the KPN's Channel Up beside it, which nobody chose, sent the KPN's own.
 * 4. **An activity switched off**: the build holds no Muziek among its activities, the committed sync's journal says it
 *    was left out as switched off, and Listen to Music sent nothing over a step of 54 seconds, by the run and by the log.
 *    That the list of activities did not show it was seen at the bench and is in no run file; what the build holds is
 *    asserted instead. **On again**: the next document of the unit's, after a removal, holds Muziek as the test setup does,
 *    switched on, and Listen to Music started it as the walk of that build predicts. The document is not the switched off
 *    one switched on again: that switching on gives the document back as it was is the toolkit's, held by
 *    `packages/config/test/recipe/toolkitattention.test.ts`, and the run shows the build of a document holding it.
 * 5. **The log holds exactly the run's frames**, step for step, and none before or after it.
 *
 * **The control** judges the same run by the build of the test setup without the changes, the lab's
 * `work/help-650/h650-help.json`, the repository's reference `h650-test`: it fails at Channel Up, Channel Down, Watch a
 * Movie, All Off and the KPN's Volume Up, which the changes are, and holds at the rest; and that build holds Muziek, which
 * Listen to Music would have started.
 *
 * **What would have falsified it**: a frame in Channel Down or Listen to Music; Channel Up or the KPN's Volume Up sending
 * anything but the Denon's code; the switched off activity in the build or the sync not naming it; the run holding whole
 * against the test setup's build.
 *
 * **What this does not show**: a key given a sequence, in an activity or in device mode; a key in device mode given
 * nothing; a held press; any model but the 650.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-650.md`, "Keys chosen, steps of their own, a
 * repeat count and an activity switched off"; `reference/how-a-harmony-works.md` for the two maps; the codec's tests of
 * the build of a key choice, `packages/config/test/families/harmony-600-650-700/recipekeys.test.ts`, and of an activity
 * switched off, `toolkitattention.test.ts`; `packages/bench/test/harmony-one/one-key-choices-runs.test.ts`, the same
 * claims on the Harmony One. Logitech's client was not consulted: the question is what a configuration of ours does on a
 * remote. **Which architectures**: the Harmony 650 on application 0.2, one unit, one run; the 600, 665 and 700 build the
 * same and have not run it.
 *
 * The documents carry the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { activities, parse } from '@freeharmony-sdk/config/node';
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

const DOCUMENT = 'h650_combined_document';
const RUN = 'h650_combined_run';
const LOG = 'h650_combined_monitor_log';
/** The test setup without the changes, the control's build. */
const PLAIN = 'h650_help_document';
/** The next document on the unit, Muziek switched on in it, and its run. */
const LATER = 'h650_removals_document';
const LATER_RUN = 'h650_removals_run';

/** The steps after the preamble, as the walk reads them; a step that only moves between screens has no press. */
const STEPS: readonly Step[] = [
  { keys: ['Watch TV'], presses: [{ start: 'TV kijken' }] },
  { keys: ['Channel Up'], presses: [{ key: 'ChannelUp' }] },
  { keys: ['Channel Down'], presses: [{ key: 'ChannelDown' }] },
  { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Devices', 'Plasma'], presses: [] },
  { keys: ['Menu'], presses: [{ device: 'Plasma', key: 'Menu' }] },
  { keys: ['Devices', 'KPN'], presses: [] },
  { keys: ['Volume Up'], presses: [{ device: 'KPN', key: 'VolumeUp' }] },
  { keys: ['Channel Up'], presses: [{ device: 'KPN', key: 'ChannelUp' }] },
  { keys: ['Listen to Music'], presses: [] },
  { keys: ['Activities'], presses: [] },
];

/** The places in `STEPS` of the chosen and unchosen keys and of Listen to Music. */
const CHANNEL_UP = 1;
const CHANNEL_DOWN = 2;
const VOLUME_UP = 8;
const KPN_CHANNEL_UP = 9;
const LISTEN = 10;

/** A key of the document's, in an activity or a device: what it gives the key. */
interface Chosen {
  readonly key: string;
  readonly action: { readonly device?: string; readonly command?: string; readonly nothing?: true };
}

/** The keys a document chooses in an activity or for a device, by its name. */
function chosenIn(kind: 'activities' | 'devices', name: string): readonly Chosen[] {

  const document = documentOf(DOCUMENT) as unknown as { [kind: string]: { name: string; keys?: Chosen[] }[] };

  return document[kind]!.find((one) => one.name === name)!.keys ?? [];

}

/** The committed sync's journal beside the document: the one whose command line ends in the flag. */
function committedJournal(): string {

  const document = lab.imagePath(DOCUMENT)!;
  const folder = dirname(document);
  const name = basename(document);
  const journals = readdirSync(folder)
    .filter((one) => one.startsWith(`${name}.sync-`))
    .map((one) => readFileSync(join(folder, one), 'utf8'))
    .filter((one) => one.split('\n')[0]!.endsWith(' --commit'));

  assert.equal(journals.length, 1, `one committed sync of ${name}`);

  return journals[0]!;

}

test('the run is the bench test\'s steps, every press a code the build stores and every step the walk\'s, and the log holds exactly its frames',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    const built = builtOf(DOCUMENT);
    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'Watch TV, wait until the remote is done',
      'Channel Up',
      'Channel Down',
      'Watch a Movie, wait until the remote is done',
      'All Off, wait until the remote is done',
      'Devices → Plasma',
      'Menu',
      'Devices → KPN',
      'Volume Up',
      'Channel Up',
      'Listen to Music',
      'Activities, look whether Muziek is in the list',
    ]);
    assert.deepEqual(run.steps[0]!.presses, []);

    const heard = heardCodes(built, run);
    const walked = walkedCodes(parse(built), STEPS);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [5, 1, 0, 6, 5, 0, 1, 0, 1, 1, 0, 0]);
    assert.deepEqual(walked.map((step, at) => asWalked(heard[at]!, step)), STEPS.map(() => true));

    // The log: per step the frames the run holds, its presses and their repeats, and nothing outside the run.
    const log = loggedFrames(LOG);
    const counted = run.steps.map((step) => step.presses.reduce((sum, one) => sum + 1 + one.repeats, 0));

    assert.deepEqual(framesInSteps(log, run), counted);
    assert.equal(counted.reduce((sum, one) => sum + one, 0), log.length);

  });

test('a key chosen in an activity sent the command chosen, and one given nothing sent nothing; in device mode a key given another device\'s command sent it, and the key beside it its own',
  lab.skipUnless(DOCUMENT, RUN, LOG), () => {

    assert.deepEqual(chosenIn('activities', 'TV kijken'), [
      { key: 'ChannelUp', action: { device: 'Denon', command: 'Mute' } },
      { key: 'ChannelDown', action: { nothing: true } },
    ]);
    assert.deepEqual(chosenIn('devices', 'KPN'), [{ key: 'VolumeUp', action: { device: 'Denon', command: 'VolumeUp' } }]);

    const run = runOf(RUN);
    const names = heardNames(documentOf(DOCUMENT), run);

    assert.deepEqual(names[CHANNEL_UP], ['Denon Mute']);
    assert.deepEqual(names[CHANNEL_DOWN], []);
    assert.deepEqual(names[VOLUME_UP], ['Denon VolumeUp']);
    assert.deepEqual(names[KPN_CHANNEL_UP], ['KPN ChannelUp or KPN DirectionUp']);

    // Silent by the log too, over the whole step.
    assert.equal(framesInSteps(loggedFrames(LOG), run)[CHANNEL_DOWN + 1], 0);

  });

test('an activity switched off is left out of the build and named by the sync, its key sent nothing, and switched on in the next document its key started it',
  lab.skipUnless(DOCUMENT, RUN, LOG, LATER, LATER_RUN), () => {

    proves(92, ['harmony-650'], [
      'packages/bench/test/harmony-600-650-700/key-choices-runs.test.ts',
      'docs/test-notes/harmony-650.md#keys-chosen-steps-of-their-own-a-repeat-count-and-an-activity-switched-off-30-november-2026',
      'docs/test-notes/harmony-650.md#a-device-and-an-activity-removed-and-two-delays-stated-30-november-2026',
    ]);

    const document = documentOf(DOCUMENT) as unknown as { activities: { name: string; enabled?: boolean }[] };

    assert.deepEqual(document.activities.map((one) => [one.name, one.enabled]), [
      ['TV kijken', undefined],
      ['Film kijken', undefined],
      ['Muziek', false],
      ['Kodi kijken', undefined],
      ['Plasma kijken', undefined],
    ]);

    // The build holds every activity but it, and the sync said which it left out.
    assert.deepEqual(activities(parse(builtOf(DOCUMENT))).map((one) => one.name), ['TV kijken', 'Film kijken', 'Kodi kijken', 'Plasma kijken']);
    assert.match(committedJournal(), /^sync: left out, switched off: activity Muziek \(a3\)$/m);

    // Listen to Music: no press, no frame in the log, over the whole step.
    const run = runOf(RUN);
    const step = run.steps[LISTEN + 1]!;

    assert.deepEqual(step.presses, []);
    assert.equal(framesInSteps(loggedFrames(LOG), run)[LISTEN + 1], 0);
    assert.equal(step.endedMs! - step.startedMs, 54289);

    // On again: the next document holds Muziek switched on, its build holds it, and its key started it as walked.
    const later = documentOf(LATER) as unknown as { activities: { name: string; enabled?: boolean }[] };
    const muziek = later.activities.find((one) => one.name === 'Muziek');

    assert.ok(muziek !== undefined && muziek.enabled === undefined, 'Muziek switched on');

    const built = builtOf(LATER);
    const laterRun = runOf(LATER_RUN);
    const listen = laterRun.steps.findIndex((one) => one.instruction.startsWith('Listen to Music')) - 1;
    const steps: readonly Step[] = [
      { keys: ['Watch a Movie'], presses: [{ start: 'Film kijken' }] },
      { keys: ['Play'], presses: [{ key: 'Play' }] },
      { keys: ['All Off'], presses: [{ allOff: true }] },
      { keys: ['Listen to Music'], presses: [{ start: 'Muziek' }] },
    ];
    const walked = walkedCodes(parse(built), steps);

    assert.ok(activities(parse(built)).some((one) => one.name === 'Muziek'));
    assert.equal(listen, 3);
    assert.ok(asWalked(heardCodes(built, laterRun)[listen]!, walked[listen]!));
    assert.deepEqual(heardNames(documentOf(LATER), laterRun)[listen], ['Sony HT PowerToggle', 'Sony HT Function', 'Sony HT Function', 'Sony HT Function']);

  });

test('the control: the run judged by the test setup\'s build fails at the five steps the changes are and holds at the rest, and that build holds Muziek',
  lab.skipUnless(DOCUMENT, RUN, PLAIN), () => {

    const plain = builtOf(PLAIN);
    const c = parse(plain);
    const heard = heardCodes(plain, runOf(RUN));
    const walked = walkedCodes(c, STEPS);
    const changed = [CHANNEL_UP, CHANNEL_DOWN, 3, 4, VOLUME_UP];

    assert.deepEqual(walked.map((step, at) => asWalked(heard[at]!, step)), STEPS.map((_, at) => !changed.includes(at)));
    assert.ok(activities(c).some((one) => one.name === 'Muziek'));

  });
