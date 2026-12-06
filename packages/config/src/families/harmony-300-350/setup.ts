/**
 * A whole setup composed onto a Harmony 300 or 350 configuration: every device of the
 * setup the configuration lacks, each on its key's short or long press, then the activity where the configuration
 * holds none, and then the favourite channels, by the family's four composers in the order they need. The no screen
 * family's own entry, beside its composers, since the screen families' `composeSetup` builds from a frame and asks
 * members this family refuses. **Built from nothing**, the same entry runs onto the empty configuration of
 * `empty.ts`, `buildNoScreenSetup`, so no Logitech container goes in at all.
 *
 * **What it composes, in order, and why that order.**
 *
 * 1. **The devices the configuration lacks**, by name, `composeNoScreenDevice`, in the setup's order, a device held
 *    back only until what it needs is there: a long press device until its key's short press device is, since a
 *    long press goes on a key that holds one, and a device whose volume comes from another until that one is, since
 *    its map binds that device's lists. The setup's order is the account's, which is the order Logitech's metadata
 *    archive lists the devices in, and the composer appends each to the archive as it goes, so on the test setup,
 *    whose short presses come first, nothing is held back and the archive lists the devices as Logitech's does. Each
 *    device's volume and mute come from where `volumeSource` says for the setup's account and the model, Logitech's
 *    routing, with every device's type read off the catalogue. This once put every short press first and every long
 *    press after, which is the same order on the test setup and was not the account's on another.
 * 2. **The activity, where the configuration holds none**, `composeNoScreenActivity`: Watch TV unbound in the key
 *    table, as on the empty configuration. Its devices, their inputs and the device it ends in, the `ChannelChanging`
 *    role, are the setup's, switched in the setup's order whatever order the archive lists them in after step 1, and
 *    the composer creates the flag and every input variable it writes, since a
 *    configuration of ours has none to reuse. Where the configuration holds an activity already it is kept, as
 *    before, and the refusals below say when that is not the setup's.
 * 3. **The favourite channels**, `composeNoScreenFavourites`, per device, since a channel is a binding in its
 *    device's map and is sent by that device's digit lists.
 * 4. **The keys a person chose otherwise in a device's own map**, last, `NO_SCREEN_RECIPE_KEYS`, since a key may send a
 *    command of any device of the setup and so needs every device composed: the key runs the send list that device's
 *    composer made for the command, stored for it where no key of its own binds it, `alsoStore`, or loses its entry
 *    for a key chosen to do nothing. An activity's key is not built, the one activity having no map of its own, and a
 *    key a favourite channel of the same device is on is refused, `chosenKeyRefusals`.
 *
 * **Which key a device goes on is not in the setup**: Logitech's service chooses it, and `h350-test.json` records
 * its choice in prose only. So the caller states it, `keys`, and `devicePlaces` reads it off a configuration that
 * holds the devices already, Logitech's compile of the same setup among them. A device the configuration holds
 * already is checked against it, so a donor holding a device on another key is refused rather than composed around.
 *
 * **When the configuration's own activity is kept**, the entry refuses a setup whose activity names a device it
 * composes, since the configuration's activity cannot be that setup's activity then; nor one naming a device the
 * configuration does not hold. Replacing an activity whose devices hold input variables already needs the variable
 * removal step, which nothing has built, so a donor's activity is never replaced here.
 *
 * **Event `0xFF`**: `buildNoScreenSetup` binds it as its last step, so a setup built from
 * nothing serves a Harmony 300 and a Harmony 350 alike, decision 28. `composeNoScreenSetup` onto a Logitech compile
 * does not add it, deliberately: no composer rebuilds the key table from the family's constants, each adds its own
 * entries to what the file holds, so a composition onto a donor keeps the donor's key table, Logitech's own lack of
 * the entry included, and changing that would make the composers' tests against Logitech's second compile hold
 * something Logitech's compile does not. A configuration meant for a Harmony 300 is built from nothing.
 *
 * **Measured** in `noscreensetup.test.ts`: Logitech's first compile of the test setup, with the five devices
 * `withoutNoScreenDevice` can take out taken out, composed back to the whole setup with the five favourite
 * channels, and held part by part against Logitech's second compile. And in `noscreenfromnothing.test.ts`:
 * the whole setup composed onto the empty configuration, the activity and the Denon's inputs ours too, held against
 * the same compile part by part. The Harmony 350 alone, one setup, against Logitech's compiles; the same setup for the
 * Harmony 300 is held against the 350's build of it, `noscreenfromnothing.test.ts`, since Logitech's service never
 * compiled it for a 300.
 */
