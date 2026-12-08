/**
 * A sync through a user's own remote's adoption record, decision 47, a part of the sync, `sync.ts`: the preamble
 * every sync through a keeper begins with, `adoptedOrRefused`, and the judgement of a record in it, `adoptionOf`;
 * which models are written through a record and whether a remote can be adopted and written, `ADOPTED_WRITE_MODELS`
 * and `adoptionAnswer`; and what a Harmony Touch's record states for a sync through it, its addresses, its account
 * and the favourites it puts back. Shared by a remote on the cable and a pretend one, so the two take a record alike.
 */
import {
  chooseByModel,
  recipeTarget,
  type Built,
  type Recipe,
} from '@freeharmony-sdk/config/node';
import {
  harmonyTouch,
} from '@freeharmony-sdk/config/build';
import {
  identifiesAUnit,
} from '@freeharmony-sdk/usb';
import {
  TOUCH_REQUEST_READ_ON,
} from '@freeharmony-sdk/usb/rails';
import {
  ADOPTED_FILE_WRITE_MODELS,
  FILE_RECORD_READ_ON,
} from '@freeharmony-sdk/usb/write';
import {
  ADOPTABLE_MODELS,
  documentsOf,
  favouritesOf,
  heldBy,
  modelNameOfSkin,
  notAdoptedBecause,
  printingNothingBuilds,
  readAdoptionRecord,
  type AdoptedDocument,
  type AdoptionReason,
  type AdoptionRecord,
} from './adoption.ts';
import {
  ADOPTED_CONFIG_WRITE_MODELS,
  CONFIG_WRITE_MODELS,
  type AdoptedConfigWriteModelName,
} from './writeconfig.ts';
import { supportedFirmwareOf } from './firmwarefile.ts';
import {
  touchSetWithFavourites,
  type TouchSet,
} from './touchsync.ts';

import type {
  AdoptedPretendRemote,
  RemoteKeeper,
  SyncOutcome,
  SyncRequest,
} from './sync.ts';
import {
  WAYS,
  keeperRefusal,
  wayOfName,
  type SyncWay,
} from './syncway.ts';
import {
  firstOf,
  identify,
  said,
  sameModel,
  type Reporter,
} from './syncstages.ts';

/** What `adoptedOrRefused` takes besides the reporter, the document and the way. */
export interface KeeperJudgement {
  /** The skin the remote reports: an attached remote's by its enumeration, a pretend one's as it was made. */
  readonly reported: number | undefined;
  /** The keeper the remote was handed with; none for a pretend remote of the bench list. */
  readonly keeper: RemoteKeeper | undefined;
  /** A pretend remote's sync, which refuses a keeper of another way in its own words, `keeperRefusal`. */
  readonly pretend?: boolean;
  /**
   * A refusal of the record once it is judged and before the remote is identified, or undefined to go on: a Harmony
   * Touch's on the cable, refused while a read back its adoption began is still queued on it.
   */
  readonly refusesRecord?: (record: AdoptionRecord) => string | undefined;
}

/**
 * **How every sync through a keeper begins**, on the cable and pretended, whichever way the model is written:
 *
 * 1. **A user's own remote**: where the keeper is the way's adopted one, `WAYS`, the record read back and judged before
 *    anything else, `adoptionOf`, so every outcome from here on carries the record to keep, and a model, a build, a
 *    model on the cable or a printing the record refuses is refused before anything is opened, decision 47. A record
 *    it refuses is still kept on the outcome where it was read back, and the refusal waits for the remote to be
 *    identified, so a remote of another model is refused as that first.
 * 2. **The model on the cable**, `identify`, by the skin the remote reports without being opened; which unit it is, is
 *    the write's to read once it is opened.
 * 3. **A keeper of another way refused**: a keeper holds what its own way's write compares with, and handing it to
 *    another would fail inside that write for a reason nobody named, `keeperRefusal`.
 *
 * The record judged, where the keeper was a user's own, or undefined for a unit of the library's list; or the outcome
 * a refusal or a stop ended the sync with. Every step past these is the path's own.
 */
