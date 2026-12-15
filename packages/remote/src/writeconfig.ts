/**
 * Put a configuration onto a permitted remote of the compiled families, and verify it came back: the
 * library half of `bin/write-config.ts`.
 *
 * **Why this is a function now and not only a script.** The measure is an application that writes
 * a remote through the library and never through a script, and the write's whole sequence once lived
 * in the script's `main`: the stamp, the checks the remote does not make, the unit check, the compare of every
 * block before any erase, the cache drop, the blocks, the read back and the restart. An application that
 * wanted to write would have had to copy that, and two copies of a write sequence are two copies until one of
 * them moves. So the body moved here as it stood, every check in the order it had, and the script keeps what
 * is the bench's: its command line, the lab's names for the units and their region reads, the files, the
 * journal file and the signal handler.
 *
 * **The sequence, in the order the bytes reach the cable**, which is the script's and is argued in the script's
 * header and at each step below:
 *
 * 1. Before anything is opened: the stamp (`stampForWrite`, or the file's own with `as-is`, or the stamp a
 *    stopped run saved), the trailer checksum recomputed, `assertQueueFits`, `assertStateTableConsistent`, the
 *    deepest action list, and the configuration against the length of the region read.
 * 2. `open`, which is the caller's: the script enumerates and opens the one remote attached.
 * 3. The leftovers drained, the version read; the unit chosen among `units` by the architecture the remote
 *    states and the region read named; the firmware build against the model's, on a commit; `--no-invalidate`
 *    refused where the drop is required; the unit's record, then its identity block read and
 *    `assertUnitIsPermitted`; the configuration's log area against the model's, where the model holds one; then,
 *    where the caller asks, the delays the remote saved and its battery, both reads.
 * 4. The compatibility gate's account, the blocks that differ, each block bounded, every block read and
 *    compared before any erase, and on a Harmony 885 the staged install status read.
 * 5. On a commit: `assertFirstWriteAllowed`, the stamped file handed to `saveStamped`, then the drop alone,
 *    the restart alone, or the drop, `writeBlock` per block, the whole configuration read back, the status read
 *    again on an 885 and the restart.
 *
 * **What a caller hands in is what it has**: the units it may write with the model of each and the names of
 * its region reads, the region read itself, the configuration's bytes, where its unit records are, how to open
 * the remote, and an options object for what the script's flags say. What the remote is, its architecture, its
 * firmware and its identity, is read off it here, never taken from the caller, which is the rule
 * `rehearse-block.ts` set: an argument would let an operator point one unit's allow list at another. What a
 * model's write end needs, the builds its drop and restart were read in, whether the drop is required and where
 * an install status sits, is `CONFIG_WRITE_MODELS` in this file, a fact about the model and not a caller's
 * answer, "a rail that asks a caller a question is a rail the caller answers", `CLAUDE.md`.
 *
 * **The rails did not move.** Every rail is called here on the inputs and in the place the script called it,
 * relative to what reaches the cable, and every command is still sent through `HarmonyRemote`, whose methods
 * each assert their own rail, over the guarded transport `openHarmony` returns. The flags are read inside the
 * rails, `assertFirstWriteAllowed` among them; nothing here reads one. The read back compare is still
 * `writeBlock` in `@freeharmony-sdk/usb/write`, and the whole configuration read back after it is `readConfig`.
 *
 * **Every line the run prints goes to `say` before the next command is sent**, the script's journal: a line
 * reaches the caller before the next one is composed, so a run that is killed has already handed over its
 * account of what reached the flash. The lines are the script's, word for word, and some name its
 * flags (`--commit`, `--no-invalidate`, `--drop-only`); an option here carries the flag's meaning under the
 * flag's name, so the account reads the same whichever caller ran it, and `stoppedAfterErase` in `stamp.ts`
 * reads a journal by two of these lines.
 *
 * **Three doors, one sequence.** A unit of the library's list by its label, `ConfigWrite`; a user's own remote by its
 * adoption record, `AdoptedConfigWrite`; and any remote of a model a document is built for, with no record of it,
 * `UnrecordedConfigWrite`, which says what it reads in place of a record and what it checks in place of the unit.
 *
 * **A refusal is a `ConfigWriteRefusal`**, before the remote is opened and after, so a caller can tell a
 * refusal of ours from a fault: the script prints it as it printed its own, `failureLine` in
 * `@freeharmony-sdk/usb/write`, which says nothing more unless the run was past an erase.
 */
import {
  HarmonyRemote,
  architectureFromVersion,
  compareIntendedVersion,
  delaySlots,
  delayTablesOf,
  identifiesAUnit,
  readVersion,
  unitIdentityFromText,
  unitIdentityText,
  type DelaySlot,
  type DelayTables,
  type StatedVersion,
  type VersionReading,
} from '@freeharmony-sdk/usb';
import { ERASE_BLOCK_SIZE, WRITABLE_CEILING } from '@freeharmony-sdk/usb/rails';
import {
  CONFIG_REGION_BASE,
  MAX_TRANSFER,
  NOMINAL_FLASH_SIZE,
  assertFirstWriteAllowed,
  assertUnitIsPermitted,
  blocksDiffering,
  firstDifference,
  neighbourBlocks,
  reportCount,
  transfersFor,
  writeBlock,
  type WritePermission,
} from '@freeharmony-sdk/usb/write';
import { readFlashWindow } from '@freeharmony-sdk/usb/readwindow';
import { DELAY_TABLES } from '@freeharmony-sdk/usb/internal';
import { HARDWARE_FEATURE_BATTERY, SOFTWARE_TYPE_SAFE_MODE } from '@freeharmony-sdk/usb/protocol';
import {
  QueueError,
  StateTableError,
  assertQueueFits,
  assertStateTableConsistent,
  capabilitiesOf,
  parse,
} from '@freeharmony-sdk/config/node';
import {
  ACTION_QUEUE_INSTRUCTIONS,
  CLOCK_RECORD_LENGTH,
  CLOCK_RECORD_SLOT,
  TRAILER_CHECKSUM_OFFSET,
  clockRecord,
  logArea,
  ourRecordExtent,
  trailerChecksum,
  worstQueueRun,
  type Container,
} from '@freeharmony-sdk/config/internal';

import { HEADER_PROBE, parseHeader, profileFor, readConfig } from './read.ts';
import { StampError, stampForWrite } from './stamp.ts';
import { batteryCutOffOf } from './battery.ts';
import {
  ONE_ARCHITECTURE,
  ONE_LIVE_ADDRESSES,
  readOneLiveSettings,
  type OneLiveSettings,
} from './livesettings.ts';

/**
 * A refusal of the write, before anything was sent or at any point after, as opposed to a fault. The words that
 * say which refusal it was are constants on the class, so a caller tells them apart without matching on prose.
 *
 * @privateRemarks
 * **Two of its texts end in a step only a person at a bench can take**, and the library names no step of that
 * kind, since its caller may be an application whose user cannot take it. So the words that say which refusal it
 * was are kept here as constants, and a script that has such a person in front of it adds its own instruction
 * where a message carries one, rather than matching on prose that could be reworded under it.
 */
export class ConfigWriteRefusal extends Error {
  /** In the refusal of a commit on a firmware build whose cache drop and restart have not been read. */
  static readonly BUILD_NOT_READ = 'so a write to a remote on this build is not built yet';
  /** In the refusal of a backup that differs from what the remote holds, found before anything was erased. */
  static readonly BACKUP_NOT_CURRENT = "the backup is not this unit's current content";
  /** In the refusal of a block to be written that the backup does not reach, found before anything was erased. */
  static readonly BACKUP_TOO_SHORT = 'runs past the end of the backup it was given';
}

/**
 * The refusal of a run that was asked to stop, `ConfigWrite.stop`: thrown at the one point a stop is honoured,
 * after every read and before the first command that changes the remote, so it always means nothing was written.
 * A refusal like any other for a caller that does not ask which.
 */
export class ConfigWriteStopped extends ConfigWriteRefusal {}

/**
 * Where a run is, for a caller that shows it, `ConfigWrite.onStep`: the unit recognised, each block read and
 * compared before anything is erased, each block written and read back, the whole configuration read back, the
 * whole read back found equal, and the restart. `writing` with `done` 0 is the moment before the first command that
 * changes the remote.
 *
 * **`verified` is its own step** because what a failure after it means differs from one before it: before it the
 * remote may hold a configuration that does not read back as written, and after it the configuration is whole and
 * only the restart is owed. Between `verified` and `restarting` sits the check that can withhold the restart, the
 * staged install status on a Harmony 885, so a caller told of both can say a restart was withheld rather than that a
 * read back failed.
 */
export type ConfigWriteStep =
  | { readonly step: 'identified'; readonly unit: string }
  // Every read before the first erase: the compare, and on the fast path through an adoption record that was asked to
  // write a remote that differs, the blocks the write lands in read as the remote holds them,
  // `AdoptedConfigWrite.whenTheRemoteDiffers`; and with no record and a record asked for, the whole region, `UnrecordedConfigWrite`.
  | { readonly step: 'comparing'; readonly done: number; readonly total: number }
  | { readonly step: 'writing'; readonly done: number; readonly total: number }
  | { readonly step: 'verifying' }
  | { readonly step: 'verified' }
  | { readonly step: 'restarting' };

/**
 * What a model's write end needs, which is the firmware's and not the caller's to say.
 *
 * @privateRemarks
 * Moved here from `write-config.ts`'s table of units, where each fact sat on every unit of its model, by
 * 7.3.10: the facts are about the model's firmware, and a unit inherits them by naming its model.
 */
export interface ConfigWriteModel {
  /** The architecture every unit of this model reports, which the remote's own version block is checked against. */
  readonly architecture: number;
  /**
   * The firmware builds, as the remote reports them, whose cache drop and restart commands are known. A remote
   * reporting any other build is refused a commit, because both commands are the firmware's and not the format's.
   * Empty for a model none of whose builds is known yet. **The version string is not a build**: the 600 and the 650
   * both report 0.2 and differ.
   *
   * @privateRemarks
   * In whose own image the cache drop and the restart this sends were read before either was sent: the 650's were
   * read on its build 0.2 and sent once each before a write depended on them, and the Harmony 700's 2.8 was read
   * against that build. Empty for a model whose build nobody has read yet. **The version string is not a build**:
   * the 600 and the 650 both report 0.2 and differ in 1395 bytes, and 0.2 is listed for both only because every
   * routine involved is identical in the two.
   */
  readonly sequenceReadOn: readonly string[];
  /**
   * Why `invalidate: false` is refused on this model, or undefined where the control is offered.
   *
   * @privateRemarks
   * **The control is the Harmony One's**: there the drop clears a verdict and nothing the write
   * needs. **On the Harmony 880 and 885 the drop is what keeps the remote off the region**: it moves every
   * lookup to the built in configuration until the next start, and the firmware runs from the same flash part,
   * so without it the remote can look up a block between its erase and its write and read it blank,
   * `tests/harmony_880_885/test_harmony_885_write_end.py`. A control that measures that is not one to run on an irreplaceable
   * remote, so it is refused rather than offered.
   */
  readonly dropRequired?: string;
  /**
   * The data memory address of the staged install's status byte, where a restart over USB can install
   * firmware, or undefined where it cannot.
   *
   * @privateRemarks
   * **On the Harmony 880 and 885 the restart this ends with is an install whenever that byte is not 0**,
   * `reference/architectures/harmony-880-885/firmware.md` "What the bootloader does at power on": the byte at
   * `0x100` survives the processor's `RESET` instruction, which is how `E1 02` ends, and the bootloader then
   * erases the application at `0x010000` and copies 64 KiB over it, status 2 from the staging region and 6 from
   * `0x020000`, 4 and 7 resuming them. A host sets it and the application never does, and nothing this
   * workspace can send to arch 8 writes it, so 0 is expected. **It is read anyway, because the cost of being
   * wrong is the application**: before the first erase, so a nonzero value stops the run with nothing written,
   * and again immediately before the restart, which is withheld unless the byte is still 0. Read with
   * `READ_MISC` selector 7, `readRam`, the path `read-ram.ts` read unit A's clock at `0x108` with,
   * `tests/harmony_880_885/test_harmony_885_bench_reads.py`; on the Harmony One and the 600 series the install is a different
   * mechanism and this stays undefined.
   */
  readonly installStatusAt?: number;
  /**
   * The log area every configuration of this model states in base slot 2: its capacity in records, its first byte
   * and one past its last. A configuration stating another is refused once the unit is known, in a dry run too.
   * Undefined where the writer does not hold the slot to a value.
   */
  readonly logArea?: {
    readonly capacity: number;
    readonly start: number;
    readonly limit: number;
  };
  /**
   * **The firmware builds and flash parts on which a write of this model has shown that an erase stays inside its
   * block**: the table of demonstrated pairs the fast path reads, `AdoptedConfigWrite.checks`. On a remote that reports a
   * build and a flash id listed together here, a fast write leaves out the reads that measure each erase and each write,
   * `BlockWrite.shownContained` on `writeBlock`; on any other build, on a listed build with a flash part not listed
   * beside it, and on every write of the full sequence, each erase is measured against both neighbours as it always
   * was. Empty or absent for a model none of whose builds has been written.
   *
   * @privateRemarks
   * **Shown means written with every erase measured**, by `writeBlock`, which reads both neighbouring blocks before an
   * erase and again after it and the block above after the write, and refuses at the first byte that moved: a pair is
   * listed here once whole configurations went onto a unit of the model on that build and that part that way, each
   * erase found inside its block, as the unit's test notes record. In the code and not in a file an application keeps,
   * so a lost or edited file cannot widen it.
   *
   * **The flash part is the fact and the build only a lead**: an erase reaches what the part's sector is, and the
   * firmware asks the part for its id and reports it in the version block, `VersionReading.flash`. A model is not one
   * part: the Harmony 700's 2.8 package names `0x14:0x1C` in its upgrade header and `0x15:0x1C` in its `Data.xml`,
   * `reference/remotes/harmony-700/hardware.md`, and no unit with the first has been written. So each pair carries the id
   * the bench units reported in the journals of the writes that showed it, never one inferred from the model, and a
   * unit whose part is not beside its build here keeps every read. Read only by the fast path, so the full sequence and
   * the Harmony 885's write are unchanged.
   */
  readonly eraseShownOn?: readonly {
    /** The build as the version block states it, `3.4`. */
    readonly firmware: string;
    /** The flash id as `readVersion` gives it, manufacturer first, `1F:C8`. */
    readonly flash: string;
  }[];
}

/** The refusal of `invalidate: false` on an 885, `ConfigWriteModel.dropRequired`. */
const ARCH8_DROP_REQUIRED = 'on the Harmony 885 the cache drop moves every lookup to the built in '
  + 'configuration until the restart, and the firmware runs from the same flash part, so without it the '
  + 'remote can read a block between its erase and its write';

/** Data memory `0x100`, the 885's staged install status, `ConfigWriteModel.installStatusAt`. */
const ARCH8_INSTALL_STATUS = 0x100;

/**
 * The models this may write, with what each one's write end needs. **A model here is not a permission**: the
 * unit has to be among the caller's `units`, match its record by its own identity block, and pass every rail
 * in `@freeharmony-sdk/usb`, which keeps its own lists per path.
 */
