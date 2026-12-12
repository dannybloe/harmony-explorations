/**
 * **Devices and activities imported from one document into another**, empty or not and of any model, each adapted to
 * what the target can hold. One function, `copyIntoDocument`: moving a whole setup to another model is the import of
 * everything into an empty document of that model. What could not be carried comes back beside the document as data,
 * `AdaptedLeft`, a closed list an application words itself, as a takeover's does, `TakeoverLeft`.
 *
 * **The import makes no choice of its own.** Three things only the person can settle, and each comes back as a
 * question, `AdaptedQuestion`, with the target unchanged: a device the target already holds with the same content,
 * which may be used or copied again; a name the target already uses; and more chosen than the target's limits leave
 * room for, where which to leave out is the person's. The application asks, and imports again with the answers in
 * `CopyChoice`.
 *
 * **What the target can hold is never judged here.** The document is built by the toolkit's own changes, `setDevice`,
 * `setDeviceCommand`, `addActivity`, `setActivity`, `addSequence`, `setKey` and `setScreen`, each given what the
 * source states, and what a change refuses is what the target cannot hold: a `ChangeRefused`, with its reason and its
 * sentence, or a `NotBuiltError`, with what is not built yet. So a key the model has no place for, a press it
 * lacks or a screen on a model without one is left out in the toolkit's words, and nothing here holds a second copy of
 * a rule. A limit is the toolkit's too: the import counts what the toolkit refuses as over the limit and asks.
 *
 * **What a change writes whatever the model is carried**, as the toolkit carries it: a device's timing, power, inputs,
 * states and channel tuning, a command's code and tuning, an activity's power order, extra steps, sequences and its mark
 * on the favourites. A document may state what the model's build does not read yet; `recipe.check` lists it, as it
 * lists it for any document, and the build refuses it by name.
 *
 * **Where no toolkit change writes a field, the field is carried as the source states it**, and each says why:
 *
 * * **A device's definition**, its record, its commands and where it came from, with the protocol definitions its
 *   commands are written in. `addDevice` takes a device as a search fetched it and refuses one whose source is not
 *   known; a device carried from one document into another is the same definition moved, and its source,
 *   known or not, moves with it unchanged, never filled in. It is never looked up in the catalogue again: refreshing a
 *   device from its source is the library's route.
 * * **The library entry a device was copied from**, `RecipeDevice.copiedFrom`, which no toolkit change writes: the same
 *   device moved follows the same entry.
 * * **Favourite channels**, `Recipe.favourites`, which `setFavourites` does not build yet: carried per device and then
 *   held to `recipe.check`, so a device's favourites the target's build refuses, `Family.buildRefusals`, are left out
 *   in the build's words.
 * * **An activity's mark of needing attention**, whose reasons only a removal of a device writes.
 *
 * **What is the target's own stays its own**: its remote settings, the language of its fixed words, its look and its
 * `about` are no device's or activity's, and an import into an empty document leaves them as that document has them.
 *
 * **What is said once.** A thing the toolkit refuses is said where it is; a key, a screen entry, a sequence or a step
 * that goes with it is not said again.
 *
 * **Ids are given by the target's own counting**, `open` and `givenId`, after its own, in the source's order, so a
 * source whose ids run from the first in order, as every document opened from a file does, keeps them when imported
 * into an empty document. `AdaptedIds` maps every id of the source carried to its id in the result, so an application
 * follows its selection across.
 *
 * Loads anywhere, like the rest of the main entry: nothing here imports a Node module.
 */
