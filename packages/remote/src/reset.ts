/**
 * **Resetting a remote**: firmware first where the caller asks for it, then every delay the remote saved for itself
 * cleared, then a configuration written, in that order and never with firmware left on without a configuration after
 * it. The reset an application offers a person whose remote should start over, on `@freeharmony-sdk/remote/write`.
 *
 * **What a reset is.** Three steps, each a write path of its own that this function only puts in order:
 *
 * 1. **The firmware**, `installFirmware`, where the caller gives one: the firmware the libraries support on the model,
 *    installed by the remote's own safe mode from a firmware file. Whether to take this step is the caller's, from the
 *    remote's firmware state, `firmwareState`, and the person's say; a remote that already runs the supported firmware
 *    needs none.
 * 2. **The saved delays**, `clearSavedDelays`, on a model that saves them, the Harmony 600, 650, 665 and 700: a delay
 *    the remote saved for itself overrides the configuration's at every start, so a reset that leaves one behind does
 *    not start over.
 * 3. **The configuration**, `syncDocument`: the model's empty document, `recipe.create(model)`, for a reset to nothing,
 *    or the person's own document, read in before, for a reset that keeps their setup.
 *
 * **Why the order, and what this adds to the three.** Firmware is permitted only with a configuration written
 * after it, since the configuration the remote holds may not suit the new firmware. So before anything that changes
 * the remote is sent, the configuration step is run as a dry run, which checks and builds the document and compares
 * the remote with what its record says: a document that does not build, or a remote that is not what its record says,
 * stops the reset before the firmware goes on. And a firmware install that leaves the remote anywhere but running the
 * new firmware stops it too, since a configuration written then would not be written to the firmware it was meant
 * for. **The saved delays are cleared before the configuration is written**, since the remote reads its settings store
 * into the delays it runs on only when it starts, measured on the bench Harmony 650 on 0.4: a store cleared after the
 * configuration's restart left the old delay in force until the next start, applied to whichever new device took the
 * old one's key. Cleared first, the configuration write's own restart starts the remote on an empty store.
 *
 * **A configuration the remote already holds** is not written, so nothing restarts the remote and the delays it saved
 * stay in force until it next starts. The write path offers a restart alone only as a bench control, which a person's
 * own remote is refused and a sync does not offer, so the reset sends none of its own: the outcome's message asks the
 * person to take the batteries out and put them back, `RemoteResetResult.message`.
 *
 * **A remote in safe mode.** Where a firmware is given, the remote's mode is read first, by the firmware step's own
 * dry run, which reads only. A remote in safe mode cannot be asked whether the configuration would be written, since
 * the configuration write refuses a remote in safe mode even in a dry run: its cache drop and restart are not read
 * there. And it is the one way in for an install on a build the install rail does not admit from its application, the Harmony 650 on
 * 0.4 among them, so a reset that refused it could never install there. So the check before the install is made of
 * the two parts that do not need the write: **the remote holds what its record says**, `holdsWhatItsRecordSays`,
 * which reads only and is answered in safe mode, and **the document builds**, the sync's dry run against a pretend
 * remote of the model with the same sources, so the same bytes. Which unit it is, is the firmware step's identity
 * check and the record check's both. A remote in safe mode is reset through its adoption record only, since that is
 * what says what it holds while it cannot be asked by the write; and its saved delays are read once the install has
 * it running the application again, before the configuration, never in safe mode. **With no firmware given** the mode
 * is not read before the configuration step's dry run, which refuses a remote in safe mode, so the reset stops there
 * with nothing sent and the store unread.
 *
 * **The adoption record after a firmware install.** A record states the firmware build the remote ran when it was
 * adopted, and a sync through it judges the write by that build before anything is opened. After an install the
 * remote runs another, so the record is given the new build before the configuration step, and the outcome's record,
 * which the caller keeps, states it from then on.
 *
 * **What is the caller's.** Each step is handed in as its own request, without its `commit` and its journal, which
 * this function supplies, so the switches, the unit lists and the rails of each are exactly those of the step alone.
 * Nothing here asserts less or reaches past them. The journal, `line`, takes every step's lines, each with the step's
 * name in front.
 *
 * **A stop and the steps for a screen**, as the configuration write offers them. `onStep` is told where the reset is,
 * the firmware step's own steps and the configuration step's own events passed through as they come, and nothing it
 * throws reaches the reset. `stop` is honoured only where nothing has changed the remote yet, or between the saved
 * delays and the configuration where no firmware went on before them, and never once a firmware has begun to go on,
 * since firmware is never left without the configuration written after it; `RemoteReset.stop` says exactly where.
 *
 * **Which remotes**: all three steps on the Harmony 600, 650, 665 and 700, the firmware and the configuration on the
 * Harmony One, which saves nothing outside its configuration, each run on a bench unit; a person's own remote through
 * its adoption record, every step's door the record's: the firmware step's `AdoptedFirmwareInstall`, of a model and
 * build `ADOPTED_FIRMWARE_MODELS` names, and the saved delays step's `AdoptedSavedDelaysClear`. On a model whose firmware step is not reached, the Harmony 300 and 350 today, a
 * reset is the configuration step alone, which `syncDocument` writes to them through their record.
 *
 */
