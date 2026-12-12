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
 *   a person may have added or dropped an input in the software the setup was made with. **A device the configuration
 *   keeps one input for, which it reaches by sending nothing, is put on no input** where the device chosen lists others
 *   and reaches the one at that place by a command: the remote had no input to switch, and a build would send that
 *   command where the remote sends nothing.
 * * **A device's part in an activity**, its roles, is stated nowhere. It is read from where the activity's keys go:
 *   the device sent a volume command changes the volume, and a television that is put on an input shows the
 *   picture. **The device the channel keys go to is sent the play keys too, whatever it is**, a box with a tuner and
 *   a media player alike, so the keys do not tell the two apart; what does is the device's own commands, a device
 *   with a command for the previous channel being one that tunes. A start to look over and never a verdict: the
 *   keys a build then derives are the build's defaults. An activity no record holds, the Harmony 300's and 350's Watch
 *   TV, has no keys of its own, and is read from the device whose map it ends in instead, `endRoles`.
 * * **An activity's kind** is stated by our record in a build of ours, `TakeoverActivity.type`, and by the key that
 *   runs an activity its family reads, and in no configuration of Logitech's otherwise. A person may give it; where
 *   none is given the configuration's is taken, and where it states none it is assumed from the roles found and
 *   reported as assumed, Custom among the kinds a person may have meant.
 *
 * **A code the device chosen does not send is kept**: every code of the device whose number the device
 * chosen spells by none of its commands, or that spells no number, is a command of the device's own, the runs its
 * record holds, `TakeoverCode.kept`, named from what the configuration shows of it, `keptNames`. **A device with no
 * device chosen is kept on its own codes**, a definition of the configuration's, `keptDevice`, its power and inputs
 * named from what its activities' starts send it. How many of each device's codes came from either, and how many
 * could be neither, is in the answer, `TakenOverDevice`.
 *
 * **What is not taken over yet, and is reported**: a device with nothing chosen and no code that could be kept, with
 * every activity's use of it; a code that could not be kept, every code of a Harmony 525 among them; an activity with
 * no name read and none given; a key or a screen entry that does something the document cannot state;
 * an activity whose screen was not read; and of an activity its remote's family reads itself, Watch TV on a Harmony 300
 * or 350, a step or the map it ends in that was not read, or a wait of its own after a device that is not the device's
 * power on delay. **A key and a screen a person chose otherwise are taken over**,
 * `withChosenKeys` and `withChosenScreen`: each key of the remote's map, and the activity's screen as a whole, is held
 * against what a build of the document gives it, and a difference is stated in the document. **A key or an entry that
 * runs several codes is a sequence**, stated as one of the activity's own, `addSequence`, and run by the key or the
 * entry; one sequence serves every key and entry that run the same steps. **A key the remote leaves doing nothing that a
 * build would bind is stated as doing nothing**, `withNothingWhereUnbound`. **A device's own map and its own screen are
 * taken over the same way**, `withDeviceKeys` and `withDeviceScreen`: held against what a build gives the device in
 * device mode, and only a difference stated. **A device no start switches off, which a start leaves as it is, is kept on
 * between activities**, `keptOnBetween`. **The activity key that starts each activity is stated** where a build of the
 * document would put the activity on another, `withActivityKeys`. **An activity's extra steps at its start
 * and its end are stated** where its remote's family reads them, `withSteps`, and left out whole with a report where a
 * step cannot be stated. **A device's favourite channels are stated** where its remote's family reads them off the
 * device's map, a Harmony 300's or 350's, `withFavourites`, a channel spelled digit by digit with its leading zero among
 * them. **An activity's page of favourite channels becomes a subscreen of the activity**, on a model that takes no
 * favourites in a document, the Harmony One and the 600, 650, 665 and 700, each favourite an entry tuning its channel,
 * `withFavouritesPage`. **A device's delays are stated** where the configuration holds others than a build would give it and its
 * remote's family writes them, `statedTiming`, and left unstated where a build of the whole document would refuse
 * them, `timingHeldToBuild`. Not looked at, and so the build's defaults in the document: the extra
 * steps of a remote whose family does not read them, a device's repeat count, and the favourites of a remote whose
 * family reads none.
 *
 * **What a build of the document then does with it is the build's to say.** A sequence, and a screen entry's label of
 * its own, are stated whatever the document's model, as the toolkit states every choice. The builds of the Harmony One
 * and the Harmony 600, 650 and 700 build a sequence on a key and on a screen entry, `Family.buildsSequences`, and draw an
 * entry's label of its own, `Family.buildsActivityScreenLabels`.
 *
 * **Which models**: any the takeover reads and a document is made for; nothing here builds.
 */
