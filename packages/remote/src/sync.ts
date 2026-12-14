/**
 * Syncing a document to a remote, the contract: one function for every model, which reports what it does as events
 * a screen can show, and a pretend remote to run it against with nothing attached.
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
 * adoption record, which adds its own refusals to every rail and moves none: `AdoptedKeeper`, and for a
 * Harmony Touch `AdoptedDocumentKeeper`.
 *
 * **Built**: a sync to an attached remote of a model whose configuration is written into flash, the Harmony One, 600,
 * 650 and 700, through `writeConfiguration` and nothing else; a sync to an attached Harmony 300 or 350, a remote that
 * keeps its configuration as a file, through `writeFileFamilyConfiguration` and nothing else; a sync to an attached
 * Harmony Touch, a remote that asks for its documents and is answered, through `answerTouchSync` and nothing else; and
 * the pretend remote, which answers a sync of the same models and a read of a configuration, below. A sync of a
 * document of any other model refuses by name, `NotBuiltError`, before anything is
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
 *
 * **Split by subject, and this module keeps its name.** What a sync is given and gives back, the contract, is here
 * with `syncDocument`, which chooses the path; the rest sits beside it, each part a subject of its own, and this module
 * re-exports what of them was always its own, so every import of it and every public name stay as they were:
 * `syncway.ts`, how a model's configuration reaches it and the keepers each way takes; `syncstages.ts`, the reporter,
 * the phases before anything is opened and the three mappings from a write path to events; `syncrecord.ts`, a sync
 * through an adoption record and the adoption answer; `syncpretend.ts`, the pretend remote; and `syncattached.ts`, a
 * remote on the cable.
 */
import {
  NotBuiltError,
  recipe,
  type BuildSources,
  type CutName,
  type LeftOutActivity,
  type Recipe,
  type RecipeModel,
} from '@freeharmony-sdk/config/node';
import type {
  FormerIdentifier,
  StoredDelay,
} from '@freeharmony-sdk/config/build';
import {
  HarmonyRemote,
  type FoundRemote,
  type TouchPowerSource,
  type Transport,
} from '@freeharmony-sdk/usb';
import type {
  FileFamilyUnit,
} from '@freeharmony-sdk/usb/write';
import type {
  RemoteProfile,
} from './read.ts';
import type {
  LiveSettingsReader,
} from './livesettings.ts';
import type {
  LiveSettingFound,
} from './livechanges.ts';
import type {
  BatteryJudgement,
} from './battery.ts';
import type {
  AdoptionReader,
  AdoptionRecord,
} from './adoption.ts';
import type {
  ConfigWriteUnit,
  UnitRecords,
} from './writeconfig.ts';
import type {
  TouchSet,
} from './touchsync.ts';

import { wayOf } from './syncway.ts';
import { syncPretend } from './syncpretend.ts';
import { syncAttached, syncAttachedFile, syncAttachedTouch } from './syncattached.ts';

