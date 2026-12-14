/**
 * Adopting a user's own remote: reading which unit it is and its whole configuration region, twice, into a record
 * the application keeps, since a remote the application has never seen is written only through one. **Reads only**:
 * nothing here sends a command that changes a remote. Its public names are on the read side's own subpath, `./adopt`,
 * and the sync that takes the record is on `./write`; the rest of this module is what the sync shares with it.
 *
 * **Why a record, and why the application holds it.** The libraries write a remote of their own bench by the label
 * of its record in this project's lab, and a user's remote is in no list of the libraries'. So a remote the
 * application has never seen is adopted first: its identity read off the unit, the identity block's two GUIDs, and
 * its whole configuration region read twice and refused unless the two reads are identical. The record is plain
 * data, kept by the application with its user's own data as it keeps a remote's serial; the libraries store nothing.
 * A sync through the record then refuses any other unit, and any remote that no longer holds what the record says it
 * was left holding.
 *
 * **What a record holds**, `AdoptionRecord`: the model, its skin and architecture, the firmware build the remote
 * ran, the unit's identity as hex, the backup, and what the last sync through it wrote where one has; a Harmony
 * Touch's beside them its favourites documents and a list of its pictures, which no backup holds. Bytes are
 * base64, each with the SHA-256 of its bytes beside it, so a record damaged in storage is refused by
 * `readAdoptionRecord` rather than compared with a remote. JSON round trips it unchanged.
 *
 * **What a backup is, per family.** For the Harmony One, 600, 650 and 700, the whole region a configuration write
 * may reach, from the configuration's base to the writable ceiling the rails state, `WRITABLE_CEILING`: the same
 * span the bench reads before a first write. Whole, so a later configuration of any length a write accepts erases
 * only blocks the record holds a copy of, and the remote is never adopted again only because its configuration grew.
 * For the Harmony 300 and 350, the configuration file whole, its end marker put back, the form their write takes.
 *
 * **What is not adopted here**: every other model, `ADOPTABLE_MODELS`. **The Harmony Touch** is the one the
 * decision names that is refused here, because no read hands its configuration back: its documents are answered to it
 * in a sync, and the one request that hands a stored document back is a put on the request rail, which rewrites the
 * document's tag and reloads its engine, so it is a write and not a read. `adoptTouch` on the write subpath adopts it
 * by a sync that changes nothing and then reads each document back that way. The Harmony 885 waits for a build from a document, as the decision says. Both say so in their own
 * words, `NOT_ADOPTED_BECAUSE`.
 *
 * @privateRemarks
 * No code keeps the everyday Harmony One of this project's bench out of this door:
 * nothing here names it, and it is never written.
 */
import { createHash } from 'node:crypto';

import { capabilitiesOf } from '@freeharmony-sdk/config';
import { bytes as byteUtil } from '@freeharmony-sdk/config/internal';
import {
  identifiesAUnit,
  parseSysInfo,
  readFile,
  readVersion,
  unitIdentityFromText,
  unitIdentityText,
  type FileReadOptions,
  type Transport,
} from '@freeharmony-sdk/usb';
import {
  CONFIG_REGION_BASE,
  RailError,
  WRITABLE_CEILING,
  assertFileFamilyContainer,
} from '@freeharmony-sdk/usb/rails';
import { readFlashWindow } from '@freeharmony-sdk/usb/readwindow';

import {
  DEFAULT_CHUNK_BYTES,
  ReadError,
  readConfig,
  type ConfigReader,
  type ReadOptions,
  type RemoteProfile,
} from './read.ts';

/** What a stored record says it is, so a file of some other kind is refused by name rather than by a missing field. */
export const ADOPTION_RECORD_KIND = 'harmony adoption record';

/** The version of the record's shape, `AdoptionRecord.version`. A record of another version is refused. */
export const ADOPTION_RECORD_VERSION = 1;

/**
 * How an adoptable model's configuration is read, the architecture every remote of it states, and what of the remote
 * its backup does not hold, by kind, `leftOutOfBackup`. Stated for every model, so a model added here has to say.
 */
interface Adoptable {
  readonly read: 'region' | 'file' | 'documents';
  readonly architecture: number;
  readonly leavesOut: readonly LeftOutOfBackup['kind'][];
}

/**
 * **The models a remote can be adopted of**, by the libraries' name, with how its configuration is read and the
 * architecture every remote of it states. `region` is a configuration read out of flash, `adoptRemote`; `file` is
 * the Harmony 300 and 350's configuration file, `adoptFileBasedRemote`; `documents` is the Harmony Touch's, whose
 * documents no read hands back, so it is adopted by a sync that changes nothing and a read back of each document,
 * `adoptTouch` on `@freeharmony-sdk/remote/write`, since both are writes, and the architecture is the one its firmware
 * reports.
 * Which of them a sync writes through the record is the write's own list, `ADOPTED_WRITE_MODELS` there, and
 * `adoptionAnswer` there says it of a found remote. `leavesOut` is what the backup an adoption takes does not hold,
 * by kind, which `leftOutOfBackup` gives with its words.
 */
export const ADOPTABLE_MODELS = {
  'Harmony One': { read: 'region', architecture: 12, leavesOut: [] },
  'Harmony 600': { read: 'region', architecture: 14, leavesOut: [] },
  'Harmony 650': { read: 'region', architecture: 14, leavesOut: [] },
  'Harmony 665': { read: 'region', architecture: 14, leavesOut: [] },
  'Harmony 700': { read: 'region', architecture: 14, leavesOut: [] },
  'Harmony 300': { read: 'file', architecture: 16, leavesOut: [] },
  'Harmony 350': { read: 'file', architecture: 16, leavesOut: [] },
  'Harmony Touch': { read: 'documents', architecture: 17, leavesOut: ['pictures'] },
} as const satisfies Readonly<Record<string, Adoptable>>;

/** A model of `ADOPTABLE_MODELS`, by the libraries' name. */
type AdoptableModel = keyof typeof ADOPTABLE_MODELS;