import {
  FirmwareInstallStopped,
  installFirmware,
  type AdoptedFirmwareInstall,
  type FirmwareInstall,
  type FirmwareInstallResult,
  type FirmwareInstallStep,
} from './firmwareinstall.ts';
import {
  clearSavedDelays,
  type AdoptedSavedDelaysClear,
  type DelaysClearer,
  type SavedDelaysClear,
  type SavedDelaysCleared,
} from './cleardelays.ts';
import {
  syncDocument,
  type SyncEvent,
  type SyncOutcome,
  type SyncRequest,
} from './sync.ts';
import { holdsWhatItsRecordSays, type RecordHeld } from './recordheld.ts';
import { pretendRemote } from './syncpretend.ts';
import type { AdoptionRecord } from './adoption.ts';
import type { Recipe } from '@freeharmony-sdk/config/node';
import { listHarmony, sameUnit, type FoundRemote } from '@freeharmony-sdk/usb';
import { SOFTWARE_TYPE_SAFE_MODE } from '@freeharmony-sdk/usb/protocol';

/** The firmware step a reset or a repair is handed: either door of `installFirmware`, without what the reset supplies. */
export type FirmwareStep =
  | Omit<FirmwareInstall, 'commit' | 'line' | 'stop' | 'onStep'>
  | Omit<AdoptedFirmwareInstall, 'commit' | 'line' | 'stop' | 'onStep'>;

/** The saved delays step a reset is handed: either door of `clearSavedDelays`, without what the reset supplies. */
export type SavedDelaysStep =
  | Omit<SavedDelaysClear, 'commit' | 'line'>
  | Omit<AdoptedSavedDelaysClear, 'commit' | 'line'>;

/**
 * Whether two steps name the same remote: two bench labels that are one, or two adoption records of one model whose
 * identities are one unit's. A bench label and a record are never taken for the same remote, since nothing but the
 * cable could say so.
 */
function sameRemote(firmware: FirmwareStep, savedDelays: SavedDelaysStep): boolean {

  if ('adopted' in firmware && 'adopted' in savedDelays) {
    return firmware.adopted.model === savedDelays.adopted.model
      && sameUnit(firmware.adopted.identity, savedDelays.adopted.identity);
  }

  if ('unit' in firmware && 'unit' in savedDelays) return firmware.unit === savedDelays.unit;

  return false;

}

/** What a step is called in a refusal: its bench label, or the adopted model. */
function nameOf(one: FirmwareStep | SavedDelaysStep): string {
  return 'adopted' in one ? `the adopted ${one.adopted.model}` : one.unit;
}