// The parts' names that were always this module's own, re-exported so every import of it stays as it was.
export { syncIsBuilt } from './syncway.ts';
export { REMOTE_DIFFERS, SWITCHED_OFF } from './syncstages.ts';
export { ADOPTED_WRITE_MODELS, adoptionAnswer } from './syncrecord.ts';
export type { AdoptedWriteModelName, AdoptionAnswer } from './syncrecord.ts';
export {
  adoptPretendTouch,
  pretendFileReader,
  pretendLearnFacts,
  pretendReader,
  pretendRecordFacts,
  pretendRemote,
  pretendTouchDiffersFrom,
  pretendTouchDocuments,
} from './syncpretend.ts';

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
  // phase keeps its name, though no sync takes a backup of its own unless asked to force one, `SyncRequest.force`,
  // whose read is reported here too.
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
   */
  readonly leftOut?: readonly LeftOutActivity[];
  /**
   * **The names the build cut short**, each device's or activity's name a place on the remote's screen draws as the
   * longest start of it that fits with `..` after it, by owner, id, the whole name, the place and the lines drawn. On
   * every outcome reached after the build, and absent where every name is drawn whole or the sync ended before the
   * build. Stated on the outcome for the reason `leftOut` is: the document keeps the whole name, so the person sees on
   * the remote what the document does not say. The build's own result says the same, `Built.cutNames`, and the journal
   * has a line of each.
   */
  readonly cutNames?: readonly CutName[];
  /**
   * **The adoption record to keep from now on**, on every outcome of a sync through a record, `AdoptedKeeper`,
   * `AdoptedFileKeeper` or `AdoptedDocumentKeeper`: the record the sync was given, with what the remote was left holding where the sync left it holding a
   * new configuration whole, `written` or a restart owed or withheld, and the record as it was otherwise. The
   * application replaces the record it keeps with this one, whatever the result. **And on a sync with no record whose
   * keeper asked for one**, `UnrecordedKeeper.record`, once the sync left the remote holding the new configuration
   * whole: a record of that remote whose backup is what it holds then, through which the next sync can go. On no other
   * outcome.
   *
   * @privateRemarks
   * The remote has to hold the backup or what the last sync of the record wrote, so the record learns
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
   * A delay the remote saved overrides the configuration's, so it is read back for the application to offer.
   */
  readonly savedDelays?: SavedDelaysReport;
  /**
   * **The remote's battery, read off it before anything was written**, and judged against the remote's own two tests,
   * `BatteryJudgement`: the level the new configuration's curve gives the reading, with the reading at or below which
   * that level falls to 2, where the remote starts warning, and the cut off below which the build the remote runs takes
   * a sleep of its own, on the Harmony One with its charger absent and on the 600, 650, 665 and 700 off its cable by the
   * image. On the Harmony One on 3.4 and the Harmony 600, 650, 665 and 700 on 0.2, 0.4, 0.5 and 2.8, the builds
   * whose answer to the read is read, on every outcome reached after the remote was opened and identified, in a dry run
   * as in a commit; absent before that, on any other build or model, where the read failed, and on a Harmony 300, 350
   * or Touch.
   *
   * **Data, never a refusal**: a sync writes whatever the reading, `low` and `below cut off` included. No client of
   * Logitech's applies a threshold before a sync and nothing read says a write fails on a low battery, so what to tell
   * a person, and whether to go on, is the application's. A dry run's outcome carries it, which is where an application
   * that warns before writing finds it.
   *
   * @privateRemarks
   * The thresholds and why they refuse nothing are `battery.ts`'s header.
   */
  readonly battery?: BatteryJudgement;
  /**
   * **What a person changed on the remote's own Options**, read off it before anything was written, on the Harmony One,
   * which keeps what a person sets there in its data memory until its next start: every setting the remote holds
   * otherwise than its configuration started it at and the document states, `LiveSettingsReport`. On every outcome
   * reached after the remote was opened and identified, in a dry run as in a commit, where a change was found or the
   * settings could not be read; absent where nothing differs, before the remote was identified and on every other
   * model.
   *
   * @privateRemarks
   * The One's counterpart of the saved delays: a dry run's outcome is where an application offers to keep a change
   * before the write puts the document's value back.
   */
  readonly liveSettings?: LiveSettingsReport;
}

/**
 * **What a sync found changed on a Harmony One's Options**, `SyncOutcome.liveSettings`: either the settings found, or
 * why none were read.
 *
 * * `found`, every setting a person changed on the remote that the document states otherwise, `LiveSettingFound`,
 *   with what the remote has once the document is written, never empty: where nothing differs the outcome carries no
 *   report. **`takeLiveSettings` takes the ones a person keeps into the document**, after which the same sync finds
 *   nothing to report for them.
 * * `message`, the same in a sentence for a person, where anything was found.
 * * `notRead`, why nothing was read: a build whose addresses nobody read, a backup that holds no configuration, or a
 *   read that failed.
 */
