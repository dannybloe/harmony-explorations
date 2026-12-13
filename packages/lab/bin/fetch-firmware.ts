/**
 * Fetch the firmware files the tests read from archive.org into the cache, `make firmware`, for a run given no
 * `FIRMWARE_PATH`. Each file is checked against the SHA-256 `packages/lab/firmware-archive.json` records before
 * anything is kept, and the images the record names are cut out of it and checked against theirs. Opens no remote.
 *
 *   node packages/lab/bin/fetch-firmware.ts                   every file the record names
 *   node packages/lab/bin/fetch-firmware.ts --file <name>     one file, by its name less .zip
 *   node packages/lab/bin/fetch-firmware.ts --cache <folder>  another cache than the default
 *
 * Exits 1 when any file was refused or could not be fetched.
 */
import { commandLine } from '@freeharmony-sdk/lab/cli';
import { downloadFromArchive, fetchFirmware, firmwareCache } from '../src/firmwarearchive.ts';

const cli = commandLine({
  usage: [
    'usage: node packages/lab/bin/fetch-firmware.ts [--file <name>]... [--cache <folder>]',
    '',
    'Fetches the firmware files the tests read from archive.org into the cache, each checked against',
    'the SHA-256 packages/lab/firmware-archive.json records, and cuts the images it names out of them.',
    `The cache is ${firmwareCache()} unless --cache or FIRMWARE_CACHE_PATH names another.`,
  ].join('\n'),
  values: ['file', 'cache'],
});

const names = cli.values('file');
const cache = cli.value('cache') ?? firmwareCache();

process.stdout.write(`cache    ${cache}\n`);

const outcomes = await fetchFirmware({
  fetcher: downloadFromArchive,
  cache,
  names: names.length === 0 ? undefined : names,
  line: (text) => process.stdout.write(`${text}\n`),
});

const bad = outcomes.filter((outcome) => outcome.status === 'refused' || outcome.status === 'failed');

if (bad.length > 0) process.exit(1);