import type { CatalogueSource } from '../../catalogue/catalogue.ts';
import { type Container, parse } from '../../container/gspm.ts';
import { devices } from '../../inventory/inventory.ts';
import { type BuildRefusal, favouriteChannel, type Recipe, recipeToBuild, statedKeys } from '../../recipe/recipe.ts';
import { ComposeError, nameOfLabel } from '../../shared/core.ts';
import { commandSendingOf } from '../../shared/setup.ts';
import { learnedCodesOf } from '../../compose/composecatalogue.ts';
import { notBuilt } from '../../support/contract.ts';
import { type ComposedNoScreenActivity, composeNoScreenActivity, type NoScreenActivityDevice, WATCH_TV_SCAN } from './activity.ts';
import { composeNoScreenDevice, keyMaps, PRESS } from './devices.ts';
import { emptyNoScreenForComposing, withAcknowledgingEntry } from './empty.ts';
import { type ComposedNoScreenFavourites, composeNoScreenFavourites, statedFavourites } from './favourites.ts';
import { type AccountDevice, DEVICE_KEYS, FAVOURITE_SCANS, LONG_PRESS_GROUP_BASE, volumeSource } from './keys.ts';
import { NO_SCREEN_KEYS_BY_SKIN, NO_SCREEN_RECIPE_KEYS } from './recipekeys.ts';

/** Where a device goes: the device key's place, `DEVICE_KEYS`, and which press of it. */
export interface DevicePlace {
  readonly place: number;
  readonly press: 'short' | 'long';
}

export interface NoScreenSetupRequest {
  /** The setup: its devices by catalogue entry, its one activity and its favourite channels. */
  readonly recipe: Recipe;
  /** Every device's key and press, by the setup's name for it. */
  readonly keys: Readonly<Record<string, DevicePlace>>;
}

export interface ComposedNoScreenSetup {
  readonly bytes: Uint8Array;
  /** The devices composed, in the order they were, with the infrared group and the key map each took. */
  readonly composed: readonly { readonly name: string; readonly group: number; readonly map: number }[];
  /** The devices the configuration held already and kept, by the setup's name. */
  readonly kept: readonly string[];
  /** The activity composed, where the configuration held none; absent where its own was kept or the setup has none. */
  readonly activity?: ComposedNoScreenActivity;
  /** The favourite channels composed, per device. */
  readonly favourites: readonly ComposedNoScreenFavourites[];
  /**
   * **The action list each composed device's commands run**, by the device's name in the setup and then the command's:
   * the lists `composeNoScreenDevice` stored the device's sends in, which every key of a device's own map that sends
   * one command calls, its own or another device's (a borrowed Input, a volume routed to the receiver). The one place a
   * list is tied back to the device and command it sends, so what a key does can be answered from the built file
   * rather than by a second account of how the composer lays keys, `noScreenResolvedKeys`.
   */
  readonly sendLists: ReadonlyMap<string, ReadonlyMap<string, number>>;
}

/** The infrared group a place takes: the key's place for a short press, four on for a long one. */
export const groupOfPlace = (where: DevicePlace): number =>
  (where.press === 'long' ? LONG_PRESS_GROUP_BASE : 0) + where.place;

