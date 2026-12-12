/**
 * The Harmony 300 and 350 built from a recipe, `Family.fromRecipe`: the empty
 * configuration of `empty.ts` when the recipe holds no device and no activity, and otherwise `buildNoScreenSetup`,
 * the route every Harmony 350 setup of ours built from nothing takes.
 *
 * **Which device key each device goes on is the recipe's**, `RecipeDevice.key`: these remotes have a key per device
 * and no screen, and nothing in a recipe written for another family says which key, so a device without one is
 * refused rather than given a place this family would have to invent.
 */
import type { CatalogueSource } from '../../catalogue/catalogue.ts';
import { ComposeError } from '../../shared/core.ts';
import { alwaysSentInputRefusals, commandSendingRefusals, devicePowerRefusals, deviceTimingRefusals } from '../../shared/setup.ts';
import { recipeToBuild, stepsOutsideTheActivity, type BuildRefusal, type Recipe } from '../../recipe/recipe.ts';
import type { RecipeSources } from '../family.ts';
import { buildEmptyNoScreenConfiguration } from './empty.ts';
import { noScreenFavouritesRefusals } from './favourites.ts';
import { NO_SCREEN_SENDING, NO_SCREEN_SENDS, NO_SCREEN_TIMING } from './sends.ts';
import { noScreenInputRefusals, noScreenKeyDelayRefusals } from './activity.ts';
import {
  buildNoScreenSetup,
  chosenKeyRefusals,
  type ComposedNoScreenSetup,
  devicePlaceRefusals,
  type DevicePlace,
  watchTvRefusals,
} from './setup.ts';

export function noScreenFromRecipe(recipe: Recipe, skin: number, sources: RecipeSources): Uint8Array {
  // A field of version 2 no compiled family's build reads yet stops this route as every other, and an
  // activity switched off or with no device is left out as every build leaves it out, `recipeToBuild`.
  recipe = recipeToBuild(recipe, 'the Harmony 300 and 350\'s fromRecipe', 'compiled');
  if (recipe.devices.length === 0 && recipe.activities.length === 0) {
    return buildEmptyNoScreenConfiguration({ skin, builtAt: sources.builtAt }).bytes;
  }
  if (sources.archive === undefined) throw new ComposeError('the Harmony 300 and 350 compose their devices from the catalogue, and no archive was given');

  return noScreenSetupOfRecipe(recipe, skin, sources.archive, sources.builtAt).bytes;

}

/**
 * **A recipe that holds a device composed whole**, the composer's own account with the bytes: the route
 * `noScreenFromRecipe` takes, shared with the toolkit's questions about keys, `noScreenWorkedOutKeys`, so what a
 * question answers is read off the same build a write sends. `recipe` is the one the build reads, `recipeToBuild`'s.
 * Refused, as a `ComposeError` in the words the toolkit's check lists it with, where the person has something to
 * settle first, `noScreenBuildRefusals`.
 */
export function noScreenSetupOfRecipe(
  recipe: Recipe,
  skin: number,
  archive: CatalogueSource,
  builtAt: string,
): ComposedNoScreenSetup {

  // What the person has to settle, refused before anything is composed in the words the toolkit's check lists it with,
  // `noScreenBuildRefusals`.
  const refused = noScreenBuildRefusals(recipe, skin, archive)[0];
  if (refused !== undefined) throw new ComposeError(refused.message);

  // The skin handed in is the one the registry chose this family by, from the model's name where the document states
  // no skin. It is passed on rather than read off the document again, which a document created by name does not hold.
  return buildNoScreenSetup(archive, {
    recipe,
    keys: devicePlacesOf(recipe),
    builtAt,
    skin,
  });

}

/**
 * **What the Harmony 300 and 350's build from `recipe` refuses that only the person can settle**,
 * `Family.buildRefusals`: a device with no device key, the places its key gives the devices, `devicePlaceRefusals`,
 * favourite channels the keypad of `skin` cannot hold, the remote cannot send or the device has no digits for, or on a
 * second device, `noScreenFavouritesRefusals`, Watch TV with no device or two to end in, `watchTvRefusals`, and a key
 * chosen in a device's own map that the printing lacks or a favourite channel takes, `chosenKeyRefusals`; and a
 * person's count for a command that the composer cannot build on its code, `commandSendingRefusals`, a device's power
 * the composer does not take, `devicePowerRefusals`, and a device Watch TV puts on an input whose inputs the composer
 * does not take, `noScreenInputRefusals`, and an input sent every time that cannot be, `alwaysSentInputRefusals`, each
 * judged on `catalogue`'s definitions where given; and a step sending to a device its activity does not use,
 * `stepsOutsideTheActivity`. `recipe` is the one the build reads, the activities that take no
 * part taken out.
 */
export function noScreenBuildRefusals(recipe: Recipe, skin: number, catalogue?: CatalogueSource): BuildRefusal[] {

  const unplaced = recipe.devices
    .filter((device) => device.key === undefined)
    .map((device): BuildRefusal => ({
      owner: { device: device.name },
      code: 'invalid',
      message: `device ${device.name} states no device key, which the Harmony 300 and 350 need for every device`,
    }));

  return [
    ...unplaced,
    ...devicePlaceRefusals(recipe.devices.map((device) => device.name), devicePlacesOf(recipe)),
    ...noScreenFavouritesRefusals(recipe, skin, catalogue),
    ...watchTvRefusals(recipe),
    ...chosenKeyRefusals(recipe, skin),
    ...commandSendingRefusals(recipe, catalogue, { buildsSending: NO_SCREEN_SENDING, sends: NO_SCREEN_SENDS }),
    ...deviceTimingRefusals(recipe, catalogue, { buildsTiming: NO_SCREEN_TIMING }),
    ...noScreenKeyDelayRefusals(recipe, catalogue),
    ...noScreenInputRefusals(recipe, catalogue),
    ...devicePowerRefusals(recipe, catalogue),
    ...alwaysSentInputRefusals(recipe, catalogue),
    // A step sending to a device its activity does not use: these remotes have no subscreen sending to any device, so
    // the family keeps a step to the activity's own devices.
    ...stepsOutsideTheActivity(recipe),
  ];

}

/** Each device's place, as the recipe's device key states it, a short press where it names none. */
function devicePlacesOf(recipe: Recipe): Record<string, DevicePlace> {
  const keys: Record<string, DevicePlace> = {};
  for (const device of recipe.devices) {
    if (device.key !== undefined) keys[device.name] = { place: device.key.place, press: device.key.press ?? 'short' };
  }

  return keys;

}
