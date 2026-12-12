/**
 * **Setting a running remote's clock and reading it back**, through the write of one byte of its data memory,
 * `WRITE_MISC` selector `0x07`, on the Harmony One and on the Harmony 600, 650, 665 and 700, whose clocks are state
 * variables 0 to 6 in data memory on every build read. The rails decide which architectures that write may reach,
 * `ARCHITECTURES_WITH_A_RAM_WRITE_TARGET`; this asks them on every byte and asserts nothing less.
 *
 * **Why a write of its own and not only the stamp.** Every configuration this library writes is stamped with the moment
 * it was built, and a remote seeds its clock from that stamp when the seeder runs at a start,
 * `reference/config-format/state.md`, "Variables 0 to 6 are the clock". That leaves it wrong after any start that seeds:
 * it seeds the moment the configuration was built, not the moment it starts, so a remote whose batteries come out a
 * month later starts a month behind. Seven bytes written into the running clock set it whatever the last start was.
 *
 * **How long the bytes stay**, by what the firmware does at a start. The seeder's guard is a checksum of the variables
 * from state variable 18 up, so it never covers the clock, and a start that keeps data memory and finds the sum good
 * keeps the running clock, the written one included: on the Harmony One, `archive/findings.md`, "The seeder", and on
 * the Harmony 600 family's 0.4, 0.5 and 2.8 by the same code, where a cache drop also forces the next start to seed.
 * A Harmony 650 on 0.2 was measured putting the clock back to the configuration's stamp at every restart, a bare one
 * included, `reference/remotes/harmony-650/behaviour.md`; there a clock set holds until the next start. A Harmony One
 * whose batteries came out was measured seeding it; on the others a battery pull loses data memory, so the sum is not
 * expected to match, which no remote of theirs has shown.
 *
 * **The order of the writes**, so that the remote's own tick cannot carry a minute into the fields while they are
 * written: the second to 0 first, which leaves a whole minute before the next carry, then the year, the month, the
 * weekday, the day, the hour and the minute, and the second last. On every build read the tick adds the time elapsed
 * to the second and raises a minute flag each time it passes 60, the minute's step then running the configuration's
 * carry; a byte written this way runs no transition, so a screen that shows the clock shows the new time from the next
 * minute on.
 *
 * **What is sent**: the version, the identity block, a read of the seven clock bytes, and on a commit seven writes and a
 * read of the seven bytes again. The rail is the library's, `assertRamWriteAllowed`, asserted inside
 * `HarmonyRemote.writeRam` on every write: `HARMONY_ENABLE_WRITES=1`, the unit's identity against its record, the
 * architecture's own list and an address below the special function registers. Where the rails shut that write for an
 * architecture, the first write is refused before it is sent and nothing has changed.
 *
 * **Which remotes**: two doors, as the configuration write has. A bench unit of `CLOCK_UNITS`, by its record's name and
 * the identity block the record holds; or a person's own remote of a model of `CLOCK_MODELS`, by its adoption record,
 * `AdoptedClockSet`, checked against the identity block read off the remote in the same way. Neither door names the
 * everyday Harmony One, which has no record here.
 */
import { architectureFromVersion, identifiesAUnit, readVersion } from '@freeharmony-sdk/usb';
import { SOFTWARE_TYPE_SAFE_MODE } from '@freeharmony-sdk/usb/protocol';
import { assertUnitIsPermitted } from '@freeharmony-sdk/usb/rails';
import { localTimestamp } from '@freeharmony-sdk/config';
import { clockRecordFields } from '@freeharmony-sdk/config/internal';

import { ONE_LIVE_ADDRESSES, oneClockTime } from './livesettings.ts';
import type { AdoptedUnit } from './writeconfig.ts';

/**
 * **The models whose clock may be set**, with the architecture each reports: the Harmony One and the Harmony 600, 650,
 * 665 and 700. Which build of each is the table of addresses' to say.
 */
