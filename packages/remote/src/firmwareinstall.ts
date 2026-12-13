/**
 * **Installing Logitech's own firmware on a Harmony 600, 650, 665, 700 or One**, from a firmware file, and **bringing
 * one back that is stuck in safe mode** from the image it holds staged. The one firmware path an application
 * calls, on `@freeharmony-sdk/remote/write`.
 *
 * **The firmware file is ours**, `firmwarefile.ts`: a zip holding one image and its description, as a dump of a
 * remote's firmware is kept. Only the image is trusted, and it is installed only when it is the firmware the libraries
 * support on the remote's model, `isSupportedFirmware`, judged by its fingerprint, one version per model. Logitech's
 * packages and update service play no part.
 *
 * **An install is never the whole job.** Firmware is permitted only with a configuration written after it,
 * since the one the remote holds may not suit the new image: the person's own document read in before, or the
 * reset's empty one. This function installs the image and reports the version the remote comes back on; the write
 * after it is the caller's.
 *
 * **How a remote of this platform installs firmware**, `reference/architectures/harmony-600-650-700/firmware.md`:
 * the application image is written into external flash from `0x000000`, the staging region, the update status byte
 * is set to 2 and the remote restarts; its safe mode image then erases the application in the processor's own flash,
 * copies the staged one in, sets the byte back to 0 and runs the application only if its checksum holds. So this
 * writes nothing into the processor: the remote does that itself, from what is staged. That is exactly what is
 * permitted, with an image Logitech built and nobody modified.
 *
 * **The Harmony One installs the same way from another place**,
 * `reference/architectures/harmony-one/firmware.md`, "Installing an application": its staged copy is the stored copy
 * at external `0x3D0000`, 128 KiB, which its safe mode copies whole over the application at external `0x020000` when
 * it starts with the status byte at 2. **That copy checks nothing**, so the image is checked before the first erase
 * and the copy written is read back and compared before the byte is set, both by the library's halves; the byte is
 * only ever set to 0 or 2, and at 6 the same safe mode erases the application, which the RAM write's rail keeps out of
 * reach. The stored copy is what the remote holds as it comes, the application it runs, so a recovery on a One brings
 * back that.
 *
 * **What this adds to the library's two halves, and what it does not.** The halves are `HarmonyRemote.stageFirmware`
 * and `HarmonyRemote.requestFirmwareReinstall`, each behind its rail, `assertStagingAllowed` and
 * `assertReinstallAllowed`, which read the unit, the mode, the build and the image off the remote and need
 * `HARMONY_ENABLE_WRITES=1` with `HARMONY_FIRMWARE_STAGE=1` and `HARMONY_FIRMWARE_REINSTALL=1`. Nothing here asserts
 * less or reaches past them. What is added is what the bench's script did around them and an application should
 * not have to rebuild:
 *
 * * **the file read and judged before anything is opened**: its image checked whole by its own checksum, within what
 *   the safe mode image copies; and once the remote has said what it is, held to the firmware the libraries support
 *   on the model its skin names, by fingerprint;
 * * **the staging region read twice, identical, and handed to the caller before anything is erased**, `keepBackup`,
 *   awaited, so the way back exists before the erase that needs it; the bench script took a lab file for that and
 *   compared it, which an application has no lab to supply;
 * * **the restart waited out and the remote read again**, by opening it anew through the caller's `open`, so the
 *   result says which firmware the remote runs afterwards and in which mode;
 * * a dry run unless `commit` is given, which opens and reads the remote and says what would be sent, and a journal,
 *   `line`, which is required, as the configuration write's is;
 * * **a stop and the steps for a screen**, as the configuration write offers them: `stop`, honoured only before the
 *   first command that changes the remote, and `onStep`, told where the install is and never able to stop it.
 *
 * **Only the application region is written.** Logitech's client also writes a package's third region, the embedded
 * configuration with the remote's status screens, at `0x020000`, before the application; the rails keep that address
 * out of reach and a firmware file carries no such region, so it stays as the remote holds it. Whether a Harmony 650
 * taken from 0.2 to 0.4 needs the 0.4 package's is not checked.
 *
 * **Which remotes**: two doors, as the configuration write has. A unit of `FIRMWARE_INSTALL_UNITS`, the bench's
 * Harmony 600, 650, 665 and 700 and the spare Harmony One, by its record's name and the identity block the record
 * holds, which the rails compare with the remote's own; or a person's own remote through its adoption record,
 * `AdoptedFirmwareInstall`, of a model and a build `ADOPTED_FIRMWARE_MODELS` names, the identity the record holds
 * compared in the same way. An adoption of one of these models reads the whole configuration region twice, so the
 * record a person's remote comes with holds a whole backup by the way it was taken. A remote that was never adopted,
 * the one in safe mode among them, has no door here.
 */