/**
 * Every named device's key and press in a configuration, read off its infrared group, which is the key's place for a
 * short press and four on for a long one, `LONG_PRESS_GROUP_BASE`; by the name the configuration gives it, a space
 * where the name tree has an underscore being the caller's to map back, `nameOfLabel`.
 */
export function devicePlaces(c: Container): Record<string, DevicePlace> {
  const out: Record<string, DevicePlace> = {};
  for (const one of devices(c)) {
    if (one.name === undefined || one.group === undefined) continue;
    out[one.name] = placeOfGroup(one.group);
  }
  return out;
}

/**
 * The device key and press an infrared group stands for, `groupOfPlace` turned round: the key's place for a short
 * press, and four on for a long one. `Family.deviceKeyOf`, so a takeover states each device's key as the remote holds
 * it.
 */
export function placeOfGroup(group: number): DevicePlace {
  const long = group >= LONG_PRESS_GROUP_BASE;
  return { place: group - (long ? LONG_PRESS_GROUP_BASE : 0), press: long ? 'long' : 'short' };
}

/** A setup device's catalogue entry, `<manufacturer>/<file>`, split. */
function entryOf(device: string): { manufacturer: string; model: string } {
  const at = device.indexOf('/');
  if (at <= 0) throw new ComposeError(`a device's catalogue entry is <manufacturer>/<file>, not "${device}"`);
  return { manufacturer: device.slice(0, at), model: device.slice(at + 1) };
}

