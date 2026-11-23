/**
 * **What a remote holds, read by one function whatever the model**, so an application that wants a remote's
 * configuration in hand does not choose a read by the way the model keeps it.
 *
 * **Two ways a configuration is kept, and one answer.** A Harmony One, 600, 650 or 700 keeps it in flash, and it is
 * read by `readConfig`, bounded by what the container states and closed by its end marker and its checksum. A Harmony
 * 300 or 350 keeps it as one file, read through the file protocol's read only route with its end marker put back,
 * `readConfigurationFile`. Either way the answer is a whole container, `HeldConfiguration`, with the model the remote
 * says it is and our record where the configuration carries one. **Reads only**: nothing here sends a command that is
 * not a read, and no switch is asked.
 *
 * **A Harmony Touch is not read, and says why**, `DocumentsNotReadError`. Its configuration is six documents the
 * remote keeps to itself: no read gives one back, and what a Touch holds is known from the syncs that delivered it,
 * which its adoption record keeps, `heldBy` of the record. One request would hand a stored document over, read in the
 * firmware and never run on a unit, `reference/architectures/harmony-touch/api/README.md`; it changes the document's
 * tag and reloads the remote's engine, so it is no read, and the request rail refuses it.
 *
 * **A pretend remote reads as one on the cable does**, through `pretendReader` and `pretendFileReader`, so a screen
 * that shows a read is built and tried with nothing attached.
 *
 * **Which models**: the Harmony One, 600, 650 and 700 by a profile of `PROFILES`, and with them the Harmony 525, 880
 * and 885, whose configuration reads the same way; the Harmony 300 and 350. Every other model is refused in the words
 * of the read that would have served it.
 *
 * @privateRemarks
 * R2, R83.
 */
import type { OurRecord, OurRecordOfAnotherVersion } from '@freeharmony-sdk/config/internal';
import {
  HarmonyRemote,
  isFileBasedRemote,
  openFileBasedRemote,
  openHarmony,
  readFile,
  readVersion,
  type FoundRemote,
  type Transport,
} from '@freeharmony-sdk/usb';

import { AdoptionError, modelNameOfSkin, readConfigurationFile, readFileModel } from './adoption.ts';
import {
  profileFor,
  readConfig,
  ReadError,
  recordOf,
  type ConfigReader,
  type ReadOptions,
  type RemoteProfile,
} from './read.ts';
import { pretendFileReader, pretendReader, type PretendRemote } from './sync.ts';

/**
 * A remote found on the cable, `listHarmony` or `listFileBasedRemotes`, to be read. Which way it is read is taken
 * from its product id, and which model it is from what the remote itself says once it is opened.
 */
export interface AttachedToRead {
  readonly kind: 'attached';
  readonly found: FoundRemote;
  /**
   * Open a remote whose configuration is in flash; absent, the one found is opened through `openHarmony`. A test
   * hands in a stand in. The remote is closed when the read ends, however it ends.
   */
  readonly openFlash?: () => Promise<ConfigReader & { close(): Promise<void> }>;
  /** Open a remote of the file based family; absent, the one found is opened through the file protocol's guard. */
  readonly openFile?: () => Promise<Transport>;
}

/** The remote a read is asked of: one found on the cable or a pretend one. */
export type ReadableRemote = AttachedToRead | PretendRemote;

/** A whole configuration a remote holds, as `readHeld` gives it. */
export interface HeldConfiguration {
  readonly kind: 'configuration';
  /**
   * The model by the libraries' name, from the skin the remote states; undefined for a skin of no model the
   * libraries name, whose configuration is read all the same.
   */
  readonly model: string | undefined;
  /** The skin the remote states for itself. */
  readonly skin: number;
  /** The architecture the remote states for itself. */
  readonly architecture: number;
  /** How the remote keeps it: in flash, or as a file. */
  readonly kept: 'flash' | 'file';
  /** The container whole, its end marker included. */
  readonly bytes: Uint8Array;
  /** Our record where the configuration carries one, as `ConfigRead.record`. */
  readonly record: OurRecord | OurRecordOfAnotherVersion | undefined;
  /** Why a record marked as ours could not be read, as `ConfigRead.recordUnreadable`. */
  readonly recordUnreadable: string | undefined;
}