export const CONFIG_WRITE_MODELS = {
  // **4.4 is the build their write end was read in**, the 885's application, `tests/harmony_880_885/test_harmony_885_write_end.py`;
  // both 885s it was read on report it, version block `44 21 49 01 80 11 08`. The 880 runs the same application,
  // but no 880 has been written.
  'Harmony 885': {
    architecture: 8, sequenceReadOn: ['4.4'], dropRequired: ARCH8_DROP_REQUIRED, installStatusAt: ARCH8_INSTALL_STATUS,
    // `reference/architectures/harmony-880-885/memory.md`, "What the remote writes on its own".
    logArea: {
      capacity: 15360,
      start: 0x1e0000,
      limit: 0x1fe000,
    },
  },
  // Every write to the spare Harmony One on 3.4, its blocks each measured; its journals report flash id `1F:C8`.
  'Harmony One': {
    architecture: 12,
    sequenceReadOn: ['3.4'],
    eraseShownOn: [{ firmware: '3.4', flash: '1F:C8' }],
  },
  // 0.2, the bench unit's as it came, and 0.4, Logitech's later package for the 650, whose drop and restart are 0.2's
  // and 0.5's with only addresses moved, `test_harmony_700_cache_drop.py` and `test_harmony_700_status_byte.py`.
  // Shown on 0.2 and on 0.4, the bench unit's writes, whose journals report flash id `15:1C`: on 0.4 nine erases in two
  // writes, each measured on both sides to stay inside its block, `install-650-runs.test.ts`.
  'Harmony 650': {
    architecture: 14,
    sequenceReadOn: ['0.2', '0.4'],
    eraseShownOn: [
      { firmware: '0.2', flash: '15:1C' },
      { firmware: '0.4', flash: '15:1C' },
    ],
  },
  // The same build as the 650, read off a Harmony 600; shown on it, the bench unit's writes, whose journals report
  // flash id `15:1C`.
  'Harmony 600': {
    architecture: 14,
    sequenceReadOn: ['0.2'],
    eraseShownOn: [{ firmware: '0.2', flash: '15:1C' }],
  },
  // 2.8, the build the drop and the restart were read in; its first configuration change was a power on delay raised
  // and put back. 2.5, the build a 700 ran before Logitech's last update:
  // its drop is the 0.2 builds' at its own addresses, `tests/harmony_600_650_700/test_harmony_700_cache_drop.py`, and
  // its restart is read beside 2.8's, `test_harmony_700_status_byte.py`; no 700 on 2.5 has been written.
  // Shown on 2.8 alone, the bench unit's writes, whose journals report flash id `15:1C`;
  // the 2.8 package also names a part `14:1C`, on which no 700 has been written.
  'Harmony 700': {
    architecture: 14,
    sequenceReadOn: ['2.5', '2.8'],
    eraseShownOn: [{ firmware: '2.8', flash: '15:1C' }],
  },
  // 0.5, the application cut out of the bench unit's own processor flash: its cache drop is 2.8's at 2.8's address,
  // `tests/harmony_600_650_700/test_harmony_700_cache_drop.py`, and its restart 2.5's and 2.8's,
  // `test_harmony_700_status_byte.py`, `reference/remotes/harmony-665/firmware.md`.
  // Shown on it, the bench unit's block written back and its syncs, whose journals report flash id `15:1C`.
  'Harmony 665': {
    architecture: 14,
    sequenceReadOn: ['0.5'],
    eraseShownOn: [{ firmware: '0.5', flash: '15:1C' }],
  },
} as const satisfies Readonly<Record<string, ConfigWriteModel>>;

/** A model the configuration write serves, by its name in `CONFIG_WRITE_MODELS`. */
export type ConfigWriteModelName = keyof typeof CONFIG_WRITE_MODELS;

/**
 * **The models whose configuration this write puts into a user's own remote, through an adoption record**, the
 * second door beside `CONFIG_WRITE_UNITS`: `AdoptedConfigWrite`. Each is a model whose whole write, from the cache
 * drop to the restart, was demonstrated on a unit of that model, and whose write end is read in the builds
 * `CONFIG_WRITE_MODELS` lists. A Harmony Touch is written through its record too, by an answered sync rather than
 * into flash, so it is not here: every model a sync writes through a record is `ADOPTED_WRITE_MODELS`.
 *
 * @privateRemarks
 * **The Harmony 885 is in `CONFIG_WRITE_MODELS` and not here**: its write was demonstrated, but no document
 * builds for it yet, so a user's 885 has nothing to be written with; the decision names it as waiting for that build.
 * A model added here is a line beside the demonstration that earns it, as a unit is a line in `CONFIG_WRITE_UNITS`.
 */
export const ADOPTED_CONFIG_WRITE_MODELS = [
  'Harmony One', 'Harmony 600', 'Harmony 650', 'Harmony 665', 'Harmony 700',
] as const satisfies readonly ConfigWriteModelName[];

/** A model whose configuration is written into a user's own remote, one of `ADOPTED_CONFIG_WRITE_MODELS`. */
export type AdoptedConfigWriteModelName = (typeof ADOPTED_CONFIG_WRITE_MODELS)[number];

/**
 * **The remotes that may be written, and no others**: the remotes the SDK's writes are proven on, each by the label of
 * its record, with what it is called and its model. `writeConfiguration` refuses any other label before it opens
 * anything. A user's own remote is never added here: it is written through its adoption record, `AdoptedConfigWrite`,
 * a second door beside this list that adds nothing to it.
 *
 * @privateRemarks
 * `CLAUDE.md` "Never write to a remote". The script's table of targets was this list until the write became a function, and an independent review of that
 * change found the list had become a caller's parameter: any label with any model and a record of the caller's
 * choosing would have been written. So the list and the pairing of a label with its model are the library's, and
 * `writeConfiguration` refuses any other label before it opens anything. A caller still supplies a unit's region
 * reads and its record's text, which are its bookkeeping; the unit on the cable must still match that record by its
 * own identity block.
 *
 * **A new unit is a line here**, beside the decision that permits it, in the same commit, as a new architecture
 * is a line in `rails.ts`. The order is the script's old table's, which a refusal lists units in.
 */
export const CONFIG_WRITE_UNITS = {
  // The two bench Harmony 885s, both permitted to be written, unit A first.
  h885_a: { name: 'the Harmony 885 unit A', model: 'Harmony 885' },
  h885_b: { name: 'the Harmony 885 unit B', model: 'Harmony 885' },
  // The spare Harmony One, the first write target.
  one_spare: { name: 'the spare Harmony One', model: 'Harmony One' },
  // The second hand Harmony 650, and the Harmony 600 and 700.
  h650: { name: 'the Harmony 650', model: 'Harmony 650' },
  h600: { name: 'the Harmony 600', model: 'Harmony 600' },
  h700: { name: 'the Harmony 700', model: 'Harmony 700' },
  // The bench Harmony 665, permitted to be written.
  h665: { name: 'the Harmony 665', model: 'Harmony 665' },
} as const satisfies Readonly<Record<string, { readonly name: string; readonly model: ConfigWriteModelName }>>;

/** A label of `CONFIG_WRITE_UNITS`, which a caller's table can be typed by so that the compiler holds it to the list. */
export type ConfigWriteUnitLabel = keyof typeof CONFIG_WRITE_UNITS;

/** One unit a caller may write, as the caller records it: a label of `CONFIG_WRITE_UNITS` and its region reads. */
export interface ConfigWriteUnit {
  /** The name of its record, which `UnitRecords` is asked for; refused unless it is a key of `CONFIG_WRITE_UNITS`. */
  readonly label: string;
  /**
   * The names of the region reads that are this unit's own content, each read whole blocks from the
   * configuration's base. The region read handed in has to be one of them, so that one unit is never compared
   * against another's content.
   */
  readonly regions: ReadonlySet<string>;
}

/** Where a caller keeps its units' records: the text of each, and where it is kept, for a refusal's wording. */
export interface UnitRecords {
  text(label: string): string | undefined;
  where(label: string): string;
}

/** Which stamp the configuration is written with. */
export type ConfigWriteStamp =
  /** The moment of writing, the ordinary case. */
  | { readonly kind: 'now'; readonly at: Date }
  /** The file's own, for a compile put back unchanged; the script's `--as-is`, and implied by `only`. */
  | { readonly kind: 'as-is' }
  /**
   * The stamp a run that stopped past its erase saved over the file, which is what its blocks hold, so the
   * file is written as it is. `journal` names that run's journal; `stoppedAfterErase` in `stamp.ts` decides.
   */
  | { readonly kind: 'resume'; readonly journal: string };

/**
 * What `writeConfiguration` is given: the configuration, the backup of the remote it is compared against, the
 * unit it may write, and whom it tells what it does.
 */
export interface ConfigWrite {
  /** The configuration: the name it is known by in the account, a path for the script, and its bytes. */
  readonly config: { readonly name: string; readonly bytes: Uint8Array };
  /** The region read the unit's content is compared against: its name, one of a unit's `regions`, and its bytes. */
  readonly region: { readonly name: string; readonly bytes: Uint8Array };
  /** Every unit this caller may write. The one on the cable is chosen by what it reports, never by the caller. */
  readonly units: readonly ConfigWriteUnit[];
  readonly records: UnitRecords;
  readonly stamp: ConfigWriteStamp;
  /** Write. Without it the run reads only and says what a commit would do, the script's dry run. */
  readonly commit: boolean;
  /**
   * Send the cache drop before the first erase, as an ordinary write does; false leaves it out, and is refused on a
   * model whose drop is required.
   *
   * @privateRemarks
   * False is the control that isolates what the drop is for, the script's `--no-invalidate`.
   */
  readonly invalidate: boolean;
  /** Send the restart at the end, as an ordinary write does; false leaves it out. */
  readonly restart: boolean;
  /**
   * Send one command and write nothing, on a remote that already holds the configuration: the cache drop or the
   * restart.
   *
   * @privateRemarks
   * The drop alone isolates what it does, `--drop-only`; the restart alone, `--restart-only`, shows it is the
   * Harmony 700's restart.
   */
  readonly only?: 'drop' | 'restart';
  /** Open the one remote to write, after every check that needs no remote has passed. */
  open(): Promise<{ readonly remote: HarmonyRemote; readonly productId: number }>;
  /**
   * The stamped bytes, to keep before the first command that changes the remote, so a rerun finds them and
   * writes them unchanged, `stoppedAfterErase`. Required for the journal's reason.
   */
  saveStamped(bytes: Uint8Array): void;
  /**
   * Each line of the account, without its newline, as it happens. **Required**: a run's own account of itself is the
   * only record of what reached the flash when it is killed part way, so a write that keeps none is not one this
   * offers. Keep the lines somewhere that outlives the process, a file beside the configuration for instance.
   *
   * @privateRemarks
   * The script appends every line to the file beside the configuration.
   */
  readonly say: (line: string) => void;
  /** True the instant before the first erase goes out, false once its block is verified, as `writeBlock` sets it. */
  readonly onPastTheErase?: (value: boolean) => void;
  /**
   * Where the run is, for a caller that shows it. **Never the account**, which is `say`'s and is required, and
   * **never able to stop a write**: whatever this throws is dropped, since a screen that fails between an erase
   * and its write must not be what leaves a remote without a configuration.
   */
  readonly onStep?: (step: ConfigWriteStep) => void;
  /**
   * Ask the run to stop. Honoured at one point only: after every read and compare, before the first command that
   * changes the remote, where the run ends with `ConfigWriteStopped` and nothing written. Asked later it is not
   * honoured, because between an erase and its write a block is blank and between two blocks the remote holds a
   * part of each configuration.
   */
  readonly stop?: AbortSignal;
  /** A line that is not part of the account: a close that failed before any restart was sent. */
  readonly warn?: (line: string) => void;
  /**
   * **Read the delays the remote saved for itself, before anything is written**, and hand them over: on a remote that
   * keeps a settings store, the Harmony 600, 650, 665 and 700, once the unit is identified and before the first
   * comparison, in a dry run as in a commit, a read of each setting of the two tables in the shape of the build the
   * remote runs, `delayTablesOf`. On a build whose tables are not read it is handed the reason instead, and the write
   * goes on; a remote with no store is not asked and nothing is handed over. A read is all this sends.
   *
   * @privateRemarks
   * A delay the remote saved overrides the configuration's, so it is read back for the application to offer.
   */
  readonly onSavedDelays?: (read: SavedDelaysRead) => void;
  /**
   * **Read the remote's battery, before anything is written**, and hand the reading over: once the unit is identified
   * and its saved delays are read, in a dry run as in a commit, the hardware feature read's battery detail, on a build
   * `BATTERY_CUT_OFFS` names, the builds whose answer to that detail is read. On any other build nothing is asked and
   * nothing is handed over. A read is all this sends, and **nothing here refuses a write**: the reading is data for the
   * caller, and a read that fails is said in the account and handed over as nothing, so the write goes on.
   *
   * @privateRemarks
   * Why a reading refuses nothing is `battery.ts`'s header.
   */
  readonly onBattery?: (read: BatteryRead) => void;
  /**
   * **Read what a person changed on a running Harmony One, before anything is written**, and hand it over: once the
   * unit is identified and its battery read, in a dry run as in a commit, `readOneLiveSettings` over the configuration
   * `region` holds, on a Harmony One on a build whose addresses were read, `ONE_LIVE_ADDRESSES`. A read that fails or a
   * build nobody read is handed over as the reason, and the write goes on; a region that holds no configuration, a
   * remote running none of its own, and a remote of any other model are not asked and nothing is handed over. Reads of
   * data memory are all this sends.
   *
   * @privateRemarks
   * What a person sets on a One's Options lives in its data memory until the next start, so it is read before the write
   * whose restart may put it back.
   */
  readonly onLiveSettings?: (read: LiveSettingsRead) => void;
}

/**
 * What `ConfigWrite.onLiveSettings` is handed: the settings read and the configuration the remote holds, which says
 * what each started at, or why none were read.
 */
export type LiveSettingsRead =
  | { readonly live: OneLiveSettings; readonly held: Container }
  | { readonly notRead: string };

/** What `ConfigWrite.onBattery` is handed: the reading, and the architecture and build it was read on. */
export interface BatteryRead {
  /** The battery in millivolts, as the remote answered it. */
  readonly millivolts: number;
  /** The architecture the remote states. */
  readonly architecture: number;
  /** The firmware build the remote states. */
  readonly firmware: string;
}

/** What `ConfigWrite.onSavedDelays` is handed: the slots that hold a key, or why none were read. */
export type SavedDelaysRead =
  | { readonly slots: readonly DelaySlot[] }
  | { readonly notRead: string };

/**
 * **A user's own remote, as its adoption record states it**: the model, the unit's identity and the firmware build
 * the remote ran when the record was taken. What the remote holds is not here: it is the write's `region`, the
 * record's backup or what the last write through the record left, which every block is compared with.
 *
 * @privateRemarks
 * Plain values rather than the record itself, so this module stays below the record's reader, `adopt.ts`,
 * and a caller other than `syncDocument` has to state each of the three to reach the door.
 */
export interface AdoptedUnit {
  /** The model, one of `ADOPTED_CONFIG_WRITE_MODELS`; any other is refused before anything is opened. */
  readonly model: string;
  /**
   * The unit's identity as the record holds it, the identity block's discriminator. The remote on the cable has to
   * match it by its own identity block, `assertUnitIsPermitted`, the comparison the list's units take.
   */
  readonly identity: Uint8Array;
  /** The firmware build the record says the remote runs, refused before anything is opened unless its write end was read. */
  readonly firmware: string;
  /**
   * **The record states a write through it that began and is not whole**, `AdoptionRecord.builtAt`. The fast path then
   * compares every block as the full sequence does, since only that compare recognises the blocks the stopped write
   * left part written as its own, `AdoptedConfigWrite.checks`.
   */
  readonly unfinished?: boolean;
}

