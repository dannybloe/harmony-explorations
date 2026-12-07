/**
 * The battery reported by a sync from a unit, on every bench model that has the read: the Harmony 600 on application
 * 0.2, the 650 on 0.2, the 665 on 0.5, the 700 on 2.8 and the spare Harmony One on 3.4, a dry run each through the
 * unit's adoption record, R65.
 *
 * **What the battery check is, for a person holding the remote.** Before a sync writes anything it asks the remote for
 * its battery in millivolts and says what the remote itself would make of that number: `low` where the remote's own
 * configuration starts its Low Battery warning, `below cut off` under the voltage at which its firmware puts it to
 * sleep, and `fine` above both. It refuses nothing; an application shows it and the person decides. The judgement is
 * `judgeBattery` in `packages/remote/src/battery.ts`, and its argument is the header of
 * `packages/remote/test/read/battery.test.ts`.
 *
 * **What was run.** On each unit in turn, `write-config.ts --document <the document it last took> --adopted <unit>
 * --fast`, without `--commit`, the unit on the cable holding that document's build. A dry run reads only: the
 * identity, the version, the battery and the configuration's header and the bytes past it, and writes nothing. Each
 * journal is beside its document and named in the lab as `<unit>_battery_dry_run_journal`.
 *
 * **What it measured, each against something independent of it.**
 *
 * 1. **Each run was a dry run on the adopted unit on its build**: the journal's first line is the command, naming the
 *    unit's record and no `--commit`; it states the build and skin, and that the unit on the cable matched the
 *    adoption record; and it ends as a dry run with the remote as before.
 * 2. **The reading the remote answered and the judgement the sync reported agree with the judgement made again here**:
 *    the raw line `battery: <n> mV` is what `readBattery` returned off the remote, and `judgeBattery` over that number,
 *    with the configuration kept beside the document, the file the remote holds, and the unit's build, gives the state,
 *    the fall to level 2 and the cut off the journal's `sync: battery` line states. The configuration is the curve's
 *    source, a file written by another run, so the line is checked against the remote's own table and not against the
 *    numbers in the code.
 *
 * The readings: 2631 mV on the 600, 2755 on the 650, 3088 on the 665, 2661 on the 700 and 3899 on the One, every one
 * fine. **No multimeter was put on the cells at these runs**, so nothing here compares a reading with a meter; the
 * meter comparisons, taken at another moment on other charge, are the units' test notes'.
 *
 * **What would have falsified it**: a journal with no battery line, a sync line whose state or thresholds differ from
 * the judgement made again over the remote's own curve, or a run that was not a dry run on the adopted unit.
 *
 * **What this does not show**: a reading at or below the low threshold or the cut off from a unit, which would need
 * drained cells; the 650's 0.4 and the 700's 2.5. **Which architectures**: 14, the Harmony 600, 650, 665 and 700 on the
 * builds named, and 12, the Harmony One on 3.4, one unit and one run each.
 *
 * **Sources checked first**: the units' test notes, `reference/architectures/harmony-600-650-700/firmware.md` "The
 * battery", the Harmony One's firmware page, and the battery module's header. Logitech's client was not consulted:
 * neither of their clients applies a battery threshold before a sync.
 *
 * The journals name each unit by the first eight characters of its identity and no more; this file asserts none of it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parse } from '@freeharmony-sdk/config/node';
import * as lab from '@freeharmony-sdk/lab';
import { judgeBattery, type BatteryState } from '@freeharmony-sdk/remote';
import { proves } from '@freeharmony-sdk/testkit/proof';

import { builtOf, text } from './runs650.ts';

/** One unit's dry run and what it reported. */
interface Unit {
  readonly model: string;
  readonly record: string;
  readonly journal: string;
  readonly document: string;
  /** The line the journal states for the build, as the run printed it. */
  readonly version: string;
  readonly firmware: string;
  readonly millivolts: number;
  readonly state: BatteryState;
  readonly lowAt: number;
  readonly cutOff: number;
}

