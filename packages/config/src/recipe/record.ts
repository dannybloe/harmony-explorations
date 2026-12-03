/**
 * **What our record says of a document, and a document held against a record**, decision 52. A configuration of ours
 * carries a record of the document it was built from, `container/ourrecord.ts`: the document's id and a checksum of it,
 * and per device and activity what a takeover needs to start from. The document stays with the application; this is how
 * the application finds it again, `matchRecord`, and what the build writes into the record, `recordContentOf`.
 *
 * **The checksum is of the document as the application holds it**, SHA-256 over its canonical JSON, `canonicalJson`:
 * the same document gives the same checksum whatever order its members were written in and after a save to a file and a
 * read again. It is no rail and names no unit, decision 47: it says whether a document is the one a configuration was
 * built from, and nothing about the remote. **One thing of the document is left out of it**: the note on each device of
 * the library entry it was copied from, `RecipeDevice.copiedFrom`, which no build reads and which changes when a device
 * is put on the shelf, its entry renamed or the same content taken under another note, none of which changes what a
 * remote does. Everything else of the document is in it.
 *
 * Loads anywhere and asks the host for nothing: the digest is the codec's own, `sha256Hex`.
 *
 * @privateRemarks
 * Decision 52; R3.
 */
import { canonicalJson, type OurRecord, type OurRecordContent } from '../container/ourrecord.ts';
import { sha256Hex } from '../support/bytes.ts';
import { catalogueEntryOf, CODE_FROM_A_CONFIGURATION, type Recipe } from './recipe.ts';
import { CODE_LEARNED } from './learning.ts';

/**
 * **The checksum our record states for `document`**: the SHA-256 of its canonical JSON with each device's library note
 * left out, `withoutLibraryNotes`, as 64 hex digits. The one place a document is held against what a remote was built
 * from: the build writes it into our record and `matchRecord` compares with it, so a sync that compares what it built
 * with what the remote holds compares it too. Refuses, with `OurRecordError`, a value JSON cannot write.
 *
 * @privateRemarks
 * Decision 52; decision 58.
 */
export function documentChecksum(document: unknown): string {
  return sha256Hex(new TextEncoder().encode(canonicalJson(withoutLibraryNotes(document))));
}

/**
 * **A document with the note of the library entry each device was copied from left out**, `RecipeDevice.copiedFrom`,
 * and every other member as given; anything that is not a document with a list of devices as given, for
 * `canonicalJson` to judge.
 */
function withoutLibraryNotes(document: unknown): unknown {

  if (typeof document !== 'object' || document === null || Array.isArray(document)) return document;

  const devices = (document as Record<string, unknown>)['devices'];

  if (!Array.isArray(devices)) return document;

  return {
    ...document,
    devices: devices.map((device: unknown) => {
      if (typeof device !== 'object' || device === null || Array.isArray(device) || !('copiedFrom' in device)) return device;
      const { copiedFrom: _copiedFrom, ...rest } = device as Record<string, unknown>;
      return rest;
    }),
  };

}

/**
 * **What our record says of `document`**: its id, the checksum of `held`, the document as the application handed it to
 * the build, and its devices and activities in its order. `document` is `held` read, `readRecipe`, where the fields are
 * found. A device states its catalogue device by its entry, `RecipeDevice.device` without the number a second definition
 * of one catalogue device is carried under, with the source, the manufacturer and
 * the model its carried definition states, and a device made of learned commands, `CODE_LEARNED`, its kind as well,
 * the record's `deviceType`, since its entry, `learned/<n>`, names no catalogue device to look it up in; a device kept on
 * the codes a remote stored, `CODE_FROM_A_CONFIGURATION`, names none. Every activity is listed, one the build leaves out among them, since the record is the document's.
 */
export function recordContentOf(document: Recipe, held: unknown): OurRecordContent {

  const devices = document.devices.map((device) => {

    const definition = device.definition;

    if (definition?.source === CODE_FROM_A_CONFIGURATION) return { name: device.name };

    // What the definition states of the catalogue device, where it carries one: the archive's record names both.
    const stated = (key: 'manufacturer' | 'model'): Record<string, string> => {
      const value = definition?.record[key];
      return typeof value === 'string' && value !== '' ? { [key]: value } : {};
    };

    // A learned device's kind, which a takeover gives it back by, `finishTakeover`.
    const type = definition?.source === CODE_LEARNED ? definition.record['deviceType'] : undefined;

    return {
      name: device.name,
      catalogue: {
        entry: catalogueEntryOf(device.device),
        ...(definition?.source === undefined ? {} : { source: definition.source }),
        ...stated('manufacturer'),
        ...stated('model'),
        ...(typeof type === 'number' ? { type } : {}),
      },
    };

  });

  return {
    ...(document.id === undefined ? {} : { documentId: document.id }),
    checksum: documentChecksum(held),
    devices,
    activities: document.activities.map((activity) => ({ name: activity.name, type: activity.type })),
  };

}

/**
 * **Whether `document` is the one `record` was built from**: `same-document` where its checksum is the record's, so the
 * configuration on the remote is a build of exactly this document; `changed-since` where its id is the record's and its
 * checksum is not, so it is that document edited after the build; `another-document` otherwise, a document without an
 * id among them unless its checksum is the record's. An application holding several documents asks of each and opens the
 * one that is the same, or the one changed since, before it offers to take the remote over.
 *
 * @privateRemarks
 * Decision 52; R3.
 */
export function matchRecord(
  record: OurRecord,
  document: Recipe,
): 'same-document' | 'changed-since' | 'another-document' {

  if (documentChecksum(document) === record.checksum) return 'same-document';

  if (record.documentId !== undefined && document.id === record.documentId) return 'changed-since';

  return 'another-document';

}
