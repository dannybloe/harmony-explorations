/**
 * The document toolkit, the contract: everything an application does to one remote's setup, as functions on the
 * recipe. On the main entry as the namespace `recipe`.
 *
 * **The document is the recipe, plain data.** An application holds a `Recipe` and never looks inside it: it changes
 * it through the functions here, each of which returns a new document and leaves the one it was given alone, asks it
 * through the questions here, and checks it with `check`. So a document goes to disk, across the boundary between an
 * application's two processes and onto an undo stack as it is, and an interface that redraws on a new value needs
 * nothing more.
 *
 * **Things are addressed by id, never by name or position.** A device, an activity and a sequence each carry an id
 * the toolkit gave them, `open` giving one to whatever arrives without. A name is a label a person changes; an id is
 * what an application keeps in its selection and its undo. How the recipe refers to a device internally is the
 * toolkit's business, so an application needs no knowledge of how a recipe is laid out.
 *
 * **A change reports what else it touched.** Removing a device takes it out of the activities and favourites that
 * used it; the `Change` says so in `effects`, each with its place. Since nothing is changed in place, an
 * application shows the effects and then keeps the new document or drops it: there is no separate preview.
 *
 * **The same calls for every model**. A Harmony One's document and a Harmony Touch's are one shape, and
 * every change here takes either. What a model lacks is a named answer, never a second function.
 *
 * **What a change answers at once, and what waits for the check** is one rule, stated where an application reads
 * it, on `RefusalReason` in `changes.ts`, which the API page of this toolkit carries: whether a choice makes sense in
 * the document and whether the remote has the place it is for are answered at once, the first as `ChangeRefused`,
 * the second as `ChangeRefused` with `not-on-this-model` or, where the build for the place is not written yet, as
 * `NotBuiltError`; what a choice says about a device, a command or an activity is written whatever the model, and
 * `check` lists it as `not-built` where the model's build does not read it yet. The exceptions are there too.
 *
 * **A document that is only not finished is allowed and listed**: an activity whose device has no input chosen. `check`
 * returns every problem, each with its place and a code an application can act on, and a build or a sync refuses while
 * the list holds an error.
 *
 * **A key keeps what it was given until the person changes it.** A device's whole map in device mode is worked out
 * when the device is added, and an activity's when it is made, from the catalogue and from which device has which role,
 * and written into the document: every key the model has, with its command or with nothing. From then on the document
 * says what each key does, and the build reads only that: a command taken away leaves its key doing nothing, and a
 * catalogue entry that changes or a device that joins an activity moves no key. Working a map out again is a step a
 * person takes, `resetKeys`, and `setKey` with `'default'` does it for one press.
 *
 * **Everything else a person chooses is a deviation from a default.** What a screen shows and how a device is powered:
 * the builders derive each from the catalogue and from which device has which role. The document states only where a
 * person chose otherwise, and every such setter takes `'default'` to put the choice back, so "what the remote would do
 * anyway" is never copied into the document, where it would go stale.
 *
 * **What is built and what refuses.** A fresh document and opening one; a device, an activity and a sequence added,
 * renamed, changed, moved and removed, with everything that named them settled through every field of version 2; a
 * definition fetched again, the source it came from kept with it; a key's every press, a screen whole, a device's
 * timing, power, inputs and channel tuning, one command's code and tuning, a command of the definition taken away, an
 * activity's opening screen, favourites, power order and extra steps, and the remote's settings; the lists, a device's
 * commands and inputs, the sequences, what uses something, and the check; and the questions about keys and screens,
 * `keyNames`, `key`, `keys` and `screen`, for every model whose family states its maps, the Harmony One,
 * the Harmony 600, 650 and 700 and the Harmony Touch, read off the maps the build binds by. A key's choice on a model whose family has no maps yet
 * refuses by name, `NotBuiltError`, as does every function and member with no field in the document yet, the look, an
 * activity's activity key and a favourite's icon; an activity's own icon is set on every model and drawn by the build of
 * the Harmony One and the Harmony Touch; a device's favourite channels are set where the model's build writes them, the
 * Harmony 300 and 350 and the Harmony Touch, and not built on every other model;
 * `test/recipe/toolkit.test.ts` holds the list of those still refusing, which is the measure of what is left.
 *
 * **Ids are never given twice.** The document records the highest number given of each kind, `Recipe.highestIds`, and
 * the toolkit counts from it, so a device added after one was removed takes a new number, and nothing an application or
 * a remote's documents keyed by the old id passes to it.
 *
 * **A document comes through `create` or `open`.** Every other function addresses things by id, so it refuses a
 * recipe in which a device, an activity or a sequence has none, naming it, rather than guess an address for it.
 */
import { BENCH_MODELS, benchModel, type BenchModel } from '@freeharmony-sdk/base/models';

import type {
  DeviceChannelTuning,
  DeviceInput,
  DeviceInputs,
  DeviceState,
  DeviceStateSelect,
  DeviceStateValue,
  DeviceTiming,
  DriveStep,
} from '../catalogue/driving.ts';
import { ArchiveError, type ArchiveProtocol } from '../catalogue/archive.ts';
import type { CatalogueSource } from '../catalogue/catalogue.ts';
import type { CarriedDevice } from '../catalogue/search.ts';
import { carriedCatalogue, carriedClash, carriedClashMessage, carriedName } from '../catalogue/carried.ts';
import { deviceDriving } from '../catalogue/driving.ts';
import { iconNames } from '../drawing/icons.ts';
import { ACTIVITY_ROLE_NAMES, type ActivityRoleName } from '../compose/activityroles.ts';
import { catalogueProtocol } from '../compose/cataloguecodes.ts';
import { capabilitiesOf } from '../families/capabilities.ts';
import { outgrownBuild, type BuildSources } from '../families/fromrecipe.ts';
import {
  binds, documentMaps, resolveMaps, sameAction, type MapBinder, type MapPlace, type MapScreenEntry, type MapSurface, type ResolvedKey, type ResolvedMaps,
  type ResolvedOwner,
} from '../families/maps.ts';
import {
  buildsActivityKeys, buildsFavourites, buildsSequences, builtKeysOfModel, chooseByModel, keyRulesOfModel, mapsOfModel, NoFamilyError, sendingRange,
  settingsOfModel, type ModelChoice, type ModelMaps,
} from '../families/registry.ts';
import {
  settingValue,
  settingVerdict,
  type FamilySettings,
  type SettingKind,
  type SettingShown,
  type SettingUnit,
} from '../families/settings.ts';
import { encodeOurRecord, OurRecordError } from '../container/ourrecord.ts';
import { isActivityType, noSuchActivityType } from './activitytypes.ts';
import { ChangeRefused, deviceOf, finished, keptDefinition } from './changes.ts';
import { recordContentOf } from './record.ts';
import { CODE_LEARNED } from './learning.ts';
import { notBuilt } from '../support/contract.ts';
import { ResourceError } from '../support/resources.ts';
import { activityNameRefusal, deviceNameRefusal, nameNotDrawnMessage } from '../shared/core.ts';
import { colourChannels } from '../support/colour.ts';
import { copyOf } from '../support/copy.ts';
import {
  activityKeyHolders, catalogueEntryOf, changesChannels, CODE_FROM_A_CONFIGURATION, isChannelEntry, isSubscreenEntry, screenAndSubscreenEntries, subscreenRefusals, favouritesShownBy, inputsOver, isLanguageCode, statesOver, leftOutBecause, modelsDisagree, readRecipe, RECIPE_VERSION, RecipeError, removedCommands, sendingRangeRefusal, showsNoActivityIcon, unbuiltFields, type BuildRefusal,
  type LeftOutReason, SCREEN_COLOUR_KEYS, screenEntryLookRefusal,
  type Recipe, type RecipeActivity, type RecipeActivityStep, type RecipeCommand, type RecipeCommandCode, type RecipeCommandStep,
  type RecipeDevice, type RecipeDeviceKey, type RecipeDeviceScreenItem, type RecipeDevicePower, type RecipeFavourites, type RecipeKey, type RecipeKeyAction, type RecipeModel,
  type RecipeSubscreen, type RecipePress, type RecipeScreenCommand, type RecipeScreenItem, type RecipeSending, type RecipeSequence,
  type RecipeSetting, type RecipeAttention, type RecipeAttentionKey,
} from './recipe.ts';

// ---------------------------------------------------------------------------------------------------
// Addresses
// ---------------------------------------------------------------------------------------------------

/** A device's id in its document: given by `addDevice` or `open`, kept through every rename and move. */
export type DeviceId = string;
/** An activity's id in its document. */
export type ActivityId = string;
/** A sequence's id in its document. */
export type SequenceId = string;

/**
 * What has keys and a screen of its own: an activity, or a device in device mode. The two are separate maps of the
 * same keypad, authored separately, `reference/how-a-harmony-works.md`, so a key or a screen is always some owner's.
 */
export type Owner = { readonly activity: ActivityId } | { readonly device: DeviceId };

/**
 * One key of an owner. `key` is Logitech's word for the key, `VolumeMute`, `Info`, `Number0`: the name the model's
 * drawing carries as `data-name`, so an application reads it off the key a person clicked, and the same key on every
 * model that has it. Which words a document's model takes is `keyNames`'s answer; the number a family's firmware
 * knows the key by is the family's and never the document's, `RecipeKey`. `press` tells a key's second command, sent
 * when it is held, from its first, and in the document's version 2 its double press; absent is the short press,
 * `RecipePress`.
 */
export interface KeyPlace {
  readonly owner: Owner;
  readonly key: string;
  readonly press?: RecipePress;
}

/**
 * Where in a document something is: what a problem concerns, what a change touched, what uses a device. An
 * application turns one into the screen and the field to show.
 */
export type Place =
  | { readonly kind: 'document' }
  | { readonly kind: 'device'; readonly device: DeviceId }
  | { readonly kind: 'command'; readonly device: DeviceId; readonly command: string }
  | { readonly kind: 'activity'; readonly activity: ActivityId }
  | { readonly kind: 'activity-device'; readonly activity: ActivityId; readonly device: DeviceId }
  /**
   * One role of an activity, by the document's word for it, `ActivityRoleName`, Logitech's: where a change says that no
   * device of the activity has that role any more. A role is the document's and the same word on every model, and never
   * required; what a model does without it, such as volume keys that then send nothing, is the model's
   * family's and not said here.
   */
  | { readonly kind: 'role'; readonly activity: ActivityId; readonly role: ActivityRoleName }
  /**
   * An activity's mark of needing attention, `RecipeActivity.attention`: where a change says it set
   * the mark, or added a reason to it, and why.
   */
  | { readonly kind: 'attention'; readonly activity: ActivityId }
  | { readonly kind: 'step'; readonly activity: ActivityId; readonly when: 'start' | 'end'; readonly step: number }
  /** A device's place in the order an activity switches its devices on and off, `ActivityChanges.powerOrder`. */
  | { readonly kind: 'power-order'; readonly activity: ActivityId; readonly device: DeviceId }
  | { readonly kind: 'key'; readonly owner: Owner; readonly key: string; readonly press?: RecipePress }
  /** An entry of an owner's screen, or of one of its subscreens where `subscreen` names it, counted from 0. */
  | { readonly kind: 'screen-item'; readonly owner: Owner; readonly item: number; readonly subscreen?: string }
  /**
   * A subscreen of an owner, by its name, `RecipeSubscreen`.
   */
  | { readonly kind: 'subscreen'; readonly owner: Owner; readonly subscreen: string }
  | { readonly kind: 'sequence'; readonly sequence: SequenceId }
  /** One step of a sequence, counted from 0. */
  | { readonly kind: 'sequence-step'; readonly sequence: SequenceId; readonly step: number }
  | { readonly kind: 'favourite'; readonly device: DeviceId; readonly favourite: number }
  | { readonly kind: 'look' }
  | { readonly kind: 'setting'; readonly setting: string };

// ---------------------------------------------------------------------------------------------------
// What a change gives back, what a check lists, and the refusal
// ---------------------------------------------------------------------------------------------------

/**
 * One thing a change did beyond what was asked, in words a person reads and at a place an application can show.
 * `missing` is a place the change left as it was and that now names a command its device does not have, as a
 * definition fetched again can leave a key, `refreshDevice`: the choice stays the person's, and `check` lists it until
 * they choose again.
 */
export interface Effect {
  readonly place: Place;
  readonly effect: 'removed' | 'changed' | 'missing';
  readonly message: string;
}

/** A change's result: the new document, and everything else the change touched to keep it consistent. */
export interface Change {
  readonly document: Recipe;
  readonly effects: readonly Effect[];
}

/**
 * The codes a problem carries, which is what an application acts on; the sentence beside it is for a person. The
 * list grows with the libraries, and a new code arrives with a new version, never silently.
 */
export const PROBLEM_CODES = [
  // The document names something it does not hold, or its definition does not: a state's value among them, which an
  // input or a step sets and no state of the device offers.
  'unknown-device', 'unknown-command', 'unknown-input', 'unknown-key', 'unknown-sequence', 'unknown-state',
  // A device with no definition carried, so nothing can be built for it without a source.
  'no-definition',
  // Two things a remote lists side by side under one name, or a name its screen cannot draw; and the note that names
  // could not be judged, since judging draws them and the codec was given nothing to draw with.
  'name-taken', 'name-not-drawable', 'names-not-judged',
  // An activity's icon or a screen entry's that is no icon of the set the builds draw from; and the note that no icon
  // was held to the set, since the set is a file and the codec was not supplied it.
  'unknown-icon', 'icons-not-judged',
  // More than the model takes, in a document that did not come through the toolkit's own changes.
  'over-limit',
  // Something the model cannot do at all: a key it lacks, a screen on a remote without one. An application never
  // offers it on that model.
  'not-on-this-model',
  // Something the model's build does not do yet. An application may offer it later, and tells a person "not yet" and
  // not "never".
  'not-built',
  // What makes no sense where it stands, as a change refuses it `invalid`: a value outside the range its setting takes,
  // a sequence on a device's own key, which a device has none of.
  'invalid',
  // A sequence longer than the remote survives.
  'sequence-too-long',
  // Not wrong, not finished: an activity that uses no device yet, which a build and a sync leave out until it has one,
  // and an input not chosen.
  'unfinished',
] as const;
/** What kind of problem a check found, one of `PROBLEM_CODES`. */
export type ProblemCode = typeof PROBLEM_CODES[number];

/**
 * One problem of a document. An `error` is something a build or a sync refuses on; a `note` is worth showing
 * and stops nothing. `place` is what it concerns, `message` an English sentence naming it.
 */
export interface Problem {
  readonly severity: 'error' | 'note';
  readonly code: ProblemCode;
  readonly place: Place;
  readonly message: string;
}

export { ChangeRefused } from './changes.ts';
export type { RefusalReason } from './changes.ts';

// ---------------------------------------------------------------------------------------------------
// What a person chooses
// ---------------------------------------------------------------------------------------------------

/**
 * A code for a device's command: the catalogue's own notation, or pulses learned from the device's
 * original remote, which the definition then marks as learned. The document holds it as `RecipeCommandCode`, in
 * `RecipeDevice.commands`, so this is that type.
 */
export type CommandCode = RecipeCommandCode;

export { codeOfCapture } from './learning.ts';
export type { LearnedCapture } from './learning.ts';
export {
  commandsToTeach,
  learnedDevice,
  LEARNED_POWER_ON_DELAY_MS,
} from './learneddevice.ts';
export type {
  LearnedDevice,
  LearnedInputs,
  LearnedPower,
} from './learneddevice.ts';

/**
 * A device as it is added: what the remote calls it and the definition a search fetched for it, or one built
 * from learned commands, `learnedDevice`.
 */
export interface NewDevice {
  readonly name: string;
  readonly device: CarriedDevice;
  /**
   * Commands the document adds to the device as it is added, each by its name with a code of its own, as
   * `setDeviceCommand` would add them one by one: a device made of learned commands brings every command this way, since
   * its definition holds none. Absent for a device whose commands are all its definition's.
   */
  readonly commands?: Readonly<Record<string, CommandCode>>;
}

/**
 * A person's change to a record stated member by member: each member given a value of its own, or `'default'` to drop
 * the person's value for that member and keep the catalogue's; a member left out is left as it is.
 */
export type MemberChanges<T> = { readonly [K in keyof T]?: T[K] | 'default' };

/**
 * What a person changes about a device; a member left out is left as it is. Each of power, inputs, timing and
 * channel tuning has the shape the catalogue states the same thing in, since a person's choice stands over the
 * catalogue's statement, **member by member**: a member given is the person's, `'default'` on a member gives that one
 * back, and `'default'` for the whole gives every one back. The document keeps only what a person chose,
 * so a definition fetched again replaces none of it, `refreshDevice`.
 */
export interface DeviceChanges {
  /** Its name. Every reference to the device follows, since references are by id. */
  readonly name?: string;
  /**
   * Kept on when an activity that does not use it starts.
   */
  readonly keptOnBetweenActivities?: boolean;
  /**
   * How it is powered, the catalogue's members and `alwaysOn`, a device never switched off.
   */
  readonly power?: MemberChanges<RecipeDevicePower> | 'default';
  /**
   * Which inputs it has and how it changes them, in the catalogue's own member names, `DeviceInputs`: `list`, each
   * input by the name an activity chooses it by with the steps that reach it, stated whole; and `next`, `previous`,
   * `start`, `finish`, `type` and `canSkip`. Each step names a command of the device.
   */
  readonly inputs?: MemberChanges<DeviceInputs> | 'default';
  /**
   * The states it keeps, which an input or a step sets, by state name, each in the catalogue's own shape,
   * `DeviceState`, and **each stated whole**: a state given stands in place of the definition's state of that name,
   * `'default'` on one gives the definition's back, and `'default'` for the whole gives every one back. Each step names
   * a command of the device.
   */
  readonly states?: MemberChanges<Readonly<Record<string, DeviceState>>> | 'default';
  /**
   * Its input sent every time an activity puts it on one, whatever the remote remembers of where it is; false gives back
   * the remote's way of sending it only where it believes the device is elsewhere. An input that cannot be sent so, one
   * reached by stepping or by holding a key or its only input, is listed by `check`.
   */
  readonly alwaysSendInput?: boolean;
  /**
   * The delays and the repeat counts, in the catalogue's own member names, `DeviceTiming`.
   */
  readonly timing?: MemberChanges<DeviceTiming> | 'default';
  /**
   * How a channel number is entered, its steps naming the device's commands by name.
   */
  readonly channelTuning?: MemberChanges<DeviceChannelTuning> | 'default';
  /**
   * The device key it goes on, on a model with a key per device.
   */
  readonly deviceKey?: RecipeDeviceKey | 'none';
}

/**
 * A person's change to one command of a device: a code of its own, `'original'` to drop it and send the
 * definition's code again, and how that one command is sent, member by member as a device's timing is: how many
 * times a press sends the code, how long a press holds it, how long a held key waits and how fast it then repeats,
 * and the silence before the code, `RecipeSending`, which says which values go together and how far each goes.
 */
export interface CommandChange {
  readonly code?: CommandCode | 'original';
  readonly sending?: MemberChanges<RecipeSending> | 'default';
}

/**
 * One device's part in an activity: the input it is switched to, or none to leave it alone, and its roles.
 */
export interface ActivityDeviceChoice {
  readonly device: DeviceId;
  readonly input?: string;
  readonly roles: readonly ActivityRoleName[];
}

/**
 * One step of an activity's start or end beyond what its devices need anyway: a command of one of the activity's
 * devices, a pause in tenths of a second, one of the activity's own sequences, or a channel tuned through one of its
 * devices, its digits as text so a leading zero survives, `RecipeChannelStep`.
 */
export type ActivityStep =
  | { readonly device: DeviceId; readonly command: string }
  | { readonly pause: number }
  | { readonly sequence: SequenceId }
  | { readonly device: DeviceId; readonly channel: string };

/**
 * An activity as it is added: its name, its type, and its devices with their roles.
 */
export interface NewActivity {
  readonly name: string;
  /**
   * What kind of activity it is, one of `ACTIVITY_TYPES`, Logitech's list, the same for every model: `WatchTV`,
   * `ListenToMusic`, `Custom` for an activity that is none of the others. A word outside the list is refused by the
   * change, `invalid`.
   */
  readonly type: string;
  readonly devices: readonly ActivityDeviceChoice[];
}

/** What a person changes about an activity; a member left out is left as it is. */
export interface ActivityChanges {
  /** Its name.
 */
  readonly name?: string;
  /** Its type, one of `ACTIVITY_TYPES`; a word outside the list is refused by the change, `invalid`. */
  readonly type?: string;
  /** The devices and their roles, in the order the activity lists them. */
  readonly devices?: readonly ActivityDeviceChoice[];
  /** Its own icon, by its name in Material Design Icons, over its type's; `'none'` gives the type's back.
   */
  readonly icon?: string | 'none';
  /**
   * Extra steps at its start and its end, each list whole; `'default'` is none.
   */
  readonly start?: readonly ActivityStep[] | 'default';
  readonly end?: readonly ActivityStep[] | 'default';
  /**
   * Which activity key starts it, by the key's place counted from 0 in the order the model's capabilities list its
   * activity keys, `ModelProperties.activityKeys`; `'none'` puts it on none, and `'default'` gives back the key of its
   * type. An activity on the key given before is taken off it, `RecipeActivity.activityKey`.
   */
  readonly activityKey?: number | 'none' | 'default';
  /**
   * The screen it opens on, by the word the model's family names it by; `'default'` is the family's.
   */
  readonly opensOn?: string | 'default';
  /**
   * Whether it shows the favourite channels of the device it changes channels with: true takes the mark off whichever
   * activity had it, since one activity shows them; false and `'default'` leave it showing none.
   */
  readonly favourites?: boolean | 'default';
  /**
   * The order it switches its devices on and off in, every device of the activity once; `'default'` is the family's.
   */
  readonly powerOrder?: readonly DeviceId[] | 'default';
  /**
   * Whether it is switched on: false keeps it in the document and out of every build and sync, which
   * say they left it out; true switches it on again, the same activity under the same id.
   */
  readonly enabled?: boolean;
}

/**
 * One step of a sequence: a device's command by its name, or a pause in tenths of a second.
 */
export type SequenceStep = { readonly device: DeviceId; readonly command: string } | { readonly pause: number };

/**
 * A sequence as it is added: its name and its steps. **A sequence is its activity's**: it is added to one
 * activity, its steps send to devices of the document, and a key, a screen entry or an extra step of the same activity
 * runs it, by its id. A step to a device the activity does not use is listed by `check` where the model's family
 * refuses it, `stepsOutsideTheActivity`.
 */
export interface NewSequence {
  readonly name: string;
  readonly steps: readonly SequenceStep[];
}

/**
 * What a key does: a command of any device, a sequence, or nothing at all.
 */
export type KeyAction =
  | { readonly device: DeviceId; readonly command: string }
  | { readonly sequence: SequenceId }
  | { readonly nothing: true };

/**
 * One item of an owner's screen, in the order a person put them; the toolkit pages them by the model's screen. A label
 * left out is the command's or the sequence's own. An item with `subscreen` opens one of the owner's subscreens by its
 * name, `addSubscreen`, whose first entry goes back to the screen the item sits on.
 *
 * **A command's item shows a text, an icon or nothing, and a circle may stand behind it**, as
 * `RecipeScreenCommand` states them: `label` the text, `icon` an icon by its name in Material Design Icons, `blank`
 * nothing, one of the three; `circle` a colour key's colour by its name or a `#rrggbb`, and `false` for none. Each left
 * out is its default, `screenEntryLook`.
 */
export type ScreenItem =
  | {
    readonly label?: string;
    readonly icon?: string;
    readonly blank?: true;
    readonly circle?: string | false;
    readonly device: DeviceId;
    readonly command: string;
  }
  | { readonly label?: string; readonly sequence: SequenceId }
  | { readonly subscreen: string }
  /**
   * On an activity's screen or one of its subscreens, a channel tuned through a device, its digits as text, drawn under
   * `label` or the channel itself, `RecipeChannelEntry`.
   */
  | { readonly label?: string; readonly device: DeviceId; readonly channel: string };

/**
 * A favourite channel: the number as text, since a leading zero is a channel of its own, and the name a person gave it,
 * which a remote with no screen keeps in the document alone.
 */
export interface Favourite {
  readonly channel: string;
  readonly name?: string;
  /**
   * By the name of an icon the document carries. Not built yet, since the document has no field for it; not on this
   * model on a remote with no screen.
   */
  readonly icon?: string;
}

/** What `remove` takes away. */
export type Removable = { readonly device: DeviceId } | { readonly activity: ActivityId } | { readonly sequence: SequenceId };

/**
 * What `move` puts at another position: a device in the device list, an activity in the activity menu, or a
 * device within one activity's list.
 */
export type Movable =
  | { readonly device: DeviceId }
  | { readonly activity: ActivityId }
  | { readonly activity: ActivityId; readonly device: DeviceId };

// ---------------------------------------------------------------------------------------------------
// What a question answers
// ---------------------------------------------------------------------------------------------------

/** A device as a list shows it. */
export interface DeviceSummary {
  readonly id: DeviceId;
  readonly name: string;
  /**
   * Its catalogue entry, `<manufacturer>/<file>`, as the catalogue names it: a second definition of one catalogue device
   * carried under a number of its own, `RecipeDevice.device`, is that catalogue device here.
   */
  readonly entry: string;
  readonly manufacturer?: string;
  readonly model?: string;
  readonly type?: string;
  /**
   * Whether the device is made of commands learned off its original remote, its definition's source `learned`,
   * `learnedDevice`, or any of its commands was learned off its original remote; a code a takeover kept from a
   * configuration is not one, `CODE_FROM_A_CONFIGURATION`, though it too is held as pulses. For a device made of
   * learned commands, `manufacturer` and `model` are the ones the person gave, since its entry, `learned/<n>`, is a
   * place name.
   */
  readonly learned: boolean;
  /**
   * Where its definition came from, as the document records it, `RecipeDefinition.source`: the name of the source it
   * was fetched from, `archive` for `archiveSourceAt`'s results, Logitech's own device definitions. Information that
   * limits nothing. Absent where the document does not say: a device carrying no definition, or one carried before the
   * document recorded where definitions came from.
   */
  readonly source?: string;
}

/** An activity as a list shows it. */
export interface ActivitySummary {
  readonly id: ActivityId;
  readonly name: string;
  readonly type: string;
  readonly devices: readonly ActivityDeviceChoice[];
  /**
   * False where a person switched it off: a build and a sync leave it out, and say so.
   */
  readonly enabled: boolean;
  /**
   * **Why a build and a sync leave it out**, absent where it takes part: `switched-off`, as `enabled` says,
   * or `no-device`, since it uses none. The same answer a build gives in `Built.leftOut`, asked without building, so an
   * application can show it beside the activity before a sync.
   */
  readonly leftOut?: LeftOutReason;
  /**
   * Why it needs attention, each reason as the document records it, `Attention`; empty where it needs none. An
   * activity needing attention is still built and synced: it is never invalid.
   */
  readonly attention: readonly Attention[];
}

/**
 * One reason an activity needs attention, as the document records it, `RecipeAttention`: what
 * happened, `device-removed` or `marked`; the device by the name it had, since one removed has no id left; every press
 * of the activity whose answer the removal changed, with what it did and does, where the keys are known; and a sentence
 * in English. **Data an application words itself**: the sentence is there for one that does not.
 */
export type Attention = RecipeAttention;

/**
 * One press of an activity's key whose answer a change made otherwise, `RecipeAttentionKey`: the key, the press, what it
 * did, `was`, and what it does, `now`, each a device's command by the device's name, a sequence by its name, or nothing.
 * By name and not by id, as the record it is: the device it sent to may be gone.
 */
export type AttentionKey = RecipeAttentionKey;

/** A sequence as a list shows it, with the activity it belongs to. */
export interface SequenceSummary {
  readonly id: SequenceId;
  readonly activity: ActivityId;
  readonly name: string;
  readonly steps: readonly SequenceStep[];
}

/**
 * **Whether a command's code was learned off an original remote**: a code held as pulses, `RecipeLearnedCode`, that
 * was not kept from a configuration other software built. A takeover keeps every code it cannot name in the catalogue
 * as pulses marked `CODE_FROM_A_CONFIGURATION`, so counting every code held as pulses called a whole setup taken over
 * from a remote learned, and an application showing the mark showed it on every device. A code with no source is
 * counted, since pulses a person states are what a learn gives and nothing says they came from elsewhere.
 */
function learnedOffARemote(code: RecipeCommandCode | undefined): boolean {

  return code !== undefined && 'learned' in code && code.source !== CODE_FROM_A_CONFIGURATION;

}

/**
 * One command of a device: its name, whether a person changed its code or learned it, and whether a person took it
 * away. A command taken away is still listed, so an application can offer it back, `setDeviceCommand` with
 * `'original'`; nothing else in the document offers or sends it.
 */
export interface CommandSummary {
  readonly name: string;
  readonly changed: boolean;
  readonly learned: boolean;
  readonly removed: boolean;
}

/**
 * What the questions about keys and screens are given beside the document: an archive serving the definitions of
 * the devices the document carries none of. A definition the document carries is served first, `carriedCatalogue`, so a
 * document that carries every device's definition needs nothing here.
 */
export interface QuestionSources {
  readonly archive?: CatalogueSource;
}

/**
 * What the check is given beside the document: the question's sources, and whether the build it stands for carries
 * our record, as `BuildSources.record` says it, true where not given. So a check judges the document by
 * the same build it is about to be handed to: a record too large to carry, and a record on a model none of whose
 * firmware builds is read for one, are said only where the build would write a record.
 */
export interface CheckSources extends QuestionSources {
  readonly record?: boolean;
  /**
   * The sources to build the document with, as `buildFromRecipe` takes them. Given, and where nothing else is listed as
   * an error, the check builds the document once to judge its size, and lists a configuration its remote has no room
   * for over the limit, in the words the build refuses it with, `outgrownRoom`. Left out, the check builds nothing and
   * the size is not judged, since only a build says how large a configuration is: a build takes seconds where the
   * rest of the check takes a fraction of one.
   */
  readonly build?: BuildSources;
}

/**
 * Where a key is on the remote, the maps' word for it, `MapSurface`: the keypad, the number pad a screen draws, a
 * gesture on a touch surface, or a touch key beside a screen.
 */
export type KeySurface = MapSurface;

/**
 * Whose map can bind a key, `MapBinder`: a device's own, an activity's, both, or `remote`, neither, where the
 * configuration binds the key outside every map and a person's choice there is not built.
 */
export type KeyBinder = MapBinder;

/**
 * One key of a document's model as `keyNames` answers it: Logitech's word for it, where it is, the presses it has
 * on this model, the short press first, whose map binds it, whether a person's choice on it is built, and why not
 * where it is not. The places are the model's family's, `FamilyMaps.places`, the ones its build binds by.
 */
export interface KeyPlaceSummary {
  readonly key: string;
  readonly surface: KeySurface;
  readonly presses: readonly RecipePress[];
  readonly boundBy: KeyBinder;
  readonly built: boolean;
  readonly why?: string;
}

/**
 * One setting a command is sent with: its value, and whether that is the default, the catalogue's statement of
 * the device, or the person's, the document's own.
 *
 * **What the document says, not what a build honours.** A value the document states is answered as the person's on
 * every model, also where the model's build does not read that field yet and refuses a document stating it, as every
 * build of a Harmony One does a stated delay between devices. Whether this model's build
 * reads a stated field is what `check` lists, a problem at the device saying the field is not built; an application
 * shows both, the person's value here and the problem there.
 */
export interface SettingAnswer<T> {
  readonly value: T;
  readonly isDefault: boolean;
}

/**
 * How a device's commands are sent, member by member in the catalogue's own terms, `DeviceTiming` in
 * `catalogue/driving.ts`: how many times one press sends the code, the pause after a command before the next one to
 * the same device and before one to another device, the wait after the device is switched on, and the wait after an
 * input is changed, each in milliseconds. A member a person states in `RecipeDevice.timing` is theirs and stands over
 * the catalogue's; every other is the catalogue's.
 *
 * **Why these five and not every member of `DeviceTiming`.** They are the members a device's settings carry on every
 * family whose build sends by them, the Harmony Touch's device record among them, `TIMING_READ_BY_DOCUMENTS` in `recipe.ts`. The other four
 * are left out rather than answered: which of the two repeat counts wins, `pressMinRepeats` or `minRepeats`, is not
 * read; and the delay while a key is held, the connected app's delay and the optimisation flag are sent by no build of
 * ours, so an answer would show a setting with no effect. **The wait after power on is absent** where neither the
 * catalogue nor the document states one, 8184 of the catalogue's records, since what a remote then waits is its
 * family's and not knowable from the two.
 */
export interface DeviceSettingsAnswer {
  readonly pressMinRepeats: SettingAnswer<number>;
  readonly interKeyDelay: SettingAnswer<number>;
  readonly interDeviceDelay: SettingAnswer<number>;
  readonly powerOnDelay?: SettingAnswer<number>;
  readonly inputDelay: SettingAnswer<number>;
}

/**
 * How one command is sent where a person tuned it, `RecipeDevice.commands[name].sending`: how many times a press sends
 * the code, how long one press holds it, how long a held key waits before it repeats, how fast it then repeats, and
 * the silence before the first block, each the person's. **Only what the
 * document states is answered**: what a command does untuned is in its code, which only a build turns into blocks, so
 * a member not stated is left out rather than given a value no build has made.
 */
export interface CommandTuningAnswer {
  readonly copies?: SettingAnswer<number>;
  readonly holdMs?: SettingAnswer<number>;
  readonly heldDelayMs?: SettingAnswer<number>;
  readonly heldPaceMs?: SettingAnswer<number>;
  readonly leadInMs?: SettingAnswer<number>;
}

/**
 * How a press's command is sent: the target device's settings, and beside them the tuning of that one command
 * where the document states one. The settings are the device's and stored on it alone, so two keys that send one
 * device's commands answer the same settings, and a change to them changes both.
 */
export interface SendingAnswer {
  readonly settings: DeviceSettingsAnswer;
  readonly command?: CommandTuningAnswer;
}

/** One step of a sequence as a question answers it: a device's command, or a pause in tenths of a second. */
export type SequenceStepAnswer = SequenceStep;

/**
 * A sequence a press runs: its name in its activity, the id the document gives it where it has one (a document written
 * by hand may give none), and its steps in order.
 */
export interface SequenceAnswer {
  readonly id?: SequenceId;
  readonly name: string;
  readonly steps: readonly SequenceStepAnswer[];
}

/** What a press shares whatever it does: which press, the label a pad draws for it, and whether it is the default. */
interface PressCommon {
  readonly press: RecipePress;
  /** The label a pad place draws, where the family gives one. */
  readonly label?: string;
  /**
   * True where the family derived it, false where the document chose it. **A choice equal to the default is still
   * the person's**, false: the document states it, so it stays what it is when the family's default changes later,
   * and `setKey` with `'default'` is what gives the key back to the family.
   */
  readonly isDefault: boolean;
}

/**
 * One press of a key and what it does: a device's command, with how it is sent; one of the activity's sequences,
 * by its name, with its steps; or nothing, where the place is unbound or a person chose nothing.
 */
export type PressAnswer =
  | PressCommon & { readonly action: { readonly device: DeviceId; readonly command: string }; readonly sending: SendingAnswer }
  | PressCommon & { readonly action: { readonly sequence: string }; readonly sequence: SequenceAnswer }
  | PressCommon & { readonly action: { readonly nothing: true } };

/**
 * One key of an owner as the remote will have it, before anything is built: the owner, the key and where it is,
 * one entry per press the model has for that key, and, where a person cannot choose what it does, why.
 *
 * **A key the owner's map does not bind has no presses**: the configuration binds it outside every map, or the model's
 * maps bind it for the other kind of owner only, so nothing here can say what it does, and `why` says which. A key the
 * owner's map binds and whose choice is not built has its presses as the build gives them, and `why` as well. **So has
 * none a key the owner's map binds to something no press states**, a Harmony 300's or 350's power key, which switches
 * the device's power, and a favourite key there holding a channel: `why` says what it does.
 *
 * **Not answered: whether a key repeats while held.** Repeating is a property of the command's code, its held part, and
 * not of the key, `reference/how-a-harmony-works.md`, and how a code's held part is sent is decided when a build
 * writes it; nothing in the document or the catalogue's statement of a device says it.
 */
