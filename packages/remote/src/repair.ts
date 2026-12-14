/**
 * **Repairing a remote through its adoption record**: the copy of firmware the remote keeps put back by its own safe
 * mode, and its configuration kept where that copy is the version the record says the remote ran, or the person's
 * document written after it otherwise. The repair an application offers a person whose remote is stuck in safe mode,
 * on `@freeharmony-sdk/remote/write`.
 *
 * **Why the record decides.** Firmware is permitted only with a configuration written after it, since the
 * configuration the remote holds may not suit another firmware. A repair narrows that: where the copy
 * put back is the version the configuration ran on, the configuration suits it and is kept. **Which version a
 * configuration was made for cannot be read off a remote**, and a remote whose application is broken runs only its
 * safe mode, so the adoption record, which states the build the remote ran when it was adopted or last written, is
 * the only witness. A remote with no record cannot be repaired here: the caller resets it instead, `resetRemote`.
 *
 * **What a repair is**, in order:
 *
 * 1. **The copy's version read**, by the firmware step's own dry run, `installFirmware` with no file, which reads only:
 *    it refuses a remote that runs its application, which has nothing to repair, and a copy that does not verify,
 *    before anything is sent.
 * 2. **Where the copy is the record's version**: the remote held to its record, `holdsWhatItsRecordSays`, which reads
 *    only and is answered in safe mode; then the copy put back; then the remote, found again after its restart, held
 *    to its record once more, which is what shows the configuration was kept. Nothing is written and the saved delays
 *    are left as they were, since they belong to the configuration that stays.
 * 3. **Where it is another version**: a reset, `resetRemote`, with the copy as its firmware and the person's document
 *    as its configuration, so the document is checked and built before the copy goes on and written after it.
 *
 * **What is the caller's** is as for the reset: each step is handed in as its own request without its `commit` and its
 * journal, so the switches, the unit lists and the rails are exactly those of the step alone.
 *
 * **A stop and the steps for a screen**, as the reset offers them: `onStep` is told where the repair is, the firmware
 * step's and the reset's own steps passed through, and `stop` is honoured only before anything is sent,
 * `RemoteRepair.stop` says where.
 *
 * **Which remotes**: where the firmware step reaches: the bench's Harmony 600, 650, 665 and 700 and the spare Harmony
 * One, `FIRMWARE_INSTALL_UNITS`, and a person's own remote of a model and build `ADOPTED_FIRMWARE_MODELS` names,
 * through its adoption record, `AdoptedFirmwareInstall`. **A model that keeps no copy to put back**, or one whose copy
 * does not verify, is refused by the firmware step's dry run before anything is sent; that remote is reset with a
 * firmware file instead, `resetRemote`, which writes a configuration after it.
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
  heldToRecord,
  resetRemote,
  syncFoundAgain,
  type RemoteReset,
  type RemoteResetResult,
  type RemoteResetStep,
} from './reset.ts';

/** What a repair is asked to do, and with what. */
export interface RemoteRepair {
  /**
   * The configuration step, through the remote's adoption record: `syncDocument`'s request without the document,
   * `commit` and `journal`. Its keeper's record is what says which version the remote ran.
   */
  readonly sync: RemoteReset['sync'];
  /**
   * The firmware step: `installFirmware`'s request without a file, `commit`, `line`, `stop` and `onStep`, so the copy
   * kept is put back; the repair supplies the four. A bench unit's by its label, or a person's own remote's through its
   * adoption record, `AdoptedFirmwareInstall`, the record the configuration step goes through.
   */
  readonly firmware:
    | Omit<FirmwareInstall, 'firmwareFile' | 'commit' | 'line' | 'stop' | 'onStep'>
    | Omit<AdoptedFirmwareInstall, 'firmwareFile' | 'commit' | 'line' | 'stop' | 'onStep'>;
  /**
   * The document written where the copy is another version than the record's: the person's own, or the model's empty
   * one. Kept until the repair ends, for the reason `RemoteReset.document` gives.
   */
  readonly document: RemoteReset['document'];
  /** The saved delays step, taken only where the document is written: as `RemoteReset.savedDelays`. */
  readonly savedDelays?: RemoteReset['savedDelays'];
  /** The journal: every line of every step, in order, each with its step's name in front. */
  readonly line: (text: string) => void;
  /** Send what changes the remote. Absent or false, the repair reads and says what it would send. */
  readonly commit?: boolean;
  /** How a wait is made, for a test that runs without the clock; `setTimeout` when absent. */
  readonly wait?: (milliseconds: number) => Promise<void>;
  /**
   * Where the repair is, for a caller that shows it, `RemoteRepairStep`. **Never the account**, which is `line`'s and
   * is required, and **never able to stop a repair**: whatever this throws is dropped.
   */
  readonly onStep?: (step: RemoteRepairStep) => void;
  /**
   * Ask the repair to stop. Honoured on a commit **only before anything is sent**, ending the repair `stopped as
   * asked`:
   *
   * * where the configuration is kept: once the remote is held to its record, and inside the firmware step up to the
   *   status byte and the restart, `FirmwareInstall.stop`. After those the remote installs by itself, and the rest of
   *   the repair only reads, so there is nothing left a stop could spare;
   * * where the document is written: as the reset honours it with a firmware given, `RemoteReset.stop`, up to the
   *   copy's first command, `taken` on the reset's result empty. Never after the copy is put back, before the saved
   *   delays and the document written after it, since firmware is put on only with a configuration written after it.
   *
   * @privateRemarks
   * Firmware goes on only with a configuration written after it.
   */
  readonly stop?: AbortSignal;
}

