/**
 * Reading a whole config off a remote, bounded by the config rather than by the region.
 *
 * The naive read is "the config region is 3840 KiB, read 3840 KiB". The config is not that big and
 * the container says so itself: `end_addr` at offset 4 is the absolute flash address of the
 * trailing end marker, so sixteen bytes at the base give the exact length before the bulk read
 * starts. On the Harmony One that is `0x1D867C` minus `0x040000` plus four for the marker, 1672832
 * bytes; on the Harmony 600 `0x0E4361` minus `0x030000` plus four, 738149. Both are the known file
 * sizes to the byte, so this is arithmetic that has already been checked twice rather than a guess.
 *
 * The length also checks itself. If the marker is not sitting at `end_addr` when the read finishes,
 * either the read is wrong or the config is damaged, and either way nothing should be filed.
 */
import {
  bytes as byteUtil,
  FAMILIES,
  OurRecordError,
  ourRecord,
  parse,
  TRAILER_CHECKSUM_OFFSET,
  trailerChecksum,
  type Container,
  type Family,
  type OurRecord,
  type OurRecordOfAnotherVersion,
} from '@freeharmony-sdk/config/internal';
// The subpath rather than the barrel, deliberately: `readwindow.ts` imports nothing, and this module is
// consumed on its own as `@freeharmony-sdk/remote/read` precisely so that the read comes without the transport.
import { MAX_WINDOW_RETRIES, readFlashWindow, type WindowRetry } from '@freeharmony-sdk/usb/readwindow';

// The read's own limit on retries, offered beside the read so that a caller of the read alone finds it here. The
// value lives once, in the USB package, beside the loop it bounds.
export { MAX_WINDOW_RETRIES };

/**
 * What a config read needs from a remote, and deliberately nothing more.
 *
 * Narrower than `HarmonyRemote` on purpose. It makes the pipeline testable against a plain object
 * that serves bytes from a file, and it means this module cannot reach a write path even by
 * mistake, because no write method exists on the type it holds.
 */
export interface ConfigReader {
  getVersion(): Promise<Uint8Array>;
  readFlash(address: number, count: number): Promise<Uint8Array>;
}

/** Everything that differs between the kinds of remote a configuration is read off, one profile per product id. */
export interface RemoteProfile {
  readonly productId: number;
  readonly model: string;
  readonly architecture: number;
  /** The address a `READ_FLASH` command must name to reach the start of the config. */
  readonly configBase: number;
  /** Where the config region ends, in the same space as `configBase`. */
  readonly configEnd: number;
  /**
   * The base the container's **own** pointers count from, when that is not `configBase`.
   *
   * @privateRemarks
   * Two spaces, and on arch 9 they differ by a megabyte: `READ_FLASH` answers at `0x820000` and
   * is silent below `0x800000`, while the container's `end_addr` and every section pointer inside
   * it are `0x02xxxx`. Reading the length as `end_addr - configBase` then gives a negative number,
   * which is how this was found rather than assumed. Defaults to `configBase`, which is what the
   * two bench architectures do. `docs/findings.md` section 76.
   */
  readonly containerBase?: number;
  /**
   * Set when no remote of this model has ever been connected here, so the entry rests on a
   * published report rather than on a measurement. The read still checks itself, because
   * `parseHeader` refuses anything that is not a container, so a wrong base fails loudly.
   */
  readonly unverified?: true;
}

/**
 * What the read knows of each model it reads, by the product id it reports on USB: where its configuration starts
 * and the highest address one may end at. A remote whose product id is not here is refused by `profileFor`.
 */