export interface KeyAnswer {
  readonly owner: Owner;
  readonly key: string;
  readonly surface: KeySurface;
  readonly presses: readonly PressAnswer[];
  readonly why?: string;
}

/** An entry of an owner's screen, in order, as the remote will have it. */
export type ScreenEntryAnswer =
  /**
   * A device's command, labelled with its own name where no label is given, with what it shows and what stands behind
   * it where the document states them.
   */
  | {
    readonly device: DeviceId;
    readonly command: string;
    readonly label?: string;
    readonly icon?: string;
    readonly blank?: true;
    readonly circle?: string | false;
    readonly isDefault: boolean;
  }
  /** One of the activity's sequences, by its name, with its id where it has one. */
  | { readonly sequence: string; readonly id?: SequenceId; readonly label?: string; readonly isDefault: boolean }
  /** An entry the remote acts on itself and that sends nothing, such as one opening the number pad, by the family's name for it. */
  | { readonly label: string; readonly client: string; readonly isDefault: boolean }
  /**
   * An entry opening one of the owner's subscreens, by the subscreen's name, which is the label it draws.
   */
  | { readonly subscreen: string; readonly label: string; readonly isDefault: boolean }
  /** A channel tuned through a device, with the label it draws where it states one, `RecipeChannelEntry`. */
  | { readonly device: DeviceId; readonly channel: string; readonly label?: string; readonly isDefault: boolean };

/**
 * An owner's screen: its entries in order, each marked default or the person's, and whether the list as a whole
 * is the default. A person states a screen whole, so every entry has the list's mark; the list's own mark is what tells
 * a screen a person emptied from one the family leaves empty.
 */
export interface ScreenAnswer {
  readonly owner: Owner;
  readonly items: readonly ScreenEntryAnswer[];
  readonly isDefault: boolean;
}

/** The kind of value a remote's setting takes, yes or no or a whole number in a range, `families/settings.ts`. */
export type { SettingKind };

/**
 * What a remote's setting's value counts in, or what each of its values means: seconds, a percent, on or off, a choice
 * of named values, a colour or a contrast ratio, `families/settings.ts`.
 */
export type { SettingUnit };

/**
 * One of the remote's own settings as the remote will have it, before anything is built: its name as the family
 * gives it, its value, whether that is the default, what the default is, and the kind of value it takes, the choices of
 * a yes or no setting or the range of a number.
 *
 * **How an interface shows it**, as the model's family states it: `label`, a short name in plain English, `unit`, what
 * the value counts in or what each value means, and `notKnown`, where the reference leaves part of the setting open, a
 * sentence saying what, so an application decides whether a person sees it rather than being told a guess. The `name`
 * is the key a document states the setting by and is not meant to be shown.
 *
 * **The value is the document's where it states one**, as what the family takes it to mean, true or false or a number,
 * also where it is written as text; a value the family's build refuses is answered as the document states it, and
 * `check` lists it. **A value equal to the default is still the person's**, `isDefault` false, since the document
 * states it and it stays when the family's default changes; `setSetting` with `'default'` gives it back.
 */
export interface RemoteSettingAnswer {
  readonly name: string;
  /** Absent for a colour the document does not state: the build then draws what it draws on its own. */
  readonly value?: boolean | number | string;
  readonly isDefault: boolean;
  /** Absent for a colour, which has no default that is a colour. */
  readonly default?: boolean | number;
  readonly takes: SettingKind;
  readonly label: string;
  readonly unit: SettingUnit;
  /** Absent where the reference states the setting's unit and meaning whole. */
  readonly notKnown?: string;
}

// ---------------------------------------------------------------------------------------------------
// What the functions below share
// ---------------------------------------------------------------------------------------------------

/** What a call is, for its not built answer: the function as an application calls it, `recipe.setDevice`. */
type Asked = string;

/**
 * Whether a model is one the FHSDK judges, a bench model by its name and, where given, one of its skins: a document
 * naming one that no family serves yet is a document of a real remote that nothing is built for, where one naming
 * no such model names no remote at all.
 */
function benchNamed(model: RecipeModel): boolean {
  return BENCH_MODELS.some((one) => one.name === model.name && (model.skin === undefined || one.skins.includes(model.skin)));
}

/**
 * **The family that builds for a document's model**, as the registry chooses it, `chooseByModel`, and the one place
 * every call meets a model no family serves. **That is not built**, `NotBuiltError` naming the call and the model: the
 * same kind of answer from every change, question and check that needs the family, so an
 * application tells "not yet for this remote" from one call as from any other. **A name and a skin of two different
 * models are judged first**, `ModelMismatchError`, so a bench model's name beside the skin of its other printing is
 * never answered as not built: "Harmony One" with skin 59, the Harmony One EMEA, is a pair to correct and not a
 * remote waiting for work. A model that is no bench model names no remote, and is refused as `RecipeError` with the
 * registry's sentence.
 */
function servedBy(model: RecipeModel, contract: Asked): ModelChoice {
  const disagreement = modelsDisagree(model);
  if (disagreement !== undefined) throw disagreement;

  try {
    return chooseByModel(model);
  } catch (error) {
    if (!(error instanceof NoFamilyError)) throw error;
    if (benchNamed(model)) return notBuilt(`${contract} for the ${model.name}`);
    throw new RecipeError(error.message);
  }
}

/**
 * What the model takes, as the capability API states it: the most devices and the most activities. A limit the API
 * does not state is not checked here, which is the honest reading of "nothing here states one".
 */
function limitsOf(model: RecipeModel, asked: Asked): { readonly maxDevices: number | undefined; readonly maxActivities: number | undefined } {
  const properties = capabilitiesOf(servedBy(model, asked).skin)?.properties;
  return { maxDevices: properties?.maxDevices, maxActivities: properties?.activitiesAtMost };
}

/**
 * The kind of panel the model has, as the capability API states it: `none` for a model without a screen, the Harmony
 * 300 and 350, which is what a screen's change refuses as not on this model; undefined where the API states none.
 */
function panelOf(model: RecipeModel, asked: Asked): string | undefined {
  return capabilitiesOf(servedBy(model, asked).skin)?.properties.panel;
}

/**
 * Whether the model's face or screen has none of a part a document asks for, as its bench model states it,
 * `BenchModel.lacks`, with the reference page that says so: a model that lacks it is refused as not on this model,
 * never as not built. False where the model is no bench model or states nothing about the part.
 */
function lacks(model: RecipeModel, part: NonNullable<BenchModel['lacks']>[number], asked: Asked): boolean {
  return benchModel(servedBy(model, asked).skin)?.lacks?.includes(part) === true;
}

/**
 * Whether the model has no screen, as its capabilities state its panel: the Harmony 300 and 350, where an activity opens
 * on no screen and a favourite has no icon to show.
 */
function screenless(model: RecipeModel, asked: Asked): boolean {
  return panelOf(model, asked) === 'none';
}

/**
 * Whether the model's build takes a held press and a double press where its places have them. **Asked of the kind of
 * family, not of a remote**: a compiled family builds a recipe's keys through the shared composer, which refuses both,
 * `checkStatedKeys` in `shared/setup.ts`; a document family resolves every press its places have and builds each, the
 * Harmony Touch's `touchSetupOfDocument`.
 */
function keyFormsBuilt(model: RecipeModel, asked: Asked): boolean {
  return servedBy(model, asked).family.kind === 'document';
}

/**
 * Whether the model's build takes a sequence on a key: the registry's question, `buildsSequences`, the one the reader's
 * table asks of an activity's own sequences, so a key running one and the sequence itself are listed alike. The Harmony
 * Touch's build, and the Harmony One's and the Harmony 600, 650 and 700's, whose shared composer composes the sequence
 * and binds the key to it.
 */
function keySequencesBuilt(model: RecipeModel, asked: Asked): boolean {
  return buildsSequences(servedBy(model, asked).family);
}

/**
 * The keys a document of the model may choose otherwise, by Logitech's word for each, in the family's order, as its
 * family's builder states them, `Family.recipeKeys`; undefined where the family builds no key's choice, a document
 * family's or a compiled one stating none. **Asked only where the model's family has no maps**: where it has, its
 * places are what `setKey` and `check` hold a choice to, `mapsOf`, the ones its build binds by.
 */
function keyNamesOf(model: RecipeModel, asked: Asked): readonly string[] | undefined {
  const { family } = servedBy(model, asked);
  return family.kind === 'compiled' ? family.recipeKeys?.keys : undefined;
}

/**
 * Whether the builder of a model whose family has no maps takes a choice in an owner of `kind`'s map: both kinds unless
 * it says a device's own alone, `RecipeKeyBuilder.owners`, as the Harmony 300's and 350's does, whose activity has no map.
 */
function keyOwnerBuilt(model: RecipeModel, kind: 'device' | 'activity', asked: Asked): boolean {
  const { family } = servedBy(model, asked);
  const owners = family.kind === 'compiled' ? family.recipeKeys?.owners : undefined;
  return owners === undefined || owners === kind;
}

/** The maps of a document's model, as `mapsOfModel` gives them: undefined where its family states none yet. */
function mapsOf(model: RecipeModel, asked: Asked): ModelMaps | undefined {
  servedBy(model, asked);
  return mapsOfModel(model);
}

/**
 * What a question about keys answers from: the model's places, and the resolution of a document's keys over them.
 * `resolve` is asked only once a document's definitions are known to be there, `resolvedOf`.
 */
interface KeysToAnswer {
  readonly places: readonly MapPlace[];
  resolve(catalogue: CatalogueSource): ResolvedMaps;
}

/**
 * The places and the resolution a question about keys answers from, or the reason it cannot answer, in the words an
 * application shows. **Two routes, one answer each**: the model's maps where its family carries them, resolved by
 * `resolveMaps` as the build resolves them; or, where its family carries none, the places and the
 * resolution its builder states, `builtKeysOfModel`, the Harmony 300's and 350's, read off a build of the document.
 * **Not built** for a model with neither, naming the model, as for a model no family serves. A document carrying a Harmony Touch's own block, the earlier form, never reaches a question: the reader
 * refuses it, naming the converter.
 */
function keysToAnswer(document: Recipe, contract: string): KeysToAnswer {

  const found = mapsOf(document.model, contract);
  if (found !== undefined) {
    const { skin, maps } = found;
    return {
      places: maps.places(skin),
      resolve: (catalogue) => resolveMaps(maps, skin, document, catalogue),
    };
  }

  const built = builtKeysOfModel(document.model);
  if (built !== undefined) {
    return {
      places: built.places,
      resolve: (catalogue) => documentMaps(document, built.places, built.workedOut(document, catalogue)),
    };
  }

  return notBuilt(`${contract} for the ${document.model.name}`);

}

/**
 * **The places of a model whose family carries no maps but whose builder states them**, the Harmony 300's and 350's,
 * `builtKeysOfModel`; undefined for every other model. Asked by a change and the check of a key choice on such a model,
 * whose words are the builder's, so a key the remote binds outside every map, a device key or Watch TV, is refused as
 * the maps' route refuses one, unknown with why, rather than as a key the model lacks.
 */
function builtPlacesOf(model: RecipeModel, asked: Asked): readonly MapPlace[] | undefined {
  servedBy(model, asked);
  return builtKeysOfModel(model)?.places;
}

/**
 * **What the family works out for one owner's keys, written as a document states them**: every place and press the
 * owner binds that a document may state, `MapPlace.built`, with the command the model's rules put there or nothing, in
 * the order of the places, `keyRulesOfModel`. What `addDevice`, `addActivity` and `resetKeys` write, so a key keeps it
 * until a person changes it. Undefined for a model whose family works out no key.
 *
 * A device's map is worked out with every device of the document and no activity, since a device's map reads none, and
 * an activity's with that activity alone, so the answer costs one owner and not the whole document. The definitions
 * are the document's carried ones, then the archive given. Refused as the rules refuse: a device whose commands cannot
 * be read, and on a Harmony 300 or 350, whose layout is read off a build, a document the build refuses.
 */
function workedOutKeysOf(document: Recipe, owner: Owner, sources: QuestionSources | undefined): RecipeKey[] | undefined {

  const rules = keyRulesOfModel(document.model);
  if (rules === undefined) return undefined;

  const catalogue = carriedCatalogue(document, sources?.archive) ?? NO_CATALOGUE;
  let found: ResolvedOwner | undefined;
  if ('device' in owner) {
    const device = deviceOf(document, owner.device);
    const answer = rules.workedOut({ ...document, activities: [] }, catalogue);
    found = answer.devices[document.devices.indexOf(device)];
  } else {
    const activity = activityOf(document, owner.activity);
    found = rules.workedOut({ ...document, activities: [activity] }, catalogue).activities[0];
  }

  const statable = new Set(rules.places.filter((one) => one.built).map((one) => one.key));

  return (found?.keys ?? [])
    .filter((one) => statable.has(one.key))
    .map((one): RecipeKey => ({
      key: one.key,
      ...(one.press === 'short' ? {} : { press: one.press }),
      action: one.action,
    }));

}

/**
 * **What the family works out for a new owner's keys, where it can be worked out now**, `workedOutKeysOf` over the
 * definitions the document carries: undefined, so no key is written, where it cannot, a device of the document carrying
 * no definition, `RecipeError` or `ArchiveError`, or on a Harmony 300 or 350, whose layout is read off a build, a
 * document the build still refuses, `BuildStopsAnswer`. An owner is added whatever its keys, as an unfinished document is allowed;
 * its keys then do nothing until a person resets them, `resetKeys`, once the document builds.
 */
function workedOutWhereKnown(document: Recipe, owner: Owner): RecipeKey[] | undefined {
  try {
    return workedOutKeysOf(document, owner, undefined);
  } catch (error) {
    if (error instanceof RecipeError || error instanceof ArchiveError) return undefined;
    throw error;
  }
}

/** `document` with the keys of `owner` stated as `keys`, none being no field; nothing else of it changed. */
function withOwnerKeys(document: Recipe, owner: Owner, keys: readonly RecipeKey[] | undefined): Recipe {

  const field = keys === undefined || keys.length === 0 ? undefined : keys;

  if ('device' in owner) {
    const device = deviceOf(document, owner.device);
    return withDevice(document, { ...without(device, 'keys'), ...stated('keys', field) });
  }

  const activity = activityOf(document, owner.activity);
  return withActivity(document, { ...without(activity, 'keys'), ...stated('keys', field) });

}

/**
 * **Every word a key has on some model**, the places of every bench model whose family states its maps and the words
 * of every compiled family's builder: what tells a key a document's model lacks, a gesture on a Harmony One, from a
 * word no remote has, so the first is answered as not on this model and the second as unknown. Asked of the registry
 * for each bench model's skins, once, and kept: it is the same for every document.
 */
let everyKeyWord: ReadonlySet<string> | undefined;
function keyWordsOfEveryModel(): ReadonlySet<string> {
  if (everyKeyWord !== undefined) return everyKeyWord;
  const words = new Set<string>();
  for (const model of BENCH_MODELS) {
    for (const skin of model.skins) {
      let family: ModelChoice['family'];
      try {
        family = chooseByModel({ name: model.name, skin }).family;
      } catch (error) {
        if (error instanceof NoFamilyError) continue;
        throw error;
      }
      for (const place of family.maps?.places(skin) ?? []) words.add(place.key);
      if (family.kind === 'compiled') for (const word of family.recipeKeys?.keys ?? []) words.add(word);
      // A family with no maps whose builder states its places, the keys no map binds among them.
      if (family.kind === 'compiled') for (const place of family.recipeKeys?.places?.(skin) ?? []) words.add(place.key);
    }
  }
  everyKeyWord = words;
  return words;
}

/** The refusal of a key word a model has no place of: not on this model where another model has it, unknown otherwise. */
function noSuchKey(model: string, word: string, place: Place): ChangeRefused {
  return keyWordsOfEveryModel().has(word)
    ? new ChangeRefused('not-on-this-model', place, `a ${model} has no ${word} key, which other models have`)
    : new ChangeRefused('unknown', place, `no model has a key named ${word}`);
}

/**
 * The catalogue that stands in where a document carries no definition and no archive is given: refusing every
 * question, since a question that reaches it would otherwise be told a device has no commands. Reached only for a
 * document with no device at all, since a device without its definition is refused before, `resolvedOf`.
 */
const NO_CATALOGUE: CatalogueSource = {
  protocols: () => [],
  device: () => { throw new RecipeError('the document carries no definition, and no archive was given'); },
  commands: () => { throw new RecipeError('the document carries no definition, and no archive was given'); },
  driving: () => { throw new RecipeError('the document carries no definition, and no archive was given'); },
};

/** What every question about keys and screens works from: the model's places, the resolved maps and the catalogue. */
interface Resolved {
  readonly model: string;
  readonly places: readonly MapPlace[];
  readonly maps: ResolvedMaps;
  readonly catalogue: CatalogueSource;
}

/**
 * **What a document resolved to, kept for as long as the document exists.** A document never changes: every change
 * returns a document of its own, and its type lets nothing be written into one. So what a document resolved to stays
 * true of it, and it is resolved once. Without this every question would resolve every map of the document again to
 * answer for one owner, so an application drawing every owner's keys, or asking `key` for each key of one owner, would
 * pay for the whole document once per question: twelve times for the seven devices and five activities of a test
 * setup, where it pays once.
 *
 * **Only where no archive is given.** With an archive, a device that carries no definition is answered from it, and
 * an archive is the caller's object, whose contents can move between two questions with nothing here to see it; an
 * answer kept across that would be the earlier archive's. A document that carries its definitions, which is every
 * document an application makes, never asks the archive.
 *
 * **What is kept is never handed out**: every answer is made new from it, `Answerer`, so a caller changing an answer
 * changes nothing here. A refusal is not kept, since it is thrown before anything is. A weak map, so what is kept goes
 * when the document does. **A caller that writes into a document in place**, around its type, is answered for the
 * document as it was when first asked.
 */
const resolvedDocuments = new WeakMap<Recipe, Resolved>();

/**
 * **The one route to a document's maps for every question**: the model's family's maps, and `resolveMaps` over them,
 * the function the build calls, so what an application is shown of a key is what is built. Nothing here
 * derives a map, a default or a place of its own; `test/recipe/toolkitkeys.test.ts` holds the questions to what
 * `resolveMaps` answers and this module to calling nothing else for a map.
 *
 * **The definitions**: the document's carried ones first, then the archive given, `carriedCatalogue`. With neither for
 * a device, the questions stop with the error `commands` gives for it, naming the device. `resolveMaps` answers the
 * whole document or nothing, its docstring says why, so one device without its definition stops every owner's answers,
 * not only those that use it.
 */
function resolvedOf(document: Recipe, contract: string, sources: QuestionSources | undefined): Resolved {

  // Asked before and kept: only ever for a document that resolved, with no archive, so nothing below would refuse it.
  const kept = sources?.archive === undefined ? resolvedDocuments.get(document) : undefined;

  if (kept !== undefined) return kept;

  opened(document);
  const answering = keysToAnswer(document, contract);
  if (sources?.archive === undefined) {
    const bare = document.devices.find((one) => one.definition === undefined);
    if (bare !== undefined) throw new RecipeError(`${bare.name} carries no definition, so its commands are not in the document`);
  }
  const catalogue = carriedCatalogue(document, sources?.archive) ?? NO_CATALOGUE;
  const resolved = { model: document.model.name, places: answering.places, maps: answering.resolve(catalogue), catalogue };

  if (sources?.archive === undefined) resolvedDocuments.set(document, resolved);

  return resolved;

}

/** The resolved owner an `Owner` addresses, by its position in the document, which is the resolved maps' order too. */
function resolvedOwner(document: Recipe, resolved: Resolved, owner: Owner): ResolvedOwner {
  if ('device' in owner) {
    const device = deviceOf(document, owner.device);
    return resolved.maps.devices[document.devices.indexOf(device)]!;
  }
  const activity = activityOf(document, owner.activity);
  return resolved.maps.activities[document.activities.indexOf(activity)]!;
}

/** The kind of an owner, as `binds` in `families/maps.ts` asks it: who binds a place is judged there and nowhere else. */
const kindOf = (owner: Owner): 'device' | 'activity' => ('device' in owner ? 'device' : 'activity');

/**
 * Turns resolved keys into a question's answers. The device's settings are the same at every key that sends its
 * commands, so the catalogue is asked once per device; each answer is still an object of its own.
 */
class Answerer {
  /** Each device's timing as the catalogue states it, read once per device. */
  private readonly timings = new Map<string, DeviceTiming>();
  private readonly ids: ReadonlyMap<string, DeviceId>;
  private readonly document: Recipe;
  private readonly resolved: Resolved;

  constructor(document: Recipe, resolved: Resolved) {
    this.document = document;
    this.resolved = resolved;
    this.ids = new Map(document.devices.map((one) => [one.name, one.id!]));
  }

  /** A device's id by the name the document gives it, or the refusal naming where it was met. */
  private idOf(name: string, where: string): DeviceId {
    const id = this.ids.get(name);
    if (id === undefined) throw new RecipeError(`${where} names ${name}, which is no device of the document; the check lists it`);
    return id;
  }

  /**
   * A device's settings: each of the five members the document's `timing` states, the person's, over the catalogue's
   * statement of the device, `DeviceDriving.timing`, the default. The catalogue is the one the maps were resolved
   * with, so the device's definition the document carries is what is read. **A new object for every press**: the
   * catalogue is asked once per device, but an answer is the caller's to keep or change, so two presses of one device
   * share no object and a change to one answer reaches neither another answer nor the document.
   */
  private settingsOf(device: RecipeDevice): DeviceSettingsAnswer {
    let catalogue = this.timings.get(device.name);
    if (catalogue === undefined) {
      const slash = device.device.indexOf('/');
      if (slash <= 0) throw new RecipeError(`${device.name}'s device is not <manufacturer>/<model>`);
      catalogue = this.resolved.catalogue.driving(device.device.slice(0, slash), device.device.slice(slash + 1)).timing;
      this.timings.set(device.name, catalogue);
    }
    const known = catalogue;
    const stated = device.timing ?? {};
    const one = <K extends 'pressMinRepeats' | 'interKeyDelay' | 'interDeviceDelay' | 'inputDelay'>(member: K): SettingAnswer<number> =>
      (stated[member] !== undefined ? { value: stated[member]!, isDefault: false } : { value: known[member], isDefault: true });
    const powerOn = stated.powerOnDelay !== undefined ? { value: stated.powerOnDelay, isDefault: false }
      : known.powerOnDelay !== undefined ? { value: known.powerOnDelay, isDefault: true } : undefined;
    return {
      pressMinRepeats: one('pressMinRepeats'),
      interKeyDelay: one('interKeyDelay'),
      interDeviceDelay: one('interDeviceDelay'),
      ...(powerOn === undefined ? {} : { powerOnDelay: powerOn }),
      inputDelay: one('inputDelay'),
    };
  }

  /** How a device's command is sent: the device's settings, and the document's tuning of that one command where it states one. */
  sendingOf(device: RecipeDevice, command: string): SendingAnswer {
    const own = device.commands !== undefined && Object.hasOwn(device.commands, command) ? device.commands[command]!.sending : undefined;
    const theirs = (value: number | undefined): SettingAnswer<number> | undefined => (value === undefined ? undefined : { value, isDefault: false });
    const tuned: CommandTuningAnswer | undefined = own === undefined ? undefined : {
      ...(own.copies === undefined ? {} : { copies: theirs(own.copies)! }),
      ...(own.holdMs === undefined ? {} : { holdMs: theirs(own.holdMs)! }),
      ...(own.heldDelayMs === undefined ? {} : { heldDelayMs: theirs(own.heldDelayMs)! }),
      ...(own.heldPaceMs === undefined ? {} : { heldPaceMs: theirs(own.heldPaceMs)! }),
      ...(own.leadInMs === undefined ? {} : { leadInMs: theirs(own.leadInMs)! }),
    };
    return { settings: this.settingsOf(device), ...(tuned === undefined ? {} : { command: tuned }) };
  }

  /**
   * One of an activity's sequences by its name, with its steps, `RecipeActivity.sequences`. The reader refuses a key
   * naming a sequence the activity does not have, so one is always found for a document that reads.
   */
  sequenceOf(activity: RecipeActivity | undefined, name: string, where: string): SequenceAnswer {
    const own = activity?.sequences?.find((one) => one.name === name);
    if (own === undefined) throw new RecipeError(`${where} runs the sequence ${name}, which is not one of the activity's`);
    return {
      ...(own.id === undefined ? {} : { id: own.id }),
      name,
      steps: own.steps.map((step): SequenceStepAnswer => ('pause' in step ? { pause: step.pause } : { device: this.idOf(step.device, where), command: step.command })),
    };
  }

  /** One resolved press as a question answers it. */
  pressOf(owner: Owner, found: ResolvedKey): PressAnswer {
    const common = {
      press: found.press,
      ...(found.label === undefined ? {} : { label: found.label }),
      isDefault: found.isDefault,
    };
    const where = `${'device' in owner ? `device ${owner.device}` : `activity ${owner.activity}`}'s ${found.key} key`;
    const action = found.action;
    if ('nothing' in action) return { ...common, action: { nothing: true } };
    if ('sequence' in action) {
      const activity = 'activity' in owner ? activityOf(this.document, owner.activity) : undefined;
      return { ...common, action: { sequence: action.sequence }, sequence: this.sequenceOf(activity, action.sequence, where) };
    }
    const id = this.idOf(action.device, where);
    const device = deviceOf(this.document, id);
    return { ...common, action: { device: id, command: action.command }, sending: this.sendingOf(device, action.command) };
  }

  /**
   * One place of an owner, every press it has. A place the owner's map does not bind answers no press and why; a
   * press asked for that the place does not have answers none, and says so.
   */
  keyOf(owner: Owner, place: MapPlace, found: ResolvedOwner, press?: RecipePress): KeyAnswer {
    const { keys } = found;
    // The owner copied, so no two answers, and no answer and the caller's own value, share an object.
    const base = { owner: { ...owner }, key: place.key, surface: place.surface };
    if (!binds(place, kindOf(owner))) {
      const why = place.boundBy === 'remote'
        ? place.why ?? 'no device\'s or activity\'s map binds this key'
        : `on a ${this.resolved.model} only ${place.boundBy === 'device' ? 'a device\'s own map' : 'an activity\'s map'} binds this key`;
      return { ...base, presses: [], why };
    }
    if (press !== undefined && !place.presses.includes(press)) {
      return { ...base, presses: [], why: `a ${this.resolved.model}'s ${place.key} has no ${press} press: not on this model` };
    }
    // A place the owner's map binds to something no press can state, a Harmony 300's or 350's power key or a favourite
    // channel, answers no press and says what it does.
    const unsaid = found.unsaid?.get(place.key);
    if (unsaid !== undefined) return { ...base, presses: [], why: unsaid };
    const presses = keys.filter((one) => one.key === place.key && (press === undefined || one.press === press)).map((one) => this.pressOf(owner, one));
    return { ...base, presses, ...(place.built ? {} : { why: place.why ?? 'a person\'s choice on this key is not built' }) };
  }

  /** One entry of a resolved screen as a question answers it. */
  entryOf(owner: Owner, entry: MapScreenEntry, isDefault: boolean): ScreenEntryAnswer {
    const where = `${'device' in owner ? `device ${owner.device}` : `activity ${owner.activity}`}'s screen`;
    if ('client' in entry) return { label: entry.label, client: entry.client, isDefault };
    if ('subscreen' in entry) return { subscreen: entry.subscreen, label: entry.subscreen, isDefault };
    if ('channel' in entry) {
      return {
        device: this.idOf(entry.device, where),
        channel: entry.channel,
        ...(entry.label === undefined ? {} : { label: entry.label }),
        isDefault,
      };
    }
    if ('sequence' in entry) {
      const activity = 'activity' in owner ? activityOf(this.document, owner.activity) : undefined;
      const id = activity?.sequences?.find((one) => one.name === entry.sequence)?.id;
      return { sequence: entry.sequence, ...(id === undefined ? {} : { id }), ...(entry.label === undefined ? {} : { label: entry.label }), isDefault };
    }
    return {
      device: this.idOf(entry.device, where),
      command: entry.command,
      ...(entry.label === undefined ? {} : { label: entry.label }),
      ...(entry.icon === undefined ? {} : { icon: entry.icon }),
      ...(entry.blank === undefined ? {} : { blank: entry.blank }),
      ...(entry.circle === undefined ? {} : { circle: entry.circle }),
      isDefault,
    };
  }
}

// ---------------------------------------------------------------------------------------------------
// Ids
// ---------------------------------------------------------------------------------------------------

/** The three kinds of thing the toolkit gives an id, and the letter each kind's ids start with. */
type IdKind = 'device' | 'activity' | 'sequence';
const ID_LETTERS: Readonly<Record<IdKind, string>> = { device: 'd', activity: 'a', sequence: 's' };
const ID_KINDS: readonly IdKind[] = ['device', 'activity', 'sequence'];

/** The number an id of the toolkit's form carries, a letter and a number, or undefined for an id written otherwise. */
function idNumber(kind: IdKind, id: string | undefined): number | undefined {
  const match = id === undefined ? null : new RegExp(`^${ID_LETTERS[kind]}([0-9]+)$`).exec(id);
  return match === null ? undefined : Number(match[1]);
}

/** Every id of a kind the document holds, a sequence's across every activity, since a sequence's id is the document's. */
function idsOf(document: Recipe, kind: IdKind): (string | undefined)[] {
  if (kind === 'device') return document.devices.map((one) => one.id);
  if (kind === 'activity') return document.activities.map((one) => one.id);
  return document.activities.flatMap((one) => (one.sequences ?? []).map((sequence) => sequence.id));
}

/**
 * The highest number an id of a kind has carried in the document: the one it records, `highestIds`, or a higher one an
 * id it holds carries. **Ids are never reused**: an application keeps ids in its selection and its undo,
 * and a Harmony Touch's documents key a device's favourites by the id its own follows, so a device added after one was
 * removed must not inherit the removed one's id and what was keyed by it. The toolkit counts from this, records it in
 * the document whenever it gives an id, `givenId`, and keeps it whenever a removal takes the highest away,
 * `keptHighest`. Counted from the document and nothing else, so the same change on the same document gives the same id,
 * which lets a test and an undo stack compare documents. An id is never taken from a name: a name changes.
 */
function highestOf(document: Recipe, kind: IdKind, ids = idsOf(document, kind)): number {
  let highest = document.highestIds?.[kind] ?? 0;
  for (const id of ids) highest = Math.max(highest, idNumber(kind, id) ?? 0);
  return highest;
}

/** The document recording `number` as the highest id of a kind given, where it records less. */
function withHighest(document: Recipe, kind: IdKind, number: number): Recipe {
  if (number <= (document.highestIds?.[kind] ?? 0)) return document;
  return { ...document, highestIds: { ...document.highestIds, [kind]: number } };
}

/** The next id of a kind, one more than the highest ever given, and the document recording it as given. */
function givenId(document: Recipe, kind: IdKind): { readonly id: string; readonly document: Recipe } {
  const number = highestOf(document, kind) + 1;
  return { id: `${ID_LETTERS[kind]}${number}`, document: withHighest(document, kind, number) };
}

/**
 * `after` recording every highest id `before` had and `after` no longer holds, so a removal never frees a number: the
 * device removed last leaves its number in `highestIds`, and the next device added takes the one after it.
 */