/**
 * **Something a remote stores that the backup its adoption takes does not hold**, `leftOutOfBackup`: a short kind an
 * application tells apart by, and words naming it for the person whose remote it is, a phrase the application puts in
 * its own sentence. The one kind there is:
 *
 * * `pictures`: a Harmony Touch's stored pictures, its background, its activity pictures and its channel logos. Its
 *   six configuration documents and its favourites documents are read back into the record; a picture is handed back
 *   by no route, the store handing over its path rather than its bytes, so the record lists each picture the
 *   adoption's sync asked for by address and tag, `AdoptionRecord.pictures`, and holds none of them.
 *
 * @privateRemarks
 * The application tells the person at the adoption and asks whether that is acceptable.
 */
export interface LeftOutOfBackup {
  readonly kind: 'pictures';
  readonly message: string;
}

/** The words of each kind `LeftOutOfBackup` names, a phrase for a person. */
const LEFT_OUT_WORDS: Readonly<Record<LeftOutOfBackup['kind'], string>> = {
  pictures: 'the pictures the remote stores: its background, its activity pictures and its channel logos',
};

/**
 * **What the backup an adoption takes of a model does not hold**, by the libraries' name for the model, answered with
 * no remote opened, so an application can tell the person before it adopts: an empty list where the backup holds
 * everything the remote stores, which is every adoptable model but the Harmony Touch; for the Touch its pictures,
 * `LeftOutOfBackup`. Undefined for a model no record is taken of, `ADOPTABLE_MODELS`, since no backup of it is taken.
 */
export function leftOutOfBackup(model: string | undefined): readonly LeftOutOfBackup[] | undefined {

  const adoptable = adoptableModel(model);

  if (adoptable === undefined) return undefined;

  // Widened from the table's own tuple types, one per model, to the one list every model's is.
  const kinds: readonly LeftOutOfBackup['kind'][] = ADOPTABLE_MODELS[adoptable].leavesOut;

  return kinds.map((kind) => ({ kind, message: LEFT_OUT_WORDS[kind] }));

}

/**
 * **The models the decision names and that a read does not adopt, each in its own words**, for the person whose
 * remote it is. The Harmony Touch is adopted by a sync and not by a read, since no read hands its documents back;
 * the Harmony 885 is named as waiting, so its words say what it waits for. Every other model gets the general words,
 * `notAdoptedBecause`.
 */
const NOT_ADOPTED_BECAUSE: Readonly<Record<string, string>> = {
  'Harmony Touch': 'no read hands a Harmony Touch\'s documents back over the cable, so it is adopted by a sync '
    + 'that changes nothing and a read back of each document, adoptTouch, and not by a read',
  'Harmony 885': 'a Harmony 885 is not adopted yet: nothing builds its configuration from a document, so there is '
    + 'nothing to write it with',
};

/** The one file a Harmony 300 or 350 keeps its configuration in, and the one a record of either backs up. */
export const CONFIGURATION_FILE = '/cfg/usercfg';

/** The end marker a read of the configuration file leaves off, `PTYY`, put back so the backup is a whole container. */
export const FILE_END_MARKER = new Uint8Array([0x50, 0x54, 0x59, 0x59]);

/**
 * Bytes a record holds: where on the remote they are, the bytes as base64, and the SHA-256 of the bytes as hex,
 * which `readAdoptionRecord` checks so a record damaged in storage is refused before anything compares it with a
 * remote.
 *
 * * `region`: the configuration region read out of flash, from `address`, the configuration's base, to the
 *   writable ceiling.
 * * `file`: a configuration file, `path`, whole, its end marker included.
 * * `documents`: a Harmony Touch's configuration documents, `AdoptedDocument`, as JSON: each document's address and
 *   the tag the remote holds it under, and its body. An adoption gives each of the six a body: what the remote
 *   handed up in its sync, and every other read back off it after that sync, `adoptTouch`. A document whose read back
 *   did not finish has none, and the tags are then what says what the remote holds of it; a put back of a document
 *   without a body is not possible.
 */
export type AdoptedContent =
  | {
    readonly kind: 'region';
    readonly address: number;
    readonly base64: string;
    readonly sha256: string;
  }
  | {
    readonly kind: 'file';
    readonly path: string;
    readonly base64: string;
    readonly sha256: string;
  }
  | {
    readonly kind: 'documents';
    readonly base64: string;
    readonly sha256: string;
  };

/**
 * A Harmony Touch's configuration document as a sync saw it, which a record of kind `documents` holds: its key, one
 * of the six, its address, the tag the remote holds it under, absent where the remote asked for it with none, and
 * its body where the sync had it in hand. A favourites document, `AdoptionRecord.favourites`, is held in the same
 * shape, its key the kind the read back's rail names it by.
 */
export interface AdoptedDocument {
  readonly key: string;
  readonly uri: string;
  readonly etag?: string;
  readonly resource?: unknown;
}

/**
 * **A picture a Harmony Touch's adoption sync asked for**, which a record lists and holds no bytes of: its address,
 * and the tag the remote asked with, absent where it asked with none. The tag is what the remote holds the picture
 * under, so it tells an application which picture of an address the remote had when it was adopted.
 */
export interface AdoptedPicture {
  readonly uri: string;
  readonly etag?: string;
}

/** Where a content is, without its bytes: what `contentOf` is told to put them at. */
type ContentPlace =
  | { readonly kind: 'region'; readonly address: number }
  | { readonly kind: 'file'; readonly path: string }
  | { readonly kind: 'documents' };

/**
 * **A user's own remote, adopted**: plain data an application keeps with its user's data, as JSON, and hands to a
 * sync in place of a label of the libraries' list. Made by `adoptRemote` or `adoptFileBasedRemote`, read back from
 * storage by `readAdoptionRecord`, and returned updated by every sync through it, `SyncOutcome.record`, which is the
 * one the application keeps from then on.
 */