export type LiveSettingsReport =
  | { readonly found: readonly LiveSettingFound[]; readonly message?: string }
  | { readonly notRead: string };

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
 * The settings write rail is `assertSettingsWriteAllowed`.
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
 *   `adoptRemote`, the same sync asked to force it, `SyncRequest.force`, or asked to write it all the same. On a Harmony Touch the remote's own changes it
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
 * refused; a user's own remote is written through its adoption record, whose refusals are the library's too, or with
 * no record at all, `UnrecordedKeeper`, whose checks of the model and the firmware are the library's as well.
 *
 * **A union by the way the configuration reaches the remote**, because a flash write, a file put on the remote and an
 * answered sync need different things of a keeper: the flash write compares every block with a read of what the
 * remote held and identifies the unit among several records; the file write compares the remote's file with the copy
 * the keeper holds and identifies the one unit by its record; a Harmony Touch's answerer reads nothing back, compares
 * the one unit's serial, and keeps its whole run in a folder. A keeper of another way than the remote found is refused
 * by name before anything is opened. **A user's own remote has a kind of each way**, `AdoptedKeeper` for a write into
 * flash, `AdoptedFileKeeper` for a file and `AdoptedDocumentKeeper` for a Touch's answered sync: its adoption record in
 * place of the list's labels, records and region read, label, unit and file, or label, unit and addresses. **A remote
 * of the model with no record**, `UnrecordedKeeper`, is a write into flash's alone so far.
 */
export type RemoteKeeper =
  | CompiledKeeper
  | FileKeeper
  | DocumentKeeper
  | AdoptedKeeper
  | AdoptedFileKeeper
  | AdoptedDocumentKeeper
  | UnrecordedKeeper;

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
 * sequence, `SyncRequest.checks`, refuses it whatever that says. Asked to force, `SyncRequest.force`, either path
 * takes what the remote holds now as the record's backup, read as an adoption reads it, and writes through that. With
 * no backup, `SyncRequest.noBackup`, nothing is compared at all. No sync takes a backup of its own otherwise.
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
 * **The keeper of a remote with no record of it**: a remote of the document's model that was never taken in, written
 * after a check of its model and its firmware alone. A document is built for a model and not for a unit, so any remote
 * of that model takes it; an adoption, `adoptRemote`, is a step of its own a person may choose, and never one this
 * needs. Taken by a sync of a model whose configuration is written into flash, the Harmony One, 600, 650, 665 and 700,
 * `ADOPTED_CONFIG_WRITE_MODELS`; a sync of any other model refuses it before anything is opened, as not built yet.
 *
 * **What the write checks and reads in place of a record** is `UnrecordedConfigWrite`'s: the remote has to state the
 * document's model by its skin and a firmware build whose write end was read, refused before anything is sent; and
 * with no copy of what the remote holds, the blocks the write lands in are read off it before the first erase, and only
 * those that differ are written, with the full sequence's reads around each erase and after the last. Which unit it is,
 * is not asked. The request's `checks`, `whenTheRemoteDiffers`, `force` and `noBackup` are a record's and not read here.
 *
 * **What the sync hands back**: with `record`, the whole region a write may reach is read before the first erase, and
 * once the new configuration is whole on the remote the outcome carries an adoption record of what it holds,
 * `SyncOutcome.record`, which the next sync can go through as `AdoptedKeeper`. Without it nothing but the blocks the
 * write lands in is read, and no record is handed back.
 */
