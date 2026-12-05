/**
 * A Logitech compile with its Power Off key pointed at the long press version it holds, as it ran on the bench Harmony
 * 650: the Panasonic television's device mode sending seven frames for Power Off where the compile before sent three.
 *
 * **What a long press version is.** Some catalogue devices keep a power code twice: the ordinary press, a few frames
 * and a held block that repeats while the key is down, and a long press version, one block of more frames and no held
 * block, which is what a device that wants its power key held needs to see. Logitech's compiles send the ordinary press
 * from device mode's power keys; `pointPowerKeysAtLongPress` points those keys at the long press version, and
 * `packages/config/test/edit/longpress.test.ts` holds what it changes on Logitech's compiles and that its Power On half
 * is the edit made by hand on this unit before it, which was seen to switch the television on.
 *
 * **What was run.** The lab's `work/chapter7-bench/h650-panasonic-power-off-long-press.bin`: the configuration the unit
 * held after that hand edit, `h650_seventh_base`, which is Logitech's six device compile with the television's Power On
 * already pointed at its long press version, with `pointPowerKeysAtLongPress` applied, which pointed the one key left,
 * Power Off on the television's device page, and stamped by the writer. It was written with `write-config.ts --config
 * --dump h650_chapter7_base`, the region read taken just before, and its committed write's journal is kept beside it.
 * The bench test `irtests/done/650-power-off-long-press.json`: the device list, the Panasonic TV, Power On, Power Off.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The file written is the function's edit of the configuration before, stamped at the moment the journal states**,
 *    byte for byte: `saveEdits` of `h650_seventh_base` with the function's edits at the journal's stamp is the file. The
 *    function pointed one key, list 3101 from record 1.59 to record 1.9, and a second run of it finds nothing.
 * 2. **The records**: 1.9, the long press version of `40040100fcfd`, is one block of seven frames and no held block;
 *    1.59, the ordinary press of the same code, three frames and a held block. Power On's list sends 1.10, the long
 *    press version of `400401007c7d`, seven frames and no held block, in both files.
 * 3. **Heard**, from the monitor's log, a second file written by another path than the run: Power On seven frames,
 *    each record 1.10's frame at its place, and **Power Off seven frames, each record 1.9's frame at its place**, where
 *    the ordinary press it sent before is three. Nothing else was heard in any step: the log holds no frame in the
 *    preamble or the step that chose the device.
 *
 * **What would have falsified it**: Power Off heard as three frames, or as frames other than the long press version's;
 * the file differing from the function's edit anywhere but the stamp.
 *
 * **What this does not show**: that the television switches off, since no television was at the bench; any model but the
 * 650. The Harmony 650 had sent a long press version of a power off before, from a build of ours, in a run no test holds,
 * `docs/test-notes/harmony-650.md`, "The Plasma's power keys send the long press version"; this is the first time the
 * function's edit of a Logitech compile went to a remote.
 *
 * **Sources checked first**: the unit's test notes; `longpress.test.ts` and `src/edit/longpress.ts`; the 650's run tests
 * beside this file, whose readers of a run and the log this uses, `runs650.ts`. Logitech's client was not consulted: the
 * edit is ours and the compile is Logitech's as their service built it. **Which architectures**: the Harmony 650 on
 * application 0.2, one unit, one run.
 *
 * The configuration carries the setup and no account; this file asserts equalities, counts and lengths.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parse, pointPowerKeysAtLongPress, saveEdits } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';

import { framesOfTrain, sameFrame } from '../../src/irmonitor.ts';
import {
  PREAMBLE,
  framesInSteps,
  framesOfPress,
  heardCodes,
  listCodes,
  loggedFrames,
  recordAt,
  runOf,
  shapes,
  text,
} from './runs650.ts';

const COMPILE = 'h650_power_off_long_press_compile';
const JOURNAL = 'h650_power_off_long_press_journal';
const BEFORE = 'h650_seventh_base';
const RUN = 'h650_power_off_long_press_run';
const LOG = 'tuned_and_help_monitor_log';

/** The television's device page lists: Power On's and Power Off's, as the function reports them. */
const POWER_ON_LIST = 131;
const POWER_OFF_LIST = 3101;