export const CLOCK_MODELS = {
  'Harmony One': { architecture: 12 },
  'Harmony 600': { architecture: 14 },
  'Harmony 650': { architecture: 14 },
  'Harmony 665': { architecture: 14 },
  'Harmony 700': { architecture: 14 },
} as const satisfies Readonly<Record<string, { readonly architecture: number }>>;

/** A model whose clock may be set, by its name in `CLOCK_MODELS`. */
export type ClockModelName = keyof typeof CLOCK_MODELS;

/**
 * **The bench units whose clock may be set**, by their records' names: the spare Harmony One and the bench Harmony 600,
 * 650, 665 and 700, the units the configuration write may write. Never the everyday Harmony One, which has no record
 * here. A person's own remote is not added here: it comes through its adoption record, `AdoptedClockSet`.
 */
export const CLOCK_UNITS = {
  one_spare: { name: 'the spare Harmony One', model: 'Harmony One' },
  h600: { name: 'the Harmony 600', model: 'Harmony 600' },
  h650: { name: 'the Harmony 650', model: 'Harmony 650' },
  h665: { name: 'the Harmony 665', model: 'Harmony 665' },
  h700: { name: 'the Harmony 700', model: 'Harmony 700' },
} as const satisfies Readonly<Record<string, { readonly name: string; readonly model: ClockModelName }>>;

/** A label of `CLOCK_UNITS`. */
export type ClockUnitLabel = keyof typeof CLOCK_UNITS;

/**
 * **Where state variable 0, the clock's second, sits in data memory**, by architecture and by the firmware build the
 * address was read in; the other six follow it a byte each, since the first eighteen variables are always one byte.
 *
 * * The Harmony One's 3.4: `0x108`, the address its live settings are read at.
 * * The Harmony 600's and 650's 0.2: `0xE10`, where the store at `0x1647E` puts a variable and the tick at `0x10562`
 *   adds to the second; read live over the cable on both.
 * * The Harmony 650's 0.4 and the Harmony 665's 0.5: `0x900`, the store at `0x17BBA` and the tick at `0x14832`, the
 *   same instructions in both.
 * * The Harmony 700's 2.8: `0x900`, the store at `0x17DE2` and the tick at `0x14A7C`; read live over the cable.
 * * The Harmony 700's 2.5: `0xE10`, the store at `0x16752` and the tick at `0x1433C`, each the 0.2 builds' bytes
 *   unchanged; read in the 2.5 package, not live.
 *
 * A build that is not here is refused: an address read in one build says nothing of another's.
 */