/**
 * **What `writeConfiguration` is given for a user's own remote**, the second door beside `CONFIG_WRITE_UNITS`: what a
 * write to a unit of the list is given but the units and their records, and the adopted unit in their place.
 *
 * **What it adds to every rail of a write, none of which moves**: the model has to be one of `ADOPTED_CONFIG_WRITE_MODELS`,
 * and the build the record states one whose write end was read, both refused before anything is opened; on the cable
 * the remote has to state the model's architecture and run a build whose write end was read, refused in a dry run as
 * in a commit; its identity block has to match the record's; and **every block of the configuration `region` holds is
 * read and compared with the remote before anything is erased**, not only the blocks that will be written, as well as
 * every block the write erases, so a remote whose configuration was changed since, by Logitech's software for
 * instance, is refused rather than written. The blocks past that configuration that the write leaves alone are not
 * compared: the remote runs nothing from them, and the moment a write erases one it is compared like any other. The
 * controls a measurement takes are not offered through it: `only`, `invalidate: false` and `restart: false` are refused.
 * That compare is the full sequence's, `checks: 'full'`; the fast one establishes the same from a few bytes, below.
 */
export interface AdoptedConfigWrite extends Omit<ConfigWrite, 'units' | 'records'> {
  readonly adopted: AdoptedUnit;
  /**
   * **How the write establishes that the remote holds what the record says**, which is what makes an erase safe: what
   * it destroys is then known, and can be put back. Absent, `full`.
   *
   * * `full`: every block of the configuration the record holds, and every block the write erases, read and compared
   *   with the record, as the paragraph above says.
   * * `fast`: the few bytes that say which configuration a remote holds, read off it and compared with the record's
   *   copy: the container's header with its length and its pointers, its stamp, its trailer checksum and our record
   *   where it carries one, `identityOf`. Equal, no block of the configuration is read to compare; of each block the
   *   write erases, only the bytes past the configuration's end are, since no checksum covers those. **Different**,
   *   the remote holds another configuration than the record says, and what follows is `whenTheRemoteDiffers`: the
   *   write stops with `RemoteDiffers` before anything is erased, or goes on without a backup. A record whose copy
   *   states too little to compare that way, or that states a write through it not yet whole, `AdoptedUnit.unfinished`,
   *   takes the full compare, and a block that compare finds changed is a remote that differs as well.
   *
   * * `none`: nothing is compared, and no backup is read. Every block the new configuration lands in is erased and
   *   written, whatever the remote holds in it, and of its last block only the bytes past the configuration's end are
   *   read first, so they are written back as the remote holds them; that read is handed to `onDiffering`. Nothing to
   *   write is never the answer, since what the remote holds is not asked. `whenTheRemoteDiffers` is not read.
   *
   * Two more reads differ on the fast path and with `none`, both after the first erase. Each block written is read back
   * and compared as on the full path, and the whole configuration is not read back again after the last one. And on a
   * model and build and flash part whose erases were measured staying inside their block, `ConfigWriteModel.eraseShownOn`,
   * no block around an erase is read; on any other the neighbours are read as on the full path.
   *
   * @privateRemarks
   * `full` is what the bench's script runs unless told otherwise. A write takes no backup of its own: the backup is the
   * adoption's, a call of its own, and whether a remote that differs is written is the application's choice. `none` is
   * the choice to write with no backup at all, for a bench unit or a person who wants no backup taken.
   *
   * What the fast path does not see, said plainly: a change inside the configuration that leaves its length, its
   * pointers, its stamp, its stored checksum and our record as they were. No writer known does that: Logitech's
   * client compiles a new stamp into every configuration, ours stamps every write, and nothing but a host erases the
   * configuration region. A byte changed with the checksum left as it was is a configuration the remote
   * already refuses at its start, and the write leaves that refusal as it found it where it does not erase the byte.
   */
  readonly checks?:
    | 'full'
    | 'fast'
    | 'none';
  /**
   * **What the fast path does with a remote that does not hold what the record says**, `checks`. Absent, `stop`.
   *
   * * `stop`: the write ends with `RemoteDiffers` before anything is erased, the remote as it was, so the application
   *   can offer the person a backup first, `adoptRemote`, and decide.
   * * `write`: the write goes on, and takes no backup. The blocks the write lands in, as far as the new configuration
   *   or the one the remote holds reaches by its own header, are read off the remote once and taken as what the write
   *   compares with and lands on, so the bytes past the new configuration in a block it erases are written back as the
   *   remote held them and nothing outside the configuration changes. What the write went on from is handed to
   *   `onDiffering` before anything is erased.
   *
   * The full sequence is not changed by it: a remote that differs there is refused, as it always was.
   *
   * @privateRemarks
   * The write never takes a backup of its own, and a remote that differs is written only when the application asks.
   * A sync asked to force one, `SyncRequest.force`, stops here with `stop` and takes the backup by the adoption's own
   * read before it writes again.
   */
  readonly whenTheRemoteDiffers?: 'stop' | 'write';
  /**
   * Where the write goes on from bytes it read off the remote in place of the record's copy, handed over before
   * anything is erased: on the fast path with a remote that differs, `whenTheRemoteDiffers` of `write`, the record's
   * copy with the blocks the write lands in as the remote holds them; with `checks` of `none`, the record's copy with
   * the bytes past the new configuration in its last block as the remote holds them. What the region holds once the
   * write is whole is this with the configuration over its front, which is what a caller states in the record it
   * keeps. A throw here stops the write with nothing written.
   */
  readonly onDiffering?: (region: Uint8Array) => void;
}

/**
 * **A remote of a model, written with no record of it**: the third door beside `CONFIG_WRITE_UNITS` and the adoption
 * record. A configuration is built for a model and not for a unit, so any remote of that model on a firmware build
 * whose write end was read takes it; taking the remote in first, `adoptRemote`, is a step of its own a person may
 * choose, and never one this door needs.
 *
 * **What it checks in place of the unit**, before anything that changes the remote is sent, in a dry run as in a
 * commit: the model has to be one of `ADOPTED_CONFIG_WRITE_MODELS`, refused before anything is opened; on the cable the
 * remote has to state that model's architecture and a skin of that model, `capabilitiesOf`, run a build whose write
 * end was read, `ConfigWriteModel.sequenceReadOn`, not be in safe mode, and carry an identity block that tells a unit
 * apart. That block is what the rails then compare every command's permission with, so a remote swapped for another
 * after it was read is still refused; which unit it is, is not asked.
 *
 * **Logitech's way**: as MyHarmony's sync writes a remote newly attached to an account, nothing is read to compare.
 * Every block of the new configuration is erased and written, the bytes past it in its last block read first and put
 * back as the remote held them, and a block past it is never erased. The region holds nothing else the remote runs: the
 * stored application and the log area lie above any configuration, and the 600 family's saved settings are in its
 * processor's own flash. The reads after each erase are the fast path's, `AdoptedConfigWrite.checks`.
 *
 * **With `UnrecordedTarget.wholeRegion`** the whole region a write may reach is read first instead, as an adoption
 * reads it, and handed to `keepRead` before anything is erased; only the blocks that differ from it are written, and
 * the caller can state what the remote holds once the write is whole.
 *
 * The controls a measurement takes are not offered through it: `only`, `invalidate: false` and `restart: false` are
 * refused, as through an adoption record.
 *
 * @privateRemarks
 * **The unit check, said plainly**: `assertUnitIsPermitted` is given the identity block read off the remote as the unit
 * this write may write, so on this door it holds the remote to the block it read and to a block that tells units
 * apart, and no longer to a list or a record. Keeping a particular unit out, the everyday Harmony One on this project's
 * bench, is then the caller's, which the bench's script does by the lab's unit records before it hands the remote over.
 */
export interface UnrecordedConfigWrite extends Omit<ConfigWrite, 'units' | 'records' | 'region'> {
  readonly unrecorded: UnrecordedTarget;
  /**
   * **What was read off the remote before the first erase**, with what the remote said it is, where
   * `UnrecordedTarget.wholeRegion` asked for the read: called once, in a dry run as in a commit, after the read and
   * before anything that changes the remote is sent. A throw here stops the write with nothing written.
   */
  readonly keepRead?: (read: UnrecordedRead) => void;
}

/** The model a configuration is written to with no record, `UnrecordedConfigWrite`, and how much of it is read. */
export interface UnrecordedTarget {
  /** The model by the libraries' name, one of `ADOPTED_CONFIG_WRITE_MODELS`; any other is refused before anything is opened. */
  readonly model: string;
  /**
   * Read the whole region a write may reach before the first erase, from the configuration's base to the writable
   * ceiling, as an adoption reads it once, in place of the blocks the two configurations reach. Absent, false. What
   * a caller asks it for is an adoption record of what the remote holds once written, which needs the whole region.
   */
  readonly wholeRegion?: boolean;
}

/** What `UnrecordedConfigWrite.keepRead` is handed: the remote as it said it is, and what was read off it. */
export interface UnrecordedRead {
  readonly model: AdoptedConfigWriteModelName;
  readonly architecture: number;
  /** The skin the remote's version block states. */
  readonly skin: number;
  /** The firmware build the remote's version block states, as it states it: "0.2". */
  readonly firmware: string;
  /** The identity block read off the remote. */
  readonly identity: Uint8Array;
  /** What the remote held from its configuration's base, whole blocks, before anything was erased. */
  readonly region: Uint8Array;
  /** Whether `region` reaches the writable ceiling, `UnrecordedTarget.wholeRegion`. */
  readonly whole: boolean;
}

/** The three doors a configuration write comes through, `writeConfiguration`. */
type AnyConfigWrite =
  | ConfigWrite
  | AdoptedConfigWrite
  | UnrecordedConfigWrite;

/** The name the region read off a remote with no record goes by in the account. */
const UNRECORDED_REGION = 'the region read off the remote';

/**
 * The region a write is compared with and lands on, as the request gives it: the caller's region read or the record's
 * copy, or for a remote with no record nothing yet, since it is read off the remote once the unit is identified.
 */
function regionOf(request: AnyConfigWrite): { readonly name: string; readonly bytes: Uint8Array } {
  return 'unrecorded' in request ? { name: UNRECORDED_REGION, bytes: new Uint8Array(0) } : request.region;
}

/**
 * **A configuration's identity, as a few byte ranges of it**: where a remote's copy is compared with a record's on the
 * fast path, `AdoptedConfigWrite.checks`, each range widened to whole words so every read is an even count, and where
 * the configuration ends, past which no checksum covers anything.
 */
export interface ContentIdentity {
  readonly ranges: readonly { readonly what: string; readonly start: number; readonly end: number }[];
  readonly end: number;
}

/**
 * **The bytes that say which configuration `copy` holds**, from the start of a record's region, or why it says too
 * little: the header from the magic to the end of the pointer table and its marker, which carries the length and
 * where every section is; the stamp, base slot 3's clock record, which a save writes, `timestampEdit`; the trailer
 * checksum with the end marker; and our record where the configuration carries one, which names the document it was
 * built from by a checksum of its own.
 *
 * **Refused, so the full compare runs**, where those ranges would not vouch for the rest: no configuration at the
 * region's start; an end the header states that is not where the end marker is; a checksum that does not recompute,
 * so it says nothing about the bytes; no stamp, so two configurations of one length could differ only inside.
 */
export function identityOf(copy: Uint8Array): ContentIdentity | { readonly none: string } {

  let container: Container;
  try {
    container = parse(copy);
  } catch (error) {
    return { none: `no configuration can be read off it, ${(error as Error).message}` };
  }

  if (container.blobOffset !== 0) return { none: 'its configuration does not start at the region\'s base' };
  if (container.checks['end_addr_points_at_end_marker'] !== true) {
    return { none: 'the end its header states is not where its end marker is' };
  }
  if (container.checks['trailer_checksum_recomputes'] !== true) {
    return { none: 'its trailer checksum does not recompute, so the checksum says nothing about its bytes' };
  }

  const clock = container.sections[CLOCK_RECORD_SLOT];
  const at = clock === undefined || clock.isNull ? undefined : container.blobOffsetOf(clock.address);
  if (at === undefined || clockRecord(container.blob, at) === undefined) return { none: 'it carries no stamp' };

  const ranges = [
    { what: 'header', start: 0, end: container.markerOffset + container.marker.length },
    { what: 'stamp', start: at, end: at + CLOCK_RECORD_LENGTH },
    { what: 'checksum', start: container.length - TRAILER_CHECKSUM_OFFSET, end: container.length },
  ];
  const ours = ourRecordExtent(container);
  if (ours !== undefined) ranges.push({ what: 'record', start: ours.start, end: ours.start + ours.length });

  // Whole words, so no read is an odd count, the rail `packages/usb` holds every read to; the region is whole blocks.
  const words = ranges.map((range) => ({
    what: range.what,
    start: range.start - (range.start % 2),
    end: Math.min(copy.length, range.end + (range.end % 2)),
  }));

  return { ranges: words, end: container.length };

}

/**
 * The refusal of a remote that does not hold what the backup says, at either compare of the full sequence. A refusal
 * like any other to every caller; the fast path tells it apart, by its class, as a remote that differs from its
 * record, `RemoteDiffers` or a write that goes on, `AdoptedConfigWrite.whenTheRemoteDiffers`.
 */
class BackupNotCurrent extends ConfigWriteRefusal {}

/**
 * **A remote that does not hold what its adoption record says**, found by the fast path before anything was erased,
 * `AdoptedConfigWrite.whenTheRemoteDiffers` of `stop`: nothing was written and the remote is as it was. A refusal, so
 * a caller that handles every refusal handles this one; a class of its own, so a caller that offers a backup and the
 * choice to write anyway can tell it apart.
 */
export class RemoteDiffers extends ConfigWriteRefusal {}

/**
 * **Whether a refusal says the remote does not hold what its record says**, on either path: the fast path's
 * `RemoteDiffers` or the full sequence's refusal of a backup not current, both before anything was erased. A sync
 * asked to force a remote that differs, `SyncRequest.force`, takes a fresh backup on these two and on no other
 * refusal, so another unit, another build or a rail is never answered with a read and a second try.
 */
export function differsFromItsRecord(error: unknown): boolean {
  return error instanceof RemoteDiffers || error instanceof BackupNotCurrent;
}

/** The label an adopted unit goes by in the account, which no unit of `CONFIG_WRITE_UNITS` has. */
const ADOPTED_LABEL = 'adopted';

/**
 * The adopted unit as a target of the write, after every check that needs no remote: the refusals of `AdoptedConfigWrite`
 * that come before anything is opened, in its order. `region` is the record's own, so it is the one region this unit has.
 */