export function adoptedOrRefused(
  r: Reporter,
  document: Recipe,
  way: SyncWay,
  judgement: KeeperJudgement,
): { readonly adoption: AdoptionRecord | undefined } | { readonly outcome: SyncOutcome } {

  const {
    reported,
    keeper,
    pretend,
    refusesRecord,
  } = judgement;
  let adoption: AdoptionRecord | undefined;

  if (keeper !== undefined && keeper.kind === WAYS[way].adopted) {

    // The cast names what the kind just established: the way's adopted keeper is one of the three that carry a record.
    const judged = adoptionOf(
      (keeper as AdoptedPretendRemote['keeper']).record,
      document,
      reported,
      way,
    );

    if ('refusal' in judged) {

      if (judged.record !== undefined) r.record(judged.record);

      const refusedAtIdentify = identify(r, document, way, reported);
      if (refusedAtIdentify !== undefined) return { outcome: refusedAtIdentify };

      return { outcome: r.refused(judged.refusal) };
    }

    adoption = judged.record;
    r.record(adoption);

    const refusal = refusesRecord?.(adoption);
    if (refusal !== undefined) return { outcome: r.refused(refusal) };
  }

  const refusedAtIdentify = identify(r, document, way, reported);
  if (refusedAtIdentify !== undefined) return { outcome: refusedAtIdentify };

  const refusal = keeper === undefined ? undefined : keeperRefusal(way, keeper.kind, {
    model: document.model.name,
    ...(pretend === true ? { pretend } : {}),
  });

  if (refusal !== undefined) return { outcome: r.refused(refusal) };

  return { adoption };

}

/**
 * **A record judged before anything is opened**, decision 47: read back whole, `readAdoptionRecord`; of a model a
 * sync writes through a record, `ADOPTED_WRITE_MODELS`; on a firmware build whose write end, for a Harmony 300 or 350
 * whose reading of our record, or for a Harmony Touch whose request names, were read; holding what the way it is
 * given to takes, a region read out of flash for a write into flash, a configuration file for a file put on the
 * remote and a Touch's documents for an answered sync; and of the skin the document is for and the remote on the
 * cable reports, by its model for a file, whose enumeration names the model and not the printing, `identify`. The
 * refusal in words for a person, with the record as read back where it was, so the outcome still carries the record
 * to keep.
 */
function adoptionOf(
  given: AdoptionRecord,
  document: Recipe,
  reported: number | undefined,
  way: SyncWay,
): { readonly record: AdoptionRecord } | { readonly refusal: string; readonly record?: AdoptionRecord } {

  let record: AdoptionRecord;
  try {
    record = readAdoptionRecord(given);
  } catch (error) {
    return { refusal: said(error) };
  }

  const answer = adoptionAnswer({ skin: record.skin, firmware: record.firmware });
  if (!answer.write) return { refusal: answer.message ?? 'the remote is not written through its record', record };

  // What the record holds says which path takes it: a region is written into flash, a file is put on the remote, a
  // Touch's documents are answered. The model already says the same, so this is the same refusal in the words of what
  // the keeper was given.
  const holds = heldBy(record).kind;
  if (way === 'flash' && holds !== WAYS.flash.holds) {
    return {
      refusal: `the adoption record is of a ${record.model}, which is synced by ${holds === 'file' ? 'putting its '
        + 'configuration on it as a file' : 'answering it'} and not written into flash, so a keeper for a write into `
        + 'flash does not take its record',
      record,
    };
  }
  if (way === 'file' && holds !== WAYS.file.holds) {
    return {
      refusal: `the adoption record is of a ${record.model}, which is synced by ${holds === 'region' ? 'writing its '
        + 'configuration into flash' : 'answering it'} and not by putting a file on it, so a keeper for a Harmony 300 `
        + 'or 350 does not take its record',
      record,
    };
  }
  if (way === 'documents' && holds !== WAYS.documents.holds) {
    return {
      refusal: `the adoption record is of a ${record.model}, whose configuration is ${holds === 'file' ? 'put on it as '
        + 'a file' : 'written into flash'}, and the remote on the cable asks for its documents and is answered`,
      record,
    };
  }

  // The remote's enumeration names the model of a file's remote and not its printing, so for a file the model is
  // compared, and the printing is the write's, against the skin its identity file states.
  const reportedModel = reported === undefined ? undefined : modelNameOfSkin(reported);
  if (way === 'file' && reported !== undefined && reportedModel !== record.model) {
    return {
      refusal: `the adoption record is of a ${record.model}, and the remote on the cable reports skin ${reported}, `
        + `${reportedModel === undefined ? 'no model a record is taken of' : `a ${reportedModel}`}, so it is not the `
        + 'record\'s remote',
      record,
    };
  }
  if (way !== 'file' && reported !== undefined && reported !== record.skin) {
    return {
      refusal: `the adoption record is of a ${record.model} of skin ${record.skin}, and the remote on the cable reports `
        + `skin ${reported}, so it is not the record's remote`,
      record,
    };
  }

  // The document's skin, as `identify` asks it, against the record's. Into flash the models are compared: a document
  // of the other printing of the record's model passes and is built stating the record's number, decision 23. A file's
  // printing is the document's own and stays compared as it is. Anything else is refused here as `identify` refuses it
  // against the remote, without needing the remote.
  let skin: number | undefined;
  try {
    skin = way === 'file' ? chooseByModel(document.model).skin : recipeTarget(document).skin;
  } catch {
    skin = undefined;
  }
  if (skin !== undefined && skin !== record.skin && (way !== 'flash' || !sameModel(skin, record.skin))) {
    return { refusal: `the document is for skin ${skin}, and the adoption record is of a remote of skin ${record.skin}`, record };
  }

  return { record };

}