const CLOCK_ADDRESSES: Readonly<Record<number, Readonly<Record<string, number>>>> = {
  12: { '3.4': ONE_LIVE_ADDRESSES['3.4']!.stateVariables },
  14: {
    '0.2': 0xe10,
    '2.5': 0xe10,
    '0.4': 0x900,
    '0.5': 0x900,
    '2.8': 0x900,
  },
};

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
export interface ClockSetter {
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

/** What a clock set of a bench unit is asked to do, and with what. */
export interface ClockSet {
  /** Which unit, by its record's name; any other is refused before anything is opened. */
  readonly unit: string;
  /** The unit's identity block as its record holds it, which the rail compares the remote's with. */
  readonly permittedUnit: Uint8Array;
  /** Opens the remote. */
  readonly open: () => Promise<ClockSetter>;
  /** The journal: every line the set reports, in order. Required, as every write's is. */
  readonly line: (text: string) => void;
  /** Send the writes. Absent or false, the set reads the clock, says what it would write and stops. */
  readonly commit?: boolean;
  /** The time to set, asked once just before the first write; the computer's own clock when absent. */
  readonly now?: () => Date;
}

/**
 * **What a clock set of a person's own remote is given**: what a bench unit's is given but the unit and its record, and
 * the adoption record's unit in their place. The model has to be one of `CLOCK_MODELS`, the build the record states one
 * whose clock address was read, and the record's identity one that tells a unit apart, each refused before anything is
 * opened; on the cable the remote has to report the model's architecture and a build whose address was read, and its
 * identity block has to match the record's, the comparison a bench unit's takes.
 */
export interface AdoptedClockSet extends Omit<ClockSet, 'unit' | 'permittedUnit'> {
  readonly adopted: AdoptedUnit;
}

/** What a clock set did. */
export interface ClockResult {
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
export class ClockRefusal extends Error {}

/** A set whose clock did not read back as written, with what was read in its message. */
export class ClockStopped extends Error {}

/**
 * **The seven clock bytes for `when`, in the order of the state variables**: second, minute, hour, the day of the month
 * from 0, the weekday from Sunday, the month from 0 and the year less 2000, in the computer's wall clock time, the time
 * every stamp of ours is written in, `localTimestamp`. The same encoder as the configuration's clock record, so the clock
 * set and the stamp cannot count a field differently, on any of the models. Throws `ClockRefusal` for a year the clock
 * cannot hold.
 */
export function clockFields(when: Date): Uint8Array {

  const at = localTimestamp(when);
  const fields = clockRecordFields(at);
  if (fields === undefined) throw new ClockRefusal(`${at} is a time the remote's clock cannot hold`);

  return fields;

}

/** The remote a set is for, as far as it is known before anything is opened. */
interface Target {
  /** What it is called in a line. */
  readonly name: string;
  /** The architecture its model reports. */
  readonly architecture: number;
  /** The identity the remote on the cable has to match. */
  readonly permittedUnit: Uint8Array;
}

/** The cast names what `hasOwn` just established, which the compiler does not carry over to the string. */
function modelOf(name: string): ClockModelName | undefined {
  return Object.hasOwn(CLOCK_MODELS, name) ? name as ClockModelName : undefined;
}

/**
 * The remote a set is for, after every check that needs no remote, each refused with `ClockRefusal`: a bench label not
 * on the list; for an adoption record, a model not on the list, a build whose clock address nobody read, and an
 * identity that tells no unit apart, which would match every remote of the model.
 */
function targetOf(request: ClockSet | AdoptedClockSet): Target {

  if (!('adopted' in request)) {

    const { unit, permittedUnit } = request;

    if (!Object.hasOwn(CLOCK_UNITS, unit)) {
      const labels = Object.keys(CLOCK_UNITS).join(', ');
      throw new ClockRefusal(`${unit} is not a unit whose clock may be set; the list is ${labels}`);
    }

    const listed = CLOCK_UNITS[unit as ClockUnitLabel];

    return {
      name: listed.name,
      architecture: CLOCK_MODELS[listed.model].architecture,
      permittedUnit,
    };

  }

  const { adopted } = request;
  const model = modelOf(adopted.model);

  if (model === undefined) {
    const models = Object.keys(CLOCK_MODELS).join(', ');
    throw new ClockRefusal(`a ${adopted.model} is not a model whose clock this sets: those are ${models}`);
  }

  const { architecture } = CLOCK_MODELS[model];
  const builds = Object.keys(CLOCK_ADDRESSES[architecture] ?? {});

  if (!builds.includes(adopted.firmware)) {
    throw new ClockRefusal(`the record says the ${model} runs firmware ${adopted.firmware}, and where it keeps its `
      + `clock is read in ${builds.join(', ')} only`);
  }

  if (!identifiesAUnit(adopted.identity)) {
    throw new ClockRefusal('the record\'s unit identity carries no per unit value, so nothing can say whether the '
      + 'remote on the cable is that unit');
  }

  return {
    name: `the adopted ${model}`,
    architecture,
    permittedUnit: adopted.identity,
  };

}

/** Seconds from one `YYYY-MM-DDTHH:MM:SS` to another, both read as the same wall clock. */
function secondsBetween(from: string, to: string): number {

  const at = (text: string): number => Date.parse(`${text}Z`);

  return (at(to) - at(from)) / 1000;

}

/** The seven clock bytes read off the remote, state variable 0 first. */
async function readClock(remote: ClockSetter, first: number): Promise<number[]> {

  const bytes: number[] = [];
  for (let variable = 0; variable < CLOCK_VARIABLES; variable += 1) bytes.push(await remote.readRam(first + variable));

  return bytes;

}

/**
 * **Set a running remote's clock to the computer's time, and read it back.** Every check that needs no remote first,
 * `targetOf`. Then read, the same in a dry run and a commit: the remote's version, which has to report the model's
 * architecture on a build whose clock address was read and not be in safe mode; its identity block, against the record;
 * the seven clock bytes. Then, on a commit: the second set to 0, the other six from the year down, the second last,
 * every write through the rail, and the seven bytes read again, which must give a time no earlier than the one written
 * and at most a few seconds after it.
 *
 * Refused with `ClockRefusal` before anything is sent; a rail's refusal comes as the `RailError` it throws, before
 * its write is sent; a clock that does not read back as written stops with `ClockStopped`.
 */
export async function setClock(request: ClockSet | AdoptedClockSet): Promise<ClockResult> {

  const {
    open,
    line,
    commit = false,
    now = () => new Date(),
  } = request;

  const target = targetOf(request);
  const remote = await open();

  try {

    const versionBlock = await remote.getVersion();
    const version = readVersion(versionBlock);
    const architecture = architectureFromVersion(versionBlock);

    line(`remote: firmware ${version.firmware}, architecture ${version.architecture}, skin ${version.skin}`);

    // The architecture the model reports, so a remote of another model is refused before its identity is read.
    if (architecture !== target.architecture) {
      throw new ClockRefusal(
        `the remote reports architecture ${version.architecture}, and ${target.name} reports ${target.architecture}`,
      );
    }

    // Safe mode is a program of its own whose data memory nobody read, whatever version it reports.
    if (version.softwareType === SOFTWARE_TYPE_SAFE_MODE) {
      throw new ClockRefusal(`the remote is in safe mode, firmware ${version.firmware}, whose data memory is not read`);
    }

    // The clock's address is read per build; another build's data memory may hold anything there.
    const addresses = CLOCK_ADDRESSES[architecture] ?? {};
    const first = Object.hasOwn(addresses, version.firmware) ? addresses[version.firmware] : undefined;

    if (first === undefined) {
      const read = Object.keys(addresses).join(', ');
      throw new ClockRefusal(`the remote runs firmware ${version.firmware}, and where it keeps its clock is read in ${read} only`);
    }

    const identityBlock = await remote.readUnitIdentity();

    try {
      assertUnitIsPermitted({ identityBlock, permittedUnit: target.permittedUnit });
    } catch (error) {
      throw new ClockRefusal((error as Error).message);
    }

    line(`unit: the remote is ${target.name}, by its identity block`);

    const beforeBytes = await readClock(remote, first);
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
      permittedUnit: target.permittedUnit,
    };

    // Asked once, just before the first write, so the time written is the time the writes begin.
    const when = now();
    const fields = clockFields(when);
    const written = localTimestamp(when);

    // Seven fields, one per clock variable, so every index the order names is one of them.
    const field = (variable: number): number => fields[variable]!;

    await remote.writeRam(
      permission,
      first,
      0,
    );

    for (const variable of WRITE_ORDER) {
      await remote.writeRam(
        permission,
        first + variable,
        field(variable),
      );
    }

    await remote.writeRam(
      permission,
      first,
      field(0),
    );

    line(`written: ${written}, the bytes ${[...fields].join(' ')}`);

    const afterBytes = await readClock(remote, first);
    const readBack = oneClockTime(afterBytes);

    if (readBack === undefined) {
      throw new ClockStopped(`the clock read back is no time, the bytes ${afterBytes.join(' ')}, after ${written} was written`);
    }

    const ahead = secondsBetween(written, readBack);

    if (ahead < 0 || ahead > READ_BACK_SLACK_SECONDS) {
      throw new ClockStopped(`the clock reads back ${readBack} after ${written} was written, ${ahead} s apart`);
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
