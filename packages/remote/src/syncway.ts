/**
 * How a model's configuration reaches it, the one place a sync asks: the three ways, written into flash, put on the
 * remote as a file, or answered as documents when the remote asks; the one table from a model to its way, `wayOf`; and
 * what each way takes of a keeper and how a keeper of another way is refused, `WAYS`. A part of the sync, `sync.ts`,
 * which re-exports what of it an application calls, `syncIsBuilt`.
 *
 * **One table, read by everything that asks how a model is written**: which write path `syncDocument` hands a document
 * to and whether that sync is built, `wayOf` and `syncIsBuilt`; the keeper each path takes and the adoption record it
 * judges, `adoptedOrRefused`; how a pretend remote is read, `readHeld`; and how a remote is checked against its record,
 * `holdsWhatItsRecordSays`. The models of each way are read from the lists the write paths keep, never copied here.
 */
import {
  capabilitiesOf,
  chooseByModel,
  NoFamilyError,
  type RecipeModel,
} from '@freeharmony-sdk/config/node';
import {
  FILE_FAMILY_UNITS,
} from '@freeharmony-sdk/usb/write';
import {
  CONFIG_WRITE_MODELS,
} from './writeconfig.ts';

import type {
  AdoptedPretendRemote,
  RemoteKeeper,
} from './sync.ts';

/**
 * The three ways a document's configuration reaches a remote, each with a write path of its own: written into flash,
 * put on the remote as a file, or answered as documents when the remote asks. Chosen by the document's model, `wayOf`.
 */
export type SyncWay =
  | 'flash'
  | 'file'
  | 'documents';

/** A keeper's kind, `RemoteKeeper`. */
type KeeperKind = RemoteKeeper['kind'];

/** The kind of a keeper of a user's own remote, by its adoption record, `AdoptedPretendRemote`. */
type AdoptedKeeperKind = AdoptedPretendRemote['keeper']['kind'];

/**
 * **What one way of syncing takes and how it is said**, a row of `WAYS`. `Listed` and `Adopted` are the two keepers the
 * way takes, so `otherKeeper` has to give words for every other kind, and a keeper kind added to `RemoteKeeper` is a
 * type error in each row until it has them.
 */
interface WayOfSyncing<
  Listed extends KeeperKind,
  Adopted extends AdoptedKeeperKind,
  Unrecorded extends KeeperKind = never,
> {

  /** The keeper of a unit of the library's list this way takes. */
  readonly listed: Listed;
  /** The keeper of a user's own remote this way takes, by its adoption record. */
  readonly adopted: Adopted;
  /** The keeper of a remote with no record this way takes, where it takes one: a write into flash alone so far. */
  readonly unrecorded?: Unrecorded;
  /** What an adoption record of a remote synced this way holds, `heldBy`, and what an adoption reads it as. */
  readonly holds: 'region' | 'file' | 'documents';
  /** The way in words for a person, for a pretend remote's refusal of a keeper of another way. */
  readonly words: string;
  /** What a remote on the cable synced this way is, in its refusal of a keeper of another way. */
  readonly remote: string;
  /** What a keeper of each other kind holds instead, in that refusal. */
  readonly otherKeeper: Readonly<Record<Exclude<KeeperKind, Listed | Adopted | Unrecorded>, string>>;

}

/** What any keeper but a Harmony 300 or 350's holds, in the refusal of a remote on the cable that is one, `WAYS`. */
const OTHER_THAN_A_FILE = 'what another way of writing a remote needs, not the unit record and the copy of the file '
  + 'a file put on a Harmony 300 or 350 compares with';

/**
 * **How a model's configuration is written, way by way**: the keepers each way takes, what an adoption record of it
 * holds, and the words a keeper of another way is refused in. With `wayOf`, the one place a sync, a read of what a
 * remote holds, `readHeld`, and a check of a remote against its record, `holdsWhatItsRecordSays`, ask how a model is
 * written, so the keeper checks of the three ways of a sync, attached and pretend, cannot come apart.
 *
 * **The words are the refusals' as they were**: a remote on the cable refuses a keeper of another way in
 * `the remote on the cable is a <model>, <remote>, and its keeper holds <otherKeeper>`, and a pretend remote, whose
 * keeper is always a user's own, in `a <model> is synced by <words>, and its keeper holds an adoption record for a
 * remote synced by <words of the keeper's way>`, `keeperRefusal`.
 */