/**
 * **The models a sync writes a user's own remote of through its adoption record**: those whose configuration is
 * written into flash, `ADOPTED_CONFIG_WRITE_MODELS`, the Harmony Touch, whose sync is answered, `TOUCH_SYNC_MODELS`,
 * and the Harmony 300 and 350, whose configuration is put on them as a file, `ADOPTED_FILE_WRITE_MODELS`. Every other
 * adoptable model is adopted and not written yet, `adoptionAnswer` says which.
 *
 * @privateRemarks
 * Decision 47. Made of the three write paths' own lists, so a model joins this one only by joining its path's.
 */
export const ADOPTED_WRITE_MODELS = [...ADOPTED_CONFIG_WRITE_MODELS, 'Harmony Touch', ...ADOPTED_FILE_WRITE_MODELS] as const;

/** A model a user's own remote is written on through its adoption record, one of `ADOPTED_WRITE_MODELS`. */
export type AdoptedWriteModelName = (typeof ADOPTED_WRITE_MODELS)[number];

/**
 * The firmware builds a model of `ADOPTED_WRITE_MODELS` is written on through its record: for a write into flash the
 * builds its cache drop and restart were read in, `CONFIG_WRITE_MODELS`; for a Harmony 300 or 350 the builds read for
 * whether they reach our record, `FILE_RECORD_READ_ON`, over every skin of the model, which the write holds the remote
 * to by the skin it states; for a Harmony Touch the builds its request names were read in, `TOUCH_REQUEST_READ_ON`,
 * which the session holds the remote to.
 */
function adoptedBuildsOf(model: string): readonly string[] {

  if ((ADOPTED_CONFIG_WRITE_MODELS as readonly string[]).includes(model)) {
    // The cast names what `includes` just established, which the compiler does not carry over to the string.
    return CONFIG_WRITE_MODELS[model as AdoptedConfigWriteModelName].sequenceReadOn;
  }

  if ((ADOPTED_FILE_WRITE_MODELS as readonly string[]).includes(model)) {
    const builds = Object
      .entries(FILE_RECORD_READ_ON)
      .filter((entry) => modelNameOfSkin(Number(entry[0])) === model)
      .flatMap((entry) => entry[1]);
    return [...new Set(builds)];
  }

  return wayOfName(model) === 'documents' ? TOUCH_REQUEST_READ_ON : [];

}

/**
 * Whether a remote can be adopted and written through its record, and if not, why, `adoptionAnswer`'s answer. Every
 * field is data an application acts on; `message` is a sentence for its user that names no command, path or switch.
 */
