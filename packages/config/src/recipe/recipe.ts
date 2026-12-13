/**
 * The recipe: everything a configuration of ours depends on, as data. The
 * setup files in `packages/remote/setups/` are recipes, and `docs/recipe.md` is the format's
 * preliminary definition, field by field against FreeHarmony's data model.
 *
 * **What it holds**: the model it is for, the devices by their catalogue entries, the activities with
 * each device's input and roles and the working screen's items, the choices of the model's family over
 * that family's defaults, and favourite channels, which the Harmony 300 and 350's build writes and every other
 * family's refuses. **What it never holds is what the model can do**: how many devices it
 * takes, its screen, which family builds for it. Those come from the model's definition,
 * `packages/base/src/models.ts`, documented in `reference/remotes/`, so a recipe states a wish and the
 * model's definition says whether it can be granted.
 *
 * The model is named the way FreeHarmony names one, `RemoteModel`: Logitech's name, "Harmony 650", and
 * the skin where it is known. The skin is what tells a region's twin apart, the 650 from the 650 EMEA,
 * so a name two skins share is refused without one.
 *
 * This module reads a recipe and checks its shape; whether the devices are in the catalogue, the inputs
 * named the way the catalogue names them and the choices ones the family makes is for the steps that use
 * them, which already refuse each.
 *
 * **Version 2** is one document shape for every model: what a Harmony Touch's own block held a person's
 * choice of becomes ordinary fields that every model shares, a device's timing, power, channel tuning, screen and
 * commands, an activity's opening screen, favourites, power order, extra steps and sequences, the remote's settings,
 * and a third press. Version 2 only adds fields, so a version 1 document reads as it did, but for a sequence: a
 * sequence is one of an activity's own, its steps naming commands, which is of version 2, so a document of version 1
 * states none. The fields of version 2 are refused in a document of version 1, which is exactly what the reader of
 * version 1 did with them. **A build reads a
 * field of version 2 only where the table below says so**, and a build must not leave one out without a word, since a timing dropped would give a
 * configuration the remote accepts and that sends at the catalogue's pace: `unbuiltFields` lists every one a document
 * states, and every build from a recipe refuses on the first, `refuseUnbuiltFields`.
 *
 * **Which build reads which field is one table**, `VERSION_TWO`: each part of a field says which kinds of family read
 * it, so the reader, the guard of every build and the toolkit's check all answer from it. The Harmony Touch's build
 * reads most of them, its documents being made from them; the compiled families' builds read few yet: the remote's
 * settings and an activity's own sequences, which the Harmony One's and the Harmony 600, 650 and 700's read, the values
 * of how a command is sent each family states it builds, and the two every build reads.
 *
 * **A document with a Harmony Touch's own block, `touch`, the earlier form, is refused**, naming the converter that
 * writes it in this shape, `harmonyTouch.describeTouchDocument` on the codec's `./build`. That form is read only by the
 * Touch family's reader of it, for the converter and for the tests that rebuild what was sent to a remote from it.
 */
import { BENCH_MODELS, benchModel, SKINS_WITHOUT_A_MODEL_RECORD, type Model } from '@freeharmony-sdk/base/models';
import type {
  DeviceChannelTuning,
  DeviceInput,
  DeviceInputs,
  DevicePower,
  DeviceState,
  DeviceStateValue,
  DeviceTiming,
  DriveStep,
} from '../catalogue/driving.ts';
import { ACTIVITY_ROLE_NAMES, type ActivityRoleName } from '../compose/activityroles.ts';
import { isActivityType, noSuchActivityType } from './activitytypes.ts';
import type { Pulse } from '../infrared/irframe.ts';
import { notBuilt } from '../support/contract.ts';
import { colourChannels } from '../support/colour.ts';
import type { DocumentFamily } from '../families/document.ts';
import type { Family } from '../families/family.ts';
import {
  buildsActivityIcons,
  buildsActivityKeys,
  buildsActivityScreenLabels,
  buildsAlwaysOn,
  buildsAlwaysSentInput,
  buildsActivitySteps,
  buildsChannelSteps,
  buildsChannelTuning,
  buildsDeviceScreens,
  buildsFavourites,
  buildsLearnedCodes,
  buildsPowerOrder,
  buildsRemovedCommands,
  buildsScreenCircles,
  buildsButtonColours,
  buildsScreenIcons,
  buildsSubscreens,
  buildsSubscreenColours,
  buildsSending,
  buildsSequences,
  buildsStatedInputs,
  buildsStatedStates,
  buildsStatedPower,
  chooseByModel,
  nameOfSkin,
  NoFamilyError,
  skinsOfTheRegistry,
  timingBuilt,
  type AnyFamily,
  type ModelChoice,
} from '../families/registry.ts';

// Logitech's name for a model record, which the registry holds since it chooses by model; exported here as well, for
// the callers that take it from the recipe.
export { modelName } from '../families/registry.ts';

/** A recipe that cannot be read, or names a model nothing here can build for. */
export class RecipeError extends Error {}

/**
 * **A question answered off a build, on a document the build refuses**: what every key does on a Harmony 300 or 350,
 * which is read off a build of the document, asked of one the build stops on, with the build's own sentence. A recipe
 * error like any other to an application, and a class of its own so that a caller which asks the keys only to compare
 * them, a takeover still assembling its document, tells "nothing to answer from yet" apart from a document it cannot
 * read, and goes on as it does for a model whose keys are not built.
 */
export class BuildStopsAnswer extends RecipeError {}

/**
 * **A model named by a name and a skin that are two different models**: "Harmony One" with skin 59, which is the Harmony
 * One EMEA. A refusal of its own, so that an application tells "these two do not go together" from a model that is not
 * built yet, `NotBuiltError`, and from a name that is no Harmony at all, a plain `RecipeError`. Its sentence names both
 * models and the skin the name goes with, so a person can see which half to correct.
 *
 * @privateRemarks
 * A `RecipeError`, since a document whose model is such a pair names no remote, which is what that class refuses: a
 * caller that already catches a `RecipeError` from `recipe.create` meets this one the same way.
 */
export class ModelMismatchError extends RecipeError {

  /** The name the model was given, "Harmony One". */
  readonly named: string;
  /** The skin it was given, 59. */
  readonly skin: number;
  /** The model that skin is, by Logitech's name, "Harmony One EMEA". */
  readonly skinIs: string;
  /** The skins the name goes with, `[54]`: the skin to give beside the name, or none at all. */
  readonly namedSkins: readonly number[];

  constructor(
    named: string,
    skin: number,
    skinIs: string,
    namedSkins: readonly number[],
  ) {

    const own = namedSkins.length === 1 ? `which is skin ${namedSkins[0]}` : `whose skins are ${namedSkins.join(' and ')}`;

    super(`skin ${skin} is the ${skinIs}, not the ${named}, ${own}: a name and a skin have to name the same model`);
    this.name = 'ModelMismatchError';
    this.named = named;
    this.skin = skin;
    this.skinIs = skinIs;
    this.namedSkins = namedSkins;

  }

}

/**
 * The name of the model a skin names, wherever the libraries hold one: the registry's, which is the name `chooseByModel`
 * accepts beside the skin; a bench model's, for the Harmony Elite and the Hub that no family serves; and Logitech's
 * own product name for a skin the model table holds no record of, "Harmony 300" for 78, the Harmony 300's US printing.
 * Undefined for a skin none of them names.
 */
function nameOfAnySkin(skin: number): string | undefined {

  const registry = nameOfSkin(skin);
  if (registry !== undefined) return registry;

  const bench = benchModel(skin);
  if (bench !== undefined) return bench.name;

  const product = SKINS_WITHOUT_A_MODEL_RECORD[skin];

  return product === undefined ? undefined : `Harmony ${product}`;

}

/**
 * **The skins a name goes with**: every skin whose model `nameOfAnySkin` gives that name, in number order. "Harmony One"
 * is skin 54 alone, its European printing being the "Harmony One EMEA"; an unknown name goes with none.
 */
function skinsOfName(name: string): readonly number[] {

  const benchSkins = BENCH_MODELS.flatMap((one) => one.skins);
  const recordless = Object.keys(SKINS_WITHOUT_A_MODEL_RECORD).map(Number);
  const known = new Set([...skinsOfTheRegistry(), ...benchSkins, ...recordless]);

  return [...known]
    .filter((skin) => nameOfAnySkin(skin) === name)
    .sort((a, b) => a - b);

}

/**
 * **Whether a model's name and skin are two different models**, and if so the refusal that says which: a
 * `ModelMismatchError` for a skin that names a model and a name that names another. Undefined where they agree, where
 * no skin is given, and where either half names no model at all, which is refused elsewhere as naming no remote.
 *
 * The one place the pair is judged, so `recipe.create` and every change of the toolkit, `recipeTarget` and
 * `capabilitiesOf` give the same answer for it.
 */
export function modelsDisagree(model: RecipeModel): ModelMismatchError | undefined {

  const { name, skin } = model;
  if (skin === undefined) return undefined;

  const skinIs = nameOfAnySkin(skin);
  if (skinIs === undefined || skinIs === name) return undefined;

  const namedSkins = skinsOfName(name);
  if (namedSkins.length === 0) return undefined;

  return new ModelMismatchError(
    name,
    skin,
    skinIs,
    namedSkins,
  );

}

/**
 * The converter of a Harmony Touch's document of the earlier form, with its own block, into the shape every model
 * shares, as an application finds it: what a refusal of that form names.
 */
export const TOUCH_CONVERTER = 'harmonyTouch.describeTouchDocument on @freeharmony-sdk/config/build';

/**
 * The version of the recipe's format this reads and writes, `Recipe.version`. Version 2 adds the fields of one shape
 * for every model, and changes the meaning of none, so a document of version 1 reads as before, but for a sequence
 * written out on its screen, which is read in no version: a sequence is one of the activity's own, of version 2.
 */
export const RECIPE_VERSION = 2;

/**
 * How a key is pressed, wherever a key's choice or a key's place names one: `held` is the long press, a second
 * command chosen by how long the key is down, which is a property of the key, and not repeating while held, which is
 * the command's, `reference/how-a-harmony-works.md`; `double` is two presses in quick succession, which a Harmony
 * Touch's gestures take. `double` is of version 2. Which presses a model has is its family's to say.
 */
export type RecipePress = 'short' | 'held' | 'double';

/**
 * The model a recipe is for: Logitech's name and the skin where known.
 *
 * @privateRemarks
 * FreeHarmony's `RemoteModel`.
 */
export interface RecipeModel {
  readonly name: string;
  readonly skin?: number;
}

/**
 * One device: what the remote calls it, its catalogue entry as `<manufacturer>/<file>`, and MyHarmony's
 * "I want to keep this device on when switching Activities", absent meaning off.
 */
export interface RecipeDevice {
  /**
   * The device's id in this document, which the toolkit gives it and addresses it by, `recipe/toolkit.ts`: kept
   * through every rename, so an application's selection and undo never hold a name. Absent in a recipe written by
   * hand, which the toolkit's `open` gives one. The number it carries is the device's number, `deviceNumbers`, which
   * the Harmony 600, 650, 665 and 700's build makes the device's identifier of, the key a delay saved on the remote is
   * kept under; nothing else of it is read by a build.
   */
  readonly id?: string;
  readonly name: string;
  /**
   * The catalogue device, `<manufacturer>/<file>`, which is also the name a build asks the document's carried
   * definitions for it by. **A second definition of the same catalogue device** in one document, a variant a person keeps
   * on purpose, is carried under a name of its own, the entry with a number after `VARIANT_MARK`, `LG/OLED65G26LA#2`, and
   * its record's codeset numbered alike, since a build serves one definition per name, `carriedClash`;
   * `catalogueEntryOf` reads the catalogue device back out of either.
   */
  readonly device: string;
  readonly poweredOnBetweenActivities?: boolean;
  /**
   * The device key it goes on, on a remote with a key per device and no screen, the Harmony 300 and 350: the key's
   * place as `DevicePlace` counts it, from 0, `DEVICE_KEYS` in the family's `keys.ts`, and a short or a long press, short unless given. A
   * person chooses it in MyHarmony, so it is the recipe's, and only that family reads it.
   */
  readonly key?: RecipeDeviceKey;
  /**
   * **This device's own map in device mode, whole**: every key the model has for it with what it does, a command or
   * nothing, as the toolkit writes it when the device is added and a person changes it. A key left out does nothing.
   */
  readonly keys?: readonly RecipeKey[];
  /**
   * The device's definition carried in the recipe: the catalogue's record of it and its codeset's
   * commands, served before any archive, `carriedCatalogue` in `catalogue/carried.ts`. Absent, the build reads the
   * catalogue entry `device` names from the archive it is given.
   */
  readonly definition?: RecipeDefinition;
  /**
   * A person's timing for the device, in the catalogue's own member names, `DeviceTiming`, each member
   * given standing over the catalogue's and every other the catalogue's. Kept apart from `definition` so that fetching
   * the definition again replaces the catalogue's statement and never the person's. Version 2.
   */
  readonly timing?: Partial<DeviceTiming>;
  /**
   * A person's statement of the device's inputs, in the catalogue's own shape, `DeviceInputs`: which inputs it has, by
   * the names an activity chooses one by, with the steps that reach each, and the steps that move between them, `next`,
   * `previous`, `start` and `finish`. **Member by member, as `timing` is**: each member stated stands over the
   * definition's, and each one left out keeps the definition's. `list` is stated whole, an empty list for a device with
   * no input to choose; `next` empty for inputs that do not step, over a definition whose inputs do, `inputsOver`. Kept
   * apart from `definition` so that fetching the definition again replaces nothing a person chose. Version 2.
   */
  readonly inputs?: Partial<DeviceInputs>;
  /**
   * A statement of the states the device keeps, which an input or a step sets, such as which picture source a
   * television is on, by state name, each in the catalogue's own shape, `DeviceState`: its values, per value the ways
   * that reach it, each a set type and its steps, set type 1 sent on every write and 2 only where the device is not on
   * that value already; and the steps around a change. **Each state stated is stated whole** and stands in place of the
   * definition's state of that name, with no merge of values between the two; a state left out is the definition's.
   * Kept apart from `definition` so that fetching the definition again replaces nothing stated here. Version 2.
   */
  readonly states?: Readonly<Record<string, DeviceState>>;
  /**
   * A person's choice of how the device is powered: the catalogue's own members, `DevicePower`, each given
   * standing over the catalogue's, and `alwaysOn`, a device that is never switched off, which the catalogue does not
   * state. Kept on between activities is `poweredOnBetweenActivities`, the field version 1 has. Version 2.
   */
  readonly power?: RecipeDevicePower;
  /**
   * **Send the device's input every time an activity puts it on one**, whatever the remote remembers of where the
   * device is: true sends it, absent or false leaves the remote to send it only where it believes the device is
   * elsewhere, as Logitech's software always does. A person who changes a television's input with its own remote
   * otherwise starts the next activity on the wrong one. An input of a code of its own goes out on every start on every
   * family already; what changes is a state an input sets, which the remote sends only on a change, and what a family
   * builds for it is `compose/alwayssend.ts`. An input reached by stepping, by holding a key, or the device's only input,
   * cannot be sent so, and the check lists each one an activity puts the device on. Not in Logitech's software, and so
   * never stated by a takeover of a configuration it built. Version 2.
   */
  readonly alwaysSendInput?: boolean;
  /**
   * A person's choice of how a channel number is entered, in the catalogue's shape, `DeviceChannelTuning`, whose
   * steps name the device's commands by name. **Member by member, as `timing` is**: each member stated, the digits or
   * one of the four lists, stands over the catalogue's, and each one left out keeps the catalogue's. Version 2.
   */
  readonly channelTuning?: DeviceChannelTuning;
  /**
   * The device's screen list in device mode as a person chose it, stated whole: every entry in order, an empty
   * list for none. Absent is what the family derives. Version 2.
   */
  readonly screen?: readonly RecipeDeviceScreenItem[];
  /**
   * The device's subscreens, each opened by an entry of its screen or of another of its subscreens, with a
   * way back. Absent is none. Version 2.
   */
  readonly subscreens?: readonly RecipeSubscreen<RecipeDeviceScreenItem>[];
  /**
   * A person's changes to single commands of the device, by command name: a code replacing the definition's,
   * how it is sent, `RecipeSending`, built value by value where the model's family builds it, and a command of the
   * definition taken away. Kept apart from `definition` for the same reason as `timing`, so the definition stays as
   * it came. Version 2.
   */
  readonly commands?: Readonly<Record<string, RecipeCommand>>;
  /**
   * **The library entry the device was copied from, and which version of it**, `RecipeCopiedFrom`, written when an
   * entry of a person's device library is copied onto the document or the device is put on the shelf, and read by
   * nothing that builds: an application holds it against the shelf to tell which documents hold a device copied from
   * an earlier version of an entry. Left out of the checksum our record states, `documentChecksum`, so it is never a
   * change of what a remote holds. Absent for a device that came from no entry. Version 2.
   */
  readonly copiedFrom?: RecipeCopiedFrom;
  /**
   * **The colour of the device's button**, written `#rrggbb`: its row on the device lists, drawn as a box in that colour
   * where the remote draws every device's row in one colour. Absent is that one colour, the look's. Built on the Harmony
   * One, `Family.buildsButtonColours`, and refused as not built on every other model. Version 2.
   */
  readonly colour?: string;
}

/**
 * **Which entry of a person's device library a device was copied from**, `RecipeDevice.copiedFrom`: the entry's id,
 * which it keeps through every version, and the version copied, the fingerprint of the entry's content at the time.
 * The device follows that entry and no other: it is behind where the entry's version has moved on and the device is
 * as it was copied.
 */
export interface RecipeCopiedFrom {
  readonly entry: string;
  readonly version: string;
  /**
   * **The fingerprint of the device as the copy left it in this document**, its content and its own keys and screen,
   * where the entry carried a layout of the device's own map: the version names the entry's content on every model,
   * and this what the copy laid on this document's model, so a later comparison tells a device changed here from an
   * entry changed on another model's layout. Absent where the entry carried no layout, the version saying it all, and
   * where a replacement kept the arrangement the document made for the device's own map, which is the document's and
   * no layout of the entry's to follow.
   */
  readonly asCopied?: string;
}

/** `RecipeDevice.power`: the catalogue's power members a person states, and whether the device is always on. */
export interface RecipeDevicePower extends Partial<DevicePower> {
  readonly alwaysOn?: boolean;
}

/**
 * A code for one command: the catalogue's own notation, or a code held as pulses, `RecipeLearnedCode`. The toolkit's
 * `CommandCode` is this. **Either form may say where the code came from**, `source`, as a carried definition says it of
 * its own codes, `RecipeDefinition.source`: the archive, Logitech's service, a configuration taken over, learned from
 * hardware, typed by hand. Absent is not known, and nothing fills it in. Information only, which limits nothing.
 */
export type RecipeCommandCode = { readonly keycode: string; readonly source?: string } | RecipeLearnedCode;

/**
 * **A code held as pulses**: how fast the lamp flickers and how long it is lit and dark, in turn, and nothing of any
 * family's stored bytes, so a setup moves to another model with it. The form a code learned from a device's original
 * remote takes, the first run and a carrier, and the form a code a takeover keeps takes, every run the remote stored.
 *
 * * `learned`, the first run, what a press sends once, from its first duration: a silence in front of the first flash
 *   included where the code has one.
 * * **A run is one flat list of whole numbers, microseconds, alternating flash and pause**, starting with a flash:
 *   `[9000, 4500, 560, 560]` is a flash of 9000, a pause of 4500, a flash and a pause of 560 each. A run that starts
 *   with a pause starts with 0, a flash of no length, `[0, 50000, 9000, 4500]`. **Two durations of one kind side by
 *   side, which a stored record can hold, have a 0 between them**, a duration of the other kind of no length:
 *   `[560, 560, 0, 560]` is a flash and two pauses of 560 in a row. A 0 stands nowhere else, so a run has one
 *   spelling, and the reader refuses any other with its place.
 * * `periodNs`, the carrier as its period in nanoseconds, `floor(1e9 / hertz)`, as every compiled remote stores it,
 *   so a kept code's carrier comes back to the nanosecond, `reference/config-format/infrared-records.md`, "The carrier".
 * * `held`, what is sent again and again while the key stays down, and `release`, what is sent when it comes up,
 *   each absent where the code has none: the three blocks of a record, "Once, held and tail".
 * * `toggled`, the same three runs with the code's toggle bit flipped, which a remote alternates with the first group
 *   press by press, "Two pointer groups: a toggling code".
 * * `source`, where the code came from; absent is not known. `configuration` is a code kept from a configuration
 *   other software built, `CODE_FROM_A_CONFIGURATION`.
 *
 * **Every run is kept as the durations were given, never joined**: two durations of one kind side by side stay two,
 * since a remote stores some codes so, and a code joined comes back in other words.
 */
export interface RecipeLearnedCode {
  readonly learned: readonly number[];
  readonly periodNs: number;
  readonly held?: readonly number[];
  readonly release?: readonly number[];
  readonly toggled?: {
    readonly learned: readonly number[];
    readonly held?: readonly number[];
    readonly release?: readonly number[];
  };
  readonly source?: string;
}

/**
 * **A run of a code held as pulses, as the durations it alternates**, `RecipeLearnedCode`: each number a flash and a
 * pause in turn from a flash, a 0 being a duration of no length that only marks the turn, so a run opening on a pause
 * and two durations of one kind side by side come back as they were written. The run's reader, `runOf`, has refused
 * anything else before a run gets here.
 */
export function pulsesOfRun(run: readonly number[]): Pulse[] {

  const out: Pulse[] = [];

  run.forEach((us, at) => {
    if (us !== 0) out.push({ mark: at % 2 === 0, us });
  });

  return out;

}

/**
 * **Durations as a run of a code held as pulses**, the inverse of `pulsesOfRun`: a 0 first where the durations open on
 * a pause, and a 0 between two durations of one kind, so none is joined to its neighbour and the run states the
 * durations word for word as a record stores them. Each duration a whole number from 1.
 */
export function runOfPulses(pulses: readonly Pulse[]): number[] {

  const out: number[] = [];
  let flash = true;

  for (const one of pulses) {
    if (one.mark !== flash) {
      out.push(0);
      flash = !flash;
    }
    out.push(one.us);
    flash = !flash;
  }

  return out;

}

/**
 * **The source of a code kept from a configuration other software built**, `RecipeLearnedCode.source`: what a takeover
 * writes on every code it keeps, so the code says where it came from for as long as a document holds it. Such a code
 * is what that software compiled, from Logitech's database where Logitech's compiler built it: no code learned from
 * hardware. The origin is information, kept per code, and limits nothing a person does with the code.
 */
export const CODE_FROM_A_CONFIGURATION = 'configuration';

/**
 * **The mark before the number of a second definition of one catalogue device in a document**, `RecipeDevice.device`:
 * never part of an entry or a codeset of Logitech's archive, so a name holding it is ours.
 */
export const VARIANT_MARK = '#';