const UNITS: readonly Unit[] = [
  {
    model: 'Harmony 600',
    record: 'h600',
    journal: 'h600_battery_dry_run_journal',
    document: 'h600_tilt_on_document',
    version: 'firmware 0.2, flash id 15:1C, architecture 14, skin 71',
    firmware: '0.2',
    millivolts: 2631,
    state: 'fine',
    lowAt: 2200,
    cutOff: 1900,
  },
  {
    model: 'Harmony 650',
    record: 'h650',
    journal: 'h650_battery_dry_run_journal',
    document: 'h650_lead_in_document',
    version: 'firmware 0.2, flash id 15:1C, architecture 14, skin 72',
    firmware: '0.2',
    millivolts: 2755,
    state: 'fine',
    lowAt: 2200,
    cutOff: 1900,
  },
  {
    model: 'Harmony 665',
    record: 'h665',
    journal: 'h665_battery_dry_run_journal',
    document: 'h665_tuned_document',
    version: 'firmware 0.5, flash id 15:1C, architecture 14, skin 75',
    firmware: '0.5',
    millivolts: 3088,
    state: 'fine',
    lowAt: 2200,
    cutOff: 1900,
  },
  {
    model: 'Harmony 700',
    record: 'h700',
    journal: 'h700_battery_dry_run_journal',
    document: 'h700_tilt_on_document',
    version: 'firmware 2.8, flash id 15:1C, architecture 14, skin 66',
    firmware: '2.8',
    millivolts: 2661,
    state: 'fine',
    lowAt: 2475,
    cutOff: 2200,
  },
  {
    model: 'Harmony One',
    record: 'one_spare',
    journal: 'one_spare_battery_dry_run_journal',
    document: 'one_spare_help_document',
    version: 'firmware 3.4, flash id 1F:C8, architecture 12, skin 54',
    firmware: '3.4',
    millivolts: 3899,
    state: 'fine',
    lowAt: 3674,
    cutOff: 3400,
  },
];

for (const unit of UNITS) {

  test(`${unit.model}: the dry run that reported its battery was a dry run on the adopted unit on ${unit.firmware}`,
    lab.skipUnless(unit.journal), () => {

      const lines = text(unit.journal).split('\n');

      assert.match(lines[0]!, new RegExp(`--adopted ${unit.record} --fast$`));
      assert.doesNotMatch(lines[0]!, /--commit/);
      assert.ok(lines.includes(unit.version));
      assert.ok(lines.includes(`sync: the remote on the cable is the adopted ${unit.model}`));
      assert.ok(lines.some((line) => /^sync: dry-run, the remote as-before:/.test(line)));

    });

}

test('a sync reported each unit\'s battery, judged against the unit\'s own curve and its build\'s cut off, every one fine',
  lab.skipUnless(...UNITS.flatMap((unit) => [unit.journal, unit.document])), () => {

    proves(65, ['harmony-600', 'harmony-650', 'harmony-665', 'harmony-700', 'harmony-one'], [
      'docs/test-notes/harmony-600.md#the-battery-reported-by-a-sync-7-december-2026',
      'docs/test-notes/harmony-650.md#the-battery-reported-by-a-sync-7-december-2026',
      'docs/test-notes/harmony-665.md#the-battery-reported-by-a-sync-7-december-2026',
      'docs/test-notes/harmony-700.md#the-battery-reported-by-a-sync-7-december-2026',
      'docs/test-notes/harmony-one.md#the-battery-reported-by-a-sync-7-december-2026',
    ]);

    for (const unit of UNITS) {

      const lines = text(unit.journal).split('\n');
      const raw = lines.filter((line) => /^battery: \d+ mV$/.test(line));

      assert.deepEqual(raw, [`battery: ${unit.millivolts} mV`], unit.model);

      const judged = judgeBattery(unit.millivolts, {
        configuration: parse(builtOf(unit.document)),
        firmware: unit.firmware,
      });

      assert.deepEqual(
        [judged.state, judged.lowAt, judged.cutOff?.millivolts],
        [unit.state, unit.lowAt, unit.cutOff],
        unit.model,
      );

      const reported = lines.filter((line) => line.startsWith('sync: battery '));

      assert.deepEqual(reported, [
        `sync: battery ${unit.millivolts} mV, ${judged.state}, low at or below ${judged.lowAt} mV, `
          + `cut off below ${judged.cutOff!.millivolts} mV`,
      ], unit.model);

    }

  });
