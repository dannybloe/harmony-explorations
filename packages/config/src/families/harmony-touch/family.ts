/**
 * The Harmony Touch as a document family: the members a caller choosing by model needs,
 * `DocumentFamily` in `families/document.ts`, each the module of this folder that already does the work. Nothing
 * here composes or reads anything itself; a member is the folder's own function, with the documents it changed
 * put back into the set.
 *
 * **Why the object sits here and not in `families/`.** It is assembled from this folder's modules alone, the
 * Touch's code stays in this folder, and `families/` holds the compiled families, whose rules,
 * `generic.test.ts`'s among them, are about containers. The registry imports it from here, as it imports each
 * compiled family from its own folder.
 */
import type { CatalogueSource } from '../../catalogue/catalogue.ts';
import type { DocumentFamily } from '../document.ts';
import { ourActivityPicture } from './activitypicture.ts';
import { touchAlwaysSendRefusals, touchHeldNameRefusals } from './archivedevice.ts';
import { refusalsBeforeASync, type Finding } from './check.ts';
import {
  ComposeRefusal, composeTouchActivity, composeTouchDeviceOfRow, withTouchActivity, withTouchDevice, type OwnActivity,
  type RowDevice,
} from './compose.ts';
import type { SyncDocuments } from './documents.ts';
import { emptyTouchDocuments } from './empty.ts';
import { composeTouchFavourites, type OwnFavourites, type OwnPicture } from './favourites.ts';
import { stepsOutsideTheActivity, type Recipe } from '../../recipe/recipe.ts';
import { buildTouchDocuments, ourBackground, readTouchDocument, touchHoldRefusals, type TouchAccount } from './fromnothing.ts';
import { touchLanguages } from './language.ts';
import { readConfiguration, type Configuration } from './read.ts';
import { withoutTouchEntries, type TouchRemoval } from './remove.ts';
import { composeTouchSettings, TOUCH_SETTINGS, type OwnSettings } from './settings.ts';
import { TOUCH_TAKEOVER } from './takeover.ts';
import {
  backgroundColourOf,
  TOUCH_MAPS,
  touchFavouritesRefusals,
  touchFavouritesShownNote,
  touchOpeningRefusals, touchPresslessRefusals, touchTypeRefusals,
} from './recipemaps.ts';

/** The Harmony Touch's own types, as `DocumentFamily` asks for them. */
export interface TouchTypes {
  readonly documents: SyncDocuments;
  /**
   * A document of version 2: the one shape every model shares, with no block of the Touch's own.
   *
   * @privateRemarks
   * The infrared archive.
   */
  readonly setup: Recipe;
  /** The device archive, `archiveAt` on Node, and the account's own fields, which a document never holds. */
  readonly sources: { readonly archive: CatalogueSource; readonly account: TouchAccount };
  /** A device of ours in the rhythm table's terms, as `packages/remote/touch-devices/` holds one. */
  readonly device: RowDevice;
  readonly activity: OwnActivity;
  readonly removal: TouchRemoval;
  readonly favourites: OwnFavourites;
  readonly picture: OwnPicture;
  readonly settings: OwnSettings;
  readonly configuration: Configuration;
  readonly finding: Finding;
}

/**
 * The Harmony Touch's family. `withDevice` composes through `composeTouchDeviceOfRow`; `without` is the general removal, `remove.ts`, which takes out everything naming what it
 * removes, where `withoutTouchDevice` and `withoutTouchActivity` refuse a device or an activity something names.
 * `withFavourites` gives the favourites documents keyed by their addresses beside the six, and `check` is the gate
 * the answerer runs before a sync, `refusalsBeforeASync`.
 *
 * @privateRemarks
 * `composeTouchDeviceOfRow` is the form every device of ours on the bench took.
 */
