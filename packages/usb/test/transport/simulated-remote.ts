/**
 * A pretend remote on the command protocol, for the tests that run a `HarmonyRemote` method whole:
 * `remote-reads.test.ts` in its own process and `../write/remote-writes-run.ts` in a process started with flags.
 *
 * It answers the way the protocol is documented to, `reference/usb-protocol/commands.md`: a version block, flash
 * read in chunks with their sequence bytes and closed by an acknowledgement, the update status byte read and
 * written, the hardware feature read, a settings write appended to the store the way the firmware appends, and
 * the restart, which it answers with nothing. **It keeps a log of every request in words and the reports
 * themselves**, since what a method sends, in which order, is what a real remote would have seen.
 *
 * **Where a block of memory sits is the test's to say, never read out of the library**: a test places the identity
 * block at the address it expects the method to ask, as a number written in the test. A pretend remote that looked
 * the address up in the same table the method uses would agree with any table.
 *
 * Nothing here opens anything: it is an object with three methods, handed to `HarmonyRemote` in place of a
 * transport, unguarded as every stand in transport of these tests is.
 */
import {
  ACK,
  ESCAPE,
  FLASH_DATA,
  GET_VERSION,
  READ_FLASH,
  READ_MISC,
  SETTINGS_WRITE,
  WRITE_MISC,
  encodeVersionBlock,
  nextFlashSequence,
  nibbleForPayloadLength,
  payloadLengthForNibble,
} from '../../src/internal.ts';
import type { Transport } from '../../src/transport.ts';

/** Bytes the remote holds from an address on, as `READ_FLASH` names it: the top byte selects the memory. */
export interface PlacedBytes {
  readonly at: number;
  readonly bytes: Uint8Array;
}

/** What the pretend remote is and holds, and the ways it can be made to answer wrongly. */
export interface SimulatedRemoteOptions {
  /** The architecture and the rest of the version block it states. */
  readonly architecture: number;
  /** The firmware byte, `0x28` for 2.8. */
  readonly firmware?: number;
  /** 0 running its application, 4 in safe mode. */
  readonly softwareType?: number;
  /** What it holds; every byte nothing was placed on reads `0xFF`. */
  readonly memory: readonly PlacedBytes[];
  /** The update status byte it starts with. */
  readonly status?: number;
  /** The two bytes it answers a hardware feature read with, per detail. */
  readonly hardwareFeature?: Readonly<Record<number, readonly [number, number]>>;
  /** Keep the status byte as it was whatever is written to it. */
  readonly statusKept?: boolean | undefined;
  /** Acknowledge a status write as this command and not as `WRITE_MISC`. */
  readonly statusAcknowledgedAs?: number | undefined;
  /** Answer the write of this setting with this return code, writing nothing. */
  readonly settingFails?: {
    readonly setting: number;
    readonly code: number;
  } | undefined;
  /** Echo this selector on a `READ_MISC` reply, whichever was asked. */
  readonly echoesSelector?: number;
  /** Answer a `READ_MISC` with a bare acknowledgement and no value. */
  readonly answersMiscWithAnAck?: boolean;
}

/** The pretend remote: its transport, what it was sent, and what it holds now. */
export interface SimulatedRemote {
  readonly transport: Transport;
  /** Every request in words, in the order sent. */
  readonly log: string[];
  /** Every report as sent. */
  readonly written: Uint8Array[];
  /** The update status byte now. */
  status(): number;
  /** `count` bytes it holds at `address` now. */
  held(address: number, count: number): Uint8Array;
}

/** The chunk sizes a flash read answers in: the largest that fits what is left, as the firmware picks them. */
const CHUNK_SIZES = [62, 30, 14, 6, 5, 4, 3, 2, 1];

const hex = (value: number): string => `0x${value.toString(16)}`;

