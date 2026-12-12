/**
 * **Setting a running Harmony One's clock and reading it back**, through the write of one byte of its data memory,
 * `WRITE_MISC` selector `0x07`, which the rails open on this model alone, `ARCHITECTURES_WITH_A_RAM_WRITE_TARGET`.
 *
 * **Why a write of its own and not only the stamp.** Every configuration this library writes is stamped with the moment
 * it was built, and a Harmony One seeds its clock from that stamp when it starts cold, `reference/config-format/state.md`,
 * "Variables 0 to 6 are the clock". That leaves it wrong in two ways: a cold start seeds the moment the configuration
 * was built, not the moment it starts, so a remote whose battery comes out a month later starts a month behind; and
 * whether the restart that ends a write is cold at all is not known, `reference/remotes/harmony-one/behaviour.md`, "Not
 * known". Seven bytes written into the running clock set it whatever the restart was.
 *
 * **Why the bytes stay.** The clock is state variables 0 to 6, data memory `0x108` to `0x10E`. The firmware's guard
 * that decides at a start whether to seed the variables from the configuration is a checksum of the 109 bytes from
 * `0x11A`, state variable 18 up, so it does not cover the clock: a warm start keeps a clock written from outside, as it
 * keeps the running one, and only a cold start puts the configuration's stamp back, `archive/findings.md`, "The seeder,
 * and why a power cycle is what section 111 measured".
 *
 * **The order of the writes**, so that the remote's own tick cannot carry a minute into the fields while they are
 * written: the second to 0 first, which leaves a whole minute before the next carry, then the year, the month, the
 * weekday, the day, the hour and the minute, and the second last. A byte written this way runs none of the
 * configuration's transitions, so the strip along the top of the screen shows the new time from the next minute on.
 *
 * **What is sent**: the version, the identity block, a read of the seven clock bytes, and on a commit seven writes and a
 * read of the seven bytes again. The rail is the library's, `assertRamWriteAllowed`, asserted inside
 * `HarmonyRemote.writeRam` on every write: `HARMONY_ENABLE_WRITES=1`, the unit's identity against its record, the
 * architecture's own list and an address below the special function registers. Nothing here asserts less; what is added
 * is the unit list, the build whose addresses were read, and the read back.
 *
 * **Which remotes**: a unit of `ONE_CLOCK_UNITS`, the spare Harmony One, by its record's name and the identity block the
 * record holds. A user's own remote is not among them: its adoption record is a door the configuration write has, and
 * the clock's has not been opened.
 */
import { architectureFromVersion, readVersion } from '@freeharmony-sdk/usb';
import { SOFTWARE_TYPE_SAFE_MODE } from '@freeharmony-sdk/usb/protocol';
import { assertUnitIsPermitted } from '@freeharmony-sdk/usb/rails';
import { localTimestamp } from '@freeharmony-sdk/config';
import { clockRecordFields } from '@freeharmony-sdk/config/internal';

import { ONE_ARCHITECTURE, ONE_LIVE_ADDRESSES, oneClockTime } from './livesettings.ts';

/**
 * **The units whose clock may be set**, by their records' names: the spare Harmony One, the one Harmony One the
 * configuration write may write. Never the everyday One, which has no record here.
 */
export const ONE_CLOCK_UNITS = ['one_spare'] as const;

export type OneClockUnitLabel = (typeof ONE_CLOCK_UNITS)[number];

/** How many state variables the clock is, from variable 0: second, minute, hour, day, weekday, month and year. */
const CLOCK_VARIABLES = 7;

/** The order the seven are written in after the second is set to 0: the year down to the minute, then the second. */
const WRITE_ORDER = [6, 5, 4, 3, 2, 1] as const;

/**
 * **How far the clock read back may be ahead of the time written**, in seconds: the writes and the read take a few
 * exchanges of a few milliseconds each, and the remote's own tick may move the second once or twice meanwhile. A read
 * back behind the time written, or further ahead, is a clock that did not take the write.
 */
const READ_BACK_SLACK_SECONDS = 5;

