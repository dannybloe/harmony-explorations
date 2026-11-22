/**
 * **A setup made with other software, taken over: the document.** A takeover begun, `beginTakeover`, and a device
 * chosen for each device of the remote become a document here, `finishTakeover`: every chosen device under the name
 * the remote showed, and every activity with its devices in the order it switched them on, the input each was put
 * on, and the part each plays. What could not be taken over comes back beside the document as data, `TakeoverLeft`,
 * a closed list an application words itself, so a person sees what to look at before the first sync.
 *
 * **What a configuration states and what is made of it.**
 *
 * * **An input** is stated as a place, counted from 0, among the device's inputs as the software that built the
 *   configuration listed them, `TakeoverInput.value`. The device chosen lists its inputs too, and the input's name is
 *   the one at that place. Where the chosen device lists as many inputs as the configuration keeps, the two lists are
 *   taken to be one; where the counts differ the name at the place is still given, and reported as uncertain, since
 *   a person may have added or dropped an input in the software the setup was made with.
 * * **A device's part in an activity**, its roles, is stated nowhere. It is read from where the activity's keys go:
 *   the device sent a volume command changes the volume, and a television that is put on an input shows the
 *   picture. **The device the channel keys go to is sent the play keys too, whatever it is**, a box with a tuner and
 *   a media player alike, so the keys do not tell the two apart; what does is the device's own commands, a device
 *   with a command for the previous channel being one that tunes. A start to look over and never a verdict: the
 *   keys a build then derives are the build's defaults.
 * * **An activity's kind** is stated nowhere either. A person may give it; where none is given it is assumed from
 *   the roles found, and reported as assumed.
 *
 * **What is not taken over yet, and is reported**: a device no choice was made for, with every activity's use of it;
 * an activity with no name read and none given; and a key that does something the document cannot state. **A key a
 * person chose otherwise is taken over**, `withChosenKeys`: each key of the remote's map is held against what a build
 * of the document gives it, and a difference is stated in the document. Not looked at, and so the build's defaults in
 * the document: the screen entries a person chose otherwise, extra steps and delays of a start, sequences and
 * favourites.
 *
 * **Which models**: any the takeover reads and a document is made for; nothing here builds.
 *
 * @privateRemarks
 * R83; decision 50.
 */
import { DEVICE_TYPE_NAMES, codeKey } from '../catalogue/catalogue.ts';
import { deviceDriving } from '../catalogue/driving.ts';
import type { CarriedDevice } from '../catalogue/search.ts';
import type { ActivityRoleName } from '../compose/activityroles.ts';
import { NotBuiltError } from '../support/contract.ts';
import type { Recipe, RecipeModel } from './recipe.ts';
import type { Takeover, TakeoverActivity } from './takeover.ts';
import {
  ChangeRefused,
  addActivity,
  addDevice,
  create,
  keys,
  setKey,
  type ActivityDeviceChoice,
  type ActivityId,
  type DeviceId,
  type KeyAnswer,
} from './toolkit.ts';

/** The device a person chose for one device of the remote, and the name to give it where the remote's is not kept. */
export interface TakeoverDeviceChoice {
  /** The remote's device, by its `TakeoverDevice.index`. */
  readonly device: number;
  readonly chosen: CarriedDevice;
  /** Its name in the document; absent is the name the remote showed. Needed where none could be read. */
  readonly name?: string;
}

/** What a person says of one activity of the remote; every member may be left out. */
export interface TakeoverActivityChoice {
  /** The remote's activity, by its `TakeoverActivity.index`. */
  readonly activity: number;
  /** Its name in the document; absent is the name the remote showed. Needed where none could be read. */
  readonly name?: string;
  /** Its kind, in Logitech's word for it, `WatchTV`; absent is assumed from the roles found. */
  readonly type?: string;
}

/** What a person chose for a takeover: the model the document is for, and a choice per device and activity. */
export interface TakeoverChoices {
  readonly model: RecipeModel;
  /** At most one per device of the takeover. A device with none is left out and reported. */
  readonly devices: readonly TakeoverDeviceChoice[];
  readonly activities?: readonly TakeoverActivityChoice[];
}