function adoptedTarget(request: AdoptedConfigWrite): Target {

  const { adopted } = request;
  // The cast names what `includes` just established, which the compiler does not carry over to the string.
  const model = (ADOPTED_CONFIG_WRITE_MODELS as readonly string[]).includes(adopted.model)
    ? adopted.model as AdoptedConfigWriteModelName
    : undefined;

  if (model === undefined) {
    throw new ConfigWriteRefusal(`a ${adopted.model} is not a model whose configuration this writes into a user's `
      + `own remote: those are ${ADOPTED_CONFIG_WRITE_MODELS.join(', ')}. Refusing before anything is opened.`);
  }

  // The build the record states, before anything is opened, so a user on a build nobody has read is told so without
  // the remote being touched; the build the remote reports is held to the same list again once it is opened.
  const builds: readonly string[] = CONFIG_WRITE_MODELS[model].sequenceReadOn;
  if (!builds.includes(adopted.firmware)) {
    throw new ConfigWriteRefusal(`the record says the ${model} runs firmware ${adopted.firmware}, and the cache drop and `
      + `the restart this sends have been read in build ${builds.join(' and ')} only, ${ConfigWriteRefusal.BUILD_NOT_READ}. `
      + 'Refusing before anything is opened.');
  }

  // An identity that tells no unit apart would match every remote of the model, the trap `sameUnit` refuses on the
  // cable; refused here as well, so a record that carries one never reaches the open.
  if (!identifiesAUnit(adopted.identity)) {
    throw new ConfigWriteRefusal('the record\'s unit identity carries no per unit value, so nothing can say whether the '
      + 'remote on the cable is that unit. Refusing before anything is opened.');
  }

  // The bench's controls, each a measurement on a unit of this project's and none a step of an ordinary write.
  if (request.only !== undefined || !request.invalidate || !request.restart) {
    throw new ConfigWriteRefusal('a user\'s own remote is written whole, with the cache drop first and the restart '
      + 'last: the controls that leave either out, or send one alone, are the bench\'s. Refusing before anything is opened.');
  }

  return {
    label: ADOPTED_LABEL,
    name: `the adopted ${model}`,
    model,
    regions: new Set([request.region.name]),
  };

}

/** The label a remote with no record goes by in the account, which no unit of `CONFIG_WRITE_UNITS` has. */
const UNRECORDED_LABEL = 'unrecorded';

/**
 * A remote with no record as a target of the write, after every check that needs no remote: the refusals of
 * `UnrecordedConfigWrite` that come before anything is opened. Its one region is the one read off it.
 */
function unrecordedTarget(request: UnrecordedConfigWrite): Target {

  const { unrecorded } = request;
  // The cast names what `includes` just established, which the compiler does not carry over to the string.
  const model = (ADOPTED_CONFIG_WRITE_MODELS as readonly string[]).includes(unrecorded.model)
    ? unrecorded.model as AdoptedConfigWriteModelName
    : undefined;

  if (model === undefined) {
    throw new ConfigWriteRefusal(`a ${unrecorded.model} is not a model whose configuration this writes with no record `
      + `of the remote: those are ${ADOPTED_CONFIG_WRITE_MODELS.join(', ')}. Refusing before anything is opened.`);
  }

  // The bench's controls, as through an adoption record.
  if (request.only !== undefined || !request.invalidate || !request.restart) {
    throw new ConfigWriteRefusal('a remote with no record is written whole, with the cache drop first and the restart '
      + 'last: the controls that leave either out, or send one alone, are the bench\'s. Refusing before anything is opened.');
  }

  return {
    label: UNRECORDED_LABEL,
    name: `a ${model} with no record`,
    model,
    regions: new Set([UNRECORDED_REGION]),
  };

}

/** How a configuration write ended, and what it wrote. */
export interface ConfigWriteResult {
  /** How the run ended: nothing differed, a dry run, one of the two controls, or a written configuration. */
  readonly outcome: 'nothing to write' | 'dry run' | 'dropped' | 'restarted' | 'written';
  readonly architecture: number;
  /** The unit it ran against, by its name in `CONFIG_WRITE_UNITS`. */
  readonly unit: string;
  readonly firmware: string;
  /** The stamp written, when this run stamped. */
  readonly stampedAt?: string;
  /** The blocks that differ from the region read, as flash addresses, written when `outcome` is `written`. */
  readonly blocks: readonly number[];
  readonly changedBytes: number;
  /** Whether the restart was sent. */
  readonly restarted: boolean;
}

/** A caller's unit with what the library knows of it. */
interface Target extends ConfigWriteUnit {
  readonly name: string;
  readonly model: ConfigWriteModelName;
}

/**
 * **One write once the unit on the cable is known**: what every phase after the unit check reads. Each phase of the
 * sequence is a function of its own taking this, rather than a closure inside one long function, so the sequence reads
 * in `writeConfiguration` and each step can be read without the others. Made once, after the identity block matched;
 * what a phase before that needs is passed to it as it is.
 *
 * **Two fields change as the run goes, and only these**: `dump`, which the fast path through an adoption record
 * replaces with the blocks the remote holds where it was asked to write a remote that differs, `liveExtent`, and a
 * write with no backup with the bytes past the new configuration as the remote holds them, `pastTheEnd`, and a write
 * with no record with the region read off the remote, `readWhatItLandsOn`; and `resetSent`, which the restart sets and
 * the close reads.
 */
interface WriteRun {
  readonly request: AnyConfigWrite;
  readonly say: (line: string) => void;
  /** Tell the caller where the run is; what its callback throws is dropped, `ConfigWrite.onStep`. */
  readonly step: (at: ConfigWriteStep) => void;
  /** The door this write came through: the bench list, or an adoption record. */
  readonly adopted: AdoptedUnit | undefined;
  /** The configuration's name in the account. */
  readonly configPath: string;
  /** The region read's name in the account, or the record's copy's. */
  readonly dumpName: string;
  /** The configuration as it is written, stamped where this run stamped it. */
  readonly wanted: Uint8Array;
  readonly stampedAt: string | undefined;
  readonly commit: boolean;
  readonly dropOnly: boolean;
  readonly restartOnly: boolean;
  readonly invalidate: boolean;
  readonly restart: boolean;
  /**
   * **The fast path, through an adoption record only**, `AdoptedConfigWrite.checks`: whether the remote holds what the
   * record says is read off the few bytes that say which configuration it holds, before any block is planned. Every
   * other write, a bench unit's among them, plans with the full compare, as it always has.
   */
  readonly fast: boolean;
  /**
   * **No backup, through an adoption record only**, `AdoptedConfigWrite.checks` of `none`: nothing compared before
   * the erase, every block of the new configuration written. It reads back as the fast path does.
   */
  readonly noBackup: boolean;
  readonly remote: HarmonyRemote;
  readonly productId: number;
  /** What the remote said it is, read off it once the unit check passed. */
  readonly identified: IdentifiedUnit;
  readonly base: number;
  readonly blockSize: number;
  readonly ceiling: number;
  /**
   * What the remote is compared with and what the write lands on, the caller's region read or the record's copy; on
   * the fast path through an adoption record asked to write a remote that differs, that copy with the blocks the write
   * lands in as the remote holds them, `liveExtent`.
   */
  dump: Uint8Array;
  /** Whether the restart has gone out, which is what makes a failing close expected. */
  resetSent: boolean;
}

/** The unit on the cable as the unit check found it, `identifyTheUnit`. */
interface IdentifiedUnit {
  readonly versionBytes: Uint8Array;
  readonly architecture: number;
  readonly identity: VersionReading;
  readonly unit: Target;
  readonly model: ConfigWriteModel;
  /** The unit's record, as the identity block was compared with it. */
  readonly permitted: Uint8Array;
  /** The identity block read off the remote. */
  readonly identityBlock: Uint8Array;
}

/** One block the write erases and writes back, `planOn`. */
interface BlockPlan {
  readonly block: number;
  readonly offset: number;
  /** What the block holds now, by `dump`. */
  readonly intended: Uint8Array;
  /** What it holds once written. */
  readonly content: Uint8Array;
  readonly neighbours: ReturnType<typeof neighbourBlocks>;
  readonly transfers: ReturnType<typeof transfersFor>;
  readonly packets: number;
}

/** What the write erases and writes, once the compare before the first erase has passed, `planOn`. */
interface WritePlan {
  readonly blocks: readonly number[];
  readonly plans: readonly BlockPlan[];
  readonly changedBytes: number;
}

/**
 * Write `request.config` to the unit on the cable, as the header lists: a unit of `CONFIG_WRITE_UNITS` by its label,
 * a user's own remote by its adoption record, `AdoptedConfigWrite`, or any remote of a model with no record of it,
 * `UnrecordedConfigWrite`, each of which says what its door adds. Resolves with what was done; throws a
 * `ConfigWriteRefusal` for every refusal, and lets a fault of the remote or of a rail through as it is.
 */
export async function writeConfiguration(
  request:
    | ConfigWrite
    | AdoptedConfigWrite
    | UnrecordedConfigWrite,
): Promise<ConfigWriteResult> {

  // **The body is the sequence**, each step a function named for what it does, in the order the header lists and the
  // bytes reach the cable: the targets and the stamp and checks before anything is opened, the unit identified, the
  // saved delays read, the plan and its compare, the install status, the dry run's end or the commit's start, the
  // controls, the cache drop, the blocks, the whole read back and the restart, and the close however it ends.
  const say = request.say;
  // The door this write came through: the bench list, or an adoption record. Asked once, here, so every step below
  // that differs between the two reads it from one place.
  const adopted = 'adopted' in request ? request.adopted : undefined;
  const { config } = request;
  const region = regionOf(request);
  const configPath = config.name;
  const dumpName = region.name;

  /** Tell the caller where the run is; what its callback throws is dropped, `ConfigWrite.onStep`. */
  const step = (at: ConfigWriteStep): void => {
    try {
      request.onStep?.(at);
    } catch {
      // A caller's screen is never what stops a write.
    }
  };

  const targets = targetsOf(request);
  const records = recordsOf(request);
  const { wanted, stampedAt } = stampedAndChecked(request);

  const { remote, productId } = await request.open();
  // The run once the unit is known, which is the moment the restart can first go out; undefined before it, so the
  // close reads a restart as not sent.
  let run: WriteRun | undefined;

  try {

    const identified = await identifyTheUnit({
      request,
      step,
      remote,
      targets,
      records,
    });

    logAreaIsTheModels(request, wanted, identified);
    await readSavedDelays(request, remote, identified);
    await readTheBattery(request, remote, identified);

    const { base, blockSize, ceiling } = writeTargetOf(identified.architecture);

    run = {
      request,
      say,
      step,
      adopted,
      configPath,
      dumpName,
      wanted,
      stampedAt,
      commit: request.commit,
      dropOnly: request.only === 'drop',
      restartOnly: request.only === 'restart',
      invalidate: request.invalidate,
      restart: request.restart,
      // With no backup the reads after the first erase are the fast path's: each block read back as it is written.
      // With no record too: whether an erase stays in its block is a fact of the model, its build and its flash part,
      // `eraseShownOn`, not of whether a record of the remote is kept.
      fast: ('adopted' in request && (request.checks === 'fast' || request.checks === 'none')) || 'unrecorded' in request,
      // **With no record and no record asked for, Logitech's way**: nothing is read to compare, and every block of the
      // new configuration is written over what the remote holds, as MyHarmony's sync writes a remote newly attached.
      noBackup: ('adopted' in request && request.checks === 'none')
        || ('unrecorded' in request && request.unrecorded.wholeRegion !== true),
      remote,
      productId,
      identified,
      base,
      blockSize,
      ceiling,
      dump: region.bytes,
      resetSent: false,
    };

    // **With no record**, `UnrecordedConfigWrite`: the whole region read off the remote now where a record is asked
    // for, and otherwise blocks of nothing as long as the new configuration, since nothing is compared; through the other
    // two doors the region is the caller's.
    run.dump = await readWhatItLandsOn(run);
    await readLiveSettings(request, remote, identified, run.dump);

    const statedVersion = compatibilityAccount(run);
    const planned = await planTheWrite(run);

    if ('outcome' in planned) return planned;

    const { blocks, plans, changedBytes } = planned;
    const shown = eraseReadsLeftOut(run, plans);

    // **Before anything is sent that changes the remote**, and in a dry run too, so that a remote whose
    // restart would be an install is found by the run that writes nothing. On the 885s only.
    await installStatusIsClear(run, 'before the first erase');

    if (!run.commit) {
      say('dry run: nothing was written. Add --commit, with '
        + 'HARMONY_ENABLE_WRITES=1 and HARMONY_FIRST_WRITE=1, to perform it');
      return resultOf(run, 'dry run', blocks, changedBytes);
    }

    const permission = beginTheCommit(run, statedVersion);

    if (run.dropOnly) return await dropOnly(run, permission, planned);

    if (run.restartOnly) return await restartOnly(run, permission, planned);

    await dropTheCache(run, plans, permission);
    await writeTheBlocks(run, plans, shown, permission);
    await readTheWholeBack(run);
    await restartTheRemote(run, permission);

    return resultOf(run, 'written', blocks, changedBytes);

  } finally {
    await closeTheRemote(request, remote, run?.resetSent === true);
  }

}

/**
 * **The units this write may choose among**, by the architecture each one's model states, checked before anything else
 * is done: a unit of the bench list by its label, or the one unit an adoption record names.
 */
function targetsOf(request: AnyConfigWrite): Record<number, Target[]> {

  // Keyed by what the device says, never by an argument, for the reason `rehearse-block.ts` gives. Several
  // units per architecture, and the 600 and the 650 enumerate identically, so the region read names which
  // unit is expected and the identity block read off the remote is what refuses any other. Integer keys
  // iterate in ascending order, which is the order a refusal lists them in.
  //
  // **Every label is checked against the library's list first, before anything else is done**, the review's
  // point: the list of writable units is `CONFIG_WRITE_UNITS`, and a caller's unit takes its name and its model
  // from there and nothing from the caller but its region reads.
  const permitted: Readonly<Record<string, { readonly name: string; readonly model: ConfigWriteModelName }>> =
    CONFIG_WRITE_UNITS;
  const targets: Record<number, Target[]> = {};
  for (const unit of 'units' in request ? request.units : []) {
    const known = Object.hasOwn(permitted, unit.label) ? permitted[unit.label] : undefined;
    if (known === undefined) {
      throw new ConfigWriteRefusal(`${unit.label} is not a unit this may write: the units are the library's, `
        + `${Object.keys(permitted).join(', ')}. Refusing before anything is opened.`);
    }
    const { architecture } = CONFIG_WRITE_MODELS[known.model];
    (targets[architecture] ??= []).push({ ...known, label: unit.label, regions: unit.regions });
  }

  // **The adoption door**, in the same place as the list's check and before anything else is done: the record's model,
  // its build and its identity judged, and the one unit it names made the only target, under its model's
  // architecture, so the steps below choose it by what the remote reports exactly as they choose a bench unit.
  if ('adopted' in request) {
    const target = adoptedTarget(request);
    targets[CONFIG_WRITE_MODELS[target.model].architecture] = [target];
  }

  // **The door with no record**, in the same place: the model judged, and a remote of it made the only target under the
  // model's architecture, so the steps below choose it by what the remote reports as they choose any other.
  if ('unrecorded' in request) {
    const target = unrecordedTarget(request);
    targets[CONFIG_WRITE_MODELS[target.model].architecture] = [target];
  }

  return targets;

}

/** Where the unit's record is, `UnitRecords`. */
function recordsOf(request: AnyConfigWrite): UnitRecords {

  // Where the unit's record is: the caller's records for a bench unit, the adoption record's identity for a user's own
  // remote, which then goes through the same identity check below.
  // A remote with no record has none: its identity is read off it and held to itself, `identifyTheUnit`.
  const records: UnitRecords = 'adopted' in request
    ? { text: () => unitIdentityText(request.adopted.identity), where: () => 'the adoption record' }
    : 'unrecorded' in request
      ? { text: () => undefined, where: () => 'nowhere, since this write has no record of the remote' }
      : request.records;

  return records;

}

/** A log area as a refusal says it: capacity, then the region. */
const logAreaText = (area: NonNullable<ConfigWriteModel['logArea']>): string =>
  `${area.capacity} records from 0x${area.start.toString(16)} to 0x${area.limit.toString(16)}`;