/** Compose a whole setup onto a Harmony 350 configuration. Restamped, by the last composer that ran. */
export function composeNoScreenSetup(c: Container, archive: CatalogueSource, request: NoScreenSetupRequest): ComposedNoScreenSetup {
  const { keys } = request;
  // A field of version 2 no compiled family's build reads yet stops this route as every other, decision 43, and an
  // activity switched off or with no device is left out as every build leaves it out, decision 44, `recipeToBuild`.
  const recipe = recipeToBuild(request.recipe, 'composeNoScreenSetup', 'compiled');
  // A key the recipe chooses otherwise in a device's own map is built, last, `withChosenDeviceKeys`. One in an activity's
  // map is not built on these remotes, whose activity has no map, R31, nor a press other than the short one, R38 and
  // R40: a file built without it would leave the key doing what the builders give it, so the recipe is refused.
  const chosen = statedKeys(recipe);
  const unbuilt = chosen.find((one) => one.owner === 'activity' || (one.key.press ?? 'short') !== 'short');
  if (unbuilt !== undefined) {
    const requirement = unbuilt.owner === 'activity' ? 31 : unbuilt.key.press === 'double' ? 40 : 38;
    notBuilt(`composeNoScreenSetup for ${unbuilt.where}`, requirement);
  }
  const skin = (c.versionWord ?? -1) & 0xff;
  if (recipe.model.skin !== undefined && recipe.model.skin !== skin) {
    throw new ComposeError(`the setup is for skin ${recipe.model.skin} and the configuration is skin ${skin}`);
  }
  const keyRefused = chosenKeyRefusals(recipe, skin)[0];
  if (keyRefused !== undefined) throw new ComposeError(keyRefused.message);
  const names = recipe.devices.map((one) => one.name);
  if (new Set(names.map(nameOfLabel)).size !== names.length) throw new ComposeError('the setup names a device twice');

  // Every device's place, checked before anything is composed: one device per place, and a device the configuration
  // holds already on the place the setup gives it.
  const held = new Map(devices(c).flatMap((one) => (one.name === undefined || one.group === undefined ? [] : [[one.name, one.group] as const])));
  for (const name of names) {
    if (keys[name] === undefined) throw new ComposeError(`the keys give ${name} no place`);
  }

  const placed = devicePlaceRefusals(names, keys)[0];
  if (placed !== undefined) throw new ComposeError(placed.message);
  for (const name of names) {
    const group = groupOfPlace(keys[name]!);
    const there = held.get(nameOfLabel(name));
    if (there !== undefined && there !== group) {
      throw new ComposeError(`the configuration holds ${name} on group ${there}, and the keys put it on group ${group}`);
    }
  }
  const missing = names.filter((name) => !held.has(nameOfLabel(name)));
  const kept = names.filter((name) => held.has(nameOfLabel(name)));

  // The activity: composed where the configuration holds none, Watch TV's press bound to nothing, and otherwise the
  // configuration's own, which may then name only what the configuration holds already.
  if (recipe.activities.length > 1) throw new ComposeError(`${recipe.activities.length} activities, where this family has one, Watch TV`);
  const ownActivity = keyMaps(c)[0]!.entries.some((one) => one.tag === (PRESS | WATCH_TV_SCAN));
  for (const activity of recipe.activities) {
    for (const one of activity.devices) {
      if (!names.includes(one.device)) throw new ComposeError(`${activity.name} names ${one.device}, which is no device of the setup`);
      if (ownActivity && missing.includes(one.device)) {
        throw new ComposeError(`${activity.name} names ${one.device}, which is composed here, so the configuration's own activity is not the setup's; `
          + 'composing the activity over one whose devices hold input variables needs a variable removal step, which is not built');
      }
    }
  }
  // Planned before any device is composed, so that a setup this family cannot compose an activity for is refused
  // with nothing done.
  const activityRequest = ownActivity || recipe.activities.length === 0 ? undefined : activityOf(recipe);

  // Logitech's routing of volume asks every device's type and which device is on the TV key's short press, group 0,
  // the account's in the setup's order; and the model, by the configuration's skin, since the Harmony 300 routes to
  // the TV key's device where the Harmony 350 routes to the receiver, `VOLUME_ROUTING_BY_SKIN`.
  const account: AccountDevice[] = recipe.devices.map((one) => {

    const { manufacturer, model } = entryOf(one.device);

    return {
      name: one.name,
      deviceType: archive.device(manufacturer, model).deviceType,
      tvKey: groupOfPlace(keys[one.name]!) === 0,
    };

  });
  const volumeFrom = new Map(account.map((one) => [one.name, volumeSource(one, account, skin)]));

  // How a device's commands are sent, R89, by command name, as every plan of its records takes it. A device the
  // configuration holds already keeps its records, so a tuning of one of its commands is not built rather than left out.
  const sendingOf = (name: string) => {
    const device = recipe.devices.find((one) => one.name === name)!;
    const sending = commandSendingOf(device);
    if (sending !== undefined && kept.includes(name)) {
      notBuilt(`composeNoScreenSetup for the device ${name} the configuration holds, its commands tuned`, 89);
    }

    const learned = learnedCodesOf(device);
    if (learned !== undefined && kept.includes(name)) {
      notBuilt(`composeNoScreenSetup for the device ${name} the configuration holds, a code of it held as pulses`, 19);
    }

    // Its delays and repeat count, R16 and R17, over the catalogue's in every plan of its records.
    const timing = device.timing;
    if (timing !== undefined && kept.includes(name)) {
      notBuilt(`composeNoScreenSetup for the device ${name} the configuration holds, its delays or repeat count`, 16);
    }

    return {
      ...(sending === undefined ? {} : { sending }),
      ...(learned === undefined ? {} : { learned }),
      ...(timing === undefined ? {} : { timing }),
    };

  };
  for (const name of kept) sendingOf(name);

  // The keys chosen in a device's own map, R32: each command one sends is stored with its device, whose send list the
  // key is bound to once every device is composed. A device the configuration holds already keeps its own lists, which
  // nothing here names by command, so a key of it or sending to it is not built rather than guessed.
  const store = new Map<string, string[]>();
  for (const one of chosen) {
    const { action } = one.key;
    if ('sequence' in action) throw new ComposeError(`${one.where} runs a sequence, and a device has none`);
    const held = kept.find((name) => name === one.name || ('device' in action && name === action.device));
    if (held !== undefined) notBuilt(`composeNoScreenSetup for ${one.where}, on the device ${held} the configuration holds`, 32);
    if ('device' in action) store.set(action.device, [...(store.get(action.device) ?? []), action.command]);
  }

  let current = c;
  const composed: { name: string; group: number; map: number }[] = [];
  const sendLists = new Map<string, ReadonlyMap<string, number>>();
  for (const name of compositionOrder(missing, kept, keys, volumeFrom)) {
    const { manufacturer, model } = entryOf(recipe.devices.find((one) => one.name === name)!.device);
    const where = keys[name]!;
    const alsoStore = store.get(name);
    const out = composeNoScreenDevice(current, archive, {
      manufacturer, model, name, place: where.place, press: where.press, volumeFrom: volumeFrom.get(name)!,
      // Whether the setup holds no other device, which decides a television's stored Back, `TELEVISION_STORED_UNBOUND`.
      alone: recipe.devices.length === 1,
      ...sendingOf(name),
      ...(alsoStore === undefined ? {} : { alsoStore }),
    });
    composed.push({ name, group: out.group, map: out.map });
    sendLists.set(name, out.sendLists);
    current = parse(out.bytes);
  }

  let activity: ComposedNoScreenActivity | undefined;
  if (activityRequest !== undefined) {
    activity = composeNoScreenActivity(current, archive, activityRequest);
    current = parse(activity.bytes);
  }

  const favourites: ComposedNoScreenFavourites[] = [];
  for (const one of statedFavourites(recipe)) {
    const device = recipe.devices.find((d) => d.name === one.device);
    if (device === undefined) throw new ComposeError(`favourite channels on ${one.device}, which is no device of the setup`);
    // The channels' text alone: a name is the person's and these remotes have no screen to show one on.
    const out = composeNoScreenFavourites(current, archive, {
      name: one.device,
      ...entryOf(device.device),
      channels: one.channels.map(favouriteChannel),
      ...sendingOf(one.device),
    });
    favourites.push(out);
    current = parse(out.bytes);
  }

  // Last, the keys chosen in a device's own map, over whatever a composer bound there: a command of any device of the
  // setup runs that device's own send list, as a Logitech compile's television runs its receiver's volume, and a key
  // chosen to do nothing loses its entry, as a key Logitech's map leaves unbound has none.
  for (const one of chosen) {
    const { action } = one.key;
    const owner = composed.find((device) => device.name === one.name)!;
    const list = 'device' in action ? sendLists.get(action.device)?.get(action.command) : undefined;
    if ('device' in action && list === undefined) throw new ComposeError(`${one.where} sends ${action.device}'s ${action.command}, which was not stored`);
    current = parse(NO_SCREEN_RECIPE_KEYS.bindDeviceModeKey(current, owner.group, one.key.key, list));
  }

  // A setup with nothing to compose returns a copy, so the caller never holds the input's own bytes.
  return {
    bytes: current === c ? c.blob.slice() : current.blob,
    composed,
    kept,
    ...(activity === undefined ? {} : { activity }),
    favourites,
    sendLists,
  };
}

