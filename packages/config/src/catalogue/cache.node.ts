/**
 * **A cache that is a folder on disk**, for the archive read over the network, `networkArchiveSource`: every file the
 * source was given is kept as a file under the folder, at the path its key names, so a device asked for twice is
 * fetched once and what was fetched is still there the next time the application starts.
 *
 * Apart from the core because it writes the disk, which the codec's core never does; an application that loads the
 * core where there is no disk gives a cache of its own, `DeviceCache`.
 *
 * **A key is the archive's own path of a file, under its release**, `20261110/devices/Sony/KDL-32W705B.json`, and the
 * names in it come out of the publisher's indexes. So a key is held to the folder before anything is read or written:
 * one that would leave it, by a part of `..`, an absolute path or an empty part, is refused, since a name in somebody
 * else's index must never choose where this writes.
 *
 * **A file is written whole or not at all**: under another name first and then renamed, so a write that stops part
 * way leaves no half a file for the next read to take as the archive's.
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';

import { ArchiveError } from './archive.ts';
import type { DeviceCache } from './search.ts';

/** The file a key names under `folder`, or the refusal of a key that names none inside it. */
function fileOf(folder: string, key: string): string {

  const parts = key.split('/');

  if (parts.some((part) => part === '' || part === '.' || part === '..' || part.includes('\\') || part.includes('\0'))) {
    throw new ArchiveError(`the cache keeps nothing under ${JSON.stringify(key)}: it names no file inside the cache's folder`);
  }

  const root = resolve(folder);
  const file = resolve(root, ...parts);

  if (!file.startsWith(root + sep)) {
    throw new ArchiveError(`the cache keeps nothing under ${JSON.stringify(key)}: it names no file inside the cache's folder`);
  }

  return file;

}

/**
 * The cache of a network source kept in `folder`, which is made when the first file is kept. `get` answers undefined
 * for a key nothing was kept under; any other failure of the disk is thrown, as the disk says it.
 *
 * @privateRemarks
 * R81.
 */
export function folderCache(folder: string): DeviceCache {

  let written = 0;

  return {

    async get(key: string): Promise<Uint8Array | undefined> {

      try {
        return new Uint8Array(readFileSync(fileOf(folder, key)));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
        throw error;
      }

    },

    async set(key: string, value: Uint8Array): Promise<void> {

      const file = fileOf(folder, key);

      mkdirSync(dirname(file), { recursive: true });

      // A name of this process's own beside the file, so two writers of one key never share a half written file.
      written += 1;
      const partial = join(dirname(file), `.${process.pid}-${written}.partial`);

      writeFileSync(partial, value);
      renameSync(partial, file);

    },

  };

}