/**
 * Refuse a configuration whose base slot 2 is not the log area its model's configurations state, where the model
 * holds one, `ConfigWriteModel.logArea`. Nothing has been sent but reads.
 */
function logAreaIsTheModels(
  request: AnyConfigWrite,
  wanted: Uint8Array,
  identified: IdentifiedUnit,
): void {

  // The remote writes its own flash where this pointer says.
  const expected = identified.model.logArea;
  if (expected === undefined) return;

  const stated = logArea(parse(wanted));

  const same = stated !== undefined
    && stated.capacity === expected.capacity
    && stated.start === expected.start
    && stated.limit === expected.limit;

  if (same) return;

  throw new ConfigWriteRefusal(`${request.config.name} states a log area of `
    + `${stated === undefined ? 'nothing readable' : logAreaText(stated)}, and every configuration of the `
    + `${identified.unit.model} states ${logAreaText(expected)}: the remote appends to its log wherever this says, `
    + 'so it is refused here. Nothing was erased or written');

}

/**
 * **The checks before anything is opened**, on the bytes that will be written: the stamp, the trailer checksum, the
 * action queue, the state variable table, the deepest action list said, and the configuration against the length of
 * the region read. Resolves with the bytes to write and the stamp this run gave them, where it gave one.
 */
function stampedAndChecked(request: AnyConfigWrite): {
  readonly wanted: Uint8Array;
  readonly stampedAt: string | undefined;
} {

  const say = request.say;
  const configPath = request.config.name;
  const { name: dumpName, bytes: dump } = regionOf(request);
  let wanted: Uint8Array = request.config.bytes;

  // The stamp, before every other check so that they all run on the bytes that will be written.
  // `stampForWrite` checks the file's own checksum first, since stamping recomputes it.
  let stampedAt: string | undefined;
  if (request.stamp.kind === 'as-is') {
    say('--as-is: the file is written with its own stamp');
  } else if (request.stamp.kind === 'resume') {
    say(`${request.stamp.journal} erased flash and never read the configuration back, so this is its `
      + 'rerun: the file is written with the stamp that run saved, which is what its blocks hold');
  } else {
    try {
      const result = stampForWrite(wanted, request.stamp.at);
      wanted = result.bytes;
      stampedAt = result.at;
      say(`stamped ${result.at}: the build timestamp and the clock records, which the remote's `
        + 'clock is set back to at every restart');
    } catch (error) {
      if (!(error instanceof StampError)) throw error;
      throw new ConfigWriteRefusal(`${configPath}: ${error.message}. It would also be refused by the remote at boot`);
    }
  }

  // **The one check the remote itself makes, performed before anything is erased.** A container
  // whose trailer disagrees with its bytes is one the boot validator refuses, and the failure would
  // be discovered with the configuration already half replaced. `applyEdits` stamps this, so a file
  // that came out of the codec passes; a file that was truncated in transit does not.
  const container = parse(wanted);
  const computed = trailerChecksum(wanted);
  if (container.trailerChecksum !== computed) {
    throw new ConfigWriteRefusal(`${configPath} states checksum 0x${container.trailerChecksum.toString(16)} and its bytes `
      + `give 0x${computed.toString(16)}: it is damaged, and the remote would refuse to boot it`);
  }
  say(`${configPath}: ${wanted.length} bytes, trailer checksum `
    + `0x${computed.toString(16)}, which recomputes`);

  // **A check the remote does not make, which is exactly why it is here.** An action list is
  // spooled into a ring of forty instructions and every push into a full ring is discarded without
  // a word, so a config that asks for more runs and quietly does less than it says.
  try {
    assertQueueFits(container);
  } catch (error) {
    if (!(error instanceof QueueError)) throw error;
    throw new ConfigWriteRefusal(`${configPath} overflows the remote's action queue: ${error.message}. The remote would `
      + 'accept it and silently drop instructions, so it is refused here');
  }
  // **The second silent one, and ours produced it.** The firmware sizes the state variable storage
  // from base slot 13's `narrow` and `wide` and paints `0xFE` over everything above it at each boot,
  // while the seeding loop runs over `count`. So a config whose header does not add up carries
  // variables that are seeded and then erased, with no error anywhere.
  try {
    assertStateTableConsistent(container);
  } catch (error) {
    if (!(error instanceof StateTableError)) throw error;
    throw new ConfigWriteRefusal(`${configPath} has an inconsistent state variable table: ${error.message}. The remote `
      + 'would accept it and overwrite those variables at every boot, so it is refused here');
  }
  const worst = worstQueueRun(container);
  if (worst !== undefined) {
    say(`deepest action list: ${worst.peak} of ${ACTION_QUEUE_INSTRUCTIONS} queue `
      + `slots, at list ${worst.list}`);
  }

  // With no record the region is read off the remote later, and reaches at most the writable ceiling of the model's
  // architecture, so a configuration that runs past it is refused here, before anything is opened.
  if ('unrecorded' in request) {
    const { architecture } = CONFIG_WRITE_MODELS[unrecordedTarget(request).model];
    const room = WRITABLE_CEILING[architecture]! - CONFIG_REGION_BASE[architecture]!;
    if (wanted.length > room) {
      throw new ConfigWriteRefusal(`the config is ${wanted.length} bytes and the region a write may reach holds ${room}, `
        + 'so no write takes it. Refusing before anything is opened.');
    }
  } else if (wanted.length > dump.length) {
    throw new ConfigWriteRefusal(`the config is ${wanted.length} bytes and ${dumpName} covers ${dump.length}: the dump has `
      + 'to reach at least as far as the config, since the blocks past its end are still erased');
  }

  return { wanted, stampedAt };

}

/** What `identifyTheUnit` takes. */
interface UnitCheck {
  readonly request: AnyConfigWrite;
  readonly step: (at: ConfigWriteStep) => void;
  readonly remote: HarmonyRemote;
  readonly targets: Readonly<Record<number, readonly Target[]>>;
  readonly records: UnitRecords;
}

/**
 * **Which unit is on the cable, read off it**: the leftovers drained, the version read, the unit chosen among the
 * targets by the architecture the remote states and the region read named, the firmware build against the model's,
 * `invalidate: false` refused where the drop is required, the unit's record, then its identity block read and
 * `assertUnitIsPermitted`.
 */
async function identifyTheUnit(check: UnitCheck): Promise<IdentifiedUnit> {

  const {
    request,
    step,
    remote,
    targets,
    records,
  } = check;
  const say = request.say;
  const adopted = 'adopted' in request ? request.adopted : undefined;
  const unrecorded = 'unrecorded' in request;
  const dumpName = regionOf(request).name;
  const commit = request.commit;
  const invalidate = request.invalidate;
  // A user's own remote, by its record or with none, is held to the builds and the model in a dry run as well, since a
  // dry run there is how an application asks whether a write would go through.
  const usersOwn = adopted !== undefined || unrecorded;

  // A previous session that died mid read leaves the remote streaming, and the first question
  // asked here would be answered with its leftovers.
  await remote.drainLeftovers();
  const versionBytes = await remote.getVersion();
  const architecture = architectureFromVersion(versionBytes);
  if (architecture === undefined) {
    throw new ConfigWriteRefusal('the remote did not say which architecture it is');
  }
  const identity = readVersion(versionBytes);
  say(`firmware ${identity.firmware}, flash id ${identity.flash}, `
    + `architecture ${architecture}, skin ${identity.skin}`);

  const candidates = targets[architecture];
  if (candidates === undefined) {
    throw new ConfigWriteRefusal(`architecture ${architecture} has no unit this may write to `
      + `(${Object.entries(targets).map(([a, t]) => `${a}: ${t.map((one) => one.name).join(' or ')}`).join(', ')})`);
  }
  const unit = candidates.find((one) => one.regions.has(dumpName));
  if (unit === undefined) {
    throw new ConfigWriteRefusal(`${dumpName} is not one of the region reads of an architecture ${architecture} `
      + `unit (${candidates.map((one) => `${one.name}: ${[...one.regions].join(', ') || 'none registered yet'}`).join('; ')}). `
      + "Refusing rather than comparing one unit against another's content.");
  }
  const model: ConfigWriteModel = CONFIG_WRITE_MODELS[unit.model];
  // **With no record, the skin is the model check**: the architecture chose the target, and the 600, 650, 665 and 700
  // share one, so the skin the version block states has to be one of the model's printings. Before the build, since
  // a remote of another model is refused before anything else is asked of it.
  if (unrecorded && capabilitiesOf(identity.skin)?.name !== unit.model) {
    const named = capabilitiesOf(identity.skin)?.name;
    throw new ConfigWriteRefusal(`the remote reports skin ${identity.skin}, `
      + `${named === undefined ? 'no model this writes' : `a ${named}`}, and this configuration is for a ${unit.model}. `
      + 'Nothing was erased or written');
  }
  // A bench unit's dry run may read a remote on a build not read, which is how a new build is looked at; a user's
  // own remote is refused in a dry run as well, since a dry run there is how an application asks whether a write
  // would go through.
  if ((commit || usersOwn) && !model.sequenceReadOn.includes(identity.firmware)) {
    throw new ConfigWriteRefusal(`${unit.name} reports firmware ${identity.firmware}, and the cache drop and the `
      + `restart this sends have been read in ${model.sequenceReadOn.length === 0 ? 'no build of it yet'
        : `build ${model.sequenceReadOn.join(' and ')} only`}, ${ConfigWriteRefusal.BUILD_NOT_READ}`);
  }
  // Safe mode is a program of its own that reports its own version, and on the Harmony 600, 650 and 665 that version
  // is the string of an application build the list above names. Its cache drop is not read, so a remote in safe mode
  // is refused as a build not read is, `reference/architectures/harmony-600-650-700/firmware.md`, "What safe mode
  // answers on USB".
  if ((commit || usersOwn) && identity.softwareType === SOFTWARE_TYPE_SAFE_MODE) {
    throw new ConfigWriteRefusal(`${unit.name} is in safe mode, firmware ${identity.firmware}, and the cache drop and `
      + `the restart this sends have not been read in safe mode, ${ConfigWriteRefusal.BUILD_NOT_READ}`);
  }
  // Before the unit check and before any comparison, so that a run which would leave the remote reading
  // a region while it is erased stops having read nothing but the version and the identity. Not only on
  // a commit: a dry run that says what a commit would do should not describe a sequence this refuses.
  if (!invalidate && model.dropRequired !== undefined) {
    throw new ConfigWriteRefusal(`--no-invalidate is refused for ${unit.name}: ${model.dropRequired}`);
  }
  const stored = records.text(unit.label);
  if (stored === undefined && !unrecorded) {
    // The records are the caller's, so where they are kept is the caller's own words, `UnitRecords.where`.
    throw new ConfigWriteRefusal(`the records hold no identity for ${unit.label}, so nothing `
      + 'can say whether the remote on the cable is the one this may write to. Two remotes of one '
      + `model enumerate identically. Its record belongs at ${records.where(unit.label)}`);
  }
  const identityBlock = await remote.readUnitIdentity();
  // **With no record, the unit this write may write is the one read off the cable**, `UnrecordedConfigWrite`: the
  // rail below and every command's permission then hold the remote to that block. One that tells no unit apart is
  // refused in plain words first, as an adoption refuses it, since the rail's own refusal speaks of a record.
  if (unrecorded && !identifiesAUnit(identityBlock)) {
    throw new ConfigWriteRefusal('the remote\'s identity carries no per unit value, so nothing could tell it from '
      + 'another remote of its model while it is written. Nothing was erased or written');
  }
  const permitted = stored === undefined ? identityBlock : unitIdentityFromText(stored);
  assertUnitIsPermitted({ identityBlock, permittedUnit: permitted });
  say(`unit identity ${unitIdentityText(identityBlock).slice(0, 8)}..., which `
    + (unrecorded ? 'is held to itself: with no record, any unit of the model is written'
      : `matches ${adopted === undefined ? `the recorded ${unit.label}` : 'the adoption record'}`));
  step({ step: 'identified', unit: unit.name });

  const identified: IdentifiedUnit = {
    versionBytes,
    architecture,
    identity,
    unit,
    model,
    permitted,
    identityBlock,
  };

  return identified;

}

/**
 * **The delays the remote saved, handed to `ConfigWrite.onSavedDelays`**, on a remote that keeps a settings store,
 * once the unit is identified and before anything is compared.
 */
async function readSavedDelays(
  request: AnyConfigWrite,
  remote: HarmonyRemote,
  identified: IdentifiedUnit,
): Promise<void> {

  const say = request.say;
  const { architecture, identity } = identified;

  // The delays the remote saved, read before anything else is asked of it, since the restore at the new
  // configuration's first start erases every one no device of it reads back.
  if (request.onSavedDelays !== undefined && DELAY_TABLES[architecture] !== undefined) {
    // A build whose tables nobody read refuses here in plain words, before any read; `delayTablesOf` throws a plain
    // `Error` for it, whose message is the reason.
    let tables: DelayTables | undefined;
    let read: SavedDelaysRead = { slots: [] };
    try {
      tables = delayTablesOf(architecture, identity.firmware);
    } catch (error) {
      read = { notRead: (error as Error).message };
      say(`saved delays not read: ${read.notRead}`);
    }
    if (tables !== undefined) {
      const settings = new Map<number, number>();
      for (const first of [tables.powerOn, tables.interDevice]) {
        for (let setting = first; setting < first + 4 * tables.slots; setting += 1) {
          settings.set(setting, await remote.readSetting(setting));
        }
      }
      read = { slots: delaySlots(settings, tables) };
      say(`saved delays: ${read.slots.length === 0 ? 'none' : read.slots
        .map((one) => `${one.table} key ${one.key} ${one.value} tenths`)
        .join(', ')}`);
    }
    try {
      request.onSavedDelays(read);
    } catch {
      // An observer never stops a write.
    }
  }

}

/**
 * **The battery, handed to `ConfigWrite.onBattery`**, on a build whose answer to the battery detail is read, once the
 * unit is identified and before anything is compared. A read that fails is said and handed over as nothing: the
 * reading is a warning for a person, and a write is never stopped for want of one. Nothing is erased before the
 * compare that follows, and a late answer to this read would fail that compare's first read in its own words, so going
 * on cannot write on a misread.
 */
async function readTheBattery(
  request: AnyConfigWrite,
  remote: HarmonyRemote,
  identified: IdentifiedUnit,
): Promise<void> {

  const say = request.say;
  const { architecture, identity } = identified;
  const firmware = identity.firmware;

  if (request.onBattery === undefined || batteryCutOffOf(architecture, firmware) === undefined) return;

  let millivolts: number;
  try {
    const bytes = await remote.readHardwareFeature(HARDWARE_FEATURE_BATTERY);
    millivolts = ((bytes[0] ?? 0) << 8) | (bytes[1] ?? 0);
  } catch (error) {
    say(`battery not read: ${(error as Error).message}`);
    return;
  }

  say(`battery: ${millivolts} mV`);

  try {
    request.onBattery({
      millivolts,
      architecture,
      firmware,
    });
  } catch {
    // An observer never stops a write.
  }

}

/**
 * **What a person changed on a running Harmony One, handed to `ConfigWrite.onLiveSettings`**, once the unit is
 * identified and its battery read, before anything is compared: `readOneLiveSettings` over the configuration `region`
 * holds, the caller's or the one read off a remote with no record, which says where the Assistant's switch is. The version is the one already read, so the remote is asked only
 * for bytes of data memory. A read that fails is handed over as its reason and the write goes on, as the battery's: a
 * late answer to one of these reads would fail the compare's first read in its own words, so going on cannot write on a
 * misread.
 */