/**
 * **Where a repair is**, for a caller that shows it, `RemoteRepair.onStep`:
 *
 * * `checking`: the copy's version read by the firmware step's dry run, and where the configuration is kept the remote
 *   held to its record, all before anything is sent.
 * * `firmware`: a step of the copy put back, as `installFirmware` reports it, where the configuration is kept.
 * * `finding-again`: the remote looked for on the cable after the restart, which moved it on the bus.
 * * `checking-record`: the remote held to its record again after the copy is back, which shows the configuration kept.
 * * `reset`: a step of the reset, as `resetRemote` reports it, where the copy is another version than the record's and
 *   the document is written after it.
 */
export type RemoteRepairStep =
  | { readonly step: 'checking' }
  | { readonly step: 'firmware'; readonly install: FirmwareInstallStep }
  | { readonly step: 'finding-again' }
  | { readonly step: 'checking-record' }
  | { readonly step: 'reset'; readonly reset: RemoteResetStep };

/** What a repair did. */
export interface RemoteRepairResult {
  /**
   * `dry run`, nothing sent; `repaired`, the copy put back and the configuration kept or written; `stopped`, a step
   * ended otherwise, `message` saying which and what the remote was left as; `stopped as asked`, a stop asked through
   * `RemoteRepair.stop` was honoured, `message` saying what the remote was left as. **`stopped` is never a stop that
   * was asked for**, as on the reset.
   */
  readonly outcome: 'dry run' | 'repaired' | 'stopped' | 'stopped as asked';
  /** The version of the copy the remote keeps, which a repair puts back. */
  readonly copy: string;
  /** The version the record says the remote ran. */
  readonly recordFirmware: string;
  /** Whether the configuration is kept, the copy being the record's version; false where the document is written. */
  readonly configurationKept: boolean;
  /** The firmware step's result where the configuration is kept: the dry run's, or the put back's on a commit. */
  readonly firmware?: FirmwareInstallResult;
  /** The reset's result where the document is written. */
  readonly reset?: RemoteResetResult;
  /**
   * Where it stopped and what the remote was left as, in a sentence for a person, on `stopped` and `stopped as asked`;
   * and the reset's message where the document was written and the reset gave one, `RemoteResetResult.message`.
   */
  readonly message?: string;
}

/**
 * **Repair a remote through its adoption record**: the copy it keeps put back, its configuration kept where the copy
 * is the version its record states and the document written otherwise. Refused with `RangeError` where the
 * configuration step does not go through an adoption record, and with the firmware step's `FirmwareInstallRefusal`
 * where the remote runs its application or its copy does not verify, both before anything is sent.
 */
