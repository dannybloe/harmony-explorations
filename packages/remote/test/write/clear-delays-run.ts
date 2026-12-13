/**
 * One run of `clearSavedDelays` against a pretend Harmony 600, 650, 665 or 700, for `clear-delays.test.ts`.
 *
 * **The pretend remote** stands where `HarmonyRemote` stands, with the methods the clear calls, over a settings store
 * of two blocks, and keeps every call in order. **The rail is real**: its `writeSettings` asserts
 * `assertSettingsWriteAllowed` on what it holds, as `HarmonyRemote`'s does on what the remote reports, and then
 * appends as the firmware does, `predictStoreAfter`, unless the scenario has it misbehave.
 *
 * **Started as a process of its own** with the two settings flags, `SETTINGS_FLAGS`, since the rail reads them once,
 * when `rails.ts` loads; a test that needs them shut calls `runClear` in its own process. A scenario goes in as JSON on
 * standard input and the run comes back as JSON. **Nothing here can reach a device**: `node-hid` is refused before
 * anything runs, and the only remote the clear is handed is the pretend one.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
import { delaySlots, delayTablesOf, latestSettings } from '@freeharmony-sdk/usb';
import {
  ACTIVE_BLOCK_HEADER,
  STORE_BLOCK_BYTES,
  encodeVersionBlock,
  predictStoreAfter,
  type SettingWrite,
} from '@freeharmony-sdk/usb/internal';
import { RailError, assertSettingsWriteAllowed } from '@freeharmony-sdk/usb/rails';

import {
  SavedDelaysClearRefusal,
  SavedDelaysClearStopped,
  clearSavedDelays,
  type DelaysClearer,
  type SavedDelaysCleared,
} from '../../src/write.ts';
import { identityFor } from './fake-classic-remote.ts';
import { failIfTheCableWasAsked, refuseTheCable } from './no-hardware.ts';

/** One saved delay the pretend store starts with. */
export interface SavedDelay {
  readonly table: 'power on' | 'inter device';
  readonly slot: number;
  readonly key: number;
  /** In tenths of a second. */
  readonly value: number;
}

/** A person's own remote as its adoption record states it, for the door beside the bench list. */
export interface AdoptedScenario {
  readonly model: string;
  /** The firmware build the record states, `2.8` and the like. */
  readonly firmware: string;
  /** The record's unit by seed, 1 when absent, the unit `onCable` puts there by default; 0 is an identity of filler. */
  readonly unit?: number;
}

/** What a test asks for. Every field absent is the plain case: a 700 on 2.8 holding nothing, a commit. */
export interface ClearScenario {
  /** The firmware it runs, as two nibbles; `0x28` when absent. */
  readonly firmware?: number;
  /** The architecture its version block states; 14 when absent. */
  readonly architecture?: number;
  /** The delays its store holds. */
  readonly saved?: readonly SavedDelay[];
  /** Records of setting `0x80` written before the delays, to fill the block; one when absent. */
  readonly filler?: number;
  /** Which unit is on the cable, by seed; 1, the recorded one, when absent. */
  readonly onCable?: number;
  /** The unit's label the clear is given; `h700` when absent. Ignored where `adopted` is given. */
  readonly unit?: string;
  /** Cleared through an adoption record instead of a bench label. */
  readonly adopted?: AdoptedScenario;
  readonly commit?: boolean;
  readonly noKeeper?: boolean;
  readonly keeperFails?: boolean;
  /** The remote appends its second run's last record with another value than it was sent. */
  readonly misbehaves?: boolean;
}

/** What a run did, as JSON carries it. */
export interface ClearRun {
  /** `done`, or `refused: `, `stopped: ` or `rail: ` and the message. */
  readonly outcome: string;
  readonly result?: SavedDelaysCleared;
  /** Every call the pretend remote saw, and the keeper's, in order. */
  readonly calls: readonly string[];
  readonly lines: readonly string[];
  /** Whether the keeper was handed the store as it stood before the clear. */
  readonly keptAsFound?: boolean;
  /** The delays the store holds at the end, by the store's bytes. */
  readonly left: readonly SavedDelay[];
}

/** A store of two blocks holding `filler` records of setting `0x80` and then `saved`, block 1 erased. */
export function storeOf(
  saved: readonly SavedDelay[],
  tablesFirmware: string,
  filler: number,
): Uint8Array {

  const store = new Uint8Array(2 * STORE_BLOCK_BYTES).fill(0xff);
  const tables = delayTablesOf(14, tablesFirmware);
  let at = 4;

  store.set(ACTIVE_BLOCK_HEADER, 0);

  const append = (setting: number, value: number): void => {
    store[at] = setting;
    store[at + 1] = value;
    at += 2;
  };

  for (let i = 0; i < filler; i += 1) append(0x80, 0x01);

  for (const one of saved) {

    const first = (one.table === 'power on' ? tables.powerOn : tables.interDevice) + 4 * one.slot;

    append(first, one.key >> 8);
    append(first + 1, one.key & 0xff);
    append(first + 2, one.value >> 8);
    append(first + 3, one.value & 0xff);

  }

  return store;

}