export interface AdoptionAnswer {
  /** The model by the libraries' name, or undefined for a skin they give no name. */
  readonly model: string | undefined;
  /**
   * Whether a record of it can be taken: `adoptRemote` or `adoptFileBasedRemote` reads it, and for a Harmony Touch
   * `adoptTouch` takes it by a sync that changes nothing.
   */
  readonly adopt: boolean;
  /**
   * Whether a sync writes it through its record, as far as what was asked says: with no firmware build given, whether
   * its model is written on the builds `builds` lists; with one, whether it is one of them.
   */
  readonly write: boolean;
  /**
   * The firmware builds a remote of the model is written on through its record: for a write into flash the ones
   * whose write end was read, for a Harmony Touch the ones whose request names were read.
   */
  readonly builds: readonly string[];
  /**
   * **The firmware version the libraries support on the model**, `SUPPORTED_FIRMWARE`, which is the one an install puts
   * on; absent for a model with none. A remote reporting it runs the firmware on the list, as far as its version says;
   * that its image is that firmware byte for byte is the fingerprint's to say, which an install checks.
   */
  readonly supportedFirmware?: string;
  /**
   * **Whether the remote runs the supported firmware**, where a firmware build was given and the model has one: the two
   * compared by their numbers, since a remote may spell a version with a trailing part the list leaves out, a Harmony
   * 300 reporting "1.4.0" for the list's "1.4".
   */
  readonly runsSupportedFirmware?: boolean;
  /**
   * **Whether installing the supported firmware first would make the remote written**, on a `build-not-read` answer
   * alone: true where `supportedFirmware` is one of `builds`, so the way to a write is that firmware put on first;
   * false where it is not, or the model has none. An install on a user's own remote is not built, so this says what the
   * remote needs and not that the libraries can give it yet.
   */
  readonly installFirst?: boolean;
  /** Why not, where `adopt` or `write` is false: the first of the reasons that stops it. */
  readonly reason?: AdoptionReason;
  /** The same, in a sentence for the person whose remote it is. */
  readonly message?: string;
}

/** Two firmware versions the same by their numbers, a missing trailing part counting as 0: "1.4" and "1.4.0". */
function sameVersion(a: string, b: string): boolean {

  const parts = (version: string): number[] => version.split('.').map(Number);
  const one = parts(a);
  const two = parts(b);
  const length = Math.max(one.length, two.length);

  return Array.from({ length }, (_, i) => (one[i] ?? 0) === (two[i] ?? 0)).every(Boolean);

}

/**
 * **Whether a remote can be adopted and written, and if not, why**, asked before trying: of a remote
 * found on the cable by the skin it enumerates with, `skinId` of its release, before anything is opened; of an
 * adopted one by its record's skin and firmware build, which is how a sync judges it.
 *
 * * `model-not-built`: no record is taken of the model, `ADOPTABLE_MODELS`; the Harmony 885 among them, which waits
 *   for a build from a document.
 * * `sync-not-built`: a record is taken of the model, and no sync writes one through it yet: the Harmony 300's US
 *   printing, skin 78, which nothing builds a configuration for, once the remote is read. Every Harmony 300
 *   enumerates with that skin whatever its printing, so before it is opened the number says only that it is a 300, and
 *   the answer is the model's; its record states the printing its identity file states, with its firmware build, and
 *   there a US one's answers not written and a European one's, 79, written.
 * * `build-not-read`: the firmware build given is not one of `builds`, and `write` is false. For a model read into its
 *   record `adopt` stays true, since a backup of such a remote is as good as any; for a Harmony Touch it is false
 *   too, since adopting one is itself a sync, which its session refuses on such a build. The words say which.
 * * `identity-not-readable`: the identity given tells no unit apart.
 *
 * A remote this answers `write: true` for is still refused by the sync where the remote on the cable is not the
 * record's unit, no longer holds what the record says, or reports another build than the ones read: those are read
 * off the remote, and this asks nothing of it.
 */
