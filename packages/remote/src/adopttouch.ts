/**
 * **Adopting a user's own Harmony Touch, by a sync that changes nothing and a read back of each document**, decisions
 * 47 and 51. No read hands a Touch's documents back, so the adoption first runs the sync the bench Touch was put back
 * by: every document the remote hands up is written back to it unchanged under a tag of ours, every document it asks
 * for is answered 304 against its own tag, and the sync says where each of the six is and which tag it is held under.
 * **Then each document the sync did not have in hand is read back**, `readBackOnSession`, on the same session: a put
 * that names its address with the tag the remote holds and carries no document, the next request list handing the
 * document over as stored, and an answer clearing the put, `reference/architectures/harmony-touch/api/proxy.md`.
 * **Both are writes**: the hand over commits what the remote hands up, and a read back rewrites the document's tag to
 * the same tag and reloads the remote's engine. So it sits behind the Touch's request rail and its switches, and it is
 * on `@freeharmony-sdk/remote/write` beside the other functions that change a remote, never on the read side's
 * `./adopt`.
 *
 * **What the record holds for a Touch**, `AdoptedContent` of kind `documents`: each of the six configuration
 * documents, its address, the tag the remote holds it under, and its body: what the remote handed up, and every other
 * as the read back handed it over. So the record is a backup, from which each document can be put back. The tags are
 * what a later sync compares, `TouchSyncOptions.holding`. **And beside the six, the favourites documents**,
 * `AdoptionRecord.favourites`: each one the adoption's own sync asked for, the user's, a device's and a line up's, read
 * back the same way once the six are, at the address the remote asked by. The remote asks for a favourites document
 * with no tag in every sync, so the tag its put carries is one made for the read back before the put is sent, and the
 * record keeps it however the put ends; the remote's index entry takes it and no later request reads it, `api/proxy.md` "Can a stored
 * document be read back". A remote that asked for none, which a set with no favourites activity makes it do, has none,
 * and the record says so with an empty list. **What it does not hold**: the pictures, which have no route back at all,
 * the store handing over a picture's path rather than its bytes. **It lists them instead**, `AdoptionRecord.pictures`:
 * each picture the adoption's sync asked for, by address and the tag it asked with, so an application can show the
 * person what the backup does not keep, `leftOutOfBackup` having said so before the adoption.
 *
 * **When a read back does not finish**, the record is still made, since the sync has run and the record is what says
 * what the remote holds, with a body for each document read and none for the rest, `TouchAdoptionResult.unread` naming
 * them and `reason` saying why. **A stop after the put** leaves that put queued on the remote, across a restart too:
 * the record then says which, `AdoptionRecord.readBackQueued`, a sync through it refuses, and the adoption is taken
 * up, `TouchAdoption.takeUp`, which runs no sync, reads that document back with the put already queued, `resume`,
 * then every other the record holds no body of, the six before the favourites, and returns the record completed. A
 * favourites document's put is taken up the same way, under the tag the record kept for it.
 *
 * **Which unit**: the identity file's serial, read through the read only route before anything acts, the digest
 * `touchUnitIdentity` gives, and read again by the session, which refuses any other unit. The two reads stand in for
 * the two reads of a configuration the other models take: one sync is run, since a second would answer the same
 * requests against the tags the first left.
 *
 * @privateRemarks
 * Decisions 47 and 51, requirements R6 and R58.
 */
import { randomUUID } from 'node:crypto';

import { harmonyTouch } from '@freeharmony-sdk/config/build';
import {
  parseSysInfo,
  readFile,
  readTouchPowerSource,
  unitIdentityText,
  type TouchPowerSource,
  type Transport,
} from '@freeharmony-sdk/usb';
import {
  RailError,
  TOUCH_REQUEST_READ_ON,
  touchReadBackDocumentOf,
  touchUnitIdentity,
} from '@freeharmony-sdk/usb/rails';
import { openTouchRequestSession, type TouchRequestSession } from '@freeharmony-sdk/usb/touchsession';

import {
  ADOPTION_RECORD_KIND,
  ADOPTION_RECORD_VERSION,
  ADOPTABLE_MODELS,
  AdoptionError,
  adoptableModelOf,
  documentsContent,
  documentsOf,
  favouritesOf,
  notAdoptedBecause,
  type AdoptedDocument,
  type AdoptedPicture,
  type AdoptionRecord,
} from './adoption.ts';
import { adoptPretendTouch, type PretendRemote } from './sync.ts';
import { TouchReadBackRefusal, TouchReadBackStopped, readBackOnSession } from './touchreadback.ts';
import {
  assertTouchSyncAllowed,
  syncTouch,
  type TouchSyncOptions,
  type TouchSyncOutcome,
} from './touchsync.ts';