export interface AdoptionRecord {
  /** `ADOPTION_RECORD_KIND`, so a stored file says what it is. */
  readonly kind: typeof ADOPTION_RECORD_KIND;
  /** `ADOPTION_RECORD_VERSION`. */
  readonly version: typeof ADOPTION_RECORD_VERSION;
  /** The model by the libraries' name, one of `ADOPTABLE_MODELS`: "Harmony One". */
  readonly model: string;
  /** The skin the remote reported, which says which printing of the model it is and is held to the model. */
  readonly skin: number;
  /** The architecture the remote reported, the model's. */
  readonly architecture: number;
  /** The firmware build the remote reported when it was adopted, as it reports it: "3.4". */
  readonly firmware: string;
  /**
   * Which unit it is: the part of its identity that tells units apart, as 64 hex characters, the form
   * `unitIdentityText` gives and `unitIdentityFromText` reads. The identity block's two GUIDs on every model adopted.
   */
  readonly unit: string;
  /**
   * What the remote held when it was adopted, read twice and identical. A backup is the adoption's alone, taken again by
   * adopting the remote again, and `holdsWhatItsRecordSays` tells whether that is worth doing; the one sync that
   * replaces it is one into flash asked to force a remote that differs, `SyncRequest.force`, which reads it as an
   * adoption does.
   */
  readonly backup: AdoptedContent;
  /**
   * What the last sync through this record left on the remote, where a sync has written one and it differs from the
   * backup; absent, the remote holds the backup. A sync stops at a remote that holds anything else, unless asked to
   * write it all the same, `SyncRequest.whenTheRemoteDiffers`.
   */
  readonly written?: AdoptedContent;
  /**
   * **The moment the build of a write that has begun and is not whole was made at**, as `BuildSources.builtAt` takes
   * one: stated by a sync just before a committed write into flash opens anything, and gone once a write through the
   * record is whole. While it is here, a sync through the record builds at this moment in place of the one it is
   * given, so the same document builds to the bytes the stopped write was sending and the blocks it left part written
   * are recognised as its own. So a write that stopped is run again from the document and the record alone.
   * Stated for a configuration written into flash only: a Harmony 300 or 350's file is written whole again whatever
   * it holds, and a Harmony Touch's documents take nothing from the moment.
   */
  readonly builtAt?: string;
  /**
   * **A Harmony Touch's read back that stopped after its put**, still queued on the remote: the document, by its key
   * and address. The put stays queued, across a restart too, until a request list hands it over and an answer clears
   * it, and a sync's hand over would hand it up as a change made on the remote; so a sync through the record refuses
   * while this is here, and the adoption is taken up instead, `adoptTouch` with `takeUp`, which reads that document
   * back with the put already queued and every other the record holds no body of, and returns the record without it.
   */
  readonly readBackQueued?: { readonly key: string; readonly uri: string };
  /**
   * **A Harmony Touch's favourites documents, as its adoption read them back**: the user's, each device's and each
   * line up the adoption's own sync asked for, content of kind `documents` holding an `AdoptedDocument` each: the
   * kind the read back's rail names it by (`user favourites`, `device favourites`, `line up`), the address the remote
   * asked by, the tag the read back gave its index entry and the body handed over. Empty where the remote asked for
   * none, which a set with no favourites activity makes it do. A document whose read back did not finish has no body,
   * as for the six.
   *
   * **Beside the backup rather than in it**, so the six stay what a sync through the record compares and returns, and
   * every reader of the backup reads what it did. Never changed by a sync: a sync through the record
   * answers each favourites document 304 and the remote keeps its own, unless its caller asks for these to be put back,
   * `AdoptedDocumentKeeper.restoreFavourites`. Only a Touch's record states it.
   */
  readonly favourites?: AdoptedContent;
  /**
   * **A Harmony Touch's stored pictures, listed and not held**: each picture the adoption's own sync asked for, its
   * background, an activity's picture or a channel logo, by address and the tag it asked with, `AdoptedPicture`, in the
   * order asked and each once; empty where it asked for none. **No bytes**: no route hands a picture back, so the backup
   * leaves the pictures out, `leftOutOfBackup`, and this list is what says which the remote held, for an application to
   * show what is not kept. Absent, the record does not say. Never changed by a sync. Only a Touch's
   * record states it.
   */
  readonly pictures?: readonly AdoptedPicture[];
}

/**
 * Why a remote is not adopted, or not written through its record; the same words for a refusal and for
 * `adoptionAnswer`'s answer, so an application tells its user one reason whichever way it asked.
 *
 * * `model-not-built`: the libraries take no record of this model yet, `ADOPTABLE_MODELS`.
 * * `sync-not-built`: a record is taken of it, and no sync writes it through the record yet.
 * * `build-not-read`: the remote runs a firmware build whose write end nobody has read, so it is adopted and not
 *   written.
 * * `identity-not-readable`: its identity carries no per unit value, so nothing can tell it from another of its
 *   model.
 * * `reads-differ`: the two reads of its configuration, or of its identity, were not identical, so neither is a
 *   backup.
 * * `not-the-model`: the remote states an architecture or a skin that is not the model's.
 * * `adopted-by-a-sync`: a Harmony Touch, which a read does not adopt, since no read hands its documents back;
 *   `adoptTouch` adopts it by a sync that changes nothing and a read back of each document.
 * * `record-damaged`: a stored record is not one this reads: another kind or version, a missing field, or bytes
 *   that do not match their digest.
 */
export type AdoptionReason =
  | 'model-not-built'
  | 'sync-not-built'
  | 'build-not-read'
  | 'identity-not-readable'
  | 'reads-differ'
  | 'not-the-model'
  | 'adopted-by-a-sync'
  | 'record-damaged';

/** A refusal to adopt a remote or to read a stored record, with its reason as data. */
export class AdoptionError extends Error {

  readonly reason: AdoptionReason;

  constructor(reason: AdoptionReason, message: string) {
    super(message);
    this.reason = reason;
  }

}

/**
 * What adoption needs of a remote whose configuration is read out of flash: what a read takes, and the identity
 * block. `HarmonyRemote` is one, and so is the reader a pretend remote gives, `pretendReader`.
 */
export interface AdoptionReader extends ConfigReader {
  readUnitIdentity(): Promise<Uint8Array>;
}

