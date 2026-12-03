/**
 * **Our record**, decision 52: what every configuration we build carries to say that it is ours, which version of the
 * FHSDK built it, and which document it was built from, by the document's id and a checksum of it, so that an
 * application finds the document it keeps on its own computer again, `matchRecord`. Beside them, per device of the
 * document its name and the catalogue device it names, and per activity its name and its type: what a takeover offers as
 * its choices where the document is gone, `beginTakeover`, so that a person does not look every device up again. **The
 * document itself stays with the application** and is never carried: no command, code, key or sequence is in a record.
 * A configuration without one, Logitech's, reads as having none.
 *
 * **Where it is: in base slot 0, after Logitech's name tree**, between the tree's `0xBEEF` and base slot 1. No read
 * found on the firmware builds the families list in `Family.recordReadOn` reaches base slot 0,
 * `reference/config-format/header-records.md`; the tree is left exactly as Logitech's software writes and reads it, so a
 * reader that walks the frame by its own length never meets our bytes. The one read that crosses them on the remote is
 * the trailer checksum, which sums every word and interprets none, and the build computes it over the record like every
 * other byte.
 *
 * **What it never is: a rail, or a unit's identity**, decision 47. The same file can sit on two remotes, so the record
 * says who built a configuration and from what, and nothing about which remote holds it; whether a remote still holds
 * what was written is a comparison of its bytes.
 *
 * ```
 * +0x00  char[8]  "FHSDKREC"      the mark that it is ours; "FHSDKOLD" once retired
 * +0x08  u8       2               the record's own version
 * +0x09  u24      length          bytes from +0x0C to the record's end
 * +0x0C  u8       n               the length of the FHSDK's version
 * +0x0D  char[n]  version         the FHSDK's version, printable ASCII
 *        u16      text length     in UTF-8 bytes
 *        char[]   text            what the record says, as JSON in its canonical form, `canonicalJson`
 *        u32      CRC-32          of every byte from +0x0C to here, the one a ZIP entry carries
 *        0 to 15  zero bytes, so the whole record is a multiple of 16 bytes
 * ```
 *
 * Little endian, as every field of the container is. **The first twelve bytes are every version's**: the mark, the
 * version and the length, so that a record of a version this build does not read is still found, accounted for and
 * retired, and answered as such rather than refused, `OurRecordOfAnotherVersion`.
 *
 * The text holds `checksum`, the document's SHA-256 as 64 hex digits, `documentId` where the document has an id,
 * `devices`, each `{ name, catalogue? }` with `catalogue` as `{ entry, source?, manufacturer?, model?, type? }`, and
 * `activities`, each `{ name, type }`, in the document's order. `type` is a device's kind as Logitech numbers it,
 * stated for a device made of learned commands alone, whose kind no catalogue entry says.
 *
 * * **Why JSON**: a record is a few hundred bytes of names, and JSON holds a name in any script the person typed it in
 *   with nothing of ours to escape it. Canonical, its keys sorted, so the same content always gives the same bytes and a
 *   build stays reproducible.
 * * **Why a CRC**: the trailer checksum is weak, `reference/config-format/container.md`, and a record that reads as
 *   another document's must be refused rather than handed to an application.
 * * **Why a multiple of 16 bytes**: everything after the record moves by its length, so a length of 16 keeps every
 *   later byte where it was modulo 16. No section changes its alignment because a record went in front of it, and the
 *   trailer checksum, a sum of little endian words, sums every later word in the same half it did, so one document built
 *   at two moments differs in the one erase block its stamps are in.
 *
 * **Retired, not removed.** An edit in place, `edit/edit.ts`, changes the configuration and not the document the record
 * names, so any edit but the save's stamp and clock overwrites the mark with `FHSDKOLD`: the bytes stay, the coverage
 * still accounts for them, and the configuration reads as carrying no record, which is true of what it has become.
 *
 * **The limit, 8 KiB for the whole record**, `OUR_RECORD_MAX_BYTES`, is ours and not the format's: the length field is
 * three bytes, as the name tree's is, and nothing on the remote bounds base slot 0. Fifteen devices, the most any model
 * takes, each with a name, a catalogue entry, a manufacturer and a model of forty letters, and twenty four activities fit
 * in it with room to spare, 5664 bytes, where the reference setups take from 144 bytes to about a kilobyte. A document
 * whose record would be larger is refused, by the build and by the toolkit's check alike, never cut.
 *
 * Loads anywhere, like the rest of the main entry: nothing here imports a Node module.
 */
