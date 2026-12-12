/**
 * What a family of remotes does that another family does differently: today, the three composers whose work depends on
 * the kind of screen, and the traits the shared composers ask about. A family is a plain object implementing this, put
 * together from its own modules and the shared ones; nothing inherits from anything, because the differences between
 * remotes cut across each other (the Harmony One and the 650 share a container and infrared but not a screen) and a
 * base class would grow conditions for its exceptions.
 *
 * A new family implements every member; the compiler refuses one that does not. `FamilyTraits` carries what differs
 * as data, for the shared composers, and `choices` every choice of ours the family makes, at its default: a
 * composer takes its family's choices in its options and falls back to these.
 */
import type { CatalogueSource } from '../catalogue/catalogue.ts';
import type { DeviceTiming } from '../catalogue/driving.ts';
import type { HardKey } from '../compose/devicemode.ts';
import type { BuildRefusal, Recipe, RecipeScreenCommand, RecipeSendingValue, SendingRanges } from '../recipe/recipe.ts';
import type { FamilyMaps, MapPlace, ResolvedMaps } from './maps.ts';
import type { FamilySettings } from './settings.ts';
import type { ActivityKeyRules, DeviceScreenItem } from '../compose/activityroles.ts';
import type { Container, Instruction } from '../container/gspm.ts';
import type { Edit } from '../edit/edit.ts';
import type { FaceOrRefusal, SetFace, SetMeasurement } from '../drawing/fonttable.ts';
import type { OxaniumFaceName } from '../drawing/lettering.ts';
import type { StateTableFacts } from '../assembly/statetables.ts';
import type { Writer } from '../container/emit.ts';
import type { ComposeActivity } from '../shared/activities.ts';
import type { ComposeDevice, ComposedDevice } from '../shared/devices.ts';
import type { WiringChecked } from '../assembly/wiringparts.ts';
import type { BlendedSet } from '../drawing/blending.ts';
import type {
  ComposeActivityRowOptions, ComposeActivityScreenOptions, ComposedActivityRow, ComposedActivityScreen, ComposedScreen,
  ComposeRow, ComposeScreenOptions, ComposeScreenRow,
} from '../shared/menus.ts';

/**
 * The ways a family's action lists differ from another's that the shared composers have to know about,
 * read off Logitech's compiles of each family. Data and not code, so a shared composer asks a question
 * of its family rather than testing which remote it is for.
 */
export interface FamilyTraits {
  /**
   * A screen item's list opens with the beeper, as every menu row of the Harmony One does.
   */
  readonly screenItemsBeep: boolean;
}

/**
 * **What differs between families in a number sender record they build**, `Family.numberSender`. Everything else of
 * the record is the same on Logitech's compiles of the Harmony One and the Harmony 650, `shared/channels.ts`.
 */
export interface NumberSenderShape {
  /**
   * The record's flags byte, for a device whose channel tuning states something and for one whose states nothing.
   * Bit 2 arms the prefix at a hundred; with the prefix NULL, as on every record read, it sends nothing either way,
   * so the value is copied from the compiles and changes nothing a remote does.
   */
  readonly flags: { readonly tuned: number; readonly untuned: number };
}

/** One action list as its instructions, `[operand, opcode]` each, the form `appendActionLists` takes. */
export type ListBody = readonly (readonly [operand: number, opcode: number])[];

/** One send of a device being composed: the record it sends and the quantity its `0x7C` carries. */
export interface DeviceSend {
  readonly record: number;
  readonly quantity: number;
}

/** A device's lists as its family's send lays them out, `DeviceSends.lay`. */
export interface LaidDeviceSends {
  /** The lists from the first of the device's on: one send list per send in their order, then the family's own. */
  readonly bodies: readonly Writer[];
  /** The first list after them, where the shared composer lays out the power actions' own lists. */
  readonly next: number;
  /** The list the power variable runs to switch the device on, or undefined where it runs the on action itself. */
  readonly switchOn: number | undefined;
  /**
   * The family's own fields of `ComposedDevice`, read off the configuration once the power variable went in and
   * renumbered whatever sits above it: the four slot family's two delays, nothing on the One family. `moved` is how
   * far the variables above it went, 1 where a power variable went in and 0 for a device with none,
   * `ComposeDevice.noPower`.
   */
  described(named: Container, moved: number): Pick<ComposedDevice, 'delay' | 'powerOnDelay'>;
}

/**
 * How a family spells a composed device's power steps, `SendShape.powerStep`: the silence in front of each step's
 * record and the quantity its send list's `0x7C` carries.
 */
export interface PowerStepSpelling {
  /**
   * Microseconds of silence in front of every power step's record, a held one included, spelt as
   * `compiledBlockWords` spells any long silence. 0 for none.
   */
  readonly leadInUs: number;
  /**
   * The amount of the `0x7C` paired with each power step's send, in tenths of a second. Absent keeps the composer's
   * default, the device's inter key delay, which is what the Harmony One's compiles carry there too.
   */
  readonly quantity?: number;
}

/** What the device composer gets from its family's send before it reads base slot 10, `SendShape.device`. */
export interface DeviceSends {
  /** The configuration the lists go into: the infrared group's, with whatever the family's sends need first. */
  readonly container: Container;
  /** The device's lists, from `firstList` on; `onCalls` are the lists the on action calls, in order. */
  lay(firstList: number, sends: readonly DeviceSend[], onCalls: readonly number[]): LaidDeviceSends;
}

/** A list in a configuration's ordinary send shape, as `SendShape.sendLists` reads it. */
export interface SendList {
  readonly list: number;
  readonly group: number;
  readonly code: number;
  readonly quantity: number;
  /**
   * The four slot family's delay step: the device's delay list, which every command's private
   * condition list calls, and the operands of the private load and condition. What a new send list's own pair
   * copies, `SendShape.newSendLists`.
   */
  readonly prelude?: { readonly delay: number; readonly load: number; readonly condition: number };
}

/**
 * How a family's commands are sent: three lists with a delay prelude on the Harmony 600, 650 and 700, and the send and its quantity alone on the Harmony One. One member, asked by every shared
 * composer that builds or matches a send: the device composer, the input composer, the sequence composer and the
 * donor input matcher, so none of them tests a trait of its own and builds the shape itself.
 */
export interface SendShape {
  /** How many lists one send of a composed device's command takes, its own first: 3 or 1. */
  readonly listsPerSend: number;
  /**
   * A device's sends and what they need, `composeDeviceFor`'s family half: `delays` are the family's where
   * the device states none, `CommonChoices.delays`, refused by a family that needs them and has none.
   */
  device(c: Container, group: number, device: ComposeDevice, delays: DelayDefaults | undefined): DeviceSends;
  /**
   * How a composed device's power steps are spelled where the family's compiles spell them otherwise than the
   * shared composer's default, which is the Harmony 650 and 700 compiles' form: the ordinary
   * press with no lead in, or the long press version where the catalogue holds the key, sent at the catalogue's
   * inter key delay. Absent keeps that default. The Harmony 880 and 885 open each with the device's delay between
   * devices and send it at a quantity of 1, `families/harmony-880-885/sends.ts`.
   * The Harmony One opens each with the delay between devices a document states for the device, as its compiles open
   * a power step with the catalogue's `interDeviceDelay` on 8 of 8 catalogue devices, and answers undefined, the
   * default, where the document states none, `families/harmony-one/sends.ts`. Asked before anything is built, so it is
   * also where a family refuses a delay it cannot spell.
   */
  powerStep?(device: ComposeDevice): PowerStepSpelling | undefined;
  /**
   * The list a composed device's power variable runs to switch it on, which `composeDeviceInputs` appends its
   * resets to, read off the configuration or the composed device; `list` is the power on delay's list where
   * the device has one of its own.
   */
  switchOnList(c: Container, device: ComposedDevice): { readonly list?: number; readonly on: number } | undefined;
  /**
   * What writes a new send of a composed device's command at list `list`, its own lists from there in order,
   * `composeDeviceInputs`; read off the configuration once, refused where the device's sends do not read.
   */
  sendWriter(c: Container, device: ComposedDevice): (list: number, group: number, record: number, amount: number) => ListBody[];
  /** Every list in the configuration's ordinary send shape, `composeSequence`. */
  sendLists(c: Container): SendList[];
  /** The lists a new send takes from `list` on, given the configuration's own, `composeSequence`. */
  newSendLists(existing: readonly SendList[], group: number, code: number, quantity: number, list: number): ListBody[];
  /**
   * **The lists one send of a sequence runs through, with no configuration**, from `list` on: the lists `newSendLists`
   * gives on a configuration the family's own composers built, and every list of the device's that those call, laid
   * as the family's device composer lays it. What lets the action queue's model run a sequence before anything is
   * composed, `sequenceQueuePeak`, so the toolkit's check and the build from a document refuse a sequence too large by
   * the same model the composer's rail runs, `assertQueueFits`. A send the sequence composer finds already made runs
   * through the same lists, since `sendLists` reads only the family's ordinary send shape, which these are.
   *
   * Every operand that calls no list stands in for the configuration's, a device's group, a record, a quantity, a
   * state variable: the queue's model follows calls alone, `enqueuedBy`, so what these state is how many lists a send
   * calls and how long each is. Absent where the family composes no sequence.
   */
  sequenceSendLists?(group: number, code: number, quantity: number, list: number): ListBody[];
  /**
   * Which record a sequence's command sends where the caller does not say, `ComposeSequence.records`.
   */
  readonly sequenceRecords: 'copy' | 'named';
  /** Why a sequence's one block copy is refused on this family, or undefined where it is composed. */
  readonly oneBlockCopyRefusal: string | undefined;
  /**
   * The lists among `lists` that send `operand` alone, a donor's command found by its code,
   * `composeDonorDeviceInputs`. Absent where the family's send has not been matched, which refuses.
   */
  donorSendList?(lists: readonly (readonly Instruction[])[], operand: number): number[];
}

