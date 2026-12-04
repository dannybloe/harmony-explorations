/**
 * Syncing a document to a remote, the contract: one function for every model, which reports what it does as events
 * a screen can show, R79, and a pretend remote to run it against with nothing attached, R80.
 *
 * **One function, because the three ways a remote is written are not an application's business.** A compiled
 * configuration is written into flash, a file is put on a remote that keeps files, and a remote that asks for
 * documents is answered; which one applies follows from the model. An application names a document and a remote and
 * is told what happens.
 *
 * **Events beside the journal, never instead of it.** The write paths each take a line sink that is required,
 * because the record of what was sent to an irreplaceable device must not depend on a caller remembering to keep
 * one, `CLAUDE.md`. That stays: `journal` is required here too and receives the same lines. The events are a second
 * channel for a person watching: which phase the sync is in, how far along, what they must do or leave, and how it
 * ended.
 *
 * **A stop is a request.** Between an erase and the write that follows it a remote holds no configuration, and
 * between two blocks it holds half of each, so a sync that stopped the moment it was asked could leave a remote
 * that does not start. `stop` is honoured up to the first write and not after it: a sync that has begun to write
 * runs to its end, and an outcome of `stopped` always means the remote is as it was.
 *
 * **The rails do not move.** This function will choose a write path and call it; every rail is still asserted
 * inside that path, on the same inputs, and which units may be written is still the library's list and never a
 * caller's, `packages/usb/src/rails.ts`. A user's own remote is written through a second door beside that list, its
 * adoption record, decision 47, which adds its own refusals to every rail and moves none: `AdoptedKeeper`, and for a
 * Harmony Touch `AdoptedDocumentKeeper`.
 *
 * **Built**: a sync to an attached remote of a model whose configuration is written into flash, the Harmony One, 600,
 * 650 and 700, through `writeConfiguration` and nothing else; a sync to an attached Harmony 300 or 350, a remote that
 * keeps its configuration as a file, through `writeFileFamilyConfiguration` and nothing else; a sync to an attached
 * Harmony Touch, a remote that asks for its documents and is answered, through `answerTouchSync` and nothing else; and
 * the pretend remote, R80, which answers a sync of the same models and a read of a configuration, below. A sync of a
 * document of any other model refuses by name, `NotBuiltError`, with the requirement it waits on, before anything is
 * opened, to a pretend remote as to an attached one.
 *
 * **What an attached sync adds to the write path is nothing.** It checks and builds the document, hands what was
 * built to the model's write path with the keeper's records of the unit, and turns what that reports into events.
 * Which unit is on the cable, whether it may be written, every compare before an erase and every read back after a
 * write, every request a Touch is sent and every check of an answer are that path's and the rails' under it,
 * asserted where they always were. The one rail a sync asks early is the file write's two switches, before it keeps or
 * opens anything, as it asks the Touch's; the write asks them again where it always did.
 *
 * **The pretend remote runs the same sync, and only the cable is pretended.** What a sync reports is derived once, in
 * the stages below that every path goes through: the phases before anything is opened, the check and the build, and
 * the three mappings from what a write path reports to events and an outcome, one for a write into flash, one for a
 * file put on a remote and one for an answered sync. An attached sync hands those mappings the model's real write path;
 * a pretend sync hands them a stand in that reports the same steps, lines and outcomes `writeConfiguration`,
 * `writeFileFamilyConfiguration` and `answerTouchSync` report, and keeps what it was given in memory. So a screen built against the pretend remote sees the events, the order, the outcomes and
 * the words of the real one, and a change to a mapping changes both, which `pretend-against-attached.test.ts` holds.
 * Where the pretend's stand in says something itself, the words a failure is reported with, it says it in the form
 * the real path's own failures take.
 *
 * **What a sync says is for a person, and what it leaves is data.** Every event's and outcome's words are shown to an
 * application's user, who has none of this repository's scripts, paths or switches, so they name none: a rail's refusal
 * that names a switch is reported as `SWITCHED_OFF` with the rail's own words in the journal, and a failure is worded
 * for the phase it happened in, `SyncOutcome.phase`. What the remote is left needing is a state of a closed list,
 * `SYNC_STATES`, which an application acts on and from which the bench's scripts word their own commands.
 *
 * **Two kinds of remote, and a keeper for each way one is written.** The contract was first written against the
 * compiled family alone, and a Harmony Touch fits it only where its sync has the same shape: the phases before anything
 * is opened, a stop honoured up to the first request that acts, and an outcome that says what the remote was left as.
 * Where it does not, the contract says so in its own types: `RemoteKeeper` is a union by the way the model's
 * configuration reaches it, since what a keeper holds for a flash write (a region read, the records of several units),
 * for a file put on a Harmony 300 or 350 (one unit's record and the copy of the file it holds) and for an answered sync
 * (one unit's record, the account's addresses, the folder the run is kept in) have nothing in common but `keep` and
 * `open`, and those take different things. A Harmony 300 or 350 is of the compiled kind and its sync has a flash
 * write's phases and endings, with two states of its own where a file written part way differs from flash written part
 * way. A Touch adds one phase, `hand-over`, and reports its progress in what it asks for: once a list of the sync down
 * says which documents and pictures it wants, `write` counts them, the total growing as a later list asks for more,
 * since nothing states the whole sync's count before the remote asks; the pretend remote of a Touch reports the same.
 *
 * **Reading.** What a remote holds is read by `readHeld`, `held.ts`, whatever the model: a configuration out of flash
 * through `readConfig`, which a `ConfigReader` and a `RemoteProfile` serve, and a Harmony 300 or 350's file through
 * the file protocol's read only route. A pretend remote offers both, `pretendReader` and `pretendFileReader`, over what
 * it holds. A Harmony Touch's documents are given back by no read, so a pretend Touch offers none either.
 */
import { randomBytes } from 'node:crypto';

import {
  buildFromRecipe, capabilitiesOf, chooseByModel, NoFamilyError, NotBuiltError, parse, recipe, recipeTarget,
  type BuildSources, type Built, type CutName, type LeftOutActivity, type LeftOutReason, type Recipe, type RecipeModel,
} from '@freeharmony-sdk/config/node';
import {
  fourSlotDelayRestore, harmonyTouch, savedDelaysAgainst, type FormerIdentifier, type StoredDelay,
} from '@freeharmony-sdk/config/build';
import { bytes as byteUtil } from '@freeharmony-sdk/config/internal';
import {
  delayTablesOf, HarmonyRemote, identifiesAUnit, openFileBasedRemote, openHarmony, RailError, readTouchPowerSource, skinId,
  unitIdentityFromText, type FileReadOptions, type FoundRemote, type TouchPowerSource, type Transport,
} from '@freeharmony-sdk/usb';
import {
  DELAY_TABLES,
  FILE_READ_PACKETS,
  FILE_READ_PACKET_BYTES,
  IDENTITY_BYTES,
  IDENTITY_FIELDS,
} from '@freeharmony-sdk/usb/internal';
import { encodeVersionBlock, readVersion } from '@freeharmony-sdk/usb/protocol';
import { ERASE_BLOCK_SIZE, TOUCH_REQUEST_READ_ON, assertFileWriteSwitchedOn } from '@freeharmony-sdk/usb/rails';
import {
  ADOPTED_FILE_WRITE_MODELS,
  BlockWriteError,
  FILE_FAMILY_UNITS,
  FILE_RECORD_READ_ON,
  FileWriteStopped,
  RecordNotHeld,
  blocksDiffering,
  chunksFor,
  writeFileFamilyConfiguration,
  type FileFamilyUnit,
  type FileFamilyWriteResult,
  type FileWriteStep,
} from '@freeharmony-sdk/usb/write';
import { PROFILES, ReadError, type RemoteProfile } from './read.ts';
import { ONE_ARCHITECTURE, oneDataMemoryAtStart, type LiveSettingsReader } from './livesettings.ts';
import {
  ADOPTABLE_MODELS,
  bytesOfContent,
  documentsOf,
  favouritesOf,
  CONFIGURATION_FILE,
  FILE_END_MARKER,
  heldBy,
  modelNameOfSkin,
  modelNotAdoptedBecause,
  notAdoptedBecause,
  printingNothingBuilds,
  readAdoptionRecord,
  recordAfterDocuments,
  recordAfterWrite,
  type AdoptedDocument,
  type AdoptionReader,
  type AdoptionReason,
  type AdoptionRecord,
} from './adoption.ts';
import {
  ADOPTED_CONFIG_WRITE_MODELS, CONFIG_WRITE_MODELS, ConfigWriteRefusal, ConfigWriteStopped, RemoteDiffers, identityOf,
  writeConfiguration,
  type AdoptedConfigWriteModelName, type ConfigWriteResult, type ConfigWriteStep, type ConfigWriteUnit, type SavedDelaysRead,
  type UnitRecords,
} from './writeconfig.ts';
import {
  RECOVERY, RUN_STOPPED, SYNC_LINES, abortCost, answerAdoptedTouchSync, answerTouchSync, assertTouchSyncAllowed,
  assertTouchSyncUnit,
  describePowerSource, prepareSet, touchFolderRefusal, touchPowerRefusal, touchSetOf, touchSetWithFavourites, type TouchSet,
  type TouchSyncOutcome,
} from './touchsync.ts';

/**
 * What a sync is doing, in the order it does it; a model's sync leaves out the phases it has no use for. A sync of a
 * configuration written into flash or put on a Harmony 300 or 350 as a file runs `identify`, `check`, `build`, `backup`,
 * `write`, `verify` and `restart`; a sync of a Harmony Touch runs `identify`, `check`, `build`, `hand-over` and `write`, and has no read back and no restart:
 * the remote commits what it gathered itself and goes on running, and the answerer reads nothing back.
 */
export type SyncPhase =
  // Which remote is on the cable, as far as it says without being opened, and whether the keeper holds what a sync of
  // that remote needs. Which unit it is, is read off the remote itself by the write path once it is opened, and never
  // taken from the caller.
  | 'identify'
  // The document checked, and what the remote is given built from it, before the remote is touched. For a Harmony
  // Touch the build includes the set its documents are delivered as and the answerer's gate over that set.
  | 'check' | 'build'
  // What the remote holds read and compared with the backup or what the last sync wrote, as its keeper states it: the
  // phase keeps its name, though no sync takes a backup of its own.
  | 'backup'
  // **A Harmony Touch's own changes handed up**, each kept in the folder before its answer, and written back to it
  // under a tag of ours. Not a backup, though it keeps what the remote holds: the remote commits what it handed up,
  // so this is the first phase that acts on it, and a person is told not to unplug before it.
  | 'hand-over'
  // The write itself: a configuration into flash, or every document and picture a Harmony Touch asks for answered
  // until it commits them; then, for flash, the read back that compares every byte and the restart that makes the
  // remote take it up.
  | 'write' | 'verify' | 'restart';

/** What a person must do or leave while a sync runs. */
export type SyncAttention =
  // From here on, pulling the cable or the batteries can leave the remote without a configuration.
  | 'do-not-unplug'
  // The remote is whole again: it may be unplugged.
  | 'safe-to-unplug'
  // The remote restarts by itself and will be away from the cable for a moment.
  | 'restarting'
  // The remote has to be restarted by hand, its batteries out and in, before it takes the configuration up.
  | 'restart-by-hand';

/** One thing a sync reports. A screen needs no more than the latest of each kind. */
export type SyncEvent =
  | { readonly kind: 'phase'; readonly phase: SyncPhase }
  | { readonly kind: 'progress'; readonly phase: SyncPhase; readonly done: number; readonly total: number }
  | { readonly kind: 'attention'; readonly attention: SyncAttention; readonly message: string }
  | { readonly kind: 'outcome'; readonly outcome: SyncOutcome };

/**
 * How a sync ended, and what state it left the remote in, which is what a person needs to know first.
 *
 * **For a Harmony Touch**: `written` when the remote finished, which it does only after it has committed what it was
 * answered, so it holds the new set (nothing is read back: the answerer has no read back, and the remote's own commit
 * is the check); `refused` with the remote `as-before` for every refusal before the first request that acts on it,
 * the gate, a power source but `usb` and the provisioning read among them; `failed` with the remote `needs-recovery` for a refusal after it,
 * with the state it was left in, `stopped-in-hand-over` or `stopped-after-hand-over`, which says what an abort would
 * cost there; and `failed` with the remote `as-before` when the remote itself aborted, since an abort deletes what it
 * had gathered and reloads the set it held. **`nothing-to-write` is never a Touch's outcome**: what the remote holds
 * can be told only by asking it, a request the answerer does not send, and a sync whose every answer turns out 304 has
 * still handed the remote's own changes up and committed, so it is `written`.
 *
 * **Words for a person, data for an application.** `message` is a sentence to show and names no command, script, path
 * or switch, since an application's user has none of them; what an application acts
 * on is `result`, `remote`, `phase` and `state`.
 *
 * @privateRemarks
 * The bench's scripts word their own instructions from `state`.
 */
export interface SyncOutcome {
  /** How it ended: one of `SYNC_ENDINGS`' results, each described there. */
  readonly result: SyncEnding['result'];
  /** The remote as the sync left it: untouched, holding the new configuration, or needing its recovery route. */
  readonly remote: SyncEnding['remote'];
  /** Why, in a sentence, for every result but `written`. */
  readonly message?: string;
  /**
   * **The phase a failure happened in**, on a `failed` outcome and on no other, and `message` is worded for that
   * phase: a write that stopped part way, a read back that did not come back as written, a restart that failed or was
   * withheld, a hand over that was refused, an answer that never came. It is the phase last entered, but for two pieces
   * of work done outside the phase they belong to: the remote is opened and asked which unit it is once the document is
   * built, on both kinds of remote, and a failure there is `identify`'s; and on a write into flash the check that can
   * withhold the restart runs after the read back and before the restart phase is entered, and a restart it withheld
   * is `restart`'s.
   */
  readonly phase?: SyncPhase;
  /**
   * **What the remote was left needing**, on a `failed` outcome that leaves it needing something done: one of
   * `SYNC_STATES`, which says what is true of the remote, whether it may be unplugged and what puts it right.
   */
  readonly state?: SyncState;
  /**
   * **The activities the build left out, and why**, in the document's order: each one the document switches
   * off, `reason: 'switched-off'`, and each one that uses no device, `reason: 'no-device'`. On every outcome reached
   * after the build, whatever it was, and absent where every activity takes part or the sync ended before the build.
   * Stated on the outcome, the one event a screen is sure to show, since what the remote holds afterwards cannot say it: an activity left out is simply not there. The build's own result says the same,
   * `Built.leftOut`, and the journal has a line of it.
   *
   * @privateRemarks
   * Decision 44; switching an activity off is R92.
   */
  readonly leftOut?: readonly LeftOutActivity[];
  /**
   * **The names the build cut short**, each device's or activity's name a place on the remote's screen draws as the
   * longest start of it that fits with `..` after it, by owner, id, the whole name, the place and the lines drawn. On
   * every outcome reached after the build, and absent where every name is drawn whole or the sync ended before the
   * build. Stated on the outcome for the reason `leftOut` is: the document keeps the whole name, so the person sees on
   * the remote what the document does not say. The build's own result says the same, `Built.cutNames`, and the journal
   * has a line of each.
   *
   * @privateRemarks
   * Decision 54.
   */
  readonly cutNames?: readonly CutName[];
  /**
   * **The adoption record to keep from now on**, on every outcome of a sync through a record, `AdoptedKeeper`,
   * `AdoptedFileKeeper` or `AdoptedDocumentKeeper`, and on no other: the record the sync was given, with what the remote was left holding where the sync left it holding a
   * new configuration whole, `written` or a restart owed or withheld, and the record as it was otherwise. The
   * application replaces the record it keeps with this one, whatever the result.
   *
   * @privateRemarks
   * Decision 47: the remote has to hold the backup or what the last sync of the record wrote, so the record learns
   * what was written from the sync that wrote it, and from nothing else.
   */
  readonly record?: AdoptionRecord;
  /**
   * **The delays the remote had saved for itself**, read off it before anything was written, on the Harmony 600, 650,
   * 665 and 700, whose Help held changes a device's delays on the remote and keeps them in a store of its own that a
   * write does not touch. On every outcome reached after the remote was opened and identified, and absent before that
   * and on every other model. `SavedDelaysReport` says what each one is and what becomes of it.
   *
   * @privateRemarks
   * R44, R16; decision 60.
   */
  readonly savedDelays?: SavedDelaysReport;
}

/**
 * **What a sync found saved on the remote**, `SyncOutcome.savedDelays`: either the delays read, or why they were not.
 *
 * * `found`, every saved delay that differs from what the configuration built from the document states for the same
 *   device, and every one under a key no device of the document is saved under, `recipe.SavedDelayFound`, with what
 *   becomes of it: `kept`, the new configuration reads it back at every start and it wins over the document's;
 *   `swept`, no device of the new configuration reads it back, so the remote erases it at its next start, a device kept
 *   from a takeover whose earlier identifier it was saved under among them, `SyncRequest.formerIdentifiers`; `left`, no
 *   device reads it back and the new configuration sweeps nothing, so it stays saved, as under the configuration built
 *   from a document with no device and no activity. Empty
 *   where nothing saved differs. **`recipe.takeSavedDelays` takes them into the document** in one call, after which the
 *   same sync finds nothing to report.
 * * `message`, the same in a sentence for a person, where anything was found.
 * * `notRead`, why nothing was read: a firmware build whose store's shape nobody has read.
 *
 * **Clearing a saved value is not built.** It is a write to the remote's settings store, which has its own rail and is
 * permitted on the 0.2 builds for the first five slots of each table and on the Harmony 650's 0.4, the Harmony 665's 0.5
 * and the Harmony 700's 2.8 for all eight; a sync does not
 * widen it, and the remote's own sweep at its next start clears every value no device reads back, where the new
 * configuration has one.
 *
 * @privateRemarks
 * R44, R16; decision 60. The settings write rail is `assertSettingsWriteAllowed`.
 */
export type SavedDelaysReport =
  | { readonly found: readonly recipe.SavedDelayFound[]; readonly message?: string }
  | { readonly notRead: string };

/**
 * **The states a failed sync can leave a remote in that need something done**, a closed list: for each, what is true
 * of the remote (`holds`), whether it may be unplugged now (`unplug`), and what puts it right (`next`), each worded for
 * a person and naming no command, script or switch. An outcome names one in `SyncOutcome.state`, and `SYNC_ENDINGS`
 * pairs each with the result and the remote it comes with. A state is named only where something is owed: a failure
 * that leaves the remote as it was names none. An application acts on the state, offering the same sync again,
 * asking for the batteries or keeping the person from unplugging, which it cannot do by reading a sentence.
 *
 * * `write-unfinished`, a configuration written into flash: the write stopped part way.
 * * `neighbour-erased`, the same: the write stopped because an erase reached the block beside the one it was told to
 *   erase. Running the same sync again is what must not happen here.
 * * `read-back-failed`, the same: every block was written, and the whole configuration did not read back as written.
 * * `restart-owed`, the same: the new configuration is whole and the restart failed.
 * * `restart-withheld`, the same: the new configuration is whole and a check before the restart withheld it. Only a
 *   Harmony 885's write withholds one, and no document builds for an 885 yet, so no sync reaches this state.
 * * `file-write-unfinished`, a configuration put on a Harmony 300 or 350 as a file: the open for writing erased the
 *   file and the write stopped part way. `restart-owed` is a file's too, where the reboot after it failed.
 * * `file-read-back-failed`, the same: every byte was sent, and the file did not read back as written.
 * * `stopped-in-hand-over`, a Harmony Touch: the sync stopped while the remote handed its own changes up.
 * * `stopped-after-hand-over`, the same: the hand over had ended, and the sync then stopped.
 *
 * @privateRemarks
 * **Why data and not a sentence in the message.** The way back from these differs per state and an application has to
 * act on it, offer the same sync again, ask for the batteries, or keep the person from unplugging, which it cannot do
 * by reading a sentence; and the bench's scripts word their own commands from the same state, so the library's words
 * carry none of them.
 *
 * `neighbour-erased` is its own state, never `write-unfinished`, because that one's way back, the same sync again,
 * erases and writes the blocks the sync owns and leaves the neighbour as the erase left it. A file's two are their own,
 * never flash's, because what is true differs: the open for writing erases the whole file before the remote answers,
 * so nothing of what it held is left, and any sync run again writes the file from its start, whatever moment it was
 * built at, `judgeCurrentContent` taking a remote that holds no whole configuration. `restart-withheld` is
 * stated, though no sync reaches it today (`CONFIG_WRITE_MODELS`), so that the words are right on the day one does.
 *
 * The Harmony Touch's two are the answerer's recovery order and its abort's cost, `RECOVERY` and `abortCost` in
 * `touchsync.ts`, `reference/architectures/harmony-touch/answering-a-sync.md`, put as what is true and what is done
 * rather than as the bench's commands; the steps themselves, the read, the abort and the restart, are not built into
 * the library yet.
 */