import { ArchiveError } from '../catalogue/archive.ts';
import { catalogueProtocol } from '../compose/cataloguecodes.ts';
import type { ArchiveProtocol } from '../catalogue/archive.ts';
import { capabilitiesOf } from '../families/capabilities.ts';
import { chooseByModel } from '../families/registry.ts';
import { NotBuiltError } from '../support/contract.ts';
import { deviceVersion } from './library.ts';
import { isChannelEntry, RecipeError } from './recipe.ts';
import type {
  Recipe,
  RecipeActivity,
  RecipeDevice,
  RecipeModel,
  RecipePress,
  RecipeScreenItem,
} from './recipe.ts';
import {
  ChangeRefused,
  activities,
  addActivity,
  addSequence,
  check,
  devices,
  keys as keyAnswers,
  open,
  resetKeys,
  setActivity,
  setDevice,
  setDeviceCommand,
  setFavourites,
  setKey,
  setScreen,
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
 * sentence it was refused in, or `not-built`, a function nobody has written yet, with its sentence. An application
 * words the reason itself and has the sentence for a person where it does not.
 */
export interface AdaptedWhy {
  readonly reason: RefusalReason | 'not-built';
  readonly message: string;
}

/** A member of a device a change writes on its own, `DeviceChanges`, as `AdaptedLeft` names one left out. */
export type AdaptedDevicePart =
  | 'keptOnBetweenActivities'
  | 'alwaysSendInput'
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
  | 'activityKey'
  | 'icon'
  | 'favourites';

/**
 * One thing an import did not carry, a closed list. Every device, activity, sequence and owner is named by its id **in
 * the source**, so an application shows the person what they had:
 *
 * * `device-part`: a member of the device the target does not take, `AdaptedDevicePart`, such as a device key on a
 *   model without device keys;
 * * `command`: a change to one command of the device the target does not take;
 * * `activity`: the activity is not in the result, since the toolkit refuses it on the target;
 * * `activity-part`: a member of the activity the target does not take, `AdaptedActivityPart`, such as the screen it
 *   opens on on a model without one; also its mark on the favourite channels, where the target already marks another
 *   activity to show them, and its activity key, where taking it would take it off an activity the target held, since
 *   one activity shows them, one activity holds a key, and an import changes nothing the target held;
 * * `sequence`: one of the activity's own sequences the target does not take;
 * * `key`: one press of a key of a device's own map or an activity's the target does not take, a key it has no place
 *   for, a press its key lacks, a choice its family refuses, or a model whose keys nobody builds yet; also a key
 *   sending a command of a device that is not imported, `unknown`;
 * * `screen`: the owner's screen whole, where the target takes no screen at all;
 * * `screen-entry`: one entry of the owner's screen, counted from 0 in the source's list, the rest of the screen
 *   carried without it; also an entry sending a command of a device that is not imported, `unknown`;
 * * `favourites`: a device's favourite channels, which the target's build does not take.
 */
export type AdaptedLeft =
  | { readonly left: 'device-part'; readonly device: DeviceId; readonly part: AdaptedDevicePart } & AdaptedWhy
  | { readonly left: 'command'; readonly device: DeviceId; readonly command: string } & AdaptedWhy
  | { readonly left: 'activity'; readonly activity: ActivityId } & AdaptedWhy
  | { readonly left: 'activity-part'; readonly activity: ActivityId; readonly part: AdaptedActivityPart } & AdaptedWhy
  | { readonly left: 'sequence'; readonly sequence: SequenceId } & AdaptedWhy
  | { readonly left: 'key'; readonly owner: Owner; readonly key: string; readonly press: RecipePress } & AdaptedWhy
  | { readonly left: 'screen'; readonly owner: Owner } & AdaptedWhy
  | { readonly left: 'screen-entry'; readonly owner: Owner; readonly entry: number } & AdaptedWhy
  | { readonly left: 'favourites'; readonly device: DeviceId } & AdaptedWhy;

/**
 * One thing only the person can settle before an import goes ahead, a closed list, each answered in `CopyChoice`. While
 * any is open the import changes nothing, so an application asks them all and imports again. Devices and activities
 * are named by their ids in the source, a device of the target by its id there:
 *
 * * `same-device`: the target already holds `held`, each with the same content as `device`, as the library recognises
 *   the same device, `library.deviceVersion`; answered in `CopyChoice.sameDevices`, one of `held` to use it, or
 *   `copy` to add the device again;
 * * `device-name`: the target already holds a device named `name`, the name the device would be added under;
 *   answered in `CopyChoice.deviceNames`;
 * * `activity-name`: the same of an activity; answered in `CopyChoice.activityNames`;
 * * `fewer-devices`: the devices to add are `over` more than the target has room for, after what it holds, in the
 *   toolkit's words; answered by choosing fewer, or by using devices the target holds;
 * * `fewer-activities`: the activities taking part are `over` more than the target has room for, after what it holds,
 *   in the toolkit's words; answered by choosing fewer.
 */
export type AdaptedQuestion =
  | { readonly ask: 'same-device'; readonly device: DeviceId; readonly held: readonly DeviceId[] }
  | { readonly ask: 'device-name'; readonly device: DeviceId; readonly name: string }
  | { readonly ask: 'activity-name'; readonly activity: ActivityId; readonly name: string }
  | { readonly ask: 'fewer-devices'; readonly over: number; readonly message: string }
  | { readonly ask: 'fewer-activities'; readonly over: number; readonly message: string };

/**
 * Every id of the source that was carried, and its id in the result: a device the person chose to use the target's for
 * maps to the target's.
 */
export interface AdaptedIds {
  readonly devices: Readonly<Record<DeviceId, DeviceId>>;
  readonly activities: Readonly<Record<ActivityId, ActivityId>>;
  readonly sequences: Readonly<Record<SequenceId, SequenceId>>;
}

/**
 * An import done, or asked about: the document made, what was not carried, and where each id went; or, where a
 * question is open, the target as given, nothing left and no id, and the questions.
 */
export interface Adapted {
  readonly document: Recipe;
  readonly left: readonly AdaptedLeft[];
  readonly ids: AdaptedIds;
  readonly questions: readonly AdaptedQuestion[];
}

/**
 * What an import takes from its source, by id: devices, and activities, each bringing the devices it uses. Either may
 * be left out. Then the person's answers to its questions, `AdaptedQuestion`, each by the source's id:
 *
 * * `sameDevices`: for a device the target already holds with the same content, the target's device to use, or `copy`
 *   to add it again. An answer naming a device that is not the same is refused;
 * * `deviceNames` and `activityNames`: the name to add a device or an activity under, in place of its own.
 *
 * An answer to a question that does not arise is not used.
 */
export interface CopyChoice {
  readonly devices?: readonly DeviceId[];
  readonly activities?: readonly ActivityId[];
  readonly sameDevices?: Readonly<Record<DeviceId, DeviceId | 'copy'>>;
  readonly deviceNames?: Readonly<Record<DeviceId, string>>;
  readonly activityNames?: Readonly<Record<ActivityId, string>>;
}

/**
 * **Import chosen devices and activities from one document into another**: `target` with the devices and activities
 * of `source` that `chosen` names added after its own, each under an id of the target's, and what was left out,
 * `AdaptedLeft`; or, while the person has something to settle, the target unchanged and the questions,
 * `AdaptedQuestion`. **An activity brings the devices it uses**: every device of its list, each copied whole, or the
 * target's own where the person answered so. A device copied brings its favourite channels, after the target's.
 * **Only an activity's list of devices is brought**: a key or a screen entry sending a command of a device that is
 * neither chosen nor in the list is left out as unknown, rather than a device added that the person did not ask for.
 *
 * The devices and activities come in the source's order, after the target's. Nothing of the target's own is changed:
 * its remote settings, language, look and `about` stay its own, and so does its mark on the favourite channels and
 * every activity key it holds. **A whole setup moved to another model** is every device and activity of the source
 * imported into an empty document of that model, `recipe.create`.
 *
 * Refused as a `ChangeRefused`, `unknown`, for an id the source does not hold, and `invalid` for an answer naming a
 * device of the target that is not the same device; as a `RecipeError` for a document that did not come through
 * `recipe.open` or `recipe.create`; and as a change on the target's model is refused, a model no family serves.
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

  const settled = settle(source, target, deviceIds, activityIds, chosen);

  if (settled.questions.length > 0) return unchanged(target, settled.questions);

  const adapter = new Adapter(source, target, settled);
  adapter.carry(deviceIds, activityIds);
  adapter.carryFavourites();

  // Past a limit nothing is kept, since which to leave out is the person's to choose.
  const over = adapter.overLimit();

  if (over.length > 0) return unchanged(target, over);

  return adapter.finish();

}

/** The person's answers as the import uses them: the target's device for each source device used, and every name. */
interface Settled {
  readonly questions: readonly AdaptedQuestion[];
  readonly uses: ReadonlyMap<DeviceId, DeviceId>;
  readonly deviceNames: ReadonlyMap<DeviceId, string>;
  readonly activityNames: ReadonlyMap<DeviceId, string>;
}

/**
 * **What the person still has to settle, and their answers held to it**: each device to bring held against the
 * target's by content, then the name each device and activity added would take, against the target's names and those
 * added before it. An answer naming a device of the target that is not the same device is refused.
 */
function settle(
  source: Recipe,
  target: Recipe,
  deviceIds: readonly DeviceId[],
  activityIds: readonly ActivityId[],
  chosen: CopyChoice,
): Settled {

  const questions: AdaptedQuestion[] = [];
  const uses = new Map<DeviceId, DeviceId>();
  const deviceNames = new Map<DeviceId, string>();
  const activityNames = new Map<ActivityId, string>();

  // The target's devices by their content, in the target's order.
  const byVersion = new Map<string, DeviceId[]>();
  for (const held of target.devices) {
    const version = deviceVersion(target, held.id!);
    if (version !== undefined) byVersion.set(version, [...byVersion.get(version) ?? [], held.id!]);
  }

  const takenDevices = new Set(target.devices.map((one) => one.name));

  for (const id of deviceIds) {

    const version = deviceVersion(source, id);
    const same = version === undefined ? [] : byVersion.get(version) ?? [];
    const answer = chosen.sameDevices?.[id];

    if (same.length > 0 && answer === undefined) {
      questions.push({ ask: 'same-device', device: id, held: same });
      continue;
    }

    if (same.length > 0 && answer !== 'copy') {
      if (!same.includes(answer!)) {
        throw new ChangeRefused('invalid', { kind: 'device', device: id }, `device ${answer} of the target is not the same device as ${id}`);
      }
      uses.set(id, answer!);
      continue;
    }

    const name = chosen.deviceNames?.[id] ?? source.devices.find((one) => one.id === id)!.name;

    if (takenDevices.has(name)) {
      questions.push({ ask: 'device-name', device: id, name });
      continue;
    }

    takenDevices.add(name);
    deviceNames.set(id, name);

  }

  const takenActivities = new Set(target.activities.map((one) => one.name));

  for (const id of activityIds) {

    const name = chosen.activityNames?.[id] ?? source.activities.find((one) => one.id === id)!.name;

    if (takenActivities.has(name)) {
      questions.push({ ask: 'activity-name', activity: id, name });
      continue;
    }

    takenActivities.add(name);
    activityNames.set(id, name);

  }

  return {
    questions,
    uses,
    deviceNames,
    activityNames,
  };

}

/** An import that asks before it changes anything: the target as given, and the questions. */
function unchanged(target: Recipe, questions: readonly AdaptedQuestion[]): Adapted {

  const ids: AdaptedIds = {
    devices: {},
    activities: {},
    sequences: {},
  };

  return {
    document: target,
    left: [],
    ids,
    questions,
  };

}

// ---------------------------------------------------------------------------------------------------
// What the import leans on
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
      return { why: { reason: 'not-built', message: error.message } };
    }
    throw error;
  }

}

