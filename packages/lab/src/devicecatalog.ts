/**
 * **The infrared catalogue the tests read: a sample of it in a cache filled from GitHub, or a checkout given.**
 *
 * The catalogue is Logitech's device database as a third party publishes it, a release at a time, on GitHub. The
 * tests read a fixed sample of it, the files `ir-archive-sample.sha256` beside this package lists with the SHA-256
 * of each, and never a whole release, which grows with every new one. The sample sits in a cache outside the
 * tracked tree, since the files are Logitech's data and nothing of them is committed:
 *
 * * **the cache**, `node_modules/.cache/freeharmony-sdk/device-catalog/` of the workspace, which git ignores, or the
 *   folder `DEVICE_CATALOG_CACHE_PATH` names;
 * * **filled from GitHub**, a file at a time by the release's tag, as the SDK's own catalogue over the network
 *   reads it, `archiveUrl` in the codec;
 * * **every file checked** against the list before it is kept, and a file whose bytes differ refused and never
 *   written;
 * * **complete or absent**: the note of ours, `_sample.json`, is written last, only once every listed file is in
 *   the cache at its checksum, and it names the list's own SHA-256. A cache whose note names another list, one with a
 *   line added since, is not a sample, so a test reads a whole sample of the list as it stands or none.
 *
 * **Or a checkout given**, `DEVICE_CATALOG_PATH`, a folder holding a checkout of the catalogue, read in place of
 * the cache when it is at the sample's release, its `manifest.json` the listed one; `IR_ARCHIVE_SAMPLE` in the index
 * chooses. The scripts that work over the whole catalogue and the measurements read that checkout and nothing else.
 * In the cache, a test that reaches for a file the list does not name fails on that file's name, which is the cue to
 * list it; a checkout holds every file, so that cue is the cache's alone.
 *
 * The network only in the explicit steps, `make device-catalog` and the check before a whole run; the way to fetch
 * is handed in by the caller, so a test of this uses a pretend one.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

import { type Fetcher, sha256Hex } from './firmwarearchive.ts';
import { parseSampleList, type SampleEntry } from './irarchivesample.ts';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const PACKAGE = normalize(join(HERE, '..'));
const REPO_ROOT = normalize(join(PACKAGE, '..', '..'));

/**
 * The release the sample was taken at, by its tag on GitHub. The codec's `ARCHIVE_RELEASE` names the same one, and
 * `packages/config/test/catalogue/network.test.ts` holds the two equal: `lab` stands below the codec and may not
 * import it.
 */
export const DEVICE_CATALOG_RELEASE = '20261110';

/** Where the publisher serves a release a file at a time, as the codec's `ARCHIVE_NETWORK_BASE`. */
export const DEVICE_CATALOG_BASE = 'https://raw.githubusercontent.com/pickysysadmin/logitech-harmony-ir-archive';

/** Where the publisher lists a release's commits, for the names the note carries. */
const COMMITS_URL = 'https://api.github.com/repos/pickysysadmin/logitech-harmony-ir-archive/commits';

/** The list of the sample's files, each with its SHA-256: the one part of the sample this repository holds. */
export const SAMPLE_LIST = join(PACKAGE, 'ir-archive-sample.sha256');

/** The one file in the sample that is ours, written last. */
export const SAMPLE_NOTE = '_sample.json';

/** What a skip or a stopped run says supplies the sample. */
export const DEVICE_CATALOG_STEP = '`make device-catalog` fetches it from GitHub, or DEVICE_CATALOG_PATH names a checkout at its release';

/** The URL of one file of a release, each part of its path escaped, as the codec's `archiveUrl` builds it. */
export function deviceCatalogUrl(path: string, release: string = DEVICE_CATALOG_RELEASE): string {
  return `${DEVICE_CATALOG_BASE}/${encodeURIComponent(release)}/${path.split('/').map(encodeURIComponent).join('/')}`;
}

/** The cache where no variable names another: beside the build cache in the workspace's `node_modules`. */
export const DEFAULT_DEVICE_CATALOG_CACHE = join(REPO_ROOT, 'node_modules', '.cache', 'freeharmony-sdk', 'device-catalog');

/**
 * The cache the sample is kept in: `DEVICE_CATALOG_CACHE_PATH` where set, else the default. Read at each call, so a
 * test that points it elsewhere is answered from its own folder.
 */
