/**
 * **A remote's battery judged before a write**, `judgeBattery` and `readBattery`: the millivolts the hardware feature
 * read answers, set against the remote's own level by the curve its configuration carries and against its firmware's
 * own cut off. No remote is opened here.
 *
 * **Sources checked before any of this was derived**, decision 2: MyHarmony's client as C# source, which holds no
 * battery code at all, only strings ("Tap to toggle between battery and clock", "Longer glow times will reduce battery
 * life"); the classic client, whose `getBatteryLevel` sends the hardware feature read's detail 1 on architecture 12
 * alone, throws on every other, and is called by nothing in its source, so neither client applies a threshold before a
 * sync; the reference's USB, state, parameter block and Harmony One firmware pages; findings sections 44, 105, 212 and
 * 340; and the six firmware images below.
 *
 * **What was traced.**
 *
 * * **The read and the level are one routine.** The hardware feature read's detail 1 calls the battery routine and
 *   sends `PRODH:PRODL`: `0x11184` on the Harmony 600's and 650's 0.2, `0x130B6` on the 650's 0.4 and the 665's 0.5
 *   (called from the arm at `0x0CC16`), `0x0FBE6` on the 700's 2.8 and `0x2372A` on the One's 3.4. The routine that
 *   takes state variable 9's level calls the same routine and walks its result against base slot 15 group 5: `0x112C6`
 *   on 0.2, `0x13218` on 0.4 and 0.5, `0x0FD48` on 2.8 (group 6 instead where the charger flag `0x0B1` is set and
 *   variable 15 is 2), `0x23882` on 3.4 (group 6 where `0x24042` answers charging). So a reading over USB is in the unit
 *   the curve is in, by construction rather than by agreement.
 * * **The unit is millivolts**: the routine takes a converter mean and computes `mean * A + ((mean * B) >> 16)` from
 *   two words of the processor's own page `0xFF` at `0x01F580`, read by `0x0F866` and `0x0F89E` on 2.8 (`0x10E04` and
 *   `0x10E3C` on 0.2), which the classic client names battery tuning. On arch 14 the reader swaps the two bytes, so the
 *   words are stored high byte first: `A` reads 4 on the bench Harmony 600, 650, 665 and 700 as on both Harmony Ones,
 *   and `B` reads `0x05E2` on the 600 and the 650, `0x1E1E` on the 665 and `0x5598` on the 700, in the lab's reads of
 *   page `0xFF` at offset `0xF580`, about 4.0 to 4.3 mV a count. Where `A` reads `0xFFFF`, erased, the routine takes 1
 *   and 0 instead and skips the cut off, on every build here, the One's at `0x23778` included, so such
 *   a remote would answer its raw converter mean; no unit read has an erased scale. And the four bench readings sit within a few
 *   percent of a meter on the cells: 2635 against 2.69 V, 2860 against 2.92 V, 3951 against 3.99 V, and the 700's 2682
 *   against 2.55 V measured with its cells out, `reference/usb-protocol/commands.md`.
 * * **The walk**, `batteryLevel`, is the firmware's loop in each of the five level routines: per pair, a reading at or
 *   below the first value stops at the level reached; between the two values the level goes up one where the current
 *   level is above it (`SUBFWB` of variable 9 from the candidate, carry clear meaning below), which is the hysteresis;
 *   above the second the loop goes on, to 7 pairs on arch 14 (`MOVLW 7` at `0x0FE2E` on 2.8) and 8 on the One (`MOVLW
 *   8` at `0x23914`). The start sets the level to 7 and measures at once, so a judgement walks from 7.
 * * **Which level is low** is the configuration's, not the firmware's: Logitech's compiles of the Harmony 600 and 650
 *   answer the level's fall, event `0x10`, by entering Low Battery where variable 9 equals 2 and the battery blank
 *   screen where it equals 1; the 700's do the same behind variable 14 at 0, with "Please charge your remote" at 1; the
 *   One's idle entry tests `2 >= variable 9`, `71 8409`, before it enters Low Battery. The wiring is rebuilt byte for
 *   byte from the families' own tables, `wiring.ts` in each. The arch 14 tests are for equality, so there no screen is
 *   entered at level 0, at or below 2025 mV on both of its curves, while the One's covers every level from 2 down.
 *   Level 2 is where both platforms start warning, so a judgement calls a reading low at level 2 or below, and with
 *   each model's curve that is 2200 mV on the 600, 650 and 665, 2475 on the 700 and 3674 on the One, each the fall of
 *   the curve's third pair.
 * * **The cut off** is a literal in each battery routine, compared with its own result where word `A` is not erased and
 *   `PORTB` bit 1 reads clear (set, on the One, whose bit is its charger input): below it 0.2 sets a flag at once, the
 *   other arch 14 builds re-measure up to four more times after a wait and count, and the main loop's sleep state takes,
 *   for a flag or a count of five, a sleep of its own: both lights' states cleared and their routines run, so both go
 *   out, the timer 1, port B change and INT2 interrupts turned off, `SLEEP`, and `RESET` straight after it (`0x1940E`
 *   on 0.2, its `SLEEP` and `RESET` at `0x1943C`; `0x1A824` on 0.4, at `0x1A852`; `0x1A9D4` on 0.5, at `0x1AA02`;
 *   `0x1AB56` on 2.8, at `0x1AB84`), where the ordinary sleep at `0x1936A` on 0.2 keeps timer 1's on. On the One the
 *   compare runs only where `PORTB` bit 1 reads set (`0x2386C` to `0x23870`), the opposite sense to arch 14's. The One's
 *   flag sends its sleep state to `0x2C9A4`, which sleeps until `PORTB` bit 1 reads clear, its charger, and only then
 *   restarts: section 105's open question, what the 3400 flag is for. The One's level is clamped by direction after
 *   the walk, `0x2391A` to `0x23936`: with `PORTB` bit 1 clear, its charger present, a lower answer is replaced by the
 *   level it had, and with the bit set a higher one is; with the bit set and `0x119` not 0 the routine returns the
 *   level without measuring (`0x23882` to `0x2388E`).
 * * **On the cable, arch 14**: the USB poll tests `PORTB` bit 1 with `BTFSS` at `0x155F8` on 0.2, `0x16D20` on 0.4
 *   and 0.5 and `0x16F36` on 2.8; with it clear it clears the host flag and, where `UCON`'s enable bit is set, calls
 *   a routine that clears `UCON` and `UIE` (`0x1ADC0` from `0x16FA4` on 2.8, `0x194E4` from `0x1565E` on 0.2), which
 *   switches the USB module off. A remote whose USB runs therefore reads the bit set, and the cut off is skipped there.
 *
 * **What it rules out.** That the remote's level comes from another channel than the read: it is the same call. That
 * the curve is in counts: the firmware compares it with the routine's millivolts. That any of the four bench remotes,
 * all working normally when read, was low: each judges `fine`, at level 3 on arch 14, the highest a reading under 3300
 * mV reaches there since pairs four to seven are 3300 twice, and level 6 on the One. That a threshold above any of them
 * could be right: the highest, the 700's 2475, sits 160 mV under the lowest arch 14 reading.
 *
 * **What is not settled**: what `PORTB` bit 1 is wired to on arch 14, though the USB poll switching its module off
 * whenever the bit reads clear is what a sense of the cable's power would make it do; what the wait between
 * re-measures is; what wakes the arch 14 low battery sleep before its restart; and why the 700's reading on its cable
 * and a meter on its cells out of the remote differ, two readings not taken under the same conditions.
 *
 * **The control**: a curve one value short is no curve, and the judgement falls back to the cut off alone; a remote on
 * a build not named is refused before the battery is asked for.
 *
 * **Which architectures**: 12 and 14, on 3.4, 0.2, 0.4, 0.5 and 2.8; the 700's 2.5 is not read.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { load, skipUnless } from '@freeharmony-sdk/lab';
import { buildFromRecipe, parse, payloadOf, type Container } from '@freeharmony-sdk/config/node';
import { parameterGroups } from '@freeharmony-sdk/config/internal';
import { HARDWARE_FEATURE_BATTERY, encodeVersionBlock } from '@freeharmony-sdk/usb/protocol';

import {
  BATTERY_CURVE_GROUP,
  BATTERY_CUT_OFFS,
  BatteryReadRefusal,
  batteryCurveOf,
  batteryCutOffOf,
  batteryLevel,
  judgeBattery,
  readBattery,
  type BatteryReader,
} from '../../src/index.ts';

/** The curve Logitech's compiles and our builds carry for the Harmony 600, 650 and 665, and the 700's and the One's. */
const CURVE_600 = [2025, 2075, 2100, 2125, 2200, 2525, 3300, 3300, 3300, 3300, 3300, 3300, 3300, 3300];
const CURVE_700 = [2025, 2075, 2375, 2425, 2475, 2525, 3300, 3300, 3300, 3300, 3300, 3300, 3300, 3300];
const CURVE_ONE = [3000, 3015, 3627, 3652, 3674, 3704, 3725, 3751, 3772, 3850, 3875, 3952, 4025, 4051, 9999, 9999];

