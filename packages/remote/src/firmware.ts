/**
 * **A remote's firmware saved as a file of its own**: the application the remote runs, read off it, cut at the length
 * its own header states and checked whole by that header's checksum, so the file holds the firmware and nothing of the
 * person's setup. Read only: the reader this takes has no write method, and every read is one the configuration read
 * and the bench's region reads already send.
 *
 * **What it is for.** An application keeps it beside a whole backup of a remote, on the person's own machine, as an
 * extra; neither this library nor an application ever uploads one. Putting firmware back on a remote is another matter
 * entirely, decision 18, and nothing here writes.
 *
 * **Where the application is, per architecture**, `FIRMWARE_PLACES`, `reference/architectures/harmony-one/firmware.md`
 * and `reference/architectures/harmony-600-650-700/firmware.md`, "Saving the firmware as a file":
 *
 * * the Harmony One keeps it in external flash from `0x020000`, the ordinary flash read reaching it, and its
 *   configuration starts at `0x040000`, so the place ends there;
 * * the Harmony 600, 650, 665 and 700 keep it in the processor's own flash from program address `0x9000`, page `0xFE`
 *   running on into page `0xFF`, read through the internal memory read; the place ends at `0x1EC00`, where the settings
 *   store begins and where the remote's own install stops any copy, with the identity block above it at `0x1F400`. The
 *   staging region in external flash is no copy of what runs: nothing of one on the 650 and 665, and on the 700 the
 *   image last staged.
 *
 * **Why the place's end is a refusal and not a clip.** A header stating a length past the place would have the read
 * take the settings store or the identity block, the person's own data, into a file meant to hold firmware alone. So
 * such a header is refused before the image is read, and an image that ends inside the place never reaches either.
 *
 * **Why an image that does not verify is refused rather than handed back.** The header's checksum is the remote's own
 * test of an application: its safe mode image installs nothing that fails it. A Harmony 700 that arrived stuck in safe
 * mode held 2.5 at `0x9000` with one page differing from the image staged beside it, and that copy failed until the
 * reinstall. A file kept as firmware that the remote itself would not run is worse than no file.
 *
 * **The odd read hazard.** An internal memory read of an odd count never finishes on these remotes; every count here
 * is even, the image's length rounded up and the rounding cut off again, and `readInternalMemory` refuses an odd one
 * whatever this module asks.
 *
 * **Which models**: the Harmony One and the Harmony 600, 650, 665 and 700 through `readFirmware`, each read and
 * verified on a unit; the Harmony 300 and 350 through `readFileFamilyFirmware`, over the file protocol, whose two
 * units' applications were read the same way and verify; the Touch's firmware is not read, and the Harmony 525, 515,
 * 885, 785 and 880 are not built.
 *
 * @privateRemarks
 * No requirement names the save yet; R69 to R71 are the firmware's state and its install.
 */
import {
  FILE_FAMILY_FIRMWARE_PATH,
  checkFirmwareImage,
  readFile,
  readSysInfo,
} from '@freeharmony-sdk/usb/internal';
import type { Transport } from '@freeharmony-sdk/usb';
import { architectureFromVersion, readVersion } from '@freeharmony-sdk/usb/protocol';
import { readFlashWindow, type FlashWindowReader, type WindowRetry } from '@freeharmony-sdk/usb/readwindow';

/** What a firmware read needs of a remote, and nothing more: no write method is on it. */
export interface FirmwareReader {
  /** The version block, as `HarmonyRemote.getVersion` gives it. */
  getVersion(): Promise<Uint8Array>;
  /** Bytes of flash, as `HarmonyRemote.readFlash` gives them. */
  readFlash(address: number, count: number): Promise<Uint8Array>;
  /** Bytes of the processor's own flash, page `0xFE` or `0xFF`, as `HarmonyRemote.readInternalMemory` gives them. */
  readInternalMemory(subSelector: 0xfe | 0xff, offset: number, count: number): Promise<Uint8Array>;
}

/** Where an architecture keeps the application it runs. */
export interface FirmwarePlace {
  /** Which memory: external flash, read by its address, or the processor's own, read by page and offset. */
  readonly memory: 'external' | 'internal';
  /** Where the application's header is: a flash address, or a program address in the processor's own flash. */
  readonly start: number;
  /** Where the place ends, in the same space; an image stating a length past it is refused. */
  readonly end: number;
}

