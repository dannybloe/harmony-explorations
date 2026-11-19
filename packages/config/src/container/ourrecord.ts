/**
 * **Our record**, decision 48: what every configuration we build carries to say that it is ours, which
 * version of the FHSDK built it and from which document, whole. Read back off a remote, a configuration
 * of ours is that document again rather than a reconstruction from its bytes, R3. A configuration
 * without one, Logitech's or an earlier build of ours, reads as having none.
 *
 * **Where it is: in base slot 0, after Logitech's name tree**, between the tree's `0xBEEF` and base
 * slot 1. No read found on the firmware builds the families list in `Family.recordReadOn` reaches base
 * slot 0, `reference/config-format/header-records.md`; the tree is left exactly as Logitech's software
 * writes and reads it, so a reader that walks the frame by its own length never meets our bytes. The
 * one read that crosses them on the remote is the trailer checksum, which sums every word and
 * interprets none, and the build computes it over the record like every other byte.
 *
 * **What it never is: a rail, or a unit's identity**, decision 47. The same file can sit on two
 * remotes, so the record says who built a configuration and from what, and nothing about which remote
 * holds it; whether a remote still holds what was written is a comparison of its bytes.
 *
 * ```
 * +0x00  char[8]  "FHSDKREC"      the mark that it is ours; "FHSDKOLD" once retired
 * +0x08  u8       1               the record's own version
 * +0x09  u24      length          bytes from +0x0C to the record's end
 * +0x0C  u8       n               the length of the FHSDK's version
 * +0x0D  char[n]  version         the FHSDK's version, printable ASCII
 *        u32      text length     the document's JSON, in UTF-8 bytes
 *        u32      CRC-32          of those bytes, the one a ZIP entry carries
 *        u16      k               how many pieces the text is deflated in
 *        k times  u16 size, then a raw deflate stream of up to 32768 bytes of the text
 *        0 to 15  zero bytes, so the whole record is a multiple of 16 bytes
 * ```
 *
 * Little endian, as every field of the container is.
 *
 * * **Why deflate**: a document of seven devices carried whole is about 50 KB of JSON and about 8 KB
 *   deflated, measured on the reference recipes, and the deflater is this codec's own,
 *   `support/deflate.ts`, so the same document always gives the same bytes and a build stays
 *   reproducible.
 * * **Why pieces**: that deflater takes at most 65273 bytes at a time, and a document can be longer;
 *   32768 bytes keeps every piece's stream under its `u16` size, and is also the most a reader lets a
 *   piece inflate to.
 * * **Why a CRC**: the trailer checksum is weak, `reference/config-format/container.md`, and a record
 *   that inflates to the wrong text must be refused rather than handed to an application as its
 *   document.
 * * **Why a multiple of 16 bytes**: everything after the record moves by its length, so a length of 16
 *   keeps every later byte where it was modulo 16. No section changes its alignment because a record
 *   went in front of it, and the trailer checksum, a sum of little endian words, sums every later word
 *   in the same half it did, so one document built at two moments differs in the one erase block its
 *   stamps are in. The padding also absorbs a few bytes of difference between two documents.
 *
 * **Retired, not removed.** An edit in place, `edit/edit.ts`, changes the configuration and not the
 * document the record holds, so any edit but the save's stamp and clock overwrites the mark with
 * `FHSDKOLD`: the bytes stay, the coverage still accounts for them, and the configuration reads as
 * carrying no record, which is true of what it has become.
 *
 * **The limit, 64 KiB for the whole record**, `OUR_RECORD_MAX_BYTES`, is ours and not the format's:
 * the length field is three bytes, as the name tree's is, and nothing on the remote bounds base slot 0.
 * It is eight times the largest reference document, it adds at most one 64 KiB erase block to a write,
 * and on the Harmony 300 and 350, whose whole configuration file is 256 KiB, it takes at most a
 * quarter. A document whose record would be larger is refused, by the build and by the toolkit's check
 * alike, never cut.
 *
 * Loads anywhere, like the rest of the main entry: nothing here imports a Node module.
 */
