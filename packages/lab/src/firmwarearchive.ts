/**
 * **The firmware files and images the tests need, from a folder given or from archive.org.**
 *
 * Each firmware file of the supported remotes is an item on archive.org, byte for byte, and the firmware images the
 * tests name are cut out of those files. A test finds one in this order, and skips, naming both ways to supply it,
 * when neither holds it:
 *
 * * **a folder given**, `FIRMWARE_PATH`, holding the files as `<name>.zip` and the images as `<image>.bin` by the
 *   names `firmware-archive.json` records. This repository knows nothing of where such a folder is or how anything
 *   around it is laid out: what a run needs from outside is handed to it.
 * * **the cache** one explicit step fills, `make firmware`, laid out the same way: `node_modules/.cache/
 *   freeharmony-sdk/firmware/` of the workspace, which git ignores, or the folder `FIRMWARE_CACHE_PATH` names.
 *
 * * **No firmware in the repository.** Neither folder is in the tracked tree.
 * * **Every byte checked against this repository's own record**, `firmware-archive.json` beside the package, whose
 *   checksums `docs/checksums.md` states too: a downloaded file whose SHA-256 is not the one recorded is refused and
 *   never written, and a file in either folder that does not match is not used. The address alone is never trusted.
 * * **The network only in the explicit step.** Looking in a folder reads the disk and nothing else; `fetchFirmware`
 *   is handed its way to fetch by its caller, the script, so a test of it uses a pretend one.
 *
 * The record is a JSON file rather than a table here because `tests/lab.py` reads the same folders and has to hold
 * them to the same checksums; one file both sides read cannot drift the way two copies of a table can.
 *
 * `@freeharmony-sdk/remote` fetches the supported firmware from the same archive.org items for an application,
 * `fetchSupportedFirmware`; this is the tests' own copy of the idea because `lab` sits below every package and may
 * import none of them, and because the tests need two files the libraries do not support, the 650's 0.2 and the
 * 700's 2.5.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const PACKAGE = normalize(join(HERE, '..'));
const REPO_ROOT = normalize(join(PACKAGE, '..', '..'));

/** One firmware file on archive.org: its name less `.zip`, where it is, and the SHA-256 of the whole file. */
export interface ArchivedFile {
  readonly name: string;
  readonly url: string;
  readonly sha256: string;
}

/**
 * One image of the lab's table cut out of a firmware file: the first `bytes` bytes of the file's image, the
 * `<name>.bin` member, and the SHA-256 they must have.
 */
export interface ArchivedImage {
  readonly image: string;
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
}

/** The record this repository keeps of what archive.org holds, `firmware-archive.json`. */
export interface FirmwareArchive {
  readonly files: readonly ArchivedFile[];
  readonly images: readonly ArchivedImage[];
}

/** Where the record is, for a test that reads it beside another document. */
export const FIRMWARE_ARCHIVE_RECORD = join(PACKAGE, 'firmware-archive.json');

export const FIRMWARE_ARCHIVE: FirmwareArchive = JSON.parse(
  readFileSync(FIRMWARE_ARCHIVE_RECORD, 'utf8'),
) as FirmwareArchive;

/**
 * The cache the step fills and the tests read: `FIRMWARE_CACHE_PATH` where set, else beside the build cache in
 * the workspace's `node_modules`, so a fresh clone holds none and nothing in it can be committed.
 *
 * Read from the environment at each call rather than once, so a test that points it elsewhere and imports the lab's
 * entry afresh is answered from its own folder.
 */
export function firmwareCache(): string {
  return process.env['FIRMWARE_CACHE_PATH']
    || join(REPO_ROOT, 'node_modules', '.cache', 'freeharmony-sdk', 'firmware');
}

/** The folder of firmware files and images a run is given, `FIRMWARE_PATH`, read at each call; undefined when unset. */
export function givenFirmwareFolder(): string | undefined {
  return process.env['FIRMWARE_PATH'] || undefined;
}

/** What a skip says supplies a missing file or image: the folder a run can be given, or the step that fills the cache. */
export const FIRMWARE_STEP = 'FIRMWARE_PATH names a folder holding it, or `make firmware` fetches it from archive.org';

