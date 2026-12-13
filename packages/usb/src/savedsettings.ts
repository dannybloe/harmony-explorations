/**
 * **What a Harmony 600, 650, 665 or 700 saved of its own settings**, read off its settings store: every delay a person
 * changed on the remote with Help held, per device by the key its configuration gave it; whether the remote checks its
 * configuration's checksum at start; every other setting the store holds; and how full the store is. Read only: the
 * reader this takes has no write method, and the store comes off the remote in one read of internal memory,
 * `HarmonyRemote.readSettingsStore`.
 *
 * **Why off the remote and not off its configuration.** A delay saved on the remote is copied over the configuration's
 * own at every start, so the configuration says what a device's delay would be and only the store says what the remote
 * uses, `reference/architectures/harmony-600-650-700/memory.md`, "The settings store". The Harmony One keeps its own
 * settings in data memory instead, `readOneLiveSettings` on `@freeharmony-sdk/remote`.
 *
 * **Which remotes**: any remote of this platform on a build whose delay tables were read, `DELAY_TABLES`, since a slot
 * read in another build's shape is another slot. **A person's own remote is read through its adoption record**: given
 * the record's unit identity, `SavedSettingsOptions.identity`, the remote's identity block has to match it before the
 * store is read, so an application that keeps several remotes apart reads the one it means. A remote in safe mode is
 * refused, since safe mode is a program of its own whose answer to the read nobody checked.
 */
import { identifiesAUnit, sameUnit } from './identity.ts';
import { SOFTWARE_TYPE_SAFE_MODE, architectureFromVersion, readVersion } from './protocol.ts';
import {
  STORE_BLOCK_BYTES,
  SETTING_0X80,
  delaySlots,
  delayTablesOf,
  latestSettings,
  type DelaySlot,
  type DelayTables,
} from './settings.ts';

/** What reading the saved settings needs of a remote, and nothing more: no write method is on it. */
export interface SavedSettingsReader {
  /** The version block, as `HarmonyRemote.getVersion` gives it, which also tells the remote its architecture. */
  getVersion(): Promise<Uint8Array>;
  /** The identity block, as `HarmonyRemote.readUnitIdentity` gives it; asked only when an identity is given. */
  readUnitIdentity(): Promise<Uint8Array>;
  /** The settings store's two blocks, as `HarmonyRemote.readSettingsStore` gives them. */
  readSettingsStore(): Promise<Uint8Array>;
}

/** How a read is held to a remote. */
export interface SavedSettingsOptions {
  /**
   * **The unit the read is for**, the identity an adoption record holds, `AdoptionRecord.unit` as bytes. Given, a
   * remote whose identity block does not match it is refused before its store is read; absent, whatever remote of the
   * platform is on the cable is read.
   */
  readonly identity?: Uint8Array;
}

/**
 * **One delay the remote saved**: the device by the key its configuration gave it, which of the two delays, and the
 * value in tenths of a second, the shape the codec's `StoredDelay` takes, with the slot of the store it sits in.
 */
export interface SavedDelay {
  /** The key a device of the configuration saves its delays under, the number the store holds. */
  readonly key: number;
  /** `power on`, the wait after the device is switched on; `inter device`, the wait between its commands. */
  readonly delay: DelaySlot['table'];
  /** The value in tenths of a second. */
  readonly tenths: number;
  /** The slot of its table, from 0. */
  readonly slot: number;
}

/** One setting of the store whose meaning is not read, with the latest value it holds. */
export interface OtherSetting {
  readonly setting: number;
  readonly value: number;
}

/** What a remote saved of its own settings. */
export interface SavedSettings {
  /** The firmware build the remote runs, whose tables the slots were read in. */
  readonly firmware: string;
  /** The skin its version block states, which names the model. */
  readonly skin: number;
  /** Every delay saved, a slot that holds a key, the power on delays' table first; empty where none is saved. */
  readonly delays: readonly SavedDelay[];
  /**
   * **Whether the remote checks its configuration's trailer checksum at start**, bit 0 of setting `0x80`, on the builds
   * whose validator was read to take it from there, `CHECKSUM_GATE_READ_ON`; undefined on the others. A store without
   * the setting asks for the check, since an absent setting reads as erased.
   */
  readonly checksumAtStart: boolean | undefined;
  /** Every other setting the store holds, by its number, with its latest value: neither a delay nor setting `0x80`. */
  readonly others: readonly OtherSetting[];
  /** How many records the store's block in use holds, every value ever saved counted, the superseded ones too. */
  readonly records: number;
  /**
   * How many more records fit before the block is full, at which the firmware copies the store to its other block
   * and erases; a clear of every saved delay appends four records a slot.
   */
  readonly freeRecords: number;
}

/** A read refused before the store was read, with the reason in its message. */
export class SavedSettingsRefusal extends Error {}

/** The only platform with a settings store, the Harmony 600, 650, 665 and 700's. */
const ARCHITECTURE = 14;

