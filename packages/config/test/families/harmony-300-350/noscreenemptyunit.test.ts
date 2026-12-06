/**
 * What the bench Harmony 350 did with the empty configuration built from nothing.
 *
 * **The question.** `buildEmptyNoScreenConfiguration` builds a whole configuration with no device and no activity
 * from our generators alone, `packages/config/test/families/harmony-300-350/noscreenempty.test.ts`. No configuration Logitech compiled for
 * this family holds zero devices, and none starts up without selecting a key map, so what a remote does with
 * either was not checked. The prediction, written into the bench test before the run
 * (`packages/bench/irtests/done/350-5-1-5-empty.json`): the remote takes the file, no key sends anything, since
 * the key table binds no press, release or hold, and nothing hangs, since nothing is ever queued.
 *
 * **What was run.** The lab's `work/setups/h350-empty/empty-350.bin`, 1101 bytes, written to the bench Harmony 350
 * by `write-file-config.ts`, read back identical and the remote restarted. Then `h350_empty_ir`, the bench test's
 * seven steps: the four device keys, Watch TV, Power, the volume keys and Mute, the arrows and OK, three digits, and
 * a long press of the TV/Media key. The person at the bench reported that nothing happened.
 *
 * **Two witnesses.** The run file records no press in any of the seven steps, and the bench monitor's own log,
 * `h350_empty_monitor`, which the same receiver writes every frame to whether a test is running or not, holds no
 * frame between the run's start and end. That log heard the 4.5 run's codes earlier the same day, so the receiver
 * was in place.
 *
 * **What this shows and what it does not.** That one Harmony 350 on application 1.4.0 accepts a configuration with
 * no device and a start up that selects no map, keeps answering keys without a hang, and sends nothing from the keys
 * pressed. Not every key was pressed, and whether a key lit is the person's observation, not a measurement.
 *
 * **Sources checked first.** `reference/architectures/harmony-300-350/memory.md` and `firmware.md`,
 * `packages/bench/test/harmony-300-350/eventff300.test.ts` for the method. Logitech's client was not consulted: it holds no
 * compiler for this family.
 *
 * **How the prediction is reached here.** The test reads the file the unit was given with the codec, as an
 * application would read it off the remote: its infrared groups hold no code, and its key table holds the four
 * send event entries and no entry for a press, a release or a hold of any key, so no key can queue anything. The
 * run file and the monitor's log are the two other ends, and a reader that lost a group or a key table entry
 * fails here.
 *
 * **What would falsify it.** A press recorded in the run, or a frame in the monitor log inside the run's window; a
 * code in an infrared group of the file, or a key event in its key table.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { LAB, needing, require_, skipUnless, skipWithoutLab } from '@freeharmony-sdk/lab';

import { irGroups, parse } from '../../../src/index.ts';
import { taggedList } from '../../../src/internal.ts';

/** The file the bench Harmony 350 was written with, by its path in the lab. */
const FILE = 'work/setups/h350-empty/empty-350.bin';
const RUN = 'h350_empty_ir';
const MONITOR = 'h350_empty_monitor';
const NEEDS = needing(skipWithoutLab(), skipUnless(RUN, MONITOR));

/** The raw slot that holds the key maps on this family, and the bits of a tag that make it a key's event. */
const KEY_MAPS = 6;
const KEY_EVENT = 0xc0;

interface Step { readonly instruction: string; readonly reached: boolean; readonly presses: readonly unknown[] }
interface Run { readonly startedAt: string; readonly endedAt: string; readonly steps: readonly Step[] }

test('the empty configuration the bench Harmony 350 was given holds no code and binds no key, and its seven steps sent nothing, by the run and by the monitor', NEEDS, () => {

  const at = join(LAB!, FILE);

  // The lab is there, so a missing file fails rather than skips: the claim is about this one file.
  assert.ok(existsSync(at), `${FILE} is in the lab`);

  const file = new Uint8Array(readFileSync(at));
  const c = parse(file);

  assert.equal(file.length, 1101);

  // What the codec reads in it: eight infrared groups, the family's, and no code in any.
  const groups = irGroups(c)!;

  assert.deepEqual(groups.map((group) => group.addresses.length), Array(8).fill(0));

  // And the one key table every lookup falls through to: the four send events, which only the firmware's send
  // path raises, and no press, release or hold of a key. Nothing is ever queued, so nothing can be sent.
  const keyTable = taggedList(c, c.pointerArray(KEY_MAPS)![0]!)!.entries;

  assert.deepEqual(keyTable.map((entry) => entry.tag), [0x30, 0x2e, 0x2f, 0x2d]);
  assert.equal(keyTable.filter((entry) => (entry.tag & KEY_EVENT) !== 0).length, 0);

  // The first witness: the run file records no press in any of the seven steps.
  const run = JSON.parse(new TextDecoder().decode(require_(RUN))) as Run;
  const [from, to] = [Date.parse(run.startedAt), Date.parse(run.endedAt)];

  assert.equal(run.steps.length, 7);
  assert.deepEqual(run.steps.map((s) => s.reached), Array(7).fill(true));
  assert.deepEqual(run.steps.map((s) => s.presses.length), Array(7).fill(0));

  // The second: the monitor's own log, which the receiver writes every frame to whether a test runs or not,
  // holds no frame inside the run's window.
  const frames = new TextDecoder()
    .decode(require_(MONITOR))
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => Date.parse((JSON.parse(line) as { at: string }).at));

  assert.equal(frames.filter((heard) => heard >= from && heard <= to).length, 0);

  // The control: the same log holds frames from earlier that day, so the receiver was writing to it.
  assert.ok(frames.some((heard) => heard < from && heard > from - 6 * 3600_000));

});