import {
  ascii,
  concatBytes,
  crc32,
  matchesAt,
  u16,
  u24,
  u32,
} from '../support/bytes.ts';
import { deflateRaw, inflateRaw } from '../support/deflate.ts';
import type { Container } from './gspm.ts';
import { archSlot } from './slots.ts';

/**
 * The FHSDK's version, which every record states: the version the libraries' packages carry. It is
 * `0.0.0` until the first numbered release.
 *
 * @privateRemarks
 * Held to `packages/config/package.json` by `test/container/ourrecord.test.ts`. Decision 39 for the
 * release; decision 48 for the record.
 */
export const SDK_VERSION = '0.0.0';

/** The record's own version, which a reader refuses when it is newer than what it reads. */
export const OUR_RECORD_VERSION = 1;

/** The most bytes a record may take, the mark to the padding's end. */
export const OUR_RECORD_MAX_BYTES = 0x10000;

/** The mark, eight ASCII bytes, `FHSDKREC`. */
const MARK = new TextEncoder().encode('FHSDKREC');
/** The mark of a record an edit has retired, `FHSDKOLD`, as long as the mark it replaces. */
const RETIRED = new TextEncoder().encode('FHSDKOLD');
/** The mark, the version byte and the three byte length, before what the length counts. */
const HEAD = MARK.length + 1 + 3;
/** The text's length, its CRC and the count of pieces. */
const TEXT_FIELDS = 4 + 4 + 2;
/** How much of the text one piece deflates, and the most a reader lets one inflate to. */
const PIECE = 32768;
/** What a whole record's length is a multiple of, argued in the module's header. */
const ALIGN = 16;

/**
 * A record that is marked as ours and cannot be read, damaged or of a version newer than this FHSDK
 * reads, and a document that cannot be carried.
 */
export class OurRecordError extends Error {}

/**
 * What a configuration of ours carries, read back: the record's own version, the FHSDK's version that
 * built it, and the document it was built from, as the application handed it to the build, parsed
 * again. `size` is the record's bytes in the configuration.
 */
export interface OurRecord {
  readonly version: number;
  readonly sdkVersion: string;
  readonly document: unknown;
  readonly size: number;
}

/**
 * Whether `parsed`, a value JSON gave back, is `value` again: the same members with the same values,
 * all the way down. What JSON changes on the way, a property that is `undefined`, a number that is not
 * finite, a date, a class instance or a `toJSON`, makes the two differ.
 */
function survives(value: unknown, parsed: unknown): boolean {

  // A minus zero comes back as zero, which is the same number to every reader of the document.
  if (parsed === null || typeof parsed !== 'object') {
    return Object.is(value, parsed) || (value === 0 && parsed === 0);
  }

  if (Array.isArray(parsed)) {
    return Array.isArray(value)
      && value.length === parsed.length
      && parsed.every((one, k) => survives(value[k], one));
  }

  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value) as unknown;
  if (prototype !== Object.prototype && prototype !== null) return false;
  const keys = Object.keys(value);
  const kept = parsed as Record<string, unknown>;

  return keys.length === Object.keys(kept).length
    && keys.every((key) => key in kept && survives((value as Record<string, unknown>)[key], kept[key]));

}

/**
 * The record for `document`, its bytes: the document as JSON, deflated, under the mark, this record's
 * version and `SDK_VERSION`. Refuses, with `OurRecordError`, a document JSON cannot hold or does not
 * give back as it was, and one whose record would pass `OUR_RECORD_MAX_BYTES`, saying how large it
 * would be.
 */
