/**
 * One run of `installFirmware` against a pretend Harmony 700, for `firmware-install.test.ts`.
 *
 * **The pretend remote** stands where `HarmonyRemote` stands, with the methods the install calls, over an array of
 * external flash, and keeps every call in order. **The rails are real**: its `stageFirmware` asserts
 * `assertStagingAllowed` and its `requestFirmwareReinstall` asserts `assertReinstallAllowed` on what it holds, as
 * `HarmonyRemote`'s do on what the remote reports, so an install that would be refused on the cable is refused here.
 * It installs as the safe mode image does: on the restart, with the status byte at 2 and a staged image that
 * verifies, it runs that image's version as its application.
 *
 * **Started as a process of its own** with the three firmware flags, `FIRMWARE_FLAGS`, since the rails read them
 * once, when `rails.ts` loads; a test that needs them shut calls `runInstall` in its own process. A scenario goes in
 * as JSON on standard input and the run comes back as JSON. **Nothing here can reach a device**: `node-hid` is
 * refused before anything runs, and the only remote the install is handed is the pretend one.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
import { require_ } from '@freeharmony-sdk/lab';
import { applicationOfPackage, readFirmwarePackage } from '@freeharmony-sdk/config/internal';
import { checkFirmwareImage, encodeVersionBlock } from '@freeharmony-sdk/usb/internal';
import {
  RailError,
  STAGING_REGION,
  assertReinstallAllowed,
  assertStagingAllowed,
  type WritePermission,
} from '@freeharmony-sdk/usb/rails';

import {
  FirmwareInstallRefusal,
  installFirmware,
  type FirmwareInstallResult,
  type FirmwareInstaller,
} from '../../src/write.ts';
import { identityFor } from './fake-classic-remote.ts';
import { failIfTheCableWasAsked, refuseTheCable } from './no-hardware.ts';

/** What a test asks for. Every field absent is the plain case: a 700 running 2.5, the 2.8 package, a commit. */
export interface InstallScenario {
  /** The lab name of the package to install; none, a recovery from what is staged. */
  readonly package?: string;
  /** The skin the remote reports; 66, the Harmony 700's, when absent. */
  readonly skin?: number;
  /** The firmware it runs, as two nibbles; `0x25` when absent. */
  readonly firmware?: number;
  /** 4 in safe mode; 0, its application, when absent. */
  readonly softwareType?: number;
  /** What its staging region holds: the 2.8 image (`image`) or an image that does not verify (`broken`, the default). */
  readonly staged?: 'image' | 'broken';
  /** Which unit is on the cable, by seed; 1, the recorded one, when absent. */
  readonly onCable?: number;
  /** The unit's label the install is given; `h700` when absent. */
  readonly unit?: string;
  readonly commit?: boolean;
  /** Give no `keepBackup`. */
  readonly noKeeper?: boolean;
  /** The keeper refuses, so the backup is not kept. */
  readonly keeperFails?: boolean;
  /** How many opens fail after the restart before the remote answers; it never does when negative. */
  readonly opensFailing?: number;
}

/** What a run did, as JSON carries it. */
export interface InstallRun {
  /** `done`, or `refused: ` and the message of a `FirmwareInstallRefusal`, or `rail: ` and a `RailError`'s. */
  readonly outcome: string;
  readonly result?: FirmwareInstallResult;
  /** Every call the pretend remote saw, and the keeper's, in order. */
  readonly calls: readonly string[];
  readonly lines: readonly string[];
  /** The bytes the keeper was handed, by length, and whether they were the region as it stood before the install. */
  readonly kept?: {
    readonly length: number;
    readonly asFound: boolean;
  };
  /** Whether the staging region ends holding the package's image followed by erased flash. */
  readonly stagedThePackage: boolean;
}

/** The 2.8 application, cut at its stated length, out of the lab's package. */
function image28(): Uint8Array {

  const phase = applicationOfPackage(readFirmwarePackage(require_('h700_hfw'))).phase.payload;

  return phase.slice(0, checkFirmwareImage(phase).size);

}

/** A pretend Harmony 700 that persists across opens, as the unit does across its restart. */
class PretendDevice {

  readonly flash = new Uint8Array(0x30000).fill(0xff);
  readonly identity: Uint8Array;
  readonly calls: string[] = [];
  firmware: number;
  softwareType: number;
  readonly skin: number;
  status = 0;
  offline = 0;

  constructor(scenario: InstallScenario) {

    this.identity = identityFor(scenario.onCable ?? 1);
    this.firmware = scenario.firmware ?? 0x25;
    this.softwareType = scenario.softwareType ?? 0;
    this.skin = scenario.skin ?? 66;

    const staged = image28();
    if (scenario.staged !== 'image') staged[20] = (staged[20] as number) ^ 0xff;

    this.flash.set(staged, 0);

    // Something of the embedded configuration above the staging region, which the stage must leave alone.
    this.flash.fill(0x5a, 0x20000, 0x20100);

  }

