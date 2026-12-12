/**
 * The pretend remote, a part of the sync, `sync.ts`: a remote of a model held in memory, which answers a sync of
 * the same models a remote on the cable does through the same stages, `syncstages.ts`, with a stand in for each write
 * path that reports the same steps, lines and outcomes, and a read of what it holds, `pretendReader` and
 * `pretendFileReader`. Only the cable is pretended.
 */
import {
  randomBytes,
} from 'node:crypto';
import {
  buildFromRecipe,
  chooseByModel,
  parse,
  recipe,
  type BuildSources,
  type Recipe,
  type RecipeModel,
} from '@freeharmony-sdk/config/node';
import {
  fourSlotDelayRestore,
  harmonyTouch,
  type StoredDelay,
} from '@freeharmony-sdk/config/build';
import { bytes as byteUtil } from '@freeharmony-sdk/config/internal';
import {
  delayTablesOf,
  RailError,
  unitIdentityFromText,
  unitIdentityText,
  type FileReadOptions,
  type TouchPowerSource,
} from '@freeharmony-sdk/usb';
import {
  DELAY_TABLES,
  FILE_READ_PACKETS,
  FILE_READ_PACKET_BYTES,
  IDENTITY_BYTES,
  IDENTITY_FIELDS,
} from '@freeharmony-sdk/usb/internal';
import {
  encodeVersionBlock,
  readVersion,
} from '@freeharmony-sdk/usb/protocol';
import {
  ERASE_BLOCK_SIZE,
  TOUCH_REQUEST_READ_ON,
  assertFileFamilyContainer,
  assertUnitIsPermitted,
  touchReadBackDocumentOf,
} from '@freeharmony-sdk/usb/rails';
import {
  BlockWriteError,
  FILE_RECORD_READ_ON,
  FileWriteStopped,
  RecordNotHeld,
  blocksDiffering,
  chunksFor,
} from '@freeharmony-sdk/usb/write';
import {
  PROFILES,
  ReadError,
} from './read.ts';
import {
  ONE_ARCHITECTURE,
  ONE_LIVE_ADDRESSES,
  oneDataMemoryAtStart,
  readOneLiveSettings,
  type LiveSettingsReader,
  type OneSettingsChanged,
} from './livesettings.ts';
import {
  ADOPTABLE_MODELS,
  ADOPTION_RECORD_KIND,
  ADOPTION_RECORD_VERSION,
  AdoptionError,
  adoptFileBasedRemote,
  adoptRemote,
  adoptableModelOf,
  bytesOfContent,
  documentsContent,
  documentsOf,
  CONFIGURATION_FILE,
  FILE_END_MARKER,
  heldBy,
  notAdoptedBecause,
  recordAfterDocuments,
  recordAfterWrite,
  recordWithFoundDocuments,
  type AdoptedDocument,
  type AdoptedPicture,
  type AdoptionReader,
  type AdoptionRecord,
} from './adoption.ts';
import {
  CONFIG_WRITE_MODELS,
  ConfigWriteRefusal,
  ConfigWriteStopped,
  RemoteDiffers,
  identityOf,
  type BatteryRead,
  type ConfigWriteStep,
  type LiveSettingsRead,
  type SavedDelaysRead,
} from './writeconfig.ts';
import {
  batteryCutOffOf,
} from './battery.ts';
import {
  RECOVERY,
  RUN_STOPPED,
  abortCost,
  keyOf,
  ourTag,
  describePowerSource,
  prepareSet,
  touchPowerRefusal,
  touchSetOf,
  type TouchSet,
  type TouchSyncOutcome,
} from './touchsync.ts';
import type {
  TouchAdoptionResult,
} from './adopttouch.ts';

import type {
  AdoptedPretendRemote,
  PretendFailure,
  PretendHeard,
  PretendOptions,
  PretendRead,
  PretendRemote,
  SyncOutcome,
  SyncRequest,
} from './sync.ts';
import {
  wayOf,
  writeModelName,
  type SyncWay,
} from './syncway.ts';
import {
  batteryReport,
  checkAndBuild,
  deliverDocuments,
  intoFile,
  intoFlash,
  liveSettingsReport,
  reporterOf,
  said,
  savedDelaysReport,
  setOf,
  type DocumentDelivery,
  type FileWrite,
  type FlashWrite,
} from './syncstages.ts';
import {
  addressesOfRecord,
  adoptedOrRefused,
  setThroughRecord,
  sourcedByRecord,
} from './syncrecord.ts';

/** What `pretendRemote` keeps for a pretend remote, apart from the object an application holds. */
interface PretendState {
  holds: Recipe | undefined;
  failIn: PretendFailure | undefined;
  /** Whether it differs from its record, `PretendOptions.differs`, until a committed sync writes it all the same. */
  differs: boolean;
  aborts: boolean;
  readonly powerSource: TouchPowerSource;
  readonly stepMs: number;
  /** The skin it reports without being opened, as a remote on the cable reports it in its release word. */
  readonly skin: number;
  /** Its model's architecture, which says how large an erase block is and where a read finds the configuration. */
  readonly architecture: number | undefined;
  /** Its configuration region from the region's base, whole blocks where it was written; undefined is erased. */
  region: Uint8Array | undefined;
  /** The identity block it gives a read, `PretendOptions.identity`. */
  readonly identity: Uint8Array;
  /** The firmware build its version block states, `pretendFirmware`. */
  readonly firmware: number;
  /** The delays it has saved for itself, `PretendOptions.savedDelays`. */
  store: readonly StoredDelay[];
  /** The battery it answers, in millivolts, `PretendOptions.battery`; undefined answers none. */
  readonly battery: number | undefined;
  /** Its model as it was made, which a Harmony Touch's documents are first built for. */
  readonly model: RecipeModel;
  /** What `holds` was built from, `PretendOptions.heldSources`: a Harmony Touch's documents are first built from it. */
  readonly heldSources: BuildSources | undefined;
  /**
   * **What a Harmony Touch holds, as an adoption would read it back**: the six configuration documents under the tags
   * they were answered with, its favourites documents and the pictures it was given. Undefined until it is first asked
   * for, `touchHeldOf`, and set again by every sync that finishes.
   */
  touch: PretendTouchHeld | undefined;
  /** What it hears when it learns, `PretendOptions.heard`. */
  readonly heard: PretendHeard | undefined;
  /** What a person changed on a Harmony One's Options since it started, until a committed write restarts it. */
  changed: OneSettingsChanged | undefined;
  /**
   * **The configuration it last started on**, which its data memory was seeded from: what it held when it was made, and
   * what a committed write left once it restarted. A write that stops part way leaves the remote running the
   * configuration it started on, whatever its flash holds by then.
   */
  running: Uint8Array | undefined;
}

/** What a pretend Harmony Touch holds, `PretendState.touch`, in the shapes an adoption record holds them in. */
interface PretendTouchHeld {
  readonly documents: readonly AdoptedDocument[];
  readonly favourites: readonly AdoptedDocument[];
  readonly pictures: readonly AdoptedPicture[];
}

/** Every pretend remote made here, by its object: what tells one made by `pretendRemote` from one put together. */
const PRETEND = new WeakMap<PretendRemote, PretendState>();

/** The state of a pretend remote made here, or a refusal of one put together by hand. */
function stateOf(remote: PretendRemote): PretendState {
  const state = PRETEND.get(remote);
  if (state === undefined) throw new TypeError('a pretend remote comes through pretendRemote: this one was put together by hand');
  return state;
}

/**
 * **What a pretend remote says of itself to `holdsWhatItsRecordSays`**: the skin it reports, its identity block, and
 * whether it differs from its record, `PretendOptions.differs`. Not on any entry: the pretend's state stays in this
 * module, and the check asks it here. Throws `TypeError` for a pretend remote put together by hand, as a sync does.
 */
export function pretendRecordFacts(remote: PretendRemote): {
  readonly skin: number;
  readonly identity: Uint8Array;
  readonly differs: boolean;
} {

  const state = stateOf(remote);

  return {
    skin: state.skin,
    identity: Uint8Array.from(state.identity),
    differs: state.differs,
  };

}