import { INSTALL_COPY_LIMIT, STAGING_REGION, assertUnitIsPermitted } from '@freeharmony-sdk/usb/rails';
import { checkFirmwareImage, type StagingProgress } from '@freeharmony-sdk/usb/internal';
import { readFlashWindow } from '@freeharmony-sdk/usb/readwindow';
import {
  SOFTWARE_TYPE_SAFE_MODE,
  architectureFromVersion,
  readVersion,
  softwareTypeFromVersion,
  type VersionReading,
} from '@freeharmony-sdk/usb/protocol';

import { identifiesAUnit } from '@freeharmony-sdk/usb';

import { remoteModel } from './attached.ts';
import { readFirmware } from './firmware.ts';
import {
  isSupportedFirmware,
  supportedFirmwareOf,
  unpackFirmware,
  type UnpackedFirmware,
} from './firmwarefile.ts';
import type { AdoptedUnit } from './writeconfig.ts';

/**
 * **The units an install may be pointed at**, by their records' names, a Harmony 600, 650, 665 and 700 and a Harmony
 * One. The rails compare the remote's identity block with the record for the label, so this list is what keeps
 * a label for any other unit out. The Harmony 665 is on it as the platform's fourth model, its 0.5 build's status byte
 * read; it holds nothing staged to be brought back from, which the install reads off it and says.
 *
 * @privateRemarks
 * The bench's units of the 600's platform, each permitted, and the spare Harmony One, tried first on it.
 */
export const FIRMWARE_INSTALL_UNITS = ['h600', 'h650', 'h665', 'h700', 'one_spare'] as const;

export type FirmwareInstallUnitLabel = (typeof FIRMWARE_INSTALL_UNITS)[number];

/**
 * **The models and builds firmware is put on through a person's own adoption record**, the second door beside
 * `FIRMWARE_INSTALL_UNITS`: `AdoptedFirmwareInstall`, and through it a repair and a reset. Each model with the builds
 * its record may state, the build the remote ran when it was adopted or last written, each one a bench unit's record
 * stated when a run of an install, a repair or a reset through this function passed on it. A record of any other model
 * or build is refused before anything is opened; on the cable the rails judge the build the remote reports, as they do
 * for a bench unit.
 *
 * @privateRemarks
 * Read off the bench runs' journals and the records they replaced: the spare Harmony One on 3.4, installed, repaired
 * and reset; the Harmony 600 on 0.2, installed from safe mode, repaired and reset; the Harmony 650 on 0.2, installed to
 * 0.4 from safe mode and brought back from its staged copy, and on 0.4 reset; the Harmony 665 on 0.5, installed,
 * repaired and reset; the Harmony 700 on 2.5, installed to 2.8, and on 2.8 repaired and reset. A build added here is a
 * line beside the bench run that earns it.
 */
export const ADOPTED_FIRMWARE_MODELS = {
  'Harmony One': ['3.4'],
  'Harmony 600': ['0.2'],
  'Harmony 650': ['0.2', '0.4'],
  'Harmony 665': ['0.5'],
  'Harmony 700': ['2.5', '2.8'],
} as const satisfies Readonly<Record<string, readonly string[]>>;

/** A model firmware is put on through its adoption record, by its name in `ADOPTED_FIRMWARE_MODELS`. */
export type AdoptedFirmwareModelName = keyof typeof ADOPTED_FIRMWARE_MODELS;

/**
 * The architectures whose install was read and is built, the Harmony 600, 650, 665 and 700's and the Harmony One's.
 * Where each keeps its staged copy and how much its install copies are the rails' tables, `STAGING_REGION` and
 * `INSTALL_COPY_LIMIT`, read by the remote's own architecture.
 */