export function simulatedRemote(options: SimulatedRemoteOptions): SimulatedRemote {

  const log: string[] = [];
  const written: Uint8Array[] = [];
  const queue: Uint8Array[] = [];

  // One sparse memory by full address. A write to it, the settings append, lands in the same cells a read
  // serves, so a read back after a write shows what the write did.
  const cells = new Map<number, number>();

  for (const placed of options.memory) {
    placed.bytes.forEach((byte, offset) => cells.set(placed.at + offset, byte));
  }

  let status = options.status ?? 0;

  const held = (address: number, count: number): Uint8Array =>
    Uint8Array.from({ length: count }, (_, offset) => cells.get(address + offset) ?? 0xff);

  const reply = (...bytes: number[]): void => {
    const report = new Uint8Array(64);

    report.set(bytes);
    queue.push(report);
  };

  const stream = (address: number, count: number): void => {
    const bytes = held(address, count);
    let sequence: number | undefined;
    let at = 0;

    while (at < count) {
      const size = CHUNK_SIZES.find((candidate) => candidate <= count - at) as number;

      sequence = sequence === undefined ? 1 : nextFlashSequence(sequence);
      reply(FLASH_DATA | nibbleForPayloadLength(size + 1), sequence, ...bytes.subarray(at, at + size));
      at += size;
    }

    reply(ACK, READ_FLASH);
  };

  // The settings store's first block, where an append lands: the first record from offset 4 whose setting
  // byte is erased takes the setting and the value. A setting that already holds the value is answered as
  // written and appends nothing, as the firmware's append does.
  const appendSetting = (setting: number, value: number): void => {
    const store = 0xffec00;
    let latest = 0xff;
    let free = 4;

    while (free < 0x400 && (cells.get(store + free) ?? 0xff) !== 0xff) {
      if (cells.get(store + free) === setting) latest = cells.get(store + free + 1) as number;
      free += 2;
    }

    if (latest === value) return;

    cells.set(store + free, setting);
    cells.set(store + free + 1, value);
  };

  const transport: Transport = {
    async write(report: Uint8Array): Promise<void> {
      written.push(new Uint8Array(report));

      const first = report[0] as number;
      const code = first & 0xf0;
      const payload = report.subarray(1, 1 + payloadLengthForNibble(first & 0x0f));
      const [a, b, c, d, e] = payload as unknown as [number, number, number, number, number];

      if (code === GET_VERSION && payload.length === 0) {
        log.push('version');
        reply(0x28, ...encodeVersionBlock({
          firmware: options.firmware ?? 0,
          architecture: options.architecture,
          softwareType: options.softwareType ?? 0,
        }));
      } else if (code === GET_VERSION && a === SETTINGS_WRITE) {
        log.push(`setting ${hex(c)} = ${hex(d)}`);

        const failing = options.settingFails?.setting === c;

        if (!failing) appendSetting(c, d);
        reply(0xf0, 0x11, SETTINGS_WRITE, failing ? 0x04 : 0x01, 0x01, 0x01, failing ? options.settingFails!.code : 0);
      } else if (code === READ_FLASH) {
        const address = (a << 16) | (b << 8) | c;
        const count = (d << 8) | e;

        log.push(`read ${hex(address)} ${count}`);
        stream(address, count);
      } else if (code === WRITE_MISC) {
        log.push(`write misc ${[...payload].map(hex).join(' ')}`);
        if (!options.statusKept) status = c;
        reply(ACK, options.statusAcknowledgedAs ?? WRITE_MISC);
      } else if (code === READ_MISC) {
        log.push(`read misc ${[...payload].map(hex).join(' ')}`);

        if (options.answersMiscWithAnAck) {
          reply(ACK, READ_MISC);
        } else if (a === 0x06) {
          reply(0xc2, options.echoesSelector ?? a, status);
        } else {
          const [high, low] = options.hardwareFeature?.[(b << 8) | c] ?? [0, 0];

          reply(0xc2, options.echoesSelector ?? a, high, low);
        }
      } else if (code === ESCAPE) {
        // The restart: the remote goes away and answers nothing.
        log.push(`escape ${hex(a)}`);
      } else {
        log.push(`unexpected ${hex(first)}`);
      }
    },
    async read(): Promise<Uint8Array | undefined> {
      return queue.shift();
    },
    async close(): Promise<void> {},
  };

  return {
    transport,
    log,
    written,
    status: () => status,
    held,
  };

}

/**
 * An identity block in the shape a remote's is: `0xEE` where the field named the serial is, which is what every
 * unit read carries, and a GUID pair made from `seed`, which is what tells two units apart.
 */
export function unitBlock(seed: number): Uint8Array {

  const block = new Uint8Array(64).fill(0);

  block.fill(0xee, 0, 16);
  for (let i = 16; i < 48; i += 1) block[i] = (seed * 31 + i * 7 + 1) & 0xff;

  return block;

}