/**
 * **What a pretend remote says of itself to a learn**, `learnCode`: its model as it was made, the skin it reports, and
 * what it hears, `PretendOptions.heard`. Not on any entry: the pretend's state stays in this module, and the learn asks
 * it here. Throws `TypeError` for a pretend remote put together by hand, as a sync does.
 */
export function pretendLearnFacts(remote: PretendRemote): {
  readonly model: RecipeModel;
  readonly skin: number;
  readonly heard: PretendHeard | undefined;
} {

  const state = stateOf(remote);

  return {
    model: state.model,
    skin: state.skin,
    heard: state.heard,
  };

}

/** The moment a pretend remote's first configuration is built at, where `PretendOptions.heldSources` names none. */
const PRETEND_HELD_AT = '2026-01-01T00:00:00';

/**
 * A pretend remote of a model, holding the configuration built from `options.holds` where one is given. Throws
 * `RangeError` for a model the library does not know, for a `holds` document of another model and for a negative
 * `stepMs`.
 */
export function pretendRemote(options: PretendOptions): PretendRemote {
  const stepMs = options.stepMs ?? 0;
  if (!Number.isFinite(stepMs) || stepMs < 0) throw new RangeError(`a pretend remote cannot take ${String(options.stepMs)} milliseconds over a step`);
  if (options.identity !== undefined && options.identity.length !== IDENTITY_BYTES) {
    throw new RangeError(`a pretend remote's identity block is ${IDENTITY_BYTES} bytes, and this is ${options.identity.length}`);
  }
  // The model as the library knows it: a skin to report, an architecture, and the kind of family that builds for it.
  let choice: ReturnType<typeof chooseByModel>;
  try {
    choice = chooseByModel(options.model);
  } catch (error) {
    throw new RangeError(`a pretend remote is of a model the library knows: ${said(error)}`);
  }
  // What it holds to begin with, built now where its model's configuration is written into flash, so that a read
  // before any sync reads it and the first sync compares with it, as a remote on the cable is read and compared.
  let region: Uint8Array | undefined;
  if (options.holds !== undefined) {
    if (options.holds.model.name !== options.model.name) {
      throw new RangeError(`a pretend ${options.model.name} cannot hold a document for a ${options.holds.model.name}`);
    }
    if (choice.family.kind === 'compiled') {
      const built = buildFromRecipe(options.holds, options.heldSources ?? { builtAt: PRETEND_HELD_AT });
      if (built.kind === 'configuration') region = Uint8Array.from(built.bytes);
    }
  }
  const state: PretendState = {
    holds: options.holds,
    failIn: options.failIn,
    differs: options.differs === true,
    aborts: options.aborts === true,
    powerSource: options.powerSource ?? 'usb',
    stepMs,
    skin: choice.skin,
    architecture: choice.model?.architecture,
    region,
    identity: Uint8Array.from(options.identity ?? madeUpIdentity()),
    firmware: pretendFirmware(options.model),
    store: (options.savedDelays ?? []).map((one) => ({ ...one })),
    battery: options.battery,
    model: options.model,
    heldSources: options.heldSources,
    touch: undefined,
    heard: options.heard,
    changed: options.changedOnRemote,
    running: region === undefined ? undefined : Uint8Array.from(region),
  };
  const remote: PretendRemote = { kind: 'pretend', model: options.model, holds: () => state.holds };
  PRETEND.set(remote, state);
  return remote;
}

/**
 * An identity block made up for one pretend remote: the serial field's filler, as every remote's, and two GUIDs of
 * random bytes, so a pretend remote is a unit of its own and an adoption of it identifies it.
 */
function madeUpIdentity(): Uint8Array {
  const block = new Uint8Array(IDENTITY_BYTES);
  block.fill(0xee, IDENTITY_FIELDS.serial, IDENTITY_FIELDS.guidA);
  block.set(randomBytes(IDENTITY_FIELDS.trailer - IDENTITY_FIELDS.guidA), IDENTITY_FIELDS.guidA);
  return block;
}

/**
 * The firmware build a pretend remote states in its version block, as the block's first field packs it, `0x34` for
 * 3.4: the latest build its model's write end was read in, so a pretend remote answers as a remote that can be written
 * would, its settings store read where that build's is, and 0 for a model with none.
 *
 * **Looked up by the model's own name**, `writeModelName`, which a European printing shares with the model it is a
 * printing of: a pretend "Harmony 600 EMEA" states the Harmony 600's build, as `wayOf` already sends its document to
 * the Harmony 600's write path. Looked up by the name as given, it stated 0.0, and a sync reported its saved delays as
 * not read on a build nobody read, where the same pretend remote under the plain name read them.
 */
function pretendFirmware(model: RecipeModel): number {
  const name = writeModelName(model);
  // The cast names what `hasOwn` just established, which the compiler does not carry over to the string.
  const builds: readonly string[] = Object.hasOwn(CONFIG_WRITE_MODELS, name)
    ? CONFIG_WRITE_MODELS[name as keyof typeof CONFIG_WRITE_MODELS].sequenceReadOn
    : [];
  const latest = builds.at(-1)?.split('.').map(Number);
  return latest === undefined ? 0 : (latest[0]! << 4) | latest[1]!;
}

/** One step of a pretend remote's time, `PretendOptions.stepMs`. */
const pause = async (state: PretendState): Promise<void> => {
  if (state.stepMs > 0) await new Promise<void>((resolve) => { setTimeout(resolve, state.stepMs); });
};

/**
 * What the pretend remote's stand ins throw when told to fail, each in the form a real failure there takes: a remote
 * that does not answer, a block that reads back otherwise than written, a restart not taken. The words that say which
 * phase it was are not here: they are put in front by the stage every path shares, `FLASH_FAILED` and `TOUCH_FAILED`,
 * as they are in front of a real failure's.
 */
const PRETEND_FAILS = {
  identify: 'the remote did not answer when it was asked which unit it is',
  backup: 'the remote stopped answering',
  write: 'the remote stopped answering',
  // In the words that end the real refusal, its constant among them, so a caller tells it apart the same way.
  neighbour: `the erase reached the block beside the one it was told to erase, and ${BlockWriteError.NEIGHBOUR_ERASED}: `
    + 'send nothing more to this unit',
  verify: 'the last block written reads back erased',
  // A file's read back, in the words the real write's own failure takes.
  verifyFile: 'the write did not verify: the read back differs',
  restart: 'the remote did not take the restart',
  check: 'the document was refused by its check',
  build: 'the document could not be built',
  // What the write path's own account of a remote that differs from its record says, in its form.
  differs: 'the remote holds another configuration than its record says, changed since it was last synced',
} as const;

/**
 * **A pretend remote that differs from its record**, `PretendOptions.differs`, or, through a record, one whose bytes
 * are not what the record says, `differs` either way, met where the real write path meets one:
 * with the request asking to stop there, the write path's refusal of it, thrown, which the stage every path shares
 * turns into `differs`; asked to write it all the same, nothing, and the write goes on. Into flash, `held` given, the
 * compare is reported as the real one reports it: on the fast path the ranges of the configuration's identity up to its
 * stamp, `identityOf`, and on the full sequence every block of the configuration, which ends in the refusal of a
 * backup not current, whatever the request says of a remote that differs.
 */
function pretendDiffers(
  differs: boolean,
  request: SyncRequest,
  held?: { readonly bytes: Uint8Array; readonly blockSize: number; readonly onStep: (step: ConfigWriteStep) => void },
): void {

  if (!differs) return;

  if (held !== undefined && request.checks === 'full') {

    const total = Math.ceil(held.bytes.length / held.blockSize);

    for (let done = 1; done < total; done += 1) held.onStep({ step: 'comparing', done, total });

    throw new ConfigWriteRefusal(`${PRETEND_FAILS.differs}. So ${ConfigWriteRefusal.BACKUP_NOT_CURRENT}, and nothing `
      + 'was written.');
  }

  if (request.whenTheRemoteDiffers === 'write') return;

  if (held === undefined) throw new RecordNotHeld(PRETEND_FAILS.differs);

  const known = identityOf(held.bytes);
  const ranges = 'none' in known ? [] : known.ranges;
  const upTo = ranges.findIndex((range) => range.what === 'stamp');

  for (let k = 0; k <= upTo; k += 1) held.onStep({ step: 'comparing', done: k + 1, total: ranges.length });

  throw new RemoteDiffers(PRETEND_FAILS.differs);

}

