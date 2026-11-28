/**
 * **The device archive read over the network, a device at a time**, R81: the source an application hands a search
 * when it holds no checkout of the archive. It asks for the archive's own small files by their paths, the indexes for
 * a search and one device's record, its codeset and the protocol definitions its codes name for a fetch, and keeps
 * every file it was given in the application's cache, so a file is fetched once.
 *
 * **Nothing here reaches the network.** The application gives its own way to fetch a URL and its own cache,
 * `NetworkArchiveOptions`, since the codec's core loads where there is no network of its own. What this module adds is
 * which URLs, in which order, and what is made of the answers.
 *
 * **Which files a search costs**: the manifest, once, to refuse a layout this reader does not know; the top index of
 * manufacturers, about 300 KiB, once; the model index of each manufacturer that fits what was typed, at most five; and
 * the record of each device it is about to give as a result, for its kind. **Which a fetch costs**: the device's
 * record, its codeset, the index of protocol definitions, once, and each definition a code names, a handful.
 *
 * **A search naming no manufacturer needs every manufacturer's model index**, 7908 files and 14 MB at the release of
 * 10 November 2026, since neither a release nor the publisher offers an index of models across manufacturers. That is
 * never fetched behind a search: it is a download the person asks for and sees, `fetchModelIndex`, which brings the
 * model indexes of the source's release into the cache, a few at a time, reports how far it is, stops when asked and
 * takes up where it stopped; `modelIndex` answers whether it is here and how large it would be. With it here, a
 * search by the model alone answers as the archive read from a folder does; without it, the search says what is
 * missing and what the download is, `byModelAlone`.
 *
 * **One release, stated.** Every URL names a release of the archive by its tag, so what was fetched and cached is one
 * state of the archive and never a mix of two; the cache's keys carry the tag for the same reason. **The release read
 * where none is given is the newest the publisher lists**, `archiveReleases`, asked once per source, decision 50; an
 * application shows that list and hands an earlier release in where the newest gives trouble. The list is kept in the
 * cache, so with no network a source reads the newest release the last list named. `ARCHIVE_RELEASE` is the release
 * the libraries' own measurements over the whole archive stand at, decision 42, and nothing reads it by default.
 *
 * **The same search and the same definition as the archive on disk gives**: which manufacturers and models fit, in
 * which order, is `fittingManufacturers` and `fittingModels`, and what a device's definition is, `carriedOf`, each
 * the one reading both sources go through.
 *
 * **A file that does not come is the source's failure, said in the fetch's own words**: a search reports it for this
 * source and goes on with the others, `findDevices`. Nothing is put in the cache for it, so the next search asks
 * again.
 */
import { catalogueProtocol } from '../compose/cataloguecodes.ts';
import { ArchiveError, archiveManifestOf, type ArchiveProtocol } from './archive.ts';
import { carriedOf } from './carried.ts';
import {
  deviceOfRecord,
  manufacturersOfIndex,
  modelsOfIndex,
  DEVICE_TYPE_NAMES,
  type CatalogueManufacturer,
  type CatalogueModel,
} from './catalogue.ts';
import {
  ARCHIVE_SOURCE_NAME,
  DEFAULT_ARCHIVE_LIMIT,
  fittingManufacturers,
  fittingModels,
  namesNoManufacturer,
  NOTHING_TYPED,
  type CarriedDevice,
  type DeviceQuery,
  type DeviceSource,
  type FittingManufacturer,
  type FoundDevice,
  type NetworkArchiveOptions,
} from './search.ts';

/**
 * The release of the archive the libraries' measurements over the whole of it were made at. A source reads the newest
 * release unless it is given one; this is the one to hand in to read what was measured.
 */
export const ARCHIVE_RELEASE = '20261110';

/** Where the publisher lists the archive's releases, newest first: the tags of its repository. */
export const ARCHIVE_RELEASES_URL = 'https://api.github.com/repos/pickysysadmin/logitech-harmony-ir-archive/tags?per_page=100';

/** The cache's key for the list of releases last fetched. */
const RELEASES_KEY = 'releases.json';

/** A release's tag: the day it was generated, eight digits. The repository's other tags are no release of the archive. */
const RELEASE_TAG = /^\d{8}$/;

/** The releases a fetched list of tags names, newest first, or the refusal of what is no such list. */
function releasesOf(bytes: Uint8Array): string[] {

  const parsed = parseJson(bytes, 'the list of releases');

  if (!Array.isArray(parsed)) throw new ArchiveError('what came for the list of releases of the archive is no list');

  return (parsed as readonly { readonly name?: unknown }[])
    .map((one) => one.name)
    .filter((name): name is string => typeof name === 'string' && RELEASE_TAG.test(name))
    .sort()
    .reverse();

}

