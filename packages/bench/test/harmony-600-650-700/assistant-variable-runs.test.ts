/**
 * The Remote Assistant built by us, run again on the bench Harmony 650 with its variable read over USB between the
 * steps: what the run's own files hold of it.
 *
 * **What the Remote Assistant is.** A screen the remote shows after an activity starts and after All Off, asking the
 * person to press Help if a device did not respond; its lower left key, "Turn off Assistant", stops it. Which of the two
 * it does is one state variable of the configuration, which that key writes 1 into and the screens' gate tests. In the
 * build this run was given the variable is 71, the codec's reader `fourSlotRemoteAssistant` holds it on that very file,
 * `packages/config/test/families/harmony-600-650-700/assistant.test.ts`, and on the 650's 0.2 build a narrow variable n
 * sits at data memory `0xE10 + n`, `reference/architectures/harmony-600-650-700/memory.md`, so at `0xE57`.
 *
 * **What was run.** The test setup with `RemoteAssistant` on, `work/remote-assistant/h650-assistant.json`, written again
 * through the adoption record; the lab keeps its build made offline before the session as
 * `work/chapter7-bench/h650-assistant.offline.bin`, built from the same document at another moment, so differing from
 * the file written in its stamp. The bench test `irtests/done/650-assistant-variable.json`: on the cable, read the
 * variable; off it, Watch TV; Turn off Assistant; on the cable, read; off it, All Off; on the cable, read. **The reads'
 * values are in no file**: they were taken by hand with `read-ram.ts`, a read only, and reported afterwards, so they
 * are the unit's test notes' and this file asserts none of them.
 *
 * **What it measured.**
 *
 * 1. **The steps and the notes typed at the bench**: after the write, the Assistant's screen ("Remote Assistant: If any
 *    devices are still..."); after Watch TV, its prompt to press Help; after Turn off Assistant, "Activity: TV kijken",
 *    the activity's own screen.
 * 2. **Every press is a code of the build, and Watch TV and All Off sent what the takeover walk of the build sends**, in
 *    the order it is sure of, `runs650.ts`. The steps on the cable and Turn off Assistant sent nothing: the monitor's
 *    log, a second file written by another path than the run, holds no frame inside them.
 *
 * **What would have falsified it**: a frame in a step that sends nothing, a code the build does not store, a start or
 * All Off other than the walk's.
 *
 * **What this does not show**: the variable's values, above; why an earlier run saw the Assistant after All Off,
 * which this run did not reproduce by the test notes; any model but the 650.
 *
 * **Sources checked first**: the unit's test notes, the earlier Remote Assistant runs; `assistant.test.ts` for the
 * reader; the reference's memory map for the address. Logitech's client was not consulted: the build is ours and the
 * question is what the remote does with it. **Which architectures**: the Harmony 650 on application 0.2, one unit, one
 * run.
 *
 * The build carries the setup and no account; this file asserts equalities and counts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parse } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';

import type { Step } from '../takeover/takeoverbench.ts';
import {
  asWalked,
  framesInSteps,
  heardCodes,
  loggedFrames,
  runOf,
  walkedCodes,
} from './runs650.ts';

const BUILD = 'h650_assistant_offline_build';
const RUN = 'h650_assistant_variable_run';
const LOG = 'tuned_and_help_monitor_log';

/** The steps after the first, as the walk reads them; a step on the cable and the screen's own key have no press. */
const STEPS: readonly Step[] = [
  { keys: [], presses: [] },
  { keys: ['Watch TV'], presses: [{ start: 'TV kijken' }] },
  { keys: ['Turn off Assistant'], presses: [] },
  { keys: [], presses: [] },
  { keys: ['All Off'], presses: [{ allOff: true }] },
  { keys: [], presses: [] },
];

test('the run is the bench test\'s steps, with the notes typed at the bench: the Assistant after the write and after Watch TV, the activity\'s own screen after Turn off Assistant',
  lab.skipUnless(RUN), () => {

    const run = runOf(RUN);

    assert.deepEqual(run.steps.map((step) => [step.instruction, step.problem]), [
      ['On the cable, read the variable', undefined],
      ['Off the cable, point at the Flirc', 'Remote Assistant: If any devices are still...'],
      ['Watch TV, wait until the remote is done', undefined],
      ['Turn off Assistant', 'Remote asssitant: if any devices are not setup correctly, press help now'],
      ['On the cable, read the variable', 'Activity: TV kijken'],
      ['Off the cable, All Off, wait until the remote is done', undefined],
      ['On the cable, read the variable', undefined],
    ]);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

  });

test('every press is a code of the build, Watch TV and All Off sent what the walk of the build sends, and nothing else was heard',
  lab.skipUnless(BUILD, RUN, LOG), () => {

    const built = lab.require_(BUILD);
    const run = runOf(RUN);

    // `heardCodes` leaves out the run's first step, which here is a read on the cable and sent nothing.
    assert.deepEqual(run.steps[0]!.presses, []);

    const heard = heardCodes(built, run);
    const walked = walkedCodes(parse(built), STEPS);

    assert.ok(heard.flat().every((codes) => codes.length > 0), 'every press a code of the build');
    assert.deepEqual(heard.map((step) => step.length), [0, 5, 0, 0, 3, 0]);
    assert.deepEqual(heard.map((step, at) => asWalked(step, walked[at]!)), STEPS.map(() => true));

    // The log: frames inside Watch TV and All Off alone, each step's presses and their repeats.
    assert.deepEqual(framesInSteps(loggedFrames(LOG), run), [0, 0, 15, 0, 0, 10, 0]);

  });
