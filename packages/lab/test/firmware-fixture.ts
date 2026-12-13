/**
 * A made up firmware file with a record of its own, a pretend archive.org and a throwaway cache, for the tests of the
 * firmware fetch and of the check before a whole run. A test cannot hold real firmware, so these stand in for it.
 *
 * Not a test file itself, so the runner does not pick it up.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crc32 } from 'node:zlib';

import { sha256Hex, type FirmwareArchive } from '../src/firmwarearchive.ts';

/** A ZIP of `members`, each stored under `method`, the way the codec writes a firmware file when it is 0. */
export function zip(members: readonly { name: string; bytes: Uint8Array }[], method = 0): Uint8Array {

  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;

  for (const member of members) {

    const name = Buffer.from(member.name);
    const crc = crc32(member.bytes);
    const local = Buffer.alloc(30);

    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(method, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(member.bytes.length, 18);
    local.writeUInt32LE(member.bytes.length, 22);
    local.writeUInt16LE(name.length, 26);

    const central = Buffer.alloc(46);

    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(method, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(member.bytes.length, 20);
    central.writeUInt32LE(member.bytes.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);

    locals.push(local, name, Buffer.from(member.bytes));
    centrals.push(central, name);
    offset += local.length + name.length + member.bytes.length;

  }

  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);

  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(members.length, 8);
  end.writeUInt16LE(members.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);

  return new Uint8Array(Buffer.concat([...locals, directory, end]));

}

export const NAME = 'harmony-test-1.0-0123abcd';
export const URL_OF_NAME = `https://archive.org/download/${NAME}/${NAME}.zip`;
export const IMAGE = new Uint8Array(100).map((_, at) => (at * 7) & 0xff);

export const FILE = zip([
  { name: `${NAME}.bin`, bytes: IMAGE },
  { name: `${NAME}.json`, bytes: new TextEncoder().encode('{}\n') },
]);

/** A record of the made up file: its whole image, and its first 64 bytes as a second image, as the 600's is cut. */
export const RECORD: FirmwareArchive = {
  files: [{ name: NAME, url: URL_OF_NAME, sha256: sha256Hex(FILE) }],
  images: [
    {
      image: 'whole',
      file: NAME,
      bytes: 100,
      sha256: sha256Hex(IMAGE),
    },
    {
      image: 'cut',
      file: NAME,
      bytes: 64,
      sha256: sha256Hex(IMAGE.subarray(0, 64)),
    },
  ],
};

/** A pretend archive.org answering every address with `answer`, and the addresses it was asked for. */
export function pretend(answer: () => Uint8Array): { fetcher: (url: string) => Promise<Uint8Array>; asked: string[] } {

  const asked: string[] = [];

  const fetcher = async (url: string): Promise<Uint8Array> => {
    asked.push(url);
    return answer();
  };

  return { fetcher, asked };

}

/** A fresh empty cache for one test, removed after it. */
export function withCache(body: (cache: string) => Promise<void>): () => Promise<void> {

  return async () => {

    const cache = mkdtempSync(join(tmpdir(), 'harmony-firmware-cache-'));

    try {
      await body(cache);
    } finally {
      rmSync(cache, { recursive: true, force: true });
    }

  };

}
