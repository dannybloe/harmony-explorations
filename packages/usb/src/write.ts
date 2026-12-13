/**
 * The write path's own entry point, for a caller in this workspace that composes two packages.
 *
 * **Why this exists rather than a deep import.** `blockwrite.ts`, `filewrite.ts` and `rehearsal.ts` are
 * on no other entry of the package, and `rails.ts` is not on the main entry: a consumer of `@freeharmony-sdk/usb`
 * gets the read path and `RailError`, the refusal it meets, and not the machinery that erases flash. The
 * rails whole are their own subpath, `@freeharmony-sdk/usb/rails`, and this file carries the three a block writer
 * asserts, which `index.ts` says as well. `bin/rehearse-block.ts` reaches them by
 * relative path because it lives inside this package. A script that also needs `@freeharmony-sdk/config`
 * cannot, since the container parser is where the trailer checksum lives and a writer that does not
 * check it can produce a file the remote refuses to boot.
 *
 * So this is one named subpath, `@freeharmony-sdk/usb/write`, holding exactly what such a caller needs. It
 * widens the package's surface on purpose and the widening is bounded to this file, which is the
 * point: adding a second write caller should be a decision visible in a diff rather than an import
 * nobody notices.
 *
 * Nothing here is permission. `WRITES_ENABLED` is off unless `HARMONY_ENABLE_WRITES=1`, every
 * command still passes the rails, and `writeBlock` still demands a `WritePermission` whose three
 * caller assertions the library cannot check.
 */
export {
  BlockWriteError,
  MAX_TRANSFER,
  firstDifference,
  reportCount,
  transfersFor,
  writeBlock,
} from './blockwrite.ts';
export type { BlockWrite } from './blockwrite.ts';

export {
  CONFIG_REGION_BASE,
  assertFirstWriteAllowed,
  assertUnitIsPermitted,
} from './rails.ts';
export type { WritePermission } from './rails.ts';

// The file based family's write path: the Harmony 300 and 350. A second protocol's writer beside the
// first, behind its own rail, `assertFileWriteAllowed`. `writeFileFamilyConfiguration` is the whole run an
// application calls: the container, the open, the judgement and `writeFileConfig`, to a unit of the list or to a
// user's own remote through its adoption record, `AdoptedFileFamilyWrite`, reporting where it is as it goes.
export {
  ADOPTED_FILE_WRITE_MODELS,
  FILE_FAMILY_UNITS,
  FILE_RECORD_READ_ON,
  FileWriteError,
  FileWriteStopped,
  RecordNotHeld,
  carriesOurRecord,
  chunksFor,
  judgeCurrentContent,
  readFileWriteFacts,
  withEndMarker,
  writeFileConfig,
  writeFileFamilyConfiguration,
} from './filewrite.ts';
export type {
  AdoptedFileFamilyWrite,
  AdoptedFileUnit,
  CurrentContent,
  FileConfigWrite,
  FileFamilyUnit,
  FileFamilyWrite,
  FileFamilyWriteResult,
  FileWriteFacts,
  FileWriteResult,
  FileWriteStep,
} from './filewrite.ts';

// Learning a code through the remote's own receiver: the session's reader, the capture its reports make, the session
// itself and the run a bench script calls, with the units it may run on. A session's two requests are not reads, and
// nothing on any entry authorises them: on a remote `openHarmony` opened, a learn ends at the transport's refusal of
// its start until a rail of its own lets it through.
export {
  CALIBRATION_TOLERANCE,
  LEARN_REPORT,
  LONGEST_PERIOD_US,
  LearnError,
  captureOfReports,
  commandLearnDialect,
  decodeLearnReport,
  isLearnStopAnswer,
  runLearnSession,
} from './learn.ts';
export type {
  CaptureOptions,
  LearnBracketStep,
  LearnCapture,
  LearnChannel,
  LearnDialect,
  LearnDisconnect,
  LearnOptions,
  LearnPhase,
  LearnReport,
  LearnSession,
  LearnStep,
} from './learn.ts';
// The same session over the file protocol, the Harmony 300 and 350's: the requests that carry it and the sequence its
// first report carries; and the Harmony Touch's, the same requests with Logitech's client's checks and waits. Its open
// and its device control are not reads either, and the guard refuses both.
export {
  LEARN_FILE_PATH,
  LEARN_FILE_STOP,
  FILE_LEARN_WAITS,
  fileLearnDialect,
  firstFileLearnSequence,
  touchLearnDialect,
} from './filelearn.ts';
// What a capture holds: its first frame, whether it holds a code at all, whether two captures agree, and which of two
// that agree is kept.
export {
  AGREE_CARRIER_SHARE,
  AGREE_SHARE,
  AGREE_US,
  FEWEST_FLASHES_OF_A_CODE,
  FRAME_GAP_US,
  capturesAgree,
  firstFrame,
  keptOf,
  notACode,
} from './learncapture.ts';
export type { Agreement } from './learncapture.ts';
// One learn on a remote as an application calls it: the units it may run on, the models a person's own remote learns
// on through its adoption record, the run with its events and outcome in the shape a sync gives them, and the refusal
// it throws before anything opens.
// And a code learned from two presses that agree, as an application calls it: one session after another until two
// captures agree, with the limits it gives up at, and the wait before a person is asked to press.
export {
  ADOPTED_LEARN_MODELS,
  LEARN_MOST_PRESSES,
  LEARN_MOST_SESSIONS,
  LEARN_UNITS,
  LearnRunRefused,
  PRESS_AFTER_MS,
  learnAgreedCode,
  learnOneCode,
} from './learnrun.ts';
export type {
  AdoptedLearnModel,
  AdoptedLearner,
  AgreedLearnEvent,
  AgreedLearnOutcome,
  AgreedLearnResult,
  AgreedLearnRun,
  AgreedLearnRunResult,
  AgreedLearnSession,
  LearnAgain,
  LearnAttention,
  LearnEvent,
  LearnOutcome,
  LearnResult,
  LearnRun,
  LearnRunPhase,
  LearnRunResult,
} from './learnrun.ts';

export {
  NOMINAL_FLASH_SIZE,
  blocksDiffering,
  failureLine,
  neighbourBlocks,
} from './rehearsal.ts';
