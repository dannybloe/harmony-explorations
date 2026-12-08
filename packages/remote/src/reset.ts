/**
 * **Resetting a remote**: firmware first where the caller asks for it, then a configuration written, then every delay
 * the remote saved for itself cleared, in that order and never with firmware left on without a configuration after it.
 * The reset an application offers a person whose remote should start over, on `@freeharmony-sdk/remote/write`.
 *
 * **What a reset is.** Three steps, each a write path of its own that this function only puts in order:
 *
 * 1. **The firmware**, `installFirmware`, where the caller gives one: the firmware the libraries support on the model,
 *    installed by the remote's own safe mode from a firmware file. Whether to take this step is the caller's, from the
 *    remote's firmware state, `firmwareState`, and the person's say; a remote that already runs the supported firmware
 *    needs none.
 * 2. **The configuration**, `syncDocument`: the model's empty document, `recipe.create(model)`, for a reset to nothing,
 *    or the person's own document, read in before, for a reset that keeps their setup.
 * 3. **The saved delays**, `clearSavedDelays`, on a model that saves them, the Harmony 600, 650, 665 and 700: a delay
 *    the remote saved for itself overrides the configuration's at every start, so a reset that leaves one behind does
 *    not start over.
 *
 * **Why the order, and what this adds to the three.** Decision 18 permits firmware only with a configuration written
 * after it, since the configuration the remote holds may not suit the new firmware. So before anything that changes
 * the remote is sent, the configuration step is run as a dry run, which checks and builds the document and compares
 * the remote with what its record says: a document that does not build, or a remote that is not what its record says,
 * stops the reset before the firmware goes on. And a firmware install that leaves the remote anywhere but running the
 * new firmware stops it too, since a configuration written then would not be written to the firmware it was meant
 * for. The saved delays are cleared last, once the configuration is written, so a remote left part way still runs.
 *
 * **A remote in safe mode.** Where a firmware is given, the remote's mode is read first, by the firmware step's own
 * dry run, which reads only. A remote in safe mode cannot be asked whether the configuration would be written, since
 * the configuration write refuses a remote in safe mode even in a dry run: its cache drop and restart are not read
 * there. And it is the one way in for an install on a build whose own install request is not read, the Harmony 650 on
 * 0.4 among them, so a reset that refused it could never install there. So the check before the install is made of
 * the two parts that do not need the write: **the remote holds what its record says**, `holdsWhatItsRecordSays`,
 * which reads only and is answered in safe mode, and **the document builds**, the sync's dry run against a pretend
 * remote of the model with the same sources, so the same bytes. Which unit it is, is the firmware step's identity
 * check and the record check's both. A remote in safe mode is reset through its adoption record only, since that is
 * what says what it holds while it cannot be asked by the write; and its saved delays are read once it runs the
 * application again, after the configuration, never in safe mode.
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
 * **Which remotes**: all three steps on the Harmony 600, 650, 665 and 700, the firmware and the configuration on the
 * Harmony One, which saves nothing outside its configuration, each run on a bench unit; a person's own remote through
 * its adoption record, decision 62. On a model whose firmware step is not reached, the Harmony 300 and 350 today, a
 * reset is the configuration step alone, which `syncDocument` writes to them through their record.
 *
 * @privateRemarks
 * R70 and R71, decision 18.
 */
import {
  installFirmware,
  type FirmwareInstall,
  type FirmwareInstallResult,
} from './firmwareinstall.ts';
import {
  clearSavedDelays,
  type DelaysClearer,
  type SavedDelaysClear,
  type SavedDelaysCleared,
} from './cleardelays.ts';
import {
  syncDocument,
  type SyncOutcome,
  type SyncRequest,
} from './sync.ts';
import { holdsWhatItsRecordSays, type RecordHeld } from './recordheld.ts';
import { pretendRemote } from './syncpretend.ts';
import type { AdoptionRecord } from './adoption.ts';
import type { Recipe } from '@freeharmony-sdk/config/node';
import { listHarmony, type FoundRemote } from '@freeharmony-sdk/usb';
import { SOFTWARE_TYPE_SAFE_MODE } from '@freeharmony-sdk/usb/protocol';

/** What a reset is asked to do, and with what. */
export interface RemoteReset {
  /**
   * The document the remote is left with: the model's empty one, `recipe.create(model)`, or the person's own. **Keep
   * it until the reset ends**: a reset that stops part way through its write is run again with the same document,
   * since an empty one made again takes a new id, which is built into the configuration, and builds other bytes than
   * the write that stopped, whose blocks the rerun then cannot recognise.
   */
  readonly document: Recipe;
  /** The configuration step: `syncDocument`'s request without the document, `commit` and `journal`. */
  readonly sync: Omit<SyncRequest, 'document' | 'commit' | 'journal'>;
  /** The firmware step, where one is taken: `installFirmware`'s request without `commit` and `line`. */
  readonly firmware?: Omit<FirmwareInstall, 'commit' | 'line'>;
  /** The saved delays step, on a model that saves them: `clearSavedDelays`'s request without `commit` and `line`. */
  readonly savedDelays?: Omit<SavedDelaysClear, 'commit' | 'line'>;
  /** The journal: every line of every step, in order, each with its step's name in front. */
  readonly line: (text: string) => void;
  /** Send what changes the remote. Absent or false, every step runs as a dry run and says what it would send. */
  readonly commit?: boolean;
  /** How a wait is made, for a test that runs without the clock; `setTimeout` when absent. */
  readonly wait?: (milliseconds: number) => Promise<void>;
}

