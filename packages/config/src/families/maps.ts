/**
 * **The maps a family carries**: the data interface both kinds of family state, so that what a key does
 * is derived once per family and asked the same way of every model. A compiled family, `Family.maps`, and a document
 * family, `DocumentFamily.maps`, carry the same four members; the lookup by model is `mapsOfModel` in `registry.ts`.
 *
 * **What a family states, and why these four.** The keys a person can press are the model's, so the family names its
 * **places**, every key, pad place and gesture, with the presses each has and whose map can bind it. Which of a
 * device's commands a remote can be given is the family's too, since each family writes codes its own way, so the
 * family answers the **commands** it would carry. A new device arrives with a sensible map that a person reviews, so
 * the family derives the **default map of a device** from those commands, and the **default map of an activity** from
 * the default maps of its devices and the roles they have. That last one reads the devices' default maps and never their
 * resolved ones: a person's change to a device's own key changes no activity, because an activity and device mode are
 * two maps of the same keypad, authored separately, `reference/how-a-harmony-works.md`.
 *
 * **A default map is worked out once, and then it is the document's.** A button keeps what it was given until the
 * person changes it, so the toolkit writes a device's whole map into the document when the device is added, and an
 * activity's when the activity is made, `workedOutMaps`; a person asks for it again by resetting the keys. Nothing works
 * a key out after that: a command taken away, a catalogue entry changed or a device joining an activity moves no key.
 *
 * **What a family does not state is resolve.** Reading the document's maps, each entry marked as the worked out one or
 * not, is the same work on every model, so it is written once, here, `resolveMaps`, over the four members; the build and
 * the questions both call it, so what an application is shown is what is built. A key the document leaves out does
 * nothing. A member on each family would be a second copy of the same reading.
 *
 * **Everything is in words and names**, never in a family's own numbers: a key by Logitech's word for it, as the
 * model's drawing names it (`VolumeMute`, `Number1`, `SwipeUp`), a command by its name in the device's definition, a
 * device by its name in the document. The family turns a word into its own number when it builds.
 *
 * Generic: nothing here is true of one remote and not another. Which families implement the interface is each family's
 * `maps`; the Harmony One's is `families/harmony-one/recipemaps.ts`.
 */
import type { CatalogueSource } from '../catalogue/catalogue.ts';
import type { ActivityRoleName } from '../compose/activityroles.ts';
import {
  RecipeError,
  removedCommands,
  type Recipe,
  type RecipeActivity,
  type RecipeDevice,
  type RecipeKey,
  type RecipeKeyAction,
  type RecipePress,
  type RecipeChannelEntry,
  type RecipeScreenCommand,
  type RecipeSubscreenEntry,
} from '../recipe/recipe.ts';

// ---------------------------------------------------------------------------------------------------
// What a family states
// ---------------------------------------------------------------------------------------------------

/**
 * Where a place is on the remote: the keypad's keys, the number pad a screen draws, a gesture on a touch surface, or a
 * touch key, a key of a touch panel beside a screen, such as the Harmony One's page strips at each side of its screen
 * and the two keys below it, which its drawing and `reference/remotes/harmony-one/keys.md` call touch keys.
 * A pad place is a key all the same, named as the keypad's digits are, so one choice of a key works on a model whose
 * digits are keys and on one whose digits are drawn.
 */
export type MapSurface = 'keypad' | 'pad' | 'gesture' | 'touch';

/**
 * Whose map can bind a place: a device's own, device mode's, an activity's, or both; or `remote`, neither, where no
 * device's or activity's map binds the place and the configuration binds it outside those maps, as the Harmony One's
 * Off key and the keys around its screen are, `reference/architectures/harmony-one/compiler.md`. `resolveMaps` answers
 * a `remote` place for no owner, since no owner's map says what it does; `places` still lists it, with `built` false and
 * why.
 */
export type MapBinder = 'device' | 'activity' | 'both' | 'remote';