export const PROFILES: readonly RemoteProfile[] = [
  { productId: 0xc121, model: 'Harmony One', architecture: 12, configBase: 0x040000, configEnd: 0x400000 },
  // **`configEnd` was `0x400000` here until 29 August 2026 and the part is 2 MiB.** It came from
  // concordance's 3904 KiB, which section 88 refuted: the arch 14 firmware refuses every flash
  // address at or above `0x200000`, and four routes agree on the size, the validator's own bound,
  // the `FLASH` field's capacity byte, the part number, and the bench remote. The bound is the
  // architecture's rather than the bench unit's, so it covers a Harmony 700 as well.
  //
  // This value does one job, the plausibility check on a container's declared length below, so the
  // wrong number made that check about twice as loose as it should be on a Harmony 600: a header
  // declaring a length between the real ceiling and the imagined one passed, and the read then
  // walked into addresses the remote refuses. A clean "that length is impossible" became a
  // confusing failure partway through a read.
  { productId: 0xc122, model: 'Harmony 600, 650, 665 or 700', architecture: 14, configBase: 0x030000, configEnd: 0x200000 },
  // **The 525's read base is `0x820000`, and this entry said `0x020000` until a remote was
  // connected on 8 August 2026.** Both numbers are real and they are not the same number: the
  // container's own pointers are `0x02xxxx`, which is the base its `end_addr` recovers and what
  // every offset inside the file means, while `READ_FLASH` will not answer below `0x800000` at
  // all. So bit 23 is part of the command's address on this architecture and absent from the
  // config's, which is the opposite of the note that used to sit here calling it a flag. Measured:
  // `0x010000`, `0x020000` and `0x030000` are silent, `0x820000` returns `AHCM`.
  //
  // The region is still 384 KiB, ending at `0x880000`, because the flash is a 512 KiB 25F040 and
  // base slot 2 puts the log area above the config. `docs/findings.md` section 76.
  { productId: 0xc111, model: 'Harmony 525', architecture: 9, configBase: 0x820000,
    configEnd: 0x880000, containerBase: 0x020000 },
  // **The Harmony 880 and 885 read their configuration at `0x020000`, one address space.** The
  // firmware's `READ_FLASH` takes the three address bytes as a pointer and checks nothing, and the
  // container's own pointers count from the same `0x020000`, so there is no second base as on the
  // 525. Two routes agree on the base: a bench 885 answered `TPTP` there, and the length the header
  // gives against this base equals the file's length on all six arch 8 configurations in the lab,
  // which the test of this table asserts.
  //
  // `configEnd` is `0x1D0000`, where the bootloader copies a staged application from, so nothing
  // above it can be configuration. **That is reasoned, not measured**: no image says where a
  // configuration must end, and the largest configuration here ends at `0x0A1600`. It does one job,
  // the plausibility check on a declared length, and it keeps a region read below the device window
  // at `0x1FE000` that `reference/architectures/harmony-880-885/usb.md` warns about. The 720 and the
  // 880 Pro report other product ids, if they do at all, and get no entry until one is measured.
  { productId: 0xc110, model: 'Harmony 880 or 885', architecture: 8, configBase: 0x020000,
    configEnd: 0x1d0000 },
];

/**
 * A read that cannot go on: a remote the read does not know, a configuration whose header, length, end marker or
 * checksum is wrong, or fewer bytes than were asked for. Nothing is handed back when it is thrown.
 */
export class ReadError extends Error {}

/**
 * The profile for an attached remote, or a refusal that says why.
 *
 * Refusing beats guessing a base address. Reading the wrong address returns bytes that are not a
 * container, which is a confusing failure, and not every Harmony is read here, so an unknown product
 * id is a remote the read does not know yet rather than a fault.
 */
export function profileFor(productId: number): RemoteProfile {
  const found = PROFILES.find((p) => p.productId === productId);
  if (found === undefined) {
    const known = PROFILES.map((p) => `0x${p.productId.toString(16)} ${p.model}`).join(', ');
    // The sentence names no file of this repository, since an application shows it to a person who has none: it says
    // which remotes are read this way, and where the others are listed, `listAttached`'s opener.
    throw new ReadError(
      `no config base known for product id 0x${productId.toString(16)}. Known: ${known}. ` +
        'This library reads no configuration of other remotes this way yet; a Harmony 300, 350 or Touch is opened ' +
        'with openFileBasedRemote, and listAttached says which opener each attached remote takes.',
    );
  }
  return found;
}

/** Enough bytes to hold the magic, `end_addr` and the format word. */
export const HEADER_PROBE = 16;

/**
 * What the first bytes of a configuration state: which container it is, where it ends, its format word, and the
 * length that gives.
 */
export interface ConfigHeader {
  readonly family: Family;
  readonly endAddr: number;
  readonly format: number;
  /** Container length in bytes, end marker included. */
  readonly length: number;
}

/**
 * Read the container header and work out how long the whole thing is.
 *
 * The magic is checked against every known family rather than against `GSPM` alone, so a container
 * from an architecture not read yet still gets a sensible length instead of a refusal.
 */
export function parseHeader(head: Uint8Array, profile: RemoteProfile): ConfigHeader {
  if (head.length < HEADER_PROBE) {
    throw new ReadError(`header probe returned ${head.length} of ${HEADER_PROBE} bytes`);
  }
  const family = FAMILIES.find((f) => byteUtil.ascii(head, 0, 4) === f.magic);
  if (family === undefined) {
    const seen = Array.from(head.subarray(0, 4), (b) => b.toString(16).padStart(2, '0')).join(' ');
    throw new ReadError(
      `no container magic at 0x${profile.configBase.toString(16)}, found ${seen}. ` +
        'Either the remote holds no config or the base address is wrong for this model.',
    );
  }
  const endAddr = byteUtil.u32(head, 4);
  const format = byteUtil.u32(head, 8);
  const length = endAddr - (profile.containerBase ?? profile.configBase) + family.endMarker.length;
  if (length <= HEADER_PROBE || profile.configBase + length > profile.configEnd) {
    throw new ReadError(
      `end_addr 0x${endAddr.toString(16)} gives an implausible length of ${length} bytes ` +
        `for a config based at 0x${profile.configBase.toString(16)}`,
    );
  }
  return { family, endAddr, format, length };
}