/**
 * What became of a device of the source, by its name in the source: carried, or the target's used for it, under an id
 * of the result; past the target's count, which asks rather than carries; or not taken at all, a device neither chosen
 * nor brought.
 */
type DeviceFate =
  | { readonly fate: 'carried'; readonly id: DeviceId; readonly name: string }
  | { readonly fate: 'left' }
  | { readonly fate: 'absent' };

/**
 * One import under way: the document being built, what is left, and where each of the source's things went.
 * **Every change goes through the toolkit and keeps the document before it where refused**: a change never changes
 * the document it is given, so a refusal leaves `this.document` as it was and the item is said.
 */
class Adapter {

  private document: Recipe;
  private readonly source: Recipe;
  private readonly settled: Settled;
  private readonly left: AdaptedLeft[] = [];
  /** What the toolkit refused as over a limit, which the import asks about rather than carries past. */
  private readonly over: AdaptedQuestion[] = [];
  private readonly deviceIds: Record<DeviceId, DeviceId> = {};
  private readonly activityIds: Record<ActivityId, ActivityId> = {};
  private readonly sequenceIds: Record<SequenceId, SequenceId> = {};
  /** What became of each device of the source, by its name there. */
  private readonly fates = new Map<string, DeviceFate>();
  /** The devices of the source, by name, for which the person chose the target's own. */
  private readonly alreadyHeld = new Set<string>();

