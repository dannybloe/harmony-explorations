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
import { readFileSync } from 'node:fs';

import { firmwareFilePath } from '@freeharmony-sdk/lab';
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
  FirmwareInstallStopped,
  installFirmware,
  type FirmwareInstallResult,
  type FirmwareInstallStep,
  type FirmwareInstaller,
} from '../../src/write.ts';
import { unpackFirmware } from '../../src/firmwarefile.ts';
import { identityFor } from './fake-classic-remote.ts';
import { failIfTheCableWasAsked, refuseTheCable } from './no-hardware.ts';

/** The Harmony 700's 2.8, the firmware the libraries support on it, as the lab holds it. */
export const FILE_700_28 = 'harmony-700-2.8-ae341df2';

/** What a test asks for. Every field absent is the plain case: a 700 running 2.5 and a recovery, committed. */
export interface InstallScenario {
  /** The name of the lab's firmware file to install, less `.zip`; none, a recovery from what is staged. */
  readonly file?: string;
  /** Hand the install bytes that are no firmware file at all, in place of `file`. */
  readonly notAFirmwareFile?: boolean;
  /** The skin the remote reports; 66, the Harmony 700's, when absent. */
  readonly skin?: number;
  /** The firmware it runs, as two nibbles; `0x25` when absent. */
  readonly firmware?: number;
  /** 4 in safe mode; 0, its application, when absent. */
  readonly softwareType?: number;
  /**
   * What its staging region holds: the 2.8 image (`image`), an image that does not verify (`broken`, the default), or
   * nothing at all, every byte erased (`nothing`), as a Harmony 650 and 665 come.
   */
  readonly staged?: 'image' | 'broken' | 'nothing';
  /** Which unit is on the cable, by seed; 1, the recorded one, when absent. */
  readonly onCable?: number;
  /** The unit's label the install is given; `h700` when absent. Ignored where `adopted` is given. */
  readonly unit?: string;
  /** Installed through an adoption record instead of a bench label. */
  readonly adopted?: {
    readonly model: string;
    /** The firmware build the record states, `2.5` and the like. */
    readonly firmware: string;
    /** The record's unit by seed, 1 when absent; 0 is an identity of filler. */
    readonly unit?: number;
  };
  readonly commit?: boolean;
  /** Give no `keepBackup`. */
  readonly noKeeper?: boolean;
  /** The keeper refuses, so the backup is not kept. */
  readonly keeperFails?: boolean;
  /** How many opens fail after the restart before the remote answers; it never does when negative. */
  readonly opensFailing?: number;
  /** The restart leaves the application as it was in the processor's flash, while the version reports the new one. */
  readonly copyFails?: boolean;
  /** Every read of the processor's flash after the restart fails. */
  readonly readsFail?: boolean;
  /** The first read of external flash fails, as a read whose chunks came out of sequence does. */
  readonly firstFlashReadFails?: boolean;
  /**
   * When the install is asked to stop: `before` it is called, `in-keep` while the backup is being kept, after every
   * read and before anything that changes the remote, or `after-erase` inside the stage, once its first block is
   * erased. Absent, it is never asked.
   */
  readonly stop?: 'before' | 'in-keep' | 'after-erase';
  /** The install's `onStep` throws on every step, which must change nothing the remote is sent. */
  readonly stepThrows?: boolean;
}

/** What a run did, as JSON carries it. */
export interface InstallRun {
  /**
   * `done`, or `stopped: ` and the message of a `FirmwareInstallStopped`, or `refused: ` and the message of any other
   * `FirmwareInstallRefusal`, or `rail: ` and a `RailError`'s.
   */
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
  /** Whether the staging region ends holding the 2.8 image followed by erased flash. */
  readonly stagedThe28: boolean;
  /** Every step the install told `onStep`, in order. */
  readonly steps: readonly FirmwareInstallStep[];
}

/**
 * A firmware file by its name less `.zip`, from the folder FIRMWARE_PATH names or the cache `make firmware` fills,
 * each copy checked against the recorded SHA-256. A test asks `skipUnlessFirmwareFile` for the files its runs read
 * before it starts one.
 */
export function labFile(name: string): Uint8Array {

  const path = firmwareFilePath(name);

  if (path === undefined) throw new Error(`no firmware file ${name}.zip in FIRMWARE_PATH or the cache; run make firmware`);

  return new Uint8Array(readFileSync(path));

}

/** The Harmony 700's 2.5, the application the pretend remote runs before an install. */
export const FILE_700_25 = 'harmony-700-2.5-e6e95e5b';

/** The 2.8 application, out of the lab's firmware file. */
export function image28(): Uint8Array {
  return unpackFirmware(labFile(FILE_700_28)).image;
}

/** A pretend Harmony 700 that persists across opens, as the unit does across its restart. */
export class PretendDevice {

  readonly flash = new Uint8Array(0x30000).fill(0xff);
  /** The processor's own flash, program address 0 up, the application at `0x9000`. */
  readonly program = new Uint8Array(0x20000).fill(0xff);
  readonly identity: Uint8Array;
  readonly calls: string[] = [];
  firmware: number;
  softwareType: number;
  readonly skin: number;
  status = 0;
  offline = 0;
  readonly copyFails: boolean;
  readonly readsFail: boolean;
  flashReadFails: boolean;
  /** Called inside the stage once its first block is erased, where a test asks for a stop the install must not honour. */
  onErased: () => void = () => undefined;