import {
  ascii,
  crc32,
  matchesAt,
  u16,
  u24,
  u32,
} from '../support/bytes.ts';
import type { Container } from './gspm.ts';
import { archSlot } from './slots.ts';

/**
 * The FHSDK's version, which every record states: the version the libraries' packages carry. It is
 * `0.0.0` until the first numbered release.
 *
 * @privateRemarks
 * Held to `packages/config/package.json` by `test/container/ourrecord.test.ts`. Decision 39 for the
 * release; decisions 48 and 52 for the record.
 */
export const SDK_VERSION = '0.0.0';

/** The record's own version: the one this FHSDK writes, and the only one it reads. */
export const OUR_RECORD_VERSION = 2;

/** The most bytes a record may take, the mark to the padding's end. */
export const OUR_RECORD_MAX_BYTES = 0x2000;

/** The mark, eight ASCII bytes, `FHSDKREC`. */
const MARK = new TextEncoder().encode('FHSDKREC');
/** The mark of a record an edit has retired, `FHSDKOLD`, as long as the mark it replaces. */
const RETIRED = new TextEncoder().encode('FHSDKOLD');
/** The mark, the version byte and the three byte length, before what the length counts: every version's. */
const HEAD = MARK.length + 1 + 3;
/** What a whole record's length is a multiple of, argued in the module's header. */
const ALIGN = 16;
/** A checksum as the record states it: SHA-256, 64 lower case hex digits. */
const CHECKSUM = /^[0-9a-f]{64}$/;

/**
 * A record that is marked as ours and cannot be read, damaged, and content that cannot be carried: too large, or not
 * the content a record holds.
 */
export class OurRecordError extends Error {}

/**
 * **What a configuration of ours carries, read back**: the record's own version, the FHSDK's version that built it, the
 * document it was built from by its id and its checksum, and the document's devices and activities by name. `size` is
 * the record's bytes in the configuration.
 *
 * * `documentId`: the document's own id, `Recipe.id`; absent where the document had none.
 * * `checksum`: the SHA-256 of the document as it was built, over its canonical text, as 64 hex digits: what
 *   `matchRecord` holds a document an application keeps against.
 * * `devices`: in the document's order, each its name and the catalogue device the document names for it, `entry` its
 *   `RecipeDevice.device`, `source`, `manufacturer` and `model` where its carried definition states them, and `type`,
 *   Logitech's number for its kind, for a device made of learned commands, `learned/<n>`, whose entry names no catalogue
 *   device to look its kind up in; no `catalogue` for a device kept on the codes a remote stored, which names none.
 * * `activities`: in the document's order, each its name and its type, Logitech's word, `WatchTV`.
 *
 * @privateRemarks
 * Decision 52; R3.
 */
export interface OurRecord {
  readonly kind: 'record';
  readonly version: number;
  readonly sdkVersion: string;
  readonly documentId?: string;
  readonly checksum: string;
  readonly devices: readonly {
    readonly name: string;
    readonly catalogue?: {
      readonly entry: string;
      readonly source?: string;
      readonly manufacturer?: string;
      readonly model?: string;
      readonly type?: number;
    };
  }[];
  readonly activities: readonly { readonly name: string; readonly type: string }[];
  readonly size: number;
}

/**
 * **A record of ours of a version this build does not read**: one an earlier build wrote, or a later one. Marked as ours
 * and found where a record sits, so its bytes are accounted for and an edit retires it, but nothing of what it says is
 * read: an application treats the configuration as one of ours whose document it cannot find, as for a document lost.
 *
 * @privateRemarks
 * Decision 52; no code reads an earlier shape, since nothing was released with one.
 */
export interface OurRecordOfAnotherVersion {
  readonly kind: 'another-version';
  readonly version: number;
  readonly size: number;
}

