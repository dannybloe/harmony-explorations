/**
 * **Clearing every delay a Harmony 600, 650, 665 or 700 saved for itself**, the reset's step before its configuration.
 * These remotes keep a settings store beside the configuration, and a delay changed with Help held is saved there under
 * the device's key and read back at every start over the configuration's own value. A configuration written over it does not clear it:
 * the reset's empty document names no device, and the next devices added take the keys from 1 again, so a delay saved
 * for an old device would be applied to a new one. So a reset empties every slot, and the configuration's values hold
 * again. `reference/architectures/harmony-600-650-700/memory.md` holds the store.
 *
 * **What the remote is sent** is what the bench's single slot clear sends, four `0x14 0xB3` writes a slot, each setting
 * of the slot to `0xFF`, in the order the firmware's own purge wrote them, through `HarmonyRemote.writeSettings` behind
 * `assertSettingsWriteAllowed`, which needs `HARMONY_ENABLE_WRITES=1` with `HARMONY_SETTINGS_WRITE=1` and judges the
 * unit, the build, the settings and the store on what it reads off the remote. Nothing here asserts less. What is
 * added is what a whole clear needs around it:
 *
 * * **every slot found and the whole plan judged before anything is sent**: the build's own tables, the slots its
 *   write may name, and the store's room for every record the clear appends, `predictStoreAfter`; a store without
 *   room is refused whole, since the firmware then copies the store and erases, which nothing here models;
 * * **the store as found handed to `keepBackup` first**, awaited, on a commit;
 * * **the writes sent two slots at a time**, the most the rail takes in one run, and every run's store read back and
 *   compared byte for byte with the prediction, so a remote that did anything else stops the clear there;
 * * a dry run unless `commit` is given, and a journal, `line`, which is required.
 *
 * **The other models keep nothing to clear.** The Harmony One keeps no setting outside its configuration, and a
 * Harmony Touch's settings are one of the documents a sync writes. The Harmony 300 and 350 keep a settings store that
 * nothing a person does writes, `reference/architectures/harmony-300-350/memory.md`, so they have no saved delay to clear.
 *
 * **Which remotes**: two doors, as the configuration write and the clock have. A bench unit of
 * `SAVED_DELAYS_CLEAR_UNITS`, the bench's Harmony 600, 650, 665 and 700, by its record's name and the identity block
 * the record holds; or a person's own remote of a model of `SAVED_DELAYS_CLEAR_MODELS`, by its adoption record,
 * `AdoptedSavedDelaysClear`, its identity checked against the identity block read off the remote in the same way and
 * the build its record states held to the builds whose settings write is read before anything is opened.
 *
 * @privateRemarks
 * The store's append, the purge's order and the slots are `reference/architectures/harmony-600-650-700/memory.md`,
 * "The settings store". A reset clears the saved settings, so the remote runs on the configuration's delays.
 */
import {
  architectureFromVersion,
  delaySlots,
  delayTablesOf,
  latestSettings,
  readVersion,
  type DelaySlot,
  type DelayTables,
} from '@freeharmony-sdk/usb';
import { clearSlotWrites, predictStoreAfter, type SettingWrite } from '@freeharmony-sdk/usb/internal';
import { identifiesAUnit } from '@freeharmony-sdk/usb';
import {
  SETTINGS_WRITE_READ_ON,
  SETTINGS_WRITE_SLOTS,
  assertUnitIsPermitted,
} from '@freeharmony-sdk/usb/rails';

import type { AdoptedUnit } from './writeconfig.ts';

/**
 * **The units a clear may be pointed at**, by their records' names, a Harmony 600, 650, 665 and 700, whose builds'
 * settings write is read. The rail compares the remote's identity block with the record for the label.
 *
 * @privateRemarks
 * The bench's four units of this platform; the settings write's permissions are their own, `CLAUDE.md`.
 */
export const SAVED_DELAYS_CLEAR_UNITS = ['h600', 'h650', 'h665', 'h700'] as const;

export type SavedDelaysClearUnitLabel = (typeof SAVED_DELAYS_CLEAR_UNITS)[number];