  constructor(scenario: InstallScenario) {

    this.identity = identityFor(scenario.onCable ?? 1);
    this.firmware = scenario.firmware ?? 0x25;
    this.softwareType = scenario.softwareType ?? 0;
    this.skin = scenario.skin ?? 66;
    this.copyFails = scenario.copyFails ?? false;
    this.readsFail = scenario.readsFail ?? false;
    this.flashReadFails = scenario.firstFlashReadFails ?? false;
    this.program.set(unpackFirmware(labFile(FILE_700_25)).image, 0x9000);

    // An erased region is the flash as it starts, every byte 0xFF; anything else holds the 2.8, whole or with one byte
    // turned so its checksum fails.
    if (scenario.staged !== 'nothing') {
      const staged = image28();
      if (scenario.staged !== 'image') staged[20] = (staged[20] as number) ^ 0xff;

      this.flash.set(staged, 0);
    }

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

        if (device.flashReadFails) {
          device.flashReadFails = false;
          throw new Error('flash chunk out of sequence');
        }

        return device.flash.slice(address, address + count);
      },
      async readInternalMemory(page, offset, count) {

        device.calls.push(`readInternalMemory 0x${page.toString(16)}`);

        if (device.readsFail && device.calls.includes('requestFirmwareReinstall')) throw new Error('no answer to a read');

        const address = (page - 0xfe) * 0x10000 + offset;

        return device.program.slice(address, address + count);

      },
      async readUpdateStatus() {
        device.calls.push('readUpdateStatus');
        return device.status;
      },
      async stageFirmware(p, image, onProgress) {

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

        // The stage as `HarmonyRemote.stageFirmware` reports it, each stage from 0 to its total: a block at a time for
        // the erase, 32 KiB transfers for the write, and 32 KiB reads for the read back.
        const region = STAGING_REGION[14]!;
        const length = region.end - region.start;

        onProgress?.({
          stage: 'erasing',
          done: 0,
          total: length,
        });

        for (let block = region.start; block < region.end; block += 0x10000) {
          device.flash.fill(0xff, block, block + 0x10000);
          device.calls.push(`erase 0x${block.toString(16)}`);
          onProgress?.({
            stage: 'erasing',
            done: block + 0x10000 - region.start,
            total: length,
          });
          if (block === region.start) device.onErased();
        }

        onProgress?.({
          stage: 'writing',
          done: 0,
          total: image.length,
        });

        for (let at = 0; at < image.length; at += 0x8000) {

          const end = Math.min(image.length, at + 0x8000);

          device.flash.set(image.subarray(at, end), region.start + at);
          onProgress?.({
            stage: 'writing',
            done: end,
            total: image.length,
          });

        }

        onProgress?.({
          stage: 'reading-back',
          done: 0,
          total: length,
        });

        for (let at = 0; at < length; at += 0x8000) {
          onProgress?.({
            stage: 'reading-back',
            done: at + 0x8000,
            total: length,
          });
        }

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

        if (!device.copyFails) {
          device.program.fill(0xff, 0x9000, 0x1ec00);
          device.program.set(device.flash.slice(0, staged.size), 0x9000);
        }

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
  const steps: FirmwareInstallStep[] = [];
  const stopper = new AbortController();

  if (scenario.stop === 'before') stopper.abort();
  if (scenario.stop === 'after-erase') device.onErased = () => stopper.abort();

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

    if (scenario.stop === 'in-keep') stopper.abort();
    if (scenario.keeperFails) throw new Error('the disk is full');

    kept = {
      length: region.length,
      asFound: region.length === before.length && region.every((byte, i) => byte === before[i]),
    };

  };

  let outcome = 'done';
  let result: FirmwareInstallResult | undefined;

  try {
    const { adopted } = scenario;
    const door = adopted === undefined
      ? { unit: scenario.unit ?? 'h700', permittedUnit: identityFor(1) }
      : {
        adopted: {
          model: adopted.model,
          identity: adopted.unit === 0 ? new Uint8Array(64).fill(0xee) : identityFor(adopted.unit ?? 1),
          firmware: adopted.firmware,
        },
      };

    result = await installFirmware({
      ...door,
      ...(scenario.file === undefined ? {} : { firmwareFile: labFile(scenario.file) }),
      ...(scenario.notAFirmwareFile ? { firmwareFile: new TextEncoder().encode('not a zip') } : {}),
      open,
      ...(scenario.noKeeper ? {} : { keepBackup }),
      line: (text) => lines.push(text),
      commit: scenario.commit ?? true,
      returnWithin: 20_000,
      wait: async () => undefined,
      ...(scenario.stop === undefined ? {} : { stop: stopper.signal }),
      onStep: (at) => {
        steps.push(at);
        if (scenario.stepThrows) throw new Error('the screen failed');
      },
    });
  } catch (error) {
    if (error instanceof FirmwareInstallStopped) outcome = `stopped: ${error.message}`;
    else if (error instanceof FirmwareInstallRefusal) outcome = `refused: ${error.message}`;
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
    stagedThe28: device.flash.slice(0, 0x20000).every((byte, i) => byte === expected[i]),
    steps,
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