export const SYNC_STATES = {
  'write-unfinished': {
    holds: 'part of the configuration it held and part of the new one, the block being written when the write stopped '
      + 'erased or half written, and it has not been restarted',
    unplug: false,
    next: 'leave it on its cable with its batteries in and run the same sync again, built at the same moment, which '
      + 'finishes the blocks it left',
  },
  'neighbour-erased': {
    holds: 'part of the configuration it held and part of the new one, and a block beside the one being written erased '
      + 'as well, outside the block the write was told to erase; what that block held is in the backup the sync was '
      + 'given where the backup reaches it, which the message says, and it has not been restarted',
    unplug: false,
    next: 'send this remote nothing more and do not run the sync again: putting the erased block back is not built yet',
  },
  'read-back-failed': {
    holds: 'every block of the new configuration, each read back as it was written, and the whole configuration did not '
      + 'read back as written; it has not been restarted',
    unplug: false,
    next: 'leave it on its cable with its batteries in and run the same sync again, built at the same moment, which '
      + 'writes again every block that holds the new configuration or erased flash, and refuses a block that holds '
      + 'anything else',
  },
  'restart-owed': {
    holds: 'the new configuration, written and read back whole, and it has not restarted to take it up',
    unplug: true,
    next: 'restart it by hand, its batteries out and back in',
  },
  'restart-withheld': {
    holds: 'the new configuration, written and read back whole, and a check before the restart withheld it, so it has '
      + 'not taken it up; the message says what the check found',
    unplug: false,
    next: 'leave it as it is until what the check found is understood: no restart, by hand or over the cable, is '
      + 'offered for it',
  },
  'file-write-unfinished': {
    holds: 'no whole configuration: opening its configuration file for writing erased the one it held, and the new one '
      + 'was written part way or not at all; it has not been restarted',
    unplug: false,
    next: 'leave it on its cable with its batteries in and run the sync again, which writes the whole configuration '
      + 'from its start',
  },
  'file-read-back-failed': {
    holds: 'the whole of the new configuration was sent, and the file did not read back as written, or the remote\'s own '
      + 'check of it did not match; it has not been restarted',
    unplug: false,
    next: 'leave it on its cable with its batteries in and run the sync again, which writes the whole configuration '
      + 'from its start',
  },
  'stopped-in-hand-over': {
    holds: 'the set it held before, still committed; a sync may be left marked running on it, and a change made on its '
      + 'own screens may be waiting to be handed up',
    unplug: false,
    next: 'ask it first whether a sync is marked running: if none is, nothing is owed; if one is, it is aborted and the '
      + 'remote restarted, and an abort now can leave a change made on its own screens without the tag that hands it '
      + 'up, so the person is asked before it; if it gives no answer, stop there. The library offers none of these '
      + 'steps yet',
  },
  'stopped-after-hand-over': {
    holds: 'the set it held before with what it handed up committed; a sync may be left marked running on it',
    unplug: false,
    next: 'ask it first whether a sync is marked running: if none is, nothing is owed; if one is, it is aborted and the '
      + 'remote restarted, which costs nothing; if it gives no answer, stop there. The library offers none of these '
      + 'steps yet',
  },
} as const satisfies Readonly<Record<string, { readonly holds: string; readonly unplug: boolean; readonly next: string }>>;

/** One state of `SYNC_STATES`. */
export type SyncState = keyof typeof SYNC_STATES;

/**
 * **Every way a sync ends, per kind of remote**: each result with what it leaves the remote as, and the state it names
 * where it names one. The one place the outcomes are stated, so that `SyncOutcome`'s types are derived from it and a
 * screen, or a test that every ending is reached, can walk it; a result or a state added to the type is added here or
 * nowhere.
 *
 * * `written`: the remote holds the document's configuration, read back and equal, or, on a Harmony Touch, committed
 *   by it.
 * * `nothing-to-write`: the remote already held it; a write into flash only, `SyncOutcome`'s header says why. A
 *   Harmony 300 or 350 is written again whatever it holds, as its write path does, so its sync never ends here.
 * * `dry-run`: everything up to the first write was done and nothing was sent, `commit` being false.
 * * `stopped`: a stop was asked and honoured, so the remote is as it was.
 * * `refused`: a check or a rail refused before anything was written.
 * * `differs`: a sync through an adoption record found the remote holding something other than its record says, and
 *   was asked to stop there, `SyncRequest.whenTheRemoteDiffers`, so nothing was written. Something else changed the
 *   remote since, another program or a hand on its own keys; the application decides what follows, a backup first,
 *   `adoptRemote`, or the same sync asked to write it all the same. On a Harmony Touch the remote's own changes it
 *   handed up are committed as they are on every sync, so it holds what it held.
 * * `failed`: something went wrong on the cable, in the remote or in its keeper; `remote` says what that left, as it
 *   was before anything changed, needing its recovery part way, or, for flash and a file, the new configuration whole
 *   with only the restart owed, and `state` what is owed. A Harmony Touch swaps a set in only at its commit, so a
 *   failure never leaves it the new one.
 *
 * The kinds are those of the family the model is chosen into: `compiled` for every model whose configuration is one
 * container, written into flash or put on the remote as a file, and `document` for a Harmony Touch.
 */
export const SYNC_ENDINGS = {
  compiled: [
    { result: 'written', remote: 'new-configuration' },
    { result: 'nothing-to-write', remote: 'as-before' },
    { result: 'dry-run', remote: 'as-before' },
    { result: 'stopped', remote: 'as-before' },
    { result: 'refused', remote: 'as-before' },
    { result: 'differs', remote: 'as-before' },
    { result: 'failed', remote: 'as-before' },
    { result: 'failed', remote: 'needs-recovery', state: 'write-unfinished' },
    { result: 'failed', remote: 'needs-recovery', state: 'neighbour-erased' },
    { result: 'failed', remote: 'needs-recovery', state: 'read-back-failed' },
    { result: 'failed', remote: 'new-configuration', state: 'restart-owed' },
    { result: 'failed', remote: 'new-configuration', state: 'restart-withheld' },
    { result: 'failed', remote: 'needs-recovery', state: 'file-write-unfinished' },
    { result: 'failed', remote: 'needs-recovery', state: 'file-read-back-failed' },
  ],
  document: [
    { result: 'written', remote: 'new-configuration' },
    { result: 'dry-run', remote: 'as-before' },
    { result: 'stopped', remote: 'as-before' },
    { result: 'refused', remote: 'as-before' },
    { result: 'differs', remote: 'as-before' },
    { result: 'failed', remote: 'as-before' },
    { result: 'failed', remote: 'needs-recovery', state: 'stopped-in-hand-over' },
    { result: 'failed', remote: 'needs-recovery', state: 'stopped-after-hand-over' },
  ],
} as const satisfies Readonly<Record<string, readonly { readonly result: string; readonly remote: string; readonly state?: SyncState }[]>>;

/** One ending of `SYNC_ENDINGS`, of either kind of remote. */
export type SyncEnding = (typeof SYNC_ENDINGS)[keyof typeof SYNC_ENDINGS][number];

/**
 * What a sync to an attached remote needs that only whoever keeps the remote holds: an application keeps them with
 * its user's own data. **None of it is a permission**: which units may be written
 * is the library's list, `CONFIG_WRITE_UNITS`, `FILE_FAMILY_UNITS` or `TOUCH_SYNC_UNITS`, and a label outside it is
 * refused; a user's own remote is written through its adoption record, whose refusals are the library's too.
 *
 * **A union by the way the configuration reaches the remote**, because a flash write, a file put on the remote and an
 * answered sync need different things of a keeper: the flash write compares every block with a read of what the
 * remote held and identifies the unit among several records; the file write compares the remote's file with the copy
 * the keeper holds and identifies the one unit by its record; a Harmony Touch's answerer reads nothing back, compares
 * the one unit's serial, and keeps its whole run in a folder. A keeper of another way than the remote found is refused
 * by name before anything is opened. **A user's own remote has a kind of each way**, `AdoptedKeeper` for a write into
 * flash, `AdoptedFileKeeper` for a file and `AdoptedDocumentKeeper` for a Touch's answered sync: its adoption record in
 * place of the list's labels, records and region read, label, unit and file, or label, unit and addresses.
 */
export type RemoteKeeper =
  | CompiledKeeper
  | FileKeeper
  | DocumentKeeper
  | AdoptedKeeper
  | AdoptedFileKeeper
  | AdoptedDocumentKeeper;

/**
 * The keeper of a remote whose configuration is written into flash: the records that say which unit it is, and the
 * read of what it held, which is both the backup and what every block is compared with before it is erased.
 */
export interface CompiledKeeper {
  readonly kind: 'compiled';
  /** The units this caller keeps records of, each with the names of its region reads. */
  readonly units: readonly ConfigWriteUnit[];
  /** Each unit's recorded identity, which the remote on the cable has to match by its own identity block. */
  readonly records: UnitRecords;
  /**
   * The read of the unit's configuration region as it is now, whole blocks from the region's base: its name, one of
   * the unit's `regions`, and its bytes. A write is refused where the remote does not hold exactly this.
   */
  readonly region: { readonly name: string; readonly bytes: Uint8Array };
  /**
   * Keep the configuration that is about to be written, called once before a committed write with the bytes built,
   * so that whatever happens next the caller holds what the remote was being given.
   */
  readonly keep: (configuration: Uint8Array) => void;
  /** Open the remote; absent, the one found is opened through the guarded transport. A test hands in a stand in. */
  readonly open?: () => Promise<{ readonly remote: HarmonyRemote; readonly productId: number }>;
}

/**
 * The keeper of a remote that keeps its configuration as a file, a Harmony 300 or 350 of the libraries' list: the
 * unit's record, and the copy of the file the remote holds, which is both the backup and what the remote's file is
 * compared with before the open for writing erases it, `judgeCurrentContent`.
 */
export interface FileKeeper {
  readonly kind: 'file';
  /** The unit's label, refused unless it is one of the library's `FILE_FAMILY_UNITS`, and where its record is kept. */
  readonly unit: FileFamilyUnit;
  /** That unit's recorded identity, which `/sys/guid` read off the remote has to match. */
  readonly permittedUnit: Uint8Array;
  /**
   * The copy of the configuration file the unit holds, as read or whole: a write is refused where the remote holds
   * a whole configuration that is neither this nor the one being written.
   */
  readonly backup: Uint8Array;
  /**
   * Keep the configuration that is about to be written, called once before a committed write opens anything, with the
   * bytes built, so that whatever happens next the caller holds what the remote was being given.
   */
  readonly keep: (configuration: Uint8Array) => void;
  /** Open the remote; absent, the one found is opened through the file protocol's guard. A test hands in a stand in. */
  readonly open?: () => Promise<Transport>;
}

/**
 * The keeper of a remote that asks for documents and is answered, a Harmony Touch, the only model of a document family
 * there is: a second document family whose write path takes other things is a third arm, not a reason to widen this one.
 *
 * **What it holds, and why each is the keeper's.** The unit's label and its recorded identity, because which unit may
 * be synced is the library's list and the identity is what the session compares the remote's serial with, as
 * `answerTouchSync` takes them. The account's addresses, because the documents a sync delivers are answered at the
 * addresses the remote asks by, and those name the account and the remote by number: they are read off a set the
 * remote held and kept with its other records, never in a document, and the codec's build neither needs nor holds
 * them, `touchSetOf`. And the folder, because the answerer keeps every request, every answer and every document the
 * remote hands up in it, before the next step: that is this path's journal of content, beside the journal of lines.
 */
export interface DocumentKeeper {
  readonly kind: 'document';
  /** The label of the unit's record, refused unless it is one of the library's `TOUCH_SYNC_UNITS`. */
  readonly label: string;
  /** That unit's recorded identity, which the session compares the remote's serial with when it opens. */
  readonly permittedUnit: Uint8Array;
  /** The address each of the six configuration documents is asked at, by the document's name. */
  readonly addresses: Readonly<Record<string, string>>;
  /**
   * Make the folder the run is kept in, new or empty; called once, before a committed sync opens anything, and never
   * by a dry run, which keeps nothing. A function rather than a path, so that a dry run leaves no empty folder behind.
   */
  readonly folder: () => string;
  /**
   * Keep the set that is about to be delivered, called once before a committed sync opens anything, so that whatever
   * happens next the caller holds what the remote was being given. It holds the account's values, so it is kept
   * where the account's description is.
   */
  readonly keep: (set: TouchSet) => void;
  /** Open the Touch; absent, the one found is opened through the file protocol's guard. A test hands in a stand in. */
  readonly open?: () => Promise<Transport>;
}

/**
 * **The keeper of a user's own remote**: its adoption record in place of a label of the libraries' list.
 * Every rail of a write stays as it is, and the record adds its own refusals on top of them, `AdoptedConfigWrite`
 * says which: the unit on the cable has to be the record's, by the same comparison the list's units take; its model
 * has to be one of `ADOPTED_CONFIG_WRITE_MODELS` and its firmware build one whose write end was read, the build
 * refused before anything is opened. **It has to hold the configuration the record says it was left holding**, and
 * the blocks the write erases as the record has them; where it does not, the sync ends `differs` with nothing
 * written, unless the request asks to write it all the same, `SyncRequest.whenTheRemoteDiffers`, and the full
 * sequence, `SyncRequest.checks`, refuses it whatever the request says. No sync takes a backup of its own.
 *
 * **What the record holds after a sync is the outcome's**, `SyncOutcome.record`: every sync through a record ends with
 * the record to keep from then on, which states what the remote was left holding. The application replaces the one
 * it keeps with it, whatever the outcome. One whose write stopped part way is the same record, and **only the same
 * document built at the same moment, the same `sources.builtAt`, finishes it**: run again, that build is the bytes the
 * stopped write was sending, so the blocks it left part written are recognised as its own and written over. **The
 * record keeps that moment itself**, `AdoptionRecord.builtAt`: a committed sync states it in the record it hands
 * `keep` before anything is opened and in the record a write that began and did not end whole returns, and a sync
 * through a record that states one builds at it, whatever moment it is given, until a write is whole. So the same
 * document synced again through the record the application kept finishes a stopped write, with nothing kept beside
 * it. Another document built at that moment is other bytes, and once the stopped write had sent any of the bytes the
 * two differ in, the write finds a block that matches neither the record nor its build and is refused with the remote
 * as the stopped write left it.
 *
 * **Not taken by a Harmony Touch**, whose record holds documents and whose sync is answered, `AdoptedDocumentKeeper`,
 * nor by a Harmony 300 or 350, whose record holds a file, `AdoptedFileKeeper`.
 */
export interface AdoptedKeeper {
  readonly kind: 'adopted';
  /** The record, as `adoptRemote` made it or a sync last returned it; read back through `readAdoptionRecord` first. */
  readonly record: AdoptionRecord;
  /**
   * Keep the configuration that is about to be written, called once before a committed write with the bytes built,
   * so that whatever happens next the caller holds what the remote was being given, as `CompiledKeeper.keep`, and
   * with the record to keep from that moment on: the one given, stating the moment this build was made at,
   * `AdoptionRecord.builtAt`. An application stores it before it returns, since it is what finishes this write if the
   * application does not live to see the outcome.
   */
  readonly keep: (configuration: Uint8Array, record: AdoptionRecord) => void;
  /** Open the remote; absent, the one found is opened through the guarded transport. A test hands in a stand in. */
  readonly open?: () => Promise<{ readonly remote: HarmonyRemote; readonly productId: number }>;
}

/**
 * **The keeper of a user's own Harmony 300 or 350**: its adoption record, as `adoptFileBasedRemote` made it or a sync
 * last returned it, in place of a label of `FILE_FAMILY_UNITS`, its identity and the copy of its file.
 *
 * **What the record adds to every rail of the file write, none of which moves**, `AdoptedFileFamilyWrite`: the model
 * has to be a Harmony 300 or 350, the record's skin one whose builds were read and its build one of those, all refused
 * before anything is opened; on the cable the remote has to state the record's skin and a build that was read, and its
 * `/sys/guid` has to be the record's unit; and **the remote has to hold what the record says**, the backup or what the
 * last sync through it wrote, compared before the open for writing erases it, or else hold no whole configuration, as
 * a write that stopped part way leaves it. A remote holding anything else ends the sync `differs` before that open,
 * unless the request asks to write it all the same, `SyncRequest.whenTheRemoteDiffers`, when the file is written with
 * no backup taken. A document for another printing than the record's is refused before anything is opened.
 *
 * **What the record holds after a sync is the outcome's**, `SyncOutcome.record`, as for `AdoptedKeeper`: once the new
 * configuration has read back whole, the record states it.
 */
export interface AdoptedFileKeeper {
  readonly kind: 'adopted-file';
  /** The record, as `adoptFileBasedRemote` made it or a sync last returned it; read back through `readAdoptionRecord` first. */
  readonly record: AdoptionRecord;
  /** Keep the configuration that is about to be written, before a committed write opens anything, as `FileKeeper.keep`. */
  readonly keep: (configuration: Uint8Array) => void;
  /** Open the remote; absent, the one found is opened through the file protocol's guard. A test hands in a stand in. */
  readonly open?: () => Promise<Transport>;
}

/**
 * **The keeper of a user's own Harmony Touch**: its adoption record, as `adoptTouch` made it or a sync last returned
 * it, in place of a label of `TOUCH_SYNC_UNITS` and the account's addresses, and the folder the run is kept in.
 *
 * **What the record adds to every rail of an answered sync, none of which moves**: the model has to be a Harmony
 * Touch and the build the record states one whose request names were read, both refused before anything is opened;
 * every one of the six configuration documents has to have an address in the record, which is where the set is
 * answered; the session compares the remote's serial with the record's unit and refuses any other before anything
 * acts; and **the remote has to hold what the record says**, judged twice, `TouchSyncOptions.holding`: by what it
 * hands up, since anything handed up is a change made on its own screens since, which stops the run before the sync
 * starts; and by the tag it reports for each document of the record as it asks for it, a difference answering the
 * rest of the sync unchanged so it commits nothing of the set. Either ends `differs` with the remote holding what it
 * held, and the record as it was. **Asked to write it all the same**, `SyncRequest.whenTheRemoteDiffers`, neither is
 * compared and the set is delivered, a change handed up answered by the set's copy where the set holds that document;
 * no backup is taken.
 *
 * **What the record holds after a sync is the outcome's**, `SyncOutcome.record`, as for `AdoptedKeeper`: after a sync
 * that ended `written` it states the documents delivered, with their bodies and our tags, and the backup is the same.
 *
 * **The account a build takes is the record's**, where `SyncRequest.sources` gives none: Context's seven fields and the
 * favourites address and key of the tuning device, read off the bodies the record holds of what the remote holds now,
 * `touchAccountOf`. A record without a body of Context, one made before an adoption read its documents back, is
 * refused before anything is opened, naming it.
 */
export interface AdoptedDocumentKeeper {
  readonly kind: 'adopted-document';
  /** The record, as `adoptTouch` made it or a sync last returned it; read back through `readAdoptionRecord` first. */
  readonly record: AdoptionRecord;
  /** Make the folder the run is kept in, new or empty, as `DocumentKeeper.folder`; never called by a dry run. */
  readonly folder: () => string;
  /** Keep the set that is about to be delivered, before a committed sync opens anything, as `DocumentKeeper.keep`. */
  readonly keep: (set: TouchSet) => void;
  /** Open the Touch; absent, the one found is opened through the file protocol's guard. A test hands in a stand in. */
  readonly open?: () => Promise<Transport>;
  /**
   * **Put the favourites documents the adoption read back onto the remote**, `AdoptionRecord.favourites`: each is
   * answered 200 with the record's copy at the address the remote asked for it at, in place of the 304 that keeps the
   * remote's own. Off unless set, so a sync through the record leaves the remote its favourites as they are, changes
   * made on its screens included. For a remote whose favourites a set with no favourites activity took away, since the
   * commit of such a set keeps none, and that asks for them again once the activity is back.
   *
   * Refused before anything is opened, `touchSetWithFavourites`: a record that holds none, or no body of one, a set
   * that answers one already, and a favourites document at an address the set's own documents never make the remote
   * ask for, which would never be delivered. A remote that hands up a change of its favourites in the sync's hand over
   * stops the sync there, as any change made on it since the record does.
   */
  readonly restoreFavourites?: boolean;
}

/** A remote found on the cable, `listHarmony`, with what its keeper holds for it. */
export interface AttachedRemote {
  readonly kind: 'attached';
  readonly found: FoundRemote;
  readonly keeper: RemoteKeeper;
}

/**
 * The remote a sync writes: one found on the cable or a pretend one. Which unit an attached remote is, is read off
 * the remote itself; a caller cannot state it.
 */
export type SyncRemote = AttachedRemote | PretendRemote;

