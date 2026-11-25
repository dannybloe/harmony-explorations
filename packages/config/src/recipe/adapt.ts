/**
 * **A setup moved to another model, or devices and activities copied from one document into another**, each adapted
 * to what the target can hold. `moveToModel` makes a new document for another model holding everything of the source
 * the model can hold; `copyIntoDocument` adds chosen devices and activities of one document to another. What could not
 * be carried, and what was carried otherwise, comes back beside the document as data, `AdaptedLeft`, a closed list an
 * application words itself, as a takeover's does, `TakeoverLeft`.
 *
 * **What the target can hold is never judged here.** The document is built by the toolkit's own changes, `setDevice`,
 * `setDeviceCommand`, `addActivity`, `setActivity`, `addSequence`, `setKey`, `setScreen`, `setSetting` and
 * `setLanguage`, each given what the source states, and what a change refuses is what the target cannot hold: a
 * `ChangeRefused`, with its reason and its sentence, or a `NotBuiltError`, with the requirement it waits on. So a key
 * the model has no place for, a press it lacks, a screen on a model without one, an activity past its limit or a
 * setting it does not have is left out in the toolkit's words, and nothing here holds a second copy of a rule.
 *
 * **What a change writes whatever the model is carried**, as the toolkit carries it: a device's timing, power, inputs,
 * states and channel tuning, a command's code and tuning, an activity's power order, extra steps, sequences and its mark
 * on the favourites, and a setting of a model whose family states none. A document may state what the model's build does
 * not read yet; `recipe.check` lists it, as it lists it for any document, and the build refuses it by name.
 *
 * **Where no toolkit change writes a field, the field is carried as the source states it**, and each says why:
 *
 * * **A device's definition**, its record, its commands and where it came from, with the protocol definitions its
 *   commands are written in. `addDevice` takes a device as a search fetched it and refuses one whose source is not
 *   known, decision 11; a device carried from one document into another is the same definition moved, and its source,
 *   known or not, moves with it unchanged, never filled in. **The count is the model's capabilities' to say**,
 *   `ModelProperties.maxDevices`, the same answer `addDevice` reads, so a device past it is left out as `addDevice`
 *   would leave it, in its words.
 * * **The look**, `Recipe.choices`, which `setLook` does not build yet: carried whole where the target's family judges
 *   it and takes it, `Family.choicesRefusal`, the judgement its build and `recipe.check` refuse by, and left out
 *   otherwise, with the family's sentence or, for a family that judges no choice, the plain fact.
 * * **Favourite channels**, `Recipe.favourites`, which `setFavourites` does not build yet: carried per device and then
 *   held to `recipe.check`, so a device's favourites the target's build refuses, `Family.buildRefusals`, are left out
 *   in the build's words.
 * * **A sequence written out on a screen with scan codes**, the form of version 1: a scan code is a number of one
 *   family's firmware, `RecipeKey`, so it is carried as written where the target's family is the source's, the
 *   registry's answer for both models, and left out otherwise. Restating it as one of the activity's own sequences
 *   would take reading each scan's command off the source family's maps, which is not done here.
 * * **An activity's mark of needing attention**, whose reasons only a removal of a device writes, and the document's
 *   `about`, on a move: neither is any model's.
 *
 * **What is said once.** A device left out is said, and so is each activity that used it; a key, a screen entry, a
 * sequence, a step or a favourite that names a device left out is not said again, as a takeover says it, nor what runs a
 * sequence that went with it. A thing the toolkit refuses on its own terms is said where it is.
 *
 * **Ids are given afresh**, by the toolkit's own counting, `open` and `givenId`, in the source's order, so a source
 * whose ids run from the first in order, as every document opened from a file does, gets the same ids on a move, and
 * only the record of the highest ids given differs. `AdaptedIds` maps every id of the source carried to its id in the
 * result, so an application follows its selection across.
 *
 * Loads anywhere, like the rest of the main entry: nothing here imports a Node module.
 *
 * @privateRemarks
 * R60.
 */
import { catalogueProtocol } from '../compose/cataloguecodes.ts';
import type { ArchiveProtocol } from '../catalogue/archive.ts';
import { capabilitiesOf } from '../families/capabilities.ts';
import { chooseByModel, familyOfModel } from '../families/registry.ts';
import { NotBuiltError } from '../support/contract.ts';
import type {
  Recipe,
  RecipeActivity,
  RecipeDevice,
  RecipeModel,
  RecipePress,
  RecipeScreenItem,
  RecipeSequenceStep,
} from './recipe.ts';
import {
  ChangeRefused,
  activities,
  addActivity,
  addSequence,
  check,
  create,
  devices,
  open,
  setActivity,
  setDevice,
  setDeviceCommand,
  setKey,
  setLanguage,
  setScreen,
  setSetting,
  type ActivityChanges,
  type ActivityDeviceChoice,
  type ActivityId,
  type ActivityStep,
  type DeviceChanges,
  type DeviceId,
  type KeyAction,
  type Owner,
  type RefusalReason,
  type ScreenItem,
  type SequenceId,
} from './toolkit.ts';

/**
 * Why a change could not be carried, in the toolkit's terms: a reason a change is refused, `RefusalReason`, with the
 * sentence it was refused in, or `not-built`, a function nobody has written yet, with the requirement it waits on. An
 * application words the reason itself and has the sentence for a person where it does not.
 */
export interface AdaptedWhy {
  readonly reason: RefusalReason | 'not-built';
  readonly message: string;
  /** For `not-built`: the requirement the function waits on, `docs/remote-requirements.md`. */
  readonly requirement?: number;
}

