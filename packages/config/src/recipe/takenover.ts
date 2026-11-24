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
 * **A code the device chosen does not send is kept**, decision 51: every code of the device whose number the device
 * chosen spells by none of its commands, or that spells no number, is a command of the device's own, the runs its
 * record holds, `TakeoverCode.kept`, named from what the configuration shows of it, `keptNames`. **A device with no
 * device chosen is kept on its own codes**, a definition of the configuration's, `keptDevice`, its power and inputs
 * named from what its activities' starts send it. How many of each device's codes came from either, and how many
 * could be neither, is in the answer, `TakenOverDevice`.
 *
 * **What is not taken over yet, and is reported**: a device with nothing chosen and no code that could be kept, with
 * every activity's use of it; a code that could not be kept, every code of a Harmony 525 among them; an activity with
 * no name read and none given; a key or a screen entry that does something the document cannot state;
 * and an activity whose screen was not read. **A key and a screen a person chose otherwise are taken over**,
 * `withChosenKeys` and `withChosenScreen`: each key of the remote's map, and the activity's screen as a whole, is held
 * against what a build of the document gives it, and a difference is stated in the document. **A key or an entry that
 * runs several codes is a sequence**, stated as one of the activity's own, `addSequence`, and run by the key or the
 * entry; one sequence serves every key and entry that run the same steps. **A key the remote leaves doing nothing that a
 * build would bind is stated as doing nothing**, `withNothingWhereUnbound`. **A device's own map and its own screen are
 * taken over the same way**, `withDeviceKeys` and `withDeviceScreen`: held against what a build gives the device in
 * device mode, and only a difference stated. **A device no start switches off, which a start leaves as it is, is kept on
 * between activities**, `keptOnBetween`. **An activity's extra steps at its start
 * and its end are stated** where its remote's family reads them, `withSteps`, and left out whole with a report where a
 * step cannot be stated. Not looked at, and so the build's defaults in the document: the extra steps of a remote whose
 * family does not read them, a device's delays, and favourites.
 *
 * **What a build of the document then does with it is the build's to say.** A sequence, and a screen entry's label of
 * its own, are stated whatever the document's model, as the toolkit states every choice. The builds of the Harmony One
 * and the Harmony 600, 650 and 700 build a sequence on a key and on a screen entry, `Family.buildsSequences`, and draw an
 * entry's label of its own, `Family.buildsActivityScreenLabels`.
 *
 * **Which models**: any the takeover reads and a document is made for; nothing here builds.
 *
 * @privateRemarks
 * R83; decision 50; decision 51.
 */
import { DEVICE_TYPE_NAMES } from '../catalogue/catalogue.ts';
import { deviceDriving } from '../catalogue/driving.ts';
import type { CarriedDevice } from '../catalogue/search.ts';
import type { ActivityRoleName } from '../compose/activityroles.ts';
import { keycodeKeys } from '../infrared/stated.ts';
import { NotBuiltError } from '../support/contract.ts';
import { CODE_FROM_A_CONFIGURATION, deviceEntryLabel, type Recipe, type RecipeModel, screenEntryLook } from './recipe.ts';
import type {
  Takeover,
  TakeoverActivity,
  TakeoverDevice,
  TakeoverScreenEntry,
  TakeoverStep,
  TakeoverVariable,
} from './takeover.ts';
import {
  ChangeRefused,
  addActivity,
  addDevice,
  addSequence,
  create,
  keys,
  screen,
  sequences,
  setActivity,
  setDevice,
  setKey,
  setDeviceCommand,
  setScreen,
  type ActivityDeviceChoice,
  type ActivityId,
  type DeviceId,
  type KeyAnswer,
  type Owner,
  type ScreenEntryAnswer,
  type ScreenItem,
  type SequenceId,
  type SequenceStep,
  type SequenceStepAnswer,
} from './toolkit.ts';

/**
 * The device a person chose for one device of the remote, and the name to give it where the remote's is not kept. A
 * choice with no device chosen keeps the remote's device on its own codes, as a device with no choice at all is kept.
 */
export interface TakeoverDeviceChoice {
  /** The remote's device, by its `TakeoverDevice.index`. */
  readonly device: number;
  /** The catalogue's device standing for it; absent keeps it on the codes the remote stored, `finishTakeover`. */
  readonly chosen?: CarriedDevice;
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
  /** At most one per device of the takeover. A device with none is kept on the codes the remote stored. */
  readonly devices: readonly TakeoverDeviceChoice[];
  readonly activities?: readonly TakeoverActivityChoice[];
}

/**
 * One thing a takeover did not carry into the document, or carried on an assumption, a closed list:
 *
 * * `device-left-out`: no device was chosen for the device and none of its codes could be kept, or no name was read for
 *   it and none given, so the document does not hold it;
 * * `code-not-kept`: a code of the device, by its place among `TakeoverDevice.stored`, that the device chosen does not
 *   send and that could not be kept as the remote had it, `TakeoverCode.kept`, so the document's device lacks it;
 * * `activity-device-left-out`: the activity uses a device that was left out, and the document's activity does not;
 * * `activity-left-out`: no name was read for the activity and none given, so the document does not hold it;
 * * `activity-keys-left-out`: a key of the activity sends a command of a device the activity neither switches on
 *   nor puts on an input and that plays no part in it, a key a person chose, and the document's activity does not
 *   hold that device or that key;
 * * `key-left-out`: a key of the activity does something a build of the document would not give it, and the document
 *   does not state it: the key has no word, a code it sends is not read, goes to a device not found or is no command of
 *   the device chosen, or the model takes no such choice, of a command or of a sequence. A key of a device that was
 *   left out is not said again;
 * * `keys-not-compared`: the model's keys cannot be asked for before a build, so none of the activity's keys was held
 *   against what a build gives it;
 * * `screen-entry-left-out`: an entry of the activity's screen, by its place on the remote's screen counted from 0 and
 *   the label drawn, that the document's screen does not hold: it sends nothing, a code it sends is not read, goes to a
 *   device not found or is no command of the device chosen, or the model takes no such sequence. An entry of a device
 *   that was left out is not said again;
 * * `screen-left-out`: the activity's screen differs from what a build gives it, and the model takes no such screen,
 *   one with no screen at all among them, so the document's activity keeps the build's;
 * * `screen-not-compared`: the activity's screen was not read off the remote, `TakeoverActivity.screen`, or the model's
 *   screens cannot be asked for before a build, so the document's activity keeps the build's;
 * * `steps-left-out`: the activity's extra steps at its start or its end, `when`, that the document does not state:
 *   a code among them is not read, goes to a device not found, is no command of the device chosen or goes to a device
 *   the activity does not use. Steps sending to a device that was left out are not said again;
 * * `device-key-left-out`: a key of the device's own map, device mode's, by its scan, that does something a build of
 *   the document would not give it and the document does not state: the key has no word or none the model's device map
 *   binds, it runs several codes, which a device's map cannot, or a code it sends is not read, goes to a device not
 *   found or is no command of the device chosen. A key sending to a device that was left out is not said again;
 * * `device-keys-not-compared`: the device's own map was not read off the remote, `TakeoverDevice.keys`, or the
 *   model's keys cannot be asked for before a build, so the document's device keeps the build's;
 * * `device-screen-entry-left-out`: an entry of the device's own screen, by its place counted from 0 and the label
 *   drawn, that the document's screen for the device does not hold: it sends nothing or several codes, or a code it
 *   sends is not read, goes to a device not found or is no command of the device chosen;
 * * `device-screen-left-out`: the device's own screen differs from what a build gives it, and the model takes no such
 *   screen, so the document's device keeps the build's;
 * * `device-screen-not-compared`: the device's own screen was not read off the remote, `TakeoverDevice.screen`, or the
 *   model's screens cannot be asked for before a build, so the document's device keeps the build's;
 * * `input-not-named`: the activity puts the device on an input, and the chosen device lists none at that place;
 * * `input-uncertain`: the input is named by its place, though the chosen device lists another number of inputs
 *   than the configuration keeps for the device;
 * * `type-assumed`: the activity's kind was assumed from its devices' roles.
 */
