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
 * **One release, stated.** Every URL names a release of the archive by its tag, so what was fetched and cached is one
 * state of the archive and never a mix of two; the cache's keys carry the tag for the same reason. The release read
 * where none is given is `ARCHIVE_RELEASE`, the one this version of the libraries was measured at, decision 42.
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
  type CarriedDevice,
  type DeviceQuery,
  type DeviceSource,
  type FoundDevice,
  type NetworkArchiveOptions,
} from './search.ts';

/** The release of the archive read where an application names none: the one the libraries were measured at. */
export const ARCHIVE_RELEASE = '20261110';

/**
 * Where a release of the archive is served a file at a time: its publisher's repository, read raw by tag. A file's
 * URL is this, the release's tag and the file's path in the archive, `archiveUrl`.
 */
export const ARCHIVE_NETWORK_BASE = 'https://raw.githubusercontent.com/pickysysadmin/logitech-harmony-ir-archive';

/** The URL of one file of a release, by its path in the archive, each part of the path escaped. */
export function archiveUrl(release: string, path: string): string {
  return `${ARCHIVE_NETWORK_BASE}/${encodeURIComponent(release)}/${path.split('/').map(encodeURIComponent).join('/')}`;
}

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
export function networkArchiveSource(options: NetworkArchiveOptions): DeviceSource {

  const release = options.release ?? ARCHIVE_RELEASE;

  /** One file of the release as parsed JSON: out of the cache, or fetched and then kept. */
  const json = async (path: string): Promise<unknown> => {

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
    judged ??= json('manifest.json').then((manifest) => { archiveManifestOf(manifest); });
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

    async find(query: DeviceQuery): Promise<FoundDevice[]> {

      if (query.manufacturer === undefined || query.manufacturer.trim() === '') {
        throw new ArchiveError('the archive is searched by manufacturer first, and the query names none');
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

      return {
        source: ARCHIVE_SOURCE_NAME,
        entry: found.entry,
        definition: { record: one.record, commands: one.commands },
        protocols: [...one.protocols.keys()]
          .sort()
          .map((name) => one.protocols.get(name) as Readonly<Record<string, unknown>>),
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