/** What `adoptTouch` takes: how to open the Touch, the folder its sync is kept in, and the sync's own settings. */
export interface TouchAdoption extends Pick<
  TouchSyncOptions,
  'folder' | 'report' | 'pollMs' | 'maxEmptyLists' | 'maxHandOuts'
> {
  /** Open the Touch, `openFileBasedRemote` for one on the cable; called once the switches have passed. */
  open(): Promise<Transport>;
  /** The session's own lines, one per request and the identity read, which do not start with `sync:`. */
  readonly log?: (line: string) => void;
  /**
   * **Take up an adoption whose read back did not finish**: the record it returned. No sync is run: the Touch has to
   * be the record's unit, and each document the record holds no body of is read back, the one whose put is still
   * queued first, `AdoptionRecord.readBackQueued`, taken up without a put of its own. Refused before anything acts
   * for a record that is not a Harmony Touch's, and for one a sync has written through since.
   */
  readonly takeUp?: AdoptionRecord;
}

/**
 * How an adoption of a Touch ended: the sync's outcome, and the record where the sync finished and asked for every
 * configuration document. A sync that did not finish leaves no record, and its outcome says what it left the remote
 * in, as an answered sync's does; one that finished without asking for all six leaves none either, `reason` saying so,
 * since a record without an address of each says nothing of where a later sync answers it. A record whose read back
 * did not finish names the documents it holds no body of, `unread`, and `reason` says why. With a record, the
 * pictures it lists and holds no bytes of, `pictures`.
 */
export interface TouchAdoptionResult {
  /** The adoption's sync; absent for a take up, which runs none. */
  readonly outcome?: TouchSyncOutcome;
  readonly record?: AdoptionRecord;
  /** Why a sync that finished left no record, or why the record holds no body of the documents `unread` names. */
  readonly reason?: string;
  /**
   * The documents the record holds no body of, where a read back did not finish: the six by key, then the favourites
   * documents by the kind the rail names them; absent when none.
   */
  readonly unread?: readonly string[];
  /**
   * The pictures the record lists, `AdoptionRecord.pictures`: each one the adoption's sync asked for, by address and
   * the tag it asked with, none of whose bytes the record holds; empty where the remote asked for none. Given with the
   * record, so an application shows what the backup does not keep without reading the record's fields.
   */
  readonly pictures?: readonly AdoptedPicture[];
}

/** What reading the documents back gave: the six and the favourites, each with a body where one was read, and how it ended. */
interface ReadBackResult {
  readonly documents: readonly AdoptedDocument[];
  /** Undefined where the record read into states none, which no adoption leaves, and then none is said. */
  readonly favourites: readonly AdoptedDocument[] | undefined;
  /** The six by key, then the favourites by kind, that hold no body. */
  readonly unread: readonly string[];
  readonly reason?: string;
  readonly queued?: { readonly key: string; readonly uri: string };
}

/** One document's read back: the read back route's function, a stop or a refusal turned into how the reading ends. */
type OneReadBack =
  | { readonly read: AdoptedDocument }
  | { readonly ended: Pick<ReadBackResult, 'reason' | 'queued'> };

/** What reading the rest back is told: the put still queued, by address, and where its steps are reported. */
interface ReadTheRestOptions {
  readonly queued?: string;
  readonly report?: (line: string) => void;
}

/**
 * Read one document back on the session, `readBackOnSession`, the record's tags of the six held to the remote's
 * configuration hash. A stop after the put ends the reading with that put queued, and a refusal ends it with the remote
 * as it was; anything else is thrown on.
 */