export interface UnrecordedKeeper {
  readonly kind: 'unrecorded';
  /**
   * Keep the configuration that is about to be written, called once before a committed write with the bytes built, as
   * `CompiledKeeper.keep`.
   */
  readonly keep: (configuration: Uint8Array) => void;
  /** Read the whole region before the first erase, so the outcome hands back a record of what the remote holds after. */
  readonly record?: boolean;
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
 * no backup taken, or to force it, `SyncRequest.force`, when the file is first read afresh as the record's backup. With
 * no backup, `SyncRequest.noBackup`, the file is neither read nor compared. A document for another printing than the
 * record's is refused before anything is opened.
 *
 * **What the record holds after a sync is the outcome's**, `SyncOutcome.record`, as for `AdoptedKeeper`: once the new
 * configuration has read back whole, the record states it.
 */
export interface AdoptedFileKeeper {
  readonly kind: 'adopted-file';
  /** The record, as `adoptFileBasedRemote` made it or a sync last returned it; read back through `readAdoptionRecord` first. */
  readonly record: AdoptionRecord;
  /**
   * Keep the configuration that is about to be written, before a committed write opens anything, as `FileKeeper.keep`;
   * and, where a sync asked to force a remote that differs took a fresh backup, `SyncRequest.force`, once more before
   * the open for writing erases the file, with the record holding that backup, the one to keep from then on.
   */
  readonly keep: (configuration: Uint8Array, record?: AdoptionRecord) => void;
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
 * no backup is taken. **Asked to force it**, `SyncRequest.force`, the same, and the documents as the remote held them
 * when the sync down began become the record's backup once the sync finished.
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
 * **A pretend remote with a user's own adoption record standing in front of it**, so a sync through a record runs end
 * to end with nothing attached: the same keeper an application hands a sync of the remote on the cable, `AdoptedKeeper`
 * for a configuration written into flash, `AdoptedFileKeeper` for a Harmony 300 or 350 and `AdoptedDocumentKeeper` for
 * a Harmony Touch, with the pretend remote in place of the one found. The record is judged as a sync of a remote on
 * the cable judges it, by the same function: read back whole, of a model and a firmware build a sync writes through a
 * record, holding what the model's way takes, and of the skin the document is for and the pretend remote reports. Then
 * the pretend remote is held to the record's unit by its identity block, `assertUnitIsPermitted`, the comparison the
 * write paths make, and compared with what the record says it holds, its bytes against the record's copy or, for a
 * Harmony Touch, the tags of its documents against the record's. **Every such sync ends with the record to keep**,
 * `SyncOutcome.record`, as one of the remote on the cable does: stating the build's moment once a committed write into
 * flash has begun, `AdoptionRecord.builtAt`, and what the pretend remote holds once its new configuration is whole.
 *
 * **What the keeper is asked, and what it is not.** `keep` is called where a sync of the remote on the cable calls it,
 * once before a committed write, with what is about to be written. `open` is never called, whatever it holds: the
 * pretend remote is the remote, so nothing a keeper names is opened and no switch is needed, as for any pretend sync. A
 * Harmony Touch's `folder` is not asked either, since a pretend remote keeps no run of requests and answers to put in
 * one. Made by an application as an object literal, as `AttachedRemote` is; the pretend remote inside it is still one
 * `pretendRemote` made, and one put together by hand is refused with a `TypeError`.
 *
 * @privateRemarks
 * **Why a remote of its own and not a pretend remote handed to the keeper's `open`.** That `open`
 * returns what the write paths send commands to, so a pretend remote behind it would reach `writeConfiguration` and
 * the rails under it, which a pretend sync never reaches and never needs a switch for; and widening its type would
 * widen what a sync of a remote on the cable is given. So the pretend remote takes the keeper here instead, and the
 * sync of the remote on the cable is not changed by it.
 */
export interface AdoptedPretendRemote {
  readonly kind: 'adopted-pretend';
  readonly pretend: PretendRemote;
  readonly keeper:
    | AdoptedKeeper
    | AdoptedFileKeeper
    | AdoptedDocumentKeeper;
}

/**
 * The remote a sync writes: one found on the cable, a pretend one, or a pretend one through a user's own adoption
 * record. Which unit an attached remote is, is read off the remote itself; a caller cannot state it.
 */
export type SyncRemote =
  | AttachedRemote
  | PretendRemote
  | AdoptedPretendRemote;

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
   * list, a Harmony 300 or 350 and a Harmony Touch are written as they always are. Not read with `noBackup`.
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
   * it always is. The unit on the cable is held to the record's identity whatever this says. Into flash, `force` and
   * `noBackup` each take its place where given.
   */
  readonly whenTheRemoteDiffers?: 'stop' | 'write';
  /**
   * **Force a remote that differs from its record**: where a sync through an adoption record compares the remote with
   * its record and would stop because they differ, it takes a fresh read of the remote as the compare base and goes on.
   * Where the remote holds what its record says, it changes nothing, and `whenTheRemoteDiffers` is not read with it.
   *
   * * **Into flash**, on the fast path or the full sequence: the remote is read as an adoption reads it, `adoptRemote`,
   *   the whole region twice with the unit's identity, refused unless the two reads agree and the unit and model are
   *   the record's; that read is the record's backup in place of the one it held, and the sync goes on through it,
   *   comparing the remote with it as `checks` says.
   * * **A Harmony 300 or 350**: its configuration file is read as an adoption reads it, `adoptFileBasedRemote`, twice
   *   and held to the record's unit and model, becomes the record's backup, and the file is written through it.
   * * **A Harmony Touch**: its own changes handed up and the tags it reports are not held against the record, a change
   *   handed up that the set also holds is answered by the set, and once the sync finished the documents as the remote
   *   held them when the sync down began, by tag and with the bodies it handed up, are the record's backup where they
   *   differed, `recordWithFoundDocuments`, since no read hands a Touch's documents back.
   *
   * A committed sync into flash or onto a Harmony 300 or 350 hands the keeper the record with the fresh backup before
   * anything is written, `AdoptedKeeper.keep` or `AdoptedFileKeeper.keep`, and every outcome after it carries it,
   * `SyncOutcome.record`; a dry run reads and compares the same and returns the record it was given. For a remote a
   * person synced from Logitech's software since the record was written, which would otherwise have to be adopted
   * again before the sync. Not read with `noBackup`, which compares nothing.
   */
  readonly force?: boolean;
  /**
   * **No backup**: where a sync through an adoption record reads what the remote holds before it changes it, that read
   * and the comparison with the record are skipped, and every read back of what is written stays.
   *
   * * **Into flash**: neither the record's copy nor the remote's identity is compared, and no block is read to
   *   compare; every block the new configuration lands in is erased and written, the bytes past the configuration in
   *   its last block read first and written back as the remote held them, and each block read back as it is written,
   *   as on the fast path. `checks` and `whenTheRemoteDiffers` are not read.
   * * **A Harmony 300 or 350**: the configuration file is not read before the open for writing erases it, and so not
   *   judged against the record; the identity file and `/sys/guid` are read and judged as ever, and the file written
   *   is read back whole. `whenTheRemoteDiffers` is not read.
   * * **A Harmony Touch**: its answered sync reads no backup before it acts on the remote, so there is nothing to skip,
   *   and the sync runs as it does without the option.
   *
   * The record returned states what the remote then holds in what was written, over the backup it already had; past
   * the blocks written into flash it keeps the copy it had, since nothing read what the remote holds there. For a bench
   * unit, or a person who chooses it: the backup is what a write that stops part way is put back from, and here nothing
   * is. `force` is not read with it.
   */
  readonly noBackup?: boolean;
}

/**
 * A remote that is not there: an application syncs to it and reads it as it would a remote on the cable, and it
 * answers with the events, the outcomes and the words a remote on the cable gives, its failures included, so every
 * screen of a sync and a read can be built and tried with nothing attached. Made by `pretendRemote` and by nothing
 * else: an object put together to look like one is refused.
 *
 * **What it holds**, for as long as the object lives: for a model whose configuration is written into flash, the
 * bytes of the configuration last written to it, which a sync compares by erase block as the real write does and a
 * read reads back; for a Harmony 300 or 350, the file last put on it; for a Harmony Touch, the document last synced and
 * the documents that sync delivered, each under the tag it was answered with, which an adoption of it records and a
 * sync through that record compares, `AdoptedPretendRemote`. So `holdsWhatItsRecordSays` answers `differs` for a
 * pretend remote a sync wrote another document to since its record, as it does for one on the cable.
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
   *
   * **For a Harmony Touch, the account its documents state**, `BuildSources.account`, which its adoption records and a
   * sync through that record builds with: absent, an account made up for pretend remotes, whose addresses are on
   * `example.invalid`. The documents it holds before any sync are built from `holds`, or from a document with no device
   * where `holds` is absent, when they are first asked for, by an adoption or a check of its record.
   */
  readonly heldSources?: BuildSources;
  /** Fail the next sync or read where this says, and that one only, `PretendFailure`. */
  readonly failIn?: PretendFailure;
  /**
   * **A remote changed since its adoption record was last written**, by another program or a hand on its own keys: a
   * sync to it ends `differs` with nothing written, as a sync through a record ends on a remote that differs, unless
   * the request asks to write it all the same, `SyncRequest.whenTheRemoteDiffers`, or, into flash, asks for the full
   * sequence, `SyncRequest.checks`, which refuses it; and `holdsWhatItsRecordSays` answers `differs` for it. Into flash
   * its stamp is what changed, so the fast compare reports its ranges up to the stamp, as the write path reports them.
   * It stays so until a committed sync writes it all the same. **A plain pretend remote is given no record**, so this is
   * how a screen of a remote that differs is built and tried with nothing attached; through a record,
   * `AdoptedPretendRemote`, a pretend remote also differs where a sync wrote something else to it since the record was
   * last written, without this.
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
  /**
   * **The battery it answers, in millivolts**, as the hardware feature read's battery detail answers on a remote on the
   * cable. A sync reads it before it writes and reports it judged, `SyncOutcome.battery`, on a Harmony One, 600, 650,
   * 665 or 700, and writes whatever it is, as a sync of a remote on the cable does. Absent, it answers none and a sync
   * reports none: a pretend remote has no cells, and a reading made up for it would be a number nobody measured.
   * Ignored on a Harmony 300, 350 or Touch.
   */
  readonly battery?: number;
  /**
   * **What it hears when it is asked to learn**, `learnCode`: the code a press of the original remote's key would give
   * its receiver, as a carrier in hertz and the flashes and pauses in microseconds, starting and ending with a flash,
   * the shape `recipe.codeOfCapture` takes. Every press is heard alike, so the first two agree. Absent, it hears a code
   * of its own: one frame of the NEC rhythm at 38 kHz, the same on every pretend remote, which stands for no device.
   */
  readonly heard?: PretendHeard;
  /**
   * **What a person changed on a pretend Harmony One's Options since it started**, which its data memory then holds in
   * place of what its configuration started it at: the screen's sounds, the touch panel's level 1 to 5, and the
   * Assistant's switch where the configuration it holds has an Assistant. Gone once a committed sync has written it,
   * since the restart that ends the write starts the new configuration. Ignored on every other model.
   */
  readonly changedOnRemote?: {
    readonly screenSounds?: boolean;
    readonly screenSensitivity?: number;
    readonly startupAssistant?: boolean;
  };
}

