/**
 * One run of `setClock` against a pretend remote, a Harmony One or a Harmony 600, 650, 665 or 700, for
 * `clock.test.ts`.
 *
 * **The pretend remote** stands where `HarmonyRemote` stands, with the methods the set calls, over a data memory of
 * which it keeps the seven clock bytes where the build it reports keeps them, and keeps every call in order. **The rail
 * is real**: its `writeRam` asserts `assertRamWriteAllowed` on the permission it is handed, as `HarmonyRemote`'s does,
 * and then stores the byte, unless the scenario has it ignore the write.
 *
 * **Started as a process of its own** with the one flag a data memory write needs, `HARMONY_ENABLE_WRITES`, since the
 * rail reads it once, when `rails.ts` loads; a test that needs it shut calls `runClock` in its own process. A scenario
 * goes in as JSON on standard input and the run comes back as JSON. **Nothing here can reach a device**: `node-hid` is
 * refused before anything runs, and the only remote the set is handed is the pretend one.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
import { encodeVersionBlock } from '@freeharmony-sdk/usb/internal';
import { RailError, assertRamWriteAllowed } from '@freeharmony-sdk/usb/rails';

import {
  ClockRefusal,
  ClockStopped,
  setClock,
  type ClockResult,
  type ClockSetter,
} from '../../src/write.ts';
import { identityFor } from './fake-classic-remote.ts';
import { failIfTheCableWasAsked, refuseTheCable } from './no-hardware.ts';

/** The one flag a data memory write needs, and nothing else of the switches. */
export const RAM_FLAGS: Readonly<Record<string, string>> = { HARMONY_ENABLE_WRITES: '1' };

/**
 * Where the pretend remote keeps state variable 0, by the build it reports, as the firmware images give it: the
 * Harmony One's 3.4 at `0x108`, the 0.2 builds at `0xE10` and the later builds of the Harmony 600 family at `0x900`.
 * The test's own copy of the facts, so a wrong address in the set reads a clock that is not there.
 */
export function clockAt(architecture: number, firmware: number): number {

  if (architecture === 12) return 0x108;

  return firmware === 0x02 ? 0xe10 : 0x900;

}

/** A person's own remote as its adoption record states it, for the door beside the bench list. */
export interface AdoptedScenario {
  readonly model: string;
  /** The firmware build the record states, `3.4` and the like. */
  readonly firmware: string;
  /** The record's unit by seed, 1 when absent, the unit `onCable` puts there by default; 0 is an identity of filler. */
  readonly unit?: number;
}

/** What a test asks for. Every field absent is the plain case: a Harmony One on 3.4, the recorded unit, a commit. */
export interface ClockScenario {
  /** The firmware it runs, as two nibbles; `0x34` when absent. */
  readonly firmware?: number;
  /** The architecture its version block states; 12 when absent. */
  readonly architecture?: number;
  /** The version block's software type: 0, the application, when absent; 4 is safe mode. */
  readonly softwareType?: number;
  /** Which unit is on the cable, by seed; 1, the recorded one, when absent. */
  readonly onCable?: number;
  /** The unit's label the set is given; `one_spare` when absent. Ignored where `adopted` is given. */
  readonly unit?: string;
  /** Set through an adoption record instead of a bench label. */
  readonly adopted?: AdoptedScenario;
  readonly commit?: boolean;
  /** The seven clock bytes it holds to begin with, second first; its configuration's stamp when absent. */
  readonly clock?: readonly number[];
  /** The time the set is told it is, as local year, month from 0, day, hour, minute and second. */
  readonly now?: readonly [number, number, number, number, number, number];
  /** It acknowledges every write and stores none of them. */
  readonly ignoresWrites?: boolean;
  /** Its own tick moves the second on by one after this many writes. */
  readonly ticksAfter?: number;
}