/** What setting the clock needs of a remote: the reads that judge it and the one byte write. */
export interface OneClockSetter {
  /** The version block, as `HarmonyRemote.getVersion` gives it. */
  getVersion(): Promise<Uint8Array>;
  /** The identity block, as `HarmonyRemote.readUnitIdentity` gives it. */
  readUnitIdentity(): Promise<Uint8Array>;
  /** One byte of the remote's data memory, as `HarmonyRemote.readRam` gives it. */
  readRam(dataAddress: number): Promise<number>;
  /** `HarmonyRemote.writeRam`, behind `assertRamWriteAllowed`. */
  writeRam(
    p: {
      readonly architecture?: number | undefined;
      readonly identityBlock: Uint8Array;
      readonly permittedUnit: Uint8Array;
    },
    dataAddress: number,
    value: number,
  ): Promise<void>;
  close(): Promise<void>;
}

/** What a clock set is asked to do, and with what. */
export interface OneClockSet {
  /** Which unit, by its record's name; any other is refused before anything is opened. */
  readonly unit: string;
  /** The unit's identity block as its record holds it, which the rail compares the remote's with. */
  readonly permittedUnit: Uint8Array;
  /** Opens the remote. */
  readonly open: () => Promise<OneClockSetter>;
  /** The journal: every line the set reports, in order. Required, as every write's is. */
  readonly line: (text: string) => void;
  /** Send the writes. Absent or false, the set reads the clock, says what it would write and stops. */
  readonly commit?: boolean;
  /** The time to set, asked once just before the first write; the computer's own clock when absent. */
  readonly now?: () => Date;
}

/** What a clock set did. */
export interface OneClockResult {
  /** `dry run`, nothing sent; `set`, the clock written and read back within a few seconds of the time written. */
  readonly outcome: 'dry run' | 'set';
  /** The clock as it was read before anything was written, `YYYY-MM-DDTHH:MM:SS`, or undefined where it is no time. */
  readonly before: string | undefined;
  /** The seven bytes read before anything was written. */
  readonly beforeBytes: readonly number[];
  /** The time written, on a commit, in the computer's wall clock time as every stamp of ours is. */
  readonly written?: string;
  /** The clock read back after the writes, on a commit. */
  readonly readBack?: string;
}

/** A set that stops before sending anything, with the reason in its message. */
export class OneClockRefusal extends Error {}

/** A set whose clock did not read back as written, with what was read in its message. */
export class OneClockStopped extends Error {}

/**
 * **The seven clock bytes for `when`, in the order of the state variables**: second, minute, hour, the day of the month
 * from 0, the weekday from Sunday, the month from 0 and the year less 2000, in the computer's wall clock time, the time
 * every stamp of ours is written in, `localTimestamp`. The same encoder as the configuration's clock record, so the clock
 * set and the stamp cannot count a field differently. Throws `OneClockRefusal` for a year the clock cannot hold.
 */
export function oneClockFields(when: Date): Uint8Array {

  const at = localTimestamp(when);
  const fields = clockRecordFields(at);
  if (fields === undefined) throw new OneClockRefusal(`${at} is a time the remote's clock cannot hold`);

  return fields;

}

/** Seconds from one `YYYY-MM-DDTHH:MM:SS` to another, both read as the same wall clock. */
function secondsBetween(from: string, to: string): number {

  const at = (text: string): number => Date.parse(`${text}Z`);

  return (at(to) - at(from)) / 1000;

}

/** The seven clock bytes read off the remote, state variable 0 first. */
async function readClock(remote: OneClockSetter, first: number): Promise<number[]> {

  const bytes: number[] = [];
  for (let variable = 0; variable < CLOCK_VARIABLES; variable += 1) bytes.push(await remote.readRam(first + variable));

  return bytes;

}

/**
 * **Set a running Harmony One's clock to the computer's time, and read it back.** Read first, the same in a dry run and
 * a commit: the remote's version, which has to be a Harmony One on a build whose addresses were read; its identity
 * block, against the record; the seven clock bytes. Then, on a commit: the second set to 0, the other six from the year
 * down, the second last, every write through the rail, and the seven bytes read again, which must give a time no
 * earlier than the one written and at most a few seconds after it.
 *
 * Refused with `OneClockRefusal` before anything is sent; a rail's refusal comes as the `RailError` it throws, before
 * its write is sent; a clock that does not read back as written stops with `OneClockStopped`.
 */