function keptHighest(before: Recipe, after: Recipe): Recipe {
  let out = after;
  for (const kind of ID_KINDS) {
    const was = highestOf(before, kind);
    if (was > highestOf(out, kind)) out = withHighest(out, kind, was);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------
// What the changes share
// ---------------------------------------------------------------------------------------------------

/**
 * Hold a document to having come through `create` or `open`: every device, activity and sequence has an id. A recipe
 * written by hand has none, and addressing its devices by position would give an address that moves with the next
 * change.
 */
function opened(document: Recipe): void {
  const device = document.devices.find((one) => one.id === undefined);
  if (device !== undefined) throw new RecipeError(`device ${device.name} has no id: a document comes through recipe.open or recipe.create`);
  const activity = document.activities.find((one) => one.id === undefined);
  if (activity !== undefined) throw new RecipeError(`activity ${activity.name} has no id: a document comes through recipe.open or recipe.create`);
  for (const one of document.activities) {
    const sequence = (one.sequences ?? []).find((s) => s.id === undefined);
    if (sequence !== undefined) throw new RecipeError(`activity ${one.name}'s sequence ${sequence.name} has no id: a document comes through recipe.open or recipe.create`);
  }
}

/** The activity with an id, or the refusal naming it. */
function activityOf(document: Recipe, id: ActivityId): RecipeActivity {
  const found = document.activities.find((one) => one.id === id);
  if (found === undefined) throw new ChangeRefused('unknown', { kind: 'activity', activity: id }, `the document holds no activity ${id}`);
  return found;
}

/** A sequence and the activity it belongs to. */
interface OwnedSequence {
  readonly activity: RecipeActivity;
  readonly sequence: RecipeSequence;
}

/** The sequence with an id and its activity, or the refusal naming it. A sequence's id is the document's, not its activity's. */
function sequenceOf(document: Recipe, id: SequenceId): OwnedSequence {
  for (const activity of document.activities) {
    const sequence = (activity.sequences ?? []).find((one) => one.id === id);
    if (sequence !== undefined) return { activity, sequence };
  }
  throw new ChangeRefused('unknown', { kind: 'sequence', sequence: id }, `the document holds no sequence ${id}`);
}

/** A sequence of one activity by its id: one of another activity's is refused as one this activity does not hold. */
function ownSequence(document: Recipe, activity: RecipeActivity, id: SequenceId): RecipeSequence {
  const { activity: owner, sequence } = sequenceOf(document, id);
  if (owner.id !== activity.id) {
    throw new ChangeRefused('unknown', { kind: 'sequence', sequence: id }, `the sequence ${sequence.name} is activity ${owner.name}'s, not activity ${activity.name}'s, and a sequence runs in its own activity`);
  }
  return sequence;
}

/**
 * Hold what a caller passed to being a record, an object that is not a list, or refuse it as `invalid` at `place`. An
 * application's types say so already; this is for what arrives untyped, a value read back from storage or sent across a
 * process boundary, which would otherwise end in a `TypeError` an application cannot tell from a fault of the toolkit.
 */
function given(value: unknown, what: string, place: Place): void {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new ChangeRefused('invalid', place, `what was given for ${what} is no record`);
}

/**
 * Hold an owner to naming exactly one device or one activity by its id, or refuse it as `invalid`: an owner stating
 * both would leave which map a key or a screen is in to the order the toolkit happens to test them in.
 */
function ownerGiven(owner: unknown): Owner {
  const whole: Place = { kind: 'document' };
  given(owner, 'an owner', whole);
  const stated = owner as Partial<Record<'device' | 'activity', unknown>>;
  const device = 'device' in stated;
  const activity = 'activity' in stated;
  if (device === activity) throw new ChangeRefused('invalid', whole, device ? 'an owner names both a device and an activity, and is one of the two' : 'an owner names neither a device nor an activity');
  const id = device ? stated.device : stated.activity;
  if (typeof id !== 'string') throw new ChangeRefused('invalid', whole, `an owner names its ${device ? 'device' : 'activity'} by no id`);
  return owner as Owner;
}

/** Hold what `remove` and `uses` are given to naming one device, one activity or one sequence by its id. */
function removable(what: unknown): void {
  const whole: Place = { kind: 'document' };
  given(what, 'what is removed', whole);
  const named = (['device', 'activity', 'sequence'] as const).filter((kind) => kind in (what as object));
  if (named.length !== 1 || typeof (what as Record<string, unknown>)[named[0]!] !== 'string') {
    throw new ChangeRefused('invalid', whole, 'what is removed names one device, one activity or one sequence by its id');
  }
}

/** A name a person gave something: text with something in it, as it stands and untrimmed, since a remote draws it as given. */
function named(value: unknown, what: string, place: Place = { kind: 'document' }): string {
  if (typeof value !== 'string' || value.trim() === '') throw new ChangeRefused('invalid', place, `${what} has no name`);
  return value;
}

/**
 * The commands a device's definition has, by name, before anything the document says of them: its carried
 * definition's, or where it carries none, those `archive` holds for its entry. Undefined where nothing says, a device
 * carrying no definition with no archive given or one the archive cannot answer for.
 */
function definedCommands(device: RecipeDevice, archive?: CatalogueSource): readonly string[] | undefined {
  let names: readonly string[] | undefined = device.definition?.commands.map((one) => one.name);
  if (names === undefined && archive !== undefined) {
    const slash = device.device.indexOf('/');
    try {
      const codeset = slash <= 0 ? undefined : archive.device(device.device.slice(0, slash), device.device.slice(slash + 1)).codeset;
      if (typeof codeset === 'string') names = archive.commands(codeset).map((one) => one.name);
    } catch {
      names = undefined;
    }
  }
  return names;
}

/**
 * The commands a device has, by name: its definition's, `definedCommands`, without those the document takes away,
 * `removedCommands`, and with those the document adds with a code of their own, `RecipeDevice.commands`. Undefined
 * where nothing says which the definition has: nothing is then said about a command of it rather than something wrong,
 * and the build, which is given a catalogue, refuses a command the device does not have.
 */
function knownCommands(device: RecipeDevice, archive?: CatalogueSource): ReadonlySet<string> | undefined {

  const names = definedCommands(device, archive);
  if (names === undefined) return undefined;

  const removed = removedCommands(device);
  const own = Object.entries(device.commands ?? {}).filter(([, one]) => one.code !== undefined).map(([name]) => name);

  return new Set([...names.filter((name) => !removed.has(name)), ...own]);

}

/** Refuse a command a device does not have, where the document says which it has; `id` is the device's id. */
function commandKnown(device: RecipeDevice, id: DeviceId, command: unknown): string {
  if (typeof command !== 'string' || command === '') throw new ChangeRefused('invalid', { kind: 'device', device: id }, `a command of ${device.name} is named by no name`);
  if (knownCommands(device)?.has(command) === false) {
    // A command the person took away is named as such, so the person is told how to have it back.
    const why = removedCommands(device).has(command)
      ? `${device.name}'s ${command} is taken away, and 'original' gives it back`
      : `${device.name} has no command ${command}`;
    throw new ChangeRefused('unknown', { kind: 'command', device: id, command }, why);
  }
  return command;
}

/**
 * **A device's inputs as the document has them**: the person's, `RecipeDevice.inputs`, member by member over its
 * carried definition's, through the one reading of the two together, `inputsOver`. The definition's are left out
 * where it carries none or states them in a form the reader of the catalogue's records does not take; undefined where
 * neither says anything.
 */
function inputsOfDevice(device: RecipeDevice): Partial<DeviceInputs> | undefined {

  let catalogue: DeviceInputs | undefined;
  try {
    catalogue = device.definition === undefined ? undefined : deviceDriving(device.definition.record).inputs;
  } catch {
    catalogue = undefined;
  }

  return inputsOver(catalogue, device.inputs);

}

/**
 * The names of the inputs a device has, `inputsOfDevice`'s list, or undefined where nothing states a list, in which
 * case nothing is said about an input rather than something wrong.
 */
function inputNames(device: RecipeDevice): ReadonlySet<string> | undefined {
  const list = inputsOfDevice(device)?.list;
  return list === undefined ? undefined : new Set(list.map((one) => one.name));
}

/**
 * **The activities a change leaves switching `device` to an input it does not have**, each an effect, `missing`, at
 * the activity's device, the place the check lists it at too: an activity's choice of input stays the person's, and
 * `check` lists it until they choose again. Only what the change did: an input that was unknown before is not said
 * again, and nothing is said where nothing states the device's inputs after it.
 */
function inputsMissing(
  before: RecipeDevice,
  after: RecipeDevice,
  document: Recipe,
): Effect[] {

  const was = inputNames(before);
  const now = inputNames(after);
  if (now === undefined) return [];

  return document.activities.flatMap((activity): Effect[] => {
    const used = activity.devices.find((one) => one.device === after.name);
    if (used?.input === undefined || now.has(used.input) || was?.has(used.input) === false) return [];

    return [{
      place: { kind: 'activity-device', activity: activity.id!, device: after.id! },
      effect: 'missing',
      message: `activity ${activity.name} switches ${after.name} to ${used.input}, which is not one of its inputs now`,
    }];
  });

}

/**
 * What every change asks of a document before it touches it: that it came through `create` or `open`, so everything
 * in it has an address. **Every field of version 2 is followed by every change**, through a rename, a
 * removal and the ids given, so no document is refused for stating one; and a document carrying a Harmony Touch's own
 * block of the earlier form never gets here, since the reader refuses it and names its converter.
 */
function changeable(document: Recipe): void {
  opened(document);
}

/**
 * An activity's devices as the recipe states them, from the ids a caller gave: each a device of the document, named
 * once, with roles an activity has. An input is not judged here: whether a device has it is the check's to say, so
 * an activity can be put together before every choice is made.
 */
function chosenDevices(document: Recipe, activity: string, choices: readonly ActivityDeviceChoice[]): RecipeActivity['devices'] {
  const seen = new Set<DeviceId>();
  return choices.map((choice) => {
    const device = deviceOf(document, choice.device);
    if (seen.has(choice.device)) {
      throw new ChangeRefused('invalid', { kind: 'device', device: choice.device }, `activity ${activity} names ${device.name} twice`);
    }
    seen.add(choice.device);
    for (const role of choice.roles) {
      if (!(ACTIVITY_ROLE_NAMES as readonly string[]).includes(role)) {
        throw new ChangeRefused('invalid', { kind: 'device', device: choice.device }, `activity ${activity} gives ${device.name} a role ${String(role)} no activity has`);
      }
    }
    // The recipe names a device by its name underneath, which is why a rename has to follow every reference.
    return { device: device.name, ...(choice.input === undefined ? {} : { input: choice.input }), roles: [...choice.roles] };
  });
}

/** The key place a key's choice is at, with its press where not the short one. */
const keyPlace = (owner: Owner, key: RecipeKey): Place => ({ kind: 'key', owner, key: key.key, ...(key.press === undefined ? {} : { press: key.press }) });

/** A place of a sequence, or of its activity where the sequence has no id to name it by, which `opened` rules out. */
const sequencePlace = (activity: RecipeActivity, sequence: RecipeSequence, step?: number): Place => (sequence.id === undefined
  ? { kind: 'activity', activity: activity.id! }
  : step === undefined ? { kind: 'sequence', sequence: sequence.id } : { kind: 'sequence-step', sequence: sequence.id, step });

/**
 * The lists of steps one state states, each by its name for a sentence: `state Picture next`, and the steps a value is
 * reached by named by the value, with the way's number where the value is reached more than one way. A state that is
 * not one, as a caller may pass before the reader has held it to its shape, names no steps here.
 */
function stateListsOf(name: string, state: unknown): [string, readonly DriveStep[] | undefined][] {

  if (state === null || typeof state !== 'object') return [];

  // An object a caller passed, read for the members a sentence and a step need; the reader holds the rest.
  const one = state as Partial<DeviceState>;
  const values: readonly unknown[] = Array.isArray(one.values) ? one.values : [];
  const reached = values.flatMap((entry): [string, readonly DriveStep[] | undefined][] => {
    if (entry === null || typeof entry !== 'object') return [];

    const value = entry as Partial<DeviceStateValue>;
    const ways: readonly unknown[] = Array.isArray(value.select) ? value.select : [];

    return ways.flatMap((way, w): [string, readonly DriveStep[] | undefined][] => {
      if (way === null || typeof way !== 'object') return [];

      const which = ways.length > 1 ? `, way ${w + 1}` : '';

      return [[`state ${name} value ${String(value.name)}${which}`, (way as Partial<DeviceStateSelect>).steps]];
    });
  });

  return [
    ...(['next', 'previous', 'start', 'finish'] as const)
      .map((member): [string, readonly DriveStep[] | undefined] => [`state ${name} ${member}`, one[member]]),
    ...reached,
  ];

}

/**
 * The lists of steps a device's power, channel tuning, inputs and states state, each by its name for a sentence: the
 * steps an input is reached by are named by the input, a state's as `stateListsOf` names them. A list of inputs that is
 * not one, as a caller may pass before the reader has held it to its shape, names no steps here and is refused by the
 * reader.
 */
function driveListsOf(device: RecipeDevice): [string, readonly DriveStep[] | undefined][] {

  const listed: readonly unknown[] = Array.isArray(device.inputs?.list) ? device.inputs.list : [];
  const states: object = device.states !== null && typeof device.states === 'object' ? device.states : {};
  const reached = listed.flatMap((one): [string, readonly DriveStep[] | undefined][] => {
    if (one === null || typeof one !== 'object') return [];

    // An object a caller passed, read for the two members a sentence and a step need; the reader holds the rest.
    const input = one as Partial<DeviceInput>;

    return [[`input ${String(input.name)}`, input.commands]];
  });

  return [
    ...(['on', 'off', 'toggle', 'onReset'] as const).map((member): [string, readonly DriveStep[] | undefined] => [`power ${member}`, device.power?.[member]]),
    ...(['start', 'finish', 'greaterTen', 'greaterHundred'] as const)
      .map((member): [string, readonly DriveStep[] | undefined] => [`channel tuning ${member}`, device.channelTuning?.[member]]),
    ...(['next', 'previous', 'start', 'finish'] as const)
      .map((member): [string, readonly DriveStep[] | undefined] => [`inputs ${member}`, device.inputs?.[member]]),
    ...reached,
    ...Object.entries(states).flatMap(([name, state]) => stateListsOf(name, state)),
  ];

}

/** One place a document names a device's command, `commandUses`. */
interface CommandUse {
  readonly place: Place;
  /** The device by its name in the document, and the command by its name. */
  readonly device: string;
  readonly command: string;
  /** In words, for a sentence: `activity Watch TV's VolumeUp key`. */
  readonly where: string;
  /** A key's choice, which the check judges with the key, or any other use. */
  readonly kind: 'key' | 'other';
}

/**
 * **Every place a document names a device's command**: a key's choice in any map, an entry of any screen, a step of a
 * sequence, a step at an activity's start or end, and a step of a device's own power or channel tuning. The one walk
 * `refreshDevice` reports from, `setDeviceCommand` refuses a removal by, and `check` holds to each device's commands,
 * so the three cannot disagree about where a command is used.
 */
function commandUses(document: Recipe): CommandUse[] {
  const out: CommandUse[] = [];
  const keysOf = (owner: Owner, keys: readonly RecipeKey[] | undefined, what: string): void => {
    for (const key of keys ?? []) {
      if ('device' in key.action) out.push({ place: keyPlace(owner, key), ...key.action, where: `${what}'s ${key.key} key`, kind: 'key' });
    }
  };
  // On the owner's screen and on its subscreens alike.
  const screenOf = (owner: Owner, of: { readonly screen?: readonly RecipeScreenItem[]; readonly subscreens?: readonly RecipeSubscreen[] }, what: string): void => {
    for (const { item, subscreen, at } of screenAndSubscreenEntries(of)) {
      // A channel's entry sends the device's digits, which no command of the document names.
      if (!('device' in item) || isChannelEntry(item)) continue;
      out.push({
        place: { kind: 'screen-item', owner, item: at, ...stated('subscreen', subscreen) },
        device: item.device,
        command: item.command,
        where: subscreen === undefined ? `${what} screen entry ${at + 1}` : `${what} subscreen ${subscreen}'s entry ${at + 1}`,
        kind: 'other',
      });
    }
  };
  for (const device of document.devices) {
    const owner: Owner = { device: device.id! };
    keysOf(owner, device.keys, `${device.name}'s own map`);
    screenOf(owner, device, `${device.name}'s own`);
    for (const [list, steps] of driveListsOf(device)) {
      for (const step of steps ?? []) {
        if (step.kind === 'send' || step.kind === 'hold') {
          out.push({ place: { kind: 'command', device: device.id!, command: step.command }, device: device.name, command: step.command, where: `${device.name}'s ${list}`, kind: 'other' });
        }
      }
    }
  }
  for (const activity of document.activities) {
    const owner: Owner = { activity: activity.id! };
    screenOf(owner, activity, `activity ${activity.name}'s`);
    keysOf(owner, activity.keys, `activity ${activity.name}`);
    for (const sequence of activity.sequences ?? []) {
      sequence.steps.forEach((step, k) => {
        if ('device' in step) out.push({ place: sequencePlace(activity, sequence, k), ...step, where: `activity ${activity.name}'s sequence ${sequence.name}, step ${k + 1}`, kind: 'other' });
      });
    }
    for (const when of ['start', 'end'] as const) {
      (activity[when] ?? []).forEach((step, k) => {
        if ('command' in step) out.push({ place: { kind: 'step', activity: activity.id!, when, step: k }, ...step, where: `activity ${activity.name}'s ${when} step ${k + 1}`, kind: 'other' });
      });
    }
  }
  return out;
}

/**
 * One place a device or a sequence is named, and what kind of mention it is, which is what a removal does about it:
 * a key's choice, a part in an activity, a place in a power order, an entry of a screen, a sequence of an activity's
 * own, a key, entry or extra step running a sequence that goes,
 * an extra step at a start or an end, the favourites, a role of an activity that no device of it has once the
 * device is gone, and the mark and the opening screen of the activity that showed the device's favourites.
 */
interface Mention {
  readonly place: Place;
  readonly kind:
    | 'key'
    | 'part'
    | 'role'
    | 'order'
    | 'screen'
    | 'sequence'
    | 'runs'
    | 'activity-step'
    | 'favourites'
    | 'shown'
    | 'opening';
  /** In words, for an effect's sentence: `activity Watch TV's VolumeUp key`. */
  readonly where: string;
  /** For a sequence: whether it goes, having no step left that sends a command. */
  readonly goes?: boolean;
}

/**
 * Everywhere an activity runs one of its sequences, by the sequence's name: a key, and where `entries` is set an entry
 * of its screen and a step at its start or end.
 */
function runsOf(activity: RecipeActivity, name: string, entries: boolean): Mention[] {
  const owner: Owner = { activity: activity.id! };
  const found: Mention[] = [];
  if (entries) {
    for (const { item, subscreen, at } of screenAndSubscreenEntries(activity)) {
      if (!('sequence' in item) || item.sequence !== name) continue;
      const on = subscreen === undefined ? 'screen' : `subscreen ${subscreen}'s`;
      found.push({ place: { kind: 'screen-item', owner, item: at, ...stated('subscreen', subscreen) }, kind: 'runs', where: `activity ${activity.name}'s ${on} entry ${at + 1}, which runs ${name},` });
    }
    for (const when of ['start', 'end'] as const) {
      (activity[when] ?? []).forEach((step, k) => {
        if ('sequence' in step && step.sequence === name) {
          found.push({ place: { kind: 'step', activity: activity.id!, when, step: k }, kind: 'runs', where: `activity ${activity.name}'s ${when} step ${k + 1}, which runs ${name},` });
        }
      });
    }
  }
  for (const key of activity.keys ?? []) {
    if ('sequence' in key.action && key.action.sequence === name) {
      found.push({ place: keyPlace(owner, key), kind: 'runs', where: `activity ${activity.name}'s ${key.key} key, which runs ${name},` });
    }
  }
  return found;
}

/**
 * **The roles an activity loses in a change of its devices**: every role a device of `before` had that no device of
 * `after` has, once each, in the order `before` lists them, with the device that had it (the first, where two had).
 * The one reading of a role left with no device, which a removal of a device and `setActivity` both report, so the two
 * say the same thing of the same loss.
 *
 * **A role is the document's**, Logitech's word for what a device does in an activity, `ActivityRoleName`, and the same
 * on every model. **It is never required**: an activity with no device for the volume may be just what a
 * person wants, so this is said as an effect, a fact a person may want to know, and never as a problem. What a model's
 * remote then does, such as an activity's volume keys sending nothing where a family follows the volume role for them,
 * is the family's, and what it does to the keys is the attention mark's to say, `attentionOf`. A device with no role, a
 * pass through device, takes no role with it when it goes.
 */
function rolesLeft(before: RecipeActivity['devices'], after: RecipeActivity['devices']): { readonly role: ActivityRoleName; readonly device: string }[] {
  const kept = new Set(after.flatMap((used) => used.roles));
  const left: { role: ActivityRoleName; device: string }[] = [];
  for (const used of before) {
    for (const role of used.roles) {
      if (!kept.has(role) && !left.some((one) => one.role === role)) left.push({ role, device: used.device });
    }
  }
  return left;
}

/** The sentence for a role no device of an activity has any more, which a removal and `setActivity` both say. */
const roleLeftMessage = (where: string, device: string): string => `${where} was ${device}'s, and no device of the activity has it now`;

/**
 * **Every press of each activity named whose answer differs between two documents**: every press of the
 * activity's map that does one thing in `before` and another in `after`, with both. Read off the resolved maps of the
 * two documents, `resolveMaps`, the maps the build binds by and the questions answer from, so what is listed is
 * exactly what a person asking `keys` would see change: a key that sent the removed device's command, and as much a
 * default that followed a role to another device, or a sequence that went with the device's last step.
 *
 * **Undefined, with why, where the keys cannot be known**: the model's family states no maps yet, or a device's
 * commands cannot be read, a definition neither carried nor in the archive given. An activity whose keys are known and
 * none changed answers an empty list.
 *
 * **And each device named, in `deviceKeys`**: the presses of its own map, device mode's, read the same way, for a
 * change to a device's own commands, which its default keys follow.
 */
function pressesChanged(
  before: Recipe,
  after: Recipe,
  activities: readonly ActivityId[],
  sources: QuestionSources | undefined,
  devices: readonly DeviceId[] = [],
): {
  readonly keys: ReadonlyMap<ActivityId, RecipeAttentionKey[]>;
  readonly deviceKeys: ReadonlyMap<DeviceId, RecipeAttentionKey[]>;
} | { readonly why: string } {
  let found: ModelMaps | undefined;
  try {
    found = mapsOfModel(before.model);
  } catch (error) {
    if (error instanceof NoFamilyError) return { why: `no family serves the ${before.model.name} yet` };
    throw error;
  }
  // The sentence ends up in an activity's mark, which an application shows a person: it names no requirement number.
  if (found === undefined) return { why: `the keys of a ${before.model.name} are not built yet` };
  const { skin, maps } = found;
  let was: ResolvedMaps;
  let now: ResolvedMaps;
  try {
    was = resolveMaps(maps, skin, before, carriedCatalogue(before, sources?.archive) ?? NO_CATALOGUE);
    now = resolveMaps(maps, skin, after, carriedCatalogue(after, sources?.archive) ?? NO_CATALOGUE);
  } catch (error) {
    // A device whose commands cannot be read stops every map, `resolveMaps` says why, and the questions stop on it too;
    // a change never does, so the answer names no key and says why in the reader's words, or plainly where the error
    // came from deeper than the reader, a definition whose codes the catalogue cannot read.
    return { why: error instanceof RecipeError ? error.message : 'the commands of the document\'s devices could not be read' };
  }
  const same = (a: RecipeKeyAction, b: RecipeKeyAction): boolean => JSON.stringify(a) === JSON.stringify(b);
  const NOTHING: RecipeKeyAction = { nothing: true };
  /** The presses of one owner's map that answer otherwise after than before. */
  const diff = (old: readonly ResolvedKey[], fresh: readonly ResolvedKey[]): RecipeAttentionKey[] => {
    const changed: RecipeAttentionKey[] = [];
    // Every press either side answers, in the order the map before lists them and then any only the map after has.
    const presses = [...old, ...fresh.filter((one) => !old.some((other) => other.key === one.key && other.press === one.press))];
    for (const { key, press } of presses) {
      const then = old.find((one) => one.key === key && one.press === press)?.action ?? NOTHING;
      const after_ = fresh.find((one) => one.key === key && one.press === press)?.action ?? NOTHING;
      if (!same(then, after_)) changed.push({ key, press, was: then, now: after_ });
    }
    return changed;
  };
  const keys = new Map<ActivityId, RecipeAttentionKey[]>();
  for (const id of activities) {
    const before = was.activities.find((one) => one.id === id)?.keys ?? [];
    const after = now.activities.find((one) => one.id === id)?.keys ?? [];
    keys.set(id, diff(before, after));
  }
  // A device's own map, device mode's, where the change is to the device itself and its default keys may follow.
  const deviceKeys = new Map<DeviceId, RecipeAttentionKey[]>();
  for (const id of devices) {
    const before = was.devices.find((one) => one.id === id)?.keys ?? [];
    const after = now.devices.find((one) => one.id === id)?.keys ?? [];
    deviceKeys.set(id, diff(before, after));
  }
  return { keys, deviceKeys };
}

/** A press as a sentence names it: the key alone for a short press, with the press otherwise, `Guide held`. */
const pressWords = (key: { readonly key: string; readonly press: RecipePress }): string => (key.press === 'short' ? key.key : `${key.key} ${key.press}`);

/** A list in words: `A`, `A and B`, `A, B and C`. */
const listed = (items: readonly string[]): string => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)!}`);

/** What a press does, in words: a device's command, a sequence, or nothing. */
const actionWords = (action: RecipeKeyAction): string => ('device' in action ? `${action.device}'s ${action.command}`
  : 'sequence' in action ? `the sequence ${action.sequence}` : 'nothing');

/**
 * What changed presses do now, in words: those that send nothing first, then each that sends something else; empty
 * where no press changed.
 */
function changedWords(keys: readonly RecipeAttentionKey[]): string {
  const nothing = keys.filter((one) => 'nothing' in one.now).map(pressWords);
  const elsewhere = keys.filter((one) => !('nothing' in one.now)).map((one) => `${pressWords(one)} sends ${actionWords(one.now)}`);
  return [
    ...(nothing.length === 0 ? [] : [`${listed(nothing)} ${nothing.length === 1 ? 'sends' : 'send'} nothing now`]),
    ...(elsewhere.length === 0 ? [] : [`${listed(elsewhere)} instead`]),
  ].join(', and ');
}

/**
 * The sentence of a removal's reason, `RecipeAttention.message`: the device removed, and then which presses of the
 * activity do otherwise now, that none does, or, where the keys are not known, why.
 */
function attentionMessage(device: string, keys: readonly RecipeAttentionKey[] | undefined, why?: string): string {
  const what = `${device} was removed`;
  if (keys === undefined) return `${what}, and what the activity's keys do now is not known, since ${why ?? 'nothing says'}`;
  if (keys.length === 0) return `${what}, and no key of the activity does otherwise now`;
  return `${what}; of the activity's keys, ${changedWords(keys)}`;
}

/**
 * **The mark a removal of a device sets**: for each activity that used `device`, a reason, `RecipeAttention`,
 * with every press of the activity whose answer the removal changed, and the effect that tells a person, at the
 * activity's mark. Every activity that used the device is marked, whether or not a key changed, since the removal of a
 * device it used is worth a look; `after` is the document the removal makes, its activities given the reasons here.
 */
function withAttention(
  before: Recipe, after: Recipe, device: string, activities: readonly ActivityId[], sources: QuestionSources | undefined,
): { readonly document: Recipe; readonly effects: Effect[] } {
  if (activities.length === 0) return { document: after, effects: [] };
  const changed = pressesChanged(before, after, activities, sources);
  const effects: Effect[] = [];
  const marked = after.activities.map((activity) => {
    if (!activities.includes(activity.id!)) return activity;
    const keys = 'keys' in changed ? changed.keys.get(activity.id!) ?? [] : undefined;
    const reason: RecipeAttention = {
      happened: 'device-removed', device, ...(keys === undefined ? {} : { keys }),
      message: attentionMessage(device, keys, 'why' in changed ? changed.why : undefined),
    };
    effects.push({ place: { kind: 'attention', activity: activity.id! }, effect: 'changed', message: `activity ${activity.name} needs attention: ${reason.message}` });
    return { ...activity, attention: [...(activity.attention ?? []), reason] };
  });
  return { document: { ...after, activities: marked }, effects };
}

/**
 * **The presses a change of an activity itself made otherwise**, as effects, one per press at the key's place: what a
 * person changing the activity's devices or roles through `setActivity` is told, in place of a mark, since that person is
 * looking at the activity. The same reading a removal's mark takes, `pressesChanged`; nothing where the keys are not
 * known, which `keys` then answers not built itself.
 */
function pressEffects(before: Recipe, after: Recipe, activity: RecipeActivity, sources: QuestionSources | undefined): Effect[] {
  const changed = pressesChanged(before, after, [activity.id!], sources);
  if (!('keys' in changed)) return [];
  return (changed.keys.get(activity.id!) ?? []).map((one): Effect => ({
    place: { kind: 'key', owner: { activity: activity.id! }, key: one.key, press: one.press }, effect: 'changed',
    message: `activity ${activity.name}'s ${pressWords(one)} sent ${actionWords(one.was)} and sends ${actionWords(one.now)} now`,
  }));
}

/** Whether a step sends to a device of that name, a command or a channel tuned through it. */
const sendsTo = (step: object, name: string): boolean => 'device' in step && (step as { device: string }).device === name;

/**
 * **Everywhere a document names a device**, other than the device itself: the one walk both `uses` and `remove` take,
 * so what a removal says it will touch and what it touches cannot differ. A sequence that sends only to this device
 * among its commands goes with it, and so then does everything that runs that sequence, which is listed too.
 */
function mentionsOf(document: Recipe, device: RecipeDevice): Mention[] {
  const found: Mention[] = [];
  const name = device.name;
  const keysOf = (owner: Owner, keys: readonly RecipeKey[] | undefined, what: string): void => {
    for (const key of keys ?? []) {
      if ('device' in key.action && key.action.device === name) found.push({ place: keyPlace(owner, key), kind: 'key', where: `${what}'s ${key.key} key` });
    }
  };
  for (const other of document.devices) {
    if (other.id === device.id) continue;
    keysOf({ device: other.id! }, other.keys, `${other.name}'s own map`);
    for (const { item, subscreen, at } of screenAndSubscreenEntries(other)) {
      if (isSubscreenEntry(item) || item.device !== name) continue;
      found.push({
        place: { kind: 'screen-item', owner: { device: other.id! }, item: at, ...stated('subscreen', subscreen) },
        kind: 'screen',
        where: subscreen === undefined ? `${other.name}'s own screen` : `${other.name}'s subscreen ${subscreen}`,
      });
    }
  }
  for (const activity of document.activities) {
    const owner: Owner = { activity: activity.id! };
    if (activity.devices.some((used) => used.device === name)) {
      found.push({ place: { kind: 'activity-device', activity: activity.id!, device: device.id! }, kind: 'part', where: `activity ${activity.name}` });
      // Each role the device had that no other device of the activity has: the activity keeps its devices' other
      // roles, and a person is told which one has no device left, beside the part it names.
      for (const { role } of rolesLeft(activity.devices, activity.devices.filter((used) => used.device !== name))) {
        found.push({ place: { kind: 'role', activity: activity.id!, role }, kind: 'role', where: `activity ${activity.name}'s role ${role}` });
      }
    }
    if (activity.powerOrder?.includes(name) === true) {
      found.push({ place: { kind: 'power-order', activity: activity.id!, device: device.id! }, kind: 'order', where: `activity ${activity.name}'s power order` });
    }
    for (const { item, subscreen, at } of screenAndSubscreenEntries(activity)) {
      // A sequence entry names the activity's own sequence and no device; its steps are the sequence's, below.
      if (!('device' in item) || item.device !== name) continue;
      found.push({
        place: { kind: 'screen-item', owner, item: at, ...stated('subscreen', subscreen) },
        kind: 'screen',
        where: subscreen === undefined ? `activity ${activity.name}'s screen` : `activity ${activity.name}'s subscreen ${subscreen}`,
      });
    }
    for (const sequence of activity.sequences ?? []) {
      if (!sequence.steps.some((step) => sendsTo(step, name))) continue;
      const goes = !sequence.steps.some((step) => 'device' in step && step.device !== name);
      found.push({ place: sequencePlace(activity, sequence), kind: 'sequence', where: `activity ${activity.name}'s sequence ${sequence.name}`, goes });
      if (goes) found.push(...runsOf(activity, sequence.name, true));
    }
    for (const when of ['start', 'end'] as const) {
      (activity[when] ?? []).forEach((step, k) => {
        if (sendsTo(step, name)) found.push({ place: { kind: 'step', activity: activity.id!, when, step: k }, kind: 'activity-step', where: `activity ${activity.name}'s ${when} step ${k + 1}` });
      });
    }
    keysOf(owner, activity.keys, `activity ${activity.name}`);
  }
  const channels = (document.favourites ?? []).find((one) => one.device === name)?.channels.length;
  if (channels !== undefined) {
    const counted = channels === 0 ? 'no favourite channels' : `${channels} favourite ${channels === 1 ? 'channel' : 'channels'}`;
    found.push({ place: { kind: 'favourite', device: device.id!, favourite: 0 }, kind: 'favourites', where: counted });
  }
  // The activity showing the favourite channels of the device it changes channels with, where that is this device:
  // the device's favourites go with it, so the activity shows none and its mark goes; and where it opens
  // on the screen of the favourites, it opens on its default screen.
  found.push(...favouritesShownMentions(document, device));
  return found;
}

/**
 * **The activity showing the favourite channels**, the one reading of the mark every change asks: `favouritesShownBy`
 * over the activities that take part, as every build reads it, `recipeToBuild`. A mark on an activity switched off or
 * with no device changing channels shows nothing, so nothing is said of it as showing them.
 */
function favouritesShower(document: Recipe): RecipeActivity | undefined {
  const taking = activitiesTakingPart(document);
  return taking[favouritesShownBy(taking)];
}

/** The mark and the opening screen of the activity whose favourites go with `device`, `mentionsOf`'s last part. */
function favouritesShownMentions(document: Recipe, device: RecipeDevice): Mention[] {
  const shown = favouritesShower(document);
  if (shown === undefined) return [];

  const left = { ...shown, devices: shown.devices.filter((used) => used.device !== device.name) };
  if (changesChannels(left)) return [];

  const place: Place = { kind: 'activity', activity: shown.id! };
  const found: Mention[] = [{ place, kind: 'shown', where: `activity ${shown.name}` }];
  const screen = favouritesScreenOf(document.model);
  if (screen !== undefined && shown.opensOn === screen) found.push({ place, kind: 'opening', where: `activity ${shown.name}` });

  return found;

}

/** The opening screen that shows the favourite channels on a model, `FamilyMaps.favouritesScreen`, if its family names one. */
function favouritesScreenOf(model: RecipeModel): string | undefined {
  try {
    return mapsOfModel(model)?.maps.favouritesScreen;
  } catch (error) {
    if (error instanceof NoFamilyError) return undefined;
    throw error;
  }
}

/**
 * **What removing an activity touches beyond itself**, the one walk `uses` and `remove` take for an activity: nothing
 * names an activity, its sequences and everything running them go with it, and only its mark on the favourite channels
 * is the document's, `RecipeActivity.favourites`. The activity showing them, `favouritesShower`, leaves them shown by
 * none, since nothing moves them to another, so a person is told, at the document, since the mark has no
 * place of its own; a mark that showed nothing goes with its activity unsaid.
 */
function activityMentions(document: Recipe, activity: RecipeActivity): Mention[] {
  if (favouritesShower(document)?.id !== activity.id) return [];
  return [{
    place: { kind: 'document' },
    kind: 'favourites',
    where: `activity ${activity.name} showed the favourite channels, and no activity shows them now`,
  }];
}

/**
 * The names of the document's protocol definitions a device's carried commands are written in, by the one reading
 * of which definition a command's code names, `catalogueProtocol`. None for a device that carries no definition.
 */
function protocolsOf(document: Recipe, device: RecipeDevice): Set<string> {
  const held = new Map((document.protocols ?? []).map((one) => [String(one['name']), one as unknown as ArchiveProtocol]));
  const names = new Set<string>();
  for (const command of device.definition?.commands ?? []) {
    const found = catalogueProtocol(command.keycode, held);
    if (found !== undefined) names.add(found.name);
  }
  return names;
}

/**
 * The document's protocol definitions after a device's definition changed or went: `before`'s, without those only
 * `gone` was written in, unless a device of `after` is written in them. One the document held for no device of its own
 * is left alone. Absent where none is left.
 */
function protocolsAfter(before: Recipe, gone: RecipeDevice, after: Recipe): Recipe['protocols'] {
  const theirs = protocolsOf(before, gone);
  const needed = new Set(after.devices.flatMap((one) => [...protocolsOf(after, one)]));
  const written = after.protocols?.filter((one) => !theirs.has(String(one['name'])) || needed.has(String(one['name'])));
  return written === undefined || written.length === 0 ? undefined : written;
}

