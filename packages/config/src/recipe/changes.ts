/**
 * **What every change of a document shares, whoever makes it**: the refusal a change ends in, the document a change
 * returns, a device found by its id, and the definition kept of a device a search fetched.
 *
 * **Why a module of its own.** The toolkit, `toolkit.ts`, changes a document, and so does a person's device library,
 * `library.ts`, which puts an entry onto one. The toolkit is the `recipe` namespace of the main entry, so whatever it
 * exports is public, and the library cannot take a helper from it without that helper becoming a public name. A copy
 * kept in the library instead drifts, as two copies do: a refusal of a document that no longer reads would name
 * "device 3" from one and the device by its name from the other. So the helpers are here once, both modules import
 * them, and neither namespace gains a name: the toolkit passes on the refusal and its reason alone, which are public.
 *
 * `Place` and `DeviceId` stay the toolkit's, with the other addresses, and are imported here as types only, which
 * are erased, so the two modules do not load each other.
 *
 * Generic: nothing here is true of one remote and not another.
 */
import type { CarriedDevice } from '../catalogue/search.ts';
import { copyOf } from '../support/copy.ts';
import {
  readRecipe,
  RecipeError,
  type Recipe,
  type RecipeDefinition,
  type RecipeDevice,
} from './recipe.ts';
import type { DeviceId, Place } from './toolkit.ts';

/**
 * Why a change is refused: `unknown`, it names something the document does not hold; `over-limit`, it would put more
 * on the model than the model takes; `invalid`, what it was given makes no sense, or would leave the document naming
 * what is gone; `not-on-this-model`, the model does not have the thing at all, as its family's places or its
 * capabilities say: a held press on a Harmony One, a gesture in a device's own map, a screen on a remote without one.
 *
 * **Not on this model is not "not built"**: a function nobody has written refuses as `NotBuiltError`, naming the
 * requirement it waits on, and an application may offer it later; what a model lacks it never offers on that model.
 */
export type RefusalReason = 'unknown' | 'over-limit' | 'invalid' | 'not-on-this-model';

/**
 * A change that cannot be made, `RefusalReason`. The document is as it was, since nothing changes in place.
 */
export class ChangeRefused extends RecipeError {
  readonly reason: RefusalReason;
  readonly place: Place;

  constructor(reason: RefusalReason, place: Place, message: string) {
    super(message);
    this.name = 'ChangeRefused';
    this.reason = reason;
    this.place = place;
  }
}

/**
 * **A change's new document, checked and of its own.** Checked as `readRecipe` checks a document read off disk, so a
 * change never returns a document that would not open again, and what the reader refuses, a pause that is no whole
 * number, a timing member the catalogue has no name for, a power order that misses a device, is refused here as
 * `invalid` at `place`, the one reading of what a recipe may hold rather than a second copy of its rules. Then copied
 * whole, so the returned document shares no object with the document given or with anything a caller passed in: a
 * caller changing one never sees it in the other.
 */
export function finished(next: Recipe, place: Place): Recipe {
  try {
    readRecipe(next);
  } catch (error) {
    if (error instanceof RecipeError) throw new ChangeRefused('invalid', place, inWords(error.message, next));
    throw error;
  }
  return copyOf(next);
}

/**
 * **The reader's sentence in a person's words.** The reader reads a file, where a position is all there is, so it says
 * "device 3's timing"; a person changing a document gave an id and sees names, so the position becomes the device's
 * name, an activity's sequence by its position its name, and favourites by their position the device that holds them.
 * And where the reader says a field stating nothing "is said by leaving it out", a file's way of putting it, the person
 * is told what the document holds instead. A sentence naming no position is left as it is.
 */
function inWords(message: string, document: Recipe): string {
  return message
    .replace(/^device ([0-9]+)\b/, (all, n: string) => document.devices[Number(n) - 1]?.name ?? all)
    .replace(/^activity ([0-9]+)\b/, (all, n: string) => {
      const activity = document.activities[Number(n) - 1];
      return activity?.id === undefined ? all : `activity ${activity.id}`;
    })
    .replace(/^activity (.+?)'s sequence ([0-9]+)\b/, (all, owner: string, n: string) => {
      const sequence = document.activities.find((one) => one.name === owner)?.sequences?.[Number(n) - 1];
      return sequence === undefined ? all : `activity ${owner}'s sequence ${sequence.name}`;
    })
    .replace(/^favourites ([0-9]+)\b/, (all, n: string) => {
      const held = document.favourites?.[Number(n) - 1];
      return held === undefined ? all : `${held.device}'s favourites`;
    })
    .replace(/ states nothing, which is said by leaving it out$/, ' states nothing, and a document states a record only where it holds something')
    .replace(/ is empty, which is said by leaving it out$/, ' is empty, and a document states a list only where it holds something');
}

/** The device with an id, or the refusal naming it. */
export function deviceOf(document: Recipe, id: DeviceId): RecipeDevice {
  const found = document.devices.find((one) => one.id === id);
  if (found === undefined) throw new ChangeRefused('unknown', { kind: 'device', device: id }, `the document holds no device ${id}`);
  return found;
}

/**
 * The definition a document keeps of a device given, `RecipeDefinition`: its record and commands as fetched, the
 * source the device came from, `CarriedDevice.source`, and the release it was fetched at where the source states one,
 * which `addDevice` and `refreshDevice` both write. Built member by
 * member, so a source stated inside what was given is not the one kept: the search's word for where it fetched is.
 */
export function keptDefinition(carried: CarriedDevice): RecipeDefinition {
  return {
    record: carried.definition.record,
    commands: carried.definition.commands,
    source: carried.source,
    ...(carried.release === undefined ? {} : { release: carried.release }),
  };
}