/** The SHA-256 of some bytes, as lower case hex. */
function digest(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/** Bytes as a record holds them, at the place another content of the same record names. */
function contentOf(place: ContentPlace, bytes: Uint8Array): AdoptedContent {

  const base64 = Buffer.from(bytes).toString('base64');
  const sha256 = digest(bytes);

  if (place.kind === 'region') {
    return {
      kind: 'region',
      address: place.address,
      base64,
      sha256,
    };
  }

  if (place.kind === 'documents') return { kind: 'documents', base64, sha256 };

  return {
    kind: 'file',
    path: place.path,
    base64,
    sha256,
  };

}

/** Whether a text is base64 as a record writes it: whole groups of four, padded at the end only. */
function isBase64(text: unknown): text is string {
  return typeof text === 'string' && text.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(text);
}

/**
 * The bytes a record holds, checked against their digest; `AdoptionError` with `record-damaged` where they are not
 * base64 or do not match it.
 */
export function bytesOfContent(content: AdoptedContent): Uint8Array {

  // Node's decoder skips what is not base64 rather than refusing it, so the alphabet is checked first.
  if (!isBase64(content.base64)) {
    throw new AdoptionError('record-damaged', 'the record\'s bytes are not base64');
  }

  const bytes = new Uint8Array(Buffer.from(content.base64, 'base64'));

  if (digest(bytes) !== content.sha256) {

    const message = 'the record\'s bytes do not match their digest, so they were changed or cut short in storage';

    throw new AdoptionError('record-damaged', message);
  }

  return bytes;

}

/** A Touch's documents as the bytes a record of kind `documents` holds: their JSON, in the order of their keys. */
function documentBytes(documents: readonly AdoptedDocument[]): Uint8Array {

  const ordered = [...documents].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));

  return new TextEncoder().encode(JSON.stringify(ordered));

}

/** A Touch's documents as a record holds them, `AdoptedContent` of kind `documents`. */
export function documentsContent(documents: readonly AdoptedDocument[]): AdoptedContent {
  return contentOf({ kind: 'documents' }, documentBytes(documents));
}

/** Whether a value read back is a document as `AdoptedDocument` states one. */
function isAdoptedDocument(value: unknown): value is AdoptedDocument {

  if (typeof value !== 'object' || value === null) return false;

  // Asked field by field below; a value from JSON is anything until then.
  const document = value as Record<string, unknown>;
  const etag = document['etag'];

  return typeof document['key'] === 'string'
    && typeof document['uri'] === 'string'
    && (etag === undefined || typeof etag === 'string');

}

/**
 * The documents a content of kind `documents` holds, checked against its digest and read back;
 * `AdoptionError` with `record-damaged` where they are not documents.
 */
export function documentsOf(content: AdoptedContent): readonly AdoptedDocument[] {

  if (content.kind !== 'documents') throw damaged('holds no documents where a Harmony Touch\'s are expected');

  let parsed: unknown;

  try {
    parsed = JSON.parse(new TextDecoder().decode(bytesOfContent(content)));
  } catch (error) {
    if (error instanceof AdoptionError) throw error;
    throw damaged('holds documents that are not JSON');
  }

  if (!Array.isArray(parsed) || !parsed.every(isAdoptedDocument)) {
    throw damaged('holds documents that are not each a key, an address and a tag');
  }

  return parsed;

}

/** The record after a sync left a Touch holding `documents`, as `recordAfterWrite` states it. */
export function recordAfterDocuments(record: AdoptionRecord, documents: readonly AdoptedDocument[]): AdoptionRecord {
  return recordAfterWrite(record, documentBytes(documents));
}

/**
 * **A Harmony Touch's record after a sync asked to force a remote that differs from it**, `SyncRequest.force`: where
 * any document the sync down found, `TouchSyncOutcome.found`, is under another tag than the record says the remote
 * holds it, or is one the record does not hold, the backup becomes what the remote held when the sync down began, each
 * such document by the tag it was found under and with the body the run read, where it read one, and every other
 * document as the record held it; nothing written beside it, since the remote held the backup then. Where nothing
 * differs, the record as it was.
 */
export function recordWithFoundDocuments(record: AdoptionRecord, found: readonly AdoptedDocument[]): AdoptionRecord {

  const before = documentsOf(heldBy(record));
  const known = new Map(before.map((d) => [d.key, d]));
  const differs = found.filter((d) => known.get(d.key)?.etag !== d.etag || !known.has(d.key));

  if (differs.length === 0) return record;

  const fresh = new Map(differs.map((d) => [d.key, d]));
  const documents = [
    ...before.map((d) => fresh.get(d.key) ?? d),
    ...differs.filter((d) => !known.has(d.key)),
  ];
  const { written: _, builtAt: __, ...rest } = record;

  return { ...rest, backup: documentsContent(documents) };

}

/**
 * A Harmony Touch's favourites documents as its record holds them, `AdoptionRecord.favourites`: undefined for a record
 * that states none, which no adoption of a Touch leaves, and an empty list where the remote asked for none.
 */
export function favouritesOf(record: AdoptionRecord): readonly AdoptedDocument[] | undefined {
  return record.favourites === undefined ? undefined : documentsOf(record.favourites);
}

/** What a record says its remote holds now: what the last sync wrote, or the backup. */
export function heldBy(record: AdoptionRecord): AdoptedContent {
  return record.written ?? record.backup;
}

/**
 * The record after a write that left `bytes` on the remote: the same record with `written` stating them, or without
 * it where they are the backup again. The backup is the record's own, and nothing but an adoption's read makes one,
 * a forced sync's included, `SyncRequest.force`.
 */
export function recordAfterWrite(record: AdoptionRecord, bytes: Uint8Array): AdoptionRecord {

  // Whole on the remote, so the moment of the build that put it there has nothing left to finish.
  const { written: _, builtAt: __, ...rest } = record;
  const backup = bytesOfContent(record.backup);

  if (byteUtil.sameBytes(backup, bytes)) return rest;

  return {
    ...rest,
    written: contentOf(record.backup, bytes),
  };

}