/** What a reset did. */
export interface RemoteResetResult {
  /**
   * `dry run`, every step a dry run and nothing sent; `reset`, every step given was taken; `stopped`, a step ended
   * otherwise and the steps after it were not taken, `message` saying which and what the remote was left as.
   */
  readonly outcome: 'dry run' | 'reset' | 'stopped';
  /** The firmware step's result, where it was taken. */
  readonly firmware?: FirmwareInstallResult;
  /**
   * The configuration step's outcome: on a commit the write's, or the dry run's where the reset stopped before the
   * firmware. Its `record`, where there is one, is the one to keep.
   */
  readonly configuration?: SyncOutcome;
  /** The saved delays step's result, where it was taken. */
  readonly savedDelays?: SavedDelaysCleared;
  /** Where it stopped and what the remote was left as, in a sentence for a person; absent unless `stopped`. */
  readonly message?: string;
}

/** The outcomes of a configuration step that leave the reset free to go on: written, or already there. */
const CONFIGURATION_DONE: readonly SyncOutcome['result'][] = ['written', 'nothing-to-write'];

/** The outcomes of a configuration step's dry run that say a commit would go through. */
const CONFIGURATION_READY: readonly SyncOutcome['result'][] = ['dry-run', 'nothing-to-write'];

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
 * How long the remote is given after the configuration's restart before the saved delays step opens it, how many
 * times it is tried, and the pause between two tries.
 */
const BACK_AFTER = 5000;
const BACK_TRIES = 15;
const NEXT_TRY_AFTER = 2000;

/**
 * **The saved delays step's opener, once the remote is back from the configuration's restart**: a remote opened while
 * it leaves the bus answers nothing, measured on the bench Harmony 700, where the step's first read timed out. So the
 * first opening waits, and a remote that is opened and does not answer its version is closed and tried again.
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
 * the configuration written, and the saved delays cleared where asked. A dry run runs each step given as its own dry
 * run and stops at the first that would not go through.
 *
 * Refusals of the steps before the configuration is written come as their own errors, `FirmwareInstallRefusal`, a
 * rail's `RailError`, and `syncDocument`'s two rejections, all before the step sends anything; a step that ends
 * otherwise than done is an outcome, `stopped`, with the steps after it not taken. **Once the configuration is
 * written nothing is thrown**: the saved delays step's refusal or failure is `stopped` too, so the configuration's
 * outcome and the record in it reach the caller, who keeps the record as the one the remote now holds.
 */
export async function resetRemote(request: RemoteReset): Promise<RemoteResetResult> {

  const {
    document,
    firmware,
    savedDelays,
    line,
    commit = false,
    wait = (milliseconds: number) => new Promise<void>((done) => setTimeout(done, milliseconds)),
  } = request;

  let { sync } = request;

  if (firmware !== undefined && savedDelays !== undefined && firmware.unit !== savedDelays.unit) {
    throw new RangeError(`the firmware step names ${firmware.unit} and the saved delays step ${savedDelays.unit}`);
  }

  const journal = (step: string) => (text: string) => line(`${step}: ${text}`);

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

  let installed: FirmwareInstallResult | undefined;

  if (firmware !== undefined) {

    installed = await installFirmware({
      ...firmware,
      commit: true,
      line: journal('firmware'),
    });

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

    // The restart moved the remote on the bus, so the one on the cable is found again before it is written.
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

  const written = await syncDocument({
    ...sync,
    document,
    commit: true,
    journal: journal('configuration'),
  });

  if (!CONFIGURATION_DONE.includes(written.result)) {
    return {
      outcome: 'stopped',
      configuration: written,
      ...(installed === undefined ? {} : { firmware: installed }),
      message: `the configuration was not written, ${written.message ?? written.result}`
        + (installed === undefined ? '' : ', after the firmware was installed; the remote needs one before it is used, '
          + 'by running the reset again'),
    };
  }

  // A configuration written ends with the remote's restart, so the store is opened once the remote is back.
  let cleared: SavedDelaysCleared | undefined;

  // Past the configuration nothing is thrown: a caller that lost the configuration's outcome would lose its record,
  // which says what the remote now holds. So the step's refusal or failure is an outcome, the record kept with it.
  try {
    cleared = savedDelays === undefined ? undefined : await clearSavedDelays({
      ...savedDelays,
      ...(written.result === 'written' ? { open: openOnceBack(savedDelays.open, wait) } : {}),
      commit: true,
      line: journal('saved delays'),
    });
  } catch (error) {
    return {
      outcome: 'stopped',
      configuration: written,
      ...(installed === undefined ? {} : { firmware: installed }),
      message: `the configuration was written and the saved delays were not cleared, `
        + `${error instanceof Error ? error.message : String(error)}; running the reset again clears them`,
    };
  }

  return {
    outcome: 'reset',
    configuration: written,
    ...(installed === undefined ? {} : { firmware: installed }),
    ...(cleared === undefined ? {} : { savedDelays: cleared }),
  };

}