/** Each model: its empty reference, the curve, where a battery screen starts, and a Logitech compile in the lab. */
const MODELS = [
  {
    reference: 'one-empty',
    curve: CURVE_ONE,
    lowAt: 3674,
    compile: 'one_config',
  },
  {
    reference: 'h600-empty',
    curve: CURVE_600,
    lowAt: 2200,
    compile: 'h600_config',
  },
  {
    reference: 'h650-empty',
    curve: CURVE_600,
    lowAt: 2200,
    compile: 'h650_issue8_config',
  },
  {
    reference: 'h665-empty',
    curve: CURVE_600,
    lowAt: 2200,
    compile: 'h665_asfound_config',
  },
  {
    reference: 'h700-empty',
    curve: CURVE_700,
    lowAt: 2475,
    compile: 'h700_config',
  },
];

/** A build of ours from a reference's document. */
function ours(name: string): Container {

  const file = new URL(`../../../config/test/references/${name}.json`, import.meta.url);
  const built = buildFromRecipe(JSON.parse(readFileSync(file, 'utf8')), { builtAt: '2026-12-06T12:00:00' });
  assert.equal(built.kind, 'configuration');

  return parse((built as { bytes: Uint8Array }).bytes);

}

/** A pretend remote answering its version and the battery detail, recording each detail it is asked for. */
function pretend(
  version: Uint8Array,
  millivolts: number,
): { reader: BatteryReader; asked: number[] } {

  const asked: number[] = [];
  const reader: BatteryReader = {
    getVersion: async () => version,
    readHardwareFeature: async (detail) => {
      asked.push(detail);
      return Uint8Array.of(millivolts >> 8, millivolts & 0xff);
    },
  };

  return { reader, asked };

}