/**
 * **A record of a remote written with no record of it**, `UnrecordedKeeper.record`: the model, skin, architecture and
 * firmware the remote stated and the unit its identity block names, as an adoption states them, and as the backup what
 * the remote holds once the write is whole, `bytes`, the whole region a write may reach. So the remote holds the
 * backup, and the next sync through the record compares it with that.
 *
 * **Not an adoption's backup**: what the remote held before the write is not in it, and the region was read once and
 * not twice. Refused with `AdoptionError` where the values would not read back as a record, `readAdoptionRecord`, so
 * a record handed back is one a sync takes.
 */
export function recordOfUnrecordedWrite(
  read: {
    readonly model: string;
    readonly skin: number;
    readonly architecture: number;
    readonly firmware: string;
    readonly identity: Uint8Array;
  },
  bytes: Uint8Array,
): AdoptionRecord {

  const model = adoptableModel(read.model);

  if (model === undefined || ADOPTABLE_MODELS[model].read !== 'region') {
    throw new AdoptionError('model-not-built', modelNotAdoptedBecause(read.model));
  }

  const record = {
    kind: ADOPTION_RECORD_KIND,
    version: ADOPTION_RECORD_VERSION,
    model,
    skin: read.skin,
    architecture: read.architecture,
    firmware: read.firmware,
    unit: unitOf(read.identity),
    backup: contentOf({ kind: 'region', address: CONFIG_REGION_BASE[read.architecture]! }, bytes),
  };

  // Every check a stored record gets, the whole region and the skin of the model among them.
  return readAdoptionRecord(record);

}

/**
 * **The skins of a model a record is taken of whose abilities the codec states none of**, because nothing builds for
 * that printing: the Harmony 300's US printing, skin 78. It is also the skin every Harmony 300 enumerates with,
 * whatever its printing, its identity file stating its own, `reference/remotes/harmony-300/usb.md`; so a Harmony 300
 * found on the cable is named as one before it is opened, and a US printing is adopted as one, its sync then refused by
 * the skin of the document, which no build gives 78. `adoptionAnswer` says the same beforehand: a remote of such a skin
 * is adopted and not written, `printingNothingBuilds`.
 */
const SKINS_NOTHING_BUILDS: Readonly<Record<number, string>> = { 78: 'Harmony 300' };

/**
 * Whether a skin is a printing of an adoptable model that nothing builds a configuration for, `SKINS_NOTHING_BUILDS`:
 * the Harmony 300's US printing, 78.
 */
export function printingNothingBuilds(skin: number): boolean {
  return Object.hasOwn(SKINS_NOTHING_BUILDS, skin);
}

/**
 * The name the libraries give the model of a skin, by the models whose abilities they state, `capabilitiesOf`:
 * which gives a European printing its model's name, "Harmony One" for skin 59 as for 54; and for a printing nothing
 * builds for, `SKINS_NOTHING_BUILDS`. Undefined for a skin of no such model, which is no model a record is taken of.
 */
export function modelNameOfSkin(skin: number): string | undefined {
  return capabilitiesOf(skin)?.name ?? (Object.hasOwn(SKINS_NOTHING_BUILDS, skin) ? SKINS_NOTHING_BUILDS[skin] : undefined);
}

/** The model of `ADOPTABLE_MODELS` a name is, or undefined. */
function adoptableModel(name: string | undefined): AdoptableModel | undefined {
  // The cast names what `hasOwn` establishes, which the compiler does not carry over to the string.
  return name !== undefined && Object.hasOwn(ADOPTABLE_MODELS, name) ? name as AdoptableModel : undefined;
}

/** The model of `ADOPTABLE_MODELS` a skin names, by the libraries' name for it, or undefined. */
export function adoptableModelOf(skin: number): AdoptableModel | undefined {
  return adoptableModel(modelNameOfSkin(skin));
}

/**
 * The refusal of a remote a read does not adopt, by the skin it reports: a Harmony Touch's own, which a sync adopts,
 * and `model-not-built` for every other.
 */
function notAdoptedByARead(skin: number | undefined): AdoptionError {

  const model = skin === undefined ? undefined : adoptableModelOf(skin);
  const bySync = model !== undefined && ADOPTABLE_MODELS[model].read === 'documents';

  return new AdoptionError(bySync ? 'adopted-by-a-sync' : 'model-not-built', notAdoptedBecause(skin));

}

/**
 * Why a remote of a model is not adopted, by the libraries' name for it, in a sentence for the person whose remote
 * it is: the model's own words where the decision names it, `NOT_ADOPTED_BECAUSE`, and the general ones otherwise.
 * `which` names a remote of no known model.
 */
export function modelNotAdoptedBecause(model: string | undefined, which = 'a remote of no known model'): string {

  const own = model === undefined ? undefined : NOT_ADOPTED_BECAUSE[model];

  if (own !== undefined) return own;

  const named = model === undefined ? which : `a ${model}`;
  const adoptable = Object.keys(ADOPTABLE_MODELS).join(', ');

  return `${named} is not a model the libraries adopt yet: those are ${adoptable}`;

}

/** Why a remote is not adopted, by the skin it reports: `modelNotAdoptedBecause` of the model the skin names. */
export function notAdoptedBecause(skin: number | undefined): string {

  if (skin === undefined) return modelNotAdoptedBecause(undefined, 'a remote that reports no skin');

  return modelNotAdoptedBecause(modelNameOfSkin(skin), `a remote of skin ${skin}`);

}

/** The identity's discriminator as a record holds it, or the refusal of one that tells no unit apart. */
function unitOf(identity: Uint8Array): string {

  if (!identifiesAUnit(identity)) {

    const message = 'the remote\'s identity carries no per unit value, its GUID fields being uniform filler, so '
      + 'nothing could tell it from another remote of its model, and it is not adopted';

    throw new AdoptionError('identity-not-readable', message);
  }

  return unitIdentityText(identity);

}

/** The refusal of two reads that differ, which is worth reading again. */
function readsDiffer(): AdoptionError {

  const message = 'the two reads of the remote\'s configuration differ, so neither is a backup to write it '
    + 'against; it is not adopted. Reading it again is worth trying';

  return new AdoptionError('reads-differ', message);

}