/** What a reset is asked to do, and with what. */
export interface RemoteReset {
  /**
   * The document the remote is left with: the model's empty one, `recipe.create(model)`, or the person's own. **Keep
   * it until the reset ends**: a reset that stops part way through its write is run again with the same document,
   * since an empty one made again takes a new id, which is built into the configuration, and builds other bytes than
   * the write that stopped, whose blocks the rerun then cannot recognise.
   */
  readonly document: Recipe;
  /**
   * The configuration step: `syncDocument`'s request without the document, `commit`, `journal` and `stop`, which the
   * reset supplies; its `onEvent` is called with every event of the step, and the reset's `onStep` with the commit's.
   */
  readonly sync: Omit<SyncRequest, 'document' | 'commit' | 'journal' | 'stop'>;
  /**
   * The firmware step, where one is taken: `installFirmware`'s request without `commit`, `line`, `stop` and `onStep`,
   * which the reset supplies; a bench unit's by its label, or a person's own remote's through its adoption record.
   */
  readonly firmware?: FirmwareStep;
  /**
   * The saved delays step, on a model that saves them: `clearSavedDelays`'s request without `commit` and `line`, through
   * the same door as the firmware step where both are taken.
   */
  readonly savedDelays?: SavedDelaysStep;
  /** The journal: every line of every step, in order, each with its step's name in front. */
  readonly line: (text: string) => void;
  /** Send what changes the remote. Absent or false, every step runs as a dry run and says what it would send. */
  readonly commit?: boolean;
  /** How a wait is made, for a test that runs without the clock; `setTimeout` when absent. */
  readonly wait?: (milliseconds: number) => Promise<void>;
  /**
   * Where the reset is, for a caller that shows it, `RemoteResetStep`. **Never the account**, which is `line`'s and is
   * required, and **never able to stop a reset**: whatever this throws is dropped, as the firmware step and the
   * configuration step drop what their own callbacks throw.
   */
  readonly onStep?: (step: RemoteResetStep) => void;
  /**
   * Ask the reset to stop. Honoured on a commit, at these points and no other, each ending the reset `stopped as asked`
   * with `taken` saying which steps ran:
   *
   * * **before anything is sent**: once the checks before the commit are made, and inside the firmware step, its own
   *   stop, `FirmwareInstall.stop`, honoured up to its first command that changes the remote;
   * * **where no firmware is given, after the saved delays step and before the configuration**: between the two whole
   *   steps, and inside the configuration step, its own stop, `SyncRequest.stop`, honoured up to its first write. The
   *   remote then keeps the configuration it had, with its saved delays cleared, which is safe; running the reset again
   *   writes the new one.
   *
   * **Never once a firmware has begun to go on**: firmware is put on only with a configuration written after it, so
   * once the firmware step has sent anything the saved delays and the configuration steps run, and so does the rest of
   * the firmware step itself. Nor inside the saved delays step, which takes none.
   *
   * @privateRemarks
   * Firmware goes on only with a configuration written after it.
   */
  readonly stop?: AbortSignal;
}

/**
 * **Where a reset is**, for a caller that shows it, `RemoteReset.onStep`:
 *
 * * `checking`: the checks before anything is sent, the firmware step's dry run where one is given and the
 *   configuration step's, which read only.
 * * `firmware`: a step of the firmware install on the commit, as `installFirmware` reports it, `FirmwareInstallStep`.
 * * `finding-again`: the remote looked for on the cable after the install's restart, which moved it on the bus.
 * * `saved-delays`: the saved delays step begun, which reports no steps of its own.
 * * `configuration`: an event of the configuration step's commit, as `syncDocument` reports it, `SyncEvent`, the same
 *   event the step's own `onEvent` is called with.
 */
export type RemoteResetStep =
  | { readonly step: 'checking' }
  | { readonly step: 'firmware'; readonly install: FirmwareInstallStep }
  | { readonly step: 'finding-again' }
  | { readonly step: 'saved-delays' }
  | { readonly step: 'configuration'; readonly event: SyncEvent };

/** A step of a reset that sends something, by name, as `RemoteResetResult.taken` lists them. */
export type RemoteResetStepName =
  | 'firmware'
  | 'saved delays'
  | 'configuration';

/** What a reset did. */
export interface RemoteResetResult {
  /**
   * `dry run`, every step a dry run and nothing sent; `reset`, every step given was taken; `stopped`, a step ended
   * otherwise and the steps after it were not taken, `message` saying which and what the remote was left as;
   * `stopped as asked`, a stop asked through `RemoteReset.stop` was honoured, `taken` saying which steps ran before it
   * and `message` what the remote was left as. **`stopped` is never a stop that was asked for**: it is a step that
   * ended otherwise than done, which a caller reads as a problem, where `stopped as asked` is the person's own choice.
   */
  readonly outcome: 'dry run' | 'reset' | 'stopped' | 'stopped as asked';
  /**
   * On `stopped as asked`, the steps that sent something before the stop was honoured, in order: none where nothing
   * was sent, or the saved delays where they were cleared, with no firmware before them. Absent on every other
   * outcome.
   */
  readonly taken?: readonly RemoteResetStepName[];
  /** The firmware step's result, where it was taken. */
  readonly firmware?: FirmwareInstallResult;
  /**
   * The configuration step's outcome: on a commit the write's, or the dry run's where the reset stopped before the
   * configuration was asked to commit. Its `record`, where there is one, is the one to keep.
   */
  readonly configuration?: SyncOutcome;
  /** The saved delays step's result, where it was taken. */
  readonly savedDelays?: SavedDelaysCleared;
  /**
   * What the remote was left as and what the person has to do, in a sentence for a person: on `stopped` and
   * `stopped as asked`, and on `reset` where the remote already held the configuration and delays were cleared, since
   * nothing then restarted it and it uses the delays it saved until it next starts.
   */
  readonly message?: string;
}