export const WAYS = {
  flash: {
    listed: 'compiled',
    adopted: 'adopted',
    unrecorded: 'unrecorded',
    holds: 'region',
    words: 'writing its configuration into flash',
    remote: 'whose configuration is written into flash',
    otherKeeper: {
      document: 'what a sync of a remote that asks for documents needs, not the region read and unit records a write '
        + 'into flash compares with',
      'adopted-document': 'what a sync of a remote that asks for documents needs, not the region read and unit records '
        + 'a write into flash compares with',
      file: 'what a file put on a Harmony 300 or 350 needs, not the region read a write into flash compares with',
      'adopted-file': 'what a file put on a Harmony 300 or 350 needs, not the region read a write into flash compares '
        + 'with',
    },
  } as const satisfies WayOfSyncing<'compiled', 'adopted', 'unrecorded'>,
  file: {
    listed: 'file',
    adopted: 'adopted-file',
    holds: 'file',
    words: 'putting its configuration on it as a file',
    remote: 'whose configuration is put on it as a file',
    otherKeeper: {
      compiled: OTHER_THAN_A_FILE,
      adopted: OTHER_THAN_A_FILE,
      document: OTHER_THAN_A_FILE,
      'adopted-document': OTHER_THAN_A_FILE,
      unrecorded: 'no record, and a file put on a Harmony 300 or 350 with no record of the remote is not built yet',
    },
  } as const satisfies WayOfSyncing<'file', 'adopted-file'>,
  documents: {
    listed: 'document',
    adopted: 'adopted-document',
    holds: 'documents',
    words: 'answering it',
    remote: 'which asks for its documents and is answered',
    otherKeeper: {
      file: 'what a file put on a Harmony 300 or 350 needs, not the unit record, the account\'s addresses and the '
        + 'folder an answered sync keeps',
      'adopted-file': 'what a file put on a Harmony 300 or 350 needs, not the unit record, the account\'s addresses '
        + 'and the folder an answered sync keeps',
      adopted: 'an adoption record for a write into flash, not one a sync that answers the remote takes',
      compiled: 'what a write into flash needs, not the unit record, the account\'s addresses and the folder an '
        + 'answered sync keeps',
      unrecorded: 'no record, and a sync of a Harmony Touch with no record of the remote is not built yet',
    },
  } as const satisfies WayOfSyncing<'document', 'adopted-document'>,
} as const;

/**
 * **Whether a way takes a keeper, and if not, the refusal**: undefined for the two keepers the way takes, `WAYS`, and
 * otherwise the words a remote on the cable refuses it in, or a pretend remote's where `pretend` says so. `model` is
 * the document's model by its name.
 */
export function keeperRefusal(
  way: SyncWay,
  keeper: KeeperKind,
  options: { readonly model: string; readonly pretend?: boolean },
): string | undefined {

  const { model, pretend } = options;
  // The row as every row reads, so a keeper of any kind can be looked up in it; each row's own type holds it whole.
  const row: {
    readonly listed: KeeperKind;
    readonly adopted: AdoptedKeeperKind;
    readonly unrecorded?: KeeperKind;
    readonly words: string;
    readonly remote: string;
    readonly otherKeeper: Readonly<Partial<Record<KeeperKind, string>>>;
  } = WAYS[way];

  if (keeper === row.listed || keeper === row.adopted || keeper === row.unrecorded) return undefined;

  if (pretend === true) {
    return `a ${model} is synced by ${row.words}, and its keeper holds an adoption record for a remote synced by `
      + `${WAYS[wayOfKeeper(keeper)].words}`;
  }

  return `the remote on the cable is a ${model}, ${row.remote}, and its keeper holds ${row.otherKeeper[keeper]!}`;

}

/**
 * The way a keeper is for, the row of `WAYS` that takes it. Every kind is taken by one row, as its listed keeper or its
 * adopted one, so one is always found.
 */
function wayOfKeeper(keeper: KeeperKind): SyncWay {

  // The keys of `WAYS` are the ways, which `Object.keys` types as strings.
  const ways = Object.keys(WAYS) as SyncWay[];

  return ways.find((way) => {
    const row: { readonly listed: KeeperKind; readonly adopted: KeeperKind; readonly unrecorded?: KeeperKind } = WAYS[way];
    return row.listed === keeper || row.adopted === keeper || row.unrecorded === keeper;
  })!;

}

/**
 * The models a sync answers through `answerTouchSync`: the Harmony Touch, which the request rail serves for a sync,
 * skin 99. The Harmony Elite runs the same image and its request channel carries reads alone, since nothing may be
 * written to it, so it is
 * not here, and is refused by its skin besides.
 */
const TOUCH_SYNC_MODELS = ['Harmony Touch'] as const;

/**
 * The name the write paths know a document's model by: the model's own, which a European printing shares with the
 * model it is a printing of, "Harmony 600" for a document that says "Harmony 600 EMEA", skin 73. Asked by the skin
 * the registry chooses for the document's model, as every check after this one asks, and the document's own name
 * where the registry chooses none.
 */