/**
 * **Where the devices' keys put them that a build cannot compose**, one refusal per device, in the words the build
 * refuses with before anything is composed: a place that is no device key, two devices on one press of one key, and a
 * device on a key's long press with no device on its short press, since the long press is a key's second device and a
 * key reached by a long press alone is one no compile shows; a device with no place at all is the caller's to say, and
 * is passed over here. Only the person can settle any of them: which device goes on which key is theirs, and a device
 * moved to the short press would answer another press than the one they chose.
 *
 * @privateRemarks
 * R13; R78.
 */
export function devicePlaceRefusals(
  names: readonly string[],
  keys: Readonly<Record<string, DevicePlace | undefined>>,
): BuildRefusal[] {

  const refused: BuildRefusal[] = [];
  const say = (name: string, message: string): void => {
    refused.push({ owner: { device: name }, code: 'invalid', message });
  };

  const taken = new Map<number, string>();
  for (const name of names) {
    const where = keys[name];
    if (where === undefined) continue;
    if (DEVICE_KEYS[where.place] === undefined) {
      say(name, `${name}'s device key is at place ${where.place}, and the device keys are at places 0 to ${DEVICE_KEYS.length - 1}`);
      continue;
    }
    const group = groupOfPlace(where);
    const other = taken.get(group);
    if (other !== undefined) say(name, `${name} and ${other} are both on group ${group}`);
    else taken.set(group, name);
  }
  for (const name of names) {
    const where = keys[name];
    if (where?.press !== 'long' || DEVICE_KEYS[where.place] === undefined) continue;
    const short = names.some((other) => keys[other]?.place === where.place && keys[other]?.press !== 'long');
    if (!short) {
      say(name, `${name} is on the long press of the ${DEVICE_KEYS[where.place]!.place} device key, and no device is on `
        + 'its short press, which a long press needs');
    }
  }

  return refused;

}