/**
 * **Where each architecture keeps its application**, by the architecture its version block reports: 12 the Harmony
 * One, 14 the Harmony 600, 650, 665 and 700. The reference's firmware pages hold the reads behind each.
 */
export const FIRMWARE_PLACES: Readonly<Record<number, FirmwarePlace>> = {
  12: {
    memory: 'external',
    start: 0x020000,
    end: 0x040000,
  },
  14: {
    memory: 'internal',
    start: 0x9000,
    end: 0x1ec00,
  },
};

/** A remote's firmware, read and verified. */
export interface SavedFirmware {
  /** The architecture the remote reported, which chose the place. */
  readonly architecture: number;
  /** The firmware version the remote's version block reports, which in safe mode is safe mode's own. */
  readonly reported: string;
  /** The skin the remote's version block reports, which names the model a firmware file is for. */
  readonly skin: number;
  /** The version the image's own header states. */
  readonly version: string;
  /** The image, exactly the length its header states, its checksum verifying. */
  readonly bytes: Uint8Array;
}

/** What a firmware read may be told. */
export interface FirmwareReadOptions {
  /** How many bytes one read asks for; even, and at most what a page holds past an offset. Default 16384. */
  chunkBytes?: number;
  /** Told each time a read is asked again after it went unanswered. */
  onRetry?: (retry: WindowRetry) => void;
  /** Told after each read, with the bytes read so far and the image's length. */
  onProgress?: (read: number, total: number) => void;
}

/** A read refused before the image is read: a model whose firmware this does not read, or a header past its place. */
export class FirmwareReadRefusal extends Error {}

/** An image read whole that is no firmware the remote would run: its header's checksum does not verify. */
export class FirmwareCheckError extends Error {}

/** The default size of one read, the configuration read's. */
const DEFAULT_CHUNK_BYTES = 16384;

/** What a header probe reads: the ten bytes the header has, rounded up to an even count with room to spare. */
const HEADER_PROBE = 16;

/** A page of the processor's own flash, and the highest offset its read accepts. */
const PAGE_BYTES = 0x10000;
const INTERNAL_OFFSET_MAX = 0xffc0;

/** The first page of the processor's own flash, which program address 0 is in. */
const FIRST_PAGE = 0xfe;

/**
 * A reader of a place's addresses for the window read: external flash as it is, the processor's own by program address,
 * split into its page and the offset within it.
 */
function placeReader(
  reader: FirmwareReader,
  place: FirmwarePlace,
): FlashWindowReader {

  if (place.memory === 'external') return { readFlash: (address, count) => reader.readFlash(address, count) };

  return {
    readFlash: (address, count) => {

      const page = FIRST_PAGE + Math.floor(address / PAGE_BYTES);
      const offset = address % PAGE_BYTES;

      return reader.readInternalMemory(page as 0xfe | 0xff, offset, count);

    },
  };

}

/**
 * The reads that cover `count` bytes from `start`: each at most `chunk` bytes and even, and in the processor's own flash
 * none crossing a page and none starting past the highest offset a read accepts.
 */
function readsOf(
  place: FirmwarePlace,
  count: number,
  chunk: number,
): { address: number; count: number }[] {

  const reads: { address: number; count: number }[] = [];
  let address = place.start;
  const end = place.start + count;

  while (address < end) {

    let size = Math.min(chunk, end - address);
    if (place.memory === 'internal') {

      const offset = address % PAGE_BYTES;
      size = Math.min(size, PAGE_BYTES - offset);

      // No read may start past the highest offset, so where the next one would, this one runs on to the page's end.
      if (address + size < end && offset + size > INTERNAL_OFFSET_MAX) {
        size = Math.min(PAGE_BYTES - offset, end - address);
      }
    }

    reads.push({ address, count: size });
    address += size;

  }

  return reads;

}

/**
 * **Read a remote's firmware off it**, `SavedFirmware`: its version first, which says where the application is,
 * `FIRMWARE_PLACES`; then the image's header; then the image, at the length the header states. Refused with
 * `FirmwareReadRefusal` after the version where the model's place is not known, and after the header where it has no
 * header or states a length past the place; `FirmwareCheckError` where the image read whole does not verify.
 */
export async function readFirmware(
  reader: FirmwareReader,
  options: FirmwareReadOptions = {},
): Promise<SavedFirmware> {

  const saved = await readImage(
    reader,
    FIRMWARE_PLACES,
    'its firmware',
    options,
  );

  if (saved === undefined) throw new FirmwareReadRefusal('no firmware header where the application starts');

  return saved;

}