export type TakeoverLeft =
  | { readonly left: 'device-left-out'; readonly device: number }
  | { readonly left: 'code-not-kept'; readonly device: number; readonly code: number }
  | { readonly left: 'activity-device-left-out'; readonly activity: number; readonly device: number }
  | { readonly left: 'activity-left-out'; readonly activity: number }
  | { readonly left: 'activity-keys-left-out'; readonly activity: number; readonly device: number }
  | { readonly left: 'key-left-out'; readonly activity: number; readonly scan: number; readonly key?: string }
  | { readonly left: 'keys-not-compared'; readonly activity: number }
  | { readonly left: 'screen-entry-left-out'; readonly activity: number; readonly entry: number; readonly label: string }
  | { readonly left: 'screen-left-out'; readonly activity: number }
  | { readonly left: 'screen-not-compared'; readonly activity: number }
  | { readonly left: 'steps-left-out'; readonly activity: number; readonly when: 'start' | 'end' }
  | { readonly left: 'device-key-left-out'; readonly device: number; readonly scan: number; readonly key?: string }
  | { readonly left: 'device-keys-not-compared'; readonly device: number }
  | { readonly left: 'device-screen-entry-left-out'; readonly device: number; readonly entry: number; readonly label: string }
  | { readonly left: 'device-screen-left-out'; readonly device: number }
  | { readonly left: 'device-screen-not-compared'; readonly device: number }
  | { readonly left: 'input-not-named'; readonly activity: number; readonly device: number }
  | { readonly left: 'input-uncertain'; readonly activity: number; readonly device: number }
  | { readonly left: 'type-assumed'; readonly activity: number };

/** A takeover finished: the document made, and what it does not carry or carries on an assumption. */
export interface TakenOver {
  readonly document: Recipe;
  readonly left: readonly TakeoverLeft[];
  /** Where each device of the document has its codes from, in the remote's order. */
  readonly devices: readonly TakenOverDevice[];
}

/**
 * **Where one device's codes come from in the document**, counted over the codes the remote stored for it,
 * `TakeoverDevice.stored`: those the device chosen sends, those kept as the remote had them, and those neither, each of
 * which is a `code-not-kept`. Where a device was chosen the three add up to the codes stored; where none was,
 * `fromChosen` is `none-chosen` and `kept` and `notKept` add up to them.
 *
 * @privateRemarks
 * R83; decision 51.
 */
export interface TakenOverDevice {
  /** The remote's device, by its `TakeoverDevice.index`. */
  readonly device: number;
  /**
   * How many of its codes the device chosen sends; `none-chosen` where it was kept on its own codes alone, which counts
   * no code, so `kept` and `notKept` are then every code stored.
   */
  readonly fromChosen: number | 'none-chosen';
  readonly kept: number;
  readonly notKept: number;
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
  /** The device chosen, or the one made of the remote's own codes where none was, `keptDevice`. */
  readonly chosen: CarriedDevice;
  /** Every number a command of that name spells, by the command's name, the kept ones' among them. */
  readonly numbersOf: ReadonlyMap<string, ReadonlySet<string>>;
  /** The codes kept as the remote had them, by their place among `TakeoverDevice.stored`, under the command's name. */
  readonly keptOf: ReadonlyMap<number, string>;
}