/**
 * One thing a takeover did not carry into the document, or carried on an assumption, a closed list:
 *
 * * `device-left-out`: no choice was made for the device, so the document does not hold it;
 * * `activity-device-left-out`: the activity uses a device that was left out, and the document's activity does not;
 * * `activity-left-out`: no name was read for the activity and none given, so the document does not hold it;
 * * `activity-keys-left-out`: a key of the activity sends a command of a device the activity neither switches on
 *   nor puts on an input and that plays no part in it, a key a person chose, and the document's activity does not
 *   hold that device or that key;
 * * `key-left-out`: a key of the activity does something a build of the document would not give it, and the document
 *   does not state it: the key has no word, its press sends several codes or one that is not read, the code goes to a
 *   device not found or is no command of the device chosen, or the model takes no such choice. A key of a device that
 *   was left out is not said again;
 * * `keys-not-compared`: the model's keys cannot be asked for before a build, so none of the activity's keys was held
 *   against what a build gives it;
 * * `input-not-named`: the activity puts the device on an input, and the chosen device lists none at that place;
 * * `input-uncertain`: the input is named by its place, though the chosen device lists another number of inputs
 *   than the configuration keeps for the device;
 * * `type-assumed`: the activity's kind was assumed from its devices' roles.
 */
export type TakeoverLeft =
  | { readonly left: 'device-left-out'; readonly device: number }
  | { readonly left: 'activity-device-left-out'; readonly activity: number; readonly device: number }
  | { readonly left: 'activity-left-out'; readonly activity: number }
  | { readonly left: 'activity-keys-left-out'; readonly activity: number; readonly device: number }
  | { readonly left: 'key-left-out'; readonly activity: number; readonly scan: number; readonly key?: string }
  | { readonly left: 'keys-not-compared'; readonly activity: number }
  | { readonly left: 'input-not-named'; readonly activity: number; readonly device: number }
  | { readonly left: 'input-uncertain'; readonly activity: number; readonly device: number }
  | { readonly left: 'type-assumed'; readonly activity: number };

/** A takeover finished: the document made, and what it does not carry or carries on an assumption. */
export interface TakenOver {
  readonly document: Recipe;
  readonly left: readonly TakeoverLeft[];
}

/** The commands a key that changes the volume sends, by the names the catalogue gives them. */
const VOLUME_COMMANDS: ReadonlySet<string> = new Set(['VolumeUp', 'VolumeDown']);
/** The commands a key that changes the channel sends. */
const CHANNEL_COMMANDS: ReadonlySet<string> = new Set(['ChannelUp', 'ChannelDown']);
/**
 * The command that marks a device as one that tunes channels: back to the channel before. A media player is sent
 * the channel keys as well and has no such command.
 */
const TUNER_COMMAND = 'ChannelPrev';
/** The command a device that plays something is sent. */
const PLAY_COMMANDS: ReadonlySet<string> = new Set(['Play']);
/** The kind of device that shows the picture, by the catalogue's name for it. */
const DISPLAY_KIND = 'Television';

/** One chosen device as the reading of an activity needs it: its id in the document, and its commands' numbers. */
interface Chosen {
  readonly id: DeviceId;
  readonly chosen: CarriedDevice;
  /** Every number a command of that name spells, by the command's name. */
  readonly numbersOf: ReadonlyMap<string, ReadonlySet<string>>;
}

/** The numbers each command of a carried device spells, by its name, as `codeKey` writes one. */
function numbersByName(chosen: CarriedDevice): Map<string, Set<string>> {

  const out = new Map<string, Set<string>>();

  for (const command of chosen.definition.commands) {
    const numbers = new Set<string>();
    for (const value of command.keycode.matchAll(/\(0x([0-9A-Fa-f]+)\)/g)) numbers.add(codeKey(value[1]!));
    out.set(command.name, numbers);
  }

  return out;

}

/** Whether any of `sent` is a number one of the `names` commands of the device spells. */
function sentOneOf(device: Chosen, sent: readonly string[], names: ReadonlySet<string>): boolean {

  for (const name of names) {
    const numbers = device.numbersOf.get(name);
    if (numbers !== undefined && sent.some((number) => numbers.has(number))) return true;
  }

  return false;

}

