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
 * the record of each device it is about to give as a result, for its kind. **A search naming no manufacturer is not
 * built here**, `BY_MODEL_ALONE`, since it would cost every manufacturer's index. **Which a fetch costs**: the device's
 * record, its codeset, the index of protocol definitions, once, and each definition a code names, a handful.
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
import { deviceOfRecord, manufacturersOfIndex, modelsOfIndex, DEVICE_TYPE_NAMES } from './catalogue.ts';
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

/** The archive over the network as a source, which also says which release it reads. */
export interface NetworkArchiveSource extends DeviceSource {
  /** The release this source reads: the one it was given, or the newest the publisher lists, asked once. */
  readonly release: () => Promise<string>;
}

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
 * **What the archive over the network answers a search naming the model alone: not built, and why.** The archive is
 * laid out by manufacturer, and neither a release nor the publisher offers an index of models across manufacturers:
 * the release's files are the top index and one model index per manufacturer, and what the publisher attaches to a
 * release is the raw capture of the service, 13.6 MB compressed for its release of 10 November 2026, with every field
 * of every device. So such a search would fetch the model index of every manufacturer, 7908 files and 14 MB at that
 * release, and that whole fetch is not made behind a search. The archive read from a folder answers it,
 * `archiveSourceAt`, and so does the person's own library.
 *
 * @privateRemarks
 * R9.
 */
export const BY_MODEL_ALONE = 'a search of the archive over the network by the model alone is not built: the archive '
  + 'is laid out by manufacturer and offers no index of models across them, so it would fetch every manufacturer\'s '
  + 'index; name a manufacturer, or search the archive from a folder';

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

  /** One file of the release as parsed JSON: out of the cache, or fetched and then kept. */
  const json = async (path: string): Promise<unknown> => {

    const release = await releaseRead();
    const key = `${release}/${path}`;
    let bytes = await options.cache.get(key);

    if (bytes === undefined) {
      bytes = await options.fetch(archiveUrl(release, path));
      // Parsed before it is kept, so an answer that is no file of the archive, an error page, is never cached.
      const parsed = parseJson(bytes, path);
      await options.cache.set(key, bytes);
      return parsed;
    }

    return parseJson(bytes, path);

  };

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

  return {
    name: ARCHIVE_SOURCE_NAME,
    release: releaseRead,

    async find(query: DeviceQuery): Promise<FoundDevice[]> {

      if (namesNoManufacturer(query)) {
        throw new ArchiveError(query.model === undefined || query.model.trim() === '' ? NOTHING_TYPED : BY_MODEL_ALONE);
      }

      await layoutKnown();

      const makers = fittingManufacturers(query, manufacturersOfIndex(await json('index.json')));

      const indexes = await Promise.all(
        makers.map(async (one) => modelsOfIndex(await json(`devices/${one.maker.slug}/index.json`))),
      );

      const candidates = fittingModels(query, makers.map((one, at) => ({ ...one, models: indexes[at]! })));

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