/** A catalogue entry or a codeset with the number of a second definition taken off, or as given where it has none. */
export function catalogueEntryOf(name: string): string {

  const at = name.lastIndexOf(VARIANT_MARK);

  return at > 0 && /^[0-9]+$/.test(name.slice(at + 1)) ? name.slice(0, at) : name;

}

/**
 * How one command is sent, where a person tuned it over what its code and the catalogue state. **The four values a
 * person tunes**, each on the command and used wherever the command is sent, a key, a screen entry, a sequence or a
 * start: how many times one press sends the code, `copies`; how long one press holds it, `holdMs`; how long a held key
 * waits before it repeats, `heldDelayMs`; and how fast it then repeats, `heldPaceMs`. Beside them the silence before the
 * first block, `leadInMs`, the lead in the compiled families' composers already take per command. Every time is in
 * milliseconds. A member left out is what the code and the catalogue state.
 *
 * **A hold excludes the wait and the pace.** A command held for a time, `holdMs`, is sent once, for that long, and
 * does not repeat, so it has no wait before a repeat and no pace: `holdMs` beside `heldDelayMs` or `heldPaceMs` on
 * one command is refused by the reader, so by every change, `recipe.setDeviceCommand` among them, and by
 * `recipe.open`. Every other pair goes together.
 *
 * **How far each value goes.** `copies` is a whole number from 1; each time is a number from 0, and a part of a
 * microsecond is not stored. Past that the range is the model's, which its family states for each value its build
 * takes, `SendingRange`: on the Harmony One, 300, 350, 600, 650, 665 and 700 a count goes to 2047 and each time to
 * 134180 ms, the most the record of one code stores; the Harmony Touch states no ceiling for its hold. A change
 * refuses a value outside the model's range, saying the range. **Inside the range the code decides**: a hold
 * shorter than one press of the code, or a wait or a pace no longer than the frames it is counted over, cannot be
 * built, and that needs the device's definition, so `recipe.check` lists it. Which of the five a model takes at all is
 * `capabilitiesOf(model).properties.commandTuning`.
 *
 * **Which builds read which value is told per value by the model's family**, `buildsSending`: a compiled family
 * hands the values it builds to the composer of the device's records, so each lands on every record built from the
 * command, its own, a power step and an input step sending it. How long a held key waits before it repeats and how
 * fast it then repeats are the lengths of the record's first block and of its held block,
 * `reference/config-format/infrared-records.md`, "Once, held and tail", so they land on the records that repeat while
 * held and not on a power step, which the remote never repeats; a family builds them only where its remote's record
 * player has been read, and a build of any other refuses a document stating one. **The Harmony Touch builds the hold
 * alone**, as the `Duration` of each step of the device's own lists that sends the command, the only place its engine
 * reads one, and refuses a hold on a command anything else also sends, `families/harmony-touch/hold.ts`.
 */
export interface RecipeSending {
  /**
   * How many times one press sends the code, from 1: how many times it repeats what a held key repeats. On a code that
   * is sent once and then followed by a short repeat frame, the frame and as many repeat frames, as Logitech's compiler
   * writes such a code for a device stating a count, `reference/infrared/sending.md`, "How many times a press sends a
   * code".
   */
  readonly copies?: number;
  /**
   * How long one press holds the code, in milliseconds: a press that sends for that long whatever the finger does, the
   * least the remote sends and less than one frame more, its frames counted at the length the code plays them.
   */
  readonly holdMs?: number;
  /**
   * How long a held key waits after its first send before it repeats, in milliseconds: from the start of the press's
   * first frame, its lead in not counted, to the start of the first repeat. Longer than the press's own frames, since
   * the repeat starts when the press has been sent. It is the length of what a press sends, so a tap of the key lasts
   * that long too.
   */
  readonly heldDelayMs?: number;
  /** The time from one repeat of a held key to the next, in milliseconds: longer than one repeat's own frames. */
  readonly heldPaceMs?: number;
  /** The silence before the first block, in milliseconds. */
  readonly leadInMs?: number;
}

/** One of the values of `RecipeSending`, by its member's name: what a family states it builds, `Family.buildsSending`. */
export type RecipeSendingValue = keyof RecipeSending;

/** The values of `RecipeSending`, in the order the reader reads them and a refusal lists them. */
export const SENDING_VALUES: readonly RecipeSendingValue[] = ['copies', 'holdMs', 'heldDelayMs', 'heldPaceMs', 'leadInMs'];

/**
 * **How far one value of `RecipeSending` may go on a family's remotes**, in the unit a document states it in: a count
 * for `copies`, milliseconds for every time. `most` is absent where the family states no ceiling. Stated per value by
 * the family whose build takes the value, `Family.sendingRanges` and `DocumentFamily.sendingRanges`, since the reader
 * knows no model's limits; the one judgement by it is `sendingRangeRefusal`, which a change and a build both ask, so
 * neither passes what the other refuses.
 */
export interface SendingRange {
  readonly least: number;
  readonly most?: number;
}

/** The ranges a family states, by the value's name; a value it builds and states no range for has the reader's floor alone. */
export type SendingRanges = Readonly<Partial<Record<RecipeSendingValue, SendingRange>>>;

/** What a refusal calls each value of `RecipeSending`, so a person reads "a lead in" and never a member's name. */
const SENDING_WORDS: Readonly<Record<RecipeSendingValue, string>> = {
  copies: 'a count',
  holdMs: 'a hold',
  heldDelayMs: 'a wait before a held key repeats',
  heldPaceMs: 'a pace for a held key',
  leadInMs: 'a lead in',
};

/**
 * **Why a tuning is outside what the model takes**, the first value refused, or undefined where every value is
 * inside: each value `rangeOf` answers a range for is held to it, and the sentence says the range, so a person sees how
 * far the value may go and not only that this one went too far. A value `rangeOf` answers nothing for is one the
 * model's build does not take at all, which is another answer, not built, and is not judged here.
 *
 * Generic: the ranges are data handed in, and nothing here is true of one remote and not another.
 */
export function sendingRangeRefusal(
  sending: RecipeSending,
  rangeOf: (value: RecipeSendingValue) => SendingRange | undefined,
  model: string,
): string | undefined {

  for (const value of SENDING_VALUES) {

    const given = sending[value];
    const range = given === undefined ? undefined : rangeOf(value);
    if (given === undefined || range === undefined) continue;

    const inside = given >= range.least && (range.most === undefined || given <= range.most);
    if (inside) continue;

    const unit = value === 'copies' ? '' : ' ms';
    const span = range.most === undefined
      ? `from ${range.least}${unit}`
      : `from ${range.least} to ${range.most}${unit}`;

    return `a ${model} takes ${SENDING_WORDS[value]} ${span}, and ${given}${unit} is given`;

  }

  return undefined;

}

/**
 * One command a person changed, `RecipeDevice.commands`: a code of its own, how it is sent, or both; or, for a command
 * of the device's definition, the mark that it is taken away.
 */
export interface RecipeCommand {
  readonly code?: RecipeCommandCode;
  readonly sending?: RecipeSending;
  /**
   * **Taken away**: the definition has this command and the person does not want it. Stated only as `true`, and
   * alone, since a command taken away has no code and is not sent. The definition is left as it came, so fetching it
   * again keeps the command taken away, and dropping the mark gives the command back. A device's commands, its default
   * keys and screen among them, are its definition's without the ones taken away, `removedCommands`. Version 2.
   */
  readonly removed?: true;
}

/**
 * **The commands of a device the document takes away**, `RecipeCommand.removed`, by name: the one reading of the
 * mark, which the toolkit's changes, its questions and its check ask, and the maps a key's default is derived from,
 * `resolveMaps`, so none of them offers a command the person took away.
 */
export function removedCommands(device: RecipeDevice): ReadonlySet<string> {

  const marked = Object
    .entries(device.commands ?? {})
    .filter((entry) => entry[1].removed === true)
    .map((entry) => entry[0]);

  return new Set(marked);

}

/**
 * **The label a device's own screen draws `command` under**: the one its stated screen gives the first entry of the
 * command, and the command's name where the screen states none or the document states no screen for the device.
 * What an activity's screen entry of the command draws where the entry states no label of its own,
 * `activityEntryLabel`.
 */
export function deviceEntryLabel(setup: Recipe, device: string, command: string): string {

  const owner = setup.devices.find((one) => one.name === device);
  // An entry of its own screen first, then one of its subscreens, the order a person meets them in.
  const entry = owner === undefined ? undefined : screenAndSubscreenEntries(owner)
    .map((one) => one.item)
    .find((one): one is RecipeScreenCommand => !isSubscreenEntry(one) && one.device === device && one.command === command);

  return entry?.label ?? command;

}

/**
 * **The label an activity's screen entry of a device's command draws**: the label of its own the entry states,
 * and otherwise the one its device's own screen draws the command under, `deviceEntryLabel`. The one derivation the
 * build draws a row by and a family's check judges the row's width by.
 */
export function activityEntryLabel(setup: Recipe, item: { readonly device: string; readonly command: string; readonly label?: string }): string {
  return item.label ?? deviceEntryLabel(setup, item.device, item.command);
}

/**
 * **A device's inputs as a build would drive them**: the definition's, `catalogue`, with each member a person states
 * in `RecipeDevice.inputs` standing over it, member by member. Undefined where neither states any. The one reading of
 * the two together, which the toolkit's questions and its check ask, so the inputs an activity is held to are the ones
 * a person sees.
 *
 * **An empty `next` stated steps nowhere**, so the inputs together do not step: how a document says that a device whose
 * definition steps through its inputs is put on each by the steps its list states, since a member left out keeps the
 * definition's, and stepping beside an input's own steps is a shape no compile shows.
 */
export function inputsOver(
  catalogue: DeviceInputs | undefined,
  stated: Partial<DeviceInputs> | undefined,
): Partial<DeviceInputs> | undefined {

  if (catalogue === undefined && stated === undefined) return undefined;

  const together = { ...catalogue, ...stated };
  if (stated?.next === undefined || stated.next.length > 0) return together;

  const { next: _next, ...rest } = together;

  return rest;

}

/**
 * **A device's states as a build would drive them**: the definition's, `catalogue`, with each state stated in
 * `RecipeDevice.states` standing whole in place of the definition's state of that name, and no merge of values between
 * the two. In the definition's order, a state only the document states after them in the document's order. Undefined
 * where neither states any. The one reading of the two together, which the composer, the takeover and the check ask.
 */
export function statesOver(
  catalogue: ReadonlyMap<string, DeviceState> | undefined,
  stated: Readonly<Record<string, DeviceState>> | undefined,
): ReadonlyMap<string, DeviceState> | undefined {

  if (catalogue === undefined && stated === undefined) return undefined;

  const out = new Map(catalogue);
  for (const [name, state] of Object.entries(stated ?? {})) out.set(name, state);

  return out;

}

/**
 * **A device's power as a build would switch it**: the definition's, `catalogue`, with each member a person states in
 * `RecipeDevice.power` standing over it, member by member, as `inputsOver` puts inputs together; `alwaysOn` is no
 * member of the catalogue's and is left out. **A type stated drops the catalogue's step lists of the other type**: a
 * toggle device's one list and a discrete device's two are two ways of saying one thing, so a person who states the
 * device a toggle over a catalogue that states it discrete has not kept its on and off lists beside the toggle, which no
 * build takes, and one who states it discrete or with no power has not kept its toggle. A step list the person states
 * stands whatever its type, and the catalogue's `onReset` stays. Undefined where neither states any.
 */
export function powerOver(
  catalogue: DevicePower | undefined,
  stated: RecipeDevicePower | undefined,
): DevicePower | undefined {

  const { alwaysOn: _alwaysOn, ...members } = stated ?? {};

  if (catalogue === undefined && Object.keys(members).length === 0) return undefined;

  // The catalogue's lists of the type the person states, or all of them where no type is stated.
  const kept: Partial<DevicePower> = { ...catalogue };
  if (members.type !== undefined && members.type !== catalogue?.type) {
    for (const list of ['on', 'off', 'toggle'] as const) {
      const ofType = members.type === 'toggle' ? list === 'toggle' : members.type === 'discrete' ? list !== 'toggle' : false;
      if (!ofType) delete kept[list];
    }
  }

  return { type: 'none', ...kept, ...members } as DevicePower;

}

/** A device's definition carried in a recipe, `RecipeDevice.definition`. */
export interface RecipeDefinition {
  /** The catalogue's record of the device, as the archive's device file holds it: its codeset, power, inputs, timing. */
  readonly record: Readonly<Record<string, unknown>>;
  /** The commands of the codeset the record names, each its name and its keycode, the protocol and the numbers it sends. */
  readonly commands: readonly { readonly name: string; readonly keycode: string }[];
  /**
   * **Where the definition came from**: the name of the source it was fetched from, as the search names a result's
   * origin, `DeviceSource.name`. `archive` names `archiveSourceAt`'s results, Logitech's own device definitions;
   * `learned` a device made of commands learned off its original remote, `recipe.learnedDevice`, whose codes are the
   * document's own; `configuration` a device a takeover kept on the codes a remote stored. It is
   * the origin of every code of the definition, information that limits nothing. Written by `recipe.addDevice` and
   * `recipe.refreshDevice` from the device they are given. **Absent means not known**, as in a document saved before
   * the field existed: nothing fills it in by guessing, since a guess is exactly what the field is there to rule out.
   * Version 2.
   *
   * @privateRemarks
   * Every definition carries its provenance from the first version, per code, as information only.
   */
  readonly source?: string;
  /**
   * **The release of the catalogue the definition was fetched at**, where the source states one: the archive over the
   * network names its release by its tag, `networkArchiveSource`. With `source` and the catalogue device, `device`, it
   * says which catalogue device of which release a device of a person's library came from, so whether the source now
   * holds a different one can be asked. Absent is not stated, as for the archive read from a folder. Version 2.
   */
  readonly release?: string;
}

/**
 * What one key does, `RecipeDevice.keys` for a device's own map in device mode and `RecipeActivity.keys` for an
 * activity's: the key by Logitech's word for it, the press, short unless given, and what it does: a command of any
 * device of the recipe, by the device's name and the command's, a sequence of the same owner's screen by its name, or
 * nothing at all. **A key keeps what it was given until the person changes it**: the toolkit writes an owner's whole
 * map when the owner is made, worked out from the catalogue and the roles once, and a build reads only the map, so a
 * key not listed does nothing, and a command taken away, a catalogue entry changed or a device joining an activity
 * moves no key. A person works a map out again by resetting it, `recipe.resetKeys`.
 *
 * **The key is named by its word, `VolumeMute`, `Info`, `Number0`, never by a number.** The words are Logitech's,
 * the ones every model's drawing carries, `packages/silhouettes` and `reference/silhouettes/`, and they are the same
 * key on every model that has it, where a scan code is a number inside one family's firmware: Mute is scan 9 on a
 * Harmony One and another number on a Harmony 650, and a Harmony Touch has no scan codes at all. So a document moved
 * to another model still means the same keys, and only the family that builds for the model turns a word into its
 * own number, `Family.recipeKeys`. Which words a model takes is the family's to say, and the toolkit asks it,
 * `recipe.keyNames`; this module only reads that a key has a name.
 */
export interface RecipeKey {
  readonly key: string;
  readonly press?: RecipePress;
  readonly action: RecipeKeyAction;
}
/**
 * What a key does: a device's command, by the device's name and the command's, one of the activity's sequences,
 * or nothing.
 */
export type RecipeKeyAction =
  | { readonly device: string; readonly command: string }
  | { readonly sequence: string }
  | { readonly nothing: true };

/** One key a recipe chooses otherwise, and whose map it is in: a device's own, device mode's, or an activity's. */
export interface StatedKey {
  readonly owner: 'device' | 'activity';
  /** The device's or the activity's name in the recipe. */
  readonly name: string;
  readonly key: RecipeKey;
  /** Where it is, for a refusal: "the device LG TV's VolumeUp key". */
  readonly where: string;
}

/**
 * Every key a recipe chooses otherwise, devices' first and then activities', each in the recipe's order. What a
 * builder that does not build them asks, so that it refuses a recipe stating one rather than building without it.
 */
export function statedKeys(recipe: Recipe): StatedKey[] {
  const place = (owner: StatedKey['owner'], name: string, key: RecipeKey): StatedKey => ({
    owner, name, key, where: `the ${owner} ${name}'s ${key.key} key${key.press === undefined || key.press === 'short' ? '' : `, ${key.press}`}`,
  });
  return [
    ...recipe.devices.flatMap((one) => (one.keys ?? []).map((key) => place('device', one.name, key))),
    ...recipe.activities.flatMap((one) => (one.keys ?? []).map((key) => place('activity', one.name, key))),
  ];
}

/** Whose a stated field of version 2 is: the document's, or a device's or an activity's by its name. */
export type StatedFieldOwner = { readonly document: true } | { readonly device: string } | { readonly activity: string };

/**
 * A kind of family, as a family states it, `Family.kind` and `DocumentFamily.kind`: what `VERSION_TWO` says reads a part.
 * **Per kind, because the kind names the families exactly for every field but one**: every compiled family's build
 * reads the same of version 2, and the Harmony Touch's is the one document family. The fields compiled families read
 * differently, the remote's settings, an activity's own sequences and a device's timing, say their readers from the
 * model's family, `settingsReadBy`, `sequencesReadBy` and `timingReadBy`. Should most fields come to be read so, this
 * becomes a family's name.
 */
export type BuildKind = Family['kind'] | DocumentFamily['kind'];

/** One field of version 2 a recipe states, `versionTwoFields`. */
export interface StatedField {
  /** The member's name as the recipe spells it: `timing`, `powerOrder`, `keys` for a double press, `screen` for a label. */
  readonly field: string;
  readonly owner: StatedFieldOwner;
  /** Where it is, for a refusal: "the device Television's delays". */
  readonly where: string;
  /**
   * True for a field no build has anything to read in, `highestIds`, which changes no byte a remote receives, so no
   * build refuses it; absent for every field a build reads or will read.
   */
  readonly inert?: true;
  /** The kinds of family whose build reads it, `VERSION_TWO`; empty where none does yet. */
  readonly readBy: readonly BuildKind[];
  /**
   * The one command of the device the field is about, where it is about one: its code, a value of how it is sent, or
   * its being taken away. What a check places its problem by, at the command and not at the whole device.
   */
  readonly command?: string;
}

/** One part of a stated field of version 2: what it is called after its owner's name, whether a build reads it, who reads it. */
export interface VersionTwoPart {
  readonly what: string;
  /** True for a part no build has anything to read in; absent for every part a build reads or will read. */
  readonly inert?: true;
  /** The kinds of family whose build reads this part; absent is none. */
  readonly readBy?: readonly BuildKind[];
  /** The command of the device this part is about, where it is about one, `StatedField.command`. */
  readonly command?: string;
}

/**
 * One field version 2 adds, `VERSION_TWO`: a member of its own, or a form of version 2 inside a member version 1
 * already has, `form`, such as a double press among a map's keys. **Every field states whether a build reads it**, by
 * `inert` where none does, so a member added here cannot leave the guard's view: the reader takes exactly the members
 * this table names and gates exactly its forms, and the test walks the table, a sample for every field.
 */
export interface VersionTwoField {
  readonly owner: 'document' | 'device' | 'activity';
  /** The member's name in the recipe; for a form, the name of the member of version 1 it sits in. */
  readonly member: string;
  /** For a form inside a member of version 1, its name: `double`, `label`, `sequence`. */
  readonly form?: string;
  /** True for a field nothing is built from, every part of it inert; absent for every field a build reads. */
  readonly inert?: true;
  /**
   * The parts a stated value holds; for a form, the occurrences in the member's value, none where it holds none. Given
   * the document's model too, for a field whose readers are told by the model's family rather than by its kind alone,
   * the remote's settings and an activity's own sequences; and the device or activity that states it, for a field whose
   * parts depend on whose it is, a device's screen naming another device's command.
   */
  readonly parts: (value: unknown, model: RecipeModel, owner?: object) => readonly VersionTwoPart[];
}

/** The repeat counts of `DeviceTiming`; its other members are delays. */
const REPEAT_COUNTS: readonly string[] = ['pressMinRepeats', 'minRepeats'];

/**
 * The members of a device's timing a Harmony Touch's build reads: the press count and the four delays its composer
 * writes into a device's record, `SetupDevice` in `families/harmony-touch/setup.ts`, each in the record's field of that
 * name, `reference/architectures/harmony-touch/devices-and-infrared.md`. The other four, the hold delay between devices,
 * the connected app's power on delay, the second repeat count and the flag for an optimised delay between keys, the
 * composer does not write, so a Touch's build does not read them and a document stating one is refused as not built.
 */
const TIMING_READ_BY_DOCUMENTS: readonly string[] = ['interKeyDelay', 'interDeviceDelay', 'powerOnDelay', 'inputDelay', 'pressMinRepeats'];

/** The kinds of family that read a part, written once. */
const DOCUMENTS: readonly BuildKind[] = ['document'];
/**
 * Both kinds: a part every build reads, of which there are two. An activity switched off is read once, before any
 * family builds, `takingPart`; an activity's attention mark changes no build, so every build reads it by building as
 * it would without it. Neither is ever refused as not built.
 */
const EVERY_BUILD: readonly BuildKind[] = ['compiled', 'document'];
/** A compiled family's build alone: a part no document family has anything to read it into. */
const COMPILED: readonly BuildKind[] = ['compiled'];

/**
 * **Who reads the remote's settings**: the build of a model whose family states its settings, `FamilySettings` in
 * `families/settings.ts`, the Harmony Touch's, the Harmony One's and the Harmony 600, 650 and 700's, which judges each
 * setting by its own table, as the toolkit's check and change do; no build of a model whose family states none, the
 * Harmony 300 and 350's and the Harmony 880 and 885's, nor of a model no family serves. Told by the family and not by
 * its kind, since compiled families differ here, as `BuildKind` foresees.
 */
function settingsReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return family.settings === undefined ? [] : [family.kind];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads a language other than English**: the build of a model whose family has the remote's own words in it,
 * `Family.languages`, which draws them in that language, or whose firmware has them and is told which,
 * `DocumentFamily.languages`, the Harmony Touch's; no other.
 */
function languageReadBy(model: RecipeModel, language: string): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return family.languages?.().includes(language) === true ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads an activity's own icon**: the build of a model whose family draws it, `buildsActivityIcons`, the Harmony
 * One's and the Harmony Touch's; and the build of a model with no place for one, `showsNoActivityIcon`, the Harmony 650,
 * 300 and 350, which reads it by drawing nothing, so a document stays valid across models. No other: the
 * Harmony 600, 665 and 700, of whose screens no page says whether they could show one, still stop on it as not built,
 * and none where no family serves the model.
 */
function activityIconReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family, skin } = chooseByModel(model);

    return buildsActivityIcons(family) || showsNoActivityIconOn(skin) ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Whether a model has no place for an activity's own icon**: its bench model lacks one, by a page of the reference, the
 * Harmony 650's display and the Harmony 300's and 350's, which have no screen. A build of such a model ignores an icon
 * a document states, and the check says so once, as a note. False for a model whose reference says
 * nothing either way, the Harmony 600, 665 and 700, and for a model no family serves.
 */