export function deviceCatalogCache(): string {
  return process.env['DEVICE_CATALOG_CACHE_PATH'] || DEFAULT_DEVICE_CATALOG_CACHE;
}

/** The checkout a run is given, `DEVICE_CATALOG_PATH`, read at each call; undefined when unset or empty. */
export function givenDeviceCatalog(): string | undefined {
  return process.env['DEVICE_CATALOG_PATH'] || undefined;
}

/** The checkout when it is at the sample's release: its `manifest.json` has the listed SHA-256. Else undefined. */
export function checkoutAtSampleRelease(checkout: string, list: string = SAMPLE_LIST): string | undefined {

  const manifest = parseSampleList(readFileSync(list, 'utf8')).find((entry) => entry.path === 'manifest.json');

  if (manifest?.sha256 === undefined) return undefined;

  return held(join(checkout, 'manifest.json'), manifest.sha256) === undefined ? undefined : checkout;

}

/** The SHA-256 of the list as it stands, which a complete sample's note names. */
export function sampleListDigest(list: string = SAMPLE_LIST): string {
  return sha256Hex(new Uint8Array(readFileSync(list)));
}

/** What the note of a complete sample holds. */
export interface SampleNote {
  readonly what: string;
  readonly release: string;
  readonly files: number;
  /** The SHA-256 of the list the sample is complete against. */
  readonly list: string;
  /** Where the files came from: GitHub's release, or a checkout the sample was taken from by `make archive-sample`. */
  readonly from: string;
  /**
   * The release's authors and the publisher, which `tools/reference_guards.py` keeps out of the reference without
   * this repository naming them.
   */
  readonly people: readonly string[];
}

/**
 * The folder when it holds a sample complete against the list as it stands, else undefined: its note names the list's
 * SHA-256. The files themselves were each checked as they were written; `packages/lab/test/irarchivesample.test.ts`
 * checks them again, file by file.
 */
export function completeSample(folder: string, list: string = SAMPLE_LIST): string | undefined {

  const note = join(folder, SAMPLE_NOTE);

  if (!existsSync(note)) return undefined;

  try {
    const recorded = (JSON.parse(readFileSync(note, 'utf8')) as Partial<SampleNote>).list;
    return recorded === sampleListDigest(list) ? folder : undefined;
  } catch {
    return undefined;
  }

}

/** What `fillSample` may be told. */
export interface FillSampleOptions {
  /** The way a request goes out. Required, so the network is reached only where a caller says so. */
  readonly fetcher: Fetcher;
  /** The folder the sample is kept in, `deviceCatalogCache()` where not given. */
  readonly cache?: string | undefined;
  /** The list the sample is held to, `SAMPLE_LIST` where not given; another only in a test. */
  readonly list?: string | undefined;
  /** Where each line of the report goes. */
  readonly line?: ((text: string) => void) | undefined;
}

/** What became of a fill: how many files were there, written, and the reasons of those that could not be. */
export interface FillOutcome {
  readonly there: number;
  readonly written: number;
  readonly problems: readonly string[];
}

/** How many requests are open at once: the release's raw files are small, and a thousand one after another is slow. */
const AT_ONCE = 16;

/** How many times a file is asked for before the fill gives up on it, as the firmware fetch asks. */
const ATTEMPTS = 2;

/** Write a file whole or not at all, so a fill cut short never leaves a half file. */
function writeWhole(path: string, bytes: Uint8Array): void {

  const partial = `${path}.partial`;

  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(partial, bytes);
  renameSync(partial, path);

}

/** The bytes of a file when it is there with the listed checksum, else undefined. */
function held(path: string, sha256: string): Uint8Array | undefined {

  if (!existsSync(path) || !statSync(path).isFile()) return undefined;

  const bytes = new Uint8Array(readFileSync(path));

  return sha256Hex(bytes) === sha256 ? bytes : undefined;

}