async function readLiveSettings(
  request: AnyConfigWrite,
  remote: HarmonyRemote,
  identified: IdentifiedUnit,
  region: Uint8Array,
): Promise<void> {

  const say = request.say;
  const { architecture, identity, versionBytes } = identified;

  if (request.onLiveSettings === undefined || architecture !== ONE_ARCHITECTURE) return;

  // A region that holds no configuration is a remote that runs none of its own, so it has no Options a person could
  // have changed, and nothing is handed over.
  let held: Container;
  try {
    held = parse(region);
  } catch (error) {
    say(`settings on the remote not read: the backup holds no configuration, ${(error as Error).message}`);
    return;
  }

  let read: LiveSettingsRead;

  if (ONE_LIVE_ADDRESSES[identity.firmware] === undefined) {
    read = { notRead: `where firmware ${identity.firmware} keeps its settings is not read` };
  } else {
    try {
      const reader = {
        getVersion: async () => versionBytes,
        readRam: (dataAddress: number) => remote.readRam(dataAddress),
      };
      read = {
        live: await readOneLiveSettings(reader, held),
        held,
      };
    } catch (error) {
      read = { notRead: (error as Error).message };
    }
  }

  say('notRead' in read
    ? `settings on the remote not read: ${read.notRead}`
    : `settings on the remote: sounds ${read.live.screenSounds ? 'on' : 'off'}, sensitivity `
      + `${read.live.screenSensitivity ?? 'none'}, clock ${read.live.time ?? 'no time'}`);

  try {
    request.onLiveSettings(read);
  } catch {
    // An observer never stops a write.
  }

}

/** Where the architecture's configuration region starts, its erase block and its writable ceiling. */
function writeTargetOf(architecture: number): {
  readonly base: number;
  readonly blockSize: number;
  readonly ceiling: number;
} {

  const base = CONFIG_REGION_BASE[architecture];
  const blockSize = ERASE_BLOCK_SIZE[architecture];
  const ceiling = WRITABLE_CEILING[architecture];
  if (base === undefined || blockSize === undefined || ceiling === undefined) {
    throw new ConfigWriteRefusal(`architecture ${architecture} has no write target`);
  }

  return { base, blockSize, ceiling };

}

/**
 * The compatibility gate, and here it has something to compare only sometimes.
 *
 * A container that came off a remote carries no XML wrapper and states none of the six fields,
 * so a config derived from one states none either and the gate reports zero compared. That is
 * the truth about the input rather than a pass, and it is printed so nobody assumes otherwise.
 * A config that arrived as a file from Logitech's service does carry them, and then this is the
 * check that refuses a config built for a different remote.
 */
function compatibilityAccount(run: WriteRun): StatedVersion {

  const { say } = run;
  const { identity } = run.identified;
  const statedVersion: StatedVersion = {};
  const comparison = compareIntendedVersion(statedVersion, identity);
  say(`compatibility: ${comparison.compared} of ${comparison.fields.length} `
    + `fields stated by the config`
    + (comparison.compared === 0
      ? ', so there is nothing to compare: this container carries no wrapper'
      : `, ${comparison.mismatched.length} disagreeing`));

  return statedVersion;

}

/**
 * Read the whole container off the remote and refuse unless it is the file, byte for byte.
 *
 * **One derivation with two callers**, which is why it is a function rather than two copies: it is
 * the post write check that no per block read back can make, and it is the drop only control's
 * precondition, where its job is to establish what the remote holds before a control changes
 * anything about it.
 *
 * @privateRemarks
 * **Through `readConfig` rather than a loop of `readFlash`.** A read of the range by hand failed at
 * 24304 bytes with a chunk out of sequence, a transient of the host: HIDAPI's macOS backend holds about 31 input
 * reports and discards the oldest, so a consumer that stalls loses a run. Both blocks had
 * already been written and verified, so the write was fine and the verification was not, which
 * is the worst way round to fail. `readConfig` retries a window, because a read is idempotent.
 */
async function containerMatchesTheFile(run: WriteRun): Promise<void> {

  const {
    say,
    remote,
    productId,
    wanted,
    configPath,
  } = run;

  say('reading the configuration back to compare with the file');
  const reread = await readConfig(remote, profileFor(productId));
  if (reread.retries > 0) {
    say(`${reread.retries} window(s) had to be asked for again`);
  }
  const back = reread.bytes;
  if (back.length !== wanted.length) {
    throw new ConfigWriteRefusal(`the remote now holds ${back.length} bytes and the file is `
      + `${wanted.length}: a same length edit cannot change a container's length`);
  }
  const wrong = firstDifference(back, wanted);
  if (wrong !== undefined) {
    throw new ConfigWriteRefusal(`the configuration read back differs from ${configPath} at offset `
      + `0x${wrong.toString(16)}: 0x${back[wrong]!.toString(16)} on the device, `
      + `0x${wanted[wrong]!.toString(16)} in the file`);
  }
  say('the whole configuration reads back byte for byte identical to the file. '
    + "A config we produced is on the remote.");

}

/**
 * Read the staged install's status byte, report it, and refuse unless it is 0, on a model that has
 * one, `ConfigWriteModel.installStatusAt`. A no op elsewhere.
 *
 * **Two bytes from the status's address and not one**, the status and its neighbour, so that every
 * read here is an even count the way the odd count rail asks of a read of program memory. That rail is
 * about `READ_FLASH` into internal memory and `READ_MISC` selector 7 reads one byte per exchange, so
 * nothing hangs on a single byte; the even pair is kept because it costs one exchange and leaves no
 * read in this sequence that a reader has to argue is the exception. Only the first byte is judged.
 *
 * `readRam` is the path `read-ram.ts` uses, and it takes the value from the byte of the reply the
 * architecture puts it in, which `getVersion` has already pinned for this handle above.
 */
async function installStatusIsClear(
  run: WriteRun,
  moment: 'before the first erase' | 'before the restart',
): Promise<void> {

  const { say, remote } = run;
  const { model, unit } = run.identified;

  const at = model.installStatusAt;
  if (at === undefined) return;
  const status = await remote.readRam(at);
  const neighbour = await remote.readRam(at + 1);
  say(`install status at data 0x${at.toString(16)} ${moment}: ${status} `
    + `(0x${(at + 1).toString(16)} holds ${neighbour})`);
  if (status === 0) return;
  throw new ConfigWriteRefusal(moment === 'before the first erase'
    ? `the staged install status at data 0x${at.toString(16)} reads ${status}, and on ${unit.name} the `
      + 'restart a write ends with installs firmware over the application whenever it is not 0. Nothing '
      + 'was erased or written. Do not restart the remote over USB; report the value before going on'
    : `the configuration is written and reads back identical to the file, and the restart is withheld: `
      + `the staged install status at data 0x${at.toString(16)} reads ${status}, and on ${unit.name} `
      + 'E1 02 with that byte set erases the application and copies 64 KiB over it. Leave the remote '
      + 'as it is, running on its built in configuration, and report the value. A battery pull restarts '
      + 'it without an install, since the bootloader clears the request after any reset but the RESET '
      + 'instruction; decide that step once the value is understood, and do not run this write again');

}

/**
 * A range of flash, read in transfers the announce's count field can state; `readBlock` is one erase block of it,
 * and the fast path's few bytes, `identityOf`, and the blocks it lands in on a remote that differs, `liveExtent`,
 * are read through it too.
 *
 * **Each transfer is asked for again on a failure, through the shared `readFlashWindow`**, since
 * the first commit of an 885 configuration with a composed device stopped here: a `flash chunk out of sequence` during the
 * compare before the first erase ended the run with nothing written, as such breaks had ended region
 * reads on both bench 885s. Every read this helper makes is a read,
 * whether it is the compare before an erase, a neighbour check or the read back after a write, so asking
 * again is safe; the bound and the reasoning are `readwindow.ts`'s. Each retry is reported, because a
 * write whose read back needed a second go is one to know about.
 */
async function readRange(
  run: WriteRun,
  address: number,
  count: number,
): Promise<Uint8Array> {

  const { say, remote } = run;

  const out = new Uint8Array(count);
  for (let done = 0; done < count; done += MAX_TRANSFER) {
    const length = Math.min(MAX_TRANSFER, count - done);
    const { bytes } = await readFlashWindow(remote, address + done, length, (retry) => {
      say(`read of 0x${retry.at.toString(16)} asked for again (attempt ${retry.attempt}): ${String(retry.error)}`);
    });
    if (bytes.length !== length) {
      throw new ConfigWriteRefusal(`read ${bytes.length} of ${length} bytes at 0x${(address + done).toString(16)}`);
    }
    out.set(bytes, done);
  }
  return out;

}

/** One erase block of flash, `readRange`. */
const readBlock = (run: WriteRun, address: number): Promise<Uint8Array> => readRange(run, address, run.blockSize);

/** How the run ended, with what the unit check found and whether the restart went out by now. */
function resultOf(
  run: WriteRun,
  outcome: ConfigWriteResult['outcome'],
  blocks: readonly number[],
  changedBytes: number,
): ConfigWriteResult {

  const { stampedAt } = run;
  const { architecture, unit, identity } = run.identified;

  return {
    outcome,
    architecture,
    unit: unit.name,
    firmware: identity.firmware,
    ...(stampedAt === undefined ? {} : { stampedAt }),
    blocks,
    changedBytes,
    restarted: run.resetSent,
  };

}

/**
 * **The plan, and the compare that makes it safe**: what the region should hold afterwards, which blocks differ,
 * each bounded, and how each is written; and before any of it is erased, the compare that establishes the remote
 * holds `dump`, as `compare` says. `full` is every block the full sequence compares; `remains`, on the fast path once
 * the remote's identity matched the record's, only the bytes of each block to erase that lie past the configuration's
 * end, `coveredEnd`; `none`, once the blocks the write lands in were just read off the remote, which is what they
 * hold by construction; `unread`, with no backup, `WriteRun.noBackup`, where nothing is compared and every block the
 * new configuration lands in is written, since what the remote holds in them is not known. Resolves with the result
 * instead where the run ends here, with nothing to write; throws
 * `BackupNotCurrent` where the remote does not hold `dump`, which the fast path answers as
 * `AdoptedConfigWrite.whenTheRemoteDiffers` says.
 */