/** The screens an activity's start enters, `ComposeActivity.screen`. */
export type ActivityStartScreen = NonNullable<ComposeActivity['screen']>;

/**
 * The shape of an activity's start: what the shared activity composer asks once an activity has its screens. On the
 * Harmony 600, 650 and 700, a variable held at 1 while the start runs, gating the inter device delay, and a flag
 * written 1 before the working screen is deferred, whose list enters the working screen itself; on the Harmony One,
 * the timers cancelled, the "an activity is
 * running" list called, and a deferred list that calls the one showing the working screen. The composer asks this
 * rather than testing a trait of its own and building both itself.
 */
export interface ActivityStart {
  /**
   * Refuses a screen this start cannot run, before anything is built: `set` is the activity's keypad map, `lists`
   * how many base slot 10 lists exist, `variables` how many state variables.
   */
  checkScreen(c: Container, screen: ActivityStartScreen, at: { set: number; lists: number; variables: number }): void;
  /**
   * The enter list around `writes`, the activity's own state writes and the counter's last, with the enter
   * list at `first`, the select list after it, and `after` the lists from `first + 2` on.
   */
  lists(screen: ActivityStartScreen, first: number, writes: ListBody): { enter: ListBody; after: readonly ListBody[] };
  /**
   * Tag 5's own list, picking the running activity again, where a caller names none: `inputs` are the start's
   * input writes in its order. Absent where the family keeps the default, the enter list.
   */
  resume?(screen: ActivityStartScreen, inputs: ListBody): ListBody;
  /**
   * **Where an activity's extra steps go**, version 2's `RecipeActivity.start` and `end`, each a command of a device
   * of the document or a pause, composed by the shared composer into the instructions a sequence's steps are,
   * `composeSequenceSends`. Stated by the Harmony 600, 650 and 700's start, `FOUR_SLOT_START`, and the Harmony One's,
   * `ONE_START`, whose families state they build them, `Family.buildsActivitySteps`. Absent where the family builds no
   * extra steps yet.
   */
  readonly steps?: ActivitySteps;
}

/**
 * Where a family puts an activity's extra steps, `ActivityStart.steps`: the start's in a list of their own, which the
 * start and picking the running activity again both call, and the end's in the leave list, tag 2. What each member is
 * given is instructions already made: a call of the start steps' list, and the end steps' own body.
 */
export interface ActivitySteps {
  /**
   * The start's writes with `steps` placed among them, the writes given in two parts: those switching the activity's
   * devices on and putting them on their inputs, in the start's order, and those switching the devices it does not use
   * off. What the enter list writes, `ActivityStart.lists`' `writes` before the counter's.
   */
  start(writes: { readonly switchingOn: ListBody; readonly switchingOff: ListBody }, steps: ListBody): ListBody;
  /**
   * What picking the running activity again runs of its start, `ActivityStart.resume`'s `inputs`: the input writes and
   * `steps`. Absent where the family's start builds no tag 5 list of its own, `ActivityStart.resume` absent, so picking
   * the activity again runs the enter list whole, and the steps with it.
   */
  resume?(inputs: ListBody, steps: ListBody): ListBody;
  /** The leave list, tag 2, around the end's steps. */
  end(screen: ActivityStartScreen, steps: ListBody): ListBody;
  /**
   * How many instructions of the start are still to run once its steps' list is called, `switchingOff` of them the
   * writes switching devices off: what the action queue holds under the steps while they run, which the queue's model
   * adds to the steps' own demand before anything is built, `activityStepRefusals`.
   */
  afterStartSteps(switchingOff: number): number;
}

/** The delays a composed device starts with where nothing states one, in tenths of a second. */
export interface DelayDefaults {
  readonly powerOn: number;
  readonly interDevice: number;
}

/**
 * **How far one of a device's delays or its repeat count may go on a family's remotes**, in what a configuration
 * stores: a delay in tenths of a second, a repeat count as the count. `most` absent where the family states no
 * ceiling. A person's value outside it, or a delay that is no whole number of tenths, is refused by the build and
 * listed by the check in the same words, `deviceTimingRefusals`.
 */
export interface TimingRange {
  readonly least: number;
  readonly most?: number;
  /**
   * **Where the member goes on a device with no power to switch**, which the build composes with no power variable,
   * `ComposeDevice.noPower`, so nothing runs its on list and it has no power steps: absent where it goes where it goes
   * on any device; `inputs` where it goes only into the sends of the device's inputs and states, so a device whose
   * input plan sends nothing at it keeps no place for it, `inputPlanWaits`; `nowhere` where such a device keeps no
   * place for it at all. A person's value stated where it has no place is refused by the build and listed by the check
   * in the same words, `deviceTimingRefusals`, rather than built and never waited.
   */
  readonly withoutPower?: 'inputs' | 'nowhere';
}

/**
 * The members of a device's timing a family's build writes where a person states them, `Family.buildsTiming`, by the
 * catalogue's member name, `DeviceTiming`.
 */
export type TimingBuilt = Readonly<Partial<Record<keyof DeviceTiming, TimingRange>>>;

/**
 * The choices a shared composer asks a family for, which every family's own choices include: a family
 * whose devices carry no delay variables, the Harmony One's send, `Family.sends`, has no delays to choose.
 */
export interface CommonChoices {
  readonly delays?: DelayDefaults;
  /**
   * The activity key each MyHarmony type of activity takes, where the family's remotes have activity keys:
   * the Harmony 600, 650 and 700. The Harmony One has none. A key by the name printed on it,
   * which names the family's `activityKeyEditor` knows.
   */
  readonly activityKeys?: Readonly<Record<string, string | undefined>>;
}

/** What one activity key does, as a family's `activityKeyEditor` reads it. */
export interface ActivityKeyState {
  /** The key by the name printed on it. */
  readonly key: string;
  /**
   * `activity` when it starts the activity whose key map is base slot 9 entry `set`, `placeholder` when it
   * opens the family's screen for a key with no activity, and `other` for anything else.
   */
  readonly kind: 'activity' | 'placeholder' | 'other';
  readonly set?: number;
}

/**
 * **One activity a family reads itself**, `Family.ownActivities`, its devices by their infrared groups and each part by
 * its place among the steps of the list the activity's key runs, counted from 0.
 */
export interface OwnActivity {
  /** Its name, the words printed on the key that starts it, `Watch TV`. */
  readonly name: string;
  /** Its kind in Logitech's word, `WatchTV`, which the key states and nothing has to assume. */
  readonly type: string;
  /**
   * The devices it switches, in the order it switches them: each by its group, the step that switches it, and the wait
   * the activity keeps of its own after it, in tenths of a second, where it keeps one.
   */
  readonly switches: readonly { readonly group: number; readonly step: number; readonly wait?: number }[];
  /** Each input it writes on the way on: the device's group, its input variable and the value written. */
  readonly inputs: readonly { readonly group: number; readonly variable: number; readonly value: number }[];
  /** The device whose map it selects at its end, by group; undefined where that map is no device's. */
  readonly endsIn?: number;
  /** What of it was not read, `OwnActivityUnread`; empty where all of it was. */
  readonly unread: readonly OwnActivityUnread[];
}