const INSTALL_ARCHITECTURES: readonly number[] = [14, 12];

/** The largest image any of them copies, which a file's image is held to before a remote is opened. */
const LARGEST_COPY = Math.max(...INSTALL_ARCHITECTURES.map((architecture) => INSTALL_COPY_LIMIT[architecture]!));

/** What an install needs of a remote: the reads that judge it and the library's two halves of the install. */
export interface FirmwareInstaller {
  /** The version block, as `HarmonyRemote.getVersion` gives it. */
  getVersion(): Promise<Uint8Array>;
  /** The identity block, as `HarmonyRemote.readUnitIdentity` gives it. */
  readUnitIdentity(): Promise<Uint8Array>;
  /** Bytes of external flash, as `HarmonyRemote.readFlash` gives them, at most 32 KiB at a time here. */
  readFlash(address: number, count: number): Promise<Uint8Array>;
  /** Bytes of the processor's own flash, page `0xFE` or `0xFF`, as `HarmonyRemote.readInternalMemory` gives them. */
  readInternalMemory(subSelector: 0xfe | 0xff, offset: number, count: number): Promise<Uint8Array>;
  /** The update status byte, as `HarmonyRemote.readUpdateStatus` gives it. */
  readUpdateStatus(): Promise<number>;
  /**
   * `HarmonyRemote.stageFirmware`, behind `assertStagingAllowed`; `onProgress` is told the erase, the write and the
   * read back as they go, and what it throws is dropped.
   */
  stageFirmware(
    p: { readonly permittedUnit: Uint8Array },
    image: Uint8Array,
    onProgress?: (progress: StagingProgress) => void,
  ): Promise<void>;
  /** `HarmonyRemote.requestFirmwareReinstall`, behind `assertReinstallAllowed`. */
  requestFirmwareReinstall(p: { readonly permittedUnit: Uint8Array }): Promise<void>;
  close(): Promise<void>;
}

/** What an install is asked to do, and with what. */
export interface FirmwareInstall {
  /** Which unit, by its record's name; any other is refused before anything is opened. */
  readonly unit: string;
  /** The unit's identity block as its record holds it, which the rails compare the remote's with. */
  readonly permittedUnit: Uint8Array;
  /**
   * A firmware file, the zip `packFirmware` writes, holding the firmware the libraries support on the remote's model.
   * Absent, the remote is brought back from the image it holds staged, which it has to be in safe mode for.
   */
  readonly firmwareFile?: Uint8Array;
  /** Opens the remote; called once before the install and again, until it answers, after its restart. */
  readonly open: () => Promise<FirmwareInstaller>;
  /**
   * Keeps the staging region as it was found, 128 KiB read twice and identical, and resolves once it is kept. Called
   * on a commit that stages, and awaited before the first erase; a rejection stops the install with nothing sent.
   */
  readonly keepBackup?: (region: Uint8Array) => Promise<void>;
  /** The journal: every line the install reports, in order. */
  readonly line: (text: string) => void;
  /** Send what changes the remote. Absent or false, the install reads the remote, says what it would send and stops. */
  readonly commit?: boolean;
  /** How long the remote has to come back after its restart, in milliseconds; two minutes when absent. */
  readonly returnWithin?: number;
  /** How a wait is made, for a test that runs without the clock; `setTimeout` when absent. */
  readonly wait?: (milliseconds: number) => Promise<void>;
  /**
   * Where the install is, for a caller that shows it, `FirmwareInstallStep`. **Never the account**, which is `line`'s
   * and is required, and **never able to stop an install**: whatever this throws is dropped, since a screen that fails
   * between the erase and the write must not be what leaves the staging region blank.
   */
  readonly onStep?: (step: FirmwareInstallStep) => void;
  /**
   * Ask the install to stop. **Honoured only before the first command that changes the remote**, on a commit: once
   * every read is made and judged, and again after the backup is kept, the last moment before the stage's first erase,
   * or for a recovery before the status byte is set and the restart sent. There the install ends with
   * `FirmwareInstallStopped` and nothing sent that changes the remote. **Asked later it is not honoured**, and the
   * install runs to its end: between the erase and the write the staging region is blank; between the stage and the
   * restart the region holds the new image while the remote runs the old, and on a Harmony One that region is the copy
   * a later repair puts back and judges against the adoption record's version, so a stop there would change what a
   * repair does; and after the restart the remote is installing and the rest of the run only reads.
   */
  readonly stop?: AbortSignal;
}

