/**
 * A pretend remote of the compiled families, the Harmony One, 600, 650, 700 and 885, for the configuration
 * write's tests.
 *
 * **What it is and is not.** It stands where `HarmonyRemote` stands, with the methods the write calls, over an
 * array of flash, and keeps every call in `calls` so a test can say in which order things reached the cable.
 * It does not speak the protocol: `HarmonyRemote` and the guarded transport under it are tested by
 * `packages/usb`, and what this exercises is the sequence above them. **The rails are real**: each method that
 * changes the remote asserts the rail its `HarmonyRemote` counterpart asserts, on the permission the write
 * built, so a permission that would not pass on hardware does not pass here either:
 *
 * * `eraseFlash`, `assertEraseAllowed`
 * * `writeFlash`, `assertFlashWriteAllowed`
 * * `invalidateCachedRegions`, `assertInvalidateAllowed`
 * * `resetDevice`, `assertResetAllowed`
 *
 * Flash behaves as flash in the one way the write depends on: an erase sets a block to `0xff`, and a write
 * can only clear bits. Not a test file itself, so the runner does not pick it up; it is imported by
 * `write-config-run.ts`, including in the process that runs with the write flags set.
 */
import { encodeVersionBlock, IDENTITY_BYTES, IDENTITY_FIELDS, payloadLengthForNibble } from '@freeharmony-sdk/usb/internal';
import { reportCount } from '@freeharmony-sdk/usb/write';
import {
  ERASE_BLOCK_SIZE,
  assertEraseAllowed,
  assertFlashWriteAllowed,
  assertInvalidateAllowed,
  assertResetAllowed,
  type WritePermission,
} from '@freeharmony-sdk/usb/rails';

/**
 * **The data lengths a read's answer comes back in**, largest first: a chunk's payload is one a length nibble states,
 * `payloadLengthForNibble`, and its first byte is the sequence, so a full chunk carries 62 and the others 30, 14 and 6
 * down to 1, `reference/usb-protocol/commands.md`, "What a read sends back".
 */
const READ_CHUNK_DATA = [...new Set(Array.from({ length: 16 }, (_, nibble) => payloadLengthForNibble(nibble) - 1))]
  .filter((length) => length > 0)
  .sort((a, b) => b - a);

/**
 * How many reports a read of `count` bytes comes back in: its chunks, then its acknowledgement.
 *
 * **The chunks are taken greedily from the largest, and that is inferred for the last few.** That a full chunk
 * carries 62 and that a short one is the literal length is measured, 256 bytes as 62, 62, 62, 62, 6 and 2; that a
 * remainder of 14 or more comes back as a chunk of 30 or 14 rather than in steps of 6 is concordance's read map and
 * not a measurement. A read of the write's own size, 3150 bytes, is fifty full chunks and a remainder of 50, which
 * the greedy rule sends as three and steps of 6 as nine, so the count of an answer is right to within six reports per
 * read of that size.
 */
export function readAnswerReports(count: number): number {

  let left = count;
  let reports = 1;
  for (const length of READ_CHUNK_DATA) {
    reports += Math.floor(left / length);
    left %= length;
  }

  return reports;

}

/** An identity block with a unit's own bytes in it, as `rails.test.ts` makes one: seed 1 is the recorded unit. */
export function identityFor(seed: number): Uint8Array {
  const block = new Uint8Array(IDENTITY_BYTES).fill(0);
  block.fill(0xee, IDENTITY_FIELDS.serial, IDENTITY_FIELDS.guidA);
  for (let i = 0; i < 0x20; i += 1) block[IDENTITY_FIELDS.guidA + i] = (seed * 31 + i * 7 + 1) & 0xff;
  return block;
}

export interface FakeClassicRemoteOptions {
  readonly architecture: number;
  /** The version block's first field, the firmware build as two nibbles: `0x34` is 3.4. */
  readonly firmware: number;
  /** The whole flash, from address 0. */
  readonly flash: Uint8Array;
  /**
   * The flash part's id the version block states, manufacturer first as `readVersion` prints it: the Harmony One's
   * part, `1F:C8`, unless given.
   */
  readonly flashId?: readonly [number, number];
  readonly identity: Uint8Array;
  /** What data memory answers, by address, or for every address; 0 elsewhere. */
  readonly ram?: Readonly<Record<number, number>> | ((address: number) => number);
  /** The skin the version block states, which an adoption reads the model by; 0 where a test does not need it. */
  readonly skin?: number;
  /** The version block's software type: 0, the application, when absent; 4 is safe mode. */
  readonly softwareType?: number;
  /** What the settings store answers, by setting; erased, `0xFF`, elsewhere. */
  readonly settings?: Readonly<Record<number, number>>;
  /**
   * The battery the hardware feature read's battery detail answers, in millivolts. Absent, that read fails, as a read
   * the remote does not answer does, so a test that gives none runs a sync over a battery it could not read.
   */
  readonly battery?: number;
}