async function readOneBack(
  session: TouchRequestSession,
  powerSource: TouchPowerSource,
  document: AdoptedDocument & { readonly etag: string },
  held: Readonly<Record<string, string | undefined>>,
  options: ReadTheRestOptions,
): Promise<OneReadBack> {

  const { queued, report } = options;

  try {

    const back = await readBackOnSession({
      session,
      powerSource,
      address: document.uri,
      tag: document.etag,
      held,
      resume: document.uri === queued,
      ...(report === undefined ? {} : { report }),
    });

    return { read: { ...document, resource: back.resource } };

  } catch (error) {

    if (error instanceof TouchReadBackStopped) {
      return {
        ended: {
          reason: `the read back of ${document.key} stopped after its put: ${error.message}`,
          queued: { key: document.key, uri: document.uri },
        },
      };
    }

    if (error instanceof TouchReadBackRefusal || error instanceof RailError) {
      return { ended: { reason: `the read back of ${document.key} was refused: ${error.message}` } };
    }

    throw error;

  }

}

/**
 * **Read back each document that has no body**, on an open session: the six in the order the remote asks for them,
 * then the favourites documents in the order the record holds them, the one whose put is `queued` first among its
 * kind and taken up without a put. The record's tags of the six go with each, so the remote's configuration hash is
 * held to them, `TouchReadBackOptions.held`. A configuration document held under no tag is passed over, since a read
 * back sends the tag the remote holds; a refusal ends the reading, the remote as it was, and a stop after a put ends it
 * with that put still queued, so the favourites are reached only where no read back of the six ended either way.
 *
 * **A favourites document is read back under a tag made for it** before its put is sent, and kept however it ends: the
 * remote asks for a favourites document with no tag in every sync, so no host knows the tag its index holds, and the
 * put gives the entry the one it carries, which no later request reads, `api/proxy.md` "Can a stored document be read
 * back". Keeping it is what lets a take up be handed a queued put, since the request list hands the put over
 * under the tag the put carried. An address in a form the read back may not name is passed over and said.
 */
async function readTheRestBack(
  session: TouchRequestSession,
  powerSource: TouchPowerSource,
  documents: readonly AdoptedDocument[],
  favourites: readonly AdoptedDocument[] | undefined,
  options: ReadTheRestOptions,
): Promise<ReadBackResult> {

  const { queued } = options;
  const byKey = new Map(documents.map((d) => [d.key, d]));
  const held = Object.fromEntries(documents.map((d) => [d.key, d.etag]));

  // A tag for each favourites document that has none, made before anything is put, so the record holds it whatever
  // happens to the put.
  const kept = (favourites ?? []).map((f) => (f.resource !== undefined || f.etag !== undefined ? f : { ...f, etag: randomUUID() }));

  const first = documents.find((d) => d.uri === queued)?.key;
  const order = [
    ...(first === undefined ? [] : [first]),
    ...harmonyTouch.CONFIGURATION_DOCUMENTS.filter((d) => d !== first),
  ];
  const passedOver: string[] = [];
  const six = (): readonly AdoptedDocument[] => harmonyTouch.CONFIGURATION_DOCUMENTS
    .flatMap((d) => (byKey.has(d) ? [byKey.get(d)!] : []));
  const ending = (ended: Pick<ReadBackResult, 'reason' | 'queued'>): ReadBackResult => ({
    documents: six(),
    favourites: favourites === undefined ? undefined : kept,
    unread: [...six(), ...kept].filter((d) => d.resource === undefined).map((d) => d.key),
    ...ended,
  });

  for (const key of order) {

    const document = byKey.get(key);

    if (document === undefined || document.resource !== undefined) continue;

    if (document.etag === undefined) {
      passedOver.push(key);
      continue;
    }

    const one = await readOneBack(session, powerSource, { ...document, etag: document.etag }, held, options);

    if ('ended' in one) return ending(one.ended);

    byKey.set(key, one.read);

  }

  const unnamed: string[] = [];
  const favouritesOrder = [
    ...kept.filter((f) => f.uri === queued),
    ...kept.filter((f) => f.uri !== queued),
  ];

  for (const favourite of favouritesOrder) {

    if (favourite.resource !== undefined || favourite.etag === undefined) continue;

    // The rail names the three forms a favourites document is asked at; any other address would be taken as a
    // picture's by the remote, so it is not put, and the record keeps it without a body.
    if (touchReadBackDocumentOf(favourite.uri) === undefined) {
      unnamed.push(favourite.key);
      continue;
    }

    const one = await readOneBack(session, powerSource, { ...favourite, etag: favourite.etag }, held, options);

    if ('ended' in one) return ending(one.ended);

    kept[kept.indexOf(favourite)] = one.read;

  }

  const reasons = [
    ...(passedOver.length === 0 ? [] : [`the remote asked for ${passedOver.join(', ')} with no tag, and a read back sends the tag the remote holds`]),
    ...(unnamed.length === 0 ? [] : [`the remote asked for ${unnamed.join(', ')} at an address in a form the read back may not name, so it was not put`]),
  ];

  return ending(reasons.length === 0 ? {} : { reason: reasons.join('; ') });

}