  constructor(source: Recipe, target: Recipe, settled: Settled) {

    this.source = source;
    this.document = target;
    this.settled = settled;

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
    // Each device's own map and screen once every device is carried whole: on a Harmony 300 or 350 a device's map is
    // worked out over the whole setup, which builds only once every device sits on its device key.
    for (const device of chosen) this.carryDeviceMap(device);

    for (const activity of this.source.activities) {
      if (activityIds.includes(activity.id!)) this.carryActivity(activity);
    }

  }

  /** What was over a limit, one question per kind, devices first: empty where everything fitted. */
  overLimit(): readonly AdaptedQuestion[] {
    return [...this.over];
  }

  /** The result, held once more to the reader through `open`, which gives back an opened document unchanged. */
  finish(): Adapted {

    const ids: AdaptedIds = {
      devices: { ...this.deviceIds },
      activities: { ...this.activityIds },
      sequences: { ...this.sequenceIds },
    };

    return {
      document: open(this.document),
      left: [...this.left],
      ids,
      questions: [],
    };

  }

  // -------------------------------------------------------------------------------------------------
  // Devices
  // -------------------------------------------------------------------------------------------------

  /**
   * **The devices added in one go, each bare**: its name, its catalogue entry and its definition as the source carries
   * it, with the protocol definitions its commands are written in, and an id given by `open`, under the name settled.
   * A device for which the person chose the target's own is not added. Where the devices to add pass the model's count,
   * the import asks for fewer, `fewer-devices`, and none is said left out.
   */
  private addDevices(chosen: readonly RecipeDevice[]): void {

    const max = maxDevicesOf(this.document.model);
    const model = this.document.model.name;
    const held = [...this.document.devices];
    const added: { readonly source: RecipeDevice; readonly name: string }[] = [];
    let past = 0;

    for (const device of chosen) {

      const use = this.settled.uses.get(device.id!);

      if (use !== undefined) {
        const same = held.find((one) => one.id === use)!;
        this.fates.set(device.name, { fate: 'carried', id: use, name: same.name });
        this.alreadyHeld.add(device.name);
        this.deviceIds[device.id!] = use;
        continue;
      }

      if (max !== undefined && held.length + added.length >= max) {
        this.fates.set(device.name, { fate: 'left' });
        past += 1;
        continue;
      }

      added.push({ source: device, name: this.settled.deviceNames.get(device.id!) ?? device.name });

    }

    if (past > 0) {
      this.over.push({
        ask: 'fewer-devices',
        over: past,
        message: `a ${model} holds ${max} devices, and the document holds ${held.length}`,
      });
    }

    if (added.length === 0) return;

    // The library entry a device was copied from goes with it, as its definition does: the same device moved still
    // follows the entry it notes, and where a part of it is left out here, the device then differs from that entry.
    const bare = added.map((one): RecipeDevice => ({
      name: one.name,
      device: one.source.device,
      ...(one.source.definition === undefined ? {} : { definition: one.source.definition }),
      ...(one.source.copiedFrom === undefined ? {} : { copiedFrom: one.source.copiedFrom }),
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
   * each member of `DeviceChanges` on its own, and its commands taken away; its own map's keys and its own screen
   * follow once every device is carried, `carryDeviceMap`. A
   * device for which the person chose the target's own takes nothing of the source's.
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
      ['alwaysSendInput', device.alwaysSendInput === true ? { alwaysSendInput: true } : undefined],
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

  }

  /** A carried device's own map's keys and its own screen, after every device's other parts, `carry`. */
  private carryDeviceMap(device: RecipeDevice): void {

    const fate = this.fateOf(device.name);
    if (fate.fate !== 'carried' || this.alreadyHeld.has(device.name)) return;

    this.carryKeys({ device: device.id! }, { device: fate.id }, device.keys, undefined);
    this.carryScreen({ device: device.id! }, { device: fate.id }, device.screen, undefined);

  }

  // -------------------------------------------------------------------------------------------------
  // Activities
  // -------------------------------------------------------------------------------------------------

  /**
   * **An activity, through the toolkit's changes**, under the name settled: added with no device, which no limit
   * refuses, then given its devices and its switch in one change, which the limit of activities taking part judges, so
   * an activity past it is counted for the import to ask about, `fewer-activities`; then its own sequences, each member
   * of `ActivityChanges` on its own, its keys and its screen.
   */
  private carryActivity(activity: RecipeActivity): void {

    const from = activity.id!;
    const before = this.document;
    const name = this.settled.activityNames.get(from) ?? activity.name;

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

    // Its devices, each by the id the result gives it. Every device an activity uses is brought, so one is missing
    // only past the target's count, where the import asks rather than carries.
    const used: ActivityDeviceChoice[] = [];
    for (const one of activity.devices) {
      const fate = this.fateOf(one.device);
      if (fate.fate !== 'carried') continue;
      used.push({
        device: fate.id,
        ...(one.input === undefined ? {} : { input: one.input }),
        roles: [...one.roles],
      });
    }

    const joined = this.attemptChange(() => setActivity(this.document, id, {
      devices: used,
      ...(activity.enabled === false ? { enabled: false } : {}),
    }));

    if ('why' in joined) {
      // Refused, the activity goes whole, the one it was added as with it; past the limit, the import asks.
      this.document = before;
      if (joined.why.reason === 'over-limit') this.pastActivityLimit(joined.why.message);
      else this.left.push({ left: 'activity', activity: from, ...joined.why });
      return;
    }

    this.document = joined.done;
    this.activityIds[from] = id;

    const sequences = this.carrySequences(activity, id);

    for (const [part, changes] of this.activityParts(activity, sequences)) {
      if (part === 'activityKey') {
        this.copyActivityKey(from, id, changes);
        continue;
      }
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

  /** One more activity past the target's limit, counted into the one question the import asks of them. */
  private pastActivityLimit(message: string): void {

    const asked = this.over.findIndex((one) => one.ask === 'fewer-activities');

    if (asked === -1) {
      this.over.push({ ask: 'fewer-activities', over: 1, message });
      return;
    }

    const counted = this.over[asked] as Extract<AdaptedQuestion, { ask: 'fewer-activities' }>;
    this.over[asked] = { ...counted, over: counted.over + 1 };

  }

  /**
   * The activity key of the activity imported as `id`, unless it takes the key off an activity the target
   * held, which an import changes nothing of: then it is kept off, said as refused `invalid` in the words of what it would
   * have done to that activity. Taking it off an activity copied before it is what the source said, and goes ahead.
   */
  private copyActivityKey(from: ActivityId, id: ActivityId, changes: ActivityChanges): void {

    const made = attempt(() => setActivity(this.document, id, changes));
    if (!('done' in made)) {
      this.left.push({ left: 'activity-part', activity: from, part: 'activityKey', ...made.why });
      return;
    }

    const copied = new Set(Object.values(this.activityIds));
    const held = made.done.effects.find((one) => one.place.kind === 'activity' && !copied.has(one.place.activity));
    if (held === undefined) {
      this.document = made.done.document;
      return;
    }

    this.left.push({ left: 'activity-part', activity: from, part: 'activityKey', reason: 'invalid', message: held.message });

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
   * sequence that went are given without it, said once with what went. The mark on the favourite channels is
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
    if (activity.activityKey !== undefined) out.push(['activityKey', { activityKey: activity.activityKey }]);
    if (activity.icon !== undefined) out.push(['icon', { icon: activity.icon }]);

    if (activity.favourites !== undefined) {
      const marked = activity.favourites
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
   * An owner's keys: first the target's own map, worked out by its model's rules, `resetKeys`, as on a device or an
   * activity made there; then each press the source states otherwise than its own model's rules work out, the person's
   * choices, through `setKey` on its own, so each one refused is said at its key. A press stating what the source's
   * rules work out is the target's rules' to give. A press naming a device or a sequence that went is not said again;
   * one naming a device that is not imported is said as unknown, since the toolkit would refuse it as one the document
   * does not hold. The keys end in the order of the target's places.
   */
  private carryKeys(
    from: Owner,
    to: Owner,
    keys: RecipeDevice['keys'],
    sequences: ReadonlyMap<string, SequenceId | 'gone'> | undefined,
  ): void {

    // A model whose family works out no key, or a device whose commands cannot be read, keeps the keys as they are.
    const reset = attempt(() => {
      try {
        return resetKeys(this.document, to);
      } catch (error) {
        if (error instanceof RecipeError || error instanceof ArchiveError) return undefined;
        throw error;
      }
    });
    if ('done' in reset && reset.done !== undefined) this.document = reset.done.document;
    // The order of the target's places, as its reset wrote them, which the carried keys are put back in.
    const placesOrder = 'done' in reset && reset.done !== undefined ? this.keysOf(to) : undefined;

    // The presses of the source that state what its own model's rules work out, which the target's rules give instead.
    // Where the target's map cannot be worked out, a Harmony 300's or 350's whose build stops, a source of the same
    // model is carried as it states it, its rules being the target's; one of another model carries the person's
    // choices alone, its rules being no answer for the target, and the rest waits for a reset.
    const sameModel = this.source.model.name === this.document.model.name;
    const workedOut = placesOrder === undefined && sameModel ? new Set<string>() : this.workedOutPresses(from);

    for (const key of keys ?? []) {

      const press = key.press ?? 'short';
      // A key stating what the source's rules work out is no choice of the person's: the target's rules give it, as
      // they give every key of a device or an activity made there.
      if (workedOut.has(`${key.key}/${press}`)) continue;

      const said = (why: AdaptedWhy): AdaptedLeft => ({ left: 'key', owner: from, key: key.key, press, ...why });
      let action: KeyAction;

      if ('nothing' in key.action) {
        action = { nothing: true };
      } else if ('sequence' in key.action) {
        const found = sequences?.get(key.action.sequence);
        if (found === 'gone') continue;
        // A sequence the activity does not hold is given by its name, for the toolkit to refuse in its own words.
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

    if (placesOrder !== undefined) this.inOrder(to, placesOrder);

  }

  /** The keys the document being built states for an owner of the target. */
  private keysOf(to: Owner): readonly { readonly key: string; readonly press?: string }[] {
    const owner = 'device' in to
      ? this.document.devices.find((one) => one.id === to.device)
      : this.document.activities.find((one) => one.id === to.activity);
    return owner?.keys ?? [];
  }

  /**
   * The presses of the source's owner, by `key/press`, whose action is what its model's rules work out, `KeyAnswer`'s
   * mark: no person's choice, so the target's rules give that key. Empty where the source's keys cannot be asked, a
   * model whose family works out none or a device without its definition, so every key the source states is carried.
   */
  private workedOutPresses(from: Owner): Set<string> {

    try {
      return new Set(keyAnswers(this.source, from).flatMap((one) => one.presses
        .filter((press) => press.isDefault)
        .map((press) => `${one.key}/${press.press}`)));
    } catch (error) {
      if (error instanceof RecipeError || error instanceof ArchiveError || error instanceof ChangeRefused || error instanceof NotBuiltError) return new Set();
      throw error;
    }

  }

  /**
   * **The owner's keys in the order of the target's places**, `order`, the order its reset wrote them in, a key on no
   * place of it last: every map the toolkit writes is in that order, so an import gives the same list whichever model
   * the source was of. `setKey` keeps a key where it stands, so this only orders a key the reset did not write. No
   * toolkit change orders a map, so the order is written here.
   */
  private inOrder(to: Owner, order: readonly { readonly key: string; readonly press?: string }[]): void {

    const words = order.map((one) => `${one.key}/${one.press ?? 'short'}`);
    const rank = (one: { readonly key: string; readonly press?: string }): number => {
      const at = words.indexOf(`${one.key}/${one.press ?? 'short'}`);
      return at === -1 ? words.length : at;
    };
    const sorted = <T extends { readonly key: string; readonly press?: string }>(list: readonly T[]): T[] => list
      .map((one, at) => ({ one, at }))
      .sort((a, b) => (rank(a.one) - rank(b.one)) || (a.at - b.at))
      .map((each) => each.one);

    this.document = {
      ...this.document,
      devices: this.document.devices.map((one) => ('device' in to && one.id === to.device && one.keys !== undefined ? { ...one, keys: sorted(one.keys) } : one)),
      activities: this.document.activities.map((one) => ('activity' in to && one.id === to.activity && one.keys !== undefined ? { ...one, keys: sorted(one.keys) } : one)),
    };

  }

  /**
   * **An owner's screen, through `setScreen`**: the list whole where the toolkit takes it. Where it refuses, an empty
   * list asks whether the model takes a screen at all: one it refuses too is the screen left out whole, in its words;
   * otherwise each entry is asked on its own and those refused are said, the rest stated without them. An entry naming
   * a device or a sequence that went is not said again.
   */
  private carryScreen(
    from: Owner,
    to: Owner,
    items: readonly RecipeScreenItem[] | undefined,
    sequences: ReadonlyMap<string, SequenceId | 'gone'> | undefined,
  ): void {

    if (items === undefined) return;

    // Each entry of the source, by its place there, and what the toolkit is given for it. An entry left out is said
    // only once the screen is known to be carried, since a screen left out whole is said once.
    const entries: { readonly at: number; readonly item: ScreenItem }[] = [];
    const entriesLeft: AdaptedLeft[] = [];

    items.forEach((item, at) => {

      // A subscreen does not come across to another model yet, so its entry is left out and said.
      if ('subscreen' in item) {
        entriesLeft.push({
          left: 'screen-entry',
          owner: from,
          entry: at,
          reason: 'not-built',
          message: `it opens the subscreen ${item.subscreen}, and a subscreen is not carried to another model yet`,
        });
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

      // A channel goes with its device and its label; whether the model's build tunes one is what the check says.
      if (isChannelEntry(item)) {
        entries.push({
          at,
          item: {
            device: fate.id,
            channel: item.channel,
            ...(item.label === undefined ? {} : { label: item.label }),
          },
        });
        return;
      }

      entries.push({
        at,
        item: {
          device: fate.id,
          command: item.command,
          ...(item.label === undefined ? {} : { label: item.label }),
          // What it shows and what stands behind it go with it; a model whose build draws neither has
          // the check say so, as for any field its build does not read.
          ...(item.icon === undefined ? {} : { icon: item.icon }),
          ...(item.blank === undefined ? {} : { blank: item.blank }),
          ...(item.circle === undefined ? {} : { circle: item.circle }),
        },
      });

    });

    const given = (kept: typeof entries): ScreenItem[] => kept.map((one) => one.item);
    let kept = entries;
    let whole = this.attemptChange(() => setScreen(this.document, to, given(kept)));

    if ('why' in whole) {

      const none = this.attemptChange(() => setScreen(this.document, to, []));
      if ('why' in none) {
        this.left.push({ left: 'screen', owner: from, ...none.why });
        return;
      }

      kept = entries.filter((one) => {
        const alone = this.attemptChange(() => setScreen(this.document, to, [one.item]));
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

  }

  // -------------------------------------------------------------------------------------------------
  // Favourite channels
  // -------------------------------------------------------------------------------------------------

  /**
   * **Each carried device's favourite channels**, as the source states them, after those the document holds, then held
   * to `recipe.check`: those its build refuses, at the favourites' place, are left out in its words. They are written as
   * the source states them, names included, and not through `setFavourites`, which answers not built on a model whose
   * build writes none, so `check` alone judges them. A device left out takes its favourites with it
   * unsaid, and so does one for which the person chose the target's own, whose favourites stay the target's.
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
      if (refused.has(problem.place.device)) continue;

      // Not built is its own answer, as a change's `NotBuiltError` is told here: the target's remotes have favourite channels and its build does not write them yet, which is not the
      // same as a model that has none.
      if (problem.code === 'not-built') {
        refused.set(problem.place.device, {
          reason: 'not-built',
          message: problem.message,
        });
        continue;
      }

      const reason = problem.code === 'over-limit' || problem.code === 'invalid' ? problem.code : 'not-on-this-model';
      refused.set(problem.place.device, { reason, message: problem.message });
    }

    for (const one of carried) {
      const why = refused.get(one.id);
      if (why !== undefined) this.left.push({ left: 'favourites', device: one.from, ...why });
    }

    const kept = carried.filter((one) => !refused.has(one.id));
    if (kept.length === 0) return;

    // Through `setFavourites` where the model's build writes them, so a key of the device's own map a channel now sits
    // on goes out of the map, as it does when a person sets them; as stated otherwise.
    let next: Recipe = this.document;
    for (const one of kept) {
      const favourites = one.channels.map((channel) => (typeof channel === 'string' ? { channel } : { ...channel }));
      const made = attempt(() => setFavourites(next, one.id, favourites));
      if (!('done' in made)) {
        next = this.document;
        break;
      }
      next = made.done.document;
    }
    this.document = next === this.document ? { ...this.document, favourites: stated(kept) } : next;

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