/** What a record says, the part its text holds: everything of `OurRecord` but what the encoding adds. */
export type OurRecordContent = Omit<OurRecord, 'kind' | 'version' | 'sdkVersion' | 'size'>;

/**
 * **A value as JSON in its canonical form**: what JSON keeps of it, every object's members sorted by name, nothing
 * between the tokens. Two values JSON gives back alike give the same text, whatever order their members were written in;
 * a member that is `undefined` is left out, as JSON leaves it out, so a document saved to a file and read again gives
 * the text it gave before. Refuses, with `OurRecordError`, a value JSON cannot write: a cycle, a `BigInt`, or nothing at
 * all.
 */
export function canonicalJson(value: unknown): string {

  let text: string | undefined;
  try {
    text = JSON.stringify(value);
  } catch (error) {
    throw new OurRecordError(`the value is not JSON: ${(error as Error).message}`);
  }

  if (text === undefined) throw new OurRecordError('the value is not JSON: there is nothing to write');

  const sorted = (one: unknown): string => {
    if (Array.isArray(one)) return `[${one.map(sorted).join(',')}]`;
    if (one === null || typeof one !== 'object') return JSON.stringify(one);
    const members = Object
      .keys(one)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${sorted((one as Record<string, unknown>)[key])}`);
    return `{${members.join(',')}}`;
  };

  // Read back first, so what is sorted is what JSON kept: a `toJSON` called, an `undefined` member dropped.
  return sorted(JSON.parse(text));

}

/**
 * The record for `content`, its bytes: what it says as canonical JSON under the mark, this record's version and
 * `SDK_VERSION`. Refuses, with `OurRecordError`, content that is not what a record holds, and content whose record
 * would pass `OUR_RECORD_MAX_BYTES`, saying how large it would be.
 */
export function encodeOurRecord(content: OurRecordContent): Uint8Array {

  // The content held to what a reader takes, so a record written always reads.
  const text = new TextEncoder().encode(canonicalJson(contentOf(JSON.parse(canonicalJson(content)) as unknown)));

  const body = 1 + SDK_VERSION.length + 2 + text.length + 4;
  // Rounded up to the alignment; the bytes it adds are zero, from the array's own fill.
  const size = Math.ceil((HEAD + body) / ALIGN) * ALIGN;

  if (size > OUR_RECORD_MAX_BYTES) {
    throw new OurRecordError(
      `the document's devices and activities are too many or their names too long to carry in a configuration: `
        + `its record would be ${size} bytes, and a record holds at most ${OUR_RECORD_MAX_BYTES}`,
    );
  }

  // The fields little endian, one byte at a time, as `Writer` in `emit.ts` writes them; not that class, since the
  // emitter reads this module to rebuild a record and the two would import each other.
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
  put(size - HEAD, 3);
  put(SDK_VERSION.length, 1);
  raw(new TextEncoder().encode(SDK_VERSION));
  put(text.length, 2);
  raw(text);
  put(crc32(out.subarray(HEAD, at)), 4);

  return out;

}

/**
 * The record's content out of `value`, a record's text parsed, held to what a record holds: every member of its type
 * and no other, each name a text that is not empty. Throws, with `OurRecordError`, naming what is wrong.
 */