export function sha256Hex(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/**
 * Where a firmware file sits in a folder, the cache or one given, by its name less `.zip`. Flat, the same in both, so
 * a filled cache can itself be given as `FIRMWARE_PATH`.
 */
export function cachedFilePath(name: string, cache: string = firmwareCache()): string {
  return join(cache, `${name}.zip`);
}

/** Where an image sits in a folder, the cache or one given, by its name in the lab's table. */
export function cachedImageFile(image: string, cache: string = firmwareCache()): string {
  return join(cache, `${image}.bin`);
}

/** The path when the file is there and its SHA-256 is the one recorded, else undefined. */
function verified(path: string, sha256: string): string | undefined {

  if (!existsSync(path)) return undefined;

  // Read and hashed on every look, which for a file under 80 KiB costs less than a millisecond: a cached copy
  // changed after it was written is then never used, however it changed.
  return sha256Hex(new Uint8Array(readFileSync(path))) === sha256 ? path : undefined;

}

/** Whether the lab's table entry `image` is one the cache can hold. */
export function isArchivedImage(image: string): boolean {
  return FIRMWARE_ARCHIVE.images.some((entry) => entry.image === image);
}

/** Whether `name` is a firmware file the cache can hold. */
export function isArchivedFile(name: string): boolean {
  return FIRMWARE_ARCHIVE.files.some((entry) => entry.name === name);
}

/**
 * The copy of an image of the lab's table in a folder, the cache where none is named, when the folder holds it with
 * the recorded checksum. `archive` is the record, another only in a test, which cannot hold real firmware.
 */
export function cachedImagePath(
  image: string,
  cache: string = firmwareCache(),
  archive: FirmwareArchive = FIRMWARE_ARCHIVE,
): string | undefined {

  const entry = archive.images.find((candidate) => candidate.image === image);

  return entry === undefined ? undefined : verified(cachedImageFile(image, cache), entry.sha256);

}

/** The copy of a firmware file in a folder, the cache where none is named, when it has the recorded checksum. */
export function cachedFirmwareFilePath(
  name: string,
  cache: string = firmwareCache(),
  archive: FirmwareArchive = FIRMWARE_ARCHIVE,
): string | undefined {

  const entry = archive.files.find((candidate) => candidate.name === name);

  return entry === undefined ? undefined : verified(cachedFilePath(name, cache), entry.sha256);

}

/** An image from the folder a run is given, verified; undefined when no folder is given or it does not hold it. */
export function givenImagePath(image: string): string | undefined {

  const given = givenFirmwareFolder();

  return given === undefined ? undefined : cachedImagePath(image, given);

}

/** A firmware file from the folder a run is given, else from the cache, each verified; undefined when neither has it. */
export function firmwareFileFound(name: string): string | undefined {

  const given = givenFirmwareFolder();
  const fromGiven = given === undefined ? undefined : cachedFirmwareFilePath(name, given);

  return fromGiven ?? cachedFirmwareFilePath(name);

}

/**
 * One member of a ZIP archive, read through its central directory, or undefined where the archive has no member of
 * that name.
 *
 * Only a stored member is read, which is how every firmware file is written, `support/zip.ts` in the codec. The lab
 * package may not import the codec, and the archive's own SHA-256 is checked before this is asked, so a reader of
 * these exact files is enough; any other method is refused rather than misread.
 */
export function storedMember(archive: Uint8Array, name: string): Uint8Array | undefined {

  const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
  const END = 0x06054b50;
  const CENTRAL = 0x02014b50;
  const LOCAL = 0x04034b50;

  // The end record sits in the last 22 bytes plus a comment of at most 65535.
  let end = -1;
  for (let at = archive.length - 22; at >= Math.max(0, archive.length - 22 - 0xffff); at--) {
    if (view.getUint32(at, true) === END) {
      end = at;
      break;
    }
  }

  if (end < 0) throw new Error('not a ZIP archive: no end of central directory');

  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);

  for (let index = 0; index < count; index++) {

    if (view.getUint32(at, true) !== CENTRAL) throw new Error('a broken ZIP central directory');

    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const memberName = new TextDecoder().decode(archive.subarray(at + 46, at + 46 + nameLength));

    if (memberName === name) {

      if (method !== 0) throw new Error(`${name} is compressed (method ${method}); a firmware file stores its members`);
      if (view.getUint32(local, true) !== LOCAL) throw new Error(`a broken ZIP local header for ${name}`);

      const data = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);

      return archive.slice(data, data + size);

    }

    at += 46 + nameLength + extraLength + commentLength;

  }

  return undefined;

}

/** How a firmware file is fetched: the file's address in, its bytes out, or a throw with the reason. */
export type Fetcher = (url: string) => Promise<Uint8Array>;

/**
 * The real way to fetch, the platform's `fetch`, for the scripts: `make firmware` and the check before a whole run.
 * A plain request for a public address, with no header that names the person or the machine. Nothing else in this
 * package reaches the network, and no test calls this.
 */
export async function downloadFromArchive(url: string): Promise<Uint8Array> {

  const response = await fetch(url);

  if (!response.ok) throw new Error(`archive.org answered ${response.status}`);

  return new Uint8Array(await response.arrayBuffer());

}

/** What `fetchFirmware` may be told. */
export interface FetchFirmwareOptions {
  /** The way a request goes out. Required, so the network is reached only where a caller says so. */
  readonly fetcher: Fetcher;
  /** The folder the files and images are kept in, `firmwareCache()` where not given. */
  readonly cache?: string | undefined;
  /** The firmware files to fetch, by name less `.zip`; every file the record names where not given. */
  readonly names?: readonly string[] | undefined;
  /** Where each line of the report goes as it happens. */
  readonly line?: ((text: string) => void) | undefined;
  /** The record the files and images are checked against, `FIRMWARE_ARCHIVE` where not given; another in a test. */
  readonly archive?: FirmwareArchive | undefined;
}