/**
 * Read `length` bytes of flash from `from` in windows a read asks for, each asked for again on a failure as a read
 * is, `readFlashWindow`.
 */
export async function readSpan(
  reader: ConfigReader,
  from: number,
  length: number,
  options: ReadOptions,
): Promise<Uint8Array> {

  const chunk = options.chunkBytes ?? DEFAULT_CHUNK_BYTES;
  const out = new Uint8Array(length);

  for (let at = 0; at < length; at += chunk) {

    const count = Math.min(chunk, length - at);

    const got = await readFlashWindow(
      reader,
      from + at,
      count,
      options.onRetry,
    );

    if (got.bytes.length !== count) {
      throw new ReadError(`read ${got.bytes.length} of ${count} bytes at 0x${(from + at).toString(16)}`);
    }

    out.set(got.bytes, at);
  }

  return out;

}

/**
 * **Adopt a remote whose configuration is read out of flash**: the Harmony One, 600, 650 or 700. Takes what a read
 * takes, the reader and the profile of its model, plus the identity block, `AdoptionReader`, and returns the record.
 *
 * In order: the configuration read whole and checked, `readConfig`, and the rest of the region a write may reach
 * read after it; the remote's model and architecture judged by the version block that read began with; the identity
 * block read and refused unless it tells the unit apart; then the configuration and the rest read a second time, the
 * identity read again, and refused unless both reads, both version blocks and both identities are identical. The
 * options are a read's, told for each read in turn. **Reads only.** A remote that holds no configuration, or one
 * whose read fails its own checks, is the read's `ReadError`, as it is for a read.
 *
 * Refuses with `AdoptionError`: a profile or a skin of a model not in `ADOPTABLE_MODELS` (`model-not-built`, from
 * the profile before anything is read); a skin whose model's architecture differs from what the remote states
 * (`not-the-model`); an identity of filler (`identity-not-readable`); and two reads or two identities that differ
 * (`reads-differ`).
 *
 * **Not refused here: a firmware build whose write end was not read.** A backup of such a remote is as good as any,
 * and the record says which build it ran; the sync refuses to write it, and `adoptionAnswer` says so up front.
 */
export async function adoptRemote(
  reader: AdoptionReader,
  profile: RemoteProfile,
  options: ReadOptions = {},
): Promise<AdoptionRecord> {

  const architecture = profile.architecture;

  const adoptable = Object
    .values(ADOPTABLE_MODELS)
    .some((model) => model.read === 'region' && model.architecture === architecture);

  if (!adoptable) throw new AdoptionError('model-not-built', modelNotAdoptedBecause(profile.model));

  const base = CONFIG_REGION_BASE[architecture]!;
  const length = WRITABLE_CEILING[architecture]! - base;

  /** One whole read: the configuration through `readConfig`, then the rest of the region a write may reach. */
  const readOnce = async (): Promise<{ readonly versionBlock: Uint8Array; readonly region: Uint8Array }> => {

    const read = await readConfig(reader, profile, options);
    const held = read.bytes.length;

    if (held > length) {
      throw new ReadError(`a configuration of ${held} bytes reaches past the region a write may reach`);
    }

    const rest = await readSpan(
      reader,
      base + held,
      length - held,
      options,
    );

    const region = new Uint8Array(length);
    region.set(read.bytes, 0);
    region.set(rest, held);

    return { versionBlock: read.versionBlock, region };

  };

  const first = await readOnce();

  // The model, by the skin the remote reports, and held to the architecture it states.
  const version = readVersion(first.versionBlock);
  const model = adoptableModelOf(version.skin);

  if (model === undefined || ADOPTABLE_MODELS[model].read !== 'region') throw notAdoptedByARead(version.skin);

  if (version.architecture !== ADOPTABLE_MODELS[model].architecture || version.architecture !== architecture) {

    const message = `the remote reports skin ${version.skin}, a ${model}, and architecture `
      + `${version.architecture}, which is not a ${model}'s; it is not adopted`;

    throw new AdoptionError('not-the-model', message);
  }

  const unit = unitOf(await reader.readUnitIdentity());

  // The second read, whole, and the two compared: a read that inserted or lost bytes passes its own checks only by
  // chance twice in the same way, which is why the decision asks for two.
  const second = await readOnce();

  // And the identity again after it, so the record's unit and its backup are known to come off one remote: one
  // swapped for another of its model between the reads would otherwise give a backup of one unit under the other's
  // identity.
  const again = unitOf(await reader.readUnitIdentity());

  if (again !== unit) {

    const message = 'the remote\'s identity changed between the two reads, so the backup is not known to be the '
      + 'unit\'s; it is not adopted';

    throw new AdoptionError('reads-differ', message);
  }

  const sameVersion = byteUtil.sameBytes(first.versionBlock, second.versionBlock);
  const sameRegion = byteUtil.sameBytes(first.region, second.region);

  if (!sameVersion || !sameRegion) throw readsDiffer();

  return {
    kind: ADOPTION_RECORD_KIND,
    version: ADOPTION_RECORD_VERSION,
    model,
    skin: version.skin,
    architecture,
    firmware: version.firmware,
    unit,
    backup: contentOf({ kind: 'region', address: base }, first.region),
  };

}

/**
 * **Adopt a remote of the file based family**: a Harmony 300 or 350, through the transport `openFileBasedRemote`
 * gives. Reads the identity file, `/sys/guid`, which holds the same identity block the other remotes keep in memory,
 * and the configuration file twice; returns the record, its backup the file whole with its end marker put back.
 * **Reads only**, every path on the file protocol's list of paths that may be opened.
 *
 * Refuses with `AdoptionError`: a remote that states another architecture or a skin of neither model
 * (`model-not-built`), the Harmony Touch among them, which no read adopts, `adoptTouch`; an identity of
 * filler (`identity-not-readable`); two reads that differ (`reads-differ`). A configuration file that is empty or is
 * not a whole configuration once its end marker is put back is a `ReadError`.
 *
 * **In place of the transport it takes the read a pretend Harmony 300 or 350 gives**, `pretendFileReader`, so an
 * application's adoption runs with nothing attached and its record is the one a sync through the pretend remote takes,
 * `AdoptedPretendRemote`. The read is a function and a transport is not, which is how the two are told apart; either
 * way the same three files are read by the same steps, so nothing about a remote on the cable changes.
 */