export function adoptionAnswer(asked: {
  readonly skin: number | undefined;
  readonly firmware?: string;
  readonly identity?: Uint8Array;
}): AdoptionAnswer {

  const model = asked.skin === undefined ? undefined : modelNameOfSkin(asked.skin);
  const adoptable = model !== undefined && Object.hasOwn(ADOPTABLE_MODELS, model);
  const written = adoptable && (ADOPTED_WRITE_MODELS as readonly string[]).includes(model);
  const builds = written ? adoptedBuildsOf(model) : [];
  const supported = model === undefined ? undefined : supportedFirmwareOf(model)?.version;
  const onTheList = supported === undefined ? {} : {
    supportedFirmware: supported,
    ...(asked.firmware === undefined ? {} : { runsSupportedFirmware: sameVersion(asked.firmware, supported) }),
  };
  const no = (reason: AdoptionReason, adopt: boolean, message: string): AdoptionAnswer => ({
    model,
    adopt,
    write: false,
    builds,
    ...onTheList,
    ...(reason === 'build-not-read'
      ? { installFirst: supported !== undefined && builds.some((build) => sameVersion(build, supported)) }
      : {}),
    reason,
    message,
  });

  if (!adoptable) return no('model-not-built', false, notAdoptedBecause(asked.skin));
  if (asked.identity !== undefined && !identifiesAUnit(asked.identity)) {
    return no('identity-not-readable', false, `this ${model}'s identity carries no per unit value, so nothing could tell `
      + 'it from another of its model, and it is not adopted');
  }
  if (!written) return no('sync-not-built', true, `a ${model} is adopted, and writing one through its record is not built yet`);
  // A printing nothing builds for: adopted, since its backup is as good as any, and not written, since no build gives a
  // configuration its number. Only of a remote that was read, which a firmware build in the question shows: the number
  // of this printing is also what every remote of the model enumerates with, so before the read it does not say which
  // printing is on the cable, and a European remote's owner must not be told no on it.
  if (asked.skin !== undefined && asked.firmware !== undefined && printingNothingBuilds(asked.skin)) {
    return no('sync-not-built', true, `this ${model} is the US printing, skin ${asked.skin}, which nothing builds a `
      + 'configuration for yet: it can be adopted and is not written');
  }
  if (asked.firmware !== undefined && !builds.includes(asked.firmware) && wayOfName(model) === 'documents') {
    return no('build-not-read', false, `this ${model} runs firmware ${asked.firmware}, and a ${model} is adopted and `
      + `written on build ${builds.join(' and ')} only, what each request of its sync does having been read in those and `
      + 'in no other; adopting one is a sync, so it is not adopted either');
  }
  if (asked.firmware !== undefined && !builds.includes(asked.firmware)) {
    const read = (ADOPTED_FILE_WRITE_MODELS as readonly string[]).includes(model)
      ? 'whether a configuration of ours is ever read where it keeps its record having been read in those'
      : 'what the end of a write sends having been read in those';
    return no('build-not-read', true, `this ${model} runs firmware ${asked.firmware}: it can be adopted, its backup taken `
      + `as any other's, and it is not written, since a ${model} is written on build ${builds.join(' and ')} only, `
      + `${read} and in no other`);
  }

  return {
    model,
    adopt: true,
    write: true,
    builds,
    ...onTheList,
  };

}

/**
 * **The account an adoption record's documents state**, `harmonyTouch.touchAccountOf` over the bodies the record holds
 * of what the remote holds now and of the favourites documents its adoption read back, or why it states none: a record
 * holding no body of Context, which an adoption made before its documents were read back is, and documents whose
 * favourites activity names no favourites address.
 *
 * **A remote whose last set had no favourites activity** holds no favourites document, since the commit of such a set
 * keeps none, `favourites-and-settings.md` "Which favourites documents are asked for", and the documents it holds name
 * no tuning device's favourites address. The address and the provider's service are then the ones the documents the
 * remote was adopted with state, the record's backup, and the provider's line up the record read back is given back
 * with them, `lineUp`, since a 304 would keep nothing: a set that brings favourites back carries every favourites
 * document it makes the remote ask for.
 */
function accountOfRecord(record: AdoptionRecord, documents: readonly AdoptedDocument[]): RecordAccount | string {

  const bodiesOf = (held: readonly AdoptedDocument[], key: (d: AdoptedDocument) => string) => Object.fromEntries(held
    .flatMap((d) => (d.resource === undefined ? [] : [[key(d), d.resource]])));
  const favourites = favouritesOf(record) ?? [];
  // A favourites document under the address the remote asks for it at, which is how a set of documents keys one.
  const asked = bodiesOf(favourites, (d) => d.uri);
  const bodies = bodiesOf(documents, (d) => d.key);

  if (bodies['Context'] === undefined) {
    return 'the adoption record holds no body of Context, which states the account\'s identifiers a build takes: '
      + 'the Touch is adopted again, which reads its documents back, or the account is given';
  }

  try {
    // The record's documents as the remote stores them, which the family reads as a set of its documents.
    const now = harmonyTouch.touchAccountOf({ ...bodies, ...asked } as harmonyTouch.SyncDocuments);
    if (now.tuning !== undefined) return { account: now };

    const adopted = harmonyTouch.touchAccountOf({ ...bodiesOf(documentsOf(record.backup), (d) => d.key), ...asked } as harmonyTouch.SyncDocuments);
    if (adopted.tuning === undefined) return { account: now };

    const service = adopted.lineUpService;
    const lineUp = service === undefined ? undefined
      : favourites.find((d) => d.uri === `${harmonyTouch.CONTENT_SERVICE}${service}`);

    return {
      account: {
        ...now,
        tuning: adopted.tuning,
        ...(service === undefined ? {} : { lineUpService: service }),
      },
      ...(lineUp === undefined ? {} : { lineUp }),
    };
  } catch (error) {
    return `the adoption record's documents state no account a build takes: ${said(error)}`;
  }

}