/** A member of a device a change writes on its own, `DeviceChanges`, as `AdaptedLeft` names one left out. */
export type AdaptedDevicePart =
  | 'keptOnBetweenActivities'
  | 'deviceKey'
  | 'timing'
  | 'power'
  | 'inputs'
  | 'states'
  | 'channelTuning';

/** A member of an activity a change writes on its own, `ActivityChanges`, as `AdaptedLeft` names one left out. */
export type AdaptedActivityPart =
  | 'powerOrder'
  | 'start'
  | 'end'
  | 'opensOn'
  | 'icon'
  | 'favourites';

/**
 * One thing a move or a copy did not carry, or carried otherwise, a closed list. Every device, activity, sequence and
 * owner is named by its id **in the source**, so an application shows the person what they had:
 *
 * * `device`: the device is not in the result, since the target holds no more devices;
 * * `device-part`: a member of the device the target does not take, `AdaptedDevicePart`, such as a device key on a
 *   model without device keys;
 * * `command`: a change to one command of the device the target does not take;
 * * `activity`: the activity is not in the result, since the target holds no more activities that take part;
 * * `activity-device`: the activity used a device that is not in the result, and the result's activity does not;
 * * `activity-part`: a member of the activity the target does not take, `AdaptedActivityPart`, such as the screen it
 *   opens on on a model without one; on a copy also its mark on the favourite channels, where the target already marks
 *   another activity to show them, since one activity shows them and a copy changes nothing the target held;
 * * `sequence`: one of the activity's own sequences the target does not take;
 * * `key`: one press of a key of a device's own map or an activity's the target does not take, a key it has no place
 *   for, a press its key lacks, a choice its family refuses, or a model whose keys nobody builds yet; on a copy also a
 *   key sending a command of a device that is not copied, `unknown`;
 * * `screen`: the owner's screen whole, where the target takes no screen at all;
 * * `screen-entry`: one entry of the owner's screen, counted from 0 in the source's list, the rest of the screen
 *   carried without it; on a copy also an entry sending a command of a device that is not copied, `unknown`;
 * * `setting`: one of the remote's settings the target does not have, or a value it does not take;
 * * `language`: the language of the remote's fixed words, which the target does not take;
 * * `look`: the look of the screens, `Recipe.choices`, which the target's family does not take;
 * * `favourites`: a device's favourite channels, which the target's build does not take;
 * * `device-renamed`: on a copy, the target already holds a device of that name and is not the same device, so the
 *   one copied is named `name`;
 * * `activity-renamed`: on a copy, the target already holds an activity of that name, so the one copied is named
 *   `name`;
 * * `device-already-held`: on a copy, the target already holds the same device, the same catalogue entry, so what is
 *   copied uses the target's, `as`, and nothing of the source's device is copied.
 */
export type AdaptedLeft =
  | { readonly left: 'device'; readonly device: DeviceId } & AdaptedWhy
  | { readonly left: 'device-part'; readonly device: DeviceId; readonly part: AdaptedDevicePart } & AdaptedWhy
  | { readonly left: 'command'; readonly device: DeviceId; readonly command: string } & AdaptedWhy
  | { readonly left: 'activity'; readonly activity: ActivityId } & AdaptedWhy
  | { readonly left: 'activity-device'; readonly activity: ActivityId; readonly device: DeviceId }
  | { readonly left: 'activity-part'; readonly activity: ActivityId; readonly part: AdaptedActivityPart } & AdaptedWhy
  | { readonly left: 'sequence'; readonly sequence: SequenceId } & AdaptedWhy
  | { readonly left: 'key'; readonly owner: Owner; readonly key: string; readonly press: RecipePress } & AdaptedWhy
  | { readonly left: 'screen'; readonly owner: Owner } & AdaptedWhy
  | { readonly left: 'screen-entry'; readonly owner: Owner; readonly entry: number } & AdaptedWhy
  | { readonly left: 'setting'; readonly setting: string } & AdaptedWhy
  | { readonly left: 'language' } & AdaptedWhy
  | { readonly left: 'look' } & AdaptedWhy
  | { readonly left: 'favourites'; readonly device: DeviceId } & AdaptedWhy
  | { readonly left: 'device-renamed'; readonly device: DeviceId; readonly name: string }
  | { readonly left: 'activity-renamed'; readonly activity: ActivityId; readonly name: string }
  | { readonly left: 'device-already-held'; readonly device: DeviceId; readonly as: DeviceId };

/**
 * Every id of the source that was carried, and its id in the result: a device copied onto one the target already held
 * maps to the target's.
 */
export interface AdaptedIds {
  readonly devices: Readonly<Record<DeviceId, DeviceId>>;
  readonly activities: Readonly<Record<ActivityId, ActivityId>>;
  readonly sequences: Readonly<Record<SequenceId, SequenceId>>;
}

/** A move or a copy done: the document made, what was not carried or carried otherwise, and where each id went. */
export interface Adapted {
  readonly document: Recipe;
  readonly left: readonly AdaptedLeft[];
  readonly ids: AdaptedIds;
}

/**
 * What a copy takes from its source, by id: devices, and activities, each bringing the devices it uses. Either may be
 * left out.
 */
export interface CopyChoice {
  readonly devices?: readonly DeviceId[];
  readonly activities?: readonly ActivityId[];
}

