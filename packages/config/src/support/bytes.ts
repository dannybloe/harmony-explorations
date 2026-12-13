/**
 * Bounds-checked little-endian reads over a byte array.
 *
 * Python's `struct.unpack_from` raises when it runs off the end of a buffer, and the parser this
 * is a port of leans on that: several of its checks are written as "read it and see". JavaScript
 * does the opposite and hands back `undefined`, which then becomes `NaN` in arithmetic and a
 * plausible-looking wrong answer three functions later. So every read goes through here, and
 * running off the end is an error with an offset in it.
 *
 * The 24-bit read is not a convenience. Six sections per config are arrays of three-byte flash
 * pointers, because 24 bits covers the whole config region and the fourth byte would have cost
 * 8 KiB in one section of the Harmony 700 config alone.
 */

export class BytesError extends RangeError {}

function at(data: Uint8Array, offset: number): number {
  const byte = data[offset];
  if (byte === undefined) {
    throw new BytesError(`read at offset ${offset} is outside a ${data.length} byte buffer`);
  }
  return byte;
}

export function u8(data: Uint8Array, offset: number): number {
  return at(data, offset);
}

export function u16(data: Uint8Array, offset: number): number {
  return at(data, offset) | (at(data, offset + 1) << 8);
}

export function u24(data: Uint8Array, offset: number): number {
  return at(data, offset) | (at(data, offset + 1) << 8) | (at(data, offset + 2) << 16);
}

export function u32(data: Uint8Array, offset: number): number {
  // Assembled with multiplication rather than a shift, because `<< 24` in JavaScript produces a
  // signed 32-bit result and a flash address with the top bit set would come back negative.
  return u24(data, offset) + at(data, offset + 3) * 0x1000000;
}

/** The unsigned little-endian integer of `width` bytes at `offset`. */
export function uint(data: Uint8Array, offset: number, width: number): number {
  switch (width) {
    case 1:
      return u8(data, offset);
    case 2:
      return u16(data, offset);
    case 3:
      return u24(data, offset);
    case 4:
      return u32(data, offset);
    default:
      throw new BytesError(`no ${width} byte integer reader`);
  }
}

/** ASCII text of `length` bytes at `offset`, for the four letter cookies and markers. */
export function ascii(data: Uint8Array, offset: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) out += String.fromCharCode(at(data, offset + i));
  return out;
}

/** Whether `data` holds `needle` at `offset`, false rather than throwing when it runs off. */
export function matchesAt(data: Uint8Array, offset: number, needle: Uint8Array): boolean {
  if (offset < 0 || offset + needle.length > data.length) return false;
  for (let i = 0; i < needle.length; i += 1) {
    if (data[offset + i] !== needle[i]) return false;
  }
  return true;
}

/** Offset of the first occurrence of `needle` at or after `from`, or -1. */
export function indexOf(data: Uint8Array, needle: Uint8Array, from = 0): number {
  if (needle.length === 0) return from;
  // The first byte is found by the typed array's own `indexOf`, which runs in native code, and only those offsets
  // are compared whole. It was a byte by byte loop here, and `parse` runs five of these over a whole
  // configuration, four of them for cookies the file does not hold, which made parsing most of what a composer's
  // test costs. Node's `Buffer.indexOf` is faster still and is not used, so that the codec runs where there is
  // no Node. The answer is the same: the first match at or after `from`.
  const last = data.length - needle.length;
  const first = needle[0] as number;
  for (let off = data.indexOf(first, Math.max(0, from)); off >= 0 && off <= last; off = data.indexOf(first, off + 1)) {
    if (matchesAt(data, off, needle)) return off;
  }
  return -1;
}

/**
 * Bytes as single byte text, one character a byte, so an offset in the text is an offset in the bytes: how a file that
 * is text and bytes at once, or bytes of no known encoding, is searched and edited as text. `bytesOf` is its inverse.
 */
