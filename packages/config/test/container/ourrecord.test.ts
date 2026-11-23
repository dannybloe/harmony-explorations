/**
 * **Our record, encoded and read back**, decision 52: the bytes `encodeOurRecord` gives for what a record says, and
 * what `ourRecord` reads out of a configuration that carries them. The record in a built configuration, on every family
 * that builds one, is `test/families/ourrecord.test.ts`; what a document's record says and a document held against it
 * are `test/recipe/record.test.ts`; this file holds the encoding on its own terms, with no build of a document.
 *
 * **What a reader must never do is hand an application a record that was not the one built**, since an application
 * finds its document by it. So the refusals are the point of most of these tests: a record of this version that is
 * marked as ours and does not read, a byte flipped in its text, a length that runs past base slot 1, padding that is not
 * zero, text that is not a record's, is an `OurRecordError`, while bytes that are not marked as ours read as no record
 * at all. Each refusal is a damage made to a good record, and the good record reads, so every test here has its control
 * in the same configuration.
 *
 * **A record of a version this build does not read is answered, not refused**: an earlier build's record on a remote is
 * an ordinary thing to meet, and the twelve bytes every version opens with find it, account for it and retire it. Held
 * with synthetic records of versions 1 and 3, made here, since no earlier record is kept in this repository.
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
  canonicalJson,
  bytes as byteUtil,
  encodeOurRecord,
  OUR_RECORD_MAX_BYTES,
  OUR_RECORD_VERSION,
  ourRecord,
  ourRecordExtent,
  OurRecordError,
  retiringOurRecord,
  SDK_VERSION,
  type OurRecordContent,
} from '../../src/internal.ts';

const BUILT_AT = '2026-11-18T12:00:00';
const EMPTY_350 = { model: { name: 'Harmony 350', skin: 104 }, devices: [], activities: [] };

/** What a record says, of a document of two devices, one of them kept on its own codes, and one activity. */
const CONTENT: OurRecordContent = {
  documentId: '0b0c5a9e1c2d4e5f8a9b0c1d2e3f4a5b',
  checksum: 'ab'.repeat(32),
  devices: [
    { name: 'Télé', catalogue: { entry: 'LG/OLED65G26LA', source: 'archive', manufacturer: 'LG', model: 'OLED65G26LA' } },
    { name: 'Box "oud"' },
  ],
  activities: [{ name: 'TV kijken', type: 'WatchTV' }],
};

/** The empty Harmony 350 as the family builds it, with no record. */
function plain(): Uint8Array {
  const built = buildFromRecipe(EMPTY_350, { builtAt: BUILT_AT, record: false });
  assert.equal(built.kind, 'configuration');
  return (built as { bytes: Uint8Array }).bytes;
}

/** `bytes` with a record of `content` put in after the name tree. */
const carrying = (bytes: Uint8Array, content: OurRecordContent): Uint8Array => withOurRecord(bytes, encodeOurRecord(content));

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

test('what a record says reads back as it was, with the record\'s version and the FHSDK\'s', () => {

  const bytes = carrying(plain(), CONTENT);
  const record = ourRecord(parse(bytes));

  assert.deepEqual(record, {
    kind: 'record',
    version: OUR_RECORD_VERSION,
    sdkVersion: SDK_VERSION,
    ...CONTENT,
    size: encodeOurRecord(CONTENT).length,
  });

  // A whole record is a multiple of 16 bytes, so everything after it keeps its alignment.
  assert.equal(record.size % 16, 0);
  // The record is the only thing added: the configuration grew by exactly its bytes.
  assert.equal(bytes.length, plain().length + record.size);
  // A record says names and references, and is small: this one is 368 bytes.
  assert.equal(record.size, 368);

  // A document with no id and devices with no catalogue reads back so, nothing filled in.
  const bare = { checksum: CONTENT.checksum, devices: [{ name: 'Box' }], activities: [] };
  assert.deepEqual(ourRecord(parse(carrying(plain(), bare))), {
    kind: 'record',
    version: OUR_RECORD_VERSION,
    sdkVersion: SDK_VERSION,
    ...bare,
    size: encodeOurRecord(bare).length,
  });

});