/**
 * **Move a document to another model**: a new document for `model` holding everything of `document` the model can
 * hold, and what was left out, `AdaptedLeft`. Devices and activities keep the source's order, and **where the model
 * holds fewer, the first ones are kept**: the devices past the model's count, and the activities past its count of
 * activities taking part, each left out with every activity's use of a device left out. Everything else is carried
 * through the toolkit's changes, which judge it by the model, and the document's remote settings, language, look,
 * favourite channels and `about` with it. **The document made is a new one, with an id of its own**, so a
 * configuration built from it is never taken for one built from the source.
 *
 * A move to the document's own model gives the document back, with the same ids of devices, activities and sequences
 * where the source's run in order, a new id of the document's own, and nothing left. Refused as `recipe.create`
 * refuses: a model no family serves is not built, `NotBuiltError`, and a model that names no remote is a
 * `RecipeError`, and so is a document that did not come through `recipe.open` or `recipe.create`.
 *
 * @privateRemarks
 * R60; decision 52.
 */
export function moveToModel(document: Recipe, model: RecipeModel): Adapted {

  opened(document);

  const start: Recipe = {
    ...create(model),
    ...(document.about === undefined ? {} : { about: document.about }),
  };
  const adapter = new Adapter(document, start, false);

  adapter.carry(
    document.devices.map((one) => one.id!),
    document.activities.map((one) => one.id!),
  );
  adapter.carryFavourites();
  adapter.carryRemote();

  return adapter.finish();

}

/**
 * **Copy chosen devices and activities from one document into another**: `target` with the devices and activities of
 * `source` that `chosen` names added after its own, each under an id of the target's, and what was left out or carried
 * otherwise, `AdaptedLeft`. **An activity brings the devices it uses**: every device of its list, unless the target
 * already holds the same device, the same catalogue entry, which the activity then uses instead, and nothing of the
 * source's device is copied; where the target holds several of that entry, the one of the same name, or the first. A
 * device chosen is held to the same rule. A device copied brings its favourite channels, after the target's.
 * **Only an activity's list of devices is brought**: a key or a screen entry sending a command of a device that is
 * neither chosen nor in the list is left out as unknown, rather than a device added that the person did not ask for.
 *
 * The devices and activities come in the source's order, after the target's; **where the target holds no more, the
 * first ones are kept**. A name the target already has is given a number, `Name 2`, and reported. Nothing of the
 * target's own is changed: its remote settings, language, look and `about` stay its own, and so does its mark on the
 * favourite channels, so a copied activity's mark is left out where the target marks another.
 *
 * Refused as a `ChangeRefused`, `unknown`, for an id the source does not hold; as a `RecipeError` for a document that
 * did not come through `recipe.open` or `recipe.create`; and as a change on the target's model is refused, a model no
 * family serves.
 *
 * @privateRemarks
 * R60.
 */
export function copyIntoDocument(source: Recipe, target: Recipe, chosen: CopyChoice): Adapted {

  opened(source);
  opened(target);

  const asked = {
    devices: chosen.devices ?? [],
    activities: chosen.activities ?? [],
  };

  for (const id of asked.devices) {
    if (!source.devices.some((one) => one.id === id)) {
      throw new ChangeRefused('unknown', { kind: 'device', device: id }, `the source holds no device ${id}`);
    }
  }

  for (const id of asked.activities) {
    if (!source.activities.some((one) => one.id === id)) {
      throw new ChangeRefused('unknown', { kind: 'activity', activity: id }, `the source holds no activity ${id}`);
    }
  }

  // The devices the chosen activities bring, and the devices chosen, in the source's order.
  const brought = new Set(source.activities
    .filter((one) => asked.activities.includes(one.id!))
    .flatMap((one) => one.devices.map((used) => used.device)));
  const deviceIds = source.devices
    .filter((one) => asked.devices.includes(one.id!) || brought.has(one.name))
    .map((one) => one.id!);
  const activityIds = source.activities
    .filter((one) => asked.activities.includes(one.id!))
    .map((one) => one.id!);

  const adapter = new Adapter(source, target, true);
  adapter.carry(deviceIds, activityIds);
  adapter.carryFavourites();

  return adapter.finish();

}

// ---------------------------------------------------------------------------------------------------
// What both share
// ---------------------------------------------------------------------------------------------------

/**
 * Hold a document to having come through `create` or `open`, by the toolkit's own question, which refuses one that
 * did not, naming the device or activity without an id.
 */
function opened(document: Recipe): void {
  devices(document);
  activities(document);
}

/** A change, or why the toolkit would not make it: a refusal or a function not built. Any other error is thrown on. */
function attempt<T>(change: () => T): { readonly done: T } | { readonly why: AdaptedWhy } {

  try {
    return { done: change() };
  } catch (error) {
    if (error instanceof ChangeRefused) return { why: { reason: error.reason, message: error.message } };
    if (error instanceof NotBuiltError) {
      return { why: { reason: 'not-built', message: error.message, requirement: error.requirement } };
    }
    throw error;
  }

}

/** The first free name of `name` among `taken`: the name itself, or the name and a number from 2. */
function freeName(name: string, taken: ReadonlySet<string>): string {

  let free = name;
  for (let count = 2; taken.has(free); count += 1) free = `${name} ${count}`;

  return free;

}

/**
 * What became of a device of the source, by its name in the source: carried, or copied onto the target's, under an id
 * of the result; left out and said so; or not taken at all, on a copy, a device neither chosen nor brought.
 */
type DeviceFate =
  | { readonly fate: 'carried'; readonly id: DeviceId; readonly name: string }
  | { readonly fate: 'left' }
  | { readonly fate: 'absent' };