/**
 * **The keys chosen in a device's own map that the build cannot bind**, in the words it refuses with before anything is
 * composed: a key the printing of `skin` does not have, the Harmony 350's fifth favourite on a European Harmony 300 or
 * its Teletext on a Harmony 350, `NO_SCREEN_KEYS_BY_SKIN`, and a favourite key the device's own favourite channels take,
 * `FAVOURITE_SCANS`, since one key runs one list. Only the person can settle either, by choosing another key or another
 * channel's place. A choice in an activity's map, and a press other than the short one, the toolkit's check lists as not
 * built from the family's keys, `RecipeKeyBuilder.owners`.
 *
 * @privateRemarks
 * R32; R78.
 */
export function chosenKeyRefusals(recipe: Recipe, skin: number): BuildRefusal[] {

  const printing = NO_SCREEN_KEYS_BY_SKIN[skin];
  const refused: BuildRefusal[] = [];

  for (const device of recipe.devices) {
    const channels = recipe.favourites?.find((one) => one.device === device.name)?.channels.length ?? 0;
    const taken = new Set((FAVOURITE_SCANS[skin] ?? []).slice(0, channels));
    for (const key of device.keys ?? []) {
      const scan = printing?.find((one) => one.key === key.key)?.scan;
      if (scan === undefined) {
        refused.push({
          owner: { device: device.name },
          code: 'not-on-this-model',
          message: `${device.name}'s own map chooses what the ${key.key} key does, and a Harmony 300 or 350 of skin ${skin} has no ${key.key} key its maps bind`,
        });
      } else if (taken.has(scan)) {
        refused.push({
          owner: { device: device.name },
          code: 'invalid',
          message: `${device.name}'s own map chooses what the ${key.key} key does, and one of its favourite channels is on that key`,
        });
      }
    }
  }

  return refused;

}

/**
 * **The device Watch TV ends in**, whose map the activity selects at its end, `activity.ts`: the device its
 * `ChannelChanging` role names, which is what Logitech's compiles select, and where no device has that role, the device
 * its `Display` role names. Two of Logitech's compiles hold a Watch TV whose one device is a television, a Harmony 300's
 * and a Harmony 350's, and both end in that television's map, channels, menus and volume keys on it; which role their
 * accounts gave it is not recorded, so the second rule rests on those two and on a run on a Harmony 350 of a Watch TV
 * with a television and a receiver and no device changing channels. Whatever the activity sends the volume to, its
 * start says nothing about the map it ends in.
 *
 * Undefined, with the words the build refuses in, where neither rule names one device: two devices changing channels,
 * which no compile shows, or none and not one display. Only the person can settle that, by giving one device the role.
 */