export function encodeOurRecord(document: unknown): Uint8Array {

  let text: string | undefined;
  try {
    text = JSON.stringify(document);
  } catch (error) {
    throw new OurRecordError(`the document cannot be carried, since it is not JSON: ${(error as Error).message}`);
  }

  // A document the record would hand back other than it was given is refused rather than changed on
  // the way: an application rebuilding from it would rebuild something else.
  if (text === undefined || !survives(document, JSON.parse(text))) {
    throw new OurRecordError(
      'the document cannot be carried, since JSON does not give it back as it is: '
        + 'a value that is undefined, not finite, a date or another object than a plain one',
    );
  }

  const bytes = new TextEncoder().encode(text);
  const pieces: Uint8Array[] = [];
  for (let at = 0; at < bytes.length; at += PIECE) pieces.push(deflateRaw(bytes.subarray(at, at + PIECE)));

  const deflated = pieces.reduce((sum, one) => sum + 2 + one.length, 0);
  const content = HEAD + 1 + SDK_VERSION.length + TEXT_FIELDS + deflated;
  // Rounded up to the alignment; the bytes it adds are zero, from the array's own fill.
  const size = Math.ceil(content / ALIGN) * ALIGN;
  const body = size - HEAD;
  if (size > OUR_RECORD_MAX_BYTES) {
    throw new OurRecordError(
      `the document is too large to carry in a configuration: its record would be ${size} bytes, `
        + `and a record holds at most ${OUR_RECORD_MAX_BYTES}`,
    );
  }

  // The fields little endian, one byte at a time, as `Writer` in `emit.ts` writes them; not that
  // class, since the emitter reads this module to rebuild a record and the two would import each other.
  const out = new Uint8Array(size);
  let at = 0;
  const put = (value: number, width: number): void => {
    for (let k = 0; k < width; k += 1) out[at++] = (value >>> (8 * k)) & 0xff;
  };
  const raw = (view: Uint8Array): void => {
    out.set(view, at);
    at += view.length;
  };

  raw(MARK);
  put(OUR_RECORD_VERSION, 1);
  put(body, 3);
  put(SDK_VERSION.length, 1);
  raw(new TextEncoder().encode(SDK_VERSION));
  put(bytes.length, 4);
  put(crc32(bytes), 4);
  put(pieces.length, 2);
  for (const piece of pieces) {
    put(piece.length, 2);
    raw(piece);
  }

  return out;

}

/**
 * Where a record would sit in `c`, as blob offsets: from the byte after the name tree's terminator to
 * base slot 1's start. Undefined where the container has no name tree, as on the Harmony 890 and 895,
 * or no base slot 1 after it.
 */
function placeOf(c: Container): { readonly start: number; readonly end: number } | undefined {

  const tree = c.sections[0];
  const extent = c.frameExtent;
  if (tree === undefined || tree.isNull || extent === undefined || c.architecture === undefined) return undefined;
  const treeAt = c.blobOffsetOf(tree.address);

  let raw: number;
  try {
    raw = archSlot(c.architecture, 1);
  } catch {
    return undefined;
  }

  const next = c.sections[raw];
  if (treeAt === undefined || next === undefined || next.isNull) return undefined;
  const end = c.blobOffsetOf(next.address);
  if (end === undefined || end < treeAt + extent) return undefined;

  return { start: treeAt + extent, end };

}

/** Which mark sits at `start`: ours, ours retired, or neither. */
function markAt(blob: Uint8Array, start: number): 'ours' | 'retired' | undefined {
  if (matchesAt(blob, start, MARK)) return 'ours';
  return matchesAt(blob, start, RETIRED) ? 'retired' : undefined;
}

/**
 * Where `c`'s record is, as a blob offset and its length, without reading what it says, for the byte
 * accounting and for an edit that retires it; or undefined where it carries none or the bytes there
 * are not marked as ours. A retired record has an extent, since its bytes are still there.
 */
export function ourRecordExtent(
  c: Container,
): { readonly start: number; readonly length: number; readonly retired: boolean } | undefined {

  const place = placeOf(c);
  if (place === undefined || place.end - place.start < HEAD) return undefined;
  const mark = markAt(c.blob, place.start);
  if (mark === undefined) return undefined;
  const length = HEAD + u24(c.blob, place.start + MARK.length + 1);
  if (place.start + length > place.end) return undefined;

  return { start: place.start, length, retired: mark === 'retired' };

}