/**
 * **The models whose saved delays are cleared on a person's own remote, through its adoption record**, the second door
 * beside `SAVED_DELAYS_CLEAR_UNITS`: `AdoptedSavedDelaysClear`. The four models a clear has run on a bench unit of, or
 * whose build's settings write is read as the same path; which builds is the rail's, `SETTINGS_WRITE_READ_ON`.
 */
export const SAVED_DELAYS_CLEAR_MODELS = ['Harmony 600', 'Harmony 650', 'Harmony 665', 'Harmony 700'] as const;

/** A model whose saved delays are cleared through its adoption record, one of `SAVED_DELAYS_CLEAR_MODELS`. */
export type SavedDelaysClearModelName = (typeof SAVED_DELAYS_CLEAR_MODELS)[number];

/** The only platform with a settings store, the Harmony 600, 650, 665 and 700's. */
const ARCHITECTURE = 14;

/** The most records the rail takes in one run, two slots' worth. */
const WRITES_A_RUN = 8;

/** What a clear needs of a remote: the reads that judge it and the settings write. */
export interface DelaysClearer {
  /** The version block, as `HarmonyRemote.getVersion` gives it. */
  getVersion(): Promise<Uint8Array>;
  /** The identity block, as `HarmonyRemote.readUnitIdentity` gives it. */
  readUnitIdentity(): Promise<Uint8Array>;
  /** The settings store's two blocks, as `HarmonyRemote.readSettingsStore` gives them. */
  readSettingsStore(): Promise<Uint8Array>;
  /** `HarmonyRemote.writeSettings`, behind `assertSettingsWriteAllowed`. */
  writeSettings(
    p: { readonly permittedUnit: Uint8Array },
    writes: readonly SettingWrite[],
  ): Promise<{
    readonly before: Uint8Array;
    readonly after: Uint8Array;
    readonly replies: readonly Uint8Array[];
    readonly error?: string;
  }>;
  close(): Promise<void>;
}

/** What a clear is asked to do, and with what. */
export interface SavedDelaysClear {
  /** Which unit, by its record's name; any other is refused before anything is opened. */
  readonly unit: string;
  /** The unit's identity block as its record holds it, which the rail compares the remote's with. */
  readonly permittedUnit: Uint8Array;
  /** Opens the remote. */
  readonly open: () => Promise<DelaysClearer>;
  /**
   * Keeps the store as it was found, and resolves once it is kept. Called on a commit with something to clear, and
   * awaited before the first write; a rejection stops the clear with nothing sent.
   */
  readonly keepBackup?: (store: Uint8Array) => Promise<void>;
  /** The journal: every line the clear reports, in order. */
  readonly line: (text: string) => void;
  /** Send the writes. Absent or false, the clear reads the remote, says what it would send and stops. */
  readonly commit?: boolean;
}

/**
 * **What a clear of a person's own remote is given**: what a bench unit's is given but the unit and its record, and the
 * adoption record's unit in their place. The model has to be one of `SAVED_DELAYS_CLEAR_MODELS`, the build the record
 * states one whose settings write is read, and the record's identity one that tells a unit apart, each refused before
 * anything is opened; on the cable the remote is judged as a bench unit is, its identity block against the record's.
 */
export interface AdoptedSavedDelaysClear extends Omit<SavedDelaysClear, 'unit' | 'permittedUnit'> {
  readonly adopted: AdoptedUnit;
}

/** What a clear did. */
export interface SavedDelaysCleared {
  /**
   * `nothing saved`, the store held no delay; `dry run`, nothing sent; `cleared`, every slot found is empty, on the
   * store's bytes as read back.
   */
  readonly outcome: 'nothing saved' | 'dry run' | 'cleared';
  /** The slots that held a delay when the store was read. */
  readonly found: readonly DelaySlot[];
}

/** A clear that stops before sending anything, with the reason in its message. */
export class SavedDelaysClearRefusal extends Error {}

/** A clear that stopped part way, the remote's store not what was predicted, with what landed in its message. */
export class SavedDelaysClearStopped extends Error {}

/** A slot as the journal says it. */
function slotText(slot: DelaySlot): string {
  return `${slot.table} slot ${slot.slot}, key ${slot.key}, ${slot.value / 10} s`;
}

