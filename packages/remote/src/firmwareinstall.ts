/**
 * **Installing Logitech's own firmware on a Harmony 600, 650 or 700**, from the package a person has, and **bringing
 * one back that is stuck in safe mode** from the image it holds staged (R70, R71). The one firmware path an
 * application calls, on `@freeharmony-sdk/remote/write`.
 *
 * **How a remote of this platform installs firmware**, `reference/architectures/harmony-600-650-700/firmware.md`:
 * the application image is written into external flash from `0x000000`, the staging region, the update status byte
 * is set to 2 and the remote restarts; its safe mode image then erases the application in the processor's own flash,
 * copies the staged one in, sets the byte back to 0 and runs the application only if its checksum holds. So this
 * writes nothing into the processor: the remote does that itself, from what is staged. Decision 18 permits exactly
 * this, on this platform alone, with an image Logitech built and nobody modified.
 *
 * **What this adds to the library's two halves, and what it does not.** The halves are `HarmonyRemote.stageFirmware`
 * and `HarmonyRemote.requestFirmwareReinstall`, each behind its rail, `assertStagingAllowed` and
 * `assertReinstallAllowed`, which read the unit, the mode, the build and the image off the remote and need
 * `HARMONY_ENABLE_WRITES=1` with `HARMONY_FIRMWARE_STAGE=1` and `HARMONY_FIRMWARE_REINSTALL=1`. Nothing here asserts
 * less or reaches past them. What is added is what the bench's script did around them and an application should
 * not have to rebuild:
 *
 * * **the package read and judged before anything is opened**: its application image found by its type and checked
 *   whole by its own checksum, within what the safe mode image copies; and once the remote has said what it is,
 *   held to the remote the package names, by its skin, `packageFits`;
 * * **the staging region read twice, identical, and handed to the caller before anything is erased**, `keepBackup`,
 *   awaited, so the way back exists before the erase that needs it; the bench script took a lab file for that and
 *   compared it, which an application has no lab to supply;
 * * **the restart waited out and the remote read again**, by opening it anew through the caller's `open`, so the
 *   result says which firmware the remote runs afterwards and in which mode;
 * * a dry run unless `commit` is given, which opens and reads the remote and says what would be sent, and a journal,
 *   `line`, which is required, as the configuration write's is.
 *
 * **Only the application region is written.** Logitech's client also writes a package's third region, the embedded
 * configuration with the remote's status screens, at `0x020000`, before the application; the rails keep that address
 * out of reach, so it stays as the remote holds it. Whether a Harmony 650 taken
 * from 0.2 to 0.4 needs the 0.4 package's is not checked.
 *
 * **Which remotes**: a unit of `FIRMWARE_INSTALL_UNITS`, the bench's Harmony 600, 650 and 700, by its record's name
 * and the identity block the record holds, which the rails compare with the remote's own. A user's own remote is not
 * among them: installing firmware on one is not built, since it needs a decision of its own, as the adoption record
 * was for a configuration write.
 *
 * @privateRemarks
 * R70 and R71; decision 18.
 */
import { REINSTALL_MAX_IMAGE, STAGING_REGION, assertUnitIsPermitted } from '@freeharmony-sdk/usb/rails';
import { checkFirmwareImage, type FirmwareImageCheck } from '@freeharmony-sdk/usb/internal';
import {
  SOFTWARE_TYPE_SAFE_MODE,
  architectureFromVersion,
  readVersion,
  softwareTypeFromVersion,
  type VersionReading,
} from '@freeharmony-sdk/usb/protocol';
import {
  applicationOfPackage,
  readFirmwarePackage,
  type PackageRegion,
  type PackageVersion,
} from '@freeharmony-sdk/config/internal';

/**
 * **The units an install may be pointed at**, by their records' names, a Harmony 600, 650 and 700. The rails compare
 * the remote's identity block with the record for the label, so this list is what keeps a label for any other unit
 * out. The Harmony 665 shares the platform; no package of Logitech's for it has been found, and it is not on the list.
 *
 * @privateRemarks
 * The bench's three units of this platform, decision 18 and the permissions of 27 and 29 September 2026; the everyday
 * Harmony One's label is among those it keeps out.
 */