/** One listed file into the cache from GitHub; undefined when it is in, else why it is not. */
async function fillOne(
  entry: SampleEntry & { readonly sha256: string },
  cache: string,
  fetcher: Fetcher,
): Promise<string | undefined> {

  const target = join(cache, ...entry.path.split('/'));
  const failures: string[] = [];

  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {

    let bytes: Uint8Array;

    try {
      bytes = await fetcher(deviceCatalogUrl(entry.path));
    } catch (error) {
      failures.push((error as Error).message);
      continue;
    }

    if (sha256Hex(bytes) !== entry.sha256) {
      failures.push('its SHA-256 is not the listed one');
      continue;
    }

    writeWhole(target, bytes);

    return undefined;

  }

  return `${entry.path}: ${failures.join('; ')}`;

}

/**
 * The names the note carries: the release's commit authors as GitHub lists them, and the publisher's repository.
 * Only the repository where the list cannot be had, since a missing name weakens a guard and stops nothing.
 */
async function peopleOf(fetcher: Fetcher): Promise<string[]> {

  const people = ['https://github.com/pickysysadmin/logitech-harmony-ir-archive.git'];

  try {

    const bytes = await fetcher(`${COMMITS_URL}?sha=${encodeURIComponent(DEVICE_CATALOG_RELEASE)}&per_page=100`);
    const commits = JSON.parse(new TextDecoder().decode(bytes)) as {
      commit?: { author?: { name?: string; email?: string } };
    }[];

    for (const one of commits) {
      const author = one.commit?.author;
      if (author?.name) people.push(author.name);
      if (author?.email) people.push(author.email);
    }

  } catch {
    // The names are for a guard over the reference; the sample is whole without them.
  }

  return [...new Set(people)];

}

/**
 * Fill the cache with every file the list names that it does not hold at its checksum, from GitHub, and write the
 * note once every one is in. A file refused or not fetched is reported by name, and
 * the note is then not written, so the cache is no sample until a fill completes.
 */
export async function fillSample(options: FillSampleOptions): Promise<FillOutcome> {

  const {
    fetcher,
    cache = deviceCatalogCache(),
    list = SAMPLE_LIST,
    line = () => {},
  } = options;

  const entries = parseSampleList(readFileSync(list, 'utf8'));
  const untaken = entries.filter((entry) => entry.sha256 === undefined).map((entry) => entry.path);

  if (untaken.length > 0) {
    return {
      there: 0,
      written: 0,
      problems: untaken.map((path) => `${path}: listed and not yet taken`),
    };
  }

  const listed = entries as readonly (SampleEntry & { readonly sha256: string })[];

  const missing = listed.filter((entry) => held(
    join(cache, ...entry.path.split('/')),
    entry.sha256,
  ) === undefined);

  const problems: string[] = [];

  line(`${listed.length - missing.length} of ${listed.length} files already in ${cache}`);
  if (missing.length > 0) line(`${missing.length} to fetch from ${deviceCatalogUrl('')}`);

  // A fixed number of requests in flight, each worker taking the next file until none is left.
  let next = 0;

  const worker = async (): Promise<void> => {
    while (next < missing.length) {
      const entry = missing[next++]!;
      const problem = await fillOne(
        entry,
        cache,
        fetcher,
      );
      if (problem !== undefined) problems.push(problem);
    }
  };

  await Promise.all(Array.from({ length: Math.min(AT_ONCE, missing.length) }, worker));

  if (problems.length === 0) {

    const manifest = JSON.parse(readFileSync(join(cache, 'manifest.json'), 'utf8')) as { generated?: unknown };

    const note: SampleNote = {
      what: 'A sample of the infrared catalogue for this project\'s tests; the list is packages/lab/ir-archive-sample.sha256 in the repository.',
      release: typeof manifest.generated === 'string' ? manifest.generated : DEVICE_CATALOG_RELEASE,
      files: listed.length,
      list: sampleListDigest(list),
      from: deviceCatalogUrl(''),
      people: await peopleOf(fetcher),
    };

    writeWhole(join(cache, SAMPLE_NOTE), new TextEncoder().encode(`${JSON.stringify(note, null, 2)}\n`));

  }

  return {
    there: listed.length - missing.length,
    written: missing.length - problems.length,
    problems: problems.sort(),
  };

}

/** The real way to fetch, the platform's `fetch`: a plain request for a public address, naming nobody. */
export async function downloadFromGitHub(url: string): Promise<Uint8Array> {

  const response = await fetch(url);

  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);

  return new Uint8Array(await response.arrayBuffer());

}