async function planOn(
  run: WriteRun,
  compare:
    | 'full'
    | 'remains'
    | 'none'
    | 'unread',
  coveredEnd: number,
): Promise<ConfigWriteResult | WritePlan> {

  const {
    say,
    step,
    adopted,
    dump,
    wanted,
    base,
    blockSize,
    ceiling,
    productId,
    dumpName,
    configPath,
    dropOnly,
    restartOnly,
  } = run;
  const { architecture } = run.identified;

  /**
   * What the region should hold afterwards: the dump, with the config laid over its front.
   *
   * Past the config's end the dump's own bytes are kept, which is what makes a **shorter** config
   * safe to write: the tail of the last block it lands in is not part of the container and has to
   * be reproduced rather than invented. A config longer than the dump was refused above.
   */
  const target = Uint8Array.from(dump);
  target.set(wanted, 0);

  // Which blocks differ, which is the arithmetic that decides what gets erased. In `rehearsal.ts`
  // with a test, because a boundary read the wrong way erases one block of a pair and leaves the
  // other holding the old byte, and every per block read back would still pass.
  //
  // **With no backup, every block the new configuration lands in**: the record's copy is not what the remote holds,
  // since nothing compared them, so a block that looks the same in the copy may hold anything on the remote, and the
  // only way to know it holds the new configuration is to write it.
  const blocks = compare === 'unread'
    ? Array.from({ length: Math.ceil(wanted.length / blockSize) }, (_, k) => base + k * blockSize)
    : blocksDiffering(dump, target, base, blockSize);

  // **Through the adoption door, the configuration the record says the remote holds is compared whole**, every
  // block of it this write will not erase, exactly and before anything is erased: a remote whose configuration was
  // changed since, by Logitech's software or by a restore, is not the remote the record describes, so it is refused
  // here, before the nothing to write below can claim a remote holds what it was never asked. The blocks this write
  // erases are compared by the loop further down, which also recognises a write of this file left unfinished.
  //
  // **Why not the whole region the record holds.** It reaches the writable ceiling, megabytes of blocks past the
  // configuration that the remote runs nothing from; reading every one of them at every sync would cost a whole
  // backup's read each time and protect nothing a write touches, since a block past the configuration is compared
  // the moment a write erases it. A remote changed by another program states a different configuration in its
  // first block, which is always inside the extent compared here.
  //
  // The extent is the configuration's own length, from its header in the record's copy, rounded up to whole blocks;
  // a copy whose header cannot be read is compared whole, so a doubt costs a read and never skips one. A bench
  // unit's write compares only the blocks it erases, as it always has.
  const untouched: number[] = [];
  if (adopted !== undefined && compare === 'full') {
    let extent = dump.length;
    try {
      const held = parseHeader(dump.subarray(0, HEADER_PROBE), profileFor(productId));
      extent = Math.min(dump.length, Math.ceil(held.length / blockSize) * blockSize);
    } catch {
      // Compared whole, as said above.
    }
    for (let offset = 0; offset < extent; offset += blockSize) {
      if (!blocks.includes(base + offset)) untouched.push(base + offset);
    }
  }
  // The fast path's compare once the identity matched reads only the blocks that reach past the configuration's end.
  const remainsOf = (block: number): number => Math.max(block - base, coveredEnd - (coveredEnd % 2));
  const compareTotal = compare === 'full' ? untouched.length + blocks.length
    : compare === 'remains' ? blocks.filter((block) => remainsOf(block) < block - base + blockSize).length : 0;
  for (const [k, block] of untouched.entries()) {
    say(`reading 0x${block.toString(16)} off the remote to compare, a block this write leaves as it is`);
    const live = await readBlock(run, block);
    step({ step: 'comparing', done: k + 1, total: compareTotal });
    const intended = dump.subarray(block - base, block - base + blockSize);
    const differs = firstDifference(live, intended);
    if (differs !== undefined) {
      throw new BackupNotCurrent(`the remote differs from ${dumpName} at `
        + `0x${(block + differs).toString(16)}: 0x${live[differs]!.toString(16)} on the remote, `
        + `0x${intended[differs]!.toString(16)} in the record. So ${ConfigWriteRefusal.BACKUP_NOT_CURRENT}: it was `
        + 'changed since the record was taken or last written, and nothing was written.');
    }
  }

  if (blocks.length === 0 && !dropOnly && !restartOnly) {
    say('the config is byte identical to the dump: there is nothing to write');
    return resultOf(run, 'nothing to write', blocks, 0);
  }
  // **The drop only control wants exactly this case**, and that is the point rather than a leniency: the
  // control sends a command to a remote whose configuration is already the file, so a run with
  // blocks to write would be measuring the drop and the write together, which is the confusion it
  // exists to resolve. Everything below then loops over an empty plan and the dump comparison
  // measures nothing, so the precondition that matters is the container read the branch performs.
  if ((dropOnly || restartOnly) && blocks.length !== 0) {
    throw new ConfigWriteRefusal(`${dropOnly ? '--drop-only' : '--restart-only'} wants a remote that already `
      + `holds ${configPath}, and `
      + `${blocks.length} block(s) differ from ${dumpName}. Write it first, or name the dump and `
      + 'config that match what is on the device.');
  }
  // With no backup nothing says which bytes differ, so the count is the configuration's own: every byte of it is
  // written.
  const changedBytes = compare === 'unread' ? wanted.length
    : [...dump].reduce((n, b, at) => (b === target[at] ? n : n + 1), 0);
  const listed = blocks.map((b) => `0x${b.toString(16)}`).join(', ');
  say(compare === 'unread'
    ? `with no backup, every block of the configuration is written, ${wanted.length} bytes in `
      + `${blocks.length} block(s): ${listed}`
    : `${changedBytes} byte(s) differ from ${dumpName}, in ${blocks.length} block(s): ${listed}`);

  for (const block of blocks) {
    if (block % blockSize !== 0) throw new ConfigWriteRefusal(`0x${block.toString(16)} is not aligned`);
    if (block < base) throw new ConfigWriteRefusal(`0x${block.toString(16)} is below the config region`);
    if (block + blockSize > ceiling) {
      throw new ConfigWriteRefusal(`0x${block.toString(16)} runs past the writable ceiling `
        + `0x${ceiling.toString(16)}, below which the stored application firmware sits`);
    }
    if (block - base + blockSize > dump.length) {
      throw new ConfigWriteRefusal(`block 0x${block.toString(16)} ${ConfigWriteRefusal.BACKUP_TOO_SHORT}, `
        + `${dumpName}, so the bytes the erase would destroy are not known, and nothing was written`);
    }
  }

  const flashSize = NOMINAL_FLASH_SIZE[architecture];
  const plans = blocks.map((block) => {
    const offset = block - base;
    const transfers = transfersFor(block, blockSize);
    return {
      block,
      offset,
      intended: dump.subarray(offset, offset + blockSize),
      content: target.slice(offset, offset + blockSize),
      neighbours: flashSize === undefined ? [] : neighbourBlocks(block, blockSize, flashSize),
      transfers,
      packets: reportCount(transfers),
    };
  });

  // **Read and compare every block before erasing any of them.** Not per block as it goes: a
  // second block that turns out not to match the dump would be discovered with the first already
  // rewritten, which is the one state this sequence must not create.
  let interrupted = 0;
  // Counted on from the blocks the adoption door compared above, none for a bench unit.
  let compared = untouched.length;
  for (const plan of compare === 'full' ? plans : []) {
    say(`reading 0x${plan.block.toString(16)} off the remote to compare`);
    const live = await readBlock(run, plan.block);
    compared += 1;
    step({ step: 'comparing', done: compared, total: compareTotal });
    const differs = firstDifference(live, plan.intended);
    // **A block an earlier run erased and did not finish writing is known content too**, which the
    // failure message promised and this compare did not deliver until 3 September 2026:
    // the first write that added a device timed out half way through its first block, and the
    // rerun the message asked for refused, because the block matched neither the dump nor the
    // file. Flash only clears bits and a report lands whole, so an interrupted write leaves every
    // byte either what this file puts there or erased, and nothing else. That state is recognised
    // byte by byte rather than as a prefix, since a byte the file wants at 0xff cannot say which.
    //
    // **A block that is entirely erased is the same case and was refused until 4 September 2026**,
    // when a run failed between the erase and the first data report and left exactly that. The
    // `some` clause was there to stop an all ones block being read as an interrupted write, on the
    // reasoning that it says nothing about which file had been going in. That reasoning is wrong
    // twice over: erased flash is the one state where **nothing** is at risk, since an erase
    // destroys nothing that is not already gone, and refusing it is what turns a recoverable run
    // into a restore from the lab. It is reported separately so the operator sees which it was.
    const erasedWhole = live.every((byte) => byte === 0xff);
    if (differs !== undefined
        && live.every((byte, k) => byte === plan.content[k] || byte === 0xff)) {
      interrupted += 1;
      say(`0x${plan.block.toString(16)} holds ${erasedWhole ? 'erased flash, so an earlier run '
        + 'erased it and wrote nothing' : 'an interrupted write of this file: this file\'s bytes '
        + 'then erased flash'}, so what an erase would destroy is known`);
      continue;
    }
    if (differs !== undefined) {
      // Said before any block was erased, since every block is compared before the first erase, so nothing was
      // written; the backup is the caller's, `dumpName` is its own name for it.
      throw new BackupNotCurrent(`the remote differs from the backup it was given, ${dumpName}, at `
        + `0x${(plan.block + differs).toString(16)}: 0x${live[differs]!.toString(16)} on the `
        + `remote, 0x${plan.intended[differs]!.toString(16)} in the backup. So ${ConfigWriteRefusal.BACKUP_NOT_CURRENT}, `
        + 'what an erase would destroy is not known, and nothing was written.');
    }
  }

  // **The bytes no checksum covers**, on the fast path once the remote's identity matched the record's: of each
  // block the write erases, the part past the configuration's end, which the remains of earlier configurations fill
  // and which the remote's own flash journal may append to on the Harmony 600, 650 and 700, from the top of the part
  // down to the configuration's end, `reference/architectures/harmony-600-650-700/memory.md`. Nothing the identity
  // says vouches for those bytes, so each such part is read and compared as the full sequence compares a block; a
  // block wholly inside the configuration is not read, since its bytes are what the identity vouches for.
  for (const plan of compare === 'remains' ? plans : []) {
    const from = remainsOf(plan.block);
    if (from >= plan.offset + blockSize) continue;
    say(`reading 0x${(base + from).toString(16)} to 0x${(plan.block + blockSize).toString(16)} off the remote to `
      + 'compare, the part of a block this write erases that lies past the configuration');
    const live = await readRange(run, base + from, plan.offset + blockSize - from);
    compared += 1;
    step({ step: 'comparing', done: compared, total: compareTotal });
    const intended = dump.subarray(from, plan.offset + blockSize);
    const differs = firstDifference(live, intended);
    if (differs !== undefined) {
      throw new BackupNotCurrent(`the remote differs from ${dumpName} at 0x${(base + from + differs).toString(16)}, `
        + `past the configuration: 0x${live[differs]!.toString(16)} on the remote, 0x${intended[differs]!.toString(16)} `
        + `in the record. So ${ConfigWriteRefusal.BACKUP_NOT_CURRENT}, and nothing was written.`);
    }
  }

  if (compare === 'unread') {
    say('nothing was compared before the erase and no backup was read, as asked: what the erase destroys inside the '
      + 'configuration is not kept anywhere');
    return { blocks, plans, changedBytes };
  }

  say(compare === 'none'
    ? 'the blocks the write lands in were read off the remote just now, so what the erase would destroy is known'
    : compare === 'remains'
      ? `the configuration ${dumpName} holds is on the remote, by its identity, and so is every byte past it of a `
        + 'block this write erases, so what the erase would destroy is known'
      : interrupted === 0
        ? `every block matches ${dumpName} byte for byte, so what the erase would destroy is known`
        : `every block matches ${dumpName} byte for byte but ${interrupted} holding an interrupted `
          + 'write of this file, so what the erase would destroy is known');

  return { blocks, plans, changedBytes };

}

/**
 * **How far the configuration the remote holds reaches**, by its own header read off it, or 0 where it holds none that
 * reads: the extent past which a write that lands on what the remote holds has nothing of that configuration to keep.
 */
async function heldLength(run: WriteRun): Promise<number> {

  const { base, productId } = run;

  try {
    return parseHeader(await readRange(run, base, HEADER_PROBE), profileFor(productId)).length;
  } catch {
    // No configuration that reads: the new configuration's own extent is what the write can erase.
    return 0;
  }

}

/**
 * **Whole blocks read off the remote from the configuration's base**, `extent` bytes of them, laid over a copy of
 * `under`, each reported as a read before the first erase, `ConfigWriteStep`'s `comparing`.
 */
async function readFromBase(
  run: WriteRun,
  under: Uint8Array,
  extent: number,
): Promise<Uint8Array> {

  const { step, base, blockSize } = run;

  const pieces = extent / blockSize;
  const live = Uint8Array.from(under);

  for (let k = 0; k < pieces; k += 1) {
    live.set(await readBlock(run, base + k * blockSize), k * blockSize);
    step({ step: 'comparing', done: k + 1, total: pieces });
  }

  return live;

}

/**
 * **The blocks the write lands in, read as the remote holds them**, on the fast path through an adoption record
 * that was asked to write a remote that differs, `AdoptedConfigWrite.whenTheRemoteDiffers`; no backup. They reach
 * as far as the new configuration or the one the remote holds, by its own header where that reads, whichever is
 * longer, so every block either could erase is known, and past them nothing is erased. Returns the record's copy
 * with those blocks in place, handed to `onDiffering` before anything is erased. `why` is the account's sentence
 * for what was found.
 */
async function liveExtent(run: WriteRun, why: string): Promise<Uint8Array> {

  const {
    request,
    say,
    dump,
    wanted,
    base,
    blockSize,
  } = run;

  // What the remote's own configuration reaches, by its header, where it holds one that reads.
  const held = await heldLength(run);

  const reach = Math.max(wanted.length, held);
  const extent = Math.min(dump.length, Math.ceil(reach / blockSize) * blockSize);
  say(`${why} The sync was asked to write it all the same, and takes no backup: the blocks it lands in, `
    + `${extent} bytes from 0x${base.toString(16)}, are read off the remote so what lies past the new `
    + 'configuration in them is written back as it is');

  const live = await readFromBase(run, dump, extent);

  // Handed over before anything is erased, so the caller can state what the remote holds once the write is whole;
  // a throw stops the write here.
  if ('adopted' in request) request.onDiffering?.(live);

  return live;

}

/**
 * **What a write with no record plans against**, `UnrecordedConfigWrite`: where the target asks for a record,
 * `UnrecordedTarget.wholeRegion`, the whole region a write may reach read off the remote before anything is erased and
 * handed to `keepRead` with what the remote said it is; otherwise nothing read, and blocks of nothing as long as the
 * new configuration, every one of which is written. Through the other two doors the region is the caller's.
 */
async function readWhatItLandsOn(run: WriteRun): Promise<Uint8Array> {

  const {
    request,
    say,
    wanted,
    base,
    blockSize,
    ceiling,
  } = run;

  if (!('unrecorded' in request)) return run.dump;

  const {
    architecture,
    identity,
    identityBlock,
    unit,
  } = run.identified;
  const room = ceiling - base;

  // **Logitech's way, where no record is asked for**: nothing is read before the erase but the bytes past the new
  // configuration in its last block, `pastTheEnd`, so the plan starts from blocks of nothing as long as the new
  // configuration, and every one of them is written. The region a write may reach holds nothing else the remote
  // runs: the stored application and the log area lie above any configuration, and the 600 family's saved settings are
  // in its processor's own flash.
  if (request.unrecorded.wholeRegion !== true) {
    say('with no record, nothing is read to compare: every block of the new configuration is written, as Logitech\'s '
      + 'software writes a remote newly attached');
    return new Uint8Array(Math.min(room, Math.ceil(wanted.length / blockSize) * blockSize));
  }

  const extent = room;

  say(`with no record, the whole region a write may reach, ${extent} bytes from 0x${base.toString(16)}, is read off `
    + 'the remote before anything is erased, for the record of what it holds after the write');

  const region = await readFromBase(run, new Uint8Array(extent), extent);

  // Handed over before anything is erased, as the one copy of it; a throw stops the write here with nothing written.
  request.keepRead?.({
    // The target of this door is one of `ADOPTED_CONFIG_WRITE_MODELS`, `unrecordedTarget`, which its type does not carry.
    model: unit.model as AdoptedConfigWriteModelName,
    architecture,
    skin: identity.skin,
    firmware: identity.firmware,
    identity: Uint8Array.from(identityBlock),
    region: Uint8Array.from(region),
    whole: extent === room,
  });

  return region;

}

/**
 * **The bytes past the new configuration in the last block it lands in, read as the remote holds them**, with no
 * backup, `AdoptedConfigWrite.checks` of `none`: the one read before the erase, so that what lies there, the remains
 * of an earlier configuration or what the remote appends there on its own, is written back as it was and nothing
 * outside the configuration changes. Returns the record's copy with those bytes in place, handed to `onDiffering`
 * before anything is erased. A configuration that ends on a block's edge reads nothing.
 */
async function pastTheEnd(run: WriteRun): Promise<Uint8Array> {

  const {
    request,
    say,
    dump,
    wanted,
    base,
    blockSize,
  } = run;

  // From a whole word, the rail every read is held to; the one byte of the configuration that may come with it is
  // written over by the configuration anyway.
  const from = wanted.length - (wanted.length % 2);
  const to = Math.min(dump.length, Math.ceil(wanted.length / blockSize) * blockSize);
  const live = Uint8Array.from(dump);

  if (from < to) {
    say(`no backup was asked for: of the blocks the write lands in, only 0x${(base + from).toString(16)} to `
      + `0x${(base + to).toString(16)}, past the new configuration, is read, so it is written back as the remote `
      + 'holds it');
    live.set(await readRange(run, base + from, to - from), from);
  } else {
    say('no backup was asked for, and the new configuration ends on a block\'s edge, so nothing is read before the '
      + 'erase');
  }

  // Handed over before anything is erased, so the caller can state what the remote holds once the write is whole.
  if ('adopted' in request) request.onDiffering?.(live);

  return live;

}

/**
 * Where the fast path found the remote differing from its record: the write stops with `RemoteDiffers`, nothing
 * erased, unless the request asked to write it all the same, when it goes on from what the remote holds,
 * `liveExtent`.
 */
async function differing(run: WriteRun, why: string): Promise<Uint8Array> {

  const { request, say } = run;

  const goOn = 'adopted' in request && request.whenTheRemoteDiffers === 'write';
  if (!goOn) {
    say(`${why} So the remote does not hold what its record says, and nothing was written`);
    throw new RemoteDiffers(`${why} So the remote does not hold what its adoption record says, and nothing was written`);
  }
  return liveExtent(run, why);

}

/**
 * **What the write erases, and the compare before it**: on the full sequence `planOn` with the full compare; on the
 * fast path the few bytes that say which configuration the remote holds read first, and the plan's compare chosen by
 * what they show. Where the remote differs from its record, `run.dump` becomes what `differing` read.
 */
async function planTheWrite(run: WriteRun): Promise<ConfigWriteResult | WritePlan> {

  const {
    say,
    step,
    adopted,
    base,
    fast,
    noBackup,
  } = run;

  // **With no record and a record asked for**, `UnrecordedTarget.wholeRegion`: the whole region was read off the remote
  // just now, so it is what the remote holds by construction, and only the blocks that differ from it are written.
  if ('unrecorded' in run.request && !noBackup) return planOn(run, 'none', 0);

  // **No backup**, through an adoption record with `AdoptedConfigWrite.checks` of `none`, or with no record and none
  // asked for: nothing is compared, so the plan is every block the new configuration lands in, written over what the
  // remote holds there.
  if (noBackup) {
    run.dump = await pastTheEnd(run);
    return planOn(run, 'unread', 0);
  }

  // **The fast path, through an adoption record only**, `AdoptedConfigWrite.checks`: whether the remote holds what the
  // record says is read off the few bytes that say which configuration it holds, before any block is planned. Every
  // other write, a bench unit's among them, plans with the full compare, as it always has.
  let planned: ConfigWriteResult | WritePlan;
  if (!fast) {
    planned = await planOn(run, 'full', 0);
  } else {

    const known: ContentIdentity | { readonly none: string } = adopted?.unfinished === true
      ? { none: 'a write through the record began and is not whole, and only the full compare recognises its blocks' }
      : identityOf(run.dump);
    let compare: 'full' | 'remains' | 'none' = 'full';

    if ('none' in known) {
      say(`the record's copy is not compared by its identity, since ${known.none}: every block is compared, as the `
        + 'full sequence compares it');
    } else {
      compare = 'remains';
      for (const [k, range] of known.ranges.entries()) {
        const live = await readRange(run, base + range.start, range.end - range.start);
        step({
          step: 'comparing',
          done: k + 1,
          total: known.ranges.length,
        });
        const differs = firstDifference(live, run.dump.subarray(range.start, range.end));
        if (differs !== undefined) {
          const at = base + range.start + differs;
          run.dump = await differing(run, `the remote's ${range.what} differs from the record's at 0x${at.toString(16)}: it `
            + 'holds another configuration than the record says.');
          compare = 'none';
          break;
        }
      }
    }

    if (compare === 'remains' && !('none' in known)) {
      const read = known.ranges.reduce((n, range) => n + range.end - range.start, 0);
      say(`the configuration's ${known.ranges.map((range) => range.what).join(', ')} read off the remote are the `
        + `record's, ${read} bytes, so it holds the configuration the record says: no block of it is read to compare`);
    }

    try {
      planned = await planOn(run, compare, 'none' in known ? 0 : known.end);
    } catch (error) {
      if (!(error instanceof BackupNotCurrent) || compare === 'none') throw error;
      run.dump = await differing(run, error.message);
      planned = await planOn(run, 'none', 0);
    }

  }

  return planned;

}