test('a configuration without a record reads as having none, and so do bytes there that are not marked as ours', () => {

  assert.equal(ourRecord(parse(plain())), undefined, 'nothing between the tree and base slot 1');

  // The control: the same configuration with a record reads one.
  const bytes = carrying(plain(), CONTENT);
  assert.notEqual(ourRecord(parse(bytes)), undefined);

  // The mark's first byte changed: what sits there is not ours, so it reads as none rather than as damage.
  const at = placed(bytes);
  const unmarked = bytes.slice();
  unmarked[at.base + at.start] = 0x58;
  assert.equal(ourRecord(parse(unmarked)), undefined);

});

/** Where the text's length sits in a record, after the head and the FHSDK's version, as an offset from its mark. */
const TEXT_LENGTH_AT = 8 + 1 + 3 + 1 + SDK_VERSION.length;
const TEXT_AT = TEXT_LENGTH_AT + 2;

/** A little endian word of `width` bytes written into `copy` at `at`. */
function put(copy: Uint8Array, at: number, value: number, width: number): void {
  for (let k = 0; k < width; k += 1) copy[at + k] = (value >>> (8 * k)) & 0xff;
}

test('a record that is marked as ours and does not read is refused, never read as none, each fault by its own check', () => {

  const bytes = carrying(plain(), CONTENT);
  const at = placed(bytes);
  const textLength = bytes[at.base + at.start + TEXT_LENGTH_AT]! | (bytes[at.base + at.start + TEXT_LENGTH_AT + 1]! << 8);
  const crcAt = TEXT_AT + textLength;

  const damaged = (change: (copy: Uint8Array, start: number) => void, message: RegExp): void => {
    const copy = bytes.slice();
    change(copy, at.base + at.start);
    assert.throws(
      () => ourRecord(parse(copy)),
      (error: unknown) => error instanceof OurRecordError && message.test(error.message),
      String(message),
    );
  };

  // A length that runs past base slot 1.
  damaged((copy, start) => { copy[start + 11] = 0x7f; }, /runs past base slot 1/);
  // A text stated longer than the record holds.
  damaged((copy, start) => put(copy, start + TEXT_LENGTH_AT, 0xffff, 2), /a field runs past its stated length/);
  // A letter of the text changed, the CRC-32 as it was.
  damaged((copy, start) => { copy[start + TEXT_AT + 20]! ^= 0x01; }, /does not match its CRC-32/);
  // The CRC-32 changed, the text intact.
  damaged((copy, start) => { copy[start + crcAt]! ^= 0x01; }, /does not match its CRC-32/);
  // The padding's last byte not zero: whatever sits there is not padding of ours. There is padding to damage.
  assert.ok(at.length - (crcAt + 4) > 0, `${at.length - (crcAt + 4)} bytes of padding`);
  damaged((copy, start) => { copy[start + at.length - 1] = 0x01; }, /not its padding/);

  // Text that is JSON and is not a record's, its CRC-32 made to match: a checksum that is not 64 hex digits.
  damaged((copy, start) => {
    const from = start + TEXT_AT;
    const text = new TextDecoder().decode(copy.subarray(from, from + textLength)).replace('"checksum":"ab', '"checksum":"xy');
    copy.set(new TextEncoder().encode(text), from);
    put(copy, start + crcAt, byteUtil.crc32(copy.subarray(start + 12, start + crcAt)), 4);
  }, /not a record's: .*checksum is not 64 hex digits/);

});

/** A record of another version as an earlier or a later build would have laid it out: the twelve bytes and filler. */
function otherVersion(version: number, size: number): Uint8Array {

  const out = new Uint8Array(size);
  out.set(new TextEncoder().encode('FHSDKREC'));
  out[8] = version;
  put(out, 9, size - 12, 3);
  // What follows is nothing this build can read, and need not be.
  out.fill(0x5a, 12);

  return out;

}

test('a record of a version this build does not read is answered as that, found, accounted and retired, never thrown', () => {

  for (const version of [1, OUR_RECORD_VERSION + 1]) {

    const bytes = withOurRecord(plain(), otherVersion(version, 4096));
    const c = parse(bytes);

    assert.deepEqual(ourRecord(c), { kind: 'another-version', version, size: 4096 }, `version ${version}`);
    assert.deepEqual(ourRecordExtent(c)!.length, 4096);

    // An edit retires it as it retires one of this version.
    assert.notEqual(retiringOurRecord(c), undefined);

    // Not given a second: it is a record of ours all the same.
    assert.throws(() => carrying(bytes, CONTENT), /already/);

  }

});

test('a record too large to carry is refused, saying how large it would be; the largest setup a model takes fits', () => {

  const letters = (n: number, seed: string): string => `${seed}${'x'.repeat(n - seed.length)}`;

  // Fifteen devices, the most a model takes, each name, entry, manufacturer and model forty letters long, and twenty
  // four activities, each name forty letters long.
  const most: OurRecordContent = {
    documentId: CONTENT.documentId!,
    checksum: CONTENT.checksum,
    devices: Array.from({ length: 15 }, (_, k) => ({
      name: letters(40, `device ${k}`),
      catalogue: {
        entry: letters(40, `maker/${k}`),
        source: 'archive',
        manufacturer: letters(40, 'maker'),
        model: letters(40, `model ${k}`),
      },
    })),
    activities: Array.from({ length: 24 }, (_, k) => ({ name: letters(40, `activity ${k}`), type: 'ListenToMusic' })),
  };
  assert.equal(encodeOurRecord(most).length, 5664);

  // A name long enough to pass the limit, refused with the size it would make.
  const long = { ...CONTENT, devices: [{ name: 'x'.repeat(OUR_RECORD_MAX_BYTES) }] };
  assert.throws(
    () => encodeOurRecord(long),
    (error: unknown) => error instanceof OurRecordError
      && new RegExp(`would be \\d+ bytes, and a record holds at most ${OUR_RECORD_MAX_BYTES}`).test(error.message),
  );

});

test('content that is not what a record holds is refused before anything is written', () => {

  const refused = (content: unknown, message: RegExp): void => {
    assert.throws(() => encodeOurRecord(content as OurRecordContent), message);
  };

  refused({ ...CONTENT, checksum: 'abc' }, /checksum is not 64 hex digits/);
  refused({ ...CONTENT, document: {} }, /has a member document/);
  refused({ ...CONTENT, devices: [{ name: '' }] }, /device 1's name is not a name/);
  refused({ ...CONTENT, devices: [{ name: 'TV', catalogue: { manufacturer: 'LG' } }] }, /catalogue entry is not a name/);
  refused({ ...CONTENT, activities: [{ name: 'TV kijken' }] }, /activity 1's type is not a name/);

  // The control: the content as it is, written.
  assert.ok(encodeOurRecord(CONTENT).length > 0);

});

test('the canonical JSON of a value is the same whatever the order of its members, and leaves out what JSON leaves out', () => {

  assert.equal(canonicalJson({ b: 1, a: [{ d: 2, c: 'é' }] }), '{"a":[{"c":"é","d":2}],"b":1}');
  assert.equal(canonicalJson({ a: [{ c: 'é', d: 2 }], b: 1 }), canonicalJson({ b: 1, a: [{ d: 2, c: 'é' }] }));
  assert.equal(canonicalJson({ a: 1, b: undefined }), canonicalJson({ a: 1 }));

  // The same content gives the same record, byte for byte, whatever order it was written in.
  const reordered: OurRecordContent = {
    activities: CONTENT.activities,
    devices: CONTENT.devices,
    checksum: CONTENT.checksum,
    documentId: CONTENT.documentId!,
  };
  assert.deepEqual(encodeOurRecord(reordered), encodeOurRecord(CONTENT));

  // A value JSON cannot write is refused.
  const cycle: Record<string, unknown> = {};
  cycle['self'] = cycle;
  assert.throws(() => canonicalJson(cycle), OurRecordError);
  assert.throws(() => canonicalJson(undefined), OurRecordError);

});

test('a configuration that carries a record is not given a second', () => {
  const bytes = carrying(plain(), CONTENT);
  assert.throws(() => carrying(bytes, CONTENT), (error: unknown) => error instanceof OurRecordError && /already/.test(error.message));
});
