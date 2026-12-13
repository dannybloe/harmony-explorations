/**
 * **What a whole run needs from outside, made present before it starts**, so that a run never passes by quietly
 * skipping the tests whose inputs nobody gave it.
 *
 * A test without its input skips, which is right for a fresh clone and wrong for the everyday run: a `make all` that
 * skipped every firmware test looks the same as one that ran them. So `make all` and `make full` ask this first. An
 * input given by its variable is used as it is; one not given is fetched from where the SDK fetches it; and only when
 * that fetch fails does the run stop, with a plain error naming the variable as the way around it. `make test-nolab`
 * and `make test-partial` do not ask, since a fresh clone with nothing fetched is what they measure.
 *
 * Each input is one entry of `INPUTS`. A new input from outside gets an entry here, and nowhere else.
 */
import { existsSync, statSync } from 'node:fs';

import {
  cachedFirmwareFilePath,
  cachedImagePath,
  fetchFirmware,
  FIRMWARE_ARCHIVE,
  firmwareCache,
  type Fetcher,
  type FirmwareArchive,
} from './firmwarearchive.ts';
import {
  completeSample,
  DEFAULT_DEVICE_CATALOG_CACHE,
  fillSample,
  SAMPLE_LIST,
} from './devicecatalog.ts';

/** What the check is handed; a test gives its own of each, a run its environment and the real way to fetch. */
export interface InputsOptions {
  /** The way a request goes out. Required, so the network is reached only where a caller says so. */
  readonly fetcher: Fetcher;
  /** The environment the run will have, `process.env` where not given. */
  readonly env?: NodeJS.ProcessEnv | undefined;
  /** The firmware record, `FIRMWARE_ARCHIVE` where not given; another only in a test, which cannot hold firmware. */
  readonly archive?: FirmwareArchive | undefined;
  /** Where each line of what was fetched goes. */
  readonly line?: ((text: string) => void) | undefined;
  /** The way a request for the infrared catalogue goes out to GitHub, `fetcher` where not given. */
  readonly catalogueFetcher?: Fetcher | undefined;
  /** The list of the catalogue's sample, `SAMPLE_LIST` where not given; another only in a test. */
  readonly sampleList?: string | undefined;
}

/** One input from outside: the variable naming it, and how it is made present, answering why it could not be. */
interface Input {
  readonly variable: string;
  readonly ensure: (options: InputsOptions) => Promise<string | undefined>;
}

/** A folder variable that is set but names no folder, which would skip as quietly as one not set. */
function notAFolder(variable: string, value: string): string | undefined {

  if (existsSync(value) && statSync(value).isDirectory()) return undefined;

  return `${variable} is ${value}, which is not a folder.`;

}

/** The files and images of the record the cache does not hold with their recorded checksums, by file name. */
function absentFrom(cache: string, archive: FirmwareArchive): string[] {

  const files = archive.files
    .filter((entry) => cachedFirmwareFilePath(entry.name, cache, archive) === undefined)
    .map((entry) => `${entry.name}.zip`);

  const images = archive.images
    .filter((entry) => cachedImagePath(entry.image, cache, archive) === undefined)
    .map((entry) => `${entry.image}.bin`);

  return [...files, ...images];

}

/**
 * The firmware the tests read: the folder `FIRMWARE_PATH` names, else the cache, filled from archive.org first where
 * it lacks any file or image the record names, each checked against its recorded SHA-256.
 */
const FIRMWARE: Input = {
  variable: 'FIRMWARE_PATH',
  async ensure(options) {

    const {
      fetcher,
      env = process.env,
      archive = FIRMWARE_ARCHIVE,
      line,
    } = options;

    const given = env['FIRMWARE_PATH'];

    if (given) return notAFolder('FIRMWARE_PATH', given);

    const cache = env['FIRMWARE_CACHE_PATH'] || firmwareCache();

    if (absentFrom(cache, archive).length === 0) return undefined;

    const outcomes = await fetchFirmware({
      fetcher,
      cache,
      archive,
      line,
    });

    const absent = absentFrom(cache, archive);

    if (absent.length === 0) return undefined;

    const reasons = outcomes
      .filter((outcome) => outcome.reason !== undefined)
      .map((outcome) => `  ${outcome.name}: ${outcome.status}, ${outcome.reason}`);

    return [
      `The firmware the tests read could not be fetched from archive.org into the cache at ${cache};`,
      `${absent.length} files and images are still missing (${absent.join(', ')}).`,
      ...reasons,
      'Give a folder of the firmware files and images instead, by the names packages/lab/firmware-archive.json uses:',
      '  FIRMWARE_PATH=<folder of firmware files> make all',
    ].join('\n');

  },
};

/**
 * The infrared catalogue the tests read: the checkout `DEVICE_CATALOG_PATH` names, used as it is, as a firmware
 * folder given is; else the sample in the cache, filled from GitHub first where it is not complete against the list,
 * each file checked against its listed SHA-256, `devicecatalog.ts`.
 */
const DEVICE_CATALOG: Input = {
  variable: 'DEVICE_CATALOG_PATH',
  async ensure(options) {

    const {
      fetcher,
      env = process.env,
      line,
      catalogueFetcher = fetcher,
      sampleList = SAMPLE_LIST,
    } = options;

    const given = env['DEVICE_CATALOG_PATH'];

    if (given) return notAFolder('DEVICE_CATALOG_PATH', given);

    const cache = env['DEVICE_CATALOG_CACHE_PATH'] || DEFAULT_DEVICE_CATALOG_CACHE;

    if (completeSample(cache, sampleList) !== undefined) return undefined;

    const outcome = await fillSample({
      fetcher: catalogueFetcher,
      cache,
      list: sampleList,
      line,
    });

    if (outcome.problems.length === 0) return undefined;

    return [
      `The sample of the infrared catalogue the tests read could not be fetched from GitHub into the cache at ${cache};`,
      `${outcome.problems.length} files are still missing:`,
      ...outcome.problems.slice(0, 10).map((problem) => `  ${problem}`),
      ...(outcome.problems.length > 10 ? [`  and ${outcome.problems.length - 10} more`] : []),
      'Give a checkout of the catalogue at the sample\'s release instead:',
      '  DEVICE_CATALOG_PATH=<checkout of the infrared catalogue> make all',
    ].join('\n');

  },
};

/** Every input a whole run needs. */
const INPUTS: readonly Input[] = [FIRMWARE, DEVICE_CATALOG];

/**
 * Make every input present, fetching what was not given; the reason for each one that could not be, in words a
 * person acts on, and empty when the run has all of them.
 */
export async function ensureInputs(options: InputsOptions): Promise<string[]> {

  const reasons: string[] = [];

  for (const input of INPUTS) {
    const reason = await input.ensure(options);
    if (reason !== undefined) reasons.push(reason);
  }

  return reasons;

}

/** The variables the check reads, for a usage text and a test. */
export const INPUT_VARIABLES: readonly string[] = INPUTS.map((input) => input.variable);
