/**
 * **What the Harmony 300's and 350's build works out for every key of a document, read off a build of it**,
 * `RecipeKeyBuilder.workedOut`: what the toolkit writes into a device's own map when the device is added and when a
 * person resets its keys, and what the questions hold the document's map against, `documentMaps`, so a key that does
 * what was worked out is marked so.
 *
 * **Why a build and not a map.** The other families state a device's default map from the device's own commands,
 * `FamilyMaps.deviceMap`. On these remotes a device's own map is not the device's alone: its Input key sends the Input
 * of the device on the TV key, and its volume keys the receiver's on the Harmony 350 and the TV key device's on the
 * Harmony 300, which device that is decided over the whole setup by the devices' types and the model, `volumeSource`
 * and `INPUT_KEY` in `keys.ts`. A map of one device's commands cannot say that, and a second account of the composer's
 * rules beside the composer would be two copies of one derivation. So the document is built by the route a write
 * takes, `noScreenSetupOfRecipe`, **with no key stated**, so the composer lays every key out by its own rules, and each
 * key of each device's own map is read back: the list its press calls, through the family's reader `deviceOwnKeys`,
 * tied to the device and command whose sends the composer stored in that list, `ComposedNoScreenSetup.sendLists`.
 * Nothing here lays a key. The activities are left out of that build, since an activity's map binds no place on these
 * remotes and a device's layout reads none of them, so an activity still being put together stops nothing here.
 *
 * **What the answer holds.** A device's places are its printing's keys, each a short press: what the build bound, a
 * command of whichever device the list sends, or nothing where the map has no entry for the key. **A key whose list
 * sends no one command** has no press here and is named with why in `ResolvedOwner.unsaid`: the power key, which
 * switches the device's power, and a favourite key holding a channel, which sends its digits. An activity answers no
 * key. Neither has a screen.
 *
 * **What it costs.** One build per document, which the toolkit keeps for as long as the document exists where no
 * archive is given, `resolvedOf`; a document of three devices builds in about a tenth of a second. **A document the
 * build refuses is refused here**, as a `BuildStopsAnswer`, a `RecipeError`, carrying the build's sentence, since
 * there is nothing built to read; the toolkit's check lists the same problem where the person fixes it, and a takeover
 * still assembling its document compares no keys, as for a model whose keys are not built.
 *
 * Measured on builds of ours of the Harmony 350's test setup's devices: every key of every device's own map calls a
 * list one device's command was stored in but the power key and the favourite keys holding channels,
 * `packages/config/test/families/harmony-300-350/noscreenkeyanswers.test.ts`. Which architectures: the Harmony 300 and
 * 350, whose family this is.
 */
import type { CatalogueSource } from '../../catalogue/catalogue.ts';
import { parse } from '../../container/gspm.ts';
import {
  BuildStopsAnswer,
  favouriteChannel,
  RecipeError,
  recipeToBuild,
  type Recipe,
  type RecipeKeyAction,
} from '../../recipe/recipe.ts';
import { ComposeError } from '../../shared/core.ts';
import { NotBuiltError } from '../../support/contract.ts';
import type { ResolvedKey, ResolvedMaps, ResolvedOwner } from '../maps.ts';
import { deviceOwnKeys } from './devices.ts';
import { statedFavourites } from './favourites.ts';
import { noScreenSetupOfRecipe } from './fromrecipe.ts';
import { FAVOURITE_SCANS, POWER_SCAN } from './keys.ts';
import { NO_SCREEN_KEYS_BY_SKIN } from './recipekeys.ts';

/** The stamp a question's build is given: nothing a key does depends on when a configuration was built. */
const ASKED_AT = '2000-01-01T00:00:00';

/** One device and command a list sends, by the names the document gives them. */
interface Sent {
  readonly device: string;
  readonly command: string;
}

/** Why the power key answers no press: what the build binds there is the device's power, not a command of it. */
const POWER_WHY = 'the build binds this key to the device\'s own power: its power step where the device\'s power is a '
  + 'toggle, and otherwise a switch between on and off, which no one command states';

/** Why a key answers no press where its list sends no one command, and it is neither the power key nor a favourite. */
const OTHER_WHY = 'the build binds this key to a list that sends no one command of a device';

/**
 * Every owner of `document` with what the build lays on each key of a device's own map with no key stated, read off
 * that build for the printing of `skin`, `catalogue` serving the devices' definitions: the family's
 * `RecipeKeyBuilder.workedOut`, as the module docstring says. The devices and activities in the document's order, which
 * is how the toolkit finds an owner's answer.
 */
