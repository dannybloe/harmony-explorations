/**
 * Making a file anonymous before it joins the repository: the one route for every configuration, region read, Harmony
 * Touch file and reply of Logitech's service that came from somebody's own remote or account, ours or a contributor's.
 *
 * **Anonymous means one thing, decided**: a remote's serial and anything carrying it, an identity block above all, a
 * person's names, e-mail addresses, account numbers and ids, user ids, cookies and login or auth tokens are blanked;
 * device names, activity names and everything else in the file stay exactly as they are, the pictures and texts inside
 * a compile included. `anonymisetext.ts` holds that list as field names.
 *
 * **The kind of file is recognised by what it holds**, never by its name, and a file of no kind this knows is refused
 * rather than passed through: a file whose format is not known is a file whose identifying fields are not known
 * either. The kinds:
 *
 * | kind | what it is | what is blanked |
 * |---|---|---|
 * | `ezhex` | a compile Logitech's service wrote, an XML header and the configuration | the header's cookie and user id, and any other blanked field it names |
 * | `compile-answer` | the service's answer to a compile, `<RemoteConfiguration .../>` and a ZIP | each member by its own kind, the stated length kept true |
 * | `zip` | a ZIP, such as a compile saved from the service | each member by its own kind |
 * | `region` | bytes read off a remote, a configuration or a region of memory | every identity block's two GUIDs; a configuration inside is kept byte for byte |
 * | `json` | a reply of the service, a Harmony Touch document | blanked fields, and their values where they recur |
 * | `xml` | an XML document that is not a compile | blanked fields as elements, attributes and key and value pairs |
 * | `lines` | a recorded exchange, one JSON value, `Word,{...}` or a request with its query a line | blanked fields, queries and headers |
 * | `sysinfo` | a remote's system information file, `name value` a line | `serial_number` and any other blanked field |
 * | `file-print` | a file read off a remote as the read script prints it, a hex dump and the text | the file inside, by its kind, and the print made again from it |
 *
 * **The result must still read, and is read again before it is handed back**: each kind is parsed by the reader this
 * repository has for it, and a result that no longer parses, or parses to something other than what was kept, is an
 * error and not a result. No configuration's bytes are changed by any kind, so no trailer checksum needs restamping;
 * an EZHex header's checksum covers its payload, which is kept, and a ZIP's lengths and checksums are written new.
 *
 * **Nothing here prints or returns a value it blanked.** A report says which fields held something and how many,
 * `Anonymised.blanked`, and an error says what kind of file and why, never what was in it.
 */
import { bytesOf, concatBytes, indexOf, latin1Of, sameBytes } from '../support/bytes.ts';
import { readZip, writeZip, ZipError } from '../support/zip.ts';
import type { ZipMember } from '../support/zip.ts';
import { decodePayload, EzFileError, HEADER_TERMINATOR, HEADER_WINDOW, parseEzhex, readPhases } from './ezhex.ts';
import { containerExtent, findMagic, parse } from './gspm.ts';
import {
  Blanking,
  blankJson,
  blankRecordedLine,
  blankRecurring,
  blankSystemInformation,
  blankXml,
  isJson,
  isPrefixedJson,
  isSystemInformation,
  JsonTextError,
} from './anonymisetext.ts';

/** The kinds of file this makes anonymous, the module comment's table. */
export type AnonymousKind =
  | 'ezhex'
  | 'compile-answer'
  | 'zip'
  | 'region'
  | 'json'
  | 'xml'
  | 'lines'
  | 'sysinfo'
  | 'file-print';

/** A file made anonymous, with what was blanked in it. */
export interface Anonymised {
  readonly kind: AnonymousKind;
  readonly bytes: Uint8Array;
  /**
   * How many values were blanked, by the field they sat in as the file names it: `Cookie`, `Email`, `identity block`.
   * Field names only, never a value, so it can be printed.
   */
  readonly blanked: ReadonlyMap<string, number>;
}