/** A list with the item at one position put at another, both counted from 0, or the refusal naming the position. */
function moved<T>(list: readonly T[], from: number, to: number, place: Place, what: string): T[] {
  if (!Number.isInteger(to) || to < 0 || to >= list.length) {
    throw new ChangeRefused('invalid', place, `${what} cannot go to position ${String(to)}: there are ${list.length}`);
  }
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

/** The document with one device replaced, by id. */
function withDevice(document: Recipe, device: RecipeDevice): Recipe {
  return { ...document, devices: document.devices.map((one) => (one.id === device.id ? device : one)) };
}

/** The document with one activity replaced, by id. */
function withActivity(document: Recipe, activity: RecipeActivity): Recipe {
  return { ...document, activities: document.activities.map((one) => (one.id === activity.id ? activity : one)) };
}

/** An object without the members named, so a field given back to its default leaves nothing behind. */
function without<T extends object, K extends keyof T>(value: T, ...members: K[]): Omit<T, K> {
  const out = { ...value };
  for (const member of members) delete out[member];
  return out;
}

/** A member set where `value` is given and absent where not: the recipe states a person's choice and nothing else. */
const stated = <K extends string, V>(member: K, value: V | undefined): { [P in K]?: V } => (value === undefined ? {} : { [member]: value } as { [P in K]?: V });

/**
 * **An owner's screen and its subscreens with each entry passed through `each`**, an entry it answers undefined for taken
 * out, so a change that follows or settles an entry reaches it wherever a person put it. A screen or a subscreen left
 * empty stays, since a person states each whole.
 */
function overEntries<Item>(
  owner: { readonly screen?: readonly Item[]; readonly subscreens?: readonly RecipeSubscreen<Item>[] },
  each: (item: Item) => Item | undefined,
): { screen?: readonly Item[]; subscreens?: readonly RecipeSubscreen<Item>[] } {

  const over = (items: readonly Item[]): Item[] => items.flatMap((one) => {
    const next = each(one);
    return next === undefined ? [] : [next];
  });

  return {
    ...stated('screen', owner.screen === undefined ? undefined : over(owner.screen)),
    ...stated('subscreens', owner.subscreens?.map((subscreen) => ({ ...subscreen, screen: over(subscreen.screen) }))),
  };

}

/**
 * A record stated member by member after a person's change, `MemberChanges`: each member given stands, each given
 * `'default'` goes, each left out stays; `'default'` for the whole drops it. Undefined where nothing is left, since a
 * record stating nothing is said by leaving it out. Whether a member is one the record has and its value one it takes
 * is the reader's to say, through `finished`.
 */
function members<T extends object>(now: T | undefined, changes: MemberChanges<T> | 'default' | undefined, place: Place, what: string): T | undefined {
  if (changes === undefined) return now;
  if (changes === 'default') return undefined;
  if (typeof changes !== 'object' || changes === null || Array.isArray(changes)) throw new ChangeRefused('invalid', place, `${what} is not a record of members`);
  const out: Record<string, unknown> = { ...now };
  for (const [member, value] of Object.entries(changes)) {
    // An object built by assignment takes `__proto__` as its prototype, so the member would vanish without a word.
    if (member === '__proto__') throw new ChangeRefused('invalid', place, `${what} has a member named __proto__`);
    if (value === undefined) continue;
    if (value === 'default') delete out[member];
    else out[member] = value;
  }
  return Object.keys(out).length === 0 ? undefined : out as T;
}

/**
 * The document with every mention of a device's name made the new one: the recipe names a device by its name
 * underneath, so a rename follows it into an activity's devices and power order, every key's choice, every screen's
 * entries, a sequence's steps of either form, the steps at a start or an end, what a key of an attention mark does now,
 * and the favourites. Ids do not move. A mark's device, what its keys did and its sentence are left as they were
 * written: they say what happened, then, to a device that is gone.
 */
function renamedDevice(document: Recipe, from: string, to: string): Recipe {
  const entry = <T extends { readonly device: string }>(item: T): T => (item.device === from ? { ...item, device: to } : item);
  const step = <T extends object>(item: T): T => ('device' in item ? entry(item as T & { device: string }) : item);
  const keys = (list: readonly RecipeKey[] | undefined): { keys?: readonly RecipeKey[] } => stated('keys', list?.map((one) =>
    ('device' in one.action && one.action.device === from ? { ...one, action: { ...one.action, device: to } } : one)));
  return {
    ...document,
    devices: document.devices.map((one) => ({
      ...one,
      ...keys(one.keys),
      ...overEntries(one, (item) => (isSubscreenEntry(item) ? item : entry(item))),
    })),
    activities: document.activities.map((activity) => ({
      ...activity,
      devices: activity.devices.map(entry),
      ...overEntries(activity, (item): RecipeScreenItem => ('device' in item ? entry(item) : item)),
      ...keys(activity.keys),
      ...stated('powerOrder', activity.powerOrder?.map((one) => (one === from ? to : one))),
      ...stated('sequences', activity.sequences?.map((one) => ({ ...one, steps: one.steps.map(step) }))),
      ...stated('start', activity.start?.map(step)),
      ...stated('end', activity.end?.map(step)),
      // An attention mark's device is one that is gone, and a key's `was` what was: both stay as recorded, since a device
      // of that name now is another device. A key's `now` names a device that is there, and follows it.
      ...stated('attention', activity.attention?.map((reason) => (reason.keys === undefined ? reason : {
        ...reason,
        keys: reason.keys.map((key) => ('device' in key.now && key.now.device === from ? { ...key, now: { ...key.now, device: to } } : key)),
      }))),
    })),
    ...stated('favourites', document.favourites?.map(entry)),
  };
}

/** An activity with one of its sequences named anew everywhere the activity runs it: its keys, its screen and its extra steps. */
function renamedSequence(activity: RecipeActivity, from: string, to: string): RecipeActivity {
  const runs = (item: object): boolean => 'sequence' in item && (item as { sequence: string }).sequence === from;
  const step = (one: RecipeActivityStep): RecipeActivityStep => (runs(one) ? { sequence: to } : one);
  return {
    ...activity,
    ...overEntries(activity, (item): RecipeScreenItem => (runs(item) ? { sequence: to } : item)),
    ...stated('keys', activity.keys?.map((one) => (runs(one.action) ? { ...one, action: { sequence: to } } : one))),
    ...stated('start', activity.start?.map(step)),
    ...stated('end', activity.end?.map(step)),
    ...stated('sequences', activity.sequences?.map((one) => (one.name === from ? { ...one, name: to } : one))),
  };
}

/**
 * A sequence's steps as the recipe states them, from the ids a caller gave: each to a device of the document. A step to a
 * device its activity does not use is written as any other: whether the model's remote takes one is its family's to
 * say, and `check` lists it where the family refuses it, `stepsOutsideTheActivity`.
 */
function sequenceSteps(document: Recipe, steps: readonly SequenceStep[], place: Place): RecipeCommandStep[] {
  if (!Array.isArray(steps)) throw new ChangeRefused('invalid', place, 'a sequence\'s steps are not a list');
  return steps.map((step): RecipeCommandStep => {
    if (step !== null && typeof step === 'object' && 'pause' in step) return { pause: step.pause };
    const device = deviceOf(document, step.device);
    return { device: device.name, command: commandKnown(device, step.device, step.command) };
  });
}

/**
 * An activity's extra steps as the recipe states them, from the ids a caller gave: each to a device of the document or
 * one of `activity`'s sequences. A step to a device the activity does not use is the check's, as a sequence's is,
 * `sequenceSteps`.
 */
function activitySteps(document: Recipe, activity: RecipeActivity, steps: readonly ActivityStep[], place: Place): RecipeActivityStep[] {
  if (!Array.isArray(steps)) throw new ChangeRefused('invalid', place, 'an activity\'s extra steps are not a list');
  return steps.map((step): RecipeActivityStep => {
    if (step !== null && typeof step === 'object' && 'pause' in step) return { pause: step.pause };
    if ('sequence' in step) return { sequence: ownSequence(document, activity, step.sequence).name };
    const device = deviceOf(document, step.device);
    if ('channel' in step) return { device: device.name, channel: step.channel };
    return { device: device.name, command: commandKnown(device, step.device, step.command) };
  });
}

/**
 * What was given for a device's definition, held to the shape a search fetches, or the refusal naming the device. **The
 * source is required**: where a code came from is written when it enters a document and never in hindsight, decision
 * 11, so a device arriving without one is refused rather than written as not known.
 */
function carriedDefinition(carried: CarriedDevice, name: string, place: Place): CarriedDevice {
  const commands = carried?.definition?.commands;
  if (typeof carried?.entry !== 'string' || carried.entry === '' || !Array.isArray(commands)
    || typeof carried.source !== 'string' || carried.source === ''
    || typeof carried.definition.record?.['codeset'] !== 'string' || !Array.isArray(carried.protocols)
    || commands.some((one) => typeof one?.name !== 'string' || typeof one?.keycode !== 'string')) {
    throw new ChangeRefused(
      'invalid',
      place,
      `what was given for ${name} is not a device with a definition: the source it came from, an entry, a record naming its codeset, commands each a name and a keycode, and its protocols`,
    );
  }
  return carried;
}

/**
 * The commands a device brings as it is added, `NewDevice.commands`, as the document holds them, each its code and
 * nothing else stated: absent where none are given. Held to a record of names, each a name a command can have; the
 * codes themselves are held by the document's own reader when the change is finished, as a code `setDeviceCommand`
 * puts there is.
 */
function addedCommands(
  given: NewDevice['commands'],
  name: string,
  place: Place,
): Record<string, RecipeCommand> | undefined {

  if (given === undefined) return undefined;

  if (given === null || typeof given !== 'object' || Array.isArray(given)) {
    throw new ChangeRefused('invalid', place, `the commands given for ${name} are no record of names and codes`);
  }

  const commands: Record<string, RecipeCommand> = {};

  for (const [command, code] of Object.entries(given)) {
    if (command === '' || command === '__proto__') throw new ChangeRefused('invalid', place, `${name} is given a command with no usable name`);
    if (code === null || typeof code !== 'object') throw new ChangeRefused('invalid', place, `${name}'s ${command} is given no code`);
    commands[command] = { code: copyOf(code) };
  }

  return Object.keys(commands).length === 0 ? undefined : commands;

}

/** The document's protocol definitions with a device's added: one a device already brought is kept as it is. */
function protocolsWith(document: Recipe, carried: CarriedDevice): readonly Readonly<Record<string, unknown>>[] {
  // The definitions are the document's, by name: two devices of one archive name the same definition and the builders
  // are served the first by that name.
  const held = new Set((document.protocols ?? []).map((one) => one['name']));
  return [...(document.protocols ?? []), ...carried.protocols.filter((one) => !held.has(one['name']))];
}

// ---------------------------------------------------------------------------------------------------
// A document to start from
// ---------------------------------------------------------------------------------------------------

/**
 * A fresh document for a model: no device, no activity, an id of its own, `Recipe.id`, and valid as it stands. Refused
 * as a `RecipeError` for a model that names no remote, so a document is never started that nothing could build, and
 * as a `ModelMismatchError` for a name and a skin of two different models. Not built yet: a model no family builds
 * for, which `capabilitiesOf` shows by leaving out its `properties.family`. The model to give it for a remote on the
 * cable, or for a skin it reported, is `capabilitiesOf(skin).recipeModel`.
 *
 * **It is also the reset's document**: a remote emptied is written this document as it stands, every choice and
 * setting its family's default, and it builds with no archive, since it names no device. A Harmony Touch's is built
 * with the account its adoption record holds.
 *
 * @privateRemarks
 * Both answers are `servedBy`'s. The id is the one our record names a document by.
 */
export function create(model: RecipeModel): Recipe {

  servedBy(model, 'recipe.create');

  return {
    version: RECIPE_VERSION,
    id: newDocumentId(),
    model: { name: model.name, ...(model.skin === undefined ? {} : { skin: model.skin }) },
    devices: [],
    activities: [],
  };

}

/**
 * **A new document's id**, `Recipe.id`: 32 hexadecimal digits, the 122 random bits of a UUID from the host's own source of
 * randomness, which a browser and Node both give as `crypto.randomUUID`, written without its hyphens. Without them so
 * that a document's id never has the shape of the identifiers a remote and an account of Logitech's carry, which this
 * repository's commit check refuses wherever one appears. Random rather than counted, since two documents made on two computers, or one made
 * again after the first was lost, must never share one: a record naming an id is how a document is told apart.
 */
function newDocumentId(): string {
  return globalThis.crypto.randomUUID().replaceAll('-', '');
}

/**
 * A document out of parsed JSON or out of a recipe written by hand: its shape checked as `readRecipe` checks it, an
 * id given to every device, activity and sequence that has none, in the document's own order and past the highest
 * any id of that kind has carried, and the version stated. A document that already went through here comes back
 * equal, so opening is safe to do on every load; and it is a copy, sharing nothing with the value given.
 */
export function open(json: unknown): Recipe {
  const read = readRecipe(json);
  /** Gives each item without an id the next number of its kind, counted on from the highest. */
  const counter = (kind: IdKind): (<T extends { readonly id?: string }>(one: T) => T) => {
    let highest = highestOf(read, kind);
    return (one) => (one.id !== undefined ? one : { id: `${ID_LETTERS[kind]}${++highest}`, ...one });
  };
  const device = counter('device');
  const activity = counter('activity');
  const sequence = counter('sequence');
  const devices = read.devices.map(device);
  const activities = read.activities.map(activity).map((one) => (one.sequences === undefined ? one : { ...one, sequences: one.sequences.map(sequence) }));
  let opened: Recipe = { ...read, version: RECIPE_VERSION, devices, activities };
  // A kind the document records the highest id of records the ids given here too, or the next opening would read an
  // id past what the document says was given. A kind it records nothing of stays so: its ids say it all.
  for (const kind of ID_KINDS) {
    if (read.highestIds?.[kind] !== undefined) opened = withHighest(opened, kind, highestOf(opened, kind));
  }
  // Read again as what it now is, a document of the current version: a version 1 file can state what version 2
  // refuses, a key running a sequence the activity does not name, and opening it unchecked would hand back a document
  // that does not open a second time, where opening is meant to be safe on every load.
  readRecipe(opened);
  return copyOf(opened);
}

// ---------------------------------------------------------------------------------------------------
// Changes
// ---------------------------------------------------------------------------------------------------

/**
 * Add a device with its definition, last in the device list, under an id no device of the document has carried.
 * The definition is carried in the document, with the protocol definitions its commands are written in, so the setup
 * builds and stays editable when no source of devices answers any more. **Where the definition came from is kept with
 * it**, the source the device was fetched from, `RecipeDefinition.source`, so a definition taken from Logitech's data
 * says so for as long as the document holds it. Refused over the model's device count, under a name another device
 * has, since the remote lists devices by name and so does the recipe underneath, and for a device given without the
 * source it came from.
 *
 * **Commands given with the device**, `NewDevice.commands`, are the document's own, each with its code, as
 * `setDeviceCommand` adds one: how a device made of learned commands, `learnedDevice`, brings every command it has.
 *
 * **A second definition of a catalogue device the document already carries**, fetched at another release or from
 * another source and serving a build otherwise, is carried under a number of its own, `RecipeDevice.device`, so each
 * device is built with its own; the same definition is carried under the same name.
 *
 * **On a model whose devices sit on device keys**, the Harmony 300 and 350, the device is put on the first one free,
 * `RecipeDevice.key`: each key's short press in the order of their places, then each key's long press, as
 * `capabilitiesOf(model).properties.deviceKeys` lists them, so a document made device by device builds as it grows;
 * `setDevice` moves it. Refused over the limit where every press of every device key holds a device.
 *
 * **Its whole map in device mode is written with it**: every key the model has for a device's own map, with the
 * command the model's rules put there or with nothing, as `resetKeys` writes it, so each key keeps that until a person
 * changes it. Worked out over the document's other devices too, since on a Harmony 300 or 350 a device's volume and
 * Input keys send another device's command; refused as the rules refuse, on those two a document whose build stops.
 * None on a model whose family works out no key.
 *
 * Not built yet: a model no family builds for, which `capabilitiesOf` shows by leaving out its `properties.family`.
 */
export function addDevice(document: Recipe, device: NewDevice): Change {
  changeable(document);
  const { maxDevices } = limitsOf(document.model, 'recipe.addDevice');
  const whole: Place = { kind: 'document' };
  given(device, 'the device', whole);
  const name = named(device.name, 'the device');
  if (document.devices.some((one) => one.name === name)) {
    throw new ChangeRefused('invalid', whole, `the document already holds a device named ${name}`);
  }
  if (maxDevices !== undefined && document.devices.length >= maxDevices) {
    throw new ChangeRefused('over-limit', whole, `a ${document.model.name} holds ${maxDevices} devices, and the document holds that many`);
  }
  const carried = carriedDefinition(device.device, name, whole);
  const protocols = protocolsWith(document, carried);
  const { id, document: counted } = givenId(document, 'device');
  const own = carriedName(document.devices, carried.entry, keptDefinition(carried));
  const commands = addedCommands(device.commands, name, whole);
  // On a model whose devices sit on device keys, the first one free, so the device can be built as it is added.
  const key = freeDeviceKey(document, 'recipe.addDevice');
  const added: RecipeDevice = {
    id,
    name,
    device: own.device,
    ...(key === undefined ? {} : { key }),
    definition: own.definition,
    ...(commands === undefined ? {} : { commands }),
  };
  const next: Recipe = { ...counted, devices: [...counted.devices, added], ...stated('protocols', protocols.length === 0 ? undefined : protocols) };
  // Its whole map in device mode, worked out once, now: from here on every key does what the document states.
  const mapped = withOwnerKeys(next, { device: id }, workedOutWhereKnown(next, { device: id }));
  return { document: finished(mapped, whole), effects: [] };
}

/**
 * **The first device key no device of `document` is on**, for a model whose devices sit on device keys, as its
 * capabilities state them, `ModelProperties.deviceKeys`: every key's short press in the order of their places, then
 * every key's long press in the same order, so a long press, a key's second device, is taken only once every key holds
 * a first. Undefined for a model with no device keys, or where it is not known whether it has any. **Refused over the
 * limit** where every press of every key holds a device, since a device on no key is one the remote cannot select.
 */
function freeDeviceKey(document: Recipe, asked: Asked): RecipeDeviceKey | undefined {

  const keys = capabilitiesOf(servedBy(document.model, asked).skin)?.properties.deviceKeys ?? [];
  if (keys.length === 0) return undefined;

  const taken = new Set(document.devices.flatMap((one) => {
    return one.key === undefined ? [] : [`${one.key.place} ${one.key.press ?? 'short'}`];
  }));
  for (const press of ['short', 'long'] as const) {
    const free = keys.find((one) => one.presses.includes(press) && !taken.has(`${one.place} ${press}`));
    if (free !== undefined) return { place: free.place, press };
  }

  const presses = keys.reduce((total, one) => total + one.presses.length, 0);
  throw new ChangeRefused(
    'over-limit',
    { kind: 'document' },
    `a ${document.model.name}'s device keys hold ${presses} devices, a short and a long press of each, and every one holds a device`,
  );

}

/**
 * **Fetch a device's definition again**: replaces the definition the document carries for the device, and
 * nothing else. Its name, its keys and screen, its timing, power and channel tuning, its own commands, and every
 * choice that names it stay as they are, also a stated value equal to what the new definition states: a person's
 * choice is theirs, and stays theirs when the catalogue later changes its mind. The protocol definitions follow the
 * new commands, the old ones going where no device is written in them any more.
 *
 * **Every choice that names a command the new definition lacks** is reported as an effect, `missing`, at its place: a
 * key, a screen entry, a step of a sequence or at a start or end, a step of the device's power or tuning, and a tuning
 * of a command it no longer has. Each stays in the document, and `check` lists it until a person chooses again.
 * Nothing refreshes on its own. Refused for a definition of another catalogue entry, which is another device and is
 * added as one.
 *
 * **The source is written again**, from the device given, since the definition the document carries is that source's
 * now. A person's inputs and the commands they took away stay, as every other choice does: a command taken away that
 * the new definition has stays taken away, and one it lacks is reported `missing`, as is every activity switched to an
 * input the device's inputs no longer have.
 */
export function refreshDevice(document: Recipe, device: DeviceId, carried: CarriedDevice): Change {
  changeable(document);
  const now = deviceOf(document, device);
  const place: Place = { kind: 'device', device };
  const fetched = carriedDefinition(carried, now.name, place);
  if (fetched.entry !== catalogueEntryOf(now.device)) {
    throw new ChangeRefused('invalid', place, `${now.name} is ${catalogueEntryOf(now.device)} in the catalogue, and the definition given is of ${fetched.entry}: a definition fetched again is of the same entry, and another device is added as one`);
  }
  // The source is the one the definition was fetched from this time, since the definition is that source's now. A
  // second definition of the catalogue device keeps its number, on its codeset too, `RecipeDevice.device`.
  const kept = keptDefinition(fetched);
  const number = now.device.slice(catalogueEntryOf(now.device).length);
  const refreshed: RecipeDevice = {
    ...now,
    definition: number === '' ? kept : { ...kept, record: { ...kept.record, codeset: `${String(kept.record['codeset'])}${number}` } },
  };
  const merged: Recipe = { ...withDevice(document, refreshed), protocols: protocolsWith(document, fetched) };
  const protocols = protocolsAfter(document, now, merged);
  const next: Recipe = { ...without(merged, 'protocols'), ...stated('protocols', protocols) };
  const known = knownCommands(refreshed)!;
  const defined = new Set(definedCommands(refreshed));
  const effects: Effect[] = commandUses(next).filter((use) => use.device === now.name && !known.has(use.command)).map((use): Effect => ({
    place: use.place, effect: 'missing', message: `${use.where} names ${now.name}'s ${use.command}, which its new definition does not have`,
  }));
  for (const [name, one] of Object.entries(now.commands ?? {})) {
    const at: Place = { kind: 'command', device, command: name };
    // A command taken away stays taken away, and names nothing where the new definition has no command of that name.
    if (one.removed === true) {
      if (!defined.has(name)) {
        effects.push({
          place: at,
          effect: 'missing',
          message: `${now.name}'s ${name} is taken away, and its new definition has no command of that name`,
        });
      }
    } else if (one.code === undefined && !known.has(name)) {
      effects.push({ place: at, effect: 'missing', message: `${now.name}'s ${name} is tuned, and its new definition has no command of that name` });
    }
  }
  // An activity's input of the device that the new definition's inputs no longer have, where the person states none.
  effects.push(...inputsMissing(now, refreshed, next));
  return { document: finished(next, place), effects };
}

/**
 * Change a device, member by member: its name, which follows the device everywhere the document names it, since
 * underneath the recipe names a device by its name, and that is the toolkit keeping the whole consistent and not an
 * effect to report; whether it stays on between activities, whether its input is sent every time, and its device key;
 * and its power, timing, inputs, states and channel tuning, each a person's member standing over the catalogue's, a
 * state whole, `DeviceChanges`. **This
 * writes the document**: whether the model's build reads a stated timing, power, inputs, states or tuning is what
 * `check` lists, so a person's choice is kept while the build for their model catches up.
 *
 * **Its inputs** are kept apart from its definition, so a definition fetched again replaces none of them. A step of
 * them names a command of the device, as a step of its power does. Every activity the change leaves switching the
 * device to an input it no longer has is an effect, `missing`, at that activity's device, and `check` lists it until a
 * person chooses again.
 *
 * **A device key** is refused at the change where the model has no such key: on a model without device keys, and on
 * the Harmony 300 and 350 at a place or a press their keys do not have, `not-on-this-model`, as
 * `capabilitiesOf(model).properties.deviceKeys` lists them; a place that is no whole number of zero or more is
 * `invalid` on any model.
 *
 * Not built yet: a device key, for a model no family builds for, which `capabilitiesOf` shows by leaving out its
 * `properties.family`.
 */
export function setDevice(document: Recipe, device: DeviceId, changes: DeviceChanges): Change {
  changeable(document);
  const now = deviceOf(document, device);
  const place: Place = { kind: 'device', device };
  given(changes, `${now.name}'s changes`, place);
  let name = now.name;
  if (changes.name !== undefined) {
    name = named(changes.name, 'the device', place);
    if (document.devices.some((one) => one.id !== device && one.name === name)) {
      throw new ChangeRefused('invalid', place, `the document already holds a device named ${name}`);
    }
  }
  if (changes.keptOnBetweenActivities !== undefined && typeof changes.keptOnBetweenActivities !== 'boolean') {
    throw new ChangeRefused('invalid', place, `whether ${name} is kept on between activities is neither true nor false`);
  }
  if (changes.alwaysSendInput !== undefined && typeof changes.alwaysSendInput !== 'boolean') {
    throw new ChangeRefused('invalid', place, `whether ${name}'s input is sent every time is neither true nor false`);
  }
  if (changes.deviceKey !== undefined && changes.deviceKey !== 'none') {
    const asked = changes.deviceKey;
    // A key per device is a Harmony 300's and 350's; a model whose capabilities say it has none has no place for one.
    if (lacks(document.model, 'deviceKeys', 'recipe.setDevice')) {
      throw new ChangeRefused('not-on-this-model', place, `a ${document.model.name} has no device keys`);
    }
    given(changes.deviceKey, `${name}'s device key`, place);
    if (!Number.isInteger(changes.deviceKey.place) || changes.deviceKey.place < 0) {
      throw new ChangeRefused('invalid', place, `${name}'s device key is at no place`);
    }
    // A place or a press the model's device keys do not have is a part of the remote it lacks, as its capabilities
    // state them: not on this model, at the change, rather than met first by the check and the build.
    const keys = capabilitiesOf(servedBy(document.model, 'recipe.setDevice').skin)?.properties.deviceKeys ?? [];
    const at = keys.find((one) => one.place === asked.place);
    const press = asked.press ?? 'short';
    if (keys.length > 0 && at === undefined) {
      throw new ChangeRefused(
        'not-on-this-model',
        place,
        `a ${document.model.name} has device keys at places 0 to ${keys.length - 1}, and no device key at place ${asked.place}`,
      );
    }
    if (at !== undefined && !at.presses.includes(press)) {
      throw new ChangeRefused(
        'not-on-this-model',
        place,
        `a ${document.model.name}'s device key at place ${at.place} has no ${String(press)} press`,
      );
    }
  }
  // Rebuilt member by member, so a field given back to its default leaves nothing behind.
  const rest = without(now, 'name', 'poweredOnBetweenActivities', 'key', 'timing', 'inputs', 'states', 'power', 'channelTuning', 'alwaysSendInput');
  const kept = changes.keptOnBetweenActivities ?? now.poweredOnBetweenActivities === true;
  // Stated only while true, so a device given the remote's way back is the document it was before.
  const always = changes.alwaysSendInput ?? now.alwaysSendInput === true;
  const key = changes.deviceKey === undefined ? now.key : changes.deviceKey === 'none' ? undefined : changes.deviceKey;
  const changed: RecipeDevice = {
    ...rest, name,
    ...(kept ? { poweredOnBetweenActivities: true } : {}),
    ...stated('key', key),
    ...stated('timing', members(now.timing, changes.timing, place, `${name}'s timing`)),
    ...stated('inputs', members(now.inputs, changes.inputs, place, `${name}'s inputs`)),
    ...stated('states', members(now.states, changes.states, place, `${name}'s states`)),
    ...stated('power', members(now.power, changes.power, place, `${name}'s power`)),
    ...(always ? { alwaysSendInput: true } : {}),
    ...stated('channelTuning', members(now.channelTuning, changes.channelTuning, place, `${name}'s channel tuning`)),
  };
  // A step of its power, channel tuning, inputs or states that this change writes names a command of the device, held
  // to its commands as every other change holds a command; a list the change leaves as it was is not judged again, so a
  // document that holds an unknown one can still have its other members changed, and `check` lists that one.
  const before = new Map(driveListsOf(now).map(([list, steps]) => [list, JSON.stringify(steps)]));
  for (const [list, steps] of driveListsOf(changed)) {
    if (!Array.isArray(steps) || JSON.stringify(steps) === before.get(list)) continue;
    for (const step of steps as readonly unknown[]) {
      if (step === null || typeof step !== 'object') continue;
      const { kind, command } = step as { kind?: unknown; command?: unknown };
      if ((kind === 'send' || kind === 'hold') && typeof command === 'string') commandKnown(now, device, command);
    }
  }
  let next = withDevice(document, changed);
  if (name !== now.name) next = renamedDevice(next, now.name, name);
  // Checked first, so what the effects read is a document the reader takes, its inputs held to their shape.
  const done = finished(next, place);
  const after = done.devices.find((one) => one.id === device)!;
  const effects = changes.inputs === undefined ? [] : inputsMissing(now, after, done);

  return { document: done, effects };

}

/** Which of a device's two delays a remote saved: the wait after switching it on, or the pause between devices. */
export type SavedDelayKind = 'power on' | 'inter device';

/**
 * **A delay a remote saved for itself**, found by a sync that read the remote's own store before writing, as
 * `SyncOutcome.savedDelays` reports it on the Harmony 600, 650, 665 and 700: the key the remote saved it under, which
 * of the device's two delays, and its value in milliseconds, set on the remote with Help held.
 *
 * **Which device it is**, where the document holds one the key names: a device of ours by its number, or, after a
 * takeover, a device kept from the remote's earlier configuration by the identifier that configuration gave it.
 * `documentMs` is then what the configuration built from the document states for it. **What becomes of it** at the
 * remote's next start: `kept`, the new configuration reads it back and it wins over the document's; `swept`, no device
 * of the new configuration reads it and the configuration's start sweeps the store, so the remote erases it, a
 * takeover's device whose earlier identifier named it among them; `left`, no device reads it and the configuration
 * sweeps nothing, so it stays saved on the remote, read by nothing, until a later configuration reads its key, which
 * then uses it again, or sweeps it. The configuration built from a document with no device and no activity sweeps
 * nothing. `takeSavedDelays` takes the value into the document.
 *
 * A switch over `fate` keeps a branch for a value it does not know: `left` was added after the first two.
 */
export interface SavedDelayFound {
  readonly key: number;
  readonly delay: SavedDelayKind;
  readonly savedMs: number;
  readonly device?: { readonly id?: DeviceId; readonly name: string };
  readonly documentMs?: number;
  readonly fate:
    | 'kept'
    | 'swept'
    | 'left';
}

/**
 * **The delays a remote saved, taken into the document**: each found delay that names a device of the document by its
 * id becomes that device's own power on delay or delay between devices, `setDevice` with the member in its timing, so
 * the next configuration built states what the remote had saved and nothing is lost when the remote sweeps a value no
 * device reads back. A found delay that names no device, or a device the document no longer holds, is left out, since
 * there is no device to give it to.
 */
export function takeSavedDelays(document: Recipe, found: readonly SavedDelayFound[]): Change {

  changeable(document);
  let now = document;
  const effects: Effect[] = [];
  for (const one of found) {
    const id = one.device?.id;
    if (id === undefined || !now.devices.some((device) => device.id === id)) continue;

    const member = one.delay === 'power on' ? 'powerOnDelay' : 'interDeviceDelay';
    const change = setDevice(now, id, { timing: { [member]: one.savedMs } });
    now = change.document;
    effects.push(...change.effects);
  }

  return {
    document: now,
    effects,
  };

}

/**
 * Change one command of a device, in the document's own commands of it, `RecipeDevice.commands`: a code
 * of its own, replacing the definition's or adding a command the definition lacks; how that one command is sent, member
 * by member; `'original'` to drop both and send the definition's code as the definition sends it; and `'removed'` to
 * take a command away. **This writes the document**: whether the model's build reads a stated code, tuning or a command
 * taken away is what `check` lists, as not built. **Two things about a tuning are
 * refused here**, `invalid` at the command, since no later step could make them right: a hold beside a held key's
 * wait or pace, which exclude each other on every model, `RecipeSending`; and a value outside the range the model's
 * build takes for it, with the range in the sentence, asked of the model's family for each value its build takes,
 * `sendingRange`. What the code itself decides inside that range, a hold shorter than one press of it, is `check`'s,
 * which has the device's definition to judge it by.
 *
 * **A command of the device's definition taken away** is marked in the document, `RecipeCommand.removed`, and the
 * definition is left as it came, so fetching it again keeps it taken away. Everything that sent it is settled as a
 * removal of the device settles what sent the device's commands, each an effect at its place: a key that sent it
 * stays in its map doing nothing, never given the next command the rules prefer; a screen entry is taken off; a step of a sequence goes, and a sequence left with no step that sends
 * goes with every key, entry and step that ran it; a step at an activity's start or end is taken out; and a step of the
 * person's power, channel tuning or inputs is taken out of its list. A code or a tuning the document gave the
 * command goes with it. A list of the definition's own power, channel tuning or inputs that still sends it, where the
 * person states none over it, is an effect, `missing`, and `check` lists it, since the definition is left as it came
 * and nothing takes that step out. Last, every press of the device's own map and of each activity that uses the device whose
 * default answer changes, since a command taken away is offered by no default, read off the maps with `sources` as the
 * questions read them, each an effect at its key; none where the model's maps are not built or a device's commands
 * cannot be read. `'original'` gives it back, and so does a code of its own, which it is then sent with.
 *
 * **A command the document added**, a code of its own the definition has no command for, such as a learned one, is
 * settled the same way, each use an effect, and then goes from the document's own commands whole: there is no
 * definition to mark it against, so nothing is left to give back, and adding it again takes its code.
 *
 * Refused: a tuning of a command the device does not have or that is taken away, where its definition says which it
 * has; `'original'` of a command the document added, which has no original; and `'removed'` of a command the device
 * neither defines nor is given, which includes every command of a device carrying no definition but those the document
 * added.
 */
export function setDeviceCommand(
  document: Recipe,
  device: DeviceId,
  command: string,
  change: CommandChange | 'original' | 'removed',
  sources?: QuestionSources,
): Change {
  changeable(document);
  const now = deviceOf(document, device);
  const place: Place = { kind: 'command', device, command };
  if (typeof command !== 'string' || command === '' || command === '__proto__') throw new ChangeRefused('invalid', place, `${String(command)} is no command's name`);
  const defined = now.definition === undefined ? undefined : now.definition.commands.some((one) => one.name === command);
  const own = now.commands !== undefined && Object.hasOwn(now.commands, command) ? now.commands[command]! : undefined;
  const added = defined === false && own?.code !== undefined;
  let entry: RecipeCommand | undefined;
  if (change === 'removed') {
    // A command of the definition is marked taken away; one the document added has no definition to mark it against,
    // so it goes whole. Both settle what sent them by the one routine.
    if (defined === true || own?.code !== undefined) {
      return commandTakenAway(
        document,
        now,
        command,
        defined === true,
        sources,
      );
    }

    throw new ChangeRefused('unknown', place, `the document adds no command ${command} to ${now.name}`);
  } else if (change === 'original') {
    if (added) throw new ChangeRefused('invalid', place, `${now.name}'s ${command} is the document's own and has no original code; 'removed' takes it away`);
    entry = undefined;
  } else {
    if (typeof change !== 'object' || change === null) throw new ChangeRefused('invalid', place, `what was given for ${now.name}'s ${command} is no change`);
    if (change.code === 'original' && added) throw new ChangeRefused('invalid', place, `${now.name}'s ${command} is the document's own and has no original code; 'removed' takes it away`);
    const code = change.code === undefined ? own?.code : change.code === 'original' ? undefined : change.code;
    // A command is the device's where its definition has it or the document gives it a code of its own.
    if (defined === false && code === undefined) throw new ChangeRefused('unknown', place, `${now.name} has no command ${command}, and a code is what adds one`);
    // A command taken away is not sent, so it has no tuning to change: a code of its own gives it back, and so do
    // `'original'` and a change whose code is `'original'`, which drop the mark with everything else stated of it.
    if (own?.removed === true && change.code === undefined) {
      throw new ChangeRefused(
        'unknown',
        place,
        `${now.name}'s ${command} is taken away, and 'original' or a code of its own gives it back`,
      );
    }
    const sending = members(own?.sending, change.sending, place, `${now.name}'s ${command}'s sending`);
    // Held to the range the model's family states for each value its build takes, with the range in the sentence. A
    // value the build does not take has no range and is written, for the check to list as not built.
    if (sending !== undefined && change.sending !== undefined) {
      const { family } = servedBy(document.model, 'recipe.setDeviceCommand');
      const outside = sendingRangeRefusal(sending, (value) => sendingRange(family, value), document.model.name);
      if (outside !== undefined) throw new ChangeRefused('invalid', place, `${now.name}'s ${command}: ${outside}`);
    }
    entry = code === undefined && sending === undefined ? undefined : { ...stated('code', code), ...stated('sending', sending) };
  }
  const commands: Record<string, RecipeCommand> = { ...now.commands };
  if (entry === undefined) delete commands[command];
  else commands[command] = entry;
  const changed: RecipeDevice = { ...without(now, 'commands'), ...stated('commands', Object.keys(commands).length === 0 ? undefined : commands) };
  return { document: finished(withDevice(document, changed), place), effects: [] };
}

/** Whether a key's action, a screen entry or a step sends one command of one device, by the device's name. */
const sendsCommand = (step: object, device: string, command: string): boolean =>
  sendsTo(step, device) && 'command' in step && (step as { command: unknown }).command === command;

/**
 * A device's own lists of steps, its power, channel tuning, inputs and states, without the steps that send or hold
 * `command`.
 * **A list left empty stays**, as a person's list of none, since what it says, that nothing is sent there, is now true;
 * leaving it out would hand the list back to the definition, whose steps may send the very command taken away.
 */
function withoutCommandSteps(device: RecipeDevice, command: string): RecipeDevice {

  const drop = (steps: readonly DriveStep[] | undefined): readonly DriveStep[] | undefined =>
    steps?.filter((step) => !((step.kind === 'send' || step.kind === 'hold') && step.command === command));

  const power = device.power === undefined ? undefined : {
    ...device.power,
    ...stated('on', drop(device.power.on)),
    ...stated('off', drop(device.power.off)),
    ...stated('toggle', drop(device.power.toggle)),
    ...stated('onReset', drop(device.power.onReset)),
  };
  const channelTuning = device.channelTuning === undefined ? undefined : {
    ...device.channelTuning,
    ...stated('start', drop(device.channelTuning.start)),
    ...stated('finish', drop(device.channelTuning.finish)),
    ...stated('greaterTen', drop(device.channelTuning.greaterTen)),
    ...stated('greaterHundred', drop(device.channelTuning.greaterHundred)),
  };
  const inputs = device.inputs === undefined ? undefined : {
    ...device.inputs,
    ...stated('list', device.inputs.list?.map((one) => ({ ...one, ...stated('commands', drop(one.commands)) }))),
    ...stated('next', drop(device.inputs.next)),
    ...stated('previous', drop(device.inputs.previous)),
    ...stated('start', drop(device.inputs.start)),
    ...stated('finish', drop(device.inputs.finish)),
  };
  // Each state stays whole, as it is stated, with the command taken out of every list of it.
  const states = device.states === undefined ? undefined : Object.fromEntries(Object.entries(device.states)
    .map(([name, state]): [string, DeviceState] => [name, {
      ...state,
      values: state.values.map((value) => ({
        ...value,
        ...stated('select', value.select?.map((way) => ({ ...way, steps: drop(way.steps)! }))),
      })),
      ...stated('next', drop(state.next)),
      ...stated('previous', drop(state.previous)),
      ...stated('start', drop(state.start)),
      ...stated('finish', drop(state.finish)),
    }]));

  return {
    ...device,
    ...stated('power', power),
    ...stated('channelTuning', channelTuning),
    ...stated('inputs', inputs),
    ...stated('states', states),
  };

}

/**
 * The record of a device's definition, as `definedCommands` finds its commands: the carried definition's, or where it
 * carries none, the record `archive` holds for its entry. Undefined where nothing says.
 */
function definitionRecord(device: RecipeDevice, archive?: CatalogueSource): unknown {

  if (device.definition !== undefined) return device.definition.record;
  if (archive === undefined) return undefined;

  const slash = device.device.indexOf('/');
  if (slash <= 0) return undefined;

  try {
    return archive.device(device.device.slice(0, slash), device.device.slice(slash + 1));
  } catch {
    return undefined;
  }

}

/**
 * **The lists of a device's definition that still send or hold `command`**, by the words `driveListsOf` names them,
 * `power on` or `input HDMI 1`: its power, channel tuning, inputs and states as the catalogue states them, each list
 * counted only where the person states none over it, a state's only where the person states none of its name, since
 * a list the person states is theirs and the definition's is then not sent. The definition is left as it came, so a
 * command taken away that one of these lists sends is still in it: the one derivation `setDeviceCommand` reports such a
 * list from and `check` lists it by, so the two cannot disagree.
 * None where nothing says what the definition holds, or its record states no driving the catalogue reads.
 */
function definitionListsSending(
  device: RecipeDevice,
  command: string,
  archive?: CatalogueSource,
): string[] {

  const record = definitionRecord(device, archive);
  if (record === undefined) return [];

  let driving: ReturnType<typeof deviceDriving>;
  try {
    driving = deviceDriving(record);
  } catch {
    return [];
  }

  // The lists the person states, by name: one of these is theirs, and the definition's of that name is not sent.
  const theirs = new Set(driveListsOf(device)
    .filter((one) => one[1] !== undefined)
    .map((one) => one[0]));
  // A person's input list is stated whole, so with one stated no input of the definition's is reached at all; and a
  // state is stated whole, so the definition's state of a name the person states is not sent at all.
  const ownStates = [...(driving.states ?? new Map<string, DeviceState>())]
    .filter(([name]) => device.states?.[name] === undefined);
  const definition: RecipeDevice = {
    ...without(device, 'states'),
    ...(ownStates.length === 0 ? {} : { states: Object.fromEntries(ownStates) }),
    ...(driving.power === undefined ? {} : { power: driving.power }),
    ...(driving.channelTuning === undefined ? {} : { channelTuning: driving.channelTuning }),
    ...(driving.inputs === undefined ? {} : {
      inputs: {
        ...driving.inputs,
        ...stated('list', device.inputs?.list === undefined ? driving.inputs.list : []),
      },
    }),
  };
  const sends = (step: DriveStep): boolean =>
    (step.kind === 'send' || step.kind === 'hold') && step.command === command;

  return driveListsOf(definition)
    .filter((one) => !theirs.has(one[0]) && (one[1] ?? []).some(sends))
    .map((one) => one[0]);

}

/** The sentence for a list of the definition still sending a command taken away, `definitionListsSending`. */
function definitionSendsWords(
  device: string,
  command: string,
  list: string,
): string {
  return `${device}'s definition sends ${command} in its ${list}, and ${command} is taken away`;
}

/**
 * **A command of a device taken away**, `setDeviceCommand` with `'removed'`: for a command of the definition, `marked`,
 * the mark in the document and the definition left as it came; for one the document added, the command gone from the
 * document's own commands whole, since there is no definition to mark it against. Either way everything that sent the
 * command is settled the way a removal of the device settles what sent the device's commands, `removedDevice`, each an
 * effect, so the two cannot settle differently. In order:
 *
 * * every place the document names the command, `commandUses`: a key that sent it sends nothing now, `changed`;
 *   a screen entry is taken off, `removed`; a step at an activity's start or end is taken out, `removed`; a step of the
 *   device's own power, channel tuning or inputs is taken out of its list, `changed`; and a step of a sequence, said
 *   once per sequence, `changed` where the sequence keeps a step that sends and `removed` where it goes, followed by
 *   every entry and step that ran it, `removed`, and every key that ran it, which sends nothing now, `changed`;
 * * a code or a tuning the document gave the command, which goes with it, `removed`; for a command the document
 *   added, the command itself, said once in the same place;
 * * each list of the definition's own power, channel tuning or inputs that still sends the command, where the person
 *   states none over it, `missing`, `definitionListsSending`: the definition is left as it came, so nothing here takes
 *   that step out, and `check` lists it until the person states that list or gives the command back;
 * * last, every press of the device's own map and of each activity using the device whose answer is otherwise now,
 *   read off the maps before and after, `changed`, but those already said at the key.
 *
 * **No activity is marked as needing attention**: the mark is what a removal of a device sets, and a command taken
 * away tells its effects as a change of an activity itself does, `pressEffects`.
 */
function commandTakenAway(
  document: Recipe,
  gone: RecipeDevice,
  command: string,
  marked: boolean,
  sources: QuestionSources | undefined,
): Change {

  const name = gone.name;
  const id = gone.id!;
  const place: Place = { kind: 'command', device: id, command };
  const sends = (step: object): boolean => sendsCommand(step, name, command);
  const what = `${name}'s ${command}`;
  const effects: Effect[] = [];
  const said = new Set<string>();

  for (const use of commandUses(document)) {
    if (use.device !== name || use.command !== command) continue;

    switch (use.place.kind) {
      case 'key':
        effects.push({
          place: use.place,
          effect: 'changed',
          message: `${use.where} sent ${what} and sends nothing now`,
        });
        break;
      case 'screen-item':
        effects.push({
          place: use.place,
          effect: 'removed',
          message: `${use.where} showed ${what}, which is taken off it`,
        });
        break;
      case 'step':
        effects.push({
          place: use.place,
          effect: 'removed',
          message: `${use.where} sent ${what}, and is taken out`,
        });
        break;
      case 'command':
        effects.push({
          place: use.place,
          effect: 'changed',
          message: `${use.where} loses the step that sent ${command}`,
        });
        break;
      case 'sequence-step': {
        // Said once per sequence, as a removal of the device says it, with what ran it where the sequence goes.
        const { activity: owner, sequence } = sequenceOf(document, use.place.sequence);
        if (said.has(sequence.id!)) break;

        said.add(sequence.id!);
        const goes = !sequence.steps.some((step) => 'device' in step && !sends(step));
        const where = `activity ${owner.name}'s sequence ${sequence.name}`;
        const at = sequencePlace(owner, sequence);
        effects.push(goes
          ? {
            place: at,
            effect: 'removed',
            message: `${where} sent ${what} alone and goes with it`,
          }
          : {
            place: at,
            effect: 'changed',
            message: `${where} loses the steps that sent ${what}`,
          });
        if (goes) {
          for (const run of runsOf(owner, sequence.name, true)) {
            // A key that ran it stays in the map, doing nothing; an entry or a step goes with it.
            effects.push(run.place.kind === 'key'
              ? {
                place: run.place,
                effect: 'changed',
                message: `${run.where} ran that sequence and sends nothing now`,
              }
              : {
                place: run.place,
                effect: 'removed',
                message: `${run.where} goes with that sequence`,
              });
          }
        }
        break;
      }
      default:
        break;
    }
  }

  const own = gone.commands?.[command];
  if (own !== undefined && own.removed !== true) {
    const message = marked
      ? `the code or the tuning the document gave ${what} goes with it`
      : `${what}, which the document added, goes with its code`;
    effects.push({
      place,
      effect: 'removed',
      message,
    });
  }

  // The document: the device's own commands with the mark, or without the command where the document added it, and
  // its own lists without the command's steps; every owner's choices that sent it gone; and each activity settled as a
  // removal settles it, a sequence going with its last step that sends.
  const commands: Record<string, RecipeCommand> = { ...gone.commands };
  if (marked) commands[command] = { removed: true };
  else delete commands[command];

  const settled: RecipeDevice = withoutCommandSteps({
    ...without(gone, 'commands'),
    ...stated('commands', Object.keys(commands).length === 0 ? undefined : commands),
  }, command);

  // A step of the definition's own power, channel tuning or inputs that sends the command is the definition's, left as
  // it came, so nothing here can take it out: it is said, as the check says it, so the person can state that list.
  for (const list of definitionListsSending(settled, command, sources?.archive)) {
    effects.push({
      place,
      effect: 'missing',
      message: definitionSendsWords(name, command, list),
    });
  }
  const devices = document.devices.map((one): RecipeDevice => {
    const device = one.id === id ? settled : one;
    // A key that sent it stays in the map, doing nothing, until a person gives it something else.
    const keys = device.keys?.map((key) => (sends(key.action) ? { ...key, action: { nothing: true } as const } : key));

    return {
      ...without(device, 'keys', 'screen', 'subscreens'),
      ...stated('keys', keys === undefined || keys.length === 0 ? undefined : keys),
      // A device's screen is stated whole, so one left empty is still the person's list, and stays; so does a subscreen.
      ...overEntries(device, (item) => (sends(item) ? undefined : item)),
    };
  });
  const activities = document.activities.map((activity) => settledActivity(activity, undefined, new Set(), sends));
  const next = finished({ ...document, devices, activities }, place);

  // What the device's own map and each activity using it answer otherwise now, read off the maps as the questions read
  // them; a press already said as a choice going back to its default is not said twice.
  const users = document.activities.filter((one) => one.devices.some((used) => used.device === name));
  const changed = pressesChanged(document, next, users.map((one) => one.id!), sources, [id]);
  if ('keys' in changed) {
    // A key's place by its owner, its key and its press, a short press whether or not the place states it.
    const pressAt = (at: Place): string | undefined => {
      if (at.kind !== 'key') return undefined;

      return JSON.stringify([at.owner, at.key, at.press ?? 'short']);
    };
    const known = new Set(effects.map((one) => pressAt(one.place)));
    const pressed = (
      owner: Owner,
      whose: string,
      keys: readonly RecipeAttentionKey[],
    ): Effect[] => keys.flatMap((one): Effect[] => {
      // Placed as the presses a change of an activity reports are, `pressEffects`, the press always stated.
      const at: Place = {
        kind: 'key',
        owner,
        key: one.key,
        press: one.press,
      };
      if (known.has(pressAt(at))) return [];

      const was = actionWords(one.was);
      const now = actionWords(one.now);

      return [{
        place: at,
        effect: 'changed',
        message: `${whose} ${pressWords(one)} sent ${was} and sends ${now} now`,
      }];
    });

    const mapped = changed.deviceKeys.get(id) ?? [];
    effects.push(...pressed({ device: id }, `${name}'s own map's`, mapped));
    for (const activity of users) {
      const keys = changed.keys.get(activity.id!) ?? [];
      effects.push(...pressed({ activity: activity.id! }, `activity ${activity.name}'s`, keys));
    }
  }

  return { document: next, effects };

}

/**
 * Add an activity, last in the activity menu, under an id no activity has carried: its devices by id, each with
 * its roles and the input it is switched to, or none. Refused over the model's activity count, under a name another
 * activity has, with a device the document does not hold or names twice, and with a role no activity has. An input is
 * not judged here: whether a device has it is the check's to say, so an activity can be put together before every
 * choice is made.
 *
 * **Its whole map is written with it**: every key the model has for an activity's map, with the command its rules
 * put there from the devices it is made with and their roles, or with nothing, as `resetKeys` writes it. A device given
 * to it later moves no key; a person resets its keys for the rules' answer then. None on a model whose activities bind
 * no key, the Harmony 300 and 350, or whose family works out none.
 *
 * Not built yet: a model no family builds for, which `capabilitiesOf` shows by leaving out its `properties.family`.
 */
export function addActivity(document: Recipe, activity: NewActivity): Change {
  changeable(document);
  const { maxActivities } = limitsOf(document.model, 'recipe.addActivity');
  const whole: Place = { kind: 'document' };
  given(activity, 'the activity', whole);
  const name = named(activity.name, 'the activity');
  if (document.activities.some((one) => one.name === name)) {
    throw new ChangeRefused('invalid', whole, `the document already holds an activity named ${name}`);
  }
  // A type outside Logitech's list is the reader's to refuse, `finished` below, as `invalid` here at the document.
  if (typeof activity.type !== 'string' || activity.type === '') {
    throw new ChangeRefused('invalid', whole, `activity ${name} states no type`);
  }
  if (!Array.isArray(activity.devices)) throw new ChangeRefused('invalid', whole, `activity ${name}'s devices are not a list`);
  // A new activity is switched on, so it counts against the remote's limit as every activity taking part does, once it
  // uses a device: one with none takes no part, and is added whatever the limit, as a start a person
  // fills in.
  if (maxActivities !== undefined && activity.devices.length > 0 && takingPartCount(document) >= maxActivities) {
    throw new ChangeRefused('over-limit', whole, activityLimitMessage(document.model.name, maxActivities, 'holds that many'));
  }
  const devices = chosenDevices(document, name, activity.devices);
  const { id, document: counted } = givenId(document, 'activity');
  const added: RecipeActivity = { id, name, type: activity.type, devices };
  const next: Recipe = { ...counted, activities: [...counted.activities, added] };
  // Its whole map, worked out once, now, from the devices it is made with: a device joining it later moves no key.
  const mapped = withOwnerKeys(next, { activity: id }, workedOutWhereKnown(next, { activity: id }));
  return { document: finished(mapped, whole), effects: [] };
}

/**
 * **The activities a remote is given**: those that take part, switched on and using a device,
 * `leftOutBecause`. The limit on activities is the remote's, so it counts these and not the ones a build leaves out,
 * and `check`, `addActivity` and `setActivity` count alike.
 */
const activitiesTakingPart = (document: Recipe): RecipeActivity[] => document.activities.filter((one) => leftOutBecause(one) === undefined);
const takingPartCount = (document: Recipe): number => activitiesTakingPart(document).length;

/** The sentence an activity over the model's limit is told in, by what the document holds. */
const activityLimitMessage = (model: string, max: number, holds: string): string =>
  `a ${model} holds ${max} ${max === 1 ? 'activity' : 'activities'} switched on with a device, and the document ${holds}`;

/** The sentence for an activity a change leaves with no device, which a removal and `setActivity` both say. */
const noDeviceMessage = (name: string): string =>
  `activity ${name} uses no device now, so a build and a sync leave it out until a device is added`;

/**
 * **Why a model takes no activity opening on `screen`**, or undefined where it takes it, the one judgement
 * `setActivity` refuses by and `check` lists by: a model without a screen opens an activity on none, as its
 * capabilities say; a family that names its screens, `FamilyMaps.openingScreens`, takes those words and no other but
 * the screens it names as not built yet, `FamilyMaps.unbuiltOpeningScreens`, which the remote has. A family naming none
 * has not been read for it, which `openingScreen` answers as not built, as it answers a screen not built yet.
 */
function openingScreenRefusal(model: RecipeModel, screen: string, asked: Asked): string | undefined {
  if (screenless(model, asked)) return `a ${model.name} has no screen, so an activity opens on none`;
  const maps = mapsOf(model, asked)?.maps;
  const words = maps?.openingScreens;
  const unbuilt = (maps?.unbuiltOpeningScreens ?? []).includes(screen);
  if (words !== undefined && !words.includes(screen) && !unbuilt) return `an activity of a ${model.name} opens on ${words.join(', ')}, and not on ${screen}`;
  return undefined;
}

/**
 * The screen an activity opens on, held to the model, or the answer why not: not on this model, `openingScreenRefusal`,
 * and not built where the model's family names no screens yet, since then nobody has said which words it takes, or
 * names this one among those its build does not open an activity on yet.
 */
function openingScreen(model: RecipeModel, screen: string, place: Place, asked: Asked): string {
  const why = openingScreenRefusal(model, screen, asked);
  if (why !== undefined) throw new ChangeRefused('not-on-this-model', place, why);
  const maps = mapsOf(model, asked)?.maps;
  if (maps?.openingScreens === undefined) return notBuilt(`recipe.setActivity for the screen a ${model.name}'s activity opens on`);
  if ((maps.unbuiltOpeningScreens ?? []).includes(screen)) return notBuilt(`recipe.setActivity for a ${model.name}'s activity opening on ${screen}`);
  return screen;
}

/**
 * Change an activity, member by member: its name, its kind, its devices with their roles and inputs, whole and in
 * the order given; the screen it opens on; whether it shows the favourite channels, true
 * taking the mark off the activity that had it, which is reported; the order it switches its devices on and off in; and its extra steps at its start and its end, each list whole, a sequence of its own by id. `'default'`, or
 * an empty list of steps, gives a member back.
 *
 * **Its devices changed, what names them follows**: a power order loses a device no longer used and puts one newly
 * used last; a step of its sequences, or at its start or end, that sends to a device no longer used stays as it is, as
 * a step to a device the activity does not use is written by any change, and `check` lists it where the model's family
 * refuses it, `stepsOutsideTheActivity`; and each role a device had that
 * no device of the activity has afterwards is an effect at that role, naming the activity and the role, as a removal of
 * the device reports it. **Its keys stay as the document states them**: a device joining moves no key, and a key
 * sending to a device that left stays, as a step does, until a person changes it or resets the activity's keys,
 * `resetKeys`; a press whose answer the change made otherwise is still an effect at that key, read off the maps with
 * `sources`, which a change of the devices alone no longer makes. **No mark is set**: the person making the change is
 * looking at the activity.
 * **Whether it is switched on**: false keeps it out of every build and sync, true switches it on again, the same
 * activity under the same id, refused as over the limit where the model takes no more activities that take part.
 * **Its devices all dropped**, it is kept and takes no part: a build and a sync leave it out, which is an
 * effect at the activity; given a device again, it takes part again, refused as over the limit as switching on is.
 * Taking out of the build the activity that shows the favourite channels, either way, is an effect at it, saying that
 * no activity shows them while it is out: nothing gives them to another.
 * **Its devices or roles changed so that none of it changes channels**, while it shows the favourite channels, it
 * shows none, as a removal of that device leaves it: its mark goes, and an opening on the screen of the favourites gives
 * way to its default screen, each an effect at the activity, unless the change states the mark or the opening screen
 * itself.
 * **Its activity key**, the key that starts it, by its place counted from 0 or none: put on a key another activity holds,
 * that one is taken off it and put on none, and every other activity whose key the change made otherwise is an effect
 * at that activity, saying the key it is started by now or that it is on none. Refused as not on this model where the
 * model has no activity keys, and as over its keys for a place past them.
 * **This writes the document**: whether the model's build reads a stated member is what `check` lists.
 *
 * Not built yet: its activity key, on a model whose family puts no activity on a key a document states; the screen
 * it opens on, for a model whose family does not name its screens yet; and, for a model no family builds for, which `capabilitiesOf` shows by leaving out its
 * `properties.family`, a screen to open on and a change that makes the activity take part again.
 */
export function setActivity(document: Recipe, activity: ActivityId, changes: ActivityChanges, sources?: QuestionSources): Change {
  changeable(document);
  const now = activityOf(document, activity);
  given(changes, `activity ${now.name}'s changes`, { kind: 'activity', activity });
  const place: Place = { kind: 'activity', activity };
  const onKey = changes.activityKey === undefined ? undefined : activityKeyGiven(document, changes.activityKey, place);
  let name = now.name;
  if (changes.name !== undefined) {
    name = named(changes.name, 'the activity', place);
    if (document.activities.some((one) => one.id !== activity && one.name === name)) {
      throw new ChangeRefused('invalid', place, `the document already holds an activity named ${name}`);
    }
  }
  // A type outside Logitech's list is the reader's to refuse, where the change is finished, as `invalid` at the activity.
  if (changes.type !== undefined && (typeof changes.type !== 'string' || changes.type === '')) {
    throw new ChangeRefused('invalid', place, `activity ${name} states no type`);
  }
  const used = changes.devices === undefined ? now.devices : chosenDevices(document, name, changes.devices);
  const usedNames = new Set(used.map((one) => one.device));
  // The power order: the one given, the family's for `'default'`, or the stated one following the devices.
  let order: readonly string[] | undefined = now.powerOrder;
  if (changes.powerOrder !== undefined) {
    order = changes.powerOrder === 'default' ? undefined : changes.powerOrder.map((id) => deviceOf(document, id).name);
  } else if (order !== undefined && changes.devices !== undefined) {
    const was = order;
    order = [...was.filter((one) => usedNames.has(one)), ...used.map((one) => one.device).filter((one) => !was.includes(one))];
  }
  if (order !== undefined && order.length === 0 && used.length === 0) order = undefined;
  const target: RecipeActivity = { ...now, devices: used };
  const steps = (when: 'start' | 'end'): readonly RecipeActivityStep[] | undefined => {
    const given = changes[when];
    if (given === undefined) return now[when];
    if (given === 'default' || (Array.isArray(given) && given.length === 0)) return undefined;
    return activitySteps(document, target, given, { kind: 'activity', activity });
  };
  // The activity showing the favourite channels whose devices or roles change so that no device of it changes channels
  // any more: the favourites belong to the device that tunes them, so it shows none, and the change settles it as a
  // removal of that device does, the mark and an opening on the favourites screen going, each said; unless
  // the change states either itself.
  const shower = favouritesShower(document)?.id === activity;
  const tuner = now.devices.find((one) => one.roles.includes('ChannelChanging'))?.device;
  const untuned = shower && changes.devices !== undefined && !changesChannels({ ...now, devices: used });
  const favouritesScreen = favouritesScreenOf(document.model);
  const dropsMark = untuned && changes.favourites === undefined;
  const dropsOpening = untuned && changes.opensOn === undefined && favouritesScreen !== undefined
    && now.opensOn === favouritesScreen;
  const opensOn = dropsOpening ? undefined
    : changes.opensOn === undefined ? now.opensOn : changes.opensOn === 'default' ? undefined
    : openingScreen(document.model, named(changes.opensOn, `activity ${name}'s opening screen`, place), place, 'recipe.setActivity');
  if (changes.favourites !== undefined && changes.favourites !== 'default' && typeof changes.favourites !== 'boolean') {
    throw new ChangeRefused('invalid', place, `whether activity ${name} shows the favourites is neither true nor false`);
  }
  const holds = dropsMark ? undefined
    : changes.favourites === undefined ? now.favourites : changes.favourites === 'default' ? undefined : changes.favourites;
  if (changes.enabled !== undefined && typeof changes.enabled !== 'boolean') {
    throw new ChangeRefused('invalid', place, `whether activity ${name} is switched on is neither true nor false`);
  }
  // Switched off is stated as false and on by leaving the field out, so an activity switched on again is the one it was.
  const enabled = changes.enabled === undefined ? now.enabled : changes.enabled ? undefined : false;
  // Its own icon by name, `'none'` giving the type's back. Whether the name is one of the set is the check's to say,
  // since the set is a file the codec may not have been supplied.
  const icon = changes.icon === undefined ? now.icon
    : changes.icon === 'none' ? undefined
    : named(changes.icon, `activity ${name}'s icon`, place);
  const changed: RecipeActivity = {
    ...without(now, 'name', 'type', 'devices', 'opensOn', 'activityKey', 'icon', 'favourites', 'powerOrder', 'start', 'end', 'enabled'),
    name, type: changes.type ?? now.type, devices: used,
    ...stated('opensOn', opensOn),
    ...stated('activityKey', onKey === undefined ? now.activityKey : onKey === 'default' ? undefined : onKey),
    ...stated('icon', icon),
    ...stated('favourites', holds),
    ...stated('powerOrder', order),
    ...stated('start', steps('start')),
    ...stated('end', steps('end')),
    ...stated('enabled', enabled),
  };
  // Whether it takes part before and after: switched on and using a device. One that comes to take part,
  // switched on or given a device, is refused past the remote's limit, which counts those that take part, as
  // `addActivity` is.
  const wasIn = leftOutBecause(now) === undefined;
  const out = leftOutBecause(changed);
  if (!wasIn && out === undefined) {
    const { maxActivities } = limitsOf(document.model, 'recipe.setActivity');
    if (maxActivities !== undefined && takingPartCount(document) >= maxActivities) {
      throw new ChangeRefused('over-limit', place, activityLimitMessage(document.model.name, maxActivities, 'holds that many'));
    }
  }
  let next = withActivity(document, changed);
  // One activity per activity key: put on a key, the activity that held it is taken off and put on none, whether it
  // stated the key or held it by its type, so it does not take the key back once this one leaves it.
  if (typeof onKey === 'number') {
    next = withKeyTaken(
      document,
      next,
      activity,
      onKey,
    );
  }

  // A role a device had that no device of the activity has after the change, a device dropped or its roles changed, is
  // told to a person at the role, as a removal of the device tells it: the activity is kept, only the role has no device.
  const effects: Effect[] = changes.devices === undefined ? [] : rolesLeft(now.devices, used).map(({ role, device }): Effect => ({
    place: { kind: 'role', activity, role }, effect: 'changed', message: roleLeftMessage(`activity ${name}'s role ${role}`, device),
  }));
  // Every press of the activity the change of its devices or roles made otherwise is told as an effect at the key:
  // no mark, since the person making the change is looking at the activity.
  if (changes.devices !== undefined) effects.push(...pressEffects(document, next, changed, sources));
  // Its last device dropped while it took part: kept, and left out of every build and sync from now on,
  // which a person is told, since the remote will no longer show it.
  if (wasIn && out === 'no-device') effects.push({ place, effect: 'changed', message: noDeviceMessage(name) });
  if (holds === true) {
    // One activity is marked to show the favourite channels: the one that was gives up the mark, which a person is
    // told, as showing them only where it did, `favouritesShower`.
    const showing = favouritesShower(document)?.id;
    next = {
      ...next,
      activities: next.activities.map((one) => {
        if (one.id === activity || one.favourites !== true) return one;
        const message = one.id === showing
          ? `activity ${one.name} no longer shows the favourite channels, and activity ${name} is marked to show them`
          : `activity ${one.name} is no longer marked to show the favourite channels, and activity ${name} is`;
        effects.push({ place: { kind: 'activity', activity: one.id! }, effect: 'changed', message });
        return without(one, 'favourites');
      }),
    };
  }
  // No device of it changing channels any more: the favourites it showed went with that device's role, and an opening on
  // them gives way to its default screen, as a removal of the device says it.
  if (dropsMark) {
    effects.push({
      place,
      effect: 'changed',
      message: `activity ${name} showed ${tuner}'s favourite channels, and no device of it changes channels now, so it `
        + 'shows none',
    });
  }
  if (dropsOpening) {
    effects.push({
      place,
      effect: 'changed',
      message: `activity ${name} opened on the favourite channels, and opens on its default screen now`,
    });
  }
  // Taken out of the build while it shows the favourite channels, switched off or left with no device and its mark
  // kept: nothing moves them to another activity, and a person is told that none shows them while it is out.
  if (wasIn && out !== undefined && shower && !dropsMark) {
    const whileOut = out === 'switched-off' ? 'while it is switched off' : 'while it uses no device';
    effects.push({
      place,
      effect: 'changed',
      message: `activity ${name} showed the favourite channels, and ${whileOut} no activity shows them`,
    });
  }
  // Every other activity whose activity key the change made otherwise, whichever member it changed, is told at that
  // activity: the one taken off the key, and one taking its type's key back or losing it as this one comes or goes.
  effects.push(...activityKeyEffects(document, next, activity));
  return { document: finished(next, place), effects };
}

/**
 * **The activity keys of a document's model and the key each type of activity takes**, where the model's build puts an
 * activity on a key a document states, `buildsActivityKeys`: the keys by their printed names in the family's order, the
 * order a document counts them in, and the family's choice by type with the document's own choices over it, as the
 * build reads them. Undefined on every other model.
 */
function activityKeysOfModel(document: Recipe): { keys: readonly string[]; byType: Readonly<Record<string, string | undefined>> } | undefined {

  let family: ModelChoice['family'];
  try {
    family = chooseByModel(document.model).family;
  } catch (error) {
    if (error instanceof NoFamilyError) return undefined;
    throw error;
  }
  if (!buildsActivityKeys(family) || family.kind !== 'compiled') return undefined;

  // A type a document's choices give no key is written `null` there, and takes none.
  const own = (document.choices?.activityKeys ?? {}) as Readonly<Record<string, string | null>>;
  const byType = {
    ...family.choices.activityKeys,
    ...Object.fromEntries(Object.entries(own).map(([type, key]) => [type, key ?? undefined])),
  };

  return { keys: family.activityKeyEditor!.keys, byType };

}

/**
 * The activity key a change gives, held to the model, or the answer why not: **not on this model** where the model has
 * no activity key to choose, as its capabilities say, the Harmony One, 300, 350 and 885 and the Harmony
 * Touch; **not built** where its family's build puts no activity on a key a document states; a place that is no whole
 * number from 0 **invalid**, and one past the model's keys **not on this model**, naming the keys there are.
 */
function activityKeyGiven(document: Recipe, given: unknown, place: Place): number | 'none' | 'default' {

  const { model } = document;
  const asked: Asked = 'recipe.setActivity';

  if (lacks(model, 'activityKeys', asked)) {
    throw new ChangeRefused(
      'not-on-this-model',
      place,
      `a ${model.name} has no activity keys to choose an activity for`,
    );
  }

  const ours = activityKeysOfModel(document);
  if (ours === undefined) return notBuilt(`recipe.setActivity for its activity key on the ${model.name}`);
  if (given === 'none' || given === 'default') return given;
  if (!Number.isSafeInteger(given) || (given as number) < 0) {
    throw new ChangeRefused(
      'invalid',
      place,
      'an activity key is a place counted from 0, or none',
    );
  }

  if ((given as number) >= ours.keys.length) {
    const named = ours.keys.map((key, at) => `${at} ${key}`).join(', ');
    throw new ChangeRefused(
      'not-on-this-model',
      place,
      `a ${model.name} has ${ours.keys.length} activity keys, counted from 0: ${named}, and no key ${given as number}`,
    );
  }

  return given as number;

}

/**
 * `next` with activity key `onKey` taken off every activity but `activity`: one stating it, and the one that held it by
 * its type in `before`, the document as it was before the change, each put on none.
 */
function withKeyTaken(before: Recipe, next: Recipe, activity: ActivityId, onKey: number): Recipe {

  const ours = activityKeysOfModel(before);
  const holders = ours === undefined ? [] : activityKeyHolders(
    before,
    ours.keys,
    ours.byType,
  );
  const heldByType = before.activities
    .find((one) => one.id !== activity && one.name === holders[onKey] && one.activityKey === undefined)
    ?.id;

  return {
    ...next,
    activities: next.activities.map((one) => {
      if (one.id === activity) return one;
      if (one.activityKey === onKey || one.id === heldByType) return { ...one, activityKey: 'none' as const };
      return one;
    }),
  };

}

/**
 * **What a change did to the activity keys of every activity but `activity`**, one effect at each activity whose key
 * differs between `before` and `after`, as the build reads them, `activityKeyHolders`: none on a model whose build puts
 * no activity on a key.
 */
function activityKeyEffects(before: Recipe, after: Recipe, activity: ActivityId): Effect[] {

  const ours = activityKeysOfModel(after);
  if (ours === undefined) return [];

  const keyOf = (document: Recipe): Map<string, string> => {

    const holders = activityKeyHolders(
      document,
      ours.keys,
      ours.byType,
    );

    return new Map(holders.flatMap((name, at) => (name === undefined ? [] : [[name, ours.keys[at]!] as const])));

  };
  const [was, is] = [keyOf(before), keyOf(after)];

  return after.activities.flatMap((one): Effect[] => {

    if (one.id === activity) return [];

    const old = before.activities.find((other) => other.id === one.id);
    const [then, now] = [old === undefined ? undefined : was.get(old.name), is.get(one.name)];
    if (then === now) return [];

    const message = now === undefined
      ? `activity ${one.name} was started by the ${then!} key, and is on no activity key now`
      : `activity ${one.name} is started by the ${now} key now`;

    return [{
      place: {
        kind: 'activity',
        activity: one.id!,
      },
      effect: 'changed',
      message,
    }];

  });

}

/**
 * **Mark an activity as needing attention by hand**: an application may have reasons of its own, a
 * person's note, a device it knows to be faulty. The reason is added to whatever the activity's mark already holds, as
 * `marked` with the sentence given, without the space around it, and no device or key, and the activity is still built
 * and synced as it is. Refused as `invalid` for a sentence with nothing in it.
 */
export function markAttention(document: Recipe, activity: ActivityId, message: string): Change {
  changeable(document);
  const now = activityOf(document, activity);
  const place: Place = { kind: 'attention', activity };
  // A sentence a person reads, kept as given; one with nothing in it gives no reason, and a mark is never set without one.
  if (typeof message !== 'string' || message.trim() === '') {
    throw new ChangeRefused('invalid', place, `the reason activity ${now.name} needs attention says nothing`);
  }
  // Kept without the space around it, which a person typing a note leaves by accident and a list shows as a gap.
  const said = message.trim();
  const changed: RecipeActivity = { ...now, attention: [...(now.attention ?? []), { happened: 'marked', message: said }] };
  return { document: finished(withActivity(document, changed), place), effects: [] };
}

/**
 * **Clear an activity's mark of needing attention**: every reason at once, the one call an
 * application makes once a person has seen why. When it does so is the application's business; nothing here clears a
 * mark of its own accord, since only a person can say the activity is now as they want it. An activity with no mark is
 * left as it is.
 */
export function clearAttention(document: Recipe, activity: ActivityId): Change {
  changeable(document);
  const now = activityOf(document, activity);
  return { document: finished(withActivity(document, without(now, 'attention')), { kind: 'attention', activity }), effects: [] };
}

/**
 * Add a sequence to an activity, last among its sequences, under an id no sequence has carried: its name, once
 * within the activity, and its steps, each a command of a device of the document or a pause in tenths of a second, at
 * least one sending a command. It sends nothing until a key, a screen entry or an extra step of the same
 * activity runs it, by its id.
 */
export function addSequence(document: Recipe, activity: ActivityId, sequence: NewSequence): Change {
  changeable(document);
  const owner = activityOf(document, activity);
  const place: Place = { kind: 'activity', activity };
  given(sequence, 'the sequence', place);
  const name = named(sequence.name, 'the sequence', place);
  // One name is one sequence in an activity, either form, since a key and a screen entry name it by its name underneath.
  const taken = [...(owner.sequences ?? []).map((one) => one.name), ...screenAndSubscreenEntries(owner).flatMap(({ item }) => ('sequence' in item ? [item.sequence] : []))];
  if (taken.includes(name)) throw new ChangeRefused('invalid', place, `activity ${owner.name} already has a sequence named ${name}`);
  const steps = sequenceSteps(document, sequence.steps, place);
  const { id, document: counted } = givenId(document, 'sequence');
  const next = withActivity(counted, { ...owner, sequences: [...(owner.sequences ?? []), { id, name, steps }] });
  return { document: finished(next, place), effects: [] };
}

/**
 * Change a sequence's name or its steps. A new name follows it everywhere its activity runs it, a key, a screen
 * entry and an extra step; the steps are given whole, as `addSequence` takes them.
 */
export function setSequence(document: Recipe, sequence: SequenceId, changes: Partial<NewSequence>): Change {
  changeable(document);
  const { activity, sequence: now } = sequenceOf(document, sequence);
  const place: Place = { kind: 'sequence', sequence };
  given(changes, `the sequence ${now.name}'s changes`, place);
  let name = now.name;
  if (changes.name !== undefined) {
    name = named(changes.name, 'the sequence', place);
    const taken = (activity.sequences ?? []).filter((one) => one.id !== sequence).map((one) => one.name);
    if (taken.includes(name)) throw new ChangeRefused('invalid', place, `activity ${activity.name} already has a sequence named ${name}`);
  }
  const steps = changes.steps === undefined ? now.steps : sequenceSteps(document, changes.steps, place);
  let changed: RecipeActivity = { ...activity, sequences: (activity.sequences ?? []).map((one) => (one.id === sequence ? { ...one, steps } : one)) };
  if (name !== now.name) changed = renamedSequence(changed, now.name, name);
  return { document: finished(withActivity(document, changed), place), effects: [] };
}

/**
 * Say what a key does, in an activity, or for a device in device mode, for each press the key has on the
 * model: `short`, absent, the first command; `held`, the long press; `double`, a gesture pressed twice. What it
 * does: a command of any device of the document, a sequence of the activity's own by its id, or nothing; `'default'`
 * writes what the family works out for that press now, as `resetKeys` does for the whole map, with `sources` serving a
 * device the document carries no definition of, and takes the press out, which does nothing, on a model whose family
 * works out no key. The key keeps its place among the owner's keys. Judged by the model's places, the ones `keyNames`
 * lists and the build binds by:
 *
 * * **not on this model**, `ChangeRefused` `not-on-this-model`: a press the key does not have, a held press on a Harmony
 *   One; a key only the other kind of owner binds, a gesture in a device's own map; and a choice the model's family
 *   refuses, `FamilyMaps.refusedChoice`, such as a command a Harmony Touch's number pad draws on no key;
 * * **unknown**: a word that is no key of the model, a key the remote binds outside every map, with the reason, and a
 *   device, a command or a sequence the document does not hold, or a sequence of another activity;
 * * **invalid**: a sequence on a device's own map, since a device has no sequences.
 *
 * Not built yet, `NotBuiltError`: a choice on a key `keyNames` lists as not built; every choice on a model whose
 * family has no key maps yet, where `keyNames` answers not built yet as well, but a short press on a key the family's
 * build names, in a map its build binds a choice in: a device's own alone on a Harmony 300 or 350, whose activity has
 * no map, so a key's word there is one of either printing's and the build holds it to the configuration's; and every
 * choice on a model no family builds for, which `capabilitiesOf` shows by leaving out its
 * `properties.family`.
 *
 * Giving a press back is judged by none of these, so a document that holds a choice can always be put right; it is
 * refused only where what the family works out cannot be read, as the questions are, a device carrying no definition
 * with no archive given, or on a Harmony 300 or 350 a document whose build stops. A press stated as the family works it
 * out is never refused as the family's choice beyond its places, since it is the family's own. **This writes the
 * document**: whether the model's build takes a held press or a sequence on a key is what `check` lists.
 */
export function setKey(document: Recipe, key: KeyPlace, action: KeyAction | 'default', sources?: QuestionSources): Change {
  changeable(document);
  given(key, 'a key', { kind: 'document' });
  ownerGiven(key.owner);
  const place: Place = { kind: 'key', owner: key.owner, key: key.key, ...(key.press === undefined ? {} : { press: key.press }) };
  // A word and never a number: a scan code is one family's, and a document naming one would point at another key
  // once moved to another model.
  if (typeof key.key !== 'string' || key.key === '') throw new ChangeRefused('invalid', place, `${String(key.key)} is no key's name`);
  const press: RecipePress = key.press ?? 'short';
  if (press !== 'short' && press !== 'held' && press !== 'double') throw new ChangeRefused('invalid', place, `${String(press)} is no press`);
  const kind = kindOf(key.owner);
  const owner = 'device' in key.owner ? deviceOf(document, key.owner.device) : activityOf(document, key.owner.activity);
  const what = 'device' in key.owner ? `${owner.name}'s own map` : `activity ${owner.name}`;
  const model = document.model.name;
  let chosen: RecipeKeyAction | undefined;
  if (action !== 'default') {
    const asked: Asked = 'recipe.setKey';
    const found = mapsOf(document.model, asked);
    if (found === undefined) {
      // A model whose family states no places: the builder's own list of words, where it has one, as before maps.
      const names = keyNamesOf(document.model, asked);
      if (names === undefined || !keyOwnerBuilt(document.model, kind, asked)) return notBuilt(`recipe.setKey for the ${model}`);
      if (!names.includes(key.key)) {
        // A key the remote binds outside every map, a device key or Watch TV, is refused as the maps' route refuses one.
        const outside = builtPlacesOf(document.model, asked)?.find((one) => one.key === key.key && one.boundBy === 'remote');
        if (outside !== undefined) {
          throw new ChangeRefused(
            'unknown',
            place,
            `a ${model}'s maps bind no key named ${key.key}: ${outside.why ?? 'the configuration binds it outside them'}`,
          );
        }
        throw noSuchKey(model, key.key, place);
      }
      if (press === 'held') return notBuilt('recipe.setKey for a held press');
      if (press === 'double') return notBuilt('recipe.setKey for a double press');
    } else {
      const at = found.maps.places(found.skin).find((one) => one.key === key.key);
      if (at === undefined) throw noSuchKey(model, key.key, place);
      if (at.boundBy === 'remote') throw new ChangeRefused('unknown', place, `a ${model}'s maps bind no key named ${key.key}: ${at.why ?? 'the configuration binds it outside them'}`);
      if (!binds(at, kind)) {
        throw new ChangeRefused('not-on-this-model', place, `on a ${model} only ${at.boundBy === 'device' ? 'a device\'s own map' : 'an activity\'s map'} binds the ${key.key} key`);
      }
      if (!at.presses.includes(press)) throw new ChangeRefused('not-on-this-model', place, `a ${model}'s ${key.key} key has no ${press} press`);
      if (!at.built) return notBuilt(`recipe.setKey for a ${model}'s ${key.key} key`);
    }
    if (typeof action !== 'object' || action === null) throw new ChangeRefused('invalid', place, 'what was given for the key is no action');
    if ('nothing' in action) {
      chosen = { nothing: true };
    } else if ('sequence' in action) {
      if (!('activity' in key.owner)) throw new ChangeRefused('invalid', place, `${what} runs no sequence: a sequence is an activity's, and a device has none`);
      chosen = { sequence: ownSequence(document, owner as RecipeActivity, action.sequence).name };
    } else {
      const device = deviceOf(document, action.device);
      chosen = { device: device.name, command: commandKnown(device, action.device, action.command) };
    }
    // What the family refuses beyond its places, asked of the choice as the document will state it.
    const why = found?.maps.refusedChoice?.(found.skin, {
      owner: kind, what, key: key.key, press, action: chosen,
      commandsOf: (name) => {
        const device = document.devices.find((one) => one.name === name);
        const known = device === undefined ? undefined : knownCommands(device);
        return known === undefined ? undefined : [...known];
      },
    });
    // A choice of what the family works out for the press is the family's own, which its build takes.
    const stating = chosen;
    const ownDefault = why === undefined ? false : workedOutKeysOf(document, key.owner, sources)
      ?.some((one) => one.key === key.key && (one.press ?? 'short') === press && sameAction(one.action, stating)) === true;
    if (why !== undefined && !ownDefault) throw new ChangeRefused('not-on-this-model', place, why);
  }
  // Given back, the press does what the family works out for it, written as any choice is, so it stays that until a
  // person changes it; on a model whose family works out no key, the press is taken out and does nothing.
  if (chosen === undefined) {
    chosen = workedOutKeysOf(document, key.owner, sources)
      ?.find((one) => one.key === key.key && (one.press ?? 'short') === press)
      ?.action;
  }
  /** The owner's keys with this key and press replaced where it stands, or added last; none left is no field. */
  const replaced = (keys: readonly RecipeKey[] | undefined): readonly RecipeKey[] | undefined => {
    const now = keys ?? [];
    const at = now.findIndex((one) => one.key === key.key && (one.press ?? 'short') === press);
    const others = now.filter((_, index) => index !== at);
    if (chosen === undefined) return others.length === 0 ? undefined : others;
    const one: RecipeKey = { key: key.key, ...(press === 'short' ? {} : { press }), action: chosen };
    return at === -1 ? [...now, one] : now.map((each, index) => (index === at ? one : each));
  };
  const next = withOwnerKeys(document, key.owner, replaced(owner.keys));
  return { document: finished(next, place), effects: [] };
}

/**
 * **Work an owner's keys out again**, a device's own map or an activity's, and write the whole map into the document:
 * every key the model has for that owner, with the command the model's rules put there or with nothing, as `addDevice`
 * and `addActivity` write it. The one step that moves keys to what the rules give now: a command taken away, a
 * catalogue entry changed and a device joining an activity move no key by themselves. Every press it changes is an
 * effect at that key, saying what it did and does.
 *
 * `sources` serves a device the document carries no definition of. Refused where the rules refuse, a device whose
 * commands cannot be read. Not built yet: a model whose family works out no key, which `keyNames` answers as not built.
 */
export function resetKeys(document: Recipe, owner: Owner, sources?: QuestionSources): Change {
  changeable(document);
  ownerGiven(owner);
  const place: Place = 'device' in owner ? { kind: 'device', device: owner.device } : { kind: 'activity', activity: owner.activity };
  const target = 'device' in owner ? deviceOf(document, owner.device) : activityOf(document, owner.activity);
  const keys = workedOutKeysOf(document, owner, sources);
  if (keys === undefined) return notBuilt(`recipe.resetKeys for the ${document.model.name}`);
  const effects = keys.flatMap((one): Effect[] => {
    const press = one.press ?? 'short';
    const was = (target.keys ?? []).find((each) => each.key === one.key && (each.press ?? 'short') === press)?.action ?? { nothing: true };
    if (sameAction(was, one.action)) return [];
    return [{
      place: { kind: 'key', owner, key: one.key, press },
      effect: 'changed',
      message: `${'device' in owner ? `${target.name}'s own map's` : `activity ${target.name}'s`} ${pressWords({ key: one.key, press })} `
        + `sent ${actionWords(was)} and sends ${actionWords(one.action)} now`,
    }];
  });
  return { document: finished(withOwnerKeys(document, owner, keys), place), effects };
}

/**
 * Say what an owner's screen shows, the list whole and in order; `'default'` gives it back to what the
 * family derives. An entry is a device's command, any device of the document as device mode sends to any, with a
 * label of its own or the command's, or an icon or nothing in its place, and a colour circle behind it or none, decision
 * 53; or, on an activity's screen, one of its own sequences by its id. An empty list is
 * a screen a person emptied, which is not the default.
 *
 * Refused: a screen on a model that has none, `not-on-this-model`; a sequence on a device's screen, since a device has
 * none; a device, a command or a sequence the document does not hold. **This writes the document**: whether the
 * model's build reads a stated screen is what `check` lists.
 *
 * **An entry may open one of the owner's subscreens**, `{ subscreen }` by its name, `addSubscreen`: refused as unknown
 * where the owner has none of that name. Whether the model's build makes one is what `check` lists, as for the rest.
 *
 * Not built yet: a label of a sequence's own, which the document has no field for, on every model; and every screen but
 * the default, for a model no family builds for, which `capabilitiesOf` shows by leaving out its `properties.family`.
 */
export function setScreen(document: Recipe, owner: Owner, items: readonly ScreenItem[] | 'default'): Change {
  changeable(document);
  ownerGiven(owner);
  const isDevice = 'device' in owner;
  const place: Place = isDevice ? { kind: 'device', device: owner.device } : { kind: 'activity', activity: owner.activity };
  const target = isDevice ? deviceOf(document, owner.device) : activityOf(document, owner.activity);
  let entries: RecipeScreenItem[] | undefined;
  if (items !== 'default') {
    if (panelOf(document.model, 'recipe.setScreen') === 'none') throw new ChangeRefused('not-on-this-model', place, `a ${document.model.name} has no screen`);
    entries = screenEntriesGiven(document, owner, target, items, place, undefined);
  }
  const next = isDevice
    ? withDevice(document, { ...without(target as RecipeDevice, 'screen'), ...stated('screen', entries as RecipeDeviceScreenItem[] | undefined) })
    : withActivity(document, { ...without(target as RecipeActivity, 'screen'), ...stated('screen', entries) });
  return { document: finished(next, place), effects: [] };
}

/**
 * **A screen's or a subscreen's entries as the document states them**, each held as `setScreen` describes: a command of a
 * device the document holds, with its label and its look; on an activity's, one of its sequences; and an entry opening
 * one of the owner's subscreens by its name. `subscreen` names the subscreen the entries sit on, for the places a refusal
 * points at.
 */
function screenEntriesGiven(
  document: Recipe,
  owner: Owner,
  target: RecipeDevice | RecipeActivity,
  items: unknown,
  place: Place,
  subscreen: string | undefined,
): RecipeScreenItem[] {

  if (!Array.isArray(items)) throw new ChangeRefused('invalid', place, 'a screen\'s entries are not a list');

  const isDevice = 'device' in owner;

  return (items as readonly ScreenItem[]).map((item, at): RecipeScreenItem => {
    const here: Place = { kind: 'screen-item', owner, item: at, ...stated('subscreen', subscreen) };
    if (item === null || typeof item !== 'object') throw new ChangeRefused('invalid', here, 'a screen entry is no entry');
    if ('subscreen' in item) {
      const name = named(item.subscreen, 'the subscreen an entry opens', here);
      if (!(target.subscreens ?? []).some((one) => one.name === name)) {
        throw new ChangeRefused('unknown', here, `${target.name} has no subscreen named ${name}`);
      }
      return { subscreen: name };
    }
    const label = item.label === undefined ? undefined : named(item.label, 'a screen entry\'s label', here);
    if ('channel' in item) {
      if (isDevice) throw new ChangeRefused('invalid', here, `${target.name}'s screen tunes no channel: a device's own screen shows its commands`);
      if (typeof item.channel !== 'string' || !/^[0-9]+$/.test(item.channel)) {
        throw new ChangeRefused('invalid', here, 'a channel is decimal digits written as text');
      }
      return {
        device: deviceOf(document, item.device).name,
        channel: item.channel,
        ...stated('label', label),
      };
    }
    if ('sequence' in item) {
      if (isDevice) throw new ChangeRefused('invalid', here, `${target.name}'s screen runs no sequence: a sequence is an activity's, and a device has none`);
      if (label !== undefined) return notBuilt('recipe.setScreen for a label of a sequence\'s own');
      return { sequence: ownSequence(document, target as RecipeActivity, item.sequence).name };
    }
    const device = deviceOf(document, item.device);
    return {
      device: device.name,
      command: commandKnown(device, item.device, item.command),
      ...stated('label', label),
      ...entryLookOf(item, here),
    };
  });

}

/** The document with an owner's screen and subscreens replaced as given, the rest of the owner as it was. */
function withEntries(
  document: Recipe,
  target: RecipeDevice | RecipeActivity,
  entries: { readonly screen?: readonly RecipeScreenItem[] | undefined; readonly subscreens?: readonly RecipeSubscreen<RecipeScreenItem>[] | undefined },
): Recipe {

  const subscreens = entries.subscreens === undefined || entries.subscreens.length === 0 ? undefined : entries.subscreens;
  const changed = { ...without(target, 'screen', 'subscreens'), ...stated('screen', entries.screen), ...stated('subscreens', subscreens) };

  return 'device' in target && typeof target.device === 'string' && document.devices.some((one) => one.id === target.id)
    ? withDevice(document, changed as RecipeDevice)
    : withActivity(document, changed as RecipeActivity);

}

/** An owner's subscreen by its name, refused as unknown where it has none of that name. */
function subscreenNamed(target: RecipeDevice | RecipeActivity, owner: Owner, name: unknown): RecipeSubscreen<RecipeScreenItem> {
  const place: Place = { kind: 'subscreen', owner, subscreen: String(name) };
  const found = (target.subscreens as readonly RecipeSubscreen<RecipeScreenItem>[] | undefined)?.find((one) => one.name === name);
  if (found === undefined) throw new ChangeRefused('unknown', place, `${target.name} has no subscreen named ${String(name)}`);
  return found;
}

/**
 * A subscreen as `addSubscreen` takes it: its name, which the entry opening it draws, and its entries in order, as
 * `setScreen` takes a screen's; none given is a subscreen with no entries yet.
 */
export interface NewSubscreen {
  readonly name: string;
  readonly screen?: readonly ScreenItem[];
  /** Its own background colour, `#rrggbb`, `RecipeSubscreen.colour`; left out, the family derives one. */
  readonly colour?: string;
}

/**
 * Where an entry of an owner's screen or of one of its subscreens is: the subscreen by its name, left out for the
 * owner's own screen, and the entry's position on it, counted from 0.
 */
export interface EntryPlace {
  readonly subscreen?: string;
  readonly item: number;
}

/**
 * **Add a subscreen to a device's or an activity's screen**: a screen of entries of the person's choosing, opened by an
 * entry drawn under its name, whose first entry goes back to the screen it was opened from. The entry opening it goes
 * last on the owner's screen, or on the subscreen `from` names, and can be moved, `moveEntry`. A subscreen may open
 * another.
 *
 * Refused: on a model with no screen, `not-on-this-model`; a name with nothing in it, or one another of the owner's
 * subscreens has; and, where the opening entry would go on the owner's own screen, a screen the owner does not state,
 * since its model lays that one out and the entry would have no place on it: state it first, `setScreen`. **This writes
 * the document**: whether the model's build makes a subscreen is what `check` lists, the Harmony One's and the Harmony
 * 600, 650, 665 and 700's builds alone making one.
 *
 * Not built yet: a label of a sequence's own on one of its entries, which the document has no field for, as for
 * `setScreen`.
 */
export function addSubscreen(document: Recipe, owner: Owner, subscreen: NewSubscreen, from?: string): Change {
  changeable(document);
  ownerGiven(owner);
  const target = 'device' in owner ? deviceOf(document, owner.device) : activityOf(document, owner.activity);
  const ownerPlace: Place = 'device' in owner ? { kind: 'device', device: owner.device } : { kind: 'activity', activity: owner.activity };
  given(subscreen, 'the subscreen', ownerPlace);
  if (panelOf(document.model, 'recipe.addSubscreen') === 'none') throw new ChangeRefused('not-on-this-model', ownerPlace, `a ${document.model.name} has no screen`);
  const name = named(subscreen.name, 'the subscreen', ownerPlace);
  const place: Place = { kind: 'subscreen', owner, subscreen: name };
  const existing = (target.subscreens ?? []) as readonly RecipeSubscreen<RecipeScreenItem>[];
  if (existing.some((one) => one.name === name)) throw new ChangeRefused('invalid', place, `${target.name} already has a subscreen named ${name}`);
  if (from !== undefined) subscreenNamed(target, owner, from);
  if (from === undefined && target.screen === undefined) {
    throw new ChangeRefused('invalid', place, `${target.name}'s screen is the one its model lays out, so the entry opening ${name} has no place on it: state its entries first`);
  }
  // Its own entries may open a subscreen of the owner's, itself among them, so they are read with it already added.
  const added = { ...target, subscreens: [...existing, { name, screen: [] }] } as RecipeDevice | RecipeActivity;
  const screen = screenEntriesGiven(document, owner, added, subscreen.screen ?? [], place, name);
  const opener: RecipeScreenItem = { subscreen: name };
  const subscreens = [
    ...existing.map((one) => (one.name === from ? { ...one, screen: [...one.screen, opener] } : one)),
    { name, screen, ...(subscreen.colour === undefined ? {} : { colour: subscreen.colour }) },
  ];
  const next = withEntries(document, target, {
    screen: from === undefined ? [...(target.screen ?? []) as readonly RecipeScreenItem[], opener] : target.screen as readonly RecipeScreenItem[] | undefined,
    subscreens,
  });
  return { document: finished(next, place), effects: [] };
}

/**
 * **Rename a subscreen, say its entries or its colour**, the entries whole and in order as `setScreen` takes a screen's.
 * A new name follows it to the entry that opens it, which draws it. A colour is written `#rrggbb`, and `null` takes the
 * subscreen's own colour away, so its family derives one again. Refused: a subscreen the owner does not have, a name with
 * nothing in it or one another of its subscreens has, and a colour that is no `#rrggbb`. Whether the model's build draws
 * the colour, and whether white text reads on it, is what `check` lists.
 *
 * Not built yet: a label of a sequence's own on one of its entries, which the document has no field for, as for
 * `setScreen`.
 */
export function setSubscreen(
  document: Recipe,
  owner: Owner,
  subscreen: string,
  changes: { readonly name?: string; readonly screen?: readonly ScreenItem[]; readonly colour?: string | null },
): Change {
  changeable(document);
  ownerGiven(owner);
  const target = 'device' in owner ? deviceOf(document, owner.device) : activityOf(document, owner.activity);
  const found = subscreenNamed(target, owner, subscreen);
  const place: Place = { kind: 'subscreen', owner, subscreen };
  given(changes, 'the changes', place);
  const name = changes.name === undefined ? found.name : named(changes.name, 'the subscreen', place);
  if (name !== found.name && (target.subscreens ?? []).some((one) => one.name === name)) {
    throw new ChangeRefused('invalid', place, `${target.name} already has a subscreen named ${name}`);
  }
  const screen = changes.screen === undefined ? found.screen : screenEntriesGiven(document, owner, target, changes.screen, place, found.name);
  // Its own colour as given, kept where none is given and taken away by `null`.
  const colour = changes.colour === undefined ? found.colour : changes.colour ?? undefined;
  // The subscreen's entries in place, then the name followed to every entry opening it, its own among them.
  const replaced = {
    ...target,
    subscreens: (target.subscreens ?? []).map((one) => (one.name === found.name
      ? { name: found.name, screen, ...(colour === undefined ? {} : { colour }) }
      : one)),
  };
  const renamed = overEntries<RecipeScreenItem>(
    replaced as { screen?: readonly RecipeScreenItem[]; subscreens?: readonly RecipeSubscreen<RecipeScreenItem>[] },
    (item) => (isSubscreenEntry(item) && item.subscreen === found.name ? { subscreen: name } : item),
  );
  const next = withEntries(document, target, {
    screen: renamed.screen,
    subscreens: renamed.subscreens?.map((one) => (one.name === found.name ? { ...one, name } : one)),
  });
  return { document: finished(next, { kind: 'subscreen', owner, subscreen: name }), effects: [] };
}

/**
 * **Take a subscreen away**, with its entries, the entry that opened it, an effect, and every subscreen opened from it
 * alone, which nothing would reach any more, each an effect of its own. The owner's screen stays as stated, short of the
 * entry that opened it.
 */
export function removeSubscreen(document: Recipe, owner: Owner, subscreen: string): Change {
  changeable(document);
  ownerGiven(owner);
  const target = 'device' in owner ? deviceOf(document, owner.device) : activityOf(document, owner.activity);
  const found = subscreenNamed(target, owner, subscreen);
  const place: Place = { kind: 'subscreen', owner, subscreen };
  const all = (target.subscreens ?? []) as readonly RecipeSubscreen<RecipeScreenItem>[];
  // The subscreen, and every one opened only from what goes, found until nothing more goes.
  const gone = new Set([found.name]);
  for (let more = true; more;) {
    more = false;
    for (const one of all) {
      if (gone.has(one.name)) continue;
      const openers = screenAndSubscreenEntries<RecipeScreenItem>({ ...target, subscreens: all } as RecipeActivity)
        .filter(({ item }) => isSubscreenEntry(item) && item.subscreen === one.name);
      if (openers.length > 0 && openers.every(({ subscreen: on }) => on !== undefined && gone.has(on))) {
        gone.add(one.name);
        more = true;
      }
    }
  }
  const effects: Effect[] = [];
  for (const { item, subscreen: on, at } of screenAndSubscreenEntries<RecipeScreenItem>({ ...target, subscreens: all } as RecipeActivity)) {
    if (!isSubscreenEntry(item) || item.subscreen !== found.name) continue;
    effects.push({
      place: { kind: 'screen-item', owner, item: at, ...stated('subscreen', on) },
      effect: 'removed',
      message: `${on === undefined ? `${target.name}'s screen` : `${target.name}'s subscreen ${on}`} opened ${found.name}, and that entry goes with it`,
    });
  }
  for (const name of gone) {
    if (name === found.name) continue;
    effects.push({ place: { kind: 'subscreen', owner, subscreen: name }, effect: 'removed', message: `${target.name}'s subscreen ${name} was opened from ${found.name} alone, and goes with it` });
  }
  const left = { ...target, subscreens: all.filter((one) => !gone.has(one.name)) };
  const settled = overEntries<RecipeScreenItem>(
    left as { screen?: readonly RecipeScreenItem[]; subscreens?: readonly RecipeSubscreen<RecipeScreenItem>[] },
    (item) => (isSubscreenEntry(item) && gone.has(item.subscreen) ? undefined : item),
  );
  return { document: finished(withEntries(document, target, settled), place), effects };
}

/**
 * **Move an entry** of an owner's screen or of one of its subscreens to another position, on the same list or on another
 * of the owner's, so a person reorders a screen, reorders where the subscreens are opened from, and moves a command from
 * one subscreen to another. `to.item` counts on the list the entry goes to, as it stands without the entry.
 *
 * Refused: a place the owner has no entry at, or no list to put one on; and a move after which a subscreen would have
 * no way back, an entry opening a subscreen moved onto that subscreen or one it opens, in the words `check` says it in.
 */
export function moveEntry(document: Recipe, owner: Owner, from: EntryPlace, to: EntryPlace): Change {
  changeable(document);
  ownerGiven(owner);
  const target = 'device' in owner ? deviceOf(document, owner.device) : activityOf(document, owner.activity);
  given(from, 'where the entry is', { kind: 'document' });
  given(to, 'where the entry goes', { kind: 'document' });
  const placeOf = (one: EntryPlace): Place => ({ kind: 'screen-item', owner, item: one.item, ...stated('subscreen', one.subscreen) });
  const listOf = (one: EntryPlace): readonly RecipeScreenItem[] => {
    if (one.subscreen !== undefined) return subscreenNamed(target, owner, one.subscreen).screen;
    if (target.screen === undefined) throw new ChangeRefused('unknown', placeOf(one), `${target.name}'s screen is the one its model lays out, and has no entry of the person's to move`);
    return target.screen as readonly RecipeScreenItem[];
  };
  const source = [...listOf(from)];
  if (!Number.isInteger(from.item) || from.item < 0 || from.item >= source.length) {
    throw new ChangeRefused('unknown', placeOf(from), `there is no entry ${String(from.item)}: there are ${source.length}`);
  }
  const [entry] = source.splice(from.item, 1);
  const same = from.subscreen === to.subscreen;
  const destination = same ? source : [...listOf(to)];
  if (!Number.isInteger(to.item) || to.item < 0 || to.item > destination.length) {
    throw new ChangeRefused('invalid', placeOf(to), `an entry cannot go to position ${String(to.item)}: there are ${destination.length}`);
  }
  destination.splice(to.item, 0, entry!);
  const listFor = (name: string | undefined, list: readonly RecipeScreenItem[]): readonly RecipeScreenItem[] =>
    (name === to.subscreen ? destination : name === from.subscreen ? source : list);
  const subscreens = ((target.subscreens ?? []) as readonly RecipeSubscreen<RecipeScreenItem>[])
    .map((one) => ({ ...one, screen: listFor(one.name, one.screen) }));
  const screen = target.screen === undefined ? undefined : listFor(undefined, target.screen as readonly RecipeScreenItem[]);
  // A move that leaves a subscreen with no way back, one it did not leave so before, is the person's to undo, not to make.
  const before = new Set(subscreenRefusals<RecipeScreenItem>(target as RecipeActivity).map((one) => one.subscreen));
  const after = subscreenRefusals<RecipeScreenItem>({ ...stated('screen', screen), subscreens })
    .find((one) => !before.has(one.subscreen));
  if (after !== undefined) throw new ChangeRefused('invalid', placeOf(to), `${target.name}'s screen: ${after.message}`);
  return { document: finished(withEntries(document, target, { screen, subscreens }), placeOf(to)), effects: [] };
}

/**
 * What a command's screen item shows other than its text and what stands behind it, as the document states them:
 * an icon by its name, nothing, and a circle. Refused as invalid: an item showing two of a text, an icon
 * and nothing, `screenEntryLookRefusal`; `blank` other than true; and a circle that is no colour key's name, no
 * `#rrggbb` and not false. Whether an icon is one of the set is the check's to say, as for an activity's icon.
 */
function entryLookOf(item: Extract<ScreenItem, { readonly command: string }>, here: Place): Partial<RecipeScreenCommand> {

  const refused = screenEntryLookRefusal(item);

  if (refused !== undefined) throw new ChangeRefused('invalid', here, `the screen entry ${refused}`);
  if (item.blank !== undefined && item.blank !== true) throw new ChangeRefused('invalid', here, 'a screen entry shows nothing only as true');

  const circle = item.circle;

  if (circle !== undefined && circle !== false && !(SCREEN_COLOUR_KEYS as readonly string[]).includes(circle) && colourChannels(circle) === undefined) {
    throw new ChangeRefused('invalid', here, `${String(circle)} is no circle: one of ${SCREEN_COLOUR_KEYS.join(', ')}, a colour written #rrggbb, or false`);
  }

  return {
    ...(item.icon === undefined ? {} : { icon: named(item.icon, 'a screen entry\'s icon', here) }),
    ...(item.blank === undefined ? {} : { blank: true as const }),
    ...(circle === undefined ? {} : { circle }),
  };

}

/**
 * **A device's favourite channels, whole and in order**, `Recipe.favourites`: the order is the remote's favourite keys',
 * an empty list states that the device has none, which a Harmony Touch is then given rather than left keeping its own,
 * `RecipeFavourites`, and a device that had none stated gains its place after the devices that have some. Each channel is its number **as text**, so `07` keeps its zero, digits with at most one dot or dash between
 * them. **What is given is always a `Favourite`**, `{ channel: '07' }`, or `{ channel: '07', name: 'News' }` where a
 * person named it; a bare text is refused. How the document keeps a channel without a name, as its text alone, is the
 * document's own form, `RecipeFavourites`, and nothing a caller writes.
 *
 * Refused where it is asked: a channel that is no channel number written as text, or an empty name, `invalid`; more
 * channels than the model holds where the capability API states how many, `capabilitiesOf`'s `favourites`, which it
 * does not for the Harmony 300 and 350, `over-limit`; and an icon on a model with no screen
 * to show one, `not-on-this-model`. **What the model's build cannot send is the check's to list**, as the build refuses
 * it, `Family.buildRefusals`: on the Harmony 300 and 350 a dot, a channel of 0 or past 65535, a device with no command
 * for a digit, more channels than the printing has keys for, and favourites on a second device; on the Harmony Touch a
 * channel stated twice, and, as a note, the favourites of a device no activity shows, `touchFavouritesRefusals`.
 *
 * Not built yet, `NotBuiltError`: every model whose build writes no favourite channel, every model but the Harmony
 * 300 and 350 and the Harmony Touch, `buildsFavourites`; a model no family builds for; and an icon on a model with a
 * screen, which the document has no field for yet.
 */
export function setFavourites(document: Recipe, device: DeviceId, favourites: readonly Favourite[]): Change {

  changeable(document);
  const { name } = deviceOf(document, device);
  const asked: Asked = 'recipe.setFavourites';
  const { family } = servedBy(document.model, asked);

  if (!buildsFavourites(family)) return notBuilt(`recipe.setFavourites for the ${document.model.name}`);
  if (!Array.isArray(favourites)) throw new ChangeRefused('invalid', { kind: 'device', device }, 'the favourite channels are not a list');

  const channels = favourites.map((one, k): RecipeFavourites['channels'][number] => {

    const place: Place = { kind: 'favourite', device, favourite: k };

    // What was given is no favourite at all, a bare text among them, which reads like one and is the document's own
    // form of a channel without a name: said apart from a channel that is no number, with what a favourite is.
    if (one === null || typeof one !== 'object') {
      throw new ChangeRefused(
        'invalid',
        place,
        `favourite ${k + 1} is not written as a favourite: one is { channel: '07' }, its number as text, with a name where it has one`,
      );
    }
    if (typeof one.channel !== 'string' || !/^[0-9]+([.-][0-9]+)?$/.test(one.channel)) {
      throw new ChangeRefused('invalid', place, `favourite ${k + 1} is not a channel number written as text`);
    }
    if (one.name !== undefined && (typeof one.name !== 'string' || one.name === '')) {
      throw new ChangeRefused('invalid', place, `favourite ${k + 1}'s name is not a name`);
    }
    if (one.icon !== undefined) {
      if (screenless(document.model, asked)) throw new ChangeRefused('not-on-this-model', place, `a ${document.model.name} has no screen to show a favourite's icon`);
      return notBuilt('recipe.setFavourites for a favourite\'s icon');
    }

    return one.name === undefined ? one.channel : { channel: one.channel, name: one.name };

  });

  const most = capabilitiesOf(servedBy(document.model, asked).skin)?.properties.favourites;
  if (most !== undefined && channels.length > most) {
    throw new ChangeRefused('over-limit', { kind: 'favourite', device, favourite: most }, `a ${document.model.name} holds ${most} favourite channels, and ${channels.length} are given`);
  }

  // The device's favourites where they were, or after the others for a device that had none.
  const held = document.favourites ?? [];
  const at = held.findIndex((one) => one.device === name);
  const kept = held.filter((one) => one.device !== name);
  // An empty list stays, stating that the device has none, which a build tells from favourites never stated.
  const placed = at < 0
    ? [...kept, { device: name, channels }]
    : [...kept.slice(0, at), { device: name, channels }, ...kept.slice(at)];
  const next: Recipe = { ...without(document, 'favourites'), ...stated('favourites', placed) };
  const { document: freed, effects } = withoutKeysTaken(next, device);

  return { document: finished(freed, { kind: 'favourite', device, favourite: 0 }), effects };

}

/**
 * **`document` with the keys of the device's own map that its favourite channels now take out of it**: on a model whose
 * favourites go on keys of the device's map, the Harmony 300 and 350, a key holding a channel binds no command a press
 * can state, `ResolvedOwner.unsaid`, so a key the document states there would be refused by the build. Each key taken
 * out is an effect at it. Read off the model's rules, so a model whose favourites take no key, or whose layout cannot
 * be worked out yet, a document whose build still stops, takes none out.
 */
function withoutKeysTaken(document: Recipe, device: DeviceId): { readonly document: Recipe; readonly effects: Effect[] } {

  const owner = deviceOf(document, device);
  const rules = keyRulesOfModel(document.model);
  if (rules === undefined || owner.keys === undefined) return { document, effects: [] };

  let unsaid: ReadonlyMap<string, string> | undefined;
  try {
    const answer = rules.workedOut({ ...document, activities: [] }, carriedCatalogue(document) ?? NO_CATALOGUE);
    unsaid = answer.devices[document.devices.indexOf(owner)]?.unsaid;
  } catch (error) {
    if (error instanceof RecipeError) return { document, effects: [] };
    throw error;
  }

  const taken = owner.keys.filter((one) => unsaid?.has(one.key) === true);
  if (taken.length === 0) return { document, effects: [] };

  const effects = taken.map((one): Effect => ({
    place: { kind: 'key', owner: { device }, key: one.key, ...(one.press === undefined ? {} : { press: one.press }) },
    effect: 'removed',
    message: `${owner.name}'s own map's ${one.key} key holds a favourite channel now, which takes it out of the map`,
  }));

  return { document: withOwnerKeys(document, { device }, owner.keys.filter((one) => !taken.includes(one))), effects };

}

/**
 * **Not built yet**: the look of the screens, the choices of the model's family over its defaults, only the ones given
 * changed, and `'default'` dropping every choice. It throws `NotBuiltError` when called.
 */
export function setLook(document: Recipe, choices: Readonly<Record<string, unknown>> | 'default'): Change {
  void document; void choices;
  return notBuilt('recipe.setLook');
}

/** The languages a document of the model may state, as its capabilities list them; none where they list none. */
function languagesOf(model: RecipeModel, asked: Asked): readonly string[] {
  return capabilitiesOf(servedBy(model, asked).skin)?.properties.languages ?? [];
}

/**
 * **What a language the model's list leaves out is**: not built where a compiled family draws the remote's own words
 * and lists the languages it has a words file for, since every word such a remote shows comes from its configuration
 * and another file is all a language needs; not on this model where the remote shows no fixed words at all, or where a
 * document family's list is the languages the remote's own firmware has.
 */
function unlistedLanguageCode(model: RecipeModel, taken: readonly string[], asked: Asked): 'not-built' | 'not-on-this-model' {
  return taken.length > 0 && servedBy(model, asked).family.kind === 'compiled' ? 'not-built' : 'not-on-this-model';
}

/**
 * **The language of the remote's fixed words**, `Recipe.language`, those that are no name a person gave: a code of two
 * lower case letters, or `'default'`, which drops the choice and leaves English, `DEFAULT_LANGUAGE`. Refused as
 * invalid for a value that is no such code, and for a language the model's capabilities do not list,
 * `ModelProperties.languages`, the same list `check` holds a document to: as not built where a compiled family draws
 * the remote's words and has no file for it yet, a `NotBuiltError` naming the language, and as not on this model
 * otherwise, `unlistedLanguageCode`. Giving the choice back is judged by neither, so a document holding a language its
 * model does not take can always be put right.
 *
 * Not built yet: a model no family builds for, which `capabilitiesOf` shows by leaving out its `properties.family`.
 */
export function setLanguage(document: Recipe, language: string | 'default'): Change {
  changeable(document);
  const whole: Place = { kind: 'document' };
  if (language !== 'default') {
    if (!isLanguageCode(language)) throw new ChangeRefused('invalid', whole, `${String(language)} is no language code of two lower case letters`);
    const taken = languagesOf(document.model, 'recipe.setLanguage');
    if (!taken.includes(language)) {
      // A change refuses what is not built as every change does, by name; the check lists it with its sentence.
      if (unlistedLanguageCode(document.model, taken, 'recipe.setLanguage') === 'not-built') {
        return notBuilt(`recipe.setLanguage for the ${document.model.name}'s words in ${language}`);
      }
      throw new ChangeRefused('not-on-this-model', whole, languageRefusal(document.model.name, language, taken, 'not-on-this-model'));
    }
  }
  const next: Recipe = { ...without(document, 'language'), ...stated('language', language === 'default' ? undefined : language) };
  return { document: finished(next, whole), effects: [] };
}

/** The sentence for a language a model does not take, which the change and the check both say. */
const languageRefusal = (
  model: string,
  language: string,
  taken: readonly string[],
  code: 'not-built' | 'not-on-this-model',
): string => {

  if (taken.length === 0) return `a ${model} takes no language: it shows no fixed words a document chooses the language of`;
  if (code === 'not-built') {
    return `a ${model}'s build has no words in the language ${language} yet: the languages a document states are ${taken.join(', ')}`;
  }

  return `a ${model} does not take the language ${language}: the languages a document states are ${taken.join(', ')}`;

};

/**
 * The settings a document of the model may state, as its family states them, `settingsOfModel`: undefined where
 * the family's build reads none from a document, the Harmony 300 and 350's and the Harmony 880 and 885's; not built, as
 * every call answers, for a model no family serves yet.
 */
function remoteSettingsOf(model: RecipeModel, asked: Asked): FamilySettings | undefined {
  servedBy(model, asked);
  return settingsOfModel(model);
}

/**
 * One of the remote's own settings by its name, `Recipe.settings`: a text, a number or true or false; `'default'`
 * drops the choice and leaves the family's default, which `settings` answers. **Judged by the model's family where it
 * states its settings**, `FamilySettings`, by the one judgement `check` and every build that reads settings take too,
 * `settingVerdict` in `families/settings.ts`:
 *
 * * **invalid**: a value the build refuses for the row, outside its range or of another kind, in the build's words;
 * * **not on this model**: any other name, a setting the model does not have.
 *
 * The Harmony Touch's, the Harmony One's and the Harmony 600, 650, 665 and 700's families state theirs. **Where the family
 * states none**, the Harmony 300 and 350's and the Harmony 880 and 885's, whose builds read no setting from a document,
 * the name and the value are written as given and not judged: a change writes the document whether or not the model's
 * build reads the field, and `check` lists the field as one the build does not read. Giving a setting back is judged by
 * none of these, so a document that holds a setting can always be put right.
 *
 * Not built yet, `NotBuiltError`: a setting the remote has that the build does not write yet, such as a Harmony
 * Touch's vibration, `HapticFlag` (a name the remote does not know, `Vibration` among them, is not on this model); a
 * value of a setting the build does not write yet, such as a Harmony One's Remote Assistant at start; and every
 * setting but the default, for a model no family builds for, which `capabilitiesOf` shows by leaving out its
 * `properties.family`.
 */
export function setSetting(document: Recipe, setting: string, value: number | boolean | string | 'default'): Change {
  changeable(document);
  const place: Place = { kind: 'setting', setting };
  if (typeof setting !== 'string' || setting === '' || setting === '__proto__') throw new ChangeRefused('invalid', place, `${String(setting)} is no setting's name`);
  if (value !== 'default') {
    const family = remoteSettingsOf(document.model, 'recipe.setSetting');
    // Judged with what the document will state once changed, since a colour and the least contrast it is held to
    // are one judgement.
    const verdict = family === undefined ? undefined : settingVerdict(
      family,
      document.model.name,
      setting,
      value,
      {
        ...document.settings,
        [setting]: value,
      },
    );
    if (verdict !== undefined && 'notBuilt' in verdict) return notBuilt(`recipe.setSetting for the ${document.model.name}'s ${verdict.what}`);
    if (verdict !== undefined) throw new ChangeRefused(verdict.reason, place, verdict.message);
  }
  const settings: Record<string, RecipeSetting> = { ...document.settings };
  if (value === 'default') delete settings[setting];
  else settings[setting] = value;
  const next: Recipe = { ...without(document, 'settings'), ...stated('settings', Object.keys(settings).length === 0 ? undefined : settings) };
  return { document: finished(next, place), effects: [] };
}

/**
 * Remove a device, an activity, or a sequence, and settle everything that used it, each as an effect,
 * the places `uses` lists. Every removal keeps the highest id given, so the id is not given again.
 *
 * * **A device** leaves the activities that used it, which stay, with their other devices or with none, and their
 *   power orders; each role it had in an activity that no other device of the activity has is an effect at that role,
 *   naming the activity and the role, since what followed the role (an activity's volume keys following its volume
 *   device, on a family whose keys do) has no device left to follow; a key that sent one of its commands stays in its
 *   map doing nothing, until a person gives it something else; an entry of any screen that showed one goes; a step at a start or an end that sent to it
 *   goes; a sequence loses the steps that sent to it, and goes with its last step that sends a command, as then does
 *   every entry and step that ran it, every key that ran it doing nothing; and its favourite channels go with it. The protocol definitions its commands
 *   were written in go too, unless a device that stays is written in them; one the document held for no device of its
 *   own is left alone. **Last, every activity that used it is marked as needing attention**, with
 *   every press of its keys whose answer the removal changed and what each did and does, read off the maps before and
 *   after with `sources` as the questions read them: none where no key changed, and no list where the keys cannot be
 *   known, a model whose maps are not built yet or a device whose commands cannot be read. The activity is kept, built
 *   and synced: it is never invalid. **An activity the removal leaves with no device** is kept as well, and a build
 *   and a sync leave it out from then on, an effect at the activity after its mark.
 * * **An activity** goes with its sequences; nothing else names an activity, and its one effect beyond itself is the
 *   hold on the favourite channels, where it held them: they are then held by no activity, reported at the document.
 * * **A sequence** goes from its activity, and every key that ran it does nothing, every screen entry and extra step
 *   that ran it goes.
 */
export function remove(document: Recipe, what: Removable, sources?: QuestionSources): Change {
  changeable(document);
  removable(what);
  if ('sequence' in what) {
    const { activity, sequence } = sequenceOf(document, what.sequence);
    const place: Place = { kind: 'sequence', sequence: what.sequence };
    // A key that ran it stays in the map, doing nothing; an entry or a step goes with it.
    const effects = runsOf(activity, sequence.name, true).map((one): Effect => (one.place.kind === 'key'
      ? { place: one.place, effect: 'changed', message: `${one.where} sends nothing now, since ${sequence.name} is removed` }
      : { place: one.place, effect: 'removed', message: `${one.where} goes with it` }));
    const changed = settledActivity(activity, undefined, new Set([sequence.name]));
    return { document: finished(keptHighest(document, withActivity(document, changed)), place), effects };
  }
  if ('activity' in what) {
    const gone = activityOf(document, what.activity);
    const effects = activityMentions(document, gone).map((one): Effect => ({ place: one.place, effect: 'changed', message: one.where }));
    const next = { ...document, activities: document.activities.filter((one) => one.id !== gone.id) };
    return { document: finished(keptHighest(document, next), { kind: 'activity', activity: what.activity }), effects };
  }
  const { document: next, effects } = removedDevice(document, deviceOf(document, what.device), sources);
  return { document: finished(keptHighest(document, next), { kind: 'device', device: what.device }), effects };
}

/**
 * **A device removed**, the one reading `remove` and `uses` both take: the document without it, everything that named it
 * settled, and every effect, the mentions' in the walk's order and then every activity that used it marked as needing
 * attention, `withAttention`. Not yet checked or given its
 * highest ids back; `remove` does both.
 */
function removedDevice(document: Recipe, gone: RecipeDevice, sources: QuestionSources | undefined): { readonly document: Recipe; readonly effects: Effect[] } {
  const name = gone.name;
  const effects: Effect[] = mentionsOf(document, gone).map((one): Effect => {
    switch (one.kind) {
      case 'part': return { place: one.place, effect: 'changed', message: `${one.where} no longer uses ${name}` };
      case 'role': return { place: one.place, effect: 'changed', message: roleLeftMessage(one.where, name) };
      case 'order': return { place: one.place, effect: 'changed', message: `${one.where} no longer switches ${name}` };
      case 'key': return { place: one.place, effect: 'changed', message: `${one.where} sent a command of ${name} and sends nothing now` };
      case 'screen': return { place: one.place, effect: 'removed', message: `${one.where} showed a command of ${name}, which is taken off it` };
      case 'sequence': return one.goes === true
        ? { place: one.place, effect: 'removed', message: `${one.where} sent commands to ${name} alone and goes with it` }
        : { place: one.place, effect: 'changed', message: `${one.where} loses the steps that sent a command of ${name}` };
      case 'runs': return one.place.kind === 'key'
        ? { place: one.place, effect: 'changed', message: `${one.where} ran that sequence and sends nothing now` }
        : { place: one.place, effect: 'removed', message: `${one.where} goes with that sequence` };
      case 'activity-step': return { place: one.place, effect: 'removed', message: `${one.where} sent to ${name}, and is taken out` };
      case 'shown': return { place: one.place, effect: 'changed', message: `${one.where} showed ${name}'s favourite channels, which go with it, and shows none now` };
      case 'opening': return { place: one.place, effect: 'changed', message: `${one.where} opened on the favourite channels, and opens on its default screen now` };
      default: return { place: one.place, effect: 'removed', message: `${name}'s ${one.where} go with it` };
    }
  });
  /** An owner's keys with each that sent the gone device's commands doing nothing; none is no field. */
  const keysLeft = (keys: readonly RecipeKey[] | undefined): readonly RecipeKey[] | undefined => {
    const left = (keys ?? []).map((one) => ('device' in one.action && one.action.device === name ? { ...one, action: { nothing: true } as const } : one));
    return left.length === 0 ? undefined : left;
  };
  const devices = document.devices.filter((one) => one.id !== gone.id).map((one): RecipeDevice => ({
    ...without(one, 'keys', 'screen', 'subscreens'),
    ...stated('keys', keysLeft(one.keys)),
    // A device's screen is stated whole, so one left empty is still the person's list, and stays; so does a subscreen.
    ...overEntries(one, (item) => (!isSubscreenEntry(item) && item.device === name ? undefined : item)),
  }));
  // The activity that showed the device's favourites shows none, and opens on its default screen where it opened on
  // them, as `favouritesShownMentions` says.
  const shownGone = favouritesShownMentions(document, gone);
  const settles = (activity: RecipeActivity, kind: Mention['kind']): boolean =>
    shownGone.some((one) => one.kind === kind && one.place.kind === 'activity' && one.place.activity === activity.id);
  const activities = document.activities.map((activity): RecipeActivity => {
    const settled = settledActivity(activity, name, new Set());
    const goes: ('favourites' | 'opensOn')[] = [];
    if (settles(activity, 'shown')) goes.push('favourites');
    if (settles(activity, 'opening')) goes.push('opensOn');

    return without(settled, ...goes);
  });
  const after: Recipe = { ...without(document, 'favourites', 'protocols'), devices, activities };
  const kept = document.favourites?.filter((one) => one.device !== name);
  const protocols = protocolsAfter(document, gone, { ...after, ...stated('protocols', document.protocols) });
  const next: Recipe = {
    ...after,
    ...stated('favourites', kept === undefined || kept.length === 0 ? undefined : kept),
    ...stated('protocols', protocols),
  };
  // Last, every activity that used the device, marked as needing attention: kept,
  // built and synced, and the keys said.
  const users = document.activities.filter((one) => one.devices.some((used) => used.device === name)).map((one) => one.id!);
  const marked = withAttention(document, next, name, users, sources);
  // Every activity that took part and is left with no device, kept and left out of every build and sync from now on:
  // one that was switched off already is not, since the removal changes nothing a build gives.
  const emptied = document.activities.filter((one) => users.includes(one.id!) && leftOutBecause(one) === undefined)
    .filter((one) => leftOutBecause(marked.document.activities.find((after) => after.id === one.id)!) === 'no-device')
    .map((one): Effect => ({ place: { kind: 'activity', activity: one.id! }, effect: 'changed', message: noDeviceMessage(one.name) }));
  return { document: marked.document, effects: [...effects, ...marked.effects, ...emptied] };
}

/**
 * An activity with a device of that name gone from it, where `device` is given, and with the sequences of `goneNames`
 * gone: every sequence left with no step sending a command goes too, and with every gone sequence, each key, screen
 * entry and extra step that ran it. A field left empty is no field, but a screen, which a person states whole.
 *
 * **What goes is what `sends`**: a key's action, a screen entry or a step it holds true of. By default everything that
 * sends to `device`; a command taken away passes its own, every step, entry and key that sends that one command, with
 * no device gone, `commandTakenAway`.
 */
function settledActivity(
  activity: RecipeActivity,
  device: string | undefined,
  goneNames: Set<string>,
  sends: (step: object) => boolean = (step) => device !== undefined && sendsTo(step, device),
): RecipeActivity {
  const sequences = (activity.sequences ?? []).flatMap((one): RecipeSequence[] => {
    if (goneNames.has(one.name)) return [];
    const steps = one.steps.filter((step) => !sends(step));
    if (steps.some((step) => 'device' in step)) return [{ ...one, steps }];
    goneNames.add(one.name);
    return [];
  });
  // On the activity's screen and on its subscreens alike; an entry opening a subscreen stays, a subscreen being the person's whole.
  const entries = overEntries(activity, (item): RecipeScreenItem | undefined => {
    if ('subscreen' in item) return item;
    if (!('sequence' in item)) return sends(item) ? undefined : item;
    return goneNames.has(item.sequence) ? undefined : item;
  });
  const runsGone = (item: object): boolean => 'sequence' in item && goneNames.has((item as { sequence: string }).sequence);
  // A key that sent it stays in the map, doing nothing, until a person gives it something else.
  const keys = activity.keys?.map((one) => (sends(one.action) || runsGone(one.action) ? { ...one, action: { nothing: true } as const } : one));
  const steps = (when: 'start' | 'end'): readonly RecipeActivityStep[] | undefined => {
    const left = activity[when]?.filter((step) => !sends(step) && !runsGone(step));
    return left === undefined || left.length === 0 ? undefined : left;
  };
  const devices = activity.devices.filter((used) => used.device !== device);
  const order = activity.powerOrder?.filter((one) => one !== device);
  return {
    ...without(activity, 'devices', 'screen', 'subscreens', 'keys', 'powerOrder', 'start', 'end', 'sequences'),
    devices,
    ...entries,
    ...stated('keys', keys === undefined || keys.length === 0 ? undefined : keys),
    ...stated('powerOrder', order === undefined || (order.length === 0 && devices.length === 0) ? undefined : order),
    ...stated('start', steps('start')),
    ...stated('end', steps('end')),
    ...stated('sequences', sequences.length === 0 ? undefined : sequences),
  };
}

/**
 * Put a device, an activity or an activity's device at another position, counted from 0.
 */
export function move(document: Recipe, what: Movable, to: number): Change {
  changeable(document);
  given(what, 'what is moved', { kind: 'document' });
  if ('activity' in what) {
    const activity = activityOf(document, what.activity);
    if ('device' in what) {
      const device = deviceOf(document, what.device);
      const from = activity.devices.findIndex((used) => used.device === device.name);
      const place: Place = { kind: 'activity-device', activity: what.activity, device: what.device };
      if (from < 0) throw new ChangeRefused('unknown', place, `activity ${activity.name} does not use ${device.name}`);
      return { document: finished(withActivity(document, { ...activity, devices: moved(activity.devices, from, to, place, device.name) }), place), effects: [] };
    }
    const place: Place = { kind: 'activity', activity: what.activity };
    const from = document.activities.findIndex((one) => one.id === activity.id);
    return { document: finished({ ...document, activities: moved(document.activities, from, to, place, `activity ${activity.name}`) }, place), effects: [] };
  }
  const device = deviceOf(document, what.device);
  const place: Place = { kind: 'device', device: what.device };
  const from = document.devices.findIndex((one) => one.id === device.id);
  return { document: finished({ ...document, devices: moved(document.devices, from, to, place, device.name) }, place), effects: [] };
}

// ---------------------------------------------------------------------------------------------------
// Questions
// ---------------------------------------------------------------------------------------------------

/** A value where it is a string, and nothing otherwise. */
const stringOf = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);