/**
 * One move or copy under way: the document being built, what is left, and where each of the source's things went.
 * **Every change goes through the toolkit and keeps the document before it where refused**: a change never changes
 * the document it is given, so a refusal leaves `this.document` as it was and the item is said.
 */
class Adapter {

  private document: Recipe;
  private readonly source: Recipe;
  private readonly copying: boolean;
  private readonly left: AdaptedLeft[] = [];
  private readonly deviceIds: Record<DeviceId, DeviceId> = {};
  private readonly activityIds: Record<ActivityId, ActivityId> = {};
  private readonly sequenceIds: Record<SequenceId, SequenceId> = {};
  /** What became of each device of the source, by its name there. */
  private readonly fates = new Map<string, DeviceFate>();
  /** On a copy, the devices of the source, by name, whose same device the target already held. */
  private readonly alreadyHeld = new Set<string>();

  constructor(source: Recipe, target: Recipe, copying: boolean) {

    this.source = source;
    this.document = target;
    this.copying = copying;

  }

  /** What became of a device of the source by its name, `absent` for one that was never taken. */
  private fateOf(name: string): DeviceFate {
    return this.fates.get(name) ?? { fate: 'absent' };
  }

  /** The source's id of a device by its name there. */
  private sourceDeviceId(name: string): DeviceId {
    return this.source.devices.find((one) => one.name === name)?.id ?? name;
  }

  /** The devices and the activities named, in the source's order, with everything each holds. */
  carry(deviceIds: readonly DeviceId[], activityIds: readonly ActivityId[]): void {

    const chosen = this.source.devices.filter((one) => deviceIds.includes(one.id!));

    this.addDevices(chosen);
    for (const device of chosen) this.carryDevice(device);

    for (const activity of this.source.activities) {
      if (activityIds.includes(activity.id!)) this.carryActivity(activity);
    }

  }

  /** The result, held once more to the reader through `open`, which gives back an opened document unchanged. */
  finish(): Adapted {

    const ids: AdaptedIds = {
      devices: { ...this.deviceIds },
      activities: { ...this.activityIds },
      sequences: { ...this.sequenceIds },
    };

    return { document: open(this.document), left: [...this.left], ids };

  }

  // -------------------------------------------------------------------------------------------------
  // Devices
  // -------------------------------------------------------------------------------------------------

  /**
   * **The devices added in one go, each bare**: its name, its catalogue entry and its definition as the source carries
   * it, with the protocol definitions its commands are written in, and an id given by `open`. A device past the model's
   * count is left out, the first ones kept; on a copy, one the target already holds the same is not added, and one whose
   * name the target has is given a number.
   */
  private addDevices(chosen: readonly RecipeDevice[]): void {

    const max = maxDevicesOf(this.document.model);
    const model = this.document.model.name;
    const held = [...this.document.devices];
    const taken = new Set(held.map((one) => one.name));
    const added: { readonly source: RecipeDevice; readonly name: string }[] = [];

    for (const device of chosen) {

      const same = this.copying ? sameDevice(held, device) : undefined;

      if (same !== undefined) {
        this.fates.set(device.name, { fate: 'carried', id: same.id!, name: same.name });
        this.alreadyHeld.add(device.name);
        this.deviceIds[device.id!] = same.id!;
        this.left.push({ left: 'device-already-held', device: device.id!, as: same.id! });
        continue;
      }

      if (max !== undefined && held.length + added.length >= max) {
        this.fates.set(device.name, { fate: 'left' });
        this.left.push({
          left: 'device',
          device: device.id!,
          reason: 'over-limit',
          message: `a ${model} holds ${max} devices, and the document holds that many`,
        });
        continue;
      }

      const name = freeName(device.name, taken);
      taken.add(name);
      added.push({ source: device, name });

      if (name !== device.name) this.left.push({ left: 'device-renamed', device: device.id!, name });

    }

    if (added.length === 0) return;

    const bare = added.map((one): RecipeDevice => ({
      name: one.name,
      device: one.source.device,
      ...(one.source.definition === undefined ? {} : { definition: one.source.definition }),
    }));
    const protocols = protocolsFor(this.source, added.map((one) => one.source), this.document.protocols);

    this.document = open({
      ...this.document,
      devices: [...this.document.devices, ...bare],
      ...(protocols.length === 0 ? {} : { protocols }),
    });

    // `open` gives the ids in order, after every device the document held.
    const given = this.document.devices.slice(held.length);
    added.forEach((one, at) => {
      const id = given[at]!.id!;
      this.fates.set(one.source.name, { fate: 'carried', id, name: one.name });
      this.deviceIds[one.source.id!] = id;
    });

  }