/** The outcomes of a configuration step that leave the reset free to go on: written, or already there. */
const CONFIGURATION_DONE: readonly SyncOutcome['result'][] = ['written', 'nothing-to-write'];

/** The outcomes of a configuration step's dry run that say a commit would go through. */
const CONFIGURATION_READY: readonly SyncOutcome['result'][] = ['dry-run', 'nothing-to-write'];

/**
 * What a reset tells the person whose remote already held the configuration once its saved delays are cleared: the
 * remote was not restarted, and it reads the store only when it starts, measured on the bench Harmony 650 on 0.4.
 */
const NOT_RESTARTED = 'the remote already held this configuration, so it was not restarted and goes on using the '
  + 'delays it had saved until it next starts; take its batteries out and put them back to start it on the '
  + 'configuration\'s own';

/** A record stating the firmware build the remote runs now. */
function recordOnFirmware(
  record: AdoptionRecord,
  firmware: string,
): AdoptionRecord {
  return {
    ...record,
    firmware,
  };
}

/**
 * The configuration step's request with the record stating `firmware`, where the remote is written through its
 * record; as given otherwise.
 */
export function syncOnFirmware(
  sync: RemoteReset['sync'],
  firmware: string,
): RemoteReset['sync'] {

  const { remote } = sync;
  if (remote.kind === 'pretend' || remote.keeper.kind !== 'adopted') return sync;

  const keeper = {
    ...remote.keeper,
    record: recordOnFirmware(remote.keeper.record, firmware),
  };

  // A remote on the cable, or a pretend one through its record, with the same keeper stating the new build.
  return {
    ...sync,
    remote: remote.kind === 'attached'
      ? {
        ...remote,
        keeper,
      }
      : {
        ...remote,
        keeper,
      },
  };

}

/**
 * How long the remote is given after the install's restart before the saved delays step opens it, how many times it
 * is tried, and the pause between two tries.
 */
const BACK_AFTER = 5000;
const BACK_TRIES = 15;
const NEXT_TRY_AFTER = 2000;

/**
 * **The saved delays step's opener, once the remote is back from the install's restart**: a remote opened while it
 * leaves the bus answers nothing, measured on the bench Harmony 700 after a configuration's restart, where the step's
 * first read timed out, and a remote can restart once more after its install, `syncFoundAgain`. So the first opening
 * waits, and a remote that is opened and does not answer its version is closed and tried again. With no firmware
 * before it the step follows no restart and opens the remote as given.
 */
function openOnceBack(
  open: () => Promise<DelaysClearer>,
  wait: (milliseconds: number) => Promise<void>,
): () => Promise<DelaysClearer> {

  let first = true;

  return async () => {

    if (first) {
      first = false;
      await wait(BACK_AFTER);
    }

    let last: unknown;

    for (let tries = 0; tries < BACK_TRIES; tries += 1) {

      try {

        const remote = await open();

        try {
          await remote.getVersion();
          return remote;
        } catch (error) {
          await remote.close().catch(() => undefined);
          throw error;
        }

      } catch (error) {
        last = error;
        await wait(NEXT_TRY_AFTER);
      }

    }

    throw last;

  };

}

/** How many times the remote is looked for on the cable after the install, and the pause between two looks. */
const FIND_AGAIN_TRIES = 15;
const FIND_AGAIN_AFTER = 2000;

/**
 * **The remote found on the cable again after the install's restart**: a restart puts it on the bus at a new path, so
 * the one found before it is gone, measured on the bench Harmony 700. The one attached with the product id it had, or
 * a sentence saying why none is chosen where none or several are. Which unit it is, is not judged here: the
 * configuration step compares its identity with the record before anything is written.
 */