/** The devices, in the order the remote lists them. */
export function devices(document: Recipe): DeviceSummary[] {
  opened(document);
  return document.devices.map((one): DeviceSummary => {
    // The catalogue's entry is `<manufacturer>/<file>`, and the file is the model number as the catalogue spells it; a
    // second definition's number is no part of either.
    const entry = catalogueEntryOf(one.device);
    const slash = entry.indexOf('/');
    // A device made of learned commands is named by its place, `learned/<n>`, which says nothing of its maker or
    // model: those are its record's, as the person gave them, `learnedDevice`.
    const learnedWhole = one.definition?.source === CODE_LEARNED;
    const record = one.definition?.record;
    const maker = learnedWhole
      ? { ...stated('manufacturer', stringOf(record?.['manufacturer'])), ...stated('model', stringOf(record?.['model'])) }
      : slash < 0 ? {} : { manufacturer: entry.slice(0, slash), model: entry.slice(slash + 1) };
    return {
      id: one.id!,
      name: one.name,
      entry,
      ...maker,
      // A device whose definition is learned, `learnedDevice`, or one with a command learned off its original remote,
      // `learnedOffARemote`.
      learned: learnedWhole || Object.values(one.commands ?? {}).some((command) => learnedOffARemote(command.code)),
      // As the document records it, and absent where it does not: a source is never guessed.
      ...stated('source', one.definition?.source),
    };
  });
}