/** The numbers each command of a carried device spells, by its name, as `keycodeKeys` writes one. */
function numbersByName(chosen: CarriedDevice): Map<string, Set<string>> {

  const out = new Map<string, Set<string>>();

  for (const command of chosen.definition.commands) {
    const numbers = new Set<string>();
    for (const number of keycodeKeys(command.keycode)) numbers.add(number);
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

/**
 * The devices an activity's own volume keys send to, the keys its map names by a volume command's word, or undefined
 * where no such key sends anything, a map whose family names no keys among them.
 */
function volumeKeyDevices(activity: TakeoverActivity): ReadonlySet<number> | undefined {

  const out = new Set<number>();
  for (const key of activity.keys) {
    if (key.key === undefined || !VOLUME_COMMANDS.has(key.key)) continue;
    for (const step of key.steps) if ('device' in step && step.device !== undefined) out.add(step.device);
  }

  return out.size > 0 ? out : undefined;

}

/**
 * The roles a device plays in an activity, read from what the activity's keys send it and where it is put. The volume
 * goes to the device the activity's volume keys send to, `volumeKeys`, where they send to any: a number the device's
 * catalogue entry names a volume command can be the code another key sends, where the code set holds one code under
 * two names, and an activity's keys follow one device for the volume. Where no volume key sends anything, it goes by the
 * numbers alone.
 */
function rolesOf(
  device: Chosen,
  sent: readonly string[],
  onAnInput: boolean,
  kind: string | undefined,
  volumeKeys: boolean | undefined,
): ActivityRoleName[] {

  const roles: ActivityRoleName[] = [];
  const changesChannels = sentOneOf(device, sent, CHANNEL_COMMANDS) && device.numbersOf.has(TUNER_COMMAND);
  const isDisplay = DEVICE_TYPE_NAMES.get(device.chosen.definition.record['deviceType'] as number) === DISPLAY_KIND;

  if (isDisplay && onAnInput) roles.push('Display');
  if (volumeKeys ?? sentOneOf(device, sent, VOLUME_COMMANDS)) roles.push('Volume');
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
  const counted: TakenOverDevice[] = [];
  const words = wordsOfCodes(takeover.activities);

  const taken: { activity: TakeoverActivity; id: ActivityId }[] = [];

  let document = create(choices.model);

  for (const device of takeover.devices) {

    const choice = choiceOf.get(device.index);
    const name = choice?.name ?? device.name;
    const chosen = choice?.chosen;

    // The codes the device chosen does not send, every code where none was chosen, and of those the ones kept.
    const sent = new Set(chosen === undefined ? [] : [...numbersByName(chosen).values()].flatMap((one) => [...one]));
    const missing = device.stored.flatMap((one, code) => (one.number !== undefined && sent.has(one.number) ? [] : [code]));
    const keep = missing.filter((code) => device.stored[code]!.kept !== undefined);

    // A device with no name read and none given, or with nothing chosen and nothing to keep, is not in the document.
    if (name === undefined || (chosen === undefined && keep.length === 0)) {
      left.push({ left: 'device-left-out', device: device.index });
      continue;
    }

    const keptOf = keptNames(
      device,
      keep,
      new Set(chosen?.definition.commands.map((one) => one.name) ?? []),
      chosen === undefined ? roleNames(device) : new Map(),
      words.get(device.index),
    );
    const carried = chosen ?? keptDevice(device, name, keptOf);

    document = addDevice(document, { name, device: carried }).document;
    const id = document.devices.at(-1)!.id!;

    if (keptOnBetween(takeover.activities, device.index)) {
      document = setDevice(document, id, { keptOnBetweenActivities: true }).document;
    }

    // The device key it is on, on a remote with a key per device: what a build for such a remote needs of every
    // device, stated where the document's model takes one, and left out where it has no device keys.
    if (device.key !== undefined) {
      try {
        document = setDevice(document, id, { deviceKey: device.key }).document;
      } catch (error) {
        if (!(error instanceof ChangeRefused) || error.reason !== 'not-on-this-model') throw error;
      }
    }

    // One command per name, a code stored twice being one command, `keptNames`.
    const added = new Set<string>();
    for (const [code, command] of keptOf) {
      if (added.has(command)) continue;
      added.add(command);
      document = setDeviceCommand(document, id, command, { code: device.stored[code]!.kept! }).document;
    }

    // A code a further key of the device's own map sends too, `sharedKeyCommands`, under that key's command.
    const aliases = sharedKeyCommands(document, id, device, keptOf, new Set([...added, ...(chosen?.definition.commands.map((one) => one.name) ?? [])]));
    for (const [command, code] of aliases) {
      document = setDeviceCommand(document, id, command, { code: device.stored[code]!.kept! }).document;
    }

    for (const code of missing) {
      if (!keptOf.has(code)) left.push({ left: 'code-not-kept', device: device.index, code });
    }

    // The kept commands spell their numbers as a definition's do, so what an activity's keys send them reads the same.
    const numbersOf = numbersByName(carried);
    for (const [code, command] of [...keptOf, ...[...aliases].map(([command, code]) => [code, command] as const)]) {
      const number = device.stored[code]!.number;
      if (number !== undefined) numbersOf.set(command, new Set([number]));
    }

    chosenOf.set(device.index, { id, chosen: carried, numbersOf, keptOf });
    counted.push({
      device: device.index,
      fromChosen: chosen === undefined ? 'none-chosen' : device.stored.length - missing.length,
      kept: keptOf.size,
      notKept: missing.length - keptOf.size,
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

  // Each device's own map and screen in device mode, which no activity's says anything of: read as the remote held them
  // and held against what a build gives the device, as an activity's are. Before the activities' keys and screens, since
  // an activity's screen entry runs the entry of its device's own screen under the same label, and an activity's key is
  // held against the device's own keys as stated, `withChosenKeys`.
  for (const device of takeover.devices) {
    const id = chosenOf.get(device.index)?.id;
    if (id === undefined) continue;
    document = withDeviceScreen(document, device, id, chosenOf, left);
    document = withDeviceKeys(document, device, id, chosenOf, left);
  }

  // The screens and the keys last, with every device and activity in place: what a build gives a key or a screen is
  // asked of the whole document. The screen first, since the label an entry draws names the sequence it runs, and a key
  // running the same steps runs the same sequence; and since a screen of several pages may bind keys of its own.
  for (const one of taken) {
    document = withChosenScreen(document, one.activity, one.id, chosenOf, left);
    document = withChosenKeys(document, one.activity, one.id, chosenOf, left);
    document = withSteps(document, one.activity, one.id, chosenOf, left);
  }

  return { document, left, devices: counted };

}

/** The words a device's codes sit under, by each code's place among the device's codes, `wordsOfCodes`. */
interface CodeWords {
  /** The word of a key sending the code alone. */
  readonly keys: Map<number, string>;
  /** The label of a screen entry sending the code alone. */
  readonly entries: Map<number, string>;
}

/**
 * **The words each code sits under**, by device and by its place among the device's codes: the word of a key that sends
 * it alone, a digit key's by its digit as the catalogue names a digit's command, and the label of a screen entry that
 * does, across the activities in the remote's order, the first found of each. Names for codes kept, `keptNames`.
 */
function wordsOfCodes(activities: readonly TakeoverActivity[]): Map<number, CodeWords> {

  const out = new Map<number, CodeWords>();

  const put = (steps: readonly TakeoverStep[], word: string | undefined, kind: keyof CodeWords): void => {
    const only = steps.length === 1 ? steps[0]! : undefined;
    if (only === undefined || 'pause' in only || only.device === undefined || only.code === undefined) return;
    if (word === undefined || word === '') return;
    const words = out.get(only.device) ?? { keys: new Map<number, string>(), entries: new Map<number, string>() };
    if (!words[kind].has(only.code)) words[kind].set(only.code, word);
    out.set(only.device, words);
  };

  for (const activity of activities) {
    for (const key of activity.keys) put(key.steps, DIGIT_KEY.exec(key.key ?? '')?.[1] ?? key.key, 'keys');
    if (typeof activity.screen === 'string') continue;
    for (const entry of activity.screen) put(entry.steps, entry.label, 'entries');
  }

  return out;

}

/**
 * The word of a key of the device's own map, device mode's, that sends the code at `code` of the device alone, a digit
 * key's by its digit, `DIGIT_KEY`; the first such key in the map's order, and undefined where none does. A key with no
 * word gives the command a build lays on it, `TakeoverKey.command`, so the code goes back on the same key: the one way
 * a Harmony 300's or 350's device map comes back, since its family names no keys.
 */
function ownWord(device: TakeoverDevice, code: number): string | undefined {

  if (device.keys === 'not-read') return undefined;

  for (const key of device.keys) {
    const only = key.steps.length === 1 ? key.steps[0]! : undefined;
    if (only === undefined || 'pause' in only || only.device !== device.index || only.code !== code) continue;
    const word = key.key ?? key.command;
    if (word === undefined) continue;
    return DIGIT_KEY.exec(word)?.[1] ?? word;
  }

  return undefined;

}

/** A digit key's word, `Number7`, its digit the name the catalogue gives the command a device is sent for it. */
const DIGIT_KEY = /^Number([0-9])$/;

/** The word a command that switches its device to an input is named by, its input counted from 1 after it. */
const INPUT_WORD = 'Input';

/** The catalogue's words for a command that switches a device on, off, and either way. */
const POWER_ON = 'PowerOn';
const POWER_OFF = 'PowerOff';
const POWER_TOGGLE = 'PowerToggle';

/**
 * **The names a device kept on its own codes gives its power and inputs**, by the codes' places, from what the
 * configuration switches it with, `TakeoverDevice.power` and `inputs`: a code that alone puts it on one input is
 * `Input` and that input's number, counted from 1, and one that alone puts it on several is `Input`; then a code sent
 * both to switch it on and off is `PowerToggle`, one sent only to switch it on `PowerOn` and only off `PowerOff`, the
 * catalogue's words for the three. The catalogue's names, so a build's defaults find them as they find a catalogue
 * device's.
 */
function roleNames(device: TakeoverDevice): Map<number, string> {

  const out = new Map<number, string>();

  const alone = new Map<number, number[]>();
  device.inputs.forEach((codes, value) => {
    if (codes.length === 1) alone.set(codes[0]!, [...(alone.get(codes[0]!) ?? []), value]);
  });
  for (const [code, values] of alone) out.set(code, values.length === 1 ? `${INPUT_WORD} ${values[0]! + 1}` : INPUT_WORD);

  for (const code of [...device.power.on, ...device.power.off]) {
    if (out.has(code)) continue;
    const on = device.power.on.includes(code);
    const off = device.power.off.includes(code);
    out.set(code, on && off ? POWER_TOGGLE : on ? POWER_ON : POWER_OFF);
  }

  return out;

}

/**
 * **The name each code kept takes**, by its place among the device's codes, from the first that names it of: its
 * role, `roleNames`; the label the device's own screen draws for it, `TakeoverCode.label`, so a build draws it there
 * again rather than lay it on a key by its name; the word of a key that sends it, `wordsOfCodes`, an activity's key
 * first and the device's own map's where none does, `ownWord`, which is also taken
 * over a label that may be that word drawn, `mayDraw`, since a screen breaks a name with a space where it has none; the
 * label of a screen entry that sends it; and `Code` and its place counted from 1 where it sits on none.
 *
 * **Each name once on the device without regard to case**, apart from `taken`, the device chosen's own names, also
 * without regard to case: a name met again, `MENU` beside `Menu`, takes a number after it, `MENU 2`. A model may find a
 * command by its name without regard to case, and then two names that differ only in case are one command, so a kept
 * code would stand over a command of the device chosen or two kept codes would be refused.
 *
 * **A code stored twice is one command**, named from what names any of its copies: a build stores a command's code
 * again for each power step that sends it, the role reads the copy the power sends and a key the command's own, so
 * without this every build and takeover would add a command per power step and name the two apart. **One copy sent
 * to switch the device on and another to switch it off is the toggle**, `PowerToggle`, as one copy sent both ways is,
 * `roleNames`: the same code serves both.
 */
function keptNames(
  device: TakeoverDevice,
  keep: readonly number[],
  taken: ReadonlySet<string>,
  roles: ReadonlyMap<number, string>,
  words: CodeWords | undefined,
): Map<number, string> {

  // The codes kept by their runs, each set of copies in the order of its first.
  const copies = new Map<string, number[]>();
  for (const code of keep) {
    const same = JSON.stringify(device.stored[code]!.kept);
    copies.set(same, [...(copies.get(same) ?? []), code]);
  }

  const out = new Map<number, string>();
  const used = new Set([...taken].map((one) => one.toLowerCase()));

  for (const codes of copies.values()) {

    const first = <T>(of: (code: number) => T | undefined): T | undefined => codes.map(of).find((one) => one !== undefined);
    // A key's word: one of an activity's map first, and where none sends the code, one of the device's own map, the
    // one map a Harmony 300's or 350's device has.
    const word = first((code) => words?.keys.get(code)) ?? first((code) => ownWord(device, code));
    const label = first((code) => device.stored[code]!.label);
    const drawn = label !== undefined && word !== undefined && mayDraw(label, word) ? word : label;

    // A copy sent only to switch the device on beside one sent only to switch it off: the same code serves both.
    const roleOfCopies = new Set(codes.map((code) => roles.get(code)));
    const role = first((code) => roles.get(code));
    const toggle = (role === POWER_ON || role === POWER_OFF) && roleOfCopies.has(POWER_ON) && roleOfCopies.has(POWER_OFF);

    const name = (toggle ? POWER_TOGGLE : role)
      ?? drawn
      ?? word
      ?? first((code) => words?.entries.get(code))
      ?? `Code ${codes[0]! + 1}`;

    let free = name;
    for (let count = 2; used.has(free.toLowerCase()); count += 1) free = `${name} ${count}`;
    used.add(free.toLowerCase());
    for (const code of codes) out.set(code, free);

  }

  return out;

}

/**
 * **A code kept given again under the command of each further key of the device's own map that sends it**, by command
 * name, on a model whose device keys a document cannot state, the Harmony 300 and 350's (R32). There the build lays on
 * each key the command the family's map names for it, `TakeoverKey.command`, so a code two keys send, which `keptNames`
 * names once, would be laid on one of them alone; under each further key's command too, the build lays it on both, the
 * same code from two records where the remote held one. A name the device has already, `taken`, is left as it is.
 * Empty where the model's device keys can be stated, since a key a build gives another is then stated instead,
 * `withDeviceKeys`.
 */
function sharedKeyCommands(
  document: Recipe,
  id: DeviceId,
  device: TakeoverDevice,
  keptOf: ReadonlyMap<number, string>,
  taken: ReadonlySet<string>,
): Map<string, number> {

  const out = new Map<string, number>();
  if (device.keys === 'not-read') return out;

  try {
    keys(document, { device: id });
    return out;
  } catch (error) {
    if (!(error instanceof NotBuiltError)) throw error;
  }

  const used = new Set([...taken].map((one) => one.toLowerCase()));

  for (const key of device.keys) {
    const only = key.steps.length === 1 ? key.steps[0]! : undefined;
    if (only === undefined || 'pause' in only || only.device !== device.index || only.code === undefined) continue;
    const name = keptOf.get(only.code);
    const command = key.command;
    if (name === undefined || command === undefined || command === name || used.has(command.toLowerCase())) continue;
    used.add(command.toLowerCase());
    out.set(command, only.code);
  }

  return out;

}

/** The catalogue entry a device kept on its own codes stands under, its own group of entries and the device's place. */
const KEPT_ENTRY = CODE_FROM_A_CONFIGURATION;

/**
 * **Whether a device is kept on between activities**: some start switches it on, no start switches it off, and a start
 * that does not switch it on leaves it as it is. That is the one way a start leaves a device alone in Logitech's own
 * compiles, and their software states it per device and not per start, `IsPoweredOnBetweenActivities`, the document's
 * `poweredOnBetweenActivities`. Over the 46 compiles of Logitech's for the Harmony One, 600, 650 and 700 measured, no device is switched off by one start and
 * left alone by another. A device no start switches at all is not one, since nothing says it has power to keep.
 *
 * @privateRemarks
 * R14.
 */
function keptOnBetween(activities: readonly TakeoverActivity[], device: number): boolean {

  const on = activities.some((one) => one.switchesOn.includes(device));
  const off = activities.some((one) => one.switchesOff.includes(device));
  const alone = activities.some((one) => !one.switchesOn.includes(device) && !one.switchesOff.includes(device));

  return on && !off && alone;

}

/**
 * **A device kept on the codes the remote stored**, as a definition the document carries: no command of a codeset, the
 * codes being the document's own commands, `keptNames`, and a record stating only what the configuration shows, its
 * source `CODE_FROM_A_CONFIGURATION`, never an archive's and never shared, decision 11.
 *
 * * **Its power** is the codes its power sends, `TakeoverDevice.power`, by their names: a toggle where the same codes
 *   switch it on and off, both lists otherwise, a code that also puts it on an input left out of them where any other
 *   remains, and `none` where the configuration switches it neither way, as Logitech's compiles state a device with no
 *   power variable. That is not a person's `alwaysOn`, a device never switched off that a start still switches on. A
 *   build of a compiled remote composes every device with a power variable and refuses `none`, as it refuses a
 *   catalogue device stating no power, and `recipe.check` lists that first, `devicePowerRefusals`; the Harmony Touch
 *   builds it as a device whose power is by hand.
 * * **Its inputs** are stated as the configuration moves it between them, `keptInputs`: the inputs, and the states their
 *   moves set. Where they cannot be stated so, it states no inputs, and an activity putting it on one is
 *   `input-not-named`.
 * * **Its delays are not read**: every one is zero, and the power on delay left to the build.
 */
function keptDevice(device: TakeoverDevice, name: string, names: ReadonlyMap<number, string>): CarriedDevice {

  const named = (codes: readonly number[]): string[] => codes.flatMap((code) => {
    const one = names.get(code);
    return one === undefined ? [] : [one];
  });
  const inputCodes = new Set(device.inputs.flat());
  const ownOf = (codes: readonly number[]): string[] => {
    const own = codes.filter((code) => !inputCodes.has(code));
    return named(own.length > 0 ? own : codes);
  };

  const on = ownOf(device.power.on);
  const off = ownOf(device.power.off);
  const power = on.length === 0 && off.length === 0 ? { type: 'none' }
    : on.join('\n') === off.join('\n') ? { type: 'toggle', toggle: on }
      : { type: 'discrete', ...(on.length === 0 ? {} : { on }), ...(off.length === 0 ? {} : { off }) };

  const driven = keptInputs(device, names);

  const codeset = `${KEPT_ENTRY} ${device.index}`;

  return {
    source: CODE_FROM_A_CONFIGURATION,
    entry: `${KEPT_ENTRY}/${device.index}`,
    definition: {
      record: {
        manufacturer: KEPT_ENTRY,
        model: name,
        globalDeviceId: 0,
        deviceType: 0,
        codeset,
        timing: {
          interKeyDelay: 0,
          interDeviceDelay: 0,
          holdInterDeviceDelay: 0,
          inputDelay: 0,
          connectedAppPowerOnDelay: 0,
          pressMinRepeats: 1,
          isInterKeyDelayOptimized: false,
        },
        power,
        ...driven,
      },
      commands: [],
    },
    protocols: [],
  };

}

/** A value of a state a device kept on its own codes keeps, named by its number, the only name a configuration gives it. */
const valueName = (value: number): string => `${value}`;

/** A state's name as the catalogue's record can carry it, which a configuration's own name for a variable may not be. */
const STATE_NAME = /^[A-Za-z0-9]+$/;

/**
 * **A device kept on its own codes driven between its inputs as the remote drove it**, `TakeoverDevice.variables`, in the
 * catalogue's own record form, so a build composes it as it composes a catalogue device's, `inputPlan`: the inputs, and
 * the states their moves set. Empty where it cannot be stated so, and then the device states no inputs, and an activity
 * putting it on one is `input-not-named`.
 *
 * * **An input moved to whatever the value held**, `any`, is one of the inputs' list, `Input` and its number counted
 *   from 1, with its steps: the codes by their commands' names, a wait in milliseconds, and a state set to a value,
 *   `{ set, to }`. Several codes in a row, two inputs sharing a code and an input whose move sends nothing are each its
 *   steps as they stand; an input with no move has no steps, and the composer gives it a move that runs nothing, as
 *   Logitech's compiles hold such inputs. A device whose inputs no move reaches at all is not stated, since the
 *   composer refuses one.
 * * **Inputs moved from each value to every other** by one step list repeated as many times as it takes going forward,
 *   and wrapping round, are stepped through, `next`, as the catalogue states a device that steps.
 * * **A state** is the same two ways: a value moved to by one move whatever the value held or where it changes, a
 *   `select` of `setType` 1 or 2, the two Logitech's compiles hold, or every value stepped through by `next`. Its values
 *   are named by their numbers.
 *
 * Anything else is not stated: an input moved only where its value changes, which an input's list cannot say, a value
 * moved to two ways, a state named in a way the record cannot carry, and a code that is no command kept.
 */
function keptInputs(device: TakeoverDevice, names: ReadonlyMap<number, string>): { inputs?: object; states?: object } {

  const [input, ...states] = device.variables;
  if (input === undefined) return {};

  type Move = TakeoverVariable['moves'][number];

  // A move's steps in the record's form, or undefined where a code is no command kept.
  const raw = (steps: Move['steps']): unknown[] | undefined => {
    const out: unknown[] = [];
    for (const step of steps) {
      if ('code' in step) {
        const name = names.get(step.code);
        if (name === undefined) return undefined;
        out.push(name);
      } else if ('pause' in step) {
        out.push({ delayMs: 100 * step.pause });
      } else {
        out.push({ set: step.variable, to: valueName(step.value) });
      }
    }
    return out;
  };

  // The one step list moving a variable forward by one, where every move is from a value and is that list repeated as
  // many times as it takes going forward, wrapping round; undefined otherwise.
  const stepping = (variable: TakeoverVariable): unknown[] | undefined => {
    const { values, moves } = variable;
    const one = moves.find((move) => typeof move.from === 'number' && move.to === (move.from + 1) % values);
    const next = one === undefined ? undefined : raw(one.steps);
    if (next === undefined || values < 2 || moves.length !== values * (values - 1)) return undefined;
    const fits = moves.every((move) => {
      if (typeof move.from !== 'number' || move.from === move.to) return false;
      const times = (move.to - move.from + values) % values;
      return JSON.stringify(raw(move.steps)) === JSON.stringify(Array.from({ length: times }, () => next).flat());
    });
    return fits ? next : undefined;
  };

  // The moves to each value whatever it held or where it changes, or undefined where a value is moved to two ways or a
  // move runs from a value.
  const selected = (variable: TakeoverVariable): (Move | undefined)[] | undefined => {
    if (variable.moves.some((move) => typeof move.from === 'number')) return undefined;
    const out = Array.from({ length: variable.values }, (_, value) => variable.moves.filter((move) => move.to === value));
    if (out.some((moves) => moves.length > 1)) return undefined;
    return out.map((moves) => moves[0]);
  };

  // The inputs.
  const list = Array.from({ length: input.values }, (_, value) => `${INPUT_WORD} ${value + 1}`);
  let inputs: object | undefined;
  const next = input.moves.every((move) => typeof move.from === 'number') ? stepping(input) : undefined;
  if (next !== undefined) {
    inputs = { type: 0, list: list.map((name) => ({ name })), next };
  } else {
    // An input variable of one value that nothing moves is stated as one input with no command: what a device with no
    // power and one input that sends nothing holds, which a build gives a variable of one value again, `inputPlan`.
    const moves = selected(input);
    const alone = input.values === 1 && input.moves.length === 0;
    if (moves === undefined || (moves.every((move) => move === undefined) && !alone) || moves.some((move) => move?.from === 'changed')) return {};
    const commands = moves.map((move) => (move === undefined ? undefined : raw(move.steps)));
    if (commands.some((one, value) => moves[value] !== undefined && one === undefined)) return {};
    inputs = { type: 0, list: list.map((name, value) => ({ name, ...(commands[value] === undefined ? {} : { commands: commands[value] }) })) };
  }

  // The states their moves set.
  const kept: Record<string, object> = {};
  for (const state of states) {
    if (!STATE_NAME.test(state.name) || state.name === INPUT_WORD) return {};
    const values = Array.from({ length: state.values }, (_, value) => valueName(value));
    const stepped = state.moves.length > 0 && state.moves.every((move) => typeof move.from === 'number') ? stepping(state) : undefined;
    if (stepped !== undefined) {
      kept[state.name] = { values: values.map((name) => ({ name })), next: stepped };
      continue;
    }
    const moves = selected(state);
    if (moves === undefined) return {};
    const select = moves.map((move) => (move === undefined ? undefined : raw(move.steps)));
    if (select.some((one, value) => moves[value] !== undefined && one === undefined)) return {};
    kept[state.name] = {
      values: values.map((name, value) => ({
        name,
        ...(moves[value] === undefined ? {} : { select: [{ setType: moves[value]!.from === 'any' ? 1 : 2, commands: select[value] }] }),
      })),
    };
  }

  return { inputs, ...(Object.keys(kept).length === 0 ? {} : { states: kept }) };

}

/**
 * **The extra steps of an activity's start and end, stated in the document**, R30: each read off the remote,
 * `TakeoverActivity.start` and `end`, made the document's as a sequence's steps are, `statedSteps`, each code the
 * first command of its chosen device that spells it and each pause as it is, and stated whole, `setActivity`.
 *
 * **Steps that cannot be stated are left out whole**, `steps-left-out`, never in part: a start missing one of its codes
 * or pauses would run the rest at other moments than the remote did. A code not read, of no command of the device
 * chosen, or to a device the activity does not use is such a step; a code to a device that was left out is said once
 * already, with the device. Steps not read, on a remote whose family does not say where its compiles keep them, are
 * not looked at and the document states none.
 *
 * **A step running one of the activity's sequences is stated as the commands and pauses it runs**: the reader follows
 * the call into the sequence's list as into any list, and nothing in the configuration names which steps came from a
 * sequence. A build of what is stated sends the same codes and waits as long.
 */
function withSteps(
  document: Recipe,
  activity: TakeoverActivity,
  id: ActivityId,
  chosenOf: ReadonlyMap<number, Chosen>,
  left: TakeoverLeft[],
): Recipe {

  let out = document;

  for (const when of ['start', 'end'] as const) {

    const read = activity[when];
    if (read === 'not-read' || read.length === 0) continue;

    const leftOut = (): void => {
      left.push({ left: 'steps-left-out', activity: activity.index, when });
    };

    const steps = statedSteps(read, chosenOf);

    // Steps sending to a device that was left out are said once already, with the device.
    if (steps === 'device-left-out') continue;

    if (steps === undefined) {
      leftOut();
      continue;
    }

    try {
      out = setActivity(out, id, { [when]: steps }).document;
    } catch (error) {
      if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
      leftOut();
    }

  }

  return out;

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
 * **A key that runs several codes, or a code and a wait, runs a sequence**, the activity's own, `sequenceOfSteps`:
 * one already stated with the same steps, an entry of the screen's, or one added under the key's word.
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

    const answer = key.key === undefined ? undefined : answers.get(key.key);
    const only = key.steps.length === 1 ? key.steps[0]! : undefined;

    if (only === undefined || 'pause' in only) {

      const steps = statedSteps(key.steps, chosenOf);

      // A key of a device that was left out is said once already, with the device.
      if (steps === 'device-left-out') continue;

      if (key.key === undefined || answer === undefined || steps === undefined) {
        leftOut();
        continue;
      }

      const press = answer.presses.find((one) => one.press === 'short');
      if (press !== undefined && 'sequence' in press && sameSteps(press.sequence.steps, steps)) continue;

      try {
        const run = sequenceOfSteps(out, id, key.key, steps);
        out = setKey(run.document, { owner: { activity: id }, key: key.key }, { sequence: run.sequence }).document;
      } catch (error) {
        if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
        leftOut();
      }

      continue;

    }

    const sent = only;
    const device = sent.device === undefined ? undefined : chosenOf.get(sent.device);

    // A key of a device that was left out is said once already, with the device.
    if (sent.device !== undefined && device === undefined) continue;

    if (key.key === undefined || answer === undefined || device === undefined) {
      leftOut();
      continue;
    }

    const names = namesOfStep(device, sent);
    const short = answer.presses.find((one) => one.press === 'short');
    const built = short?.action;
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

  // The keys the remote's map leaves doing nothing.
  const sending = new Set(activity.keys.flatMap((key) => (key.key === undefined ? [] : [key.key])));

  return withNothingWhereUnbound(out, { activity: id }, answers.values(), sending);

}

/**
 * **The keys a remote's map leaves doing nothing, stated as doing nothing where a build would bind them**, so a key
 * does on the build what it did on the remote: `sending` is the words of the keys whose press sends a code there, read
 * as `TakeoverActivity.keys` and `TakeoverDevice.keys` read them, so a key among `answers` that is not in it sends
 * nothing on the remote. A key whose choice the model does not build, `KeyAnswer.why`, is left as it is.
 */
function withNothingWhereUnbound(
  document: Recipe,
  owner: Owner,
  answers: Iterable<KeyAnswer>,
  sending: ReadonlySet<string>,
): Recipe {

  let out = document;

  for (const answer of answers) {
    if (sending.has(answer.key) || answer.why !== undefined) continue;
    const short = answer.presses.find((one) => one.press === 'short')?.action;
    if (short === undefined || 'nothing' in short) continue;
    // Every press the build binds, since a key the remote left doing nothing does nothing however it is pressed, and a
    // model whose keys take a held press, a Harmony Touch's, carries no key held that does nothing on a press.
    for (const one of answer.presses) {
      if ('nothing' in one.action) continue;
      out = setKey(out, { owner, key: answer.key, press: one.press }, { nothing: true }).document;
    }
  }

  return out;

}

/**
 * **A device's own map in device mode, stated in the document**: each key of the remote's map held against what a build
 * of the document gives the same key of the device, `keys` asked for the device, the way an activity's keys are,
 * `withChosenKeys`. A key sending the command the build would bind states nothing; one sending another command, of this
 * device or of another the document holds, states it, `setKey`; and a key the remote leaves doing nothing that the build
 * would bind states that it does nothing. So a device whose map is the build's states nothing at all.
 *
 * **A key of a device's map runs one code**: a device has no sequence, so a key the remote has run several codes is left
 * out and reported, `device-key-left-out`, as is a key the model's device map has no place for. What is not carried is
 * reported and never guessed; a model whose keys cannot be asked for before a build, or a map not read, has none
 * compared, `device-keys-not-compared`.
 *
 * @privateRemarks
 * R32; R83.
 */
function withDeviceKeys(
  document: Recipe,
  device: TakeoverDevice,
  id: DeviceId,
  chosenOf: ReadonlyMap<number, Chosen>,
  left: TakeoverLeft[],
): Recipe {

  const notCompared = (): Recipe => {
    left.push({ left: 'device-keys-not-compared', device: device.index });
    return document;
  };

  if (device.keys === 'not-read') return notCompared();

  let answers: Map<string, KeyAnswer>;
  try {
    answers = new Map(keys(document, { device: id }).map((one) => [one.key, one]));
  } catch (error) {
    if (!(error instanceof NotBuiltError)) throw error;
    return notCompared();
  }

  let out = document;

  for (const key of device.keys) {

    const leftOut = (): void => {
      left.push({
        left: 'device-key-left-out',
        device: device.index,
        scan: key.scan,
        ...(key.key === undefined ? {} : { key: key.key }),
      });
    };

    const only = key.steps.length === 1 ? key.steps[0]! : undefined;
    const target = only === undefined || 'pause' in only || only.device === undefined ? undefined : chosenOf.get(only.device);

    // A key of a device that was left out is said once already, with the device.
    if (only !== undefined && !('pause' in only) && only.device !== undefined && target === undefined) continue;

    const answer = key.key === undefined ? undefined : answers.get(key.key);
    const names = target === undefined || only === undefined || 'pause' in only ? [] : namesOfStep(target, only);

    if (answer === undefined || answer.why !== undefined || target === undefined || names.length === 0) {
      leftOut();
      continue;
    }

    const built = answer.presses.find((one) => one.press === 'short')?.action;
    const same = built !== undefined
      && 'device' in built
      && built.device === target.id
      && names.includes(built.command);

    if (same) continue;

    try {
      out = setKey(out, { owner: { device: id }, key: answer.key }, { device: target.id, command: names[0]! }).document;
    } catch (error) {
      if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
      leftOut();
    }

  }

  const sending = new Set(device.keys.flatMap((key) => (key.key === undefined ? [] : [key.key])));

  return withNothingWhereUnbound(out, { device: id }, answers.values(), sending);

}

/**
 * **A device's own screen in device mode, stated in the document**: the remote's entries, in order, each the command its
 * one code is, `namesOfStep`, the one the label draws where several spell the code, with the label drawn where it is
 * not the command's name but for the spaces a page breaks a name at. Held against what a build of the document gives the device's
 * screen, `screen`, the list whole, as a person states a screen whole, `withChosenScreen`: the same list states nothing,
 * and another is stated, `setScreen`.
 *
 * **An entry of a device's screen sends one code**: a device has no sequence, so an entry running several codes, or
 * none, is left out and reported, `device-screen-entry-left-out`, and the rest of the screen is stated without it. The
 * screen whole where the model refuses it, `device-screen-left-out`; not compared where it was not read or the model's
 * screens cannot be asked for, `device-screen-not-compared`.
 *
 * @privateRemarks
 * R35; R83.
 */
function withDeviceScreen(
  document: Recipe,
  device: TakeoverDevice,
  id: DeviceId,
  chosenOf: ReadonlyMap<number, Chosen>,
  left: TakeoverLeft[],
): Recipe {

  const notCompared = (): Recipe => {
    left.push({ left: 'device-screen-not-compared', device: device.index });
    return document;
  };

  if (device.screen === 'none') return document;
  if (device.screen === 'not-read') return notCompared();

  const items: ScreenItem[] = [];

  for (const [at, entry] of device.screen.entries()) {

    // An entry that draws nothing and sends nothing is an empty place on the page, which no document states: a Harmony
    // One device's screen often ends in one, in Logitech's compiles and in ours alike.
    if (entry.label === '' && entry.steps.length === 0) continue;

    const only = entry.steps.length === 1 ? entry.steps[0]! : undefined;
    const target = only === undefined || 'pause' in only || only.device === undefined ? undefined : chosenOf.get(only.device);

    // An entry of a device that was left out is said once already, with the device.
    if (only !== undefined && !('pause' in only) && only.device !== undefined && target === undefined) continue;

    const names = target === undefined || only === undefined || 'pause' in only ? [] : namesOfStep(target, only);

    if (target === undefined || names.length === 0) {
      left.push({
        left: 'device-screen-entry-left-out',
        device: device.index,
        entry: at,
        label: entry.label,
      });
      continue;
    }

    // The label is stated wherever it is not the command's name as it stands, since a build draws the name as it stands
    // where none is stated: a name Logitech drew with a space the command's name does not have, `Input Am` for
    // `InputAm`, and a name cut short with `..`, which `mayDraw` takes as the name, are drawn as the remote drew them,
    // since two commands may be cut to one label and a build would draw each whole.
    const command = names.find((name) => mayDraw(entry.label, name)) ?? names[0]!;
    const own = entry.label !== '' && entry.label !== command;

    items.push({
      device: target.id,
      command,
      ...lookStated(entry, command, own),
    });

  }

  let built: readonly ScreenEntryAnswer[];
  try {
    built = screen(document, { device: id }).items;
  } catch (error) {
    if (!(error instanceof NotBuiltError)) throw error;
    return notCompared();
  }

  if (sameScreen(built, items)) return document;

  try {
    return setScreen(document, { device: id }, items).document;
  } catch (error) {
    if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
    left.push({ left: 'device-screen-left-out', device: device.index });
    return document;
  }

}

/**
 * **The screen of an activity a person chose otherwise, stated in the document.** The remote's entries, in order, are
 * made the document's: a command where an entry sends one code, `withChosenKeys`' reading of a code, with the label the
 * entry draws where that is a label of its own; a sequence of the activity's where it runs several, `sequenceOfSteps`,
 * named by the label drawn. Held against what a build of the document puts on the screen, `screen`, the list whole,
 * since a person states a screen whole: the same list states nothing, and another is stated, `setScreen`.
 *
 * **Which command, where several spell the code**: the one the label draws, `mayDraw`, and the first otherwise. **A
 * label of its own** is stated wherever the remote's label is not one the label a build draws the command under may be
 * drawn as: the label the device's own screen, as the document states it, draws the command under, and the command's
 * name where it states none, `deviceEntryLabel`. So a second label a device's screen draws one code under is stated,
 * and a command its device's screen does not show keeps the remote's label; the builds of the Harmony One and the
 * Harmony 600, 650 and 700 draw both and run the command's own list.
 *
 * What cannot be carried is reported and never guessed: an entry, `screen-entry-left-out`, and the rest of the screen
 * stated without it; the screen whole where the model refuses it, `screen-left-out`; and the screen not compared where
 * it was not read or the model's screens cannot be asked for, `screen-not-compared`.
 */
function withChosenScreen(
  document: Recipe,
  activity: TakeoverActivity,
  id: ActivityId,
  chosenOf: ReadonlyMap<number, Chosen>,
  left: TakeoverLeft[],
): Recipe {

  if (activity.screen === 'none') return document;

  if (activity.screen === 'not-read') {
    left.push({ left: 'screen-not-compared', activity: activity.index });
    return document;
  }

  let out = document;
  const items: ScreenItem[] = [];

  for (const [at, entry] of activity.screen.entries()) {

    const leftOut = (): void => {
      left.push({
        left: 'screen-entry-left-out',
        activity: activity.index,
        entry: at,
        label: entry.label,
      });
    };

    const only = entry.steps.length === 1 ? entry.steps[0]! : undefined;

    // An entry that sends nothing goes somewhere on the remote, which a document's screen entry does not.
    if (!entry.steps.some((step) => !('pause' in step))) {
      leftOut();
      continue;
    }

    if (only === undefined || 'pause' in only) {

      const steps = statedSteps(entry.steps, chosenOf);

      // An entry of a device that was left out is said once already, with the device.
      if (steps === 'device-left-out') continue;

      if (steps === undefined) {
        leftOut();
        continue;
      }

      try {
        const run = sequenceOfSteps(out, id, entry.label === '' ? 'Sequence' : entry.label, steps);
        out = run.document;
        items.push({ sequence: run.sequence });
      } catch (error) {
        if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
        leftOut();
      }

      continue;

    }

    const device = only.device === undefined ? undefined : chosenOf.get(only.device);

    if (only.device !== undefined && device === undefined) continue;

    const names = device === undefined ? [] : namesOfStep(device, only);

    if (device === undefined || names.length === 0) {
      leftOut();
      continue;
    }

    // The label a build draws the entry under where it states none, the one the device's own screen as the document
    // states it draws the command under, `deviceEntryLabel`: a label of the entry's own is stated wherever the remote's
    // is another, a second label the device's screen draws one code under among them.
    const drawnAs = (name: string): string => {
      const owner = out.devices.find((one) => one.id === device.id)?.name;
      return owner === undefined ? name : deviceEntryLabel(out, owner, name);
    };
    const command = names.find((name) => mayDraw(entry.label, drawnAs(name)))
      ?? names.find((name) => mayDraw(entry.label, name))
      ?? names[0]!;
    const own = entry.label !== '' && !mayDraw(entry.label, drawnAs(command));

    items.push({
      device: device.id,
      command,
      ...lookStated(entry, command, own),
    });

  }

  let built: readonly ScreenEntryAnswer[];
  try {
    built = screen(out, { activity: id }).items;
  } catch (error) {
    if (!(error instanceof NotBuiltError)) throw error;
    left.push({ left: 'screen-not-compared', activity: activity.index });
    return document;
  }

  // The same list as the build's states nothing, and drops any sequence added for it.
  if (sameScreen(built, items)) return document;

  try {
    return setScreen(out, { activity: id }, items).document;
  } catch (error) {
    if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
    left.push({ left: 'screen-left-out', activity: activity.index });
    return document;
  }

}

/**
 * **What an entry shows and what stands behind it, stated where a build would draw it otherwise**, decision 53: the
 * label of its own where `own` says it has one, and what the remote's picture shows beside it, where its family reads
 * pictures, `TakeoverScreenEntry.circle` and `icon`, held against the look a build gives the command by default,
 * `screenEntryLook`. A symbol recognised is stated as its icon where the default is another; a colour circle where the
 * default has another or none, and `false` where the remote draws none behind a colour key; and **a picture not
 * recognised is a text**: a symbol key the remote draws no symbol on that the reader knows is stated with its label, the
 * remote's or the command's name, so a build draws a word and not the default symbol.
 *
 * @privateRemarks
 * R34; R35; decision 53.
 */
function lookStated(
  entry: TakeoverScreenEntry,
  command: string,
  own: boolean,
): { label?: string; icon?: string; circle?: string | false } {

  const label = own ? { label: entry.label } : {};

  if (entry.circle === undefined) return label;

  const fallback = screenEntryLook({ command, ...label }, entry.label);
  const defaultIcon = typeof fallback.shows === 'object' && 'icon' in fallback.shows ? fallback.shows.icon : undefined;

  // What it shows: the symbol read where none of its own label is drawn, and otherwise a word.
  let shows: { label?: string; icon?: string } = label;

  if (entry.icon !== undefined && !own) {
    shows = entry.icon === defaultIcon ? {} : { icon: entry.icon };
  } else if (defaultIcon !== undefined) {
    shows = { label: entry.label === '' ? command : entry.label };
  }

  // What stands behind it, apart.
  const read = entry.circle === false ? undefined : entry.circle;
  const behind: { circle?: string | false } = read === fallback.circle ? {} : { circle: read ?? false };

  return { ...shows, ...behind };

}

/**
 * Whether a build's screen answer is the list of entries given: each the same command, label and look, or the same
 * sequence.
 */
function sameScreen(built: readonly ScreenEntryAnswer[], items: readonly ScreenItem[]): boolean {

  if (built.length !== items.length) return false;

  return built.every((one, at) => {
    const item = items[at]!;
    if ('device' in one && 'device' in item) {
      return one.device === item.device
        && one.command === item.command
        && one.label === item.label
        && one.icon === item.icon
        && one.blank === item.blank
        && one.circle === item.circle;
    }
    if ('sequence' in one && 'sequence' in item) return one.id === item.sequence;
    return false;
  });

}

/**
 * Whether a label a remote draws may be `name` as a screen lays a name out: the same characters but for the spaces a
 * page puts where it breaks a name over two lines, `PowerToggle` drawn as `Power Toggle`, or a name cut short where the
 * label ends in `..`. Looser than a family's own judgement, `Family.drawsName`, which lays the name out in the
 * configuration's letters: the takeover holds no configuration once begun, and asks this only to choose among commands
 * that spell one code and to tell a label of an entry's own from the command's.
 */
function mayDraw(label: string, name: string): boolean {

  const drawn = label.replaceAll(' ', '');
  const whole = name.replaceAll(' ', '');

  if (drawn === whole) return true;

  return drawn.length > 2 && drawn.endsWith('..') && whole.startsWith(drawn.slice(0, -2));

}

/**
 * The names of the device's commands a step's code may be: the command it was kept as where it was, `Chosen.keptOf`,
 * and otherwise those of the chosen device that spell its number, in the definition's order; none where it reads no way.
 */
function namesOfStep(device: Chosen, step: { readonly number?: string; readonly code?: number }): string[] {

  const kept = step.code === undefined ? undefined : device.keptOf.get(step.code);
  if (kept !== undefined) return [kept];
  if (step.number === undefined) return [];

  return [...device.numbersOf]
    .filter(([, numbers]) => numbers.has(step.number!))
    .map(([name]) => name);

}

/**
 * A key's or an entry's steps as a sequence's steps in the document: each code the first command of its chosen device
 * that spells it, each pause as it is. `device-left-out` where a code goes to a device no choice was made for, which is
 * said once with the device; undefined where a code is not read, goes to a device not found, or is no command of the
 * device chosen.
 */
function statedSteps(
  steps: readonly TakeoverStep[],
  chosenOf: ReadonlyMap<number, Chosen>,
): SequenceStep[] | 'device-left-out' | undefined {

  if (steps.some((step) => !('pause' in step) && step.device !== undefined && !chosenOf.has(step.device))) {
    return 'device-left-out';
  }

  const out: SequenceStep[] = [];

  for (const step of steps) {
    if ('pause' in step) {
      out.push({ pause: step.pause });
      continue;
    }
    const device = step.device === undefined ? undefined : chosenOf.get(step.device);
    const names = device === undefined ? [] : namesOfStep(device, step);
    if (device === undefined || names.length === 0) return undefined;
    out.push({ device: device.id, command: names[0]! });
  }

  return out;

}

/** Whether a sequence's steps as a question answers them are the steps given. */
function sameSteps(answered: readonly SequenceStepAnswer[], steps: readonly SequenceStep[]): boolean {

  if (answered.length !== steps.length) return false;

  return answered.every((one, at) => {
    const step = steps[at]!;
    if ('pause' in one || 'pause' in step) return 'pause' in one && 'pause' in step && one.pause === step.pause;
    return 'command' in one && one.device === step.device && one.command === step.command;
  });

}

/**
 * **The activity's sequence that runs `steps`**: one it holds already with the same steps, so a key and an entry that
 * run the same steps run one sequence; or one added, `addSequence`, named `name`, or `name` and a number where the
 * activity holds a sequence of that name already. The configuration keeps no name for a sequence on a key, so a key's
 * is named by the key's word, and an entry's by the label it draws. Refused as `addSequence` refuses, a step sending to
 * a device the activity does not use among them.
 */
function sequenceOfSteps(
  document: Recipe,
  activity: ActivityId,
  name: string,
  steps: readonly SequenceStep[],
): { readonly document: Recipe; readonly sequence: SequenceId } {

  const own = sequences(document).filter((one) => one.activity === activity);
  const same = own.find((one) => sameSteps(one.steps, steps));

  if (same !== undefined) return { document, sequence: same.id };

  const taken = new Set(own.map((one) => one.name));
  let free = name;
  for (let count = 2; taken.has(free); count += 1) free = `${name} ${count}`;

  const next = addSequence(document, activity, { name: free, steps }).document;
  const added = sequences(next).find((one) => one.activity === activity && one.name === free)!;

  return { document: next, sequence: added.id };

}

/** An activity's devices for the document: each chosen device it uses, its input by name and its roles. */
function devicesOf(
  activity: TakeoverActivity,
  chosenOf: ReadonlyMap<number, Chosen>,
  kind: string | undefined,
  left: TakeoverLeft[],
): ActivityDeviceChoice[] {

  const out: ActivityDeviceChoice[] = [];
  const volume = volumeKeyDevices(activity);

  for (const index of activity.devices) {

    const device = chosenOf.get(index);

    if (device === undefined) {
      left.push({ left: 'activity-device-left-out', activity: activity.index, device: index });
      continue;
    }

    const put = activity.inputs.find((one) => one.device === index);
    const driving = deviceDriving(device.chosen.definition.record);
    const listed = driving.inputs?.list ?? [];
    const input = put === undefined ? undefined : listed[put.value]?.name;

    if (put !== undefined && input === undefined) {
      left.push({ left: 'input-not-named', activity: activity.index, device: index });
    } else if (put !== undefined && listed.length !== put.of) {
      left.push({ left: 'input-uncertain', activity: activity.index, device: index });
    }

    const sent = activity.sends.find((one) => one.device === index)?.numbers ?? [];
    const roles = rolesOf(device, sent, put !== undefined, kind, volume === undefined ? undefined : volume.has(index));

    // A device the keys alone reach, with no part to play, is no device of the activity: a person put one of its
    // commands on a key. A device the keys alone reach that changes the volume or the channels is one, since a
    // device that is never switched off is switched on by no start. So is a device with no power to switch, which no
    // start sends anything as a device of the activity or not: Logitech's compile lists it among the activity's own
    // devices, first on the activity's device list with those it switches, and only a device of the activity is one a
    // sequence of its keys or its screen may send to.
    const unswitched = driving.power === undefined || driving.power.type === 'none';
    if (!activity.switchesOn.includes(index) && put === undefined && roles.length === 0 && !unswitched) {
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