export async function setOneClock(request: OneClockSet): Promise<OneClockResult> {

  const {
    unit,
    permittedUnit,
    open,
    line,
    commit = false,
    now = () => new Date(),
  } = request;

  if (!(ONE_CLOCK_UNITS as readonly string[]).includes(unit)) {
    throw new OneClockRefusal(`${unit} is not a unit whose clock may be set; the list is ${ONE_CLOCK_UNITS.join(', ')}`);
  }

  const remote = await open();

  try {

    const versionBlock = await remote.getVersion();
    const version = readVersion(versionBlock);
    const architecture = architectureFromVersion(versionBlock);

    line(`remote: firmware ${version.firmware}, architecture ${version.architecture}, skin ${version.skin}`);

    if (architecture !== ONE_ARCHITECTURE) {
      throw new OneClockRefusal(
        `the remote reports architecture ${version.architecture}, and only a Harmony One's clock is set this way`,
      );
    }

    // Safe mode is a program of its own whose data memory nobody read, whatever version it reports.
    if (version.softwareType === SOFTWARE_TYPE_SAFE_MODE) {
      throw new OneClockRefusal(`the remote is in safe mode, firmware ${version.firmware}, whose data memory is not read`);
    }

    // The clock's addresses are read in one build; another build's data memory may hold anything there.
    const at = ONE_LIVE_ADDRESSES[version.firmware];
    if (at === undefined) {
      const read = Object.keys(ONE_LIVE_ADDRESSES).join(' and ');
      throw new OneClockRefusal(`the remote runs firmware ${version.firmware}, and where it keeps its clock is read in ${read} only`);
    }

    const identityBlock = await remote.readUnitIdentity();

    try {
      assertUnitIsPermitted({ identityBlock, permittedUnit });
    } catch (error) {
      throw new OneClockRefusal((error as Error).message);
    }

    line(`unit: the remote is ${unit}, by its identity block`);

    const beforeBytes = await readClock(remote, at.stateVariables);
    const before = oneClockTime(beforeBytes);

    line(`clock: ${before ?? `no time, the bytes ${beforeBytes.join(' ')}`}`);

    if (!commit) {
      line(`dry run: nothing was sent that changes the remote; a commit would write ${localTimestamp(now())}`);

      return {
        outcome: 'dry run',
        before,
        beforeBytes,
      };
    }

    // The permission every write carries: the rail reads the architecture off it as well as the two identities.
    const permission = {
      architecture,
      identityBlock,
      permittedUnit,
    };

    // Asked once, just before the first write, so the time written is the time the writes begin.
    const when = now();
    const fields = oneClockFields(when);
    const written = localTimestamp(when);

    // Seven fields, one per clock variable, so every index the order names is one of them.
    const field = (variable: number): number => fields[variable]!;

    await remote.writeRam(
      permission,
      at.stateVariables,
      0,
    );

    for (const variable of WRITE_ORDER) {
      await remote.writeRam(
        permission,
        at.stateVariables + variable,
        field(variable),
      );
    }

    await remote.writeRam(
      permission,
      at.stateVariables,
      field(0),
    );

    line(`written: ${written}, the bytes ${[...fields].join(' ')}`);

    const afterBytes = await readClock(remote, at.stateVariables);
    const readBack = oneClockTime(afterBytes);

    if (readBack === undefined) {
      throw new OneClockStopped(`the clock read back is no time, the bytes ${afterBytes.join(' ')}, after ${written} was written`);
    }

    const ahead = secondsBetween(written, readBack);

    if (ahead < 0 || ahead > READ_BACK_SLACK_SECONDS) {
      throw new OneClockStopped(`the clock reads back ${readBack} after ${written} was written, ${ahead} s apart`);
    }

    line(`read back: ${readBack}, ${ahead} s after the time written`);

    return {
      outcome: 'set',
      before,
      beforeBytes,
      written,
      readBack,
    };

  } finally {
    await remote.close().catch(() => undefined);
  }

}