/**
 * What of an activity a family reads itself was not read, a closed list: `list`, its key runs nothing of a shape the
 * family reads, so none of it is; `step`, one step of its list, by its place, that is no step of a shape the family
 * reads or names no device; `end`, it selects no map at its end, or one that is no device's.
 */
export type OwnActivityUnread =
  | { readonly part: 'list' }
  | { readonly part: 'step'; readonly step: number }
  | { readonly part: 'end' };

/**
 * The hard keys that each start one activity, read and put an activity on, where a family's remotes have
 * them: the three of the Harmony 600, 650 and 700. What a shared composer asks of them, so it
 * neither knows where a family keeps its keys nor which names they have.
 */
export interface ActivityKeyEditor {
  /**
   * The family's activity keys by the names printed on them, in the family's order: the order a document counts them
   * in from 0, `RecipeActivity.activityKey`, and the order `read` answers in.
   */
  readonly keys: readonly string[];
  /** Refuses, with the reason, a key this configuration cannot take an activity on; asked before anything is built. */
  check(c: Container, key: string): void;
  /** What each of the family's activity keys does, in the family's order. */
  read(c: Container): readonly ActivityKeyState[];
  /** The edits that put the activity whose key map is base slot 9 entry `set` on `key`. */
  set(c: Container, key: string, set: number): Edit[];
}

/**
 * What a family needs to build a recipe's key choices, `Family.recipeKeys`. The shared
 * composer, `composeSetupParts`, resolves each choice to a list of the configuration's, puts an activity's into the
 * keypad map it composes, and asks this for the rest, which is the family's: the keys there are, the number each is
 * bound by, and how a device mode's own map, already composed, takes another binding.
 *
 * **A recipe names a key by Logitech's word for it, and the family turns the word into its own number**, `RecipeKey`:
 * the words are the same key on every model that has it, where a scan code is one family's firmware's. So the words
 * are what the family offers, and the scan is answered only to the shared composer, which binds an activity's keypad
 * map by scan as every map of a compiled configuration is bound; the toolkit and an application see words alone.
 */
export interface RecipeKeyBuilder {
  /**
   * The keys a recipe may choose, by Logitech's word for each, in the family's order: the keypad's keys a device
   * mode's map and an activity's map bind on this family's remotes. A word outside it is refused, since a key the
   * keypad does not have, or one a screen binds, would build an entry nothing presses or one that takes a screen's
   * key away.
   */
  readonly keys: readonly string[];
  /**
   * The scan code the key of that word reports on this family's remotes, or undefined for a word not in `keys`. Where
   * the family's printings put a word on other scans, the Harmony 300's and 350's favourite keys, `skin` says which
   * printing; without it the answer is the scan every printing agrees on, and undefined where they do not.
   */
  scanOf(key: string, skin?: number): number | undefined;
  /**
   * **Whose maps a choice is built in, where the family builds a device's own alone**: `device` on the Harmony 300 and
   * 350, whose activity has no map of its own, so an activity's key is not built there. Absent where the family
   * builds a choice in a device's map and an activity's alike.
   */
  readonly owners?: 'device';
  /**
   * The configuration with device mode's own map for the device of `group` binding the press of the key named `key`
   * to `list`, or to nothing where `list` is undefined; its bytes. Refuses a word not in `keys`, a device with no
   * device mode and a key its map does not state.
   */
  bindDeviceModeKey(c: Container, group: number, key: string, list: number | undefined): Uint8Array;
  /**
   * **Every place of the model of `skin`, for a family that carries no maps**: what `FamilyMaps.places`
   * answers for a family that has them, so the toolkit's `keyNames`, `keys` and `key` list a model whose keys a document
   * chooses by this builder's words alone. The words above as places a device's own map binds, and the keys no map
   * binds, the configuration binding them outside every map, with why. Undefined for a skin the family names no key of,
   * which the questions answer as not built rather than as a remote with no keys. **Optional**: a family whose builder
   * states no places leaves the questions not built.
   */
  places?(skin: number): readonly MapPlace[] | undefined;
  /**
   * **What the family works out for every key of every owner, read off a build of `document` with no key stated**, for
   * a family whose defaults no map can state: the Harmony 300's and 350's device's own map takes keys of another device
   * of the document, the Input of the device on the TV key and the volume of the receiver, which a map of one device's
   * commands cannot say. So the answer is the build's own layout, each key read back to the device and command whose
   * list it calls; a key whose list sends no one command, a power switch or a favourite channel, is left out of the
   * owner's keys and named with why in `ResolvedOwner.unsaid`. What the toolkit writes into the document when a device
   * is added and a person resets its keys, and what `documentMaps` holds the document's maps against. Refused, as a
   * `RecipeError` with the build's sentence, where the build refuses the document. **Optional**, beside `places`: both
   * or neither.
   */
  workedOut?(document: Recipe, skin: number, catalogue: CatalogueSource): ResolvedMaps;
}

/**
 * How a family's font sets are lettered in our letters, `withOxaniumFonts`: the shared font table measures each
 * of Logitech's sets the same way on every family and asks this which face of ours it becomes, whether two sets
 * may point at one glyph, and whether the family's faces were measured on the configuration's skin at all.
 */
export interface FamilyFonts {
  /** The faces of ours the family's sets are lettered in, `lettering.ts`'s `OXANIUM_FACE_SPECS`, in the family's order. */
  readonly faces: readonly OxaniumFaceName[];
  /**
   * The face of ours a set measured so is lettered in, or why none of the family's faces fits it, which the
   * font table refuses with. A reason and not a throw, so a family's module needs nothing of the font table's
   * but its types.
   */
  faceOf(set: SetMeasurement): FaceOrRefusal;
  /**
   * Whether two sets may point at one glyph, which needs the firmware's text routine read to find a glyph from
   * its own set's pointer alone.
   */
  readonly sharesGlyphs: boolean;
  /** Why the font table is not built for a configuration of this family in `skin`, or undefined where it is. */
  refusal(skin: number): string | undefined;
}

/** A composer's options with the family's choices, which default to the family's own. */
export type WithChoices<Options, Choices> = Options & { readonly choices?: Choices };

/**
 * **The screen entries a setup states, for a family's look to draw**: what each entry shows and what stands behind
 * it, which the composers do not carry since they lay out a text. Per device by its name, its own screen as stated, in
 * order, absent where the setup states none; per activity by its name, each entry of its working screen in order, a
 * command entry or undefined for a sequence. An entry opening a subscreen is undefined on either. Per owner by its
 * name too, its subscreens' entries, each subscreen's list in the order `screensOfRows` lays the subscreens out.
 * `composeSetup` gathers it, `screenEntriesOf`.
 */
export interface ScreenEntriesStated {
  readonly devices: ReadonlyMap<string, readonly (RecipeScreenCommand | undefined)[]>;
  readonly activities: ReadonlyMap<string, readonly (RecipeScreenCommand | undefined)[]>;
  readonly deviceSubscreens?: ReadonlyMap<string, readonly (readonly (RecipeScreenCommand | undefined)[])[]>;
  readonly activitySubscreens?: ReadonlyMap<string, readonly (readonly (RecipeScreenCommand | undefined)[])[]>;
  /** Per device by its name, the colour of its row where the setup states one, `RecipeDevice.colour`. */
  readonly deviceColours?: ReadonlyMap<string, string>;
  /** Per activity by its name, the colour of its row where the setup states one, `RecipeActivity.colour`. */
  readonly activityColours?: ReadonlyMap<string, string>;
}

