/**
 * The check before a whole run, `src/inputs.ts` and `bin/ensure-inputs.ts`: an input given is used as it is, one not
 * given is fetched, and only a fetch that fails stops the run, naming the variable as the way around it.
 *
 * Shown on the made up firmware file of `firmware-fixture.ts` with a pretend archive.org, so no test reaches the
 * network; the script itself is run only with `FIRMWARE_PATH` given, which fetches nothing.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { cachedFilePath, cachedImageFile } from '../src/firmwarearchive.ts';
import { ensureInputs, INPUT_VARIABLES } from '../src/inputs.ts';

import {
  FILE,
  RECORD,
  pretend,
  withCache,
} from './firmware-fixture.ts';

const SCRIPT = fileURLToPath(new URL('../bin/ensure-inputs.ts', import.meta.url));

test('the check reads FIRMWARE_PATH and DEVICE_CATALOG_PATH', () => {
  assert.deepEqual(INPUT_VARIABLES, ['FIRMWARE_PATH', 'DEVICE_CATALOG_PATH']);
});

test('a folder given is used as it is, and nothing is fetched', withCache(async (folder) => {

  const { fetcher, asked } = pretend(() => FILE);

  const reasons = await ensureInputs({
    fetcher,
    env: {
      FIRMWARE_PATH: folder,
      FIRMWARE_CACHE_PATH: join(folder, 'cache'),
      DEVICE_CATALOG_PATH: folder,
    },
    archive: RECORD,
  });

  assert.deepEqual(reasons, []);
  assert.deepEqual(asked, []);

}));

test('a FIRMWARE_PATH that names no folder stops the run', withCache(async (folder) => {

  const reasons = await ensureInputs({
    fetcher: pretend(() => FILE).fetcher,
    env: { FIRMWARE_PATH: join(folder, 'nothing-here'), DEVICE_CATALOG_PATH: folder },
    archive: RECORD,
  });

  assert.equal(reasons.length, 1);
  assert.match(reasons[0]!, /FIRMWARE_PATH is .*nothing-here, which is not a folder/);

}));

test('with no folder given, a cache that lacks the firmware is filled from archive.org and the run goes on', withCache(async (cache) => {

  const { fetcher, asked } = pretend(() => FILE);

  // An empty FIRMWARE_PATH is no folder given, as an unset one is.
  const reasons = await ensureInputs({
    fetcher,
    env: {
      FIRMWARE_PATH: '',
      FIRMWARE_CACHE_PATH: cache,
      DEVICE_CATALOG_PATH: cache,
    },
    archive: RECORD,
  });

  assert.deepEqual(reasons, []);
  assert.equal(asked.length, 1);
  assert.ok(existsSync(cachedFilePath(RECORD.files[0]!.name, cache)));
  assert.ok(existsSync(cachedImageFile('whole', cache)));

  // And a cache that holds it all is not fetched into again.
  const again = pretend(() => FILE);

  await ensureInputs({
    fetcher: again.fetcher,
    env: { FIRMWARE_CACHE_PATH: cache, DEVICE_CATALOG_PATH: cache },
    archive: RECORD,
  });

  assert.deepEqual(again.asked, []);

}));

test('a fetch that fails stops the run with a plain error naming FIRMWARE_PATH', withCache(async (cache) => {

  const reasons = await ensureInputs({
    fetcher: async () => {
      throw new Error('getaddrinfo ENOTFOUND archive.org');
    },
    env: { FIRMWARE_CACHE_PATH: cache, DEVICE_CATALOG_PATH: cache },
    archive: RECORD,
  });

  assert.equal(reasons.length, 1);
  assert.match(reasons[0]!, /could not be fetched from archive\.org/);
  assert.match(reasons[0]!, /ENOTFOUND/);
  assert.match(reasons[0]!, /FIRMWARE_PATH=<folder of firmware files> make all/);

}));

test('a download whose checksum is not the recorded one stops the run too, and nothing is kept', withCache(async (cache) => {

  const reasons = await ensureInputs({
    fetcher: async () => FILE.subarray(1),
    env: { FIRMWARE_CACHE_PATH: cache, DEVICE_CATALOG_PATH: cache },
    archive: RECORD,
  });

  assert.equal(reasons.length, 1);
  assert.match(reasons[0]!, /refused, its SHA-256 is/);
  assert.equal(existsSync(cachedFilePath(RECORD.files[0]!.name, cache)), false);

}));

test('the script goes on with a folder given and stops, before anything else, with one that is not', withCache(async (folder) => {

  const run = (given: string): ReturnType<typeof spawnSync> => spawnSync(process.execPath, [SCRIPT], {
    env: {
      ...process.env,
      FIRMWARE_PATH: given,
      DEVICE_CATALOG_PATH: folder,
    },
    encoding: 'utf8',
  });

  const present = run(folder);
  const absent = run(join(folder, 'nothing-here'));

  assert.equal(present.status, 0, String(present.stderr));
  assert.equal(absent.status, 1);
  assert.match(String(absent.stderr), /FIRMWARE_PATH is .*nothing-here, which is not a folder/);

}));