/** The roles a device plays in an activity, read from what the activity's keys send it and where it is put. */
function rolesOf(
  device: Chosen,
  sent: readonly string[],
  onAnInput: boolean,
  kind: string | undefined,
): ActivityRoleName[] {

  const roles: ActivityRoleName[] = [];
  const changesChannels = sentOneOf(device, sent, CHANNEL_COMMANDS) && device.numbersOf.has(TUNER_COMMAND);
  const isDisplay = DEVICE_TYPE_NAMES.get(device.chosen.definition.record['deviceType'] as number) === DISPLAY_KIND;

  if (isDisplay && onAnInput) roles.push('Display');
  if (sentOneOf(device, sent, VOLUME_COMMANDS)) roles.push('Volume');
  if (changesChannels) roles.push('ChannelChanging');

  // A device that tunes is sent a play command too, for what it recorded, and is no player for it. A display is
  // sent one where nothing else takes the play keys, and is no player either.
  if (!changesChannels && !isDisplay && sentOneOf(device, sent, PLAY_COMMANDS)) {
    roles.push(kind === 'ListenToMusic' ? 'PlayMedia' : kind === 'PlayGame' ? 'PlayGame' : 'PlayMovie');
  }

  return roles;

}

/** An activity's kind where a person gave none, from the roles its devices were found to play. */
function assumedType(devices: readonly ActivityDeviceChoice[]): string {

  const roles = new Set(devices.flatMap((one) => one.roles));

  if (roles.has('ChannelChanging')) return 'WatchTV';
  if (!roles.has('Display') && roles.has('Volume')) return 'ListenToMusic';
  if (roles.has('PlayMovie')) return 'WatchDvd';

  return 'Custom';

}

/**
 * **Finish a takeover**: the document for `choices.model` holding every device a choice was made for and every
 * activity that has a name, and what was left or assumed on the way. The devices come in the remote's order and the
 * activities in the remote's, each activity's devices in the order it switched them on. The document is a start a
 * person looks over: `recipe.check` says what a build would refuse, as for any document.
 *
 * Refused as the toolkit refuses a change: a model no family builds for, two devices under one name, a device chosen
 * twice, and more devices or activities than the model holds.
 */
export function finishTakeover(takeover: Takeover, choices: TakeoverChoices): TakenOver {

  const left: TakeoverLeft[] = [];
  const choiceOf = new Map(choices.devices.map((one) => [one.device, one]));
  const saidOf = new Map((choices.activities ?? []).map((one) => [one.activity, one]));
  const chosenOf = new Map<number, Chosen>();

  const taken: { activity: TakeoverActivity; id: ActivityId }[] = [];

  let document = create(choices.model);

  for (const device of takeover.devices) {

    const choice = choiceOf.get(device.index);
    const name = choice?.name ?? device.name;

    // A device with no choice, or with no name read and none given, is not in the document.
    if (choice === undefined || name === undefined) {
      left.push({ left: 'device-left-out', device: device.index });
      continue;
    }

    document = addDevice(document, { name, device: choice.chosen }).document;

    chosenOf.set(device.index, {
      id: document.devices.at(-1)!.id!,
      chosen: choice.chosen,
      numbersOf: numbersByName(choice.chosen),
    });

  }

  for (const activity of takeover.activities) {

    const said = saidOf.get(activity.index);
    const name = said?.name ?? activity.name;

    if (name === undefined) {
      left.push({ left: 'activity-left-out', activity: activity.index });
      continue;
    }

    // Which kind of player a device is follows the activity's kind, and an assumed kind follows the roles: so the
    // roles are read once to assume the kind where none is given, and then for the document with the kind known.
    const type = said?.type ?? assumedType(devicesOf(activity, chosenOf, undefined, []));
    const devices = devicesOf(activity, chosenOf, type, left);

    if (said?.type === undefined) left.push({ left: 'type-assumed', activity: activity.index });

    document = addActivity(document, { name, type, devices }).document;
    taken.push({ activity, id: document.activities.at(-1)!.id! });

  }

  // The keys last, with every device and activity in place: what a build gives a key is asked of the whole document.
  for (const one of taken) document = withChosenKeys(document, one.activity, one.id, chosenOf, left);

  return { document, left };

}