/** Run one scenario in this process, whatever its flags. */
export async function runClear(scenario: ClearScenario): Promise<ClearRun> {

  const firmware = scenario.firmware ?? 0x28;
  const build = `${firmware >> 4}.${firmware & 0x0f}`;
  const architecture = scenario.architecture ?? 14;
  const identity = identityFor(scenario.onCable ?? 1);
  // A build whose tables nobody read is given the 2.8 tables' shape, so the store still holds something to find.
  const tablesBuild = build === '0.2' ? '0.2' : '2.8';
  let store = storeOf(scenario.saved ?? [], tablesBuild, scenario.filler ?? 1);
  const before = store.slice();
  const calls: string[] = [];
  const lines: string[] = [];
  let runs = 0;
  let keptAsFound: boolean | undefined;

  const remote: DelaysClearer = {
    async getVersion() {
      calls.push('getVersion');

      return encodeVersionBlock({
        firmware,
        flash: [0x15, 0x1c],
        architecture,
        softwareType: 0,
        skin: 66,
      });
    },
    async readUnitIdentity() {
      calls.push('readUnitIdentity');
      return identity;
    },
    async readSettingsStore() {
      calls.push('readSettingsStore');
      return store.slice();
    },
    async writeSettings(p, writes: readonly SettingWrite[]) {

      assertSettingsWriteAllowed(
        {
          architecture,
          identityBlock: identity,
          permittedUnit: p.permittedUnit,
        },
        {
          firmware: build,
          store,
        },
        writes,
      );

      calls.push(`writeSettings ${writes.length}`);
      runs += 1;

      const was = store.slice();
      const sent = scenario.misbehaves && runs === 2
        ? writes.map((one, i) => (i === writes.length - 1 ? { ...one, value: 0x00 } : one))
        : writes;

      store = predictStoreAfter(store, sent).after;

      return {
        before: was,
        after: store.slice(),
        replies: writes.map(() => new Uint8Array(7)),
      };

    },
    async close() {
      calls.push('close');
    },
  };

  const keepBackup = async (kept: Uint8Array): Promise<void> => {

    calls.push('keepBackup');

    if (scenario.keeperFails) throw new Error('the disk is full');

    keptAsFound = kept.length === before.length && kept.every((byte, i) => byte === before[i]);

  };

  let outcome = 'done';
  let result: SavedDelaysCleared | undefined;

  try {
    const common = {
      open: async () => {
        calls.push('open');
        return remote;
      },
      ...(scenario.noKeeper ? {} : { keepBackup }),
      line: (text: string) => lines.push(text),
      commit: scenario.commit ?? true,
    };
    const { adopted } = scenario;

    result = adopted === undefined
      ? await clearSavedDelays({
        ...common,
        unit: scenario.unit ?? 'h700',
        permittedUnit: identityFor(1),
      })
      : await clearSavedDelays({
        ...common,
        adopted: {
          model: adopted.model,
          identity: adopted.unit === 0 ? new Uint8Array(identity.length).fill(0xee) : identityFor(adopted.unit ?? 1),
          firmware: adopted.firmware,
        },
      });
  } catch (error) {
    if (error instanceof SavedDelaysClearRefusal) outcome = `refused: ${error.message}`;
    else if (error instanceof SavedDelaysClearStopped) outcome = `stopped: ${error.message}`;
    else if (error instanceof RailError) outcome = `rail: ${error.message}`;
    else throw error;
  }

  const left = delaySlots(latestSettings(store), delayTablesOf(14, tablesBuild)).map((slot) => ({
    table: slot.table,
    slot: slot.slot,
    key: slot.key,
    value: slot.value,
  }));

  return {
    outcome,
    ...(result === undefined ? {} : { result }),
    calls,
    lines,
    ...(keptAsFound === undefined ? {} : { keptAsFound }),
    left,
  };

}

async function main(): Promise<void> {

  const asked = refuseTheCable();
  const chunks: Buffer[] = [];

  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);

  const scenario = JSON.parse(Buffer.concat(chunks).toString('utf8')) as ClearScenario;
  const run = await runClear(scenario);

  failIfTheCableWasAsked(asked);
  process.stdout.write(JSON.stringify(run));

}

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exit(1);
  });
}