export function writeModelName(model: RecipeModel): string {
  try {
    return capabilitiesOf(chooseByModel(model).skin)?.name ?? model.name;
  } catch (error) {
    if (error instanceof NoFamilyError) return model.name;
    throw error;
  }
}

/**
 * The models a file is put on, by the models of the units the file write may write, `FILE_FAMILY_UNITS`: the list the
 * write path keeps, read rather than copied.
 */
const FILE_SYNC_MODELS: readonly string[] = [...new Set(Object.values(FILE_FAMILY_UNITS).map((unit) => unit.model))];

/**
 * **The one table from a model to the way it is written**, by the model's own name, `writeModelName`: made of the lists
 * the three write paths keep, `CONFIG_WRITE_MODELS`, `FILE_SYNC_MODELS` and `TOUCH_SYNC_MODELS`, read rather than
 * copied, so a model joins it only by joining its path's list. Later entries win, so a model on more than one list goes
 * the Touch's way before the file's, and the file's before flash.
 */
const WAY_OF_MODEL: ReadonlyMap<string, SyncWay> = new Map<string, SyncWay>([
  ...Object.keys(CONFIG_WRITE_MODELS).map((name) => [name, 'flash'] as const),
  ...FILE_SYNC_MODELS.map((name) => [name, 'file'] as const),
  ...TOUCH_SYNC_MODELS.map((name) => [name, 'documents'] as const),
]);

/**
 * The way a model is written by its own name, the libraries' name an adoption record and `ADOPTABLE_MODELS` give it,
 * `WAY_OF_MODEL`; undefined for a model no write path takes.
 */
export function wayOfName(name: string): SyncWay | undefined {
  return WAY_OF_MODEL.get(name);
}

/**
 * Which write path behind `syncDocument` takes a document of the model, by the model's own name, `writeModelName`:
 * the Harmony Touch's answered sync, `TOUCH_SYNC_MODELS`, the file put on a Harmony 300 or 350, `FILE_SYNC_MODELS`, or
 * a write into flash, `CONFIG_WRITE_MODELS`; undefined where none does. The one place this is decided, so
 * `syncDocument`'s refusal and `syncIsBuilt` cannot come apart; both read the lists the write paths already keep, and
 * add none of their own.
 */
export function wayOf(model: RecipeModel): SyncWay | undefined {
  return wayOfName(writeModelName(model));
}

/** Whether a write path behind `syncDocument` takes a document of the model, `wayOf`. */
function writePathTakes(model: RecipeModel): boolean {
  return wayOf(model) !== undefined;
}

/**
 * Whether `syncDocument` syncs a document of this model: a write path takes the model, and a document of it builds.
 * False where `syncDocument` would reject with `NotBuiltError`, and false too where it would take the document and
 * end `refused` in the build because nothing builds for the model yet, as for a Harmony 885. An application asks
 * this before it offers to sync, and passes the document's own `model`.
 *
 * True does not promise that a sync ends `written`: the document is still checked and built, the remote on the cable
 * still has to be the document's model, and every check a write makes still applies. It says only that the sync of
 * this model is there.
 *
 * **A name and a skin of two different models are refused**, "Harmony One" with skin 59, which is the Harmony One EMEA:
 * throws `ModelMismatchError`, as `recipe.create` and `capabilitiesOf` refuse the same pair, with a sentence naming both
 * models and the skin the name goes with. Thrown and not answered false, since such a model names no remote at all, so
 * whether a sync of it is built is no question with an answer; and a boolean has no room for the reason, which is what
 * a person has to be told to correct the document.
 *
 * @privateRemarks
 * The build half is the codec's answer, `capabilitiesOf(...).builds`, asked by the skin the registry chooses for the
 * model, as the recipe toolkit asks for a model's limits; it answers for the bench models, which every model a write
 * path takes is. A model the registry refuses, or one outside the bench models, answers false.
 */
export function syncIsBuilt(model: RecipeModel): boolean {

  // The pair judged first, by the codec's one judgement of it, which `capabilitiesOf` asks before anything else and
  // throws as `ModelMismatchError`; what it answers past that is not needed here.
  capabilitiesOf(model);

  if (!writePathTakes(model)) return false;

  // The skin the build would be chosen by, so the answer is the one the build gives for this document's model. A
  // name and skin the registry refuses build nothing, and a sync of them ends refused.
  let skin: number;
  try {
    skin = chooseByModel(model).skin;
  } catch (error) {
    if (error instanceof NoFamilyError) return false;
    throw error;
  }

  return capabilitiesOf(skin)?.builds ?? false;

}