export async function adoptFileBasedRemote(
  transport: Transport | ((path: string) => Promise<Uint8Array>),
): Promise<AdoptionRecord> {

  if (typeof transport === 'function') return adoptFiles(transport);

  return adoptFiles((path) => readFile(transport, path));

}

/**
 * `adoptFileBasedRemote` over any way of reading a file off the remote by its path, so the adoption's own steps are
 * tried with a stand in for the transport; the remote's three files, the identity file, `/sys/guid` and the
 * configuration, are read through `read` and nothing else.
 */
export async function adoptFiles(read: (path: string) => Promise<Uint8Array>): Promise<AdoptionRecord> {

  const { model, skin, architecture, firmware } = await readFileModel(read);

  const unit = unitOf(await read('/sys/guid'));

  const first = await readConfigurationFile(read);
  const second = await readConfigurationFile(read);

  if (!byteUtil.sameBytes(first, second)) throw readsDiffer();

  return {
    kind: ADOPTION_RECORD_KIND,
    version: ADOPTION_RECORD_VERSION,
    model,
    skin,
    architecture,
    firmware,
    unit,
    backup: contentOf({ kind: 'file', path: CONFIGURATION_FILE }, first),
  };

}

/** Which Harmony 300 or 350 a remote of the file based family says it is, `readFileModel`. */
export interface FileModel {
  readonly model: 'Harmony 300' | 'Harmony 350';
  readonly skin: number;
  readonly architecture: number;
  /** The firmware build the identity file states, empty where it states none. */
  readonly firmware: string;
}

/**
 * **Which model a remote of the file based family is**, from its identity file, `/sys/sysinfo`, read through `read`:
 * the model by the skin, held to the file family and to the architecture the remote states, before anything else is
 * read. The Harmony Touch, the Elite and the hubs report a skin of no model read as a file, and are refused with
 * `AdoptionError`, `model-not-built`, in the words that say why.
 */
export async function readFileModel(read: (path: string) => Promise<Uint8Array>): Promise<FileModel> {

  const sysinfo = parseSysInfo(Buffer.from(await read('/sys/sysinfo')).toString('ascii'));
  const field = (name: string): number => Number.parseInt(sysinfo.get(name) ?? '', 16);
  const architecture = field('arch');
  const stated = field('skin');
  const skin = Number.isNaN(stated) ? undefined : stated;

  const model = skin === undefined ? undefined : adoptableModelOf(skin);
  const family = model === undefined ? undefined : ADOPTABLE_MODELS[model];

  if (model === undefined || family?.read !== 'file' || architecture !== family.architecture) {
    throw notAdoptedByARead(skin);
  }

  // Narrowed by the refusal above, which a `skin` of undefined and a model of another family cannot pass.
  return {
    model: model as FileModel['model'],
    skin: skin!,
    architecture,
    firmware: sysinfo.get('fw_ver') ?? '',
  };

}

/**
 * **One read of a Harmony 300 or 350's configuration file**, through `read`: its end marker, which a read of the file
 * leaves off, put back, and the whole held to the family's container rail, so what comes back is a whole container.
 * A file that is empty, or is not a whole configuration with its marker back, is a `ReadError`. `options` are the
 * file's read's, its progress among them, handed to `read` as they are.
 */
export async function readConfigurationFile(
  read: (path: string, options?: FileReadOptions) => Promise<Uint8Array>,
  options: FileReadOptions = {},
): Promise<Uint8Array> {

  const asRead = await read(CONFIGURATION_FILE, options);

  if (asRead.length === 0) {
    throw new ReadError(`${CONFIGURATION_FILE} is empty: the remote holds no configuration`);
  }

  const whole = byteUtil.concatBytes([asRead, FILE_END_MARKER]);

  try {
    assertFileFamilyContainer(whole);
  } catch (error) {
    if (!(error instanceof RailError)) throw error;
    throw new ReadError(`${CONFIGURATION_FILE} is not a whole configuration: ${error.message}`);
  }

  return whole;

}

/** A refusal of a stored record, `record-damaged`, in words that say which part. */
function damaged(what: string): AdoptionError {
  return new AdoptionError('record-damaged', `the stored adoption record ${what}`);
}

/** One content of a stored record, checked against the record's model: its kind, where it is, and its bytes. */
function storedContent(
  value: unknown,
  model: AdoptableModel,
  what: string,
): AdoptedContent {

  if (typeof value !== 'object' || value === null) throw damaged(`has no ${what}`);

  // A stored value is anything JSON gave; each field is asked for below before it is used.
  const content = value as Record<string, unknown>;
  const { base64, sha256 } = content;

  if (typeof base64 !== 'string' || typeof sha256 !== 'string') throw damaged(`has no bytes in its ${what}`);

  const { read, architecture } = ADOPTABLE_MODELS[model];

  if (read === 'documents') {

    if (content['kind'] !== 'documents') throw damaged(`'s ${what} is not a ${model}'s documents`);

    const checked = { kind: 'documents', base64, sha256 } as const;

    documentsOf(checked);

    return checked;
  }

  if (read === 'region') {

    const address = CONFIG_REGION_BASE[architecture]!;

    if (content['kind'] !== 'region' || content['address'] !== address) {
      throw damaged(`'s ${what} is not the ${model}'s configuration region`);
    }

    const checked = {
      kind: 'region',
      address,
      base64,
      sha256,
    } as const;

    // The whole region a write may reach, as `adoptRemote` reads it: a copy of less would let a write erase a block
    // nothing holds a copy of.
    if (bytesOfContent(checked).length !== WRITABLE_CEILING[architecture]! - address) {
      throw damaged(`'s ${what} is not the whole region a write may reach`);
    }

    return checked;
  }

  if (content['kind'] !== 'file' || content['path'] !== CONFIGURATION_FILE) {
    throw damaged(`'s ${what} is not the ${model}'s configuration file`);
  }

  const checked = {
    kind: 'file',
    path: CONFIGURATION_FILE,
    base64,
    sha256,
  } as const;

  bytesOfContent(checked);

  return checked;

}