/**
 * **What a sync through a record tells a pretend remote's write**, `AdoptedPretendRemote`: the unit and the skin the
 * record names, and what it says the remote holds, as the write path of a remote on the cable is told them,
 * `AdoptedUnit` and `AdoptedFileUnit`.
 */
interface PretendThroughRecord {
  /** The record's unit, as `unitIdentityFromText` reads it out of the record. */
  readonly unit: Uint8Array;
  /** The skin the record says the remote states. */
  readonly skin: number;
  /** What the record says the remote holds: the whole region a write may reach, or the configuration file whole. */
  readonly copy: Uint8Array;
  /** Whether a write through the record began and is not whole, `AdoptionRecord.builtAt`. */
  readonly unfinished: boolean;
}

/**
 * **What a sync through a record asks of a pretend remote's write beyond the record**, the two options of
 * `SyncRequest` a write into flash through a record reads, as the write path of a remote on the cable is asked them.
 */
interface PretendRecordOptions {
  /**
   * `SyncRequest.force`: called where the pretend remote differs from the record, in place of stopping there; it takes
   * the fresh backup and the write goes on as if the remote held what the record says.
   */
  readonly force?: () => Promise<void>;
  /** `SyncRequest.noBackup`: nothing compared, and every block the new configuration lands in written. */
  readonly noBackup?: boolean;
}

/** `bytes` as a region of `length` bytes, erased past their end and cut short at it, as a read of the region gives it. */
function regionOf(bytes: Uint8Array | undefined, length: number): Uint8Array {

  const out = new Uint8Array(length).fill(0xff);

  if (bytes !== undefined) out.set(bytes.subarray(0, Math.min(bytes.length, length)), 0);

  return out;

}

/**
 * **Whether a pretend remote's flash holds other bytes than its record says**, before a write through the record: its
 * region, read as a read of the remote reads it, against the record's copy, whole. Where the record states a write
 * that began and is not whole, block by block as the write path compares it then: each block holds the record's bytes,
 * the new configuration's over them, or nothing, erased, which is what a stopped write leaves; any other block
 * differs. A whole compare and not the fast path's few bytes, since a pretend remote holds every byte in hand: the
 * two answer alike for every change a writer makes, `identityOf` says which they do not see.
 */
function regionDiffers(
  region: Uint8Array,
  built: Uint8Array,
  through: PretendThroughRecord,
  blockSize: number,
): boolean {

  const { copy, unfinished } = through;
  const live = regionOf(region, copy.length);

  if (!unfinished) return !byteUtil.sameBytes(live, copy);

  const target = Uint8Array.from(copy);
  target.set(built.subarray(0, Math.min(built.length, copy.length)), 0);

  for (let at = 0; at < copy.length; at += blockSize) {

    const end = Math.min(at + blockSize, copy.length);
    const block = live.subarray(at, end);

    const known = byteUtil.sameBytes(block, copy.subarray(at, end))
      || byteUtil.sameBytes(block, target.subarray(at, end))
      || block.every((byte) => byte === 0xff);

    if (!known) return true;
  }

  return false;

}

/**
 * **Whether a pretend Harmony 300 or 350 holds a file its record does not allow**, as the file write judges what a
 * remote holds before the open for writing erases it: no file, the record's, this configuration already, or one that
 * is not a whole configuration, which a write that stopped part way leaves, all let the write go on; any other whole
 * configuration differs.
 */
function fileDiffers(held: Uint8Array | undefined, built: Uint8Array, copy: Uint8Array): boolean {

  if (held === undefined || byteUtil.sameBytes(held, copy) || byteUtil.sameBytes(held, built)) return false;

  try {
    assertFileFamilyContainer(held);
  } catch (error) {
    if (error instanceof RailError) return false;
    throw error;
  }

  return true;

}

/** Made up addresses for a pretend Harmony Touch's set, one per configuration document, each keyed by its name. */
const PRETEND_ADDRESSES: Readonly<Record<string, string>> = Object.fromEntries(
  harmonyTouch.CONFIGURATION_DOCUMENTS.map((name) => [name, `harmony://pretend/${name}`]),
);

/**
 * **The account a pretend Harmony Touch's documents state** where `PretendOptions.heldSources` gives none: made up, its
 * addresses on `example.invalid`, a domain that is never anyone's, so a record of a pretend Touch names no real account
 * and a sync through that record builds with no account handed in, as one of a Touch on the cable does.
 */
const PRETEND_ACCOUNT: harmonyTouch.TouchAccount = {
  context: {
    'AccountId-': '1000001',
    CountryCode: 'NL',
    Email: 'pretend@example.invalid',
    HouseholdUserProfileUri: 'https://example.invalid/household',
    InstallerId: null,
    Language: 'en-GB',
    SetupSession: {
      Type: 0,
      SetupType: null,
    },
  },
  tuning: {
    DeviceProfileUri: 'https://example.invalid/favourites',
    ContentProfileKey: 1,
  },
};

/**
 * **What a sync through a Touch's record tells the pretend Touch's answer**: the record's unit, which the session would
 * compare the remote's serial with, and, unless the request asks to write a remote that differs all the same, the tag
 * the record has for each document, which the answerer compares with the tags the remote asks with.
 */
interface PretendTouchThrough {
  readonly unit: Uint8Array;
  readonly holding?: ReadonlyMap<string, string | undefined>;
}

/** Whether any document of the record is held by a pretend Touch under another tag, or not at all. */
function tagsDiffer(held: PretendTouchHeld, holding: ReadonlyMap<string, string | undefined>): boolean {

  const tags = new Map(held.documents.map((d) => [d.key, d.etag]));

  return [...holding].some((entry) => tags.get(entry[0]) !== entry[1]);

}

/**
 * **What a set leaves a pretend Touch holding**, in the shapes an adoption record keeps: each of the six by its key,
 * address, tag and body; each favourites document by the kind the read back's rail names it, as an adoption keys it;
 * and each picture by its address and tag, with no bytes, as a record lists it.
 */
function touchHeldOfSet(set: TouchSet): PretendTouchHeld {

  const six: readonly string[] = harmonyTouch.CONFIGURATION_DOCUMENTS;
  const documents: AdoptedDocument[] = [];
  const favourites: AdoptedDocument[] = [];
  const pictures: AdoptedPicture[] = [];

  for (const answer of set.answers) {

    // Every answer a set is made with carries a tag, `touchSetOf`; one handed in without is given ours, as the gate does.
    const etag = answer.etag ?? ourTag(answer);

    if (answer['body-type'] === 'image/png') {
      pictures.push({ uri: answer.uri, etag });
      continue;
    }

    const key = keyOf(answer.uri);
    const kept = {
      uri: answer.uri,
      etag,
      resource: answer.resource,
    };

    if (six.includes(key)) documents.push({ key, ...kept });
    else favourites.push({ key: touchReadBackDocumentOf(answer.uri) ?? 'favourites', ...kept });
  }

  return { documents, favourites, pictures };

}

/**
 * **What a pretend Touch holds**, built the first time it is asked for: `holds`, or a document with no device where it
 * holds none of ours, built from `heldSources` with the made up account where they state none, and delivered as a set
 * at the pretend addresses, so its tags are the ones a sync of the same document gives. Kept from then on, and replaced
 * by every sync that finishes.
 */
function touchHeldOf(state: PretendState): PretendTouchHeld {

  if (state.touch !== undefined) return state.touch;

  // Holding none of ours, it holds the empty setup of its model. That setup names no device, so it is built from no
  // catalogue: an empty list of protocols is what tells the build so, which needs a catalogue or something carried.
  const document = state.holds ?? {
    ...recipe.create(state.model),
    protocols: [],
  };

  const sources: BuildSources = {
    builtAt: PRETEND_HELD_AT,
    ...state.heldSources,
    account: state.heldSources?.account ?? PRETEND_ACCOUNT,
  };

  const built = buildFromRecipe(document, sources);

  if (built.kind !== 'documents') throw new RangeError(`a pretend ${state.model.name} is given no documents`);

  const made = touchSetOf(built, PRETEND_ADDRESSES);

  if ('refusals' in made) {
    throw new RangeError(`a pretend ${state.model.name} holds documents the gate refuses: ${made.refusals[0]!}`);
  }

  state.touch = touchHeldOfSet(made.set);

  return state.touch;

}