/**
 * **What an install on a person's own remote is given**: what a bench unit's is given but the unit and its record, and
 * the adoption record's unit in their place. The model and the build the record states have to be ones
 * `ADOPTED_FIRMWARE_MODELS` names, and the record's identity one that tells a unit apart, each refused before anything
 * is opened; on the cable the remote's identity block has to match the record's, the comparison a bench unit's takes,
 * and every rail of the install holds as it does for a bench unit.
 */
export interface AdoptedFirmwareInstall extends Omit<FirmwareInstall, 'unit' | 'permittedUnit'> {
  readonly adopted: AdoptedUnit;
}

/** The remote an install is for, as far as it is known before anything is opened. */
interface Target {
  /** What it is called in a line: the bench unit's label, or the adopted model. */
  readonly name: string;
  /** The identity the remote on the cable has to match. */
  readonly permittedUnit: Uint8Array;
}

/** The cast names what `hasOwn` just established, which the compiler does not carry over to the string. */
function adoptedModelOf(name: string): AdoptedFirmwareModelName | undefined {
  return Object.hasOwn(ADOPTED_FIRMWARE_MODELS, name) ? name as AdoptedFirmwareModelName : undefined;
}

/**
 * The remote an install is for, after every check that needs no remote, each refused with `FirmwareInstallRefusal`:
 * a bench label not on the list; for an adoption record, a model or a build `ADOPTED_FIRMWARE_MODELS` does not name,
 * and an identity that tells no unit apart, which would match every remote of the model.
 */
function targetOf(request: FirmwareInstall | AdoptedFirmwareInstall): Target {

  if (!('adopted' in request)) {

    const { unit, permittedUnit } = request;

    if (!(FIRMWARE_INSTALL_UNITS as readonly string[]).includes(unit)) {
      throw new FirmwareInstallRefusal(
        `${unit} is not a unit firmware may be installed on; the list is ${FIRMWARE_INSTALL_UNITS.join(', ')}`,
      );
    }

    return { name: unit, permittedUnit };

  }

  const { adopted } = request;
  const model = adoptedModelOf(adopted.model);

  if (model === undefined) {
    throw new FirmwareInstallRefusal(`a ${adopted.model} is not a model firmware is put on through its adoption `
      + `record: those are ${Object.keys(ADOPTED_FIRMWARE_MODELS).join(', ')}`);
  }

  const builds: readonly string[] = ADOPTED_FIRMWARE_MODELS[model];

  if (!builds.includes(adopted.firmware)) {
    throw new FirmwareInstallRefusal(`the record says the ${model} runs firmware ${adopted.firmware}, and firmware is `
      + `put on a ${model} through its record from ${builds.join(' and ')} only, the builds a bench run passed on`);
  }

  if (!identifiesAUnit(adopted.identity)) {
    throw new FirmwareInstallRefusal('the record\'s unit identity carries no per unit value, so nothing can say '
      + 'whether the remote on the cable is that unit');
  }

  return {
    name: `the adopted ${model}`,
    permittedUnit: adopted.identity,
  };

}

/**
 * **Where an install is**, for a caller that shows it, `FirmwareInstall.onStep`, in the order a commit that stages
 * passes through them; a recovery has no backup and no stage, and a dry run ends after `reading` and, with a file,
 * `reading-backup`.
 *
 * * `reading`: the remote's version, its identity, the image it holds staged and its status byte, before anything is
 *   judged.
 * * `reading-backup`: the staging region read twice for the backup, `done` of `total` bytes over both reads.
 * * `keeping-backup`: the region handed to `keepBackup`, awaited before anything is erased.
 * * `erasing`, `writing` and `reading-back`: the stage itself, `HarmonyRemote.stageFirmware`, as bytes `done` of
 *   `total`: the region's for the erase and the read back, the image's for the write. **From the first `erasing` on a
 *   stop is not honoured.**
 * * `restarting`: the status byte set to 2 and the restart sent, after which the remote installs by itself.
 * * `waiting`: the remote waited for, opened again until it answers after its restart.
 * * `reading-result`: the firmware read back out of the remote, to compare with the image.
 */
