/**
 * **A ZIP archive, read and written**: the one reader of a whole archive in the codec, and a writer of the plain
 * kind an application hands to a person.
 *
 * **Reading goes through the central directory**, which states every member's name, method, sizes, checksum and
 * where its local header is, so a member written with a data descriptor reads the same as one without. Two
 * methods are read, stored and deflated, the second by the codec's own inflate; anything else is refused, as is a
 * member that does not come to the size the directory states or whose CRC-32 is not the one the directory states.
 * A caller can name members to leave unread, `skip`, and their bytes are then never inflated or handed back: that is
 * how Logitech's firmware package keeps the account fields in its `Data.xml` from reaching anyone.
 *
 * **Writing stores and does not compress**, every member with the same fixed time, so the same members give the
 * same archive byte for byte. An archive written here is one any ordinary tool opens, and one a person may open,
 * repack with that tool and hand back, which is why the reader takes deflated members as well.
 *
 * Neither half reads a ZIP64 record, a split archive or an encrypted member; an archive that needs one is refused
 * as not read rather than misread.
 *
 * @privateRemarks
 * The metadata archive a configuration carries is a ZIP of one member found by searching a container for it, and
 * `container/metadata.ts` reads that from its local header alone; this reads an archive that is a file of its own.
 */
import { concatBytes, crc32, u16, u32 } from './bytes.ts';
import { inflateRaw } from './deflate.ts';

/** An archive that cannot be read, or members that cannot be written as one. */
export class ZipError extends Error {}

/** One member of an archive: its name inside the archive and its bytes. */
export interface ZipMember {
  readonly name: string;
  readonly bytes: Uint8Array;
}

/** What `readZip` may be told. */
export interface ZipReadOptions {
  /** Members whose bytes are never inflated or handed back; they are still listed by name in the result's order. */
  readonly skip?: (name: string) => boolean;
}

const LOCAL_HEADER = 0x04034b50;
const CENTRAL_HEADER = 0x02014b50;
const END_OF_DIRECTORY = 0x06054b50;
const STORED = 0;
const DEFLATED = 8;

/** The time every written member carries: 1 January 1980 at midnight, the earliest a ZIP can state. */
const FIXED_TIME = 0;
const FIXED_DATE = (0 << 9) | (1 << 5) | 1;

/** One member as the central directory states it. */
interface DirectoryEntry {
  readonly name: string;
  readonly method: number;
  readonly crc: number;
  readonly compressed: number;
  readonly size: number;
  readonly localHeader: number;
}

/** The archive's directory entries, read off its central directory, which the end of directory record locates. */
function directoryOf(archive: Uint8Array): DirectoryEntry[] {

  // The end record is 22 bytes and may be followed by a comment of up to 65535, so it is searched for backwards.
  let end = -1;

  for (let at = archive.length - 22; at >= 0 && at >= archive.length - 22 - 0xffff; at -= 1) {
    if (u32(archive, at) === END_OF_DIRECTORY) {
      end = at;
      break;
    }
  }

  if (end < 0) throw new ZipError('not a ZIP archive: no end of central directory');

  const count = u16(archive, end + 10);
  const entries: DirectoryEntry[] = [];
  let at = u32(archive, end + 16);

  for (let i = 0; i < count; i += 1) {

    if (at + 46 > archive.length || u32(archive, at) !== CENTRAL_HEADER) {
      throw new ZipError(`the central directory's entry ${i} is not where the directory says`);
    }

    const nameLength = u16(archive, at + 28);
    const extraLength = u16(archive, at + 30);
    const commentLength = u16(archive, at + 32);

    entries.push({
      name: new TextDecoder().decode(archive.subarray(at + 46, at + 46 + nameLength)),
      method: u16(archive, at + 10),
      crc: u32(archive, at + 16),
      compressed: u32(archive, at + 20),
      size: u32(archive, at + 24),
      localHeader: u32(archive, at + 42),
    });

    at += 46 + nameLength + extraLength + commentLength;
  }

  return entries;

}

