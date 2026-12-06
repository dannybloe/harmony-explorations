/**
 * The second kind of family, plan 013 decision 1: a remote that assembles its configuration itself from
 * documents it is given, where a compiled family, `Family` in `family.ts`, builds the one container the remote
 * is written with. The Harmony Touch is the one document family, `families/harmony-touch/family.ts`; the hubs and the
 * later remotes Logitech's templates file beside it would be the next.
 *
 * **Kept apart from `Family` on purpose.** Every member of a compiled family takes a container, and a set of
 * documents has none, so the Touch put behind `Family` would be a family of members that refuse. What the two
 * kinds share is below either interface: the setup a build starts from, the infrared definitions, the catalogue
 * and the archive. Neither interface names the other's internals, and this one names none of the Touch's: a
 * document family states its own types through `DocumentTypes`, so a caller holding a family of this kind gets
 * the Touch's types when it holds the Touch's family and nothing it could mistake for them otherwise.
 *
 * **Small by intent**: the members a caller choosing by model needs to build, change, read and check a remote's
 * documents, the registry's `familyOfModel`, and not a re-export of the family's folder. A composer of one
 * document stays in the family's own modules, where its tests are.
 */

import type { CatalogueSource } from '../catalogue/catalogue.ts';
import type { BuildRefusal, Recipe, RecipeSendingValue, SendingRanges } from '../recipe/recipe.ts';
import type { Takeover, TakeoverDocuments } from '../recipe/takeover.ts';
import type { TakeoverChoices, TakenOver } from '../recipe/takenover.ts';
import type {
  addActivity,
  addDevice,
  ChangeRefused,
  create,
  inputs,
  setDevice,
} from '../recipe/toolkit.ts';

/** The toolkit's functions a document family's takeover makes its document with, `DocumentFamily.takeover`. */
export interface DocumentTakeoverTools {
  readonly create: typeof create;
  readonly addDevice: typeof addDevice;
  readonly setDevice: typeof setDevice;
  readonly addActivity: typeof addActivity;
  readonly inputs: typeof inputs;
  readonly ChangeRefused: typeof ChangeRefused;
}
import type { FamilyMaps } from './maps.ts';
import type { FamilySettings } from './settings.ts';

/** The types a document family works in, each the family's own. */
export interface DocumentTypes {
  /** A set of the remote's documents, the whole set a remote holds or is to be given. */
  readonly documents: unknown;
  /** A setup the family builds from, as its own reader of a setup file gives it. */
  readonly setup: unknown;
  /** What building from a setup takes besides the setup: an archive, an account. */
  readonly sources: unknown;
  /** A device as a description states it. */
  readonly device: unknown;
  /** An activity as a description states it. */
  readonly activity: unknown;
  /** What to take out: devices and activities, by the ids the documents give them. */
  readonly removal: unknown;
  /** Favourites as a description states them. */
  readonly favourites: unknown;
  /** A picture of ours that goes with the documents, at the address the remote asks for it. */
  readonly picture: unknown;
  /** The remote's settings as a description states them. */
  readonly settings: unknown;
  /** The documents read: what the remote will do with them. */
  readonly configuration: unknown;
  /** One thing the check finds the remote would refuse or ignore. */
  readonly finding: unknown;
}

/**
 * A family whose remotes are given documents. Every change returns the whole set, the
 * documents it changed in place of the ones it was given and every other as given, so a caller never merges.
 * Each member refuses what the family's composer or reader refuses, with that refusal.
 *
 * @privateRemarks
 * Plan 013 decision 1.
 */