export interface Family<Choices extends CommonChoices = CommonChoices> {
  /**
   * Which of the two kinds of family this is: a compiled family builds the container the remote
   * is written with, where a document family, `DocumentFamily` in `document.ts`, builds documents.
   */
  readonly kind: 'compiled';
  /** For a refusal or a report: the models this family serves, as a person names them. */
  readonly name: string;
  readonly traits: FamilyTraits;
  /** Every choice of ours this family makes, at its default: what a recipe may set for it. */
  readonly choices: Choices;
  /**
   * Which command each hard key sends in a catalogue device's device mode, as Logitech's compiler binds them
   * for this family: per key, the commands it takes in order of preference, `deviceModeLayout`.
   */
  readonly deviceModeKeys: readonly HardKey[];
  /** The keys the activity keypad rule names, `ActivityKeyRules`, on this family's keypad. */
  readonly activityKeyRules: ActivityKeyRules;
  /**
   * The family's activity keys, where its remotes have them: the Harmony 600, 650 and 700's three. Absent on the Harmony One, which has none, so a composer asked to put an activity on one refuses.
   */
  readonly activityKeyEditor?: ActivityKeyEditor;
  /**
   * The keys a recipe chooses otherwise, `RecipeKey`, built for this family: which keys a
   * recipe may name, by Logitech's word for each, and how a device mode's own map is rebound. Absent where the family builds none yet, and then a
   * recipe stating a key is refused rather than built without it, since an ignored choice gives a file the remote
   * accepts and a key that does something else. The Harmony One has it, `families/harmony-one/recipekeys.ts`, the
   * Harmony 600, 650 and 700, `families/harmony-600-650-700/recipekeys.ts`, and the Harmony 300 and 350 for a device's
   * own map alone, `families/harmony-300-350/recipekeys.ts`.
   */
  readonly recipeKeys?: RecipeKeyBuilder;
  /**
   * **Whether the family's build from a recipe builds an activity's own sequences**, version 2's
   * `RecipeActivity.sequences`, each step a device's command by its name or a pause: on a screen entry that names one,
   * and on an activity's key that runs one. True on the Harmony One's family and the Harmony 600, 650 and 700's, whose
   * builds put a recipe's activities on through the shared composer, `composeSetupParts`, which resolves each step to the
   * list the command's own key runs and composes the sequence as a sequence written in place is composed,
   * `composeSequence`. Absent where the build does not, and then every route refuses a document stating one as not
   * built, `VERSION_TWO`, rather than building the activity without it. The question is the registry's,
   * `buildsSequences`, which the reader's table and the toolkit's check both ask.
   */
  readonly buildsSequences?: true;
  /**
   * **Whether the family's build from a recipe builds an activity's extra steps**, version 2's `RecipeActivity.start` and
   * `end`, each step a command of a device of the document or a pause: at the start in a list of their own, which
   * the start and picking the activity again call, and at the end in the leave list, where its start puts them,
   * `ActivityStart.steps`, which a family stating this states too. True on the Harmony One's and the Harmony 600, 650
   * and 700's, whose builds put a recipe's activities on through the shared composer, `composeSetupParts`, which
   * composes each step as a sequence's step is composed, `composeSequenceSends`. **Absent where the build does not yet**,
   * every other compiled family's, and then every route refuses a document stating one as not built, `VERSION_TWO`,
   * rather than building the activity without it. **A step running one of the activity's sequences** is built where the
   * family builds sequences too, `buildsSequences`, as a call of a copy of the sequence's list: Logitech's software
   * offers no such step, so no compile shows one and the call is ours, not measured on a unit. **A step tuning a
   * channel** is built where the family states its number sender too, `numberSender`. The question is the registry's,
   * `buildsActivitySteps`, which the reader's table asks.
   */
  readonly buildsActivitySteps?: true;
  /**
   * **How the family's build writes a number sender record**, base slot 16, the method a device's channel numbers are
   * sent through: a channel an activity tunes at its start or its end is its number handed to the device's record, or
   * its digits spelled out where it has a leading zero, `shared/channels.ts`, with the device's channel tuning, the
   * catalogue's and the document's over it, in the record. True of the Harmony One's and the Harmony 600, 650 and 700's
   * compiles alike but for the flags, which is what this states. **Absent where the build tunes no channel**, and then
   * every route refuses a document stating a channel step or a device's channel tuning as not built, `VERSION_TWO`. The
   * questions are the registry's, `buildsChannelSteps` and `buildsChannelTuning`, which the reader's table asks.
   */
  readonly numberSender?: NumberSenderShape;
  /**
   * **Whether the family's build from a recipe builds a device's favourite channels**, `Recipe.favourites`: true on the
   * Harmony 300 and 350's, whose build composes them onto each device's map, `composeNoScreenFavourites`. **Absent where
   * the build writes none**, and then it refuses a document stating any, `unwrittenFavourites`, and the toolkit's change
   * of them answers not built. The question is the registry's, `buildsFavourites`.
   */
  readonly buildsFavourites?: true;
  /**
   * **Whether the family's build from a recipe builds a device's own screen as a person states it**, version 2's
   * `RecipeDevice.screen`: the entries whole and in order, each a command of the device itself with the label drawn,
   * its name where none is given, laid on the device's pages in place of the catalogue's layout, while its keys keep
   * the layout's. True on the Harmony One's and the Harmony 600, 650 and 700's, whose builds compose a device through
   * the shared composer of a catalogue device, `CatalogueDeviceRequest.screen`, and draw its pages through their own
   * `composeDeviceScreen`. **An entry sending another device's command** is not built by either yet, so every route
   * refuses a document stating one as not built, `VERSION_TWO`. Absent where the build does not, and then every route
   * refuses a document stating a device's screen at all. The question is the registry's, `buildsDeviceScreens`.
   */
  readonly buildsDeviceScreens?: true;
  /**
   * **Whether the family's build from a recipe builds a subscreen**, version 2's `RecipeDevice.subscreens` and
   * `RecipeActivity.subscreens`: an entry of a device's or an activity's screen opening a subscreen of entries, with
   * an entry on that subscreen going back, as Logitech's favourites page is compiled. True on the Harmony One's and the
   * Harmony 600, 650, 665 and 700's, whose screens are entered plainly both ways, `reference/config-format/modes-and-keys.md`,
   * "Entering a mode". Absent
   * where the build does not, and then every route refuses a document stating a subscreen as not built, `VERSION_TWO`. The
   * question is the registry's, `buildsSubscreens`.
   */
  readonly buildsSubscreens?: true;
  /**
   * **Whether the family's build draws a subscreen in a colour of its own**, `RecipeSubscreen.colour` where a document
   * states one. True on the Harmony 600, 650 and 700's family, whose screens draw a flat background per look and a
   * subscreen stating none a shade of the screen above; and on the Harmony One's, whose subscreen fills the screen with
   * the colour and draws its pads on it, and stating none draws the background of the screen above. Absent elsewhere,
   * and then a document stating a subscreen's colour is refused as not built, `VERSION_TWO`. The question is the
   * registry's, `buildsSubscreenColours`.
   */
  readonly buildsSubscreenColours?: true;
  /**
   * **Whether the family's build from a recipe draws an activity's screen entry under a label of the person's own**,
   * version 2's `RecipeScreenCommand.label` on an activity's screen, in place of the label its device's own screen draws
   * the command under. True on the Harmony One's and the Harmony 600, 650 and 700's, whose builds lay an activity's
   * entries out through the shared activity composer and draw each row from the label it is given. Absent where the
   * build does not, and then every route refuses a document stating one as not built, `VERSION_TWO`. The question is the
   * registry's, `buildsActivityScreenLabels`.
   */
  readonly buildsActivityScreenLabels?: true;
  /**
   * **Whether the family's build from a recipe draws a screen entry showing an icon, or nothing, in place of its text**,
   * version 2's `RecipeScreenCommand.icon` and `blank`, on a device's screen and an activity's. True on the Harmony
   * One's, whose look draws the icon on the entry's pad and takes its text off, `withScreenEntryLooks`. Absent
   * where the build draws a text alone, the Harmony 600, 650 and 700's, and then every route refuses a document stating
   * one as not built, `VERSION_TWO`; a default the family cannot draw, a symbol key's symbol, is no statement, and its
   * build draws the text. The question is the registry's, `buildsScreenIcons`.
   */
  readonly buildsScreenIcons?: true;
  /**
   * **Whether the family's build from a recipe draws an activity's own icon**, `RecipeActivity.icon`, in place of the
   * icon of its type. True on the Harmony One's, which draws it on the activity's menu row and its start up screen where
   * it draws the type's, `activityIconOf`. Absent where the build draws no icon of an activity's, and then every route
   * refuses a document stating one, `VERSION_TWO`. The question is the registry's, `buildsActivityIcons`.
   */
  readonly buildsActivityIcons?: true;
  /**
   * **Whether the family's build from a recipe draws a colour circle behind a screen entry**, version 2's
   * `RecipeScreenCommand.circle`, with the ink of its text or icon chosen to read on the circle's colour.
   * True on the Harmony One's. Absent where the build draws none, the Harmony 600, 650 and 700's, and then every route
   * refuses a document stating one as not built, `VERSION_TWO`. The question is the registry's, `buildsScreenCircles`.
   */
  readonly buildsScreenCircles?: true;
  /**
   * **Whether the family's build from a recipe draws a button in a colour of its own**, version 2's
   * `RecipeActivity.colour` for an activity's row on the activity menu, `RecipeDevice.colour` for a device's row on the
   * device lists, and `RecipeScreenCommand.colour` for an entry's box on a screen or a subscreen. True on the Harmony
   * One's, whose rows and pads are boxes of ours a draw names each, so one draw is pointed at a box of its colour;
   * absent where the build does not, the Harmony 600, 650 and 700's, whose entries are labels on one background picture, and then every route
   * refuses a document stating one as not built, `VERSION_TWO`. The question is the registry's, `buildsButtonColours`.
   */
  readonly buildsButtonColours?: true;
  /**
   * **Whether the family's compiles keep an activity's extra steps where a takeover reads them**: the sends and the waits
   * its start runs of its own, through the lists it calls and not through a device's state, and the same of its leave
   * list, tag 2. True on the Harmony 600, 650 and 700's, read on a Harmony 650 compile by Logitech holding a pause and a
   * command at an activity's start and a command at its end; a Harmony 600 and a Harmony 700 configuration whose owners
   * gave activities steps are read the same way, their lists not held against a configuration without the steps. True on the
   * Harmony One's, read on a Harmony One compile by Logitech holding the same three steps. Absent where the reading is not
   * built for the family, and then a takeover says the steps of the family's activities are not read. A reader's
   * statement, apart from the build's, `ActivityStart.steps`.
   */
  readonly readsActivitySteps?: true;
  /**
   * **Which of a person's values of how one command is sent the family's build from a recipe builds**, version 2's
   * `RecipeSending`, each on the command it is stated on, wherever that command is sent. A family states the values
   * its build hands to the composer of a catalogue device's records, `CatalogueDeviceRequest.sending`, which takes a
   * press's count, a hold, a lead in, a held key's wait before it repeats and its pace per command, `CommandSending`; a
   * value it does not state, and every value on a family that states none, is refused as not built, `VERSION_TWO`,
   * rather than built at the catalogue's value. The wait and the pace are the lengths of a record's first block and of
   * its held block, which a family states only where its record player has been read stepping between the two at a
   * block's end. The question is the registry's, `buildsSending`, which the reader's table and the toolkit's check both
   * ask.
   */
  readonly buildsSending?: readonly RecipeSendingValue[];
  /**
   * **How far each value of `buildsSending` may go on this family's remotes**, `SendingRange`, by the value's name: what
   * a change of a document refuses a value outside of, saying the range, and what an application reads beforehand
   * through the registry's `sendingRange`. A family whose records the shared composer builds states that composer's
   * own, `RECORD_SENDING_RANGES`. Absent, or a value left out, is the reader's floor and no ceiling.
   */
  readonly sendingRanges?: SendingRanges;
  /**
   * **Whether the family's build from a recipe builds a command's code held as pulses**, version 2's
   * `RecipeLearnedCode`: a record of the code's carrier with its runs as its blocks, word for word, the toggled group
   * as the record's second group, built by the shared composer of a catalogue device's records,
   * `CatalogueDeviceRequest.learned`, over the catalogue's code of the same name or beside the catalogue's commands.
   * True on the Harmony One's, the Harmony 600, 650 and 700's and the Harmony 300 and 350's, whose builds compose
   * their devices through that composer. **The Harmony 300 and 350's with a limit**: their build stores only the
   * commands its keys bind, so a code held as pulses is built there for a command of a chosen catalogue device that a
   * key binds, and a device kept on its own codes, with no catalogue device chosen, is not built there yet, having no
   * device type for the digit copies their build makes. Absent where the build does not, and then every route refuses
   * a document stating one as not built, `VERSION_TWO`. How such a command is sent, `RecipeSending`, is not built on
   * it: the record is the code as stated. The question is the registry's, `buildsLearnedCodes`.
   */
  readonly buildsLearnedCodes?: true;
  /**
   * **Whether the family's build from a recipe switches a device as a person states its power**, version 2's
   * `RecipeDevice.power` but for `alwaysOn`: its type and its step lists, each over the catalogue's, `powerOver`, handed
   * to the shared composer of a catalogue device, `CatalogueDeviceRequest.stated`, which composes the power variable from
   * them as from the catalogue's, a device with no power among them. True on the Harmony One's and the Harmony 600, 650
   * and 700's, whose builds compose a recipe's devices through that composer, `composeSetupParts`; a device the donor
   * configuration already holds keeps the donor's power and is refused as not built. Absent where the build does not,
   * and then every route refuses a document stating one as not built, `VERSION_TWO`. The question is the registry's,
   * `buildsStatedPower`.
   */
  readonly buildsStatedPower?: true;
  /**
   * **Whether the family's build from a recipe keeps a device a document states always on**, version 2's
   * `RecipeDevice.power.alwaysOn`: the device's power starts at on and nothing switches it, so All Off and the starts of
   * the activities that do not use it leave it alone, and an activity's Help still asks whether it is on and sends its
   * power on again, as Logitech's compiles of a Harmony One and a Harmony 700 hold it, `withAlwaysOn` in
   * `shared/power.ts`. True on the Harmony One's and the Harmony 600, 650 and 700's, whose builds compose a recipe's
   * devices through the shared composer of a catalogue device; a device the donor configuration already holds keeps the
   * donor's power and is refused as not built. Absent where the build does not. The question is the registry's,
   * `buildsAlwaysOn`.
   */
  readonly buildsAlwaysOn?: true;
  /**
   * **Whether the family's build from a recipe moves a device between its inputs as a person states them**, version 2's
   * `RecipeDevice.inputs`, each member over the catalogue's, `inputsOver`, handed to the shared composer of a catalogue
   * device, `CatalogueDeviceRequest.stated`, whose input plan composes the input variable and the states it writes from
   * them as from the catalogue's, `inputPlan`. True on the Harmony One's and the Harmony 600, 650 and 700's, as
   * `buildsStatedPower`; a device the donor already holds is refused as not built. Absent where the build does not, and
   * then every route refuses a document stating them as not built. The question is the registry's, `buildsStatedInputs`.
   */
  readonly buildsStatedInputs?: true;
  /**
   * **Whether the family's build from a recipe sends a device's input every time an activity puts it on one**, version
   * 2's `RecipeDevice.alwaysSendInput`, `compose/alwayssend.ts`. True on the Harmony One's and the Harmony 600, 650 and
   * 700's, whose builds compose every state an input sets to be sent on every write, and on the Harmony 300 and 350's,
   * whose Watch TV sends an input of a code of its own on every start already and refuses one that sets states as not
   * built. Absent where the build does not, and then every route refuses a document stating it as not built. The
   * question is the registry's, `buildsAlwaysSentInput`.
   */
  readonly buildsAlwaysSentInput?: true;
  /**
   * **Whether the family's build from a recipe leaves out a command of a device's definition the document takes away**,
   * version 2's `RecipeCommand.removed`: its record and its page entry go, and every key that would have sent it is left
   * unbound, in device mode and in every activity whose key reached it through the device, rather than given the next
   * command its key table prefers; a key the document maps keeps what it maps. The family's maps answer a device's
   * default map the same way, `resolveMaps`. True on the Harmony One's and the Harmony 600, 650 and 700's, whose
   * builds compose a recipe's devices through the shared composer of a catalogue device,
   * `CatalogueDeviceRequest.removed`; a device the donor configuration already holds is refused as not built. Absent
   * where the build does not, and then every route refuses a document taking one away as not built, `VERSION_TWO`. The
   * question is the registry's, `buildsRemovedCommands`.
   */
  readonly buildsRemovedCommands?: true;
  /**
   * **Whether the family's build switches an activity's devices on in the order the document states**, version 2's
   * `RecipeActivity.powerOrder`: the start's writes of 1 to the devices' power, and then their inputs, in that order,
   * where without one they follow the order the activity lists its devices. Logitech's compiles of a Harmony One and a
   * Harmony 650 switch an activity's devices on in the stored power on order of its roles and write the inputs in the
   * order the devices are switched on, `reference/logitech/service.md`, "A compile does not always switch an activity's
   * devices on in the stored power on order", and `activityStartTargets`; what follows the start, the activity's own
   * device list and its Help, reads the order off the start. True on the Harmony One's and the Harmony 600, 650 and
   * 700's, whose builds compose a recipe's activities through the shared activity composer; an activity the donor
   * configuration already holds is refused. **The order devices are switched off in is not changed by it**: on these
   * remotes All Off is one list for the whole remote, and an activity's start switches the devices it does not use off
   * in that list's order, and no compile read shows a stored power off order changing either. Absent where the build
   * does not, and then every route refuses a document stating one as not built, `VERSION_TWO`. The question is the
   * registry's, `buildsPowerOrder`.
   */
  readonly buildsPowerOrder?: true;
  /**
   * **Whether the family's build switches an activity's devices in the order the document lists its devices**, rather
   * than in the order the activity lists them: the Harmony 300 and 350's, whose activity composer switches them in the
   * order of the metadata archive, `composeNoScreenActivity`, which a build from a document writes in the document's
   * device order. A takeover of such a model lists the devices an activity switches in the order it switched them,
   * `finishTakeover`, so a build switches them as the remote did. Absent where the activity's own order is the one
   * built.
   */
  readonly switchesInDeviceOrder?: true;
  /**
   * **The most devices the family's remotes take, where the family states the remote's own limit**: the Harmony One's
   * 16, read in its firmware, in place of the 15 Logitech's software allowed. `capabilitiesOf` answers it as the model's
   * `maxDevices`, so the toolkit's changes and check refuse past it, and `composeSetup` composes up to it. Absent where
   * the family states none, and then the model table's figure, Logitech's, is the limit.
   */
  readonly devicesAtMost?: number;
  /**
   * **Which of a device's delays and repeat counts the family's build writes where a person states them**, version 2's
   * `RecipeDevice.timing`, by the catalogue's member name, each with how far it may go, `TimingRange`. A member stated
   * stands over the catalogue's wherever the shared composer of a catalogue device reads the catalogue's, through
   * `CatalogueDeviceRequest.stated`, so it lands in the place the catalogue's would: the power on delay, the delay
   * between devices, the delay between commands, the input delay and the repeat count each where the family keeps
   * one. A member the family keeps no place for is absent, and every route refuses a document stating it as not built,
   * member by member, `VERSION_TWO`; absent whole where the build writes none. The question is the registry's,
   * `timingBuilt`.
   */
  readonly buildsTiming?: TimingBuilt;
  /**
   * The family's maps, `maps.ts`: the model's places, the commands it carries for a device, and the
   * default maps of a device and of an activity, which `resolveMaps` puts the document's choices over for the build and
   * the questions alike. The same interface as a document family's, so a key is asked the same way of every model.
   * Stated by the Harmony One's family and the Harmony 600, 650 and 700's; absent where the family states none yet.
   */
  readonly maps?: FamilyMaps;
  /**
   * The remote's own settings a document may state, `settings.ts`: the rows the build writes with their kind and
   * default, the ones not built yet, and the build's judgement of a value. Stated by the Harmony One's family and the
   * Harmony 600, 650 and 700's; absent where the build reads no setting from a document, the Harmony 300 and 350's and
   * the Harmony 880 and 885's.
   */
  readonly settings?: FamilySettings;
  /**
   * **The settings a configuration of the family holds**, by the names `settings` gives its rows, each where the
   * configuration was read for it and left out where it was not: what a takeover states in a document where a value
   * differs from the row's default, `beginTakeover`. Stated by the Harmony One's family; absent where nothing reads a
   * family's settings back off a configuration, which a takeover then states none of.
   */
  readSettings?(c: Container): Readonly<Record<string, boolean | number>>;
  /**
   * **The languages a document of this family may state for the remote's own words**, English first: the codes of
   * the language files the family holds, asked when the answer is wanted, so a file entered is listed. The family's
   * entry points that build or judge a document draw those words in its language, `inTheDocumentsLanguage`. Stated by
   * the Harmony One's family and the Harmony 600, 650 and 700's; absent where the family draws no words of its own in
   * any language but English.
   */
  readonly languages?: () => readonly string[];
  /**
   * What `buildStateTables` builds this family's base slots 0, 13 and 14 from, and `describeStateTables` reads
   * them by: the Harmony 600, 650 and 700's, and the Harmony One's, whose tables differ in four values.
   */
  readonly stateTables: StateTableFacts;
  /**
   * The family's own wiring, the event map, the leading list, the timers, base slot 9's fixed entries and the
   * lists they reach: a configuration's checked against what the family's builder makes from the description
   * read off it, byte for byte, refused at the first difference. The Harmony 600, 650 and 700's is
   * `families/harmony-600-650-700/wiring.ts`; the Harmony One's `families/harmony-one/wiring.ts`.
   */
  readonly wiring: { check(c: Container): WiringChecked };
  /**
   * How the family's font sets become our letters: the Harmony 600, 650 and 700's nine faces, measured on the
   * 650 alone, `families/harmony-600-650-700/fonts.ts`; the Harmony One's five, `families/harmony-one/fonts.ts`.
   */
  readonly fonts: FamilyFonts;
  /**
   * How the family's commands are sent: the Harmony 600, 650 and 700's delay prelude,
   * `families/harmony-600-650-700/sends.ts`, and the Harmony One's send and quantity alone, `families/harmony-one/sends.ts`.
   */
  readonly sends: SendShape;
  /**
   * The shape of an activity's start: the Harmony 600, 650 and 700's, `families/harmony-600-650-700/start.ts`, and the
   * Harmony One's, `families/harmony-one/start.ts`.
   */
  readonly activityStart: ActivityStart;
  /**
   * What composing an activity changes in the family's own wiring, asked before anything is built with the key
   * the activity goes on: undefined where nothing changes, or what rebuilds the finished configuration's
   * wiring. On the Harmony 600, 650 and 700 the first activity, or one put on an empty key, changes scan 4's
   * front list and the empty keys' own. Absent on the Harmony One, whose wiring an activity leaves.
   */
  activityRewiring?(c: Container, activityKey: string | undefined): ((bytes: Uint8Array) => Uint8Array) | undefined;
  /**
   * The copies of a device's inline power on delay that a key reaches besides the `0x7C` in its `Power` variable's
   * switch on list, each as a list and an instruction's place in it, which `setPowerOnDelay` changes along with
   * that one. The Harmony 300 and 350's Watch TV keeps its own copy for a device with one power code,
   * `families/harmony-300-350/delay.ts`. Absent where the switch on list is the only copy: the
   * Harmony One's activities reach a device's delay through its variable, and the Harmony 600, 650 and 700 keep the
   * delay as a stored setting, `setPowerOnDelayVariable`.
   */
  powerOnDelayCopies?(c: Container, group: number): readonly { readonly list: number; readonly at: number }[];
  /**
   * **Whether a device mode's power keys can be pointed at the long press version the configuration holds**,
   * `pointPowerKeysAtLongPress`: stated where the family's configurations were read for it, a device's power commands
   * found on its device mode's screen, each screen key running a send list of the family's own shape,
   * `SendShape.sendLists`, which the edit changes in place. True on the Harmony One's family and the Harmony 600, 650
   * and 700's, whose compiles by Logitech were read for it. Absent elsewhere, and then the edit refuses: the Harmony
   * 300 and 350 have no device mode screen, their power key running the device's power switch, and the Harmony 880
   * and 885's one compile with a long press version holds no ordinary press of its code, so nothing there was read.
   */
  readonly longPressPowerKeys?: true;
  /** The commands a mode's pages show, page by page in this family's item order, with each one's drawn label. */
  screenItems(c: Container, mode: number): DeviceScreenItem[];
  /** Whether an item is drawn the way this family draws a command called `name`. */
  drawsName(c: Container, item: DeviceScreenItem, name: string): boolean;
  /**
   * **The items of each activity's working screen**, the screen it shows while it runs, by the activity's value, page by
   * page in this family's item order, each with its drawn label and the list it runs: what a person put on an activity's
   * screen, read back. An activity whose working screen is not found is left out. The Harmony 600, 650 and 700's reads
   * the record keyed by the activity, `fourSlotActivityScreenItems`; the Harmony One's the walk from device mode's
   * Activities key and the pads by their areas, `oneActivityScreenItems`. **Absent on a family whose remotes show an
   * activity no screen**, the Harmony 300 and 350's; the Harmony 880 and 885's refuses, not read yet.
   */
  activityScreenItems?(c: Container): ReadonlyMap<number, readonly DeviceScreenItem[]>;
  /**
   * **The favourite channels each activity shows**, by the activity's value: the page of them its working screen opens,
   * as Logitech's compiles build it, with the word the working screen draws on what opens it, "Favorites" below a
   * Harmony One's screen and "Favorite Channels" in a Harmony 650's first corner, and the page's entries, page by page in
   * this family's item order, each with its drawn label and the list it runs. An activity showing none is left out. Read
   * by the takeover, which makes such a page a subscreen of the person's own, since a document for these remotes states
   * no favourites, `finishTakeover`. The Harmony One's reads the left key below the working screen, `oneActivityFavourites`;
   * the Harmony 600, 650 and 700's the corner entering a page whose own first corner comes back,
   * `fourSlotActivityFavourites`. **Absent on a family that reads none**: the Harmony 300 and 350 hold favourites on keys
   * of a device's own map, `deviceFavourites`, and the Harmony 880 and 885's are not read.
   */
  activityFavourites?(c: Container): ReadonlyMap<number, { readonly label: string; readonly items: readonly DeviceScreenItem[] }>;
  /**
   * **The activities a family reads itself, where its configurations keep no record of one**, which the inventory's
   * reader, `activities`, finds none of: the Harmony 300 and 350's Watch TV, one list bound to the key's press,
   * `readWatchTv`. Empty where the configuration binds no such activity. **Absent on a family whose activities are
   * records**, which the inventory reads.
   */
  ownActivities?(c: Container): readonly OwnActivity[];
  /**
   * **The device key a device of the configuration is on**, by the device's infrared group, on a family whose remotes
   * have a key per device and no screen, the Harmony 300 and 350's: the key's place and press as a document states
   * them, `RecipeDevice.key`, read off the group, which is the key's place for a short press and four on for a long
   * one, `devicePlaces`. **Absent on a family whose remotes reach a device through a screen**, where no document states
   * a device key.
   */
  deviceKeyOf?(group: number): { readonly place: number; readonly press: 'short' | 'long' };
  /**
   * **What each key of a device's own map runs when pressed**, by the device's infrared group, on a family whose device
   * mode is a key map of its own with no mode record, the Harmony 300 and 350's: each key's scan code and the action
   * list its press calls, in the map's order. A device key selects that map, so it is device mode, and the only map
   * such a device has, `reference/how-a-harmony-works.md`. Undefined where the group is on no device key or its key
   * selects no map. **Absent on a family whose device mode is a mode record**, which the inventory's readers find,
   * `deviceModeMaps`. A key's `command` is the command the family's build lays on that key of this device where it is
   * not the one `deviceModeKeys` gives every device there: the Input key of the device on the TV key, whose input
   * command every other map borrows, and a key only one printing of the family has, the European Harmony 300's Teletext.
   * A key is `routed` where the family's build fills it from the map of a device it chooses by the devices' types, the
   * volume keys, so that it lays no command of this device there by name.
   */
  deviceOwnKeys?(c: Container, group: number): readonly {
    readonly scan: number;
    readonly list: number;
    readonly command?: string;
    readonly routed?: true;
  }[] | undefined;
  /**
   * **The favourite channels a device's own map holds**, by the device's infrared group, on a family whose favourites
   * are bindings of keys in a device's map, the Harmony 300 and 350's: each favourite key bound to a channel, in the
   * order of the family's favourite keys, with its place in that order, counted from 0, the channel as text and the
   * action lists it runs, one per digit, so a reader turns them into the codes it sends. A key of these that runs anything else is a key, `deviceOwnKeys`. Undefined
   * where the group's key selects no map or the family has not read which key each favourite goes on for the
   * configuration's printing. **Absent on a family that reads none**.
   */
  deviceFavourites?(c: Container, group: number): readonly {
    readonly place: number;
    readonly scan: number;
    readonly channel: string;
    readonly lists: readonly number[];
  }[] | undefined;
  /**
   * **The ten digit lists a device's favourite channels are sent through**, from 0 to 9, by the device's infrared group,
   * on a family whose favourites `deviceFavourites` reads: the number sender's table the favourites go through, which
   * holds every digit whichever the channels hold, so a reader turns each into the code that digit sends. Undefined
   * where the device holds no favourite read. **Absent on a family that reads none**.
   */
  deviceDigits?(c: Container, group: number): readonly number[] | undefined;
  /**
   * **The keys the family's build may bind by itself in the own map of a device with `commands`**, by scan, on the
   * printing of `skin`, beside `deviceOwnKeys` on the family that states it: a key of these a configuration's map leaves
   * unbound does nothing on the remote and a build may bind it, so a takeover of a model whose keys cannot be asked for
   * states it as doing nothing. A key the build fills from another device, or by a device's type, is among them
   * whatever the commands, since which it is depends on the whole document. The keys every device's map binds, its
   * power key, are not.
   */
  deviceModeScans?(skin: number, commands: readonly string[]): readonly number[];
  /** A device's own screen: its page or pages, `composeDeviceScreen`. */
  composeDeviceScreen(c: Container, label: string, rows: readonly ComposeScreenRow[], options: WithChoices<ComposeScreenOptions, Choices>): ComposedScreen;
  /**
   * The activity menu's mode, or undefined where the configuration has none this family can find. How a
   * family finds it differs: by structure on the four slot screens, by its rows on the touch
   * screens.
   */
  activityMenu(c: Container): number | undefined;
  /**
   * The menu marker as a writer other than a menu row names it, or undefined where the family has none
   * measured, which `menuMarkerOf` holds to the rows' answer: on the four slot screens the list the press of
   * More Activities runs from base slot 9 entry 1 writes it 0 first.
   */
  menuMarkerWriter(c: Container): number | undefined;
  /** A row on the activity menu, once the shared prelude has found the menu and its marker. */
  composeActivityRow(
    c: Container, label: string, set: number, menu: number, marker: Instruction, options: WithChoices<ComposeActivityRowOptions, Choices>,
  ): ComposedActivityRow;
  /**
   * The device list an activity's Devices key opens, given after the activity has its row: one of the activity's
   * own on both families, every device with those its start switches on first, `startSwitchedOn`; the Harmony 600,
   * 650 and 700's `composeActivityDeviceList`, and the Harmony One's `withOneActivityDeviceList`. Returns the configuration's bytes.
   */
  activityDeviceList(c: Container, activity: number): Uint8Array;
  /** An activity's working screen, `composeActivityScreen`. */
  composeActivityScreen(
    c: Container, activity: number, label: string, rows: readonly ComposeScreenRow[], options: WithChoices<ComposeActivityScreenOptions, Choices>,
  ): ComposedActivityScreen;
  /**
   * The family's look over a setup composed onto a Logitech compile, `composeSetup`, where it has one: the donor
   * lettered in ours before anything is composed, and the rest over the composed file. Absent, the composed
   * file keeps the donor's look. The Harmony One has one.
   */
  readonly composedLook?: {
    /**
     * The donor in our letters, its font table spelling printable ASCII and `letters`, the letters beyond ASCII of the
     * texts the setup's screens draw, `drawnLetters`; none where not given.
     */
    letterDonor(c: Container, choices: Choices, letters?: readonly string[]): { readonly bytes: Uint8Array; readonly faces: readonly SetFace[] };
    /**
     * The faces of a donor of ours, an empty configuration of the family's, which is in our letters already and is
     * not lettered again; undefined for a Logitech compile. Refuses a donor of ours that is blended, since the look's
     * blending runs once, over the composed file. The Harmony One has one. Absent, every donor is lettered.
     */
    donorOfOurs?(c: Container, choices: Choices): readonly SetFace[] | undefined;
    /**
     * The look over the composed file, with the copies of each set its blending made, `withBlendedLetters`, so
     * that a reader of the result can point a blended select back at the set it was blended from,
     * `unblendedSelects`; empty where the look blends nothing.
     */
    look(
      c: Container,
      faces: readonly SetFace[],
      choices: Choices,
      deviceType: (name: string | undefined) => number | undefined,
      entries?: ScreenEntriesStated,
    ): { readonly container: Container; readonly blended: readonly BlendedSet[] };
  };
  /**
   * The parts the family's builders make from a description over a setup composed onto a Logitech compile,
   * `composeSetup`, where it has builders for parts the donor carries: run after the composers and before the
   * look, each part described off the configuration composed so far, built, and put in place of the donor's,
   * so its bytes come out of the builder rather than out of the donor. Refuses with the builder's refusal where
   * a builder refuses the configuration, never falling back to the donor's part; returns the configuration and
   * the names of the parts built, in the order built. The Harmony One's is `families/harmony-one/builders.ts`. Absent,
   * every part no composer writes stays the donor's.
   *
   * `composed` is the devices the composers added, in the order composed: a part that asks about every device, the
   * Harmony One's power off help, has to be told which devices are new and what the catalogue states of them, which
   * the configuration does not say.
   *
   * `choices` is the family's: what a configuration of ours holds that Logitech's
   * do not, the Harmony One's welcome tour and Remote Assistant left out unless chosen, is the builders' to make.
   */
  composedBuilders?(
    c: Container, composed: readonly ComposedDeviceNote[], choices: Choices, options?: ComposedBuildersOptions,
  ): { readonly container: Container; readonly built: readonly string[] };
  /**
   * The skins `composeSetup` has been run on for this family, where it composes a setup onto a donor at all; a
   * skin outside it is refused. Absent, the family's setups are not composed that way. The Harmony One's is skin
   * 54, which a Harmony One reports.
   */
  readonly composedSkins?: ReadonlySet<number>;
  /**
   * **The configuration a recipe describes, built from nothing**: no compile of Logitech's
   * goes in, so what comes out is ours byte for byte and the same recipe, sources and stamp give the same bytes. Called
   * by `buildFromRecipe` in `families/fromrecipe.ts`, which chooses the family by the recipe's model; the family reads
   * its own part of the recipe and its choices, and refuses what it does not build. Absent where the family builds
   * nothing from a recipe yet, the Harmony 880 and 885's.
   */
  readonly fromRecipe?: (recipe: Recipe, skin: number, sources: RecipeSources) => Uint8Array;
  /**
   * **The firmware builds, by skin, on which our record may be written**: each a build in which no read of base
   * slot 0 was found. `buildFromRecipe` writes the record for a skin listed here and refuses a skin that is not, as not
   * built, since a model none of whose builds is read gets no record rather than an unchecked one.
   *
   * **The skin says the model and not the build.** A build of ours cannot know which firmware build the remote it is
   * written to runs: that is known only on the cable. So the list's other half is the write paths', which refuse every
   * build they do not list. A regional twin's skin is listed with its model's builds, since a configuration stating it
   * runs on that model's remote. Absent where the family's configurations carry no record.
   *
   * @privateRemarks
   * Each build's section seeker and every read of the configuration's header were read in its image,
   * `reference/config-format/header-records.md`, and the lists are held to the images by
   * `tests/firmware/test_base_slot_0_unread.py`; `packages/remote/test/write/record-builds.test.ts` holds the
   * configuration write's lists inside these, and the file write's copy, `FILE_RECORD_READ_ON` in the usb package,
   * equal to the Harmony 300 and 350's.
   */
  readonly recordReadOn?: Readonly<Record<number, readonly string[]>>;
  /**
   * **Why the build from `recipe` refuses a name it draws**, in the builder's own sentence, or undefined where it draws
   * it: a device's on its row or label, an activity's on its start up screen. **A letter and never a width**: a name
   * too wide for its place is cut short with `..` by the build, which reports the cut, so a judgement
   * refuses only what cutting cannot settle, a letter no font spells. Asked by the toolkit's `check`, so a
   * document a build refuses for a name is listed before the build, `name-not-drawable`; answered by the family's own
   * judgement on the configuration a build of `recipe` starts from, never by a copy of its rule. `catalogue` is the
   * devices' definitions the build composes from, as `buildRefusals` takes it, since which commands a device's page
   * shows decides the letters that configuration spells, `drawnLetters`. **Optional**: a family whose build refuses no
   * name, or whose judgement is not stated yet, leaves it out, and `check` says nothing.
   */
  readonly nameRefusal?: (
    recipe: Recipe,
    skin: number,
    owner: 'device' | 'activity',
    name: string,
    catalogue?: CatalogueSource,
  ) => string | undefined;
  /**
   * **What the build from `recipe` refuses that only the person can settle**, each in the words the build refuses it
   * with, `BuildRefusal`: asked by the toolkit's `check`, so a document a build refuses is listed before the build, and
   * answered by the rule functions the family's own build refuses by, never by a copy of them. `recipe` is the one the
   * build reads, the activities that take no part taken out, `skin` the model's, and `catalogue` the devices'
   * definitions it builds from,
   * the recipe's own over an archive given, undefined where neither is: a rule that needs a device's commands then
   * says nothing of it, since the build refuses on the missing source first. Beside the refusals, a note stops nothing,
   * `BuildRefusal.severity`: a rule that could not be judged, or something the build leaves out that the person may not
   * mean to. **Optional**: a family whose build refuses nothing of the kind leaves it out.
   */
  readonly buildRefusals?: (
    recipe: Recipe,
    skin: number,
    catalogue: CatalogueSource | undefined,
  ) => readonly BuildRefusal[];
  /**
   * A recipe's choices over the family's defaults, with the members its remote settings set, checked: what
   * `composeSetup` composes with, so a recipe's look and its settings reach every builder the setup runs. Taken from
   * the whole recipe since a family's builders may read a setting among their choices, as the Harmony One's read its
   * screen light. Refuses a choice the family does not make. Absent where the family's setups are not composed by
   * `composeSetup`.
   */
  readonly readChoices?: (recipe: Recipe) => Choices;
  /**
   * **Why the family refuses a document's choices**, in the words its build refuses them with, or undefined where it
   * takes them: answered by the reader its build reads the choices by, never by a copy of its rule, so the toolkit's
   * `check` lists exactly what the build refuses. A choice the family does not make is refused, and so is a member its
   * remote settings set, which a document states in `settings` and never among its choices. **Optional**: a family
   * that makes no choice leaves it out.
   */
  readonly choicesRefusal?: (recipe: Recipe) => string | undefined;
}

