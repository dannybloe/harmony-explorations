/**
 * `@freeharmony-sdk/remote/write`: writing a configuration to a remote, the two write paths that need the codec.
 *
 * **Why a subpath of its own and not the main entry.** A write function is never on a main entry: an application that
 * reads a remote imports `@freeharmony-sdk/remote` and gets the reader, and one that writes names this subpath, which
 * is a decision visible in a diff. The same reasoning made `@freeharmony-sdk/usb/write`, and the third write path, the
 * file write for the Harmony 300 and 350, sits there, `writeFileFamilyConfiguration`, because it needs nothing of the
 * codec.
 *
 * **Why these two are here and not in `@freeharmony-sdk/usb/write`.** Each needs the codec, which `packages/usb` cannot
 * import: the configuration write parses the container and runs `assertQueueFits` and
 * `assertStateTableConsistent` before anything is erased, and the Touch's answerer refuses a set the codec's
 * reader and check reject before anything is written, `touchsync.ts` argues it. A gate a caller hands in is a
 * gate a caller can hand in empty, so the gate stays inside the function that writes.
 *
 * Nothing here is permission. Every rail is still asserted inside the function, and every command goes through
 * `@freeharmony-sdk/usb`'s guarded transports; the flags are read by the rails, never by a caller.
 */

// Writing a configuration: to a remote of the compiled families, the Harmony One, 600, 650, 700 and 885, a unit of
// the libraries' list by its label, a user's own Harmony One, 600, 650, 665 or 700 by its adoption record, or any
// remote of those five models with no record of it, after a check of its model and its firmware.
export {
  ADOPTED_CONFIG_WRITE_MODELS,
  CONFIG_WRITE_MODELS,
  CONFIG_WRITE_UNITS,
  ConfigWriteRefusal,
  ConfigWriteStopped,
  RemoteDiffers,
  writeConfiguration,
} from './writeconfig.ts';
export type {
  AdoptedConfigWrite,
  AdoptedConfigWriteModelName,
  AdoptedUnit,
  ConfigWrite,
  ConfigWriteModel,
  ConfigWriteModelName,
  ConfigWriteResult,
  ConfigWriteStamp,
  ConfigWriteStep,
  ConfigWriteUnit,
  ConfigWriteUnitLabel,
  UnitRecords,
  UnrecordedConfigWrite,
  UnrecordedRead,
  UnrecordedTarget,
} from './writeconfig.ts';

// Installing Logitech's own firmware on a Harmony One, 600, 650, 665 or 700 from a firmware file, or bringing one in
// safe mode back from the image it holds staged: a bench unit by its label or a person's own by its adoption record.
export {
  ADOPTED_FIRMWARE_MODELS,
  FIRMWARE_INSTALL_UNITS,
  FirmwareInstallRefusal,
  FirmwareInstallStopped,
  installFirmware,
} from './firmwareinstall.ts';
export type {
  AdoptedFirmwareInstall,
  AdoptedFirmwareModelName,
  FirmwareInstall,
  FirmwareInstallResult,
  FirmwareInstallStep,
  FirmwareInstallUnitLabel,
  FirmwareInstaller,
  InstalledVersion,
} from './firmwareinstall.ts';

// Clearing every delay a Harmony 600, 650, 665 or 700 saved for itself, the reset's step before its configuration: a
// bench unit of `SAVED_DELAYS_CLEAR_UNITS` by its label or a person's own by its adoption record.
export {
  SAVED_DELAYS_CLEAR_MODELS,
  SAVED_DELAYS_CLEAR_UNITS,
  SavedDelaysClearRefusal,
  SavedDelaysClearStopped,
  clearSavedDelays,
} from './cleardelays.ts';
export type {
  AdoptedSavedDelaysClear,
  DelaysClearer,
  SavedDelaysClear,
  SavedDelaysClearModelName,
  SavedDelaysClearUnitLabel,
  SavedDelaysCleared,
} from './cleardelays.ts';

// Setting a running remote's clock to the computer's time and reading it back, through the write of one byte of its
// data memory: a Harmony One or a Harmony 600, 650, 665 or 700, a bench unit of `CLOCK_UNITS` by its label or a
// person's own by its adoption record, each write behind the rail that says which architectures it may reach.
export {
  CLOCK_MODELS,
  CLOCK_UNITS,
  ClockRefusal,
  ClockStopped,
  clockFields,
  setClock,
} from './clock.ts';
export type {
  AdoptedClockSet,
  ClockModelName,
  ClockResult,
  ClockSet,
  ClockSetter,
  ClockUnitLabel,
} from './clock.ts';

// A reset: the configuration checked first, then the firmware where one is given, the saved delays cleared and the
// configuration written, in that order.
export { resetRemote } from './reset.ts';
export type {
  FirmwareStep,
  RemoteReset,
  RemoteResetResult,
  RemoteResetStep,
  RemoteResetStepName,
  SavedDelaysStep,
} from './reset.ts';

// A repair through the adoption record: the copy the remote keeps put back, its configuration kept where the copy is
// the version its record states, the document written otherwise.
export { repairRemote } from './repair.ts';
export type { RemoteRepair, RemoteRepairResult, RemoteRepairStep } from './repair.ts';