export type FirmwareInstallStep =
  | { readonly step: 'reading' }
  | { readonly step: 'reading-backup'; readonly done: number; readonly total: number }
  | { readonly step: 'keeping-backup' }
  | { readonly step: 'erasing'; readonly done: number; readonly total: number }
  | { readonly step: 'writing'; readonly done: number; readonly total: number }
  | { readonly step: 'reading-back'; readonly done: number; readonly total: number }
  | { readonly step: 'restarting' }
  | { readonly step: 'waiting' }
  | { readonly step: 'reading-result' };

/** A remote's version as the install reports it, before and after. */
export interface InstalledVersion {
  readonly firmware: string;
  readonly softwareType: number;
  readonly skin: number;
}

/** What an install did. */
export interface FirmwareInstallResult {
  /**
   * `dry run`, nothing sent that changes the remote; `installed`, the remote came back running its application, and
   * the firmware read back out of it is the image it was given or held staged, byte for byte; `not confirmed`, it came
   * back and that could not be shown, in safe mode, running something else, or not read; `not back`, it was told to
   * install and did not answer within `returnWithin`.
   */
  readonly outcome: 'dry run' | 'installed' | 'not confirmed' | 'not back';
  readonly before: InstalledVersion;
  readonly after?: InstalledVersion;
  /**
   * The firmware read back out of the remote after its restart, where it could be read: its version, its length, and
   * whether it is the image installed byte for byte. A version number alone cannot show an install happened, since a
   * remote given the version it ran reports the same number either way.
   */
  readonly running?: {
    readonly version: string;
    readonly size: number;
    readonly sameAsImage: boolean;
  };
  /** The application the remote was given, or for a recovery the one it held staged. */
  readonly image: {
    readonly version: string;
    readonly size: number;
  };
}

/** An install that stops before sending anything that changes the remote, with the reason in its message. */
export class FirmwareInstallRefusal extends Error {}

/**
 * The refusal of an install that was asked to stop, `FirmwareInstall.stop`: thrown only before the first command that
 * changes the remote, so it always means nothing was sent that changes it. A refusal like any other for a caller that
 * does not ask which.
 */
export class FirmwareInstallStopped extends FirmwareInstallRefusal {}

/** A read's size here: a `READ_FLASH` count is sixteen bits and the region is not. */
const READ_BYTES = 0x8000;

/** How long the remote is given after the restart before the first try to open it, and between tries. */
const FIRST_TRY_AFTER = 5000;
const NEXT_TRY_AFTER = 2000;

/**
 * Bytes of external flash from `start`, in reads of `READ_BYTES`, each retried as every region reader here retries
 * one: a running remote now and then answers a read with its chunks out of sequence, and a window read again is read
 * whole, `readFlashWindow`.
 */
async function readRegion(
  remote: FirmwareInstaller,
  start: number,
  length: number,
  onRead?: (bytes: number) => void,
): Promise<Uint8Array> {

  const out = new Uint8Array(length);

  for (let at = 0; at < length; at += READ_BYTES) {
    const window = await readFlashWindow(
      remote,
      start + at,
      Math.min(READ_BYTES, length - at),
    );

    out.set(window.bytes, at);
    onRead?.(window.bytes.length);
  }

  return out;

}

/** The version as reported, from a version block. */
function installedVersion(version: VersionReading): InstalledVersion {
  return {
    firmware: version.firmware,
    softwareType: version.softwareType,
    skin: version.skin,
  };
}

/** The image a firmware file carries, refused unless it can be read, verifies and fits what is copied. */
function imageOf(firmwareFile: Uint8Array): UnpackedFirmware {

  let unpacked;

  try {
    unpacked = unpackFirmware(firmwareFile);
  } catch (error) {
    throw new FirmwareInstallRefusal(`the firmware file cannot be read: ${(error as Error).message}`);
  }

  if (unpacked.facts.size > LARGEST_COPY) {
    throw new FirmwareInstallRefusal(
      `the file's image is ${unpacked.facts.size} bytes and no remote copies more than ${LARGEST_COPY}`,
    );
  }

  return unpacked;

}