export class FakeClassicRemote {
  /** Every call, in order, with consecutive reads of one kind folded into one entry. */
  readonly calls: string[] = [];
  /** Every flash read, unfolded, by its address and count, so a test can say how much was read and where. */
  readonly reads: { readonly address: number; readonly count: number }[] = [];
  /**
   * The reports the flash commands put on the cable, both ways: what `HarmonyRemote` sends for each, a read's request,
   * an erase's, a write's announce, data packets and done, and what the remote answers, a read's chunks and its
   * acknowledgement, an erase's and a write's acknowledgement. The few other commands of a write, the version, the
   * identity, the drop and the restart, are not counted: a sync sends each of them once on either path.
   */
  readonly reports = { sent: 0, answered: 0 };
  readonly flash: Uint8Array;
  closed = false;

  private readonly options: FakeClassicRemoteOptions;

  constructor(options: FakeClassicRemoteOptions) {
    this.options = options;
    this.flash = options.flash;
  }

  private note(call: string): void {
    if (this.calls.at(-1) !== call) this.calls.push(call);
  }

  async drainLeftovers(): Promise<void> {
    this.note('drainLeftovers');
  }

  async getVersion(): Promise<Uint8Array> {
    this.note('getVersion');
    return encodeVersionBlock({
      architecture: this.options.architecture,
      firmware: this.options.firmware,
      flash: this.options.flashId ?? [0x1f, 0xc8],
      skin: this.options.skin ?? 0,
      softwareType: this.options.softwareType ?? 0,
    });
  }

  async readUnitIdentity(): Promise<Uint8Array> {
    this.note('readUnitIdentity');
    return Uint8Array.from(this.options.identity);
  }

  async readRam(address: number): Promise<number> {
    this.note(`readRam 0x${address.toString(16)}`);
    const ram = this.options.ram;
    if (typeof ram === 'function') return ram(address);
    return ram?.[address] ?? 0;
  }

  async readSetting(setting: number): Promise<number> {
    this.note('readSetting');
    return this.options.settings?.[setting] ?? 0xff;
  }

  async readHardwareFeature(detail: number): Promise<Uint8Array> {

    this.note(`readHardwareFeature ${detail}`);

    const battery = this.options.battery;
    if (detail !== 1 || battery === undefined) throw new Error(`this stand in answers no hardware feature detail ${detail}`);

    return Uint8Array.of(battery >> 8, battery & 0xff);

  }

  async readFlash(address: number, count: number): Promise<Uint8Array> {
    this.note('readFlash');
    this.reads.push({ address, count });
    this.reports.sent += 1;
    this.reports.answered += readAnswerReports(count);
    if (address < 0 || address + count > this.flash.length) throw new Error(`a read past the flash at 0x${address.toString(16)}`);
    return this.flash.slice(address, address + count);
  }

  async eraseFlash(p: WritePermission, address: number): Promise<void> {
    assertEraseAllowed(p, address);
    this.note(`eraseFlash 0x${address.toString(16)}`);
    this.reports.sent += 1;
    this.reports.answered += 1;
    const size = ERASE_BLOCK_SIZE[this.options.architecture] as number;
    this.flash.fill(0xff, address, address + size);
  }

  async writeFlash(p: WritePermission, address: number, data: Uint8Array): Promise<void> {
    assertFlashWriteAllowed(p, address, data.length);
    this.note('writeFlash');
    this.reports.sent += reportCount([{ length: data.length }]);
    this.reports.answered += 1;
    for (let i = 0; i < data.length; i += 1) this.flash[address + i]! &= data[i]!;
  }

  async invalidateCachedRegions(p: WritePermission): Promise<void> {
    assertInvalidateAllowed(p);
    this.note('invalidateCachedRegions');
  }

  async resetDevice(p: WritePermission): Promise<void> {
    assertResetAllowed(p);
    this.note('resetDevice');
  }

  async close(): Promise<void> {
    this.note('close');
    this.closed = true;
  }
}