/** What a build from a recipe takes besides the recipe, `Family.fromRecipe`. */
export interface RecipeSources {
  /** When it is built, `YYYY-MM-DDTHH:MM:SS`: every stamp and clock record the configuration holds is taken from it. */
  readonly builtAt: string;
  /** Where the codes of a device the recipe names by its catalogue entry come from; absent, a recipe naming one is refused. */
  readonly archive?: CatalogueSource;
  /**
   * False leaves every activity's Help out and Off's Help with it, `BuildSources.activityHelp`; on the Harmony One
   * false leaves every activity's own help out, and a family that builds none never reads it.
   */
  readonly activityHelp?: boolean;
  /** False leaves the remote's own delay fixing out, `BuildSources.delayFixing`; a family that builds none never reads it. */
  readonly delayFixing?: boolean;
  /** False leaves All Off's offer and Help's counters out, `BuildSources.fixOffer`; a family that builds none never reads it. */
  readonly fixOffer?: boolean;
}

/** What `composedBuilders` is told of the donor beyond the configuration itself. */
export interface ComposedBuildersOptions {
  /**
   * Whether the donor is one of ours, `composedLook.donorOfOurs`: its pictures are ours
   * already, so no step turning Logitech's into ours runs.
   */
  readonly donorOfOurs?: boolean;
  /**
   * Every activity's own help asked for, `AssembleOptions.activityHelp` true: the setup's activities as their help is
   * built from them, and the document's name for each device by the label the configuration gives it. Absent, a family
   * whose builders build an activity's help builds none. The Harmony One's builders read it.
   */
  readonly activityHelp?: ComposedActivityHelp;
}