export function showsNoActivityIcon(model: RecipeModel): boolean {
  try {
    return showsNoActivityIconOn(chooseByModel(model).skin);
  } catch (error) {
    if (error instanceof NoFamilyError) return false;
    throw error;
  }
}

/** `showsNoActivityIcon` by the skin a model was chosen by: what its bench model lacks, `BenchModel.lacks`. */
function showsNoActivityIconOn(skin: number): boolean {
  return benchModel(skin)?.lacks?.includes('activityIcon') === true;
}

/**
 * **Who reads a favourite channel's name**: the build of a model whose family builds favourite channels,
 * `buildsFavourites`, the Harmony 300 and 350's and the Harmony Touch's; no other, and none where no family serves the
 * model. Told by the family and not by its kind, as the settings are.
 */
function favouritesReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return buildsFavourites(family) ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads an activity's own sequences**, on a screen entry and on a key: every document family's build, the Harmony
 * Touch's, whatever the document's model, as before; and the build of a model whose compiled family builds them, the
 * Harmony One's and the Harmony 600, 650 and 700's, `buildsSequences`. No build of a model whose compiled family does
 * not, the Harmony 300 and 350's and the Harmony 880 and 885's, so theirs refuse a document stating one. Told by the
 * family and not by its kind, as the remote's settings are, `settingsReadBy`.
 */
function sequencesReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return family.kind === 'compiled' && buildsSequences(family) ? EVERY_BUILD : DOCUMENTS;
  } catch (error) {
    if (error instanceof NoFamilyError) return DOCUMENTS;
    throw error;
  }
}

/**
 * **Who reads one value of a command's sending**, `RecipeSending`: the build of a model whose family builds that value,
 * `buildsSending`, a compiled family's or the Harmony Touch's, and no other, so a value is refused per value where its family does not build it, and
 * by every build of a model no family serves. Told by the family and not by its kind, as the settings are.
 */
function sendingReadBy(model: RecipeModel, value: RecipeSendingValue): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return buildsSending(family, value) ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads a person's power members but always on**, `RecipeDevice.power`: the build of a model whose compiled family
 * composes them over the catalogue's, `buildsStatedPower`, the Harmony One's and the Harmony 600, 650 and 700's, and no
 * other. Told by the family and not by its kind, as the settings are.
 */
function statedPowerReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return buildsStatedPower(family) ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads a device stated always on**, `RecipeDevice.power.alwaysOn`: every document family's build, the Harmony
 * Touch's, and the build of a model whose compiled family keeps such a device on, `buildsAlwaysOn`, the Harmony One's
 * and the Harmony 600, 650 and 700's. Told by the family and not by its kind, as the settings are.
 */
function alwaysOnReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return family.kind === 'compiled' && buildsAlwaysOn(family) ? EVERY_BUILD : DOCUMENTS;
  } catch (error) {
    if (error instanceof NoFamilyError) return DOCUMENTS;
    throw error;
  }
}

/**
 * **Who reads one member of a device's timing**, `RecipeDevice.timing`: every document family's build where it is one of
 * the five a Harmony Touch's composer writes, `TIMING_READ_BY_DOCUMENTS`, whatever the document's model, as before; and
 * the build of a model whose compiled family writes that member, `timingBuilt`, the Harmony One's, the Harmony 600, 650
 * and 700's and the Harmony 300 and 350's each for the members it keeps a place for. Told by the family and not by its
 * kind, as the settings are, so a member is refused where its family keeps no place for it.
 */
function timingReadBy(model: RecipeModel, member: string): readonly BuildKind[] {

  const documents = TIMING_READ_BY_DOCUMENTS.includes(member) ? DOCUMENTS : [];

  try {
    const { family } = chooseByModel(model);

    return timingBuilt(family, member) === undefined ? documents : [...documents, ...COMPILED];
  } catch (error) {
    if (error instanceof NoFamilyError) return documents;
    throw error;
  }

}

/**
 * Whether the build of `model`'s family reads one member of a device's timing, `timingReadBy`; for a model no family
 * serves, whether a Harmony Touch's does, which is how the parts were grouped before any compiled family read one.
 */
function timingReadByOwnFamily(model: RecipeModel, member: string): boolean {

  try {
    const { family } = chooseByModel(model);

    return timingReadBy(model, member).includes(family.kind);
  } catch (error) {
    if (error instanceof NoFamilyError) return TIMING_READ_BY_DOCUMENTS.includes(member);
    throw error;
  }

}

/**
 * **Who reads a person's inputs**, `RecipeDevice.inputs`: the build of a model whose compiled family composes them over
 * the catalogue's, `buildsStatedInputs`, and no other, as `statedPowerReadBy`.
 */
function statedInputsReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return buildsStatedInputs(family) ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads a device's input sent every time**, `RecipeDevice.alwaysSendInput`: the build of a model whose family
 * builds it, `buildsAlwaysSentInput`, the Harmony One's, the Harmony 600, 650 and 700's, the Harmony 300 and 350's and
 * the Harmony Touch's, and no other. Told by the family and not by its kind, as the settings are.
 */
function alwaysSentInputReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return buildsAlwaysSentInput(family) ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads an activity's power order**, `RecipeActivity.powerOrder`: every document family's build, the Harmony
 * Touch's, and the build of a model whose compiled family switches the devices on in it, `buildsPowerOrder`, the
 * Harmony One's and the Harmony 600, 650 and 700's. Told by the family and not by its kind, as the settings are.
 */
function powerOrderReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return buildsPowerOrder(family) ? EVERY_BUILD : DOCUMENTS;
  } catch (error) {
    if (error instanceof NoFamilyError) return DOCUMENTS;
    throw error;
  }
}

/**
 * **Who reads a command of a device's definition taken away**, `RecipeCommand.removed`: the build of a model whose
 * family leaves it out, `buildsRemovedCommands`, the Harmony One's and the Harmony 600, 650 and 700's, and no other.
 * Told by the family and not by its kind, as the settings are.
 */
function removedCommandsReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return buildsRemovedCommands(family) ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads a person's states**, `RecipeDevice.states`: the build of a model whose family drives a device by them,
 * `buildsStatedStates`, a compiled family's with the inputs and the Harmony Touch's, and no other.
 */
function statedStatesReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return buildsStatedStates(family) ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads a command's code held as pulses**, `RecipeLearnedCode`: the build of a model whose family builds one,
 * `buildsLearnedCodes`, the Harmony Touch's and the compiled families' that state so, and no other, so a document
 * stating one is refused where its family does not. A code in the catalogue's notation is read by no build yet. Told
 * by the family and not by its kind, as the settings are.
 */
function learnedReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return buildsLearnedCodes(family) ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads a device's own screen**, `RecipeDevice.screen`: every document family's build, the Harmony Touch's, and
 * the build of a model whose compiled family builds it, the Harmony One's and the Harmony 600, 650 and 700's,
 * `buildsDeviceScreens`, which lays the entries of the device's own commands on its pages; an entry sending another
 * device's command a part of its own, which no compiled family builds yet. Told by the family and not by its kind, as an
 * activity's own sequences are, `sequencesReadBy`.
 */
const deviceScreen = (value: unknown, model: RecipeModel, owner: object | undefined): VersionTwoPart[] => {
  const items = value as readonly RecipeScreenCommand[];
  const name = (owner as { readonly name?: unknown } | undefined)?.name;
  let readBy: readonly BuildKind[] = DOCUMENTS;
  try {
    const { family } = chooseByModel(model);
    if (family.kind === 'compiled' && buildsDeviceScreens(family)) readBy = EVERY_BUILD;
  } catch (error) {
    if (!(error instanceof NoFamilyError)) throw error;
  }
  return [{ what: 'screen', readBy }, ...deviceEntryParts(items, model, name, 'screen item')];
};

/**
 * The parts of a device's screen entries or a subscreen's beyond the list itself: an entry sending another device's command,
 * which no compiled family builds, an entry opening a subscreen of the device, `subscreensReadBy`, and each entry's look,
 * `entryLooks`.
 */
function deviceEntryParts(items: readonly RecipeDeviceScreenItem[], model: RecipeModel, name: unknown, called: string): VersionTwoPart[] {
  const others = items.flatMap((item, at) => (!isSubscreenEntry(item) && item.device !== name
    ? [{ what: `${called} ${at + 1}, ${item.device}'s ${item.command}`, readBy: DOCUMENTS }]
    : []));
  return [...others, ...subscreenEntryParts(items, model, called), ...entryLooks(items, model, called)];
}

/** The entries among a screen's or a subscreen's that open a subscreen, each a part read by `subscreensReadBy`. */
function subscreenEntryParts(items: readonly unknown[], model: RecipeModel, called: string): VersionTwoPart[] {
  return items.flatMap((item, at) => (isSubscreenEntry(item)
    ? [{ what: `${called} ${at + 1}, opening the subscreen ${item.subscreen}`, readBy: subscreensReadBy(model) }]
    : []));
}

/**
 * The parts of a subscreen's entries on an activity's screen, as those of the screen itself: a label of the person's own,
 * `screenLabelsReadBy`, each entry's look, `entryLooks`, a sequence, `sequencesReadBy`, and an entry opening a subscreen.
 */
function activityEntryParts(items: readonly RecipeScreenItem[], model: RecipeModel, called: string): VersionTwoPart[] {
  return [
    ...items.flatMap((item, at) => ('device' in item && !isChannelEntry(item) && item.label !== undefined
      ? [{ what: `${called} ${at + 1}'s label`, readBy: screenLabelsReadBy(model) }]
      : [])),
    ...entryLooks(items, model, called),
    ...items.flatMap((item, at) => ('sequence' in item
      ? [{ what: `${called} ${at + 1}, the sequence ${item.sequence}`, readBy: sequencesReadBy(model) }]
      : [])),
    ...subscreenEntryParts(items, model, called),
    ...channelEntryParts(items, model, called),
  ];
}

/** The entries among a screen's or a subscreen's that tune a channel, each a part read by `channelEntriesReadBy`. */
function channelEntryParts(items: readonly unknown[], model: RecipeModel, called: string): VersionTwoPart[] {
  return items.flatMap((item, at) => (isChannelEntry(item)
    ? [{
      what: `${called} ${at + 1}, tuning the channel ${item.channel} through ${item.device}`,
      readBy: channelEntriesReadBy(model),
    }]
    : []));
}

/**
 * **Who reads an entry tuning a channel**, `RecipeChannelEntry`: the build of a model whose compiled family sends a
 * channel through the device's number sender and builds an activity's screen, `buildsChannelTuning`, the Harmony One's
 * and the Harmony 600, 650, 665 and 700's. Not a Harmony Touch's, whose screens a document family lays out and which
 * keep favourites as favourites, nor a model with no such family.
 */
function channelEntriesReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return family.kind === 'compiled' && buildsChannelTuning(family) ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads a subscreen**, `RecipeDevice.subscreens` and `RecipeActivity.subscreens`, and an entry opening one:
 * the build of a model whose family builds one, `buildsSubscreens`, the Harmony One's and the Harmony 600, 650, 665 and
 * 700's, and no other, so a
 * document stating a subscreen is refused as not built where its family does not.
 */
function subscreensReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return buildsSubscreens(family) ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **A subscreen's own colour, one part each**, read by the build of a model whose family draws a subscreen in a colour of
 * its own, `buildsSubscreenColours`, the Harmony One's and the Harmony 600, 650, 665 and 700's, so a document stating one is
 * refused as not built where its family draws every subscreen in its owner's look.
 */
function subscreenColourParts(subscreens: readonly RecipeSubscreen<unknown>[], model: RecipeModel): VersionTwoPart[] {
  return subscreens.flatMap((subscreen) => (subscreen.colour === undefined
    ? []
    : [{ what: `subscreen ${subscreen.name}'s colour`, readBy: subscreenColoursReadBy(model) }]));
}

/** Who reads a subscreen's own colour, `subscreenColourParts`. */
function subscreenColoursReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return buildsSubscreenColours(family) ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads a button's own colour**, an activity's row, a device's row or a screen entry's box: the build of a model
 * whose compiled family draws it, `buildsButtonColours`, the Harmony One's, and no other.
 */
function buttonColoursReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return buildsButtonColours(family) ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads what a screen entry shows other than a text, and a circle behind it**: the build of a model
 * whose compiled family draws it, `buildsScreenIcons` for an icon or nothing in place of the text and
 * `buildsScreenCircles` for a circle, the Harmony One's; no other, the Harmony 600, 650 and 700's drawing a text alone,
 * and no document family's, the Harmony Touch's screens being its documents' matter. Told by the family and not by its
 * kind, as a code held as pulses is, `learnedReadBy`.
 */
function entryLookReadBy(model: RecipeModel, what: 'shows' | 'circle'): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);
    const builds = what === 'shows' ? buildsScreenIcons(family) : buildsScreenCircles(family);

    return builds ? [family.kind] : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * The parts of a screen's entries' looks: per entry, an icon or nothing in place of its text and a circle
 * behind it, each a part of its own, on a device's screen and on an activity's, read by
 * `entryLookReadBy`. A circle stated `false` asks for nothing to be drawn, so every build reads it.
 */
function entryLooks(items: readonly RecipeScreenItem[], model: RecipeModel, called = 'screen item'): VersionTwoPart[] {
  return items.flatMap((item, at): VersionTwoPart[] => {
    // A channel's entry states no look of its own: it draws its label, `RecipeChannelEntry`.
    if (!('device' in item) || isChannelEntry(item)) return [];
    const shown = item.icon !== undefined ? `${called} ${at + 1}'s icon` : item.blank === true ? `${called} ${at + 1} showing nothing` : undefined;
    return [
      ...(shown === undefined ? [] : [{ what: shown, readBy: entryLookReadBy(model, 'shows') }]),
      ...(item.circle === undefined || item.circle === false ? []
        : [{ what: `${called} ${at + 1}'s circle`, readBy: entryLookReadBy(model, 'circle') }]),
      ...(item.colour === undefined ? [] : [{ what: `${called} ${at + 1}'s colour`, readBy: buttonColoursReadBy(model) }]),
    ];
  });
}

/** A field stated whole: one part, what it is called and who reads it. */
const entire = (what: string, readBy?: readonly BuildKind[]) =>
  (): readonly VersionTwoPart[] => [{ what, ...(readBy === undefined ? {} : { readBy }) }];

/** A field stated whole that no build has anything to read in, so none refuses it: one inert part, what it is called. */
const ignored = (what: string) => (): readonly VersionTwoPart[] => [{ what, inert: true }];

/** The double presses among a map's keys, each a part of its own: a double press is a gesture's alone. */
const doubles = (readBy?: readonly BuildKind[]) => (value: unknown): VersionTwoPart[] => ((value ?? []) as readonly RecipeKey[])
  .filter((key) => key.press === 'double')
  .map((key) => ({ what: `${key.key} key, pressed twice`, ...(readBy === undefined ? {} : { readBy }) }));

/**
 * **Who reads an activity's extra steps that send a command or pause**, at its start or its end: every document family's
 * build, the Harmony Touch's, whatever the document's model, and the build of a model whose compiled family builds
 * them, the Harmony One's and the Harmony 600, 650 and 700's, `buildsActivitySteps`. No build of a model whose compiled
 * family does not, the Harmony 300 and 350's among them, so theirs refuse a document stating one. Told by the family
 * and not by its kind, as an activity's own sequences are, `sequencesReadBy`.
 */
function activityStepsReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return family.kind === 'compiled' && buildsActivitySteps(family) ? EVERY_BUILD : DOCUMENTS;
  } catch (error) {
    if (error instanceof NoFamilyError) return DOCUMENTS;
    throw error;
  }
}

/**
 * **Who reads a channel**, an activity's step tuning one or a device's channel tuning, `asked` the registry's question
 * for the one or the other, `buildsChannelSteps` or `buildsChannelTuning`: every document family's build, the Harmony
 * Touch's, whatever the document's model, and the build of a model whose compiled family builds it, the Harmony One's
 * and the Harmony 600, 650 and 700's, which send a channel through the device's number sender, `shared/channels.ts`. No
 * build of a model whose compiled family does not, the Harmony 300 and 350's among them.
 */
function channelReadBy(model: RecipeModel, asked: (family: AnyFamily) => boolean): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return family.kind === 'compiled' && asked(family) ? EVERY_BUILD : DOCUMENTS;
  } catch (error) {
    if (error instanceof NoFamilyError) return DOCUMENTS;
    throw error;
  }
}

/**
 * **Who reads the screen an activity opens on**: every document family's build, the Harmony Touch's, and the build of a
 * model whose compiled family names the screens an activity of it opens on, `FamilyMaps.openingScreens`, the Harmony
 * One's and the Harmony 600, 650, 665 and 700's, unless the word is one of the screens its build does not open one on yet, `FamilyMaps.unbuiltOpeningScreens`,
 * which stops it as not built. A word the model has no screen of is the family's build's to refuse and the check's to
 * list as not on this model, not the guard's. Only the document families where no family serves the model.
 */
function opensOnReadBy(model: RecipeModel, value: unknown): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);
    const maps = family.kind === 'compiled' ? family.maps : undefined;
    const names = maps?.openingScreens !== undefined;
    const unbuilt = typeof value === 'string' && (maps?.unbuiltOpeningScreens ?? []).includes(value);

    return names && !unbuilt ? EVERY_BUILD : DOCUMENTS;
  } catch (error) {
    if (error instanceof NoFamilyError) return DOCUMENTS;
    throw error;
  }
}

/**
 * **Who reads the activity key an activity states**: the build of a model whose compiled family puts an activity on a
 * given key, `buildsActivityKeys`, the Harmony 600, 650, 665 and 700's; no other, and none where no family serves the
 * model. Told by the family and not by its kind, as the settings are.
 */
function activityKeysReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return buildsActivityKeys(family) ? COMPILED : [];
  } catch (error) {
    if (error instanceof NoFamilyError) return [];
    throw error;
  }
}

/**
 * **Who reads an activity's screen entry's label of its own**: every document family's build, the Harmony Touch's,
 * and the build of a model whose compiled family draws it, the Harmony One's and the Harmony 600, 650 and 700's,
 * `buildsActivityScreenLabels`; only the document families where no family serves the model. Told by the family and not
 * by its kind, as an activity's own sequences are, `sequencesReadBy`.
 */
function screenLabelsReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return family.kind === 'compiled' && buildsActivityScreenLabels(family) ? EVERY_BUILD : DOCUMENTS;
  } catch (error) {
    if (error instanceof NoFamilyError) return DOCUMENTS;
    throw error;
  }
}

/**
 * **Who reads an activity's extra step running one of its sequences**: every document family's build, the Harmony
 * Touch's, which lays the step out as the sequence's own commands and pauses, since its activity holds no step of any
 * kind but a command, a pause or a channel, `reference/architectures/harmony-touch/activities-and-buttons.md`; and the
 * build of a model whose compiled family builds both an activity's extra steps and its sequences, `buildsActivitySteps`
 * and `buildsSequences`, the Harmony One's and the Harmony 600, 650, 665 and 700's, which call a copy of the sequence's
 * list. Only the document families where no family serves the model, as an activity's other steps,
 * `activityStepsReadBy`.
 */
function sequenceStepsReadBy(model: RecipeModel): readonly BuildKind[] {
  try {
    const { family } = chooseByModel(model);

    return family.kind === 'compiled' && buildsActivitySteps(family) && buildsSequences(family) ? EVERY_BUILD : DOCUMENTS;
  } catch (error) {
    if (error instanceof NoFamilyError) return DOCUMENTS;
    throw error;
  }
}

/**
 * An activity's extra steps at its start or end, `which` naming them: its commands and pauses as one part, read by a
 * Touch's build and by the build of a model whose compiled family builds them, `activityStepsReadBy`; each step tuning
 * a channel a part of its own, read by a Touch's build and by the build of a model whose compiled family builds one,
 * `buildsChannelSteps`; and each step running a sequence a part of its own, read by a Touch's build and by the build
 * of a model whose compiled family builds it, `sequenceStepsReadBy`.
 */
const extraSteps = (which: string) => (value: unknown, model: RecipeModel): VersionTwoPart[] => {
  const steps = value as readonly RecipeActivityStep[];
  const runner = sequenceStepsReadBy(model);
  const running = steps.flatMap((step, at) => ('sequence' in step
    ? [{
      what: `step ${at + 1} ${which}, running the sequence ${step.sequence}`,
      readBy: runner,
    }]
    : []));
  const tuner = channelReadBy(model, buildsChannelSteps);
  const tuning = steps.flatMap((step, at) => ('channel' in step
    ? [{ what: `step ${at + 1} ${which}, tuning the channel ${step.channel} through ${step.device}`, readBy: tuner }]
    : []));
  const sending = steps.length - running.length - tuning.length;
  const parts = [...(sending > 0 ? [{ what: `steps ${which}`, readBy: activityStepsReadBy(model) }] : [])];

  return [...parts, ...running, ...tuning];
};

/**
 * **Every field version 2 adds, and which builds read it**. The one list the
 * reader takes its members of version 2 from, the guard of every build walks, `refuseUnbuiltFields`, and the toolkit's
 * check lists from, `unbuiltFields`.
 *
 * Two fields stand alone: the order an activity switches its devices on and off, and the screen it opens on. A double
 * press is a gesture's, since no key but a gesture has one. The highest ids given wait on nothing, since they change no
 * byte a remote receives, and neither does the document's own id, which changes only our record's.
 *
 * **What a Harmony Touch's build reads**, `touchSetupOfDocument` in `families/harmony-touch/recipemaps.ts`:
 * the settings; a device's timing in the members its composer writes, `TIMING_READ_BY_DOCUMENTS`, its being
 * always on, its channel tuning and its screen; an activity's opening screen, favourites, power order, extra steps, one
 * running a sequence laid out as its commands and pauses, sequences, a screen entry's label and a sequence named on its screen, and a double press,
 * which its gestures have. **What it does not**: the rest of a device's timing and power, a person's inputs and
 * states, a command's code, how it is sent and a command taken away, which its composer writes nothing of, and a
 * device key's double press, which no key of a device's map has. A definition's source is read by no build and refused by none,
 * since it changes no byte a remote receives.
 * The compiled families' builds read none of it yet, but for the two every build reads: an activity
 * switched off, which `takingPart` reads before any family builds, and an activity's mark of needing attention,
 * which changes no build; the remote's settings, which the build of a model whose family states them reads,
 * the Harmony One's and the Harmony 600, 650 and 700's among the compiled, `settingsReadBy`; an activity's own
 * sequences with a screen entry naming one, which the build of a model whose family builds them reads, the same two
 * families', `sequencesReadBy`; an activity's extra steps that send a command or pause, which the build of a model whose
 * family builds them reads, the same two families', `activityStepsReadBy`, and each of its steps running a sequence,
 * which those two families' builds read as the Touch's does, `sequenceStepsReadBy`, and each of its steps tuning a
 * channel, with a device's channel tuning, which the same two families' builds send through the device's number
 * sender, `channelReadBy`; a device's own screen of its
 * own commands, which the same two families' builds read, `deviceScreen`; an activity's screen entry's label of its
 * own, which the same two families' builds read, `screenLabelsReadBy`; each value of how a command is sent, read
 * by the build of a model whose family states it builds that value, `sendingReadBy`; and what a screen entry shows in
 * place of a text and the circle behind it, read by the build of a model whose family draws them, the Harmony One's
 * alone, `entryLookReadBy`, a circle stated `false` read by every build; and a device's input sent every
 * time, read by the build of a model whose family builds it, the Harmony One's, the 600, 650 and 700's, the 300 and
 * 350's and the Touch's, `alwaysSentInputReadBy`.
 */