function contentOf(value: unknown): OurRecordContent {

  const wrong = (what: string): OurRecordError => new OurRecordError(`the record's content is not one: ${what}`);
  const isObject = (one: unknown): one is Record<string, unknown> => typeof one === 'object' && one !== null && !Array.isArray(one);
  const name = (one: unknown, what: string): string => {
    if (typeof one !== 'string' || one === '') throw wrong(`${what} is not a name`);
    return one;
  };
  const only = (one: Record<string, unknown>, what: string, allowed: readonly string[]): void => {
    const other = Object.keys(one).find((key) => !allowed.includes(key));
    if (other !== undefined) throw wrong(`${what} has a member ${other}`);
  };
  const optional = (one: Record<string, unknown>, key: string, what: string): Record<string, string> => {
    return one[key] === undefined ? {} : { [key]: name(one[key], `${what}'s ${key}`) };
  };

  if (!isObject(value)) throw wrong('it is not an object');
  only(value, 'it', ['documentId', 'checksum', 'devices', 'activities']);

  if (typeof value['checksum'] !== 'string' || !CHECKSUM.test(value['checksum'])) {
    throw wrong('its checksum is not 64 hex digits');
  }

  if (!Array.isArray(value['devices']) || !Array.isArray(value['activities'])) {
    throw wrong('its devices or its activities are not a list');
  }

  const devices = value['devices'].map((one: unknown, at: number) => {

    const what = `device ${at + 1}`;
    if (!isObject(one)) throw wrong(`${what} is not an object`);
    only(one, what, ['name', 'catalogue']);

    if (one['catalogue'] === undefined) return { name: name(one['name'], `${what}'s name`) };

    const catalogue = one['catalogue'];
    if (!isObject(catalogue)) throw wrong(`${what}'s catalogue is not an object`);
    only(catalogue, `${what}'s catalogue`, ['entry', 'source', 'manufacturer', 'model', 'type']);

    const type = catalogue['type'];
    if (type !== undefined && (!Number.isInteger(type) || (type as number) < 0)) {
      throw wrong(`${what}'s catalogue type is not a device type`);
    }

    return {
      name: name(one['name'], `${what}'s name`),
      catalogue: {
        entry: name(catalogue['entry'], `${what}'s catalogue entry`),
        ...optional(catalogue, 'source', what),
        ...optional(catalogue, 'manufacturer', what),
        ...optional(catalogue, 'model', what),
        ...(type === undefined ? {} : { type: type as number }),
      },
    };

  });

  const activities = value['activities'].map((one: unknown, at: number) => {
    const what = `activity ${at + 1}`;
    if (!isObject(one)) throw wrong(`${what} is not an object`);
    only(one, what, ['name', 'type']);
    return { name: name(one['name'], `${what}'s name`), type: name(one['type'], `${what}'s type`) };
  });

  return {
    ...optional(value, 'documentId', 'the record'),
    checksum: value['checksum'],
    devices,
    activities,
  };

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
 * are not marked as ours. A retired record has an extent, since its bytes are still there, and so has a record of
 * any version, since the length sits where every version keeps it.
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
 * **The record `c` carries**, read back, or undefined where it carries none: a configuration with nothing between its
 * name tree and base slot 1, Logitech's among them, one whose bytes there are not marked as ours, and one whose record
 * an edit retired. **A record of a version this build does not read is answered as that**, `OurRecordOfAnotherVersion`,
 * never thrown: an earlier build's record on a remote is an ordinary thing to meet. A record of this version that is
 * marked as ours and does not read, damaged, is refused with `OurRecordError` rather than read as none, since what an
 * application finds its document by has to be what was built.
 *
 * @privateRemarks
 * Decision 52; R3.
 */
export function ourRecord(c: Container): OurRecord | OurRecordOfAnotherVersion | undefined {

  const place = placeOf(c);
  if (place === undefined || place.end - place.start < HEAD) return undefined;
  const blob = c.blob;
  if (markAt(blob, place.start) !== 'ours') return undefined;

  const at = place.start;
  const version = blob[at + MARK.length]!;
  const end = at + HEAD + u24(blob, at + MARK.length + 1);
  if (end > place.end) throw new OurRecordError('the record of ours runs past base slot 1, so it is damaged');

  if (version !== OUR_RECORD_VERSION) return { kind: 'another-version', version, size: end - at };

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
  const length = u16(blob, take(2));
  const textAt = take(length);
  const stated = u32(blob, take(4));
  if (crc32(blob.subarray(at + HEAD, textAt + length)) !== stated) throw damaged('it does not match its CRC-32');

  // The padding: fewer bytes than the alignment, every one zero.
  if (end - cursor >= ALIGN || blob.subarray(cursor, end).some((byte) => byte !== 0)) {
    throw damaged(`${end - cursor} bytes follow its CRC-32, which are not its padding`);
  }

  let content: OurRecordContent;
  try {
    content = contentOf(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(blob.subarray(textAt, textAt + length))));
  } catch (error) {
    throw damaged(`its text is not a record's: ${(error as Error).message}`);
  }

  return {
    kind: 'record',
    version,
    sdkVersion,
    ...content,
    size: end - at,
  };

}