/** What a sync is given. */
export interface SyncRequest {
  readonly document: Recipe;
  readonly remote: SyncRemote;
  /**
   * What a build reads beyond the document: the catalogue for a device whose definition it does not carry, and the
   * moment it is built at, which every stamp in the configuration is taken from. **A sync run again after one
   * that failed part way is given the same moment**: the remote then holds a part of that build, and the write
   * recognises a block it left unfinished only against the same bytes.
   *
   * **A Harmony Touch's build also needs `account`**, the identifiers its documents carry, and refuses without it;
   * its documents take no stamp from the moment, so for a Touch the moment changes nothing. The addresses the
   * documents are answered at are the account's too, and are the keeper's, `DocumentKeeper.addresses`, since the
   * build neither needs nor holds them. **Through an adoption record the account is the record's by default**,
   * `AdoptedDocumentKeeper`: read off the Context and the device list the record holds the bodies of, so a sync of a
   * user's own Touch needs no account handed in; one given here is taken instead.
   */
  readonly sources: BuildSources;
  /** False runs everything up to the first write and sends nothing that changes the remote. */
  readonly commit: boolean;
  readonly onEvent: (event: SyncEvent) => void;
  /** Every line the write path prints, in order; required, as the write paths require it. */
  readonly journal: (line: string) => void;
  /**
   * Ask the sync to stop; honoured up to the first write, and a sync that has begun to write runs to its end. On a
   * Harmony Touch, honoured up to the moment the remote is opened and not after, `syncAttachedTouch` says why.
   */
  readonly stop?: AbortSignal;
  /**
   * **The identifiers the remote's earlier configuration gave the devices the document kept from it**, as a takeover
   * found them, `TakenOver.formerIdentifiers`: so a delay the remote saved under one is reported by the document's device,
   * `SyncOutcome.savedDelays`, rather than under its key alone. Read on the Harmony 600, 650, 665 and 700 only, and never
   * built into the configuration.
   */
  readonly formerIdentifiers?: readonly FormerIdentifier[];
  /**
   * **How a write into flash through an adoption record makes sure the remote holds what the record says** before it
   * erases anything, `AdoptedConfigWrite.checks` on `writeConfiguration`. `fast`, the default, reads the few bytes
   * that say which configuration the remote holds and compares them with the record, and where they differ does what
   * `whenTheRemoteDiffers` says; `full` compares every block of the configuration the record holds and refuses a remote
   * that differs. After the first erase, `fast` reads back each block it wrote and not the whole configuration again,
   * so the `verify` phase reads nothing. Read only through an adoption record into flash: a unit of the libraries'
   * list, a Harmony 300 or 350 and a Harmony Touch are written as they always are.
   */
  readonly checks?: 'full' | 'fast';
  /**
   * **What a sync through an adoption record does with a remote that does not hold what its record says**: `stop`, the
   * default, ends the sync `differs` with nothing written, so the application can offer the person a backup first and
   * decide; `write` writes it all the same. **No sync takes a backup of its own**: the backup is the adoption's,
   * `adoptRemote`, `adoptFileBasedRemote` or `adoptTouch`, a call of its own, and whether the remote still holds what
   * its record says is asked beforehand of `holdsWhatItsRecordSays`, which reads only.
   *
   * * **Into flash**, on the fast path, `checks`: with `write`, the blocks the write lands in are read off the remote
   *   and the bytes past the new configuration in a block it erases are written back as they were, so nothing outside
   *   the configuration changes; the record returned states what the remote then holds. The full sequence refuses a
   *   remote that differs whatever this says.
   * * **A Harmony 300 or 350**: with `write`, a remote holding a whole configuration that is neither the record's nor
   *   the one being written is written over.
   * * **A Harmony Touch**: with `write`, the record's tags are not compared, and the remote's own changes it hands up
   *   are committed as on any sync, then the set is answered over them.
   *
   * Read only through an adoption record: a sync to a unit on the libraries' own lists of writable units is written as
   * it always is. The unit on the cable is held to the record's identity whatever this says.
   *
   * @privateRemarks
   * Decision 47 as amended on 4 December 2026.
   */
  readonly whenTheRemoteDiffers?: 'stop' | 'write';
}

/**
 * A remote that is not there: an application syncs to it and reads it as it would a remote on the cable, and it
 * answers with the events, the outcomes and the words a remote on the cable gives, its failures included, so every
 * screen of a sync and a read can be built and tried with nothing attached. Made by `pretendRemote` and by nothing
 * else: an object put together to look like one is refused.
 *
 * **What it holds**, for as long as the object lives: for a model whose configuration is written into flash, the
 * bytes of the configuration last written to it, which a sync compares by erase block as the real write does and a
 * read reads back; for a Harmony Touch, nothing but the document last synced, since a Touch's sync never asks the
 * remote what it holds.
 *
 * @privateRemarks
 * R80.
 */
export interface PretendRemote {
  readonly kind: 'pretend';
  readonly model: RecipeModel;
  /**
   * The document whose configuration it holds whole: the one last synced to it, or the one it was made with; undefined
   * when it holds none of ours, and after a write that stopped part way, which leaves it holding a part of each.
   */
  readonly holds: () => Recipe | undefined;
}

/**
 * What goes wrong in the next sync or the next read of a pretend remote, once. Each is a failure of the remote or the
 * cable, reported where the real path meets it, and the outcome says what the real path says a failure there leaves:
 *
 * * `identify`: the remote does not answer when it is asked which unit it is. **This shows after `build`**, where both
 *   real paths open the remote, since the `identify` phase reads only what the remote says without being opened and
 *   cannot fail on the cable; it ends `failed` in `identify`, as `SyncOutcome.phase` says of that work, with the remote
 *   as it was.
 * * `check` and `build`: the document refused by its check or its build, `refused` and as it was. These two are the
 *   document's and not the remote's, and stand in for a document that fails them.
 * * `backup`: reading what the remote holds stops part way, `failed` in `backup` and as it was.
 * * `hand-over`, a Harmony Touch's: the remote stops answering while it hands its own changes up, `failed` in
 *   `hand-over` and `stopped-in-hand-over`.
 * * `write`: the remote stops answering part way through the write, `failed` in `write`: for flash `write-unfinished`,
 *   the block being written left erased, and the same sync run again finishes it, as on the real remote; for a Harmony
 *   Touch, once the sync has started, `stopped-after-hand-over`.
 * * `verify`: the last block written reads back erased, `failed` in `verify` and `read-back-failed`, and the same sync
 *   run again writes it.
 * * `restart`: the restart fails, `failed` in `restart` with the remote holding the new configuration,
 *   `restart-owed`, and a restart by hand asked.
 * * `neighbour`: the first erase of the write reaches the block beside it, `failed` in `write` and `neighbour-erased`,
 *   as `writeBlock` reports it on the real remote. For flash only; a Harmony Touch erases nothing, and a Harmony 300 or
 *   350 erases its whole file at once, so for those two it fails nothing.
 *
 * **A Harmony 300 or 350** fails as its file write does: `write` with the file erased and written part way, `failed`
 * in `write` and `file-write-unfinished`; `verify` with every byte sent and the file read back otherwise, `failed` in
 * `verify` and `file-read-back-failed`; and `restart` as for flash. Any sync run again writes the file whole.
 * * `read`: the next read stops answering part way, after the windows the retries allow, as `readConfig` meets it.
 *
 * The states are `SYNC_STATES`'; a restart withheld by a check, `restart-withheld`, has no stand in, since no model a
 * pretend remote is made of withholds one.
 *
 * A phase a model's sync does not have is never entered, so failing in it fails nothing.
 */
export type PretendFailure = SyncPhase | 'neighbour' | 'read';

/** How a pretend remote behaves. */
export interface PretendOptions {
  readonly model: RecipeModel;
  /** What it holds to begin with; absent is a remote with no setup of ours, whose configuration region is erased. */
  readonly holds?: Recipe;
  /**
   * What the configuration it holds to begin with was built from, for a model whose configuration is written into
   * flash: the moment, which every stamp in it is taken from, and a catalogue for a device `holds` names and does not
   * carry. Absent, it is built at the first moment of 2026 with no catalogue, any moment before a sync's own being as good. A sync of the same document built at the same
   * moment then has nothing to write, and one built at another moment writes the blocks the stamps are in, as a remote
   * on the cable does.
   */
  readonly heldSources?: BuildSources;
  /** Fail the next sync or read where this says, and that one only, `PretendFailure`. */
  readonly failIn?: PretendFailure;
  /**
   * **A remote changed since its adoption record was last written**, by another program or a hand on its own keys: a
   * sync to it ends `differs` with nothing written, as a sync through a record ends on a remote that differs, unless
   * the request asks to write it all the same, `SyncRequest.whenTheRemoteDiffers`, or, into flash, asks for the full
   * sequence, `SyncRequest.checks`, which refuses it; and `holdsWhatItsRecordSays` answers `differs` for it. Into flash
   * its stamp is what changed, so the fast compare reports its ranges up to the stamp, as the write path reports them. It stays so until a committed sync writes it all the same. A pretend remote keeps no record and a
   * sync to it is given none, so this is how a screen of a remote that differs is built and tried with nothing attached.
   */
  readonly differs?: boolean;
  /**
   * A Harmony Touch's own abort: the next sync that reaches the write is aborted by the remote, which deletes what it
   * had gathered and keeps the set it held, `failed` with the remote as it was. Once, as `failIn` is.
   */
  readonly aborts?: boolean;
  /**
   * The power source a pretend Harmony Touch reports, `usb` when absent: on any other a sync is refused before the
   * remote is acted on, in a dry run and a commit alike, with the words the real check gives.
   */
  readonly powerSource?: TouchPowerSource;
  /**
   * How long it takes over each step, in milliseconds, so a screen can be watched moving; absent or 0 answers at once,
   * which is what a test wants. A number the caller picks: it is no measurement of any remote.
   */
  readonly stepMs?: number;
  /**
   * The identity block a read of it gives, `PretendRead.reader`, 64 bytes; absent, one made up for this pretend remote
   * alone, so two pretend remotes are two units.
   */
  readonly identity?: Uint8Array;
  /**
   * **The delays it has saved for itself**, as a Harmony 600, 650, 665 or 700 keeps them after Help held changed them:
   * each a key, which of the two delays and the value in tenths, as the remote's own store holds it. A sync reads them
   * before it writes and reports them, `SyncOutcome.savedDelays`; a sync that ends with the remote restarted on the new
   * configuration keeps only those a device of it reads back, as the remote's restore sweeps the rest at that start, and
   * keeps them all where the new configuration has no restore, as the empty one has none.
   * Ignored on a model that keeps no store.
   */
  readonly savedDelays?: readonly StoredDelay[];
}

/**
 * A read of a pretend remote, as `readConfig` takes one: the reader its commands go to, and the profile of the
 * remote's model, which says where its configuration starts. `readConfig(read.reader, read.profile, options)` then
 * reads it as it reads a remote on the cable, with the same progress, the same checks and the same failures.
 */
export interface PretendRead {
  /**
   * What a read takes and what an adoption takes besides, the identity block: `adoptRemote(read.reader, read.profile)`
   * adopts a pretend remote as it adopts one on the cable. A pretend Harmony One also answers a read of its data memory,
   * as it holds it right after it started on what it holds, `readOneLiveSettings`; any other model throws there.
   */
  readonly reader: AdoptionReader & LiveSettingsReader;
  readonly profile: RemoteProfile;
}

// ---------------------------------------------------------------------------------------------------
// What every sync shares: the events, the phases before anything is opened, and the two mappings
// ---------------------------------------------------------------------------------------------------

/**
 * The words a person is told, once, for every path. Stated once here so that the pretend remote and an attached one
 * cannot drift apart in what they ask of a person.
 */
const ATTENTION = {
  'do-not-unplug': 'Leave the remote on its cable until the sync says it is done.',
  restarting: 'The remote restarts and is away from the cable for a moment.',
  'safe-to-unplug': 'The remote can be unplugged.',
  'restart-by-hand': 'Take the batteries out of the remote and put them back.',
} as const satisfies Readonly<Record<SyncAttention, string>>;

/** What a thrown value says, as a sentence. */
const said = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * **A rail's refusal that names a switch**, the environment flags a person at the bench sets to open a write path:
 * every rail that refuses because one is not set, or because one is set that a path refuses, says which by its name,
 * `rails.ts` and `assertTouchSyncAllowed`. Those words are the bench's, and an application's user has no switch to
 * set, so `refusedWords` turns such a refusal into `SWITCHED_OFF` and keeps the rail's own words in the journal.
 */
const NAMES_A_SWITCH = /\bHARMONY_[A-Z_]+/;

/**
 * What an outcome says where a rail refused for a switch, `NAMES_A_SWITCH`. **Worded for both ways a switch refuses**:
 * one this sync needs that is not set, and one that is set where a sync does not take it, the Harmony Touch's recovery
 * switch. Which of the two it was is in the rail's words in the journal, and a person who can change the switches has
 * those.
 */
export const SWITCHED_OFF = 'the switches this process was started with do not let this sync change the remote, so nothing '
  + 'that changes it was sent';

/**
 * What a `differs` outcome says to a person, on every model: the remote was changed since its record was last written,
 * and nothing was written. What differed, in the write path's own words, is in the journal.
 */
export const REMOTE_DIFFERS = 'the remote holds something other than its record says, changed since it was last synced, '
  + 'so nothing was written';

/** The first of a list of problems and how many more there are, as one sentence. */
const firstOf = (list: readonly string[], noun: 'problem' | 'reason', of: string): string => {
  const more = list.length - 1;
  return `${list[0]!}${more === 0 ? '' : `, and ${more} more ${more === 1 ? noun : `${noun}s`} ${of} lists`}`;
};

/**
 * How one sync reports, whichever path it takes: its events, its own lines in the journal, the phase it is in, and how
 * it ends. One of these per sync, so that every path emits, journals and ends the same way.
 */
interface Reporter {
  /** A line of the sync's own, under the path's prefix: `sync: ` on the cable, the pretend remote's name otherwise. */
  readonly say: (line: string) => void;
  /** A line a write path reports itself, into the journal as it comes. */
  readonly log: (line: string) => void;
  readonly emit: (event: SyncEvent) => void;
  readonly enter: (phase: SyncPhase) => void;
  /** The phase last entered, undefined before the first. */
  readonly phase: () => SyncPhase | undefined;
  readonly end: (outcome: SyncOutcome) => SyncOutcome;
  readonly refused: (message: string) => SyncOutcome;
  /**
   * A refusal out of a thrown value, a rail's or a check's: refused with its words, but a rail's that names a switch,
   * which is refused with `SWITCHED_OFF` and keeps the rail's words in the journal, `NAMES_A_SWITCH` says why.
   */
  readonly refusedBy: (error: unknown) => SyncOutcome;
  /**
   * A remote that does not hold what its adoption record says, met where the request asked to stop there: `differs`
   * with the remote as it was, in `REMOTE_DIFFERS`' words, and the write path's own account of what differed in the
   * journal.
   */
  readonly differs: (detail: string) => SyncOutcome;
  readonly stopped: (before: string) => SyncOutcome;
  /** Whether a stop has been asked, read afresh each time since it can be asked at any moment. */
  readonly asked: () => boolean;
  /**
   * The activities the build left out, said once in the journal by the build and on every outcome after it, decision
   * 44: the one place every path, attached or pretend, says it, so the two say it alike.
   */
  readonly leftOut: (activities: readonly LeftOutActivity[]) => void;
  /**
   * The names the build cut short, said once in the journal by the build and on every outcome after it, decision 54, in
   * the one place every path says it, as the activities left out are.
   */
  readonly cutNames: (names: readonly CutName[]) => void;
  /**
   * The adoption record every outcome after this carries, `SyncOutcome.record`: set once a sync through a record has
   * read it, and again once the remote holds a new configuration whole. The one place an outcome gains it, so no way
   * a sync through a record ends goes without it.
   */
  readonly record: (record: AdoptionRecord) => void;
  /** What the remote had saved, `SyncOutcome.savedDelays`, on every outcome after it was read, as the record is. */
  readonly savedDelays: (report: SavedDelaysReport) => void;
}

/**
 * **Why an activity was left out, in the journal's words**, one entry per reason a build gives, `LeftOutReason`: the
 * `Record` makes a reason added to the codec's list a type error here until it has its words, so no activity a build
 * leaves out goes unsaid in the journal.
 */
const LEFT_OUT_WORDS = Object.entries({
  'switched-off': 'switched off',
  'no-device': 'with no device',
} satisfies Record<LeftOutReason, string>) as [LeftOutReason, string][];

function reporterOf(request: SyncRequest, say: (line: string) => void, log: (line: string) => void): Reporter {
  // An observer never stops a sync: a screen that throws between an erase and its write must not be what leaves a
  // remote without a configuration, nor, once a Touch's hand over has begun, a sync marked running on it, so what it
  // throws is dropped, as the write path drops its own observer's. The pretend remote drops it too, so a screen that
  // throws is met the same way with nothing attached.
  const emit = (event: SyncEvent): void => {
    try {
      request.onEvent(event);
    } catch {
      // Dropped on purpose.
    }
  };
  let current: SyncPhase | undefined;
  // The activities the build left out, attached to whatever outcome follows the build.
  let left: readonly LeftOutActivity[] = [];
  // The names the build cut short, attached the same way.
  let cut: readonly CutName[] = [];
  // The adoption record to keep, attached to whatever outcome follows the moment it was set.
  let kept: AdoptionRecord | undefined;
  // What the remote had saved, attached the same way.
  let saved: SavedDelaysReport | undefined;
  const end = (given: SyncOutcome): SyncOutcome => {
    const withLeft: SyncOutcome = left.length === 0 ? given : { ...given, leftOut: left.map((one) => ({ ...one })) };
    const withCut: SyncOutcome = cut.length === 0 ? withLeft : {
      ...withLeft,
      cutNames: cut.map((one) => ({ ...one, drawn: [...one.drawn] })),
    };
    const withRecord: SyncOutcome = kept === undefined ? withCut : { ...withCut, record: kept };
    const outcome: SyncOutcome = saved === undefined ? withRecord : { ...withRecord, savedDelays: saved };
    say(`${outcome.result}${outcome.phase === undefined ? '' : ` in ${outcome.phase}`}, the remote ${outcome.remote}`
      + `${outcome.state === undefined ? '' : `, ${outcome.state}`}${outcome.message === undefined ? '' : `: ${outcome.message}`}`);
    emit({ kind: 'outcome', outcome });
    return outcome;
  };
  return {
    say,
    log,
    emit,
    enter: (next) => {
      current = next;
      say(next);
      emit({ kind: 'phase', phase: next });
    },
    phase: () => current,
    end,
    refused: (message) => end({ result: 'refused', remote: 'as-before', message }),
    refusedBy: (error) => {
      const words = said(error);
      if (!(error instanceof RailError) || !NAMES_A_SWITCH.test(words)) return end({ result: 'refused', remote: 'as-before', message: words });
      say(`the rail refused: ${words}`);
      return end({ result: 'refused', remote: 'as-before', message: SWITCHED_OFF });
    },
    differs: (detail) => {
      say(`the remote differs from its record: ${detail}`);
      return end({ result: 'differs', remote: 'as-before', message: REMOTE_DIFFERS });
    },
    stopped: (before) => end({ result: 'stopped', remote: 'as-before', message: `stopped before ${before}, with nothing written` }),
    asked: () => request.stop?.aborted === true,
    leftOut: (activities) => {
      left = activities;
      // One line per reason, in the order of `LEFT_OUT_WORDS`, each naming its activities in the document's order.
      for (const [reason, words] of LEFT_OUT_WORDS) {
        const these = activities.filter((one) => one.reason === reason);
        if (these.length > 0) say(`left out, ${words}: ${these.map((one) => `activity ${one.name}${one.id === undefined ? '' : ` (${one.id})`}`).join(', ')}`);
      }
    },
    cutNames: (names) => {
      cut = names;
      // One line per name and place, in the order the build drew them.
      for (const one of names) {
        say(`cut short, ${one.owner} ${one.name}${one.id === undefined ? '' : ` (${one.id})`} at its ${one.place}: `
          + `${one.drawn.join(' ')}`);
      }
    },
    record: (record) => {
      kept = record;
    },
    savedDelays: (report) => {
      saved = report;
      say(`saved on the remote: ${'notRead' in report ? `not read, ${report.notRead}` : report.message ?? 'nothing that differs from the document'}`);
    },
  };
}

/** A delay's value in seconds as a person reads it, one decimal. */
const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;

/**
 * **What the remote had saved, held against the configuration about to be written**, `SyncOutcome.savedDelays`: the
 * slots read become the stored delays, `savedDelaysAgainst` says which differ and what becomes of each, and the
 * sentence says the same for a person.
 */
