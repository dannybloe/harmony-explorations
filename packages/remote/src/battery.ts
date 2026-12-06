/**
 * **A remote's battery, judged before a write**: the millivolts the remote reports over USB, set against the two
 * tests the remote itself applies to that number, so an application can warn before it writes. Read only, and it
 * refuses no write: what it returns is data. A sync reads it the same way before it writes and reports the judgement on
 * its outcome, `SyncOutcome.battery`, a dry run's included.
 *
 * **What the read is.** `READ_MISC` selector `0x0C` detail 1 answers with the battery in millivolts, high byte first.
 * On the Harmony One and on the Harmony 600, 650, 665 and 700 it is answered by the very routine the remote takes its
 * own battery level from, so a reading is in the unit the remote compares, with no scale of ours in between:
 * `reference/architectures/harmony-600-650-700/firmware.md`, "The battery", and the Harmony One's firmware page, "Base
 * slot 15's groups".
 *
 * **The two tests, `BatteryJudgement`.**
 *
 * * **The remote's level**, from the curve in the configuration it holds, base slot 15 group 5: pairs of millivolts,
 *   seven on the Harmony 600, 650, 665 and 700 and eight on the Harmony One, walked as the firmware walks them,
 *   `batteryLevel`. Level 2 is where each remote's own configuration starts warning, and below it the battery is
 *   lower still, so a judgement calls a reading `low` at level 2 or below and `lowAt` is where the curve falls to
 *   level 2: 2200 mV on the curve the 600, 650 and 665 carry, 2475 on the 700's and 3674 on the One's. What the
 *   configuration shows differs by platform. Logitech's compiles for the 600, 650, 665 and 700 test the level for
 *   equality: Low Battery on its fall to 2, a second battery screen on its fall to 1, the 700's both off its charger,
 *   and no screen at all at 0, at or below 2025 mV on both curves; the One's enter Low Battery wherever the level is 2
 *   or below. Every Logitech compile of a model and every build of ours carries the same curve, so the configuration
 *   the remote holds is the source rather than a copy of the numbers here.
 * * **The firmware's cut off**, `BATTERY_CUT_OFFS`: a literal in each build, below which the remote takes a sleep of
 *   its own in place of its ordinary one the next time it sleeps, on the Harmony 600, 650, 665 and 700 where `PORTB`
 *   bit 1 reads clear and on the One where its charger is absent. 1900 mV on the 0.2, 0.4 and 0.5 builds, 2200 on the
 *   700's 2.8 and 3400 on the One's 3.4; the 0.4, 0.5 and 2.8 builds measure five times before they believe it. On
 *   every one of the arch 14 builds that sleep ends in a restart.
 *
 * **Why it refuses nothing.** Neither of Logitech's clients applies a battery threshold before a sync: MyHarmony's has
 * no battery code at all, and the classic client offers the reading on a Harmony One alone and never calls it. On the
 * Harmony 600, 650, 665 and 700 the firmware's cut off is skipped where the bit the USB poll needs set reads set, so by
 * the image it does not act on a remote on the cable; on the One the cut off is compared where that bit reads set,
 * the opposite sense, and what its USB poll makes of the bit is not read. Nothing read says a write fails on a low
 * battery. So a low reading is a warning for the person, and the write is theirs to make.
 *
 * **A reading and a meter can differ**: a Harmony 700 on its cable read 2682 mV where its cells, measured out of the
 * remote, gave 2.55 V. The two were not taken under the same conditions and the difference has not been looked into.
 *
 * **A remote whose scale is erased** would answer the converter's raw mean, since the routine then multiplies by 1
 * and adds nothing, and its firmware skips the cut off. A judgement cannot tell that from a reading in millivolts and
 * would call it `below cut off`; none of the units read has an erased scale, so the case is documented and not
 * handled.
 *
 * **Which architectures**: 12, the Harmony One, on 3.4; 14, the Harmony 600, 650, 665 and 700, on 0.2, 0.4, 0.5 and
 * 2.8. The read is refused on any other architecture or build before the battery is asked for, since the detail it
 * sends is answered by a routine read in those builds alone; the Harmony 700's 2.5 is among the builds not read.
 *
 * @privateRemarks
 * R65. The argument, the addresses and the measured units are the header of `test/read/battery.test.ts`.
 */
import {
  PARAMETER_GROUP_COUNTS,
  parameterGroups,
  type Container,
} from '@freeharmony-sdk/config/internal';
import { HARDWARE_FEATURE_BATTERY, readVersion } from '@freeharmony-sdk/usb/protocol';

/** What a battery read needs of a remote, and nothing more: no write method is on it. */
export interface BatteryReader {
  /** The version block, as `HarmonyRemote.getVersion` gives it, which also tells the remote its architecture. */
  getVersion(): Promise<Uint8Array>;
  /** The hardware feature read, as `HarmonyRemote.readHardwareFeature` gives it: two bytes, high byte first. */
  readHardwareFeature(detail: number): Promise<Uint8Array>;
}