export function foundAgain(
  before: FoundRemote,
  attached: readonly FoundRemote[],
): FoundRemote | string {

  const same = attached.filter((found) => found.productId === before.productId);
  if (same.length === 1) return same[0]!;

  return `${same.length === 0 ? 'no remote' : `${same.length} remotes`} with product id `
    + `0x${before.productId.toString(16)} ${same.length === 0 ? 'is' : 'are'} on the cable after the install's restart`;

}

/** What the check before the install found: ready, with the build's dry run, or a sentence saying why not. */
type Readiness =
  | { readonly ready: true; readonly configuration: SyncOutcome }
  | { readonly ready: false; readonly message: string; readonly configuration?: SyncOutcome };

/** What holding a remote to its record found: whether the steps after it may go on, or a sentence saying why not. */
export type HeldToRecord =
  | { readonly goesOn: true }
  | { readonly goesOn: false; readonly message: string };

/**
 * **The remote held to its adoption record, read only**, `holdsWhatItsRecordSays`, which a remote answers in safe mode
 * as in its application: whether the steps after it may go on, which they may where it holds what its record says, or
 * differs and the caller chose to write anyway. A remote with no adoption record behind it cannot be held to one.
 */
export async function heldToRecord(
  sync: RemoteReset['sync'],
  say: (text: string) => void,
): Promise<HeldToRecord> {

  const { remote } = sync;

  if (remote.kind === 'pretend' || remote.keeper.kind !== 'adopted') {
    return {
      goesOn: false,
      message: 'only an adoption record says what the remote holds without asking the write',
    };
  }

  const { keeper } = remote;
  const keeperOpen = keeper.open;

  // The record check opens the remote as the keeper does, where the keeper opens it; through `openHarmony` otherwise.
  const held: RecordHeld = remote.kind === 'adopted-pretend'
    ? await holdsWhatItsRecordSays(remote.pretend, keeper.record, { journal: say })
    : await holdsWhatItsRecordSays(
      {
        kind: 'attached',
        found: remote.found,
        ...(keeperOpen === undefined ? {} : { openFlash: async () => (await keeperOpen()).remote }),
      },
      keeper.record,
      { journal: say },
    );

  if (held.answer === 'holds' || (held.answer === 'differs' && sync.whenTheRemoteDiffers === 'write')) {
    return { goesOn: true };
  }

  return {
    goesOn: false,
    message: held.message,
  };

}

/**
 * **The configuration step's check for a remote in safe mode**, which the write refuses to be asked: the remote held
 * to its record, read only, and the document built against a pretend remote of its model. A remote with no adoption
 * record behind it is not checked and is not reset from safe mode.
 */
async function readyInSafeMode(
  sync: RemoteReset['sync'],
  document: Recipe,
  say: (text: string) => void,
): Promise<Readiness> {

  const { remote } = sync;

  if (remote.kind === 'pretend' || remote.keeper.kind !== 'adopted') {
    return {
      ready: false,
      message: 'the remote is in safe mode, which the configuration write cannot be asked about, and only an adoption '
        + 'record says what it holds without that',
    };
  }

  say('the remote is in safe mode, so the write is not asked: the remote is held to its record and the document built');

  const held = await heldToRecord(sync, say);

  if (!held.goesOn) {
    return {
      ready: false,
      message: held.message,
    };
  }

  // The same sources, so the same bytes the write will build once the remote runs the application again.
  const built = await syncDocument({
    ...sync,
    remote: pretendRemote({ model: document.model }),
    document,
    commit: false,
    journal: say,
  });

  if (!CONFIGURATION_READY.includes(built.result)) {
    return {
      ready: false,
      configuration: built,
      message: built.message ?? built.result,
    };
  }

  return {
    ready: true,
    configuration: built,
  };

}

/**
 * **The configuration step's request with the remote found on the cable again after a restart**, which puts it on the
 * bus at a new path, measured on the bench Harmony 700; or a sentence saying why none is chosen. A remote that restarts
 * once more after its install is off the bus for a while, so it is looked for again. A pretend remote is as given.
 */
