/**
 * An activity's Help, built from a document, as it ran on a Harmony 650: the test setup built with every activity's
 * Help, synced to the bench unit through its adoption record and run on the infrared monitor.
 *
 * **What was run.** The lab's `work/help-650/h650-help.json`, the test setup's seven devices and five activities with
 * Help built in every activity, its build kept beside it as `.built.bin`. The bench test `irtests/done/650-activity-help.json`:
 * All Off, Watch TV (TV kijken), then Help and the answers No, No, Yes, No, Yes and the key under the screen, Exit Help;
 * then Listen to Music (Muziek), Help twice, and All Off. TV kijken switches on the LG TV and the Denon by codes of their
 * own and the KPN box by a toggle, and sets the LG TV's HDMI 1 and the Denon's CBL/SAT; Muziek switches on Kodi and the
 * Sony by toggles and steps the Sony to its input.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **Every press is a code the build stores**, matched from its pulses against the build alone, and every start and
 *    All Off is what the takeover walk of the build sends, `runs650.ts`; a Help step is walked as sending nothing,
 *    since the walk does not read Help, and the run's codes there are held to the help the build holds instead.
 * 2. **Each Help step sends what the codec's reading of the build's help says that answer sends**, `fourSlotActivityHelp`
 *    on the codec's `./build`, its lists turned into codes by their sends: Help in TV kijken sends the attempt, the
 *    powers and inputs a second send does not undo; the first No enters the KPN box's question, whose toggling power is
 *    not sent unasked; the second No is that question's No, the toggle; Yes goes back to "Did that fix the problem?";
 *    No enters the LG TV's question, which sends its power on; Yes on a first question goes on to the next, the Denon's,
 *    which sends its power on; Exit Help sends nothing. Muziek's help has no attempt, every command of it toggling or
 *    stepping, and its first question sends nothing on entering, so both presses of Help send nothing.
 * 3. **The questions are the build's, in the document's words**, read off the help screens, and ask about the
 *    activity's own devices alone, Smart help: the devices the questions of TV kijken name are the document's devices
 *    of that activity. Which screen showed was checked by eye at the bench, test notes.
 * 4. **Named by the document**, every press of the Help steps, `documentcodes.ts`.
 *
 * **The control** reads the same answers with the three questions in another order: it disagrees at the four answers
 * that send or enter a question and agrees at the attempt, the Yes back and Exit Help, which no order changes.
 *
 * **What would have falsified it**: a Help step sending a code the reading does not name for that answer, or none where
 * it names one; an attempt in Muziek; a code outside the build.
 *
 * **What this does not show**: the advanced help, held five seconds, which is not built; Off's help; the counters a Yes
 * bumps in Logitech's compiles, which ours do not carry; whether the help's sends wait for each device's delay between
 * devices, which no step here could tell; any model but the 650.
 *
 * **Sources checked first**: the unit's test notes, `docs/test-notes/harmony-650.md`; the codec's test of the help,
 * `packages/config/test/families/harmony-600-650-700/help.test.ts`, and the reading it holds,
 * `reference/architectures/harmony-600-650-700/compiler.md`, "An activity's Help"; the bench test's own description.
 * Logitech's client was not consulted: the question is what a configuration of ours does on a remote. **Which
 * architectures**: the Harmony 650 on application 0.4, one unit, one run; the 600, 665 and 700 build the same help and
 * have not run it.
 *
 * The document carries the setup and no account; this file asserts equalities, counts and names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { activities, parse, type Container } from '@freeharmony-sdk/config/node';
import { fourSlotActivityHelp, helpScreenLines, type ActivityHelpRead } from '@freeharmony-sdk/config/build';
import * as lab from '@freeharmony-sdk/lab';

import type { Step } from '../takeover/takeoverbench.ts';
import {
  PREAMBLE,
  asWalked,
  builtOf,
  documentOf,
  heardCodes,
  heardNames,
  listCodes,
  runOf,
  walkedCodes,
} from './runs650.ts';

const DOCUMENT = 'h650_help_document';
const RUN = 'h650_help_run';

/** The steps after the preamble, as the walk reads them; a Help step sends nothing the walk reads. */
const STEPS: readonly Step[] = [
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: ['Watch TV'], presses: [{ start: 'TV kijken' }] },
  { keys: ['Help'], presses: [] },
  { keys: ['No'], presses: [] },
  { keys: ['No'], presses: [] },
  { keys: ['Yes'], presses: [] },
  { keys: ['No'], presses: [] },
  { keys: ['Yes'], presses: [] },
  { keys: ['Key under the screen'], presses: [] },
  { keys: ['Listen to Music'], presses: [{ start: 'Muziek' }] },
  { keys: ['Help'], presses: [] },
  { keys: ['Help'], presses: [] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
];

/** The places in `STEPS` of TV kijken's Help and its answers, and of Muziek's two presses of Help. */
const TV_HELP = [2, 3, 4, 5, 6, 7, 8];
const MUSIC_HELP = [10, 11];

/** An activity's help, found by the activity's name. */
function helpOf(c: Container, name: string): ActivityHelpRead {

  const set = activities(c).find((one) => one.name === name)?.set;
  const help = fourSlotActivityHelp(c).find((one) => one.set === set);
  assert.ok(help !== undefined, `${name} has a help`);

  return help;

}

/**
 * What each press of TV kijken's Help and its answers sends, by the help's reading: Help the attempt; No to "Did that
 * fix the problem?" entering the first question; No to it, its No; Yes to "Now is", back to "Did that fix the
 * problem?", which sends nothing; No entering the second question; Yes to a first question entering the next; Exit
 * Help nothing. `order` reads the first three questions in another order, for the control.
 */