/** What a pretend remote hears when it learns, `PretendOptions.heard`. */
export interface PretendHeard {
  readonly carrierHz: number;
  readonly durations: readonly number[];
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
 * **What the two options of a sync through a record give up.** `force` gives up the record's earlier backup, which is
 * replaced by what the remote holds now, so whatever the remote held before that can no longer be put back from the
 * record. `noBackup` gives up knowing what the write destroys, so a write that stops part way leaves the remote with
 * nothing a copy can put back, and a remote changed since its record is written over without a word.
 *
 * **Asking beforehand.** `syncIsBuilt` with the document's model says whether this sync is there for it, both cases
 * above at once: a model this function rejects, and a model whose document it takes and nothing builds. An application
 * offers a sync only where that answer is true, rather than finding out from the error or the outcome.
 *
 * @privateRemarks
 * The Harmony 885 is in `CONFIG_WRITE_MODELS`, so its document is let through to the build, whose `NotBuiltError`
 * the build phase turns into a refusal. `syncIsBuilt` answers beforehand which models' sync is there, from the same
 * question this function's refusal asks, `writePathTakes`, and the build's own, `capabilitiesOf(...).builds`.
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
    throw new NotBuiltError(`syncDocument for ${remote.kind === 'attached' ? 'an attached' : 'a pretend'} ${model}`);
  }
  if (remote.kind === 'pretend') return syncPretend(request, remote, way);
  // A pretend remote through a user's own adoption record: the pretend path with the keeper, never an attached one, so
  // nothing the keeper names is opened, `AdoptedPretendRemote`.
  if (remote.kind === 'adopted-pretend') return syncPretend(request, remote.pretend, way, remote.keeper);
  if (way === 'documents') return syncAttachedTouch(request, remote);
  return way === 'file' ? syncAttachedFile(request, remote) : syncAttached(request, remote);
}