/**
 * **The builds whose configuration validator was read to gate the trailer checksum on setting `0x80`'s bit 0**: the
 * 0.2 builds of the Harmony 600 and 650, through `0x744`, and the Harmony 700's 2.8, through `0x3A9`,
 * `reference/architectures/harmony-600-650-700/firmware.md`. The validators of the 650's 0.4 and the 665's 0.5 are
 * not read, so what the bit does there is not said.
 */
export const CHECKSUM_GATE_READ_ON: readonly string[] = ['0.2', '2.8'];

/** The byte an erased record holds, and so what a setting the store never held reads as. */
const ERASED = 0xff;

/** Every setting of the build's two delay tables, whatever their slots hold. */
function delaySettings(tables: DelayTables): Set<number> {

  const span = tables.slots * 4;
  const settings = new Set<number>();

  for (let i = 0; i < span; i += 1) {
    settings.add(tables.powerOn + i);
    settings.add(tables.interDevice + i);
  }

  return settings;

}

/**
 * The records the block in use holds, up to its first free one, and how many are free after it: the block whose
 * header is not erased, as `latestSettings` chooses it, which has already refused a store where that is not one.
 */
function roomOf(store: Uint8Array): { records: number; freeRecords: number } {

  const used = store.subarray(0, 4).some((byte) => byte !== ERASED) ? 0 : STORE_BLOCK_BYTES;
  let free = 4;

  while (free < STORE_BLOCK_BYTES && store[used + free] !== ERASED) free += 2;

  return {
    records: (free - 4) / 2,
    freeRecords: (STORE_BLOCK_BYTES - free) / 2,
  };

}

/**
 * **Read what a Harmony 600, 650, 665 or 700 saved of its own settings.** Its version first, which has to state this
 * platform, the application rather than safe mode, and a build whose delay tables were read; then, where an identity is
 * given, its identity block against it; then the store, read whole and turned into plain fields, `SavedSettings`.
 *
 * Refused with `SavedSettingsRefusal` before the store is read: a remote of another platform, one in safe mode, a build
 * whose tables nobody read, an identity that tells no unit apart and a remote that is not the unit it names; and after
 * it, a store in which neither block or both carry a header, since which one the remote uses cannot then be told.
 */
export async function readSavedSettings(
  reader: SavedSettingsReader,
  options: SavedSettingsOptions = {},
): Promise<SavedSettings> {

  const { identity } = options;

  // Refused before the remote is asked anything: an identity of filler would match every remote of the model.
  if (identity !== undefined && !identifiesAUnit(identity)) {
    throw new SavedSettingsRefusal('the identity given carries no per unit value, so nothing can say whether the '
      + 'remote on the cable is that unit');
  }

  const versionBlock = await reader.getVersion();
  const version = readVersion(versionBlock);

  if (architectureFromVersion(versionBlock) !== ARCHITECTURE) {
    throw new SavedSettingsRefusal(`the remote reports architecture ${version.architecture}, which keeps no settings `
      + 'store; only the Harmony 600, 650, 665 and 700 do');
  }

  if (version.softwareType === SOFTWARE_TYPE_SAFE_MODE) {
    throw new SavedSettingsRefusal(`the remote is in safe mode, firmware ${version.firmware}, whose answer to the `
      + 'read nobody checked');
  }

  let tables: DelayTables;

  try {
    tables = delayTablesOf(ARCHITECTURE, version.firmware);
  } catch (error) {
    throw new SavedSettingsRefusal((error as Error).message);
  }

  if (identity !== undefined && !sameUnit(await reader.readUnitIdentity(), identity)) {
    throw new SavedSettingsRefusal('the remote on the cable is not the unit the read is for: its identity block '
      + 'differs from the one given');
  }

  const store = await reader.readSettingsStore();
  let latest: Map<number, number>;

  try {
    latest = latestSettings(store);
  } catch (error) {
    throw new SavedSettingsRefusal(`the store cannot be read: ${(error as Error).message}`);
  }

  const delays = delaySlots(latest, tables).map((slot) => ({
    key: slot.key,
    delay: slot.table,
    tenths: slot.value,
    slot: slot.slot,
  }));

  const inTables = delaySettings(tables);
  const others = [...latest.entries()]
    .filter(([setting]) => setting !== SETTING_0X80 && !inTables.has(setting))
    .sort(([a], [b]) => a - b)
    .map(([setting, value]) => ({ setting, value }));

  // An absent setting reads as erased, whose bit 0 is set, which is what the firmware's lookup answers for it.
  const gate = latest.get(SETTING_0X80) ?? ERASED;
  const checksumAtStart = CHECKSUM_GATE_READ_ON.includes(version.firmware) ? (gate & 1) === 1 : undefined;

  return {
    firmware: version.firmware,
    skin: version.skin,
    delays,
    checksumAtStart,
    others,
    ...roomOf(store),
  };

}