/** What became of one firmware file. */
export interface FetchOutcome {
  readonly name: string;
  /**
   * `there` the cache held it already, `fetched` it was downloaded and kept, `refused` the download's checksum was
   * not the recorded one and nothing was kept, `failed` the download did not complete.
   */
  readonly status:
    | 'there'
    | 'fetched'
    | 'refused'
    | 'failed';
  /** The images of the lab's table written or already there for this file. */
  readonly images: readonly string[];
  readonly reason?: string;
}

/** How many times a file is asked for before the step gives up, as the remote package's own fetch asks. */
const ATTEMPTS = 2;

/** Write a file whole or not at all, so a run cut short never leaves a half file a later look would hash. */
function writeWhole(path: string, bytes: Uint8Array): void {

  const partial = `${path}.partial`;

  writeFileSync(partial, bytes);
  renameSync(partial, path);

}

/**
 * Fetch the named firmware files into the cache, each checked against its recorded SHA-256, and cut out of each the
 * images of the lab's table that come from it, each checked against its own.
 *
 * A file the cache already holds whole is not fetched again. A download that does not match is refused and never
 * written; it is asked for once more first, since a transfer cut short gives one too. An image that does not come
 * out with its recorded checksum is a fault of the record and is reported as `refused` for its file.
 */
export async function fetchFirmware(options: FetchFirmwareOptions): Promise<FetchOutcome[]> {

  const {
    fetcher,
    cache = firmwareCache(),
    line = () => {},
    archive = FIRMWARE_ARCHIVE,
  } = options;

  const names = options.names ?? archive.files.map((entry) => entry.name);
  const outcomes: FetchOutcome[] = [];

  for (const name of names) {

    const entry = archive.files.find((candidate) => candidate.name === name);

    if (entry === undefined) {
      throw new Error(`no firmware file named ${name} in ${FIRMWARE_ARCHIVE_RECORD}`);
    }

    const outcome = await fetchOne(
      entry,
      fetcher,
      cache,
      archive,
    );

    outcomes.push(outcome);
    line(`${outcome.status.padEnd(8)} ${name}${outcome.reason === undefined ? '' : `: ${outcome.reason}`}`);
    for (const image of outcome.images) line(`         ${image}`);

  }

  return outcomes;

}

async function fetchOne(
  entry: ArchivedFile,
  fetcher: Fetcher,
  cache: string,
  record: FirmwareArchive,
): Promise<FetchOutcome> {

  let archive: Uint8Array | undefined;
  let status: 'there' | 'fetched' = 'there';

  const held = cachedFirmwareFilePath(
    entry.name,
    cache,
    record,
  );

  if (held !== undefined) archive = new Uint8Array(readFileSync(held));

  const failures: string[] = [];
  let refusedOnly = true;

  for (let attempt = 1; archive === undefined && attempt <= ATTEMPTS; attempt++) {

    let bytes: Uint8Array;

    try {
      bytes = await fetcher(entry.url);
    } catch (error) {
      failures.push((error as Error).message);
      refusedOnly = false;
      continue;
    }

    const sha256 = sha256Hex(bytes);

    if (sha256 !== entry.sha256) {
      failures.push(`its SHA-256 is ${sha256}, not the recorded ${entry.sha256}`);
      continue;
    }

    archive = bytes;
    status = 'fetched';

  }

  if (archive === undefined) {
    return {
      name: entry.name,
      status: refusedOnly ? 'refused' : 'failed',
      images: [],
      reason: failures.join('; '),
    };
  }

  mkdirSync(cache, { recursive: true });

  if (status === 'fetched') writeWhole(cachedFilePath(entry.name, cache), archive);

  const image = storedMember(archive, `${entry.name}.bin`);
  const written: string[] = [];

  for (const cut of record.images.filter((candidate) => candidate.file === entry.name)) {

    const bytes = image?.subarray(0, cut.bytes);
    const sha256 = bytes === undefined || bytes.length !== cut.bytes ? undefined : sha256Hex(bytes);

    if (bytes === undefined || sha256 !== cut.sha256) {
      return {
        name: entry.name,
        status: 'refused',
        images: written,
        reason: `${cut.image} does not come out of it with the recorded SHA-256 ${cut.sha256}`,
      };
    }

    const there = cachedImagePath(
      cut.image,
      cache,
      record,
    );

    if (there === undefined) writeWhole(cachedImageFile(cut.image, cache), bytes);
    written.push(cut.image);

  }

  return {
    name: entry.name,
    status,
    images: written,
  };

}