import { ArchiveError } from '../catalogue/archive.ts';
import { DISPLAY_KINDS } from '../catalogue/catalogue.ts';
import { carriedCatalogue } from '../catalogue/carried.ts';
import {
  deviceDriving,
  type DeviceDriving,
  type DeviceInputs,
  type DevicePower,
  type DeviceState,
  type DeviceTiming,
  type DriveStep,
} from '../catalogue/driving.ts';
import type { CarriedDevice } from '../catalogue/search.ts';
import { CODE_LEARNED } from './learning.ts';
import { keptAsLearned } from './learneddevice.ts';
import type { ActivityRoleName } from '../compose/activityroles.ts';
import { drivingStated, type StatedDriving } from '../compose/composecatalogue.ts';
import { deviceModeLayout } from '../compose/devicemode.ts';
import { ComposeError } from '../support/refusal.ts';
import { FROM_ANY, FROM_CHANGED, inputPlan, type PlannedVariable } from '../compose/inputs.ts';
import {
  type AnyFamily,
  buildsActivityKeys,
  buildsChannelTuning,
  buildsSubscreens,
  buildsStatedInputs,
  buildsStatedPower,
  chooseByModel,
  NoFamilyError,
  settingsOfModel,
  timingBuilt,
} from '../families/registry.ts';
import { settingVerdict } from '../families/settings.ts';
import { keycodeKeys } from '../infrared/stated.ts';
import { channelCommands, channelRefusal, channelTuningRefusal } from '../shared/channels.ts';
import { NUMBER_SENDER_DIGITS } from '../container/tables.ts';
import { NotBuiltError } from '../support/contract.ts';
import {
  activityKeyHolders,
  type BuildRefusal,
  BuildStopsAnswer,
  CODE_FROM_A_CONFIGURATION,
  deviceEntryLabel,
  leftOutBecause,
  type Recipe,
  type RecipeDevicePower,
  RecipeError,
  type RecipeModel,
  screenEntryLook,
} from './recipe.ts';
import {
  documentTakeoverOf,
  keycodeSends,
  type Takeover,
  type TakeoverActivity,
  type TakeoverDevice,
  type TakeoverKey,
  type TakeoverScreenEntry,
  type TakeoverStep,
  type TakeoverVariable,
} from './takeover.ts';
import {
  ChangeRefused,
  addActivity,
  addSubscreen,
  moveEntry,
  addDevice,
  addSequence,
  create,
  inputs,
  keys,
  screen,
  sequences,
  setActivity,
  setDevice,
  resetKeys,
  setFavourites,
  setKey,
  setDeviceCommand,
  setScreen,
  setSetting,
  type ActivityDeviceChoice,
  type ActivityId,
  type ActivityStep,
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
  /**
   * Its kind, in Logitech's word for it, `WatchTV`; absent is the kind the configuration states,
   * `TakeoverActivity.type`, and where it states none, assumed from the roles found.
   */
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
 *   it and none given, or, on a remote given documents, its family could not read it, so the document does not hold it;
 * * `code-not-kept`: a code of the device, by its place among `TakeoverDevice.stored`, that the device chosen does not
 *   send and that could not be kept as the remote had it, `TakeoverCode.kept`, so the document's device lacks it;
 * * `activity-device-left-out`: the activity uses a device that was left out, and the document's activity does not;
 * * `activity-left-out`: no name was read for the activity and none given, or, on a remote given documents, its family
 *   could not read it, or it uses a device left out, so the document does not hold it;
 * * `activity-not-read`: the activity is one its remote's family reads itself and none of it was read,
 *   `TakeoverActivity.readByFamily`, so the document does not hold it;
 * * `activity-step-not-read`: a step of such an activity's list, by its place counted from 0, that was not read, so
 *   what it does is not in the document's activity;
 * * `activity-end-not-read`: the map such an activity selects at its end was not read as a device's, so no device is
 *   given the part that map would give it, and a build ends the activity where the roles stated say;
 * * `activity-wait-not-stated`: such an activity switches the device by a toggle and keeps a wait of its own after
 *   it other than the device's power on delay; the document states the device's own, which a build writes in both
 *   places;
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
 *   a code among them is not read, goes to a device not found or is no command of the device chosen. A step to a device
 *   the activity does not use is stated, as a change states one, and `check` lists it where the model's family refuses
 *   it. Steps sending to a device that was left out are not said again;
 * * `device-key-left-out`: a key of the device's own map, device mode's, by its scan, that does something a build of
 *   the document would not give it and the document does not state: the key has no word or none the model's device map
 *   binds, it runs several codes, which a device's map cannot, or a code it sends is not read, goes to a device not
 *   found or is no command of the device chosen. A key sending to a device that was left out is not said again;
 * * `device-keys-not-compared`: the device's own map was not read off the remote, `TakeoverDevice.keys`, or the
 *   model's keys cannot be asked for before a build, so the document's device keeps the build's;
 * * `favourites-left-out`: the favourite channels the device's own map holds, `TakeoverDevice.favourites`, which the
 *   document does not state: a favourite key before the last one holding a channel holds none, so stated in order they
 *   would go on other keys, or the model's toolkit refuses them, `setFavourites`;
 * * `favourites-made-a-subscreen`: not left out but changed: the activity's page of favourite channels,
 *   `TakeoverActivity.favourites`, opened on the remote by a key of its own, is a subscreen of the activity's in the
 *   document, `subscreen` by its name, opened by the first entry of its screen, each favourite an entry tuning its channel,
 *   `withFavouritesPage`, since the document's model takes no favourites;
 * * `favourite-left-out`: a favourite on that page, by its place counted from 0 and the label drawn, that the subscreen
 *   does not hold: its channel was not read, its codes go to no one device found, the device has no command for a digit
 *   or the finish its channel tuning sends, or the build would refuse the channel through that device, `channelRefusal`.
 *   A favourite of a device that was left out is not said again;
 * * `favourite-sent-otherwise`: a favourite the subscreen holds, by its place and label, whose entry sends other codes
 *   than the remote sent for it, since the device chosen tunes a channel otherwise, a finish of its own among them;
 * * `favourites-page-left-out`: the activity's page of favourite channels, of which the document holds nothing: the
 *   document's model builds no subscreen tuning a channel, or its toolkit refuses the activity's screen or the subscreen;
 * * `device-screen-entry-left-out`: an entry of the device's own screen, by its place counted from 0 and the label
 *   drawn, that the document's screen for the device does not hold: it sends nothing or several codes, or a code it
 *   sends is not read, goes to a device not found or is no command of the device chosen;
 * * `device-screen-left-out`: the device's own screen differs from what a build gives it, and the model takes no such
 *   screen, so the document's device keeps the build's;
 * * `device-screen-not-compared`: the device's own screen was not read off the remote, `TakeoverDevice.screen`, or the
 *   model's screens cannot be asked for before a build, so the document's device keeps the build's;
 * * `power-not-stated`: the configuration switches the device otherwise than the device chosen states, another type or
 *   other codes, or not at all, and the document does not state the configuration's way: a code it sends is no command
 *   of the device, or the model's build does not take a person's power, so the document's device is switched as the
 *   catalogue states;
 * * `inputs-not-stated`: the configuration moves the device between its inputs otherwise than the device chosen states,
 *   and the document does not state the configuration's way: a move cannot be read or stated, a code it sends is no
 *   command of the device, or what the device chosen states beside the inputs and states, its lists around a change,
 *   would still move it otherwise, so the document's device is moved as the catalogue states; a state the device chosen
 *   lacks or moves otherwise is stated whole; held only on a model whose build takes a person's inputs,
 *   `buildsStatedInputs`, since what is compared is how that build moves a device;
 * * `input-wait-not-stated`: the configuration waits before one of the device's inputs while the device's connected app
 *   starts, a wait that runs only for a time after the device is switched on, and the document does not state it: the
 *   inputs are stated as the configuration moves the device without it, so a build sends that input's steps at once,
 *   as it does for a device of the catalogue's;
 * * `input-not-named`: the activity puts the device on an input, and the chosen device lists none at that place;
 * * `input-uncertain`: the input is named by its place, though the chosen device lists another number of inputs
 *   than the configuration keeps for the device;
 * * `display-uncertain`: more than one of the activity's devices could show its picture, `devices` by their
 *   `TakeoverDevice.index`, and the configuration does not say which does; the document gives the part to those of the
 *   kind Logitech's client puts forward first, a television before a projector;
 * * `sequence-name-made-up`: a step of the activity's start or end runs a sequence that none of its keys and none of its
 *   screen's entries runs, so nothing in the configuration names it, and the document names it `sequence`, a name of
 *   the takeover's own;
 * * `type-assumed`: the activity's kind was assumed from its devices' roles, since neither a person nor the
 *   configuration stated it, `TakeoverActivity.type`;
 * * `second-activity-key`: an activity key, by its printed name, that starts the activity besides the first in its
 *   family's order: a document puts an activity on one key, `RecipeActivity.activityKey`, so the build puts this key on
 *   no activity;
 * * `field-not-stated`, on a remote given documents: a field of the device, of the activity or, with neither, of the
 *   documents as a whole, by the documents' own name for it, `ControlPort`, `PowerOffOrder`, a button by its key,
 *   gesture or label, a setting by its row, that the document cannot state and a build of it gives otherwise;
 * * `pictures-left-out`, on a remote given documents: the pictures they name, a background of the person's and the
 *   favourite channels' logos, which the record they were read from does not hold; a build names its own background;
 * * `setting-not-stated`: a setting of the remote's own the configuration holds, by its name, `Takeover.settings`, at a
 *   value a build of the document with nothing stated does not give, which the document does not state: the document's
 *   model has no such setting, or its build does not write that value yet, as a Harmony One's Remote Assistant at
 *   start switched on or its tour kept; a build gives the setting its default.
 */
export type TakeoverLeft =
  | { readonly left: 'device-left-out'; readonly device: number }
  | { readonly left: 'code-not-kept'; readonly device: number; readonly code: number }
  | { readonly left: 'activity-device-left-out'; readonly activity: number; readonly device: number }
  | { readonly left: 'activity-left-out'; readonly activity: number }
  | { readonly left: 'activity-not-read'; readonly activity: number }
  | { readonly left: 'activity-step-not-read'; readonly activity: number; readonly step: number }
  | { readonly left: 'activity-end-not-read'; readonly activity: number }
  | { readonly left: 'activity-wait-not-stated'; readonly activity: number; readonly device: number }
  | { readonly left: 'activity-keys-left-out'; readonly activity: number; readonly device: number }
  | { readonly left: 'key-left-out'; readonly activity: number; readonly scan: number; readonly key?: string }
  | { readonly left: 'keys-not-compared'; readonly activity: number }
  | { readonly left: 'screen-entry-left-out'; readonly activity: number; readonly entry: number; readonly label: string }
  | { readonly left: 'screen-left-out'; readonly activity: number }
  | { readonly left: 'screen-not-compared'; readonly activity: number }
  | { readonly left: 'steps-left-out'; readonly activity: number; readonly when: 'start' | 'end' }
  | { readonly left: 'device-key-left-out'; readonly device: number; readonly scan: number; readonly key?: string }
  | { readonly left: 'device-keys-not-compared'; readonly device: number }
  | { readonly left: 'favourites-left-out'; readonly device: number }
  | { readonly left: 'favourites-made-a-subscreen'; readonly activity: number; readonly subscreen: string }
  | { readonly left: 'favourite-left-out'; readonly activity: number; readonly entry: number; readonly label: string }
  | { readonly left: 'favourite-sent-otherwise'; readonly activity: number; readonly entry: number; readonly label: string }
  | { readonly left: 'favourites-page-left-out'; readonly activity: number }
  | { readonly left: 'device-screen-entry-left-out'; readonly device: number; readonly entry: number; readonly label: string }
  | { readonly left: 'device-screen-left-out'; readonly device: number }
  | { readonly left: 'device-screen-not-compared'; readonly device: number }
  | { readonly left: 'power-not-stated'; readonly device: number }
  | { readonly left: 'inputs-not-stated'; readonly device: number }
  | { readonly left: 'input-wait-not-stated'; readonly device: number }
  | { readonly left: 'input-not-named'; readonly activity: number; readonly device: number }
  | { readonly left: 'input-uncertain'; readonly activity: number; readonly device: number }
  | { readonly left: 'display-uncertain'; readonly activity: number; readonly devices: readonly number[] }
  | { readonly left: 'sequence-name-made-up'; readonly activity: number; readonly sequence: string }
  | { readonly left: 'type-assumed'; readonly activity: number }
  | { readonly left: 'second-activity-key'; readonly activity: number; readonly key: string }
  | { readonly left: 'field-not-stated'; readonly device?: number; readonly activity?: number; readonly field: string }
  | { readonly left: 'pictures-left-out' }
  | { readonly left: 'setting-not-stated'; readonly setting: string };

/** A takeover finished: the document made, and what it does not carry or carries on an assumption. */
export interface TakenOver {
  readonly document: Recipe;
  readonly left: readonly TakeoverLeft[];
  /** Where each device of the document has its codes from, in the remote's order. */
  readonly devices: readonly TakenOverDevice[];
  /**
   * **The identifier the remote's configuration gave each device the document kept from it**, by the document's device,
   * where the configuration states one, `TakeoverDevice.identifier`: what a delay the remote saved for that device is
   * kept under. An application keeps it beside the document and hands it to a sync, `SyncRequest.formerIdentifiers`, so
   * a delay the remote saved before the takeover is reported by the document's device before the new configuration's
   * first start sweeps it. Never built into a configuration. Empty where no device states one.
   */
  readonly formerIdentifiers: readonly { readonly device: DeviceId; readonly identifier: number }[];
}

/**
 * **Where one device's codes come from in the document**, counted over the codes the remote stored for it,
 * `TakeoverDevice.stored`: those the device chosen sends, those kept as the remote had them, and those neither, each of
 * which is a `code-not-kept`. Where a device was chosen the three add up to the codes stored; where none was,
 * `fromChosen` is `none-chosen` and `kept` and `notKept` add up to them.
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
/**
 * The kind of a chosen device among those that show the picture, `DISPLAY_KINDS`, or undefined: of another kind, or
 * kept on its own codes, which is of no kind.
 */
function displayKindOf(device: Chosen) {
  return DISPLAY_KINDS.get(device.chosen.definition.record['deviceType'] as number);
}

/** One chosen device as the reading of an activity needs it: its id in the document, and its commands' numbers. */
interface Chosen {
  readonly id: DeviceId;
  /** The device chosen, or the one made of the remote's own codes where none was, `keptDevice`. */
  readonly chosen: CarriedDevice;
  /** Every number a command of that name spells, by the command's name, the kept ones' among them. */
  readonly numbersOf: ReadonlyMap<string, ReadonlySet<string>>;
  /** The codes kept as the remote had them, by their place among `TakeoverDevice.stored`, under the command's name. */
  readonly keptOf: ReadonlyMap<number, string>;
  /**
   * How the document's device is driven: the definition's, with the power and inputs the document states over it,
   * `statedDriving`, which is what a build switches it and moves it between its inputs by.
   */
  readonly driving: DeviceDriving;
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
 * The devices a map's volume keys send to, the keys it names by a volume command's word, or undefined where no such
 * key sends anything, a map whose family names no keys among them: an activity's own map, or the device's own map an
 * activity with no record ends in.
 */
function volumeKeyDevices(keys: readonly TakeoverKey[]): ReadonlySet<number> | undefined {

  const out = new Set<number>();
  for (const key of keys) {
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
 * numbers alone. Whether it shows the picture, `shows`, is the activity's to say, `displaysOf`.
 */
function rolesOf(
  device: Chosen,
  sent: readonly string[],
  shows: boolean,
  kind: string | undefined,
  volumeKeys: boolean | undefined,
): ActivityRoleName[] {

  const roles: ActivityRoleName[] = [];
  const changesChannels = sentOneOf(device, sent, CHANNEL_COMMANDS) && device.numbersOf.has(TUNER_COMMAND);
  const display = displayKindOf(device);

  if (shows) roles.push('Display');
  if (volumeKeys ?? sentOneOf(device, sent, VOLUME_COMMANDS)) roles.push('Volume');
  if (changesChannels) roles.push('ChannelChanging');

  // A device that tunes is sent a play command too, for what it recorded, and is no player for it. A display is
  // sent one where nothing else takes the play keys, and is no player either: the device that shows the picture, and
  // a device of a kind that shows a picture and plays no movie, a television, a projector or a monitor.
  const playsNothing = shows || (display !== undefined && !display.playsMovies);
  if (!changesChannels && !playsNothing && sentOneOf(device, sent, PLAY_COMMANDS)) {
    roles.push(kind === 'ListenToMusic' ? 'PlayMedia' : kind === 'PlayGame' ? 'PlayGame' : 'PlayMovie');
  }

  return roles;

}

/**
 * **The roles a device plays in an activity with no record**, `TakeoverActivity.readByFamily`, the Harmony 300's and 350's
 * Watch TV, read from the device whose own map the activity ends in, since that map is what the person presses while it
 * runs. That device changes the channels, `ChannelChanging`, as Logitech's compiles end the activity in the map of the
 * device that does; where it is the device that shows the picture, `shows`, the activity's to say, `displaysOf`, and has
 * no command for the channel before, `TUNER_COMMAND`, it is the display the activity ends on instead, `Display`, which a build of the family ends the activity in where no device changes
 * channels. The device that shows the picture is the display. The device the map's volume keys send to, where it is in the activity, changes the volume, `Volume`.
 */
function endRoles(device: Chosen, ends: boolean, shows: boolean, volume: boolean): ActivityRoleName[] {

  const roles: ActivityRoleName[] = [];
  const showsOnly = ends && shows && !device.numbersOf.has(TUNER_COMMAND);

  if (shows) roles.push('Display');
  if (volume) roles.push('Volume');
  if (ends && !showsOnly) roles.push('ChannelChanging');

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
 * twice, and more devices or activities than the model holds. **A takeover begun from documents**, `Takeover.documents`,
 * is finished by the family that began it, `DocumentFamily.takeover`, whose refusals are its own.
 */
export function finishTakeover(takeover: Takeover, choices: TakeoverChoices): TakenOver {

  // A takeover begun from documents is finished by the family that began it, from the documents it kept.
  if (takeover.documents !== undefined) {
    const tools = {
      addActivity,
      addDevice,
      ChangeRefused,
      create,
      inputs,
      setDevice,
    };
    return documentTakeoverOf(takeover.documents).finish(
      takeover,
      choices,
      tools,
    );
  }

  const left: TakeoverLeft[] = [];
  const choiceOf = new Map(choices.devices.map((one) => [one.device, one]));
  const saidOf = new Map((choices.activities ?? []).map((one) => [one.activity, one]));
  const chosenOf = new Map<number, Chosen>();
  const counted: TakenOverDevice[] = [];
  const formerIdentifiers: { device: DeviceId; identifier: number }[] = [];
  const words = wordsOfCodes(takeover.activities);

  const taken: { activity: TakeoverActivity; id: ActivityId }[] = [];

  let document = create(choices.model);
  const carriedKeys = deviceKeysCarried(choices.model);

  for (const device of documentOrder(takeover, choices.model)) {

    const choice = choiceOf.get(device.index);
    const name = choice?.name ?? device.name;
    const chosen = choice?.chosen;

    // The codes the device chosen does not send, every code where none was chosen, and of those the ones kept: a code
    // is the chosen device's where one of its commands sends it, its number and its kind, `keycodeSends`, so a code the
    // catalogue spells the number of in another kind of code is kept as the remote had it.
    const offered = chosen?.definition.commands ?? [];
    const missing = device.stored.flatMap((one, code) => (offered.some((command) => keycodeSends(command.keycode, one)) ? [] : [code]));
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
      carriedKeys !== 'asked',
    );
    // A device our record names as made of learned commands, and for which none was chosen, is given back as one.
    const kept = chosen === undefined ? keptDevice(device, name, keptOf) : undefined;
    const carried = chosen ?? (device.learned === undefined ? kept! : keptAsLearned(kept!, name, device.learned));

    document = addDevice(document, { name, device: carried }).document;
    const id = document.devices.at(-1)!.id!;
    if (device.identifier !== undefined) formerIdentifiers.push({ device: id, identifier: device.identifier });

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
    const aliases = sharedKeyCommands(carriedKeys, device, keptOf, new Set([...added, ...(chosen?.definition.commands.map((one) => one.name) ?? [])]));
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

    // How the configuration switches it and moves it between its inputs, stated where the device chosen states otherwise.
    let driving: DeviceDriving;
    try {
      driving = deviceDriving(carried.definition.record);
    } catch (error) {
      if (!(error instanceof ArchiveError)) throw error;
      driving = { timing: KEPT_TIMING };
    }
    if (chosen !== undefined) {
      const stated = statedDriving(device, chosen, driving, keptOf, choices.model, left);
      if (stated.power !== undefined || stated.inputs !== undefined || stated.states !== undefined) {
        document = setDevice(document, id, {
          ...(stated.power === undefined ? {} : { power: stated.power }),
          ...(stated.inputs === undefined ? {} : { inputs: stated.inputs }),
          ...(stated.states === undefined ? {} : { states: stated.states }),
        }).document;
        driving = drivingStated(driving, stated);
      }
    }

    // Its delays, stated where the configuration holds other values than the build would give it, the catalogue's for a
    // device chosen and none of its own for one kept on the codes the remote stored.
    const timing = statedTiming(device, driving, choices.model);
    if (Object.keys(timing).length > 0) {
      document = setDevice(document, id, { timing }).document;
      driving = drivingStated(driving, { timing });
    }

    chosenOf.set(device.index, { id, chosen: carried, numbersOf, keptOf, driving });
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

    // An activity its remote's family reads itself, where none of it was read, is not in the document; what of it was
    // not read otherwise is said, and the rest stated.
    const unread = activity.readByFamily?.unread ?? [];
    if (unread.some((one) => one.part === 'list')) {
      left.push({ left: 'activity-not-read', activity: activity.index });
      continue;
    }

    for (const one of unread) {
      if (one.part === 'step') left.push({ left: 'activity-step-not-read', activity: activity.index, step: one.step });
      if (one.part === 'end') left.push({ left: 'activity-end-not-read', activity: activity.index });
      if (one.part === 'wait') left.push({ left: 'activity-wait-not-stated', activity: activity.index, device: one.device });
    }

    // The map such an activity ends in, whose device's own keys are the activity's.
    const endsIn = activity.readByFamily?.endsIn;
    const ends = endsIn === undefined ? undefined : takeover.devices[endsIn];

    // Which kind of player a device is follows the activity's kind, and an assumed kind follows the roles: so the
    // roles are read once to assume the kind where none is given, and then for the document with the kind known. A
    // kind the remote states, our record's or the key's of an activity with no record, is not assumed, Custom included.
    const stated = said?.type ?? activity.type ?? activity.readByFamily?.type;
    const type = stated ?? assumedType(devicesOf(activity, takeover.devices, chosenOf, undefined, [], ends));
    const devices = devicesOf(activity, takeover.devices, chosenOf, type, left, ends);

    if (stated === undefined) left.push({ left: 'type-assumed', activity: activity.index });

    document = addActivity(document, { name, type, devices }).document;
    taken.push({ activity, id: document.activities.at(-1)!.id! });

  }

  // Which activity key starts each activity, stated where a build would put it on another, now that every activity is
  // in place, since which key an activity takes by its type depends on the others.
  document = withActivityKeys(document, taken, left);

  // Each device's own map and screen in device mode, which no activity's says anything of: read as the remote held them
  // and held against what a build gives the device, as an activity's are. Before the activities' keys and screens, since
  // an activity's screen entry runs the entry of its device's own screen under the same label, and an activity's key is
  // held against the device's own keys as stated, `withChosenKeys`.
  // A device added before the document could be built, on a Harmony 300 or 350 whose map is read off a build, has no
  // map written yet: it is worked out now, every device in place, so the keys the remote binds are held against a whole
  // map and none is left doing nothing for want of one.
  document = withMapsWorkedOut(document);
  for (const device of takeover.devices) {
    const id = chosenOf.get(device.index)?.id;
    if (id === undefined) continue;
    document = withDeviceScreen(document, device, id, chosenOf, left);
    document = carriedKeys === 'stated'
      ? withDeviceKeysStated(document, device, id, chosenOf, left)
      : withDeviceKeys(document, device, id, chosenOf, left);
    document = withFavourites(document, device, id, left);
  }

  // The screens and the keys last, with every device and activity in place: what a build gives a key or a screen is
  // asked of the whole document. The screen first, since the label an entry draws names the sequence it runs, and a key
  // running the same steps runs the same sequence; and since a screen of several pages may bind keys of its own.
  document = withMapsWorkedOut(document);
  for (const one of taken) {
    document = withChosenScreen(document, one.activity, one.id, chosenOf, left);
    document = withFavouritesPage(document, one.activity, one.id, chosenOf, left);
    document = withChosenKeys(document, one.activity, one.id, chosenOf, left);
    document = withSteps(document, one.activity, one.id, chosenOf, left);
  }

  // The delays stated last, held to what a build of the whole document refuses, since a family's judgement of a delay
  // may read the activities.
  document = timingHeldToBuild(document);

  // The remote's own settings, each stated where a build with nothing stated would give another value.
  document = withSettings(document, takeover.settings, left);

  // In the remote's order, whatever order the document lists them in, `documentOrder`.
  counted.sort((a, b) => a.device - b.device);

  return {
    document,
    left,
    devices: counted,
    formerIdentifiers,
  };

}

/**
 * **The remote's own settings stated in the document**, `Takeover.settings`, each where its value differs from the
 * default of the document's model's row, which a build gives it with nothing stated, so a setup taken over builds again
 * to the same settings: a Harmony One's screen light of 30 seconds is stated, one of 10, the default, is not. A value
 * the document cannot state is reported, `setting-not-stated`: a setting the model does not have, and a value its build
 * does not write yet, judged by the one judgement the build and the check take, `settingVerdict`.
 */
function withSettings(
  document: Recipe,
  read: Takeover['settings'],
  left: TakeoverLeft[],
): Recipe {

  if (read === undefined) return document;

  const family = settingsOfModel(document.model);
  let out = document;

  for (const [setting, value] of Object.entries(read)) {
    const row = family?.rows.find((one) => one.name === setting);
    if (row?.default === value) continue;

    const verdict = family === undefined
      ? undefined
      : settingVerdict(family, document.model.name, setting, value);
    if (family === undefined || row === undefined || verdict !== undefined) {
      left.push({ left: 'setting-not-stated', setting });
      continue;
    }

    out = setSetting(out, setting, value).document;
  }

  return out;

}

/**
 * **The order the document lists the devices in**: the remote's, but on a model whose build switches an activity's
 * devices in the document's device order, `Family.switchesInDeviceOrder`, the devices its one activity switches take
 * the places they hold among themselves in the order it switched them, so a build switches them as the remote did.
 * Every other device keeps its place. The Harmony 300's and 350's: Logitech's compiles switch in the order of their
 * metadata archive, which is not the order of the device keys the remote lists its devices by.
 */
function documentOrder(takeover: Takeover, model: RecipeModel): readonly TakeoverDevice[] {

  const { family } = chooseByModel(model);
  const switched = takeover.activities.length === 1 ? takeover.activities[0]!.switchesOn : [];
  if (family.kind !== 'compiled' || family.switchesInDeviceOrder !== true || switched.length === 0) return takeover.devices;

  const places = [...switched].sort((a, b) => a - b);
  const out = [...takeover.devices];
  places.forEach((place, k) => {
    out[place] = takeover.devices[switched[k]!]!;
  });

  return out;

}

/**
 * **Each activity on the activity key the remote put it on**, `TakeoverActivity.activityKeys`, or on none: stated,
 * `RecipeActivity.activityKey`, on each activity a build of the document would put on another key, and again on those
 * that stating the others moves, until a build puts every activity where the remote had it, `activityKeyHolders`. An
 * activity the remote started from two keys is put on the first in its family's order, and the second is reported,
 * `second-activity-key`. Nothing is stated on a model whose build puts no activity on a key a document states, nor where
 * the remote's keys were not read.
 */
function withActivityKeys(
  document: Recipe,
  taken: readonly { readonly activity: TakeoverActivity; readonly id: ActivityId }[],
  left: TakeoverLeft[],
): Recipe {

  const { family } = chooseByModel(document.model);
  if (family.kind !== 'compiled' || !buildsActivityKeys(family)) return document;
  if (taken.some((one) => one.activity.activityKeys === undefined)) return document;

  const keys = family.activityKeyEditor!.keys;
  // A type a document's choices give no key is written `null` there.
  const own = (document.choices?.activityKeys ?? {}) as Readonly<Record<string, string | null>>;
  const byType = {
    ...family.choices.activityKeys,
    ...Object.fromEntries(Object.entries(own).map(([type, key]) => [type, key ?? undefined])),
  };

  // Where the remote put each activity: the first of its keys the family knows, or none.
  const wanted = new Map<ActivityId, number | 'none'>();
  for (const one of taken) {
    const places = one.activity.activityKeys!.map((key) => keys.indexOf(key)).filter((place) => place >= 0);
    wanted.set(one.id, places[0] ?? 'none');
    for (const place of places.slice(1)) {
      left.push({
        left: 'second-activity-key',
        activity: one.activity.index,
        key: keys[place]!,
      });
    }
  }

  // Each round states the activities a build puts elsewhere; stating one can move another that takes its type's key, so
  // the rounds go on until none differs, at most once per activity since a stated activity stays where it is put.
  let out = document;
  for (let round = 0; round <= taken.length; round += 1) {

    const holders = activityKeyHolders(
      out,
      keys,
      byType,
    );
    const differs = new Set(taken
      .filter((one) => {
        const name = out.activities.find((activity) => activity.id === one.id)!.name;
        const place = holders.indexOf(name);
        return (place < 0 ? 'none' : place) !== wanted.get(one.id);
      })
      .map((one) => one.id));

    if (differs.size === 0) break;

    out = {
      ...out,
      activities: out.activities.map((activity) => (differs.has(activity.id!)
        ? { ...activity, activityKey: wanted.get(activity.id!)! }
        : activity)),
    };

  }

  return out;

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
 * **How a document of `model` carries a device's own keys**, `withDeviceKeys`: `asked` where the keys a build gives a
 * device can be asked of the document, `keys`, a model whose family carries maps, and a key is stated where the remote's
 * differs; `stated` where a key can be stated, `setKey`, and not asked, a model whose family's builder takes a device's
 * key and carries no maps, the Harmony 300's and 350's; `none` where neither, and then a code kept is laid back on its
 * key by its name alone, `TakeoverKey.command`.
 */
type DeviceKeysCarried = 'asked' | 'stated' | 'none';

function deviceKeysCarried(model: RecipeModel): DeviceKeysCarried {

  const { family } = chooseByModel(model);

  if (family.maps !== undefined) return 'asked';
  if (family.kind === 'compiled' && family.recipeKeys !== undefined) return 'stated';

  return 'none';

}

/**
 * The word of a key of the device's own map, device mode's, that sends the code at `code` of the device alone, a digit
 * key's by its digit, `DIGIT_KEY`; the first such key in the map's order, and undefined where none does. **Where the keys
 * a build gives cannot be asked of the document**, `byCommand`, the command a build lays on the key comes first,
 * `TakeoverKey.command`, and the key's word only where it has none, so the code goes back on the same key by its name:
 * the way a Harmony 300's or 350's device map comes back, a key the build lays no command on being stated,
 * `withDeviceKeys`. Elsewhere the key's word first, and the command where the key has no word.
 */
function ownWord(device: TakeoverDevice, code: number, byCommand: boolean): string | undefined {

  if (device.keys === 'not-read') return undefined;

  for (const key of device.keys) {
    const only = key.steps.length === 1 ? key.steps[0]! : undefined;
    if (only === undefined || 'pause' in only || only.device !== device.index || only.code !== code) continue;
    const word = byCommand ? key.command ?? key.key : key.key ?? key.command;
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
 * label of a screen entry that sends it; the digit it sends among those its favourite channels are sent through,
 * `TakeoverDevice.digits`, where no other code takes the digit's name by one of these, so a build finds a command for
 * each digit a channel holds; and `Code` and its place counted from 1 where it sits on none.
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
  byCommand: boolean,
): Map<number, string> {

  // The codes kept by their runs, each set of copies in the order of its first.
  const copies = new Map<string, number[]>();
  for (const code of keep) {
    const same = JSON.stringify(device.stored[code]!.kept);
    copies.set(same, [...(copies.get(same) ?? []), code]);
  }

  // The digit each code its favourite channels are sent through sends alone, `TakeoverDevice.digits`.
  const digits = new Map<number, string>();
  for (const [digit, steps] of (device.digits ?? []).entries()) {
    const only = steps.length === 1 ? steps[0]! : undefined;
    if (only === undefined || 'pause' in only || only.device !== device.index || only.code === undefined) continue;
    if (!digits.has(only.code)) digits.set(only.code, String(digit));
  }

  // Each set of copies with the name the first of these gives it, or none.
  const named = [...copies.values()].map((codes) => {

    const first = <T>(of: (code: number) => T | undefined): T | undefined => codes.map(of).find((one) => one !== undefined);
    // A key's word: one of an activity's map first, and where none sends the code, one of the device's own map, the
    // one map a Harmony 300's or 350's device has.
    const word = first((code) => words?.keys.get(code)) ?? first((code) => ownWord(device, code, byCommand));
    const label = first((code) => device.stored[code]!.label);
    const drawn = label !== undefined && word !== undefined && mayDraw(label, word) ? word : label;

    // A copy sent only to switch the device on beside one sent only to switch it off: the same code serves both.
    const roleOfCopies = new Set(codes.map((code) => roles.get(code)));
    const role = first((code) => roles.get(code));
    const toggle = (role === POWER_ON || role === POWER_OFF) && roleOfCopies.has(POWER_ON) && roleOfCopies.has(POWER_OFF);

    const name = (toggle ? POWER_TOGGLE : role) ?? drawn ?? word ?? first((code) => words?.entries.get(code));

    return { codes, name, digit: first((code) => digits.get(code)) };

  });

  // A digit names a code only where no other code is named so: a device whose digit keys send its digits' whole records
  // holds the copies its favourites send beside them, and the key's record is the digit's command.
  const names = new Set(named.flatMap((one) => (one.name === undefined ? [] : [one.name.toLowerCase()])));

  const out = new Map<number, string>();
  const used = new Set([...taken].map((one) => one.toLowerCase()));

  for (const { codes, name: found, digit } of named) {

    const byDigit = digit !== undefined && !names.has(digit) && !used.has(digit) ? digit : undefined;
    const name = found ?? byDigit ?? `Code ${codes[0]! + 1}`;

    let free = name;
    for (let count = 2; used.has(free.toLowerCase()); count += 1) free = `${name} ${count}`;
    used.add(free.toLowerCase());
    for (const code of codes) out.set(code, free);

  }

  return out;

}

/**
 * **A code kept given again under the command of each further key of the device's own map that sends it**, by command
 * name, on a model whose device keys a document can neither ask nor state, `none`. There the build lays on each key the
 * command the family's map names for it, `TakeoverKey.command`, so a code two keys send, which `keptNames` names once,
 * would be laid on one of them alone; under each further key's command too, the build lays it on both, the same code
 * from two records where the remote held one. A name the device has already, `taken`, is left as it is. Empty where
 * the model's device keys can be stated, since the further key is then stated sending the one command instead,
 * `withDeviceKeys`, as the Harmony 300's and 350's are.
 */
function sharedKeyCommands(
  carried: DeviceKeysCarried,
  device: TakeoverDevice,
  keptOf: ReadonlyMap<number, string>,
  taken: ReadonlySet<string>,
): Map<string, number> {

  const out = new Map<string, number>();
  if (device.keys === 'not-read' || carried !== 'none') return out;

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
 * source `CODE_FROM_A_CONFIGURATION`, never an archive's.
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
 * * **Its delays** in its definition are every one zero, and none after power on; what the configuration holds
 *   otherwise is stated over them, as for a device chosen, `statedTiming`.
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
  const switched = on.length === 0 && off.length === 0 ? { type: 'none' }
    : on.join('\n') === off.join('\n') ? { type: 'toggle', toggle: on }
      : { type: 'discrete', ...(on.length === 0 ? {} : { on }), ...(off.length === 0 ? {} : { off }) };

  const driven = keptInputs(device, names);
  const onReset = keptResets(device, driven);
  const power = onReset.length === 0 ? switched : { ...switched, onReset };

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
        timing: KEPT_TIMING,
        power,
        ...driven,
      },
      commands: [],
    },
    protocols: [],
  };

}

/**
 * The delays of a device kept on its own codes as its definition states them: every one zero, `keptDevice`, and none
 * after power on. What the configuration holds otherwise is stated over them, `statedTiming`.
 */
const KEPT_TIMING = {
  interKeyDelay: 0,
  interDeviceDelay: 0,
  holdInterDeviceDelay: 0,
  inputDelay: 0,
  connectedAppPowerOnDelay: 0,
  pressMinRepeats: 1,
  isInterKeyDelayOptimized: false,
} as const;

/** Milliseconds in a tenth of a second, the unit a configuration stores a delay in. */
const MS_PER_TENTH = 100;

/**
 * **A device's delays as the configuration holds them, where a build would give it others**, `TakeoverDevice.timing`
 * held against `driving`, the definition the document carries with what is stated over it so far, by the catalogue's
 * member names in milliseconds: each member the model's family writes, `timingBuilt`, that the configuration states and
 * the build would give otherwise, and that the family takes as it stands, `TimingRange`. Nothing where the two agree.
 *
 * * **The power on delay** a build gives is the definition's, or on a family that chooses one where it states none, the
 *   Harmony 600, 650 and 700's, the family's own, `CommonChoices.delays`.
 * * **The delay between devices and the delay between commands** are the definition's.
 * * **The input delay** a build sends an input's own codes at is the definition's where it is above 0, and the delay
 *   between commands otherwise, `inputPlan`; so it is stated only for a device the document moves between inputs, and
 *   not where the configuration's is below the delay between commands, which no build composes.
 *
 * **What cannot be stated is left to the build**: a delay the family keeps no place for, a value past its range, a
 * device the configuration waits none for after power on where a build would, and, once the whole document is made, a
 * member a build of it refuses, `timingHeldToBuild`. Not reported apart, since no list of what a takeover leaves names
 * a delay yet. A repeat count is not read: how many times a press sends a code is the code's own
 * record, compared as the code is.
 */
function statedTiming(device: TakeoverDevice, driving: DeviceDriving, model: RecipeModel): Partial<DeviceTiming> {

  const read = device.timing;
  if (read === undefined) return {};

  let family: AnyFamily;
  try {
    family = chooseByModel(model).family;
  } catch (error) {
    if (error instanceof NoFamilyError) return {};
    throw error;
  }

  // A value the family takes as it stands: a whole number of tenths inside its range.
  const takes = (member: keyof DeviceTiming, ms: number): boolean => {
    const range = timingBuilt(family, member);
    if (range === undefined || ms % MS_PER_TENTH !== 0) return false;
    const tenths = ms / MS_PER_TENTH;
    return tenths >= range.least && (range.most === undefined || tenths <= range.most);
  };

  const own = driving.timing;
  const chosenDefault = family.kind === 'compiled' ? family.choices.delays?.powerOn : undefined;
  const builds: Partial<DeviceTiming> = {
    ...(own.powerOnDelay !== undefined
      ? { powerOnDelay: own.powerOnDelay }
      : chosenDefault === undefined ? {} : { powerOnDelay: chosenDefault * MS_PER_TENTH }),
    interDeviceDelay: own.interDeviceDelay,
    interKeyDelay: own.interKeyDelay,
  };

  const out: { -readonly [K in keyof DeviceTiming]?: DeviceTiming[K] } = {};
  for (const member of ['powerOnDelay', 'interDeviceDelay', 'interKeyDelay'] as const) {
    const value = read[member];
    if (value !== undefined && value !== builds[member] && takes(member, value)) out[member] = value;
  }

  // The input delay against what the build sends an input's codes at, with the delay between commands as it now stands.
  const key = out.interKeyDelay ?? own.interKeyDelay;
  const sentAt = own.inputDelay > 0 ? own.inputDelay : key;
  const input = read.inputDelay;
  const states = input !== undefined && driving.inputs !== undefined && input !== sentAt
    && (input === key || input > key) && input > 0 && takes('inputDelay', input);
  if (states) out.inputDelay = input;

  return out;

}

/** The members of a device's timing a takeover leaves unstated first where a build refuses them, `timingHeldToBuild`. */
const UNSTATED_FIRST: readonly (keyof DeviceTiming)[] = [
  'interKeyDelay',
  'inputDelay',
  'powerOnDelay',
  'interDeviceDelay',
];

/**
 * **Each device's stated delays held to what a build of the document refuses**, `Family.buildRefusals`, the judgement
 * `recipe.check` lists a document by, so a takeover never states a delay the check then refuses. `statedTiming` states
 * each member on its own; a build judges them together and beside the rest of the document, a delay between commands
 * against the input delay the definition keeps, `inputDelayRefusal`, a delay against the device's power,
 * `TimingRange.withoutPower`, and a family's own rule against the activities using the device. Where a device's stated
 * delays add a refusal the document without them does not hold, its members are left unstated one at a time, the first
 * in `UNSTATED_FIRST` whose leaving out takes a refusal away, until none is added; a member left unstated is the
 * build's own, and the takeover census counts it as differing. Only a refusal the device owns is held to its delays,
 * since every rule of a delay is said of its device.
 */
function timingHeldToBuild(document: Recipe): Recipe {

  const { family, skin } = chooseByModel(document.model);
  if (family.kind !== 'compiled' || family.buildRefusals === undefined) return document;
  const judge = family.buildRefusals;

  // What the build refuses of a document, as `check` asks it: the activities that take no part taken out.
  const refusals = (one: Recipe): BuildRefusal[] => {

    const taking = {
      ...one,
      activities: one.activities.filter((activity) => leftOutBecause(activity) === undefined),
    };

    return [...judge(taking, skin, carriedCatalogue(one))];

  };

  // The messages of the refusals a device owns, by its name, notes left out.
  const owned = (all: readonly BuildRefusal[], name: string): Set<string> => new Set(all
    .filter((one) => one.severity === undefined && typeof one.owner === 'object' && 'device' in one.owner)
    .filter((one) => (one.owner as { device: string }).device === name)
    .map((one) => one.message));

  const first = refusals(document);
  let held = document;

  for (const device of document.devices) {

    if (device.timing === undefined || owned(first, device.name).size === 0) continue;

    // The document with the device's delays stated as given, none where none are.
    const timed = (timing: Partial<DeviceTiming> | undefined): Recipe => ({
      ...held,
      devices: held.devices.map((one) => {
        if (one.id !== device.id) return one;
        const { timing: _timing, ...rest } = one;
        return timing === undefined || Object.keys(timing).length === 0 ? rest : { ...rest, timing };
      }),
    });

    // What the document refuses of the device with none of its delays stated, which its delays are not the cause of.
    const before = owned(refusals(timed(undefined)), device.name);
    const added = (timing: Partial<DeviceTiming>): number => [...owned(refusals(timed(timing)), device.name)]
      .filter((one) => !before.has(one))
      .length;

    let timing: Partial<DeviceTiming> = { ...device.timing };
    let count = added(timing);
    while (count > 0) {

      let fewer: { rest: Partial<DeviceTiming>; count: number } | undefined;
      for (const member of UNSTATED_FIRST) {
        if (timing[member] === undefined) continue;
        const { [member]: _member, ...rest } = timing;
        const left = added(rest);
        if (left < count) {
          fewer = {
            rest,
            count: left,
          };
          break;
        }
      }

      // No one member takes a refusal away: every delay of the device is left to the build.
      if (fewer === undefined) {
        timing = {};
        break;
      }

      timing = fewer.rest;
      count = fewer.count;

    }

    // Each member left out put back to the build's own, through the toolkit as every other statement of the takeover.
    const unstated = Object.keys(device.timing).filter((member) => !Object.hasOwn(timing, member));
    if (unstated.length > 0) {
      const changes = Object.fromEntries(unstated.map((member) => [member, 'default' as const]));
      held = setDevice(held, device.id!, { timing: changes }).document;
    }

  }

  return held;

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
 * **What a device kept on its own codes puts back when it comes on**, `TakeoverDevice.resets`, as the catalogue's
 * `power.onReset` states it, `{ set, to }`, so a build writes it silently after the power on delay as Logitech's compiles
 * do: its input by the name `keptInputs` gives the input, and a state it keeps by the number of the value. Without it a
 * build leaves the remembered value where the device was before it went off, and a start that asks for that value
 * after switching it on sends nothing while the device has come on elsewhere. A variable `keptInputs` states nothing of
 * is left out, since a build composes no variable for it.
 */
function keptResets(device: TakeoverDevice, driven: { inputs?: object; states?: object }): object[] {

  const states = new Set(Object.keys(driven.states ?? {}));
  const input = driven.inputs === undefined ? undefined : device.variables[0]?.name;
  const out: object[] = [];

  for (const reset of device.resets ?? []) {
    if (reset.variable === input) out.push({ set: INPUT_WORD, to: `${INPUT_WORD} ${reset.value + 1}` });
    else if (states.has(reset.variable)) out.push({ set: reset.variable, to: valueName(reset.value) });
  }

  return out;

}

/**
 * **How the configuration switches a chosen device and moves it between its inputs, stated where the device chosen
 * states otherwise**: what a configuration says about how a person's devices are switched is the person's
 * setup, and it stands over the catalogue's defaults wherever the document can say it.
 *
 * * **Its power**, `TakeoverDevice.power`: none where the configuration switches it neither way, a toggle where the same
 *   codes switch it on and off, and discrete lists otherwise, a code that also puts it on an input left out where
 *   another remains, as a device kept on its own codes is stated, `keptDevice`. Held against the catalogue's type and the
 *   codes its steps send, `keycodeSends`, and stated only where they differ; each code by the command of the device that
 *   sends it, the catalogue's power command first, its own step taken where it names that command so a hold it states
 *   stays.
 * * **Its inputs and states**, `TakeoverDevice.variables`: stated as a device kept on its own codes states them,
 *   `keptInputs`, a state the moves set named by the value the device chosen declares at the same place, since a
 *   compile numbers a state's values in the catalogue's order. Held against the configuration as the input plan a build
 *   composes, `inputPlan`: stated only where the catalogue's alone moves it otherwise, and only where the plan with the
 *   statement moves it as the configuration does, every variable, value and move. **A state is stated whole where the
 *   device chosen lacks one the configuration moves through, or moves it otherwise**, its values by their numbers
 *   where the device chosen declares no state of its name with as many, and nothing where the catalogue's state moves
 *   it alike; the states alone where the catalogue's inputs move the device as the configuration does, `statedInputs`.
 *   Each input takes the catalogue's name of the input reached by the same steps, an input reached by stepping alone
 *   the catalogue's at its place where it lists as many, and is `Input` and its place counted from 1 otherwise.
 *   A configuration keeping no variable for the device states an empty list, so the build composes none either, the
 *   catalogue's ways of moving between inputs unread, `inputPlan`.
 *
 * What differs and cannot be stated is reported, `power-not-stated` and `inputs-not-stated`, and the document's device
 * is driven as the catalogue states; a model whose build does not take a person's power, `buildsStatedPower`, is one.
 * The inputs are held on a model whose build takes a person's, `buildsStatedInputs`, alone.
 */
function statedDriving(
  device: TakeoverDevice,
  chosen: CarriedDevice,
  catalogue: DeviceDriving,
  keptOf: ReadonlyMap<number, string>,
  model: RecipeModel,
  left: TakeoverLeft[],
): StatedDriving {

  let builds = { power: false, inputs: false };
  try {
    const { family } = chooseByModel(model);
    builds = { power: buildsStatedPower(family), inputs: buildsStatedInputs(family) };
  } catch (error) {
    if (!(error instanceof NoFamilyError)) throw error;
  }

  const commands = chosen.definition.commands;

  // The command a code is: the one it was kept as, or one of the device chosen that sends it, one of `prefer` first.
  const nameOf = (code: number, prefer: ReadonlySet<string>): string | undefined => {
    const kept = keptOf.get(code);
    if (kept !== undefined) return kept;
    const stored = device.stored[code];
    if (stored === undefined) return undefined;
    const names = commands.filter((one) => keycodeSends(one.keycode, stored)).map((one) => one.name);
    return names.find((one) => prefer.has(one)) ?? names[0];
  };
  // Whether the command a step names sends the code: kept as it, or a command of that name sends it.
  const sends = (command: string, code: number): boolean => {
    if (keptOf.get(code) === command) return true;
    const stored = device.stored[code];
    const folded = command.toLowerCase();
    return stored !== undefined && commands.some((one) => one.name.toLowerCase() === folded && keycodeSends(one.keycode, stored));
  };

  // The power.
  const inputCodes = new Set(device.inputs.flat());
  const ownOf = (codes: readonly number[]): number[] => {
    const own = codes.filter((code) => !inputCodes.has(code));
    return own.length > 0 ? own : [...codes];
  };
  const on = ownOf(device.power.on);
  const off = ownOf(device.power.off);
  const type: DevicePower['type'] = on.length === 0 && off.length === 0 ? 'none'
    : JSON.stringify([...on].sort()) === JSON.stringify([...off].sort()) ? 'toggle' : 'discrete';
  const catalogueType = catalogue.power?.type ?? 'none';
  // A list of steps sends exactly the codes: each code by one of its commands, each command one of the codes.
  const sendsExactly = (steps: readonly DriveStep[] | undefined, codes: readonly number[]): boolean => {
    const named = (steps ?? []).flatMap((step) => (step.kind === 'send' || step.kind === 'hold' ? [step.command] : []));
    return codes.every((code) => named.some((command) => sends(command, code)))
      && named.every((command) => codes.some((code) => sends(command, code)));
  };
  const samePower = type === catalogueType && (type === 'none'
    || (type === 'toggle' ? sendsExactly(catalogue.power?.toggle, on)
      : sendsExactly(catalogue.power?.on, on) && sendsExactly(catalogue.power?.off, off)));

  let power: RecipeDevicePower | undefined;
  if (!samePower) {
    const preferred = new Set([
      ...(catalogue.power?.on ?? []),
      ...(catalogue.power?.off ?? []),
      ...(catalogue.power?.toggle ?? []),
    ].flatMap((step) => (step.kind === 'send' || step.kind === 'hold' ? [step.command] : [])));
    // Each code as a step, the catalogue's own step where it names the same command, so a hold it states stays.
    const stepsOf = (codes: readonly number[], theirs: readonly DriveStep[] | undefined): DriveStep[] | undefined => {
      const out: DriveStep[] = [];
      for (const code of codes) {
        const name = nameOf(code, preferred);
        if (name === undefined) return undefined;
        out.push(theirs?.find((step) => (step.kind === 'send' || step.kind === 'hold') && step.command === name)
          ?? { kind: 'send', command: name });
      }
      return out;
    };
    const toggle = type === 'toggle' ? stepsOf(on, catalogue.power?.toggle ?? catalogue.power?.on) : undefined;
    const onSteps = type === 'discrete' ? stepsOf(on, catalogue.power?.on ?? catalogue.power?.toggle) : undefined;
    const offSteps = type === 'discrete' ? stepsOf(off, catalogue.power?.off ?? catalogue.power?.toggle) : undefined;
    const statable = type === 'none' || (type === 'toggle' ? toggle !== undefined : onSteps !== undefined && offSteps !== undefined);
    if (builds.power && statable) {
      power = type === 'none' ? { type }
        : type === 'toggle' ? { type, toggle: toggle! }
          : { type, on: onSteps!, off: offSteps! };
    } else {
      left.push({ left: 'power-not-stated', device: device.index });
    }
  }

  // The inputs, as the configuration's variables move them, or none where it keeps none, on a model whose build takes a
  // person's: the plan they are held against is how that build moves a device, `inputPlan`, and another model's build
  // moves one its own way, the Harmony 300 and 350's an input that exists for an activity's devices alone.
  if (!builds.inputs) return power === undefined ? {} : { power };
  const powered: DeviceDriving = power === undefined ? catalogue : drivingStated(catalogue, { power });
  // The moves held and stated without the wait for a connected app, which no document states and is said apart.
  const read = withoutAppWait(device.variables);
  const moved = read === undefined ? undefined : statedInputs(
    { ...device, variables: read.variables },
    chosen,
    powered,
    nameOf,
    sends,
  );
  if (read === undefined || moved === undefined) {
    left.push({ left: 'inputs-not-stated', device: device.index });
    return power === undefined ? {} : { power };
  }
  if (read.waitLeftOut) left.push({ left: 'input-wait-not-stated', device: device.index });
  if (moved === 'same') return power === undefined ? {} : { power };

  return { ...(power === undefined ? {} : { power }), ...moved };

}

/**
 * **A device's moves between its inputs with the wait for its connected app taken out**, `TakeoverDevice.variables`:
 * the wait Logitech's compile puts before an input its service marks as an app, such as a television's Netflix, while
 * the device's own timer says the app is still starting after the device was switched on. The compile writes it as a
 * list the input's move calls first, which waits only while the mark the timer sets is not yet set, and then sets the
 * mark; the reading passes over the test and gives plain waits, a write of the mark and a wait of a tenth, ahead of
 * what reaches the input. **Measured in configurations**: over the 175 distinct containers the lab holds, 29 devices keep
 * a variable of their own that no move moves, `OnlinePower` on every one, and on each exactly one move of the input
 * sets it, after waits of 302 or 452 tenths and before a wait of one, `reference/config-format/state.md`, "Base slot 12:
 * the timer table".
 *
 * Neither the catalogue's record nor a document states the wait, and a composed input has none, `compose/inputs.ts`; read
 * as plain waits it would wait every time. So each move setting such a mark keeps what follows the mark and its wait,
 * the input's own steps, and the mark is left out. Undefined where a move sets a mark after anything but waits, or a
 * state's move sets one, which is no shape measured; `waitLeftOut` where a wait was taken out. A state no move moves and
 * no move sets is kept, for `statedInputs` to judge.
 */
function withoutAppWait(variables: readonly TakeoverVariable[]):
    { readonly variables: readonly TakeoverVariable[]; readonly waitLeftOut: boolean } | undefined {

  const [input, ...states] = variables;
  // Whether a move of any variable writes the one named.
  const setting = (name: string) => variables.some((variable) => variable.moves
    .some((move) => move.steps.some((step) => 'variable' in step && step.variable === name)));
  const marks = new Set(states
    .filter((one) => one.moves.length === 0 && setting(one.name))
    .map((one) => one.name));
  if (input === undefined || marks.size === 0) return { variables, waitLeftOut: false };

  const isMark = (step: TakeoverVariable['moves'][number]['steps'][number]) => 'variable' in step && marks.has(step.variable);
  const out: TakeoverVariable[] = [];

  for (const variable of variables) {

    if (marks.has(variable.name)) continue;

    const moves = [];
    for (const move of variable.moves) {
      const at = move.steps.findIndex(isMark);
      if (at < 0) {
        moves.push(move);
        continue;
      }
      // The wait, then the mark, then a wait of a tenth, all inside the app's list; what follows is the input's own.
      const after = move.steps.slice(at + 1);
      const waitsFirst = move.steps.slice(0, at).every((step) => 'pause' in step);
      if (variable !== input || !waitsFirst || after.some(isMark)) return undefined;
      const tenth = after[0] !== undefined && 'pause' in after[0] && after[0].pause === 1;
      moves.push({ ...move, steps: tenth ? after.slice(1) : after });
    }

    out.push({ ...variable, moves });

  }

  return { variables: out, waitLeftOut: true };

}

/** What `statedInputs` states of how a device moves between its inputs: its inputs, its states, or both. */
type StatedMoves = Pick<StatedDriving, 'inputs' | 'states'>;

/** A state as `keptInputs` states it, in the archive's record form, its values named by their numbers. */
interface KeptState {
  readonly values: readonly {
    readonly name: string;
    readonly select?: readonly { readonly setType: number; readonly commands: readonly unknown[] }[];
  }[];
  readonly next?: readonly unknown[];
}

/**
 * The inputs and states `statedDriving` states for a chosen device: `same` where the catalogue's input plan moves it as
 * the configuration does, the statement where the plan with it does, and undefined where neither does or it cannot be
 * stated.
 *
 * **A state is stated where the catalogue's lacks one the configuration moves through, or moves it otherwise**:
 * whole, as the configuration moves it, `keptInputs`, so the rebuild sends where Logitech's compile
 * sends, a value set where it changes only where theirs is. Its values are named by the catalogue's state of that name
 * where it declares as many, since a compile numbers a state's values in the catalogue's order, and by their numbers
 * otherwise, as the configuration names none. A state the catalogue's plan moves as the configuration does is not stated. The states
 * alone are tried first, where the catalogue's inputs move the device as the configuration does, and then the inputs
 * with them.
 */
function statedInputs(
  device: TakeoverDevice,
  chosen: CarriedDevice,
  driving: DeviceDriving,
  nameOf: (code: number, prefer: ReadonlySet<string>) => string | undefined,
  sends: (command: string, code: number) => boolean,
): StatedMoves | 'same' | undefined {

  const planOf = (one: DeviceDriving): PlannedVariable[] | undefined => {
    try {
      const plan = inputPlan(one);
      return [...(plan.input === undefined ? [] : [plan.input]), ...plan.states];
    } catch (error) {
      if (error instanceof ComposeError) return undefined;
      throw error;
    }
  };

  const catalogue = planOf(driving);
  if (catalogue !== undefined && movesAsConfigured(catalogue, device.variables, sends)) return 'same';

  // **A configuration keeping no variable for the device has no input to choose**, whatever the catalogue lists: the
  // empty list, under which the catalogue's ways of moving between inputs are not read, `inputPlan`.
  if (device.variables.length === 0) {
    const none: Partial<DeviceInputs> = { list: [] };
    const planned = planOf(drivingStated(driving, { inputs: none }));

    return planned !== undefined && planned.length === 0 ? { inputs: none } : undefined;
  }

  // Each code a move sends by its command, the catalogue's input and state commands first.
  const preferred = new Set<string>();
  const add = (steps: readonly DriveStep[] | undefined) => {
    for (const step of steps ?? []) if (step.kind === 'send' || step.kind === 'hold') preferred.add(step.command);
  };
  for (const one of driving.inputs?.list ?? []) add(one.commands);
  add(driving.inputs?.next);
  const names = new Map<number, string>();
  for (const variable of device.variables) {
    for (const move of variable.moves) {
      for (const step of move.steps) {
        if (!('code' in step)) continue;
        const name = nameOf(step.code, preferred);
        if (name === undefined) return undefined;
        names.set(step.code, name);
      }
    }
  }

  const raw = keptInputs(device, names) as {
    inputs?: { list: { name: string; commands?: unknown[] }[]; next?: unknown[] };
    states?: Readonly<Record<string, KeptState>>;
  };
  if (raw.inputs === undefined) return undefined;
  const kept = raw.inputs;

  const states = driving.states ?? new Map<string, DeviceState>();
  const [inputVariable, ...counted] = device.variables;
  // Whether the catalogue's state of a variable's name declares as many values, so its names name the variable's. A
  // name the catalogue has no state of, or the configuration no variable of, declares nothing.
  const declares = (name: string): boolean => {
    const declared = states.get(name)?.values.length;
    return declared !== undefined && declared === counted.find((one) => one.name === name)?.values;
  };
  // The states the catalogue lacks: none of the name, or one of another count of values.
  const lacking = new Set(counted.filter((one) => !declares(one.name)).map((one) => one.name));
  // **A state the catalogue lacks and the configuration never moves is not stated**, since nothing moves through it: it
  // sends nothing and is a mark. The one measured, which Logitech's compile sets beside the wait for a television's
  // connected app, is taken out with that wait before the moves come here, `withoutAppWait`, since the wait is
  // conditional where the reading gives plain pauses, and stating them would wait every time.
  if (counted.some((one) => lacking.has(one.name) && one.moves.length === 0)) return undefined;
  const listed = driving.inputs?.list ?? [];
  const values = kept.list.length;

  /**
   * The statement with the states of `stating` stated whole, and the inputs where `withInputs`; undefined where it
   * cannot be stated: a state is set by a number no name of it is given for, or `keptInputs` could not state one.
   */
  const statementOf = (stating: ReadonlySet<string>, withInputs: boolean): StatedMoves | undefined => {

    // A state a move sets, named by the value its document's state declares at the same place: the catalogue's names
    // where it declares as many, and the number otherwise, which only a state stated here has.
    const valueOf = (step: unknown): unknown => {
      if (typeof step !== 'object' || step === null || !('set' in step)) return step;
      const { set, to } = step as { set: string; to: string };
      if (declares(set)) {
        // A number past the values declared names nothing, so the move cannot be stated.
        const named = states.get(set)?.values[Number(to)]?.name;
        return named === undefined ? undefined : { set, to: named };
      }
      return stating.has(set) ? step : undefined;
    };
    const steps = (list: readonly unknown[] | undefined): unknown[] | undefined => {
      if (list === undefined) return undefined;
      const out = list.map(valueOf);
      return out.some((one) => one === undefined) ? undefined : out;
    };

    // Each state stated, in the record's form, its values named as `valueOf` names them.
    const rawStates: Record<string, object> = {};
    for (const name of stating) {
      const state = raw.states?.[name];
      if (state === undefined) return undefined;
      const valueNames = declares(name) ? states.get(name)!.values.map((one) => one.name) : state.values.map((one) => one.name);
      const ways = state.values.map((value) => value.select?.map((way) => ({ ...way, commands: steps(way.commands) })));
      if (ways.some((select) => select?.some((way) => way.commands === undefined))) return undefined;
      const next = steps(state.next);
      if (state.next !== undefined && next === undefined) return undefined;
      rawStates[name] = {
        values: state.values.map((_, at) => ({ name: valueNames[at]!, ...(ways[at] === undefined ? {} : { select: ways[at] }) })),
        ...(next === undefined ? {} : { next }),
      };
    }

    const list = kept.list.map((one) => {
      const commands = steps(one.commands);
      return {
        name: one.name,
        ...(commands === undefined ? {} : { commands }),
      };
    });
    if (withInputs && kept.list.some((one, at) => one.commands !== undefined && list[at]!.commands === undefined)) return undefined;
    const next = steps(kept.next);
    if (withInputs && kept.next !== undefined && next === undefined) return undefined;

    // The statement in the document's form, read as the catalogue's record is.
    let parsed: DeviceDriving;
    try {
      parsed = deviceDriving({
        ...chosen.definition.record,
        inputs: { type: 0, list, ...(next === undefined ? {} : { next }) },
        states: rawStates,
      });
    } catch (error) {
      if (error instanceof ArchiveError) return undefined;
      throw error;
    }
    const stated = parsed.inputs;
    if (stated === undefined) return undefined;
    const statedStates = stating.size === 0 ? undefined : Object.fromEntries(parsed.states ?? new Map<string, DeviceState>());
    if (!withInputs) return statedStates === undefined ? undefined : { states: statedStates };

    // Each input by the catalogue's name of the one input reached by the same steps, since a compile numbers the inputs
    // in an order of its own, `InputOrder`, which the catalogue does not keep; an input reached by stepping alone, which
    // has no steps of its own to tell it by, by the catalogue's name at its place, where the catalogue lists as many and
    // no other input took that name, since stepping goes in the catalogue's order; and as `keptInputs` names it otherwise,
    // so a name never says an input is one it is not.
    const spelt = (one: readonly DriveStep[] | undefined) => JSON.stringify(one ?? []).toLowerCase();
    const own = stated.list ?? [];
    const byStepsName = own.map((one) => {
      const found = listed.filter((theirs) => spelt(theirs.commands) === spelt(one.commands));
      return found.length === 1 ? found[0]!.name : undefined;
    });
    const taken = new Set(byStepsName.filter((one) => one !== undefined));
    const named = own.map((one, at) => {
      const stepped = (one.commands ?? []).length === 0 && stated.next !== undefined;
      const placed = stepped && listed.length === values ? listed[at]!.name : undefined;
      return { ...one, name: byStepsName[at] ?? (placed !== undefined && !taken.has(placed) ? placed : kept.list[at]!.name) };
    });
    const unique = new Set(named.map((one) => one.name)).size === named.length;

    return {
      inputs: {
        list: unique ? named : own,
        // Inputs that do not step over a catalogue entry that does are stated with an empty `next`, which stands over
        // the entry's, `inputsOver`: each input is reached by its own steps, and a list beside stepping no compile shows.
        ...(stated.next !== undefined ? { next: stated.next } : {}),
        ...(stated.next === undefined && (driving.inputs?.next ?? []).length > 0 ? { next: [] } : {}),
      },
      ...(statedStates === undefined ? {} : { states: statedStates }),
    };

  };

  /** The statement where its plan moves the device as the configuration does, else undefined. */
  const holds = (statement: StatedMoves | undefined): StatedMoves | undefined => {
    if (statement === undefined) return undefined;

    const planned = planOf(drivingStated(driving, statement));

    return planned !== undefined && movesAsConfigured(planned, device.variables, sends) ? statement : undefined;
  };
  // The variables a plan moves otherwise than the configuration, by name.
  const differing = (plan: readonly PlannedVariable[]): Set<string> => new Set(counted
    .filter((variable) => !variableMovesAsConfigured(plan.find((one) => one.property === variable.name), variable, sends))
    .map((variable) => variable.name));

  // The states alone, where the catalogue's inputs move the device as the configuration does and only states differ.
  if (catalogue !== undefined && inputVariable !== undefined && lacking.size === 0
    && variableMovesAsConfigured(catalogue.find((one) => one.property === inputVariable.name), inputVariable, sends)) {
    const alone = holds(statementOf(differing(catalogue), false));
    if (alone !== undefined) return alone;
  }

  // The inputs, with the states the catalogue lacks; and where the plan then moves a state otherwise, that one too.
  const first = statementOf(lacking, true);
  const held = holds(first);
  if (held !== undefined || first === undefined) return held;
  const planned = planOf(drivingStated(driving, first));
  if (planned === undefined) return undefined;
  const more = new Set([...lacking, ...differing(planned)]);

  return more.size === lacking.size ? undefined : holds(statementOf(more, true));

}

/**
 * Whether an input plan moves a device as the configuration does, `TakeoverDevice.variables`: the same variables by
 * name, each moved as `variableMovesAsConfigured` holds it.
 */
function movesAsConfigured(
  plan: readonly PlannedVariable[],
  variables: readonly TakeoverVariable[],
  sends: (command: string, code: number) => boolean,
): boolean {

  if (plan.length !== variables.length) return false;

  return variables.every((variable) => variableMovesAsConfigured(
    plan.find((one) => one.property === variable.name),
    variable,
    sends,
  ));

}

/**
 * Whether one planned variable moves as the configuration moves its variable of that name: as many values, and the same
 * moves, each from the same value to the same one with the same steps, a send by a command that sends the code, `sends`,
 * a wait as long and a state set to the same value. A move that runs nothing is the same as none.
 */
function variableMovesAsConfigured(
  planned: PlannedVariable | undefined,
  variable: TakeoverVariable,
  sends: (command: string, code: number) => boolean,
): boolean {

  if (planned === undefined || planned.values.length !== variable.values) return false;

  const fromOf = (from: number): number | 'any' | 'changed' => (from === FROM_ANY ? 'any' : from === FROM_CHANGED ? 'changed' : from);
  const moves = variable.moves.filter((move) => move.steps.length > 0);
  const transitions = planned.transitions.filter((one) => one.steps.length > 0);
  if (moves.length !== transitions.length) return false;

  return moves.every((move) => transitions.some((one) => fromOf(one.from) === move.from && one.to === move.to
    && one.steps.length === move.steps.length
    && one.steps.every((step, at) => {
      const theirs = move.steps[at]!;
      if (step.kind === 'send') return 'code' in theirs && sends(step.command, theirs.code);
      if (step.kind === 'wait') return 'pause' in theirs && theirs.pause === step.tenths;
      return 'variable' in theirs && theirs.variable === step.state && theirs.value === step.value;
    })));

}

/**
 * **The extra steps of an activity's start and end, stated in the document**: each read off the remote,
 * `TakeoverActivity.start` and `end`, made the document's as a sequence's steps are, `statedSteps`, each code the
 * first command of its chosen device that spells it and each pause as it is, and stated whole, `setActivity`.
 *
 * **Steps that cannot be stated are left out whole**, `steps-left-out`, never in part: a start missing one of its codes
 * or pauses would run the rest at other moments than the remote did. A code not read or of no command of the device
 * chosen is such a step; a code to a device that was left out is said once already, with the device. Steps not read, on a remote whose family does not say where its compiles keep them, are
 * not looked at and the document states none.
 *
 * **A step running one of the activity's sequences is stated as running a sequence**, read as a run of the steps it
 * runs, `TakeoverActivityStep`: the activity's sequence of the same steps where its keys or its screen run one, named
 * as they name it, the label an entry draws among them; and otherwise a sequence added under a name of the takeover's
 * own, `Sequence`, which it says it made up, `sequence-name-made-up`, since no configuration names a sequence a step
 * runs. A build of what is stated sends the same codes and waits as long.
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

    const flat = read.flatMap((step) => ('runs' in step ? step.runs : [step]));
    const stated = statedSteps(flat, chosenOf);

    // Steps sending to a device that was left out are said once already, with the device.
    if (stated === 'device-left-out') continue;

    if (stated === undefined) {
      leftOut();
      continue;
    }

    // Each run of a sequence the activity's sequence of its steps, on a copy of the document that is kept only once the
    // steps are stated, so steps left out add no sequence.
    let work = out;
    const steps: ActivityStep[] = [];
    const madeUp: string[] = [];
    let at = 0;

    try {

      for (const step of read) {

        if (!('runs' in step)) {
          steps.push(stated[at]!);
          at += 1;
          continue;
        }

        const run = stated.slice(at, at + step.runs.length);
        at += step.runs.length;

        const held = new Set(sequences(work).map((one) => one.id));
        const found = sequenceOfSteps(work, id, MADE_UP_SEQUENCE, run);

        if (!held.has(found.sequence)) {
          madeUp.push(sequences(found.document).find((one) => one.id === found.sequence)!.name);
        }

        work = found.document;
        steps.push({ sequence: found.sequence });

      }

      work = setActivity(work, id, { [when]: steps }).document;

    } catch (error) {
      if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
      leftOut();
      continue;
    }

    out = work;
    for (const sequence of madeUp) left.push({ left: 'sequence-name-made-up', activity: activity.index, sequence });

  }

  return out;

}

/** The name a takeover gives a sequence a step runs where nothing names it, `sequence-name-made-up`. */
const MADE_UP_SEQUENCE = 'Sequence';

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
 * build has none compared, `keys-not-compared`, and so does a Harmony 300's or 350's document its build still refuses,
 * whose keys are read off a build.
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
    // A Harmony 300's or 350's keys are read off a build, and the document being assembled may not build yet, its
    // devices on no device key or a delay its build refuses: nothing to compare against, as for a model not built.
    if (!(error instanceof NotBuiltError) && !(error instanceof BuildStopsAnswer)) throw error;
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
 * **`document` with every owner that states no key given its whole map**, `resetKeys`: an owner added while its map
 * could not be worked out, a document of a Harmony 300 or 350 that did not build yet. Where it still cannot be worked
 * out, the owner is left as it is, and the keys stated over it are all it has.
 */
function withMapsWorkedOut(document: Recipe): Recipe {

  const owners = [
    ...document.devices.filter((one) => one.keys === undefined).map((one) => ({ device: one.id! })),
    ...document.activities.filter((one) => one.keys === undefined).map((one) => ({ activity: one.id! })),
  ];
  let out = document;

  for (const owner of owners) {
    try {
      out = resetKeys(out, owner).document;
    } catch (error) {
      if (!(error instanceof RecipeError) && !(error instanceof ArchiveError) && !(error instanceof NotBuiltError)) throw error;
    }
  }

  return out;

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

/** What a key of the remote's map comes to in the document: nothing to state, left out and reported, or a command stated on a key. */
type DeviceKeyVerdict =
  | 'nothing-to-state'
  | 'left-out'
  | { readonly key: string; readonly command: string };

/** What the walk over a device's own map is given, `withEachDeviceKey`. */
interface DeviceKeyWalk {
  readonly document: Recipe;
  readonly device: TakeoverDevice;
  /** The device's keys as read, which the caller has already told from a map not read. */
  readonly keys: readonly TakeoverKey[];
  readonly id: DeviceId;
  readonly chosenOf: ReadonlyMap<number, Chosen>;
  /** Where a key left out is reported, `device-key-left-out`. */
  readonly left: TakeoverLeft[];
  /**
   * Whether a build gives the key the same already, and what to state where it does not: asked only for a key running
   * one code of a device the document holds, `target`, that has a name for it there, `names`.
   */
  readonly judge: (key: TakeoverKey, target: Chosen, names: readonly string[]) => DeviceKeyVerdict;
}

/**
 * **Each key of a device's own map, walked once for both ways a device's keys are stated**, `withDeviceKeys` and
 * `withDeviceKeysStated`. What the two share is here: a key of a device's map runs one code, so a key the remote has
 * run several is left out; a key sending to a device that was itself left out is passed over, said once already with
 * that device; the names the document's device has for the code, `namesOfStep`, a key with none being left out; and
 * the statement, `setKey`, a refusal of which leaves the key out too. What they differ in is whether a build gives the
 * key the same already, which is the caller's to say, `judge`.
 */
function withEachDeviceKey(walk: DeviceKeyWalk): Recipe {

  const {
    device,
    keys,
    id,
    chosenOf,
    left,
    judge,
  } = walk;

  let out = walk.document;

  for (const key of keys) {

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

    const names = target === undefined || only === undefined || 'pause' in only ? [] : namesOfStep(target, only);

    if (target === undefined || names.length === 0) {
      leftOut();
      continue;
    }

    const verdict = judge(key, target, names);

    if (verdict === 'nothing-to-state') continue;

    if (verdict === 'left-out') {
      leftOut();
      continue;
    }

    try {
      out = setKey(out, { owner: { device: id }, key: verdict.key }, { device: target.id, command: verdict.command }).document;
    } catch (error) {
      if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
      leftOut();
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
    // As for an activity's keys above: a document whose build stops gives nothing to compare against yet.
    if (!(error instanceof NotBuiltError) && !(error instanceof BuildStopsAnswer)) throw error;
    return notCompared();
  }

  // A key the model's device map has no place for, or one it does not build a choice on, is left out; a key the build
  // gives this command already states nothing; any other states the first name the document's device has for the code.
  const out = withEachDeviceKey({
    document,
    device,
    keys: device.keys,
    id,
    chosenOf,
    left,
    judge: (key, target, names) => {
      const answer = key.key === undefined ? undefined : answers.get(key.key);

      if (answer === undefined || answer.why !== undefined) return 'left-out';

      const built = answer.presses.find((one) => one.press === 'short')?.action;
      const same = built !== undefined
        && 'device' in built
        && built.device === target.id
        && names.includes(built.command);

      return same ? 'nothing-to-state' : { key: answer.key, command: names[0]! };
    },
  });

  const sending = new Set(device.keys.flatMap((key) => (key.key === undefined ? [] : [key.key])));

  return withNothingWhereUnbound(out, { device: id }, answers.values(), sending);

}

/**
 * **A device's own map in device mode, stated where the keys a build gives cannot be asked of the document**, `stated`,
 * a Harmony 300's or 350's: each key of the remote's map is held against the command the family's build lays on it by
 * name, the first of the key's in the family's table the device has, `deviceModeLayout`, or the one the takeover names,
 * `TakeoverKey.command`, which is what a code kept off it is named, `ownWord`; so a key sending that command of its own
 * device states nothing. A key is stated, `setKey`, where the build would not give it the same:
 *
 * * **a command of another device**, a television's volume keys sending the receiver's: the build lays only a device's
 *   own commands by name, and routes the volume by the devices' types, which a device kept on its own codes has none of;
 * * **a command of its own on a key the build lays no command on by name**, a television's fifth favourite key, which
 *   a build fills for a television's type alone; but the power key sending the device's own toggle, which the build's
 *   power key sends;
 * * **another command of its own than the one the build lays there by name**, the catalogue device chosen spelling the
 *   remote's code under another name, its `MenuSelect` on the OK key.
 *
 * **And a key the remote's map leaves unbound that a build may bind**, `Family.deviceModeScans` for the device's
 * commands, is stated as doing nothing on a device a catalogue device was chosen for, whose commands a build lays by
 * name though the remote never bound them, and, among the keys a build lays its own commands on by name, on a device
 * kept on its own codes whose digits are named from the number sender its favourite channels go through,
 * `TakeoverDevice.digits`, which its map need not bind. Another device kept on its own codes has no command the
 * remote's map did not send, so nothing is stated for it.
 *
 * A key of a device's map runs one code: a key the remote has run several codes is left out and reported,
 * `device-key-left-out`, as is one with no word on the configuration's printing and one the model's builder refuses. A
 * favourite key holding a channel is no key of these but the channel, `withFavourites`.
 */
function withDeviceKeysStated(
  document: Recipe,
  device: TakeoverDevice,
  id: DeviceId,
  chosenOf: ReadonlyMap<number, Chosen>,
  left: TakeoverLeft[],
): Recipe {

  if (device.keys === 'not-read') {
    left.push({ left: 'device-keys-not-compared', device: device.index });
    return document;
  }

  const own = chosenOf.get(device.index)!;
  const toggles = toggleCommands(own.driving);
  const { family, skin } = chooseByModel(document.model);
  const commands = own.chosen.definition.commands.map((one) => one.name);
  // The command the build lays on each key of the family's table by name, the first of the key's the device has, as the
  // composers lay it, `deviceModeLayout`; a key outside the table keeps the one the takeover named.
  const table = family.kind === 'compiled' ? deviceModeLayout(commands, family.deviceModeKeys).keys : new Map<number, string>();

  // A key sending the command the build lays on it by name, or the device's own toggle on its power key, states
  // nothing; a key with no word on the printing is left out; any other states the laid command where the code has that
  // name, and otherwise the first name the document's device has for the code.
  let out = withEachDeviceKey({
    document,
    device,
    keys: device.keys,
    id,
    chosenOf,
    left,
    judge: (key, target, names) => {
      const self = target.id === id;
      const command = key.command === undefined ? undefined : table.get(key.scan) ?? key.command;
      const laid = command !== undefined && names.includes(command);
      const power = key.command === undefined && names.some((name) => toggles.has(name));

      if (self && (laid || power)) return 'nothing-to-state';
      if (key.key === undefined) return 'left-out';

      return { key: key.key, command: laid ? command : names[0]! };
    },
  });

  // The keys the remote leaves doing nothing that a build may bind, on a device of the catalogue or one kept with its
  // digits named from its favourites' number sender, by the word each has on the printing. A device given back as one
  // made of learned commands is kept on its own codes too, `keptAsLearned`, its commands the document's.
  const kept = own.chosen.source === CODE_FROM_A_CONFIGURATION || own.chosen.source === CODE_LEARNED;
  if ((kept && device.digits === undefined) || family.kind !== 'compiled') return out;

  // A favourite key holding a channel is bound, to the channel, which the document states apart, `withFavourites`. A
  // device kept on its own codes holds its commands in the document rather than in a definition.
  const bound = new Set([...device.keys, ...(device.favourites ?? [])].map((key) => key.scan));
  const named = family.recipeKeys;
  // On a kept device only the keys its own commands are laid on by name, since the keys a build routes from another
  // device are stated above as the remote binds them.
  const held = Object.keys(out.devices.find((one) => one.id === id)?.commands ?? {});
  const bindable = kept
    ? [...deviceModeLayout(held, family.deviceModeKeys).keys.keys()]
    : family.deviceModeScans?.(skin, commands) ?? [];
  const unbound = bindable.filter((scan) => !bound.has(scan));

  for (const scan of unbound) {
    const word = named?.keys.find((one) => named.scanOf(one, skin) === scan);
    if (word === undefined) continue;
    try {
      out = setKey(out, { owner: { device: id }, key: word }, { nothing: true }).document;
    } catch (error) {
      if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
    }
  }

  return out;

}

/**
 * **A device's favourite channels, stated in the document**, `setFavourites`: those the remote's family reads off the
 * device's own map, `TakeoverDevice.favourites`, each channel as the text it was read as, `07` with its zero, in the
 * order of the favourite keys, which is the order a build lays them on again. Whatever its device was chosen as: a
 * favourite sends the device's digits, and a build composes them from the device the document holds, so whether that
 * device has every digit is the check's to list, as for a document written by hand.
 *
 * Left out whole and reported, `favourites-left-out`, where they cannot be stated where they are: a favourite key
 * before the last one holding a channel holds none, since a document states the channels in order and a build lays the
 * first on the first key; or the toolkit refuses them, more than the model holds or a model whose build writes none.
 */
function withFavourites(document: Recipe, device: TakeoverDevice, id: DeviceId, left: TakeoverLeft[]): Recipe {

  const held = device.favourites ?? [];
  if (held.length === 0) return document;

  if (held.some((one, k) => one.place !== k)) {
    left.push({ left: 'favourites-left-out', device: device.index });
    return document;
  }

  try {
    return setFavourites(document, id, held.map((one) => ({ channel: one.channel }))).document;
  } catch (error) {
    if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
    left.push({ left: 'favourites-left-out', device: device.index });
    return document;
  }

}

/** The commands a device's power toggle sends, where it is switched by a toggle: what the build's power key sends. */
function toggleCommands(driving: DeviceDriving): ReadonlySet<string> {

  if (driving.power?.type !== 'toggle') return new Set();

  return new Set((driving.power.toggle ?? []).flatMap((step) => (step.kind === 'send' ? [step.command] : [])));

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

    // A model with no screen at all, a Harmony 300 or 350 taking over another remote's devices, answers that it has
    // no such place: the screen read off the remote cannot be carried, which is what left out says.
    if (error instanceof ChangeRefused && error.reason === 'not-on-this-model') {
      left.push({ left: 'device-screen-left-out', device: device.index });
      return document;
    }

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

/** The name a page of favourites is given where the remote draws no word on what opens it, the Harmony One's. */
const FAVOURITES_NAME = 'Favorites';

/**
 * **An activity's favourite channels, made a subscreen of the activity**, `TakeoverActivity.favourites`: the Harmony One
 * and the Harmony 600, 650, 665 and 700 take no favourites in a document, `unwrittenFavourites`, and a person puts channels
 * on a page of their own instead, which looks and works as Logitech's page does, `reference/how-a-harmony-works.md`, "A
 * favourite channel is a screen button". So each favourite becomes an entry of a subscreen tuning its channel through its
 * device, `RecipeChannelEntry`, under the label it drew, and nothing the person had is lost.
 *
 * * **Named in the remote's own words**: the word drawn on what opened the page, "Favorites" on a Harmony One and
 *   "Favorite Channels" on a Harmony 650, `FAVOURITES_NAME` where none was read.
 * * **Opened by the first entry of the activity's screen**, where a Harmony 650 compile has it; a Harmony One opened it
 *   from the key left below the screen, which a subscreen does not take. The activity's screen is stated whole for it,
 *   as a build gives it where it states none, since a subscreen is opened from a screen the document states.
 * * **Each favourite held to the device chosen**: its channel is the one the remote tuned, and the commands the device
 *   tunes it with, `channelCommands`, are held against the codes the remote sent, in order. A favourite whose commands
 *   the device does not have, or whose channel the build refuses, is left out; one sending other codes is kept and said.
 *
 * Only on a model whose build makes the subscreen and tunes a channel through the device's number sender, the One's and
 * the 600, 650, 665 and 700's; on any other the page is left out and said. What is left or changed is reported,
 * `favourites-made-a-subscreen`, `favourite-left-out`, `favourite-sent-otherwise` and `favourites-page-left-out`.
 */
function withFavouritesPage(
  document: Recipe,
  activity: TakeoverActivity,
  id: ActivityId,
  chosenOf: ReadonlyMap<number, Chosen>,
  left: TakeoverLeft[],
): Recipe {

  const page = activity.favourites;

  if (page === undefined || page.entries.length === 0) return document;

  const pageLeftOut = (): Recipe => {
    left.push({ left: 'favourites-page-left-out', activity: activity.index });
    return document;
  };

  if (!buildsFavouritesPage(document.model)) return pageLeftOut();

  const items: ScreenItem[] = [];

  for (const [at, entry] of page.entries.entries()) {

    const said = {
      activity: activity.index,
      entry: at,
      label: entry.label,
    };
    const device = entry.device === undefined ? undefined : chosenOf.get(entry.device);

    // A favourite of a device that was left out is said once already, with the device.
    if (entry.device !== undefined && device === undefined) continue;

    if (entry.channel === undefined || device === undefined) {
      left.push({ left: 'favourite-left-out', ...said });
      continue;
    }

    // The build sends a channel through the device's commands for every digit and its tuning's finish, so the device has
    // to have each, `composeChannel`, and the channel has to be one the build sends through that tuning.
    const tuning = device.driving.channelTuning;
    const finish = tuning?.finish?.[0];
    const needed = [
      ...Array.from({ length: NUMBER_SENDER_DIGITS }, (_, digit) => String(digit)),
      ...(finish?.kind === 'send' ? [finish.command] : []),
    ];
    const refused = channelRefusal(entry.channel, tuning) ?? channelTuningRefusal(tuning);
    if (refused !== undefined || needed.some((name) => !device.numbersOf.has(name))) {
      left.push({ left: 'favourite-left-out', ...said });
      continue;
    }

    // What the entry will send, command by command, held against what the remote sent, code by code.
    const commands = channelCommands(entry.channel, tuning);
    const sendsTheSame = commands.length === entry.steps.length && commands.every((name, k) => {
      const step = entry.steps[k]!;
      return 'number' in step && step.number !== undefined && device.numbersOf.get(name)!.has(step.number);
    });
    if (!sendsTheSame) left.push({ left: 'favourite-sent-otherwise', ...said });

    items.push({
      device: device.id,
      channel: entry.channel,
      ...(entry.label === '' ? {} : { label: entry.label }),
    });

  }

  if (items.length === 0) return pageLeftOut();

  const owner = { activity: id };
  const name = page.label.trim() === '' ? FAVOURITES_NAME : page.label.trim();

  try {

    // A subscreen is opened from a screen the document states, so the screen a build gives is stated first.
    let out = document;
    const stated = out.activities.find((one) => one.id === id)?.screen;
    if (stated === undefined) {
      const built = itemsOfAnswers(screen(out, owner).items);
      if (built === undefined) return pageLeftOut();
      out = setScreen(out, owner, built).document;
    }

    out = addSubscreen(out, owner, { name, screen: items }).document;

    // The entry opening it goes first, where a Harmony 650 compile puts its favourites.
    const opener = (out.activities.find((one) => one.id === id)?.screen ?? []).length - 1;
    if (opener > 0) out = moveEntry(out, owner, { item: opener }, { item: 0 }).document;

    left.push({ left: 'favourites-made-a-subscreen', activity: activity.index, subscreen: name });

    return out;

  } catch (error) {
    if (!(error instanceof ChangeRefused) && !(error instanceof NotBuiltError)) throw error;
    return pageLeftOut();
  }

}

/**
 * Whether a document of `model` takes favourite channels as a subscreen: its family's build makes a subscreen and tunes a
 * channel through the device's number sender, the compiled families of the Harmony One and of the 600, 650, 665 and 700.
 */
function buildsFavouritesPage(model: RecipeModel): boolean {
  try {
    const { family } = chooseByModel(model);
    return family.kind === 'compiled' && buildsSubscreens(family) && buildsChannelTuning(family);
  } catch (error) {
    if (error instanceof NoFamilyError) return false;
    throw error;
  }
}

/**
 * **A screen as the toolkit answers it, as the items `setScreen` takes**, each entry as it stands; undefined where an entry
 * cannot be given back so, one the remote acts on itself or a sequence with no id.
 */
function itemsOfAnswers(answers: readonly ScreenEntryAnswer[]): ScreenItem[] | undefined {

  const out: ScreenItem[] = [];

  for (const one of answers) {
    if ('client' in one) return undefined;
    if ('subscreen' in one) {
      out.push({ subscreen: one.subscreen });
    } else if ('channel' in one) {
      out.push({ device: one.device, channel: one.channel, ...(one.label === undefined ? {} : { label: one.label }) });
    } else if ('sequence' in one) {
      if (one.id === undefined) return undefined;
      out.push({ sequence: one.id });
    } else {
      out.push({
        device: one.device,
        command: one.command,
        ...(one.label === undefined ? {} : { label: one.label }),
        ...(one.icon === undefined ? {} : { icon: one.icon }),
        ...(one.blank === undefined ? {} : { blank: one.blank }),
        ...(one.circle === undefined ? {} : { circle: one.circle }),
      });
    }
  }

  return out;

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

    // A model with no screen at all answers that it has no such place, as for a device's screen above.
    if (error instanceof ChangeRefused && error.reason === 'not-on-this-model') {
      left.push({ left: 'screen-left-out', activity: activity.index });
      return document;
    }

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
 * **What an entry shows and what stands behind it, stated where a build would draw it otherwise**: the
 * label of its own where `own` says it has one, and what the remote's picture shows beside it, where its family reads
 * pictures, `TakeoverScreenEntry.circle` and `icon`, held against the look a build gives the command by default,
 * `screenEntryLook`. A symbol recognised is stated as its icon where the default is another; a colour circle where the
 * default has another or none, and `false` where the remote draws none behind a colour key; and **a picture not
 * recognised is a text**: a symbol key the remote draws no symbol on that the reader knows is stated with its label, the
 * remote's or the command's name, so a build draws a word and not the default symbol.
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
    if ('channel' in one || 'channel' in item) {
      return 'channel' in one && 'channel' in item
        && one.device === item.device
        && one.channel === item.channel
        && one.label === item.label;
    }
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
 * is named by the key's word, and an entry's by the label it draws. Refused as `addSequence` refuses.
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

/**
 * **The devices of an activity that show its picture**, by their `TakeoverDevice.index`: of the devices that could,
 * those of the kind Logitech's client puts forward first, `DISPLAY_KINDS`. A device could where it is of a kind that
 * shows a picture and, on an activity with a record of its own, the activity puts it on an input. Which of several
 * shows the picture is nowhere in a configuration, so where more than one could, a television and a projector or two
 * televisions, the takeover says so, `display-uncertain`, for a person to say.
 */
function displaysOf(
  activity: TakeoverActivity,
  chosenOf: ReadonlyMap<number, Chosen>,
  left: TakeoverLeft[],
): ReadonlySet<number> {

  // An activity with a record of its own shows the picture on a device it puts on an input; one its family reads,
  // whose inputs are steps of its list, on any of its devices.
  const candidates = activity.devices.flatMap((index) => {

    const device = chosenOf.get(index);
    const kind = device === undefined ? undefined : displayKindOf(device);
    const put = activity.inputs.some((one) => one.device === index);

    return kind === undefined || (activity.readByFamily === undefined && !put) ? [] : [{ index, rank: kind.rank }];

  });

  if (candidates.length > 1) {
    left.push({
      left: 'display-uncertain',
      activity: activity.index,
      devices: candidates.map((one) => one.index),
    });
  }

  const best = Math.min(...candidates.map((one) => one.rank));

  return new Set(candidates.filter((one) => one.rank === best).map((one) => one.index));

}

/**
 * An activity's devices for the document: each chosen device it uses, its input by name and its roles. The roles of an
 * activity with no record are read from the device whose own map it ends in, `ends`, `endRoles`, and of any other
 * from what its keys send, `rolesOf`.
 */
function devicesOf(
  activity: TakeoverActivity,
  remote: readonly TakeoverDevice[],
  chosenOf: ReadonlyMap<number, Chosen>,
  kind: string | undefined,
  left: TakeoverLeft[],
  ends: TakeoverDevice | undefined,
): ActivityDeviceChoice[] {

  const out: ActivityDeviceChoice[] = [];
  const volume = activity.readByFamily === undefined
    ? volumeKeyDevices(activity.keys)
    : ends === undefined || ends.keys === 'not-read' ? undefined : volumeKeyDevices(ends.keys);
  const displays = displaysOf(activity, chosenOf, left);

  for (const index of activity.devices) {

    const device = chosenOf.get(index);

    if (device === undefined) {
      left.push({ left: 'activity-device-left-out', activity: activity.index, device: index });
      continue;
    }

    const { driving } = device;
    const listed = driving.inputs?.list ?? [];

    // **An input the remote reaches by sending nothing, on a device it keeps one input for, is no input to name** where
    // the device's list has others and reaching the one at that place sends a command of the device: a command among
    // its own steps, or a step to the next input where it has none. The configuration's device has no input to switch,
    // and naming that input would have a build send what reaches it, where the remote sends nothing. Such a device is
    // put on no input, and a build sends nothing for one, as the remote did. An input reached by setting the device's
    // states alone is still named at its place, as before, since what a build sends for a state is its family's.
    const found = activity.inputs.find((one) => one.device === index);
    const reached = found === undefined ? undefined : listed[found.value];
    const sendsCommand = reached?.commands === undefined
      ? driving.inputs?.next !== undefined
      : reached.commands.some((step) => step.kind === 'send' || step.kind === 'hold');
    const silent = found !== undefined
      && found.of === 1
      && listed.length > 1
      && sendsCommand
      && (remote[index]?.inputs[found.value] ?? []).length === 0;
    const put = silent ? undefined : found;
    const input = put === undefined ? undefined : listed[put.value]?.name;

    if (put !== undefined && input === undefined) {
      left.push({ left: 'input-not-named', activity: activity.index, device: index });
    } else if (put !== undefined && listed.length !== put.of) {
      left.push({ left: 'input-uncertain', activity: activity.index, device: index });
    }

    const sent = activity.sends.find((one) => one.device === index)?.numbers ?? [];
    const roles = activity.readByFamily === undefined
      ? rolesOf(device, sent, displays.has(index), kind, volume === undefined ? undefined : volume.has(index))
      : endRoles(device, index === ends?.index, displays.has(index), volume?.has(index) === true);

    // A device the keys alone reach, with no part to play, is no device of the activity: a person put one of its
    // commands on a key. A device the keys alone reach that changes the volume or the channels is one, since a
    // device that is never switched off is switched on by no start. So is a device with no power to switch, which no
    // start sends anything as a device of the activity or not: Logitech's compile lists it among the activity's own
    // devices, first on the activity's device list with those it switches, and only a device of the activity is one a
    // sequence of its keys or its screen may send to.
    const unswitched = driving.power === undefined || driving.power.type === 'none';
    if (!activity.switchesOn.includes(index) && found === undefined && roles.length === 0 && !unswitched) {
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
