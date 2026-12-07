/**
 * The battery reported by a sync from a unit: the bench Harmony 600 on application 0.2, a dry run through its adoption
 * record, R65.
 *
 * **What the battery check is, for a person holding the remote.** Before a sync writes anything it asks the remote for
 * its battery in millivolts and says what the remote itself would make of that number: `low` where the remote's own
 * configuration starts its Low Battery warning, `below cut off` under the voltage at which its firmware puts it to
 * sleep, and `fine` above both. It refuses nothing; an application shows it and the person decides. The judgement is
 * `judgeBattery` in `packages/remote/src/battery.ts`, and its argument is the header of
 * `packages/remote/test/read/battery.test.ts`.
 *
 * **What was run.** `write-config.ts --document <the chapter 9 B document> --adopted h600 --fast`, without `--commit`,
 * with the 600 on the cable holding that document's build since the chapter 9 session. A dry run reads only: the
 * identity, the version, the battery and the configuration's header and the bytes past it, and writes nothing. Its
 * journal is the lab's `h600_battery_dry_run_journal`, beside the document.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **The run was a dry run on the adopted 600 on 0.2**: the journal's first line is the command, with no `--commit`;
 *    it states firmware 0.2 and skin 71, and that the unit on the cable matched the adoption record; and it ends
 *    as a dry run with the remote as before.
 * 2. **The reading the remote answered and the judgement the sync reported agree with the judgement made again here**:
 *    the raw line `battery: <n> mV` is what `readBattery` returned off the remote, and `judgeBattery` over that number,
 *    with the configuration kept beside the document, the file the remote holds, and the build 0.2, gives the state,
 *    the fall to level 2 and the cut off the journal's `sync: battery` line states. The configuration is the curve's
 *    source, a file written by another run, so the line is checked against the remote's own table and not against the
 *    numbers in the code.
 * 3. **The reading is plausible for the cells in the remote**: 2631 mV, against 2635 mV read off the same unit with a
 *    multimeter showing 2.69 V before (`docs/test-notes/harmony-600.md`), so within 0.1 V of the meter.
 *
 * **What would have falsified it**: a journal with no battery line, a sync line whose state or thresholds differ from
 * the judgement made again over the remote's own curve, or a run that was not a dry run on the adopted unit.
 *
 * **What this does not show**: a reading at or below the low threshold or the cut off from a unit, which would need
 * drained cells; the Harmony 650, 665 and 700 and the Harmony One, each of which needs its own run. **Which
 * architectures**: the Harmony 600 on application 0.2, one unit and one run.
 *
 * **Sources checked first**: the unit's test notes, `reference/architectures/harmony-600-650-700/firmware.md` "The
 * battery", and the battery module's header. Logitech's client was not consulted: neither of their clients applies a
 * battery threshold before a sync.
 *
 * The journal names the unit by the first eight characters of its identity and no more; this file asserts none of it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parse } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';
import { judgeBattery } from '@freeharmony-sdk/remote';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { builtOf, text } from './runs650.ts';

const JOURNAL = 'h600_battery_dry_run_journal';

const DOCUMENT = 'h600_tilt_on_document';

test('the Harmony 600 dry run that reported its battery was a dry run on the adopted unit on 0.2',
  lab.skipUnless(JOURNAL), () => {

    const lines = text(JOURNAL).split('\n');

    assert.match(lines[0]!, /--adopted h600 --fast$/);
    assert.doesNotMatch(lines[0]!, /--commit/);
    assert.ok(lines.includes('firmware 0.2, flash id 15:1C, architecture 14, skin 71'));
    assert.ok(lines.includes('sync: the remote on the cable is the adopted Harmony 600'));
    assert.ok(lines.some((line) => /^sync: dry-run, the remote as-before:/.test(line)));

  });

test('the Harmony 600 reported 2631 mV through a sync, judged fine against its own curve and its build\'s cut off',
  lab.skipUnless(JOURNAL, DOCUMENT), () => {

    proves(65, ['harmony-600'], ['docs/test-notes/harmony-600.md#the-battery-reported-by-a-sync-7-december-2026']);

    const lines = text(JOURNAL).split('\n');
    const raw = lines.filter((line) => /^battery: \d+ mV$/.test(line));

    assert.deepEqual(raw, ['battery: 2631 mV']);

    const millivolts = Number(/\d+/.exec(raw[0]!)![0]);
    const judged = judgeBattery(millivolts, {
      configuration: parse(builtOf(DOCUMENT)),
      firmware: '0.2',
    });

    assert.deepEqual(
      [judged.state, judged.lowAt, judged.cutOff?.millivolts],
      ['fine', 2200, 1900],
    );

    const reported = lines.filter((line) => line.startsWith('sync: battery '));

    assert.deepEqual(reported, [
      `sync: battery ${millivolts} mV, ${judged.state}, low at or below ${judged.lowAt} mV, `
        + `cut off below ${judged.cutOff!.millivolts} mV`,
    ]);

    // Within 0.1 V of the multimeter's 2.69 V on the cells of the same unit, read before.
    assert.ok(Math.abs(millivolts - 2690) < 100);

  });