function watchTvEnd(activity: Recipe['activities'][number]): { device: string } | { refusal: string } {
  const holding = (role: 'ChannelChanging' | 'Display') => activity.devices.filter((one) => one.roles.includes(role));

  const channel = holding('ChannelChanging');
  if (channel.length === 1) return { device: channel[0]!.device };
  if (channel.length > 1) {
    return { refusal: `${activity.name} gives ${channel.length} devices the ChannelChanging role, and Watch TV ends in the map of one` };
  }

  const display = holding('Display');
  if (display.length === 1) return { device: display[0]!.device };
  return {
    refusal: `${activity.name} gives no device the ChannelChanging role and ${display.length} the Display role, `
      + 'and Watch TV ends in the map of one',
  };
}

/**
 * **Watch TV with no device to end in**, in the words the build refuses with before anything is composed,
 * `watchTvEnd`.
 *
 * @privateRemarks
 * decision 44; R78.
 */
export function watchTvRefusals(recipe: Recipe): BuildRefusal[] {
  const activity = recipe.activities[0];
  if (activity === undefined) return [];

  const end = watchTvEnd(activity);
  if ('device' in end) return [];

  return [{ owner: { activity: activity.name }, code: 'invalid', message: end.refusal }];

}

/**
 * The order the devices are composed in: the setup's, each device held back only until what it needs is there, the
 * module comment's first step. A device on a key's long press waits for the device on that key's short press, which a
 * long press is composed beside, and a device waits for the device whose volume it sends; each round takes the first
 * ready device in the setup's order, so the order departs from the setup's only where a device would otherwise be
 * refused. Whether a long press has a short press device at all is `devicePlaceRefusals`' to say, asked before this;
 * what is left to refuse here is devices waiting on each other in a ring.
 */
function compositionOrder(missing: readonly string[], kept: readonly string[], keys: Readonly<Record<string, DevicePlace>>,
  volumeFrom: ReadonlyMap<string, string>): string[] {
  const there = new Set(kept);
  const waiting = [...missing];
  const order: string[] = [];
  // The device each long press device is composed beside, the one on its key's short press.
  const names = [...kept, ...missing];
  const besideOf = new Map(names.flatMap((name) => {
    const where = keys[name]!;
    if (where.press !== 'long') return [];
    const short = names.find((other) => keys[other]!.place === where.place && keys[other]!.press !== 'long');
    return short === undefined ? [] : [[name, short] as const];
  }));
  const ready = (name: string): boolean => {
    const beside = besideOf.get(name);
    const source = volumeFrom.get(name);
    return (beside === undefined || there.has(beside)) && (source === undefined || source === name || there.has(source));
  };
  while (waiting.length > 0) {
    const next = waiting.findIndex(ready);
    if (next < 0) throw new ComposeError(`${waiting.join(', ')} cannot be composed: each waits for another of them to be `
      + 'composed first, the device it is composed beside or the device whose volume it sends');
    const [name] = waiting.splice(next, 1);
    order.push(name!);
    there.add(name!);
  }
  return order;
}

/**
 * The setup's one activity as the activity composer takes it: its devices, each put on the input the setup names
 * with the catalogue entry that input is read from, and the device it ends in, `watchTvEnd`; an activity with no
 * device to end in is refused in its words. The devices go in the setup's order, which the list keeps.
 */