  /**
   * Everything a device states beyond its definition, through the toolkit's changes: its commands' codes and tuning,
   * each member of `DeviceChanges` on its own, its commands taken away, then its own map's keys and its own screen. A
   * device the target already held, on a copy, takes nothing of the source's.
   */
  private carryDevice(device: RecipeDevice): void {

    const fate = this.fateOf(device.name);
    if (fate.fate !== 'carried' || this.alreadyHeld.has(device.name)) return;

    const id = fate.id;
    const from = device.id!;
    const commands = Object.entries(device.commands ?? {});

    // A code first, since a step of the device's power or inputs may send a command only its own code adds.
    for (const [name, command] of commands) {
      if (command.removed === true) continue;
      const change = {
        ...(command.code === undefined ? {} : { code: command.code }),
        ...(command.sending === undefined ? {} : { sending: command.sending }),
      };
      this.change(
        () => setDeviceCommand(this.document, id, name, change),
        (why) => ({ left: 'command', device: from, command: name, ...why }),
      );
    }

    const parts: readonly [AdaptedDevicePart, DeviceChanges | undefined][] = [
      ['keptOnBetweenActivities', device.poweredOnBetweenActivities === true ? { keptOnBetweenActivities: true } : undefined],
      ['deviceKey', device.key === undefined ? undefined : { deviceKey: device.key }],
      ['timing', device.timing === undefined ? undefined : { timing: device.timing }],
      ['power', device.power === undefined ? undefined : { power: device.power }],
      ['inputs', device.inputs === undefined ? undefined : { inputs: device.inputs }],
      ['states', device.states === undefined ? undefined : { states: device.states }],
      ['channelTuning', device.channelTuning === undefined ? undefined : { channelTuning: device.channelTuning }],
    ];

    for (const [part, changes] of parts) {
      if (changes === undefined) continue;
      this.change(
        () => setDevice(this.document, id, changes),
        (why) => ({ left: 'device-part', device: from, part, ...why }),
      );
    }

    // A command taken away last, so nothing carried above names it.
    for (const [name, command] of commands) {
      if (command.removed !== true) continue;
      this.change(
        () => setDeviceCommand(this.document, id, name, 'removed'),
        (why) => ({ left: 'command', device: from, command: name, ...why }),
      );
    }

    this.carryKeys({ device: from }, { device: id }, device.keys, undefined);
    this.carryScreen({ device: from }, { device: id }, device.screen, undefined);

  }

  // -------------------------------------------------------------------------------------------------
  // Activities
  // -------------------------------------------------------------------------------------------------

  /**
   * **An activity, through the toolkit's changes**: added with no device, which no limit refuses, then given its devices
   * and its switch in one change, which the limit of activities taking part judges, so an activity past it is left out
   * whole; then its own sequences, each member of `ActivityChanges` on its own, its keys and its screen.
   */
  private carryActivity(activity: RecipeActivity): void {

    const from = activity.id!;
    const before = this.document;
    const taken = new Set(this.document.activities.map((one) => one.name));
    const name = freeName(activity.name, taken);

    const added = this.attemptChange(() => addActivity(this.document, {
      name,
      type: activity.type,
      devices: [],
    }));

    if ('why' in added) {
      this.left.push({ left: 'activity', activity: from, ...added.why });
      return;
    }

    this.document = added.done;
    const id = this.document.activities.at(-1)!.id!;

    // Its devices, each carried one by the id the result gives it; one left out is said, once per activity, and only
    // once the activity is known to be carried, since an activity left out whole takes what it used with it unsaid.
    const used: ActivityDeviceChoice[] = [];
    const without: AdaptedLeft[] = [];
    for (const one of activity.devices) {
      const fate = this.fateOf(one.device);
      if (fate.fate === 'carried') {
        used.push({
          device: fate.id,
          ...(one.input === undefined ? {} : { input: one.input }),
          roles: [...one.roles],
        });
      } else {
        without.push({ left: 'activity-device', activity: from, device: this.sourceDeviceId(one.device) });
      }
    }

    const joined = this.attemptChange(() => setActivity(this.document, id, {
      devices: used,
      ...(activity.enabled === false ? { enabled: false } : {}),
    }));

    if ('why' in joined) {
      // Past the limit, the activity goes whole, the one it was added as with it.
      this.document = before;
      this.left.push({ left: 'activity', activity: from, ...joined.why });
      return;
    }

    this.document = joined.done;
    this.activityIds[from] = id;
    if (name !== activity.name) this.left.push({ left: 'activity-renamed', activity: from, name });
    this.left.push(...without);

    const sequences = this.carrySequences(activity, id);

    for (const [part, changes] of this.activityParts(activity, sequences)) {
      this.change(
        () => setActivity(this.document, id, changes),
        (why) => ({ left: 'activity-part', activity: from, part, ...why }),
      );
    }

    // A mark of needing attention is a record no change writes but a removal: carried as it stands.
    if (activity.attention !== undefined) {
      this.document = {
        ...this.document,
        activities: this.document.activities.map((one) => (one.id === id ? { ...one, attention: activity.attention! } : one)),
      };
    }

    this.carryKeys({ activity: from }, { activity: id }, activity.keys, sequences);
    this.carryScreen({ activity: from }, { activity: id }, activity.screen, sequences);

  }

  /**
   * The activity's own sequences, each through `addSequence`: its steps by the ids the result gives its devices. One
   * with a step to a device left out goes with that device and is not said again; one the toolkit refuses is said.
   * Answers each sequence's id in the result by its name, the way keys, entries and steps name one.
   */
  private carrySequences(activity: RecipeActivity, id: ActivityId): Map<string, SequenceId | 'gone'> {

    const found = new Map<string, SequenceId | 'gone'>();

    for (const sequence of activity.sequences ?? []) {

      const steps = this.steps(sequence.steps);

      if (steps === 'device-left-out') {
        found.set(sequence.name, 'gone');
        continue;
      }

      const added = this.attemptChange(() => addSequence(this.document, id, { name: sequence.name, steps }));

      if ('why' in added) {
        found.set(sequence.name, 'gone');
        this.left.push({ left: 'sequence', sequence: sequence.id!, ...added.why });
        continue;
      }

      this.document = added.done;
      const given = this.document.activities.find((one) => one.id === id)!.sequences!.at(-1)!.id!;
      found.set(sequence.name, given);
      this.sequenceIds[sequence.id!] = given;

    }

    return found;

  }