/**
 * **The language a document is in where it states none**, English: the language a build writes the remote's fixed
 * words in, those that are no name a person gave, where the document states none, and the one every family's words
 * are complete in. A code of two lower case letters, as `Recipe.language` is.
 */
export const DEFAULT_LANGUAGE = 'en';

export const VERSION_TWO: readonly VersionTwoField[] = [
  {
    owner: 'document',
    member: 'settings',
    parts: (_value, model) => [{ what: 'settings', readBy: settingsReadBy(model) }],
  },
  { owner: 'document', member: 'highestIds', inert: true, parts: ignored('highest ids given') },
  // The document's own id changes no byte a remote receives but our record's, which every build that carries one
  // writes, so no build waits on anything to read it.
  { owner: 'document', member: 'id', inert: true, parts: ignored('id') },
  // A favourite channel's name: read by the build of a model whose family builds favourite channels, `favouritesReadBy`.
  // The Harmony Touch's writes it into the tuning device's favourites document, where its screens keep it; the Harmony
  // 300 and 350's has no screen to show it, so the document keeps it for the person and the build reads it by writing
  // nothing of it. Every other build refuses favourite channels whole, and a name with them.
  {
    owner: 'document',
    member: 'favourites',
    form: 'name',
    parts: (value, model) => (value as readonly RecipeFavourites[]).flatMap((one) => one.channels
      .filter((entry) => typeof entry !== 'string' && entry.name !== undefined)
      .map((entry) => ({
        what: `favourite channel ${favouriteChannel(entry)} of ${one.device}'s name`,
        readBy: favouritesReadBy(model),
      }))),
  },
  // The language of the remote's fixed words: English stated waits on nothing, and any other is read by the build of a
  // model whose family has the remote's words in it, `languageReadBy`, and is not built everywhere else.
  {
    owner: 'document',
    member: 'language',
    parts: (value, model) => (value === DEFAULT_LANGUAGE ? [] : [{ what: 'language', readBy: languageReadBy(model, value as string) }]),
  },
  {
    // The members the build of the document's model reads are its delays and its repeat count, each read by every build
    // that reads all of those stated; a member that build does not read is named by itself, so a refusal says which.
    owner: 'device', member: 'timing',
    parts: (value, model) => {

      const members = Object.keys(value as object);
      const own = members.filter((one) => timingReadByOwnFamily(model, one));
      const delays = own.filter((one) => !REPEAT_COUNTS.includes(one));
      const counts = own.filter((one) => REPEAT_COUNTS.includes(one));
      // The builds reading every one of `group`, so a build reading some of them is told apart by the named ones.
      const readingAll = (group: readonly string[]): readonly BuildKind[] => EVERY_BUILD
        .filter((kind) => group.every((one) => timingReadBy(model, one).includes(kind)));

      return [
        ...(delays.length > 0 ? [{ what: 'delays', readBy: readingAll(delays) }] : []),
        ...(counts.length > 0 ? [{ what: 'repeat count', readBy: readingAll(counts) }] : []),
        ...members
          .filter((one) => !own.includes(one))
          .map((one) => ({ what: one, readBy: timingReadBy(model, one) })),
      ];

    },
  },
  {
    // Always on is read by the Harmony Touch's build and by a compiled family's that keeps a device on, `buildsAlwaysOn`;
    // the catalogue's members by a compiled family's that composes them, `buildsStatedPower`, and by no other.
    owner: 'device', member: 'power',
    parts: (value, model) => {
      const members = Object.keys(value as object);
      const readBy = statedPowerReadBy(model);
      return [
        ...(members.includes('alwaysOn') ? [{ what: 'power', readBy: alwaysOnReadBy(model) }] : []),
        ...members.filter((one) => one !== 'alwaysOn').map((one) => ({ what: `power ${one}`, readBy })),
      ];
    },
  },
  // A person's inputs: read by a compiled family's build that composes them over the catalogue's, `buildsStatedInputs`;
  // every other build, the Harmony Touch's among them, reads the definition's inputs from the catalogue, so it refuses a
  // document stating them rather than build the definition's in their place.
  { owner: 'device', member: 'inputs', parts: (_value, model) => [{ what: 'inputs', readBy: statedInputsReadBy(model) }] },
  // A device's states: read by the same compiled builds, since the composer that takes a person's inputs plans the
  // states they set beside them, `inputPlan`, and by the Harmony Touch's, which writes them into the device's record;
  // every other build reads the definition's states, so it refuses a document stating them rather than build the
  // definition's in their place.
  { owner: 'device', member: 'states', parts: (_value, model) => [{ what: 'states', readBy: statedStatesReadBy(model) }] },
  // A device's input sent every time: read by the build of a model whose family builds it, `buildsAlwaysSentInput`;
  // stated false it is what every build does already, so it waits on nothing.
  {
    owner: 'device',
    member: 'alwaysSendInput',
    parts: (value, model) => (value === true
      ? [{ what: 'input sent every time', readBy: alwaysSentInputReadBy(model) }]
      : []),
  },
  // A device's channel tuning: read by a Touch's build and by the build of a model whose compiled family sends a channel
  // through the device's number sender, `buildsChannelTuning`.
  {
    owner: 'device',
    member: 'channelTuning',
    parts: (_value, model) => [{ what: 'channel tuning', readBy: channelReadBy(model, buildsChannelTuning) }],
  },
  { owner: 'device', member: 'screen', parts: deviceScreen },
  // A device's subscreens: read by the build of a model whose family builds one, `subscreensReadBy`; each
  // subscreen's entries are parts as the device's screen's are.
  {
    owner: 'device',
    member: 'subscreens',
    parts: (value, model, owner) => [
      { what: 'subscreens', readBy: subscreensReadBy(model) },
      ...subscreenColourParts(value as readonly RecipeSubscreen<RecipeDeviceScreenItem>[], model),
      ...(value as readonly RecipeSubscreen<RecipeDeviceScreenItem>[]).flatMap((subscreen) =>
        deviceEntryParts(subscreen.screen, model, (owner as { readonly name?: unknown } | undefined)?.name, `subscreen ${subscreen.name}'s item`)),
    ],
  },
  {
    // A command taken away is read by the build of a model whose family leaves it out, `removedCommandsReadBy`; every
    // other build refuses a document taking one away rather than send it. How a command is sent is one part per
    // value stated, each read by the build of a model whose family builds that value, `sendingReadBy`, so a refusal
    // names the value a family does not build.
    owner: 'device', member: 'commands',
    parts: (value, model) => Object.entries(value as Readonly<Record<string, RecipeCommand>>).flatMap(([name, command]) => [
      ...(command.code === undefined ? [] : [
        'learned' in command.code
          ? { what: `command ${name}'s code held as pulses`, readBy: learnedReadBy(model), command: name }
          : { what: `command ${name}'s code`, command: name },
      ]),
      ...SENDING_VALUES
        .filter((one) => command.sending?.[one] !== undefined)
        .map((one) => ({ what: `command ${name}'s ${one}`, readBy: sendingReadBy(model, one), command: name })),
      ...(command.removed === true
        ? [{ what: `command ${name}, taken away`, readBy: removedCommandsReadBy(model), command: name }]
        : []),
    ]),
  },
  { owner: 'device', member: 'keys', form: 'double', parts: doubles() },
  // Where a carried definition came from changes no byte a remote receives, so no build has anything to read in it.
  {
    owner: 'device',
    member: 'definition',
    form: 'source',
    inert: true,
    parts: (value) => ((value as RecipeDefinition).source === undefined ? [] : [{ what: 'definition\'s source', inert: true }]),
  },
  // Nor the release of the catalogue it was fetched at.
  {
    owner: 'device',
    member: 'definition',
    form: 'release',
    inert: true,
    parts: (value) => ((value as RecipeDefinition).release === undefined ? [] : [{ what: 'definition\'s release', inert: true }]),
  },
  // The library entry a device was copied from changes no byte a remote receives, so no build has anything to read in it.
  { owner: 'device', member: 'copiedFrom', inert: true, parts: ignored('library entry it was copied from') },
  // The screen an activity opens on: read by the build of a model whose compiled family names the screens it opens one
  // on, `opensOnReadBy`, as every document family's.
  {
    owner: 'activity',
    member: 'opensOn',
    parts: (value, model) => [{ what: 'opening screen', readBy: opensOnReadBy(model, value) }],
  },
  // The activity key an activity states, a place or none: read by the build of a model whose family puts an activity on
  // a given key, `activityKeysReadBy`.
  {
    owner: 'activity',
    member: 'activityKey',
    parts: (_value, model) => [{ what: 'activity key', readBy: activityKeysReadBy(model) }],
  },
  // An activity's own icon: read by the build of a model whose family draws it, and by that of a model with no place
  // for one, which draws nothing, `activityIconReadBy`; every other build refuses a document stating it rather than
  // draw the icon of its type in its place.
  {
    owner: 'activity',
    member: 'icon',
    parts: (_value, model) => [{ what: 'icon', readBy: activityIconReadBy(model) }],
  },
  { owner: 'activity', member: 'favourites', parts: entire('hold on the favourites', DOCUMENTS) },
  // The order an activity switches its devices on in: read by the Touch's build and by the build of a model whose
  // compiled family switches them on in it, `powerOrderReadBy`.
  {
    owner: 'activity',
    member: 'powerOrder',
    parts: (_value, model) => [{ what: 'power order', readBy: powerOrderReadBy(model) }],
  },
  { owner: 'activity', member: 'start', parts: extraSteps('at its start') },
  { owner: 'activity', member: 'end', parts: extraSteps('at its end') },
  // An activity's own sequences and a screen entry naming one: read by the Touch's build, and by a compiled family's
  // where the family builds them, `sequencesReadBy`.
  {
    owner: 'activity',
    member: 'sequences',
    parts: (_value, model) => [{ what: 'sequences', readBy: sequencesReadBy(model) }],
  },
  {
    owner: 'activity', member: 'screen', form: 'label',
    parts: (value, model) => ((value ?? []) as readonly RecipeScreenItem[]).flatMap((item, at) =>
      // A channel's label is part of the channel's entry, `channelEntryParts`.
      ('device' in item && !isChannelEntry(item) && item.label !== undefined ? [{ what: `screen item ${at + 1}'s label`, readBy: screenLabelsReadBy(model) }] : [])),
  },
  // What an activity's screen entry shows in place of a text, and a circle behind it: read by the build of
  // a model whose family draws them, `entryLookReadBy`. A circle stated false asks nothing to be drawn, so every build
  // reads it.
  {
    owner: 'activity', member: 'screen', form: 'shows',
    parts: (value, model) => entryLooks((value ?? []) as readonly RecipeScreenItem[], model)
      .filter((one) => !one.what.endsWith('circle') && !one.what.endsWith('colour')),
  },
  {
    owner: 'activity', member: 'screen', form: 'circle',
    parts: (value, model) => entryLooks((value ?? []) as readonly RecipeScreenItem[], model)
      .filter((one) => one.what.endsWith('circle')),
  },
  // An entry's button in a colour of its own: read by the build of a model whose family draws it, `buttonColoursReadBy`.
  {
    owner: 'activity', member: 'screen', form: 'colour',
    parts: (value, model) => entryLooks((value ?? []) as readonly RecipeScreenItem[], model)
      .filter((one) => one.what.endsWith('colour')),
  },
  {
    owner: 'activity', member: 'screen', form: 'sequence',
    parts: (value, model) => ((value ?? []) as readonly RecipeScreenItem[]).flatMap((item, at) =>
      ('sequence' in item ? [{ what: `screen item ${at + 1}, the sequence ${item.sequence}`, readBy: sequencesReadBy(model) }] : [])),
  },
  // An entry of an activity's screen opening a subscreen of the activity, and the subscreens: read by the build of a model
  // whose family builds one, `subscreensReadBy`; each subscreen's entries are parts as the activity's screen's are.
  {
    owner: 'activity', member: 'screen', form: 'subscreen',
    parts: (value, model) => subscreenEntryParts((value ?? []) as readonly RecipeScreenItem[], model, 'screen item'),
  },
  // An entry tuning a channel: read by the build of a model whose compiled family sends one through the device's number
  // sender, `channelEntriesReadBy`.
  {
    owner: 'activity', member: 'screen', form: 'channel',
    parts: (value, model) => channelEntryParts((value ?? []) as readonly RecipeScreenItem[], model, 'screen item'),
  },
  {
    owner: 'activity',
    member: 'subscreens',
    parts: (value, model) => [
      { what: 'subscreens', readBy: subscreensReadBy(model) },
      ...subscreenColourParts(value as readonly RecipeSubscreen[], model),
      ...(value as readonly RecipeSubscreen[]).flatMap((subscreen) => activityEntryParts(subscreen.screen, model, `subscreen ${subscreen.name}'s item`)),
    ],
  },
  { owner: 'activity', member: 'keys', form: 'double', parts: doubles(DOCUMENTS) },
  { owner: 'activity', member: 'enabled', parts: entire('switch', EVERY_BUILD) },
  { owner: 'activity', member: 'attention', parts: entire('attention mark', EVERY_BUILD) },
  // An activity's and a device's button in a colour of its own, its row on the menu: read by the build of a model whose
  // family draws it, `buttonColoursReadBy`.
  { owner: 'activity', member: 'colour', parts: (_value, model) => [{ what: 'colour', readBy: buttonColoursReadBy(model) }] },
  { owner: 'device', member: 'colour', parts: (_value, model) => [{ what: 'colour', readBy: buttonColoursReadBy(model) }] },
];

/**
 * The members of version 2 an owner takes, from `VERSION_TWO`: what the reader accepts beside the members of
 * version 1, so a member the reader takes is a member the guard walks. A form is a member of version 1 read otherwise
 * and gated where it is read, `formOfVersionTwo`.
 */
function versionTwoMembers(owner: VersionTwoField['owner']): string[] {
  return VERSION_TWO.filter((one) => one.owner === owner && one.form === undefined).map((one) => one.member);
}

/** Refuses a member of version 2 an owner states in a document of version 1, every one `VERSION_TWO` names. */
function gateVersionTwo(owner: VersionTwoField['owner'], value: Json, version: number, what: string): void {
  for (const member of versionTwoMembers(owner)) {
    if (value[member] !== undefined) ofVersionTwo(version, `${what} ${member}`);
  }
}

/**
 * **Every field of version 2 a recipe states**: the document's first, then the devices' and the
 * activities', each in the recipe's order and each owner's in the order of `VERSION_TWO`, each part with the kinds of
 * family whose build reads it. One walk for every question about them: every build refuses on the first its kind does
 * not read, `refuseUnbuiltFields`, and the toolkit's check lists those the build of the document's model does not
 * read, `unbuiltFields`. The toolkit's changes and `uses` do not ask it: they write and follow every field whatever a
 * build reads, so a person's choice is kept while the build catches up.
 */
export function versionTwoFields(recipe: Recipe): StatedField[] {
  const out: StatedField[] = [];
  const walk = (kind: VersionTwoField['owner'], value: object, owner: StatedFieldOwner, whose: string): void => {
    for (const field of VERSION_TWO.filter((one) => one.owner === kind)) {
      const stated = (value as Record<string, unknown>)[field.member];
      if (stated === undefined) continue;
      for (const part of field.parts(stated, recipe.model, value)) {
        out.push({
          field: field.member, owner, where: `${whose} ${part.what}`,
          ...(part.inert === true ? { inert: true } : {}), readBy: part.readBy ?? [],
          ...(part.command === undefined ? {} : { command: part.command }),
        });
      }
    }
  };
  walk('document', recipe, { document: true }, 'the remote\'s');
  for (const device of recipe.devices) walk('device', device, { device: device.name }, `the device ${device.name}'s`);
  for (const activity of recipe.activities) walk('activity', activity, { activity: activity.name }, `the activity ${activity.name}'s`);
  return out;
}

/**
 * **The fields of version 2 a recipe states that a build of `kind` does not read yet**, each with where it is, so
 * that what a document states is either in what is built or the reason nothing is: never left out, where
 * a configuration built without a person's timing would pass every check and send at the catalogue's pace. Empty for
 * every document of version 1.
 *
 * **Without `kind`, the build of the document's own model**, its family's kind as the registry chooses it, which is
 * what the toolkit's check asks; a model no family serves has no build, so every stated field is listed for it.
 */
export function unbuiltFields(recipe: Recipe, kind?: BuildKind): StatedField[] {
  const reader = kind ?? kindOfModel(recipe.model);
  return versionTwoFields(recipe).filter((one) => one.inert !== true && (reader === undefined || !one.readBy.includes(reader)));
}

/** The kind of the family that builds for a model, or undefined where none serves it. */
function kindOfModel(model: RecipeModel): BuildKind | undefined {
  try {
    return chooseByModel(model).family.kind;
  } catch (error) {
    if (error instanceof NoFamilyError) return undefined;
    throw error;
  }
}

/**
 * **Refuse a build of a recipe that states a field a build of `kind` does not read yet**, as a function not built,
 * `route` naming the build and the field the refusal: `buildFromRecipe for the device Television's
 * delays`. Called first by every function that builds from a recipe, the one build, each family's `fromRecipe`, the
 * composers of a setup and the Harmony Touch's builder, each saying which kind of family's build it is, so that no
 * route to a configuration or a set of documents passes one by, and a field the Touch's build reads still stops a
 * compiled family's.
 */
export function refuseUnbuiltFields(recipe: Recipe, route: string, kind: BuildKind): void {
  const unbuilt = unbuiltFields(recipe, kind)[0];
  if (unbuilt !== undefined) notBuilt(`${route} for ${unbuilt.where}`);
}

/** A device key, `RecipeDevice.key`. */
export interface RecipeDeviceKey {
  readonly place: number;
  readonly press?: 'short' | 'long';
}

/** One device's part in an activity: the input it is switched to, by the catalogue's name, and its roles. */
export interface RecipeActivityDevice {
  readonly device: string;
  readonly input?: string;
  readonly roles: readonly ActivityRoleName[];
}

/**
 * A command entry of a screen list: a device's command, by the device's name and the command's, and in version 2 what
 * the entry shows and what stands behind it, two separate things.
 *
 * * **What it shows**: a text, `label`, absent for the label its device's own screen gives the command or the command's
 *   own name; an icon, `icon`, by its name in Material Design Icons as an activity's icon is named; or
 *   nothing, `blank`. One of the three: a text and an icon together, or either beside `blank`, is what the check lists
 *   and a build refuses, since an entry on a Harmony One's screen has no room for both.
 * * **What stands behind it**: a colour circle, `circle`, one of the four colour keys' colours by its name, which each
 *   family shades as its screens draw that key, or a colour written `#rrggbb`; `false` for none.
 *
 * Left out, each is its default, `screenEntryLook`: a colour key is its circle with its word on it, a symbol key its
 * symbol with no word and no circle, every other entry its text.
 */
export interface RecipeScreenCommand {
  readonly device: string;
  readonly command: string;
  readonly label?: string;
  readonly icon?: string;
  readonly blank?: true;
  readonly circle?: string | false;
  /**
   * **The colour of the entry's button**, written `#rrggbb`: the box it is drawn on, where the remote draws every entry
   * of a screen in its kind's one colour. Absent is that colour. A circle stands on it as on any box.
   */
  readonly colour?: string;
}

/**
 * **The colour keys a screen entry may be, by the word a catalogue names each command**: what a colour
 * circle behind an entry may be named by, and the commands whose entry is its circle with its word on it unless the
 * document says otherwise. A family shades each as its own screens draw that key, `OneChoices.colourButtons` on the
 * Harmony One.
 */
export const SCREEN_COLOUR_KEYS = ['red', 'green', 'yellow', 'blue'] as const;

/** One of the four colour keys by its name, `SCREEN_COLOUR_KEYS`. */
export type ScreenColourKey = typeof SCREEN_COLOUR_KEYS[number];

/**
 * **The symbol keys a screen entry may be, and the icon each shows**: the four symbols of a games
 * console's pad, by the word a catalogue names each command, each with the icon of Material Design Icons that is its
 * symbol. An entry of one shows its symbol, with no word and no circle, unless the document says otherwise.
 */
export const SCREEN_SYMBOL_KEYS: Readonly<Record<string, string>> = {
  triangle: 'triangle-outline',
  circle: 'circle-outline',
  cross: 'close',
  square: 'square-outline',
};

/**
 * **What a screen entry shows and what stands behind it, its defaults filled in**: `shows` the text, the
 * icon by its name, or nothing; `circle` a colour key by name or a `#rrggbb`, absent for none. `label` is the text a
 * build draws where the entry shows one, the label its own or its device's screen gives, `activityEntryLabel`.
 */
export interface ScreenEntryLook {
  readonly shows: { readonly text: string } | { readonly icon: string } | 'nothing';
  readonly circle?: string;
}

/**
 * **An entry's look with its defaults filled in**, the one reading of the four members: what it states,
 * and where it states nothing, the default of the command it sends. **A colour key**, a command named as one of
 * `SCREEN_COLOUR_KEYS` is, compared without case, is its circle with its word on it; **a symbol key**, one of
 * `SCREEN_SYMBOL_KEYS`, its symbol with no word and no circle; every other entry its text with nothing behind it. What
 * shows and what stands behind are defaulted apart, so a colour key showing an icon keeps its circle and one stating no
 * circle keeps its word.
 *
 * A family draws what it can of it: one that draws text alone draws the text and refuses a stated icon or circle as not
 * built, `Family.buildsScreenIcons` and `Family.buildsScreenCircles`; a default it cannot draw is not stated, so it draws
 * the text.
 */
export function screenEntryLook(
  entry: Pick<RecipeScreenCommand, 'command' | 'label' | 'icon' | 'blank' | 'circle'>,
  label: string,
): ScreenEntryLook {

  const key = entry.command.trim().toLowerCase();
  const colour = SCREEN_COLOUR_KEYS.find((one) => one === key);
  const symbol = Object.hasOwn(SCREEN_SYMBOL_KEYS, key) ? SCREEN_SYMBOL_KEYS[key] : undefined;

  // What it shows: the icon or nothing stated, a text stated, and only where it states none of them its default.
  let shows: ScreenEntryLook['shows'] = { text: label };

  if (entry.icon !== undefined) shows = { icon: entry.icon };
  else if (entry.blank === true) shows = 'nothing';
  else if (entry.label === undefined && symbol !== undefined) shows = { icon: symbol };

  // What stands behind it, apart: the circle stated, none where `false` says so, and otherwise a colour key's own.
  const circle = entry.circle === undefined ? colour : entry.circle === false ? undefined : entry.circle;

  return circle === undefined ? { shows } : { shows, circle };

}