/**
 * **The six documents a pretend Harmony Touch holds, under their tags**, for `holdsWhatItsRecordSays`, which compares
 * them with its record's as it compares the tags a Touch on the cable reports. Not on any entry, as
 * `pretendRecordFacts` is not. Throws `TypeError` for a pretend remote put together by hand.
 */
export function pretendTouchDocuments(remote: PretendRemote): readonly AdoptedDocument[] {
  return touchHeldOf(stateOf(remote)).documents;
}

/**
 * **Whether a pretend Harmony Touch holds any document of `record` under another tag**, or not at all: the same
 * comparison a sync through that record makes before it delivers anything, so `holdsWhatItsRecordSays` and the sync
 * cannot disagree about a pretend Touch. Not on any entry.
 */
export function pretendTouchDiffersFrom(remote: PretendRemote, record: AdoptionRecord): boolean {

  const holding = new Map(documentsOf(heldBy(record)).map((d) => [d.key, d.etag]));

  return tagsDiffer(touchHeldOf(stateOf(remote)), holding);

}

/**
 * **A pretend Harmony Touch adopted**, as `adoptTouch` adopts one on the cable, with nothing attached and no switch,
 * since nothing is sent to any device: the model held to a Touch by its skin, refused with `AdoptionError` as the real
 * adoption refuses another, before anything else; a power source but `usb` ending the adoption's sync refused before it
 * acts, with no record, as a Touch on the cable ends it; and otherwise the sync that changes nothing, finished, with a
 * record of the shape an adoption of a Touch on the cable gives: its unit by the pretend remote's identity block, its
 * build the latest one whose requests were read, `TOUCH_REQUEST_READ_ON`, its backup the six documents it holds with
 * their addresses, tags and bodies, every favourites document beside it and every picture listed. Nothing to read back
 * is left unread, so `unread` is never given. `PretendOptions.failIn` and `aborts` are a sync's and a read's, and an
 * adoption meets neither. Not on any entry: `adoptTouch` hands a pretend remote here.
 */
export function adoptPretendTouch(remote: PretendRemote): TouchAdoptionResult {

  const state = stateOf(remote);
  const model = adoptableModelOf(state.skin);

  if (model === undefined || ADOPTABLE_MODELS[model].read !== 'documents') {
    throw new AdoptionError('model-not-built', notAdoptedBecause(state.skin));
  }

  const unpowered = touchPowerRefusal(state.powerSource);

  if (unpowered !== undefined) {
    return {
      outcome: {
        ending: 'refused',
        reason: unpowered,
        acted: false,
        stage: 'before',
        lists: 0,
        answered: 0,
        handedUp: [],
      },
    };
  }

  const held = touchHeldOf(state);

  // The record a Touch on the cable is adopted into, `adoptTouch`, field for field: its documents read back whole.
  const record: AdoptionRecord = {
    kind: ADOPTION_RECORD_KIND,
    version: ADOPTION_RECORD_VERSION,
    model,
    skin: state.skin,
    architecture: ADOPTABLE_MODELS[model].architecture,
    firmware: TOUCH_REQUEST_READ_ON.at(-1)!,
    unit: unitIdentityText(state.identity),
    backup: documentsContent(held.documents),
    favourites: documentsContent(held.favourites),
    pictures: held.pictures,
  };

  return {
    outcome: {
      ending: 'finished',
      acted: true,
      stage: 'sync',
      lists: 1,
      answered: held.documents.length + held.favourites.length + held.pictures.length,
      handedUp: [],
      held: held.documents,
      favouritesAsked: held.favourites.map((d) => d.uri),
      picturesAsked: held.pictures,
    },
    record,
    pictures: held.pictures,
  };

}

/**
 * **What a person changed on a pretend Harmony One, read as the real write reads it**, `ConfigWrite.onLiveSettings`:
 * `readOneLiveSettings` over the configuration it holds and its data memory as it started on it, with what a person
 * changed since, `PretendOptions.changedOnRemote`; the reason instead on a build whose addresses were not read, in the
 * words the real write gives; nothing where it runs no configuration of its own, as the real write hands nothing over
 * for a backup that holds none.
 */
async function pretendLiveSettings(state: PretendState, firmware: string): Promise<LiveSettingsRead | undefined> {

  // Running no configuration of its own, it has no Options a person could have changed.
  if (state.running === undefined) return undefined;

  if (ONE_LIVE_ADDRESSES[firmware] === undefined) return { notRead: `where firmware ${firmware} keeps its settings is not read` };

  try {

    const held = parse(state.running);
    // Defined: the build's addresses were found just above, and that table is all the function asks.
    const memory = oneDataMemoryAtStart(held, firmware, state.changed)!;
    const reader: LiveSettingsReader = {
      getVersion: async () => encodeVersionBlock({ architecture: ONE_ARCHITECTURE, skin: state.skin, firmware: state.firmware }),
      readRam: async (dataAddress) => memory(dataAddress),
    };

    return {
      live: await readOneLiveSettings(reader, held),
      held,
    };

  } catch (error) {
    return { notRead: said(error) };
  }

}

/**
 * The pretend remote's write into flash, in `writeConfiguration`'s steps and order: asked which unit it is, every block
 * that differs read and compared, nothing to write where none differs, a dry run ended there, a stop honoured there and
 * nowhere later, then the blocks erased and written one by one, the whole read back and the restart. **The blocks are
 * the real write's**, `blocksDiffering` over what it holds and what was built, at its model's erase block size, so a
 * screen's counts are the counts a remote on the cable would give for the same two configurations.
 */