/** How far a read is, in bytes, as `ReadOptions.onProgress` is told after every chunk. */
export interface ReadProgress {
  /** Bytes in hand, including the header probe. */
  readonly done: number;
  readonly total: number;
}

/**
 * A configuration read off a remote, checked: the profile it was read with, its header, the remote's version
 * block, and the bytes.
 */
export interface ConfigRead {
  readonly profile: RemoteProfile;
  readonly header: ConfigHeader;
  readonly versionBlock: Uint8Array;
  readonly bytes: Uint8Array;
  readonly durationMs: number;
  /**
   * How many windows had to be asked for again.
   *
   * Reported rather than swallowed: a read that needed retries is still a good read, since every
   * window is verified by the sequence check and the whole file by the end marker and the trailer
   * checksum, but a link that needs them constantly is a fault somebody should see. Zero is the
   * normal value and the one worth noticing when it changes.
   *
   * @privateRemarks
   * Section 223.
   */
  readonly retries: number;
  /**
   * **Our record, as the configuration read carries it**: the document a configuration of ours was built from, by its
   * id and its checksum, its devices' and activities' names with the catalogue devices and types it states, and the
   * FHSDK's version that built it, so an application that reads its own build back finds the document it keeps,
   * `matchRecord`, or takes the remote over with the record's choices offered, `beginTakeover`. A record of a version
   * this build does not read is said to be one, `OurRecordOfAnotherVersion`. Undefined where the configuration carries
   * none, as Logitech's do, and where the codec cannot read the container at all.
   *
   * It says who built the configuration and from what, and never which remote holds it: the same file can sit on two
   * remotes.
   *
   * @privateRemarks
   * Decisions 47, 48 and 52; R3.
   */
  readonly record: OurRecord | OurRecordOfAnotherVersion | undefined;
  /**
   * Why a record marked as ours could not be read, damaged; undefined where it read, where it is of another version
   * and where there is none. Said beside the read rather than thrown, since the configuration itself passed both
   * closures and is still a good read, and never folded into `record` being undefined, since an application that took
   * "no record" for a configuration of somebody else's would not look for the document it keeps.
   */
  readonly recordUnreadable: string | undefined;
}

/** How a read is run: the size of each request, and whom it tells of its progress and its retries. */
export interface ReadOptions {
  /** Bytes per `READ_FLASH`. 16 KiB is what the hardware tests use for the firmware read. */
  readonly chunkBytes?: number;
  readonly onProgress?: (progress: ReadProgress) => void;
  /** Told about every window that had to be asked for again, so a caller can say so out loud. */
  readonly onRetry?: (retry: WindowRetry) => void;
  /** Injectable so a test does not depend on a clock. */
  readonly now?: () => number;
}

/** The bytes asked for in one request when `ReadOptions.chunkBytes` does not say, 16 KiB. */
export const DEFAULT_CHUNK_BYTES = 16384;

/**
 * A reply that never came, as opposed to one that came back wrong.
 *
 * Two shapes, because the command layer reports silence differently depending on where it happens:
 * `exchange` says "no reply to command 0x10 within 3 polls" and `readFlash` says "flash read
 * returned 0 of 256 bytes". Both mean the same thing here.
 */
export function isSilence(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return /no reply to command/.test(err.message) || /returned 0 of \d+ bytes/.test(err.message);
}

/**
 * Send the first command twice if the first attempt is met with silence.
 *
 * **Only the first command, and only on silence.** Observed twice on a Harmony One: a flash read
 * that returned 0 of 256 bytes, and a `GET_VERSION` that got no reply at all, each on the first
 * command after the device was opened, each followed immediately by a run that worked from end to
 * end including a 1232237 byte config read. The Harmony 600 has not done it. So the honest
 * description is "the One sometimes drops the first command", not a general rule. A third
 * occurrence, `docs/findings.md` section 155, narrowed what the cases share to idleness: no
 * restart, nothing unplugged and no command sent before it. The firmware has since been read, and
 * idleness was the time and not the cause: the first report after the remote's USB layer starts is
 * dropped unanswered on every build read, `reference/usb-protocol/transport.md`, "The first report
 * after the USB layer starts". The occurrences are in `docs/test-notes/harmony-one.md`, "The first
 * command dropped after idling".
 *
 * Everything after the first command stays strict. Retrying the bulk reads too would be a wider
 * workaround than the evidence supports, and it would turn a genuinely failing transfer into an
 * intermittent success, which is the failure mode you least want in the thing that files your
 * backups.
 */