function predictedTvHelp(
  c: Container,
  help: ActivityHelpRead,
  order: readonly number[] = [0, 1, 2],
): string[][] {

  const [kpn, lg, denon] = order.map((at) => help.questions[at]);

  return [
    listCodes(c, help.attempt!.sends),
    listCodes(c, kpn!.entered),
    listCodes(c, kpn!.sends),
    [],
    listCodes(c, lg!.entered),
    listCodes(c, denon!.entered),
    [],
  ];

}

/** Whether each press of TV kijken's Help is the codes predicted at its place, a press of two codes alike either. */
function agreeing(heard: readonly (readonly (readonly string[])[])[], predicted: readonly (readonly string[])[]): boolean[] {
  return TV_HELP.map((at, k) => heard[at]!.length === predicted[k]!.length
    && predicted[k]!.every((code, n) => heard[at]![n]!.includes(code)));
}

test('the run is the bench test\'s steps, and every press is a code the build stores, each start and All Off as the walk predicts',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const built = builtOf(DOCUMENT);
    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => step.instruction), [
      PREAMBLE,
      'All Off',
      'Watch TV, wait until the remote is done',
      'Help',
      'No',
      'No',
      'Yes',
      'No',
      'Yes',
      'Key under the screen',
      'Listen to Music, wait until the remote is done',
      'Help',
      'Help',
      'All Off',
    ]);
    assert.deepEqual(run.steps[0]!.presses, []);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    const heard = heardCodes(built, run);
    const walked = walkedCodes(parse(built), STEPS);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [0, 5, 4, 0, 1, 0, 1, 1, 0, 7, 0, 0, 3]);

    // The starts and All Off as the walk has them; the Help steps are held below.
    for (const at of [0, 1, 9, 12]) {
      assert.ok(asWalked(heard[at]!, walked[at]!), `${STEPS[at]!.keys.join(', ')}`);
    }

  });

test('each press of Help and its answers in TV kijken sends what the build\'s help states for it, and Muziek\'s Help sends nothing',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const built = builtOf(DOCUMENT);
    const c = parse(built);
    const heard = heardCodes(built, runOf(RUN));

    const tv = helpOf(c, 'TV kijken');
    const predicted = predictedTvHelp(c, tv);

    assert.deepEqual(agreeing(heard, predicted), TV_HELP.map(() => true));
    assert.deepEqual(predicted.map((codes) => codes.length), [4, 0, 1, 0, 1, 1, 0]);

    // Muziek's help asks at once: no attempt, and its first question sends nothing on entering.
    const music = helpOf(c, 'Muziek');

    assert.equal(music.attempt, undefined);
    assert.deepEqual(music.questions[0]!.entered, []);
    assert.deepEqual(MUSIC_HELP.map((at) => heard[at]!.length), [0, 0]);

  });

test('the help\'s questions are the build\'s, in the document\'s words, and ask about the activity\'s own devices alone',
  lab.skipUnless(DOCUMENT), () => {

    const c = parse(builtOf(DOCUMENT));
    const tv = helpOf(c, 'TV kijken');
    const music = helpOf(c, 'Muziek');

    assert.deepEqual(helpScreenLines(c, tv.attempt!.mode), ['Attempting to fix the', 'problem...']);
    assert.deepEqual(tv.questions.map((one) => one.text), [
      'Is the KPN on?',
      'Is the LG TV on?',
      'Is the Denon on?',
      'Is the LG TV set to the HDMI 1 input?',
      'Is the Denon set to the CBL/SAT input?',
    ]);
    assert.equal(music.questions[0]!.text, 'Is the Kodi on?');

    // Smart help: the devices asked about are the document's devices of the activity, and no other.
    const document = documentOf(DOCUMENT) as unknown as {
      activities: { name: string; devices: { device: string }[] }[];
    };
    const own = document.activities
      .find((one) => one.name === 'TV kijken')!.devices
      .map((one) => one.device);
    const asked = tv.questions.map((one) => /^Is the (.+?) (on\?|set to)/.exec(one.text)![1]!);

    assert.deepEqual([...new Set(asked)].sort(), [...own].sort());

  });

test('by the document\'s names, Help in TV kijken sends the powers on and the inputs, then the answers the KPN box, the LG TV and the Denon',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const names = heardNames(documentOf(DOCUMENT), runOf(RUN));

    assert.deepEqual(TV_HELP.map((at) => names[at]), [
      [
        'LG TV PowerOn',
        'Denon PowerOn or Denon PowerOn-MainZone',
        'LG TV InputHdmi1',
        'Denon InputCbl/Sat',
      ],
      [],
      ['KPN PowerToggle'],
      [],
      ['LG TV PowerOn'],
      ['Denon PowerOn or Denon PowerOn-MainZone'],
      [],
    ]);

  });

test('the control: the same answers read with the three questions in another order disagree where an answer sends',
  lab.skipUnless(DOCUMENT, RUN), () => {

    const built = builtOf(DOCUMENT);
    const c = parse(built);
    const heard = heardCodes(built, runOf(RUN));
    const rotated = predictedTvHelp(c, helpOf(c, 'TV kijken'), [1, 2, 0]);

    // The attempt, the Yes back to "Did that fix the problem?" and Exit Help still agree; every question's answer does not.
    assert.deepEqual(agreeing(heard, rotated), [true, false, false, true, false, false, true]);

  });