function pretendFlashWrite(
  state: PretendState,
  request: SyncRequest,
  bytes: Uint8Array,
  failIn: PretendFailure | undefined,
  name: string,
  onSavedDelays: (read: SavedDelaysRead) => void,
  onBattery: (read: BatteryRead) => void,
  onLiveSettings: (read: LiveSettingsRead) => void,
  through?: PretendThroughRecord,
  asked: PretendRecordOptions = {},
): FlashWrite {
  return async (onStep) => {
    await pause(state);
    if (failIn === 'identify') throw new Error(PRETEND_FAILS.identify);
    // Through a record, the unit held to the record's by its identity block, by the rail the write asks once it has
    // read the identity off the remote, so another pretend remote is refused in the rail's own words.
    if (through !== undefined) assertUnitIsPermitted({ identityBlock: state.identity, permittedUnit: through.unit });
    onStep({ step: 'identified', unit: `a pretend ${name}` });
    // What it has saved, read where the real write reads it: once identified, on a model that keeps a store, and
    // the reason instead on a build whose store's shape is not read.
    if (DELAY_TABLES[state.architecture ?? -1] !== undefined) {
      let notRead: string | undefined;
      try {
        delayTablesOf(state.architecture, `${state.firmware >> 4}.${state.firmware & 0x0f}`);
      } catch (error) {
        notRead = said(error);
      }
      onSavedDelays(notRead !== undefined ? { notRead } : {
        slots: state.store.map((one, k) => ({
          table: one.delay,
          slot: k,
          key: one.key,
          value: one.tenths,
        })),
      });
    }
    // Its battery, read where the real write reads it: once identified and after the saved delays, on a build whose
    // answer to the read is read, and only where it was given one, since a pretend remote has no cells of its own.
    const firmware = `${state.firmware >> 4}.${state.firmware & 0x0f}`;
    const architecture = state.architecture;
    const battery = state.battery;
    if (
      battery !== undefined
      && architecture !== undefined
      && batteryCutOffOf(architecture, firmware) !== undefined
    ) {
      onBattery({
        millivolts: battery,
        architecture,
        firmware,
      });
    }
    // What a person changed on a Harmony One, read where the real write reads it: once its battery is read, over the
    // configuration it holds, on a build whose addresses were read, and the reason instead where it cannot be.
    const live = architecture === ONE_ARCHITECTURE ? await pretendLiveSettings(state, firmware) : undefined;
    if (live !== undefined) onLiveSettings(live);
    // Every model a document is synced into flash for has a write target, `CONFIG_WRITE_MODELS`; the refusal is
    // `writeConfiguration`'s own for an architecture with none.
    const blockSize = ERASE_BLOCK_SIZE[state.architecture ?? -1];
    if (blockSize === undefined) throw new ConfigWriteRefusal(`architecture ${String(state.architecture)} has no write target`);
    const held = state.region ?? new Uint8Array(0);
    const length = Math.ceil(Math.max(held.length, bytes.length) / blockSize) * blockSize;
    // What it holds, in whole blocks, erased past its end; and what it should hold, the new configuration over it.
    const region = new Uint8Array(length).fill(0xff);
    region.set(held, 0);
    const target = Uint8Array.from(region);
    target.set(bytes, 0);
    // A remote changed since its record is found by the compare, before anything is erased, in a dry run as in a commit:
    // told so, `PretendOptions.differs`, or, through a record, holding other bytes than the record's copy. With no
    // backup through a record nothing is compared, as on the cable, so nothing is found.
    const noBackup = through !== undefined && asked.noBackup === true;
    const recordDiffers = !noBackup && through !== undefined && regionDiffers(region, bytes, through, blockSize);
    const differs = !noBackup && (state.differs || recordDiffers);
    // Asked to force, a remote that differs gets a fresh backup and is written as one that holds what it says.
    if (differs && through !== undefined && asked.force !== undefined) await asked.force();
    else pretendDiffers(differs, request, { bytes: held, blockSize, onStep });
    // With no backup, every block the new configuration lands in, as the write path plans it, `planOn`.
    const blocks = noBackup
      ? Array.from({ length: Math.ceil(bytes.length / blockSize) }, (_, k) => k * blockSize)
      : blocksDiffering(region, target, 0, blockSize);
    if (blocks.length === 0) return { outcome: 'nothing to write', blocks };
    // With no backup no block is read to compare, so there is no compare to report or to fail.
    for (let done = 1; done <= (noBackup ? 0 : blocks.length); done += 1) {
      await pause(state);
      // A read that stops part way, at the block half way through, before it is reported compared, as the real write
      // reports a block only once it is read. With one block to compare, no block is reported and the failure shows
      // after the build, as it does on the cable.
      if (failIn === 'backup' && done === Math.ceil(blocks.length / 2)) throw new Error(PRETEND_FAILS.backup);
      onStep({ step: 'comparing', done, total: blocks.length });
    }
    if (!request.commit) return { outcome: 'dry run', blocks };
    // The one point a stop is honoured, as in the real write: every block compared and nothing changed.
    if (request.stop?.aborted === true) throw new ConfigWriteStopped('stopped before anything was written');
    onStep({ step: 'writing', done: 0, total: blocks.length });
    // From the first erase the remote holds no document of ours whole until the write is read back, and what it holds
    // is what the write through its record goes on to say.
    state.region = region;
    state.holds = undefined;
    state.differs = false;
    const failAt = failIn === 'write' || failIn === 'neighbour' ? Math.floor(blocks.length / 2) : -1;
    for (const [k, block] of blocks.entries()) {
      await pause(state);
      region.fill(0xff, block, block + blockSize);
      // The block erased and not written, which the same sync run again finishes.
      if (k === failAt && failIn === 'write') throw new Error(PRETEND_FAILS.write);
      // The erase reaching the block above as well, as far as the region holds it, which no sync puts back.
      if (k === failAt) {
        region.fill(0xff, block + blockSize, Math.min(block + 2 * blockSize, region.length));
        throw new BlockWriteError(PRETEND_FAILS.neighbour);
      }
      region.set(target.subarray(block, block + blockSize), block);
      onStep({ step: 'writing', done: k + 1, total: blocks.length });
    }
    onStep({ step: 'verifying' });
    await pause(state);
    if (failIn === 'verify') {
      // What reads back differs: the last block written reads erased, so a sync run again writes it.
      const last = blocks.at(-1)!;
      region.fill(0xff, last, last + blockSize);
      throw new Error(PRETEND_FAILS.verify);
    }
    onStep({ step: 'verified' });
    state.holds = request.document;
    onStep({ step: 'restarting' });
    await pause(state);
    if (failIn === 'restart') throw new Error(PRETEND_FAILS.restart);
    // Restarted on the new configuration, whose start puts back what a person changed on a Harmony One's Options.
    state.changed = undefined;
    state.running = Uint8Array.from(region);
    // Restarted on the new configuration, whose restore reads back what its devices were saved under and sweeps the
    // rest, as the remote's own store does at that start; a configuration with no restore sweeps nothing, as the empty
    // one does on a remote, so the store stays as it was.
    const restore = state.store.length === 0 ? undefined : fourSlotDelayRestore(parse(bytes));
    if (restore !== undefined) {
      const restored = new Set(restore.delays.map((delay) => `${delay.key} ${delay.kind}`));
      state.store = state.store.filter((one) => restored.has(`${one.key} ${one.delay}`));
    }
    return { outcome: 'written', blocks };
  };
}

/**
 * The pieces a read of a file of `size` bytes reports, as `readFile` reports them from a remote that fills every data
 * packet but the last: the bytes in hand after each request of `FILE_READ_PACKETS` packets, the last the size itself,
 * and none for a file of no bytes.
 */
function pretendPieces(size: number): number[] {

  const piece = FILE_READ_PACKETS * FILE_READ_PACKET_BYTES;
  const pieces: number[] = [];

  for (let done = piece; done - piece < size; done += piece) pieces.push(Math.min(done, size));

  return pieces;

}

/**
 * The pretend remote's file put on a Harmony 300 or 350, in `writeFileFamilyConfiguration`'s steps and order: what it
 * holds read, the unit identified, what it holds compared, a dry run ended there, a stop honoured there and nowhere
 * later, then what it holds read again, the open that erases the whole file, the write commands one by one, the read
 * back and the reboot. **The write commands and the read's pieces are the real write's**, `chunksFor` over what was
 * built and `pretendPieces` over what is read, so a screen's counts are the counts a remote on the cable gives. It is
 * written again whatever it holds, as the real write writes it.
 */