async function firstCommand<T>(attempt: () => Promise<T>): Promise<T> {
  try {
    return await attempt();
  } catch (err) {
    if (!isSilence(err)) throw err;
    return attempt();
  }
}

/**
 * Read the whole config, header first.
 *
 * The version block is read before anything else because it is the cheapest thing that identifies
 * the unit, and a read filed without knowing which remote it came from is a file nobody can use.
 */
export async function readConfig(
  reader: ConfigReader,
  profile: RemoteProfile,
  options: ReadOptions = {},
): Promise<ConfigRead> {
  const chunk = options.chunkBytes ?? DEFAULT_CHUNK_BYTES;
  const now = options.now ?? (() => performance.now());
  const started = now();

  const versionBlock = await firstCommand(() => reader.getVersion());
  const head = await reader.readFlash(profile.configBase, HEADER_PROBE);
  const header = parseHeader(head, profile);

  const bytes = new Uint8Array(header.length);
  bytes.set(head, 0);
  options.onProgress?.({ done: head.length, total: header.length });

  let retries = 0;
  for (let at = head.length; at < header.length; at += chunk) {
    const count = Math.min(chunk, header.length - at);
    // **A window is retried, because a read is idempotent and the failure it has is transient.**
    // Section 223, and the loop that does it is `readFlashWindow` in `@freeharmony-sdk/usb`, shared
    // with the two region readers, which once had no retry and stopped on the first lost chunk. Its docstring carries the measurement and the bound. What stays here is the
    // decision it encodes: this layer knows a config read has no side effect, so this layer is the
    // one that asks again, and `readFlash` underneath goes on reporting rather than absorbing.
    const got = await readFlashWindow(reader, profile.configBase + at, count, options.onRetry);
    retries += got.retries;
    const part = got.bytes;
    if (part.length !== count) {
      throw new ReadError(`read ${part.length} of ${count} bytes at offset ${at}`);
    }
    bytes.set(part, at);
    options.onProgress?.({ done: at + count, total: header.length });
  }

  // The closure on the whole read: the marker has to be where end_addr said it would be. A read
  // that drifted, or a config that is damaged, fails here rather than being filed and trusted.
  const markerAt = header.length - header.family.endMarker.length;
  if (byteUtil.ascii(bytes, markerAt, header.family.endMarker.length) !== header.family.endMarker) {
    const seen = Array.from(bytes.subarray(markerAt), (b) => b.toString(16).padStart(2, '0')).join(' ');
    throw new ReadError(
      `no ${header.family.endMarker} at end_addr 0x${header.endAddr.toString(16)}, found ${seen}. ` +
        'The read is not trustworthy and has not been filed.',
    );
  }

  // And the second closure, which is the boot validator's own test rather than ours. A transfer can
  // insert bytes without losing any: two reads of one Harmony 890 came back with whole 54 byte
  // chunks duplicated, 16 in one and 2 in the other, and both files parsed, resolved every pointer
  // and were wrong. `docs/findings.md` section 122. The marker check above catches a net shift; this
  // catches damage that leaves the length alone. Both are weak on their own and neither is free to
  // skip: the checksum is blind to two transposed words, section 41.
  const stored = byteUtil.u16(bytes, bytes.length - TRAILER_CHECKSUM_OFFSET);
  const computed = trailerChecksum(bytes);
  if (stored !== computed) {
    throw new ReadError(
      `trailer checksum 0x${stored.toString(16).padStart(4, '0')} does not recompute, got ` +
        `0x${computed.toString(16).padStart(4, '0')}. The read is not trustworthy and has not ` +
        'been filed. Reading the remote again is worth trying: this is what a transfer that ' +
        'duplicated a chunk looks like, and it does not reproduce.',
    );
  }

  const { record, recordUnreadable } = recordOf(bytes);

  return {
    profile,
    header,
    versionBlock,
    bytes,
    durationMs: now() - started,
    retries,
    record,
    recordUnreadable,
  };

}

/**
 * Our record out of a configuration read whole, `ConfigRead.record`, or why it does not read. A container the codec
 * does not parse carries no record this can find, so it reads as none: the read's own closures have judged the bytes
 * already, and whether the codec reads every architecture is not this function's question.
 */
export function recordOf(bytes: Uint8Array): {
  readonly record: OurRecord | OurRecordOfAnotherVersion | undefined;
  readonly recordUnreadable: string | undefined;
} {

  let c: Container;
  try {
    c = parse(bytes);
  } catch {
    return { record: undefined, recordUnreadable: undefined };
  }

  try {
    return { record: ourRecord(c), recordUnreadable: undefined };
  } catch (error) {
    if (error instanceof OurRecordError) return { record: undefined, recordUnreadable: error.message };
    throw error;
  }

}