/** What a run did, as JSON carries it. */
export interface ClockRun {
  /** `done`, or `refused: `, `stopped: ` or `rail: ` and the message. */
  readonly outcome: string;
  readonly result?: ClockResult;
  /** Every call the pretend remote saw, in order, a read or a write with its address and a write with its value. */
  readonly calls: readonly string[];
  readonly lines: readonly string[];
  /** The seven clock bytes it holds at the end. */
  readonly clock: readonly number[];
}

/** Run one scenario in this process, whatever its flags. */
export async function runClock(scenario: ClockScenario): Promise<ClockRun> {

  const firmware = scenario.firmware ?? 0x34;
  const architecture = scenario.architecture ?? 12;
  const first = clockAt(architecture, firmware);
  const identity = identityFor(scenario.onCable ?? 1);
  // Thursday 1 January 2026 at midnight, the moment a pretend remote's configuration is built at.
  const clock = [...(scenario.clock ?? [0, 0, 0, 0, 4, 0, 26])];
  const calls: string[] = [];
  const lines: string[] = [];
  let writes = 0;

  const remote: ClockSetter = {
    async getVersion() {
      calls.push('getVersion');

      return encodeVersionBlock({
        firmware,
        flash: architecture === 12 ? [0x1f, 0xc8] : [0x15, 0x1c],
        architecture,
        softwareType: scenario.softwareType ?? 0,
        skin: architecture === 12 ? 54 : 66,
      });
    },
    async readUnitIdentity() {
      calls.push('readUnitIdentity');
      return identity;
    },
    async readRam(dataAddress) {

      calls.push(`readRam 0x${dataAddress.toString(16)}`);

      const at = dataAddress - first;

      return at >= 0 && at < clock.length ? clock[at]! : 0;

    },
    async writeRam(p, dataAddress, value) {

      assertRamWriteAllowed(p, dataAddress);
      calls.push(`writeRam 0x${dataAddress.toString(16)} ${value}`);
      writes += 1;

      const at = dataAddress - first;
      if (!scenario.ignoresWrites && at >= 0 && at < clock.length) clock[at] = value;

      // The remote's own tick, which moves the second whatever was written.
      if (writes === scenario.ticksAfter) clock[0] = (clock[0]! + 1) % 60;

    },
    async close() {
      calls.push('close');
    },
  };

  const given = scenario.now ?? [2026, 11, 12, 14, 30, 59];
  const now = (): Date => new Date(
    given[0],
    given[1],
    given[2],
    given[3],
    given[4],
    given[5],
  );

  const common = {
    open: async () => {
      calls.push('open');
      return remote;
    },
    line: (text: string) => lines.push(text),
    commit: scenario.commit ?? true,
    now,
  };

  const { adopted } = scenario;

  let outcome = 'done';
  let result: ClockResult | undefined;

  try {
    result = adopted === undefined
      ? await setClock({
        ...common,
        unit: scenario.unit ?? 'one_spare',
        permittedUnit: identityFor(1),
      })
      : await setClock({
        ...common,
        adopted: {
          model: adopted.model,
          identity: adopted.unit === 0 ? new Uint8Array(identity.length).fill(0xee) : identityFor(adopted.unit ?? 1),
          firmware: adopted.firmware,
        },
      });
  } catch (error) {
    if (error instanceof ClockRefusal) outcome = `refused: ${error.message}`;
    else if (error instanceof ClockStopped) outcome = `stopped: ${error.message}`;
    else if (error instanceof RailError) outcome = `rail: ${error.message}`;
    else throw error;
  }

  return {
    outcome,
    ...(result === undefined ? {} : { result }),
    calls,
    lines,
    clock,
  };

}

async function main(): Promise<void> {

  const asked = refuseTheCable();
  const chunks: Buffer[] = [];

  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);

  const scenario = JSON.parse(Buffer.concat(chunks).toString('utf8')) as ClockScenario;
  const run = await runClock(scenario);

  failIfTheCableWasAsked(asked);
  process.stdout.write(JSON.stringify(run));

}

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exit(1);
  });
}