function savedDelaysReport(
  read: SavedDelaysRead,
  bytes: Uint8Array,
  document: Recipe,
  formerIdentifiers: readonly FormerIdentifier[] | undefined,
): SavedDelaysReport {

  if ('notRead' in read) return { notRead: read.notRead };
  const stored: StoredDelay[] = read.slots.map((slot) => ({
    key: slot.key,
    delay: slot.table,
    tenths: slot.value,
  }));
  const found = savedDelaysAgainst(parse(bytes), document, stored, formerIdentifiers ?? []);
  if (found.length === 0) return { found };

  const said = found.map((one) => {
    const what = `${one.delay === 'power on' ? 'power on delay' : 'delay between devices'} of ${seconds(one.savedMs)}`;
    if (one.fate === 'kept') {
      return `the ${one.device?.name ?? `device saved under key ${one.key}`}'s ${what} saved on the remote, where the document `
        + `gives ${one.documentMs === undefined ? 'none' : seconds(one.documentMs)}, which the remote keeps using`;
    }
    // `left`: the new configuration sweeps nothing, so the value stays saved and a later setup that reads its key
    // uses it again, `recipe.SavedDelayFound`.
    if (one.fate === 'left') {
      return `${one.device === undefined ? `a ${what} saved on the remote under key ${one.key}`
        : `the ${one.device.name}'s ${what} saved on the remote under its earlier setup`}, which no device of this setup `
        + `reads, and which stays saved on the remote: a later setup with a device under key ${one.key} uses it again`;
    }
    if (one.device !== undefined) {
      return `the ${one.device.name}'s ${what} saved on the remote under its earlier setup, which the remote erases at `
        + 'its next start unless the document takes it';
    }
    return `a ${what} saved on the remote under key ${one.key}, which no device of this setup reads, and which the remote `
      + 'erases at its next start';
  });

  return {
    found,
    message: `${said.join('; ')}.`.replace(/^./, (first) => first.toUpperCase()),
  };

}

/**
 * The three ways a document's configuration reaches a remote, each with a write path of its own: written into flash,
 * put on the remote as a file, or answered as documents when the remote asks. Chosen by the document's model, `wayOf`.
 */
type SyncWay =
  | 'flash'
  | 'file'
  | 'documents';

/**
 * The `identify` phase: whether the document is for the remote, by the skin the remote reports without being opened.
 * The skin a document is for is asked the way its path asks it, `recipeTarget` for a model whose configuration is
 * written into flash and the registry's choice for the others, `recipeTarget` refusing them. Undefined where it is;
 * the outcome to end with where it is not or a stop was asked.
 *
 * **The models are compared, not the printings**, `sameModel`. A document of either printing of a Harmony One, 600,
 * 650 or 700 is for a remote of either, since the two are one remote whose keys carry other words, and the
 * configuration written states the number the remote reports, decision 23, `BuildSources.skin`. **For a file the
 * enumeration names the model and not the printing**: a Harmony 300 of either printing enumerates with the family's
 * base skin, 78, and states its own in its identity file, `reference/remotes/harmony-300/usb.md`. So the printing is
 * the write's to compare, against the skin the remote's identity file states, once it is opened.
 */
function identify(r: Reporter, document: Recipe, way: SyncWay, reported: number | undefined): SyncOutcome | undefined {
  if (r.asked()) return r.stopped('identify');
  r.enter('identify');
  let skin: number;
  try {
    skin = way === 'flash' ? recipeTarget(document).skin : chooseByModel(document.model).skin;
  } catch (error) {
    return r.refused(said(error));
  }
  if (reported !== skin && !(way !== 'documents' && sameModel(reported, skin))) {
    return r.refused(`the document is for a ${document.model.name}, skin ${skin}, and the remote on the cable reports ${reported === undefined ? 'no skin' : `skin ${reported}`}`);
  }
  return undefined;
}

/**
 * Whether two skins are one model's, by the name the libraries give each skin's model, `modelNameOfSkin`: the two
 * printings of a Harmony One, 600, 650 or 700, each the other's regional twin, and, for the skin a Harmony 300
 * enumerates with, either of its printings. False where either names no model.
 */
function sameModel(reported: number | undefined, skin: number | undefined): boolean {

  if (reported === undefined || skin === undefined) return false;

  const model = modelNameOfSkin(reported);

  return model !== undefined && model === modelNameOfSkin(skin);

}

/** What `checkAndBuild` takes besides the reporter and the request. */
interface CheckAndBuildOptions {
  /** A failure the pretend remote stands in for in either phase; an attached sync passes none. */
  readonly inject?: (phase: 'check' | 'build') => string | undefined;
  /** The skin the configuration states, the remote's own where the path knows it; the document's where not given. */
  readonly skin?: number;
}

/**
 * The `check` and `build` phases, the same for every path: the document's check, refused on its first error with the
 * count of the rest, and the build from the request's sources, stating the remote's skin where `options` gives it, which leaves out the activities the document switches
 * off, R92, and those that use no device, decision 44, and says which and why, in the journal and on the outcome. A
 * note of the check, such as an activity with no device, stops nothing. `inject` lets the pretend remote stand in for a
 * document that fails either; an attached sync passes none.
 */
function checkAndBuild(
  r: Reporter,
  request: SyncRequest,
  options: CheckAndBuildOptions = {},
): { readonly built: Built } | { readonly outcome: SyncOutcome } {
  const { document } = request;
  const { inject, skin } = options;
  if (r.asked()) return { outcome: r.stopped('check') };
  r.enter('check');
  const checkFails = inject?.('check');
  if (checkFails !== undefined) return { outcome: r.refused(checkFails) };
  let errors: ReturnType<typeof recipe.check>;
  try {
    // Judged by the build it stands for: a build that leaves our record out, `BuildSources.record`, is checked with it
    // left out, so a record too large to carry does not refuse a sync whose build would never write it.
    const checkSources = request.sources.record === undefined ? undefined : { record: request.sources.record };
    errors = recipe.check(document, checkSources).filter((one) => one.severity === 'error');
  } catch (error) {
    return { outcome: r.refused(said(error)) };
  }
  if (errors.length > 0) return { outcome: r.refused(firstOf(errors.map((one) => one.message), 'problem', 'the check')) };

  if (r.asked()) return { outcome: r.stopped('build') };
  r.enter('build');
  const buildFails = inject?.('build');
  if (buildFails !== undefined) return { outcome: r.refused(buildFails) };
  let built: Built;
  try {
    // The number the configuration states is the remote's where the path gives it, decision 23, so a document of the
    // other printing builds as the remote's printing, `BuildSources.skin`.
    built = buildFromRecipe(document, skin === undefined ? request.sources : { ...request.sources, skin });
  } catch (error) {
    // Every refusal of a build is the document's or the sources', and nothing has touched the remote.
    return { outcome: r.refused(said(error)) };
  }
  // The activities the build left out, switched off or with no device, and the names it cut short: said here, once, for
  // every path.
  r.leftOut(built.leftOut);
  r.cutNames(built.cutNames);
  return { built };
}

/**
 * A write into flash as the sync sees it: called with the observer of its steps, it resolves with how the write ended
 * and the blocks it wrote or would write, or throws as `writeConfiguration` throws, `ConfigWriteStopped` for a stop it
 * honoured, `ConfigWriteRefusal` or `RailError` for a refusal, anything else for a failure.
 */
type FlashWrite = (onStep: (at: ConfigWriteStep) => void) => Promise<{
  readonly outcome: ConfigWriteResult['outcome'];
  readonly blocks: readonly number[];
}>;

/**
 * The words a failure in each phase of a write into flash is reported with, in front of what the write said: each is
 * true of that phase and of no other, so a read back that did not come back as written never reads as a write that
 * stopped part way, nor a withheld restart as a failed one. Stated once, so the pretend remote and an attached one say
 * the same, as `ATTENTION` is.
 */
const FLASH_FAILED = {
  identify: 'the remote on the cable could not be identified, so nothing was written',
  backup: 'reading what the remote holds stopped, so nothing was written',
  write: 'the write stopped part way',
  verify: 'every block was written, and the whole configuration did not read back as written',
  restart: 'the configuration is written and read back, and the restart failed',
  withheld: 'the configuration is written and read back, and the restart was withheld',
} as const;

/**
 * From the build on, for a configuration written into flash: the write's steps turned into phases and progress, and
 * how it ended into the outcome.
 *
 * **Which phase a failure is in decides what the remote is left as and what the outcome says**, and that is tracked
 * by the steps the write itself reports: until the unit is identified a failure is `identify`'s, and until the first
 * command that changes the remote, `backup`'s, the remote as it was either way; from there until the whole
 * configuration has read back it holds a part of each, `write-unfinished` while the blocks are written and
 * `read-back-failed` once they all are, and the same sync run again is the way out, since the write recognises its
 * own interrupted blocks; once it has read back whole it holds the new configuration and only the restart is owed,
 * `restart-withheld` where a check before the restart refused it and `restart-owed` where the restart itself failed.
 */
async function intoFlash(
  r: Reporter,
  request: SyncRequest,
  write: FlashWrite,
  onWhole?: () => void,
  onBegun?: () => void,
): Promise<SyncOutcome> {
  // What the write reports, turned into phases and progress. `at`, `began`, `verified` and `restarting` are what a
  // failure is judged by: the phase whose work was going on, whether anything that changes the remote was sent,
  // whether the whole configuration read back as written, and whether the restart was sent.
  // Widened on purpose: the step observer assigns it, which the compiler's narrowing does not follow.
  let at = 'identify' as SyncPhase;
  let began = false;
  let verified = false;
  let restarting = false;
  const onStep = (step: ConfigWriteStep): void => {
    if (step.step === 'identified') {
      at = 'backup';
      r.say(`the remote on the cable is ${step.unit}`);
    } else if (step.step === 'comparing') {
      if (r.phase() !== 'backup') r.enter('backup');
      r.emit({ kind: 'progress', phase: 'backup', done: step.done, total: step.total });
    } else if (step.step === 'writing') {
      if (step.done === 0) {
        began = true;
        at = 'write';
        // From here the remote holds a part of this build until the write is whole: a sync through an adoption
        // record now states the build's moment in the record it returns, so the sync run again builds the same bytes.
        onBegun?.();
        r.emit({ kind: 'attention', attention: 'do-not-unplug', message: ATTENTION['do-not-unplug'] });
        r.enter('write');
      } else {
        r.emit({ kind: 'progress', phase: 'write', done: step.done, total: step.total });
      }
    } else if (step.step === 'verifying') {
      at = 'verify';
      r.enter('verify');
    } else if (step.step === 'verified') {
      // Read back whole: from here a failure leaves the new configuration in place with the restart owed. The phase
      // is entered with the restart itself, so a screen moves on when the remote is about to leave the cable.
      verified = true;
      at = 'restart';
      // The remote holds the new configuration whole from here, whatever the restart does: a sync through an adoption
      // record now states that in the record it returns, so the next sync compares with what is there.
      onWhole?.();
    } else {
      restarting = true;
      r.emit({ kind: 'attention', attention: 'restarting', message: ATTENTION.restarting });
      r.enter('restart');
    }
  };

  if (r.asked()) return r.stopped('the remote was opened');
  try {
    const result = await write(onStep);
    if (result.outcome === 'nothing to write') return r.end({ result: 'nothing-to-write', remote: 'as-before', message: 'the remote already holds this configuration' });
    if (result.outcome === 'dry run') {
      return r.end({
        result: 'dry-run', remote: 'as-before',
        message: `everything up to the write was done, and ${result.blocks.length} ${result.blocks.length === 1 ? 'block' : 'blocks'} would be written`,
      });
    }
    r.emit({ kind: 'attention', attention: 'safe-to-unplug', message: ATTENTION['safe-to-unplug'] });
    return r.end({ result: 'written', remote: 'new-configuration' });
  } catch (error) {
    if (error instanceof ConfigWriteStopped) return r.stopped('the write');
    if (!began) {
      // Nothing that changes the remote was sent: a remote that differs from its record where the request asked to stop
      // there, a refusal of the write or of a rail, or a failure while the unit was identified or what it holds was read.
      if (error instanceof RemoteDiffers) return r.differs(said(error));
      if (error instanceof ConfigWriteRefusal || error instanceof RailError) return r.refusedBy(error);
      const phase = at === 'identify' ? 'identify' : 'backup';
      return r.end({ result: 'failed', remote: 'as-before', phase, message: `${FLASH_FAILED[phase]}: ${said(error)}` });
    }
    if (restarting) {
      r.emit({ kind: 'attention', attention: 'restart-by-hand', message: ATTENTION['restart-by-hand'] });
      return r.end({
        result: 'failed', remote: 'new-configuration', phase: 'restart', state: 'restart-owed',
        message: `${FLASH_FAILED.restart}: ${said(error)}`,
      });
    }
    if (verified) {
      // Between the read back and the restart only the check that can withhold the restart runs, so whatever ended the
      // write here kept the restart from being sent, and nothing is asked of a person: the check's words say why.
      return r.end({
        result: 'failed', remote: 'new-configuration', phase: 'restart', state: 'restart-withheld',
        message: `${FLASH_FAILED.withheld}: ${said(error)}`,
      });
    }
    if (error instanceof BlockWriteError && error.message.includes(BlockWriteError.NEIGHBOUR_ERASED)) {
      // Chosen by the block write's own constant, so a rewording of its message cannot turn this back into a write
      // left unfinished, whose way back, the same sync again, is the one thing this state must not be offered.
      return r.end({
        result: 'failed', remote: 'needs-recovery', phase: 'write', state: 'neighbour-erased',
        message: `${FLASH_FAILED.write}: ${said(error)}`,
      });
    }
    if (at === 'verify') {
      return r.end({
        result: 'failed', remote: 'needs-recovery', phase: 'verify', state: 'read-back-failed',
        message: `${FLASH_FAILED.verify}: ${said(error)}`,
      });
    }
    return r.end({
      result: 'failed', remote: 'needs-recovery', phase: 'write', state: 'write-unfinished',
      message: `${FLASH_FAILED.write}: ${said(error)}`,
    });
  }
}

/**
 * A file put on a Harmony 300 or 350 as the sync sees it: called with the observer of its steps, it resolves with
 * whether it wrote and what it wrote or would write, or throws as `writeFileFamilyConfiguration` throws,
 * `FileWriteStopped` for a stop it honoured, `RailError` for a refusal, anything else for a failure.
 */
type FileWrite = (onStep: (at: FileWriteStep) => void) => Promise<{
  readonly written: boolean;
  readonly bytes: number;
  readonly chunks: number;
}>;

/** What a file write reports as `FileWrite` wants it: whether it wrote, and what it wrote or would write. */
const fileWritten = (result: FileFamilyWriteResult): Awaited<ReturnType<FileWrite>> => ({
  written: result.written !== undefined,
  bytes: result.container.length,
  chunks: result.chunks,
});

/**
 * The words a failure in each phase of a file put on a Harmony 300 or 350 is reported with, in front of what the write
 * said, each true of that phase, as `FLASH_FAILED`'s are. Stated once, so the pretend remote and an attached one say
 * the same.
 */
const FILE_FAILED = {
  identify: 'the remote on the cable could not be identified, so nothing was written',
  backup: 'reading what the remote holds stopped, so nothing was written',
  write: 'the write stopped part way, after the remote erased the configuration it held',
  verify: 'the whole configuration was sent, and it did not read back as written',
  restart: 'the configuration is written and read back, and the restart failed',
} as const;

/**
 * From the build on, for a configuration put on a Harmony 300 or 350 as a file: the write's steps turned into phases
 * and progress, and how it ended into the outcome.
 *
 * **Which phase a failure is in decides what the remote is left as**, as for flash, by the steps the write reports:
 * until the unit is identified a failure is `identify`'s, and until the open for writing, `backup`'s, the remote as it
 * was either way; from the open, which erases the whole file before the remote answers it, until the file has read
 * back whole the remote holds no whole configuration, `file-write-unfinished` while the chunks are written and
 * `file-read-back-failed` once all were sent; once it has read back whole only the restart is owed, `restart-owed`.
 *
 * **Progress, where the protocol states a total.** The file as the remote holds it is read before the unit is judged,
 * since one round of reads gives the identity and the file, so `backup` is entered with that read's first piece and
 * reports the bytes in hand of the size the remote stated; a commit reads it once more before the open for writing,
 * which `backup` reports again. The write reports one per write command answered, and `verify` the read back's bytes
 * as `backup` does.
 */
async function intoFile(
  r: Reporter,
  write: FileWrite,
  onWhole?: () => void,
): Promise<SyncOutcome> {
  // The phase whose work was going on, whether the open that erases was sent, and whether the restart was. Widened on
  // purpose: the step observer assigns them, which the compiler's narrowing does not follow.
  let at = 'identify' as SyncPhase;
  let began = false;
  let restarting = false;
  const onStep = (step: FileWriteStep): void => {
    if (step.step === 'reading') {
      // Before the unit is judged, so a failure here is still `identify`'s: `at` moves with `identified` alone.
      if (r.phase() !== 'backup') r.enter('backup');
      r.emit({ kind: 'progress', phase: 'backup', done: step.done, total: step.total });
    } else if (step.step === 'identified') {
      at = 'backup';
      r.say(`the remote on the cable is ${step.unit}`);
      if (r.phase() !== 'backup') r.enter('backup');
    } else if (step.step === 'compared') {
      r.say(`the remote holds ${step.holds}`);
    } else if (step.step === 'writing') {
      if (step.done === 0) {
        began = true;
        at = 'write';
        r.emit({ kind: 'attention', attention: 'do-not-unplug', message: ATTENTION['do-not-unplug'] });
        r.enter('write');
      } else {
        r.emit({ kind: 'progress', phase: 'write', done: step.done, total: step.total });
      }
    } else if (step.step === 'verifying') {
      at = 'verify';
      r.enter('verify');
    } else if (step.step === 'reading-back') {
      r.emit({ kind: 'progress', phase: 'verify', done: step.done, total: step.total });
    } else if (step.step === 'verified') {
      // Read back whole: from here the remote holds the new configuration, whatever the restart does, and a sync
      // through an adoption record states that in the record it returns.
      at = 'restart';
      onWhole?.();
    } else {
      restarting = true;
      r.emit({ kind: 'attention', attention: 'restarting', message: ATTENTION.restarting });
      r.enter('restart');
    }
  };

  if (r.asked()) return r.stopped('the remote was opened');
  try {
    const result = await write(onStep);
    if (!result.written) {
      return r.end({
        result: 'dry-run', remote: 'as-before',
        message: `everything up to the write was done, and a configuration of ${result.bytes} bytes would be written `
          + `whole, in ${result.chunks} ${result.chunks === 1 ? 'write command' : 'write commands'}`,
      });
    }
    r.emit({ kind: 'attention', attention: 'safe-to-unplug', message: ATTENTION['safe-to-unplug'] });
    return r.end({ result: 'written', remote: 'new-configuration' });
  } catch (error) {
    if (error instanceof FileWriteStopped) return r.stopped('the write');
    if (!began) {
      // Nothing that erases was sent: a remote that differs from its record where the request asked to stop there, a
      // refusal of the write or of a rail, or a failure while the unit was identified or what it holds was read.
      if (error instanceof RecordNotHeld) return r.differs(said(error));
      if (error instanceof RailError) return r.refusedBy(error);
      const phase = at === 'identify' ? 'identify' : 'backup';
      return r.end({ result: 'failed', remote: 'as-before', phase, message: `${FILE_FAILED[phase]}: ${said(error)}` });
    }
    if (restarting || at === 'restart') {
      r.emit({ kind: 'attention', attention: 'restart-by-hand', message: ATTENTION['restart-by-hand'] });
      return r.end({
        result: 'failed', remote: 'new-configuration', phase: 'restart', state: 'restart-owed',
        message: `${FILE_FAILED.restart}: ${said(error)}`,
      });
    }
    if (at === 'verify') {
      return r.end({
        result: 'failed', remote: 'needs-recovery', phase: 'verify', state: 'file-read-back-failed',
        message: `${FILE_FAILED.verify}: ${said(error)}`,
      });
    }
    return r.end({
      result: 'failed', remote: 'needs-recovery', phase: 'write', state: 'file-write-unfinished',
      message: `${FILE_FAILED.write}: ${said(error)}`,
    });
  }
}

/**
 * The two lines of the answerer's account that move a screen on, out of `SYNC_LINES`, its own list of every line it
 * reports: the hand over starting, the first request that acts on the remote, and the sync started. Taken from the
 * list rather than typed again, and `sync-attached-touch.test.ts` holds that each is still one of its forms and that
 * the events follow it.
 */
const HANDING_OVER = SYNC_LINES.find((form) => form.test('sync: handing over the remote\'s changes'))!;
const STARTED = SYNC_LINES.find((form) => form.test('sync: started'))!;

/**
 * The words a failure in each phase of an answered sync is reported with, in front of the answerer's reason, each true
 * of that phase: the remote not opened or not identified, the hand over stopped, the hand over ended with the sync not
 * started, and the sync stopped while the remote was being answered. The same for every path, as `FLASH_FAILED` is.
 */
const TOUCH_FAILED = {
  identify: 'the remote could not be opened and identified, so nothing that acts on it was sent',
  handOver: 'the sync stopped while the remote handed its own changes up',
  notStarted: 'the remote handed its own changes up, and the sync was not started',
  write: 'the sync stopped while the remote was being answered',
} as const;

/** The dry run's words for a set of documents, the same for every path. */
const documentsDryRun = (documents: number, pictures: number): string =>
  `everything before the remote is acted on was done, and the set holds ${documents} ${documents === 1 ? 'document' : 'documents'} `
  + `and ${pictures} ${pictures === 1 ? 'picture' : 'pictures'}`;

/** What a sync delivered as documents needs from its path, once the set is made and has passed the gate. */
/** How far an answered sync is, in documents and pictures the remote asked for, `TouchSyncOptions.onProgress`. */
type TouchProgress = (progress: { readonly done: number; readonly total: number }) => void;

