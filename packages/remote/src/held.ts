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
 * **A Harmony Touch's documents are given from its adoption record**, `HeldDocuments`. Its configuration is six
 * documents the remote keeps to itself: no read gives one back. One request hands a stored document over, measured on
 * a unit, `reference/architectures/harmony-touch/api/README.md`; it rewrites the document's tag and reloads the
 * remote's engine, so it is no read, and the adoption runs it behind the Touch's switches, `adoptTouch`, which keeps
 * all six in the record, and the favourites documents beside them. So the record is what is read: handed in, `HeldReadOptions.record`, it gives the documents
 * the remote holds, `heldBy`, the remote on the cable held to the record's unit by its identity file, a read. **Without
 * a record a Touch is refused, and says why**, `DocumentsNotReadError`, as it is for a record that holds no body of a
 * document, saying which and how to get it.
 *
 * **A pretend remote reads as one on the cable does**, through `pretendReader` and `pretendFileReader`, so a screen
 * that shows a read is built and tried with nothing attached.
 *
 * **Which models**: the Harmony One, 600, 650 and 700 by a profile of `PROFILES`, and with them the Harmony 525, 880
 * and 885, whose configuration reads the same way; the Harmony 300 and 350; the Harmony Touch from its record. Every
 * other model is refused in the words of the read that would have served it.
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
  parseSysInfo,
  readFile,
  readVersion,
  unitIdentityText,
  type FileReadOptions,
  type FoundRemote,
  type Transport,
} from '@freeharmony-sdk/usb';
import { RailError, touchUnitIdentity } from '@freeharmony-sdk/usb/rails';

import {
  ADOPTABLE_MODELS,
  AdoptionError,
  documentsOf,
  favouritesOf,
  heldBy,
  modelNameOfSkin,
  readConfigurationFile,
  readFileModel,
  type AdoptedDocument,
  type AdoptedPicture,
  type AdoptionRecord,
} from './adoption.ts';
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
 * **The documents a remote holds**, a Harmony Touch's, as `readHeld` gives them from its adoption record: each of the
 * six configuration documents by its key, `ActivityList`, `DeviceList`, `MapList`, `Context`, `Settings` and
 * `ProtocolList`, as parsed JSON, what the last sync through the record left on the remote or, before any, what the
 * adoption read back. The form the takeover is begun from, `beginTakeover`, as a configuration's bytes are once parsed.
 * **And beside them, in a field of their own, the favourites documents** the adoption read back, `favourites`, so the
 * takeover's input is the six alone as before. **Not held**: the pictures, which no route hands back; listed in a field
 * of their own, `pictures`, by address and tag, so an application can show what is not kept.
 *
 * @privateRemarks
 * R1; R58; R83; decision 51.
 */
export interface HeldDocuments {
  readonly kind: 'documents';
  /** The model by the libraries' name, the record's: "Harmony Touch". */
  readonly model: string;
  /** The skin the remote stated when it was adopted. */
  readonly skin: number;
  /** The architecture the remote stated when it was adopted. */
  readonly architecture: number;
  /** The six documents by their key, each as parsed JSON. */
  readonly documents: Readonly<Record<string, unknown>>;
  /**
   * **The favourites documents as the adoption read them back**, `AdoptionRecord.favourites`: each by the kind the read
   * back names it, the address the remote asked for it at, and its body, absent where its read back did not finish.
   * Empty where the remote asked for none when it was adopted; absent for a record that states none. They are what the
   * remote held when it was adopted, and it still holds them unless a sync since delivered a set that asks for none of
   * them, since its commit keeps only the favourites documents it asked for, or one holding favourites documents.
   */
  readonly favourites?: readonly AdoptedDocument[];
  /**
   * **The pictures the adoption's sync asked for, listed and not held**, `AdoptionRecord.pictures`: each by address and
   * the tag it was asked with, no bytes, since no route hands a picture back. Empty where the remote asked for none;
   * absent for a record that does not list them.
   */
  readonly pictures?: readonly AdoptedPicture[];
}

/** What `readHeld` gives: a configuration whole, or a remote's documents. */
export type Held = HeldConfiguration | HeldDocuments;

/**
 * A read's options, `ReadOptions`, and the adoption record of a remote whose configuration is documents, a Harmony
 * Touch's, which `readHeld` gives the documents from. A record is read only for such a remote: a configuration is read
 * off the remote whatever record is given.
 */
export interface HeldReadOptions extends ReadOptions {
  readonly record?: AdoptionRecord;
}

/**
 * The refusal of a remote whose configuration is documents it does not give back, a Harmony Touch, where no record
 * that holds them was given: a `ReadError`, so a caller that handles a read that cannot go on handles this one, and a
 * class of its own, so a caller that offers the adoption in its place can tell it apart. The message says what is
 * missing and how to get it.
 */
export class DocumentsNotReadError extends ReadError {
  constructor(model: string, why?: string) {
    super(why ?? `a ${model} keeps its configuration as documents it does not give back over the cable, so it is not `
      + 'read: what it holds is given from its adoption record, `HeldReadOptions.record`, which its adoption keeps');
    this.name = 'DocumentsNotReadError';
  }
}

/**
 * **The documents an adoption record says its remote holds**, as `HeldDocuments`: the six with a body each, from what
 * the last sync left or the adoption read back, `heldBy`. Refused with `DocumentsNotReadError` for a record of another
 * model, one that holds no documents, and one without a body of each of the six, naming them: a read back that stopped
 * after its put is taken up, `adoptTouch` with `takeUp`, and any other is got by adopting the remote again.
 */