/**
 * **Why a screen entry's look cannot be built as stated, or undefined**: a text and an icon together, or either beside
 * `blank`, since an entry shows one of the three. The one judgement the check and a build both ask, in the
 * same words.
 */
export function screenEntryLookRefusal(entry: Pick<RecipeScreenCommand, 'label' | 'icon' | 'blank'>): string | undefined {

  const shown = [
    ...(entry.label === undefined ? [] : ['a text']),
    ...(entry.icon === undefined ? [] : ['an icon']),
    ...(entry.blank === true ? ['nothing'] : []),
  ];

  if (shown.length < 2) return undefined;

  return `states ${shown.join(' and ')} to show, and an entry shows one of a text, an icon or nothing`;

}

/**
 * One item of an activity's working screen: a device's command by the label that device's own screen
 * draws it under, or a sequence, Logitech's "sequence" of MyHarmony, by the name of one of the activity's own,
 * `RecipeActivity.sequences`. **A sequence is written by its commands and in no other form**: its steps name a
 * device's command and never a key, so a document moved to another model means the same commands. Or a channel tuned
 * through a device, `RecipeChannelEntry`. Version 2.
 */
export type RecipeScreenItem =
  | RecipeScreenCommand
  | { readonly sequence: string }
  | RecipeSubscreenEntry
  | RecipeChannelEntry;

/**
 * **An entry of an activity's screen, or of one of its subscreens, that tunes a channel through a device**: the
 * channel's digits as text, a leading zero kept, tuned the way the device's channel tuning says, as a channel step at an
 * activity's start does, `RecipeChannelStep`, and drawn under `label`, the channel itself where none is given. Not on a
 * device's own screen, whose entries are that device's commands.
 *
 * **Why it exists**: the Harmony One and the Harmony 600, 650, 665 and 700 take no favourite channels in a document,
 * `unwrittenFavourites`, and a person puts channels on a page of their own instead, a subscreen; a takeover of a setup
 * holding favourites makes each one such an entry, `finishTakeover`. Built by a model whose compiled family sends a
 * channel through the device's number sender, `shared/channels.ts`. Version 2.
 */
export interface RecipeChannelEntry extends RecipeChannelStep {
  readonly label?: string;
}

/** Whether a screen entry tunes a channel, `RecipeChannelEntry`. */
export function isChannelEntry(item: unknown): item is RecipeChannelEntry {
  return typeof item === 'object' && item !== null && 'channel' in item;
}

/** **The label an entry tuning a channel draws**: its own, and the channel's digits where it states none. */
export function channelEntryLabel(entry: RecipeChannelEntry): string {
  return entry.label ?? entry.channel;
}

/**
 * **An entry that opens a subscreen**, by the subscreen's name among its owner's subscreens, `RecipeSubscreen`: drawn
 * under that name, it opens the subscreen, and the subscreen's first entry goes back to the screen the entry sits on. One shape on
 * every model, the model's family saying what its build makes of it, `buildsSubscreens`. Version 2.
 */
export interface RecipeSubscreenEntry {
  readonly subscreen: string;
}

/** One entry of a device's own screen: one of the document's commands, or an entry opening one of the device's subscreens. */
export type RecipeDeviceScreenItem = RecipeScreenCommand | RecipeSubscreenEntry;

/**
 * **A subscreen on a device's or an activity's screen**, so a device or an activity with many commands
 * is organised by kind rather than paged through: its name, which the entry opening it draws, and its entries in
 * order, stated as the owner's screen states its own, a device's commands on a device's subscreen and, on an activity's,
 * a command of any of its devices or one of its sequences. An entry of a subscreen may open another subscreen. **Each subscreen is
 * opened by exactly one entry**, on the owner's screen or on a subscreen opened from it, so it has one way back; a subscreen
 * nothing opens, or opened twice, or only from within itself, is refused by the check and the build alike,
 * `subscreenRefusals`. Named once among its owner's subscreens. Version 2.
 */
export interface RecipeSubscreen<Item = RecipeScreenItem> {
  readonly name: string;
  readonly screen: readonly Item[];
  /**
   * **The subscreen's own background colour**, written `#rrggbb`. Left out, the Harmony 600, 650, 665 and 700 derive one
   * from the screen it opens from, a shade of the device's or the activity's colour, and the Harmony One draws the
   * background of the screen above; built on those five, `Family.buildsSubscreenColours`, and refused as not built on
   * every other model.
   * Version 2.
   */
  readonly colour?: string;
}

/**
 * **Every entry of an owner's screen and of its subscreens**, each with the subscreen it sits on, undefined for the owner's own
 * screen: the one walk that finds a command wherever a person put it.
 */
export function screenAndSubscreenEntries<Item>(
  owner: { readonly screen?: readonly Item[]; readonly subscreens?: readonly RecipeSubscreen<Item>[] },
): { readonly item: Item; readonly subscreen: string | undefined; readonly at: number }[] {

  const own = (owner.screen ?? []).map((item, at) => ({ item, subscreen: undefined, at }));
  const paged = (owner.subscreens ?? []).flatMap((one) => one.screen.map((item, at) => ({ item, subscreen: one.name, at })));

  return [...own, ...paged];

}

/**
 * **Why an owner's subscreens cannot be built as stated**, one sentence per subscreen, none where they can: a subscreen no entry opens,
 * one opened by more than one entry, whose way back would be one of them, and one opened only from within itself or
 * from another subscreen nothing reaches from the owner's screen, which has no way back to it. The one judgement the check
 * and a build both ask, in the same words. An entry naming no subscreen of the owner is the reader's to refuse.
 */
export function subscreenRefusals<Item>(
  owner: { readonly screen?: readonly Item[]; readonly subscreens?: readonly RecipeSubscreen<Item>[] },
): { readonly subscreen: string; readonly message: string }[] {

  const subscreens = owner.subscreens ?? [];
  const opens = (items: readonly Item[]): string[] => items.flatMap((item) => (isSubscreenEntry(item) ? [item.subscreen] : []));
  const openers = new Map(subscreens.map((one) => [one.name, [] as (string | undefined)[]]));

  for (const item of opens(owner.screen ?? [])) openers.get(item)?.push(undefined);
  for (const one of subscreens) for (const item of opens(one.screen)) openers.get(item)?.push(one.name);

  // What the owner's screen reaches, subscreen by subscreen, through the entries that open them.
  const reached = new Set<string>();
  let next = opens(owner.screen ?? []);
  while (next.length > 0) {
    const fresh = next.filter((name) => !reached.has(name));
    fresh.forEach((name) => reached.add(name));
    next = fresh.flatMap((name) => opens(subscreens.find((one) => one.name === name)?.screen ?? []));
  }

  return subscreens.flatMap((one) => {

    const by = openers.get(one.name) ?? [];

    if (by.length === 0) return [{ subscreen: one.name, message: `the subscreen ${one.name} is opened by no entry, so nothing on the remote reaches it` }];
    if (by.length > 1) return [{ subscreen: one.name, message: `the subscreen ${one.name} is opened by ${by.length} entries, and a subscreen goes back to the one screen that opens it` }];
    if (!reached.has(one.name)) return [{ subscreen: one.name, message: `the subscreen ${one.name} is opened only from within itself, so it has no way back to the screen` }];

    return [];

  });

}

/** Whether a screen entry opens a subscreen, `RecipeSubscreenEntry`. */
export function isSubscreenEntry(item: unknown): item is RecipeSubscreenEntry {
  return typeof item === 'object' && item !== null && 'subscreen' in item;
}

/**
 * One step of a version 2 sequence: a device's command by the device's name and the command's, or a pause in
 * tenths of a second, as the toolkit's `SequenceStep` counts a pause.
 */
export type RecipeCommandStep = { readonly device: string; readonly command: string } | { readonly pause: number };

/**
 * A named sequence an activity owns: its id in the document, which the toolkit gives it as it gives a device's,
 * its name, and its steps, at least one of them sending a command. A step sends to any device of the document, and on
 * the remotes that keep a step to the activity's own devices that is their family's refusal, `stepsOutsideTheActivity`;
 * a key, a screen item and an extra step of the same activity name it. Version 2.
 */
export interface RecipeSequence {
  readonly id?: string;
  readonly name: string;
  readonly steps: readonly RecipeCommandStep[];
}

/**
 * One step an activity takes at its start or its end beyond what its devices need anyway: a device's command, a
 * pause in tenths of a second, one of the activity's sequences by its name, or a channel tuned through a device,
 * `RecipeChannelStep`. The first three are the toolkit's `ActivityStep`'s; the channel is the document's alone, since
 * the toolkit's step has no channel. Devices by name, since the recipe names a device by its name underneath. Version 2.
 */
export type RecipeActivityStep = RecipeCommandStep | { readonly sequence: string } | RecipeChannelStep;

/**
 * A channel tuned through a device of the document as a step at an activity's start or its end: the channel's digits
 * **as text**, so a leading zero survives, as a favourite channel's does, and the device tunes it the way its channel
 * tuning says. A step of the activity's own and never of a sequence: a Harmony Touch, the one remote whose documents
 * were measured holding one, keeps a channel step among an activity's start steps, and its engine skips a sequence's
 * step of any kind but a command or a pause, `reference/architectures/harmony-touch/activities-and-buttons.md`. Version 2.
 */
export interface RecipeChannelStep {
  readonly device: string;
  readonly channel: string;
}

/**
 * **The steps of an activity that send to a device the activity does not use**, one refusal per step, in the words a
 * family's check lists it with and its build refuses it with: a step of one of its sequences, owned by the sequence and
 * the step, and a step at its start or its end, owned by the activity.
 *
 * **Asked by the families whose remote keeps the rule**, the Harmony Touch's and the Harmony 300 and 350's, and by no
 * other. The reader takes such a step from every model, since whether a remote takes it is the model's to say: on the
 * remotes with subscreens, the Harmony One and the Harmony 600, 650, 665 and 700, a sequence is a list of codes and a
 * screen entry already sends a command of any device of the document, so a step does too. On the Harmony Touch, which
 * is given its activities as documents, whether its firmware takes a step to a device outside the activity is not
 * read, and the Harmony 300 and 350 have no subscreen to send to any device from either.
 */
export function stepsOutsideTheActivity(recipe: Recipe): BuildRefusal[] {

  const model = recipe.model.name;
  const refused: BuildRefusal[] = [];

  for (const activity of recipe.activities) {

    const used = new Set(activity.devices.map((one) => one.device));
    // The device a step sends to where the activity does not use it, a command or a channel tuned through it alike.
    const outside = (step: RecipeActivityStep): string | undefined =>
      ('device' in step && !used.has(step.device) ? step.device : undefined);
    const words = (at: string, device: string): string =>
      `${at} sends to ${device}, which is not one of the activity's devices, `
        + `and on a ${model} a step sends only to a device of its own activity`;

    for (const sequence of activity.sequences ?? []) {
      sequence.steps.forEach((step, k) => {

        const device = outside(step);
        if (device === undefined) return;

        refused.push({
          owner: {
            activity: activity.name,
            sequence: sequence.name,
            step: k,
          },
          code: 'not-on-this-model',
          message: words(`activity ${activity.name}'s sequence ${sequence.name}'s step ${k + 1}`, device),
        });
      });
    }

    for (const when of ['start', 'end'] as const) {
      (activity[when] ?? []).forEach((step, k) => {

        const device = outside(step);
        if (device === undefined) return;

        refused.push({
          owner: {
            activity: activity.name,
          },
          code: 'not-on-this-model',
          message: words(`activity ${activity.name}'s ${when} step ${k + 1}`, device),
        });
      });
    }
  }

  return refused;

}

/**
 * One activity: its name, MyHarmony's type, its devices, and its working screen's items in order, which
 * a person chooses and the compile does not derive. Absent or empty is a screen with no item.
 */
export interface RecipeActivity {
  /** The activity's id in this document, as `RecipeDevice.id` is a device's. */
  readonly id?: string;
  readonly name: string;
  readonly type: string;
  /**
   * The devices it uses. **None is allowed and kept**: an activity with no device stays in the document,
   * and every build and sync leaves it out and says so, `leftOutBecause`, until a device is added.
   */
  readonly devices: readonly RecipeActivityDevice[];
  readonly screen?: readonly RecipeScreenItem[];
  /**
   * **This activity's map, whole**: every key the model has for it with what it does, a command, a sequence or nothing,
   * as the toolkit writes it when the activity is made and a person changes it. A key left out does nothing.
   */
  readonly keys?: readonly RecipeKey[];
  /**
   * The screen the activity opens on, by the word the model's family names it by; absent is the family's
   * default. Which words there are is the family's to say, so this reader takes any. Version 2.
   */
  readonly opensOn?: string;
  /**
   * **The activity key that starts it**, on a model with activity keys: the key's place among the model's activity
   * keys, counted from 0 in the order its capabilities list them by their printed names, `ModelProperties.activityKeys`,
   * as a device key's place is counted, `RecipeDeviceKey.place`; or `'none'`, on no activity key, started from the list
   * alone. **Absent is the default of its type**: the key the model's family puts an activity of that type on,
   * `CommonChoices.activityKeys`, unless an activity taking part states that key, `activityKeyHolders`. One activity per
   * key: the reader refuses two activities stating the same key, and the toolkit takes a key off the activity that held
   * it. Version 2.
   */
  readonly activityKey?: number | 'none';
  /**
   * The activity's own icon, by its name in Material Design Icons, the set the builds draw from, `television-play`:
   * it wins over the icon of the activity's type. Absent is the type's. The name is held to the set by the toolkit's
   * check, where the set was supplied, and not by this reader, which loads with no icon list. Version 2.
   */
  readonly icon?: string;
  /**
   * Whether this activity shows the favourite channels, at most one activity of a document saying true. A favourite
   * belongs to the device whose codes tune it, and the activity shows those of the device it changes channels with,
   * its `ChannelChanging` role, so the mark shows nothing while the activity has no such device, and nothing while it
   * is switched off or uses no device, since a build leaves it out. Absent and false alike leave this activity showing
   * none, and no rule gives them to another. Version 2.
   */
  readonly favourites?: boolean;
  /**
   * The order the activity switches its devices on and off in, by their names: every device of the activity once.
   * Absent is the family's default. Version 2.
   */
  readonly powerOrder?: readonly string[];
  /**
   * Extra steps when the activity starts; absent is none. Version 2.
   */
  readonly start?: readonly RecipeActivityStep[];
  /**
   * Extra steps when the activity ends; absent is none. Version 2.
   */
  readonly end?: readonly RecipeActivityStep[];
  /**
   * The activity's own sequences, each named once within it. Version 2.
   */
  readonly sequences?: readonly RecipeSequence[];
  /**
   * The activity's subscreens, each opened by an entry of its screen or of another of its subscreens, with a
   * way back. Absent is none. Version 2.
   */
  readonly subscreens?: readonly RecipeSubscreen[];
  /**
   * **Switched off**: stated only as `false`, since an activity is on unless it says otherwise, and a
   * field stating what holds anyway is said by leaving it out. A person switches an activity off on purpose, to keep it
   * in the document without giving it to the remote: every build leaves it out, `takingPart`, before any family builds,
   * and says which it left out. Kept apart from everything else about the activity, so switching it on again gives back
   * the activity it was, under the same id. Version 2.
   */
  readonly enabled?: false;
  /**
   * **Needs attention**: why a change may have left the activity in a state the person does not want,
   * one reason or more, each as data an application words itself, `RecipeAttention`. **Stored, because it cannot be
   * worked out again**: once a device is removed, nothing left in the document says what the activity's keys did with
   * it. It changes no build: an activity needing attention is built and synced as it is, since it is never invalid. The
   * toolkit sets it when a device the activity used is removed, and an application clears it by one call. Version 2.
   */
  readonly attention?: readonly RecipeAttention[];
  /**
   * **The colour of the activity's button**, written `#rrggbb`: its row on the activity menu, drawn as a box in that
   * colour where the remote draws every activity's row in one colour. Absent is that one colour, the look's. Built on
   * the Harmony One, `Family.buildsButtonColours`, and refused as not built on every other model. Version 2.
   */
  readonly colour?: string;
}

/**
 * One reason an activity needs attention, `RecipeActivity.attention`: what happened, the device it happened to by the
 * name it had, the keys it changed, and a sentence in English for a person. **What happened** is one of two:
 *
 * * `device-removed`: a device the activity used was removed from the document;
 * * `marked`: an application marked it for a reason of its own, whose sentence is `message` alone.
 *
 * **`keys` absent means the keys are not known**: where the model's maps are not built yet, or a device's commands
 * cannot be read, nothing says what the activity's keys did. **An empty list means none changed**: the activity used
 * the device and is marked all the same, since a removal of a device it used is worth a person's look.
 */
export interface RecipeAttention {
  readonly happened: 'device-removed' | 'marked';
  /**
   * The device, by the name it had when it was removed: one removed has no id left to name it by, and a device added
   * later under that name is another device, so a rename never follows into this field.
   */
  readonly device?: string;
  readonly keys?: readonly RecipeAttentionKey[];
  readonly message: string;
}

/**
 * One press of an activity's key whose answer the removal changed, every press of the activity and not only those that
 * sent the removed device's commands: what it did before, `was`, and what it does after, `now`, each nothing, a command
 * of a device by that device's name, or a sequence by its name. `was` records what was, a device that is gone among
 * it, and is never rewritten; `now` names what is, so a device named there that is renamed later is followed into it.
 */
export interface RecipeAttentionKey {
  readonly key: string;
  readonly press: RecipePress;
  readonly was: RecipeKeyAction;
  readonly now: RecipeKeyAction;
}

/**
 * **Why a build leaves an activity out**, a closed list an application words itself:
 *
 * * `switched-off`: a person switched it off, `RecipeActivity.enabled`;
 * * `no-device`: it uses no device, so there is nothing for it to switch on, put on an input or send a key to. **No
 *   device, no activity**: it is left out as a switched off one is, on every model, and never refused, since an
 *   activity is never invalid.
 *
 * An activity both switched off and with no device is left out as `switched-off`, the person's own choice, which is
 * what switching it on again would answer first.
 */
export type LeftOutReason = 'switched-off' | 'no-device';

/**
 * An activity a build left out: its id where it has one, its name, and why, `LeftOutReason`.
 */
export interface LeftOutActivity {
  readonly id?: string;
  readonly name: string;
  readonly reason: LeftOutReason;
}

/**
 * **The activity that shows the favourite channels**: its index among `activities`, or -1 where none does.
 * A favourite belongs to the device whose codes tune it, and an activity shows the favourites of the device it changes
 * channels with; a model that shows them on one activity shows them on the one the document marks,
 * `RecipeActivity.favourites`, while that activity still has a device changing channels. **No rule chooses another**:
 * an activity unmarked, switched off, removed or without the device leaves no activity showing them until the person
 * marks one, since another activity changes channels with another device. The one reading of the mark, for the
 * toolkit's changes and the builds alike, each asking it of the activities that take part.
 */
export function favouritesShownBy(activities: readonly RecipeActivity[]): number {
  const marked = activities.findIndex((one) => one.favourites === true);
  if (marked < 0) return -1;

  return changesChannels(activities[marked]!) ? marked : -1;

}

/**
 * Whether an activity has a device changing channels, the one whose favourites it shows.
 */
export function changesChannels(activity: RecipeActivity): boolean {
  return activity.devices.some((used) => used.roles.includes('ChannelChanging'));
}

/**
 * **What a family's build refuses in a document that only the person can settle**, as the family states it, so the
 * toolkit's `check` lists it and the build refuses it in the same words: a device's key that leaves another device's
 * long press alone, an activity's screen showing a command its device's own screen does not, favourite channels a
 * family writes none of. `owner` is what it concerns, by the document's name for it, and `code` how `check` codes it,
 * `invalid` for what makes no sense on the model as stated, `not-on-this-model` for what the model cannot do,
 * `not-built` for what its build does not do yet, and `over-limit`
 * for what is more than the model takes, such as a sequence too large for its action queue. **The two are kept
 * apart because an application acts on them differently**: what a model cannot do it never offers on that model, and
 * what is not built yet it may offer later, so a family says `not-built` only of what a later build could take.
 * **A sequence** is named by its activity and its name within it, and `step`, counted from 0, where the refusal is of one step of it. **A device's favourite channels** are
 * named by the device, and `favourite`, counted from 0, where the refusal is of one channel of them. **A label of a
 * device's own page** is named by the device and `item`, the entry of its stated screen counted from 0, or `command`,
 * the command whose name the page draws where the device states no screen.
 *
 * **A note stops nothing**, `severity: 'note'`, and is what the family says of the document beside its refusals: that
 * a rule could not be judged, `names-not-judged`, since judging draws and the codec was supplied nothing to draw with,
 * or that the document builds and leaves something out the person may not mean to, `unfinished`. Absent is an error.
 */
export interface BuildRefusal {
  readonly owner:
    | { readonly device: string }
    | { readonly device: string; readonly item: number }
    | { readonly device: string; readonly command: string }
    | { readonly device: string; readonly subscreen: string; readonly item?: number }
    | { readonly activity: string }
    | { readonly activity: string; readonly subscreen: string; readonly item?: number }
    | { readonly favourites: string; readonly favourite?: number }
    | { readonly activity: string; readonly sequence: string; readonly step?: number }
    | 'document';
  readonly code:
    | 'invalid'
    | 'not-on-this-model'
    | 'not-built'
    | 'over-limit'
    | 'names-not-judged'
    | 'unfinished';
  readonly severity?: 'note';
  readonly message: string;
}

/**
 * **Why every build leaves this activity out**, or undefined where it takes part: switched off first, then
 * no device. The one judgement of it, read by `takingPart` before any family builds and by the toolkit wherever it asks
 * which activities a remote is given, its limit on activities among them, so a build, a sync, the check and a change
 * always agree on which activities count.
 */
export function leftOutBecause(activity: RecipeActivity): LeftOutReason | undefined {
  if (activity.enabled === false) return 'switched-off';
  if (activity.devices.length === 0) return 'no-device';
  return undefined;
}

/**
 * **The document as every build reads it**: the activities that take no part taken out, and which
 * they were and why, `leftOutBecause`: those switched off and those that use no device. The one place either is
 * judged for a build, called before any family builds by `recipeToBuild`, so no family's build meets an activity left
 * out and each family's build reads both without knowing it. A family's own refusal of an activity with no device, the
 * Harmony Touch's and the Harmony 350's composers have one each, is therefore never met on this path. **What names an
 * activity goes with it**, which is only what the activity holds itself, its keys, screen, sequences and steps, and its
 * hold on the favourite channels: nothing else in a document names an activity, so a family places the favourites by
 * its own rule among the activities left, as it does for a document where none holds them. An activity switched on
 * again, or given a device again, is the same activity under the same id, since the document kept it whole; what a
 * family numbers by position, a compiled configuration's activities, follows the activities left, as it would had the
 * document never held the one left out.
 */