/**
 * **The releases of the archive the publisher offers**, newest first, by their tags: what an application shows a
 * person who wants another release than the newest, and what a source reads the newest from. Fetched through the
 * application's own fetch and kept in its cache; where the fetch fails, the list the cache last kept is given, and
 * where it keeps none, the fetch's own refusal is thrown. A list naming no release is refused.
 *
 * @privateRemarks
 * R81; decision 50.
 */
export async function archiveReleases(options: Pick<NetworkArchiveOptions, 'fetch' | 'cache'>): Promise<string[]> {

  let releases: string[];

  try {
    const bytes = await options.fetch(ARCHIVE_RELEASES_URL);
    releases = releasesOf(bytes);
    if (releases.length > 0) await options.cache.set(RELEASES_KEY, bytes);
  } catch (error) {
    const kept = await options.cache.get(RELEASES_KEY);
    if (kept === undefined) throw error;
    releases = releasesOf(kept);
  }

  if (releases.length === 0) throw new ArchiveError('the publisher lists no release of the archive');

  return releases;

}

/**
 * Whether the model indexes of a release are in the cache, and how large they are: what an application shows a person
 * before and while they fetch them, `NetworkArchiveSource.fetchModelIndex`.
 *
 * @privateRemarks
 * R9; decision 50.
 */
export interface ModelIndexStatus {
  /** The release they are of. */
  readonly release: string;
  /** How many manufacturers the release's top index names, each with one model index. */
  readonly total: number;
  /** How many of those model indexes the cache holds. */
  readonly held: number;
  /** The bytes of the model indexes the cache holds. */
  readonly bytesHeld: number;
  /**
   * About how many bytes all of them are: those held as they are, and each one not held by the number of devices the
   * top index counts for its manufacturer at `MODEL_INDEX_BYTES_PER_DEVICE`.
   */
  readonly bytes: number;
  /** Every one of them is held, so a search by the model alone is answered. */
  readonly complete: boolean;
}

/** How the model indexes are fetched: how far it is, when to stop, and how many at a time. */
export interface ModelIndexOptions {
  /** Called after each model index held, fetched or found in the cache: how many of how many, and their bytes. */
  readonly onProgress?: (progress: { readonly done: number; readonly total: number; readonly bytes: number }) => void;
  /** Stops the fetch: no model index is asked for after it is aborted, and those already asked for are kept. */
  readonly signal?: AbortSignal;
  /** How many model indexes are asked for at once, `MODEL_INDEX_PARALLEL` unless given. */
  readonly parallel?: number;
}

/** The archive over the network as a source, which also says which release it reads. */
export interface NetworkArchiveSource extends DeviceSource {
  /** The release this source reads: the one it was given, or the newest the publisher lists, asked once. */
  readonly release: () => Promise<string>;
  /**
   * **Whether every manufacturer's model index of the release is in the cache, and how large they are.** Reads the
   * manifest and the top index, fetched once as any search fetches them, and asks the cache for each model index; it
   * fetches no model index.
   *
   * @privateRemarks
   * R9.
   */
  readonly modelIndex: () => Promise<ModelIndexStatus>;
  /**
   * **Fetch the model index of every manufacturer of the release into the cache**, the download a search by the
   * model alone needs, which only a person's asking starts. A model index the cache holds is not fetched again, so a
   * fetch that was stopped or failed takes up where it was; `options.parallel` are asked for at once, through the
   * application's own fetch, each kept as it comes. Resolves with where it ended, complete or stopped; a model index
   * that does not come stops the fetch once those asked for have come, and its refusal is thrown, the others kept.
   *
   * @privateRemarks
   * R9; decision 50.
   */
  readonly fetchModelIndex: (options?: ModelIndexOptions) => Promise<ModelIndexStatus>;
}

/**
 * How many model indexes `fetchModelIndex` asks for at once where it is not told: a few, since the publisher's
 * server is somebody else's, and enough that a download of thousands of small files is not one long queue.
 */
export const MODEL_INDEX_PARALLEL = 4;

/**
 * About how many bytes a model index takes per device it lists, what `ModelIndexStatus.bytes` counts one not held at:
 * 14290401 bytes over 278220 devices, the release of 10 November 2026, rounded up.
 */