/**
 * The activities, in the order of the activity menu, each with whether it is switched on, why a build and a sync
 * leave it out where they do, switched off or using no device, and why it needs attention, where it
 * does: an activity left out is listed, since it is still the document's.
 */
export function activities(document: Recipe): ActivitySummary[] {
  opened(document);
  const idOf = new Map(document.devices.map((one) => [one.name, one.id!]));
  return document.activities.map((one): ActivitySummary => ({
    id: one.id!,
    name: one.name,
    type: one.type,
    // A device the document does not hold has no id to give; the check lists it, and a list of devices leaves it out.
    devices: one.devices.filter((used) => idOf.has(used.device)).map((used) => ({
      device: idOf.get(used.device)!, ...(used.input === undefined ? {} : { input: used.input }), roles: used.roles,
    })),
    enabled: one.enabled !== false,
    ...stated('leftOut', leftOutBecause(one)),
    // Each reason the caller's own, so changing one changes neither the document nor another answer.
    attention: copyOf(one.attention ?? []),
  }));
}

/**
 * The sequences, each with the activity it belongs to, in the document's order: the activities' in the menu's
 * order and each activity's in its own. A step names its device by id.
 */
export function sequences(document: Recipe): SequenceSummary[] {
  opened(document);
  const ids = new Map(document.devices.map((one) => [one.name, one.id!]));
  return document.activities.flatMap((activity) => (activity.sequences ?? []).map((one): SequenceSummary => ({
    id: one.id!,
    activity: activity.id!,
    name: one.name,
    steps: one.steps.map((step): SequenceStep => {
      if ('pause' in step) return { pause: step.pause };
      const id = ids.get(step.device);
      // A step names a device of the document, which the reader holds it to as it holds a screen's entries.
      if (id === undefined) throw new RecipeError(`activity ${activity.name}'s sequence ${one.name} sends to ${step.device}, which is no device of the document; the check lists it`);
      return { device: id, command: step.command };
    }),
  })));
}