interface DocumentDelivery {
  /** A dry run's one read: the remote's power source, opened for and closed again; throws as the open or the read does. */
  readonly powerSource: () => Promise<TouchPowerSource>;
  /**
   * What a commit does before the remote is opened, the flags, the folder and the set kept: a refusal, or undefined.
   * A rail's refusal is thrown, so that one naming a switch is worded as `refusedBy` words it; anything else it throws,
   * a keeper whose folder or keep fails, ends the sync `failed` with the remote as it was.
   */
  readonly beforeCommit: () => string | undefined;
  /**
   * The answered sync, its account reported line by line and its progress as `TouchSyncOptions.onProgress` tells it;
   * throws only before anything acts, as `answerTouchSync`.
   */
  readonly answer: (report: (line: string) => void, progress: TouchProgress) => Promise<TouchSyncOutcome>;
  /** Called with the outcome of a sync that finished, before the sync's own outcome is made: the record's update. */
  readonly finished?: (outcome: TouchSyncOutcome) => void;
}

/**
 * From the gate on, for a remote given documents: a dry run's power source, and a commit's answered sync, whose
 * account becomes the events and whose outcome becomes the sync's.
 *
 * **A dry run reads the remote's power source and ends**, refusing on any source but `usb` as a commit would, since a
 * dry run exists to say up front whether a commit would go through. **A stop is honoured up to the moment the remote
 * is opened, and never after**: the answerer takes no stop, so once it is called the sync runs to its end.
 *
 * **What the outcome says**, `SyncOutcome`'s header: `written` once the remote committed and finished; a refusal
 * before the remote was acted on `refused` and `as-before`, a power source but `usb` among them; one after it `failed`
 * and `needs-recovery`, in the phase it happened in and with the state the answerer's stage says it left, in words of
 * that phase and the answerer's reason; the remote's own abort `failed` and `as-before`. A throw out of the answer is
 * always before anything acts: a rail's refusal is `refused`, anything else, the open or the session failing,
 * `failed` in `identify`, and either `as-before`. **The answerer's recovery order and abort cost are not in the
 * message**: they are the bench's commands, and the journal has them as the answerer reported them; an application
 * reads the same from the state, `SYNC_STATES`.
 */
async function deliverDocuments(
  r: Reporter, request: SyncRequest, counts: { readonly documents: number; readonly pictures: number }, path: DocumentDelivery,
): Promise<SyncOutcome> {
  if (!request.commit) {
    // The power source, the one thing a dry run reads off the remote: a read, closed again before the dry run ends.
    if (r.asked()) return r.stopped('the remote was opened');
    let source: TouchPowerSource;
    try {
      source = await path.powerSource();
    } catch (error) {
      // Nothing that acts was sent: the guard refused the read, or the open or the read failed, which is the remote
      // not being opened and identified.
      if (error instanceof RailError) return r.refusedBy(error);
      return r.end({ result: 'failed', remote: 'as-before', phase: 'identify', message: `${TOUCH_FAILED.identify}: ${said(error)}` });
    }
    r.say(`power source, ${describePowerSource(source)}`);
    const unpowered = touchPowerRefusal(source);
    if (unpowered !== undefined) return r.refused(unpowered);
    return r.end({ result: 'dry-run', remote: 'as-before', message: documentsDryRun(counts.documents, counts.pictures) });
  }

  // The last moment a stop is honoured, the header says why.
  if (r.asked()) return r.stopped('the remote was opened');
  // A keeper that cannot make its folder or keep the set fails before anything is opened, and an application learns
  // of it through the outcome as of every other failure, never as a throw out of `syncDocument`; the same as the
  // keeper of a write into flash. A keeper's failure is the build's, whose result it was keeping, in its own words.
  let before: string | undefined;
  try {
    before = path.beforeCommit();
  } catch (error) {
    if (error instanceof RailError) return r.refusedBy(error);
    return r.end({ result: 'failed', remote: 'as-before', phase: 'build', message: said(error) });
  }
  if (before !== undefined) return r.refused(before);

  /** The answerer's account: every line into the journal, and the two that move a screen on, into events. */
  const report = (line: string): void => {
    r.log(line);
    if (HANDING_OVER.test(line)) {
      // From the hand over on, the remote has been acted on: a cable pulled now can leave a sync marked running.
      r.emit({ kind: 'attention', attention: 'do-not-unplug', message: ATTENTION['do-not-unplug'] });
      r.enter('hand-over');
    } else if (STARTED.test(line)) {
      r.enter('write');
    }
  };
  // The answerer's count, from the first list of the sync down: in `write`, which its line has entered by then.
  const progress: TouchProgress = (at) => {
    r.emit({ kind: 'progress', phase: 'write', done: at.done, total: at.total });
  };
  let outcome: TouchSyncOutcome;
  try {
    outcome = await path.answer(report, progress);
  } catch (error) {
    // Every throw of the answer is before anything that acts on the remote was sent: a rail's refusal, or the remote
    // not opened, its power source not read or its unit not identified, which is `identify`'s work.
    if (error instanceof RailError) return r.refusedBy(error);
    return r.end({ result: 'failed', remote: 'as-before', phase: 'identify', message: `${TOUCH_FAILED.identify}: ${said(error)}` });
  }
  if (outcome.ending === 'finished') {
    path.finished?.(outcome);
    r.emit({ kind: 'attention', attention: 'safe-to-unplug', message: ATTENTION['safe-to-unplug'] });
    return r.end({ result: 'written', remote: 'new-configuration' });
  }
  if (outcome.notHeld === true) {
    // Through an adoption record, the remote was found changed since: the run delivered nothing, and what it committed
    // is what the remote held, its own changes under a tag of ours, so no sync is left running and nothing is owed.
    r.emit({ kind: 'attention', attention: 'safe-to-unplug', message: ATTENTION['safe-to-unplug'] });
    return r.differs(outcome.reason ?? 'the remote no longer holds what the adoption record says');
  }
  if (outcome.ending === 'aborted') {
    // The remote's own abort deletes the set it was gathering and reloads the one it held before it is queued,
    // `reference/architectures/harmony-touch/answering-a-sync.md` "How a sync aborts", so nothing is left running.
    r.emit({ kind: 'attention', attention: 'safe-to-unplug', message: ATTENTION['safe-to-unplug'] });
    return r.end({
      result: 'failed', remote: 'as-before', ...phaseNow(r),
      message: 'the remote aborted the sync, deleted what it had gathered and kept the set it held',
    });
  }
  const reason = outcome.reason ?? 'no reason given';
  if (!outcome.acted) return r.refused(reason);
  // Acted on, so the answerer stood in the hand over or past it. Its stage says what an abort would cost and so which
  // state the remote is in; the phase last entered says whether the sync had started. An error of the cable or the
  // remote comes with the answerer's own words for one in front, which the lead says already.
  const why = reason.startsWith(RUN_STOPPED) ? reason.slice(RUN_STOPPED.length) : reason;
  if (outcome.stage === 'hand over') {
    return r.end({ result: 'failed', remote: 'needs-recovery', phase: 'hand-over', state: 'stopped-in-hand-over', message: `${TOUCH_FAILED.handOver}: ${why}` });
  }
  const started = r.phase() === 'write';
  return r.end({
    result: 'failed', remote: 'needs-recovery', phase: started ? 'write' : 'hand-over', state: 'stopped-after-hand-over',
    message: `${started ? TOUCH_FAILED.write : TOUCH_FAILED.notStarted}: ${why}`,
  });
}

/** The phase last entered as an outcome's `phase`, or nothing before the first. */
const phaseNow = (r: Reporter): { readonly phase?: SyncPhase } => {
  const phase = r.phase();
  return phase === undefined ? {} : { phase };
};

/**
 * The set a build of documents is delivered as, through the answerer's gate, `touchSetOf`; the outcome where the gate
 * refuses it, with nothing opened, as the answerer would refuse it with nothing sent.
 */
function setOf(r: Reporter, built: Extract<Built, { kind: 'documents' }>, addresses: Readonly<Record<string, string>>): TouchSet | SyncOutcome {
  const made = touchSetOf(built, addresses);
  if ('refusals' in made) return r.refused(firstOf(made.refusals, 'reason', 'the gate'));
  r.say(`built ${Object.keys(built.documents).length} documents and ${built.pictures.length} pictures, `
    + `a set of ${made.set.answers.length} answers the gate passes`);
  return made.set;
}

// ---------------------------------------------------------------------------------------------------
// The pretend remote
// ---------------------------------------------------------------------------------------------------

/** What `pretendRemote` keeps for a pretend remote, apart from the object an application holds. */
interface PretendState {
  holds: Recipe | undefined;
  failIn: PretendFailure | undefined;
  /** Whether it differs from its record, `PretendOptions.differs`, until a committed sync writes it all the same. */
  differs: boolean;
  aborts: boolean;
  readonly powerSource: TouchPowerSource;
  readonly stepMs: number;
  /** The skin it reports without being opened, as a remote on the cable reports it in its release word. */
  readonly skin: number;
  /** Its model's architecture, which says how large an erase block is and where a read finds the configuration. */
  readonly architecture: number | undefined;
  /** Its configuration region from the region's base, whole blocks where it was written; undefined is erased. */
  region: Uint8Array | undefined;
  /** The identity block it gives a read, `PretendOptions.identity`. */
  readonly identity: Uint8Array;
  /** The firmware build its version block states, `pretendFirmware`. */
  readonly firmware: number;
  /** The delays it has saved for itself, `PretendOptions.savedDelays`. */
  store: readonly StoredDelay[];
}

/** Every pretend remote made here, by its object: what tells one made by `pretendRemote` from one put together. */
const PRETEND = new WeakMap<PretendRemote, PretendState>();

/** The state of a pretend remote made here, or a refusal of one put together by hand. */
function stateOf(remote: PretendRemote): PretendState {
  const state = PRETEND.get(remote);
  if (state === undefined) throw new TypeError('a pretend remote comes through pretendRemote: this one was put together by hand');
  return state;
}

/**
 * **What a pretend remote says of itself to `holdsWhatItsRecordSays`**: the skin it reports, its identity block, and
 * whether it differs from its record, `PretendOptions.differs`. Not on any entry: the pretend's state stays in this
 * module, and the check asks it here. Throws `TypeError` for a pretend remote put together by hand, as a sync does.
 */
export function pretendRecordFacts(remote: PretendRemote): {
  readonly skin: number;
  readonly identity: Uint8Array;
  readonly differs: boolean;
} {

  const state = stateOf(remote);

  return {
    skin: state.skin,
    identity: Uint8Array.from(state.identity),
    differs: state.differs,
  };

}

/** The moment a pretend remote's first configuration is built at, where `PretendOptions.heldSources` names none. */
const PRETEND_HELD_AT = '2026-01-01T00:00:00';

/**
 * A pretend remote of a model, holding the configuration built from `options.holds` where one is given. Throws
 * `RangeError` for a model the library does not know, for a `holds` document of another model and for a negative
 * `stepMs`.
 *
 * @privateRemarks
 * R80.
 */
export function pretendRemote(options: PretendOptions): PretendRemote {
  const stepMs = options.stepMs ?? 0;
  if (!Number.isFinite(stepMs) || stepMs < 0) throw new RangeError(`a pretend remote cannot take ${String(options.stepMs)} milliseconds over a step`);
  if (options.identity !== undefined && options.identity.length !== IDENTITY_BYTES) {
    throw new RangeError(`a pretend remote's identity block is ${IDENTITY_BYTES} bytes, and this is ${options.identity.length}`);
  }
  // The model as the library knows it: a skin to report, an architecture, and the kind of family that builds for it.
  let choice: ReturnType<typeof chooseByModel>;
  try {
    choice = chooseByModel(options.model);
  } catch (error) {
    throw new RangeError(`a pretend remote is of a model the library knows: ${said(error)}`);
  }
  // What it holds to begin with, built now where its model's configuration is written into flash, so that a read
  // before any sync reads it and the first sync compares with it, as a remote on the cable is read and compared.
  let region: Uint8Array | undefined;
  if (options.holds !== undefined) {
    if (options.holds.model.name !== options.model.name) {
      throw new RangeError(`a pretend ${options.model.name} cannot hold a document for a ${options.holds.model.name}`);
    }
    if (choice.family.kind === 'compiled') {
      const built = buildFromRecipe(options.holds, options.heldSources ?? { builtAt: PRETEND_HELD_AT });
      if (built.kind === 'configuration') region = Uint8Array.from(built.bytes);
    }
  }
  const state: PretendState = {
    holds: options.holds,
    failIn: options.failIn,
    differs: options.differs === true,
    aborts: options.aborts === true,
    powerSource: options.powerSource ?? 'usb',
    stepMs,
    skin: choice.skin,
    architecture: choice.model?.architecture,
    region,
    identity: Uint8Array.from(options.identity ?? madeUpIdentity()),
    firmware: pretendFirmware(options.model.name),
    store: (options.savedDelays ?? []).map((one) => ({ ...one })),
  };
  const remote: PretendRemote = { kind: 'pretend', model: options.model, holds: () => state.holds };
  PRETEND.set(remote, state);
  return remote;
}

/**
 * An identity block made up for one pretend remote: the serial field's filler, as every remote's, and two GUIDs of
 * random bytes, so a pretend remote is a unit of its own and an adoption of it identifies it.
 */
function madeUpIdentity(): Uint8Array {
  const block = new Uint8Array(IDENTITY_BYTES);
  block.fill(0xee, IDENTITY_FIELDS.serial, IDENTITY_FIELDS.guidA);
  block.set(randomBytes(IDENTITY_FIELDS.trailer - IDENTITY_FIELDS.guidA), IDENTITY_FIELDS.guidA);
  return block;
}

/**
 * The firmware build a pretend remote states in its version block, as the block's first field packs it, `0x34` for
 * 3.4: the latest build its model's write end was read in, so a pretend remote answers as a remote that can be written
 * would, its settings store read where that build's is, and 0 for a model with none.
 */
function pretendFirmware(model: string): number {
  // The cast names what `hasOwn` just established, which the compiler does not carry over to the string.
  const builds: readonly string[] = Object.hasOwn(CONFIG_WRITE_MODELS, model)
    ? CONFIG_WRITE_MODELS[model as keyof typeof CONFIG_WRITE_MODELS].sequenceReadOn
    : [];
  const latest = builds.at(-1)?.split('.').map(Number);
  return latest === undefined ? 0 : (latest[0]! << 4) | latest[1]!;
}

/** One step of a pretend remote's time, `PretendOptions.stepMs`. */
const pause = async (state: PretendState): Promise<void> => {
  if (state.stepMs > 0) await new Promise<void>((resolve) => { setTimeout(resolve, state.stepMs); });
};

/**
 * What the pretend remote's stand ins throw when told to fail, each in the form a real failure there takes: a remote
 * that does not answer, a block that reads back otherwise than written, a restart not taken. The words that say which
 * phase it was are not here: they are put in front by the stage every path shares, `FLASH_FAILED` and `TOUCH_FAILED`,
 * as they are in front of a real failure's.
 */
const PRETEND_FAILS = {
  identify: 'the remote did not answer when it was asked which unit it is',
  backup: 'the remote stopped answering',
  write: 'the remote stopped answering',
  // In the words that end the real refusal, its constant among them, so a caller tells it apart the same way.
  neighbour: `the erase reached the block beside the one it was told to erase, and ${BlockWriteError.NEIGHBOUR_ERASED}: `
    + 'send nothing more to this unit',
  verify: 'the last block written reads back erased',
  // A file's read back, in the words the real write's own failure takes.
  verifyFile: 'the write did not verify: the read back differs',
  restart: 'the remote did not take the restart',
  check: 'the document was refused by its check',
  build: 'the document could not be built',
  // What the write path's own account of a remote that differs from its record says, in its form.
  differs: 'the remote holds another configuration than its record says, changed since it was last synced',
} as const;

/**
 * **A pretend remote that differs from its record**, `PretendOptions.differs`, met where the real write path meets one:
 * with the request asking to stop there, the write path's refusal of it, thrown, which the stage every path shares
 * turns into `differs`; asked to write it all the same, nothing, and the write goes on. Into flash, `held` given, the
 * compare is reported as the real one reports it: on the fast path the ranges of the configuration's identity up to its
 * stamp, `identityOf`, and on the full sequence every block of the configuration, which ends in the refusal of a
 * backup not current, whatever the request says of a remote that differs.
 */
function pretendDiffers(
  state: PretendState,
  request: SyncRequest,
  held?: { readonly bytes: Uint8Array; readonly blockSize: number; readonly onStep: (step: ConfigWriteStep) => void },
): void {

  if (!state.differs) return;

  if (held !== undefined && request.checks === 'full') {

    const total = Math.ceil(held.bytes.length / held.blockSize);

    for (let done = 1; done < total; done += 1) held.onStep({ step: 'comparing', done, total });

    throw new ConfigWriteRefusal(`${PRETEND_FAILS.differs}. So ${ConfigWriteRefusal.BACKUP_NOT_CURRENT}, and nothing `
      + 'was written.');
  }

  if (request.whenTheRemoteDiffers === 'write') return;

  if (held === undefined) throw new RecordNotHeld(PRETEND_FAILS.differs);

  const known = identityOf(held.bytes);
  const ranges = 'none' in known ? [] : known.ranges;
  const upTo = ranges.findIndex((range) => range.what === 'stamp');

  for (let k = 0; k <= upTo; k += 1) held.onStep({ step: 'comparing', done: k + 1, total: ranges.length });

  throw new RemoteDiffers(PRETEND_FAILS.differs);

}

/** Made up addresses for a pretend Harmony Touch's set, one per configuration document, each keyed by its name. */
const PRETEND_ADDRESSES: Readonly<Record<string, string>> = Object.fromEntries(
  harmonyTouch.CONFIGURATION_DOCUMENTS.map((name) => [name, `harmony://pretend/${name}`]),
);

/**
 * The pretend remote's write into flash, in `writeConfiguration`'s steps and order: asked which unit it is, every block
 * that differs read and compared, nothing to write where none differs, a dry run ended there, a stop honoured there and
 * nowhere later, then the blocks erased and written one by one, the whole read back and the restart. **The blocks are
 * the real write's**, `blocksDiffering` over what it holds and what was built, at its model's erase block size, so a
 * screen's counts are the counts a remote on the cable would give for the same two configurations.
 */
function pretendFlashWrite(
  state: PretendState,
  request: SyncRequest,
  bytes: Uint8Array,
  failIn: PretendFailure | undefined,
  name: string,
  onSavedDelays: (read: SavedDelaysRead) => void,
): FlashWrite {
  return async (onStep) => {
    await pause(state);
    if (failIn === 'identify') throw new Error(PRETEND_FAILS.identify);
    onStep({ step: 'identified', unit: `a pretend ${name}` });
    // What it has saved, read where the real write reads it: once identified, on a model that keeps a store, and
    // the reason instead on a build whose store's shape is not read.
    if (DELAY_TABLES[state.architecture ?? -1] !== undefined) {
      let notRead: string | undefined;
      try {
        delayTablesOf(state.architecture, `${state.firmware >> 4}.${state.firmware & 0x0f}`);
      } catch (error) {
        notRead = said(error);
      }
      onSavedDelays(notRead !== undefined ? { notRead } : {
        slots: state.store.map((one, k) => ({
          table: one.delay,
          slot: k,
          key: one.key,
          value: one.tenths,
        })),
      });
    }
    // Every model a document is synced into flash for has a write target, `CONFIG_WRITE_MODELS`; the refusal is
    // `writeConfiguration`'s own for an architecture with none.
    const blockSize = ERASE_BLOCK_SIZE[state.architecture ?? -1];
    if (blockSize === undefined) throw new ConfigWriteRefusal(`architecture ${String(state.architecture)} has no write target`);
    const held = state.region ?? new Uint8Array(0);
    const length = Math.ceil(Math.max(held.length, bytes.length) / blockSize) * blockSize;
    // What it holds, in whole blocks, erased past its end; and what it should hold, the new configuration over it.
    const region = new Uint8Array(length).fill(0xff);
    region.set(held, 0);
    const target = Uint8Array.from(region);
    target.set(bytes, 0);
    // A remote changed since its record is found by the compare, before anything is erased, in a dry run as in a commit.
    pretendDiffers(state, request, { bytes: held, blockSize, onStep });
    const blocks = blocksDiffering(region, target, 0, blockSize);
    if (blocks.length === 0) return { outcome: 'nothing to write', blocks };
    for (let done = 1; done <= blocks.length; done += 1) {
      await pause(state);
      // A read that stops part way, at the block half way through, before it is reported compared, as the real write
      // reports a block only once it is read. With one block to compare, no block is reported and the failure shows
      // after the build, as it does on the cable.
      if (failIn === 'backup' && done === Math.ceil(blocks.length / 2)) throw new Error(PRETEND_FAILS.backup);
      onStep({ step: 'comparing', done, total: blocks.length });
    }
    if (!request.commit) return { outcome: 'dry run', blocks };
    // The one point a stop is honoured, as in the real write: every block compared and nothing changed.
    if (request.stop?.aborted === true) throw new ConfigWriteStopped('stopped before anything was written');
    onStep({ step: 'writing', done: 0, total: blocks.length });
    // From the first erase the remote holds no document of ours whole until the write is read back, and what it holds
    // is what the write through its record goes on to say.
    state.region = region;
    state.holds = undefined;
    state.differs = false;
    const failAt = failIn === 'write' || failIn === 'neighbour' ? Math.floor(blocks.length / 2) : -1;
    for (const [k, block] of blocks.entries()) {
      await pause(state);
      region.fill(0xff, block, block + blockSize);
      // The block erased and not written, which the same sync run again finishes.
      if (k === failAt && failIn === 'write') throw new Error(PRETEND_FAILS.write);
      // The erase reaching the block above as well, as far as the region holds it, which no sync puts back.
      if (k === failAt) {
        region.fill(0xff, block + blockSize, Math.min(block + 2 * blockSize, region.length));
        throw new BlockWriteError(PRETEND_FAILS.neighbour);
      }
      region.set(target.subarray(block, block + blockSize), block);
      onStep({ step: 'writing', done: k + 1, total: blocks.length });
    }
    onStep({ step: 'verifying' });
    await pause(state);
    if (failIn === 'verify') {
      // What reads back differs: the last block written reads erased, so a sync run again writes it.
      const last = blocks.at(-1)!;
      region.fill(0xff, last, last + blockSize);
      throw new Error(PRETEND_FAILS.verify);
    }
    onStep({ step: 'verified' });
    state.holds = request.document;
    onStep({ step: 'restarting' });
    await pause(state);
    if (failIn === 'restart') throw new Error(PRETEND_FAILS.restart);
    // Restarted on the new configuration, whose restore reads back what its devices were saved under and sweeps the
    // rest, as the remote's own store does at that start; a configuration with no restore sweeps nothing, as the empty
    // one does on a remote, so the store stays as it was.
    const restore = state.store.length === 0 ? undefined : fourSlotDelayRestore(parse(bytes));
    if (restore !== undefined) {
      const restored = new Set(restore.delays.map((delay) => `${delay.key} ${delay.kind}`));
      state.store = state.store.filter((one) => restored.has(`${one.key} ${one.delay}`));
    }
    return { outcome: 'written', blocks };
  };
}