/**
 * **Where each architecture keeps a stored copy of firmware**, the copy its repair mode can put back on its own, by the
 * architecture its version block reports:
 *
 * * 12, the Harmony One: external flash from `0x3D0000`, the 128 KiB its safe mode copies to `0x020000` on an install,
 *   and where Logitech's client writes a new application, `reference/architectures/harmony-one/firmware.md`,
 *   "Installing an application";
 * * 14, the Harmony 600, 650, 665 and 700: the staging region in external flash, which the remote installs from and
 *   which keeps the image after the install. What it holds differs per remote: the Harmony 600 comes with its own 0.2
 *   there, the Harmony 650 and 665 with nothing, and a remote firmware was installed on keeps that firmware,
 *   `reference/architectures/harmony-600-650-700/firmware.md`, "Installing firmware".
 *
 * The Harmony 300 and 350 can hold a staged copy too, which no read over USB reaches.
 */
export const STORED_FIRMWARE_PLACES: Readonly<Record<number, FirmwarePlace>> = {
  12: {
    memory: 'external',
    start: 0x3d0000,
    end: 0x3f0000,
  },
  14: {
    memory: 'external',
    start: 0x000000,
    end: 0x020000,
  },
};

/**
 * **Read the copy of firmware a remote keeps for its repair mode**, `SavedFirmware`, or undefined where it keeps none:
 * so an application knows, before it offers a repair, which version the repair would put back, and can choose a reset
 * instead. Read only, the same reads as `readFirmware` at the place `STORED_FIRMWARE_PLACES` gives. Undefined where no
 * firmware header stands there; refused with `FirmwareReadRefusal` for a model whose stored copy is not read and for a
 * header stating a length past the place, and with `FirmwareCheckError` for a copy that does not verify. A Harmony
 * 600, 650, 665 or 700 would not install such a copy either; a Harmony One's safe mode copies it without a check and
 * would be left with an application that does not start, so a repair is offered on a copy that verifies alone.
 */
export async function readStoredFirmware(
  reader: FirmwareReader,
  options: FirmwareReadOptions = {},
): Promise<SavedFirmware | undefined> {
  return readImage(
    reader,
    STORED_FIRMWARE_PLACES,
    'a stored copy of its firmware',
    options,
  );
}

/**
 * The image at the place `places` gives for the remote's architecture, read and verified; undefined where no firmware
 * header stands there.
 */
async function readImage(
  reader: FirmwareReader,
  places: Readonly<Record<number, FirmwarePlace>>,
  what: string,
  options: FirmwareReadOptions,
): Promise<SavedFirmware | undefined> {

  const { chunkBytes = DEFAULT_CHUNK_BYTES, onRetry, onProgress } = options;
  if (chunkBytes <= 0 || chunkBytes % 2 !== 0) throw new RangeError(`a read of ${chunkBytes} bytes; ask for an even number`);

  const version = await reader.getVersion();
  const architecture = architectureFromVersion(version);
  const place = architecture === undefined ? undefined : places[architecture];
  if (architecture === undefined || place === undefined) {
    throw new FirmwareReadRefusal(
      `the remote reports architecture ${String(architecture)}, and where it keeps ${what} is not built`,
    );
  }

  const window = placeReader(reader, place);
  const head = await readFlashWindow(
    window,
    place.start,
    HEADER_PROBE,
    onRetry,
  );

  const stated = checkFirmwareImage(head.bytes);
  if (!stated.hasMagic) return undefined;

  const room = place.end - place.start;
  if (stated.size < HEADER_PROBE) throw new FirmwareReadRefusal(`the header states ${stated.size} bytes, too few for an image`);

  if (stated.size > room) {
    throw new FirmwareReadRefusal(
      `the header states ${stated.size} bytes, past the ${room} the place holds before the remote's own data`,
    );
  }

  // An even count, so no internal read is odd; the rounding is cut off again below.
  const even = stated.size + (stated.size % 2);
  const image = new Uint8Array(even);
  let read = 0;
  for (const one of readsOf(place, even, chunkBytes)) {

    const part = await readFlashWindow(
      window,
      one.address,
      one.count,
      onRetry,
    );

    image.set(part.bytes, one.address - place.start);
    read += one.count;
    onProgress?.(Math.min(read, stated.size), stated.size);

  }

  const bytes = image.slice(0, stated.size);
  const check = checkFirmwareImage(bytes);
  if (!check.verifies) {
    throw new FirmwareCheckError(
      `the image of ${stated.size} bytes, version ${check.version}, does not verify: its header states checksum `
        + `0x${check.storedChecksum.toString(16)} and the bytes give 0x${check.computedChecksum.toString(16)}`,
    );
  }

  const reading = readVersion(version);

  return {
    architecture,
    reported: reading.firmware,
    skin: reading.skin,
    version: check.version,
    bytes,
  };

}