export function latin1Of(bytes: Uint8Array): string {
  let out = '';
  // In pieces, because spreading a megabyte into one call overflows the stack.
  for (let i = 0; i < bytes.length; i += 0x8000) {
    out += String.fromCharCode(...bytes.subarray(i, Math.min(i + 0x8000, bytes.length)));
  }
  return out;
}

/** The bytes of an ASCII string, for spelling cookies out where they are used. */
export function bytesOf(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) out[i] = text.charCodeAt(i) & 0xff;
  return out;
}

/**
 * Bytes as lower case hexadecimal, two digits each, as `Buffer`'s `toString('hex')` spells them, which every caller
 * here used while the codec's core still loaded Node.
 */
export function hexOf(bytes: Uint8Array): string {
  let out = '';
  for (const byte of bytes) out += byte.toString(16).padStart(2, '0');
  return out;
}

/**
 * Whether two byte arrays hold the same bytes: `@freeharmony-sdk/base`'s one copy, re-exported under its name; it
 * sits there so that `packages/usb` reaches the same copy.
 */
export { sameBytes } from '@freeharmony-sdk/base/bytes';

/**
 * CRC-32, the one PNG's chunks and a ZIP's entries both carry, ISO 3309's polynomial reflected, `0xedb88320`, and the
 * value `zlib`'s `crc32` answers. Computed rather than tabulated: it runs four times per image and once per metadata
 * archive. It was `png.ts`'s own until the metadata archive stopped asking Node's zlib.
 */
export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** SHA-256's round constants, FIPS 180-4 section 4.2.2. */
const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

/**
 * **SHA-256 of `bytes`, as 64 lower case hex digits**, FIPS 180-4, the digest `createHash('sha256')` answers.
 *
 * Computed here rather than asked of the host, `support/resources.ts`, since what needs it is reading: our record states
 * the checksum of the document it was built from, and an application holds a document against a record it read with no
 * resource supplied, as every reader of the main entry works. The host's digest stays what a build's fingerprint and a
 * drawn picture's name are taken with; the two agree, which `test/support/bytes.test.ts` holds over many lengths.
 */
export function sha256Hex(bytes: Uint8Array): string {

  // The message padded: a one bit, zeros, and its length in bits as a big endian 64 bit number, to whole blocks of 64.
  const blocks = Math.ceil((bytes.length + 9) / 64);
  const padded = new Uint8Array(blocks * 64);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bytes.length / 0x20000000));
  view.setUint32(padded.length - 4, (bytes.length * 8) >>> 0);

  const hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Uint32Array(64);
  const rotate = (x: number, n: number): number => (x >>> n) | (x << (32 - n));

  for (let block = 0; block < blocks; block += 1) {

    for (let t = 0; t < 16; t += 1) w[t] = view.getUint32(block * 64 + t * 4);
    for (let t = 16; t < 64; t += 1) {
      const s0 = rotate(w[t - 15]!, 7) ^ rotate(w[t - 15]!, 18) ^ (w[t - 15]! >>> 3);
      const s1 = rotate(w[t - 2]!, 17) ^ rotate(w[t - 2]!, 19) ^ (w[t - 2]! >>> 10);
      w[t] = (w[t - 16]! + s0 + w[t - 7]! + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = hash as [number, number, number, number, number, number, number, number];

    for (let t = 0; t < 64; t += 1) {
      const s1 = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25);
      const choice = (e & f) ^ (~e & g);
      const first = (h + s1 + choice + SHA256_K[t]! + w[t]!) >>> 0;
      const s0 = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const second = (s0 + majority) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + first) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (first + second) >>> 0;
    }

    const next = [a, b, c, d, e, f, g, h];
    for (let k = 0; k < 8; k += 1) hash[k] = (hash[k]! + next[k]!) >>> 0;

  }

  return hash.map((word) => word.toString(16).padStart(8, '0')).join('');

}

/** Several byte arrays one after another in a new one, as `Buffer.concat` joins them. */
export function concatBytes(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, one) => sum + one.length, 0));
  let at = 0;
  for (const one of parts) {
    out.set(one, at);
    at += one.length;
  }
  return out;
}