/**
 * The record with what reading back gave: the six as its backup, the favourites beside it, and the put still queued
 * where one is.
 */
function withReadBack(record: AdoptionRecord, read: ReadBackResult): AdoptionRecord {

  const { readBackQueued: _, ...rest } = record;

  return {
    ...rest,
    backup: documentsContent(read.documents),
    ...(read.favourites === undefined ? {} : { favourites: documentsContent(read.favourites) }),
    ...(read.queued === undefined ? {} : { readBackQueued: read.queued }),
  };

}

/**
 * The result of a record read back into: the record, the documents it holds no body of with why, and the pictures it
 * lists, which a take up carries over from the record it completes.
 */
function resultOf(record: AdoptionRecord, read: ReadBackResult, outcome?: TouchSyncOutcome): TouchAdoptionResult {

  const completed = withReadBack(record, read);
  const { pictures } = completed;

  return {
    ...(outcome === undefined ? {} : { outcome }),
    record: completed,
    ...(read.unread.length === 0 ? {} : { unread: read.unread }),
    ...(read.reason === undefined ? {} : { reason: read.reason }),
    ...(pictures === undefined ? {} : { pictures }),
  };

}

/**
 * **Adopt a user's own Harmony Touch**: the switches asked first, `assertTouchSyncAllowed`; the Touch opened and its
 * identity file read, through the read only route, before anything acts; the model held to the Touch by its skin
 * and architecture, its firmware build to one whose request names are read, and its serial to one that tells it
 * apart; its power source read; a session over the unit just read, which reads the identity file again and refuses
 * any other; the sync that changes nothing, `syncTouch` with `unchanged`; and, where it finished, each document it
 * did not have in hand read back. Resolves with the sync's outcome and, where it finished, the record. With `takeUp`,
 * the session is over the record's unit, no sync is run and the read back is taken up. The transport is closed
 * whatever happens.
 *
 * Throws before anything that acts was sent: `RailError` for the switches, the session's checks or a power read
 * refused; `AdoptionError` with `model-not-built` for a remote that is not a Harmony Touch, `build-not-read` for a
 * build whose request names nobody has read, and `identity-not-readable` for a serial that tells no unit apart.
 *
 * **A pretend Harmony Touch is adopted by handing it here in place of `run`**, `pretendRemote`, so an application's
 * adoption runs with nothing attached: no switch is asked, since nothing is sent to any device, and the record is of
 * the shape a Touch on the cable gives, which a sync through it takes, `AdoptedPretendRemote`. A pretend remote of
 * another model is refused with `AdoptionError` as a remote on the cable is, and one put together by hand with a
 * `TypeError`. The pretend's route is decided before anything else and reaches no transport: a `TouchAdoption` is never
 * one, since a pretend remote is told apart by its `kind` and then by having been made by `pretendRemote`.
 */