/**
 * **Install the firmware a file carries, or bring a remote in safe mode back from what it holds staged.** Read
 * first, the same in a dry run and a commit: the remote's version, which has to be this platform's; its identity
 * block, against the record; the image staged; and with a file, its image against the firmware the libraries support
 * on the remote's model, and the staging region twice. Then, on a commit: the region handed to `keepBackup`, the image staged and read back by
 * `stageFirmware`, the install asked for and the remote restarted by `requestFirmwareReinstall`, and the remote opened
 * again once it answers and its version read.
 *
 * A person's own remote goes through its adoption record, `AdoptedFirmwareInstall`, judged on the cable as a bench
 * unit is. Refused with `FirmwareInstallRefusal` before anything that changes the remote is sent; a rail's refusal comes as
 * the `RailError` it throws, also before anything is sent; a stop honoured comes as `FirmwareInstallStopped`, only
 * before anything is sent, `FirmwareInstall.stop` says where. Where the install is goes to `onStep` as it goes.
 */
export async function installFirmware(
  request: FirmwareInstall | AdoptedFirmwareInstall,
): Promise<FirmwareInstallResult> {

  const {
    firmwareFile,
    open,
    keepBackup,
    line,
    commit = false,
    returnWithin = 120_000,
    wait = (milliseconds: number) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds)),
    stop,
  } = request;

  /** Tell the caller where the install is; what its callback throws is dropped, `FirmwareInstall.onStep`. */
  const step = (at: FirmwareInstallStep): void => {
    try {
      request.onStep?.(at);
    } catch {
      // A caller's screen is never what stops an install.
    }
  };

  /**
   * A stop honoured, at the points `FirmwareInstall.stop` names and nowhere else: each is before the first command that
   * changes the remote, so the refusal says nothing was sent.
   */
  const honourStop = (): void => {
    if (stop?.aborted !== true) return;

    line('stopped as asked, before the first command that changes the remote: nothing was sent');
    throw new FirmwareInstallStopped('stopped before anything was sent that changes the remote');
  };

  const target = targetOf(request);
  const { permittedUnit } = target;

  // The file is read and judged whole before the remote is opened, so a file that is no firmware file, or whose
  // image does not verify, opens nothing.
  const application = firmwareFile === undefined ? undefined : imageOf(firmwareFile);

  if (application !== undefined) {
    line(`file: ${application.name}, application ${application.facts.version}, ${application.facts.size} bytes, `
      + 'verifies');

    // What the description says is reported and never acted on: the image is what is judged.
    for (const difference of application.differences) line(`file: ${difference}`);
  }

  if (commit && application !== undefined && keepBackup === undefined) {
    throw new FirmwareInstallRefusal('a commit that stages needs keepBackup, so the staging region is kept first');
  }

  const remote = await open();
  let image: FirmwareInstallResult['image'];
  let before: InstalledVersion;
  // The bytes the remote should run afterwards, which the firmware read back out of it is compared with.
  let expected: Uint8Array;

  try {

    step({ step: 'reading' });

    const versionBlock = await remote.getVersion();
    const version = readVersion(versionBlock);
    before = installedVersion(version);

    line(`remote: firmware ${version.firmware}, ${version.softwareTypeName ?? `software type ${version.softwareType}`}, `
      + `architecture ${version.architecture}, skin ${version.skin}`);

    const architecture = architectureFromVersion(versionBlock);

    if (architecture === undefined || !INSTALL_ARCHITECTURES.includes(architecture)) {
      throw new FirmwareInstallRefusal(
        `the remote reports architecture ${version.architecture}; firmware is installed on the Harmony 600, 650, 665, `
          + '700 and One only',
      );
    }

    // Where this architecture keeps its staged copy and how much its install copies, both the rails' own tables.
    const staging = STAGING_REGION[architecture]!;
    const stagingBytes = staging.end - staging.start;
    const copyLimit = INSTALL_COPY_LIMIT[architecture]!;

    if (application !== undefined && application.facts.size > copyLimit) {
      throw new FirmwareInstallRefusal(
        `the file's image is ${application.facts.size} bytes and this remote copies at most ${copyLimit}`,
      );
    }

    const identityBlock = await remote.readUnitIdentity();

    try {
      assertUnitIsPermitted({ identityBlock, permittedUnit });
    } catch (error) {
      throw new FirmwareInstallRefusal((error as Error).message);
    }

    line(`unit: the remote is ${target.name}, by its identity block`);

    const stagedBytes = await readRegion(remote, staging.start, copyLimit);
    const staged = checkFirmwareImage(stagedBytes);
    const safeMode = softwareTypeFromVersion(versionBlock) === SOFTWARE_TYPE_SAFE_MODE;

    // A region holding nothing, every byte erased, is said as that: read as an image it would state a version and a
    // length out of the erased bytes, which names a firmware no remote holds.
    if (stagedBytes.every((byte) => byte === 0xff)) {
      line('staged: nothing, the region is erased');
    } else {
      line(`staged: application ${staged.version}, ${staged.size} bytes, `
        + `${staged.verifies ? 'verifies' : 'does not verify'}`);
    }
    line(`update status: ${await remote.readUpdateStatus()}`);

    if (application === undefined) {

      // A recovery installs what is staged, which is what the remote's safe mode image copies from.
      if (!safeMode) {
        throw new FirmwareInstallRefusal(
          'the remote runs its application, so there is nothing to bring back; give a firmware file to install one',
        );
      }

      if (!staged.verifies || staged.size > copyLimit) {
        throw new FirmwareInstallRefusal(
          'the image staged on the remote cannot be installed as it stands; give a firmware file to stage one',
        );
      }

      image = {
        version: staged.version,
        size: staged.size,
      };
      expected = stagedBytes.slice(0, staged.size);

      line(`plan: status byte 2 and restart, and the remote installs the ${staged.version} it holds staged`);

    } else {

      // The model is the one the remote's skin names, and the image has to be the one version the libraries support
      // on it: an image for another model, or another version of this one, is refused before anything is erased.
      const model = remoteModel(version.skin)?.name;
      const supported = model === undefined ? undefined : supportedFirmwareOf(model);

      if (model === undefined || !isSupportedFirmware(model, application.facts)) {
        throw new FirmwareInstallRefusal(
          `${application.name} is not the firmware the libraries support on the remote, skin ${version.skin}`
            + (supported === undefined ? '' : `, which is ${model} ${supported.version}`),
        );
      }

      line(`judged: ${model} ${application.facts.version}, the firmware the libraries support on it`);

      // The backup's two reads told as one count, so a screen sees one bar for both.
      let backupRead = 0;
      const backupBytes = 2 * stagingBytes;
      const counted = (bytes: number): void => {
        backupRead += bytes;
        step({
          step: 'reading-backup',
          done: backupRead,
          total: backupBytes,
        });
      };

      step({
        step: 'reading-backup',
        done: 0,
        total: backupBytes,
      });

      const region = await readRegion(
        remote,
        staging.start,
        stagingBytes,
        counted,
      );
      const again = await readRegion(
        remote,
        staging.start,
        stagingBytes,
        counted,
      );

      if (region.some((byte, i) => byte !== again[i])) {
        throw new FirmwareInstallRefusal('two reads of the staging region differ, so neither is a backup');
      }

      image = {
        version: application.facts.version,
        size: application.facts.size,
      };
      expected = application.image;

      line(`backup: the staging region, ${stagingBytes} bytes, read twice and identical`);
      line(`plan: status byte 0, erase the staging region, write ${application.image.length} bytes, read it back, `
        + 'status byte 2 and restart');

      if (commit) {

        // Every read made and judged, and nothing sent yet: a stop asked so far is honoured before the backup is kept.
        honourStop();
        step({ step: 'keeping-backup' });

        try {
          await keepBackup!(region);
        } catch (error) {
          throw new FirmwareInstallRefusal(`the backup could not be kept: ${(error as Error).message}`);
        }

        line('backup: kept');

        // The last moment a stop is honoured: the stage's first command erases. `FirmwareInstall.stop` says why none
        // is honoured after it.
        honourStop();
        await remote.stageFirmware(
          { permittedUnit },
          application.image,
          (progress) => step({
            step: progress.stage,
            done: progress.done,
            total: progress.total,
          }),
        );
        line(`staged: ${application.facts.version}, read back identical`);

      }

    }

    if (!commit) {
      line('dry run: nothing was sent that changes the remote');

      return {
        outcome: 'dry run',
        before,
        image,
      };
    }

    // A recovery sends nothing before this, so a stop asked so far is honoured here; after a stage it is not, since the
    // region already holds the new image, `FirmwareInstall.stop`.
    if (application === undefined) honourStop();

    step({ step: 'restarting' });
    await remote.requestFirmwareReinstall({ permittedUnit });
    line('install: status byte 2 and the restart sent');

  } finally {
    await remote.close().catch(() => undefined);
  }

  step({ step: 'waiting' });

  const after = await versionOnceBack(open, wait, returnWithin);

  if (after === undefined) {
    line(`after: the remote did not answer within ${returnWithin} ms`);

    return {
      outcome: 'not back',
      before,
      image,
    };
  }

  line(`after: firmware ${after.firmware}, software type ${after.softwareType}, skin ${after.skin}`);

  if (after.softwareType !== 0) {
    line('after: the remote came back in safe mode, so it does not run what was installed');

    return {
      outcome: 'not confirmed',
      before,
      after,
      image,
    };
  }

  // The firmware read back out of the remote and compared with the image, byte for byte: the one check that shows
  // the install happened, since a version number cannot when the remote ran that version already.
  step({ step: 'reading-result' });

  const read = await firmwareOnceBack(open, wait);

  if (typeof read === 'string') {
    line(`after: the firmware could not be read back, ${read}`);

    return {
      outcome: 'not confirmed',
      before,
      after,
      image,
    };
  }

  const sameAsImage = read.bytes.length === expected.length && read.bytes.every((byte, i) => byte === expected[i]);
  const running = {
    version: read.version,
    size: read.bytes.length,
    sameAsImage,
  };

  line(`after: the firmware read back is ${read.version}, ${read.bytes.length} bytes, `
    + `${sameAsImage ? 'the image installed byte for byte' : 'not the image installed'}`);

  return {
    outcome: sameAsImage ? 'installed' : 'not confirmed',
    before,
    after,
    running,
    image,
  };

}