export function takingPart(recipe: Recipe): { readonly recipe: Recipe; readonly leftOut: readonly LeftOutActivity[] } {
  const leftOut = recipe.activities.flatMap((one): LeftOutActivity[] => {
    const reason = leftOutBecause(one);
    return reason === undefined ? [] : [{ ...(one.id === undefined ? {} : { id: one.id }), name: one.name, reason }];
  });
  if (leftOut.length === 0) return { recipe, leftOut };
  return { recipe: { ...recipe, activities: recipe.activities.filter((one) => leftOutBecause(one) === undefined) }, leftOut };
}

/**
 * **What a route to a build builds from**: a field of version 2 the build of `kind` does not read refused as not built,
 * `refuseUnbuiltFields`, then the activities that take no part left out, `takingPart`. Called first by every function that
 * builds from a recipe, so a route reached past `buildFromRecipe`, by this repository's scripts and tests, builds what
 * the one build builds; only the one build says which activities it left out, since what the others return has no
 * place to say it.
 */
export function recipeToBuild(recipe: Recipe, route: string, kind: BuildKind): Recipe {
  refuseUnbuiltFields(recipe, route, kind);
  return takingPart(recipe).recipe;
}

/**
 * One device's favourite channels, in the order of the remote's favourite keys: the device by its setup
 * name, and each channel as **text**, because Logitech's service holds a channel as text and a leading
 * zero is a channel of its own ("07" is not "7"), `reference/logitech/service.md`, "Button maps". A digit,
 * a dot or a dash only, the characters MyHarmony's favourites screen reads a channel number for.
 *
 * **A channel is its text, or the text with a name**, `{ channel, name }`: the name a person gave it, which a remote
 * with a screen may show beside it and one without keeps in the document alone. The one shape for every model, since
 * a favourite is the same thing on each, `reference/how-a-harmony-works.md`, "A favourite channel is a screen button,
 * and the channel is text": a device, the channel it tunes, a name and an order. `favouriteChannel` reads either form.
 *
 * **An empty list states that the device has none**, which is not the same as stating nothing: a remote that keeps its
 * favourites in documents of its own, the Harmony Touch, is given documents holding none for an empty list, and keeps
 * the ones it holds where the device's favourites are not stated at all. A build whose configuration holds no
 * favourite it was not given, every compiled family's, builds an empty list as it builds none.
 *
 * **Built for the Harmony 300, 350 and Touch**, the 300 and 350 composing them onto the device's map with no screen to
 * show a name on, the Touch writing them into its three favourites documents. Every other family's build refuses a
 * recipe that states a channel, since none of them writes a favourite channel, rather than build a configuration
 * without what the recipe asked for, and `check` lists them for those models from the same rule,
 * `Family.buildRefusals`; an empty list asks for nothing and is refused by none.
 */
export interface RecipeFavourites {
  readonly device: string;
  readonly channels: readonly (string | { readonly channel: string; readonly name?: string })[];
}

/** **A favourite channel's text**, whichever form `RecipeFavourites.channels` holds it in. */
export function favouriteChannel(entry: RecipeFavourites['channels'][number]): string {
  return typeof entry === 'string' ? entry : entry.channel;
}

/** A recipe. The activities are in the order the activity menu lists them. */
export interface Recipe {
  /**
   * The version of the recipe's format, a whole number from 1; absent is 1. It moves when a field changes meaning,
   * so that a document saved by an older application is brought up on opening rather than misread.
   */
  readonly version?: number;
  /**
   * **The document's own id**, made when a document is created, `recipe.create`, and by a takeover, which creates one,
   * and kept through every change: what our record names the document by, so an application finds the document a
   * configuration on a remote was built from among those it keeps, and tells it from one changed since, `matchRecord`.
   * A document moved to another model is a new document and takes a new id; a copy into a document keeps the target's.
   * Absent in a document written by hand, which `recipe.open` leaves without one, since an id given on opening would be
   * another each time the same file is opened, and two builds of one document would then differ. No build reads it but
   * into our record. Version 2.
   */
  readonly id?: string;
  readonly about?: string;
  readonly model: RecipeModel;
  readonly devices: readonly RecipeDevice[];
  readonly activities: readonly RecipeActivity[];
  /**
   * Favourite channels, per device. A device absent here states none of its own, and a Harmony Touch keeps the ones it
   * holds; a device with an empty list states that it has none, and a Touch is given none, `RecipeFavourites`.
   */
  readonly favourites?: readonly RecipeFavourites[];
  /**
   * The model's family's choices over its defaults, the look among them, `FourSlotChoices` for a Harmony 600, 650 or
   * 700 and `OneChoices` for a Harmony One. Read by the family, which refuses one it does not make. **Never the remote's
   * own settings**, which are `settings` on every model, and which the family refuses here as choices it does not make.
   */
  readonly choices?: Readonly<Record<string, unknown>>;
  /**
   * The protocol definitions the carried devices' commands are written in, as the archive's protocol files hold
   * them; served before the archive's, by name.
   */
  readonly protocols?: readonly Readonly<Record<string, unknown>>[];
  /**
   * The remote's own settings a person chose, by the names the model's family gives them, each a text, a number
   * or true or false; absent is the family's defaults. Which names there are is the family's to say, and the toolkit's
   * `settings` answers each with a label and a unit an interface can show: a Harmony Touch's seven rows,
   * `TwelveHourClock`, `ScreenBrightness`, `ScreenTimeout`, `ScreenLockFlag`, `EditLock`, `KeyBrightness` and
   * `AccelFlag`, with its `BackgroundColour` and `BackgroundContrast`; a Harmony One's six, `GlowTime`,
   * `startupAssistant`, `activityAssistant`, `screenSounds`, `screenSensitivity` and `TwelveHourClock`; and a Harmony 600,
   * 650, 665 or 700's three, `GlowTime`, `TiltSensor` and `RemoteAssistant`. Version 2.
   */
  readonly settings?: Readonly<Record<string, RecipeSetting>>;
  /**
   * The highest number the toolkit has given an id of each kind, so that an id is never given twice: a device added
   * after one was removed takes a new number, and nothing keyed by the old id, a favourite on a Harmony Touch among
   * them, passes to it. Version 2. See `RecipeIds`.
   */
  readonly highestIds?: RecipeIds;
  /**
   * The language of the remote's fixed words, those that are no name a person gave: a code of two lower case letters,
   * `en`, `nl`. Absent is English, `DEFAULT_LANGUAGE`. Which languages a model takes is its capabilities' to say,
   * `ModelProperties.languages`, and the toolkit's check holds the code to that list; this reader holds it to its
   * form alone. A build draws those words in it, and a word that language's file lacks in English, which it names,
   * `Built.untranslated`. Version 2.
   */
  readonly language?: string;
}

/** One setting's value, `Recipe.settings`. */
export type RecipeSetting = string | number | boolean;

/**
 * `Recipe.highestIds`: per kind, the highest number an id of that kind has carried, the toolkit's ids being a letter
 * and a number, `d3` a device's, `a2` an activity's, `s1` a sequence's. Three numbers is the smallest record that
 * keeps the ids apart without listing every id ever given; a kind absent is one that never had an id past what the
 * document holds now. No build reads it, nor needs to: it changes no byte a remote receives.
 */
export interface RecipeIds {
  readonly device?: number;
  readonly activity?: number;
  readonly sequence?: number;
}

/**
 * The number a device id of the toolkit's form carries, `d3` giving 3, or undefined for an id absent or written
 * otherwise. The toolkit gives every device such an id, and never gives one twice, `Recipe.highestIds`.
 */
export function deviceIdNumber(id: string | undefined): number | undefined {
  const match = id === undefined ? null : /^d([0-9]+)$/.exec(id);
  return match === null ? undefined : Number(match[1]);
}

/**
 * **Each device's number, which stays with the device for as long as the document holds it**, index for index with
 * `document.devices`: the number its id carries, `deviceIdNumber`, and for a device whose id is absent or written
 * otherwise the number the toolkit's `open` gives it, counting on in the document's order from the highest any device
 * id has carried, `highestIds` included. So a document opened by the toolkit states every number in its ids, and one
 * written by hand with no ids numbers its devices 1, 2, 3 in order, as opening it would.
 *
 * **Why a build needs one.** A remote that saves a delay a person changed on it keys the saved value by a number of the
 * device's, `reference/architectures/harmony-600-650-700/compiler.md`, "Help held: the delay fixing menu". A number
 * taken from a device's place in the list would hand a removed device's saved delay to the device after it; the
 * toolkit's ids are never given twice, so a device removed takes its number with it and no later device inherits
 * what the remote saved under it.
 */
export function deviceNumbers(document: Recipe): readonly number[] {

  let highest = document.highestIds?.device ?? 0;

  for (const device of document.devices) highest = Math.max(highest, deviceIdNumber(device.id) ?? 0);

  return document.devices.map((device) => deviceIdNumber(device.id) ?? ++highest);

}

/** The model a recipe names, its skin and its definition, and the family that builds for it. */
export interface RecipeTarget {
  readonly skin: number;
  readonly model: Model;
  readonly family: Family;
}

/**
 * The model a recipe names, its skin and its definition, and the family that builds for it, chosen by the registry,
 * `chooseByModel`: by its skin where given and by its name otherwise. Refused as a `ModelMismatchError` where a name
 * and a skin are two different models; as a `RecipeError` with the registry's message where the table has no such
 * model, where a name is two skins' and none is given, and where no family serves the model's architecture; and
 * refused where the model's family is a
 * document family, the Harmony Touch's, which builds its documents from the recipe through its own members,
 * `HARMONY_TOUCH_FAMILY.readSetup` and `build`, rather than from a recipe target.
 */
export function recipeTarget(recipe: Recipe): RecipeTarget {
  // A name and a skin of two different models are refused as such, before the registry's own sentence for it.
  const disagreement = modelsDisagree(recipe.model);
  if (disagreement !== undefined) throw disagreement;

  let choice: ModelChoice;
  try {
    choice = chooseByModel(recipe.model);
  } catch (error) {
    if (error instanceof NoFamilyError) throw new RecipeError(error.message);
    throw error;
  }
  const { family, model, skin } = choice;
  if (family.kind === 'document') {
    throw new RecipeError(`the ${recipe.model.name} is given documents, which its family builds from the recipe through its own members and not from a recipe target`);
  }
  if (model === undefined) {
    // The Harmony 300 and 350: a compiled family serves them and builds from a setup with its own builder.
    throw new RecipeError(`the ${recipe.model.name} is built from a setup by its family's own builder, buildNoScreenSetup, and not from a recipe target`);
  }
  return { skin, model, family };
}

// ---------------------------------------------------------------------------------------------------
// Reading one
// ---------------------------------------------------------------------------------------------------

type Json = Record<string, unknown>;

function object(value: unknown, what: string): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RecipeError(`${what} is not an object`);
  return value as Json;
}

function list(value: unknown, what: string): unknown[] {
  if (!Array.isArray(value)) throw new RecipeError(`${what} is not a list`);
  return value;
}

function text(value: unknown, what: string): string {
  if (typeof value !== 'string' || value === '') throw new RecipeError(`${what} is not a name`);
  return value;
}

/** An object with exactly the fields given, the ones marked optional allowed to be absent. */
function fields(value: unknown, what: string, required: readonly string[], optional: readonly string[] = []): Json {
  const one = object(value, what);
  for (const key of Object.keys(one)) {
    if (!required.includes(key) && !optional.includes(key)) throw new RecipeError(`${what} has a field ${key} no recipe has`);
  }
  for (const key of required) if (!(key in one)) throw new RecipeError(`${what} has no ${key}`);
  return one;
}

/**
 * Refuse a field of version 2 in a document of an earlier version: the reader of version 1 refused every field it did
 * not know, so a document of version 1 that states one reads exactly as it did, refused, and the field's meaning is
 * never guessed at.
 */
function ofVersionTwo(version: number, what: string): void {
  if (version < 2) throw new RecipeError(`${what} is of version 2, and the recipe is of version ${version}`);
}

/**
 * The same for a form of version 2 inside a member of version 1, which must be one `VERSION_TWO` names: a form the
 * reader takes and the table does not would be one the guard of every build never sees, so it fails here, on its
 * first reading, rather than pass a build by.
 */
function formOfVersionTwo(version: number, owner: VersionTwoField['owner'], member: string, form: string, what: string): void {
  if (!VERSION_TWO.some((one) => one.owner === owner && one.member === member && one.form === form)) {
    throw new Error(`the reader takes the form ${form} of an ${owner}'s ${member}, which VERSION_TWO does not name`);
  }
  ofVersionTwo(version, what);
}

/**
 * A whole number from `least`, by default 0, and a safe one, so it survives a round trip through JSON as itself.
 * **No upper bound here**: how long a delay, how many copies or how long a pause a remote takes is the family's to
 * say when it builds one, since the limits differ per family and a reader knows no model's.
 */
function whole(value: unknown, what: string, least = 0): number {
  if (!Number.isSafeInteger(value) || (value as number) < least) throw new RecipeError(`${what} is not a whole number from ${least}`);
  return value as number;
}

/**
 * An activity's activity key as a document states it, `RecipeActivity.activityKey`: a place counted from 0, or `'none'`.
 * Whether the model has a key at that place is the model's to say, which the toolkit's check and the build ask.
 */
function activityKeyOf(value: unknown, what: string): number | 'none' {
  if (value === 'none') return value;
  if (!Number.isSafeInteger(value) || (value as number) < 0) throw new RecipeError(`${what} is neither a place counted from 0 nor none`);
  return value as number;
}

/**
 * **Which activity each activity key starts**, by the activity's name, one place per key of `keys`, the model's
 * activity keys by their printed names in its family's order; undefined for a key that starts none. The one reading of a
 * document every build and the toolkit share, so a key a person chose and the key the remote is given cannot come apart:
 *
 * * only the activities taking part are on a key, `leftOutBecause`, since a build gives the remote no other;
 * * **a key an activity states is its**, `RecipeActivity.activityKey`, and `'none'` is no key at all;
 * * **an activity stating nothing takes its type's key**, `byType`, the family's choice by MyHarmony's type, unless an
 *   activity taking part states that key; where several take one key by their type, the first in the document's order
 *   has it, so an activity added later never takes a key from one already on it.
 *
 * A place past the model's keys is on no key here; the check lists it and the build refuses it, `activityKeyRefusals`.
 */
export function activityKeyHolders(
  recipe: Recipe,
  keys: readonly string[],
  byType: Readonly<Record<string, string | undefined>>,
): (string | undefined)[] {

  const holders: (string | undefined)[] = keys.map(() => undefined);
  const taking = recipe.activities.filter((one) => leftOutBecause(one) === undefined);
  const stated = new Set<number>();

  for (const activity of taking) {
    const place = activity.activityKey;
    if (typeof place !== 'number' || place >= keys.length) continue;
    holders[place] = activity.name;
    stated.add(place);
  }

  for (const activity of taking) {
    if (activity.activityKey !== undefined) continue;
    const word = byType[activity.type];
    const place = word === undefined ? -1 : keys.indexOf(word);
    if (place >= 0 && !stated.has(place) && holders[place] === undefined) holders[place] = activity.name;
  }

  return holders;

}

/**
 * A name a person gave something that a record is keyed by, a command's or a setting's: text with something in it,
 * and never `__proto__`, which an object built by assignment would take as its prototype rather than as a member, so
 * the entry would vanish from the document and from every check of it.
 */
function keyName(name: string, what: string): string {
  if (name === '') throw new RecipeError(`${what} has an entry with no name`);
  if (name === '__proto__') throw new RecipeError(`${what} has an entry named __proto__, which no record of a recipe can hold`);
  return name;
}

/** A time in milliseconds: a number from 0, not necessarily whole, since a pace may fall between two. */
function milliseconds(value: unknown, what: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new RecipeError(`${what} is not a number of milliseconds from 0`);
  return value;
}

function truth(value: unknown, what: string): boolean {
  if (typeof value !== 'boolean') throw new RecipeError(`${what} is not true or false`);
  return value;
}

/** An activity's switch, `RecipeActivity.enabled`: false only, since true is what leaving the field out says. */
function switchedOff(value: unknown, what: string): false {
  if (value === true) throw new RecipeError(`${what} is true, which is said by leaving it out`);
  if (value !== false) throw new RecipeError(`${what} is not false`);
  return false;
}

/**
 * An object that states at least one member: a person's choice is a deviation from a default, so a field stated
 * with nothing in it says nothing and is refused rather than kept as a second way of saying "absent".
 */
function something(value: Json, what: string): Json {
  if (Object.keys(value).length === 0) throw new RecipeError(`${what} states nothing, which is said by leaving it out`);
  return value;
}

/** A list that holds at least one item, for the same reason as `something`. */
function some(value: unknown, what: string): unknown[] {
  const items = list(value, what);
  if (items.length === 0) throw new RecipeError(`${what} is empty, which is said by leaving it out`);
  return items;
}

/**
 * Steps in the catalogue's own form, `DriveStep`, as a device's power and channel tuning state them: a send of a
 * command by name, held for a time where given, a hold, a wait, or a state the device is now in. The form is ours,
 * as the catalogue's reader gives it, and not the archive's, which `driveSteps` in `catalogue/driving.ts` reads.
 */
function driveStepsOf(value: unknown, what: string): DriveStep[] {
  return list(value, what).map((one, k): DriveStep => {
    const at = `${what}'s step ${k + 1}`;
    const step = object(one, at);
    switch (step.kind) {
      case 'send': {
        const s = fields(step, at, ['kind', 'command'], ['holdMs']);
        return { kind: 'send', command: text(s.command, `${at}'s command`), ...(s.holdMs === undefined ? {} : { holdMs: whole(s.holdMs, `${at}'s holdMs`) }) };
      }
      case 'hold': {
        const s = fields(step, at, ['kind', 'command']);
        return { kind: 'hold', command: text(s.command, `${at}'s command`) };
      }
      case 'wait': {
        const s = fields(step, at, ['kind', 'ms']);
        return { kind: 'wait', ms: whole(s.ms, `${at}'s ms`) };
      }
      case 'state': {
        const s = fields(step, at, ['kind', 'state', 'value']);
        return { kind: 'state', state: text(s.state, `${at}'s state`), value: text(s.value, `${at}'s value`) };
      }
      default:
        throw new RecipeError(`${at} is of no kind a step has: send, hold, wait or state`);
    }
  });
}

/**
 * The members of `DeviceTiming`, which a person's timing may state. The type check below holds the list to the
 * catalogue's type, so a member added there is a member this reader takes, or the build of this file fails.
 */
const TIMING_MEMBERS = [
  'interKeyDelay', 'interDeviceDelay', 'holdInterDeviceDelay', 'powerOnDelay', 'inputDelay', 'connectedAppPowerOnDelay',
  'pressMinRepeats', 'minRepeats', 'isInterKeyDelayOptimized',
] as const satisfies readonly (keyof DeviceTiming)[];
const TIMING_COVERS_THE_CATALOGUE: [Exclude<keyof DeviceTiming, typeof TIMING_MEMBERS[number]>] extends [never] ? true : false = true;
void TIMING_COVERS_THE_CATALOGUE;

/** A person's timing, `RecipeDevice.timing`: the catalogue's members, delays in milliseconds and two repeat counts. */
function timingOf(value: unknown, what: string): Partial<DeviceTiming> {
  const t = something(fields(value, what, [], TIMING_MEMBERS), what);
  const out: Record<string, number | boolean> = {};
  for (const member of TIMING_MEMBERS) {
    if (t[member] === undefined) continue;
    out[member] = member === 'isInterKeyDelayOptimized' ? truth(t[member], `${what}'s ${member}`) : whole(t[member], `${what}'s ${member}`);
  }
  return out as Partial<DeviceTiming>;
}

/** The power types the catalogue states, `DevicePower.type`. */
const POWER_TYPES: readonly string[] = ['discrete', 'toggle', 'none', 'unknown'];

/**
 * A person's power, `RecipeDevice.power`: the catalogue's members, each a list of steps but the type, and always on.
 * **An empty list of steps is a choice and is kept**, unlike an empty member: each list stands over the catalogue's,
 * so `on: []` says the device is switched on by nothing at all, where leaving `on` out keeps the catalogue's steps.
 */
function powerOf(value: unknown, what: string): RecipeDevicePower {
  const p = something(fields(value, what, [], ['type', 'on', 'off', 'toggle', 'onReset', 'alwaysOn']), what);
  if (p.type !== undefined && !POWER_TYPES.includes(p.type as string)) throw new RecipeError(`${what}'s type is none of ${POWER_TYPES.join(', ')}`);
  const steps = (member: 'on' | 'off' | 'toggle' | 'onReset'): Partial<DevicePower> =>
    (p[member] === undefined ? {} : { [member]: driveStepsOf(p[member], `${what}'s ${member}`) });
  return {
    ...(p.type === undefined ? {} : { type: p.type as DevicePower['type'] }),
    ...steps('on'), ...steps('off'), ...steps('toggle'), ...steps('onReset'),
    ...(p.alwaysOn === undefined ? {} : { alwaysOn: truth(p.alwaysOn, `${what}'s alwaysOn`) }),
  };
}

/**
 * A person's channel tuning, `RecipeDevice.channelTuning`, in the catalogue's shape, read member by member: a member
 * left out is left out here, so a build keeps the catalogue's for it. An empty list of steps is kept for the reason
 * `powerOf` gives: `start: []` says nothing is sent before the digits, over the catalogue's steps.
 */
function channelTuningOf(value: unknown, what: string): DeviceChannelTuning {
  const c = something(fields(value, what, [], ['fixedDigits', 'start', 'finish', 'greaterTen', 'greaterHundred']), what);
  const steps = (member: 'start' | 'finish' | 'greaterTen' | 'greaterHundred'): Partial<DeviceChannelTuning> =>
    (c[member] === undefined ? {} : { [member]: driveStepsOf(c[member], `${what}'s ${member}`) });
  return {
    ...(c.fixedDigits === undefined ? {} : { fixedDigits: whole(c.fixedDigits, `${what}'s fixedDigits`, 1) }),
    ...steps('start'), ...steps('finish'), ...steps('greaterTen'), ...steps('greaterHundred'),
  };
}

/**
 * One run of a code held as pulses, `RecipeLearnedCode`: a list of whole numbers from 0, microseconds, a flash and a
 * pause in turn. A 0 stands only first, for a run opening on a pause, or between two durations, for two of one kind
 * side by side, so a 0 last, two together and a run of no duration are refused, each with its place.
 */
function runOf(value: unknown, what: string): number[] {

  const run = some(value, what).map((one, k) => whole(one, `${what}'s entry ${k + 1}`, 0));

  run.forEach((us, k) => {
    if (us !== 0) return;
    if (k === run.length - 1) throw new RecipeError(`${what}'s entry ${k + 1} is a 0 last, which stands only between two durations or first`);
    if (run[k + 1] === 0) throw new RecipeError(`${what}'s entries ${k + 1} and ${k + 2} are two 0s together, which stand for nothing`);
  });

  return run;

}