export async function syncFoundAgain(
  sync: RemoteReset['sync'],
  wait: (milliseconds: number) => Promise<void>,
): Promise<RemoteReset['sync'] | string> {

  const { remote } = sync;
  if (remote.kind !== 'attached') return sync;

  let found = foundAgain(remote.found, await listHarmony());

  for (let tries = 1; typeof found === 'string' && tries < FIND_AGAIN_TRIES; tries += 1) {
    await wait(FIND_AGAIN_AFTER);
    found = foundAgain(remote.found, await listHarmony());
  }

  if (typeof found === 'string') return found;

  return {
    ...sync,
    remote: {
      ...remote,
      found,
    },
  };

}

/**
 * **Reset a remote**: the configuration step's dry run first; then, on a commit, the firmware where one is given,
 * the saved delays cleared where asked, and the configuration written. A dry run runs each step given as its own dry
 * run and stops at the first that would not go through.
 *
 * Refusals of the firmware and configuration steps come as their own errors, `FirmwareInstallRefusal`, a rail's
 * `RailError`, and `syncDocument`'s two rejections, all before the step sends anything; a step that ends otherwise
 * than done is an outcome, `stopped`, with the steps after it not taken. **The saved delays step throws nothing**: its
 * refusal or failure is `stopped` too, so a firmware installed before it and the record a configuration step returns
 * reach the caller. With no firmware before it, the reset stops there and the configuration is not written; after a
 * firmware, the configuration is written all the same, since firmware is never left without one.
 */
