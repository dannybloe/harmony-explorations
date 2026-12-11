/**
 * One process asking the build cache for a large build, for `build-cache.test.ts`, which starts several of these at
 * once on one folder: `node build-cache-child.ts <workspace> <folder>`. It prints the digest of what it was answered
 * and whether its own build ran. Not a test file itself, so the runner does not pick it up.
 */
import { createHash } from 'node:crypto';

import { builtOnce } from '../src/build-cache.ts';

const [workspace, folder] = process.argv.slice(2);

if (workspace === undefined || folder === undefined) {
  throw new Error('usage: node build-cache-child.ts <workspace> <folder>');
}

let built = false;

const answer = builtOnce({
  kind: 'configuration',
  inputs: 'the same for every process',
  packages: ['builder'],
  folder,
  workspace,
  build: () => {
    built = true;
    // Four megabytes that are the same in every process and differ from byte to byte.
    return { bytes: Uint8Array.from({ length: 4 * 1024 * 1024 }, (_, at) => (at * 31 + (at >> 8)) & 0xff) };
  },
});

const digest = createHash('sha256')
  .update(answer.bytes)
  .digest('hex');

process.stdout.write(JSON.stringify({ digest, built }));