/** The runs a group of a code held as pulses states: the first, and the held and the release where given. */
function runsOf(c: Json, what: string): { learned: number[]; held?: number[]; release?: number[] } {
  return {
    learned: runOf(c.learned, `${what}'s run`),
    ...(c.held === undefined ? {} : { held: runOf(c.held, `${what}'s held run`) }),
    ...(c.release === undefined ? {} : { release: runOf(c.release, `${what}'s release run`) }),
  };
}

/** A code of one command, `RecipeCommandCode`: a keycode in the catalogue's notation, or a code held as pulses. */
function commandCodeOf(value: unknown, what: string): RecipeCommandCode {
  const c = object(value, what);
  if ('learned' in c) {
    fields(c, what, ['learned', 'periodNs'], ['held', 'release', 'toggled', 'source']);
    const toggled = c.toggled === undefined
      ? undefined
      : runsOf(fields(c.toggled, `${what}'s toggled group`, ['learned'], ['held', 'release']), `${what}'s toggled group`);
    return {
      ...runsOf(c, what),
      periodNs: whole(c.periodNs, `${what}'s periodNs`, 1),
      ...(toggled === undefined ? {} : { toggled }),
      ...(c.source === undefined ? {} : { source: text(c.source, `${what}'s source`) }),
    };
  }
  fields(c, what, ['keycode'], ['source']);
  return {
    keycode: text(c.keycode, `${what}'s keycode`),
    ...(c.source === undefined ? {} : { source: text(c.source, `${what}'s source`) }),
  };
}

/** How one command is sent, `RecipeSending`. */
function sendingOf(value: unknown, what: string): RecipeSending {
  const s = something(fields(value, what, [], ['copies', 'holdMs', 'heldDelayMs', 'heldPaceMs', 'leadInMs']), what);

  // A hold excludes the wait and the pace, `RecipeSending`: refused here, in the one reading of what a document may
  // hold, so the change that would state both is refused where it is made, not later in the composer's words
  // about a record that does not repeat.
  const beside = (['heldDelayMs', 'heldPaceMs'] as const).find((one) => s[one] !== undefined);
  if (s.holdMs !== undefined && beside !== undefined) {
    throw new RecipeError(`${what} states a hold beside ${SENDING_WORDS[beside]}: a command held for a time is sent `
      + 'once, for that long, and does not repeat, so it takes no wait before a repeat and no pace');
  }

  return {
    ...(s.copies === undefined ? {} : { copies: whole(s.copies, `${what}'s copies`, 1) }),
    ...(s.holdMs === undefined ? {} : { holdMs: milliseconds(s.holdMs, `${what}'s holdMs`) }),
    ...(s.heldDelayMs === undefined ? {} : { heldDelayMs: milliseconds(s.heldDelayMs, `${what}'s heldDelayMs`) }),
    ...(s.heldPaceMs === undefined ? {} : { heldPaceMs: milliseconds(s.heldPaceMs, `${what}'s heldPaceMs`) }),
    ...(s.leadInMs === undefined ? {} : { leadInMs: milliseconds(s.leadInMs, `${what}'s leadInMs`) }),
  };
}

/**
 * A device's changed commands, `RecipeDevice.commands`, by command name; `what` names the device. A command taken away
 * is `{ removed: true }` and nothing else: a code or a tuning beside the mark would say the command is both gone and
 * sent, and `false` is said by leaving the mark out.
 */
function commandsOf(value: unknown, what: string): Record<string, RecipeCommand> {
  const all = something(object(value, `${what}'s commands`), `${what}'s commands`);
  const out: Record<string, RecipeCommand> = {};
  for (const [name, one] of Object.entries(all)) {
    const at = `${what}'s command ${keyName(name, `${what}'s commands`)}`;
    const c = something(fields(one, at, [], ['code', 'sending', 'removed']), at);

    if (c.removed !== undefined) {
      if (c.removed !== true) throw new RecipeError(`${at} is taken away only as true, and kept is said by leaving the mark out`);
      if (c.code !== undefined || c.sending !== undefined) {
        throw new RecipeError(`${at} is taken away and states a code or a sending beside it, and a command taken away is not sent`);
      }

      out[name] = { removed: true };
      continue;
    }

    out[name] = {
      ...(c.code === undefined ? {} : { code: commandCodeOf(c.code, `${at}'s code`) }),
      ...(c.sending === undefined ? {} : { sending: sendingOf(c.sending, `${at}'s sending`) }),
    };
  }
  return out;
}

/**
 * A command entry of a screen list, `RecipeScreenCommand`. Its label is of version 2 on an activity's screen, a form
 * the caller gates; a device's screen is of version 2 whole.
 */
function screenCommand(one: Json, what: string): RecipeScreenCommand {
  fields(one, what, ['device', 'command'], ['label', 'icon', 'blank', 'circle', 'colour']);
  if (one.blank !== undefined && one.blank !== true) {
    throw new RecipeError(`${what} shows nothing only as true, and a text or an icon is said by leaving blank out`);
  }
  return {
    device: text(one.device, `${what}'s device`), command: text(one.command, `${what}'s command`),
    ...(one.label === undefined ? {} : { label: text(one.label, `${what}'s label`) }),
    // The icon's name is held to the set by the check, as an activity's is, since this reader loads with no icon list.
    ...(one.icon === undefined ? {} : { icon: text(one.icon, `${what}'s icon`) }),
    ...(one.blank === undefined ? {} : { blank: true as const }),
    ...(one.circle === undefined ? {} : { circle: screenCircle(one.circle, `${what}'s circle`) }),
    ...(one.colour === undefined ? {} : { colour: buttonColour(one.colour, `${what}'s colour`) }),
  };
}

/**
 * A screen entry's circle, `RecipeScreenCommand.circle`: `false` for none, one of the colour keys by its name,
 * `SCREEN_COLOUR_KEYS`, or a colour written `#rrggbb`.
 */
/**
 * A button's own colour, `RecipeActivity.colour`, `RecipeDevice.colour` and `RecipeScreenCommand.colour`: a colour
 * written `#rrggbb`. Whether its kind's words read on it is the family's to judge.
 */
function buttonColour(value: unknown, what: string): string {
  if (typeof value === 'string' && colourChannels(value) !== undefined) return value;
  throw new RecipeError(`${what} is not a colour written #rrggbb`);
}

function screenCircle(value: unknown, what: string): string | false {
  if (value === false) return false;
  if (typeof value === 'string' && ((SCREEN_COLOUR_KEYS as readonly string[]).includes(value) || colourChannels(value) !== undefined)) return value;
  throw new RecipeError(`${what} is no circle: false, one of ${SCREEN_COLOUR_KEYS.join(', ')}, or a colour written #rrggbb`);
}

/**
 * One item of an activity's screen: a command, or a sequence by the name of one of the activity's sequences, which
 * `sequences` must hold. A sequence item stating anything beside its name, steps among them, is refused as a field
 * the reader does not know: a sequence's steps are its own, `RecipeSequence`, and nowhere else.
 */
function screenItem(value: unknown, what: string, version: number, sequences: ReadonlySet<string>): RecipeScreenItem {
  const one = object(value, what);
  if ('subscreen' in one) {
    formOfVersionTwo(version, 'activity', 'screen', 'subscreen', `${what}, a subscreen by its name,`);
    return subscreenEntry(one, what);
  }
  if ('channel' in one) {
    formOfVersionTwo(version, 'activity', 'screen', 'channel', `${what}, a channel,`);
    return channelEntry(one, what);
  }
  if ('sequence' in one) {
    fields(one, what, ['sequence']);
    formOfVersionTwo(version, 'activity', 'screen', 'sequence', `${what}, a sequence by its name,`);
    const name = text(one.sequence, `${what}'s sequence`);
    if (!sequences.has(name)) throw new RecipeError(`${what} names the sequence ${name}, which is not one of the activity's`);
    return { sequence: name };
  }
  if (one.label !== undefined) formOfVersionTwo(version, 'activity', 'screen', 'label', `${what}'s label`);
  if (one.icon !== undefined || one.blank !== undefined) formOfVersionTwo(version, 'activity', 'screen', 'shows', `${what}'s icon or blank`);
  if (one.circle !== undefined) formOfVersionTwo(version, 'activity', 'screen', 'circle', `${what}'s circle`);
  if (one.colour !== undefined) formOfVersionTwo(version, 'activity', 'screen', 'colour', `${what}'s colour`);
  return screenCommand(one, what);
}

/**
 * An entry tuning a channel, `RecipeChannelEntry`: a device by its name and the channel as text of digits, as a channel
 * step's are read, and a label of its own where it states one. Whether the device is the document's is the check's.
 */
function channelEntry(one: Json, what: string): RecipeChannelEntry {
  fields(one, what, ['device', 'channel'], ['label']);
  if (typeof one.channel !== 'string' || !/^[0-9]+$/.test(one.channel)) {
    throw new RecipeError(`${what} tunes no channel of digits written as text`);
  }
  return {
    device: text(one.device, `${what}'s device`),
    channel: one.channel,
    ...(one.label === undefined ? {} : { label: text(one.label, `${what}'s label`) }),
  };
}

/** An entry opening a subscreen of the owner by the subscreen's name, `RecipeSubscreenEntry`, and stating nothing else. */
function subscreenEntry(one: Json, what: string): RecipeSubscreenEntry {
  fields(one, what, ['subscreen']);
  return { subscreen: text(one.subscreen, `${what}'s subscreen`) };
}

/** One entry of a device's own screen or of one of its subscreens: a command, or an entry opening a subscreen. */
function deviceScreenItem(value: unknown, what: string): RecipeDeviceScreenItem {
  const one = object(value, what);
  return 'subscreen' in one ? subscreenEntry(one, what) : screenCommand(one, what);
}

/**
 * **An owner's subscreens**, `RecipeSubscreen`, each with a name of its own among them and its entries read
 * by `item`; and every entry, on the owner's screen or on a subscreen, opening a subscreen by a name its owner holds. Whether each
 * subscreen has its way back is the check's to say, `subscreenRefusals`, since a subscreen a person has just added is opened by
 * nothing yet.
 */
function subscreensOf<Item>(
  value: unknown,
  screen: readonly Item[] | undefined,
  what: string,
  item: (value: unknown, what: string) => Item,
): RecipeSubscreen<Item>[] {

  const subscreens = list(value, `${what}'s subscreens`).map((one, k): RecipeSubscreen<Item> => {
    const at = `${what}'s subscreen ${k + 1}`;
    const p = fields(one, at, ['name', 'screen'], ['colour']);
    const name = text(p.name, `${at}'s name`);
    // A colour of its own is written #rrggbb; whether white text reads on it is the family's to judge.
    if (p.colour !== undefined && colourChannels(p.colour) === undefined) {
      throw new RecipeError(`${what}'s subscreen ${name}'s colour is not a colour written #rrggbb`);
    }
    return {
      name,
      screen: list(p.screen, `subscreen ${name}'s screen`).map((entry, j) => item(entry, `${what}'s subscreen ${name}'s item ${j + 1}`)),
      ...(p.colour === undefined ? {} : { colour: p.colour as string }),
    };
  });
  const names = new Set<string>();
  for (const subscreen of subscreens) {
    if (subscreen.name.trim() === '') throw new RecipeError(`${what} has a subscreen with no name`);
    if (names.has(subscreen.name)) throw new RecipeError(`${what} has two subscreens named ${subscreen.name}`);
    names.add(subscreen.name);
  }
  subscreenNamesKnown(screen, subscreens, what);

  return subscreens;

}

/** Refuses an entry of an owner's screen or of its subscreens opening a subscreen the owner does not hold. */
function subscreenNamesKnown<Item>(screen: readonly Item[] | undefined, subscreens: readonly RecipeSubscreen<Item>[] | undefined, what: string): void {
  const names = new Set((subscreens ?? []).map((one) => one.name));
  for (const { item, subscreen } of screenAndSubscreenEntries({ ...(screen === undefined ? {} : { screen }), ...(subscreens === undefined ? {} : { subscreens }) })) {
    if (isSubscreenEntry(item) && !names.has(item.subscreen)) {
      throw new RecipeError(`${subscreen === undefined ? `${what}'s screen` : `${what}'s subscreen ${subscreen}`} opens the subscreen ${item.subscreen}, which is not one of its subscreens`);
    }
  }
}

/** A step that sends a command or pauses, `RecipeCommandStep`; a pause in whole tenths of a second. */
function commandStep(s: Json, at: string): RecipeCommandStep {
  if ('pause' in s) {
    fields(s, at, ['pause']);
    if (!Number.isInteger(s.pause) || (s.pause as number) <= 0) throw new RecipeError(`${at} pauses for no whole number of tenths`);
    return { pause: s.pause as number };
  }
  fields(s, at, ['device', 'command']);
  return { device: text(s.device, `${at}'s device`), command: text(s.command, `${at}'s command`) };
}

/**
 * An activity's sequences, `RecipeSequence`: each named once within the activity, each with a step that sends
 * something, since a sequence of pauses alone sends nothing and a removal takes one away when it comes to that. Its
 * id, where given, is of the toolkit's form, `s` and a number, which `highestIds` counts: a sequence has no id written
 * by hand to keep, since a document of version 1 states no sequence.
 */
function sequencesOf(value: unknown, what: string): RecipeSequence[] {
  const out = some(value, `${what}'s sequences`).map((one, k): RecipeSequence => {
    const at = `${what}'s sequence ${k + 1}`;
    const s = fields(one, at, ['name', 'steps'], ['id']);
    const name = text(s.name, `${at}'s name`);
    const steps = some(s.steps, `${at}'s steps`).map((step, j) => commandStep(object(step, `${at}'s step ${j + 1}`), `${at}'s step ${j + 1}`));
    if (!steps.some((step) => 'device' in step)) throw new RecipeError(`${at} sends nothing: it has pauses alone`);
    const id = s.id === undefined ? undefined : text(s.id, `${at}'s id`);
    if (id !== undefined && !/^s[0-9]+$/.test(id)) throw new RecipeError(`${at}'s id ${id} is not of the toolkit's form, s and a number`);
    return { ...(id === undefined ? {} : { id }), name, steps };
  });
  const names = out.map((one) => one.name);
  if (new Set(names).size !== names.length) throw new RecipeError(`${what} names one sequence twice`);
  return out;
}

/** An activity's extra steps at its start or end, `RecipeActivityStep`; a sequence one of `sequences`. */
function activityStepsOf(value: unknown, what: string, sequences: ReadonlySet<string>): RecipeActivityStep[] {
  return some(value, what).map((one, k): RecipeActivityStep => {
    const at = `${what} step ${k + 1}`;
    const s = object(one, at);
    if ('sequence' in s) {
      fields(s, at, ['sequence']);
      const name = text(s.sequence, `${at}'s sequence`);
      if (!sequences.has(name)) throw new RecipeError(`${at} runs the sequence ${name}, which is not one of the activity's`);
      return { sequence: name };
    }
    if ('channel' in s) {
      // Digits as text and nothing else: a number would drop a leading zero, and a dot or a dash, which a favourite
      // channel may hold, is not something a channel step was measured carrying.
      fields(s, at, ['device', 'channel']);
      if (typeof s.channel !== 'string' || !/^[0-9]+$/.test(s.channel)) throw new RecipeError(`${at} tunes no channel of digits written as text`);
      return { device: text(s.device, `${at}'s device`), channel: s.channel };
    }
    return commandStep(s, at);
  });
}

/**
 * The keys a person chose otherwise, `RecipeKey`: each key named by a word, each key and press once, each action one
 * of the three. Whether the model has a key of that name is not this reader's to say, since the reader knows no
 * model's keys: the build asks the model's family and refuses a word it does not take, and the toolkit's check lists
 * it, `unknown-key`. A double press is of version 2.
 */
function keysOf(value: unknown, what: string, version: number, owner: 'device' | 'activity'): RecipeKey[] {
  const keys = list(value, `${what}'s keys`).map((one, k): RecipeKey => {
    const at = `${what}'s key ${k + 1}`;
    const key = fields(one, at, ['key', 'action'], ['press']);
    // A word and never a number: a number is a scan code, which is one family's and means another key on another
    // model, so a document naming one would point at the wrong key once moved. Refused by the field's own reading.
    if (typeof key.key !== 'string' || key.key === '') throw new RecipeError(`${at} names no key by its name`);
    if (key.press !== undefined && key.press !== 'short' && key.press !== 'held' && key.press !== 'double') {
      throw new RecipeError(`${at} is pressed neither short, held nor double`);
    }
    if (key.press === 'double') formOfVersionTwo(version, owner, 'keys', 'double', `${at}'s double press`);
    return { key: key.key, ...(key.press === undefined ? {} : { press: key.press as RecipePress }), action: keyActionOf(key.action, `${at}'s action`) };
  });
  // One key and press states one thing: stated twice, which of the two a builder took would be its own order.
  const places = keys.map((one) => `${one.key}/${one.press ?? 'short'}`);
  if (new Set(places).size !== places.length) throw new RecipeError(`${what} states one key twice`);
  return keys;
}

/**
 * What a key does, `RecipeKeyAction`: nothing, only as true; a sequence by its name; or a device's command by the two
 * names. The one reading of an action, which a key's choice and a key an attention mark records both take.
 */
function keyActionOf(value: unknown, what: string): RecipeKeyAction {
  const a = object(value, what);
  if ('nothing' in a) {
    fields(a, what, ['nothing']);
    if (a.nothing !== true) throw new RecipeError(`${what} is nothing only as true`);
    return { nothing: true };
  }
  if ('sequence' in a) {
    fields(a, what, ['sequence']);
    return { sequence: text(a.sequence, `${what}'s sequence`) };
  }
  fields(a, what, ['device', 'command']);
  return { device: text(a.device, `${what}'s device`), command: text(a.command, `${what}'s command`) };
}

/** What can have happened to an activity that needs attention, `RecipeAttention.happened`. */
const ATTENTION_HAPPENINGS: readonly RecipeAttention['happened'][] = ['device-removed', 'marked'];

/**
 * An activity's attention mark, `RecipeActivity.attention`: one reason or more, each with what happened, the device for
 * a removal and for no other, the keys where they are known, an empty list where none changed, and a sentence for a
 * person. **Keys are a record and not a
 * choice**: whether a key or a device named in them is one the model or the document still has is not judged, since a
 * later change can take either away and the record stays what happened.
 */
function attentionOf(value: unknown, what: string): RecipeAttention[] {
  return some(value, what).map((one, k): RecipeAttention => {
    const at = `${what} ${k + 1}`;
    const r = fields(one, at, ['happened', 'message'], ['device', 'keys']);
    if (!(ATTENTION_HAPPENINGS as readonly unknown[]).includes(r.happened)) {
      throw new RecipeError(`${at} says ${String(r.happened)} happened, which is none of ${ATTENTION_HAPPENINGS.join(', ')}`);
    }
    const happened = r.happened as RecipeAttention['happened'];
    if ((happened === 'marked') !== (r.device === undefined)) {
      throw new RecipeError(happened === 'marked' ? `${at} names a device, and a mark set by hand names none` : `${at} names no device, and ${happened} happens to one`);
    }
    if (happened === 'marked' && r.keys !== undefined) throw new RecipeError(`${at} names keys, and a mark set by hand names none`);
    // An empty list says the keys are known and none changed, which is not what leaving the field out says.
    const keys = r.keys === undefined ? undefined : list(r.keys, `${at}'s keys`).map((key, j): RecipeAttentionKey => {
      const where = `${at}'s key ${j + 1}`;
      const f = fields(key, where, ['key', 'press', 'was', 'now']);
      if (f.press !== 'short' && f.press !== 'held' && f.press !== 'double') throw new RecipeError(`${where} is pressed neither short, held nor double`);
      return { key: text(f.key, `${where}'s key`), press: f.press, was: keyActionOf(f.was, `${where}'s action before`), now: keyActionOf(f.now, `${where}'s action now`) };
    });
    return {
      happened,
      ...(r.device === undefined ? {} : { device: text(r.device, `${at}'s device`) }),
      ...(keys === undefined ? {} : { keys }),
      message: text(r.message, `${at}'s message`),
    };
  });
}

/**
 * The library entry a device was copied from, `RecipeCopiedFrom`: an entry's id and a version, each a text, and the
 * fingerprint of the device as copied where the note states one.
 */
function copiedFromOf(value: unknown, what: string): RecipeCopiedFrom {

  const c = fields(value, what, ['entry', 'version'], ['asCopied']);

  return {
    entry: text(c.entry, `${what}'s entry`),
    version: text(c.version, `${what}'s version`),
    ...(c.asCopied === undefined ? {} : { asCopied: text(c.asCopied, `${what}'s asCopied`) }),
  };

}

/**
 * A carried definition: a record naming its codeset, commands each a name and a keycode, and in version 2 the name of
 * the source it came from, a form of version 2 inside a member version 1 has, gated where it is read.
 */
function definitionOf(value: unknown, what: string, version: number): RecipeDefinition {
  const d = fields(value, what, ['record', 'commands'], ['source', 'release']);
  const record = object(d.record, `${what}'s record`);
  text(record.codeset, `${what}'s record's codeset`);
  const commands = list(d.commands, `${what}'s commands`).map((one, k) => {
    const c = fields(one, `${what}'s command ${k + 1}`, ['name', 'keycode']);
    return { name: text(c.name, `${what}'s command ${k + 1}'s name`), keycode: text(c.keycode, `${what}'s command ${k + 1}'s keycode`) };
  });

  if (d.source !== undefined) formOfVersionTwo(version, 'device', 'definition', 'source', `${what}'s source`);
  if (d.release !== undefined) formOfVersionTwo(version, 'device', 'definition', 'release', `${what}'s release`);

  return {
    record,
    commands,
    ...(d.source === undefined ? {} : { source: text(d.source, `${what}'s source`) }),
    ...(d.release === undefined ? {} : { release: text(d.release, `${what}'s release`) }),
  };

}

/**
 * The members of `DeviceInputs`, which a person's inputs may state. The type check below holds the list to the
 * catalogue's type, as `TIMING_MEMBERS` is held, so a member added there is a member this reader takes.
 */
const INPUTS_MEMBERS = ['type', 'list', 'next', 'previous', 'start', 'finish', 'canSkip'] as const satisfies readonly (keyof DeviceInputs)[];
const INPUTS_COVER_THE_CATALOGUE: [Exclude<keyof DeviceInputs, typeof INPUTS_MEMBERS[number]>] extends [never] ? true : false = true;
void INPUTS_COVER_THE_CATALOGUE;

/**
 * A person's inputs, `RecipeDevice.inputs`, in the catalogue's shape, read member by member as `channelTuningOf` reads
 * a tuning: `type`, the catalogue's undecoded number, a whole number from 0; `list`, each input a name, the steps that
 * reach it and the names of its sockets, each name once, since an activity chooses an input by its name; the four
 * lists of steps between inputs; and `canSkip`. An empty list is kept, for the reason `powerOf` gives.
 */
