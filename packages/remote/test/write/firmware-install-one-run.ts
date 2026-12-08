/**
 * One run of `installFirmware` against a pretend spare Harmony One, for `firmware-install-one.test.ts`.
 *
 * **The pretend remote** stands where `HarmonyRemote` stands, over the One's 4 MiB of external flash, and keeps every
 * call in order. **The rails are real**: its `stageFirmware` asserts `assertStagingAllowed` and its
 * `requestFirmwareReinstall` asserts `assertReinstallAllowed` for architecture 12 on what it holds, as `HarmonyRemote`'s
 * do on what the remote reports. **It installs as the One's safe mode was read to**,
 * `reference/architectures/harmony-one/firmware.md`, "Installing an application": on the restart, with the status
 * byte at 2, it erases `0x020000` to `0x040000`, copies the whole 128 KiB from `0x3D0000` there without checking it,
 * clears the byte, and runs the application only where its header's checksum holds, staying in safe mode otherwise.
 *
 * **Started as a process of its own** with the three firmware flags, as `firmware-install-run.ts` is; a scenario goes
 * in as JSON on standard input and the run comes back as JSON. **Nothing here can reach a device**: `node-hid` is
 * refused before anything runs, and the only remote the install is handed is the pretend one.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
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
import { unpackFirmware } from '../../src/firmwarefile.ts';
import { labFile } from './firmware-install-run.ts';
import { identityFor } from './fake-classic-remote.ts';
import { failIfTheCableWasAsked, refuseTheCable } from './no-hardware.ts';

/** The Harmony One's 3.4, the firmware the libraries support on it, as the lab holds it. */
export const FILE_ONE_34 = 'harmony-one-3.4-812350ea';

/** Where the One runs its application, and the 128 KiB its safe mode copies over. */
const APPLICATION = 0x020000;
const APPLICATION_END = 0x040000;

/** What a test asks for. Every field absent is a One running 3.4 with its stored copy as it comes, given the file. */
export interface OneScenario {
  /** Give the 3.4 file; false, a recovery from the stored copy. */
  readonly file?: boolean;
  /** 4 in safe mode; 0, its application, when absent. */
  readonly softwareType?: number;
  /** The application build it reports, as two nibbles; `0x34` when absent. */
  readonly firmware?: number;
  /** What `0x020000` holds: the 3.4 image (`image`, the default) or one with a byte flipped (`broken`). */
  readonly application?: 'image' | 'broken';
  /** What the stored copy at `0x3D0000` holds: the 3.4 image (`image`, the default) or one with a byte flipped. */
  readonly stored?: 'image' | 'broken';
  /** The unit's label the install is given; `one_spare` when absent. */
  readonly unit?: string;
  readonly commit?: boolean;
}

/** What a run did, as JSON carries it. */
export interface OneRun {
  /** `done`, or `refused: ` and a `FirmwareInstallRefusal`'s message, or `rail: ` and a `RailError`'s. */
  readonly outcome: string;
  readonly result?: FirmwareInstallResult;
  /** Every call the pretend remote saw, in order. */
  readonly calls: readonly string[];
  readonly lines: readonly string[];
  /** Whether the application at `0x020000` ends as the 3.4 image followed by erased flash to `0x040000`. */
  readonly applicationIsThe34: boolean;
  /** Whether the stored copy ends as the 3.4 image followed by erased flash to `0x3F0000`. */
  readonly storedIsThe34: boolean;
  /** Whether the configuration below the stored copy and the sector above it hold what they held. */
  readonly besideKept: boolean;
  /** The length of the region the keeper was handed, and whether it was the stored copy as found. */
  readonly kept?: {
    readonly length: number;
    readonly asFound: boolean;
  };
}

/** The 3.4 application, out of the lab's firmware file. */
function image34(): Uint8Array {
  return unpackFirmware(labFile(FILE_ONE_34)).image;
}

/** `image` followed by erased flash to `length`. */
function padded(image: Uint8Array, length: number): Uint8Array {

  const out = new Uint8Array(length).fill(0xff);
  out.set(image, 0);

  return out;

}

/** The 3.4 image with one byte of it flipped, so its checksum fails. */
function broken34(): Uint8Array {

  const image = image34();
  image[20] = (image[20] as number) ^ 0xff;

  return image;

}

/** A pretend spare Harmony One that persists across opens, as the unit does across its restart. */
class PretendOne {

  readonly flash = new Uint8Array(0x400000).fill(0xff);
  readonly identity = identityFor(1);
  readonly calls: string[] = [];
  firmware: number;
  softwareType: number;
  status = 0;

  constructor(scenario: OneScenario) {

    this.firmware = scenario.firmware ?? 0x34;
    this.softwareType = scenario.softwareType ?? 0;
    this.flash.set(scenario.application === 'broken' ? broken34() : image34(), APPLICATION);
    this.flash.set(scenario.stored === 'broken' ? broken34() : image34(), STAGING_REGION[12]!.start);

    // Something of the configuration's top block below the stored copy and of the sector above it, which nothing
    // here may change.
    this.flash.fill(0x5a, 0x3cff00, 0x3d0000);
    this.flash.fill(0xa5, 0x3f0000, 0x3f0100);

  }