/** The architecture a Harmony 300 or 350 states in its identity file, `0x10`. */
const FILE_FAMILY_ARCHITECTURE = 16;

/**
 * The bytes at the end of a Harmony 300 or 350 application the remote does not serve: its open for reading states the
 * header's length field as the size, which is the image's length less 8, and in Logitech's package for the Harmony 350
 * those eight are `0xFF`, `reference/architectures/harmony-300-350/firmware.md`.
 */
const UNSERVED_TAIL = 8;

/**
 * **Read a Harmony 300's or 350's firmware off it**, `SavedFirmware`, over the file protocol: the identity file first,
 * then the application as the file `/fw/normalmode`, `FILE_FAMILY_FIRMWARE_PATH`, completed with the eight bytes the
 * remote does not serve as `0xFF` and refused unless its header's checksum then verifies. Logitech's package holds those
 * eight as `0xFF`, and a Harmony 300's and a 350's applications read off them verify that way, so a checksum that verifies is the image whole;
 * one that does not is refused with `FirmwareCheckError`, never handed back with a guess at its end.
 *
 * Refused with `FirmwareReadRefusal`, before the firmware file is opened, for a remote whose identity file states
 * another architecture, and for one in safe mode, `fw_type` 4: safe mode is a program of its own on the same product
 * id, and its open of the file is not read. Read only: the transport is the file protocol's guarded one, which opens
 * the name for reading on the Harmony 300 and 350's product id alone, `INERT_PATHS_OF_PRODUCT`.
 *
 * `reported` is the version the identity file states, `fw_ver`, and `skin` its skin, which on a Harmony 300 names the
 * family's base skin and not a unit's regional one.
 */
export async function readFileFamilyFirmware(
  transport: Transport,
  options: FirmwareReadOptions = {},
): Promise<SavedFirmware> {

  const { onProgress } = options;

  const sysinfo = await readSysInfo(transport);
  const architecture = Number(sysinfo.get('arch'));
  const type = sysinfo.get('fw_type');

  if (architecture !== FILE_FAMILY_ARCHITECTURE) {
    throw new FirmwareReadRefusal(
      `the remote states architecture ${sysinfo.get('arch') ?? 'none'}, not the Harmony 300 and 350's 0x10`,
    );
  }

  if (type === undefined || Number(type) !== 0) {
    throw new FirmwareReadRefusal(
      `the remote states firmware type ${type ?? 'none'}, not the application's 0: in safe mode, type 4, what an open `
        + 'of its firmware file does is not read, so it is not opened',
    );
  }

  const served = await readFile(transport, FILE_FAMILY_FIRMWARE_PATH, {
    onProgress: (progress) => onProgress?.(progress.done, progress.total + UNSERVED_TAIL),
  });

  if (served.length < HEADER_PROBE) throw new FirmwareReadRefusal(`the remote served ${served.length} bytes, too few for an image`);

  const stated = checkFirmwareImage(served);
  if (!stated.hasMagic) throw new FirmwareReadRefusal('no firmware header at the start of the file the remote served');

  if (stated.size !== served.length + UNSERVED_TAIL) {
    throw new FirmwareReadRefusal(
      `the header states ${stated.size} bytes and the remote served ${served.length}, where it serves the length `
        + `less ${UNSERVED_TAIL}`,
    );
  }

  const bytes = new Uint8Array(stated.size).fill(0xff);
  bytes.set(served, 0);

  const check = checkFirmwareImage(bytes);
  if (!check.verifies) {
    throw new FirmwareCheckError(
      `the image of ${stated.size} bytes, version ${check.version}, does not verify with its last ${UNSERVED_TAIL} `
        + `bytes as 0xFF: its header states checksum 0x${check.storedChecksum.toString(16)} and the bytes give `
        + `0x${check.computedChecksum.toString(16)}`,
    );
  }

  onProgress?.(stated.size, stated.size);

  return {
    architecture,
    reported: sysinfo.get('fw_ver') ?? '',
    skin: Number(sysinfo.get('skin')),
    version: check.version,
    bytes,
  };

}