export async function adoptTouch(run: TouchAdoption | PretendRemote): Promise<TouchAdoptionResult> {

  // A `TouchAdoption` carries no `kind`, so this alone tells the two apart; `adoptPretendTouch` then refuses anything
  // `pretendRemote` did not make.
  if ('kind' in run) return adoptPretendTouch(run);

  assertTouchSyncAllowed();

  const {
    open,
    log,
    takeUp,
    ...options
  } = run;

  // A take up is judged before anything is opened: it completes an adoption's backup, so a record of another model,
  // or one a sync has written through since, has nothing of an adoption's to complete.
  if (takeUp !== undefined) {
    if (takeUp.model !== 'Harmony Touch' || takeUp.backup.kind !== 'documents') {
      throw new AdoptionError('model-not-built', `a take up completes a Harmony Touch's adoption, and this record is a ${takeUp.model}'s`);
    }
    if (takeUp.written !== undefined) {
      throw new AdoptionError('record-damaged', 'a take up completes an adoption\'s backup, and a sync has written through this record since');
    }
  }

  const transport = await open();

  try {

    // The identity file, read through the read only route: which model, which build and which unit, before anything
    // that acts is sent.
    const sysinfo = parseSysInfo(Buffer.from(await readFile(transport, '/sys/sysinfo')).toString('ascii'));
    const field = (name: string): number => Number.parseInt(sysinfo.get(name) ?? '', 16);
    const stated = field('skin');
    const skin = Number.isNaN(stated) ? undefined : stated;
    const architecture = field('arch');
    const model = skin === undefined ? undefined : adoptableModelOf(skin);

    if (model === undefined || ADOPTABLE_MODELS[model].read !== 'documents'
      || architecture !== ADOPTABLE_MODELS[model].architecture) {
      throw new AdoptionError('model-not-built', notAdoptedBecause(skin));
    }

    const firmware = sysinfo.get('fw_ver') ?? '';

    if (!TOUCH_REQUEST_READ_ON.includes(firmware)) {

      const message = `this ${model} runs firmware ${firmware === '' ? 'it does not state' : firmware}, and a `
        + `${model} is adopted and written on build ${TOUCH_REQUEST_READ_ON.join(' and ')} only, where what each `
        + 'request does was read; adopting it is a sync, so it is not adopted';

      throw new AdoptionError('build-not-read', message);
    }

    let identity: Uint8Array;

    try {
      identity = touchUnitIdentity(sysinfo);
    } catch (error) {
      if (!(error instanceof RailError)) throw error;
      throw new AdoptionError('identity-not-readable', `${error.message}, and it is not adopted`);
    }

    // A take up is of the record's own unit.
    if (takeUp !== undefined && unitIdentityText(identity) !== takeUp.unit) {
      throw new RailError('the Touch on the cable is not the unit the record was taken of; nothing acted');
    }

    // The power source, a read, and then the session over the unit just read: it reads the identity file again and
    // refuses any other unit, so a remote swapped between the two reads is refused before anything acts.
    const powerSource = await readTouchPowerSource(transport);

    const session = await openTouchRequestSession(transport, {
      permittedUnit: identity,
      ...(log === undefined ? {} : { log }),
    });

    if (takeUp !== undefined) {
      const read = await readTheRestBack(session, powerSource, documentsOf(takeUp.backup), favouritesOf(takeUp), {
        ...(takeUp.readBackQueued === undefined ? {} : { queued: takeUp.readBackQueued.uri }),
        ...(options.report === undefined ? {} : { report: options.report }),
      });
      return resultOf(takeUp, read);
    }

    const outcome = await syncTouch({
      ...options,
      session,
      powerSource,
      mode: { kind: 'unchanged' },
    });

    if (outcome.ending !== 'finished' || outcome.held === undefined) return { outcome };

    // Every one of the six, each with its address: the reference's order has a sync down ask for all six first. A
    // document handed up counts too, asked for or not, since its address, its body and the tag of ours it was
    // committed under are all known from the hand over.
    const asked = new Set(outcome.held.map((d) => d.key));
    const missing = harmonyTouch.CONFIGURATION_DOCUMENTS.filter((d) => !asked.has(d));

    if (missing.length > 0) {
      return {
        outcome,
        reason: `the sync finished without the remote asking for ${missing.join(', ')}, so no record was made`,
      };
    }

    const record: AdoptionRecord = {
      kind: ADOPTION_RECORD_KIND,
      version: ADOPTION_RECORD_VERSION,
      model,
      // Narrowed by the refusal above, which a `skin` of undefined cannot pass.
      skin: skin!,
      architecture,
      firmware,
      unit: unitIdentityText(identity),
      backup: documentsContent(outcome.held),
      // Listed and not held: no route hands a picture's bytes back, so this list is what says which the remote held.
      pictures: outcome.picturesAsked ?? [],
    };

    // Each favourites document the sync asked for, by the kind the rail names it, with no tag and no body yet: the sync
    // answered each 304, so the remote kept its own, and the read back is what hands it over.
    const favourites = (outcome.favouritesAsked ?? []).map((uri) => ({ key: touchReadBackDocumentOf(uri) ?? 'favourites', uri }));

    // Each document the sync did not have in hand read back, the six and then the favourites, so the record is a
    // backup, decision 51.
    const read = await readTheRestBack(session, powerSource, outcome.held, favourites, {
      ...(options.report === undefined ? {} : { report: options.report }),
    });

    return resultOf(record, read, outcome);

  } finally {
    await transport.close();
  }

}