export const MODEL_INDEX_BYTES_PER_DEVICE = 52;

/** The cache's key, under a release, of the mark that every model index of that release is held. */
const MODEL_INDEX_KEY = 'model-index.json';

/**
 * Where a release of the archive is served a file at a time: its publisher's repository, read raw by tag. A file's
 * URL is this, the release's tag and the file's path in the archive, `archiveUrl`.
 */
export const ARCHIVE_NETWORK_BASE = 'https://raw.githubusercontent.com/pickysysadmin/logitech-harmony-ir-archive';

/** The URL of one file of a release, by its path in the archive, each part of the path escaped. */
export function archiveUrl(release: string, path: string): string {
  return `${ARCHIVE_NETWORK_BASE}/${encodeURIComponent(release)}/${path.split('/').map(encodeURIComponent).join('/')}`;
}

/**
 * **What the archive over the network answers a search naming the model alone where the model indexes are not all
 * here**: what is missing and what the download is. The archive is laid out by manufacturer, and neither a release nor
 * the publisher offers an index of models across manufacturers: the release's files are the top index and one model
 * index per manufacturer, and what the publisher attaches to a release is the raw capture of the service, 13.6 MB
 * compressed for its release of 10 November 2026, with every field of every device. So the search needs every
 * manufacturer's model index, which is fetched only when the person asks, `fetchModelIndex`; until then the archive
 * read from a folder answers it, `archiveSourceAt`, and so does the person's own library.
 *
 * @privateRemarks
 * R9.
 */
export function byModelAlone(status: ModelIndexStatus): string {

  const megabytes = (status.bytes / 1_000_000).toFixed(1);

  return `a search of the archive over the network by the model alone needs every manufacturer's model index of `
    + `release ${status.release}, and the cache holds ${status.held} of ${status.total}: fetching them is the `
    + `source's fetchModelIndex, about ${megabytes} MB, which the person asks for; until then name a manufacturer, or `
    + 'search the archive from a folder';

}

/** A manufacturer that fits a query, with its models. */
type WithModels = FittingManufacturer & { readonly models: readonly CatalogueModel[] };

/** One row of the archive's index of protocol definitions: the definition's name and its file. */
interface ProtocolRow {
  readonly n: string;
  readonly f: string;
}

/**
 * The archive over the network as a source: `find` and `fetch` as the archive on disk answers them, from files
 * fetched through `options.fetch` and kept in `options.cache`.
 *
 * @privateRemarks
 * R81.
 */