/**
 * One place of a model, `FamilyMaps.places`: its word, where it is, the presses it has, whose map binds it, and whether
 * the family builds a choice on it. A place that is on the remote and takes no choice, a key a model's own screens
 * bind, is listed with `built` false and the reason, so an application can show it and say why it cannot be changed.
 */
export interface MapPlace {
  /** Logitech's word for the key, as the model's drawing names it. */
  readonly key: string;
  readonly surface: MapSurface;
  /** The presses this place has on this model, the short press first. */
  readonly presses: readonly RecipePress[];
  readonly boundBy: MapBinder;
  readonly built: boolean;
  /** Why a person's choice is not built on it, where `built` is false. */
  readonly why?: string;
}

/**
 * One command of a device's definition as the family answers it, `FamilyMaps.commands`: its name, and whether the
 * family carries it, that is whether a configuration of the family can send it. A command the family cannot carry is
 * still listed, since a default map is laid out over every command and one left out leaves its place to the next.
 */
export interface MapCommand {
  readonly name: string;
  readonly carried: boolean;
}

/** One place and press of a device's default map: the device's own command it sends, and the label a pad shows. */
export interface DeviceMapBinding {
  readonly key: string;
  readonly press: RecipePress;
  readonly command: string;
  readonly label?: string;
}

/**
 * One entry of a screen list as a family derives it: a command, labelled with its own name where no label is given,
 * or an entry the remote acts on itself and that sends nothing, such as one that opens the number pad, by the name
 * the family gives that action.
 */
export type DeviceMapEntry =
  | { readonly command: string; readonly label?: string }
  | { readonly label: string; readonly client: string };

/** A device's default map: its bindings, unbound places left out, and its screen list in order. */
export interface DeviceMap {
  readonly keys: readonly DeviceMapBinding[];
  readonly screen: readonly DeviceMapEntry[];
}

/** One place and press of an activity's default map: a command of one of its devices. */
export interface ActivityMapBinding extends DeviceMapBinding {
  readonly device: string;
}

/**
 * One entry of an activity's or a resolved screen list: a device's command, one of the activity's sequences by its
 * name, an entry the remote acts on itself, or a channel tuned through a device, which only a document states.
 */
export type MapScreenEntry =
  | RecipeScreenCommand
  | { readonly sequence: string; readonly label?: string }
  | { readonly label: string; readonly client: string }
  | RecipeSubscreenEntry
  | RecipeChannelEntry;

/** An activity's default map: its bindings, unbound places left out, and its screen list in order. */
export interface ActivityMap {
  readonly keys: readonly ActivityMapBinding[];
  readonly screen: readonly MapScreenEntry[];
}

/** An activity as a default map is derived from it: Logitech's type, and its devices by name with their roles. */
export interface MapActivity {
  readonly type: string;
  readonly devices: readonly { readonly device: string; readonly roles: readonly ActivityRoleName[] }[];
}

/** One device of an activity as the activity's rule reads it: its commands and its own default map. */
export interface MapDeviceView {
  readonly commands: readonly MapCommand[];
  readonly map: DeviceMap;
}

/**
 * **The maps a family carries**. Four members, each pure: the same inputs give the same answer, and none
 * reads a container or a document of a remote, so the questions can ask them with nothing attached.
 */