export const FIRMWARE_INSTALL_UNITS = ['h600', 'h650', 'h700'] as const;

export type FirmwareInstallUnitLabel = (typeof FIRMWARE_INSTALL_UNITS)[number];

/** The architecture whose install was read, the Harmony 600, 650 and 700's. */
const ARCHITECTURE = 14;

/** What an install needs of a remote: the reads that judge it and the library's two halves of the install. */
export interface FirmwareInstaller {
  /** The version block, as `HarmonyRemote.getVersion` gives it. */
  getVersion(): Promise<Uint8Array>;
  /** The identity block, as `HarmonyRemote.readUnitIdentity` gives it. */
  readUnitIdentity(): Promise<Uint8Array>;
  /** Bytes of external flash, as `HarmonyRemote.readFlash` gives them, at most 32 KiB at a time here. */
  readFlash(address: number, count: number): Promise<Uint8Array>;
  /** The update status byte, as `HarmonyRemote.readUpdateStatus` gives it. */
  readUpdateStatus(): Promise<number>;
  /** `HarmonyRemote.stageFirmware`, behind `assertStagingAllowed`. */
  stageFirmware(p: { readonly permittedUnit: Uint8Array }, image: Uint8Array): Promise<void>;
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
   * Logitech's package, the `.hfw` as the person has it. Absent, the remote is brought back from the image it holds
   * staged, which it has to be in safe mode for.
   */
  readonly firmwarePackage?: Uint8Array;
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
}

/** A remote's version as the install reports it, before and after. */
export interface InstalledVersion {
  readonly firmware: string;
  readonly softwareType: number;
  readonly skin: number;
}

/** What an install did. */
export interface FirmwareInstallResult {
  /**
   * `dry run`, nothing sent that changes the remote; `installed`, the remote came back and runs the image it was given
   * or held staged; `not back`, it was told to install and did not answer within `returnWithin`.
   */
  readonly outcome: 'dry run' | 'installed' | 'not back';
  readonly before: InstalledVersion;
  readonly after?: InstalledVersion;
  /** The application the remote was given, or for a recovery the one it held staged. */
  readonly image: {
    readonly version: string;
    readonly size: number;
  };
}

/** An install that stops before sending anything that changes the remote, with the reason in its message. */
export class FirmwareInstallRefusal extends Error {}

/** The staging region's length, the two 64 KiB blocks the safe mode image installs from. */
const STAGING_BYTES = STAGING_REGION[ARCHITECTURE]!.end - STAGING_REGION[ARCHITECTURE]!.start;

/** A read's size here: a `READ_FLASH` count is sixteen bits and the region is not. */
const READ_BYTES = 0x8000;

/** How long the remote is given after the restart before the first try to open it, and between tries. */
const FIRST_TRY_AFTER = 5000;
const NEXT_TRY_AFTER = 2000;

