/**
 * Fetch the sample of the infrared catalogue the tests read from GitHub into the cache, `make device-catalog`, for a
 * run given no `DEVICE_CATALOG_PATH`. Each file is checked against the SHA-256 `packages/lab/ir-archive-sample.sha256`
 * lists before it is kept, and the note that makes the cache a sample is written only once every file is in. Opens no
 * remote.
 *
 *   node packages/lab/bin/fetch-device-catalog.ts                   into the cache
 *   node packages/lab/bin/fetch-device-catalog.ts --cache <folder>  into another folder
 *
 * Exits 1 when any file was refused or could not be fetched.
 */
import { commandLine } from '@freeharmony-sdk/lab/cli';
import { deviceCatalogCache, downloadFromGitHub, fillSample } from '../src/devicecatalog.ts';

const cli = commandLine({
  usage: [
    'usage: node packages/lab/bin/fetch-device-catalog.ts [--cache <folder>]',
    '',
    'Fetches the sample of the infrared catalogue the tests read from GitHub into the cache, each file',
    'checked against the SHA-256 packages/lab/ir-archive-sample.sha256 lists.',
    `The cache is ${deviceCatalogCache()} unless --cache or DEVICE_CATALOG_CACHE_PATH names another.`,
  ].join('\n'),
  values: ['cache'],
});

const cache = cli.value('cache') ?? deviceCatalogCache();

process.stdout.write(`cache    ${cache}\n`);

const outcome = await fillSample({
  fetcher: downloadFromGitHub,
  cache,
  line: (text) => process.stdout.write(`${text}\n`),
});

for (const problem of outcome.problems) process.stderr.write(`${problem}\n`);

process.stdout.write(`${outcome.there} there, ${outcome.written} fetched, ${outcome.problems.length} not\n`);

if (outcome.problems.length > 0) process.exit(1);