export interface FamilyMaps {
  /** Every place of the model of `skin`, bound or not, in the family's order. */
  places(skin: number): readonly MapPlace[];
  /**
   * The commands of a document's device in its definition's order, each with whether the family carries it. The
   * definition comes from `catalogue`, which a caller makes from the document's carried definitions over any archive,
   * `carriedCatalogue`; the device is given whole, so a person's own code for a command can count as well.
   */
  commands(device: RecipeDevice, catalogue: CatalogueSource): readonly MapCommand[];
  /** A device's default map, from its commands. */
  deviceMap(commands: readonly MapCommand[]): DeviceMap;
  /** An activity's default map, from its type, its devices' roles and its devices' **default** maps, `deviceOf`. */
  activityMap(activity: MapActivity, deviceOf: (device: string) => MapDeviceView): ActivityMap;
  /**
   * **Why the family's build refuses a person's choice on a place it has**, in a sentence a person reads, or undefined
   * where it takes it. Asked only of a choice the places already allow, a place the owner binds and a press it has,
   * since those are judged once for every family by `places`; this is for what a family refuses beyond them, such as
   * a command its screen draws on no key. The toolkit's `setKey` and `check` ask it, so a choice is refused where it is
   * made and listed in a document that holds one, rather than met first at the build. **Optional**: a family whose
   * build takes every choice its places allow states none.
   */
  refusedChoice?(skin: number, choice: MapChoice): string | undefined;
  /**
   * **The screens an activity of the family's can open on**, by the words a document states them in,
   * `RecipeActivity.opensOn`: the toolkit holds a person's choice to these where it is made and its check holds a
   * document to them, so a word the model lacks is refused as not on this model rather than met first at the build.
   * **Optional**: a family stating none has not named its screens yet, and a choice of one is not built there, which is
   * not the same as a model without the choice.
   */
  readonly openingScreens?: readonly string[];
  /**
   * **The screens an activity of the family's could open on that its build does not open one on yet**, by the words a
   * document states them in: not among `openingScreens`, so the toolkit takes none, and not refused as missing from the
   * model either, since the remote has the screen; a document stating one is listed and refused as not built. The
   * Harmony One's favourites page, which its build does not draw yet. **Optional**: absent is none.
   */
  readonly unbuiltOpeningScreens?: readonly string[];
  /**
   * **The opening screen that shows the favourite channels**, one of `openingScreens`: an activity opens on it only
   * while it shows them, which is while it is marked to show them, takes part and has a device changing channels, so a
   * removal or a change that leaves it showing none gives it back its default opening screen. **Optional**: a family
   * naming no such screen leaves it out.
   */
  readonly favouritesScreen?: string;
}

/** One choice of a key as `FamilyMaps.refusedChoice` is asked about it, in the document's words. */
export interface MapChoice {
  /** Whose map it is in, and the words for it in a sentence: `activity Watch TV`, `LG TV's own map`. */
  readonly owner: 'device' | 'activity';
  readonly what: string;
  readonly key: string;
  readonly press: RecipePress;
  /** A command of a device by the device's name in the document, a sequence by its name, or nothing. */
  readonly action: RecipeKeyAction;
  /**
   * The commands a device of the document has by its name: its definition's and those the document adds, or undefined
   * where neither the document nor a source given says, in which case a family judges nothing it would need them for.
   */
  readonly commandsOf: (device: string) => readonly string[] | undefined;
}

// ---------------------------------------------------------------------------------------------------
// Worked out once, then read: the family's defaults and the document's maps
// ---------------------------------------------------------------------------------------------------

/**
 * One place and press of an owner's map as the remote will have it: what it does, and whether that is what the family
 * works out for it.
 */
export interface ResolvedKey {
  readonly key: string;
  readonly surface: MapSurface;
  readonly press: RecipePress;
  /** A command of any device of the document, a sequence, or nothing where the place is unbound. */
  readonly action: RecipeKeyAction;
  readonly label?: string;
  /**
   * True where it does what the family works out for the place, which a reset of the owner's keys writes, false where
   * the document states otherwise. A label goes with a press that does what was worked out, since it is the family's.
   */
  readonly isDefault: boolean;
}

/** An owner's screen list as the remote will have it, and whether that is the default or the document's, whole. */
export interface ResolvedScreen {
  readonly items: readonly MapScreenEntry[];
  readonly isDefault: boolean;
}

