/**
 * **Repairing a remote through its adoption record**: the copy of firmware the remote keeps put back by its own safe
 * mode, and its configuration kept where that copy is the version the record says the remote ran, or the person's
 * document written after it otherwise. The repair an application offers a person whose remote is stuck in safe mode,
 * on `@freeharmony-sdk/remote/write`.
 *
 * **Why the record decides.** Decision 18 permits firmware only with a configuration written after it, since the
 * configuration the remote holds may not suit another firmware. Decision 62 narrows that for a repair: where the copy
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
 * **Which remotes**: where the firmware step reaches, the bench's Harmony 600, 650, 665 and 700 and the spare Harmony
 * One, `FIRMWARE_INSTALL_UNITS`. A user's own remote waits on a bench run of this path, decision 62.
 *
 * @privateRemarks
 * R71; decisions 18 and 62.
 */
import {
  installFirmware,
  type FirmwareInstall,
  type FirmwareInstallResult,
} from './firmwareinstall.ts';
import {
  heldToRecord,
  resetRemote,
  syncFoundAgain,
  type RemoteReset,
  type RemoteResetResult,
} from './reset.ts';

/** What a repair is asked to do, and with what. */
export interface RemoteRepair {
  /**
   * The configuration step, through the remote's adoption record: `syncDocument`'s request without the document,
   * `commit` and `journal`. Its keeper's record is what says which version the remote ran.
   */
  readonly sync: RemoteReset['sync'];
  /** The firmware step: `installFirmware`'s request without a file, `commit` and `line`, so the copy kept is put back. */
  readonly firmware: Omit<FirmwareInstall, 'firmwareFile' | 'commit' | 'line'>;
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
}

/** What a repair did. */
export interface RemoteRepairResult {
  /**
   * `dry run`, nothing sent; `repaired`, the copy put back and the configuration kept or written; `stopped`, a step
   * ended otherwise, `message` saying which and what the remote was left as.
   */
  readonly outcome: 'dry run' | 'repaired' | 'stopped';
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
  /** Where it stopped and what the remote was left as, in a sentence for a person; absent unless `stopped`. */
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
  } = request;

  const { remote } = sync;

  if (remote.kind === 'pretend' || remote.keeper.kind !== 'adopted') {
    throw new RangeError('a repair goes through the remote\'s adoption record, which alone says which firmware its '
      + 'configuration ran on; a remote without one is reset instead');
  }

  const recordFirmware = remote.keeper.record.firmware;
  const journal = (step: string) => (text: string) => line(`${step}: ${text}`);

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

    const reset = await resetRemote({
      document,
      sync,
      firmware,
      ...(savedDelays === undefined ? {} : { savedDelays }),
      line,
      commit,
      wait,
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

  const installed = await installFirmware({
    ...firmware,
    commit: true,
    line: journal('firmware'),
  });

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