function pretendFileWrite(
  state: PretendState,
  request: SyncRequest,
  bytes: Uint8Array,
  failIn: PretendFailure | undefined,
  name: string,
  through?: PretendThroughRecord,
  asked: PretendRecordOptions = {},
): FileWrite {
  return async (onStep) => {
    // With no backup through a record the file is not read before the open for writing, as on the cable.
    const noBackup = through !== undefined && asked.noBackup === true;
    // What a read of the file it holds reports: its pieces, the file served without its end marker, as a read leaves it.
    const read = (step: 'reading' | 'reading-back', whole: Uint8Array | undefined): void => {
      const total = whole === undefined ? 0 : whole.length - FILE_END_MARKER.length;
      for (const done of pretendPieces(total)) onStep({ step, done, total });
    };
    await pause(state);
    if (failIn === 'identify') throw new Error(PRETEND_FAILS.identify);
    if (!noBackup) read('reading', state.region);
    // Through a record, the remote held to the record's printing and unit before it is said to be identified, as the
    // file write holds the skin its identity file states and its `/sys/guid` to them; the unit by the same rail.
    if (through !== undefined) {

      if (state.skin !== through.skin) {
        throw new RailError(`the remote states skin 0x${state.skin.toString(16)}, and the record is of a remote of skin `
          + `0x${through.skin.toString(16)}: this is not the record's unit`);
      }

      assertUnitIsPermitted({ identityBlock: state.identity, permittedUnit: through.unit });
    }
    onStep({ step: 'identified', unit: `a pretend ${name}` });
    await pause(state);
    if (failIn === 'backup') throw new Error(PRETEND_FAILS.backup);
    const held = state.region;
    // Told it differs, `PretendOptions.differs`, or, through a record, holding a whole configuration that is neither the
    // record's nor this one, which the file write's judgement refuses.
    const recordDiffers = !noBackup && through !== undefined && fileDiffers(held, bytes, through.copy);
    const differs = !noBackup && (state.differs || recordDiffers);
    // Asked to force, a remote that differs gets a fresh backup and is written as one that holds what it says.
    const forced = differs && through !== undefined && asked.force !== undefined;
    if (forced) await asked.force!();
    else pretendDiffers(differs, request);
    onStep({
      step: 'compared',
      holds: noBackup ? 'not read' : held === undefined ? 'no configuration'
        : byteUtil.sameBytes(held, bytes) ? 'this configuration'
          : forced ? 'what its record says' : state.differs ? 'another configuration' : 'the backup',
    });
    const chunks = chunksFor(bytes).length;
    if (!request.commit) return { written: false, bytes: bytes.length, chunks };
    // The one point a stop is honoured, as in the real write: everything read and judged, and nothing sent.
    if (request.stop?.aborted === true) throw new FileWriteStopped('stopped before anything was written');
    // The write reads what the remote holds once more, the reads its rail judges, before the open for writing; with no
    // backup it does not.
    if (!noBackup) read('reading', state.region);
    onStep({ step: 'writing', done: 0, total: chunks });
    // The open erases the whole file before the remote answers it, so from here it holds no configuration of ours, and
    // nothing of what it held that differed from its record.
    state.region = undefined;
    state.holds = undefined;
    state.differs = false;
    const failAt = failIn === 'write' ? Math.ceil(chunks / 2) : -1;
    for (let done = 1; done <= chunks; done += 1) {
      await pause(state);
      if (done === failAt) throw new Error(PRETEND_FAILS.write);
      onStep({ step: 'writing', done, total: chunks });
    }
    onStep({ step: 'verifying' });
    await pause(state);
    // What reads back is the whole file, as written, before it is compared.
    read('reading-back', bytes);
    // What reads back differs, so the file it holds is not a whole configuration and a sync run again writes it.
    if (failIn === 'verify') throw new Error(PRETEND_FAILS.verifyFile);
    state.region = Uint8Array.from(bytes);
    state.holds = request.document;
    onStep({ step: 'verified' });
    onStep({ step: 'restarting' });
    await pause(state);
    if (failIn === 'restart') throw new Error(PRETEND_FAILS.restart);
    return { written: true, bytes: bytes.length, chunks };
  };
}

/**
 * The pretend remote's answered sync, in `answerTouchSync`'s order and lines, each one of `SYNC_LINES`: the open, the
 * gate's line, the power source and its refusal, the provisioning, the hand over, the sync started, every list of the
 * set answered, and the finish; a failure after the remote was acted on carries `RECOVERY` and the abort's cost as
 * the answerer words them, `abortCost`.
 */
function pretendAnswer(
  state: PretendState,
  request: SyncRequest,
  set: TouchSet,
  failIn: PretendFailure | undefined,
  aborts: boolean,
  through?: PretendTouchThrough,
): DocumentDelivery {
  /** A refusal once the remote was acted on, as `syncTouch` ends one: an error of the cable, the remote not answering. */
  const actedAndStopped = (report: (line: string) => void, stage: 'hand over' | 'sync', lists: number, answered: number): TouchSyncOutcome => {
    const reason = `${RUN_STOPPED}${PRETEND_FAILS.write}`;
    const cost = abortCost(stage, []);
    report(`sync: refused, ${reason}`);
    report(`sync: recovery, ${RECOVERY}`);
    report(`sync: recovery, ${cost}`);
    return { ending: 'refused', reason, acted: true, stage, recovery: RECOVERY, abortCost: cost, lists, answered, handedUp: [] };
  };
  return {
    powerSource: async () => {
      await pause(state);
      if (failIn === 'identify') throw new Error(PRETEND_FAILS.identify);
      return state.powerSource;
    },
    beforeCommit: () => undefined,
    answer: async (report, progress) => {
      await pause(state);
      if (failIn === 'identify') throw new Error(PRETEND_FAILS.identify);
      // Through a record, the unit held to the record's before anything acts, by the rail the write paths ask, as the
      // session refuses a Touch whose serial is not the record's.
      if (through !== undefined) assertUnitIsPermitted({ identityBlock: state.identity, permittedUnit: through.unit });
      const gate = prepareSet(set);
      if ('refusals' in gate) throw new Error(gate.refusals[0]);
      report(`sync: gate passed, ${gate.set.entries.size} answers, ${gate.set.tags.stated} tags stated and ${gate.set.tags.ours} ours`);
      report(`sync: power source, ${describePowerSource(state.powerSource)}`);
      const unpowered = touchPowerRefusal(state.powerSource);
      if (unpowered !== undefined) {
        report(`sync: refused, ${unpowered}`);
        return { ending: 'refused', reason: unpowered, acted: false, stage: 'before', lists: 0, answered: 0, handedUp: [] };
      }
      report('sync: provisioned, mode 0');
      report('sync: handing over the remote\'s changes');
      await pause(state);
      if (failIn === 'hand-over') return actedAndStopped(report, 'hand over', 0, 0);
      report('sync: hand over, request list 1, 1 answered');
      // A remote changed since its record hands its own changes up, which stops the run here with nothing delivered
      // and those changes committed, as the real answerer stops when it compares what the remote holds. Through a
      // record, a remote holding documents under other tags than the record's differs too, where the real answerer
      // finds it by the tags the remote asks with; the outcome is the same, `differs` with the remote as it was.
      const otherTags = through?.holding !== undefined && tagsDiffer(touchHeldOf(state), through.holding);
      // Asked to force it, the run goes on, and what it held is the record's backup once it finished, as on the cable.
      if ((state.differs || otherTags) && request.whenTheRemoteDiffers !== 'write' && request.force !== true) {
        const reason = PRETEND_FAILS.differs;
        report(`sync: refused, ${reason}`);
        return { ending: 'refused', reason, acted: true, stage: 'hand over', lists: 1, answered: 1, handedUp: [], notHeld: true };
      }
      report('sync: started');
      await pause(state);
      if (aborts) {
        // The remote's own abort, alone on its list: nothing it wants, so no count.
        report('sync: request list 1, 1 answered');
        report('sync: aborted');
        return { ending: 'aborted', acted: true, stage: 'sync', lists: 1, answered: 1, handedUp: [] };
      }
      if (failIn === 'write') return actedAndStopped(report, 'sync', 0, 0);
      // The lists a remote that holds none of the set asks: its documents, then its pictures, then the finish, each
      // counted as the answerer counts what a list asks for, the finish not among them.
      const lists = [
        set.answers.filter((a) => a['body-type'] === 'application/json').length,
        set.answers.filter((a) => a['body-type'] === 'image/png').length,
        1,
      ].filter((n) => n > 0);
      let asked = 0;
      for (const [k, n] of lists.entries()) {
        await pause(state);
        const wanted = k === lists.length - 1 ? 0 : n;
        if (wanted > 0) progress({ done: asked, total: asked + wanted });
        asked += wanted;
        if (wanted > 0) progress({ done: asked, total: asked });
        report(`sync: request list ${k + 1}, ${n} answered`);
      }
      report('sync: finished');
      state.holds = request.document;
      state.differs = false;
      // What it holds from now on, each document under the tag it was answered with, which the outcome states as the
      // answerer's does, `TouchSyncOutcome.held`, and an adoption or a check of its record reads.
      // What it held when the sync down began, each document under its tag, as the answerer finds it,
      // `TouchSyncOutcome.found`; a pretend remote has every body in hand.
      const found = touchHeldOf(state).documents;
      state.touch = touchHeldOfSet(set);
      return {
        ending: 'finished',
        acted: true,
        stage: 'sync',
        lists: lists.length,
        answered: lists.reduce((a, b) => a + b, 0),
        handedUp: [],
        held: state.touch.documents,
        found,
      };
    },
  };
}