/** One owner, a device in device mode or an activity, resolved: every place it can bind, and its screen. */
export interface ResolvedOwner {
  /** The owner's id in the document, where it has one. */
  readonly id?: string;
  readonly name: string;
  readonly keys: readonly ResolvedKey[];
  readonly screen: ResolvedScreen;
  /**
   * **Places the owner's map binds to something no press can state**, by the key's word, with why in a sentence a
   * person reads: on a Harmony 300 or 350 a device's power key, which switches the device's power, and a favourite key
   * holding a channel. Such a place has no entry in `keys`, so a question answers it with no press and this reason.
   * Absent where every bound place is in `keys`, which is every family whose defaults are a map, `resolveMaps`.
   */
  readonly unsaid?: ReadonlyMap<string, string>;
}

/** A whole document resolved: the devices and the activities in its order. */
export interface ResolvedMaps {
  readonly devices: readonly ResolvedOwner[];
  readonly activities: readonly ResolvedOwner[];
}

/**
 * Whether an owner of this kind binds a place: a place bound by both kinds, or by this kind. The one judgement of who
 * binds a place, which `resolveMaps` resolves by and the toolkit's questions and check ask, so the places a question
 * lists for an owner are the ones resolve answers for it.
 */
export const binds = (place: MapPlace, owner: 'device' | 'activity'): boolean => place.boundBy === 'both' || place.boundBy === owner;

/** Every place and press an owner binds, with the family's default for it: a command of a device, or nothing. */
function workedOutKeys(
  places: readonly MapPlace[],
  owner: 'device' | 'activity',
  defaults: readonly ActivityMapBinding[],
): ResolvedKey[] {

  const out: ResolvedKey[] = [];

  for (const place of places) {
    if (!binds(place, owner)) continue;

    for (const press of place.presses) {
      const bound = defaults.find((one) => one.key === place.key && one.press === press);
      out.push({
        key: place.key,
        surface: place.surface,
        press,
        action: bound === undefined ? { nothing: true } : { device: bound.device, command: bound.command },
        ...(bound?.label === undefined ? {} : { label: bound.label }),
        isDefault: true,
      });
    }
  }

  return out;

}

/** A device's default screen as resolved entries: its own commands, by the device's name. */
function deviceScreen(name: string, entries: readonly DeviceMapEntry[]): MapScreenEntry[] {
  return entries.map((one) => ('client' in one ? one : { device: name, command: one.command, ...(one.label === undefined ? {} : { label: one.label }) }));
}

/**
 * **The maps a family works out for a document's owners**: every place and press each device and activity binds, with
 * what the family's defaults put there, a command or nothing, and every screen list as the document states it or the
 * family derives it. What the toolkit writes into a document when a device is added or an activity made, and when a
 * person resets an owner's keys; and what `resolveMaps` holds the document's maps against to say which keys do what
 * was worked out. Never what a key does: that is the document's, `resolveMaps`.
 *
 * `catalogue` serves each device's definition, the document's carried ones first, `carriedCatalogue`. An activity is
 * derived from its devices' default maps, never their resolved ones, as the module docstring says. Refused, as a
 * `RecipeError`, where an activity names a device the document does not hold, since there is no map to derive from.
 *
 * **One device whose commands cannot be read fails the whole answer**, with whatever the family's `commands` throws
 * for it, deliberately: a build of that document fails on the same device, so maps for the rest would show a remote
 * that no build makes. And an activity using the device would have to be left out or derived without it, either of
 * which answers something other than the document says. An application wanting the other devices' maps fixes or
 * removes that device first, as the check tells it to.
 */
