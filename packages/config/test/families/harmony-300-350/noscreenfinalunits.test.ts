/**
 * One build from nothing, heard on a Harmony 350 and a Harmony 300, decision 28.
 *
 * **The question.** The family's build of the test setup from nothing carries firmware event 0xFF bound to the
 * acknowledging list, 5.4, `noscreenacknowledging.test.ts`, so that one file serves both models: the Harmony 300's
 * application raises 0xFF for a send from infrared groups 4 to 7, and without the entry the remote waits for ever,
 * `tests/harmony_300_350/test_harmony_300_group_4_send.py`. That entry was heard working in Logitech's compile with the entry added by
 * hand, `packages/bench/test/harmony-300-350/eventff300.test.ts`; whether a build of ours sends from groups 4 to 7 on a Harmony 300 was
 * not heard.
 *
 * **What was run.** The lab's `work/setups/h350-test/from-nothing-5.4.bin`, 124170 bytes, written to the bench
 * Harmony 350 and then, unchanged, to the bench Harmony 300, read back identical each time. On each, the bench test of
 * fifteen steps, `packages/bench/irtests/done/350-5-3-final.json` and `300-5-3-final.json`, the same expectations
 * worded for each model's printing: `h350_final_ir` and `h300_final_ir`. Steps 2, 4, 6 and 8 are the four long press
 * devices, the Knoll, Kodi, the Switch and the Sony HT, in groups 4 to 7; step 10 and 15 are Watch TV on and off.
 *
 * **What was heard.** Every expected code of every step on both, 33 of 33 each, the bench server's verdicts, which
 * name the frames against the file the remote held (it is in `BENCH_CONFIGS`). Neither remote needed a battery pull.
 *
 * **What this shows and what it does not.** That one file our build made with no Logitech container as input sends
 * the same codes from the same keys on both models, groups 4 to 7 included, on one unit of each, application 1.4.0.
 * It does not show every key of every map, and it rests on the bench server's verdicts rather than a second matching
 * of the frames here; `eventff300.test.ts` is the one that matches pulses again.
 *
 * **Sources checked first.** `reference/architectures/harmony-300-350/README.md`, decision 28,
 * `packages/bench/test/harmony-300-350/final53.test.ts`, which derives both tests' expectations from the file. Logitech's client was
 * not consulted: it compiles nothing for this family.
 *
 * **What is tested where.** This file reads the file both remotes held with the codec, as an application reads a
 * configuration, and holds every expectation of both runs to it: each names a device the codec finds, and each one
 * stated by number a code that device's infrared group holds. The bench server's verdicts are the other end, 33 of
 * 33 on each. That the expectations are what the file sends from the keys pressed, and that the recorded frames are
 * those codes when matched again, is `packages/bench/test/harmony-300-350/final53.test.ts`, where the model of a
 * running remote and the monitor's code book are.
 *
 * **What would falsify it.** A step on either run with an expected code not heard, or a step not reached; an
 * expectation naming a device or a code the codec does not read in the file.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { LAB, needing, require_, skipUnless, skipWithoutLab } from '@freeharmony-sdk/lab';

import { devices, irGroups, parse } from '../../../src/index.ts';

/** The file both remotes were written with, by its path in the lab, as the runs' expectations name it. */
const FILE = 'work/setups/h350-test/from-nothing-5.4.bin';
const RUNS = ['h350_final_ir', 'h300_final_ir'] as const;
const NEEDS = needing(skipWithoutLab(), skipUnless(...RUNS));

interface Expectation { readonly device: string; readonly command?: string; readonly code?: number; readonly config?: string }
interface Step { readonly reached: boolean; readonly expect: readonly Expectation[]; readonly verdicts: readonly { readonly ok: boolean }[] }
interface Run { readonly steps: readonly Step[] }

const run = (name: string): Run => JSON.parse(new TextDecoder().decode(require_(name))) as Run;

test('every code a Harmony 350 and a Harmony 300 were heard to send from one build from nothing, 33 of 33 each, is a code of a device the codec reads in that file', NEEDS, () => {

  const at = join(LAB!, FILE);

  // The lab is there, so a missing file fails rather than skips: the claim is about this one file.
  assert.ok(existsSync(at), `${FILE} is in the lab`);

  const c = parse(new Uint8Array(readFileSync(at)));
  const groups = irGroups(c)!;

  // The eight devices of the test setup, each with the infrared group its codes are in.
  const groupOf = new Map(devices(c).map((device) => [device.name, device.group!]));

  assert.deepEqual([...groupOf.keys()], ['LG_TV', 'Plasma', 'Denon', 'KPN', 'Knoll', 'Kodi', 'Switch', 'Sony_HT']);

  for (const name of RUNS) {

    const { steps } = run(name);
    const expected = steps.flatMap((step) => step.expect);

    assert.equal(steps.length, 15, name);
    assert.ok(steps.every((step) => step.reached), name);
    assert.equal(expected.length, 33, name);
    assert.equal(steps.reduce((n, step) => n + step.verdicts.filter((v) => v.ok === true).length, 0), 33, name);

    // Every expectation names a device of the file, 33 of 33.
    assert.equal(expected.filter((one) => groupOf.has(one.device)).length, 33, name);

    // The ten stated by number, the Denon's two power codes and the KPN's digits and Channel Up, name this file
    // and a code its device's group holds.
    const byNumber = expected.filter((one) => one.code !== undefined);
    const held = byNumber.filter((one) => one.config === FILE && groups[groupOf.get(one.device)!]!.addresses[one.code!] !== undefined);

    assert.equal(byNumber.length, 10, name);
    assert.equal(held.length, 10, name);
  }

});