/**
 * The pieces a read of a file of `size` bytes reports, as `readFile` reports them from a remote that fills every data
 * packet but the last: the bytes in hand after each request of `FILE_READ_PACKETS` packets, the last the size itself,
 * and none for a file of no bytes.
 */
function pretendPieces(size: number): number[] {

  const piece = FILE_READ_PACKETS * FILE_READ_PACKET_BYTES;
  const pieces: number[] = [];

  for (let done = piece; done - piece < size; done += piece) pieces.push(Math.min(done, size));

  return pieces;

}

/**
 * The pretend remote's file put on a Harmony 300 or 350, in `writeFileFamilyConfiguration`'s steps and order: what it
 * holds read, the unit identified, what it holds compared, a dry run ended there, a stop honoured there and nowhere
 * later, then what it holds read again, the open that erases the whole file, the write commands one by one, the read
 * back and the reboot. **The write commands and the read's pieces are the real write's**, `chunksFor` over what was
 * built and `pretendPieces` over what is read, so a screen's counts are the counts a remote on the cable gives. It is
 * written again whatever it holds, as the real write writes it.
 */
function pretendFileWrite(
  state: PretendState, request: SyncRequest, bytes: Uint8Array, failIn: PretendFailure | undefined, name: string,
): FileWrite {
  return async (onStep) => {
    // What a read of the file it holds reports: its pieces, the file served without its end marker, as a read leaves it.
    const read = (step: 'reading' | 'reading-back', whole: Uint8Array | undefined): void => {
      const total = whole === undefined ? 0 : whole.length - FILE_END_MARKER.length;
      for (const done of pretendPieces(total)) onStep({ step, done, total });
    };
    await pause(state);
    if (failIn === 'identify') throw new Error(PRETEND_FAILS.identify);
    read('reading', state.region);
    onStep({ step: 'identified', unit: `a pretend ${name}` });
    await pause(state);
    if (failIn === 'backup') throw new Error(PRETEND_FAILS.backup);
    const held = state.region;
    pretendDiffers(state, request);
    onStep({
      step: 'compared',
      holds: held === undefined ? 'no configuration' : byteUtil.sameBytes(held, bytes) ? 'this configuration'
        : state.differs ? 'another configuration' : 'the backup',
    });
    const chunks = chunksFor(bytes).length;
    if (!request.commit) return { written: false, bytes: bytes.length, chunks };
    // The one point a stop is honoured, as in the real write: everything read and judged, and nothing sent.
    if (request.stop?.aborted === true) throw new FileWriteStopped('stopped before anything was written');
    // The write reads what the remote holds once more, the reads its rail judges, before the open for writing.
    read('reading', state.region);
    onStep({ step: 'writing', done: 0, total: chunks });
    // The open erases the whole file before the remote answers it, so from here it holds no configuration of ours, and
    // nothing of what it held that differed from its record.
    state.region = undefined;
    state.holds = undefined;
    state.differs = false;
    const failAt = failIn === 'write' ? Math.ceil(chunks / 2) : -1;
    for (let done = 1; done <= chunks; done += 1) {
      await pause(state);
      if (done === failAt) throw new Error(PRETEND_FAILS.write);
      onStep({ step: 'writing', done, total: chunks });
    }
    onStep({ step: 'verifying' });
    await pause(state);
    // What reads back is the whole file, as written, before it is compared.
    read('reading-back', bytes);
    // What reads back differs, so the file it holds is not a whole configuration and a sync run again writes it.
    if (failIn === 'verify') throw new Error(PRETEND_FAILS.verifyFile);
    state.region = Uint8Array.from(bytes);
    state.holds = request.document;
    onStep({ step: 'verified' });
    onStep({ step: 'restarting' });
    await pause(state);
    if (failIn === 'restart') throw new Error(PRETEND_FAILS.restart);
    return { written: true, bytes: bytes.length, chunks };
  };
}

/**
 * The pretend remote's answered sync, in `answerTouchSync`'s order and lines, each one of `SYNC_LINES`: the open, the
 * gate's line, the power source and its refusal, the provisioning, the hand over, the sync started, every list of the
 * set answered, and the finish; a failure after the remote was acted on carries `RECOVERY` and the abort's cost as
 * the answerer words them, `abortCost`.
 */
function pretendAnswer(
  state: PretendState, request: SyncRequest, set: TouchSet, failIn: PretendFailure | undefined, aborts: boolean,
): DocumentDelivery {
  /** A refusal once the remote was acted on, as `syncTouch` ends one: an error of the cable, the remote not answering. */
  const actedAndStopped = (report: (line: string) => void, stage: 'hand over' | 'sync', lists: number, answered: number): TouchSyncOutcome => {
    const reason = `${RUN_STOPPED}${PRETEND_FAILS.write}`;
    const cost = abortCost(stage, []);
    report(`sync: refused, ${reason}`);
    report(`sync: recovery, ${RECOVERY}`);
    report(`sync: recovery, ${cost}`);
    return { ending: 'refused', reason, acted: true, stage, recovery: RECOVERY, abortCost: cost, lists, answered, handedUp: [] };
  };
  return {
    powerSource: async () => {
      await pause(state);
      if (failIn === 'identify') throw new Error(PRETEND_FAILS.identify);
      return state.powerSource;
    },
    beforeCommit: () => undefined,
    answer: async (report, progress) => {
      await pause(state);
      if (failIn === 'identify') throw new Error(PRETEND_FAILS.identify);
      const gate = prepareSet(set);
      if ('refusals' in gate) throw new Error(gate.refusals[0]);
      report(`sync: gate passed, ${gate.set.entries.size} answers, ${gate.set.tags.stated} tags stated and ${gate.set.tags.ours} ours`);
      report(`sync: power source, ${describePowerSource(state.powerSource)}`);
      const unpowered = touchPowerRefusal(state.powerSource);
      if (unpowered !== undefined) {
        report(`sync: refused, ${unpowered}`);
        return { ending: 'refused', reason: unpowered, acted: false, stage: 'before', lists: 0, answered: 0, handedUp: [] };
      }
      report('sync: provisioned, mode 0');
      report('sync: handing over the remote\'s changes');
      await pause(state);
      if (failIn === 'hand-over') return actedAndStopped(report, 'hand over', 0, 0);
      report('sync: hand over, request list 1, 1 answered');
      // A remote changed since its record hands its own changes up, which stops the run here with nothing delivered
      // and those changes committed, as the real answerer stops when it compares what the remote holds.
      if (state.differs && request.whenTheRemoteDiffers !== 'write') {
        const reason = PRETEND_FAILS.differs;
        report(`sync: refused, ${reason}`);
        return { ending: 'refused', reason, acted: true, stage: 'hand over', lists: 1, answered: 1, handedUp: [], notHeld: true };
      }
      report('sync: started');
      await pause(state);
      if (aborts) {
        // The remote's own abort, alone on its list: nothing it wants, so no count.
        report('sync: request list 1, 1 answered');
        report('sync: aborted');
        return { ending: 'aborted', acted: true, stage: 'sync', lists: 1, answered: 1, handedUp: [] };
      }
      if (failIn === 'write') return actedAndStopped(report, 'sync', 0, 0);
      // The lists a remote that holds none of the set asks: its documents, then its pictures, then the finish, each
      // counted as the answerer counts what a list asks for, the finish not among them.
      const lists = [
        set.answers.filter((a) => a['body-type'] === 'application/json').length,
        set.answers.filter((a) => a['body-type'] === 'image/png').length,
        1,
      ].filter((n) => n > 0);
      let asked = 0;
      for (const [k, n] of lists.entries()) {
        await pause(state);
        const wanted = k === lists.length - 1 ? 0 : n;
        if (wanted > 0) progress({ done: asked, total: asked + wanted });
        asked += wanted;
        if (wanted > 0) progress({ done: asked, total: asked });
        report(`sync: request list ${k + 1}, ${n} answered`);
      }
      report('sync: finished');
      state.holds = request.document;
      state.differs = false;
      return { ending: 'finished', acted: true, stage: 'sync', lists: lists.length, answered: lists.reduce((a, b) => a + b, 0), handedUp: [] };
    },
  };
}

/**
 * A sync to a pretend remote: the document checked and built for real, and handed to the stage every path shares
 * with a stand in for the model's write path, `pretendFlashWrite` or `pretendAnswer`, so the events and the outcome are
 * derived as an attached sync's are. Its own lines go into the journal under the pretend remote's name, so a journal
 * never reads as a record of a remote that was there.
 */
async function syncPretend(request: SyncRequest, remote: PretendRemote, way: SyncWay): Promise<SyncOutcome> {
  const state = stateOf(remote);
  const { document, journal } = request;
  // One failure asked for is one failure: the sync after it runs as any other. A failure of the next read is the
  // read's, and stays for it.
  const failIn = state.failIn === 'read' ? undefined : state.failIn;
  if (state.failIn !== 'read') state.failIn = undefined;
  const aborts = state.aborts;
  state.aborts = false;
  const log = (line: string): void => journal(`pretend ${remote.model.name}: ${line}`);
  const r = reporterOf(request, log, log);

  const refusedAtIdentify = identify(r, document, way, state.skin);
  if (refusedAtIdentify !== undefined) return refusedAtIdentify;
  // Into flash, the configuration states the skin the pretend remote reports, as on the cable; a file's printing is
  // the document's, as the file path's is.
  const made = checkAndBuild(r, request, {
    inject: (phase) => (failIn === phase ? PRETEND_FAILS[phase] : undefined),
    ...(way === 'flash' ? { skin: state.skin } : {}),
  });
  if ('outcome' in made) return made.outcome;
  const { built } = made;

  if (built.kind === 'configuration') {
    r.say(`built a configuration of ${built.bytes.length} bytes for skin ${built.skin}, stamped ${request.sources.builtAt}`);
    if (way === 'file') return intoFile(r, pretendFileWrite(state, request, built.bytes, failIn, remote.model.name));
    const onSavedDelays = (read: SavedDelaysRead): void => {
      r.savedDelays(savedDelaysReport(read, built.bytes, document, request.formerIdentifiers));
    };
    return intoFlash(r, request, pretendFlashWrite(
      state,
      request,
      built.bytes,
      failIn,
      remote.model.name,
      onSavedDelays,
    ));
  }
  const set = setOf(r, built, PRETEND_ADDRESSES);
  if (!('answers' in set)) return set;
  return deliverDocuments(r, request, { documents: Object.keys(built.documents).length, pictures: built.pictures.length },
    pretendAnswer(state, request, set, failIn, aborts));
}

/**
 * A read of a pretend remote: what `readConfig` takes, a reader and the profile of the remote's model, served
 * from what the pretend remote holds. The read itself is `readConfig`'s, so its progress, its retries and its checks
 * are a real read's; a remote holding none of ours reads as erased and is refused by the same check as a remote that
 * holds no configuration. Refused, as `profileFor` refuses a product id, for a model the read of a configuration does
 * not serve: a Harmony Touch, whose documents no read gives back, and the Harmony 300 and 350, whose file is read
 * through `pretendFileReader`. That refusal is a thrown `ReadError`.
 *
 * @privateRemarks
 * R80.
 */
export function pretendReader(remote: PretendRemote): PretendRead {
  const state = stateOf(remote);
  const profile = PROFILES.find((one) => one.architecture === state.architecture);
  if (profile === undefined) {
    throw new ReadError(`no config base known for the ${remote.model.name}. Known: ${PROFILES.map((one) => one.model).join(', ')}`);
  }
  /** Where a read told to fail stops answering: half way into the configuration, past the windows before it. */
  let failsFrom: number | undefined;
  const reader: AdoptionReader & LiveSettingsReader = {
    getVersion: async () => {
      await pause(state);
      // The first command of every read: a failure asked for the next read is this read's.
      if (state.failIn === 'read') {
        state.failIn = undefined;
        failsFrom = Math.floor((state.region?.length ?? 0) / 2);
      }
      return encodeVersionBlock({ architecture: state.architecture!, skin: state.skin, firmware: state.firmware });
    },
    // The identity block, as `HarmonyRemote.readUnitIdentity` gives it: what an adoption of a pretend remote reads.
    readUnitIdentity: async () => {
      await pause(state);
      return Uint8Array.from(state.identity);
    },
    readFlash: async (address, count) => {
      await pause(state);
      const at = address - profile.configBase;
      // A window that is never answered, in the words the command layer gives silence, so the read asks again as
      // often as it does on the cable and then gives up.
      if (failsFrom !== undefined && at > 0 && at + count > failsFrom) throw new Error(`flash read returned 0 of ${count} bytes`);
      const out = new Uint8Array(count).fill(0xff);
      const held = state.region;
      if (held !== undefined && at < held.length) out.set(held.subarray(Math.max(0, at), Math.min(held.length, at + count)), 0);
      return out;
    },
    // One byte of data memory, as a Harmony One holds it right after it started on what it holds: the read of its live
    // settings, `readOneLiveSettings`, tried with nothing attached. No other model's data memory is pretended.
    readRam: async (dataAddress) => {
      await pause(state);
      if (state.architecture !== ONE_ARCHITECTURE || state.region === undefined) {
        throw new Error(`a pretend ${remote.model.name} holding ${state.region === undefined ? 'nothing' : 'a configuration'} keeps no data memory to read`);
      }
      // The build as its version block states it, read back the way a read of the remote reads it.
      const { firmware } = readVersion(encodeVersionBlock({ architecture: ONE_ARCHITECTURE, skin: state.skin, firmware: state.firmware }));
      const memory = oneDataMemoryAtStart(parse(state.region), firmware);
      if (memory === undefined) throw new Error(`a pretend Harmony One on firmware ${firmware} keeps no data memory to read`);
      return memory(dataAddress);
    },
  };
  return { reader, profile };
}

/**
 * **A read of a pretend Harmony 300 or 350**, as the adoption and the read of what a remote holds take one: a
 * function that gives a file by its path, serving the three a read asks for from what the pretend remote holds. The
 * identity file states the model's architecture and the skin and no firmware build; `/sys/guid` is the identity block
 * the pretend remote was made with; and the configuration file is what it holds without its end marker, as a read of
 * the file leaves it off, and empty where it holds none, its progress told in the pieces a read of a remote on the
 * cable tells it, `pretendPieces`. Any other path is refused, as the file protocol's own list
 * refuses one. A read told to fail, `PretendOptions.failIn` of `read`, stops answering at the configuration file,
 * once. Refused with `ReadError` for a pretend remote of any other model.
 *
 * @privateRemarks
 * R80.
 */
export function pretendFileReader(
  remote: PretendRemote,
): (path: string, options?: FileReadOptions) => Promise<Uint8Array> {
  const state = stateOf(remote);
  if (wayOf(remote.model) !== 'file') {
    throw new ReadError(`a ${remote.model.name} keeps its configuration in no file: only a Harmony 300 or 350 is read as one`);
  }
  return async (path, options = {}) => {
    await pause(state);
    if (path === '/sys/sysinfo') {
      // The architecture every remote of the model states, by the adoption's own table, which `wayOf` has held the
      // model to above.
      const architecture = ADOPTABLE_MODELS[remote.model.name as 'Harmony 300' | 'Harmony 350'].architecture;
      const lines = [`arch ${architecture.toString(16)}`, `skin ${state.skin.toString(16)}`];
      return new TextEncoder().encode(`${lines.join('\n')}\n`);
    }
    if (path === '/sys/guid') return Uint8Array.from(state.identity);
    if (path === CONFIGURATION_FILE) {
      if (state.failIn === 'read') {
        state.failIn = undefined;
        throw new Error('the remote stopped answering');
      }
      const held = state.region;
      const served = held === undefined ? new Uint8Array(0) : held.slice(0, held.length - FILE_END_MARKER.length);
      for (const done of pretendPieces(served.length)) options.onProgress?.({ done, total: served.length });
      return served;
    }
    throw new ReadError(`a pretend ${remote.model.name} gives no file ${path}`);
  };
}

// ---------------------------------------------------------------------------------------------------
// A remote on the cable
// ---------------------------------------------------------------------------------------------------

/**
 * A sync to an attached remote whose configuration is written into flash: the document checked and built, and the
 * configuration written by `writeConfiguration`, whose steps become the events through `intoFlash`. The remote is a
 * unit of the libraries' list, by its keeper's label, or a user's own, by its adoption record, `AdoptedKeeper`; the
 * write is the same function and the record's checks are added to it, never put in place of any.
 */