export function workedOutMaps(maps: FamilyMaps, skin: number, document: Recipe, catalogue: CatalogueSource): ResolvedMaps {
  const places = maps.places(skin);
  // Each device's commands and default map once, since every activity that uses a device reads the same.
  const views = new Map<string, MapDeviceView>();
  const viewOf = (name: string): MapDeviceView => {
    const known = views.get(name);
    if (known !== undefined) return known;
    const device = document.devices.find((one) => one.name === name);
    if (device === undefined) throw new RecipeError(`an activity uses ${name}, which is no device of the document`);

    // A command the person took away is offered by no default key or screen entry, and the key that would have sent
    // it is left unbound rather than given the next command the family's key table prefers: the person wants that key
    // to send nothing. So it stays among the commands the layout is worked out over, marked as not carried, which
    // drops it after the layout as a code the build cannot carry is dropped, `carriedLayout`; once for every family.
    const removed = removedCommands(device);
    const commands = maps
      .commands(device, catalogue)
      .map((one) => (removed.has(one.name) ? { ...one, carried: false } : one));
    const view = { commands, map: maps.deviceMap(commands) };
    views.set(name, view);
    return view;
  };
  const devices = document.devices.map((device): ResolvedOwner => {
    const { map } = viewOf(device.name);
    const defaults = map.keys.map((one) => ({ ...one, device: device.name }));
    return {
      ...(device.id === undefined ? {} : { id: device.id }),
      name: device.name,
      keys: workedOutKeys(places, 'device', defaults),
      screen: device.screen === undefined
        ? { items: deviceScreen(device.name, map.screen), isDefault: true }
        : { items: device.screen, isDefault: false },
    };
  });
  const activities = document.activities.map((activity): ResolvedOwner => {
    const map = maps.activityMap({ type: activity.type, devices: activity.devices.map((one) => ({ device: one.device, roles: one.roles })) }, viewOf);
    return {
      ...(activity.id === undefined ? {} : { id: activity.id }),
      name: activity.name,
      keys: workedOutKeys(places, 'activity', map.keys),
      screen: activity.screen === undefined
        ? { items: map.screen, isDefault: true }
        // A sequence of version 1, stated with its steps where it sits, is shown by its name, as one of version 2 is.
        : { items: activity.screen.map((item): MapScreenEntry => ('sequence' in item ? { sequence: item.sequence } : item)), isDefault: false },
    };
  });
  return { devices, activities };
}

/**
 * **A document's maps as the remote will have them**: every place of every owner with what the document states it
 * does, and nothing where it states nothing for the place, each marked as what was worked out or not, and every screen
 * list. What the build reads and what the questions answer, so an application is shown what is built. The family's
 * defaults only mark a key, `workedOutMaps`; they never put a command on one.
 *
 * Refused as `workedOutMaps` refuses, since the marks are read off it.
 */
export function resolveMaps(maps: FamilyMaps, skin: number, document: Recipe, catalogue: CatalogueSource): ResolvedMaps {
  return documentMaps(document, maps.places(skin), workedOutMaps(maps, skin, document, catalogue));
}

/** Whether two actions of a key do the same: the same device's same command, the same sequence, or both nothing. */
export function sameAction(a: RecipeKeyAction, b: RecipeKeyAction): boolean {

  if ('device' in a) return 'device' in b && a.device === b.device && a.command === b.command;
  if ('sequence' in a) return 'sequence' in b && a.sequence === b.sequence;

  return 'nothing' in b;

}

/**
 * The document's key for a place and press of an owner, where it states one: a short press where it names none.
 */
function statedKey(keys: readonly RecipeKey[] | undefined, key: string, press: RecipePress): RecipeKey | undefined {
  return (keys ?? []).find((one) => one.key === key && (one.press ?? 'short') === press);
}

/**
 * Whether the document states a place at all: a place a person may choose, `MapPlace.built`. A place the remote binds
 * on its own, a key beside a screen, is answered as the family works it out, since no document can state it.
 */
function stated(places: readonly MapPlace[], key: string): boolean {
  return places.find((one) => one.key === key)?.built !== false;
}