/** The moment the committed write stamped the file with, as its journal states it. */
function stamp(): string {

  const lines = text(JOURNAL).split('\n');
  assert.ok(lines[0]!.endsWith(' --commit'), 'the committed write\'s journal');

  const found = /^stamped (\S+):/m.exec(text(JOURNAL))?.[1];
  assert.ok(found !== undefined, 'the journal states the stamp');

  return found;

}

test('the file written is the function\'s edit of the configuration before, Power Off\'s list from 1.59 to 1.9, stamped at the journal\'s moment, byte for byte',
  lab.skipUnless(COMPILE, JOURNAL, BEFORE), () => {

    const before = parse(lab.require_(BEFORE));
    const result = pointPowerKeysAtLongPress(before);

    assert.deepEqual(result.pointed, [{
      device: 'Panasonic_TV',
      group: 1,
      direction: 'off',
      page: 230,
      scan: 9,
      list: POWER_OFF_LIST,
      from: 59,
      to: 9,
    }]);

    const rebuilt = saveEdits(before, result.edits, stamp()).bytes;
    const written = lab.require_(COMPILE);

    assert.equal(stamp(), '2026-12-05T18:41:50');
    assert.deepEqual([rebuilt.length, Buffer.from(rebuilt).equals(Buffer.from(written))], [1016225, true]);

    // A second run finds the key pointed and changes nothing.
    assert.deepEqual(pointPowerKeysAtLongPress(parse(written)).edits, []);

    // Power Off's list sends the long press version now; Power On's sent it already, in both files.
    const after = parse(written);

    assert.deepEqual([listCodes(before, [POWER_OFF_LIST]), listCodes(after, [POWER_OFF_LIST])], [['1.59'], ['1.9']]);
    assert.deepEqual([listCodes(before, [POWER_ON_LIST]), listCodes(after, [POWER_ON_LIST])], [['1.10'], ['1.10']]);

  });

test('the records: the long press versions seven frames and no held block, the ordinary Power Off three frames and a held block',
  lab.skipUnless(COMPILE), () => {

    const written = lab.require_(COMPILE);
    const longOff = recordAt(written, 1, 9);
    const shortOff = recordAt(written, 1, 59);
    const longOn = recordAt(written, 1, 10);

    assert.deepEqual([shapes(longOff.once), shapes(longOff.held)], [[99, 99, 99, 99, 99, 99, 99], []]);
    assert.deepEqual([shapes(shortOff.once), shapes(shortOff.held)], [[99, 99, 99], [99]]);
    assert.deepEqual([shapes(longOn.once), shapes(longOn.held)], [[99, 99, 99, 99, 99, 99, 99], []]);

  });

test('Power On sent the seven frames of its long press version, and Power Off the seven of its own where the compile before sent three',
  lab.skipUnless(COMPILE, RUN, LOG), () => {

    const written = lab.require_(COMPILE);
    const run = runOf(RUN);
    const log = loggedFrames(LOG);

    assert.deepEqual(run.steps.map((step) => step.instruction), [PREAMBLE, 'Devices → Panasonic TV', 'Power On', 'Power Off']);
    assert.ok(run.steps.every((step) => step.reached), 'every step reached');

    // One press a key, each a code two records of the build share: the long press version and the ordinary press.
    assert.deepEqual(heardCodes(written, run), [[], [['1.7', '1.10']], [['1.9', '1.59']]]);
    assert.deepEqual(run.steps.slice(2).map((step) => step.presses[0]!.frame.number), ['400401007c7d', '40040100fcfd']);

    // The frames of each press, each the long press version's frame at its place; seven frames tell it from the three.
    for (const [at, code] of [[2, 10], [3, 9]] as const) {

      const press = run.steps[at]!.presses[0]!;
      const frames = framesOfPress(log, press);
      const stored = framesOfTrain(recordAt(written, 1, code).once);

      assert.equal(press.repeats, 6, run.steps[at]!.instruction);
      assert.deepEqual(frames.map((one, k) => sameFrame(stored[k]!, one.pulses)), Array(7).fill(true), run.steps[at]!.instruction);

    }

    // Nothing else in the log inside the run's steps.
    assert.deepEqual(framesInSteps(log, run), [0, 0, 7, 7]);

  });