async function syncAttached(request: SyncRequest, remote: AttachedRemote): Promise<SyncOutcome> {
  const { document, journal } = request;
  const r = reporterOf(request, (line) => journal(`sync: ${line}`), journal);
  const reported = remote.found.release === undefined ? undefined : skinId(remote.found.release);

  // The keeper has to hold what a flash write needs: a keeper of a remote that asks for documents holds no region read
  // and no records of these units, and handing it on would fail inside the write for a reason nobody named.
  const keeper = remote.keeper;
  if (keeper.kind === 'document' || keeper.kind === 'adopted-document') {
    const refusedAtIdentify = identify(r, document, 'flash', reported);
    if (refusedAtIdentify !== undefined) return refusedAtIdentify;
    return r.refused(`the remote on the cable is a ${document.model.name}, whose configuration is written into flash, and its keeper `
      + 'holds what a sync of a remote that asks for documents needs, not the region read and unit records a write into flash compares with');
  }
  if (keeper.kind === 'file' || keeper.kind === 'adopted-file') {
    const refusedAtIdentify = identify(r, document, 'flash', reported);
    if (refusedAtIdentify !== undefined) return refusedAtIdentify;
    return r.refused(`the remote on the cable is a ${document.model.name}, whose configuration is written into flash, and its keeper `
      + 'holds what a file put on a Harmony 300 or 350 needs, not the region read a write into flash compares with');
  }

  // **A user's own remote**: the record read back and judged before anything else, so every outcome from here on
  // carries the record to keep, and a model, a build or a skin the record refuses is refused before anything is
  // opened, a build nobody has read among them, decision 47.
  let adoption: AdoptionRecord | undefined;
  if (keeper.kind === 'adopted') {
    const judged = adoptionOf(keeper.record, document, reported, 'flash');
    if ('refusal' in judged) {
      if (judged.record !== undefined) r.record(judged.record);
      const refusedAtIdentify = identify(r, document, 'flash', reported);
      if (refusedAtIdentify !== undefined) return refusedAtIdentify;
      return r.refused(judged.refusal);
    }
    adoption = judged.record;
    r.record(adoption);
  }

  // Which model is on the cable, as far as its enumeration says: the skin a remote reports without being opened.
  // Which unit it is, is read off the remote by the write, after every check that needs no remote has passed.
  const refusedAtIdentify = identify(r, document, 'flash', reported);
  if (refusedAtIdentify !== undefined) return refusedAtIdentify;

  // The configuration states the number the remote reports, decision 23, or its record's where the enumeration gave
  // none; the document's where neither is known.
  const stated = reported ?? adoption?.skin;
  // The moment it is built at: the record's where it states one, the moment of a write through it that began and is
  // not whole, so this build is the bytes that write was sending; the one given otherwise.
  const builtAt = adoption?.builtAt ?? request.sources.builtAt;
  if (builtAt !== request.sources.builtAt) {
    r.say(`a write through this record began and is not whole, so this is built at its moment, ${builtAt}, and not at ${request.sources.builtAt}`);
  }
  const atMoment: SyncRequest = { ...request, sources: { ...request.sources, builtAt } };
  const made = checkAndBuild(r, atMoment, stated === undefined ? {} : { skin: stated });
  if ('outcome' in made) return made.outcome;
  const { built } = made;
  if (built.kind !== 'configuration') return r.refused(`the ${document.model.name} is given documents, which this path does not write`);
  r.say(`built a configuration of ${built.bytes.length} bytes for skin ${built.skin}, stamped ${builtAt}`);
  // The record from the moment a committed write is about to begin: the one judged, stating this build's moment.
  const begun = adoption === undefined ? undefined : { ...adoption, builtAt };

  // What the remote is given is kept first, before a committed write opens anything, and after the last moment a stop
  // asked during the build is honoured, so a stopped sync keeps nothing. A keep that throws ends the sync `failed` in
  // `build`, whose result it was keeping, with the remote as it was and nothing opened, in the keeper's own words, as a
  // Harmony Touch's keeper that fails does, `deliverDocuments`.
  if (r.asked()) return r.stopped('the remote was opened');
  if (request.commit) {
    try {
      if (keeper.kind === 'adopted') keeper.keep(built.bytes, begun!);
      else keeper.keep(built.bytes);
    } catch (error) {
      return r.end({ result: 'failed', remote: 'as-before', phase: 'build', message: said(error) });
    }
  }

  const open = keeper.open ?? (async () => ({
    remote: new HarmonyRemote(await openHarmony({
      productId: remote.found.productId, ...(remote.found.path === undefined ? {} : { path: remote.found.path }),
    })),
    productId: remote.found.productId,
  }));
  const common = {
    config: { name: `the configuration built for ${document.model.name}`, bytes: built.bytes },
    // The build stamped it, `BuildSources.builtAt`, and the same document built again at the same moment is the
    // same bytes, so a run after a stop writes what this one was writing.
    stamp: { kind: 'as-is' },
    commit: request.commit,
    invalidate: true,
    restart: true,
    open,
    // Never called, since nothing is stamped here; what is written was kept above.
    saveStamped: (bytes: Uint8Array): void => {
      if (keeper.kind === 'adopted') keeper.keep(bytes, begun!);
      else keeper.keep(bytes);
    },
    say: journal,
    ...(request.stop === undefined ? {} : { stop: request.stop }),
    onSavedDelays: (read: SavedDelaysRead): void => {
      r.savedDelays(savedDelaysReport(read, built.bytes, document, request.formerIdentifiers));
    },
  } as const;

  if (keeper.kind === 'compiled') {
    return intoFlash(r, request, async (onStep) => writeConfiguration({
      ...common,
      region: keeper.region,
      units: keeper.units,
      records: keeper.records,
      onStep,
    }));
  }

  // Through the record: what it says the remote holds is what the write compares the remote with, and once the new
  // configuration is whole on the remote, the record returned states it, over what it held. The keeper is an adopted
  // one here, and a refusal of its record has returned above, so the record was judged.
  if (adoption === undefined) return r.refused('the adoption record was not judged, so nothing was opened');
  const record = adoption;
  // A region, since the judgement refused a record holding anything else for this path.
  const held = bytesOfContent(heldBy(record));
  // The record holds the whole region a write may reach, so a configuration longer than it is one no write takes; it
  // is refused here in words, before anything is opened, rather than failing on the copy below.
  if (built.bytes.length > held.length) {
    return r.refused(`the new configuration is ${built.bytes.length} bytes, and the region a ${record.model} is written `
      + `into holds ${held.length}, so no write takes it`);
  }
  // What the remote holds once the write is whole: the new configuration over what it held, the record's copy, or, where
  // the remote differed and the request asked to write it all the same, that copy with the blocks the write lands in as
  // the remote held them, `onDiffering`. The record keeps its backup either way: a sync takes none of its own.
  let after = Uint8Array.from(held);
  after.set(built.bytes, 0);
  const onDiffering = (region: Uint8Array): void => {
    after = Uint8Array.from(region);
    after.set(built.bytes, 0);
  };
  return intoFlash(r, request, async (onStep) => writeConfiguration({
    ...common,
    region: { name: ADOPTED_REGION, bytes: held },
    adopted: {
      model: record.model,
      identity: unitIdentityFromText(record.unit),
      firmware: record.firmware,
      ...(record.builtAt === undefined ? {} : { unfinished: true }),
    },
    checks: request.checks ?? 'fast',
    whenTheRemoteDiffers: request.whenTheRemoteDiffers ?? 'stop',
    onDiffering,
    onStep,
  }), () => r.record(recordAfterWrite(record, after)), () => r.record(begun!));
}

/**
 * A sync to an attached Harmony 300 or 350, a remote that keeps its configuration as a file: the document checked and
 * built, and the file put on the remote by `writeFileFamilyConfiguration`, whose steps become the events through
 * `intoFile`. The remote is a unit of the libraries' list, by its keeper's label, `FileKeeper`, or a user's own, by its
 * adoption record, `AdoptedFileKeeper`; the write is the same function and the record's checks are added to it, never
 * put in place of any.
 *
 * **The order**, each refusal before anything is opened ending `refused` with the remote as it was: the record judged,
 * where there is one; the model the remote enumerates as against the document's, `identify`; the keeper's kind; the
 * printing the document is for against the unit's, the library's list giving a unit's and the record a user's own;
 * the document's check and its build. A dry run then opens the remote and does every read and judgement a commit does,
 * sending nothing that changes it. **A commit asks the file write's two switches first**, `assertFileWriteSwitchedOn`,
 * before it keeps the configuration or opens the remote, as the Touch's sync asks its own; the write asks them again
 * where it always did. **A stop is honoured up to the open for writing and not after it**, which erases the whole file
 * before the remote answers it.
 */
async function syncAttachedFile(request: SyncRequest, remote: AttachedRemote): Promise<SyncOutcome> {

  const { document, journal } = request;
  const r = reporterOf(request, (line) => journal(`sync: ${line}`), journal);
  const reported = remote.found.release === undefined ? undefined : skinId(remote.found.release);
  const keeper = remote.keeper;

  // **A user's own remote**: the record read back and judged before anything else, so every outcome from here on
  // carries the record to keep, and a model, a build, a model on the cable or a printing the record refuses is refused
  // before anything is opened, decision 47.
  let adoption: AdoptionRecord | undefined;
  if (keeper.kind === 'adopted-file') {
    const judged = adoptionOf(keeper.record, document, reported, 'file');
    if ('refusal' in judged) {
      if (judged.record !== undefined) r.record(judged.record);
      const refusedAtIdentify = identify(r, document, 'file', reported);
      if (refusedAtIdentify !== undefined) return refusedAtIdentify;
      return r.refused(judged.refusal);
    }
    adoption = judged.record;
    r.record(adoption);
  }

  // Which model is on the cable, as far as its enumeration says; which unit and which printing it is, is read off the
  // remote's identity file by the write, after every check that needs no remote has passed.
  const refusedAtIdentify = identify(r, document, 'file', reported);
  if (refusedAtIdentify !== undefined) return refusedAtIdentify;
  if (keeper.kind !== 'file' && keeper.kind !== 'adopted-file') {
    return r.refused(`the remote on the cable is a ${document.model.name}, whose configuration is put on it as a file, `
      + 'and its keeper holds what another way of writing a remote needs, not the unit record and the copy of the file '
      + 'a file put on a Harmony 300 or 350 compares with');
  }

  // The printing the document is for, against the unit's: the enumeration cannot tell a Harmony 300's two apart, and
  // the write compares the unit's with what the remote's identity file states, so the document is held to the unit
  // here. A label outside the library's list is the write's to refuse, before it opens anything.
  if (keeper.kind === 'file' && Object.hasOwn(FILE_FAMILY_UNITS, keeper.unit.label)) {
    const unit = FILE_FAMILY_UNITS[keeper.unit.label]!;
    const skin = chooseByModel(document.model).skin;
    if (skin !== unit.skin) {
      return r.refused(`the document is for a ${document.model.name}, skin ${skin}, and the unit ${keeper.unit.label} is a `
        + `${unit.model} of skin ${unit.skin}`);
    }
  }

  const made = checkAndBuild(r, request);
  if ('outcome' in made) return made.outcome;
  const { built } = made;
  if (built.kind !== 'configuration') return r.refused(`the ${document.model.name} is given documents, which this path does not write`);
  r.say(`built a configuration of ${built.bytes.length} bytes for skin ${built.skin}, stamped ${request.sources.builtAt}`);

  // The switches, then what the remote is given kept, both before a committed write opens anything and after the last
  // moment a stop asked during the build is honoured, so a stopped sync keeps nothing. A refusal of the switches is
  // the rail's own, which names them, so the outcome words it `SWITCHED_OFF`; a keep that throws ends the sync
  // `failed` in `build`, as the flash path's does.
  if (r.asked()) return r.stopped('the remote was opened');
  if (request.commit) {
    try {
      assertFileWriteSwitchedOn();
    } catch (error) {
      return r.refusedBy(error);
    }
    try {
      keeper.keep(built.bytes);
    } catch (error) {
      return r.end({ result: 'failed', remote: 'as-before', phase: 'build', message: said(error) });
    }
  }

  const open = keeper.open ?? (() => openFileBasedRemote({
    productId: remote.found.productId, ...(remote.found.path === undefined ? {} : { path: remote.found.path }),
  }));
  const common = {
    container: { name: `the configuration built for ${document.model.name}`, bytes: built.bytes },
    commit: request.commit,
    reboot: true,
    open,
    say: journal,
    ...(request.stop === undefined ? {} : { stop: request.stop }),
  } as const;

  if (adoption === undefined) {
    // Narrowed: a keeper of another kind returned above, and an adopted one set `adoption`.
    const listed = keeper as FileKeeper;
    return intoFile(r, async (onStep) => fileWritten(await writeFileFamilyConfiguration({
      ...common,
      unit: listed.unit,
      permittedUnit: listed.permittedUnit,
      backup: listed.backup,
      onStep,
    })));
  }

  // Through the record: what it says the remote holds is what the write compares the remote's file with, and once the
  // new configuration has read back whole, the record returned states it.
  const record = adoption;
  return intoFile(r, async (onStep) => fileWritten(await writeFileFamilyConfiguration({
    ...common,
    adopted: {
      model: record.model,
      skin: record.skin,
      identity: unitIdentityFromText(record.unit),
      firmware: record.firmware,
    },
    backup: bytesOfContent(heldBy(record)),
    whenTheRemoteDiffers: request.whenTheRemoteDiffers ?? 'stop',
    onStep,
  })), () => r.record(recordAfterWrite(record, built.bytes)));

}

/** What a region an adoption record holds is called in a write's account and its refusals. */
const ADOPTED_REGION = 'the adoption record\'s copy of what the remote holds';

/**
 * **A record judged before anything is opened**, decision 47: read back whole, `readAdoptionRecord`; of a model a
 * sync writes through a record, `ADOPTED_WRITE_MODELS`; on a firmware build whose write end, for a Harmony 300 or 350
 * whose reading of our record, or for a Harmony Touch whose request names, were read; holding what the path it is
 * given to takes, a region read out of flash for a write into flash, a configuration file for a file put on the
 * remote and a Touch's documents for an answered sync; and of the skin the document is for and the remote on the
 * cable reports, by its model for a file, whose enumeration names the model and not the printing, `identify`. The
 * refusal in words for a person, with the record as read back where it was, so the outcome still carries the record
 * to keep.
 */
function adoptionOf(
  given: AdoptionRecord,
  document: Recipe,
  reported: number | undefined,
  path: 'flash' | 'file' | 'answered',
): { readonly record: AdoptionRecord } | { readonly refusal: string; readonly record?: AdoptionRecord } {

  let record: AdoptionRecord;
  try {
    record = readAdoptionRecord(given);
  } catch (error) {
    return { refusal: said(error) };
  }

  const answer = adoptionAnswer({ skin: record.skin, firmware: record.firmware });
  if (!answer.write) return { refusal: answer.message ?? 'the remote is not written through its record', record };

  // What the record holds says which path takes it: a region is written into flash, a file is put on the remote, a
  // Touch's documents are answered. The model already says the same, so this is the same refusal in the words of what
  // the keeper was given.
  const holds = heldBy(record).kind;
  if (path === 'flash' && holds !== 'region') {
    return {
      refusal: `the adoption record is of a ${record.model}, which is synced by ${holds === 'file' ? 'putting its '
        + 'configuration on it as a file' : 'answering it'} and not written into flash, so a keeper for a write into `
        + 'flash does not take its record',
      record,
    };
  }
  if (path === 'file' && holds !== 'file') {
    return {
      refusal: `the adoption record is of a ${record.model}, which is synced by ${holds === 'region' ? 'writing its '
        + 'configuration into flash' : 'answering it'} and not by putting a file on it, so a keeper for a Harmony 300 `
        + 'or 350 does not take its record',
      record,
    };
  }
  if (path === 'answered' && holds !== 'documents') {
    return {
      refusal: `the adoption record is of a ${record.model}, whose configuration is ${holds === 'file' ? 'put on it as '
        + 'a file' : 'written into flash'}, and the remote on the cable asks for its documents and is answered`,
      record,
    };
  }

  // The remote's enumeration names the model of a file's remote and not its printing, so for a file the model is
  // compared, and the printing is the write's, against the skin its identity file states.
  const reportedModel = reported === undefined ? undefined : modelNameOfSkin(reported);
  if (path === 'file' && reported !== undefined && reportedModel !== record.model) {
    return {
      refusal: `the adoption record is of a ${record.model}, and the remote on the cable reports skin ${reported}, `
        + `${reportedModel === undefined ? 'no model a record is taken of' : `a ${reportedModel}`}, so it is not the `
        + 'record\'s remote',
      record,
    };
  }
  if (path !== 'file' && reported !== undefined && reported !== record.skin) {
    return {
      refusal: `the adoption record is of a ${record.model} of skin ${record.skin}, and the remote on the cable reports `
        + `skin ${reported}, so it is not the record's remote`,
      record,
    };
  }

  // The document's skin, as `identify` asks it, against the record's. Into flash the models are compared: a document
  // of the other printing of the record's model passes and is built stating the record's number, decision 23. A file's
  // printing is the document's own and stays compared as it is. Anything else is refused here as `identify` refuses it
  // against the remote, without needing the remote.
  let skin: number | undefined;
  try {
    skin = path === 'file' ? chooseByModel(document.model).skin : recipeTarget(document).skin;
  } catch {
    skin = undefined;
  }
  if (skin !== undefined && skin !== record.skin && (path !== 'flash' || !sameModel(skin, record.skin))) {
    return { refusal: `the document is for skin ${skin}, and the adoption record is of a remote of skin ${record.skin}`, record };
  }

  return { record };

}

/**
 * **The models a sync writes a user's own remote of through its adoption record**: those whose configuration is
 * written into flash, `ADOPTED_CONFIG_WRITE_MODELS`, the Harmony Touch, whose sync is answered, `TOUCH_SYNC_MODELS`,
 * and the Harmony 300 and 350, whose configuration is put on them as a file, `ADOPTED_FILE_WRITE_MODELS`. Every other
 * adoptable model is adopted and not written yet, `adoptionAnswer` says which.
 *
 * @privateRemarks
 * Decision 47. Made of the three write paths' own lists, so a model joins this one only by joining its path's.
 */
export const ADOPTED_WRITE_MODELS = [...ADOPTED_CONFIG_WRITE_MODELS, 'Harmony Touch', ...ADOPTED_FILE_WRITE_MODELS] as const;

/** A model a user's own remote is written on through its adoption record, one of `ADOPTED_WRITE_MODELS`. */
export type AdoptedWriteModelName = (typeof ADOPTED_WRITE_MODELS)[number];

/**
 * The firmware builds a model of `ADOPTED_WRITE_MODELS` is written on through its record: for a write into flash the
 * builds its cache drop and restart were read in, `CONFIG_WRITE_MODELS`; for a Harmony 300 or 350 the builds read for
 * whether they reach our record, `FILE_RECORD_READ_ON`, over every skin of the model, which the write holds the remote
 * to by the skin it states; for a Harmony Touch the builds its request names were read in, `TOUCH_REQUEST_READ_ON`,
 * which the session holds the remote to.
 */
function adoptedBuildsOf(model: string): readonly string[] {

  if ((ADOPTED_CONFIG_WRITE_MODELS as readonly string[]).includes(model)) {
    // The cast names what `includes` just established, which the compiler does not carry over to the string.
    return CONFIG_WRITE_MODELS[model as AdoptedConfigWriteModelName].sequenceReadOn;
  }

  if ((ADOPTED_FILE_WRITE_MODELS as readonly string[]).includes(model)) {
    const builds = Object
      .entries(FILE_RECORD_READ_ON)
      .filter((entry) => modelNameOfSkin(Number(entry[0])) === model)
      .flatMap((entry) => entry[1]);
    return [...new Set(builds)];
  }

  return TOUCH_SYNC_MODELS.includes(model) ? TOUCH_REQUEST_READ_ON : [];

}

/**
 * Whether a remote can be adopted and written through its record, and if not, why, `adoptionAnswer`'s answer. Every
 * field is data an application acts on; `message` is a sentence for its user that names no command, path or switch.
 */
export interface AdoptionAnswer {
  /** The model by the libraries' name, or undefined for a skin they give no name. */
  readonly model: string | undefined;
  /**
   * Whether a record of it can be taken: `adoptRemote` or `adoptFileBasedRemote` reads it, and for a Harmony Touch
   * `adoptTouch` takes it by a sync that changes nothing.
   */
  readonly adopt: boolean;
  /**
   * Whether a sync writes it through its record, as far as what was asked says: with no firmware build given, whether
   * its model is written on the builds `builds` lists; with one, whether it is one of them.
   */
  readonly write: boolean;
  /**
   * The firmware builds a remote of the model is written on through its record: for a write into flash the ones
   * whose write end was read, for a Harmony Touch the ones whose request names were read.
   */
  readonly builds: readonly string[];
  /** Why not, where `adopt` or `write` is false: the first of the reasons that stops it. */
  readonly reason?: AdoptionReason;
  /** The same, in a sentence for the person whose remote it is. */
  readonly message?: string;
}

/**
 * **Whether a remote can be adopted and written, and if not, why**, asked before trying: of a remote
 * found on the cable by the skin it enumerates with, `skinId` of its release, before anything is opened; of an
 * adopted one by its record's skin and firmware build, which is how a sync judges it.
 *
 * * `model-not-built`: no record is taken of the model, `ADOPTABLE_MODELS`; the Harmony 885 among them, which waits
 *   for a build from a document.
 * * `sync-not-built`: a record is taken of the model, and no sync writes one through it yet: the Harmony 300's US
 *   printing, skin 78, which nothing builds a configuration for, once the remote is read. Every Harmony 300
 *   enumerates with that skin whatever its printing, so before it is opened the number says only that it is a 300, and
 *   the answer is the model's; its record states the printing its identity file states, with its firmware build, and
 *   there a US one's answers not written and a European one's, 79, written.
 * * `build-not-read`: the firmware build given is not one of `builds`, and `write` is false. For a model read into its
 *   record `adopt` stays true, since a backup of such a remote is as good as any; for a Harmony Touch it is false
 *   too, since adopting one is itself a sync, which its session refuses on such a build. The words say which.
 * * `identity-not-readable`: the identity given tells no unit apart.
 *
 * A remote this answers `write: true` for is still refused by the sync where the remote on the cable is not the
 * record's unit, no longer holds what the record says, or reports another build than the ones read: those are read
 * off the remote, and this asks nothing of it.
 */