  versionBlock(): Uint8Array {
    return encodeVersionBlock({
      firmware: this.firmware,
      flash: [0x15, 0x1c],
      architecture: 14,
      softwareType: this.softwareType,
      skin: this.skin,
    });
  }

  permission(permittedUnit: Uint8Array): Pick<WritePermission, 'architecture' | 'identityBlock' | 'permittedUnit'> {
    return {
      architecture: 14,
      identityBlock: this.identity,
      permittedUnit,
    };
  }

  remote(): FirmwareInstaller {

    const device = this;

    return {
      async getVersion() {
        device.calls.push('getVersion');
        return device.versionBlock();
      },
      async readUnitIdentity() {
        device.calls.push('readUnitIdentity');
        return device.identity;
      },
      async readFlash(address, count) {
        device.calls.push(`readFlash 0x${address.toString(16)} ${count}`);
        return device.flash.slice(address, address + count);
      },
      async readUpdateStatus() {
        device.calls.push('readUpdateStatus');
        return device.status;
      },
      async stageFirmware(p, image) {

        assertStagingAllowed(
          device.permission(p.permittedUnit),
          {
            softwareType: device.softwareType,
            firmware: `${device.firmware >> 4}.${device.firmware & 0x0f}`,
          },
          image,
        );

        device.calls.push(`stageFirmware ${image.length}`);
        device.status = 0;

        const region = STAGING_REGION[14]!;
        device.flash.fill(0xff, region.start, region.end);
        device.flash.set(image, region.start);

      },
      async requestFirmwareReinstall(p) {

        assertReinstallAllowed(
          device.permission(p.permittedUnit),
          {
            softwareType: device.softwareType,
            firmware: `${device.firmware >> 4}.${device.firmware & 0x0f}`,
            staged: device.flash.slice(0, 0x15c00),
          },
        );

        device.calls.push('requestFirmwareReinstall');
        device.status = 2;

        // The restart: the safe mode image copies what is staged in, and the remote runs it.
        const staged = checkFirmwareImage(device.flash.slice(0, 0x15c00));
        const [major, minor] = staged.version.split('.').map(Number) as [number, number];

        device.firmware = (major << 4) | minor;
        device.softwareType = 0;
        device.status = 0;

      },
      async close() {
        device.calls.push('close');
      },
    };

  }

}

/** Run one scenario in this process, whatever its flags. */
export async function runInstall(scenario: InstallScenario): Promise<InstallRun> {

  const device = new PretendDevice(scenario);
  const before = device.flash.slice(0, 0x20000);
  const lines: string[] = [];
  let kept: InstallRun['kept'];
  let restarted = false;
  let failing = scenario.opensFailing ?? 0;

  const open = async (): Promise<FirmwareInstaller> => {

    if (device.calls.includes('requestFirmwareReinstall')) restarted = true;

    if (restarted && failing !== 0) {
      failing -= 1;
      device.calls.push('open failed');
      throw new Error('not back on the bus');
    }

    device.calls.push('open');

    return device.remote();

  };

  const keepBackup = async (region: Uint8Array): Promise<void> => {

    device.calls.push('keepBackup');

    if (scenario.keeperFails) throw new Error('the disk is full');

    kept = {
      length: region.length,
      asFound: region.length === before.length && region.every((byte, i) => byte === before[i]),
    };

  };

  let outcome = 'done';
  let result: FirmwareInstallResult | undefined;

  try {
    result = await installFirmware({
      unit: scenario.unit ?? 'h700',
      permittedUnit: identityFor(1),
      ...(scenario.package === undefined ? {} : { firmwarePackage: require_(scenario.package) }),
      open,
      ...(scenario.noKeeper ? {} : { keepBackup }),
      line: (text) => lines.push(text),
      commit: scenario.commit ?? true,
      returnWithin: 20_000,
      wait: async () => undefined,
    });
  } catch (error) {
    if (error instanceof FirmwareInstallRefusal) outcome = `refused: ${error.message}`;
    else if (error instanceof RailError) outcome = `rail: ${error.message}`;
    else throw error;
  }

  const expected = new Uint8Array(0x20000).fill(0xff);
  expected.set(image28(), 0);

  return {
    outcome,
    ...(result === undefined ? {} : { result }),
    calls: device.calls,
    lines,
    ...(kept === undefined ? {} : { kept }),
    stagedThePackage: device.flash.slice(0, 0x20000).every((byte, i) => byte === expected[i]),
  };

}

async function main(): Promise<void> {

  const asked = refuseTheCable();
  const chunks: Buffer[] = [];

  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);

  const scenario = JSON.parse(Buffer.concat(chunks).toString('utf8')) as InstallScenario;
  const run = await runInstall(scenario);

  failIfTheCableWasAsked(asked);
  process.stdout.write(JSON.stringify(run));

}

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exit(1);
  });
}