export function noScreenWorkedOutKeys(document: Recipe, skin: number, catalogue: CatalogueSource): ResolvedMaps {

  const printing = NO_SCREEN_KEYS_BY_SKIN[skin];
  if (printing === undefined) throw new RecipeError(`a Harmony 300 or 350 of skin ${skin} names no key a device's map binds`);

  // An activity's map binds no place on these remotes and neither owner has a screen, so an activity is its name alone.
  const activities = document.activities.map((activity): ResolvedOwner => ({
    ...(activity.id === undefined ? {} : { id: activity.id }),
    name: activity.name,
    keys: [],
    screen: { items: [], isDefault: true },
  }));

  // Nothing to build where the document holds no device: there is no device's map to read.
  if (document.devices.length === 0) return { devices: [], activities };

  // The layout alone: no key stated and no activity, which binds no place of a device's map.
  const bare: Recipe = {
    ...document,
    devices: document.devices.map((device) => {
      const { keys: _keys, ...rest } = device;
      return rest;
    }),
    activities: [],
  };
  const built = builtFor(bare, skin, catalogue);
  const c = parse(built.bytes);

  // Each list a composed command was stored in, turned round: the device and command it sends.
  const sentBy = new Map<number, Sent[]>();
  for (const [device, commands] of built.sendLists) {
    for (const [command, list] of commands) sentBy.set(list, [...(sentBy.get(list) ?? []), { device, command }]);
  }

  const groupOf = new Map(built.composed.map((one) => [one.name, one.group]));
  const favouriteScans = FAVOURITE_SCANS[skin] ?? [];

  const devices = document.devices.map((device): ResolvedOwner => {

    const group = groupOf.get(device.name);
    // Every device of a document built from nothing is composed, so a group is always found; a device not composed has
    // no map to read, which is the build's fault and not the document's.
    if (group === undefined) throw new RecipeError(`${device.name} was not composed, so its keys cannot be read off the build`);

    const laid = deviceOwnKeys(c, group) ?? [];
    const channels = (statedFavourites(document).find((one) => one.device === device.name)?.channels ?? []).map(favouriteChannel);
    const keys: ResolvedKey[] = [];
    const unsaid = new Map<string, string>();

    for (const place of printing) {

      const entry = laid.find((one) => one.scan === place.scan);
      if (entry === undefined) {
        keys.push(resolvedKey(place.key, { nothing: true }, true));
        continue;
      }

      const sent = sentBy.get(entry.list);
      if (sent === undefined) {
        unsaid.set(place.key, whyUnsaid(place.scan, favouriteScans, channels));
        continue;
      }

      // Where two commands of a device share a list, the one the composer laid on the key by name, then the device's
      // own, then the first: each sends the same code, so any is true of the key, and the laid one is the name a build
      // gives it again.
      const named = sent.find((one) => one.command === entry.command)
        ?? sent.find((one) => one.device === device.name)
        ?? sent[0]!;
      keys.push(resolvedKey(place.key, { device: named.device, command: named.command }, true));

    }

    return {
      ...(device.id === undefined ? {} : { id: device.id }),
      name: device.name,
      keys,
      screen: { items: [], isDefault: true },
      ...(unsaid.size === 0 ? {} : { unsaid }),
    };

  });

  return { devices, activities };

}

/**
 * The document built for `skin` by the route a write takes, the activities that take no part left out as every build
 * leaves them, or the refusal in the build's own words as a `BuildStopsAnswer`, a `RecipeError`: a question has
 * nothing to answer from a document its build refuses, and the check lists the same problem where it can be fixed.
 */
function builtFor(document: Recipe, skin: number, catalogue: CatalogueSource): ReturnType<typeof noScreenSetupOfRecipe> {
  try {
    const recipe = recipeToBuild(document, 'the Harmony 300 and 350\'s keys', 'compiled');
    return noScreenSetupOfRecipe(recipe, skin, catalogue, ASKED_AT);
  } catch (error) {
    if (!(error instanceof ComposeError) && !(error instanceof NotBuiltError)) throw error;
    throw new BuildStopsAnswer(`the keys of a ${document.model.name} are read off a build of the document, and the build stops: ${error.message}`);
  }
}

/** One short press of a key, doing `action`. */
function resolvedKey(key: string, action: RecipeKeyAction, isDefault: boolean): ResolvedKey {
  return {
    key,
    surface: 'keypad',
    press: 'short',
    action,
    isDefault,
  };
}

/**
 * Why a key whose list sends no one command answers no press: the power key's own reason, a favourite key's channel by
 * its place among the printing's favourite keys, `FAVOURITE_SCANS`, and otherwise the plain one.
 */
function whyUnsaid(scan: number, favouriteScans: readonly number[], channels: readonly string[]): string {

  if (scan === POWER_SCAN) return POWER_WHY;

  const channel = channels[favouriteScans.indexOf(scan)];
  if (channel !== undefined) return `the build puts favourite channel ${channel} on this key, which the device's favourite channels state`;

  return OTHER_WHY;

}
