/**
 * **The firmware the libraries support, fetched from archive.org on the application's say.** Each supported firmware
 * is kept there as a firmware file, one item per file, the item named as the file is, `firmwareFileName`, so its
 * address follows from `SUPPORTED_FIRMWARE` alone and nothing has to be looked up first.
 *
 * * **Off by default**: without `download`, only the application's cache is looked in, and nothing goes out.
 * * **The cache first**: a file the cache holds is used when it is the supported firmware, and a download is written
 *   to it.
 * * **Every file checked by its image's fingerprint**, from the cache and from the download alike, against the list:
 *   a file changed on archive.org, or in the cache, is refused, and the bytes are never trusted on the address alone.
 * * **Nothing of the person or the remote is sent**: one plain request for a public address, which names the model,
 *   the version and the fingerprint's first eight digits, all of them in the list this library publishes.
 *
 * Where the bytes are kept and how they are fetched are the application's, `FirmwareCache` and `fetch`, so this loads
 * in a renderer as well as in Node.
 */
import {
  firmwareFileName,
  supportedFirmwareOf,
  unpackFirmware,
  type UnpackedFirmware,
} from './firmwarefile.ts';

/** Where archive.org serves an item's files. */
const ARCHIVE_DOWNLOADS = 'https://archive.org/download';

/** Where the application keeps firmware files, by their names less `.zip`. */
export interface FirmwareCache {
  /** The file of that name, or undefined when the cache holds none. */
  read(name: string): Promise<Uint8Array | undefined>;
  /** Keep the file under that name, replacing one the cache holds. */
  write(name: string, file: Uint8Array): Promise<void>;
}

/** How a supported firmware is to be found. */
export interface FirmwareFetchOptions {
  /** The application's cache, looked in first and written to after a download. */
  readonly cache?: FirmwareCache;
  /** Fetch from archive.org when the cache does not hold the file. False when absent, so nothing goes out. */
  readonly download?: boolean;
  /** The way a request goes out, the platform's `fetch` unless the application gives its own. */
  readonly fetch?: typeof fetch;
}

/** A supported firmware found, and where. */
export interface FetchedFirmware {
  /** The firmware file's name, less `.zip`. */
  readonly name: string;
  /** The firmware file as found, the bytes an install is given. */
  readonly file: Uint8Array;
  /** The file read, its image checked. */
  readonly firmware: UnpackedFirmware;
  /** Where it came from. */
  readonly from: 'cache' | 'archive.org';
}

/** A supported firmware that could not be had, with the reason in its message. */
export class FirmwareFetchError extends Error {}

/** How many times archive.org is asked for a file before the fetch gives up, Logitech's client's two on its first address. */
const DOWNLOAD_ATTEMPTS = 2;

/** The address of a firmware file on archive.org, by its name less `.zip`. */
export function firmwareAddress(name: string): string {
  return `${ARCHIVE_DOWNLOADS}/${name}/${name}.zip`;
}

/** The file read and held to the fingerprint, or the reason it is not that firmware. */
function checked(file: Uint8Array, sha256: string): UnpackedFirmware | string {

  let firmware;

  try {
    firmware = unpackFirmware(file);
  } catch (error) {
    return (error as Error).message;
  }

  if (firmware.facts.sha256 !== sha256) {
    return `its image's fingerprint is ${firmware.facts.sha256}, not ${sha256}`;
  }

  return firmware;

}

/** One request for a firmware file, answered with the file and its image checked, or the reason it failed. */
async function downloadOnce(
  send: typeof fetch,
  name: string,
  sha256: string,
): Promise<{ file: Uint8Array; firmware: UnpackedFirmware } | string> {

  let response;

  try {
    response = await send(firmwareAddress(name));
  } catch (error) {
    return `the request failed: ${(error as Error).message}`;
  }

  if (!response.ok) return `archive.org answered ${response.status}`;

  const file = new Uint8Array(await response.arrayBuffer());
  const firmware = checked(file, sha256);

  if (typeof firmware === 'string') return `the file is not the firmware the libraries support: ${firmware}`;

  return { file, firmware };

}

/**
 * **The firmware the libraries support on `model`**, from the cache or, with `download`, from archive.org. Undefined
 * when the cache does not hold it and `download` is not given. Refused with `FirmwareFetchError` for a model with no
 * supported firmware, and for a download that fails, answers anything but the file, or gives a file that is not the one
 * the list names, on each of its two tries. A cached file that is not is passed over, and with `download` fetched
 * again and replaced.
 */
export async function fetchSupportedFirmware(
  model: string,
  options: FirmwareFetchOptions = {},
): Promise<FetchedFirmware | undefined> {

  const { cache, download = false } = options;
  const supported = supportedFirmwareOf(model);

  if (supported === undefined) {
    throw new FirmwareFetchError(`the libraries support no firmware on the ${model}`);
  }

  const name = firmwareFileName(model, supported);
  const cached = await cache?.read(name);

  if (cached !== undefined) {
    const firmware = checked(cached, supported.sha256);

    if (typeof firmware !== 'string') {
      return {
        name,
        file: cached,
        firmware,
        from: 'cache',
      };
    }
  }

  if (!download) return undefined;

  const send = options.fetch ?? globalThis.fetch;
  const failures: string[] = [];
  let found: { file: Uint8Array; firmware: UnpackedFirmware } | undefined;

  // Asked twice before giving up, as Logitech's client asks its first address twice, so a transfer cut short or a
  // passing refusal does not end the fetch. A file that fails its fingerprint is asked for again too, since a transfer
  // cut short gives one. The client then tries a second address of its own service; the files the libraries support are kept on
  // archive.org alone, so there is no second address here, and an application that has one gives its own `fetch`.
  for (let attempt = 1; attempt <= DOWNLOAD_ATTEMPTS && found === undefined; attempt++) {

    const outcome = await downloadOnce(send, name, supported.sha256);

    if (typeof outcome === 'string') failures.push(outcome);
    else found = outcome;

  }

  if (found === undefined) {
    throw new FirmwareFetchError(`${name} could not be had from archive.org in ${DOWNLOAD_ATTEMPTS} tries: ${failures.join('; ')}`);
  }

  const { file, firmware } = found;

  await cache?.write(name, file);

  return {
    name,
    file,
    firmware,
    from: 'archive.org',
  };

}