export async function resetRemote(request: RemoteReset): Promise<RemoteResetResult> {

  const {
    document,
    firmware,
    savedDelays,
    line,
    commit = false,
    wait = (milliseconds: number) => new Promise<void>((done) => setTimeout(done, milliseconds)),
    stop,
  } = request;

  // The configuration step takes the reset's stop and no other, and only where the reset gives it one: a stop of its
  // own, which the type leaves out and a caller could still hand in, is taken off here, since a configuration step
  // stopped after the firmware went on would leave the firmware without the configuration written after it.
  const given: RemoteReset['sync'] & { readonly stop?: AbortSignal } = request.sync;
  const { stop: _itsOwnStop, ...configurationStep } = given;
  let sync: RemoteReset['sync'] = configurationStep;

  /** Whether a stop has been asked, read afresh each time, since it can be asked at any moment. */
  const asked = (): boolean => stop?.aborted === true;

  /** Tell the caller where the reset is; what its callback throws is dropped, `RemoteReset.onStep`. */
  const step = (at: RemoteResetStep): void => {
    try {
      request.onStep?.(at);
    } catch {
      // A caller's screen is never what stops a reset.
    }
  };

  /** The outcome of a stop honoured, with the steps taken before it and what the remote was left as. */
  const stoppedAsAsked = (
    taken: readonly RemoteResetStepName[],
    message: string,
    results: Pick<RemoteResetResult, 'firmware' | 'configuration' | 'savedDelays'>,
  ): RemoteResetResult => {

    line(`reset: stopped as asked, ${message}`);

    return {
      outcome: 'stopped as asked',
      taken,
      ...results,
      message,
    };

  };

  // An identity that tells no unit apart makes `sameUnit` throw; the steps' own doors refuse such a record by name, so
  // it is taken here for a remote that is not shown to be the same.
  const same = (one: FirmwareStep, other: SavedDelaysStep): boolean => {
    try {
      return sameRemote(one, other);
    } catch {
      return false;
    }
  };

  if (firmware !== undefined && savedDelays !== undefined && !same(firmware, savedDelays)) {
    throw new RangeError(`the firmware step names ${nameOf(firmware)} and the saved delays step ${nameOf(savedDelays)}`);
  }

  // The saved delays step through an adoption record states the build its record does, which a firmware install moves,
  // as it moves the configuration step's record below.
  let delaysStep = savedDelays;

  const journal = (name: string) => (text: string) => line(`${name}: ${text}`);

  step({ step: 'checking' });

  // Where a firmware is given, its own dry run first, which reads only: it says whether the remote is in safe mode,
  // where the configuration write cannot be asked.
  const firmwareRun = firmware === undefined ? undefined : await installFirmware({
    ...firmware,
    commit: false,
    line: journal('firmware'),
  });

  const inSafeMode = firmwareRun?.before.softwareType === SOFTWARE_TYPE_SAFE_MODE;

  // The configuration is checked, built and compared with the remote before anything changes it, so a firmware never
  // goes on that no configuration can follow.
  const readiness: Readiness = inSafeMode
    ? await readyInSafeMode(sync, document, journal('configuration'))
    : await syncDocument({
      ...sync,
      document,
      commit: false,
      journal: journal('configuration'),
    }).then((outcome): Readiness => CONFIGURATION_READY.includes(outcome.result)
      ? {
        ready: true,
        configuration: outcome,
      }
      : {
        ready: false,
        configuration: outcome,
        message: outcome.message ?? outcome.result,
      });

  if (!readiness.ready) {
    return {
      outcome: 'stopped',
      ...(readiness.configuration === undefined ? {} : { configuration: readiness.configuration }),
      ...(firmwareRun === undefined ? {} : { firmware: firmwareRun }),
      message: `the configuration would not be written, ${readiness.message}, so nothing was sent`,
    };
  }

  const ready = readiness.configuration;

  if (!commit) {

    // A remote in safe mode has its saved delays read once it runs the application, never here.
    if (inSafeMode && savedDelays !== undefined) {
      line('saved delays: the remote is in safe mode; the store is read once it runs the application again');
    }

    const delaysRun = savedDelays === undefined || inSafeMode ? undefined : await clearSavedDelays({
      ...savedDelays,
      commit: false,
      line: journal('saved delays'),
    });

    return {
      outcome: 'dry run',
      configuration: ready,
      ...(firmwareRun === undefined ? {} : { firmware: firmwareRun }),
      ...(delaysRun === undefined ? {} : { savedDelays: delaysRun }),
    };

  }

  // Every check made and nothing sent: a stop asked so far is honoured here, the remote as it was.
  if (asked()) {
    return stoppedAsAsked(
      [],
      'before anything was sent, so the remote is as it was',
      {
        configuration: ready,
        ...(firmwareRun === undefined ? {} : { firmware: firmwareRun }),
      },
    );
  }

  let installed: FirmwareInstallResult | undefined;

  if (firmware !== undefined) {

    // The firmware step takes the stop, honoured up to its first command that changes the remote; once it has sent
    // one, nothing of the reset takes a stop, since the configuration has to be written after it.
    try {
      installed = await installFirmware({
        ...firmware,
        commit: true,
        line: journal('firmware'),
        ...(stop === undefined ? {} : { stop }),
        onStep: (install) => step({
          step: 'firmware',
          install,
        }),
      });
    } catch (error) {

      if (!(error instanceof FirmwareInstallStopped)) throw error;

      return stoppedAsAsked(
        [],
        'before anything was sent, so the remote is as it was',
        {
          configuration: ready,
          ...(firmwareRun === undefined ? {} : { firmware: firmwareRun }),
        },
      );

    }

    // Back, and running the firmware it was given, or the configuration would go to firmware it was not meant for.
    const after = installed.after;
    if (installed.outcome !== 'installed' || after === undefined || after.softwareType !== 0
      || after.firmware !== installed.image.version) {
      return {
        outcome: 'stopped',
        firmware: installed,
        message: `the firmware was installed and the remote ${after === undefined ? 'did not come back'
          : `came back on ${after.firmware}, software type ${after.softwareType}`}, so no configuration was written `
          + 'after it; the remote needs one before it is used, by running the reset again',
      };
    }

    sync = syncOnFirmware(sync, after.firmware);

    if (delaysStep !== undefined && 'adopted' in delaysStep) {
      delaysStep = {
        ...delaysStep,
        adopted: {
          ...delaysStep.adopted,
          firmware: after.firmware,
        },
      };
    }

    // The restart moved the remote on the bus, so the one on the cable is found again before it is written.
    step({ step: 'finding-again' });

    const again = await syncFoundAgain(sync, wait);

    if (typeof again === 'string') {
      return {
        outcome: 'stopped',
        firmware: installed,
        message: `the firmware was installed and ${again}, so no configuration was written after it; the remote `
          + 'needs one before it is used, by running the reset again',
      };
    }

    sync = again;

  }

  // The saved delays cleared before the configuration is written, so the write's own restart starts the remote on an
  // empty store: the remote reads the store into the delays it runs on only when it starts.
  let cleared: SavedDelaysCleared | undefined;
  let notCleared: string | undefined;

  if (delaysStep !== undefined) {

    step({ step: 'saved-delays' });

    // The step throws nothing out of the reset: after a firmware the configuration still has to be written, and
    // without one the outcome says what the remote was left as. After the install's restart the store is opened once
    // the remote answers again; with no firmware nothing restarted it.
    try {
      cleared = await clearSavedDelays({
        ...delaysStep,
        ...(installed === undefined ? {} : { open: openOnceBack(delaysStep.open, wait) }),
        commit: true,
        line: journal('saved delays'),
      });
    } catch (error) {
      notCleared = error instanceof Error ? error.message : String(error);
    }

  }

  // With no firmware before it, a clear that did not finish stops the reset: a configuration written now would restart
  // the remote on whatever the store still holds, and the remote runs on the one it had, which is safe.
  if (notCleared !== undefined && installed === undefined) {
    return {
      outcome: 'stopped',
      configuration: ready,
      message: `the saved delays were not cleared, ${notCleared}, so the configuration was not written and the remote `
        + 'keeps the one it had',
    };
  }

  // A stop from here on is honoured only with no firmware before it: the steps it finds taken, and what it leaves.
  const delaysTaken: RemoteResetStepName[] = cleared?.outcome === 'cleared' ? ['saved delays'] : [];

  const stoppedBeforeConfiguration = cleared?.outcome === 'cleared'
    ? 'after the saved delays were cleared and before the configuration was written, so the remote keeps the '
      + 'configuration it had, its saved delays cleared; running the reset again writes the new one'
    : 'before the configuration was written, so the remote is as it was';

  // Between two whole steps, where no firmware went on before them: the store cleared, the configuration not begun.
  if (delaysStep !== undefined && installed === undefined && asked()) {
    return stoppedAsAsked(
      delaysTaken,
      stoppedBeforeConfiguration,
      {
        configuration: ready,
        ...(cleared === undefined ? {} : { savedDelays: cleared }),
      },
    );
  }

  // The configuration step takes the stop only where no firmware went on before it; its events go to its
  // own `onEvent` as always and to the reset's `onStep` beside it, one event each, never a second account of them.
  const written = await syncDocument({
    ...sync,
    document,
    commit: true,
    journal: journal('configuration'),
    ...(installed !== undefined || stop === undefined ? {} : { stop }),
    onEvent: (event) => {
      step({
        step: 'configuration',
        event,
      });
      sync.onEvent(event);
    },
  });

  // A sync stopped as asked has sent nothing, and it could take the stop only with no firmware before it.
  if (written.result === 'stopped' && installed === undefined) {
    return stoppedAsAsked(
      delaysTaken,
      stoppedBeforeConfiguration,
      {
        configuration: written,
        ...(cleared === undefined ? {} : { savedDelays: cleared }),
      },
    );
  }

  // Only after a firmware does a clear that did not finish reach here, the configuration written after it all the same.
  const delaysLeft = notCleared === undefined ? ''
    : `; the saved delays were not cleared, ${notCleared}, and running the reset again clears them`;

  if (!CONFIGURATION_DONE.includes(written.result)) {
    return {
      outcome: 'stopped',
      configuration: written,
      ...(installed === undefined ? {} : { firmware: installed }),
      ...(cleared === undefined ? {} : { savedDelays: cleared }),
      message: `the configuration was not written, ${written.message ?? written.result}`
        + (installed === undefined ? '' : ', after the firmware was installed; the remote needs one before it is used, '
          + 'by running the reset again')
        + delaysLeft,
    };
  }

  if (notCleared !== undefined) {
    return {
      outcome: 'stopped',
      configuration: written,
      ...(installed === undefined ? {} : { firmware: installed }),
      message: `the firmware was installed and the configuration written${delaysLeft}`,
    };
  }

  // A configuration the remote already held is not written, so nothing restarted it after the clear, and it uses the
  // delays it saved until it next starts. The write path's restart alone is a bench control and is not sent here.
  const notRestarted = written.result === 'nothing-to-write' && cleared?.outcome === 'cleared';

  return {
    outcome: 'reset',
    configuration: written,
    ...(installed === undefined ? {} : { firmware: installed }),
    ...(cleared === undefined ? {} : { savedDelays: cleared }),
    ...(notRestarted ? { message: NOT_RESTARTED } : {}),
  };

}
