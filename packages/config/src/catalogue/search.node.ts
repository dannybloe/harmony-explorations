/**
 * The infrared archive on disk as a source a search asks, the Node entry's half of `search.ts`.
 *
 * Apart from the core because it reads a checkout's indexes and device files off the disk, which the codec's core
 * never does; a renderer's own source answers the same two questions from wherever it holds the archive.
 *
 * **It searches by manufacturer first, because the archive is laid out that way.** Its top index names every
 * manufacturer in one file, and each manufacturer's folder has an index of its own models; there is no index of
 * models across manufacturers. So a search fits what was typed for the manufacturer against the top index, reads the
 * model indexes of the few that fit, and fits the model there: three or four small files for a search.
 *
 * **A search naming the model alone reads every manufacturer's index**, since a folder holds them all at hand: 7908
 * files and 14 MB for the whole archive at its release of 10 November 2026, read once per source and kept: over that
 * release the first such search took 1.4 s and each after it 0.3 s on the machine this was measured on. The archive
 * over the network, `networkArchiveSource`, answers it only once the person has fetched all of them into its cache,
 * `fetchModelIndex`, and says what is missing until then.
 * A query naming neither is refused, `NOTHING_TYPED`, which `findDevices` reports beside the other sources' results.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DEVICE_TYPE_NAMES } from './catalogue.ts';
import { ArchiveError } from './archive.ts';
import { carriedDeviceAt } from './carried.node.ts';
import { catalogueDevice, catalogueManufacturers, catalogueModels } from './catalogue.node.ts';
import {
  ARCHIVE_SOURCE_NAME, DEFAULT_ARCHIVE_LIMIT, fittingManufacturers, fittingModels, namesNoManufacturer, NOTHING_TYPED,
  type CarriedDevice, type DeviceQuery, type DeviceSource, type FittingManufacturer, type FoundDevice,
} from './search.ts';
import type { CatalogueModel } from './catalogue.ts';

// The name results of this source carry as their origin, the archive's whichever way its files are read.
export { ARCHIVE_SOURCE_NAME };

/**
 * The archive checked out at `root` as a source. `find` reads indexes only, and a device's own file only for
 * the results it is about to give, to state the kind of device and to hold a kind that was asked for; `fetch` reads
 * the device's record, its codeset and the protocol definitions its codes name, `carriedDeviceAt`.
 *
 * @privateRemarks
 * R9.
 */
export function archiveSourceAt(root: string): DeviceSource {

  /** Every manufacturer with its models, read for the first search naming no manufacturer and kept. */
  let every: (FittingManufacturer & { readonly models: readonly CatalogueModel[] })[] | undefined;

  // A checkout may hold a part of the archive, the top index whole and some manufacturers' folders: it is searched
  // for what it holds, and a manufacturer it names and does not hold has no device to give.
  const withModels = (makers: readonly FittingManufacturer[]) => makers
    .filter((one) => existsSync(join(root, 'devices', one.maker.slug, 'index.json')))
    .map((one) => ({ ...one, models: catalogueModels(root, one.maker.slug) }));

  return {
    name: ARCHIVE_SOURCE_NAME,
    async find(query: DeviceQuery): Promise<FoundDevice[]> {

      const byModelAlone = namesNoManufacturer(query);

      if (byModelAlone && (query.model === undefined || query.model.trim() === '')) {
        throw new ArchiveError(NOTHING_TYPED);
      }

      const fitting = (): FittingManufacturer[] => fittingManufacturers(query, catalogueManufacturers(root));
      const makers = byModelAlone ? every ??= withModels(fitting()) : withModels(fitting());
      const candidates = fittingModels(query, makers);
      const limit = query.limit ?? DEFAULT_ARCHIVE_LIMIT;
      const found: FoundDevice[] = [];
      for (const one of candidates) {
        if (found.length >= limit) break;
        // The kind of device is in the device's own file and in no index, so it is read for a result and never
        // for a candidate that will not be one. A partial checkout may hold the index and not the file: the result
        // then states no kind, and is left out where a kind was asked for, since nothing says it is of that kind.
        const held = existsSync(join(root, 'devices', one.slug, `${one.file}.json`));
        const type = held ? DEVICE_TYPE_NAMES.get(catalogueDevice(root, one.slug, one.file).deviceType) : undefined;
        if (query.type !== undefined && type !== query.type) continue;
        found.push({
          source: ARCHIVE_SOURCE_NAME, entry: `${one.slug}/${one.file}`, manufacturer: one.maker, model: one.model,
          ...(type === undefined ? {} : { type }), match: one.match,
        });
      }
      return found;
    },
    async fetch(found: FoundDevice, options?: { readonly version?: string }): Promise<CarriedDevice> {
      // This source reads the one code set a device's record names and offers no version to choose among, so a
      // version asked for is a result of some other source handed to this one.
      if (options?.version !== undefined) throw new ArchiveError(`the archive offers no versions of ${found.entry}, and version ${options.version} was asked for`);
      const one = carriedDeviceAt(root, found.entry);
      return {
        source: ARCHIVE_SOURCE_NAME,
        entry: found.entry,
        definition: { record: one.record, commands: one.commands },
        protocols: [...one.protocols.keys()].sort().map((name) => one.protocols.get(name) as Readonly<Record<string, unknown>>),
      };
    },
  };
}
