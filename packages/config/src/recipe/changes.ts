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
 * **What a change answers at once, and what waits for the check.** One rule for every change of the toolkit, and it
 * turns on what the choice is about:
 *
 * 1. **Whether the choice makes sense in the document is answered at once**, `ChangeRefused`, and the document stays
 *    as it was: `unknown` for a device, a command or a sequence the document does not hold, `invalid` for what makes
 *    no sense on any model, an activity of a type no activity has, a hold beside a held key's pace, a name given
 *    twice, and `over-limit` for more than the model takes.
 * 2. **Whether the remote has the place the choice is for is answered at once.** A place is a part of the remote
 *    itself: a key and each of its presses, a device key, an activity key, the screen, the screens an activity opens
 *    on, a setting of the remote, its language, its favourite channels. Where the model has no such place the change
 *    is refused as **not on this model**, `ChangeRefused` with `not-on-this-model`: a held press on a Harmony One, a
 *    gesture in a device's own map, a screen on a remote without one. Where the model has the place and the build
 *    for it is not written yet, the change answers **not built**, `NotBuiltError`, with the requirement that waits.
 *    So a choice about a part of the remote never enters a document unjudged.
 * 3. **What the choice says about a device, a command or an activity is written, whatever the model.** How a device
 *    is switched and timed, its inputs and states, a command's code and how it is sent, a command taken away, an
 *    activity's power order, its extra steps, its sequences, its mark on the favourite channels, the entries of a
 *    screen, what each shows and the subscreens they open: these are the document's own and the same on every model,
 *    so the change writes them, a person's choice is kept while the build for their model catches up, and a document
 *    moved to another model keeps them. Whether the model's build reads the field yet is `check`'s to list, as
 *    `not-built` with the requirement, and the build refuses it with the same requirement, `NotBuiltError`. **One
 *    thing of this kind is refused at the change**: a value of how one command is sent that is outside the range the
 *    model's build takes for it, `invalid`, with the range in the sentence, `recipe.setDeviceCommand`.
 * 4. **`check` lists what only shows in the whole document or needs a device's definition**: an activity with no
 *    device, two things under one name, a name the screen cannot draw, a command its device does not have, a hold
 *    shorter than one press of the code, a sequence too long for the remote. And it lists everything 1 to 3 would
 *    have answered, with the same codes, for a document that came from somewhere else: opened from a file, moved from
 *    another model, taken over from a remote, copied from a person's library.
 *
 * **Two answers an application acts on differently: not on this model, and not built yet.** What a
 * model cannot do it never offers on that model. What is not built yet it may offer later: a change says so with
 * `NotBuiltError` and the check with the code `not-built`, each carrying the number of the requirement that waits,
 * `requirement`. An application never writes such a number down: it looks the one it was given up in
 * `capabilitiesOf(model).requirements`, which has the requirement's sentence and where it stands on the model, and asks
 * the same list beforehand whether to offer a thing at all.
 *
 * **Two exceptions to the rule, each kept for a reason.** A choice the document has no field for cannot be written,
 * so it answers not built from the change though it is not about a place of the remote: the look, a favourite
 * channel's icon, and a label of its own for a sequence on a screen. And a setting of the remote on a model whose
 * family states no settings, the Harmony 300 and 350 and the Harmony 880 and 885, is written as given where rule 2
 * would answer at once: nothing states which settings those remotes have, so there is nothing to hold the name to, and
 * a document moved from another model keeps its settings on the way. `check` lists such a setting as not built.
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