/**
 * A file that is not made anonymous: of no kind this knows, or one whose result would no longer read. The message says
 * which file and why, and never carries a value from it.
 */
export class AnonymiseError extends Error {}

/** What a ZIP starts with, a local file header. */
const ZIP_SIGNATURE = bytesOf('PK\x03\x04');

/** The byte the field named the serial is filled with in every identity block read, which marks a block's start. */
const SERIAL_FILL = 0xee;

/** The identity block's fields, sixteen bytes each: the field named the serial, then the two GUIDs. */
const FIELD_BYTES = 16;

/** What a blanked GUID is filled with: erased flash, which every reader already takes for a field nobody wrote. */
const ERASED = 0xff;

/** How many container magics a region is searched for before the search stops, a bound on a read of code. */
const MOST_MAGICS = 64;

/** The bytes as UTF-8 text, or undefined where they are not well formed UTF-8. */
function utf8Text(bytes: Uint8Array): string | undefined {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

/** Single byte text back to its bytes, refusing a character a single byte cannot hold. */
function latin1Bytes(text: string, name: string): Uint8Array {

  if (/[^\x00-\xff]/.test(text)) throw new AnonymiseError(`${name}: the header would hold a character it cannot`);

  return bytesOf(text);

}

/** The byte order mark a UTF-8 text may start with, kept as it was. */
const BYTE_ORDER_MARK = '﻿';

/** The first line of a file printed by the read script: the path it was read from and its length. */
const FILE_PRINT_HEADER = /^(\/[^\s:]*): (\d+) bytes$/;

/** The kind of a line of a recorded exchange, or undefined for a line of no kind this knows. */
function lineKind(line: string): 'blank' | 'json' | 'prefixed' | 'request' | undefined {

  const bare = line.replace(/\r$/, '');

  if (bare.trim() === '') return 'blank';
  if (isJson(bare)) return 'json';
  if (isPrefixedJson(bare)) return 'prefixed';
  // A request as a recording writes it: an address of words and slashes, then its query.
  if (/^[\w.-]+(\/[\w.-]+)*\?\S*$/.test(bare)) return 'request';

  return undefined;

}

/**
 * The kind of a file, by what it holds, or a refusal naming what it is not.
 *
 * The order matters where a file could pass for two: a compile's answer starts with an XML element, a compile with an
 * XML header, and a ZIP and a region read are bytes; text is tried only on bytes that are well formed UTF-8 without a
 * zero byte, which no configuration is.
 */
export function kindOf(bytes: Uint8Array, name = '<file>'): AnonymousKind {

  if (indexOf(bytes.subarray(0, ZIP_SIGNATURE.length), ZIP_SIGNATURE) === 0) return 'zip';

  const head = latin1Of(bytes.subarray(0, Math.min(bytes.length, HEADER_WINDOW)));
  const lead = head.replace(/^(\xEF\xBB\xBF)?\s*/, '');

  if (lead.startsWith('<RemoteConfiguration')) return 'compile-answer';
  if (lead.startsWith('<') && head.includes(HEADER_TERMINATOR)) return 'ezhex';

  const text = utf8Text(bytes);

  if (text !== undefined && !text.includes('\0')) return textKindOf(text, name);

  if (containersIn(bytes).length > 0 || identityBlocksIn(bytes, []).length > 0) return 'region';

  throw new AnonymiseError(
    `${name}: bytes with neither a configuration nor an identity block in them, so nothing says what they hold`,
  );

}

/** The kind of a file that is text. */
function textKindOf(text: string, name: string): AnonymousKind {

  const body = text.startsWith(BYTE_ORDER_MARK) ? text.slice(1) : text;
  const lines = body.split('\n');

  if (isJson(body)) return 'json';

  if (body.trimStart().startsWith('<')) {
    // A web page, such as an error page a service answered with, is not one of the formats whose fields are known.
    if (/^\s*(<\?xml[^>]*\?>\s*)?(<!DOCTYPE\s+html|<html\b)/i.test(body)) {
      throw new AnonymiseError(`${name}: a web page, not a format whose fields are known`);
    }
    return 'xml';
  }

  if (FILE_PRINT_HEADER.test(lines[0]!.replace(/\r$/, ''))) return 'file-print';
  if (isSystemInformation(body)) return 'sysinfo';

  const unknown = lines.findIndex((line) => lineKind(line) === undefined);

  if (unknown < 0) return 'lines';

  throw new AnonymiseError(
    `${name}: text whose line ${unknown + 1} is not JSON, a word and JSON, or a request, so it is not a known format`,
  );

}

/**
 * Make a file anonymous: recognise its kind, blank what the decision names, and read the result again with the
 * kind's own reader. Refuses a file of no known kind and a result that would no longer read, with an
 * `AnonymiseError`.
 */
export function anonymise(bytes: Uint8Array, name = '<file>'): Anonymised {

  const blanking = new Blanking();
  const result = anonymiseInto(bytes, name, blanking);

  return {
    kind: result.kind,
    bytes: result.bytes,
    blanked: blanking.fields,
  };

}

/** One file made anonymous into a shared tally, which is how an archive's members are counted with the archive. */
function anonymiseInto(
  bytes: Uint8Array,
  name: string,
  blanking: Blanking,
): { kind: AnonymousKind; bytes: Uint8Array } {

  const kind = kindOf(bytes, name);

  try {
    return { kind, bytes: KINDS[kind](bytes, name, blanking) };
  } catch (error) {
    // A reader's own refusal says which reader and where, by offset, and never quotes a value, so it is kept as the
    // reason; anything else is a fault here and goes up as it is.
    if (error instanceof EzFileError || error instanceof ZipError || error instanceof JsonTextError) {
      throw new AnonymiseError(`${name}: ${kind}: ${error.message}`);
    }
    // A reader that is not this codec's, JSON's own above all, quotes the text it failed on, so its message is not
    // passed on: what is said is which kind failed to read, which is enough to look at the file.
    if (error instanceof SyntaxError) throw new AnonymiseError(`${name}: ${kind}: a part of it does not parse`);
    throw error;
  }

}

/** What makes each kind anonymous, given the bytes, a name for messages and the tally. */
const KINDS: Readonly<Record<AnonymousKind, (bytes: Uint8Array, name: string, blanking: Blanking) => Uint8Array>> = {
  'ezhex': anonymiseEzhex,
  'compile-answer': anonymiseCompileAnswer,
  'zip': anonymiseZip,
  'region': anonymiseRegion,
  'json': anonymiseJson,
  'xml': anonymiseXml,
  'lines': anonymiseLines,
  'sysinfo': anonymiseSystemInformation,
  'file-print': anonymiseFilePrint,
};

/** A result that does not read as its input did: the message says which check, never what was in the file. */
function unread(name: string, kind: AnonymousKind, why: string): AnonymiseError {
  return new AnonymiseError(`${name}: the ${kind} made anonymous no longer reads: ${why}`);
}

/**
 * A compile: the header's fields blanked, the configuration after it kept byte for byte, so the header's stated length
 * and checksum still hold. A file whose configuration is written as hex inside the XML is blanked whole, since its
 * `<DATA>` elements carry no field this blanks. An update file of several phases is firmware, and refused.
 */
function anonymiseEzhex(
  bytes: Uint8Array,
  name: string,
  blanking: Blanking,
): Uint8Array {

  if (readPhases(bytes, name).length > 0) {
    throw new AnonymiseError(`${name}: an update file in phases, firmware and not a configuration`);
  }

  const before = parseEzhex(bytes, name);
  const region = decodePayload(bytes, name);
  let out: Uint8Array;

  if (region.encoding === 'hex-data-elements') {
    out = latin1Bytes(blankXml(latin1Of(bytes), blanking), name);
  } else {
    const split = before.structuralSplit ?? 0;
    const header = latin1Bytes(blankXml(latin1Of(bytes.subarray(0, split)), blanking), name);
    out = concatBytes([header, bytes.subarray(split)]);
  }

  // Read again: every check the header's statements allow comes out as it did, the configuration is the same bytes,
  // and a configuration that parsed still parses.
  const after = parseEzhex(out, name);
  const payload = decodePayload(out, name).payload;

  for (const [check, held] of Object.entries(before.checks)) {
    if (after.checks[check] !== held) throw unread(name, 'ezhex', `its check ${check} changed`);
  }

  if (!sameBytes(payload, region.payload)) throw unread(name, 'ezhex', 'its configuration changed');

  if (before.checks['payload_starts_with_a_known_container'] === true) parse(payload);

  return out;

}

/** The service's answer to a compile: an element stating its status and the length of the ZIP after it. */
const COMPILE_ANSWER = /^(\s*<RemoteConfiguration\b[^>]*?)\s*\/>\s*$/;

/** The answer's stated length of the ZIP. */
const STATED_LENGTH = /\blength=(['"])(\d+)\1/;

/**
 * The service's answer to a compile: its element, then a ZIP of the compile and its description, or nothing while
 * the compile runs. The ZIP's members are made anonymous by their own kinds, and the element's stated length is set to
 * the ZIP written, where it stated the one read.
 */
function anonymiseCompileAnswer(
  bytes: Uint8Array,
  name: string,
  blanking: Blanking,
): Uint8Array {

  const at = indexOf(bytes, ZIP_SIGNATURE);
  const head = latin1Of(at < 0 ? bytes : bytes.subarray(0, at));

  if (!COMPILE_ANSWER.test(head)) {
    throw new AnonymiseError(`${name}: a compile answer whose element is not the one the service writes`);
  }

  const blankedHead = blankXml(head, blanking);

  if (at < 0) return latin1Bytes(blankedHead, name);

  const zip = bytes.subarray(at);
  const written = anonymiseZip(zip, name, blanking);
  const stated = STATED_LENGTH.exec(blankedHead);
  // The length is restated only where it was the archive's; a length that said something else is kept as it was.
  const restated = stated !== null && Number(stated[2]) === zip.length
    ? blankedHead.replace(STATED_LENGTH, `length=${stated[1]}${written.length}${stated[1]}`)
    : blankedHead;
  const out = concatBytes([latin1Bytes(restated, name), written]);

  // Read again: the element is still the service's, and the archive after it is the one written.
  const again = indexOf(out, ZIP_SIGNATURE);

  if (!COMPILE_ANSWER.test(latin1Of(out.subarray(0, again)))) throw unread(name, 'compile-answer', 'its element');

  if (!sameBytes(out.subarray(again), written)) throw unread(name, 'compile-answer', 'its archive moved');

  return out;

}

/**
 * A ZIP: every member made anonymous by its own kind, so a member of no known kind refuses the archive. An archive in
 * which nothing changed is handed back as it was; one in which something did is written again, stored, with the
 * codec's ZIP writer.
 */
function anonymiseZip(
  bytes: Uint8Array,
  name: string,
  blanking: Blanking,
): Uint8Array {

  const members = readZip(bytes);
  const made: ZipMember[] = members.map((member) => ({
    name: member.name,
    bytes: anonymiseInto(member.bytes, `${name}:${member.name}`, blanking).bytes,
  }));

  if (made.every((member, index) => sameBytes(member.bytes, members[index]!.bytes))) return bytes;

  const out = writeZip(made);
  const again = readZip(out);

  if (again.length !== made.length) throw unread(name, 'zip', 'its members');

  for (const [index, member] of again.entries()) {
    if (member.name !== made[index]!.name || !sameBytes(member.bytes, made[index]!.bytes)) {
      throw unread(name, 'zip', `its member ${index + 1}`);
    }
  }

  return out;

}

/** Where a configuration sits in a file, from its magic to past its end marker. */
interface Extent {
  readonly start: number;
  readonly end: number;
}

/**
 * Every configuration in a file, each one the codec's reader parses, in order. A read of a remote's memory can hold
 * two, the configuration a firmware carries and the user's, and a magic inside code is passed over when it does not
 * parse.
 */
function containersIn(bytes: Uint8Array): Extent[] {

  const found: Extent[] = [];
  let from = 0;

  for (let tries = 0; from < bytes.length && tries < MOST_MAGICS; tries += 1) {

    const rest = bytes.subarray(from);
    let offset: number;

    try {
      offset = findMagic(rest).offset;
    } catch {
      break;
    }

    try {
      const extent = containerExtent(rest.subarray(offset));
      parse(extent.blob);
      found.push({ start: from + offset, end: from + offset + extent.blob.length });
      from = from + offset + extent.blob.length;
    } catch {
      from = from + offset + 1;
    }

  }

  return found;

}

/** Bytes that are all one value, which is how a field nobody wrote, or one blanked, looks. */
function uniform(bytes: Uint8Array): boolean {
  return bytes.every((b) => b === bytes[0]);
}

/**
 * Where each identity block starts, outside every configuration: a run of exactly sixteen `0xEE` bytes, the field
 * named the serial, followed by two sixteen byte fields neither of which is uniform, the two GUIDs that tell one remote
 * from another. That shape is the block's on the Harmony One, 600, 650, 665 and 700 in internal memory, on the 880 and
 * 885 in the bootloader's flash, on the 525 in its EEPROM, and in the copy of its first bytes some models keep at the
 * start of their external flash, `reference/usb-protocol/commands.md`. So the shape is looked for wherever a read
 * started, with no address and no model needed. A block already blanked is uniform and not found again.
 */
function identityBlocksIn(bytes: Uint8Array, containers: readonly Extent[]): number[] {

  const found: number[] = [];

  for (let at = bytes.indexOf(SERIAL_FILL); at >= 0 && at + 3 * FIELD_BYTES <= bytes.length;) {

    let run = 0;

    while (at + run < bytes.length && bytes[at + run] === SERIAL_FILL) run += 1;

    // A run of seventeen is a block whose first GUID starts with the fill byte; the block then starts where the run
    // does if that is on a sixteen byte boundary, as every block read is, and one byte later if not. A longer run is
    // fill, not a field.
    const start = run === FIELD_BYTES + 1 && at % FIELD_BYTES !== 0 ? at + 1 : at;
    const first = bytes.subarray(start + FIELD_BYTES, start + 2 * FIELD_BYTES);
    const second = bytes.subarray(start + 2 * FIELD_BYTES, start + 3 * FIELD_BYTES);
    // A block is never inside a configuration, whose pictures can hold any run of bytes.
    const inside = containers.some((extent) => start < extent.end && start + 3 * FIELD_BYTES > extent.start);
    const shaped = (run === FIELD_BYTES || run === FIELD_BYTES + 1) && second.length === FIELD_BYTES;

    if (shaped && !uniform(first) && !uniform(second) && !inside) found.push(start);

    at = bytes.indexOf(SERIAL_FILL, at + run);

  }

  return found;

}

/**
 * Bytes read off a remote: every identity block's two GUIDs filled as erased, the field named the serial left, since
 * it holds the same fill on every remote. Every configuration in the read is kept byte for byte. A read with neither
 * is not recognised, `kindOf`.
 */
function anonymiseRegion(
  bytes: Uint8Array,
  name: string,
  blanking: Blanking,
): Uint8Array {

  const containers = containersIn(bytes);
  const blocks = identityBlocksIn(bytes, containers);
  const out = Uint8Array.from(bytes);

  for (const at of blocks) out.fill(ERASED, at + FIELD_BYTES, at + 3 * FIELD_BYTES);

  blanking.count('identity block', blocks.length);

  // Read again: the same configurations at the same places, each the same bytes, and no identity left.
  const again = containersIn(out);

  if (again.length !== containers.length) throw unread(name, 'region', 'its configurations');

  for (const [index, extent] of again.entries()) {
    const was = containers[index]!;
    if (extent.start !== was.start || extent.end !== was.end) throw unread(name, 'region', 'a configuration moved');
    if (!sameBytes(out.subarray(extent.start, extent.end), bytes.subarray(was.start, was.end))) {
      throw unread(name, 'region', 'a configuration changed');
    }
  }

  if (identityBlocksIn(out, again).length > 0) throw unread(name, 'region', 'an identity block is left');

  return out;

}

/** A UTF-8 text's body and its byte order mark, which is kept. */
function textOf(bytes: Uint8Array, name: string): { mark: string; body: string } {

  const text = utf8Text(bytes);

  if (text === undefined) throw new AnonymiseError(`${name}: not UTF-8 text`);

  return text.startsWith(BYTE_ORDER_MARK)
    ? { mark: BYTE_ORDER_MARK, body: text.slice(1) }
    : { mark: '', body: text };

}

/** A text's blanked values blanked where they recur too, counted as found elsewhere. */
function withRecurring(text: string, blanking: Blanking): string {

  const recurring = blankRecurring(text, blanking);

  blanking.count('the same values elsewhere', recurring.times);

  return recurring.text;

}

/** A JSON document, a reply of the service or a Harmony Touch's: its fields, and their values where they recur. */
function anonymiseJson(
  bytes: Uint8Array,
  name: string,
  blanking: Blanking,
): Uint8Array {

  const text = textOf(bytes, name);
  const out = withRecurring(blankJson(text.body, blanking), blanking);

  try {
    JSON.parse(out);
  } catch {
    throw unread(name, 'json', 'it is no longer JSON');
  }

  return new TextEncoder().encode(text.mark + out);

}

/** The element names of an XML text in order, the shape a blanked XML text must keep. */
function elementsOf(text: string): string[] {
  return [...text.matchAll(/<\/?([A-Za-z_][\w.:-]*)/g)].map((match) => match[0]);
}

/** An XML document that is not a compile: its fields as elements, attributes and key and value pairs. */
function anonymiseXml(
  bytes: Uint8Array,
  name: string,
  blanking: Blanking,
): Uint8Array {

  const text = textOf(bytes, name);
  const out = withRecurring(blankXml(text.body, blanking), blanking);

  // There is no XML reader in the codec, and nothing here adds or removes markup, so the check is that every element
  // opens and closes where it did.
  const before = elementsOf(text.body);
  const after = elementsOf(out);

  if (before.length !== after.length || before.some((element, index) => element !== after[index])) {
    throw unread(name, 'xml', 'its elements changed');
  }

  return new TextEncoder().encode(text.mark + out);

}

/** A recorded exchange, a line at a time, each line keeping its kind. */
function anonymiseLines(
  bytes: Uint8Array,
  name: string,
  blanking: Blanking,
): Uint8Array {

  const text = textOf(bytes, name);
  const lines = text.body.split('\n');
  const blanked = lines.map((line) => {
    const ending = line.endsWith('\r') ? '\r' : '';
    return lineKind(line) === 'blank' ? line : blankRecordedLine(line.slice(0, line.length - ending.length), blanking) + ending;
  });
  const out = withRecurring(blanked.join('\n'), blanking);
  const again = out.split('\n');

  if (again.length !== lines.length) throw unread(name, 'lines', 'its lines');

  for (const [index, line] of again.entries()) {
    if (lineKind(line) !== lineKind(lines[index]!)) throw unread(name, 'lines', `its line ${index + 1}`);
  }

  return new TextEncoder().encode(text.mark + out);

}

/** The names a system information file states, in order, which a blanked one must still state. */
function namesOf(text: string): string[] {

  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map((line) => line.split(' ')[0]!);

}

/** A remote's system information file: the values of its blanked names, `serial_number` above all. */
function anonymiseSystemInformation(
  bytes: Uint8Array,
  name: string,
  blanking: Blanking,
): Uint8Array {

  const text = textOf(bytes, name);
  const out = withRecurring(blankSystemInformation(text.body, blanking), blanking);
  const before = namesOf(text.body);
  const after = namesOf(out);

  if (!isSystemInformation(out) || before.join('\n') !== after.join('\n')) {
    throw unread(name, 'sysinfo', 'its names changed');
  }

  return new TextEncoder().encode(text.mark + out);

}

/** Whether every byte is one a text file holds, the test the read script prints its text by. */
function printable(bytes: Uint8Array): boolean {
  return bytes.every((b) => (b >= 0x20 && b < 0x7f) || b === 0x0a || b === 0x0d || b === 0x09);
}

/**
 * A file printed as the read script prints one: its path and length, a dump of sixteen bytes a line, and the file
 * again as text when it is text. The layout is that script's, `packages/usb/bin/read-file.ts`.
 */
function filePrint(path: string, bytes: Uint8Array): string {

  const lines = [`${path}: ${bytes.length} bytes`];

  if (bytes.length === 0) return `${lines[0]}\n`;

  for (let at = 0; at < bytes.length; at += 16) {
    const row = bytes.subarray(at, at + 16);
    const hex = [...row].map((b) => b.toString(16).padStart(2, '0')).join(' ');
    const text = [...row].map((b) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '.')).join('');
    lines.push(`  ${at.toString(16).padStart(4, '0')}  ${hex.padEnd(47)}  ${text}`);
  }

  const tail = printable(bytes)
    ? `\nas text:\n${latin1Of(bytes)}\n`
    : '\nnot text: at least one byte is outside the printable range\n';

  return `${lines.join('\n')}\n${tail}`;

}

/** The path and the bytes of a file print, read back from its dump. */
function readFilePrint(text: string, name: string): { path: string; bytes: Uint8Array } {

  const lines = text.split('\n');
  const header = FILE_PRINT_HEADER.exec(lines[0]!.replace(/\r$/, ''));

  if (header === null) throw new AnonymiseError(`${name}: not a file print`);

  const length = Number(header[2]);
  const bytes: number[] = [];

  for (const line of lines.slice(1)) {
    const row = /^ {2}[0-9a-f]{4,} {2}((?:[0-9a-f]{2} ?)+)/.exec(line);
    if (row === null) break;
    for (const hex of row[1]!.trim().split(' ')) bytes.push(Number.parseInt(hex, 16));
  }

  if (bytes.length !== length) throw new AnonymiseError(`${name}: a file print whose dump is not its stated length`);

  return { path: header[1]!, bytes: Uint8Array.from(bytes) };

}

/**
 * A file read off a remote and printed: the file inside made anonymous by its own kind, and the print made again from
 * it. A print that is not exactly what the read script writes for its bytes is refused, since then the text beside
 * the dump could hold what the dump does not.
 */
function anonymiseFilePrint(
  bytes: Uint8Array,
  name: string,
  blanking: Blanking,
): Uint8Array {

  const text = textOf(bytes, name).body;
  const read = readFilePrint(text, name);

  if (filePrint(read.path, read.bytes) !== text) {
    throw new AnonymiseError(`${name}: a file print that is not exactly what the read script writes for its bytes`);
  }

  const inner = anonymiseInto(read.bytes, `${name}:${read.path}`, blanking).bytes;
  const out = filePrint(read.path, inner);

  if (!sameBytes(readFilePrint(out, name).bytes, inner)) throw unread(name, 'file-print', 'its dump');

  return new TextEncoder().encode(out);

}