function heldOfRecord(model: string, record: AdoptionRecord): HeldDocuments {

  if (record.model !== model || ADOPTABLE_MODELS[model as keyof typeof ADOPTABLE_MODELS]?.read !== 'documents') {
    throw new DocumentsNotReadError(model, `the adoption record given is a ${record.model}'s, and this remote is a ${model}`);
  }

  const held = documentsOf(heldBy(record));
  const documents: Record<string, unknown> = Object.create(null);

  for (const one of held) {
    if (one.resource !== undefined) documents[one.key] = one.resource;
  }

  const missing = held.filter((one) => one.resource === undefined).map((one) => one.key);

  if (held.length === 0 || missing.length > 0) {

    const how = record.readBackQueued === undefined
      ? 'adopt it again, which reads each document back'
      : `take the adoption up, \`adoptTouch\` with \`takeUp\`, since the read back of ${record.readBackQueued.key} is still queued`;

    throw new DocumentsNotReadError(model, `the adoption record holds no body of ${missing.length === 0 ? 'any document' : missing.join(', ')}, `
      + `so it does not say what the ${model} holds: ${how}`);
  }

  const favourites = favouritesOf(record);
  const { pictures } = record;

  return {
    kind: 'documents',
    model,
    skin: record.skin,
    architecture: record.architecture,
    documents,
    ...(favourites === undefined ? {} : { favourites }),
    ...(pictures === undefined ? {} : { pictures }),
  };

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
 * **A Harmony Touch on the cable, given from its record**: the identity file read again, a read, and the unit it names
 * held to the record's, so a record of another Touch never stands in for this one; then the record's documents,
 * `heldOfRecord`. No record is `DocumentsNotReadError`, and a record of another unit a `ReadError` saying so.
 */
async function heldOfTouch(
  read: (path: string) => Promise<Uint8Array>,
  record: AdoptionRecord | undefined,
): Promise<HeldDocuments> {

  const model = 'Harmony Touch';

  if (record === undefined) throw new DocumentsNotReadError(model);

  const sysinfo = parseSysInfo(new TextDecoder('ascii').decode(await read('/sys/sysinfo')));
  let unit: string;

  try {
    unit = unitIdentityText(touchUnitIdentity(sysinfo));
  } catch (error) {
    if (!(error instanceof RailError)) throw error;
    throw new ReadError(`${error.message}, so it is not held to the adoption record`);
  }

  if (unit !== record.unit) throw new ReadError(`the ${model} on the cable is not the unit the adoption record was taken of`);

  return heldOfRecord(model, record);

}

/**
 * A Harmony 300 or 350's configuration file, as `HeldConfiguration`, or a Harmony Touch's documents from its record,
 * `heldOfTouch`. A remote of the file based family that is neither is refused in the adoption's own words.
 */
async function heldAsFile(
  read: (path: string, options?: FileReadOptions) => Promise<Uint8Array>,
  options: HeldReadOptions,
): Promise<Held> {

  let stated: Awaited<ReturnType<typeof readFileModel>>;

  try {
    stated = await readFileModel(read);
  } catch (error) {
    if (error instanceof AdoptionError && error.reason === 'adopted-by-a-sync') {
      return heldOfTouch(read, options.record);
    }
    throw error;
  }

  // Its progress is the file's, the bytes in hand of the size the remote stated, after each piece; the end marker the
  // read leaves off is put back after it and is counted by neither.
  const bytes = await readConfigurationFile(read, options.onProgress === undefined ? {} : { onProgress: options.onProgress });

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
 * **Read what a remote holds**: its configuration whole, checked, with the model it says it is, or a Harmony Touch's
 * documents from its adoption record, `HeldDocuments`. A remote on the cable is opened, read and closed; a pretend one
 * is read from what it holds. `options` are a read's, `ReadOptions`: the progress and the retries of a read out of
 * flash, and for a file the bytes in hand of the size the remote stated, after each piece; and the adoption record of a remote whose
 * configuration is documents, `HeldReadOptions.record`. Given no record, the answer is a configuration, as before.
 *
 * Throws `ReadError` for a remote the read does not know, one that holds no configuration, a configuration whose own
 * checks fail, and a Touch that is not the record's unit; `DocumentsNotReadError`, a `ReadError`, for a Harmony Touch
 * given no record, or one that holds no body of each document; and `AdoptionError` with `model-not-built` for a
 * remote of the file based family that is neither a Harmony 300 nor a 350.
 *
 * @privateRemarks
 * R1; R83.
 */
export async function readHeld(
  remote: ReadableRemote,
  options?: ReadOptions & { readonly record?: never },
): Promise<HeldConfiguration>;
export async function readHeld(remote: ReadableRemote, options: HeldReadOptions): Promise<Held>;
export async function readHeld(remote: ReadableRemote, options: HeldReadOptions = {}): Promise<Held> {

  if (remote.kind === 'pretend') {

    if (remote.model.name === 'Harmony Touch') {
      if (options.record === undefined) throw new DocumentsNotReadError(remote.model.name);
      return heldOfRecord(remote.model.name, options.record);
    }

    // A pretend remote of a model whose configuration is a file is asked as a file; `pretendFileReader` refuses any
    // other, which is then read out of flash or refused in that read's own words.
    let file: ((path: string, read?: FileReadOptions) => Promise<Uint8Array>) | undefined;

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
      return await heldAsFile((path, read) => readFile(transport, path, read), options);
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