/**
 * A device's commands, by name, in its definition's own order, then any the document's own commands of the device
 * name that the definition does not, in the order they are stated. A command is changed where the document states a
 * code for it, of either kind, and learned where that code is learned pulses, `RecipeDevice.commands`; how it is
 * sent is no change of its code. **A command taken away is listed, `removed`**, so it can be offered back; no key,
 * screen or step offers it while it is. Refused, as a `RecipeError`, for a device that carries no definition: its
 * commands are in a catalogue and not in the document, and an empty list would say it has none.
 */
export function commands(document: Recipe, device: DeviceId): CommandSummary[] {
  opened(document);
  const one = deviceOf(document, device);
  if (one.definition === undefined) throw new RecipeError(`${one.name} carries no definition, so its commands are not in the document`);
  const own = one.commands ?? {};
  const removed = removedCommands(one);
  const summary = (name: string): CommandSummary => {
    const code = Object.hasOwn(own, name) ? own[name]!.code : undefined;
    return {
      name,
      changed: code !== undefined,
      learned: learnedOffARemote(code),
      removed: removed.has(name),
    };
  };
  const defined = one.definition.commands.map((command) => command.name);
  // A command the document adds by its name alone would otherwise be missing from the list while it is in the file.
  return [...defined, ...Object.keys(own).filter((name) => !defined.includes(name))].map(summary);
}

/**
 * The inputs a device can be switched to, by the names an activity chooses one by, in order: **the person's list where
 * the document states one**, `RecipeDevice.inputs`, and the definition's otherwise; none for a device whose inputs state
 * no list, which is one that can only step through its inputs. Refused as `commands` is for a device that carries no
 * definition, unless the document states its list of inputs, which is then the whole answer.
 */
export function inputs(document: Recipe, device: DeviceId): string[] {
  opened(document);
  const one = deviceOf(document, device);
  if (one.definition === undefined && one.inputs?.list === undefined) {
    throw new RecipeError(`${one.name} carries no definition, so its inputs are not in the document`);
  }
  return (inputsOfDevice(one)?.list ?? []).map((input) => input.name);
}

/**
 * **Every key of a document's model as data**: each place its family's maps name, keypad keys, number pad places,
 * gestures and touch keys, in the family's order, with where it is, the presses it has on this model, whose map binds
 * it, and whether a person's choice on it is built and why not, `KeyPlaceSummary`. The places `check` holds a
 * document's choices to and `keys` answers by, `FamilyMaps.places`, so an application drawing the remote shows what the
 * build binds.
 *
 * **On the Harmony 300 and 350**, whose family carries no maps, the places are the ones its builder states,
 * `RecipeKeyBuilder.places`: every key of the printing a device's own map binds, a short press each, and the four
 * device keys and Watch TV, which the remote binds outside every map, with `built` false and why.
 *
 * Not built yet, `NotBuiltError`: a model whose family has no key maps yet and states no places, rather than an empty
 * list that would say the model has no keys, the Harmony 300's US printing among them; and a model no family builds
 * for, which `capabilitiesOf` shows by leaving out its `properties.family`.
 *
 * A word here is the name the model's drawing carries for the key, `data-name`, so an application colours and finds
 * the key on the drawing by it. `setKey` takes a choice on exactly the places listed here as built, for the presses
 * listed and the kind of owner whose map binds it.
 */
export function keyNames(document: Recipe): KeyPlaceSummary[] {
  return keysToAnswer(document, 'recipe.keyNames').places.map((place): KeyPlaceSummary => ({
    key: place.key, surface: place.surface, presses: [...place.presses], boundBy: place.boundBy, built: place.built,
    ...(place.why === undefined ? {} : { why: place.why }),
  }));
}

/**
 * **What one key of an owner does**, before anything is built: every press the model has for it, each with what
 * it does and whether that is the default, how a command is sent or a sequence's steps; or, with `press` given, that
 * press alone. Read off the same maps the build binds by, `resolvedOf`. Where the owner's map does not bind the key, it
 * answers no press and why; a key the model has no place of is refused, as `ChangeRefused` naming the key.
 *
 * Refused as `commands` refuses where a device carries no definition and no archive is given.
 *
 * **On the Harmony 300 and 350 the answer is read off a build of the document**, the route a write takes, since a
 * device's own map there takes keys of other devices, its Input the device on the TV key's and its volume the
 * receiver's, which no map of one device's commands can say. So a document the build refuses is refused here too, as
 * a `RecipeError` carrying the build's sentence, which `check` lists where it can be fixed. The power key, which
 * switches the device's power, and a favourite key holding a channel answer no press, with why.
 *
 * Not built yet, `NotBuiltError`: a model whose family has no key maps yet and states no places; and a model no family
 * builds for, which `capabilitiesOf` shows by leaving out its `properties.family`.
 */
export function key(document: Recipe, place: KeyPlace, sources?: QuestionSources): KeyAnswer {
  given(place, 'a key', { kind: 'document' });
  ownerGiven(place.owner);
  const resolved = resolvedOf(document, 'recipe.key', sources);
  const owner = resolvedOwner(document, resolved, place.owner);
  const at = resolved.places.find((one) => one.key === place.key);
  if (at === undefined) throw noSuchKey(document.model.name, place.key, { kind: 'key', owner: place.owner, key: place.key });
  return new Answerer(document, resolved).keyOf(place.owner, at, owner, place.press);
}

/**
 * **What every key of an owner does**, the default ones included: every place the owner's map can bind, bound or
 * not, in the model's order, each with every press the model has for it; the whole map as the remote will have it,
 * which is what an application shows on its drawing of the keypad. A place the owner's map cannot bind is not listed,
 * `keyNames` lists it with why; asked for alone, `key` answers it with why. Not built yet, and refused, as `key` is.
 *
 * **A device's own map and an activity's are separate**, `reference/how-a-harmony-works.md`: a choice in a device's map,
 * device mode's, changes that device's answer and no activity's, and the other way round.
 *
 * **A choice naming a device the document does not hold stops this owner's answer**, as a `RecipeError` naming the key
 * and the device, since a press of a device that is not there has no id and no settings to answer; `check` lists the
 * same choice as `unknown-device`. Only that owner stops: `key` still answers the owner's other keys one at a time, and
 * its screen and every other owner answer. A screen entry naming such a device never reaches a question, since the
 * reader refuses the document.
 */
export function keys(document: Recipe, owner: Owner, sources?: QuestionSources): KeyAnswer[] {
  ownerGiven(owner);
  const resolved = resolvedOf(document, 'recipe.keys', sources);
  const found = resolvedOwner(document, resolved, owner);
  const answerer = new Answerer(document, resolved);
  return resolved.places.filter((place) => binds(place, kindOf(owner))).map((place) => answerer.keyOf(owner, place, found));
}

/**
 * **What an owner's screen shows**: its entries in order, the family's default list or the one the document
 * states whole, each entry marked accordingly. Not built yet, and refused, as `key` is.
 *
 * **On a model with no screen**, the Harmony 300 and 350, it answers not on this model, `ChangeRefused` with
 * `not-on-this-model` at the owner, as a change of the screen does: a remote without a screen has none to show, which
 * is not the same as a question nobody has built yet, and an application offers no screen on such a model.
 */
export function screen(document: Recipe, owner: Owner, sources?: QuestionSources): ScreenAnswer {
  ownerGiven(owner);
  // Asked before the maps: these models' families state no maps yet, which would answer not built for a screen the
  // remote does not have at all.
  if (panelOf(document.model, 'recipe.screen') === 'none') {
    const place: Place = 'device' in owner
      ? { kind: 'device', device: owner.device }
      : { kind: 'activity', activity: owner.activity };

    throw new ChangeRefused('not-on-this-model', place, `a ${document.model.name} has no screen`);
  }

  const resolved = resolvedOf(document, 'recipe.screen', sources);
  const found = resolvedOwner(document, resolved, owner).screen;
  const answerer = new Answerer(document, resolved);
  return { owner: { ...owner }, items: found.items.map((entry) => answerer.entryOf(owner, entry, found.isDefault)), isDefault: found.isDefault };
}

/**
 * **The remote's own settings as the remote will have them**, before anything is built: every setting the model's
 * build writes from a document, in the order it writes them, each with its value, whether that is the default, the
 * default, the kind of value it takes, and how an interface shows it, a label, the unit its value counts in and what
 * the reference leaves open, `RemoteSettingAnswer`. Read off the model's family, `FamilySettings`, the table its build
 * writes by, so what an application is shown is what is built.
 *
 * **Only the settings the build writes are listed.** A setting the document states that the model does not have, or
 * that the build does not write yet, is not answered here; `check` lists it, as `setSetting` refuses it. A value the
 * build does not write yet, a Harmony One's Remote Assistant at start switched on, is answered as stated, and `check`
 * lists it too.
 *
 * **Which models answer, and what**:
 *
 * * the Harmony Touch nine: its seven rows, `TwelveHourClock`, `ScreenBrightness`, `ScreenTimeout`, `ScreenLockFlag`,
 *   `EditLock`, `KeyBrightness` and `AccelFlag`, then its background colour, `BackgroundColour`, and the least contrast
 *   with white that colour must give, `BackgroundContrast`, the model's while the document states none;
 * * the Harmony One six: `GlowTime`, how long the screen stays lit, `startupAssistant`, `activityAssistant`,
 *   `screenSounds`, `screenSensitivity` and `TwelveHourClock`;
 * * the Harmony 600, 650, 665 and 700 the same three, their family's and MyHarmony's: `GlowTime`, `TiltSensor` and
 *   `RemoteAssistant`.
 *
 * The keys are those documents carry, Logitech's name where Logitech has one and the family's own where it does not,
 * which is why one model's keys are not written alike; the `label` is what a person reads.
 *
 * Not built yet, `NotBuiltError`: a model whose build reads no setting from a document, the Harmony 300 and 350, whose
 * settings are not checked, so an empty list would say what is not known, and the Harmony 880 and 885, whose build from
 * a document is not built; and a model no family builds for, which `capabilitiesOf` shows by leaving out its
 * `properties.family`.
 * Every answer is the caller's own, so changing one changes no other and not the document.
 */
export function settings(document: Recipe): RemoteSettingAnswer[] {
  const family = remoteSettingsOf(document.model, 'recipe.settings');
  if (family === undefined) return notBuilt(`recipe.settings for the ${document.model.name}`);
  const stated: Readonly<Record<string, RecipeSetting>> = document.settings ?? {};
  const rows = family.rows.map((row): RemoteSettingAnswer => {
    const takes: SettingKind = row.takes.kind === 'yes or no' ? { kind: 'yes or no', choices: [true, false] } : { ...row.takes };
    const shown = shownOf(row);
    // Own names only, so a document's `constructor` is no value of a row.
    if (!Object.hasOwn(stated, row.name)) return { name: row.name, value: row.default, isDefault: true, default: row.default, takes, ...shown };
    const own = stated[row.name]!;
    const value = family.refusedValue(row.name, own) === undefined ? settingValue(row, own) : own;
    return { name: row.name, value, isDefault: false, default: row.default, takes, ...shown };
  });
  // A colour after the rows, as the document states it, or with no value where it states none; its unit is a colour
  // whatever the family, so the family states only its label.
  const colours = (family.colours ?? []).map((colour): RemoteSettingAnswer => {

    const { name } = colour;
    const shown = shownOf({
      ...colour,
      unit: { kind: 'colour' },
    });

    return Object.hasOwn(stated, name)
      ? { name, value: stated[name]!, isDefault: false, takes: { kind: 'colour' }, ...shown }
      : { name, isDefault: true, takes: { kind: 'colour' }, ...shown };

  });
  // A limit after the colours, the value the document states or the model's, as a row's.
  const limits = (family.limits ?? []).map((limit): RemoteSettingAnswer => (Object.hasOwn(stated, limit.name)
    ? { name: limit.name, value: stated[limit.name]!, isDefault: false, default: limit.default, takes: { ...limit.takes }, ...shownOf(limit) }
    : { name: limit.name, value: limit.default, isDefault: true, default: limit.default, takes: { ...limit.takes }, ...shownOf(limit) }));
  return [...rows, ...colours, ...limits];
}

/**
 * **How a setting is shown, as the caller's own copy**: the label, the unit with a fresh list of its named values, and
 * what is not known where the family says something is, so an application that changes an answer changes no other and
 * not the family's table.
 */
function shownOf(shown: SettingShown): SettingShown {

  const { label, unit, notKnown } = shown;
  const own: SettingUnit = unit.kind === 'named values'
    ? { kind: 'named values', names: unit.names.map((one) => ({ ...one })) }
    : { ...unit };

  return {
    label,
    unit: own,
    ...(notKnown === undefined ? {} : { notKnown }),
  };

}

/**
 * **A device's favourite channels, in order**, as the document states them, `Recipe.favourites`: each channel's number
 * as text and its name where it has one. Empty where the document states none for the device. What the document holds,
 * on every model, whether or not its build writes them, which `check` lists.
 */
export function favourites(document: Recipe, device: DeviceId): Favourite[] {
  opened(document);
  const { name } = deviceOf(document, device);
  const held = (document.favourites ?? []).find((one) => one.device === name)?.channels ?? [];
  return held.map((entry): Favourite => (typeof entry === 'string'
    ? { channel: entry }
    : { channel: entry.channel, ...(entry.name === undefined ? {} : { name: entry.name }) }));
}

/**
 * **Everything that names a device or a sequence**: what removing it would touch, the same places, in the same order,
 * that `remove` reports as effects, since both take one walk. For a device, every key's choice, screen entry, part in
 * an activity, role of an activity that no other device of it has, place in a power order, step of a sequence of either
 * form, extra step at a start or an end and its favourites; and where a sequence goes with the device, everything that
 * runs that sequence. A role is not a mention of the device's name, but a removal leaves it with no device, so it is
 * listed where the removal reports it; and last, the attention mark of every activity that used the device,
 * its keys read off the resolved maps with `sources` as the questions read them, then every activity the removal
 * leaves with no device, which a build and a sync leave out from then on. For a
 * sequence, every key, screen entry and extra step of its activity that runs it.
 * For an activity, the document where it shows the favourite channels, which its removal leaves shown by none, and
 * nothing otherwise, since nothing names an activity. For a device, also the mark and the opening screen of the
 * activity that shows its favourites, which go with it.
 */
export function uses(document: Recipe, what: Removable, sources?: QuestionSources): Place[] {
  opened(document);
  removable(what);
  if ('sequence' in what) {
    const { activity, sequence } = sequenceOf(document, what.sequence);
    return runsOf(activity, sequence.name, true).map((one) => one.place);
  }
  if ('activity' in what) return activityMentions(document, activityOf(document, what.activity)).map((one) => one.place);
  // The removal's own reading, so the attention marks it would set are listed as it sets them.
  return removedDevice(document, deviceOf(document, what.device), sources).effects.map((one) => one.place);
}

/**
 * What is not yet filled in: the places of the problems `check` codes `unfinished`.
 */
export function unfilled(document: Recipe): Place[] {
  return check(document).filter((one) => one.code === 'unfinished').map((one) => one.place);
}

// ---------------------------------------------------------------------------------------------------
// The check
// ---------------------------------------------------------------------------------------------------