function activityOf(recipe: Recipe): { devices: NoScreenActivityDevice[]; channel: string; inGivenOrder: true } {
  const activity = recipe.activities[0]!;
  const end = watchTvEnd(activity);
  if ('refusal' in end) throw new ComposeError(end.refusal);

  // The setup's device order is the account's, the order Logitech's list switches the devices in; the archive of a
  // build lists them in the order they were composed, which a device waiting for its volume's source departs from.
  const place = (name: string) => recipe.devices.findIndex((each) => each.name === name);
  const inOrder = [...activity.devices].sort((a, b) => place(a.device) - place(b.device));

  return {
    inGivenOrder: true,
    devices: inOrder.map((one) => {
      if (one.input === undefined) return { name: one.device };
      const device = recipe.devices.find((each) => each.name === one.device)!;
      const { manufacturer, model } = entryOf(device.device);
      // The device's tuning, R89, so an input command's copy carries the count its own record does.
      const sending = commandSendingOf(device);
      const learned = learnedCodesOf(device);
      return {
        name: one.device,
        input: one.input,
        manufacturer,
        model,
        ...(sending === undefined ? {} : { sending }),
        ...(learned === undefined ? {} : { learned }),
        ...(device.timing === undefined ? {} : { timing: device.timing }),
        ...(device.alwaysSendInput === true ? { alwaysSendInput: true as const } : {}),
      };
    }),
    channel: end.device,
  };
}

/** What to build a setup from nothing from: the setup and its keys, and the moment the file is built at. */
export interface NoScreenSetupFromNothing extends NoScreenSetupRequest {
  /** When it is built, `YYYY-MM-DDTHH:MM:SS`: the stamp, the clock records and the archive's time. */
  readonly builtAt: string;
  /** The archive's zone in whole hours, `EMPTY_ZONE_HOURS` unless given. */
  readonly zoneHours?: number;
  /**
   * The skin the configuration is built for, where the caller knows it apart from the setup: a build from a document
   * hands over the one the registry chose the family by, for which the model's name is enough, so a document that
   * states no skin builds. The setup's own where absent.
   */
  readonly skin?: number;
}

/**
 * A whole setup built from nothing, step 6 of plan 011: the empty configuration for the
 * setup's skin, `buildEmptyNoScreenConfiguration`, with every device, the activity and the favourite channels
 * composed onto it by `composeNoScreenSetup`. **Nothing goes in but the setup, its keys, a moment and the infrared
 * catalogue**: no Logitech container, which `noscreenattribution.test.ts` checks. The skin is the request's where
 * it gives one, `NoScreenSetupFromNothing.skin`, and otherwise the setup's, refused where neither states one, since
 * the architecture record states it, `infraredGroupsOf`. A setup that states another skin than the one built for is
 * refused by the composer, as on any configuration.
 *
 * **Then event `0xFF` is bound**, decision 28: the entry that makes a Harmony 300 send from groups 4 to 7, so the
 * file serves a Harmony 300 and a Harmony 350 alike. It is put in last, `withAcknowledgingEntry`, onto an empty
 * configuration started without it, `emptyNoScreenForComposing`, which says why last: the key table then stores as
 * Logitech's with the one entry added, as the file the bench Harmony 300 ran did. Restamped by that step; a caller
 * writing it restamps again last, as every writer does.
 */
export function buildNoScreenSetup(archive: CatalogueSource, request: NoScreenSetupFromNothing): ComposedNoScreenSetup {
  // A field of version 2 no compiled family's build reads yet stops this route as every other, decision 43, and an
  // activity switched off or with no device is left out as every build leaves it out, decision 44, `recipeToBuild`.
  const recipe = recipeToBuild(request.recipe, 'buildNoScreenSetup', 'compiled');
  // The caller's skin first: a document made by an application names its model and states no skin, and the build
  // that calls this has already chosen the family, and so the skin, by that name.
  const skin = request.skin ?? recipe.model.skin;

  if (skin === undefined) throw new ComposeError('the setup states no skin, so the model the configuration is built for is not known');
  const empty = emptyNoScreenForComposing({
    skin, builtAt: request.builtAt, ...(request.zoneHours === undefined ? {} : { zoneHours: request.zoneHours }),
  });
  const composed = composeNoScreenSetup(empty.container, archive, { recipe, keys: request.keys });
  return { ...composed, bytes: withAcknowledgingEntry(parse(composed.bytes)).blob };
}