/** The account a sync through a record builds with, and the line up to give back with it, `accountOfRecord`. */
interface RecordAccount {
  readonly account: harmonyTouch.TouchAccount;
  /** The provider's line up as the adoption read it back, where the remote holds no favourites document now. */
  readonly lineUp?: AdoptedDocument;
}

/**
 * **Where a Touch's record says each of the six configuration documents is answered**: the addresses the remote asked
 * by when the record was taken, by the document's name, or the refusal of a record missing one, in words for a
 * person. Asked by a sync of a Touch on the cable and of a pretend one alike, so the two cannot take a record apart in
 * two ways.
 */
export function addressesOfRecord(documents: readonly AdoptedDocument[]): Readonly<Record<string, string>> | string {

  const byKey = new Map(documents.map((d) => [d.key, d.uri]));
  const missing = harmonyTouch.CONFIGURATION_DOCUMENTS.filter((d) => !byKey.has(d));

  if (missing.length > 0) {
    return `the adoption record holds no address of ${missing.join(', ')}, so it says nothing of where the remote asks `
      + 'for it';
  }

  return Object.fromEntries(byKey);

}

/**
 * **The request a sync of a Touch through its record builds with**: the one given where it gives an account, or the
 * same with the account the record's documents state, `accountOfRecord`, and the line up to give back with it; the
 * refusal in words where the record states none. Shared by a Touch on the cable and a pretend one.
 */
export function sourcedByRecord(
  request: SyncRequest,
  adopted: { readonly record: AdoptionRecord; readonly documents: readonly AdoptedDocument[] },
): { readonly request: SyncRequest; readonly lineUp?: AdoptedDocument } | string {

  if (request.sources.account !== undefined) return { request };

  const stated = accountOfRecord(adopted.record, adopted.documents);

  if (typeof stated === 'string') return stated;

  const sourced = {
    ...request,
    sources: {
      ...request.sources,
      account: stated.account,
    },
  };

  return stated.lineUp === undefined ? { request: sourced } : { request: sourced, lineUp: stated.lineUp };

}

/**
 * **The favourites a sync of a Touch through its record puts into its set**: the provider's line up the record read
 * back, where favourite channels are stated for a remote that holds no favourites document now, since a 304 would keep
 * nothing, `accountOfRecord`; and, where the caller asks, every favourites document the adoption read back,
 * `AdoptedDocumentKeeper.restoreFavourites`. The set, or the outcome of a refusal. Shared by a Touch on the cable and a
 * pretend one.
 */
export function setThroughRecord(
  r: Reporter,
  delivered: TouchSet,
  built: Extract<Built, { kind: 'documents' }>,
  through: { readonly record: AdoptionRecord; readonly lineUp: AdoptedDocument | undefined; readonly restore: boolean },
): TouchSet | SyncOutcome {

  let set = delivered;
  const statesFavourites = Object.keys(built.documents).some((key) => key.startsWith(harmonyTouch.CONTENT_USER));

  if (through.lineUp !== undefined && statesFavourites) {

    const given = touchSetWithFavourites(set, [through.lineUp]);

    if ('refusals' in given) return r.refused(firstOf(given.refusals, 'reason', 'the line up given back'));

    r.say('put the line up the adoption read back into the set, to be answered 200, since the remote holds no favourites document now');
    set = given.set;
  }

  if (through.restore) {

    const restored = touchSetWithFavourites(set, favouritesOf(through.record));

    if ('refusals' in restored) return r.refused(firstOf(restored.refusals, 'reason', 'the restore of the favourites'));

    r.say(`put the ${restored.set.answers.length - set.answers.length} favourites documents the adoption read back into the set, to be answered 200`);
    set = restored.set;
  }

  return set;

}