export interface DocumentFamily<T extends DocumentTypes = DocumentTypes> {
  readonly kind: 'document';
  /** For a refusal or a report: the models this family serves, as a person names them. */
  readonly name: string;
  /** A setup file read and checked, refused where it is not one this family builds from. */
  readSetup(json: unknown): T['setup'];
  /** The documents built from a setup alone, with no document of Logitech's as input. */
  build(setup: T['setup'], sources: T['sources']): T['documents'];
  /**
   * The pictures of ours a set built from a setup carries beside its documents, at the addresses the documents make
   * the remote ask for them: a build is the documents and these together.
   *
   * @privateRemarks
   * plan 014.
   */
  buildPictures(setup: T['setup']): readonly T['picture'][];
  /** The configuration with no device and no activity, made from the documents a remote holds. */
  empty(documents: T['documents']): T['documents'];
  /** The documents with a device of ours added. */
  withDevice(documents: T['documents'], device: T['device']): T['documents'];
  /** The documents with an activity of ours added. */
  withActivity(documents: T['documents'], activity: T['activity']): T['documents'];
  /** The documents with devices and activities taken out, with everything that names them. */
  without(documents: T['documents'], removal: T['removal']): T['documents'];
  /** The documents with favourites composed from a description, and the pictures of ours they ask for. */
  withFavourites(documents: T['documents'], favourites: T['favourites']): { readonly documents: T['documents']; readonly pictures: readonly T['picture'][] };
  /** The documents with the remote's settings changed as a description says. */
  withSettings(documents: T['documents'], settings: T['settings']): T['documents'];
  /** The documents read as the remote reads them. */
  read(documents: T['documents']): T['configuration'];
  /** What the remote would refuse in the documents, empty where a sync may deliver them. */
  check(documents: T['documents']): readonly T['finding'][];
  /**
   * The family's maps, `maps.ts`: the same interface a compiled family carries, `Family.maps`, so the
   * places, the default maps and their resolving are asked the same way of every model. Absent where the family states
   * none yet, as the Harmony Touch's family does.
   *
   * @privateRemarks
   * decision 43.
   */
  readonly maps?: FamilyMaps;
  /**
   * The remote's own settings a document may state, `settings.ts`: the same interface a compiled family carries,
   * `Family.settings`, so which settings a model has is asked the same way of every model. Absent where the family's
   * build reads none from a document.
   *
   * @privateRemarks
   * R47.
   */
  readonly settings?: FamilySettings;
  /**
   * What the build from a recipe refuses that only the person can settle, `BuildRefusal`, and the notes beside it: the
   * same member a compiled family carries, `Family.buildRefusals`, so `check` asks it the same way of every model.
   *
   * @privateRemarks
   * R78.
   */
  readonly buildRefusals?: (
    recipe: Recipe,
    skin: number,
    catalogue: CatalogueSource | undefined,
  ) => readonly BuildRefusal[];
  /**
   * **Whether the family's build from a recipe builds a device's favourite channels**, `Recipe.favourites`: the same
   * member a compiled family carries, `Family.buildsFavourites`, so the toolkit's change of them asks it the same way of
   * every model. True on the Harmony Touch's, whose build writes them into its three favourites documents. Absent where
   * the build writes none. The question is the registry's, `buildsFavourites`.
   *
   * @privateRemarks
   * R45.
   */
  readonly buildsFavourites?: true;
  /**
   * **Whether the family's build from a recipe draws an activity's own icon**, `RecipeActivity.icon`: the same member a
   * compiled family carries, `Family.buildsActivityIcons`. True on the Harmony Touch's, whose build draws it into the
   * activity's own picture and its twin and names them in the activity list. The question is the registry's,
   * `buildsActivityIcons`.
   *
   * @privateRemarks
   * R27; decision 49.
   */
  readonly buildsActivityIcons?: true;
  /**
   * **Which of a person's values of how one command is sent the family's build from a recipe builds**, version 2's
   * `RecipeSending`: the same member a compiled family carries, `Family.buildsSending`, so the reader's table of who
   * reads what, `VERSION_TWO`, the guard over it and `check` ask it the same way of every model. The Harmony Touch's
   * states `holdMs` alone, written as the `Duration` of each step of the device's own lists that sends the command, and
   * its build refuses a hold on a command a key, a screen entry, a sequence, an activity's own step or a channel's digit
   * also sends, since no `Duration` reaches the engine there, `families/harmony-touch/hold.ts`. A value it does not
   * state is refused as not built. The question is the registry's, `buildsSending`.
   *
   * @privateRemarks
   * R89.
   */
  readonly buildsSending?: readonly RecipeSendingValue[];
  /**
   * **How far each value of `buildsSending` may go**, `SendingRange`: the same member a compiled family carries,
   * `Family.sendingRanges`, so a change and an application ask it the same way of every model. The Harmony Touch's
   * states none: nothing read in its engine puts a ceiling on a hold, so its hold has the reader's floor alone.
   *
   * @privateRemarks
   * R89.
   */
  readonly sendingRanges?: SendingRanges;
  /**
   * **The languages a document of this family may state for the remote's own words**, English first: the same member a
   * compiled family carries, `Family.languages`, so which languages a model takes is asked the same way of every model.
   * The Harmony Touch's are the languages its firmware has the screens' words in, written in Latin letters, and its build
   * writes the one a document states into the Context, `families/harmony-touch/language.ts`. Absent where the family's
   * build writes no language.
   *
   * @privateRemarks
   * R94; decision 49.
   */
  readonly languages?: () => readonly string[];
  /**
   * **A setup made with other software, taken over from the documents a remote holds**: what `beginTakeover` and
   * `finishTakeover` ask where they are given documents, so an application calls the same two functions for every model.
   * `begin` reads the documents into a takeover that keeps them, `Takeover.documents`; `finish` makes the document of
   * version 2 from them and the person's choices, with what it could not carry. Absent where the family takes nothing
   * over yet.
   *
   * **`finish` is handed the toolkit it makes the document with**, `DocumentTakeoverTools`, rather than importing it:
   * the toolkit stands on the recipe's reader, which stands on the registry, which holds the family, so a family
   * module that loaded the toolkit itself would close that circle and find the recipe's classes not yet made.
   *
   * @privateRemarks
   * R83; decision 50.
   */
  readonly takeover?: {
    begin(documents: TakeoverDocuments): Takeover;
    finish(
      takeover: Takeover,
      choices: TakeoverChoices,
      tools: DocumentTakeoverTools,
    ): TakenOver;
  };
}