test('every build of ours carries its model\'s curve, and a judgement turns low at its third pair\'s fall', () => {

  for (const model of MODELS) {
    const held = ours(model.reference);

    assert.deepEqual(batteryCurveOf(held), model.curve, model.reference);
    assert.equal(judgeBattery(model.lowAt, { configuration: held }).state, 'low', model.reference);
    assert.equal(judgeBattery(model.lowAt + 1, { configuration: held }).state, 'fine', model.reference);
    assert.equal(judgeBattery(model.lowAt, { configuration: held }).lowAt, model.lowAt, model.reference);
  }

});

test('Logitech\'s compile of each model carries the same curve as ours', skipUnless(...MODELS.map((m) => m.compile)), () => {

  for (const model of MODELS) {
    const theirs = parse(payloadOf(load(model.compile)!));

    assert.deepEqual(batteryCurveOf(theirs), model.curve, model.compile);
  }

});

test('the walk stops at a pair\'s first value, takes the level above inside a pair only from above, and tops out at the pair count', () => {

  // From the start's 7: each fall value is the last reading of the level below it.
  assert.equal(batteryLevel(CURVE_600, 2025), 0);
  assert.equal(batteryLevel(CURVE_600, 2026), 1);
  assert.equal(batteryLevel(CURVE_600, 2100), 1);
  assert.equal(batteryLevel(CURVE_600, 2200), 2);
  assert.equal(batteryLevel(CURVE_600, 2201), 3);
  assert.equal(batteryLevel(CURVE_600, 3300), 3);
  assert.equal(batteryLevel(CURVE_600, 3301), 7);

  // The hysteresis: inside the third pair a level of 2 stays 2 and a level of 3 stays 3, so climbing back out of Low
  // Battery needs more than 2525.
  assert.equal(batteryLevel(CURVE_600, 2400, 2), 2);
  assert.equal(batteryLevel(CURVE_600, 2400, 3), 3);
  assert.equal(batteryLevel(CURVE_600, 2526, 2), 3);

  // The One walks eight pairs, and its last is out of reach.
  assert.equal(batteryLevel(CURVE_ONE, 3674), 2);
  assert.equal(batteryLevel(CURVE_ONE, 3951), 6);
  assert.equal(batteryLevel(CURVE_ONE, 3951, 5), 5);
  assert.equal(batteryLevel(CURVE_ONE, 10000), 8);

});

test('the four bench readings judge fine on their own model\'s build, at level 3 on the 600, 650 and 700 and 6 on the One', () => {

  const readings = [
    {
      reference: 'h650-empty',
      millivolts: 2860,
      firmware: '0.2',
      level: 3,
    },
    {
      reference: 'one-empty',
      millivolts: 3951,
      firmware: '3.4',
      level: 6,
    },
    {
      reference: 'h600-empty',
      millivolts: 2635,
      firmware: '0.2',
      level: 3,
    },
    {
      reference: 'h700-empty',
      millivolts: 2682,
      firmware: '2.8',
      level: 3,
    },
  ];

  for (const one of readings) {
    const judged = judgeBattery(one.millivolts, { configuration: ours(one.reference), firmware: one.firmware });

    assert.equal(judged.state, 'fine', one.reference);
    assert.equal(judged.level, one.level, one.reference);
    assert.ok(judged.cutOff !== undefined && judged.cutOff.millivolts < judged.lowAt!, one.reference);
  }

});