  /**
   * The members of an activity a change writes on its own, each by the ids of the result: those naming a device or a
   * sequence that went are given without it, said once with what went. On a copy, the mark on the favourite channels is
   * kept off where the target already marks another activity, said as refused `invalid`.
   */
  private activityParts(
    activity: RecipeActivity,
    sequences: ReadonlyMap<string, SequenceId | 'gone'>,
  ): [AdaptedActivityPart, ActivityChanges][] {

    const out: [AdaptedActivityPart, ActivityChanges][] = [];

    if (activity.powerOrder !== undefined) {
      const order = activity.powerOrder
        .map((name) => this.fateOf(name))
        .flatMap((fate) => (fate.fate === 'carried' ? [fate.id] : []));
      if (order.length > 0) out.push(['powerOrder', { powerOrder: order }]);
    }

    for (const when of ['start', 'end'] as const) {
      const steps = activity[when];
      if (steps === undefined) continue;
      const given = steps.flatMap((step): ActivityStep[] => {
        if ('pause' in step) return [{ pause: step.pause }];
        if ('sequence' in step) {
          const found = sequences.get(step.sequence);
          return found === undefined || found === 'gone' ? [] : [{ sequence: found }];
        }
        const fate = this.fateOf(step.device);
        if (fate.fate !== 'carried') return [];
        return ['channel' in step ? { device: fate.id, channel: step.channel } : { device: fate.id, command: step.command }];
      });
      if (given.length > 0) out.push([when, when === 'start' ? { start: given } : { end: given }]);
    }

    if (activity.opensOn !== undefined) out.push(['opensOn', { opensOn: activity.opensOn }]);
    if (activity.icon !== undefined) out.push(['icon', { icon: activity.icon }]);

    if (activity.favourites !== undefined) {
      const marked = this.copying && activity.favourites
        ? this.document.activities.find((one) => one.favourites === true)
        : undefined;
      if (marked === undefined) {
        out.push(['favourites', { favourites: activity.favourites }]);
      } else {
        this.left.push({
          left: 'activity-part',
          activity: activity.id!,
          part: 'favourites',
          reason: 'invalid',
          message: `the document marks activity ${marked.name} to show the favourite channels, and one activity shows them`,
        });
      }
    }

    return out;

  }

  // -------------------------------------------------------------------------------------------------
  // Keys and screens
  // -------------------------------------------------------------------------------------------------

  /**
   * An owner's keys, each press through `setKey` on its own, so each one refused is said at its key. A press naming a
   * device or a sequence that went is not said again; on a copy, one naming a device that is not copied is said as
   * unknown, since the toolkit would refuse it as one the document does not hold.
   */
  private carryKeys(
    from: Owner,
    to: Owner,
    keys: RecipeDevice['keys'],
    sequences: ReadonlyMap<string, SequenceId | 'gone'> | undefined,
  ): void {

    for (const key of keys ?? []) {

      const press = key.press ?? 'short';
      const said = (why: AdaptedWhy): AdaptedLeft => ({ left: 'key', owner: from, key: key.key, press, ...why });
      let action: KeyAction;

      if ('nothing' in key.action) {
        action = { nothing: true };
      } else if ('sequence' in key.action) {
        const found = sequences?.get(key.action.sequence);
        if (found === 'gone') continue;
        // A sequence written out on the screen, the form of version 1, has no id a key names it by in the result.
        action = { sequence: found ?? key.action.sequence };
      } else {
        const fate = this.fateOf(key.action.device);
        if (fate.fate === 'left') continue;
        if (fate.fate === 'absent') {
          this.left.push(said(notCopied(key.action.device)));
          continue;
        }
        action = { device: fate.id, command: key.action.command };
      }

      const place = {
        owner: to,
        key: key.key,
        ...(key.press === undefined ? {} : { press: key.press }),
      };

      this.change(() => setKey(this.document, place, action), said);

    }

  }