/**
 * Where a family's refusal is, `BuildRefusal.owner` read against the document by name: a device, an entry of its
 * screen or a command of it, an activity, the favourite channels of a device, or a sequence of an activity, the step
 * of it where one is named; the document where it names none, or a name the document does not hold.
 */
function placeOfRefusal(document: Recipe, refusal: BuildRefusal): Place {
  const owner = refusal.owner;
  if (owner === 'document') return { kind: 'document' };
  if ('sequence' in owner) return placeOfSequence(document, owner);
  if ('activity' in owner) {
    const activity = document.activities.find((one) => one.name === owner.activity);
    if (activity === undefined) return { kind: 'document' };
    if ('subscreen' in owner) return subscreenPlace({ activity: activity.id! }, owner);
    return { kind: 'activity', activity: activity.id! };
  }

  const device = document.devices.find((one) => one.name === ('device' in owner ? owner.device : owner.favourites));
  if (device === undefined) return { kind: 'document' };
  if ('subscreen' in owner) return subscreenPlace({ device: device.id! }, owner);

  // A label of the device's own page: the entry of its stated screen, or the command whose name the page draws.
  if ('item' in owner) return { kind: 'screen-item', owner: { device: device.id! }, item: owner.item };
  if ('command' in owner) return { kind: 'command', device: device.id!, command: owner.command };

  return 'device' in owner
    ? { kind: 'device', device: device.id! }
    : { kind: 'favourite', device: device.id!, favourite: owner.favourite ?? 0 };

}

/** Where a refusal of a subscreen is: the entry of the subscreen where it names one, else the subscreen. */
function subscreenPlace(owner: Owner, refused: { readonly subscreen: string; readonly item?: number }): Place {
  return refused.item === undefined
    ? { kind: 'subscreen', owner, subscreen: refused.subscreen }
    : { kind: 'screen-item', owner, item: refused.item, subscreen: refused.subscreen };
}

/**
 * Where a refusal of an activity's sequence is: the sequence, or its step, where it has an id; the activity where it
 * has none or is not found, and the document where the activity is not.
 */
function placeOfSequence(
  document: Recipe,
  owner: { readonly activity: string; readonly sequence: string; readonly step?: number },
): Place {

  const activity = document.activities.find((one) => one.name === owner.activity);
  if (activity === undefined) return { kind: 'document' };

  const own = activity.sequences?.find((one) => one.name === owner.sequence);
  if (own?.id === undefined) return { kind: 'activity', activity: activity.id! };

  return owner.step === undefined
    ? { kind: 'sequence', sequence: own.id }
    : { kind: 'sequence-step', sequence: own.id, step: owner.step };

}

/**
 * What the build would refuse about our record for `document`, or undefined: nothing where the
 * record is left out or the family is a document family, which carries none; on a compiled family, a model none of whose
 * firmware builds is read for a record, `Family.recordReadOn`, and a document whose devices and activities would make a
 * record past `OUR_RECORD_MAX_BYTES`. The size is the encoder's own answer, the record made of the document as the build
 * makes it, since a document an application holds is the object it hands the build.
 */
function recordProblem(
  document: Recipe,
  carried: boolean | undefined,
  asked: Asked,
): { readonly code: ProblemCode; readonly message: string } | undefined {

  if (carried === false) return undefined;

  const choice = servedBy(document.model, asked);
  if (choice.family.kind !== 'compiled' || choice.family.fromRecipe === undefined) return undefined;

  if ((choice.family.recordReadOn?.[choice.skin] ?? []).length === 0) {
    return {
      code: 'not-built',
      message: `the build carries our record, which nothing builds for a ${document.model.name} yet: none of its firmware builds is read for it, and a build that leaves the record out takes the document`,
    };
  }

  try {
    encodeOurRecord(recordContentOf(document, document));
  } catch (error) {
    if (error instanceof OurRecordError) return { code: 'over-limit', message: error.message };
    throw error;
  }

  return undefined;

}

/**
 * **The state steps a device's inputs and states take that set a state no state of the device offers**, each as the
 * sentence `check` says it: the device's inputs and states as a build drives them, the person's over its
 * definition's, `inputsOver` and `statesOver`, the definition read from the carried record or `archive`. A step is
 * judged where the person wrote it, in an input list, an inputs' list or a state the document states, or where it sets
 * a state the document states, since a state stated whole may offer fewer values than the definition's steps set; a
 * step the definition alone states and that sets the definition's own state is the catalogue's and is not judged here.
 * A state no state of the device names is said only where the definition is known, since otherwise it may be the
 * definition's. None where the device states neither inputs nor states.
 */
function unknownStateSteps(device: RecipeDevice, archive?: CatalogueSource): string[] {

  if (device.inputs === undefined && device.states === undefined) return [];

  const record = definitionRecord(device, archive);
  let driving: ReturnType<typeof deviceDriving> | undefined;
  try {
    driving = record === undefined ? undefined : deviceDriving(record);
  } catch {
    driving = undefined;
  }

  const states = statesOver(driving?.states, device.states) ?? new Map<string, DeviceState>();
  const inputs = inputsOver(driving?.inputs, device.inputs) ?? {};
  const ownInputs = new Set(Object.keys(device.inputs ?? {}));
  const ownStates = new Set(Object.keys(device.states ?? {}));

  // Every list of steps with whose it is: the person's where they state the member or the state it belongs to.
  const lists: { readonly name: string; readonly steps: readonly DriveStep[]; readonly own: boolean }[] = [
    ...(inputs.list ?? []).map((one) => ({ name: `input ${one.name}`, steps: one.commands ?? [], own: ownInputs.has('list') })),
    ...(['next', 'previous', 'start', 'finish'] as const)
      .map((member) => ({ name: `inputs ${member}`, steps: inputs[member] ?? [], own: ownInputs.has(member) })),
    ...[...states].flatMap(([name, state]) => stateListsOf(name, state)
      .map(([list, steps]) => ({ name: list, steps: steps ?? [], own: ownStates.has(name) }))),
  ];

  const out: string[] = [];
  for (const list of lists) {
    for (const step of list.steps) {
      if (step.kind !== 'state' || !(list.own || ownStates.has(step.state))) continue;

      const state = states.get(step.state);
      if (state === undefined) {
        if (driving !== undefined) {
          out.push(`${device.name}'s ${list.name} sets ${step.state} to ${step.value}, and ${device.name} keeps no state ${step.state}`);
        }
      } else if (!state.values.some((value) => value.name === step.value)) {
        out.push(`${device.name}'s ${list.name} sets ${step.state} to ${step.value}, which no value of its state ${step.state} is`);
      }
    }
  }

  return out;

}

/**
 * Every problem of a document as a list, without building it. Empty is a document a build takes; a build and a
 * sync refuse while the list holds an error, and say the same problems. Each problem is a sentence a person reads,
 * with the place it concerns.
 *
 * **Held to the model's places**, the ones `keyNames` lists and the build binds by: a key's choice on a
 * word that is no key of the model, on a key the owner's map does not bind, with a press the key does not have, or on
 * a key the model's build takes no choice on; a held press or a double press where the model's build takes none,
 * `keyFormsBuilt`, and a sequence on a key where it takes none, `keySequencesBuilt`; and a choice the model's family
 * refuses, `FamilyMaps.refusedChoice`.
 *
 * **Held to each device's commands**, where the document says which it has: its carried definition, or `sources`'
 * archive for a device carrying none, and the commands the document adds. A key's choice, a screen entry of any owner,
 * a step of a sequence or at a start or an end, a step of a device's power or channel tuning, and a tuning of one
 * command, each naming a command its device does not have, is a problem at its place. Where nothing says which
 * commands a device has, nothing is said of them: the device's own note says it carries no definition.
 *
 * **Held to each device's states**, where the document states its inputs or states: a step of an input or of a state
 * that sets a value no state of the device offers, the person's states standing whole over the definition's, is
 * `unknown-state` at the device, `unknownStateSteps`.
 *
 * **Held to the model's capabilities** as the changes are: a key word another model has and this one lacks, an opening
 * screen the model does not have, and a device key on a model without device keys, each not on this model. A field of
 * version 2 the model's build does not read is listed naming the model, since the build of another reads it.
 *
 * **Held to what the model's build refuses that only the person can settle**, by the rules the build refuses by,
 * `Family.buildRefusals`, in the build's words: favourite channels a family writes none of, a screen entry of a command
 * its device's own screen does not show, a screen entry's label its activity's screen cannot draw or its device's own
 * screen draws for another command too, a device key that leaves a long press alone, favourite channels more than the
 * keypad has keys for and Watch TV with no device to end in, each where the family's build refuses it; and, over the
 * limit, a sequence a key or a screen entry runs that pauses longer than one pause waits or is too large for the
 * remote's action queue, `sequenceRefusals`, at the sequence or its step. Beside them the
 * family's notes, which stop nothing: a label not judged
 * for want of the fonts to draw it in, and a Harmony Touch showing no favourite channels though an activity changes
 * channels.
 *
 * **Held to our record**, where the build carries one, `CheckSources.record`: a document whose record
 * would pass `OUR_RECORD_MAX_BYTES` is over the limit, and a record on a model none of whose firmware builds is read for
 * one, the Harmony 665, is not built, as the build refuses both.
 *
 * **Held to the room the remote has**, where the caller gives the sources to build with, `CheckSources.build`, and the
 * document passes everything else: the check builds it once, and a configuration larger than the region its remote's
 * write may fill is over the limit, naming the size built and the room there is, as the build refuses it,
 * `outgrownRoom`. Without those sources nothing is built and the size is not judged.
 *
 * **Two codes for what the model does not take, and an application acts on them differently.** What the model cannot
 * do at all is `not-on-this-model`: a key it lacks, a press a key does not have, a language it shows no words in. What
 * its build does not do yet is `not-built`, always an error: a field the build does
 * not read, a key's choice or a setting the build does not write, favourite channels on a model whose build writes
 * none, an activity of a type the build does not make. **A problem about one command of a device is at the command**,
 * `Place` of the kind `command`: a value of how it is sent, its code, its being taken away.
 *
 * Not built yet: a model no family builds for, which `capabilitiesOf` shows by leaving out its `properties.family`.
 */
export function check(document: Recipe, sources?: CheckSources): Problem[] {
  opened(document);
  const problems: Problem[] = [];
  const say = (severity: 'error' | 'note', code: ProblemCode, place: Place, message: string): void => {
    problems.push({ severity, code, place, message });
  };
  /** What the model's build does not do yet, always an error. */
  const notYet = (place: Place, message: string): void => {
    problems.push({
      severity: 'error',
      code: 'not-built',
      place,
      message,
    });
  };
  const whole: Place = { kind: 'document' };

  // The model: one no family serves is not built, the same answer every call gives, `servedBy`.
  const asked: Asked = 'recipe.check';
  const limits = limitsOf(document.model, asked);
  if (limits.maxDevices !== undefined && document.devices.length > limits.maxDevices) {
    say('error', 'over-limit', whole, `a ${document.model.name} holds ${limits.maxDevices} devices, and the document holds ${document.devices.length}`);
  }
  if (limits.maxActivities !== undefined && takingPartCount(document) > limits.maxActivities) {
    say('error', 'over-limit', whole, activityLimitMessage(document.model.name, limits.maxActivities, `has ${takingPartCount(document)}`));
  }

  const record = recordProblem(document, sources?.record, asked);
  if (record !== undefined) say('error', record.code, whole, record.message);

  // The document's choices, judged by the reader the family's build reads them by, `Family.choicesRefusal`, and said in
  // the build's words: a choice the family does not make, a remote's setting stated among them included. Everything
  // below that a family judges on a configuration built with the choices, the names and the build's own refusals, is
  // judged only once the choices are taken, since the build refuses on them before it reaches any of it.
  const choice = servedBy(document.model, asked);
  const choicesRefused = choice.family.kind === 'compiled' ? choice.family.choicesRefusal?.(document) : undefined;
  if (choicesRefused !== undefined) say('error', 'invalid', whole, choicesRefused);

  // A name the composers refuse whatever the model draws, by the rules every compiled family's build keeps,
  // `deviceNameRefusal` and `activityNameRefusal`: a device's name with an underscore or a control character in it,
  // which the Harmony 300 and 350, drawing no name, would otherwise build into a refusal the check never listed.
  const ruled = new Set<string>();
  if (choice.family.kind === 'compiled') {
    for (const device of document.devices) {
      const why = deviceNameRefusal(device.name);
      if (why === undefined) continue;
      ruled.add(device.id!);
      say('error', 'invalid', { kind: 'device', device: device.id! }, `the build cannot take the device ${device.name}'s name: ${why}`);
    }
    for (const activity of activitiesTakingPart(document)) {
      const why = activityNameRefusal(activity.name);
      if (why === undefined) continue;
      ruled.add(activity.id!);
      say('error', 'invalid', { kind: 'activity', activity: activity.id! }, `the build cannot take the activity ${activity.name}'s name: ${why}`);
    }
  }

  // A name the build would refuse to draw, asked of the model's family by its own judgement, `Family.nameRefusal`:
  // each device, and each activity that takes part, since the build leaves the others out, but a name the rules
  // above already refuse.
  const drawable = choice.family.kind === 'compiled' && choicesRefused === undefined ? choice.family.nameRefusal : undefined;
  if (drawable !== undefined) {
    const skin = choice.skin;
    // The definitions the build composes from, as `buildRefusals` is given them below: which commands a device's page
    // shows decides the letters the configuration a name is judged on spells.
    const catalogue = carriedCatalogue(document, sources?.archive);
    // Judging a name draws it, in the fonts the codec is supplied, and the main entry loads with none, `resources.ts`:
    // a check there says once that it judged no name rather than failing or passing every name unseen.
    try {
      for (const device of document.devices) {
        if (ruled.has(device.id!)) continue;
        const why = drawable(document, skin, 'device', device.name, catalogue);
        if (why !== undefined) say('error', 'name-not-drawable', { kind: 'device', device: device.id! }, nameNotDrawnMessage('device', device.name, why));
      }
      for (const activity of activitiesTakingPart(document)) {
        if (ruled.has(activity.id!)) continue;
        const why = drawable(document, skin, 'activity', activity.name, catalogue);
        if (why !== undefined) say('error', 'name-not-drawable', { kind: 'activity', activity: activity.id! }, nameNotDrawnMessage('activity', activity.name, why));
      }
    } catch (error) {
      if (!(error instanceof ResourceError)) throw error;
      say('note', 'names-not-judged', whole, `no name was judged against what a ${document.model.name} draws, since ${error.message}`);
    }
  }

  // The language is held to the list the model's capabilities state, the list `setLanguage` takes from.
  if (document.language !== undefined) {
    const taken = languagesOf(document.model, asked);
    if (!taken.includes(document.language)) {
      const code = unlistedLanguageCode(document.model, taken, asked);
      say('error', code, whole, languageRefusal(document.model.name, document.language, taken, code));
    }
  }

  // A screen entry shows one of a text, an icon or nothing: one stating two is invalid, in the words the
  // change refuses it with, `screenEntryLookRefusal`.
  // Every command entry, on an owner's screen and on its subscreens alike.
  const commandEntries = (owner: Owner, of: RecipeDevice | RecipeActivity, whose: string) => screenAndSubscreenEntries<RecipeScreenItem>(of)
    .flatMap((one) => ('device' in one.item && !isChannelEntry(one.item) ? [{
      item: one.item,
      place: { kind: 'screen-item', owner, item: one.at, ...stated('subscreen', one.subscreen) } as Place,
      whose: one.subscreen === undefined ? whose : `${whose} subscreen ${one.subscreen}'s`,
    }] : []));
  const entries = [
    ...document.devices.flatMap((device) => commandEntries({ device: device.id! }, device, `device ${device.name}'s`)),
    ...document.activities.flatMap((activity) => commandEntries({ activity: activity.id! }, activity, `activity ${activity.name}'s`)),
  ];

  // A subscreen the remote could not reach or come back from, in the words the build refuses it
  // with, `subscreenRefusals`: one no entry opens, one opened twice, and one opened only from within itself.
  const subscreenOwners: { readonly owner: Owner; readonly of: RecipeDevice | RecipeActivity; readonly whose: string }[] = [
    ...document.devices.map((device) => ({ owner: { device: device.id! } as Owner, of: device, whose: `device ${device.name}'s` })),
    ...document.activities.map((activity) => ({ owner: { activity: activity.id! } as Owner, of: activity, whose: `activity ${activity.name}'s` })),
  ];
  for (const one of subscreenOwners) {
    for (const refused of subscreenRefusals<RecipeScreenItem>(one.of)) {
      say('error', 'invalid', { kind: 'subscreen', owner: one.owner, subscreen: refused.subscreen }, `${one.whose} screen: ${refused.message}`);
    }
  }

  for (const one of entries) {
    const refused = screenEntryLookRefusal(one.item);
    if (refused !== undefined) say('error', 'invalid', one.place, `${one.whose} screen entry of ${one.item.command} ${refused}`);
  }

  // An activity's own icon and a screen entry's are held to the set the builds draw from, by name. The set is a file,
  // and the main entry loads with none, `resources.ts`: a check there says once that it held no icon to the set.
  const withIcon = document.activities.filter((one) => one.icon !== undefined);
  const entryIcons = entries.filter((one) => one.item.icon !== undefined);
  if (withIcon.length > 0 || entryIcons.length > 0) {
    try {
      const known = iconNames();
      for (const activity of withIcon) {
        if (!known.has(activity.icon!)) {
          say('error', 'unknown-icon', { kind: 'activity', activity: activity.id! }, `activity ${activity.name}'s icon ${activity.icon} is no icon of Material Design Icons`);
        }
      }
      for (const one of entryIcons) {
        if (!known.has(one.item.icon!)) {
          say('error', 'unknown-icon', one.place, `${one.whose} screen entry of ${one.item.command} shows the icon ${one.item.icon}, which is no icon of Material Design Icons`);
        }
      }
    } catch (error) {
      if (!(error instanceof ResourceError)) throw error;
      say('note', 'icons-not-judged', whole, `no icon was held to the icon set, since ${error.message}`);
    }
  }

  // A model with no place for an activity's own icon builds as if none were stated, so a document stays valid across
  // models: said once, as a note, at the first activity stating one.
  const iconStated = withIcon[0];
  if (iconStated !== undefined && showsNoActivityIcon(document.model)) {
    say('note', 'not-on-this-model', { kind: 'activity', activity: iconStated.id! }, `a ${document.model.name} shows no activity icon, so its build leaves out the icon${withIcon.length === 1 ? '' : 's'} the document states`);
  }

  // What the model's build refuses that only the person can settle, asked of its family by the rules its build refuses
  // by, `buildRefusals`, of the document the build reads, the activities that take no part taken out, and the
  // definitions it builds from: each said where it is, in the build's words, so a document the check passes is one the
  // build takes.
  const refusals = choicesRefused !== undefined ? [] : choice.family.buildRefusals?.(
    { ...document, activities: activitiesTakingPart(document) },
    choice.skin,
    carriedCatalogue(document, sources?.archive),
  ) ?? [];
  for (const refusal of refusals) {
    const at = placeOfRefusal(document, refusal);
    if (refusal.code === 'not-built') notYet(at, refusal.message);
    else say(refusal.severity ?? 'error', refusal.code, at, refusal.message);
  }

  const byName = new Map<string, RecipeDevice>();
  for (const device of document.devices) {
    const place: Place = { kind: 'device', device: device.id! };
    // The first of a name keeps it; every later one is the problem, so that fixing the listed ones is enough.
    if (byName.has(device.name)) say('error', 'name-taken', place, `two devices are named ${device.name}`);
    else byName.set(device.name, device);
    // A device with no definition is built from the archive, a source the caller gives the build: without one given
    // here its commands cannot be judged, and the build refuses it as a source missing; with one that holds it, it is
    // judged by that archive below, and with one that does not, it cannot be.
    if (device.definition === undefined && knownCommands(device, sources?.archive) === undefined) {
      say('note', 'no-definition', place, sources?.archive === undefined
        ? `${device.name} carries no definition and no archive was given, so its commands cannot be judged, and it builds only where an archive holding ${device.device} is given`
        : `${device.name} carries no definition, and the archive given does not hold ${device.device}, so its commands cannot be judged`);
    }
    if (device.key !== undefined && lacks(document.model, 'deviceKeys', asked)) {
      say('error', 'not-on-this-model', place, `${device.name} is put on a device key, and a ${document.model.name} has no device keys`);
    }
  }
  // Two devices carrying different definitions under one name, which a build would serve one of to both and refuses.
  const clash = carriedClash(document);
  if (clash !== undefined) say('error', 'invalid', { kind: 'device', device: clash.device.id! }, carriedClashMessage(clash));
  // Each device's commands once, by its name, read as `knownCommands` reads them for a change.
  const known = new Map<string, ReadonlySet<string> | undefined>();
  const commandsOf = (name: string): ReadonlySet<string> | undefined => {
    if (!known.has(name)) {
      const device = byName.get(name);
      known.set(name, device === undefined ? undefined : knownCommands(device, sources?.archive));
    }
    return known.get(name);
  };

  // The keys the model's builder takes a choice for, where its family states no maps.
  const names = keyNamesOf(document.model, asked);
  // The model's places, the ones `keyNames` and `keys` answer by and the build binds by; none where the
  // model's family has no maps yet, where the builder's words above are all there is to hold a choice to.
  const modelMaps = mapsOf(document.model, asked);
  const places = modelMaps?.maps.places(modelMaps.skin);
  // What the family works out for each owner's keys, asked once and only of a model whose family states its maps: a
  // key stated as worked out is the family's own, which its build takes, so the family's refusal of a person's choice
  // is not asked of it. Undefined where a device's commands cannot be read, which the check lists elsewhere.
  let workedOut: ResolvedMaps | undefined;
  if (modelMaps !== undefined) {
    try {
      workedOut = resolveMaps(modelMaps.maps, modelMaps.skin, document, carriedCatalogue(document, sources?.archive) ?? NO_CATALOGUE);
    } catch {
      workedOut = undefined;
    }
  }
  /** Whether `key` of `owner` states what the family works out for it, by the resolved answer's mark. */
  const asWorkedOut = (owner: Owner, key: RecipeKey): boolean => {
    const answers = 'device' in owner
      ? workedOut?.devices.find((one) => one.id === owner.device)
      : workedOut?.activities.find((one) => one.id === owner.activity);
    const press = key.press ?? 'short';
    return answers?.keys.some((one) => one.key === key.key && one.press === press && one.isDefault && sameAction(one.action, key.action)) === true;
  };
  // Where the family has no maps, the places its builder states, which say which keys the remote binds outside them.
  const builtPlaces = places === undefined ? builtPlacesOf(document.model, asked) : undefined;
  const forms = keyFormsBuilt(document.model, asked);
  const keySequences = keySequencesBuilt(document.model, asked);
  /** A word the model has no key of: another model's key is not on this model, a word no model has is unknown. */
  const noKey = (place: Place, what: string, word: string): void => {
    if (keyWordsOfEveryModel().has(word)) say('error', 'not-on-this-model', place, `${what} chooses what the ${word} key does, and a ${model} has no ${word} key, which other models have`);
    else say('error', 'unknown-key', place, `${what} chooses what the ${word} key does, and no model has a key of that name`);
  };
  const model = document.model.name;

  /**
   * Whether a key's choice names a place the owner's map binds, with a press the place has, saying the problem where
   * not: a word that is no place of the model, a place the remote binds outside every map or that only the other kind
   * of owner's map binds, and a press the place does not have on this model. True where nothing was said, so what is
   * not built is said only of a choice that is otherwise right, and never twice of one.
   */
  const placed = (owner: Owner, key: RecipeKey, place: Place, what: string): boolean => {
    if (places === undefined) return true;
    const press = key.press ?? 'short';
    const at = places.find((one) => one.key === key.key);
    if (at === undefined) {
      noKey(place, what, key.key);
      return false;
    }
    if (!binds(at, kindOf(owner))) {
      // Coded as `setKey` refuses the same place, so an application that acts on a code meets one answer whichever of
      // the two it asked: a key the remote binds outside every map is no key a person can choose, unknown; a key only
      // the other kind of owner's map binds is a key the model has, just not in this map, not on this model.
      if (at.boundBy === 'remote') {
        say('error', 'unknown-key', place, `${what} chooses what the ${key.key} key does, and a ${model}'s maps bind no key of that name: ${at.why ?? 'the configuration binds it outside them'}`);
      } else {
        say('error', 'not-on-this-model', place, `${what} chooses what the ${key.key} key does, and on a ${model} only ${at.boundBy === 'device' ? 'a device\'s own map' : 'an activity\'s map'} binds it`);
      }
      return false;
    }
    if (!at.presses.includes(press)) {
      say('error', 'not-on-this-model', place, `${what} gives the ${key.key} key a ${press} press, which the ${key.key} key of a ${model} does not have`);
      return false;
    }
    return true;
  };

  /**
   * The problems of one owner's key choices, **in the order `setKey` judges the same choice and coded as it refuses
   * it**, so an application that acts on a code meets one answer whichever of the two it asked: the place first, then
   * the action, a sequence on a device's own key `invalid` and a device, a command or a sequence the document does not
   * hold unknown, and the family's own refusal last, asked only of a choice whose place and action are both right, as
   * `setKey` asks it once it has found the action. What is not built is said only of a choice that is otherwise right.
   */
  const checkKeys = (owner: Owner, keys: readonly RecipeKey[] | undefined, what: string, sequences: ReadonlySet<string>): void => {
    for (const key of keys ?? []) {
      const place = keyPlace(owner, key);
      const onAPlace = placed(owner, key, place, what);
      if (onAPlace) {
        const at = places?.find((one) => one.key === key.key);
        if (at !== undefined && !at.built) {
          notYet(place, `${what} chooses what the ${key.key} key does, which nothing builds for a ${model} yet: ${at.why ?? 'the build takes no choice on it'}`);
        } else if (places === undefined && (names === undefined || !keyOwnerBuilt(document.model, kindOf(owner), asked))) {
          notYet(place, `${what} chooses what the ${key.key} key does, which nothing builds for a ${model} yet`);
        } else if (places === undefined && names?.includes(key.key) === false) {
          // A key the remote binds outside every map, a device key or Watch TV on a Harmony 300 or 350, coded as
          // `setKey` refuses it.
          const outside = builtPlaces?.find((one) => one.key === key.key && one.boundBy === 'remote');
          if (outside === undefined) noKey(place, what, key.key);
          else {
            say(
              'error',
              'unknown-key',
              place,
              `${what} chooses what the ${key.key} key does, and a ${model}'s maps bind no key of that name: ${outside.why ?? 'the configuration binds it outside them'}`,
            );
          }
        }
        if (!forms && key.press === 'held') notYet(place, `${what} gives the ${key.key} key a second command when held, which nothing builds for a ${model} yet`);
        if (!forms && key.press === 'double') notYet(place, `${what} gives the ${key.key} key a command when pressed twice, which nothing builds for a ${model} yet`);
      }
      // The action, as `readRecipe` and `setKey` hold it: true where it names what the document holds.
      let held = true;
      if ('sequence' in key.action) {
        if ('device' in owner) {
          // A device has no sequences: `readRecipe` refuses a document stating one and `setKey` refuses the choice as
          // `invalid`, so a document that reached the check without the reader is told the same.
          say('error', 'invalid', place, `${what} runs the sequence ${key.action.sequence} on the ${key.key} key, and a device has no sequences`);
          held = false;
        } else if (!sequences.has(key.action.sequence)) {
          say('error', 'unknown-sequence', place, `${what} runs the sequence ${key.action.sequence} on the ${key.key} key, which is not one of the activity's`);
          held = false;
        } else if (!keySequences) {
          notYet(place, `${what} puts a sequence on the ${key.key} key, which nothing builds for a ${model} yet`);
        }
      } else if ('device' in key.action) {
        const device = byName.get(key.action.device);
        if (device === undefined) {
          say('error', 'unknown-device', place, `${what} gives the ${key.key} key a command of ${key.action.device}, which is no device of the document`);
          held = false;
        } else if (commandsOf(device.name)?.has(key.action.command) === false) {
          say('error', 'unknown-command', place, `${what} gives the ${key.key} key ${device.name}'s ${key.action.command}, which ${device.name} does not have`);
          held = false;
        }
      }
      // What the model's family refuses beyond its places, asked only of a choice its places take and whose action the
      // document holds, as `setKey` asks it last.
      if (onAPlace && held && places !== undefined && !asWorkedOut(owner, key)) {
        const why = modelMaps!.maps.refusedChoice?.(modelMaps!.skin, {
          owner: kindOf(owner), what, key: key.key, press: key.press ?? 'short', action: key.action,
          commandsOf: (name) => { const found = commandsOf(name); return found === undefined ? undefined : [...found]; },
        });
        if (why !== undefined) say('error', 'not-on-this-model', place, why);
      }
    }
  };
  for (const device of document.devices) checkKeys({ device: device.id! }, device.keys, `${device.name}'s own map`, new Set());

  const activityNames = new Set<string>();
  for (const activity of document.activities) {
    const place: Place = { kind: 'activity', activity: activity.id! };
    if (activityNames.has(activity.name)) say('error', 'name-taken', place, `two activities are named ${activity.name}`);
    activityNames.add(activity.name);
    // An activity with no device is a start, not a fault: noted, and left out of a build and a sync, which
    // the note says where the activity would otherwise take part.
    if (activity.devices.length === 0) {
      say('note', 'unfinished', place, leftOutBecause(activity) === 'no-device'
        ? `activity ${activity.name} uses no device yet, so a build and a sync leave it out until one is added`
        : `activity ${activity.name} uses no device yet`);
    }
    // A type no activity has, as `addActivity` and `setActivity` refuse it and the reader does: a document that reached
    // the check without either is told the same.
    if (!isActivityType(activity.type)) say('error', 'invalid', place, noSuchActivityType(`activity ${activity.name}`, activity.type));
    // A screen it opens on that the model does not have; one on a model whose family names none is listed below, as a
    // field its build does not read.
    const opens = activity.opensOn === undefined ? undefined : openingScreenRefusal(document.model, activity.opensOn, asked);
    if (opens !== undefined) say('error', 'not-on-this-model', place, `activity ${activity.name} opens on ${activity.opensOn}, and ${opens}`);
    // An activity key on a model that has none to choose; a place past the model's keys is the build's refusal, listed
    // below in its words, and a model whose build puts no activity on a stated key lists it as a field not read.
    if (activity.activityKey !== undefined && lacks(document.model, 'activityKeys', asked)) {
      say(
        'error',
        'not-on-this-model',
        place,
        `activity ${activity.name} is put on an activity key, and a ${model} has no activity keys to choose an activity for`,
      );
    }
    for (const used of activity.devices) {
      const device = byName.get(used.device);
      if (device === undefined) {
        say('error', 'unknown-device', place, `activity ${activity.name} uses ${used.device}, which is no device of the document`);
        continue;
      }
      if (used.input !== undefined && inputNames(device)?.has(used.input) === false) {
        say('error', 'unknown-input', { kind: 'activity-device', activity: activity.id!, device: device.id! },
          `activity ${activity.name} switches ${device.name} to ${used.input}, which is not one of its inputs`);
      }
    }
    for (const { item } of screenAndSubscreenEntries(activity)) {
      if ('device' in item && !byName.has(item.device)) {
        say('error', 'unknown-device', place, `activity ${activity.name}'s screen shows a command of ${item.device}, which is no device of the document`);
      }
    }
    // The sequences a key of it may run, by name, as `readRecipe` holds them: its own.
    const runnable = new Set((activity.sequences ?? []).map((one) => one.name));
    checkKeys({ activity: activity.id! }, activity.keys, `activity ${activity.name}`, runnable);
  }

  // Every other place a command is named, held to its device's commands: a key's were said with the key above.
  for (const use of commandUses(document)) {
    if (use.kind === 'key' || !byName.has(use.device)) continue;
    if (commandsOf(use.device)?.has(use.command) === false) {
      say('error', 'unknown-command', use.place, `${use.where} names ${use.device}'s ${use.command}, which ${use.device} does not have`);
    }
  }
  // A tuning of one command the device does not have: a command with a code of its own is the document's and is had.
  // A command taken away is held to its definition's commands, `definedCommands`, since it is not among those the
  // device has once it is gone, and a mark naming none of them takes nothing away. And a list of the definition's own
  // power, channel tuning or inputs that still sends it is said, `definitionListsSending`, as taking it away said it:
  // the definition is left as it came, so that step would send a command the person took away.
  for (const device of document.devices) {
    for (const [name, one] of Object.entries(device.commands ?? {})) {
      const place: Place = { kind: 'command', device: device.id!, command: name };
      if (one.removed === true) {
        if (definedCommands(device, sources?.archive)?.includes(name) === false) {
          const message = `${device.name}'s ${name} is taken away, and ${device.name}'s definition has no command of that name`;
          say(
            'error',
            'unknown-command',
            place,
            message,
          );
        }
        for (const list of definitionListsSending(device, name, sources?.archive)) {
          say(
            'error',
            'unknown-command',
            place,
            definitionSendsWords(device.name, name, list),
          );
        }
      } else if (one.code === undefined && commandsOf(device.name)?.has(name) === false) {
        say('error', 'unknown-command', place, `${device.name}'s ${name} is tuned, and ${device.name} has no command of that name`);
      }
    }
  }

  // A step of a device's inputs or states that sets a value no state of the device offers, the person's states standing
  // whole over the definition's, `unknownStateSteps`: the build refuses such a step where it plans it, `inputPlan`.
  for (const device of document.devices) {
    for (const message of unknownStateSteps(device, sources?.archive)) {
      say('error', 'unknown-state', { kind: 'device', device: device.id! }, message);
    }
  }

  // The remote's own settings, held to the model's family by the judgement `setSetting` and every build take,
  // `settingVerdict`, so the three code a setting alike and the build refuses nothing the check passed: a value the build
  // refuses invalid, a setting or a value of one the build does not write yet not built, and
  // any other name not on this model. Where the family states no settings, the field is said below as one the model's
  // build does not read.
  const remote = remoteSettingsOf(document.model, asked);
  for (const [name, value] of Object.entries(remote === undefined ? {} : document.settings ?? {})) {
    const verdict = settingVerdict(
      remote!,
      model,
      name,
      value,
      document.settings,
    );
    if (verdict === undefined) continue;

    const place: Place = { kind: 'setting', setting: name };
    if ('notBuilt' in verdict) notYet(place, `the document states the ${verdict.what}, which nothing builds for a ${model} yet`);
    else say('error', verdict.reason, place, verdict.message);
  }

  // The fields of version 2 the build of the document's model does not read yet, `unbuiltFields` over the
  // one table that says per part which kinds of family read it: each is an error, since the build refuses on it, said
  // where it is. A double press is said by the keys above already, so it is not said twice.
  const activityByName = new Map(document.activities.map((one) => [one.name, one]));
  for (const field of unbuiltFields(document)) {
    if (field.field === 'keys') continue;
    const owner = field.owner;
    // A field about one command of a device is placed at that command, so an application shows it beside the command
    // and not on the device as a whole; every other field at its device or its activity.
    const device = 'device' in owner ? byName.get(owner.device) : undefined;
    const place: Place = device !== undefined && field.command !== undefined ? { kind: 'command', device: device.id!, command: field.command }
      : device !== undefined ? { kind: 'device', device: device.id! }
        : 'activity' in owner && activityByName.has(owner.activity) ? { kind: 'activity', activity: activityByName.get(owner.activity)!.id! }
          : whole;
    // Every field listed here is one a build will read, `unbuiltFields` leaving out the ones no build has to read.
    notYet(place, `the document states ${field.where}, which the ${model}'s build does not read yet`);
  }

  // The size, last and only where asked and nothing above stops the build: a build is what says how large the
  // configuration is, and it takes seconds where everything above takes a fraction of one.
  if (sources?.build !== undefined && !problems.some((one) => one.severity === 'error')) {
    const outgrown = outgrownBuild(document, sources.build);
    if (outgrown !== undefined) say('error', 'over-limit', whole, outgrown);
  }

  return problems;
}