/** The activities whose help a builder on the composed path builds, `ComposedBuildersOptions.activityHelp`. */
export interface ComposedActivityHelp {
  /** In the setup's order. */
  readonly activities: readonly ComposedActivityNote[];
  /** The document's name for each device, by its label in the configuration, the stem of its variables' names. */
  readonly names: ReadonlyMap<string, string>;
}

/** An activity as a builder of its help is told of it: what the configuration does not say. */
export interface ComposedActivityNote {
  /** The activity's value, the case its working screen's value map holds. */
  readonly value: number;
  /** The setup's name for it, which titles its screens. */
  readonly name: string;
  /** Each device of the activity by the setup's name, with the input the setup sets it to, if any. */
  readonly devices: readonly { readonly device: string; readonly input?: string | undefined }[];
}

/**
 * A device the composers added to a donor, as a builder on the composed path is told of it, `composedBuilders`:
 * what the setup and the catalogue say of it that the configuration does not.
 */
export interface ComposedDeviceNote {
  /** The setup's name for it, which a screen asking about it draws. */
  readonly name: string;
  /** Its label in the configuration, the stem of its state variables' names, `deviceVariables`. */
  readonly label: string;
  /** The power type the catalogue states, where it states one: a toggle sends the same steps on and off. */
  readonly power?: 'discrete' | 'toggle';
  /**
   * **The device is always on**, `RecipeDevice.power.alwaysOn`: its power variable starts at 1 and still holds its
   * transitions, so the builders ask about it as about any device, and the family takes them out after its builders,
   * `withAlwaysOn` in `shared/power.ts`.
   */
  readonly alwaysOn?: true;
}