/**
 * **The document's keys read over what was worked out for it**, `workedOut`, an answer of `workedOutMaps` or of a
 * builder that works a model's keys out by building, `RecipeKeyBuilder.workedOut`: each owner's place and press as the
 * document states it, nothing where it states nothing, marked as what was worked out where it does the same, with the
 * family's label then. A place no document states, `MapPlace.built` false, keeps what was worked out. A key the
 * document states on a place or a press the model does not have is not here: it is a problem of the document, which
 * the toolkit's check lists, and it builds nothing. Screens and the places no press can state are the worked out
 * answer's.
 */
export function documentMaps(document: Recipe, places: readonly MapPlace[], workedOut: ResolvedMaps): ResolvedMaps {

  const read = (owner: ResolvedOwner, keys: readonly RecipeKey[] | undefined): ResolvedOwner => ({
    ...owner,
    keys: owner.keys.map((one): ResolvedKey => {
      if (!stated(places, one.key)) return one;

      const chosen = statedKey(keys, one.key, one.press)?.action ?? { nothing: true };
      if (sameAction(chosen, one.action)) return one;

      const { label: _label, ...rest } = one;
      return {
        ...rest,
        action: chosen,
        isDefault: false,
      };
    }),
  });

  return {
    devices: workedOut.devices.map((owner, at) => read(owner, document.devices[at]?.keys)),
    activities: workedOut.activities.map((owner, at) => read(owner, document.activities[at]?.keys)),
  };

}

/**
 * **What a document's keys ask of a build whose composers lay keys out by the family's rules**, the Harmony One's, the
 * Harmony 600, 650 and 700's and the Harmony 300 and 350's: the document with each owner's keys turned into what the
 * composers must change of the layout they make, `workedOut`, so that every key ends as the document states it. A key
 * that states what was worked out for it is already that, and asks nothing; a key that states otherwise is asked for as
 * stated; and a key the document leaves out, which does nothing, is asked to do nothing where the layout binds it. A key
 * on a place the model does not have, or that no document states, is passed on as stated, for the build to refuse as
 * it refuses any choice it cannot make.
 *
 * So the build reads the document's maps and nothing else for what a key does: the layout the composers make is where
 * they start, and is never what a key ends up doing.
 */
export function keysOverLayout(document: Recipe, places: readonly MapPlace[], workedOut: ResolvedMaps): Recipe {

  const asked = (owner: ResolvedOwner | undefined, keys: readonly RecipeKey[] | undefined): readonly RecipeKey[] | undefined => {

    // The worked out press of a key the document states, where the model has it and a document may state it.
    const layoutOf = (key: RecipeKey): ResolvedKey | undefined => (owner?.keys ?? [])
      .find((one) => one.key === key.key && one.press === (key.press ?? 'short') && stated(places, one.key));

    // In the document's order, which the build composes a key's sequence in: every key that states something else
    // than the layout, or that the layout has no press for.
    const out: RecipeKey[] = (keys ?? []).filter((key) => {
      const laid = layoutOf(key);
      return laid === undefined || !sameAction(key.action, laid.action);
    });

    // Then each press the layout binds and the document leaves out, which does nothing.
    for (const one of owner?.keys ?? []) {
      if (!stated(places, one.key) || 'nothing' in one.action) continue;
      if (statedKey(keys, one.key, one.press) !== undefined) continue;

      out.push({
        key: one.key,
        ...(one.press === 'short' ? {} : { press: one.press }),
        action: { nothing: true },
      });
    }

    return out.length === 0 ? undefined : out;

  };

  const devices = document.devices.map((device, at) => {
    const { keys: _keys, ...rest } = device;
    const keys = asked(workedOut.devices[at], device.keys);
    return keys === undefined ? rest : { ...rest, keys };
  });
  const activities = document.activities.map((activity, at) => {
    const { keys: _keys, ...rest } = activity;
    const keys = asked(workedOut.activities[at], activity.keys);
    return keys === undefined ? rest : { ...rest, keys };
  });

  return {
    ...document,
    devices,
    activities,
  };

}