/** A firmware build's own low battery cut off, a literal in its battery routine. */
export interface BatteryCutOff {
  /** The architecture the build runs on. */
  readonly architecture: number;
  /** The build, as the version block states it. */
  readonly firmware: string;
  /** The reading below which the remote arms its low battery sleep. */
  readonly millivolts: number;
  /** How many readings in a row, a short wait apart, must fall below it in one measurement. */
  readonly readings: number;
}

/**
 * **The cut off per build**, read in each image: the battery routine compares its own millivolts with the literal
 * after converting them, only where the remote's scale word is not erased, and on the Harmony 600, 650, 665 and 700
 * only where `PORTB` bit 1 reads clear. The Harmony 600's and 650's 0.2 at `0x112A4` set a flag at the first reading
 * below 1900; the 650's 0.4 and the 665's 0.5 at `0x131D6` and the 700's 2.8 at `0x0FD06` measure up to five times,
 * 1900 and 2200, and arm the sleep only when all five fall below; the One's 3.4 at `0x2385C` sets its flag at the first
 * reading below 3400, only where `PORTB` bit 1 reads set, its charger absent. The sleep that follows turns both lights
 * off, sleeps and restarts the remote: `0x1940E` on 0.2, `0x1A824` on 0.4, `0x1A9D4` on 0.5 and `0x1AB56` on 2.8. On
 * the One it is `0x2C9A4`, which waits for its charger before it restarts.
 */
export const BATTERY_CUT_OFFS: readonly BatteryCutOff[] = [
  {
    architecture: 12,
    firmware: '3.4',
    millivolts: 3400,
    readings: 1,
  },
  {
    architecture: 14,
    firmware: '0.2',
    millivolts: 1900,
    readings: 1,
  },
  {
    architecture: 14,
    firmware: '0.4',
    millivolts: 1900,
    readings: 5,
  },
  {
    architecture: 14,
    firmware: '0.5',
    millivolts: 1900,
    readings: 5,
  },
  {
    architecture: 14,
    firmware: '2.8',
    millivolts: 2200,
    readings: 5,
  },
];

/**
 * **The level at or below which a judgement calls the battery low**, per architecture: 2 on both, the level at which
 * each remote's own configuration starts warning, with the battery lower still below it. What the configuration shows
 * there differs. On the Harmony 600, 650, 665 and 700 Logitech's compiles test the level for equality as it falls: Low
 * Battery where it is 2, a second battery screen where it is 1, the 700's both only off its charger, and nothing where
 * it is 0. On the Harmony One they enter Low Battery wherever it is 2 or below.
 * `reference/architectures/harmony-600-650-700/compiler.md` and the One's firmware page.
 */
export const LOW_BATTERY_LEVEL: ReadonlyMap<number, number> = new Map([
  [12, 2],
  [14, 2],
]);

/** The parameter block's group holding the curve the firmware walks off its charger, on both architectures. */
export const BATTERY_CURVE_GROUP = 5;

/**
 * The level a judgement walks from: the firmware sets the level to 7 at start and measures at once, so a reading that
 * falls between a pair's two values takes the higher of the two levels, as a level coming down from above does.
 */
const START_LEVEL = 7;

/** How the reading stands against the remote's two tests. */
export type BatteryState =
  | 'fine'
  | 'low'
  | 'below cut off'
  | 'unknown';

/** A battery reading and what the remote itself would make of it. */
export interface BatteryJudgement {
  /** The reading, in millivolts. */
  readonly millivolts: number;
  /** The level the remote would take from it, by its configuration's curve; undefined without a usable curve. */
  readonly level: number | undefined;
  /** The reading at or below which the level falls to 2, where the remote starts warning; undefined without a curve. */
  readonly lowAt: number | undefined;
  /** The build's own cut off; undefined where the build is not named in `BATTERY_CUT_OFFS`. */
  readonly cutOff: BatteryCutOff | undefined;
  /**
   * `below cut off` under the build's cut off, `low` at or under `lowAt`, `fine` above it, and `unknown` where the
   * curve is missing and the reading is above the cut off or the cut off is not known.
   */
  readonly state: BatteryState;
}

/** What a judgement may know besides the reading. */
export interface BatteryOptions {
  /** The configuration the remote holds, whose curve the remote walks. */
  configuration?: Container | undefined;
  /** The architecture the remote reports; taken from the configuration where absent. */
  architecture?: number | undefined;
  /** The firmware build the remote reports, which picks the cut off. */
  firmware?: string | undefined;
}

/** A battery read refused before the battery is asked for: an architecture or a build whose read nobody read. */
export class BatteryReadRefusal extends Error {}