export function networkArchiveSource(options: NetworkArchiveOptions): NetworkArchiveSource {

  /** The release read, settled once per source: a list that did not come is asked for again by the next call. */
  let settled: Promise<string> | undefined;

  const releaseRead = async (): Promise<string> => {
    if (options.release !== undefined) return options.release;
    settled ??= archiveReleases(options).then((releases) => releases[0]!);
    try {
      return await settled;
    } catch (error) {
      settled = undefined;
      throw error;
    }
  };

  /** One file of the release as its bytes and parsed: out of the cache, or fetched and then kept. */
  const file = async (path: string): Promise<{ readonly bytes: Uint8Array; readonly parsed: unknown }> => {

    const release = await releaseRead();
    const key = `${release}/${path}`;
    let bytes = await options.cache.get(key);

    if (bytes === undefined) {
      bytes = await options.fetch(archiveUrl(release, path));
      // Parsed before it is kept, so an answer that is no file of the archive, an error page, is never cached.
      const parsed = parseJson(bytes, path);
      await options.cache.set(key, bytes);
      return { bytes, parsed };
    }

    return { bytes, parsed: parseJson(bytes, path) };

  };

  /** One file of the release as parsed JSON: out of the cache, or fetched and then kept. */
  const json = async (path: string): Promise<unknown> => (await file(path)).parsed;

  /** The layout judged once per source: a release of another schema version is refused before any index is read. */
  let judged: Promise<void> | undefined;

  const layoutKnown = async (): Promise<void> => {
    judged ??= json('manifest.json').then(async (manifest) => {
      try {
        archiveManifestOf(manifest);
      } catch (error) {
        if (!(error instanceof ArchiveError)) throw error;
        // A layout this reader does not know is the one trouble a newer release is expected to give, so the refusal
        // says what to do about it.
        throw new ArchiveError(`release ${await releaseRead()} of the archive is not read: ${error.message}; an earlier release is`);
      }
    });
    try {
      await judged;
    } catch (error) {
      // A manifest that did not come is asked for again by the next call, as any file is.
      judged = undefined;
      throw error;
    }
  };

  /** A manufacturer's model index by its path in the archive. */
  const modelIndexPath = (maker: CatalogueManufacturer): string => `devices/${maker.slug}/index.json`;

  /** The manufacturers of the release's top index, after its layout is judged. */
  const manufacturers = async (): Promise<CatalogueManufacturer[]> => {
    await layoutKnown();
    return manufacturersOfIndex(await json('index.json'));
  };

  /**
   * Where the model indexes stand: each manufacturer's in the cache or not, with its bytes, and the mark that all are
   * held, which spares a complete set the question per manufacturer.
   */
  const standing = async (): Promise<{
    readonly status: ModelIndexStatus;
    readonly makers: readonly CatalogueManufacturer[];
    readonly missing: readonly CatalogueManufacturer[];
  }> => {

    const makers = await manufacturers();
    const release = await releaseRead();
    const mark = await options.cache.get(`${release}/${MODEL_INDEX_KEY}`);
    const marked = mark === undefined
      ? undefined
      : parseJson(mark, MODEL_INDEX_KEY) as { total?: unknown; bytes?: unknown };

    if (marked?.total === makers.length && typeof marked.bytes === 'number') {

      const status = {
        release,
        total: makers.length,
        held: makers.length,
        bytesHeld: marked.bytes,
        bytes: marked.bytes,
        complete: true,
      };

      return { status, makers, missing: [] };

    }

    const missing: CatalogueManufacturer[] = [];
    let bytesHeld = 0;
    let bytesMissing = 0;

    for (const maker of makers) {

      const held = await options.cache.get(`${release}/${modelIndexPath(maker)}`);

      if (held === undefined) {
        missing.push(maker);
        bytesMissing += maker.devices * MODEL_INDEX_BYTES_PER_DEVICE;
      } else {
        bytesHeld += held.length;
      }

    }

    const status = {
      release,
      total: makers.length,
      held: makers.length - missing.length,
      bytesHeld,
      bytes: bytesHeld + bytesMissing,
      complete: missing.length === 0,
    };

    return { status, makers, missing };

  };

  /** Every manufacturer with its models, read out of the cache for the first search by the model alone and kept. */
  let every: Promise<WithModels[]> | undefined;

  /** The manufacturers whose models a search reads, with them: those that fit, or with no manufacturer typed all. */
  const withModels = async (query: DeviceQuery): Promise<WithModels[]> => {

    if (!namesNoManufacturer(query)) {

      const makers = fittingManufacturers(query, await manufacturers());
      const indexes = await Promise.all(
        makers.map(async (one) => modelsOfIndex(await json(modelIndexPath(one.maker)))),
      );

      return makers.map((one, at) => ({ ...one, models: indexes[at]! }));

    }

    const { status, makers } = await standing();

    if (!status.complete) throw new ArchiveError(byModelAlone(status));

    every ??= (async () => {

      const all = fittingManufacturers(query, makers);
      const indexes: CatalogueModel[][] = [];

      // One at a time and out of the cache, where each is, so nothing is fetched here.
      for (const one of all) indexes.push(modelsOfIndex(await json(modelIndexPath(one.maker))));

      return all.map((one, at) => ({ ...one, models: indexes[at]! }));

    })();

    try {
      return await every;
    } catch (error) {
      every = undefined;
      throw error;
    }

  };

  return {
    name: ARCHIVE_SOURCE_NAME,
    release: releaseRead,

    async modelIndex(): Promise<ModelIndexStatus> {
      return (await standing()).status;
    },

    async fetchModelIndex(fetchOptions: ModelIndexOptions = {}): Promise<ModelIndexStatus> {

      const {
        onProgress,
        signal,
        parallel = MODEL_INDEX_PARALLEL,
      } = fetchOptions;

      const { status, missing } = await standing();
      const release = status.release;

      let done = status.held;
      let bytes = status.bytesHeld;
      let estimatedLeft = status.bytes - status.bytesHeld;
      let next = 0;
      let failed: unknown;

      onProgress?.({ done, total: status.total, bytes });

      // A few workers, each asking for the next model index not held until none is left, the fetch is stopped or one
      // did not come; each is kept in the cache as it comes, so what was fetched stays fetched whatever ends it.
      const worker = async (): Promise<void> => {

        while (next < missing.length && signal?.aborted !== true && failed === undefined) {

          const maker = missing[next++]!;
          let fetched: number;

          try {
            fetched = (await file(modelIndexPath(maker))).bytes.length;
          } catch (error) {
            failed ??= error;
            return;
          }

          // Added after the wait and not across it: `bytes += await ...` reads the sum before the wait, and the
          // workers between would be lost.
          bytes += fetched;
          done += 1;
          estimatedLeft -= maker.devices * MODEL_INDEX_BYTES_PER_DEVICE;
          onProgress?.({ done, total: status.total, bytes });

        }

      };

      await Promise.all(Array.from({ length: Math.max(1, Math.min(parallel, missing.length)) }, worker));

      if (failed !== undefined) throw failed;

      const complete = done === status.total;

      // The mark that all are held, so the next question and the next search need not ask the cache per manufacturer.
      if (complete) {
        await options.cache.set(
          `${release}/${MODEL_INDEX_KEY}`,
          new TextEncoder().encode(JSON.stringify({ total: status.total, bytes })),
        );
      }

      return {
        release,
        total: status.total,
        held: done,
        bytesHeld: bytes,
        bytes: complete ? bytes : bytes + estimatedLeft,
        complete,
      };

    },

    async find(query: DeviceQuery): Promise<FoundDevice[]> {

      if (namesNoManufacturer(query) && (query.model === undefined || query.model.trim() === '')) {
        throw new ArchiveError(NOTHING_TYPED);
      }

      const candidates = fittingModels(query, await withModels(query));

      const limit = query.limit ?? DEFAULT_ARCHIVE_LIMIT;
      const found: FoundDevice[] = [];

      for (const one of candidates) {

        if (found.length >= limit) break;

        // The kind of device is in the device's own file and in no index, so it is fetched for a result and never
        // for a candidate that will not be one.
        const record = deviceOfRecord(await json(`devices/${one.slug}/${one.file}.json`));
        const type = DEVICE_TYPE_NAMES.get(record.deviceType);

        if (query.type !== undefined && type !== query.type) continue;

        found.push({
          source: ARCHIVE_SOURCE_NAME,
          entry: `${one.slug}/${one.file}`,
          manufacturer: one.maker,
          model: one.model,
          ...(type === undefined ? {} : { type }),
          match: one.match,
        });

      }

      return found;

    },

    async fetch(found: FoundDevice, fetchOptions?: { readonly version?: string }): Promise<CarriedDevice> {

      if (fetchOptions?.version !== undefined) {
        throw new ArchiveError(
          `the archive offers no versions of ${found.entry}, and version ${fetchOptions.version} was asked for`,
        );
      }

      await layoutKnown();

      const [slug, file] = found.entry.split('/') as [string, string];
      const record = await json(`devices/${slug}/${file}.json`) as Record<string, unknown>;
      const codeset = record['codeset'];

      if (typeof codeset !== 'string') throw new ArchiveError(`${found.entry} names no codeset`);

      const commands = await json(codeset);

      // Which definitions the codes name, by the one reading of a keycode's family, asked of the index's names
      // alone: a definition is fetched only where a code names it.
      const rows = await json('protocols/index.json') as readonly ProtocolRow[];
      const fileOf = new Map(rows.map((row) => [row.n, row.f]));
      const names = new Map(rows.map((row) => [row.n, { name: row.n } as ArchiveProtocol]));
      const named = new Set<string>();

      for (const one of (commands as { commands?: { keycode: string }[] }).commands ?? []) {
        const protocol = catalogueProtocol(one.keycode, names);
        if (protocol !== undefined) named.add(protocol.name);
      }

      const definitions = await Promise.all(
        [...named].map(async (name) => json(`protocols/${fileOf.get(name)!}`) as Promise<ArchiveProtocol>),
      );

      const protocols = new Map(definitions.map((definition) => [definition.name, definition]));

      const one = carriedOf(found.entry, record, commands, protocols);

      // The release read is part of what was fetched, so a definition kept says which state of the archive it is.
      return {
        source: ARCHIVE_SOURCE_NAME,
        entry: found.entry,
        definition: { record: one.record, commands: one.commands },
        protocols: [...one.protocols.keys()]
          .sort()
          .map((name) => one.protocols.get(name) as Readonly<Record<string, unknown>>),
        release: await releaseRead(),
      };

    },
  };

}

/** A fetched file as JSON, or the refusal of one that is not: an error page, or a file cut short. */
function parseJson(bytes: Uint8Array, path: string): unknown {
  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  } catch {
    throw new ArchiveError(`what came for ${path} of the archive is not a file of it: ${bytes.length} bytes that are no JSON`);
  }
}