  /**
   * **An owner's screen, through `setScreen`**: the list whole where the toolkit takes it. Where it refuses, an empty
   * list asks whether the model takes a screen at all: one it refuses too is the screen left out whole, in its words;
   * otherwise each entry is asked on its own and those refused are said, the rest stated without them. An entry naming
   * a device or a sequence that went is not said again; a sequence written out with scan codes is carried as written
   * where the target's family is the source's and said otherwise.
   */
  private carryScreen(
    from: Owner,
    to: Owner,
    items: readonly RecipeScreenItem[] | undefined,
    sequences: ReadonlyMap<string, SequenceId | 'gone'> | undefined,
  ): void {

    if (items === undefined) return;

    // Each entry of the source, by its place there: what the toolkit is given for it, or written as it stands. An entry
    // left out is said only once the screen is known to be carried, since a screen left out whole is said once.
    const entries: { readonly at: number; readonly item?: ScreenItem; readonly written?: RecipeScreenItem }[] = [];
    const entriesLeft: AdaptedLeft[] = [];
    const scans = scanTranslation(this.source.model, this.document.model);

    items.forEach((item, at) => {

      if ('sequence' in item && item.steps !== undefined) {

        // A step to a device that went takes the sequence with it, said with the device.
        if (item.steps.some((step) => 'device' in step && this.fateOf(step.device).fate !== 'carried')) return;

        const steps: RecipeSequenceStep[] = [];
        for (const step of item.steps) {
          if ('pause' in step) {
            steps.push(step);
            continue;
          }
          const scan = scans(step.scan);
          if (scan === undefined) {
            entriesLeft.push({
              left: 'screen-entry',
              owner: from,
              entry: at,
              reason: 'not-on-this-model',
              message: `the sequence ${item.sequence} sends the key of scan code ${step.scan} of a ${this.source.model.name}, which has no key of the same name on a ${this.document.model.name}`,
            });
            return;
          }
          steps.push({ device: (this.fateOf(step.device) as { readonly name: string }).name, scan });
        }

        entries.push({ at, written: { sequence: item.sequence, steps } });
        return;

      }

      if ('sequence' in item) {
        const found = sequences?.get(item.sequence);
        if (found === 'gone') return;
        entries.push({ at, item: { sequence: found ?? item.sequence } });
        return;
      }

      const fate = this.fateOf(item.device);
      if (fate.fate === 'left') return;
      if (fate.fate === 'absent') {
        entriesLeft.push({ left: 'screen-entry', owner: from, entry: at, ...notCopied(item.device) });
        return;
      }

      entries.push({
        at,
        item: {
          device: fate.id,
          command: item.command,
          ...(item.label === undefined ? {} : { label: item.label }),
          // What it shows and what stands behind it go with it, decision 53; a model whose build draws neither has
          // the check say so, as for any field its build does not read.
          ...(item.icon === undefined ? {} : { icon: item.icon }),
          ...(item.blank === undefined ? {} : { blank: item.blank }),
          ...(item.circle === undefined ? {} : { circle: item.circle }),
        },
      });

    });

    const given = (kept: typeof entries): ScreenItem[] => kept.flatMap((one) => (one.item === undefined ? [] : [one.item]));
    let kept = entries;
    let whole = this.attemptChange(() => setScreen(this.document, to, given(kept)));

    if ('why' in whole) {

      const none = this.attemptChange(() => setScreen(this.document, to, []));
      if ('why' in none) {
        this.left.push({ left: 'screen', owner: from, ...none.why });
        return;
      }

      kept = entries.filter((one) => {
        if (one.item === undefined) return true;
        const alone = this.attemptChange(() => setScreen(this.document, to, [one.item!]));
        if ('why' in alone) entriesLeft.push({ left: 'screen-entry', owner: from, entry: one.at, ...alone.why });
        return 'done' in alone;
      });
      whole = this.attemptChange(() => setScreen(this.document, to, given(kept)));
      if ('why' in whole) {
        this.left.push({ left: 'screen', owner: from, ...whole.why });
        return;
      }

    }

    // The entries said in the order of the source's list.
    this.left.push(...entriesLeft.sort((a, b) => (a as { entry: number }).entry - (b as { entry: number }).entry));
    this.document = whole.done;
    if (!kept.some((one) => one.written !== undefined)) return;

    // The toolkit's list, with each entry written out as it stands put back at its place: no change writes one.
    const stated = 'device' in to
      ? this.document.devices.find((one) => one.id === to.device)!.screen ?? []
      : this.document.activities.find((one) => one.id === to.activity)!.screen ?? [];
    let next = 0;
    const screen = kept.map((one) => one.written ?? stated[next++]!);

    // Only an activity's screen holds a sequence, so only an activity's is written here.
    if ('activity' in to) {
      this.document = {
        ...this.document,
        activities: this.document.activities.map((one) => (one.id === to.activity ? { ...one, screen } : one)),
      };
    }

  }

  // -------------------------------------------------------------------------------------------------
  // The remote's own
  // -------------------------------------------------------------------------------------------------

  /**
   * On a move, what is the document's and no device's or activity's: each setting through `setSetting`, the language
   * through `setLanguage`, and the look where the target's family takes it.
   */
  carryRemote(): void {

    for (const [setting, value] of Object.entries(this.source.settings ?? {})) {
      this.change(
        () => setSetting(this.document, setting, value),
        (why) => ({ left: 'setting', setting, ...why }),
      );
    }

    const language = this.source.language;
    if (language !== undefined) {
      this.change(() => setLanguage(this.document, language), (why) => ({ left: 'language', ...why }));
    }

    if (this.source.choices !== undefined) this.carryLook(this.source.choices);

  }

  /**
   * The look, whole, where the target's family judges it and takes it, `Family.choicesRefusal`; `setLook` writes none
   * yet, so it is written as the source states it. A family that judges no choice makes none, and the look is left out.
   */
  private carryLook(choices: NonNullable<Recipe['choices']>): void {

    const { family } = chooseByModel(this.document.model);
    const withLook: Recipe = { ...this.document, choices };
    const judge = family.kind === 'compiled' ? family.choicesRefusal : undefined;
    const why = judge === undefined
      ? `a ${this.document.model.name}'s family makes no choice of the look a document states`
      : judge(withLook);

    if (why === undefined) {
      this.document = withLook;
      return;
    }

    this.left.push({ left: 'look', reason: 'not-on-this-model', message: why });

  }