  versionBlock(): Uint8Array {
    return encodeVersionBlock({
      firmware: this.firmware,
      flash: [0x1f, 0xc8],
      architecture: 12,
      softwareType: this.softwareType,
      skin: 54,
    });
  }

  permission(permittedUnit: Uint8Array): Pick<WritePermission, 'architecture' | 'identityBlock' | 'permittedUnit'> {
    return {
      architecture: 12,
      identityBlock: this.identity,
      permittedUnit,
    };
  }

  mode(): { softwareType: number; firmware: string } {
    return {
      softwareType: this.softwareType,
      firmware: `${this.firmware >> 4}.${this.firmware & 0x0f}`,
    };
  }

  /** The restart with the status byte at 2: safe mode's install, then the start's check of the application. */
  restart(): void {

    const region = STAGING_REGION[12]!;

    if (this.status === 2) {
      this.status = 4;
      this.flash.fill(0xff, APPLICATION, APPLICATION_END);
      this.flash.copyWithin(APPLICATION, region.start, region.end);
      this.status = 0;
    }

    const running = checkFirmwareImage(this.flash.slice(APPLICATION, APPLICATION_END));

    if (running.verifies) {
      const [major, minor] = running.version.split('.').map(Number) as [number, number];
      this.firmware = (major << 4) | minor;
      this.softwareType = 0;
    } else {
      this.softwareType = 4;
    }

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
      async readInternalMemory() {
        throw new Error('the Harmony One keeps its application in external flash, so nothing reads the processor here');
      },
      async readUpdateStatus() {
        device.calls.push('readUpdateStatus');
        return device.status;
      },
      async stageFirmware(p, image) {

        assertStagingAllowed(device.permission(p.permittedUnit), device.mode(), image);

        device.calls.push(`stageFirmware ${image.length}`);
        device.status = 0;

        const region = STAGING_REGION[12]!;
        device.flash.fill(0xff, region.start, region.end);
        device.flash.set(image, region.start);

      },
      async requestFirmwareReinstall(p) {

        const region = STAGING_REGION[12]!;

        assertReinstallAllowed(
          device.permission(p.permittedUnit),
          {
            ...device.mode(),
            staged: device.flash.slice(region.start, region.end),
          },
        );

        device.calls.push('requestFirmwareReinstall');
        device.status = 2;
        device.restart();

      },
      async close() {
        device.calls.push('close');
      },
    };

  }

}

/** Run one scenario in this process, whatever its flags. */
export async function runOne(scenario: OneScenario): Promise<OneRun> {

  const device = new PretendOne(scenario);
  const region = STAGING_REGION[12]!;
  const before = device.flash.slice(region.start, region.end);
  const beside = (): Uint8Array => new Uint8Array([
    ...device.flash.slice(0x3c0000, region.start),
    ...device.flash.slice(region.end, 0x400000),
  ]);
  const besideBefore = beside();
  const lines: string[] = [];
  let kept: OneRun['kept'];

  const open = async (): Promise<FirmwareInstaller> => {
    device.calls.push('open');
    return device.remote();
  };

  const keepBackup = async (bytes: Uint8Array): Promise<void> => {

    device.calls.push('keepBackup');

    kept = {
      length: bytes.length,
      asFound: bytes.length === before.length && bytes.every((byte, i) => byte === before[i]),
    };

  };

  let outcome = 'done';
  let result: FirmwareInstallResult | undefined;

  try {
    result = await installFirmware({
      unit: scenario.unit ?? 'one_spare',
      permittedUnit: identityFor(1),
      ...(scenario.file === false ? {} : { firmwareFile: labFile(FILE_ONE_34) }),
      open,
      keepBackup,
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

  const the34 = image34();
  const application = padded(the34, APPLICATION_END - APPLICATION);
  const stored = padded(the34, region.end - region.start);
  const besideAfter = beside();

  return {
    outcome,
    ...(result === undefined ? {} : { result }),
    calls: device.calls,
    lines,
    applicationIsThe34: device.flash.slice(APPLICATION, APPLICATION_END).every((byte, i) => byte === application[i]),
    storedIsThe34: device.flash.slice(region.start, region.end).every((byte, i) => byte === stored[i]),
    besideKept: besideAfter.every((byte, i) => byte === besideBefore[i]),
    ...(kept === undefined ? {} : { kept }),
  };

}

async function main(): Promise<void> {

  const asked = refuseTheCable();
  const chunks: Buffer[] = [];

  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);

  const scenario = JSON.parse(Buffer.concat(chunks).toString('utf8')) as OneScenario;
  const run = await runOne(scenario);

  failIfTheCableWasAsked(asked);
  process.stdout.write(JSON.stringify(run));

}

if (import.meta.main) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
    process.exit(1);
  });
}