/**
 * The bytes that retire `c`'s record, as an offset into the blob and the mark to write there, or
 * undefined where it carries none or has been retired already. `edit/edit.ts` writes it.
 */
export function retiringOurRecord(c: Container): { readonly start: number; readonly bytes: Uint8Array } | undefined {
  const extent = ourRecordExtent(c);
  return extent === undefined || extent.retired ? undefined : { start: extent.start, bytes: RETIRED.slice() };
}

/**
 * **The record `c` carries**, read back, or undefined where it carries none: a configuration with
 * nothing between its name tree and base slot 1, Logitech's among them, one whose bytes there are not
 * marked as ours, and one whose record an edit retired. A record that is marked as ours and does not
 * read, damaged or of a newer version, is refused with `OurRecordError` rather than read as none,
 * since a document an application rebuilds from has to be the one that was built.
 */
export function ourRecord(c: Container): OurRecord | undefined {

  const place = placeOf(c);
  if (place === undefined || place.end - place.start < HEAD) return undefined;
  const blob = c.blob;
  if (markAt(blob, place.start) !== 'ours') return undefined;

  const at = place.start;
  const version = blob[at + MARK.length]!;
  if (version !== OUR_RECORD_VERSION) {
    throw new OurRecordError(
      `the configuration carries a record of ours of version ${version}, `
        + `and this FHSDK reads version ${OUR_RECORD_VERSION}`,
    );
  }

  const end = at + HEAD + u24(blob, at + MARK.length + 1);
  if (end > place.end) throw new OurRecordError('the record of ours runs past base slot 1, so it is damaged');

  const damaged = (what: string): OurRecordError => new OurRecordError(`the record of ours is damaged: ${what}`);
  let cursor = at + HEAD;
  const take = (count: number): number => {
    const from = cursor;
    if (from + count > end) throw damaged('a field runs past its stated length');
    cursor += count;
    return from;
  };

  const n = blob[take(1)]!;
  const sdkVersion = ascii(blob, take(n), n);
  if (!/^[\x20-\x7e]*$/.test(sdkVersion)) throw damaged('the FHSDK\'s version is not printable');
  const textLength = u32(blob, take(4));
  const stated = u32(blob, take(4));
  const count = u16(blob, take(2));
  // Checked before anything is inflated: the pieces can hold at most a piece's text each, and the text
  // is what they hold.
  if (textLength > count * PIECE) throw damaged(`its text of ${textLength} bytes cannot fit ${count} pieces`);

  const parts: Uint8Array[] = [];
  let left = textLength;
  for (let k = 0; k < count; k += 1) {
    const size = u16(blob, take(2));
    const from = take(size);
    try {
      // No piece may give more than a piece of text, nor more than the text left to give.
      parts.push(inflateRaw(blob.subarray(from, from + size), Math.min(PIECE, left)));
    } catch (error) {
      throw damaged(`piece ${k} does not inflate: ${(error as Error).message}`);
    }
    left -= parts[k]!.length;
  }

  // The padding: fewer bytes than the alignment, every one zero.
  if (end - cursor >= ALIGN || blob.subarray(cursor, end).some((byte) => byte !== 0)) {
    throw damaged(`${end - cursor} bytes follow its last piece, which are not its padding`);
  }

  const text = concatBytes(parts);
  if (text.length !== textLength) throw damaged(`its text is ${text.length} bytes where it states ${textLength}`);
  if (crc32(text) !== stated) throw damaged('its text does not match its CRC-32');

  let document: unknown;
  try {
    document = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(text));
  } catch (error) {
    throw damaged(`its text is not JSON: ${(error as Error).message}`);
  }

  return { version, sdkVersion, document, size: end - at };

}