/**
 * **The keys of an activity a person chose otherwise, stated in the document.** Each key of the remote's map is held
 * against what a build of the document gives the same key, `keys`: where the remote's key sends the command the build
 * would bind, nothing is stated, and where it sends another command of a device the document holds, the document
 * states it, `setKey`. A code several of the device's commands spell is the build's own command where that is one of
 * them, and the first of them otherwise.
 *
 * **Only what the remote binds is carried.** A key the build binds and the remote's map does not is left as the build
 * gives it: the remote did nothing there, and a command on it takes nothing away.
 *
 * What is not carried is reported and never guessed, `key-left-out`; a model whose keys cannot be asked for before a
 * build has none compared, `keys-not-compared`.
 */
function withChosenKeys(
  document: Recipe,
  activity: TakeoverActivity,
  id: ActivityId,
  chosenOf: ReadonlyMap<number, Chosen>,
  left: TakeoverLeft[],
): Recipe {

  if (activity.keys.length === 0) return document;

  let answers: Map<string, KeyAnswer>;
  try {
    answers = new Map(keys(document, { activity: id }).map((one) => [one.key, one]));
  } catch (error) {
    if (!(error instanceof NotBuiltError)) throw error;
    left.push({ left: 'keys-not-compared', activity: activity.index });
    return document;
  }

  let out = document;

  for (const key of activity.keys) {

    const leftOut = (): void => {
      left.push({
        left: 'key-left-out',
        activity: activity.index,
        scan: key.scan,
        ...(key.key === undefined ? {} : { key: key.key }),
      });
    };

    const sent = key.sends.length === 1 ? key.sends[0]! : undefined;
    const device = sent?.device === undefined ? undefined : chosenOf.get(sent.device);

    // A key of a device that was left out is said once already, with the device.
    if (sent?.device !== undefined && device === undefined) continue;
    const answer = key.key === undefined ? undefined : answers.get(key.key);

    if (key.key === undefined || answer === undefined || sent?.number === undefined || device === undefined) {
      leftOut();
      continue;
    }

    const names = [...device.numbersOf]
      .filter(([, numbers]) => numbers.has(sent.number!))
      .map(([name]) => name);
    const built = answer.presses.find((one) => one.press === 'short')?.action;
    const same = built !== undefined
      && 'device' in built
      && built.device === device.id
      && names.includes(built.command);

    if (same) continue;

    if (names.length === 0) {
      leftOut();
      continue;
    }

    try {
      out = setKey(out, { owner: { activity: id }, key: key.key }, { device: device.id, command: names[0]! }).document;
    } catch (error) {
      if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
      leftOut();
    }

  }

  return out;

}

/** An activity's devices for the document: each chosen device it uses, its input by name and its roles. */
function devicesOf(
  activity: TakeoverActivity,
  chosenOf: ReadonlyMap<number, Chosen>,
  kind: string | undefined,
  left: TakeoverLeft[],
): ActivityDeviceChoice[] {

  const out: ActivityDeviceChoice[] = [];

  for (const index of activity.devices) {

    const device = chosenOf.get(index);

    if (device === undefined) {
      left.push({ left: 'activity-device-left-out', activity: activity.index, device: index });
      continue;
    }

    const put = activity.inputs.find((one) => one.device === index);
    const listed = deviceDriving(device.chosen.definition.record).inputs?.list ?? [];
    const input = put === undefined ? undefined : listed[put.value]?.name;

    if (put !== undefined && input === undefined) {
      left.push({ left: 'input-not-named', activity: activity.index, device: index });
    } else if (put !== undefined && listed.length !== put.of) {
      left.push({ left: 'input-uncertain', activity: activity.index, device: index });
    }

    const sent = activity.sends.find((one) => one.device === index)?.numbers ?? [];
    const roles = rolesOf(device, sent, put !== undefined, kind);

    // A device the keys alone reach, with no part to play, is no device of the activity: a person put one of its
    // commands on a key. A device the keys alone reach that changes the volume or the channels is one, since a
    // device that is never switched off is switched on by no start.
    if (!activity.switchesOn.includes(index) && put === undefined && roles.length === 0) {
      left.push({ left: 'activity-keys-left-out', activity: activity.index, device: index });
      continue;
    }

    out.push({
      device: device.id,
      ...(input === undefined ? {} : { input }),
      roles,
    });

  }

  return out;

}