/** A member's bytes, inflated where it is deflated, and refused unless their size and CRC-32 are the directory's. */
function contentOf(archive: Uint8Array, entry: DirectoryEntry): Uint8Array {

  const at = entry.localHeader;

  if (at + 30 > archive.length || u32(archive, at) !== LOCAL_HEADER) {
    throw new ZipError(`${entry.name}: no local header where the directory says`);
  }

  const start = at + 30 + u16(archive, at + 26) + u16(archive, at + 28);
  const stream = archive.subarray(start, start + entry.compressed);

  if (stream.length !== entry.compressed) {
    throw new ZipError(`${entry.name}: the archive ends inside the member`);
  }

  let content: Uint8Array;

  if (entry.method === STORED) {
    content = stream;
  } else if (entry.method === DEFLATED) {
    content = inflateRaw(stream, entry.size);
  } else {
    throw new ZipError(`${entry.name}: compression method ${entry.method} is not read`);
  }

  if (content.length !== entry.size) {
    throw new ZipError(`${entry.name}: ${content.length} bytes where the directory states ${entry.size}`);
  }

  if (crc32(content) !== entry.crc) {
    throw new ZipError(`${entry.name}: its CRC-32 is not the one the directory states`);
  }

  return content;

}

/**
 * Every member of an archive, in the order its central directory lists them. A member `skip` names comes back
 * with no bytes, so a caller can see it is there without its content ever being read.
 */
export function readZip(archive: Uint8Array, options: ZipReadOptions = {}): ZipMember[] {

  const { skip } = options;

  return directoryOf(archive).map((entry) => ({
    name: entry.name,
    bytes: skip?.(entry.name) === true ? new Uint8Array(0) : contentOf(archive, entry),
  }));

}

/** Little endian fields into a fresh array. */
function fields(widths: readonly (readonly [number, number])[]): Uint8Array {

  const length = widths.reduce((sum, field) => sum + field[1], 0);
  const out = new Uint8Array(length);
  const view = new DataView(out.buffer);
  let at = 0;

  for (const [value, width] of widths) {
    if (width === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += width;
  }

  return out;

}

/**
 * An archive of the members given, in that order, each stored with the fixed time, so the same members always give
 * the same bytes. Names are written as UTF-8 and flagged so; a name that repeats, is empty, or a member past what a
 * ZIP without its 64 bit records can state is refused.
 */
export function writeZip(members: readonly ZipMember[]): Uint8Array {

  const encoder = new TextEncoder();
  const seen = new Set<string>();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;

  for (const member of members) {

    if (member.name === '') throw new ZipError('a member needs a name');
    if (seen.has(member.name)) throw new ZipError(`${member.name}: named twice`);
    seen.add(member.name);

    if (member.bytes.length >= 0xffffffff || members.length >= 0xffff) {
      throw new ZipError(`${member.name}: too large for an archive without its 64 bit records`);
    }

    const name = encoder.encode(member.name);
    const crc = crc32(member.bytes);
    const size = member.bytes.length;

    // Version 2.0, bit 11 for a UTF-8 name, stored, the fixed time and date, the CRC and both sizes.
    const shared: (readonly [number, number])[] = [
      [20, 2],
      [0x0800, 2],
      [STORED, 2],
      [FIXED_TIME, 2],
      [FIXED_DATE, 2],
      [crc, 4],
      [size, 4],
      [size, 4],
      [name.length, 2],
      [0, 2],
    ];

    const local = concatBytes([fields([[LOCAL_HEADER, 4], ...shared]), name, member.bytes]);

    const central = concatBytes([
      fields([
        [CENTRAL_HEADER, 4],
        [20, 2],
        ...shared,
        [0, 2],
        [0, 2],
        [0, 2],
        [0, 4],
        [offset, 4],
      ]),
      name,
    ]);

    locals.push(local);
    centrals.push(central);
    offset += local.length;
  }

  const directory = concatBytes(centrals);

  const end = fields([
    [END_OF_DIRECTORY, 4],
    [0, 2],
    [0, 2],
    [members.length, 2],
    [members.length, 2],
    [directory.length, 4],
    [offset, 4],
    [0, 2],
  ]);

  return concatBytes([...locals, directory, end]);

}