/**
 * A sync to a pretend remote: the document checked and built for real, and handed to the stage every path shares
 * with a stand in for the model's write path, `pretendFlashWrite` or `pretendAnswer`, so the events and the outcome are
 * derived as an attached sync's are. Its own lines go into the journal under the pretend remote's name, so a journal
 * never reads as a record of a remote that was there.
 *
 * **Through a record**, `keeper` given, `AdoptedPretendRemote`: the record judged first by `adoptionOf`, the function a
 * sync of a remote on the cable judges it by, so every outcome from there carries the record to keep; a keeper of
 * another way than the model's refused by name; the moment a write into flash that began and is not whole was built at
 * taken from the record; for a Harmony Touch the addresses and the account the record states, and the favourites it
 * puts back, by the helpers a Touch on the cable takes them by; `keep` called where the attached path calls it; and the
 * stand in told the record's unit and copy, so it refuses another unit and finds a remote that holds something else.
 * `open` and `folder` are never called. **No switch is asked**: nothing here reaches a device.
 */
export async function syncPretend(
  request: SyncRequest,
  remote: PretendRemote,
  way: SyncWay,
  keeper?: AdoptedPretendRemote['keeper'],
): Promise<SyncOutcome> {

  const state = stateOf(remote);
  const { document, journal } = request;
  // One failure asked for is one failure: the sync after it runs as any other. A failure of the next read is the
  // read's, and stays for it.
  const failIn = state.failIn === 'read' ? undefined : state.failIn;
  if (state.failIn !== 'read') state.failIn = undefined;
  const aborts = state.aborts;
  state.aborts = false;
  const log = (line: string): void => journal(`pretend ${remote.model.name}: ${line}`);
  const r = reporterOf(request, log, log);

  // A user's own remote, pretended: the record read back and judged before anything else, as an attached sync judges
  // it, so every outcome from here on carries the record to keep. Only a keeper of the model's own way is judged; one
  // of another way is refused once the document is known to be for this remote, as an attached sync refuses it, in a
  // pretend remote's words, `adoptedOrRefused`.
  const judged = adoptedOrRefused(r, document, way, {
    reported: state.skin,
    keeper,
    pretend: true,
  });

  if ('outcome' in judged) return judged.outcome;

  const { adoption } = judged;

  // The moment a write into flash through the record began at and did not finish, so this build is the bytes it was
  // sending, as an attached sync builds it.
  let sourced = request;

  if (adoption?.builtAt !== undefined && adoption.builtAt !== request.sources.builtAt) {
    r.say(`a write through this record began and is not whole, so this is built at its moment, ${adoption.builtAt}, `
      + `and not at ${request.sources.builtAt}`);
    sourced = {
      ...request,
      sources: {
        ...request.sources,
        builtAt: adoption.builtAt,
      },
    };
  }

  // A Touch's record: refused while a read back its adoption began is queued, and otherwise the addresses and the
  // account it states, each by the helper an attached sync of a Touch takes it by.
  let addresses = PRETEND_ADDRESSES;
  let lineUp: AdoptedDocument | undefined;

  if (way === 'documents' && adoption !== undefined) {

    const queued = adoption.readBackQueued;

    if (queued !== undefined) {
      return r.refused(`the adoption record says the read back of ${queued.key} stopped after its put, which is still `
        + 'queued on the remote, and a sync would hand it up as a change made on the remote: the adoption is taken up '
        + 'first, adoptTouch with takeUp');
    }

    const documents = documentsOf(heldBy(adoption));
    const fromRecord = addressesOfRecord(documents);
    if (typeof fromRecord === 'string') return r.refused(fromRecord);
    addresses = fromRecord;

    const stated = sourcedByRecord(sourced, { record: adoption, documents });
    if (typeof stated === 'string') return r.refused(stated);
    sourced = stated.request;
    lineUp = stated.lineUp;
  }

  // Into flash, the configuration states the skin the pretend remote reports, as on the cable; a file's printing is
  // the document's, as the file path's is.
  const made = checkAndBuild(r, sourced, {
    inject: (phase) => (failIn === phase ? PRETEND_FAILS[phase] : undefined),
    ...(way === 'flash' ? { skin: state.skin } : {}),
  });
  if ('outcome' in made) return made.outcome;
  const { built } = made;

  if (built.kind === 'configuration') {

    r.say(`built a configuration of ${built.bytes.length} bytes for skin ${built.skin}, stamped ${sourced.sources.builtAt}`);

    const through = adoption === undefined ? undefined : throughOf(adoption);

    // The record holds the whole region a write may reach, so a configuration longer than it is one no write takes,
    // refused in the words an attached sync refuses it in.
    if (through !== undefined && way === 'flash' && built.bytes.length > through.copy.length) {
      return r.refused(`the new configuration is ${built.bytes.length} bytes, and the region a ${adoption!.model} is `
        + `written into holds ${through.copy.length}, so no write takes it`);
    }

    // The record from the moment a committed write into flash is about to begin, stating this build's moment.
    const begun = adoption === undefined ? undefined : { ...adoption, builtAt: sourced.sources.builtAt };

    // What the remote is given is kept first, before a committed write, after the last moment a stop asked during the
    // build is honoured, as an attached sync keeps it; a keep that throws ends the sync `failed` in `build`.
    if (keeper !== undefined && request.commit) {

      if (r.asked()) return r.stopped('the remote was opened');

      try {
        if (keeper.kind === 'adopted') keeper.keep(built.bytes, begun!);
        else if (keeper.kind === 'adopted-file') keeper.keep(built.bytes);
      } catch (error) {
        return r.end({ result: 'failed', remote: 'as-before', phase: 'build', message: said(error) });
      }
    }

    // The record the write goes through: the one judged, or, once a sync asked to force found the pretend remote
    // differing from it, the record of a fresh adoption of it, as a sync of a remote on the cable takes one.
    let current = adoption;
    const builtAt = sourced.sources.builtAt;

    /** `SyncRequest.force` through a record, and never with no backup, which compares nothing. */
    const force = async (): Promise<void> => {

      r.say('asked to force a remote that differs from its record: what it holds now is read twice, as an adoption '
        + 'reads it, to be the record\'s backup in place of the one it held');

      const read = way === 'file' ? undefined : pretendReader(remote);
      const fresh = read === undefined
        ? await adoptFileBasedRemote(pretendFileReader(remote))
        : await adoptRemote(read.reader, read.profile);

      if (fresh.unit !== current!.unit || fresh.model !== current!.model) {
        throw new ConfigWriteRefusal(`the remote read for a fresh backup is a ${fresh.model} that is not the record's `
          + 'unit, so its read is not taken, and nothing was written');
      }

      current = fresh;

      // Kept before anything is written, as a sync of a remote on the cable keeps it; a dry run keeps nothing.
      if (request.commit && keeper?.kind === 'adopted') keeper.keep(built.bytes, { ...fresh, builtAt });
      if (request.commit && keeper?.kind === 'adopted-file') keeper.keep(built.bytes, fresh);
      if (request.commit) r.record(fresh);

    };

    const asked = {
      ...(through !== undefined && request.force === true && request.noBackup !== true ? { force } : {}),
      ...(request.noBackup === true ? { noBackup: true } : {}),
    };

    if (way === 'file') {

      // Once the new configuration has read back whole, the record states it, as an attached sync's does.
      const onWhole = adoption === undefined ? undefined : () => r.record(recordAfterWrite(current!, built.bytes));

      return intoFile(r, pretendFileWrite(
        state,
        request,
        built.bytes,
        failIn,
        remote.model.name,
        through,
        asked,
      ), onWhole);
    }

    const onSavedDelays = (read: SavedDelaysRead): void => {
      r.savedDelays(savedDelaysReport(read, built.bytes, document, request.formerIdentifiers));
    };
    const onBattery = (read: BatteryRead): void => {
      r.battery(batteryReport(read, built.bytes));
    };
    const onLiveSettings = (read: LiveSettingsRead): void => {
      r.liveSettings(liveSettingsReport(read, built.bytes, document));
    };

    // Once a write has begun the record states its moment, and once the new configuration is whole it states what the
    // pretend remote then holds, read as a read of the remote reads the region.
    const onWhole = through === undefined ? undefined
      : () => r.record(recordAfterWrite(current!, regionOf(state.region, through.copy.length)));
    const onBegun = begun === undefined ? undefined : () => r.record({ ...current!, builtAt });

    return intoFlash(r, request, pretendFlashWrite(
      state,
      request,
      built.bytes,
      failIn,
      remote.model.name,
      onSavedDelays,
      onBattery,
      onLiveSettings,
      through,
      asked,
    ), onWhole, onBegun);
  }

  const delivered = setOf(r, built, addresses);
  if (!('answers' in delivered)) return delivered;

  if (adoption === undefined) {
    return deliverDocuments(r, request, { documents: Object.keys(built.documents).length, pictures: built.pictures.length },
      pretendAnswer(state, request, delivered, failIn, aborts));
  }

  // Through a Touch's record: the favourites it puts back, the unit and the tags it holds the pretend remote to, the set
  // kept before anything acts, and the record stating what the sync left it holding.
  const restore = keeper?.kind === 'adopted-document' && keeper.restoreFavourites === true;
  const set = setThroughRecord(r, delivered, built, { record: adoption, lineUp, restore });
  if (!('answers' in set)) return set;

  const record = adoption;
  const compared = request.whenTheRemoteDiffers === 'write' ? {} : {
    holding: new Map(documentsOf(heldBy(record)).map((d) => [d.key, d.etag])),
  };
  const delivery = pretendAnswer(state, request, set, failIn, aborts, {
    unit: unitIdentityFromText(record.unit),
    ...compared,
  });

  return deliverDocuments(r, request, { documents: Object.keys(built.documents).length, pictures: built.pictures.length }, {
    ...delivery,
    beforeCommit: () => {
      if (keeper?.kind === 'adopted-document') keeper.keep(set);
      return undefined;
    },
    finished: (outcome: TouchSyncOutcome) => {
      if (outcome.held === undefined) return;
      // Asked to force, what the remote held when the sync down began is the record's backup where it differed.
      const base = request.force === true ? recordWithFoundDocuments(record, outcome.found ?? []) : record;
      r.record(recordAfterDocuments(base, outcome.held));
    },
  });

}

