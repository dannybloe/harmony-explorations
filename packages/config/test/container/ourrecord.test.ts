/**
 * **Our record, encoded and read back**, decision 48: the bytes `encodeOurRecord` gives for a document, and what
 * `ourRecord` reads out of a configuration that carries them. The record in a built configuration, on every family that
 * builds one, is `test/families/ourrecord.test.ts`; this file holds the encoding on its own terms, with no build.
 *
 * **What a reader must never do is hand an application a document that was not the one built.** So the refusals are the
 * point of most of these tests: a record that is marked as ours and does not read, a byte flipped in its text, a length
 * that runs past base slot 1, a version newer than this FHSDK reads, is an `OurRecordError`, while bytes that are not
 * marked as ours read as no record at all. Each refusal is a damage made to a good record, and the good record reads, so
 * every test here has its control in the same configuration.
 *
 * The configuration the record sits in here is the empty Harmony 350's, built with the record left out and given one by
 * `withOurRecord`: the file family draws nothing, so it builds in a moment and with no resource.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { buildFromRecipe, parse } from '../../src/index.ts';
import { withOurRecord } from '../../src/build.ts';
import {
  encodeOurRecord,
  OUR_RECORD_MAX_BYTES,
  OUR_RECORD_VERSION,
  ourRecord,
  ourRecordExtent,
  OurRecordError,
  SDK_VERSION,
} from '../../src/internal.ts';

const BUILT_AT = '2026-11-18T12:00:00';
const EMPTY_350 = { model: { name: 'Harmony 350', skin: 104 }, devices: [], activities: [] };

/** The empty Harmony 350 as the family builds it, with no record. */
function plain(): Uint8Array {
  const built = buildFromRecipe(EMPTY_350, { builtAt: BUILT_AT, record: false });
  assert.equal(built.kind, 'configuration');
  return (built as { bytes: Uint8Array }).bytes;
}

/** `bytes` with the record of `document` put in after the name tree. */
const carrying = (bytes: Uint8Array, document: unknown): Uint8Array => withOurRecord(bytes, encodeOurRecord(document));

/** Where the record sits in `bytes`, as a blob offset, read by the extent the coverage claims. */
function placed(bytes: Uint8Array): { readonly start: number; readonly length: number; readonly base: number } {
  const c = parse(bytes);
  const extent = ourRecordExtent(c);
  assert.ok(extent !== undefined, 'the configuration carries a record');
  // A blob offset is a file offset less where the container starts in the file.
  return { ...extent, base: c.blobOffset };

}

test('the FHSDK\'s version a record states is the one the codec\'s package carries', () => {
  const manifest = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string };
  assert.equal(SDK_VERSION, manifest.version);
});

test('a document carried reads back as the same document, with the record\'s version and the FHSDK\'s', () => {
  const document = { model: { name: 'Harmony 350', skin: 104 }, devices: [], activities: [], about: 'Ünïcode, and a quote "' };
  const bytes = carrying(plain(), document);
  const record = ourRecord(parse(bytes));
  assert.ok(record !== undefined);
  assert.deepEqual(record.document, document);
  assert.equal(record.version, OUR_RECORD_VERSION);
  assert.equal(record.sdkVersion, SDK_VERSION);
  assert.equal(record.size, encodeOurRecord(document).length);
  // A whole record is a multiple of 16 bytes, so everything after it keeps its alignment.
  assert.equal(record.size % 16, 0);
  // The record is the only thing added: the configuration grew by exactly its bytes.
  assert.equal(bytes.length, plain().length + record.size);
});

test('a configuration without a record reads as having none, and so do bytes there that are not marked as ours', () => {
  assert.equal(ourRecord(parse(plain())), undefined, 'nothing between the tree and base slot 1');
  // The control: the same configuration with a record reads one.
  const bytes = carrying(plain(), EMPTY_350);
  assert.notEqual(ourRecord(parse(bytes)), undefined);
  // The mark's first byte changed: what sits there is not ours, so it reads as none rather than as damage.
  const at = placed(bytes);
  const unmarked = bytes.slice();
  unmarked[at.base + at.start] = 0x58;
  assert.equal(ourRecord(parse(unmarked)), undefined);
});

/** Where the fields after the FHSDK's version sit in a record, as offsets from its mark. */
const TEXT_LENGTH_AT = 8 + 1 + 3 + 1 + SDK_VERSION.length;
const CRC_AT = TEXT_LENGTH_AT + 4;
const COUNT_AT = CRC_AT + 4;
const FIRST_PIECE_AT = COUNT_AT + 2;

/** A little endian `u32` written into `copy` at `at`. */
function putU32(copy: Uint8Array, at: number, value: number): void {
  for (let k = 0; k < 4; k += 1) copy[at + k] = (value >>> (8 * k)) & 0xff;
}