  /**
   * **Each carried device's favourite channels**, as the source states them, after those the document holds, then held
   * to `recipe.check`: those its build refuses, at the favourites' place, are left out in its words. They are written as
   * the source states them, names included, and not through `setFavourites`, which answers not built on a model whose
   * build writes none, so `check` alone judges them. A device left out takes its favourites with it
   * unsaid, and so, on a copy, does one the target already held, whose favourites stay the target's.
   */
  carryFavourites(): void {

    const carried = (this.source.favourites ?? []).flatMap((one) => {
      const fate = this.fateOf(one.device);
      if (fate.fate !== 'carried' || this.alreadyHeld.has(one.device)) return [];
      return [{ device: fate.name, channels: [...one.channels], id: fate.id, from: this.sourceDeviceId(one.device) }];
    });

    if (carried.length === 0) return;

    const own = this.document.favourites ?? [];
    const stated = (kept: typeof carried): NonNullable<Recipe['favourites']> => [
      ...own,
      ...kept.map((one) => ({ device: one.device, channels: one.channels })),
    ];
    const refused = new Map<DeviceId, AdaptedWhy>();

    for (const problem of check(open({ ...this.document, favourites: stated(carried) }))) {
      if (problem.severity !== 'error' || problem.place.kind !== 'favourite') continue;
      const reason = problem.code === 'over-limit' || problem.code === 'invalid' ? problem.code : 'not-on-this-model';
      if (!refused.has(problem.place.device)) refused.set(problem.place.device, { reason, message: problem.message });
    }

    for (const one of carried) {
      const why = refused.get(one.id);
      if (why !== undefined) this.left.push({ left: 'favourites', device: one.from, ...why });
    }

    const kept = carried.filter((one) => !refused.has(one.id));
    if (kept.length > 0) this.document = { ...this.document, favourites: stated(kept) };

  }

  // -------------------------------------------------------------------------------------------------
  // Changes
  // -------------------------------------------------------------------------------------------------

  /** A change of the toolkit, its document kept where it is made, or `said` where it is refused. */
  private change(make: () => { readonly document: Recipe }, said: (why: AdaptedWhy) => AdaptedLeft): void {

    const made = attempt(make);
    if ('done' in made) this.document = made.done.document;
    else this.left.push(said(made.why));

  }

  /** A change of the toolkit, its document or why it is refused, for a caller that decides what follows. */
  private attemptChange(make: () => { readonly document: Recipe }): { readonly done: Recipe } | { readonly why: AdaptedWhy } {

    const made = attempt(make);

    return 'done' in made ? { done: made.done.document } : made;

  }

  /**
   * A sequence's steps by the ids of the result, or `device-left-out` where one sends to a device that went, which the
   * device's leaving already says.
   */
  private steps(steps: NonNullable<RecipeActivity['sequences']>[number]['steps']): 'device-left-out' | ({ readonly device: DeviceId; readonly command: string } | { readonly pause: number })[] {

    const out: ({ readonly device: DeviceId; readonly command: string } | { readonly pause: number })[] = [];

    for (const step of steps) {
      if ('pause' in step) {
        out.push({ pause: step.pause });
        continue;
      }
      const fate = this.fateOf(step.device);
      if (fate.fate !== 'carried') return 'device-left-out';
      out.push({ device: fate.id, command: step.command });
    }

    return out;

  }

}

/** Why a key or an entry is not copied: it sends a command of a device the copy does not take, unknown to the target. */
function notCopied(device: string): AdaptedWhy {
  return {
    reason: 'unknown',
    message: `it sends a command of ${device}, which is not copied: only the devices chosen and those an activity uses come with it`,
  };
}

/** The most devices a model holds, as its capabilities state it, the answer `addDevice` reads; undefined where none is stated. */
function maxDevicesOf(model: RecipeModel): number | undefined {
  return capabilitiesOf(chooseByModel(model).skin)?.properties.maxDevices;
}

/**
 * **A key's scan code on one model as the scan code of the same key on another**, for a sequence written out with scan
 * codes, the form of version 1, whose step sends what a device's key sends. A scan code is a number of one family's
 * firmware, so on the same family it stays as it is; between two families it goes through the key's word, Logitech's,
 * the same key on every model that has it, `RecipeKey`: the word the source family's builder reports the scan for,
 * `RecipeKeyBuilder.scanOf`, and that word's scan on the target's. Undefined where either family states no word for it,
 * a key the other model lacks among them.
 */
function scanTranslation(from: RecipeModel, to: RecipeModel): (scan: number) => number | undefined {

  const source = familyOfModel(from);
  const target = familyOfModel(to);

  if (source === target) return (scan) => scan;

  const sourceKeys = source.kind === 'compiled' ? source.recipeKeys : undefined;
  const targetKeys = target.kind === 'compiled' ? target.recipeKeys : undefined;

  return (scan) => {
    const word = sourceKeys?.keys.find((key) => sourceKeys.scanOf(key) === scan);
    return word === undefined ? undefined : targetKeys?.scanOf(word);
  };

}

/**
 * **The same device among a target's**: one of the same catalogue entry, `RecipeDevice.device`; where several are, the
 * one of the same name, or the first.
 */
function sameDevice(held: readonly RecipeDevice[], device: RecipeDevice): RecipeDevice | undefined {

  const same = held.filter((one) => one.device === device.device);

  return same.find((one) => one.name === device.name) ?? same[0];

}

/**
 * The protocol definitions of `source` the devices given are written in, by the one reading of which definition a
 * command's code names, `catalogueProtocol`, added after those `held`, which are kept as they are: in the source's
 * order, and one the document already holds by name not again.
 */
function protocolsFor(
  source: Recipe,
  carried: readonly RecipeDevice[],
  held: Recipe['protocols'],
): Readonly<Record<string, unknown>>[] {

  const byName = new Map((source.protocols ?? []).map((one) => [String(one['name']), one as unknown as ArchiveProtocol]));
  const used = new Set<string>();

  for (const device of carried) {
    for (const command of device.definition?.commands ?? []) {
      const found = catalogueProtocol(command.keycode, byName);
      if (found !== undefined) used.add(found.name);
    }
  }

  const already = new Set((held ?? []).map((one) => String(one['name'])));
  const added = (source.protocols ?? []).filter((one) => used.has(String(one['name'])) && !already.has(String(one['name'])));

  return [...(held ?? []), ...added];

}