/** The build's tables, refused as the clear's own refusal for a build nobody read. */
function tablesOf(firmware: string): DelayTables {

  try {
    return delayTablesOf(ARCHITECTURE, firmware);
  } catch (error) {
    throw new SavedDelaysClearRefusal((error as Error).message);
  }

}

/** Every slot found, refused unless the build's settings write is read and may name it. */
function assertClearable(firmware: string, found: readonly DelaySlot[]): void {

  const builds = SETTINGS_WRITE_READ_ON[ARCHITECTURE] ?? [];

  if (!builds.includes(firmware)) {
    throw new SavedDelaysClearRefusal(
      `the remote runs firmware ${firmware}, and the settings write is read on ${builds.join(', ')} only`,
    );
  }

  const slots = SETTINGS_WRITE_SLOTS[ARCHITECTURE]?.[firmware] ?? 0;
  const beyond = found.find((slot) => slot.slot >= slots);

  if (beyond !== undefined) {
    throw new SavedDelaysClearRefusal(
      `${slotText(beyond)} is past the ${slots} slots a write may name on firmware ${firmware}`,
    );
  }

}

/** The remote a clear is for, as far as it is known before anything is opened. */
interface Target {
  /** What it is called in a line: the bench unit's label, or the adopted model. */
  readonly name: string;
  /** The identity the remote on the cable has to match. */
  readonly permittedUnit: Uint8Array;
}

/** The cast names what `includes` just established, which the compiler does not carry over to the string. */
function modelOf(name: string): SavedDelaysClearModelName | undefined {
  return (SAVED_DELAYS_CLEAR_MODELS as readonly string[]).includes(name) ? name as SavedDelaysClearModelName : undefined;
}

/**
 * The remote a clear is for, after every check that needs no remote, each refused with `SavedDelaysClearRefusal`: a
 * bench label not on the list; for an adoption record, a model not on the list, a build whose settings write nobody
 * read, and an identity that tells no unit apart, which would match every remote of the model.
 */
function targetOf(request: SavedDelaysClear | AdoptedSavedDelaysClear): Target {

  if (!('adopted' in request)) {

    const { unit, permittedUnit } = request;

    if (!(SAVED_DELAYS_CLEAR_UNITS as readonly string[]).includes(unit)) {
      throw new SavedDelaysClearRefusal(
        `${unit} is not a unit whose saved delays may be cleared; the list is ${SAVED_DELAYS_CLEAR_UNITS.join(', ')}`,
      );
    }

    return { name: unit, permittedUnit };

  }

  const { adopted } = request;
  const model = modelOf(adopted.model);

  if (model === undefined) {
    throw new SavedDelaysClearRefusal(`a ${adopted.model} is not a model whose saved delays this clears: those are `
      + `${SAVED_DELAYS_CLEAR_MODELS.join(', ')}`);
  }

  const builds = SETTINGS_WRITE_READ_ON[ARCHITECTURE] ?? [];

  if (!builds.includes(adopted.firmware)) {
    throw new SavedDelaysClearRefusal(`the record says the ${model} runs firmware ${adopted.firmware}, and the `
      + `settings write is read on ${builds.join(', ')} only`);
  }

  if (!identifiesAUnit(adopted.identity)) {
    throw new SavedDelaysClearRefusal('the record\'s unit identity carries no per unit value, so nothing can say '
      + 'whether the remote on the cable is that unit');
  }

  return {
    name: `the adopted ${model}`,
    permittedUnit: adopted.identity,
  };

}

/** `items` in runs of at most `size`. */
function runsOf<T>(items: readonly T[], size: number): T[][] {

  const runs: T[][] = [];

  for (let at = 0; at < items.length; at += size) runs.push(items.slice(at, at + size));

  return runs;

}