export function adoptionAnswer(asked: {
  readonly skin: number | undefined;
  readonly firmware?: string;
  readonly identity?: Uint8Array;
}): AdoptionAnswer {

  const model = asked.skin === undefined ? undefined : modelNameOfSkin(asked.skin);
  const adoptable = model !== undefined && Object.hasOwn(ADOPTABLE_MODELS, model);
  const written = adoptable && (ADOPTED_WRITE_MODELS as readonly string[]).includes(model);
  const builds = written ? adoptedBuildsOf(model) : [];
  const no = (reason: AdoptionReason, adopt: boolean, message: string): AdoptionAnswer => ({
    model,
    adopt,
    write: false,
    builds,
    reason,
    message,
  });

  if (!adoptable) return no('model-not-built', false, notAdoptedBecause(asked.skin));
  if (asked.identity !== undefined && !identifiesAUnit(asked.identity)) {
    return no('identity-not-readable', false, `this ${model}'s identity carries no per unit value, so nothing could tell `
      + 'it from another of its model, and it is not adopted');
  }
  if (!written) return no('sync-not-built', true, `a ${model} is adopted, and writing one through its record is not built yet`);
  // A printing nothing builds for: adopted, since its backup is as good as any, and not written, since no build gives a
  // configuration its number. Only of a remote that was read, which a firmware build in the question shows: the number
  // of this printing is also what every remote of the model enumerates with, so before the read it does not say which
  // printing is on the cable, and a European remote's owner must not be told no on it.
  if (asked.skin !== undefined && asked.firmware !== undefined && printingNothingBuilds(asked.skin)) {
    return no('sync-not-built', true, `this ${model} is the US printing, skin ${asked.skin}, which nothing builds a `
      + 'configuration for yet: it can be adopted and is not written');
  }
  if (asked.firmware !== undefined && !builds.includes(asked.firmware) && TOUCH_SYNC_MODELS.includes(model)) {
    return no('build-not-read', false, `this ${model} runs firmware ${asked.firmware}, and a ${model} is adopted and `
      + `written on build ${builds.join(' and ')} only, what each request of its sync does having been read in those and `
      + 'in no other; adopting one is a sync, so it is not adopted either');
  }
  if (asked.firmware !== undefined && !builds.includes(asked.firmware)) {
    const read = (ADOPTED_FILE_WRITE_MODELS as readonly string[]).includes(model)
      ? 'whether a configuration of ours is ever read where it keeps its record having been read in those'
      : 'what the end of a write sends having been read in those';
    return no('build-not-read', true, `this ${model} runs firmware ${asked.firmware}: it can be adopted, its backup taken `
      + `as any other's, and it is not written, since a ${model} is written on build ${builds.join(' and ')} only, `
      + `${read} and in no other`);
  }

  return { model, adopt: true, write: true, builds };

}

/**
 * The models a sync answers through `answerTouchSync`: the Harmony Touch, which the request rail serves for a sync,
 * skin 99. The Harmony Elite runs the same image and its request channel carries reads alone, decision 36, so it is
 * not here, and is refused by its skin besides.
 */
const TOUCH_SYNC_MODELS: readonly string[] = ['Harmony Touch'];

/**
 * The name the write paths know a document's model by: the model's own, which a European printing shares with the
 * model it is a printing of, "Harmony 600" for a document that says "Harmony 600 EMEA", skin 73. Asked by the skin
 * the registry chooses for the document's model, as every check after this one asks, and the document's own name
 * where the registry chooses none.
 */
function writeModelName(model: RecipeModel): string {
  try {
    return capabilitiesOf(chooseByModel(model).skin)?.name ?? model.name;
  } catch (error) {
    if (error instanceof NoFamilyError) return model.name;
    throw error;
  }
}

/**
 * The models a file is put on, by the models of the units the file write may write, `FILE_FAMILY_UNITS`: the list the
 * write path keeps, read rather than copied.
 */
const FILE_SYNC_MODELS: readonly string[] = [...new Set(Object.values(FILE_FAMILY_UNITS).map((unit) => unit.model))];

/**
 * Which write path behind `syncDocument` takes a document of the model, by the model's own name, `writeModelName`:
 * the Harmony Touch's answered sync, `TOUCH_SYNC_MODELS`, the file put on a Harmony 300 or 350, `FILE_SYNC_MODELS`, or
 * a write into flash, `CONFIG_WRITE_MODELS`; undefined where none does. The one place this is decided, so
 * `syncDocument`'s refusal and `syncIsBuilt` cannot come apart; both read the lists the write paths already keep, and
 * add none of their own.
 */
function wayOf(model: RecipeModel): SyncWay | undefined {
  const name = writeModelName(model);
  if (TOUCH_SYNC_MODELS.includes(name)) return 'documents';
  if (FILE_SYNC_MODELS.includes(name)) return 'file';
  return Object.hasOwn(CONFIG_WRITE_MODELS, name) ? 'flash' : undefined;
}

/** Whether a write path behind `syncDocument` takes a document of the model, `wayOf`. */
function writePathTakes(model: RecipeModel): boolean {
  return wayOf(model) !== undefined;
}

/**
 * Whether `syncDocument` syncs a document of this model: a write path takes the model, and a document of it builds.
 * False where `syncDocument` would reject with `NotBuiltError`, and false too where it would take the document and
 * end `refused` in the build because nothing builds for the model yet, as for a Harmony 885. An application asks
 * this before it offers to sync, and passes the document's own `model`.
 *
 * True does not promise that a sync ends `written`: the document is still checked and built, the remote on the cable
 * still has to be the document's model, and every check a write makes still applies. It says only that the sync of
 * this model is there.
 *
 * @privateRemarks
 * The build half is the codec's answer, `capabilitiesOf(...).builds`, asked by the skin the registry chooses for the
 * model, as the recipe toolkit asks for a model's limits; it answers for the bench models, which every model a write
 * path takes is. A model the registry refuses, or one outside the bench models, answers false.
 */
export function syncIsBuilt(model: RecipeModel): boolean {

  if (!writePathTakes(model)) return false;

  // The skin the build would be chosen by, so the answer is the one the build gives for this document's model. A
  // name and skin the registry refuses build nothing, and a sync of them ends refused.
  let skin: number;
  try {
    skin = chooseByModel(model).skin;
  } catch (error) {
    if (error instanceof NoFamilyError) return false;
    throw error;
  }

  return capabilitiesOf(skin)?.builds ?? false;

}

/**
 * **The account an adoption record's documents state**, `harmonyTouch.touchAccountOf` over the bodies the record holds
 * of what the remote holds now and of the favourites documents its adoption read back, or why it states none: a record
 * holding no body of Context, which an adoption made before its documents were read back is, and documents whose
 * favourites activity names no favourites address.
 *
 * **A remote whose last set had no favourites activity** holds no favourites document, since the commit of such a set
 * keeps none, `favourites-and-settings.md` "Which favourites documents are asked for", and the documents it holds name
 * no tuning device's favourites address. The address and the provider's service are then the ones the documents the
 * remote was adopted with state, the record's backup, and the provider's line up the record read back is given back
 * with them, `lineUp`, since a 304 would keep nothing: a set that brings favourites back carries every favourites
 * document it makes the remote ask for.
 */
function accountOfRecord(record: AdoptionRecord, documents: readonly AdoptedDocument[]): RecordAccount | string {

  const bodiesOf = (held: readonly AdoptedDocument[], key: (d: AdoptedDocument) => string) => Object.fromEntries(held
    .flatMap((d) => (d.resource === undefined ? [] : [[key(d), d.resource]])));
  const favourites = favouritesOf(record) ?? [];
  // A favourites document under the address the remote asks for it at, which is how a set of documents keys one.
  const asked = bodiesOf(favourites, (d) => d.uri);
  const bodies = bodiesOf(documents, (d) => d.key);

  if (bodies['Context'] === undefined) {
    return 'the adoption record holds no body of Context, which states the account\'s identifiers a build takes: '
      + 'the Touch is adopted again, which reads its documents back, or the account is given';
  }

  try {
    // The record's documents as the remote stores them, which the family reads as a set of its documents.
    const now = harmonyTouch.touchAccountOf({ ...bodies, ...asked } as harmonyTouch.SyncDocuments);
    if (now.tuning !== undefined) return { account: now };

    const adopted = harmonyTouch.touchAccountOf({ ...bodiesOf(documentsOf(record.backup), (d) => d.key), ...asked } as harmonyTouch.SyncDocuments);
    if (adopted.tuning === undefined) return { account: now };

    const service = adopted.lineUpService;
    const lineUp = service === undefined ? undefined
      : favourites.find((d) => d.uri === `${harmonyTouch.CONTENT_SERVICE}${service}`);

    return {
      account: {
        ...now,
        tuning: adopted.tuning,
        ...(service === undefined ? {} : { lineUpService: service }),
      },
      ...(lineUp === undefined ? {} : { lineUp }),
    };
  } catch (error) {
    return `the adoption record's documents state no account a build takes: ${said(error)}`;
  }

}

/** The account a sync through a record builds with, and the line up to give back with it, `accountOfRecord`. */
interface RecordAccount {
  readonly account: harmonyTouch.TouchAccount;
  /** The provider's line up as the adoption read it back, where the remote holds no favourites document now. */
  readonly lineUp?: AdoptedDocument;
}

/**
 * A sync to an attached Harmony Touch: the document checked and built, the set its documents are delivered as made
 * and passed through the gate, and the set answered by `answerTouchSync`, whose account becomes the events through
 * `deliverDocuments`.
 *
 * **The order**, each refusal before anything is opened ending `refused` with the remote as it was: the model the
 * remote enumerates as, by its skin, against the document's, and the keeper's kind, its unit against the library's
 * list, `identify`; the document's check, `check`; the build, which needs the account, and the set made from it at
 * the keeper's addresses with the gate over it, `build`. **A dry run then reads the remote's power source and
 * ends**: it opens the remote, reads the identity file and `/tde/powerstate` through the read only route, closes it,
 * and refuses on any source but `usb` as a commit would; it sends nothing that acts and needs no flag, which is
 * `bin/touch-sync.ts --document` without `--commit`. A commit then checks the flags, makes the keeper's folder, keeps
 * the set, and hands it to `answerTouchSync`, which opens the remote, reads its power source, compares its serial with
 * the record, refuses on any source but `usb`, reads its provisioning, and only then acts: `hand-over` from its line
 * saying so, `write` from its line saying the sync started.
 *
 * **A stop is honoured up to the moment the remote is opened, and never after.** The first request that acts is the
 * hand over, and between the open and it there are only reads, the power source, the identity file, the gate run
 * again and the provisioning read, at which a stop could in principle still be honoured; but the answerer takes no
 * stop and is not changed here, so once it is called the sync runs to its end.
 */
async function syncAttachedTouch(request: SyncRequest, remote: AttachedRemote): Promise<SyncOutcome> {
  const { document, journal } = request;
  const r = reporterOf(request, (line) => journal(`sync: ${line}`), journal);

  const reported = remote.found.release === undefined ? undefined : skinId(remote.found.release);
  const keeper = remote.keeper;

  // **A user's own Touch**: the record read back and judged before anything else, so every outcome from here on carries
  // the record to keep, and a model, a build or a skin the record refuses is refused before anything is opened,
  // decision 47. Its documents give the addresses the set is answered at and the tags the remote has to report.
  let adopted: { readonly record: AdoptionRecord; readonly documents: readonly AdoptedDocument[] } | undefined;
  if (keeper.kind === 'adopted-document') {
    const judged = adoptionOf(keeper.record, document, reported, 'answered');
    if ('refusal' in judged) {
      if (judged.record !== undefined) r.record(judged.record);
      const refusedAtIdentify = identify(r, document, 'documents', reported);
      if (refusedAtIdentify !== undefined) return refusedAtIdentify;
      return r.refused(judged.refusal);
    }
    r.record(judged.record);
    // A read back the adoption left queued would be handed up by the sync's hand over as a change made on the remote,
    // so the adoption is taken up first, `TouchAdoption.takeUp`.
    const queued = judged.record.readBackQueued;
    if (queued !== undefined) {
      return r.refused(`the adoption record says the read back of ${queued.key} stopped after its put, which is still `
        + 'queued on the remote, and a sync would hand it up as a change made on the remote: the adoption is taken up '
        + 'first, adoptTouch with takeUp');
    }
    // Documents, since the judgement refused a record holding anything else for this path, and read back already.
    adopted = { record: judged.record, documents: documentsOf(heldBy(judged.record)) };
  }

  // The model as the remote enumerates it, by the skin in its release word, which a Harmony Touch states as 99 and the
  // Harmony Elite, on the same product id, as 111; the unit is the session's to read once the remote is opened.
  const refusedAtIdentify = identify(r, document, 'documents', reported);
  if (refusedAtIdentify !== undefined) return refusedAtIdentify;
  if (keeper.kind === 'file' || keeper.kind === 'adopted-file') {
    return r.refused(`the remote on the cable is a ${document.model.name}, which asks for its documents and is answered, `
      + 'and its keeper holds what a file put on a Harmony 300 or 350 needs, not the unit record, the account\'s addresses '
      + 'and the folder an answered sync keeps');
  }
  if (keeper.kind === 'adopted') {
    return r.refused(`the remote on the cable is a ${document.model.name}, which asks for its documents and is answered, `
      + 'and its keeper holds an adoption record for a write into flash, not one a sync that answers the remote takes');
  }
  if (keeper.kind === 'compiled') {
    return r.refused(`the remote on the cable is a ${document.model.name}, which asks for its documents and is answered, and its keeper `
      + 'holds what a write into flash needs, not the unit record, the account\'s addresses and the folder an answered sync keeps');
  }
  // The library's list of units, asked now so a dry run is refused for a unit a commit would be; the same check and
  // words `answerTouchSync` asks again before it opens anything. A user's own Touch is not on it, and is the record's.
  if (keeper.kind === 'document') {
    try {
      assertTouchSyncUnit(keeper.label);
    } catch (error) {
      return r.refused(said(error));
    }
  }

  // Where each of the six configuration documents is answered: the keeper's account, or the record's own addresses,
  // the ones the remote asked by when the record was taken. A record missing one is refused here in its own words.
  let addresses: Readonly<Record<string, string>>;
  if (adopted === undefined) {
    // Narrowed: every other kind returned above or set `adopted`.
    addresses = (keeper as DocumentKeeper).addresses;
  } else {
    const byKey = new Map(adopted.documents.map((d) => [d.key, d.uri]));
    const missing = harmonyTouch.CONFIGURATION_DOCUMENTS.filter((d) => !byKey.has(d));
    if (missing.length > 0) {
      return r.refused(`the adoption record holds no address of ${missing.join(', ')}, so it says nothing of where the `
        + 'remote asks for it');
    }
    addresses = Object.fromEntries(byKey);
  }

  // Through a record and with no account given, the build takes the one the record's documents state.
  let sourced = request;
  let lineUp: AdoptedDocument | undefined;
  if (adopted !== undefined && request.sources.account === undefined) {
    const stated = accountOfRecord(adopted.record, adopted.documents);
    if (typeof stated === 'string') return r.refused(stated);
    sourced = { ...request, sources: { ...request.sources, account: stated.account } };
    lineUp = stated.lineUp;
  }

  const made = checkAndBuild(r, sourced);
  if ('outcome' in made) return made.outcome;
  const { built } = made;
  if (built.kind !== 'documents') return r.refused(`the ${document.model.name} is given a configuration, which this path does not answer`);
  // The set the documents are delivered as, at the keeper's addresses, through the answerer's gate; and, where the
  // caller asks for it, the favourites documents the adoption read back put into it, so they are answered 200.
  const delivered = setOf(r, built, addresses);
  if (!('answers' in delivered)) return delivered;
  let set: TouchSet = delivered;
  // Favourite channels stated for a remote that holds no favourites document now: the provider's line up the build
  // files them under is the record's copy, answered 200, since a 304 would keep nothing, `accountOfRecord`.
  const statesFavourites = Object.keys(built.documents).some((key) => key.startsWith(harmonyTouch.CONTENT_USER));
  if (lineUp !== undefined && statesFavourites) {
    const given = touchSetWithFavourites(set, [lineUp]);
    if ('refusals' in given) return r.refused(firstOf(given.refusals, 'reason', 'the line up given back'));
    r.say('put the line up the adoption read back into the set, to be answered 200, since the remote holds no favourites document now');
    set = given.set;
  }
  if (adopted !== undefined && keeper.kind === 'adopted-document' && keeper.restoreFavourites === true) {
    const restored = touchSetWithFavourites(set, favouritesOf(adopted.record));
    if ('refusals' in restored) return r.refused(firstOf(restored.refusals, 'reason', 'the restore of the favourites'));
    r.say(`put the ${restored.set.answers.length - set.answers.length} favourites documents the adoption read back into the set, to be answered 200`);
    set = restored.set;
  }

  /** Open the Touch: the keeper's way, a test's stand in, or the one found, through the file protocol's guard. */
  const openTouch = keeper.open ?? (() => openFileBasedRemote({
    productId: remote.found.productId, ...(remote.found.path === undefined ? {} : { path: remote.found.path }),
  }));
  let folder = '';

  /** The answered sync: through the library's list for a unit of it, through the record for a user's own. */
  const answer = (report: (line: string) => void, progress: TouchProgress): Promise<TouchSyncOutcome> => {
    const common = {
      mode: { kind: 'set', set } as const,
      folder,
      open: openTouch,
      log: journal,
      report,
      onProgress: progress,
    };
    if (adopted === undefined) {
      const listed = keeper as DocumentKeeper;
      return answerTouchSync({ ...common, label: listed.label, permittedUnit: listed.permittedUnit });
    }
    // What the record says the remote holds is compared unless the request asked to write a remote that differs all
    // the same, `SyncRequest.whenTheRemoteDiffers`, when what it hands up is answered by the set as well; the unit is
    // the record's either way.
    const compared = request.whenTheRemoteDiffers === 'write'
      ? { overwriteHandedUp: true }
      : { holding: new Map(adopted.documents.map((d) => [d.key, d.etag])) };
    return answerAdoptedTouchSync({
      ...common,
      permittedUnit: unitIdentityFromText(adopted.record.unit),
      ...compared,
    });
  };

  return deliverDocuments(r, request, { documents: Object.keys(built.documents).length, pictures: built.pictures.length }, {
    powerSource: async () => {
      const transport = await openTouch();
      try {
        return await readTouchPowerSource(transport);
      } finally {
        await transport.close();
      }
    },
    beforeCommit: () => {
      // The flags, before a folder is made or the set kept: `answerTouchSync` asks the same again before it opens
      // anything, so this moves no rail; asking here leaves nothing behind for a commit that cannot run, as
      // `bin/touch-sync.ts` asks first for the same reason. Its refusal is thrown on, since it names the switches,
      // which the outcome does not, `refusedBy`.
      assertTouchSyncAllowed();
      folder = keeper.folder();
      const taken = touchFolderRefusal(folder);
      if (taken !== undefined) return taken;
      // What the remote is given is kept first, before anything is opened.
      keeper.keep(set);
      return undefined;
    },
    answer,
    // Through a record, the record from now on states what the sync left the remote holding, the set's documents
    // under the tags it was answered with; the backup stays what it was. A document answered 304 crossed no cable in
    // this run, so its body is the one the record already held under that same tag, where it held one.
    ...(adopted === undefined ? {} : {
      finished: (outcome: TouchSyncOutcome) => {
        if (outcome.held === undefined) return;
        const before = new Map(adopted.documents.map((d) => [d.key, d]));
        const documents = outcome.held.map((d) => {
          const was = before.get(d.key);
          const kept = d.resource === undefined && was?.resource !== undefined && was.etag === d.etag;
          return kept ? { ...d, resource: was.resource } : d;
        });
        r.record(recordAfterDocuments(adopted.record, documents));
      },
    }),
  });
}

/**
 * Sync a document to a remote: checked, built, written by the model's own write path and, where that path reads back,
 * read back; reported as events. Resolves with the outcome, which is also the last event.
 *
 * **When it resolves and when it rejects.** From the check on, every refusal and every failure is an outcome and not
 * an exception: a document the check or the build refuses, a remote on the cable that is not the document's model, a
 * refusal by the write path or its checks (the write switches among them), a stop, and a failure of the remote or the
 * cable, each with what it left the remote as. It rejects in two cases only, both before anything is opened or sent:
 * with `NotBuiltError` for a document of a model whose sync is not built yet, and with a `TypeError` for a pretend
 * remote that `pretendRemote` did not make. A Harmony 885's document gets as far as the build and ends `refused`, since
 * no document builds for an 885 yet.
 *
 * Not built yet: a sync of every model but the Harmony One, 600, 650, 665, 700, 885, 300 and 350 and the Harmony Touch.
 *
 * **Asking beforehand.** `syncIsBuilt` with the document's model says whether this sync is there for it, both cases
 * above at once: a model this function rejects, and a model whose document it takes and nothing builds. An application
 * offers a sync only where that answer is true, rather than finding out from the error or the outcome.
 *
 * @privateRemarks
 * R79. The Harmony 885 is in `CONFIG_WRITE_MODELS`, so its document is let through to the build, whose `NotBuiltError`
 * the build phase turns into a refusal. `syncIsBuilt` answers beforehand which models' sync is there, from the same
 * question this function's refusal asks, `writePathTakes`, and the build's own, `capabilitiesOf(...).builds`; the
 * requirement's status does not, since R79 is open on every model.
 */
export async function syncDocument(request: SyncRequest): Promise<SyncOutcome> {
  const remote = request.remote;
  const model = request.document.model.name;
  // The path is chosen by the document's model: a Touch's document to a Touch's path, which refuses a remote that
  // enumerates as another model, and so on for a file and for flash. Which remote is attached never chooses the path,
  // so a document is never handed to a write path that was not built for it, and a pretend remote takes the same path.
  // A model no write path takes is the question `syncIsBuilt` asks too. The Harmony 885 is written by
  // `writeConfiguration` and built from no document yet, which its build says.
  const way = wayOf(request.document.model);
  if (way === undefined) {
    throw new NotBuiltError(`syncDocument for ${remote.kind === 'pretend' ? 'a pretend' : 'an attached'} ${model}`, 79);
  }
  if (remote.kind === 'pretend') return syncPretend(request, remote, way);
  if (way === 'documents') return syncAttachedTouch(request, remote);
  return way === 'file' ? syncAttachedFile(request, remote) : syncAttached(request, remote);
}