export const HARMONY_TOUCH_FAMILY: DocumentFamily<TouchTypes> = {
  kind: 'document',
  name: 'the Harmony Touch',
  // A document of version 2; one of the earlier form, with the Touch's own block, is refused naming the converter.
  readSetup: (json) => readTouchDocument(json),
  build: (setup, sources) => buildTouchDocuments(setup, sources),
  buildRefusals: (recipe, _skin, catalogue) => [
    ...touchFavouritesRefusals(recipe, catalogue),
    ...touchOpeningRefusals(recipe),
    // An activity of a type the composer has no measured group for, as the build refuses it.
    ...touchTypeRefusals(recipe),
    ...touchFavouritesShownNote(recipe),
    // Two codes held as pulses whose names differ only in case, which the device's record refuses, `touchCommandKey`.
    ...touchHeldNameRefusals(recipe),
    // An input sent every time that the engine cannot be made to send so, as the build refuses it.
    ...touchAlwaysSendRefusals(recipe, catalogue),
    // A step sending to a device its activity does not use, as the build refuses it: whether the Touch's firmware
    // takes one is not read.
    ...stepsOutsideTheActivity(recipe),
    // A command held for a time that something other than its device's own lists also sends, as the build refuses it.
    ...touchHoldRefusals(recipe, catalogue),
    // A key held or pressed twice whose press the document leaves doing nothing, as the build refuses it.
    ...touchPresslessRefusals(recipe),
  ],
  // A command's hold, written as the Duration of each step of its device's own lists that sends it, `hold.ts`; the
  // other values of how one command is sent have no form per command in the documents.
  buildsSending: ['holdMs'],
  // The favourite channels of the device the favourites activity tunes, written into the three favourites documents.
  buildsFavourites: true,
  // An activity's own icon, drawn into the activity's picture and its twin, which its activity list entry names.
  buildsActivityIcons: true,
  // The languages a document may state for the screens' own words, the firmware's files in Latin letters, written
  // into the Context's language.
  languages: touchLanguages,
  // Our background and its small twin, which every set of ours names in its Settings whatever the setup: the picture
  // of ours, or the one colour the document states for it, the same reading the build of Settings takes. Then the
  // picture and twin of each activity stating its own icon, each address once, since two activities of one icon name
  // one picture.
  buildPictures: (setup) => {
    const background = ourBackground(backgroundColourOf(setup));
    const pictures: OwnPicture[] = [
      { uri: background.addresses.picture, png: background.picture },
      { uri: background.addresses.twin, png: background.twin },
    ];

    for (const activity of setup.activities) {
      if (activity.icon === undefined) continue;

      const drawn = ourActivityPicture(activity.icon);
      if (pictures.some((one) => one.uri === drawn.addresses.picture)) continue;

      pictures.push({ uri: drawn.addresses.picture, png: drawn.picture }, { uri: drawn.addresses.twin, png: drawn.twin });
    }

    return pictures;
  },
  empty: (documents) => emptyTouchDocuments(documents),
  withDevice: (documents, device) => ({ ...documents, ...withTouchDevice(documents, composeTouchDeviceOfRow(device)) }),
  withActivity: (documents, activity) => ({ ...documents, ...withTouchActivity(documents, composeTouchActivity(activity, documents)) }),
  without: (documents, removal) => ({ ...documents, ...withoutTouchEntries(documents, removal) }),
  withFavourites: (documents, favourites) => {
    const composed = composeTouchFavourites(favourites, documents);
    return { documents: { ...documents, ...composed.documents }, pictures: composed.pictures };
  },
  withSettings: (documents, settings) => {
    if (documents.Settings === undefined) throw new ComposeRefusal('the documents hold no Settings to change');
    return { ...documents, Settings: composeTouchSettings(settings, documents.Settings) };
  },
  read: (documents) => readConfiguration(documents),
  check: (documents) => refusalsBeforeASync(documents),
  // Its places and default maps, `recipemaps.ts`, which `resolveMaps` puts a document's choices over.
  // **Read when asked, not when this object is made**: `recipemaps.ts` reaches the registry, which loads this module,
  // so a program that loads `recipemaps.ts` first meets this object before `TOUCH_MAPS` is set, and a plain member
  // would stop the load with a reference error.
  get maps() {
    return TOUCH_MAPS;
  },
  // The settings a document may state, the rows a Settings of ours writes with their kinds and Logitech's defaults,
  // `settings.ts`; read when asked, as the maps are, so the order modules load in cannot meet it unset.
  get settings() {
    return TOUCH_SETTINGS;
  },
  // A setup made with Logitech's software taken over from the documents the remote holds, `takeover.ts`; read when
  // asked, as the maps are, since that module reaches the toolkit and through it the registry.
  get takeover() {
    return TOUCH_TAKEOVER;
  },
};