test('under the build\'s cut off the judgement says so whatever the curve, and without a curve only the cut off is known', () => {

  const h700 = ours('h700-empty');

  assert.equal(judgeBattery(2199, { configuration: h700, firmware: '2.8' }).state, 'below cut off');
  assert.equal(judgeBattery(2200, { configuration: h700, firmware: '2.8' }).state, 'low');
  assert.equal(judgeBattery(1899, { architecture: 14, firmware: '0.5' }).state, 'below cut off');
  assert.equal(judgeBattery(2600, { architecture: 14, firmware: '0.5' }).state, 'unknown');
  assert.equal(judgeBattery(2600, { architecture: 14, firmware: '2.5' }).cutOff, undefined);

});

test('the control: a curve one value short is no curve, so the level is not judged', () => {

  const held = ours('h600-empty');
  // Group 5's entry count, one less than the firmware demands: the firmware then keeps the level it has.
  const blob = held.blob.slice();
  const at = held.blobOffsetOf(parameterGroups(held)![BATTERY_CURVE_GROUP]!.address)!;
  blob[at] = (blob[at] as number) - 1;
  const damaged = parse(blob);

  assert.equal(batteryCurveOf(damaged), undefined);
  assert.equal(judgeBattery(2100, { configuration: damaged }).state, 'unknown');
  assert.equal(judgeBattery(2100, { configuration: damaged }).level, undefined);

});

test('the read sends the version, then the battery detail, and takes the two bytes high first', async () => {

  const version = encodeVersionBlock({ architecture: 14, skin: 72, firmware: 0x02 });
  const { reader, asked } = pretend(version, 2860);
  const judged = await readBattery(reader, ours('h650-empty'));

  assert.deepEqual(asked, [HARDWARE_FEATURE_BATTERY]);
  assert.equal(judged.millivolts, 2860);
  assert.equal(judged.state, 'fine');
  assert.equal(judged.cutOff, batteryCutOffOf(14, '0.2'));

});

test('a Harmony 700 on 2.5 and a Harmony 525 are refused after the version, with the battery never asked for', async () => {

  for (const version of [
    encodeVersionBlock({ architecture: 14, skin: 66, firmware: 0x25 }),
    encodeVersionBlock({ architecture: 9, skin: 41, firmware: 0x20 }),
  ]) {
    const { reader, asked } = pretend(version, 2700);

    await assert.rejects(readBattery(reader), BatteryReadRefusal);
    assert.deepEqual(asked, []);
  }

});

/**
 * **The table's numbers are the images'**: each cut off's literal is the `MOVLW` pair of the compare in its build's
 * battery routine, low byte then high, and a build that measures five times has the `MOVLW 5` of its count beside it.
 */
const COMPARES = [
  {
    architecture: 12,
    firmware: '3.4',
    image: 'one34_code',
    base: 0x20000,
    low: 0x23862,
    high: 0x23866,
    count: undefined,
  },
  {
    architecture: 14,
    firmware: '0.2',
    image: 'h600_code_complete',
    base: 0x9000,
    low: 0x112a6,
    high: 0x112aa,
    count: undefined,
  },
  {
    architecture: 14,
    firmware: '0.2',
    image: 'h650_bench_code',
    base: 0x9000,
    low: 0x112a6,
    high: 0x112aa,
    count: undefined,
  },
  {
    architecture: 14,
    firmware: '0.4',
    image: 'h650_code',
    base: 0x9000,
    low: 0x131d8,
    high: 0x131dc,
    count: 0x13206,
  },
  {
    architecture: 14,
    firmware: '0.5',
    image: 'h665_code',
    base: 0x9000,
    low: 0x131d8,
    high: 0x131dc,
    count: 0x13206,
  },
  {
    architecture: 14,
    firmware: '2.8',
    image: 'h700_code',
    base: 0x9000,
    low: 0x0fd08,
    high: 0x0fd0c,
    count: 0x0fd36,
  },
];

test('each cut off in the table is the literal its build\'s battery routine compares with, and the count of five where it re-measures', skipUnless(...COMPARES.map((c) => c.image)), () => {

  const MOVLW = 0x0e;

  for (const compare of COMPARES) {
    const image = load(compare.image)!;
    const word = (address: number): [number, number] => [
      image[address - compare.base] as number,
      image[address - compare.base + 1] as number,
    ];
    const entry = batteryCutOffOf(compare.architecture, compare.firmware)!;

    assert.deepEqual(word(compare.low), [entry.millivolts & 0xff, MOVLW], compare.image);
    assert.deepEqual(word(compare.high), [entry.millivolts >> 8, MOVLW], compare.image);
    if (compare.count === undefined) {
      assert.equal(entry.readings, 1, compare.image);
    } else {
      assert.deepEqual(word(compare.count), [entry.readings, MOVLW], compare.image);
    }
  }

  assert.equal(BATTERY_CUT_OFFS.length, 5);

});