/** Bytes of external flash from `start`, in reads of `READ_BYTES`. */
async function readRegion(
  remote: FirmwareInstaller,
  start: number,
  length: number,
): Promise<Uint8Array> {

  const out = new Uint8Array(length);

  for (let at = 0; at < length; at += READ_BYTES) {
    out.set(await remote.readFlash(start + at, Math.min(READ_BYTES, length - at)), at);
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

/** Whether a field of a package's version entry matches the remote's version block, by the field's own notation. */
function fieldMatches(
  name: string,
  value: string,
  remote: VersionReading,
): boolean {

  if (name === 'ARCHITECTURE') return Number(value) === remote.architecture;
  if (name === 'SOFTWARETYPE') return Number(value) === remote.softwareType;
  if (name === 'SKIN') return Number(value) === remote.skin;

  // Any other field is not compared; `packageFits` says which and why.
  return true;

}

/** Whether every field of one version entry matches the remote. */
function entryMatches(entry: PackageVersion, remote: VersionReading): boolean {
  return Object.entries(entry).every(([name, value]) => fieldMatches(name, value, remote));
}

/**
 * **Whether a package's application region is meant for the remote**: an entry of its intended list that matches,
 * and no entry of its not intended list that does. Undefined when it fits, otherwise the reason.
 *
 * **The skin is what decides**, and it is the one thing Logitech's client compares: it refuses a package whose
 * `Data.xml` does not list the remote's skin, and reads neither list in the region's header. That skin is the one the
 * header's intended list names, on the Harmony 650's 0.4, the 700's 2.8 and the One's 3.4 alike, so it is taken from
 * the header and `Data.xml`, which carries the account fields of whoever downloaded the package, stays unread. The
 * architecture and the software type are compared as well, which the client does not do and every remote of this
 * platform passes in its application and in safe mode. **The flash part is not compared**: the header states
 * `0x14:0x1C`, every unit read reports `15:1C`, and the client compares none for this platform, so comparing it would
 * refuse both of Logitech's packages on every remote they were built for. Without this check nothing stops an image
 * for another model: the rails judge the unit, the mode and the image, and the 650's image staged on a 700 passes
 * all three.
 *
 * @privateRemarks
 * `reference/architectures/harmony-600-650-700/firmware.md`, "How Logitech's client installs a package".
 */
export function packageFits(region: PackageRegion, remote: VersionReading): string | undefined {

  if (region.notIntended.some((entry) => entryMatches(entry, remote))) {
    return `${region.name} says it is not meant for a remote of architecture ${remote.architecture} `
      + `in software type ${remote.softwareType}`;
  }

  if (!region.intended.some((entry) => entryMatches(entry, remote))) {
    const skins = [...new Set(region.intended.map((entry) => entry['SKIN']).filter((skin) => skin !== undefined))];

    return `${region.name} is meant for skin ${skins.join(' or ') || 'none it names'}, `
      + `and the remote reports skin ${remote.skin} in software type ${remote.softwareType}`;
  }

  return undefined;

}

/** The application a package carries and its region, refused unless it verifies and fits what is copied. */
function applicationOf(firmwarePackage: Uint8Array): {
  readonly region: PackageRegion;
  readonly image: Uint8Array;
  readonly check: FirmwareImageCheck;
} {

  let found;

  try {
    found = applicationOfPackage(readFirmwarePackage(firmwarePackage));
  } catch (error) {
    throw new FirmwareInstallRefusal(`the package cannot be read: ${(error as Error).message}`);
  }

  const check = checkFirmwareImage(found.phase.payload);

  if (!check.verifies || check.size > found.phase.payload.length) {
    throw new FirmwareInstallRefusal(
      `the package's application, version ${check.version}, does not verify at the length its header states`,
    );
  }

  if (check.size > REINSTALL_MAX_IMAGE) {
    throw new FirmwareInstallRefusal(
      `the package's application is ${check.size} bytes and the remote copies at most ${REINSTALL_MAX_IMAGE}`,
    );
  }

  return {
    region: found.region,
    image: found.phase.payload.slice(0, check.size),
    check,
  };

}

/**
 * **Install the firmware a package carries, or bring a remote in safe mode back from what it holds staged.** Read
 * first, the same in a dry run and a commit: the remote's version, which has to be this platform's; its identity
 * block, against the record; the image staged; and with a package, the package against the remote, `packageFits`, and
 * the staging region twice. Then, on a commit: the region handed to `keepBackup`, the image staged and read back by
 * `stageFirmware`, the install asked for and the remote restarted by `requestFirmwareReinstall`, and the remote opened
 * again once it answers and its version read.
 *
 * Refused with `FirmwareInstallRefusal` before anything that changes the remote is sent; a rail's refusal comes as
 * the `RailError` it throws, also before anything is sent.
 */
export async function installFirmware(request: FirmwareInstall): Promise<FirmwareInstallResult> {

  const {
    unit,
    permittedUnit,
    firmwarePackage,
    open,
    keepBackup,
    line,
    commit = false,
    returnWithin = 120_000,
    wait = (milliseconds: number) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds)),
  } = request;

  if (!(FIRMWARE_INSTALL_UNITS as readonly string[]).includes(unit)) {
    throw new FirmwareInstallRefusal(
      `${unit} is not a unit firmware may be installed on; the list is ${FIRMWARE_INSTALL_UNITS.join(', ')}`,
    );
  }

  // The package is read and judged whole before the remote is opened, so a file that is no package, or whose image
  // does not verify, opens nothing.
  const application = firmwarePackage === undefined ? undefined : applicationOf(firmwarePackage);

  if (application !== undefined) {
    line(`package: application ${application.check.version}, ${application.check.size} bytes, verifies`);
  }

  if (commit && application !== undefined && keepBackup === undefined) {
    throw new FirmwareInstallRefusal('a commit that stages needs keepBackup, so the staging region is kept first');
  }

  const remote = await open();
  let image: FirmwareInstallResult['image'];
  let before: InstalledVersion;

  try {

    const versionBlock = await remote.getVersion();
    const version = readVersion(versionBlock);
    before = installedVersion(version);

    line(`remote: firmware ${version.firmware}, ${version.softwareTypeName ?? `software type ${version.softwareType}`}, `
      + `architecture ${version.architecture}, skin ${version.skin}`);

    if (architectureFromVersion(versionBlock) !== ARCHITECTURE) {
      throw new FirmwareInstallRefusal(
        `the remote reports architecture ${version.architecture}; firmware is installed on the Harmony 600, 650 and `
          + '700 only, decision 18',
      );
    }

    const identityBlock = await remote.readUnitIdentity();

    try {
      assertUnitIsPermitted({ identityBlock, permittedUnit });
    } catch (error) {
      throw new FirmwareInstallRefusal((error as Error).message);
    }

    line(`unit: the remote is ${unit}, by its identity block`);

    const staged = checkFirmwareImage(await readRegion(remote, 0, REINSTALL_MAX_IMAGE));
    const safeMode = softwareTypeFromVersion(versionBlock) === SOFTWARE_TYPE_SAFE_MODE;

    line(`staged: application ${staged.version}, ${staged.size} bytes, `
      + `${staged.verifies ? 'verifies' : 'does not verify'}`);
    line(`update status: ${await remote.readUpdateStatus()}`);

    if (application === undefined) {

      // A recovery installs what is staged, which is what the remote's safe mode image copies from.
      if (!safeMode) {
        throw new FirmwareInstallRefusal(
          'the remote runs its application, so there is nothing to bring back; give a package to install one',
        );
      }

      if (!staged.verifies || staged.size > REINSTALL_MAX_IMAGE) {
        throw new FirmwareInstallRefusal(
          'the image staged on the remote cannot be installed as it stands; give a package to stage one',
        );
      }

      image = {
        version: staged.version,
        size: staged.size,
      };

      line(`plan: status byte 2 and restart, and the remote installs the ${staged.version} it holds staged`);

    } else {

      const misfit = packageFits(application.region, version);
      if (misfit !== undefined) throw new FirmwareInstallRefusal(misfit);

      const region = await readRegion(remote, 0, STAGING_BYTES);
      const again = await readRegion(remote, 0, STAGING_BYTES);

      if (region.some((byte, i) => byte !== again[i])) {
        throw new FirmwareInstallRefusal('two reads of the staging region differ, so neither is a backup');
      }

      image = {
        version: application.check.version,
        size: application.check.size,
      };

      line(`backup: the staging region, ${STAGING_BYTES} bytes, read twice and identical`);
      line(`plan: status byte 0, erase the staging region, write ${application.image.length} bytes, read it back, `
        + 'status byte 2 and restart');

      if (commit) {
        try {
          await keepBackup!(region);
        } catch (error) {
          throw new FirmwareInstallRefusal(`the backup could not be kept: ${(error as Error).message}`);
        }

        line('backup: kept');
        await remote.stageFirmware({ permittedUnit }, application.image);
        line(`staged: ${application.check.version}, read back identical`);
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

    await remote.requestFirmwareReinstall({ permittedUnit });
    line('install: status byte 2 and the restart sent');

  } finally {
    await remote.close().catch(() => undefined);
  }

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

  return {
    outcome: 'installed',
    before,
    after,
    image,
  };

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