/**
 * **A stored record, read back**: the value `JSON.parse` gave, checked field by field and returned as a record, or
 * `AdoptionError` with `record-damaged` naming what is wrong. Every byte it holds is checked against its digest and
 * the identity against `identifiesAUnit`, so a record that would compare a remote with damaged bytes, or match
 * every unit of its model, is refused before a sync opens anything. A sync through a record asks this itself.
 */
export function readAdoptionRecord(value: unknown): AdoptionRecord {

  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw damaged('is not an object');

  // A stored value is anything JSON gave; each field is asked for below before it is used.
  const stored = value as Record<string, unknown>;

  if (stored['kind'] !== ADOPTION_RECORD_KIND) {
    throw damaged(`is not one: its kind is ${JSON.stringify(stored['kind'])}`);
  }

  if (stored['version'] !== ADOPTION_RECORD_VERSION) {
    throw damaged(`is of version ${JSON.stringify(stored['version'])}, and this reads ${ADOPTION_RECORD_VERSION}`);
  }

  const {
    model,
    skin,
    architecture,
    firmware,
    unit,
  } = stored;

  const adoptable = adoptableModel(typeof model === 'string' ? model : undefined);

  if (adoptable === undefined) throw damaged(`names a model that is not adopted, ${JSON.stringify(model)}`);

  if (typeof skin !== 'number' || adoptableModelOf(skin) !== adoptable) {
    throw damaged(`gives a skin that is not a ${adoptable}'s`);
  }

  const stated = ADOPTABLE_MODELS[adoptable].architecture;

  if (architecture !== stated) throw damaged(`gives an architecture that is not a ${adoptable}'s`);
  if (typeof firmware !== 'string' || firmware === '') throw damaged('names no firmware build');

  let identity: Uint8Array;

  try {
    identity = unitIdentityFromText(typeof unit === 'string' ? unit : '');
  } catch {
    throw damaged('holds no unit identity');
  }

  if (!identifiesAUnit(identity)) throw damaged('holds a unit identity that tells no unit apart');

  const backup = storedContent(stored['backup'], adoptable, 'backup');

  const written = stored['written'] === undefined
    ? undefined
    : storedContent(stored['written'], adoptable, 'last write');

  if (written?.kind === 'region' && bytesOfContent(written).length !== bytesOfContent(backup).length) {
    throw damaged('holds a last write that does not cover the region its backup does');
  }

  const builtAt = stored['builtAt'];

  if (builtAt !== undefined && (typeof builtAt !== 'string' || builtAt === '')) {
    throw damaged('states the moment of an unfinished build that is no text');
  }

  const favourites = stored['favourites'] === undefined
    ? undefined
    : storedContent(stored['favourites'], adoptable, 'favourites');

  if (favourites !== undefined && ADOPTABLE_MODELS[adoptable].read !== 'documents') {
    throw damaged('states favourites documents, which only a Harmony Touch\'s record has');
  }

  const readBackQueued = queuedReadBackOf(stored['readBackQueued'], backup, favourites);
  const pictures = picturesOf(stored['pictures'], adoptable);

  return {
    kind: ADOPTION_RECORD_KIND,
    version: ADOPTION_RECORD_VERSION,
    model: adoptable,
    skin,
    architecture: stated,
    firmware,
    unit: unitIdentityText(identity),
    backup,
    ...(written === undefined ? {} : { written }),
    ...(builtAt === undefined ? {} : { builtAt }),
    ...(readBackQueued === undefined ? {} : { readBackQueued }),
    ...(favourites === undefined ? {} : { favourites }),
    ...(pictures === undefined ? {} : { pictures }),
  };

}

/** Whether a value read back is a picture as `AdoptedPicture` lists one: an address, and a tag where there is one. */
function isAdoptedPicture(value: unknown): value is AdoptedPicture {

  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;

  // Asked field by field below; a value from JSON is anything until then.
  const picture = value as Record<string, unknown>;
  const etag = picture['etag'];

  return typeof picture['uri'] === 'string' && (etag === undefined || typeof etag === 'string');

}

/**
 * A stored record's list of pictures, checked: absent, which reads as not listed, or a list of addresses each with the
 * tag it was asked with, on a Harmony Touch's record only. Each is given back with those two fields alone.
 */
function picturesOf(value: unknown, model: AdoptableModel): readonly AdoptedPicture[] | undefined {

  if (value === undefined) return undefined;

  if (ADOPTABLE_MODELS[model].read !== 'documents') {
    throw damaged('lists pictures, which only a Harmony Touch\'s record has');
  }

  if (!Array.isArray(value) || !value.every(isAdoptedPicture)) {
    throw damaged('lists pictures that are not each an address and a tag');
  }

  return value.map((p) => ({ uri: p.uri, ...(p.etag === undefined ? {} : { etag: p.etag }) }));

}

/**
 * A stored record's queued read back, checked: absent, or a key and an address that are one of the documents the
 * record's backup holds, or one of its favourites documents, so a take up reads back a document the record names.
 */
function queuedReadBackOf(
  value: unknown,
  backup: AdoptedContent,
  favourites: AdoptedContent | undefined,
): AdoptionRecord['readBackQueued'] {

  if (value === undefined) return undefined;

  if (backup.kind !== 'documents') throw damaged('states a queued read back, which only a Harmony Touch\'s record has');

  // A stored value is anything JSON gave; each field is asked for below.
  const queued = value as Record<string, unknown>;
  const key = queued['key'];
  const uri = queued['uri'];
  const documents = [...documentsOf(backup), ...(favourites === undefined ? [] : documentsOf(favourites))];
  const named = documents.some((d) => d.key === key && d.uri === uri);

  if (typeof key !== 'string' || typeof uri !== 'string' || !named) {
    throw damaged('states a queued read back of a document the record does not hold');
  }

  return { key, uri };

}