function inputsOf(value: unknown, what: string): Partial<DeviceInputs> {

  const i = something(fields(value, what, [], INPUTS_MEMBERS), what);
  const steps = (member: 'next' | 'previous' | 'start' | 'finish'): Partial<DeviceInputs> =>
    (i[member] === undefined ? {} : { [member]: driveStepsOf(i[member], `${what}'s ${member}`) });

  const listed = i.list === undefined ? undefined : list(i.list, `${what}'s list`).map((one, k): DeviceInput => {
    const at = `${what}'s input ${k + 1}`;
    const input = fields(one, at, ['name'], ['commands', 'ports']);
    const ports = input.ports === undefined ? undefined
      : list(input.ports, `${at}'s ports`).map((port, p) => text(port, `${at}'s port ${p + 1}`));

    return {
      name: text(input.name, `${at}'s name`),
      ...(input.commands === undefined ? {} : { commands: driveStepsOf(input.commands, `${at}'s commands`) }),
      ...(ports === undefined ? {} : { ports }),
    };
  });

  const names = (listed ?? []).map((one) => one.name);
  if (new Set(names).size !== names.length) throw new RecipeError(`${what} name one input twice`);

  return {
    ...(i.type === undefined ? {} : { type: whole(i.type, `${what}'s type`) }),
    ...(listed === undefined ? {} : { list: listed }),
    ...steps('next'),
    ...steps('previous'),
    ...steps('start'),
    ...steps('finish'),
    ...(i.canSkip === undefined ? {} : { canSkip: truth(i.canSkip, `${what}'s canSkip`) }),
  };

}

/**
 * The members of `DeviceState`, which a stated state may hold. The type check below holds the list to the catalogue's
 * type, as `INPUTS_MEMBERS` is held, so a member added there is a member this reader takes.
 */
const STATE_MEMBERS = ['values', 'next', 'previous', 'start', 'finish', 'valueDelay'] as const satisfies readonly (keyof DeviceState)[];
const STATE_COVERS_THE_CATALOGUE: [Exclude<keyof DeviceState, typeof STATE_MEMBERS[number]>] extends [never] ? true : false = true;
void STATE_COVERS_THE_CATALOGUE;

/**
 * A device's states, `RecipeDevice.states`, each in the catalogue's shape, `DeviceState`, and each read whole: its
 * values, at least one, each a name given once with the ways that reach it, each a set type, a whole number from 0, and
 * its steps; the four lists of steps around a change; and the pause between steps through the values, in milliseconds.
 * A record stating no state is refused, as `something` refuses any field stating nothing.
 */
function statesOf(value: unknown, device: string): Record<string, DeviceState> {

  const what = `${device}'s states`;
  const all = something(object(value, what), what);
  const out: Record<string, DeviceState> = {};

  for (const [name, one] of Object.entries(all)) {
    keyName(name, what);
    const at = `${device}'s state ${name}`;
    const s = fields(one, at, ['values'], STATE_MEMBERS.filter((member) => member !== 'values'));
    const steps = (member: 'next' | 'previous' | 'start' | 'finish'): Partial<DeviceState> =>
      (s[member] === undefined ? {} : { [member]: driveStepsOf(s[member], `${at}'s ${member}`) });

    const values = some(s.values, `${at}'s values`).map((entry, k): DeviceStateValue => {
      const here = `${at}'s value ${k + 1}`;
      const v = fields(entry, here, ['name'], ['select']);
      const select = v.select === undefined ? undefined : list(v.select, `${here}'s select`).map((way, w) => {
        const there = `${here}'s way ${w + 1}`;
        const sel = fields(way, there, ['setType', 'steps']);

        return { setType: whole(sel.setType, `${there}'s setType`), steps: driveStepsOf(sel.steps, `${there}'s steps`) };
      });

      return {
        name: text(v.name, `${here}'s name`),
        ...(select === undefined ? {} : { select }),
      };
    });

    const names = values.map((entry) => entry.name);
    if (new Set(names).size !== names.length) throw new RecipeError(`${at} names one value twice`);

    out[name] = {
      values,
      ...steps('next'),
      ...steps('previous'),
      ...steps('start'),
      ...steps('finish'),
      ...(s.valueDelay === undefined ? {} : { valueDelay: whole(s.valueDelay, `${at}'s valueDelay`) }),
    };
  }

  return out;

}

/** The remote's settings, `Recipe.settings`: a name each, and a text, a number or true or false. */
function settingsOf(value: unknown): Record<string, RecipeSetting> {
  const all = something(object(value, 'the settings'), 'the settings');
  const out: Record<string, RecipeSetting> = {};
  for (const [name, one] of Object.entries(all)) {
    keyName(name, 'the settings');
    if (typeof one !== 'string' && typeof one !== 'boolean' && !(typeof one === 'number' && Number.isFinite(one))) {
      throw new RecipeError(`the setting ${name} is neither a text, a number nor true or false`);
    }
    out[name] = one;
  }
  return out;
}

/** Whether a value is a language code as a document states one: two lower case letters. */
export function isLanguageCode(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z]{2}$/.test(value);
}

/** The language a document states, `Recipe.language`, held to its form. */
function languageOf(value: unknown): string {
  if (!isLanguageCode(value)) throw new RecipeError('the language is not a code of two lower case letters');
  return value;
}

/** The highest ids given, `Recipe.highestIds`, each a safe whole number from 0. */
function highestIdsOf(value: unknown): RecipeIds {
  const ids = something(fields(value, 'the highest ids', [], ['device', 'activity', 'sequence']), 'the highest ids');
  const one = (kind: 'device' | 'activity' | 'sequence'): RecipeIds => (ids[kind] === undefined ? {} : { [kind]: whole(ids[kind], `the highest ${kind} id`) });
  return { ...one('device'), ...one('activity'), ...one('sequence') };
}

/**
 * **Refuses a Harmony Touch's own block, `touch`**, the earlier form of a Touch's document, which no build
 * reads, naming the converter that writes it in the shape every model shares. The reader calls it on what it is given,
 * and the Touch's build calls it again on the document it is handed, since a document that reached the build without
 * the reader, built in code or cast, would otherwise have its block passed over without a word.
 */
export function refuseEarlierTouchBlock(json: unknown): void {
  if (typeof json === 'object' && json !== null && (json as { touch?: unknown }).touch !== undefined) {
    throw new RecipeError(`the recipe carries a Harmony Touch's own block, touch, the earlier form no build reads; ${TOUCH_CONVERTER} writes it in the shape every model shares`);
  }
}

/**
 * A recipe out of parsed JSON, its shape checked: every field one a recipe has, every name a name, every
 * role one of the contract's, and a field of version 2 only in a document of version 2. Refused with the first thing
 * wrong, by where it is.
 */
export function readRecipe(json: unknown): Recipe {
  // Said by name, with the converter, rather than as a field no recipe has.
  refuseEarlierTouchBlock(json);
  // The members of version 1 here, and those of version 2 from the one table the guard of every build walks.
  const top = fields(json, 'the recipe', ['model', 'devices', 'activities'],
    ['version', 'about', 'choices', 'favourites', 'protocols', ...versionTwoMembers('document')]);
  if (top.version !== undefined && (!Number.isInteger(top.version) || (top.version as number) < 1)) {
    throw new RecipeError('the recipe\'s version is not a whole number from 1');
  }
  if (top.version !== undefined && (top.version as number) > RECIPE_VERSION) {
    throw new RecipeError(`the recipe is of version ${String(top.version)}, and this reads up to ${RECIPE_VERSION}`);
  }
  // Absent is 1, as it was before there was a version to state.
  const version = (top.version as number | undefined) ?? 1;
  gateVersionTwo('document', top, version, 'the recipe\'s');
  const m = fields(top.model, 'the model', ['name'], ['skin']);
  if (m.skin !== undefined && !Number.isInteger(m.skin)) throw new RecipeError('the model\'s skin is not a number');
  const model: RecipeModel = { name: text(m.name, 'the model\'s name'), ...(m.skin === undefined ? {} : { skin: m.skin as number }) };
  const devices = list(top.devices, 'the devices').map((value, k): RecipeDevice => {
    const what = `device ${k + 1}`;
    const d = fields(value, what, ['name', 'device'],
      ['id', 'poweredOnBetweenActivities', 'key', 'keys', 'definition', ...versionTwoMembers('device')]);
    if (d.poweredOnBetweenActivities !== undefined && typeof d.poweredOnBetweenActivities !== 'boolean') {
      throw new RecipeError(`${what}'s poweredOnBetweenActivities is not true or false`);
    }
    gateVersionTwo('device', d, version, `${what}'s`);
    let key: RecipeDeviceKey | undefined;
    if (d.key !== undefined) {
      const k = fields(d.key, `${what}'s key`, ['place'], ['press']);
      if (!Number.isInteger(k.place) || (k.place as number) < 0) throw new RecipeError(`${what}'s key is at no place`);
      if (k.press !== undefined && k.press !== 'short' && k.press !== 'long') throw new RecipeError(`${what}'s key is pressed neither short nor long`);
      key = { place: k.place as number, ...(k.press === undefined ? {} : { press: k.press as 'short' | 'long' }) };
    }
    const screen = d.screen === undefined ? undefined
      : list(d.screen, `${what}'s screen`).map((item, j) => deviceScreenItem(item, `${what}'s screen item ${j + 1}`));
    const subscreens = d.subscreens === undefined ? undefined : subscreensOf(d.subscreens, screen, what, deviceScreenItem);
    if (subscreens === undefined) subscreenNamesKnown(screen, undefined, what);
    return {
      ...(d.id === undefined ? {} : { id: text(d.id, `${what}'s id`) }),
      name: text(d.name, `${what}'s name`), device: text(d.device, `${what}'s catalogue entry`),
      ...(d.poweredOnBetweenActivities === undefined ? {} : { poweredOnBetweenActivities: d.poweredOnBetweenActivities as boolean }),
      ...(key === undefined ? {} : { key }),
      ...(d.keys === undefined ? {} : { keys: keysOf(d.keys, what, version, 'device') }),
      ...(d.definition === undefined ? {} : { definition: definitionOf(d.definition, `${what}'s definition`, version) }),
      ...(d.timing === undefined ? {} : { timing: timingOf(d.timing, `${what}'s timing`) }),
      ...(d.inputs === undefined ? {} : { inputs: inputsOf(d.inputs, `${what}'s inputs`) }),
      ...(d.states === undefined ? {} : { states: statesOf(d.states, what) }),
      ...(d.power === undefined ? {} : { power: powerOf(d.power, `${what}'s power`) }),
      ...(d.alwaysSendInput === undefined ? {} : { alwaysSendInput: truth(d.alwaysSendInput, `${what}'s alwaysSendInput`) }),
      ...(d.channelTuning === undefined ? {} : { channelTuning: channelTuningOf(d.channelTuning, `${what}'s channel tuning`) }),
      // A screen list stated whole may be empty: a device whose screen shows nothing is a choice.
      ...(screen === undefined ? {} : { screen }),
      ...(subscreens === undefined ? {} : { subscreens }),
      ...(d.commands === undefined ? {} : { commands: commandsOf(d.commands, what) }),
      ...(d.copiedFrom === undefined ? {} : { copiedFrom: copiedFromOf(d.copiedFrom, `${what}'s copiedFrom`) }),
      ...(d.colour === undefined ? {} : { colour: buttonColour(d.colour, `${what}'s colour`) }),
    };
  });
  const activities = list(top.activities, 'the activities').map((value, k): RecipeActivity => {
    const a = fields(value, `activity ${k + 1}`, ['name', 'type', 'devices'],
      ['id', 'screen', 'keys', ...versionTwoMembers('activity')]);
    const what = `activity ${text(a.name, `activity ${k + 1}'s name`)}`;
    gateVersionTwo('activity', a, version, `${what}'s`);
    // Held to the list here, in the one reading of what a document may hold, so a change never returns a type no
    // build knows and no such document opens, rather than one family's build refusing it and the others taking it.
    const type = text(a.type, `${what}'s type`);
    if (!isActivityType(type)) throw new RecipeError(noSuchActivityType(what, type));
    const used = list(a.devices, `${what}'s devices`).map((one, j): RecipeActivityDevice => {
      const at = `${what}'s device ${j + 1}`;
      const u = fields(one, at, ['device', 'roles'], ['input']);
      const roles = list(u.roles, `${at}'s roles`).map((role) => {
        if (!(ACTIVITY_ROLE_NAMES as readonly unknown[]).includes(role)) throw new RecipeError(`${at} has a role ${String(role)} no activity has`);
        return role as ActivityRoleName;
      });
      return { device: text(u.device, `${at}'s name`), ...(u.input === undefined ? {} : { input: text(u.input, `${at}'s input`) }), roles };
    });
    // The sequences first, since the screen and the extra steps name them.
    const sequences = a.sequences === undefined ? undefined : sequencesOf(a.sequences, what);
    const sequenceNames = new Set((sequences ?? []).map((one) => one.name));
    const screen = a.screen === undefined ? undefined
      : list(a.screen, `${what}'s screen`).map((item, j) => screenItem(item, `${what}'s screen item ${j + 1}`, version, sequenceNames));
    const subscreens = a.subscreens === undefined ? undefined
      : subscreensOf(a.subscreens, screen, what, (item, at) => screenItem(item, at, version, sequenceNames));
    if (subscreens === undefined) subscreenNamesKnown(screen, undefined, what);
    // The steps of a sequence and those at the start or the end send to a device of the document, as a screen's entries
    // do. Whether a step may send to a device the activity does not switch on is the model's to say, not the reader's:
    // the remotes with subscreens send a code to any device, and the families that do not take it refuse it in their
    // check and their build, `stepsOutsideTheActivity`. All of these are of version 2, so no document of version 1
    // meets this.
    const steps = [
      ...(sequences ?? []).flatMap((one) => one.steps.map((step, j) => ({ step, at: `${what}'s sequence ${one.name}'s step ${j + 1}` }))),
      ...(['start', 'end'] as const).flatMap((when) => (a[when] === undefined ? [] : some(a[when], `${what}'s ${when}`)
        .map((step, j) => ({ step: step as RecipeActivityStep, at: `${what}'s ${when} step ${j + 1}` })))),
    ];
    for (const { step, at } of steps) {
      const named = step !== null && typeof step === 'object' && 'device' in step && typeof step.device === 'string';
      if (named && !devices.some((one) => one.name === step.device)) {
        throw new RecipeError(`${at} sends to ${step.device}, which is no device of the recipe`);
      }
    }
    const keys = a.keys === undefined ? undefined : keysOf(a.keys, what, version, 'activity');
    if (version >= 2) {
      // A key that runs a sequence runs one of this activity's, by its name. Checked from version 2 only, where an
      // activity's sequences are named things; what version 1 allowed it still does.
      for (const key of keys ?? []) {
        if ('sequence' in key.action && !sequenceNames.has(key.action.sequence)) {
          throw new RecipeError(`${what}'s ${key.key} key runs the sequence ${key.action.sequence}, which is not one of the activity's`);
        }
      }
    }
    let powerOrder: string[] | undefined;
    if (a.powerOrder !== undefined) {
      powerOrder = list(a.powerOrder, `${what}'s power order`).map((one, j) => text(one, `${what}'s power order ${j + 1}`));
      // Every device of the activity once: an order that leaves one out says nothing of when it is switched on.
      const listed = [...powerOrder].sort();
      const wanted = used.map((one) => one.device).sort();
      if (JSON.stringify(listed) !== JSON.stringify(wanted)) throw new RecipeError(`${what}'s power order does not name each of its devices once`);
    }
    return {
      ...(a.id === undefined ? {} : { id: text(a.id, `${what}'s id`) }),
      name: a.name as string, type: text(a.type, `${what}'s type`), devices: used, ...(screen === undefined ? {} : { screen }),
      ...(keys === undefined ? {} : { keys }),
      ...(a.opensOn === undefined ? {} : { opensOn: text(a.opensOn, `${what}'s opensOn`) }),
      ...(a.activityKey === undefined ? {} : { activityKey: activityKeyOf(a.activityKey, `${what}'s activity key`) }),
      ...(a.icon === undefined ? {} : { icon: text(a.icon, `${what}'s icon`) }),
      ...(a.favourites === undefined ? {} : { favourites: truth(a.favourites, `${what}'s favourites`) }),
      ...(powerOrder === undefined ? {} : { powerOrder }),
      ...(a.start === undefined ? {} : { start: activityStepsOf(a.start, `${what}'s start`, sequenceNames) }),
      ...(a.end === undefined ? {} : { end: activityStepsOf(a.end, `${what}'s end`, sequenceNames) }),
      ...(sequences === undefined ? {} : { sequences }),
      ...(subscreens === undefined ? {} : { subscreens }),
      // Switched off is said only as false: on is what an activity is when the field is left out.
      ...(a.enabled === undefined ? {} : { enabled: switchedOff(a.enabled, `${what}'s enabled`) }),
      ...(a.attention === undefined ? {} : { attention: attentionOf(a.attention, `${what}'s attention`) }),
      ...(a.colour === undefined ? {} : { colour: buttonColour(a.colour, `${what}'s colour`) }),
    };
  });
  // The favourite channels belong to one activity: two holding them would leave which one the remote shows to a
  // builder's own order.
  if (activities.filter((one) => one.favourites === true).length > 1) throw new RecipeError('two activities hold the favourites');
  // One activity per activity key: two stating one key would leave which of them the key starts to a builder's order.
  const onKeys = new Map<number, string>();
  for (const activity of activities) {
    if (activity.activityKey === undefined || activity.activityKey === 'none') continue;
    const holder = onKeys.get(activity.activityKey);
    if (holder !== undefined) {
      throw new RecipeError(`activities ${holder} and ${activity.name} are both on activity key ${activity.activityKey}`);
    }
    onKeys.set(activity.activityKey, activity.name);
  }
  const favourites = top.favourites === undefined ? undefined
    : list(top.favourites, 'the favourites').map((value, k): RecipeFavourites => {
      const what = `favourites ${k + 1}`;
      const f = fields(value, what, ['device', 'channels']);
      const device = text(f.device, `${what}'s device`);
      if (!devices.some((one) => one.name === device)) throw new RecipeError(`${what} names ${device}, which is no device of the recipe`);
      const channels = list(f.channels, `${what}'s channels`).map((entry, j): RecipeFavourites['channels'][number] => {
        const at = `${what}'s channel ${j + 1}`;
        // A named channel is an object of the text and the name; one without a name is its text alone.
        const named = typeof entry === 'object' && entry !== null ? fields(entry, at, ['channel'], ['name']) : undefined;
        const channel = named === undefined ? entry : named.channel;
        // Text and never a number: a number would drop a leading zero, which is a channel of its own.
        if (typeof channel !== 'string' || !/^[0-9]+([.-][0-9]+)?$/.test(channel)) {
          throw new RecipeError(`${at} is not a channel number written as text`);
        }
        if (named === undefined) return channel;
        formOfVersionTwo(version, 'document', 'favourites', 'name', `${at}'s name`);

        return {
          channel,
          ...(named.name === undefined ? {} : { name: text(named.name, `${at}'s name`) }),
        };
      });
      // An empty list states that the device has none, which a build whose remote keeps its favourites elsewhere tells
      // from favourites never stated, `RecipeFavourites`.
      return { device, channels };
    });
  if (favourites !== undefined && new Set(favourites.map((one) => one.device)).size !== favourites.length) {
    throw new RecipeError('the favourites name one device twice');
  }
  // An id names one thing: two devices, two activities or two sequences under one id would make every address
  // ambiguous. A sequence's id is the document's, not its activity's, as the toolkit addresses it.
  const sequenceIds = activities.flatMap((one) => (one.sequences ?? []).map((s) => s.id));
  for (const [what, ids] of [['devices', devices.map((one) => one.id)], ['activities', activities.map((one) => one.id)], ['sequences', sequenceIds]] as const) {
    const given = ids.filter((id) => id !== undefined);
    if (new Set(given).size !== given.length) throw new RecipeError(`two of the ${what} have one id`);
  }
  // Every device a screen names is one of the document's: a device's own screen sends to any device, as device mode
  // does, and an activity's screen of version 2 is held to the same. Version 1 is left as it was.
  const deviceNames = new Set(devices.map((one) => one.name));
  // A subscreen's entries are held as the screen's.
  const where = (whose: string, subscreen: string | undefined, at: number) => `${whose}'s ${subscreen === undefined ? 'screen' : `subscreen ${subscreen}'s`} item ${at + 1}`;
  const screens = [
    ...devices.flatMap((one) => screenAndSubscreenEntries<RecipeScreenItem>(one).map(({ item, subscreen, at }) => ({ item, at: where(`device ${one.name}`, subscreen, at) }))),
    ...(version >= 2 ? activities.flatMap((one) => screenAndSubscreenEntries(one).map(({ item, subscreen, at }) => ({ item, at: where(`activity ${one.name}`, subscreen, at) }))) : []),
  ];
  for (const { item, at } of screens) {
    if ('device' in item && !deviceNames.has(item.device)) throw new RecipeError(`${at} names ${item.device}, which is no device of the recipe`);
  }
  // A device has no sequences of its own, so in a document of version 2, where sequences are named things, a device's
  // key running one names nothing.
  if (version >= 2) {
    for (const device of devices) {
      for (const key of device.keys ?? []) {
        if ('sequence' in key.action) throw new RecipeError(`device ${device.name}'s ${key.key} key runs the sequence ${key.action.sequence}, and a device has no sequences`);
      }
    }
  }
  const highestIds = top.highestIds === undefined ? undefined : highestIdsOf(top.highestIds);
  if (highestIds !== undefined) {
    // An id past the highest the document says was given contradicts it, and the next id given could be one in use.
    for (const [kind, letter, ids] of [['device', 'd', devices.map((one) => one.id)], ['activity', 'a', activities.map((one) => one.id)], ['sequence', 's', sequenceIds]] as const) {
      const highest = highestIds[kind];
      if (highest === undefined) continue;
      for (const id of ids) {
        const match = id === undefined ? null : new RegExp(`^${letter}([0-9]+)$`).exec(id);
        if (match !== null && Number(match[1]) > highest) {
          throw new RecipeError(`the ${kind} ${id} has a number past ${highest}, the highest ${kind} id the document says was given`);
        }
      }
    }
  }
  return {
    ...(top.version === undefined ? {} : { version: top.version as number }),
    ...(top.id === undefined ? {} : { id: text(top.id, 'the recipe\'s id') }),
    ...(top.about === undefined ? {} : { about: text(top.about, 'the recipe\'s about') }),
    model, devices, activities,
    ...(top.choices === undefined ? {} : { choices: object(top.choices, 'the choices') }),
    ...(favourites === undefined ? {} : { favourites }),
    ...(top.protocols === undefined ? {} : {
      protocols: list(top.protocols, 'the protocols').map((one, k) => {
        const p = object(one, `protocol ${k + 1}`);
        text(p.name, `protocol ${k + 1}'s name`);
        return p;
      }),
    }),
    ...(top.settings === undefined ? {} : { settings: settingsOf(top.settings) }),
    ...(highestIds === undefined ? {} : { highestIds }),
    ...(top.language === undefined ? {} : { language: languageOf(top.language) }),
  };
}