/** What a record says a pretend remote's write is held to, `PretendThroughRecord`, read out of a judged record. */
function throughOf(record: AdoptionRecord): PretendThroughRecord {
  return {
    unit: unitIdentityFromText(record.unit),
    skin: record.skin,
    copy: bytesOfContent(heldBy(record)),
    unfinished: record.builtAt !== undefined,
  };
}

/**
 * A read of a pretend remote: what `readConfig` takes, a reader and the profile of the remote's model, served
 * from what the pretend remote holds. The read itself is `readConfig`'s, so its progress, its retries and its checks
 * are a real read's; a remote holding none of ours reads as erased and is refused by the same check as a remote that
 * holds no configuration. Refused, as `profileFor` refuses a product id, for a model the read of a configuration does
 * not serve: a Harmony Touch, whose documents no read gives back, and the Harmony 300 and 350, whose file is read
 * through `pretendFileReader`. That refusal is a thrown `ReadError`.
 */
export function pretendReader(remote: PretendRemote): PretendRead {
  const state = stateOf(remote);
  const profile = PROFILES.find((one) => one.architecture === state.architecture);
  if (profile === undefined) {
    throw new ReadError(`no config base known for the ${remote.model.name}. Known: ${PROFILES.map((one) => one.model).join(', ')}`);
  }
  /** Where a read told to fail stops answering: half way into the configuration, past the windows before it. */
  let failsFrom: number | undefined;
  const reader: AdoptionReader & LiveSettingsReader = {
    getVersion: async () => {
      await pause(state);
      // The first command of every read: a failure asked for the next read is this read's.
      if (state.failIn === 'read') {
        state.failIn = undefined;
        failsFrom = Math.floor((state.region?.length ?? 0) / 2);
      }
      return encodeVersionBlock({ architecture: state.architecture!, skin: state.skin, firmware: state.firmware });
    },
    // The identity block, as `HarmonyRemote.readUnitIdentity` gives it: what an adoption of a pretend remote reads.
    readUnitIdentity: async () => {
      await pause(state);
      return Uint8Array.from(state.identity);
    },
    readFlash: async (address, count) => {
      await pause(state);
      const at = address - profile.configBase;
      // A window that is never answered, in the words the command layer gives silence, so the read asks again as
      // often as it does on the cable and then gives up.
      if (failsFrom !== undefined && at > 0 && at + count > failsFrom) throw new Error(`flash read returned 0 of ${count} bytes`);
      const out = new Uint8Array(count).fill(0xff);
      const held = state.region;
      if (held !== undefined && at < held.length) out.set(held.subarray(Math.max(0, at), Math.min(held.length, at + count)), 0);
      return out;
    },
    // One byte of data memory, as a Harmony One holds it right after it started on what it holds: the read of its live
    // settings, `readOneLiveSettings`, tried with nothing attached. No other model's data memory is pretended.
    readRam: async (dataAddress) => {
      await pause(state);
      if (state.architecture !== ONE_ARCHITECTURE || state.running === undefined) {
        throw new Error(`a pretend ${remote.model.name} holding ${state.running === undefined ? 'nothing' : 'a configuration'} keeps no data memory to read`);
      }
      // The build as its version block states it, read back the way a read of the remote reads it.
      const { firmware } = readVersion(encodeVersionBlock({ architecture: ONE_ARCHITECTURE, skin: state.skin, firmware: state.firmware }));
      const memory = oneDataMemoryAtStart(parse(state.running), firmware, state.changed);
      if (memory === undefined) throw new Error(`a pretend Harmony One on firmware ${firmware} keeps no data memory to read`);
      return memory(dataAddress);
    },
  };
  return { reader, profile };
}

/**
 * **A read of a pretend Harmony 300 or 350**, as the adoption and the read of what a remote holds take one: a
 * function that gives a file by its path, serving the three a read asks for from what the pretend remote holds, and the
 * read `adoptFileBasedRemote` takes in place of a transport. The identity file states the model's architecture, the
 * skin and the newest firmware build whose reach of our record was read for that skin, `FILE_RECORD_READ_ON`, so a
 * record adopted from it names a build a sync through that record is allowed on, as a remote on the cable that runs
 * that build would; `/sys/guid` is the identity block the pretend remote was made with; and the configuration file is what it holds without its end marker, as a read of
 * the file leaves it off, and empty where it holds none, its progress told in the pieces a read of a remote on the
 * cable tells it, `pretendPieces`. Any other path is refused, as the file protocol's own list
 * refuses one. A read told to fail, `PretendOptions.failIn` of `read`, stops answering at the configuration file,
 * once. Refused with `ReadError` for a pretend remote of any other model.
 */
export function pretendFileReader(
  remote: PretendRemote,
): (path: string, options?: FileReadOptions) => Promise<Uint8Array> {
  const state = stateOf(remote);
  if (wayOf(remote.model) !== 'file') {
    throw new ReadError(`a ${remote.model.name} keeps its configuration in no file: only a Harmony 300 or 350 is read as one`);
  }
  return async (path, options = {}) => {
    await pause(state);
    if (path === '/sys/sysinfo') {
      // The architecture every remote of the model states, by the adoption's own table, which `wayOf` has held the
      // model to above.
      const architecture = ADOPTABLE_MODELS[remote.model.name as 'Harmony 300' | 'Harmony 350'].architecture;
      const lines = [`arch ${architecture.toString(16)}`, `skin ${state.skin.toString(16)}`];

      // The build the record names, which an adoption holds a later sync through that record to. A skin with no build
      // read states none, and a sync through its record is then refused for the build, as on the cable.
      const build = (Object.hasOwn(FILE_RECORD_READ_ON, state.skin) ? FILE_RECORD_READ_ON[state.skin]! : []).at(-1);
      if (build !== undefined) lines.push(`fw_ver ${build}`);

      return new TextEncoder().encode(`${lines.join('\n')}\n`);
    }
    if (path === '/sys/guid') return Uint8Array.from(state.identity);
    if (path === CONFIGURATION_FILE) {
      if (state.failIn === 'read') {
        state.failIn = undefined;
        throw new Error('the remote stopped answering');
      }
      const held = state.region;
      const served = held === undefined ? new Uint8Array(0) : held.slice(0, held.length - FILE_END_MARKER.length);
      for (const done of pretendPieces(served.length)) options.onProgress?.({ done, total: served.length });
      return served;
    }
    throw new ReadError(`a pretend ${remote.model.name} gives no file ${path}`);
  };
}