/**
 * **Whether the reads around each erase are left out**, and the plan said in the account: the words naming the model,
 * build and flash part an erase was shown to stay inside its block on, or undefined where every erase is measured
 * against both neighbours.
 */
function eraseReadsLeftOut(run: WriteRun, plans: readonly BlockPlan[]): string | undefined {

  const {
    say,
    fast,
    blockSize,
  } = run;
  const { model, identity, unit } = run.identified;

  // **The reads around each erase, by the table of demonstrated pairs**, `ConfigWriteModel.eraseShownOn`: on the fast
  // path, a model on a build and a flash part a bench write has shown an erase stays inside its block on is written
  // without them, and every other, and every write of the full sequence, measures each erase against both neighbours.
  // The part is what the remote reports on the cable, never what its model is assumed to carry.
  const pairs = model.eraseShownOn ?? [];
  const shown = fast && pairs.some((pair) => pair.firmware === identity.firmware && pair.flash === identity.flash)
    ? `the ${unit.model} on firmware ${identity.firmware} with flash part ${identity.flash}`
    : undefined;
  // A build shown on another part is said in the account, since that is the case the part was added to the table
  // for: the reads stay, and a reader of the journal sees why.
  if (fast && shown === undefined && pairs.some((pair) => pair.firmware === identity.firmware)) {
    say(`an erase was shown to stay inside its block on firmware ${identity.firmware} with flash part `
      + `${pairs.filter((pair) => pair.firmware === identity.firmware).map((pair) => pair.flash).join(' or ')} only, `
      + `and this remote reports ${identity.flash}: every erase is measured against both neighbours`);
  }

  for (const plan of shown === undefined ? plans : []) {
    if (plan.neighbours.length !== 2) {
      say(`0x${plan.block.toString(16)}: only ${plan.neighbours.length} `
        + 'neighbouring block(s) can be checked');
    }
  }
  const totalPackets = plans.reduce((n, p) => n + p.packets, 0);
  say(shown === undefined
    ? `plan: per block, read the neighbours, erase 0x${blockSize.toString(16)} `
      + `bytes, check the neighbours again, write it back and read it back. `
      + `${plans.length} erase(s), ${totalPackets} reports in total`
    : `plan: per block, erase 0x${blockSize.toString(16)} bytes, write it back and read it back; an erase stays `
      + `inside its block on ${shown}, so no neighbour is read. ${plans.length} erase(s), ${totalPackets} `
      + 'reports in total');

  return shown;

}

/**
 * **The commit begins**: the first write switch asked, a stop honoured for the last time, the stamped file handed to
 * the caller, and the permission every command that changes the remote carries.
 */
function beginTheCommit(run: WriteRun, statedVersion: StatedVersion): WritePermission {

  const {
    request,
    say,
    stampedAt,
    wanted,
    configPath,
    dump,
  } = run;
  const {
    architecture,
    versionBytes,
    identityBlock,
    permitted,
  } = run.identified;
  const stamped = stampedAt !== undefined;

  assertFirstWriteAllowed();
  // The one point a stop is honoured: every read and compare is done and nothing has changed the remote.
  if (request.stop?.aborted === true) {
    say('stopped as asked, before the first command that changes the remote: nothing was written');
    throw new ConfigWriteStopped('stopped before anything was written');
  }
  // Saved before the first command that changes the remote, so that whatever happens next the caller
  // holds the bytes the remote is being given, and a rerun can find them. The account says so.
  if (stamped) {
    request.saveStamped(wanted);
    say(`saved the stamped configuration over ${configPath}`);
  }
  const permission = {
    architecture,
    configLength: dump.length,
    // Measured, block by block, in the loop above. **On a drop only run there are no blocks
    // and this is measured by something else**: the config is byte identical to the dump, checked
    // above, and the branch below reads the whole container off the remote and compares it before
    // sending anything. That is a stronger statement than the block loop makes, not a weaker one,
    // and nothing is erased either way.
    originalDumpVerified: true,
    intendedVersion: statedVersion,
    versionBlock: versionBytes,
    identityBlock,
    permittedUnit: permitted,
  };

  return permission;

}

/**
 * **The drop only control**: the cache drop and nothing else, on a remote that already holds the file. What the drop
 * is, and why a write sends it, is `dropTheCache`'s.
 */
async function dropOnly(
  run: WriteRun,
  permission: WritePermission,
  planned: WritePlan,
): Promise<ConfigWriteResult> {

  const { say, remote } = run;
  const { architecture } = run.identified;
  const { blocks, changedBytes } = planned;

  // The control's precondition, measured before anything is sent: the remote holds the file.
  await containerMatchesTheFile(run);
  say('--drop-only: sending the cache drop and nothing else. No erase, no write, no restart');
  await remote.invalidateCachedRegions(permission);
  // The clock experiment is a Harmony One's; on arch 14 the next erase consumes the drop's
  // flag instead, and on arch 8 the remote runs on its built in configuration until it
  // next starts, `tests/harmony_880_885/test_harmony_885_write_end.py`, so the advice differs per architecture.
  say(architecture === 12
    ? 'the drop is sent. The remote keeps running; its verdict byte is now clear. Read its '
      + 'clock, pull the cable, plug it back in, and read the clock again: a running time that '
      + 'starts over is a restart the drop caused with no write anywhere in the chain'
    : architecture === 8
      ? 'the drop is sent. The remote now looks everything up in its built in configuration, and '
        + 'goes on doing so until it next starts; --restart-only or a battery pull ends it'
      : 'the drop is sent. The remote keeps running with its verdict clear and a flag set that the '
        + 'next erase consumes; a restart or a battery pull clears both');
  return resultOf(run, 'dropped', blocks, changedBytes);

}

/** **The restart only control**: the restart and nothing else, on a remote that already holds the file. */
async function restartOnly(
  run: WriteRun,
  permission: WritePermission,
  planned: WritePlan,
): Promise<ConfigWriteResult> {

  const { say, remote } = run;
  const { blocks, changedBytes } = planned;

  await containerMatchesTheFile(run);
  say('--restart-only: sending the restart and nothing else. No drop, no erase, no write');
  await installStatusIsClear(run, 'before the restart');
  await remote.resetDevice(permission);
  run.resetSent = true;
  say('the restart is sent. The remote leaves the bus and comes back on its own; '
    + 'give it a few seconds before enumerating again');
  return resultOf(run, 'restarted', blocks, changedBytes);

}

/**
 * **The cache drop before the first erase**, or its control that leaves it out, with the moment before the first
 * command that changes the remote told to the caller.
 *
 * **Step 2 of a working write of eight.** concordance
 * drops the remote's cached region descriptors before it erases anything, "so that nothing will
 * attempt to reference it while we're working" in its own words, and arch 12 executes its
 * configuration in place out of the flash the next line is about to erase. It writes no flash and
 * nothing persistent, so a run that fails after this point leaves no marker behind.
 */
async function dropTheCache(
  run: WriteRun,
  plans: readonly BlockPlan[],
  permission: WritePermission,
): Promise<void> {

  const {
    say,
    step,
    remote,
    invalidate,
    base,
  } = run;
  const { architecture } = run.identified;
  const blocks = plans.map((plan) => plan.block);

  // **On arch 14 the drop also arms the first erase after it**: that erase clears the
  // flag wherever it is, and only an erase at exactly `0x030000` then updates a setting in the
  // remote's settings store. This writes only the blocks that differ, in ascending order, so a run
  // that leaves the first block alone spends the flag on another block and never touches the store.
  step({ step: 'writing', done: 0, total: plans.length });
  if (invalidate) {
    say('dropping the cached region descriptors, so nothing references the config while it '
      + 'changes, and so the remote re-checks what we write');
    // **On arch 8 the drop is the whole of the protection while the blocks change**: the remote looks
    // up the built in configuration from here until it restarts, so nothing it does reads a block this
    // run is erasing. Said in the account so that a run which stops part way says what the remote is
    // running on, which is the first thing an operator looking at its screen will want to know.
    if (architecture === 8) {
      // Worded after the review of 1.4: the built in configuration covers only until the next start, and a
      // battery pull is a start, which checks whatever the region then holds.
      say('arch 8: from the drop until the restart the remote runs on its built in configuration; a run '
        + 'that stops part way leaves the region half written, and the next start, a battery pull included, '
        + 'checks it, so do not unplug or pull the batteries, report the stop');
    }
    if (architecture === 14) {
      say(blocks[0] === base
        ? 'arch 14: the first erase is the configuration\'s first block, so the remote will also '
          + 'look at setting 0x80 in its settings store and write it if its bit 0 is set'
        : `arch 14: the first erase is 0x${blocks[0]!.toString(16)}, not the configuration's first `
          + 'block, so the drop\'s flag is spent there and the settings store is left alone');
    }
    await remote.invalidateCachedRegions(permission);
  } else {
    say('--no-invalidate: the drop is deliberately not sent, as a control. '
      + 'The remote is expected to keep its old verdict, check nothing, and show no screen');
  }

}

/**
 * **Each block erased, written and read back**, through `writeBlock`, which compares what it wrote; the reads around
 * each erase left out only where `shown` names the pair an erase was shown to stay inside its block on.
 */
async function writeTheBlocks(
  run: WriteRun,
  plans: readonly BlockPlan[],
  shown: string | undefined,
  permission: WritePermission,
): Promise<void> {

  const {
    request,
    say,
    step,
    remote,
    dump,
    base,
    blockSize,
    dumpName,
  } = run;
  const onPastTheErase = request.onPastTheErase ?? ((): void => undefined);

  let written = 0;
  for (const plan of plans) {
    await writeBlock({
      remote,
      permission,
      block: plan.block,
      blockSize,
      content: plan.content,
      neighbours: shown === undefined ? plan.neighbours : [],
      ...(shown === undefined ? {} : { shownContained: shown }),
      readBlock: (address) => readBlock(run, address),
      log: say,
      onPastTheErase,
      coversBlock: (address) => address >= base && address - base + blockSize <= dump.length,
      sourceName: dumpName,
    });
    written += 1;
    step({ step: 'writing', done: written, total: plans.length });
  }

}

/** **The whole configuration read back**, on the full sequence; the fast path's per block read backs stand for it. */
async function readTheWholeBack(run: WriteRun): Promise<void> {

  const { say, step, fast } = run;

  // **The check the per block read backs cannot make**, on the full sequence. Each block verified the range it
  // wrote; this reads the whole container off the remote and compares it with the file, so a block that was never
  // written, or written in the wrong order, or a run of the config that fell between two blocks, all show up here
  // and nowhere else.
  //
  // **The fast path reads back once, per block, and not the whole configuration again.** One read back stays
  // always, `CLAUDE.md`'s rail: every write followed by a read of the same range and a byte comparison, a mismatch
  // a failure, which is `writeBlock`'s compare of each block it wrote. Per block and not the whole at the end, for
  // two reasons. It stops at the first block that reads back wrong, before the next is erased, where a read at the
  // end finds it with every later block already erased and written. And it reads every byte the write put on the
  // remote, a block's bytes past the configuration included, which a read of the configuration does not reach.
  // What the whole read back adds to it is the blocks the write did not touch, which the fast path vouched for
  // before the first erase, by the remote's identity or by reading them whole into its backup; what the identity
  // leaves unseen is `AdoptedConfigWrite.checks`'s limit, which this read would find, after the write and as a
  // configuration that does not read back as the file, and the fast path does not. The two steps are still
  // reported, so a caller's phases are the same on both paths.
  step({ step: 'verifying' });
  if (fast) {
    say('every block written read back byte for byte as written, so the configuration is not read back whole');
  } else {
    await containerMatchesTheFile(run);
  }
  step({ step: 'verified' });

}

/** **The restart**, or its control that leaves it out. */
async function restartTheRemote(run: WriteRun, permission: WritePermission): Promise<void> {

  const {
    say,
    step,
    remote,
    restart,
  } = run;
  const { architecture } = run.identified;

  // **Step 7, and it is the last thing this does on purpose.** concordance ends a config
  // write with a device reset and waits for the remote to come back, which is the battery pull
  // a battery pull does by hand. Nothing acknowledges a
  // command that ends in a reset, so there is nothing to wait for here.
  // **Measured: the close then succeeds.** On macOS the
  // handle survives the escape long enough to close cleanly, and the remote leaves the bus
  // afterwards. The arm in the `finally` still catches the other case rather than assuming this one.
  if (restart) {
    // **Immediately before the restart, on the 885s**: the configuration is written and verified by now,
    // so a refusal here leaves it in place and withholds only the command that would install firmware.
    await installStatusIsClear(run, 'before the restart');
    step({ step: 'restarting' });
    say('restarting the remote, which is what a battery pull was doing by hand');
    await remote.resetDevice(permission);
    run.resetSent = true;
    say('the restart is sent. The remote leaves the bus and comes back on its own; '
      + 'give it a few seconds before enumerating again');
    // **Only a start takes up a new configuration on arch 8**: the start check and the sizing of the
    // state variables run at a start and at no other moment, so the restart is what makes the remote
    // use what was just written, and it comes back through its bootloader.
    if (architecture === 8) {
      say('arch 8: the remote comes back through its bootloader and checks the new configuration at '
        + 'its start, the only moment it does');
    }
  } else {
    say('--no-restart: the restart is deliberately not sent, as a control. '
      + 'The remote stays on the bus; a battery pull is the only other way to restart it');
  }

}

/** **The close**, however the run ended, and what a close that complains means. */
async function closeTheRemote(
  request: AnyConfigWrite,
  remote: HarmonyRemote,
  resetSent: boolean,
): Promise<void> {

  const say = request.say;

  try {
    await remote.close();
  } catch (error: unknown) {
    // A close that complains after a reset is the device having already left the bus, which is a
    // platform's business rather than a fault. On macOS the close succeeds, so this
    // is the arm for a platform where the handle dies immediately: it says what happened without
    // calling it a failure, because reporting it as one would teach an operator to ignore the line
    // when it is real.
    if (resetSent) {
      say('(the handle was already gone, which is what a restart does)');
    } else {
      request.warn?.(`(the device did not close cleanly: ${String(error)})`);
    }
  }

}