/** Where a record's last piece ends, read off its own fields, as an offset from its mark. */
function piecesEnd(record: Uint8Array): number {

  const count = record[COUNT_AT]! | (record[COUNT_AT + 1]! << 8);
  let at = FIRST_PIECE_AT;
  for (let k = 0; k < count; k += 1) at += 2 + (record[at]! | (record[at + 1]! << 8));

  return at;

}

test('a record that is marked as ours and does not read is refused, never read as none, each fault by its own check', () => {
  const bytes = carrying(plain(), EMPTY_350);
  const at = placed(bytes);
  const damaged = (change: (copy: Uint8Array, start: number) => void, message: RegExp): void => {
    const copy = bytes.slice();
    change(copy, at.base + at.start);
    assert.throws(
      () => ourRecord(parse(copy)),
      (error: unknown) => error instanceof OurRecordError && message.test(error.message),
      String(message),
    );
  };
  const textLength = new DataView(bytes.buffer, bytes.byteOffset + at.base + at.start + TEXT_LENGTH_AT, 4).getUint32(0, true);

  // A version newer than this FHSDK reads.
  damaged((copy, start) => { copy[start + 8] = OUR_RECORD_VERSION + 1; }, /of version 2, and this FHSDK reads version 1/);
  // A length that runs past base slot 1.
  damaged((copy, start) => { copy[start + 11] = 0x7f; }, /runs past base slot 1/);
  // A text longer than its pieces can hold, refused before anything is inflated.
  damaged((copy, start) => putU32(copy, start + TEXT_LENGTH_AT, 0x7fffffff), /cannot fit 1 pieces/);
  // A text stated one byte shorter than the piece gives: the piece may not inflate past it.
  damaged((copy, start) => putU32(copy, start + TEXT_LENGTH_AT, textLength - 1), /does not inflate: the stream inflates past/);
  // A text stated one byte longer than the piece gives.
  damaged((copy, start) => putU32(copy, start + TEXT_LENGTH_AT, textLength + 1), /bytes where it states/);
  // The first piece's first byte made a block of type 3, which no deflate stream holds.
  damaged((copy, start) => { copy[start + FIRST_PIECE_AT + 2] = 0x07; }, /does not inflate: block type 3/);
  // The CRC-32 changed, the text intact.
  damaged((copy, start) => { copy[start + CRC_AT]! ^= 0x01; }, /does not match its CRC-32/);
  // The padding's last byte not zero: whatever sits there is not padding of ours. There is padding to damage.
  const end = piecesEnd(bytes.subarray(at.base + at.start, at.base + at.start + at.length));
  assert.ok(at.length - end > 0, `${at.length - end} bytes of padding`);
  damaged((copy, start) => { copy[start + at.length - 1] = 0x01; }, /not its padding/);
});

test('a document too large to carry is refused, saying how large its record would be', () => {
  // Text that deflates poorly: a pseudo random run of letters, so the record grows with the text.
  let seed = 7;
  const letters = Array.from({ length: 120000 }, () => {
    // `Math.imul`, since a plain product passes 2^53 and loses the low bits the letter is taken from.
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return String.fromCharCode(0x21 + ((seed >>> 16) % 90));
  }).join('');
  assert.throws(() => encodeOurRecord({ about: letters }),
    (error: unknown) => error instanceof OurRecordError && new RegExp(`would be \\d+ bytes, and a record holds at most ${OUR_RECORD_MAX_BYTES}`).test(error.message));
  // The control: a document of the same length that deflates well fits, in more than one piece.
  const repeated = encodeOurRecord({ about: 'a'.repeat(120000) });
  assert.ok(repeated.length < OUR_RECORD_MAX_BYTES);
  assert.deepEqual(ourRecord(parse(carrying(plain(), { about: 'a'.repeat(120000) })))!.document, { about: 'a'.repeat(120000) });
});

test('a document JSON cannot hold, or does not give back as it was, is refused', () => {
  const cycle: Record<string, unknown> = {};
  cycle['self'] = cycle;
  assert.throws(() => encodeOurRecord(cycle), OurRecordError);
  assert.throws(() => encodeOurRecord(undefined), OurRecordError);
  // Each of these JSON writes without a complaint and gives back something else.
  for (const changed of [{ about: undefined }, { level: Number.NaN }, { at: new Date(0) }, [1, undefined], new Map()]) {
    assert.throws(() => encodeOurRecord(changed), /does not give it back as it is/, JSON.stringify(changed));
  }
  // The control: a document of plain values, null and a minus zero among them, is carried.
  assert.deepEqual(ourRecord(parse(carrying(plain(), { a: null, b: [-0, 'x', true], c: {} })))!.document, { a: null, b: [0, 'x', true], c: {} });
});

test('a configuration that carries a record is not given a second', () => {
  const bytes = carrying(plain(), EMPTY_350);
  assert.throws(() => carrying(bytes, EMPTY_350), (error: unknown) => error instanceof OurRecordError && /already/.test(error.message));
});