/**
 * The refusal of a remote whose configuration is documents it does not give back, a Harmony Touch: a `ReadError`, so
 * a caller that handles a read that cannot go on handles this one, and a class of its own, so a caller that offers
 * the adoption record's contents in its place can tell it apart.
 */
export class DocumentsNotReadError extends ReadError {
  constructor(model: string) {
    super(`a ${model} keeps its configuration as documents it does not give back over the cable, so it is not read: `
      + 'what it holds is known from the syncs that delivered it, which its adoption record keeps');
    this.name = 'DocumentsNotReadError';
  }
}

/** A configuration read out of flash, as `HeldConfiguration`. */
async function heldInFlash(
  reader: ConfigReader,
  profile: RemoteProfile,
  options: ReadOptions,
): Promise<HeldConfiguration> {

  const read = await readConfig(reader, profile, options);
  const version = readVersion(read.versionBlock);

  return {
    kind: 'configuration',
    model: modelNameOfSkin(version.skin),
    skin: version.skin,
    architecture: version.architecture,
    kept: 'flash',
    bytes: read.bytes,
    record: read.record,
    recordUnreadable: read.recordUnreadable,
  };

}

/**
 * A Harmony 300 or 350's configuration file, as `HeldConfiguration`. A remote of the file based family that is
 * neither is refused: a Harmony Touch with `DocumentsNotReadError`, any other in the adoption's own words.
 */
async function heldAsFile(
  read: (path: string) => Promise<Uint8Array>,
  options: ReadOptions,
): Promise<HeldConfiguration> {

  let stated: Awaited<ReturnType<typeof readFileModel>>;

  try {
    stated = await readFileModel(read);
  } catch (error) {
    if (error instanceof AdoptionError && error.reason === 'adopted-by-a-sync') {
      throw new DocumentsNotReadError('Harmony Touch');
    }
    throw error;
  }

  const bytes = await readConfigurationFile(read);

  // A file comes whole or not at all, so the one thing to tell of its progress is that it is in hand.
  options.onProgress?.({ done: bytes.length, total: bytes.length });

  return {
    kind: 'configuration',
    model: stated.model,
    skin: stated.skin,
    architecture: stated.architecture,
    kept: 'file',
    bytes,
    ...recordOf(bytes),
  };

}

/**
 * **Read what a remote holds**: its configuration whole, checked, with the model it says it is. A remote on the cable
 * is opened, read and closed; a pretend one is read from what it holds. `options` are a read's, `ReadOptions`: the
 * progress and the retries of a read out of flash, and for a file one progress report once it is in hand.
 *
 * Throws `ReadError` for a remote the read does not know, one that holds no configuration, and a configuration whose
 * own checks fail; `DocumentsNotReadError`, a `ReadError`, for a Harmony Touch; and `AdoptionError` with
 * `model-not-built` for a remote of the file based family that is neither a Harmony 300 nor a 350.
 */
export async function readHeld(remote: ReadableRemote, options: ReadOptions = {}): Promise<HeldConfiguration> {

  if (remote.kind === 'pretend') {

    if (remote.model.name === 'Harmony Touch') throw new DocumentsNotReadError(remote.model.name);

    // A pretend remote of a model whose configuration is a file is asked as a file; `pretendFileReader` refuses any
    // other, which is then read out of flash or refused in that read's own words.
    let file: ((path: string) => Promise<Uint8Array>) | undefined;

    try {
      file = pretendFileReader(remote);
    } catch (error) {
      if (!(error instanceof ReadError)) throw error;
    }

    if (file !== undefined) return heldAsFile(file, options);

    const { reader, profile } = pretendReader(remote);

    return heldInFlash(reader, profile, options);

  }

  const { found } = remote;
  const selector = { productId: found.productId, ...(found.path === undefined ? {} : { path: found.path }) };

  if (isFileBasedRemote(found.vendorId, found.productId)) {

    const transport = await (remote.openFile ?? (() => openFileBasedRemote(selector)))();

    try {
      return await heldAsFile((path) => readFile(transport, path), options);
    } finally {
      await transport.close();
    }

  }

  // Refused before anything is opened where the read knows no base for the product.
  const profile = profileFor(found.productId);
  const reader = await (remote.openFlash ?? (async () => new HarmonyRemote(await openHarmony(selector))))();

  try {
    return await heldInFlash(reader, profile, options);
  } finally {
    await reader.close();
  }

}