/** How many times the firmware is read back before the install is reported as not confirmed. */
const READ_BACK_TRIES = 3;

/**
 * The firmware the remote runs, read out of it once it is back, or the last error where no read of it succeeded in
 * `READ_BACK_TRIES` openings: a read of a hundred kilobytes over the cable can meet a dropped report, and one that
 * does is not evidence about the install.
 */
async function firmwareOnceBack(
  open: () => Promise<FirmwareInstaller>,
  wait: (milliseconds: number) => Promise<void>,
): Promise<{ version: string; bytes: Uint8Array } | string> {

  let last = 'not read';

  for (let tries = 0; tries < READ_BACK_TRIES; tries += 1) {

    try {

      const remote = await open();

      try {
        return await readFirmware(remote);
      } finally {
        await remote.close().catch(() => undefined);
      }

    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
      await wait(NEXT_TRY_AFTER);
    }

  }

  return last;

}

/**
 * The remote's version once it answers again after its restart, or undefined when it has not within `within`: the
 * remote leaves the bus, copies and comes back, so it is opened anew, and an open or a read that fails is tried again.
 */
async function versionOnceBack(
  open: () => Promise<FirmwareInstaller>,
  wait: (milliseconds: number) => Promise<void>,
  within: number,
): Promise<InstalledVersion | undefined> {

  let waited = FIRST_TRY_AFTER;
  await wait(FIRST_TRY_AFTER);

  while (waited <= within) {

    try {

      const remote = await open();

      try {
        return installedVersion(readVersion(await remote.getVersion()));
      } finally {
        await remote.close().catch(() => undefined);
      }

    } catch {
      await wait(NEXT_TRY_AFTER);
      waited += NEXT_TRY_AFTER;
    }

  }

  return undefined;

}