/**
 * **Empty every slot of the remote's saved delays.** Read first, the same in a dry run and a commit: the remote's
 * version, which has to be this platform's on a build whose settings write is read; its identity block, against the
 * record; the store, and in it every slot that holds a delay; and the whole plan against the store's room. Then, on a
 * commit: the store handed to `keepBackup`, the writes sent two slots at a time, each run's store read back and
 * compared with the prediction, and the store read again at the end, which must hold no delay.
 *
 * A person's own remote goes through its adoption record, `AdoptedSavedDelaysClear`, judged on the cable as a bench
 * unit is. Refused with `SavedDelaysClearRefusal` before anything is sent; a rail's refusal comes as the `RailError` it throws,
 * before its run is sent; a store read back otherwise than predicted stops the clear with `SavedDelaysClearStopped`.
 */
export async function clearSavedDelays(
  request: SavedDelaysClear | AdoptedSavedDelaysClear,
): Promise<SavedDelaysCleared> {

  const {
    open,
    keepBackup,
    line,
    commit = false,
  } = request;

  const target = targetOf(request);
  const { permittedUnit } = target;

  if (commit && keepBackup === undefined) {
    throw new SavedDelaysClearRefusal('a commit needs keepBackup, so the store is kept first');
  }

  const remote = await open();

  try {

    const versionBlock = await remote.getVersion();
    const version = readVersion(versionBlock);

    line(`remote: firmware ${version.firmware}, architecture ${version.architecture}, skin ${version.skin}`);

    if (architectureFromVersion(versionBlock) !== ARCHITECTURE) {
      throw new SavedDelaysClearRefusal(
        `the remote reports architecture ${version.architecture}, which keeps no saved delays; only the Harmony 600, `
          + '650, 665 and 700 do',
      );
    }

    const tables = tablesOf(version.firmware);
    const identityBlock = await remote.readUnitIdentity();

    try {
      assertUnitIsPermitted({ identityBlock, permittedUnit });
    } catch (error) {
      throw new SavedDelaysClearRefusal((error as Error).message);
    }

    line(`unit: the remote is ${target.name}, by its identity block`);

    const store = await remote.readSettingsStore();
    const found = delaySlots(latestSettings(store), tables);

    for (const slot of found) line(`saved: ${slotText(slot)}`);

    if (found.length === 0) {
      line('saved: no delay; nothing to clear');

      return {
        outcome: 'nothing saved',
        found,
      };
    }

    assertClearable(version.firmware, found);

    const runs = runsOf(
      found.flatMap((slot) => clearSlotWrites(tables, slot.table, slot.slot)),
      WRITES_A_RUN,
    );

    // The whole plan against the store as read, so a clear that would fill the block is refused before its first run.
    let plan;

    try {
      plan = predictStoreAfter(store, runs.flat());
    } catch (error) {
      throw new SavedDelaysClearRefusal(`the store has no room to clear every slot: ${(error as Error).message}`);
    }

    line(`plan: ${plan.appended} records in ${runs.length} runs, ${plan.freeBefore} free in the store`);

    if (!commit) {
      line('dry run: nothing was sent that changes the remote');

      return {
        outcome: 'dry run',
        found,
      };
    }

    try {
      await keepBackup!(store);
    } catch (error) {
      throw new SavedDelaysClearRefusal(`the backup could not be kept: ${(error as Error).message}`);
    }

    line('backup: kept');

    for (const [index, writes] of runs.entries()) {

      const result = await remote.writeSettings({ permittedUnit }, writes);
      const expected = predictStoreAfter(result.before, writes).after;
      const differing = expected.findIndex((byte, i) => byte !== result.after[i]);

      if (result.error !== undefined || differing !== -1) {
        throw new SavedDelaysClearStopped(
          `run ${index + 1} of ${runs.length} stopped after ${result.replies.length} of ${writes.length} writes: `
            + (result.error ?? `the store read back differs from the prediction at byte ${differing}`),
        );
      }

      line(`cleared: run ${index + 1} of ${runs.length}, ${writes.length} writes, read back as predicted`);

    }

    const left = delaySlots(latestSettings(await remote.readSettingsStore()), tables);

    if (left.length !== 0) {
      throw new SavedDelaysClearStopped(`the store still holds ${left.map(slotText).join('; ')}`);
    }

    line('cleared: the store holds no delay');

    return {
      outcome: 'cleared',
      found,
    };

  } finally {
    await remote.close().catch(() => undefined);
  }

}