/**
 * **The level the firmware takes from a reading**, walking `curve` a pair at a time from level 0: at or below a pair's
 * first value the walk stops at the level it has reached; between the pair's two values it takes the next level up
 * where the remote's level `current` is above it and stays otherwise, which is the hysteresis; above the second it
 * goes on. Past the last pair it is the number of pairs. The 600's 0.2 at `0x112C6`, the 650's 0.4 and the 665's 0.5 at
 * `0x13218`, the 700's 2.8 at `0x0FD48` and the One's 3.4 at `0x23882` walk it so.
 *
 * On the Harmony One this is the walk's answer and not yet the level: its 3.4 then keeps the level from falling while
 * the charger is present and from rising while it is absent (`0x2391A` to `0x23936`), and with the charger absent and
 * a flag at `0x119` set it keeps the level without measuring at all. So for a One, a `current` below the answer means
 * the level stays `current` off the charger, and one above it means it stays `current` on the charger. A judgement
 * walks from 7, the level of a One off its charger coming down from full, which the clamp leaves as the walk gives it.
 */
export function batteryLevel(
  curve: readonly number[],
  millivolts: number,
  current: number = START_LEVEL,
): number {

  const pairs = Math.floor(curve.length / 2);

  for (let level = 0; level < pairs; level += 1) {

    const fall = curve[2 * level] as number;
    const rise = curve[2 * level + 1] as number;

    if (millivolts <= fall) return level;

    if (millivolts <= rise) return level < current ? level + 1 : level;
  }

  return pairs;

}

/**
 * The curve a configuration's firmware walks off its charger, base slot 15 group 5, or undefined where the group is not
 * the length the architecture's firmware demands: a build then keeps the level it has rather than walk it.
 */
export function batteryCurveOf(configuration: Container): readonly number[] | undefined {

  const architecture = configuration.architecture;
  if (architecture === undefined) return undefined;

  const demanded = PARAMETER_GROUP_COUNTS.get(architecture)?.get(BATTERY_CURVE_GROUP);
  const group = parameterGroups(configuration)?.[BATTERY_CURVE_GROUP];
  if (demanded === undefined || group === undefined || group.values.length !== demanded) return undefined;

  return group.values;

}

/** The build's cut off from `BATTERY_CUT_OFFS`, or undefined for a build not named there. */
export function batteryCutOffOf(architecture: number, firmware: string): BatteryCutOff | undefined {

  return BATTERY_CUT_OFFS.find((one) => one.architecture === architecture && one.firmware === firmware);

}

/**
 * **Judge a battery reading** against the remote's two tests, `BatteryJudgement`: the level by the curve of the
 * configuration it holds, where one is given, and the cut off of the build it runs, where that is given and named.
 * Refuses nothing.
 */
export function judgeBattery(millivolts: number, options: BatteryOptions = {}): BatteryJudgement {

  const { configuration, firmware } = options;
  const architecture = options.architecture ?? configuration?.architecture;

  const curve = configuration === undefined ? undefined : batteryCurveOf(configuration);
  const low = architecture === undefined ? undefined : LOW_BATTERY_LEVEL.get(architecture);

  const level = curve === undefined ? undefined : batteryLevel(curve, millivolts);
  // A walk from above reaches a level at or below `low` exactly where the reading is at or below the fall of pair `low`.
  const lowAt = curve === undefined || low === undefined ? undefined : curve[2 * low];

  const cutOff = architecture === undefined || firmware === undefined
    ? undefined
    : batteryCutOffOf(architecture, firmware);

  let state: BatteryState = 'unknown';
  if (cutOff !== undefined && millivolts < cutOff.millivolts) {
    state = 'below cut off';
  } else if (lowAt !== undefined) {
    state = millivolts <= lowAt ? 'low' : 'fine';
  }

  return {
    millivolts,
    level,
    lowAt,
    cutOff,
    state,
  };

}

/**
 * **Read a remote's battery and judge it**, `BatteryJudgement`: its version, then the hardware feature read's
 * battery detail, two bytes high first, judged with `configuration`, the configuration the remote holds, where it is
 * given. Refused with `BatteryReadRefusal` after the version alone on an architecture or build not named in
 * `BATTERY_CUT_OFFS`, whose answer to the detail nobody has read.
 */
export async function readBattery(
  reader: BatteryReader,
  configuration?: Container,
): Promise<BatteryJudgement> {

  const { architecture, firmware } = readVersion(await reader.getVersion());
  if (batteryCutOffOf(architecture, firmware) === undefined) {
    const read = BATTERY_CUT_OFFS.map((one) => `${one.firmware} on architecture ${one.architecture}`).join(', ');
    throw new BatteryReadRefusal(
      `the remote runs firmware ${firmware} on architecture ${architecture}, and the battery read is read in ${read} only`,
    );
  }

  const bytes = await reader.readHardwareFeature(HARDWARE_FEATURE_BATTERY);
  const millivolts = ((bytes[0] ?? 0) << 8) | (bytes[1] ?? 0);

  return judgeBattery(millivolts, {
    configuration,
    architecture,
    firmware,
  });

}