// Answering a Harmony Touch's sync: the whole run, the switches it checks first, and what a caller hands it.
export {
  RECOVERY, SYNC_LINES, TOUCH_SYNC_UNITS, answerTouchSync, assertTouchSyncAllowed, prepareSet,
} from './touchsync.ts';
export type { SetAnswer, TouchSet, TouchSyncMode, TouchSyncOutcome, TouchSyncRun } from './touchsync.ts';

// Adopting a user's own Harmony Touch: a sync that changes nothing, whose account is the record. Here and not on
// `./adopt` beside the reads that adopt the other models, because that sync is a write.
export { adoptTouch } from './adopttouch.ts';
export type { TouchAdoption, TouchAdoptionResult } from './adopttouch.ts';

// Reading one stored document back off a Harmony Touch: a resource put that names the document and
// carries none, the document taken from the next request list and the put cleared. A write on the cable, since the
// put gives the document's index entry the tag it carries and queues itself, so it is here and not on `./read`; and
// the clearing answer alone, for a read back that stopped after its put.
export {
  TouchReadBackRefusal,
  TouchReadBackStopped,
  clearTouchReadBack,
  readBackTouchDocument,
} from './touchreadback.ts';
export type { TouchReadBack, TouchReadBackExchange, TouchReadBackOptions, TouchReadBackRun } from './touchreadback.ts';

// Syncing a document: the one function an application writes a remote through, for every model, reporting as
// events, and a pretend remote to run it against, which a read of a configuration, `readConfig` on the main entry,
// reads through `pretendReader`. Built to a pretend remote and to an attached remote of the same models: a Harmony
// One, 600, 650 or 700, over `writeConfiguration`, a Harmony 300 or 350, over `writeFileFamilyConfiguration` on
// `@freeharmony-sdk/usb/write`, and a Harmony Touch, over `answerTouchSync`; for a document of any other model it
// refuses by name, as not built yet. The keeper is one kind per way the configuration reaches the remote:
// `CompiledKeeper` for a write into flash, `FileKeeper` for a file put on the remote, `DocumentKeeper` for an
// answered sync.
// What a remote holds is read by one function whatever the model, `readHeld`, of a remote on the cable and of a pretend
// one; it reads only, and stands here beside the pretend remote it reads, whose own module the sync is.
// What a failed sync leaves a remote needing is a state of a closed list, `SYNC_STATES`, with what is true of the
// remote, whether it may be unplugged and what puts it right, so an application acts on data rather than on a sentence.
// Whether that sync is there for a document's model is `syncIsBuilt`, asked before a sync is offered. A user's own
// remote is synced through its adoption record, `AdoptedKeeper`, for a Harmony 300 or 350 `AdoptedFileKeeper`, or for
// a Harmony Touch `AdoptedDocumentKeeper`, and
// every such sync ends with the record to keep; a remote of a model whose configuration is written into flash that was
// never taken in is synced with no record, `UnrecordedKeeper`, after a check of its model and its firmware; which models are written that way is `ADOPTED_WRITE_MODELS`, and
// whether a remote can be adopted and written, and why not, is `adoptionAnswer`, asked before trying.
export {
  ADOPTED_WRITE_MODELS,
  SYNC_ENDINGS,
  SYNC_STATES,
  adoptionAnswer,
  pretendFileReader,
  pretendReader,
  pretendRemote,
  syncDocument,
  syncIsBuilt,
} from './sync.ts';
export { DocumentsNotReadError, readHeld } from './held.ts';
export type {
  AttachedToRead,
  Held,
  HeldConfiguration,
  HeldDocuments,
  HeldReadOptions,
  ReadableRemote,
} from './held.ts';
// A pretend remote standing behind an adoption record's keeper, so a sync through a record runs with nothing attached,
// and what a pretend remote hears when it is asked to learn.
export type { AdoptedPretendRemote, PretendHeard } from './sync.ts';
// Learning a code, beside the sync: one call for a remote on the cable and for a pretend one, the remote opened as its
// model is learned on, a unit of the library's list or a person's own Harmony 600, 650, 665 or 700 through its adoption
// record, every session behind the learn rail of `@freeharmony-sdk/usb`, and the capture handed back in
// the shape `recipe.codeOfCapture` takes. A write on the cable, since a session writes the remote's data memory and a
// screen variable, so it is here and not on `./read`.
export { learnCode } from './learn.ts';
export type { AdoptedAttachedLearner, AttachedLearner, LearnedCode, LearnRemote, LearnRequest } from './learn.ts';
export type {
  AdoptedDocumentKeeper, AdoptedFileKeeper, AdoptedKeeper, AdoptedWriteModelName, AdoptionAnswer, AttachedRemote,
  CompiledKeeper, DocumentKeeper, FileKeeper, PretendFailure, PretendOptions, PretendRead, PretendRemote, RemoteKeeper,
  SyncAttention, SyncEnding, SyncEvent, SyncOutcome, SyncPhase, SyncRemote, SyncRequest, SyncState, UnrecordedKeeper,
} from './sync.ts';
// What a sync found changed on a Harmony One's Options, `SyncOutcome.liveSettings`.
export type { LiveSettingsReport } from './sync.ts';