export async function repairRemote(request: RemoteRepair): Promise<RemoteRepairResult> {

  const {
    sync,
    firmware,
    document,
    savedDelays,
    line,
    commit = false,
    wait = (milliseconds: number) => new Promise<void>((done) => setTimeout(done, milliseconds)),
    stop,
  } = request;

  const { remote } = sync;

  /** Tell the caller where the repair is; what its callback throws is dropped, `RemoteRepair.onStep`. */
  const step = (at: RemoteRepairStep): void => {
    try {
      request.onStep?.(at);
    } catch {
      // A caller's screen is never what stops a repair.
    }
  };

  if (remote.kind === 'pretend' || remote.keeper.kind !== 'adopted') {
    throw new RangeError('a repair goes through the remote\'s adoption record, which alone says which firmware its '
      + 'configuration ran on; a remote without one is reset instead');
  }

  const recordFirmware = remote.keeper.record.firmware;
  const journal = (name: string) => (text: string) => line(`${name}: ${text}`);

  step({ step: 'checking' });

  // The copy's version, read by the firmware step's own dry run, which reads only and refuses a remote with nothing to
  // repair and a copy that cannot be put back.
  const looked = await installFirmware({
    ...firmware,
    commit: false,
    line: journal('firmware'),
  });

  const copy = looked.image.version;

  if (copy !== recordFirmware) {

    line(`repair: the copy the remote keeps is ${copy} and its record says it ran ${recordFirmware}, so the `
      + 'document is written after the copy is put back');

    // The reset takes the stop and honours it where `RemoteReset.stop` says, and its steps reach the caller as the
    // repair's.
    const reset = await resetRemote({
      document,
      sync,
      firmware,
      ...(savedDelays === undefined ? {} : { savedDelays }),
      line,
      commit,
      wait,
      ...(stop === undefined ? {} : { stop }),
      onStep: (at) => step({
        step: 'reset',
        reset: at,
      }),
    });

    return {
      outcome: reset.outcome === 'reset' ? 'repaired' : reset.outcome,
      copy,
      recordFirmware,
      configurationKept: false,
      reset,
      ...(reset.message === undefined ? {} : { message: reset.message }),
    };

  }

  line(`repair: the copy the remote keeps is ${copy}, the version its record says it ran, so its configuration is kept`);

  const before = await heldToRecord(sync, journal('configuration'));

  if (!before.goesOn) {
    return {
      outcome: 'stopped',
      copy,
      recordFirmware,
      configurationKept: true,
      firmware: looked,
      message: `the remote does not hold what its record says, ${before.message}, so nothing was sent`,
    };
  }

  if (!commit) {
    return {
      outcome: 'dry run',
      copy,
      recordFirmware,
      configurationKept: true,
      firmware: looked,
    };
  }

  /** The outcome of a stop honoured, which here is always before anything was sent. */
  const stoppedAsAsked = (): RemoteRepairResult => {

    const message = 'before anything was sent, so the remote is as it was';

    line(`repair: stopped as asked, ${message}`);

    return {
      outcome: 'stopped as asked',
      copy,
      recordFirmware,
      configurationKept: true,
      firmware: looked,
      message,
    };

  };

  // Every check made and nothing sent: a stop asked so far is honoured here.
  if (stop?.aborted === true) return stoppedAsAsked();

  // The firmware step takes the stop, honoured up to the status byte and the restart, the one command it sends here.
  let installed: FirmwareInstallResult;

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
    if (error instanceof FirmwareInstallStopped) return stoppedAsAsked();
    throw error;
  }

  const after = installed.after;

  if (installed.outcome !== 'installed' || after === undefined || after.softwareType !== 0) {
    return {
      outcome: 'stopped',
      copy,
      recordFirmware,
      configurationKept: true,
      firmware: installed,
      message: `the copy was put back and the remote ${after === undefined ? 'did not come back'
        : `came back on ${after.firmware}, software type ${after.softwareType}`}; its configuration was not touched`,
    };
  }

  // The restart moved the remote on the bus, so it is found again and held to its record once more: the configuration
  // kept is what the record says, which is what shows the repair left it.
  step({ step: 'finding-again' });

  const again = await syncFoundAgain(sync, wait);

  if (typeof again === 'string') {
    return {
      outcome: 'stopped',
      copy,
      recordFirmware,
      configurationKept: true,
      firmware: installed,
      message: `the copy was put back and ${again}, so whether the configuration was kept was not read`,
    };
  }

  step({ step: 'checking-record' });

  // Held strictly: a remote that differs from its record was not shown to keep its configuration, whatever the
  // caller chose for a write.
  const held = await heldToRecord(
    {
      ...again,
      whenTheRemoteDiffers: 'stop',
    },
    journal('configuration'),
  );

  if (!held.goesOn) {
    return {
      outcome: 'stopped',
      copy,
      recordFirmware,
      configurationKept: true,
      firmware: installed,
      message: `the copy was put back and the remote does not hold what its record says, ${held.message}`,
    };
  }

  return {
    outcome: 'repaired',
    copy,
    recordFirmware,
    configurationKept: true,
    firmware: installed,
  };

}
